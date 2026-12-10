import { SetupShell } from "@/components/onboarding/setup-shell";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { requireProfile } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import type { Category, Profile } from "@/lib/types";
import { EcosystemOnboardingForm } from "@/components/forms/ecosystem-onboarding-form";

export const metadata: Metadata = { title: "Join the Buna ecosystem", robots: { index: false, follow: false } };

type Step = "identity" | "interests" | "pathway" | "investor";
const FOUNDER_ORDER: Step[] = ["identity", "interests", "pathway"];
const INVESTOR_ORDER: Step[] = ["identity", "interests", "investor"];

export default async function OnboardingPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const profile = await requireProfile("/onboarding");
  const p = profile as Profile & { account_type?: string | null; onboarding_data?: Record<string, unknown> | null };
  const { step: requested } = await searchParams;
  if (p.onboarding_completed_at) redirect("/onboarding/complete");
  const step: Step = requested === "interests" ? "interests" : requested === "pathway" ? "pathway" : requested === "investor" ? "investor" : "identity";
  const savedStep = String(p.onboarding_data?.step ?? "identity");
  const accountType = p.account_type ?? null;
  const ORDER = accountType === "investor" ? INVESTOR_ORDER : FOUNDER_ORDER;
  const stepIndex = ORDER.indexOf(step);
  const savedIndex = ORDER.indexOf(savedStep as Step);
  if (stepIndex > Math.max(0, savedIndex)) redirect(`/onboarding?step=${savedStep}`);
  if (step === "investor" && accountType !== "investor") redirect("/onboarding?step=pathway");
  if (step === "pathway" && accountType === "investor") redirect("/onboarding?step=investor");

  const supabase = await createClient();
  // Account type picked on the signup form pre-selects the identity step until the member saves it.
  const signupType = accountType ? null : (await supabase.auth.getUser()).data.user?.user_metadata?.account_type;
  const formProfile = signupType === "investor" || signupType === "founder_business" ? { ...p, account_type: signupType } : p;
  const { data } = await supabase.from("categories").select("id, slug, name").eq("is_active", true).order("sort_order");
  const categories = (data ?? []) as Category[];
  const labels: Record<Step, { title: string; description: string }> = {
    identity: { title: "First, let’s introduce you.", description: "Create the public identity people will recognize when they discover your work on Buna." },
    interests: { title: "Shape the ecosystem you see.", description: "Choose the sectors and places you care about. We’ll use these to make discovery more useful." },
    pathway: { title: "Let’s get your company moving.", description: "Tell us whether you’re building something new, joining a team or exploring an idea." },
    investor: { title: "Show founders how you invest.", description: "Share your investment focus and contact preferences. Investor Mode access is reviewed separately." },
  };
  const meta = labels[step];
  const steps = accountType === "investor" ? ["identity", "interests", "investor"] : ["identity", "interests", "pathway"];
  const position = steps.indexOf(step) + 1;

  const stepLabels: Record<Step, string> = { identity: "About you", interests: "Your interests", pathway: "Your journey", investor: "How you invest" };
  return (
    <SetupShell kicker="Welcome to Buna" headline="Your place in the ecosystem starts here."
      steps={(steps as Step[]).map((key, i) => ({ label: stepLabels[key], done: i < position - 1, current: i === position - 1, href: i < position - 1 ? `/onboarding?step=${key}` : undefined }))}
      aside={<p className="mt-8 hidden text-xs leading-relaxed text-white/60 lg:block">You control what shows on your public profile. Private application details are only shared with the Buna review team.</p>}>
      <p className="text-xs font-bold uppercase tracking-[0.16em] text-primary-deep">Step {position} of 3</p>
      <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">{meta.title}</h1>
      <p className="mt-3 text-muted">{meta.description}</p>
      <div className="mt-8"><EcosystemOnboardingForm step={step} profile={formProfile} categories={categories} /></div>
    </SetupShell>
  );
}
