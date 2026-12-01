import { NextRequest } from "next/server";
import { isMarketingKind, isMarketingSlug, parseMarketingQuery } from "@/lib/marketing/constants";
import { getMarketingData } from "@/lib/marketing/data";
import { renderMarketingImage } from "@/lib/marketing/render";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { createLogger } from "@/lib/logger";

export const runtime = "nodejs";

const log = createLogger("marketing-image");

const text = (body: string, status: number, cache = "public, max-age=60, s-maxage=300") =>
  new Response(body, { status, headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": cache, "Access-Control-Allow-Origin": "*" } });

/**
 * Public, cacheable images for a published startup or launch:
 *   /api/marketing/{startups|launches}/{slug}?format=card|square|story|badge&lang=en|am&theme=green|light|dark[&download=1]
 *
 * One endpoint serves three jobs: the SEO/social preview (format=card), the "Download Marketing Image"
 * share frames (square, story, card) and the embeddable badge (format=badge). Because websites embed the
 * badge, this URL shape is a public contract: add parameters, never rename or remove them.
 */
export async function GET(request: NextRequest, { params }: { params: Promise<{ kind: string; slug: string }> }) {
  const { kind, slug: rawSlug } = await params;
  const slug = rawSlug.toLowerCase();
  if (!isMarketingKind(kind) || !isMarketingSlug(slug)) return text("Not found", 404);

  const parsed = parseMarketingQuery(request.nextUrl.searchParams);
  if (!parsed.ok) return text(parsed.error, 400, "public, max-age=3600");

  // Only cache misses reach this code, so the limit protects the CPU-heavy renderer, not your CDN hit rate.
  if (!(await rateLimit(`marketing-image:${await clientIp()}`, 60, 60))) return text("Too many image requests. Try again in a minute.", 429, "no-store");

  try {
    const data = await getMarketingData(kind, slug);
    if (!data) return text("Not found", 404);
    return await renderMarketingImage(data, parsed.options, { download: parsed.download });
  } catch (err) {
    log.error("render failed", err);
    return text("Image could not be generated.", 500, "no-store");
  }
}
