import { describe, expect, it } from "vitest";
import { medalFor, parseLeaderboardParams, periodRange, periodTitle, shiftPeriod } from "./leaderboard";

const now = new Date("2026-12-07T20:00:00Z");
describe("leaderboard helpers", () => {
  it("defaults to today's daily board and rejects bad or future dates", () => {
    expect(parseLeaderboardParams({}, now)).toEqual({ period: "daily", date: "2026-12-07" });
    expect(parseLeaderboardParams({ period: "weekly", date: "2026-12-01" }, now)).toEqual({ period: "weekly", date: "2026-12-01" });
    expect(parseLeaderboardParams({ period: "x", date: "2027-01-01" }, now)).toEqual({ period: "daily", date: "2026-12-07" });
    expect(parseLeaderboardParams({ date: "2026-02-31" }, now).date).toBe("2026-12-07");
  });
  it("computes period ranges (week starts Monday)", () => {
    expect(periodRange("weekly", "2026-12-07")).toEqual({ from: "2026-12-07", to: "2026-12-13" });
    expect(periodRange("weekly", "2026-12-13")).toEqual({ from: "2026-12-07", to: "2026-12-13" });
    expect(periodRange("monthly", "2026-02-10")).toEqual({ from: "2026-02-01", to: "2026-02-28" });
    expect(periodRange("yearly", "2026-06-01")).toEqual({ from: "2026-01-01", to: "2026-12-31" });
  });
  it("shifts and titles periods", () => {
    expect(shiftPeriod("daily", "2026-03-01", -1)).toBe("2026-02-28");
    expect(shiftPeriod("monthly", "2026-01-31", 1)).toBe("2026-02-01");
    expect(periodTitle("daily", "2026-12-07")).toBe("December 7, 2026");
    expect(periodTitle("monthly", "2026-12-07")).toBe("December 2026");
  });
  it("awards medals only to final results; ties share the top badge", () => {
    expect(medalFor(1, true)?.label).toBe("Product of the Day");
    expect(medalFor(1, true, "weekly")?.label).toBe("Product of the Week");
    expect(medalFor(2, true)?.label).toBe("Second place");
    expect(medalFor(3, true)?.label).toBe("Third place");
    expect(medalFor(4, true)).toBeNull();
    expect(medalFor(1, false)).toBeNull();
  });
});
