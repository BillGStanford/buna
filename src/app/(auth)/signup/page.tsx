import { cookies } from "next/headers";
import { REFERRAL_COOKIE } from "@/lib/share";
import type { Metadata } from "next";
import { AuthShell, AuthTabs } from "@/components/auth/auth-shell";
import { SignupForm } from "@/components/auth/signup-form";

export const metadata: Metadata = { title: "Create your account" };

export default async function SignupPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const params = await searchParams;
  const referralCode = (params.ref ?? (await cookies()).get(REFERRAL_COOKIE)?.value ?? "").trim().toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 20);
  return (
    <AuthShell aside={{ prompt: "Already have an account?", label: "Sign in", href: "/login" }}>
      <h1 className="text-[clamp(2rem,3vw,2.6rem)] font-extrabold leading-tight tracking-tight">Create Your Account</h1>
      <p className="mt-2 text-lg text-muted">It’s free and only takes a minute.</p>
      <div className="mb-6 mt-5"><AuthTabs active="signup" /></div>
      <SignupForm referralCode={referralCode} />
    </AuthShell>
  );
}
