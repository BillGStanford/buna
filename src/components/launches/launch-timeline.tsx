import { Check } from "lucide-react";

export function LaunchTimeline({ status, endsAt, reviewed }: { status: string; endsAt: string | null; reviewed: boolean }) {
  if (status === "removed") return <p className="text-sm text-muted">This launch was removed.</p>;
  const review = reviewed || status === "pending_review" || status === "rejected";
  const steps = ["Draft", "Submitted", ...(review ? ["Under review", "Approved"] : []), "Upcoming", "Live", "Completed", "Archived"];
  const ended = status === "published" && Boolean(endsAt) && new Date(endsAt!).getTime() <= Date.now();
  const current = ended ? "Archived" : status === "published" ? "Live" : status === "scheduled" ? "Upcoming" : status === "pending_review" ? "Under review" : "Draft";
  const at = steps.indexOf(current);
  return (
    <ol aria-label="Launch status" className="space-y-2">
      {steps.map((step, i) => {
        const done = i < at || (ended && i === at);
        return (
          <li key={step} aria-current={i === at ? "step" : undefined} className={`flex items-center gap-2.5 text-sm ${i === at ? "font-bold text-ink" : done ? "text-ink" : "text-muted"}`}>
            <span aria-hidden="true" className={`flex h-5 w-5 items-center justify-center rounded-full border ${done ? "border-primary bg-primary text-white" : i === at ? "border-2 border-primary" : "border-line"}`}>{done ? <Check className="h-3 w-3" /> : null}</span>
            {step}{status === "rejected" && step === "Draft" ? " (changes requested)" : ""}
          </li>
        );
      })}
    </ol>
  );
}
