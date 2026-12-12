import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight, Coffee, Globe2, HeartHandshake, MapPin } from "lucide-react";
import { PageHeader } from "@/components/content/prose";
import { buttonStyles } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "Support Buna",
  description: "Help keep Buna independent and make African startups easier to discover.",
  alternates: { canonical: "/donate" },
};

const patreonUrl = process.env.NEXT_PUBLIC_PATREON_URL || "https://www.patreon.com/";

export default function DonatePage() {
  return (
    <>
      <PageHeader
        title="Help build what comes next."
        intro="Buna makes African startups, founders and opportunities easier to discover. Your support helps us keep building that public resource."
      />

      <div className="container-page max-w-5xl space-y-12 py-10 sm:py-14">
        <section className="overflow-hidden rounded-3xl border border-primary/20 bg-primary-pale p-6 sm:p-10">
          <div className="grid gap-8 lg:grid-cols-[1fr_auto] lg:items-center">
            <div className="max-w-2xl">
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-primary">Independent support</p>
              <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">Back the platform. Back the people building Africa.</h2>
              <p className="mt-4 text-base leading-relaxed text-muted">
                Every contribution helps us maintain Buna, improve the startup directory, support founder launches, and make useful opportunities easier to find. We are building for the long term, and independent support gives us more room to do that.
              </p>
              <a href={patreonUrl} target="_blank" rel="noopener noreferrer" className={buttonStyles("primary", "lg") + " mt-6 inline-flex items-center gap-2"}>
                Support Buna on Patreon <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
              </a>
              <p className="mt-3 text-xs text-muted">Choose a contribution that works for you. You can review the available membership options on Patreon.</p>
            </div>
            <div className="hidden h-36 w-36 items-center justify-center rounded-full border border-primary/20 bg-surface text-primary lg:flex">
              <Coffee className="h-16 w-16" strokeWidth={1.35} aria-hidden="true" />
            </div>
          </div>
        </section>

        <section>
          <div className="max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-primary">What your support makes possible</p>
            <h2 className="mt-2 text-2xl font-bold text-ink">A stronger home for African innovation.</h2>
            <p className="mt-3 text-sm leading-relaxed text-muted">Contributions go toward the practical work behind the platform:</p>
          </div>
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[
              ["Keep Buna online", "Hosting, infrastructure, security and maintenance that keep the platform reliable."],
              ["Improve discovery", "Better ways to find startups by country, sector and what they are building."],
              ["Support founders", "Launch tools, useful resources and a stronger place to present new products."],
              ["Grow the directory", "Research and outreach that help more African startups get represented."],
              ["Build community", "Features that help founders, investors and supporters find one another."],
              ["Stay independent", "More room to improve Buna without relying on ads or selling rankings."],
            ].map(([title, body]) => (
              <article key={title} className="rounded-2xl border border-line bg-surface p-5">
                <h3 className="font-semibold text-ink">{title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted">{body}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="border-t border-line pt-10">
          <div className="max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-primary">More ways to contribute</p>
            <h2 className="mt-2 text-2xl font-bold text-ink">Support from wherever you are.</h2>
            <p className="mt-3 text-sm leading-relaxed text-muted">Patreon is our preferred starting point. We also want to make it practical for people supporting Buna from Ethiopia and elsewhere across the continent.</p>
          </div>
          <div className="mt-6 grid gap-4 md:grid-cols-2">
            <article className="rounded-2xl border border-line bg-surface p-5">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary-mint text-primary-deep"><Globe2 className="h-5 w-5" aria-hidden="true" /></span>
                <div><h3 className="font-semibold text-ink">International supporters</h3><p className="text-xs text-muted">Worldwide</p></div>
              </div>
              <p className="mt-3 text-sm leading-relaxed text-muted">Patreon is the main option for recurring support. If you cannot use Patreon, contact us and tell us your country so we can discuss an available alternative.</p>
              <a href={patreonUrl} target="_blank" rel="noopener noreferrer" className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline">Visit Patreon <ArrowUpRight className="h-4 w-4" aria-hidden="true" /></a>
            </article>
            <article className="rounded-2xl border border-line bg-surface p-5">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary-mint text-primary-deep"><MapPin className="h-5 w-5" aria-hidden="true" /></span>
                <div><h3 className="font-semibold text-ink">Support from Ethiopia</h3><p className="text-xs text-muted">Local payment options</p></div>
              </div>
              <p className="mt-3 text-sm leading-relaxed text-muted">We are exploring local options such as Chapa payment links and bank or mobile-money transfers. These are not active donation checkouts on Buna yet; contact us before sending money so we can confirm a suitable method.</p>
              <a href="https://chapa.co/" target="_blank" rel="noopener noreferrer" className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline">Learn about Chapa <ArrowUpRight className="h-4 w-4" aria-hidden="true" /></a>
            </article>
          </div>
          <p className="mt-4 text-xs leading-relaxed text-muted">We will only publish additional payment links once they are set up and verified. Please do not send money to personal accounts claiming to represent Buna.</p>
        </section>

        <section className="rounded-2xl border border-line bg-surface-secondary p-6 sm:p-8">
          <div className="flex items-start gap-4">
            <HeartHandshake className="mt-1 h-7 w-7 shrink-0 text-primary" aria-hidden="true" />
            <div>
              <h2 className="text-xl font-bold text-ink">Not in a position to donate?</h2>
              <p className="mt-2 text-sm leading-relaxed text-muted">That is completely fine. Share Buna with a founder, add a startup to the directory, take part in a launch, or tell us what would make the platform more useful. Helping the right people find Buna matters too.</p>
              <div className="mt-5 flex flex-wrap gap-3">
                <Link href="/startups" className={buttonStyles("primary", "md")}>Explore startups</Link>
                <Link href="/contact" className={buttonStyles("secondary", "md")}>Contact the team</Link>
              </div>
            </div>
          </div>
        </section>
      </div>
    </>
  );
}
