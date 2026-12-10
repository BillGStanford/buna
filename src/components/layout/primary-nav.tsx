"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import {
  Briefcase, CalendarDays, ChevronDown, ChevronRight, Compass, Handshake, Info, Landmark, MessageSquare,
  Rocket, Sparkles, Trophy, Users, Wrench, type LucideIcon,
} from "lucide-react";
import { isNavActive, mainNav, type MenuColumn } from "@/config/nav-menu";
import { cn } from "@/lib/utils";

export const menuIcons: Record<MenuColumn["icon"], LucideIcon> = {
  rocket: Rocket, calendar: CalendarDays, users: Users, handshake: Handshake, briefcase: Briefcase, landmark: Landmark,
  message: MessageSquare, trophy: Trophy, compass: Compass, info: Info, wrench: Wrench, sparkles: Sparkles,
};

const pill =
  "inline-flex h-11 items-center gap-1.5 whitespace-nowrap rounded-2xl px-4 text-[15px] font-medium no-underline transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary";

/** Desktop navigation: pill items, each with a two-column mega menu (opens on hover or click). */
export function PrimaryNav() {
  const pathname = usePathname();
  const [open, setOpen] = useState<string | null>(null);
  const root = useRef<HTMLElement>(null);
  const closeTimer = useRef<number | undefined>(undefined);

  useEffect(() => setOpen(null), [pathname]);
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => { if (!root.current?.contains(e.target as Node)) setOpen(null); };
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(null); };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("mousedown", onDown); document.removeEventListener("keydown", onKey); };
  }, [open]);

  const enter = (label: string) => { window.clearTimeout(closeTimer.current); setOpen(label); };
  const leave = () => { closeTimer.current = window.setTimeout(() => setOpen(null), 160); };

  return (
    <nav ref={root} aria-label="Primary" className="hidden min-w-0 items-center gap-1 xl:flex">
      {mainNav.map((item) => {
        const active = isNavActive(item, pathname);
        const isOpen = open === item.label;
        if (!item.columns) {
          return (
            <Link key={item.label} href={item.href} aria-current={active ? "page" : undefined}
              className={cn(pill, active ? "bg-primary-mint text-primary-deep" : "text-ink hover:bg-pale")}>
              {item.label}
            </Link>
          );
        }
        const panelId = `nav-${item.label.toLowerCase()}`;
        return (
          <div key={item.label} className="relative" onMouseEnter={() => enter(item.label)} onMouseLeave={leave}>
            <button type="button" aria-expanded={isOpen} aria-controls={panelId}
              onClick={() => setOpen(isOpen ? null : item.label)}
              className={cn(pill, active || isOpen ? "bg-primary-mint text-primary-deep" : "text-ink hover:bg-pale")}>
              {item.label}
              <ChevronDown className={cn("h-4 w-4 transition-transform duration-200", isOpen && "rotate-180")} aria-hidden="true" />
            </button>
            {isOpen ? (
              <div id={panelId} className="absolute left-0 top-full z-[60] pt-2">
                <div className="nav-panel grid w-[32rem] grid-cols-2 gap-0 rounded-3xl border border-line bg-surface p-6 shadow-[0_24px_60px_rgba(16,40,31,0.14)]">
                  {item.columns.map((col, ci) => {
                    const Icon = menuIcons[col.icon];
                    return (
                      <div key={col.title} className={cn("min-w-0", ci === 0 ? "border-r border-line pr-6" : "pl-7")}>
                        <p className="flex items-center gap-2.5 text-[17px] font-semibold text-ink">
                          <Icon className="h-5 w-5 text-primary" aria-hidden="true" />{col.title}
                        </p>
                        <ul className="mt-3 space-y-0.5">
                          {col.links.map((link) => (
                            <li key={link.href + link.label}>
                              <Link href={link.href}
                                className={cn("group flex items-center justify-between rounded-lg py-1.5 text-[15px] no-underline transition-colors",
                                  link.accent ? "font-medium text-primary hover:text-primary-deep" : "text-muted hover:text-ink")}>
                                {link.label}
                                {ci === 0 ? <ChevronRight className="h-4 w-4 text-muted/70 transition-transform group-hover:translate-x-0.5" aria-hidden="true" /> : null}
                              </Link>
                            </li>
                          ))}
                        </ul>
                      </div>
                    );
                  })}
                </div>
              </div>
            ) : null}
          </div>
        );
      })}
    </nav>
  );
}
