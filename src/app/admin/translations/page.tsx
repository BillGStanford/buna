import type { Metadata } from "next";
import Link from "next/link";
import { requireAdmin } from "@/lib/auth/session";
import { createAdminClient } from "@/lib/supabase/admin";
import { TranslationForm } from "@/components/admin/translation-form";
import { deleteTranslationAction } from "./actions";
import { configuredProviders } from "@/lib/i18n/providers";
import { AMHARIC_GLOSSARY } from "@/lib/i18n/glossary";

export const metadata: Metadata = { title: "Translations (admin)", robots: { index: false } };

type Row = { source_hash: string; source: string; translated: string; provider: string; reviewed: boolean; created_at: string };
const PAGE_SIZE = 50;
const FILTERS = { queue: "Needs review", reviewed: "Reviewed", all: "All" } as const;

export default async function AdminTranslationsPage({ searchParams }: { searchParams: Promise<{ q?: string; filter?: string; page?: string }> }) {
  await requireAdmin();
  const sp = await searchParams;
  const q = (sp.q ?? "").trim().slice(0, 100);
  const filter = (sp.filter && sp.filter in FILTERS ? sp.filter : "queue") as keyof typeof FILTERS;
  const page = Math.max(1, Number.parseInt(sp.page ?? "1", 10) || 1);

  const admin = createAdminClient();
  let query = admin.from("site_translations").select("source_hash,source,translated,provider,reviewed,created_at", { count: "exact" }).eq("lang", "am");
  if (filter === "queue") query = query.eq("reviewed", false);
  if (filter === "reviewed") query = query.eq("reviewed", true);
  if (q) {
    const like = `%${q.replace(/[%_\\,()]/g, " ")}%`;
    query = query.or(`source.ilike.${like},translated.ilike.${like}`);
  }
  const { data, count, error } = await query.order("created_at", { ascending: false }).range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1);
  if (error) throw new Error("Could not load translations.");
  const rows = (data ?? []) as Row[];
  const total = count ?? rows.length;
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const providers = configuredProviders().map((p) => p.name);
  const href = (over: Record<string, string | number>) => {
    const params = new URLSearchParams({ ...(q ? { q } : {}), filter, page: String(page), ...Object.fromEntries(Object.entries(over).map(([k, v]) => [k, String(v)])) });
    return `/admin/translations?${params}`;
  };

  return (
    // translate="no": staff must always see the real English source here, even with Amharic selected.
    <div className="space-y-6" translate="no">
      <header>
        <h1 className="text-2xl font-bold">Amharic translations</h1>
        <p className="mt-1 max-w-3xl text-sm text-muted">
          When a visitor picks አማርኛ, every English string on the page is translated once by machine and stored here. Correct anything that reads wrong:
          saved rows are marked reviewed and are never replaced. Core navigation and button wording lives in the hand-written glossary
          (<code>src/lib/i18n/glossary.ts</code>, {Object.keys(AMHARIC_GLOSSARY).length} entries), which always wins.
        </p>
        <p className="mt-2 text-xs text-muted">Machine translation: {providers.length ? providers.join(" → ") : "off"} · Visitors’ browsers refresh their copy within a day.</p>
      </header>

      <section className="space-y-3 rounded-lg border border-line p-4">
        <h2 className="text-lg font-semibold">Add or override a translation</h2>
        <TranslationForm />
      </section>

      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <nav aria-label="Filter" className="flex gap-1">
            {(Object.keys(FILTERS) as (keyof typeof FILTERS)[]).map((f) => (
              <Link key={f} href={href({ filter: f, page: 1 })} aria-current={f === filter ? "page" : undefined}
                className={`rounded-full px-3 py-1.5 text-sm no-underline ${f === filter ? "bg-primary-pale font-semibold text-primary-deep" : "text-ink hover:bg-pale"}`}>{FILTERS[f]}</Link>
            ))}
          </nav>
          <form className="flex gap-2" action="/admin/translations">
            <input type="hidden" name="filter" value={filter} />
            <input name="q" defaultValue={q} placeholder="Search English or Amharic" aria-label="Search translations" className="w-64 rounded-md border border-line bg-surface px-3 py-1.5 text-sm" />
            <button type="submit" className="rounded-md border border-line px-3 py-1.5 text-sm font-medium hover:bg-pale">Search</button>
          </form>
        </div>
        <p className="text-sm text-muted">{total.toLocaleString()} {total === 1 ? "string" : "strings"}</p>
        {rows.length ? (
          <ul className="divide-y divide-line rounded-lg border border-line">
            {rows.map((row) => (
              <li key={row.source_hash} className="grid gap-3 p-4 md:grid-cols-2">
                <div className="min-w-0">
                  <p className="whitespace-pre-wrap break-words text-sm">{row.source}</p>
                  <p className="mt-1 text-xs text-muted">{row.reviewed ? "Reviewed" : "Machine"} · {row.provider} · {new Date(row.created_at).toLocaleDateString()}</p>
                  {!row.reviewed ? (
                    <form action={deleteTranslationAction} className="mt-2">
                      <input type="hidden" name="hash" value={row.source_hash} />
                      <button type="submit" className="text-xs font-medium text-muted underline hover:text-danger">Discard and re-translate</button>
                    </form>
                  ) : null}
                </div>
                <TranslationForm source={row.source} translated={row.translated} reviewed={row.reviewed} />
              </li>
            ))}
          </ul>
        ) : <p className="rounded-lg border border-dashed border-line p-6 text-sm text-muted">{filter === "queue" ? "Nothing waiting for review." : "No translations yet. Switch the site to አማርኛ and browse a few pages to fill this list."}</p>}
        {pages > 1 ? (
          <nav aria-label="Pages" className="flex items-center justify-between text-sm">
            {page > 1 ? <Link href={href({ page: page - 1 })}>← Newer</Link> : <span />}
            <span className="text-muted">Page {page} of {pages}</span>
            {page < pages ? <Link href={href({ page: page + 1 })}>Older →</Link> : <span />}
          </nav>
        ) : null}
      </section>
    </div>
  );
}
