"use client";
import { useState } from "react";
import { Check, Copy } from "lucide-react";

/** Copy-paste snippets for the "Featured on Buna" badge. */
export function EmbedBadge({ origin, slug, name }: { origin: string; slug: string; name: string }) {
  const [tab, setTab] = useState<"html" | "md">("html");
  const [copied, setCopied] = useState(false);
  const page = `${origin}/launches/${slug}`;
  const img = `${origin}/launches/${slug}/badge.svg`;
  const safeName = name.replace(/["<>\[\]]/g, "");
  const code = tab === "html"
    ? `<a href="${page}" target="_blank" rel="noopener"><img src="${img}" alt="${safeName} on Buna" width="250" height="54" /></a>`
    : `[![${safeName} on Buna](${img})](${page})`;
  async function copy() {
    try { await navigator.clipboard.writeText(code); setCopied(true); setTimeout(() => setCopied(false), 1800); } catch { /* clipboard blocked: the text is selectable */ }
  }
  return (
    <div className="space-y-3">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={`/launches/${slug}/badge.svg`} alt="Featured on Buna badge preview" width={250} height={54} className="rounded-xl" />
      <div role="tablist" aria-label="Badge format" className="flex gap-1 text-xs font-semibold">
        {([["html", "HTML"], ["md", "Markdown"]] as const).map(([k, l]) => (
          <button key={k} role="tab" type="button" aria-selected={tab === k} onClick={() => setTab(k)} className={`rounded-full px-3 py-1 ${tab === k ? "bg-primary-mint text-primary-deep" : "text-muted hover:bg-pale"}`}>{l}</button>
        ))}
      </div>
      <pre className="overflow-x-auto whitespace-pre-wrap break-all rounded-lg border border-line bg-pale p-3 text-xs">{code}</pre>
      <button type="button" onClick={copy} className="inline-flex items-center gap-1.5 rounded-full border border-line px-3 py-1.5 text-xs font-semibold hover:bg-pale">
        {copied ? <Check className="h-3.5 w-3.5" aria-hidden="true" /> : <Copy className="h-3.5 w-3.5" aria-hidden="true" />}{copied ? "Copied" : "Copy code"}
      </button>
      <p className="text-xs text-muted" aria-live="polite">Paste it on your landing page. It updates itself with your final result.</p>
    </div>
  );
}
