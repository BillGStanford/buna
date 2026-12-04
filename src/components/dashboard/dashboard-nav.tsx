"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import type { NavItem } from "@/config/site";
import { Activity, Ban, Bell, Bookmark, Building2, Compass, Gift, Heart, Inbox, Landmark, LayoutDashboard, Megaphone, Rocket, Settings, Shield, Sparkles, UserRound, Users, type LucideIcon } from "lucide-react";

const icons: Record<string, LucideIcon> = {
  "/dashboard": LayoutDashboard, "/dashboard/startup": Building2, "/dashboard/launches": Rocket, "/dashboard/inquiries": Inbox,
  "/cofounders": Users, "/dashboard/investor-portal": Landmark, "/startups": Compass, "/opportunities": Megaphone,
  "/dashboard/activity": Activity, "/dashboard/for-you": Sparkles, "/dashboard/referrals": Gift, "/dashboard/following": Heart,
  "/dashboard/blocked": Ban, "/dashboard/saved": Bookmark, "/dashboard/notifications": Bell,
  "/dashboard/profile": UserRound, "/dashboard/security": Shield, "/dashboard/settings": Settings,
};

const groups: { label: string; hrefs: string[] }[] = [
  { label: "Workspace", hrefs: ["/dashboard", "/dashboard/startup", "/dashboard/launches", "/dashboard/inquiries"] },
  { label: "Discover", hrefs: ["/dashboard/for-you", "/startups", "/opportunities", "/cofounders", "/dashboard/investor-portal"] },
  { label: "Your Buna", hrefs: ["/dashboard/activity", "/dashboard/referrals", "/dashboard/following", "/dashboard/blocked", "/dashboard/saved", "/dashboard/notifications"] },
  { label: "Account", hrefs: ["/dashboard/profile", "/dashboard/security", "/dashboard/settings"] },
];

export function DashboardNav({ items }: { items: NavItem[] }) {
  const pathname = usePathname();
  const byHref = new Map(items.map((item) => [item.href, item]));
  return (
    <nav aria-label="Dashboard" className="flex gap-1 overflow-x-auto pb-1 lg:sticky lg:top-24 lg:block lg:space-y-5 lg:overflow-visible lg:pb-0">
      {groups.map((group) => {
        const visible = group.hrefs.map((href) => byHref.get(href)).filter((item): item is NavItem => Boolean(item));
        if (!visible.length) return null;
        return <section key={group.label} className="contents lg:block lg:space-y-1">
          <h2 className="hidden px-3 text-[10px] font-semibold uppercase tracking-[0.14em] text-muted lg:block">{group.label}</h2>
          <div className="contents lg:flex lg:flex-col lg:gap-1">
            {visible.map((item) => {
              const active = item.href === "/dashboard" ? pathname === item.href : pathname === item.href || pathname.startsWith(item.href + "/");
              const Icon = icons[item.href] ?? Compass;
              return <Link key={item.href} href={item.href} aria-current={active ? "page" : undefined}
                className={cn("flex items-center gap-3 whitespace-nowrap rounded-xl px-3 py-2.5 text-sm font-semibold no-underline transition-colors",
                  active ? "bg-primary-pale text-primary-deep" : "text-muted hover:bg-surface-secondary hover:text-ink")}>
                <Icon className={cn("h-[18px] w-[18px] shrink-0", active ? "text-primary" : "")} aria-hidden="true" />
                {item.label}
              </Link>;
            })}
          </div>
        </section>;
      })}
    </nav>
  );
}
