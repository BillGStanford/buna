import "server-only";
import { readFile } from "node:fs/promises";
import path from "node:path";

type Weight = 500 | 700 | 800;
export type RenderFont = { name: string; data: ArrayBuffer; weight: Weight; style: "normal" };

/**
 * Inter covers Latin text; Noto Sans Ethiopic covers Amharic (Ge'ez script). Both are SIL OFL fonts
 * committed under src/assets/fonts (static .woff: the renderer cannot read the site's variable woff2).
 * next.config.mjs lists this folder in outputFileTracingIncludes so serverless deploys ship the files.
 */
const FILES: { name: string; file: string; weight: Weight }[] = [
  { name: "Inter", file: "inter-500.woff", weight: 500 },
  { name: "Inter", file: "inter-700.woff", weight: 700 },
  { name: "Inter", file: "inter-800.woff", weight: 800 },
  { name: "Noto Sans Ethiopic", file: "noto-sans-ethiopic-500.woff", weight: 500 },
  { name: "Noto Sans Ethiopic", file: "noto-sans-ethiopic-700.woff", weight: 700 },
  { name: "Noto Sans Ethiopic", file: "noto-sans-ethiopic-800.woff", weight: 800 },
];

let cache: Promise<RenderFont[]> | null = null;

export function loadMarketingFonts(): Promise<RenderFont[]> {
  cache ??= Promise.all(
    FILES.map(async ({ name, file, weight }) => {
      const buf = await readFile(path.join(process.cwd(), "src", "assets", "fonts", file));
      return { name, weight, style: "normal" as const, data: buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength) as ArrayBuffer };
    }),
  ).catch((err) => {
    cache = null; // do not cache a failed read; the next request retries
    throw err;
  });
  return cache;
}
