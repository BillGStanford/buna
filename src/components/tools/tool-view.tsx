"use client";
import { DashboardTool, CarouselTool } from "./canvas-tools";
import { DilutionTool, RunwayTool, UnitTool, ValuationTool } from "./calculators";
import { NameGeneratorTool } from "./name-generator";

const TOOLS: Record<string, () => React.JSX.Element> = {
  "startup-name-generator": NameGeneratorTool, "dashboard-mockup-generator": DashboardTool, "x-carousel-maker": CarouselTool,
  "saas-valuation-calculator": ValuationTool, "runway-calculator": RunwayTool, "dilution-calculator": DilutionTool, "ltv-cac-calculator": UnitTool,
};
export function ToolView({ slug }: { slug: string }) { const T = TOOLS[slug]; return T ? <T /> : null; }
