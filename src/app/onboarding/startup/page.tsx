import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ConfirmActionForm } from "@/components/forms/confirm-action-form";
import { SetupShell } from "@/components/onboarding/setup-shell";
import { SetupStepForm } from "@/components/onboarding/setup-step-form";
import { LogoForm } from "@/components/startups/manage/logo-form";
import { StartupLogo } from "@/components/startups/startup-logo";
import { buttonStyles } from "@/components/ui/button";
import { setPublicationAction } from "@/app/dashboard/startup/actions";
import { countryName } from "@/lib/geo";
import { getUser, requireProfile } from "@/lib/auth/session";
import { firstMissingRequired, nextStep, setupHref, SETUP_STEPS, stepDone, type SetupData, type SetupStep } from "@/lib/onboarding/setup-steps";
import { canEditStartup, canPublishStartup } from "@/lib/permissions";
import { getManagedStartup, listCategories } from "@/lib/startups/queries";
import { createClient } from "@/lib/supabase/server";
import { toSetupData } from "./data";

export const metadata: Metadata = { title: "Set up your company", robots: { index: false, follow: false } };

const EMPTY: SetupData = { name: "", tagline: "", categoryId: "", country: "", city: "", logoUrl: null, description: "", websiteUrl: "", stage: "", problemStatement: "", solution: "" };

export default async function GuidedSetupPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const params = await searchParams;
  const profile = await requireProfile("/onboarding/startup");
  if (profile.is_suspended) redirect("/forbidden?reason=suspended");

  // Without an id, resume the newest unfinished draft unless a new company was asked for.
  if (!params.id && !params.new) {
    const supabase = await createClient();
    const { data } = await supabase.from("startup_members").select("startup_id, startup:startups!inner(status, created_at)")
      .eq("user_id", profile.id).in("role", ["owner", "admin"]).eq("startup.status", "draft");
    const newest = (data ?? []).map((r) => ({ id: r.startup_id as string, at: String((r.startup as unknown as { created_at: string }).created_at) }))
      .sort((a, b) => b.at.localeCompare(a.at))[0];
    if (newest) redirect(`/onboarding/startup?id=${newest.id}`);
  }

  const managed = params.id && /^[0-9a-f-]{36}$/i.test(params.id) ? await getManagedStartup(params.id, profile.id) : null;
  if (params.id && (!managed || !canEditStartup(managed.role))) notFound();
  const [categories, user] = await Promise.all([listCategories(), getUser()]);
  const data = managed ? toSetupData(managed.startup) : EMPTY;
  const id = params.id ?? "";
  const asked = params.step as SetupStep | undefined;
  const step: SetupStep = !managed ? "name" : asked && (asked === "done" || SETUP_STEPS.some((s) => s.key === asked)) ? asked : firstMissingRequired(data);
  const fix = params.fix === "1";
  const index = SETUP_STEPS.findIndex((s) => s.key === step);
  const meta = index >= 0 ? SETUP_STEPS[index] : null;
  const missing = SETUP_STEPS.filter((s) => s.required && !stepDone(s.key, data));
  const sector = categories.find((c) => c.id === data.categoryId)?.name;
  const published = managed?.startup.status === "published" || managed?.startup.status === "pending_review";

  const preview = (
    <div className="mt-8 hidden rounded-2xl bg-white p-4 text-ink shadow-xl lg:block">
      <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-muted">Live preview</p>
      <div className="mt-3 flex items-start gap-3">
        <StartupLogo name={data.name || "?"} src={data.logoUrl} size={48} />
        <div className="min-w-0">
          <p className="truncate font-extrabold">{data.name || "Your company"}</p>
          <p className="text-sm text-muted">{data.tagline || "Your one-line description"}</p>
        </div>
      </div>
      <p className="mt-3 text-xs font-semibold text-primary-deep">{[sector, data.city, countryName(data.country)].filter(Boolean).join(" · ") || "Sector · Location"}</p>
    </div>
  );

  return (
    <SetupShell kicker="Company setup" headline={data.name ? `Building ${data.name}’s page` : "Let’s put your company on the map"}
      steps={SETUP_STEPS.map((s) => ({ label: s.required ? s.label : `${s.label} (optional)`, done: stepDone(s.key, data), current: s.key === step, href: id ? setupHref(id, s.key) : undefined }))}
      aside={preview}>
      {meta ? (
        <>
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-primary-deep">{fix ? "Needed before you publish" : `Question ${index + 1} of ${SETUP_STEPS.length}`}</p>
          <h1 className="mt-2 text-3xl font-extrabold tracking-tight sm:text-4xl">{meta.title}</h1>
          <p className="mb-8 mt-3 text-muted">{meta.hint}</p>
          {meta.key === "logo" ? (
            <div className="space-y-6">
              <div className="rounded-2xl border border-line bg-surface p-5"><LogoForm startupId={id} name={data.name} logoUrl={data.logoUrl} websiteUrl={data.websiteUrl || null} /></div>
              <div className="flex flex-wrap items-center gap-4">
                <Link href={setupHref(id, nextStep("logo", data, fix), fix)} className={buttonStyles(data.logoUrl ? "primary" : "secondary", "md")}>{data.logoUrl ? "Continue" : "Skip for now"}</Link>
                <Link href={setupHref(id, "location")} className="text-sm font-semibold text-muted">Back</Link>
                <Link href={`/dashboard/startup/${id}`} className="ml-auto text-sm font-semibold">Finish later</Link>
              </div>
            </div>
          ) : (
            <SetupStepForm key={meta.key} step={meta.key} startupId={id} data={data} categories={categories} fix={fix}
              backHref={id && index > 0 ? setupHref(id, SETUP_STEPS[index - 1]!.key) : undefined}
              skipHref={id && meta.key !== "name" ? setupHref(id, nextStep(meta.key, data, false)) : undefined} />
          )}
          {!id && params.new ? null : !id ? null : <p className="mt-10 text-sm text-muted"><Link href="/onboarding/startup?new=1">Set up a different company instead</Link></p>}
        </>
      ) : (
        <div className="space-y-6">
          <p className="text-5xl" aria-hidden="true">{missing.length ? "🌱" : "🎉"}</p>
          <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">{published ? `${data.name} is on Buna.` : missing.length ? "Almost there." : `${data.name} is ready to publish.`}</h1>
          {missing.length ? (
            <>
              <p className="text-muted">Your draft is saved. These are still needed before you can publish:</p>
              <ul className="divide-y divide-line rounded-2xl border border-line bg-surface">{missing.map((s) => <li key={s.key} className="flex items-center justify-between px-4 py-3"><span className="font-semibold">{s.label}</span><Link href={setupHref(id, s.key, true)} className="text-sm font-bold">Add it</Link></li>)}</ul>
              <Link href={setupHref(id, missing[0]!.key, true)} className={buttonStyles("primary", "md")}>Finish what’s missing</Link>
            </>
          ) : published ? null : !user?.email_confirmed_at ? (
            <p className="text-muted">One thing left: <Link href="/dashboard/security">confirm your email address</Link>, then publish.</p>
          ) : managed && canPublishStartup(managed.role) ? (
            <ConfirmActionForm action={setPublicationAction} fields={{ startupId: id, publish: "true" }} trigger="Publish startup" triggerVariant="primary" variant="primary" title="Publish this startup?" description="Your profile becomes visible to everyone and can appear in search engines." confirmLabel="Publish" />
          ) : <p className="text-muted">An owner or admin can publish it.</p>}
          <div className="flex flex-wrap gap-4 border-t border-line pt-5 text-sm font-semibold">
            <Link href={`/startups/${managed?.startup.slug}`}>{published ? "View your page" : "Preview your page"}</Link>
            <Link href={`/dashboard/startup/${id}`}>Add screenshots, products and team</Link>
          </div>
        </div>
      )}
    </SetupShell>
  );
}
