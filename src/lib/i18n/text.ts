/**
 * Pure helpers shared by the browser translator and the /api/translate route.
 * No DOM or server imports here so they can be unit tested.
 */

/** Longest single string we will send for translation. Longer text (rare) stays in English. */
export const MAX_SOURCE_LENGTH = 2000;
/** Most strings accepted by one /api/translate request. */
export const MAX_BATCH = 80;
/** Total characters accepted by one /api/translate request. */
export const MAX_BATCH_CHARS = 24000;

const ETHIOPIC = /[ሀ-᎟ⶀ-⷟꬀-꬯]/;
const LATIN_LETTER = /[A-Za-z]/;
const URL_LIKE = /^(?:https?:\/\/|www\.)\S+$|^[\w.+-]+@[\w-]+\.[\w.-]+$|^[\w-]+(?:\.[\w-]+)+\/?\S*$/i;
const CODE_LIKE = /^[@#/]?[\w-]+(?:[/._:-][\w-]+)+$/; // slugs, handles, paths, ids like "buna-co/launch_1"

/** Collapses internal whitespace and trims: the cache key for a piece of text. */
export function normalizeSource(text: string): string {
  return text.replace(/\s+/g, " ").trim();
}

/** Splits "  Hello world \n" into ["  ", "Hello world", " \n"] so spacing survives translation. */
export function splitPadding(text: string): { lead: string; core: string; trail: string } {
  const lead = text.match(/^\s*/)?.[0] ?? "";
  const trail = text.slice(lead.length).match(/\s*$/)?.[0] ?? "";
  return { lead, core: text.slice(lead.length, text.length - trail.length), trail };
}

/** Is this text worth translating? Numbers, symbols, URLs, emails, handles and Amharic are left alone. */
export function isTranslatable(text: string): boolean {
  const t = normalizeSource(text);
  if (t.length < 2 || t.length > MAX_SOURCE_LENGTH) return false;
  if (!LATIN_LETTER.test(t)) return false;
  if (ETHIOPIC.test(t)) return false; // already Amharic (or mixed user content): leave as written
  if (URL_LIKE.test(t)) return false;
  if (!/\s/.test(t) && CODE_LIKE.test(t)) return false;
  // Currency codes / acronyms on their own ("USD", "MVP", "API") read the same in Amharic UI.
  if (/^[A-Z0-9]{2,5}$/.test(t)) return false;
  return true;
}

/** Re-applies the original padding around a translated core. */
export function withPadding(original: string, translatedCore: string): string {
  const { lead, trail } = splitPadding(original);
  return lead + translatedCore + trail;
}

/** Deduplicates, normalizes and caps a list of strings for one translate request. */
export function prepareBatch(texts: unknown): string[] {
  if (!Array.isArray(texts)) return [];
  const out: string[] = [];
  const seen = new Set<string>();
  let chars = 0;
  for (const raw of texts) {
    if (typeof raw !== "string") continue;
    const t = normalizeSource(raw);
    if (!isTranslatable(t) || seen.has(t)) continue;
    if (out.length >= MAX_BATCH || chars + t.length > MAX_BATCH_CHARS) break;
    seen.add(t);
    out.push(t);
    chars += t.length;
  }
  return out;
}

/** Light clean-up of machine output: providers sometimes add stray spaces before Ethiopic punctuation. */
export function tidyAmharic(text: string): string {
  return text
    .replace(/\s+([።፣፤፥፦፧፨!?:,.)])/g, "$1")
    .replace(/([(])\s+/g, "$1")
    .replace(/\s{2,}/g, " ")
    .trim();
}
