import "server-only";
import { ImageResponse } from "next/og";
import { getSiteUrl } from "@/lib/env";
import { loadMarketingFonts } from "./fonts";
import { MARKETING_FORMATS, marketingFilename, type MarketingOptions } from "./constants";
import { MarketingImage } from "./templates";
import type { MarketingData } from "./types";

/**
 * Embeds and social previews are fetched by crawlers and other people's pages, so responses are
 * cacheable at the CDN. A day-old tagline is acceptable; a render per page view is not.
 */
const CACHE_CONTROL = "public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800";
/** Downloads are one-off, user-initiated and should reflect the latest edits. */
const DOWNLOAD_CACHE_CONTROL = "private, max-age=0, must-revalidate";

export async function renderMarketingImage(data: MarketingData, options: MarketingOptions, opts: { download?: boolean } = {}): Promise<Response> {
  const fonts = await loadMarketingFonts();
  const { width, height } = MARKETING_FORMATS[options.format];
  const siteHost = new URL(getSiteUrl()).host;
  const headers: Record<string, string> = {
    "Cache-Control": opts.download ? DOWNLOAD_CACHE_CONTROL : CACHE_CONTROL,
    // Lets other sites draw the image on a canvas; <img> embedding never needed it.
    "Access-Control-Allow-Origin": "*",
    "Cross-Origin-Resource-Policy": "cross-origin",
  };
  if (opts.download) headers["Content-Disposition"] = `attachment; filename="${marketingFilename(data.kind, data.slug, options)}"`;
  return new ImageResponse(<MarketingImage data={data} options={options} siteHost={siteHost} />, { width, height, fonts, headers });
}
