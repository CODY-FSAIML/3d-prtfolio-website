import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { PALETTE, WORLD } from '../config/sceneConfig';
import { createGothicStoneTextures, createGlowDiscTexture } from '../utils/proceduralTextures';
import { clamp, smoothstep } from '../utils/seededRandom';
import type { ScrollStateRef } from '../hooks/useScrollTimeline';

interface RuinedBridgeProps {
  scrollStateRef: React.MutableRefObject<ScrollStateRef>;
  enableShadows: boolean;
}

/**
 * Chapter IV — The Crossing.
 * Procedural ruined gothic stone viaduct spanning the deep mist-choked ravine.
 * Features massive arched masonry piers, fractured crenellated parapets, fallen
 * rubble chunks, and reactive iron lantern pillars that ignite progressively as
 * the riderless motorcycle crosses the span.
 */
export function RuinedBridge({ scrollStateRef, enableShadows }: RuinedBridgeProps) {
  const stoneTex = useMemo(() => createGothicStoneTextures(3, 2), []);
  const glowTex = useMemo(
    () => createGlowDiscTexture('rgba(255, 198, 128, 0.9)', 'rgba(210, 90, 28, 0)'),
    []
  );

  const lanternRefs = useRef<Array<THREE.MeshBasicMaterial | null>>([]);
  const haloRefs = useRef<Array<THREE.SpriteMaterial | null>>([]);
  const lightRefs = useRef<Array<THREE.PointLight | null>>([]);
  const groupRef = useRef<THREE.Group>(null);

  useEffect(() => {
    return () => {
      stoneTex.dispose();
      glowTex.dispose();
    };
  }, [stoneTex, glowTex]);

  const spanLen = Math.abs(WORLD.bridgeEndZ - WORLD.bridgeStartZ); // 48m
  const centerZ = (WORLD.bridgeStartZ + WORLD.bridgeEndZ) * 0.5; // -140
  const deckY = WORLD.bridgeY; // 1.65
  const pierDepth = deckY - WORLD.ravineDepth + 3.0; // reaches well below ravine floor

  // 4 gothic stone piers creating 3 soaring arches across the abyss
  const pierZs = useMemo(() => [-120, -133.5, -146.5, -160], []);

  // Broken parapet sections with intentional gaps/ruin for storytelling silhouette
  const parapetBlocks = useMemo(() => {
    const blocks: Array<{ x: number; z: number; h: number; len: number; tilt: number; key: string }> = [];
    const halfW = WORLD.roadWidth * 0.5 + 0.55;
    const segments = [
      { z: -119, len: 5.2, hL: 1.15, hR: 1.2, tL: 0, tR: 0.02 },
      { z: -125, len: 4.8, hL: 0.95, hR: 0.65, tL: -0.04, tR: 0.08 },
      { z: -131.5, len: 4.4, hL: 0.48, hR: 1.1, tL: 0.06, tR: -0.03 },
      { z: -138, len: 5.0, hL: 1.18, hR: 0.52, tL: -0.02, tR: 0.1 },
      { z: -144.5, len: 4.6, hL: 0.88, hR: 1.12, tL: 0.05, tR: 0 },
      { z: -151, len: 4.9, hL: 1.1, hR: 0.78, tL: 0, tR: -0.06 },
      { z: -157.5, len: 5.4, hL: 1.2, hR: 1.16, tL: 0.02, tR: -0.02 },
    ];
    segments.forEach((s, i) => {
      blocks.push({ x: -halfW, z: s.z, h: s.hL, len: s.len, tilt: s.tL, key: `L_${i}` });
      blocks.push({ x: halfW, z: s.z, h: s.hR, len: s.len, tilt: s.tR, key: `R_${i}` });
    });
    return blocks;
  }, []);

  // Bridge lantern pairs positioned along the crossing piers (trigger scroll thresholds)
  const bridgeLanterns = useMemo(
    () => [
      { x: -3.55, z: -120, trigger: 0.49 },
      { x: 3.55, z: -120, trigger: 0.49 },
      { x: -3.55, z: -133.5, trigger: 0.545 },
      { x: 3.55, z: -133.5, trigger: 0.545 },
      { x: -3.55, z: -146.5, trigger: 0.595 },
      { x: 3.55, z: -146.5, trigger: 0.595 },
      { x: -3.55, z: -160, trigger: 0.64 },
      { x: 3.55, z: -160, trigger: 0.64 },
    ],
    []
  );

  // Decorative stone arch ribs between piers
  const archCenters = useMemo(() => [-126.75, -140, -153.25], []);

  useFrame(({ clock }) => {
    const p = scrollStateRef.current.smoothProgress;
    // Lazy distance visibility gating for GTX 1650 efficiency
    if (groupRef.current) {
      groupRef.current.visible = p > 0.25 && p < 0.92;
    }
    if (p <= 0.25 || p >= 0.92) return;

    const t = clock.getElapsedTime();
    bridgeLanterns.forEach((bl, i) => {
      const ignite = smoothstep(bl.trigger - 0.04, bl.trigger + 0.025, p);
      const flicker = 0.9 + Math.sin(t * 7.2 + i * 1.7) * 0.07 + Math.cos(t * 13.1 + i) * 0.03;
      const lvl = clamp(ignite * flicker, 0, 1.2);

      const core = lanternRefs.current[i];
      if (core) core.color.setRGB(2.6 * lvl, 1.45 * lvl, 0.55 * lvl);

      const halo = haloRefs.current[i];
      if (halo) halo.opacity = 0.55 * lvl;

      const light = lightRefs.current[i];
      if (light) light.intensity = 15 * lvl;
    });
  });

  return (
    <group ref={groupRef} name="ruined_gothic_bridge">
      {/* Heavy stone deck understructure beneath road ribbon */}
      <mesh
        position={[0, deckY - 0.65, centerZ]}
        receiveShadow={enableShadows}
        castShadow={enableShadows}
      >
        <boxGeometry args={[WORLD.roadWidth + 2.2, 1.25, spanLen + 4]} />
        <meshStandardMaterial
          map={stoneTex.map}
          roughnessMap={stoneTex.roughnessMap}
          bumpMap={stoneTex.bumpMap}
          bumpScale={0.14}
          roughness={0.86}
          metalness={0.05}
        />
      </mesh>

      {/* Massive vertical masonry piers plunging deep into the mist ravine */}
      {pierZs.map((pz, idx) => (
        <group key={idx} position={[0, 0, pz]}>
          <mesh
            position={[0, deckY - pierDepth * 0.5 - 0.6, 0]}
            castShadow={enableShadows}
            receiveShadow={enableShadows}
          >
            <boxGeometry args={[WORLD.roadWidth + 3.4, pierDepth, 3.2]} />
            <meshStandardMaterial
              map={stoneTex.map}
              roughnessMap={stoneTex.roughnessMap}
              roughness={0.9}
              metalness={0.04}
            />
          </mesh>
          {/* Side buttress plinths */}
          <mesh position={[-(WORLD.roadWidth * 0.5 + 1.8), deckY - 3.6, 0]}>
            <boxGeometry args={[1.25, 7.6, 4.1]} />
            <meshStandardMaterial color="#212429" roughness={0.9} />
          </mesh>
          <mesh position={[WORLD.roadWidth * 0.5 + 1.8, deckY - 3.6, 0]}>
            <boxGeometry args={[1.25, 7.6, 4.1]} />
            <meshStandardMaterial color="#212429" roughness={0.9} />
          </mesh>
        </group>
      ))}

      {/* Soaring gothic side stone arches spanning between piers */}
      {archCenters.map((az, idx) => (
        <group key={idx} position={[0, deckY - 5.2, az]}>
          <mesh position={[-(WORLD.roadWidth * 0.5 + 0.6), 0, 0]} rotation={[0, Math.PI / 2, 0]}>
            <torusGeometry args={[5.4, 0.72, 8, 22, Math.PI]} />
            <meshStandardMaterial color="#1f2328" roughness={0.9} />
          </mesh>
          <mesh position={[WORLD.roadWidth * 0.5 + 0.6, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
            <torusGeometry args={[5.4, 0.72, 8, 22, Math.PI]} />
            <meshStandardMaterial color="#1f2328" roughness={0.9} />
          </mesh>
        </group>
      ))}

      {/* Fractured low stone parapets */}
      {parapetBlocks.map((b) => (
        <mesh
          key={b.key}
          position={[b.x, deckY + b.h * 0.5, b.z]}
          rotation={[b.tilt * 0.4, b.tilt * 0.2, b.tilt]}
          castShadow={enableShadows}
          receiveShadow={enableShadows}
        >
          <boxGeometry args={[0.68, b.h, b.len]} />
          <meshStandardMaterial
            map={stoneTex.map}
            roughnessMap={stoneTex.roughnessMap}
            roughness={0.89}
          />
        </mesh>
      ))}

      {/* Reactive wrought-iron lantern stanchions along bridge piers */}
      {bridgeLanterns.map((bl, i) => (
        <group key={i} position={[bl.x, deckY, bl.z]}>
          {/* Iron stanchion post */}
          <mesh position={[0, 1.45, 0]}>
            <boxGeometry args={[0.38, 2.9, 0.38]} />
            <meshStandardMaterial color="#1b1e23" metalness={0.78} roughness={0.5} />
          </mesh>
          <mesh position={[0, 2.95, 0]}>
            <boxGeometry args={[0.54, 0.24, 0.54]} />
            <meshStandardMaterial color="#25282e" metalness={0.7} roughness={0.55} />
          </mesh>
          {/* Flame core */}
          <mesh position={[0, 3.25, 0]}>
            <sphereGeometry args={[0.14, 10, 10]} />
            <meshBasicMaterial
              ref={(el) => {
                lanternRefs.current[i] = el;
              }}
              color={[0, 0, 0]}
              toneMapped={false}
            />
          </mesh>
          {/* Soft warm halo */}
          <sprite position={[0, 3.25, 0]} scale={[2.4, 2.4, 1]}>
            <spriteMaterial
              ref={(el) => {
                haloRefs.current[i] = el;
              }}
              map={glowTex}
              color={PALETTE.lanternGlow}
              transparent
              opacity={0}
              depthWrite={false}
              blending={THREE.AdditiveBlending}
            />
          </sprite>
          {/* Limit active point lights strictly to left side pairs to stay super light on GTX 1650 */}
          {i % 2 === 0 && (
            <pointLight
              ref={(el) => {
                lightRefs.current[i] = el;
              }}
              position={[bl.x < 0 ? 1.2 : -1.2, 3.4, 0]}
              color={PALETTE.lanternFlame}
              intensity={0}
              distance={18}
              decay={1.8}
            />
          )}
        </group>
      ))}
    </group>
  );
}
