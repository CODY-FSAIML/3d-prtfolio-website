import * as THREE from 'three';
import { ROAD_CURVE, WORLD } from '../config/sceneConfig';
import { smoothstep } from './seededRandom';

interface RoadSample {
  x: number;
  y: number;
  z: number;
  tx: number;
  tz: number;
  u: number;
}

const SAMPLE_COUNT = 320;
const ROAD_SAMPLES: RoadSample[] = [];
const _p = new THREE.Vector3();
const _t = new THREE.Vector3();

for (let i = 0; i <= SAMPLE_COUNT; i++) {
  const u = i / SAMPLE_COUNT;
  ROAD_CURVE.getPointAt(u, _p);
  ROAD_CURVE.getTangentAt(u, _t);
  ROAD_SAMPLES.push({ x: _p.x, y: _p.y, z: _p.z, tx: _t.x, tz: _t.z, u });
}

export interface RoadProximity {
  distance: number;
  roadY: number;
  closestX: number;
  closestZ: number;
  tangentX: number;
  tangentZ: number;
  side: number;
  u: number;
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
  const side = dx * -best.tz + dz * best.tx >= 0 ? 1 : -1;

  return {
    distance: Math.sqrt(minDistSq),
    roadY: best.y,
    closestX: best.x,
    closestZ: best.z,
    tangentX: best.tx,
    tangentZ: best.tz,
    side,
    u: best.u,
  };
}

function fbmHeight(x: number, z: number): number {
  const n1 = Math.sin(x * 0.052 + 0.4) * Math.cos(z * 0.044 - 0.7);
  const n2 = Math.sin(x * 0.12 - z * 0.085 + 1.9) * 0.48;
  const n3 = Math.cos(x * 0.23 + z * 0.19 - 0.3) * 0.24;
  return (n1 + n2 + n3) * 0.55 + 0.45;
}

/**
 * Returns true if (x, z) lies inside the deep sunken ravine crossed by the ruined bridge.
 */
export function isInRavine(z: number): number {
  const startIn = smoothstep(WORLD.bridgeStartZ + 4, WORLD.bridgeStartZ - 10, z);
  const endOut = 1 - smoothstep(WORLD.bridgeEndZ + 10, WORLD.bridgeEndZ - 4, z);
  return startIn * endOut;
}

/**
 * Computes exact ground Y height at any world (x, z) across all 6 chapters:
 * - Flat & flush along road, gate apron, discovery monument dais, mausoleum plaza, and Architect summit.
 * - Dramatic rolling hills framing the forest corridor.
 * - Deep mist-choked gorge carved beneath the ruined stone bridge.
 */
export function getTerrainHeight(x: number, z: number): number {
  const prox = getRoadProximity(x, z);
  const halfRoad = WORLD.roadWidth * 0.5;

  const baseClimb = smoothstep(10, -265, z) * 4.15;
  const roadBlend = smoothstep(halfRoad + 1.0, halfRoad + 16.0, prox.distance);
  const outerBowl = smoothstep(20, 74, Math.abs(x)) * 6.2;
  const ridgeBehind = smoothstep(-278, -320, z) * 14.0;

  const natural = fbmHeight(x, z) * 3.1 + outerBowl + ridgeBehind;
  let height = prox.roadY + (natural + (baseClimb - prox.roadY) * 0.4) * roadBlend;

  // Chapter I: flat iron gate apron
  const gateMask =
    (1 - smoothstep(3.8, 12.5, Math.abs(z - WORLD.gateZ))) *
    (1 - smoothstep(12, 26, Math.abs(x)));
  height = height * (1 - gateMask);

  // Chapter III: flattened supernatural discovery clearing
  const dDist = Math.hypot(x - WORLD.discoveryPos.x, z - WORLD.discoveryPos.z);
  const discoveryMask = 1 - smoothstep(10.5, 22, dDist);
  height = height * (1 - discoveryMask) + WORLD.discoveryPos.y * discoveryMask;

  // Chapter IV: carve dramatic deep abyssal ravine under the ruined gothic bridge
  const ravineFactor = isInRavine(z);
  if (ravineFactor > 0.001) {
    // Ravine cuts cleanly across the world from left to right underneath the bridge span
    const gorgeFloor = WORLD.ravineDepth + Math.sin(x * 0.08 + z * 0.06) * 1.4;
    height = height * (1 - ravineFactor) + gorgeFloor * ravineFactor;
  }

  // Chapter 05: monumental mausoleum raised terrace
  const mDist = Math.hypot(x - WORLD.mausoleumPos.x, z - WORLD.mausoleumPos.z);
  const mausoleumMask = 1 - smoothstep(12.5, 24, mDist);
  height = height * (1 - mausoleumMask) + WORLD.mausoleumPos.y * mausoleumMask;

  // Chapter 06: flattened clearing for the Local Code AI monolith
  const lDist = Math.hypot(x - WORLD.monolithPos.x, z - WORLD.monolithPos.z);
  const monolithMask = 1 - smoothstep(8.5, 16.5, lDist);
  height = height * (1 - monolithMask) + WORLD.monolithPos.y * monolithMask;

  // Chapter 07: elevated circular cliff overlook for The Architect
  const aDist = Math.hypot(x - WORLD.architectPos.x, z - WORLD.architectPos.z);
  const archMask = 1 - smoothstep(12.0, 22.0, aDist);
  height = height * (1 - archMask) + WORLD.architectPos.y * archMask;

  // Drop cliff walls steeply beyond the Architect summit edge for heroic horizon pullback
  if (z < -274) {
    const drop = smoothstep(-274, -296, z);
    height -= drop * 11.0 * (1 - smoothstep(32, 68, Math.abs(x)) * 0.45);
  }

  // Subtle recessed edge along road shoulders outside the bridge
  if (ravineFactor < 0.25) {
    const shoulder =
      smoothstep(halfRoad - 0.1, halfRoad + 0.85, prox.distance) *
      (1 - smoothstep(halfRoad + 0.85, halfRoad + 2.4, prox.distance));
    height -= shoulder * 0.05;
  }

  return height;
}
