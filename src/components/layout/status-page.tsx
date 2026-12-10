import Link from "next/link";
import { buttonStyles } from "@/components/ui/button";

export function StatusPage({ code, title, children, actions, art }: {
  code?: string; title: string; children?: React.ReactNode; art?: React.ReactNode;
  actions?: { label: string; href: string; variant?: "primary" | "secondary" }[];
}) {
  return (
    <div className="container-page grid min-h-[55vh] items-center gap-8 py-16 md:grid-cols-[minmax(0,1fr)_minmax(0,22rem)]">
    <div className="flex flex-col items-start justify-center gap-4">
      {code ? <p className="text-sm font-semibold tabular-nums text-primary">{code}</p> : null}
      <h1 className="text-3xl font-bold sm:text-4xl">{title}</h1>
      {children ? <div className="max-w-lg text-base text-muted">{children}</div> : null}
      <div className="mt-2 flex flex-wrap gap-3">
        {(actions ?? [{ label: "Go to the homepage", href: "/" }]).map((a) => (
          <Link key={a.href + a.label} href={a.href} className={buttonStyles(a.variant ?? "primary", "md")}>{a.label}</Link>
        ))}
      </div>
    </div>
    {art ? <div className="order-first mx-auto w-56 md:order-none md:w-full">{art}</div> : null}
    </div>
  );
}
