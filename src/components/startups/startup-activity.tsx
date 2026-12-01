import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export type StartupActivityItem = {
  id: string;
  kind: string;
  title: string;
  description: string | null;
  date: string;
};

export function StartupActivity({ items }: { items: StartupActivityItem[] }) {
  if (!items.length) return null;
  return (
    <Card id="activity">
      <CardHeader>
        <h2 className="font-semibold">Company activity</h2>
        <p className="text-xs text-muted">Public updates shared by this company. New progress can bring the company back into discovery.</p>
      </CardHeader>
      <CardBody>
        <ol className="space-y-4">
          {items.map((item) => (
            <li key={item.id} className="relative border-l-2 border-primary/30 pl-4 last:border-transparent">
              <div className="flex flex-wrap items-center gap-2">
                <Badge>{item.kind}</Badge>
                <time dateTime={item.date} className="text-xs text-muted">{new Date(item.date).toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" })}</time>
              </div>
              <h3 className="mt-1 font-semibold">{item.title}</h3>
              {item.description ? <p className="mt-1 line-clamp-3 whitespace-pre-line text-sm leading-relaxed text-muted">{item.description}</p> : null}
            </li>
          ))}
        </ol>
      </CardBody>
    </Card>
  );
}
