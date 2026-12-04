"use client";
// Deploy-pipeline rail: commit → CI → registry → ArgoCD → GKE, one stage per
// home section. One provider owns the ScrollTriggers; the rail and the hero
// camera both read `active` from context.
import { createContext, useContext, useEffect, useState } from "react";
import { loadScrollTrigger } from "../../lib/gsap";
import { STAGES } from "../../lib/pipeline";
import { getLenis } from "../SmoothScroll";
import { NAV_HOLD_EVENT } from "../NavBar";
import { useReducedMotion } from "../motion/useReducedMotion";

const PipelineContext = createContext(null);

// Owns the triggers. Returns { active, shown } (shown: hero top half passed).
function usePipelineState(enabled = true) {
  const [state, setState] = useState({ active: 0, shown: false });

  useEffect(() => {
    let cancelled = false;
    let triggers = [];
    let heroTrigger = null;
    let endTrigger = null;
    let ST = null;
    if (!enabled) return undefined;

    const compute = () => {
      let active = 0;
      triggers.forEach((t, i) => { if (t.progress > 0 || t.isActive) active = i; });
      // Contact may never reach 50% of a tall viewport: bottom of page = last stage.
      if (endTrigger && endTrigger.progress > 1 - 8 / Math.max(1, ST.maxScroll(window))) active = STAGES.length - 1;
      const shown = !!heroTrigger && (heroTrigger.progress > 0 || heroTrigger.isActive);
      setState(prev => (prev.active === active && prev.shown === shown ? prev : { active, shown }));
    };

    loadScrollTrigger().then(({ ScrollTrigger }) => {
      if (cancelled) return;
      ST = ScrollTrigger;
      // Wait a frame so FeaturedProjects' pin spacer exists; low refresh
      // priority makes these measure after any pin has been inserted.
      requestAnimationFrame(() => {
        if (cancelled) return;
        triggers = STAGES.map(s => {
          const el = document.getElementById(s.section);
          if (!el) return { progress: 0, isActive: false, kill() {} };
          return ScrollTrigger.create({
            trigger: el,
            start: "top 50%",
            end: "max",
            refreshPriority: -1,
            onToggle: compute,
            onRefresh: compute,
          });
        });
        const hero = document.getElementById("hero");
        if (hero) {
          heroTrigger = ScrollTrigger.create({
            trigger: hero,
            start: "center top",
            end: "max",
            refreshPriority: -1,
            onToggle: compute,
            onRefresh: compute,
          });
        }
        endTrigger = ScrollTrigger.create({
          start: 0,
          end: "max",
          refreshPriority: -1,
          onUpdate: compute,
          onRefresh: compute,
        });
        ScrollTrigger.refresh();
        compute();
      });
    });

    return () => {
      cancelled = true;
      triggers.forEach(t => t.kill());
      heroTrigger?.kill();
      endTrigger?.kill();
    };
  }, [enabled]);

  return state;
}

export function useActiveStage() {
  const ctx = useContext(PipelineContext);
  const own = usePipelineState(!ctx); // own triggers only when there is no provider
  return (ctx ?? own).active;
}

export function PipelineProvider({ children }) {
  const state = usePipelineState();
  return (
    <PipelineContext.Provider value={state}>
      {children}
      <PipelineRail active={state.active} shown={state.shown} />
    </PipelineContext.Provider>
  );
}

// Current stage 0..4 (0 when there is no provider).
export function usePipelineStage() {
  return useContext(PipelineContext)?.active ?? 0;
}

const pad = n => String(n).padStart(2, "0");

export default function PipelineRail({ active = 0, shown = false }) {
  const reduced = useReducedMotion();
  const stage = STAGES[active];

  const go = i => {
    const el = document.getElementById(STAGES[i].section);
    if (!el) return;
    // Keep the nav from hiding while this scroll runs (no flicker).
    window.dispatchEvent(new CustomEvent(NAV_HOLD_EVENT, { detail: 1600 }));
    const lenis = getLenis();
    if (lenis && !reduced) lenis.scrollTo(el, { offset: -60 });
    else window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - 60, behavior: reduced ? "auto" : "smooth" });
  };

  const fade = `transition-[opacity,visibility] duration-300 motion-reduce:transition-none ${shown ? "visible opacity-100" : "invisible pointer-events-none opacity-0"}`;

  return (
    <>
      {/* < xl: 2px progress bar under the nav (top-3 + h-12 = 60px);
          .nav-follow moves it to the top when the nav hides. */}
      <div
        aria-hidden="true"
        className={`nav-follow fixed inset-x-0 top-[60px] z-40 h-0.5 xl:hidden ${fade}`}
      >
        <div
          className="h-full bg-flow transition-[width] duration-300 motion-reduce:transition-none"
          style={{ width: `${((active + 1) / STAGES.length) * 100}%` }}
        />
      </div>

      {/* xl+: rail in the left gutter */}
      <nav
        aria-label="Page sections"
        className={`group/rail fixed left-4 top-1/2 z-40 hidden -translate-y-1/2 xl:block 2xl:left-6 ${fade}`}
      >
        <ol className="relative flex flex-col gap-8">
          {/* line + fill, between first and last dot centres */}
          <span aria-hidden="true" className="absolute left-[6.5px] top-[7px] bottom-[7px] w-px bg-border" />
          <span
            aria-hidden="true"
            className="absolute left-[6.5px] top-[7px] w-px bg-flow transition-[height] duration-300 motion-reduce:transition-none"
            style={{ height: `calc((100% - 14px) * ${active / (STAGES.length - 1)})` }}
          />
          {STAGES.map((s, i) => (
            <li key={s.id} className="relative">
              <button
                type="button"
                onClick={() => go(i)}
                aria-label={`Go to stage ${i + 1}: ${s.label} — ${s.section}`}
                aria-current={i === active ? "step" : undefined}
                title={s.label}
                className="group flex items-center gap-2 font-mono text-[10px] leading-none"
              >
                <span
                  className={`relative size-[14px] shrink-0 rounded-full border-2 transition-colors motion-reduce:transition-none ${
                    i === active
                      ? "border-flow bg-flow ring-4 ring-flow/25"
                      : i < active
                        ? "border-flow bg-background"
                        : "border-border bg-background group-hover:border-foreground"
                  }`}
                />
                <span
                  className={`rounded-full bg-background/80 px-2 py-1 backdrop-blur-sm 2xl:inline 2xl:bg-transparent 2xl:p-0 2xl:backdrop-blur-none ${
                    i === active
                      ? "inline text-foreground"
                      : "hidden text-muted-foreground group-hover/rail:inline group-focus-within/rail:inline group-hover:text-foreground"
                  }`}
                >
                  {s.label}
                </span>
              </button>
            </li>
          ))}
        </ol>
        <p aria-hidden="true" className="mt-6 hidden whitespace-nowrap font-mono text-[10px] leading-snug text-muted-foreground 2xl:block">
          {"// stage "}{pad(active + 1)}{" — "}{stage.label}
        </p>
      </nav>
    </>
  );
}
