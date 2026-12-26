import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { ROAD_CURVE, WORLD } from '../config/sceneConfig';
import { createGlowDiscTexture, createSoftSmokeTexture } from '../utils/proceduralTextures';
import { createSeededRandom } from '../utils/seededRandom';

interface AtmosphereProps {
  fogCardCount: number;
  emberCount: number;
  dustCount: number;
}

/**
 * Multi-layered gothic atmosphere:
 * 1. Drifting ground fog ribbons hugging the winding road, iron gate, and mausoleum terrace.
 * 2. Rising warm amber embers near the gate lanterns and mausoleum braziers.
 * 3. Suspended silver moonlight dust motes drifting across the midnight scene.
 */
export function Atmosphere({ fogCardCount, emberCount, dustCount }: AtmosphereProps) {
  const fogGroupRef = useRef<THREE.Group>(null);
  const embersRef = useRef<THREE.Points>(null);
  const dustRef = useRef<THREE.Points>(null);

  const smokeTex = useMemo(() => createSoftSmokeTexture(), []);
  const glowTex = useMemo(
    () => createGlowDiscTexture('rgba(255, 225, 195, 1)', 'rgba(255, 120, 40, 0)'),
    []
  );
  const dustTex = useMemo(
    () => createGlowDiscTexture('rgba(210, 228, 255, 0.9)', 'rgba(120, 155, 210, 0)'),
    []
  );

  useEffect(() => {
    return () => {
      smokeTex.dispose();
      glowTex.dispose();
      dustTex.dispose();
    };
  }, [smokeTex, glowTex, dustTex]);

  // Ground fog card layout distributed naturally along the entire winding path
  const fogCards = useMemo(() => {
    const rng = createSeededRandom(6619);
    const p = new THREE.Vector3();
    return Array.from({ length: fogCardCount }, (_, i) => {
      const u = 0.02 + (i / fogCardCount) * 0.96;
      ROAD_CURVE.getPointAt(u, p);
      return {
        key: i,
        baseX: p.x + (rng() - 0.5) * 20,
        y: p.y + 0.55 + rng() * 1.65,
        z: p.z + (rng() - 0.5) * 8,
        w: 18 + rng() * 18,
        h: 5.5 + rng() * 5.0,
        opacity: 0.11 + rng() * 0.12,
        speed: 0.25 + rng() * 0.35,
        phase: rng() * Math.PI * 2,
      };
    });
  }, [fogCardCount]);

  // Rising embers clustered around gate lanterns & mausoleum braziers
  const emberData = useMemo(() => {
    const rng = createSeededRandom(9001);
    const positions = new Float32Array(emberCount * 3);
    const baseXZ = new Float32Array(emberCount * 2);
    const speeds = new Float32Array(emberCount);
    const phases = new Float32Array(emberCount);

    for (let i = 0; i < emberCount; i++) {
      let cx = 0;
      let cz = 0;
      let cy = 0.8;
      const pick = rng();
      if (pick < 0.36) {
        // Gate pillar lanterns
        cx = (rng() > 0.5 ? 1 : -1) * WORLD.gatePillarOffset;
        cz = WORLD.gateZ + (rng() - 0.5) * 4;
        cy = 3.2;
      } else if (pick < 0.78) {
        // Mausoleum braziers & steps
        cx = (rng() > 0.5 ? 1 : -1) * 5.8 + (rng() - 0.5) * 4;
        cz = WORLD.mausoleumPos.z + 8.6 + (rng() - 0.5) * 5;
        cy = 2.6;
      } else {
        // Stray eerie embers drifting along road
        cx = (rng() - 0.5) * 18;
        cz = 14 - rng() * 130;
        cy = 0.4;
      }

      baseXZ[i * 2] = cx + (rng() - 0.5) * 2.2;
      baseXZ[i * 2 + 1] = cz + (rng() - 0.5) * 2.2;
      positions[i * 3] = baseXZ[i * 2];
      positions[i * 3 + 1] = cy + rng() * 7.0;
      positions[i * 3 + 2] = baseXZ[i * 2 + 1];
      speeds[i] = 0.45 + rng() * 0.9;
      phases[i] = rng() * Math.PI * 2;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    return { geo, baseXZ, speeds, phases };
  }, [emberCount]);

  // Ambient cold moonlight dust motes filling the cemetery volume
  const dustGeo = useMemo(() => {
    const rng = createSeededRandom(31415);
    const positions = new Float32Array(dustCount * 3);
    for (let i = 0; i < dustCount; i++) {
      positions[i * 3] = (rng() - 0.5) * 48;
      positions[i * 3 + 1] = 0.6 + rng() * 11.5;
      positions[i * 3 + 2] = 28 - rng() * 165;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    return geo;
  }, [dustCount]);

  useEffect(() => {
    return () => {
      emberData.geo.dispose();
      dustGeo.dispose();
    };
  }, [emberData.geo, dustGeo]);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();

    if (fogGroupRef.current) {
      fogGroupRef.current.children.forEach((child, idx) => {
        const card = fogCards[idx];
        if (!card) return;
        child.position.x = card.baseX + Math.sin(t * 0.14 * card.speed + card.phase) * 4.5;
      });
    }

    if (embersRef.current) {
      const posAttr = embersRef.current.geometry.getAttribute('position') as THREE.BufferAttribute;
      for (let i = 0; i < emberCount; i++) {
        const spd = emberData.speeds[i];
        const ph = emberData.phases[i];
        const y = ((t * spd + ph * 2.0) % 7.5) + 1.4;
        posAttr.setXYZ(
          i,
          emberData.baseXZ[i * 2] + Math.sin(t * 1.1 + ph) * 0.85,
          y,
          emberData.baseXZ[i * 2 + 1] + Math.cos(t * 0.9 + ph) * 0.65
        );
      }
      posAttr.needsUpdate = true;
    }

    if (dustRef.current) {
      dustRef.current.position.y = Math.sin(t * 0.25) * 0.22;
      dustRef.current.position.x = Math.cos(t * 0.18) * 0.35;
    }
  });

  return (
    <group name="cemetery_atmosphere">
      {/* Low horizontal layered drifting ground fog */}
      <group ref={fogGroupRef}>
        {fogCards.map((c) => (
          <mesh
            key={c.key}
            position={[c.baseX, c.y, c.z]}
            rotation={[0, 0, 0]}
          >
            <planeGeometry args={[c.w, c.h]} />
            <meshBasicMaterial
              map={smokeTex}
              color="#7a94b8"
              transparent
              opacity={c.opacity}
              depthWrite={false}
              side={THREE.DoubleSide}
            />
          </mesh>
        ))}
      </group>

      {/* Rising amber embers */}
      <points ref={embersRef} geometry={emberData.geo} frustumCulled={false}>
        <pointsMaterial
          map={glowTex}
          color="#ff9842"
          size={0.28}
          sizeAttenuation
          transparent
          opacity={0.82}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </points>

      {/* Suspended midnight mist motes */}
      <points ref={dustRef} geometry={dustGeo} frustumCulled={false}>
        <pointsMaterial
          map={dustTex}
          color="#a8c4eb"
          size={0.14}
          sizeAttenuation
          transparent
          opacity={0.34}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </points>
    </group>
  );
}
