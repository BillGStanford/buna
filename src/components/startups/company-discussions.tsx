import Link from "next/link";
import { createClient } from "@/lib/supabase/server";

export async function CompanyDiscussions({ startupId, slug }: { startupId: string; slug: string }) {
  const supabase = await createClient();
  // Errors (for example before migration 0072) simply show an empty list.
  const { data } = await supabase.from("community_threads").select("id, title").eq("startup_id", startupId).eq("status", "published").order("created_at", { ascending: false }).limit(5);
  return (
    <section aria-labelledby="company-discussions">
      <div className="flex items-baseline justify-between gap-3 border-b-2 border-ink pb-2">
        <h2 id="company-discussions" className="text-lg font-bold">Discussions</h2>
        <Link href={`/community?startup=${slug}#start-discussion`} className="text-sm font-semibold">Discuss this company</Link>
      </div>
      {data?.length ? <ul className="divide-y divide-line">{data.map((t) => <li key={t.id} className="py-3"><Link href={`/community/${t.id}`} className="font-medium text-ink no-underline hover:underline">{t.title}</Link></li>)}</ul> : <p className="py-4 text-sm text-muted">No discussions about this company yet.</p>}
    </section>
  );
}
