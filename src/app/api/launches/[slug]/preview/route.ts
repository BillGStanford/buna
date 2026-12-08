import { NextResponse } from "next/server";
import { getLaunchPreview } from "@/lib/launches/queries";

const SLUG_RE = /^[a-z0-9][a-z0-9-]{0,80}$/;

export async function GET(_req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const slug = (await params).slug.toLowerCase();
  if (!SLUG_RE.test(slug)) return NextResponse.json({ error: "not_found" }, { status: 404 });
  try {
    const preview = await getLaunchPreview(slug);
    if (!preview) return NextResponse.json({ error: "not_found" }, { status: 404 });
    return NextResponse.json(preview, { headers: { "Cache-Control": "public, s-maxage=30, stale-while-revalidate=60" } });
  } catch {
    return NextResponse.json({ error: "unavailable" }, { status: 503 });
  }
}
