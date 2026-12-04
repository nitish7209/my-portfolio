// Shared section header: mono "// eyebrow", a SplitText heading and an
// optional aside (e.g. a link) aligned to the baseline on wide screens.
import SplitText from "../motion/SplitText";

export default function SectionHeading({ eyebrow, title, children, className = "" }) {
  return (
    <div className={`flex flex-col gap-6 md:flex-row md:items-end md:justify-between ${className}`}>
      <div className="max-w-3xl">
        <p className="mb-4 font-mono text-xs text-flow-ink">{`// ${eyebrow}`}</p>
        <SplitText
          as="h2"
          className="text-[clamp(2.25rem,5.5vw,4.5rem)] font-medium leading-[0.95] tracking-[-0.045em]"
        >
          {title}
        </SplitText>
      </div>
      {children}
    </div>
  );
}
