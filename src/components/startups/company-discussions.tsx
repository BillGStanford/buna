import Link from "next/link";
import { MessageCircle } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { ProfileCard } from "@/components/profile/profile-cards";

export async function CompanyDiscussions({ startupId, slug }: { startupId: string; slug: string }) {
  const supabase = await createClient();
  // Errors (for example before migration 0072) simply show an empty list.
  const { data } = await supabase.from("community_threads").select("id, title").eq("startup_id", startupId).eq("status", "published").order("created_at", { ascending: false }).limit(5);
  return (
    <ProfileCard id="discussions" icon={<MessageCircle />} title="Discussions" action={<Link href={`/community?startup=${slug}#start-discussion`} className="text-sm font-semibold no-underline">Discuss this company</Link>}>
      {data?.length ? <ul className="divide-y divide-line">{data.map((t) => <li key={t.id} className="py-3 first:pt-0 last:pb-0"><Link href={`/community/${t.id}`} className="font-medium text-ink no-underline hover:underline">{t.title}</Link></li>)}</ul> : <p className="text-sm text-muted">No discussions about this company yet. Start the first one.</p>}
    </ProfileCard>
  );
}
