import type { Metadata } from "next";
import Link from "next/link";
import { requireProfile } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { EmptyState } from "@/components/illustrations";
import { StartupGrid } from "@/components/startups/startup-card";
import { Avatar } from "@/components/ui/avatar";
import type { StartupCardData } from "@/lib/startups/queries";

export const metadata: Metadata = { title: "Recommended for you", robots: { index: false } };

type Recommendation = StartupCardData & { category_slug: string | null; category_name: string | null; match_reasons: string[] };
type FounderRecommendation = { id: string; username: string; display_name: string; avatar_url: string | null; headline: string | null; professional_role: string | null; country: string | null; expertise: string[]; interests: string[]; open_to: string[]; match_reasons: string[] };

export default async function ForYouPage() {
  const profile = await requireProfile("/dashboard/for-you");
  const supabase = await createClient();
  const [startupResult, founderResult] = await Promise.all([
    supabase.rpc("get_personalized_startups", { p_limit: 24 }),
    supabase.rpc("get_personalized_founders", { p_limit: 12 }),
  ]);
  if (startupResult.error) throw startupResult.error;
  if (founderResult.error) throw founderResult.error;
  const rows = (startupResult.data ?? []) as Recommendation[];
  const founders = (founderResult.data ?? []) as FounderRecommendation[];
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
      <section className="space-y-3">
        <div><h2 className="text-xl font-semibold">Startups to explore</h2><p className="text-sm text-muted">Matched against your profile and public company information.</p></div>
      {startups.length ? <StartupGrid startups={startups} /> : (
        <EmptyState illustration="startups" title="No recommendations yet">
          Follow more companies or add interests and expertise to your profile. You can always <Link href="/startups" className="font-medium underline">browse all startups</Link>.
        </EmptyState>
      )}
      </section>
      <section className="space-y-3">
        <div><h2 className="text-xl font-semibold">Founders you may want to meet</h2><p className="text-sm text-muted">Public founders who have chosen to be discoverable and shared what kinds of collaboration they welcome.</p></div>
        {founders.length ? <ul className="grid gap-3 sm:grid-cols-2">{founders.map((founder) => <li key={founder.id} className="flex gap-3 rounded-lg border border-line bg-surface p-4">
          <Avatar name={founder.display_name} src={founder.avatar_url} size={44} />
          <div className="min-w-0 flex-1">
            <h3 className="font-semibold"><Link href={"/users/" + founder.username} className="no-underline hover:underline">{founder.display_name}</Link></h3>
            {founder.headline ? <p className="mt-1 text-sm text-muted">{founder.headline}</p> : null}
            {founder.professional_role || founder.country ? <p className="mt-1 text-xs text-muted">{[founder.professional_role, founder.country].filter(Boolean).join(" · ")}</p> : null}
            <p className="mt-2 text-xs text-primary-deep">{founder.match_reasons?.[0] ?? "Open to collaboration"}</p>
            {founder.open_to?.length ? <div className="mt-2 flex flex-wrap gap-1">{founder.open_to.slice(0,3).map((item) => <span key={item} className="rounded-full bg-primary-pale px-2 py-1 text-[11px] text-primary-deep">{item.replace(/_/g," ")}</span>)}</div> : null}
          </div>
        </li>)}</ul> : <p className="rounded-lg border border-dashed border-line p-5 text-sm text-muted">No founder recommendations yet. Follow founders you like or update your profile interests and expertise.</p>}
      </section>
    </div>
  );
}
