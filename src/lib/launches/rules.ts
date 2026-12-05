import "server-only";
import { createClient } from "@/lib/supabase/server";

export type LaunchRules = { mode: "instant" | "review" | null; hours: number | null };

/** Current publishing settings. Unknown (null) if migration 0071 hasn't been applied yet. */
export async function getLaunchRules(): Promise<LaunchRules> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("launch_rules");
  const row = (Array.isArray(data) ? data[0] : data) as { publishing_mode?: string; competition_duration_hours?: number } | null;
  if (error || !row) return { mode: null, hours: null };
  return { mode: row.publishing_mode === "review" ? "review" : "instant", hours: row.competition_duration_hours ?? null };
}
