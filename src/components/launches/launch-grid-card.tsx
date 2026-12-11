import Link from "next/link";
import { Clock, Flame, MessageCircle, Star, Trophy } from "lucide-react";
import { StartupLogo } from "@/components/startups/startup-logo";
import { VoteButton } from "./vote-button";
import type { LaunchCardData } from "@/lib/launches/queries";

/** "2d ago", "5h ago", "just now". */
export function timeAgo(iso: string | null): string {
  if (!iso) return "";
  const s = Math.max(0, (Date.now() - new Date(iso).getTime()) / 1000);
  if (s < 60) return "just now";
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  if (s < 86400 * 30) return `${Math.floor(s / 86400)}d ago`;
  return new Date(iso).toLocaleDateString("en", { month: "short", day: "numeric" });
}

/** "in 12h", "in 1d", "soon". */
export function timeUntil(iso: string | null): string {
  if (!iso) return "soon";
  const s = (new Date(iso).getTime() - Date.now()) / 1000;
  if (s <= 0) return "soon";
  if (s < 3600) return `in ${Math.max(1, Math.floor(s / 60))}m`;
  if (s < 86400) return `in ${Math.floor(s / 3600)}h`;
  return `in ${Math.floor(s / 86400)}d`;
}

type Kind = "featured" | "trending" | "upcoming" | "medal" | null;

function badgeFor(l: LaunchCardData, trending: boolean, medal?: number | null): Kind {
  if (medal) return "medal";
  if (l.status === "scheduled") return "upcoming";
  if (l.is_featured) return "featured";
  if (trending) return "trending";
  return null;
}

function CardBadge({ kind, medal }: { kind: Kind; medal?: number | null }) {
  if (!kind) return null;
  const tone = kind === "upcoming" ? "bg-pale text-muted" : "bg-primary-mint text-primary-deep";
  const Icon = kind === "featured" ? Star : kind === "trending" ? Flame : kind === "medal" ? Trophy : Clock;
  const label = kind === "featured" ? "Featured" : kind === "trending" ? "Trending" : kind === "upcoming" ? "Upcoming" : medal === 1 ? "#1 of the day" : `#${medal} of the day`;
  return <span className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold ${tone}`}><Icon className="h-3.5 w-3.5" aria-hidden="true" />{label}</span>;
}

/**
 * Product Hunt-style launch row (with Buna's soft styling): optional rank, logo, name and tagline, chips and meta,
 * a comments box and the tall ▲ vote box on the right. The whole row links to the launch.
 */
export function LaunchRow({ launch, signedIn, rank = null, trending = false, medal = null, loginPath = "/launches" }: {
  launch: LaunchCardData; signedIn: boolean; rank?: number | null; trending?: boolean; medal?: number | null; loginPath?: string;
}) {
  const upcoming = launch.status === "scheduled";
  const ended = Boolean(launch.competition_ends_at && new Date(launch.competition_ends_at).getTime() <= Date.now());
  const own = signedIn && !launch.canVote;
  const disabledReason = upcoming ? "Voting opens when this launch goes live" : ended ? "Voting closed after 24 hours" : own ? "You can’t vote for your own launch" : undefined;
  const kind = badgeFor(launch, trending, medal);
  const chips = [...new Set([launch.category?.name, ...launch.tags].filter((v): v is string => Boolean(v)).map((t) => t.trim()))].filter((t, i, a) => a.findIndex((o) => o.toLowerCase() === t.toLowerCase()) === i).slice(0, 3);
  return (
    <li className="group relative flex items-center gap-3 rounded-2xl px-3 py-3.5 transition-colors hover:bg-primary-pale sm:gap-4 sm:px-4">
      {rank ? <span className={`hidden w-7 shrink-0 text-center text-lg font-extrabold tabular-nums sm:block ${rank <= 3 ? "text-primary" : "text-muted/70"}`}>{rank}</span> : null}
      <StartupLogo name={launch.name} src={launch.logo_url ?? launch.startup?.logo_url} size={64} className="shrink-0 rounded-2xl shadow-[0_8px_20px_-14px_rgb(8_127_91/0.7)] transition-transform group-hover:scale-[1.04]" />
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <h3 className="min-w-0 truncate text-[17px] font-bold leading-snug">
            <Link href={`/launches/${launch.slug}`} data-analytics-event="launch_view" className="text-ink no-underline after:absolute after:inset-0 after:rounded-2xl after:content-['']">{launch.name}</Link>
          </h3>
          <CardBadge kind={kind} medal={medal} />
        </div>
        <p className="mt-0.5 line-clamp-1 text-[15px] text-ink/70">{launch.tagline}</p>
        <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-muted">
          {chips.map((c) => <span key={c} className="rounded-full bg-primary-mint/70 px-2.5 py-0.5 font-medium text-primary-deep">{c}</span>)}
          <span className="inline-flex items-center gap-1"><Clock className="h-3.5 w-3.5" aria-hidden="true" />{upcoming ? `Launches ${timeUntil(launch.launch_date)}` : timeAgo(launch.competition_started_at ?? launch.published_at)}</span>
        </div>
      </div>
      <div className="relative z-10 flex shrink-0 items-center gap-2">
        <Link href={`/launches/${launch.slug}#discussion`} aria-label={`${launch.comment_count} comments on ${launch.name}`} className="hidden h-[4.25rem] w-16 flex-col items-center justify-center gap-1 rounded-2xl border border-line bg-surface text-[15px] font-bold tabular-nums text-ink no-underline transition-colors hover:border-primary/50 sm:flex">
          <MessageCircle className="h-4 w-4 text-muted" aria-hidden="true" />{launch.comment_count}
        </Link>
        <VoteButton launchId={launch.id} name={launch.name} count={launch.vote_count} voted={launch.voted} signedIn={signedIn}
          loginHref={`/login?next=${encodeURIComponent(loginPath)}`} canVote={launch.canVote} disabledReason={disabledReason} />
      </div>
    </li>
  );
}

/** Card holding launch rows, separated by hairlines. */
export function LaunchRows({ launches, signedIn, ranked = false, trendingIds, podiums, loginPath }: {
  launches: LaunchCardData[]; signedIn: boolean; ranked?: boolean; trendingIds?: Set<string>; podiums?: Podiums; loginPath?: string;
}) {
  return (
    <ol className="divide-y divide-line/70 rounded-3xl border border-line bg-surface p-2 shadow-[0_14px_36px_-28px_rgb(15_23_42/0.4)] sm:p-3">
      {launches.map((l, i) => <LaunchRow key={l.id} launch={l} signedIn={signedIn} rank={ranked ? i + 1 : null} trending={trendingIds?.has(l.id)} medal={podiums?.get(l.id)?.rank ?? null} loginPath={loginPath} />)}
    </ol>
  );
}

type Podiums = Map<string, { rank: number; final: boolean }>;

/** Launch feed as Product Hunt-style rows. Archive view groups by competition day. */
export function LaunchGrid({ launches, signedIn, trendingIds, podiums, groupByDay = false, ranked = false }: {
  launches: LaunchCardData[]; signedIn: boolean; trendingIds?: Set<string>; podiums?: Podiums; groupByDay?: boolean; ranked?: boolean;
}) {
  const list = (items: LaunchCardData[]) => <LaunchRows launches={items} signedIn={signedIn} ranked={ranked} trendingIds={trendingIds} podiums={podiums} />;
  if (!groupByDay) return list(launches);
  const groups = new Map<string, LaunchCardData[]>();
  for (const l of launches) {
    const day = l.competition_day ?? "Earlier editions";
    groups.set(day, [...(groups.get(day) ?? []), l]);
  }
  return (
    <div className="space-y-8">{[...groups.entries()].map(([day, items]) => (
      <section key={day} aria-labelledby={`edition-${day}`} className="space-y-3">
        <div className="flex items-center justify-between"><h2 id={`edition-${day}`} className="text-lg font-bold">{day === "Earlier editions" ? day : `Edition · ${day}`}</h2><span className="text-sm text-muted">{items.length} {items.length === 1 ? "launch" : "launches"}</span></div>
        {list(items)}
      </section>
    ))}</div>
  );
}
