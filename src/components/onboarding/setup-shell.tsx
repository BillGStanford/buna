import { Check } from "lucide-react";
import Link from "next/link";

export type ShellStep = { label: string; done: boolean; current: boolean; href?: string };

/** Split layout shared by onboarding and guided company setup. */
export function SetupShell({ kicker, headline, steps, children, aside }: { kicker: string; headline: string; steps: ShellStep[]; children: React.ReactNode; aside?: React.ReactNode }) {
  const done = steps.filter((s) => s.done).length;
  return (
    <div className="grid min-h-[calc(100vh-4.5rem)] lg:grid-cols-[22rem_minmax(0,1fr)]">
      <aside aria-label="Setup progress" className="bg-[#071F19] px-5 py-6 text-white sm:px-8 lg:py-10">
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-emerald-300">{kicker}</p>
        <p className="mt-2 text-2xl font-extrabold leading-tight tracking-tight">{headline}</p>
        <div className="mt-5 h-1.5 overflow-hidden rounded-full bg-white/15"><div className="h-full rounded-full bg-emerald-300 transition-all duration-500" style={{ width: `${steps.length ? (done / steps.length) * 100 : 0}%` }} /></div>
        <p className="mt-2 text-xs text-white/70">{done} of {steps.length} done · saved as you go</p>
        <ol className="mt-6 hidden space-y-1 lg:block">
          {steps.map((s, i) => {
            const body = <><span aria-hidden="true" className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold ${s.done ? "bg-emerald-300 text-[#071F19]" : s.current ? "bg-white text-[#071F19]" : "border border-white/30 text-white/70"}`}>{s.done ? <Check className="h-4 w-4" /> : i + 1}</span><span>{s.label}<span className="sr-only">{s.done ? " (done)" : ""}</span></span></>;
            const cls = `flex items-center gap-3 rounded-xl px-2 py-2 text-sm no-underline ${s.current ? "bg-white/10 font-bold text-white" : "text-white/80"}`;
            return <li key={s.label} aria-current={s.current ? "step" : undefined}>{s.href ? <Link href={s.href} className={`${cls} hover:bg-white/10`}>{body}</Link> : <span className={cls}>{body}</span>}</li>;
          })}
        </ol>
        {aside}
      </aside>
      <div className="bg-gradient-to-b from-primary-pale to-surface px-5 py-8 sm:px-10 lg:py-14">
        <div className="setup-enter mx-auto w-full max-w-2xl">{children}</div>
      </div>
    </div>
  );
}
