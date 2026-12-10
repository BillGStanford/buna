import { viewerMode } from "@/lib/viewer";
import Link from "next/link";
import { Plus, Search } from "lucide-react";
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
    <header className="sticky top-0 z-40 border-b border-line bg-surface/95 shadow-[0_1px_2px_rgba(23,43,36,0.04)] backdrop-blur">
      <div className="container-page flex min-h-[4.5rem] items-center justify-between gap-4">
        <div className="flex min-w-0 items-center gap-5"><Logo /><PrimaryNav items={items} /></div>
        <div className="flex shrink-0 items-center gap-2">
          <Link href="/startups" aria-label="Search startups" className="hidden h-10 w-10 items-center justify-center rounded-full text-ink hover:bg-pale 2xl:flex"><Search className="h-[18px] w-[18px]" aria-hidden="true" /></Link>
          {user && profile ? <Link href="/launches/submit" className={`hidden md:inline-flex ${buttonStyles("primary","md")}`}><Plus className="h-4 w-4" aria-hidden="true" />Submit</Link> : null}
          {user && profile ? <Link href="/dashboard" className="hidden whitespace-nowrap rounded-full border border-line px-3 py-1 text-xs font-semibold text-muted no-underline 2xl:inline-flex"><span className="sr-only">Browsing as </span>{viewerMode(profile.professional_role)}</Link> : null}
          <ThemeToggle initial={theme} />
          <span className="hidden 2xl:block"><ShareMenu url={`${getSiteUrl()}/`} text="Discover startups and founders on Buna" referralCode={profile?.referral_code} variant="ghost" /></span>
          {user && profile ? <NotificationBell unread={unread} /> : null}
          {user && profile ? <UserMenu name={profile.display_name} username={profile.username} avatarUrl={profile.avatar_url} showAdmin={isStaff(profile.role)} /> :
            <div className="hidden items-center gap-2 md:flex"><Link href="/login" className={buttonStyles("ghost","md")}>Sign in</Link><Link href="/signup" className={buttonStyles("primary","md")}>Create account</Link></div>}
          <MobileNav items={items} signedIn={Boolean(user)} />
          <LanguageSwitcher initial={lang} />
        </div>
      </div>
    </header>
  );
}
