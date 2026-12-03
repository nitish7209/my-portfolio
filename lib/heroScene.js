// Shared layout, camera and palette for the hero cluster: used by the 3D scene
// (CameraRig, ClusterScene) and by scripts/make-poster.mjs, so the static
// poster and the live camera's default view share one framing and geometry.
//
// World: y up, ground at y = 0. Positions of nodes / control-plane / ingress
// come from lib/cluster.js; sizes and the derived geometry live here.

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

// One preset per pipeline stage (0..4). Stage 0 is the poster framing: the
// whole cluster, pushed right so the kubectl panel fits bottom-left.
export const CAMERA_PRESETS = [
  isoCamera([-1.05, -1.22, 1.34], 27.5), // overview (solved: cluster spans x 25–93%, y 7–54%)
  isoCamera([-2.4, 0.3, -2.0], 17, 24, 26), // ingress -> control-plane
  isoCamera([0, 0.4, -1.0], 16, 34, 34), // control-plane fans out to the nodes
  isoCamera([0, 0.3, 1.1], 12, 26, 32), // node-02
  isoCamera([3.0, 0.45, 1.1], 7.5, 36, 38), // pods on node-03
];

// --- geometry ------------------------------------------------------------
export const NODE_H = 0.5;
export const SLOT_COLS = 3;
export const SLOT_ROWS = 2;
export const SLOT_PITCH = [0.74, 0.62]; // x, z
export const SLOT_SIZE = 0.56;
export const POD_SIZE = 0.42;
export const POD_H = 0.38;
export const CONTROL_PLANE_SIZE = [2.6, 0.95, 1.3]; // w, h, d
export const INGRESS_SIZE = [1.3, 0.32, 0.8];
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
export function tracePaths({ controlPlane, ingress, nodes }) {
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
  return { entry, toNodes };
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
  nodeStatus: "Ready",
};

export const PALETTE = {
  dark: {
    running: "#4cc38a",
    crashing: "#f43f5e",
    creating: "#38bdf8",
    flow: "#38bdf8",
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
    creating: "#0284c7",
    flow: "#0284c7",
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
export function labelSpecs({ controlPlane, ingress, nodes }) {
  const [cw, ch, cd] = CONTROL_PLANE_SIZE;
  const [iw, ih, id] = INGRESS_SIZE;
  const face = (p, w, h, d) => ({ center: [p[0], p[1] + h / 2, p[2] + d / 2], width: w, height: h });
  return [
    {
      id: controlPlane.id,
      ...face(controlPlane.position, cw, ch, cd),
      items: [
        { text: LABELS.controlPlane.title, x: 0.16, y: 0.36, size: 0.29, color: "label", weight: 600 },
        { text: LABELS.controlPlane.sub, x: 0.16, y: 0.68, size: 0.135, color: "labelDim", weight: 400 },
      ],
    },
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
