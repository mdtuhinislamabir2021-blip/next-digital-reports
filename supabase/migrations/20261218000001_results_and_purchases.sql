-- Ads Manager "Results" (Meta's own results field) and website purchases per day,
-- so reports match Ads Manager for every campaign goal, not only messages.
alter table public.campaign_insights_daily
  add column if not exists results bigint check (results is null or results >= 0),
  add column if not exists result_indicator text check (result_indicator is null or length(result_indicator) <= 200),
  add column if not exists purchases bigint not null default 0 check (purchases >= 0),
  add column if not exists purchase_value numeric(14,2) not null default 0 check (purchase_value >= 0);

create or replace function public.report_campaign_data(p_token_hash text, p_session_hash text)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  with allowed as (
    select c.id, c.name, c.meta_campaign_id, c.status, c.effective_status, c.delivery_status, c.objective,
           c.lifetime_reach, c.last_synced_at, c.start_time, c.end_time, c.lifetime_budget, c.daily_budget,
           ac.currency, cl.name as client_name
      from public.report_sessions s
      join public.report_links l on l.id = s.link_id
      join public.campaigns c on c.id = l.campaign_id
      join public.meta_ad_accounts ac on ac.id = c.ad_account_id
      join public.clients cl on cl.id = c.client_id
     where p_session_hash ~ '^[0-9a-f]{64}$'
       and s.session_hash = p_session_hash
       and s.expires_at > now()
       and l.token_hash = p_token_hash
       and l.revoked_at is null
       and (l.expires_at is null or l.expires_at > now())
       and cl.status = 'active'
  )
  select jsonb_build_object(
    'client_name', a.client_name,
    'campaign', jsonb_build_object(
      'name', a.name,
      'meta_campaign_id', a.meta_campaign_id,
      'status', a.status,
      'effective_status', a.effective_status,
      'delivery_status', a.delivery_status,
      'objective', a.objective,
      'lifetime_reach', a.lifetime_reach,
      'last_synced_at', a.last_synced_at,
      'start_time', a.start_time,
      'end_time', a.end_time,
      'lifetime_budget', a.lifetime_budget,
      'daily_budget', a.daily_budget,
      'currency', a.currency
    ),
    'daily', coalesce((
      select jsonb_agg(jsonb_build_object(
               'date', d.date, 'spend_usd', d.spend_usd, 'impressions', d.impressions,
               'reach', d.reach, 'clicks', d.clicks, 'link_clicks', d.link_clicks,
               'messages', d.messages, 'engagement', d.engagement,
               'results', d.results, 'result_indicator', d.result_indicator,
               'purchases', d.purchases, 'purchase_value', d.purchase_value) order by d.date)
        from (select * from public.campaign_insights_daily x
               where x.campaign_id = a.id
               order by x.date desc limit 800) d
    ), '[]'::jsonb),
    'period_reach', coalesce((
      select jsonb_object_agg(p.period, jsonb_build_object('reach', p.reach, 'frequency', p.frequency, 'synced_at', p.synced_at))
        from public.campaign_period_stats p
       where p.campaign_id = a.id
    ), '{}'::jsonb)
  )
  from allowed a;
$$;

revoke all on function public.report_campaign_data(text, text) from public;
grant execute on function public.report_campaign_data(text, text) to anon, authenticated, service_role;

-- Sync every 15 minutes instead of hourly, so "today" stays close to Ads Manager.
do $$
begin
  if exists (select 1 from pg_namespace where nspname = 'cron')
     and exists (select 1 from cron.job where jobname = 'meta-sync-hourly') then
    perform cron.alter_job(
      job_id := (select jobid from cron.job where jobname = 'meta-sync-hourly'),
      schedule := '2,17,32,47 * * * *');
  end if;
end $$;
