import { NextResponse, type NextRequest } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { isServiceRoleConfigured } from "@/lib/env";
import { dispatchNotificationEmails } from "@/lib/notifications/dispatch";
import { retryPendingInquiryEmails } from "@/lib/inquiries/deliver";
import { createLogger } from "@/lib/logger";
import crypto from "node:crypto";

export const dynamic = "force-dynamic";
export const maxDuration = 60;
const log = createLogger("cron");

function authorized(request: NextRequest): boolean {
  const secret = process.env.CRON_SECRET;
  if (!secret || secret.length < 16) return false; // never open when unconfigured
  const given = request.headers.get("authorization") ?? "";
  const expected = `Bearer ${secret}`;
  const a = Buffer.from(given);
  const b = Buffer.from(expected);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

/** Daily housekeeping: publish due launches, expire closed opportunities, queue deadline reminders, retry emails, prune rate-limit rows. */
export async function GET(request: NextRequest) {
  if (!process.env.CRON_SECRET) return NextResponse.json({ error: "CRON_SECRET is not configured" }, { status: 503 });
  if (!authorized(request)) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  if (!isServiceRoleConfigured()) return NextResponse.json({ error: "service role is not configured" }, { status: 503 });

  const admin = createAdminClient();
  const published = await admin.rpc("publish_due_launches");
  const announcements = await admin.rpc("dispatch_due_platform_announcements");
  const featuredCampaigns = await admin.rpc("sync_featured_startup_campaigns");
  if (announcements.error) log.error("dispatch_due_platform_announcements failed", announcements.error);
  if (featuredCampaigns.error) log.error("sync_featured_startup_campaigns failed", featuredCampaigns.error);
  if (published.error) log.error("publish_due_launches failed", published.error);
  const expired = await admin.rpc("expire_past_opportunities");
  if (expired.error) log.error("expire_past_opportunities failed", expired.error);
  const reminders = await admin.rpc("queue_deadline_reminders");
  const launchReminders = await admin.rpc("queue_launch_reminders");
  if (launchReminders.error) log.error("queue_launch_reminders failed", launchReminders.error);
  if (reminders.error) log.error("queue_deadline_reminders failed", reminders.error);
  const inquiryRetries = await retryPendingInquiryEmails(50);
  const emails = await dispatchNotificationEmails(100);
  const pruned = await admin.rpc("prune_rate_limits");
  if (pruned.error) log.error("prune_rate_limits failed", pruned.error);
  const analyticsPruned = await admin.rpc("prune_startup_analytics_events");
  const platformAnalyticsPruned = await admin.rpc("prune_platform_analytics_events");
  if (platformAnalyticsPruned.error) log.error("prune_platform_analytics_events failed", platformAnalyticsPruned.error);
  if (analyticsPruned.error) log.error("prune_startup_analytics_events failed", analyticsPruned.error);
  const databaseOk = [published, announcements, featuredCampaigns, expired, reminders, launchReminders, pruned, analyticsPruned, platformAnalyticsPruned].every((r) => !r.error);
  const emailOk = [inquiryRetries, emails].every((r) => r.failed === 0 && r.errors === 0);
  const ok = databaseOk && emailOk;
  // A non-2xx status makes a partial failure visible in the scheduler's logs.
  return NextResponse.json({
    launchesPublished: published.data ?? 0,
    announcementsDispatched: announcements.data ?? 0,
    featuredCampaignsUpdated: featuredCampaigns.data ?? 0,
    opportunitiesExpired: expired.data ?? 0,
    deadlineReminders: reminders.data ?? 0,
    launchReminders: launchReminders.data ?? 0,
    inquiryEmailRetries: inquiryRetries,
    emails,
    analyticsEventsPruned: analyticsPruned.data ?? 0,
    platformAnalyticsEventsPruned: platformAnalyticsPruned.data ?? 0,
    ok,
  }, { status: ok ? 200 : 500 });
}
