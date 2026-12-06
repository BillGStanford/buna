"use client";
import { Star } from "lucide-react";
import { useState } from "react";
import { generateNames, type NameStyle } from "@/lib/tools/calc";
import { buttonStyles } from "@/components/ui/button";
import { panel, Txt } from "./ui";

const STYLES: [NameStyle, string][] = [["modern", "Modern"], ["compound", "Compound"], ["short", "Short & punchy"], ["african", "African-inspired"]];
export function NameGeneratorTool() {
  const [kw, setKw] = useState(""); const [style, setStyle] = useState<NameStyle>("modern"); const [names, setNames] = useState<string[]>([]); const [fav, setFav] = useState<string[]>([]); const [copied, setCopied] = useState("");
  const go = () => setNames(generateNames(kw, style, Math.random));
  const copy = async (n: string) => { try { await navigator.clipboard.writeText(n); setCopied(n); setTimeout(() => setCopied(""), 1500); } catch {} };
  return (
    <div className={panel}>
      <div className="space-y-4">
        <Txt label="Keyword (optional)" value={kw} onChange={setKw} max={20} />
        <fieldset><legend className="mb-1 text-sm font-semibold">Style</legend><div className="flex flex-wrap gap-2">{STYLES.map(([v, l]) => <label key={v} className="cursor-pointer rounded-full border-2 border-line px-4 py-2 text-sm font-semibold has-[:checked]:border-primary has-[:checked]:bg-primary-mint"><input type="radio" name="style" checked={style === v} onChange={() => setStyle(v)} className="sr-only" />{l}</label>)}</div></fieldset>
        <button type="button" onClick={go} className={buttonStyles("primary", "lg")}>{names.length ? "Generate more" : "Generate names"}</button>
        {fav.length ? <div><p className="text-sm font-semibold">Favourites</p><ul className="mt-1 flex flex-wrap gap-2">{fav.map((n) => <li key={n} className="rounded-full bg-primary-mint px-3 py-1 text-sm font-bold">{n}</li>)}</ul></div> : null}
      </div>
      <div aria-live="polite">{names.length ? <ul className="grid gap-2 sm:grid-cols-2">{names.map((n) => <li key={n} className="flex items-center justify-between rounded-xl border border-line px-3 py-2.5"><button type="button" onClick={() => copy(n)} className="text-left font-bold" title="Copy">{copied === n ? "Copied ✓" : n}</button><button type="button" aria-pressed={fav.includes(n)} aria-label={`Favourite ${n}`} onClick={() => setFav((f) => f.includes(n) ? f.filter((x) => x !== n) : [...f, n])}><Star className={`h-4 w-4 ${fav.includes(n) ? "fill-amber-400 text-amber-500" : "text-muted"}`} /></button></li>)}</ul> : <p className="rounded-xl border border-dashed border-line p-8 text-center text-sm text-muted">Your name ideas will appear here.</p>}</div>
    </div>
  );
}
