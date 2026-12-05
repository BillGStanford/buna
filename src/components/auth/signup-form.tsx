"use client";

import { useActionState, useState } from "react";
import { signUpAction } from "@/app/(auth)/actions";
import Link from "next/link";
import { TextField } from "@/components/ui/fields";
import { SubmitButton } from "@/components/forms/submit-button";
import { FormMessage, firstError, valueOf } from "@/components/forms/form-message";
import { idleState } from "@/lib/types";

export function SignupForm({ referralCode = "" }: { referralCode?: string }) {
  const [state, action] = useActionState(signUpAction, idleState);
  const [show, setShow] = useState(false);
  const [length, setLength] = useState(0);
  return (
    <form action={action} className="space-y-4" noValidate>
      <FormMessage state={state} />
      <TextField label="Full name" name="displayName" autoComplete="name" required
        defaultValue={valueOf(state, "displayName")} error={firstError(state, "displayName")} />
      <TextField label="Email" name="email" type="email" autoComplete="email" required
        defaultValue={valueOf(state, "email")} error={firstError(state, "email")} />
      <TextField label="Referral code" name="referralCode" autoComplete="off"
        defaultValue={referralCode || valueOf(state, "referralCode")}
        readOnly={Boolean(referralCode)} required={Boolean(referralCode)}
        hint={referralCode ? "Added from your invitation link and locked in." : "Optional — enter a code if someone invited you."}
        error={firstError(state, "referralCode")} />

      <p className="text-sm text-muted">After confirming your email, we’ll ask a couple of quick questions to personalize your discovery experience.</p>

      <TextField label="Password" name="password" type={show ? "text" : "password"} onChange={(e) => setLength(e.target.value.length)} autoComplete="new-password" required
        hint={length === 0 ? "At least 10 characters." : length < 10 ? `${10 - length} more characters to go.` : "✓ Long enough."} error={firstError(state, "password")} />
      <TextField label="Confirm password" name="confirmPassword" type={show ? "text" : "password"} autoComplete="new-password" required
        error={firstError(state, "confirmPassword")} />
      <label className="flex items-center gap-2 text-sm text-muted"><input type="checkbox" checked={show} onChange={(e) => setShow(e.target.checked)} className="h-4 w-4 accent-[rgb(var(--primary))]" />Show password</label>
      <div>
        <div className="flex items-start gap-3">
          <input id="f-acceptTerms" type="checkbox" name="acceptTerms" className="mt-0.5 h-4 w-4 rounded border-line accent-[rgb(var(--primary))]" aria-describedby={firstError(state, "acceptTerms") ? "f-acceptTerms-error" : undefined} />
          <label htmlFor="f-acceptTerms" className="text-sm text-ink">
            I agree to the <Link href="/terms" target="_blank">Terms</Link> and <Link href="/guidelines" target="_blank">Community Guidelines</Link>, and have read the <Link href="/privacy" target="_blank">Privacy Policy</Link>.
          </label>
        </div>
        {firstError(state, "acceptTerms") ? <p id="f-acceptTerms-error" className="mt-1 text-xs font-medium text-danger">{firstError(state, "acceptTerms")}</p> : null}
      </div>
      <SubmitButton className="w-full" pendingLabel="Creating account…">Create account</SubmitButton>
    </form>
  );
}
