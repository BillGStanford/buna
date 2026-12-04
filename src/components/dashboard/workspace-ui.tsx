import Link from "next/link";
import { ArrowUpRight } from "lucide-react";

/** Editorial section: a bold heading, one optional link, then content. No box around it. */
export function Section({ title, href, linkLabel, children }: { title: string; href?: string; linkLabel?: string; children: React.ReactNode }) {
  return (
    <section>
      <div className="flex items-baseline justify-between gap-3 border-b-2 border-ink pb-2">
        <h2 className="text-lg font-bold tracking-tight">{title}</h2>
        {href ? <Link href={href} className="text-sm font-semibold text-primary-deep no-underline hover:underline">{linkLabel ?? "View all"}</Link> : null}
      </div>
      {children}
    </section>
  );
}

export function StatStrip({ stats }: { stats: { label: string; value: number; href: string }[] }) {
  return (
    <ul className="grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-line bg-line sm:grid-flow-col sm:auto-cols-fr sm:grid-cols-none">
      {stats.map((s) => (
        <li key={s.label} className="bg-surface">
          <Link href={s.href} className="group block p-4 no-underline hover:bg-primary-pale">
            <span className="block text-3xl font-bold tabular-nums tracking-tight text-ink">{s.value}</span>
            <span className="mt-1 flex items-center gap-1 text-sm text-muted">{s.label}<ArrowUpRight className="h-3.5 w-3.5 opacity-0 group-hover:opacity-100" aria-hidden="true" /></span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

export function ToolList({ items }: { items: { label: string; description: string; href: string; icon: React.ComponentType<{ className?: string }> }[] }) {
  return (
    <ul className="divide-y divide-line">
      {items.map(({ label, description, href, icon: Icon }) => (
        <li key={label}>
          <Link href={href} className="flex items-center gap-3 py-3 no-underline hover:bg-primary-pale">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-pale text-primary-deep"><Icon className="h-5 w-5" /></span>
            <span className="min-w-0"><span className="block text-sm font-semibold text-ink">{label}</span><span className="block text-sm text-muted">{description}</span></span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

export function Empty({ title, body, href, cta }: { title: string; body: string; href: string; cta: string }) {
  return (
    <div className="py-8 text-center">
      <p className="font-semibold">{title}</p>
      <p className="mx-auto mt-1 max-w-sm text-sm text-muted">{body}</p>
      <Link href={href} className="mt-3 inline-block text-sm font-semibold text-primary-deep">{cta}</Link>
    </div>
  );
}
