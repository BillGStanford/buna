import Link from "next/link";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { requireStaff } from "@/lib/auth/session";
import { getOverview } from "@/lib/admin/queries";
import { isAdmin } from "@/lib/permissions";

export default async function AdminHome() {
  const staff = await requireStaff();
  const o = await getOverview();
  if (!o) return <Alert tone="error" title="Couldn’t load the overview">The database didn’t answer. Try again in a moment.</Alert>;
  const queues: { label: string; value: number; href: string; adminOnly?: boolean; urgent?: boolean }[] = [
    { label: "Open reports", value: o.reports_open, href: "/admin/reports", urgent: true },
    { label: "Launches awaiting review", value: o.launches_pending, href: "/admin/launches", urgent: true },
    { label: "Startups awaiting review", value: o.startups_pending, href: "/admin/startups?status=pending_review", urgent: true },
    { label: "Verification requests", value: o.verifications_pending, href: "/admin/verification", adminOnly: true, urgent: true },
    { label: "New messages", value: o.messages_new, href: "/admin/messages" },
    { label: "Stale opportunities (30+ days unchecked)", value: o.opportunities_stale, href: "/admin/opportunities" },
  ].filter((q) => !q.adminOnly || isAdmin(staff.role));
  const waiting = queues.reduce((n, q) => n + (q.urgent ? q.value : 0), 0);
  return (
    <div className="space-y-6">
      <div><h1>Overview</h1><p className="mt-1 text-sm text-muted">{waiting ? `${waiting} item${waiting === 1 ? "" : "s"} awaiting a decision.` : "No items awaiting a decision."}</p></div>
      <section aria-labelledby="platform">
        <h2 id="platform" className="sr-only">Platform</h2>
        <dl className="grid divide-y divide-line border border-line bg-surface sm:grid-cols-3 sm:divide-x sm:divide-y-0">
          {([["Accounts", o.users], ["Published startups", o.startups_published], ["Suspended accounts", o.users_suspended]] as const).map(([label, value]) => (
            <div key={label} className="px-5 py-4"><dt className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">{label}</dt><dd className="mt-1 text-3xl font-bold tabular-nums">{value}</dd></div>
          ))}
        </dl>
      </section>
      <section aria-labelledby="queues">
        <h2 id="queues" className="mb-2">Needs attention</h2>
        <div className="overflow-x-auto border border-line bg-surface">
          <table className="w-full text-left text-sm">
            <thead><tr><th scope="col">Queue</th><th scope="col">Status</th><th scope="col" className="text-right">Items</th><th scope="col"><span className="sr-only">Open</span></th></tr></thead>
            <tbody className="divide-y divide-line">
              {queues.map((q) => (
                <tr key={q.label}>
                  <th scope="row" className="font-semibold">{q.label}</th>
                  <td>{q.value === 0 ? <Badge>Clear</Badge> : <Badge tone={q.urgent ? "warning" : "neutral"}>{q.urgent ? "Action required" : "Open"}</Badge>}</td>
                  <td className="text-right text-lg font-bold tabular-nums">{q.value}</td>
                  <td className="text-right"><Link href={q.href} aria-label={`Open ${q.label}`} className="font-semibold">Open →</Link></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
