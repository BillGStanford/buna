import { viewerMode } from "@/lib/viewer";
import Link from "next/link";
import { Plus } from "lucide-react";
import { Logo } from "./logo";
import { MobileNav } from "./mobile-nav";
import { UserMenu } from "./user-menu";
import { buttonStyles } from "@/components/ui/button";
import { availableNav, primaryNav } from "@/config/site";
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
  const items = availableNav(primaryNav);
  const unread = user ? await unreadCount(user.id) : 0;

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-surface shadow-[0_1px_2px_rgba(23,43,36,0.04)]">
      <div className="container-page grid min-h-[4.5rem] grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-4 xl:gap-6">
        <Logo />
        <div className="min-w-0"><PrimaryNav items={items} /></div>
        <div className="flex shrink-0 items-center justify-end gap-1.5 sm:gap-2">
          {user && profile ? (
            <Link href="/launches/submit" className={"hidden whitespace-nowrap " + buttonStyles("primary", "md") + " 2xl:inline-flex"}>
              <Plus className="h-4 w-4" aria-hidden="true" />Submit a launch
            </Link>
          ) : null}
          {user && profile ? (
            <Link href="/dashboard" className="hidden whitespace-nowrap rounded-full border border-line px-3 py-2 text-xs font-semibold text-muted no-underline transition-colors hover:border-primary/30 hover:bg-pale 2xl:inline-flex">
              {viewerMode(profile.professional_role)}
            </Link>
          ) : null}
          <ThemeToggle initial={theme} />
          {user && profile ? (
            <span className="hidden 2xl:inline-flex">
              <ShareMenu url={getSiteUrl() + "/"} text="Discover startups and founders on Buna" referralCode={profile.referral_code} variant="ghost" />
            </span>
          ) : null}
          {user && profile ? <NotificationBell unread={unread} /> : null}
          {user && profile ? (
            <UserMenu name={profile.display_name} username={profile.username} avatarUrl={profile.avatar_url} showAdmin={isStaff(profile.role)} />
          ) : (
            <div className="hidden items-center gap-2 md:flex">
              <Link href="/login" className={buttonStyles("ghost", "md")}>Sign in</Link>
              <Link href="/signup" className={buttonStyles("primary", "md")}>Create account</Link>
            </div>
          )}
          <MobileNav items={items} signedIn={Boolean(user)} />
          <LanguageSwitcher initial={lang} />
        </div>
      </div>
    </header>
  );
}
