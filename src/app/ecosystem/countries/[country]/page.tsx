import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Card, CardBody } from "@/components/ui/card";
import { EmptyState } from "@/components/illustrations";
import { StartupGrid } from "@/components/startups/startup-card";
import { listCategories, listStartups } from "@/lib/startups/queries";
import { parseDirectoryParams } from "@/lib/startups/params";
import { countryName, isKnownCountry } from "@/lib/geo";
import { getSiteUrl } from "@/lib/env";

type Props = { params: Promise<{ country: string }> };

async function getCountryData(raw: string) {
  const code = raw.toUpperCase();
  if (!isKnownCountry(code)) notFound();
  const name = countryName(code) ?? code;
  const categories = await listCategories();
  const { items, total } = await listStartups(parseDirectoryParams({ country: code }), categories);
  return { code, name, items, total };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { country } = await params;
  const data = await getCountryData(country);
  return {
    title: `Startups in ${data.name}`,
    description: `Discover technology startups, products and founders based in ${data.name}. Explore the companies currently listed on Buna.`,
    alternates: { canonical: `/ecosystem/countries/${data.code.toLowerCase()}` },
    robots: data.total ? undefined : { index: false, follow: true },
    openGraph: { title: `Startups in ${data.name} · Buna`, description: `Explore ${data.total} startup listings in ${data.name}.` },
  };
}

export default async function CountryStartupsPage({ params }: Props) {
  const { country } = await params;
  const data = await getCountryData(country);
  const url = `${getSiteUrl()}/ecosystem/countries/${data.code.toLowerCase()}`;
  const structuredData = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: `Startups in ${data.name}`,
    description: `Public startup listings on Buna for ${data.name}.`,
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
        <p className="text-sm font-semibold uppercase tracking-wide text-primary"><Link href="/ecosystem">Buna Ecosystem</Link> / Countries</p>
        <h1 className="text-3xl font-bold sm:text-4xl">Startups in {data.name}</h1>
        <p className="text-muted">Explore companies founded or operating in {data.name}. This page reflects public records listed on Buna, not a complete census of the country&apos;s startup ecosystem.</p>
        <p className="text-sm text-muted">{data.total.toLocaleString()} public {data.total === 1 ? "startup" : "startups"} listed</p>
      </header>
      <h2 className="text-xl font-semibold">Startups listed in {data.name}</h2>
      {data.items.length ? <StartupGrid startups={data.items} /> : <EmptyState illustration="startups" title={`No startups listed in ${data.name} yet`}>Check back as founders add their companies, or <Link href="/startups" className="font-medium underline">browse all African startups</Link>.</EmptyState>}
      <Card><CardBody className="flex flex-wrap items-center justify-between gap-3"><p className="text-sm text-muted">Explore more of the African startup ecosystem.</p><Link href="/ecosystem" className="text-sm font-semibold underline">View ecosystem overview</Link></CardBody></Card>
    </div>
  );
}
