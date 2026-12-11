import Link from "next/link";
import { ArrowRight, BarChart3, Plus, Triangle } from "lucide-react";
import { Sparkline } from "@/components/ui/sparkline";
import { StartupLogo } from "@/components/startups/startup-logo";

/** Soft card used across the profile pages; a title row with an icon, then content. */
export function ProfileCard({ id, icon, title, action, children, className = "" }: { id?: string; icon?: React.ReactNode; title: React.ReactNode; action?: React.ReactNode; children: React.ReactNode; className?: string }) {
  return (
    <section id={id} className={`scroll-mt-36 rounded-3xl border border-line bg-surface p-5 shadow-[0_10px_30px_-24px_rgb(15_23_42/0.35)] sm:p-6 ${className}`}>
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 className="flex items-center gap-2.5 text-lg font-bold tracking-tight text-ink sm:text-xl">{icon ? <span className="text-primary [&>svg]:h-5 [&>svg]:w-5">{icon}</span> : null}{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}

/** "Startup Stats" card: up to three big numbers and an optional trend sparkline. */
export function StatsCard({ title, stats, trend, trendLabel }: { title: string; stats: { label: string; value: string }[]; trend?: number[]; trendLabel?: string }) {
  return (
    <ProfileCard icon={<BarChart3 />} title={title}>
      <dl className="grid grid-cols-3 divide-x divide-line">
        {stats.slice(0, 3).map((s, i) => (
          <div key={s.label} className={i === 0 ? "pr-3" : "px-3"}>
            <dd className="text-[1.75rem] font-extrabold leading-tight tracking-tight text-primary tabular-nums sm:text-3xl">{s.value}</dd>
            <dt className="mt-1 text-sm text-muted">{s.label}</dt>
          </div>
        ))}
      </dl>
      {trend && trend.some((v) => v > 0) ? <Sparkline values={trend} label={trendLabel} className="mt-4 h-20 w-full" /> : null}
    </ProfileCard>
  );
}

export type RelatedItem = { href: string; name: string; tagline: string | null; logo: string | null; votes?: number | null };

/** "Related Startups" list with logos and vote counts. */
export function RelatedCard({ title, items, viewAllHref }: { title: string; items: RelatedItem[]; viewAllHref?: string }) {
  if (!items.length) return null;
  return (
    <ProfileCard icon={<Plus className="rounded-[5px] bg-primary p-0.5 text-white" />} title={title} action={viewAllHref ? <Link href={viewAllHref} className="inline-flex items-center gap-1 text-sm font-semibold no-underline">View all<ArrowRight className="h-4 w-4" aria-hidden="true" /></Link> : null}>
      <ul className="space-y-1">
        {items.map((r) => (
          <li key={r.href}>
            <Link href={r.href} className="-mx-2 flex items-center gap-3.5 rounded-2xl p-2 no-underline transition-colors hover:bg-primary-pale">
              <StartupLogo name={r.name} src={r.logo} size={48} className="rounded-xl" />
              <span className="min-w-0 flex-1"><span className="block truncate font-semibold text-ink">{r.name}</span>{r.tagline ? <span className="block truncate text-sm text-muted">{r.tagline}</span> : null}</span>
              {r.votes != null ? <span className="inline-flex shrink-0 items-center gap-1.5 text-sm font-bold text-ink tabular-nums"><Triangle className="h-3.5 w-3.5 fill-primary text-primary" aria-hidden="true" />{r.votes.toLocaleString()}</span> : null}
            </Link>
          </li>
        ))}
      </ul>
    </ProfileCard>
  );
}

/** Icon + label + value meta item ("Launched · 2 days ago"). */
export function MetaItem({ icon, label, children }: { icon: React.ReactNode; label: string; children: React.ReactNode }) {
  return (
    <div className="flex min-w-0 gap-3">
      <span className="mt-0.5 shrink-0 text-primary [&>svg]:h-5 [&>svg]:w-5">{icon}</span>
      <div className="min-w-0"><dt className="text-sm text-muted">{label}</dt><dd className="mt-0.5 break-words text-sm font-medium text-ink">{children}</dd></div>
    </div>
  );
}
