"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import {
  Activity, BarChart3, Building2, ChevronDown, ClipboardList, Database,
  Flag, Handshake, Languages, LayoutDashboard, Mail, MessageSquare, Rocket, Settings,
  ShieldCheck, Star, Tags, Users, X, BriefcaseBusiness, FileUp,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";

type NavItem = { label: string; href: string; icon: LucideIcon; description: string; exact?: boolean };
type NavGroup = { label: string; description: string; items: NavItem[] };


const groups: NavGroup[] = [
  { label: "Workspace", description: "Your starting point and daily priorities.", items: [
    { label: "Overview", href: "/admin", icon: LayoutDashboard, description: "See queues that need attention and core platform totals.", exact: true },
  ]},
  { label: "Moderation", description: "Review public content and keep quality high.", items: [
    { label: "Reports", href: "/admin/reports", icon: Flag, description: "Investigate reports and decide whether content or accounts break rules." },
    { label: "Startups", href: "/admin/startups", icon: Building2, description: "Review, verify, edit and manage startup listings." },
    { label: "Launches", href: "/admin/launches", icon: Rocket, description: "Review launch submissions and manage launch visibility." },
    { label: "Community", href: "/admin/community", icon: MessageSquare, description: "Moderate discussions and community contributions." },
    { label: "Opportunities", href: "/admin/opportunities", icon: BriefcaseBusiness, description: "Review grants, accelerators and other opportunities for founders." },
    { label: "Investors", href: "/admin/investors", icon: Handshake, description: "Review and maintain investor directory records." },
  ]},
  { label: "Company intelligence", description: "Maintain trustworthy company and investor records.", items: [
    { label: "Company data", href: "/admin/company-data", icon: Building2, description: "Inspect and correct structured company intelligence." },
    { label: "Data sources", href: "/admin/company-sources", icon: Database, description: "Manage where company information comes from and its reliability." },
    { label: "Investor applications", href: "/admin/investor-applications", icon: ShieldCheck, description: "Assess applications for investor access or verification." },
    { label: "Referral rewards", href: "/admin/referral-rewards", icon: Star, description: "Review referral activity and supporter reward requests." },
  ]},
  { label: "People & communication", description: "Manage accounts and respond to people.", items: [
    { label: "Users", href: "/admin/users", icon: Users, description: "Find accounts, inspect status, and suspend or restore users." },
    { label: "Messages", href: "/admin/messages", icon: Mail, description: "Review platform messages and handle communication queues." },
  ]},
  { label: "Growth", description: "Choose what receives extra visibility.", items: [
    { label: "Featured", href: "/admin/featured", icon: Star, description: "Manage featured startups and promotional placements." },
  ]},
];

const adminGroup: NavGroup = { label: "Administration", description: "Configure, measure and audit the platform.", items: [
  { label: "Bulk import", href: "/admin/imports", icon: FileUp, description: "Import startup and launch records from JSON, invite founders and upload images." },
  { label: "Operations", href: "/admin/operations", icon: ClipboardList, description: "Handle support, disputes, CSV imports, campaigns and announcements." },
  { label: "Analytics", href: "/admin/analytics", icon: BarChart3, description: "Measure platform usage, growth and operational performance." },
  { label: "Verification", href: "/admin/verification", icon: ShieldCheck, description: "Check evidence and approve or reject verification requests." },
  { label: "Categories", href: "/admin/categories", icon: Tags, description: "Create and maintain the main discovery categories." },
  { label: "Tags", href: "/admin/tags", icon: Tags, description: "Maintain finer labels used to filter and organize listings." },
  { label: "Translations", href: "/admin/translations", icon: Languages, description: "Review and correct the Amharic (አማርኛ) version of the site." },
  { label: "Audit log", href: "/admin/audit", icon: Activity, description: "See who changed what and when for accountability." },
  { label: "Settings", href: "/admin/settings", icon: Settings, description: "Manage platform-wide configuration and admin controls." },
]};

const allItems = [...groups, adminGroup].flatMap((group) => group.items.map((item) => ({ ...item, group: group.label })));
const isActive = (pathname: string, item: NavItem) => item.exact ? pathname === item.href : pathname === item.href || pathname.startsWith(item.href + "/");

function SidebarLinks({ onNavigate, isAdmin }: { onNavigate?: () => void; isAdmin: boolean }) {
  const pathname = usePathname();
  const visibleGroups = isAdmin ? [...groups, adminGroup] : groups;
  return <nav aria-label="Admin navigation" className="space-y-5 py-4">
    {visibleGroups.map((group) => (
      <div key={group.label}>
        <p className="px-5 pb-1.5 text-[10px] font-semibold uppercase tracking-[0.18em] text-white/45">{group.label}</p>
        <ul>
          {group.items.map((item) => {
            const active = isActive(pathname, item);
            const Icon = item.icon;
            return <li key={item.href}>
              <Link href={item.href} onClick={onNavigate} title={item.description} aria-current={active ? "page" : undefined}
                className={cn("flex items-center gap-3 border-l-[3px] px-[17px] py-[7px] text-[13px] no-underline", active ? "border-emerald-300 bg-white/10 font-semibold text-white" : "border-transparent text-white/70 hover:bg-white/5 hover:text-white")}>
                <Icon aria-hidden="true" size={15} strokeWidth={1.8} className="shrink-0" />{item.label}
              </Link>
            </li>;
          })}
        </ul>
      </div>
    ))}
  </nav>;
}

export function AdminSidebar({ role }: { role: string }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const isAdmin = role === "admin";
  const brand = <Link href="/admin" className="flex h-14 shrink-0 items-center gap-2.5 border-b border-white/10 px-5 text-white no-underline"><span className="flex h-7 w-7 items-center justify-center bg-emerald-300 text-sm font-black text-[#0b1f19]">B</span><span className="text-sm font-bold tracking-wide">BUNA <span className="font-normal text-white/60">Console</span></span></Link>;
  return <>
    <aside className="hidden w-60 shrink-0 bg-[#0b1f19] lg:block">
      <div className="sticky top-0 flex h-dvh flex-col">
        {brand}
        <div className="min-h-0 flex-1 overflow-y-auto"><SidebarLinks isAdmin={isAdmin} /></div>
        <p className="border-t border-white/10 px-5 py-3 text-[11px] text-white/50">Authorised staff only. Actions are recorded.</p>
      </div>
    </aside>
    <div className="bg-[#0b1f19] lg:hidden">
      <div className="flex items-center justify-between pr-3">
        {brand}
        <button type="button" onClick={() => setMobileOpen((v) => !v)} aria-expanded={mobileOpen} aria-controls="admin-mobile-navigation" className="inline-flex h-9 items-center gap-2 border border-white/25 px-3 text-sm font-semibold text-white">{mobileOpen ? <X size={16} /> : <ChevronDown size={16} />}{mobileOpen ? "Close" : "Menu"}</button>
      </div>
      {mobileOpen ? <div id="admin-mobile-navigation"><SidebarLinks isAdmin={isAdmin} onNavigate={() => setMobileOpen(false)} /></div> : null}
    </div>
  </>;
}

export function AdminTopbar({ role, name }: { role: string; name: string }) {
  const pathname = usePathname();
  const current = [...allItems].reverse().find((item) => isActive(pathname, item));
  return <div className="flex min-h-14 flex-wrap items-center justify-between gap-2 border-b border-line bg-surface px-4 py-2 sm:px-6">
    <p className="text-[13px] text-muted">{current?.group ?? "Console"} <span aria-hidden="true">/</span> <span className="font-semibold text-ink">{current?.label ?? "Overview"}</span></p>
    <div className="flex items-center gap-4 text-[13px]">
      <span className="text-muted">{name} · <span className="font-semibold uppercase tracking-wider text-ink">{role}</span></span>
      <Link href="/" className="border border-line px-3 py-1.5 font-semibold text-ink no-underline hover:bg-pale">Exit to site</Link>
    </div>
  </div>;
}
