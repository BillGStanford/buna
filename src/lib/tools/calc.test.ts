import { describe, expect, it } from "vitest";
import { dilution, generateNames, runway, seeded, valuation } from "./calc";

describe("free tool calculators", () => {
  it("values higher growth at a higher multiple and brackets the midpoint", () => {
    const slow = valuation({ arr: 1_000_000, growth: 10, grossMargin: 70, nrr: 100 });
    const fast = valuation({ arr: 1_000_000, growth: 120, grossMargin: 70, nrr: 100 });
    expect(fast.mid).toBeGreaterThan(slow.mid);
    expect(fast.low).toBeLessThan(fast.mid); expect(fast.high).toBeGreaterThan(fast.mid);
  });
  it("computes runway months and reports profitability", () => {
    expect(runway({ cash: 120_000, expenses: 20_000, revenue: 0, revenueGrowth: 0 }).months).toBe(6);
    expect(runway({ cash: 1, expenses: 10, revenue: 20, revenueGrowth: 0 }).profitable).toBe(true);
  });
  it("dilutes everyone proportionally and keeps the total at 100%", () => {
    const d = dilution({ founderPct: 80, otherPct: 10, poolPct: 10, raise: 1_000_000, preMoney: 4_000_000, newPoolPct: 5 });
    expect(d.investor).toBeCloseTo(20); expect(d.founder + d.other + d.pool + d.investor).toBeCloseTo(100);
  });
  it("generates unique names deterministically", () => {
    const a = generateNames("coffee", "modern", seeded(1)); const b = generateNames("coffee", "modern", seeded(1));
    expect(a).toEqual(b); expect(new Set(a).size).toBe(a.length); expect(a.length).toBeGreaterThan(5);
  });
});

import { writePosts } from "./posts";
describe("launch posts", () => {
  it("includes the startup, link and Buna in every post", () => {
    const p = writePosts({ name: "Sheger Pay", oneLiner: "mobile payments", audience: "shops", problem: "Cash is slow", url: "https://x.co", tone: "excited", buna: "" });
    for (const t of [p.x, p.li, p.tg]) { expect(t).toContain("Sheger Pay"); expect(t.toLowerCase()).toContain("buna"); }
    expect(p.x).toContain("https://x.co");
  });
});
