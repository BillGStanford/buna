/** Pure helpers for the /leaderboard page and launch results. Positions use plain competition ranking: 1, 1, 3. */
export const LEADERBOARD_PERIODS = [
  { value: "daily", label: "Daily", noun: "Day" },
  { value: "weekly", label: "Weekly", noun: "Week" },
  { value: "monthly", label: "Monthly", noun: "Month" },
  { value: "yearly", label: "Yearly", noun: "Year" },
] as const;
export type LeaderboardPeriod = (typeof LEADERBOARD_PERIODS)[number]["value"];

const DAY = /^\d{4}-\d{2}-\d{2}$/;
export const isoDay = (d: Date) => d.toISOString().slice(0, 10);
const utc = (iso: string) => new Date(`${iso}T00:00:00Z`);

export function parseLeaderboardParams(sp: Record<string, string | string[] | undefined>, now = new Date()): { period: LeaderboardPeriod; date: string } {
  const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";
  const p = first(sp.period);
  const period = LEADERBOARD_PERIODS.some((x) => x.value === p) ? (p as LeaderboardPeriod) : "daily";
  const raw = first(sp.date);
  const today = isoDay(now);
  const valid = DAY.test(raw) && !Number.isNaN(Date.parse(raw)) && isoDay(utc(raw)) === raw;
  const date = valid && raw <= today && raw >= "2024-01-01" ? raw : today;
  return { period, date };
}

/** First and last calendar day (UTC) of the period containing `date`. */
export function periodRange(period: LeaderboardPeriod, date: string): { from: string; to: string } {
  const d = utc(date);
  if (period === "daily") return { from: date, to: date };
  if (period === "weekly") {
    const from = new Date(d); from.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7));
    const to = new Date(from); to.setUTCDate(from.getUTCDate() + 6);
    return { from: isoDay(from), to: isoDay(to) };
  }
  if (period === "monthly") return { from: isoDay(new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1))), to: isoDay(new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0))) };
  return { from: `${d.getUTCFullYear()}-01-01`, to: `${d.getUTCFullYear()}-12-31` };
}

/** Anchor date for the previous (-1) or next (+1) period. */
export function shiftPeriod(period: LeaderboardPeriod, date: string, dir: -1 | 1): string {
  const d = utc(date);
  if (period === "daily") d.setUTCDate(d.getUTCDate() + dir);
  else if (period === "weekly") d.setUTCDate(d.getUTCDate() + 7 * dir);
  else if (period === "monthly") d.setUTCMonth(d.getUTCMonth() + dir, 1);
  else d.setUTCFullYear(d.getUTCFullYear() + dir, 0, 1);
  return isoDay(d);
}

const fmt = (iso: string, o: Intl.DateTimeFormatOptions) => utc(iso).toLocaleDateString("en-US", { timeZone: "UTC", ...o });
export function periodTitle(period: LeaderboardPeriod, date: string): string {
  const { from, to } = periodRange(period, date);
  if (period === "daily") return fmt(date, { month: "long", day: "numeric", year: "numeric" });
  if (period === "weekly") return `${fmt(from, { month: "short", day: "numeric" })} – ${fmt(to, { month: "short", day: "numeric", year: "numeric" })}`;
  if (period === "monthly") return fmt(date, { month: "long", year: "numeric" });
  return fmt(date, { year: "numeric" });
}

export type Medal = { label: string; tier: 1 | 2 | 3 };
/** Permanent recognition. Tied launches share a position, so two #1s both get the top badge. Only final results earn medals. */
export function medalFor(rank: number | null | undefined, final: boolean, period: LeaderboardPeriod = "daily"): Medal | null {
  if (!final || !rank || rank > 3) return null;
  const unit = period === "daily" ? "Day" : period === "weekly" ? "Week" : period === "monthly" ? "Month" : "Year";
  return rank === 1 ? { label: `Product of the ${unit}`, tier: 1 } : rank === 2 ? { label: "Second place", tier: 2 } : { label: "Third place", tier: 3 };
}
