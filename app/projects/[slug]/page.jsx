// app/projects/[slug]/page.jsx — case-study routes. Only projects with
// `caseStudy` data are generated; any other slug is a 404 (dynamicParams
// false, required for static export).
import { notFound } from "next/navigation";
import CaseStudy from "../../../components/projects/CaseStudy";
import { PROJECTS } from "../../../lib/data";

export const dynamicParams = false;

const bySlug = slug => PROJECTS.find(p => p.slug === slug && p.caseStudy);

export function generateStaticParams() {
  return PROJECTS.filter(p => p.caseStudy).map(p => ({ slug: p.slug }));
}

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const project = bySlug(slug);
  if (!project) return {};
  const title = `${project.title} — case study`;
  const path = `/projects/${project.slug}`;
  return {
    title,
    description: project.desc,
    alternates: { canonical: path },
    openGraph:  { url: path, title: `${title} — Nitish Kumar`, description: project.desc },
  };
}

export default async function Page({ params }) {
  const { slug } = await params;
  const project = bySlug(slug);
  if (!project) notFound();
  return <CaseStudy project={project} />;
}
