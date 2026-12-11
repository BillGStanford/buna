import Link from "next/link";
import { ChevronRight, Home } from "lucide-react";

/**
 * Hero card shared by startup and launch pages (from the profile mockup): an automatic colour wash (hue from
 * `profileHue`, so each category gets its own palette) with a soft dot pattern and orbs, a large logo tile, name with chips, tagline, tag pills and the main actions bottom-right.
 */
export function ProfileHero({ hue, crumbs, logo, title, titleChips, tagline, tags, actions, secondary }: {
  /** Hue (0–360) for the wash; see `profileHue`. */
  hue: number;
  crumbs: { href?: string; label: string }[];
  logo: React.ReactNode;
  title: string;
  titleChips?: React.ReactNode;
  tagline?: string | null;
  tags?: React.ReactNode;
  /** Primary actions shown bottom-right (upvote, follow). */
  actions?: React.ReactNode;
  /** Smaller actions under the tags (visit, share, more). */
  secondary?: React.ReactNode;
}) {
  return (
    <section style={{ "--h": hue } as React.CSSProperties} className="profile-wash relative isolate overflow-hidden rounded-[1.75rem] border border-line/70 shadow-[0_20px_50px_-34px_rgb(15_23_42/0.35)]">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
        <svg className="profile-dots absolute inset-y-0 right-0 h-full w-[70%]" xmlns="http://www.w3.org/2000/svg">
          <defs><pattern id="profile-dots" width="22" height="22" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="1.6" fill="currentColor" /></pattern></defs>
          <rect width="100%" height="100%" fill="url(#profile-dots)" />
        </svg>
        <span className="profile-orb absolute -right-16 -top-24 h-80 w-80 rounded-full" />
        <span className="profile-orb absolute bottom-[-7rem] right-[22%] h-64 w-64 rounded-full [animation-delay:-6s]" />
      </div>
      <div className="relative px-5 pb-6 pt-5 sm:px-8 sm:pb-7">
        <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 text-sm text-ink/80">
          <Link href="/" aria-label="Home" className="text-ink/70 no-underline hover:text-ink"><Home className="h-4 w-4" aria-hidden="true" /></Link>
          {crumbs.map((c, i) => (
            <span key={i} className="inline-flex items-center gap-1.5">
              <ChevronRight className="h-3.5 w-3.5 text-muted" aria-hidden="true" />
              {c.href ? <Link href={c.href} className="font-medium text-ink/80 no-underline hover:text-ink">{c.label}</Link> : <span aria-current="page" className="font-medium text-ink">{c.label}</span>}
            </span>
          ))}
        </nav>
        <div className="mt-6 flex flex-col gap-5 sm:flex-row sm:items-start sm:gap-7">
          <div className="shrink-0">{logo}</div>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="text-[clamp(2.1rem,4.4vw,3.4rem)] font-extrabold leading-none tracking-[-0.035em] text-ink">{title}</h1>
              {titleChips}
            </div>
            {tagline ? <p className="mt-3 max-w-2xl text-lg leading-snug text-ink/75 sm:text-xl">{tagline}</p> : null}
            {tags ? <div className="mt-4 flex flex-wrap items-center gap-2">{tags}</div> : null}
            {secondary ? <div className="mt-5 flex flex-wrap items-center gap-2">{secondary}</div> : null}
          </div>
          {actions ? <div className="flex flex-wrap items-center gap-3 sm:self-end">{actions}</div> : null}
        </div>
      </div>
    </section>
  );
}

/** Mint chip used for tags in the hero ("AgriTech", "AI"…). */
export function HeroChip({ children, href }: { children: React.ReactNode; href?: string }) {
  const cls = "inline-flex items-center rounded-full bg-primary-mint/90 px-3.5 py-1 text-sm font-semibold text-primary-deep no-underline backdrop-blur hover:bg-primary-mint";
  return href ? <Link href={href} className={cls}>{children}</Link> : <span className={cls}>{children}</span>;
}

/** Small action pill for the hero's secondary row. */
export const heroPill = "inline-flex h-10 items-center gap-2 rounded-full bg-surface/85 px-4 text-sm font-semibold text-ink no-underline ring-1 ring-inset ring-line backdrop-blur transition-colors hover:bg-surface hover:ring-primary/40";
