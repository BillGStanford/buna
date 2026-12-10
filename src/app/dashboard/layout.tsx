import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { isStaff } from "@/lib/permissions";
import { unreadCount } from "@/lib/notifications/queries";
import { unreadInquiryCount } from "@/lib/inquiries/queries";
import { listMyStartups } from "@/lib/startups/queries";
import { THEME_COOKIE, parseTheme } from "@/lib/theme/theme";
import { LANG_COOKIE, parseLang } from "@/lib/i18n/config";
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
  const jar = await cookies();
  const [unread, inquiries, startups] = await Promise.all([
    unreadCount(profile.id).catch(() => 0),
    navItems.some((i) => i.href === "/dashboard/inquiries") ? unreadInquiryCount().catch(() => 0) : Promise.resolve(0),
    listMyStartups(profile.id).catch(() => []),
  ]);
  const managed = startups.find((s) => ["owner", "admin", "editor"].includes(s.role));

  return (
    <DashboardShell theme={parseTheme(jar.get(THEME_COOKIE)?.value)} lang={parseLang(jar.get(LANG_COOKIE)?.value)} unread={unread}
      user={{ name: profile.display_name, username: profile.username, avatarUrl: profile.avatar_url, showAdmin: isStaff(profile.role) }}
      nav={{ items: navItems, badges: { "/dashboard/notifications": unread, "/dashboard/inquiries": inquiries }, analyticsHref: managed ? `/dashboard/startup/${managed.id}/analytics` : null }}>
      <div className="min-w-0 space-y-7">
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
    </DashboardShell>
  );
}
