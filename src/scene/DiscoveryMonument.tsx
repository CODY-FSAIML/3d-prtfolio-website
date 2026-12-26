import { useEffect, useMemo, useRef } from 'react';
import { useGLTF } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { getModelPath, PALETTE, WORLD } from '../config/sceneConfig';
import { createGothicStoneTextures, createGlowDiscTexture } from '../utils/proceduralTextures';
import { createSeededRandom } from '../utils/seededRandom';
import type { ScrollStateRef } from '../hooks/useScrollTimeline';
import { evaluateMonument, MONUMENT_RANGES } from './monuments/monumentState';

interface DiscoveryMonumentProps {
  scrollStateRef: React.MutableRefObject<ScrollStateRef>;
  enableShadows: boolean;
  lowQuality: boolean;
}

/**
 * Chapter 03 — The Crimson Monument (Tomato Live).
 * Ancient stone tomb with glowing crimson cracks, levitating stone lid slab,
 * orbiting fragments, and an emerging miniature 3D real-time delivery & dispatch
 * network (instanced buildings, order locations, route arcs & moving riders).
 */
export function DiscoveryMonument({
  scrollStateRef,
  enableShadows,
  lowQuality,
}: DiscoveryMonumentProps) {
  const { scene } = useGLTF(getModelPath('tombstone', lowQuality));
  const groupRef = useRef<THREE.Group>(null);
  const lidRef = useRef<THREE.Group>(null);
  const orbitRef = useRef<THREE.Group>(null);
  const networkRef = useRef<THREE.Group>(null);
  const buildingsRef = useRef<THREE.InstancedMesh>(null);
  const ridersRef = useRef<THREE.InstancedMesh>(null);
  const floatersRef = useRef<Array<THREE.Group | null>>([]);
  const crackMatRef = useRef<THREE.MeshBasicMaterial>(null);
  const sigilMatRef = useRef<THREE.MeshBasicMaterial>(null);
  const glowLightRef = useRef<THREE.PointLight>(null);
  const particlesRef = useRef<THREE.Points>(null);

  const stoneTex = useMemo(() => createGothicStoneTextures(3, 2), []);
  const glowTex = useMemo(
    () => createGlowDiscTexture('rgba(235, 118, 92, 0.92)', 'rgba(130, 18, 28, 0)'),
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

    return {
      tombstoneGeo: merged,
      tombstoneMat: new THREE.MeshStandardMaterial({
        map: map || undefined,
        color: '#7c7e84',
        roughness: 0.85,
        metalness: 0.08,
      }),
    };
  }, [scene]);

  // Levitating satellite tombstones
  const floaters = useMemo(
    () => [
      { angle: 0.45, r: 5.1, baseH: 0.42, rise: 1.8, scale: 0.95, speed: 0.85, phase: 0.3 },
      { angle: 2.15, r: 5.5, baseH: 0.42, rise: 2.4, scale: 0.88, speed: 0.72, phase: 1.7 },
      { angle: 3.75, r: 4.9, baseH: 0.42, rise: 1.5, scale: 1.0, speed: 1.0, phase: 3.2 },
      { angle: 5.25, r: 5.3, baseH: 0.42, rise: 2.1, scale: 0.86, speed: 0.8, phase: 4.5 },
    ],
    []
  );

  // Orbiting ancient stone fragments
  const shards = useMemo(() => {
    const rng = createSeededRandom(5150);
    const cnt = lowQuality ? 6 : 12;
    return Array.from({ length: cnt }, (_, i) => ({
      key: i,
      angle: (i / cnt) * Math.PI * 2 + (rng() - 0.5) * 0.25,
      r: 3.8 + rng() * 3.4,
      y: 2.8 + rng() * 4.5,
      sx: 0.24 + rng() * 0.32,
      sy: 0.48 + rng() * 0.78,
      sz: 0.22 + rng() * 0.28,
      rx: rng() * Math.PI,
      rz: rng() * Math.PI,
    }));
  }, [lowQuality]);

  // Miniature Tomato Live delivery city layout (instanced procedural buildings + route arcs)
  const { bldgGeo, bldgMat, bldgMatrices, routeCurves, routeLineGeo, riderGeo, riderMat, riderCount } = useMemo(() => {
    const rng = createSeededRandom(9101);
    const g = new THREE.BoxGeometry(0.46, 1, 0.46);
    g.translate(0, 0.5, 0);
    const mat = new THREE.MeshStandardMaterial({
      color: '#1b1d22',
      roughness: 0.65,
      metalness: 0.32,
    });
    const dummy = new THREE.Object3D();
    const matrices: THREE.Matrix4[] = [];
    const hubs: THREE.Vector3[] = [new THREE.Vector3(0, 0.08, 0)];

    for (let i = 0; i < 20; i++) {
      const a = (i / 20) * Math.PI * 2 + (rng() - 0.5) * 0.18;
      const r = 1.15 + rng() * 2.2;
      const x = Math.cos(a) * r;
      const z = Math.sin(a) * r;
      const h = 0.28 + rng() * 0.95;
      dummy.position.set(x, 0, z);
      dummy.rotation.set(0, rng() * Math.PI * 0.5, 0);
      dummy.scale.set(0.65 + rng() * 0.8, h, 0.65 + rng() * 0.8);
      dummy.updateMatrix();
      matrices.push(dummy.matrix.clone());
      if (i % 3 === 0) hubs.push(new THREE.Vector3(x, h + 0.05, z));
    }

    // Delivery dispatch route arcs connecting central hub to order locations
    const curves: THREE.QuadraticBezierCurve3[] = [];
    const linePts: number[] = [];
    for (let i = 1; i < hubs.length; i++) {
      const start = hubs[0];
      const end = hubs[i];
      const mid = start.clone().lerp(end, 0.5);
      mid.y = Math.max(start.y, end.y) + 0.95 + (i % 2) * 0.35;
      const curve = new THREE.QuadraticBezierCurve3(start, mid, end);
      curves.push(curve);
      const pts = curve.getPoints(20);
      for (let k = 0; k < pts.length - 1; k++) {
        linePts.push(pts[k].x, pts[k].y, pts[k].z, pts[k + 1].x, pts[k + 1].y, pts[k + 1].z);
      }
    }

    const lGeo = new THREE.BufferGeometry();
    lGeo.setAttribute('position', new THREE.Float32BufferAttribute(linePts, 3));

    return {
      bldgGeo: g,
      bldgMat: mat,
      bldgMatrices: matrices,
      routeCurves: curves,
      routeLineGeo: lGeo,
      riderGeo: new THREE.SphereGeometry(0.11, 8, 8),
      riderMat: new THREE.MeshBasicMaterial({ color: new THREE.Color(2.8, 0.42, 0.42), toneMapped: false }),
      riderCount: curves.length,
    };
  }, []);

  // Upward ash/ember particles
  const particleData = useMemo(() => {
    const rng = createSeededRandom(8844);
    const count = lowQuality ? 26 : 58;
    const positions = new Float32Array(count * 3);
    const angles = new Float32Array(count);
    const radii = new Float32Array(count);
    const speeds = new Float32Array(count);
    const phases = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      angles[i] = rng() * Math.PI * 2;
      radii[i] = 1.4 + rng() * 4.4;
      speeds[i] = 0.5 + rng() * 0.95;
      phases[i] = rng() * 10;
      positions[i * 3] = Math.cos(angles[i]) * radii[i];
      positions[i * 3 + 1] = rng() * 7;
      positions[i * 3 + 2] = Math.sin(angles[i]) * radii[i];
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    return { geo, count, angles, radii, speeds, phases };
  }, [lowQuality]);

  // Pre-allocated temp objects for zero-GC useFrame loop
  const _dummy = useMemo(() => new THREE.Object3D(), []);
  const _riderPos = useMemo(() => new THREE.Vector3(), []);

  useEffect(() => {
    if (buildingsRef.current) {
      bldgMatrices.forEach((m, i) => buildingsRef.current!.setMatrixAt(i, m));
      buildingsRef.current.instanceMatrix.needsUpdate = true;
      buildingsRef.current.computeBoundingSphere();
    }
  }, [bldgMatrices]);

  useEffect(() => {
    return () => {
      tombstoneGeo.dispose();
      tombstoneMat.dispose();
      bldgGeo.dispose();
      bldgMat.dispose();
      routeLineGeo.dispose();
      riderGeo.dispose();
      riderMat.dispose();
      particleData.geo.dispose();
    };
  }, [tombstoneGeo, tombstoneMat, bldgGeo, bldgMat, routeLineGeo, riderGeo, riderMat, particleData.geo]);

  useFrame(() => {
    const p = scrollStateRef.current.smoothProgress;
    const ev = evaluateMonument(p, MONUMENT_RANGES['tomato-live']);
    if (groupRef.current) groupRef.current.visible = ev.visible;
    if (!ev.visible) return;

    const t = p * 90;

    if (crackMatRef.current) {
      crackMatRef.current.opacity = 0.08 + ev.awakenLevel * (0.78 + Math.sin(t * 2.4) * 0.12);
    }
    if (sigilMatRef.current) {
      sigilMatRef.current.opacity = 0.06 + ev.awakenLevel * (0.55 + Math.sin(t * 2.0) * 0.1);
    }
    if (glowLightRef.current) {
      glowLightRef.current.intensity = 3 + ev.awakenLevel * 24 + ev.manifestLevel * 12;
    }

    // Separate tomb lid upward smoothly as monument opens
    if (lidRef.current) {
      lidRef.current.position.y = 1.56 + ev.openLevel * 4.1;
      lidRef.current.rotation.z = ev.openLevel * 0.14;
    }

    // Levitating satellite tombstones
    floaters.forEach((f, i) => {
      const node = floatersRef.current[i];
      if (!node) return;
      const lift = ev.openLevel * (f.rise + Math.sin(t * f.speed + f.phase) * 0.35);
      node.position.set(Math.cos(f.angle) * f.r, f.baseH + lift, Math.sin(f.angle) * f.r);
      node.rotation.x = ev.openLevel * Math.sin(t * 0.6 + f.phase) * 0.12;
      node.rotation.z = ev.openLevel * Math.cos(t * 0.5 + f.phase) * 0.14;
    });

    if (orbitRef.current) {
      orbitRef.current.rotation.y = t * 0.2;
      orbitRef.current.scale.setScalar(0.7 + ev.openLevel * 0.35);
    }

    // Emerge miniature Tomato Live delivery network
    if (networkRef.current) {
      networkRef.current.visible = ev.manifestLevel > 0.02;
      if (networkRef.current.visible) {
        networkRef.current.position.y = 1.45 + ev.manifestLevel * 1.2;
        networkRef.current.scale.setScalar(0.1 + ev.manifestLevel * 0.9);
        networkRef.current.rotation.y = t * 0.18;

        if (ridersRef.current) {
          for (let i = 0; i < riderCount; i++) {
            const u = (t * (0.28 + (i % 3) * 0.09) + i * 0.23) % 1;
            routeCurves[i].getPoint(u, _riderPos);
            _dummy.position.copy(_riderPos);
            _dummy.scale.setScalar(0.85 + Math.sin(t * 6 + i) * 0.15);
            _dummy.updateMatrix();
            ridersRef.current.setMatrixAt(i, _dummy.matrix);
          }
          ridersRef.current.instanceMatrix.needsUpdate = true;
        }
      }
    }

    if (particlesRef.current) particlesRef.current.visible = ev.awakenLevel > 0.05;
    if (particlesRef.current && ev.awakenLevel > 0.05) {
      const attr = particlesRef.current.geometry.getAttribute('position') as THREE.BufferAttribute;
      for (let i = 0; i < particleData.count; i++) {
        const a = particleData.angles[i] + t * 0.16;
        const r = particleData.radii[i];
        const y = ((t * particleData.speeds[i] + particleData.phases[i]) % 8.2) + 0.35;
        attr.setXYZ(i, Math.cos(a) * r, y, Math.sin(a) * r);
      }
      attr.needsUpdate = true;
      (particlesRef.current.material as THREE.PointsMaterial).opacity = ev.awakenLevel * 0.6;
    }
  });

  return (
    <group
      ref={groupRef}
      position={[WORLD.discoveryPos.x, WORLD.discoveryPos.y, WORLD.discoveryPos.z]}
      name="tomato_live_crimson_monument"
    >
      {/* Stepped ashlar foundation */}
      <mesh position={[0, 0.18, 0]} receiveShadow={enableShadows} castShadow={enableShadows}>
        <cylinderGeometry args={[7.2, 7.8, 0.42, 32]} />
        <meshStandardMaterial map={stoneTex.map} roughnessMap={stoneTex.roughnessMap} roughness={0.86} />
      </mesh>
      <mesh position={[0, 0.48, 0]} receiveShadow={enableShadows}>
        <cylinderGeometry args={[4.6, 5.1, 0.32, 24]} />
        <meshStandardMaterial color="#212328" roughness={0.84} />
      </mesh>

      {/* Ancient stone sarcophagus base & glowing crimson cracks */}
      <mesh position={[0, 0.98, 0]} castShadow={enableShadows} receiveShadow={enableShadows}>
        <boxGeometry args={[3.4, 0.88, 2.2]} />
        <meshStandardMaterial map={stoneTex.map} roughnessMap={stoneTex.roughnessMap} roughness={0.88} color="#2c2e34" />
      </mesh>
      <mesh position={[0, 1.38, 1.12]}>
        <boxGeometry args={[2.9, 0.08, 0.04]} />
        <meshBasicMaterial ref={crackMatRef} color={[2.5, 0.28, 0.34]} transparent opacity={0.1} toneMapped={false} />
      </mesh>
      <mesh position={[0, 1.38, -1.12]}>
        <boxGeometry args={[2.9, 0.08, 0.04]} />
        <meshBasicMaterial color={[2.0, 0.24, 0.3]} transparent opacity={0.45} toneMapped={false} />
      </mesh>

      {/* Hairline crimson ritual circle */}
      <mesh position={[0, 0.66, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[3.45, 3.6, 48]} />
        <meshBasicMaterial ref={sigilMatRef} color={[2.4, 0.34, 0.38]} transparent opacity={0.12} toneMapped={false} />
      </mesh>

      {/* Levitating stone tomb lid crowned with hero weathered tombstone */}
      <group ref={lidRef} position={[0, 1.56, 0]}>
        <mesh castShadow={enableShadows}>
          <boxGeometry args={[3.65, 0.3, 2.45]} />
          <meshStandardMaterial map={stoneTex.map} roughnessMap={stoneTex.roughnessMap} roughness={0.84} color="#303238" emissive="#552029" />
        </mesh>
        <group position={[0, 0.14, -0.55]} rotation={[0, -0.45, 0]} scale={[2.3, 2.45, 2.3]}>
          <mesh geometry={tombstoneGeo} material={tombstoneMat} />
        </group>
      </group>

      {/* Emerging miniature 3D Tomato Live delivery & dispatch network */}
      <group ref={networkRef} position={[0, 2.4, 0]} visible={false}>
        <mesh position={[0, -0.04, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[3.6, 36]} />
          <meshBasicMaterial color="#181214" transparent opacity={0.62} />
        </mesh>
        <instancedMesh ref={buildingsRef} args={[bldgGeo, bldgMat, bldgMatrices.length]} />
        {/* Route arcs showing active dispatch corridors */}
        <lineSegments geometry={routeLineGeo}>
          <lineBasicMaterial color="#e0894a" transparent opacity={0.78} />
        </lineSegments>
        {/* Central hub beacon */}
        <mesh position={[0, 0.25, 0]}>
          <cylinderGeometry args={[0.16, 0.22, 0.5, 10]} />
          <meshBasicMaterial color={[2.6, 1.4, 0.52]} toneMapped={false} />
        </mesh>
        {/* Animated delivery rider beacons */}
        <instancedMesh ref={ridersRef} args={[riderGeo, riderMat, riderCount]} />
      </group>

      <pointLight
        ref={glowLightRef}
        position={[0, 2.6, 2.0]}
        color={PALETTE.crimsonEnergy}
        intensity={12}
        distance={24}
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
          <mesh geometry={tombstoneGeo} material={tombstoneMat} />
        </group>
      ))}

      {/* Orbiting stone shards */}
      <group ref={orbitRef}>
        {shards.map((s) => (
          <mesh
            key={s.key}
            position={[Math.cos(s.angle) * s.r, s.y, Math.sin(s.angle) * s.r]}
            rotation={[s.rx, s.angle, s.rz]}
            scale={[s.sx, s.sy, s.sz]}
          >
            <dodecahedronGeometry args={[1, 0]} />
            <meshStandardMaterial color="#303238" roughness={0.88} metalness={0.08} />
          </mesh>
        ))}
      </group>

      <points ref={particlesRef} geometry={particleData.geo} frustumCulled={false}>
        <pointsMaterial
          map={glowTex}
          color="#d96444"
          size={0.26}
          sizeAttenuation
          transparent
          opacity={0.35}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </points>
    </group>
  );
}
