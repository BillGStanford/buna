import Link from "next/link";
import { ArrowRight, Heart, Rocket, Wrench } from "lucide-react";
import { Logo } from "./logo";
import { AfricaDots } from "@/components/illustrations/africa-dots";
import { FREE_TOOLS } from "@/lib/tools/registry";
import { siteConfig } from "@/config/site";

const COLUMNS: { title: string; links: { href: string; label: string }[] }[] = [
  { title: "Explore", links: [
    { href: "/startups", label: "Startups" },
    { href: "/launches", label: "Launches" },
    { href: "/leaderboard", label: "Leaderboard" },
    { href: "/ecosystem", label: "Ecosystem" },
    { href: "/opportunities", label: "Opportunities" },
  ] },
  { title: "People", links: [
    { href: "/founders", label: "Founders" },
    { href: "/investors", label: "Investors" },
    { href: "/cofounders", label: "Co-founders" },
    { href: "/community", label: "Community" },
  ] },
  { title: "Buna", links: [
    { href: "/about", label: "About" },
    { href: "/donate", label: "Donate" },
    { href: "/help", label: "Help" },
    { href: "/support", label: "Support" },
    { href: "/contact", label: "Contact" },
    { href: "/signup", label: "Create account" },
  ] },
  { title: "Legal", links: [
    { href: "/terms", label: "Terms" },
    { href: "/privacy", label: "Privacy" },
    { href: "/guidelines", label: "Guidelines" },
  ] },
];

const linkCls = "text-[15px] text-ink/75 no-underline transition-colors hover:text-primary";

/** Site footer (homepage mockup, enlarged): brand + calls to action, link columns, free tools, and a signature bottom bar. */
export function SiteFooter() {
  return (
    <footer className="footer-wash relative mt-auto overflow-hidden border-t border-primary/10">
      <AfricaDots className="pointer-events-none absolute -right-10 top-10 hidden h-[30rem] w-auto opacity-[0.16] lg:block dark:opacity-[0.22]" />
      <div className="container-wide relative py-14 sm:py-16">
        <div className="grid gap-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,2.1fr)]">
          <div className="max-w-sm">
            <div className="scale-110 origin-left"><Logo /></div>
            <p className="mt-4 text-xl font-extrabold tracking-tight text-ink">Where <span className="text-primary">Billionaires</span> Are Made</p>
            <p className="mt-2 text-[15px] leading-relaxed text-muted">{siteConfig.tagline}</p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link href="/signup" className="inline-flex h-11 items-center gap-2 rounded-full bg-primary px-5 text-sm font-bold text-white no-underline shadow-[0_10px_24px_-12px_rgb(8_127_91/0.7)] transition hover:bg-primary-deep hover:text-white">Get started<ArrowRight className="h-4 w-4" aria-hidden="true" /></Link>
              <Link href="/launches/submit" className="inline-flex h-11 items-center gap-2 rounded-full border border-primary/40 bg-surface/70 px-5 text-sm font-bold text-primary-deep no-underline transition hover:bg-surface dark:text-primary"><Rocket className="h-4 w-4" aria-hidden="true" />Submit a launch</Link>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-x-6 gap-y-10 sm:grid-cols-4">
            {COLUMNS.map((col) => (
              <nav key={col.title} aria-label={col.title}>
                <p className="text-sm font-extrabold uppercase tracking-[0.12em] text-ink">{col.title}</p>
                <ul className="mt-4 space-y-2.5">
                  {col.links.map((l) => <li key={l.href}><Link href={l.href} className={linkCls}>{l.label}</Link></li>)}
                </ul>
              </nav>
            ))}
          </div>
        </div>

        <nav aria-label="Free tools" className="mt-12 rounded-3xl border border-line/80 bg-surface/70 p-6 backdrop-blur">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="flex items-center gap-2.5 text-sm font-extrabold uppercase tracking-[0.12em] text-ink"><span className="flex h-8 w-8 items-center justify-center rounded-xl bg-primary-mint text-primary-deep"><Wrench className="h-4 w-4" aria-hidden="true" /></span>Free tools for founders</p>
            <Link href="/tools" className="inline-flex items-center gap-1 text-sm font-bold text-primary no-underline hover:underline">All tools<ArrowRight className="h-4 w-4" aria-hidden="true" /></Link>
          </div>
          <ul className="mt-5 grid gap-x-6 gap-y-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {FREE_TOOLS.map((t) => <li key={t.slug}><Link href={`/tools/${t.slug}`} className={linkCls}>{t.name}</Link></li>)}
          </ul>
        </nav>
      </div>

      <div className="relative border-t border-primary/10">
        <div className="container-wide flex flex-col gap-3 py-5 text-sm text-muted sm:flex-row sm:items-center sm:justify-between">
          <p className="flex items-center gap-1.5">© {new Date().getFullYear()} Buna. Built for Africa.<Heart className="h-4 w-4 fill-current text-ink" aria-hidden="true" /></p>
          <p className="flex items-center gap-3 font-bold text-ink">
            <svg viewBox="0 0 64 20" className="h-5 w-16 text-primary" aria-hidden="true"><path d="M2 14c6 0 7-10 12-10s4 12 9 12 5-12 10-12 4 9 9 9h20" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" /></svg>
            Innovate. Empower. Grow.
          </p>
        </div>
      </div>
    </footer>
  );
}
