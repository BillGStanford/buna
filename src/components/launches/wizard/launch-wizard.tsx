"use client";

import { useActionState, useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Check, Lightbulb } from "lucide-react";
import { createLaunchAction } from "@/app/dashboard/launches/actions";
import { SubmitButton } from "@/components/forms/submit-button";
import { FormMessage, firstError, valueOf } from "@/components/forms/form-message";
import { SetupShell } from "@/components/onboarding/setup-shell";
import { StartupLogo } from "@/components/startups/startup-logo";
import { SCENES, type SceneKey } from "./launch-illustrations";
import { idleState } from "@/lib/types";
import type { CategoryOption } from "@/lib/startups/queries";

type Values = { name: string; productUrl: string; tagline: string; description: string; categoryId: string; startupId: string; tags: string; launchMode: "asap" | "date"; launchDate: string; demoVideoUrl: string; confirm: boolean };
const EMPTY: Values = { name: "", productUrl: "", tagline: "", description: "", categoryId: "", startupId: "", tags: "", launchMode: "asap", launchDate: "", demoVideoUrl: "", confirm: false };
const STORE = "buna-launch-draft-v1";

type Step = { key: string; label: string; scene: SceneKey; fields: (keyof Values)[] };
const STEPS: Step[] = [
  { key: "welcome", label: "Welcome", scene: "welcome", fields: [] },
  { key: "product", label: "Your product", scene: "product", fields: ["name", "productUrl"] },
  { key: "pitch", label: "Your pitch", scene: "pitch", fields: ["tagline"] },
  { key: "story", label: "Your story", scene: "story", fields: ["description"] },
  { key: "sector", label: "Where it fits", scene: "sector", fields: ["categoryId", "startupId", "tags"] },
  { key: "show", label: "Show it off", scene: "show", fields: ["demoVideoUrl"] },
  { key: "timing", label: "Timing", scene: "timing", fields: ["launchDate"] },
  { key: "review", label: "Review", scene: "review", fields: ["confirm"] },
];

const TAG_IDEAS = ["payments", "mobile", "ai", "education", "health", "agritech", "fintech", "logistics", "ecommerce", "productivity", "open-source", "marketplace"];
const STORY_STARTERS = [
  ["The problem", "The problem we saw: "],
  ["Who it’s for", "Who it’s for: "],
  ["How it works", "How it works: "],
  ["What’s next", "What we’re building next: "],
];
const PITCH_EXAMPLES = ["Mobile payments for neighbourhood shops, no card needed.", "Book a trusted mechanic in Addis in two taps.", "Learn to code in Amharic, one lesson a day."];

const input = "block w-full rounded-xl border border-line bg-surface px-4 py-3 text-base text-ink placeholder:text-muted/70 focus:outline-none focus:ring-2 focus:ring-primary";
function Field({ id, label, hint, error, children }: { id: string; label: string; hint?: string; error?: string; children: React.ReactNode }) {
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-semibold text-ink">{label}</label>
      {children}
      {hint ? <p id={`${id}-hint`} className="mt-1.5 text-xs text-muted">{hint}</p> : null}
      {error ? <p id={`${id}-error`} role="alert" className="mt-1.5 text-sm font-medium text-danger">{error}</p> : null}
    </div>
  );
}

export function LaunchWizard({ startups, categories, rulesSlot }: { startups: { id: string; name: string }[]; categories: CategoryOption[]; rulesSlot: React.ReactNode }) {
  const [state, action] = useActionState(createLaunchAction, idleState);
  const [v, setV] = useState<Values>(EMPTY);
  const [step, setStep] = useState(0);
  const [local, setLocal] = useState<Record<string, string>>({});
  const [restored, setRestored] = useState(false);
  const head = useRef<HTMLHeadingElement>(null);
  const set = <K extends keyof Values>(k: K, val: Values[K]) => { setV((p) => ({ ...p, [k]: val })); setLocal((p) => { const { [k as string]: _gone, ...rest } = p; void _gone; return rest; }); };

  // Restore an unfinished draft from this browser, so a break never costs the user their answers.
  useEffect(() => {
    try { const raw = sessionStorage.getItem(STORE); if (raw) { const s = JSON.parse(raw) as { v: Values; step: number }; setV({ ...EMPTY, ...s.v, confirm: false }); setStep(Math.min(s.step ?? 0, STEPS.length - 1)); } } catch { /* storage blocked */ }
    setRestored(true);
  }, []);
  useEffect(() => { if (!restored) return; try { sessionStorage.setItem(STORE, JSON.stringify({ v, step })); } catch { /* storage blocked */ } }, [v, step, restored]);
  // After a server error, fill from what was sent and jump to the first step with a problem.
  useEffect(() => {
    if (state.status !== "error") return;
    setV((p) => ({ ...p, ...Object.fromEntries(Object.keys(EMPTY).filter((k) => k !== "confirm" && k !== "launchMode").map((k) => [k, valueOf(state, k, (p as Record<string, string | boolean>)[k] as string)])) } as Values));
    const bad = STEPS.findIndex((s) => s.fields.some((f) => firstError(state, f)));
    if (bad >= 0) setStep(bad);
  }, [state]);
  useEffect(() => { head.current?.focus({ preventScroll: true }); }, [step]);

  const cur = STEPS[step] ?? STEPS[0]!;
  const last = step === STEPS.length - 1;
  const Scene = SCENES[cur.scene];
  const tagList = useMemo(() => v.tags.split(",").map((t) => t.trim().toLowerCase()).filter(Boolean), [v.tags]);
  const toggleTag = (t: string) => set("tags", (tagList.includes(t) ? tagList.filter((x) => x !== t) : [...tagList, t].slice(0, 5)).join(", "));
  const err = (f: keyof Values) => local[f] ?? firstError(state, f);

  function validate(): boolean {
    const e: Record<string, string> = {};
    if (cur.key === "product") {
      if (v.name.trim().length < 2) e.name = "What’s it called? A couple of letters is enough.";
      if (!/^https?:\/\/\S+\.\S+/i.test(v.productUrl.trim())) e.productUrl = "Add the link where people can try it, starting with https://";
    }
    if (cur.key === "pitch" && v.tagline.trim().length < 8) e.tagline = "One short sentence is perfect. Try describing what it does for whom.";
    if (cur.key === "sector" && !v.categoryId) e.categoryId = "Pick the closest sector. You can change it later.";
    if (cur.key === "timing" && v.launchMode === "date" && !v.launchDate) e.launchDate = "Choose a day, or switch to “as soon as it’s approved”.";
    setLocal(e);
    return Object.keys(e).length === 0;
  }
  const next = () => { if (validate()) setStep((s) => Math.min(s + 1, STEPS.length - 1)); };
  const back = () => { setLocal({}); setStep((s) => Math.max(0, s - 1)); };

  const shellSteps = STEPS.map((s, i) => ({ label: s.label, done: i < step, current: i === step }));
  const sector = categories.find((c) => c.id === v.categoryId)?.name;
  const dateLabel = v.launchMode === "date" && v.launchDate ? new Date(`${v.launchDate}T00:00:00Z`).toLocaleDateString("en-US", { timeZone: "UTC", weekday: "long", month: "long", day: "numeric" }) : "As soon as it’s approved";

  return (
    <SetupShell kicker="Launch your product" headline="Let’s get your launch ready" steps={shellSteps}
      aside={<p className="mt-8 hidden rounded-xl bg-white/10 p-3 text-xs leading-relaxed text-white/80 lg:block">Nothing goes public from here. You’ll create a private draft first, then add screenshots and submit when you’re ready.</p>}>
      <form action={action} noValidate onKeyDown={(e) => { if (e.key === "Enter" && !last && (e.target as HTMLElement).tagName !== "TEXTAREA") { e.preventDefault(); next(); } }} className="space-y-6">
        <div className="mx-auto max-w-md" key={cur.key}><Scene /></div>
        <div className="space-y-1.5">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-primary">Step {step + 1} of {STEPS.length}</p>
          <h1 ref={head} tabIndex={-1} className="text-3xl font-extrabold leading-tight tracking-[-0.03em] outline-none focus:outline-none focus-visible:outline-none sm:text-4xl">
            {{ welcome: "Let’s launch something you’re proud of", product: "What did you build?", pitch: "Say it in one line", story: "Now, tell the story", sector: "Where does it belong?", show: "Show it off", timing: "When should it go live?", review: "One last look" }[cur.key]}
          </h1>
          <p className="text-base text-muted">
            {{ welcome: "We’ll ask a few easy questions, one at a time. Takes about five minutes, and there are no wrong answers.", product: "Start with the name and where people can try it. Nothing fancy.", pitch: "This is what people see first on the leaderboard. Short and plain beats clever.", story: "A few honest sentences are plenty. Write like you’re telling a friend.", sector: "This helps the right people find you. Tags are optional but they help.", show: "A short demo video is the fastest way to earn trust. Totally optional.", timing: "Pick a moment when you can be around to answer comments for the next 24 hours.", review: "Here’s how your launch will look. You can still change everything after this." }[cur.key]}
          </p>
        </div>

        <FormMessage state={state} />

        {/* All steps stay mounted so every answer is submitted together; only the current one is shown. */}
        <div hidden={cur.key !== "welcome"}>
          <ul className="space-y-3">
            {[["It’s saved as a private draft", "Nothing is public until you submit it."], ["Your answers are kept if you step away", "Come back to this browser tab and pick up where you left off."], ["Screenshots come next", "Once the draft exists you can add images and polish."]].map(([t, d]) => (
              <li key={t} className="flex gap-3 rounded-2xl border border-line bg-surface p-4"><span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary text-white"><Check className="h-3.5 w-3.5" aria-hidden="true" /></span><span><span className="block font-semibold">{t}</span><span className="text-sm text-muted">{d}</span></span></li>
            ))}
          </ul>
        </div>

        <div hidden={cur.key !== "product"} className="space-y-5">
          <Field id="name" label="Product name" error={err("name")}><input id="name" name="name" value={v.name} onChange={(e) => set("name", e.target.value)} maxLength={80} placeholder="e.g. Sheger Pay" autoComplete="off" className={input} aria-invalid={Boolean(err("name"))} /></Field>
          <Field id="productUrl" label="Where can people try it?" hint="A website, app store page or sign-up link. Must start with https://" error={err("productUrl")}><input id="productUrl" name="productUrl" type="url" inputMode="url" value={v.productUrl} onChange={(e) => set("productUrl", e.target.value)} placeholder="https://" className={input} aria-invalid={Boolean(err("productUrl"))} /></Field>
        </div>

        <div hidden={cur.key !== "pitch"} className="space-y-5">
          <Field id="tagline" label="Your one-line pitch" hint={`${v.tagline.length}/160 · what it does and who it’s for`} error={err("tagline")}><input id="tagline" name="tagline" value={v.tagline} onChange={(e) => set("tagline", e.target.value)} maxLength={160} className={input} aria-invalid={Boolean(err("tagline"))} /></Field>
          <div>
            <p className="mb-2 flex items-center gap-1.5 text-sm font-semibold"><Lightbulb className="h-4 w-4 text-amber-500" aria-hidden="true" />Need a spark? Tap one to start from it</p>
            <div className="flex flex-wrap gap-2">{PITCH_EXAMPLES.map((p) => <button key={p} type="button" onClick={() => set("tagline", p)} className="rounded-full border border-line bg-surface px-3 py-1.5 text-left text-sm hover:border-primary/50 hover:bg-pale">{p}</button>)}</div>
          </div>
        </div>

        <div hidden={cur.key !== "story"} className="space-y-4">
          <Field id="description" label="The story behind it" hint="Optional now, but needed before you submit for review. Leave a blank line between paragraphs." error={err("description")}>
            <textarea id="description" name="description" rows={8} maxLength={5000} value={v.description} onChange={(e) => set("description", e.target.value)} className={input} />
          </Field>
          <div className="flex flex-wrap items-center gap-2"><span className="text-sm font-semibold">Stuck? Add a starter:</span>
            {STORY_STARTERS.map(([l, t]) => <button key={l} type="button" onClick={() => set("description", `${v.description}${v.description && !v.description.endsWith("\n") ? "\n\n" : ""}${t}`)} className="rounded-full border border-line bg-surface px-3 py-1.5 text-sm hover:border-primary/50 hover:bg-pale">+ {l}</button>)}
          </div>
        </div>

        <div hidden={cur.key !== "sector"} className="space-y-5">
          <Field id="categoryId" label="Sector" error={err("categoryId")}>
            <select id="categoryId" name="categoryId" value={v.categoryId} onChange={(e) => set("categoryId", e.target.value)} className={input} aria-invalid={Boolean(err("categoryId"))}>
              <option value="">Choose the closest fit</option>{categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </Field>
          <Field id="tags" label="Tags (up to 5)" hint="Tap to add, or type your own separated by commas." error={firstError(state, "tags")}>
            <input id="tags" name="tags" value={v.tags} onChange={(e) => set("tags", e.target.value)} placeholder="payments, mobile" className={input} />
            <div className="mt-2 flex flex-wrap gap-2">{TAG_IDEAS.map((t) => <button key={t} type="button" aria-pressed={tagList.includes(t)} onClick={() => toggleTag(t)} className={`rounded-full border px-3 py-1 text-sm ${tagList.includes(t) ? "border-primary bg-primary-mint font-semibold text-primary-deep" : "border-line bg-surface hover:bg-pale"}`}>#{t}</button>)}</div>
          </Field>
          <Field id="startupId" label="Is it part of a startup on Buna? (optional)" hint={startups.length === 0 ? "Create a startup profile any time to link launches to it." : "Linking shows your team on the launch."} error={firstError(state, "startupId")}>
            <select id="startupId" name="startupId" value={v.startupId} onChange={(e) => set("startupId", e.target.value)} className={input}><option value="">Not linked to a startup</option>{startups.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select>
          </Field>
        </div>

        <div hidden={cur.key !== "show"} className="space-y-4">
          <Field id="demoVideoUrl" label="Demo video link (optional)" hint="YouTube, Loom or Vimeo. A 60–90 second walkthrough works well." error={firstError(state, "demoVideoUrl")}><input id="demoVideoUrl" name="demoVideoUrl" type="url" inputMode="url" value={v.demoVideoUrl} onChange={(e) => set("demoVideoUrl", e.target.value)} placeholder="https://" className={input} /></Field>
          <p className="rounded-2xl border border-line bg-surface p-4 text-sm text-muted"><span className="font-semibold text-ink">Screenshots and your logo come right after this.</span> Once your draft is created you can upload images and see exactly how the page looks.</p>
        </div>

        <div hidden={cur.key !== "timing"} className="space-y-4">
          <fieldset className="space-y-3">
            <legend className="sr-only">Launch timing</legend>
            {([["asap", "As soon as it’s approved", "Your 24 hours start the moment it goes live."], ["date", "Pick a day", "We’ll publish it that day (around 06:00 UTC) and list it under Upcoming until then."]] as const).map(([k, t, d]) => (
              <label key={k} className={`flex cursor-pointer gap-3 rounded-2xl border p-4 ${v.launchMode === k ? "border-primary bg-primary-mint" : "border-line bg-surface hover:bg-pale"}`}>
                <input type="radio" name="launchMode" value={k} checked={v.launchMode === k} onChange={() => set("launchMode", k)} className="mt-1 h-4 w-4 accent-[rgb(var(--primary))]" />
                <span><span className="block font-semibold">{t}</span><span className="text-sm text-muted">{d}</span></span>
              </label>
            ))}
          </fieldset>
          {v.launchMode === "asap" ? <input type="hidden" name="launchDate" value="" /> : null}
          {v.launchMode === "date" ? <Field id="launchDate" label="Launch day" error={err("launchDate")}><input id="launchDate" name="launchDate" type="date" min={new Date().toISOString().slice(0, 10)} value={v.launchDate} onChange={(e) => set("launchDate", e.target.value)} className={input} /></Field> : null}
        </div>

        <div hidden={cur.key !== "review"} className="space-y-5">
          <div className="flex items-start gap-4 rounded-2xl border border-primary/30 bg-surface p-4 shadow-sm">
            <StartupLogo name={v.name || "Your product"} src={null} size={56} />
            <div className="min-w-0 flex-1">
              <p className="text-lg font-extrabold leading-snug">{v.name || "Your product"}</p>
              <p className="text-sm text-muted">{v.tagline || "Your one-line pitch will appear here."}</p>
              <p className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted">{sector ? <span className="font-semibold text-ink">{sector}</span> : null}{tagList.map((t) => <span key={t}>#{t}</span>)}</p>
            </div>
          </div>
          <dl className="grid gap-x-6 gap-y-2 text-sm sm:grid-cols-[8rem_1fr]">
            <dt className="text-muted">Link</dt><dd className="break-all">{v.productUrl || "—"}</dd>
            <dt className="text-muted">Goes live</dt><dd>{dateLabel}</dd>
            <dt className="text-muted">Story</dt><dd>{v.description ? `${v.description.slice(0, 120)}${v.description.length > 120 ? "…" : ""}` : <span className="text-amber-700 dark:text-amber-300">Not written yet. You’ll need it before submitting for review.</span>}</dd>
          </dl>
          <details className="rounded-2xl border border-line bg-surface p-4"><summary className="cursor-pointer text-sm font-semibold">How the 24-hour competition works</summary><div className="mt-3">{rulesSlot}</div></details>
          <div>
            <label className="flex cursor-pointer items-start gap-3 text-sm"><input type="checkbox" name="confirm" checked={v.confirm} onChange={(e) => set("confirm", e.target.checked)} className="mt-0.5 h-4 w-4 accent-[rgb(var(--primary))]" /><span><span className="font-semibold">I’m allowed to submit this product and the information is accurate.</span><span className="block text-muted">You’ll be shown as the maker. Submissions follow Buna’s current publishing settings and may be reviewed.</span></span></label>
            {firstError(state, "confirm") ? <p role="alert" className="mt-1.5 text-sm font-medium text-danger">{firstError(state, "confirm")}</p> : null}
          </div>
        </div>

        <div className="flex items-center justify-between gap-3 pt-2">
          {step > 0 ? <button type="button" onClick={back} className="inline-flex items-center gap-1.5 rounded-full px-4 py-2.5 text-sm font-semibold text-muted hover:bg-pale hover:text-ink"><ArrowLeft className="h-4 w-4" aria-hidden="true" />Back</button> : <span />}
          {last ? <SubmitButton size="lg" pendingLabel="Creating your draft…">Create my launch draft</SubmitButton>
            : <button type="button" onClick={next} className="inline-flex items-center gap-2 rounded-full bg-primary px-6 py-3 text-base font-bold text-white shadow-sm hover:bg-primary-deep">{step === 0 ? "Let’s begin" : (cur.key === "show" ? "Skip or continue" : "Continue")}<ArrowRight className="h-4 w-4" aria-hidden="true" /></button>}
        </div>
      </form>
    </SetupShell>
  );
}
