import "server-only";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { isSupabaseConfigured } from "@/lib/env";
import { createLogger } from "@/lib/logger";

const log = createLogger("dashboard-overview");
const DAY = 86400000;

export type ActivityPoint = { day: string; views: number; votes: number };
export type CommunityPeek = { people: { name: string; avatar_url: string | null; username: string | null }[]; total: number };
export type DashboardOverview = {
  views: number; viewsThisMonth: number;
  votes: number; votesThisMonth: number;
  launchesThisMonth: number;
  /** 90 days, oldest first, every day present. */
  daily: ActivityPoint[];
};

const dayKey = (d: Date) => d.toISOString().slice(0, 10);
const monthStart = () => { const n = new Date(); return new Date(Date.UTC(n.getUTCFullYear(), n.getUTCMonth(), 1)); };

/**
 * Real numbers for the dashboard home: page/launch views of the member's companies (startup analytics) and votes on the
 * member's launches. Analytics tables are service-role only, so the caller must pass ids it already verified the member manages.
 */
export async function getDashboardOverview(input: { managedStartupIds: string[]; launches: { id: string; vote_count: number; created_at?: string | null }[] }): Promise<DashboardOverview> {
  const days: ActivityPoint[] = Array.from({ length: 90 }, (_, i) => ({ day: dayKey(new Date(Date.now() - (89 - i) * DAY)), views: 0, votes: 0 }));
  const base: DashboardOverview = { views: 0, viewsThisMonth: 0, votes: input.launches.reduce((s, l) => s + (l.vote_count ?? 0), 0), votesThisMonth: 0, launchesThisMonth: 0, daily: days };
  if (!isSupabaseConfigured()) return base;
  const since = days[0]?.day ?? dayKey(new Date());
  const month = monthStart();
  const index = new Map(days.map((d, i) => [d.day, i]));
  try {
    const admin = createAdminClient();
    const supabase = await createClient();
    const launchIds = input.launches.map((l) => l.id);
    const [viewsAll, votesRecent, launchRows] = await Promise.all([
      input.managedStartupIds.length
        ? admin.from("startup_analytics_daily").select("day,event_count").in("startup_id", input.managedStartupIds).in("event_type", ["page_view", "launch_view"]).limit(20000)
        : Promise.resolve({ data: [] as { day: string; event_count: number }[], error: null }),
      launchIds.length
        ? admin.from("launch_votes").select("created_at").in("launch_id", launchIds).gte("created_at", `${since}T00:00:00Z`).limit(20000)
        : Promise.resolve({ data: [] as { created_at: string }[], error: null }),
      launchIds.length
        ? supabase.from("launches").select("created_at").in("id", launchIds).gte("created_at", month.toISOString())
        : Promise.resolve({ data: [] as { created_at: string }[], error: null }),
    ]);
    if (viewsAll.error) log.warn("dashboard views query failed", { error: viewsAll.error.message });
    if (votesRecent.error) log.warn("dashboard votes query failed", { error: votesRecent.error.message });
    const monthKey = dayKey(month);
    for (const row of (viewsAll.data ?? []) as { day: string; event_count: number }[]) {
      const n = Number(row.event_count) || 0;
      base.views += n;
      if (row.day >= monthKey) base.viewsThisMonth += n;
      const i = index.get(row.day);
      if (i !== undefined) days[i]!.views += n;
    }
    for (const row of (votesRecent.data ?? []) as { created_at: string }[]) {
      const key = row.created_at.slice(0, 10);
      if (key >= monthKey) base.votesThisMonth += 1;
      const i = index.get(key);
      if (i !== undefined) days[i]!.votes += 1;
    }
    base.launchesThisMonth = (launchRows.data ?? []).length;
  } catch (err) {
    log.error("dashboard overview failed", err);
  }
  return base;
}

/** A few recently joined, discoverable members for the "Buna Community" card. */
export async function getCommunityPeek(excludeId: string): Promise<CommunityPeek> {
  if (!isSupabaseConfigured()) return { people: [], total: 0 };
  try {
    const supabase = await createClient();
    const { data, count } = await supabase.from("public_profiles").select("id, display_name, avatar_url, username", { count: "exact" })
      .eq("is_discoverable_founder", true).neq("id", excludeId).not("avatar_url", "is", null).limit(4);
    const people = ((data ?? []) as { display_name: string; avatar_url: string | null; username: string | null }[]).map((p) => ({ name: p.display_name, avatar_url: p.avatar_url, username: p.username }));
    return { people, total: count ?? people.length };
  } catch (err) {
    log.error("community peek failed", err);
    return { people: [], total: 0 };
  }
}
