import Link from "next/link";
import { Rocket, Triangle } from "lucide-react";
import { formatDate } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";
import { ProfileCard } from "@/components/profile/profile-cards";

/** Every public launch of one company: upcoming first, then past with outcomes. */
export async function LaunchHistory({ startupId }: { startupId: string }) {
  const supabase = await createClient();
  const { data } = await supabase.from("launches")
    .select("id, slug, name, tagline, status, launch_date, published_at, competition_ends_at, vote_count, comment_count")
    .eq("startup_id", startupId).in("status", ["published", "scheduled"])
    .order("published_at", { ascending: false, nullsFirst: true }).limit(50);
  const rows = data ?? [];
  return (
    <ProfileCard id="launches-news" icon={<Rocket />} title="Launch history">
      {rows.length ? (
        <ol className="divide-y divide-line">
          {rows.map((l) => {
            const upcoming = l.status === "scheduled";
            const live = !upcoming && l.competition_ends_at && new Date(l.competition_ends_at).getTime() > Date.now();
            return (
              <li key={l.id} className="flex flex-wrap items-center justify-between gap-3 py-3.5 first:pt-0 last:pb-0">
                <div className="min-w-0 flex-1">
                  <Link href={`/launches/${l.slug}`} className="font-bold text-ink no-underline hover:underline">{l.name}</Link>
                  <p className="text-sm text-muted">{l.tagline}</p>
                  <p className="mt-1 text-xs text-muted">{upcoming ? `Launches ${l.launch_date ? formatDate(l.launch_date) : "soon"}` : `Launched ${formatDate(l.published_at)}`}</p>
                </div>
                <div className="flex flex-col items-end gap-1 text-sm">
                  <p className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-bold ${live ? "bg-primary text-white" : "bg-primary-mint text-primary-deep"}`}>{upcoming ? "Upcoming" : live ? "Live now" : "Completed"}</p>
                  {upcoming ? null : <p className="inline-flex items-center gap-1.5 tabular-nums text-muted"><Triangle className="h-3 w-3 fill-primary text-primary" aria-hidden="true" />{l.vote_count} · {l.comment_count} comments</p>}
                </div>
              </li>
            );
          })}
        </ol>
      ) : <p className="text-sm text-muted">No launches yet.</p>}
    </ProfileCard>
  );
}
