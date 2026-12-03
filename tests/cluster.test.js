import { it, expect } from "vitest";
import { createCluster, stepHealth } from "../lib/cluster";

const NAME = /^[a-z]+-[0-9a-f]{4}-[a-z0-9]{3}$/;

it("is deterministic", () => expect(createCluster({ seed: 1 })).toEqual(createCluster({ seed: 1 })));
it("different seeds give different pod names", () =>
  expect(createCluster({ seed: 1 }).pods.map(p => p.name)).not.toEqual(createCluster({ seed: 2 }).pods.map(p => p.name)));

it("has a control-plane, an ingress and labelled nodes", () => {
  const c = createCluster({});
  expect(c.controlPlane.id).toBe("control-plane");
  expect(c.controlPlane.position).toHaveLength(3);
  expect(c.ingress.id).toBe("ingress");
  expect(c.ingress.position).toHaveLength(3);
  expect(c.nodes.map(n => n.id)).toEqual(["node-01", "node-02", "node-03"]);
  c.nodes.forEach(n => {
    expect(n.position).toHaveLength(3);
    expect(n.size).toHaveLength(2);
  });
});

it("puts pods in unique slots within slotsPerNode", () => {
  const c = createCluster({ nodes: 3, slotsPerNode: 6 });
  expect(c.pods.length).toBeGreaterThan(0);
  const keys = new Set();
  c.pods.forEach(p => {
    expect(c.nodes.some(n => n.id === p.nodeId)).toBe(true);
    expect(p.slot).toBeGreaterThanOrEqual(0);
    expect(p.slot).toBeLessThan(6);
    expect(p.status).toBe("running");
    expect(p.name).toMatch(NAME);
    keys.add(`${p.nodeId}:${p.slot}`);
  });
  expect(keys.size).toBe(c.pods.length);
  expect(new Set(c.pods.map(p => p.id)).size).toBe(c.pods.length);
  expect(new Set(c.pods.map(p => p.name)).size).toBe(c.pods.length);
});

it("edges cover ingress->control-plane and control-plane->each node", () => {
  const c = createCluster({});
  const has = (a, b) => c.edges.some(([x, y]) => x === a && y === b);
  expect(has("ingress", "control-plane")).toBe(true);
  c.nodes.forEach(n => expect(has("control-plane", n.id)).toBe(true));
});

it("runs the lifecycle running -> crashing -> evicted -> creating -> running", () => {
  let pods = createCluster({}).pods.map(p => ({ ...p, since: 0 }));
  pods = stepHealth(pods, { now: 5900, rand: () => 0 });
  expect(pods.every(p => p.status === "running")).toBe(true);

  pods = stepHealth(pods, { now: 6000, rand: () => 0 });
  const crashed = pods.filter(p => p.status === "crashing");
  expect(crashed).toHaveLength(1);
  const { id, name } = crashed[0];

  pods = stepHealth(pods, { now: 6500, rand: () => 0.5 });
  expect(pods.filter(p => p.status !== "running")).toHaveLength(1);
  expect(pods.find(p => p.id === id).status).toBe("crashing");

  pods = stepHealth(pods, { now: 7800, rand: () => 0.5 });
  expect(pods.find(p => p.id === id).status).toBe("evicted");
  expect(pods.find(p => p.id === id).name).toBe(name);

  pods = stepHealth(pods, { now: 8400, rand: () => 0.5 });
  const fresh = pods.find(p => p.id === id);
  expect(fresh.status).toBe("creating");
  expect(fresh.name).not.toBe(name);
  expect(fresh.name).toMatch(NAME);
  expect(fresh.name.split("-").slice(0, 2)).toEqual(name.split("-").slice(0, 2));

  pods = stepHealth(pods, { now: 9300, rand: () => 0.5 });
  expect(pods.every(p => p.status === "running")).toBe(true);
  expect(pods.filter(p => p.status !== "running")).toHaveLength(0);
});

it("never has more than one pod out of running", () => {
  let pods = createCluster({}).pods.map(p => ({ ...p, since: 0 }));
  let r = 0.37;
  for (let now = 0; now < 60000; now += 250) {
    pods = stepHealth(pods, { now, rand: () => (r = (r * 9301 + 0.49297) % 1) });
    expect(pods.filter(p => p.status !== "running").length).toBeLessThanOrEqual(1);
  }
});

it("does not mutate input", () => {
  const pods = Object.freeze(createCluster({}).pods.map(p => Object.freeze({ ...p, since: 0 })));
  expect(() => stepHealth(pods, { now: 6000, rand: () => 0 })).not.toThrow();
});

it("has argocd, monitoring and alertmanager blocks", () => {
  const c = createCluster({});
  for (const k of ["argocd", "monitoring", "alertmanager"]) {
    expect(c[k].id).toBe(k);
    expect(c[k].position).toHaveLength(3);
  }
});

it("edges cover argocd->control-plane and monitoring->alertmanager", () => {
  const c = createCluster({});
  const has = (a, b) => c.edges.some(([x, y]) => x === a && y === b);
  expect(has("argocd", "control-plane")).toBe(true);
  expect(has("monitoring", "alertmanager")).toBe(true);
});

it("scrapes every node into monitoring", () => {
  const c = createCluster({ nodes: 3 });
  expect(c.scrapes).toEqual(c.nodes.map(n => [n.id, "monitoring"]));
});
