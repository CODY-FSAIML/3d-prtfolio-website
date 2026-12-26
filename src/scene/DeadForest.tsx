import { useEffect, useMemo, useRef } from 'react';
import { useGLTF } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { MODEL_PATHS, WORLD } from '../config/sceneConfig';
import { getRoadProximity, getTerrainHeight } from '../utils/terrainMath';
import { createSeededRandom } from '../utils/seededRandom';

interface DeadForestProps {
  count: number;
  enableShadows: boolean;
}

/**
 * Dense gothic dead-tree forest rendered via a single GPU InstancedMesh
 * from the optimized dead_tree.glb (3,252 tris). Preserves clear sightlines
 * along the winding road, iron gate opening, and mausoleum silhouette.
 */
export function DeadForest({ count, enableShadows }: DeadForestProps) {
  const { scene } = useGLTF(MODEL_PATHS.deadTree);
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const windShaderRef = useRef<{ value: number } | null>(null);

  const { geometry, material } = useMemo(() => {
    let foundGeo: THREE.BufferGeometry | null = null;
    let foundMat: THREE.MeshStandardMaterial | null = null;

    scene.traverse((obj) => {
      if (obj instanceof THREE.Mesh && !foundGeo) {
        const g = obj.geometry.clone();
        obj.updateMatrixWorld(true);
        // Apply node transform so tree stands upright at unit scale with base at y=0
        g.applyMatrix4(obj.matrixWorld);
        g.computeBoundingBox();
        const bb = g.boundingBox!;
        const center = new THREE.Vector3();
        bb.getCenter(center);
        g.translate(-center.x, -bb.min.y, -center.z);
        // Normalize tree height to 1 meter so instance scale directly equals height in meters
        const h = Math.max(0.01, bb.max.y - bb.min.y);
        g.scale(1 / h, 1 / h, 1 / h);
        foundGeo = g;

        const srcMat = Array.isArray(obj.material) ? obj.material[0] : obj.material;
        if (srcMat instanceof THREE.MeshStandardMaterial) {
          const m = srcMat.clone();
          m.color.set('#383c42');
          m.roughness = 0.92;
          m.metalness = 0.02;
          m.side = THREE.DoubleSide;
          foundMat = m;
        }
      }
    });

    const mat =
      foundMat ||
      new THREE.MeshStandardMaterial({
        color: '#2f3339',
        roughness: 0.94,
        side: THREE.DoubleSide,
      });

    // Subtle vertex wind sway high in the branches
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
           transformed.x += sin(uWindTime * 0.55 + instanceMatrix[3][0] * 0.17 + instanceMatrix[3][2] * 0.13) * 0.018 * swayAmt;
           transformed.z += cos(uWindTime * 0.42 + instanceMatrix[3][2] * 0.19) * 0.014 * swayAmt;`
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

    // Hero framing trees flanking the gate and mausoleum silhouettes
    const curated: Array<[number, number, number, number]> = [
      [-11.8, 7.5, 13.5, 0.8],
      [11.4, 8.2, 14.2, 2.3],
      [-14.5, -5.0, 16.0, 1.6],
      [14.0, -4.5, 15.2, 4.1],
      [-10.2, -20, 14.0, 0.3],
      [13.6, -24, 15.8, 3.2],
      [-13.5, -118, 17.5, 1.2],
      [13.5, -118, 18.0, 4.7],
      [-18.0, -138, 21.0, 2.9],
      [18.5, -136, 20.5, 5.1],
    ];

    for (const [x, z, h, rotY] of curated) {
      const y = getTerrainHeight(x, z) - 0.12;
      dummy.position.set(x, y, z);
      dummy.rotation.set((rng() - 0.5) * 0.06, rotY, (rng() - 0.5) * 0.06);
      dummy.scale.set(h * (0.95 + rng() * 0.15), h, h * (0.95 + rng() * 0.15));
      dummy.updateMatrix();
      out.push(dummy.matrix.clone());
    }

    // Procedurally scatter remaining dead forest around winding road & cemetery bounds
    let attempts = 0;
    while (out.length < count && attempts < count * 18) {
      attempts++;
      const z = 34 - rng() * 195; // +34 to -161
      const xSpread = z > 0 ? 48 : 66;
      const x = (rng() - 0.5) * 2 * xSpread;

      const prox = getRoadProximity(x, z);
      // Keep generous clearance from road so branches arch cinematically without blocking camera
      if (prox.distance < 6.4) continue;

      // Keep clear of iron gate pillars & fence line
      if (Math.abs(z - WORLD.gateZ) < 4.2 && Math.abs(x) < 12.5) continue;

      // Keep clear of mausoleum vista & courtyard
      const mdx = x - WORLD.mausoleumPos.x;
      const mdz = z - WORLD.mausoleumPos.z;
      if (Math.hypot(mdx, mdz) < 16.5) continue;
      if (z < -104 && z > -136 && Math.abs(x) < 12.0) continue;

      // Denser canopy further back, framing silhouette nicely
      const height = 8.5 + rng() * 10.5 + (prox.distance > 18 ? 3.5 : 0);
      const y = getTerrainHeight(x, z) - 0.18;

      dummy.position.set(x, y, z);
      dummy.rotation.set((rng() - 0.5) * 0.09, rng() * Math.PI * 2, (rng() - 0.5) * 0.09);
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
