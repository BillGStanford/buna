import { describe, expect, it } from "vitest";
import { shareTargets, withReferral } from "./share";

describe("sharing", () => {
  it("adds only a well-formed referral code", () => {
    expect(withReferral("https://buna.et/startups/a", "0123ABCDEF")).toBe("https://buna.et/startups/a?ref=0123ABCDEF");
    expect(withReferral("https://buna.et/", "<script>")).toBe("https://buna.et/");
    expect(withReferral("https://buna.et/", null)).toBe("https://buna.et/");
  });
  it("encodes the link for Telegram", () => {
    expect(shareTargets("https://buna.et/?ref=0123ABCDEF", "Hi")[0]!.href).toBe("https://t.me/share/url?url=https%3A%2F%2Fbuna.et%2F%3Fref%3D0123ABCDEF&text=Hi");
  });
});
