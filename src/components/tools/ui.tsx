"use client";
import { useId } from "react";

const box = "h-11 w-full rounded-md border border-line bg-surface px-3 text-base outline-none focus:border-primary";
export function Num({ label, value, onChange, suffix, hint, step }: { label: string; value: number; onChange: (n: number) => void; suffix?: string; hint?: string; step?: number }) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="mb-1 block text-sm font-semibold">{label}</label>
      <div className="relative"><input id={id} type="number" inputMode="decimal" min={0} step={step ?? "any"} value={Number.isFinite(value) ? value : ""} onChange={(e) => onChange(e.target.value === "" ? 0 : Math.max(0, Number(e.target.value)))} className={box} />{suffix ? <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-sm text-muted">{suffix}</span> : null}</div>
      {hint ? <p className="mt-1 text-xs text-muted">{hint}</p> : null}
    </div>
  );
}
export function Txt({ label, value, onChange, max = 80, rows }: { label: string; value: string; onChange: (s: string) => void; max?: number; rows?: number }) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="mb-1 block text-sm font-semibold">{label}</label>
      {rows ? <textarea id={id} rows={rows} maxLength={max} value={value} onChange={(e) => onChange(e.target.value)} className={`${box} h-auto py-2`} /> : <input id={id} maxLength={max} value={value} onChange={(e) => onChange(e.target.value)} className={box} />}
    </div>
  );
}
export function Result({ label, value, big, tone }: { label: string; value: string; big?: boolean; tone?: "good" | "bad" }) {
  return <div className="rounded-xl border border-line bg-surface p-4"><p className="text-xs font-bold uppercase tracking-wider text-muted">{label}</p><p className={`mt-1 font-extrabold tabular-nums ${big ? "text-3xl" : "text-2xl"} ${tone === "good" ? "text-primary" : tone === "bad" ? "text-danger" : ""}`}>{value}</p></div>;
}
export const CURRENCIES = ["USD", "EUR", "GBP", "ETB", "KES", "NGN", "ZAR", "GHS", "EGP"];
export function CurrencySelect({ value, onChange }: { value: string; onChange: (c: string) => void }) {
  const id = useId();
  return <div><label htmlFor={id} className="mb-1 block text-sm font-semibold">Currency</label><select id={id} value={value} onChange={(e) => onChange(e.target.value)} className={box}>{CURRENCIES.map((c) => <option key={c}>{c}</option>)}</select></div>;
}
export const panel = "grid gap-6 rounded-2xl border border-line bg-surface p-5 shadow-sm sm:p-7 lg:grid-cols-2";
