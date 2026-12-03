import { it, expect } from "vitest";
import { createCluster, stepHealth } from "../lib/cluster";
import { podEvents, formatAge, seedEvents } from "../lib/podEvents";

const base = () => createCluster({}).pods.map(p => ({ ...p, since: 0 }));

it("emits nothing when nothing changed", () => {
  const pods = base();
  expect(podEvents(pods, pods.map(p => ({ ...p })), 1000)).toEqual([]);
});

it("emits one event per status change with kubectl statuses", () => {
  let prev = base();
  const seen = [];
  for (const now of [6000, 7800, 8400, 9300]) {
    const next = stepHealth(prev, { now, rand: () => 0 });
    const ev = podEvents(prev, next, now);
    expect(ev).toHaveLength(1);
    seen.push(ev[0]);
    prev = next;
  }
  expect(seen.map(e => e.status)).toEqual(["CrashLoopBackOff", "Terminating", "ContainerCreating", "Running"]);
  expect(seen[0].name).toBe(seen[1].name);
  expect(seen[2].name).toBe(seen[3].name);
  expect(seen[2].name).not.toBe(seen[0].name);
  // old pod keeps its (days) age; the new one is seconds old
  expect(seen[0].age).toMatch(/^\d+d$/);
  expect(seen[2].age).toBe("0s");
  expect(seen[3].age).toBe("1s");
});

it("is pure", () => {
  const prev = Object.freeze(base().map(p => Object.freeze(p)));
  const next = stepHealth(prev, { now: 6000, rand: () => 0 });
  expect(podEvents(prev, next, 6000)).toEqual(podEvents(prev, next, 6000));
});

it("formats ages like kubectl", () => {
  expect(formatAge(0)).toBe("0s");
  expect(formatAge(42_000)).toBe("42s");
  expect(formatAge(5 * 60_000)).toBe("5m");
  expect(formatAge(3 * 3_600_000)).toBe("3h");
  expect(formatAge(12 * 86_400_000)).toBe("12d");
});

it("seeds 4 deterministic Running lines from the default cluster", () => {
  const a = seedEvents();
  expect(a).toHaveLength(4);
  expect(a).toEqual(seedEvents());
  a.forEach(e => {
    expect(e.status).toBe("Running");
    expect(createCluster().pods.some(p => p.name === e.name)).toBe(true);
  });
});
