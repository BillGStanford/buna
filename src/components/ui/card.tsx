import * as React from "react";
import { cn } from "@/lib/utils";

export function Card({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div data-card="" className={cn("rounded-3xl border border-line/80 bg-surface shadow-[0_1px_2px_rgb(16_24_20/0.04),0_10px_30px_-18px_rgb(16_24_20/0.14)] transition-shadow", className)} {...props} />;
}
export function CardHeader({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div data-card-head="" className={cn("border-b border-line px-6 py-4 [&>h2]:text-[1.05rem] [&>h3]:text-[1.05rem]", className)} {...props} />;
}
export function CardBody({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div data-card-body="" className={cn("px-6 py-5", className)} {...props} />;
}
