import { viewerMode } from "@/lib/viewer";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { DashboardNav } from "@/components/dashboard/dashboard-nav";
import { Avatar } from "@/components/ui/avatar";
import { Alert } from "@/components/ui/alert";
import { availableNav, dashboardNavFor } from "@/config/site";
import { requireProfile } from "@/lib/auth/session";
import { getInvestorPortal } from "@/lib/investors/queries";

export const metadata: Metadata = { robots: { index: false, follow: false } };

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const profile = await requireProfile("/dashboard");
  if (!profile.professional_role) redirect("/onboarding");
  if (!profile.onboarding_completed_at && (profile.interests?.length ?? 0) === 0) redirect("/onboarding?step=interests");

  const investorPortal = profile.professional_role === "Investor"
    ? await getInvestorPortal(profile.id)
    : null;
  const navItems = availableNav(dashboardNavFor(
    profile.professional_role,
    Boolean(investorPortal?.investor),
  ));
  const needsInterests = (profile.interests?.length ?? 0) === 0;

  return (
    <div className="container-page grid gap-6 py-6 lg:grid-cols-[15rem_minmax(0,1fr)] lg:gap-10 lg:py-8">
      <aside aria-label="Workspace menu" className="min-w-0 lg:border-r lg:border-line lg:pr-5">
        <div className="mb-5 flex items-center gap-3">
          <Avatar name={profile.display_name} src={profile.avatar_url} size={44} />
          <div className="min-w-0">
            <p className="truncate font-bold">{profile.display_name}</p>
            <p className="text-sm text-muted">{viewerMode(profile.professional_role)}</p>
          </div>
        </div>
        <DashboardNav items={navItems} />
      </aside>
      <div className="workspace min-w-0 space-y-7">
        {profile.is_suspended ? (
          <Alert tone="error" title="Your account is suspended">
            You can sign in and view your information, but you can’t create or change public content.
          </Alert>
        ) : null}
        {needsInterests ? (
          <Alert tone="warning" title="Personalized discovery is waiting for you">
            Choose at least one sector to unlock startup and founder recommendations matched to your interests. You can still browse Buna normally.
            {" "}<Link href="/onboarding?step=interests" className="font-semibold underline">Choose your interests</Link>
          </Alert>
        ) : null}
        {children}
      </div>
    </div>
  );
}
