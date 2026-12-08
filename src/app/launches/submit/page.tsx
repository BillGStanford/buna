import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { PromoteLaunch } from "@/components/launches/promote-launch";
import { Card, CardBody } from "@/components/ui/card";
import { LaunchRulesList } from "@/components/launches/launch-rules";
import { getLaunchRules } from "@/lib/launches/rules";
import { LaunchForm } from "@/components/launches/manage/launch-form";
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
  return (
    <div className="container-page max-w-2xl space-y-6 py-10">
      <div>
        <h1 className="text-3xl font-bold">Submit a launch</h1>
        <p className="mt-2 text-muted">Start with the essentials. Save a draft, prepare your product page, then submit it to enter Buna’s launch competition.</p>
      </div>
      <section aria-labelledby="rules-heading" className="rounded-2xl border border-line bg-primary-pale p-5"><h2 id="rules-heading" className="mb-3 text-lg font-bold">Before you submit</h2><LaunchRulesList rules={rules} /></section>
      <Card><CardBody className="py-6"><LaunchForm mode="create" startups={startups} categories={categories} /></CardBody></Card>
      <PromoteLaunch title="Get ready to promote it" />
    </div>
  );
}
