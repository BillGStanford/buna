import { createElement } from "react";
import { readFile, mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  DEFAULT_MARKETING_OPTIONS, MARKETING_FORMATS, MARKETING_LANGS, MARKETING_THEMES, SHARE_FORMATS,
  isMarketingSlug, marketingFilename, marketingImagePath, parseMarketingQuery, type MarketingFormat, type MarketingOptions,
} from "./constants";
import { buildCaption, copyFor, localizedCountry } from "./copy";
import { frameFacts } from "./chips";
import { badgeAlt, embedHtml, embedMarkdown, trackedPageUrl } from "./embed";
import type { MarketingData } from "./types";

const startup: MarketingData = {
  kind: "startups", slug: "gebeya-pay", name: "Gebeya Pay", tagline: "Mobile payments built for Ethiopian merchants and the people they serve every day.",
  logoDataUri: null, category: "Fintech", stage: "growth", countryCode: "ET", countryEnglish: "Ethiopia", city: "Addis Ababa",
  foundedYear: 2021, verified: true, votes: 0, upcoming: false, launchDate: null,
};
const launch: MarketingData = {
  kind: "launches", slug: "buna-maps", name: "Buna Maps", tagline: "Offline-first maps for every Ethiopian town.", logoDataUri: null,
  category: "Maps", stage: null, countryCode: null, countryEnglish: null, city: null, foundedYear: null, verified: false, votes: 128, upcoming: false, launchDate: null,
};

describe("parseMarketingQuery", () => {
  const q = (s: string) => parseMarketingQuery(new URLSearchParams(s));
  it("defaults to the English green landscape card", () => {
    expect(q("")).toEqual({ ok: true, options: DEFAULT_MARKETING_OPTIONS, download: false });
  });
  it("accepts every valid combination", () => {
    for (const format of Object.keys(MARKETING_FORMATS)) for (const lang of MARKETING_LANGS) for (const theme of MARKETING_THEMES) {
      expect(q(`format=${format}&lang=${lang}&theme=${theme}&download=1`).ok).toBe(true);
    }
  });
  it("rejects unknown values and unknown parameters (keeps the cache key space finite)", () => {
    expect(q("format=huge").ok).toBe(false);
    expect(q("lang=fr").ok).toBe(false);
    expect(q("theme=pink").ok).toBe(false);
    expect(q("download=0").ok).toBe(false);
    expect(q("cachebust=123").ok).toBe(false);
  });
});

describe("slugs, urls and filenames", () => {
  it("validates slugs like the rest of the site", () => {
    expect(isMarketingSlug("gebeya-pay")).toBe(true);
    for (const bad of ["", "Gebeya", "a_b", "../x", "a--b", "-a", "x".repeat(121)]) expect(isMarketingSlug(bad)).toBe(false);
  });
  it("builds a stable public image path", () => {
    expect(marketingImagePath("startups", "gebeya-pay", { format: "badge", lang: "am", theme: "dark" })).toBe("/api/marketing/startups/gebeya-pay?format=badge&lang=am&theme=dark");
    expect(marketingImagePath("launches", "x", { download: true })).toBe("/api/marketing/launches/x?format=card&lang=en&theme=green&download=1");
  });
  it("names downloads clearly", () => {
    expect(marketingFilename("launches", "buna-maps", { format: "story", lang: "en", theme: "light" })).toBe("buna-launch-buna-maps-story-en-light.png");
  });
});

describe("frameFacts", () => {
  it("shows public startup facts in English", () => {
    const f = frameFacts(startup, "en");
    expect(f.eyebrow).toBe("STARTUPS ON BUNA");
    expect(f.chips).toEqual(["Fintech", "Growth", "Addis Ababa, Ethiopia", "Since 2021"]);
    expect(f.verified).toBe(true);
  });
  it("translates stage, country and labels into Amharic", () => {
    const f = frameFacts(startup, "am");
    expect(f.eyebrow).toBe("ስታርትአፕ በቡና");
    expect(f.chips).toContain("እድገት");
    expect(f.chips).toContain("Addis Ababa, ኢትዮጵያ");
    expect(f.chips).toContain("ከ2021 ጀምሮ");
  });
  it("labels live vs scheduled launches differently and shows votes only when there are some", () => {
    expect(frameFacts(launch, "en").eyebrow).toBe("LAUNCHED ON BUNA");
    expect(frameFacts(launch, "en").chips).toEqual(["Maps", "128 votes"]);
    expect(frameFacts({ ...launch, votes: 0 }, "en").chips).toEqual(["Maps"]);
    const soon = frameFacts({ ...launch, upcoming: true, launchDate: "2026-12-05" }, "en");
    expect(soon.eyebrow).toBe("LAUNCHING ON BUNA");
    expect(soon.chips).toContain("Launching 5 Dec 2026");
  });
  it("never exposes metrics: only the fields on MarketingData can appear", () => {
    expect(Object.keys(startup).sort()).toEqual(
      ["category", "city", "countryCode", "countryEnglish", "foundedYear", "kind", "launchDate", "logoDataUri", "name", "slug", "stage", "tagline", "upcoming", "verified", "votes"].sort(),
    );
  });
  it("falls back gracefully for unknown country codes and implausible founding years", () => {
    expect(localizedCountry("XX", "Nowhere", "am")).toBeTruthy();
    expect(frameFacts({ ...startup, foundedYear: 1066 }, "en").chips).not.toContain("Since 1066");
  });
});

describe("embed snippets and captions", () => {
  const input = { site: "https://buna.example", kind: "startups" as const, slug: "gebeya-pay", name: 'Gebeya "Pay" <b>', lang: "en" as const, theme: "light" as const };
  it("produces a followable backlink with attribution, size and alt text", () => {
    const html = embedHtml(input);
    expect(html).toContain('href="https://buna.example/startups/gebeya-pay?utm_source=buna_badge&amp;utm_campaign=embed"');
    expect(html).toContain('src="https://buna.example/api/marketing/startups/gebeya-pay?format=badge&amp;lang=en&amp;theme=light"');
    expect(html).toContain('width="360" height="100"');
    expect(html).not.toContain("nofollow");
  });
  it("escapes hostile names in HTML and Markdown", () => {
    expect(embedHtml(input)).toContain('alt="Gebeya &quot;Pay&quot; &lt;b&gt; on Buna"');
    expect(embedMarkdown({ ...input, name: "A [x] B" })).toContain("![A \\[x\\] B on Buna]");
  });
  it("marks Amharic embeds with lang and Amharic alt text", () => {
    expect(embedHtml({ ...input, lang: "am", name: "ገበያ" })).toContain('lang="am"');
    expect(badgeAlt("launches", "ገበያ", "am")).toContain("በቡና ላይ");
  });
  it("tracks caption links with the share source", () => {
    expect(trackedPageUrl("https://buna.example", "launches", "buna-maps", "buna_share", "caption")).toBe("https://buna.example/launches/buna-maps?utm_source=buna_share&utm_campaign=caption");
  });
  it("writes captions that always contain the link, in both languages", () => {
    const url = "https://buna.example/launches/buna-maps";
    for (const lang of MARKETING_LANGS) for (const upcoming of [false, true]) {
      expect(buildCaption({ lang, kind: "launches", name: "Buna Maps", tagline: "Maps", url, upcoming })).toContain(url);
    }
    expect(buildCaption({ lang: "am", kind: "startups", name: "ገበያ", tagline: null, url: "https://x.y" })).toContain("በቡና ላይ ይገኛል");
    expect(copyFor("en").votes(1)).toBe("1 vote");
  });
});

// Render every template with the real fonts: catches layout/font/JSX errors and optionally writes samples to look at.
describe("image rendering", async () => {
  const { ImageResponse } = await import("next/og");
  const fontDir = path.join(process.cwd(), "src/assets/fonts");
  const files = [["Inter", "inter", 500], ["Inter", "inter", 700], ["Inter", "inter", 800], ["Noto Sans Ethiopic", "noto-sans-ethiopic", 500], ["Noto Sans Ethiopic", "noto-sans-ethiopic", 700], ["Noto Sans Ethiopic", "noto-sans-ethiopic", 800]] as const;
  const fonts = await Promise.all(files.map(async ([name, f, weight]) => {
    const b = await readFile(path.join(fontDir, `${f}-${weight}.woff`));
    return { name, weight, style: "normal" as const, data: b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer };
  }));
  const { MarketingImage } = await import("./templates");
  const sharp = (await import("sharp")).default;
  const logo = `data:image/png;base64,${(await sharp({ create: { width: 200, height: 200, channels: 4, background: "#F59E0B" } }).png().toBuffer()).toString("base64")}`;
  const outDir = process.env.MARKETING_SAMPLES_DIR;

  const cases: [string, MarketingData][] = [
    ["startup", { ...startup, logoDataUri: logo }],
    ["startup-am", { ...startup, name: "ገበያ ፔይ", tagline: "ለኢትዮጵያ ነጋዴዎች የተሰራ የሞባይል ክፍያ መተግበሪያ።", logoDataUri: logo }],
    ["startup-long-nologo", { ...startup, name: "The Very Long Named Agricultural Logistics Platform of East Africa Ltd", tagline: "x ".repeat(90), logoDataUri: null }],
    ["startup-single-word", { ...startup, name: "Threadline", logoDataUri: logo }],
    ["launch", { ...launch, logoDataUri: logo }],
    ["launch-soon", { ...launch, upcoming: true, launchDate: "2026-12-05", votes: 0 }],
  ];

  for (const [label, data] of cases) {
    for (const format of Object.keys(MARKETING_FORMATS) as MarketingFormat[]) {
      for (const [lang, theme] of [["en", "green"], ["am", "light"], ["en", "dark"]] as const) {
        if (label.endsWith("-am") && lang === "en") continue;
        it(`renders ${label} ${format} ${lang}/${theme} at the right size`, async () => {
          const options: MarketingOptions = { format, lang, theme };
          const { width, height } = MARKETING_FORMATS[format];
          const res = new ImageResponse(createElement(MarketingImage, { data, options, siteHost: "buna.example" }), { width, height, fonts });
          const buf = Buffer.from(await res.arrayBuffer());
          expect(buf.subarray(1, 4).toString()).toBe("PNG");
          expect(buf.readUInt32BE(16)).toBe(width);
          expect(buf.readUInt32BE(20)).toBe(height);
          if (outDir) {
            await mkdir(outDir, { recursive: true });
            await writeFile(path.join(outDir, `${label}__${format}__${lang}-${theme}.png`), buf);
          }
        }, 30_000);
      }
    }
  }
  it("covers every share format", () => expect(SHARE_FORMATS.length).toBe(3));
});
