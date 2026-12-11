import { cn } from "@/lib/utils";

/**
 * Raster scene artwork from the Buna mockups (public/art). Each has a light and a dark ("night")
 * version; the right one shows for the current theme. Purely decorative.
 */
const SCENES = {
  "africa-city": { light: "/art/africa-city.webp", dark: "/art/africa-city-dark.webp", w: 1544, h: 1658 },
  "field-hero": { light: "/art/field-hero.webp", dark: "/art/field-hero-dark.webp", w: 1640, h: 464 },
  "launch-rocket": { light: "/art/launch-rocket.webp", dark: "/art/launch-rocket-dark.webp", w: 944, h: 520 },
} as const;
export type SceneArtName = keyof typeof SCENES;

export function SceneArt({ name, className, imgClassName, priority = false }: { name: SceneArtName; className?: string; imgClassName?: string; priority?: boolean }) {
  const s = SCENES[name];
  const common = { alt: "", width: s.w, height: s.h, decoding: "async" as const, loading: priority ? ("eager" as const) : ("lazy" as const), fetchPriority: priority ? ("high" as const) : undefined };
  return (
    <div aria-hidden="true" className={cn("pointer-events-none select-none", className)}>
      {/* eslint-disable-next-line @next/next/no-img-element -- static decorative art, already optimised WebP */}
      <img src={s.light} {...common} className={cn("h-full w-full object-cover dark:hidden", imgClassName)} />
      {/* eslint-disable-next-line @next/next/no-img-element -- static decorative art, already optimised WebP */}
      <img src={s.dark} {...common} loading="lazy" className={cn("hidden h-full w-full object-cover dark:block", imgClassName)} />
    </div>
  );
}
