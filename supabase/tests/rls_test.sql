-- RLS tests. Run with scripts/test-db.sh (local Postgres only).
\set ON_ERROR_STOP on
\set QUIET on
\pset tuples_only on

insert into auth.users values
  ('00000000-0000-0000-0000-00000000000a', 'admin@nextdigital.test'),
  ('00000000-0000-0000-0000-00000000000b', 'stranger@example.test');
insert into public.admins (user_id, email, role)
  values ('00000000-0000-0000-0000-00000000000a', 'admin@nextdigital.test', 'owner');

-- Test fixtures (test-only values, created as the table owner)
insert into public.meta_ad_accounts (id, meta_ad_account_id, name)
  values ('10000000-0000-0000-0000-000000000001', 'act_1234567', 'Test account');
insert into public.clients (id, name) values
  ('20000000-0000-0000-0000-000000000001', 'Client A'),
  ('20000000-0000-0000-0000-000000000002', 'Client B');
insert into public.campaigns (id, client_id, ad_account_id, meta_campaign_id) values
  ('30000000-0000-0000-0000-000000000001', '20000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000001', '1202100000001'),
  ('30000000-0000-0000-0000-000000000002', '20000000-0000-0000-0000-000000000002', '10000000-0000-0000-0000-000000000001', '1202100000002');
insert into public.meta_connections (token_ciphertext, token_iv, token_tag) values ('x', 'y', 'z');

create function pg_temp.expect(ok boolean, name text) returns void language plpgsql as $$
begin
  if not ok then raise exception 'FAIL: %', name; end if;
  raise notice 'ok - %', name;
end $$;
grant execute on function pg_temp.expect(boolean, text) to anon, authenticated;

-- 1. anon (publishable key, not signed in) sees nothing and cannot write
set role anon;
do $$ begin
  begin perform 1 from public.clients; raise exception 'FAIL: anon read clients';
  exception when insufficient_privilege then raise notice 'ok - anon cannot read clients'; end;
  begin perform 1 from public.report_links; raise exception 'FAIL: anon read report_links';
  exception when insufficient_privilege then raise notice 'ok - anon cannot read report_links'; end;
  begin perform 1 from public.meta_connections; raise exception 'FAIL: anon read meta_connections';
  exception when insufficient_privilege then raise notice 'ok - anon cannot read meta_connections'; end;
  begin insert into public.clients (name) values ('hack'); raise exception 'FAIL: anon insert';
  exception when insufficient_privilege then raise notice 'ok - anon cannot insert clients'; end;
end $$;
reset role;

-- 2. signed-in non-admin sees nothing and cannot write
set role authenticated;
set request.jwt.claim.sub = '00000000-0000-0000-0000-00000000000b';
select pg_temp.expect(not public.is_admin(), 'stranger is not admin');
select pg_temp.expect((select count(*) from public.clients) = 0, 'stranger sees 0 clients');
select pg_temp.expect((select count(*) from public.campaigns) = 0, 'stranger sees 0 campaigns');
select pg_temp.expect((select count(*) from public.admins) = 0, 'stranger sees 0 admins');
do $$ begin
  begin insert into public.clients (name) values ('hack'); raise exception 'FAIL: stranger insert';
  exception when insufficient_privilege then raise notice 'ok - stranger cannot insert clients'; end;
  begin perform 1 from public.meta_connections; raise exception 'FAIL: stranger read token';
  exception when insufficient_privilege then raise notice 'ok - stranger cannot read meta_connections'; end;
  begin insert into public.admins (user_id, email) values ('00000000-0000-0000-0000-00000000000b', 'x@x.x');
    raise exception 'FAIL: stranger made self admin';
  exception when insufficient_privilege then raise notice 'ok - stranger cannot add self to admins'; end;
end $$;
reset role;

-- 3. admin can manage data, but not tokens, and links follow the rules
set role authenticated;
set request.jwt.claim.sub = '00000000-0000-0000-0000-00000000000a';
select pg_temp.expect(public.is_admin(), 'admin is admin');
select pg_temp.expect((select count(*) from public.clients) = 2, 'admin sees 2 clients');
insert into public.clients (name) values ('Client C');
update public.clients set status = 'paused' where name = 'Client C';
do $$ begin
  begin perform 1 from public.meta_connections; raise exception 'FAIL: admin read token via browser key';
  exception when insufficient_privilege then raise notice 'ok - admin session cannot read meta_connections'; end;
  begin insert into public.campaign_insights_daily (campaign_id, date) values ('30000000-0000-0000-0000-000000000001', current_date);
    raise exception 'FAIL: admin wrote insights';
  exception when insufficient_privilege then raise notice 'ok - only server writes insights'; end;
  begin insert into public.report_links (campaign_id, token_hash, token_hint, created_by)
    values ('30000000-0000-0000-0000-000000000001', repeat('a', 64), 'abcd', '00000000-0000-0000-0000-00000000000b');
    raise exception 'FAIL: admin created link as someone else';
  exception when insufficient_privilege then raise notice 'ok - link must be created by the signed-in admin'; end;
  begin insert into public.report_links (campaign_id, token_hash, token_hint, created_by)
    values ('30000000-0000-0000-0000-000000000001', 'not-a-hash', 'abcd', '00000000-0000-0000-0000-00000000000a');
    raise exception 'FAIL: raw token accepted';
  exception when check_violation then raise notice 'ok - only a sha-256 hex hash can be stored'; end;
end $$;
insert into public.report_links (id, campaign_id, token_hash, token_hint, created_by)
  values ('40000000-0000-0000-0000-000000000001', '30000000-0000-0000-0000-000000000001', repeat('b', 64), 'bbbb', '00000000-0000-0000-0000-00000000000a');
update public.report_links set revoked_at = now(), revoked_by = '00000000-0000-0000-0000-00000000000a'
  where id = '40000000-0000-0000-0000-000000000001';
do $$ begin
  begin update public.report_links set revoked_at = null where id = '40000000-0000-0000-0000-000000000001';
    raise exception 'FAIL: revoked link restored';
  exception when raise_exception then raise notice 'ok - revoked link cannot be restored'; end;
  begin update public.report_links set campaign_id = '30000000-0000-0000-0000-000000000002' where id = '40000000-0000-0000-0000-000000000001';
    raise exception 'FAIL: link moved to another campaign';
  exception when raise_exception then raise notice 'ok - link cannot be moved to another campaign'; end;
  begin delete from public.report_links where id = '40000000-0000-0000-0000-000000000001';
    raise exception 'FAIL: link deleted';
  exception when insufficient_privilege then raise notice 'ok - links cannot be deleted, only revoked'; end;
  begin update public.audit_log set action = 'x'; raise exception 'FAIL: audit edited';
  exception when insufficient_privilege then raise notice 'ok - audit log cannot be edited'; end;
end $$;
insert into public.audit_log (admin_id, action, target_type) values ('00000000-0000-0000-0000-00000000000a', 'test', 'test');
reset role;

-- 4. server (service role) can do everything it needs
set role service_role;
select pg_temp.expect((select count(*) from public.meta_connections) = 1, 'server reads meta_connections');
insert into public.report_access_attempts (token_hash, ip_hash, success) values (repeat('c', 64), 'ip', false);
insert into public.campaign_insights_daily (campaign_id, date, spend_usd) values ('30000000-0000-0000-0000-000000000001', current_date, 12.5);
select public.purge_old_access_attempts();
select public.record_report_view('40000000-0000-0000-0000-000000000001');
reset role;
set role authenticated;
set request.jwt.claim.sub = '00000000-0000-0000-0000-00000000000a';
do $$ begin
  begin perform public.record_report_view('40000000-0000-0000-0000-000000000001'); raise exception 'FAIL: admin called server-only function';
  exception when insufficient_privilege then raise notice 'ok - server-only functions are blocked for browser sessions'; end;
end $$;
reset role;

-- 5. client report functions (public key only)
set role service_role;
insert into public.report_links (id, campaign_id, token_hash, token_hint)
  values ('40000000-0000-0000-0000-000000000002', '30000000-0000-0000-0000-000000000001', repeat('d', 64), 'dddd');
reset role;
set role anon;
select pg_temp.expect(public.report_gate(repeat('d', 64)) = 'Client A', 'gate shows client name for an active link');
select pg_temp.expect(public.report_gate(repeat('b', 64)) is null, 'gate hides a revoked link');
select pg_temp.expect(public.report_gate('not-a-hash') is null, 'gate rejects malformed hashes');
select pg_temp.expect(public.verify_report_access(repeat('d', 64), '1202100000002', '1.1.1.1', repeat('1', 64)) = 'invalid', 'wrong campaign ID is refused (even another client''s)');
select pg_temp.expect(public.verify_report_access(repeat('d', 64), '1202100000001', '1.1.1.1', repeat('2', 64)) = 'ok', 'right campaign ID is accepted');
select pg_temp.expect((select campaign_id from public.report_session_campaign(repeat('d', 64), repeat('2', 64))) = '30000000-0000-0000-0000-000000000001', 'session sees only its campaign');
select pg_temp.expect((select count(*) from public.report_session_campaign(repeat('d', 64), repeat('1', 64))) = 0, 'failed attempt created no session');
select pg_temp.expect((select count(*) from public.report_session_campaign(repeat('b', 64), repeat('2', 64))) = 0, 'session is tied to its own link');
select public.verify_report_access(repeat('d', 64), '9999999', '2.2.2.2', repeat('3', 64)) from generate_series(1, 5);
select pg_temp.expect(public.verify_report_access(repeat('d', 64), '1202100000001', '2.2.2.2', repeat('4', 64)) = 'rate_limited', 'rate limit after 5 wrong tries');
do $$ begin
  begin perform 1 from public.report_sessions; raise exception 'FAIL: anon read sessions';
  exception when insufficient_privilege then raise notice 'ok - anon cannot read report_sessions'; end;
  begin perform 1 from public.app_settings; raise exception 'FAIL: anon read salt';
  exception when insufficient_privilege then raise notice 'ok - anon cannot read the IP salt'; end;
  begin perform 1 from public.report_access_attempts; raise exception 'FAIL: anon read attempts';
  exception when insufficient_privilege then raise notice 'ok - anon cannot read access attempts'; end;
end $$;
-- report data: only the session's own campaign, never another client's
reset role;
insert into public.campaign_insights_daily (campaign_id, date, spend_usd, messages) values
  ('30000000-0000-0000-0000-000000000002', current_date, 999, 77);
insert into public.campaign_period_stats (campaign_id, period, reach) values
  ('30000000-0000-0000-0000-000000000001', 'lifetime', 4321),
  ('30000000-0000-0000-0000-000000000002', 'lifetime', 9999);
set role anon;
select pg_temp.expect((public.report_campaign_data(repeat('d', 64), repeat('2', 64)) ->> 'client_name') = 'Client A', 'report data for the verified session');
select pg_temp.expect((public.report_campaign_data(repeat('d', 64), repeat('2', 64)) -> 'campaign' ->> 'meta_campaign_id') = '1202100000001', 'report data is the link''s campaign');
select pg_temp.expect(jsonb_array_length(public.report_campaign_data(repeat('d', 64), repeat('2', 64)) -> 'daily') = 1, 'only own daily rows');
select pg_temp.expect((public.report_campaign_data(repeat('d', 64), repeat('2', 64)) -> 'daily' -> 0 ->> 'spend_usd')::numeric = 12.5, 'daily row values');
select pg_temp.expect((public.report_campaign_data(repeat('d', 64), repeat('2', 64)) -> 'period_reach' -> 'lifetime' ->> 'reach')::int = 4321, 'own period reach, not another client''s');
select pg_temp.expect(public.report_campaign_data(repeat('d', 64), repeat('1', 64)) is null, 'no report data without a session');
select pg_temp.expect(public.report_campaign_data(repeat('b', 64), repeat('2', 64)) is null, 'no report data through another link');
select pg_temp.expect(public.report_campaign_data('x', 'y') is null, 'no report data for malformed input');
do $$ begin
  begin perform 1 from public.campaign_insights_daily; raise exception 'FAIL: anon read insights';
  exception when insufficient_privilege then raise notice 'ok - anon cannot read insights tables directly'; end;
end $$;
reset role;
-- revoke ends the session immediately
update public.report_links set revoked_at = now() where id = '40000000-0000-0000-0000-000000000002';
set role anon;
select pg_temp.expect((select count(*) from public.report_session_campaign(repeat('d', 64), repeat('2', 64))) = 0, 'revoking ends existing sessions at once');
select pg_temp.expect(public.report_campaign_data(repeat('d', 64), repeat('2', 64)) is null, 'revoking hides report data at once');
reset role;
select pg_temp.expect((select view_count from public.report_links where id = '40000000-0000-0000-0000-000000000002') = 1, 'successful view counted');
select pg_temp.expect((select count(*) from public.report_access_attempts where ip_hash like '%.%') = 0, 'raw IPs are never stored');

-- 6. Meta connection: admins start Connect and see status, never the token
set role service_role;
insert into public.meta_connections (status, meta_user_name, vault_secret_id) values ('active', 'Test Meta User', gen_random_uuid());
reset role;
set role anon;
do $$ begin
  begin perform public.meta_oauth_begin('https://example.test'); raise exception 'FAIL: anon started oauth';
  exception when insufficient_privilege then raise notice 'ok - anon cannot start Facebook connect'; end;
  begin perform 1 from public.meta_oauth_states; raise exception 'FAIL: anon read states';
  exception when insufficient_privilege then raise notice 'ok - anon cannot read oauth states'; end;
end $$;
reset role;
set role authenticated;
set request.jwt.claim.sub = '00000000-0000-0000-0000-00000000000b';
do $$ begin
  begin perform public.meta_oauth_begin('https://example.test'); raise exception 'FAIL: non-admin started oauth';
  exception when insufficient_privilege then raise notice 'ok - non-admin cannot start Facebook connect'; end;
end $$;
select pg_temp.expect((select count(*) from public.meta_connection_status()) = 0, 'non-admin sees no connection status');
set request.jwt.claim.sub = '00000000-0000-0000-0000-00000000000a';
select pg_temp.expect(length(public.meta_oauth_begin('https://reports.example.test')) = 64, 'admin gets a 64-char state');
do $$ begin
  begin perform public.meta_oauth_begin('https://evil.example/path?x=1'); raise exception 'FAIL: bad return_to accepted';
  exception when invalid_parameter_value then raise notice 'ok - return address must be a bare origin'; end;
  begin perform 1 from public.meta_oauth_states; raise exception 'FAIL: admin read states';
  exception when insufficient_privilege then raise notice 'ok - oauth states are server-only'; end;
  begin perform 1 from public.meta_connections; raise exception 'FAIL: admin read token table';
  exception when insufficient_privilege then raise notice 'ok - admin cannot read the token table'; end;
end $$;
select pg_temp.expect((select meta_user_name from public.meta_connection_status()) = 'Test Meta User', 'admin sees connection status');
reset role;
select pg_temp.expect((select count(*) from public.meta_oauth_states where state_hash ~ '^[0-9a-f]{64}$') = 1, 'only the state hash is stored');
select pg_temp.expect((select count(*) from vault.secrets where name = 'meta_cron_secret' and length(secret) = 64) = 1, 'cron secret generated in the database');

\echo 'ALL RLS TESTS PASSED'
