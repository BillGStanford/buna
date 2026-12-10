import "server-only";
import { createLogger } from "@/lib/logger";
import { tidyAmharic } from "./text";

/**
 * Machine-translation providers for English → Amharic, tried in order until one succeeds.
 *
 *  - google  Google Cloud Translation v2 (GOOGLE_TRANSLATE_API_KEY). Best Amharic quality of the
 *            mainstream engines; the monthly free allowance covers ~500k characters.
 *  - azure   Microsoft Azure AI Translator (AZURE_TRANSLATOR_KEY [+ AZURE_TRANSLATOR_REGION]).
 *            Free F0 tier: 2M characters a month. Supports Amharic ("am").
 *  - free    Google's keyless public endpoint used by browser extensions. No signup, same engine,
 *            but unofficial and rate limited: fine to start with, add a key before real traffic.
 *
 * TRANSLATE_PROVIDER=auto (default) uses every configured keyed provider first, then "free".
 * Set it to a single name to force one, or "off" to disable machine translation (glossary and
 * staff-reviewed translations still apply).
 */

const log = createLogger("translate");
export type ProviderName = "google" | "azure" | "free";
type Provider = { name: ProviderName; translate: (texts: string[]) => Promise<string[]> };

const TIMEOUT_MS = 8000;

async function fetchJson(url: string, init: RequestInit): Promise<unknown> {
  const res = await fetch(url, { ...init, signal: AbortSignal.timeout(TIMEOUT_MS), cache: "no-store" });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

const decodeEntities = (s: string) =>
  s.replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
    .replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");

function googleCloud(key: string): Provider {
  return {
    name: "google",
    async translate(texts) {
      const data = (await fetchJson(`https://translation.googleapis.com/language/translate/v2?key=${encodeURIComponent(key)}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ q: texts, source: "en", target: "am", format: "text" }),
      })) as { data?: { translations?: { translatedText?: string }[] } };
      const out = data.data?.translations?.map((t) => decodeEntities(t.translatedText ?? ""));
      if (!out || out.length !== texts.length) throw new Error("unexpected Google response shape");
      return out;
    },
  };
}

function azure(key: string, region: string | undefined): Provider {
  return {
    name: "azure",
    async translate(texts) {
      const headers: Record<string, string> = { "Content-Type": "application/json", "Ocp-Apim-Subscription-Key": key };
      if (region) headers["Ocp-Apim-Subscription-Region"] = region;
      const data = (await fetchJson("https://api.cognitive.microsofttranslator.com/translate?api-version=3.0&from=en&to=am&textType=plain", {
        method: "POST",
        headers,
        body: JSON.stringify(texts.map((Text) => ({ Text }))),
      })) as { translations?: { text?: string }[] }[];
      const out = Array.isArray(data) ? data.map((d) => d.translations?.[0]?.text ?? "") : null;
      if (!out || out.length !== texts.length) throw new Error("unexpected Azure response shape");
      return out;
    },
  };
}

/** Keyless endpoint: one string per request, run with small concurrency to stay polite. */
function freeGoogle(): Provider {
  async function one(text: string): Promise<string> {
    const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=en&tl=am&dt=t&q=${encodeURIComponent(text)}`;
    const data = (await fetchJson(url, { method: "GET", headers: { Accept: "application/json" } })) as unknown[];
    const segments = Array.isArray(data?.[0]) ? (data[0] as unknown[][]) : [];
    const joined = segments.map((s) => (typeof s?.[0] === "string" ? s[0] : "")).join("");
    if (!joined) throw new Error("empty free-endpoint response");
    return joined;
  }
  return {
    name: "free",
    async translate(texts) {
      const out = new Array<string>(texts.length);
      let next = 0;
      const worker = async () => {
        while (next < texts.length) {
          const i = next++;
          out[i] = await one(texts[i] ?? "");
        }
      };
      await Promise.all(Array.from({ length: Math.min(6, texts.length) }, worker));
      return out;
    },
  };
}

export function configuredProviders(env: NodeJS.ProcessEnv = process.env): Provider[] {
  const mode = (env.TRANSLATE_PROVIDER ?? "auto").trim().toLowerCase();
  if (mode === "off") return [];
  const google = env.GOOGLE_TRANSLATE_API_KEY?.trim();
  const azureKey = env.AZURE_TRANSLATOR_KEY?.trim();
  const azureRegion = env.AZURE_TRANSLATOR_REGION?.trim() || undefined;
  const all: Provider[] = [];
  if (google) all.push(googleCloud(google));
  if (azureKey) all.push(azure(azureKey, azureRegion));
  all.push(freeGoogle());
  if (mode === "auto" || mode === "") return all;
  return all.filter((p) => p.name === mode);
}

/** Translates a batch with the first provider that answers. Returns null if every provider failed. */
export async function machineTranslate(texts: string[]): Promise<{ provider: ProviderName; translations: string[] } | null> {
  if (!texts.length) return { provider: "free", translations: [] };
  for (const provider of configuredProviders()) {
    try {
      const raw = await provider.translate(texts);
      return { provider: provider.name, translations: raw.map(tidyAmharic) };
    } catch (err) {
      log.warn("provider failed, trying next", { provider: provider.name, reason: err instanceof Error ? err.message : String(err) });
    }
  }
  return null;
}
