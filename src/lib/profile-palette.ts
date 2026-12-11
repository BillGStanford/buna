/**
 * Picks the hero hue for a startup or launch page with no images: by category when it has an obvious colour
 * (agriculture → green, fintech → blue, health → teal…), otherwise a stable hue derived from the name.
 */
const CATEGORY_HUES: [RegExp, number][] = [
  [/agri|farm|food|clean|climate|energy|green|sustain/, 145],
  [/fin|pay|bank|money|insur|crypto|web3|invest/, 212],
  [/health|med|bio|care|pharma|wellness/, 178],
  [/edu|learn|school|skill/, 38],
  [/logist|transport|mobility|delivery|supply/, 24],
  [/commerce|retail|shop|market|fashion/, 335],
  [/\bai\b|ai-|data|saas|dev|software|cloud|cyber|tech/, 250],
  [/media|creat|music|film|content|gaming|entertain|social/, 285],
  [/real-?estate|prop|construct|housing|travel|hospitality|tourism/, 8],
  [/gov|civic|legal|nonprofit|impact/, 195],
];

export function profileHue(categorySlug: string | null | undefined, name: string): number {
  const cat = (categorySlug ?? "").toLowerCase();
  if (cat) for (const [re, hue] of CATEGORY_HUES) if (re.test(cat)) return hue;
  let h = 0;
  for (const ch of name.toLowerCase()) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return h % 360;
}
