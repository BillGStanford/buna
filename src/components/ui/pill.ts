import { cn } from "@/lib/utils";

/** Shared pill style (filters, tabs) from the mockups: solid green when active, outlined otherwise. */
export const pillClass = (active: boolean) => cn(
  "inline-flex h-11 shrink-0 items-center gap-2 whitespace-nowrap rounded-full border px-4 text-[15px] font-medium no-underline transition",
  active ? "border-primary bg-primary text-white shadow-[0_8px_20px_-10px_rgb(8_127_91/0.7)] hover:bg-primary-deep" : "border-line bg-surface text-ink hover:border-primary/40 hover:bg-primary-pale",
);
