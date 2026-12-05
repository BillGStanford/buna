export const LAUNCH_PAGE_SIZE = 12;
export const LAUNCH_LIMITS = { screenshots: 6, tags: 5 } as const;

export const LAUNCH_SORTS = [
  { value: "today", label: "Today", hint: "Launches still competing, most votes first. Ties go to more comments, then the earlier launch" },
  { value: "rising", label: "Rising", hint: "Live launches with the most votes in the last 6 hours" },
  { value: "discussed", label: "Most discussed", hint: "Live launches with the most comments" },
  { value: "latest", label: "Latest", hint: "Newest launches first" },
  { value: "top", label: "Top", hint: "Most votes of all time, including finished competitions" },
  { value: "featured", label: "Featured", hint: "Extra editorial promotion chosen by the Buna team, not a vote result" },
  { value: "upcoming", label: "Upcoming", hint: "Approved launches waiting for their date" },
  { value: "archive", label: "Past editions", hint: "Finished competitions with their final votes" },
] as const;
export type LaunchSort = (typeof LAUNCH_SORTS)[number]["value"];

export const LAUNCH_PERIODS = [
  { value: "all", label: "Any time" },
  { value: "day", label: "Past 24 hours" },
  { value: "week", label: "Past week" },
  { value: "month", label: "Past month" },
] as const;
export type LaunchPeriod = (typeof LAUNCH_PERIODS)[number]["value"];

export const LAUNCH_STATUS_LABELS: Record<string, { label: string; tone: "neutral" | "green" | "warning" | "danger"; help: string }> = {
  draft: { label: "Draft", tone: "neutral", help: "Only your team can see this. Submit it when it’s ready." },
  pending_review: { label: "In review", tone: "warning", help: "A moderator is reviewing your launch. You’ll be notified of the decision." },
  scheduled: { label: "Scheduled", tone: "green", help: "Approved. It goes live on its launch date." },
  published: { label: "Live", tone: "green", help: "Publicly visible. Voting and new comments close when its competition period ends." },
  rejected: { label: "Needs changes", tone: "danger", help: "A moderator asked for changes. Update it and submit again." },
  removed: { label: "Removed", tone: "danger", help: "This launch was removed by the Buna team." },
};

export const NOTIFICATION_ICONS: Record<string, string> = {
  comment: "comment", reply: "reply", launch_approved: "approved", launch_rejected: "rejected", security: "security",
};

export const ARCHIVE_ORDERS = [
  { value: "date", label: "Newest edition" },
  { value: "votes", label: "Most votes" },
  { value: "discussed", label: "Most comments" },
] as const;
export type ArchiveOrder = (typeof ARCHIVE_ORDERS)[number]["value"];
