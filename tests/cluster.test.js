import { it, expect } from "vitest";
import { createCluster, stepHealth } from "../lib/cluster";
it("is deterministic", () => expect(createCluster({ seed: 1 })).toEqual(createCluster({ seed: 1 })));
it("has nodes*podsPerNode pods", () => expect(createCluster({ nodes: 5, podsPerNode: 4 }).pods).toHaveLength(20));
it("connects every node", () => {
  const c = createCluster({});
  c.nodes.forEach(n => expect(c.edges.some(e => e.includes(n.id))).toBe(true));
});
it("fails at most one pod and heals it", () => {
  let pods = createCluster({}).pods.map(p => ({ ...p, since: 0 }));
  pods = stepHealth(pods, { now: 6000, rand: () => 0 });
  expect(pods.filter(p => p.status === "failing")).toHaveLength(1);
  pods = stepHealth(pods, { now: 6500, rand: () => 0.5 });
  expect(pods.filter(p => p.status === "failing")).toHaveLength(1);
  pods = stepHealth(pods, { now: 7800, rand: () => 0.5 });
  expect(pods.find(p => p.status === "healing")).toBeTruthy();
  pods = stepHealth(pods, { now: 8400, rand: () => 0.5 });
  expect(pods.every(p => p.status === "running")).toBe(true);
});
it("does not mutate input", () => {
  const pods = Object.freeze(createCluster({}).pods.map(p => Object.freeze({ ...p, since: 0 })));
  expect(() => stepHealth(pods, { now: 6000, rand: () => 0 })).not.toThrow();
});
