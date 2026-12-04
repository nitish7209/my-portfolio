"use client";
// Closing CTA: huge heading, email with copy-to-clipboard, the CV download,
// LinkedIn / GitHub and the location line, on one large glass panel.
import { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import SplitText from "../motion/SplitText";
import GlassCard from "../ui/glass-card";
import CvLink, { CTA_BASE } from "./CvLink";
import { SITE } from "../../lib/site";

// Same pattern as the hero: plain link in the static HTML, magnetic after load.
const PlainCv = () => <div className="inline-block"><CvLink /></div>;
const MagneticCv = dynamic(() => import("./MagneticCvLink"), { ssr: false, loading: PlainCv });

const SOCIAL = [
  {
    label: "LinkedIn",
    href: SITE.linkedin,
    path: "M13.6 13.6h-2.37V9.89c0-.89-.02-2.03-1.24-2.03-1.24 0-1.43.97-1.43 1.96v3.78H6.19V6h2.27v1.04h.03c.32-.6 1.09-1.23 2.24-1.23 2.4 0 2.84 1.58 2.84 3.63v4.16zM3.5 4.96a1.37 1.37 0 110-2.75 1.37 1.37 0 010 2.75zM4.69 13.6H2.31V6h2.38v7.6zM14.78 0H1.22C.55 0 0 .52 0 1.16v13.68C0 15.48.55 16 1.22 16h13.56c.67 0 1.22-.52 1.22-1.16V1.16C16 .52 15.45 0 14.78 0z",
  },
  {
    label: "GitHub",
    href: SITE.github,
    path: "M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z",
  },
];

function CopyEmail() {
  const [state, setState] = useState("idle"); // idle | copied | failed
  const timer = useRef(null);
  useEffect(() => () => clearTimeout(timer.current), []);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(SITE.email);
      setState("copied");
    } catch {
      setState("failed");
    }
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setState("idle"), 1500);
  };

  return (
    <button
      type="button"
      onClick={copy}
      className="skill-chip inline-flex h-9 items-center gap-1.5 rounded-full px-3.5 font-mono text-xs text-foreground/85 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-flow"
    >
      <span aria-hidden="true" className={state === "copied" ? "text-accent-live" : undefined}>{state === "copied" ? "✓" : "⧉"}</span>
      <span aria-live="polite">{state === "copied" ? "Copied" : state === "failed" ? "Copy failed" : "Copy"}</span>
    </button>
  );
}

export default function ContactCTA() {
  return (
    <section id="contact" className="relative isolate overflow-hidden px-4 py-24 sm:px-6 lg:py-32">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute left-1/2 top-1/2 h-[34rem] w-[60rem] max-w-[140vw] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(closest-side,color-mix(in_oklab,var(--accent-live)_12%,transparent),transparent)]" />
      </div>

      <div className="mx-auto max-w-6xl">
        <GlassCard className="flex flex-col p-7 sm:p-12 lg:p-16">
          <p className="font-mono text-xs text-muted-foreground">
            <span className="text-accent-live">$</span> kubectl apply -f <span className="text-flow">hire-nitish.yaml</span>
          </p>

          <SplitText
            as="h2"
            className="mt-8 max-w-5xl text-[clamp(2.75rem,8.5vw,7.5rem)] font-medium leading-[0.92] tracking-[-0.05em]"
          >
            {"Let's ship something reliable."}
          </SplitText>

          <div className="mt-12 flex flex-wrap items-center gap-3">
            <a
              href={`mailto:${SITE.email}`}
              className="min-w-0 break-all text-lg font-medium tracking-[-0.02em] underline decoration-border decoration-1 underline-offset-[6px] transition-colors hover:decoration-accent-live sm:text-2xl"
            >
              {SITE.email}
            </a>
            <CopyEmail />
          </div>

          <div className="mt-10 flex flex-wrap items-center gap-3">
            <MagneticCv />
            {SOCIAL.map(s => (
              <a
                key={s.label}
                href={s.href}
                target="_blank"
                rel="noopener noreferrer"
                className={`${CTA_BASE} glass text-foreground hover:bg-black/[.05] dark:hover:bg-white/[.08]`}
              >
                <svg aria-hidden="true" viewBox="0 0 16 16" width="16" height="16" fill="currentColor"><path d={s.path} /></svg>
                {s.label}
              </a>
            ))}
          </div>

          <p className="mt-12 flex items-center gap-2 border-t border-border/60 pt-6 font-mono text-xs text-muted-foreground">
            <span aria-hidden="true" className="size-1.5 rounded-full bg-accent-live" />
            {SITE.location}
          </p>
        </GlassCard>
      </div>
    </section>
  );
}
