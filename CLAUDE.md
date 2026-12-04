@AGENTS.md

# Nitish Kumar - Portfolio

## Overview
DevOps-first portfolio for Nitish Kumar, DevOps Engineer, aimed at DevOps
hiring managers. The hero is a live isometric Kubernetes cluster (React Three
Fiber) with a `kubectl get pods -w` panel and a Slack-style Alertmanager card;
the home page reads as a deploy pipeline (commit → CI → registry → ArgoCD →
GKE) told by a scroll-driven rail.

Next.js 16 static export (`output: "export"`, published from `out/` on
Netlify). Every route is its own static HTML file, readable by crawlers and AI
agents.

## Tech stack
- **Framework:** Next.js 16.2.6 (App Router, static export), React 19.2.4
- **Styling:** Tailwind CSS v4 (`@tailwindcss/postcss`) with design tokens in
  `app/globals.css`; small hand-written primitives in `components/ui`
  (plain class joins, no cva / cn)
- **3D:** three, @react-three/fiber, @react-three/postprocessing (bloom), lazy
  loaded only on capable desktops
- **Motion:** GSAP + ScrollTrigger (reveals, pipeline rail), Motion
  (`motion/react` via `LazyMotion`: projects filter), CSS keyframes (loader)
- **Smooth scroll:** Lenis driven by GSAP's ticker, desktop only
- **Theme:** next-themes, `attribute="class"` (`html.dark` / `html.light`),
  default dark
- **Fonts:** Geist and Geist Mono (`next/font`)
- **Icons:** lucide-react (UI), react-icons (social), self-hosted skill/tool
  logos in `public/icons/skills`
- **Tests:** Vitest

## Commands
```bash
npm run dev          # dev server (never measure performance here)
npm run build        # static export to out/
npm test             # unit tests (everything except the build-output test)
npm run test:build   # checks out/ after a build (initial chunks, static HTML)
npm run lint         # eslint; must end with no errors
npm run make-poster  # regenerate public/hero/cluster-poster{,-light}.svg
```
Lighthouse: `npm run build && npx serve out -l 4173`, then
`npx lighthouse http://localhost:4173/ [--preset=desktop]`.

## Project structure
```
/app
  layout.js              Root layout: fonts, metadata, JSON-LD, ThemeProvider, SiteShell,
                         inline script for the loader-seen flag
  page.jsx               Home (hero, metrics, experience, featured projects, stack, contact)
  about|designs/page.jsx Routes with per-page metadata
  projects/page.jsx      Projects grid with animated filters
  projects/[slug]/       Case studies (generateStaticParams from lib/data.js)
  robots.js, sitemap.js  Generated at build (force-static)
  llms.txt/route.js      Markdown summary for LLMs, generated from lib/data.js
  globals.css            Tokens (light in :root, dark in .dark), glass card, utilities

/app-pages               Page bodies: AboutPage, ProjectsPage, DesignsPage

/components
  SiteShell.jsx          Persistent shell + useSite() ({ navigate, introDone }); RouteWipe
                         after the first client navigation
  Loader.jsx             Terminal-boot loader (decorative overlay; page visible underneath)
  SmoothScroll.jsx       Lenis + ScrollTrigger, desktop only, dynamic import
  NavBar, Footer, ThemeToggle, CursorFollower, RouteWipe, RoutePages,
  AgentTools (WebMCP tools for AI agents), theme-provider
  three/                 The 3D hero
    HeroCanvas.jsx       Only 3D export pages use. Renders the SVG poster (dark/light
                         variant picked by CSS), probes WebGL when idle, picks a tier
                         (lib/quality.js) and lazy-loads the scene over the poster.
    ClusterScene.jsx     The R3F scene (never statically imported): blocks, pods,
                         packets, labels, monitoring graph, bloom on "high" + dark
    CameraRig.jsx        Camera presets per pipeline stage
    KubectlPanel.jsx     `kubectl get pods -w` panel (seeded lines in static HTML)
    SlackAlert.jsx       FIRING/RESOLVED Alertmanager card (live scene only)
  home/                  Hero, PipelineRail (owns the stage ScrollTriggers), MetricsBand,
                         ExperienceTimeline, FeaturedProjects, StackSection, ContactCTA,
                         SectionHeading, CvLink / MagneticCvLink
  projects/              ProjectCard, ProjectFilter, CaseStudy
  ui/                    glass-card, border-beam, magnetic
  motion/                Reveal ([data-reveal] ScrollTrigger reveals), SplitText, Counter,
                         useReducedMotion

/lib
  data.js                ALL content: experience, projects (+ case studies), skills, designs
  site.js                SITE_URL, identity, contact, ROUTES, pageMetadata (per-route
                         openGraph + twitter), RESUME
  cluster.js             Seeded simulated cluster (nodes, pods in slots, control plane,
                         ingress, argocd, monitoring) and stepHealth (crash/replace cycle)
  heroScene.js           Single source of truth for the hero: geometry, camera presets,
                         PALETTE (dark/light), LOGOS, lighting, label specs, trace paths.
                         Shared by the scene and scripts/make-poster.mjs
  quality.js             pickQuality → "high" | "low" | "static"; isSoftwareRenderer
  podEvents.js           Pod snapshots → kubectl -w lines (seeded + live)
  alerts.js              Alert derived from pods (firing / resolved / null) for SlackAlert
  pipeline.js            Pipeline stages, one per home section (rail + camera)
  gsap.js                Lazy loaders for GSAP / ScrollTrigger
  motionFeatures*.js     Lazy Motion feature bundles (Max adds layout, /projects only)
  navigation.js, tags.js, format.js

/scripts/make-poster.mjs Renders both hero posters from lib/heroScene.js (cwd-safe)
/public/hero             cluster-poster.svg (dark), cluster-poster-light.svg
/public/icons/skills     Self-hosted skill and tool logos
/tests                   Vitest: lib modules, content, llms.txt, build output
```

## Content (source of truth: lib/data.js, lib/site.js)
Edit content there only; pages, metadata, JSON-LD, sitemap and llms.txt read
from them.
- **Experience:** DevOps Engineer @ Vizualytic Data Solutions (current);
  Freelance DevOps Engineer @ CompletumHealth; Freelance MERN Stack Developer
- **Contact:** nitish.kumar.cs57@gmail.com,
  LinkedIn https://www.linkedin.com/in/nitishkweb/, GitHub https://github.com/nitish7209

## Design system
- Tokens in `app/globals.css`: light values in `:root`, dark in `.dark`.
- Accents carry meaning: green (`accent-live`) = live/healthy, cyan (`flow`) =
  data flow, red (`danger`) = failure. Light: #16a34a / #0284c7 / #e11d48;
  dark: #4cc38a / #38bdf8 / #f43f5e.
- Text in an accent colour uses the `*-ink` tokens (`text-live-ink`,
  `text-flow-ink`, `text-danger-ink`): darker in light mode so small text
  stays ≥ 4.5:1 on white. Fills, dots and borders use the base tokens.
- `light:` Tailwind variant exists for theme-specific assets (e.g. the poster),
  so they are chosen in CSS without a hydration mismatch.
- Glass panels: `.glass-card` (`components/ui/glass-card.jsx`), `--gc-*` tokens
  per theme.

## Performance rules
- Measure with Lighthouse against the build (`npx serve out`), never `next dev`.
- The scripts `out/index.html` loads up front must not contain `WebGLRenderer`
  (three), `GreenSock` (GSAP), Lenis (`new Lenis` / `lenisVersion`) or `twMerge`;
  `tests/build-output.test.js` ("initial bundle") reads each chunk and fails if
  one does. Only `HeroCanvas` touches 3D, through `next/dynamic` with `ssr: false`.
- Hero tiers (`lib/quality.js`): no WebGL, software WebGL, reduced motion or
  save-data → "static" (poster only, three never loads); coarse pointer or
  ≤ 4 cores → "low" (no bloom, fewer pods, dpr ≤ 1.5); else "high".
- Reduced motion shows the poster only.
- Never fade hero text from opacity 0 (it delays LCP); move it with transforms.
- `[data-reveal]` content stays visible in the static HTML; it is hidden only
  once GSAP has loaded.
- Keep GSAP, ScrollTrigger, Motion and Lenis out of the initial bundle
  (lib/gsap.js, LazyMotion, dynamic imports). Lenis runs on desktop only.
- No `cn()` / tailwind-merge / clsx (not installed): use a plain class join.
- The loader is decorative: the page (including the hero h1) is visible
  underneath it on first load.
- `NEXT_PUBLIC_SITE_URL` (or Netlify's `URL`) sets canonical/sitemap/JSON-LD URLs.

## Notes for AI assistants
- Read `node_modules/next/dist/docs/` before touching Next config or routes.
- After changing hero geometry, palette or logos in lib/heroScene.js, run
  `npm run make-poster` so the posters match the live scene.
- The loader-seen key `nk-loader-seen` is shared by Loader.jsx and the inline
  script in layout.js; keep the loader ≤ 1.8 s.
