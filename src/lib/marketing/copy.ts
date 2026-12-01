import type { MarketingKind, MarketingLang } from "./constants";

/**
 * Every word that appears on a marketing image, in English and Amharic, in ONE place so a native
 * speaker can review and tune the wording without touching layout code.
 * Amharic uses Latin digits and Gregorian dates on purpose: they are unambiguous next to the
 * Ethiopian calendar and render the same in every font.
 */
export type Copy = {
  /** Small uppercase pill: what this image is. */
  eyebrow: { startup: string; launched: string; launching: string };
  /** Two-line label on the embeddable badge. */
  badgeLine: { startup: string; launched: string; launching: string };
  /** Footer call to action next to the URL. */
  cta: string;
  verified: string;
  since: (year: number) => string;
  votes: (n: number) => string;
  launchingOn: (date: string) => string;
  stage: Record<string, string>;
};

const EN: Copy = {
  eyebrow: { startup: "STARTUPS ON BUNA", launched: "LAUNCHED ON BUNA", launching: "LAUNCHING ON BUNA" },
  badgeLine: { startup: "LISTED ON BUNA", launched: "LAUNCHED ON BUNA", launching: "LAUNCHING ON BUNA" },
  cta: "Discover African startups",
  verified: "Verified by Buna",
  since: (y) => `Since ${y}`,
  votes: (n) => `${n.toLocaleString("en-US")} ${n === 1 ? "vote" : "votes"}`,
  launchingOn: (d) => `Launching ${d}`,
  stage: { idea: "Idea", prototype: "Prototype", mvp: "MVP", early_revenue: "Early revenue", growth: "Growth", scale: "Scale" },
};

const AM: Copy = {
  eyebrow: { startup: "ስታርትአፕ በቡና", launched: "በቡና ላይ ተጀመረ", launching: "በቡና ላይ ሊጀመር ነው" },
  badgeLine: { startup: "በቡና ላይ ይገኛል", launched: "በቡና ላይ ተጀመረ", launching: "በቡና ላይ ሊጀመር ነው" },
  cta: "የአፍሪካ ስታርትአፕ ኩባንያዎችን ያግኙ",
  verified: "በቡና የተረጋገጠ",
  since: (y) => `ከ${y} ጀምሮ`,
  votes: (n) => `${n.toLocaleString("en-US")} ድምፅ`,
  launchingOn: (d) => `ይጀምራል · ${d}`,
  stage: { idea: "ሐሳብ", prototype: "ፕሮቶታይፕ", mvp: "MVP", early_revenue: "የመጀመሪያ ገቢ", growth: "እድገት", scale: "ማስፋፊያ" },
};

export const copyFor = (lang: MarketingLang): Copy => (lang === "am" ? AM : EN);

/** Country name in the image language, falling back to the English name the site already uses. */
export function localizedCountry(code: string | null | undefined, english: string | null, lang: MarketingLang): string | null {
  if (!code) return english;
  if (lang === "en") return english;
  try {
    return new Intl.DisplayNames(["am"], { type: "region" }).of(code.toUpperCase()) ?? english;
  } catch {
    return english;
  }
}

export type CaptionInput = {
  lang: MarketingLang;
  kind: MarketingKind;
  name: string;
  tagline: string | null;
  url: string;
  upcoming?: boolean;
};

/** Ready-to-paste social caption that always carries the link back to Buna. */
export function buildCaption({ lang, kind, name, tagline, url, upcoming }: CaptionInput): string {
  const line = tagline?.trim() ? `${tagline.trim()}\n` : "";
  if (lang === "am") {
    if (kind === "startups") return `${name} በቡና ላይ ይገኛል — የአፍሪካ ስታርትአፕ ማግኛ መድረክ።\n${line}\n${url}\n\n#ቡና #Buna #AfricanStartups #Ethiopia`;
    return upcoming
      ? `🚀 በቡና ላይ ሊጀመር ነው፦ ${name}\n${line}\nአስታዋሽ ያስቀምጡ፦ ${url}\n\n#ቡና #Buna #AfricanStartups #Ethiopia`
      : `🚀 በቡና ላይ አስጀምረናል፦ ${name}\n${line}\nይመልከቱ፦ ${url}\n\n#ቡና #Buna #AfricanStartups #Ethiopia`;
  }
  if (kind === "startups") return `${name} is on Buna, the home for African startups.\n${line}\n${url}\n\n#Buna #AfricanStartups #Ethiopia`;
  return upcoming
    ? `🚀 ${name} is launching on Buna soon.\n${line}\nSet a reminder: ${url}\n\n#Buna #AfricanStartups #Ethiopia`
    : `🚀 We just launched ${name} on Buna!\n${line}\nCheck it out: ${url}\n\n#Buna #AfricanStartups #Ethiopia`;
}
