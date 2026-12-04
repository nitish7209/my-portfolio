import { it, expect } from "vitest";
import { createCluster, stepHealth } from "../lib/cluster";
import { alertFor, restartsFor, ALERT_HOLD_MS } from "../lib/alerts";

// Same deterministic walk as tests/cluster.test.js.
function walk() {
  const c = createCluster({});
  let pods = c.pods.map(p => ({ ...p, since: 0 }));
  let alert = null;
  const at = {};
  const step = (now, r) => {
    pods = stepHealth(pods, { now, rand: () => r });
    alert = alertFor(pods, alert, now);
    at[now] = { pods, alert };
  };
  step(5900, 0);
  step(6000, 0);
  step(6500, 0.5);
  step(7800, 0.5);
  step(8400, 0.5);
  step(9300, 0.5);
  step(10000, 0.5);
  step(11799, 0.5);
  step(11800, 0.5);
  return at;
}

it("no alert while all pods are running", () => {
  const c = createCluster({});
  expect(alertFor(c.pods.map(p => ({ ...p, since: 0 })), null, 1000)).toBeNull();
  expect(walk()[5900].alert).toBeNull();
});

it("fires at the crash with the old pod name and its node", () => {
  const { pods, alert } = walk()[6000];
  const crashed = pods.find(p => p.status === "crashing");
  expect(alert).toMatchObject({
    state: "firing",
    alertname: "KubePodCrashLooping",
    pod: crashed.name,
    node: crashed.nodeId,
    since: 6000,
  });
});

it("keeps firing while the pod is evicted and recreated", () => {
  const at = walk();
  const name = at[6000].alert.pod;
  for (const t of [6500, 7800, 8400]) {
    expect(at[t].alert.state).toBe("firing");
    expect(at[t].alert.pod).toBe(name);
  }
  // the replacement is creating under a new name, the alert keeps the old one
  expect(at[8400].pods.some(p => p.name === name)).toBe(false);
});

it("resolves when the replacement pod is Running", () => {
  const at = walk();
  expect(at[9300].alert).toMatchObject({ state: "resolved", pod: at[6000].alert.pod, since: 9300 });
  expect(at[11799].alert.state).toBe("resolved");
});

it("clears once resolved has lasted 2500 ms", () => {
  expect(ALERT_HOLD_MS).toBe(2500);
  expect(walk()[11800].alert).toBeNull();
});

it("returns the same object when nothing changed", () => {
  const at = walk();
  expect(at[6500].alert).toBe(at[6000].alert);
});

it("restarts are deterministic and between 3 and 9", () => {
  const at = walk();
  expect(at[6000].alert.restarts).toBe(restartsFor(at[6000].alert.pod));
  const c = createCluster({});
  const seen = new Set();
  for (const p of c.pods) {
    const r = restartsFor(p.name);
    expect(r).toBe(restartsFor(p.name));
    expect(r).toBeGreaterThanOrEqual(3);
    expect(r).toBeLessThanOrEqual(9);
    seen.add(r);
  }
  expect(seen.size).toBeGreaterThan(1);
});

it("only one alert exists at a time", () => {
  let pods = createCluster({}).pods.map(p => ({ ...p, since: 0 }));
  let alert = null;
  let r = 0.37;
  for (let now = 0; now < 60000; now += 250) {
    const prev = alert;
    pods = stepHealth(pods, { now, rand: () => (r = (r * 9301 + 0.49297) % 1) });
    alert = alertFor(pods, alert, now);
    if (prev && alert && prev.state === "firing") expect(alert.pod).toBe(prev.pod);
    if (alert?.state === "firing") {
      const live = pods.find(p => p.id === alert.podId);
      expect(live.nodeId).toBe(alert.node);
    }
  }
});

it("resolves even if the replacement pod got the same name", () => {
  const c = createCluster({});
  const pods = c.pods.map(p => ({ ...p, since: 0 }));
  const crashing = pods.map((p, i) => (i === 0 ? { ...p, status: "crashing", since: 6000 } : p));
  const firing = alertFor(crashing, null, 6000);
  expect(firing.state).toBe("firing");
  // fallback rename in stepHealth can reuse the name; Running alone resolves
  const back = pods.map((p, i) => (i === 0 ? { ...p, status: "running", since: 9300 } : p));
  expect(back[0].name).toBe(firing.pod);
  expect(alertFor(back, firing, 9300)).toMatchObject({ state: "resolved", since: 9300 });
});
