import type { Metadata } from "next";
import { TrophyBurst } from "@/components/illustrations/animated";
import Link from "next/link";
import { ChevronLeft, ChevronRight, Plus, Radio, Trophy } from "lucide-react";
import { Alert } from "@/components/ui/alert";
import { buttonStyles } from "@/components/ui/button";
import { PreviewProvider } from "@/components/launches/launch-preview";
import { LeaderboardRow } from "@/components/launches/leaderboard-row";
import { getUser } from "@/lib/auth/session";
import { isSupabaseConfigured } from "@/lib/env";
import { createLogger } from "@/lib/logger";
import { getLeaderboard, type RankedLaunch } from "@/lib/launches/queries";
import { isoDay, LEADERBOARD_PERIODS, parseLeaderboardParams, periodRange, periodTitle, shiftPeriod, type LeaderboardPeriod } from "@/lib/launches/leaderboard";

const log = createLogger("leaderboard");
type SP = Promise<Record<string, string | string[] | undefined>>;

export async function generateMetadata({ searchParams }: { searchParams: SP }): Promise<Metadata> {
  const { period, date } = parseLeaderboardParams(await searchParams);
  const plain = period === "daily" && date === isoDay(new Date());
  return {
    title: "Leaderboard — best African startup launches",
    description: "Daily, weekly, monthly and yearly rankings of launches on Buna. Every launch gets exactly 24 hours of voting, then the result is final.",
    alternates: { canonical: "/leaderboard" },
    robots: plain ? undefined : { index: false, follow: true },
  };
}

const href = (period: LeaderboardPeriod, date: string) => `/leaderboard?period=${period}&date=${date}`;
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export default async function LeaderboardPage({ searchParams }: { searchParams: SP }) {
  const { period, date } = parseLeaderboardParams(await searchParams);
  const user = await getUser();
  const today = isoDay(new Date());
  let items: RankedLaunch[] = [];
  let closed = false;
  let failed = false;
  try { ({ items, closed } = await getLeaderboard(period, date, user?.id ?? null)); } catch (err) { log.error("leaderboard failed", err); failed = true; }

  const { from, to } = periodRange(period, date);
  const prev = shiftPeriod(period, date, -1);
  const next = shiftPeriod(period, date, 1);
  const hasNext = periodRange(period, next).from <= today;
  const current = periodRange(period, today).from === from;
  const year = Number(date.slice(0, 4));
  const thisYear = Number(today.slice(0, 4));
  const monthIndex = Number(date.slice(5, 7)) - 1;
  const daysInMonth = new Date(Date.UTC(year, monthIndex + 1, 0)).getUTCDate();
  const live = items.some((i) => !i.ended);
  const leaders = items.filter((i) => i.rank === 1).length;

  return (
    <div className="container-page py-8 sm:py-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.16em] text-primary"><Trophy className="h-4 w-4" aria-hidden="true" />Leaderboard</p>
          <h1 className="mt-1 text-3xl font-extrabold tracking-[-0.035em] sm:text-4xl">Best of Buna <span className="font-medium text-muted">| {periodTitle(period, date)}</span></h1>
          <p className="mt-2 max-w-2xl text-sm text-muted">Every launch gets exactly 24 hours of voting. Votes can’t be changed, and the result is final when the clock ends. Launches with the same number of votes share a position.</p>
        </div>
        <div className="flex items-end gap-6">
          <TrophyBurst className="-my-6 hidden w-40 md:block lg:w-44" />
          <Link href={user ? "/launches/submit" : "/login?next=/launches/submit"} className={buttonStyles("primary", "md")}><Plus className="h-4 w-4" aria-hidden="true" />Launch your product</Link>
        </div>
      </div>

      <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-b border-line">
        <nav aria-label="Leaderboard period" className="flex gap-1">
          {LEADERBOARD_PERIODS.map((p) => (
            <Link key={p.value} href={href(p.value, date)} aria-current={p.value === period ? "page" : undefined}
              className={`-mb-px border-b-2 px-3 py-2 text-sm font-semibold no-underline ${p.value === period ? "border-primary text-primary" : "border-transparent text-muted hover:text-ink"}`}>{p.label}</Link>
          ))}
        </nav>
        <div className="flex items-center gap-1 pb-1.5 text-sm">
          <Link href={href(period, prev)} aria-label="Previous period" className="rounded-md p-1.5 text-muted hover:bg-pale hover:text-ink"><ChevronLeft className="h-4 w-4" aria-hidden="true" /></Link>
          {hasNext ? <Link href={href(period, next)} aria-label="Next period" className="rounded-md p-1.5 text-muted hover:bg-pale hover:text-ink"><ChevronRight className="h-4 w-4" aria-hidden="true" /></Link> : <span className="p-1.5 text-muted/50"><ChevronRight className="h-4 w-4" aria-hidden="true" /></span>}
          {!current ? <Link href={href(period, today)} className="ml-1 rounded-md border border-line px-2.5 py-1 text-xs font-semibold text-ink no-underline hover:bg-pale">Today</Link> : null}
        </div>
      </div>

      {period === "daily" ? (
        <nav aria-label="Day of month" className="mt-3 flex gap-1 overflow-x-auto pb-1">
          {Array.from({ length: daysInMonth }, (_, i) => {
            const d = `${date.slice(0, 8)}${String(i + 1).padStart(2, "0")}`;
            const future = d > today;
            const on = d === date;
            return future ? <span key={d} className="w-8 shrink-0 rounded-md py-1 text-center text-xs text-muted/50">{i + 1}</span>
              : <Link key={d} href={href("daily", d)} aria-current={on ? "date" : undefined} className={`w-8 shrink-0 rounded-md py-1 text-center text-xs font-semibold tabular-nums no-underline ${on ? "bg-primary text-white" : "text-muted hover:bg-pale hover:text-ink"}`}>{i + 1}</Link>;
          })}
        </nav>
      ) : null}

      <div className="mt-6 grid gap-8 lg:grid-cols-[minmax(0,1fr)_15rem]">
        <section aria-label={`${period} ranking`}>
          {live ? <p className="mb-3 flex items-center gap-2 text-sm font-medium text-primary"><Radio className="h-4 w-4" aria-hidden="true" />Live standings — updating as votes come in. Medals are awarded when voting ends.</p> : null}
          {closed && items.length > 0 ? <p className="mb-3 text-sm text-muted">Final results{leaders > 1 ? ` — ${leaders} launches tied for first` : ""}.</p> : null}
          {failed ? <Alert tone="error" title="We couldn’t load the leaderboard">Something went wrong on our side. <Link href={href(period, date)} className="font-medium">Try again</Link>.</Alert>
            : !isSupabaseConfigured() ? <Alert tone="warning" title="Not connected yet">This site isn’t connected to its database, so there’s nothing to show.</Alert>
            : items.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-line bg-pale p-10 text-center">
                <p className="text-lg font-bold">No launches {period === "daily" ? "on this day" : "in this period"}</p>
                <p className="mx-auto mt-1 max-w-sm text-sm text-muted">{current ? "Be the first on today’s board." : "Try another date."}</p>
                {current ? <Link href={user ? "/launches/submit" : "/login?next=/launches/submit"} className={`mt-4 ${buttonStyles("primary", "md")}`}>Launch your product</Link> : null}
              </div>
            ) : (
              <PreviewProvider><ol className="space-y-3">{items.map((l) => <LeaderboardRow key={l.id} launch={l} signedIn={Boolean(user)} final={closed} period={period} />)}</ol></PreviewProvider>
            )}
        </section>

        <aside aria-label="Launch archive" className="space-y-5 text-sm lg:sticky lg:top-24 lg:self-start">
          <div>
            <h2 className="text-xs font-bold uppercase tracking-[0.14em] text-muted">Launch archive</h2>
            <ul className="mt-2 grid grid-cols-4 gap-1 lg:grid-cols-3">
              {MONTHS.map((m, i) => {
                const first = `${year}-${String(i + 1).padStart(2, "0")}-01`;
                const future = first > today;
                const on = period === "monthly" && i === monthIndex;
                return <li key={m}>{future ? <span className="block rounded-md px-2 py-1.5 text-center text-muted/50">{m}</span>
                  : <Link href={href("monthly", first)} className={`block rounded-md px-2 py-1.5 text-center font-medium no-underline ${on ? "bg-primary text-white" : "text-ink hover:bg-pale"}`}>{m}</Link>}</li>;
              })}
            </ul>
          </div>
          <ul className="flex flex-wrap gap-1 lg:block lg:space-y-1">
            {Array.from({ length: thisYear - 2025 }, (_, i) => thisYear - i).map((y) => (
              <li key={y}><Link href={href("yearly", `${y}-01-01`)} className={`block rounded-md px-2 py-1 font-medium no-underline ${period === "yearly" && y === year ? "bg-primary text-white" : "text-ink hover:bg-pale"}`}>{y}</Link></li>
            ))}
          </ul>
          <p className="rounded-xl border border-line bg-pale p-3 text-xs leading-relaxed text-muted">Top three launches of each day earn permanent <strong className="text-ink">Product of the Day</strong>, second and third place badges on their launch page.</p>
        </aside>
      </div>
    </div>
  );
}
