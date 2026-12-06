"use client";
import { DashboardTool, CarouselTool } from "./canvas-tools";
import { DilutionTool, RunwayTool, ValuationTool } from "./calculators";
import { LaunchCardTool, PostWriterTool, QuoteCardTool } from "./marketing-tools";
import { NameGeneratorTool } from "./name-generator";

const TOOLS: Record<string, () => React.JSX.Element> = {
  "startup-name-generator": NameGeneratorTool, "dashboard-mockup-generator": DashboardTool, "x-carousel-maker": CarouselTool,
  "saas-valuation-calculator": ValuationTool, "runway-calculator": RunwayTool, "dilution-calculator": DilutionTool, "launch-post-writer": PostWriterTool, "launch-card-maker": LaunchCardTool, "quote-card-maker": QuoteCardTool,
};
export function ToolView({ slug }: { slug: string }) { const T = TOOLS[slug]; return T ? <T /> : null; }
