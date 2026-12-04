"use client";
// app-pages/ProjectsPage.jsx — /projects: category tabs over an equal-height
// grid of ProjectCards. The server render is always the "All" tab, so the
// static HTML lists every project; ?tab= is read after mount and mirrored
// back with history.replaceState so filtered views can be linked.
import { useEffect, useState } from "react";
import { AnimatePresence, LazyMotion } from "motion/react";
import * as m from "motion/react-m";
import { PROJECTS, PROJECT_CATEGORIES } from "../lib/data";
import ProjectCard from "../components/projects/ProjectCard";
import ProjectFilter from "../components/projects/ProjectFilter";
import SplitText from "../components/motion/SplitText";
import { useReducedMotion } from "../components/motion/useReducedMotion";

// domMax (not domAnimation): the tab pill and grid use layout animations.
const loadMotionFeatures = () => import("../lib/motionFeaturesMax").then(mod => mod.default);

const ALL = "all";
const GRID_ID = "project-grid";

const count = id => (id === ALL ? PROJECTS.length : PROJECTS.filter(p => p.category === id).length);
const TABS = [
  ...(PROJECT_CATEGORIES.some(c => c.id === ALL) ? [] : [{ id: ALL, label: "All" }]),
  ...PROJECT_CATEGORIES,
]
  .map(c => ({ ...c, count: count(c.id) }))
  .filter(c => c.count > 0);
const isTab = id => TABS.some(t => t.id === id);

const EASE = [0.22, 1, 0.36, 1];

export function ProjectsPage() {
  const [tab, setTab] = useState(ALL);
  const reduced = useReducedMotion();

  // Read ?tab= once on mount; unknown values fall back to All.
  useEffect(() => {
    // Wrapped in a function on purpose: an inline setState here trips
    // react-hooks/set-state-in-effect (same pattern as useReducedMotion).
    const readTab = () => {
      const fromUrl = new URLSearchParams(window.location.search).get("tab");
      if (fromUrl && isTab(fromUrl)) setTab(fromUrl);
    };
    readTab();
  }, []);

  const select = id => {
    const next = isTab(id) ? id : ALL;
    setTab(next);
    const url = new URL(window.location.href);
    if (next === ALL) url.searchParams.delete("tab");
    else url.searchParams.set("tab", next);
    window.history.replaceState(window.history.state, "", url);
  };

  const shown = tab === ALL ? PROJECTS : PROJECTS.filter(p => p.category === tab);
  const instant = { duration: 0 };

  return (
    <div className="mx-auto max-w-6xl px-4 pb-24 pt-16 sm:px-6 sm:pt-20">
      <header className="max-w-3xl">
        <p className="mb-4 font-mono text-xs text-flow-ink">{"// projects"}</p>
        <SplitText
          as="h1"
          by="line"
          className="text-[clamp(2.5rem,7vw,5rem)] font-medium leading-[0.95] tracking-[-0.045em]"
        >
          {"Projects &\ncase studies."}
        </SplitText>
        <p className="mt-6 max-w-xl text-base leading-relaxed text-muted-foreground">
          Platforms, pipelines and the apps that run on them. Filter by category, or open a case study for the architecture.
        </p>
      </header>

      <LazyMotion features={loadMotionFeatures} strict>
        <div className="mt-12">
          <ProjectFilter tabs={TABS} active={tab} onChange={select} controls={GRID_ID} reduced={reduced} />
        </div>

        {/* the tabpanel role sits on a wrapper: on the ul it would strip the
            list semantics from the cards */}
        <div id={GRID_ID} role="tabpanel" aria-labelledby={`project-tab-${tab}`}>
        <ul
          className="relative mt-8 grid auto-rows-fr grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3"
        >
          {/* initial={false}: cards in the static HTML render visible; only
              tab changes animate. Reduced motion: swap instantly. The ul is
              `relative` so popLayout's exiting (absolute) cards stay put. */}
          <AnimatePresence mode="popLayout" initial={false}>
            {shown.map(p => (
              <m.li
                key={p.slug}
                layout={!reduced}
                className="min-w-0"
                initial={{ opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1, transition: reduced ? instant : { duration: 0.35, ease: EASE } }}
                exit={{ opacity: 0, scale: 0.96, transition: reduced ? instant : { duration: 0.2 } }}
                transition={reduced ? instant : { layout: { duration: 0.4, ease: EASE } }}
              >
                <ProjectCard project={p} headingLevel={2} />
              </m.li>
            ))}
          </AnimatePresence>
        </ul>
        </div>
      </LazyMotion>
    </div>
  );
}
