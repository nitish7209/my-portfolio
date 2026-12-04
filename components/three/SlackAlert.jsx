// Decorative Slack notification for the hero cluster's alert (lib/alerts.js):
// FIRING when a pod crash-loops, RESOLVED once its replacement is Running.
// Only rendered while the live scene runs (HeroCanvas); slides in with a CSS
// transition (no Motion library). Tiny, no three.js: safe in the initial bundle.

// `alert` is the current alert or null; `last` keeps the content on screen
// while the card slides out; `time` is the wall-clock time it was sent.
export default function SlackAlert({ alert, last, time, className = "" }) {
  const a = alert ?? last;
  const firing = a?.state === "firing";
  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none select-none transition-[transform,opacity] duration-500 ease-out motion-reduce:transition-none ${
        alert ? "translate-x-0 opacity-100" : "translate-x-8 opacity-0"
      } ${className}`}
    >
      {a && (
        <div className="flex overflow-hidden rounded-lg border border-black/10 bg-white/80 text-[11px] leading-[1.45] shadow-[0_12px_40px_-12px_rgba(0,0,0,0.35)] backdrop-blur-xl dark:border-white/10 dark:bg-zinc-950/75">
          <span
            className={`w-1 shrink-0 transition-colors duration-300 motion-reduce:transition-none ${
              firing ? "bg-rose-600 dark:bg-rose-500" : "bg-green-600 dark:bg-accent-live"
            }`}
          />
          <div className="min-w-0 flex-1 px-2.5 py-2">
            <div className="flex items-center gap-1.5 border-b border-black/10 pb-1.5 text-muted-foreground dark:border-white/10">
              {/* eslint-disable-next-line @next/next/no-img-element -- static export, tiny decorative SVG */}
              <img src="/icons/skills/slack.svg" alt="" width={13} height={13} className="size-[13px]" />
              <span className="font-semibold text-foreground/90">Slack</span>
              <span>·</span>
              <span className="font-mono">#prod-alerts</span>
            </div>
            <div className="mt-1.5 flex items-baseline gap-1.5">
              <span className="font-semibold text-foreground">Alertmanager</span>
              <span className="rounded-[3px] bg-black/10 px-1 text-[9px] font-semibold tracking-wide text-muted-foreground dark:bg-white/10">
                APP
              </span>
              <span className="text-muted-foreground">{time}</span>
            </div>
            <div className="mt-0.5 font-mono font-semibold">
              {firing ? (
                <span className="text-rose-600 dark:text-rose-500">🔴 FIRING · {a.alertname}</span>
              ) : (
                <span className="text-green-600 dark:text-accent-live">✅ RESOLVED · {a.alertname}</span>
              )}
            </div>
            {/* wraps before "restarts" rather than ever ellipsizing the count */}
            <div className="font-mono text-[10px] text-foreground/80">
              {a.pod} on {a.node} · <span className="whitespace-nowrap">restarts: {a.restarts}</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
