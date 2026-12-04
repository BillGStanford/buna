"use client";

import * as React from "react";
import { Check, Copy, Share2 } from "lucide-react";
import { Button, buttonStyles } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { shareTargets, withReferral } from "@/lib/share";

export function ShareMenu({ url, text, referralCode, label = "Share", variant = "secondary" }: {
  url: string; text: string; referralCode?: string | null; label?: string; variant?: "secondary" | "ghost";
}) {
  const [open, setOpen] = React.useState(false);
  const [copied, setCopied] = React.useState(false);
  const link = withReferral(url, referralCode);

  async function copy() {
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
    } catch {
      setCopied(false); // the link stays visible to copy by hand
    }
  }

  return (
    <>
      <Button variant={variant} size="md" onClick={() => { setOpen(true); void copy(); }}>
        <Share2 className="h-4 w-4" aria-hidden="true" />
        {label}
      </Button>
      <Dialog open={open} onClose={() => { setOpen(false); setCopied(false); }} title="Where to share"
        description={referralCode ? "Your referral code is in this link. You earn 100 points for each person who joins through it." : "Share this link anywhere."}>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {shareTargets(link, text).map((t) => (
            <a key={t.name} href={t.href} target="_blank" rel="noopener noreferrer" className={buttonStyles("secondary", "md")}>{t.name}</a>
          ))}
        </div>
        <p className="mt-4 break-all rounded-md border border-line bg-canvas p-2 font-mono text-xs">{link}</p>
        <Button className="mt-3 w-full" onClick={copy}>
          {copied ? <Check className="h-4 w-4" aria-hidden="true" /> : <Copy className="h-4 w-4" aria-hidden="true" />}
          {copied ? "Link copied" : "Copy link"}
        </Button>
      </Dialog>
    </>
  );
}
