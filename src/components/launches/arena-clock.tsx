"use client";
import { useEffect, useState } from "react";
import { Timer } from "lucide-react";

const parts = (ms: number) => {
  const s = Math.max(0, Math.floor(ms / 1000));
  return { h: Math.floor(s / 3600), m: Math.floor((s % 3600) / 60), s: s % 60 };
};

/** Ticking clock for when the day's last live launch finishes voting. */
export function ArenaClock({ endsAt }: { endsAt: string }) {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => { setNow(Date.now()); const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t); }, []);
  const ms = now === null ? null : new Date(endsAt).getTime() - now;
  const p = ms === null ? null : parts(ms);
  const cell = (v: number | undefined, unit: string) => (
    <span className="inline-flex items-baseline gap-0.5"><span className="min-w-[2ch] text-right text-2xl font-extrabold tabular-nums sm:text-3xl">{v === undefined ? "--" : String(v).padStart(2, "0")}</span><span className="text-xs font-semibold text-muted">{unit}</span></span>
  );
  return (
    <div className="inline-flex flex-wrap items-center gap-x-4 gap-y-1 rounded-2xl border border-primary/30 bg-primary-pale px-4 py-3" role="timer" aria-label="Time until today's arena closes">
      <span className="flex items-center gap-2 text-sm font-bold text-primary"><Timer className="h-4 w-4" aria-hidden="true" />Today’s Arena closes in</span>
      <span className="flex gap-2.5" suppressHydrationWarning>{cell(p?.h, "h")}{cell(p?.m, "m")}{cell(p?.s, "s")}</span>
    </div>
  );
}
