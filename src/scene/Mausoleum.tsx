import { useEffect, useMemo, useRef } from 'react';
import { useGLTF } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { getModelPath, PALETTE, WORLD } from '../config/sceneConfig';
import { createGlowDiscTexture, createGothicStoneTextures, createSoftSmokeTexture } from '../utils/proceduralTextures';
import { createSeededRandom } from '../utils/seededRandom';
import type { ScrollStateRef } from '../hooks/useScrollTimeline';
import { evaluateMonument, MONUMENT_RANGES } from './monuments/monumentState';
import { WallLantern } from './Lanterns';

interface MausoleumProps {
  scrollStateRef: React.MutableRefObject<ScrollStateRef>;
  enableShadows: boolean;
  lowQuality: boolean;
}

/**
 * Chapter 05 — The Forbidden Mausoleum (Ghost Protocol — SIH 2026).
 * Preserves the monumental mausoleum GLB + braziers + lanterns, adding:
 * - Animated opening crypt double-doors & escaping silver-black smoke veil.
 * - Levitating architectural shards.
 * - Emerging monochrome/silver/crimson cybersecurity intelligence network graph:
 *   instanced host nodes, communication edges, animated data packets & anomalous
 *   node highlights.
 */
export function Mausoleum({ scrollStateRef, enableShadows, lowQuality }: MausoleumProps) {
  const { scene } = useGLTF(getModelPath('mausoleum', lowQuality));
  const groupRef = useRef<THREE.Group>(null);
  const doorLeftRef = useRef<THREE.Group>(null);
  const doorRightRef = useRef<THREE.Group>(null);
  const networkRef = useRef<THREE.Group>(null);
  const nodesRef = useRef<THREE.InstancedMesh>(null);
  const packetsRef = useRef<THREE.InstancedMesh>(null);
  const shardsRef = useRef<THREE.Group>(null);
  const cryptSmokeRef = useRef<THREE.Sprite>(null);
  const cryptLightRef = useRef<THREE.PointLight>(null);
  const brazierLeftRef = useRef<THREE.PointLight>(null);
  const brazierRightRef = useRef<THREE.PointLight>(null);
  const flameLeftRef = useRef<THREE.Sprite>(null);
  const flameRightRef = useRef<THREE.Sprite>(null);

  const stoneTex = useMemo(() => createGothicStoneTextures(4, 2), []);
  const flameTex = useMemo(
    () => createGlowDiscTexture('rgba(255, 198, 128, 0.92)', 'rgba(185, 58, 28, 0)'),
    []
  );
  const smokeTex = useMemo(() => createSoftSmokeTexture(), []);

  const prepared = useMemo(() => {
    const clone = scene.clone(true);
    clone.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(clone);
    const center = new THREE.Vector3();
    box.getCenter(center);
    clone.position.set(-center.x, -box.min.y, -center.z);

    clone.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.castShadow = enableShadows;
        obj.receiveShadow = enableShadows;
        const srcMat = Array.isArray(obj.material) ? obj.material[0] : obj.material;
        if (srcMat instanceof THREE.MeshStandardMaterial) {
          const m = srcMat.clone();
          m.roughness = 0.87;
          m.metalness = 0.08;
          m.color.set('#969492');
          obj.material = m;
        }
      }
    });
    return clone;
  }, [scene, enableShadows]);

  // Ghost Protocol host-communication graph (instanced nodes + edges + animated packets)
  const graph = useMemo(() => {
    const rng = createSeededRandom(2026);
    const nodeCount = lowQuality ? 14 : 24;
    const positions: THREE.Vector3[] = [];
    for (let i = 0; i < nodeCount; i++) {
      const a = (i / nodeCount) * Math.PI * 2;
      const r = 1.6 + rng() * 3.1;
      const y = (rng() - 0.5) * 3.4;
      positions.push(new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r));
    }
    const edges: Array<[number, number]> = [];
    const linePts: number[] = [];
    for (let i = 0; i < nodeCount; i++) {
      const j = (i + 1) % nodeCount;
      const k = (i + 5) % nodeCount;
      edges.push([i, j]);
      linePts.push(
        positions[i].x, positions[i].y, positions[i].z,
        positions[j].x, positions[j].y, positions[j].z
      );
      if (i % 2 === 0) {
        edges.push([i, k]);
        linePts.push(
          positions[i].x, positions[i].y, positions[i].z,
          positions[k].x, positions[k].y, positions[k].z
        );
      }
    }

    const lineGeo = new THREE.BufferGeometry();
    lineGeo.setAttribute('position', new THREE.Float32BufferAttribute(linePts, 3));

    const nodeGeo = new THREE.OctahedronGeometry(0.16, 0);
    const nodeMat = new THREE.MeshBasicMaterial({ color: '#d0d5dd', toneMapped: false });

    const packetGeo = new THREE.SphereGeometry(0.085, 6, 6);
    const packetMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 0.36, 0.42), toneMapped: false });

    // Anomalous nodes highlighted subtly in crimson
    const anomalyIdx = new Set([2, 9, 17]);

    return { positions, edges, lineGeo, nodeGeo, nodeMat, packetGeo, packetMat, anomalyIdx };
  }, [lowQuality]);

  const shards = useMemo(() => {
    const rng = createSeededRandom(7070);
    return Array.from({ length: lowQuality ? 4 : 8 }, (_, i) => ({
      x: (rng() - 0.5) * 14,
      y: 3.5 + rng() * 9,
      z: 6 + rng() * 4,
      s: 0.25 + rng() * 0.4,
      phase: rng() * Math.PI * 2,
    }));
  }, [lowQuality]);

  const _dummy = useMemo(() => new THREE.Object3D(), []);
  const _pColor = useMemo(() => new THREE.Color(), []);
  const _pktPos = useMemo(() => new THREE.Vector3(), []);

  useEffect(() => {
    if (nodesRef.current) {
      graph.positions.forEach((pt, i) => {
        _dummy.position.copy(pt);
        _dummy.scale.setScalar(graph.anomalyIdx.has(i) ? 1.55 : 0.9);
        _dummy.updateMatrix();
        nodesRef.current!.setMatrixAt(i, _dummy.matrix);
        _pColor.set(graph.anomalyIdx.has(i) ? '#d6323e' : '#c6cdd6');
        nodesRef.current!.setColorAt(i, _pColor);
      });
      nodesRef.current.instanceMatrix.needsUpdate = true;
      if (nodesRef.current.instanceColor) nodesRef.current.instanceColor.needsUpdate = true;
      nodesRef.current.computeBoundingSphere();
    }
    return () => {
      graph.lineGeo.dispose();
      graph.nodeGeo.dispose();
      graph.nodeMat.dispose();
      graph.packetGeo.dispose();
      graph.packetMat.dispose();
    };
  }, [graph, _dummy, _pColor]);

  useFrame(() => {
    const p = scrollStateRef.current.smoothProgress;
    const ev = evaluateMonument(p, MONUMENT_RANGES['ghost-protocol']);
    if (groupRef.current) groupRef.current.visible = ev.visible;
    if (!ev.visible) return;

    const t = p * 90;
    const f1 = 0.9 + Math.sin(t * 6.4) * 0.08;
    const f2 = 0.9 + Math.sin(t * 5.8 + 1.9) * 0.08;

    // Swing ancient dark iron crypt doors open smoothly
    if (doorLeftRef.current) doorLeftRef.current.rotation.y = -ev.openLevel * 1.42;
    if (doorRightRef.current) doorRightRef.current.rotation.y = ev.openLevel * 1.42;

    if (cryptLightRef.current) {
      cryptLightRef.current.intensity = (6 + ev.awakenLevel * 44) * (0.94 + Math.sin(t * 2.1) * 0.06);
    }
    if (cryptSmokeRef.current) {
      cryptSmokeRef.current.material.opacity = ev.openLevel * (.36 - .26 * ev.manifestLevel);
      cryptSmokeRef.current.scale.set(5 + ev.openLevel * 3.5, 4.5 + ev.openLevel * 2.2, 1);
    }

    // Orbiting digital intelligence graph emerging outside the opened doorway
    if (nodesRef.current) nodesRef.current.count = Math.ceil(graph.positions.length * ev.manifestLevel);
    if (networkRef.current) {
      networkRef.current.visible = ev.manifestLevel > 0.02;
      if (networkRef.current.visible) {
        networkRef.current.rotation.y = t * 0.22;
        networkRef.current.scale.setScalar(0.08 + ev.manifestLevel * 0.94);
        networkRef.current.position.z = 5.4 + ev.manifestLevel * 5.6;

        if (packetsRef.current) {
          const pktCount = Math.min(graph.edges.length, 16);
          for (let i = 0; i < pktCount; i++) {
            const [a, b] = graph.edges[i];
            const u = (t * (0.35 + (i % 3) * 0.14) + i * 0.19) % 1;
            _pktPos.lerpVectors(graph.positions[a], graph.positions[b], u);
            _dummy.position.copy(_pktPos);
            _dummy.scale.setScalar(1.0);
            _dummy.updateMatrix();
            packetsRef.current.setMatrixAt(i, _dummy.matrix);
          }
          packetsRef.current.instanceMatrix.needsUpdate = true;
        }
      }
    }

    if (shardsRef.current) {
      shardsRef.current.children.forEach((child, i) => {
        const s = shards[i];
        child.position.y = s.y + ev.openLevel * (0.9 + Math.sin(t * 1.1 + s.phase) * 0.55);
        child.rotation.y = t * 0.4 + s.phase;
      });
    }

    if (brazierLeftRef.current) brazierLeftRef.current.intensity = 22 * ev.awakenLevel * f1;
    if (brazierRightRef.current) brazierRightRef.current.intensity = 22 * ev.awakenLevel * f2;
    if (flameLeftRef.current) {
      flameLeftRef.current.scale.set(2.2 * f1 * Math.max(0.2, ev.awakenLevel), 2.8 * f1 * Math.max(0.2, ev.awakenLevel), 1);
      flameLeftRef.current.material.opacity = 0.78 * ev.awakenLevel;
    }
    if (flameRightRef.current) {
      flameRightRef.current.scale.set(2.2 * f2 * Math.max(0.2, ev.awakenLevel), 2.8 * f2 * Math.max(0.2, ev.awakenLevel), 1);
      flameRightRef.current.material.opacity = 0.78 * ev.awakenLevel;
    }
  });

  const Brazier = ({
    x,
    lightRef,
    flameRef,
  }: {
    x: number;
    lightRef: React.RefObject<THREE.PointLight | null>;
    flameRef: React.RefObject<THREE.Sprite | null>;
  }) => (
    <group position={[x, 0.35, 9.2]}>
      <mesh position={[0, 0.85, 0]} castShadow={enableShadows} receiveShadow={enableShadows}>
        <boxGeometry args={[1.05, 1.7, 1.05]} />
        <meshStandardMaterial map={stoneTex.map} roughnessMap={stoneTex.roughnessMap} roughness={0.86} />
      </mesh>
      <mesh position={[0, 1.92, 0]}>
        <cylinderGeometry args={[0.68, 0.32, 0.48, 8]} />
        <meshStandardMaterial color="#1d1f23" metalness={0.85} roughness={0.44} />
      </mesh>
      <mesh position={[0, 2.16, 0]}>
        <sphereGeometry args={[0.32, 10, 8]} />
        <meshBasicMaterial color={[2.5, 1.1, 0.32]} toneMapped={false} />
      </mesh>
      <sprite ref={flameRef} position={[0, 2.85, 0]} scale={[2.3, 2.9, 1]}>
        <spriteMaterial map={flameTex} color="#e88a3e" transparent opacity={0} depthWrite={false} blending={THREE.AdditiveBlending} />
      </sprite>
      <pointLight ref={lightRef} position={[0, 3.0, 0]} color={PALETTE.lanternFlame} intensity={0} distance={22} decay={1.8} />
    </group>
  );

  return (
    <group
      ref={groupRef}
      position={[WORLD.mausoleumPos.x, WORLD.mausoleumPos.y - 0.1, WORLD.mausoleumPos.z]}
      rotation={[0, 0.46, 0]}
      name="ghost_protocol_mausoleum"
    >
      <mesh position={[0, 0.25, 1.5]} receiveShadow={enableShadows} castShadow={enableShadows}>
        <boxGeometry args={[21.5, 0.55, 19.0]} />
        <meshStandardMaterial map={stoneTex.map} roughnessMap={stoneTex.roughnessMap} bumpMap={stoneTex.bumpMap} bumpScale={0.14} roughness={0.88} />
      </mesh>
      <mesh position={[0, 0.62, 0.6]} receiveShadow={enableShadows} castShadow={enableShadows}>
        <boxGeometry args={[18.2, 0.35, 14.5]} />
        <meshStandardMaterial map={stoneTex.map} roughnessMap={stoneTex.roughnessMap} roughness={0.86} />
      </mesh>

      <group position={[0, 0.78, 0]} scale={WORLD.mausoleumScale}>
        <primitive object={prepared} />
      </group>

      {/* Hinged iron crypt double-doors framing the forbidden entrance */}
      <group position={[-1.9, 0.8, 5.65]} ref={doorLeftRef}>
        <mesh position={[0.95, 2.4, 0]}>
          <boxGeometry args={[1.88, 4.8, 0.24]} />
          <meshStandardMaterial color="#181a1f" emissive="#303544" metalness={0.86} roughness={0.38} />
        </mesh>
      </group>
      <group position={[1.9, 0.8, 5.65]} ref={doorRightRef}>
        <mesh position={[-0.95, 2.4, 0]}>
          <boxGeometry args={[1.88, 4.8, 0.24]} />
          <meshStandardMaterial color="#181a1f" emissive="#303544" metalness={0.86} roughness={0.38} />
        </mesh>
      </group>

      {/* Escaping silver-black crypt smoke */}
      <sprite ref={cryptSmokeRef} position={[0, 3.2, 6.2]} scale={[5.2, 4.5, 1]}>
        <spriteMaterial map={smokeTex} color="#8c929c" transparent opacity={0.1} depthWrite={false} />
      </sprite>

      {/* Emerging Ghost Protocol host-communication network graph */}
      <group ref={networkRef} position={[0, 4.4, 10.2]} visible={false}>
        <instancedMesh ref={nodesRef} args={[graph.nodeGeo, graph.nodeMat, graph.positions.length]} />
        <lineSegments geometry={graph.lineGeo}>
          <lineBasicMaterial color="#9aa3b0" transparent opacity={0.55} />
        </lineSegments>
        <instancedMesh
          ref={packetsRef}
          args={[graph.packetGeo, graph.packetMat, Math.min(graph.edges.length, 16)]}
        />
      </group>

      {/* Subtle levitating architectural fragments */}
      <group ref={shardsRef}>
        {shards.map((s, i) => (
          <mesh key={i} position={[s.x, s.y, s.z]} scale={s.s}>
            <dodecahedronGeometry args={[1, 0]} />
            <meshStandardMaterial color="#34383f" roughness={0.86} metalness={0.14} />
          </mesh>
        ))}
      </group>

      {/* Restrained silver-white doorway illumination & subtle crimson anomalous core */}
      <mesh position={[0, 3.3, 5.48]}>
        <planeGeometry args={[3.7, 4.8]} />
        <meshBasicMaterial color="#d8e0ec" transparent opacity={0.38} depthWrite={false} blending={THREE.AdditiveBlending} />
      </mesh>
      <pointLight
        ref={cryptLightRef}
        position={[0, 4.4, 6.2]}
        color="#d4dce8"
        intensity={12}
        distance={30}
        decay={1.65}
      />

      <Brazier x={-6.0} lightRef={brazierLeftRef} flameRef={flameLeftRef} />
      <Brazier x={6.0} lightRef={brazierRightRef} flameRef={flameRightRef} />
      <WallLantern position={[-6.8, 4.9, 5.2]} rotation={[0, Math.PI, 0]} scale={0.032} lowQuality={lowQuality} flickerOffset={0.7} />
      <WallLantern position={[6.8, 4.9, 5.2]} rotation={[0, Math.PI, 0]} scale={0.032} lowQuality={lowQuality} flickerOffset={2.2} />
    </group>
  );
}
