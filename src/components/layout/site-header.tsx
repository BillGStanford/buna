import Link from "next/link";
import { Search } from "lucide-react";
import { Logo } from "./logo";
import { MobileNav } from "./mobile-nav";
import { UserMenu } from "./user-menu";
import { getProfile, getUser } from "@/lib/auth/session";
import { isStaff } from "@/lib/permissions";
import { NotificationBell } from "@/components/notifications/notification-bell";
import { unreadCount } from "@/lib/notifications/queries";
import { ThemeToggle } from "./theme-toggle";
import type { Theme } from "@/lib/theme/theme";
import type { Lang } from "@/lib/i18n/config";
import { LanguageSwitcher } from "@/components/i18n/language-switcher";
import { PrimaryNav } from "./primary-nav";
import { ShareMenu } from "@/components/social/share-menu";
import { getSiteUrl } from "@/lib/env";

export async function SiteHeader({ theme = "light", lang = "en" }: { theme?: Theme; lang?: Lang }) {
  const user = await getUser();
  const profile = user ? await getProfile() : null;
  const unread = user ? await unreadCount(user.id) : 0;
  const signedIn = Boolean(user && profile);

  return (
    <header className="site-header sticky top-0 z-40 border-b border-line/70 bg-surface/90 backdrop-blur-md supports-[backdrop-filter]:bg-surface/80">
      <div className="container-wide flex h-[4.75rem] items-center gap-3 xl:gap-5">
        <Logo />
        <div className="min-w-0 flex-1 xl:pl-4"><PrimaryNav /></div>
        <div className="flex shrink-0 items-center justify-end gap-1.5 sm:gap-2">
          <form action="/startups" method="get" role="search" aria-label="Search Buna"
            className="hidden h-11 items-center gap-2.5 rounded-full bg-pale px-4 ring-1 ring-transparent transition focus-within:bg-surface focus-within:ring-primary/40 md:flex xl:hidden 2xl:flex">
            <Search className="h-[18px] w-[18px] shrink-0 text-muted" aria-hidden="true" />
            <label htmlFor="header-q" className="sr-only">Search startups and founders</label>
            <input id="header-q" name="q" type="search" maxLength={80} placeholder="Search startups, founders..."
              className="w-44 min-w-0 bg-transparent text-[15px] text-ink outline-none placeholder:text-muted lg:w-52 2xl:w-64" />
          </form>
          <Link href="/startups" aria-label="Search startups and founders" className="hidden h-11 w-11 items-center justify-center rounded-full bg-pale text-ink no-underline hover:bg-primary-mint xl:inline-flex 2xl:hidden"><Search className="h-[18px] w-[18px]" aria-hidden="true" /></Link>
          <ThemeToggle initial={theme} />
          <LanguageSwitcher initial={lang} compact />
          {signedIn && user && profile ? (
            <>
              <span className="hidden 2xl:inline-flex">
                <ShareMenu url={getSiteUrl() + "/"} text="Discover startups and founders on Buna" referralCode={profile.referral_code} variant="ghost" />
              </span>
              <NotificationBell unread={unread} />
              <UserMenu name={profile.display_name} username={profile.username} avatarUrl={profile.avatar_url} showAdmin={isStaff(profile.role)} />
            </>
          ) : (
            <Link href="/login" className="hidden h-11 items-center rounded-full bg-primary px-6 text-[15px] font-semibold text-white no-underline shadow-sm transition-colors hover:bg-primary-deep sm:inline-flex">Sign In</Link>
          )}
          <MobileNav signedIn={signedIn} />
        </div>
      </div>
    </header>
  );
}
