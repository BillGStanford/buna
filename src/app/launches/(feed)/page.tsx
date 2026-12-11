import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { EmptyState } from "@/components/illustrations";
import { Alert } from "@/components/ui/alert";
import { buttonStyles } from "@/components/ui/button";
import { LaunchFilters } from "@/components/launches/launch-filters";
import { LaunchGrid } from "@/components/launches/launch-grid-card";
import { LaunchBanner } from "@/components/launches/launch-banner";
import { LaunchSidebar } from "@/components/launches/launch-sidebar";
import { getLaunchStats, type LaunchStats } from "@/lib/stats";
import { Pagination } from "@/components/startups/pagination";
import { getUser } from "@/lib/auth/session";
import { isSupabaseConfigured } from "@/lib/env";
import { createLogger } from "@/lib/logger";
import { LAUNCH_PAGE_SIZE } from "@/lib/launches/constants";
import { DEFAULT_LAUNCH_PARAMS, buildLaunchHref, hasActiveLaunchFilters, parseLaunchParams } from "@/lib/launches/params";
import { ArenaClock } from "@/components/launches/arena-clock";
import { LeaderboardRow } from "@/components/launches/leaderboard-row";
import { PreviewProvider } from "@/components/launches/launch-preview";
import { getArenaClose, getDayPodiums, getLeaderboard, listLaunches, type LaunchCardData, type RankedLaunch } from "@/lib/launches/queries";
import { listCategories, type CategoryOption } from "@/lib/startups/queries";

const log = createLogger("launch-feed");
type SP = Promise<Record<string, string | string[] | undefined>>;

export async function generateMetadata({ searchParams }: { searchParams: SP }): Promise<Metadata> {
  const p = parseLaunchParams(await searchParams);
  return {
    title: "Daily Launch Arena",
    description: "Discover and vote for products from African startups in Buna’s launch competition.",
    alternates: { canonical: "/launches" },
    robots: hasActiveLaunchFilters(p) || p.page > 1 || p.sort !== "today" ? { index: false, follow: true } : undefined,
  };
}

export default async function LaunchesPage({ searchParams }: { searchParams: SP }) {
  const params = parseLaunchParams(await searchParams);
  const user = await getUser();
  let categories: CategoryOption[] = [];
  let items: LaunchCardData[] = [];
  let total = 0;
  let failed = false;
  let arenaClose: string | null = null;
  let podiums = new Map<string, { rank: number; final: boolean }>();
  let yesterday: RankedLaunch[] = [];
  let upcoming: LaunchCardData[] = [];
  const statsP: Promise<LaunchStats> = getLaunchStats();
  try {
    categories = await listCategories();
    ({ items, total } = await listLaunches(params, categories, user?.id ?? null));
    if (params.sort === "today") arenaClose = await getArenaClose();
    if (params.sort === "archive") podiums = await getDayPodiums(items.flatMap((i) => (i.competition_day ? [i.competition_day] : [])));
    if (items.length === 0 && !hasActiveLaunchFilters(params) && params.sort === "today") {
      const y = new Date(Date.now() - 86_400_000).toISOString().slice(0, 10);
      yesterday = (await getLeaderboard("daily", y, user?.id ?? null, null, 12)).items.filter((i) => i.rank <= 3);
    }
    upcoming = params.sort === "upcoming" ? items.slice(0, 3) : (await listLaunches({ ...DEFAULT_LAUNCH_PARAMS, sort: "upcoming" }, categories, user?.id ?? null)).items.slice(0, 3);
  } catch (err) {
    log.error("launch feed failed", err);
    failed = true;
  }
  const pages = Math.max(1, Math.ceil(total / LAUNCH_PAGE_SIZE));
  if (!failed && total > 0 && params.page > pages) redirect(buildLaunchHref({ page: pages }, params));
  const filtered = hasActiveLaunchFilters(params);
  const stats = await statsP;
  const submitHref = user ? "/launches/submit" : "/login?next=/launches/submit";
  // "Trending" badge: the top three live launches by votes on the arena view.
  const trendingIds = new Set(params.sort === "today" ? items.filter((i) => i.vote_count > 0).slice(0, 3).map((i) => i.id) : []);

  return (
    <>
      <div className="container-wide grid gap-6 py-6 lg:py-8 xl:grid-cols-[minmax(0,1fr)_22rem]">
      <div className="min-w-0 space-y-6">
      <LaunchBanner />
      <LaunchFilters params={params} categories={categories} submitHref={submitHref} />
      {arenaClose ? <div className="flex flex-wrap items-center gap-3"><ArenaClock endsAt={arenaClose} /><p className="text-sm text-muted">Every launch gets exactly 24 hours from the moment it goes live. <Link href="/leaderboard" className="font-semibold">See the leaderboard</Link></p></div> : null}

      {failed ? (
        <Alert tone="error" title="We couldn’t load launches">Something went wrong on our side. <Link href={buildLaunchHref({}, params)} className="font-medium">Try again</Link>.</Alert>
      ) : !isSupabaseConfigured() ? (
        <Alert tone="warning" title="Not connected yet">This site isn’t connected to its database, so there’s nothing to show.</Alert>
      ) : items.length === 0 ? (
<div className="space-y-8">
        <EmptyState illustration={filtered ? "search" : "launches"} title={filtered ? "No launches match those filters" : params.sort === "upcoming" ? "No upcoming launches" : params.sort === "featured" ? "Nothing is featured right now" : params.sort === "archive" ? "No past editions yet" : "No launches yet"}
          action={filtered ? <Link href="/launches" className={buttonStyles("secondary", "md")}>Clear all filters</Link> : <Link href={submitHref} className={buttonStyles("primary", "md")}>Submit a launch</Link>}>
          {filtered ? "Try a broader search or remove a filter." : "Be the first to show what you’re building."}
        </EmptyState>
          {!filtered && params.sort === "today" ? (
            <div className="space-y-8">
              {yesterday.length ? (
                <section aria-labelledby="yesterday-heading" className="space-y-3">
                  <div className="flex items-end justify-between"><h2 id="yesterday-heading" className="text-xl font-extrabold tracking-tight">Yesterday’s top {yesterday.length === 1 ? "launch" : "launches"}</h2><Link href="/leaderboard" className="text-sm font-semibold">Full leaderboard</Link></div>
                  <PreviewProvider><ol className="space-y-3">{yesterday.map((l) => <LeaderboardRow key={l.id} launch={l} signedIn={Boolean(user)} final period="daily" loginPath="/launches" />)}</ol></PreviewProvider>
                </section>
              ) : null}
              <section aria-labelledby="how-heading" className="grid gap-3 sm:grid-cols-3">
                <h2 id="how-heading" className="sr-only">How the arena works</h2>
                {[["24 hours", "Each launch competes for exactly 24 hours from the moment it goes live."], ["One vote", "Every member gets one vote per launch. Votes can’t be changed."], ["Final results", "The top three keep a permanent Product of the Day, 2nd or 3rd place badge."]].map(([t, d]) => (
                  <div key={t} className="rounded-3xl border border-line bg-surface p-5 shadow-[0_8px_24px_-14px_rgb(16_24_20/0.12)]"><p className="text-lg font-extrabold text-primary">{t}</p><p className="mt-1 text-sm text-muted">{d}</p></div>
                ))}
              </section>
            </div>
          ) : null}
        </div>
      ) : (
        <>
          <p className="text-sm text-muted" aria-live="polite">
            <span className="tabular-nums">{total}</span> {total === 1 ? "launch" : "launches"}{params.page > 1 ? <> · page <span className="tabular-nums">{params.page}</span> of <span className="tabular-nums">{pages}</span></> : null}
          </p>
          <LaunchGrid launches={items} signedIn={Boolean(user)} groupByDay={params.sort === "archive"} trendingIds={trendingIds} podiums={podiums} ranked={params.page === 1 && (params.sort === "today" || params.sort === "top")} />
          <Pagination page={params.page} pages={pages} hrefFor={(n) => buildLaunchHref({ page: n }, params)} />
        </>
      )}
      </div>
      <LaunchSidebar stats={stats} upcoming={upcoming} submitHref={submitHref} />
      </div>
    </>
  );
}
