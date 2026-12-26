import * as THREE from 'three';

/**
 * Optimized GLB paths (originals remain untouched in /public/models/).
 */
export const MODEL_PATHS = {
  gate: '/models/optimized/big_iron_gate.glb',
  motorcycle: '/models/optimized/cafe_racer_motorcycle.glb',
  deadTree: '/models/optimized/dead_tree.glb',
  mausoleum: '/models/optimized/mausoleum.glb',
  lantern: '/models/optimized/medieval_wall-mounted_lantern.glb',
  tombstone: '/models/optimized/shelby_tombstone.glb',
} as const;

/**
 * Key world-space landmarks (1 unit = 1 meter, Y-up).
 */
export const WORLD = {
  roadWidth: 5.6,
  gateZ: 0,
  gateWidth: 12.6,
  gatePillarOffset: 7.0,
  gatePillarHeight: 8.6,
  mausoleumPos: new THREE.Vector3(0, 1.5, -134),
  mausoleumScale: 3.15,
  moonPos: new THREE.Vector3(0, 58, -225),
} as const;

/**
 * Scroll-normalized key beats driving the motorcycle, gate, and camera choreography.
 */
export const TIMELINE = {
  // Motorcycle sits at startU at scroll=0 and stops at endU at scroll=1
  bikeStartU: 0.045,
  bikeEndU: 0.965,
  // Iron gate opening range mapped to scroll progress
  gateOpenStart: 0.09,
  gateOpenEnd: 0.25,
  // Subtle opening reveal duration in seconds
  introDuration: 3.4,
} as const;

/**
 * Unified midnight gothic color palette — cinematic moonlight blue-slate
 * contrasted against warm amber lanterns and crimson taillight.
 */
export const PALETTE = {
  skyZenith: '#03060f',
  skyHorizon: '#0d1828',
  fogColor: '#09111d',
  moonCore: '#e6f0ff',
  moonGlow: '#6e94c8',
  moonLight: '#9ab8e4',
  moonFill: '#243652',
  groundBase: '#13181f',
  lanternFlame: '#ffae5c',
  lanternGlow: '#ff7d2e',
  headlight: '#f4f7ff',
  taillight: '#ff1e2d',
  cryptGlow: '#ff9642',
} as const;

/**
 * Winding road CatmullRomCurve3 control points from behind the hero start
 * through the colossal iron gate and into the mausoleum courtyard.
 */
export const ROAD_CONTROL_POINTS: THREE.Vector3[] = [
  new THREE.Vector3(0, 0, 29),
  new THREE.Vector3(0, 0, 20),
  new THREE.Vector3(0, 0, 10),
  new THREE.Vector3(0, 0, 0),
  new THREE.Vector3(0.4, 0.04, -14),
  new THREE.Vector3(6.8, 0.16, -32),
  new THREE.Vector3(2.4, 0.32, -52),
  new THREE.Vector3(-8.2, 0.56, -74),
  new THREE.Vector3(-4.2, 0.88, -96),
  new THREE.Vector3(0, 1.25, -114),
  new THREE.Vector3(0, 1.48, -124),
];

export const ROAD_CURVE = new THREE.CatmullRomCurve3(ROAD_CONTROL_POINTS, false, 'catmullrom', 0.45);
export const ROAD_LENGTH = ROAD_CURVE.getLength();
