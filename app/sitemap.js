// app/sitemap.js
import { ROUTES, SITE_URL } from "../lib/site";
import { PROJECTS } from "../lib/data";

export const dynamic = "force-static";

export default function sitemap() {
  const pages = Object.values(ROUTES).map(r => ({
    url:             `${SITE_URL}${r.path === "/" ? "" : r.path}`,
    lastModified:    new Date(),
    changeFrequency: "monthly",
    priority:        r.path === "/" ? 1 : 0.8,
  }));
  const caseStudies = PROJECTS.filter(p => p.caseStudy).map(p => ({
    url:             `${SITE_URL}${ROUTES.projects.path}/${p.slug}`,
    lastModified:    new Date(),
    changeFrequency: "monthly",
    priority:        0.7,
  }));
  return [...pages, ...caseStudies];
}
