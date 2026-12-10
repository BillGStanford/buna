/**
 * Site language. English is the source language of every string in the codebase; Amharic is
 * produced at runtime by the page translator (hand-written glossary first, then machine
 * translation cached in public.site_translations, where staff can correct it).
 */
export const LANG_COOKIE = "buna-lang";
export type Lang = "en" | "am";
export const LANGS: readonly Lang[] = ["en", "am"] as const;

export const parseLang = (v: string | undefined | null): Lang => (v === "am" ? "am" : "en");

/**
 * Each language is always shown in its OWN script (an endonym), whatever the current UI language,
 * so a reader can always find their language: "English" and "አማርኛ".
 */
export const LANGUAGE_OPTIONS: Record<Lang, { endonym: string; short: string; flag: "gb" | "et"; htmlLang: string }> = {
  en: { endonym: "English", short: "EN", flag: "gb", htmlLang: "en" },
  am: { endonym: "አማርኛ", short: "አማ", flag: "et", htmlLang: "am" },
};

/** Bump when the glossary changes in a way that should invalidate browsers' local caches. */
export const TRANSLATION_CACHE_VERSION = 1;
