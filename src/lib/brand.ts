/**
 * Next Digital brand text and public contact links.
 * Only public info lives here (never keys or tokens).
 * Leave a contact field empty ("") to hide its button.
 */
export const BRAND = {
  name: "Next Digital",
  tagline: "Facebook বিজ্ঞাপন, যা আনে আসল কাস্টমার।",
  /** Short company messages shown around the site. */
  messages: [
    "আপনার ব্যবসার বৃদ্ধিই আমাদের লক্ষ্য। আপনার প্রতিটি টাকার খরচ সততার সাথে হিসাব রাখা হয়।",
    "সব সংখ্যা সরাসরি Meta থেকে আসে। কোনো অনুমান নেই, কোনো ভুয়া তথ্য নেই।",
    "ক্যাম্পেইন নিয়ে কোনো প্রশ্ন? যেকোনো সময় মেসেজ দিন, আমরা সাহায্য করব।",
  ],
  /** Full Facebook Page link, e.g. https://www.facebook.com/yourpage */
  facebookPageUrl: "https://www.facebook.com/NextDigital.xyz",
  /** WhatsApp number with country code, digits only, e.g. 8801XXXXXXXXX */
  whatsappNumber: "8801789243095",
  /** Office address, as the owner gave it. */
  address: {
    street: "Shop No. 05, 2nd Floor, Prime Tower, Beside ARK Hospital & Azampur CNG Pump",
    area: "Azampur, Uttara",
    city: "Dhaka",
    postalCode: "1230",
    country: "BD",
  },
} as const;

/** The office address on one or two lines. */
export const addressLines = () => [BRAND.address.street, `${BRAND.address.area}, ${BRAND.address.city}-${BRAND.address.postalCode}, Bangladesh`];

/** Google Maps search for the office. */
export function mapsLink(): string {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent("Prime Tower, Azampur, Uttara, Dhaka 1230")}`;
}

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
