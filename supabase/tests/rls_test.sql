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

\echo 'ALL RLS TESTS PASSED'
