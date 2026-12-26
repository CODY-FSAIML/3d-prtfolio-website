import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { WORLD } from '../config/sceneConfig';
import { getRoadProximity, getTerrainHeight, isInRavine } from '../utils/terrainMath';
import { createSeededRandom } from '../utils/seededRandom';

interface EnvironmentalDebrisProps {
  rockCount: number;
  leafCount: number;
  enableShadows: boolean;
}

/**
 * Ground-level realism layer via two lightweight GPU InstancedMeshes:
 * 1. Scattered jagged cemetery stones & boulders flanking the road and mounds.
 * 2. Fallen dead ash leaves drifting softly along damp curbs & clearings.
 */
export function EnvironmentalDebris({ rockCount, leafCount, enableShadows }: EnvironmentalDebrisProps) {
  const rocksRef = useRef<THREE.InstancedMesh>(null);
  const leavesRef = useRef<THREE.InstancedMesh>(null);

  const rockGeo = useMemo(() => new THREE.DodecahedronGeometry(0.45, 0), []);
  const rockMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#2c3035',
        roughness: 0.92,
        metalness: 0.05,
      }),
    []
  );

  const leafGeo = useMemo(() => {
    const g = new THREE.PlaneGeometry(0.28, 0.16);
    g.rotateX(-Math.PI / 2);
    return g;
  }, []);
  const leafMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#3a322d',
        roughness: 0.95,
        metalness: 0.02,
        side: THREE.DoubleSide,
      }),
    []
  );

  const { rockMatrices, leafMatrices } = useMemo(() => {
    const rng = createSeededRandom(4409);
    const dummy = new THREE.Object3D();
    const rocks: THREE.Matrix4[] = [];
    const leaves: THREE.Matrix4[] = [];

    let tries = 0;
    while (rocks.length < rockCount && tries < rockCount * 14) {
      tries++;
      const z = 28 - rng() * 290;
      if (isInRavine(z) > 0.25) continue;
      const prox0 = getRoadProximity(0, z);
      const side = rng() > 0.5 ? 1 : -1;
      const x = prox0.closestX + side * (3.2 + rng() * 19);
      const prox = getRoadProximity(x, z);
      if (prox.distance < 3.1) continue;
      if (Math.hypot(x - WORLD.mausoleumPos.x, z - WORLD.mausoleumPos.z) < 11.5) continue;

      const s = 0.55 + rng() * 1.85;
      dummy.position.set(x, getTerrainHeight(x, z) + s * 0.12, z);
      dummy.rotation.set(rng() * 0.8, rng() * Math.PI * 2, rng() * 0.8);
      dummy.scale.set(s * (0.8 + rng() * 0.5), s * (0.55 + rng() * 0.4), s * (0.8 + rng() * 0.5));
      dummy.updateMatrix();
      rocks.push(dummy.matrix.clone());
    }

    tries = 0;
    while (leaves.length < leafCount && tries < leafCount * 10) {
      tries++;
      const z = 28 - rng() * 282;
      const prox0 = getRoadProximity(0, z);
      const x = prox0.closestX + (rng() - 0.5) * 9.5;
      const prox = getRoadProximity(x, z);
      const onRoad = prox.distance < WORLD.roadWidth * 0.5;
      const y = onRoad ? prox.roadY + 0.068 : getTerrainHeight(x, z) + 0.04;
      if (!onRoad && isInRavine(z) > 0.35) continue;

      const s = 0.7 + rng() * 1.1;
      dummy.position.set(x, y, z);
      dummy.rotation.set((rng() - 0.5) * 0.15, rng() * Math.PI * 2, (rng() - 0.5) * 0.15);
      dummy.scale.set(s, s, s);
      dummy.updateMatrix();
      leaves.push(dummy.matrix.clone());
    }

    return { rockMatrices: rocks, leafMatrices: leaves };
  }, [rockCount, leafCount]);

  useEffect(() => {
    if (rocksRef.current) {
      rockMatrices.forEach((m, i) => rocksRef.current!.setMatrixAt(i, m));
      rocksRef.current.instanceMatrix.needsUpdate = true;
      rocksRef.current.computeBoundingSphere();
    }
    if (leavesRef.current) {
      leafMatrices.forEach((m, i) => leavesRef.current!.setMatrixAt(i, m));
      leavesRef.current.instanceMatrix.needsUpdate = true;
      leavesRef.current.computeBoundingSphere();
    }
  }, [rockMatrices, leafMatrices]);

  useEffect(() => {
    return () => {
      rockGeo.dispose();
      rockMat.dispose();
      leafGeo.dispose();
      leafMat.dispose();
    };
  }, [rockGeo, rockMat, leafGeo, leafMat]);

  return (
    <group name="environmental_debris">
      <instancedMesh
        ref={rocksRef}
        args={[rockGeo, rockMat, rockMatrices.length]}
        castShadow={enableShadows}
        receiveShadow={enableShadows}
      />
      <instancedMesh
        ref={leavesRef}
        args={[leafGeo, leafMat, leafMatrices.length]}
        receiveShadow={enableShadows}
      />
    </group>
  );
}
