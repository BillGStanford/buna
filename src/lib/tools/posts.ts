export type PostInput = { name: string; oneLiner: string; audience: string; problem: string; url: string; tone: "excited" | "professional" | "humble"; buna: string };

const tag = (s: string) => "#" + s.replace(/[^a-z0-9]/gi, "");
/** Three announcement drafts built from fixed structures filled with the founder's own words. */
export function writePosts(i: PostInput) {
  const link = i.url.trim(); const name = i.name.trim() || "Our startup"; const one = i.oneLiner.trim() || "something new for founders";
  const aud = i.audience.trim() ? ` for ${i.audience.trim()}` : ""; const prob = i.problem.trim();
  const buna = i.buna.trim() ? `Follow ${name} on Buna: ${i.buna.trim()}` : "Find us on Buna: buna.africa";
  const open = { excited: `🚀 ${name} is live!`, professional: `Today we're launching ${name}.`, humble: `After a lot of work, ${name} is out in the world.` }[i.tone];
  const x = [open, `${name} is ${one}${aud}.`, link, `${buna}`, "#buildinpublic " + tag("Africa")].filter(Boolean).join("\n\n");
  const li = [open, `${name} is ${one}${aud}.`, prob ? `The problem: ${prob}` : "", `What we're building: ${one}.`, link ? `Try it: ${link}` : "", "I'd love your feedback. What would make this more useful for you?", buna, "#startups #Africa #buildinpublic"].filter(Boolean).join("\n\n");
  const tg = [`${open}`, `📌 ${name}: ${one}${aud}.`, prob ? `❓ ${prob}` : "", link ? `🔗 ${link}` : "", `🌍 ${buna}`].filter(Boolean).join("\n\n");
  return { x, li, tg };
}
