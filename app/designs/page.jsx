// app/designs/page.jsx
import { DesignsRoute } from "../../components/RoutePages";
import { preconnect } from "react-dom";
import { ROUTES, pageMetadata } from "../../lib/site";

export const metadata = pageMetadata({
  title:       "Designs",
  description: ROUTES.designs.desc,
  path:        ROUTES.designs.path,
});

export default function Page() {
  // Design images are served from the old portfolio's image optimizer.
  preconnect("https://portfolio-eight-swart-55.vercel.app");
  return <DesignsRoute />;
}
