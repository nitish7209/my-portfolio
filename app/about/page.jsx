// app/about/page.jsx
import { AboutRoute } from "../../components/RoutePages";
import { ROUTES, pageMetadata } from "../../lib/site";

export const metadata = pageMetadata({
  title:       "About",
  description: ROUTES.about.desc,
  path:        ROUTES.about.path,
});

export default function Page() {
  return <AboutRoute />;
}
