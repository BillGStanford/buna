"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

export function SubNav({ items, label }: { items: { label: string; href: string; exact?: boolean }[]; label: string }) {
  const pathname = usePathname();
  return (
    <nav aria-label={label} className="flex gap-1.5 overflow-x-auto py-1 sm:flex-wrap">
      {items.map((item) => {
        const active = item.exact ? pathname === item.href : pathname.startsWith(item.href);
        return (
          <Link key={item.href} href={item.href} aria-current={active ? "page" : undefined}
            className={cn("whitespace-nowrap rounded-full border px-3.5 py-1.5 text-sm font-semibold no-underline",
              active ? "border-ink bg-ink text-white" : "border-line text-muted hover:border-primary hover:text-ink")}>
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
