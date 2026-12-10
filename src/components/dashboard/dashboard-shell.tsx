import Link from "next/link";
import { ArrowRight, Rocket, Search } from "lucide-react";
import { Logo } from "@/components/layout/logo";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { UserMenu } from "@/components/layout/user-menu";
import { LanguageSwitcher } from "@/components/i18n/language-switcher";
import { NotificationBell } from "@/components/notifications/notification-bell";
import { DashboardNav, type DashboardNavProps } from "./dashboard-nav";
import { DashboardMobileMenu } from "./dashboard-mobile-menu";
import type { Theme } from "@/lib/theme/theme";
import type { Lang } from "@/lib/i18n/config";

/** Workspace chrome from the dashboard mockup: left sidebar with a launch card, slim top bar with search and account controls. */
export function DashboardShell({ nav, user, theme, lang, unread, children }: {
  nav: Omit<DashboardNavProps, "onNavigate">;
  user: { name: string; username: string; avatarUrl: string | null; showAdmin: boolean };
  theme: Theme; lang: Lang; unread: number; children: React.ReactNode;
}) {
  return (
    <div className="dash-shell min-h-dvh lg:grid lg:grid-cols-[17rem_minmax(0,1fr)]">
      <aside aria-label="Workspace menu" className="dash-sidebar sticky top-0 hidden h-dvh flex-col border-r border-line/70 px-4 py-6 lg:flex">
        <div className="px-3 pb-6"><Logo /></div>
        <div className="-mx-1 min-h-0 flex-1 overflow-y-auto px-1 [scrollbar-width:thin]"><DashboardNav {...nav} /></div>
        <div className="mt-4 rounded-3xl border border-line/70 bg-surface/80 p-5 text-center shadow-sm">
          <Rocket className="mx-auto h-8 w-8 text-primary" aria-hidden="true" />
          <p className="mt-2 font-bold text-ink">Submit a Launch</p>
          <p className="mt-1 text-sm leading-snug text-muted">Share your innovation with the Buna community.</p>
          <Link href="/launches/submit" className="mt-4 inline-flex h-10 items-center gap-1.5 rounded-full bg-primary px-5 text-sm font-semibold text-white no-underline hover:bg-primary-deep">Get Started<ArrowRight className="h-4 w-4" aria-hidden="true" /></Link>
        </div>
      </aside>
      <div className="min-w-0">
        <header className="sticky top-0 z-30 border-b border-line/60 bg-surface/85 backdrop-blur-md lg:border-none lg:bg-transparent lg:backdrop-blur-none">
          <div className="flex h-[4.75rem] items-center gap-2 px-4 sm:px-6 lg:h-24 lg:px-8">
            <DashboardMobileMenu {...nav} />
            <span className="lg:hidden"><Logo /></span>
            <form action="/startups" method="get" role="search" aria-label="Search Buna" className="hidden h-14 w-full max-w-xl items-center gap-3 rounded-full bg-pale px-5 ring-1 ring-line/60 transition focus-within:bg-surface focus-within:ring-primary/40 md:flex lg:bg-surface/90">
              <Search className="h-5 w-5 shrink-0 text-muted" aria-hidden="true" />
              <label htmlFor="dash-q" className="sr-only">Search Buna</label>
              <input id="dash-q" name="q" type="search" maxLength={80} placeholder="Search Buna..." className="min-w-0 flex-1 bg-transparent text-base text-ink outline-none placeholder:text-muted" />
            </form>
            <div className="ml-auto flex items-center gap-1.5 sm:gap-2">
              <Link href="/startups" aria-label="Search Buna" className="hidden h-11 w-11 sm:inline-flex items-center justify-center rounded-full text-ink no-underline hover:bg-pale md:hidden"><Search className="h-5 w-5" aria-hidden="true" /></Link>
              <span className="hidden sm:inline-flex"><ThemeToggle initial={theme} /></span>
              <LanguageSwitcher initial={lang} compact />
              <NotificationBell unread={unread} />
              <UserMenu {...user} />
            </div>
          </div>
        </header>
        <div className="workspace px-4 pb-12 pt-4 sm:px-6 lg:px-8 lg:pt-0">{children}</div>
      </div>
    </div>
  );
}
