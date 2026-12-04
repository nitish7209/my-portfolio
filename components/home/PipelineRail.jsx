"use client";
// Deploy-pipeline rail: commit → CI → registry → ArgoCD → GKE, one stage per
// home section. One provider owns the ScrollTriggers; the rail and the hero
// camera both read `active` from context.
import { createContext, useContext, useEffect, useState } from "react";
import { loadScrollTrigger } from "../../lib/gsap";
import { STAGES } from "../../lib/pipeline";
import { getLenis } from "../SmoothScroll";
import { useReducedMotion } from "../motion/useReducedMotion";

const PipelineContext = createContext({ active: 0, shown: false });

// Owns the triggers. Returns { active, shown } (shown: hero top half passed).
function usePipelineState() {
  const [state, setState] = useState({ active: 0, shown: false });

  useEffect(() => {
    let cancelled = false;
    let triggers = [];
    let heroTrigger = null;

    const compute = () => {
      let active = 0;
      triggers.forEach((t, i) => { if (t.progress > 0 || t.isActive) active = i; });
      const shown = !!heroTrigger && (heroTrigger.progress > 0 || heroTrigger.isActive);
      setState(prev => (prev.active === active && prev.shown === shown ? prev : { active, shown }));
    };

    loadScrollTrigger().then(({ ScrollTrigger }) => {
      if (cancelled) return;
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
        ScrollTrigger.refresh();
        compute();
      });
    });

    return () => {
      cancelled = true;
      triggers.forEach(t => t.kill());
      heroTrigger?.kill();
    };
  }, []);

  return state;
}

export function useActiveStage() {
  return usePipelineState().active;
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
  return useContext(PipelineContext).active;
}

const pad = n => String(n).padStart(2, "0");

export default function PipelineRail({ active = 0, shown = false }) {
  const reduced = useReducedMotion();
  const stage = STAGES[active];

  const go = i => {
    const el = document.getElementById(STAGES[i].section);
    if (!el) return;
    const lenis = getLenis();
    if (lenis && !reduced) lenis.scrollTo(el, { offset: -60 });
    else el.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });
  };

  const fade = `transition-opacity duration-300 motion-reduce:transition-none ${shown ? "opacity-100" : "pointer-events-none opacity-0"}`;

  return (
    <>
      {/* < xl: 2px progress bar under the nav */}
      <div
        aria-hidden="true"
        className={`fixed inset-x-0 top-[60px] z-40 h-0.5 xl:hidden ${fade}`}
      >
        <div
          className="h-full bg-flow transition-[width] duration-300 motion-reduce:transition-none"
          style={{ width: `${((active + 1) / STAGES.length) * 100}%` }}
        />
      </div>

      {/* xl+: rail in the left gutter */}
      <nav
        aria-label="Page sections"
        className={`fixed left-4 top-1/2 z-40 hidden -translate-y-1/2 xl:block 2xl:left-6 ${fade}`}
      >
        <ol className="relative flex flex-col gap-8">
          {/* line + fill, between first and last dot centres */}
          <span aria-hidden="true" className="absolute left-[5px] top-[6px] bottom-[6px] w-px bg-border" />
          <span
            aria-hidden="true"
            className="absolute left-[5px] top-[6px] w-px bg-flow transition-[height] duration-300 motion-reduce:transition-none"
            style={{ height: `calc((100% - 12px) * ${active / (STAGES.length - 1)})` }}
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
                  className={`relative size-[11px] rounded-full border transition-colors motion-reduce:transition-none ${
                    i === active
                      ? "border-flow bg-flow"
                      : i < active
                        ? "border-flow bg-background"
                        : "border-border bg-background group-hover:border-foreground"
                  }`}
                />
                <span
                  className={`hidden 2xl:inline ${i === active ? "text-foreground" : "text-muted-foreground group-hover:text-foreground"}`}
                >
                  {s.label}
                </span>
              </button>
            </li>
          ))}
        </ol>
        <p aria-hidden="true" className="mt-6 hidden font-mono text-[10px] leading-snug text-muted-foreground 2xl:block">
          {"// stage "}{pad(active + 1)}<br />{"— "}{stage.label}
        </p>
      </nav>
    </>
  );
}
