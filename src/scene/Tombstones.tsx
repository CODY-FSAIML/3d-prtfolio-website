import { useEffect, useMemo, useRef } from 'react';
import { useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import { getModelPath, WORLD } from '../config/sceneConfig';
import { getRoadProximity, getTerrainHeight, isInRavine } from '../utils/terrainMath';
import { createSeededRandom } from '../utils/seededRandom';

interface TombstonesProps {
  count: number;
  enableShadows: boolean;
  lowQuality: boolean;
}

function mergeTombstoneGeometries(root: THREE.Object3D): {
  geometry: THREE.BufferGeometry;
  baseMap: THREE.Texture | null;
} {
  root.updateMatrixWorld(true);
  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  let baseMap: THREE.Texture | null = null;
  const v = new THREE.Vector3();
  const n = new THREE.Vector3();
  const normMat = new THREE.Matrix3();

  root.traverse((obj) => {
    if (!(obj instanceof THREE.Mesh)) return;
    const geom = obj.geometry as THREE.BufferGeometry;
    const posAttr = geom.getAttribute('position');
    if (!posAttr) return;
    const normAttr = geom.getAttribute('normal');
    const uvAttr = geom.getAttribute('uv');
    const idxAttr = geom.getIndex();

    if (!baseMap) {
      const m = Array.isArray(obj.material) ? obj.material[0] : obj.material;
      if (m && 'map' in m && m.map instanceof THREE.Texture) {
        baseMap = m.map;
      }
    }

    normMat.getNormalMatrix(obj.matrixWorld);
    const triCount = idxAttr ? Math.floor(idxAttr.count / 3) : Math.floor(posAttr.count / 3);

    for (let i = 0; i < triCount * 3; i++) {
      const vi = idxAttr ? idxAttr.getX(i) : i;
      v.fromBufferAttribute(posAttr, vi).applyMatrix4(obj.matrixWorld);
      positions.push(v.x, v.y, v.z);
      if (normAttr) {
        n.fromBufferAttribute(normAttr, vi).applyMatrix3(normMat).normalize();
        normals.push(n.x, n.y, n.z);
      } else {
        normals.push(0, 1, 0);
      }
      if (uvAttr) uvs.push(uvAttr.getX(vi), uvAttr.getY(vi));
      else uvs.push(0, 0);
    }
  });

  const merged = new THREE.BufferGeometry();
  merged.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  merged.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  merged.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  merged.computeBoundingBox();
  const bb = merged.boundingBox!;
  const center = new THREE.Vector3();
  bb.getCenter(center);
  merged.translate(-center.x, -bb.min.y, -center.z);
  merged.computeVertexNormals();
  merged.computeBoundingSphere();

  return { geometry: merged, baseMap };
}

/**
 * Instanced weathered gothic tombstones and leaning stone crosses placed naturally
 * across Chapters I–III and V (skipping the deep bridge ravine and ritual clearings).
 */
export function Tombstones({ count, enableShadows, lowQuality }: TombstonesProps) {
  const { scene } = useGLTF(getModelPath('tombstone', lowQuality));
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const crossRef = useRef<THREE.InstancedMesh>(null);

  const { geometry, material } = useMemo(() => {
    const merged = mergeTombstoneGeometries(scene);
    const mat = new THREE.MeshStandardMaterial({
      map: merged.baseMap || undefined,
      color: new THREE.Color('#7c7e82'),
      roughness: 0.89,
      metalness: 0.04,
    });
    return { geometry: merged.geometry, material: mat };
  }, [scene]);

  const { crossGeo, crossMat } = useMemo(() => {
    const g = new THREE.BoxGeometry(0.18, 1.55, 0.14);
    g.translate(0, 0.775, 0);
    const bar = new THREE.BoxGeometry(0.88, 0.16, 0.14);
    bar.translate(0, 1.12, 0);
    const p1 = g.getAttribute('position');
    const p2 = bar.getAttribute('position');
    const n1 = g.getAttribute('normal');
    const n2 = bar.getAttribute('normal');
    const i1 = g.getIndex()!;
    const i2 = bar.getIndex()!;

    const pos = new Float32Array((p1.count + p2.count) * 3);
    pos.set(p1.array as Float32Array, 0);
    pos.set(p2.array as Float32Array, p1.count * 3);
    const norm = new Float32Array((n1.count + n2.count) * 3);
    norm.set(n1.array as Float32Array, 0);
    norm.set(n2.array as Float32Array, n1.count * 3);
    const idx = new Uint16Array(i1.count + i2.count);
    idx.set(i1.array as Uint16Array, 0);
    for (let k = 0; k < i2.count; k++) idx[i1.count + k] = i2.getX(k) + p1.count;

    const merged = new THREE.BufferGeometry();
    merged.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    merged.setAttribute('normal', new THREE.BufferAttribute(norm, 3));
    merged.setIndex(new THREE.BufferAttribute(idx, 1));
    merged.computeBoundingSphere();
    g.dispose();
    bar.dispose();

    return {
      crossGeo: merged,
      crossMat: new THREE.MeshStandardMaterial({ color: '#4c4f54', roughness: 0.92, metalness: 0.04 }),
    };
  }, []);

  const { stoneMatrices, crossMatrices } = useMemo(() => {
    const rng = createSeededRandom(7331);
    const stones: THREE.Matrix4[] = [];
    const crosses: THREE.Matrix4[] = [];
    const dummy = new THREE.Object3D();

    let attempts = 0;
    while (stones.length < count && attempts < count * 18) {
      attempts++;
      const z = -5 - rng() * 228;
      if (isInRavine(z) > 0.15) continue;

      const side = rng() > 0.5 ? 1 : -1;
      const distFromRoad = 4.2 + rng() * 17.5;
      const roadSample = getRoadProximity(0, z);
      const x = roadSample.closestX + side * distFromRoad + (rng() - 0.5) * 3.0;

      const prox = getRoadProximity(x, z);
      if (prox.distance < 3.9 || prox.distance > 26) continue;
      if (Math.hypot(x - WORLD.discoveryPos.x, z - WORLD.discoveryPos.z) < 10.5) continue;
      if (Math.hypot(x - WORLD.mausoleumPos.x, z - WORLD.mausoleumPos.z) < 14.0) continue;
      if (Math.hypot(x - WORLD.monolithPos.x, z - WORLD.monolithPos.z) < 10.5) continue;
      if (Math.hypot(x - WORLD.architectPos.x, z - WORLD.architectPos.z) < 16.0) continue;

      const scale = 0.85 + rng() * 0.65;
      const y = getTerrainHeight(x, z) - 0.08;
      const faceRoadYaw = Math.atan2(prox.closestX - x, prox.closestZ - z);
      dummy.position.set(x, y, z);
      dummy.rotation.set((rng() - 0.5) * 0.15, faceRoadYaw + (rng() - 0.5) * 0.65, (rng() - 0.5) * 0.17);
      dummy.scale.set(scale * (0.9 + rng() * 0.2), scale, scale * (0.9 + rng() * 0.2));
      dummy.updateMatrix();
      stones.push(dummy.matrix.clone());
    }

    const crossCount = Math.floor(count * 0.35);
    attempts = 0;
    while (crosses.length < crossCount && attempts < crossCount * 16) {
      attempts++;
      const z = -7 - rng() * 224;
      if (isInRavine(z) > 0.15) continue;
      const side = rng() > 0.5 ? 1 : -1;
      const roadSample = getRoadProximity(0, z);
      const x = roadSample.closestX + side * (5.2 + rng() * 19);
      const prox = getRoadProximity(x, z);
      if (prox.distance < 4.6) continue;
      if (Math.hypot(x - WORLD.discoveryPos.x, z - WORLD.discoveryPos.z) < 11) continue;
      if (Math.hypot(x - WORLD.mausoleumPos.x, z - WORLD.mausoleumPos.z) < 15) continue;

      const s = 0.85 + rng() * 0.55;
      dummy.position.set(x, getTerrainHeight(x, z) - 0.1, z);
      dummy.rotation.set((rng() - 0.5) * 0.18, Math.atan2(prox.closestX - x, prox.closestZ - z) + (rng() - 0.5) * 0.9, (rng() - 0.5) * 0.22);
      dummy.scale.set(s, s, s);
      dummy.updateMatrix();
      crosses.push(dummy.matrix.clone());
    }

    return { stoneMatrices: stones, crossMatrices: crosses };
  }, [count]);

  useEffect(() => {
    if (meshRef.current) {
      stoneMatrices.forEach((m, i) => meshRef.current!.setMatrixAt(i, m));
      meshRef.current.instanceMatrix.needsUpdate = true;
      meshRef.current.computeBoundingSphere();
    }
    if (crossRef.current) {
      crossMatrices.forEach((m, i) => crossRef.current!.setMatrixAt(i, m));
      crossRef.current.instanceMatrix.needsUpdate = true;
      crossRef.current.computeBoundingSphere();
    }
  }, [stoneMatrices, crossMatrices]);

  useEffect(() => {
    return () => {
      geometry.dispose();
      material.dispose();
      crossGeo.dispose();
      crossMat.dispose();
    };
  }, [geometry, material, crossGeo, crossMat]);

  return (
    <group name="tombstones_group">
      <instancedMesh
        ref={meshRef}
        args={[geometry, material, stoneMatrices.length]}
        castShadow={enableShadows}
        receiveShadow={enableShadows}
      />
      <instancedMesh
        ref={crossRef}
        args={[crossGeo, crossMat, crossMatrices.length]}
        castShadow={enableShadows}
        receiveShadow={enableShadows}
      />
    </group>
  );
}
