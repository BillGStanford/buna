"use client";

import * as React from "react";
import { Check, Copy, Download, ImageDown, Share2 } from "lucide-react";
import { Button, buttonStyles } from "@/components/ui/button";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Dialog } from "@/components/ui/dialog";
import { Tabs } from "@/components/ui/tabs";
import { useToast } from "@/components/ui/toast";
import { cn } from "@/lib/utils";
import {
  FORMAT_INFO, LANG_INFO, MARKETING_FORMATS, MARKETING_LANGS, MARKETING_THEMES, SHARE_FORMATS, THEME_INFO,
  marketingFilename, marketingImagePath, type MarketingKind, type MarketingLang, type MarketingTheme,
} from "@/lib/marketing/constants";
import { REFERRAL_CODE_RE, withReferral } from "@/lib/share";
import { buildCaption } from "@/lib/marketing/copy";
import { embedHtml, embedMarkdown, trackedPageUrl } from "@/lib/marketing/embed";

type ShareFormat = (typeof SHARE_FORMATS)[number];

type Props = {
  kind: MarketingKind;
  slug: string;
  name: string;
  tagline: string | null;
  /** Absolute site URL, used for captions and embed code (images are previewed with relative URLs). */
  site: string;
  /** Launches only: scheduled, not live yet. */
  upcoming?: boolean;
  /** The signed-in sharer's referral code. */
  referralCode?: string | null;
};

function Segmented<T extends string>({ label, value, onChange, options }: { label: string; value: T; onChange: (v: T) => void; options: { value: T; label: string; lang?: string; swatch?: string }[] }) {
  return (
    <div role="group" aria-label={label}>
      <p className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-muted">{label}</p>
      <div className="flex flex-wrap gap-2">
        {options.map((o) => {
          const active = o.value === value;
          return (
            <button key={o.value} type="button" aria-pressed={active} onClick={() => onChange(o.value)} lang={o.lang}
              className={cn("inline-flex h-9 items-center gap-2 rounded-md px-3 text-sm font-medium ring-1 ring-inset transition-colors",
                active ? "bg-primary text-white ring-primary" : "bg-canvas text-ink ring-line hover:bg-primary-pale")}>
              {o.swatch ? <span aria-hidden="true" className="h-3.5 w-3.5 rounded-full ring-1 ring-black/20" style={{ background: o.swatch }} /> : null}
              {o.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function CopyField({ label, value, rows = 4 }: { label: string; value: string; rows?: number }) {
  const { toast } = useToast();
  const [copied, setCopied] = React.useState(false);
  const id = React.useId();
  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      toast("Couldn’t copy automatically. Select the text and copy it manually.", "error");
    }
  }
  return (
    <div>
      <div className="mb-1 flex items-center justify-between gap-2">
        <label htmlFor={id} className="text-sm font-medium">{label}</label>
        <Button variant="secondary" size="sm" onClick={copy}>
          {copied ? <Check className="h-4 w-4" aria-hidden="true" /> : <Copy className="h-4 w-4" aria-hidden="true" />}
          {copied ? "Copied" : "Copy"}
        </Button>
      </div>
      <textarea id={id} readOnly rows={rows} value={value} onFocus={(e) => e.currentTarget.select()}
        className="w-full resize-none rounded-md border border-line bg-canvas p-2 font-mono text-xs leading-relaxed" />
    </div>
  );
}

function Preview({ src, alt, width, height }: { src: string; alt: string; width: number; height: number }) {
  const [state, setState] = React.useState<{ src: string; status: "ok" | "error" } | null>(null);
  const status = state?.src === src ? state.status : "loading";
  return (
    <div className="flex items-center justify-center rounded-lg border border-line bg-surface p-3">
      <div className="relative w-full" style={{ aspectRatio: `${width} / ${height}`, maxHeight: "52vh", maxWidth: `min(100%, calc(52vh * ${width} / ${height}))` }}>
        {status === "loading" ? <div className="absolute inset-0 animate-pulse rounded-md bg-line/60" aria-hidden="true" /> : null}
        {status === "error" ? <p role="alert" className="absolute inset-0 flex items-center justify-center p-4 text-center text-sm text-muted">Couldn’t generate the preview. Please try again in a moment.</p> : null}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={src} alt={alt} width={width} height={height} decoding="async"
          onLoad={() => setState({ src, status: "ok" })} onError={() => setState({ src, status: "error" })}
          className={cn("h-full w-full rounded-md object-contain", status === "ok" ? "opacity-100" : "opacity-0")} />
      </div>
    </div>
  );
}

export function MarketingKit({ kind, slug, name, tagline, site, upcoming = false, referralCode }: Props) {
  const { toast } = useToast();
  const [open, setOpen] = React.useState(false);
  const [format, setFormat] = React.useState<ShareFormat>("square");
  const [theme, setTheme] = React.useState<MarketingTheme>("green");
  const [lang, setLang] = React.useState<MarketingLang>("en");
  const [canShareFiles, setCanShareFiles] = React.useState(false);
  const [sharing, setSharing] = React.useState(false);

  React.useEffect(() => {
    try {
      const probe = new File([new Blob(["x"], { type: "image/png" })], "x.png", { type: "image/png" });
      setCanShareFiles(typeof navigator.share === "function" && typeof navigator.canShare === "function" && navigator.canShare({ files: [probe] }));
    } catch {
      setCanShareFiles(false);
    }
  }, []);

  const ref = referralCode && REFERRAL_CODE_RE.test(referralCode) ? referralCode : undefined;
  const opts = { format, lang, theme, ref } as const;
  const previewSrc = marketingImagePath(kind, slug, opts);
  const landscapePreviewSrc = marketingImagePath(kind, slug, { format: "card", lang, theme, ref });
  const downloadHref = marketingImagePath(kind, slug, { ...opts, download: true });
  const filename = marketingFilename(kind, slug, opts);
  const caption = buildCaption({ lang, kind, name, tagline, upcoming, url: withReferral(trackedPageUrl(site, kind, slug, "buna_share", "caption"), ref) });
  const embedInput = { site, kind, slug, name, lang, theme, upcoming } as const;
  const dims = MARKETING_FORMATS[format];
  const badge = MARKETING_FORMATS.badge;

  async function shareImage() {
    setSharing(true);
    try {
      const res = await fetch(previewSrc);
      if (!res.ok) throw new Error("render failed");
      const file = new File([await res.blob()], filename, { type: "image/png" });
      await navigator.share({ files: [file], text: caption });
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") return; // person closed the share sheet
      toast("Couldn’t open sharing. Use Download instead.", "error");
    } finally {
      setSharing(false);
    }
  }

  const themeOptions = MARKETING_THEMES.map((v) => ({ value: v, label: THEME_INFO[v].label, swatch: THEME_INFO[v].swatch }));
  const langOptions = MARKETING_LANGS.map((v) => ({ value: v, label: LANG_INFO[v].label, lang: LANG_INFO[v].htmlLang }));
  const label = kind === "startups" ? "startup" : "launch";

  const shareTab = (
    <div className="grid gap-5 md:grid-cols-[minmax(0,1fr)_17rem]">
      <Preview src={previewSrc} width={dims.width} height={dims.height} alt={`Preview of the ${FORMAT_INFO[format].label.toLowerCase()} marketing image for ${name}`} />
      <div className="space-y-4">
        <Segmented label="Size" value={format} onChange={setFormat} options={SHARE_FORMATS.map((v) => ({ value: v, label: FORMAT_INFO[v].label }))} />
        <p className="-mt-2 text-xs text-muted">{FORMAT_INFO[format].hint}</p>
        <Segmented label="Style" value={theme} onChange={setTheme} options={themeOptions} />
        <Segmented label="Language" value={lang} onChange={setLang} options={langOptions} />
        <div className="flex flex-wrap gap-2 pt-1">
          <a href={downloadHref} download={filename} className={buttonStyles("primary", "md")}>
            <Download className="h-4 w-4" aria-hidden="true" />Download PNG
          </a>
          {canShareFiles ? (
            <Button variant="secondary" onClick={shareImage} loading={sharing}><Share2 className="h-4 w-4" aria-hidden="true" />Share</Button>
          ) : null}
        </div>
      </div>
      {ref ? <p className="text-sm font-medium text-primary-deep md:col-span-2">Your referral code is on this image and in the caption. You earn 100 points for each person who joins with it.</p> : null}
      <div className="md:col-span-2">
        <CopyField label="Ready-to-post caption" value={caption} rows={5} />
      </div>
    </div>
  );

  const badgeTab = (
    <div className="space-y-5">
      <p className="text-sm text-muted">
        Put this badge on your website, README or email signature. It always shows the latest details and links visitors straight to your {label} on Buna.
      </p>
      <div className="grid gap-5 md:grid-cols-[minmax(0,1fr)_17rem]">
        <div className="flex min-h-[8rem] items-center justify-center rounded-lg border border-line bg-surface p-4">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={marketingImagePath(kind, slug, { format: "badge", lang, theme })} alt={`Buna badge for ${name}`} width={badge.width / 2} height={badge.height / 2} decoding="async" />
        </div>
        <div className="space-y-4">
          <Segmented label="Style" value={theme} onChange={setTheme} options={themeOptions} />
          <Segmented label="Language" value={lang} onChange={setLang} options={langOptions} />
        </div>
      </div>
      <CopyField label="HTML" value={embedHtml(embedInput)} rows={5} />
      <CopyField label="Markdown" value={embedMarkdown(embedInput)} rows={2} />
    </div>
  );

  return (
    <>
      <Card>
        <CardHeader><h2 className="font-semibold">Marketing image</h2></CardHeader>
        <CardBody className="space-y-3">
          <p className="text-sm text-muted">Share this landscape image to promote {name} on social media.</p>
          <div className="w-full max-w-[560px]">
            <Preview
              src={landscapePreviewSrc}
              width={MARKETING_FORMATS.card.width}
              height={MARKETING_FORMATS.card.height}
              alt={`Landscape preview of the marketing image for ${name}`}
            />
          </div>
          <Button variant="secondary" size="sm" onClick={() => setOpen(true)}>
            <ImageDown className="h-4 w-4" aria-hidden="true" />Download Marketing Image
          </Button>
        </CardBody>
      </Card>
      <Dialog open={open} onClose={() => setOpen(false)} wide title="Share this on social media"
        description={`Pick a size and language. Every image carries your ${label}’s details and links back to Buna.`}>
        {open ? (
          <Tabs label="Marketing tools" items={[
            { id: "share", label: "Share image", content: shareTab },
            { id: "badge", label: "Website badge", content: badgeTab },
          ]} />
        ) : null}
      </Dialog>
    </>
  );
}
