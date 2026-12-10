import { NextRequest, NextResponse } from "next/server";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { prepareBatch } from "@/lib/i18n/text";
import { translateToAmharic } from "@/lib/i18n/server";
import { createLogger } from "@/lib/logger";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const log = createLogger("translate");

/**
 * POST /api/translate  { lang: "am", texts: string[] }  →  { translations: { [english]: amharic } }
 * Used by the page translator when a visitor picks አማርኛ. Same-origin only and rate limited, so it
 * cannot be used as a free public translation proxy. Every string is translated once and cached.
 */
export async function POST(req: NextRequest) {
  const origin = req.headers.get("origin");
  try {
    if (!origin || new URL(origin).host !== req.nextUrl.host) return NextResponse.json({ error: "forbidden" }, { status: 403 });
  } catch {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }

  const body = (await req.json().catch(() => null)) as { lang?: unknown; texts?: unknown } | null;
  if (!body || body.lang !== "am") return NextResponse.json({ error: "unsupported language" }, { status: 400 });
  const texts = prepareBatch(body.texts);
  if (!texts.length) return NextResponse.json({ translations: {} });

  const ip = await clientIp();
  // A full first visit to a long page needs a handful of batches; repeat visits are served from the browser cache.
  if (ip !== "unknown" && !(await rateLimit(`translate:ip:${ip}`, 90, 60))) {
    return NextResponse.json({ error: "slow down" }, { status: 429, headers: { "Retry-After": "30" } });
  }

  try {
    const translations = await translateToAmharic(texts);
    return NextResponse.json({ translations }, { headers: { "Cache-Control": "no-store" } });
  } catch (err) {
    log.error("translate route failed", err);
    return NextResponse.json({ translations: {} }, { status: 503 });
  }
}
