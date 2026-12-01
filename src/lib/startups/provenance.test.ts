import { describe, expect, it } from "vitest";
import { sourceStatusDescription, sourceStatusLabel } from "./provenance";

describe("company information provenance labels", () => {
  it("clearly distinguishes founder-reported claims from reviewed evidence", () => {
    expect(sourceStatusLabel("founder_reported")).toBe("Founder-reported");
    expect(sourceStatusDescription("founder_reported")).toContain("not independently verified");
    expect(sourceStatusLabel("verified")).toBe("Evidence reviewed by Buna");
    expect(sourceStatusDescription("verified")).toContain("not an endorsement");
  });

  it("does not present estimates or disputed claims as verified facts", () => {
    expect(sourceStatusLabel("estimated")).toBe("Estimated");
    expect(sourceStatusLabel("disputed")).toBe("Disputed");
    expect(sourceStatusDescription("disputed")).toContain("disputed");
  });

  it("handles new or unknown provenance values safely", () => {
    expect(sourceStatusLabel("unknown")).toBe("Source not classified");
    expect(sourceStatusDescription("unknown")).toContain("not been classified");
  });
});
