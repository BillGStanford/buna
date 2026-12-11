import "server-only";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { isSupabaseConfigured } from "@/lib/env";
import type { RelatedItem } from "@/components/profile/profile-cards";

const DAY = 86_400_000;

/** Totals across a company's published launches (votes and comments are public counts). */
export async function getStartupLaunchTotals(startupId: string): Promise<{ votes: number; comments: number; launchIds: string[] }> {
  const empty = { votes: 0, comments: 0, launchIds: [] as string[] };
  if (!isSupabaseConfigured()) return empty;
  try {
    const supabase = await createClient();
    const { data, error } = await supabase.from("launches").select("id, vote_count, comment_count").eq("startup_id", startupId).eq("status", "published").limit(500);
    if (error || !data) return empty;
    return {
      votes: data.reduce((s, r) => s + (Number(r.vote_count) || 0), 0),
      comments: data.reduce((s, r) => s + (Number(r.comment_count) || 0), 0),
      launchIds: data.map((r) => r.id as string),
    };
  } catch {
    return empty;
  }
}

/**
 * Cumulative upvotes per bucket (default: per day over the last 30 days) for the given launches, for the stats sparkline.
 * Vote rows are private to their voter under RLS, so this reads them with the service role, but only ever returns
 * bucketed counts for launches the caller has already confirmed are published (public vote totals). Returns [] on any failure.
 */
export async function getVoteTrend(launchIds: string[], opts: { buckets?: number; bucketMs?: number; end?: Date } = {}): Promise<number[]> {
  const { buckets = 30, bucketMs = DAY } = opts;
  if (!isSupabaseConfigured() || !launchIds.length) return [];
  try {
    const end = opts.end && opts.end.getTime() < Date.now() ? opts.end : new Date();
    const since = new Date(end.getTime() - buckets * bucketMs);
    const admin = createAdminClient();
    const { data, error } = await admin.from("launch_votes").select("created_at").in("launch_id", launchIds.slice(0, 200)).gte("created_at", since.toISOString()).lte("created_at", end.toISOString()).limit(20000);
    if (error || !data) return [];
    const counts = new Array<number>(buckets).fill(0);
    for (const row of data as { created_at: string }[]) {
      const i = Math.min(buckets - 1, Math.floor((new Date(row.created_at).getTime() - since.getTime()) / bucketMs));
      if (i >= 0) counts[i]! += 1;
    }
    let run = 0;
    return counts.map((n) => (run += n));
  } catch {
    return [];
  }
}

/** Other published startups in the same category, with their public launch vote totals. */
export async function getRelatedStartups(startup: { id: string; category_id?: string | null }, limit = 3): Promise<RelatedItem[]> {
  if (!isSupabaseConfigured()) return [];
  try {
    const supabase = await createClient();
    let q = supabase.from("startups").select("id, slug, name, tagline, logo_url").eq("status", "published").eq("is_demo", false).neq("id", startup.id);
    if (startup.category_id) q = q.eq("category_id", startup.category_id);
    const { data, error } = await q.order("published_at", { ascending: false, nullsFirst: false }).limit(limit);
    if (error || !data?.length) return [];
    const { data: launches } = await supabase.from("launches").select("startup_id, vote_count").eq("status", "published").in("startup_id", data.map((r) => r.id as string));
    const votes = new Map<string, number>();
    for (const l of (launches ?? []) as { startup_id: string; vote_count: number | null }[]) votes.set(l.startup_id, (votes.get(l.startup_id) ?? 0) + (l.vote_count ?? 0));
    return data.map((r) => ({ href: `/startups/${r.slug}`, name: r.name as string, tagline: (r.tagline as string | null) ?? null, logo: (r.logo_url as string | null) ?? null, votes: votes.get(r.id as string) ?? 0 }));
  } catch {
    return [];
  }
}

/** Compact number: 12400 → "12.4K". */
export function compactNumber(n: number): string {
  return new Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 1 }).format(n);
}
