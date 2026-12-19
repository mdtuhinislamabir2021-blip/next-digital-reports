-- Security hardening (December 2026 check-up).
--
-- 1. pg_net (used only by the scheduler, which runs as postgres) must not be
--    callable by the browser roles. Otherwise anyone with the public key
--    could make the database send web requests.
-- 2. verify_report_access no longer writes a row for links that do not
--    exist. Before, anyone could fill report_access_attempts with junk by
--    calling it with random link hashes. Real links still count every
--    failed try, so the lock-outs (5 per IP+link, 20 per IP, 50 per link,
--    in 15 minutes) work as before.
-- 3. A daily clean-up removes old attempts, expired report sessions,
--    expired Meta sign-in states and very old sync logs, so these tables
--    stay small.

-- 1 ------------------------------------------------------------------------
do $$
declare f record;
begin
  for f in
    select p.oid::regprocedure as sig
      from pg_proc p join pg_namespace n on n.oid = p.pronamespace
     where n.nspname = 'net'
  loop
    execute format('revoke all on function %s from public, anon, authenticated', f.sig);
  end loop;
end $$;
revoke usage on schema net from anon, authenticated;

-- 2 ------------------------------------------------------------------------
create or replace function public.verify_report_access(p_token_hash text, p_campaign_id text, p_ip text, p_session_hash text)
returns text
language plpgsql
security definer
set search_path to ''
as $function$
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

  -- Unknown, revoked or expired link: nothing to protect, nothing to log.
  if v_link.id is null then
    return 'invalid';
  end if;

  v_ok := p_campaign_id ~ '^[0-9]{6,25}$'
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
$function$;

revoke all on function public.verify_report_access(text, text, text, text) from public;
grant execute on function public.verify_report_access(text, text, text, text) to anon, authenticated, service_role;

-- 3 ------------------------------------------------------------------------
create or replace function public.security_cleanup()
returns void
language sql
security definer
set search_path to ''
as $function$
  delete from public.report_access_attempts where created_at < now() - interval '2 days';
  delete from public.report_sessions where expires_at < now() - interval '1 day';
  delete from public.meta_oauth_states where expires_at < now();
  delete from public.sync_runs where started_at < now() - interval '90 days';
$function$;

revoke all on function public.security_cleanup() from public, anon, authenticated;

select cron.unschedule(jobid) from cron.job where jobname = 'security-cleanup-daily';
select cron.schedule('security-cleanup-daily', '23 21 * * *', 'select public.security_cleanup()');
