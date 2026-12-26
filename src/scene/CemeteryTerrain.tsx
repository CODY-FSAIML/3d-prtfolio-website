import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { ROAD_CURVE, WORLD } from '../config/sceneConfig';
import { getTerrainHeight, isInRavine } from '../utils/terrainMath';
import { createCemeteryGroundTextures, createWetRoadTextures } from '../utils/proceduralTextures';

interface CemeteryTerrainProps {
  anisotropy: number;
  enableShadows: boolean;
}

/**
 * Expanded 6-chapter displaced obsidian-ash terrain mesh (200m x 380m) with
 * deep sunken ravine under the ruined gothic bridge, sweeping wet cobblestone
 * road ribbon along CatmullRomCurve3, and shoulder curbs gapped across the bridge.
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

  const terrainGeo = useMemo(() => {
    const width = 200;
    const depth = 380;
    const segW = 104;
    const segD = 172;
    const geo = new THREE.PlaneGeometry(width, depth, segW, segD);
    geo.rotateX(-Math.PI / 2);
    // Spans z = +45 to z = -335
    geo.translate(0, 0, -145);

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

  const { roadGeo, curbLeftGeo, curbRightGeo } = useMemo(() => {
    const segments = 320;
    const halfW = WORLD.roadWidth * 0.5;
    const up = new THREE.Vector3(0, 1, 0);

    const positions: number[] = [];
    const uvs: number[] = [];
    const indices: number[] = [];

    const leftCurb = { pos: [] as number[], idx: [] as number[], count: 0 };
    const rightCurb = { pos: [] as number[], idx: [] as number[], count: 0 };

    const p = new THREE.Vector3();
    const t = new THREE.Vector3();
    const right = new THREE.Vector3();

    for (let i = 0; i <= segments; i++) {
      const u = i / segments;
      ROAD_CURVE.getPointAt(u, p);
      ROAD_CURVE.getTangentAt(u, t).normalize();
      right.crossVectors(t, up).normalize();

      const lX = p.x - right.x * halfW;
      const lZ = p.z - right.z * halfW;
      const rX = p.x + right.x * halfW;
      const rZ = p.z + right.z * halfW;

      positions.push(
        lX, p.y + 0.028, lZ,
        p.x, p.y + 0.056, p.z,
        rX, p.y + 0.028, rZ
      );
      uvs.push(0, u, 0.5, u, 1, u);

      if (i < segments) {
        const base = i * 3;
        indices.push(base, base + 3, base + 1);
        indices.push(base + 1, base + 3, base + 4);
        indices.push(base + 1, base + 4, base + 2);
        indices.push(base + 2, base + 4, base + 5);
      }

      // Skip stone shoulder curbs across the ruined bridge span and Architect summit circle
      const onBridge = isInRavine(p.z) > 0.25;
      const onSummit = p.z < -250;
      if (!onBridge && !onSummit) {
        const curbW = 0.24;
        const curbH = 0.14;
        const pushCurb = (
          buf: { pos: number[]; idx: number[]; count: number },
          ex: number,
          ez: number,
          dir: number
        ) => {
          const ox = ex + right.x * curbW * dir;
          const oz = ez + right.z * curbW * dir;
          const base = buf.count * 4;
          buf.pos.push(
            ex, p.y - 0.04, ez,
            ex, p.y + curbH, ez,
            ox, p.y + curbH, oz,
            ox, p.y - 0.04, oz
          );
          if (buf.count > 0 && i > 0) {
            const p0 = base - 4;
            const prevPos = ROAD_CURVE.getPointAt((i - 1) / segments);
            if (Math.abs(prevPos.z - p.z) < 4 && isInRavine(prevPos.z) <= 0.25) {
              buf.idx.push(p0, base, p0 + 1, p0 + 1, base, base + 1);
              buf.idx.push(p0 + 1, base + 1, p0 + 2, p0 + 2, base + 1, base + 2);
              buf.idx.push(p0 + 2, base + 2, p0 + 3, p0 + 3, base + 2, base + 3);
            }
          }
          buf.count++;
        };
        pushCurb(leftCurb, lX, lZ, -1);
        pushCurb(rightCurb, rX, rZ, 1);
      }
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
      <mesh geometry={terrainGeo} receiveShadow={enableShadows}>
        <meshStandardMaterial
          map={groundTex.map}
          roughnessMap={groundTex.roughnessMap}
          bumpMap={groundTex.bumpMap}
          bumpScale={0.22}
          roughness={0.95}
          metalness={0.03}
        />
      </mesh>

      <mesh geometry={roadGeo} receiveShadow={enableShadows}>
        <meshStandardMaterial
          map={roadTex.map}
          roughnessMap={roadTex.roughnessMap}
          bumpMap={roadTex.bumpMap}
          bumpScale={0.14}
          roughness={0.56}
          metalness={0.26}
          side={THREE.DoubleSide}
        />
      </mesh>

      <mesh geometry={curbLeftGeo} receiveShadow={enableShadows} castShadow={enableShadows}>
        <meshStandardMaterial color="#26282c" roughness={0.88} metalness={0.06} side={THREE.DoubleSide} />
      </mesh>
      <mesh geometry={curbRightGeo} receiveShadow={enableShadows} castShadow={enableShadows}>
        <meshStandardMaterial color="#26282c" roughness={0.88} metalness={0.06} side={THREE.DoubleSide} />
      </mesh>
    </group>
  );
}
