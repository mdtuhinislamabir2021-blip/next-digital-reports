# Next Digital Ads Reporting Platform

Facebook Ads client reporting for Next Digital. Admins connect a Meta ad account,
add clients and campaign IDs, and send each client a private report link.

## Current stage: 3 — real admin console

The admin console now reads and writes the real database: clients (add, edit,
pause), Meta ad accounts, campaign IDs assigned to clients, report links
(generate, shown once, expiry, revoke) and an overview. Results (spend,
messages and so on) stay empty until the Meta sync stage. Nothing is estimated.

## Stage 2 — database, security rules, admin login, secure links

What is real now:

- **Database** (`supabase/migrations/`): 11 tables with Row Level Security.
  The public key alone can read nothing; only users on the `admins`
  allow-list can read or change data; Meta tokens and rate-limit data are
  server-only.
- **Admin login** (`/login`): Supabase Auth email + password, then an
  allow-list check on the server. `src/proxy.ts` and `src/app/admin/layout.tsx`
  block every `/admin` page for anyone else.
- **Client report links** (`src/lib/reportLinks.ts`): 256-bit random tokens,
  only the SHA-256 hash is stored, links can expire and be revoked (a revoked
  link can never be restored), wrong campaign IDs are rate-limited
  (5 per link+IP, 20 per IP, 50 per link, per 15 minutes), and the client gets
  a random session token in an HttpOnly cookie scoped to their link (only its
  hash is stored). Every report page re-checks session and link in the database.
- **No secret key on the website**: client pages use only the public key and
  three narrow database functions (`report_gate`, `verify_report_access`,
  `report_session_campaign`). The Supabase secret key is never needed.

Mock data is only used when you run the app locally WITHOUT Supabase keys
(the clickable prototype). With keys, or in any production build, mock data
is never loaded.

Setup steps in Bangla: [docs/setup-stage-2.bn.md](docs/setup-stage-2.bn.md)

## Tests

```bash
npm test          # token, cookie and link-expiry unit tests
npm run test:db   # migration + RLS tests on a throwaway LOCAL Postgres (needs PGHOST etc.)
npm run build:check   # production build (proves no mock data is bundled)
```

## Run it on your computer

1. Install **Node.js 22 LTS** from https://nodejs.org
2. Open this folder in VS Code, then open the Terminal (View → Terminal).
3. Run:

   ```bash
   npm install
   npm run dev
   ```

4. Open http://localhost:3000 in your browser.

Useful pages: `/login`, `/admin`, `/admin/clients`, `/admin/campaigns`,
`/admin/report-links`, `/admin/meta`, `/admin/sync`,
`/r/demo-aurora-7Kq2` (client access, campaign ID `120210000000001`).

## Build the one-page preview

```bash
scripts/build-preview.sh   # output in ./preview-dist
```

## Folder guide

| Folder | What is inside |
| --- | --- |
| `src/app` | Pages (routes). `admin/*` = admin console, `r/[token]` = client report |
| `src/screens` | The screen designs used by the pages |
| `src/components` | Shared UI: buttons, cards, layout, logo |
| `src/lib/metrics.ts` | How totals, CTR, CPC and CPM are calculated |
| `src/lib/mock` | Prototype-only mock data (removed in later stages) |
| `src/lib/nav` | Navigation that works in both the app and the preview |

## Next stages (each starts only after your go-ahead)

2. ✅ GitHub repository, Supabase database, security rules, admin login, secure link backend
3. ✅ Real client, campaign and report-link management in the admin console
4. Real client report dashboard (Today / 7 / 30 days / Lifetime)
5. Meta Marketing API connection and automatic sync — not claimed to work until tested with your real, authorized ad account
6. Deploy to Vercel
