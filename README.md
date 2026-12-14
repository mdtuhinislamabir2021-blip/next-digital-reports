# Next Digital Ads Reporting Platform

Facebook Ads client reporting for Next Digital. Admins connect a Meta ad account,
add clients and campaign IDs, and send each client a private report link.

## Current stage: 2 — database, security rules, admin login, secure links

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
  (5 per link per IP and 20 per IP, per 15 minutes), and the client gets a signed HttpOnly cookie
  scoped to their link. Every report page re-checks the link in the database.

Still prototype (mock data, development only): the admin console screens and
the client dashboard numbers. In a production build these pages never load
mock data; they show a placeholder until stages 3 to 5 connect them.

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
3. Real client, campaign and report-link management in the admin console
4. Real client report dashboard (Today / 7 / 30 days / Lifetime)
5. Meta Marketing API connection and automatic sync — not claimed to work until tested with your real, authorized ad account
6. Deploy to Vercel
