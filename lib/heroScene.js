// Shared layout, camera and palette for the hero cluster: used by the 3D scene
// (CameraRig, ClusterScene) and by scripts/make-poster.mjs, so the static
// poster and the live camera's default view share one framing and geometry.
//
// World: y up, ground at y = 0. Positions of nodes / control-plane / ingress
// come from lib/cluster.js; sizes and the derived geometry live here.
import { createCluster } from "./cluster.js";

export const POSTER_SIZE = { width: 1600, height: 1000 };
export const POSTER_ASPECT = POSTER_SIZE.width / POSTER_SIZE.height;

// Low FOV from far away: reads as an isometric diagram, but keeps the
// perspective camera (and CameraRig's cover-fit maths).
export const CAMERA_FOV = 18;
export const CAMERA_AZIMUTH = 22; // degrees, from +z toward +x (camera on the front-right)
export const CAMERA_ELEVATION = 31; // degrees above the ground

export function isoCamera(target, distance, az = CAMERA_AZIMUTH, el = CAMERA_ELEVATION) {
  const a = (az * Math.PI) / 180;
  const e = (el * Math.PI) / 180;
  return {
    position: [
      target[0] + Math.sin(a) * Math.cos(e) * distance,
      target[1] + Math.sin(e) * distance,
      target[2] + Math.cos(a) * Math.cos(e) * distance,
    ],
    target,
  };
}

// --- geometry ------------------------------------------------------------
export const NODE_H = 0.5;
export const SLOT_COLS = 3;
export const SLOT_ROWS = 2;
export const SLOT_PITCH = [0.74, 0.62]; // x, z
export const SLOT_SIZE = 0.56;
export const POD_SIZE = 0.42;
export const POD_H = 0.38;
export const CONTROL_PLANE_SIZE = [3.4, 0.95, 1.3]; // w, h, d
export const INGRESS_SIZE = [1.3, 0.32, 0.8];
export const ARGOCD_SIZE = [1.5, 0.5, 1.0];
export const MONITORING_SIZE = [3.2, 0.55, 1.1];
export const ALERTMANAGER_SIZE = [1.6, 0.34, 0.8];
export const GROUND_Y = 0.004;

// Centre of a slot on a node's top face (x, y = top of slab, z).
export function slotPosition(node, slot, out = [0, 0, 0]) {
  const c = slot % SLOT_COLS;
  const r = Math.floor(slot / SLOT_COLS) % SLOT_ROWS;
  out[0] = node.position[0] + (c - (SLOT_COLS - 1) / 2) * SLOT_PITCH[0];
  out[1] = node.position[1] + NODE_H;
  // shifted back a little so the front edge keeps room above the label
  out[2] = node.position[2] + (r - (SLOT_ROWS - 1) / 2) * SLOT_PITCH[1] - 0.06;
  return out;
}

// Ground traces (polylines) packets travel along: one from off-scene through
// the ingress into the control-plane, one per node from the control-plane's
// front down a shared bus into the node's back edge.
export function tracePaths({ controlPlane, ingress, argocd, nodes }) {
  const y = GROUND_Y;
  const cp = controlPlane.position;
  const [cw, , cd] = CONTROL_PLANE_SIZE;
  const busZ = (cp[2] + cd / 2 + Math.min(...nodes.map((n) => n.position[2] - n.size[1] / 2))) / 2;
  const entry = [
    [ingress.position[0] - 2.2, y, ingress.position[2]],
    [cp[0] - cw / 2, y, cp[2]],
  ];
  const toNodes = nodes.map((n) => [
    [cp[0], y, cp[2] + cd / 2],
    [cp[0], y, busZ],
    [n.position[0], y, busZ],
    [n.position[0], y, n.position[2] - n.size[1] / 2],
  ]);
  // GitOps sync: argocd's left face straight into the control-plane's right face.
  const sync = argocd
    ? [
        [argocd.position[0] - ARGOCD_SIZE[0] / 2, y, argocd.position[2]],
        [cp[0] + cw / 2, y, argocd.position[2]],
      ]
    : null;
  return { entry, toNodes, sync };
}

// Observability traces on the ground: one dashed scrape line per node (node
// front edge -> monitoring back edge) and the alert route monitoring ->
// alertmanager.
export function observabilityPaths({ nodes, monitoring, alertmanager }) {
  const y = GROUND_Y;
  const m = monitoring.position;
  const [mw, , md] = MONITORING_SIZE;
  const a = alertmanager.position;
  const spread = Math.min(0.9, (mw - 0.6) / Math.max(1, nodes.length - 1));
  const scrapes = nodes.map((n, i) => [
    [n.position[0], y, n.position[2] + n.size[1] / 2],
    [m[0] + (i - (nodes.length - 1) / 2) * spread, y, m[2] - md / 2],
  ]);
  const alert = [
    [m[0] + mw / 2, y, m[2]],
    [a[0] - ALERTMANAGER_SIZE[0] / 2, y, a[2]],
  ];
  return { scrapes, alert };
}

export function pathLength(path) {
  let l = 0;
  for (let i = 1; i < path.length; i++)
    l += Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1], path[i][2] - path[i - 1][2]);
  return l;
}

// Point at fraction u (0..1) of the path's arc length.
export function pathPoint(path, u, out = [0, 0, 0], total = pathLength(path)) {
  let d = Math.max(0, Math.min(1, u)) * total;
  for (let i = 1; i < path.length; i++) {
    const a = path[i - 1];
    const b = path[i];
    const seg = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    if (d <= seg || i === path.length - 1) {
      const k = seg ? Math.min(1, d / seg) : 0;
      out[0] = a[0] + (b[0] - a[0]) * k;
      out[1] = a[1] + (b[1] - a[1]) * k;
      out[2] = a[2] + (b[2] - a[2]) * k;
      return out;
    }
    d -= seg;
  }
  return out;
}

// Packet offsets along a path at sim time t (seconds); t = 0 is the poster.
export const PACKET_SPEED = 1.5; // world units per second
export function packetU(k, perPath, pathIndex, t, total) {
  return (((k / perPath + pathIndex * 0.17 + (t * PACKET_SPEED) / total) % 1) + 1) % 1;
}

// Label text, shared by the canvas labels and the poster.
export const LABELS = {
  controlPlane: { title: "control-plane", sub: "apiserver · etcd · scheduler" },
  ingress: { title: "ingress", sub: ":443" },
  argocd: { title: "argocd", sub: "Synced" },
  monitoring: { title: "monitoring", sub: "prometheus · grafana" },
  alertmanager: { title: "alertmanager" },
  nodeStatus: "Ready",
};

// Self-hosted logo SVGs (public/), drawn onto the block faces. Never a CDN.
export const LOGOS = {
  kubernetes: "/icons/skills/kubernetes.svg",
  argocd: "/icons/skills/argocd.svg",
  prometheus: "/icons/skills/prometheus.svg",
  grafana: "/icons/skills/grafana.svg",
  slack: "/icons/skills/slack.svg",
};

// The monitoring block's live mini graph, in face units (from the face's
// top-left corner), and its canvas size in px.
export const GRAPH = { x: 2.02, y: 0.09, w: 1.06, h: 0.37, canvas: [424, 148], samples: 28 };
export const GRAPH_THRESHOLD = 0.7; // dashed alert threshold, as a fraction of the plot height
// Sample n of the mini graph (0..1): calm noise, spiking past the threshold
// while the alert fires. Shared by the scene and the poster.
export const graphSample = (n, firing) =>
  firing ? 0.8 + 0.12 * Math.abs(Math.sin(n * 2.3)) : 0.3 + 0.1 * Math.sin(n * 0.55) + 0.07 * Math.sin(n * 1.7 + 1);

export const PALETTE = {
  dark: {
    running: "#4cc38a",
    crashing: "#f43f5e",
    alert: "#f43f5e",
    creating: "#38bdf8",
    flow: "#38bdf8",
    packet: "#38bdf8",
    slab: "#18191d",
    slabTop: "#1d1f24",
    controlPlane: "#1a1d24",
    edge: "#52525b",
    slot: "#3f3f46",
    trace: "#38bdf8",
    podBody: "#2a2d33",
    label: "#e4e4e7",
    labelDim: "#a1a1aa",
    background: "#09090b",
  },
  light: {
    running: "#16a34a",
    crashing: "#e11d48",
    alert: "#e11d48",
    creating: "#0284c7",
    flow: "#0284c7",
    // packets get no bloom on light: a deeper blue so they read on white
    packet: "#0369a1",
    slab: "#e4e4e7",
    slabTop: "#f4f4f5",
    controlPlane: "#e9eef5",
    edge: "#71717a",
    slot: "#a1a1aa",
    trace: "#0284c7",
    podBody: "#d4d4d8",
    label: "#18181b",
    labelDim: "#52525b",
    background: "#ffffff",
  },
};

// Lambert lighting shared with the poster (the Canvas renders `flat`, i.e.
// without tone mapping, so the poster can reproduce the face shades).
// three's Lambert divides by PI, so the scene multiplies these by PI.
export const LIGHT = { ambient: 0.55, direct: 0.55, dir: [0.35, 1, 0.6] };
export function faceShade(normal) {
  const l = Math.hypot(...LIGHT.dir);
  const ndl = Math.max(0, (normal[0] * LIGHT.dir[0] + normal[1] * LIGHT.dir[1] + normal[2] * LIGHT.dir[2]) / l);
  return LIGHT.ambient + LIGHT.direct * ndl;
}

// Labels printed on the front (+z) face of each block. Units are world units;
// x/y are measured from the face's top-left corner, y is the text's middle.
// Logo items ({ logo, x, y, size }) are square, x from the left edge, y the
// middle.
export function labelSpecs({ controlPlane, ingress, argocd, monitoring, alertmanager, nodes }) {
  const [cw, ch, cd] = CONTROL_PLANE_SIZE;
  const [iw, ih, id] = INGRESS_SIZE;
  const face = (p, w, h, d) => ({ center: [p[0], p[1] + h / 2, p[2] + d / 2], width: w, height: h });
  const extra = [];
  if (argocd) {
    const [w, h, d] = ARGOCD_SIZE;
    extra.push({
      id: argocd.id,
      ...face(argocd.position, w, h, d),
      items: [
        { logo: "argocd", x: 0.08, y: h / 2, size: 0.38 },
        { text: LABELS.argocd.title, x: 0.54, y: 0.19, size: 0.19, color: "label", weight: 600 },
        { text: `● ${LABELS.argocd.sub}`, x: 0.54, y: 0.37, size: 0.11, color: "running", weight: 500 },
      ],
    });
  }
  if (monitoring) {
    const [w, h, d] = MONITORING_SIZE;
    extra.push({
      id: monitoring.id,
      ...face(monitoring.position, w, h, d),
      items: [
        { logo: "prometheus", x: 0.1, y: h / 2, size: 0.37 },
        { logo: "grafana", x: 0.53, y: h / 2, size: 0.37 },
        { text: LABELS.monitoring.title, x: 1.0, y: 0.2, size: 0.15, color: "label", weight: 600 },
        { text: LABELS.monitoring.sub, x: 1.0, y: 0.38, size: 0.075, color: "labelDim", weight: 400 },
      ],
    });
  }
  if (alertmanager) {
    const [w, h, d] = ALERTMANAGER_SIZE;
    extra.push({
      id: alertmanager.id,
      ...face(alertmanager.position, w, h, d),
      items: [{ text: LABELS.alertmanager.title, x: 0.12, y: h / 2, size: 0.15, color: "label", weight: 600 }],
    });
  }
  return [
    {
      id: controlPlane.id,
      ...face(controlPlane.position, cw, ch, cd),
      items: [
        { logo: "kubernetes", x: 0.14, y: ch / 2, size: 0.6 },
        { text: LABELS.controlPlane.title, x: 0.9, y: 0.36, size: 0.29, color: "label", weight: 600 },
        { text: LABELS.controlPlane.sub, x: 0.9, y: 0.68, size: 0.135, color: "labelDim", weight: 400 },
      ],
    },
    ...extra,
    {
      id: ingress.id,
      ...face(ingress.position, iw, ih, id),
      items: [
        { text: LABELS.ingress.title, x: 0.12, y: ih / 2, size: 0.19, color: "label", weight: 600 },
        { text: LABELS.ingress.sub, x: iw - 0.12, y: ih / 2, size: 0.13, color: "flow", weight: 400, align: "right" },
      ],
    },
    ...nodes.map((n) => ({
      id: n.id,
      ...face(n.position, n.size[0], NODE_H, n.size[1]),
      items: [
        { text: n.id, x: 0.16, y: NODE_H / 2, size: 0.27, color: "label", weight: 600 },
        { text: `● ${LABELS.nodeStatus}`, x: n.size[0] - 0.16, y: NODE_H / 2, size: 0.17, color: "running", weight: 500, align: "right" },
      ],
    })),
  ];
}

// --- framing ---------------------------------------------------------------
// Stage 0 is solved from the layout's bounds, so adding blocks to the scene
// only needs a re-solve, not hand-tuned numbers. FRAME is where the cluster
// should sit, as fractions of the 16:10 canvas box: left/right edges and top.
// It sits right of centre so the left of the box (under the hero scrim) and
// the bottom-left (the kubectl panel, xl+) stay clear.
export const FRAME = { x0: 0.27, x1: 0.88, y0: 0.06 };

const sub3 = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross3 = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit3 = (a) => {
  const l = Math.hypot(a[0], a[1], a[2]);
  return [a[0] / l, a[1] / l, a[2] / l];
};
function cameraBasis({ position, target }) {
  const fwd = unit3(sub3(target, position));
  const right = unit3(cross3(fwd, [0, 1, 0]));
  return { fwd, right, up: cross3(right, fwd) };
}

// Project a world point to box fractions (0..1, y down) through a preset at
// the poster aspect. perUnitX: box-width fraction per world unit at that depth.
export function projectFrac(p, cam) {
  const { fwd, right, up } = cameraBasis(cam);
  const t = Math.tan((CAMERA_FOV * Math.PI) / 360);
  const d = sub3(p, cam.position);
  const z = dot3(d, fwd);
  return {
    x: 0.5 + dot3(d, right) / z / t / POSTER_ASPECT / 2,
    y: 0.5 - dot3(d, up) / z / t / 2,
    z,
    perUnitX: 1 / z / t / POSTER_ASPECT / 2,
  };
}

// Corner points of everything drawn at stage 0.
export function layoutPoints(cluster = createCluster()) {
  const pts = [];
  const box = (p, w, h, d) => {
    for (const dx of [-0.5, 0.5]) for (const dz of [-0.5, 0.5]) for (const y of [0, h]) pts.push([p[0] + dx * w, y, p[2] + dz * d]);
  };
  cluster.nodes.forEach((n) => box(n.position, n.size[0], NODE_H + POD_H, n.size[1]));
  for (const [b, size] of layoutBlocks(cluster)) box(b.position, ...size);
  const { entry, toNodes, sync } = tracePaths(cluster);
  const { scrapes, alert } = observabilityPaths(cluster);
  pts.push(...entry, ...toNodes.flat(), ...sync, ...scrapes.flat(), ...alert);
  return pts;
}

// The non-node blocks with their sizes.
export function layoutBlocks(cluster) {
  return [
    [cluster.controlPlane, CONTROL_PLANE_SIZE],
    [cluster.ingress, INGRESS_SIZE],
    [cluster.argocd, ARGOCD_SIZE],
    [cluster.monitoring, MONITORING_SIZE],
    [cluster.alertmanager, ALERTMANAGER_SIZE],
  ];
}

// HTML overlays on the canvas box (xl+ only), as box fractions at the
// narrowest xl width (1280px, where they take the most room): the kubectl
// panel (bottom-left) and the Slack alert card (right of the panel). The
// stage-0 framing must keep every block and trace out of both.
export const OVERLAYS = {
  panel: { x0: 0.19, x1: 0.6, y0: 0.57, y1: 0.95 },
  alert: { x0: 0.62, x1: 0.98, y0: 0.59, y1: 0.86 },
};

export function clusterBounds(cam, points = layoutPoints()) {
  const b = { x0: Infinity, x1: -Infinity, y0: Infinity, y1: -Infinity };
  for (const p of points) {
    const q = projectFrac(p, cam);
    b.x0 = Math.min(b.x0, q.x);
    b.x1 = Math.max(b.x1, q.x);
    b.y0 = Math.min(b.y0, q.y);
    b.y1 = Math.max(b.y1, q.y);
  }
  return b;
}

// Fit width to frame.x1 - frame.x0, then slide the target so the bounds land
// on frame.x0 / frame.y0. Converges in a handful of iterations.
export function solveFraming(frame = FRAME, points = layoutPoints(), az = CAMERA_AZIMUTH, el = CAMERA_ELEVATION) {
  let target = [0, 0, 0];
  let dist = 30;
  for (let i = 0; i < 40; i++) {
    const cam = isoCamera(target, dist, az, el);
    const b = clusterBounds(cam, points);
    dist *= (b.x1 - b.x0) / (frame.x1 - frame.x0);
    const { right, up } = cameraBasis(cam);
    const h = 2 * dist * Math.tan((CAMERA_FOV * Math.PI) / 360); // world height of the box
    const dx = ((b.x0 + b.x1) / 2 - (frame.x0 + frame.x1) / 2) * h * POSTER_ASPECT;
    const dy = (b.y0 - frame.y0) * h;
    target = target.map((v, k) => v + dx * right[k] - dy * up[k]);
  }
  const r = (v) => Math.round(v * 1000) / 1000;
  return isoCamera(target.map(r), r(dist), az, el);
}

// One preset per pipeline stage (0..4). Stage 0 is the poster framing.
export const CAMERA_PRESETS = [
  solveFraming(), // overview: whole cluster, placed by FRAME
  isoCamera([-2.4, 0.3, -2.0], 17, 24, 26), // ingress -> control-plane
  isoCamera([0, 0.4, -1.0], 16, 34, 34), // control-plane fans out to the nodes
  isoCamera([0, 0.3, 1.1], 12, 26, 32), // node-02
  isoCamera([3.0, 0.45, 1.1], 7.5, 36, 38), // pods on node-03
];

// Floating pod tag (a screen-aligned sprite) and its x clamp: the tag never
// sticks out past the outer node slabs, so it stays inside the framing.
export const TAG = { width: 3.2, canvas: [800, 76], lift: POD_H + 0.62 };
export function tagRange(cluster = createCluster()) {
  const xs = cluster.nodes.flatMap((n) => [n.position[0] - n.size[0] / 2, n.position[0] + n.size[0] / 2]);
  return [Math.min(...xs) + TAG.width / 2, Math.max(...xs) - TAG.width / 2];
}
