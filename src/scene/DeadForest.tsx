import { useEffect, useMemo, useRef } from 'react';
import { useGLTF } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { getModelPath, WORLD } from '../config/sceneConfig';
import { getRoadProximity, getTerrainHeight, isInRavine } from '../utils/terrainMath';
import { createSeededRandom } from '../utils/seededRandom';

interface DeadForestProps {
  count: number;
  enableShadows: boolean;
  lowQuality: boolean;
}

/**
 * Dense gothic dead-tree forest spanning Chapters I–V via a single GPU InstancedMesh.
 * Respects road clearance, deep bridge ravine, Discovery Monument clearing, Mausoleum
 * terrace, and Architect cliff overlook sightlines.
 */
export function DeadForest({ count, enableShadows, lowQuality }: DeadForestProps) {
  const { scene } = useGLTF(getModelPath('deadTree', lowQuality));
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const windShaderRef = useRef<{ value: number } | null>(null);

  const { geometry, material } = useMemo(() => {
    let foundGeo: THREE.BufferGeometry | null = null;
    let foundMat: THREE.MeshStandardMaterial | null = null;

    scene.traverse((obj) => {
      if (obj instanceof THREE.Mesh && !foundGeo) {
        const g = obj.geometry.clone();
        obj.updateMatrixWorld(true);
        g.applyMatrix4(obj.matrixWorld);
        g.computeBoundingBox();
        const bb = g.boundingBox!;
        const center = new THREE.Vector3();
        bb.getCenter(center);
        g.translate(-center.x, -bb.min.y, -center.z);
        const h = Math.max(0.01, bb.max.y - bb.min.y);
        g.scale(1 / h, 1 / h, 1 / h);
        foundGeo = g;

        const srcMat = Array.isArray(obj.material) ? obj.material[0] : obj.material;
        if (srcMat instanceof THREE.MeshStandardMaterial) {
          const m = srcMat.clone();
          m.color.set('#373432');
          m.roughness = 0.93;
          m.metalness = 0.02;
          m.side = THREE.DoubleSide;
          foundMat = m;
        }
      }
    });

    const mat =
      foundMat ||
      new THREE.MeshStandardMaterial({
        color: '#2e2d2c',
        roughness: 0.94,
        side: THREE.DoubleSide,
      });

    const uTime = { value: 0 };
    windShaderRef.current = uTime;
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uWindTime = uTime;
      shader.vertexShader = shader.vertexShader
        .replace(
          '#include <common>',
          `#include <common>
           uniform float uWindTime;`
        )
        .replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
           float swayAmt = clamp(transformed.y, 0.0, 1.0);
           swayAmt = swayAmt * swayAmt;
           transformed.x += sin(uWindTime * 0.52 + instanceMatrix[3][0] * 0.17 + instanceMatrix[3][2] * 0.13) * 0.017 * swayAmt;
           transformed.z += cos(uWindTime * 0.39 + instanceMatrix[3][2] * 0.19) * 0.013 * swayAmt;`
        );
    };

    return {
      geometry: foundGeo || new THREE.ConeGeometry(0.3, 1, 6),
      material: mat,
    };
  }, [scene]);

  const matrices = useMemo(() => {
    const rng = createSeededRandom(20261);
    const out: THREE.Matrix4[] = [];
    const dummy = new THREE.Object3D();

    // Hero framing silhouettes around gate, forest tunnel, bridge edges & mausoleum
    const curated: Array<[number, number, number, number]> = [
      [-11.8, 7.5, 13.8, 0.8],
      [11.4, 8.2, 14.5, 2.3],
      [-14.5, -5.0, 16.5, 1.6],
      [14.0, -4.5, 15.6, 4.1],
      [-6.8, -22, 15.2, 0.4],
      [13.4, -26, 16.8, 2.7],
      [-11.8, -42, 17.5, 1.9],
      [5.5, -48, 16.0, 4.4],
      [-10.5, -108, 15.8, 0.9],
      [11.2, -108, 16.4, 3.6],
      [-12.5, -172, 17.5, 1.3],
      [14.0, -173, 16.8, 4.1],
      [-28.5, -206, 20.5, 2.1],
      [18.0, -210, 19.2, 5.2],
    ];

    for (const [x, z, h, rotY] of curated) {
      const y = getTerrainHeight(x, z) - 0.14;
      dummy.position.set(x, y, z);
      dummy.rotation.set((rng() - 0.5) * 0.06, rotY, (rng() - 0.5) * 0.06);
      dummy.scale.set(h * (0.95 + rng() * 0.15), h, h * (0.95 + rng() * 0.15));
      dummy.updateMatrix();
      out.push(dummy.matrix.clone());
    }

    let attempts = 0;
    while (out.length < count && attempts < count * 20) {
      attempts++;
      const z = 34 - rng() * 276; // +34 to -242 (leave Architect cliff behind horizon open)
      if (isInRavine(z) > 0.25) continue;

      const xSpread = z > 0 ? 48 : 68;
      const x = (rng() - 0.5) * 2 * xSpread;

      const prox = getRoadProximity(x, z);
      // Closer dense forest canopy in Ch II (-12 to -64)
      const minClearance = z < -12 && z > -64 ? 5.6 : 6.8;
      if (prox.distance < minClearance) continue;

      if (Math.abs(z - WORLD.gateZ) < 4.5 && Math.abs(x) < 12.5) continue;

      // Clear Discovery Monument dais
      if (Math.hypot(x - WORLD.discoveryPos.x, z - WORLD.discoveryPos.z) < 13.5) continue;

      // Clear Mausoleum courtyard & Local Code AI monolith clearing
      if (Math.hypot(x - WORLD.mausoleumPos.x, z - WORLD.mausoleumPos.z) < 17.5) continue;
      if (Math.hypot(x - WORLD.monolithPos.x, z - WORLD.monolithPos.z) < 12.5) continue;

      // Clear Architect cliff overlook
      if (Math.hypot(x - WORLD.architectPos.x, z - WORLD.architectPos.z) < 20.5) continue;

      const height = 8.8 + rng() * 11.2 + (prox.distance > 18 ? 3.5 : 0);
      const y = getTerrainHeight(x, z) - 0.2;

      dummy.position.set(x, y, z);
      dummy.rotation.set((rng() - 0.5) * 0.1, rng() * Math.PI * 2, (rng() - 0.5) * 0.1);
      const wScale = height * (0.85 + rng() * 0.35);
      dummy.scale.set(wScale, height, wScale);
      dummy.updateMatrix();
      out.push(dummy.matrix.clone());
    }

    return out;
  }, [count]);

  useEffect(() => {
    const mesh = meshRef.current;
    if (!mesh) return;
    matrices.forEach((m, i) => mesh.setMatrixAt(i, m));
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
  }, [matrices]);

  useEffect(() => {
    return () => {
      geometry.dispose();
      material.dispose();
    };
  }, [geometry, material]);

  useFrame(({ clock }) => {
    if (windShaderRef.current) {
      windShaderRef.current.value = clock.getElapsedTime();
    }
  });

  return (
    <instancedMesh
      ref={meshRef}
      args={[geometry, material, matrices.length]}
      name="dead_forest"
      castShadow={enableShadows}
      receiveShadow={enableShadows}
      frustumCulled={false}
    />
  );
}
