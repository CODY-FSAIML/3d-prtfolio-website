import { useEffect, useMemo, useRef } from 'react';
import { useGLTF } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { MODEL_PATHS, PALETTE, WORLD } from '../config/sceneConfig';
import { createGothicStoneTextures, createGlowDiscTexture } from '../utils/proceduralTextures';
import { createSeededRandom, smoothstep } from '../utils/seededRandom';
import type { ScrollStateRef } from '../hooks/useScrollTimeline';

interface DiscoveryMonumentProps {
  scrollStateRef: React.MutableRefObject<ScrollStateRef>;
  enableShadows: boolean;
}

/**
 * Chapter III — The First Discovery.
 * A monumental stepped stone clearing containing a colossal weathered tombstone,
 * levitating satellite tombstones, orbiting fractured monolith shards, a restrained
 * crimson/amber ritual ring etched into stone, and rising ash particles that awaken
 * dynamically as the motorcycle approaches.
 */
export function DiscoveryMonument({ scrollStateRef, enableShadows }: DiscoveryMonumentProps) {
  const { scene } = useGLTF(MODEL_PATHS.tombstone);
  const groupRef = useRef<THREE.Group>(null);
  const orbitRef = useRef<THREE.Group>(null);
  const floatersRef = useRef<Array<THREE.Group | null>>([]);
  const particlesRef = useRef<THREE.Points>(null);
  const sigilMatRef = useRef<THREE.MeshBasicMaterial>(null);
  const glowLightRef = useRef<THREE.PointLight>(null);

  const stoneTex = useMemo(() => createGothicStoneTextures(3, 2), []);
  const glowTex = useMemo(
    () => createGlowDiscTexture('rgba(235, 165, 120, 0.95)', 'rgba(140, 28, 36, 0)'),
    []
  );

  // Merge and ground-align hero tombstone once
  const { tombstoneGeo, tombstoneMat } = useMemo(() => {
    scene.updateMatrixWorld(true);
    const positions: number[] = [];
    const normals: number[] = [];
    const uvs: number[] = [];
    let map: THREE.Texture | null = null;
    const v = new THREE.Vector3();
    const n = new THREE.Vector3();
    const nm = new THREE.Matrix3();

    scene.traverse((obj) => {
      if (!(obj instanceof THREE.Mesh)) return;
      const g = obj.geometry;
      const p = g.getAttribute('position');
      if (!p) return;
      const no = g.getAttribute('normal');
      const uv = g.getAttribute('uv');
      const idx = g.getIndex();
      if (!map) {
        const mat = Array.isArray(obj.material) ? obj.material[0] : obj.material;
        if (mat && 'map' in mat && mat.map instanceof THREE.Texture) map = mat.map;
      }
      nm.getNormalMatrix(obj.matrixWorld);
      const count = idx ? idx.count : p.count;
      for (let i = 0; i < count; i++) {
        const vi = idx ? idx.getX(i) : i;
        v.fromBufferAttribute(p, vi).applyMatrix4(obj.matrixWorld);
        positions.push(v.x, v.y, v.z);
        if (no) {
          n.fromBufferAttribute(no, vi).applyMatrix3(nm).normalize();
          normals.push(n.x, n.y, n.z);
        } else normals.push(0, 1, 0);
        if (uv) uvs.push(uv.getX(vi), uv.getY(vi));
        else uvs.push(0, 0);
      }
    });

    const merged = new THREE.BufferGeometry();
    merged.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    merged.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
    merged.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    merged.computeBoundingBox();
    const bb = merged.boundingBox!;
    const c = new THREE.Vector3();
    bb.getCenter(c);
    merged.translate(-c.x, -bb.min.y, -c.z);
    merged.computeVertexNormals();

    const material = new THREE.MeshStandardMaterial({
      map: map || undefined,
      color: '#80848a',
      roughness: 0.85,
      metalness: 0.08,
    });
    return { tombstoneGeo: merged, tombstoneMat: material };
  }, [scene]);

  // Levitating satellite tombstones around the monument
  const floaters = useMemo(
    () => [
      { angle: 0.4, r: 4.9, baseH: 0.45, rise: 1.9, scale: 1.05, speed: 0.9, phase: 0.3 },
      { angle: 2.1, r: 5.4, baseH: 0.45, rise: 2.6, scale: 0.95, speed: 0.72, phase: 1.7 },
      { angle: 3.7, r: 4.7, baseH: 0.45, rise: 1.5, scale: 1.15, speed: 1.05, phase: 3.2 },
      { angle: 5.2, r: 5.2, baseH: 0.45, rise: 2.2, scale: 0.9, speed: 0.84, phase: 4.5 },
    ],
    []
  );

  // Orbiting ancient fractured monolith shards
  const shards = useMemo(() => {
    const rng = createSeededRandom(5150);
    return Array.from({ length: 14 }, (_, i) => ({
      key: i,
      angle: (i / 14) * Math.PI * 2 + (rng() - 0.5) * 0.25,
      r: 3.4 + rng() * 3.8,
      y: 2.2 + rng() * 5.2,
      sx: 0.26 + rng() * 0.38,
      sy: 0.55 + rng() * 0.9,
      sz: 0.24 + rng() * 0.32,
      rx: rng() * Math.PI,
      rz: rng() * Math.PI,
    }));
  }, []);

  // Upward-rising supernatural ash/ember stream around monument
  const particleData = useMemo(() => {
    const rng = createSeededRandom(8844);
    const count = 75;
    const positions = new Float32Array(count * 3);
    const angles = new Float32Array(count);
    const radii = new Float32Array(count);
    const speeds = new Float32Array(count);
    const phases = new Float32Array(count);

    for (let i = 0; i < count; i++) {
      angles[i] = rng() * Math.PI * 2;
      radii[i] = 1.6 + rng() * 4.8;
      speeds[i] = 0.55 + rng() * 1.15;
      phases[i] = rng() * 10;
      positions[i * 3] = Math.cos(angles[i]) * radii[i];
      positions[i * 3 + 1] = rng() * 8;
      positions[i * 3 + 2] = Math.sin(angles[i]) * radii[i];
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    return { geo, count, angles, radii, speeds, phases };
  }, []);

  useEffect(() => {
    return () => {
      tombstoneGeo.dispose();
      tombstoneMat.dispose();
      stoneTex.dispose();
      glowTex.dispose();
      particleData.geo.dispose();
    };
  }, [tombstoneGeo, tombstoneMat, stoneTex, glowTex, particleData.geo]);

  useFrame(({ clock }) => {
    const p = scrollStateRef.current.smoothProgress;
    // Lazy chapter culling
    if (groupRef.current) {
      groupRef.current.visible = p > 0.14 && p < 0.72;
    }
    if (p <= 0.14 || p >= 0.72) return;

    const t = clock.getElapsedTime();
    // Awakens strongly as motorcycle approaches Chapter III (p ~ 0.30 -> 0.45)
    const awaken = smoothstep(0.26, 0.42, p);

    if (orbitRef.current) {
      orbitRef.current.rotation.y = t * 0.18;
      orbitRef.current.position.y = awaken * 0.6;
    }

    floaters.forEach((f, i) => {
      const node = floatersRef.current[i];
      if (!node) return;
      const lift = awaken * (f.rise + Math.sin(t * f.speed + f.phase) * 0.45);
      node.position.set(Math.cos(f.angle) * f.r, f.baseH + lift, Math.sin(f.angle) * f.r);
      node.rotation.x = awaken * Math.sin(t * 0.6 + f.phase) * 0.14;
      node.rotation.z = awaken * Math.cos(t * 0.5 + f.phase) * 0.16;
    });

    if (sigilMatRef.current) {
      sigilMatRef.current.opacity = 0.08 + awaken * (0.55 + Math.sin(t * 2.1) * 0.12);
    }
    if (glowLightRef.current) {
      glowLightRef.current.intensity = 4 + awaken * (28 + Math.sin(t * 2.4) * 5);
    }

    if (particlesRef.current) {
      const attr = particlesRef.current.geometry.getAttribute('position') as THREE.BufferAttribute;
      for (let i = 0; i < particleData.count; i++) {
        const a = particleData.angles[i] + t * 0.16;
        const r = particleData.radii[i];
        const y = ((t * particleData.speeds[i] + particleData.phases[i]) % 9.5) + 0.35;
        attr.setXYZ(i, Math.cos(a) * r, y, Math.sin(a) * r);
      }
      attr.needsUpdate = true;
      (particlesRef.current.material as THREE.PointsMaterial).opacity = 0.15 + awaken * 0.65;
    }
  });

  return (
    <group
      ref={groupRef}
      position={[WORLD.discoveryPos.x, WORLD.discoveryPos.y, WORLD.discoveryPos.z]}
      name="discovery_monument"
    >
      {/* Circular stepped ashlar dais */}
      <mesh position={[0, 0.18, 0]} receiveShadow={enableShadows} castShadow={enableShadows}>
        <cylinderGeometry args={[7.2, 7.8, 0.42, 32]} />
        <meshStandardMaterial
          map={stoneTex.map}
          roughnessMap={stoneTex.roughnessMap}
          roughness={0.86}
        />
      </mesh>
      <mesh position={[0, 0.48, 0]} receiveShadow={enableShadows}>
        <cylinderGeometry args={[4.4, 4.9, 0.32, 24]} />
        <meshStandardMaterial color="#23262b" roughness={0.84} />
      </mesh>

      {/* Hairline glowing ritual ring etched into stone */}
      <mesh position={[0, 0.66, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[3.15, 3.28, 48]} />
        <meshBasicMaterial
          ref={sigilMatRef}
          color={[2.2, 0.42, 0.38]}
          transparent
          opacity={0.18}
          toneMapped={false}
        />
      </mesh>

      {/* Colossal Hero Tombstone */}
      <group position={[0, 0.64, 0]} rotation={[0, -0.58, 0]} scale={[3.2, 3.4, 3.2]}>
        <mesh geometry={tombstoneGeo} material={tombstoneMat} castShadow={enableShadows} receiveShadow={enableShadows} />
      </group>

      {/* Restrained crimson-amber supernatural uplight */}
      <pointLight
        ref={glowLightRef}
        position={[0, 2.2, 1.8]}
        color={PALETTE.crimsonEnergy}
        intensity={18}
        distance={22}
        decay={1.8}
      />

      {/* Levitating surrounding tombstones */}
      {floaters.map((f, i) => (
        <group
          key={i}
          ref={(el) => {
            floatersRef.current[i] = el;
          }}
          position={[Math.cos(f.angle) * f.r, f.baseH, Math.sin(f.angle) * f.r]}
          rotation={[0, -f.angle + Math.PI * 0.5, 0]}
          scale={f.scale}
        >
          <mesh geometry={tombstoneGeo} material={tombstoneMat} castShadow={false} />
        </group>
      ))}

      {/* Orbiting ancient stone fragments */}
      <group ref={orbitRef}>
        {shards.map((s) => (
          <mesh
            key={s.key}
            position={[Math.cos(s.angle) * s.r, s.y, Math.sin(s.angle) * s.r]}
            rotation={[s.rx, s.angle, s.rz]}
            scale={[s.sx, s.sy, s.sz]}
          >
            <dodecahedronGeometry args={[1, 0]} />
            <meshStandardMaterial color="#30343a" roughness={0.88} metalness={0.08} />
          </mesh>
        ))}
      </group>

      {/* Rising supernatural ash & ember particles */}
      <points ref={particlesRef} geometry={particleData.geo} frustumCulled={false}>
        <pointsMaterial
          map={glowTex}
          color="#d96a42"
          size={0.28}
          sizeAttenuation
          transparent
          opacity={0.45}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </points>
    </group>
  );
}
