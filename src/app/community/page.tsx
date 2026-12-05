import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { getProfile } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { buttonStyles } from "@/components/ui/button";
import { SelectField, TextAreaField, TextField } from "@/components/ui/fields";
import { COMMUNITY_CATEGORIES, communityCategoryLabel } from "@/lib/community/constants";
import { listCommunityThreads } from "@/lib/community/queries";
import { createCommunityThreadAction } from "./actions";

export const metadata: Metadata = {
  title: "Community discussions",
  description: "Talk with founders, builders and investors across Ethiopia and Africa.",
};

export default async function CommunityPage({ searchParams }: { searchParams: Promise<{ category?: string; error?: string; sort?: string; q?: string; startup?: string }> }) {
  const [{ category, error, sort: rawSort, q = "", startup }, profile] = await Promise.all([searchParams, getProfile()]);
  const sort = rawSort === "trending" || rawSort === "relevant" || rawSort === "active" ? rawSort : "latest";
  const [threads, trending] = await Promise.all([
    listCommunityThreads(category, sort, q),
    listCommunityThreads(undefined, "trending"),
  ]);
  const supabase = await createClient();
  const { data: about } = startup && /^[a-z0-9-]{3,60}$/.test(startup) ? await supabase.from("startups").select("id, name").eq("slug", startup).eq("status", "published").maybeSingle() : { data: null };
  const categories = await Promise.all(COMMUNITY_CATEGORIES.map(async (item) => {
    const { count } = await supabase.from("community_threads").select("id", { count: "exact", head: true }).eq("status", "published").eq("category", item.value);
    return { ...item, count: count ?? 0 };
  }));
  const errorText = error === "rate" ? "Please wait before starting another discussion." : error === "invalid" ? "Check the title, category and details." : "The discussion could not be posted. Please try again.";
  const queryHref = (nextSort: string) => "/community?" + new URLSearchParams({ ...(category ? { category } : {}), ...(q ? { q } : {}), sort: nextSort }).toString();

  return <div className="container-page py-7 sm:py-9">
    <header className="overflow-hidden rounded-2xl border border-line bg-surface">
      <div className="h-2 bg-primary" />
      <div className="flex flex-wrap items-center justify-between gap-4 px-5 py-5 sm:px-7">
        <div>
          <p className="inline-flex rounded-md bg-primary-pale px-2 py-1 text-xs font-semibold text-primary-deep"># community</p>
          <h1 className="mt-2 text-2xl font-bold sm:text-3xl">Community discussions</h1>
          <p className="mt-1 text-sm text-muted">A place to ask, answer, challenge ideas and build together.</p>
        </div>
        <Link href="#start-discussion" className={buttonStyles("primary", "md")}>Start a discussion</Link>
      </div>
    </header>

    <div className="mt-6 grid items-start gap-6 lg:grid-cols-[10.5rem_minmax(0,1fr)_15rem] xl:grid-cols-[11.5rem_minmax(0,1fr)_16rem]">
      <aside aria-label="Community navigation" className="space-y-5 lg:sticky lg:top-24">
        <Link href="#start-discussion" className={buttonStyles("primary", "md", "w-full")}>Create discussion</Link>
        <section className="border-b border-line pb-4">
          <h2 className="text-xs font-bold uppercase tracking-wide text-muted">Categories</h2>
          <nav className="mt-3 space-y-1" aria-label="Discussion categories">
            <Link href="/community" className={"block rounded-md px-2 py-2 text-sm no-underline " + (!category ? "bg-primary-pale font-semibold text-primary-deep" : "text-ink hover:bg-primary-pale/60")}>All discussions</Link>
            {categories.map((item) => <Link key={item.value} href={"/community?category=" + item.value} className={"flex items-center justify-between gap-2 rounded-md px-2 py-2 text-sm no-underline " + (category === item.value ? "bg-primary-pale font-semibold text-primary-deep" : "text-ink hover:bg-primary-pale/60")}>
              <span>{item.label}</span><span className="text-xs text-muted">{item.count}</span>
            </Link>)}
          </nav>
        </section>
        <section className="border-b border-line pb-4">
          <h2 className="text-xs font-bold uppercase tracking-wide text-muted">Community</h2>
          <nav className="mt-2 space-y-2 text-sm">
            <Link className="block text-ink hover:text-primary" href="/guidelines">Submission guidelines</Link>
            <Link className="block text-ink hover:text-primary" href="/community/history">Your discussion history</Link>
            <Link className="block text-ink hover:text-primary" href="/founders">Meet the founders</Link>
            <Link className="block text-ink hover:text-primary" href="/about">About Buna</Link>
          </nav>
        </section>
        <p className="text-xs leading-relaxed text-muted">Bring real questions, share what you have learned, and leave room for people to disagree respectfully.</p>
      </aside>

      <section aria-label="Discussion feed" className="min-w-0">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-semibold">{category ? communityCategoryLabel(category) : "All conversations"}</h2>
          <nav className="flex items-center gap-4 text-sm" aria-label="Sort discussions">
            <Link href={queryHref("relevant")} className={sort === "relevant" ? "font-bold text-ink" : "text-muted"}>Relevant</Link>
            <Link href={queryHref("latest")} className={sort === "latest" ? "font-bold text-ink" : "text-muted"}>Latest</Link>
            <Link href={queryHref("active")} className={sort === "active" ? "font-bold text-ink" : "text-muted"}>Recently active</Link>
            <Link href={queryHref("trending")} className={sort === "trending" ? "font-bold text-ink" : "text-muted"}>Trending</Link>
          </nav>
        </div>
        <form action="/community" method="get" className="mt-3 flex gap-2">
          {category ? <input type="hidden" name="category" value={category} /> : null}
          <input type="hidden" name="sort" value={sort} />
          <label className="sr-only" htmlFor="community-search">Search discussions</label>
          <input id="community-search" name="q" defaultValue={q} placeholder="Search discussions..." className="min-w-0 flex-1 rounded-lg border border-line bg-surface px-3 py-2 text-sm" />
          <button className={buttonStyles("secondary", "md")}>Search</button>
        </form>
        <div className="mt-4 space-y-3">
          {threads.length ? threads.map((thread) => <article key={thread.id} className="rounded-xl border border-line bg-surface p-4 transition hover:border-primary/40 sm:p-5">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted">
              <span className="rounded-full bg-primary-pale px-2 py-1 font-semibold text-primary-deep">{communityCategoryLabel(thread.category)}</span>
              <Link href={thread.author ? "/users/" + thread.author.username : "/founders"} className="inline-flex items-center gap-2 font-semibold text-ink hover:text-primary">{thread.author?.avatar_url ? <Image src={thread.author.avatar_url} alt="" width={26} height={26} unoptimized className="h-6 w-6 rounded-full object-cover" /> : <span aria-hidden="true" className="flex h-6 w-6 items-center justify-center rounded-full bg-primary-pale text-[10px] font-bold text-primary-deep">{(thread.author?.display_name || "B").slice(0, 1).toUpperCase()}</span>}{thread.author?.display_name || "Buna member"}</Link>
              <span>·</span><time dateTime={thread.created_at}>{new Date(thread.created_at).toLocaleDateString()}</time>
              {thread.is_locked ? <span className="rounded-full bg-surface-alt px-2 py-0.5">Locked</span> : null}
            </div>
            <h3 className="mt-2 text-base font-bold sm:text-lg"><Link href={"/community/" + thread.id} className="text-ink no-underline hover:text-primary">{thread.title}</Link></h3>
            <p className="mt-2 line-clamp-2 whitespace-pre-wrap text-sm leading-relaxed text-muted">{thread.body}</p>
            <div className="mt-4 flex items-center justify-between text-xs text-muted">
              <Link href={"/community/" + thread.id + "#replies"} className="font-medium text-ink hover:text-primary">{thread.reply_count} {thread.reply_count === 1 ? "reply" : "replies"} · Join conversation</Link>
              <span>{Math.max(1, Math.ceil(thread.body.length / 900))} min read</span>
            </div>
          </article>) : <div className="rounded-xl border border-dashed border-line p-8 text-center"><h3 className="font-semibold">No discussions found</h3><p className="mt-1 text-sm text-muted">Try another search or start the first conversation in this category.</p></div>}
        </div>
      </section>

      <aside aria-label="Trending discussions and community guidance" className="space-y-5">
        <section className="rounded-xl border border-line bg-surface p-4">
          <h2 className="text-sm font-bold"># trending discussions</h2>
          <div className="mt-3 space-y-4">
            {trending.slice(0, 5).map((thread) => <div key={thread.id}>
              <Link href={"/community/" + thread.id} className="text-sm font-medium leading-snug text-ink hover:text-primary">{thread.title}</Link>
              <p className="mt-1 text-xs text-muted">{thread.reply_count} {thread.reply_count === 1 ? "reply" : "replies"}</p>
            </div>)}
            {!trending.length ? <p className="text-xs text-muted">The first conversations will appear here.</p> : null}
          </div>
        </section>
        <section className="rounded-xl border border-line bg-primary-pale/50 p-4">
          <h2 className="text-sm font-bold">A better community starts here</h2>
          <p className="mt-2 text-xs leading-relaxed text-muted">Ask specific questions. Share practical experience. Credit other people’s work. Keep discussions useful to the wider founder community.</p>
          <Link href="/guidelines" className="mt-3 inline-block text-xs font-semibold underline">Read community guidelines</Link>
        </section>
      </aside>
    </div>

    <section id="start-discussion" className="mt-8 scroll-mt-24 rounded-2xl border border-line bg-surface p-5 sm:p-7">
      <div className="max-w-2xl">
        <p className="text-xs font-bold uppercase tracking-wide text-primary">Start a conversation</p>
        <h2 className="mt-1 text-xl font-bold">What are you working through?</h2>
        <p className="mt-1 text-sm text-muted">Give the community enough context to respond with something useful.</p>
        {profile ? <form action={createCommunityThreadAction} className="mt-5 space-y-3">
          {about ? <><input type="hidden" name="startupId" value={about.id} /><p className="rounded-lg bg-primary-pale p-3 text-sm">This discussion will be linked to <strong>{about.name}</strong>.</p></> : null}
          <SelectField label="Category" name="category" required><option value="">Choose a category</option>{COMMUNITY_CATEGORIES.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}</SelectField>
          <TextField label="Discussion title" name="title" required maxLength={140} placeholder="What do you want to discuss?" />
          <TextAreaField label="Details" name="body" required minLength={20} maxLength={5000} rows={5} placeholder="Share the context, what you have tried, and what kind of response would help." />
          {error ? <p role="alert" className="text-sm text-danger">{errorText}</p> : null}
          <button className={buttonStyles("primary", "md")}>Publish discussion</button>
        </form> : <p className="mt-4 text-sm"><Link href="/login?next=%2Fcommunity" className="font-semibold underline">Sign in</Link> to create a discussion or reply.</p>}
      </div>
    </section>
  </div>;
}
