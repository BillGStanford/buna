import type { MarketingKind } from "./constants";

/**
 * The only facts a marketing image may show. Deliberately public-profile fields only: no revenue,
 * funding, metrics or investor-visible data (those have their own visibility controls and must never
 * leak into a shareable picture).
 */
export type MarketingData = {
  kind: MarketingKind;
  slug: string;
  name: string;
  tagline: string | null;
  /** PNG data URI, already size-limited and fetched from Buna storage; null renders a monogram. */
  logoDataUri: string | null;
  category: string | null;
  stage: string | null;
  countryCode: string | null;
  countryEnglish: string | null;
  city: string | null;
  foundedYear: number | null;
  verified: boolean;
  votes: number;
  /** Launches only: scheduled but not live yet. */
  upcoming: boolean;
  /** Launches only: ISO date the launch goes live, shown when upcoming. */
  launchDate: string | null;
};
