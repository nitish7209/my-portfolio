"use client";
// app/page.jsx — Home route: assembles all home sections.
import { useSite } from "../components/SiteShell";

import Hero          from "../components/Hero";
import MarqueeBand   from "../components/MarqueeBand";
import Experience    from "../components/Experience";
import ProjectsBento from "../components/ProjectsBento";
import SkillsGrid    from "../components/SkillsGrid";
// Temporary mount of the 3D cluster (Task 5); Task 6 moves it into the new hero.
import HeroCanvas    from "../components/three/HeroCanvas";

export default function Home() {
  const { t, dark } = useSite();
  return (
    <>
      <HeroCanvas className="mt-16 h-[62vh] min-h-[360px] w-full" />
      <Hero          t={t} />
      <MarqueeBand   t={t} />
      <Experience    t={t} dark={dark} />
      <ProjectsBento t={t} dark={dark} />
      <SkillsGrid    t={t} dark={dark} />
    </>
  );
}
