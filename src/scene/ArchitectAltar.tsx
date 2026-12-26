import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { PALETTE, WORLD } from '../config/sceneConfig';
import { createGothicStoneTextures, createSoftSmokeTexture } from '../utils/proceduralTextures';
import { smoothstep } from '../utils/seededRandom';
import type { ScrollStateRef } from '../hooks/useScrollTimeline';

interface ArchitectAltarProps {
  scrollStateRef: React.MutableRefObject<ScrollStateRef>;
  enableShadows: boolean;
}

/**
 * Chapter VI — The Architect / Personal Destination Portal.
 * Monumental circular obsidian sanctuary framed by stepped masonry plinths,
 * towering twin architectural portal pylons, an overhead weathered keystone arch,
 * counter-rotating celestial stone rings, restrained drifting mist, and a pale
 * amber-crimson inner threshold prepared for Ravi Sankar's personal identity reveal.
 */
export function ArchitectAltar({ scrollStateRef, enableShadows }: ArchitectAltarProps) {
  const groupRef = useRef<THREE.Group>(null);
  const outerRingRef = useRef<THREE.Mesh>(null);
  const innerRingRef = useRef<THREE.Mesh>(null);
  const coreLightRef = useRef<THREE.PointLight>(null);
  const sigilMatRef = useRef<THREE.MeshBasicMaterial>(null);
  const mistRef = useRef<THREE.Mesh>(null);

  const stoneTex = useMemo(() => createGothicStoneTextures(4, 2), []);
  const mistTex = useMemo(() => createSoftSmokeTexture(), []);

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
        x: Math.cos(angle) * 11.8,
        z: Math.sin(angle) * 11.8,
        h: 5.5 + (i % 3) * 2.1,
        tilt: 0.06 + (i % 2) * 0.05,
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
      outerRingRef.current.rotation.z = t * 0.12;
      outerRingRef.current.rotation.x = Math.sin(t * 0.2) * 0.16;
    }
    if (innerRingRef.current) {
      innerRingRef.current.rotation.y = -t * 0.24;
      innerRingRef.current.rotation.z = Math.cos(t * 0.18) * 0.22;
    }
    if (sigilMatRef.current) {
      sigilMatRef.current.opacity = 0.14 + awaken * (0.58 + Math.sin(t * 1.8) * 0.1);
    }
    if (coreLightRef.current) {
      coreLightRef.current.intensity = 10 + awaken * (32 + Math.sin(t * 2.0) * 5);
    }
    if (mistRef.current) {
      mistRef.current.rotation.z = t * 0.04;
      (mistRef.current.material as THREE.MeshBasicMaterial).opacity = 0.08 + awaken * 0.18;
    }
  });

  return (
    <group
      ref={groupRef}
      position={[WORLD.architectPos.x, WORLD.architectPos.y, WORLD.architectPos.z]}
      name="architect_altar"
    >
      {/* Stepped monumental obsidian sanctuary foundations */}
      <mesh position={[0, -0.58, 0]} receiveShadow={enableShadows}>
        <cylinderGeometry args={[15.4, 16.6, 0.52, 40]} />
        <meshStandardMaterial color="#181a1e" roughness={0.86} metalness={0.14} />
      </mesh>
      <mesh position={[0, -0.24, 0]} receiveShadow={enableShadows} castShadow={enableShadows}>
        <cylinderGeometry args={[13.2, 14.4, 0.65, 40]} />
        <meshStandardMaterial
          map={stoneTex.map}
          roughnessMap={stoneTex.roughnessMap}
          roughness={0.56}
          metalness={0.24}
          color="#1e2126"
        />
      </mesh>

      {/* Hairline amber-ivory sanctuary circle */}
      <mesh position={[0, 0.1, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[7.4, 7.56, 64]} />
        <meshBasicMaterial
          ref={sigilMatRef}
          color={[2.4, 1.38, 0.62]}
          transparent
          opacity={0.22}
          toneMapped={false}
        />
      </mesh>
      {/* Outer hairline ash ring */}
      <mesh position={[0, 0.098, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[10.6, 10.68, 64]} />
        <meshBasicMaterial color="#70757e" transparent opacity={0.22} />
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

      {/* Monumental Architectural Portal Framing the Pale Supermoon */}
      <group position={[0, 0, -12.8]}>
        {/* Twin monolithic stone pylons */}
        {[-7.8, 7.8].map((px, i) => (
          <group key={i} position={[px, 0, 0]}>
            <mesh position={[0, 0.6, 0]} receiveShadow={enableShadows}>
              <boxGeometry args={[3.2, 1.2, 3.2]} />
              <meshStandardMaterial map={stoneTex.map} roughnessMap={stoneTex.roughnessMap} roughness={0.84} />
            </mesh>
            <mesh position={[0, 7.4, 0]} castShadow={enableShadows} receiveShadow={enableShadows}>
              <boxGeometry args={[2.25, 13.6, 2.25]} />
              <meshStandardMaterial map={stoneTex.map} roughnessMap={stoneTex.roughnessMap} roughness={0.82} color="#202328" />
            </mesh>
            {/* Subtle recessed amber inlay channel facing motorcycle */}
            <mesh position={[0, 7.2, 1.15]}>
              <boxGeometry args={[0.09, 10.2, 0.04]} />
              <meshBasicMaterial color={[2.0, 1.12, 0.42]} toneMapped={false} />
            </mesh>
            <mesh position={[0, 14.4, 0]}>
              <boxGeometry args={[2.9, 0.6, 2.9]} />
              <meshStandardMaterial color="#2a2d33" roughness={0.78} metalness={0.18} />
            </mesh>
          </group>
        ))}

        {/* Monumental top lintel beam tying portal into architectural frame */}
        <mesh position={[0, 15.2, 0]} castShadow={enableShadows}>
          <boxGeometry args={[18.8, 1.15, 2.6]} />
          <meshStandardMaterial map={stoneTex.map} roughnessMap={stoneTex.roughnessMap} roughness={0.82} color="#1d2025" />
        </mesh>

        {/* Soft swirling portal mist veil inside the stone ring */}
        <mesh ref={mistRef} position={[0, 8.8, -0.35]}>
          <planeGeometry args={[13.6, 13.6]} />
          <meshBasicMaterial
            map={mistTex}
            color="#9aa1ab"
            transparent
            opacity={0.12}
            depthWrite={false}
          />
        </mesh>

        {/* Counter-rotating floating celestial stone rings */}
        <group position={[0, 8.8, 0.1]}>
          <mesh ref={outerRingRef}>
            <torusGeometry args={[6.2, 0.24, 8, 56]} />
            <meshStandardMaterial color="#252930" metalness={0.74} roughness={0.36} />
          </mesh>
          <mesh ref={innerRingRef}>
            <torusGeometry args={[4.3, 0.14, 8, 48]} />
            <meshStandardMaterial
              color="#3d3330"
              emissive={PALETTE.cryptAmber}
              emissiveIntensity={0.62}
              metalness={0.82}
              roughness={0.28}
            />
          </mesh>
          <mesh position={[0, 0, 0]} rotation={[0.4, 0.7, 0.2]}>
            <octahedronGeometry args={[0.88, 0]} />
            <meshStandardMaterial
              color="#16181c"
              emissive={PALETTE.crimsonEnergy}
              emissiveIntensity={1.55}
              roughness={0.2}
              metalness={0.9}
              toneMapped={false}
            />
          </mesh>
          <pointLight
            ref={coreLightRef}
            position={[0, -1.2, 2.4]}
            color={PALETTE.cryptAmber}
            intensity={24}
            distance={36}
            decay={1.6}
          />
        </group>
      </group>
    </group>
  );
}
