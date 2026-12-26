import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { WORLD } from '../config/sceneConfig';
import { createGothicStoneTextures } from '../utils/proceduralTextures';
import { createSeededRandom } from '../utils/seededRandom';
import type { ScrollStateRef } from '../hooks/useScrollTimeline';
import { evaluateMonument, MONUMENT_RANGES } from './monuments/monumentState';

interface GridlockCityProps {
  scrollStateRef: React.MutableRefObject<ScrollStateRef>;
  lowQuality: boolean;
}

/**
 * Chapter 04 — The Broken Crossing (Gridlock 2.0).
 * Emergent miniature intelligent traffic city positioned beside the ruined
 * gothic stone bridge. Restrained amber avenues illuminate, lightweight instanced
 * vehicles move through intersections, and congestion hotspots pulse softly
 * from amber to muted crimson to illustrate event-driven traffic analysis.
 */
export function GridlockCity({ scrollStateRef, lowQuality }: GridlockCityProps) {
  const groupRef = useRef<THREE.Group>(null);
  const lidRef = useRef<THREE.Group>(null);
  const cityRiseRef = useRef<THREE.Group>(null);
  const crackMatRef = useRef<THREE.MeshBasicMaterial>(null);
  const bldgsRef = useRef<THREE.InstancedMesh>(null);
  const carsRef = useRef<THREE.InstancedMesh>(null);
  const hotspotsRef = useRef<THREE.Group>(null);
  const roadGlowMatRef = useRef<THREE.MeshBasicMaterial[]>([]);

  const stoneTex = useMemo(() => createGothicStoneTextures(2, 2), []);

  const { bldgGeo, bldgMat, bldgMatrices, carGeo, carMat, carSpecs, roadStrips } = useMemo(() => {
    const rng = createSeededRandom(2040);
    const bg = new THREE.BoxGeometry(0.9, 1, 0.9);
    bg.translate(0, 0.5, 0);
    const bm = new THREE.MeshStandardMaterial({
      color: '#1b1d22',
      emissive: '#3b3025',
      roughness: 0.62,
      metalness: 0.35,
    });

    const dummy = new THREE.Object3D();
    const matrices: THREE.Matrix4[] = [];
    // 4x4 city blocks separated by amber-lit avenues
    const gridOffsets = [-4.2, -1.4, 1.4, 4.2];
    for (const gx of gridOffsets) {
      for (const gz of gridOffsets) {
        const subCount = lowQuality ? 1 : 2;
        for (let k = 0; k < subCount; k++) {
          const ox = (rng() - 0.5) * 0.8;
          const oz = (rng() - 0.5) * 0.8;
          const h = 0.7 + rng() * 2.8;
          dummy.position.set(gx + ox, 0, gz + oz);
          dummy.rotation.set(0, 0, 0);
          dummy.scale.set(0.65 + rng() * 0.55, h, 0.65 + rng() * 0.55);
          dummy.updateMatrix();
          matrices.push(dummy.matrix.clone());
        }
      }
    }

    // Intersecting road avenues between blocks
    const strips: Array<{ pos: [number, number, number]; size: [number, number] }> = [
      { pos: [-2.8, 0.04, 0], size: [0.36, 11.4] },
      { pos: [0, 0.04, 0], size: [0.36, 11.4] },
      { pos: [2.8, 0.04, 0], size: [0.36, 11.4] },
      { pos: [0, 0.04, -2.8], size: [11.4, 0.36] },
      { pos: [0, 0.04, 0], size: [11.4, 0.36] },
      { pos: [0, 0.04, 2.8], size: [11.4, 0.36] },
    ];

    const cGeo = new THREE.BoxGeometry(0.18, 0.1, 0.36);
    const cMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.3, 1.55, 0.72), toneMapped: false });

    const specs = Array.from({ length: lowQuality ? 10 : 18 }, (_, i) => {
      const axis = i % 2 === 0 ? 'x' : 'z';
      const laneValues = [-2.8, 0, 2.8];
      const lane = laneValues[i % 3];
      const dir = i % 4 < 2 ? 1 : -1;
      return {
        axis,
        lane,
        dir,
        speed: 0.14 + rng() * 0.16,
        offset: rng(),
      };
    });

    return { bldgGeo: bg, bldgMat: bm, bldgMatrices: matrices, carGeo: cGeo, carMat: cMat, carSpecs: specs, roadStrips: strips };
  }, [lowQuality]);

  const _dummy = useMemo(() => new THREE.Object3D(), []);

  useEffect(() => {
    if (bldgsRef.current) {
      bldgMatrices.forEach((m, i) => bldgsRef.current!.setMatrixAt(i, m));
      bldgsRef.current.instanceMatrix.needsUpdate = true;
      bldgsRef.current.computeBoundingSphere();
    }
    return () => {
      bldgGeo.dispose();
      bldgMat.dispose();
      carGeo.dispose();
      carMat.dispose();
    };
  }, [bldgMatrices, bldgGeo, bldgMat, carGeo, carMat]);

  useFrame(() => {
    const p = scrollStateRef.current.smoothProgress;
    const ev = evaluateMonument(p, MONUMENT_RANGES.gridlock);
    if (groupRef.current) groupRef.current.visible = ev.visible;
    if (!ev.visible) return;

    const t = p * 90;

    if (lidRef.current) {
      // Ancient stone monument capstone glows amber, separates & levitates upward
      lidRef.current.position.y = 0.64 + ev.openLevel * 5.6;
      lidRef.current.position.z = -4 * ev.openLevel;
      lidRef.current.rotation.y = ev.openLevel * 0.12;
      lidRef.current.scale.setScalar(1 - ev.manifestLevel * 0.18);
    }

    if (crackMatRef.current) {
      crackMatRef.current.opacity = 0.1 + ev.awakenLevel * 0.85;
    }

    if (cityRiseRef.current) {
      // Smoothly rises out of the obsidian plinth beside the ruined bridge
      cityRiseRef.current.visible = ev.manifestLevel > .001;
      cityRiseRef.current.position.y = .38 + ev.manifestLevel * .5;
      cityRiseRef.current.scale.setScalar(ev.manifestLevel);
    }

    for (const material of roadGlowMatRef.current) material.opacity = ev.manifestLevel * .9;

    if (hotspotsRef.current) {
      hotspotsRef.current.children.forEach((child, idx) => {
        const mesh = child as THREE.Mesh;
        const pulse = 0.55 + 0.45 * Math.sin(t * 2.4 + idx * 1.9);
        const mat = mesh.material as THREE.MeshBasicMaterial;
        mat.opacity = ev.manifestLevel * (0.28 + pulse * 0.45);
        // Subtle amber -> crimson congestion transition
        mat.color.setRGB(1.8 + pulse * 0.6, 1.0 - pulse * 0.7, 0.25);
        const s = 0.85 + pulse * 0.42;
        mesh.scale.set(s, s, 1);
      });
    }

    if (carsRef.current) carsRef.current.visible = ev.manifestLevel > .05;
    if (carsRef.current && ev.manifestLevel > 0.05) {
      for (let i = 0; i < carSpecs.length; i++) {
        const s = carSpecs[i];
        const u = ((t * s.speed + s.offset) % 1) * 2 - 1; // -1..1
        const pos = u * 5.2 * s.dir;
        if (s.axis === 'x') {
          _dummy.position.set(pos, 0.12, s.lane + s.dir * 0.08);
          _dummy.rotation.set(0, Math.PI / 2, 0);
        } else {
          _dummy.position.set(s.lane + s.dir * 0.08, 0.12, pos);
          _dummy.rotation.set(0, 0, 0);
        }
        _dummy.scale.setScalar(ev.manifestLevel);
        _dummy.updateMatrix();
        carsRef.current.setMatrixAt(i, _dummy.matrix);
      }
      carsRef.current.instanceMatrix.needsUpdate = true;
    }
  });

  return (
    <group
      ref={groupRef}
      position={[WORLD.gridlockCityPos.x, WORLD.gridlockCityPos.y, WORLD.gridlockCityPos.z]}
      rotation={[0, -0.32, 0]}
      name="gridlock_city_monument"
    >
      {/* Stone plinth emerging out of the mist beside the bridge */}
      <mesh position={[0, -4.5, 0]}>
        <boxGeometry args={[12.8, 9.2, 12.8]} />
        <meshStandardMaterial map={stoneTex.map} roughnessMap={stoneTex.roughnessMap} roughness={0.88} color="#202328" />
      </mesh>
      <mesh position={[0, 0.15, 0]}>
        <boxGeometry args={[13.2, 0.45, 13.2]} />
        <meshStandardMaterial color="#181a1e" roughness={0.74} metalness={0.22} />
      </mesh>
      {/* Amber energy crack seam around monument opening */}
      <mesh position={[0, 0.39, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[5.8, 6.05, 4]} />
        <meshBasicMaterial ref={crackMatRef} color="#e0984c" transparent opacity={0.15} toneMapped={false} />
      </mesh>

      {/* Levitating ancient stone capstone / monument lid */}
      <group ref={lidRef} position={[0, 0.55, 0]}>
        <mesh>
          <boxGeometry args={[11.6, 0.52, 11.6]} />
          <meshStandardMaterial map={stoneTex.map} roughnessMap={stoneTex.roughnessMap} roughness={0.84} color="#282a30" emissive="#503721" />
        </mesh>
        <mesh position={[0, 0.42, 0]}>
          <boxGeometry args={[8.2, 0.38, 8.2]} />
          <meshStandardMaterial color="#222429" emissive="#29231e" roughness={0.86} />
        </mesh>
      </group>

      {/* Rising miniature traffic network */}
      <group ref={cityRiseRef} position={[0, -2.4, 0]}>
        <instancedMesh ref={bldgsRef} args={[bldgGeo, bldgMat, bldgMatrices.length]} />

        {/* Amber-lit traffic avenues */}
        {roadStrips.map((r, i) => (
          <mesh key={i} position={r.pos} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={r.size} />
            <meshBasicMaterial
              ref={mat => { if (mat) roadGlowMatRef.current[i] = mat; }}
              color="#d9964e"
              transparent
              opacity={0.48}
            />
          </mesh>
        ))}

        {/* Congestion hotspots at intersections */}
        <group ref={hotspotsRef}>
          {[
            [0, 0.08, 0],
            [-2.8, 0.08, 2.8],
            [2.8, 0.08, -2.8],
          ].map((pos, i) => (
            <mesh key={i} position={pos as [number, number, number]} rotation={[-Math.PI / 2, 0, 0]}>
              <ringGeometry args={[0.32, 0.88, 24]} />
              <meshBasicMaterial color={[2.2, 0.65, 0.25]} transparent opacity={0.45} toneMapped={false} />
            </mesh>
          ))}
        </group>

        {/* Moving instanced vehicles */}
        <instancedMesh ref={carsRef} args={[carGeo, carMat, carSpecs.length]} />
      </group>
    </group>
  );
}
