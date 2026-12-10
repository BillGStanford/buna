import "server-only";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/env";
import { createLogger } from "@/lib/logger";

const log = createLogger("stats");

export type PlatformStats = { startups: number; founders: number; countries: number };
export type LaunchStats = { launches: number; votes: number; comments: number; daily: { day: string; votes: number }[] };

/** Real counts for the home page stat row. Africa has 54 countries; that number is a fact, not a metric. */
export async function getPlatformStats(): Promise<PlatformStats> {
  const empty = { startups: 0, founders: 0, countries: 54 };
  if (!isSupabaseConfigured()) return empty;
  try {
    const supabase = await createClient();
    const [startups, founders] = await Promise.all([
      supabase.from("startups").select("id", { count: "exact", head: true }).eq("status", "published"),
      supabase.from("public_profiles").select("id", { count: "exact", head: true }).eq("is_discoverable_founder", true),
    ]);
    return { startups: startups.count ?? 0, founders: founders.count ?? 0, countries: 54 };
  } catch (err) {
    log.error("platform stats failed", err);
    return empty;
  }
}

/** Launch totals plus votes per competition day for the last 30 days (sparkline). */
export async function getLaunchStats(): Promise<LaunchStats> {
  const empty: LaunchStats = { launches: 0, votes: 0, comments: 0, daily: [] };
  if (!isSupabaseConfigured()) return empty;
  try {
    const supabase = await createClient();
    const since = new Date(Date.now() - 30 * 86400000).toISOString().slice(0, 10);
    const [{ data, count }, recent] = await Promise.all([
      supabase.from("launches").select("vote_count, comment_count", { count: "exact" }).eq("status", "published").limit(5000),
      supabase.from("launches").select("competition_day, vote_count").eq("status", "published").gte("competition_day", since).limit(2000),
    ]);
    const rows = (data ?? []) as { vote_count: number | null; comment_count: number | null }[];
    const byDay = new Map<string, number>();
    for (let i = 29; i >= 0; i--) byDay.set(new Date(Date.now() - i * 86400000).toISOString().slice(0, 10), 0);
    for (const r of (recent.data ?? []) as { competition_day: string | null; vote_count: number | null }[]) {
      if (r.competition_day && byDay.has(r.competition_day)) byDay.set(r.competition_day, (byDay.get(r.competition_day) ?? 0) + (r.vote_count ?? 0));
    }
    return {
      launches: count ?? rows.length,
      votes: rows.reduce((s, r) => s + (r.vote_count ?? 0), 0),
      comments: rows.reduce((s, r) => s + (r.comment_count ?? 0), 0),
      daily: [...byDay].map(([day, votes]) => ({ day, votes })),
    };
  } catch (err) {
    log.error("launch stats failed", err);
    return empty;
  }
}

/** 1234 → "1.2K+", 18 → "18". Shows "+" only on rounded values. */
export function compactStat(n: number): string {
  if (n < 1000) return String(n);
  if (n < 1_000_000) return `${(n / 1000).toFixed(n < 10_000 ? 1 : 0).replace(/\.0$/, "")}K+`;
  return `${(n / 1_000_000).toFixed(1).replace(/\.0$/, "")}M+`;
}
