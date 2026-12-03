// Generates public/hero/cluster-poster.svg: a static render of the hero
// cluster (default seed) projected through the same camera as stage 0 of the
// live scene, so the poster -> canvas cross-fade lines up.
//   node scripts/make-poster.mjs
import { writeFileSync, mkdirSync } from "node:fs";
import { createCluster } from "../lib/cluster.js";
import {
  CAMERA_FOV,
  CAMERA_PRESETS,
  POSTER_SIZE,
  PALETTE,
  arcPoint,
  podPosition,
} from "../lib/heroScene.js";

const { width: W, height: H } = POSTER_SIZE;
const C = PALETTE.dark;

// --- camera -----------------------------------------------------------------
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (a) => { const l = Math.hypot(...a); return a.map((v) => v / l); };

const { position: eye, target } = CAMERA_PRESETS[0];
const fwd = norm(sub(target, eye));
const right = norm(cross(fwd, [0, 1, 0]));
const up = cross(right, fwd);
const tanHalf = Math.tan(((CAMERA_FOV / 2) * Math.PI) / 180);
const focal = H / 2 / tanHalf; // px per world unit at depth 1

function project(p) {
  const d = sub(p, eye);
  const z = dot(d, fwd);
  return {
    x: W / 2 + (dot(d, right) / z) * focal,
    y: H / 2 - (dot(d, up) / z) * focal,
    z,
    s: focal / z, // world -> px scale at this depth
  };
}
const f = (n) => Math.round(n * 10) / 10;
const pts = (list) => list.map((p) => `${f(p.x)},${f(p.y)}`).join(" ");

// --- scene ------------------------------------------------------------------
const { nodes, pods, edges } = createCluster();
const byId = Object.fromEntries(nodes.map((n) => [n.id, n]));

function ring(center, r, y = 0, seg = 40) {
  const out = [];
  for (let i = 0; i < seg; i++) {
    const a = (i / seg) * Math.PI * 2;
    out.push(project([center[0] + Math.cos(a) * r, center[1] + y, center[2] + Math.sin(a) * r]));
  }
  return out;
}

const parts = [];

// Edges (arcs) with a few packets.
const edgeSvg = [];
const packetSvg = [];
edges.forEach(([a, b], ei) => {
  const A = byId[a].position, B = byId[b].position;
  const line = [];
  for (let i = 0; i <= 20; i++) line.push(project(arcPoint(A, B, i / 20)));
  edgeSvg.push(`<polyline points="${pts(line)}"/>`);
  for (let k = 0; k < 3; k++) {
    const u = (k / 3 + ei * 0.13) % 1;
    const p = project(arcPoint(A, B, u));
    packetSvg.push(`<circle cx="${f(p.x)}" cy="${f(p.y)}" r="${f(Math.max(2.5, p.s * 0.045))}"/>`);
  }
});
parts.push(`<g fill="none" stroke="${C.flow}" stroke-opacity=".32" stroke-width="1.5">${edgeSvg.join("")}</g>`);
parts.push(`<g fill="${C.flow}" filter="url(#g)">${packetSvg.join("")}</g>`);

// Depth-sorted nodes and pods (far first).
const items = [];
nodes.forEach((n) => {
  const c = project(n.position);
  items.push({ z: c.z, svg: nodeSvg(n, c) });
});
pods.forEach((p, i) => {
  const pos = project(podPosition(byId[p.nodeId], p, i, 0));
  items.push({
    z: pos.z,
    svg: `<circle cx="${f(pos.x)}" cy="${f(pos.y)}" r="${f(pos.s * 0.075)}" fill="${C.running}" filter="url(#g)"/>`,
  });
});
items.sort((a, b) => b.z - a.z);

function nodeSvg(n, c) {
  const r = c.s * 0.34;
  const hex = [];
  for (let i = 0; i < 6; i++) {
    const a = Math.PI / 6 + (i * Math.PI) / 3;
    hex.push({ x: c.x + Math.cos(a) * r, y: c.y + Math.sin(a) * r });
  }
  const tri = [hex[1], hex[3], hex[5]];
  const footprint = ring(n.position, 0.5, -0.38, 32);
  const orbit = ring(n.position, 0.75, 0, 40);
  return [
    `<polygon points="${pts(footprint)}" fill="${C.running}" fill-opacity=".07" stroke="${C.running}" stroke-opacity=".25"/>`,
    `<polygon points="${pts(orbit)}" fill="none" stroke="${C.running}" stroke-opacity=".14"/>`,
    `<polygon points="${pts(hex)}" fill="${C.nodeBody}" stroke="${C.nodeWire}" stroke-width="1.6" filter="url(#g)"/>`,
    `<polygon points="${pts(tri)}" fill="none" stroke="${C.nodeWire}" stroke-opacity=".6"/>`,
    `<path d="M${pts([hex[0], tri[2], hex[4]]).replace(/ /g, " L")}M${f(hex[2].x)},${f(hex[2].y)} L${f(tri[0].x)},${f(tri[0].y)}" fill="none" stroke="${C.nodeWire}" stroke-opacity=".35"/>`,
  ].join("");
}
parts.push(...items.map((i) => i.svg));

const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">` +
  `<defs><filter id="g" x="-50%" y="-50%" width="200%" height="200%">` +
  `<feGaussianBlur stdDeviation="4" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>` +
  parts.join("") +
  `</svg>\n`;

mkdirSync("public/hero", { recursive: true });
writeFileSync("public/hero/cluster-poster.svg", svg);
console.log(`public/hero/cluster-poster.svg ${(Buffer.byteLength(svg) / 1024).toFixed(1)} KB`);
