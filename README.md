# Nitish Kumar - DevOps portfolio

Portfolio of Nitish Kumar, DevOps Engineer, written for DevOps hiring managers.
The hero is a live isometric Kubernetes cluster with a `kubectl get pods -w`
panel and an Alertmanager-style alert card. The home page reads as a deploy
pipeline (commit → CI → registry → ArgoCD → GKE). Projects, case studies and
the about page are plain static HTML, so crawlers and AI agents can read them
(there is also a generated `/llms.txt`).

**Stack:** Next.js 16 (App Router, static export) · React 19 · Tailwind CSS v4 ·
three.js / React Three Fiber (lazy loaded) · GSAP + ScrollTrigger · Lenis ·
Motion · next-themes · Vitest · Netlify

## Commands

```bash
npm install
npm run dev          # dev server on http://localhost:3000
npm run build        # static export to out/
npm test             # unit tests (lib modules, content, llms.txt)
npm run test:build   # checks out/ after a build: static HTML, metadata, initial bundle
npm run lint         # eslint
npm run make-poster  # regenerate the hero posters in public/hero from lib/heroScene.js
```

Content lives in `lib/data.js` and `lib/site.js`; pages, metadata, JSON-LD,
the sitemap and `llms.txt` all read from there. See `CLAUDE.md` for the
project structure, design tokens and performance rules.

## Deploy

Netlify builds with `npm run build` and publishes `out/` (see `netlify.toml`).
Canonical, sitemap and JSON-LD URLs come from Netlify's `URL` build variable;
set `NEXT_PUBLIC_SITE_URL` to override it, for example for a custom domain.
Without either, they fall back to `http://localhost:3000`.
