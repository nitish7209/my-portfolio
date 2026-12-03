"use client";
// Eases the camera between one preset per pipeline stage (0..4) with a
// framerate-independent damped lerp. Also keeps the framing equivalent to the
// poster's `object-fit: cover` so the poster -> canvas cross-fade lines up:
// below the poster aspect the vertical FOV is fixed, above it the horizontal
// FOV is fixed.
import { useEffect, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Vector3 } from "three";
import { CAMERA_FOV, CAMERA_PRESETS, POSTER_ASPECT } from "../../lib/heroScene";

const DAMPING = 2.2; // higher = snappier

function preset(stage) {
  const i = Math.max(0, Math.min(CAMERA_PRESETS.length - 1, Math.round(Number(stage) || 0)));
  return CAMERA_PRESETS[i];
}

function coverFov(aspect) {
  if (aspect <= POSTER_ASPECT) return CAMERA_FOV;
  const half = (CAMERA_FOV * Math.PI) / 360;
  return (Math.atan((Math.tan(half) * POSTER_ASPECT) / aspect) * 360) / Math.PI;
}

export default function CameraRig({ stage = 0 }) {
  const look = useRef(null);
  const aspect = useRef(0);
  const goal = useRef(null);
  if (goal.current === null) {
    const p = preset(stage);
    goal.current = { position: new Vector3(...p.position), target: new Vector3(...p.target) };
  }

  useEffect(() => {
    const p = preset(stage);
    goal.current.position.set(...p.position);
    goal.current.target.set(...p.target);
  }, [stage]);

  useFrame(({ camera, size }, delta) => {
    const a = size.width / Math.max(1, size.height);
    if (a !== aspect.current) {
      aspect.current = a;
      camera.fov = coverFov(a);
      camera.updateProjectionMatrix();
    }
    if (!look.current) {
      // Start exactly on the preset (no ease-in from the default camera).
      look.current = goal.current.target.clone();
      camera.position.copy(goal.current.position);
    } else {
      const k = 1 - Math.exp(-Math.min(delta, 0.1) * DAMPING);
      camera.position.lerp(goal.current.position, k);
      look.current.lerp(goal.current.target, k);
    }
    camera.lookAt(look.current);
  });

  return null;
}
