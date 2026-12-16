-- =====================================================================
-- Explicit table grants for signed-in admins
-- =====================================================================
-- Newer Supabase projects no longer grant the API roles access to new
-- tables automatically. Without these grants a signed-in admin could not
-- even read public.admins, so sign-in failed. These grants match exactly
-- what the first migration intended; Row Level Security (is_admin()) still
-- decides which rows anyone can see or change. anon gets nothing.
-- =====================================================================

grant usage on schema public to authenticated, service_role;

grant select                         on public.admins                  to authenticated;
grant select, insert, update, delete on public.clients                 to authenticated;
grant select, insert, update, delete on public.meta_ad_accounts        to authenticated;
grant select, insert, update, delete on public.campaigns               to authenticated;
grant select, insert, update         on public.report_links            to authenticated;
grant select                         on public.campaign_insights_daily to authenticated;
grant select                         on public.campaign_period_stats   to authenticated;
grant select                         on public.sync_runs               to authenticated;
grant select, insert                 on public.audit_log               to authenticated;

-- The server-side sync job (later stage) runs as service_role.
grant select, insert, update, delete on all tables in schema public to service_role;
grant usage, select on all sequences in schema public to authenticated, service_role;
