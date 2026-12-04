// app/page.jsx — Home route: assembles all home sections. Each section is
// its own client component; this file stays a server component.
import Hero               from "../components/home/Hero";
import MetricsBand        from "../components/home/MetricsBand";
import ExperienceTimeline from "../components/home/ExperienceTimeline";
import FeaturedProjects   from "../components/home/FeaturedProjects";
import StackSection       from "../components/home/StackSection";
import ContactCTA         from "../components/home/ContactCTA";
import { PipelineProvider } from "../components/home/PipelineRail";

export default function Home() {
  return (
    <PipelineProvider>
      <Hero />
      <MetricsBand />
      <ExperienceTimeline />
      <FeaturedProjects />
      <StackSection />
      <ContactCTA />
    </PipelineProvider>
  );
}
