"use client";

import * as React from "react";
import { Check, ChevronDown } from "lucide-react";
import { LANG_COOKIE, LANGS, LANGUAGE_OPTIONS, type Lang } from "@/lib/i18n/config";
import { cn } from "@/lib/utils";

/** Inline SVG flags: crisp at any size, no network request, identical in light and dark themes. */
function Flag({ flag, className }: { flag: "gb" | "et"; className?: string }) {
  const id = React.useId().replace(/:/g, "");
  if (flag === "et") {
    return (
      <svg viewBox="0 0 24 16" className={cn("h-4 w-6 shrink-0 rounded-[3px] ring-1 ring-black/10", className)} aria-hidden="true" focusable="false">
        <rect width="24" height="16" fill="#DA121A" />
        <rect width="24" height="10.67" fill="#FCDD09" />
        <rect width="24" height="5.33" fill="#078930" />
        <circle cx="12" cy="8" r="3.6" fill="#0F47AF" />
        <path d="M12,5.5 L13.47,10.02 L9.62,7.23 L14.38,7.23 L10.53,10.02Z" fill="none" stroke="#FCDD09" strokeWidth="0.6" strokeLinejoin="round" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 60 40" className={cn("h-4 w-6 shrink-0 rounded-[3px] ring-1 ring-black/10", className)} aria-hidden="true" focusable="false" preserveAspectRatio="xMidYMid slice">
      <clipPath id={`${id}s`}><rect width="60" height="40" /></clipPath>
      <clipPath id={`${id}t`}><path d="M30,20 h30 v20 z v20 h-30 z h-30 v-20 z v-20 h30 z" /></clipPath>
      <g clipPath={`url(#${id}s)`}>
        <rect width="60" height="40" fill="#012169" />
        <path d="M0,0 L60,40 M60,0 L0,40" stroke="#fff" strokeWidth="8" />
        <path d="M0,0 L60,40 M60,0 L0,40" clipPath={`url(#${id}t)`} stroke="#C8102E" strokeWidth="5" />
        <path d="M30,0 v40 M0,20 h60" stroke="#fff" strokeWidth="12" />
        <path d="M30,0 v40 M0,20 h60" stroke="#C8102E" strokeWidth="7" />
      </g>
    </svg>
  );
}

/**
 * Navbar language picker. Each language is written in its own script ("English", "አማርኛ") in
 * every mode, so people can always find theirs. The choice is a cookie, so the server renders the
 * right <html lang> and the choice follows the visitor across pages and visits.
 */
export function LanguageSwitcher({ initial, compact = false }: { initial: Lang; compact?: boolean }) {
  const [open, setOpen] = React.useState(false);
  const [lang, setLang] = React.useState<Lang>(initial);
  const wrapRef = React.useRef<HTMLDivElement>(null);
  const buttonRef = React.useRef<HTMLButtonElement>(null);
  const listId = React.useId();
  const current = LANGUAGE_OPTIONS[lang];

  React.useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => { if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) setOpen(false); };
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") { setOpen(false); buttonRef.current?.focus(); } };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("mousedown", onDown); document.removeEventListener("keydown", onKey); };
  }, [open]);

  function choose(next: Lang) {
    setOpen(false);
    if (next === lang) return;
    setLang(next);
    document.cookie = `${LANG_COOKIE}=${next}; path=/; max-age=31536000; samesite=lax`;
    // A full reload lets the server render the page in the new language (lang attribute, fonts,
    // and English restored exactly when switching back).
    window.location.reload();
  }

  return (
    <div ref={wrapRef} className="relative" translate="no">
      <button
        ref={buttonRef}
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={listId}
        aria-label={`Language: ${current.endonym}`}
        title="Language · ቋንቋ"
        onClick={() => setOpen((o) => !o)}
        className={cn("inline-flex h-10 items-center gap-1.5 rounded-full text-sm font-semibold text-ink hover:bg-pale focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary", compact ? "px-2" : "border border-line px-2.5")}
      >
        <Flag flag={current.flag} />
        {compact ? null : <span lang={current.htmlLang} className="hidden sm:inline">{current.endonym}</span>}
        {compact ? null : <span lang={current.htmlLang} className="sm:hidden">{current.short}</span>}
        <ChevronDown className={cn("h-3.5 w-3.5 text-muted transition-transform", open && "rotate-180")} aria-hidden="true" />
      </button>
      {open ? (
        <div id={listId} role="menu" aria-label="Language · ቋንቋ" className="absolute right-0 z-50 mt-2 w-48 rounded-lg border border-line bg-surface p-1.5 shadow-md">
          {LANGS.map((code) => {
            const option = LANGUAGE_OPTIONS[code];
            const active = code === lang;
            return (
              <button
                key={code}
                type="button"
                role="menuitemradio"
                aria-checked={active}
                lang={option.htmlLang}
                onClick={() => choose(code)}
                className={cn(
                  "flex w-full items-center gap-2.5 rounded-md px-3 py-2 text-left text-sm text-ink hover:bg-primary-mint",
                  active && "bg-primary-pale font-semibold text-primary-deep",
                )}
              >
                <Flag flag={option.flag} />
                <span className="flex-1">{option.endonym}</span>
                {active ? <Check className="h-4 w-4" aria-hidden="true" /> : null}
              </button>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}
