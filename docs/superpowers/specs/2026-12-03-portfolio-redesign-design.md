# Portfolio Redesign — "Live Infrastructure"

Date: 2026-12-03 · Status: awaiting approval

## Intent and the why

Nitish is job-hunting for **DevOps / SRE roles** (see `~/Desktop/nitish/job-search`). The portfolio is linked from
every application and outreach message. Its one job: a **DevOps hiring manager** lands on it and, within 5 seconds,
believes "this person thinks in clusters, pipelines and reliability" — then finds proof (projects, metrics) and
an easy next step (download the DevOps CV, email, LinkedIn).

The current site is a clean, minimal Next.js site with almost no visual identity and content that still reads as
"MERN Stack Developer". The redesign makes it memorable (Awwwards-level motion and 3D) **and** repositions it as
DevOps-first.

## Goals

1. **Hero with an interactive 3D Kubernetes cluster** (React Three Fiber): glowing nodes, pods orbiting them, packets
   flowing along edges, cursor-reactive tilt, an occasional pod that fails (red) and self-heals (green).
2. **Scroll-driven pipeline story** on the home page: as the visitor scrolls, a pipeline progresses
   `commit → CI → registry → ArgoCD → GKE`, and each stage reveals a section (experience, projects, skills, contact).
3. **Scroll-triggered reveals everywhere** (user request): cards rise/stagger in, headings split-reveal by word/line,
   at least one pinned section, parallax on media, number counters for metrics.
4. **Modern component vocabulary** from shadcn/ui, Motion Primitives, Skiper UI, Glassy UI (glass cards, magnetic
   buttons, spotlight/border-beam cards, text effects, animated tabs, dock-style nav).
5. **DevOps-first content**: headline metrics up front, projects re-ranked with DevOps work on top, case-study style
   project detail.
6. Keep what works: static export to Netlify, per-route HTML, SEO metadata, JSON-LD, `llms.txt`, WebMCP agent tools,
   dark/light theme, signature loader (restyled), resume picker.

## Non-goals

- No CMS, no backend, no blog.
- Not rebuilding the Designs page concept — it gets restyled with the new system and scroll reveals only.
- No new private/unverified claims (see Content rules).

## Anti-goals (failure even if it "works")

- **Slow site.** A DevOps candidate with a janky, 5 MB-JS portfolio undermines the message. Lighthouse performance on
  the built output (`npx serve out`) must stay ≥ 85 mobile / ≥ 95 desktop; LCP not delayed by the 3D scene.
- **Style over substance.** If the 3D/animations hide the metrics, CV button, or contact, it failed.
- **Generic** "shader blob" look that says nothing about DevOps.
- Motion sickness: everything must respect `prefers-reduced-motion`.
- Fabricated facts.

## Constraints

- Next.js **16.2.6**, App Router, `output: "export"` (static), React 19. Per `AGENTS.md`, read
  `node_modules/next/dist/docs/` before writing Next code — APIs differ from training data.
- **Add Tailwind CSS v4** (user decision) to enable shadcn/ui and the Tailwind-based component libraries. Migrate
  existing components from inline CSS-strings/`t` theme objects to Tailwind + CSS variables. Theme tokens move to
  CSS variables in `globals.css` (dark default, light via `.light`/`next-themes` class).
- Existing perf rules in `CLAUDE.md` still apply: keep GSAP/ScrollTrigger/Motion/Three out of the initial bundle
  (dynamic import), never fade large hero text from opacity 0, measure against the build output.
- 3D scene: `next/dynamic` with `ssr:false`, mounted after first paint/idle; static poster/CSS fallback underneath
  so the hero is complete without WebGL. On mobile / low-power / reduced motion: lighter scene (fewer nodes, no
  postprocessing) or static fallback; pause rendering when off-screen (`frameloop="demand"` or IntersectionObserver).
- Hosting stays Netlify (`netlify.toml` unchanged except if new asset paths need cache headers).

## Approaches considered

| | Approach | Trade-off |
|---|---|---|
| **A (chosen)** | **Live infrastructure**: 3D K8s cluster hero + scroll-driven deploy pipeline + case-study cards, dark editorial/terminal look with glass cards | Most memorable *and* on-message for DevOps. Most custom 3D work; needs mobile/reduced-motion fallback. |
| B | Abstract shader showcase (glass blob / particles name) + classic Awwwards scroll tricks | Stunning, quicker, but generic — says nothing about DevOps. |
| C | Terminal / ops-console theme, mostly 2D, small 3D globe | Lightest/safest, least wow. |

User picked **A**.

## Design

### Visual language
- Dark-first, near-black background (keep zinc-950 base), one signal accent green for "healthy/live" (already the
  site's convention), plus a secondary cool accent (cyan/blue) for packets/data flow. Red only for the failing pod.
- Type: Geist (display, tight tracking, very large) + Geist Mono for labels, terminal lines, metric units.
- Glass cards (backdrop blur, 1px hairline borders, subtle noise), spotlight hover and border-beam on featured cards.
- Small terminal-style captions (`$ kubectl get pods`, `// stage 03 — registry`) as section labels.

### Home page (`/`) — section order
1. **Hero** — left: name, role "DevOps Engineer", one-line pitch, 3 headline metrics (counters), CTAs
   *Download DevOps CV* (primary, magnetic) and *View work*. Right/background: the 3D cluster. Availability badge.
   Text is visible at first paint (LCP), animated with transforms only.
2. **Pipeline rail** — a pinned/sticky progress rail (desktop: vertical on the side; mobile: thin top bar) showing
   the 5 stages; the active stage lights up as sections pass. In the 3D layer the camera eases between stage
   viewpoints as you scroll (ScrollTrigger scrubbed) — or, if the scene has scrolled out, the rail alone carries it.
3. **Impact metrics band** — big animated numbers (50–60% cloud cost cut, 60% less deploy effort, days → <1 hr env
   setup, zero-downtime rollouts for 3+ services) — see Content rules for attribution.
4. **Experience** — vertical timeline; each role card slides in on scroll, with the "Present" dot pulsing green.
   Replaces the Swiper carousel.
5. **Featured projects** — pinned horizontal-scroll section (desktop) / stacked cards (mobile). Each card: title,
   one-line outcome, stack chips, mini architecture glyph. Click → project detail (case-study panel or route).
6. **Skills / stack** — grouped (Cloud, Kubernetes, CI/CD & GitOps, IaC, Observability, Dev) as an animated
   orbit or grid with icon hover; replaces the flat 22-icon grid.
7. **Contact CTA** — big "Let's ship something reliable" heading, email copy button, CV picker, LinkedIn/GitHub.

Marquee band may stay as a thin divider (restyled) — builder's call.

### Other routes
- `/projects` — filterable grid (All / DevOps / Full-stack / Open source / Freelance) with animated tabs and
  layout transitions; each project expandable into a case study (problem → architecture → what I did → outcome).
- `/about` — restyled: story, quick facts, education, contact; scroll reveals.
- `/designs` — restyled masonry with reveal-on-scroll and hover zoom; content unchanged.

### Global motion
- Lenis smooth scroll (drop Locomotive; Lenis + GSAP ScrollTrigger directly is simpler), desktop only.
- Page transitions between routes (short wipe/fade via Motion).
- Custom cursor kept but restyled (grows on interactive elements); fine pointers only.
- Loader: keep the once-per-session rule and <2s budget; restyle to fit (e.g. signature → `kubectl apply` boot line).
  Builder may replace the signature with a terminal boot if it looks better; must stay skippable.
- `prefers-reduced-motion`: no scroll-scrubbed camera, no parallax, reveals become simple fades, 3D shows a static frame.

### Tooling
- Tailwind CSS v4, shadcn/ui (init with CSS variables), `motion` (already installed), GSAP + ScrollTrigger
  (already installed), Lenis (installed), `three` + `@react-three/fiber` + `@react-three/drei`
  (+ optional `@react-three/postprocessing` for bloom on desktop only).
- Components pulled from Motion Primitives / Skiper UI / Glassy UI are copied into `components/ui/` (they're
  copy-paste libraries) and adapted; credit in a comment.
- Remove Swiper and locomotive-scroll if no longer used.

## Content rules and changes

Source of truth for facts: `~/Desktop/nitish/job-search/profile/experience-bank.md` (DevOps section + confirmed
skills). Don't add anything not in it or not already on the site.

- **Title/positioning:** "DevOps Engineer" first everywhere (metadata, JSON-LD `jobTitle`, hero, `llms.txt`).
  Full-stack/MERN becomes a secondary strength, not the headline.
- **Freelance entries (Completum, Ts-cloud):** stay as they are today — listed as freelance work, unchanged in
  framing (user decision).
- **Calsphere:** currently described as "calendar & scheduling app with real-time collaboration" — this is wrong.
  It is a **consultant / employee cost calculator**. Rewrite the description and tags accordingly.
- **Project ranking (featured):** 1. Three-Tier GCP Platform (Cinemates, GKE/ArgoCD/Terraform/WIF/observability —
  link `github.com/nitish7209/gcp-tf-infra`), 2. Radar open-source contribution (merged PR), 3. Taskara, 4. others.
  Candidates to add from GitHub: Go healthcare microservices (`devops-automation`), K8s dashboard backend
  (`k8s-dashboard`), memcached observability demo.
- Note: `authkit-api` is marked "not confirmed" in the experience bank; it's already live on npm and on the site, so
  it stays, but is not a featured DevOps item.

## Decisions confirmed by Nitish (2026-12-03)

- **Experience timeline:**
  1. DevOps Engineer — Vizualytic Data Solutions, Bengaluru (Jan 2024 – Present). Use the four Vizualytic bullets
     and metrics from the experience bank.
  2. Freelance DevOps Engineer — CompletumHealth (Jul 2023 – Jan 2024): cost cut, security hardening, HA
     ClickHouse, Dagster on K8s, AKS administration. Labelled **freelance**, not an employer role.
  3. Ts-cloud stays a freelance project (not a Tenex job). The existing "Freelance MERN Stack Developer" entry
     stays as is.
- **Metric attribution:** the 50–60% cloud cost cut is credited to the freelance CompletumHealth work, and it **may
  appear in the hero**. The other hero metrics are Vizualytic's: 60% less deploy effort, days → <1 hr env setup, and
  zero-downtime rollouts for 3+ services.
- **CV:** DevOps CV only. The resume picker becomes a single "Download DevOps CV" button. Remove the Backend CV from
  the site, `RESUMES`, the WebMCP tool and `llms.txt`. The Backend PDF files in `public/` are deleted.
- **Email:** `nitish.kumar.cs57@gmail.com` everywhere (`lib/site.js`, JSON-LD, footer, about, `llms.txt`,
  `CLAUDE.md`).
- **Calsphere:** a placement payout calculator for consulting firms. A consultancy places a candidate at a client
  company. Calsphere works out the split of the billing: what the consultant takes home, their incentives, and the
  consultancy's cut. Card copy: "Placement payout calculator for consulting firms. Splits each client billing into
  the consultant's pay, incentives and the consultancy's margin." Tags: keep the current ones (React, MongoDB, Express, REST API). Drop all
  calendar wording.

## Builder's calls (made by the designer, open to correction)

- **Case studies:** full write-ups only for the Three-Tier GCP Platform (from the `gcp-tf-infra` README plus the
  experience bank) and the Radar PR. Every other project is a plain card with a link.
- **New projects:** add the Go healthcare microservices (`devops-automation`) and the K8s dashboard backend
  (`k8s-dashboard`) as plain cards, described only from their READMEs. Skip the memcached demo, which has no README.
- **Filter tabs:**
  - DevOps: GCP Platform, Healthcare microservices, K8s dashboard
  - Open source: Radar
  - Full-stack: Taskara, authkit-api, Vaculator, Aditi-one
  - Freelance: Ts-cloud, Calsphere
- **Featured on home:** GCP Platform, Radar, Healthcare microservices, Taskara.
- **Project detail:** routes `/projects/[slug]` with `generateStaticParams`, only for the projects with case
  studies. Each gets its own static HTML page, which helps SEO and `llms.txt`.

## Left to the builder

- Exact 3D geometry, shaders, colors, camera paths, node counts, as long as it reads as a cluster and meets perf.
- Which specific library components to use for each element.
- Whether project detail is a modal/panel or a route (`/projects/[slug]` with `generateStaticParams`).
- Component file structure under `components/`, and how much existing code to reuse vs rewrite.
- Updating `CLAUDE.md` to reflect the new stack once done.


## Amendment (2026-12-03): hero scene redesign

Nitish rejected the first 3D scene (floating emissive icosahedrons with orbiting dots) as not reading as a cluster or
pods at all. Approved replacement:

- **Isometric, architectural cluster diagram** brought to life (orthographic or low-FOV camera, clean geometry, no
  floating gems):
  - a labelled `control-plane` block at the centre-back
  - an `ingress` entry point
  - 3 worker nodes as flat server slabs labelled `node-01`..`node-03`
  - pods as small container cubes sitting in grid slots on each node, each with a status LED
- **Real self-healing story:** a pod turns red (CrashLoopBackOff), gets evicted (lifts and fades out), and a fresh cube
  drops into the slot (ContainerCreating → Running).
- **Live `kubectl get pods -w` panel** (HTML overlay, Geist Mono, glass) next to the scene, printing the same events in
  sync with the 3D.
- Packets travel ingress → control-plane → pods along the connections.
- Unchanged: the scroll-driven camera stages, quality tiers, lazy loading, poster fallback, reduced-motion behaviour,
  palette (green = running, red = crashing, cyan = traffic).

## Amendment 2 (2026-12-03): tech logos and observability with Slack alerts

Approved by Nitish:

- **Tech logos on the cluster:**
  - Kubernetes wheel on `control-plane`
  - Argo CD logo on a new `argocd` block that syncs into the control-plane (GitOps pulses along that edge)
  - Prometheus and Grafana logos on a new `monitoring` block
  - Slack logo on the alert notification
  - Logos are self-hosted SVGs (already in `public/icons/skills/`, plus `slack.svg` from simple-icons). Never fetched from a CDN at runtime.
- **Observability loop:**
  - Dashed "scrape" lines from each node to the `monitoring` block, which shows a live mini graph.
  - When a pod crashes, the graph spikes red and an alert flows monitoring → alertmanager.
  - A Slack-style notification for `#prod-alerts` slides in, sent by "Alertmanager", showing **FIRING** `KubePodCrashLooping` with the pod, the node and the restart count.
  - Once the replacement pod is Running, the notification flips to **RESOLVED**, then hides after ~2.5 s.
  - The notification stays in sync with the 3D scene and the kubectl panel.
