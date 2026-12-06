import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { FREE_TOOLS } from "@/lib/tools/registry";

export const metadata: Metadata = {
  title: "Free Startup Tools for Founders (No AI, No Signup)",
  description: "Free tools for founders: startup name generator, X carousel maker, SaaS valuation calculator, runway, dilution and LTV:CAC calculators, and a dashboard mockup generator.",
  alternates: { canonical: "/tools" },
};

export default function ToolsHub() {
  return (
    <div className="container-page py-12">
      <p className="text-xs font-bold uppercase tracking-[0.16em] text-primary">Free tools</p>
      <h1 className="mt-2 text-4xl font-extrabold tracking-tight">Free tools for founders</h1>
      <p className="mt-3 max-w-2xl text-lg text-muted">Practical, no-signup tools from Buna. They run in your browser, use no AI, and are free forever.</p>
      <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {FREE_TOOLS.map((t) => <li key={t.slug}><Link href={`/tools/${t.slug}`} className="group block h-full rounded-2xl border border-line bg-surface p-6 no-underline transition hover:-translate-y-1 hover:border-primary/40 hover:shadow-lg"><h2 className="text-lg font-bold text-ink">{t.name}</h2><p className="mt-2 text-sm leading-relaxed text-muted">{t.description.split(". ")[0]}.</p><span className="mt-4 inline-flex items-center gap-2 text-sm font-bold text-primary">Open tool <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" /></span></Link></li>)}
      </ul>
    </div>
  );
}
