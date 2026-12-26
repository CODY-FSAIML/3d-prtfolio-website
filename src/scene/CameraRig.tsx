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

/**
 * Cinema-grade third-person tracking camera following the riderless café racer.
 * Blends seamlessly across story beats with damped inertia, subtle banking follow,
 * dynamic FOV response, and gentle pointer parallax. 100% reversible on scroll.
 */
export function CameraRig({
  scrollStateRef,
  bikeWorldPoseRef,
  isMobile,
}: CameraRigProps) {
  const { camera } = useThree();
  const pointerRef = useRef({ x: 0, y: 0 });
  const currentPosRef = useRef(new THREE.Vector3(0, 2.35, 25.8));
  const currentLookRef = useRef(new THREE.Vector3(0, 1.8, 0));
  const initializedRef = useRef(false);

  const _desiredPos = useMemo(() => new THREE.Vector3(), []);
  const _desiredLook = useMemo(() => new THREE.Vector3(), []);

  useFrame(({ pointer }, dt) => {
    const state = scrollStateRef.current;
    const pose = bikeWorldPoseRef.current;

    // Update damped scroll velocity & progress
    const prevSmooth = state.smoothProgress;
    state.smoothProgress = damp(state.smoothProgress, state.targetProgress, 4.6, dt);
    state.velocity = (state.smoothProgress - prevSmooth) / Math.max(dt, 0.001);

    const p = state.smoothProgress;
    const intro = state.introProgress;

    // Smooth gentle pointer sway for living cinema presence (minimal on mobile)
    const swayScale = isMobile ? 0.12 : 0.42;
    pointerRef.current.x = damp(pointerRef.current.x, pointer.x * swayScale, 2.8, dt);
    pointerRef.current.y = damp(pointerRef.current.y, pointer.y * swayScale * 0.45, 2.8, dt);

    // Story beat blends:
    // 1. Opening reveal (intro 0 -> 1): low hero silhouette framing bike + colossal iron gate
    const introPull = 1 - smoothstep(0.0, 0.95, intro);

    // 2. Approach & Gate passage (p 0.14 -> 0.36): swoops slightly lower and left-offset
    const gateBeat =
      smoothstep(0.1, 0.24, p) * (1 - smoothstep(0.32, 0.48, p));

    // 3. Winding avenue sweep (p 0.42 -> 0.78): subtle dynamic right-shoulder chase
    const avenueBeat =
      smoothstep(0.4, 0.56, p) * (1 - smoothstep(0.72, 0.88, p));

    // 4. Mausoleum arrival (p 0.78 -> 1.0): pulls slightly back & tilts up to monumental vista
    const arrivalBeat = smoothstep(0.76, 0.98, p);

    // Base trailing chase distance (slightly wider on portrait mobile so bike + gate breathe)
    const aspectPull = isMobile ? 1.75 : 0;
    const backDist =
      4.85 + aspectPull + introPull * 2.15 + gateBeat * 0.55 + arrivalBeat * 2.1;
    const camHeight =
      2.18 + introPull * 0.55 - gateBeat * 0.38 + avenueBeat * 0.24 + arrivalBeat * 0.28;
    const lateralOffset =
      -gateBeat * 1.15 +
      avenueBeat * 1.05 +
      pose.bankAngle * -2.1 +
      pointerRef.current.x;

    // Position camera behind motorcycle along its local forward & right axes
    _desiredPos
      .copy(pose.position)
      .addScaledVector(pose.forward, -backDist)
      .addScaledVector(pose.right, lateralOffset);
    _desiredPos.y = pose.position.y + camHeight + pointerRef.current.y;

    // Look ahead past the café racer toward the gate, winding road, and mausoleum
    const lookAheadDist = 11.5 - arrivalBeat * 2.5;
    _desiredLook
      .copy(pose.position)
      .addScaledVector(pose.forward, lookAheadDist)
      .addScaledVector(pose.right, lateralOffset * 0.12);
    _desiredLook.y = pose.position.y + 1.85 + arrivalBeat * 3.1;

    // Pull gaze subtly toward the towering mausoleum silhouette at arrival
    if (arrivalBeat > 0.01) {
      _desiredLook.lerp(
        new THREE.Vector3(WORLD.mausoleumPos.x, WORLD.mausoleumPos.y + 7.2, WORLD.mausoleumPos.z),
        arrivalBeat * 0.52
      );
    }

    if (!initializedRef.current) {
      currentPosRef.current.copy(_desiredPos);
      currentLookRef.current.copy(_desiredLook);
      initializedRef.current = true;
    } else {
      currentPosRef.current.x = damp(currentPosRef.current.x, _desiredPos.x, 5.2, dt);
      currentPosRef.current.y = damp(currentPosRef.current.y, _desiredPos.y, 5.2, dt);
      currentPosRef.current.z = damp(currentPosRef.current.z, _desiredPos.z, 5.2, dt);

      currentLookRef.current.x = damp(currentLookRef.current.x, _desiredLook.x, 6.0, dt);
      currentLookRef.current.y = damp(currentLookRef.current.y, _desiredLook.y, 6.0, dt);
      currentLookRef.current.z = damp(currentLookRef.current.z, _desiredLook.z, 6.0, dt);
    }

    camera.position.copy(currentPosRef.current);
    camera.lookAt(currentLookRef.current);

    // Subtle speed-reactive cinematic FOV
    if (camera instanceof THREE.PerspectiveCamera) {
      const targetFov =
        (isMobile ? 54 : 46) +
        Math.min(7.5, Math.abs(state.velocity) * 32) +
        arrivalBeat * 3.5;
      camera.fov = damp(camera.fov, targetFov, 4.0, dt);
      camera.updateProjectionMatrix();
    }
  });

  return null;
}
