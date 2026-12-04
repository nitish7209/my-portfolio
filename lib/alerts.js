// Prometheus-style alert derived from the simulated pods, for the Slack card
// beside the hero cluster. Pure and tiny (no three.js): safe in the initial
// bundle.
//
// firing   when a pod enters CrashLoopBackOff (pod = the crashing pod's name)
// resolved when that slot's replacement pod is Running
// null     once resolved has been shown for ALERT_HOLD_MS
export const ALERT_NAME = "KubePodCrashLooping";
export const ALERT_HOLD_MS = 2500;

// Restart count shown in the alert: a stable hash of the pod name -> 3..9.
export function restartsFor(name) {
  let h = 2166136261;
  for (let i = 0; i < name.length; i++) h = Math.imul(h ^ name.charCodeAt(i), 16777619);
  return 3 + ((h >>> 0) % 7);
}

// Returns prevAlert itself when nothing changed, so callers can compare by
// identity and only re-render on transitions.
export function alertFor(pods, prevAlert, now) {
  if (prevAlert?.state === "firing") {
    const slot = pods.find((p) => p.id === prevAlert.podId);
    // the slot is only Running again once its replacement is up (the
    // fallback rename may even reuse the old name)
    if (!slot || slot.status === "running")
      return { ...prevAlert, state: "resolved", since: now };
    return prevAlert;
  }
  if (prevAlert?.state === "resolved") return now - prevAlert.since >= ALERT_HOLD_MS ? null : prevAlert;
  const crashing = pods.find((p) => p.status === "crashing");
  if (!crashing) return null;
  return {
    state: "firing",
    alertname: ALERT_NAME,
    pod: crashing.name,
    podId: crashing.id,
    node: crashing.nodeId,
    restarts: restartsFor(crashing.name),
    since: crashing.since ?? now,
  };
}
