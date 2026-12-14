export type RouteKey =
  | "login"
  | "admin"
  | "clients"
  | "campaigns"
  | "links"
  | "meta"
  | "sync"
  | "client-access"
  | "client-report";

export const routePath = (r: RouteKey, token = ""): string => {
  switch (r) {
    case "login": return "/login";
    case "admin": return "/admin";
    case "clients": return "/admin/clients";
    case "campaigns": return "/admin/campaigns";
    case "links": return "/admin/report-links";
    case "meta": return "/admin/meta";
    case "sync": return "/admin/sync";
    case "client-access": return `/r/${token}`;
    case "client-report": return `/r/${token}/dashboard`;
  }
};

export const ALL_ROUTES: RouteKey[] = [
  "login", "admin", "clients", "campaigns", "links", "meta", "sync", "client-access", "client-report",
];
