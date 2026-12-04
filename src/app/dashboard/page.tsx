import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Building2, ChartNoAxesCombined, ChevronUp, Compass, Gift, Megaphone, Package, Plus, Rocket, Users } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Empty, Section, StatStrip, ToolList } from "@/components/dashboard/workspace-ui";
import { StartupLogo } from "@/components/startups/startup-logo";
import { LAUNCH_STATUS_LABELS } from "@/lib/launches/constants";
import { buttonStyles } from "@/components/ui/button";
import { StartupWorkspaceSwitcher } from "@/components/dashboard/startup-workspace-switcher";
import { requireProfile, requireUser } from "@/lib/auth/session";
import { listMyLaunches } from "@/lib/launches/queries";
import { listMyStartups } from "@/lib/startups/queries";
import { STATUS_LABELS } from "@/lib/startups/constants";
import { createClient } from "@/lib/supabase/server";
import { unreadInquiryCount } from "@/lib/inquiries/queries";
import { getInvestorPortal } from "@/lib/investors/queries";
import { redirect } from "next/navigation";

export const metadata: Metadata = { title: "Business workspace" };

async function count(table: string, column: string, userId: string) {
  const supabase = await createClient();
  const { count: n } = await supabase.from(table).select("*", { count: "exact", head: true }).eq(column, userId);
  return n ?? 0;
}

export default async function DashboardPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const profile = await requireProfile("/dashboard");
  await requireUser("/dashboard");
  const { notice, company } = await searchParams;
  if (profile.professional_role === "Investor") {
    const { investor, application } = await getInvestorPortal(profile.id);
    if (investor) redirect("/dashboard/investor");
    if (application?.status === "pending") redirect("/dashboard/investor-portal");
  }
  const firstName = profile.display_name.split(" ")[0];
  const [startups, launches, unreadInquiries, saved, following] = await Promise.all([
    listMyStartups(profile.id), listMyLaunches(profile.id), unreadInquiryCount(),
    count("saved_opportunities", "user_id", profile.id), count("follows", "follower_id", profile.id),
  ]);
  const manageableStartups = startups.filter((startup) => ["owner", "admin", "editor"].includes(startup.role));
  const primary = manageableStartups.find((startup) => startup.id === company) ?? manageableStartups[0] ?? null;
  const nextAction = !primary ? { title: "Create your company page", body: "Give your startup a home on Buna. Start with a website or enter the basics yourself.", href: "/dashboard/startup/new", cta: "Create your startup" }
    : primary?.status === "draft" ? { title: "Continue building your company page", body: "Your draft is saved. Add the missing details and preview it before publishing.", href: `/dashboard/startup/${primary.id}`, cta: "Continue profile" }
    : { title: "Give your community a reason to return", body: "Share a product update, milestone, or company announcement.", href: `/dashboard/startup/${primary.id}/updates`, cta: "Share an update" };

  const manage = primary ? `/dashboard/startup/${primary.id}` : "/dashboard/startup/new";
  return (
    <div className="space-y-8">
      {notice === "password_updated" ? <div role="status" className="rounded-lg border border-success/30 bg-success/5 p-3 text-sm">Your password was updated.</div> : null}
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Welcome{firstName ? `, ${firstName}` : ""}</h1>
          <p className="mt-1 text-muted">Your companies, launches and conversations in one place.</p>
        </div>
        <div className="flex gap-2">
          <Link href="/launches/submit" className={buttonStyles("secondary", "md")}><Rocket className="h-4 w-4" aria-hidden="true" />Submit a launch</Link>
          <Link href="/dashboard/startup/new" className={buttonStyles("primary", "md")}><Plus className="h-4 w-4" aria-hidden="true" />Add a startup</Link>
        </div>
      </header>

      <StatStrip stats={[
        { label: "Companies", value: startups.length, href: "/dashboard/startup" },
        { label: "Launches", value: launches.length, href: "/dashboard/launches" },
        { label: "Unread inquiries", value: unreadInquiries, href: "/dashboard/inquiries" },
        { label: "Following", value: following, href: "/dashboard/following" },
      ]} />

      <div className="grid gap-10 xl:grid-cols-[minmax(0,1fr)_19rem]">
        <div className="min-w-0 space-y-10">
          <Section title="Your companies" href="/dashboard/startup" linkLabel="Manage all">
            {startups.length === 0 ? <Empty title="Your first company starts here" body="It stays private until you publish." href="/dashboard/startup/new" cta="Create company" /> :
              <ul className="divide-y divide-line">{startups.map((s) => {
                const status = STATUS_LABELS[s.status] ?? { label: s.status, tone: "neutral" as const };
                return <li key={s.id} className="flex items-center gap-4 py-4">
                  <StartupLogo name={s.name} src={s.logo_url} size={56} />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2"><h3 className="truncate font-bold">{s.name}</h3><Badge tone={status.tone}>{status.label}</Badge></div>
                    <p className="truncate text-sm text-muted">{s.tagline || "Add a short description to introduce your company."}</p>
                  </div>
                  <Link aria-label={`Manage ${s.name}`} href={`/dashboard/startup/${s.id}`} className={buttonStyles("secondary", "sm")}>Manage</Link>
                </li>;
              })}</ul>}
          </Section>

          <Section title="Your launches" href="/dashboard/launches">
            {launches.length === 0 ? <Empty title="No launches yet" body="Introduce a product to the Buna community." href="/launches/submit" cta="Submit a launch" /> :
              <ol className="divide-y divide-line">{launches.slice(0, 5).map((l) => {
                const status = LAUNCH_STATUS_LABELS[l.status];
                return <li key={l.id}><Link href={`/dashboard/launches/${l.id}`} className="flex items-center gap-4 py-4 no-underline hover:bg-primary-pale">
                  <StartupLogo name={l.name} src={l.logo_url} size={48} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-bold text-ink">{l.name}</span>
                    <span className="block truncate text-sm text-muted">{l.tagline}</span>
                    <span className="mt-1 flex flex-wrap items-center gap-2 text-xs text-muted"><Badge tone={status?.tone ?? "neutral"}>{status?.label ?? l.status}</Badge>{l.comment_count} comments</span>
                  </span>
                  <span className="flex h-14 w-14 shrink-0 flex-col items-center justify-center rounded-xl border border-line text-ink"><ChevronUp className="h-4 w-4 text-primary" aria-hidden="true" /><span className="text-sm font-bold tabular-nums">{l.vote_count}</span><span className="sr-only">votes</span></span>
                </Link></li>;
              })}</ol>}
          </Section>
        </div>

        <aside aria-label="Next steps and tools" className="order-first space-y-8 xl:order-none">
          <section className="rounded-2xl bg-primary-pale p-5">
            <p className="text-sm font-semibold text-primary-deep">Next step</p>
            <h2 className="mt-1 text-xl font-bold leading-snug">{nextAction.title}</h2>
            <p className="mt-2 text-sm text-muted">{nextAction.body}</p>
            <Link href={nextAction.href} className={`mt-4 ${buttonStyles("primary", "md")}`}>{nextAction.cta}<ArrowRight className="h-4 w-4" aria-hidden="true" /></Link>
          </section>
          <Section title={primary ? `Manage ${primary.name}` : "Get started"}>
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
          </Section>
        </aside>
      </div>
    </div>
  );
}
