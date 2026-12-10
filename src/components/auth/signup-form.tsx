"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { ArrowRight, BarChart3, Leaf, Mail, Ticket, User } from "lucide-react";
import { signUpAction } from "@/app/(auth)/actions";
import { TextField } from "@/components/ui/fields";
import { SubmitButton } from "@/components/forms/submit-button";
import { FormMessage, firstError, valueOf } from "@/components/forms/form-message";
import { idleState } from "@/lib/types";
import { PasswordInput } from "./password-input";

const TYPES = [
  { value: "founder_business", icon: Leaf, title: "Founder / Business", text: "I’m a founder, startup or business owner" },
  { value: "investor", icon: BarChart3, title: "Investor", text: "I’m an investor looking for opportunities" },
] as const;

export function SignupForm({ referralCode = "" }: { referralCode?: string }) {
  const [state, action] = useActionState(signUpAction, idleState);
  const [length, setLength] = useState(0);
  const savedType = valueOf(state, "accountType") === "investor" ? "investor" : "founder_business";
  const referralError = firstError(state, "referralCode");
  return (
    <form action={action} className="space-y-4" noValidate>
      <FormMessage state={state} />
      <TextField label="Full Name" name="displayName" autoComplete="name" required icon={<User />} placeholder="Enter your full name"
        defaultValue={valueOf(state, "displayName")} error={firstError(state, "displayName")} />
      <TextField label="Email Address" name="email" type="email" autoComplete="email" required icon={<Mail />} placeholder="you@example.com"
        defaultValue={valueOf(state, "email")} error={firstError(state, "email")} />
      <PasswordInput label="Password" name="password" autoComplete="new-password" required placeholder="Create a password" onChange={(e) => setLength(e.target.value.length)}
        hint={length === 0 ? "At least 10 characters." : length < 10 ? `${10 - length} more characters to go.` : "✓ Long enough."} error={firstError(state, "password")} />

      <fieldset>
        <legend className="mb-2 text-sm font-medium text-ink">Account Type<span className="ml-0.5 text-danger" aria-hidden="true">*</span></legend>
        <div className="grid gap-3 sm:grid-cols-2">
          {TYPES.map(({ value, icon: Icon, title, text }) => (
            <label key={value} className="relative flex cursor-pointer gap-3 rounded-2xl border-2 border-line bg-surface p-4 transition hover:border-primary/40 has-[:checked]:border-primary has-[:checked]:bg-primary-pale has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-primary/40">
              <input type="radio" name="accountType" value={value} defaultChecked={savedType === value} className="peer sr-only" />
              <Icon className="mt-0.5 h-6 w-6 shrink-0 text-primary" aria-hidden="true" />
              <span className="pr-6"><span className="block font-semibold text-ink">{title}</span><span className="mt-1 block text-sm leading-snug text-muted">{text}</span></span>
              <span aria-hidden="true" className="absolute right-3.5 top-3.5 h-5 w-5 rounded-full border-2 border-line bg-surface peer-checked:border-[6px] peer-checked:border-primary" />
            </label>
          ))}
        </div>
      </fieldset>

      {referralCode || referralError ? (
        <TextField label="Referral code" name="referralCode" autoComplete="off" icon={<Ticket />} defaultValue={referralCode || valueOf(state, "referralCode")}
          readOnly={Boolean(referralCode)} required={Boolean(referralCode)} hint={referralCode ? "Added from your invitation link and locked in." : undefined} error={referralError} />
      ) : (
        <details className="group text-sm">
          <summary className="cursor-pointer list-none font-medium text-primary hover:underline [&::-webkit-details-marker]:hidden">Have a referral code?</summary>
          <div className="mt-3"><TextField label="Referral code" name="referralCode" autoComplete="off" icon={<Ticket />} defaultValue={valueOf(state, "referralCode")} hint="Optional — enter a code if someone invited you." /></div>
        </details>
      )}

      <div>
        <div className="flex items-start gap-3">
          <input id="f-acceptTerms" type="checkbox" name="acceptTerms" className="mt-0.5 h-5 w-5 shrink-0 rounded border-line accent-[rgb(var(--primary))]" aria-describedby={firstError(state, "acceptTerms") ? "f-acceptTerms-error" : undefined} />
          <label htmlFor="f-acceptTerms" className="text-[15px] text-ink">
            I agree to the <Link href="/terms" target="_blank">Terms of Service</Link>, <Link href="/guidelines" target="_blank">Community Guidelines</Link> and <Link href="/privacy" target="_blank">Privacy Policy</Link>
          </label>
        </div>
        {firstError(state, "acceptTerms") ? <p id="f-acceptTerms-error" className="mt-1 text-xs font-medium text-danger">{firstError(state, "acceptTerms")}</p> : null}
      </div>
      <SubmitButton className="h-14 w-full rounded-2xl text-base" pendingLabel="Creating account…">Create Account<ArrowRight className="h-5 w-5" aria-hidden="true" /></SubmitButton>
    </form>
  );
}
