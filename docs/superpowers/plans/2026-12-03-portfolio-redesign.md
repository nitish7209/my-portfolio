# Portfolio Redesign ("Live Infrastructure") Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Turn the portfolio into a DevOps-first site with an interactive 3D Kubernetes-cluster hero, a scroll-driven deploy-pipeline story, scroll reveals everywhere and corrected content.

**Architecture:** Next.js 16 static export. Content lives in `lib/` as plain data plus small pure modules (cluster simulation, pipeline stages, quality tiers), all unit-tested with Vitest. UI moves to Tailwind v4 + shadcn tokens. Motion uses Motion and GSAP ScrollTrigger over Lenis, and the 3D uses React Three Fiber. All of these are loaded lazily, after first paint.

**Tech Stack:** Next 16.2.6, React 19.2.4, Tailwind CSS v4 (`@tailwindcss/postcss`), shadcn/ui (JSX, CSS variables), `motion`, `gsap`, `lenis`, `three`, `@react-three/fiber@9`, `@react-three/drei`, `@react-three/postprocessing`, Vitest.

**Spec:** `docs/superpowers/specs/2026-12-03-portfolio-redesign-design.md` (read it before any task).

## Global Constraints

- Per `AGENTS.md`: before writing Next code, read the relevant page in `node_modules/next/dist/docs/`. In particular:
  - `01-app/01-getting-started/11-css.md` (Tailwind)
  - `01-app/02-guides/static-exports.md` (dynamic routes in export)
  - `01-app/02-guides/lazy-loading.md`
- `output: "export"` stays. Every route is emitted as static HTML. No server-only features.
- Keep GSAP, ScrollTrigger, Motion, Lenis and Three/R3F out of the initial bundle, using dynamic `import()` and `next/dynamic` with `ssr:false`.
- Never fade large hero text from opacity 0. Hero text animates with transforms only and is fully visible in the static HTML.
- `[data-reveal]` content is visible in static HTML. It is hidden only after the animation library has loaded.
- `prefers-reduced-motion: reduce` means:
  - no scroll-scrubbed camera, no parallax, no pinning
  - reveals become plain fades
  - the 3D scene renders one static frame, or the poster
- Desktop-only smooth scroll (Lenis), on `(hover: hover) and (pointer: fine)` only.
- Palette:
  - dark default, base `#09090b`
  - accent green `#4cc38a` (light: `#16a34a`), used only for live/healthy things
  - data-flow accent cyan `#38bdf8`
  - failure red `#f43f5e`, used only for the failing pod
- Type: Geist (display) and Geist Mono (labels).
- Facts come only from the spec's "Decisions confirmed" section and `~/Desktop/nitish/job-search/profile/experience-bank.md` (DevOps section). Never use Tempo, OpenTelemetry, PeerDB, pgpool-II, Aurora or Envoy.
- Email `nitish.kumar.cs57@gmail.com`. Title "DevOps Engineer". DevOps CV only.
- Performance targets on `npx serve out`, Lighthouse: mobile ≥ 85, desktop ≥ 95.
- Commit after each task on branch `redesign-live-infra`. End commit messages with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.

## Review Focus

1. **WebGL unavailable or context lost:** the hero shows the static poster and is otherwise complete. Tested by `pickQuality` (Task 4) and the fallback check in Task 5.
2. **Reduced motion:** content is visible, nothing pins or scrubs, and the 3D is still. Tested by `pickQuality` (Task 4) and the reduced-motion browser check in Tasks 6 and 8.
3. **Phone width (390px):** no horizontal page overflow, and the pinned horizontal projects become a vertical stack. Covered by the overflow check in Task 8.
4. **No JS or a crawler:** every section's text is in `out/*.html`, and there is no inline `opacity:0` or `visibility:hidden` on content. Tested by `build-output.test.js` (Task 2, extended in later tasks).
5. **Navigating between routes repeatedly:** no duplicate pins, no leaked WebGL contexts, no stale ScrollTriggers. Covered by the route-churn browser check in Task 10.

---

## File Structure

```
lib/
  data.js            MODIFY  content: EXPERIENCE, PROJECTS (+slug, category, featured, caseStudy, repo), METRICS, SKILL_GROUPS
  site.js            MODIFY  email, jobTitle, description, RESUME (single), ROUTES
  cluster.js         CREATE  pure cluster layout and pod health state machine
  pipeline.js        CREATE  STAGES and stageForProgress()
  quality.js         CREATE  pickQuality() 3D quality tier
  format.js          CREATE  formatCounter()
  utils.js           CREATE  cn() (shadcn)
  gsap.js            KEEP
components/
  ui/                CREATE  shadcn and copied library primitives (button, badge, tabs, spotlight-card, border-beam, magnetic, text-reveal)
  motion/            CREATE  Reveal.jsx, SplitText.jsx, Counter.jsx, useReducedMotion.js
  three/             CREATE  HeroCanvas.jsx (lazy wrapper + poster), ClusterScene.jsx, CameraRig.jsx
  home/              CREATE  Hero.jsx, MetricsBand.jsx, PipelineRail.jsx, ExperienceTimeline.jsx, FeaturedProjects.jsx, StackSection.jsx, ContactCTA.jsx
  projects/          CREATE  ProjectCard.jsx, ProjectFilter.jsx, CaseStudy.jsx
  SiteShell, NavBar, Footer, Loader, CursorFollower, SmoothScroll, ThemeToggle, AgentTools   MODIFY (Tailwind restyle)
  ResumeModal.jsx, ExperienceCarousel.jsx, Experience.jsx, ProjectsBento.jsx, SkillsGrid.jsx, MarqueeBand.jsx, Hero.jsx (old)   DELETE when replaced
app/
  page.jsx                       MODIFY  new home composition
  projects/[slug]/page.jsx       CREATE  case-study routes
  llms.txt/route.js              MODIFY
  globals.css                    REWRITE Tailwind v4 + tokens
postcss.config.mjs, components.json, vitest.config.mjs   CREATE
tests/                           CREATE  content.test.js, llms.test.js, cluster.test.js, pipeline.test.js, quality.test.js, format.test.js, build-output.test.js
public/resume/Nitish_Kumar_Backend_CV.pdf, public/Nitish_Kumar_DevOps_Cv.pdf   DELETE
```

---

### Task 1: Test harness and corrected content

**Files:**
- Create: `vitest.config.mjs`, `tests/content.test.js`, `tests/llms.test.js`
- Modify: `package.json` (scripts `test`, `test:build`; devDep `vitest`), `lib/data.js`, `lib/site.js`, `app/llms.txt/route.js`, `components/AgentTools.jsx`, `CLAUDE.md` (contact email)
- Delete: `public/resume/Nitish_Kumar_Backend_CV.pdf`, `public/Nitish_Kumar_DevOps_Cv.pdf` (stray duplicate; check nothing references it with `grep -r "DevOps_Cv" app components lib`)

**Interfaces:**
- Produces:
  - `SITE.email = "nitish.kumar.cs57@gmail.com"` and `SITE.jobTitle = "DevOps Engineer"`.
  - `RESUME = { label: "DevOps CV", file: "/resume/Nitish_Kumar_DevOps_CV.pdf" }`, which replaces `RESUMES`.
  - `PROJECTS[i]` fields:
    - `{ slug: string, title, desc, tags: string[], live: string|null, repo?: string, linkLabel?, year }`
    - `category: "devops"|"fullstack"|"opensource"|"freelance"`
    - `featured: 1|2|3|4|null`
    - `caseStudy?: { problem: string, architecture: string[], did: string[], outcome: string }`
  - `METRICS: { value: number, prefix?: string, suffix?: string, display?: string, label: string, source: string }[]`, 4 items.
  - `EXPERIENCE[i]`: `{ role, company, period, type: "Full-time"|"Freelance", points: string[], current: boolean }`.
  - `SKILL_ICONS[i].group: "cloud"|"k8s"|"cicd"|"iac"|"observability"|"dev"`, replacing `category`.
  - `SKILL_GROUPS: { id, label }[]` in display order.
  - `export const PROJECT_CATEGORIES = [{id:"all",label:"All"},{id:"devops",label:"DevOps"},{id:"fullstack",label:"Full-stack"},{id:"opensource",label:"Open source"},{id:"freelance",label:"Freelance"}]`.

- [ ] **Step 1: Install Vitest and add scripts**

Run `npm i -D vitest`. Add `"test": "vitest run --exclude tests/build-output.test.js"` and `"test:build": "vitest run tests/build-output.test.js"`. `vitest.config.mjs` uses `environment: "node"` and `include: ["tests/**/*.test.js"]`.

- [ ] **Step 2: Write the failing content tests** in `tests/content.test.js`

```js
import { describe, it, expect } from "vitest";
import { SITE, RESUME } from "../lib/site";
import { EXPERIENCE, PROJECTS, METRICS, SKILL_ICONS, SKILL_GROUPS, PROJECT_CATEGORIES } from "../lib/data";

describe("identity", () => {
  it("uses the gmail address", () => expect(SITE.email).toBe("nitish.kumar.cs57@gmail.com"));
  it("is DevOps-first", () => expect(SITE.jobTitle).toBe("DevOps Engineer"));
  it("offers only the DevOps CV", () => expect(RESUME.file).toBe("/resume/Nitish_Kumar_DevOps_CV.pdf"));
});

describe("experience", () => {
  it("lists Vizualytic as DevOps Engineer, current", () => {
    expect(EXPERIENCE[0]).toMatchObject({ role: "DevOps Engineer", company: "Vizualytic Data Solutions", period: "Jan 2024 – Present", type: "Full-time", current: true });
  });
  it("lists CompletumHealth as freelance DevOps", () => {
    expect(EXPERIENCE[1]).toMatchObject({ role: "Freelance DevOps Engineer", company: "CompletumHealth", period: "Jul 2023 – Jan 2024", type: "Freelance", current: false });
  });
  it("keeps the freelance MERN entry", () => {
    expect(EXPERIENCE[2]).toMatchObject({ role: "Freelance MERN Stack Developer", type: "Freelance" });
  });
  it("never says MERN Stack Developer at Vizualytic", () => {
    expect(EXPERIENCE.find(e => e.company.startsWith("Vizualytic")).role).not.toMatch(/MERN/);
  });
});

describe("projects", () => {
  const by = slug => PROJECTS.find(p => p.slug === slug);
  it("has unique slugs", () => expect(new Set(PROJECTS.map(p => p.slug)).size).toBe(PROJECTS.length));
  it("only uses known categories", () => {
    const ids = PROJECT_CATEGORIES.map(c => c.id).filter(id => id !== "all");
    PROJECTS.forEach(p => expect(ids).toContain(p.category));
  });
  it("features GCP, Radar, Healthcare, Taskara in order", () => {
    const f = PROJECTS.filter(p => p.featured).sort((a, b) => a.featured - b.featured).map(p => p.slug);
    expect(f).toEqual(["three-tier-gcp-platform", "radar", "healthcare-microservices", "taskara"]);
  });
  it("has case studies only for GCP and Radar", () => {
    expect(PROJECTS.filter(p => p.caseStudy).map(p => p.slug).sort()).toEqual(["radar", "three-tier-gcp-platform"]);
  });
  it("describes Calsphere as a placement payout calculator", () => {
    expect(by("calsphere").desc).toBe("Placement payout calculator for consulting firms. Splits each client billing into the consultant's pay, incentives and the consultancy's margin.");
    expect(by("calsphere").desc).not.toMatch(/calendar/i);
    expect(by("calsphere").category).toBe("freelance");
  });
  it("keeps Ts-cloud freelance", () => expect(by("ts-cloud").category).toBe("freelance"));
  it("uses null, not '#', for missing links", () => PROJECTS.forEach(p => expect(p.live).not.toBe("#")));
  it("adds the two GitHub DevOps projects", () => {
    expect(by("healthcare-microservices")).toMatchObject({ category: "devops", repo: "https://github.com/nitish7209/devops-automation" });
    expect(by("k8s-dashboard")).toMatchObject({ category: "devops", repo: "https://github.com/nitish7209/k8s-dashboard" });
  });
});

describe("metrics", () => {
  it("leads with the 50–60% cost cut credited to freelance CompletumHealth", () => {
    expect(METRICS[0]).toMatchObject({ display: "50–60%", label: "Cloud cost cut", source: "CompletumHealth (freelance)" });
  });
  it("has the three Vizualytic metrics", () => {
    expect(METRICS.slice(1).map(m => m.source)).toEqual(["Vizualytic", "Vizualytic", "Vizualytic"]);
  });
});

describe("skills", () => {
  it("assigns every skill to a declared group", () => {
    const ids = SKILL_GROUPS.map(g => g.id);
    SKILL_ICONS.forEach(s => expect(ids).toContain(s.group));
  });
  it("lists observability tools", () => {
    expect(SKILL_ICONS.filter(s => s.group === "observability").map(s => s.name)).toEqual(expect.arrayContaining(["Prometheus", "Grafana", "Loki"]));
  });
});
```

- [ ] **Step 3: Run it to confirm it fails**

Run `npm test`. Expected: FAIL (email, jobTitle, `RESUME` undefined, and so on).

- [ ] **Step 4: Update `lib/site.js` and `lib/data.js` until the tests pass**

**`lib/site.js`:**
- `description`: "Portfolio of Nitish Kumar — DevOps Engineer building Kubernetes platforms, GitOps pipelines and cost-efficient cloud infrastructure."
- Add `location: "Dhanbad, India · open to remote / Bengaluru"`.

**`EXPERIENCE`:**
- Vizualytic, 4 points:
  - "Automated CI/CD with GitHub Actions — 60% less deployment effort, consistent daily releases"
  - "Ran Kubernetes + Helm for 3+ production services with zero-downtime rollouts and automated rollback"
  - "Provisioned infra with Terraform — environment setup from days to under an hour, no config drift"
  - "Set up ArgoCD + Argo Workflows for GitOps with declarative state and a full audit trail"
- CompletumHealth, 4 points:
  - "Cut cloud costs 50–60% through rightsizing, idle-resource cleanup and reserved capacity"
  - "Hardened security: IAM least privilege, centralized secrets, vulnerability scanning on K8s workloads"
  - "Deployed self-managed HA ClickHouse and Dagster on Kubernetes"
  - "Administered production AKS: version upgrades, node-pool scaling, health monitoring"
- Third entry: the existing "Freelance MERN Stack Developer" entry, unchanged apart from the new fields.

**`METRICS`:**

| value | prefix | suffix | display | label | source |
|---|---|---|---|---|---|
| 60 | "50–" | "%" | "50–60%" | "Cloud cost cut" | "CompletumHealth (freelance)" |
| 60 | | "%" | "60%" | "Less deployment effort" | "Vizualytic" |
| | | | "<1 hr" | "Environment setup, was days" | "Vizualytic" |
| 3 | | "+" | "3+" | "Services with zero-downtime rollouts" | "Vizualytic" |

**`PROJECTS`:**
- slugs: `three-tier-gcp-platform` (repo `https://github.com/nitish7209/gcp-tf-infra`), `radar`, `healthcare-microservices`, `taskara`, `k8s-dashboard`, `authkit-api`, `ts-cloud`, `calsphere`, `vaculator`, `aditi-one`
- Healthcare desc, from its README: "Healthcare portal with three Go microservices (patient, insurance, pricing) behind a single-page UI — location-based pricing, insurance verification and billing." Tags: Go, Microservices, Docker, REST API.
- K8s dashboard desc: "Read-only Kubernetes dashboard backend in Express + TypeScript — pods, nodes, namespaces and a live stream of warning events via the Kubernetes API." Tags: Kubernetes, TypeScript, Express, Node.js.
- Case studies come only from the spec, the experience bank (GCP) and the existing Radar text.

**`SKILL_ICONS`:**
- Add Prometheus, Grafana, Loki and ArgoCD, grouped under observability or cicd.
- Self-host their SVGs in `public/icons/skills/` (sources: simple-icons/devicon).
- `SKILL_GROUPS` order: cloud, k8s, cicd, iac, observability, dev.

- [ ] **Step 5: Run the tests**

Run `npm test`. Expected: all content tests PASS.

- [ ] **Step 6: Write the failing `tests/llms.test.js`**

```js
import { it, expect } from "vitest";
import { GET } from "../app/llms.txt/route";
it("llms.txt is DevOps-first, gmail, single CV, no Backend CV", async () => {
  const body = await GET().text();
  expect(body).toMatch(/> DevOps Engineer\./);
  expect(body).toContain("nitish.kumar.cs57@gmail.com");
  expect(body).toContain("/resume/Nitish_Kumar_DevOps_CV.pdf");
  expect(body).not.toMatch(/Backend_CV|calendar/i);
});
```

- [ ] **Step 7: Update `app/llms.txt/route.js` and `components/AgentTools.jsx`**

- `llms.txt`:
  - Rename the "Resumes" section to "Resume", with a single line.
  - Add a "Highlights" section listing `METRICS` as `display — label (source)`.
  - Group skills by `SKILL_GROUPS`.
- `AgentTools`: `get_resume_links` becomes `get_resume_link` and returns `RESUME`. `list_projects` adds an optional `category` filter.

Run `npm test`. Expected: PASS.

- [ ] **Step 8: Update the existing UI so the build still works**

The existing UI reads `RESUMES`, `SKILL_ICONS.category` and `live === "#"`. To keep `npm run build` green:
- `ResumeModal`: use the single `RESUME` and download it directly.
- `SkillsGrid`: switch to `group`.
- Cards: treat `null` the same as `"#"`.

Run `npm run build`. Expected: success.

- [ ] **Step 9: Commit** with `git commit -m "Correct content: DevOps-first, gmail, single CV, Calsphere, new projects"`

---

### Task 2: Tailwind v4, shadcn and design tokens

**Files:**
- Create: `postcss.config.mjs`, `components.json`, `lib/utils.js`, `components/ui/button.jsx`, `components/ui/badge.jsx`, `tests/build-output.test.js`
- Rewrite: `app/globals.css`
- Modify: `components/SiteShell.jsx` (drop inline `T.bg` styles in favour of `bg-background text-foreground`), `app/layout.js` (remove the `locomotive-scroll.css` import), `package.json`

**Interfaces:**
- Produces:
  - Tailwind utility classes backed by tokens: `background`, `foreground`, `muted`, `muted-foreground`, `card`, `border`, `accent-live`, `flow`, `danger`, `glass`.
  - `cn(...classes)` exported from `lib/utils.js`.
  - `<Button variant="default|outline|ghost|glass" size="sm|md|lg" asChild>`.
  - `.glass` utility: `backdrop-blur-xl bg-white/[.04] border border-white/10`, plus a light variant.
  - The `t` theme object in `useSite()` stays until Task 11 removes it, so old components keep working during migration.

- [ ] **Step 1: Install and configure**

- `npm i -D tailwindcss @tailwindcss/postcss` and `npm i clsx tailwind-merge class-variance-authority`. Follow `node_modules/next/dist/docs/01-app/01-getting-started/11-css.md` for `postcss.config.mjs` and the `@import "tailwindcss";` line.
- Run `npx shadcn@latest init`:
  - JS rather than TSX: `"tsx": false` in `components.json`
  - CSS variables on
  - aliases `@/components`, `@/lib`
- Add the `@/*` path alias to `tsconfig.json` if it's missing.

- [ ] **Step 2: Write `app/globals.css`**

- `@import "tailwindcss"`, then `@theme inline` mapping to CSS variables.
- `:root` holds the light tokens. `.dark` holds the dark tokens, using the Global Constraints palette.
- `@custom-variant dark (&:is(.dark *))`.
- Keep the existing reset, scrollbar, `.route-enter` and reduced-motion rules.
- Add a subtle noise background utility (an inline SVG data URI).

- [ ] **Step 3: Write the failing `tests/build-output.test.js`**

```js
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
});
```

- [ ] **Step 4: Build and run the test**

Run `npm run build && npm run test:build`. Expected: FAIL on "ships Tailwind tokens" before Step 2 is wired in, then PASS after it.

- [ ] **Step 5: Check visually in both themes**

Start `npx serve out` and open `/` in dark and light. Expected: the page renders with no unstyled flash, and the existing sections still look correct.

- [ ] **Step 6: Commit** with `git commit -m "Add Tailwind v4, shadcn and design tokens"`

---

### Task 3: Motion foundation (Lenis, reveals, split text, counters)

**Files:**
- Create: `lib/format.js`, `tests/format.test.js`, `components/motion/useReducedMotion.js`, `components/motion/Reveal.jsx`, `components/motion/SplitText.jsx`, `components/motion/Counter.jsx`, `components/ui/magnetic.jsx`, `components/ui/spotlight-card.jsx`, `components/ui/border-beam.jsx`
- Rewrite: `components/SmoothScroll.jsx` (plain Lenis on GSAP's ticker; keeps the `getLenis()` and `lockScroll(locked)` exports)
- Modify: `package.json` (remove `locomotive-scroll`; `lenis` stays pinned)

**Interfaces:**
- Produces:
  - `formatCounter(value: number, { prefix = "", suffix = "", progress: 0..1 }) → string`. Example: `formatCounter(60, { prefix: "50–", suffix: "%", progress: 1 }) === "50–60%"`. The number is rounded to an integer.
  - `useReducedMotion(): boolean`. SSR-safe: returns `false` on the server, then follows the media query.
  - `<Reveal as="div" delay={0} y={24} stagger={0.08}>{children}</Reveal>`. Wraps children, reveals `[data-reveal]` descendants (or itself) on enter, and generalizes `hooks/useReveal.js`.
  - `<SplitText as="h2" by="word|line" className>{string}</SplitText>`. The text is real in the HTML. Words are wrapped in spans with `aria-hidden` on the animated copy and an `sr-only` full string.
  - `<Counter value prefix suffix display />`. Counts up once on enter. Renders `display` as-is when `value` is undefined.
  - `<Magnetic strength={0.3}>`, `<SpotlightCard className>`, `<BorderBeam duration={8} />`. Adapted from Motion Primitives and Skiper UI, with a source URL comment at the top of each file.

- [ ] **Step 1: Write the failing `tests/format.test.js`**

```js
import { it, expect } from "vitest";
import { formatCounter } from "../lib/format";
it("formats the final value", () => expect(formatCounter(60, { prefix: "50–", suffix: "%", progress: 1 })).toBe("50–60%"));
it("formats mid-progress rounded", () => expect(formatCounter(60, { suffix: "%", progress: 0.5 })).toBe("30%"));
it("clamps progress", () => expect(formatCounter(3, { suffix: "+", progress: 2 })).toBe("3+"));
it("starts at zero", () => expect(formatCounter(3, { progress: 0 })).toBe("0"));
```

- [ ] **Step 2: Run it**

Run `npm test`. Expected: FAIL (module missing).

- [ ] **Step 3: Implement `formatCounter`, then run the tests**

Run `npm test`. Expected: PASS.

- [ ] **Step 4: Implement the motion components and rewrite `SmoothScroll`**

- `SmoothScroll` uses `new Lenis({ lerp: 0.1 })`, `lenis.on("scroll", ScrollTrigger.update)` and `gsap.ticker.add(t => lenis.raf(t * 1000))`.
- It is created once, not per route. On `pathname` change it calls `lenis.scrollTo(0, { immediate: true })` and then `ScrollTrigger.refresh()`.
- All motion components:
  - return children unanimated when `useReducedMotion()` is true
  - load GSAP only through `lib/gsap.js`
  - load Motion only through `LazyMotion` with `lib/motionFeatures.js`

- [ ] **Step 5: Check the build and the old reveals**

Run `npm uninstall locomotive-scroll && npm run build && npm run test:build`. Expected: PASS. Spot-check `/` in the browser: smooth scroll works, and existing reveals still fire.

- [ ] **Step 6: Commit** with `git commit -m "Motion foundation: Lenis, Reveal, SplitText, Counter, UI primitives"`

---

### Task 4: Cluster simulation and quality tiers (pure logic)

**Files:**
- Create: `lib/cluster.js`, `lib/quality.js`, `tests/cluster.test.js`, `tests/quality.test.js`

**Interfaces:**
- Produces:
  - `createCluster({ nodes = 5, podsPerNode = 4, seed = 7 }) → { nodes: {id, position:[x,y,z]}[], pods: {id, nodeId, angle, radius, status:"running"}[], edges: [nodeIdA, nodeIdB][] }`.
    - Deterministic for a given seed (use a small seeded PRNG such as mulberry32).
    - Nodes sit on a ring of radius 3, with y jitter of at most ±0.6.
    - Edges form a ring plus the hub links from node 0.
  - `stepHealth(pods, { now: number, failEvery = 6000, healAfter = 1800, rand }) → pods`.
    - Pure; returns a new array.
    - At most one pod is `"failing"` at a time.
    - A pod that has been failing for at least `healAfter` ms becomes `"healing"`. After a further 600 ms it is `"running"` again.
    - A new failure is chosen at most once per `failEvery` ms, using `rand()` to pick the pod.
    - Pods carry `since: number`.
  - `pickQuality({ webgl: boolean, reducedMotion: boolean, coarsePointer: boolean, cores: number, saveData: boolean }) → "static"|"low"|"high"`.

- [ ] **Step 1: Write the failing tests**

```js
// tests/cluster.test.js
import { it, expect } from "vitest";
import { createCluster, stepHealth } from "../lib/cluster";
it("is deterministic", () => expect(createCluster({ seed: 1 })).toEqual(createCluster({ seed: 1 })));
it("has nodes*podsPerNode pods", () => expect(createCluster({ nodes: 5, podsPerNode: 4 }).pods).toHaveLength(20));
it("connects every node", () => {
  const c = createCluster({});
  c.nodes.forEach(n => expect(c.edges.some(e => e.includes(n.id))).toBe(true));
});
it("fails at most one pod and heals it", () => {
  let pods = createCluster({}).pods.map(p => ({ ...p, since: 0 }));
  pods = stepHealth(pods, { now: 6000, rand: () => 0 });
  expect(pods.filter(p => p.status === "failing")).toHaveLength(1);
  pods = stepHealth(pods, { now: 6500, rand: () => 0.5 });
  expect(pods.filter(p => p.status === "failing")).toHaveLength(1);
  pods = stepHealth(pods, { now: 7800, rand: () => 0.5 });
  expect(pods.find(p => p.status === "healing")).toBeTruthy();
  pods = stepHealth(pods, { now: 8400, rand: () => 0.5 });
  expect(pods.every(p => p.status === "running")).toBe(true);
});
it("does not mutate input", () => {
  const pods = Object.freeze(createCluster({}).pods.map(p => Object.freeze({ ...p, since: 0 })));
  expect(() => stepHealth(pods, { now: 6000, rand: () => 0 })).not.toThrow();
});

// tests/quality.test.js
import { it, expect } from "vitest";
import { pickQuality } from "../lib/quality";
const base = { webgl: true, reducedMotion: false, coarsePointer: false, cores: 8, saveData: false };
it("high on capable desktop", () => expect(pickQuality(base)).toBe("high"));
it("static without WebGL", () => expect(pickQuality({ ...base, webgl: false })).toBe("static"));
it("static with reduced motion", () => expect(pickQuality({ ...base, reducedMotion: true })).toBe("static"));
it("static on save-data", () => expect(pickQuality({ ...base, saveData: true })).toBe("static"));
it("low on touch", () => expect(pickQuality({ ...base, coarsePointer: true })).toBe("low"));
it("low on ≤4 cores", () => expect(pickQuality({ ...base, cores: 4 })).toBe("low"));
```

- [ ] **Step 2: Run them**

Run `npm test`. Expected: FAIL (modules missing).

- [ ] **Step 3: Implement both modules, then run the tests**

Run `npm test`. Expected: PASS.

- [ ] **Step 4: Commit** with `git commit -m "Cluster simulation and 3D quality tiers"`

---

### Task 5: 3D cluster scene

**Files:**
- Create: `components/three/HeroCanvas.jsx`, `components/three/ClusterScene.jsx`, `components/three/CameraRig.jsx`, `public/hero/cluster-poster.webp` (captured from the high-quality scene, ≤ 60 KB)
- Modify: `package.json` (add `@react-three/fiber@^9 @react-three/drei @react-three/postprocessing`; `three` is already present)

**Interfaces:**
- Consumes: `createCluster`, `stepHealth`, `pickQuality` (Task 4) and `useReducedMotion` (Task 3).
- Produces:
  - `<HeroCanvas className stage={0..4} />` is the only export pages use.
    - It always renders the poster `<img>` (eager, with width and height) as the base layer.
    - After `requestIdleCallback` (fallback `setTimeout(…, 1200)`), it detects WebGL and calls `pickQuality`. Unless the tier is `"static"`, it lazily imports the canvas via `next/dynamic` with `ssr:false` and cross-fades it over the poster.
    - The `stage` prop drives `CameraRig`.
  - `<ClusterScene quality="low|high" />`:
    - Nodes: emissive icosahedrons.
    - Pods: small spheres orbiting each node. Green when `running`, red with pulse when `failing`, a cyan flash when `healing`.
    - Packets: instanced points moving along `edges`.
    - The cursor tilts the group by up to ±0.25 rad, with damping.
    - Bloom only on `high`. `"low"` halves the pods and drops postprocessing.
  - `<CameraRig stage />` eases the camera between 5 preset positions, one per pipeline stage, with a damped lerp.
  - Rendering pauses while the hero is off-screen (IntersectionObserver toggles `frameloop` between `"always"` and `"never"`). The canvas sets `dpr={[1, 1.75]}`.
  - On WebGL context loss, it falls back to the poster.

- [ ] **Step 1: Install the 3D packages**

Run `npm i @react-three/fiber@^9 @react-three/drei @react-three/postprocessing`. Expected: installs cleanly against React 19.2.

- [ ] **Step 2: Build `ClusterScene` and `CameraRig`**

Mount them temporarily on the home page and look at them in `npm run dev`. Expected:
- it reads clearly as a cluster
- one pod goes red roughly every 6 s and turns back to green
- the tilt follows the cursor

- [ ] **Step 3: Capture the poster**

Take a screenshot of the high-quality scene at 1600×1000, convert it to webp at ≤ 60 KB, and save it as `public/hero/cluster-poster.webp`.

- [ ] **Step 4: Build `HeroCanvas` with the lazy and fallback logic**

- [ ] **Step 5: Check the initial bundle stays clean**

Run `npm run build`, then `grep -l "WebGLRenderer" out/_next/static/chunks/*.js`. Then check that the main page chunk, the one referenced by the first `<script>` tags in `out/index.html`, is not among the matches. Expected: three.js appears only in a lazy chunk.

- [ ] **Step 6: Check the fallback in the browser**

- With WebGL disabled (Chrome flag `--disable-webgl`, or in devtools via `HTMLCanvasElement.prototype.getContext = () => null` before load), only the poster shows and the page has no console errors.
- With reduced motion emulated in devtools, only the poster shows.

- [ ] **Step 7: Commit** with `git commit -m "3D cluster hero scene with lazy load and poster fallback"`

---

### Task 6: Hero and metrics band

**Files:**
- Create: `components/home/Hero.jsx`, `components/home/MetricsBand.jsx`
- Modify: `app/page.jsx`, `tests/build-output.test.js`
- Delete: `components/Hero.jsx`, `hooks/useTypewriter.js` (the typewriter goes; the role is static "DevOps Engineer")

**Interfaces:**
- Consumes: `HeroCanvas` (Task 5); `Counter`, `SplitText`, `Magnetic` (Task 3); `METRICS`, `SITE`, `RESUME` (Task 1).

**Layout and content:**
- Full-viewport hero with the canvas on the right ~55% on desktop and behind the text at 35% opacity on mobile.
- Availability badge with a pulsing green dot: "Available · 30-day notice".
- `h1` "Nitish Kumar", very large, with `SplitText by="line"` used as a transform-only intro.
- Role line in mono: `$ whoami → DevOps Engineer`.
- Pitch: "I build Kubernetes platforms, GitOps pipelines and cloud infrastructure that ships daily and costs less."
- Primary CTA: magnetic "Download DevOps CV", linking to `RESUME.file` with the `download` attribute.
- Secondary CTA: "View work", scrolling to `#projects`.
- `MetricsBand`: 4 glass tiles in a row (2×2 on mobile). Each has a `Counter`, a label, and the source in tiny mono text.

- [ ] **Step 1: Extend `build-output.test.js` with the failing assertions**

```js
it("hero text and metrics are in static HTML", () => {
  const h = html("index.html");
  ["Nitish Kumar", "DevOps Engineer", "Download DevOps CV", "50–60%", "Cloud cost cut", "&lt;1 hr"].forEach(s => expect(h).toContain(s));
});
```

- [ ] **Step 2: Run it**

Run `npm run build && npm run test:build`. Expected: FAIL.

- [ ] **Step 3: Implement `Hero` and `MetricsBand` and wire them into `app/page.jsx`**

Leave the old sections below them for now.

- [ ] **Step 4: Run the test again**

Run `npm run build && npm run test:build`. Expected: PASS.

- [ ] **Step 5: Check the hero in the browser**

Check it at 1440 and 390 widths, and with reduced motion. Expected:
- text is readable over the canvas
- there is no layout shift when the canvas fades in
- with reduced motion, counters show their final values immediately

- [ ] **Step 6: Commit** with `git commit -m "New hero with 3D cluster and metrics band"`

---

### Task 7: Pipeline rail and scroll-driven camera

**Files:**
- Create: `lib/pipeline.js`, `tests/pipeline.test.js`, `components/home/PipelineRail.jsx`
- Modify: `components/home/Hero.jsx` (passes `stage` to `HeroCanvas`), `app/page.jsx`

**Interfaces:**
- Produces:
  - `STAGES = [{id:"commit",label:"commit",section:"hero"},{id:"ci",label:"CI",section:"experience"},{id:"registry",label:"registry",section:"projects"},{id:"argocd",label:"ArgoCD",section:"stack"},{id:"gke",label:"GKE",section:"contact"}]`.
  - `stageForProgress(p: number) → 0..4`: clamps `p` to 0..1, then returns `Math.min(4, Math.floor(p * 5))`.
  - `useActiveStage(): number`. A hook in `PipelineRail.jsx`, also exported. It uses one ScrollTrigger per section (`#hero`, `#experience`, `#projects`, `#stack`, `#contact`), and the active stage is the last section whose top has passed 50% of the viewport.
  - `<PipelineRail active />`:
    - desktop: a fixed vertical rail on the left edge with 5 labelled dots joined by a line that fills up to the active one, plus a mono caption such as `// stage 03 — registry`
    - mobile: a 2px progress bar under the nav
  - Clicking a stage scrolls to its section (via `getLenis()?.scrollTo` or native).
  - The camera follows `active` through `CameraRig`. While the hero is off-screen the scene is paused, so the rail alone carries the story, as the spec describes.

- [ ] **Step 1: Write the failing `tests/pipeline.test.js`**

```js
import { it, expect } from "vitest";
import { STAGES, stageForProgress } from "../lib/pipeline";
it("has five stages in deploy order", () => expect(STAGES.map(s => s.id)).toEqual(["commit","ci","registry","argocd","gke"]));
it("maps progress to stages", () => {
  expect(stageForProgress(0)).toBe(0);
  expect(stageForProgress(0.45)).toBe(2);
  expect(stageForProgress(1)).toBe(4);
  expect(stageForProgress(-1)).toBe(0);
  expect(stageForProgress(3)).toBe(4);
});
```

- [ ] **Step 2: Run it**

Run `npm test`. Expected: FAIL.

- [ ] **Step 3: Implement `lib/pipeline.js`, then run the tests**

Run `npm test`. Expected: PASS.

- [ ] **Step 4: Implement `PipelineRail` and `useActiveStage`**

Add `id`s to the home sections. Under reduced motion, the rail still updates, but with no animation.

- [ ] **Step 5: Check in the browser**

Scroll top to bottom. Expected: the rail lights stages in order, the stage is correct after a reload mid-page, and clicking a stage jumps to its section.

- [ ] **Step 6: Commit** with `git commit -m "Scroll-driven deploy pipeline rail"`

---

### Task 8: Experience timeline, featured projects, stack and contact

**Files:**
- Create: `components/home/ExperienceTimeline.jsx`, `components/home/FeaturedProjects.jsx`, `components/projects/ProjectCard.jsx`, `components/home/StackSection.jsx`, `components/home/ContactCTA.jsx`
- Modify: `app/page.jsx` (final order: Hero, MetricsBand, ExperienceTimeline, FeaturedProjects, StackSection, ContactCTA, plus PipelineRail), `tests/build-output.test.js`
- Delete: `components/Experience.jsx`, `components/ExperienceCarousel.jsx`, `components/ProjectsBento.jsx`, `components/SkillsGrid.jsx`, `components/MarqueeBand.jsx`, `hooks/useReveal.js`. Remove `swiper` from `package.json`.

**Interfaces:**
- Consumes: `Reveal`, `SplitText`, `SpotlightCard`, `BorderBeam`, `Magnetic` (Task 3); `EXPERIENCE`, `PROJECTS`, `SKILL_ICONS`, `SKILL_GROUPS`, `SITE`, `RESUME` (Task 1).
- Produces: `<ProjectCard project variant="featured|grid" />`. Task 9 reuses it.
  - Shows the title, the `desc`, up to 5 tag chips and the year.
  - Links:
    - live: green dot plus `linkLabel ?? "Visit website"`
    - `repo`: "Source"
    - `caseStudy`: "Read case study →", linking to `/projects/${slug}`
  - The `featured` variant adds `BorderBeam`.

**Sections:**
- **ExperienceTimeline:** a vertical line that draws itself as you scroll (scrubbed `scaleY`). Role cards alternate sides on desktop and sit in a single column on mobile. `current` roles get a pulsing green dot. Each card reveals on enter.
- **FeaturedProjects:**
  - Desktop with fine pointer and motion allowed: the section is pinned and its 4 featured cards translate horizontally with scroll, using ScrollTrigger `pin` + `scrub`.
  - Otherwise: a vertical stack with staggered reveal.
  - Heading: "Shipped to production". A "All projects →" link goes to `/projects`.
- **StackSection:** groups in `SKILL_GROUPS` order. Each group is a glass panel with icon chips that pop in with a stagger. Hover lifts the chip and shows its name.
- **ContactCTA:**
  - huge `SplitText` heading "Let's ship something reliable."
  - email with a copy-to-clipboard button whose label shows "Copied" for 1.5 s
  - "Download DevOps CV"
  - LinkedIn and GitHub links
  - location line from `SITE.location`

- [ ] **Step 1: Extend `build-output.test.js` with the failing assertions**

```js
it("home sections are in static HTML", () => {
  const h = html("index.html");
  ["CompletumHealth", "Vizualytic Data Solutions", "Three-Tier GCP Platform", "Radar", "Shipped to production",
   "Let&#x27;s ship something reliable", "nitish.kumar.cs57@gmail.com", "Prometheus"].forEach(s => expect(h).toContain(s));
  expect(h).not.toMatch(/swiper/i);
});
```

(Check how React escapes the apostrophe in the built output and match that exact form.)

- [ ] **Step 2: Run it**

Run `npm run build && npm run test:build`. Expected: FAIL.

- [ ] **Step 3: Implement the four sections, wire up `app/page.jsx`, and delete the replaced files**

- [ ] **Step 4: Run all tests**

Run `npm run build && npm test && npm run test:build`. Expected: PASS.

- [ ] **Step 5: Check overflow at phone width**

At 390px, run `document.documentElement.scrollWidth <= window.innerWidth` in the console. Expected: `true`. Featured projects show as a vertical stack.

- [ ] **Step 6: Check desktop and reduced motion**

- At 1440px: the pin works, the next section starts after the pin ends with no overlap, and the timeline line draws in.
- With reduced motion: nothing pins, and all content is visible.

- [ ] **Step 7: Commit** with `git commit -m "Home sections: timeline, pinned featured projects, stack, contact"`

---

### Task 9: Projects page and case-study routes

**Files:**
- Create: `components/projects/ProjectFilter.jsx`, `components/projects/CaseStudy.jsx`, `app/projects/[slug]/page.jsx`
- Rewrite: `app-pages/ProjectsPage.jsx`
- Modify: `app/sitemap.js` (add case-study URLs), `tests/build-output.test.js`

**Interfaces:**
- Consumes: `ProjectCard` (Task 8), `PROJECTS` and `PROJECT_CATEGORIES` (Task 1), `Reveal` and `SplitText` (Task 3).
- Produces:
  - `/projects` has animated tabs from `PROJECT_CATEGORIES`. The active pill slides between tabs (Motion `layoutId`), and cards re-flow with `AnimatePresence` + `layout`.
  - Tab state is mirrored to `?tab=` via `history.replaceState`, so tabs can be linked. Read it on mount.
  - `app/projects/[slug]/page.jsx`:
    - exports `generateStaticParams()` returning only slugs whose project has a `caseStudy`, and `dynamicParams = false`
    - exports `generateMetadata` with the title and desc
    - renders `<CaseStudy project />`
    - check exact API shapes in `node_modules/next/dist/docs/01-app/02-guides/static-exports.md`
  - `<CaseStudy project />` sections:
    - hero: title, year, tags, links
    - Problem
    - Architecture: an ordered list rendered as a vertical flow diagram with arrows; it reveals step by step on scroll
    - What I did
    - Outcome
    - "← All projects" back link

- [ ] **Step 1: Extend `build-output.test.js` with the failing assertions**

```js
it("emits case studies only for GCP and Radar", () => {
  expect(existsSync("out/projects/three-tier-gcp-platform.html")).toBe(true);
  expect(existsSync("out/projects/radar.html")).toBe(true);
  expect(existsSync("out/projects/taskara.html")).toBe(false);
  expect(html("projects/three-tier-gcp-platform.html")).toMatch(/Workload Identity Federation/);
});
it("projects page lists every project in static HTML", () => {
  const h = html("projects.html");
  ["Calsphere", "Placement payout calculator", "Ts-cloud", "Healthcare", "K8s"].forEach(s => expect(h).toContain(s));
});
it("sitemap includes case studies", () => expect(readFileSync("out/sitemap.xml","utf8")).toContain("/projects/radar"));
```

- [ ] **Step 2: Run it**

Run `npm run build && npm run test:build`. Expected: FAIL.

- [ ] **Step 3: Implement the files above**

- [ ] **Step 4: Run the tests again**

Run `npm run build && npm run test:build`. Expected: PASS.

- [ ] **Step 5: Check the tabs in the browser**

Click every tab. Expected: no tab is empty, the counts look right, `/projects?tab=devops` loads filtered, and the layout animation has no jumps.

- [ ] **Step 6: Commit** with `git commit -m "Projects page with animated filters and case-study routes"`

---

### Task 10: Shell, nav, about, designs and loader restyle

**Files:**
- Modify: `components/NavBar.jsx`, `components/Footer.jsx`, `components/ThemeToggle.jsx`, `components/CursorFollower.jsx`, `components/Loader.jsx`, `components/SiteShell.jsx`, `components/RoutePages.jsx`, `app-pages/AboutPage.jsx`, `app-pages/DesignsPage.jsx`, `app/layout.js`
- Delete: `components/ResumeModal.jsx`, `lib/theme.js` and the `t` prop plumbing, once nothing imports them (verify with `grep -rn "useSite().t\|t={t}\|lib/theme" app app-pages components`)

**Changes:**
- **NavBar:**
  - Floating glass pill centred at the top, with route links. The active one has a sliding indicator (`layoutId`).
  - Also holds the ThemeToggle and a compact "CV" button.
  - Hides on scroll down and shows on scroll up.
  - Mobile: a menu button opens a full-screen overlay with staggered links.
- **Route transitions:** in `SiteShell`, replace the `.route-enter` CSS with a short Motion wipe: a panel slides over and away in ≤ 450 ms. Like today, it plays only after the first page, and under reduced motion it's a plain fade.
- **Footer:** big name wordmark, links, "Built with Next.js, Three.js & GSAP", year.
- **Cursor:** dot plus ring. The ring grows over `a, button, [data-cursor]`. Fine pointers only, as today.
- **Loader:**
  - Replace the signature with a terminal boot. It types `$ kubectl apply -f nitish.yaml`, then 3 lines `deployment.apps/portfolio created` … `✓ ready`, then wipes up.
  - Total ≤ 1.8 s. Skippable by click, key or scroll.
  - Keeps the `nk-loader-seen` sessionStorage key and the inline script in `layout.js`.
  - Remove the Great Vibes font from `layout.js`.
- **About:** two columns:
  - story (from the spec's positioning)
  - quick facts: 3 years, Dhanbad, open to remote / Bengaluru, B.Tech CS RGPV 2020–2024
  - Then the contact list. Every block uses `Reveal`. The phone stays as today.
- **Designs:** masonry with `Reveal` per tile and hover zoom. Data unchanged.
- **`layout.js`:**
  - `themeColor` stays `#09090b`.
  - JSON-LD `knowsAbout` comes from the new `SKILL_ICONS`.
  - Add `address: { "@type": "PostalAddress", addressLocality: "Dhanbad", addressCountry: "IN" }`.

- [ ] **Step 1: Extend `build-output.test.js` with the failing assertions**

```js
it("about uses the new facts and no signature font", () => {
  const h = html("about.html");
  expect(h).toContain("nitish.kumar.cs57@gmail.com");
  expect(h).toMatch(/RGPV/);
  expect(html("index.html")).not.toMatch(/Great_Vibes|great-vibes/i);
});
```

- [ ] **Step 2: Run it**

Run `npm run build && npm run test:build`. Expected: FAIL.

- [ ] **Step 3: Implement the changes and delete the dead files**

- [ ] **Step 4: Run all tests**

Run `npm run build && npm test && npm run test:build`. Expected: PASS.

- [ ] **Step 5: Route-churn check**

In the browser, go `/ → /projects → /projects/radar → /about → /` five times. Then in the console:
- `ScrollTrigger.getAll().length` should equal the count on a fresh load of `/`.
- `document.querySelectorAll("canvas").length` should be ≤ 1.

There should be no console errors or WebGL context-lost warnings.

- [ ] **Step 6: Check the loader**

Clear sessionStorage and reload: the loader plays once and is skippable. Reload again: no loader.

- [ ] **Step 7: Commit** with `git commit -m "Restyle shell, nav, loader, about and designs"`

---

### Task 11: Performance pass, docs and final verification

**Files:**
- Modify: `CLAUDE.md` (stack, structure, content and email sections rewritten for the new design), `README.md` (stack line), `netlify.toml` (cache header for `/hero/*` like `/icons/*`)

- [ ] **Step 1: Run Lighthouse**

Run `npm run build && npx serve out -l 4173`. In another shell:
- `npx lighthouse http://localhost:4173/ --preset=desktop --only-categories=performance,accessibility,seo --quiet --chrome-flags="--headless"`
- the same without `--preset=desktop`, for mobile

Expected: desktop performance ≥ 95, mobile performance ≥ 85, accessibility ≥ 95, SEO 100.

- [ ] **Step 2: If a target is missed, fix it and re-run**

Likely fixes, in order:
- defer the canvas further
- shrink the poster
- trim drei imports to named deep paths
- lower `dpr` on `low`

Re-run Step 1 after each change.

- [ ] **Step 3: Light-theme pass**

Every page in light mode should keep text contrast ≥ 4.5:1. Glass panels should read correctly on white, and the cluster uses a darker, light-mode-friendly palette.

- [ ] **Step 4: Full test suite**

Run `npm test && npm run test:build && npm run lint`. Expected: all PASS, with no lint errors.

- [ ] **Step 5: Update `CLAUDE.md` and `README.md`**

Remove the "NOT Tailwind" note and Locomotive/Swiper. Document `lib/cluster.js`, `lib/pipeline.js`, `lib/quality.js`, the test commands and the content source of truth.

- [ ] **Step 6: Commit** with `git commit -m "Performance pass and docs for the redesign"`

---

### Task 5b: Rebuild the hero scene as an isometric labelled cluster (spec amendment)

**Why:** the user rejected Task 5's visual. See the spec's "Amendment: hero scene redesign". Keep every Task 5 mechanism: lazy load, tiers, poster, context loss, off-screen pause, `stage` prop, `CameraRig` presets.

**Files:**
- Modify: `lib/cluster.js` (+ `tests/cluster.test.js`), `lib/heroScene.js`, `components/three/ClusterScene.jsx`, `components/three/CameraRig.jsx`, `components/three/HeroCanvas.jsx`, `scripts/make-poster.mjs`, `public/hero/cluster-poster.svg`
- Create: `components/three/KubectlPanel.jsx`, `lib/podEvents.js`, `tests/podEvents.test.js`

**Interfaces:**
- `createCluster({ nodes = 3, slotsPerNode = 6, seed = 7 })` returns:
  - `controlPlane: { id: "control-plane", position }`
  - `ingress: { id: "ingress", position }`
  - `nodes: { id: "node-01".., position, size: [w, d] }[]`
  - `pods: { id, nodeId, slot, name, status: "running" }[]`, where `name` looks like `api-7d9f-x2k` (deterministic from the seed)
  - `edges: [fromId, toId][]` covering ingress→control-plane and control-plane→each node
- `stepHealth` keeps the Task 4 ruling, but the lifecycle becomes `running → crashing → evicted → creating → running`:
  - `crashing` lasts `healAfter` (1800 ms)
  - `evicted` lasts 600 ms
  - `creating` lasts 900 ms
  - On `evicted → creating`, the pod gets a new `name` with the same deployment prefix and a new random suffix from `rand`.
  - At most one pod is out of `running` at a time.
- `podEvents(prevPods, nextPods, now) → { name, status: "Running"|"CrashLoopBackOff"|"Terminating"|"ContainerCreating", age: string }[]`. Pure; emits one event per status change.
- `<KubectlPanel events />`:
  - glass HTML panel, header `kubectl get pods -w`
  - columns NAME / STATUS / AGE
  - keeps the last 6 lines
  - status coloured green, red or cyan
  - `aria-live="off"`, since it's decorative
  - It's in the static HTML with 4 seeded "Running" lines, so the poster state still reads correctly.

**Steps:**
- [ ] Update `tests/cluster.test.js` for the new shape and the lifecycle checkpoints: at 6000 a pod is crashing; at 7800 evicted; at 8400 creating, with a new name; at 9300 running. Write `tests/podEvents.test.js`. Run `npm test`. Expected: FAIL.
- [ ] Implement `lib/cluster.js` and `lib/podEvents.js`. Run `npm test`. Expected: PASS.
- [ ] Rebuild `ClusterScene`:
  - isometric camera
  - node slabs: rounded boxes with a top grid of slots and a mono label (drei `Text`, or canvas-texture labels)
  - control-plane block
  - ingress marker
  - pods as instanced rounded cubes with an emissive LED face
  - eviction animation: lift, fade, then a new cube drops in
  - packets: instanced, travelling ingress→control-plane→node
- [ ] Regenerate the poster SVG in the same isometric framing. Mount `KubectlPanel` beside the canvas in `HeroCanvas`, fed by the scene through a callback, with seeded lines before the scene loads.
- [ ] Run `npm run build && npm test && npm run test:build`. Expected: PASS. The bundle check from Task 5 Step 5 still holds.
- [ ] Browser check, for the controller or the user: it reads at a glance as a Kubernetes cluster with labelled nodes and pods, and the terminal lines match the 3D events.
- [ ] Commit with `git commit -m "Rebuild hero as isometric labelled cluster with kubectl panel"`

---

### Task 5c: Tech logos, observability block and Slack alerts (spec amendment 2)

**Why:** user request. See the spec's "Amendment 2". This builds on Task 5b's layout and keeps every mechanism from Tasks 5 and 5b: lazy load, tiers, poster, context loss, off-screen pause, FirstFrame readiness, `stage`, the 250 ms health tick, KubectlPanel.

**Files:**
- Modify: `lib/cluster.js` (+ `tests/cluster.test.js`), `lib/heroScene.js`, `components/three/ClusterScene.jsx`, `components/three/HeroCanvas.jsx`, `scripts/make-poster.mjs`, `public/hero/cluster-poster.svg`
- Create: `lib/alerts.js`, `tests/alerts.test.js`, `components/three/SlackAlert.jsx`, `public/icons/skills/slack.svg` (simple-icons)

**Interfaces:**
- `createCluster` additionally returns:
  - `argocd: { id: "argocd", position }`
  - `monitoring: { id: "monitoring", position }`
  - `alertmanager: { id: "alertmanager", position }`
  - extra `edges`: `["argocd", "control-plane"]`, `["monitoring", "alertmanager"]`
  - `scrapes: [nodeId, "monitoring"][]`, one per node
- `alertFor(pods, prevAlert, now) → { state: "firing"|"resolved"|null, alertname: "KubePodCrashLooping", pod, node, restarts, since } | null`. Pure.
  - Fires when a pod enters `crashing`. `pod` is the crashing pod's name and `node` is its node id.
  - `restarts` is deterministic (from the seeded name), from 3 to 9.
  - Becomes `resolved` when that slot's replacement pod reaches `running`.
  - Returns `null` once `resolved` has lasted 2500 ms.
  - Only one alert exists at a time.
- `<SlackAlert alert />`:
  - HTML overlay, lg+ only, `aria-hidden="true"`, glass card
  - Slack logo and `#prod-alerts` header, sender "Alertmanager", plus a timestamp
  - FIRING shows a red left bar and `🔴 FIRING · KubePodCrashLooping`. RESOLVED shows a green left bar and `✅ RESOLVED`.
  - Body: `<pod> on <node> · restarts: <n>`
  - Slides in with a CSS transition, no Motion library. With reduced motion it appears instantly, but it only exists while the scene is live.
  - Positioned so it covers neither the node labels nor the kubectl panel.
- Logos in 3D are canvas textures drawn from the self-hosted SVGs, loaded via `Image`, and disposed on unmount. The monitoring block's graph is a small canvas texture redrawn on health ticks only. Scrape lines are dashed (`LineDashedMaterial`), with a faint cyan pulse moving node → monitoring.

**Steps:**
- [ ] Write `tests/alerts.test.js`:
  - no alert while all pods are running
  - firing at the crash checkpoint (6000), with the old pod name and its node
  - still firing at 7800 (evicted) and 8400 (creating)
  - resolved at 9300 (replacement Running)
  - `null` at 11800
  - restarts in 3..9 and deterministic

  Extend `tests/cluster.test.js` for the new blocks, edges and scrapes. Run `npm test`. Expected: FAIL.
- [ ] Implement `lib/alerts.js` and the `createCluster` additions. Run `npm test`. Expected: PASS.
- [ ] Add the argocd, monitoring and alertmanager blocks with logo faces to the scene, along with the Kubernetes logo on the control-plane, the scrape lines and the graph. Re-solve camera preset 0 from the new layout bounds so nothing is clipped at 1024–1920 widths (keep Task 5b's fix-round framing approach). Add `SlackAlert` to `HeroCanvas`, fed through the same health-tick callback as KubectlPanel.
- [ ] Regenerate the poster with the new blocks and logos. Inline the logo paths in the SVG, because external `<image>` refs don't load inside an `<img>` SVG. Keep it < 35 KB.
- [ ] Run `npm run build && npm test && npm run test:build`. Expected: PASS. Three.js still appears only in the lazy chunk.
- [ ] Browser check at 1024, 1440 and 1920: logos are crisp, nothing is clipped, and the Slack card goes FIRING → RESOLVED in sync with the kubectl panel and the pod in the scene.
- [ ] Commit with `git commit -m "Add tech logos, observability block and Slack alerts to hero cluster"`

---

## User requests (2026-12-03), binding on Tasks 8–10

1. **Glassy UI cards** (style reference: glassyui.com), applied to every ProjectCard, ExperienceTimeline card and StackSection panel:
   - frosted glass with `backdrop-blur`
   - 1px gradient border (white/10 → white/[.02])
   - inner top highlight
   - subtle noise
   - the SpotlightCard cursor glow
   - a light-theme variant that reads on white
2. **Equal-size cards:**
   - every card in a row has the same height (`h-full` with flex column, the body grows, links pinned with `mt-auto`)
   - descriptions clamped to 3 lines on grid cards
   - tag rows clamped to one line, with "+N" for overflow
   - Featured cards in the pinned horizontal section all have the same width and height.
3. **Skills section redesign (Task 8 StackSection):**
   - Replace the flat icon grid with six equal-size glass panels, one per `SKILL_GROUPS` group, in a 3×2 grid on desktop, 2 columns on tablet and 1 on mobile.
   - Each panel has a small mono header (`// cloud`) and logo chips: icon plus name, always visible, not hover-only.
   - Chips stagger in on scroll and lift on hover.
4. **Remove the resume popup (Task 10):**
   - delete `ResumeModal`
   - every Resume/CV control is a direct `<a href={RESUME.file} download>`, with no modal
