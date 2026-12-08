import { getSiteUrl } from "@/lib/env";

/** HTML email building blocks. Every dynamic value MUST pass through escapeHtml. */

const BRAND = { primary: "#087F5B", deep: "#075B43", ink: "#172B24", muted: "#64746B", border: "#E1EAE4", mint: "#E7F7EF" };

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export type EmailContent = {
  heading: string;
  paragraphs: string[];
  cta?: { label: string; url: string };
  footnote?: string;
};

export function renderEmail(content: EmailContent): { html: string; text: string } {
  const siteUrl = getSiteUrl();
  const site = escapeHtml(siteUrl);
  const paragraphs = content.paragraphs
    .map((p) => `<p style="margin:0 0 16px;font-size:15px;line-height:1.6;color:${BRAND.ink}">${escapeHtml(p)}</p>`)
    .join("");
  const cta = content.cta && /^https?:\/\//i.test(content.cta.url)
    ? `<p style="margin:24px 0"><a href="${escapeHtml(content.cta.url)}" style="background:${BRAND.primary};color:#ffffff;text-decoration:none;font-weight:600;font-size:15px;padding:12px 20px;border-radius:8px;display:inline-block">${escapeHtml(content.cta.label)}</a></p>`
    : "";
  const footnote = content.footnote
    ? `<p style="margin:24px 0 0;font-size:13px;line-height:1.5;color:${BRAND.muted}">${escapeHtml(content.footnote)}</p>`
    : "";
  const footer = `<tr><td style="padding:22px 32px 26px;border-top:1px solid ${BRAND.border};background:#FAFCFA">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>
<td valign="middle" style="padding-bottom:14px">
<a href="${site}/" style="text-decoration:none;color:${BRAND.deep};font-size:19px;font-weight:700">
<img src="${site}/icons/icon-192.png" width="32" height="32" alt="Buna" style="display:inline-block;vertical-align:middle;border:0;margin-right:8px" />
<span style="vertical-align:middle">Buna</span></a>
</td></tr><tr><td style="font-size:12px;line-height:1.9;color:${BRAND.muted}">
<a href="${site}/startups" style="color:${BRAND.deep};text-decoration:none">Startups</a>
&nbsp;&nbsp;·&nbsp;&nbsp;<a href="${site}/launches" style="color:${BRAND.deep};text-decoration:none">Launches</a>
&nbsp;&nbsp;·&nbsp;&nbsp;<a href="${site}/about" style="color:${BRAND.deep};text-decoration:none">About</a>
&nbsp;&nbsp;·&nbsp;&nbsp;<a href="${site}/contact" style="color:${BRAND.deep};text-decoration:none">Contact</a>
<br /><a href="${site}/privacy" style="color:${BRAND.muted};text-decoration:underline">Privacy</a>
&nbsp;&nbsp;·&nbsp;&nbsp;<a href="${site}/terms" style="color:${BRAND.muted};text-decoration:underline">Terms</a>
</td></tr><tr><td style="padding-top:14px;font-size:11px;line-height:1.5;color:${BRAND.muted}">© ${new Date().getFullYear()} Buna. Built for African founders.</td></tr></table>
</td></tr>`;
  const html = `<!doctype html><html><body style="margin:0;background:#F3FBF6;padding:24px;font-family:Inter,Arial,sans-serif">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center">
<table role="presentation" width="560" style="width:100%;max-width:560px;background:#ffffff;border:1px solid ${BRAND.border};border-radius:10px;border-collapse:separate;border-spacing:0;overflow:hidden">
<tr><td style="padding:28px 32px">
<h1 style="margin:0 0 20px;font-size:20px;line-height:1.3;color:${BRAND.ink}">${escapeHtml(content.heading)}</h1>
${paragraphs}${cta}${footnote}
</td></tr>
${footer}
</table></td></tr></table></body></html>`;
  const text = [
    content.heading,
    "",
    ...content.paragraphs,
    content.cta ? `\n${content.cta.label}: ${content.cta.url}` : "",
    content.footnote ?? "",
    "",
    "Buna — Built for African founders.",
    `Explore startups: ${siteUrl}/startups`,
    `Launches: ${siteUrl}/launches`,
    `About: ${siteUrl}/about`,
    `Contact: ${siteUrl}/contact`,
    `Privacy: ${siteUrl}/privacy`,
    `Terms: ${siteUrl}/terms`,
  ]
    .filter((l) => l !== undefined)
    .join("\n");
  return { html, text };
}
