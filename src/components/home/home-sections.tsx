import Link from "next/link";
import { ArrowRight, Flame, HandHeart, MapPin, MessageCircle, MessageSquare, Quote, TrendingUp, Trophy, Users } from "lucide-react";
import { AfricaDots } from "@/components/illustrations/africa-dots";
import { StartupLogo } from "@/components/startups/startup-logo";
import { VoteButton } from "@/components/launches/vote-button";
import { countryName } from "@/lib/geo";
import { compactStat, type PlatformStats } from "@/lib/stats";
import { profileHue } from "@/lib/profile-palette";
import { communityCategoryLabel } from "@/lib/community/constants";
import { formatDate } from "@/lib/format";
import type { LaunchCardData, getPopularStartups } from "@/lib/launches/queries";
import type { CommunityThread } from "@/lib/community/queries";

type Popular = Awaited<ReturnType<typeof getPopularStartups>>;

/** Section title with the short green bar above it (mockup). */
export function HomeSectionHead({ id, eyebrow, title, subtitle, href, linkLabel }: { id: string; eyebrow?: string; title: string; subtitle?: string; href?: string; linkLabel?: string }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <span aria-hidden="true" className="mb-3 block h-1 w-10 rounded-full bg-primary-secondary" />
        {eyebrow ? <p className="text-sm font-bold text-primary">{eyebrow}</p> : null}
        <h2 id={id} className="text-[clamp(1.6rem,2.6vw,2.15rem)] font-extrabold leading-tight tracking-[-0.03em] text-ink">{title}</h2>
        {subtitle ? <p className="mt-1.5 text-[15px] text-muted">{subtitle}</p> : null}
      </div>
      {href ? <Link href={href} className="inline-flex items-center gap-1.5 text-sm font-bold text-primary no-underline hover:underline">{linkLabel ?? "View all"}<ArrowRight className="h-4 w-4" aria-hidden="true" /></Link> : null}
    </div>
  );
}

const BADGES = [
  { label: "Trending", icon: true, cls: "bg-primary-mint text-primary-deep" },
  { label: "Rising", icon: false, cls: "bg-surface text-primary-deep ring-1 ring-inset ring-primary/40" },
  { label: "Hot", icon: true, cls: "bg-red-50 text-red-600 dark:bg-red-500/15 dark:text-red-300" },
];

/** Three wide launch cards with a coloured wash behind the logo (mockup "Trending launches"). */
export function TrendingLaunches({ launches, signedIn, loginHref }: { launches: LaunchCardData[]; signedIn: boolean; loginHref: string }) {
  return (
    <section className="container-wide pt-14" aria-labelledby="trending-heading">
      <HomeSectionHead id="trending-heading" title="Trending launches" subtitle="Africa’s most promising startups, right now." href="/launches" />
      {launches.length ? (
        <ul className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {launches.slice(0, 3).map((l, i) => {
            const badge = l.vote_count > 0 ? BADGES[i] : null;
            const country = l.startup?.country ? countryName(l.startup.country) : null;
            return (
              <li key={l.id} className="group relative overflow-hidden rounded-3xl border border-line bg-surface shadow-[0_14px_36px_-26px_rgb(15_23_42/0.4)] transition hover:-translate-y-0.5 hover:shadow-[0_22px_44px_-26px_rgb(8_127_91/0.45)]">
                <span aria-hidden="true" className="profile-wash absolute inset-y-0 left-0 w-[55%] [mask-image:linear-gradient(to_right,#000_45%,transparent)]" style={{ "--h": profileHue(l.category?.slug, l.name) } as React.CSSProperties} />
                <div className="relative flex gap-4 p-5">
                  <StartupLogo name={l.name} src={l.logo_url ?? l.startup?.logo_url} size={68} className="shrink-0 rounded-2xl shadow-[0_12px_24px_-14px_rgb(8_127_91/0.7)]" />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2 pr-10">
                      <Link href={`/launches/${l.slug}`} className="text-lg font-bold text-ink no-underline after:absolute after:inset-0 hover:text-primary">{l.name}</Link>
                      {badge ? <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-bold ${badge.cls}`}>{badge.label}{badge.icon ? <Flame className="h-3 w-3 fill-current text-orange-500" aria-hidden="true" /> : null}</span> : null}
                    </div>
                    <p className="mt-1 line-clamp-1 text-sm text-muted">{l.tagline}</p>
                    <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs font-medium text-ink/75">
                      {country ? <span className="inline-flex items-center gap-1.5"><MapPin className="h-3.5 w-3.5 text-muted" aria-hidden="true" />{country}</span> : l.category ? <span>{l.category.name}</span> : null}
                      <span className="inline-flex items-center gap-1.5"><MessageCircle className="h-3.5 w-3.5 text-muted" aria-hidden="true" />{l.comment_count.toLocaleString()} comments</span>
                      <span aria-hidden="true" className="ml-auto flex h-7 w-7 items-center justify-center rounded-full bg-primary-pale text-primary transition group-hover:bg-primary group-hover:text-white"><ArrowRight className="h-3.5 w-3.5" /></span>
                    </div>
                  </div>
                </div>
                <div className="absolute right-4 top-4 z-10">
                  <VoteButton compact launchId={l.id} name={l.name} count={l.vote_count} voted={l.voted} signedIn={signedIn} loginHref={loginHref} canVote={l.canVote} />
                </div>
              </li>
            );
          })}
        </ul>
      ) : (
        <div className="banner-wash rounded-3xl border border-primary/10 px-6 py-12 text-center"><p className="text-lg font-bold">The next launch could be yours.</p><p className="mx-auto mt-1 max-w-sm text-sm text-muted">There are no live launches yet.</p><Link href={signedIn ? "/launches/submit" : "/signup"} className="mt-5 inline-flex h-11 items-center gap-2 rounded-full bg-primary px-5 text-sm font-semibold text-white no-underline hover:bg-primary-deep">Submit a launch<ArrowRight className="h-4 w-4" aria-hidden="true" /></Link></div>
      )}
    </section>
  );
}

/** "Getting noticed": copy + three perks on the left; on the right a floating stack of startups earning votes (in place of the mockup photo). */
export function GettingNoticed({ popular }: { popular: Popular }) {
  const perks = [
    { icon: Users, label: "Connect with founders & investors", href: "/founders" },
    { icon: TrendingUp, label: "Grow your visibility across Africa", href: "/launches" },
    { icon: Trophy, label: "Access funding opportunities", href: "/opportunities" },
  ];
  return (
    <section className="relative overflow-hidden pt-10" aria-labelledby="noticed-heading">
      <div className="container-wide grid items-center gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)_minmax(0,0.8fr)]">
        <div>
          <HomeSectionHead id="noticed-heading" eyebrow="Community momentum" title="Getting noticed." />
          <p className="-mt-3 max-w-md text-[15px] text-ink/75">Showcase your startup, get discovered, and grow with the Buna community.</p>
          <Link href="/community" className="mt-6 inline-flex h-12 items-center gap-2 rounded-full border-2 border-primary/70 px-6 text-sm font-bold text-primary-deep no-underline transition hover:bg-primary-pale dark:text-primary">Join the community<ArrowRight className="h-4 w-4" aria-hidden="true" /></Link>
        </div>
        <ul className="grid grid-cols-3 divide-x divide-line">
          {perks.map(({ icon: Icon, label, href }) => (
            <li key={label}>
              <Link href={href} className="group flex flex-col items-center gap-3 px-3 text-center no-underline">
                <Icon className="h-9 w-9 text-primary transition-transform group-hover:-translate-y-1" strokeWidth={2.2} aria-hidden="true" />
                <span className="text-sm font-semibold leading-snug text-ink">{label}</span>
              </Link>
            </li>
          ))}
        </ul>
        <div className="relative mx-auto hidden h-[27rem] w-full max-w-sm lg:block">
          <span aria-hidden="true" className="absolute left-1/2 top-1/2 h-72 w-72 -translate-x-[40%] -translate-y-1/2 rounded-full bg-gradient-to-br from-primary-secondary/45 to-primary/75 dark:from-primary/30 dark:to-primary-deep/40" />
          <span aria-hidden="true" className="absolute left-1/2 top-1/2 h-[21rem] w-[21rem] -translate-x-[43%] -translate-y-1/2 rounded-full border-2 border-primary/20" />
          <span aria-hidden="true" className="absolute left-1/2 top-1/2 h-[24.5rem] w-[24.5rem] -translate-x-[45%] -translate-y-1/2 rounded-full border border-dashed border-primary/15" />
          <ul className="relative flex h-full flex-col justify-center gap-3">
            {(popular.length ? popular.slice(0, 3) : []).map((s, i) => (
              <li key={s.id} className="noticed-float" style={{ marginLeft: `${[0, 2.5, 1][i]}rem`, animationDelay: `${i * -2}s` }}>
                <Link href={`/startups/${s.slug}`} className="flex w-64 items-center gap-3 rounded-2xl border border-line bg-surface/95 p-3 no-underline shadow-[0_18px_40px_-22px_rgb(8_127_91/0.6)] backdrop-blur transition hover:border-primary/40">
                  <StartupLogo name={s.name} src={s.logo_url} size={40} className="rounded-xl" />
                  <span className="min-w-0 flex-1"><span className="block truncate text-sm font-bold text-ink">{s.name}</span><span className="block truncate text-xs text-muted">{s.tagline || s.category?.name || "African startup"}</span></span>
                  <TrendingUp className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                </Link>
              </li>
            ))}
            {popular.length ? null : <li className="mx-auto flex h-24 w-24 items-center justify-center rounded-full bg-surface shadow-xl"><Trophy className="h-10 w-10 text-primary" aria-hidden="true" /></li>}
          </ul>
        </div>
      </div>
    </section>
  );
}

/** Deep-green stat band with the dotted Africa map. */
export function StatsBand({ stats }: { stats: PlatformStats }) {
  const items = [
    { value: compactStat(stats.startups), label: stats.startups === 1 ? "Startup" : "Startups" },
    { value: compactStat(stats.founders), label: stats.founders === 1 ? "Founder" : "Founders" },
    { value: String(stats.countries), label: "African Countries" },
  ];
  return (
    <section className="container-wide pt-12" aria-label="Buna in numbers">
      <div className="relative overflow-hidden rounded-[1.75rem] bg-[#06402f] px-6 py-8 text-white shadow-[0_30px_60px_-34px_rgb(6_64_47/0.9)] sm:px-10 dark:bg-[#052e22]">
        <span aria-hidden="true" className="absolute -left-10 top-1/2 h-64 w-64 -translate-y-1/2 rounded-full bg-emerald-400/15 blur-3xl" />
        <div className="relative grid items-center gap-8 lg:grid-cols-[12rem_minmax(0,1fr)_minmax(0,0.9fr)]">
          <AfricaDots className="mx-auto hidden h-48 w-auto lg:block" />
          <dl className="grid grid-cols-3 divide-x divide-white/20">
            {items.map((s) => (
              <div key={s.label} className="px-3 text-center sm:px-6 sm:text-left">
                <dd className="text-[clamp(1.8rem,3.4vw,2.9rem)] font-extrabold leading-none tracking-tight">{s.value.replace(/\+$/, "")}{s.value.endsWith("+") ? <span className="text-emerald-300">+</span> : null}</dd>
                <dt className="mt-2 text-sm text-white/80">{s.label}</dt>
              </div>
            ))}
          </dl>
          <div className="flex items-center gap-5 border-white/20 lg:border-l lg:pl-8">
            <div className="min-w-0">
              <p className="text-2xl font-extrabold leading-tight tracking-tight">Building Africa’s <span className="text-emerald-300">Innovation Economy</span></p>
              <p className="mt-2 text-sm leading-relaxed text-white/75">Together, we’re creating opportunities, empowering founders, and shaping the future.</p>
            </div>
            <Link href="/ecosystem" aria-label="Explore the ecosystem" className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-primary-secondary text-[#06402f] no-underline shadow-[0_0_0_6px_rgb(52_211_153/0.18)] transition hover:scale-105"><ArrowRight className="h-5 w-5" aria-hidden="true" /></Link>
          </div>
        </div>
      </div>
    </section>
  );
}

/** "Insights. Ideas. Inspiration." — the latest community discussions as content cards (colour tile instead of a photo). */
export function Insights({ threads }: { threads: CommunityThread[] }) {
  if (!threads.length) return null;
  return (
    <section className="container-wide pt-16" aria-labelledby="insights-heading">
      <HomeSectionHead id="insights-heading" eyebrow="From the community" title="Insights. Ideas. Inspiration." subtitle="Stay close to the questions, advice and stories founders are sharing on Buna." href="/community" linkLabel="View all discussions" />
      <ul className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
        {threads.slice(0, 3).map((t) => (
          <li key={t.id} className="group relative flex gap-4 rounded-3xl border border-line bg-surface p-3 shadow-[0_14px_36px_-28px_rgb(15_23_42/0.4)] transition hover:-translate-y-0.5 hover:border-primary/30">
            <div aria-hidden="true" className="profile-wash relative flex w-32 shrink-0 items-center justify-center overflow-hidden rounded-2xl sm:w-40" style={{ "--h": 130 + (profileHue(t.category, t.title) % 70) } as React.CSSProperties}>
              <Quote className="h-10 w-10 fill-current text-ink/15" />
              <MessageSquare className="absolute bottom-3 right-3 h-5 w-5 text-ink/30" />
            </div>
            <div className="flex min-w-0 flex-1 flex-col py-2 pr-2">
              <span className="w-fit rounded-full bg-primary px-2.5 py-0.5 text-[11px] font-bold text-white">{communityCategoryLabel(t.category)}</span>
              <h3 className="mt-2 line-clamp-2 font-bold leading-snug"><Link href={`/community/${t.id}`} className="text-ink no-underline after:absolute after:inset-0 hover:text-primary">{t.title}</Link></h3>
              <p className="mt-1 line-clamp-2 text-sm text-muted">{t.body}</p>
              <div className="mt-auto flex items-center justify-between gap-2 pt-3 text-xs text-muted">
                <span>{formatDate(t.created_at)} · {t.reply_count} {t.reply_count === 1 ? "reply" : "replies"}</span>
                <span aria-hidden="true" className="flex h-8 w-8 items-center justify-center rounded-full bg-primary-pale text-primary transition group-hover:bg-primary group-hover:text-white"><ArrowRight className="h-4 w-4" /></span>
              </div>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Closing call to action with a line-art skyline. */
export function CtaBanner({ signedIn }: { signedIn: boolean }) {
  return (
    <section className="container-wide py-16" aria-labelledby="cta-heading">
      <div className="relative overflow-hidden rounded-[1.75rem] bg-gradient-to-r from-[#06402f] via-[#08573f] to-[#087f5b] px-6 py-9 text-white shadow-[0_30px_60px_-34px_rgb(6_64_47/0.9)] sm:px-10">
        <svg aria-hidden="true" viewBox="0 0 600 140" preserveAspectRatio="xMaxYMax meet" className="absolute bottom-0 right-0 h-full w-[60%] text-white/15">
          <path d="M-20 130 C 160 40, 380 10, 640 -10" fill="none" stroke="currentColor" strokeWidth="1.5" />
          <path fill="currentColor" d="M300 140v-34h14v-20h10v20h12v-46h8v-12h6v12h8v46h10V70h18v70h8V92h12v-30h4v-14h4v14h4v30h12v78h6V80h20v60h10V100h14v-22h10v22h10v40h8V60l12-14 12 14v80h10V96h16v44h12V84h18v56z" />
        </svg>
        <div className="relative flex flex-col gap-6 sm:flex-row sm:items-center">
          <HandHeart className="h-16 w-16 shrink-0 text-emerald-300" strokeWidth={1.5} aria-hidden="true" />
          <div className="min-w-0 flex-1">
            <h2 id="cta-heading" className="text-[clamp(1.5rem,2.6vw,2.1rem)] font-extrabold leading-tight tracking-tight text-white">Ready to build something great?</h2>
            <p className="mt-1.5 text-white/80">Join Buna today and be part of Africa’s next chapter.</p>
          </div>
          <Link href={signedIn ? "/dashboard/startup/new" : "/signup"} className="inline-flex h-12 shrink-0 items-center gap-2 self-start rounded-full bg-[#ffffff] px-6 text-sm font-bold text-[#06402f] no-underline shadow-lg transition hover:bg-[#ecfdf5] hover:text-[#06402f] sm:self-auto">
            {signedIn ? "Submit your startup" : <>Get started — it’s free</>}<ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </section>
  );
}
