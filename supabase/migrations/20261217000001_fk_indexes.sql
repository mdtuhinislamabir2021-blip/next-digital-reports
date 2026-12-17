-- Indexes for foreign keys flagged by the Supabase performance advisor.
create index if not exists audit_log_admin_id_idx              on public.audit_log (admin_id);
create index if not exists meta_ad_accounts_connection_id_idx  on public.meta_ad_accounts (connection_id);
create index if not exists meta_connections_connected_by_idx   on public.meta_connections (connected_by);
create index if not exists meta_oauth_states_admin_id_idx      on public.meta_oauth_states (admin_id);
create index if not exists report_links_created_by_idx         on public.report_links (created_by);
create index if not exists report_links_revoked_by_idx         on public.report_links (revoked_by);
