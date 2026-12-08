import { describe, expect, it } from "vitest";
import { escapeHtml, renderEmail } from "./templates";

describe("email templates", () => {
  it("escapes html in every dynamic field", () => {
    const { html } = renderEmail({
      heading: "<script>alert(1)</script>",
      paragraphs: ['Hi <img src=x onerror="bad()">'],
      cta: { label: "Open", url: "https://example.com/?a=1&b=2" },
    });
    expect(html).not.toContain("<script>");
    expect(html).not.toContain('<img src=x');
    expect(html).toContain("&lt;script&gt;");
    expect(html).toContain("a=1&amp;b=2");
  });
  it("drops non-http call-to-action links", () => {
    const { html } = renderEmail({ heading: "x", paragraphs: [], cta: { label: "Click", url: "javascript:alert(1)" } });
    expect(html).not.toContain("javascript:");
  });
  it("adds Buna branding and useful footer links to every email", () => {
    const { html, text } = renderEmail({ heading: "Welcome", paragraphs: ["Hello"] });
    expect(html).toContain("/icons/icon-192.png");
    expect(html).toContain("alt=\"Buna\"");
    expect(html).toContain("/startups");
    expect(html).toContain("/launches");
    expect(html).toContain("/privacy");
    expect(html).toContain("/terms");
    expect(text).toContain("Explore startups:");
    expect(text).toContain("Privacy:");
  });
  it("escapeHtml handles quotes", () => {
    expect(escapeHtml(`"'&<>`)).toBe("&quot;&#39;&amp;&lt;&gt;");
  });
});
