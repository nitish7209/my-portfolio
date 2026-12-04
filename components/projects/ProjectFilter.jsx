"use client";
// ProjectFilter: category tabs for /projects. Buttons in a role="tablist";
// the active tab sits on a glass pill that slides between tabs (Motion
// layoutId). Arrow keys move between tabs (roving tabindex). Must render
// inside the page's <LazyMotion> (domMax) because it uses `m`.
import { useRef } from "react";
import * as m from "motion/react-m";

export default function ProjectFilter({ tabs, active, onChange, controls, reduced = false }) {
  const refs = useRef([]);

  const onKeyDown = (e, i) => {
    const last = tabs.length - 1;
    const next =
      e.key === "ArrowRight" ? (i === last ? 0 : i + 1) :
      e.key === "ArrowLeft"  ? (i === 0 ? last : i - 1) :
      e.key === "Home"       ? 0 :
      e.key === "End"        ? last : null;
    if (next === null) return;
    e.preventDefault();
    onChange(tabs[next].id);
    refs.current[next]?.focus();
  };

  return (
    <div role="tablist" aria-label="Filter projects by category" className="flex flex-wrap gap-2">
      {tabs.map((tab, i) => {
        const selected = tab.id === active;
        return (
          <button
            key={tab.id}
            ref={el => { refs.current[i] = el; }}
            type="button"
            role="tab"
            id={`project-tab-${tab.id}`}
            aria-selected={selected}
            aria-controls={controls}
            tabIndex={selected ? 0 : -1}
            onClick={() => onChange(tab.id)}
            onKeyDown={e => onKeyDown(e, i)}
            className={`relative isolate inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-flow ${
              selected ? "text-foreground" : "text-muted-foreground hover:text-foreground"
            }`}
          >
            {selected && (
              <m.span
                layoutId="project-tab-pill"
                aria-hidden="true"
                className="absolute inset-0 -z-10"
                transition={reduced ? { duration: 0 } : { type: "spring", stiffness: 420, damping: 36 }}
              >
                <span className="glass-card block size-full" style={{ borderRadius: 9999 }} />
              </m.span>
            )}
            <span>{tab.label}</span>
            <span className={`font-mono text-[11px] tabular-nums ${selected ? "text-flow-ink" : "text-muted-foreground/70"}`}>
              {tab.count}
            </span>
          </button>
        );
      })}
    </div>
  );
}
