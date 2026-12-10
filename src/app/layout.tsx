import type { Metadata, Viewport } from "next";
import { HideOn } from "@/components/layout/hide-on";
import "@fontsource-variable/inter";
// Ethiopic script for Amharic. unicode-range means these files only download when Ge'ez text is on screen.
import "@fontsource/noto-sans-ethiopic/400.css";
import "@fontsource/noto-sans-ethiopic/600.css";
import "@fontsource/noto-sans-ethiopic/700.css";
import "./globals.css";
import { SiteHeader } from "@/components/layout/site-header";
import { SiteFooter } from "@/components/layout/site-footer";
import { ToastProvider } from "@/components/ui/toast";
import { getSiteUrl } from "@/lib/env";
import { siteConfig } from "@/config/site";
import { getUser } from "@/lib/auth/session";
import { cookies } from "next/headers";
import { parseTheme, THEME_COOKIE } from "@/lib/theme/theme";
import { LANG_COOKIE, LANGUAGE_OPTIONS, parseLang } from "@/lib/i18n/config";
import { PageTranslator } from "@/components/i18n/page-translator";
import { PlatformAnalyticsTracker } from "@/components/analytics/platform-analytics-tracker";

// The header is user-aware, so every route renders per request. This also guarantees private pages
// can never be prerendered at build time (e.g. a CI build without environment variables).
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  metadataBase: new URL(getSiteUrl()),
  title: { default: `${siteConfig.name} — African startups, discovered`, template: `%s · ${siteConfig.name}` },
  description: siteConfig.description,
  applicationName: siteConfig.name,
  openGraph: {
    type: "website",
    siteName: siteConfig.name,
    title: `${siteConfig.name} — ${siteConfig.tagline}`,
    description: siteConfig.description,
  },
  twitter: { card: "summary_large_image", title: siteConfig.name, description: siteConfig.description },
  alternates: { canonical: "/" },
};

export const viewport: Viewport = {
  themeColor: "#087F5B",
  width: "device-width",
  initialScale: 1,
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const user = await getUser();
  const jar = await cookies();
  const theme = parseTheme(jar.get(THEME_COOKIE)?.value);
  const lang = parseLang(jar.get(LANG_COOKIE)?.value);
  return (
    // data-i18n="pending" briefly hides the English text on first paint while the Amharic is applied
    // (see globals.css; it always reveals within 2s even if scripts fail).
    <html lang={LANGUAGE_OPTIONS[lang].htmlLang} className={theme === "dark" ? "dark" : undefined} data-i18n={lang === "am" ? "pending" : undefined} suppressHydrationWarning>
      <body className="flex min-h-screen flex-col">
        <a href="#main" className="skip-link">Skip to content</a>
        <ToastProvider>
          <PageTranslator lang={lang} />
          <PlatformAnalyticsTracker enabled={!user && process.env.NODE_ENV === "production" && process.env.VERCEL_ENV !== "preview"} />
          <HideOn path="/admin" section><HideOn path="/dashboard" section><SiteHeader theme={theme} lang={lang} /></HideOn></HideOn>
          <main id="main" className="flex-1">{children}</main>
          <HideOn path="/admin" section><HideOn path="/dashboard" section><SiteFooter /></HideOn></HideOn>
        </ToastProvider>
      </body>
    </html>
  );
}
