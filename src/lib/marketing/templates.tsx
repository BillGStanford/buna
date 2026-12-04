import type { CSSProperties } from "react";
import { pagePath } from "./embed";
import { frameFacts, type FrameFacts } from "./chips";
import { copyFor } from "./copy";
import type { MarketingFormat, MarketingLang, MarketingOptions, MarketingTheme } from "./constants";
import type { MarketingData } from "./types";

/**
 * Image templates (rendered by satori through next/og). Satori understands a CSS subset: every
 * element that has more than one child must be display:flex, and there is no remote CSS.
 */

type Tokens = {
  bg: string; text: string; sub: string; chipBg: string; chipText: string; pillBg: string; pillText: string;
  logoBg: string; urlBg: string; urlText: string; border: string; markBg: string; markFg: string; decor: string; check: string;
};

const THEMES: Record<MarketingTheme, Tokens> = {
  green: {
    bg: "linear-gradient(135deg, #075B43 0%, #087F5B 60%, #15966B 100%)", text: "#FFFFFF", sub: "#D5F2E4",
    chipBg: "#FFFFFF", chipText: "#075B43", pillBg: "rgba(255,255,255,0.18)", pillText: "#FFFFFF", logoBg: "#FFFFFF",
    urlBg: "#FFFFFF", urlText: "#075B43", border: "rgba(255,255,255,0.28)", markBg: "#FFFFFF", markFg: "#087F5B", decor: "#FFFFFF", check: "#087F5B",
  },
  light: {
    bg: "linear-gradient(160deg, #F2FBF6 0%, #FFFFFF 55%, #E2F5EB 100%)", text: "#0B2A20", sub: "#3C5E52",
    chipBg: "#E2F5EB", chipText: "#075B43", pillBg: "#087F5B", pillText: "#FFFFFF", logoBg: "#FFFFFF",
    urlBg: "#075B43", urlText: "#FFFFFF", border: "#C9E6D8", markBg: "#087F5B", markFg: "#FFFFFF", decor: "#087F5B", check: "#087F5B",
  },
  dark: {
    bg: "linear-gradient(160deg, #04150F 0%, #08261C 60%, #0B3A2A 100%)", text: "#FFFFFF", sub: "#A9D8C5",
    chipBg: "rgba(255,255,255,0.10)", chipText: "#D5F2E4", pillBg: "#15966B", pillText: "#FFFFFF", logoBg: "#FFFFFF",
    urlBg: "#15966B", urlText: "#FFFFFF", border: "rgba(255,255,255,0.18)", markBg: "#15966B", markFg: "#FFFFFF", decor: "#15966B", check: "#3DD6A0",
  },
};

const FONT = "Inter, Noto Sans Ethiopic";

function Mark({ size, bg, fg }: { size: number; bg: string; fg: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32">
      <rect width="32" height="32" rx="8" fill={bg} />
      <g transform="rotate(35 16 16)">
        <ellipse cx="16" cy="16" rx="6.6" ry="10" fill={fg} />
        <path d="M16 6.6c-3.6 4.6 3.6 9.2 0 14.4" stroke={bg} strokeWidth="1.9" strokeLinecap="round" fill="none" />
      </g>
    </svg>
  );
}

/** Oversized, faint coffee bean in a corner: Buna's recognisable brand motif. */
function Bean({ size, color, crease, style }: { size: number; color: string; crease: string; style: CSSProperties }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" style={{ position: "absolute", opacity: 0.1, ...style }}>
      <g transform="rotate(35 16 16)">
        <ellipse cx="16" cy="16" rx="6.6" ry="10" fill={color} />
        <path d="M16 6.6c-3.6 4.6 3.6 9.2 0 14.4" stroke={crease} strokeWidth="1.2" strokeLinecap="round" fill="none" />
      </g>
    </svg>
  );
}

function Check({ size, color }: { size: number; color: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24">
      <circle cx="12" cy="12" r="11" fill={color} opacity="0.18" />
      <path d="M6.2 12.6l3.7 3.7 7.9-8.4" stroke={color} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" fill="none" />
    </svg>
  );
}

function LogoBox({ data, size, t }: { data: MarketingData; size: number; t: Tokens }) {
  const radius = Math.round(size * 0.22);
  const base: CSSProperties = { display: "flex", alignItems: "center", justifyContent: "center", width: size, height: size, borderRadius: radius, background: t.logoBg, overflow: "hidden", flexShrink: 0, border: `3px solid ${t.border}` };
  if (data.logoDataUri) {
    const inner = Math.round(size * 0.78);
    return (
      <div style={base}>
        {/* eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text */}
        <img src={data.logoDataUri} width={inner} height={inner} style={{ objectFit: "contain" }} />
      </div>
    );
  }
  return (
    <div style={{ ...base, background: "#E2F5EB", color: "#075B43", fontSize: Math.round(size * 0.46), fontWeight: 800 }}>
      {(data.name.trim().charAt(0) || "B").toUpperCase()}
    </div>
  );
}

const clampStr = (s: string, n: number) => (s.length > n ? `${s.slice(0, n - 1).trimEnd()}…` : s);

function nameSize(name: string, base: number): number {
  const n = name.length;
  return Math.round(n > 40 ? base * 0.58 : n > 28 ? base * 0.72 : n > 18 ? base * 0.88 : base);
}

type Layout = { pad: string; logo: number; nameBase: number; tag: number; chip: number; pill: number; brand: number; mark: number; cta: number; url: number; centered: boolean };
const LAYOUTS: Record<"card" | "square" | "story", Layout> = {
  card: { pad: "52px 64px", logo: 148, nameBase: 76, tag: 32, chip: 24, pill: 23, brand: 36, mark: 56, cta: 24, url: 25, centered: false },
  square: { pad: "72px 76px", logo: 230, nameBase: 104, tag: 42, chip: 31, pill: 28, brand: 46, mark: 70, cta: 30, url: 32, centered: true },
  // Instagram/TikTok/WhatsApp cover ~250px at the top and ~330px at the bottom of a story, so keep content inside.
  story: { pad: "250px 84px 340px", logo: 330, nameBase: 124, tag: 52, chip: 37, pill: 33, brand: 54, mark: 84, cta: 38, url: 38, centered: true },
};

function Chips({ facts, L, t, centered }: { facts: FrameFacts & { verifiedLabel: string }; L: Layout; t: Tokens; centered: boolean }) {
  const chipStyle: CSSProperties = { display: "flex", alignItems: "center", gap: 10, fontSize: L.chip, fontWeight: 700, padding: `${Math.round(L.chip * 0.3)}px ${Math.round(L.chip * 0.75)}px`, borderRadius: 999, background: t.chipBg, color: t.chipText };
  return (
    <div style={{ display: "flex", flexWrap: "wrap", gap: Math.round(L.chip * 0.5), justifyContent: centered ? "center" : "flex-start" }}>
      {facts.verified ? (
        <div style={chipStyle}>
          <Check size={Math.round(L.chip * 1.05)} color={t.check} />
          <div style={{ display: "flex" }}>{facts.verifiedLabel}</div>
        </div>
      ) : null}
      {facts.chips.map((c) => (
        <div key={c} style={chipStyle}>{c}</div>
      ))}
    </div>
  );
}

function ShareFrame({ data, options, siteHost, format }: { data: MarketingData; options: MarketingOptions; siteHost: string; format: "card" | "square" | "story" }) {
  const { lang, theme } = options;
  const t = THEMES[theme];
  const L = LAYOUTS[format];
  const base = frameFacts(data, lang);
  const facts = { ...base, verifiedLabel: copyFor(lang).verified };
  const am0 = lang === "am";
  const cta = options.ref ? (am0 ? `በኮድ ${options.ref} ቡናን ይቀላቀሉ` : `Join Buna with my code ${options.ref}`) : copyFor(lang).cta;
  const am = lang === "am";
  const name = clampStr(data.name, 60);
  const displayUrl = clampStr(`${siteHost}${pagePath(data.kind, data.slug)}`, 46);
  const urlSize = displayUrl.length > 34 ? Math.round(L.url * 0.82) : L.url;
  const lh = am ? 1.3 : 1.08;
  const logoSize = Math.round(L.logo * (name.length > 40 ? 0.68 : name.length > 28 ? 0.84 : 1));
  const tagCap = format === "card" ? 100 : format === "square" ? 110 : 120;

  const brand = (
    <div style={{ display: "flex", alignItems: "center", gap: Math.round(L.mark * 0.28) }}>
      <Mark size={L.mark} bg={t.markBg} fg={t.markFg} />
      <div style={{ display: "flex", fontSize: L.brand, fontWeight: 800, letterSpacing: -1 }}>Buna</div>
    </div>
  );
  const pill = (
    <div style={{ display: "flex", fontSize: L.pill, fontWeight: 700, letterSpacing: am ? 0 : 1.6, padding: `${Math.round(L.pill * 0.34)}px ${Math.round(L.pill * 0.9)}px`, borderRadius: 999, background: t.pillBg, color: t.pillText }}>
      {facts.eyebrow}
    </div>
  );
  const title = (
    <div style={{ display: "flex", fontSize: nameSize(name, L.nameBase), fontWeight: 800, lineHeight: lh, letterSpacing: -2, textAlign: L.centered ? "center" : "left", justifyContent: L.centered ? "center" : "flex-start", ...(L.centered ? { width: "100%" } : {}) }}>{name}</div>
  );
  const tagline = facts.tagline ? (
    <div style={{ display: "flex", fontSize: L.tag, fontWeight: 500, lineHeight: am ? 1.4 : 1.3, color: t.sub, textAlign: L.centered ? "center" : "left", justifyContent: L.centered ? "center" : "flex-start", maxWidth: L.centered ? "100%" : 880, textWrap: "balance" }}>
      {clampStr(facts.tagline, tagCap)}
    </div>
  ) : null;

  const main = L.centered ? (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: Math.round(logoSize * 0.1) }}>
      <LogoBox data={data} size={logoSize} t={t} />
      {title}
      {tagline}
      <div style={{ display: "flex", marginTop: Math.round(L.chip * 0.4) }}><Chips facts={facts} L={L} t={t} centered /></div>
    </div>
  ) : (
    <div style={{ display: "flex", alignItems: "center", gap: 40 }}>
      <LogoBox data={data} size={logoSize} t={t} />
      <div style={{ display: "flex", flexDirection: "column", gap: 16, flex: 1, minWidth: 0 }}>
        {title}
        {tagline}
        <div style={{ display: "flex", marginTop: 6 }}><Chips facts={facts} L={L} t={t} centered={false} /></div>
      </div>
    </div>
  );

  const urlPill = (
    <div style={{ display: "flex", fontSize: urlSize, fontWeight: 800, padding: `${Math.round(urlSize * 0.36)}px ${Math.round(urlSize * 0.8)}px`, borderRadius: 999, background: t.urlBg, color: t.urlText, letterSpacing: -0.3 }}>{displayUrl}</div>
  );
  const footer = L.centered ? (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: Math.round(L.cta * 0.5) }}>
      <div style={{ display: "flex", fontSize: L.cta, fontWeight: 500, color: t.sub, textAlign: "center" }}>{cta}</div>
      {urlPill}
    </div>
  ) : (
    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 24 }}>
      <div style={{ display: "flex", fontSize: L.cta, fontWeight: 500, color: t.sub }}>{cta}</div>
      {urlPill}
    </div>
  );

  return (
    <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", position: "relative", gap: 28, width: "100%", height: "100%", padding: L.pad, background: t.bg, color: t.text, fontFamily: FONT }}>
      <Bean size={format === "card" ? 560 : 900} color={t.decor} crease={theme === "light" ? "#FFFFFF" : "#000000"} style={{ right: format === "card" ? -120 : -220, bottom: format === "card" ? -190 : -300 }} />
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>{brand}{pill}</div>
      {main}
      {footer}
    </div>
  );
}

function BadgeFrame({ data, options, siteHost }: { data: MarketingData; options: MarketingOptions; siteHost: string }) {
  const t = THEMES[options.theme];
  const am = options.lang === "am";
  const facts = frameFacts(data, options.lang);
  const name = clampStr(data.name, 34);
  const nameFs = name.length > 24 ? 34 : name.length > 16 ? 40 : 46;
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 24, width: "100%", height: "100%", padding: "0 30px", background: t.bg, color: t.text, fontFamily: FONT, borderRadius: 40, border: `4px solid ${t.border}` }}>
      <Mark size={104} bg={t.markBg} fg={t.markFg} />
      <div style={{ display: "flex", flexDirection: "column", flex: 1, minWidth: 0, gap: 4 }}>
        <div style={{ display: "flex", fontSize: am ? 25 : 21, fontWeight: 700, letterSpacing: am ? 0 : 2.2, color: t.sub }}>{facts.badgeLine}</div>
        <div style={{ display: "flex", fontSize: nameFs, fontWeight: 800, letterSpacing: -1, lineHeight: 1.15 }}>{name}</div>
        <div style={{ display: "flex", fontSize: 21, fontWeight: 500, color: t.sub }}>{siteHost}</div>
      </div>
      {data.logoDataUri ? <LogoBox data={data} size={112} t={t} /> : null}
    </div>
  );
}

export function MarketingImage({ data, options, siteHost }: { data: MarketingData; options: MarketingOptions; siteHost: string }) {
  const format: MarketingFormat = options.format;
  if (format === "badge") return <BadgeFrame data={data} options={options} siteHost={siteHost} />;
  return <ShareFrame data={data} options={options} siteHost={siteHost} format={format} />;
}

export type { MarketingLang };
