import Link from "next/link";
import { Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SelectField, TextField } from "@/components/ui/fields";
import { CountryPicker } from "@/components/ui/country-picker";
import { STAGES } from "@/lib/startups/constants";
import { hasActiveFilters, type DirectoryParams } from "@/lib/startups/params";
import type { CategoryOption } from "@/lib/startups/queries";

/** Plain GET form: works without JavaScript and keeps every filter in the URL (shareable, back-button safe). */
export function DirectoryFilters({ params, categories }: { params: DirectoryParams; categories: CategoryOption[] }) {
  return (
    <form action="/startups" method="get" role="search" aria-label="Search startups" className="space-y-3 rounded-2xl border border-line bg-surface p-4 shadow-sm">
      <input type="hidden" name="feed" value={params.feed} />
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
        <div className="flex-1">
          <TextField label="Search" name="q" type="search" placeholder="Name or what they build" defaultValue={params.q} maxLength={80} />
        </div>
        <Button type="submit" className="sm:w-36"><Search className="h-4 w-4" aria-hidden="true" />Search</Button>
      </div>
      <details open={Boolean(params.category || params.country || params.city || params.stage || params.fundraisingStatus || params.fundingRound || params.businessModel || params.targetGeography || params.verificationStatus || params.sort === "name")}>
        <summary className="cursor-pointer text-sm font-semibold text-primary-deep">More filters</summary>
        <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <SelectField label="Sector" name="category" defaultValue={params.category}>
          <option value="">All sectors</option>
          {categories.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}
        </SelectField>
        <CountryPicker label="Country" name="country" defaultValue={params.country} placeholder="All countries" />
        <TextField label="City" name="city" defaultValue={params.city} maxLength={60} />
        <SelectField label="Stage" name="stage" defaultValue={params.stage}>
          <option value="">Any stage</option>
          {STAGES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
        </SelectField>
        <SelectField label="Order" name="sort" defaultValue={params.sort === "name" ? "name" : "newest"}>
          <option value="newest">Feed ranking</option>
          <option value="name">Name (A–Z)</option>
        </SelectField>
        <SelectField label="Fundraising" name="fundraisingStatus" defaultValue={params.fundraisingStatus}>
          <option value="">Any fundraising status</option><option value="raising">Currently raising</option>
          <option value="open_to_conversations">Open to conversations</option><option value="not_raising">Not raising</option><option value="closed">Round closed</option>
        </SelectField>
        <SelectField label="Funding round" name="fundingRound" defaultValue={params.fundingRound}>
          <option value="">Any round</option><option value="pre_seed">Pre-seed</option><option value="seed">Seed</option>
          <option value="series_a">Series A</option><option value="series_b">Series B</option><option value="series_c">Series C</option>
          <option value="growth">Growth</option><option value="debt">Debt</option><option value="grant">Grant</option><option value="other">Other</option>
        </SelectField>
        <TextField label="Business model" name="businessModel" defaultValue={params.businessModel} maxLength={80} placeholder="e.g. SaaS" />
        <TextField label="Target geography" name="targetGeography" defaultValue={params.targetGeography} maxLength={60} placeholder="e.g. East Africa" />
        <SelectField label="Verification" name="verificationStatus" defaultValue={params.verificationStatus}>
          <option value="">Any verification status</option><option value="verified">Verified by Buna</option>
          <option value="pending">Verification pending</option><option value="unverified">Not yet verified</option>
          <option value="rejected">Not approved</option><option value="revoked">Verification withdrawn</option>
        </SelectField>
        </div>
      </details>
      {hasActiveFilters(params) ? <Link href="/startups" className="inline-block text-sm font-medium">Clear all filters</Link> : null}
    </form>
  );
}
