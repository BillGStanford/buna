import Link from "next/link";
import { Image as ImageIcon, PenLine, Presentation } from "lucide-react";

const TOOLS = [
  { href: "/tools/launch-card-maker", icon: ImageIcon, title: "Launch card maker", blurb: "A share-ready image for X and LinkedIn" },
  { href: "/tools/launch-post-writer", icon: PenLine, title: "Launch post writer", blurb: "Post copy for every platform" },
  { href: "/tools/x-carousel-maker", icon: Presentation, title: "X carousel maker", blurb: "Swipeable slides about your launch" },
];

/** Free tools surfaced where makers are about to launch, so they can promote it right away. */
export function PromoteLaunch({ title = "Promote your launch" }: { title?: string }) {
  return (
    <section aria-label={title} className="rounded-2xl border border-line bg-surface p-4">
      <h2 className="text-base font-bold">{title}</h2>
      <p className="mt-0.5 text-sm text-muted">Free tools to get votes in your 24 hours. Each one adds Buna to your post.</p>
      <ul className="mt-3 grid gap-2 sm:grid-cols-3">
        {TOOLS.map(({ href, icon: Icon, title: t, blurb }) => (
          <li key={href}><Link href={href} className="flex h-full items-start gap-2.5 rounded-xl border border-line p-3 no-underline transition hover:border-primary/40 hover:bg-pale">
            <Icon className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" /><span><span className="block text-sm font-semibold text-ink">{t}</span><span className="block text-xs text-muted">{blurb}</span></span>
          </Link></li>
        ))}
      </ul>
    </section>
  );
}
