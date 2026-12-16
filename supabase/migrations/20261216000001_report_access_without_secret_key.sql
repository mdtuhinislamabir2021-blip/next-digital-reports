-- =====================================================================
-- Client report access without the Supabase secret key
-- =====================================================================
-- The website no longer needs the Supabase secret (service-role) key.
-- Client report pages call the three functions below with the public
-- (publishable) key. Each function runs with the table owner's rights
-- (SECURITY DEFINER) but only does one narrow, checked thing:
--
--   report_gate            is this link usable? returns the client's name
--   verify_report_access   campaign-ID check + rate limit + new session
--   report_session_campaign which campaign may this browser session see?
--
-- The tables behind them stay closed to the browser (RLS on, no grants).
-- Raw link tokens and session tokens never reach the database: the server
-- sends only their SHA-256 hashes. IP addresses are stored only as a
-- salted HMAC; the salt never leaves the database.
-- =====================================================================

-- One-row settings table with a random salt for hashing IP addresses.
create table public.app_settings (
  id       integer primary key default 1 check (id = 1),
  ip_salt  text not null default encode(extensions.gen_random_bytes(32), 'hex')
);
insert into public.app_settings default values;
alter table public.app_settings enable row level security;
revoke all on public.app_settings from anon, authenticated;

-- Browser sessions for client reports (created after a correct campaign ID).
create table public.report_sessions (
  session_hash  text primary key check (session_hash ~ '^[0-9a-f]{64}$'),
  link_id       uuid not null references public.report_links (id) on delete cascade,
  expires_at    timestamptz not null,
  created_at    timestamptz not null default now()
);
create index report_sessions_link_id_idx on public.report_sessions (link_id);
alter table public.report_sessions enable row level security;
revoke all on public.report_sessions from anon, authenticated;

-- ---------------------------------------------------------------------
-- report_gate: the client's display name if the link is usable, else null
-- ---------------------------------------------------------------------
create or replace function public.report_gate(p_token_hash text)
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select cl.name
    from public.report_links l
    join public.campaigns c on c.id = l.campaign_id
    join public.clients cl on cl.id = c.client_id
   where p_token_hash ~ '^[0-9a-f]{64}$'
     and l.token_hash = p_token_hash
     and l.revoked_at is null
     and (l.expires_at is null or l.expires_at > now())
     and cl.status = 'active';
$$;

-- ---------------------------------------------------------------------
-- verify_report_access: returns 'ok', 'invalid' or 'rate_limited'.
-- Limits per 15 minutes: 5 wrong tries per link+IP, 20 per IP and
-- 50 per link from all IPs together.
-- ---------------------------------------------------------------------
create or replace function public.verify_report_access(
  p_token_hash   text,
  p_campaign_id  text,
  p_ip           text,
  p_session_hash text
)
returns text
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_ip_hash  text;
  v_since    timestamptz := now() - interval '15 minutes';
  v_link     record;
  v_ok       boolean;
begin
  if p_token_hash is null or p_token_hash !~ '^[0-9a-f]{64}$'
     or p_session_hash is null or p_session_hash !~ '^[0-9a-f]{64}$' then
    return 'invalid';
  end if;

  select encode(extensions.hmac(coalesce(left(p_ip, 100), 'unknown'), s.ip_salt, 'sha256'), 'hex')
    into v_ip_hash
    from public.app_settings s
   where s.id = 1;

  if (select count(*) from public.report_access_attempts a
       where a.token_hash = p_token_hash and a.ip_hash = v_ip_hash
         and not a.success and a.created_at >= v_since) >= 5
     or (select count(*) from public.report_access_attempts a
       where a.ip_hash = v_ip_hash and not a.success and a.created_at >= v_since) >= 20
     or (select count(*) from public.report_access_attempts a
       where a.token_hash = p_token_hash and not a.success and a.created_at >= v_since) >= 50 then
    return 'rate_limited';
  end if;

  select l.id, c.meta_campaign_id
    into v_link
    from public.report_links l
    join public.campaigns c on c.id = l.campaign_id
    join public.clients cl on cl.id = c.client_id
   where l.token_hash = p_token_hash
     and l.revoked_at is null
     and (l.expires_at is null or l.expires_at > now())
     and cl.status = 'active';

  v_ok := v_link.id is not null
          and p_campaign_id ~ '^[0-9]{6,25}$'
          and p_campaign_id = v_link.meta_campaign_id;

  insert into public.report_access_attempts (token_hash, ip_hash, success)
  values (p_token_hash, v_ip_hash, v_ok);

  if not v_ok then
    return 'invalid';
  end if;

  insert into public.report_sessions (session_hash, link_id, expires_at)
  values (p_session_hash, v_link.id, now() + interval '12 hours');

  update public.report_links
     set view_count = view_count + 1, last_viewed_at = now()
   where id = v_link.id;

  return 'ok';
end;
$$;

-- ---------------------------------------------------------------------
-- report_session_campaign: the campaign this session may see, re-checking
-- that the link is still active (so revoke/expiry/pause work at once).
-- ---------------------------------------------------------------------
create or replace function public.report_session_campaign(p_token_hash text, p_session_hash text)
returns table (campaign_id uuid, client_name text)
language sql
stable
security definer
set search_path = ''
as $$
  select c.id, cl.name
    from public.report_sessions s
    join public.report_links l on l.id = s.link_id
    join public.campaigns c on c.id = l.campaign_id
    join public.clients cl on cl.id = c.client_id
   where p_session_hash ~ '^[0-9a-f]{64}$'
     and s.session_hash = p_session_hash
     and s.expires_at > now()
     and l.token_hash = p_token_hash
     and l.revoked_at is null
     and (l.expires_at is null or l.expires_at > now())
     and cl.status = 'active';
$$;

revoke all on function public.report_gate(text) from public;
revoke all on function public.verify_report_access(text, text, text, text) from public;
revoke all on function public.report_session_campaign(text, text) from public;
grant execute on function public.report_gate(text) to anon, authenticated, service_role;
grant execute on function public.verify_report_access(text, text, text, text) to anon, authenticated, service_role;
grant execute on function public.report_session_campaign(text, text) to anon, authenticated, service_role;

-- Old trigger helpers should not be callable from the API.
revoke all on function public.set_updated_at() from public, anon, authenticated;
revoke all on function public.report_links_guard() from public, anon, authenticated;

-- Maintenance now also removes expired report sessions.
create or replace function public.purge_old_access_attempts()
returns void
language sql
security definer
set search_path = ''
as $$
  delete from public.report_access_attempts where created_at < now() - interval '1 day';
  delete from public.report_sessions where expires_at < now();
$$;
