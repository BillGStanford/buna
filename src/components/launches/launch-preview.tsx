"use client";
import * as React from "react";
import Link from "next/link";
import { createPortal } from "react-dom";
import { ExternalLink, MessageSquare, X } from "lucide-react";
import { VoteButton } from "./vote-button";
import { buttonStyles } from "@/components/ui/button";
import { StartupLogo } from "@/components/startups/startup-logo";

export type PreviewSummary = { id: string; slug: string; name: string; tagline: string; logo: string | null; votes: number; voted: boolean; canVote: boolean; signedIn: boolean; voteDisabledReason?: string };
type Data = { description: string | null; productUrl: string; media: { url: string; alt: string | null }[]; maker: { display_name: string; username: string } | null; comments: { id: string; author: string; body: string; createdAt: string }[]; commentCount: number };
const Ctx = React.createContext<((s: PreviewSummary) => void) | null>(null);

/** Wrap a list of launches: rows call `usePreview()` to open a slide-over so readers stay on the voting list. */
export function PreviewProvider({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = React.useState<PreviewSummary | null>(null);
  const [data, setData] = React.useState<Data | null>(null);
  const [error, setError] = React.useState(false);
  const closeRef = React.useRef<HTMLButtonElement>(null);
  const opener = React.useRef<Element | null>(null);

  const show = React.useCallback((s: PreviewSummary) => { opener.current = document.activeElement; setData(null); setError(false); setOpen(s); }, []);
  const close = React.useCallback(() => { setOpen(null); (opener.current as HTMLElement | null)?.focus?.(); }, []);

  React.useEffect(() => {
    if (!open) return;
    const ctl = new AbortController();
    fetch(`/api/launches/${open.slug}/preview`, { signal: ctl.signal }).then((r) => (r.ok ? r.json() : Promise.reject())).then(setData).catch((e) => { if (e?.name !== "AbortError") setError(true); });
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") close(); };
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow; document.body.style.overflow = "hidden";
    return () => { ctl.abort(); document.removeEventListener("keydown", onKey); document.body.style.overflow = prev; };
  }, [open, close]);

  return (
    <Ctx.Provider value={show}>
      {children}
      {open ? createPortal(
        <div className="fixed inset-0 z-[100]">
          <button type="button" aria-label="Close preview" tabIndex={-1} onClick={close} className="absolute inset-0 cursor-default bg-black/50" />
          <aside role="dialog" aria-modal="true" aria-label={`${open.name} preview`} className="absolute inset-y-0 right-0 flex w-full max-w-lg flex-col overflow-hidden border-l border-line bg-surface shadow-2xl">
            <div className="flex items-start gap-3 border-b border-line p-4">
              <StartupLogo name={open.name} src={open.logo} size={52} />
              <div className="min-w-0 flex-1"><h2 className="text-lg font-extrabold leading-tight">{open.name}</h2><p className="text-sm text-muted">{open.tagline}</p></div>
              <button ref={closeRef} type="button" onClick={close} aria-label="Close" className="rounded-full p-2 text-muted hover:bg-pale hover:text-ink"><X className="h-5 w-5" aria-hidden="true" /></button>
            </div>
            <div className="flex-1 space-y-5 overflow-y-auto p-4">
              {error ? <p className="rounded-lg border border-line bg-pale p-3 text-sm">We couldn’t load the preview. <Link href={`/launches/${open.slug}`} className="font-medium">Open the full page</Link>.</p> : null}
              {!data && !error ? <div className="space-y-3" aria-busy="true"><div className="aspect-video animate-pulse rounded-xl bg-pale" /><div className="h-4 w-2/3 animate-pulse rounded bg-pale" /><div className="h-4 w-full animate-pulse rounded bg-pale" /></div> : null}
              {data ? (
                <>
                  {data.media.length ? (
                    <ul className="-mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-1">
                      {data.media.map((m) => (
                        <li key={m.url} className="w-[85%] shrink-0 snap-center">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={m.url} alt={m.alt ?? `${open.name} screenshot`} loading="lazy" decoding="async" className="aspect-video w-full rounded-xl border border-line object-cover" />
                        </li>
                      ))}
                    </ul>
                  ) : null}
                  {data.maker ? <p className="text-sm text-muted">Maker’s note from <span className="font-semibold text-ink">{data.maker.display_name || `@${data.maker.username}`}</span></p> : null}
                  {data.description ? <p className="whitespace-pre-line text-[15px] leading-relaxed">{data.description}</p> : null}
                  <section aria-label="Comments">
                    <h3 className="flex items-center gap-1.5 text-sm font-bold"><MessageSquare className="h-4 w-4" aria-hidden="true" />{data.commentCount} {data.commentCount === 1 ? "comment" : "comments"}</h3>
                    {data.comments.length ? (
                      <ul className="mt-2 space-y-3">{data.comments.map((c) => <li key={c.id} className="rounded-xl border border-line bg-pale p-3 text-sm"><p className="font-semibold">{c.author}</p><p className="mt-0.5 whitespace-pre-line text-muted">{c.body}</p></li>)}</ul>
                    ) : <p className="mt-1 text-sm text-muted">No comments yet. Be the first to ask the maker something.</p>}
                  </section>
                </>
              ) : null}
            </div>
            <div className="flex items-center gap-3 border-t border-line bg-surface p-4">
              <VoteButton launchId={open.id} name={open.name} count={open.votes} voted={open.voted} signedIn={open.signedIn} loginHref={`/login?next=${encodeURIComponent(`/launches/${open.slug}`)}`} canVote={open.canVote} disabledReason={open.voteDisabledReason} />
              <Link href={`/launches/${open.slug}`} className={`${buttonStyles("primary", "md")} flex-1`}>Open full page &amp; comment</Link>
              {data?.productUrl ? <a href={data.productUrl} target="_blank" rel="noopener noreferrer" aria-label="Visit product website (opens in a new tab)" className={buttonStyles("secondary", "md")}><ExternalLink className="h-4 w-4" aria-hidden="true" /></a> : null}
            </div>
          </aside>
        </div>,
        document.body,
      ) : null}
    </Ctx.Provider>
  );
}

/** Invisible full-row button that opens the drawer; the launch name link sits above it for normal navigation. */
export function PreviewTrigger({ summary }: { summary: PreviewSummary }) {
  const open = React.useContext(Ctx);
  if (!open) return null;
  return <button type="button" onClick={() => open(summary)} aria-label={`Preview ${summary.name}`} className="absolute inset-0 rounded-2xl" />;
}
