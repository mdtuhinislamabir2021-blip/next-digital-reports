-- Hourly Meta sync for the live project.
-- Run once in the Supabase SQL editor (or via the Supabase MCP) after
-- migration 20261216000004 and after the meta-sync Edge Function is deployed.
-- The cron secret is read from Vault at run time; it never appears here.

create extension if not exists pg_cron;
create extension if not exists pg_net;

-- Replace the job if it already exists.
select cron.unschedule(jobid) from cron.job where jobname = 'meta-sync-hourly';

select cron.schedule(
  'meta-sync-hourly',
  '7 * * * *',  -- every hour at minute 7
  $$
  select net.http_post(
    url := 'https://xhedglxwfrzyrsdffqua.supabase.co/functions/v1/meta-sync',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'x-cron-secret', (select decrypted_secret from vault.decrypted_secrets where name = 'meta_cron_secret')
    ),
    body := '{}'::jsonb,
    timeout_milliseconds := 120000
  );
  $$
);
