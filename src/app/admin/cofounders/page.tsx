import { requireStaff } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

export default async function AdminCoFoundersPage() {
  await requireStaff();
  const supabase = await createClient();
  const { count, error } = await supabase.from("cofounder_profiles")
    .select("user_id", { count: "exact", head: true })
    .eq("opted_in", true).eq("approval_status", "approved").eq("is_paused", false);
  if (error) throw new Error("Could not load Co-Founder directory statistics.");

  return <div className="container-page space-y-5 py-10">
    <div>
      <h1 className="text-3xl font-bold">Find Co-Founders</h1>
      <p className="mt-2 text-muted">Listings are now self-managed. Members turn their own listing on or off from the public Co-Founder page; no staff approval queue is used.</p>
    </div>
    <section className="rounded-xl border border-line p-5">
      <p className="text-sm text-muted">Currently listed members</p>
      <p className="mt-2 text-3xl font-bold">{count ?? 0}</p>
    </section>
  </div>;
}
