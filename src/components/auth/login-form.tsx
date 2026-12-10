"use client";

import * as React from "react";
import Link from "next/link";
import { useActionState } from "react";
import { signInAction } from "@/app/(auth)/actions";
import { Mail, ArrowRight } from "lucide-react";
import { TextField } from "@/components/ui/fields";
import { PasswordInput } from "./password-input";
import { SubmitButton } from "@/components/forms/submit-button";
import { FormMessage, firstError, valueOf } from "@/components/forms/form-message";
import { idleState } from "@/lib/types";
import { ResendVerification } from "./resend-verification";

export function LoginForm({ next }: { next?: string }) {
  const [state, action] = useActionState(signInAction, idleState);
  return (
    <div className="space-y-5">
      <form action={action} className="space-y-5" noValidate>
        {next ? <input type="hidden" name="next" value={next} /> : null}
        <FormMessage state={state} />
        <TextField label="Email Address" name="email" type="email" autoComplete="email" required icon={<Mail />} placeholder="you@example.com"
          defaultValue={valueOf(state, "email")} error={firstError(state, "email")} />
        <PasswordInput label="Password" name="password" autoComplete="current-password" required placeholder="Your password"
          error={firstError(state, "password")} />
        <div className="flex justify-end">
          <Link href="/forgot-password" className="-mt-2 text-sm font-medium">Forgot your password?</Link>
        </div>
        <SubmitButton className="h-14 w-full rounded-2xl text-base" pendingLabel="Signing in…">Sign In<ArrowRight className="h-5 w-5" aria-hidden="true" /></SubmitButton>
      </form>
      {state.hint === "needs_verification" ? <ResendVerification email={valueOf(state, "email")} /> : null}
    </div>
  );
}
