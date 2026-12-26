import * as THREE from 'three';

/**
 * Optimized GLB paths (original assets in /public/models/ remain untouched).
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
 * Refined dark-fantasy cinematic palette:
 * Obsidian black · Desaturated midnight slate · Ash grey · Warm amber · Restrained crimson.
 */
export const PALETTE = {
  skyZenith: '#030406',
  skyHorizon: '#14171d',
  fogColor: '#0c0f14',
  moonCore: '#e8e5df',
  moonGlow: '#6e7785',
  moonLight: '#bcc4d0',
  moonFill: '#242933',
  groundBase: '#121316',
  ashLight: '#8e96a1',
  lanternFlame: '#f2a152',
  lanternGlow: '#d9762b',
  headlight: '#eef0f4',
  taillight: '#c91c2a',
  crimsonEnergy: '#a81e2c',
  cryptAmber: '#e3873b',
} as const;

/**
 * Six interconnected cinematic chapters (~60–90s deliberate scrolling).
 */
export interface ChapterDef {
  id: string;
  roman: string;
  title: string;
  start: number;
  end: number;
}

export const CHAPTERS: ChapterDef[] = [
  { id: 'awakening', roman: 'I', title: 'The Awakening', start: 0.0, end: 0.16 },
  { id: 'unknown', roman: 'II', title: 'Into the Unknown', start: 0.16, end: 0.34 },
  { id: 'discovery', roman: 'III', title: 'The First Discovery', start: 0.34, end: 0.50 },
  { id: 'crossing', roman: 'IV', title: 'The Crossing', start: 0.50, end: 0.68 },
  { id: 'protocol', roman: 'V', title: 'Ghost Protocol', start: 0.68, end: 0.86 },
  { id: 'architect', roman: 'VI', title: 'The Architect', start: 0.86, end: 1.0 },
];

/**
 * Major world landmarks along the ~295m continuous journey (1 unit = 1 meter, Y-up).
 */
export const WORLD = {
  roadWidth: 5.8,
  gateZ: 0,
  gateWidth: 12.6,
  gatePillarOffset: 7.0,
  gatePillarHeight: 8.8,

  // Chapter III — Supernatural Tombstone Monument clearing (curves gracefully to +X side)
  discoveryPos: new THREE.Vector3(16.5, 0.85, -86),

  // Chapter IV — Ruined Gothic Stone Bridge over sunken mist ravine
  bridgeStartZ: -116,
  bridgeEndZ: -164,
  bridgeY: 1.65,
  ravineDepth: -11.5,

  // Chapter V — Monumental Mausoleum courtyard (offset slightly to left so road sweeps past into Summit)
  mausoleumPos: new THREE.Vector3(-11.5, 2.55, -208),
  mausoleumScale: 3.45,

  // Chapter VI — The Architect final summit ritual altar
  architectPos: new THREE.Vector3(0, 4.15, -262),

  // Distant pale ash-silver supermoon aligned behind the final destination
  moonPos: new THREE.Vector3(0, 62, -370),
} as const;

export const TIMELINE = {
  bikeStartU: 0.032,
  bikeEndU: 0.968,
  // Iron gate opens before the motorcycle arrives
  gateOpenStart: 0.06,
  gateOpenEnd: 0.145,
  introDuration: 3.2,
} as const;

/**
 * Continuous CatmullRomCurve3 connecting all six chapters seamlessly.
 * Notice how each stretch introduces distinct elevation, curvature, and sightlines.
 */
export const ROAD_CONTROL_POINTS: THREE.Vector3[] = [
  // Ch I: The Awakening (straight ceremonial approach through colossal gate)
  new THREE.Vector3(0, 0, 30),
  new THREE.Vector3(0, 0, 20),
  new THREE.Vector3(0, 0, 10),
  new THREE.Vector3(0, 0, 0),
  new THREE.Vector3(0.4, 0.05, -14),

  // Ch II: Into the Unknown (dense winding haunted forest S-curves)
  new THREE.Vector3(6.8, 0.22, -32),
  new THREE.Vector3(-4.2, 0.45, -52),

  // Ch III: The First Discovery (sweeping arc around the supernatural tombstone monument)
  new THREE.Vector3(2.8, 0.72, -72),
  new THREE.Vector3(6.4, 0.85, -88),
  new THREE.Vector3(1.5, 1.18, -106),

  // Ch IV: The Crossing (straight span across the ruined gothic stone bridge over the ravine)
  new THREE.Vector3(0, 1.65, -118),
  new THREE.Vector3(0, 1.65, -140),
  new THREE.Vector3(0, 1.65, -162),

  // Ch V: Ghost Protocol (sweeping approach framing the awakening monumental mausoleum)
  new THREE.Vector3(4.8, 2.05, -182),
  new THREE.Vector3(4.2, 2.55, -206),
  new THREE.Vector3(2.5, 3.05, -228),

  // Ch VI: The Architect (ascends onto the high obsidian summit overlook altar)
  new THREE.Vector3(0, 3.85, -246),
  new THREE.Vector3(0, 4.15, -260),
  new THREE.Vector3(0, 4.15, -270),
];

export const ROAD_CURVE = new THREE.CatmullRomCurve3(ROAD_CONTROL_POINTS, false, 'catmullrom', 0.42);
export const ROAD_LENGTH = ROAD_CURVE.getLength();
