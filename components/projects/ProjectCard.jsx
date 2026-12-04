"use client";
// ProjectCard: one glass card per project. `variant="featured"` is the large
// card in the home page's featured section (index numeral + BorderBeam);
// `variant="grid"` is the compact card the /projects page reuses.
// Equal heights: the card is a full-height flex column, the description is
// clamped, tags stay on one line ("+N" for the rest) and links sit at the
// bottom with mt-auto.
import Link from "next/link";
import GlassCard from "../ui/glass-card";
import BorderBeam from "../ui/border-beam";
import { fitTags } from "../../lib/tags";

const CATEGORY = { devops: "DevOps", fullstack: "Full-stack", opensource: "Open source", freelance: "Freelance" };

const LINK = "inline-flex items-center gap-1.5 rounded-sm text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-flow";

export default function ProjectCard({ project, variant = "grid", className = "", headingLevel = 3 }) {
  // h2 on /projects (straight under the h1), h3 under a section h2 elsewhere
  const Heading = headingLevel === 2 ? "h2" : "h3";
  const featured = variant === "featured";
  const { shown, more } = fitTags(project.tags, { budget: featured ? 42 : 34, max: 5 });
  const index = featured && project.featured ? String(project.featured).padStart(2, "0") : null;

  return (
    <GlassCard
      as="article"
      className={`group flex h-full min-w-0 flex-col overflow-hidden ${featured ? "p-7 sm:p-8" : "p-6"} ${className}`}
    >
      {featured && <BorderBeam duration={10} size={120} />}
      {index && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -right-2 -top-6 select-none font-mono text-[9rem] font-medium leading-none tracking-tighter text-foreground/[.04] transition-colors duration-500 group-hover:text-foreground/[.07]"
        >
          {index}
        </span>
      )}

      <p className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-wider text-muted-foreground">
        {index && <span className="text-flow-ink">{index}</span>}
        {index && <span aria-hidden="true">/</span>}
        <span>{CATEGORY[project.category] ?? project.category}</span>
        <span aria-hidden="true">·</span>
        <span>{project.year}</span>
      </p>

      <Heading className={`mt-4 font-medium tracking-[-0.03em] ${featured ? "text-3xl sm:text-[2.125rem] leading-[1.05]" : "text-xl"}`}>
        {project.title}
      </Heading>

      <p className={`mt-3 leading-relaxed text-muted-foreground ${featured ? "line-clamp-4 text-base" : "line-clamp-3 text-sm"}`}>
        {project.desc}
      </p>

      {/* Footer pinned to the bottom so every card in a row lines up. */}
      <div className="mt-auto pt-6">
        <ul className="flex flex-nowrap gap-1.5 overflow-hidden" aria-label="Tech stack">
          {shown.map(tag => (
            <li key={tag} className="skill-chip shrink-0 whitespace-nowrap rounded-md px-2 py-0.5 font-mono text-[11px] text-foreground/80">
              {tag}
            </li>
          ))}
          {more > 0 && (
            <li className="shrink-0 whitespace-nowrap rounded-md px-1.5 py-0.5 font-mono text-[11px] text-muted-foreground" title={project.tags.slice(shown.length).join(", ")}>
              +{more}
            </li>
          )}
        </ul>

        <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-border/60 pt-5">
          {project.live && (
            <a href={project.live} target="_blank" rel="noopener noreferrer" className={`${LINK} text-foreground hover:text-live-ink`}>
              <span aria-hidden="true" className="relative flex size-2">
                <span className="absolute inline-flex size-full animate-ping rounded-full bg-accent-live opacity-50" />
                <span className="relative inline-flex size-2 rounded-full bg-accent-live" />
              </span>
              {project.linkLabel ?? "Visit website"}
            </a>
          )}
          {project.repo && (
            <a href={project.repo} target="_blank" rel="noopener noreferrer" className={`${LINK} text-muted-foreground hover:text-foreground`}>
              <svg aria-hidden="true" viewBox="0 0 16 16" width="14" height="14" fill="currentColor">
                <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z" />
              </svg>
              Source
            </a>
          )}
          {project.caseStudy && (
            // prefetch off: the case-study route is generated by the /projects
            // page task; no need to fetch it on every home-page view.
            <Link href={`/projects/${project.slug}`} prefetch={false} className={`${LINK} text-flow-ink hover:text-foreground`}>
              Read case study <span aria-hidden="true" className="transition-transform group-hover:translate-x-0.5">→</span>
            </Link>
          )}
        </div>
      </div>
    </GlassCard>
  );
}
