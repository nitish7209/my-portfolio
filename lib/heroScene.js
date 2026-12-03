// Shared constants for the hero cluster: used by the 3D scene (CameraRig,
// ClusterScene) and by scripts/make-poster.mjs, so the static poster and the
// live camera's default view share one framing.

export const POSTER_SIZE = { width: 1600, height: 1000 };
export const POSTER_ASPECT = POSTER_SIZE.width / POSTER_SIZE.height;
export const CAMERA_FOV = 40;

// One preset per pipeline stage (0..4). Stage 0 is the poster framing.
export const CAMERA_PRESETS = [
  { position: [0, 3.4, 9.6], target: [0, -0.7, 0] }, // overview
  { position: [6.6, 2.6, 6.0], target: [0.4, -0.4, 0] }, // build
  { position: [-6.8, 1.8, 5.6], target: [-0.4, -0.3, 0] }, // test
  { position: [0, 9.4, 3.0], target: [0, -0.6, 0] }, // deploy (top-down)
  { position: [2.4, 1.2, 7.6], target: [0, 0, 0] }, // observe
];

// Edges and packets travel along a shallow arc between nodes.
export const ARC_HEIGHT = 0.35;
export function arcPoint(a, b, u, out = [0, 0, 0]) {
  out[0] = a[0] + (b[0] - a[0]) * u;
  out[1] = a[1] + (b[1] - a[1]) * u + Math.sin(Math.PI * u) * ARC_HEIGHT;
  out[2] = a[2] + (b[2] - a[2]) * u;
  return out;
}

// Pod orbit position at simulation time t (seconds); t = 0 is the poster.
export function podSpeed(i) {
  return 0.35 + (i % 3) * 0.08;
}
export function podPosition(node, pod, i, t, out = [0, 0, 0]) {
  const a = pod.angle + t * podSpeed(i);
  out[0] = node.position[0] + Math.cos(a) * pod.radius;
  out[1] = node.position[1] + Math.sin(t * 1.3 + i) * 0.06;
  out[2] = node.position[2] + Math.sin(a) * pod.radius;
  return out;
}

export const PALETTE = {
  dark: {
    running: "#4cc38a",
    failing: "#f43f5e",
    healing: "#38bdf8",
    flow: "#38bdf8",
    nodeBody: "#101114",
    nodeWire: "#4cc38a",
    background: "#09090b",
  },
  light: {
    running: "#16a34a",
    failing: "#e11d48",
    healing: "#0284c7",
    flow: "#0284c7",
    nodeBody: "#27272a",
    nodeWire: "#16a34a",
    background: "#ffffff",
  },
};
