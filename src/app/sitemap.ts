import type { MetadataRoute } from "next";
import { FREE_TOOLS } from "@/lib/tools/registry";
import { getSiteUrl } from "@/lib/env";
import { marketingImagePath } from "@/lib/marketing/constants";
import { getSitemapStartups } from "@/lib/startups/queries";
import { getSitemapLaunches } from "@/lib/launches/queries";
import { getSitemapOpportunities } from "@/lib/opportunities/queries";
import { getSitemapFounders, getSitemapInvestors } from "@/lib/people/queries";
import { getSitemapDiscoveryLandings } from "@/lib/startups/queries";

// Always generated per request: it reflects the database, which a build-time snapshot would freeze.
export const dynamic = "force-dynamic";

/** Public, indexable routes only: published, non-demo startups and launches. Drafts and unpublished profiles never appear. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const site = getSiteUrl();
  const [startups, launches, opportunities, founders, investors, landings] = await Promise.all([getSitemapStartups(), getSitemapLaunches(), getSitemapOpportunities(), getSitemapFounders(), getSitemapInvestors(), getSitemapDiscoveryLandings()]);
  return [
    { url: `${site}/`, changeFrequency: "daily", priority: 1 },
    { url: `${site}/startups`, changeFrequency: "daily", priority: 0.9 },
    { url: `${site}/launches`, changeFrequency: "hourly", priority: 0.9 },
    { url: `${site}/leaderboard`, changeFrequency: "hourly", priority: 0.8 },
    { url: `${site}/opportunities`, changeFrequency: "daily", priority: 0.9 },
    { url: `${site}/founders`, changeFrequency: "daily", priority: 0.7 },
    { url: `${site}/investors`, changeFrequency: "weekly", priority: 0.7 },
    { url: `${site}/tools`, changeFrequency: "weekly" as const, priority: 0.8 },
    ...FREE_TOOLS.map((t) => ({ url: `${site}/tools/${t.slug}`, changeFrequency: "monthly" as const, priority: 0.8 })),
    ...["about", "help", "contact", "privacy", "terms", "guidelines"].map((p) => ({ url: `${site}/${p}`, changeFrequency: "monthly" as const, priority: 0.4 })),
    ...landings.countries.map((country) => ({ url: `${site}/ecosystem/countries/${country.toLowerCase()}`, changeFrequency: "weekly" as const, priority: 0.6 })),
    ...landings.sectors.map((sector) => ({ url: `${site}/ecosystem/sectors/${sector}`, changeFrequency: "weekly" as const, priority: 0.6 })),
    ...startups.map((s) => ({
      url: `${site}/startups/${s.slug}`,
      lastModified: new Date(s.updated_at),
      changeFrequency: "weekly" as const,
      priority: 0.7,
      images: [`${site}${marketingImagePath("startups", s.slug)}`],
    })),
    ...opportunities.map((o) => ({ url: `${site}/opportunities/${o.slug}`, lastModified: new Date(o.updated_at), changeFrequency: "daily" as const, priority: 0.6 })),
    ...investors.map((i) => ({ url: `${site}/investors/${i.slug}`, lastModified: new Date(i.updated_at), changeFrequency: "weekly" as const, priority: 0.5 })),
    ...founders.map((f) => ({ url: `${site}/founders/${f.username}`, changeFrequency: "weekly" as const, priority: 0.4 })),
    ...launches.map((l) => ({ url: `${site}/launches/${l.slug}`, lastModified: new Date(l.updated_at), changeFrequency: "daily" as const, priority: 0.6, images: [`${site}${marketingImagePath("launches", l.slug)}`] })),
  ];
}
