// Adapted from Magic UI Border Beam (as featured in Skiper UI / Motion Primitives
// collections) — https://magicui.design/docs/components/border-beam
// CSS-only: a gradient dot travels the border via offset-path.
// No cn()/tailwind-merge: this ships on the home page.

export default function BorderBeam({ duration = 8, size = 80, className }) {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 rounded-[inherit] border border-transparent [mask-clip:padding-box,border-box] [mask-composite:intersect] [mask-image:linear-gradient(transparent,transparent),linear-gradient(#000,#000)]"
    >
      <div
        className={`border-beam absolute aspect-square bg-gradient-to-l from-accent-live via-flow to-transparent ${className ?? ""}`}
        style={{ width: size, offsetPath: `rect(0 auto auto 0 round ${size}px)`, "--beam-duration": `${duration}s` }}
      />
    </div>
  );
}
