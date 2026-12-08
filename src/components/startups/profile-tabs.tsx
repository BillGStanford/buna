"use client";
import { useEffect, useState } from "react";

/** Sticky section tabs that highlight as you scroll and hide tabs whose section isn't on the page. */
export function ProfileTabs({ items }: { items: { id: string; label: string }[] }) {
  const [present, setPresent] = useState(items);
  const [active, setActive] = useState(items[0]?.id ?? "");
  useEffect(() => {
    const found = items.filter((i) => document.getElementById(i.id));
    setPresent(found);
    const io = new IntersectionObserver((entries) => { for (const e of entries) if (e.isIntersecting) setActive(e.target.id); }, { rootMargin: "-25% 0px -65% 0px" });
    found.forEach((i) => { const el = document.getElementById(i.id); if (el) io.observe(el); });
    return () => io.disconnect();
  }, [items]);
  return (
    <nav aria-label="Startup profile sections" className="sticky top-16 z-30 border-b border-line bg-[#0b1210]/95 backdrop-blur">
      <div className="container-page flex gap-1 overflow-x-auto py-2">
        {present.map((i) => <a key={i.id} href={`#${i.id}`} aria-current={active === i.id ? "true" : undefined} className={`shrink-0 rounded-full px-4 py-1.5 text-sm font-semibold no-underline transition-colors ${active === i.id ? "tab-active" : "text-muted hover:text-ink"}`}>{i.label}</a>)}
      </div>
    </nav>
  );
}
