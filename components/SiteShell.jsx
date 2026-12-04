"use client";
// components/SiteShell.jsx
//
// Persistent client shell rendered by the root layout:
// Loader → Cursor → Smooth scroll → NavBar → <route> (+ route wipe) → Footer
//
// Pages are real routes (/, /about, /projects, /designs) so every page ships
// as its own static HTML file that crawlers and AI agents can read.
import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";

import { ROUTES } from "../lib/site";
import { markNavigated } from "../lib/navigation";

import Loader         from "./Loader";
import NavBar         from "./NavBar";
import Footer         from "./Footer";
import CursorFollower from "./CursorFollower";
import SmoothScroll   from "./SmoothScroll";
import AgentTools     from "./AgentTools";

// The wipe (and Motion with it) is only needed after the first navigation,
// so it stays out of the initial bundle; it is fetched when idle. Until it
// has loaded, navigations simply get no wipe: rendering it late would let
// the new page paint, then cover and uncover it.
let RouteWipe = null;
let wipePromise = null;
const loadWipe = () => {
  wipePromise ??= import("./RouteWipe").then(mod => { RouteWipe = mod.default; });
  return wipePromise;
};

const SiteContext = createContext(null);

export function useSite() {
  return useContext(SiteContext);
}

// No loader will play: the inline script in app/layout.js has already marked
// a returning visitor, or the visitor prefers reduced motion. Read on the
// client's first render so the hero text is never hidden and re-shown.
function loaderSkipped() {
  if (typeof document === "undefined") return false;
  return document.documentElement.classList.contains("loader-seen")
    || window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export default function SiteShell({ children }) {
  const router    = useRouter();
  const pathname  = usePathname();
  const [loading,   setLoading]   = useState(true);
  const [introDone, setIntroDone] = useState(loaderSkipped);

  // Count client-side navigations (state adjusted during render, React's
  // pattern for deriving from a changing value). Only animate after the
  // first page: the initial HTML must paint fully visible for LCP.
  // `wipe` is decided here, in the same render that commits the new route,
  // so the panel is in the very first frame of the new page or not at all.
  const [nav, setNav] = useState({ path: pathname, count: 0, wipe: false });
  if (nav.path !== pathname) setNav({ path: pathname, count: nav.count + 1, wipe: RouteWipe !== null });

  // Layout effect: runs before any child's passive effect reads the flag.
  useLayoutEffect(() => {
    if (nav.count > 0) markNavigated();
  }, [nav.count]);

  // Fetch the wipe chunk and Motion's features while idle, so the first
  // navigation does not wait on the network.
  useEffect(() => {
    const prefetch = () => { loadWipe(); };
    if ("requestIdleCallback" in window) {
      const id = requestIdleCallback(prefetch, { timeout: 4000 });
      return () => cancelIdleCallback(id);
    }
    const id = setTimeout(prefetch, 2500);
    return () => clearTimeout(id);
  }, []);

  const onReveal = useCallback(() => setIntroDone(true), []);
  const onDone   = useCallback(() => { setLoading(false); setIntroDone(true); }, []);
  const navigate = useCallback(p => router.push(ROUTES[p]?.path ?? "/"), [router]);

  return (
    <SiteContext.Provider value={{ navigate, introDone }}>
      <CursorFollower />
      <SmoothScroll paused={loading} />
      <AgentTools navigate={navigate} />

      {/* Decorative overlay only — the page underneath is rendered and
          visible from the first paint. */}
      {loading && <Loader onReveal={onReveal} onDone={onDone} />}

      <div className="min-h-screen bg-background font-sans text-foreground transition-colors duration-300">
        {/* Focus <main> without a hash history entry: the App Router cannot
            restore a native "#main" entry on Back. */}
        <a
          href="#main"
          onClick={e => {
            const main = document.getElementById("main");
            if (!main) return;
            e.preventDefault();
            main.focus({ preventScroll: true });
            main.scrollIntoView({ block: "start" });
          }}
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[200] focus:rounded-full focus:bg-background focus:px-4 focus:py-2 focus:text-sm focus:text-foreground focus:outline-2 focus:outline-offset-2 focus:outline-flow"
        >
          Skip to content
        </a>
        <NavBar />

        {/* 60px: the space reserved for the floating nav (top-3 + h-12).
            PipelineRail and FeaturedProjects use the same offset. */}
        <main id="main" tabIndex={-1} key={pathname} style={{ paddingTop: 60 }} className="outline-none">
          {children}
        </main>

        {nav.wipe && RouteWipe && <RouteWipe id={nav.count} />}

        <Footer />
      </div>
    </SiteContext.Provider>
  );
}
