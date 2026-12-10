"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronDown, Menu, Search, X } from "lucide-react";
import { buttonStyles } from "@/components/ui/button";
import { isNavActive, mainNav } from "@/config/nav-menu";
import { menuIcons } from "./primary-nav";
import { cn } from "@/lib/utils";

/** Small-screen menu: search, then each section as an expandable group with the same links as the desktop mega menus. */
export function MobileNav({ signedIn }: { signedIn: boolean }) {
  const [open, setOpen] = React.useState(false);
  const [section, setSection] = React.useState<string | null>(null);
  const pathname = usePathname();
  const panelId = React.useId();
  React.useEffect(() => { setOpen(false); }, [pathname]);
  React.useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <div className="xl:hidden">
      <button type="button" aria-expanded={open} aria-controls={panelId} aria-label={open ? "Close menu" : "Open menu"} onClick={() => setOpen((o) => !o)}
        className="inline-flex h-10 w-10 items-center justify-center rounded-full text-ink hover:bg-pale">
        {open ? <X className="h-5 w-5" aria-hidden="true" /> : <Menu className="h-5 w-5" aria-hidden="true" />}
      </button>
      {open ? (
        <div id={panelId} className="absolute inset-x-0 top-full max-h-[calc(100dvh-4.5rem)] overflow-y-auto border-b border-line bg-surface shadow-lg">
          <div className="container-page space-y-3 py-4">
            <form action="/startups" method="get" role="search" className="flex items-center gap-2 rounded-full bg-pale px-4 md:hidden">
              <Search className="h-4 w-4 text-muted" aria-hidden="true" />
              <label htmlFor="m-search" className="sr-only">Search startups and founders</label>
              <input id="m-search" name="q" type="search" placeholder="Search startups, founders..." className="h-11 min-w-0 flex-1 bg-transparent text-sm outline-none" />
            </form>
            <nav aria-label="Mobile" className="divide-y divide-line rounded-2xl border border-line">
              {mainNav.map((item) => {
                const active = isNavActive(item, pathname);
                if (!item.columns) {
                  return <Link key={item.label} href={item.href} aria-current={active ? "page" : undefined} className={cn("block px-4 py-3 text-[15px] font-medium no-underline", active ? "text-primary-deep" : "text-ink")}>{item.label}</Link>;
                }
                const expanded = section === item.label;
                return (
                  <div key={item.label}>
                    <button type="button" aria-expanded={expanded} onClick={() => setSection(expanded ? null : item.label)}
                      className={cn("flex w-full items-center justify-between px-4 py-3 text-left text-[15px] font-medium", active ? "text-primary-deep" : "text-ink")}>
                      {item.label}<ChevronDown className={cn("h-4 w-4 text-muted transition-transform", expanded && "rotate-180")} aria-hidden="true" />
                    </button>
                    {expanded ? (
                      <div className="grid gap-4 px-4 pb-4 sm:grid-cols-2">
                        {item.columns.map((col) => {
                          const Icon = menuIcons[col.icon];
                          return (
                            <div key={col.title}>
                              <p className="flex items-center gap-2 text-sm font-semibold text-ink"><Icon className="h-4 w-4 text-primary" aria-hidden="true" />{col.title}</p>
                              <ul className="mt-1.5">
                                {col.links.map((l) => <li key={l.href + l.label}><Link href={l.href} className={cn("block py-1.5 text-sm no-underline", l.accent ? "font-medium text-primary" : "text-muted hover:text-ink")}>{l.label}</Link></li>)}
                              </ul>
                            </div>
                          );
                        })}
                      </div>
                    ) : null}
                  </div>
                );
              })}
            </nav>
            {!signedIn ? (
              <div className="grid grid-cols-2 gap-2">
                <Link href="/login" className={buttonStyles("secondary", "md")}>Sign In</Link>
                <Link href="/signup" className={buttonStyles("primary", "md")}>Create Account</Link>
              </div>
            ) : null}
          </div>
        </div>
      ) : null}
    </div>
  );
}
