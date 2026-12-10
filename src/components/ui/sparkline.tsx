/** Tiny area sparkline. Purely visual; the numbers it summarises are printed next to it. */
export function Sparkline({ values, className, label }: { values: number[]; className?: string; label?: string }) {
  const w = 300, h = 70, pad = 4;
  const data = values.length > 1 ? values : [0, 0];
  const max = Math.max(1, ...data);
  const pts = data.map((v, i) => [pad + (i * (w - pad * 2)) / (data.length - 1), h - pad - (v / max) * (h - pad * 2 - 6)] as const);
  const line = pts.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)},${y.toFixed(1)}`).join(" ");
  const last = pts[pts.length - 1] ?? [w - pad, h - pad];
  return (
    <svg viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" role={label ? "img" : undefined} aria-label={label} aria-hidden={label ? undefined : true} className={className}>
      <defs>
        <linearGradient id="spark-fill" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor="rgb(var(--primary))" stopOpacity="0.28" /><stop offset="100%" stopColor="rgb(var(--primary))" stopOpacity="0" /></linearGradient>
      </defs>
      <path d={`${line} L${last[0]},${h} L${pad},${h} Z`} fill="url(#spark-fill)" />
      <path d={line} fill="none" stroke="rgb(var(--primary))" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" className="spark-draw" />
      <circle cx={last[0]} cy={last[1]} r="4" fill="rgb(var(--primary))" />
    </svg>
  );
}
