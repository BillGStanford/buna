import Link from "next/link";
import { MessageSquare } from "lucide-react";
import { StartupLogo } from "@/components/startups/startup-logo";
import { Badge } from "@/components/ui/badge";
import { MedalBadge } from "./medal-badge";
import { VoteButton } from "./vote-button";
import { PreviewTrigger } from "./launch-preview";
import { medalFor, type LeaderboardPeriod } from "@/lib/launches/leaderboard";
import type { RankedLaunch } from "@/lib/launches/queries";

const RANK_TONE: Record<number, string> = { 1: "text-amber-500", 2: "text-slate-400", 3: "text-orange-500" };

export function LeaderboardRow({ launch, signedIn, final, period = "daily", medalOverride, showRank = true, loginPath = "/leaderboard" }: { launch: RankedLaunch; signedIn: boolean; final: boolean; period?: LeaderboardPeriod; medalOverride?: { rank: number; final: boolean } | null; showRank?: boolean; loginPath?: string }) {
  const medal = medalOverride ? medalFor(medalOverride.rank, medalOverride.final, "daily") : medalFor(launch.rank, final && launch.ended, period);
  const upcoming = launch.status === "scheduled";
  const disabledReason = upcoming ? "Voting opens when this launch goes live" : launch.ended ? "Voting closed after 24 hours" : undefined;
  const maker = launch.maker;
  return (
    <li className={`group relative flex items-center gap-3 rounded-2xl border bg-surface p-3.5 transition hover:border-primary/40 hover:shadow-md sm:gap-5 sm:p-4 ${medal ? "border-primary/30" : "border-line"}`}>
      {showRank ? <span aria-label={`Position ${launch.rank}`} className={`w-9 shrink-0 text-center text-2xl font-extrabold tabular-nums tracking-tight sm:w-12 sm:text-3xl ${RANK_TONE[launch.rank] ?? "text-muted"}`}>{launch.rank}</span> : null}
      <StartupLogo name={launch.name} src={launch.logo_url ?? launch.startup?.logo_url} size={56} />
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <h3 className="text-base font-bold leading-snug sm:text-lg">
            <Link href={`/launches/${launch.slug}`} data-analytics-event="launch_view" className="text-ink no-underline relative z-10 hover:underline">{launch.name}</Link>
          </h3>
          {medal ? <MedalBadge medal={medal} /> : null}
          {!launch.ended && !upcoming ? <span className="inline-flex items-center gap-1 text-xs font-semibold text-primary"><span className="h-1.5 w-1.5 animate-pulse rounded-full bg-primary" aria-hidden="true" />Live</span> : null}
        </div>
        <p className="line-clamp-1 text-sm text-muted">{launch.tagline}</p>
        <div className="mt-1.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-muted">
          {launch.category ? <Badge>{launch.category.name}</Badge> : null}
          {launch.tags.slice(0, 2).map((t) => <span key={t}>#{t}</span>)}
          {maker ? <span className="hidden sm:inline">by <span className="font-medium text-ink">{maker.display_name || `@${maker.username}`}</span></span> : null}
        </div>
      </div>
      <span className="hidden shrink-0 items-center gap-1 text-sm text-muted sm:inline-flex"><MessageSquare className="h-4 w-4" aria-hidden="true" /><span className="tabular-nums">{launch.comment_count}</span><span className="sr-only"> comments</span></span>
      <PreviewTrigger summary={{ id: launch.id, slug: launch.slug, name: launch.name, tagline: launch.tagline, logo: launch.logo_url ?? launch.startup?.logo_url ?? null, votes: launch.vote_count, voted: launch.voted, canVote: launch.canVote, signedIn, voteDisabledReason: disabledReason }} />
      <div className="relative z-10 shrink-0">
        <VoteButton launchId={launch.id} name={launch.name} count={launch.vote_count} voted={launch.voted} signedIn={signedIn}
          loginHref={`/login?next=${encodeURIComponent(loginPath)}`} canVote={launch.canVote}
          disabledReason={disabledReason} />
      </div>
    </li>
  );
}
