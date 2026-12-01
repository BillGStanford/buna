import { isKnownCountry } from "@/lib/geo";
import { STAGES } from "./constants";

export type DirectorySort = "newest" | "name" | "featured";
export type DirectoryFeed = "discover" | "trending" | "rising" | "popular" | "newest" | "updated" | "featured" | "fundraising";

export type DirectoryParams = {
  q: string;
  country: string;
  city: string;
  category: string;
  stage: string;
  sort: DirectorySort;
  feed: DirectoryFeed;
  fundraisingStatus: string;
  fundingRound: string;
  businessModel: string;
  targetGeography: string;
  verificationStatus: string;
  page: number;
};

export const DEFAULT_PARAMS: DirectoryParams = {
  q: "", country: "", city: "", category: "", stage: "", sort: "newest", feed: "discover",
  fundraisingStatus: "", fundingRound: "", businessModel: "", targetGeography: "", verificationStatus: "", page: 1,
};

type RawParams = Record<string, string | string[] | undefined>;

const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

/**
 * Strips characters that have meaning in PostgREST filter strings or SQL LIKE patterns
 * (commas, parentheses, quotes, wildcards, backslashes) so user text can only ever be a plain term.
 */
export function sanitizeSearchTerm(input: string, maxLength = 80): string {
  return input.replace(/[,()%*_"'\\:;<>]/g, " ").replace(/\s+/g, " ").trim().slice(0, maxLength);
}

/** Turns untrusted query-string values into a safe, normalised DirectoryParams. Unknown values are dropped. */
export function parseDirectoryParams(sp: RawParams): DirectoryParams {
  const country = first(sp.country).trim().toUpperCase();
  const category = first(sp.category).trim().toLowerCase();
  const stage = first(sp.stage).trim();
  const sort = first(sp.sort).trim();
  const feed = first(sp.feed).trim();
  const fundraisingStatus = first(sp.fundraisingStatus).trim();
  const fundingRound = first(sp.fundingRound).trim();
  const verificationStatus = first(sp.verificationStatus).trim();
  const page = Number.parseInt(first(sp.page), 10);
  return {
    q: sanitizeSearchTerm(first(sp.q)),
    country: isKnownCountry(country) ? country : "",
    city: sanitizeSearchTerm(first(sp.city), 60),
    category: /^[a-z0-9]+(-[a-z0-9]+)*$/.test(category) ? category : "",
    stage: STAGES.some((s) => s.value === stage) ? stage : "",
    sort: sort === "name" || sort === "featured" ? sort : "newest",
    feed: ["trending", "rising", "popular", "newest", "updated", "featured", "fundraising"].includes(feed) ? feed as DirectoryFeed : "discover",
    fundraisingStatus: ["raising", "not_raising", "open_to_conversations", "closed"].includes(fundraisingStatus) ? fundraisingStatus : "",
    fundingRound: ["pre_seed", "seed", "series_a", "series_b", "series_c", "growth", "debt", "grant", "other"].includes(fundingRound) ? fundingRound : "",
    businessModel: sanitizeSearchTerm(first(sp.businessModel), 80),
    targetGeography: sanitizeSearchTerm(first(sp.targetGeography), 60),
    verificationStatus: ["unverified", "pending", "verified", "rejected", "revoked"].includes(verificationStatus) ? verificationStatus : "",
    page: Number.isFinite(page) && page >= 1 ? Math.min(page, 1000) : 1,
  };
}

export function hasActiveFilters(p: DirectoryParams): boolean {
  return Boolean(p.q || p.country || p.city || p.category || p.stage || p.sort !== "newest" || p.feed !== "discover" ||
    p.fundraisingStatus || p.fundingRound || p.businessModel || p.targetGeography || p.verificationStatus);
}

/** Builds a /startups URL, leaving out defaults so links stay short and canonical. */
export function buildDirectoryHref(overrides: Partial<DirectoryParams>, base: DirectoryParams = DEFAULT_PARAMS, path = "/startups"): string {
  const p = { ...base, ...overrides };
  const qs = new URLSearchParams();
  if (p.q) qs.set("q", p.q);
  if (p.country) qs.set("country", p.country);
  if (p.city) qs.set("city", p.city);
  if (p.category) qs.set("category", p.category);
  if (p.stage) qs.set("stage", p.stage);
  if (p.feed !== "discover") qs.set("feed", p.feed);
  if (p.fundraisingStatus) qs.set("fundraisingStatus", p.fundraisingStatus);
  if (p.fundingRound) qs.set("fundingRound", p.fundingRound);
  if (p.businessModel) qs.set("businessModel", p.businessModel);
  if (p.targetGeography) qs.set("targetGeography", p.targetGeography);
  if (p.verificationStatus) qs.set("verificationStatus", p.verificationStatus);
  if (p.sort !== "newest") qs.set("sort", p.sort);
  if (p.page > 1) qs.set("page", String(p.page));
  const s = qs.toString();
  return s ? `${path}?${s}` : path;
}

/** Page numbers to render, with ellipses: always first, last and the current neighbourhood. */
export function paginationWindow(page: number, pages: number): (number | "…")[] {
  if (pages <= 7) return Array.from({ length: pages }, (_, i) => i + 1);
  const set = new Set([1, pages, page - 1, page, page + 1].filter((n) => n >= 1 && n <= pages));
  const sorted = [...set].sort((a, b) => a - b);
  const out: (number | "…")[] = [];
  sorted.forEach((n, i) => {
    const prev = sorted[i - 1];
    if (prev !== undefined && n - prev > 1) out.push("…");
    out.push(n);
  });
  return out;
}
