"use server";

import { after } from "next/server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { requireActiveProfile, requireStaff } from "@/lib/auth/session";
import { rateLimit } from "@/lib/rate-limit";
import { formDataToObject } from "@/lib/validation/common";
import {
  createCommunityReplySchema, createCommunityThreadSchema, communitySubscriptionSchema,
  moderateCommunityReplySchema, moderateCommunityThreadSchema, editCommunityThreadSchema,
  editCommunityReplySchema, communityReportSchema,
} from "@/lib/validation/community";
import { dispatchNotificationEmails } from "@/lib/notifications/dispatch";

const threadUrl = (id: string) => "/community/" + id;

export async function createCommunityThreadAction(formData: FormData): Promise<void> {
  const profile = await requireActiveProfile();
  if (!(await rateLimit("community-thread:" + profile.id, 5, 3600))) redirect("/community?error=rate");
  const parsed = createCommunityThreadSchema.safeParse(formDataToObject(formData));
  if (!parsed.success) redirect("/community?error=invalid");
  const supabase = await createClient();
  const { data, error } = await supabase.from("community_threads").insert({
    author_id: profile.id, category: parsed.data.category, title: parsed.data.title, body: parsed.data.body,
    ...(parsed.data.startupId ? { startup_id: parsed.data.startupId } : {}),
  }).select("id").single();
  if (error || !data) redirect("/community?error=submit");
  revalidatePath("/community");
  redirect(threadUrl(data.id));
}

export async function createCommunityReplyAction(formData: FormData): Promise<void> {
  const profile = await requireActiveProfile();
  const parsed = createCommunityReplySchema.safeParse(formDataToObject(formData));
  if (!parsed.success) redirect("/community?error=invalid");
  const id = parsed.data.threadId;
  if (!(await rateLimit("community-reply:" + profile.id, 20, 3600))) redirect(threadUrl(id) + "?error=rate#replies");
  const supabase = await createClient();
  const { error } = await supabase.from("community_replies").insert({
    thread_id: id, parent_id: parsed.data.parentId ?? null, author_id: profile.id, body: parsed.data.body,
  });
  if (error) redirect(threadUrl(id) + "?error=reply#replies");
  revalidatePath("/community");
  revalidatePath(threadUrl(id));
  after(() => dispatchNotificationEmails().catch(() => undefined));
  redirect(threadUrl(id) + "#replies");
}

export async function editCommunityThreadAction(formData: FormData): Promise<void> {
  const profile = await requireActiveProfile();
  const parsed = editCommunityThreadSchema.safeParse(formDataToObject(formData));
  if (!parsed.success) redirect("/community?error=invalid");
  const supabase = await createClient();
  const { threadId, ...updates } = parsed.data;
  const { error } = await supabase.from("community_threads").update(updates).eq("id", threadId).eq("author_id", profile.id);
  if (error) redirect(threadUrl(threadId) + "?error=edit");
  revalidatePath("/community");
  revalidatePath(threadUrl(threadId));
  redirect(threadUrl(threadId));
}

export async function deleteCommunityThreadAction(formData: FormData): Promise<void> {
  const profile = await requireActiveProfile();
  const id = String(formData.get("threadId") ?? "");
  const supabase = await createClient();
  const { error } = await supabase.from("community_threads").delete().eq("id", id).eq("author_id", profile.id);
  if (error) redirect(threadUrl(id) + "?error=delete");
  revalidatePath("/community");
  redirect("/community");
}

export async function editCommunityReplyAction(formData: FormData): Promise<void> {
  const profile = await requireActiveProfile();
  const parsed = editCommunityReplySchema.safeParse(formDataToObject(formData));
  if (!parsed.success) redirect("/community?error=invalid");
  const supabase = await createClient();
  const { data, error } = await supabase.from("community_replies").update({ body: parsed.data.body })
    .eq("id", parsed.data.replyId).eq("author_id", profile.id).select("thread_id").maybeSingle();
  if (error || !data) redirect("/community?error=edit");
  revalidatePath(threadUrl(data.thread_id));
  redirect(threadUrl(data.thread_id) + "#reply-" + parsed.data.replyId);
}

export async function deleteCommunityReplyAction(formData: FormData): Promise<void> {
  const profile = await requireActiveProfile();
  const replyId = String(formData.get("replyId") ?? "");
  const threadId = String(formData.get("threadId") ?? "");
  const supabase = await createClient();
  const { error } = await supabase.from("community_replies").delete().eq("id", replyId).eq("author_id", profile.id);
  if (error) redirect(threadUrl(threadId) + "?error=delete#replies");
  revalidatePath(threadUrl(threadId));
  redirect(threadUrl(threadId) + "#replies");
}

export async function reportCommunityContentAction(formData: FormData): Promise<void> {
  const profile = await requireActiveProfile();
  const parsed = communityReportSchema.safeParse(formDataToObject(formData));
  if (!parsed.success) redirect("/community?error=report");
  if (!(await rateLimit("community-report:" + profile.id, 10, 3600))) redirect("/community?error=rate");
  const supabase = await createClient();
  const { error } = await supabase.from("reports").insert({
    reporter_id: profile.id, target_type: parsed.data.targetType, target_id: parsed.data.targetId,
    reason: parsed.data.reason, details: parsed.data.details || null,
  });
  if (error) redirect("/community?error=report");
  revalidatePath("/admin/reports");
  redirect(parsed.data.targetType === "community_thread" ? threadUrl(parsed.data.targetId) + "?reported=1" : "/community?reported=1");
}

export async function toggleCommunitySubscriptionAction(formData: FormData): Promise<void> {
  const profile = await requireActiveProfile();
  const parsed = communitySubscriptionSchema.safeParse(formDataToObject(formData));
  if (!parsed.success) redirect("/community");
  const supabase = await createClient();
  const { data: existing } = await supabase.from("community_thread_subscriptions").select("thread_id")
    .eq("thread_id", parsed.data.threadId).eq("user_id", profile.id).maybeSingle();
  if (existing) {
    await supabase.from("community_thread_subscriptions").delete().eq("thread_id", parsed.data.threadId).eq("user_id", profile.id);
  } else {
    await supabase.from("community_thread_subscriptions").insert({ thread_id: parsed.data.threadId, user_id: profile.id });
  }
  revalidatePath(threadUrl(parsed.data.threadId));
  redirect(threadUrl(parsed.data.threadId));
}

export async function moderateCommunityThreadAction(formData: FormData): Promise<void> {
  await requireStaff();
  const parsed = moderateCommunityThreadSchema.safeParse(formDataToObject(formData));
  if (!parsed.success) redirect("/admin/community?error=invalid");
  const supabase = await createClient();
  const { error } = await supabase.from("community_threads").update({ status: parsed.data.status }).eq("id", parsed.data.threadId);
  if (error) redirect("/admin/community?error=save");
  revalidatePath("/admin/community");
  revalidatePath("/community");
  revalidatePath(threadUrl(parsed.data.threadId));
}

export async function lockCommunityThreadAction(formData: FormData): Promise<void> {
  await requireStaff();
  const id = String(formData.get("threadId") ?? "");
  const locked = String(formData.get("locked") ?? "") === "true";
  const supabase = await createClient();
  const { error } = await supabase.rpc("set_community_thread_lock", { p_thread: id, p_locked: locked });
  if (error) redirect("/admin/community?error=lock");
  revalidatePath("/admin/community");
  revalidatePath(threadUrl(id));
}

export async function moderateCommunityReplyAction(formData: FormData): Promise<void> {
  await requireStaff();
  const parsed = moderateCommunityReplySchema.safeParse(formDataToObject(formData));
  if (!parsed.success) redirect("/admin/community?error=invalid");
  const supabase = await createClient();
  const { data, error } = await supabase.from("community_replies").update({ status: parsed.data.status })
    .eq("id", parsed.data.replyId).select("thread_id").maybeSingle();
  if (error || !data) redirect("/admin/community?error=save");
  revalidatePath("/admin/community");
  revalidatePath("/community");
  revalidatePath(threadUrl(data.thread_id));
}
