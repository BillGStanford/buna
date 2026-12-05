"use server";

import { revalidatePath } from "next/cache";
import { requireActiveProfile } from "@/lib/auth/session";
import { canEditStartup } from "@/lib/permissions";
import { getManagedStartup } from "@/lib/startups/queries";
import { createClient } from "@/lib/supabase/server";
import { OPERATING_STATUSES } from "@/lib/startups/operating";
import { uuidField } from "@/lib/validation/startup";

export async function setOperatingStatusAction(formData: FormData): Promise<void> {
  const profile = await requireActiveProfile();
  const id = uuidField.safeParse(formData.get("startupId"));
  const raw = String(formData.get("operatingStatus") ?? "");
  if (!id.success || (raw && !OPERATING_STATUSES.some((s) => s.value === raw))) return;
  const managed = await getManagedStartup(id.data, profile.id);
  if (!managed || !canEditStartup(managed.role)) return;
  const supabase = await createClient();
  const { error } = await supabase.from("startups").update({ operating_status: raw || null }).eq("id", id.data);
  if (error) throw error;
  revalidatePath(`/dashboard/startup/${id.data}`);
  revalidatePath(`/startups/${managed.startup.slug}`);
}
