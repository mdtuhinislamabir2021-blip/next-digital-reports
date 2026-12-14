-- =====================================================================
-- Next Digital Ads Reporting: initial schema, security rules (RLS)
-- =====================================================================
-- How to run: Supabase Dashboard -> SQL Editor -> New query -> paste this
-- whole file -> Run. It is safe to run on an empty project only once.
--
-- Security model
--   * Row Level Security (RLS) is ON for every table.
--   * The browser "publishable/anon" key alone can read NOTHING.
--   * Signed-in users can read/write only if they are in public.admins.
--   * Meta tokens and client-access rate-limit data have NO policies at all,
--     so only the server (service role / secret key) can touch them.
--   * Client report pages never use a user session: the Next.js server
--     verifies the hashed link token and reads data with the secret key.
-- =====================================================================

create extension if not exists pgcrypto with schema extensions;

-- ---------------------------------------------------------------------
-- Helper: keep updated_at fresh
-- ---------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------
-- admins: the allow-list of people who may use the admin console
-- ---------------------------------------------------------------------
create table public.admins (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  email      text not null unique,
  role       text not null default 'admin' check (role in ('owner', 'admin')),
  created_at timestamptz not null default now()
);

-- is_admin(): true only for a signed-in user listed in public.admins.
-- SECURITY DEFINER so RLS policies can call it without recursion.
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.admins a where a.user_id = (select auth.uid())
  );
$$;

revoke all on function public.is_admin() from public, anon;
grant execute on function public.is_admin() to authenticated, service_role;

-- ---------------------------------------------------------------------
-- meta_connections: the Meta token, encrypted (AES-256-GCM) by the server
-- ---------------------------------------------------------------------
create table public.meta_connections (
  id                uuid primary key default gen_random_uuid(),
  label             text not null default 'Main Meta connection',
  token_ciphertext  text not null,          -- base64, never plain text
  token_iv          text not null,          -- base64 nonce
  token_tag         text not null,          -- base64 GCM auth tag
  token_type        text not null default 'system_user'
                      check (token_type in ('system_user', 'user')),
  token_expires_at  timestamptz,
  meta_user_id      text,
  status            text not null default 'active'
                      check (status in ('active', 'invalid', 'disconnected')),
  last_checked_at   timestamptz,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);
create trigger meta_connections_updated_at before update on public.meta_connections
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------
-- meta_ad_accounts
-- ---------------------------------------------------------------------
create table public.meta_ad_accounts (
  id                  uuid primary key default gen_random_uuid(),
  connection_id       uuid references public.meta_connections (id) on delete set null,
  meta_ad_account_id  text not null unique check (meta_ad_account_id ~ '^act_[0-9]{5,25}$'),
  name                text not null default '',
  currency            text not null default 'USD' check (currency ~ '^[A-Z]{3}$'),
  status              text not null default 'active' check (status in ('active', 'disabled', 'unknown')),
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now()
);
create trigger meta_ad_accounts_updated_at before update on public.meta_ad_accounts
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------
-- clients
-- ---------------------------------------------------------------------
create table public.clients (
  id             uuid primary key default gen_random_uuid(),
  name           text not null check (length(trim(name)) between 1 and 120),
  company        text not null default '' check (length(company) <= 160),
  contact_email  text check (contact_email is null or contact_email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  status         text not null default 'active' check (status in ('active', 'paused')),
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);
create trigger clients_updated_at before update on public.clients
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------
-- campaigns: one Facebook campaign, assigned to exactly one client
-- ---------------------------------------------------------------------
create table public.campaigns (
  id                uuid primary key default gen_random_uuid(),
  client_id         uuid not null references public.clients (id) on delete restrict,
  ad_account_id     uuid not null references public.meta_ad_accounts (id) on delete restrict,
  meta_campaign_id  text not null unique check (meta_campaign_id ~ '^[0-9]{6,25}$'),
  name              text not null default '',
  objective         text not null default '',
  status            text not null default 'UNKNOWN',
  effective_status  text not null default 'UNKNOWN',
  lifetime_reach    bigint not null default 0 check (lifetime_reach >= 0),
  last_synced_at    timestamptz,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);
create index campaigns_client_id_idx on public.campaigns (client_id);
create index campaigns_ad_account_id_idx on public.campaigns (ad_account_id);
create trigger campaigns_updated_at before update on public.campaigns
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------
-- report_links: only the SHA-256 hash of the token is ever stored
-- ---------------------------------------------------------------------
create table public.report_links (
  id              uuid primary key default gen_random_uuid(),
  campaign_id     uuid not null references public.campaigns (id) on delete cascade,
  token_hash      text not null unique check (token_hash ~ '^[0-9a-f]{64}$'),
  token_hint      text not null check (length(token_hint) between 4 and 8), -- first chars, for recognising a link in the list
  label           text not null default 'Client report' check (length(label) <= 120),
  expires_at      timestamptz,
  revoked_at      timestamptz,
  revoked_by      uuid references auth.users (id) on delete set null,
  created_by      uuid references auth.users (id) on delete set null,
  created_at      timestamptz not null default now(),
  last_viewed_at  timestamptz,
  view_count      integer not null default 0 check (view_count >= 0)
);
create index report_links_campaign_id_idx on public.report_links (campaign_id);

-- A link's token and campaign can never change, and a revoked link can never
-- be switched back on. Generate a new link instead.
create or replace function public.report_links_guard()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.token_hash is distinct from old.token_hash
     or new.campaign_id is distinct from old.campaign_id
     or new.created_at is distinct from old.created_at
     or new.created_by is distinct from old.created_by then
    raise exception 'report link token, campaign and creator cannot be changed';
  end if;
  if old.revoked_at is not null and new.revoked_at is distinct from old.revoked_at then
    raise exception 'a revoked report link cannot be restored';
  end if;
  return new;
end;
$$;
create trigger report_links_guard before update on public.report_links
  for each row execute function public.report_links_guard();

-- ---------------------------------------------------------------------
-- report_access_attempts: rate limiting for the client campaign-ID gate
-- (server only; stores hashes, never raw tokens or raw IP addresses)
-- ---------------------------------------------------------------------
create table public.report_access_attempts (
  id          bigint generated always as identity primary key,
  token_hash  text not null,
  ip_hash     text not null,
  success     boolean not null,
  created_at  timestamptz not null default now()
);
create index report_access_attempts_lookup_idx
  on public.report_access_attempts (token_hash, ip_hash, created_at desc);
create index report_access_attempts_ip_idx
  on public.report_access_attempts (ip_hash, created_at desc);

-- ---------------------------------------------------------------------
-- campaign_insights_daily: one row per campaign per day (from Meta sync)
-- ---------------------------------------------------------------------
create table public.campaign_insights_daily (
  campaign_id  uuid not null references public.campaigns (id) on delete cascade,
  date         date not null,
  spend_usd    numeric(14, 2) not null default 0 check (spend_usd >= 0),
  impressions  bigint not null default 0 check (impressions >= 0),
  reach        bigint not null default 0 check (reach >= 0),
  clicks       bigint not null default 0 check (clicks >= 0),
  link_clicks  bigint not null default 0 check (link_clicks >= 0),
  messages     bigint not null default 0 check (messages >= 0),
  engagement   bigint not null default 0 check (engagement >= 0),
  updated_at   timestamptz not null default now(),
  primary key (campaign_id, date)
);
create trigger campaign_insights_daily_updated_at before update on public.campaign_insights_daily
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------
-- campaign_period_stats: reach per period, straight from Meta
-- (reach cannot be added up across days)
-- ---------------------------------------------------------------------
create table public.campaign_period_stats (
  campaign_id  uuid not null references public.campaigns (id) on delete cascade,
  period       text not null check (period in ('today', 'last_7d', 'last_30d', 'lifetime')),
  reach        bigint not null default 0 check (reach >= 0),
  frequency    numeric(10, 4) not null default 0,
  synced_at    timestamptz not null default now(),
  primary key (campaign_id, period)
);

-- ---------------------------------------------------------------------
-- sync_runs
-- ---------------------------------------------------------------------
create table public.sync_runs (
  id                uuid primary key default gen_random_uuid(),
  trigger           text not null default 'cron' check (trigger in ('cron', 'manual')),
  started_at        timestamptz not null default now(),
  finished_at       timestamptz,
  status            text not null default 'running' check (status in ('running', 'success', 'partial', 'failed')),
  campaigns_synced  integer not null default 0,
  error             text
);
create index sync_runs_started_at_idx on public.sync_runs (started_at desc);

-- ---------------------------------------------------------------------
-- audit_log
-- ---------------------------------------------------------------------
create table public.audit_log (
  id           bigint generated always as identity primary key,
  admin_id     uuid references auth.users (id) on delete set null,
  action       text not null,
  target_type  text not null,
  target_id    text,
  details      jsonb not null default '{}'::jsonb,
  created_at   timestamptz not null default now()
);
create index audit_log_created_at_idx on public.audit_log (created_at desc);

-- =====================================================================
-- Row Level Security
-- =====================================================================
alter table public.admins                  enable row level security;
alter table public.meta_connections        enable row level security;
alter table public.meta_ad_accounts        enable row level security;
alter table public.clients                 enable row level security;
alter table public.campaigns               enable row level security;
alter table public.report_links            enable row level security;
alter table public.report_access_attempts  enable row level security;
alter table public.campaign_insights_daily enable row level security;
alter table public.campaign_period_stats   enable row level security;
alter table public.sync_runs               enable row level security;
alter table public.audit_log               enable row level security;

-- The anonymous (not signed in) role gets no table access at all.
revoke all on all tables in schema public from anon;
revoke all on all sequences in schema public from anon;
revoke all on all functions in schema public from anon;
alter default privileges in schema public revoke all on tables from anon;
alter default privileges in schema public revoke all on sequences from anon;
alter default privileges in schema public revoke all on functions from anon;

-- Server-only tables: no access for signed-in users either.
revoke all on public.meta_connections from authenticated;
revoke all on public.report_access_attempts from authenticated;

-- admins: an admin can see the admin list; nobody can change it from the
-- browser (add admins with the SQL in supabase/seed/add_admin.sql).
revoke insert, update, delete on public.admins from authenticated;
create policy "admins: admins read" on public.admins
  for select to authenticated using ((select public.is_admin()));

-- Admin-managed tables: full access for admins only.
create policy "clients: admins all" on public.clients
  for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

create policy "meta_ad_accounts: admins all" on public.meta_ad_accounts
  for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

create policy "campaigns: admins all" on public.campaigns
  for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

-- report_links: admins can list, create and revoke. Deleting is not allowed
-- (revoke instead, so there is a record). Links must be created by the
-- signed-in admin and cannot be created already revoked.
revoke delete on public.report_links from authenticated;
create policy "report_links: admins read" on public.report_links
  for select to authenticated using ((select public.is_admin()));
create policy "report_links: admins create" on public.report_links
  for insert to authenticated
  with check ((select public.is_admin()) and created_by = (select auth.uid()) and revoked_at is null);
create policy "report_links: admins update" on public.report_links
  for update to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

-- Synced data: admins read; only the server sync job writes.
revoke insert, update, delete on public.campaign_insights_daily from authenticated;
revoke insert, update, delete on public.campaign_period_stats from authenticated;
revoke insert, update, delete on public.sync_runs from authenticated;
create policy "insights: admins read" on public.campaign_insights_daily
  for select to authenticated using ((select public.is_admin()));
create policy "period stats: admins read" on public.campaign_period_stats
  for select to authenticated using ((select public.is_admin()));
create policy "sync_runs: admins read" on public.sync_runs
  for select to authenticated using ((select public.is_admin()));

-- audit_log: admins read and append their own entries; never edit or delete.
revoke update, delete on public.audit_log from authenticated;
create policy "audit_log: admins read" on public.audit_log
  for select to authenticated using ((select public.is_admin()));
create policy "audit_log: admins append" on public.audit_log
  for insert to authenticated
  with check ((select public.is_admin()) and admin_id = (select auth.uid()));

-- =====================================================================
-- record_report_view: atomically count a successful client view
-- (server only)
-- =====================================================================
create or replace function public.record_report_view(p_link_id uuid)
returns void
language sql
security definer
set search_path = ''
as $$
  update public.report_links
     set view_count = view_count + 1, last_viewed_at = now()
   where id = p_link_id and revoked_at is null;
$$;
revoke all on function public.record_report_view(uuid) from public, anon, authenticated;
grant execute on function public.record_report_view(uuid) to service_role;

-- =====================================================================
-- Maintenance: delete rate-limit rows older than 1 day (called by the
-- sync cron in a later stage; server only).
-- =====================================================================
create or replace function public.purge_old_access_attempts()
returns void
language sql
security definer
set search_path = ''
as $$
  delete from public.report_access_attempts where created_at < now() - interval '1 day';
$$;
revoke all on function public.purge_old_access_attempts() from public, anon, authenticated;
grant execute on function public.purge_old_access_attempts() to service_role;
