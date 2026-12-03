import { it, expect } from "vitest";
import { createCluster } from "../lib/cluster";
import {
  CAMERA_PRESETS, FRAME, NODE_H, OVERLAYS, POD_H, TAG, clusterBounds, labelSpecs, layoutBlocks,
  layoutPoints, observabilityPaths, projectFrac, slotPosition, tagRange, tracePaths,
} from "../lib/heroScene";

// Fractions of the 16:10 canvas box (the poster frame).
it("frames the whole cluster inside the visible box with room for the panel", () => {
  const b = clusterBounds(CAMERA_PRESETS[0]);
  expect(b.x0).toBeGreaterThanOrEqual(FRAME.x0 - 0.005);
  expect(b.x1).toBeLessThanOrEqual(0.9);
  expect(b.y0).toBeGreaterThanOrEqual(0.04);
  // the kubectl panel (xl+) starts at ~57% of the box height at 1280px
  expect(b.y1).toBeLessThanOrEqual(0.54);
});

it("keeps the floating tag inside the box for every pod slot", () => {
  const cam = CAMERA_PRESETS[0];
  const [lo, hi] = tagRange();
  const c = createCluster();
  for (const n of c.nodes) for (let s = 0; s < 6; s++) {
    const p = slotPosition(n, s);
    const x = Math.max(lo, Math.min(hi, p[0]));
    const q = projectFrac([x, p[1] + TAG.lift, p[2]], cam);
    expect(q.x - q.perUnitX * TAG.width / 2).toBeGreaterThanOrEqual(0.02);
    expect(q.x + q.perUnitX * TAG.width / 2).toBeLessThanOrEqual(0.93);
  }
});

const corners = (p, [w, h, d]) => {
  const out = [];
  for (const dx of [-0.5, 0.5]) for (const dz of [-0.5, 0.5]) for (const y of [0, h]) out.push([p[0] + dx * w, y, p[2] + dz * d]);
  return out;
};
const overlaps = (a, b) => a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1;

it("includes argocd, monitoring, alertmanager and the new traces in the framing", () => {
  const c = createCluster();
  const pts = layoutPoints(c);
  const b = clusterBounds(CAMERA_PRESETS[0], pts);
  for (const [blk, size] of layoutBlocks(c)) {
    const r = clusterBounds(CAMERA_PRESETS[0], corners(blk.position, size));
    expect(r.x0).toBeGreaterThanOrEqual(b.x0 - 1e-9);
    expect(r.x1).toBeLessThanOrEqual(b.x1 + 1e-9);
    expect(r.y1).toBeLessThanOrEqual(b.y1 + 1e-9);
  }
  const { sync } = tracePaths(c);
  const { scrapes, alert } = observabilityPaths(c);
  expect(sync).toHaveLength(2);
  expect(scrapes).toHaveLength(c.nodes.length);
  expect(alert).toHaveLength(2);
});

it("keeps every block clear of the kubectl panel and the Slack alert card", () => {
  const c = createCluster();
  const cam = CAMERA_PRESETS[0];
  const rects = [
    ...layoutBlocks(c).map(([blk, size]) => [blk.id, corners(blk.position, size)]),
    ...c.nodes.map((n) => [n.id, corners(n.position, [n.size[0], NODE_H + POD_H, n.size[1]])]),
  ];
  for (const [, pts] of rects) {
    const r = clusterBounds(cam, pts);
    expect(overlaps(r, OVERLAYS.panel)).toBe(false);
    expect(overlaps(r, OVERLAYS.alert)).toBe(false);
  }
  for (const p of layoutPoints(c)) {
    const q = projectFrac(p, cam);
    for (const o of Object.values(OVERLAYS))
      expect(q.x > o.x0 && q.x < o.x1 && q.y > o.y0 && q.y < o.y1).toBe(false);
  }
});

it("labels fit on their faces", () => {
  // monospace advance is ~0.6em; text and logos must stay inside the face
  for (const spec of labelSpecs(createCluster())) {
    for (const it of spec.items) {
      if (it.logo) {
        expect(it.x + it.size).toBeLessThanOrEqual(spec.width);
        expect(it.size).toBeLessThanOrEqual(spec.height);
        continue;
      }
      const w = it.text.length * 0.6 * it.size;
      const [l, r] = it.align === "right" ? [it.x - w, it.x] : [it.x, it.x + w];
      expect(l).toBeGreaterThanOrEqual(0);
      expect(r).toBeLessThanOrEqual(spec.width);
    }
  }
});
