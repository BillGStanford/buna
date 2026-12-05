import Link from "next/link";
import { formatDate } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";

/** Every public launch of one company: upcoming first, then past with outcomes. */
export async function LaunchHistory({ startupId }: { startupId: string }) {
  const supabase = await createClient();
  const { data } = await supabase.from("launches")
    .select("id, slug, name, tagline, status, launch_date, published_at, competition_ends_at, vote_count, comment_count")
    .eq("startup_id", startupId).in("status", ["published", "scheduled"])
    .order("published_at", { ascending: false, nullsFirst: true }).limit(50);
  const rows = data ?? [];
  return (
    <section aria-labelledby="launches-news" className="scroll-mt-32">
      <h2 id="launches-news" className="border-b-2 border-ink pb-2 text-lg font-bold">Launch history</h2>
      {rows.length ? (
        <ol className="divide-y divide-line">
          {rows.map((l) => {
            const upcoming = l.status === "scheduled";
            const live = !upcoming && l.competition_ends_at && new Date(l.competition_ends_at).getTime() > Date.now();
            return (
              <li key={l.id} className="flex flex-wrap items-center justify-between gap-3 py-4">
                <div className="min-w-0 flex-1">
                  <Link href={`/launches/${l.slug}`} className="font-bold text-ink no-underline hover:underline">{l.name}</Link>
                  <p className="text-sm text-muted">{l.tagline}</p>
                  <p className="mt-1 text-xs text-muted">{upcoming ? `Launches ${l.launch_date ? formatDate(l.launch_date) : "soon"}` : `Launched ${formatDate(l.published_at)}`}</p>
                </div>
                <div className="text-right text-sm">
                  <p className="font-bold text-primary-deep">{upcoming ? "Upcoming" : live ? "Live now" : "Completed"}</p>
                  {upcoming ? null : <p className="tabular-nums text-muted">{l.vote_count} votes · {l.comment_count} comments</p>}
                </div>
              </li>
            );
          })}
        </ol>
      ) : <p className="py-4 text-sm text-muted">No launches yet.</p>}
    </section>
  );
}
