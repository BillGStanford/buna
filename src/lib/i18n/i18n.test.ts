import { describe, expect, it } from "vitest";
import { isTranslatable, normalizeSource, prepareBatch, splitPadding, tidyAmharic, withPadding, MAX_BATCH } from "./text";
import { parseLang, LANGUAGE_OPTIONS } from "./config";
import { AMHARIC_GLOSSARY, glossaryLookup } from "./glossary";
import { primaryNav, dashboardNav } from "@/config/site";

describe("i18n text helpers", () => {
  it("normalizes whitespace for cache keys", () => {
    expect(normalizeSource("  Sign \n  in ")).toBe("Sign in");
  });
  it("keeps padding around translated text", () => {
    expect(splitPadding("  Hello world \n")).toEqual({ lead: "  ", core: "Hello world", trail: " \n" });
    expect(withPadding(" Startups ", "ስታርትአፖች")).toBe(" ስታርትአፖች ");
  });
  it("skips text that should never be translated", () => {
    for (const t of ["42", "·", "—", "https://buna.africa", "hello@buna.africa", "buna.africa", "USD", "MVP", "@abebe-k", "owner-works-co", "ቡና ላይ ይገኛል", "x"]) {
      expect(isTranslatable(t), t).toBe(false);
    }
    for (const t of ["Startups", "Discover African startups", "12 votes", "Sign in"]) expect(isTranslatable(t), t).toBe(true);
  });
  it("dedupes and caps batches", () => {
    const many = Array.from({ length: MAX_BATCH + 20 }, (_, i) => `Item number ${i}`);
    expect(prepareBatch([...many, "Item number 1", 5, null])).toHaveLength(MAX_BATCH);
    expect(prepareBatch("nope")).toEqual([]);
    expect(prepareBatch([" Sign  in ", "Sign in"])).toEqual(["Sign in"]);
  });
  it("tidies spacing before Ethiopic punctuation", () => {
    expect(tidyAmharic("ሰላም ።  እንኳን ደህና መጡ !")).toBe("ሰላም። እንኳን ደህና መጡ!");
  });
});

describe("language config", () => {
  it("defaults to English", () => {
    expect(parseLang(undefined)).toBe("en");
    expect(parseLang("fr")).toBe("en");
    expect(parseLang("am")).toBe("am");
  });
  it("labels each language in its own script", () => {
    expect(LANGUAGE_OPTIONS.en.endonym).toBe("English");
    expect(LANGUAGE_OPTIONS.am.endonym).toBe("አማርኛ");
  });
});

describe("Amharic glossary", () => {
  it("covers every navigation label", () => {
    for (const item of [...primaryNav, ...dashboardNav]) expect(glossaryLookup(item.label), item.label).toBeTruthy();
  });
  it("only contains normalized keys and Ethiopic values", () => {
    for (const [en, am] of Object.entries(AMHARIC_GLOSSARY)) {
      expect(normalizeSource(en)).toBe(en);
      expect(am, en).toMatch(/[ሀ-᎟]/);
    }
  });
  it("does not resolve inherited object keys", () => {
    expect(glossaryLookup("constructor")).toBeUndefined();
  });
});
