/** Site-wide configuration and navigation map. */
export const operatorName = process.env.NEXT_PUBLIC_OPERATOR_NAME?.trim() || "the Buna team";
export const siteConfig = {
  name: "Buna",
  tagline: "Ethiopia first. Africa connected. Explore startups and meet the founders building what comes next.",
  description: "Explore startups emerging from Ethiopia and across Africa. Explore new launches, meet founders, follow companies, join the community and find opportunities on Buna.",
};
export const TERMS_VERSION = "2026-10-20";
export type NavItem = { label: string; href: string; available: boolean };

export const primaryNav: NavItem[] = [
  { label: "Startups", href: "/startups", available: true },
  { label: "Ecosystem", href: "/ecosystem", available: true },
  { label: "Launches", href: "/launches", available: true },
  { label: "Leaderboard", href: "/leaderboard", available: true },
  { label: "Co-founders", href: "/cofounders", available: true },
  { label: "Investors", href: "/investor", available: true },
  { label: "Community", href: "/community", available: true },
  { label: "Opportunities", href: "/opportunities", available: true },
  { label: "Founders", href: "/founders", available: true },
  { label: "About", href: "/about", available: true },
];

export const dashboardNav: NavItem[] = [
  { label: "Overview", href: "/dashboard", available: true },
  { label: "Activity feed", href: "/dashboard/activity", available: true },
  { label: "For you", href: "/dashboard/for-you", available: true },
  { label: "Referrals & rewards", href: "/dashboard/referrals", available: true },
  { label: "Co-founders", href: "/cofounders", available: true },
  { label: "Investor Portal", href: "/dashboard/investor-portal", available: true },
  { label: "Profile", href: "/dashboard/profile", available: true },
  { label: "Security", href: "/dashboard/security", available: true },
  { label: "Settings", href: "/dashboard/settings", available: true },
  { label: "My startups", href: "/dashboard/startup", available: true },
  { label: "My launches", href: "/dashboard/launches", available: true },
  { label: "Following", href: "/dashboard/following", available: true },
  { label: "Blocked users", href: "/dashboard/blocked", available: true },
  { label: "Inquiries", href: "/dashboard/inquiries", available: true },
  { label: "Saved", href: "/dashboard/saved", available: true },
  { label: "Notifications", href: "/dashboard/notifications", available: true },
];

const founderRoles = new Set(["Founder / Co-founder", "Entrepreneur / Aspiring founder"]);

export function dashboardNavFor(role: string, investorApproved = false): NavItem[] {
  const accountTools = ["/dashboard/activity", "/dashboard/for-you", "/dashboard/referrals", "/dashboard/profile", "/dashboard/security", "/dashboard/settings", "/dashboard/startup", "/dashboard/launches", "/dashboard/following", "/dashboard/blocked", "/dashboard/saved", "/dashboard/notifications"];
  const founderTools = ["/dashboard/inquiries", "/cofounders", "/dashboard/investor-portal"];
  const investorTools = ["/dashboard/investor-portal", "/startups", "/opportunities", "/dashboard/saved"];
  const allowed = new Set([
    "/dashboard",
    ...(founderRoles.has(role) ? [...founderTools, ...accountTools] : role === "Investor" ? [...investorTools, ...accountTools] : [...accountTools, "/dashboard/investor-portal", "/startups", "/opportunities"]),
  ]);
  // Investor approval is deliberately not a prerequisite for the open Investor Portal.
  // The approved Investor Desk is not linked here until its route is available.
  void investorApproved;
  return dashboardNav
    .filter((item) => allowed.has(item.href))
    .concat(
      (role === "Investor" || !founderRoles.has(role))
        ? [
            { label: "Startups", href: "/startups", available: true },
            { label: "Opportunities", href: "/opportunities", available: true },
          ].filter((item) => !dashboardNav.some((existing) => existing.href === item.href))
        : [],
    );
}

export const availableNav = (items: NavItem[]) => items.filter((item) => item.available);
