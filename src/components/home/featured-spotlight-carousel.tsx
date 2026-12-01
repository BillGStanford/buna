"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, ArrowUpRight, Pause, Play, Rocket } from "lucide-react";
import { StartupLogo } from "@/components/startups/startup-logo";
import type { StartupCardData } from "@/lib/startups/queries";
import type { LaunchCardData } from "@/lib/launches/queries";

type Props = {
  startups: StartupCardData[];
  fallbackLaunch: LaunchCardData | null;
};

const ROTATION_MS = 15_000;

export function FeaturedSpotlightCarousel({ startups, fallbackLaunch }: Props) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const itemsCount = startups.length;

  useEffect(() => {
    if (itemsCount < 2 || paused) return;
    const timer = window.setInterval(() => {
      setActiveIndex((current) => (current + 1) % itemsCount);
    }, ROTATION_MS);
    return () => window.clearInterval(timer);
  }, [itemsCount, paused]);

  const goTo = (index: number) => {
    setActiveIndex((index + itemsCount) % itemsCount);
  };

  if (itemsCount > 0) {
    const startup = startups[activeIndex] ?? startups[0];
    if (!startup) return null;
    return (
      <div
        className="mt-7"
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
        onFocus={() => setPaused(true)}
        onBlur={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setPaused(false);
        }}
        aria-roledescription="carousel"
        aria-label="Featured startups on Buna"
      >
        <div className="flex min-h-[210px] items-start gap-4" aria-live="polite" aria-atomic="true">
          <StartupLogo name={startup.name} src={startup.logo_url} size={64} />
          <div className="min-w-0 flex-1 pt-1">
            <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-primary">Featured on Buna · {activeIndex + 1} of {itemsCount}</p>
            <h2 className="mt-1 text-xl font-bold leading-tight tracking-tight">{startup.name}</h2>
            {startup.category ? <p className="mt-1 text-xs text-muted">{startup.category.name}</p> : null}
            {startup.country || startup.city ? <p className="mt-1 text-xs text-muted">{[startup.city, startup.country].filter(Boolean).join(", ")}</p> : null}
          </div>
        </div>
        <p className="mt-4 min-h-[3.75rem] line-clamp-3 text-sm leading-relaxed text-muted">{startup.tagline || "Discover what this team is building and why it matters."}</p>
        <div className="mt-5 flex items-center justify-between gap-3 border-t border-line pt-4">
          <Link href={"/startups/" + startup.slug} className="inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-bold text-white no-underline transition hover:bg-primary-deep">
            Discover startup <ArrowUpRight className="h-4 w-4" />
          </Link>
          {itemsCount > 1 ? (
            <div className="flex items-center gap-1.5">
              <button type="button" onClick={() => goTo(activeIndex - 1)} aria-label="Previous featured startup" className="flex h-8 w-8 items-center justify-center rounded-lg border border-line text-muted transition hover:bg-primary-pale hover:text-primary"><ArrowLeft className="h-4 w-4" /></button>
              <span className="min-w-12 text-center text-xs font-semibold tabular-nums text-muted">{activeIndex + 1} / {itemsCount}</span>
              <button type="button" onClick={() => goTo(activeIndex + 1)} aria-label="Next featured startup" className="flex h-8 w-8 items-center justify-center rounded-lg border border-line text-muted transition hover:bg-primary-pale hover:text-primary"><ArrowRight className="h-4 w-4" /></button>
              <button type="button" onClick={() => setPaused((value) => !value)} aria-label={paused ? "Resume carousel" : "Pause carousel"} className="ml-1 flex h-8 w-8 items-center justify-center rounded-lg border border-line text-muted transition hover:bg-primary-pale hover:text-primary">{paused ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}</button>
            </div>
          ) : null}
        </div>
        {itemsCount > 1 ? (
          <div className="mt-4 flex gap-1.5" aria-label="Choose featured startup">
            {startups.map((item, index) => (
              <button key={item.id} type="button" onClick={() => goTo(index)} aria-label={"Show " + item.name} aria-current={index === activeIndex ? "true" : undefined} className={"h-1.5 flex-1 rounded-full transition-colors " + (index === activeIndex ? "bg-primary" : "bg-primary/15 hover:bg-primary/35")} />
            ))}
          </div>
        ) : null}
      </div>
    );
  }

  if (fallbackLaunch) {
    return (
      <>
        <div className="mt-7 flex items-start gap-4">
          <StartupLogo name={fallbackLaunch.name} src={fallbackLaunch.logo_url ?? fallbackLaunch.startup?.logo_url} size={64} />
          <div className="min-w-0 flex-1 pt-1">
            <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-primary">Trending launch · #1</p>
            <h2 className="mt-1 text-xl font-bold leading-tight tracking-tight">{fallbackLaunch.name}</h2>
            {fallbackLaunch.category ? <p className="mt-1 text-xs text-muted">{fallbackLaunch.category.name}</p> : null}
          </div>
        </div>
        <p className="mt-5 line-clamp-3 text-sm leading-relaxed text-muted">{fallbackLaunch.tagline}</p>
        <div className="mt-6 flex items-center justify-between border-t border-line pt-4">
          <div><p className="text-2xl font-bold tabular-nums text-primary-deep">{fallbackLaunch.vote_count}</p><p className="text-[11px] text-muted">community votes</p></div>
          <Link href={"/launches/" + fallbackLaunch.slug} className="inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-bold text-white no-underline">See the launch <ArrowUpRight className="h-4 w-4" /></Link>
        </div>
      </>
    );
  }

  return (
    <div className="py-9">
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary-pale text-primary"><Rocket className="h-7 w-7" /></div>
      <h2 className="mt-5 text-2xl font-bold leading-tight">Your next discovery starts here.</h2>
      <p className="mt-2 text-sm leading-relaxed text-muted">New products and founder stories will take the spotlight as they launch on Buna.</p>
      <Link href="/startups" className="mt-5 inline-flex items-center gap-2 text-sm font-bold text-primary">Explore the directory <ArrowRight className="h-4 w-4" /></Link>
    </div>
  );
}
