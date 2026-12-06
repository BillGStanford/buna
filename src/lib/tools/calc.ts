/** Pure calculators for the free tools. No network, no AI: everything runs in the visitor's browser. */

export type ValuationInput = { arr: number; growth: number; grossMargin: number; nrr: number };
export function valuation({ arr, growth, grossMargin, nrr }: ValuationInput) {
  let multiple = growth >= 100 ? 12 : growth >= 50 ? 8 : growth >= 20 ? 5 : 3;
  if (grossMargin >= 80) multiple *= 1.1; else if (grossMargin < 60) multiple *= 0.8;
  if (nrr >= 120) multiple *= 1.15; else if (nrr < 90) multiple *= 0.85;
  const mid = Math.max(0, arr) * multiple;
  return { multiple: Math.round(multiple * 10) / 10, low: mid * 0.7, mid, high: mid * 1.3 };
}

export type RunwayInput = { cash: number; expenses: number; revenue: number; revenueGrowth: number };
export function runway({ cash, expenses, revenue, revenueGrowth }: RunwayInput) {
  let balance = cash, rev = revenue, months = 0;
  const path: number[] = [cash];
  while (balance > 0 && months < 120) {
    balance += rev - expenses; rev *= 1 + revenueGrowth / 100; months++; path.push(Math.max(0, balance));
    if (rev >= expenses && balance > 0) return { months: null as number | null, profitable: true, path, burn: Math.max(0, expenses - revenue) };
  }
  return { months: balance > 0 ? null : months, profitable: false, path, burn: Math.max(0, expenses - revenue) };
}

export type DilutionInput = { founderPct: number; otherPct: number; poolPct: number; raise: number; preMoney: number; newPoolPct: number };
export function dilution({ founderPct, otherPct, poolPct, raise, preMoney, newPoolPct }: DilutionInput) {
  const post = preMoney + raise;
  const investor = post > 0 ? (raise / post) * 100 : 0;
  const keep = Math.max(0, 100 - investor - newPoolPct) / 100;
  return { post, investor, founder: founderPct * keep, other: otherPct * keep, pool: poolPct * keep + newPoolPct, existingKept: keep * 100 };
}

export type UnitInput = { arpa: number; grossMargin: number; churn: number; cac: number };
export function unitEconomics({ arpa, grossMargin, churn, cac }: UnitInput) {
  const ltv = churn > 0 ? (arpa * (grossMargin / 100)) / (churn / 100) : 0;
  const margin = arpa * (grossMargin / 100);
  return { ltv, ratio: cac > 0 ? ltv / cac : 0, payback: margin > 0 ? cac / margin : 0, lifetime: churn > 0 ? 100 / churn : 0 };
}

const SYMBOL: Record<string, string> = { USD: "$", EUR: "€", GBP: "£" };
/** Formatted by hand (not Intl) so the server and the browser always render identical text. */
export function money(n: number, currency = "USD") {
  const prefix = SYMBOL[currency] ?? `${currency} `;
  const abs = Math.abs(n);
  const body = abs >= 1e9 ? `${+(abs / 1e9).toFixed(2)}B` : abs >= 1e6 ? `${+(abs / 1e6).toFixed(2)}M` : Math.round(abs).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  return `${n < 0 ? "-" : ""}${prefix}${body}`;
}

const ROOTS = ["Nova", "Pulse", "Kite", "Ember", "Atlas", "Orbit", "Lumen", "Forge", "Bloom", "Tide", "Spark", "Anchor", "Summit", "Relay", "Canopy"];
const AFRICAN = ["Selam", "Tena", "Habari", "Zuri", "Imani", "Nuru", "Jua", "Soko", "Kazi", "Mali", "Haraka", "Msingi", "Baobab", "Sheger", "Abay"];
const SUFFIX = ["ly", "ify", "io", "hub", "labs", "base", "wise", "ly", "ster", "ora", "ia", "ex"];
const CUT = (w: string) => w.replace(/[aeiou]+$/i, "");
export type NameStyle = "modern" | "compound" | "african" | "short";
export function generateNames(keyword: string, style: NameStyle, rand: () => number, count = 12): string[] {
  const pick = <T,>(a: readonly T[]) => a[Math.floor(rand() * a.length)]!;
  const key = keyword.trim().replace(/[^a-z0-9]/gi, "").slice(0, 14);
  const cap = (w: string) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase();
  const out = new Set<string>();
  for (let i = 0; i < 400 && out.size < count; i++) {
    const base = key && rand() < 0.7 ? cap(key) : pick(ROOTS);
    let name = "";
    if (style === "modern") name = (rand() < 0.5 ? CUT(base) : base) + pick(SUFFIX);
    else if (style === "compound") name = pick(ROOTS) + (key && rand() < 0.6 ? cap(key) : pick(ROOTS));
    else if (style === "african") name = rand() < 0.5 || !key ? pick(AFRICAN) + (rand() < 0.5 ? pick(SUFFIX) : "") : pick(AFRICAN) + cap(key);
    else name = (CUT(base).slice(0, 4) + pick(["a", "o", "i", "ly", "x", "ra", "vo"])).replace(/^(.)/, (m) => m.toUpperCase());
    name = name.charAt(0).toUpperCase() + name.slice(1);
    if (name.length >= 3 && name.length <= 14 && name.toLowerCase() !== key.toLowerCase()) out.add(name);
  }
  return [...out];
}

/** Small seeded generator so a mockup can be reproduced from its seed. */
export function seeded(seed: number) { let s = seed >>> 0 || 1; return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296); }
