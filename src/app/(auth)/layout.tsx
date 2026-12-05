import type { Metadata } from "next";
import { Check } from "lucide-react";
import { AuthPanel } from "@/components/auth/auth-panel";

// Authentication pages are never indexed.
export const metadata: Metadata = { robots: { index: false, follow: false } };

const POINTS = ["A company page you’re proud to share", "Published startups get featured on our social media", "Launch to founders, builders and investors", "Setup that saves every answer as you go"];

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-[calc(100vh-4.5rem)] lg:grid-cols-2">
      <AuthPanel>
        <aside aria-label="Why Buna" className="hidden flex-col justify-center bg-[#071F19] px-14 py-16 text-white lg:flex">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-emerald-300">Ethiopia rooted. Africa connected.</p>
          <p className="mt-4 text-5xl font-extrabold leading-[1.05] tracking-tight">Where Billionaires Are Made.</p>
          <ul className="mt-10 space-y-4">{POINTS.map((p) => <li key={p} className="flex items-center gap-3 text-lg"><span className="flex h-7 w-7 items-center justify-center rounded-full bg-emerald-300 text-[#071F19]"><Check className="h-4 w-4" aria-hidden="true" /></span>{p}</li>)}</ul>
        </aside>
      </AuthPanel>
      <div className="flex items-center justify-center bg-gradient-to-b from-primary-pale to-surface px-5 py-10">
        <div className="setup-enter w-full max-w-md rounded-3xl border border-line bg-surface p-6 shadow-xl sm:p-9">{children}</div>
      </div>
    </div>
  );
}
