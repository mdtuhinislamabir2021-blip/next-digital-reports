#!/usr/bin/env bash
# Builds the clickable prototype (hash-routed /preview page) as a static site
# in ./preview-dist with relative asset paths, so it can be hosted anywhere.
# Uses mock data and is NEVER deployed as the production app.
#
# The real routes are moved aside during the build and always restored.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
APP="$ROOT/src/app"
STASH="$ROOT/.preview-stash"
[ -e "$STASH" ] && { echo "Found $STASH from an interrupted run. Restore it first."; exit 1; }

restore() {
  [ -f "$APP/page.tsx" ] && mv "$APP/page.tsx" "$APP/preview/page.tsx"
  for f in "$STASH"/*; do [ -e "$f" ] && mv "$f" "$APP/"; done
  rmdir "$STASH" 2>/dev/null || true
}
trap restore EXIT

mkdir -p "$STASH"
for f in "$APP"/*; do
  case "$(basename "$f")" in layout.tsx|globals.css|favicon.ico|preview) ;; *) mv "$f" "$STASH/";; esac
done
mv "$APP/preview/page.tsx" "$APP/page.tsx"

cd "$ROOT"
PREVIEW_EXPORT=1 NEXT_PUBLIC_PROTOTYPE_MODE=true npx next build

# Make asset URLs relative so the page works from any sub-path.
cd out
find . -name '*.html' -exec sed -i -e 's#"/_next/#"./_next/#g' -e 's#"/favicon.ico#"./favicon.ico#g' {} +
grep -rl '"/_next/' _next/static --include='*.js' | xargs -r sed -i 's#"/_next/#"./_next/#g'
# Static hosts for the preview reserve names starting with "_": move _next to
# ./nx and drop files the hash-routed page never loads.
rm -rf 404.html _not-found* __next.*.txt _next/static/*/_*Manifest.js
find _next/static -mindepth 1 -maxdepth 1 -type d -empty -delete
mv _next nx
find . -type f \( -name '*.html' -o -name '*.js' -o -name '*.txt' -o -name '*.css' \) -exec sed -i 's#\./_next/#./nx/#g; s#/_next/static/#/nx/static/#g' {} +

# Search description for the hosted preview page.
sed -i 's#</title>#</title><meta name="claude:search" content="Clickable prototype of the Next Digital Facebook Ads client reporting platform. Admins manage clients, campaign IDs, report links and the Meta connection; clients enter a campaign ID to see a dark red-and-black dashboard of spend, messages, reach and daily performance. All figures are mock data."/>#' index.html
rm -rf "$ROOT/preview-dist" && cp -r . "$ROOT/preview-dist"
cd "$ROOT" && rm -rf out
echo "Preview built in $ROOT/preview-dist"
