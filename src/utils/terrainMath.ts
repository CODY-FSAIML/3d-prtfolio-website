import * as THREE from 'three';
import { ROAD_CURVE, WORLD } from '../config/sceneConfig';
import { smoothstep } from './seededRandom';

interface RoadSample {
  x: number;
  y: number;
  z: number;
  tx: number;
  tz: number;
}

// Pre-sampled centerline lookup for fast deterministic heightfield & prop grounding
const SAMPLE_COUNT = 220;
const ROAD_SAMPLES: RoadSample[] = [];
const _p = new THREE.Vector3();
const _t = new THREE.Vector3();

for (let i = 0; i <= SAMPLE_COUNT; i++) {
  const u = i / SAMPLE_COUNT;
  ROAD_CURVE.getPointAt(u, _p);
  ROAD_CURVE.getTangentAt(u, _t);
  ROAD_SAMPLES.push({
    x: _p.x,
    y: _p.y,
    z: _p.z,
    tx: _t.x,
    tz: _t.z,
  });
}

export interface RoadProximity {
  distance: number;
  roadY: number;
  closestX: number;
  closestZ: number;
  tangentX: number;
  tangentZ: number;
  side: number; // -1 left, +1 right relative to travel direction
}

export function getRoadProximity(x: number, z: number): RoadProximity {
  let minDistSq = Infinity;
  let best = ROAD_SAMPLES[0];

  for (let i = 0; i < ROAD_SAMPLES.length; i++) {
    const s = ROAD_SAMPLES[i];
    const dx = x - s.x;
    const dz = z - s.z;
    const dSq = dx * dx + dz * dz;
    if (dSq < minDistSq) {
      minDistSq = dSq;
      best = s;
    }
  }

  const dx = x - best.x;
  const dz = z - best.z;
  // Perpendicular to tangent (tx, tz) pointing right = (-tz, tx)
  const side = dx * -best.tz + dz * best.tx >= 0 ? 1 : -1;

  return {
    distance: Math.sqrt(minDistSq),
    roadY: best.y,
    closestX: best.x,
    closestZ: best.z,
    tangentX: best.tx,
    tangentZ: best.tz,
    side,
  };
}

/**
 * Deterministic multi-octave organic noise (trig-based for zero allocations & speed).
 */
function fbmHeight(x: number, z: number): number {
  const n1 = Math.sin(x * 0.055 + 0.4) * Math.cos(z * 0.048 - 0.7);
  const n2 = Math.sin(x * 0.13 - z * 0.09 + 1.9) * 0.45;
  const n3 = Math.cos(x * 0.24 + z * 0.21 - 0.3) * 0.2;
  return (n1 + n2 + n3) * 0.55 + 0.45;
}

/**
 * Computes exact ground Y height at any world (x, z).
 * Flat & flush along the road corridor, gate entrance apron, and mausoleum terrace;
 * rolling gothic mounds rise organically outside the road corridor.
 */
export function getTerrainHeight(x: number, z: number): number {
  const prox = getRoadProximity(x, z);
  const halfRoad = WORLD.roadWidth * 0.5;

  // Gentle slope upward toward the mausoleum hill in background
  const baseHill = smoothstep(10, -145, z) * 1.45;

  // Organic cemetery mounds rising further away from the road
  const roadBlend = smoothstep(halfRoad + 0.9, halfRoad + 14.5, prox.distance);
  const outerBowl = smoothstep(18, 72, Math.abs(x)) * 4.8;
  const backRidge = smoothstep(-142, -195, z) * 12.0;

  const natural = fbmHeight(x, z) * 2.85 + outerBowl + backRidge;
  let height = prox.roadY + (natural + baseHill * 0.45 - prox.roadY * 0.2) * roadBlend;

  // Keep the gate line & stone pillars cleanly grounded at y = 0
  const gateApron = 1 - smoothstep(10, 22, Math.abs(x)) * 0;
  const gateMask = (1 - smoothstep(3.5, 11.5, Math.abs(z - WORLD.gateZ))) * (1 - smoothstep(11, 24, Math.abs(x)));
  height = height * (1 - gateMask * gateApron);

  // Flatten the circular mausoleum terrace crest
  const mdx = x - WORLD.mausoleumPos.x;
  const mdz = z - WORLD.mausoleumPos.z;
  const mDist = Math.sqrt(mdx * mdx + mdz * mdz);
  const mausoleumMask = 1 - smoothstep(12.5, 25, mDist);
  height = height * (1 - mausoleumMask) + WORLD.mausoleumPos.y * mausoleumMask;

  // Subtle recessed edge along road shoulders so curbs read realistically
  const shoulder = smoothstep(halfRoad - 0.1, halfRoad + 0.85, prox.distance) * (1 - smoothstep(halfRoad + 0.85, halfRoad + 2.4, prox.distance));
  height -= shoulder * 0.045;

  return height;
}
