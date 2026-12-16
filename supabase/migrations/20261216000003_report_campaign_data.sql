-- =====================================================================
-- Client report data, read through the verified report session
-- =====================================================================
-- report_campaign_data returns everything the client report page shows,
-- for the ONE campaign its link points to, and only while the browser's
-- report session, the link and the client are all still active (same
-- checks as report_session_campaign). The campaign comes from the link in
-- the database, never from the browser, so one client can never read
-- another client's data. Returns null when access is not allowed.
-- =====================================================================

create or replace function public.report_campaign_data(p_token_hash text, p_session_hash text)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  with allowed as (
    select c.id, c.name, c.meta_campaign_id, c.status, c.effective_status, c.objective,
           c.lifetime_reach, c.last_synced_at, cl.name as client_name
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
       and cl.status = 'active'
  )
  select jsonb_build_object(
    'client_name', a.client_name,
    'campaign', jsonb_build_object(
      'name', a.name,
      'meta_campaign_id', a.meta_campaign_id,
      'status', a.status,
      'effective_status', a.effective_status,
      'objective', a.objective,
      'lifetime_reach', a.lifetime_reach,
      'last_synced_at', a.last_synced_at
    ),
    'daily', coalesce((
      select jsonb_agg(jsonb_build_object(
               'date', d.date, 'spend_usd', d.spend_usd, 'impressions', d.impressions,
               'reach', d.reach, 'clicks', d.clicks, 'link_clicks', d.link_clicks,
               'messages', d.messages, 'engagement', d.engagement) order by d.date)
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
