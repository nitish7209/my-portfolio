"use client";
// The live hero cluster. Loaded lazily by HeroCanvas (never statically
// imported by a page) so three / R3F / postprocessing stay out of the initial
// bundle.
//
// Per-frame motion (orbits, packets, pulses, colour lerps) mutates refs and
// instanced buffers inside useFrame; React state never changes per frame.
// stepHealth (which clones the pods array) runs on a ~250 ms cadence.
import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { EffectComposer, Bloom } from "@react-three/postprocessing";
import { AdditiveBlending, CanvasTexture, Color, NormalBlending, Object3D } from "three";
import { createCluster, stepHealth } from "../../lib/cluster";
import {
  CAMERA_FOV,
  CAMERA_PRESETS,
  PALETTE,
  arcPoint,
  podPosition,
} from "../../lib/heroScene";
import CameraRig from "./CameraRig";

const HEALTH_TICK = 0.25; // seconds between stepHealth calls
const MAX_TILT = 0.25; // rad
const TILT_DAMPING = 3;
const SPIN = 0.04; // rad/s idle rotation
const PACKET_SPEED = 0.22; // edge lengths per second
const ARC_SEGMENTS = 20;

// "low" keeps every other pod, so it is a subset of the poster's pods.
function buildCluster(quality) {
  const c = createCluster();
  if (quality === "low") c.pods = c.pods.filter((p) => Number(p.id.split("-")[1]) % 2 === 0);
  return c;
}

function makeDotTexture() {
  const s = 64;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = s;
  const ctx = canvas.getContext("2d");
  const g = ctx.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
  g.addColorStop(0, "rgba(255,255,255,1)");
  g.addColorStop(0.35, "rgba(255,255,255,0.9)");
  g.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, s, s);
  return new CanvasTexture(canvas);
}

function Nodes({ nodes, colors, dark }) {
  return nodes.map((n) => (
    <group key={n.id} position={n.position}>
      <mesh>
        <icosahedronGeometry args={[0.34, 0]} />
        <meshStandardMaterial
          color={colors.nodeBody}
          emissive={colors.nodeWire}
          emissiveIntensity={dark ? 0.18 : 0.05}
          roughness={0.45}
          metalness={0.2}
          flatShading
        />
      </mesh>
      <mesh scale={1.02}>
        <icosahedronGeometry args={[0.34, 0]} />
        <meshBasicMaterial color={colors.nodeWire} wireframe transparent opacity={dark ? 0.85 : 0.7} toneMapped={false} />
      </mesh>
      {/* footprint + orbit guide */}
      <mesh position={[0, -0.38, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.5, 40]} />
        <meshBasicMaterial color={colors.running} transparent opacity={dark ? 0.05 : 0.1} depthWrite={false} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.745, 0.755, 64]} />
        <meshBasicMaterial color={colors.running} transparent opacity={dark ? 0.18 : 0.22} depthWrite={false} />
      </mesh>
    </group>
  ));
}

function Edges({ nodes, edges, colors, dark }) {
  const positions = useMemo(() => {
    const byId = Object.fromEntries(nodes.map((n) => [n.id, n.position]));
    const out = new Float32Array(edges.length * ARC_SEGMENTS * 6);
    const p = [0, 0, 0];
    let o = 0;
    for (const [a, b] of edges) {
      for (let i = 0; i < ARC_SEGMENTS; i++) {
        arcPoint(byId[a], byId[b], i / ARC_SEGMENTS, p);
        out.set(p, o);
        arcPoint(byId[a], byId[b], (i + 1) / ARC_SEGMENTS, p);
        out.set(p, o + 3);
        o += 6;
      }
    }
    return out;
  }, [nodes, edges]);
  return (
    <lineSegments>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <lineBasicMaterial color={colors.flow} transparent opacity={dark ? 0.3 : 0.4} depthWrite={false} />
    </lineSegments>
  );
}

function Packets({ nodes, edges, perEdge, colors, dark }) {
  const ref = useRef(null);
  const texture = useMemo(() => makeDotTexture(), []);
  useEffect(() => () => texture.dispose(), [texture]);
  const { ends, positions } = useMemo(() => {
    const byId = Object.fromEntries(nodes.map((n) => [n.id, n.position]));
    const list = [];
    edges.forEach(([a, b], ei) => {
      for (let k = 0; k < perEdge; k++) {
        // alternate direction so traffic flows both ways; offsets match the poster
        list.push({ a: byId[a], b: byId[b], offset: (k / perEdge + ei * 0.13) % 1, dir: k % 2 === 0 ? 1 : -1 });
      }
    });
    const pos = new Float32Array(list.length * 3);
    const p = [0, 0, 0];
    list.forEach((e, i) => pos.set(arcPoint(e.a, e.b, e.offset, p), i * 3));
    return { ends: list, positions: pos };
  }, [nodes, edges, perEdge]);

  const p = useMemo(() => [0, 0, 0], []);
  useFrame((state) => {
    const pts = ref.current;
    if (!pts) return;
    const t = state.scene.userData.simTime ?? 0;
    const attr = pts.geometry.attributes.position;
    for (let i = 0; i < ends.length; i++) {
      const e = ends[i];
      const u = (((e.offset + e.dir * t * PACKET_SPEED) % 1) + 1) % 1;
      arcPoint(e.a, e.b, u, p);
      attr.array[i * 3] = p[0];
      attr.array[i * 3 + 1] = p[1];
      attr.array[i * 3 + 2] = p[2];
    }
    attr.needsUpdate = true;
  });

  return (
    <points ref={ref} frustumCulled={false}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial
        map={texture}
        color={colors.flow}
        size={0.16}
        sizeAttenuation
        transparent
        depthWrite={false}
        blending={dark ? AdditiveBlending : NormalBlending}
        toneMapped={false}
      />
    </points>
  );
}

function Pods({ nodes, initialPods, colors, glow }) {
  const ref = useRef(null);
  const pods = useRef(initialPods);
  const tick = useRef(0);
  const byId = useMemo(() => Object.fromEntries(nodes.map((n) => [n.id, n])), [nodes]);
  const palette = useMemo(
    () => ({
      running: new Color(colors.running).multiplyScalar(glow ? 1.6 : 1),
      failing: new Color(colors.failing).multiplyScalar(glow ? 2 : 1),
      healing: new Color(colors.healing).multiplyScalar(glow ? 2.4 : 1.1),
    }),
    [colors, glow]
  );
  const scratch = useMemo(() => ({ obj: new Object3D(), col: new Color(), tgt: new Color(), p: [0, 0, 0] }), []);
  // current per-pod colour, lerped toward the status colour each frame
  const current = useMemo(() => initialPods.map(() => new Color()), [initialPods]);

  useLayoutEffect(() => {
    const mesh = ref.current;
    if (!mesh) return;
    current.forEach((c, i) => {
      c.copy(palette.running);
      mesh.setColorAt(i, c);
    });
    mesh.instanceColor.needsUpdate = true;
  }, [current, palette]);

  useFrame((state, delta) => {
    const mesh = ref.current;
    if (!mesh) return;
    const t = state.scene.userData.simTime ?? 0;
    const dt = Math.min(delta, 0.1);

    tick.current += dt;
    if (tick.current >= HEALTH_TICK) {
      tick.current = 0;
      pods.current = stepHealth(pods.current, { now: t * 1000 });
    }

    const k = 1 - Math.exp(-dt * 10);
    const { obj, col, tgt, p } = scratch;
    const list = pods.current;
    for (let i = 0; i < list.length; i++) {
      const pod = list[i];
      podPosition(byId[pod.nodeId], pod, i, t, p);
      let scale = 1;
      if (pod.status === "failing") {
        const pulse = 0.5 + 0.5 * Math.sin(t * 12);
        tgt.copy(palette.failing).multiplyScalar(0.7 + 0.5 * pulse);
        scale = 1.15 + 0.35 * pulse;
      } else if (pod.status === "healing") {
        tgt.copy(palette.healing);
        scale = 1.3;
      } else {
        tgt.copy(palette.running);
      }
      current[i].lerp(tgt, k);
      obj.position.set(p[0], p[1], p[2]);
      obj.scale.setScalar(scale);
      obj.updateMatrix();
      mesh.setMatrixAt(i, obj.matrix);
      mesh.setColorAt(i, col.copy(current[i]));
    }
    mesh.instanceMatrix.needsUpdate = true;
    mesh.instanceColor.needsUpdate = true;
  });

  return (
    <instancedMesh ref={ref} args={[undefined, undefined, initialPods.length]} frustumCulled={false}>
      <sphereGeometry args={[0.075, 16, 12]} />
      <meshBasicMaterial toneMapped={false} />
    </instancedMesh>
  );
}

export function ClusterScene({ quality = "high", dark = true }) {
  const outer = useRef(null);
  const inner = useRef(null);
  const pointer = useRef({ x: 0, y: 0 });
  const cluster = useMemo(() => buildCluster(quality), [quality]);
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
    if (outer.current) {
      const r = outer.current.rotation;
      r.x += (pointer.current.y * MAX_TILT - r.x) * k;
      r.y += (pointer.current.x * MAX_TILT - r.y) * k;
    }
    if (inner.current) inner.current.rotation.y = ud.simTime * SPIN;
  });

  return (
    <>
      <ambientLight intensity={dark ? 0.35 : 0.9} />
      <directionalLight position={[4, 8, 6]} intensity={dark ? 1.1 : 1.4} />
      <pointLight position={[0, 1.5, 0]} intensity={dark ? 6 : 2} distance={9} color={colors.flow} />
      <group ref={outer}>
        <group ref={inner}>
          <Edges nodes={cluster.nodes} edges={cluster.edges} colors={colors} dark={dark} />
          <Packets
            nodes={cluster.nodes}
            edges={cluster.edges}
            perEdge={quality === "low" ? 2 : 3}
            colors={colors}
            dark={dark}
          />
          <Nodes nodes={cluster.nodes} colors={colors} dark={dark} />
          <Pods key={quality} nodes={cluster.nodes} initialPods={cluster.pods} colors={colors} glow={glow} />
        </group>
      </group>
    </>
  );
}

// Canvas wrapper used by HeroCanvas via next/dynamic.
export default function ClusterCanvas({
  quality = "high",
  dark = true,
  stage = 0,
  frameloop = "always",
  onReady,
  onContextLost,
}) {
  const bloom = quality === "high" && dark;
  const cbs = useRef({ onReady, onContextLost });
  useEffect(() => {
    cbs.current = { onReady, onContextLost };
  });

  return (
    <Canvas
      frameloop={frameloop}
      dpr={[1, 1.75]}
      camera={{ fov: CAMERA_FOV, position: CAMERA_PRESETS[0].position, near: 0.1, far: 60 }}
      gl={{ antialias: !bloom, alpha: true, powerPreference: "default" }}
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
        // Two frames: the first frame has been drawn before we fade in.
        requestAnimationFrame(() => requestAnimationFrame(() => cbs.current.onReady?.()));
      }}
    >
      {/* bloom needs an opaque target; match the page background */}
      {bloom && <color attach="background" args={[PALETTE.dark.background]} />}
      <ClusterScene quality={quality} dark={dark} />
      <CameraRig stage={stage} />
      {bloom && (
        <EffectComposer multisampling={4}>
          <Bloom mipmapBlur luminanceThreshold={0.55} luminanceSmoothing={0.2} intensity={0.9} radius={0.7} />
        </EffectComposer>
      )}
    </Canvas>
  );
}
