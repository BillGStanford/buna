import { REFERRAL_CODE_RE } from "../share";
/**
 * Shared vocabulary for Buna's marketing images: the share frames, the embeddable badge and the
 * social/SEO preview card. Everything here is pure (no server imports) so the client dialog,
 * the API route and the tests all agree on the same values.
 */

export const MARKETING_KINDS = ["startups", "launches"] as const;
export type MarketingKind = (typeof MARKETING_KINDS)[number];

export const MARKETING_LANGS = ["en", "am"] as const;
export type MarketingLang = (typeof MARKETING_LANGS)[number];

export const MARKETING_THEMES = ["green", "light", "dark"] as const;
export type MarketingTheme = (typeof MARKETING_THEMES)[number];

/** Pixel sizes. `story` keeps its content inside the Instagram/TikTok/WhatsApp UI safe zone. */
export const MARKETING_FORMATS = {
  card: { width: 1200, height: 630 },
  square: { width: 1080, height: 1080 },
  story: { width: 1080, height: 1920 },
  badge: { width: 720, height: 200 },
} as const;
export type MarketingFormat = keyof typeof MARKETING_FORMATS;

/** Formats people download and post. The badge is a separate "embed on your website" flow. */
export const SHARE_FORMATS = ["square", "story", "card"] as const satisfies readonly MarketingFormat[];

export const FORMAT_INFO: Record<(typeof SHARE_FORMATS)[number], { label: string; hint: string }> = {
  square: { label: "Square", hint: "1080 × 1080 · Instagram, LinkedIn, Facebook, Telegram" },
  story: { label: "Story", hint: "1080 × 1920 · Stories, Reels, TikTok, WhatsApp Status" },
  card: { label: "Landscape", hint: "1200 × 630 · X, LinkedIn and Facebook link posts" },
};

export const THEME_INFO: Record<MarketingTheme, { label: string; swatch: string }> = {
  green: { label: "Buna green", swatch: "#087F5B" },
  light: { label: "Light", swatch: "#E7F7EF" },
  dark: { label: "Dark", swatch: "#06241B" },
};

export const LANG_INFO: Record<MarketingLang, { label: string; htmlLang: string }> = {
  en: { label: "English", htmlLang: "en" },
  am: { label: "አማርኛ", htmlLang: "am" },
};

export const MARKETING_SLUG_RE = /^[a-z0-9]+(-[a-z0-9]+)*$/;
export const MARKETING_SLUG_MAX = 120;

export type MarketingOptions = { format: MarketingFormat; lang: MarketingLang; theme: MarketingTheme; /** Sharer's referral code, printed on share images. */ ref?: string };
export const DEFAULT_MARKETING_OPTIONS: MarketingOptions = { format: "card", lang: "en", theme: "green" };

const isOneOf = <T extends string>(list: readonly T[], v: string): v is T => (list as readonly string[]).includes(v);

export const isMarketingKind = (v: string): v is MarketingKind => isOneOf(MARKETING_KINDS, v);
export const isMarketingSlug = (v: string) => v.length > 0 && v.length <= MARKETING_SLUG_MAX && MARKETING_SLUG_RE.test(v);

const ALLOWED_QUERY_KEYS = new Set(["format", "lang", "theme", "download", "ref"]);

export type ParsedMarketingQuery = { ok: true; options: MarketingOptions; download: boolean } | { ok: false; error: string };

/**
 * Strict on purpose: an unknown value or parameter is a 400, not a silent default. Image renders are
 * CPU work and CDN-cached per URL, so the set of valid URLs for one startup must stay small and finite.
 */
export function parseMarketingQuery(params: URLSearchParams): ParsedMarketingQuery {
  for (const key of params.keys()) {
    if (!ALLOWED_QUERY_KEYS.has(key)) return { ok: false, error: `Unknown parameter "${key.slice(0, 24)}".` };
  }
  const format = params.get("format") ?? DEFAULT_MARKETING_OPTIONS.format;
  const lang = params.get("lang") ?? DEFAULT_MARKETING_OPTIONS.lang;
  const theme = params.get("theme") ?? DEFAULT_MARKETING_OPTIONS.theme;
  if (!(format in MARKETING_FORMATS)) return { ok: false, error: "format must be card, square, story or badge." };
  if (!isOneOf(MARKETING_LANGS, lang)) return { ok: false, error: "lang must be en or am." };
  if (!isOneOf(MARKETING_THEMES, theme)) return { ok: false, error: "theme must be green, light or dark." };
  const download = params.get("download");
  if (download !== null && download !== "1") return { ok: false, error: "download must be 1 when present." };
  const ref = params.get("ref");
  if (ref !== null && (!REFERRAL_CODE_RE.test(ref) || format === "badge")) return { ok: false, error: "ref must be a referral code on a share image." };
  return { ok: true, options: { format: format as MarketingFormat, lang, theme, ...(ref ? { ref } : {}) }, download: download === "1" };
}

/** Stable, public URL of a rendered image. Embedded badges depend on this path never changing. */
export function marketingImagePath(kind: MarketingKind, slug: string, options: Partial<MarketingOptions> & { download?: boolean } = {}): string {
  const o = { ...DEFAULT_MARKETING_OPTIONS, ...options };
  const q = new URLSearchParams({ format: o.format, lang: o.lang, theme: o.theme });
  if (o.ref && o.format !== "badge") q.set("ref", o.ref);
  if (options.download) q.set("download", "1");
  return `/api/marketing/${kind}/${slug}?${q.toString()}`;
}

export function marketingFilename(kind: MarketingKind, slug: string, options: MarketingOptions): string {
  const what = kind === "startups" ? "startup" : "launch";
  return `buna-${what}-${slug}-${options.format}-${options.lang}-${options.theme}.png`.slice(0, 160);
}
