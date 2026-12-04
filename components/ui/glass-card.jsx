"use client";
// GlassCard: the one glass surface used by project cards, timeline cards,
// stack panels and the contact panel (style reference: glassyui.com).
// Frosted fill, 1px gradient border, inner top highlight and noise live in
// app/globals.css (.glass-card); the cursor spotlight works like
// SpotlightCard (CSS variables, no animation library). No cn()/tailwind-merge
// so it stays cheap on the home page: callers pass layout classes only.
import { useRef } from "react";

export default function GlassCard({ as: Tag = "div", className = "", children, ...props }) {
  const ref = useRef(null);
  const onMove = e => {
    const el = ref.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    el.style.setProperty("--spot-x", `${e.clientX - r.left}px`);
    el.style.setProperty("--spot-y", `${e.clientY - r.top}px`);
  };
  return (
    <Tag ref={ref} onPointerMove={onMove} className={`glass-card ${className}`} {...props}>
      <span aria-hidden="true" className="glass-card-spot" />
      {children}
    </Tag>
  );
}
