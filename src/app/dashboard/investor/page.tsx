import type { Metadata } from "next";
import Link from "next/link";
import { requireProfile } from "@/lib/auth/session";
import { redirect } from "next/navigation";
import { getInvestorPortal, listInvestorSubmissions } from "@/lib/investors/queries";
import { Eye, FolderLock, Gift, Search, UserRound } from "lucide-react";
import { Empty, Section, StatStrip, ToolList } from "@/components/dashboard/workspace-ui";
import { StartupLogo } from "@/components/startups/startup-logo";
import { Badge } from "@/components/ui/badge";
import { buttonStyles } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Investor Mode", robots: { index: false } };

export default async function InvestorPortalPage() {
  const profile = await requireProfile("/dashboard/investor");
  const { investor } = await getInvestorPortal(profile.id);
  if (!investor) redirect("/dashboard/investor-portal");

  const submissions = await listInvestorSubmissions(investor.id);
  const supabase = await createClient();
  const [savedResult, pipelineResult, interestResult] = await Promise.all([
    supabase.from("investor_saved_startups").select("startup_id", { count: "exact", head: true }).eq("investor_id", investor.id),
    supabase.from("investor_deals").select("id", { count: "exact", head: true }).eq("investor_id", investor.id),
    supabase.from("investor_interest_analytics").select("founder_submissions_30d,document_requests_30d,founder_submissions_total").eq("investor_id", investor.id).maybeSingle(),
  ]);
  if (savedResult.error) throw savedResult.error;
  if (pipelineResult.error) throw pipelineResult.error;
  const savedCount = savedResult.count;
  const pipelineCount = pipelineResult.count;
  const interest = interestResult.data;
  const newRequests = submissions.filter((submission) => submission.status === "new").length;

  return (
    <div className="space-y-8">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-3xl font-bold tracking-tight">Welcome, {investor.name}</h1>
            <Badge tone={investor.verification_status === "verified" ? "green" : "warning"}>{investor.verification_status === "verified" ? "Verified investor" : "Investor approval active"}</Badge>
          </div>
          <p className="mt-1 text-muted">Your deal flow: what&apos;s new, what you&apos;re tracking, who wants to talk.</p>
        </div>
        <Link href="/dashboard/investor/discover" className={buttonStyles("primary", "md")}>Discover startups</Link>
      </header>

      <StatStrip stats={[
        { label: "Saved startups", value: savedCount ?? 0, href: "/dashboard/investor/startups" },
        { label: "In pipeline", value: pipelineCount ?? 0, href: "/dashboard/investor/pipeline" },
        { label: "Founder requests", value: submissions.length, href: "/dashboard/investor/inbox" },
        { label: "New requests", value: newRequests, href: "/dashboard/investor/inbox" },
      ]} />

      <div className="grid gap-10 xl:grid-cols-[minmax(0,1fr)_19rem]">
        <div className="min-w-0">
          <Section title="Latest from founders" href="/dashboard/investor/inbox">
            {submissions.length ? <ul className="divide-y divide-line">{submissions.slice(0, 8).map((submission) => (
              <li key={submission.id}>
                <Link href={"/dashboard/investor/inbox/" + submission.id} className="flex items-start gap-4 py-4 no-underline hover:bg-primary-pale">
                  <StartupLogo name={submission.startup_name} size={48} />
                  <span className="min-w-0 flex-1">
                    <span className="block text-xs font-semibold text-primary-deep">{submission.submission_type === "pitch" ? "Founder pitch" : "Introduction request"} · {new Date(submission.created_at).toLocaleDateString()}</span>
                    <span className="block font-bold text-ink">{submission.startup_name}</span>
                    {submission.summary ? <span className="line-clamp-2 text-sm text-muted">{submission.summary}</span> : null}
                  </span>
                  <Badge tone={submission.status === "new" ? "green" : "neutral"}>{submission.status.replace(/_/g, " ")}</Badge>
                </Link>
              </li>
            ))}</ul> : <Empty title="Your inbox is ready" body="Founder pitches and introduction requests will appear here." href="/dashboard/investor/discover" cta="Find companies" />}
          </Section>
        </div>
        <aside aria-label="Interest and tools" className="space-y-8">
          <section className="rounded-2xl bg-primary-pale p-5">
            <h2 className="font-bold">Founder interest</h2>
            <dl className="mt-3 space-y-2 text-sm">
              {[["Requests, 30 days", interest?.founder_submissions_30d ?? 0], ["Data-room requests, 30 days", interest?.document_requests_30d ?? 0], ["All time", interest?.founder_submissions_total ?? submissions.length]].map(([label, value]) => (
                <div key={label} className="flex justify-between gap-3"><dt className="text-muted">{label}</dt><dd className="font-bold tabular-nums">{value}</dd></div>
              ))}
            </dl>
          </section>
          <Section title="Your tools">
            <ToolList items={[
              { label: "Saved searches", description: "Alerts for new matches", href: "/dashboard/investor/searches", icon: Search },
              { label: "Data rooms", description: "Approved documents", href: "/dashboard/investor/data-rooms", icon: FolderLock },
              { label: "Investor profile", description: "What founders see", href: "/dashboard/investor/profile", icon: UserRound },
              { label: "Public profile", description: "Preview your page", href: "/investors/" + investor.slug, icon: Eye },
              { label: "Referrals & rewards", description: "Share and earn points", href: "/dashboard/referrals", icon: Gift },
            ]} />
          </Section>
        </aside>
      </div>
    </div>
  );
}
