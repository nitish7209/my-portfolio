// app/llms.txt/route.js
// Markdown summary of the whole portfolio for LLMs and AI agents
// (https://llmstxt.org). Generated from lib/data.js so it never drifts.
import { EXPERIENCE, PROJECTS, METRICS, SKILL_ICONS, SKILL_GROUPS } from "../../lib/data";
import { RESUME, ROUTES, SITE, SITE_URL } from "../../lib/site";

export const dynamic = "force-static";

export function GET() {
  const pages = Object.values(ROUTES)
    .map(r => `- [${r.label}](${SITE_URL}${r.path}): ${r.desc}`)
    .join("\n");

  const experience = EXPERIENCE
    .map(e => `- **${e.role}** — ${e.company} (${e.period}, ${e.type})\n${e.points.map(p => `  - ${p}`).join("\n")}`)
    .join("\n");

  const projects = PROJECTS
    .map(p => {
      const link = p.live ? `[${p.title}](${p.live})` : p.repo ? `[${p.title}](${p.repo})` : p.title;
      const study = p.caseStudy ? ` [Case study](${SITE_URL}${ROUTES.projects.path}/${p.slug})` : "";
      return `- ${link} (${p.year}): ${p.desc} Tech: ${p.tags.join(", ")}.${study}`;
    })
    .join("\n");

  const highlights = METRICS
    .map(m => `- ${m.display} — ${m.label} (${m.source})`)
    .join("\n");

  const skills = SKILL_GROUPS
    .map(g => `- ${g.label}: ${SKILL_ICONS.filter(s => s.group === g.id).map(s => s.name).join(", ")}`)
    .join("\n");

  const resume = `- [${RESUME.label} (PDF)](${SITE_URL}${RESUME.file})`;

  const body = `# ${SITE.name}

> ${SITE.jobTitle}. ${SITE.description}

## Pages

${pages}

## Contact

- Email: ${SITE.email}
- Location: ${SITE.location}
- Phone: ${SITE.phone}
- [LinkedIn](${SITE.linkedin})
- [GitHub](${SITE.github})

## Highlights

${highlights}

## Experience

${experience}

## Projects

${projects}

## Skills

${skills}

## Resume

${resume}
`;

  return new Response(body, {
    headers: { "Content-Type": "text/markdown; charset=utf-8" },
  });
}
