"use client";

import { usePathname } from "next/navigation";

export function HideOn({ path, children }: { path: string; children: React.ReactNode }) {
  return usePathname() === path ? null : children;
}
