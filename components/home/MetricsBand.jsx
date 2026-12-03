// Proof band under the hero: four glass tiles, each a counted metric, what it
// measures and where it came from.
import Counter from "../motion/Counter";
import { METRICS } from "../../lib/data";

export default function MetricsBand() {
  return (
    <section aria-label="Impact metrics" className="relative px-4 pb-20 sm:px-6">
      <ul className="mx-auto grid max-w-6xl grid-cols-2 gap-3 lg:grid-cols-4">
        {METRICS.map(m => (
          <li key={m.label} className="glass flex flex-col rounded-2xl p-5 sm:p-6">
            {/* A range ("50–60%") would read as "50–25%" mid-count, so ranges
                show their final text without counting. */}
            <Counter
              value={m.prefix ? undefined : m.value}
              prefix={m.prefix}
              suffix={m.suffix}
              display={m.display}
              className="text-4xl font-medium tracking-[-0.04em] tabular-nums sm:text-5xl"
            />
            <span className="mt-3 text-sm leading-snug text-foreground/85">{m.label}</span>
            <span className="mt-auto pt-4 font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
              src: {m.source}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
