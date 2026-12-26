import { useEffect, useMemo, useRef } from 'react';
import { useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import { MODEL_PATHS, WORLD } from '../config/sceneConfig';
import { getRoadProximity, getTerrainHeight } from '../utils/terrainMath';
import { createSeededRandom } from '../utils/seededRandom';

interface TombstonesProps {
  count: number;
  enableShadows: boolean;
}

/**
 * Merges a multi-mesh GLB into one recentered, ground-aligned BufferGeometry
 * so all tombstones draw in a single GPU InstancedMesh call.
 */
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

      if (uvAttr) {
        uvs.push(uvAttr.getX(vi), uvAttr.getY(vi));
      } else {
        uvs.push(0, 0);
      }
    }
  });

  const merged = new THREE.BufferGeometry();
  merged.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  merged.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  merged.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));

  // Original shelby_tombstone.glb was offset around (-0.07, -0.89, -2.68) — recenter bottom at y=0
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
 * Instanced gothic tombstones lining the winding cemetery road with natural
 * spacing, subtle age-tilt, and PBR material upgraded from KHR_materials_unlit
 * so moonlight, lanterns, and the café racer headlight carve relief across stone.
 */
export function Tombstones({ count, enableShadows }: TombstonesProps) {
  const { scene } = useGLTF(MODEL_PATHS.tombstone);
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const crossRef = useRef<THREE.InstancedMesh>(null);

  const { geometry, material } = useMemo(() => {
    const merged = mergeTombstoneGeometries(scene);
    const mat = new THREE.MeshStandardMaterial({
      map: merged.baseMap || undefined,
      color: new THREE.Color('#7f8996'),
      roughness: 0.88,
      metalness: 0.05,
    });
    return { geometry: merged.geometry, material: mat };
  }, [scene]);

  // Procedural weathered stone cross geometry for subtle cemetery silhouette variety
  const { crossGeo, crossMat } = useMemo(() => {
    const g = new THREE.BoxGeometry(0.18, 1.55, 0.14);
    g.translate(0, 0.775, 0);
    const bar = new THREE.BoxGeometry(0.88, 0.16, 0.14);
    bar.translate(0, 1.12, 0);

    // Merge vertical & horizontal bars cleanly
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

    const mat = new THREE.MeshStandardMaterial({
      color: '#4f5761',
      roughness: 0.92,
      metalness: 0.04,
    });
    return { crossGeo: merged, crossMat: mat };
  }, []);

  const { stoneMatrices, crossMatrices } = useMemo(() => {
    const rng = createSeededRandom(7331);
    const stones: THREE.Matrix4[] = [];
    const crosses: THREE.Matrix4[] = [];
    const dummy = new THREE.Object3D();

    let attempts = 0;
    while (stones.length < count && attempts < count * 16) {
      attempts++;
      // Place strictly inside cemetery grounds beyond the iron gate (z < -4)
      const z = -4.5 - rng() * 116;
      const side = rng() > 0.5 ? 1 : -1;
      const distFromRoad = 4.2 + rng() * 16.5;

      // Sample road centerline loosely using proximity
      const roadSample = getRoadProximity(0, z);
      const x = roadSample.closestX + side * distFromRoad + (rng() - 0.5) * 3.0;

      const prox = getRoadProximity(x, z);
      if (prox.distance < 3.9 || prox.distance > 25) continue;

      // Avoid mausoleum terrace footprint
      if (Math.hypot(x - WORLD.mausoleumPos.x, z - WORLD.mausoleumPos.z) < 13.5) continue;

      // Avoid gate perimeter fence
      if (Math.abs(z - WORLD.gateZ) < 3.2) continue;

      const scale = 0.85 + rng() * 0.65;
      const y = getTerrainHeight(x, z) - 0.08;

      // Orient broadly toward the winding road with natural weathering irregularity
      const faceRoadYaw = Math.atan2(prox.closestX - x, prox.closestZ - z);
      dummy.position.set(x, y, z);
      dummy.rotation.set(
        (rng() - 0.5) * 0.14,
        faceRoadYaw + (rng() - 0.5) * 0.65,
        (rng() - 0.5) * 0.16
      );
      dummy.scale.set(scale * (0.9 + rng() * 0.2), scale, scale * (0.9 + rng() * 0.2));
      dummy.updateMatrix();
      stones.push(dummy.matrix.clone());
    }

    // Add sparse leaning gothic stone crosses interspersed among graves
    const crossCount = Math.floor(count * 0.35);
    attempts = 0;
    while (crosses.length < crossCount && attempts < crossCount * 16) {
      attempts++;
      const z = -7 - rng() * 112;
      const side = rng() > 0.5 ? 1 : -1;
      const roadSample = getRoadProximity(0, z);
      const x = roadSample.closestX + side * (5.2 + rng() * 18);
      const prox = getRoadProximity(x, z);
      if (prox.distance < 4.6) continue;
      if (Math.hypot(x - WORLD.mausoleumPos.x, z - WORLD.mausoleumPos.z) < 14) continue;

      const s = 0.85 + rng() * 0.55;
      dummy.position.set(x, getTerrainHeight(x, z) - 0.1, z);
      dummy.rotation.set(
        (rng() - 0.5) * 0.18,
        Math.atan2(prox.closestX - x, prox.closestZ - z) + (rng() - 0.5) * 0.9,
        (rng() - 0.5) * 0.22
      );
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
