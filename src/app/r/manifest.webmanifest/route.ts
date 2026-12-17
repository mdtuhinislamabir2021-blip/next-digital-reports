// Client report app. There is deliberately no start_url: browsers then use the
// page the client installed it from (their own /r/<token> link), so each
// client's app opens their own report and nothing about the token is here.
export function GET() {
  const manifest = {
    name: "Next Digital রিপোর্ট",
    short_name: "Next Digital",
    description: "আপনার Facebook বিজ্ঞাপনের রিপোর্ট",
    lang: "bn",
    scope: "/r/",
    display: "standalone",
    background_color: "#0B0F14",
    theme_color: "#0B0F14",
    icons: [
      { src: "/app-icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/app-icons/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/app-icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
  return new Response(JSON.stringify(manifest), {
    headers: { "Content-Type": "application/manifest+json", "Cache-Control": "public, max-age=3600" },
  });
}
