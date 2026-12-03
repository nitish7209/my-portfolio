function mulberry32(a) {
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function createCluster({ nodes = 5, podsPerNode = 4, seed = 7 } = {}) {
  const rnd = mulberry32(seed);
  const ns = [];
  for (let i = 0; i < nodes; i++) {
    const a = (i / nodes) * Math.PI * 2;
    ns.push({
      id: `n${i}`,
      position: [Math.cos(a) * 3, (rnd() * 2 - 1) * 0.6, Math.sin(a) * 3],
    });
  }
  const pods = [];
  ns.forEach((n, i) => {
    for (let j = 0; j < podsPerNode; j++) {
      pods.push({
        id: `p${i}-${j}`,
        nodeId: n.id,
        angle: (j / podsPerNode) * Math.PI * 2 + rnd() * 0.5,
        radius: 0.6 + rnd() * 0.3,
        status: "running",
      });
    }
  });
  const edges = [];
  const seen = new Set();
  const add = (a, b) => {
    if (a === b) return;
    const k = [a, b].sort().join("|");
    if (seen.has(k)) return;
    seen.add(k);
    edges.push([a, b]);
  };
  for (let i = 0; i < nodes; i++) add(ns[i].id, ns[(i + 1) % nodes].id);
  for (let i = 2; i < nodes - 1; i++) add(ns[0].id, ns[i].id);
  return { nodes: ns, pods, edges };
}

export function stepHealth(
  pods,
  { now, failEvery = 6000, healAfter = 1800, rand = Math.random }
) {
  const next = pods.map((p) => {
    const since = p.since ?? 0;
    if (p.status === "failing" && now - since >= healAfter)
      return { ...p, status: "healing", since: now };
    if (p.status === "healing" && now - since >= 600)
      return { ...p, status: "running", since: now };
    return { ...p };
  });
  if (!next.length || next.some((p) => p.status !== "running")) return next;
  const last = Math.max(...next.map((p) => p.since ?? 0));
  if (now - last >= failEvery) {
    const i = Math.min(next.length - 1, Math.floor(rand() * next.length));
    next[i] = { ...next[i], status: "failing", since: now };
  }
  return next;
}
