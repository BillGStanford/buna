import { operatingLabel } from "@/lib/startups/operating";
import { CompanyDiscussions } from "@/components/startups/company-discussions";
import { LaunchHistory } from "@/components/startups/launch-history";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import { BadgeCheck, Briefcase, Building2, CalendarDays, CheckCircle2, Coins, ExternalLink, Eye, Flag, Globe, Images, Info, ListChecks, MapPin, Megaphone, MoreHorizontal, Package, Rocket, Sprout, Star, TrendingUp, Trophy, Users } from "lucide-react";
import { Alert } from "@/components/ui/alert";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { buttonStyles } from "@/components/ui/button";
import { ReportDialog } from "@/components/startups/report-dialog";
import { ShareMenu } from "@/components/social/share-menu";
import { ProfileTabs, type ProfileTabItem } from "@/components/startups/profile-tabs";
import { profileHue } from "@/lib/profile-palette";
import { HeroChip, heroPill, ProfileHero } from "@/components/profile/profile-hero";
import { MetaItem, ProfileCard, RelatedCard, StatsCard } from "@/components/profile/profile-cards";
import { VoteButton } from "@/components/launches/vote-button";
import { timeAgo } from "@/components/launches/launch-grid-card";
import { compactNumber, getRelatedStartups, getStartupLaunchTotals, getVoteTrend } from "@/lib/startups/profile-extras";
import { StartupLogo } from "@/components/startups/startup-logo";
import { StartupActivity, type StartupActivityItem } from "@/components/startups/startup-activity";
import { WebsiteFavicon } from "@/components/websites/website-favicon";
import { getUser } from "@/lib/auth/session";
import { getSiteUrl } from "@/lib/env";
import { countryName } from "@/lib/geo";
import { CountryFlag } from "@/components/ui/country-flag";
import { linkKindLabel, stageLabel, VERIFICATION_LABELS } from "@/lib/startups/constants";
import { getStartupProfile, resolveRetiredSlug } from "@/lib/startups/queries";
import { canEditStartup } from "@/lib/permissions";
import { StartupContactCard } from "@/components/startups/startup-contact-card";
import { getProfile } from "@/lib/auth/session";
import { FollowButton } from "@/components/social/follow-button";
import { getStartupLaunches } from "@/lib/launches/queries";
import { followerCount, isFollowing } from "@/lib/social/queries";
import { getInvestorPortal } from "@/lib/investors/queries";
import { SaveStartupForInvestorButton } from "@/components/investors/save-startup-button";
import { requestStartupDocumentsAction } from "@/app/dashboard/investor/actions";
import { createClient } from "@/lib/supabase/server";
import { StartupAnalyticsTracker } from "@/components/startups/startup-analytics-tracker";
import { MarketingKit } from "@/components/marketing/marketing-kit";
import { marketingImagePath } from "@/lib/marketing/constants";
import { submitStartupCorrectionAction } from "./actions";
import { sourceStatusDescription, sourceStatusLabel } from "@/lib/startups/provenance";

type Props = { params: Promise<{ slug: string }>; searchParams?: Promise<Record<string, string | string[] | undefined>> };

const SLUG_RE = /^[a-z0-9]+(-[a-z0-9]+)*$/;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const s = SLUG_RE.test(slug.toLowerCase()) ? await getStartupProfile(slug.toLowerCase()) : null;
  if (!s) return { title: "Startup not found", robots: { index: false } };
  const description = (s.tagline || s.description || `${s.name} on Buna`).slice(0, 160);
  const indexable = s.status === "published" && !s.is_demo;
  return {
    title: s.name,
    description,
    alternates: { canonical: `/startups/${s.slug}` },
    robots: indexable ? undefined : { index: false, follow: false },
    openGraph: {
      type: "website",
      title: s.tagline ? `${s.name} — ${s.tagline}` : s.name,
      description,
      url: `/startups/${s.slug}`,
      ...(indexable ? { images: [{ url: marketingImagePath("startups", s.slug), width: 1200, height: 630, alt: `${s.name} on Buna` }] } : {}),
    },
    twitter: { card: "summary_large_image", title: s.name, description, ...(indexable ? { images: [{ url: marketingImagePath("startups", s.slug), alt: `${s.name} on Buna` }] } : {}) },
  };
}

function safeExternal(url: string): string | null {
  try {
    const u = new URL(url);
    return u.protocol === "http:" || u.protocol === "https:" ? u.toString() : null;
  } catch {
    return null;
  }
}

function logOptionalFailure(section: string, error: unknown) {
  const message = error && typeof error === "object" && "message" in error ? String((error as { message: unknown }).message) : String(error);
  console.error(`[startup profile] optional section "${section}" failed: ${message}`);
}

const hostOf = (url: string) => { try { return new URL(url).host.replace(/^www\./, ""); } catch { return url; } };

export default async function StartupProfilePage({ params, searchParams }: Props) {
  const query = searchParams ? await searchParams : {};
  const correctionSubmitted = query.correction === "submitted";
  const { slug: rawSlug } = await params;
  const slug = rawSlug.toLowerCase();
  if (!SLUG_RE.test(slug)) notFound();

  const s = await getStartupProfile(slug);
  if (!s) {
    const current = await resolveRetiredSlug(slug);
    if (current) permanentRedirect(`/startups/${current}`);
    notFound();
  }
  if (slug !== rawSlug) permanentRedirect(`/startups/${s.slug}`);

  const user = await getUser();
  const viewerProfile = user ? await getProfile() : null;
  const isPreview = s.status !== "published";
  // The investor portal is an optional extra for signed-in investors; a failure there must never take
  // down the public profile.
  const investorPortal = user && !s.is_demo ? await getInvestorPortal(user.id).catch((error) => { logOptionalFailure("investor portal", error); return null; }) : null;
  let investorHasSaved = false;
  if (investorPortal?.investor && !isPreview) {
    const supabase = await createClient();
    const { data: savedRow } = await supabase.from("investor_saved_startups").select("startup_id").eq("investor_id", investorPortal.investor.id).eq("startup_id", s.id).maybeSingle();
    investorHasSaved = Boolean(savedRow);
  }
  const location = [s.city, countryName(s.country)].filter(Boolean).join(", ");
  const stage = stageLabel(s.stage);
  const site = s.website_url ? safeExternal(s.website_url) : null;
  const supabase = await createClient();
  const [companyMetricsResult, fundingRoundsResult, companyClaimsResult] = await Promise.all([
    supabase.from("startup_metrics").select("id,metric_key,value,currency,period_start,period_end,source_status").eq("startup_id", s.id).order("period_end", { ascending: false, nullsFirst: false }),
    supabase.from("startup_funding_rounds").select("id,round_name,amount,currency,announced_on,lead_investor,source_status").eq("startup_id", s.id).order("announced_on", { ascending: false, nullsFirst: false }),
    supabase.from("startup_data_claims").select("id,claim_type,claim_text,source_status,reporting_period").eq("startup_id", s.id).order("created_at", { ascending: false }),
  ]);
  // These sections are optional. If one of the queries fails (for example a migration that has not been
  // applied yet), hide that section rather than crashing the whole page with a raw Supabase error object.
  if (companyMetricsResult.error) logOptionalFailure("startup_metrics", companyMetricsResult.error);
  if (fundingRoundsResult.error) logOptionalFailure("startup_funding_rounds", fundingRoundsResult.error);
  if (companyClaimsResult.error) logOptionalFailure("startup_data_claims", companyClaimsResult.error);
  const companyMetrics = companyMetricsResult.error ? [] : (companyMetricsResult.data ?? []);
  const fundingRounds = fundingRoundsResult.error ? [] : (fundingRoundsResult.data ?? []);
  const companyClaims = companyClaimsResult.error ? [] : (companyClaimsResult.data ?? []);
  const revenueMetric = companyMetrics.find((m) => /revenue/i.test(m.metric_key));
  const totalRaised = fundingRounds.length && fundingRounds.some((r) => r.amount != null) && fundingRounds.every((r) => (r.currency ?? "") === (fundingRounds[0]?.currency ?? "")) ? fundingRounds.reduce((sum, r) => sum + Number(r.amount ?? 0), 0) : null;
  const raisedCurrency = fundingRounds[0]?.currency ?? "";
  const foundingSupporterIds = new Set((await Promise.all(s.team.map(async (member) => {
    try {
      const { data } = await supabase.rpc("member_is_founding_supporter", { p_user: member.user_id });
      return data ? member.user_id : null;
    } catch {
      return null;
    }
  }))).filter((id): id is string => Boolean(id)));
  const { data: operating } = await supabase.from("startups").select("operating_status").eq("id", s.id).maybeSingle();
  const companyStatus = operatingLabel(operating?.operating_status);
  const pageUrl = `${getSiteUrl()}/startups/${s.slug}`;
  const paragraphs = (s.description ?? "").split(/\n{2,}/).map((p) => p.trim()).filter(Boolean);
  const canEdit = canEditStartup(s.viewerRole);
  const [launches, followers, following, totals, related] = await Promise.all([
    isPreview ? Promise.resolve([]) : getStartupLaunches(s.id, user?.id ?? null).catch(() => []),
    isPreview ? Promise.resolve(0) : followerCount("startup", s.id).catch(() => 0),
    isFollowing(user?.id ?? null, "startup", s.id).catch(() => false),
    isPreview ? Promise.resolve({ votes: 0, comments: 0, launchIds: [] as string[] }) : getStartupLaunchTotals(s.id),
    isPreview || s.is_demo ? Promise.resolve([]) : getRelatedStartups({ id: s.id, category_id: s.category_id }),
  ]);
  const voteTrend = isPreview ? [] : await getVoteTrend(totals.launchIds);
  // The hero's Upvote button votes for the company's launch that is in competition right now, if any.
  const liveLaunch = launches.find((l) => l.competition_ends_at && new Date(l.competition_ends_at).getTime() > Date.now()) ?? null;

  const activityItems: StartupActivityItem[] = [
    ...s.announcements.map((item) => ({ id: "announcement:" + item.id, kind: item.announcement_type.replace(/_/g, " "), title: item.title, description: item.body, date: item.published_at })),
    ...s.changelog.map((item) => ({ id: "release:" + item.id, kind: "Product release", title: item.title, description: item.body, date: item.released_on })),
    ...s.milestones.map((item) => ({ id: "milestone:" + item.id, kind: item.completed_at ? "Milestone completed" : "Milestone", title: item.title, description: item.description, date: item.completed_at ?? item.target_date ?? "" })),
    ...launches.map((item) => ({ id: "launch:" + item.id, kind: "Launch", title: item.name, description: item.tagline, date: item.published_at ?? "" })),
  ].filter((item) => Boolean(item.date) && !Number.isNaN(new Date(item.date).getTime()))
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
    .slice(0, 10);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: s.name,
    url: site ?? pageUrl,
    description: s.tagline ?? undefined,
    logo: s.logo_url ?? undefined,
    image: `${getSiteUrl()}${marketingImagePath("startups", s.slug)}`,
    foundingDate: s.founded_year ? String(s.founded_year) : undefined,
    address: s.country ? { "@type": "PostalAddress", addressCountry: s.country, addressLocality: s.city ?? undefined } : undefined,
    sameAs: s.links.map((l) => safeExternal(l.url)).filter(Boolean),
  };

  const statTiles: { label: string; value: string; icon: React.ReactNode }[] = ([
    s.published_at && !isPreview ? { label: "Listed", value: timeAgo(s.published_at), icon: <CalendarDays /> } : s.founded_year ? { label: "Founded", value: String(s.founded_year), icon: <CalendarDays /> } : null,
    location ? { label: "Based in", value: location, icon: <MapPin /> } : null,
    site ? { label: "Website", value: hostOf(site), icon: <Globe /> } : null,
    stage ? { label: "Stage", value: stage, icon: <Sprout /> } : null,
    s.published_at && !isPreview && s.founded_year ? { label: "Founded", value: String(s.founded_year), icon: <Flag /> } : null,
    s.team.length ? { label: "Team", value: `${s.team.length} ${s.team.length === 1 ? "person" : "people"}`, icon: <Users /> } : null,
    totalRaised !== null ? { label: "Raised", value: `${raisedCurrency} ${totalRaised.toLocaleString()}`, icon: <Coins /> } : null,
    revenueMetric ? { label: "Revenue", value: `${revenueMetric.currency ?? ""} ${Number(revenueMetric.value).toLocaleString()}`, icon: <TrendingUp /> } : null,
  ] as ({ label: string; value: string; icon: React.ReactNode } | null)[]).filter((x): x is { label: string; value: string; icon: React.ReactNode } => x !== null).slice(0, 6);
  const loginNext = `/login?next=${encodeURIComponent(`/startups/${s.slug}`)}`;
  const visibleTabs: ProfileTabItem[] = [
    { id: "overview", label: "Overview", icon: "overview" },
    { id: "activity", label: "Updates", icon: "updates" },
    { id: "discussions", label: "Discussions", icon: "discussion" },
    { id: "team", label: "Team", icon: "team" },
    { id: "products", label: "Products", icon: "products" },
    { id: "metrics-funding", label: "Metrics & funding", icon: "funding" },
    { id: "launches-news", label: "Launches", icon: "launches" },
    { id: "contact", label: "Contact", icon: "contact" },
    ...(canEdit ? [{ id: "analytics", label: "Analytics", icon: "analytics" as const, href: `/dashboard/startup/${s.id}/analytics` }] : []),
  ];
  const whyItems = ([
    s.problem_statement ? ["Problem", s.problem_statement] : null,
    s.solution ? ["Solution", s.solution] : null,
    s.target_customers.length ? ["Target customers", s.target_customers.join(", ")] : null,
    s.target_geographies.length ? ["Target geographies", s.target_geographies.join(", ")] : null,
    s.market_opportunity ? ["Market opportunity", s.market_opportunity] : null,
    s.business_model ? ["Business model", s.business_model] : null,
  ] as ([string, string] | null)[]).filter((x): x is [string, string] => x !== null);
  const highlights = ([
    foundingSupporterIds.size > 0 ? { icon: <Trophy className="text-amber-500" />, title: "Buna Founding Supporter", body: "Built by a founding supporter of Buna", tone: "mint" } : null,
    s.verification_status === "verified" ? { icon: <BadgeCheck className="text-primary" />, title: "Verified by Buna", body: "Key details reviewed by the Buna team" } : null,
    s.fundraising_status === "raising" ? { icon: <Coins className="text-primary" />, title: "Raising now", body: [s.funding_round?.replace(/_/g, " "), s.funding_target != null ? `${s.funding_currency} ${Number(s.funding_target).toLocaleString()} target` : null].filter(Boolean).join(" · ") || "Open to investor conversations" } : null,
    s.hiring_status === "open_roles" || s.hiring_status === "always_open" ? { icon: <Users className="text-primary" />, title: s.hiring_status === "open_roles" ? "Hiring" : "Open to candidates", body: "Reach out to the team to learn more" } : null,
    s.is_product_live ? { icon: <Rocket className="text-primary" />, title: "Product live", body: "Customers can use the product today" } : null,
  ] as ({ icon: React.ReactNode; title: string; body: string } | null)[]).filter((x): x is { icon: React.ReactNode; title: string; body: string } => x !== null).slice(0, 3);
  const hasMetrics = companyMetrics.length > 0 || fundingRounds.length > 0 || companyClaims.length > 0;
  const hasFundraising = s.fundraising_status !== "not_raising" || Boolean(s.funding_round) || s.funding_target != null;

  const moreMenu = (!isPreview || canEdit) ? (
    <details className="relative">
      <summary aria-label="More startup actions" className={`${heroPill} w-10 cursor-pointer list-none justify-center px-0`}><MoreHorizontal className="h-5 w-5" aria-hidden="true" /></summary>
      <div className="absolute right-0 z-40 mt-2 w-[min(22rem,calc(100vw-2rem))] space-y-1 rounded-2xl border border-line bg-surface p-2 shadow-2xl sm:left-0 sm:right-auto">
        {canEdit ? <Link href={`/dashboard/startup/${s.id}`} className="block rounded-lg px-3 py-2 text-sm font-semibold text-ink no-underline hover:bg-primary-pale">Edit startup</Link> : null}
        {!isPreview ? <div className="px-3 py-1"><ReportDialog targetType="startup" targetId={s.id} targetName={s.name} signedIn={Boolean(user)} loginHref={loginNext} /></div> : null}
        {!isPreview && !s.is_demo ? (
          user ? (
            <details className="rounded-md px-3 py-1">
              <summary className="cursor-pointer list-none py-1 text-sm font-semibold text-ink">Suggest a correction</summary>
              <form action={submitStartupCorrectionAction} className="mt-2 space-y-3">
                <input type="hidden" name="startupSlug" value={s.slug} />
                <div><label htmlFor="correction-field" className="block text-sm font-medium">Information to correct</label>
                  <select id="correction-field" name="field_name" required defaultValue="tagline" className="mt-1 h-10 w-full rounded-xl border px-3 text-sm">
                    <option value="name">Startup name</option><option value="tagline">Tagline</option><option value="description">Description</option><option value="website_url">Website</option><option value="country">Country</option><option value="city">City</option><option value="stage">Stage</option><option value="founded_year">Founded year</option>
                  </select></div>
                <div><label htmlFor="correction-value" className="block text-sm font-medium">Correct information</label>
                  <textarea id="correction-value" name="proposed_value" required minLength={1} maxLength={5000} rows={3} placeholder="Enter the accurate information" className="mt-1 w-full rounded-xl border p-3 text-sm" /></div>
                <div><label htmlFor="correction-reason" className="block text-sm font-medium">Source or explanation</label>
                  <textarea id="correction-reason" name="reason" required minLength={5} maxLength={2000} rows={3} placeholder="Explain why this should be corrected; include a source if possible." className="mt-1 w-full rounded-xl border p-3 text-sm" /></div>
                <button type="submit" className={buttonStyles("primary", "md") + " w-full"}>Submit correction</button>
                <p className="text-xs text-muted">Reviewed by Buna staff. It does not change the public listing until approved.</p>
              </form>
            </details>
          ) : <Link href={loginNext} className="block rounded-lg px-3 py-2 text-sm font-semibold text-ink no-underline hover:bg-primary-pale">Sign in to suggest a correction</Link>
        ) : null}
      </div>
    </details>
  ) : null;

  return (
    <div className="min-h-screen pb-24 lg:pb-0">
      {!s.is_demo && !isPreview && !s.viewerRole ? <StartupAnalyticsTracker startupId={s.id} /> : null}
      {!s.is_demo && !isPreview ? (
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\u003c") }} />
      ) : null}

      <div className="container-wide space-y-4 pt-5">
        {correctionSubmitted ? <Alert tone="success" title="Correction submitted">Thank you. Your suggestion has been sent to Buna for review.</Alert> : null}
        {isPreview ? (
          <Alert tone="warning" title="Preview: only your team can see this page">
            This startup is <strong>{s.status.replace("_", " ")}</strong>.{" "}
            {canEdit ? <Link href={`/dashboard/startup/${s.id}/settings`} className="font-medium">Open publishing settings</Link> : null}
          </Alert>
        ) : null}
        {s.is_demo ? <Alert tone="info" title="Demo listing">This is a fictional company used to preview Buna. It is not a real startup.</Alert> : null}

        <ProfileHero
          hue={profileHue(s.category?.slug, s.name)}
          crumbs={[{ href: "/startups", label: "Startups" }, { label: s.name }]}
          logo={<StartupLogo name={s.name} src={s.logo_url} websiteUrl={site} size={136} className="!h-[104px] !w-[104px] rounded-[1.6rem] !bg-white p-3 shadow-[0_18px_40px_-20px_rgb(8_127_91/0.6)] ring-1 ring-black/5 sm:!h-[136px] sm:!w-[136px]" />}
          title={s.name}
          titleChips={<>
            {s.is_featured ? <span className="inline-flex items-center gap-1.5 rounded-full bg-primary-mint px-3.5 py-1 text-sm font-bold text-primary-deep">Featured<Star className="h-3.5 w-3.5 fill-current" aria-hidden="true" /></span> : null}
            {s.verification_status === "verified" ? <span className="inline-flex items-center gap-1.5 rounded-full bg-primary-mint px-3.5 py-1 text-sm font-bold text-primary-deep"><BadgeCheck className="h-4 w-4" aria-hidden="true" />Verified</span> : null}
            {companyStatus && operating?.operating_status !== "operating" ? <Badge tone="warning">{companyStatus}</Badge> : null}
          </>}
          tagline={s.tagline}
          tags={<>
            {s.category ? <HeroChip href={`/startups?category=${s.category.slug}`}>{s.category.name}</HeroChip> : null}
            {s.tags.filter((t) => t.toLowerCase() !== s.category?.name.toLowerCase()).slice(0, 4).map((t) => <HeroChip key={t}>{t}</HeroChip>)}
            {s.country ? <HeroChip>{countryName(s.country)}</HeroChip> : null}
          </>}
          secondary={<>
            {site ? (
              <a href={site} target="_blank" rel="noopener noreferrer nofollow" className={heroPill} data-analytics-event="website_click">
                <WebsiteFavicon url={site} size={16} />Visit website<ExternalLink className="h-3.5 w-3.5" aria-hidden="true" /><span className="sr-only"> (opens in a new tab)</span>
              </a>
            ) : null}
            <ShareMenu url={pageUrl} text={`${s.name} on Buna`} referralCode={viewerProfile?.referral_code} />
            {!isPreview ? <Link href="#contact" className={heroPill}>Contact team</Link> : null}
            {investorPortal?.investor && !isPreview ? <SaveStartupForInvestorButton startupId={s.id} saved={investorHasSaved} /> : null}
            {moreMenu}
          </>}
          actions={!isPreview ? <>
            {liveLaunch ? <VoteButton hero launchId={liveLaunch.id} name={liveLaunch.name} count={liveLaunch.vote_count} voted={liveLaunch.voted} signedIn={Boolean(user)} loginHref={loginNext} canVote={liveLaunch.canVote} /> : null}
            <FollowButton hero targetType="startup" targetId={s.id} name={s.name} following={following} count={followers} signedIn={Boolean(user)} loginHref={loginNext} returnTo={`/startups/${s.slug}`} />
          </> : null}
        />

        <ProfileTabs items={visibleTabs} label="Startup profile sections" />
      </div>

      <div className="container-wide grid gap-6 py-6 xl:grid-cols-[minmax(0,1fr)_24rem]">
        <div className="min-w-0 space-y-6">
          <div className={s.media.length > 0 ? "grid gap-6 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]" : ""}>
            <ProfileCard id="overview" icon={<Info />} title={`About ${s.name}`}>
              <div className="space-y-3">
                {paragraphs.length > 0 ? paragraphs.map((p, i) => <p key={i} className="whitespace-pre-line text-[15px] leading-relaxed text-ink/85">{p}</p>) : (
                  <p className="text-sm text-muted">This startup hasn’t written a description yet.</p>
                )}
              </div>
              {statTiles.length ? (
                <dl className="mt-6 grid grid-cols-2 gap-x-4 gap-y-5 border-t border-line pt-5 sm:grid-cols-3">
                  {statTiles.map((t) => <MetaItem key={t.label} icon={t.icon} label={t.label}>{t.label === "Website" && site ? <a href={site} target="_blank" rel="noopener noreferrer nofollow" data-analytics-event="website_click" className="inline-flex items-center gap-1">{t.value}<ExternalLink className="h-3.5 w-3.5" aria-hidden="true" /></a> : t.value}</MetaItem>)}
                </dl>
              ) : null}
            </ProfileCard>

            {s.media.length > 0 ? (
              <section aria-label="Screenshots" id="screenshots" className="flex flex-col gap-3">
                {/* eslint-disable @next/next/no-img-element */}
                <a href={s.media[0]!.url} target="_blank" rel="noopener noreferrer" className="group relative block min-h-56 flex-1 overflow-hidden rounded-3xl border border-line bg-primary-pale shadow-[0_10px_30px_-24px_rgb(15_23_42/0.35)]">
                  <img src={s.media[0]!.url} alt={s.media[0]!.alt_text ?? `${s.name} screenshot`} decoding="async" className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]" />
                  <span aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-transparent" />
                  <span className="absolute bottom-4 left-4 inline-flex items-center gap-2 rounded-full bg-black/45 px-3.5 py-1.5 text-sm font-bold text-white backdrop-blur"><Images className="h-4 w-4" aria-hidden="true" />Gallery · {s.media.length} {s.media.length === 1 ? "image" : "images"}</span>
                  <span className="sr-only"> (opens full size in a new tab)</span>
                </a>
                {s.media.length > 1 ? (
                  <ul className="flex gap-3 overflow-x-auto pb-1">
                    {s.media.slice(1).map((m) => (
                      <li key={m.id} className="w-28 shrink-0"><a href={m.url} target="_blank" rel="noopener noreferrer" className="block overflow-hidden rounded-xl border border-line"><img src={m.url} alt={m.alt_text ?? `${s.name} screenshot`} loading="lazy" decoding="async" className="aspect-video w-full object-cover" /><span className="sr-only"> (opens full size in a new tab)</span></a></li>
                    ))}
                  </ul>
                ) : null}
                {/* eslint-enable @next/next/no-img-element */}
              </section>
            ) : null}
          </div>

          {(whyItems.length || highlights.length) ? (
            <div className={whyItems.length && highlights.length ? "grid gap-6 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]" : ""}>
              {whyItems.length ? (
                <ProfileCard id="market" icon={<Rocket />} title="Why it matters">
                  <ul className="space-y-3">
                    {whyItems.map(([k, v]) => (
                      <li key={k} className="flex gap-3"><CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 fill-primary text-white dark:text-canvas" aria-hidden="true" /><p className="min-w-0 text-[15px] leading-relaxed"><span className="font-semibold text-ink">{k}: </span><span className="whitespace-pre-line text-ink/80">{v}</span></p></li>
                    ))}
                  </ul>
                </ProfileCard>
              ) : null}
              {highlights.length ? (
                <ProfileCard icon={<Trophy className="text-amber-500" />} title={foundingSupporterIds.size > 0 ? "Buna Founding Partner" : "Highlights"}>
                  <ul className="space-y-3">
                    {highlights.map((h) => (
                      <li key={h.title} className="flex items-center gap-4 rounded-2xl bg-primary-pale px-4 py-3.5">
                        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-surface shadow-sm [&>svg]:h-6 [&>svg]:w-6">{h.icon}</span>
                        <span className="min-w-0"><span className="block font-bold text-ink">{h.title}</span><span className="block text-sm text-ink/70">{h.body}</span></span>
                      </li>
                    ))}
                  </ul>
                </ProfileCard>
              ) : null}
            </div>
          ) : null}

          <StartupActivity items={activityItems} />

          {(hasMetrics || hasFundraising) ? (
            <ProfileCard id="metrics-funding" icon={<Coins />} title="Metrics & funding">
              <p className="-mt-2 mb-4 text-xs text-muted">Figures are labelled by how they were sourced. Founder-reported information has not necessarily been independently verified.</p>
              <div className="space-y-5">
                {hasFundraising ? (
                  <div className="flex flex-wrap items-center gap-3 rounded-2xl bg-primary-pale px-4 py-3 text-sm">
                    {s.fundraising_status !== "not_raising" ? <Badge tone={s.fundraising_status === "raising" ? "green" : "neutral"}>{s.fundraising_status.replace(/_/g, " ")}</Badge> : null}
                    {s.funding_round ? <span>Round: <strong>{s.funding_round.replace(/_/g, " ")}</strong></span> : null}
                    {s.funding_target != null ? <span>Target: <strong>{s.funding_currency} {Number(s.funding_target).toLocaleString()}</strong></span> : null}
                  </div>
                ) : null}
                {companyMetrics.length > 0 ? <div><h3 className="text-sm font-semibold">Operating metrics</h3><div className="mt-3 grid gap-2 sm:grid-cols-3">{revenueMetric ? <div className="rounded-2xl border border-line p-3"><p className="text-xs text-muted">Revenue</p><p className="mt-1 text-lg font-bold tabular-nums text-primary">{revenueMetric.currency ?? ""} {Number(revenueMetric.value).toLocaleString()}</p></div> : null}{totalRaised !== null ? <div className="rounded-2xl border border-line p-3"><p className="text-xs text-muted">Total raised</p><p className="mt-1 text-lg font-bold tabular-nums text-primary">{raisedCurrency} {totalRaised.toLocaleString()}</p></div> : null}<div className="rounded-2xl border border-line p-3"><p className="text-xs text-muted">Stage</p><p className="mt-1 text-lg font-bold text-primary">{stage ?? "Not disclosed"}</p></div></div><ul className="mt-2 divide-y divide-line">{companyMetrics.map((m) => <li key={m.id} className="flex flex-wrap justify-between gap-2 py-2 text-sm"><span>{String(m.metric_key).replace(/_/g, " ")}</span><span className="font-medium tabular-nums">{Number(m.value).toLocaleString()} {m.currency ?? ""} <span className="font-normal text-muted">· <span title={sourceStatusDescription(m.source_status)}>{sourceStatusLabel(m.source_status)}</span></span></span></li>)}</ul></div> : null}
                {fundingRounds.length > 0 ? <div><h3 className="text-sm font-semibold">Previous funding rounds</h3><ul className="mt-2 divide-y divide-line">{fundingRounds.map((r) => <li key={r.id} className="py-2 text-sm"><div className="flex flex-wrap justify-between gap-2"><span className="font-medium">{r.round_name}</span><span>{r.amount == null ? "Amount not disclosed" : (r.currency ?? "") + " " + Number(r.amount).toLocaleString()}</span></div><p className="text-xs text-muted">{r.announced_on ?? "Date not disclosed"}{r.lead_investor ? " · Lead: " + r.lead_investor : ""} · <span title={sourceStatusDescription(r.source_status)}>{sourceStatusLabel(r.source_status)}</span></p></li>)}</ul></div> : null}
                {companyClaims.length > 0 ? <div><h3 className="text-sm font-semibold">Additional company information</h3><ul className="mt-2 divide-y divide-line">{companyClaims.map((claim) => <li key={claim.id} className="py-2 text-sm"><p className="font-medium">{String(claim.claim_type).replace(/_/g, " ")}</p><p className="mt-1 whitespace-pre-line">{claim.claim_text}</p><p className="mt-1 text-xs text-muted"><span title={sourceStatusDescription(claim.source_status)}>{sourceStatusLabel(claim.source_status)}</span>{claim.reporting_period ? " · " + claim.reporting_period : ""}</p></li>)}</ul></div> : null}
              </div>
            </ProfileCard>
          ) : null}

          {s.products.length > 0 ? (
            <ProfileCard id="products" icon={<Package />} title="Products and services">
              <ul className="grid gap-3 sm:grid-cols-2">
                {s.products.map((p) => {
                  const url = p.url ? safeExternal(p.url) : null;
                  return (
                    <li key={p.id} className="flex gap-3 rounded-2xl border border-line p-4">
                      <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-mint text-primary-deep"><Rocket className="h-5 w-5" aria-hidden="true" /></span>
                      <div className="min-w-0">
                        <h3 className="font-semibold">
                          {url ? <a href={url} target="_blank" rel="noopener noreferrer nofollow" data-analytics-event="product_click">{p.name}<span className="sr-only"> (opens in a new tab)</span></a> : p.name}
                        </h3>
                        {p.description ? <p className="mt-0.5 text-sm text-muted">{p.description}</p> : null}
                      </div>
                    </li>
                  );
                })}
              </ul>
            </ProfileCard>
          ) : null}

          {s.milestones.length > 0 ? (
            <ProfileCard icon={<Flag />} title="Company milestones">
              <ol className="space-y-4">{s.milestones.map((m) => (
                <li key={m.id} className="border-l-2 border-primary pl-4">
                  <p className="font-semibold">{m.title}</p>
                  {m.description ? <p className="mt-1 text-sm text-muted">{m.description}</p> : null}
                  <p className="mt-1 text-xs text-muted">{m.completed_at ? "Completed" : "In progress"}{m.target_date ? " · " + m.target_date : ""}</p>
                </li>
              ))}</ol>
            </ProfileCard>
          ) : null}

          {s.announcements.length > 0 ? (
            <ProfileCard icon={<Megaphone />} title="Company news">
              <div className="divide-y divide-line">{s.announcements.map((a) => (
                <article key={a.id} className="py-3 first:pt-0 last:pb-0">
                  <p className="text-xs font-semibold uppercase tracking-wide text-muted">{a.announcement_type.replace(/_/g, " ")} · {new Date(a.published_at).toLocaleDateString()}</p>
                  <h3 className="mt-1 font-semibold">{a.title}</h3><p className="mt-1 whitespace-pre-line text-sm leading-relaxed">{a.body}</p>
                </article>
              ))}</div>
            </ProfileCard>
          ) : null}

          {s.changelog.length > 0 ? (
            <ProfileCard icon={<ListChecks />} title="Product changelog">
              <div className="divide-y divide-line">{s.changelog.map((entry) => (
                <article key={entry.id} className="py-3 first:pt-0 last:pb-0">
                  <p className="text-xs text-muted">{entry.released_on}{entry.version ? " · " + entry.version : ""}</p>
                  <h3 className="mt-1 font-semibold">{entry.title}</h3><p className="mt-1 whitespace-pre-line text-sm">{entry.body}</p>
                </article>
              ))}</div>
            </ProfileCard>
          ) : null}

          {!isPreview ? <LaunchHistory startupId={s.id} /> : null}

          {s.team.length > 0 ? (
            <ProfileCard id="team" icon={<Users />} title="Team">
              <ul className="grid gap-3 sm:grid-cols-2">
                {s.team.map((m) => (
                  <li key={m.user_id}><Link href={`/users/${m.username}`} className="flex items-center gap-3 rounded-2xl border border-line p-3 no-underline transition hover:border-primary/60 hover:bg-primary-pale">
                    <Avatar name={m.display_name} src={m.avatar_url} size={52} />
                    <span className="min-w-0"><span className="flex flex-wrap items-center gap-2 font-semibold text-ink">{m.display_name || `@${m.username}`}{foundingSupporterIds.has(m.user_id) ? <Badge tone="green">Founding Supporter</Badge> : null}</span>{m.public_title ? <span className="block truncate text-sm text-muted">{m.public_title}</span> : null}</span>
                  </Link></li>
                ))}
              </ul>
            </ProfileCard>
          ) : null}

          {!isPreview && !s.is_demo ? <CompanyDiscussions startupId={s.id} slug={s.slug} /> : null}

          {!isPreview && !s.is_demo ? <MarketingKit referralCode={viewerProfile?.referral_code} kind="startups" slug={s.slug} name={s.name} tagline={s.tagline} site={getSiteUrl()} /> : null}
        </div>

        <aside className="space-y-6 xl:sticky xl:top-36 xl:self-start">
          {!isPreview ? (
            <StatsCard title="Startup stats" stats={[
              { label: "Upvotes", value: compactNumber(totals.votes) },
              { label: "Comments", value: compactNumber(totals.comments) },
              { label: "Followers", value: compactNumber(followers) },
            ]} trend={voteTrend} trendLabel="Upvotes over the last 30 days" />
          ) : null}
          <RelatedCard title="Related startups" items={related} viewAllHref={s.category ? `/startups?category=${s.category.slug}` : "/startups"} />
          <ProfileCard icon={<Building2 />} title="Company info">
            <dl className="space-y-3 text-sm">
              {location ? <div className="flex gap-2"><dt className="sr-only">Location</dt><MapPin className="mt-0.5 h-4 w-4 shrink-0 text-muted" aria-hidden="true" /><dd className="flex items-center gap-2">{s.country ? <CountryFlag code={s.country} size={18} /> : null}{location}</dd></div> : null}
              {s.founded_year ? <div className="flex gap-2"><dt className="sr-only">Founded</dt><CalendarDays className="mt-0.5 h-4 w-4 shrink-0 text-muted" aria-hidden="true" /><dd>Founded in <span className="tabular-nums">{s.founded_year}</span></dd></div> : null}
              {site ? <div className="flex gap-2"><dt className="sr-only">Website</dt><Globe className="mt-0.5 h-4 w-4 shrink-0 text-muted" aria-hidden="true" /><dd className="flex min-w-0 items-center gap-2 truncate"><WebsiteFavicon url={site} size={16} /><a href={site} target="_blank" rel="noopener noreferrer nofollow" data-analytics-event="website_click">{hostOf(site)}</a></dd></div> : null}
              <div className="flex gap-2">
                <dt className="sr-only">Verification</dt><Eye className="mt-0.5 h-4 w-4 shrink-0 text-muted" aria-hidden="true" />
                <dd>{VERIFICATION_LABELS[s.verification_status] ?? VERIFICATION_LABELS.unverified}</dd>
              </div>
            </dl>
            {s.links.length > 0 ? <div className="mt-4 border-t border-line pt-4"><h3 className="mb-2 text-sm font-semibold">Links</h3><ul className="space-y-2 text-sm">{s.links.map((l) => { const url = safeExternal(l.url); return url ? <li key={l.id}><a href={url} target="_blank" rel="noopener noreferrer nofollow">{l.label || linkKindLabel(l.kind)}</a><span className="text-muted"> · {hostOf(url)}</span></li> : null; })}</ul></div> : null}
          </ProfileCard>

          {!isPreview ? <StartupContactCard startupId={s.id} startupName={s.name} defaultName={viewerProfile?.display_name} defaultEmail={user?.email ?? undefined}/> : null}
          {investorPortal?.investor && !isPreview ? (
            <ProfileCard icon={<Briefcase />} title="For investors">
              <form action={requestStartupDocumentsAction} className="space-y-2"><input type="hidden" name="startupId" value={s.id} /><label htmlFor="dr-msg" className="block text-sm font-medium">Message to the team (optional)</label><textarea id="dr-msg" name="message" rows={2} maxLength={500} className="w-full rounded-xl border p-2 text-sm" /><button type="submit" className={buttonStyles("secondary", "md") + " w-full"}>Request data room</button></form>
            </ProfileCard>
          ) : null}
          <p className="px-1 text-xs leading-relaxed text-muted">
            Details are provided by the startup. Buna reviews information only where a listing is marked verified, and verification is not an endorsement or a guarantee of any kind.
          </p>
        </aside>
      </div>
      {!isPreview ? (
        <div className="fixed inset-x-0 bottom-0 z-40 flex gap-2 border-t border-line bg-surface/95 p-3 backdrop-blur lg:hidden">
          {site ? <a href={site} target="_blank" rel="noopener noreferrer nofollow" className={buttonStyles("primary", "md", "flex-1")} data-analytics-event="website_click">Visit website<span className="sr-only"> (opens in a new tab)</span></a> : null}
          <Link href="#contact" className={buttonStyles("secondary", "md", "flex-1")}>Contact team</Link>
        </div>
      ) : null}
    </div>
  );
}
