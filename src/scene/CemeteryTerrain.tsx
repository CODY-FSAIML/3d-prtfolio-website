import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { ROAD_CURVE, WORLD } from '../config/sceneConfig';
import { getTerrainHeight } from '../utils/terrainMath';
import { createCemeteryGroundTextures, createWetRoadTextures } from '../utils/proceduralTextures';

interface CemeteryTerrainProps {
  anisotropy: number;
  enableShadows: boolean;
}

/**
 * Generates the displaced midnight cemetery terrain mesh and sweeps a wet,
 * puddle-streaked cobblestone/asphalt road ribbon cleanly along the CatmullRomCurve3,
 * bordered by low weathered stone curbs.
 */
export function CemeteryTerrain({ anisotropy, enableShadows }: CemeteryTerrainProps) {
  const groundTex = useMemo(() => createCemeteryGroundTextures(), []);
  const roadTex = useMemo(() => createWetRoadTextures(), []);

  useEffect(() => {
    groundTex.map.anisotropy = anisotropy;
    roadTex.map.anisotropy = anisotropy;
    return () => {
      groundTex.dispose();
      roadTex.dispose();
    };
  }, [groundTex, roadTex, anisotropy]);

  // Procedural undulating terrain mesh matching getTerrainHeight()
  const terrainGeo = useMemo(() => {
    const width = 180;
    const depth = 230;
    const segW = 92;
    const segD = 112;
    const geo = new THREE.PlaneGeometry(width, depth, segW, segD);
    geo.rotateX(-Math.PI / 2);
    // Offset so cemetery extends from z=+45 down to z=-185
    geo.translate(0, 0, -70);

    const pos = geo.getAttribute('position');
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      pos.setY(i, getTerrainHeight(x, z));
    }
    pos.needsUpdate = true;
    geo.computeVertexNormals();
    return geo;
  }, []);

  // Winding road ribbon swept along ROAD_CURVE
  const { roadGeo, curbLeftGeo, curbRightGeo } = useMemo(() => {
    const segments = 180;
    const halfW = WORLD.roadWidth * 0.5;
    const up = new THREE.Vector3(0, 1, 0);

    const positions: number[] = [];
    const uvs: number[] = [];
    const indices: number[] = [];

    const buildCurbBuffers = () => ({ pos: [] as number[], idx: [] as number[] });
    const leftCurb = buildCurbBuffers();
    const rightCurb = buildCurbBuffers();

    const p = new THREE.Vector3();
    const t = new THREE.Vector3();
    const right = new THREE.Vector3();

    for (let i = 0; i <= segments; i++) {
      const u = i / segments;
      ROAD_CURVE.getPointAt(u, p);
      ROAD_CURVE.getTangentAt(u, t).normalize();
      right.crossVectors(t, up).normalize();

      // Crowned road surface (+0.055m center, +0.025m edges) so it always floats cleanly above terrain
      const lX = p.x - right.x * halfW;
      const lZ = p.z - right.z * halfW;
      const rX = p.x + right.x * halfW;
      const rZ = p.z + right.z * halfW;

      positions.push(
        lX, p.y + 0.028, lZ,
        p.x, p.y + 0.055, p.z,
        rX, p.y + 0.028, rZ
      );
      uvs.push(
        0, u,
        0.5, u,
        1, u
      );

      if (i < segments) {
        const base = i * 3;
        indices.push(base, base + 3, base + 1);
        indices.push(base + 1, base + 3, base + 4);
        indices.push(base + 1, base + 4, base + 2);
        indices.push(base + 2, base + 4, base + 5);
      }

      // Raised stone curb strips on left & right shoulders (subtle 16cm x 22cm)
      const curbW = 0.24;
      const curbH = 0.14;

      const pushCurbSlice = (buf: { pos: number[]; idx: number[] }, edgeX: number, edgeZ: number, dir: number) => {
        const ox = edgeX + right.x * curbW * dir;
        const oz = edgeZ + right.z * curbW * dir;
        buf.pos.push(
          edgeX, p.y - 0.04, edgeZ,
          edgeX, p.y + curbH, edgeZ,
          ox, p.y + curbH, oz,
          ox, p.y - 0.04, oz
        );
        if (i < segments) {
          const b = i * 4;
          const n = b + 4;
          // Inner vertical face
          buf.idx.push(b, n, b + 1, b + 1, n, n + 1);
          // Top face
          buf.idx.push(b + 1, n + 1, b + 2, b + 2, n + 1, n + 2);
          // Outer vertical face
          buf.idx.push(b + 2, n + 2, b + 3, b + 3, n + 2, n + 3);
        }
      };

      pushCurbSlice(leftCurb, lX, lZ, -1);
      pushCurbSlice(rightCurb, rX, rZ, 1);
    }

    const rGeo = new THREE.BufferGeometry();
    rGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    rGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    rGeo.setIndex(indices);
    rGeo.computeVertexNormals();

    const makeCurb = (data: { pos: number[]; idx: number[] }) => {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(data.pos, 3));
      g.setIndex(data.idx);
      g.computeVertexNormals();
      return g;
    };

    return {
      roadGeo: rGeo,
      curbLeftGeo: makeCurb(leftCurb),
      curbRightGeo: makeCurb(rightCurb),
    };
  }, []);

  useEffect(() => {
    return () => {
      terrainGeo.dispose();
      roadGeo.dispose();
      curbLeftGeo.dispose();
      curbRightGeo.dispose();
    };
  }, [terrainGeo, roadGeo, curbLeftGeo, curbRightGeo]);

  return (
    <group name="cemetery_terrain">
      {/* Main cemetery ground */}
      <mesh geometry={terrainGeo} receiveShadow={enableShadows}>
        <meshStandardMaterial
          map={groundTex.map}
          roughnessMap={groundTex.roughnessMap}
          bumpMap={groundTex.bumpMap}
          bumpScale={0.18}
          roughness={0.94}
          metalness={0.04}
        />
      </mesh>

      {/* Wet winding cobblestone/asphalt road */}
      <mesh geometry={roadGeo} receiveShadow={enableShadows}>
        <meshStandardMaterial
          map={roadTex.map}
          roughnessMap={roadTex.roughnessMap}
          bumpMap={roadTex.bumpMap}
          bumpScale={0.12}
          roughness={0.62}
          metalness={0.22}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* Stone shoulder curbs */}
      <mesh geometry={curbLeftGeo} receiveShadow={enableShadows} castShadow={enableShadows}>
        <meshStandardMaterial color="#272e36" roughness={0.88} metalness={0.08} side={THREE.DoubleSide} />
      </mesh>
      <mesh geometry={curbRightGeo} receiveShadow={enableShadows} castShadow={enableShadows}>
        <meshStandardMaterial color="#272e36" roughness={0.88} metalness={0.08} side={THREE.DoubleSide} />
      </mesh>
    </group>
  );
}
