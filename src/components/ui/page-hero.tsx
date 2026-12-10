import { scenes, type SceneName } from "@/components/illustrations/animated";

/** Page header with optional animated scene on the right (hidden on small screens). */
export function PageHero({ eyebrow, title, children, action, art }: { eyebrow: string; title: string; children: React.ReactNode; action?: React.ReactNode; art?: SceneName }) {
  const Art = art ? scenes[art] : null;
  return (
    <header className="relative isolate overflow-hidden border-b border-line bg-gradient-to-b from-primary-pale to-surface">
      {Art ? (
        <div className="container-page grid items-center gap-6 py-10 sm:py-14 md:grid-cols-[minmax(0,1fr)_13rem] lg:grid-cols-[minmax(0,1fr)_16rem]">
          <div className="max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-primary-deep">{eyebrow}</p>
            <h1 className="mt-2 text-4xl font-extrabold tracking-[-0.035em] sm:text-5xl">{title}</h1>
            <p className="mt-3 text-base leading-relaxed text-muted sm:text-lg">{children}</p>
            {action ? <div className="mt-6">{action}</div> : null}
          </div>
          <Art className="-my-6 hidden w-full md:block" />
        </div>
      ) : (
        <div className="container-page flex flex-wrap items-end justify-between gap-5 py-10 sm:py-14">
          <div className="max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-primary-deep">{eyebrow}</p>
            <h1 className="mt-2 text-4xl font-extrabold tracking-[-0.035em] sm:text-5xl">{title}</h1>
            <p className="mt-3 text-base leading-relaxed text-muted sm:text-lg">{children}</p>
          </div>
          {action}
        </div>
      )}
    </header>
  );
}
