"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth/session";
import { createAdminClient } from "@/lib/supabase/admin";
import { writeAuditLog } from "@/lib/audit";
import { normalizeSource, isTranslatable } from "@/lib/i18n/text";
import { forgetCachedTranslation, sourceHash } from "@/lib/i18n/server";
import type { ActionState } from "@/lib/types";

const saveSchema = z.object({
  source: z.string().transform(normalizeSource).refine((s) => s.length > 0 && s.length <= 2000, "Enter the English text."),
  translated: z.string().trim().min(1, "Enter the Amharic text.").max(4000),
});

/** Create or correct one translation. Saved rows are marked reviewed and are never overwritten by machine translation. */
export async function saveTranslationAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const staff = await requireAdmin();
  const parsed = saveSchema.safeParse({ source: String(formData.get("source") ?? ""), translated: String(formData.get("translated") ?? "") });
  if (!parsed.success) return { status: "error", message: parsed.error.issues[0]?.message ?? "Check the translation." };
  const { source, translated } = parsed.data;
  if (!isTranslatable(source)) return { status: "error", message: "That text is never translated (numbers, links, codes or Amharic already)." };
  const hash = sourceHash(source);
  const admin = createAdminClient();
  const { error } = await admin.from("site_translations").upsert(
    { source_hash: hash, lang: "am", source, translated, provider: "manual", reviewed: true, reviewed_by: staff.id, updated_at: new Date().toISOString() },
    { onConflict: "source_hash,lang" },
  );
  if (error) return { status: "error", message: "We couldn’t save the translation." };
  forgetCachedTranslation(source);
  await writeAuditLog({ actorId: staff.id, action: "translation.save", entityType: "site_translation", entityId: hash.slice(0, 32), metadata: { lang: "am", source: source.slice(0, 200) } });
  revalidatePath("/admin/translations");
  return { status: "success", message: "Translation saved." };
}

/** Delete a machine translation so it is translated again on next view (e.g. after improving context). */
export async function deleteTranslationAction(formData: FormData): Promise<void> {
  const staff = await requireAdmin();
  const hash = String(formData.get("hash") ?? "");
  if (!/^[0-9a-f]{64}$/.test(hash)) return;
  const admin = createAdminClient();
  const { data } = await admin.from("site_translations").delete().eq("source_hash", hash).eq("lang", "am").select("source").maybeSingle();
  if (data?.source) forgetCachedTranslation(data.source);
  await writeAuditLog({ actorId: staff.id, action: "translation.delete", entityType: "site_translation", entityId: hash.slice(0, 32), metadata: { lang: "am" } });
  revalidatePath("/admin/translations");
}
