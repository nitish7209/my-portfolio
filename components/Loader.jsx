"use client";
/**
 * components/Loader.jsx
 *
 * Terminal boot (≤ 1.8 s, once per session, skippable by click, key or
 * scroll): types `$ kubectl apply -f nitish.yaml`, prints three lines ending
 * in `✓ ready`, then wipes up.
 *
 * Typing and output are CSS animations (steps() over a monospace `ch` width),
 * so they start with the static HTML's first paint and cost no re-renders.
 * JS only schedules the wipe, measured from first paint so it stays in step.
 *
 * Decorative overlay: the page underneath is already rendered and visible
 * (the backdrop is translucent). No web font of its own.
 */
import { useCallback, useEffect, useState } from "react";

// Shown once per browser session; later loads in the same tab skip it.
// The inline script in app/layout.js adds `loader-seen` to <html> before
// first paint, so returning visitors never see a flash of the overlay.
export const LOADER_SEEN_KEY = "nk-loader-seen";

const CMD = "kubectl apply -f nitish.yaml";

// Timeline, ms from first paint. Total = WIPE_AT + WIPE = 1770.
const TYPE_AT = 120;
const CHAR    = 17;
const TYPED   = TYPE_AT + CMD.length * CHAR;     // 596
const LINES   = [
  { at: TYPED + 140, text: "deployment.apps/portfolio created" },
  { at: TYPED + 280, text: "service/portfolio created" },
  { at: TYPED + 440, text: "✓ ready", ready: true },
];
const WIPE_AT = TYPED + 724;                      // 1320
const WIPE    = 450;

const LOADER_CSS = `
  @keyframes bootType  { to { width: ${CMD.length}ch; } }
  @keyframes bootIn    { from { opacity: 0; transform: translateY(4px); } to { opacity: 1; transform: none; } }
  @keyframes bootBlink { 50% { opacity: 0; } }
  @keyframes bootGone  { to { visibility: hidden; } }

  .boot-cmd {
    display: inline-block; vertical-align: bottom;
    overflow: hidden; white-space: nowrap; width: 0;
    animation: bootType ${CMD.length * CHAR}ms steps(${CMD.length}, end) ${TYPE_AT}ms forwards;
  }
  .boot-line { opacity: 0; animation: bootIn 140ms ease-out forwards; }
  /* The caret leaves the command line once output starts. */
  .boot-caret-wrap { animation: bootGone 1ms linear ${LINES[0].at}ms forwards; }

  /* Failsafe: never block the page if JS is slow or fails. */
  .site-loader { animation: bootGone 1ms linear 3s forwards; }
  .site-loader.is-wiping {
    transform: translateY(-100%);
    transition: transform ${WIPE}ms cubic-bezier(.76,0,.24,1);
  }

  html.loader-seen .site-loader { display: none; }
  @media (prefers-reduced-motion: reduce) { .site-loader { display: none; } }
`;

// Time since the overlay was first painted (≈ first contentful paint).
function sincePaint() {
  const fcp = performance.getEntriesByName("first-contentful-paint")[0];
  return fcp ? performance.now() - fcp.startTime : 0;
}

export default function Loader({ onReveal, onDone }) {
  const [wiping, setWiping] = useState(false);

  const skip = useCallback(() => setWiping(true), []);

  useEffect(() => {
    let seen = false;
    try { seen = sessionStorage.getItem(LOADER_SEEN_KEY) === "1"; } catch {}
    if (seen || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      onDone();
      return undefined;
    }
    try { sessionStorage.setItem(LOADER_SEEN_KEY, "1"); } catch {}

    const t = setTimeout(skip, Math.max(0, WIPE_AT - sincePaint()));
    return () => clearTimeout(t);
  }, [onDone, skip]);

  // Wipe (on schedule or skipped): reveal the page now, unmount after.
  useEffect(() => {
    if (!wiping) return undefined;
    onReveal?.();
    const t = setTimeout(onDone, WIPE);
    return () => clearTimeout(t);
  }, [wiping, onReveal, onDone]);

  // Click, key press or scroll skips straight to the wipe.
  useEffect(() => {
    const opts = { once: true, passive: true };
    const events = ["pointerdown", "keydown", "wheel", "touchmove"];
    events.forEach(e => window.addEventListener(e, skip, opts));
    return () => events.forEach(e => window.removeEventListener(e, skip));
  }, [skip]);

  return (
    <>
      <style>{LOADER_CSS}</style>
      <div
        className={`site-loader fixed inset-0 z-[9999] flex items-center justify-center bg-background/85 px-4 backdrop-blur-sm ${wiping ? "is-wiping" : ""}`}
        role="presentation"
        aria-hidden="true"
      >
        <div className="glass-card w-full max-w-[34rem] overflow-hidden font-mono text-[13px] leading-relaxed sm:text-sm">
          <div className="flex items-center gap-1.5 border-b border-border/60 px-4 py-2.5">
            <span className="size-2.5 rounded-full bg-muted-foreground/30" />
            <span className="size-2.5 rounded-full bg-muted-foreground/30" />
            <span className="size-2.5 rounded-full bg-muted-foreground/30" />
            <span className="ml-3 text-[11px] text-muted-foreground">nitish@portfolio: ~</span>
          </div>
          <div className="min-h-[8.5rem] px-4 py-4">
            <div className="whitespace-nowrap">
              <span className="text-flow-ink">$</span>{" "}
              <span className="boot-cmd text-foreground">{CMD}</span>
              <span className="boot-caret-wrap">
                <span className="ml-0.5 animate-[bootBlink_1s_steps(1)_infinite] inline-block h-[1.1em] w-[0.55em] translate-y-[0.2em] bg-flow/80 motion-reduce:animate-none" />
              </span>
            </div>
            {LINES.map(l => (
              <div
                key={l.text}
                className={`boot-line ${l.ready ? "text-live-ink" : "text-muted-foreground"}`}
                style={{ animationDelay: `${l.at}ms` }}
              >
                {l.text}
              </div>
            ))}
          </div>
          <div className="border-t border-border/60 px-4 py-2 text-[10px] text-muted-foreground">
            press any key to skip
          </div>
        </div>
      </div>
    </>
  );
}
