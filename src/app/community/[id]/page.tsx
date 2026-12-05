import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getProfile } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { buttonStyles } from "@/components/ui/button";
import { SelectField, TextAreaField, TextField } from "@/components/ui/fields";
import { COMMUNITY_CATEGORIES, communityCategoryLabel } from "@/lib/community/constants";
import { getCommunityThread, type CommunityReply } from "@/lib/community/queries";
import {
  createCommunityReplyAction, toggleCommunitySubscriptionAction, editCommunityThreadAction,
  deleteCommunityThreadAction, editCommunityReplyAction, deleteCommunityReplyAction, reportCommunityContentAction,
} from "../actions";

export const metadata: Metadata = { title: "Discussion" };

type ReplyNode = CommunityReply & { children: ReplyNode[] };
function buildReplyTree(replies: CommunityReply[]) {
  const nodes = new Map<string, ReplyNode>();
  replies.forEach((reply) => nodes.set(reply.id, { ...reply, children: [] }));
  const roots: ReplyNode[] = [];
  nodes.forEach((node) => {
    const parent = node.parent_id ? nodes.get(node.parent_id) : null;
    if (parent) parent.children.push(node);
    else roots.push(node);
  });
  return roots;
}

function ReplyCard({ reply, profileId, threadId, depth = 0 }: { reply: ReplyNode; profileId?: string; threadId: string; depth?: number }) {
  const own = profileId === reply.author_id;
  return <li id={"reply-" + reply.id} className={"scroll-mt-24 rounded-xl border border-line bg-surface p-4 " + (depth ? "ml-4 sm:ml-8" : "")}>
    <div className="flex flex-wrap items-center justify-between gap-2">
      <p className="text-sm font-semibold"><Link href={reply.author ? "/users/" + reply.author.username : "/founders"} className="text-ink underline">{reply.author?.display_name || "Buna member"}</Link> <span className="font-normal text-muted">· {new Date(reply.created_at).toLocaleString()}</span></p>
      <div className="flex gap-3 text-xs">
        {own ? <details><summary className="cursor-pointer text-primary">Edit</summary><form action={editCommunityReplyAction} className="mt-2 w-64 space-y-2 rounded-lg border border-line bg-surface p-3">
          <input type="hidden" name="replyId" value={reply.id} />
          <TextAreaField label="Edit reply" name="body" defaultValue={reply.body} required maxLength={3000} rows={4} />
          <button className={buttonStyles("primary", "sm")}>Save changes</button>
        </form></details> : null}
        {own ? <form action={deleteCommunityReplyAction}><input type="hidden" name="replyId" value={reply.id} /><input type="hidden" name="threadId" value={threadId} /><button className="text-danger">Delete</button></form> : null}
        {!own && profileId ? <details><summary className="cursor-pointer text-muted">Report</summary><form action={reportCommunityContentAction} className="mt-2 w-64 space-y-2 rounded-lg border border-line bg-surface p-3">
          <input type="hidden" name="targetId" value={reply.id} /><input type="hidden" name="targetType" value="community_reply" />
          <SelectField label="Reason" name="reason" required><option value="spam">Spam</option><option value="impersonation">Impersonation</option><option value="misleading">Misleading</option><option value="abusive">Abusive</option><option value="illegal">Illegal</option><option value="other">Other</option></SelectField>
          <TextAreaField label="Details (optional)" name="details" maxLength={1000} rows={2} />
          <button className={buttonStyles("secondary", "sm")}>Submit report</button>
        </form></details> : null}
      </div>
    </div>
    <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed">{reply.body}</p>
    {profileId ? <details className="mt-3">
      <summary className="cursor-pointer text-xs font-semibold text-primary">Reply to this</summary>
      <form action={createCommunityReplyAction} className="mt-2 space-y-2">
        <input type="hidden" name="threadId" value={threadId} /><input type="hidden" name="parentId" value={reply.id} />
        <TextAreaField label="Your reply" name="body" required maxLength={3000} rows={3} placeholder="Continue this conversation..." />
        <button className={buttonStyles("secondary", "sm")}>Post nested reply</button>
      </form>
    </details> : null}
    {reply.children.length ? <ol className="mt-4 space-y-3">{reply.children.map((child) => <ReplyCard key={child.id} reply={child} profileId={profileId} threadId={threadId} depth={depth + 1} />)}</ol> : null}
  </li>;
}

export default async function CommunityThreadPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ error?: string; reported?: string }> }) {
  const [{ id }, profile, query] = await Promise.all([params, getProfile(), searchParams]);
  const result = await getCommunityThread(id);
  if (!result || result.thread.status !== "published") notFound();
  const { thread, replies } = result;
  const supabase = await createClient();
  const { data: subscription } = profile ? await supabase.from("community_thread_subscriptions").select("thread_id").eq("thread_id", id).eq("user_id", profile.id).maybeSingle() : { data: null };
  const { data: link } = await supabase.from("community_threads").select("startup:startups(slug, name)").eq("id", id).maybeSingle();
  const about = (Array.isArray(link?.startup) ? link?.startup[0] : link?.startup) as { slug: string; name: string } | null | undefined;
  const category = COMMUNITY_CATEGORIES.find((item) => item.value === thread.category);
  const isOwner = profile?.id === thread.author_id;
  const isStaff = profile?.role === "admin" || profile?.role === "moderator";
  const tree = buildReplyTree(replies);

  return <article className="container-page max-w-4xl space-y-6 py-8 sm:py-10">
    <p className="text-sm"><Link href="/community" className="underline">Community</Link> / {category?.label ?? "Discussion"}</p>
    <header className="space-y-3 rounded-2xl border border-line bg-surface p-5 sm:p-7">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <span className="inline-flex rounded-full bg-primary-pale px-3 py-1 text-xs font-semibold text-primary-deep">{communityCategoryLabel(thread.category)}</span>
        {thread.is_locked ? <span className="rounded-full border border-line px-3 py-1 text-xs text-muted">Locked by moderators</span> : null}
      </div>
      <h1 className="text-2xl font-bold sm:text-3xl">{thread.title}</h1>
      {about ? <p className="text-sm">About <Link href={"/startups/" + about.slug} className="font-semibold">{about.name}</Link></p> : null}
      <p className="text-sm text-muted">Started by <Link href={thread.author ? "/users/" + thread.author.username : "/founders"} className="font-medium underline">{thread.author?.display_name || "Buna member"}</Link> · <time dateTime={thread.created_at}>{new Date(thread.created_at).toLocaleString()}</time></p>
      <div className="whitespace-pre-wrap leading-relaxed">{thread.body}</div>
      <div className="flex flex-wrap items-center gap-3 border-t border-line pt-4">
        {profile ? <form action={toggleCommunitySubscriptionAction}><input type="hidden" name="threadId" value={id} /><button className={buttonStyles("secondary", "sm")}>{subscription ? "Following · Turn notifications off" : "Follow discussion"}</button></form> : <Link className="text-sm underline" href={"/login?next=" + encodeURIComponent("/community/" + id)}>Sign in to follow</Link>}
        <span className="text-xs text-muted">{thread.reply_count} replies</span>
        {isOwner ? <details><summary className="cursor-pointer text-sm text-primary">Edit discussion</summary><form action={editCommunityThreadAction} className="mt-3 w-full max-w-xl space-y-3 rounded-lg border border-line p-4">
          <input type="hidden" name="threadId" value={id} />
          <SelectField label="Category" name="category" defaultValue={thread.category}>{COMMUNITY_CATEGORIES.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}</SelectField>
          <TextField label="Title" name="title" defaultValue={thread.title} required maxLength={140} />
          <TextAreaField label="Details" name="body" defaultValue={thread.body} required minLength={20} maxLength={5000} rows={5} />
          <button className={buttonStyles("primary", "sm")}>Save changes</button>
        </form></details> : null}
        {isOwner ? <form action={deleteCommunityThreadAction}><input type="hidden" name="threadId" value={id} /><button className="text-sm text-danger">Delete discussion</button></form> : null}
        {!isOwner && profile ? <details><summary className="cursor-pointer text-sm text-muted">Report discussion</summary><form action={reportCommunityContentAction} className="mt-3 w-full max-w-sm space-y-2 rounded-lg border border-line p-4">
          <input type="hidden" name="targetId" value={id} /><input type="hidden" name="targetType" value="community_thread" />
          <SelectField label="Reason" name="reason" required><option value="spam">Spam</option><option value="impersonation">Impersonation</option><option value="misleading">Misleading</option><option value="abusive">Abusive</option><option value="illegal">Illegal</option><option value="other">Other</option></SelectField>
          <TextAreaField label="Details (optional)" name="details" maxLength={1000} rows={2} />
          <button className={buttonStyles("secondary", "sm")}>Submit report</button>
        </form></details> : null}
        {isStaff ? <span className="text-xs text-muted">Moderator tools: <Link href="/admin/community" className="underline">open moderation</Link></span> : null}
      </div>
    </header>

    {query.reported ? <p role="status" className="rounded-lg bg-primary-pale p-3 text-sm text-primary-deep">Thank you. Your report has been sent to the moderation team.</p> : null}
    {query.error ? <p role="alert" className="rounded-lg bg-primary-pale p-3 text-sm text-danger">That action could not be completed. Please check your permissions and try again.</p> : null}

    <section id="replies" className="scroll-mt-24 space-y-4">
      <div className="flex items-center justify-between"><h2 className="text-xl font-bold">Conversation ({replies.length})</h2><span className="text-xs text-muted">Replies to replies are grouped together</span></div>
      {tree.length ? <ol className="space-y-3">{tree.map((reply) => <ReplyCard key={reply.id} reply={reply} profileId={profile?.id} threadId={id} />)}</ol> : <p className="rounded-xl border border-dashed border-line p-6 text-sm text-muted">No replies yet. Start the conversation.</p>}
    </section>
    <section className="rounded-2xl border border-line bg-surface p-5 sm:p-7">
      <h2 className="text-lg font-bold">Join the discussion</h2>
      {thread.is_locked ? <p className="mt-2 text-sm text-muted">A moderator has locked this discussion. Existing replies remain available to read.</p> : profile ? <form action={createCommunityReplyAction} className="mt-3 space-y-3">
        <input type="hidden" name="threadId" value={id} />
        <TextAreaField label="Your reply" name="body" required maxLength={3000} rows={5} placeholder="Share practical experience, steps, or a thoughtful question. Mention someone with @username." />
        <button className={buttonStyles("primary", "md")}>Post reply</button>
      </form> : <p className="mt-2 text-sm"><Link href={"/login?next=" + encodeURIComponent("/community/" + id)} className="underline">Sign in</Link> to reply.</p>}
    </section>
  </article>;
}
