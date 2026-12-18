/** Public base URL of the site, without a trailing slash. */
export function siteUrl(): string {
  const raw = process.env.NEXT_PUBLIC_APP_URL || "https://next-digital-reports.vercel.app";
  return raw.replace(/\/+$/, "");
}
