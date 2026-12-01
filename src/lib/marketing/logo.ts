import "server-only";
import { getPublicEnv, isSupabaseConfigured } from "@/lib/env";

const MAX_BYTES = 2 * 1024 * 1024;
const TIMEOUT_MS = 3000;
const OUTPUT_PX = 320;
const ALLOWED_TYPES = new Set(["image/png", "image/jpeg", "image/webp", "image/gif"]);

/** Only Buna's own public storage is ever fetched. A logo_url can be any https URL, so this is the SSRF guard. */
export function isBunaStorageUrl(raw: string): boolean {
  if (!isSupabaseConfigured()) return false;
  try {
    const u = new URL(raw);
    const own = new URL(getPublicEnv().NEXT_PUBLIC_SUPABASE_URL);
    return u.protocol === "https:" && u.hostname === own.hostname && !u.username && !u.password && u.pathname.startsWith("/storage/v1/object/public/");
  } catch {
    return false;
  }
}

/**
 * Fetch a startup logo and return a small PNG data URI that the image renderer can embed, or null
 * (the template then draws a monogram). Never throws: a missing or odd logo must not break an image.
 * Uploads may be WebP, which the renderer cannot decode, so everything is normalised to PNG via sharp.
 */
export async function fetchLogoDataUri(url: string | null | undefined): Promise<string | null> {
  if (!url || !isBunaStorageUrl(url)) return null;
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(TIMEOUT_MS), redirect: "error" });
    if (!res.ok) return null;
    const type = (res.headers.get("content-type") ?? "").split(";")[0]?.trim().toLowerCase() ?? "";
    if (!ALLOWED_TYPES.has(type)) return null;
    const declared = Number(res.headers.get("content-length") ?? 0);
    if (declared > MAX_BYTES) return null;
    const input = Buffer.from(await res.arrayBuffer());
    if (input.length === 0 || input.length > MAX_BYTES) return null;

    try {
      const sharp = (await import("sharp")).default;
      const png = await sharp(input, { limitInputPixels: 25_000_000, animated: false })
        .resize(OUTPUT_PX, OUTPUT_PX, { fit: "inside", withoutEnlargement: true })
        .png()
        .toBuffer();
      return `data:image/png;base64,${png.toString("base64")}`;
    } catch {
      // sharp unavailable or the file is corrupt: PNG and JPEG can still be embedded as they are.
      if (type === "image/png" || type === "image/jpeg") return `data:${type};base64,${input.toString("base64")}`;
      return null;
    }
  } catch {
    return null;
  }
}
