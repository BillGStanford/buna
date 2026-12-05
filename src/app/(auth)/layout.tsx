import type { Metadata } from "next";
import { Check } from "lucide-react";
import { AuthShell } from "@/components/auth/auth-shell";

// Authentication pages are never indexed.
export const metadata: Metadata = { robots: { index: false, follow: false } };

const POINTS = ["A company page you’re proud to share", "Published startups get featured on our social media", "Launch to founders, builders and investors", "Setup that saves every answer as you go"];

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <AuthShell panel={
        <aside aria-label="Why Buna" className="hidden flex-col justify-center bg-[#071F19] px-14 py-16 text-white lg:flex">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-emerald-300">Ethiopia rooted. Africa connected.</p>
          <p className="mt-4 text-5xl font-extrabold leading-[1.05] tracking-tight">Where Billionaires Are Made.</p>
          <ul className="mt-10 space-y-4">{POINTS.map((p) => <li key={p} className="flex items-center gap-3 text-lg"><span className="flex h-7 w-7 items-center justify-center rounded-full bg-emerald-300 text-[#071F19]"><Check className="h-4 w-4" aria-hidden="true" /></span>{p}</li>)}</ul>
        </aside>
    }>
      {children}
    </AuthShell>
  );
}
