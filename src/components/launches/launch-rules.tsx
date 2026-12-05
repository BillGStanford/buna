import type { LaunchRules } from "@/lib/launches/rules";

export function LaunchRulesList({ rules }: { rules: LaunchRules }) {
  const duration = rules.hours ? `${rules.hours} hours` : "a set period of 1 to 72 hours";
  const after = rules.mode === "review" ? "Require Moderator Approval: after you submit, a moderator approves it or asks for changes, and you’re notified. If approved with a future date it waits under Upcoming; otherwise it goes live."
    : rules.mode === "instant" ? "Publish Automatically: after you submit, a complete launch goes live immediately. With a future date it waits under Upcoming."
    : "After you submit, your launch either goes live or waits for moderator approval, depending on current settings.";
  const items = [
    ["After you submit", `${after} Future-dated launches publish in the daily run at about 06:00 UTC.`],
    ["Competition length", `Your launch competes for ${duration} from the moment it goes live. Voting and new comments then close; the page stays public.`],
    ["Who can vote", "Signed-in members with a confirmed email address, one vote per launch. Votes are final."],
    ["Why the limits", "Email confirmation and one vote per person keep out throwaway and duplicate votes. Makers and startup team members can’t vote on their own launch, so results reflect other people’s interest."],
    ["Featured", "Extra editorial promotion chosen by the Buna team. It is not awarded for votes and doesn’t mean a launch won."],
    ["Launching again", "Submit a new launch only for something substantially new, such as a major version, a new product or a new market. For fixes and small changes, edit your launch or post a company update."],
  ];
  return (
    <dl className="space-y-3 text-sm">
      {items.map(([term, text]) => <div key={term}><dt className="font-semibold">{term}</dt><dd className="mt-0.5 leading-relaxed text-muted">{text}</dd></div>)}
    </dl>
  );
}
