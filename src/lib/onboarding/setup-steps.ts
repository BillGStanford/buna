export const SETUP_STEPS = [
  { key: "name", label: "Name", required: true, title: "What’s your company called?", hint: "This creates your private draft. Nobody sees it until you publish." },
  { key: "tagline", label: "One-liner", required: true, title: "Say what you do in one sentence.", hint: "Plain words win. Who is it for, and what does it do for them?" },
  { key: "category", label: "Sector", required: true, title: "Which world are you building in?", hint: "Pick the closest sector. You can change it later." },
  { key: "location", label: "Home base", required: true, title: "Where are you building from?", hint: "Country is needed to publish; city is optional." },
  { key: "founded", label: "Founded", required: true, title: "When did it all start?", hint: "The year your company was founded." },
  { key: "logo", label: "Logo", required: true, title: "Give it a face.", hint: "A square logo looks best." },
  { key: "about", label: "Story", required: true, title: "Tell people the story.", hint: "What you’re building, why it matters and where it stands today." },
  { key: "tags", label: "Tags", required: false, title: "How should people find you?", hint: "Optional. Up to 10 tags, separated by commas." },
  { key: "extras", label: "Details", required: false, title: "A few details people ask about.", hint: "Optional." },
  { key: "problem", label: "Problem", required: false, title: "What problem do you solve?", hint: "Optional, and useful to investors." },
] as const;

export type SetupStep = (typeof SETUP_STEPS)[number]["key"] | "done";

export type SetupData = {
  name: string; tagline: string; categoryId: string; country: string; city: string; logoUrl: string | null;
  description: string; foundedYear: string; tags: string; websiteUrl: string; stage: string; problemStatement: string; solution: string;
};

export function stepDone(key: SetupStep, d: SetupData): boolean {
  const has = (v: string | null) => Boolean(v?.trim());
  switch (key) {
    case "name": return has(d.name);
    case "tagline": return has(d.tagline);
    case "category": return has(d.categoryId);
    case "location": return has(d.country);
    case "founded": return has(d.foundedYear);
    case "tags": return has(d.tags);
    case "logo": return has(d.logoUrl);
    case "about": return has(d.description);
    case "extras": return has(d.websiteUrl) || has(d.stage);
    case "problem": return has(d.problemStatement) || has(d.solution);
    default: return false;
  }
}

export const firstMissingRequired = (d: SetupData): SetupStep => SETUP_STEPS.find((s) => s.required && !stepDone(s.key, d))?.key ?? "done";

export function nextStep(current: SetupStep, d: SetupData, fix: boolean): SetupStep {
  if (fix) return SETUP_STEPS.find((s) => s.required && s.key !== current && !stepDone(s.key, d))?.key ?? "done";
  const i = SETUP_STEPS.findIndex((s) => s.key === current);
  return SETUP_STEPS[i + 1]?.key ?? "done";
}

export const setupHref = (id: string, step: SetupStep, fix = false) => `/onboarding/startup?id=${id}&step=${step}${fix ? "&fix=1" : ""}`;
