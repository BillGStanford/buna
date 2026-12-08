import { Trophy } from "lucide-react";
import type { Medal } from "@/lib/launches/leaderboard";

const TONES = {
  1: "border-amber-400/60 bg-amber-100 text-amber-900 dark:bg-amber-400/15 dark:text-amber-200",
  2: "border-slate-400/60 bg-slate-100 text-slate-800 dark:bg-slate-400/15 dark:text-slate-200",
  3: "border-orange-400/60 bg-orange-100 text-orange-900 dark:bg-orange-400/15 dark:text-orange-200",
} as const;

export function MedalBadge({ medal, className = "" }: { medal: Medal; className?: string }) {
  return (
    <span className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-bold ${TONES[medal.tier]} ${className}`}>
      <Trophy className="h-3.5 w-3.5" aria-hidden="true" />{medal.label}
    </span>
  );
}
