import { copyFor, localizedCountry } from "./copy";
import type { MarketingLang } from "./constants";
import type { MarketingData } from "./types";

const UTC_DATE = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

function shortDate(iso: string | null): string | null {
  if (!iso) return null;
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? null : UTC_DATE.format(d);
}

export type FrameFacts = {
  eyebrow: string;
  badgeLine: string;
  /** Short facts shown as chips (max 4). The "verified" tick is drawn separately. */
  chips: string[];
  verified: boolean;
  tagline: string | null;
};

const clamp = (s: string, n: number) => (s.length > n ? `${s.slice(0, n - 1).trimEnd()}…` : s);

/** Decide which public facts appear on an image, in the requested language. Pure and unit-tested. */
export function frameFacts(data: MarketingData, lang: MarketingLang): FrameFacts {
  const copy = copyFor(lang);
  const key = data.kind === "startups" ? "startup" : data.upcoming ? "launching" : "launched";
  const chips: string[] = [];
  if (data.category) chips.push(clamp(data.category, 28));

  if (data.kind === "startups") {
    const stage = data.stage ? (copy.stage[data.stage] ?? null) : null;
    if (stage) chips.push(stage);
    const place = [data.city, localizedCountry(data.countryCode, data.countryEnglish, lang)].filter(Boolean).join(", ");
    if (place) chips.push(clamp(place, 34));
    if (data.foundedYear && data.foundedYear > 1900 && data.foundedYear <= new Date().getUTCFullYear()) chips.push(copy.since(data.foundedYear));
  } else if (data.upcoming) {
    const date = shortDate(data.launchDate);
    if (date) chips.push(copy.launchingOn(date));
  } else if (data.votes > 0) {
    chips.push(copy.votes(data.votes));
  }

  return {
    eyebrow: copy.eyebrow[key],
    badgeLine: copy.badgeLine[key],
    chips: chips.slice(0, 4),
    verified: data.kind === "startups" && data.verified,
    tagline: data.tagline?.trim() ? clamp(data.tagline.trim(), 140) : null,
  };
}
