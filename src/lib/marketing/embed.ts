import { LANG_INFO, MARKETING_FORMATS, marketingImagePath, type MarketingKind, type MarketingLang, type MarketingTheme } from "./constants";

/** Page path of a startup or launch on Buna. */
export const pagePath = (kind: MarketingKind, slug: string) => `/${kind}/${slug}`;

/** Attribution that the existing platform analytics already understands (utm_source, utm_campaign). */
export function trackedPageUrl(site: string, kind: MarketingKind, slug: string, source: "buna_badge" | "buna_share", campaign: string): string {
  const q = new URLSearchParams({ utm_source: source, utm_campaign: campaign });
  return `${site}${pagePath(kind, slug)}?${q.toString()}`;
}

const escapeAttr = (s: string) => s.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const escapeMdAlt = (s: string) => s.replace(/[[\]\\]/g, "\\$&");

export function badgeAlt(kind: MarketingKind, name: string, lang: MarketingLang, upcoming = false): string {
  if (lang === "am") return kind === "startups" ? `${name} በቡና ላይ ይገኛል` : upcoming ? `${name} በቡና ላይ ሊጀመር ነው` : `${name} በቡና ላይ ተጀመረ`;
  return kind === "startups" ? `${name} on Buna` : upcoming ? `${name} is launching on Buna` : `${name} launched on Buna`;
}

type EmbedInput = { site: string; kind: MarketingKind; slug: string; name: string; lang: MarketingLang; theme: MarketingTheme; upcoming?: boolean };

/**
 * Copy-paste HTML for a startup's own website. The link is a normal followable link on purpose:
 * every embed is a backlink to the startup's Buna page. The image carries explicit width/height so
 * pages do not shift while it loads, and a descriptive alt text for accessibility and SEO.
 */
export function embedHtml({ site, kind, slug, name, lang, theme, upcoming }: EmbedInput): string {
  const { width, height } = MARKETING_FORMATS.badge;
  const src = `${site}${marketingImagePath(kind, slug, { format: "badge", lang, theme })}`;
  const href = trackedPageUrl(site, kind, slug, "buna_badge", "embed");
  const alt = escapeAttr(badgeAlt(kind, name, lang, upcoming));
  return `<a href="${escapeAttr(href)}" target="_blank" rel="noopener">\n  <img src="${escapeAttr(src)}" alt="${alt}" width="${width / 2}" height="${height / 2}" loading="lazy"${lang === "am" ? ` lang="${LANG_INFO.am.htmlLang}"` : ""}>\n</a>`;
}

export function embedMarkdown({ site, kind, slug, name, lang, theme, upcoming }: EmbedInput): string {
  const src = `${site}${marketingImagePath(kind, slug, { format: "badge", lang, theme })}`;
  const href = trackedPageUrl(site, kind, slug, "buna_badge", "embed");
  return `[![${escapeMdAlt(badgeAlt(kind, name, lang, upcoming))}](${src})](${href})`;
}
