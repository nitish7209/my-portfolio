"use client";
// Counter: counts up once when scrolled into view. Final value is in the
// static HTML. Renders `display` as-is when `value` is undefined.
import { useEffect, useRef } from "react";
import { loadScrollTrigger } from "../../lib/gsap";
import { formatCounter } from "../../lib/format";
import { useReducedMotion } from "./useReducedMotion";

export default function Counter({ value, prefix = "", suffix = "", display, className }) {
  const ref = useRef(null);
  const reduced = useReducedMotion();
  const animated = value !== undefined;
  const finalText = animated ? formatCounter(value, { prefix, suffix, progress: 1 }) : display;

  useEffect(() => {
    if (reduced || !animated || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let tween = null;
    let trigger = null;
    let active = true;
    const node = ref.current;

    loadScrollTrigger().then(({ gsap, ScrollTrigger }) => {
      const el = ref.current;
      if (!active || !el) return;
      const state = { p: 0 };
      el.textContent = formatCounter(value, { prefix, suffix, progress: 0 });
      trigger = ScrollTrigger.create({
        trigger: el,
        start: "top 90%",
        once: true,
        onEnter: () => {
          tween = gsap.to(state, {
            p: 1, duration: 1.6, ease: "power2.out",
            onUpdate: () => { el.textContent = formatCounter(value, { prefix, suffix, progress: state.p }); },
          });
        },
      });
    });

    return () => {
      active = false;
      trigger?.kill();
      tween?.kill();
      if (node) node.textContent = finalText;
    };
  }, [reduced, animated, value, prefix, suffix, finalText]);

  return <span ref={ref} className={className}>{finalText}</span>;
}
