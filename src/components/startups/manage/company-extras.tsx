import Link from "next/link";
import { setOperatingStatusAction } from "@/app/dashboard/startup/operating-actions";
import { buttonStyles } from "@/components/ui/button";
import { OPERATING_STATUSES } from "@/lib/startups/operating";
import { createClient } from "@/lib/supabase/server";

/** Company status plus optional, never-blocking suggestions. */
export async function CompanyExtras({ startupId }: { startupId: string }) {
  const supabase = await createClient();
  const count = async (table: "startup_products" | "startup_media" | "startup_links") =>
    (await supabase.from(table).select("startup_id", { count: "exact", head: true }).eq("startup_id", startupId)).count ?? 0;
  const [{ data: s }, { data: status }, products, media, links, team] = await Promise.all([
    supabase.from("startups").select("website_url, founded_year, stage, problem_statement, solution").eq("id", startupId).maybeSingle(),
    supabase.from("startups").select("operating_status").eq("id", startupId).maybeSingle(),
    count("startup_products"), count("startup_media"), count("startup_links"),
    supabase.from("startup_members").select("user_id", { count: "exact", head: true }).eq("startup_id", startupId).eq("is_public", true),
  ]);
  const base = `/dashboard/startup/${startupId}`;
  const missing = [
    [!status?.operating_status, "Company status", base],
    [!team.count, "Who founded or runs it", `${base}/team`],
    [!s?.website_url, "Website", `${base}#identity`],
    [!s?.founded_year, "Founding year", `${base}#profile-details`],
    [!s?.stage, "Stage", `${base}#profile-details`],
    [!s?.problem_statement || !s?.solution, "Problem and solution", `${base}#profile-details`],
    [!products, "A product", `${base}/products`],
    [!media, "Screenshots", `${base}/images`],
    [!links, "Social links", `${base}/links`],
  ].filter(([m]) => m) as [boolean, string, string][];
  return (
    <div className="space-y-4 rounded-2xl border border-line p-4">
      <form action={setOperatingStatusAction} className="space-y-2">
        <input type="hidden" name="startupId" value={startupId} />
        <label htmlFor="operatingStatus" className="block text-sm font-semibold">Company status</label>
        <select id="operatingStatus" name="operatingStatus" defaultValue={status?.operating_status ?? ""} className="w-full rounded-md border border-line bg-surface px-3 py-2 text-sm">
          <option value="">Not stated</option>
          {OPERATING_STATUSES.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
        <button type="submit" className={buttonStyles("secondary", "sm")}>Save status</button>
      </form>
      <div>
        <h3 className="text-sm font-semibold">Worth adding (optional)</h3>
        {missing.length ? <ul className="mt-2 space-y-1.5 text-sm">{missing.map(([, label, href]) => <li key={label}><Link href={href}>{label}</Link></li>)}</ul> : <p className="mt-1 text-sm text-muted">Your profile is filled in.</p>}
      </div>
    </div>
  );
}
