import type { Metadata } from "next";
import Link from "next/link";
import { requireProfile } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { EmptyState } from "@/components/illustrations";
import { StartupGrid } from "@/components/startups/startup-card";
import type { StartupCardData } from "@/lib/startups/queries";

export const metadata: Metadata = { title: "Recommended for you", robots: { index: false } };

type Recommendation = StartupCardData & { category_slug: string | null; category_name: string | null; match_reasons: string[] };

export default async function ForYouPage() {
  const profile = await requireProfile("/dashboard/for-you");
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("get_personalized_startups", { p_limit: 24 });
  if (error) throw error;
  const rows = (data ?? []) as Recommendation[];
  const startups: StartupCardData[] = rows.map((row) => ({
    ...row,
    category: row.category_slug && row.category_name ? { slug: row.category_slug, name: row.category_name } : null,
    follower_count: 0,
    match_reason: row.match_reasons?.[0] ?? undefined,
  }));
  const hasPreferences = profile.interests.length > 0 || profile.expertise.length > 0 || Boolean(profile.country);
  return (
    <div className="container-page space-y-6 py-10">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wide text-primary">Personalized discovery</p>
          <h1 className="mt-1 text-3xl font-bold">Recommended for you</h1>
          <p className="mt-2 max-w-2xl text-sm text-muted">A discovery feed shaped by the industries, expertise and country you chose in your profile. Recommendations use public startup information; they are suggestions, not endorsements.</p>
        </div>
        <Link href="/dashboard/profile" className="text-sm font-medium underline">Update my interests</Link>
      </header>
      {!hasPreferences ? (
        <div className="rounded-xl border border-line bg-surface p-4 text-sm text-muted">
          Add interests, expertise or a country to make these recommendations more relevant. You can still explore every public startup without personalizing your account.
        </div>
      ) : null}
      {startups.length ? <StartupGrid startups={startups} /> : (
        <EmptyState illustration="startups" title="No recommendations yet">
          Follow more companies or add interests and expertise to your profile. You can always <Link href="/startups" className="font-medium underline">browse all startups</Link>.
        </EmptyState>
      )}
    </div>
  );
}
