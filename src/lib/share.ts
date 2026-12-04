/** Referral codes are 10 hex characters (see migration 0018). */
export const REFERRAL_CODE_RE = /^[A-F0-9]{10}$/;
export const REFERRAL_COOKIE = "buna_ref";

export function withReferral(url: string, code: string | null | undefined): string {
  if (!code || !REFERRAL_CODE_RE.test(code)) return url;
  const u = new URL(url);
  u.searchParams.set("ref", code);
  return u.toString();
}

export function shareTargets(url: string, text: string) {
  const u = encodeURIComponent(url);
  const t = encodeURIComponent(text);
  return [
    { name: "Telegram", href: `https://t.me/share/url?url=${u}&text=${t}` },
    { name: "WhatsApp", href: `https://wa.me/?text=${encodeURIComponent(`${text} ${url}`)}` },
    { name: "X", href: `https://twitter.com/intent/tweet?url=${u}&text=${t}` },
    { name: "LinkedIn", href: `https://www.linkedin.com/sharing/share-offsite/?url=${u}` },
    { name: "Facebook", href: `https://www.facebook.com/sharer/sharer.php?u=${u}` },
    { name: "Email", href: `mailto:?subject=${t}&body=${u}` },
  ];
}

/** The existing referral rewards, worded once for every share surface. */
export const REFERRAL_REWARD_TEXT = "Each signup earns you 100 points toward Buna rewards: Founding Supporter (3), Founder Circle (5) and Community Builder (10).";
