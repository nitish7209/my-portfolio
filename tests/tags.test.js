import { describe, it, expect } from "vitest";
import { fitTags } from "../lib/tags";

describe("fitTags", () => {
  it("keeps short tag lists whole", () => {
    expect(fitTags(["Go", "Docker"])).toEqual({ shown: ["Go", "Docker"], more: 0 });
  });
  it("never shows more than max chips", () => {
    const r = fitTags(["a", "b", "c", "d", "e", "f", "g"], { budget: 100, max: 5 });
    expect(r.shown).toHaveLength(5);
    expect(r.more).toBe(2);
  });
  it("stops at the character budget and counts the rest", () => {
    const tags = ["GCP", "Kubernetes", "ArgoCD", "Terraform", "GitHub Actions", "KEDA", "Prometheus", "Helm"];
    const r = fitTags(tags, { budget: 34 });
    expect(r.shown.length + r.more).toBe(tags.length);
    expect(r.shown.length).toBeLessThan(5);
    const cost = r.shown.reduce((n, t) => n + t.length + 3, 0) + 4;
    expect(cost).toBeLessThanOrEqual(34);
  });
  it("always shows at least one tag", () => {
    expect(fitTags(["A very very long tag name indeed"], { budget: 5 }).shown).toHaveLength(1);
  });
});
