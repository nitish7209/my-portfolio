import { describe, it, expect } from "vitest";
import { readFileSync, existsSync } from "node:fs";
const html = p => readFileSync(`out/${p}`, "utf8");
describe("static export", () => {
  it("emits every route", () => ["index.html","about.html","projects.html","designs.html","llms.txt"].forEach(f => expect(existsSync(`out/${f}`)).toBe(true)));
  it("ships Tailwind tokens", () => expect(html("index.html")).toMatch(/--color-background|--background/));
  it("has no Backend CV anywhere", () => ["index.html","about.html","projects.html"].forEach(f => expect(html(f)).not.toMatch(/Backend_CV/)));
  it("never hides content in static HTML", () => {
    const h = html("index.html");
    expect(h).not.toMatch(/<(h1|h2|p)[^>]*style="[^"]*(opacity:\s*0|visibility:\s*hidden)/);
  });
  it("hero text and metrics are in static HTML", () => {
    const h = html("index.html");
    ["Nitish Kumar", "DevOps Engineer", "Download DevOps CV", "50–60%", "Cloud cost cut", "&lt;1 hr"].forEach(s => expect(h).toContain(s));
  });
});
