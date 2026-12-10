"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useRef, useState } from "react";
import { Briefcase, Building2, ChevronDown, Handshake, Info, Trophy, Users, type LucideIcon } from "lucide-react";
import type { NavItem } from "@/config/site";

const directHrefs = ["/launches", "/startups", "/founders", "/investor"];
const moreHrefs = ["/leaderboard", "/community", "/opportunities", "/cofounders", "/ecosystem", "/about"];
const moreMeta: Record<string, { icon: LucideIcon; blurb: string }> = {
  "/leaderboard": { icon: Trophy, blurb: "See the most active members and startups" },
  "/community": { icon: Users, blurb: "Join conversations across the community" },
  "/opportunities": { icon: Briefcase, blurb: "Jobs, grants and programs" },
  "/cofounders": { icon: Handshake, blurb: "Find someone to build with" },
  "/ecosystem": { icon: Building2, blurb: "Explore hubs, funds and organizations" },
  "/about": { icon: Info, blurb: "Learn about Buna" },
};

const linkBase = "inline-flex min-h-10 items-center whitespace-nowrap rounded-lg px-3 text-[13px] font-semibold no-underline transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary";

export function PrimaryNav({ items }: { items: NavItem[] }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const byHref = new Map(items.map((item) => [item.href, item]));
  const direct = directHrefs.map((href) => byHref.get(href)).filter((item): item is NavItem => Boolean(item));
  const more = moreHrefs.map((href) => byHref.get(href)).filter((item): item is NavItem => Boolean(item));
  const active = (href: string) => pathname === href || pathname.startsWith(href + "/");
  const moreActive = more.some((item) => active(item.href));

  return (
    <nav aria-label="Primary" className="hidden min-w-0 items-center justify-center gap-1 xl:flex">
      {direct.map((item) => (
        <Link key={item.href} href={item.href} aria-current={active(item.href) ? "page" : undefined}
          className={linkBase + " " + (active(item.href) ? "bg-primary-mint text-primary-deep" : "text-ink hover:bg-pale")}>
          {item.label}
        </Link>
      ))}
      {more.length > 0 && (
        <div ref={root} className="relative"
          onBlur={(event) => { if (!root.current?.contains(event.relatedTarget as Node | null)) setOpen(false); }}
          onKeyDown={(event) => { if (event.key === "Escape") setOpen(false); }}>
          <button type="button" aria-haspopup="true" aria-expanded={open}
            onClick={() => setOpen((value) => !value)}
            className={linkBase + " gap-1.5 " + (moreActive || open ? "bg-primary-mint text-primary-deep" : "text-ink hover:bg-pale")}>
            More <ChevronDown className={"h-3.5 w-3.5 text-muted transition-transform duration-200 " + (open ? "rotate-180" : "")} aria-hidden="true" />
          </button>
          {open && (
            <div className="absolute left-1/2 top-full z-[60] mt-3 w-[min(34rem,calc(100vw-2rem))] -translate-x-1/2 rounded-2xl border border-line bg-surface p-3 shadow-[0_18px_50px_rgba(23,43,36,0.16)] ring-1 ring-black/[0.03]">
              <div className="mb-2 flex items-center justify-between px-2 pb-2">
                <div>
                  <p className="text-sm font-semibold text-ink">Explore Buna</p>
                  <p className="mt-0.5 text-xs text-muted">More ways to discover and connect</p>
                </div>
                <span className="rounded-full bg-primary-pale px-2.5 py-1 text-[11px] font-semibold text-primary-deep">Explore</span>
              </div>
              <div className="grid grid-cols-2 gap-1">
                {more.map((item) => {
                  const meta = moreMeta[item.href] ?? { icon: Info, blurb: "" };
                  const Icon = meta.icon;
                  const selected = active(item.href);
                  return (
                    <Link key={item.href} href={item.href} onClick={() => setOpen(false)}
                      aria-current={selected ? "page" : undefined}
                      className={"group flex min-w-0 items-start gap-3 rounded-xl p-3 no-underline transition-colors " + (selected ? "bg-primary-mint" : "hover:bg-pale")}>
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-line bg-surface text-primary transition-colors group-hover:border-primary/20 group-hover:bg-primary-mint">
                        <Icon className="h-4 w-4" aria-hidden="true" />
                      </span>
                      <span className="min-w-0 pt-0.5">
                        <span className="block text-sm font-semibold text-ink">{item.label}</span>
                        <span className="mt-0.5 block text-xs leading-5 text-muted">{meta.blurb}</span>
                      </span>
                    </Link>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}
    </nav>
  );
}
