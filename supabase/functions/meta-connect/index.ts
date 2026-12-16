// meta-connect: the "Connect Facebook" flow.
//
// 1. The admin panel creates a one-time state (meta_oauth_begin) and sends
//    the admin here with ?state=...  We send them on to Facebook.
// 2. Facebook sends them back here with ?code=...&state=...  We check the
//    state, swap the code for a long-lived token using the App Secret (which
//    only exists in this function's settings), store the token in Supabase
//    Vault, save the ad accounts, and send the admin back to the panel.
//
// The token never leaves Supabase: not to the browser, not to Vercel.
import { db, callbackUrl, env, graphGet, graphList, redirect, GRAPH } from "../_shared/server.ts";
import { isAdAccountId, sha256Hex } from "../_shared/meta.ts";

const SCOPE = "ads_read";

function page(message: string, status = 400) {
  return new Response(
    `<!doctype html><meta charset="utf-8"><title>Next Digital</title><body style="font-family:system-ui;background:#0B0F14;color:#fff;padding:48px"><h1 style="color:#E30613">Next Digital</h1><p>${message}</p></body>`,
    { status, headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" } },
  );
}

Deno.serve(async (req) => {
  if (req.method !== "GET") return page("Not found.", 404);
  const url = new URL(req.url);
  const state = url.searchParams.get("state") ?? "";
  if (!/^[0-9a-f]{64}$/.test(state)) return page("This link is not valid. Start again from the admin panel.");
  const stateHash = await sha256Hex(state);
  const sql = db();

  const code = url.searchParams.get("code");
  const fbError = url.searchParams.get("error");

  // Step 1: send the admin to Facebook (state is checked, not used up yet).
  if (!code && !fbError) {
    const rows = await sql`select return_to from public.meta_oauth_states where state_hash = ${stateHash} and expires_at > now()`;
    if (!rows.length) return page("This link has expired. Start again from the admin panel.");
    // The Meta app settings must be in place before anyone is sent to Facebook.
    if (!Deno.env.get("META_APP_ID") || !Deno.env.get("META_APP_SECRET")) {
      console.error("[meta-connect] META_APP_ID or META_APP_SECRET is not set");
      return redirect(`${rows[0].return_to}/admin/meta?error=setup`);
    }
    const dialog = new URL(`https://www.facebook.com/${GRAPH.split("/").pop()}/dialog/oauth`);
    dialog.searchParams.set("client_id", env("META_APP_ID"));
    dialog.searchParams.set("redirect_uri", callbackUrl());
    dialog.searchParams.set("state", state);
    dialog.searchParams.set("scope", SCOPE);
    dialog.searchParams.set("response_type", "code");
    return redirect(dialog.toString());
  }

  // Step 2: back from Facebook. The state works exactly once.
  const used = await sql`
    delete from public.meta_oauth_states where state_hash = ${stateHash} and expires_at > now()
    returning admin_id, return_to`;
  if (!used.length) return page("This link has expired. Start again from the admin panel.");
  const { admin_id: adminId, return_to: returnTo } = used[0] as { admin_id: string; return_to: string };
  const back = (q: string) => redirect(`${returnTo}/admin/meta?${q}`);
  if (fbError || !code) return back("error=denied");

  try {
    const appId = env("META_APP_ID");
    const secret = env("META_APP_SECRET");

    // Code → token (server-side flow), then → long-lived token (~60 days).
    const ex = new URL(`${GRAPH}/oauth/access_token`);
    ex.search = new URLSearchParams({ client_id: appId, client_secret: secret, redirect_uri: callbackUrl(), code }).toString();
    const r1 = await fetch(ex);
    const t1 = await r1.json();
    if (!r1.ok || !t1.access_token) throw new Error(t1?.error?.message ?? "Could not get a token from Meta");

    const ll = new URL(`${GRAPH}/oauth/access_token`);
    ll.search = new URLSearchParams({ grant_type: "fb_exchange_token", client_id: appId, client_secret: secret, fb_exchange_token: t1.access_token }).toString();
    const r2 = await fetch(ll);
    const t2 = await r2.json();
    const token: string = r2.ok && t2.access_token ? t2.access_token : t1.access_token;
    const expiresIn = Number((r2.ok ? t2.expires_in : t1.expires_in) ?? 0);
    const expiresAt = expiresIn > 0 ? new Date(Date.now() + expiresIn * 1000).toISOString() : null;

    // The person must actually have granted ads_read.
    const perms = await graphGet<{ data: { permission: string; status: string }[] }>(`${GRAPH}/me/permissions`, token);
    if (!perms.data?.some((p) => p.permission === SCOPE && p.status === "granted")) return back("error=permission");

    const me = await graphGet<{ id: string; name?: string }>(`${GRAPH}/me?fields=id,name`, token);
    const accounts = await graphList<{ id: string; name?: string; currency?: string; account_status?: number; timezone_name?: string }>(
      `${GRAPH}/me/adaccounts?fields=id,name,currency,account_status,timezone_name&limit=200`, token);

    await sql.begin(async (tx) => {
      // Only one live connection: retire older ones and delete their tokens.
      const old = await tx`
        update public.meta_connections set status = 'disconnected'
         where status <> 'disconnected' returning vault_secret_id`;
      for (const o of old) if (o.vault_secret_id) await tx`delete from vault.secrets where id = ${o.vault_secret_id}`;

      const [{ id: secretId }] = await tx`
        select vault.create_secret(${token}, ${"meta_token_" + crypto.randomUUID()}, 'Meta access token (ads_read)') as id`;
      const [conn] = await tx`
        insert into public.meta_connections
          (label, token_type, vault_secret_id, token_expires_at, meta_user_id, meta_user_name, connected_by, status, last_checked_at)
        values ('Facebook login', 'user', ${secretId}, ${expiresAt}, ${me.id}, ${me.name ?? ""}, ${adminId}, 'active', now())
        returning id`;

      for (const a of accounts) {
        if (!isAdAccountId(a.id)) continue;
        const currency = /^[A-Z]{3}$/.test(a.currency ?? "") ? a.currency! : "USD";
        await tx`
          insert into public.meta_ad_accounts (meta_ad_account_id, name, currency, status, timezone_name, connection_id, last_seen_at)
          values (${a.id}, ${(a.name ?? "").slice(0, 200)}, ${currency}, ${a.account_status === 1 ? "active" : "disabled"},
                  ${(a.timezone_name ?? "").slice(0, 64)}, ${conn.id}, now())
          on conflict (meta_ad_account_id) do update set
            name = excluded.name, currency = excluded.currency, status = excluded.status,
            timezone_name = excluded.timezone_name, connection_id = excluded.connection_id, last_seen_at = now()`;
      }

      await tx`
        insert into public.audit_log (admin_id, action, target_type, target_id, details)
        values (${adminId}, 'meta.connected', 'meta_connection', ${conn.id},
                ${tx.json({ meta_user: me.name ?? "", ad_accounts: accounts.length })})`;
    });

    return back(`connected=1&accounts=${accounts.length}`);
  } catch (e) {
    console.error("[meta-connect]", e instanceof Error ? e.message : e);
    return back("error=failed");
  }
});
