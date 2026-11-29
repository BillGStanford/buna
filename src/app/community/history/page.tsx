import type { Metadata } from "next";
import Link from "next/link";
import { getProfile } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Your community history", robots: { index: false } };

export default async function CommunityHistoryPage() {
  const profile = await getProfile();
  if (!profile) return <main className="container-page py-12"><h1 className="text-2xl font-bold">Your discussion history</h1><p className="mt-2 text-sm text-muted"><Link href="/login?next=%2Fcommunity%2Fhistory" className="underline">Sign in</Link> to see your discussions and replies.</p></main>;
  const supabase = await createClient();
  const [{ data: threads, error: threadError }, { data: replies, error: replyError }, { data: follows, error: followError }] = await Promise.all([
    supabase.from("community_threads").select("id, title, category, status, created_at").eq("author_id", profile.id).order("created_at", { ascending: false }).limit(100),
    supabase.from("community_replies").select("id, thread_id, body, status, created_at").eq("author_id", profile.id).order("created_at", { ascending: false }).limit(100),
    supabase.from("community_thread_subscriptions").select("thread_id, created_at").eq("user_id", profile.id).order("created_at", { ascending: false }).limit(100),
  ]);
  if (threadError) throw threadError;
  if (replyError) throw replyError;\n  if (followError) throw followError;
  const ids = [...new Set([...(replies ?? []).map((reply) => reply.thread_id), ...(follows ?? []).map((follow) => follow.thread_id)])];
  const { data: parentThreads } = ids.length ? await supabase.from("community_threads").select("id, title, status").in("id", ids) : { data: [] };
  const parents = new Map((parentThreads ?? []).map((thread) => [thread.id, thread]));

  return <main className="container-page max-w-4xl space-y-7 py-9">
    <p className="text-sm"><Link href="/community" className="underline">Community</Link></p>
    <header><h1 className="text-2xl font-bold">Your discussion history</h1><p className="mt-1 text-sm text-muted">Every discussion you started and every reply you contributed.</p></header>
    <section className="space-y-3">
      <h2 className="text-lg font-semibold">Discussions you started ({threads?.length ?? 0})</h2>
      {threads?.length ? <ul className="space-y-2">{threads.map((thread) => <li key={thread.id} className="rounded-lg border border-line bg-surface p-4">
        <div className="flex flex-wrap justify-between gap-2"><Link href={"/community/" + thread.id} className="font-semibold text-ink hover:text-primary">{thread.title}</Link><span className="text-xs text-muted">{thread.status}</span></div>
        <p className="mt-1 text-xs text-muted">{thread.category} · {new Date(thread.created_at).toLocaleString()}</p>
      </li>)}</ul> : <p className="rounded-lg border border-dashed border-line p-4 text-sm text-muted">You have not started a discussion yet.</p>}
    </section>
    <section className="space-y-3">
      <h2 className="text-lg font-semibold">Your replies ({replies?.length ?? 0})</h2>
      {replies?.length ? <ul className="space-y-2">{replies.map((reply) => <li key={reply.id} className="rounded-lg border border-line bg-surface p-4">
        <p className="text-xs text-muted">In <Link href={"/community/" + reply.thread_id + "#reply-" + reply.id} className="font-semibold text-primary">{parents.get(reply.thread_id)?.title ?? "Discussion"}</Link> · {new Date(reply.created_at).toLocaleString()}</p>
        <p className="mt-2 line-clamp-3 whitespace-pre-wrap text-sm">{reply.body}</p>
        {reply.status !== "published" || parents.get(reply.thread_id)?.status !== "published" ? <p className="mt-2 text-xs text-muted">This content is not currently public.</p> : null}
      </li>)}</ul> : <p className="rounded-lg border border-dashed border-line p-4 text-sm text-muted">You have not replied to a discussion yet.</p>}
    </section>
  </main>;
}
