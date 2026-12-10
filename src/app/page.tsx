import Link from "next/link";
import { SkyLayer } from "@/components/illustrations/animated";
import { HomeHero } from "@/components/home/home-hero";
import { getPlatformStats } from "@/lib/stats";
import { ArrowRight, ArrowUpRight, BriefcaseBusiness, MessageSquare, Users } from "lucide-react";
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
  const stats = await getPlatformStats();
  return (
    <>
      {notice === "account_deleted" ? <div className="container-page pt-5"><Alert tone="success">Your account has been deleted. Thanks for being part of Buna.</Alert></div> : null}

      <HomeHero stats={stats} recent={recent} />

      <nav className="container-page flex items-center gap-2 overflow-x-auto py-5" aria-label="Browse by sector">
        <span className="shrink-0 pr-2 text-sm font-bold">Browse by sector</span>
        {populated.map((category) => <Link key={category.slug} href={"/startups?category=" + category.slug} className="shrink-0 rounded-full border border-line px-3.5 py-2 text-sm font-medium text-ink no-underline hover:border-primary hover:bg-primary-pale">{category.name} <span className="text-muted">{category.startup_count}</span></Link>)}
        {populated.length ? null : <Link href="/startups" className="shrink-0 rounded-full border border-line px-3.5 py-2 text-sm font-medium text-ink no-underline hover:bg-primary-pale">All startups</Link>}
      </nav>

      <div className="container-page grid gap-10 py-8 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <section className="min-w-0" aria-labelledby="trending-heading">
          <div className="mb-4 flex items-baseline justify-between gap-3 border-b-2 border-ink pb-2">
            <h2 id="trending-heading" className="text-xl font-bold">Trending launches</h2>
            <Link href="/launches" className="text-sm font-semibold text-primary-deep">View all</Link>
          </div>
          {trending.length ? <LaunchList launches={trending} signedIn={Boolean(user)} /> : (
            <div className="py-10 text-center"><p className="font-bold">The next launch could be yours.</p><p className="mx-auto mt-1 max-w-sm text-sm text-muted">There are no live launches yet.</p><Link href={user ? "/launches/submit" : "/signup"} className="mt-3 inline-block text-sm font-bold text-primary-deep">Submit a launch</Link></div>
          )}
        </section>

        <aside className="space-y-8" aria-label="New and upcoming">
          <section>
            <h2 className="border-b-2 border-ink pb-2 font-bold">Just added</h2>
            {newest.length ? <ul className="divide-y divide-line">{newest.map((startup) => (
              <li key={startup.id} className="flex items-center gap-3 py-3"><StartupLogo name={startup.name} src={startup.logo_url} size={40} /><div className="min-w-0"><Link href={"/startups/" + startup.slug} className="text-sm font-bold text-ink no-underline hover:text-primary">{startup.name}</Link><p className="truncate text-xs text-muted">{startup.tagline || startup.category?.name || "African startup"}</p></div></li>
            ))}</ul> : <p className="py-3 text-sm text-muted">New startup profiles will appear here.</p>}
            <Link href="/startups?sort=newest" className="text-sm font-semibold text-primary-deep">See all startups</Link>
          </section>
          <section>
            <h2 className="border-b-2 border-ink pb-2 font-bold">Coming up</h2>
            {upcoming.length ? <ul className="divide-y divide-line">{upcoming.map((launch) => <li key={launch.id} className="py-3"><Link href={"/launches/" + launch.slug} className="text-sm font-bold text-ink no-underline hover:text-primary">{launch.name}</Link><p className="line-clamp-2 text-xs text-muted">{launch.tagline}</p><p className="mt-1 text-xs font-semibold text-primary-deep">{launch.launch_date ? formatDate(launch.launch_date) : "Coming soon"}</p></li>)}</ul> : <p className="py-3 text-sm text-muted">Scheduled launches will appear here.</p>}
            <Link href="/launches?sort=upcoming" className="text-sm font-semibold text-primary-deep">Launch calendar</Link>
          </section>
        </aside>
      </div>

      {featured.length ? (
      <section className="border-y border-line bg-[#F6FAF7] py-12 sm:py-16" aria-labelledby="featured-heading">
        <div className="container-page">
          <div className="mb-7 flex flex-wrap items-end justify-between gap-4"><div><p className="text-xs font-bold uppercase tracking-[0.16em] text-primary">Worth a closer look</p><h2 id="featured-heading" className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">Startups to know.</h2><p className="mt-2 text-sm text-muted">A selection of companies building across the ecosystem.</p></div><Link href="/startups?sort=featured" className="inline-flex items-center gap-2 text-sm font-bold text-primary hover:underline">Explore the directory <ArrowRight className="h-4 w-4" /></Link></div>
          <StartupGrid startups={featured.slice(0, 4)} />
        </div>
      </section>
      ) : null}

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
          <SkyLayer tone="onDark" className="z-0" />
          <div className="relative flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
            <div className="max-w-2xl"><p className="text-xs font-bold uppercase tracking-[0.16em] text-emerald-200">The ecosystem grows together</p><h2 className="mt-3 text-2xl font-bold leading-tight tracking-tight text-white sm:text-3xl">What is being built in Africa deserves to be seen.</h2><p className="mt-3 text-sm leading-relaxed text-white/70">Bring your company, your questions or your curiosity. There is a place for you on Buna.</p></div>
            <div className="flex shrink-0 flex-wrap gap-3"><Link href={user ? "/dashboard/startup/new" : "/signup?next=%2Fdashboard%2Fstartup%2Fnew"} className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-white px-5 text-sm font-bold text-primary-deep no-underline transition hover:bg-emerald-50">Submit your startup <ArrowUpRight className="h-4 w-4" /></Link><Link href="/startups" className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-white/25 px-5 text-sm font-bold text-white no-underline transition hover:bg-white/10">Explore Buna <ArrowRight className="h-4 w-4" /></Link></div>
          </div>
        </div>
      </section>
    </>
  );
}
