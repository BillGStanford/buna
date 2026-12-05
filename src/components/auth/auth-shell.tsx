"use client";

import Image from "next/image";
import { usePathname } from "next/navigation";

/** Auth screens. /signup is a single non-scrolling screen with the poster shown whole (4:5). */
export function AuthShell({ panel, children }: { panel: React.ReactNode; children: React.ReactNode }) {
  const signup = usePathname() === "/signup";
  return (
    <div className={signup
      ? "grid min-h-[calc(100dvh-73px)] lg:h-[calc(100dvh-73px)] lg:grid-cols-[min(50vw,calc((100dvh-73px)*0.8))_minmax(0,1fr)] lg:grid-rows-1 lg:overflow-hidden"
      : "grid min-h-[calc(100vh-4.5rem)] lg:grid-cols-2"}>
      {signup ? (
        <aside aria-label="Why Buna" className="relative hidden bg-[#071F19] lg:block">
          {/* unoptimized: serve the original file instead of a recompressed copy */}
          <Image src="/signup-hero.jpg" fill unoptimized className="object-cover" alt="Addis Ababa skyline. Someone will build it. Let it be you. አንድ ሰው ይገነባዋል። ያ ሰው እርስዎ ይሁኑ።" />
        </aside>
      ) : panel}
      {/* On very short windows only this column scrolls, so the button is never cut off. */}
      <div className={`flex bg-gradient-to-b from-primary-pale to-surface px-5 ${signup ? "min-h-0 overflow-y-auto py-4" : "py-10"}`}>
        <div className={`setup-enter m-auto w-full rounded-3xl border border-line bg-surface shadow-xl ${signup ? "max-w-lg p-5 sm:p-7" : "max-w-md p-6 sm:p-9"}`}>{children}</div>
      </div>
    </div>
  );
}
