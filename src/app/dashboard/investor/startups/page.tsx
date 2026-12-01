import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { requireProfile } from "@/lib/auth/session";
import { getInvestorPortal } from "@/lib/investors/queries";
import { createClient } from "@/lib/supabase/server";
import { Card, CardBody } from "@/components/ui/card";
import { EmptyState } from "@/components/illustrations";
import { Badge } from "@/components/ui/badge";

export const metadata: Metadata = { title: "Watchlist", robots: { index: false } };

export default async function InvestorSavedStartupsPage() {
  const profile = await requireProfile("/dashboard/investor/startups");
  const { investor } = await getInvestorPortal(profile.id);
  if (!investor) redirect("/dashboard/investor");
  const supabase = await createClient();
  const { data, error } = await supabase.from("investor_saved_startups")
    .select("created_at, startup:startups(id, slug, name, tagline, country, stage, status)")
    .eq("investor_id", investor.id).order("created_at", { ascending: false }).limit(100);
  if (error) throw error;
  const rows = (data ?? []).flatMap((row) => {
    const startup = Array.isArray(row.startup) ? row.startup[0] : row.startup;
    return startup && startup.status === "published" ? [{ ...startup, created_at: row.created_at }] : [];
  });
  const startupIds = rows.map((s) => s.id);
  const [updatesResult, announcementsResult, releasesResult, milestonesResult] = startupIds.length ? await Promise.all([
    supabase.from("startup_updates").select("id,startup_id,title,body,created_at").in("startup_id", startupIds).order("created_at", { ascending: false }).limit(30),
    supabase.from("startup_announcements").select("id,startup_id,title,body,published_at,announcement_type").in("startup_id", startupIds).eq("is_public", true).not("published_at", "is", null).order("published_at", { ascending: false }).limit(30),
    supabase.from("startup_changelog").select("id,startup_id,title,body,released_on").in("startup_id", startupIds).eq("is_public", true).order("released_on", { ascending: false }).limit(30),
    supabase.from("startup_milestones").select("id,startup_id,title,description,completed_at,target_date").in("startup_id", startupIds).eq("is_public", true).order("completed_at", { ascending: false, nullsFirst: false }).limit(30),
  ]) : [{ data: [], error: null }, { data: [], error: null }, { data: [], error: null }, { data: [], error: null }];
  for (const result of [updatesResult, announcementsResult, releasesResult, milestonesResult]) {
    if (result.error) throw result.error;
  }
  const activity = [
    ...(updatesResult.data ?? []).map((item) => ({ id: "investor-update:" + item.id, startup_id: item.startup_id, kind: "Investor update", title: item.title, body: item.body, date: item.created_at })),
    ...(announcementsResult.data ?? []).map((item) => ({ id: "announcement:" + item.id, startup_id: item.startup_id, kind: item.announcement_type.replace(/_/g, " "), title: item.title, body: item.body, date: item.published_at! })),
    ...(releasesResult.data ?? []).map((item) => ({ id: "release:" + item.id, startup_id: item.startup_id, kind: "Product release", title: item.title, body: item.body, date: item.released_on })),
    ...(milestonesResult.data ?? []).map((item) => ({ id: "milestone:" + item.id, startup_id: item.startup_id, kind: item.completed_at ? "Milestone completed" : "Milestone", title: item.title, body: item.description, date: item.completed_at ?? item.target_date ?? "" })),
  ].filter((item) => Boolean(item.date)).sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  return <div className="space-y-5">
    <div><p className="text-sm text-muted"><Link href="/dashboard/investor">Investor workspace</Link></p><h1 className="text-2xl font-bold">Watchlist</h1><p className="mt-1 text-sm text-muted">Your private shortlist. Saving a startup does not notify its founders or mean you intend to invest.</p></div>
    {rows.length ? <ul className="grid gap-3 sm:grid-cols-2">{rows.map((s) => <li key={s.id}><Card><CardBody className="space-y-2"><h2 className="font-semibold"><Link href={"/startups/" + s.slug}>{s.name}</Link></h2>{s.tagline ? <p className="text-sm text-muted">{s.tagline}</p> : null}<div className="flex flex-wrap gap-1.5">{s.stage ? <Badge>{s.stage.replace(/_/g," ")}</Badge> : null}{s.country ? <Badge>{s.country}</Badge> : null}</div><p className="text-xs text-muted">Saved {new Date(s.created_at).toLocaleDateString()}</p>
            {activity.filter((item) => item.startup_id === s.id).slice(0,3).map((item) => <div key={item.id} className="rounded-md bg-surface p-2"><div className="flex items-center justify-between gap-2"><p className="text-[11px] font-semibold uppercase tracking-wide text-muted">{item.kind}</p><time className="shrink-0 text-[11px] text-muted" dateTime={item.date}>{new Date(item.date).toLocaleDateString()}</time></div><p className="mt-1 text-xs font-semibold">{item.title}</p>{item.body ? <p className="mt-1 line-clamp-2 text-xs text-muted">{item.body}</p> : null}</div>)}</CardBody></Card></li>)}</ul> : <EmptyState illustration="saved" title="Your watchlist is empty">Browse the <Link href="/startups" className="font-medium underline">startup directory</Link> and use “Save to your watchlist” on promising profiles.</EmptyState>}
  </div>;
}
