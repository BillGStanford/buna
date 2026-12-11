import "server-only";
import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import { getUser } from "@/lib/auth/session";
import { isSupabaseConfigured } from "@/lib/env";
import { isKnownCountry } from "@/lib/geo";
import { DIRECTORY_PAGE_SIZE } from "./constants";
import type { DirectoryParams } from "./params";
import type { MemberRole } from "@/lib/permissions";

export type StartupCardData = {
  id: string;
  slug: string;
  name: string;
  tagline: string | null;
  logo_url: string | null;
  country: string | null;
  city: string | null;
  stage: string | null;
  verification_status: string;
  is_featured: boolean;
  is_demo: boolean;
  published_at: string | null;
  updated_at: string;
  category: { slug: string; name: string } | null;
  follower_count?: number;
  views_7d?: number;
  activity_at?: string | null;
  trend_score?: number;
  rising_score?: number;
  match_reason?: string;
};

export type CategoryOption = { id: string; slug: string; name: string };
export type CategoryCount = { slug: string; name: string; startup_count: number };

const CARD_COLUMNS =
  "id, slug, name, tagline, logo_url, country, city, stage, verification_status, is_featured, is_demo, published_at, updated_at, category:categories(slug, name)";

function asCard(row: unknown): StartupCardData {
  const r = row as StartupCardData & { category: unknown };
  const category = Array.isArray(r.category) ? (r.category[0] ?? null) : r.category;
  return {
    ...r,
    category: (category as StartupCardData["category"]) ?? null,
    follower_count: Number(r.follower_count ?? 0),
    views_7d: Number(r.views_7d ?? 0),
    trend_score: Number(r.trend_score ?? 0),
    rising_score: Number(r.rising_score ?? 0),
  };
}

export const listCategories = cache(async (): Promise<CategoryOption[]> => {
  if (!isSupabaseConfigured()) return [];
  const supabase = await createClient();
  const { data, error } = await supabase.from("categories").select("id, slug, name").eq("is_active", true).order("sort_order");
  if (error) throw error;
  return (data ?? []) as CategoryOption[];
});

/**
 * Public directory query. `status = published` is explicit: row-level security would also show a
 * signed-in founder their own drafts, which must never appear in public listings.
 */
export async function listStartups(p: DirectoryParams, _categories: CategoryOption[]): Promise<{ items: StartupCardData[]; total: number }> {
  if (!isSupabaseConfigured()) return { items: [], total: 0 };
  const supabase = await createClient();
  const rpc = supabase.rpc as unknown as (
    name: string,
    args: Record<string, unknown>,
    options?: { count?: "exact" }
  ) => { range: (from: number, to: number) => PromiseLike<{ data: unknown[] | null; count: number | null; error: { code?: string; message: string } | null }> };

  const args = {
    p_feed: p.feed, p_query: p.q, p_country: p.country, p_city: p.city,
    p_category_slug: p.category, p_stage: p.stage, p_fundraising_status: p.fundraisingStatus,
    p_funding_round: p.fundingRound, p_business_model: p.businessModel,
    p_target_geography: p.targetGeography, p_verification_status: p.verificationStatus, p_sort: p.sort,
  };
  const from = (p.page - 1) * DIRECTORY_PAGE_SIZE;
  const query = rpc.call(supabase, "discover_public_startups", args, { count: "exact" });
  const { data, count, error } = await query.range(from, from + DIRECTORY_PAGE_SIZE - 1);

  // PostgREST returns 416/PGRST103 when the requested range starts after the final row.
  // Re-run the first range to obtain the exact count so the page can redirect to the last page.
  if (error?.code === "PGRST103") {
    const firstPage = await rpc.call(supabase, "discover_public_startups", args, { count: "exact" })
      .range(0, DIRECTORY_PAGE_SIZE - 1);
    if (firstPage.error) throw firstPage.error;
    return { items: [], total: firstPage.count ?? 0 };
  }
  if (error) throw error;
  return { items: (data ?? []).map(asCard), total: count ?? 0 };
}

export async function getHomeData(): Promise<{ featured: StartupCardData[]; recent: StartupCardData[]; categories: CategoryCount[] }> {
  if (!isSupabaseConfigured()) return { featured: [], recent: [], categories: [] };
  const supabase = await createClient();
  const [featured, recent, counts] = await Promise.all([
    supabase.from("startups").select(CARD_COLUMNS).eq("status", "published").eq("is_featured", true)
      .order("updated_at", { ascending: false, nullsFirst: false })
      .order("published_at", { ascending: false, nullsFirst: false }).limit(1000),
    supabase.from("startups").select(CARD_COLUMNS).eq("status", "published")
      .order("published_at", { ascending: false, nullsFirst: false }).order("id").limit(6),
    supabase.rpc("published_ecosystem_sector_breakdown"),
  ]);
  if (featured.error) throw featured.error;
  if (recent.error) throw recent.error;
  return {
    featured: (featured.data ?? []).map(asCard),
    recent: (recent.data ?? []).map(asCard),
    categories: ((counts.data ?? []) as { slug: string; name: string; startup_count: number | string }[])
      .map((c) => ({ slug: c.slug, name: c.name, startup_count: Number(c.startup_count) })),
  };
}

export type StartupProfile = {
  id: string;
  slug: string;
  name: string;
  tagline: string | null;
  description: string | null;
  problem_statement: string | null;
  solution: string | null;
  target_customers: string[];
  target_geographies: string[];
  market_opportunity: string | null;
  business_model: string | null;
  funding_round: string | null;
  fundraising_status: string;
  funding_target: number | null;
  funding_currency: string;
  logo_url: string | null;
  website_url: string | null;
  country: string | null;
  city: string | null;
  stage: string | null;
  founded_year: number | null;
  tags: string[];
  status: string;
  verification_status: string;
  verified_at: string | null;
  is_demo: boolean;
  published_at: string | null;
  updated_at: string;
  hiring_status: string;
  is_product_live: boolean;
  category_id?: string | null;
  is_featured?: boolean;
  category: { slug: string; name: string } | null;
  changelog: { id: string; title: string; body: string; version: string | null; released_on: string }[];
  milestones: { id: string; title: string; description: string | null; target_date: string | null; completed_at: string | null }[];
  announcements: { id: string; title: string; body: string; announcement_type: string; published_at: string }[];
  products: { id: string; name: string; description: string | null; url: string | null }[];
  links: { id: string; kind: string; url: string; label: string | null }[];
  media: { id: string; url: string; alt_text: string | null }[];
  team: { user_id: string; public_title: string | null; display_name: string; username: string; avatar_url: string | null }[];
  viewerRole: MemberRole | null;
};

/**
 * Loads a startup by slug under the viewer's own session. Visitors only ever receive published
 * startups (row-level security); a team member also receives their own draft, which powers preview.
 */
export const getStartupProfile = cache(async (slug: string): Promise<StartupProfile | null> => {
  if (!isSupabaseConfigured()) return null;
  const supabase = await createClient();
  const { data: row, error } = await supabase
    .from("startups")
    .select("*, category:categories(slug, name)")
    .eq("slug", slug)
    .maybeSingle();
  // Throw a real Error (Supabase errors are plain objects, which Next's dev overlay cannot render).
  if (error) throw new Error(`Could not load startup "${slug}": ${error.message}`);
  if (!row) return null;

  const [products, links, media, members, changelog, milestones, announcements, user] = await Promise.all([
    supabase.from("startup_products").select("id, name, description, url").eq("startup_id", row.id).order("sort_order").order("created_at"),
    supabase.from("startup_links").select("id, kind, url, label").eq("startup_id", row.id).order("created_at"),
    supabase.from("startup_media").select("id, url, alt_text").eq("startup_id", row.id).eq("kind", "gallery").order("sort_order").order("created_at"),
    supabase.from("startup_members").select("user_id, role, is_public, public_title").eq("startup_id", row.id),
    supabase.from("startup_changelog").select("id,title,body,version,released_on").eq("startup_id",row.id).eq("is_public",true).order("released_on",{ascending:false}),
    supabase.from("startup_milestones").select("id,title,description,target_date,completed_at").eq("startup_id",row.id).eq("is_public",true).order("sort_order").order("target_date"),
    supabase.from("startup_announcements").select("id,title,body,announcement_type,published_at").eq("startup_id",row.id).eq("is_public",true).not("published_at","is",null).order("published_at",{ascending:false}),
    getUser(),
  ]);

  const memberRows = (members.data ?? []) as { user_id: string; role: MemberRole; is_public: boolean; public_title: string | null }[];
  const publicMembers = memberRows.filter((m) => m.is_public);
  let team: StartupProfile["team"] = [];
  if (publicMembers.length > 0) {
    const { data: people } = await supabase
      .from("public_profiles")
      .select("id, username, display_name, avatar_url")
      .in("id", publicMembers.map((m) => m.user_id));
    const byId = new Map((people ?? []).map((p) => [p.id as string, p]));
    team = publicMembers.flatMap((m) => {
      const p = byId.get(m.user_id);
      return p ? [{ user_id: m.user_id, public_title: m.public_title, display_name: p.display_name as string, username: p.username as string, avatar_url: (p.avatar_url as string | null) ?? null }] : [];
    });
  }

  const category = Array.isArray(row.category) ? (row.category[0] ?? null) : (row.category ?? null);
  return {
    ...(row as Omit<StartupProfile, "products" | "links" | "media" | "team" | "viewerRole" | "category">),
    category,
    changelog: (changelog.data ?? []) as StartupProfile["changelog"],
    milestones: (milestones.data ?? []) as StartupProfile["milestones"],
    announcements: (announcements.data ?? []) as StartupProfile["announcements"],
    products: (products.data ?? []) as StartupProfile["products"],
    links: (links.data ?? []) as StartupProfile["links"],
    media: (media.data ?? []) as StartupProfile["media"],
    team,
    viewerRole: user ? (memberRows.find((m) => m.user_id === user.id)?.role ?? null) : null,
  };
});

/** An old slug (kept in startup_slug_history) → the startup's current slug, for permanent redirects. */
export async function resolveRetiredSlug(slug: string): Promise<string | null> {
  const supabase = await createClient();
  const { data: merged } = await supabase.rpc("resolve_merged_startup_slug", { p_slug: slug });
  if (typeof merged === "string" && merged) return merged;
  const { data: history } = await supabase.from("startup_slug_history").select("startup_id").eq("slug", slug).maybeSingle();
  if (!history?.startup_id) return null;
  const { data: startup } = await supabase.from("startups").select("slug,status").eq("id", history.startup_id).eq("status", "published").maybeSingle();
  return startup?.slug ?? null;
}

export async function getSitemapStartups(): Promise<{ slug: string; updated_at: string }[]> {
  if (!isSupabaseConfigured()) return [];
  try {
    const supabase = await createClient();
    const { data } = await supabase.from("startups").select("slug, updated_at").eq("status", "published").eq("is_demo", false)
      .order("published_at", { ascending: false }).limit(5000);
    return (data ?? []) as { slug: string; updated_at: string }[];
  } catch {
    return [];
  }
}

// ---------------- owner workspace ----------------

export type MyStartup = {
  role: MemberRole;
  id: string;
  slug: string;
  name: string;
  tagline: string | null;
  logo_url: string | null;
  status: string;
  verification_status: string;
  is_demo: boolean;
};

export async function listMyStartups(userId: string): Promise<MyStartup[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("startup_members")
    .select("role, startup:startups(id, slug, name, tagline, logo_url, status, verification_status, is_demo)")
    .eq("user_id", userId)
    .order("created_at", { ascending: false });
  if (error) throw error;
  return (data ?? []).flatMap((row) => {
    const s = (Array.isArray(row.startup) ? row.startup[0] : row.startup) as Omit<MyStartup, "role"> | undefined;
    return s ? [{ ...s, role: row.role as MemberRole }] : [];
  });
}

export type ManagedStartup = {
  role: MemberRole;
  startup: Record<string, unknown> & {
    id: string; slug: string; name: string; tagline: string | null; description: string | null; logo_url: string | null;
    website_url: string | null; country: string | null; city: string | null; category_id: string | null; stage: string | null;
    founded_year: number | null; tags: string[]; status: string; verification_status: string; is_demo: boolean;
  };
};

/**
 * Loads a startup for the owner workspace. Membership is checked explicitly: a published startup is
 * readable by everyone, so being able to select the row proves nothing about being allowed to manage it.
 */
export const getManagedStartup = cache(async (startupId: string, userId: string): Promise<ManagedStartup | null> => {
  const supabase = await createClient();
  const { data: membership } = await supabase
    .from("startup_members").select("role").eq("startup_id", startupId).eq("user_id", userId).maybeSingle();
  if (!membership) return null;
  const { data: startup } = await supabase.from("startups").select("*").eq("id", startupId).maybeSingle();
  if (!startup) return null;
  return { role: membership.role as MemberRole, startup: startup as ManagedStartup["startup"] };
});

export async function getManagedChildren(startupId: string) {
  const supabase = await createClient();
  const [products, links, media] = await Promise.all([
    supabase.from("startup_products").select("id, name, description, url, content_type, file_name, storage_path").eq("startup_id", startupId).order("sort_order").order("created_at"),
    supabase.from("startup_links").select("id, kind, url, label").eq("startup_id", startupId).order("created_at"),
    supabase.from("startup_media").select("id, url, alt_text, storage_path").eq("startup_id", startupId).eq("kind", "gallery").order("sort_order").order("created_at"),
  ]);
  return {
    products: (products.data ?? []) as { id: string; name: string; description: string | null; url: string | null; content_type: "external_link" | "file_upload"; file_name: string | null; storage_path: string | null }[],
    links: (links.data ?? []) as { id: string; kind: string; url: string; label: string | null }[],
    media: (media.data ?? []) as { id: string; url: string; alt_text: string | null; storage_path: string }[],
  };
}


export async function getSitemapDiscoveryLandings(): Promise<{ countries: string[]; sectors: string[] }> {
  if (!isSupabaseConfigured()) return { countries: [], sectors: [] };
  const supabase = await createClient();
  const [countriesResult, sectorsResult] = await Promise.all([
    supabase.rpc("published_ecosystem_country_breakdown"),
    supabase.rpc("published_ecosystem_sector_breakdown"),
  ]);
  if (countriesResult.error) throw countriesResult.error;
  if (sectorsResult.error) throw sectorsResult.error;
  const countries = [...new Set(((countriesResult.data ?? []) as { country: string }[]).map((row) => row.country).filter((country) => Boolean(country) && isKnownCountry(country)))];
  const categories = await listCategories();
  const categorySlugs = new Map(categories.map((category) => [category.name, category.slug]));
  const sectors = [...new Set(((sectorsResult.data ?? []) as { sector: string; company_count: number | string }[])
    .filter((row) => Number(row.company_count) > 0).map((row) => categorySlugs.get(row.sector)).filter((slug): slug is string => Boolean(slug)))];
  return { countries, sectors };
}
