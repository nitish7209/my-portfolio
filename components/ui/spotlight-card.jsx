"use client";
// Adapted from Motion Primitives Spotlight — https://motion-primitives.com/docs/spotlight
// and Skiper UI spotlight cards — https://skiper-ui.com. Pure CSS variables,
// no animation library needed.
import { useRef } from "react";
import { cn } from "@/lib/utils";

export default function SpotlightCard({ className, children, ...props }) {
  const ref = useRef(null);
  const onMove = e => {
    const el = ref.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    el.style.setProperty("--spot-x", `${e.clientX - r.left}px`);
    el.style.setProperty("--spot-y", `${e.clientY - r.top}px`);
  };
  return (
    <div
      ref={ref}
      onPointerMove={onMove}
      className={cn("group relative overflow-hidden rounded-xl border border-border bg-card", className)}
      {...props}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
        style={{ background: "radial-gradient(360px circle at var(--spot-x, 50%) var(--spot-y, 50%), color-mix(in oklab, var(--color-accent-live, #22c55e) 14%, transparent), transparent 70%)" }}
      />
      <div className="relative">{children}</div>
    </div>
  );
}
