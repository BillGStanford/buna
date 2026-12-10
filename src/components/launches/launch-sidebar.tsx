import Link from "next/link";
import { ArrowRight, BarChart3, CalendarDays, Trophy } from "lucide-react";
import { StartupLogo } from "@/components/startups/startup-logo";
import { Sparkline } from "@/components/ui/sparkline";
import { compactStat, type LaunchStats } from "@/lib/stats";
import { timeUntil } from "./launch-grid-card";
import type { LaunchCardData } from "@/lib/launches/queries";

const card = "rounded-3xl border border-line bg-surface p-5 shadow-[0_1px_2px_rgb(16_24_20/0.04),0_8px_24px_-12px_rgb(16_24_20/0.10)]";

export function LaunchSidebar({ stats, upcoming, submitHref }: { stats: LaunchStats; upcoming: LaunchCardData[]; submitHref: string }) {
  const rows: [number, string][] = [[stats.launches, "Total Launches"], [stats.votes, "Community Votes"], [stats.comments, "Comments"]];
  return (
    <aside className="space-y-4" aria-label="Launch stats and upcoming launches">
      <section className={card} aria-labelledby="ls-h">
        <h2 id="ls-h" className="flex items-center gap-3 border-b border-line pb-4 text-lg font-bold"><BarChart3 className="h-6 w-6 text-primary-deep" aria-hidden="true" />Launch Stats</h2>
        <dl className="mt-4 space-y-3">
          {rows.map(([n, l]) => (
            <div key={l} className="flex flex-col-reverse"><dt className="text-[15px] text-muted">{l}</dt><dd className="text-[2.1rem] font-extrabold leading-none tracking-tight text-primary tabular-nums">{compactStat(n)}</dd></div>
          ))}
        </dl>
        <Sparkline values={stats.daily.map((d) => d.votes)} className="mt-4 h-16 w-full" label={`Votes per day over the last 30 days, ${stats.daily.reduce((s, d) => s + d.votes, 0)} in total`} />
        <p className="mt-1 text-xs text-muted">Votes per day · last 30 days</p>
      </section>

      <section className={card} aria-labelledby="up-h">
        <div className="flex items-center justify-between border-b border-line pb-3">
          <h2 id="up-h" className="flex items-center gap-2.5 font-bold"><CalendarDays className="h-5 w-5 text-primary" aria-hidden="true" />Upcoming Launches</h2>
          <Link href="/launches?sort=upcoming" className="inline-flex items-center gap-1 text-sm font-semibold text-primary no-underline hover:underline">View all<ArrowRight className="h-4 w-4" aria-hidden="true" /></Link>
        </div>
        {upcoming.length ? (
          <ul className="divide-y divide-line">
            {upcoming.map((l) => (
              <li key={l.id}>
                <Link href={`/launches/${l.slug}`} className="flex items-center gap-3 py-3 no-underline hover:opacity-90">
                  <StartupLogo name={l.name} src={l.logo_url ?? l.startup?.logo_url} size={40} className="rounded-xl" />
                  <span className="min-w-0"><span className="block truncate font-semibold text-ink">{l.name}</span><span className="block text-sm text-muted">Launching {timeUntil(l.launch_date)}</span></span>
                </Link>
              </li>
            ))}
          </ul>
        ) : <p className="pt-3 text-sm text-muted">Nothing scheduled yet. Yours could be the next one.</p>}
      </section>

      <section className="relative overflow-hidden rounded-3xl bg-primary-pale p-5 ring-1 ring-primary/10" aria-labelledby="cta-h">
        <p id="cta-h" className="relative flex items-start gap-3 pr-6 font-semibold text-primary-deep"><Trophy className="mt-0.5 h-6 w-6 shrink-0 text-amber-500" aria-hidden="true" />Be the first to discover the next big thing.</p>
        <Link href={submitHref} className="relative mt-4 inline-flex h-11 w-full items-center justify-center gap-2 rounded-full bg-primary-deep px-5 font-semibold text-white no-underline hover:bg-primary">Submit a Launch<ArrowRight className="h-4 w-4" aria-hidden="true" /></Link>
      </section>
    </aside>
  );
}
