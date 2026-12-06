"use client";
import { useEffect, useRef, useState } from "react";
import { buttonStyles } from "@/components/ui/button";
import { writePosts, type PostInput } from "@/lib/tools/posts";
import { download, wrap } from "./canvas-tools";
import { panel, Txt } from "./ui";

function Copy({ text, label }: { text: string; label: string }) {
  const [done, setDone] = useState(false);
  return <button type="button" onClick={async () => { try { await navigator.clipboard.writeText(text); setDone(true); setTimeout(() => setDone(false), 1500); } catch {} }} className={buttonStyles("secondary", "sm")}>{done ? "Copied ✓" : label}</button>;
}

export function PostWriterTool() {
  const [i, setI] = useState<PostInput>({ name: "Sheger Pay", oneLiner: "mobile payments for neighbourhood shops", audience: "small business owners", problem: "Small shops still lose sales because customers don't carry cash.", url: "https://example.com", tone: "excited", buna: "" });
  const p = writePosts(i); const set = (k: keyof PostInput) => (v: string) => setI({ ...i, [k]: v });
  const posts: [string, string, number | null][] = [["X", p.x, 280], ["LinkedIn", p.li, null], ["Telegram", p.tg, null]];
  return (
    <div className={panel}>
      <div className="space-y-4">
        <Txt label="Startup name" value={i.name} onChange={set("name")} max={40} /><Txt label="What it does (one line)" value={i.oneLiner} onChange={set("oneLiner")} max={120} /><Txt label="Who it's for" value={i.audience} onChange={set("audience")} max={60} /><Txt label="The problem it solves (optional)" value={i.problem} onChange={set("problem")} max={200} rows={2} /><Txt label="Your website link" value={i.url} onChange={set("url")} max={120} /><Txt label="Your Buna page link (optional)" value={i.buna} onChange={set("buna")} max={120} />
        <fieldset><legend className="mb-1 text-sm font-semibold">Tone</legend><div className="flex flex-wrap gap-2">{(["excited", "professional", "humble"] as const).map((t) => <label key={t} className="cursor-pointer rounded-full border-2 border-line px-4 py-2 text-sm font-semibold capitalize has-[:checked]:border-primary has-[:checked]:bg-primary-mint"><input type="radio" name="tone" checked={i.tone === t} onChange={() => setI({ ...i, tone: t })} className="sr-only" />{t}</label>)}</div></fieldset>
      </div>
      <div className="space-y-4" aria-live="polite">{posts.map(([label, text, max]) => <div key={label} className="rounded-xl border border-line bg-surface p-4"><div className="mb-2 flex items-center justify-between"><p className="text-sm font-bold">{label} post</p><div className="flex items-center gap-3">{max ? <span className={`text-xs tabular-nums ${text.length > max ? "font-bold text-danger" : "text-muted"}`}>{text.length}/{max}</span> : null}<Copy text={text} label="Copy" /></div></div><pre className="whitespace-pre-wrap break-words font-sans text-sm leading-relaxed">{text}</pre>{max && text.length > max ? <p role="alert" className="mt-2 text-xs font-semibold text-danger">Over {max} characters. Shorten the one-liner or remove the Buna line.</p> : null}</div>)}</div>
    </div>
  );
}

const THEMES = { forest: ["#0b3d2e", "#ffffff", "#6ee7b7"], sand: ["#fff7e6", "#1b1b18", "#b45309"], night: ["#0f172a", "#f8fafc", "#38bdf8"], clean: ["#ffffff", "#111827", "#067a57"] } as const;
type Theme = keyof typeof THEMES;
const FORMATS = { landscape: [1200, 675, "X / LinkedIn"], square: [1080, 1080, "Square"], story: [1080, 1920, "Story"] } as const;
type Format = keyof typeof FORMATS;
const F = "Inter, Arial, sans-serif";

function Picker<T extends string>({ legend, value, options, onChange, name }: { legend: string; value: T; options: [T, string][]; onChange: (v: T) => void; name: string }) {
  return <fieldset><legend className="mb-1 text-sm font-semibold">{legend}</legend><div className="flex flex-wrap gap-2">{options.map(([v, l]) => <label key={v} className="cursor-pointer rounded-full border-2 border-line px-3 py-1.5 text-sm font-semibold capitalize has-[:checked]:border-primary has-[:checked]:bg-primary-mint"><input type="radio" name={name} checked={value === v} onChange={() => onChange(v)} className="sr-only" />{l}</label>)}</div></fieldset>;
}
function bunaMark(ctx: CanvasRenderingContext2D, W: number, H: number, fg: string, ac: string, pad: number) {
  ctx.textAlign = "right"; ctx.fillStyle = ac; ctx.font = `800 ${Math.round(W * 0.026)}px ${F}`; ctx.fillText("buna.africa", W - pad, H - pad); ctx.globalAlpha = 0.7; ctx.fillStyle = fg; ctx.font = `500 ${Math.round(W * 0.019)}px ${F}`; ctx.fillText("Featured on Buna", W - pad, H - pad - W * 0.034); ctx.globalAlpha = 1; ctx.textAlign = "left";
}

type LaunchCard = { name: string; tagline: string; stats: [string, string][] };
function drawLaunch(c: HTMLCanvasElement, d: LaunchCard, logo: HTMLImageElement | null, theme: Theme, fmt: Format) {
  const ctx = c.getContext("2d"); if (!ctx) return; const [bg, fg, ac] = THEMES[theme]; const [W, H] = FORMATS[fmt]; c.width = W; c.height = H; const pad = Math.round(W * 0.075), u = W / 1080;
  ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H); ctx.fillStyle = ac; ctx.globalAlpha = 0.12; ctx.beginPath(); ctx.arc(W * 0.95, H * 0.1, W * 0.35, 0, 7); ctx.fill(); ctx.globalAlpha = 1;
  let y = pad + 20 * u; const ls = Math.round(150 * u * (fmt === "landscape" ? 0.75 : 1));
  if (logo) { const r = Math.min(ls / logo.width, ls / logo.height); const w = logo.width * r, h = logo.height * r; ctx.save(); ctx.beginPath(); ctx.roundRect(pad, y, ls, ls, 28 * u); ctx.fillStyle = "#fff"; ctx.fill(); ctx.clip(); ctx.drawImage(logo, pad + (ls - w) / 2, y + (ls - h) / 2, w, h); ctx.restore(); y += ls + 50 * u; }
  else { ctx.fillStyle = ac; ctx.font = `800 ${28 * u}px ${F}`; ctx.fillText("NOW LIVE", pad, y + 28 * u); y += 80 * u; }
  ctx.fillStyle = fg; ctx.font = `800 ${(fmt === "landscape" ? 84 : 104) * u}px ${F}`; y = wrap(ctx, d.name || "Your startup", pad, y + 70 * u, W - pad * 2, (fmt === "landscape" ? 92 : 112) * u);
  ctx.globalAlpha = 0.85; ctx.font = `500 ${(fmt === "landscape" ? 38 : 48) * u}px ${F}`; y = wrap(ctx, d.tagline, pad, y + 10 * u, W - pad * 2, (fmt === "landscape" ? 52 : 64) * u); ctx.globalAlpha = 1;
  const stats = d.stats.filter(([v]) => v.trim()); if (stats.length) { const sy = H - pad - 150 * u, cw = (W - pad * 2) / stats.length; stats.forEach(([v, l], k) => { ctx.fillStyle = ac; ctx.font = `800 ${(fmt === "landscape" ? 54 : 66) * u}px ${F}`; ctx.fillText(v, pad + k * cw, sy + 40 * u); ctx.fillStyle = fg; ctx.globalAlpha = 0.75; ctx.font = `500 ${26 * u}px ${F}`; ctx.fillText(l, pad + k * cw, sy + 80 * u); ctx.globalAlpha = 1; }); }
  bunaMark(ctx, W, H, fg, ac, pad * 0.7);
}
export function LaunchCardTool() {
  const [d, setD] = useState<LaunchCard>({ name: "Sheger Pay", tagline: "Mobile payments for neighbourhood shops", stats: [["500+", "shops onboarded"], ["3", "cities"], ["", ""]] });
  const [theme, setTheme] = useState<Theme>("forest"); const [fmt, setFmt] = useState<Format>("landscape"); const [logo, setLogo] = useState<HTMLImageElement | null>(null);
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => { if (ref.current) drawLaunch(ref.current, d, logo, theme, fmt); });
  const onLogo = (f?: File) => { if (!f || !f.type.startsWith("image/") || f.size > 4e6) return; const img = new Image(); const url = URL.createObjectURL(f); img.onload = () => { setLogo(img); }; img.src = url; };
  const stat = (k: number, j: 0 | 1, v: string) => setD({ ...d, stats: d.stats.map((s, n) => n === k ? (j ? [s[0], v] : [v, s[1]]) as [string, string] : s) });
  return (
    <div className={panel}>
      <div className="space-y-4">
        <Txt label="Startup name" value={d.name} onChange={(name) => setD({ ...d, name })} max={40} /><Txt label="Tagline" value={d.tagline} onChange={(tagline) => setD({ ...d, tagline })} max={90} rows={2} />
        <div><label htmlFor="lc-logo" className="mb-1 block text-sm font-semibold">Logo (optional)</label><input id="lc-logo" type="file" accept="image/*" onChange={(e) => onLogo(e.target.files?.[0])} className="block w-full text-sm" /></div>
        <fieldset><legend className="mb-1 text-sm font-semibold">Highlights (optional, use real numbers)</legend><div className="space-y-2">{d.stats.map((s, k) => <div key={k} className="grid grid-cols-[7rem_1fr] gap-2"><input aria-label={`Highlight ${k + 1} value`} value={s[0]} maxLength={10} onChange={(e) => stat(k, 0, e.target.value)} placeholder="500+" className="h-10 rounded-md border border-line px-3" /><input aria-label={`Highlight ${k + 1} label`} value={s[1]} maxLength={22} onChange={(e) => stat(k, 1, e.target.value)} placeholder="customers" className="h-10 rounded-md border border-line px-3" /></div>)}</div></fieldset>
        <Picker legend="Theme" name="lc-theme" value={theme} options={(Object.keys(THEMES) as Theme[]).map((t) => [t, t])} onChange={setTheme} />
        <Picker legend="Format" name="lc-fmt" value={fmt} options={(Object.keys(FORMATS) as Format[]).map((f) => [f, FORMATS[f][2]])} onChange={setFmt} />
        <button type="button" onClick={() => ref.current && download(ref.current, "launch-card.png")} className={buttonStyles("primary", "md")}>Download PNG</button>
      </div>
      <canvas ref={ref} role="img" aria-label={`Launch card preview for ${d.name}`} className="mx-auto max-h-[34rem] w-auto max-w-full rounded-xl border border-line shadow-lg" />
    </div>
  );
}

type Quote = { quote: string; who: string; role: string };
function drawQuote(c: HTMLCanvasElement, q: Quote, theme: Theme, fmt: Format) {
  const ctx = c.getContext("2d"); if (!ctx) return; const [bg, fg, ac] = THEMES[theme]; const [W, H] = FORMATS[fmt]; c.width = W; c.height = H; const pad = Math.round(W * 0.09), u = W / 1080;
  ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H); ctx.fillStyle = ac; ctx.font = `900 ${260 * u}px Georgia, serif`; ctx.fillText("“", pad - 10 * u, pad + 210 * u);
  const size = (q.quote.length > 160 ? 40 : q.quote.length > 90 ? 50 : 62) * u * (fmt === "landscape" ? 0.9 : 1.1); ctx.fillStyle = fg; ctx.font = `700 ${size}px ${F}`;
  const y = wrap(ctx, q.quote, pad, pad + 290 * u * (fmt === "landscape" ? 0.7 : 1), W - pad * 2, size * 1.3);
  ctx.fillStyle = ac; ctx.fillRect(pad, y + 10 * u, 70 * u, 6 * u); ctx.fillStyle = fg; ctx.font = `800 ${38 * u}px ${F}`; ctx.fillText(q.who || "Name", pad, y + 80 * u); ctx.globalAlpha = 0.7; ctx.font = `500 ${30 * u}px ${F}`; ctx.fillText(q.role, pad, y + 124 * u); ctx.globalAlpha = 1;
  bunaMark(ctx, W, H, fg, ac, pad * 0.6);
}
export function QuoteCardTool() {
  const [q, setQ] = useState<Quote>({ quote: "Buna helped us reach our first hundred customers in a month.", who: "Selam T.", role: "Founder, Sheger Pay" });
  const [theme, setTheme] = useState<Theme>("night"); const [fmt, setFmt] = useState<Format>("landscape"); const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => { if (ref.current) drawQuote(ref.current, q, theme, fmt); });
  return (
    <div className={panel}>
      <div className="space-y-4">
        <Txt label="Quote" value={q.quote} onChange={(quote) => setQ({ ...q, quote })} max={260} rows={4} /><Txt label="Name" value={q.who} onChange={(who) => setQ({ ...q, who })} max={40} /><Txt label="Role and company" value={q.role} onChange={(role) => setQ({ ...q, role })} max={60} />
        <Picker legend="Theme" name="qc-theme" value={theme} options={(Object.keys(THEMES) as Theme[]).map((t) => [t, t])} onChange={setTheme} />
        <Picker legend="Format" name="qc-fmt" value={fmt} options={(Object.keys(FORMATS) as Format[]).map((f) => [f, FORMATS[f][2]])} onChange={setFmt} />
        <p className="text-xs text-muted">Only use real testimonials, with permission from the person quoted.</p>
        <button type="button" onClick={() => ref.current && download(ref.current, "quote-card.png")} className={buttonStyles("primary", "md")}>Download PNG</button>
      </div>
      <canvas ref={ref} role="img" aria-label={`Quote card preview: ${q.quote}`} className="mx-auto max-h-[34rem] w-auto max-w-full rounded-xl border border-line shadow-lg" />
    </div>
  );
}
