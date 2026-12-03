// Generates public/hero/cluster-poster.svg: a static render of the hero
// cluster (default seed, all pods Running) projected through the same camera
// as stage 0 of the live scene, with the same geometry, labels and Lambert
// face shading, so the poster -> canvas cross-fade lines up.
//   node --no-warnings scripts/make-poster.mjs
// Preview another camera stage (does not touch the shipped poster):
//   PRESET=3 OUT=/tmp/stage3.svg node --no-warnings scripts/make-poster.mjs
import { writeFileSync, mkdirSync } from "node:fs";
import { createCluster } from "../lib/cluster.js";
import {
  CAMERA_FOV,
  CAMERA_PRESETS,
  CONTROL_PLANE_SIZE,
  INGRESS_SIZE,
  NODE_H,
  PALETTE,
  POD_H,
  POD_SIZE,
  POSTER_SIZE,
  SLOT_COLS,
  SLOT_ROWS,
  SLOT_SIZE,
  faceShade,
  labelSpecs,
  pathLength,
  pathPoint,
  packetU,
  slotPosition,
  tracePaths,
} from "../lib/heroScene.js";

const { width: W, height: H } = POSTER_SIZE;
const C = PALETTE.dark;
const FONT = "'Geist Mono', ui-monospace, SFMono-Regular, Menlo, monospace";

// --- camera -----------------------------------------------------------------
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (a) => { const l = Math.hypot(...a); return a.map((v) => v / l); };

const { position: eye, target } = CAMERA_PRESETS[Number(process.env.PRESET ?? 0)];
const fwd = norm(sub(target, eye));
const right = norm(cross(fwd, [0, 1, 0]));
const up = cross(right, fwd);
const focal = H / 2 / Math.tan(((CAMERA_FOV / 2) * Math.PI) / 180);

function project(p) {
  const d = sub(p, eye);
  const z = dot(d, fwd);
  return { x: W / 2 + (dot(d, right) / z) * focal, y: H / 2 - (dot(d, up) / z) * focal, z };
}
const f = (n) => Math.round(n * 10) / 10;
const poly = (ps) => ps.map((p) => { const q = project(p); return `${f(q.x)},${f(q.y)}`; }).join(" ");

// sRGB hex -> shaded hex (shading applied in linear space, like three).
const toLin = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const toSrgb = (c) => (c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055);
function shade(hex, normal) {
  const k = faceShade(normal);
  const rgb = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  return "#" + rgb.map((c) => Math.round(Math.min(1, toSrgb(toLin(c) * k)) * 255).toString(16).padStart(2, "0")).join("");
}

// Visible faces of an axis-aligned box (camera is front-right-above).
function box(cx, y0, cz, w, h, d, color, edge, edgeOpacity = 0.9) {
  const x0 = cx - w / 2, x1 = cx + w / 2, z0 = cz - d / 2, z1 = cz + d / 2, y1 = y0 + h;
  const front = [[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]];
  const side = [[x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]];
  const top = [[x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]];
  return (
    `<polygon points="${poly(front)}" fill="${shade(color, [0, 0, 1])}"/>` +
    `<polygon points="${poly(side)}" fill="${shade(color, [1, 0, 0])}"/>` +
    `<polygon points="${poly(top)}" fill="${shade(color, [0, 1, 0])}"/>` +
    `<path d="M${poly([[x0, y0, z1], [x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0], [x0, y1, z1], [x0, y0, z1]]).replace(/ /g, " L")}` +
    `M${poly([[x0, y1, z1], [x1, y1, z1], [x1, y0, z1]]).replace(/ /g, " L")}M${poly([[x1, y1, z1], [x1, y1, z0]]).replace(/ /g, " L")}" ` +
    `fill="none" stroke="${edge}" stroke-opacity="${edgeOpacity}" stroke-width="1.2" stroke-linejoin="round"/>`
  );
}

// --- scene ------------------------------------------------------------------
const cluster = createCluster();
const { nodes, pods, controlPlane, ingress } = cluster;
const out = [];

// Traces + packets (on the ground, under everything).
const { entry, toNodes } = tracePaths(cluster);
const paths = [entry, ...toNodes];
out.push(`<g fill="none" stroke="${C.trace}" stroke-opacity=".45" stroke-width="1.5">${paths.map((p) => `<polyline points="${poly(p)}"/>`).join("")}</g>`);
const packets = [];
paths.forEach((p, pi) => {
  const total = pathLength(p);
  const per = pi === 0 ? 3 : 2;
  for (let k = 0; k < per; k++) {
    const q = project(pathPoint(p, packetU(k, per, pi, 0, total), [0, 0, 0], total));
    packets.push(`<circle cx="${f(q.x)}" cy="${f(q.y)}" r="4"/>`);
  }
});
out.push(`<g fill="${C.flow}" filter="url(#g)">${packets.join("")}</g>`);

// Blocks, back to front.
const blocks = [];
const cp = controlPlane.position;
blocks.push({ z: cp[2], svg: box(cp[0], 0, cp[2], CONTROL_PLANE_SIZE[0], CONTROL_PLANE_SIZE[1], CONTROL_PLANE_SIZE[2], C.controlPlane, C.flow, 0.7) });
const ig = ingress.position;
blocks.push({ z: ig[2], svg: box(ig[0], 0, ig[2], INGRESS_SIZE[0], INGRESS_SIZE[1], INGRESS_SIZE[2], C.slab, C.flow, 0.7) });
nodes.forEach((n) => {
  let svg = box(n.position[0], 0, n.position[2], n.size[0], NODE_H, n.size[1], C.slab, C.edge);
  const p = [0, 0, 0];
  for (let s = 0; s < SLOT_COLS * SLOT_ROWS; s++) {
    slotPosition(n, s, p);
    const h = SLOT_SIZE / 2, y = p[1] + 0.002;
    svg += `<polygon points="${poly([[p[0] - h, y, p[2] - h], [p[0] + h, y, p[2] - h], [p[0] + h, y, p[2] + h], [p[0] - h, y, p[2] + h]])}" fill="none" stroke="${C.slot}" stroke-width="1"/>`;
  }
  // pods in this node, back row first
  pods
    .filter((pod) => pod.nodeId === n.id)
    .map((pod) => ({ pod, p: slotPosition(n, pod.slot) }))
    .sort((a, b) => a.p[2] - b.p[2] || b.p[0] - a.p[0])
    .forEach(({ p: q }) => {
      svg += box(q[0], q[1], q[2], POD_SIZE, POD_H, POD_SIZE, C.podBody, C.edge, 0.6);
      const zf = q[2] + POD_SIZE / 2 + 0.002, lw = POD_SIZE * 0.32, y0 = q[1] + POD_H * 0.42, y1 = q[1] + POD_H * 0.58;
      svg += `<polygon points="${poly([[q[0] - lw, y0, zf], [q[0] + lw, y0, zf], [q[0] + lw, y1, zf], [q[0] - lw, y1, zf]])}" fill="${C.running}" filter="url(#g)"/>`;
    });
  blocks.push({ z: n.position[2], svg });
});
blocks.sort((a, b) => a.z - b.z);
blocks.forEach((b) => out.push(b.svg));

// Labels: an affine map from face coordinates (world units, y down) to screen.
labelSpecs(cluster).forEach((spec) => {
  const [cx, cy, cz] = spec.center;
  const o = project([cx - spec.width / 2, cy + spec.height / 2, cz + 0.002]);
  const ex = project([cx - spec.width / 2 + 1, cy + spec.height / 2, cz + 0.002]);
  const ey = project([cx - spec.width / 2, cy + spec.height / 2 - 1, cz + 0.002]);
  const m = [ex.x - o.x, ex.y - o.y, ey.x - o.x, ey.y - o.y, o.x, o.y].map((v) => Math.round(v * 1000) / 1000);
  const items = spec.items.map((it) =>
    `<text x="${it.x}" y="${it.y}" font-size="${it.size}" font-weight="${it.weight}" fill="${C[it.color]}"` +
    `${it.align === "right" ? ' text-anchor="end"' : ""} dominant-baseline="central">${it.text}</text>`
  );
  out.push(`<g transform="matrix(${m.join(" ")})">${items.join("")}</g>`);
});

const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">` +
  `<defs><filter id="g" x="-50%" y="-50%" width="200%" height="200%">` +
  `<feGaussianBlur stdDeviation="3" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>` +
  `<g font-family="${FONT}">${out.join("")}</g>` +
  `</svg>\n`;

const OUT = process.env.OUT ?? "public/hero/cluster-poster.svg";
if (!process.env.OUT) mkdirSync("public/hero", { recursive: true });
writeFileSync(OUT, svg);
console.log(`${OUT} ${(Buffer.byteLength(svg) / 1024).toFixed(1)} KB`);
