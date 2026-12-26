import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { ROAD_CURVE, WORLD } from '../config/sceneConfig';
import { createGlowDiscTexture, createSoftSmokeTexture } from '../utils/proceduralTextures';
import { createSeededRandom, damp } from '../utils/seededRandom';

interface AtmosphereProps {
  fogCardCount: number;
  emberCount: number;
  dustCount: number;
  bikeWorldPoseRef: React.MutableRefObject<{
    position: THREE.Vector3;
    forward: THREE.Vector3;
    right: THREE.Vector3;
    bankAngle: number;
    u: number;
  }>;
}

/**
 * Reactive gothic atmosphere:
 * - Layered ground fog that parts softly outward as the motorcycle passes through it.
 * - Deep churning ravine fog bank filling the chasm below the ruined stone bridge.
 * - Warm amber embers around landmarks and pale ash motes in moonlight.
 */
export function Atmosphere({
  fogCardCount,
  emberCount,
  dustCount,
  bikeWorldPoseRef,
}: AtmosphereProps) {
  const fogGroupRef = useRef<THREE.Group>(null);
  const ravineFogRef = useRef<THREE.Group>(null);
  const embersRef = useRef<THREE.Points>(null);
  const dustRef = useRef<THREE.Points>(null);

  const smokeTex = useMemo(() => createSoftSmokeTexture(), []);
  const glowTex = useMemo(
    () => createGlowDiscTexture('rgba(255, 205, 155, 1)', 'rgba(205, 85, 32, 0)'),
    []
  );
  const dustTex = useMemo(
    () => createGlowDiscTexture('rgba(218, 220, 224, 0.85)', 'rgba(130, 134, 142, 0)'),
    []
  );

  useEffect(() => {
    return () => {
      smokeTex.dispose();
      glowTex.dispose();
      dustTex.dispose();
    };
  }, [smokeTex, glowTex, dustTex]);

  const fogCards = useMemo(() => {
    const rng = createSeededRandom(6619);
    const p = new THREE.Vector3();
    return Array.from({ length: fogCardCount }, (_, i) => {
      const u = 0.02 + (i / fogCardCount) * 0.96;
      ROAD_CURVE.getPointAt(u, p);
      return {
        key: i,
        baseX: p.x + (rng() - 0.5) * 18,
        y: p.y + 0.5 + rng() * 1.5,
        z: p.z + (rng() - 0.5) * 8,
        w: 16 + rng() * 18,
        h: 5.2 + rng() * 4.5,
        baseOpacity: 0.1 + rng() * 0.11,
        speed: 0.25 + rng() * 0.35,
        phase: rng() * Math.PI * 2,
      };
    });
  }, [fogCardCount]);

  // Dense billowing fog banks deep inside the bridge ravine
  const ravineFog = useMemo(() => {
    const rng = createSeededRandom(4919);
    return Array.from({ length: 10 }, (_, i) => ({
      key: i,
      baseX: (rng() - 0.5) * 42,
      y: -3.8 + rng() * 3.2,
      z: WORLD.bridgeStartZ - 4 - rng() * 40,
      w: 38 + rng() * 24,
      h: 12 + rng() * 8,
      opacity: 0.22 + rng() * 0.14,
      phase: rng() * Math.PI * 2,
    }));
  }, []);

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
      if (pick < 0.28) {
        cx = (rng() > 0.5 ? 1 : -1) * WORLD.gatePillarOffset;
        cz = WORLD.gateZ + (rng() - 0.5) * 4;
        cy = 3.2;
      } else if (pick < 0.54) {
        cx = WORLD.discoveryPos.x + (rng() - 0.5) * 6;
        cz = WORLD.discoveryPos.z + (rng() - 0.5) * 6;
        cy = 1.4;
      } else if (pick < 0.82) {
        cx = WORLD.mausoleumPos.x + (rng() > 0.5 ? 1 : -1) * 6;
        cz = WORLD.mausoleumPos.z + 8.5 + (rng() - 0.5) * 4;
        cy = 2.6;
      } else {
        cx = (rng() - 0.5) * 20;
        cz = 16 - rng() * 270;
        cy = 0.8;
      }

      baseXZ[i * 2] = cx + (rng() - 0.5) * 2.4;
      baseXZ[i * 2 + 1] = cz + (rng() - 0.5) * 2.4;
      positions[i * 3] = baseXZ[i * 2];
      positions[i * 3 + 1] = cy + rng() * 7.5;
      positions[i * 3 + 2] = baseXZ[i * 2 + 1];
      speeds[i] = 0.42 + rng() * 0.88;
      phases[i] = rng() * Math.PI * 2;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    return { geo, baseXZ, speeds, phases };
  }, [emberCount]);

  const dustGeo = useMemo(() => {
    const rng = createSeededRandom(31415);
    const positions = new Float32Array(dustCount * 3);
    for (let i = 0; i < dustCount; i++) {
      positions[i * 3] = (rng() - 0.5) * 56;
      positions[i * 3 + 1] = 0.6 + rng() * 14.0;
      positions[i * 3 + 2] = 32 - rng() * 310;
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

  useFrame(({ clock }, dt) => {
    const t = clock.getElapsedTime();
    const bx = bikeWorldPoseRef.current.position.x;
    const bz = bikeWorldPoseRef.current.position.z;

    // Reactive fog dispersion around the passing motorcycle
    if (fogGroupRef.current) {
      fogGroupRef.current.children.forEach((child, idx) => {
        const card = fogCards[idx];
        if (!card) return;
        const driftX = Math.sin(t * 0.13 * card.speed + card.phase) * 4.2;
        const dx = card.baseX + driftX - bx;
        const dz = card.z - bz;
        const dist = Math.hypot(dx, dz);

        let targetX = card.baseX + driftX;
        let targetOp = card.baseOpacity;
        if (dist < 14) {
          const push = (1 - dist / 14);
          const sign = dx >= 0 ? 1 : -1;
          targetX += sign * push * 5.8;
          targetOp *= 1 - push * 0.65;
        }
        child.position.x = damp(child.position.x, targetX, 3.2, dt);
        const mesh = child as THREE.Mesh;
        const mat = mesh.material as THREE.MeshBasicMaterial;
        mat.opacity = damp(mat.opacity, targetOp, 3.2, dt);
      });
    }

    if (ravineFogRef.current) {
      ravineFogRef.current.children.forEach((child, idx) => {
        const r = ravineFog[idx];
        if (!r) return;
        child.position.x = r.baseX + Math.sin(t * 0.08 + r.phase) * 6.5;
      });
    }

    if (embersRef.current) {
      const posAttr = embersRef.current.geometry.getAttribute('position') as THREE.BufferAttribute;
      for (let i = 0; i < emberCount; i++) {
        const spd = emberData.speeds[i];
        const ph = emberData.phases[i];
        const y = ((t * spd + ph * 2.0) % 8.2) + 1.2;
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
      dustRef.current.position.y = Math.sin(t * 0.24) * 0.24;
      dustRef.current.position.x = Math.cos(t * 0.16) * 0.32;
    }
  });

  return (
    <group name="cemetery_atmosphere">
      <group ref={fogGroupRef}>
        {fogCards.map((c) => (
          <mesh key={c.key} position={[c.baseX, c.y, c.z]}>
            <planeGeometry args={[c.w, c.h]} />
            <meshBasicMaterial
              map={smokeTex}
              color="#7a808a"
              transparent
              opacity={c.baseOpacity}
              depthWrite={false}
              side={THREE.DoubleSide}
            />
          </mesh>
        ))}
      </group>

      {/* Deep churning mist floor inside the ruined bridge ravine */}
      <group ref={ravineFogRef}>
        {ravineFog.map((r) => (
          <mesh key={r.key} position={[r.baseX, r.y, r.z]}>
            <planeGeometry args={[r.w, r.h]} />
            <meshBasicMaterial
              map={smokeTex}
              color="#868d96"
              transparent
              opacity={r.opacity}
              depthWrite={false}
              side={THREE.DoubleSide}
            />
          </mesh>
        ))}
      </group>

      <points ref={embersRef} geometry={emberData.geo} frustumCulled={false}>
        <pointsMaterial
          map={glowTex}
          color="#df8c46"
          size={0.26}
          sizeAttenuation
          transparent
          opacity={0.78}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </points>

      <points ref={dustRef} geometry={dustGeo} frustumCulled={false}>
        <pointsMaterial
          map={dustTex}
          color="#c0c4ca"
          size={0.13}
          sizeAttenuation
          transparent
          opacity={0.32}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </points>
    </group>
  );
}
