"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import type { NavItem } from "@/config/site";
import {
  Activity, Ban, Bell, Bookmark, Building2, ChartNoAxesCombined, Compass, Gift, Heart, House, LifeBuoy, Landmark, Megaphone,
  MessageSquare, MessagesSquare, Rocket, Settings, Shield, Sparkles, UserRound, Users, type LucideIcon,
} from "lucide-react";

const icons: Record<string, LucideIcon> = {
  "/dashboard": House, "/dashboard/startup": Building2, "/dashboard/launches": Rocket, "/dashboard/inquiries": MessageSquare,
  "/cofounders": Users, "/dashboard/investor-portal": Landmark, "/startups": Compass, "/opportunities": Megaphone,
  "/dashboard/activity": Activity, "/dashboard/for-you": Sparkles, "/dashboard/referrals": Gift, "/dashboard/following": Heart,
  "/dashboard/blocked": Ban, "/dashboard/saved": Bookmark, "/dashboard/notifications": Bell,
  "/dashboard/profile": UserRound, "/dashboard/security": Shield, "/dashboard/settings": Settings,
  "/community": MessagesSquare, "/help": LifeBuoy, analytics: ChartNoAxesCombined,
};

/** Mockup labels for the routes that appear in its sidebar; everything else keeps its own label. */
const labels: Record<string, string> = {
  "/dashboard": "Dashboard", "/dashboard/startup": "My Startups", "/dashboard/launches": "My Launches", "/dashboard/inquiries": "Messages",
  "/dashboard/notifications": "Notifications", "/opportunities": "Opportunities", "/dashboard/settings": "Settings",
};

const MAIN = ["/dashboard", "/dashboard/startup", "/dashboard/launches", "/dashboard/inquiries", "/dashboard/notifications", "/dashboard/investor-portal"];

export type DashboardNavProps = { items: NavItem[]; badges?: Record<string, number>; analyticsHref?: string | null; onNavigate?: () => void };

function isActive(pathname: string, href: string) {
  return href === "/dashboard" ? pathname === href : pathname === href || pathname.startsWith(href + "/");
}

/** Sidebar navigation for every /dashboard page: main tools, then the mockup's secondary group, then the rest of the account tools. */
export function DashboardNav({ items, badges = {}, analyticsHref, onNavigate }: DashboardNavProps) {
  const pathname = usePathname();
  const byHref = new Map(items.map((item) => [item.href, item]));
  const main = MAIN.map((h) => byHref.get(h)).filter((i): i is NavItem => Boolean(i));
  const secondary: { href: string; label: string; key: string }[] = [
    ...(analyticsHref ? [{ href: analyticsHref, label: "Analytics", key: "analytics" }] : []),
    { href: "/opportunities", label: "Opportunities", key: "/opportunities" },
    { href: "/community", label: "Community", key: "/community" },
    ...(byHref.has("/dashboard/settings") ? [{ href: "/dashboard/settings", label: "Settings", key: "/dashboard/settings" }] : []),
    { href: "/help", label: "Help & Support", key: "/help" },
  ];
  const used = new Set([...MAIN, ...secondary.map((s) => s.key), "/startups"]);
  const more = items.filter((i) => !used.has(i.href));
  const row = (href: string, label: string, key: string) => {
    const active = isActive(pathname, href) || (key === "analytics" && pathname.endsWith("/analytics"));
    const Icon = icons[key] ?? Compass;
    const badge = badges[key] ?? 0;
    return (
      <Link key={key} href={href} onClick={onNavigate} aria-current={active ? "page" : undefined}
        className={cn("group flex h-12 items-center gap-3.5 rounded-2xl px-4 text-[15px] font-medium no-underline transition-colors",
          active ? "bg-primary-mint text-primary-deep font-semibold" : "text-ink hover:bg-pale")}>
        <Icon className={cn("h-5 w-5 shrink-0", active ? "text-primary-deep" : "text-ink/80")} aria-hidden="true" />
        <span className="min-w-0 flex-1 truncate">{label}</span>
        {badge > 0 ? <span className="flex h-6 min-w-6 items-center justify-center rounded-full bg-primary px-1.5 text-xs font-bold text-white tabular-nums">{badge > 99 ? "99+" : badge}<span className="sr-only"> new</span></span> : null}
      </Link>
    );
  };
  return (
    <nav aria-label="Dashboard" className="space-y-4">
      <div className="space-y-1">{main.map((i) => row(i.href, labels[i.href] ?? i.label, i.href))}</div>
      <hr className="mx-3 border-line" />
      <div className="space-y-1">{secondary.map((s) => row(s.href, s.label, s.key))}</div>
      {more.length ? (
        <details className="group/more" open={more.some((i) => isActive(pathname, i.href))}>
          <summary className="flex h-10 cursor-pointer list-none items-center px-4 text-xs font-semibold uppercase tracking-[0.14em] text-muted hover:text-ink [&::-webkit-details-marker]:hidden">
            Your Buna<span aria-hidden="true" className="ml-auto transition group-open/more:rotate-90">›</span>
          </summary>
          <div className="space-y-1">{more.map((i) => row(i.href, labels[i.href] ?? i.label, i.href))}</div>
        </details>
      ) : null}
    </nav>
  );
}
