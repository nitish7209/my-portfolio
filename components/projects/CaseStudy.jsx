// CaseStudy: /projects/[slug] body, rendered from a project's `caseStudy`
// data ({ problem, architecture[], did[], outcome }). Hero, then four glass
// sections; Architecture is a vertical flow of labelled step boxes joined by
// cyan arrow connectors, revealed step by step (content stays visible in the
// static HTML; Reveal only hides it once GSAP has loaded).
import Link from "next/link";
import GlassCard from "../ui/glass-card";
import Reveal from "../motion/Reveal";
import SplitText from "../motion/SplitText";
import { PROJECT_CATEGORIES } from "../../lib/data";

const LINK = "inline-flex items-center gap-2 rounded-sm text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-flow";
const BACK = `${LINK} font-mono text-xs text-muted-foreground hover:text-foreground`;

// reveal={false}: the section is a plain wrapper, for content that owns its
// own Reveal (Reveal's [data-reveal] query would otherwise also catch nested
// items, and two Reveals would tween the same elements).
function Section({ eyebrow, title, reveal = true, children }) {
  const Wrapper = reveal ? Reveal : "section";
  const wrapperProps = reveal ? { as: "section" } : {};
  return (
    <Wrapper {...wrapperProps} aria-label={title}>
      <GlassCard className="p-6 sm:p-8">
        <p className="font-mono text-xs text-flow-ink">{`// ${eyebrow}`}</p>
        <h2 className="mt-2 text-2xl font-medium tracking-[-0.03em]">{title}</h2>
        <div className="mt-5">{children}</div>
      </GlassCard>
    </Wrapper>
  );
}

// Splits "Name: detail" into a bold component name and its detail; other
// steps render as one line. Uses the data's own wording only.
function stepParts(step) {
  const i = step.indexOf(": ");
  return i > 0 && i < 40 ? [step.slice(0, i), step.slice(i + 2)] : [null, step];
}

function ArchitectureFlow({ steps }) {
  return (
    <Reveal as="ol" stagger={0.12} className="flex flex-col" aria-label="Architecture, top to bottom">
      {steps.map((step, i) => {
        const [name, detail] = stepParts(step);
        return (
          <li key={step} data-reveal className="flex flex-col items-stretch">
            {i > 0 && (
              <span aria-hidden="true" className="flex h-9 justify-center text-flow-ink">
                <svg viewBox="0 0 12 36" width="12" height="36" fill="none" stroke="currentColor" strokeWidth="1.5">
                  <path d="M6 0v32" strokeDasharray="3 3" />
                  <path d="M1.5 28 6 34l4.5-6" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </span>
            )}
            <div className="flex items-start gap-4 rounded-xl border border-flow/30 bg-flow/[.04] px-4 py-3.5 sm:px-5">
              <span className="mt-0.5 shrink-0 rounded-md border border-flow/40 px-1.5 py-0.5 font-mono text-[11px] text-flow-ink">
                {String(i + 1).padStart(2, "0")}
              </span>
              <p className="min-w-0 text-sm leading-relaxed text-foreground/90 sm:text-[0.9375rem]">
                {name && <strong className="font-medium text-foreground">{name}: </strong>}
                {detail}
              </p>
            </div>
          </li>
        );
      })}
    </Reveal>
  );
}

export default function CaseStudy({ project }) {
  const cs = project.caseStudy;
  const category = PROJECT_CATEGORIES.find(c => c.id === project.category)?.label ?? project.category;

  return (
    <article className="mx-auto max-w-3xl px-4 pb-24 pt-12 sm:px-6 sm:pt-16">
      <Link href="/projects" className={BACK}>
        <span aria-hidden="true">←</span> All projects
      </Link>

      <header className="mt-10">
        <p className="font-mono text-xs uppercase tracking-wider text-muted-foreground">
          <span className="text-flow-ink">case study</span>
          <span aria-hidden="true"> · </span>{category}
          <span aria-hidden="true"> · </span>{project.year}
        </p>
        <SplitText as="h1" className="mt-4 text-[clamp(2.25rem,6vw,4rem)] font-medium leading-[0.95] tracking-[-0.045em]">
          {project.title}
        </SplitText>
        <p className="mt-6 text-base leading-relaxed text-muted-foreground sm:text-lg">{project.desc}</p>

        <ul className="mt-6 flex flex-wrap gap-1.5" aria-label="Tech stack">
          {project.tags.map(tag => (
            <li key={tag} className="skill-chip rounded-md px-2 py-0.5 font-mono text-[11px] text-foreground/80">{tag}</li>
          ))}
        </ul>

        <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-3">
          {project.live && (
            <a href={project.live} target="_blank" rel="noopener noreferrer" className={`${LINK} text-foreground hover:text-live-ink`}>
              <span aria-hidden="true" className="relative flex size-2">
                <span className="absolute inline-flex size-full animate-ping rounded-full bg-accent-live opacity-50" />
                <span className="relative inline-flex size-2 rounded-full bg-accent-live" />
              </span>
              {project.linkLabel ?? "Visit website"} <span aria-hidden="true">↗</span>
            </a>
          )}
          {project.repo && (
            <a href={project.repo} target="_blank" rel="noopener noreferrer" className={`${LINK} text-muted-foreground hover:text-foreground`}>
              <svg aria-hidden="true" viewBox="0 0 16 16" width="14" height="14" fill="currentColor">
                <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z" />
              </svg>
              Source <span aria-hidden="true">↗</span>
            </a>
          )}
        </div>
      </header>

      <div className="mt-14 flex flex-col gap-6">
        <Section eyebrow="problem" title="Problem">
          <p className="leading-relaxed text-muted-foreground">{cs.problem}</p>
        </Section>

        <Section eyebrow="architecture" title="Architecture" reveal={false}>
          <ArchitectureFlow steps={cs.architecture} />
        </Section>

        <Section eyebrow="what i did" title="What I did">
          <ul className="flex flex-col gap-3">
            {cs.did.map(item => (
              <li key={item} className="flex gap-3 leading-relaxed text-muted-foreground">
                <span aria-hidden="true" className="mt-[0.55em] size-1.5 shrink-0 rounded-full bg-flow" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </Section>

        <Section eyebrow="outcome" title="Outcome">
          <p className="leading-relaxed text-foreground/90">{cs.outcome}</p>
        </Section>
      </div>

      <div className="mt-14 border-t border-border/60 pt-8">
        <Link href="/projects" className={BACK}>
          <span aria-hidden="true">←</span> All projects
        </Link>
      </div>
    </article>
  );
}
