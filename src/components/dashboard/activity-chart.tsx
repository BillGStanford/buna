"use client";

import * as React from "react";
import { cn } from "@/lib/utils";
import type { ActivityPoint } from "@/lib/dashboard/overview";

const RANGES = [7, 30, 90] as const;
const fmt = (n: number) => (n >= 1000 ? `${(n / 1000).toFixed(n >= 10000 ? 0 : 1)}K` : String(n));
const label = (day: string) => new Date(`${day}T00:00:00Z`).toLocaleDateString("en", { month: "short", day: "numeric", timeZone: "UTC" });

/** Smooth path through points (Catmull-Rom → cubic Bézier). */
function smooth(pts: [number, number][]) {
  if (pts.length < 2) return "";
  let d = `M${pts[0]![0]},${pts[0]![1]}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)]!, p1 = pts[i]!, p2 = pts[i + 1]!, p3 = pts[Math.min(pts.length - 1, i + 2)]!;
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6], c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += ` C${c1[0]!.toFixed(1)},${Math.min(c1[1]!, 200).toFixed(1)} ${c2[0]!.toFixed(1)},${Math.min(c2[1]!, 200).toFixed(1)} ${p2[0].toFixed(1)},${p2[1].toFixed(1)}`;
  }
  return d;
}

/** "Your Activity" chart: views of your companies (area) and votes on your launches (line), with a 7d / 30d / 90d switch. */
export function ActivityChart({ data }: { data: ActivityPoint[] }) {
  const [range, setRange] = React.useState<(typeof RANGES)[number]>(30);
  const [hover, setHover] = React.useState<number | null>(null);
  const rows = data.slice(-range);
  const W = 800, H = 230, L = 44, R = 40, T = 14, B = 30;
  const max = Math.max(4, ...rows.map((r) => r.views));
  const vmax = Math.max(4, ...rows.map((r) => r.votes));
  const vstep = Math.pow(10, Math.floor(Math.log10(vmax))) / 2;
  const vtop = Math.ceil(vmax / vstep) * vstep;
  const step = Math.pow(10, Math.floor(Math.log10(max))) / 2;
  const top = Math.ceil(max / step) * step;
  const x = (i: number) => L + (i * (W - L - R)) / Math.max(1, rows.length - 1);
  const y = (v: number) => T + (1 - v / top) * (H - T - B);
  const views = rows.map((r, i) => [x(i), y(r.views)] as [number, number]);
  const votes = rows.map((r, i) => [x(i), T + (1 - r.votes / vtop) * (H - T - B)] as [number, number]);
  const viewPath = smooth(views);
  const ticks = [0, top / 3, (2 * top) / 3, top];
  const xTicks = [0, Math.round((rows.length - 1) / 4), Math.round((rows.length - 1) / 2), Math.round((3 * (rows.length - 1)) / 4), rows.length - 1];
  const totals = rows.reduce((a, r) => ({ views: a.views + r.views, votes: a.votes + r.votes }), { views: 0, votes: 0 });
  const h = hover !== null ? rows[hover] : null;
  const onMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    const px = ((e.clientX - box.left) / box.width) * W;
    setHover(Math.max(0, Math.min(rows.length - 1, Math.round(((px - L) / (W - L - R)) * (rows.length - 1)))));
  };
  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-4 text-sm text-muted">
          <span className="inline-flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-full bg-primary" />Views <strong className="text-ink tabular-nums">{fmt(totals.views)}</strong></span>
          <span className="inline-flex items-center gap-2"><span className="h-0.5 w-4 rounded bg-amber-500" />Votes <span className="text-xs">(right scale)</span> <strong className="text-ink tabular-nums">{fmt(totals.votes)}</strong></span>
        </div>
        <div role="group" aria-label="Time range" className="flex gap-1.5">
          {RANGES.map((r) => (
            <button key={r} type="button" aria-pressed={range === r} onClick={() => { setRange(r); setHover(null); }}
              className={cn("h-9 rounded-full px-4 text-sm font-semibold transition", range === r ? "bg-primary text-white" : "bg-pale text-ink hover:bg-primary-mint")}>{r}d</button>
          ))}
        </div>
      </div>
      <div className="relative mt-3">
        <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full touch-none select-none" role="img"
          aria-label={`Last ${range} days: ${totals.views} views and ${totals.votes} votes`} onPointerMove={onMove} onPointerLeave={() => setHover(null)}>
          <defs><linearGradient id="act-fill" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor="rgb(var(--primary))" stopOpacity="0.25" /><stop offset="100%" stopColor="rgb(var(--primary))" stopOpacity="0" /></linearGradient></defs>
          {ticks.map((t) => <g key={t}><line x1={L} x2={W - R} y1={y(t)} y2={y(t)} stroke="rgb(var(--line))" /><text x={L - 10} y={y(t) + 4} textAnchor="end" className="fill-muted text-[12px]">{fmt(Math.round(t))}</text><text x={W - R + 8} y={y(t) + 4} textAnchor="start" className="fill-amber-600 text-[11px] dark:fill-amber-400">{fmt(Math.round((t / top) * vtop))}</text></g>)}
          {xTicks.filter((v, i, a) => a.indexOf(v) === i).map((i) => rows[i] ? <text key={i} x={x(i)} y={H - 8} textAnchor={i === 0 ? "start" : i === rows.length - 1 ? "end" : "middle"} className="fill-muted text-[12px]">{label(rows[i]!.day)}</text> : null)}
          <path d={`${viewPath} L${x(rows.length - 1)},${y(0)} L${x(0)},${y(0)} Z`} fill="url(#act-fill)" />
          <path d={viewPath} fill="none" stroke="rgb(var(--primary))" strokeWidth="3" strokeLinecap="round" />
          <path d={smooth(votes)} fill="none" stroke="#F59E0B" strokeWidth="2" strokeDasharray="5 5" strokeLinecap="round" />
          {views.length ? <circle cx={views[views.length - 1]![0]} cy={views[views.length - 1]![1]} r="6" fill="rgb(var(--primary))" stroke="rgb(var(--surface))" strokeWidth="3" /> : null}
          {hover !== null && views[hover] ? <g><line x1={views[hover]![0]} x2={views[hover]![0]} y1={T} y2={y(0)} stroke="rgb(var(--primary))" strokeOpacity="0.3" /><circle cx={views[hover]![0]} cy={views[hover]![1]} r="5" fill="rgb(var(--primary))" /></g> : null}
        </svg>
        {h && hover !== null ? (
          <div className="pointer-events-none absolute top-2 rounded-xl border border-line bg-surface px-3 py-2 text-xs shadow-lg"
            style={{ left: `${(x(hover) / W) * 100}%`, transform: hover > rows.length / 2 ? "translateX(calc(-100% - 12px))" : "translateX(12px)" }}>
            <p className="text-muted">{label(h.day)}</p>
            <p className="font-semibold text-ink"><span className="mr-1.5 inline-block h-2 w-2 rounded-full bg-primary" />{h.views} views</p>
            <p className="font-semibold text-ink"><span className="mr-1.5 inline-block h-2 w-2 rounded-full bg-amber-500" />{h.votes} votes</p>
          </div>
        ) : null}
      </div>
    </div>
  );
}
