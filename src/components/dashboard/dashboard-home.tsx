import Link from "next/link";
import { ArrowRight, ArrowUp, Bell, Building2, ChartNoAxesCombined, Clock, Compass, Eye, Gift, Megaphone, MessageCircle, Package, Plus, Rocket, Shield, Star, TrendingUp, Triangle, UserPlus, Users, type LucideIcon } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Avatar } from "@/components/ui/avatar";
import { Empty, ToolList } from "@/components/dashboard/workspace-ui";
import { ActivityChart } from "@/components/dashboard/activity-chart";
import { StartupWorkspaceSwitcher } from "@/components/dashboard/startup-workspace-switcher";
import { SceneArt } from "@/components/illustrations/scene-art";
import { SkyLayer } from "@/components/illustrations/animated";
import { StartupLogo } from "@/components/startups/startup-logo";
import { timeAgo } from "@/components/launches/launch-grid-card";
import { LAUNCH_STATUS_LABELS } from "@/lib/launches/constants";
import { STATUS_LABELS } from "@/lib/startups/constants";
import { compactStat } from "@/lib/stats";
import type { MyLaunch } from "@/lib/launches/queries";
import type { MyStartup } from "@/lib/startups/queries";
import type { CommunityPeek, DashboardOverview } from "@/lib/dashboard/overview";
import type { NotificationItem } from "@/lib/notifications/queries";

export type DashboardHomeProps = {
  notice?: string; firstName: string; startups: MyStartup[]; launches: MyLaunch[]; manageableStartups: MyStartup[]; primary: MyStartup | null;
  nextAction: { title: string; body: string; href: string; cta: string }; saved: number; overview: DashboardOverview; notifications: NotificationItem[]; community: CommunityPeek;
};

/** Dashboard home from the mockup. Pure presentation; the page loads every number. */
export function DashboardHome({ notice, firstName, startups, launches, manageableStartups, primary, nextAction, saved, overview, notifications, community }: DashboardHomeProps) {
  const manage = primary ? `/dashboard/startup/${primary.id}` : "/dashboard/startup/new";
  const stats: { icon: LucideIcon; tone: string; value: number; label: string; delta: number; href: string }[] = [
    { icon: Rocket, tone: "text-primary", value: launches.length, label: "My Launches", delta: overview.launchesThisMonth, href: "/dashboard/launches" },
    { icon: Star, tone: "text-amber-400 fill-amber-400", value: overview.votes, label: "Total Votes", delta: overview.votesThisMonth, href: "/dashboard/launches" },
    { icon: Eye, tone: "text-primary", value: overview.views, label: "Total Views", delta: overview.viewsThisMonth, href: primary ? `${manage}/analytics` : "/dashboard/startup" },
  ];
  return (
    <div className="space-y-5">
      {notice === "password_updated" ? <div role="status" className="rounded-2xl border border-success/30 bg-success/5 p-3 text-sm">Your password was updated.</div> : null}

      <div className="grid gap-5 2xl:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <section className="banner-wash relative isolate flex min-h-[11rem] items-center overflow-hidden rounded-3xl border border-primary/10 px-7 py-8 sm:px-9">
          <div aria-hidden="true" className="absolute inset-y-0 right-0 -z-10 w-[55%] max-w-md"><SceneArt name="africa-city" className="banner-art-mask h-full w-full" imgClassName="h-full w-full object-cover object-[50%_35%]" /></div>
          <SkyLayer className="-z-[5]" />
          <div className="max-w-[70%]">
            <h1 className="text-[clamp(1.9rem,3vw,2.75rem)] font-extrabold leading-tight tracking-tight text-ink">Welcome back{firstName ? `, ${firstName}` : ""}!</h1>
            <p className="mt-2 text-lg text-muted">Continue building, discovering, and growing with Buna.</p>
          </div>
        </section>
        <ul className="grid grid-cols-3 gap-2.5 sm:gap-4">
          {stats.map(({ icon: Icon, tone, value, label, delta, href }) => (
            <li key={label}><Link href={href} className="dash-card flex h-full flex-col p-3.5 no-underline sm:p-5 transition hover:-translate-y-0.5 hover:border-primary/40">
              <Icon className={`h-6 w-6 sm:h-8 sm:w-8 ${tone}`} aria-hidden="true" />
              <span className="mt-3 text-[1.6rem] font-extrabold leading-none sm:text-[2.1rem] tracking-tight text-ink tabular-nums">{compactStat(value).replace("+", "")}</span>
              <span className="mt-1.5 text-sm text-muted sm:text-[15px]">{label}</span>
              <span className={`mt-auto inline-flex items-center gap-1 whitespace-nowrap pt-3 text-xs font-medium sm:text-[13px] ${delta > 0 ? "text-primary" : "text-muted"}`}>{delta > 0 ? <ArrowUp className="h-4 w-4" aria-hidden="true" /> : null}{delta > 0 ? `+${compactStat(delta).replace("+", "")}` : "No change"}<span className="hidden sm:inline">&nbsp;this month</span></span>
            </Link></li>
          ))}
        </ul>
      </div>

      <div className="grid gap-5 2xl:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <div className="min-w-0 space-y-5">
          <section className="dash-card p-6" aria-labelledby="act-h">
            <h2 id="act-h" className="mb-4 flex items-center gap-3 border-b border-line pb-4 text-lg font-bold"><span className="flex h-9 w-9 items-center justify-center rounded-full bg-primary-pale"><TrendingUp className="h-5 w-5 text-primary" aria-hidden="true" /></span>Your Activity</h2>
            <ActivityChart data={overview.daily} />
            {!primary && launches.length === 0 ? <p className="mt-2 text-sm text-muted">Views appear once you publish a company page; votes appear once you launch.</p> : null}
          </section>

          <section className="dash-card p-6" aria-labelledby="yl-h">
            <div className="flex items-center justify-between border-b border-line pb-4">
              <h2 id="yl-h" className="flex items-center gap-3 text-lg font-bold"><Rocket className="h-6 w-6 text-primary" aria-hidden="true" />Your Launches</h2>
              <Link href="/dashboard/launches" className="inline-flex items-center gap-1 text-sm font-semibold text-primary no-underline hover:underline">View all<ArrowRight className="h-4 w-4" aria-hidden="true" /></Link>
            </div>
            {launches.length === 0 ? <div className="pt-4"><Empty title="No launches yet" body="Introduce a product to the Buna community." href="/launches/submit" cta="Submit a launch" /></div> :
              <ul className="divide-y divide-line">{launches.slice(0, 4).map((l) => {
                const status = LAUNCH_STATUS_LABELS[l.status];
                return <li key={l.id} className="flex flex-wrap items-center gap-4 py-5 sm:flex-nowrap">
                  <StartupLogo name={l.name} src={l.logo_url} size={72} className="rounded-2xl" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-3">
                      <Link href={`/dashboard/launches/${l.id}`} className="truncate text-lg font-bold text-ink no-underline hover:underline">{l.name}</Link>
                      {l.is_featured ? <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-primary-mint px-2.5 py-1 text-xs font-semibold text-primary-deep"><Star className="h-3.5 w-3.5 fill-current" aria-hidden="true" />Featured</span>
                        : <Badge tone={status?.tone ?? "neutral"}>{status?.label ?? l.status}</Badge>}
                    </div>
                    <p className="truncate text-[15px] text-muted">{l.tagline}</p>
                    <div className="mt-2 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
                      <ul className="flex flex-wrap gap-1.5" aria-label="Tags">{(l.tags ?? []).slice(0, 3).map((t) => <li key={t} className="rounded-full bg-primary-pale px-2.5 py-1 text-xs font-medium text-primary-deep">{t}</li>)}</ul>
                      <div className="flex items-center gap-4 text-sm text-muted">
                        <span className="inline-flex items-center gap-1.5 text-base font-bold text-ink"><Triangle className="h-3.5 w-3.5 fill-primary text-primary" aria-hidden="true" />{l.vote_count}<span className="sr-only"> votes</span></span>
                        <span className="inline-flex items-center gap-1.5"><MessageCircle className="h-4 w-4" aria-hidden="true" />{l.comment_count}<span className="sr-only"> comments</span></span>
                        <span className="hidden items-center gap-1.5 sm:inline-flex"><Clock className="h-4 w-4" aria-hidden="true" />{timeAgo(l.published_at ?? l.created_at)}</span>
                        <Link href={`/dashboard/launches/${l.id}`} aria-label={`Manage ${l.name}`} className="inline-flex h-9 items-center rounded-full border border-line px-4 text-sm font-semibold text-ink no-underline hover:border-primary hover:bg-primary-pale">Manage</Link>
                      </div>
                    </div>
                  </div>
                </li>;
              })}</ul>}
          </section>

          <section className="dash-card p-6" aria-labelledby="yc-h">
            <div className="flex items-center justify-between border-b border-line pb-4">
              <h2 id="yc-h" className="flex items-center gap-3 text-lg font-bold"><Building2 className="h-6 w-6 text-primary" aria-hidden="true" />Your Startups</h2>
              <Link href="/dashboard/startup" className="inline-flex items-center gap-1 text-sm font-semibold text-primary no-underline hover:underline">Manage all<ArrowRight className="h-4 w-4" aria-hidden="true" /></Link>
            </div>
            {startups.length === 0 ? <div className="pt-4"><Empty title="Your first company starts here" body="It stays private until you publish." href="/dashboard/startup/new" cta="Create company" /></div> :
              <ul className="divide-y divide-line">{startups.map((s) => {
                const status = STATUS_LABELS[s.status] ?? { label: s.status, tone: "neutral" as const };
                return <li key={s.id} className="flex items-center gap-4 py-4">
                  <StartupLogo name={s.name} src={s.logo_url} size={52} className="rounded-2xl" />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2"><h3 className="truncate font-bold">{s.name}</h3><Badge tone={status.tone}>{status.label}</Badge></div>
                    <p className="truncate text-sm text-muted">{s.tagline || "Add a short description to introduce your company."}</p>
                  </div>
                  <Link aria-label={`Manage ${s.name}`} href={`/dashboard/startup/${s.id}`} className="inline-flex h-9 items-center rounded-full border border-line px-4 text-sm font-semibold text-ink no-underline hover:border-primary hover:bg-primary-pale">Manage</Link>
                </li>;
              })}</ul>}
          </section>
        </div>

        <aside aria-label="Activity, community and tools" className="min-w-0 space-y-5">
          <section className="dash-card p-6" aria-labelledby="ra-h">
            <div className="flex items-center justify-between border-b border-line pb-4">
              <h2 id="ra-h" className="flex items-center gap-3 text-lg font-bold"><Bell className="h-6 w-6 text-ink" aria-hidden="true" />Recent Activity</h2>
              <Link href="/dashboard/notifications" className="inline-flex items-center gap-1 text-sm font-semibold text-primary no-underline hover:underline">View all<ArrowRight className="h-4 w-4" aria-hidden="true" /></Link>
            </div>
            {notifications.length === 0 ? <p className="pt-4 text-sm text-muted">Nothing yet. Votes, comments, follows and reviews will show up here.</p> :
              <ul className="space-y-1 pt-3">{notifications.slice(0, 5).map((n) => {
                const Icon = activityIcon(n.type);
                const inner = <><span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-primary-pale text-primary"><Icon className="h-5 w-5" aria-hidden="true" /></span>
                  <span className="min-w-0 flex-1"><span className={`block text-[15px] leading-snug ${n.read_at ? "text-ink" : "font-semibold text-ink"}`}>{n.title}</span>{n.body ? <span className="block truncate text-sm text-muted">{n.body}</span> : null}</span>
                  <span className="shrink-0 text-xs text-muted">{timeAgo(n.created_at)}</span></>;
                return <li key={n.id}>{n.url ? <Link href={n.url} className="flex items-start gap-3 rounded-2xl p-2 no-underline hover:bg-pale">{inner}</Link> : <div className="flex items-start gap-3 p-2">{inner}</div>}</li>;
              })}</ul>}
          </section>

          <section className="dash-card p-6 text-center" aria-labelledby="bc-h">
            <div className="flex items-center justify-between border-b border-line pb-4 text-left">
              <h2 id="bc-h" className="flex items-center gap-3 text-lg font-bold"><Users className="h-6 w-6 text-ink" aria-hidden="true" />Buna Community</h2>
              <Link href="/founders" className="inline-flex items-center gap-1 text-sm font-semibold text-primary no-underline hover:underline">View all<ArrowRight className="h-4 w-4" aria-hidden="true" /></Link>
            </div>
            {community.people.length ? (
              <ul className="mt-5 flex items-center justify-center -space-x-0 gap-2.5" aria-label="Members on Buna">
                {community.people.map((p) => <li key={p.username ?? p.name}><Link href={p.username ? `/users/${p.username}` : "/founders"} title={p.name}><Avatar name={p.name} src={p.avatar_url} size={52} className="ring-4 ring-surface" /></Link></li>)}
                {community.total > community.people.length ? <li className="flex h-[52px] w-[52px] items-center justify-center rounded-full bg-primary-pale text-sm font-bold text-primary-deep">+{compactStat(community.total - community.people.length).replace("+", "")}</li> : null}
              </ul>
            ) : null}
            <p className="mx-auto mt-4 max-w-xs text-[15px] text-muted">Join the conversation with founders, investors and innovators across Africa.</p>
            <Link href="/community" className="mt-5 inline-flex h-12 w-full max-w-xs items-center justify-center gap-2 rounded-full bg-primary font-semibold text-white no-underline hover:bg-primary-deep">Go to Community<ArrowRight className="h-4 w-4" aria-hidden="true" /></Link>
          </section>

          <section className="rounded-3xl bg-primary-pale p-6 ring-1 ring-primary/10">
            <p className="text-sm font-semibold text-primary-deep">Next step</p>
            <h2 className="mt-1 text-xl font-bold leading-snug">{nextAction.title}</h2>
            <p className="mt-2 text-sm text-muted">{nextAction.body}</p>
            <div className="mt-4 flex flex-wrap gap-2">
              <Link href={nextAction.href} className="inline-flex h-11 items-center gap-2 rounded-full bg-primary px-5 font-semibold text-white no-underline hover:bg-primary-deep">{nextAction.cta}<ArrowRight className="h-4 w-4" aria-hidden="true" /></Link>
              <Link href="/dashboard/startup/new" className="inline-flex h-11 items-center gap-2 rounded-full border border-line bg-surface px-5 font-semibold text-ink no-underline hover:border-primary"><Plus className="h-4 w-4" aria-hidden="true" />Add a startup</Link>
            </div>
          </section>

          <section className="dash-card p-6" aria-labelledby="tools-h">
            <h2 id="tools-h" className="border-b border-line pb-4 text-lg font-bold">{primary ? `Manage ${primary.name}` : "Get started"}</h2>
            {primary ? <div className="pt-3"><StartupWorkspaceSwitcher startups={manageableStartups} activeStartupId={primary.id} returnTo="overview" /></div> : null}
            <ToolList items={[
              { label: "Company profile", description: "Your public page", href: manage, icon: Building2 },
              { label: "Products", description: "What you're building", href: primary ? `${manage}/products` : manage, icon: Package },
              { label: "Team", description: "Invite your people", href: primary ? `${manage}/team` : manage, icon: Users },
              { label: "Analytics", description: "Your audience", href: primary ? `${manage}/analytics` : manage, icon: ChartNoAxesCombined },
              { label: "Company activity", description: "Inquiries and milestones", href: "/dashboard/company-activity", icon: Megaphone },
              { label: "Opportunities", description: `${saved} saved`, href: "/opportunities", icon: Compass },
              { label: "Referrals & rewards", description: "Share and earn points", href: "/dashboard/referrals", icon: Gift },
            ]} />
          </section>
        </aside>
      </div>
    </div>
  );
}

function activityIcon(type: string): LucideIcon {
  if (/comment|reply/.test(type)) return MessageCircle;
  if (/follow/.test(type)) return UserPlus;
  if (/featured/.test(type)) return Star;
  if (/vote/.test(type)) return ArrowUp;
  if (/referral/.test(type)) return Gift;
  if (/moderation|security|rejected/.test(type)) return Shield;
  if (/launch/.test(type)) return Rocket;
  return Bell;
}
