import { scenes, type SceneName } from "@/components/illustrations/animated";
import { SkyLayer } from "@/components/illustrations/animated";

/**
 * Page header in the mockup's banner-card style (as on Launches): mint card, pill eyebrow, bold title with an optional
 * green second line, short green underline and an animated scene on the right (hidden on small screens).
 */
export function PageHero({ eyebrow, title, accent, children, action, art, inset = false, titleSuffix }: {
  eyebrow: React.ReactNode; title: string; accent?: string; children: React.ReactNode; action?: React.ReactNode; art?: SceneName;
  /** Already inside a page container: render just the card. */
  inset?: boolean;
  titleSuffix?: React.ReactNode;
}) {
  const Art = art ? scenes[art] : null;
  return (
    <div className={inset ? "" : "container-page pt-6 lg:pt-8"}>
      <header className="banner-wash relative isolate overflow-hidden rounded-[1.75rem] border border-primary/10 shadow-[0_20px_50px_-30px_rgb(8_127_91/0.35)]">
        <SkyLayer className="-z-10" />
        <div className={`grid items-center gap-6 px-6 py-8 sm:px-10 sm:py-10 ${Art ? "md:grid-cols-[minmax(0,1fr)_14rem] lg:grid-cols-[minmax(0,1fr)_18rem]" : ""}`}>
          <div className="max-w-3xl">
            <span className="inline-flex items-center gap-2 rounded-full bg-surface/80 px-3.5 py-1.5 text-sm font-semibold text-primary-deep shadow-sm backdrop-blur">{eyebrow}</span>
            <h1 className="mt-4 text-[clamp(2rem,4vw,3.4rem)] font-extrabold leading-[1.05] tracking-tight text-ink">
              <span className="block">{title}{titleSuffix}</span>
              {accent ? <span className="block text-primary">{accent}</span> : null}
            </h1>
            <p className="mt-3 max-w-2xl text-base leading-relaxed text-muted sm:text-lg">{children}</p>
            <span aria-hidden="true" className="mt-5 block h-1 w-20 rounded-full bg-primary" />
            {action ? <div className="mt-6">{action}</div> : null}
          </div>
          {Art ? <Art className="-my-8 hidden w-full md:block" /> : null}
        </div>
      </header>
    </div>
  );
}
