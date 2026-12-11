import { HomeHero } from "@/components/home/home-hero";
import { CtaBanner, GettingNoticed, Insights, StatsBand, TrendingLaunches } from "@/components/home/home-sections";
import { getPlatformStats } from "@/lib/stats";
import { getUser } from "@/lib/auth/session";
import { createLogger } from "@/lib/logger";
import { getHomeData } from "@/lib/startups/queries";
import { getTrendingForHome, getPopularStartups, type LaunchCardData } from "@/lib/launches/queries";
import { listCommunityThreads, type CommunityThread } from "@/lib/community/queries";
import { Alert } from "@/components/ui/alert";

const log = createLogger("home");

export default async function HomePage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const { notice } = await searchParams;
  const user = await getUser();
  let data: Awaited<ReturnType<typeof getHomeData>> = { featured: [], recent: [], categories: [] };
  try { data = await getHomeData(); } catch (err) { log.error("home data failed", err); }

  let trending: LaunchCardData[] = [];
  let popular: Awaited<ReturnType<typeof getPopularStartups>> = [];
  let discussions: CommunityThread[] = [];
  try { trending = await getTrendingForHome(user?.id ?? null, 3); } catch (err) { log.error("trending launches failed", err); }
  try { popular = await getPopularStartups(3); } catch (err) { log.error("popular startups failed", err); }
  try { discussions = (await listCommunityThreads()).slice(0, 3); } catch (err) { log.error("community preview failed", err); }

  const { recent } = data;
  const stats = await getPlatformStats();
  return (
    <>
      {notice === "account_deleted" ? <div className="container-page pt-5"><Alert tone="success">Your account has been deleted. Thanks for being part of Buna.</Alert></div> : null}

      <HomeHero stats={stats} recent={recent} />

      <TrendingLaunches launches={trending} signedIn={Boolean(user)} loginHref="/login?next=%2F" />
      <GettingNoticed popular={popular} />
      <StatsBand stats={stats} />
      <Insights threads={discussions} />
      <CtaBanner signedIn={Boolean(user)} />
    </>
  );
}
