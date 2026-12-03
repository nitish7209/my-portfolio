"use client";
// SplitText: the real string stays in the HTML (sr-only copy for crawlers and
// screen readers); the animated words/lines are aria-hidden. Words slide up
// with transforms only (no opacity fade, so LCP is not delayed). Lines are
// split on "\n" in the source string.
import { useEffect, useRef } from "react";
import { loadScrollTrigger } from "../../lib/gsap";
import { useReducedMotion } from "./useReducedMotion";

export default function SplitText({ as: Tag = "h2", by = "word", className, delay = 0, children }) {
  const text = String(children ?? "");
  const ref = useRef(null);
  const reduced = useReducedMotion();
  const parts = by === "line" ? text.split("\n") : text.split(/\s+/).filter(Boolean);

  useEffect(() => {
    if (reduced) return;
    let ctx = null;
    let active = true;

    loadScrollTrigger().then(({ gsap, ScrollTrigger }) => {
      const el = ref.current;
      if (!active || !el) return;
      ctx = gsap.context(() => {
        const items = gsap.utils.toArray("[data-split-part]");
        if (!items.length) return;
        gsap.set(items, { yPercent: 110 });
        ScrollTrigger.create({
          trigger: el,
          start: "top 90%",
          once: true,
          onEnter: () => gsap.to(items, {
            yPercent: 0, duration: 0.9, ease: "power4.out", stagger: 0.06, delay,
          }),
        });
      }, el);
    });

    return () => {
      active = false;
      ctx?.revert();
    };
  }, [reduced, text, by, delay]);

  if (reduced) return <Tag className={className}>{text}</Tag>;

  return (
    <Tag ref={ref} className={className}>
      <span className="sr-only">{text}</span>
      <span aria-hidden="true">
        {parts.map((part, i) => (
          <span key={i} className="inline-block overflow-hidden align-bottom">
            <span data-split-part className="inline-block will-change-transform">{part}</span>
            {by === "word" && i < parts.length - 1 ? "\u00A0" : null}
          </span>
        ))}
      </span>
    </Tag>
  );
}
