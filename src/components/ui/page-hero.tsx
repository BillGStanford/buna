/** Shared header band for public listing pages. */
export function PageHero({ eyebrow, title, children, action }: { eyebrow: string; title: string; children: React.ReactNode; action?: React.ReactNode }) {
  return (
    <header className="border-b border-line bg-gradient-to-b from-primary-pale to-surface">
      <div className="container-page flex flex-wrap items-end justify-between gap-5 py-10 sm:py-14">
        <div className="max-w-2xl">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-primary-deep">{eyebrow}</p>
          <h1 className="mt-2 text-4xl font-extrabold tracking-[-0.035em] sm:text-5xl">{title}</h1>
          <p className="mt-3 text-base leading-relaxed text-muted sm:text-lg">{children}</p>
        </div>
        {action}
      </div>
    </header>
  );
}
