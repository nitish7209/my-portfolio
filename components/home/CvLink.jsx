// CvLink: the primary CTA as a plain download link. This is what the static
// HTML ships; MagneticCvLink wraps it with the magnetic effect after load.
import { RESUME } from "../../lib/site";

export const CTA_BASE =
  "group inline-flex h-12 items-center gap-2 rounded-full px-6 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-flow";

export default function CvLink() {
  return (
    <a
      href={RESUME.file}
      download
      className={`${CTA_BASE} bg-foreground text-background hover:bg-foreground/90`}
    >
      {`Download ${RESUME.label}`}
      <svg aria-hidden="true" viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className="transition-transform group-hover:translate-y-0.5">
        <path d="M8 2.5v8M4.5 7 8 10.5 11.5 7M3 13.5h10" />
      </svg>
    </a>
  );
}
