import { describe, expect, it } from "vitest";
import { firstMissingRequired, nextStep, type SetupData } from "./setup-steps";

const empty: SetupData = { name: "Acme", tagline: "", categoryId: "", country: "", city: "", logoUrl: null, description: "", foundedYear: "", tags: "", websiteUrl: "", stage: "", problemStatement: "", solution: "" };

describe("guided company setup", () => {
  it("resumes at the first missing required answer", () => {
    expect(firstMissingRequired(empty)).toBe("tagline");
    expect(firstMissingRequired({ ...empty, tagline: "t", categoryId: "c", country: "ET", logoUrl: "https://x/y.png", description: "d", foundedYear: "2024" })).toBe("done");
  });
  it("walks in order, or jumps between gaps when fixing", () => {
    expect(nextStep("tagline", empty, false)).toBe("category");
    expect(nextStep("tagline", { ...empty, tagline: "t", categoryId: "c" }, true)).toBe("location");
    expect(nextStep("problem", empty, false)).toBe("done");
  });
});
