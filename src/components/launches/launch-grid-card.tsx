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

/** Mockup-style launch card: logo, name, tagline, tag chips, status badge and a ▲ vote / comments / time footer. */
export function LaunchGridCard({ launch, signedIn, trending = false, medal = null, loginPath = "/launches" }: {
  launch: LaunchCardData; signedIn: boolean; trending?: boolean; medal?: number | null; loginPath?: string;
}) {
  const upcoming = launch.status === "scheduled";
  const ended = Boolean(launch.competition_ends_at && new Date(launch.competition_ends_at).getTime() <= Date.now());
  const disabledReason = upcoming ? "Voting opens when this launch goes live" : ended ? "Voting closed after 24 hours" : undefined;
  const kind = badgeFor(launch, trending, medal);
  const chips = [...new Set([launch.category?.name, ...launch.tags].filter((v): v is string => Boolean(v)).map((t) => t.trim()))].filter((t, i, a) => a.findIndex((o) => o.toLowerCase() === t.toLowerCase()) === i).slice(0, 3);
  return (
    <li className="group relative flex flex-col rounded-3xl border border-line bg-surface p-5 shadow-[0_1px_2px_rgb(16_24_20/0.04),0_8px_24px_-12px_rgb(16_24_20/0.10)] transition hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-[0_16px_40px_-16px_rgb(8_127_91/0.30)]">
      <div className="flex items-start gap-4">
        <StartupLogo name={launch.name} src={launch.logo_url ?? launch.startup?.logo_url} size={76} className="rounded-2xl" />
        <div className="min-w-0 flex-1 pt-1">
          <div className="flex items-start justify-between gap-2">
            <h3 className="min-w-0 truncate text-lg font-bold leading-snug">
              <Link href={`/launches/${launch.slug}`} data-analytics-event="launch_view" className="text-ink no-underline after:absolute after:inset-0 after:rounded-3xl after:content-['']">{launch.name}</Link>
            </h3>
            <CardBadge kind={kind} medal={medal} />
          </div>
          <p className="mt-1 line-clamp-2 text-[15px] leading-snug text-muted">{launch.tagline}</p>
        </div>
      </div>
      {chips.length ? (
        <ul className="mt-4 flex flex-wrap gap-1.5 pl-0 sm:pl-[5.75rem]" aria-label="Tags">
          {chips.map((c) => <li key={c} className="rounded-full bg-primary-pale px-2.5 py-1 text-xs font-medium text-primary-deep">{c}</li>)}
        </ul>
      ) : null}
      <div className="mt-auto flex items-center justify-between gap-3 pt-4 text-sm text-muted">
        <div className="relative z-10 -ml-3">
          <VoteButton compact launchId={launch.id} name={launch.name} count={launch.vote_count} voted={launch.voted} signedIn={signedIn}
            loginHref={`/login?next=${encodeURIComponent(loginPath)}`} canVote={launch.canVote} disabledReason={disabledReason} />
        </div>
        <div className="flex items-center gap-4">
          <span className="inline-flex items-center gap-1.5"><MessageCircle className="h-4 w-4" aria-hidden="true" /><span className="tabular-nums">{launch.comment_count}</span><span className="sr-only"> comments</span></span>
          <span className="inline-flex items-center gap-1.5"><Clock className="h-4 w-4" aria-hidden="true" />{upcoming ? `Launches ${timeUntil(launch.launch_date)}` : timeAgo(launch.competition_started_at ?? launch.published_at)}</span>
        </div>
      </div>
    </li>
  );
}

type Podiums = Map<string, { rank: number; final: boolean }>;

/** Responsive grid of launch cards. Archive view groups by competition day. */
export function LaunchGrid({ launches, signedIn, trendingIds, podiums, groupByDay = false }: {
  launches: LaunchCardData[]; signedIn: boolean; trendingIds?: Set<string>; podiums?: Podiums; groupByDay?: boolean;
}) {
  const grid = (items: LaunchCardData[]) => (
    <ul className="grid gap-4 sm:grid-cols-2 2xl:grid-cols-3">
      {items.map((l) => <LaunchGridCard key={l.id} launch={l} signedIn={signedIn} trending={trendingIds?.has(l.id)} medal={podiums?.get(l.id)?.rank ?? null} />)}
    </ul>
  );
  if (!groupByDay) return grid(launches);
  const groups = new Map<string, LaunchCardData[]>();
  for (const l of launches) {
    const day = l.competition_day ?? "Earlier editions";
    groups.set(day, [...(groups.get(day) ?? []), l]);
  }
  return (
    <div className="space-y-8">{[...groups.entries()].map(([day, items]) => (
      <section key={day} aria-labelledby={`edition-${day}`} className="space-y-3">
        <div className="flex items-center justify-between"><h2 id={`edition-${day}`} className="text-lg font-bold">{day === "Earlier editions" ? day : `Edition · ${day}`}</h2><span className="text-sm text-muted">{items.length} {items.length === 1 ? "launch" : "launches"}</span></div>
        {grid(items)}
      </section>
    ))}</div>
  );
}
