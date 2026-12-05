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
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight">Join the people building Africa’s next chapter.</h1>
        <p className="mt-1 text-sm text-muted">Published startups get featured on our social media.</p>
      </div>
      <SignupForm referralCode={referralCode} />
      <p className="text-center text-sm text-muted">
        Already have an account? <Link href="/login" className="font-medium">Sign in</Link>
      </p>
    </div>
  );
}
