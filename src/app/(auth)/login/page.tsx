import type { Metadata } from "next";
import { AuthShell, AuthTabs } from "@/components/auth/auth-shell";
import { LoginForm } from "@/components/auth/login-form";
import { Alert } from "@/components/ui/alert";
import { safeRedirectPath } from "@/lib/utils";

export const metadata: Metadata = { title: "Sign in" };

const NOTICES: Record<string, { tone: "info" | "error" | "warning"; text: string }> = {
  not_configured: { tone: "warning", text: "This site isn’t connected to its database yet, so sign-in is unavailable." },
  link_expired: { tone: "error", text: "That link has expired or was already used. Request a new one and try again." },
  invalid_link: { tone: "error", text: "That link isn’t valid. Request a new one and try again." },
  profile_missing: { tone: "error", text: "We couldn’t load your account. Sign in again, and contact support if it keeps happening." },
};

export default async function LoginPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const next = sp.next ? safeRedirectPath(sp.next, "") : "";
  const notice = sp.error ? NOTICES[sp.error] : null;
  return (
    <AuthShell aside={{ prompt: "New to Buna?", label: "Create an account", href: "/signup" }}>
      <h1 className="text-[clamp(2rem,3vw,2.6rem)] font-extrabold leading-tight tracking-tight">Welcome Back</h1>
      <p className="mt-2 text-lg text-muted">{next ? "Sign in to continue." : "Sign in to pick up where you left off."}</p>
      <div className="mb-6 mt-5"><AuthTabs active="login" next={next || undefined} /></div>
      {notice ? <div className="mb-5"><Alert tone={notice.tone}>{notice.text}</Alert></div> : null}
      <LoginForm next={next || undefined} />
    </AuthShell>
  );
}
