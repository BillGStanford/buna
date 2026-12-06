"use client";

import { usePathname } from "next/navigation";

/** Hides site chrome on one path, or on a whole section when `section` is set. */
export function HideOn({ path, section, children }: { path: string; section?: boolean; children: React.ReactNode }) {
  const current = usePathname();
  return current === path || (section && current.startsWith(path + "/")) ? null : children;
}
