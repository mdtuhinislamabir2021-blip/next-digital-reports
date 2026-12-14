# Next Digital Ads Reporting Platform

Facebook Ads client reporting for Next Digital. Admins connect a Meta ad account,
add clients and campaign IDs, and send each client a private report link.

## Current stage: 1 — architecture and clickable prototype

Everything you see right now uses **mock data**. It is not connected to Meta,
nothing is saved, and there is no real login yet. A safety check stops a
production build from using the mock data (see `src/lib/mock/guard.ts`).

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

2. GitHub repository + Supabase database and security rules
3. Admin login (Supabase Auth) and real client/campaign management
4. Secure client report links (hashed tokens, expiry, revoke, rate limits)
5. Meta Marketing API connection and automatic sync — not claimed to work until tested with your real, authorized ad account
6. Deploy to Vercel
