"use client";

import Image from "next/image";
import { usePathname } from "next/navigation";

/** Left side of the auth screens: the signup poster on /signup, the text panel elsewhere. */
export function AuthPanel({ children }: { children: React.ReactNode }) {
  if (usePathname() !== "/signup") return children;
  return (
    <aside aria-label="Why Buna" className="relative hidden bg-[#071F19] lg:block">
      <div className="sticky top-[4.5rem] h-[calc(100vh-4.5rem)]">
        <Image src="/signup-hero.jpg" fill sizes="50vw" className="object-cover" alt="Addis Ababa skyline. Someone will build it. Let it be you. አንድ ሰው ይገነባዋል። ያ ሰው እርስዎ ይሁኑ።" />
      </div>
    </aside>
  );
}
