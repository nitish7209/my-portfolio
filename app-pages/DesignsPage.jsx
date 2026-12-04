"use client";
// app-pages/DesignsPage.jsx
// CSS-columns masonry; each tile reveals on scroll and zooms on hover.
import { useEffect, useRef, useState } from "react";
import Reveal from "../components/motion/Reveal";
import { loadScrollTrigger } from "../lib/gsap";
import SplitText from "../components/motion/SplitText";
import { DESIGNS } from "../lib/data";

const CATS = ["All", "UI/UX", "Graphic", "Motion"];

// The images come from a Next image optimizer that accepts these widths.
const srcSetFor = src => [384, 640, 828].map(w => `${src.replace(/([?&])w=\d+/, `$1w=${w}`)} ${w}w`).join(", ");
const IMG_SIZES = "(max-width: 640px) 100vw, 360px";

const MEDIA = "block h-auto min-h-20 w-full object-cover transition-transform duration-500 ease-out group-hover:scale-105 motion-reduce:transform-none motion-reduce:transition-none";

// Looping video (replaces a 1.3 MB GIF). Nothing is downloaded until it
// scrolls into view, and it pauses again when it leaves.
function InViewVideo({ src, poster, width, height, label }) {
  const ref = useRef(null);

  useEffect(() => {
    const video = ref.current;
    if (!video) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting && !reduced) video.play().catch(() => {});
      else video.pause();
    }, { rootMargin: "200px" });
    io.observe(video);
    return () => io.disconnect();
  }, []);

  return (
    <video
      ref={ref}
      poster={poster}
      width={width}
      height={height}
      muted
      loop
      playsInline
      preload="none"
      aria-label={label}
      className={MEDIA}
    >
      <source src={src} type="video/webm" />
    </video>
  );
}

export function DesignsPage() {
  const [filter, setFilter] = useState("All");
  const filtered = filter === "All" ? DESIGNS : DESIGNS.filter(d => d.cat === filter);

  // A filter change reflows the columns: re-measure so every tile's reveal
  // trigger matches its new position and none stays hidden.
  const firstFilter = useRef(true);
  useEffect(() => {
    if (firstFilter.current) { firstFilter.current = false; return undefined; }
    let raf = 0;
    loadScrollTrigger().then(({ ScrollTrigger }) => {
      raf = requestAnimationFrame(() => ScrollTrigger.refresh());
    });
    return () => cancelAnimationFrame(raf);
  }, [filter]);

  return (
    <div className="mx-auto max-w-6xl px-4 pb-24 pt-16 sm:px-6 sm:pt-20">
      <header className="max-w-3xl">
        <p className="mb-4 font-mono text-xs text-flow-ink">{"// designs"}</p>
        <SplitText
          as="h1"
          by="line"
          className="text-[clamp(2.5rem,7vw,5rem)] font-medium leading-[0.95] tracking-[-0.045em]"
        >
          {"Design\nshowcase."}
        </SplitText>
        <p className="mt-6 max-w-xl text-base leading-relaxed text-muted-foreground">
          A collection of my best creative works — blending aesthetics, motion,
          and storytelling through visual design.
        </p>
      </header>

      <div role="group" aria-label="Filter designs" className="mt-12 flex flex-wrap gap-2">
        {CATS.map(c => (
          <button
            key={c}
            type="button"
            onClick={() => setFilter(c)}
            aria-pressed={filter === c}
            className={`rounded-full px-4 py-1.5 font-mono text-xs transition-colors ${
              filter === c
                ? "bg-flow/10 text-foreground ring-1 ring-inset ring-flow/30"
                : "glass text-muted-foreground hover:text-foreground"
            }`}
          >
            {c}
          </button>
        ))}
      </div>

      <div className="mt-8 columns-1 gap-4 sm:columns-2 lg:columns-3">
        {filtered.map((d, i) => (
          <Reveal key={d.title} y={16} className="mb-4 break-inside-avoid">
            <figure className="group overflow-hidden rounded-2xl border border-border bg-card">
              <div className="relative overflow-hidden">
                {d.video ? (
                  <InViewVideo src={d.video} poster={d.poster} width={d.w} height={d.h} label={d.title} />
                ) : (
                  // eslint-disable-next-line @next/next/no-img-element -- static export (no image optimizer); responsive srcSet is hand-built
                  <img
                    src={d.src}
                    srcSet={srcSetFor(d.src)}
                    sizes={IMG_SIZES}
                    alt={d.title}
                    width={d.w}
                    height={d.h}
                    loading={i < 3 ? "eager" : "lazy"}
                    fetchPriority={i === 0 ? "high" : "auto"}
                    decoding="async"
                    className={MEDIA}
                    onError={e => { e.currentTarget.style.display = "none"; }}
                  />
                )}
              </div>
              <figcaption className="flex items-center justify-between gap-3 px-4 py-3">
                <span className="text-sm font-medium text-foreground">{d.title}</span>
                <span className="rounded-full border border-border px-2 py-0.5 font-mono text-[10px] text-muted-foreground">
                  {d.cat}
                </span>
              </figcaption>
            </figure>
          </Reveal>
        ))}
      </div>
    </div>
  );
}
