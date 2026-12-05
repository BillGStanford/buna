import { cookies } from "next/headers";
import { REFERRAL_COOKIE } from "@/lib/share";
import type { Metadata } from "next";
import Link from "next/link";
import { SignupForm } from "@/components/auth/signup-form";

export const metadata: Metadata = { title: "Create your account" };

export default async function SignupPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const params = await searchParams;
  const referralCode = (params.ref ?? (await cookies()).get(REFERRAL_COOKIE)?.value ?? "").trim().toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 20);
  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-primary">Your place in the ecosystem starts here</p>
        <h1 className="mt-2 text-3xl font-extrabold tracking-tight">Join the people building Africa’s next chapter.</h1>
        <p className="mt-2 text-sm leading-relaxed text-muted">About a minute now, then a guided setup for founders, businesses and investors. Published startups get featured on our social media.</p>
      </div>
      <ol className="grid grid-cols-3 gap-2 text-center text-xs font-semibold" aria-label="What happens next">{["Create account", "Confirm email", "Set up"].map((t, i) => <li key={t} className={`border-t-4 pt-2 ${i === 0 ? "border-primary text-ink" : "border-line text-muted"}`}>{t}</li>)}</ol>
      <SignupForm referralCode={referralCode} />
      <p className="text-center text-sm text-muted">
        Already have an account? <Link href="/login" className="font-medium">Sign in</Link>
      </p>
    </div>
  );
}
