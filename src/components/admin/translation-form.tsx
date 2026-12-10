"use client";

import * as React from "react";
import { useActionState } from "react";
import { saveTranslationAction } from "@/app/admin/translations/actions";
import { FormMessage } from "@/components/forms/form-message";
import { SubmitButton } from "@/components/forms/submit-button";
import { useToast } from "@/components/ui/toast";
import { idleState } from "@/lib/types";

/** Edit one English → Amharic pair. Saving marks it reviewed, so it is never replaced by machine translation. */
export function TranslationForm({ source, translated, reviewed }: { source?: string; translated?: string; reviewed?: boolean }) {
  const [state, action] = useActionState(saveTranslationAction, idleState);
  const { toast } = useToast();
  const id = React.useId();
  React.useEffect(() => { if (state.status === "success" && state.message) toast(state.message); }, [state, toast]);
  const isNew = source === undefined;
  return (
    <form action={action} className="grid gap-2" noValidate>
      {state.status === "error" ? <FormMessage state={state} /> : null}
      {isNew ? (
        <label htmlFor={`${id}-src`} className="grid gap-1 text-sm font-medium">English (exactly as shown on the site)
          <input id={`${id}-src`} name="source" required maxLength={2000} className="rounded-md border border-line bg-surface px-3 py-2 text-sm font-normal" />
        </label>
      ) : <input type="hidden" name="source" value={source} />}
      <label htmlFor={`${id}-am`} className="grid gap-1 text-sm font-medium">{isNew ? "Amharic" : <span className="sr-only">Amharic</span>}
        <textarea id={`${id}-am`} name="translated" lang="am" required maxLength={4000} rows={Math.min(6, Math.max(1, Math.ceil((translated?.length ?? 0) / 70)))} defaultValue={translated ?? ""}
          className="rounded-md border border-line bg-surface px-3 py-2 text-sm font-normal leading-relaxed" />
      </label>
      <div><SubmitButton size="sm" variant={isNew ? "primary" : "secondary"} pendingLabel="Saving…">{isNew ? "Add translation" : reviewed ? "Save" : "Approve / save"}</SubmitButton></div>
    </form>
  );
}
