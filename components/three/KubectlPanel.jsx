// Decorative `kubectl get pods -w` terminal beside the hero cluster. The live
// scene appends lines as pods crash and get replaced; without the scene it
// shows the seeded initial listing. Tiny, no three.js: safe in the initial
// bundle.
import { seedEvents } from "../../lib/podEvents";

export const KUBECTL_LINES = 6;
export const SEED_LINES = seedEvents(4).map((e, i) => ({ ...e, key: `seed-${i}` }));

const TONE = {
  Running: "text-accent-live",
  ContainerCreating: "text-flow",
  CrashLoopBackOff: "text-rose-600 dark:text-rose-500",
  Terminating: "text-rose-600/80 dark:text-rose-500/80",
};

const ROW = "grid grid-cols-[15ch_19ch_1fr] gap-x-2 whitespace-nowrap";

export default function KubectlPanel({ events = SEED_LINES, className = "" }) {
  const lines = events.slice(-KUBECTL_LINES);
  return (
    <div
      aria-hidden="true"
      aria-live="off"
      className={`select-none rounded-lg border border-black/10 bg-white/75 backdrop-blur-xl dark:bg-zinc-950/70 font-mono text-[11px] leading-[1.6] shadow-[0_12px_40px_-12px_rgba(0,0,0,0.35)] dark:border-white/10 ${className}`}
    >
      <div className="flex items-center gap-1.5 border-b border-black/10 px-3 py-2 dark:border-white/10">
        <span className="size-2 rounded-full bg-black/15 dark:bg-white/15" />
        <span className="size-2 rounded-full bg-black/15 dark:bg-white/15" />
        <span className="size-2 rounded-full bg-black/15 dark:bg-white/15" />
        <span className="ml-2 text-muted-foreground">
          <span className="text-accent-live">$</span> kubectl get pods -w
        </span>
      </div>
      <div className="px-3 py-2">
        <div className={`${ROW} text-muted-foreground/80`}>
          <span>NAME</span>
          <span>STATUS</span>
          <span className="text-right">AGE</span>
        </div>
        {lines.map((e) => (
          <div key={e.key} className={ROW}>
            <span className="text-foreground/90">{e.name}</span>
            <span className={TONE[e.status] ?? "text-foreground"}>{e.status}</span>
            <span className="text-right text-muted-foreground">{e.age}</span>
          </div>
        ))}
        {/* keep the panel height fixed while lines accumulate */}
        {Array.from({ length: KUBECTL_LINES - lines.length }, (_, i) => (
          <div key={`pad-${i}`} className={ROW}>
            {i === 0 ? <span className="inline-block h-[1.1em] w-[0.55em] translate-y-[0.2em] animate-pulse bg-flow/70" /> : <span>&nbsp;</span>}
          </div>
        ))}
      </div>
    </div>
  );
}
