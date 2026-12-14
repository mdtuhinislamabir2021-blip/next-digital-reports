# Stage 2 সেটআপ: Supabase ডাটাবেস আর অ্যাডমিন লগইন

এই গাইডে আপনি ৪টা কাজ করবেন। সব কাজ Supabase ওয়েবসাইটে, কোনো কোড লিখতে হবে না।
কোনো key বা password চ্যাটে পেস্ট করবেন না।

## ধাপ ১: ডাটাবেস টেবিল আর সিকিউরিটি রুল তৈরি

1. https://supabase.com/dashboard এ লগইন করে আপনার প্রজেক্ট খুলুন।
2. বাম পাশের মেনু থেকে **SQL Editor** এ ক্লিক করুন।
3. উপরে **New query** (বা **+**) চাপুন।
4. GitHub-এ এই ফাইলটা খুলুন: `supabase/migrations/20261214000001_init.sql`
   → ডান পাশে **Copy raw file** বাটন চাপুন।
5. Supabase-এর খালি বক্সে পেস্ট করুন → নিচে ডানে **Run** চাপুন।
6. নিচে "Success. No rows returned" দেখালে কাজ হয়ে গেছে।
   (এটা শুধু একবার চালাবেন। দ্বিতীয়বার চালালে "already exists" error আসবে, সেটা স্বাভাবিক।)
7. চেক করতে বাম মেনুর **Table Editor** এ যান। `admins`, `clients`, `campaigns`,
   `report_links` সহ ১১টা টেবিল দেখা যাবে।

## ধাপ ২: বাইরের কেউ যেন অ্যাকাউন্ট খুলতে না পারে

1. বাম মেনু → **Authentication** → **Sign In / Providers** (কিছু প্রজেক্টে **Providers**)।
2. **Allow new users to sign up** অপশনটা **OFF** করুন → **Save**।
3. একই পেজে **Email** provider চালু (Enabled) আছে কিনা দেখে নিন।

## ধাপ ৩: নিজেকে অ্যাডমিন বানানো

1. বাম মেনু → **Authentication** → **Users** → **Add user** → **Create new user**।
2. আপনার ইমেইল আর একটা শক্ত পাসওয়ার্ড দিন (কমপক্ষে ১২ অক্ষর)।
   **Auto Confirm User** টিক দিন → **Create user**।
3. এখন **SQL Editor** → **New query**।
4. GitHub থেকে `supabase/seed/add_admin.sql` ফাইলের লেখা কপি করে পেস্ট করুন।
5. `YOUR-ADMIN-EMAIL@example.com` লেখাটা মুছে আপনার ইমেইল লিখুন (উদ্ধৃতি চিহ্ন ' ' থাকবে)।
6. **Run** চাপুন। নিচে আপনার ইমেইল সহ একটা লাইন দেখালে আপনি অ্যাডমিন।

## ধাপ ৪: Key গুলো কোথায় রাখবেন

Key লাগবে ৪টা। এগুলো এখন শুধু খুঁজে রাখুন; Stage 6-এ Vercel-এ বসাবো
(নিজের কম্পিউটারে চালাতে চাইলে `.env.local` ফাইলে)।

| নাম | কোথায় পাবেন | গোপন? |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Project Settings → Data API (বা API) → Project URL | না |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Project Settings → API Keys → Publishable key | না |
| `SUPABASE_SECRET_KEY` | Project Settings → API Keys → Secret keys → Reveal | **হ্যাঁ, খুব গোপন** |
| `REPORT_SESSION_SECRET` | নিজে বানাবেন: https://generate-secret.vercel.app/48 অথবা টার্মিনালে `openssl rand -base64 48` | **হ্যাঁ** |

পুরনো প্রজেক্টে "Publishable/Secret" এর বদলে "anon" আর "service_role" key দেখাতে পারে।
তখন `NEXT_PUBLIC_SUPABASE_ANON_KEY` আর `SUPABASE_SERVICE_ROLE_KEY` নামে রাখবেন, দুটোই কাজ করবে।

**নিয়ম:** Secret key কখনো চ্যাটে, WhatsApp-এ, স্ক্রিনশটে বা GitHub-এ দেবেন না।
ভুল করে কোথাও চলে গেলে Supabase থেকে সাথে সাথে নতুন key বানিয়ে পুরনোটা মুছে দিন।

### নিজের কম্পিউটারে চালাতে চাইলে (ঐচ্ছিক)

1. প্রজেক্ট ফোল্ডারে `.env.example` ফাইলটা কপি করে নাম দিন `.env.local`।
2. উপরের টেবিলের ৪টা মান `=` চিহ্নের পরে বসান, সেভ করুন।
3. টার্মিনালে `npm install` তারপর `npm run dev` → http://localhost:3000/login
4. ধাপ ৩-এর ইমেইল/পাসওয়ার্ড দিয়ে লগইন করুন।
