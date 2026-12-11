import type { Metadata } from "next";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import { Award, Building2, CalendarDays, ExternalLink, Globe, Images, Info, ListChecks, MessageCircle, MoreHorizontal, Play, Star, Timer, Users } from "lucide-react";
import { Alert } from "@/components/ui/alert";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { CommentThread } from "@/components/launches/comment-thread";
import { Countdown } from "@/components/launches/countdown";
import { LaunchRulesList } from "@/components/launches/launch-rules";
import { LaunchTimeline } from "@/components/launches/launch-timeline";
import { getLaunchRules } from "@/lib/launches/rules";
import { VoteButton } from "@/components/launches/vote-button";
import { LaunchReminderButton } from "@/components/launches/launch-reminder-button";
import { ReportDialog } from "@/components/startups/report-dialog";
import { ShareMenu } from "@/components/social/share-menu";
import { StartupLogo } from "@/components/startups/startup-logo";
import { WebsiteFavicon } from "@/components/websites/website-favicon";
import { createClient } from "@/lib/supabase/server";
import { getProfile, getUser } from "@/lib/auth/session";
import { getSiteUrl } from "@/lib/env";
import { formatDate } from "@/lib/format";
import { LAUNCH_STATUS_LABELS } from "@/lib/launches/constants";
import { EmbedBadge } from "@/components/launches/embed-badge";
import { getPublicEnv } from "@/lib/env";
import { MedalBadge } from "@/components/launches/medal-badge";
import { medalFor } from "@/lib/launches/leaderboard";
import { countVisible } from "@/lib/launches/comments";
import { getComments, getLaunchPage, getLaunchResult, getRelatedLaunches } from "@/lib/launches/queries";
import { listCategories } from "@/lib/startups/queries";
import { ProfileTabs, type ProfileTabItem } from "@/components/startups/profile-tabs";
import { profileHue } from "@/lib/profile-palette";
import { HeroChip, heroPill, ProfileHero } from "@/components/profile/profile-hero";
import { MetaItem, ProfileCard, RelatedCard, StatsCard } from "@/components/profile/profile-cards";
import { timeAgo } from "@/components/launches/launch-grid-card";
import { compactNumber, getVoteTrend } from "@/lib/startups/profile-extras";
import { MarketingKit } from "@/components/marketing/marketing-kit";
import { marketingImagePath } from "@/lib/marketing/constants";

type Props = { params: Promise<{ slug: string }> };
const SLUG_RE = /^[a-z0-9]+(-[a-z0-9]+)*$/;

function safeExternal(url: string): string | null {
  try { const u = new URL(url); return u.protocol === "http:" || u.protocol === "https:" ? u.toString() : null; } catch { return null; }
}
/** YouTube thumbnail for the "Watch demo" card, when the demo is a YouTube link. */
function youtubeThumb(url: string): string | null {
  try {
    const u = new URL(url);
    const host = u.hostname.replace(/^www\.|^m\./, "");
    const id = host === "youtu.be" ? u.pathname.slice(1) : host === "youtube.com" ? (u.searchParams.get("v") ?? u.pathname.match(/^\/(?:embed|shorts)\/([\w-]+)/)?.[1] ?? null) : null;
    return id && /^[\w-]{6,20}$/.test(id) ? `https://i.ytimg.com/vi/${id}/hqdefault.jpg` : null;
  } catch { return null; }
}
const hostOf = (url: string) => { try { return new URL(url).host.replace(/^www\./, ""); } catch { return url; } };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const user = await getUser();
  const l = SLUG_RE.test(slug.toLowerCase()) ? await getLaunchPage(slug.toLowerCase(), user?.id ?? null) : null;
  if (!l) return { title: "Launch not found", robots: { index: false } };
  const description = (l.tagline || l.description || `${l.name} on Buna`).slice(0, 160);
  const indexable = l.status === "published" && !l.is_demo;
  const hasImage = (l.status === "published" || l.status === "scheduled") && !l.is_demo;
  const image = hasImage ? marketingImagePath("launches", l.slug) : null;
  return {
    title: `${l.name} — ${l.tagline}`.slice(0, 70),
    description,
    alternates: { canonical: `/launches/${l.slug}` },
    robots: indexable ? undefined : { index: false, follow: false },
    openGraph: { type: "website", title: `${l.name} — ${l.tagline}`, description, url: `/launches/${l.slug}`, ...(image ? { images: [{ url: image, width: 1200, height: 630, alt: `${l.name} on Buna` }] } : {}) },
    twitter: { card: "summary_large_image", title: l.name, description, ...(image ? { images: [{ url: image, alt: `${l.name} on Buna` }] } : {}) },
  };
}

export default async function LaunchPageRoute({ params }: Props) {
  const { slug: rawSlug } = await params;
  const slug = rawSlug.toLowerCase();
  if (!SLUG_RE.test(slug)) notFound();
  const user = await getUser();
  const viewerCode = user ? (await getProfile())?.referral_code : null;
  const launch = await getLaunchPage(slug, user?.id ?? null);
  if (!launch) notFound();
  if (slug !== rawSlug) permanentRedirect(`/launches/${launch.slug}`);

  const live = launch.status === "published";
  const competitionActive = live && (!launch.competition_ends_at || new Date(launch.competition_ends_at).getTime() > Date.now());
  const upcoming = launch.status === "scheduled";
  const visibleToAll = live || upcoming;
  const [comments, categories] = await Promise.all([getComments(launch.id).catch(() => []), listCategories().catch(() => [])]);
  const related = live ? await getRelatedLaunches(launch, categories, user?.id ?? null).catch(() => []) : [];
  const productUrl = safeExternal(launch.product_url);
  const video = launch.demo_video_url ? safeExternal(launch.demo_video_url) : null;
  const pageUrl = `${getSiteUrl()}/launches/${launch.slug}`;
  const loginHref = `/login?next=${encodeURIComponent(`/launches/${launch.slug}`)}`;
  const statusInfo = LAUNCH_STATUS_LABELS[launch.status];
  const paragraphs = (launch.description ?? "").split(/\n{2,}/).map((p) => p.trim()).filter(Boolean);
  const total = countVisible(comments);
  const rules = await getLaunchRules();
  const maker = launch.maker;
  const supabase = await createClient();
  // Before launch day the public sees a teaser; the maker's team and staff see everything.
  const { data: staff } = user && upcoming ? await supabase.rpc("is_staff") : { data: false };
  const teaser = upcoming && !launch.canEdit && !staff;
  const ended = live && !competitionActive;
  const result = live ? await getLaunchResult(launch.id) : null;
  const rank = result?.rank ?? null;
  const medal = medalFor(rank, Boolean(result?.final));
  const hours = launch.competition_started_at && launch.competition_ends_at ? Math.round((new Date(launch.competition_ends_at).getTime() - new Date(launch.competition_started_at).getTime()) / 3_600_000) : null;
  const { data: reminder } = user && upcoming ? await supabase.from("launch_reminders").select("launch_id").eq("launch_id", launch.id).eq("user_id", user.id).maybeSingle() : { data: null };
  const { data: makerFoundingSupporter } = maker ? await supabase.rpc("member_is_founding_supporter", { p_user: maker.id }) : { data: false };

  const voteTrend = live && !launch.is_demo ? await getVoteTrend([launch.id], { buckets: 24, bucketMs: 3_600_000, end: launch.competition_ends_at ? new Date(launch.competition_ends_at) : undefined }) : [];
  const demoThumb = video ? youtubeThumb(video) ?? launch.media[0]?.url ?? null : null;
  const galleryMedia = video ? launch.media : launch.media.slice(1);
  const heroMedia = !video ? launch.media[0] ?? null : null;
  const relatedItems = related.slice(0, 3).map((r) => ({ href: `/launches/${r.slug}`, name: r.name, tagline: r.tagline, logo: r.logo_url ?? r.startup?.logo_url ?? null, votes: r.vote_count }));
  const tabs: ProfileTabItem[] = [
    { id: "overview", label: "Overview", icon: "overview" },
    { id: "gallery", label: "Gallery", icon: "products" },
    { id: "discussion", label: "Discussion", icon: "discussion" },
    { id: "people", label: "Team", icon: "team" },
    ...(launch.canEdit ? [{ id: "analytics", label: "Analytics", icon: "analytics" as const, href: `/dashboard/launches/${launch.id}` }] : []),
  ];
  const metaItems = ([
    { label: upcoming ? "Launches" : "Launched", value: upcoming ? (launch.launch_date ? formatDate(launch.launch_date) : "Soon") : timeAgo(launch.published_at ?? launch.launch_date) || formatDate(launch.launch_date), icon: <CalendarDays /> },
    launch.startup ? { label: "Company", value: launch.startup.name, href: `/startups/${launch.startup.slug}`, icon: <Building2 /> } : null,
    productUrl && !teaser ? { label: "Website", value: hostOf(productUrl), href: productUrl, external: true, icon: <Globe /> } : null,
  ] as ({ label: string; value: string; href?: string; external?: boolean; icon: React.ReactNode } | null)[]).filter((x): x is { label: string; value: string; href?: string; external?: boolean; icon: React.ReactNode } => x !== null);

  return (
    <div className="min-h-screen">
      <div className="container-wide space-y-4 pt-5">
        {!visibleToAll && statusInfo ? (
          <Alert tone={launch.status === "rejected" || launch.status === "removed" ? "error" : "warning"} title={`${statusInfo.label} — only you and moderators can see this page`}>
            {statusInfo.help}
            {launch.moderation_note ? <> <strong>Moderator note:</strong> {launch.moderation_note}</> : null}{" "}
            {launch.canEdit ? <Link href={`/dashboard/launches/${launch.id}`} className="font-medium">Manage this launch</Link> : null}
          </Alert>
        ) : null}
        {upcoming ? <Alert tone="info" title={`Launching ${launch.launch_date ? formatDate(launch.launch_date) : "soon"}`}>{teaser ? "Voting and comments open when this launch goes live, and the full details unlock then." : "Voting and comments open when this launch goes live. Only your team and Buna staff can see the full page until then."}</Alert> : null}
        {ended ? <Alert tone="info" title="Voting has closed">This launch’s 24 hours are over{rank ? <> and its result is {result?.final ? "final" : "locked in"}: <strong>#{rank}</strong> with <strong className="tabular-nums">{launch.vote_count.toLocaleString()}</strong> votes</> : null}. The discussion stays open — keep asking questions and sharing updates.</Alert> : null}
        {launch.is_demo ? <Alert tone="info" title="Demo launch">This is a fictional product used to preview Buna.</Alert> : null}

        <ProfileHero
          hue={profileHue(launch.category?.slug, launch.name)}
          crumbs={[{ href: "/launches", label: "Launches" }, { label: launch.name }]}
          logo={<StartupLogo name={launch.name} src={launch.logo_url ?? launch.startup?.logo_url} websiteUrl={productUrl} size={136} className="!h-[104px] !w-[104px] rounded-[1.6rem] !bg-white p-3 shadow-[0_18px_40px_-20px_rgb(8_127_91/0.6)] ring-1 ring-black/5 sm:!h-[136px] sm:!w-[136px]" />}
          title={launch.name}
          titleChips={<>
            {launch.is_featured ? <span className="inline-flex items-center gap-1.5 rounded-full bg-primary-mint px-3.5 py-1 text-sm font-bold text-primary-deep">Featured<Star className="h-3.5 w-3.5 fill-current" aria-hidden="true" /></span> : null}
            {competitionActive ? <span className="inline-flex items-center gap-1.5 rounded-full bg-primary px-3 py-1 text-sm font-bold text-white"><span className="h-2 w-2 animate-pulse rounded-full bg-white" aria-hidden="true" />Live</span> : null}
            {medal ? <MedalBadge medal={medal} className="text-sm" /> : null}
          </>}
          tagline={launch.tagline}
          tags={<>
            {launch.category ? <HeroChip href={`/launches?category=${launch.category.slug}`}>{launch.category.name}</HeroChip> : null}
            {launch.tags.filter((t) => t.toLowerCase() !== launch.category?.name.toLowerCase()).map((t) => <HeroChip key={t} href={`/launches?tag=${encodeURIComponent(t)}`}>{t}</HeroChip>)}
          </>}
          secondary={<>
            {productUrl && !teaser ? (
              <a href={productUrl} target="_blank" rel="noopener noreferrer nofollow" className={heroPill}>
                <WebsiteFavicon url={productUrl} size={16} />Visit product<ExternalLink className="h-3.5 w-3.5" aria-hidden="true" /><span className="sr-only"> (opens in a new tab)</span>
              </a>
            ) : null}
            {visibleToAll ? <ShareMenu url={pageUrl} text={`${launch.name} on Buna`} referralCode={viewerCode} /> : null}
            {(live || launch.canEdit) ? (
              <details className="relative">
                <summary aria-label="More launch actions" className={`${heroPill} w-10 cursor-pointer list-none justify-center px-0`}><MoreHorizontal className="h-5 w-5" aria-hidden="true" /></summary>
                <div className="absolute left-0 z-40 mt-2 min-w-48 rounded-2xl border border-line bg-surface p-2 shadow-2xl">
                  {live ? <div className="px-2 py-1"><ReportDialog targetType="launch" targetId={launch.id} targetName={launch.name} signedIn={Boolean(user)} loginHref={loginHref}/></div> : null}
                  {launch.canEdit ? <Link href={`/dashboard/launches/${launch.id}`} className="block rounded-lg px-3 py-2 text-sm font-semibold text-ink no-underline hover:bg-primary-pale">Edit launch</Link> : null}
                </div>
              </details>
            ) : null}
          </>}
          actions={<>
            {competitionActive ? <VoteButton hero launchId={launch.id} name={launch.name} count={launch.vote_count} voted={launch.voted} signedIn={Boolean(user)} loginHref={loginHref} canVote={launch.canVote}/> : live ? <VoteButton hero disabledReason="Voting has closed" launchId={launch.id} name={launch.name} count={launch.vote_count} voted={launch.voted} signedIn={Boolean(user)} loginHref={loginHref} canVote={launch.canVote}/> : null}
            {upcoming ? <LaunchReminderButton launchId={launch.id} following={Boolean(reminder)} signedIn={Boolean(user)} loginHref={loginHref} /> : null}
          </>}
        />

        {!teaser ? <ProfileTabs items={tabs} label="Launch sections" /> : null}
      </div>

      <div className="container-wide grid gap-6 py-6 xl:grid-cols-[minmax(0,1fr)_24rem]">
        <div className="min-w-0 space-y-6">
          {teaser ? (
            <div className="rounded-3xl border border-dashed border-line bg-primary-pale p-10 text-center"><p className="text-lg font-bold">Not launched yet</p><p className="mx-auto mt-1 max-w-sm text-sm text-muted">Screenshots, the product story and discussion appear when {launch.name} goes live.</p></div>
          ) : <>
            <div className={video || heroMedia ? "grid gap-6 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]" : ""}>
              <ProfileCard id="overview" icon={<Info />} title={`About ${launch.name}`}>
                <div className="space-y-3">{paragraphs.length > 0 ? paragraphs.map((p, i) => <p key={i} className="whitespace-pre-line text-[15px] leading-relaxed text-ink/85">{p}</p>) : <p className="text-sm text-muted">No description yet.</p>}</div>
                <dl className="mt-6 grid grid-cols-2 gap-x-4 gap-y-5 border-t border-line pt-5 sm:grid-cols-3">
                  {metaItems.map((m) => <MetaItem key={m.label} icon={m.icon} label={m.label}>{m.href ? (m.external ? <a href={m.href} target="_blank" rel="noopener noreferrer nofollow" className="inline-flex items-center gap-1">{m.value}<ExternalLink className="h-3.5 w-3.5" aria-hidden="true" /><span className="sr-only"> (opens in a new tab)</span></a> : <Link href={m.href}>{m.value}</Link>) : m.value}</MetaItem>)}
                </dl>
              </ProfileCard>
              {/* eslint-disable @next/next/no-img-element */}
              {video ? (
                <a href={video} target="_blank" rel="noopener noreferrer nofollow" className="group relative block min-h-60 overflow-hidden rounded-3xl border border-line bg-primary-deep shadow-[0_10px_30px_-24px_rgb(15_23_42/0.35)]">
                  {demoThumb ? <img src={demoThumb} alt="" decoding="async" className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]" /> : <span aria-hidden="true" className="profile-wash absolute inset-0" style={{ "--h": profileHue(launch.category?.slug, launch.name) } as React.CSSProperties} />}
                  <span aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/5 to-black/10" />
                  <span aria-hidden="true" className="absolute left-1/2 top-1/2 flex h-16 w-16 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-white/90 bg-black/35 backdrop-blur transition-transform group-hover:scale-110"><Play className="ml-1 h-7 w-7 fill-white text-white" /></span>
                  <span className="absolute bottom-4 left-4 rounded-full bg-black/45 px-3.5 py-1.5 text-sm font-bold text-white backdrop-blur">Watch demo</span>
                  <span className="sr-only"> (opens in a new tab)</span>
                </a>
              ) : heroMedia ? (
                <a href={heroMedia.url} target="_blank" rel="noopener noreferrer" className="group relative block min-h-60 overflow-hidden rounded-3xl border border-line bg-primary-pale">
                  <img src={heroMedia.url} alt={heroMedia.alt_text ?? `${launch.name} screenshot`} decoding="async" className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]" />
                  <span className="sr-only"> (opens full size in a new tab)</span>
                </a>
              ) : null}
            </div>

            {galleryMedia.length > 0 ? (
              <ProfileCard id="gallery" icon={<Images />} title="Product gallery">
                <ul className="-mx-1 flex snap-x snap-mandatory gap-3 overflow-x-auto px-1 pb-2">{galleryMedia.map((m) => <li key={m.id} className="w-[min(78vw,26rem)] shrink-0 snap-start"><a href={m.url} target="_blank" rel="noopener noreferrer" className="block"><img src={m.url} alt={m.alt_text ?? launch.name + " screenshot"} loading="lazy" decoding="async" className="aspect-video w-full rounded-2xl border border-line object-cover"/><span className="sr-only"> (opens full size in a new tab)</span></a></li>)}</ul>
              </ProfileCard>
            ) : null}
            {/* eslint-enable @next/next/no-img-element */}
          </>}

          {visibleToAll && !teaser ? (
            <ProfileCard id="discussion" icon={<MessageCircle />} title={<>Comments <span className="font-semibold text-muted tabular-nums">({total})</span></>}>
              <CommentThread launchId={launch.id} comments={comments} viewerId={user?.id ?? null} canComment={live} loginHref={loginHref}/>
            </ProfileCard>
          ) : null}
          {visibleToAll && !teaser && !launch.is_demo ? <MarketingKit referralCode={viewerCode} kind="launches" slug={launch.slug} name={launch.name} tagline={launch.tagline} site={getSiteUrl()} upcoming={upcoming} /> : null}
        </div>

        <aside className="space-y-6 xl:sticky xl:top-36 xl:self-start">
          {live ? (
            <StatsCard title="Launch stats" stats={[
              { label: ended ? "Final votes" : "Upvotes", value: compactNumber(launch.vote_count) },
              { label: "Comments", value: compactNumber(total) },
              { label: rank ? (ended ? "Final rank" : "Rank today") : "Rank", value: rank ? `#${rank}` : "—" },
            ]} trend={voteTrend} trendLabel="Upvotes during launch day" />
          ) : null}
          {live ? (
            <ProfileCard icon={<Timer />} title={competitionActive ? "Launch day" : "Result"}>
              <div className="space-y-3">
                {competitionActive && launch.competition_ends_at ? <Countdown endsAt={launch.competition_ends_at} /> : <p className="text-sm text-muted">Competition complete{hours ? ` after ${hours} hours` : ""}.</p>}
                {user && !launch.canVote ? <p className="text-xs text-muted">You’re on this launch’s team, so you can’t vote for it.</p> : null}
                {medal ? <MedalBadge medal={medal} /> : null}
                {result ? <p className="text-xs text-muted">{result.final ? "Final result" : "Result so far"} · {formatDate(result.day)} · {result.total} {result.total === 1 ? "launch" : "launches"} · <Link href={`/leaderboard?period=daily&date=${result.day}`} className="font-semibold">See the leaderboard</Link></p> : null}
              </div>
            </ProfileCard>
          ) : null}
          <RelatedCard title="Related launches" items={relatedItems} viewAllHref={launch.category ? `/launches?category=${launch.category.slug}` : "/launches"} />
          <ProfileCard id="people" icon={<Users />} title="People & details">
            <div className="space-y-4">
              {maker ? <div className="flex items-center gap-3"><Avatar name={maker.display_name} src={maker.avatar_url} size={48}/><div className="min-w-0"><Link href={"/users/" + maker.username} className="block truncate font-semibold text-ink no-underline hover:underline">{maker.display_name || "@" + maker.username}</Link><p className="truncate text-sm text-muted">@{maker.username} · Maker</p>{makerFoundingSupporter ? <Badge tone="green">Founding Supporter</Badge> : null}</div></div> : null}
              {launch.startup ? <Link href={"/startups/" + launch.startup.slug} className="-mx-2 flex items-center gap-3 rounded-2xl p-2 no-underline hover:bg-primary-pale"><StartupLogo name={launch.startup.name} src={launch.startup.logo_url} size={40} className="rounded-xl"/><span className="min-w-0"><span className="block truncate font-semibold text-ink">{launch.startup.name}</span><span className="block text-sm text-muted">View company profile</span></span></Link> : null}
              {launch.startup ? <p className="border-t border-line pt-3 text-sm"><Link href={`/community?startup=${launch.startup.slug}#start-discussion`} className="font-semibold">Discuss {launch.startup.name} in the community</Link></p> : null}
            </div>
          </ProfileCard>
          {launch.canEdit && launch.status === "published" && !launch.is_demo ? <ProfileCard icon={<Award />} title="Featured on Buna badge"><EmbedBadge origin={getPublicEnv().NEXT_PUBLIC_SITE_URL} slug={launch.slug} name={launch.name} /></ProfileCard> : null}
          {launch.canEdit ? <ProfileCard icon={<ListChecks />} title="Launch status"><LaunchTimeline status={launch.status} endsAt={launch.competition_ends_at} reviewed={rules.mode === "review"} /></ProfileCard> : null}
          <details className="rounded-3xl border border-line bg-surface p-5"><summary className="cursor-pointer text-sm font-bold">How launches and voting work</summary><div className="mt-3"><LaunchRulesList rules={rules} /></div></details>
        </aside>
      </div>
    </div>
  );
}
