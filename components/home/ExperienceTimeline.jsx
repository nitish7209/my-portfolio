"use client";
// Experience as a vertical timeline. The accent line draws itself with
// scroll (scrubbed scaleY); cards alternate sides on desktop, one column on
// mobile, and reveal on enter. The line is fully drawn in the static HTML and
// under reduced motion.
import { useEffect, useRef } from "react";
import Reveal from "../motion/Reveal";
import SectionHeading from "./SectionHeading";
import GlassCard from "../ui/glass-card";
import { useReducedMotion } from "../motion/useReducedMotion";
import { loadScrollTrigger } from "../../lib/gsap";
import { EXPERIENCE } from "../../lib/data";

function Node({ current }) {
  return current ? (
    <span className="relative flex size-3">
      <span className="absolute inline-flex size-full animate-ping rounded-full bg-accent-live opacity-60" />
      <span className="relative inline-flex size-3 rounded-full bg-accent-live ring-4 ring-background" />
    </span>
  ) : (
    <span className="block size-3 rounded-full border-2 border-muted-foreground/60 bg-background ring-4 ring-background" />
  );
}

export default function ExperienceTimeline() {
  const listRef = useRef(null);
  const lineRef = useRef(null);
  const reduced = useReducedMotion();

  useEffect(() => {
    if (reduced || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let ctx = null;
    let active = true;
    loadScrollTrigger().then(({ gsap }) => {
      if (!active || !listRef.current) return;
      ctx = gsap.context(() => {
        gsap.fromTo(lineRef.current, { scaleY: 0 }, {
          scaleY: 1,
          ease: "none",
          scrollTrigger: { trigger: listRef.current, start: "top 75%", end: "bottom 60%", scrub: 0.6 },
        });
      }, listRef);
    });
    return () => { active = false; ctx?.revert(); };
  }, [reduced]);

  return (
    <section id="experience" className="relative px-4 py-24 sm:px-6 lg:py-32">
      <div className="mx-auto max-w-6xl">
        <SectionHeading eyebrow="experience" title="Keeping production boring.">
          <p className="max-w-sm text-sm leading-relaxed text-muted-foreground md:text-right">
            Platforms and pipelines for real customers — from GitOps rollouts to a 50–60% cloud bill cut.
          </p>
        </SectionHeading>

        <div ref={listRef} className="relative mt-16 lg:mt-20">
          {/* Track + scrubbed accent line. Mobile: left edge; desktop: centre. */}
          <div aria-hidden="true" className="absolute bottom-0 left-[5px] top-0 w-px bg-border md:left-1/2 md:-translate-x-1/2">
            <div ref={lineRef} className="h-full w-full origin-top bg-gradient-to-b from-flow via-flow/60 to-flow/0" />
          </div>

          <Reveal as="ol" className="relative flex flex-col gap-10 md:gap-6">
            {EXPERIENCE.map((job, i) => {
              const right = i % 2 === 1;
              return (
                // Desktop: consecutive cards sit in opposite columns, so each one
                // after the first tucks up beside the previous card.
                <li key={`${job.company}-${job.role}`} className={`relative grid pl-9 md:grid-cols-2 md:pl-0 ${i > 0 ? "md:-mt-28" : ""}`}>
                  {/* Node on the line, level with the card's period row. */}
                  <span className="absolute left-0 top-7 md:left-1/2 md:-translate-x-1/2">
                    <Node current={job.current} />
                  </span>

                  <div data-reveal className={right ? "md:col-start-2 md:pl-14" : "md:pr-14"}>
                    <GlassCard className="flex h-full flex-col p-6 sm:p-7">
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-[11px] uppercase tracking-wider text-muted-foreground">
                        <span className={job.current ? "text-live-ink" : undefined}>{job.period}</span>
                        <span aria-hidden="true">·</span>
                        <span>{job.type}</span>
                        {job.current && (
                          <span className="ml-auto rounded-full border border-accent-live/30 px-2 py-0.5 text-[10px] text-live-ink">
                            current
                          </span>
                        )}
                      </div>
                      <h3 className="mt-4 text-2xl font-medium tracking-[-0.03em]">{job.role}</h3>
                      <p className="mt-1 text-sm text-foreground/70">@ {job.company}</p>
                      <ul className="mt-5 space-y-2.5">
                        {job.points.map(pt => (
                          <li key={pt} className="flex gap-3 text-sm leading-relaxed text-muted-foreground">
                            <span aria-hidden="true" className="mt-[0.55em] h-px w-3 shrink-0 bg-flow/70" />
                            <span>{pt}</span>
                          </li>
                        ))}
                      </ul>
                    </GlassCard>
                  </div>
                </li>
              );
            })}
          </Reveal>
        </div>
      </div>
    </section>
  );
}
