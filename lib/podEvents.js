// Turns pod snapshots into `kubectl get pods -w` lines. Pure; tiny enough to
// ship in the initial bundle (KubectlPanel's seeded lines use it).
import { createCluster } from "./cluster.js";

export const KUBECTL_STATUS = {
  running: "Running",
  crashing: "CrashLoopBackOff",
  evicted: "Terminating",
  creating: "ContainerCreating",
};

export function formatAge(ms) {
  const s = Math.max(0, Math.round(ms / 1000));
  if (s < 120) return `${s}s`;
  const m = Math.floor(s / 60);
  if (m < 120) return `${m}m`;
  const h = Math.floor(m / 60);
  if (h < 48) return `${h}h`;
  return `${Math.floor(h / 24)}d`;
}

const line = (p, now) => ({
  name: p.name,
  status: KUBECTL_STATUS[p.status] ?? "Running",
  age: formatAge(now - (p.born ?? now)),
});

export function podEvents(prevPods, nextPods, now) {
  const before = new Map(prevPods.map((p) => [p.id, p.status]));
  const out = [];
  for (const p of nextPods) if (before.get(p.id) !== p.status) out.push(line(p, now));
  return out;
}

// The initial listing `kubectl get pods -w` prints: one pod from each node
// first, so the seeded lines span the cluster. Same output on server and client.
export function seedEvents(count = 4, cluster = createCluster()) {
  const byNode = cluster.nodes.map((n) => cluster.pods.filter((p) => p.nodeId === n.id));
  const picked = [];
  for (let r = 0; picked.length < count && r < 99; r++)
    for (const list of byNode) if (list[r] && picked.length < count) picked.push(list[r]);
  return picked.map((p) => line(p, 0));
}
