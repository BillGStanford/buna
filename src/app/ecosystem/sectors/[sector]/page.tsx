import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Card, CardBody } from "@/components/ui/card";
import { EmptyState } from "@/components/illustrations";
import { StartupGrid } from "@/components/startups/startup-card";
import { listCategories, listStartups } from "@/lib/startups/queries";
import { parseDirectoryParams } from "@/lib/startups/params";
import { getSiteUrl } from "@/lib/env";

type Props = { params: Promise<{ sector: string }> };

async function getSectorData(raw: string) {
  const slug = raw.toLowerCase();
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) notFound();
  const categories = await listCategories();
  const category = categories.find((item) => item.slug === slug);
  if (!category) notFound();
  const { items, total } = await listStartups(parseDirectoryParams({ category: slug }), categories);
  return { category, items, total };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { sector } = await params;
  const data = await getSectorData(sector);
  return {
    title: `${data.category.name} Startups in Africa`,
    description: `Discover African startups building in ${data.category.name}. Explore public company profiles and products listed on Buna.`,
    alternates: { canonical: `/ecosystem/sectors/${data.category.slug}` },
    robots: data.total ? undefined : { index: false, follow: true },
    openGraph: { title: `${data.category.name} Startups · Buna`, description: `Explore ${data.total} public startup listings in ${data.category.name}.` },
  };
}

export default async function SectorStartupsPage({ params }: Props) {
  const { sector } = await params;
  const data = await getSectorData(sector);
  const url = `${getSiteUrl()}/ecosystem/sectors/${data.category.slug}`;
  const structuredData = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: `${data.category.name} Startups in Africa`,
    description: `Public African startup listings in ${data.category.name} on Buna.`,
    url,
    mainEntity: {
      "@type": "ItemList",
      numberOfItems: data.total,
      itemListElement: data.items.map((startup, index) => ({
        "@type": "ListItem", position: index + 1,
        url: `${getSiteUrl()}/startups/${startup.slug}`, name: startup.name,
      })),
    },
  };
  return (
    <div className="container-page space-y-6 py-10">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData).replace(/</g, "\\u003c") }} />
      <header className="max-w-3xl space-y-3">
        <p className="text-sm font-semibold uppercase tracking-wide text-primary"><Link href="/ecosystem">Buna Ecosystem</Link> / Sectors</p>
        <h1 className="text-3xl font-bold sm:text-4xl">{data.category.name} Startups in Africa</h1>
        <p className="text-muted">Explore companies building products and services in {data.category.name} across African markets. Listings reflect information currently published on Buna.</p>
        <p className="text-sm text-muted">{data.total.toLocaleString()} public {data.total === 1 ? "startup" : "startups"} listed</p>
      </header>
      <h2 className="text-xl font-semibold">Companies building in {data.category.name}</h2>
      {data.items.length ? <StartupGrid startups={data.items} /> : <EmptyState illustration="startups" title={`No ${data.category.name} startups listed yet`}>Browse the <Link href="/startups" className="font-medium underline">full startup directory</Link> or return to the <Link href="/ecosystem" className="font-medium underline">ecosystem overview</Link>.</EmptyState>}
      <Card><CardBody className="flex flex-wrap items-center justify-between gap-3"><p className="text-sm text-muted">Explore other sectors and markets.</p><Link href="/ecosystem" className="text-sm font-semibold underline">View ecosystem overview</Link></CardBody></Card>
    </div>
  );
}
