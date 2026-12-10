import Link from "next/link";
import { ArrowRight, Rocket, TrendingUp, Trophy, Users } from "lucide-react";
import { SceneArt } from "@/components/illustrations/scene-art";
import { SkyLayer } from "@/components/illustrations/animated";

const FEATURES = [
  { icon: Rocket, title: "Discover Startups", text: "Explore the latest African innovations and ideas." },
  { icon: Users, title: "Connect", text: "Network with founders, investors and creators." },
  { icon: TrendingUp, title: "Grow Together", text: "Be part of a thriving community building Africa’s future." },
];

/**
 * Auth screens from the signup mockup: mint wash, "Join Buna" story with the Africa skyline on the left,
 * a floating white card on the right. `aside` swaps the top-right link (Sign in ↔ Create account).
 */
export function AuthShell({ children, aside }: { children: React.ReactNode; aside?: { prompt: string; label: string; href: string } }) {
  return (
    <div className="auth-wash relative isolate min-h-[calc(100dvh-4.75rem)] overflow-hidden">
      <SkyLayer className="-z-10" />
      <div className="container-wide grid gap-8 py-8 lg:min-h-[calc(100dvh-4.75rem)] lg:grid-cols-[minmax(0,1fr)_minmax(0,34rem)] lg:gap-12 lg:py-8 xl:grid-cols-[minmax(0,1fr)_36rem]">
        <section aria-label="Why join Buna" className="relative hidden flex-col lg:flex">
          <div className="relative z-10 max-w-2xl pt-4">
            <h2 className="text-[clamp(2.6rem,3.9vw,3.9rem)] font-extrabold leading-[1.02] tracking-tight text-ink">
              <span className="block">Join Buna</span>
              <span className="block text-primary">Build. Discover. Grow.</span>
            </h2>
            <p className="mt-4 max-w-lg text-lg leading-relaxed text-muted">Be part of Africa’s innovation ecosystem — discover startups, connect with founders, and unlock new opportunities.</p>
            <ul className="mt-8 space-y-4">
              {FEATURES.map(({ icon: Icon, title, text }) => (
                <li key={title} className="flex items-center gap-5">
                  <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-primary-mint/80 text-primary-deep shadow-sm"><Icon className="h-7 w-7" aria-hidden="true" /></span>
                  <span><span className="block text-lg font-bold text-ink">{title}</span><span className="block max-w-xs text-muted">{text}</span></span>
                </li>
              ))}
            </ul>
          </div>
          <div aria-hidden="true" className="pointer-events-none absolute -bottom-10 -left-16 right-[-6rem] top-[56%] -z-0">
            <SceneArt name="africa-city" className="auth-art-mask h-full w-full" imgClassName="h-full w-full object-cover object-[30%_60%]" />
          </div>
          <p className="relative z-10 mb-2 mt-auto inline-flex w-fit items-center gap-3 rounded-2xl bg-surface/80 px-5 py-3.5 text-lg font-bold text-primary-deep shadow-[0_12px_30px_-12px_rgb(8_127_91/0.35)] ring-1 ring-white/60 backdrop-blur dark:ring-white/5">
            <Trophy className="h-6 w-6 text-amber-500" aria-hidden="true" />Where Billionaires Are Made
          </p>
        </section>

        <div className="flex flex-col">
          {aside ? (
            <p className="mb-4 text-right text-[15px] font-medium text-ink">
              {aside.prompt}{" "}<Link href={aside.href} className="inline-flex items-center gap-1 font-semibold text-primary no-underline hover:underline">{aside.label}<ArrowRight className="h-4 w-4" aria-hidden="true" /></Link>
            </p>
          ) : null}
          <div className="setup-enter my-auto w-full rounded-[1.75rem] border border-line/70 bg-surface p-6 shadow-[0_30px_80px_-30px_rgb(8_60_40/0.35)] sm:p-9">{children}</div>
        </div>
      </div>
    </div>
  );
}

/** Sign Up / Sign In tab strip shared by both forms. */
export function AuthTabs({ active, next }: { active: "signup" | "login"; next?: string }) {
  const q = next ? `?next=${encodeURIComponent(next)}` : "";
  const tab = (key: "signup" | "login", label: string, Icon: typeof Users) => (
    <Link href={`/${key}${q}`} aria-current={active === key ? "page" : undefined}
      className={`flex h-14 flex-1 items-center justify-center gap-2.5 border-b-[3px] text-lg font-semibold no-underline transition ${active === key ? "border-primary text-primary" : "border-line text-muted hover:text-ink"}`}>
      <Icon className="h-5 w-5" aria-hidden="true" />{label}
    </Link>
  );
  return <nav aria-label="Account" className="flex">{tab("signup", "Sign Up", Users)}{tab("login", "Sign In", ArrowRight)}</nav>;
}
