/** Flat illustrations for the launch journey, drawn in Buna's palette. Decorative only (aria-hidden). */
const G = "#0F7A54", GD = "#0A5C40", MINT = "#D7F2E5", INK = "#0F1A15", AMBER = "#F5B942", CORAL = "#F2735B", SKY = "#CFE8F7", WHITE = "#FFFFFF", CREAM = "#FFF6E0";

function Frame({ children, label }: { children: React.ReactNode; label?: string }) {
  return (
    <svg viewBox="0 0 480 280" role={label ? "img" : undefined} aria-hidden={label ? undefined : true} aria-label={label} className="h-auto w-full" fill="none">
      <rect width="480" height="280" rx="24" fill={MINT} opacity="0.55" />
      {children}
    </svg>
  );
}
const Cloud = ({ x, y, s = 1 }: { x: number; y: number; s?: number }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`} fill={WHITE}><ellipse cx="30" cy="20" rx="30" ry="14" /><ellipse cx="55" cy="14" rx="20" ry="12" /><ellipse cx="14" cy="22" rx="14" ry="9" /></g>
);
const Spark = ({ x, y, c = AMBER }: { x: number; y: number; c?: string }) => <path d={`M${x} ${y - 9}l2.5 6.5 6.5 2.5-6.5 2.5-2.5 6.5-2.5-6.5-6.5-2.5 6.5-2.5z`} fill={c} />;

export function WelcomeScene() {
  return (
    <Frame>
      <Cloud x={50} y={50} /><Cloud x={350} y={36} s={0.8} /><Spark x={120} y={110} /><Spark x={400} y={120} c={CORAL} /><Spark x={300} y={60} />
      <path d="M0 230c60-28 120-34 190-18s140 20 290-12V280H0z" fill={G} /><path d="M0 252c80-18 150-10 230 0s170 6 250-8V280H0z" fill={GD} />
      <path d="M262 215c-12-40-10-80 6-120" stroke={WHITE} strokeWidth="10" strokeLinecap="round" opacity="0.7" />
      <g transform="translate(270 70) rotate(18)"><path d="M0-52c20 18 28 52 24 92H-24c-4-40 4-74 24-92z" fill={WHITE} /><circle cx="0" cy="-10" r="11" fill={SKY} stroke={INK} strokeWidth="3" /><path d="M-24 28l-22 24 4-34zM24 28l22 24-4-34z" fill={CORAL} /><path d="M-10 40h20l-10 34z" fill={AMBER} /></g>
      <g transform="translate(150 190)"><path d="M0 0h44l-5 36a8 8 0 0 1-8 7H13a8 8 0 0 1-8-7z" fill={CREAM} stroke={INK} strokeWidth="3" /><path d="M44 8h8a8 8 0 0 1 0 18h-9" stroke={INK} strokeWidth="3" /><path d="M14-6c-4-8 4-10 0-18M26-6c-4-8 4-10 0-18" stroke={WHITE} strokeWidth="4" strokeLinecap="round" /></g>
    </Frame>
  );
}
export function ProductScene() {
  return (
    <Frame>
      <rect x="90" y="40" width="300" height="190" rx="14" fill={WHITE} stroke={INK} strokeWidth="3" />
      <path d="M90 66h300" stroke={INK} strokeWidth="3" /><circle cx="108" cy="53" r="4" fill={CORAL} /><circle cx="122" cy="53" r="4" fill={AMBER} /><circle cx="136" cy="53" r="4" fill={G} />
      <rect x="112" y="88" width="64" height="64" rx="16" fill={G} /><path d="M132 128c0-16 8-24 24-26-2 16-10 24-24 26z" fill={WHITE} />
      <rect x="192" y="92" width="150" height="14" rx="7" fill={INK} /><rect x="192" y="116" width="110" height="10" rx="5" fill={SKY} /><rect x="192" y="134" width="130" height="10" rx="5" fill={SKY} />
      <rect x="112" y="172" width="100" height="32" rx="16" fill={G} /><rect x="224" y="172" width="84" height="32" rx="16" fill={MINT} stroke={G} strokeWidth="2" />
      <path d="M318 176l4 30 8-8 8 14 6-3-8-14 11-1z" fill={INK} stroke={WHITE} strokeWidth="2" />
      <path d="M40 250c0-30 10-50 24-66M64 184c-14-4-22-14-22-28 14 2 22 12 22 28zM64 214c12-2 22-10 24-24-14 2-22 10-24 24z" stroke={GD} strokeWidth="3" fill={G} />
      <Spark x={420} y={70} /><Spark x={60} y={60} c={CORAL} />
    </Frame>
  );
}
export function PitchScene() {
  return (
    <Frame>
      <path d="M70 50h260a22 22 0 0 1 22 22v60a22 22 0 0 1-22 22H190l-40 34v-34H70a22 22 0 0 1-22-22V72a22 22 0 0 1 22-22z" fill={WHITE} stroke={INK} strokeWidth="3" />
      <rect x="76" y="78" width="210" height="14" rx="7" fill={G} /><rect x="76" y="104" width="150" height="10" rx="5" fill={SKY} /><rect x="76" y="124" width="180" height="10" rx="5" fill={SKY} />
      <g transform="translate(330 170)"><path d="M0 10l70-30v80l-70-30z" fill={AMBER} stroke={INK} strokeWidth="3" strokeLinejoin="round" /><rect x="-24" y="2" width="26" height="36" rx="8" fill={CORAL} stroke={INK} strokeWidth="3" /><path d="M86-6l22-12M90 20h26M86 46l22 12" stroke={INK} strokeWidth="4" strokeLinecap="round" /></g>
      <circle cx="400" cy="70" r="26" fill={CREAM} stroke={INK} strokeWidth="3" /><path d="M392 62l8 8 8-8" stroke={G} strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
      <Spark x={60} y={210} c={CORAL} /><Spark x={250} y={236} />
    </Frame>
  );
}
export function StoryScene() {
  return (
    <Frame>
      <path d="M240 70c-40-24-100-24-150 0v140c50-24 110-24 150 0 40-24 100-24 150 0V70c-50-24-110-24-150 0z" fill={WHITE} stroke={INK} strokeWidth="3" strokeLinejoin="round" /><path d="M240 70v140" stroke={INK} strokeWidth="3" />
      <rect x="112" y="102" width="100" height="10" rx="5" fill={SKY} /><rect x="112" y="124" width="84" height="10" rx="5" fill={SKY} /><rect x="112" y="146" width="96" height="10" rx="5" fill={SKY} />
      <circle cx="310" cy="124" r="26" fill={MINT} stroke={INK} strokeWidth="3" /><path d="M298 140c8-14 8-14 12-26 4 12 4 12 12 26z" fill={G} />
      <rect x="268" y="162" width="92" height="10" rx="5" fill={G} /><rect x="268" y="182" width="68" height="10" rx="5" fill={SKY} />
      <g transform="translate(396 36)"><path d="M16 4a16 16 0 0 1 10 28v8H6v-8A16 16 0 0 1 16 4z" fill={AMBER} stroke={INK} strokeWidth="3" /><path d="M8 48h16M10 54h12" stroke={INK} strokeWidth="3" strokeLinecap="round" /><path d="M-6 16l-8-4M38 16l8-4M16-8v-8" stroke={AMBER} strokeWidth="3" strokeLinecap="round" /></g>
      <Spark x={60} y={50} c={CORAL} />
    </Frame>
  );
}
export function SectorScene() {
  const chips: [number, number, number, string][] = [[70, 60, 90, G], [190, 50, 110, AMBER], [320, 66, 80, CORAL], [60, 150, 110, SKY], [200, 140, 70, MINT], [290, 150, 120, G]];
  return (
    <Frame>
      {chips.map(([x, y, w, c], i) => <g key={i}><rect x={x} y={y} width={w} height="38" rx="19" fill={c} stroke={INK} strokeWidth="3" /><rect x={x + 16} y={y + 15} width={w - 32} height="8" rx="4" fill={c === G || c === CORAL ? WHITE : INK} opacity="0.85" /></g>)}
      <g transform="translate(220 232)"><circle r="30" fill={WHITE} stroke={INK} strokeWidth="3" /><path d="M-10 10l8-20 20-8-8 20z" fill={CORAL} stroke={INK} strokeWidth="3" strokeLinejoin="round" /><circle r="3" fill={INK} /></g>
      <Spark x={420} y={220} /><Spark x={40} y={230} c={CORAL} />
    </Frame>
  );
}
export function ShowScene() {
  return (
    <Frame>
      <rect x="150" y="50" width="240" height="150" rx="14" fill={SKY} stroke={INK} strokeWidth="3" transform="rotate(5 270 125)" />
      <rect x="110" y="60" width="240" height="150" rx="14" fill={AMBER} stroke={INK} strokeWidth="3" transform="rotate(-4 230 135)" />
      <rect x="130" y="76" width="240" height="150" rx="14" fill={WHITE} stroke={INK} strokeWidth="3" />
      <circle cx="250" cy="143" r="30" fill={G} /><path d="M242 128l24 15-24 15z" fill={WHITE} />
      <rect x="146" y="92" width="60" height="8" rx="4" fill={SKY} /><rect x="146" y="206" width="110" height="8" rx="4" fill={MINT} />
      <Spark x={70} y={90} /><Spark x={420} y={60} c={CORAL} /><Spark x={410} y={220} />
    </Frame>
  );
}
export function TimingScene() {
  return (
    <Frame>
      <circle cx="240" cy="140" r="86" fill={WHITE} stroke={INK} strokeWidth="3" />
      <path d="M240 54a86 86 0 1 1-60.8 25.2" stroke={G} strokeWidth="14" strokeLinecap="round" />
      <path d="M240 140V92M240 140l32 20" stroke={INK} strokeWidth="6" strokeLinecap="round" /><circle cx="240" cy="140" r="7" fill={INK} />
      <text x="240" y="196" textAnchor="middle" fontFamily="Arial,Helvetica,sans-serif" fontWeight="800" fontSize="22" fill={GD}>24h</text>
      <g transform="translate(88 70)"><circle r="22" fill={AMBER} stroke={INK} strokeWidth="3" /><path d="M0-34v-8M0 34v8M-34 0h-8M34 0h8" stroke={AMBER} strokeWidth="4" strokeLinecap="round" /></g>
      <g transform="translate(396 80)"><path d="M10-22a24 24 0 1 0 16 38 18 18 0 0 1-16-38z" fill={SKY} stroke={INK} strokeWidth="3" strokeLinejoin="round" /></g>
      <Spark x={410} y={210} c={CORAL} /><Spark x={70} y={220} />
    </Frame>
  );
}
export function ReviewScene() {
  const conf: [number, number, string][] = [[70, 50, CORAL], [130, 90, AMBER], [400, 56, G], [360, 100, CORAL], [90, 150, G], [420, 160, AMBER], [50, 100, AMBER], [440, 110, SKY]];
  return (
    <Frame>
      {conf.map(([x, y, c], i) => <rect key={i} x={x} y={y} width="12" height="6" rx="2" fill={c} transform={`rotate(${i * 37} ${x} ${y})`} />)}
      <rect x="168" y="168" width="144" height="62" fill={G} stroke={INK} strokeWidth="3" /><rect x="96" y="194" width="72" height="36" fill={GD} stroke={INK} strokeWidth="3" /><rect x="312" y="206" width="72" height="24" fill={GD} stroke={INK} strokeWidth="3" />
      <text x="240" y="208" textAnchor="middle" fontFamily="Arial,Helvetica,sans-serif" fontWeight="800" fontSize="30" fill={WHITE}>1</text>
      <g transform="translate(240 120)"><path d="M-26-30h52v22a26 26 0 0 1-52 0z" fill={AMBER} stroke={INK} strokeWidth="3" /><path d="M-26-22h-14a12 12 0 0 0 14 22M26-22h14a12 12 0 0 1-14 22" stroke={INK} strokeWidth="3" /><path d="M0 18v16M-14 36h28" stroke={INK} strokeWidth="4" strokeLinecap="round" /></g>
    </Frame>
  );
}
export const SCENES = { welcome: WelcomeScene, product: ProductScene, pitch: PitchScene, story: StoryScene, sector: SectorScene, show: ShowScene, timing: TimingScene, review: ReviewScene } as const;
export type SceneKey = keyof typeof SCENES;
