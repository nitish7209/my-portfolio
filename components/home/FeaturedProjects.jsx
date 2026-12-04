"use client";
// Featured projects. Desktop + fine pointer + motion allowed: the section
// pins and the four cards slide horizontally with scroll (ScrollTrigger pin +
// scrub). Everywhere else, and in the static HTML: a vertical stack with a
// staggered reveal. Triggers are reverted on unmount and ScrollTrigger is
// sorted and refreshed so later sections are measured after the pin spacer.
// The pin wrapper is overflow-clip (not a scroll container) and focusin on a
// card scrolls the page to the pin progress that shows it, so Tab stays in sync.
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import Reveal from "../motion/Reveal";
import SectionHeading from "./SectionHeading";
import ProjectCard from "../projects/ProjectCard";
import { useReducedMotion } from "../motion/useReducedMotion";
import { loadScrollTrigger } from "../../lib/gsap";
import { getLenis } from "../SmoothScroll";
import { PROJECTS } from "../../lib/data";

const FEATURED = PROJECTS.filter(p => p.featured).sort((a, b) => a.featured - b.featured);
// Short viewports (e.g. 1366×768) would clip the pinned cards: stack them.
const WIDE = "(min-width: 1024px) and (min-height: 760px) and (pointer: fine)";

function useHorizontal() {
  const reduced = useReducedMotion();
  const [wide, setWide] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia(WIDE);
    const update = () => setWide(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);
  return wide && !reduced;
}

const AllProjects = () => (
  <Link
    href="/projects"
    className="group inline-flex h-11 shrink-0 items-center gap-2 self-start rounded-full border border-border px-5 text-sm transition-colors hover:border-foreground/40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-flow md:self-auto"
  >
    All projects <span aria-hidden="true" className="transition-transform group-hover:translate-x-0.5">→</span>
  </Link>
);

export default function FeaturedProjects() {
  const horizontal = useHorizontal();
  const pinRef = useRef(null);
  const trackRef = useRef(null);
  const barRef = useRef(null);
  const hashFixed = useRef(false);

  useEffect(() => {
    if (!horizontal) return;
    let ctx = null;
    let active = true;
    let st = null;
    let onFocus = null;
    let trackEl = null;
    loadScrollTrigger().then(({ gsap, ScrollTrigger }) => {
      if (!active || !pinRef.current) return;
      st = ScrollTrigger;
      const track = trackRef.current;
      const distance = () => Math.max(0, track.scrollWidth - window.innerWidth);
      let pin = null;
      ctx = gsap.context(() => {
        pin = gsap.timeline({
          scrollTrigger: {
            trigger: pinRef.current,
            start: "top top",
            end: () => `+=${distance()}`,
            pin: true,
            scrub: 0.8,
            anticipatePin: 1,
            invalidateOnRefresh: true,
          },
        })
          .to(track, { x: () => -distance(), ease: "none" }, 0)
          .fromTo(barRef.current, { scaleX: 0 }, { scaleX: 1, ease: "none" }, 0)
          .scrollTrigger;
      }, pinRef);
      // Order triggers by page position so reveals created earlier (further
      // down the page) are measured after this pin's spacer.
      ScrollTrigger.sort();
      ScrollTrigger.refresh();
      // Keyboard: tabbing to a link on an off-screen card would leave it
      // hidden (the pin wrapper is overflow-clip, so the browser cannot
      // scroll it). Scroll the page to the pin progress that shows the card.
      onFocus = e => {
        const card = e.target.closest?.("li");
        if (!card || !pin) return;
        const d = distance();
        const first = track.firstElementChild;
        const offset = card.offsetLeft - (first ? first.offsetLeft : 0);
        const progress = d > 0 ? Math.min(1, Math.max(0, offset / d)) : 0;
        const y = pin.start + (pin.end - pin.start) * progress;
        const lenis = getLenis();
        if (lenis) lenis.scrollTo(y, { immediate: true, force: true });
        else window.scrollTo(0, y);
        // Skip the scrub catch-up so the card is in view before it paints.
        pin.update();
        pin.getTween?.()?.progress(1);
      };
      trackEl = track;
      track.addEventListener("focusin", onFocus);
      // The pin spacer changed the page height after the browser jumped to
      // the URL hash, so deep links (#projects, #stack, #contact) land wrong.
      // Re-apply the hash once per mount.
      if (!hashFixed.current) {
        hashFixed.current = true;
        const id = decodeURIComponent(window.location.hash.slice(1));
        const target = id ? document.getElementById(id) : null;
        if (target) {
          const lenis = getLenis();
          if (lenis) lenis.scrollTo(target, { immediate: true, force: true });
          else target.scrollIntoView({ behavior: "instant", block: "start" });
        }
      }
    });
    return () => {
      active = false;
      if (onFocus) trackEl?.removeEventListener("focusin", onFocus);
      ctx?.revert();
      st?.refresh();
    };
  }, [horizontal]);

  if (horizontal) {
    return (
      <section id="projects" className="relative">
        <div ref={pinRef} className="flex h-svh flex-col justify-center overflow-clip pb-10 pt-[calc(60px+2.5rem)]">
          <div className="mx-auto w-full max-w-6xl px-6">
            <SectionHeading eyebrow="featured work" title="Selected work">
              <AllProjects />
            </SectionHeading>
          </div>

          {/* Track starts flush with the 72rem content column. */}
          <Reveal className="mt-12">
            <ul
              ref={trackRef}
              className="flex w-max gap-6 pl-[max(1.5rem,calc((100vw-72rem)/2+1.5rem))] pr-[max(1.5rem,calc((100vw-72rem)/2+1.5rem))] will-change-transform"
            >
              {FEATURED.map(p => (
                <li key={p.slug} data-reveal className="h-[min(27rem,56svh)] w-[min(34rem,40vw)] shrink-0">
                  <ProjectCard project={p} variant="featured" />
                </li>
              ))}
            </ul>
          </Reveal>

          <div className="mx-auto mt-10 flex w-full max-w-6xl items-center gap-4 px-6 font-mono text-[11px] text-muted-foreground">
            <span>scroll</span>
            <div aria-hidden="true" className="h-px flex-1 bg-border">
              <div ref={barRef} className="h-full origin-left bg-gradient-to-r from-flow/40 to-flow" />
            </div>
            <span>{String(FEATURED.length).padStart(2, "0")} projects</span>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section id="projects" className="relative px-4 py-24 sm:px-6 lg:py-32">
      <div className="mx-auto max-w-6xl">
        <SectionHeading eyebrow="featured work" title="Selected work">
          <AllProjects />
        </SectionHeading>
        <Reveal as="ul" className="mt-12 grid auto-rows-fr gap-5 md:grid-cols-2">
          {FEATURED.map(p => (
            <li key={p.slug} data-reveal className="min-w-0">
              <ProjectCard project={p} variant="featured" />
            </li>
          ))}
        </Reveal>
      </div>
    </section>
  );
}
