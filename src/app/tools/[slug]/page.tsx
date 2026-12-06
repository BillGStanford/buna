import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ToolView } from "@/components/tools/tool-view";
import { buttonStyles } from "@/components/ui/button";
import { getSiteUrl } from "@/lib/env";
import { FREE_TOOLS, toolBySlug } from "@/lib/tools/registry";

export const dynamicParams = false;
export const generateStaticParams = () => FREE_TOOLS.map((t) => ({ slug: t.slug }));

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const t = toolBySlug((await params).slug); if (!t) return {};
  return { title: t.title, description: t.description, keywords: t.keywords, alternates: { canonical: `/tools/${t.slug}` }, openGraph: { title: t.title, description: t.description, type: "website", url: `/tools/${t.slug}` }, twitter: { card: "summary_large_image", title: t.title, description: t.description } };
}

export default async function ToolPage({ params }: { params: Promise<{ slug: string }> }) {
  const t = toolBySlug((await params).slug); if (!t) notFound();
  const site = getSiteUrl();
  const ld = [
    { "@context": "https://schema.org", "@type": "SoftwareApplication", name: t.name, description: t.description, url: `${site}/tools/${t.slug}`, applicationCategory: "BusinessApplication", operatingSystem: "Any (web browser)", offers: { "@type": "Offer", price: "0", priceCurrency: "USD" }, publisher: { "@type": "Organization", name: "Buna", url: site } },
    { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: t.faqs.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })) },
    { "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [{ "@type": "ListItem", position: 1, name: "Free tools", item: `${site}/tools` }, { "@type": "ListItem", position: 2, name: t.name, item: `${site}/tools/${t.slug}` }] },
  ];
  return (
    <div className="container-page py-10">
      {ld.map((d, i) => <script key={i} type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(d).replace(/</g, "\\u003c") }} />)}
      <nav aria-label="Breadcrumb" className="text-sm text-muted"><Link href="/tools" className="font-medium">Free tools</Link> / {t.name}</nav>
      <h1 className="mt-3 text-4xl font-extrabold tracking-tight sm:text-5xl">{t.h1}</h1>
      <p className="mt-3 max-w-3xl text-lg leading-relaxed text-muted">{t.intro}</p>
      <div className="mt-8"><ToolView slug={t.slug} /></div>
      <div className="mt-14 grid gap-10 lg:grid-cols-2">
        <section aria-labelledby="how"><h2 id="how" className="text-2xl font-bold">How to use the {t.name.toLowerCase()}</h2><ol className="mt-4 list-decimal space-y-2 pl-5 text-muted">{t.steps.map((s) => <li key={s}>{s}</li>)}</ol></section>
        <section aria-labelledby="faq"><h2 id="faq" className="text-2xl font-bold">Frequently asked questions</h2><dl className="mt-4 space-y-4">{t.faqs.map((f) => <div key={f.q}><dt className="font-bold">{f.q}</dt><dd className="mt-1 text-muted">{f.a}</dd></div>)}</dl></section>
      </div>
      <section aria-labelledby="more" className="mt-14"><h2 id="more" className="text-2xl font-bold">More free tools</h2><ul className="mt-4 flex flex-wrap gap-2">{FREE_TOOLS.filter((x) => x.slug !== t.slug).map((x) => <li key={x.slug}><Link href={`/tools/${x.slug}`} className="inline-block rounded-full border border-line px-4 py-2 text-sm font-semibold no-underline hover:border-primary">{x.name}</Link></li>)}</ul></section>
      <aside aria-label="About Buna" className="mt-14 rounded-2xl bg-[#071F19] p-8 text-white"><p className="text-xl font-extrabold">Building something? Put it on Buna.</p><p className="mt-2 max-w-xl text-white/75">Buna is where African startups get discovered by founders, investors and the community. Creating a startup page is free.</p><Link href="/signup" className={buttonStyles("primary", "md", "mt-5")}>Submit your startup</Link></aside>
    </div>
  );
}
