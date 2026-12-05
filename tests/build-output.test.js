import { describe, it, expect } from "vitest";
import { readFileSync, existsSync, readdirSync } from "node:fs";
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
  it("home sections are in static HTML", () => {
    const h = html("index.html");
    ["CompletumHealth", "Vizualytic Data Solutions", "Three-Tier GCP Platform", "Radar", "Selected work",
     "Let&#x27;s ship something reliable", "nitish.kumar.cs57@gmail.com", "Prometheus"].forEach(s => expect(h).toContain(s));
    expect(h).not.toMatch(/swiper/i);
  });
  it("home sections carry the pipeline-rail ids in order", () => {
    const h = html("index.html");
    const pos = ["hero", "experience", "projects", "stack", "contact"].map(id => h.indexOf(`id="${id}"`));
    pos.forEach(p => expect(p).toBeGreaterThan(-1));
    expect([...pos].sort((a, b) => a - b)).toEqual(pos);
  });
  it("every skill group is a panel with always-visible names", () => {
    const h = html("index.html");
    ["// cloud", "// k8s", "// cicd", "// iac", "// observability", "// dev", "Argo Workflows", "Loki"].forEach(s => expect(h).toContain(s));
  });
  it("has no resume popup and no stale email", () => {
    ["index.html", "about.html", "projects.html"].forEach(f => {
      const h = html(f);
      expect(h).not.toContain("cs57@mail.com");
      expect(h).not.toMatch(/ResumeModal|role="dialog"/);
      // nav CV control is a direct download link
      expect(h).toMatch(/<a[^>]*href="\/resume\/Nitish_Kumar_DevOps_CV\.pdf"[^>]*download[^>]*>(Resume|CV) ↓<\/a>/);
    });
    expect(existsSync("components/ResumeModal.jsx")).toBe(false);
  });
  it("home copy makes no unsourced claims", () => {
    const h = html("index.html");
    expect(h).not.toMatch(/all used in production|on-call/i);
  });
  it("emits case studies only for GCP and Radar", () => {
    expect(existsSync("out/projects/three-tier-gcp-platform.html")).toBe(true);
    expect(existsSync("out/projects/radar.html")).toBe(true);
    expect(existsSync("out/projects/taskara.html")).toBe(false);
    expect(html("projects/three-tier-gcp-platform.html")).toMatch(/Workload Identity Federation/);
  });
  it("projects page lists every project in static HTML", () => {
    const h = html("projects.html");
    ["Calsphere", "Placement payout calculator", "Ts-cloud", "Healthcare", "Kubernetes Dashboard"].forEach(s => expect(h).toContain(s));
  });
  it("about uses the new facts and no signature font", () => {
    const h = html("about.html");
    expect(h).toContain("nitish.kumar.cs57@gmail.com");
    expect(h).toMatch(/RGPV/);
    expect(html("index.html")).not.toMatch(/Great_Vibes|great-vibes/i);
  });
  it("word-split headings keep a non-collapsing space between words", () => {
    const h = html("index.html");
    // SplitText (by word) puts U+00A0 inside each word mask; a plain space
    // there would collapse and run the words together.
    ["Keeping", "production", "Let&#x27;s", "ship"].forEach(w => expect(h).toContain(`${w}</span>\u00a0</span>`));
  });
  it("every page has the social preview card", () => {
    ["index.html", "about.html", "projects.html", "designs.html", "projects/radar.html"].forEach(f => {
      const h = html(f);
      expect(h).toMatch(/property="og:image"[^>]*\/og\.png/);
      expect(h).toContain('name="twitter:card" content="summary_large_image"');
    });
    expect(existsSync("public/og.png")).toBe(true);
  });
  it("sitemap includes case studies", () => expect(readFileSync("out/sitemap.xml", "utf8")).toContain("/projects/radar"));

  it("child pages keep siteName, type and per-route twitter metadata", () => {
    [["about.html", "About"], ["projects.html", "Projects"], ["designs.html", "Designs"], ["projects/radar.html", "Radar — case study"]].forEach(([f, t]) => {
      const h = html(f);
      expect(h).toContain('<meta property="og:site_name" content="Nitish Kumar"/>');
      expect(h).toMatch(/<meta property="og:type" content="(website|article)"\/>/);
      expect(h).toContain(`<meta name="twitter:title" content="${t} — Nitish Kumar"/>`);
    });
  });
  it("has a skip link to <main id=\"main\">", () => {
    const h = html("index.html");
    expect(h).toMatch(/<a[^>]*href="#main"[^>]*>Skip to content<\/a>/);
    expect(h).toMatch(/<main[^>]*id="main"/);
  });
});

// Bundle hygiene: the scripts index.html loads up front must not carry
// three, GSAP, Lenis or tailwind-merge (they load lazily or not at all).
// Lenis is matched by its runtime marker too: `new Lenis` does not survive
// minification.
const FORBIDDEN = [
  ["three", /WebGLRenderer/],
  ["GSAP", /GreenSock/],
  ["Lenis", /new Lenis|lenisVersion/],
  ["tailwind-merge", /twMerge/],
];
const initialChunks = () =>
  [...html("index.html").matchAll(/<script[^>]*\ssrc="(\/_next\/[^"]+)"/g)].map(m => m[1]);
const chunkDir = "out/_next/static/chunks";

describe("initial bundle", () => {
  it("index.html loads its chunks from out/", () => {
    const chunks = initialChunks();
    expect(chunks.length).toBeGreaterThan(0);
    chunks.forEach(src => expect(existsSync(`out${src}`)).toBe(true));
  });
  it.each(FORBIDDEN)("keeps %s out of the initial chunks", (name, re) => {
    const offenders = initialChunks().filter(src => re.test(readFileSync(`out${src}`, "utf8")));
    expect(offenders).toEqual([]);
  });
  // Guards the guard: each lazy library is in the build somewhere, so the
  // matchers above would catch it if it moved into an initial chunk.
  it.each(FORBIDDEN.slice(0, 3))("the %s matcher finds the lazy chunk", (name, re) => {
    const all = readdirSync(chunkDir).filter(f => f.endsWith(".js"));
    const hits = all.filter(f => re.test(readFileSync(`${chunkDir}/${f}`, "utf8")));
    expect(hits.length).toBeGreaterThan(0);
    hits.forEach(f => expect(initialChunks()).not.toContain(`/_next/static/chunks/${f}`));
  });
});
