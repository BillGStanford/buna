"use client";

import * as React from "react";
import { Eye, EyeOff, Lock } from "lucide-react";
import { TextField } from "@/components/ui/fields";

/** Large password field with lock icon and show/hide eye toggle (signup mockup). */
export function PasswordInput(props: Omit<React.ComponentProps<typeof TextField>, "type" | "icon" | "trailing">) {
  const [show, setShow] = React.useState(false);
  return (
    <TextField {...props} type={show ? "text" : "password"} icon={<Lock />}
      trailing={
        <button type="button" onClick={() => setShow((s) => !s)} aria-pressed={show} aria-label={show ? "Hide password" : "Show password"}
          className="flex h-9 w-9 items-center justify-center rounded-lg text-muted hover:bg-primary-pale hover:text-ink">
          {show ? <EyeOff className="h-5 w-5" aria-hidden="true" /> : <Eye className="h-5 w-5" aria-hidden="true" />}
        </button>
      } />
  );
}
