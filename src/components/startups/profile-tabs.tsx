"use client";
import { useEffect, useState } from "react";
import { BarChart3, Briefcase, Clock3, Contact, FileText, LayoutGrid, MessageCircle, Package, Rocket, Users } from "lucide-react";

const ICONS = { overview: LayoutGrid, updates: FileText, discussion: MessageCircle, team: Users, analytics: BarChart3, products: Package, funding: Briefcase, contact: Contact, launches: Rocket, activity: Clock3 } as const;
export type ProfileTabIcon = keyof typeof ICONS;
export type ProfileTabItem = { id: string; label: string; icon?: ProfileTabIcon; href?: string };

/**
 * Sticky underline tabs (profile mockup). Tabs jump to sections on the page, highlight as you scroll and hide
 * tabs whose section isn't rendered. A tab with `href` is a plain link (e.g. Analytics → dashboard).
 */
export function ProfileTabs({ items, label = "Profile sections" }: { items: ProfileTabItem[]; label?: string }) {
  const [present, setPresent] = useState(items);
  const [active, setActive] = useState(items[0]?.id ?? "");
  useEffect(() => {
    const found = items.filter((i) => i.href || document.getElementById(i.id));
    setPresent(found);
    const io = new IntersectionObserver((entries) => { for (const e of entries) if (e.isIntersecting) setActive(e.target.id); }, { rootMargin: "-25% 0px -65% 0px" });
    found.forEach((i) => { const el = i.href ? null : document.getElementById(i.id); if (el) io.observe(el); });
    return () => io.disconnect();
  }, [items]);
  return (
    <nav aria-label={label} className="sticky top-16 z-30 -mx-4 bg-canvas/90 px-4 backdrop-blur sm:mx-0 sm:px-0">
      <div className="flex gap-1 overflow-x-auto border-b border-line [scrollbar-width:none]">
        {present.map((i) => {
          const Icon = i.icon ? ICONS[i.icon] : null;
          const on = !i.href && active === i.id;
          return (
            <a key={i.id} href={i.href ?? `#${i.id}`} aria-current={on ? "true" : undefined}
              className={`profile-tab inline-flex shrink-0 items-center gap-2 rounded-t-xl px-4 py-3.5 text-[15px] font-semibold no-underline transition-colors ${on ? "bg-primary-pale text-primary-deep dark:text-primary" : "text-ink/80 hover:text-ink"}`}>
              {Icon ? <Icon className={`h-[18px] w-[18px] ${on ? "text-primary" : "text-ink/70"}`} aria-hidden="true" /> : null}{i.label}
            </a>
          );
        })}
      </div>
    </nav>
  );
}
