"use client";
// components/RouteWipe.jsx
//
// Route transition, shown only after the first navigation (SiteShell loads
// this lazily). A panel in the page colour sits over the freshly mounted
// route for a beat, then slides up and away: 450 ms in total. The new page
// is mounted once underneath (no exit animation keeps the old route alive),
// so the hero canvas is never mounted twice. Reduced motion: a plain fade.
import { useState } from "react";
import { LazyMotion } from "motion/react";
import * as m from "motion/react-m";

const loadFeatures = () => import("../lib/motionFeatures").then(mod => mod.default);

const EASE = [0.76, 0, 0.24, 1];

export default function RouteWipe({ id }) {
  // Client-only component (ssr: false), so matchMedia is safe here.
  const [reduced] = useState(() => window.matchMedia("(prefers-reduced-motion: reduce)").matches);

  return (
    <LazyMotion features={loadFeatures} strict>
      <m.div
        key={id}
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-[90] border-b border-flow/40 bg-background"
        initial={reduced ? { opacity: 1 } : { y: "0%" }}
        // Hold over the new route for the first quarter (it mounts and
        // paints underneath), then slide away.
        animate={reduced ? { opacity: 0 } : { y: ["0%", "0%", "-101%"] }}
        transition={
          reduced
            ? { duration: 0.2, ease: "linear" }
            : { duration: 0.45, times: [0, 0.25, 1], ease: ["linear", EASE] }
        }
        style={reduced ? undefined : { willChange: "transform" }}
      />
    </LazyMotion>
  );
}
