import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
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
 * Ground-level realism layer via three lightweight GPU InstancedMeshes:
 * 1. Scattered jagged cemetery stones & boulders flanking the road and monument foundations.
 * 2. Fallen dead ash leaves along damp curbs & clearings.
 * 3. Sparse wind-swayed dead grass tufts breaking up empty terrain planes.
 */
export function EnvironmentalDebris({ rockCount, leafCount, enableShadows }: EnvironmentalDebrisProps) {
  const rocksRef = useRef<THREE.InstancedMesh>(null);
  const leavesRef = useRef<THREE.InstancedMesh>(null);
  const grassRef = useRef<THREE.InstancedMesh>(null);
  const windTimeRef = useRef<{ value: number }>({ value: 0 });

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

  // Tapered dead grass blade crossed pair (4 triangles total per tuft!)
  const { grassGeo, grassMat } = useMemo(() => {
    const pos = new Float32Array([
      // Blade A
      -0.06, 0, 0,   0.06, 0, 0,   0.01, 0.56, 0.02,
      // Blade B (crossed 60 deg)
      -0.03, 0, -0.05,   0.03, 0, 0.05,   -0.02, 0.44, 0.03,
    ]);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.computeVertexNormals();

    const mat = new THREE.MeshStandardMaterial({
      color: '#312f2a',
      roughness: 0.96,
      metalness: 0.0,
      side: THREE.DoubleSide,
    });

    const uTime = windTimeRef.current;
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uGrassTime = uTime;
      shader.vertexShader = shader.vertexShader
        .replace(
          '#include <common>',
          `#include <common>
           uniform float uGrassTime;`
        )
        .replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
           float gTip = clamp(transformed.y * 1.8, 0.0, 1.0);
           float gWave = sin(uGrassTime * 1.45 + instanceMatrix[3][0] * 0.4 + instanceMatrix[3][2] * 0.35);
           transformed.x += gWave * 0.08 * gTip;
           transformed.z += cos(uGrassTime * 1.15 + instanceMatrix[3][2] * 0.28) * 0.05 * gTip;`
        );
    };

    return { grassGeo: g, grassMat: mat };
  }, []);

  const { rockMatrices, leafMatrices, grassMatrices } = useMemo(() => {
    const rng = createSeededRandom(4409);
    const dummy = new THREE.Object3D();
    const rocks: THREE.Matrix4[] = [];
    const leaves: THREE.Matrix4[] = [];
    const grass: THREE.Matrix4[] = [];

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
      dummy.position.set(x, getTerrainHeight(x, z) + s * 0.1, z);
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

    const grassTarget = Math.min(260, Math.round(leafCount * 1.65));
    tries = 0;
    while (grass.length < grassTarget && tries < grassTarget * 10) {
      tries++;
      const z = 30 - rng() * 286;
      if (isInRavine(z) > 0.18) continue;
      const prox0 = getRoadProximity(0, z);
      const side = rng() > 0.5 ? 1 : -1;
      const x = prox0.closestX + side * (3.15 + rng() * 14.5);
      const prox = getRoadProximity(x, z);
      if (prox.distance < 3.05) continue;
      if (Math.hypot(x - WORLD.discoveryPos.x, z - WORLD.discoveryPos.z) < 7.8) continue;
      if (Math.hypot(x - WORLD.mausoleumPos.x, z - WORLD.mausoleumPos.z) < 11.2) continue;
      if (Math.hypot(x - WORLD.architectPos.x, z - WORLD.architectPos.z) < 13.5) continue;

      const s = 0.8 + rng() * 1.25;
      dummy.position.set(x, getTerrainHeight(x, z) - 0.02, z);
      dummy.rotation.set(0, rng() * Math.PI * 2, (rng() - 0.5) * 0.18);
      dummy.scale.set(s * (0.9 + rng() * 0.4), s, s * (0.9 + rng() * 0.4));
      dummy.updateMatrix();
      grass.push(dummy.matrix.clone());
    }

    return { rockMatrices: rocks, leafMatrices: leaves, grassMatrices: grass };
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
    if (grassRef.current) {
      grassMatrices.forEach((m, i) => grassRef.current!.setMatrixAt(i, m));
      grassRef.current.instanceMatrix.needsUpdate = true;
      grassRef.current.computeBoundingSphere();
    }
  }, [rockMatrices, leafMatrices, grassMatrices]);

  useEffect(() => {
    return () => {
      rockGeo.dispose();
      rockMat.dispose();
      leafGeo.dispose();
      leafMat.dispose();
      grassGeo.dispose();
      grassMat.dispose();
    };
  }, [rockGeo, rockMat, leafGeo, leafMat, grassGeo, grassMat]);

  useFrame(({ clock }) => {
    windTimeRef.current.value = clock.getElapsedTime();
  });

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
      <instancedMesh
        ref={grassRef}
        args={[grassGeo, grassMat, grassMatrices.length]}
        receiveShadow={false}
        castShadow={false}
      />
    </group>
  );
}
