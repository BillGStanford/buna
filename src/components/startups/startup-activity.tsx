import { FileText } from "lucide-react";
import { ProfileCard } from "@/components/profile/profile-cards";

export type StartupActivityItem = {
  id: string;
  kind: string;
  title: string;
  description: string | null;
  date: string;
};

export function StartupActivity({ items, id = "activity" }: { items: StartupActivityItem[]; id?: string }) {
  if (!items.length) return null;
  return (
    <ProfileCard id={id} icon={<FileText />} title="Updates">
      <p className="-mt-2 mb-4 text-sm text-muted">Public updates shared by this company. New progress can bring the company back into discovery.</p>
      <ol className="space-y-5">
        {items.map((item) => (
          <li key={item.id} className="relative border-l-2 border-primary/30 pl-4 last:border-transparent">
            <span aria-hidden="true" className="absolute -left-[5px] top-1.5 h-2 w-2 rounded-full bg-primary" />
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-primary-mint px-2.5 py-0.5 text-xs font-semibold capitalize text-primary-deep">{item.kind}</span>
              <time dateTime={item.date} className="text-xs text-muted">{new Date(item.date).toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" })}</time>
            </div>
            <h3 className="mt-1.5 font-semibold text-ink">{item.title}</h3>
            {item.description ? <p className="mt-1 line-clamp-3 whitespace-pre-line text-sm leading-relaxed text-muted">{item.description}</p> : null}
          </li>
        ))}
      </ol>
    </ProfileCard>
  );
}
