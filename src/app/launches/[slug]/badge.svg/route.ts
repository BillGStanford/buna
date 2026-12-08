import { getLaunchPage, getLaunchResult } from "@/lib/launches/queries";
import { medalFor } from "@/lib/launches/leaderboard";

const SLUG_RE = /^[a-z0-9][a-z0-9-]{0,80}$/;

/** "Featured on Buna" badge for makers to embed. Shows Product of the Day / 2nd / 3rd once the result is final. */
export async function GET(req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const slug = (await params).slug.toLowerCase();
  const dark = new URL(req.url).searchParams.get("theme") === "dark";
  const launch = SLUG_RE.test(slug) ? await getLaunchPage(slug, null).catch(() => null) : null;
  if (!launch || launch.status !== "published") return new Response("Not found", { status: 404 });
  const result = await getLaunchResult(launch.id);
  const medal = medalFor(result?.rank, Boolean(result?.final));
  const top = (medal ? medal.label : "Featured on").toUpperCase();
  const bg = dark ? "#0b1210" : "#ffffff", fg = dark ? "#ecf4f0" : "#0f1a15", edge = dark ? "#2c3a35" : "#d5e0da", sub = dark ? "#a0b1a9" : "#5b6b63";
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="250" height="54" viewBox="0 0 250 54" role="img" aria-label="${medal ? medal.label + " on Buna" : "Featured on Buna"}">
<rect x="0.5" y="0.5" width="249" height="53" rx="12" fill="${bg}" stroke="${edge}"/>
<circle cx="27" cy="27" r="16" fill="#0f7a54"/><text x="27" y="33" text-anchor="middle" font-family="Arial,Helvetica,sans-serif" font-size="18" font-weight="800" fill="#fff">B</text>
<text x="52" y="21" font-family="Arial,Helvetica,sans-serif" font-size="9.5" font-weight="700" letter-spacing="1.2" fill="${medal ? "#b7791f" : sub}">${top}</text>
<text x="52" y="42" font-family="Arial,Helvetica,sans-serif" font-size="20" font-weight="800" fill="${fg}">Buna</text>
</svg>`;
  return new Response(svg, { headers: { "Content-Type": "image/svg+xml; charset=utf-8", "Cache-Control": "public, max-age=900, s-maxage=900" } });
}
