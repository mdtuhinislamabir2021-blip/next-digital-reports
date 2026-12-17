import type { MetadataRoute } from "next";

// Admin app: lets the team install the dashboard on a phone or computer and
// open it like an app. Login stays saved in the app, as in the browser.
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/admin",
    name: "Next Digital Reports",
    short_name: "Next Digital",
    description: "Next Digital-এর Facebook বিজ্ঞাপনের রিপোর্ট",
    lang: "bn",
    start_url: "/admin",
    scope: "/",
    display: "standalone",
    background_color: "#0B0F14",
    theme_color: "#0B0F14",
    icons: [
      { src: "/app-icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/app-icons/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/app-icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
