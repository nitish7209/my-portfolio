"use client";
// The only 3D export pages use. Always renders the static poster; after the
// browser is idle it probes WebGL, picks a quality tier and (unless "static")
// lazy-loads the live scene, cross-fading it over the poster. Beside it (xl+;
// below that the box is too short for panel and cluster to both fit)
// a decorative `kubectl get pods -w` panel prints the scene's pod events; it
// shows seeded "Running" lines in the static HTML and whenever the scene is
// not live. Right of it a Slack-style alert card (FIRING -> RESOLVED) follows
// the scene's alert; it only exists while the scene is live.
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import dynamic from "next/dynamic";
import { isSoftwareRenderer, pickQuality } from "../../lib/quality";
import { POSTER_SIZE } from "../../lib/heroScene";
import useReducedMotion from "../motion/useReducedMotion";
import KubectlPanel, { KUBECTL_LINES, SEED_LINES } from "./KubectlPanel";
import SlackAlert from "./SlackAlert";

const ClusterCanvas = dynamic(() => import("./ClusterScene"), { ssr: false, loading: () => null });

// Plain class join (not cn/tailwind-merge) keeps this initial-bundle file tiny.
const cx = (...c) => c.filter(Boolean).join(" ");

// Both posters are in the HTML; CSS shows the one matching html.light /
// html.dark (no JS theme read, so no hydration mismatch). The light one is
// lazy: display:none lazy images are not fetched, so dark visitors skip it.
const POSTER_SRC = "/hero/cluster-poster.svg";
const POSTER_LIGHT_SRC = "/hero/cluster-poster-light.svg";
// Feather the edges so neither layer shows a hard rectangle against the page.
const FEATHER = "radial-gradient(ellipse 80% 78% at 55% 50%, #000 66%, transparent 100%)";

// { webgl, softwareGL }: probes a throwaway context and reads its renderer.
function probeWebGL() {
  try {
    const canvas = document.createElement("canvas");
    const gl = canvas.getContext("webgl2") || canvas.getContext("webgl");
    if (!gl) return { webgl: false, softwareGL: false };
    const info = gl.getExtension("WEBGL_debug_renderer_info");
    const renderer = String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER) ?? "");
    gl.getExtension("WEBGL_lose_context")?.loseContext();
    return { webgl: true, softwareGL: isSoftwareRenderer(renderer) };
  } catch {
    return { webgl: false, softwareGL: false };
  }
}

function detectTier() {
  const mq = (q) => window.matchMedia(q).matches;
  return pickQuality({
    ...probeWebGL(),
    reducedMotion: mq("(prefers-reduced-motion: reduce)"),
    coarsePointer: mq("(pointer: coarse)"),
    cores: navigator.hardwareConcurrency ?? 4,
    saveData: navigator.connection?.saveData ?? false,
  });
}

// Follows the `dark` class next-themes puts on <html>.
function subscribeDark(cb) {
  const mo = new MutationObserver(cb);
  mo.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
  return () => mo.disconnect();
}
const getDark = () => document.documentElement.classList.contains("dark");
const getServerDark = () => true;

const clock = () => new Date().toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });

export default function HeroCanvas({ className, stage = 0 }) {
  const wrap = useRef(null);
  const reduced = useReducedMotion();
  const dark = useSyncExternalStore(subscribeDark, getDark, getServerDark);
  const [tier, setTier] = useState(null); // null until decided
  const [ready, setReady] = useState(false);
  const [lost, setLost] = useState(false);
  const [inView, setInView] = useState(true);
  const [events, setEvents] = useState(SEED_LINES);
  const eventId = useRef(0);
  // { alert, last, time }: `last` keeps the card's content while it slides out
  const [card, setCard] = useState({ alert: null, last: null, time: "" });
  const onAlert = useCallback((alert) => {
    setCard((prev) => {
      if (alert === prev.alert) return prev;
      if (!alert) return { ...prev, alert: null };
      const changed = alert.state !== prev.alert?.state || alert.pod !== prev.alert?.pod;
      return { alert, last: alert, time: changed ? clock() : prev.time };
    });
  }, []);
  const onEvents = useCallback((list) => {
    setEvents((prev) =>
      [...prev, ...list.map((e) => ({ ...e, key: `ev-${eventId.current++}` }))].slice(-KUBECTL_LINES)
    );
  }, []);

  useEffect(() => {
    let cancelled = false;
    const run = () => {
      if (!cancelled) setTier(detectTier());
    };
    if ("requestIdleCallback" in window) {
      const id = window.requestIdleCallback(run, { timeout: 4000 });
      return () => {
        cancelled = true;
        window.cancelIdleCallback(id);
      };
    }
    const id = setTimeout(run, 1200);
    return () => {
      cancelled = true;
      clearTimeout(id);
    };
  }, []);

  useEffect(() => {
    const el = wrap.current;
    if (!el || !("IntersectionObserver" in window)) return;
    const io = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting));
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const live = tier !== null && tier !== "static" && !reduced && !lost;
  const shown = live && ready;

  return (
    <div ref={wrap} aria-hidden="true" className={cx("relative", className)}>
      <div className="absolute inset-0 overflow-hidden" style={{ maskImage: FEATHER, WebkitMaskImage: FEATHER }}>
      {/* eslint-disable-next-line @next/next/no-img-element -- static export, decorative SVG poster */}
      <img
        src={POSTER_SRC}
        width={POSTER_SIZE.width}
        height={POSTER_SIZE.height}
        alt=""
        loading="eager"
        fetchPriority="high"
        decoding="async"
        draggable={false}
        className={cx(
          "absolute inset-0 h-full w-full select-none object-cover transition-opacity duration-700 light:hidden",
          shown ? "opacity-0" : "opacity-100"
        )}
      />
      {/* eslint-disable-next-line @next/next/no-img-element -- static export, decorative SVG poster */}
      <img
        src={POSTER_LIGHT_SRC}
        width={POSTER_SIZE.width}
        height={POSTER_SIZE.height}
        alt=""
        loading="lazy"
        decoding="async"
        draggable={false}
        className={cx(
          "absolute inset-0 hidden h-full w-full select-none object-cover transition-opacity duration-700 light:block",
          shown ? "opacity-0" : "opacity-100"
        )}
      />
      {live && (
        <div className={cx("absolute inset-0 transition-opacity duration-700", shown ? "opacity-100" : "opacity-0")}>
          <ClusterCanvas
            quality={tier}
            dark={dark}
            stage={stage}
            frameloop={inView ? "always" : "never"}
            onReady={() => setReady(true)}
            onEvents={onEvents}
            onAlert={onAlert}
            onContextLost={() => {
              setReady(false);
              setLost(true);
            }}
          />
        </div>
      )}
      </div>
      {/* Box placements match OVERLAYS in lib/heroScene.js (the framing keeps the
          cluster clear of both at 1280px, where they take the most room). */}
      <KubectlPanel
        events={live ? events : SEED_LINES}
        className="absolute bottom-[5%] left-[19%] hidden w-[19rem] max-w-[60%] xl:block"
      />
      {shown && (
        <SlackAlert
          alert={card.alert}
          last={card.last}
          time={card.time}
          className="absolute right-4 top-[59%] hidden w-[16rem] xl:block"
        />
      )}
    </div>
  );
}
