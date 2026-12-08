import { LeaderboardRow } from "./leaderboard-row";
import { PreviewProvider } from "./launch-preview";
import type { LaunchCardData, RankedLaunch } from "@/lib/launches/queries";

type Podiums = Map<string, { rank: number; final: boolean }>;
const ended = (l: LaunchCardData) => Boolean(l.competition_ends_at && new Date(l.competition_ends_at).getTime() <= Date.now());

function rankAll(launches: LaunchCardData[], mode: "shared" | "index", offset: number): RankedLaunch[] {
  return launches.map((l, i) => ({
    ...l, ended: ended(l),
    // Shared positions: launches with equal votes tie (1, 1, 3). Other sorts just number the list.
    rank: mode === "shared" ? 1 + launches.filter((o) => o.vote_count > l.vote_count).length : offset + i + 1,
  }));
}

/** Ranked launch rows (leaderboard style) with the quick-preview drawer. */
export function LaunchList({ launches, signedIn, groupByDay = false, rankMode = "index", offset = 0, podiums, loginPath = "/launches" }: {
  launches: LaunchCardData[]; signedIn: boolean; groupByDay?: boolean; rankMode?: "shared" | "index"; offset?: number; podiums?: Podiums; loginPath?: string;
}) {
  const row = (l: RankedLaunch, showRank = true) => <LeaderboardRow key={l.id} launch={l} signedIn={signedIn} final={false} medalOverride={podiums?.get(l.id) ?? null} showRank={showRank} loginPath={loginPath} />;
  if (!groupByDay) return <PreviewProvider><ol className="space-y-3">{rankAll(launches, rankMode, offset).map((l) => row(l))}</ol></PreviewProvider>;
  const groups = new Map<string, LaunchCardData[]>();
  for (const launch of launches) {
    const day = launch.competition_day ?? "Earlier editions";
    groups.set(day, [...(groups.get(day) ?? []), launch]);
  }
  return (
    <PreviewProvider>
      <div className="space-y-8">{[...groups.entries()].map(([day, items]) => (
        <section key={day} aria-labelledby={`edition-${day}`} className="space-y-3">
          <div className="flex items-center justify-between border-b border-line pb-2"><h2 id={`edition-${day}`} className="font-semibold">{day === "Earlier editions" ? day : `Edition · ${day}`}</h2><span className="text-sm text-muted">{items.length} {items.length === 1 ? "launch" : "launches"}</span></div>
          <ol className="space-y-3">{rankAll(items, "shared", 0).map((l) => row(l))}</ol>
        </section>
      ))}</div>
    </PreviewProvider>
  );
}
