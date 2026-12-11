"use client";

import * as React from "react";
import Link from "next/link";
import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { Triangle } from "lucide-react";

function UpIcon({ compact, className }: { compact: boolean; className?: string }) {
  return compact ? <Triangle className={cn("h-3.5 w-3.5 fill-current", className)} aria-hidden="true" /> : <Triangle className={cn("h-4 w-4 fill-current", className)} aria-hidden="true" />;
}
import { voteAction } from "@/app/launches/actions";
import { useToast } from "@/components/ui/toast";
import { cn } from "@/lib/utils";
import { idleState } from "@/lib/types";

const box = "flex h-[4.25rem] w-16 shrink-0 flex-col items-center justify-center gap-1 rounded-2xl border text-[15px] font-bold tabular-nums transition-colors";

/** Votes are final: once cast the button stays "voted". Counts come from the server after the vote is stored. */
export function VoteButton({ launchId, name, count, voted, signedIn, loginHref, disabledReason, canVote = true, wide = false, compact = false, hero = false }: {
  launchId: string; name: string; count: number; voted: boolean; signedIn: boolean; loginHref: string; disabledReason?: string; canVote?: boolean; wide?: boolean;
  /** Big "▲ Upvote | 245" pill used in profile heroes. */
  hero?: boolean;
  /** Inline "▲ 245" chip used on grid cards. */
  compact?: boolean;
}) {
  const [state, action] = useActionState(voteAction, idleState);
  const { toast } = useToast();
  const lastMessage = React.useRef<string | undefined>(undefined);

  React.useEffect(() => {
    if (state.status !== "idle" && state.message && state.message !== lastMessage.current) {
      lastMessage.current = state.message;
      toast(state.message, state.status === "error" ? "error" : "success");
    }
  }, [state, toast]);

  const isVoted = voted || state.status === "success";
  if (hero) return <HeroVote {...{ launchId, name, count, voted: isVoted, signedIn, loginHref, disabledReason, canVote, action }} />;
  const shape = wide ? "h-12 w-full flex-row gap-2 rounded-full text-base" : compact ? "h-10 w-auto flex-row gap-1.5 rounded-full border-transparent px-3 text-base font-extrabold" : "";

  if (signedIn && !canVote && !disabledReason) return null;

  if (disabledReason) {
    return (
      <div title={disabledReason} className={cn(box, shape, "border-line bg-primary-pale text-muted")}>
        <UpIcon compact={compact} /><span>{count}{wide ? " votes" : ""}</span><span className="sr-only">{disabledReason}</span>
      </div>
    );
  }
  if (!signedIn) {
    return (
      <Link href={loginHref} aria-label={`Sign in to vote for ${name}. ${count} votes`}
        className={cn(box, shape, wide ? "border-primary bg-primary text-white no-underline hover:bg-primary-deep" : compact ? "bg-transparent text-ink no-underline hover:bg-primary-mint" : "border-line bg-surface text-ink no-underline hover:border-primary hover:bg-primary-mint")}>
        <UpIcon compact={compact} className={wide ? "text-white" : "text-primary"} /><span>{wide ? `Upvote · ${count}` : count}</span>
      </Link>
    );
  }
  return (
    <form action={action}>
      <input type="hidden" name="launchId" value={launchId} />
      <VoteSubmit name={name} count={count} voted={isVoted} shape={shape} compact={compact} />
    </form>
  );
}

function VoteSubmit({ name, count, voted, shape, compact }: { name: string; count: number; voted: boolean; shape: string; compact: boolean }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={voted || pending} aria-pressed={voted}
      aria-label={voted ? `You voted for ${name}. ${count} votes` : `Vote for ${name}. ${count} votes`}
      className={cn(box, shape, voted ? "border-primary bg-primary text-white" : compact ? "bg-transparent text-ink hover:bg-primary-mint" : "border-line bg-surface text-ink hover:border-primary hover:bg-primary-mint", pending && "opacity-60")}>
      <UpIcon compact={compact} className={voted ? "text-white" : "text-primary"} />
      <span>{shape && !compact ? `${voted ? "Upvoted" : "Upvote"} · ${count}` : count}</span>
    </button>
  );
}

const heroBox = "inline-flex h-12 shrink-0 items-stretch overflow-hidden rounded-full text-base font-bold tabular-nums shadow-[0_10px_24px_-12px_rgb(8_127_91/0.7)] transition-colors";
function HeroInner({ label, count }: { label: string; count: number }) {
  return (<>
    <span className="flex items-center gap-2 pl-5 pr-4"><Triangle className="h-4 w-4 fill-current" aria-hidden="true" />{label}</span>
    <span className="flex items-center border-l border-white/20 bg-black/10 px-4 font-extrabold">{count.toLocaleString()}</span>
  </>);
}
function HeroVote({ launchId, name, count, voted, signedIn, loginHref, disabledReason, canVote, action }: {
  launchId: string; name: string; count: number; voted: boolean; signedIn: boolean; loginHref: string; disabledReason?: string; canVote: boolean; action: (payload: FormData) => void;
}) {
  if (disabledReason || (signedIn && !canVote)) {
    return <div title={disabledReason ?? "You can’t vote for your own launch"} className={cn(heroBox, "bg-primary/85 text-white")}><HeroInner label="Upvotes" count={count} /></div>;
  }
  if (!signedIn) {
    return <Link href={loginHref} aria-label={`Sign in to upvote ${name}. ${count} votes`} className={cn(heroBox, "bg-primary text-white no-underline hover:bg-primary-deep")}><HeroInner label="Upvote" count={count} /></Link>;
  }
  return (
    <form action={action}>
      <input type="hidden" name="launchId" value={launchId} />
      <HeroSubmit name={name} count={count} voted={voted} />
    </form>
  );
}
function HeroSubmit({ name, count, voted }: { name: string; count: number; voted: boolean }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={voted || pending} aria-pressed={voted} aria-label={voted ? `You upvoted ${name}. ${count} votes` : `Upvote ${name}. ${count} votes`}
      className={cn(heroBox, voted ? "bg-primary-deep text-white" : "bg-primary text-white hover:bg-primary-deep", pending && "opacity-70")}>
      <HeroInner label={voted ? "Upvoted" : "Upvote"} count={count} />
    </button>
  );
}
