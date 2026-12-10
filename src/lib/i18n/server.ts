import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { isServiceRoleConfigured } from "@/lib/env";
import { sha256Hex } from "@/lib/crypto";
import { createLogger } from "@/lib/logger";
import { glossaryLookup } from "./glossary";
import { machineTranslate } from "./providers";

const log = createLogger("translate");
const TABLE = "site_translations";

/** Process-local cache so warm serverless instances skip the database for repeat strings. */
const memory = new Map<string, { value: string; at: number }>();
const MEMORY_LIMIT = 5000;
const MEMORY_TTL_MS = 60 * 60 * 1000; // staff corrections reach every warm instance within an hour
function remember(source: string, translated: string) {
  if (memory.size >= MEMORY_LIMIT) memory.delete(memory.keys().next().value as string);
  memory.set(source, { value: translated, at: Date.now() });
}
function recall(source: string): string | undefined {
  const hit = memory.get(source);
  if (!hit) return undefined;
  if (Date.now() - hit.at > MEMORY_TTL_MS) { memory.delete(source); return undefined; }
  return hit.value;
}

export const sourceHash = (normalized: string) => sha256Hex("am\u0000" + normalized);

/**
 * English → Amharic for already-normalized strings. Order of trust:
 *   1. hand-written glossary (code)  2. staff-reviewed / cached rows in site_translations
 *   3. machine translation, which is then stored so every string is translated only once.
 * Strings that cannot be translated right now are simply omitted (the page keeps English).
 */
export async function translateToAmharic(texts: string[]): Promise<Record<string, string>> {
  const result: Record<string, string> = {};
  let missing: string[] = [];
  for (const t of texts) {
    const curated = glossaryLookup(t);
    const cached = curated ? undefined : recall(t);
    if (curated) result[t] = curated;
    else if (cached) result[t] = cached;
    else missing.push(t);
  }
  if (!missing.length) return result;

  const db = isServiceRoleConfigured() ? createAdminClient() : null;
  if (db) {
    const hashes = missing.map(sourceHash);
    const { data, error } = await db.from(TABLE).select("source,translated").eq("lang", "am").in("source_hash", hashes);
    if (error) log.error("translation cache read failed", error);
    for (const row of (data ?? []) as { source: string; translated: string }[]) {
      result[row.source] = row.translated;
      remember(row.source, row.translated);
    }
    missing = missing.filter((t) => !(t in result));
  }
  if (!missing.length) return result;

  const machine = await machineTranslate(missing);
  if (!machine) return result;
  const rows: { source_hash: string; lang: string; source: string; translated: string; provider: string }[] = [];
  missing.forEach((source, i) => {
    const translated = machine.translations[i]?.trim();
    if (!translated) return;
    result[source] = translated;
    remember(source, translated);
    rows.push({ source_hash: sourceHash(source), lang: "am", source, translated, provider: machine.provider });
  });
  if (db && rows.length) {
    // ignoreDuplicates: never overwrite a row a staff member has already corrected.
    const { error } = await db.from(TABLE).upsert(rows, { onConflict: "source_hash,lang", ignoreDuplicates: true });
    if (error) log.error("translation cache write failed", error, { count: rows.length });
  }
  return result;
}

/** Drop a corrected string from this instance's memory so the reviewed text is served next. */
export function forgetCachedTranslation(source: string) {
  memory.delete(source);
}
