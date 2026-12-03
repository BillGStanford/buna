import { NextResponse } from "next/server";
import { isEmailConfigured, isProductionSiteUrl, isServiceRoleConfigured, isSupabaseConfigured } from "@/lib/env";
import { createAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

/**
 * Smoke-test endpoint for deployments. Reports configuration/connectivity only, never secrets.
 * - unconfigured (503): the database credentials are missing, so nothing was checked.
 * - degraded (503 if the database fails, otherwise 200): something needed for launch is not working.
 * - ok (200): the database answers and email, cron and site URL are set.
 */
export async function GET() {
  const checks = {
    supabase_configured: isSupabaseConfigured(),
    service_role_configured: isServiceRoleConfigured(),
    email_configured: isEmailConfigured(),
    cron_configured: (process.env.CRON_SECRET?.length ?? 0) >= 16,
    site_url_configured: isProductionSiteUrl(process.env.NEXT_PUBLIC_SITE_URL),
    database: "skipped" as "ok" | "error" | "skipped",
  };
  if (checks.service_role_configured) {
    try {
      const { error } = await createAdminClient().from("categories").select("id", { head: true, count: "exact" });
      checks.database = error ? "error" : "ok";
    } catch {
      checks.database = "error";
    }
  }
  const complete = checks.email_configured && checks.cron_configured && checks.site_url_configured;
  const status = checks.database === "skipped" ? "unconfigured" : checks.database === "ok" && complete ? "ok" : "degraded";
  return NextResponse.json({ status, checks }, { status: checks.database === "ok" ? 200 : 503, headers: { "Cache-Control": "no-store" } });
}
