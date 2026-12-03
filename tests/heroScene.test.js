import { it, expect } from "vitest";
import { createCluster } from "../lib/cluster";
import {
  CAMERA_PRESETS, FRAME, TAG, clusterBounds, projectFrac, slotPosition, tagRange,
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
