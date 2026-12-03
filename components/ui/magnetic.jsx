"use client";
// Adapted from Motion Primitives — https://motion-primitives.com/docs/magnetic
// (and Skiper UI magnetic effects — https://skiper-ui.com). Uses LazyMotion so
// Motion stays out of the initial bundle.
import { useRef } from "react";
import { LazyMotion, m, useMotionValue, useSpring } from "motion/react";
import { useReducedMotion } from "../motion/useReducedMotion";

const loadFeatures = () => import("../../lib/motionFeatures").then(mod => mod.default);
const SPRING = { stiffness: 150, damping: 15, mass: 0.1 };

export default function Magnetic({ strength = 0.3, className, children }) {
  const ref = useRef(null);
  const reduced = useReducedMotion();
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const sx = useSpring(x, SPRING);
  const sy = useSpring(y, SPRING);

  if (reduced) return <div className={className}>{children}</div>;

  const onMove = e => {
    const r = ref.current.getBoundingClientRect();
    x.set((e.clientX - (r.left + r.width / 2)) * strength);
    y.set((e.clientY - (r.top + r.height / 2)) * strength);
  };
  const onLeave = () => { x.set(0); y.set(0); };

  return (
    <LazyMotion features={loadFeatures} strict>
      <m.div ref={ref} className={className} style={{ x: sx, y: sy }} onPointerMove={onMove} onPointerLeave={onLeave}>
        {children}
      </m.div>
    </LazyMotion>
  );
}
