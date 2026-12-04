"use client";
// Home hero: name, role, pitch and the CV one click away, over the live
// cluster scene. All text is in the static HTML and never fades from opacity 0.
import dynamic from "next/dynamic";
import HeroCanvas from "../three/HeroCanvas";
import SplitText from "../motion/SplitText";
import CvLink, { CTA_BASE } from "./CvLink";
import { useSite } from "../SiteShell";
import { usePipelineStage } from "./PipelineRail";
import { SITE } from "../../lib/site";

// Same box as the magnetic version so the swap causes no layout shift.
const PlainCv = () => <div className="inline-block"><CvLink /></div>;
const MagneticCv = dynamic(() => import("./MagneticCvLink"), { ssr: false, loading: PlainCv });

const PITCH = "I build Kubernetes platforms, GitOps pipelines and cloud infrastructure that ships daily and costs less.";

export default function Hero() {
  const { introDone } = useSite();
  const stage = usePipelineStage();

  return (
    <section
      id="hero"
      className="relative isolate flex min-h-[calc(100svh-60px)] items-center overflow-hidden py-16 lg:py-24"
    >
      {/* Mobile: full-width square behind the text at 35% (the 16:10
          cluster is cover-cropped at the sides). Desktop: flush right, 58%
          wide at the poster's 16:10 aspect; lib/heroScene.js FRAME keeps the
          whole cluster inside this box. */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-1/2 -z-10 aspect-square max-h-[80svh] min-h-[340px] w-full -translate-y-1/2 opacity-35 lg:inset-x-auto lg:right-0 lg:aspect-[16/10] lg:max-h-none lg:min-h-0 lg:w-[58%] lg:opacity-100"
      >
        <HeroCanvas className="h-full w-full" stage={stage} />
      </div>
      {/* Readability scrim: strong on mobile, only the left edge on desktop. */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_30%_50%,var(--background)_20%,transparent_75%)] opacity-70 lg:bg-[linear-gradient(90deg,var(--background)_30%,transparent_60%)] lg:opacity-100" />

      <div className="mx-auto w-full max-w-6xl px-4 sm:px-6">
        <div className="max-w-2xl lg:max-w-[48%]">
          <p className="glass mb-8 inline-flex items-center gap-2 rounded-full px-3 py-1 font-mono text-xs text-muted-foreground">
            <span className="relative flex size-2">
              <span className="absolute inline-flex size-full animate-ping rounded-full bg-accent-live opacity-60" />
              <span className="relative inline-flex size-2 rounded-full bg-accent-live" />
            </span>
            Available · 30-day notice
          </p>

          <SplitText
            as="h1"
            by="line"
            play={introDone}
            className="text-[clamp(3.75rem,12vw,9.5rem)] font-medium leading-[0.88] tracking-[-0.05em]"
          >
            {SITE.name.replace(" ", "\n")}
          </SplitText>

          <p className="mt-8 font-mono text-sm sm:text-base">
            <span className="text-accent-live">$</span>{" "}
            <span className="text-muted-foreground">whoami →</span>{" "}
            <span className="text-foreground">{SITE.jobTitle}</span>
            <span aria-hidden="true" className="ml-1 inline-block h-[1.1em] w-[0.55em] translate-y-[0.2em] animate-pulse bg-flow/80 motion-reduce:animate-none" />
          </p>

          <p className="mt-5 max-w-xl text-lg leading-relaxed text-muted-foreground sm:text-xl">
            {PITCH}
          </p>

          <div className="mt-10 flex flex-wrap items-center gap-3">
            <MagneticCv />
            <a
              href="#projects"
              className={`${CTA_BASE} glass text-foreground hover:bg-black/[.05] dark:hover:bg-white/[.08]`}
            >
              View work
              <span aria-hidden="true" className="transition-transform group-hover:translate-x-0.5">→</span>
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
