// app/projects/page.jsx
import { ProjectsRoute } from "../../components/RoutePages";
import { ROUTES, pageMetadata } from "../../lib/site";

export const metadata = pageMetadata({
  title:       "Projects",
  description: ROUTES.projects.desc,
  path:        ROUTES.projects.path,
});

export default function Page() {
  return <ProjectsRoute />;
}
