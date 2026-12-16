-- =====================================================================
-- Meta connection and sync (server side lives in Supabase Edge Functions)
-- =====================================================================
-- * The Meta access token is stored in Supabase Vault (encrypted at rest).
--   Only the database owner (used by the Edge Functions) can read it.
-- * The website never sees the token, the Meta App Secret or any secret
--   key. It only starts the Facebook "Connect" flow and asks for a sync.
-- * Signed-in admins can see the connection's status, never the token.
-- =====================================================================

-- Token now lives in Vault; the old app-side encryption columns are unused.
alter table public.meta_connections
  alter column token_ciphertext drop not null,
  alter column token_iv drop not null,
  alter column token_tag drop not null,
  add column vault_secret_id uuid,
  add column meta_user_name text not null default '',
  add column connected_by uuid references auth.users (id) on delete set null,
  add column last_error text;

alter table public.meta_ad_accounts
  add column timezone_name text not null default '',
  add column last_seen_at timestamptz;

alter table public.campaigns
  add column last_sync_error text;

-- One-time "state" values for the Facebook Connect flow (CSRF protection).
-- Only the SHA-256 hash is stored; each state works once, for 10 minutes.
create table public.meta_oauth_states (
  state_hash  text primary key check (state_hash ~ '^[0-9a-f]{64}$'),
  admin_id    uuid not null references auth.users (id) on delete cascade,
  return_to   text not null check (return_to ~ '^https?://[A-Za-z0-9.:-]+$'),
  expires_at  timestamptz not null default now() + interval '10 minutes',
  created_at  timestamptz not null default now()
);
alter table public.meta_oauth_states enable row level security;
revoke all on public.meta_oauth_states from anon, authenticated;

-- Secret that the hourly scheduler sends to the sync function. Generated
-- inside the database; nobody has to type or copy it.
do $$
begin
  if not exists (select 1 from vault.secrets where name = 'meta_cron_secret') then
    perform vault.create_secret(encode(extensions.gen_random_bytes(32), 'hex'), 'meta_cron_secret',
      'Sent by pg_cron to the meta-sync Edge Function');
  end if;
end $$;

-- ---------------------------------------------------------------------
-- meta_oauth_begin: an admin starts "Connect Facebook". Returns the raw
-- state (random, single use); the database keeps only its hash.
-- ---------------------------------------------------------------------
create or replace function public.meta_oauth_begin(p_return_to text)
returns text
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_state text := encode(extensions.gen_random_bytes(32), 'hex');
begin
  if not (select public.is_admin()) then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  if p_return_to is null or p_return_to !~ '^https?://[A-Za-z0-9.:-]+$' then
    raise exception 'bad return address' using errcode = '22023';
  end if;
  delete from public.meta_oauth_states where expires_at < now();
  insert into public.meta_oauth_states (state_hash, admin_id, return_to)
  values (encode(extensions.digest(v_state, 'sha256'), 'hex'), (select auth.uid()), p_return_to);
  return v_state;
end;
$$;
revoke all on function public.meta_oauth_begin(text) from public, anon;
grant execute on function public.meta_oauth_begin(text) to authenticated;

-- ---------------------------------------------------------------------
-- meta_connection_status: what the admin Meta page shows. Never the token.
-- ---------------------------------------------------------------------
create or replace function public.meta_connection_status()
returns table (
  status text, meta_user_name text, token_expires_at timestamptz,
  last_checked_at timestamptz, last_error text, connected_at timestamptz
)
language sql
stable
security definer
set search_path = ''
as $$
  select c.status, c.meta_user_name, c.token_expires_at, c.last_checked_at, c.last_error, c.created_at
    from public.meta_connections c
   where (select public.is_admin())
     and c.status <> 'disconnected'
   order by c.created_at desc
   limit 1;
$$;
revoke all on function public.meta_connection_status() from public, anon;
grant execute on function public.meta_connection_status() to authenticated;
