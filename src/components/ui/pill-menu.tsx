"use client";

import * as React from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";
import { pillClass } from "./pill";


/** Pill-shaped disclosure menu (By Country, More, Filters). Closes on Escape, outside click or when a link inside is chosen. */
export function PillMenu({ label, icon, active = false, children, align = "left", panelClassName, defaultOpen = false }: {
  label: React.ReactNode; icon?: React.ReactNode; active?: boolean; children: React.ReactNode; align?: "left" | "right"; panelClassName?: string; defaultOpen?: boolean;
}) {
  const [open, setOpen] = React.useState(defaultOpen);
  const wrap = React.useRef<HTMLDivElement>(null);
  const btn = React.useRef<HTMLButtonElement>(null);
  const id = React.useId();
  React.useEffect(() => {
    if (!open) return;
    const down = (e: MouseEvent) => { if (wrap.current && !wrap.current.contains(e.target as Node)) setOpen(false); };
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") { setOpen(false); btn.current?.focus(); } };
    document.addEventListener("mousedown", down);
    document.addEventListener("keydown", key);
    return () => { document.removeEventListener("mousedown", down); document.removeEventListener("keydown", key); };
  }, [open]);
  return (
    <div ref={wrap} className="relative">
      <button ref={btn} type="button" aria-expanded={open} aria-controls={id} onClick={() => setOpen((o) => !o)} className={pillClass(active)}>
        {icon}{label}<ChevronDown className={cn("h-4 w-4 transition", open && "rotate-180")} aria-hidden="true" />
      </button>
      {open ? (
        <div id={id} onClick={(e) => { if ((e.target as HTMLElement).closest("a")) setOpen(false); }}
          className={cn("absolute z-40 mt-2 rounded-2xl border border-line bg-surface p-2 shadow-[0_24px_60px_-20px_rgb(16_24_20/0.35)]", align === "right" ? "right-0" : "left-0", panelClassName ?? "w-64")}>
          {children}
        </div>
      ) : null}
    </div>
  );
}
