import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Globe, MapPin } from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { buttonStyles } from "@/components/ui/button";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { FollowButton } from "@/components/social/follow-button";
import { BlockButton } from "@/components/social/block-button";
import { ProfileShareButton } from "@/components/social/profile-share-button";
import { SocialLinks } from "@/components/social/social-links";
import { ReportDialog } from "@/components/startups/report-dialog";
import { StartupLogo } from "@/components/startups/startup-logo";
import { getUser } from "@/lib/auth/session";
import { formatDate } from "@/lib/format";
import { getBlockedMembers, getPublicProfileNetworkCount, getPublicUser, getUserLaunches, getUserStartups, isBlocking, isFollowing, locationOf } from "@/lib/social/queries";
import { getUserCommunityThreads } from "@/lib/community/queries";
import { communityCategoryLabel } from "@/lib/community/constants";

type Props = { params: Promise<{ username: string }> };
const NAME_RE = /^[a-z0-9][a-z0-9_-]{2,29}$/;

function safeExternal(url: string | null): string | null {
  if (!url) return null;
  try { const u = new URL(url); return u.protocol === "http:" || u.protocol === "https:" ? u.toString() : null; } catch { return null; }
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { username } = await params;
  const name = username.toLowerCase();
  const u = NAME_RE.test(name) ? await getPublicUser(name) : null;
  if (!u) {
    const viewer = await getUser();
    const blocked = viewer ? (await getBlockedMembers()).find((member) => member.username.toLowerCase() === name) : null;
    return blocked
      ? { title: blocked.display_name || `@${blocked.username}`, robots: { index: false, follow: false } }
      : { title: "Member not found", robots: { index: false } };
  }
  return {
    title: u.display_name || `@${u.username}`,
    description: u.is_public_profile && u.headline ? u.headline : `${u.display_name || u.username} on Buna`,
    alternates: { canonical: `/users/${u.username}` },
    // Members who haven't made their profile public are never indexed.
    robots: u.is_public_profile ? undefined : { index: false, follow: false },
  };
}

export default async function UserPage({ params }: Props) {
  const { username } = await params;
  const name = username.toLowerCase();
  if (!NAME_RE.test(name)) notFound();
  const viewer = await getUser();
  const u = await getPublicUser(name);
  // A member who blocked this profile owner is intentionally omitted from public_profiles.
  // Resolve only the viewer's own blocked list so the blocker can still manage the block here.
  const blockedMember = !u && viewer
    ? (await getBlockedMembers()).find((member) => member.username.toLowerCase() === name) ?? null
    : null;
  if (!u && !blockedMember) notFound();
  if (blockedMember) {
    return (
      <div className="container-page space-y-6 py-8">
        <header className="flex items-center gap-4">
          <Avatar name={blockedMember.display_name} src={blockedMember.avatar_url} size={80} />
          <div className="min-w-0">
            <h1 className="text-2xl font-bold">{blockedMember.display_name || `@${blockedMember.username}`}</h1>
            <p className="text-sm text-muted">@{blockedMember.username}</p>
          </div>
        </header>
        <Card>
          <CardBody className="flex flex-col items-start gap-3">
            <div>
              <h2 className="font-semibold">You have blocked this person.</h2>
              <p className="mt-1 text-sm text-muted">Their profile and content are hidden while the block is active. Unblocking restores access, but you’ll need to follow them again if you want to.</p>
            </div>
            <BlockButton targetId={blockedMember.id} targetName={blockedMember.display_name || blockedMember.username} blocked />
          </CardBody>
        </Card>
      </div>
    );
  }
  if (!u) notFound();
  const isMe = viewer?.id === u.id;
  const showDetails = u.is_public_profile || isMe;
  const networkVisible = isMe || (u.is_public_profile && u.show_network);
  const [startups, launches, communityPosts, followers, following, followingTotal, blocked] = await Promise.all([
    showDetails ? getUserStartups(u.id) : Promise.resolve([]),
    showDetails ? getUserLaunches(u.id) : Promise.resolve([]),
    showDetails ? getUserCommunityThreads(u.id) : Promise.resolve([]),
    networkVisible ? getPublicProfileNetworkCount(u.id, "followers") : Promise.resolve(0),
    isFollowing(viewer?.id ?? null, "user", u.id),
    networkVisible ? getPublicProfileNetworkCount(u.id, "following") : Promise.resolve(0),
    !isMe && viewer ? isBlocking(viewer.id, u.id) : Promise.resolve(false),
  ]);
  const site = showDetails ? safeExternal(u.website_url) : null;
  const location = showDetails ? locationOf(u) : "";
  const loginHref = `/login?next=${encodeURIComponent(`/users/${u.username}`)}`;

  return (
    <div className="container-page space-y-6 py-8">
      <header className="flex flex-col gap-5 sm:flex-row sm:items-start">
        <Avatar name={u.display_name} src={u.avatar_url} size={96} />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2"><h1 className="text-3xl font-bold">{u.display_name || `@${u.username}`}</h1>{u.account_type ? <Badge tone={u.account_type === "investor" ? "green" : "neutral"}>{u.account_type === "investor" ? "Investor" : "Founder / Business"}</Badge> : null}{u.is_founding_supporter ? <Badge tone="green">Founding Supporter</Badge> : null}</div>
          <p className="text-muted"><Link href={`/users/${u.username}`} className="no-underline hover:underline">@{u.username}</Link></p>
          {showDetails && u.headline ? <p className="mt-2 max-w-2xl text-lg">{u.headline}</p> : null}
          {showDetails && (u.professional_role || u.founder_status) ? <p className="mt-1 text-sm text-muted">{[u.professional_role, u.founder_status?.replace(/_/g, " ")].filter(Boolean).join(" · ")}</p> : null}
          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted">
            {location ? <span className="inline-flex items-center gap-1"><MapPin className="h-4 w-4" aria-hidden="true" />{location}</span> : null}
            {site ? <a href={site} target="_blank" rel="noopener noreferrer nofollow" className="inline-flex items-center gap-1"><Globe className="h-4 w-4" aria-hidden="true" />{new URL(site).host.replace(/^www\./, "")}<span className="sr-only"> (opens in a new tab)</span></a> : null}
          </div>
          {showDetails ? <SocialLinks links={u.social_links} primaryContactMethod={u.primary_contact_method} contactEmail={u.contact_email} websiteUrl={u.website_url} /> : null}
          <div className="mt-4 flex flex-wrap items-center gap-3">
            {isMe ? <Link href="/dashboard/profile" className={buttonStyles("secondary", "sm")}>Edit profile</Link> : (
              <>
                <FollowButton targetType="user" targetId={u.id} name={u.display_name || u.username} following={following} count={networkVisible ? followers : undefined} signedIn={Boolean(viewer)} loginHref={loginHref} returnTo={`/users/${u.username}`} />
                {viewer ? <BlockButton targetId={u.id} targetName={u.display_name || u.username} blocked={blocked} /> : null}
                <ReportDialog targetType="user" targetId={u.id} targetName={u.display_name || `@${u.username}`} signedIn={Boolean(viewer)} loginHref={loginHref} />
              </>
            )}
            <ProfileShareButton username={u.username} />
          </div>
          {networkVisible ? <nav aria-label="Member network" className="mt-3 flex gap-4 text-sm"><Link href={`/users/${u.username}/followers`} className="text-muted no-underline hover:text-ink"><strong className="text-ink tabular-nums">{followers}</strong> followers</Link><Link href={`/users/${u.username}/following`} className="text-muted no-underline hover:text-ink"><strong className="text-ink tabular-nums">{followingTotal}</strong> following</Link></nav> : null}
        </div>
      </header>

      {!showDetails ? (
        <p className="rounded-md border border-line bg-primary-pale p-4 text-sm text-muted">This member hasn’t made their profile public, so only their name and photo are shown.</p>
      ) : (
        <div className="grid gap-6 lg:grid-cols-[1fr_20rem]">
          <div className="min-w-0 space-y-6">
            {u.bio ? <Card><CardHeader><h2 className="font-semibold">About</h2></CardHeader><CardBody><p className="whitespace-pre-line text-[15px] leading-relaxed">{u.bio}</p></CardBody></Card> : null}
            <Card>
              <CardHeader><h2 className="font-semibold">Launches</h2></CardHeader>
              <CardBody>
                {launches.length === 0 ? <p className="text-sm text-muted">No launches yet.</p> : (
                  <ul className="divide-y divide-line">
                    {launches.map((l) => (
                      <li key={l.id} className="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
                        <StartupLogo name={l.name} src={l.logo_url} size={40} />
                        <div className="min-w-0 flex-1"><Link href={`/launches/${l.slug}`} className="font-medium text-ink no-underline hover:underline">{l.name}</Link>{l.is_demo ? <Badge tone="warning" className="ml-2">Demo</Badge> : null}<p className="truncate text-sm text-muted">{l.tagline}</p></div>
                        <span className="text-xs text-muted tabular-nums">{l.vote_count} votes · {formatDate(l.published_at)}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </CardBody>
            </Card>
            {communityPosts.length > 0 ? (
              <Card>
                <CardHeader><h2 className="font-semibold">Community posts</h2></CardHeader>
                <CardBody>
                  <ul className="divide-y divide-line">
                    {communityPosts.map((post) => (
                      <li key={post.id} className="py-3 first:pt-0 last:pb-0">
                        <Link href={"/community/" + post.id} className="font-medium text-ink no-underline hover:underline">{post.title}</Link>
                        <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted">
                          <span>{communityCategoryLabel(post.category)}</span><span>·</span>
                          <time dateTime={post.created_at}>{formatDate(post.created_at)}</time><span>·</span>
                          <span>{post.reply_count} {post.reply_count === 1 ? "reply" : "replies"}</span>
                        </div>
                      </li>
                    ))}
                  </ul>
                </CardBody>
              </Card>
            ) : null}

          </div>
          <aside className="space-y-4">
            {startups.length > 0 ? (
              <Card>
                <CardHeader><h2 className="font-semibold">Startups</h2></CardHeader>
                <CardBody>
                  <ul className="space-y-3">
                    {startups.map((s) => (
                      <li key={s.id} className="flex items-center gap-3">
                        <StartupLogo name={s.name} src={s.logo_url} size={36} />
                        <div className="min-w-0"><Link href={`/startups/${s.slug}`} className="block truncate font-medium text-ink no-underline hover:underline">{s.name}</Link>{s.public_title ? <p className="truncate text-sm text-muted">{s.public_title}</p> : null}</div>
                      </li>
                    ))}
                  </ul>
                </CardBody>
              </Card>
            ) : null}
            {u.expertise.length > 0 ? (
              <Card><CardHeader><h2 className="font-semibold">Expertise</h2></CardHeader><CardBody className="flex flex-wrap gap-2">{u.expertise.map((e) => <Badge key={e}>{e}</Badge>)}</CardBody></Card>
            ) : null}
            {u.interests.length > 0 ? <Card><CardHeader><h2 className="font-semibold">Professional interests</h2></CardHeader><CardBody className="flex flex-wrap gap-2">{u.interests.map((interest) => <Badge key={interest}>{interest.replace(/-/g, " ")}</Badge>)}</CardBody></Card> : null}
          </aside>
        </div>
      )}
    </div>
  );
}
