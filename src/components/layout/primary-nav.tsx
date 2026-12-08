"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useRef, useState } from "react";
import { BookOpen, Briefcase, ChevronDown, Handshake, Info, Trophy, Users, type LucideIcon } from "lucide-react";
import type { NavItem } from "@/config/site";

const directHrefs = ["/launches", "/leaderboard", "/startups", "/founders", "/investor"];
const moreHrefs = ["/opportunities", "/community", "/cofounders", "/ecosystem", "/about"];
const moreMeta: Record<string, { icon: LucideIcon; blurb: string }> = {
  "/opportunities": { icon: Briefcase, blurb: "Jobs, grants and programs" },
  "/community": { icon: Users, blurb: "Ask questions, share wins" },
  "/cofounders": { icon: Handshake, blurb: "Find someone to build with" },
  "/ecosystem": { icon: BookOpen, blurb: "Hubs, funds and programs" },
  "/about": { icon: Info, blurb: "Why Buna exists" },
};
const linkBase = "relative whitespace-nowrap rounded-full px-3 py-2 text-sm font-semibold no-underline transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary";

export function PrimaryNav({ items }: { items: NavItem[] }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const byHref = new Map(items.map((item) => [item.href, item]));
  const direct = directHrefs.map((href) => byHref.get(href)).filter((item): item is NavItem => Boolean(item));
  const more = moreHrefs.map((href) => byHref.get(href)).filter((item): item is NavItem => Boolean(item));
  const active = (href: string) => pathname === href || pathname.startsWith(href + "/");
  const moreActive = more.some((item) => active(item.href));
  const tone = (on: boolean) => (on ? "bg-primary-mint text-primary-deep" : "text-ink hover:bg-pale");

  return (
    <nav aria-label="Primary" className="hidden items-center gap-0.5 xl:flex">
      {direct.map((item) => (
        <Link key={item.href} href={item.href} aria-current={active(item.href) ? "page" : undefined} className={`${linkBase} ${tone(active(item.href))}`}>
          {item.href === "/leaderboard" ? <Trophy className="mr-1.5 -mt-0.5 inline h-3.5 w-3.5 text-amber-500" aria-hidden="true" /> : null}{item.label}
        </Link>
      ))}
      {more.length ? (
        <div className="relative" ref={root}
          onBlur={(event) => { if (!root.current?.contains(event.relatedTarget as Node | null)) setOpen(false); }}
          onKeyDown={(event) => { if (event.key === "Escape") setOpen(false); }}>
          <button type="button" aria-haspopup="true" aria-expanded={open} onClick={() => setOpen((v) => !v)} className={`${linkBase} inline-flex items-center gap-1 ${tone(moreActive || open)}`}>
            More <ChevronDown className={`h-3.5 w-3.5 transition-transform ${open ? "rotate-180" : ""}`} aria-hidden="true" />
          </button>
          {open ? (
            <div className="absolute right-0 top-full z-50 mt-2 w-72 rounded-2xl border border-line bg-surface p-2 shadow-xl">
              {more.map((item) => {
                const meta = moreMeta[item.href];
                const Icon = meta?.icon;
                return (
                  <Link key={item.href} href={item.href} onClick={() => setOpen(false)} aria-current={active(item.href) ? "page" : undefined}
                    className={`flex items-center gap-3 rounded-xl px-3 py-2.5 no-underline transition-colors ${active(item.href) ? "bg-primary-mint" : "hover:bg-pale"}`}>
                    {Icon ? <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary-mint text-primary-deep"><Icon className="h-4 w-4" aria-hidden="true" /></span> : null}
                    <span><span className="block text-sm font-semibold text-ink">{item.label}</span>{meta ? <span className="block text-xs text-muted">{meta.blurb}</span> : null}</span>
                  </Link>
                );
              })}
            </div>
          ) : null}
        </div>
      ) : null}
    </nav>
  );
}
