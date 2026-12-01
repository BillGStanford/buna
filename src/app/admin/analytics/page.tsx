import { requireAdmin } from "@/lib/auth/session";
import { createAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

type DailyRow = {
  day: string;
  event_type: string;
  source: string;
  campaign: string;
  country_code: string;
  device_type: string;
  event_count: number;
  unique_visitors: number;
};
type PathRow = { day: string; path: string; event_count: number; unique_visitors: number };

const DAY = 86_400_000;
const fmt = (value: number) => value.toLocaleString();
const pct = (numerator: number, denominator: number) =>
  denominator ? `${((numerator / denominator) * 100).toFixed(1)}%` : "—";

function Breakdown({
  title,
  description,
  rows,
}: {
  title: string;
  description: string;
  rows: { label: string; value: number }[];
}) {
  const total = rows.reduce((sum, row) => sum + row.value, 0);
  return (
    <section className="rounded-xl border border-line bg-surface p-4">
      <h2 className="font-semibold">{title}</h2>
      <p className="mt-1 text-xs text-muted">{description}</p>
      {rows.length ? (
        <ol className="mt-4 space-y-3">
          {rows.slice(0, 10).map((row) => (
            <li key={row.label}>
              <div className="mb-1 flex items-center justify-between gap-3 text-sm">
                <span className="min-w-0 truncate">{row.label}</span>
                <strong className="shrink-0 tabular-nums">{fmt(row.value)}</strong>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-muted/20">
                <div className="h-full rounded-full bg-primary" style={{ width: `${Math.max(2, (row.value / Math.max(1, total)) * 100)}%` }} />
              </div>
            </li>
          ))}
        </ol>
      ) : <p className="mt-4 text-sm text-muted">No data recorded in this period.</p>}
    </section>
  );
}

export default async function PlatformAnalyticsPage({
  searchParams,
}: {
  searchParams?: Promise<{ range?: string }>;
}) {
  await requireAdmin();
  const params = await searchParams;
  const range = params?.range === "7" || params?.range === "90" ? Number(params.range) : 30;
  const now = new Date();
  const since = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - (range - 1)));
  const sinceDate = since.toISOString().slice(0, 10);
  const db = createAdminClient();

  const [aggregateResult, pathResult, visitorResult] = await Promise.all([
    db.from("platform_analytics_daily")
      .select("day,event_type,event_count,source,campaign,country_code,device_type")
      .gte("day", sinceDate)
      .order("day", { ascending: true }),
    db.from("platform_analytics_daily_paths")
      .select("day,path,event_count,unique_visitors")
      .gte("day", sinceDate),
    db.from("platform_analytics_visitors")
      .select("visitor_id", { count: "exact", head: true })
      .gte("last_seen_at", since.toISOString()),
  ]);

  if (aggregateResult.error || pathResult.error || visitorResult.error) {
    throw new Error("Platform analytics could not be loaded. Confirm migrations 0040 and 0070 and the service-role configuration.");
  }

  const groups = (aggregateResult.data ?? []) as DailyRow[];
  const paths = (pathResult.data ?? []) as PathRow[];
  const total = (type: string) => groups
    .filter((row) => row.event_type === type)
    .reduce((sum, row) => sum + Number(row.event_count), 0);
  const views = total("page_view");
  const signups = total("signup_created");
  const verified = total("email_verified");
  const onboarded = total("onboarding_completed");
  const launchViews = total("launch_view");
  const submitted = total("launch_submitted");
  const votes = total("launch_vote");
  const published = total("launch_published");
  const unique = visitorResult.count ?? 0;

  const group = (key: "source" | "campaign" | "country_code" | "device_type") => {
    const map = new Map<string, number>();
    for (const row of groups) {
      if (row.event_type !== "page_view") continue;
      const label = row[key] || "unknown";
      map.set(label, (map.get(label) ?? 0) + Number(row.event_count));
    }
    return [...map.entries()]
      .map(([label, value]) => ({ label: label === "ZZ" ? "Unknown / unavailable" : label, value }))
      .sort((a, b) => b.value - a.value);
  };

  const sumPaths = new Map<string, number>();
  for (const row of paths) sumPaths.set(row.path, (sumPaths.get(row.path) ?? 0) + Number(row.event_count));
  const topPages = [...sumPaths.entries()].map(([label, value]) => ({ label, value })).sort((a, b) => b.value - a.value);

  const byDay = new Map<string, number>();
  for (const row of groups) {
    if (row.event_type === "page_view") byDay.set(row.day, (byDay.get(row.day) ?? 0) + Number(row.event_count));
  }
  const trend = Array.from({ length: range }, (_, index) => {
    const date = new Date(Date.UTC(since.getUTCFullYear(), since.getUTCMonth(), since.getUTCDate() + index));
    const key = date.toISOString().slice(0, 10);
    return { day: key, views: byDay.get(key) ?? 0 };
  });
  const maxViews = Math.max(1, ...trend.map((item) => item.views));
  const cards: [string, number, string][] = [
    ["Page views", views, "Public page-view events"],
    ["Unique visitors", unique, "Distinct first-party browser IDs"],
    ["New signups", signups, "Successful new account creations"],
    ["Email verified", verified, "Successful verification events"],
    ["Onboarding completed", onboarded, "Completed onboarding events"],
    ["Launch views", launchViews, "Launch detail views"],
    ["Launches submitted", submitted, "Successful submissions"],
    ["Launch votes", votes, "Successful new votes"],
    ["Launches published", published, "Moderation and scheduled publications"],
  ];

  return (
    <div className="space-y-7">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.12em] text-primary-deep">Measure and audit</p>
          <h1 className="mt-1 text-2xl font-bold">Platform analytics</h1>
          <p className="mt-1 text-sm text-muted">Buna acquisition, activation and discovery · first-party measurement.</p>
        </div>
        <nav aria-label="Analytics reporting period" className="flex flex-wrap gap-2">
          {[7, 30, 90].map((days) => (
            <a key={days} href={`/admin/analytics?range=${days}`} aria-current={range === days ? "page" : undefined}
              className={`rounded-lg border px-3 py-2 text-sm font-semibold no-underline ${range === days ? "border-primary bg-primary-pale text-primary-deep" : "border-line text-muted hover:text-ink"}`}>
              {days} days
            </a>
          ))}
        </nav>
      </header>

      <section aria-label="Platform metrics" className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {cards.map(([label, value, note]) => (
          <article key={label} className="rounded-xl border border-line bg-surface p-4">
            <p className="text-sm text-muted">{label}</p>
            <p className="mt-2 text-3xl font-bold tabular-nums">{fmt(value)}</p>
            <p className="mt-1 text-xs text-muted">{note}</p>
          </article>
        ))}
      </section>

      <section className="rounded-xl border border-line bg-surface p-4">
        <h2 className="font-semibold">Public traffic trend</h2>
        <p className="mt-1 text-xs text-muted">Daily page views · UTC · {range}-day reporting window</p>
        <div role="img" aria-label={`Daily page views: ${trend.map((item) => `${item.day}: ${item.views}`).join(", ")}`}
          className="mt-5 flex h-48 items-end gap-1">
          {trend.map((item) => (
            <div key={item.day} className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1">
              {range <= 30 ? <span className="text-[9px] tabular-nums text-muted">{item.views || ""}</span> : null}
              <div className="w-full rounded-t bg-primary" style={{ height: `${(item.views / maxViews) * 100}%`, minHeight: item.views ? 3 : 1, opacity: item.views ? 1 : 0.18 }} />
              {range <= 7 || (range === 30 && [0, 7, 14, 21, 29].includes(new Date(item.day + "T00:00:00Z").getUTCDate() - 1)) ?
                <span className="text-[9px] text-muted">{item.day.slice(5)}</span> : null}
            </div>
          ))}
        </div>
      </section>

      <section className="grid gap-4 xl:grid-cols-2">
        <Breakdown title="Top public pages" description="Most-viewed public paths; private, auth and dashboard paths are excluded at collection." rows={topPages} />
        <Breakdown title="Acquisition sources" description="First-touch source attribution for public page views." rows={group("source")} />
        <Breakdown title="Countries" description="Country-level totals only; unknown locations are not inferred." rows={group("country_code")} />
        <Breakdown title="Devices" description="Broad device categories, not browser fingerprints." rows={group("device_type")} />
        <Breakdown title="Campaigns" description="Sanitized UTM campaign labels associated with page views." rows={group("campaign").filter((row) => row.label !== "unknown")} />
      </section>

      <section className="rounded-xl border border-line bg-surface p-4">
        <h2 className="font-semibold">Activation event ratios</h2>
        <p className="mt-1 text-xs text-muted">Event-volume ratios for this reporting window, not person-level cohort conversion rates.</p>
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          {[
            ["Signup events / unique visitors", pct(signups, unique)],
            ["Verification events / signup events", pct(verified, signups)],
            ["Onboarding events / verification events", pct(onboarded, verified)],
          ].map(([label, value]) => (
            <article key={label} className="rounded-lg border border-line p-3">
              <p className="text-sm text-muted">{label}</p>
              <p className="mt-2 text-2xl font-bold tabular-nums">{value}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="rounded-xl border border-line bg-surface p-4">
        <h2 className="font-semibold">Launch activity</h2>
        <div className="mt-3 grid gap-3 sm:grid-cols-3">
          {[
            ["Launch views", launchViews],
            ["Launches submitted", submitted],
            ["Launch votes", votes],
            ["Launches published", published],
          ].map(([label, value]) => (
            <div key={label} className="rounded-lg bg-muted/10 p-3">
              <p className="text-sm text-muted">{label}</p>
              <p className="mt-1 text-xl font-semibold tabular-nums">{fmt(Number(value))}</p>
            </div>
          ))}
        </div>
      </section>

      <p className="text-xs leading-5 text-muted">
        Metrics are first-party and prospective; no historical activity is reconstructed. Unique visitors are random browser identifiers, not verified people. Visitors who opt out, block browser storage or use unsupported privacy settings are excluded. Geography is country-level only. Daily aggregates are retained for longitudinal reporting; raw visitor and event records are pruned after 13 months. Buna’s startup analytics remain separately scoped to each authorized startup team.
      </p>
    </div>
  );
}
