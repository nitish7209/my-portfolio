"use client";
// components/RoutePages.jsx
// Client bridges so the server route files can export metadata while the
// page bodies stay client components.
import { AboutPage }    from "../app-pages/AboutPage";
import { ProjectsPage } from "../app-pages/ProjectsPage";
import { DesignsPage }  from "../app-pages/DesignsPage";

export function AboutRoute()    { return <AboutPage />; }
export function ProjectsRoute() { return <ProjectsPage />; }
export function DesignsRoute()  { return <DesignsPage />; }
