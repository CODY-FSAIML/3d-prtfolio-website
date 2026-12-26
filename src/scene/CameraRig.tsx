import { frames, projectIds } from './inscriptionFrames';
import { MONUMENT_RANGES } from './monuments/monumentState';
import { useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { WORLD } from '../config/sceneConfig';
import { damp, smoothstep } from '../utils/seededRandom';
import type { ScrollStateRef } from '../hooks/useScrollTimeline';

interface CameraRigProps {
  scrollStateRef: React.MutableRefObject<ScrollStateRef>;
  bikeWorldPoseRef: React.MutableRefObject<{
    position: THREE.Vector3;
    forward: THREE.Vector3;
    right: THREE.Vector3;
    bankAngle: number;
    u: number;
  }>;
  isMobile: boolean;
}

interface CameraShot {
  p: number;
  localOffset: [number, number, number];
  lookLocal: [number, number, number];
  lookWorld?: THREE.Vector3;
  lookWorldWeight?: number;
  fov: number;
}

/**
 * 7-Chapter quaternion-interpolated cinematic camera direction.
 * Zero cuts, zero shaking, frame-rate-independent damping, reversible on scroll.
 */
const SHOTS: CameraShot[] = [
  // Ch 01 — Opening macro close-up as smoke gathers over seat
  { p: 0.0, localOffset: [2.25, 1.05, 2.45], lookLocal: [-0.05, 0.85, -0.05], fov: 39 },
  // 180° introductory orbit midpoint — pure side-profile showcasing Phantom Rider
  { p: 0.032, localOffset: [3.75, 1.32, -0.15], lookLocal: [0.0, 1.05, 0.15], fov: 42 },
  // Behind rider + bike facing colossal iron gate
  { p: 0.068, localOffset: [0.7, 1.92, -5.25], lookLocal: [0.0, 2.1, 14.0], fov: 46 },
  // Hero approach as iron gates swing wide open
  { p: 0.125, localOffset: [-0.95, 1.48, -4.65], lookLocal: [0.0, 2.15, 14.0], fov: 48 },

  // Ch 02 — Into the Unknown: low wheel-level tracking beneath dead forest
  { p: 0.18, localOffset: [-1.55, 0.92, -4.2], lookLocal: [0.35, 1.35, 12.0], fov: 50 },
  // Side-profile forest glide
  { p: 0.255, localOffset: [4.75, 1.38, -1.5], lookLocal: [-0.2, 0.95, 2.2], fov: 44 },

  // Ch 03 — Tomato Live (The Crimson Monument): dramatic low-angle reveal
  { p: 0.315, localOffset: [-5.4, 2.25, -6.2], lookLocal: [0.0, 2.2, 7.0], lookWorld: new THREE.Vector3(WORLD.discoveryPos.x, WORLD.discoveryPos.y + 3.0, WORLD.discoveryPos.z), lookWorldWeight: 0.72, fov: 47 },
  // Orbital exploration offset leaving clean room for editorial overlay on left
  { p: 0.385, localOffset: [-3.2, 3.1, -3.5], lookLocal: [0.0, 2.6, 5.0], lookWorld: new THREE.Vector3(WORLD.discoveryPos.x, WORLD.discoveryPos.y + 3.3, WORLD.discoveryPos.z), lookWorldWeight: 0.76, fov: 45 },

  // Ch 04 — Gridlock 2.0 (The Broken Crossing): wide bridge + emergent city reveal
  { p: 0.465, localOffset: [-11.5, 4.8, -8.5], lookLocal: [0.0, 1.1, 8.0], lookWorld: new THREE.Vector3(WORLD.gridlockCityPos.x, WORLD.gridlockCityPos.y + 1.8, WORLD.gridlockCityPos.z), lookWorldWeight: 0.58, fov: 51 },
  // Elevated view across illuminated amber traffic grid
  { p: 0.545, localOffset: [-8.2, 5.6, -4.2], lookLocal: [0.0, 1.4, 6.0], lookWorld: new THREE.Vector3(WORLD.gridlockCityPos.x, WORLD.gridlockCityPos.y + 1.4, WORLD.gridlockCityPos.z), lookWorldWeight: 0.72, fov: 48 },

  // Ch 05 — Ghost Protocol (The Forbidden Mausoleum): lowered entrance push
  { p: 0.625, localOffset: [4.2, 2.0, -7.2], lookLocal: [0.0, 2.2, 8.0], lookWorld: new THREE.Vector3(WORLD.mausoleumPos.x, WORLD.mausoleumPos.y + 4.8, WORLD.mausoleumPos.z), lookWorldWeight: 0.72, fov: 48 },
  // Controlled orbit framing digital intelligence graph outside crypt doors
  { p: 0.70, localOffset: [6.8, 3.2, -2.5], lookLocal: [0.0, 3.4, 5.0], lookWorld: new THREE.Vector3(WORLD.mausoleumPos.x + 2.0, WORLD.mausoleumPos.y + 4.4, WORLD.mausoleumPos.z + 5.0), lookWorldWeight: 0.78, fov: 46 },

  // Ch 06 — Local Code AI (The Hidden Intelligence): monolith golden crack reveal
  { p: 0.79, localOffset: [-5.6, 2.8, -6.6], lookLocal: [0.0, 3.2, 8.0], lookWorld: new THREE.Vector3(WORLD.monolithPos.x, WORLD.monolithPos.y + 4.4, WORLD.monolithPos.z), lookWorldWeight: 0.74, fov: 46 },
  // Orbit framing separated monolith slabs & orbiting code shards
  { p: 0.855, localOffset: [-4.2, 3.8, -1.8], lookLocal: [0.0, 3.8, 6.0], lookWorld: new THREE.Vector3(WORLD.monolithPos.x, WORLD.monolithPos.y + 4.6, WORLD.monolithPos.z), lookWorldWeight: 0.78, fov: 45 },

  // Ch 07 — The Architect: settles cleanly framing portrait cutout, bio, dimensions & portal
  { p: 0.915, localOffset: [0.0, 2.25, -5.8], lookLocal: [0.0, 3.2, 14.0], lookWorld: new THREE.Vector3(WORLD.architectPos.x, WORLD.architectPos.y + 7.2, WORLD.architectPos.z - 11.4), lookWorldWeight: 0.65, fov: 46 },
  { p: 1.0, localOffset: [0.0, 5.2, -14.2], lookLocal: [0.0, 3.8, 16.0], lookWorld: new THREE.Vector3(WORLD.architectPos.x, WORLD.architectPos.y + 8.6, WORLD.architectPos.z - 11.4), lookWorldWeight: 0.86, fov: 50 },
];

export function CameraRig({
  scrollStateRef,
  bikeWorldPoseRef,
  isMobile,
}: CameraRigProps) {
  const { camera } = useThree();
  const pointerRef = useRef({ x: 0, y: 0 });
  const currentPosRef = useRef(new THREE.Vector3(2.25, 1.05, 22.45));
  const currentQuatRef = useRef(new THREE.Quaternion());
  const initializedRef = useRef(false);

  const _targetPos = useMemo(() => new THREE.Vector3(), []);
  const _targetLook = useMemo(() => new THREE.Vector3(), []);
  const _lookMatrix = useMemo(() => new THREE.Matrix4(), []);
  const _targetQuat = useMemo(() => new THREE.Quaternion(), []);
  const _up = useMemo(() => new THREE.Vector3(0, 1, 0), []);
  const _off = useMemo(() => new THREE.Vector3(), []);
  const _lookL = useMemo(() => new THREE.Vector3(), []);
  const _worldTarget = useMemo(() => new THREE.Vector3(), []);

  useFrame(({ pointer }, dt) => {
    const clampedDt = Math.min(dt, 0.05);
    const state = scrollStateRef.current;
    const pose = bikeWorldPoseRef.current;

    const prevSmooth = state.smoothProgress;
    state.smoothProgress = damp(state.smoothProgress, state.targetProgress, 4.2, clampedDt);
    state.velocity = (state.smoothProgress - prevSmooth) / Math.max(clampedDt, 0.001);

    const p = state.smoothProgress;
    const swayScale = isMobile ? 0.08 : 0.26;
    pointerRef.current.x = damp(pointerRef.current.x, pointer.x * swayScale, 2.4, clampedDt);
    pointerRef.current.y = damp(pointerRef.current.y, pointer.y * swayScale * 0.45, 2.4, clampedDt);

    let idx = 0;
    for (let i = 0; i < SHOTS.length - 1; i++) {
      if (p >= SHOTS[i].p) idx = i;
    }
    const a = SHOTS[idx];
    const b = SHOTS[Math.min(SHOTS.length - 1, idx + 1)];
    const tRaw = b.p > a.p ? (p - a.p) / (b.p - a.p) : 0;
    const t = smoothstep(0, 1, tRaw);

    const mobilePull = isMobile ? 1.18 : 1.0;

    _off.set(
      THREE.MathUtils.lerp(a.localOffset[0], b.localOffset[0], t) * mobilePull,
      THREE.MathUtils.lerp(a.localOffset[1], b.localOffset[1], t),
      THREE.MathUtils.lerp(a.localOffset[2], b.localOffset[2], t) * mobilePull
    );

    _lookL.set(
      THREE.MathUtils.lerp(a.lookLocal[0], b.lookLocal[0], t),
      THREE.MathUtils.lerp(a.lookLocal[1], b.lookLocal[1], t),
      THREE.MathUtils.lerp(a.lookLocal[2], b.lookLocal[2], t)
    );

    _targetPos
      .copy(pose.position)
      .addScaledVector(pose.right, _off.x + pointerRef.current.x)
      .addScaledVector(pose.forward, _off.z);
    _targetPos.y = pose.position.y + _off.y + pointerRef.current.y;
    _targetPos.addScaledVector(pose.right, -pose.bankAngle * 0.6);

    _targetLook
      .copy(pose.position)
      .addScaledVector(pose.right, _lookL.x)
      .addScaledVector(pose.forward, _lookL.z);
    _targetLook.y = pose.position.y + _lookL.y;

    const aW = a.lookWorld && a.lookWorldWeight ? a.lookWorldWeight : 0;
    const bW = b.lookWorld && b.lookWorldWeight ? b.lookWorldWeight : 0;
    const blendW = THREE.MathUtils.lerp(aW, bW, t);
    if (blendW > 0.001) {
      if (a.lookWorld && b.lookWorld) {
        _worldTarget.copy(a.lookWorld).lerp(b.lookWorld, t);
      } else if (a.lookWorld) {
        _worldTarget.copy(a.lookWorld);
      } else if (b.lookWorld) {
        _worldTarget.copy(b.lookWorld);
      }
      _targetLook.lerp(_worldTarget, blendW);
    }

    // Forest inscriptions share a landmark with the shot, never the camera.
    if (p > .116 && p < .28) {
      if (p < .184) {
        _worldTarget.set(11, 1.65, -39);
        _targetLook.lerp(_worldTarget, smoothstep(.116,.14,p) * (1-smoothstep(.174,.184,p)));
      } else if (p < .22) {
        _worldTarget.set(-3, 1.55, -51);
        _targetLook.lerp(_worldTarget, smoothstep(.184,.196,p) * (1-smoothstep(.209,.22,p)));
      } else {
        _worldTarget.set(-17, 1.25, -52);
        _targetLook.lerp(_worldTarget, smoothstep(.22,.237,p) * (1-smoothstep(.256,.28,p)));
      }
    }
    // Ease only the aim into the authored reading shot. Keep the travelling rig.
    for (const id of projectIds) {
      const r = MONUMENT_RANGES[id];
      if (p < r.manifest || p > r.close) continue;
      const focus = smoothstep(r.manifest, r.exploreStart, p) *
        (1 - smoothstep(r.exploreEnd + .005, r.close, p));
      const { origin, yaw, scale } = frames[id];
      _worldTarget.copy(origin);
      if (camera instanceof THREE.PerspectiveCamera && camera.aspect >= 1.15) {
        _worldTarget.x -= Math.cos(yaw) * scale * 1.5;
        _worldTarget.z += Math.sin(yaw) * scale * 1.5;
      }
      _targetLook.lerp(_worldTarget, focus);
      break;
    }
    _lookMatrix.lookAt(_targetPos, _targetLook, _up);
    _targetQuat.setFromRotationMatrix(_lookMatrix);

    if (!initializedRef.current) {
      currentPosRef.current.copy(_targetPos);
      currentQuatRef.current.copy(_targetQuat);
      initializedRef.current = true;
    } else {
      const posLambda = 4.6;
      currentPosRef.current.x = damp(currentPosRef.current.x, _targetPos.x, posLambda, clampedDt);
      currentPosRef.current.y = damp(currentPosRef.current.y, _targetPos.y, posLambda, clampedDt);
      currentPosRef.current.z = damp(currentPosRef.current.z, _targetPos.z, posLambda, clampedDt);

      const slerpAlpha = 1 - Math.exp(-5.0 * clampedDt);
      currentQuatRef.current.slerp(_targetQuat, slerpAlpha);
    }

    camera.position.copy(currentPosRef.current);
    camera.quaternion.copy(currentQuatRef.current);

    if (camera instanceof THREE.PerspectiveCamera) {
      const baseFov = THREE.MathUtils.lerp(a.fov, b.fov, t) + (isMobile ? 6 : 0);
      const speedFov = Math.min(4.6, Math.abs(state.velocity) * 24);
      const nextFov = damp(camera.fov, baseFov + speedFov, 4.0, clampedDt);
      if (Math.abs(nextFov - camera.fov) > 0.015) {
        camera.fov = nextFov;
        camera.updateProjectionMatrix();
      }
    }
  });

  return null;
}
