-- Make an existing Supabase Auth user an admin of the Next Digital console.
--
-- 1. First create the user: Supabase Dashboard -> Authentication -> Users ->
--    "Add user" -> "Create new user" (tick "Auto Confirm User").
-- 2. Then open SQL Editor, paste this, replace the email below with that
--    user's email, and click Run.
insert into public.admins (user_id, email, role)
select id, email, 'owner'
from auth.users
where email = lower('YOUR-ADMIN-EMAIL@example.com')
on conflict (user_id) do nothing;

-- Check: this should show one row with your email.
select email, role, created_at from public.admins;
