import "server-only";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/env";
import { LAUNCH_PAGE_SIZE } from "./constants";
import { hasArchiveFilters, periodSince, type LaunchParams } from "./params";
import { buildCommentTree, type CommentNode, type CommentRow } from "./comments";
import type { CategoryOption, StartupCardData } from "@/lib/startups/queries";

export type Maker = { id: string; username: string; display_name: string; avatar_url: string | null };

export type LaunchCardData = {
  id: string; slug: string; name: string; tagline: string; logo_url: string | null; tags: string[]; status: string;
  launch_date: string | null; published_at: string | null; competition_started_at: string | null; competition_ends_at: string | null; competition_day: string | null; vote_count: number; comment_count: number;
  is_featured: boolean; is_demo: boolean; submitted_by: string | null; startup_id: string | null;
  category: { slug: string; name: string } | null;
  startup: { slug: string; name: string; logo_url: string | null; country?: string | null } | null;
  maker: Maker | null;
  voted: boolean;
  canVote: boolean;
  isFollowing: boolean;
};

const CARD_COLUMNS =
  "id, slug, name, tagline, logo_url, tags, status, launch_date, published_at, competition_started_at, competition_ends_at, competition_day, vote_count, comment_count, is_featured, is_demo, submitted_by, startup_id, category:categories(slug, name), startup:startups(slug, name, logo_url, country)";

const one = <T,>(v: unknown): T | null => (Array.isArray(v) ? ((v[0] as T) ?? null) : ((v as T) ?? null));

async function decorate(rows: Record<string, unknown>[], userId: string | null): Promise<LaunchCardData[]> {
  const supabase = await createClient();
  const makerIds = [...new Set(rows.map((r) => r.submitted_by as string | null).filter((v): v is string => Boolean(v)))];
  const ids = rows.map((r) => r.id as string);
  const startupIds = [...new Set(rows.map((r) => r.startup_id as string | null).filter((v): v is string => Boolean(v)))];
  const [makers, votes, memberships, reminders] = await Promise.all([
    makerIds.length ? supabase.from("public_profiles").select("id, username, display_name, avatar_url").in("id", makerIds) : Promise.resolve({ data: [] }),
    userId && ids.length ? supabase.from("launch_votes").select("launch_id").in("launch_id", ids) : Promise.resolve({ data: [] }),
    userId && startupIds.length ? supabase.from("startup_members").select("startup_id").eq("user_id", userId).in("startup_id", startupIds) : Promise.resolve({ data: [], error: null }),
    userId && ids.length ? supabase.from("launch_reminders").select("launch_id").eq("user_id", userId).in("launch_id", ids) : Promise.resolve({ data: [] }),
  ]);
  const byId = new Map(((makers.data ?? []) as Maker[]).map((m) => [m.id, m]));
  const voted = new Set(((votes.data ?? []) as { launch_id: string }[]).map((v) => v.launch_id));
  const memberOf = new Set(((memberships.data ?? []) as { startup_id: string }[]).map((m) => m.startup_id));
  const membershipLookupFailed = Boolean(memberships.error);
  const following = new Set(((reminders.data ?? []) as { launch_id: string }[]).map((r) => r.launch_id));
  return rows.map((r) => ({
    ...(r as unknown as LaunchCardData),
    category: one(r.category),
    startup: one(r.startup),
    maker: byId.get(r.submitted_by as string) ?? null,
    voted: voted.has(r.id as string),
    isFollowing: following.has(r.id as string),
    canVote: !userId || (r.submitted_by !== userId && !memberOf.has(r.startup_id as string) && !(membershipLookupFailed && r.startup_id)),
  }));
}

export async function listLaunches(p: LaunchParams, categories: CategoryOption[], userId: string | null): Promise<{ items: LaunchCardData[]; total: number }> {
  if (!isSupabaseConfigured()) return { items: [], total: 0 };
  const supabase = await createClient();
  let categoryId: string | null = null;
  if (p.category) {
    categoryId = categories.find((c) => c.slug === p.category)?.id ?? null;
    if (!categoryId) return { items: [], total: 0 };
  }
  if (hasArchiveFilters(p)) return listArchive(p, categoryId, userId);
  const args = { p_sort: p.sort, p_category: categoryId, p_tag: p.tag || null, p_query: p.q || null, p_since: periodSince(p.period), p_limit: LAUNCH_PAGE_SIZE };
  const { data, error } = await supabase.rpc("list_launches", { ...args, p_offset: (p.page - 1) * LAUNCH_PAGE_SIZE });
  if (error) throw error;
  let rows = (data ?? []) as { id: string; total: number | string }[];
  let total = rows.length ? Number(rows[0]?.total ?? 0) : 0;
  if (rows.length === 0 && p.page > 1) {
    // past the last page: fetch the real total so the page can redirect
    const first = await supabase.rpc("list_launches", { ...args, p_limit: 1, p_offset: 0 });
    if (first.error) throw first.error;
    total = Number(((first.data ?? []) as { total: number | string }[])[0]?.total ?? 0);
    rows = [];
  }
  if (rows.length === 0) return { items: [], total };
  const ids = rows.map((r) => r.id);
  const { data: cards, error: cardError } = await supabase.from("launches").select(CARD_COLUMNS).in("id", ids);
  if (cardError) throw cardError;
  const decorated = await decorate((cards ?? []) as unknown as Record<string, unknown>[], userId);
  const byId = new Map(decorated.map((c) => [c.id, c]));
  return { items: ids.map((id) => byId.get(id)).filter((c): c is LaunchCardData => Boolean(c)), total };
}

/** Archive with date, country and performance filters. Country comes from the linked startup. */
async function listArchive(p: LaunchParams, categoryId: string | null, userId: string | null): Promise<{ items: LaunchCardData[]; total: number }> {
  const supabase = await createClient();
  const columns = p.country ? `${CARD_COLUMNS}, origin:startups!inner(country)` : CARD_COLUMNS;
  let q = supabase.from("launches").select(columns, { count: "exact" }).eq("status", "published").lte("competition_ends_at", new Date().toISOString());
  if (categoryId) q = q.eq("category_id", categoryId);
  if (p.tag) q = q.contains("tags", [p.tag]);
  if (p.q) q = q.textSearch("search", p.q, { type: "websearch", config: "english" });
  const since = periodSince(p.period);
  if (since) q = q.gte("published_at", since);
  if (p.from) q = q.gte("competition_day", p.from);
  if (p.to) q = q.lte("competition_day", p.to);
  if (p.country) q = q.eq("origin.country", p.country);
  q = p.order === "votes" ? q.order("vote_count", { ascending: false }) : p.order === "discussed" ? q.order("comment_count", { ascending: false }) : q.order("competition_day", { ascending: false });
  const start = (p.page - 1) * LAUNCH_PAGE_SIZE;
  const { data, count, error } = await q.order("id").range(start, start + LAUNCH_PAGE_SIZE - 1);
  if (error && error.code !== "PGRST103") throw error;
  return { items: await decorate((data ?? []) as unknown as Record<string, unknown>[], userId), total: count ?? 0 };
}

export async function getTrendingForHome(userId: string | null, limit = 5): Promise<LaunchCardData[]> {
  if (!isSupabaseConfigured()) return [];
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("list_launches", { p_sort: "today", p_category: null, p_tag: null, p_query: null, p_since: null, p_limit: limit, p_offset: 0 });
  if (error) throw error;
  const ids = ((data ?? []) as { id: string }[]).map((r) => r.id);
  if (ids.length === 0) return [];
  const { data: cards } = await supabase.from("launches").select(CARD_COLUMNS).in("id", ids);
  const decorated = await decorate((cards ?? []) as unknown as Record<string, unknown>[], userId);
  const byId = new Map(decorated.map((c) => [c.id, c]));
  return ids.map((id) => byId.get(id)).filter((c): c is LaunchCardData => Boolean(c));
}

export type LaunchPage = LaunchCardData & {
  description: string | null; product_url: string; demo_video_url: string | null; moderation_note: string | null; startup_id: string | null;
  media: { id: string; url: string; alt_text: string | null }[];
  canEdit: boolean;
};

export async function getLaunchPage(slug: string, userId: string | null): Promise<LaunchPage | null> {
  if (!isSupabaseConfigured()) return null;
  const supabase = await createClient();
  const { data: row, error } = await supabase
    .from("launches").select(`${CARD_COLUMNS}, description, product_url, demo_video_url, moderation_note`).eq("slug", slug).maybeSingle();
  if (error) throw error;
  if (!row) return null;
  const [card] = await decorate([row as unknown as Record<string, unknown>], userId);
  if (!card) return null;
  const r = row as unknown as { id: string; description: string | null; product_url: string; demo_video_url: string | null; moderation_note: string | null; startup_id: string | null; submitted_by: string | null };

  const { data: media } = await supabase.from("launch_media").select("id, url, alt_text").eq("launch_id", r.id).order("sort_order").order("created_at");
  let canEdit = Boolean(userId && r.submitted_by === userId);
  if (userId && !canEdit && r.startup_id) {
    const { data: m } = await supabase.from("startup_members").select("role").eq("startup_id", r.startup_id).eq("user_id", userId).maybeSingle();
    canEdit = m?.role === "owner" || m?.role === "admin" || m?.role === "editor";
  }
  return { ...card, description: r.description, product_url: r.product_url, demo_video_url: r.demo_video_url, moderation_note: r.moderation_note, startup_id: r.startup_id, media: (media ?? []) as LaunchPage["media"], canEdit };
}

export async function getComments(launchId: string): Promise<CommentNode[]> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("get_launch_comments", { p_launch_id: launchId });
  if (error) throw error;
  return buildCommentTree((data ?? []) as CommentRow[]);
}

export async function getRelatedLaunches(launch: { id: string; category: { slug: string } | null }, categories: CategoryOption[], userId: string | null): Promise<LaunchCardData[]> {
  const categoryId = categories.find((c) => c.slug === launch.category?.slug)?.id;
  if (!categoryId) return [];
  const supabase = await createClient();
  const { data } = await supabase.from("launches").select(CARD_COLUMNS).eq("status", "published").eq("category_id", categoryId).neq("id", launch.id)
    .order("published_at", { ascending: false, nullsFirst: false }).limit(4);
  return decorate((data ?? []) as unknown as Record<string, unknown>[], userId);
}

export async function getSitemapLaunches(): Promise<{ slug: string; updated_at: string }[]> {
  if (!isSupabaseConfigured()) return [];
  try {
    const supabase = await createClient();
    const { data } = await supabase.from("launches").select("slug, updated_at").eq("status", "published").eq("is_demo", false).order("published_at", { ascending: false }).limit(5000);
    return (data ?? []) as { slug: string; updated_at: string }[];
  } catch {
    return [];
  }
}

// ---------- the maker's own launches ----------
export type MyLaunch = { id: string; slug: string; name: string; tagline: string; logo_url: string | null; status: string; moderation_note: string | null; vote_count: number; comment_count: number; launch_date: string | null; tags: string[]; is_featured: boolean; created_at: string; published_at: string | null };

export async function listMyLaunches(userId: string): Promise<MyLaunch[]> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("launches")
    .select("id, slug, name, tagline, logo_url, status, moderation_note, vote_count, comment_count, launch_date, tags, is_featured, created_at, published_at")
    .eq("submitted_by", userId).order("created_at", { ascending: false });
  if (error) throw error;
  return (data ?? []) as MyLaunch[];
}

export type ManagedLaunch = {
  id: string; slug: string; name: string; tagline: string; description: string | null; logo_url: string | null; product_url: string;
  demo_video_url: string | null; startup_id: string | null; category_id: string | null; tags: string[]; launch_date: string | null;
  status: string; moderation_note: string | null; vote_count: number; submitted_by: string | null;
  media: { id: string; url: string; alt_text: string | null; storage_path: string }[];
};

/** Loads a launch for editing. Access is checked explicitly: published launches are readable by everyone. */
export async function getManagedLaunch(launchId: string, userId: string): Promise<ManagedLaunch | null> {
  const supabase = await createClient();
  const { data: row } = await supabase.from("launches").select("*").eq("id", launchId).maybeSingle();
  if (!row) return null;
  let allowed = row.submitted_by === userId;
  if (!allowed && row.startup_id) {
    const { data: m } = await supabase.from("startup_members").select("role").eq("startup_id", row.startup_id).eq("user_id", userId).maybeSingle();
    allowed = m?.role === "owner" || m?.role === "admin" || m?.role === "editor";
  }
  if (!allowed) return null;
  const { data: media } = await supabase.from("launch_media").select("id, url, alt_text, storage_path").eq("launch_id", launchId).order("sort_order").order("created_at");
  return { ...(row as Omit<ManagedLaunch, "media">), media: (media ?? []) as ManagedLaunch["media"] };
}

// ---------- moderation queue (staff; RLS lets staff read every launch) ----------
export type ModerationItem = MyLaunch & { description: string | null; product_url: string; category: { name: string } | null; maker: Maker | null; is_featured: boolean; created_at: string };

export async function listForModeration(status: "pending_review" | "published", limit = 30): Promise<ModerationItem[]> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("launches")
    .select("id, slug, name, tagline, logo_url, status, moderation_note, vote_count, comment_count, launch_date, description, product_url, is_featured, created_at, submitted_by, category:categories(name)")
    .eq("status", status).order(status === "pending_review" ? "created_at" : "published_at", { ascending: status === "pending_review", nullsFirst: false }).limit(limit);
  if (error) throw error;
  const rows = (data ?? []) as unknown as (ModerationItem & { submitted_by: string | null })[];
  const makerIds = [...new Set(rows.map((r) => r.submitted_by).filter((v): v is string => Boolean(v)))];
  const { data: makers } = makerIds.length ? await supabase.from("public_profiles").select("id, username, display_name, avatar_url").in("id", makerIds) : { data: [] };
  const byId = new Map(((makers ?? []) as Maker[]).map((m) => [m.id, m]));
  return rows.map((r) => ({ ...r, category: one(r.category), maker: r.submitted_by ? (byId.get(r.submitted_by) ?? null) : null }));
}

export async function getStartupLaunches(startupId: string, userId: string | null, limit = 6): Promise<LaunchCardData[]> {
  if (!isSupabaseConfigured()) return [];
  const supabase = await createClient();
  const { data } = await supabase.from("launches").select(CARD_COLUMNS).eq("startup_id", startupId).eq("status", "published")
    .order("published_at", { ascending: false, nullsFirst: false }).limit(limit);
  return decorate((data ?? []) as unknown as Record<string, unknown>[], userId);
}


/** Upcoming public launches for the discovery homepage. */
export async function getUpcomingForHome(userId: string | null, limit = 4): Promise<LaunchCardData[]> {
  if (!isSupabaseConfigured()) return [];
  const supabase = await createClient();
  const { data, error } = await supabase.from("launches").select(CARD_COLUMNS)
    .eq("status", "scheduled")
    .order("launch_date", { ascending: true, nullsFirst: false })
    .limit(limit);
  if (error) throw error;
  return decorate((data ?? []) as unknown as Record<string, unknown>[], userId);
}

/**
 * Popular startups are ranked by the real votes on their published launches.
 * No synthetic engagement or editorially invented popularity is introduced.
 */
export async function getPopularStartups(limit = 4): Promise<StartupCardData[]> {
  if (!isSupabaseConfigured()) return [];
  const supabase = await createClient();
  const { data: launches, error } = await supabase.from("launches")
    .select("startup_id, vote_count")
    .eq("status", "published")
    .not("startup_id", "is", null)
    .order("vote_count", { ascending: false })
    .limit(100);
  if (error) throw error;

  const scores = new Map<string, number>();
  for (const row of (launches ?? []) as { startup_id: string | null; vote_count: number | null }[]) {
    if (row.startup_id) scores.set(row.startup_id, (scores.get(row.startup_id) ?? 0) + (row.vote_count ?? 0));
  }
  const ids = [...scores.entries()].sort((a, b) => b[1] - a[1]).slice(0, limit).map(([id]) => id);
  if (!ids.length) return [];

  const { data: startups, error: startupError } = await supabase.from("startups")
    .select("id, slug, name, tagline, logo_url, country, city, stage, verification_status, is_featured, is_demo, published_at, updated_at, category:categories(slug, name)")
    .eq("status", "published")
    .in("id", ids);
  if (startupError) throw startupError;
  const byId = new Map((startups ?? []).map((row) => [row.id as string, row]));
  return ids.flatMap((id) => {
    const row = byId.get(id);
    return row ? [asPopularCard(row as unknown as Record<string, unknown>)] : [];
  });
}

function asPopularCard(row: Record<string, unknown>): StartupCardData {
  const category = Array.isArray(row.category) ? (row.category[0] ?? null) : row.category;
  return { ...row, category: (category as StartupCardData["category"]) ?? null } as StartupCardData;
}


export type RankedLaunch = LaunchCardData & { rank: number; ended: boolean };
export type LaunchResult = { rank: number; votes: number; day: string; total: number; final: boolean };

/** Ranked launches for a period. Equal vote counts share a position (1, 1, 3). `closed` is true when every launch in the period has finished. */
export async function getLeaderboard(period: string, date: string, userId: string | null, categoryId: string | null = null, limit = 100): Promise<{ items: RankedLaunch[]; closed: boolean }> {
  if (!isSupabaseConfigured()) return { items: [], closed: false };
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("launch_leaderboard", { p_period: period, p_anchor: date, p_category: categoryId, p_limit: limit });
  if (error) throw error;
  const rows = (data ?? []) as { launch_id: string; rank: number | string; ended: boolean; period_closed: boolean }[];
  if (!rows.length) return { items: [], closed: false };
  const { data: cards, error: cardError } = await supabase.from("launches").select(CARD_COLUMNS).in("id", rows.map((r) => r.launch_id));
  if (cardError) throw cardError;
  const byId = new Map((await decorate((cards ?? []) as unknown as Record<string, unknown>[], userId)).map((c) => [c.id, c]));
  const items = rows.flatMap((r) => { const c = byId.get(r.launch_id); return c ? [{ ...c, rank: Number(r.rank), ended: r.ended }] : []; });
  return { items, closed: rows[0]?.period_closed ?? false };
}

/** A launch's position within its own competition day. `final` once every launch of that day has finished. */
export async function getLaunchResult(launchId: string): Promise<LaunchResult | null> {
  if (!isSupabaseConfigured()) return null;
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("launch_result", { p_launch_id: launchId });
  if (error) return null;
  const row = (Array.isArray(data) ? data[0] : data) as { rank: number | string; vote_count: number; competition_day: string; total: number | string; final: boolean } | null;
  return row ? { rank: Number(row.rank), votes: row.vote_count, day: row.competition_day, total: Number(row.total), final: row.final } : null;
}


/** When today's arena (launches that went live today, UTC) finishes: the latest end among them, if any are still live. */
export async function getArenaClose(): Promise<string | null> {
  if (!isSupabaseConfigured()) return null;
  const supabase = await createClient();
  const today = new Date().toISOString().slice(0, 10);
  const { data } = await supabase.from("launches").select("competition_ends_at").eq("status", "published").eq("competition_day", today)
    .order("competition_ends_at", { ascending: false }).limit(1).maybeSingle();
  const end = (data as { competition_ends_at: string | null } | null)?.competition_ends_at ?? null;
  return end && new Date(end).getTime() > Date.now() ? end : null;
}

/** Final position and whether it is final, for the top-three launches of each given competition day. */
export async function getDayPodiums(days: string[]): Promise<Map<string, { rank: number; final: boolean }>> {
  const out = new Map<string, { rank: number; final: boolean }>();
  if (!isSupabaseConfigured() || days.length === 0) return out;
  const supabase = await createClient();
  await Promise.all([...new Set(days)].slice(0, 14).map(async (day) => {
    const { data } = await supabase.rpc("launch_leaderboard", { p_period: "daily", p_anchor: day, p_category: null, p_limit: 12 });
    for (const r of (data ?? []) as { launch_id: string; rank: number | string; ended: boolean; period_closed: boolean }[]) {
      if (Number(r.rank) <= 3) out.set(r.launch_id, { rank: Number(r.rank), final: r.ended && r.period_closed });
    }
  }));
  return out;
}

export type LaunchPreview = {
  description: string | null; productUrl: string; media: { url: string; alt: string | null }[];
  maker: Maker | null; comments: { id: string; author: string; body: string; createdAt: string }[]; commentCount: number;
};
/** Public, trimmed data for the quick-preview drawer. Only published launches. */
export async function getLaunchPreview(slug: string): Promise<LaunchPreview | null> {
  const page = await getLaunchPage(slug, null);
  if (!page || page.status !== "published") return null;
  const comments = (await getComments(page.id)).filter((c) => c.status === "visible" && c.body).slice(-5).reverse();
  return {
    description: page.description?.slice(0, 1200) ?? null, productUrl: page.product_url,
    media: page.media.slice(0, 6).map((m) => ({ url: m.url, alt: m.alt_text })), maker: page.maker,
    comments: comments.map((c) => ({ id: c.id, author: c.display_name || (c.username ? `@${c.username}` : "Someone"), body: (c.body ?? "").slice(0, 400), createdAt: c.created_at })),
    commentCount: page.comment_count,
  };
}
