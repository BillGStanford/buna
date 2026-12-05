"use client";

import Link from "next/link";
import { useActionState, useEffect, useState } from "react";
import { saveSetupStepAction } from "@/app/onboarding/startup/actions";
import { CountryPicker } from "@/components/ui/country-picker";
import { FormMessage, valueOf } from "@/components/forms/form-message";
import { SubmitButton } from "@/components/forms/submit-button";
import type { SetupData, SetupStep } from "@/lib/onboarding/setup-steps";
import { STAGES } from "@/lib/startups/constants";
import type { CategoryOption } from "@/lib/startups/queries";
import { idleState } from "@/lib/types";

const input = "w-full rounded-2xl border-2 border-line bg-surface px-4 py-3.5 text-lg text-ink outline-none focus:border-primary";

/** Text box that survives a refresh before the step is saved, with a character count. */
function Answer({ storeKey, name, label, initial, max, rows, placeholder, required }: { storeKey: string; name: string; label: string; initial: string; max: number; rows?: number; placeholder: string; required?: boolean }) {
  const [value, setValue] = useState(initial);
  // Restore unsent typing only if the saved answer hasn't changed since it was typed.
  useEffect(() => { try { const kept = JSON.parse(localStorage.getItem(storeKey) ?? "null"); if (kept && kept.base === initial) setValue(String(kept.value)); } catch {} }, [storeKey, initial]);
  const change = (v: string) => { setValue(v); try { localStorage.setItem(storeKey, JSON.stringify({ base: initial, value: v })); } catch {} };
  const props = { id: `setup-${name}`, name, value, maxLength: max, placeholder, required, className: input };
  return (
    <div>
      <label htmlFor={`setup-${name}`} className="mb-2 block text-sm font-bold">{label}</label>
      {rows ? <textarea {...props} rows={rows} onChange={(e) => change(e.target.value)} /> : <input {...props} autoFocus onChange={(e) => change(e.target.value)} />}
      <p className="mt-1 text-right text-xs tabular-nums text-muted">{value.length}/{max}</p>
    </div>
  );
}

export function SetupStepForm({ step, startupId, data, categories, fix, backHref, skipHref }: { step: Exclude<SetupStep, "done" | "logo">; startupId: string; data: SetupData; categories: CategoryOption[]; fix: boolean; backHref?: string; skipHref?: string }) {
  const [state, action] = useActionState(saveSetupStepAction, idleState);
  const key = (f: string) => `buna-setup:${startupId || "new"}:${f}`;
  const initial = (f: keyof SetupData) => valueOf(state, f) || String(data[f] ?? "");
  const text = (name: keyof SetupData, label: string, max: number, placeholder: string, rows?: number, required?: boolean) =>
    <Answer storeKey={key(name)} name={name} label={label} initial={initial(name)} max={max} placeholder={placeholder} rows={rows} required={required} />;
  return (
    <form action={action} className="space-y-6">
      <input type="hidden" name="step" value={step} />
      <input type="hidden" name="startupId" value={startupId} />
      <input type="hidden" name="fix" value={fix ? "1" : ""} />
      <FormMessage state={state} />
      {step === "name" ? text("name", "Company name", 80, "e.g. Sheger Pay", undefined, true) : null}
      {step === "tagline" ? text("tagline", "One-line description", 160, "Mobile payments for neighbourhood shops") : null}
      {step === "category" ? (
        <fieldset><legend className="sr-only">Sector</legend>
          <div className="grid gap-2.5 sm:grid-cols-3">
            {categories.map((c) => <label key={c.id} className="cursor-pointer rounded-2xl border-2 border-line bg-surface px-4 py-3.5 text-sm font-semibold transition hover:-translate-y-0.5 hover:border-primary/50 has-[:checked]:border-primary has-[:checked]:bg-primary-mint has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-primary"><input type="radio" name="categoryId" value={c.id} defaultChecked={data.categoryId === c.id} className="sr-only" />{c.name}</label>)}
          </div>
        </fieldset>
      ) : null}
      {step === "location" ? <div className="space-y-4"><CountryPicker label="Country" name="country" defaultValue={data.country || "ET"} placeholder="Choose a country" />{text("city", "City (optional)", 80, "Addis Ababa")}</div> : null}
      {step === "founded" ? text("foundedYear", "Founding year", 4, "2024", undefined, true) : null}
      {step === "tags" ? text("tags", "Tags", 300, "payments, mobile money, SMEs") : null}
      {step === "about" ? text("description", "About your company", 5000, "We help… We started because… Today we…", 9) : null}
      {step === "extras" ? (
        <div className="space-y-4">
          {text("websiteUrl", "Website", 300, "https://yourcompany.com")}
          <label className="block text-sm font-bold">Stage<select name="stage" defaultValue={data.stage} className={`${input} mt-2 font-normal`}><option value="">Not set</option>{STAGES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}</select></label>
        </div>
      ) : null}
      {step === "problem" ? <div className="space-y-4">{text("problemStatement", "The problem", 3000, "Today, people have to…", 4)}{text("solution", "Your solution", 3000, "We make it possible to…", 4)}</div> : null}

      <div className="flex flex-wrap items-center gap-3">
        <SubmitButton pendingLabel="Saving…">Save and continue</SubmitButton>
        {backHref ? <Link href={backHref} className="text-sm font-semibold text-muted">Back</Link> : null}
        <span className="ml-auto flex flex-wrap items-center gap-4">
          {skipHref ? <Link href={skipHref} className="text-sm font-semibold text-muted">Skip for now</Link> : null}
          {startupId ? <button type="submit" name="later" value="1" className="text-sm font-semibold text-primary-deep underline">Save and finish later</button> : null}
        </span>
      </div>
    </form>
  );
}
