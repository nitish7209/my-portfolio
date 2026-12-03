// Simulated Kubernetes cluster for the hero scene: one control-plane, an
// ingress and worker nodes whose pods sit in fixed slots. Pure and seeded, so
// the static poster, the kubectl panel's seeded lines and the live scene all
// start from the same cluster.

function mulberry32(a) {
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Kubernetes' own random-suffix alphabet (no vowels, no 0/1/3).
const SUFFIX = "bcdfghjklmnpqrstvwxz2456789";
const DEPLOYMENTS = ["api", "web", "worker", "auth"];
const DAY = 86_400_000;

const pick = (rand, s) => s[Math.min(s.length - 1, Math.floor(rand() * s.length))];
const suffix = (rand) => pick(rand, SUFFIX) + pick(rand, SUFFIX) + pick(rand, SUFFIX);
const prefixOf = (name) => name.slice(0, name.lastIndexOf("-"));

// World layout (y up, ground at y = 0). The camera looks from the front-right.
const NODE_SPACING = 3.2;
const NODE_SIZE = [2.6, 1.7]; // width (x), depth (z)

export function createCluster({ nodes = 3, slotsPerNode = 6, seed = 7 } = {}) {
  const rnd = mulberry32(seed);
  const deploys = DEPLOYMENTS.map((d) => {
    let h = "";
    for (let i = 0; i < 4; i++) h += pick(rnd, "0123456789abcdef");
    return `${d}-${h}`;
  });

  const ns = [];
  for (let i = 0; i < nodes; i++) {
    ns.push({
      id: `node-${String(i + 1).padStart(2, "0")}`,
      position: [(i - (nodes - 1) / 2) * NODE_SPACING, 0, 1.1],
      size: [...NODE_SIZE],
    });
  }

  const names = new Set();
  const pods = [];
  ns.forEach((n, i) => {
    // Leave one or two slots free so the nodes read as having capacity.
    const count = Math.max(1, slotsPerNode - 1 - (i % 2));
    const order = Array.from({ length: slotsPerNode }, (_, s) => s);
    for (let s = order.length - 1; s > 0; s--) {
      const j = Math.floor(rnd() * (s + 1));
      [order[s], order[j]] = [order[j], order[s]];
    }
    order
      .slice(0, count)
      .sort((a, b) => a - b)
      .forEach((slot) => {
        const deploy = pick(rnd, deploys);
        let name;
        do name = `${deploy}-${suffix(rnd)}`;
        while (names.has(name));
        names.add(name);
        pods.push({
          id: `${n.id}/${slot}`,
          nodeId: n.id,
          slot,
          name,
          status: "running",
          born: -Math.round((1 + rnd() * 20) * DAY),
        });
      });
  });

  const controlPlane = { id: "control-plane", position: [0, 0, -2.6] };
  const ingress = { id: "ingress", position: [-4.6, 0, -2.6] };
  // GitOps: Argo CD sits behind-right of the control-plane and syncs into it.
  const argocd = { id: "argocd", position: [3.8, 0, -3.0] };
  // Observability row in front of the nodes: Prometheus/Grafana scrape every
  // node, alerts flow on to Alertmanager (and from there to Slack).
  const monitoring = { id: "monitoring", position: [-1.4, 0, 3.8] };
  const alertmanager = { id: "alertmanager", position: [2.6, 0, 3.8] };
  const edges = [
    [ingress.id, controlPlane.id],
    [argocd.id, controlPlane.id],
    ...ns.map((n) => [controlPlane.id, n.id]),
    [monitoring.id, alertmanager.id],
  ];
  const scrapes = ns.map((n) => [n.id, monitoring.id]);
  return { controlPlane, ingress, argocd, monitoring, alertmanager, nodes: ns, pods, edges, scrapes };
}

export const PHASE_MS = { evicted: 600, creating: 900 };

// running -> crashing (healAfter) -> evicted (600 ms) -> creating (900 ms) ->
// running. At most one pod is out of "running"; a new failure starts
// failEvery ms after the last status change.
export function stepHealth(
  pods,
  { now, failEvery = 6000, healAfter = 1800, rand = Math.random }
) {
  const next = pods.map((p) => {
    const since = p.since ?? 0;
    if (p.status === "crashing" && now - since >= healAfter)
      return { ...p, status: "evicted", since: now };
    if (p.status === "evicted" && now - since >= PHASE_MS.evicted) {
      let name = `${prefixOf(p.name)}-${suffix(rand)}`;
      if (name === p.name) name = `${prefixOf(p.name)}-${suffix(() => 0)}`;
      return { ...p, status: "creating", name, born: now, since: now };
    }
    if (p.status === "creating" && now - since >= PHASE_MS.creating)
      return { ...p, status: "running", since: now };
    return { ...p };
  });
  if (!next.length || next.some((p) => p.status !== "running")) return next;
  const last = Math.max(...next.map((p) => p.since ?? 0));
  if (now - last >= failEvery) {
    const i = Math.min(next.length - 1, Math.floor(rand() * next.length));
    next[i] = { ...next[i], status: "crashing", since: now };
  }
  return next;
}
