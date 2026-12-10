"use client";

import { useEffect } from "react";
import { TRANSLATION_CACHE_VERSION, type Lang } from "@/lib/i18n/config";
import { glossaryLookup } from "@/lib/i18n/glossary";
import { isTranslatable, MAX_BATCH, normalizeSource, withPadding } from "@/lib/i18n/text";

/**
 * Translates the rendered page into Amharic in place, site-wide, without touching page code.
 *
 * - Walks text nodes and user-facing attributes (placeholder, title, aria-label, alt, button values).
 * - Uses the hand-written glossary instantly, then a browser cache, then /api/translate (which
 *   caches server-side) for the rest, in batches.
 * - A MutationObserver keeps up with client navigation, dialogs and live updates. When React
 *   changes a node's text, the new English is picked up and translated again.
 * - Only `nodeValue` / attribute values are changed (never nodes added or removed), so React's
 *   reconciliation is unaffected.
 * - Anything inside [translate="no"], .notranslate, code, inputs and editors is left alone. Add
 *   translate="no" to elements that must stay exactly as written (brand marks, code, usernames).
 */

const STORAGE_KEY = `buna-am-cache-v${TRANSLATION_CACHE_VERSION}`;
const STORAGE_MAX_ENTRIES = 6000;
const ATTRS = ["placeholder", "title", "aria-label", "alt"] as const;
const SKIP_TAGS = new Set(["SCRIPT", "STYLE", "NOSCRIPT", "CODE", "PRE", "KBD", "SAMP", "TEXTAREA", "TEMPLATE", "IFRAME"]);
const REVEAL_TIMEOUT_MS = 1200;

type Applied = { source: string; applied: string };

// Staff corrections in /admin/translations reach returning visitors when this copy expires.
const STORAGE_TTL_MS = 24 * 60 * 60 * 1000;

function loadCache(): Map<string, string> {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as { savedAt?: number; entries?: Record<string, string> };
      if (parsed.entries && typeof parsed.savedAt === "number" && Date.now() - parsed.savedAt < STORAGE_TTL_MS) {
        return new Map(Object.entries(parsed.entries));
      }
      window.localStorage.removeItem(STORAGE_KEY);
    }
  } catch {
    /* private mode / blocked storage / old format: run without a browser cache */
  }
  return new Map();
}

let cacheSavedAt = 0;
function saveCache(cache: Map<string, string>) {
  try {
    const entries = [...cache.entries()];
    const trimmed = entries.length > STORAGE_MAX_ENTRIES ? entries.slice(entries.length - STORAGE_MAX_ENTRIES) : entries;
    // Keep the original timestamp so the whole copy expires together and corrections arrive on time.
    if (!cacheSavedAt) {
      try { cacheSavedAt = (JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? "{}") as { savedAt?: number }).savedAt ?? Date.now(); } catch { cacheSavedAt = Date.now(); }
    }
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ savedAt: cacheSavedAt, entries: Object.fromEntries(trimmed) }));
  } catch {
    /* quota exceeded or storage blocked: the server cache still makes repeat visits fast */
  }
}

function isExcluded(el: Element | null): boolean {
  for (let node: Element | null = el; node; node = node.parentElement) {
    if (SKIP_TAGS.has(node.tagName)) return true;
    if (node.getAttribute("translate") === "no" || node.classList.contains("notranslate")) return true;
    if ((node as HTMLElement).isContentEditable) return true;
  }
  return false;
}

export function PageTranslator({ lang }: { lang: Lang }) {
  useEffect(() => {
    const root = document.documentElement;
    if (lang !== "am") {
      root.removeAttribute("data-i18n");
      return;
    }

    const cache = loadCache();
    const textState = new WeakMap<Text, Applied>();
    const attrState = new WeakMap<Element, Partial<Record<string, Applied>>>();
    const pendingTexts = new Set<Text>();
    const pendingAttrs = new Set<Element>();
    const inFlight = new Set<string>();
    const failed = new Set<string>();
    let titleState: Applied | null = null;
    let scheduled = false;
    let stopped = false;
    let revealed = false;

    const reveal = () => {
      if (revealed) return;
      revealed = true;
      root.removeAttribute("data-i18n");
    };
    const revealTimer = window.setTimeout(reveal, REVEAL_TIMEOUT_MS);

    const lookup = (normalized: string) => glossaryLookup(normalized) ?? cache.get(normalized);

    /** Returns the English source for a text node, noticing when React replaced our translation. */
    function sourceOf(node: Text): string {
      const value = node.nodeValue ?? "";
      const state = textState.get(node);
      if (state && value === state.applied) return state.source;
      return value;
    }

    function applyText(node: Text): string | null {
      if (!node.isConnected || isExcluded(node.parentElement)) return null;
      const source = sourceOf(node);
      const key = normalizeSource(source);
      if (!isTranslatable(key)) return null;
      const hit = lookup(key);
      if (hit) {
        const applied = withPadding(source, hit);
        if (node.nodeValue !== applied) node.nodeValue = applied;
        textState.set(node, { source, applied });
        return null;
      }
      return key;
    }

    function applyAttrs(el: Element): string[] {
      if (!el.isConnected || isExcluded(el)) return [];
      const misses: string[] = [];
      const state = attrState.get(el) ?? {};
      const names: string[] = [...ATTRS];
      if (el instanceof HTMLInputElement && (el.type === "submit" || el.type === "button")) names.push("value");
      for (const name of names) {
        const value = el.getAttribute(name);
        if (value == null) continue;
        const prev = state[name];
        const source = prev && value === prev.applied ? prev.source : value;
        const key = normalizeSource(source);
        if (!isTranslatable(key)) continue;
        const hit = lookup(key);
        if (hit) {
          if (value !== hit) el.setAttribute(name, hit);
          state[name] = { source, applied: hit };
        } else misses.push(key);
      }
      attrState.set(el, state);
      return misses;
    }

    function applyTitle(): string | null {
      const value = document.title;
      const source = titleState && value === titleState.applied ? titleState.source : value;
      // Titles look like "Startups · Buna": translate each part so the brand stays consistent.
      const parts = source.split(/\s+([·|—-])\s+/);
      const misses: string[] = [];
      const out = parts.map((part, i) => {
        if (i % 2 === 1) return ` ${part} `;
        const key = normalizeSource(part);
        if (!isTranslatable(key)) return part;
        const hit = lookup(key);
        if (!hit) misses.push(key);
        return hit ?? part;
      });
      const applied = out.join("");
      if (value !== applied) document.title = applied;
      titleState = { source, applied };
      return misses[0] ?? null;
    }

    function collect(rootNode: Node) {
      if (rootNode.nodeType === Node.TEXT_NODE) {
        pendingTexts.add(rootNode as Text);
        return;
      }
      if (rootNode.nodeType !== Node.ELEMENT_NODE && rootNode.nodeType !== Node.DOCUMENT_NODE) return;
      const el = rootNode as Element;
      if (rootNode.nodeType === Node.ELEMENT_NODE) {
        if (isExcluded(el)) return;
        pendingAttrs.add(el);
      }
      const walker = document.createTreeWalker(rootNode, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT, {
        acceptNode(n) {
          if (n.nodeType === Node.ELEMENT_NODE) {
            const e = n as Element;
            if (SKIP_TAGS.has(e.tagName) || e.getAttribute("translate") === "no" || e.classList.contains("notranslate")) return NodeFilter.FILTER_REJECT;
            return NodeFilter.FILTER_ACCEPT;
          }
          return NodeFilter.FILTER_ACCEPT;
        },
      });
      for (let n = walker.nextNode(); n; n = walker.nextNode()) {
        if (n.nodeType === Node.TEXT_NODE) pendingTexts.add(n as Text);
        else pendingAttrs.add(n as Element);
      }
    }

    async function fetchMissing(keys: string[]) {
      const todo = [...new Set(keys)].filter((k) => !inFlight.has(k) && !failed.has(k) && !cache.has(k));
      if (!todo.length) return;
      todo.forEach((k) => inFlight.add(k));
      const batches: string[][] = [];
      for (let i = 0; i < todo.length; i += MAX_BATCH) batches.push(todo.slice(i, i + MAX_BATCH));
      let learned = false;
      // Sequential batches keep the request rate low and let the top of the page land first.
      for (const batch of batches) {
        if (stopped) return;
        try {
          const res = await fetch("/api/translate", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ lang: "am", texts: batch }),
          });
          const data = res.ok ? ((await res.json()) as { translations?: Record<string, string> }) : null;
          const translations = data?.translations ?? {};
          for (const k of batch) {
            const value = translations[k];
            if (value) {
              cache.set(k, value);
              learned = true;
            } else if (res.ok) failed.add(k); // provider had nothing: keep English, don't ask again this visit
          }
          if (res.status === 429) await new Promise((r) => setTimeout(r, 4000));
        } catch {
          /* offline or blocked: English stays, we retry on the next navigation */
        } finally {
          batch.forEach((k) => inFlight.delete(k));
        }
        if (learned) {
          // Re-apply everything on screen now that we know more words.
          collect(document.body);
          schedule();
        }
      }
      if (learned) saveCache(cache);
    }

    function flush() {
      scheduled = false;
      if (stopped) return;
      observer.disconnect();
      const misses: string[] = [];
      for (const node of pendingTexts) {
        const miss = applyText(node);
        if (miss) misses.push(miss);
      }
      pendingTexts.clear();
      for (const el of pendingAttrs) misses.push(...applyAttrs(el));
      pendingAttrs.clear();
      const titleMiss = applyTitle();
      if (titleMiss) misses.push(titleMiss);
      observe();
      const outstanding = misses.filter((k) => !failed.has(k));
      if (!outstanding.length || outstanding.every((k) => inFlight.has(k))) reveal();
      if (outstanding.length) {
        void fetchMissing(outstanding).finally(reveal);
      }
    }

    function schedule() {
      if (scheduled || stopped) return;
      scheduled = true;
      requestAnimationFrame(flush);
    }

    const observer = new MutationObserver((records) => {
      for (const r of records) {
        if (r.type === "characterData") pendingTexts.add(r.target as Text);
        else if (r.type === "attributes") pendingAttrs.add(r.target as Element);
        else {
          r.addedNodes.forEach((n) => collect(n));
          if (r.target.nodeName === "TITLE") titleState = null;
        }
      }
      schedule();
    });
    const observe = () => {
      observer.observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: [...ATTRS, "value"] });
      const title = document.querySelector("title");
      if (title) observer.observe(title, { childList: true, characterData: true, subtree: true });
    };

    // Wait one frame after hydration so React has finished attaching to the server HTML.
    const start = requestAnimationFrame(() => {
      collect(document.body);
      flush();
    });

    return () => {
      stopped = true;
      cancelAnimationFrame(start);
      window.clearTimeout(revealTimer);
      observer.disconnect();
      reveal();
    };
  }, [lang]);

  return null;
}
