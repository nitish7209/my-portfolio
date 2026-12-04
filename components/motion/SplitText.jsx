"use client";
// SplitText: the real string stays in the HTML (sr-only copy for crawlers and
// screen readers); the animated words/lines are aria-hidden. Words slide up
// with transforms only (no opacity fade, so LCP is not delayed). Lines are
// split on "\n" in the source string; each line is a block mask so lines
// stack. `play` (default true) holds the intro until the caller is ready.
//
// When it hides text:
// - on screen on the first page load (e.g. the hero, under the loader or
//   not): never. It is painted; hiding it to re-animate is the visible
//   "snap" and risks LCP. The loader simply wipes away to reveal it.
// - below the fold, or after a navigation (the route wipe covers the
//   page): hidden, then revealed on scroll. If `play` is false at that
//   point, the reveal waits until it turns true.
//
// Masks carry bottom padding cancelled by a negative margin, so descenders
// (g, p, y) are not clipped by tight leading such as leading-[0.88].
import { useEffect, useRef } from "react";
import { loadScrollTrigger } from "../../lib/gsap";
import { hasNavigated } from "../../lib/navigation";
import { useReducedMotion } from "./useReducedMotion";

// Far enough below the padded mask that glyphs rising above a tight line box
// stay out of sight.
const HIDDEN = 135;
const MASK_PAD = "pb-[0.14em] -mb-[0.14em]";

const prefersReduced = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export default function SplitText({ as: Tag = "h2", by = "word", className, delay = 0, play = true, children }) {
  const text = String(children ?? "");
  const ref = useRef(null);
  const playRef = useRef(play);
  const armRef = useRef(null); // set while waiting for play
  const reduced = useReducedMotion();
  const parts = by === "line" ? text.split("\n") : text.split(/\s+/).filter(Boolean);

  useEffect(() => {
    if (reduced || prefersReduced()) return undefined;
    let ctx = null;
    let active = true;

    loadScrollTrigger().then(({ gsap, ScrollTrigger }) => {
      const el = ref.current;
      if (!active || !el) return;
      ctx = gsap.context(() => {
        const items = gsap.utils.toArray("[data-split-part]");
        if (!items.length) return;

        // Already painted on screen on the first page load (the hero, with
        // or without the loader over it): leave it, whatever `play` says.
        // Hiding painted text makes it snap and risks LCP.
        const onScreen = el.getBoundingClientRect().top < window.innerHeight;
        if (onScreen && !hasNavigated()) return;

        gsap.set(items, { yPercent: HIDDEN });
        const arm = () => ScrollTrigger.create({
          trigger: el,
          start: "top 90%",
          once: true,
          onEnter: () => gsap.to(items, {
            yPercent: 0, duration: 0.9, ease: "power4.out", stagger: 0.06, delay,
          }),
        });
        if (playRef.current) arm();
        else armRef.current = () => ctx.add(arm);
      }, el);
    });

    return () => {
      active = false;
      armRef.current = null;
      ctx?.revert();
    };
  }, [reduced, text, by, delay]);

  useEffect(() => {
    playRef.current = play;
    if (play && armRef.current) {
      const arm = armRef.current;
      armRef.current = null;
      arm();
    }
  }, [play]);

  // Accessible copy reads naturally: line breaks become spaces.
  const plain = text.replace(/\s*\n\s*/g, " ").trim();

  if (reduced) {
    if (by !== "line") return <Tag className={className}>{plain}</Tag>;
    return (
      <Tag className={className}>
        <span className="sr-only">{plain}</span>
        <span aria-hidden="true">
          {parts.map((part, i) => <span key={i} className="block">{part}</span>)}
        </span>
      </Tag>
    );
  }

  return (
    <Tag ref={ref} className={className}>
      <span className="sr-only">{plain}</span>
      <span aria-hidden="true">
        {by === "line"
          ? parts.map((part, i) => (
              // Each line is its own block-level mask so lines stack.
              <span key={i} className={`block overflow-hidden ${MASK_PAD}`}>
                <span data-split-part className="block will-change-transform">{part}</span>
              </span>
            ))
          : parts.map((part, i) => (
              <span key={i} className={`inline-block overflow-hidden align-bottom ${MASK_PAD}`}>
                <span data-split-part className="inline-block will-change-transform">{part}</span>
                {i < parts.length - 1 ? "\u00A0" : null}
              </span>
            ))}
      </span>
    </Tag>
  );
}
