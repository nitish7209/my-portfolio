"use client";
// The live hero cluster: an isometric Kubernetes diagram. Loaded lazily by
// HeroCanvas (never statically imported by a page) so three / R3F /
// postprocessing stay out of the initial bundle.
//
// Per-frame motion (pod lifecycle animation, packets, LED blinks) mutates refs
// and instanced buffers inside useFrame; React state never changes per frame.
// stepHealth runs on a ~250 ms cadence and reports kubectl events through
// `onEvents` and alert transitions through `onAlert` (at most 4 Hz). The
// monitoring block's mini graph redraws on that same tick, never per frame.
import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { EffectComposer, Bloom } from "@react-three/postprocessing";
import { BoxGeometry, CanvasTexture, Color, EdgesGeometry, Object3D, SRGBColorSpace } from "three";
import { alertFor } from "../../lib/alerts";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { createCluster, stepHealth, PHASE_MS } from "../../lib/cluster";
import { podEvents, KUBECTL_STATUS } from "../../lib/podEvents";
import {
  ALERTMANAGER_SIZE,
  ARGOCD_SIZE,
  CAMERA_FOV,
  CAMERA_PRESETS,
  CONTROL_PLANE_SIZE,
  GRAPH,
  GRAPH_THRESHOLD,
  INGRESS_SIZE,
  LOGOS,
  MONITORING_SIZE,
  LIGHT,
  NODE_H,
  PALETTE,
  POD_H,
  POD_SIZE,
  SLOT_COLS,
  SLOT_ROWS,
  SLOT_SIZE,
  TAG,
  graphSample,
  labelSpecs,
  observabilityPaths,
  packetU,
  pathLength,
  pathPoint,
  slotPosition,
  tagRange,
  tracePaths,
} from "../../lib/heroScene";
import CameraRig from "./CameraRig";

const HEALTH_TICK = 0.25; // seconds between stepHealth calls
const MAX_TILT = 0.035; // rad, cursor parallax (small: keep the iso read)
const TILT_DAMPING = 3;
const LABEL_PPU = 320; // label texture pixels per world unit
const LED_GLOW = 2.4; // HDR multiplier for LEDs/packets when bloom is on
const PACKET = 0.085;
const [TAG_W, TAG_H] = TAG.canvas; // tag canvas px (fits "worker-xxxx-xxx ContainerCreating")
const SCRAPE_SPEED = 0.45; // scrape pulses per second along each scrape line

// "low" drops the pods in the last slots, so it is a subset of the poster.
function buildCluster(quality) {
  const c = createCluster();
  if (quality === "low") c.pods = c.pods.filter((p) => p.slot < 4);
  return c;
}

function monoFamily() {
  const v = getComputedStyle(document.body).getPropertyValue("--font-geist-mono").trim();
  return `${v ? v + ", " : ""}ui-monospace, SFMono-Regular, Menlo, monospace`;
}

// --- logos -----------------------------------------------------------------
// Self-hosted SVGs decoded once per page through Image; faces draw without the
// logo until it has loaded.
const logoImages = new Map(); // src -> HTMLImageElement (decoded)
const logoLoads = new Map(); // src -> Promise<void>
function loadLogo(src) {
  if (!logoLoads.has(src)) {
    const img = new Image();
    img.decoding = "async";
    img.src = src;
    logoLoads.set(
      src,
      img
        .decode()
        .then(() => void logoImages.set(src, img))
        .catch(() => {})
    );
  }
  return logoLoads.get(src);
}

// --- labels ----------------------------------------------------------------
function drawLabel(canvas, spec, colors) {
  const ctx = canvas.getContext("2d");
  const family = monoFamily();
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.textBaseline = "middle";
  for (const it of spec.items) {
    if (it.logo) {
      const img = logoImages.get(LOGOS[it.logo]);
      const px = it.size * LABEL_PPU;
      if (img) {
        try {
          ctx.drawImage(img, it.x * LABEL_PPU, it.y * LABEL_PPU - px / 2, px, px);
        } catch {
          // an undecodable SVG just leaves the face without its logo
        }
      }
      continue;
    }
    ctx.font = `${it.weight} ${Math.round(it.size * LABEL_PPU)}px ${family}`;
    ctx.fillStyle = colors[it.color];
    ctx.textAlign = it.align === "right" ? "right" : "left";
    ctx.fillText(it.text, it.x * LABEL_PPU, it.y * LABEL_PPU);
  }
}

// Texture mutation lives in plain functions (not inline in hooks) so the
// React Compiler lint does not treat the memoised texture as frozen.
function paintLabel(texture, spec, colors, gl) {
  drawLabel(texture.image, spec, colors);
  texture.anisotropy = gl.capabilities.getMaxAnisotropy();
  texture.needsUpdate = true;
}
function paintTag(texture, pod, colors, dark) {
  drawTag(texture.image, pod.name, pod.status, colors, dark);
  texture.needsUpdate = true;
}

function FaceLabel({ spec, colors }) {
  const gl = useThree((s) => s.gl);
  const texture = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(spec.width * LABEL_PPU);
    canvas.height = Math.round(spec.height * LABEL_PPU);
    const t = new CanvasTexture(canvas);
    t.colorSpace = SRGBColorSpace;
    return t;
  }, [spec]);
  useEffect(() => {
    let alive = true;
    const draw = () => {
      if (alive) paintLabel(texture, spec, colors, gl);
    };
    draw();
    // redraw once the web font is in (the first draw may use the fallback)
    document.fonts?.ready.then(draw);
    // and once each logo has decoded
    for (const it of spec.items) if (it.logo) loadLogo(LOGOS[it.logo]).then(draw);
    return () => {
      alive = false;
    };
  }, [texture, spec, colors, gl]);
  useEffect(() => () => texture.dispose(), [texture]);
  const [x, y, z] = spec.center;
  return (
    <mesh position={[x, y, z + 0.003]}>
      <planeGeometry args={[spec.width, spec.height]} />
      <meshBasicMaterial map={texture} transparent depthWrite={false} toneMapped={false} />
    </mesh>
  );
}

// --- blocks ----------------------------------------------------------------
function Block({ position, size, color, edge, edgeOpacity = 0.9, y0 = 0 }) {
  const [w, h, d] = size;
  const edges = useMemo(() => new EdgesGeometry(new BoxGeometry(w, h, d)), [w, h, d]);
  useEffect(() => () => edges.dispose(), [edges]);
  return (
    <group position={[position[0], y0 + h / 2, position[2]]}>
      <mesh>
        <boxGeometry args={[w, h, d]} />
        <meshLambertMaterial color={color} />
      </mesh>
      <lineSegments geometry={edges}>
        <lineBasicMaterial color={edge} transparent opacity={edgeOpacity} />
      </lineSegments>
    </group>
  );
}

function Slots({ nodes, colors }) {
  const positions = useMemo(() => {
    const out = [];
    const p = [0, 0, 0];
    const h = SLOT_SIZE / 2;
    for (const n of nodes) {
      for (let s = 0; s < SLOT_COLS * SLOT_ROWS; s++) {
        slotPosition(n, s, p);
        const y = p[1] + 0.003;
        const c = [
          [p[0] - h, y, p[2] - h],
          [p[0] + h, y, p[2] - h],
          [p[0] + h, y, p[2] + h],
          [p[0] - h, y, p[2] + h],
        ];
        for (let i = 0; i < 4; i++) out.push(...c[i], ...c[(i + 1) % 4]);
      }
    }
    return new Float32Array(out);
  }, [nodes]);
  return (
    <lineSegments>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <lineBasicMaterial color={colors.slot} />
    </lineSegments>
  );
}

const segmentPositions = (paths) => {
  const out = [];
  for (const p of paths) for (let i = 1; i < p.length; i++) out.push(...p[i - 1], ...p[i]);
  return new Float32Array(out);
};

function Traces({ paths, color, opacity }) {
  const positions = useMemo(() => segmentPositions(paths), [paths]);
  return (
    <lineSegments>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <lineBasicMaterial color={color} transparent opacity={opacity} />
    </lineSegments>
  );
}

// --- observability -----------------------------------------------------------

// Dashed scrape lines node -> monitoring.
function ScrapeLines({ paths, color, opacity }) {
  const ref = useRef(null);
  const positions = useMemo(() => segmentPositions(paths), [paths]);
  useLayoutEffect(() => {
    ref.current?.computeLineDistances();
  }, [positions]);
  return (
    <lineSegments ref={ref}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <lineDashedMaterial color={color} dashSize={0.13} gapSize={0.09} transparent opacity={opacity} />
    </lineSegments>
  );
}

// Small pulses travelling along paths. `speed` is laps per second; with
// `simRef` + `when`, pulses only show while the alert is in that state.
function PathPulses({ paths, perPath = 1, speed, color, opacity = 1, size = PACKET, simRef, when }) {
  const ref = useRef(null);
  const list = useMemo(() => {
    const out = [];
    paths.forEach((path, pi) => {
      const total = pathLength(path);
      for (let k = 0; k < perPath; k++) out.push({ path, total, offset: k / perPath + pi * 0.29 });
    });
    return out;
  }, [paths, perPath]);
  const scratch = useMemo(() => ({ obj: new Object3D(), p: [0, 0, 0] }), []);
  useFrame((state) => {
    const mesh = ref.current;
    if (!mesh) return;
    const on = !when || simRef?.current.alert?.state === when;
    const t = state.scene.userData.simTime ?? 0;
    const { obj, p } = scratch;
    for (let i = 0; i < list.length; i++) {
      const e = list[i];
      const u = (((t * speed + e.offset) % 1) + 1) % 1;
      pathPoint(e.path, u, p, e.total);
      obj.position.set(p[0], p[1] + size / 2, p[2]);
      obj.scale.setScalar(on ? Math.max(0.001, Math.sin(Math.PI * u)) : 0.001);
      obj.updateMatrix();
      mesh.setMatrixAt(i, obj.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  });
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, list.length]} frustumCulled={false}>
      <boxGeometry args={[size * 1.6, size, size]} />
      <meshBasicMaterial color={color} transparent={opacity < 1} opacity={opacity} toneMapped={false} />
    </instancedMesh>
  );
}

// The monitoring block's mini graph: a bar sparkline with an alert threshold,
// redrawn only when the health tick has advanced (<= 4 Hz). Bars sampled while
// the alert fires spike past the threshold in red.

function drawGraph(canvas, st, colors, dark) {
  const ctx = canvas.getContext("2d");
  const W = canvas.width;
  const H = canvas.height;
  ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = dark ? "rgba(9,9,11,0.85)" : "rgba(255,255,255,0.9)";
  ctx.strokeStyle = colors.edge;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(2, 2, W - 4, H - 4, 14);
  ctx.fill();
  ctx.stroke();
  const pad = 14;
  const n = st.values.length;
  const step = (W - pad * 2) / n;
  const base = H - pad;
  const span = H - pad * 2;
  // alert threshold
  ctx.strokeStyle = colors.alert;
  ctx.globalAlpha = 0.55;
  ctx.lineWidth = 2;
  ctx.setLineDash([8, 6]);
  ctx.beginPath();
  ctx.moveTo(pad, base - span * GRAPH_THRESHOLD);
  ctx.lineTo(W - pad, base - span * GRAPH_THRESHOLD);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.globalAlpha = 1;
  for (let i = 0; i < n; i++) {
    const j = (st.head + i) % n; // oldest first
    const h = Math.max(4, st.values[j] * span);
    ctx.fillStyle = st.hot[j] ? colors.alert : colors.running;
    ctx.fillRect(pad + i * step + 1.5, base - h, step - 3, h);
  }
}
function paintGraph(texture, st, colors, dark, gl) {
  drawGraph(texture.image, st, colors, dark);
  texture.anisotropy = gl.capabilities.getMaxAnisotropy();
  texture.needsUpdate = true;
}

function MonitorGraph({ spec, simRef, colors, dark }) {
  const gl = useThree((s) => s.gl);
  const texture = useMemo(() => {
    const canvas = document.createElement("canvas");
    [canvas.width, canvas.height] = GRAPH.canvas;
    const t = new CanvasTexture(canvas);
    t.colorSpace = SRGBColorSpace;
    return t;
  }, []);
  useEffect(() => () => texture.dispose(), [texture]);
  const st = useRef(null);
  if (st.current === null) {
    const values = new Float32Array(GRAPH.samples);
    for (let i = 0; i < values.length; i++) values[i] = graphSample(i - values.length, false);
    st.current = { values, hot: new Uint8Array(GRAPH.samples), head: 0, n: 0, seen: -1 };
  }
  useLayoutEffect(() => {
    paintGraph(texture, st.current, colors, dark, gl);
  }, [texture, colors, dark, gl]);
  useFrame(() => {
    const g = st.current;
    if (simRef.current.tick === g.seen) return;
    g.seen = simRef.current.tick;
    const firing = simRef.current.alert?.state === "firing";
    g.values[g.head] = graphSample(g.n++, firing);
    g.hot[g.head] = firing ? 1 : 0;
    g.head = (g.head + 1) % g.values.length;
    paintGraph(texture, g, colors, dark, gl);
  });
  const [cx, cy, cz] = spec.center;
  const x = cx - spec.width / 2 + GRAPH.x + GRAPH.w / 2;
  const y = cy + spec.height / 2 - GRAPH.y - GRAPH.h / 2;
  return (
    <mesh position={[x, y, cz + 0.005]}>
      <planeGeometry args={[GRAPH.w, GRAPH.h]} />
      <meshBasicMaterial map={texture} transparent depthWrite={false} toneMapped={false} />
    </mesh>
  );
}

// Status LED on the alertmanager face: blinks red while firing, green once
// resolved, dim otherwise.
function AlertLed({ position, simRef, colors, glow }) {
  const ref = useRef(null);
  const tones = useMemo(
    () => ({
      firing: new Color(colors.alert).multiplyScalar(glow ? LED_GLOW : 1),
      resolved: new Color(colors.running).multiplyScalar(glow ? LED_GLOW : 1),
      idle: new Color(colors.slot),
    }),
    [colors, glow]
  );
  useFrame((state) => {
    const m = ref.current;
    if (!m) return;
    const a = simRef.current.alert;
    const t = state.scene.userData.simTime ?? 0;
    const blinkOn = Math.floor(t / 0.22) % 2 === 0;
    m.color.copy(a?.state === "firing" ? (blinkOn ? tones.firing : tones.idle) : a ? tones.resolved : tones.idle);
  });
  return (
    <mesh position={position}>
      <planeGeometry args={[0.11, 0.11]} />
      <meshBasicMaterial ref={ref} toneMapped={false} />
    </mesh>
  );
}

function Packets({ paths, perPath, colors, glow, scale = 1 }) {
  const ref = useRef(null);
  const list = useMemo(() => {
    const out = [];
    paths.forEach((path, pi) => {
      const total = pathLength(path);
      const n = pi === 0 ? perPath + 1 : perPath;
      for (let k = 0; k < n; k++) out.push({ path, pi, k, n, total });
    });
    return out;
  }, [paths, perPath]);
  const scratch = useMemo(() => ({ obj: new Object3D(), p: [0, 0, 0] }), []);
  const color = useMemo(() => new Color(colors.packet).multiplyScalar(glow ? LED_GLOW : 1), [colors, glow]);

  useFrame((state) => {
    const mesh = ref.current;
    if (!mesh) return;
    const t = state.scene.userData.simTime ?? 0;
    const { obj, p } = scratch;
    for (let i = 0; i < list.length; i++) {
      const e = list[i];
      const u = packetU(e.k, e.n, e.pi, t, e.total);
      pathPoint(e.path, u, p, e.total);
      // grow in / shrink out at the ends of a trace
      const s = Math.min(1, u / 0.06, (1 - u) / 0.06);
      obj.position.set(p[0], p[1] + (PACKET * scale) / 2, p[2]);
      obj.scale.setScalar(Math.max(0.001, s) * scale);
      obj.updateMatrix();
      mesh.setMatrixAt(i, obj.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh ref={ref} args={[undefined, undefined, list.length]} frustumCulled={false}>
      <boxGeometry args={[PACKET * 1.6, PACKET, PACKET]} />
      <meshBasicMaterial color={color} toneMapped={false} />
    </instancedMesh>
  );
}

// --- pods ------------------------------------------------------------------
const easeOutCubic = (k) => 1 - (1 - k) ** 3;
function easeOutBounce(k) {
  const n = 7.5625;
  const d = 2.75;
  if (k < 1 / d) return n * k * k;
  if (k < 2 / d) return n * (k -= 1.5 / d) * k + 0.75;
  if (k < 2.5 / d) return n * (k -= 2.25 / d) * k + 0.9375;
  return n * (k -= 2.625 / d) * k + 0.984375;
}

function drawTag(canvas, name, status, colors, dark) {
  const ctx = canvas.getContext("2d");
  const family = monoFamily();
  const W = canvas.width;
  const H = canvas.height;
  ctx.clearRect(0, 0, W, H);
  const label = KUBECTL_STATUS[status];
  const tone = status === "running" ? colors.running : status === "creating" ? colors.creating : colors.crashing;
  ctx.font = `500 34px ${family}`;
  const nameW = ctx.measureText(name).width;
  ctx.font = `600 34px ${family}`;
  const statW = ctx.measureText(label).width;
  const pad = 22;
  const gap = 20;
  const w = Math.min(W - 4, pad * 2 + nameW + gap + statW);
  const x = (W - w) / 2;
  ctx.fillStyle = dark ? "rgba(9,9,11,0.88)" : "rgba(255,255,255,0.92)";
  ctx.strokeStyle = tone;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(x, 4, w, H - 8, 14);
  ctx.fill();
  ctx.stroke();
  ctx.textBaseline = "middle";
  ctx.textAlign = "left";
  ctx.font = `500 34px ${family}`;
  ctx.fillStyle = colors.label;
  ctx.fillText(name, x + pad, H / 2 + 1);
  ctx.font = `600 34px ${family}`;
  ctx.fillStyle = tone;
  ctx.fillText(label, x + pad + nameW + gap, H / 2 + 1);
}

function Pods({ nodes, initialPods, colors, dark, glow, onEvents, onAlert, simRef }) {
  const bodies = useRef(null);
  const leds = useRef(null);
  const tag = useRef(null);
  const pods = useRef(initialPods.map((p) => ({ ...p, since: 0 })));
  const tick = useRef(0);
  const shownTag = useRef("");
  const byId = useMemo(() => Object.fromEntries(nodes.map((n) => [n.id, n])), [nodes]);
  const tagX = useMemo(() => tagRange({ nodes }), [nodes]);
  const slots = useMemo(() => initialPods.map((p) => slotPosition(byId[p.nodeId], p.slot)), [initialPods, byId]);
  const palette = useMemo(
    () => ({
      body: new Color(colors.podBody),
      bodyCrash: new Color(colors.podBody).lerp(new Color(colors.crashing), 0.55),
      running: new Color(colors.running).multiplyScalar(glow ? LED_GLOW : 1),
      crashing: new Color(colors.crashing).multiplyScalar(glow ? LED_GLOW : 1),
      creating: new Color(colors.creating).multiplyScalar(glow ? LED_GLOW : 1),
      off: new Color(colors.podBody),
    }),
    [colors, glow]
  );
  const scratch = useMemo(() => ({ obj: new Object3D(), col: new Color() }), []);
  const bodyColor = useMemo(() => initialPods.map(() => new Color()), [initialPods]);
  const tagTexture = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = TAG_W;
    canvas.height = TAG_H;
    const t = new CanvasTexture(canvas);
    t.colorSpace = SRGBColorSpace;
    return t;
  }, []);
  useEffect(() => () => tagTexture.dispose(), [tagTexture]);
  // a fresh simulation (quality change) starts without an alert
  useEffect(() => {
    simRef.current.alert = null;
    onAlert?.(null);
  }, [simRef, onAlert]);
  const geo = useMemo(() => new RoundedBoxGeometry(POD_SIZE, POD_H, POD_SIZE, 2, 0.035), []);
  useEffect(() => () => geo.dispose(), [geo]);

  useLayoutEffect(() => {
    bodyColor.forEach((c, i) => {
      c.copy(palette.body);
      bodies.current?.setColorAt(i, c);
      leds.current?.setColorAt(i, palette.running);
    });
    if (bodies.current?.instanceColor) bodies.current.instanceColor.needsUpdate = true;
    if (leds.current?.instanceColor) leds.current.instanceColor.needsUpdate = true;
    shownTag.current = ""; // theme change: redraw the tag
  }, [bodyColor, palette]);

  useFrame((state, delta) => {
    const body = bodies.current;
    const led = leds.current;
    if (!body || !led) return;
    const t = state.scene.userData.simTime ?? 0;
    const now = t * 1000;
    const dt = Math.min(delta, 0.1);

    tick.current += dt;
    if (tick.current >= HEALTH_TICK) {
      tick.current = 0;
      const prev = pods.current;
      pods.current = stepHealth(prev, { now });
      const events = podEvents(prev, pods.current, now);
      if (events.length) onEvents?.(events);
      const s = simRef.current;
      const alert = alertFor(pods.current, s.alert, now);
      s.tick++;
      if (alert !== s.alert) {
        s.alert = alert;
        onAlert?.(alert);
      }
    }

    const k = 1 - Math.exp(-dt * 10);
    const { obj, col } = scratch;
    const list = pods.current;
    let focus = null;
    for (let i = 0; i < list.length; i++) {
      const pod = list[i];
      const s = slots[i];
      const tau = now - (pod.since ?? 0);
      let x = s[0];
      let y = s[1];
      let scale = 1;
      let bodyTarget = palette.body;
      if (pod.status === "crashing") {
        const on = Math.floor(tau / 220) % 2 === 0;
        col.copy(on ? palette.crashing : palette.off);
        bodyTarget = palette.bodyCrash;
        if (tau < 700) x += Math.sin(tau * 0.07) * 0.02 * (1 - tau / 700);
        focus = pod;
      } else if (pod.status === "evicted") {
        const e = easeOutCubic(Math.min(1, tau / PHASE_MS.evicted));
        y += e * 0.9;
        scale = Math.max(0.001, 1 - 0.9 * e);
        col.copy(palette.crashing).multiplyScalar(1 - 0.7 * e);
        bodyTarget = palette.bodyCrash;
        focus = pod;
      } else if (pod.status === "creating") {
        const e = easeOutBounce(Math.min(1, tau / 600));
        y += (1 - e) * 1.6;
        const on = Math.floor(tau / 180) % 2 === 0;
        col.copy(on ? palette.creating : palette.off);
        focus = pod;
      } else {
        col.copy(palette.running);
        if (pod.since && tau < 1600) focus = pod;
      }
      // a fresh cube starts with the plain body colour (no fade from red)
      if (pod.status === "creating" && tau < 50) bodyColor[i].copy(palette.body);
      else bodyColor[i].lerp(bodyTarget, k);

      obj.position.set(x, y + (POD_H / 2) * scale, s[2]);
      obj.scale.setScalar(scale);
      obj.updateMatrix();
      body.setMatrixAt(i, obj.matrix);
      body.setColorAt(i, bodyColor[i]);
      // LED strip on the front face
      obj.position.set(x, y + POD_H * 0.5 * scale, s[2] + (POD_SIZE / 2 + 0.004) * scale);
      obj.updateMatrix();
      led.setMatrixAt(i, obj.matrix);
      led.setColorAt(i, col);
    }
    body.instanceMatrix.needsUpdate = true;
    body.instanceColor.needsUpdate = true;
    led.instanceMatrix.needsUpdate = true;
    led.instanceColor.needsUpdate = true;

    // Floating tag naming the pod the kubectl panel is talking about.
    const sprite = tag.current;
    if (sprite) {
      sprite.visible = Boolean(focus);
      if (focus) {
        const key = `${focus.name}|${focus.status}`;
        if (key !== shownTag.current) {
          shownTag.current = key;
          paintTag(tagTexture, focus, colors, dark);
        }
        const s = slots[list.indexOf(focus)];
        sprite.position.set(Math.max(tagX[0], Math.min(tagX[1], s[0])), s[1] + TAG.lift, s[2]);
      }
    }
  });

  return (
    <>
      <instancedMesh ref={bodies} args={[geo, undefined, initialPods.length]} frustumCulled={false}>
        <meshLambertMaterial />
      </instancedMesh>
      <instancedMesh ref={leds} args={[undefined, undefined, initialPods.length]} frustumCulled={false}>
        <planeGeometry args={[POD_SIZE * 0.64, POD_H * 0.16]} />
        <meshBasicMaterial toneMapped={false} />
      </instancedMesh>
      <sprite ref={tag} visible={false} scale={[TAG.width, (TAG.width * TAG_H) / TAG_W, 1]} renderOrder={10}>
        <spriteMaterial map={tagTexture} transparent depthTest={false} depthWrite={false} toneMapped={false} />
      </sprite>
    </>
  );
}

export function ClusterScene({ quality = "high", dark = true, onEvents, onAlert }) {
  const group = useRef(null);
  const pointer = useRef({ x: 0, y: 0 });
  const simRef = useRef({ tick: 0, alert: null }); // written by Pods on each health tick
  const cluster = useMemo(() => buildCluster(quality), [quality]);
  const paths = useMemo(() => {
    const { entry, toNodes, sync } = tracePaths(cluster);
    return [entry, ...toNodes, sync];
  }, [cluster]);
  const obs = useMemo(() => {
    const { scrapes, alert } = observabilityPaths(cluster);
    return { scrapes, alert: [alert] };
  }, [cluster]);
  const labels = useMemo(() => labelSpecs(cluster), [cluster]);
  const colors = dark ? PALETTE.dark : PALETTE.light;
  const glow = quality === "high" && dark;

  // Track the cursor on window (the canvas sits under hero content and does
  // not receive pointer events).
  useEffect(() => {
    const onMove = (e) => {
      pointer.current.x = (e.clientX / window.innerWidth) * 2 - 1;
      pointer.current.y = (e.clientY / window.innerHeight) * 2 - 1;
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => window.removeEventListener("pointermove", onMove);
  }, []);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.1);
    const ud = state.scene.userData;
    ud.simTime = (ud.simTime ?? 0) + dt;
    const k = 1 - Math.exp(-dt * TILT_DAMPING);
    if (group.current) {
      const r = group.current.rotation;
      r.x += (pointer.current.y * MAX_TILT - r.x) * k;
      r.y += (pointer.current.x * MAX_TILT - r.y) * k;
    }
  });

  const cp = cluster.controlPlane;
  const ig = cluster.ingress;
  const am = cluster.alertmanager;
  const monitorFace = labels.find((l) => l.id === cluster.monitoring.id);
  const [aw, ah, ad] = ALERTMANAGER_SIZE;
  return (
    <>
      <ambientLight intensity={LIGHT.ambient * Math.PI} />
      <directionalLight position={LIGHT.dir} intensity={LIGHT.direct * Math.PI} />
      <group ref={group}>
        <Traces paths={paths} color={colors.trace} opacity={dark ? 0.45 : 0.55} />
        {/* light mode has no bloom halo: slightly larger, deeper-blue packets */}
        <Packets paths={paths} perPath={quality === "low" ? 1 : 2} colors={colors} glow={glow} scale={dark ? 1 : 1.3} />
        <ScrapeLines paths={obs.scrapes} color={colors.trace} opacity={dark ? 0.7 : 0.75} />
        {quality !== "low" && (
          <PathPulses paths={obs.scrapes} speed={SCRAPE_SPEED} color={colors.packet} opacity={dark ? 0.55 : 0.85} size={PACKET * 0.8} />
        )}
        <Traces paths={obs.alert} color={colors.edge} opacity={0.9} />
        <PathPulses paths={obs.alert} perPath={2} speed={0.9} color={colors.alert} simRef={simRef} when="firing" />
        <Block position={cp.position} size={CONTROL_PLANE_SIZE} color={colors.controlPlane} edge={colors.flow} edgeOpacity={0.75} />
        <Block position={ig.position} size={INGRESS_SIZE} color={colors.slab} edge={colors.flow} edgeOpacity={0.75} />
        <Block position={cluster.argocd.position} size={ARGOCD_SIZE} color={colors.slab} edge={colors.flow} edgeOpacity={0.75} />
        <Block position={cluster.monitoring.position} size={MONITORING_SIZE} color={colors.controlPlane} edge={colors.edge} />
        <Block position={am.position} size={ALERTMANAGER_SIZE} color={colors.slab} edge={colors.edge} />
        <MonitorGraph spec={monitorFace} simRef={simRef} colors={colors} dark={dark} />
        <AlertLed position={[am.position[0] - aw / 2 + 1.42, ah / 2, am.position[2] + ad / 2 + 0.005]} simRef={simRef} colors={colors} glow={glow} />
        {cluster.nodes.map((n) => (
          <Block key={n.id} position={n.position} size={[n.size[0], NODE_H, n.size[1]]} color={colors.slab} edge={colors.edge} />
        ))}
        <Slots nodes={cluster.nodes} colors={colors} />
        {labels.map((spec) => (
          <FaceLabel key={spec.id} spec={spec} colors={colors} />
        ))}
        <Pods
          key={quality}
          nodes={cluster.nodes}
          initialPods={cluster.pods}
          colors={colors}
          dark={dark}
          glow={glow}
          onEvents={onEvents}
          onAlert={onAlert}
          simRef={simRef}
        />
      </group>
    </>
  );
}

// Signals readiness from the first frame that is actually rendered (not from
// onCreated: with frameloop "never" nothing renders and the poster would fade
// to a blank canvas).
function FirstFrame({ onReady }) {
  const done = useRef(false);
  useFrame(() => {
    if (done.current) return;
    done.current = true;
    // this callback runs just before the frame is drawn; report after it
    requestAnimationFrame(() => onReady());
  });
  return null;
}

// Canvas wrapper used by HeroCanvas via next/dynamic.
export default function ClusterCanvas({
  quality = "high",
  dark = true,
  stage = 0,
  frameloop = "always",
  onReady,
  onContextLost,
  onEvents,
  onAlert,
}) {
  const bloom = quality === "high" && dark;
  const cbs = useRef({ onReady, onContextLost, onEvents, onAlert });
  useEffect(() => {
    cbs.current = { onReady, onContextLost, onEvents, onAlert };
  });
  const ready = useMemo(() => () => cbs.current.onReady?.(), []);
  const events = useMemo(() => (e) => cbs.current.onEvents?.(e), []);
  const alerts = useMemo(() => (a) => cbs.current.onAlert?.(a), []);

  return (
    <Canvas
      flat
      frameloop={frameloop}
      dpr={quality === "low" ? [1, 1.5] : [1, 2]}
      camera={{ fov: CAMERA_FOV, position: CAMERA_PRESETS[0].position, near: 1, far: 200 }}
      // R3F creates the renderer once, so gl options must not depend on the
      // theme (a toggle would leave the first value in place). Native MSAA
      // stays on; with bloom the composer multisamples its own target.
      gl={{ antialias: true, alpha: true, powerPreference: "default" }}
      style={{ pointerEvents: "none" }}
      onCreated={({ gl }) => {
        gl.domElement.addEventListener(
          "webglcontextlost",
          (e) => {
            e.preventDefault();
            cbs.current.onContextLost?.();
          },
          { once: true }
        );
      }}
    >
      {/* bloom needs an opaque target; match the page background */}
      {bloom && <color attach="background" args={[PALETTE.dark.background]} />}
      <ClusterScene quality={quality} dark={dark} onEvents={events} onAlert={alerts} />
      <CameraRig stage={stage} />
      <FirstFrame onReady={ready} />
      {bloom && (
        <EffectComposer multisampling={4}>
          <Bloom mipmapBlur luminanceThreshold={1} luminanceSmoothing={0.15} intensity={0.7} radius={0.55} />
        </EffectComposer>
      )}
    </Canvas>
  );
}
