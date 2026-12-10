import { PageHero } from "@/components/ui/page-hero";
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
    <div className="container-page py-8">
      <PageHero inset art="rocket" eyebrow="Free tools" title="Free Tools" accent="For Founders">Practical, no-signup tools from Buna. They run in your browser, use no AI, and are free forever.</PageHero>
      <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {FREE_TOOLS.map((t) => <li key={t.slug}><Link href={`/tools/${t.slug}`} className="group block h-full rounded-3xl border border-line bg-surface p-6 no-underline shadow-[0_10px_30px_-18px_rgb(16_24_20/0.14)] transition hover:-translate-y-1 hover:border-primary/40 hover:shadow-lg"><h2 className="text-lg font-bold text-ink">{t.name}</h2><p className="mt-2 text-sm leading-relaxed text-muted">{t.description.split(". ")[0]}.</p><span className="mt-4 inline-flex items-center gap-2 text-sm font-bold text-primary">Open tool <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" /></span></Link></li>)}
      </ul>
    </div>
  );
}
