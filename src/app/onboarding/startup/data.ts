import "server-only";
import type { SetupData } from "@/lib/onboarding/setup-steps";
import type { ManagedStartup } from "@/lib/startups/queries";

export function toSetupData(startup: ManagedStartup["startup"]): SetupData {
  const s = startup as unknown as Record<string, unknown>;
  const t = (k: string) => String(s[k] ?? "");
  return {
    name: t("name"), tagline: t("tagline"), categoryId: t("category_id"), country: t("country"), city: t("city"),
    logoUrl: (s.logo_url as string | null) ?? null, description: t("description"), foundedYear: t("founded_year"), tags: ((s.tags as string[] | null) ?? []).join(", "), websiteUrl: t("website_url"),
    stage: t("stage"), problemStatement: t("problem_statement"), solution: t("solution"),
  };
}
