import Link from "next/link";
import { Clock, Flame, Globe2, MessageCircle, MoreHorizontal, Rocket, Search, SlidersHorizontal, Star, Trophy, TrendingUp, Sparkles, Archive, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SelectField, TextField } from "@/components/ui/fields";
import { CountryPicker } from "@/components/ui/country-picker";
import { CountryFlag } from "@/components/ui/country-flag";
import { PillMenu } from "@/components/ui/pill-menu";
import { pillClass } from "@/components/ui/pill";
import { AFRICAN_COUNTRIES, countryName } from "@/lib/geo";
import { ARCHIVE_ORDERS, LAUNCH_PERIODS, LAUNCH_SORTS, type LaunchSort } from "@/lib/launches/constants";
import { buildLaunchHref, hasActiveLaunchFilters, type LaunchParams } from "@/lib/launches/params";
import type { CategoryOption } from "@/lib/startups/queries";

/** The mockup shows five main pills; the remaining sorts live under "More" so nothing existing is lost. */
const MAIN: { sort: LaunchSort; label: string; icon: typeof Flame }[] = [
  { sort: "today", label: "Trending", icon: Flame },
  { sort: "featured", label: "Featured", icon: Star },
  { sort: "upcoming", label: "Upcoming", icon: Clock },
  { sort: "top", label: "Top", icon: Trophy },
  { sort: "discussed", label: "Most Discussed", icon: MessageCircle },
];
const MORE: { sort: LaunchSort; icon: typeof Flame }[] = [{ sort: "rising", icon: TrendingUp }, { sort: "latest", icon: Sparkles }, { sort: "archive", icon: Archive }];
const PINNED_COUNTRIES = ["ET", "KE", "NG", "GH", "ZA", "EG", "RW", "TZ", "UG", "SN", "MA", "CI"];
const hint = (s: LaunchSort) => LAUNCH_SORTS.find((x) => x.value === s)?.hint ?? "";
const label = (s: LaunchSort) => LAUNCH_SORTS.find((x) => x.value === s)?.label ?? s;

export function LaunchFilters({ params, categories, submitHref }: { params: LaunchParams; categories: CategoryOption[]; submitHref: string }) {
  const moreActive = MORE.find((m) => m.sort === params.sort);
  const others = AFRICAN_COUNTRIES.filter((c) => !PINNED_COUNTRIES.includes(c.code));
  const pinned = PINNED_COUNTRIES.map((code) => ({ code, name: countryName(code) ?? code }));
  const filtersOpen = Boolean(params.q || params.category || params.period !== "all" || (params.sort === "archive" && (params.from || params.to || params.order !== "date")));
  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2.5">
        <nav aria-label="Launch lists" className="-mx-4 flex flex-1 items-center gap-2.5 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 sm:pb-0">
          {MAIN.map(({ sort, label: text, icon: Icon }) => (
            <Link key={sort} href={buildLaunchHref({ sort, page: 1 }, params)} title={hint(sort)} aria-current={params.sort === sort ? "page" : undefined} className={pillClass(params.sort === sort)}>
              <Icon className="h-[18px] w-[18px]" aria-hidden="true" />{text}
            </Link>
          ))}
          <div className="hidden sm:block">
          <PillMenu active={Boolean(params.country)} icon={params.country ? <CountryFlag code={params.country} size={18} /> : <Globe2 className="h-[18px] w-[18px]" aria-hidden="true" />}
            label={params.country ? countryName(params.country) ?? params.country : "By Country"} panelClassName="w-72">
            <p className="px-3 pb-2 pt-1 text-xs text-muted">Finished launches from startups based in…</p>
            <ul className="grid max-h-80 grid-cols-1 overflow-y-auto">
              {params.country ? <li><Link href={buildLaunchHref({ country: "", page: 1 }, params)} className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-semibold text-primary no-underline hover:bg-primary-pale"><X className="h-4 w-4" aria-hidden="true" />All countries</Link></li> : null}
              {[...pinned, ...others].map((c) => (
                <li key={c.code}>
                  <Link href={buildLaunchHref({ sort: "archive", country: c.code, page: 1 }, params)} aria-current={params.country === c.code ? "true" : undefined}
                    className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm text-ink no-underline hover:bg-primary-pale aria-[current]:bg-primary-mint aria-[current]:font-semibold">
                    <CountryFlag code={c.code} size={20} />{c.name}
                  </Link>
                </li>
              ))}
            </ul>
          </PillMenu>
          </div>
        </nav>
        <Link href={submitHref} className="hidden h-11 shrink-0 self-start sm:inline-flex items-center gap-2 rounded-full bg-primary px-5 text-[15px] font-semibold text-white no-underline shadow-[0_10px_24px_-12px_rgb(8_127_91/0.8)] hover:bg-primary-deep">
          <Rocket className="h-[18px] w-[18px]" aria-hidden="true" />Submit a Launch
        </Link>
      </div>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-sm text-muted">
        <div className="flex flex-wrap items-center gap-2 sm:order-last sm:ml-auto">
          <div className="sm:hidden">
          <PillMenu active={Boolean(params.country)} icon={params.country ? <CountryFlag code={params.country} size={18} /> : <Globe2 className="h-[18px] w-[18px]" aria-hidden="true" />}
            label={params.country ? countryName(params.country) ?? params.country : "By Country"} panelClassName="w-72 max-w-[calc(100vw-2rem)]">
            <p className="px-3 pb-2 pt-1 text-xs text-muted">Finished launches from startups based in…</p>
            <ul className="grid max-h-80 grid-cols-1 overflow-y-auto">
              {params.country ? <li><Link href={buildLaunchHref({ country: "", page: 1 }, params)} className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-semibold text-primary no-underline hover:bg-primary-pale"><X className="h-4 w-4" aria-hidden="true" />All countries</Link></li> : null}
              {[...pinned, ...others].map((c) => (
                <li key={c.code}>
                  <Link href={buildLaunchHref({ sort: "archive", country: c.code, page: 1 }, params)} aria-current={params.country === c.code ? "true" : undefined}
                    className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm text-ink no-underline hover:bg-primary-pale aria-[current]:bg-primary-mint aria-[current]:font-semibold">
                    <CountryFlag code={c.code} size={20} />{c.name}
                  </Link>
                </li>
              ))}
            </ul>
          </PillMenu>
          </div>
          <PillMenu align="right" active={Boolean(moreActive)} icon={moreActive ? null : <MoreHorizontal className="h-[18px] w-[18px]" aria-hidden="true" />} label={moreActive ? label(moreActive.sort) : "More"}>
            {MORE.map(({ sort, icon: Icon }) => (
              <Link key={sort} href={buildLaunchHref({ sort, page: 1 }, params)} aria-current={params.sort === sort ? "page" : undefined}
                className="flex items-start gap-3 rounded-xl px-3 py-2.5 text-ink no-underline hover:bg-primary-pale aria-[current]:bg-primary-mint">
                <Icon className="mt-0.5 h-[18px] w-[18px] text-primary" aria-hidden="true" />
                <span><span className="block text-sm font-semibold">{label(sort)}</span><span className="block text-xs text-muted">{hint(sort)}</span></span>
              </Link>
            ))}
          </PillMenu>
          <PillMenu align="right" active={filtersOpen} icon={<SlidersHorizontal className="h-[18px] w-[18px]" aria-hidden="true" />} label="Filters" panelClassName="w-[min(26rem,calc(100vw-2rem))] p-4">
            <form action="/launches" method="get" role="search" aria-label="Search launches" className="space-y-3">
              <input type="hidden" name="sort" value={params.sort} />
              {params.tag ? <input type="hidden" name="tag" value={params.tag} /> : null}
              <TextField label="Search" name="q" type="search" placeholder="Product name or what it does" defaultValue={params.q} maxLength={80} />
              <div className="grid gap-3 sm:grid-cols-2">
                <SelectField label="Sector" name="category" defaultValue={params.category}>
                  <option value="">All sectors</option>
                  {categories.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}
                </SelectField>
                <SelectField label="Launched" name="period" defaultValue={params.period}>
                  {LAUNCH_PERIODS.map((p) => <option key={p.value} value={p.value}>{p.label}</option>)}
                </SelectField>
              </div>
              {params.sort === "archive" ? (
                <div className="grid gap-3 sm:grid-cols-2">
                  <TextField label="From date" name="from" type="date" defaultValue={params.from} />
                  <TextField label="To date" name="to" type="date" defaultValue={params.to} />
                  <CountryPicker label="Country" name="country" defaultValue={params.country} placeholder="All countries" />
                  <SelectField label="Order by" name="order" defaultValue={params.order}>
                    {ARCHIVE_ORDERS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                  </SelectField>
                </div>
              ) : null}
              <Button type="submit" className="w-full rounded-full"><Search className="h-4 w-4" aria-hidden="true" />Apply</Button>
            </form>
          </PillMenu>
          <Link href={submitHref} className="inline-flex h-11 items-center gap-2 rounded-full bg-primary px-4 text-[15px] font-semibold text-white no-underline sm:hidden"><Rocket className="h-[18px] w-[18px]" aria-hidden="true" />Submit</Link>
        </div>
        <span><strong className="text-ink">{label(params.sort)}:</strong> {hint(params.sort)}.</span>
        {params.tag ? (
          <Link href={buildLaunchHref({ tag: "", page: 1 }, params)} className="inline-flex items-center gap-1 rounded-full bg-primary-pale px-2.5 py-1 text-primary-deep no-underline hover:bg-primary-mint">
            #{params.tag}<X className="h-3.5 w-3.5" aria-hidden="true" /><span className="sr-only">Remove tag filter</span>
          </Link>
        ) : null}
        {params.tag || hasActiveLaunchFilters(params) ? (
          <Link href={buildLaunchHref({ q: "", category: "", tag: "", period: "all", from: "", to: "", country: "", order: "date", page: 1 }, params)} className="font-semibold">Clear all filters</Link>
        ) : null}
      </div>
    </div>
  );
}
