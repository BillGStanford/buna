import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { LaunchRulesList } from "@/components/launches/launch-rules";
import { LaunchWizard } from "@/components/launches/wizard/launch-wizard";
import { getLaunchRules } from "@/lib/launches/rules";
import { requireProfile } from "@/lib/auth/session";
import { canEditStartup } from "@/lib/permissions";
import { listCategories, listMyStartups } from "@/lib/startups/queries";

export const metadata: Metadata = { title: "Submit a launch", robots: { index: false, follow: false } };

export default async function SubmitLaunchPage() {
  const profile = await requireProfile("/launches/submit");
  if (profile.is_suspended) redirect("/forbidden?reason=suspended");
  const [categories, mine] = await Promise.all([listCategories(), listMyStartups(profile.id)]);
  const rules = await getLaunchRules();
  const startups = mine.filter((s) => canEditStartup(s.role) && s.status !== "removed").map((s) => ({ id: s.id, name: s.name }));
  return <LaunchWizard startups={startups} categories={categories} rulesSlot={<LaunchRulesList rules={rules} />} />;
}
