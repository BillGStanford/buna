"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireActiveProfile } from "@/lib/auth/session";
import { createLogger } from "@/lib/logger";
import { nextStep, setupHref, SETUP_STEPS, type SetupStep } from "@/lib/onboarding/setup-steps";
import { canEditStartup } from "@/lib/permissions";
import { rateLimit } from "@/lib/rate-limit";
import { slugCandidate } from "@/lib/slug";
import { getManagedStartup } from "@/lib/startups/queries";
import { createClient } from "@/lib/supabase/server";
import type { ActionState } from "@/lib/types";
import { updateStartupSchema, uuidField } from "@/lib/validation/startup";
import { toSetupData } from "./data";

const log = createLogger("guided-setup");
const shape = updateStartupSchema.shape;

/** form field → [schema, database column] for each step. */
const FIELDS = {
  name: { name: [shape.name, "name"] },
  tagline: { tagline: [shape.tagline, "tagline"] },
  category: { categoryId: [shape.categoryId, "category_id"] },
  location: { country: [shape.country, "country"], city: [shape.city, "city"] },
  founded: { foundedYear: [shape.foundedYear, "founded_year"] },
  tags: { tags: [shape.tags, "tags"] },
  logo: {},
  about: { description: [shape.description, "description"] },
  extras: { websiteUrl: [shape.websiteUrl, "website_url"], stage: [shape.stage, "stage"] },
  problem: { problemStatement: [shape.problemStatement, "problem_statement"], solution: [shape.solution, "solution"] },
} as const;

export async function saveSetupStepAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const profile = await requireActiveProfile();
  const step = String(formData.get("step") ?? "") as Exclude<SetupStep, "done">;
  if (!SETUP_STEPS.some((s) => s.key === step)) return { status: "error", message: "Refresh the page and try again." };

  const patch: Record<string, unknown> = {};
  const values: Record<string, string> = {};
  for (const [field, [schema, column]] of Object.entries(FIELDS[step]) as [string, [(typeof shape)[keyof typeof shape], string]][]) {
    const raw = String(formData.get(field) ?? "");
    values[field] = raw;
    if (step === "founded" && !raw.trim()) return { status: "error", message: "Enter the year your company was founded.", values };
    const parsed = schema.safeParse(raw);
    if (!parsed.success) return { status: "error", message: parsed.error.issues[0]?.message ?? "Check your answer.", values };
    patch[column] = parsed.data;
  }

  const supabase = await createClient();
  const rawId = String(formData.get("startupId") ?? "");
  let id = rawId;
  if (!rawId) {
    if (step !== "name") redirect("/onboarding/startup");
    if (!(await rateLimit(`startup:create:${profile.id}`, 10, 86400))) return { status: "error", message: "You’ve created several startups today. Please try again tomorrow.", values };
    id = "";
    for (let attempt = 0; attempt < 8 && !id; attempt++) {
      const { data, error } = await supabase.from("startups")
        .insert({ name: patch.name, slug: slugCandidate(String(patch.name), attempt), created_by: profile.id }).select("id").single();
      if (data) id = data.id as string;
      else if (error?.code !== "23505") {
        log.error("create startup failed", error, { code: error?.code });
        return { status: "error", message: "We couldn’t create your company. Please try again.", values };
      }
    }
    if (!id) return { status: "error", message: "Try a more distinctive name; its web address is taken.", values };
    if (!profile.onboarding_completed_at) {
      await supabase.from("profiles").update({ onboarding_completed_at: new Date().toISOString() }).eq("id", profile.id);
    }
  }
  if (!uuidField.safeParse(id).success) return { status: "error", message: "Refresh the page and try again." };

  const managed = await getManagedStartup(id, profile.id);
  if (!managed || !canEditStartup(managed.role)) return { status: "error", message: "You don’t have access to change this company." };
  if (rawId && Object.keys(patch).length) {
    const { error } = await supabase.from("startups").update(patch).eq("id", id);
    if (error) {
      log.error("saving setup step failed", error, { code: error.code, step });
      return { status: "error", message: "We couldn’t save that. Please try again.", values };
    }
  }
  revalidatePath(`/dashboard/startup/${id}`, "layout");
  revalidatePath(`/startups/${managed.startup.slug}`);
  if (formData.get("later")) redirect(`/dashboard/startup/${id}`);
  const fresh = await getManagedStartup(id, profile.id);
  const fix = formData.get("fix") === "1";
  redirect(setupHref(id, nextStep(step, toSetupData((fresh ?? managed).startup), fix), fix));
}
