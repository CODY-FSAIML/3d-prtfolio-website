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
  /** Offset relative to motorcycle local frame: x = right, y = up, z = forward (+ahead, -behind) */
  localOffset: [number, number, number];
  /** Look target relative to motorcycle local frame OR optional world landmark override */
  lookLocal: [number, number, number];
  lookWorld?: THREE.Vector3;
  lookWorldWeight?: number;
  fov: number;
}

/**
 * Scroll-driven multi-angle cinematic camera system across all 6 chapters.
 * Uses smooth hermite-interpolated positions + Quaternion.slerp() orientations
 * for zero sudden cuts, zero shaking, and 100% seamless reverse scrolling.
 *
 * Includes:
 * - Opening close-up of the café racer
 * - Smooth 180° introductory orbit around the bike
 * - Low-angle tracking shots
 * - Rear chase camera
 * - Side-profile tracking shot
 * - Wide environmental reveals (Discovery & Ruined Bridge)
 * - Monument close-up tilt
 * - Dramatic final crane pullback framing The Architect & pale supermoon
 */
const SHOTS: CameraShot[] = [
  // Opening macro close-up (front-right wheel / tank / headlight) as smoke gathers
  { p: 0.0, localOffset: [2.25, 1.05, 2.45], lookLocal: [-0.05, 0.85, -0.05], fov: 39 },
  // 180° introductory orbit midpoint — pure side-profile showcasing Phantom Rider silhouette
  { p: 0.035, localOffset: [3.75, 1.32, -0.15], lookLocal: [0.0, 1.05, 0.15], fov: 42 },
  // Orbit completes behind rider + café racer facing colossal iron gate
  { p: 0.072, localOffset: [0.7, 1.92, -5.25], lookLocal: [0.0, 2.1, 14.0], fov: 46 },

  // Ch I — The Awakening: Hero rear approach as iron gates swing wide open
  { p: 0.135, localOffset: [-0.95, 1.48, -4.65], lookLocal: [0.0, 2.15, 14.0], fov: 48 },

  // Ch II — Into the Unknown: Low wheel-level tracking beneath vaulted dead forest
  { p: 0.21, localOffset: [-1.55, 0.92, -4.2], lookLocal: [0.35, 1.35, 12.0], fov: 50 },
  // Ch II — Dramatic side-profile tracking shot gliding past tree trunks
  { p: 0.30, localOffset: [4.75, 1.38, -1.5], lookLocal: [-0.2, 0.95, 2.2], fov: 44 },

  // Ch III — The First Discovery: Wide reveal framing supernatural tombstone dais
  { p: 0.39, localOffset: [-4.6, 2.9, -6.2], lookLocal: [0.0, 2.0, 8.0], lookWorld: new THREE.Vector3(WORLD.discoveryPos.x, WORLD.discoveryPos.y + 3.2, WORLD.discoveryPos.z), lookWorldWeight: 0.65, fov: 48 },
  // Ch III — Monument close-up tilt framing levitating stones & ritual ring
  { p: 0.465, localOffset: [-1.8, 1.9, -4.5], lookLocal: [0.0, 2.2, 9.0], lookWorld: new THREE.Vector3(WORLD.discoveryPos.x, WORLD.discoveryPos.y + 3.4, WORLD.discoveryPos.z), lookWorldWeight: 0.58, fov: 45 },

  // Ch IV — The Crossing: Wide side-elevation reveal over the ruined stone bridge & ravine fog
  { p: 0.545, localOffset: [-10.5, 4.4, -7.8], lookLocal: [0.0, 0.8, 10.5], fov: 52 },
  // Ch IV — Low heroic bridge rear-chase through igniting lantern stanchions
  { p: 0.635, localOffset: [0.45, 1.55, -5.0], lookLocal: [0.0, 1.65, 14.0], fov: 47 },

  // Ch V — Ghost Protocol: Low push-in revealing the awakening monumental mausoleum
  { p: 0.74, localOffset: [3.2, 2.1, -6.8], lookLocal: [0.0, 2.0, 8.0], lookWorld: new THREE.Vector3(WORLD.mausoleumPos.x, WORLD.mausoleumPos.y + 7.2, WORLD.mausoleumPos.z), lookWorldWeight: 0.62, fov: 50 },
  // Ch V — Sweeping courtyard arc passing glowing braziers & silent ghosts
  { p: 0.825, localOffset: [-2.4, 2.3, -5.6], lookLocal: [0.0, 2.4, 11.0], fov: 48 },

  // Ch VI — The Architect: Behind halted bike on obsidian altar
  { p: 0.91, localOffset: [0.0, 2.05, -5.4], lookLocal: [0.0, 2.8, 14.0], lookWorld: new THREE.Vector3(WORLD.architectPos.x, WORLD.architectPos.y + 6.2, WORLD.architectPos.z - 12.0), lookWorldWeight: 0.55, fov: 46 },
  // Ch VI — Dramatic final crane pullback framing altar, rings & pale supermoon
  { p: 1.0, localOffset: [0.0, 6.2, -16.8], lookLocal: [0.0, 3.2, 16.0], lookWorld: new THREE.Vector3(WORLD.architectPos.x, WORLD.architectPos.y + 6.8, WORLD.architectPos.z - 14.0), lookWorldWeight: 0.72, fov: 52 },
];

export function CameraRig({
  scrollStateRef,
  bikeWorldPoseRef,
  isMobile,
}: CameraRigProps) {
  const { camera } = useThree();
  const pointerRef = useRef({ x: 0, y: 0 });
  const currentPosRef = useRef(new THREE.Vector3(2.1, 1.1, 22.3));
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
    const state = scrollStateRef.current;
    const pose = bikeWorldPoseRef.current;

    const prevSmooth = state.smoothProgress;
    state.smoothProgress = damp(state.smoothProgress, state.targetProgress, 4.2, dt);
    state.velocity = (state.smoothProgress - prevSmooth) / Math.max(dt, 0.001);

    const p = state.smoothProgress;

    const swayScale = isMobile ? 0.08 : 0.28;
    pointerRef.current.x = damp(pointerRef.current.x, pointer.x * swayScale, 2.4, dt);
    pointerRef.current.y = damp(pointerRef.current.y, pointer.y * swayScale * 0.45, 2.4, dt);

    // Find active camera shot interval
    let idx = 0;
    for (let i = 0; i < SHOTS.length - 1; i++) {
      if (p >= SHOTS[i].p) idx = i;
    }
    const a = SHOTS[idx];
    const b = SHOTS[Math.min(SHOTS.length - 1, idx + 1)];
    const tRaw = b.p > a.p ? (p - a.p) / (b.p - a.p) : 0;
    const t = smoothstep(0, 1, tRaw);

    // Subtle mobile pull-back so narrow viewports always frame full hero composition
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

    // Compute world camera target position relative to bike tangent frame
    _targetPos
      .copy(pose.position)
      .addScaledVector(pose.right, _off.x + pointerRef.current.x)
      .addScaledVector(pose.forward, _off.z);
    _targetPos.y = pose.position.y + _off.y + pointerRef.current.y;

    // Gentle bank-reactive subtle framing follow
    _targetPos.addScaledVector(pose.right, -pose.bankAngle * 0.65);

    // Compute target look-at point blended smoothly with optional landmark overrides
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

    // Build exact target quaternion orientation
    _lookMatrix.lookAt(_targetPos, _targetLook, _up);
    _targetQuat.setFromRotationMatrix(_lookMatrix);

    if (!initializedRef.current) {
      currentPosRef.current.copy(_targetPos);
      currentQuatRef.current.copy(_targetQuat);
      initializedRef.current = true;
    } else {
      const posLambda = 4.5;
      currentPosRef.current.x = damp(currentPosRef.current.x, _targetPos.x, posLambda, dt);
      currentPosRef.current.y = damp(currentPosRef.current.y, _targetPos.y, posLambda, dt);
      currentPosRef.current.z = damp(currentPosRef.current.z, _targetPos.z, posLambda, dt);

      // Silky quaternion spherical interpolation (zero gimbal snapping!)
      const slerpAlpha = 1 - Math.exp(-5.0 * Math.min(dt, 0.1));
      currentQuatRef.current.slerp(_targetQuat, slerpAlpha);
    }

    camera.position.copy(currentPosRef.current);
    camera.quaternion.copy(currentQuatRef.current);

    if (camera instanceof THREE.PerspectiveCamera) {
      const baseFov = THREE.MathUtils.lerp(a.fov, b.fov, t) + (isMobile ? 6 : 0);
      const speedFov = Math.min(4.8, Math.abs(state.velocity) * 24);
      const nextFov = damp(camera.fov, baseFov + speedFov, 4.0, dt);
      // Only update projection matrix when FOV genuinely shifts (avoids per-frame uniform churn)
      if (Math.abs(nextFov - camera.fov) > 0.015) {
        camera.fov = nextFov;
        camera.updateProjectionMatrix();
      }
    }
  });

  return null;
}
