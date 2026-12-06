"use client";
import { useEffect, useRef, useState } from "react";
import { buttonStyles } from "@/components/ui/button";
import { money, seeded } from "@/lib/tools/calc";
import { CurrencySelect, Num, panel, Txt } from "./ui";

function wrap(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, maxW: number, lh: number) {
  let line = "", yy = y;
  for (const para of text.split("\n")) {
    for (const word of para.split(" ")) { const t = line ? `${line} ${word}` : word; if (ctx.measureText(t).width > maxW && line) { ctx.fillText(line, x, yy); line = word; yy += lh; } else line = t; }
    ctx.fillText(line, x, yy); line = ""; yy += lh;
  }
  return yy;
}
const download = (canvas: HTMLCanvasElement, name: string) => { const a = document.createElement("a"); a.href = canvas.toDataURL("image/png"); a.download = name; a.click(); };

const THEMES = { forest: ["#0b3d2e", "#ffffff", "#6ee7b7"], sand: ["#fff7e6", "#1b1b18", "#b45309"], night: ["#0f172a", "#f8fafc", "#38bdf8"], clean: ["#ffffff", "#111827", "#067a57"] } as const;
type Slide = { title: string; body: string };
function drawSlide(c: HTMLCanvasElement, s: Slide, i: number, n: number, theme: keyof typeof THEMES, name: string, handle: string) {
  const ctx = c.getContext("2d"); if (!ctx) return; const [bg, fg, ac] = THEMES[theme]; const W = 1080, H = 1350, P = 90;
  c.width = W; c.height = H; ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H); ctx.fillStyle = ac; ctx.fillRect(P, P, 90, 10);
  ctx.textBaseline = "alphabetic"; ctx.fillStyle = fg; ctx.font = "800 84px Inter, Arial, sans-serif"; const end = wrap(ctx, s.title, P, 260, W - P * 2, 100);
  ctx.globalAlpha = 0.85; ctx.font = "500 46px Inter, Arial, sans-serif"; wrap(ctx, s.body, P, end + 30, W - P * 2, 66); ctx.globalAlpha = 1;
  ctx.fillStyle = ac; ctx.font = "700 36px Inter, Arial, sans-serif"; ctx.fillText(name, P, H - 110); ctx.globalAlpha = 0.7; ctx.fillStyle = fg; ctx.font = "500 32px Inter, Arial, sans-serif"; ctx.fillText(handle, P, H - 62);
  ctx.textAlign = "right"; ctx.fillText(i < n - 1 ? `${i + 1}/${n}  →` : `${i + 1}/${n}`, W - P, H - 62); ctx.textAlign = "left"; ctx.globalAlpha = 1;
}

export function CarouselTool() {
  const [slides, setSlides] = useState<Slide[]>([{ title: "5 lessons from building in Africa", body: "A short thread. Swipe →" }, { title: "1. Start with a real problem", body: "Talk to ten customers before writing a line of code." }, { title: "Follow for more", body: "Build in public. Share what you learn." }]);
  const [theme, setTheme] = useState<keyof typeof THEMES>("forest"); const [name, setName] = useState("Your Name"); const [handle, setHandle] = useState("@yourhandle"); const [idx, setIdx] = useState(0);
  const ref = useRef<HTMLCanvasElement>(null);
  const cur = slides[Math.min(idx, slides.length - 1)]!;
  useEffect(() => { if (ref.current) drawSlide(ref.current, cur, idx, slides.length, theme, name, handle); });
  const set = (p: Partial<Slide>) => setSlides((all) => all.map((s, i) => i === idx ? { ...s, ...p } : s));
  const all = () => slides.forEach((s, i) => setTimeout(() => { const c = document.createElement("canvas"); drawSlide(c, s, i, slides.length, theme, name, handle); download(c, `carousel-${i + 1}.png`); }, i * 350));
  return (
    <div className={panel}>
      <div className="space-y-4">
        <div className="flex flex-wrap gap-2" role="tablist" aria-label="Slides">{slides.map((_, i) => <button key={i} role="tab" aria-selected={i === idx} type="button" onClick={() => setIdx(i)} className={`h-9 w-9 rounded-md border text-sm font-bold ${i === idx ? "border-primary bg-primary text-white" : "border-line"}`}>{i + 1}</button>)}{slides.length < 10 ? <button type="button" onClick={() => { setSlides([...slides, { title: "New slide", body: "" }]); setIdx(slides.length); }} className="h-9 rounded-md border border-dashed border-line px-3 text-sm font-semibold">+ Add</button> : null}{slides.length > 1 ? <button type="button" onClick={() => { setSlides(slides.filter((_, i) => i !== idx)); setIdx(Math.max(0, idx - 1)); }} className="h-9 rounded-md px-3 text-sm font-semibold text-danger">Delete</button> : null}</div>
        <Txt label="Slide title" value={cur.title} onChange={(title) => set({ title })} max={90} />
        <Txt label="Slide text" value={cur.body} onChange={(body) => set({ body })} max={280} rows={4} />
        <div className="grid grid-cols-2 gap-3"><Txt label="Your name" value={name} onChange={setName} max={30} /><Txt label="Handle" value={handle} onChange={setHandle} max={30} /></div>
        <fieldset><legend className="mb-1 text-sm font-semibold">Theme</legend><div className="flex flex-wrap gap-2">{(Object.keys(THEMES) as (keyof typeof THEMES)[]).map((t) => <label key={t} className="flex cursor-pointer items-center gap-2 rounded-full border-2 border-line px-3 py-1.5 text-sm font-semibold capitalize has-[:checked]:border-primary"><input type="radio" name="theme" checked={theme === t} onChange={() => setTheme(t)} className="sr-only" /><span className="h-4 w-4 rounded-full border border-line" style={{ background: THEMES[t][0] }} />{t}</label>)}</div></fieldset>
        <div className="flex flex-wrap gap-2"><button type="button" onClick={all} className={buttonStyles("primary", "md")}>Download all slides</button><button type="button" onClick={() => ref.current && download(ref.current, `carousel-${idx + 1}.png`)} className={buttonStyles("secondary", "md")}>This slide</button></div>
      </div>
      <canvas ref={ref} role="img" aria-label={`Preview of slide ${idx + 1}: ${cur.title}`} className="mx-auto w-full max-w-sm rounded-xl border border-line shadow-lg" />
    </div>
  );
}

function drawDash(c: HTMLCanvasElement, o: { brand: string; currency: string; period: string; start: number; growth: number; seed: number }) {
  const ctx = c.getContext("2d"); if (!ctx) return; const W = 1600, H = 1000; c.width = W; c.height = H; const rnd = seeded(o.seed); const F = "Inter, Arial, sans-serif";
  ctx.fillStyle = "#f4f6f5"; ctx.fillRect(0, 0, W, H); ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, W, 84); ctx.fillStyle = "#0b3d2e"; ctx.font = `800 34px ${F}`; ctx.fillText(o.brand || "Your brand", 48, 54); ctx.fillStyle = "#6b7280"; ctx.font = `500 24px ${F}`; ctx.textAlign = "right"; ctx.fillText(`Analytics · ${o.period}`, W - 48, 52); ctx.textAlign = "left";
  const days = 30, rev: number[] = []; for (let i = 0; i < days; i++) rev.push(o.start * Math.pow(1 + o.growth / 100, i / days * 3) * (0.8 + rnd() * 0.4));
  const total = rev.reduce((a, b) => a + b, 0), orders = Math.round(total / (20 + rnd() * 30)), visits = Math.round(orders / (0.015 + rnd() * 0.02));
  const cards: [string, string, string][] = [["Total sales", money(total, o.currency), `+${(o.growth * 0.8).toFixed(1)}%`], ["Orders", orders.toLocaleString("en-US"), `+${(o.growth * 0.6).toFixed(1)}%`], ["Visitors", visits.toLocaleString("en-US"), `+${(o.growth * 0.9).toFixed(1)}%`], ["Conversion rate", `${((orders / visits) * 100).toFixed(2)}%`, "+0.3%"]];
  cards.forEach(([l, v, d], i) => { const x = 48 + i * 385; ctx.fillStyle = "#fff"; ctx.fillRect(x, 120, 355, 170); ctx.fillStyle = "#6b7280"; ctx.font = `600 22px ${F}`; ctx.fillText(l, x + 24, 165); ctx.fillStyle = "#111827"; ctx.font = `800 46px ${F}`; ctx.fillText(v, x + 24, 230); ctx.fillStyle = "#067a57"; ctx.font = `700 22px ${F}`; ctx.fillText(d, x + 24, 266); });
  ctx.fillStyle = "#fff"; ctx.fillRect(48, 320, 1010, 620); ctx.fillStyle = "#111827"; ctx.font = `700 26px ${F}`; ctx.fillText("Sales over time", 76, 370);
  const max = Math.max(...rev) * 1.1, gx = 90, gy = 410, gw = 940, gh = 480; ctx.strokeStyle = "#e5e7eb"; ctx.lineWidth = 1;
  for (let i = 0; i <= 4; i++) { const y = gy + (gh / 4) * i; ctx.beginPath(); ctx.moveTo(gx, y); ctx.lineTo(gx + gw, y); ctx.stroke(); }
  const pts = rev.map((v, i) => [gx + (gw / (days - 1)) * i, gy + gh - (v / max) * gh] as const);
  ctx.beginPath(); pts.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.lineTo(gx + gw, gy + gh); ctx.lineTo(gx, gy + gh); ctx.closePath(); ctx.fillStyle = "rgba(6,122,87,.12)"; ctx.fill();
  ctx.beginPath(); pts.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.strokeStyle = "#067a57"; ctx.lineWidth = 4; ctx.stroke();
  ctx.fillStyle = "#fff"; ctx.fillRect(1090, 320, 462, 620); ctx.fillStyle = "#111827"; ctx.font = `700 26px ${F}`; ctx.fillText("Top products", 1118, 370);
  ["Product A", "Product B", "Product C", "Product D", "Product E"].forEach((p, i) => { const w = 360 * (1 - i * 0.17) * (0.9 + rnd() * 0.2), y = 410 + i * 100; ctx.fillStyle = "#374151"; ctx.font = `500 22px ${F}`; ctx.fillText(p, 1118, y + 24); ctx.fillStyle = "#d1fae5"; ctx.fillRect(1118, y + 38, 380, 18); ctx.fillStyle = "#067a57"; ctx.fillRect(1118, y + 38, w, 18); });
  ctx.save(); ctx.translate(W / 2, H / 2); ctx.rotate(-0.35); ctx.fillStyle = "rgba(17,24,39,.10)"; ctx.font = `900 150px ${F}`; ctx.textAlign = "center"; ctx.fillText("SAMPLE DATA", 0, 40); ctx.restore();
  ctx.fillStyle = "#111827"; ctx.fillRect(W - 330, H - 56, 330, 56); ctx.fillStyle = "#fff"; ctx.font = `700 22px ${F}`; ctx.textAlign = "center"; ctx.fillText("Sample data · not real results", W - 165, H - 20); ctx.textAlign = "left";
}
export function DashboardTool() {
  const [o, setO] = useState({ brand: "Sheger Goods", currency: "USD", period: "Last 30 days", start: 1200, growth: 40, seed: 7 });
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => { if (ref.current) drawDash(ref.current, o); });
  return (
    <div className="space-y-4">
      <div className="grid gap-4 rounded-2xl border border-line bg-surface p-5 shadow-sm sm:grid-cols-2 lg:grid-cols-3">
        <Txt label="Brand name" value={o.brand} onChange={(brand) => setO({ ...o, brand })} max={30} /><Txt label="Period label" value={o.period} onChange={(period) => setO({ ...o, period })} max={24} /><CurrencySelect value={o.currency} onChange={(currency) => setO({ ...o, currency })} />
        <Num label="Typical daily sales (sample)" value={o.start} onChange={(start) => setO({ ...o, start })} /><Num label="Growth shape" value={o.growth} onChange={(growth) => setO({ ...o, growth })} suffix="%" /><Num label="Pattern seed" value={o.seed} onChange={(seed) => setO({ ...o, seed: Math.floor(seed) })} step={1} />
        <div className="flex gap-2 sm:col-span-2 lg:col-span-3"><button type="button" onClick={() => setO({ ...o, seed: Math.floor(Math.random() * 9999) })} className={buttonStyles("secondary", "md")}>New pattern</button><button type="button" onClick={() => ref.current && download(ref.current, "dashboard-mockup.png")} className={buttonStyles("primary", "md")}>Download PNG</button></div>
      </div>
      <canvas ref={ref} role="img" aria-label="Sample analytics dashboard mockup" className="w-full rounded-xl border border-line shadow-lg" />
    </div>
  );
}
