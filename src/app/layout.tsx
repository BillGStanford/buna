import type { Metadata, Viewport } from "next";
import { HideOn } from "@/components/layout/hide-on";
import "@fontsource-variable/inter";
import "./globals.css";
import { SiteHeader } from "@/components/layout/site-header";
import { SiteFooter } from "@/components/layout/site-footer";
import { ToastProvider } from "@/components/ui/toast";
import { getSiteUrl } from "@/lib/env";
import { siteConfig } from "@/config/site";
import { getUser } from "@/lib/auth/session";
import { cookies } from "next/headers";
import { parseTheme, THEME_COOKIE } from "@/lib/theme/theme";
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
  const theme = parseTheme((await cookies()).get(THEME_COOKIE)?.value);
  return (
    <html lang="en" className={theme === "dark" ? "dark" : undefined}>
      <body className="flex min-h-screen flex-col">
        <a href="#main" className="skip-link">Skip to content</a>
        <ToastProvider>
          <PlatformAnalyticsTracker enabled={!user && process.env.NODE_ENV === "production" && process.env.VERCEL_ENV !== "preview"} />
          <HideOn path="/admin" section><SiteHeader theme={theme} /></HideOn>
          <main id="main" className="flex-1">{children}</main>
          <HideOn path="/admin" section><HideOn path="/signup"><SiteFooter /></HideOn></HideOn>
        </ToastProvider>
      </body>
    </html>
  );
}
