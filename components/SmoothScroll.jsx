"use client";
// components/SmoothScroll.jsx
//
// Plain Lenis driven by GSAP's ticker so Lenis and ScrollTrigger share one
// requestAnimationFrame loop. Created once (not per route), desktop only,
// loaded by dynamic import after hydration.
import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { loadScrollTrigger } from "../lib/gsap";

let instance = null;

// Back/Forward fire popstate before the router commits the new pathname;
// the browser restores the scroll position for those, so skip the reset.
let popNavigation = false;

export function getLenis() {
  return instance;
}

export function lockScroll(locked) {
  if (!instance) return;
  if (locked) instance.stop();
  else        instance.start();
}

export default function SmoothScroll({ paused = false }) {
  const pathname  = usePathname();
  const pausedRef = useRef(paused);
  const firstPath = useRef(pathname);

  useEffect(() => {
    const onPop = () => { popNavigation = true; };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  // Create once.
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;

    let cancelled = false;
    let lenis = null;
    let tick = null;
    let gsapRef = null;

    Promise.all([import("lenis"), loadScrollTrigger()]).then(([{ default: Lenis }, { gsap, ScrollTrigger }]) => {
      if (cancelled) return;
      gsapRef = gsap;
      // Lenis owns the timing; GSAP lag smoothing would fight it.
      gsap.ticker.lagSmoothing(0);
      lenis = new Lenis({ lerp: 0.1 });
      lenis.on("scroll", ScrollTrigger.update);
      tick = t => lenis.raf(t * 1000);
      gsap.ticker.add(tick);
      if (pausedRef.current) lenis.stop();
      instance = lenis;
      requestAnimationFrame(() => ScrollTrigger.refresh());
    });

    return () => {
      cancelled = true;
      if (tick && gsapRef) gsapRef.ticker.remove(tick);
      lenis?.destroy();
      if (instance === lenis) instance = null;
    };
  }, []);

  // Route change: back to top (not on Back/Forward, where the browser
  // restores the old position), then re-measure triggers.
  useEffect(() => {
    if (firstPath.current === pathname) return;
    firstPath.current = pathname;
    const restored = popNavigation;
    popNavigation = false;
    if (!restored) instance?.scrollTo(0, { immediate: true });
    loadScrollTrigger().then(({ ScrollTrigger }) => requestAnimationFrame(() => ScrollTrigger.refresh()));
  }, [pathname]);

  useEffect(() => {
    pausedRef.current = paused;
    lockScroll(paused);
  }, [paused]);

  return null;
}
