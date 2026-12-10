import type { Metadata } from "next";
import { DashboardHome } from "@/components/dashboard/dashboard-home";
import { getCommunityPeek, getDashboardOverview } from "@/lib/dashboard/overview";
import { listNotifications } from "@/lib/notifications/queries";
import { requireProfile, requireUser } from "@/lib/auth/session";
import { listMyLaunches } from "@/lib/launches/queries";
import { listMyStartups } from "@/lib/startups/queries";
import { createClient } from "@/lib/supabase/server";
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
  const [startups, launches, saved, notifications, community] = await Promise.all([
    listMyStartups(profile.id), listMyLaunches(profile.id),
    count("saved_opportunities", "user_id", profile.id),
    listNotifications(profile.id, 1).catch(() => ({ items: [], total: 0 })), getCommunityPeek(profile.id),
  ]);
  const manageableStartups = startups.filter((startup) => ["owner", "admin", "editor"].includes(startup.role));
  const primary = manageableStartups.find((startup) => startup.id === company) ?? manageableStartups[0] ?? null;
  const nextAction = !primary ? { title: "Create your company page", body: "Give your startup a home on Buna. Start with a website or enter the basics yourself.", href: "/dashboard/startup/new", cta: "Create your startup" }
    : primary?.status === "draft" ? { title: "Continue building your company page", body: "Your draft is saved. Add the missing details and preview it before publishing.", href: `/dashboard/startup/${primary.id}`, cta: "Continue profile" }
    : { title: "Give your community a reason to return", body: "Share a product update, milestone, or company announcement.", href: `/dashboard/startup/${primary.id}/updates`, cta: "Share an update" };

  const overview = await getDashboardOverview({ managedStartupIds: manageableStartups.map((s) => s.id), launches });
  return <DashboardHome notice={notice} firstName={firstName ?? ""} startups={startups} launches={launches} manageableStartups={manageableStartups}
    primary={primary} nextAction={nextAction} saved={saved} overview={overview} notifications={notifications.items} community={community} />;
}
