import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { PALETTE, WORLD } from '../config/sceneConfig';
import { createGothicStoneTextures } from '../utils/proceduralTextures';
import { createSeededRandom } from '../utils/seededRandom';
import type { ScrollStateRef } from '../hooks/useScrollTimeline';
import { evaluateMonument, MONUMENT_RANGES } from './monuments/monumentState';

interface LocalCodeMonolithProps {
  scrollStateRef: React.MutableRefObject<ScrollStateRef>;
  enableShadows: boolean;
  lowQuality: boolean;
}

/**
 * Chapter 06 — The Hidden Intelligence (Local Code AI).
 * Ancient obsidian monolith split by warm golden cracks. Four stone facade
 * slabs separate and levitate to reveal a quiet local AI inference core
 * orbited by thin code-fragment shards & data rings (ivory, gold, obsidian).
 */
export function LocalCodeMonolith({
  scrollStateRef,
  enableShadows,
  lowQuality,
}: LocalCodeMonolithProps) {
  const groupRef = useRef<THREE.Group>(null);
  const slabRefs = useRef<Array<THREE.Mesh | null>>([]);
  const sealRef = useRef<THREE.Group>(null);
  const coreGroupRef = useRef<THREE.Group>(null);
  const coreMeshRef = useRef<THREE.Mesh>(null);
  const orbitRingRef = useRef<THREE.Mesh>(null);
  const codeShardsRef = useRef<THREE.Group>(null);
  const crackMatRef = useRef<THREE.MeshBasicMaterial>(null);
  const coreLightRef = useRef<THREE.PointLight>(null);

  const stoneTex = useMemo(() => createGothicStoneTextures(2, 4), []);

  const slabOffsets = useMemo(
    () => [
      { base: [-1.15, 4.4, 0] as [number, number, number], dir: [-1.8, 0.35, 0] as [number, number, number] },
      { base: [1.15, 4.4, 0] as [number, number, number], dir: [1.8, 0.45, 0] as [number, number, number] },
      { base: [0, 4.4, 1.15] as [number, number, number], dir: [0, 0.55, 1.7] as [number, number, number] },
      { base: [0, 4.4, -1.15] as [number, number, number], dir: [0, 0.25, -1.7] as [number, number, number] },
    ],
    []
  );

  // Orbiting thin ivory/gold plates symbolizing local repository context & code tokens
  const codePlates = useMemo(() => {
    const rng = createSeededRandom(2525);
    const count = lowQuality ? 8 : 16;
    return Array.from({ length: count }, (_, i) => ({
      angle: (i / count) * Math.PI * 2,
      r: 2.3 + rng() * 1.4,
      y: (rng() - 0.5) * 3.0,
      w: 0.48 + rng() * 0.55,
      h: 0.08 + rng() * 0.14,
      phase: rng() * Math.PI * 2,
    }));
  }, [lowQuality]);

  useFrame(() => {
    const p = scrollStateRef.current.smoothProgress;
    const ev = evaluateMonument(p, MONUMENT_RANGES['local-code-ai']);
    if (groupRef.current) groupRef.current.visible = ev.visible;
    if (!ev.visible) return;

    const t = p * 90;

    if (crackMatRef.current) {
      crackMatRef.current.opacity = 0.08 + ev.awakenLevel * (0.85 + Math.sin(t * 2.2) * 0.1);
    }

    slabOffsets.forEach((s, i) => {
      const mesh = slabRefs.current[i];
      if (!mesh) return;
      mesh.position.set(
        s.base[0] + (i < 2 ? s.dir[0] : i === 2 ? 2.4 : -2.4) * ev.openLevel,
        s.base[1] + s.dir[1] * ev.openLevel + Math.sin(t * 1.2 + i) * 0.08 * ev.openLevel,
        s.base[2] + s.dir[2] * ev.openLevel
      );
      mesh.rotation.y = ev.openLevel * (i % 2 === 0 ? 0.16 : -0.16);
    });

    if (sealRef.current) {
      sealRef.current.scale.y = 1 - .79 * ev.openLevel;
      sealRef.current.position.y = 4.4 - 3 * ev.openLevel;
    }
    if (coreGroupRef.current) {
      coreGroupRef.current.visible = ev.manifestLevel > .001;
      coreGroupRef.current.scale.setScalar(ev.manifestLevel * 1.12);
    }
    if (coreMeshRef.current) {
      coreMeshRef.current.rotation.y = t * 0.55;
      coreMeshRef.current.rotation.x = t * 0.3;
    }
    if (orbitRingRef.current) {
      orbitRingRef.current.rotation.z = -t * 0.42;
      orbitRingRef.current.rotation.x = Math.PI * 0.35 + Math.sin(t * 0.4) * 0.15;
    }
    if (codeShardsRef.current) {
      codeShardsRef.current.rotation.y = t * 0.25;
      codeShardsRef.current.children.forEach((child, idx) => {
        const c = codePlates[idx];
        child.position.y = c.y + Math.sin(t * 1.4 + c.phase) * 0.22;
      });
    }
    if (coreLightRef.current) {
      coreLightRef.current.intensity = 4 + ev.awakenLevel * 18 + ev.manifestLevel * 16;
    }
  });

  useEffect(() => {
    return () => {};
  }, [stoneTex]);

  return (
    <group
      ref={groupRef}
      position={[WORLD.monolithPos.x, WORLD.monolithPos.y, WORLD.monolithPos.z]}
      rotation={[0, -0.35, 0]}
      name="local_code_ai_monolith"
    >
      {/* Obsidian octagonal foundation */}
      <mesh position={[0, 0.28, 0]} receiveShadow={enableShadows} castShadow={enableShadows}>
        <cylinderGeometry args={[4.4, 5.1, 0.58, 8]} />
        <meshStandardMaterial map={stoneTex.map} roughnessMap={stoneTex.roughnessMap} roughness={0.8} metalness={0.18} />
      </mesh>

      {/* Core golden crack seam pillars */}
      <group ref={sealRef}>
        <mesh>
          <boxGeometry args={[1.6, 7.6, 1.6]} />
          <meshStandardMaterial color="#121316" roughness={0.4} metalness={0.78} />
        </mesh>
        <mesh position={[0, 0, 0.84]}>
          <boxGeometry args={[0.09, 7.2, 0.04]} />
          <meshBasicMaterial ref={crackMatRef} color={[2.5, 2.0, 1.05]} transparent opacity={0.1} toneMapped={false} />
        </mesh>
      </group>

      {/* Four separating ancient monolith stone slabs */}
      {slabOffsets.map((s, i) => (
        <mesh
          key={i}
          ref={(el) => {
            slabRefs.current[i] = el;
          }}
          position={s.base}
          castShadow={enableShadows}
          receiveShadow={enableShadows}
        >
          <boxGeometry args={i < 2 ? [0.72, 7.8, 2.4] : [2.4, 7.8, 0.72]} />
          <meshStandardMaterial
            map={stoneTex.map}
            roughnessMap={stoneTex.roughnessMap}
            roughness={0.78}
            metalness={0.28}
            color="#202227"
          />
        </mesh>
      ))}

      {/* Revealed Local AI Core & Orbiting Code Fragments */}
      <group ref={coreGroupRef} position={[0, 4.6, 0]} visible={false}>
        <mesh ref={coreMeshRef}>
          <octahedronGeometry args={[0.88, 0]} />
          <meshStandardMaterial
            color="#211d16"
            emissive={PALETTE.ivoryGold}
            emissiveIntensity={1.65}
            metalness={0.88}
            roughness={0.18}
            toneMapped={false}
          />
        </mesh>
        <mesh ref={orbitRingRef}>
          <torusGeometry args={[1.65, 0.05, 8, 48]} />
          <meshBasicMaterial color={[2.4, 2.05, 1.2]} toneMapped={false} />
        </mesh>
        <group ref={codeShardsRef}>
          {codePlates.map((c, idx) => (
            <mesh
              key={idx}
              position={[Math.cos(c.angle) * c.r, c.y, Math.sin(c.angle) * c.r]}
              rotation={[0, -c.angle + Math.PI * 0.5, 0]}
            >
              <boxGeometry args={[c.w, c.h, 0.03]} />
              <meshBasicMaterial
                color={idx % 3 === 0 ? [2.2, 1.85, 1.1] : '#e4e0d4'}
                transparent
                opacity={0.78}
                toneMapped={false}
              />
            </mesh>
          ))}
        </group>
      </group>

      <pointLight
        ref={coreLightRef}
        position={[0, 4.8, 2.5]}
        color={PALETTE.ivoryGold}
        intensity={12}
        distance={24}
        decay={1.7}
      />
    </group>
  );
}
