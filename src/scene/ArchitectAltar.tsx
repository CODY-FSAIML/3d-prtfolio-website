import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { PALETTE, WORLD } from '../config/sceneConfig';
import { createGothicStoneTextures } from '../utils/proceduralTextures';
import { smoothstep } from '../utils/seededRandom';
import type { ScrollStateRef } from '../hooks/useScrollTimeline';

interface ArchitectAltarProps {
  scrollStateRef: React.MutableRefObject<ScrollStateRef>;
  enableShadows: boolean;
}

/**
 * Chapter VI — The Architect.
 * High obsidian cliffside sanctuary overlooking the pale silver supermoon.
 * Features counter-rotating floating monolithic stone rings, leaning broken
 * spires, etched ritual geometry, and subtle crimson-amber supernatural pulse.
 */
export function ArchitectAltar({ scrollStateRef, enableShadows }: ArchitectAltarProps) {
  const groupRef = useRef<THREE.Group>(null);
  const outerRingRef = useRef<THREE.Mesh>(null);
  const innerRingRef = useRef<THREE.Mesh>(null);
  const coreLightRef = useRef<THREE.PointLight>(null);
  const sigilMatRef = useRef<THREE.MeshBasicMaterial>(null);

  const stoneTex = useMemo(() => createGothicStoneTextures(4, 2), []);

  useEffect(() => {
    return () => {
      stoneTex.dispose();
    };
  }, [stoneTex]);

  const spires = useMemo(() => {
    return Array.from({ length: 8 }, (_, i) => {
      const angle = (i / 8) * Math.PI * 2 + 0.39;
      return {
        key: i,
        x: Math.cos(angle) * 11.2,
        z: Math.sin(angle) * 11.2,
        h: 5.5 + (i % 3) * 2.2,
        tilt: 0.08 + (i % 2) * 0.06,
        rotY: -angle,
      };
    });
  }, []);

  useFrame(({ clock }) => {
    const p = scrollStateRef.current.smoothProgress;
    if (groupRef.current) {
      groupRef.current.visible = p > 0.62;
    }
    if (p <= 0.62) return;

    const t = clock.getElapsedTime();
    const awaken = smoothstep(0.76, 0.94, p);

    if (outerRingRef.current) {
      outerRingRef.current.rotation.z = t * 0.14;
      outerRingRef.current.rotation.x = Math.sin(t * 0.22) * 0.18;
    }
    if (innerRingRef.current) {
      innerRingRef.current.rotation.y = -t * 0.28;
      innerRingRef.current.rotation.z = Math.cos(t * 0.19) * 0.26;
    }
    if (sigilMatRef.current) {
      sigilMatRef.current.opacity = 0.14 + awaken * (0.62 + Math.sin(t * 1.8) * 0.12);
    }
    if (coreLightRef.current) {
      coreLightRef.current.intensity = 10 + awaken * (34 + Math.sin(t * 2.0) * 6);
    }
  });

  return (
    <group
      ref={groupRef}
      position={[WORLD.architectPos.x, WORLD.architectPos.y, WORLD.architectPos.z]}
      name="architect_altar"
    >
      {/* Monumental circular obsidian sanctuary platform */}
      <mesh position={[0, -0.32, 0]} receiveShadow={enableShadows} castShadow={enableShadows}>
        <cylinderGeometry args={[12.8, 14.2, 0.85, 40]} />
        <meshStandardMaterial
          map={stoneTex.map}
          roughnessMap={stoneTex.roughnessMap}
          roughness={0.58}
          metalness={0.22}
          color="#1e2126"
        />
      </mesh>

      {/* Hairline amber-crimson sanctuary circle */}
      <mesh position={[0, 0.12, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[7.4, 7.56, 64]} />
        <meshBasicMaterial
          ref={sigilMatRef}
          color={[2.4, 1.35, 0.55]}
          transparent
          opacity={0.22}
          toneMapped={false}
        />
      </mesh>

      {/* Ring of tall weathered monolithic spires */}
      {spires.map((s) => (
        <mesh
          key={s.key}
          position={[s.x, s.h * 0.45, s.z]}
          rotation={[0, s.rotY, s.tilt]}
          castShadow={enableShadows}
          receiveShadow={enableShadows}
        >
          <cylinderGeometry args={[0.38, 0.92, s.h, 5]} />
          <meshStandardMaterial
            map={stoneTex.map}
            roughnessMap={stoneTex.roughnessMap}
            roughness={0.86}
            color="#262a30"
          />
        </mesh>
      ))}

      {/* Counter-rotating floating celestial stone rings framing the pale supermoon */}
      <group position={[0, 8.8, -12.8]}>
        <mesh ref={outerRingRef}>
          <torusGeometry args={[6.4, 0.24, 8, 56]} />
          <meshStandardMaterial color="#252930" metalness={0.72} roughness={0.38} />
        </mesh>
        <mesh ref={innerRingRef}>
          <torusGeometry args={[4.4, 0.14, 8, 48]} />
          <meshStandardMaterial
            color="#3d3330"
            emissive={PALETTE.cryptAmber}
            emissiveIntensity={0.65}
            metalness={0.82}
            roughness={0.28}
          />
        </mesh>
        {/* Central delicate obsidian shard core */}
        <mesh position={[0, 0, 0]} rotation={[0.4, 0.7, 0.2]}>
          <octahedronGeometry args={[0.92, 0]} />
          <meshStandardMaterial
            color="#16181c"
            emissive={PALETTE.crimsonEnergy}
            emissiveIntensity={1.6}
            roughness={0.2}
            metalness={0.9}
            toneMapped={false}
          />
        </mesh>
        <pointLight
          ref={coreLightRef}
          position={[0, -1.2, 2.2]}
          color={PALETTE.cryptAmber}
          intensity={24}
          distance={34}
          decay={1.6}
        />
      </group>
    </group>
  );
}
