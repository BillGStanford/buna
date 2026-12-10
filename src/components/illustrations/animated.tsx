import type { CSSProperties, ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * Animated illustrations: pure SVG + CSS keyframes (see "Animated illustrations" in globals.css).
 * - Server-rendered, no JavaScript, no layout shift.
 * - Decorative only (aria-hidden) and automatically still for people who prefer reduced motion.
 * - Colours: brand constants that read on both light and dark backgrounds, plus theme tokens
 *   (fill-primary-*, text-*) for soft shapes so they follow light/dark mode.
 */

const C = {
  ink: "#0B3B2C",
  body: "#F4F7F5",
  green: "#10B981",
  greenDeep: "#078930",
  yellow: "#FCDD09",
  red: "#EF4444",
  orange: "#F97316",
  blue: "#0F47AF",
  steel: "#64748B",
  gold: "#F5B700",
  goldDeep: "#C98A00",
};

type V = CSSProperties & Record<`--${string}`, string | number>;
const v = (vars: Record<string, string | number>) => vars as V;

/** The Buna rocket, nose up, centred on (0,0), about 130 units tall including the flame. */
function Rocket({ flame = true, stripes = true }: { flame?: boolean; stripes?: boolean }) {
  return (
    <g>
      {flame ? (
        <g transform="translate(0 30)"><g className="bn-flame">
          <path d="M-11,0 C-14,16 -7,32 0,52 C7,32 14,16 11,0Z" fill={C.red} />
          <path d="M-8,0 C-10,12 -5,24 0,40 C5,24 10,12 8,0Z" fill={C.orange} />
          <path d="M-5,0 C-6,8 -3,16 0,27 C3,16 6,8 5,0Z" fill={C.yellow} />
          <path d="M-2,0 C-2,4 -1,8 0,13 C1,8 2,4 2,0Z" fill="#fff" />
        </g></g>
      ) : null}
      <path d="M-20,0 L-37,25 L-37,36 L-19,27Z" fill={C.green} stroke={C.ink} strokeWidth="3" strokeLinejoin="round" />
      <path d="M20,0 L37,25 L37,36 L19,27Z" fill={C.green} stroke={C.ink} strokeWidth="3" strokeLinejoin="round" />
      <path d="M-12,22 L12,22 L9,31 L-9,31Z" fill={C.steel} stroke={C.ink} strokeWidth="3" strokeLinejoin="round" />
      <path d="M0,-62 C19,-44 23,-10 20,24 L-20,24 C-23,-10 -19,-44 0,-62Z" fill={C.body} stroke={C.ink} strokeWidth="3" strokeLinejoin="round" />
      <path d="M0,-62 C10,-53 15,-43 17,-36 L-17,-36 C-15,-43 -10,-53 0,-62Z" fill={C.green} stroke={C.ink} strokeWidth="3" strokeLinejoin="round" />
      {stripes ? (
        <g>
          <rect x="-20.5" y="5" width="41" height="4" fill={C.greenDeep} />
          <rect x="-20.6" y="9" width="41.2" height="4" fill={C.yellow} />
          <rect x="-20.6" y="13" width="41.2" height="4" fill={C.red} />
        </g>
      ) : null}
      <circle cx="0" cy="-14" r="9.5" fill={C.blue} stroke={C.ink} strokeWidth="3" />
      <circle cx="-3" cy="-17" r="2.8" fill="#fff" opacity="0.85" />
      <path d="M0,22 L0,34" stroke={C.ink} strokeWidth="5" strokeLinecap="round" />
    </g>
  );
}

/** Four-point sparkle centred on (x,y). */
function Sparkle({ x, y, r = 6, color = C.yellow, delay = 0, dur = 2.4 }: { x: number; y: number; r?: number; color?: string; delay?: number; dur?: number }) {
  const s = r * 0.28;
  return (
    <g transform={`translate(${x} ${y})`}>
      <path className="bn-twinkle" style={v({ "--d": `${delay}s`, "--t": `${dur}s` })}
        d={`M0,${-r} C${s},${-s} ${s},${-s} ${r},0 C${s},${s} ${s},${s} 0,${r} C${-s},${s} ${-s},${s} ${-r},0 C${-s},${-s} ${-s},${-s} 0,${-r}Z`} fill={color} />
    </g>
  );
}

function Puffs({ x, y, count = 6, spread = 22, size = 9, dur = 1.6 }: { x: number; y: number; count?: number; spread?: number; size?: number; dur?: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      {Array.from({ length: count }, (_, i) => {
        const dx = ((i % 2 ? 1 : -1) * spread * (0.35 + ((i * 37) % 10) / 14)).toFixed(1);
        return <circle key={i} className="bn-puff fill-primary-mint stroke-line" strokeWidth="1.5" r={size - (i % 3)} style={v({ "--dx": `${dx}px`, "--d": `${(-(dur / count) * i).toFixed(2)}s`, "--t": `${dur}s` })} />;
      })}
    </g>
  );
}

const STARS: [number, number, number, number][] = [
  [28, 34, 5, 0], [92, 18, 4, 0.7], [292, 150, 5, 1.3], [60, 120, 3.5, 1.9], [270, 24, 4, 0.4], [214, 210, 4, 1.1], [24, 196, 5, 2.2], [300, 228, 3.5, 0.9],
];

/** Hero-sized scene: a rocket hovering and boosting past a ringed planet, with exhaust and speed lines. */
export function RocketBoost({ className }: { className?: string }) {
  return (
    <div aria-hidden="true" className={cn("bn-anim pointer-events-none select-none", className)}>
      <svg viewBox="0 0 320 260" className="h-auto w-full overflow-visible">
        <circle cx="160" cy="132" r="104" className="bn-pulse fill-primary-mint" opacity="0.55" />
        {/* planet with ring and orbiting moon */}
        <g className="bn-float-slow">
          <ellipse cx="258" cy="66" rx="40" ry="10" fill="none" stroke={C.ink} strokeWidth="3" transform="rotate(-18 258 66)" opacity="0.9" />
          <circle cx="258" cy="66" r="22" fill={C.yellow} stroke={C.ink} strokeWidth="3" />
          <circle cx="251" cy="60" r="4" fill={C.gold} />
          <circle cx="264" cy="73" r="3" fill={C.gold} />
          <path d="M219,78 A40 10 -18 0 0 297,54" fill="none" stroke={C.ink} strokeWidth="3" opacity="0.9" />
          <g className="bn-orbit" style={v({ "--ox": "258px", "--oy": "66px", "--t": "7s" })}>
            <circle cx="258" cy="28" r="5" fill={C.body} stroke={C.ink} strokeWidth="2.5" />
          </g>
        </g>
        {/* little planet bottom-left */}
        <g className="bn-float" style={v({ "--d": "-1.2s" })}>
          <circle cx="52" cy="70" r="12" fill={C.red} stroke={C.ink} strokeWidth="3" />
          <path d="M42,66 q10,4 20,0" stroke={C.ink} strokeWidth="2" fill="none" opacity="0.5" />
        </g>
        {STARS.map(([x, y, r, d], i) => <Sparkle key={i} x={x} y={y} r={r} delay={d} color={i % 3 === 0 ? C.green : C.yellow} />)}
        {/* speed lines */}
        <g stroke={C.ink} strokeWidth="3" strokeLinecap="round" opacity="0.35">
          {([[118, 0], [204, 0.35], [134, 0.7], [190, 1.05], [100, 0.5]] as const).map(([x, d], i) => (
            <line key={i} className="bn-speed" x1={x} y1="60" x2={x} y2="86" style={v({ "--d": `${-d}s` })} />
          ))}
        </g>
        {/* the rocket */}
        <g transform="translate(160 118) rotate(12)">
          <g className="bn-boost">
            <Puffs x={0} y={78} count={7} spread={24} size={10} dur={1.5} />
            <Rocket />
          </g>
        </g>
      </svg>
    </div>
  );
}

/** Small rocket on a launch pad, idling with smoke and hopping now and then. For empty states. */
export function LaunchPadRocket({ className }: { className?: string }) {
  return (
    <div aria-hidden="true" className={cn("bn-anim pointer-events-none w-36 shrink-0 select-none sm:w-44", className)}>
      <svg viewBox="0 0 200 180" className="h-auto w-full overflow-visible">
        <circle cx="100" cy="92" r="70" className="fill-primary-mint" opacity="0.6" />
        <Sparkle x={36} y={40} r={6} delay={0.2} />
        <Sparkle x={168} y={52} r={5} delay={1.1} color={C.green} />
        <Sparkle x={150} y={20} r={4} delay={1.8} />
        <g transform="translate(100 100) scale(0.82)">
          <g className="bn-hop">
            <Rocket />
          </g>
        </g>
        <Puffs x={100} y={150} count={6} spread={34} size={9} dur={2.2} />
        <rect x="56" y="150" width="88" height="8" rx="4" fill={C.ink} />
        <rect x="70" y="158" width="8" height="14" fill={C.ink} />
        <rect x="122" y="158" width="8" height="14" fill={C.ink} />
      </svg>
    </div>
  );
}

/** Trophy with a pulsing glow, twinkles and falling confetti. */
export function TrophyBurst({ className }: { className?: string }) {
  const confetti = [
    [30, C.red, 0], [62, C.green, -0.8], [96, C.yellow, -1.6], [140, C.blue, -0.4], [176, C.orange, -1.2], [210, C.green, -2.0], [118, C.red, -2.6], [48, C.blue, -3.1], [196, C.yellow, -3.4],
  ] as const;
  return (
    <div aria-hidden="true" className={cn("bn-anim pointer-events-none select-none", className)}>
      <svg viewBox="0 0 240 200" className="h-auto w-full overflow-visible">
        <circle cx="120" cy="104" r="70" className="bn-pulse fill-primary-mint" opacity="0.7" />
        {confetti.map(([x, color, d], i) => (
          <rect key={i} className="bn-confetti" x={x} y="-6" width="7" height="11" rx="1.5" fill={color} style={v({ "--d": `${d}s`, "--r": `${(i % 2 ? 1 : -1) * (180 + i * 40)}deg` })} />
        ))}
        <g className="bn-float">
          <path d="M84,58 C60,58 58,92 88,96" fill="none" stroke={C.ink} strokeWidth="7" strokeLinecap="round" />
          <path d="M84,58 C60,58 58,92 88,96" fill="none" stroke={C.gold} strokeWidth="3.5" strokeLinecap="round" />
          <path d="M156,58 C180,58 182,92 152,96" fill="none" stroke={C.ink} strokeWidth="7" strokeLinecap="round" />
          <path d="M156,58 C180,58 182,92 152,96" fill="none" stroke={C.gold} strokeWidth="3.5" strokeLinecap="round" />
          <path d="M82,48 L158,48 L154,88 C150,112 132,122 120,122 C108,122 90,112 86,88Z" fill={C.gold} stroke={C.ink} strokeWidth="3" strokeLinejoin="round" />
          <path d="M96,56 L102,56 L100,90 C99,100 103,108 108,112 C98,108 94,98 94,88Z" fill="#fff" opacity="0.55" />
          <path d="M120,66 l5.3,10.7 11.8,1.7 -8.5,8.3 2,11.7 -10.6,-5.6 -10.6,5.6 2,-11.7 -8.5,-8.3 11.8,-1.7Z" fill={C.yellow} stroke={C.goldDeep} strokeWidth="2" strokeLinejoin="round" />
          <rect x="112" y="122" width="16" height="16" fill={C.goldDeep} stroke={C.ink} strokeWidth="3" />
          <rect x="92" y="138" width="56" height="16" rx="3" fill={C.ink} />
          <rect x="104" y="143" width="32" height="6" rx="2" fill={C.gold} />
        </g>
        <Sparkle x={70} y={40} r={8} delay={0} />
        <Sparkle x={176} y={36} r={6} delay={0.8} color={C.green} />
        <Sparkle x={186} y={118} r={7} delay={1.5} />
        <Sparkle x={52} y={124} r={5} delay={2.1} color={C.green} />
      </svg>
    </div>
  );
}

/** 404: a rocket that has drifted into orbit around a planet. */
export function LostInSpace({ className }: { className?: string }) {
  return (
    <div aria-hidden="true" className={cn("bn-anim pointer-events-none select-none", className)}>
      <svg viewBox="0 0 320 280" className="h-auto w-full overflow-visible">
        {([[30, 40, 5, 0], [290, 30, 6, 0.6], [270, 250, 4, 1.2], [40, 240, 5, 1.8], [160, 14, 4, 2.4], [300, 140, 4, 0.3], [14, 140, 4, 1.5]] as const).map(([x, y, r, d], i) => (
          <Sparkle key={i} x={x} y={y} r={r} delay={d} color={i % 2 ? C.green : C.yellow} />
        ))}
        <ellipse cx="160" cy="140" rx="118" ry="118" fill="none" className="stroke-line" strokeWidth="2" strokeDasharray="3 9" />
        <g className="bn-float-slow">
          <circle cx="160" cy="140" r="58" className="fill-primary-mint" stroke={C.ink} strokeWidth="3" />
          <circle cx="138" cy="122" r="12" className="fill-primary-pale" stroke={C.ink} strokeWidth="2.5" />
          <circle cx="182" cy="160" r="8" className="fill-primary-pale" stroke={C.ink} strokeWidth="2.5" />
          <circle cx="176" cy="114" r="5" className="fill-primary-pale" stroke={C.ink} strokeWidth="2" />
          <path d="M84,150 C110,176 214,176 236,138" fill="none" stroke={C.ink} strokeWidth="3" />
          <path d="M84,150 C70,134 102,118 120,112" fill="none" stroke={C.ink} strokeWidth="3" opacity="0.35" />
          {/* flag planted on the planet */}
          <path d="M160,82 L160,58" stroke={C.ink} strokeWidth="3" strokeLinecap="round" />
          <g className="bn-wave">
            <rect x="160" y="58" width="22" height="5" fill={C.greenDeep} />
            <rect x="160" y="63" width="22" height="5" fill={C.yellow} />
            <rect x="160" y="68" width="22" height="5" fill={C.red} />
          </g>
        </g>
        <g className="bn-orbit" style={v({ "--ox": "160px", "--oy": "140px", "--t": "12s" })}>
          <g transform="translate(160 22) rotate(90) scale(0.42)">
            <Rocket />
          </g>
        </g>
      </svg>
    </div>
  );
}

/** Constellation of connected nodes (startups ↔ founders) with travelling signals. */
export function Constellation({ className }: { className?: string }) {
  const nodes: [number, number, number, string][] = [
    [40, 120, 12, C.green], [110, 52, 9, C.yellow], [160, 140, 16, C.green], [230, 60, 10, C.red], [270, 150, 11, C.blue], [190, 220, 9, C.yellow], [80, 210, 8, C.blue],
  ];
  const links: [number, number][] = [[0, 1], [1, 2], [0, 2], [2, 3], [3, 4], [2, 4], [2, 5], [5, 6], [0, 6], [4, 5]];
  return (
    <div aria-hidden="true" className={cn("bn-anim pointer-events-none select-none", className)}>
      <svg viewBox="0 0 310 260" className="h-auto w-full overflow-visible">
        <circle cx="160" cy="140" r="104" className="bn-pulse fill-primary-mint" opacity="0.5" />
        {links.map(([a, b], i) => {
          const [x1, y1] = nodes[a]!;
          const [x2, y2] = nodes[b]!;
          return (
            <g key={i}>
              <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={C.ink} strokeWidth="2.5" opacity="0.5" />
              <line className="bn-signal" x1={x1} y1={y1} x2={x2} y2={y2} stroke={C.green} strokeWidth="4" strokeLinecap="round" pathLength={100} style={v({ "--d": `${-i * 0.45}s` })} />
            </g>
          );
        })}
        {nodes.map(([x, y, r, color], i) => (
          <g key={i} transform={`translate(${x} ${y})`}>
            <circle className="bn-node" r={r} fill={color} stroke={C.ink} strokeWidth="3" style={v({ "--d": `${-i * 0.6}s` })} />
            <circle r={r * 0.35} fill="#fff" opacity="0.8" cx={-r * 0.3} cy={-r * 0.3} />
          </g>
        ))}
        <Sparkle x={290} y={30} r={6} delay={0.5} />
        <Sparkle x={20} y={40} r={5} delay={1.4} color={C.green} />
      </svg>
    </div>
  );
}

const SKY_STARS: [number, number, number, number][] = [
  [6, 14, 7, 0], [18, 34, 5, 1.2], [31, 10, 6, 2.1], [47, 24, 4, 0.6], [58, 8, 6, 1.7], [69, 30, 5, 2.6], [82, 12, 7, 0.9], [93, 28, 5, 1.5], [40, 46, 4, 2.9], [76, 48, 4, 0.3],
];

/**
 * Full-bleed decorative layer for a hero or banner: twinkling sparkles, shooting stars and, if
 * `rocket` is set, a rocket that periodically flies across the section leaving a smoke trail.
 * Place inside a `relative isolate overflow-hidden` container.
 */
export function SkyLayer({ rocket = false, stars = true, className, tone = "default" }: { rocket?: boolean; stars?: boolean; className?: string; tone?: "default" | "onDark" }) {
  return (
    <div aria-hidden="true" className={cn("bn-anim pointer-events-none absolute inset-0 -z-10 select-none overflow-hidden", className)}>
      {stars ? SKY_STARS.map(([left, top, size, d], i) => (
        <svg key={i} viewBox="-10 -10 20 20" className="absolute" style={{ left: `${left}%`, top: `${top}%`, width: size * 2.4, height: size * 2.4 }}>
          <Sparkle x={0} y={0} r={9} delay={d} dur={3} color={tone === "onDark" ? (i % 2 ? "#A7F3D0" : C.yellow) : i % 3 === 0 ? C.green : C.yellow} />
        </svg>
      )) : null}
      <span className="bn-shooting" style={v({ "--d": "1s", top: "12%", left: "62%" })} />
      <span className="bn-shooting" style={v({ "--d": "5.5s", top: "6%", left: "28%" })} />
      {rocket ? (
        <div className="bn-flyby absolute inset-0">
          <div className="absolute left-1/2 top-1/2 w-14 sm:w-16" style={{ transform: "translate(-50%, -50%) rotate(45deg)" }}>
            <svg viewBox="-45 -70 90 200" className="h-auto w-full overflow-visible">
              <Puffs x={0} y={70} count={6} spread={12} size={9} dur={1.2} />
              <Rocket />
            </svg>
          </div>
        </div>
      ) : null}
    </div>
  );
}

/** Picks a scene by name, for components that take an `art` option as a string. */
export const scenes = {
  rocket: RocketBoost,
  trophy: TrophyBurst,
  constellation: Constellation,
  lost: LostInSpace,
  launchpad: LaunchPadRocket,
} satisfies Record<string, (p: { className?: string }) => ReactNode>;
export type SceneName = keyof typeof scenes;
