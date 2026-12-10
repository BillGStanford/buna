import { Rocket } from "lucide-react";
import { SceneArt } from "@/components/illustrations/scene-art";
import { SkyLayer } from "@/components/illustrations/animated";

/**
 * Launches page banner from the mockup: mint card, "Buna Launches" chip, two-line headline and the rocket-over-Africa art.
 * The raster rocket gets live touches on top: a pulsing exhaust glow, drifting exhaust sparks and twinkles.
 */
export function LaunchBanner({ title = "Discover the Next Big Thing", accent = "in African Innovation", children = "Explore the latest startup launches from across Ethiopia and Africa." }: { title?: string; accent?: string; children?: React.ReactNode }) {
  return (
    <section className="banner-wash relative isolate overflow-hidden rounded-[1.75rem] border border-primary/10 shadow-[0_20px_50px_-30px_rgb(8_127_91/0.35)]">
      <div className="absolute inset-y-0 right-0 -z-10 hidden w-[62%] sm:block">
        <SceneArt name="launch-rocket" priority className="banner-art-mask h-full w-full" imgClassName="object-cover object-left" />
        <div aria-hidden="true" className="bn-anim pointer-events-none absolute inset-0">
          <span className="launch-glow absolute left-[65.5%] top-[53%]" />
          {[0, 0.5, 1, 1.5, 2].map((d, i) => <span key={i} className="launch-spark absolute left-[64%] top-[56%]" style={{ "--d": `${-d}s`, "--dx": `${(i - 2) * 9}px` } as React.CSSProperties} />)}
        </div>
      </div>
      <SkyLayer className="-z-[5]" />
      <div className="relative px-6 py-8 sm:px-10 sm:py-10 lg:py-12">
        <span className="inline-flex items-center gap-2 rounded-full bg-surface/80 px-3.5 py-1.5 text-sm font-semibold text-primary-deep shadow-sm backdrop-blur"><Rocket className="h-4 w-4 text-primary" aria-hidden="true" />Buna Launches</span>
        <h1 className="mt-5 max-w-3xl text-[clamp(2rem,4.2vw,3.6rem)] font-extrabold leading-[1.05] tracking-tight text-ink">
          <span className="block">{title}</span>
          <span className="block text-primary">{accent}</span>
        </h1>
        <p className="mt-4 max-w-xl text-lg text-muted">{children}</p>
        <span aria-hidden="true" className="mt-5 block h-1 w-20 rounded-full bg-primary" />
      </div>
      <SceneArt name="launch-rocket" className="-mt-4 block h-44 w-full sm:hidden [mask-image:linear-gradient(to_bottom,transparent,#000_30%)]" imgClassName="object-cover object-[60%_40%]" />
    </section>
  );
}
