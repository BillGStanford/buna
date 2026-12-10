import type { Metadata } from "next";

// Authentication pages are never indexed. Each page renders its own AuthShell so the top-right link can differ.
export const metadata: Metadata = { robots: { index: false, follow: false } };

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return children;
}
