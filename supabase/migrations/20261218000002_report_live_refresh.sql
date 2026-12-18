-- Live report refresh: when a client opens a report, the website asks the
-- meta-sync function to re-read that one campaign from Meta. This column
-- limits that to once every 45 seconds per campaign.
alter table public.campaigns add column if not exists refresh_requested_at timestamptz;
