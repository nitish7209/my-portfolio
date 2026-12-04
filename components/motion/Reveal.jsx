"use client";
// Reveal: GSAP ScrollTrigger reveal for [data-reveal] descendants (or the
// wrapper itself when it has none).
// Content is visible in static HTML and hidden only once GSAP has loaded.
import { useEffect, useRef } from "react";
import { loadScrollTrigger } from "../../lib/gsap";
import { useReducedMotion } from "./useReducedMotion";

export default function Reveal({ as: Tag = "div", delay = 0, y = 24, stagger = 0.08, children, ...props }) {
  const ref = useRef(null);
  const reduced = useReducedMotion();

  useEffect(() => {
    // Reduced motion: no reveal at all (no fade, no y translate). The media
    // query is read directly too, so the first effect run (before the hook's
    // state has caught up) never hides anything.
    if (reduced || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let ctx = null;
    let active = true;

    loadScrollTrigger().then(({ gsap, ScrollTrigger }) => {
      const el = ref.current;
      if (!active || !el) return;
      ctx = gsap.context(() => {
        const found = gsap.utils.toArray(el.querySelectorAll("[data-reveal]"));
        const items = found.length ? found : [el];

        // Pause CSS transitions (hover effects) so they don't fight the tween.
        gsap.set(items, { autoAlpha: 0, y, transition: "none" });

        ScrollTrigger.batch(items, {
          start: "top 90%",
          once: true,
          onEnter: batch => gsap.to(batch, {
            autoAlpha: 1, y: 0,
            duration: 0.8,
            ease: "power3.out",
            delay,
            stagger,
            clearProps: "transform,opacity,visibility,transition",
          }),
        });
      }, el);
    });

    return () => {
      active = false;
      ctx?.revert();
    };
  }, [reduced, delay, y, stagger]);

  return <Tag ref={ref} {...props}>{children}</Tag>;
}
