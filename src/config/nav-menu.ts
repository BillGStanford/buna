/**
 * Main navigation: top-level items and their two-column mega menus.
 * Used by the desktop navbar (PrimaryNav) and the mobile menu (MobileNav).
 * Every link points at a real route/filter so nothing in the menu is decorative.
 */
export type MenuLink = { label: string; href: string; accent?: boolean };
export type MenuColumn = { title: string; icon: "rocket" | "calendar" | "users" | "handshake" | "briefcase" | "landmark" | "message" | "trophy" | "compass" | "info" | "wrench" | "sparkles"; links: MenuLink[] };
export type MainNavItem = {
  label: string;
  href: string;
  /** Path prefixes that mark this item active. */
  match: string[];
  columns?: [MenuColumn, MenuColumn];
};

export const mainNav: MainNavItem[] = [
  { label: "Home", href: "/", match: [] },
  {
    label: "Startups",
    href: "/startups",
    match: ["/startups", "/launches", "/leaderboard"],
    columns: [
      {
        title: "Browse Startups",
        icon: "rocket",
        links: [
          { label: "All Startups", href: "/startups" },
          { label: "Featured", href: "/startups?feed=featured" },
          { label: "Rising", href: "/startups?feed=rising" },
          { label: "Trending", href: "/startups?feed=trending" },
          { label: "Fundraising", href: "/startups?feed=fundraising" },
        ],
      },
      {
        title: "Launches",
        icon: "calendar",
        links: [
          { label: "Live Now", href: "/launches" },
          { label: "Upcoming", href: "/launches?sort=upcoming" },
          { label: "Past Launches", href: "/launches?sort=archive" },
          { label: "Leaderboard", href: "/leaderboard" },
          { label: "Submit a Launch", href: "/launches/submit", accent: true },
        ],
      },
    ],
  },
  {
    label: "Founders",
    href: "/founders",
    match: ["/founders", "/cofounders", "/users"],
    columns: [
      {
        title: "Meet Founders",
        icon: "users",
        links: [
          { label: "All Founders", href: "/founders" },
          { label: "Co-founder Matching", href: "/cofounders" },
          { label: "Ecosystem", href: "/ecosystem" },
        ],
      },
      {
        title: "Build",
        icon: "wrench",
        links: [
          { label: "Free Founder Tools", href: "/tools" },
          { label: "Opportunities", href: "/opportunities" },
          { label: "Add Your Startup", href: "/dashboard/startup/new", accent: true },
        ],
      },
    ],
  },
  {
    label: "Investors",
    href: "/investors",
    match: ["/investors", "/investor"],
    columns: [
      {
        title: "Find Investors",
        icon: "landmark",
        links: [
          { label: "All Investors", href: "/investors" },
          { label: "Fundraising Startups", href: "/startups?feed=fundraising" },
          { label: "Investor Portal", href: "/dashboard/investor-portal" },
        ],
      },
      {
        title: "For Investors",
        icon: "briefcase",
        links: [
          { label: "Why Buna", href: "/investor" },
          { label: "Browse Sectors", href: "/ecosystem/sectors" },
          { label: "Browse Countries", href: "/ecosystem/countries" },
        ],
      },
    ],
  },
  {
    label: "Community",
    href: "/community",
    match: ["/community", "/opportunities"],
    columns: [
      {
        title: "Community",
        icon: "message",
        links: [
          { label: "Discussions", href: "/community" },
          { label: "Leaderboard", href: "/leaderboard" },
          { label: "Guidelines", href: "/guidelines" },
        ],
      },
      {
        title: "Opportunities",
        icon: "briefcase",
        links: [
          { label: "Jobs & Programs", href: "/opportunities" },
          { label: "Co-founders", href: "/cofounders" },
          { label: "Join Buna", href: "/signup", accent: true },
        ],
      },
    ],
  },
  {
    label: "More",
    href: "/about",
    match: ["/about", "/ecosystem", "/tools", "/help", "/contact", "/support", "/work"],
    columns: [
      {
        title: "Buna",
        icon: "info",
        links: [
          { label: "About", href: "/about" },
          { label: "Ecosystem Map", href: "/ecosystem" },
          { label: "Free Tools", href: "/tools" },
        ],
      },
      {
        title: "Support",
        icon: "compass",
        links: [
          { label: "Help Center", href: "/help" },
          { label: "Contact", href: "/contact" },
          { label: "Support Buna", href: "/support", accent: true },
        ],
      },
    ],
  },
];

export function isNavActive(item: MainNavItem, pathname: string): boolean {
  if (item.href === "/") return pathname === "/";
  return item.match.some((p) => pathname === p || pathname.startsWith(p + "/"));
}
