import Link from "next/link";
import { BadgeCheck, MapPin, Star, Users } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { StartupLogo } from "./startup-logo";
import { countryName } from "@/lib/geo";
import { stageLabel } from "@/lib/startups/constants";
import type { StartupCardData } from "@/lib/startups/queries";

/** Product Hunt-style startup row: optional rank, logo, name + badges, tagline, meta, and a followers box on the right. */
export function StartupCard({ startup, rank = null }: { startup: StartupCardData; rank?: number | null }) {
  const location = [startup.city, countryName(startup.country)].filter(Boolean).join(", ");
  const stage = stageLabel(startup.stage);
  return (
    <li className="group relative flex items-center gap-3 rounded-2xl px-3 py-3.5 transition-colors hover:bg-primary-pale sm:gap-4 sm:px-4">
      {rank ? <span className={`hidden w-7 shrink-0 text-center text-lg font-extrabold tabular-nums sm:block ${rank <= 3 ? "text-primary" : "text-muted/70"}`}>{rank}</span> : null}
      <StartupLogo name={startup.name} src={startup.logo_url} size={64} className="shrink-0 rounded-2xl shadow-[0_8px_20px_-14px_rgb(8_127_91/0.7)] transition-transform group-hover:scale-[1.04]" />
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <h3 className="min-w-0 truncate text-[17px] font-bold leading-snug">
            <Link href={`/startups/${startup.slug}`} className="text-ink no-underline after:absolute after:inset-0 after:rounded-2xl after:content-['']">{startup.name}</Link>
          </h3>
          {startup.verification_status === "verified" ? (
            <span className="inline-flex items-center text-primary" title="Buna reviewed supporting evidence for this listing. Verification is not an endorsement, investment recommendation or guarantee.">
              <BadgeCheck className="h-4 w-4" aria-hidden="true" /><span className="sr-only">Verified by Buna</span>
            </span>
          ) : null}
          {startup.is_featured ? <span className="inline-flex items-center gap-1 rounded-full bg-primary-mint px-2.5 py-0.5 text-xs font-semibold text-primary-deep"><Star className="h-3 w-3 fill-current" aria-hidden="true" />Featured</span> : null}
          {startup.is_demo ? <Badge tone="warning">Demo</Badge> : null}
          {startup.match_reason ? <Badge tone="green">{startup.match_reason}</Badge> : null}
          {startup.activity_at && Date.now() - new Date(startup.activity_at).getTime() < 7 * 24 * 60 * 60 * 1000 ? <span className="rounded-full bg-primary-pale px-2.5 py-0.5 text-xs font-semibold text-primary-deep">Active this week</span> : null}
        </div>
        {startup.tagline ? <p className="mt-0.5 line-clamp-1 text-[15px] text-ink/70">{startup.tagline}</p> : null}
        <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-muted">
          {startup.category ? <span className="rounded-full bg-primary-mint/70 px-2.5 py-0.5 font-medium text-primary-deep">{startup.category.name}</span> : null}
          {stage ? <span>{stage}</span> : null}
          {location ? <span className="inline-flex items-center gap-1"><MapPin className="h-3.5 w-3.5" aria-hidden="true" />{location}</span> : null}
        </div>
      </div>
      <div className="flex h-[4.25rem] w-16 shrink-0 flex-col items-center justify-center gap-1 rounded-2xl border border-line bg-surface text-[15px] font-bold tabular-nums text-ink transition-colors group-hover:border-primary/50" title="Followers">
        <Users className="h-4 w-4 text-primary" aria-hidden="true" />{(startup.follower_count ?? 0).toLocaleString()}<span className="sr-only"> followers</span>
      </div>
    </li>
  );
}

export function StartupGrid({ startups, ranked = false }: { startups: StartupCardData[]; ranked?: boolean }) {
  return (
    <ol className="divide-y divide-line/70 rounded-3xl border border-line bg-surface p-2 shadow-[0_14px_36px_-28px_rgb(15_23_42/0.4)] sm:p-3">
      {startups.map((s, i) => <StartupCard key={s.id} startup={s} rank={ranked ? i + 1 : null} />)}
    </ol>
  );
}
