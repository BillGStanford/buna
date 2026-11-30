import Link from "next/link";
import {
  ArrowRight, ArrowUpRight, BriefcaseBusiness, CalendarClock, Compass, Flame,
  Globe2, MessageSquare, Rocket, Search, Sparkles, Users,
} from "lucide-react";
import { buttonStyles } from "@/components/ui/button";
import { StartupGrid } from "@/components/startups/startup-card";
import { StartupLogo } from "@/components/startups/startup-logo";
import { getUser } from "@/lib/auth/session";
import { createLogger } from "@/lib/logger";
import { getHomeData } from "@/lib/startups/queries";
import { LaunchList } from "@/components/launches/launch-card";
import { OpportunityList } from "@/components/opportunities/opportunity-card";
import { getTrendingForHome, getUpcomingForHome, getPopularStartups, type LaunchCardData } from "@/lib/launches/queries";
import { listCommunityThreads, type CommunityThread } from "@/lib/community/queries";
import { communityCategoryLabel } from "@/lib/community/constants";
import { formatDate } from "@/lib/format";
import { getOpenForHome, type OpportunityCardData } from "@/lib/opportunities/queries";
import { Alert } from "@/components/ui/alert";

const log = createLogger("home");

export default async function HomePage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const { notice } = await searchParams;
  const user = await getUser();
  let data: Awaited<ReturnType<typeof getHomeData>> = { featured: [], recent: [], categories: [] };
  try { data = await getHomeData(); } catch (err) { log.error("home data failed", err); }

  let trending: LaunchCardData[] = [];
  let upcoming: LaunchCardData[] = [];
  let popular: Awaited<ReturnType<typeof getPopularStartups>> = [];
  let opportunities: OpportunityCardData[] = [];
  let discussions: CommunityThread[] = [];
  try { trending = await getTrendingForHome(user?.id ?? null, 5); } catch (err) { log.error("trending launches failed", err); }
  try { upcoming = await getUpcomingForHome(user?.id ?? null, 4); } catch (err) { log.error("upcoming launches failed", err); }
  try { popular = await getPopularStartups(4); } catch (err) { log.error("popular startups failed", err); }
  try { opportunities = await getOpenForHome(3); } catch (err) { log.error("opportunities preview failed", err); }
  try { discussions = (await listCommunityThreads()).slice(0, 3); } catch (err) { log.error("community preview failed", err); }

  const { featured, recent, categories } = data;
  const populated = categories.filter((category) => category.startup_count > 0).slice(0, 10);
  const newest = recent.slice(0, 5);
  const spotlight = trending[0] ?? null;

  return (
    <>
      {notice === "account_deleted" ? <div className="container-page pt-5"><Alert tone="success">Your account has been deleted. Thanks for being part of Buna.</Alert></div> : null}

      <section className="relative isolate overflow-hidden bg-primary-deep text-white">
        <div aria-hidden="true" className="pointer-events-none absolute -right-32 -top-40 h-[34rem] w-[34rem] rounded-full bg-primary-secondary/30 blur-3xl" />
        <div aria-hidden="true" className="pointer-events-none absolute -bottom-64 left-[28%] h-[34rem] w-[34rem] rounded-full bg-primary/60 blur-3xl" />
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 opacity-[0.10]" style={{ backgroundImage: "linear-gradient(rgba(255,255,255,.22) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.22) 1px, transparent 1px)", backgroundSize: "64px 64px" }} />
        <div className="container-page relative py-16 sm:py-20 lg:py-24">
          <div className="grid items-center gap-12 lg:grid-cols-[minmax(0,1.12fr)_minmax(21rem,.88fr)] lg:gap-16">
            <div className="max-w-3xl">
              <div className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-semibold tracking-wide text-white/90 backdrop-blur">
                <Globe2 className="h-3.5 w-3.5" aria-hidden="true" />
                ETHIOPIA ROOTED. AFRICA CONNECTED.
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-300" />
              </div>
              <h1 className="mt-7 max-w-4xl text-[2.8rem] font-bold leading-[1.02] tracking-[-0.055em] text-white sm:text-6xl lg:text-[4.65rem]">
                The next chapter of African innovation starts <span className="text-emerald-200">here.</span>
              </h1>
              <p className="mt-6 max-w-2xl text-base leading-relaxed text-white/75 sm:text-lg">
                Discover the startups shaping the continent. Meet the people building them. Find the ideas, collaborators and opportunities moving the ecosystem forward.
              </p>
              <form action="/startups" method="get" role="search" aria-label="Search Buna" className="mt-8 flex max-w-2xl flex-col gap-2 rounded-2xl border border-white/15 bg-white/10 p-2 shadow-2xl shadow-black/10 backdrop-blur sm:flex-row">
                <label htmlFor="home-q" className="sr-only">Search startups, founders and products</label>
                <div className="relative min-w-0 flex-1">
                  <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-white/55" aria-hidden="true" />
                  <input id="home-q" name="q" type="search" maxLength={80} placeholder="Search startups, products, founders..." className="h-12 w-full rounded-xl border-0 bg-transparent pl-12 pr-4 text-sm text-white outline-none placeholder:text-white/55 focus:ring-2 focus:ring-emerald-200/60" />
                </div>
                <button type="submit" className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-white px-6 text-sm font-bold text-primary-deep transition hover:bg-emerald-50">Explore Buna <ArrowRight className="h-4 w-4" /></button>
              </form>
              <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-3">
                <Link href="/startups" className="text-sm font-semibold text-white/85 underline decoration-white/30 underline-offset-4 hover:text-white">Explore startups</Link>
                <Link href="/founders" className="text-sm font-semibold text-white/85 underline decoration-white/30 underline-offset-4 hover:text-white">Meet founders</Link>
                <Link href="/launches" className="text-sm font-semibold text-white/85 underline decoration-white/30 underline-offset-4 hover:text-white">Discover launches</Link>
                <span className="hidden h-4 w-px bg-white/25 sm:block" />
                <Link href={user ? "/dashboard/startup/new" : "/signup?next=%2Fdashboard%2Fstartup%2Fnew"} className="inline-flex items-center gap-1.5 text-sm font-bold text-emerald-200 hover:text-white">Submit your startup <ArrowUpRight className="h-4 w-4" /></Link>
              </div>
              <p className="mt-7 text-xs text-white/55">Browse freely. Join when you’re ready to publish, vote, follow or take part.</p>
            </div>

            <div className="relative mx-auto w-full max-w-md lg:ml-auto">
              <div aria-hidden="true" className="absolute -inset-5 rotate-[-5deg] rounded-[2rem] border border-white/10 bg-white/[0.04]" />
              <div className="relative overflow-hidden rounded-[1.65rem] border border-white/15 bg-[#F7FBF8] p-5 text-ink shadow-2xl shadow-black/20 sm:p-6">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.14em] text-primary-deep"><span className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary-pale"><Flame className="h-4 w-4" /></span> On Buna right now</div>
                  <span className="rounded-full bg-primary-pale px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-primary-deep">Live discovery</span>
                </div>
                {spotlight ? (
                  <>
                    <div className="mt-7 flex items-start gap-4">
                      <StartupLogo name={spotlight.name} src={spotlight.logo_url ?? spotlight.startup?.logo_url} size={64} />
                      <div className="min-w-0 flex-1 pt-1">
                        <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-primary">Trending launch · #1</p>
                        <h2 className="mt-1 text-xl font-bold leading-tight tracking-tight">{spotlight.name}</h2>
                        {spotlight.category ? <p className="mt-1 text-xs text-muted">{spotlight.category.name}</p> : null}
                      </div>
                    </div>
                    <p className="mt-5 line-clamp-3 text-sm leading-relaxed text-muted">{spotlight.tagline}</p>
                    <div className="mt-6 flex items-center justify-between border-t border-line pt-4">
                      <div><p className="text-2xl font-bold tabular-nums text-primary-deep">{spotlight.vote_count}</p><p className="text-[11px] text-muted">community votes</p></div>
                      <Link href={"/launches/" + spotlight.slug} className={buttonStyles("primary", "md")}>See the launch <ArrowUpRight className="h-4 w-4" /></Link>
                    </div>
                  </>
                ) : (
                  <div className="py-9">
                    <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary-pale text-primary"><Rocket className="h-7 w-7" /></div>
                    <h2 className="mt-5 text-2xl font-bold leading-tight">Your next discovery starts here.</h2>
                    <p className="mt-2 text-sm leading-relaxed text-muted">New products and founder stories will take the spotlight as they launch on Buna.</p>
                    <Link href="/startups" className="mt-5 inline-flex items-center gap-2 text-sm font-bold text-primary">Explore the directory <ArrowRight className="h-4 w-4" /></Link>
                  </div>
                )}
                <div className="mt-5 grid grid-cols-2 gap-2">
                  <div className="rounded-xl bg-white p-3"><p className="text-[10px] font-semibold uppercase tracking-wide text-muted">Explore</p><p className="mt-1 text-sm font-bold">Startups & founders</p></div>
                  <div className="rounded-xl bg-white p-3"><p className="text-[10px] font-semibold uppercase tracking-wide text-muted">Participate</p><p className="mt-1 text-sm font-bold">Vote & connect</p></div>
                </div>
              </div>
              <div className="relative mt-4 flex items-center justify-center gap-2 text-xs text-white/55"><span className="h-px flex-1 bg-white/20" /><span>Built for the people building Africa</span><span className="h-px flex-1 bg-white/20" /></div>
            </div>
          </div>
        </div>
      </section>

      <section className="border-b border-line bg-surface" aria-label="Latest activity">
        <div className="container-page flex min-h-14 items-center gap-4 overflow-hidden py-3">
          <span className="shrink-0 text-[10px] font-bold uppercase tracking-[0.16em] text-primary">Discovering</span>
          <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-5 gap-y-2">
            {(trending.length ? trending.slice(0, 4).map((launch) => ({ id: launch.id, name: launch.name, href: "/launches/" + launch.slug, meta: launch.vote_count + " votes" })) : newest.slice(0, 4).map((startup) => ({ id: startup.id, name: startup.name, href: "/startups/" + startup.slug, meta: "New startup" }))).map((item) => (
              <Link key={item.id} href={item.href} className="inline-flex items-center gap-2 text-xs font-semibold text-ink no-underline hover:text-primary"><span className="h-1.5 w-1.5 rounded-full bg-primary" />{item.name}<span className="font-normal text-muted">{item.meta}</span></Link>
            ))}
            {!trending.length && !newest.length ? <span className="text-xs text-muted">New discoveries will appear here as the ecosystem grows.</span> : null}
          </div>
          <Link href="/launches" className="hidden shrink-0 items-center gap-1 text-xs font-bold text-primary hover:underline sm:inline-flex">All launches <ArrowRight className="h-3.5 w-3.5" /></Link>
        </div>
      </section>

      <section className="container-page py-10 sm:py-14" aria-label="Explore the ecosystem">
        <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
          <div><p className="text-xs font-bold uppercase tracking-[0.16em] text-primary">The ecosystem, in motion</p><h2 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">Find your next discovery.</h2><p className="mt-2 max-w-xl text-sm leading-relaxed text-muted">A live window into the products, companies and people shaping what comes next.</p></div>
          <Link href="/startups" className="inline-flex items-center gap-2 text-sm font-bold text-primary hover:underline">Explore the full ecosystem <ArrowRight className="h-4 w-4" /></Link>
        </div>

        <div className="grid items-start gap-5 lg:grid-cols-[minmax(13rem,.78fr)_minmax(0,1.65fr)_minmax(14rem,.82fr)]">
          <aside className="space-y-5">
            <section className="rounded-2xl border border-line bg-surface p-5 shadow-sm">
              <div className="flex items-center justify-between"><h3 className="text-sm font-bold">Browse by sector</h3><Compass className="h-4 w-4 text-primary" /></div>
              <nav className="mt-4 space-y-1" aria-label="Startup categories">
                {populated.length ? populated.map((category) => (
                  <Link key={category.slug} href={"/startups?category=" + category.slug} className="flex items-center justify-between gap-2 rounded-lg px-2.5 py-2.5 text-sm text-ink no-underline transition hover:bg-primary-pale hover:text-primary"><span className="truncate">{category.name}</span><span className="text-xs tabular-nums text-muted">{category.startup_count}</span></Link>
                )) : <p className="rounded-lg bg-primary-pale p-3 text-sm text-muted">Categories will appear as more startups are listed.</p>}
              </nav>
              <Link href="/startups" className="mt-4 inline-flex items-center gap-1 text-sm font-bold text-primary hover:underline">All categories <ArrowRight className="h-4 w-4" /></Link>
            </section>
            <section className="overflow-hidden rounded-2xl bg-primary-pale p-5">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-primary"><Rocket className="h-5 w-5" /></div>
              <p className="mt-4 text-[10px] font-bold uppercase tracking-[0.16em] text-primary-deep">For founders</p>
              <h3 className="mt-1 text-lg font-bold leading-snug">Make your work discoverable.</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted">Give your startup a public home and reach the people looking for what Africa is building.</p>
              <Link href={user ? "/dashboard/startup/new" : "/signup?next=%2Fdashboard%2Fstartup%2Fnew"} className="mt-4 inline-flex items-center gap-1 text-sm font-bold text-primary-deep hover:underline">Submit your startup <ArrowUpRight className="h-4 w-4" /></Link>
            </section>
          </aside>

          <div className="min-w-0">
            <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
              <div><div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.14em] text-primary"><Flame className="h-4 w-4" /> What's moving</div><h3 className="mt-1 text-xl font-bold">Trending launches</h3><p className="mt-1 text-sm text-muted">New products earning attention from the community.</p></div>
              <Link href="/launches" className="text-sm font-bold text-primary hover:underline">View all <ArrowRight className="inline h-4 w-4" /></Link>
            </div>
            {trending.length ? <LaunchList launches={trending} signedIn={Boolean(user)} /> : (
              <div className="rounded-2xl border border-dashed border-line bg-surface p-7 text-center"><div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-primary-pale text-primary"><Rocket className="h-6 w-6" /></div><h4 className="mt-4 font-bold">The next launch could be yours.</h4><p className="mx-auto mt-1 max-w-sm text-sm text-muted">There are no live launches yet. Be among the first to introduce a product to the Buna community.</p><Link href={user ? "/launches/submit" : "/signup"} className="mt-4 inline-flex items-center gap-2 text-sm font-bold text-primary">Submit a launch <ArrowRight className="h-4 w-4" /></Link></div>
            )}
          </div>

          <aside className="space-y-5">
            <section className="rounded-2xl border border-line bg-surface p-5 shadow-sm">
              <div className="flex items-center justify-between"><h3 className="text-sm font-bold">Just added</h3><Sparkles className="h-4 w-4 text-primary" /></div>
              {newest.length ? <ul className="mt-3 divide-y divide-line">{newest.map((startup) => (
                <li key={startup.id} className="flex items-center gap-3 py-3 first:pt-0 last:pb-0"><StartupLogo name={startup.name} src={startup.logo_url} size={40} /><div className="min-w-0"><Link href={"/startups/" + startup.slug} className="text-sm font-bold text-ink no-underline hover:text-primary">{startup.name}</Link><p className="mt-0.5 truncate text-xs text-muted">{startup.tagline || startup.category?.name || "African startup"}</p></div></li>
              ))}</ul> : <p className="mt-3 text-sm text-muted">New startup profiles will appear here as founders publish them.</p>}
              <Link href="/startups?sort=newest" className="mt-4 inline-flex items-center gap-1 text-sm font-bold text-primary hover:underline">See all startups <ArrowRight className="h-4 w-4" /></Link>
            </section>
            <section className="rounded-2xl border border-line bg-surface p-5 shadow-sm">
              <div className="flex items-center justify-between"><h3 className="text-sm font-bold">Coming up</h3><CalendarClock className="h-4 w-4 text-primary" /></div>
              {upcoming.length ? <ul className="mt-3 space-y-3">{upcoming.map((launch) => <li key={launch.id} className="border-b border-line pb-3 last:border-0 last:pb-0"><Link href={"/launches/" + launch.slug} className="text-sm font-bold text-ink no-underline hover:text-primary">{launch.name}</Link><p className="mt-1 line-clamp-2 text-xs text-muted">{launch.tagline}</p><p className="mt-2 text-xs font-semibold text-primary">{launch.launch_date ? formatDate(launch.launch_date) : "Coming soon"}</p></li>)}</ul> : <p className="mt-3 text-sm text-muted">Scheduled launches will appear here before they go live.</p>}
              <Link href="/launches?sort=upcoming" className="mt-4 inline-flex items-center gap-1 text-sm font-bold text-primary hover:underline">Launch calendar <ArrowRight className="h-4 w-4" /></Link>
            </section>
          </aside>
        </div>
      </section>

      <section className="border-y border-line bg-[#F6FAF7] py-12 sm:py-16" aria-labelledby="featured-heading">
        <div className="container-page">
          <div className="mb-7 flex flex-wrap items-end justify-between gap-4"><div><p className="text-xs font-bold uppercase tracking-[0.16em] text-primary">Worth a closer look</p><h2 id="featured-heading" className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">Startups to know.</h2><p className="mt-2 text-sm text-muted">A selection of companies building across the ecosystem.</p></div><Link href="/startups?sort=featured" className="inline-flex items-center gap-2 text-sm font-bold text-primary hover:underline">Explore the directory <ArrowRight className="h-4 w-4" /></Link></div>
          {featured.length ? <StartupGrid startups={featured.slice(0, 4)} /> : <div className="rounded-2xl border border-dashed border-line bg-white p-7"><p className="text-sm text-muted">Featured companies will appear here as Buna highlights standout startups. Explore the full directory in the meantime.</p><Link href="/startups" className="mt-3 inline-flex items-center gap-1 text-sm font-bold text-primary">Browse startups <ArrowRight className="h-4 w-4" /></Link></div>}
        </div>
      </section>

      {popular.length ? (
        <section className="container-page pt-12" aria-labelledby="popular-heading">
          <div className="mb-6 flex flex-wrap items-end justify-between gap-4"><div><p className="text-xs font-bold uppercase tracking-[0.16em] text-primary">Community momentum</p><h2 id="popular-heading" className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">Getting noticed.</h2><p className="mt-2 text-sm text-muted">Startups earning attention through their launches and community support.</p></div><Link href="/startups" className="inline-flex items-center gap-2 text-sm font-bold text-primary hover:underline">Browse all startups <ArrowRight className="h-4 w-4" /></Link></div>
          <StartupGrid startups={popular} />
        </section>
      ) : null}

      <section className="container-page py-12 sm:py-16" aria-label="More ways to take part">
        <div className="mb-7"><p className="text-xs font-bold uppercase tracking-[0.16em] text-primary">Beyond discovery</p><h2 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">Find your place in the ecosystem.</h2><p className="mt-2 max-w-xl text-sm leading-relaxed text-muted">Buna is more than a directory. It is a place to build relationships, exchange knowledge and find your next move.</p></div>
        <div className="grid gap-4 md:grid-cols-3">
          <Link href="/founders" className="group rounded-2xl border border-line bg-surface p-6 no-underline transition hover:-translate-y-1 hover:border-primary/40 hover:shadow-lg"><div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary-pale text-primary"><Users className="h-5 w-5" /></div><h3 className="mt-5 text-lg font-bold text-ink">Meet the builders</h3><p className="mt-2 text-sm leading-relaxed text-muted">Find founders, learn about their work and discover people to build alongside.</p><span className="mt-5 inline-flex items-center gap-2 text-sm font-bold text-primary">Explore founders <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" /></span></Link>
          <Link href="/community" className="group rounded-2xl border border-line bg-surface p-6 no-underline transition hover:-translate-y-1 hover:border-primary/40 hover:shadow-lg"><div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary-pale text-primary"><MessageSquare className="h-5 w-5" /></div><h3 className="mt-5 text-lg font-bold text-ink">Join real conversations</h3><p className="mt-2 text-sm leading-relaxed text-muted">Ask questions, exchange practical advice and learn from people building across Africa.</p><span className="mt-5 inline-flex items-center gap-2 text-sm font-bold text-primary">Visit the community <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" /></span></Link>
          <Link href="/opportunities" className="group rounded-2xl border border-line bg-surface p-6 no-underline transition hover:-translate-y-1 hover:border-primary/40 hover:shadow-lg"><div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary-pale text-primary"><BriefcaseBusiness className="h-5 w-5" /></div><h3 className="mt-5 text-lg font-bold text-ink">Find opportunities</h3><p className="mt-2 text-sm leading-relaxed text-muted">Explore roles, grants, funding and collaboration opportunities in one place.</p><span className="mt-5 inline-flex items-center gap-2 text-sm font-bold text-primary">Browse opportunities <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" /></span></Link>
        </div>
      </section>

      {discussions.length ? (
        <section className="container-page pb-12" aria-labelledby="community-preview-heading">
          <div className="mb-6 flex flex-wrap items-end justify-between gap-4"><div><p className="text-xs font-bold uppercase tracking-[0.16em] text-primary">Community pulse</p><h2 id="community-preview-heading" className="mt-2 text-2xl font-bold tracking-tight">Conversations worth joining.</h2></div><Link href="/community" className="inline-flex items-center gap-2 text-sm font-bold text-primary hover:underline">All discussions <ArrowRight className="h-4 w-4" /></Link></div>
          <ul className="grid gap-4 md:grid-cols-3">{discussions.map((thread) => <li key={thread.id} className="rounded-2xl border border-line bg-surface p-5"><div className="flex items-center justify-between gap-2 text-xs text-muted"><span className="rounded-full bg-primary-pale px-2.5 py-1 font-semibold text-primary-deep">{communityCategoryLabel(thread.category)}</span><span>{thread.reply_count} replies</span></div><h3 className="mt-4 font-bold leading-snug"><Link href={"/community/" + thread.id} className="text-ink no-underline hover:text-primary">{thread.title}</Link></h3><p className="mt-2 line-clamp-2 text-sm leading-relaxed text-muted">{thread.body}</p><p className="mt-4 border-t border-line pt-3 text-xs text-muted">Started by {thread.author?.display_name || "Buna member"}</p></li>)}</ul>
        </section>
      ) : null}

      {opportunities.length ? (
        <section className="container-page pb-16" aria-labelledby="opps-heading">
          <div className="mb-6 flex flex-wrap items-end justify-between gap-4"><div><p className="text-xs font-bold uppercase tracking-[0.16em] text-primary">Make your next move</p><h2 id="opps-heading" className="mt-2 text-2xl font-bold tracking-tight">Open opportunities.</h2></div><Link href="/opportunities" className="inline-flex items-center gap-2 text-sm font-bold text-primary hover:underline">All opportunities <ArrowRight className="h-4 w-4" /></Link></div>
          <OpportunityList items={opportunities} signedIn={Boolean(user)} returnTo="/" />
        </section>
      ) : null}

      <section className="container-page pb-16" aria-label="For the people building Africa">
        <div className="relative overflow-hidden rounded-[1.75rem] bg-primary-deep px-6 py-10 text-white sm:px-10 sm:py-12">
          <div aria-hidden="true" className="absolute -right-20 -top-28 h-72 w-72 rounded-full bg-primary-secondary/40 blur-3xl" />
          <div className="relative flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
            <div className="max-w-2xl"><p className="text-xs font-bold uppercase tracking-[0.16em] text-emerald-200">The ecosystem grows together</p><h2 className="mt-3 text-2xl font-bold leading-tight tracking-tight text-white sm:text-3xl">What is being built in Africa deserves to be seen.</h2><p className="mt-3 text-sm leading-relaxed text-white/70">Bring your company, your questions or your curiosity. There is a place for you on Buna.</p></div>
            <div className="flex shrink-0 flex-wrap gap-3"><Link href={user ? "/dashboard/startup/new" : "/signup?next=%2Fdashboard%2Fstartup%2Fnew"} className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-white px-5 text-sm font-bold text-primary-deep no-underline transition hover:bg-emerald-50">Submit your startup <ArrowUpRight className="h-4 w-4" /></Link><Link href="/startups" className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-white/25 px-5 text-sm font-bold text-white no-underline transition hover:bg-white/10">Explore Buna <ArrowRight className="h-4 w-4" /></Link></div>
          </div>
        </div>
      </section>
    </>
  );
}
