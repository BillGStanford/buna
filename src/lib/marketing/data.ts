import "server-only";
import { countryName } from "@/lib/geo";
import { createPublicClient } from "@/lib/supabase/public";
import { fetchLogoDataUri } from "./logo";
import type { MarketingKind } from "./constants";
import type { MarketingData } from "./types";

const one = <T,>(v: unknown): T | null => (Array.isArray(v) ? ((v[0] as T) ?? null) : ((v as T) ?? null));

type StartupRow = {
  slug: string; name: string; tagline: string | null; logo_url: string | null; country: string | null; city: string | null;
  stage: string | null; founded_year: number | null; verification_status: string | null; category: unknown;
};
type LaunchRow = {
  slug: string; name: string; tagline: string | null; logo_url: string | null; status: string; launch_date: string | null; vote_count: number | null;
  category: unknown; startup: unknown;
};

/**
 * Public data for a marketing image, read with the cookie-less anonymous client so it can only ever
 * see what any visitor could see. Returns null (-> 404) for anything not publicly listed:
 * drafts, in-review, rejected/removed items and fictional demo records.
 */
export async function getMarketingData(kind: MarketingKind, slug: string): Promise<MarketingData | null> {
  const supabase = createPublicClient();
  if (!supabase) return null;

  if (kind === "startups") {
    const { data } = await supabase
      .from("startups")
      .select("slug, name, tagline, logo_url, country, city, stage, founded_year, verification_status, category:categories(name)")
      .eq("slug", slug)
      .eq("status", "published")
      .eq("is_demo", false)
      .maybeSingle();
    if (!data) return null;
    const r = data as unknown as StartupRow;
    return {
      kind, slug: r.slug, name: r.name, tagline: r.tagline,
      logoDataUri: await fetchLogoDataUri(r.logo_url),
      category: one<{ name: string }>(r.category)?.name ?? null,
      stage: r.stage, countryCode: r.country, countryEnglish: countryName(r.country), city: r.city,
      foundedYear: r.founded_year, verified: r.verification_status === "verified", votes: 0, upcoming: false, launchDate: null,
    };
  }

  const { data } = await supabase
    .from("launches")
    .select("slug, name, tagline, logo_url, status, launch_date, vote_count, category:categories(name), startup:startups(logo_url)")
    .eq("slug", slug)
    .in("status", ["published", "scheduled"])
    .eq("is_demo", false)
    .maybeSingle();
  if (!data) return null;
  const r = data as unknown as LaunchRow;
  const logo = r.logo_url ?? one<{ logo_url: string | null }>(r.startup)?.logo_url ?? null;
  return {
    kind, slug: r.slug, name: r.name, tagline: r.tagline,
    logoDataUri: await fetchLogoDataUri(logo),
    category: one<{ name: string }>(r.category)?.name ?? null,
    stage: null, countryCode: null, countryEnglish: null, city: null, foundedYear: null, verified: false,
    votes: r.vote_count ?? 0, upcoming: r.status === "scheduled", launchDate: r.launch_date,
  };
}
