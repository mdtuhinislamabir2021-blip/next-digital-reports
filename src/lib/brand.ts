/**
 * Next Digital brand text and public contact links.
 * Only public info lives here (never keys or tokens).
 * Leave a contact field empty ("") to hide its button.
 */
export const BRAND = {
  name: "Next Digital",
  tagline: "Facebook ads that bring real customers.",
  /** Short company messages shown around the site. */
  messages: [
    "Your growth is our goal. Every taka you spend is tracked and reported honestly.",
    "Real numbers, straight from Meta. No guesswork, no fake data.",
    "Questions about your campaign? Message us any time and we will help.",
  ],
  /** Full Facebook Page link, e.g. https://www.facebook.com/yourpage */
  facebookPageUrl: "https://www.facebook.com/NextDigital.xyz",
  /** WhatsApp number with country code, digits only, e.g. 8801XXXXXXXXX */
  whatsappNumber: "8801789243095",
} as const;

export function whatsappLink(text?: string): string | null {
  const n = BRAND.whatsappNumber.replace(/\D/g, "");
  if (!n) return null;
  return `https://wa.me/${n}` + (text ? `?text=${encodeURIComponent(text)}` : "");
}

export function facebookLink(): string | null {
  const u = BRAND.facebookPageUrl.trim();
  return /^https:\/\/(www\.|m\.)?facebook\.com\//.test(u) ? u : null;
}

export function messengerLink(): string | null {
  const fb = facebookLink();
  if (!fb) return null;
  const slug = fb.replace(/^https:\/\/(www\.|m\.)?facebook\.com\//, "").split(/[/?#]/)[0];
  return slug && slug !== "profile.php" ? `https://m.me/${slug}` : null;
}
