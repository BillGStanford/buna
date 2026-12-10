import Link from "next/link";
import { ChevronRight, Globe2, Rocket, Search, Users } from "lucide-react";
import { SkyLayer } from "@/components/illustrations/animated";
import { SceneArt } from "@/components/illustrations/scene-art";
import { StartupLogo } from "@/components/startups/startup-logo";
import { LogoMark } from "@/components/layout/logo";
import { compactStat, type PlatformStats } from "@/lib/stats";

type Recent = { id: string; slug: string; name: string; logo_url: string | null };

/**
 * Home hero (mockup layout): three-line headline, search, live stat row, and the Africa skyline
 * artwork with an "On Buna right now" card of the newest startups. Rocket fly-by and twinkles on top.
 */
export function HomeHero({ stats, recent }: { stats: PlatformStats; recent: Recent[] }) {
  const shown = recent.slice(0, 4);
  const more = Math.max(0, stats.startups - shown.length);
  const statRow = [
    { icon: Rocket, value: compactStat(stats.startups), label: stats.startups === 1 ? "Startup" : "Startups" },
    { icon: Users, value: compactStat(stats.founders), label: stats.founders === 1 ? "Founder" : "Founders" },
    { icon: Globe2, value: String(stats.countries), label: "African Countries" },
  ];

  return (
    <section className="hero-wash relative isolate overflow-hidden">
      <SkyLayer rocket />
      <div className="container-wide relative pb-14 pt-10 sm:pt-14 lg:flex lg:min-h-[min(54rem,calc(100svh-4.75rem))] lg:items-center lg:py-16">
        <div className="max-w-[46rem]">
          <h1 className="text-[clamp(3.1rem,8.2vw,6.4rem)] font-extrabold leading-[0.98] tracking-[-0.045em]">
            <span className="block">Where</span>
            <span className="block text-primary">Billionaires</span>
            <span className="block">Are Made</span>
          </h1>
          <p className="mt-7 max-w-[36rem] text-xl leading-snug text-muted sm:text-[1.7rem] sm:leading-[1.3]">
            Discover and support the next generation of African startups and founders.
          </p>
          <form action="/startups" method="get" role="search" aria-label="Search Buna" className="mt-9 flex max-w-[48rem] gap-3">
            <div className="flex h-14 min-w-0 flex-1 items-center gap-3 rounded-2xl border border-line bg-surface pl-5 pr-3 shadow-[0_4px_14px_rgba(16,40,31,0.05)] focus-within:border-primary sm:h-16">
              <Search className="h-5 w-5 shrink-0 text-ink/70" aria-hidden="true" />
              <label htmlFor="home-q" className="sr-only">Search startups, founders, or keywords</label>
              <input id="home-q" name="q" type="search" maxLength={80} placeholder="Search startups, founders, or keywords..." className="h-full min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-muted sm:text-lg" />
            </div>
            <button type="submit" className="h-14 shrink-0 rounded-2xl bg-primary px-6 text-base font-semibold text-white shadow-sm transition-colors hover:bg-primary-deep sm:h-16 sm:px-10 sm:text-lg">Search</button>
          </form>
          <dl className="mt-10 flex flex-wrap gap-y-5 sm:mt-12">
            {statRow.map(({ icon: Icon, value, label }, i) => (
              <div key={label} className={"flex items-center gap-4 " + (i === 0 ? "pr-6 sm:pr-10" : "border-l border-line px-6 sm:px-10")}>
                <Icon className="h-8 w-8 text-primary-deep sm:h-9 sm:w-9" strokeWidth={1.8} aria-hidden="true" />
                <div className="flex flex-col-reverse">
                  <dt className="mt-1.5 text-sm text-muted sm:text-base">{label}</dt>
                  <dd className="text-2xl font-bold leading-none tracking-tight text-ink sm:text-[1.7rem]">{value}</dd>
                </div>
              </div>
            ))}
          </dl>
        </div>
      </div>
      {/* Artwork: bleeds to the right edge on large screens, the card sits on its lower right. */}
      <div className="hero-art relative mx-auto -mt-4 mb-6 aspect-[772/829] w-[min(92vw,30rem)] lg:absolute lg:bottom-0 lg:right-0 lg:top-0 lg:z-[-1] lg:mt-0 lg:h-full lg:w-auto lg:max-w-[56vw]">
        <SceneArt name="africa-city" priority className="hero-art-mask absolute inset-0" />
        <Link href="/startups?sort=newest"
          className="group absolute left-[45.5%] top-[65.5%] w-[49%] min-w-[15rem] rounded-2xl border border-white/70 bg-surface/95 p-4 no-underline shadow-[0_18px_40px_rgba(16,40,31,0.14)] backdrop-blur transition hover:-translate-y-0.5 sm:p-5 dark:border-line">
          <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.08em] text-primary sm:text-sm">
            <span className="relative flex h-2 w-2"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-primary/60" /><span className="relative inline-flex h-2 w-2 rounded-full bg-primary" /></span>
            On Buna right now <ChevronRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
          </p>
          <div className="mt-3 flex items-center gap-2 sm:gap-3">
            {shown.length ? shown.map((s) => (
              <StartupLogo key={s.id} name={s.name} src={s.logo_url} size={42} className="rounded-full shadow-sm ring-2 ring-surface" />
            )) : <span className="inline-flex items-center gap-2 text-sm font-medium text-muted"><LogoMark size={36} /> Be the first to list your startup</span>}
            {more > 0 ? <span className="inline-flex h-[42px] min-w-[42px] items-center justify-center rounded-full bg-pale px-2 text-sm font-semibold text-muted">+{compactStat(more)}</span> : null}
          </div>
        </Link>
      </div>

    </section>
  );
}
