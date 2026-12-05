// lib/site.js
// Site-wide identity used by metadata, JSON-LD, sitemap, robots and llms.txt.

// Netlify exposes the primary site URL as `URL` at build time.
// Set NEXT_PUBLIC_SITE_URL to override it (e.g. for a custom domain).
export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL ||
  process.env.URL ||
  "http://localhost:3000"
).replace(/\/$/, "");

export const SITE = {
  name:        "Nitish Kumar",
  jobTitle:    "DevOps Engineer",
  description:
    "Portfolio of Nitish Kumar — DevOps Engineer building Kubernetes platforms, GitOps pipelines and cost-efficient cloud infrastructure.",
  email:       "nitish.kumar.cs57@gmail.com",
  location:    "Dhanbad, India · open to remote / Bengaluru",
  phone:       "+917294002072",
  linkedin:    "https://www.linkedin.com/in/nitishkweb/",
  github:      "https://github.com/nitish7209",
};

// Route map shared by NavBar, sitemap and llms.txt.
export const ROUTES = {
  home:     { path: "/",         label: "Home",     desc: "Overview, experience, featured projects and skills." },
  about:    { path: "/about",    label: "About",    desc: "Background, quick facts and contact details." },
  projects: { path: "/projects", label: "Projects", desc: "Full list of web and DevOps projects with live links." },
  designs:  { path: "/designs",  label: "Designs",  desc: "UI/UX, motion and graphic design work." },
};

// Per-route metadata. Next merges metadata shallowly, so a page that sets
// `openGraph` or `twitter` replaces the root's object: rebuild both in full
// here (siteName, type, card) instead of setting a partial override.
// Social preview card (1200×630) used by every route.
export const OG_IMAGE = { url: "/og.png", width: 1200, height: 630, alt: "Nitish Kumar, DevOps Engineer: isometric Kubernetes cluster" };

export function pageMetadata({ title, description, path, type = "website" }) {
  const full = `${title} — ${SITE.name}`;
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph:  { type, url: path, siteName: SITE.name, title: full, description, images: [OG_IMAGE] },
    twitter:    { card: "summary_large_image", title: full, description, images: [OG_IMAGE.url] },
  };
}

export const RESUME = { label: "DevOps CV", file: "/resume/Nitish_Kumar_DevOps_CV.pdf" };
