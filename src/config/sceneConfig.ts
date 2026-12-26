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

export const MODEL_PATHS_LOW = {
  gate: '/models/low/big_iron_gate.glb',
  motorcycle: '/models/low/cafe_racer_motorcycle.glb',
  deadTree: '/models/low/dead_tree.glb',
  mausoleum: '/models/low/mausoleum.glb',
  lantern: '/models/low/medieval_wall-mounted_lantern.glb',
  tombstone: '/models/low/shelby_tombstone.glb',
} as const;

export type ModelKey = keyof typeof MODEL_PATHS;

export function getModelPath(key: ModelKey, lowMode: boolean): string {
  return lowMode ? MODEL_PATHS_LOW[key] : MODEL_PATHS[key];
}

/**
 * Refined dark-fantasy cinematic palette:
 * Obsidian black · Desaturated midnight slate · Ash grey · Ivory · Muted amber · Restrained crimson · Muted gold.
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
  ivoryGold: '#d8b46c',
} as const;

/**
 * Final 7-chapter exhibition journey.
 */
export interface ChapterDef {
  id: string;
  roman: string;
  title: string;
  start: number;
  end: number;
  projectId?: 'tomato-live' | 'gridlock' | 'ghost-protocol' | 'local-code-ai';
}

export const CHAPTERS: ChapterDef[] = [
  { id: 'awakening', roman: '01', title: 'The Awakening', start: 0.0, end: 0.135 },
  { id: 'unknown', roman: '02', title: 'Into the Unknown', start: 0.135, end: 0.275 },
  { id: 'tomato-live', roman: '03', title: 'The Crimson Monument', start: 0.275, end: 0.425, projectId: 'tomato-live' },
  { id: 'gridlock', roman: '04', title: 'The Broken Crossing', start: 0.425, end: 0.585, projectId: 'gridlock' },
  { id: 'ghost-protocol', roman: '05', title: 'The Forbidden Mausoleum', start: 0.585, end: 0.75, projectId: 'ghost-protocol' },
  { id: 'local-code-ai', roman: '06', title: 'The Hidden Intelligence', start: 0.75, end: 0.895, projectId: 'local-code-ai' },
  { id: 'architect', roman: '07', title: 'The Architect', start: 0.895, end: 1.0 },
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

  // Chapter 03 — Tomato Live (The Crimson Monument)
  discoveryPos: new THREE.Vector3(16.5, 0.85, -86),

  // Chapter 04 — Gridlock 2.0 (The Broken Crossing — bridge + emergent miniature traffic city)
  bridgeStartZ: -116,
  bridgeEndZ: -164,
  bridgeY: 1.65,
  ravineDepth: -11.5,
  gridlockCityPos: new THREE.Vector3(15.5, 1.45, -140),

  // Chapter 05 — Ghost Protocol (The Forbidden Mausoleum)
  mausoleumPos: new THREE.Vector3(-11.5, 2.55, -208),
  mausoleumScale: 3.45,

  // Chapter 06 — Local Code AI (The Hidden Intelligence — ancient golden monolith)
  monolithPos: new THREE.Vector3(14.0, 3.32, -236),

  // Chapter 07 — The Architect (final circular obsidian portal)
  architectPos: new THREE.Vector3(0, 4.15, -262),

  // Distant pale ash-silver supermoon aligned behind the final destination
  moonPos: new THREE.Vector3(0, 62, -370),
} as const;

export const TIMELINE = {
  bikeStartU: 0.032,
  bikeEndU: 0.968,
  // Iron gate opens before the motorcycle arrives
  gateOpenStart: 0.055,
  gateOpenEnd: 0.13,
  introDuration: 3.2,
} as const;

export const ROAD_CONTROL_POINTS: THREE.Vector3[] = [
  // Ch 01: The Awakening
  new THREE.Vector3(0, 0, 30),
  new THREE.Vector3(0, 0, 20),
  new THREE.Vector3(0, 0, 10),
  new THREE.Vector3(0, 0, 0),
  new THREE.Vector3(0.4, 0.05, -14),

  // Ch 02: Into the Unknown
  new THREE.Vector3(6.8, 0.22, -32),
  new THREE.Vector3(-4.2, 0.45, -52),

  // Ch 03: The Crimson Monument (Tomato Live)
  new THREE.Vector3(2.8, 0.72, -72),
  new THREE.Vector3(6.4, 0.85, -88),
  new THREE.Vector3(1.5, 1.18, -106),

  // Ch 04: The Broken Crossing (Gridlock 2.0)
  new THREE.Vector3(0, 1.65, -118),
  new THREE.Vector3(0, 1.65, -140),
  new THREE.Vector3(0, 1.65, -162),

  // Ch 05: The Forbidden Mausoleum (Ghost Protocol)
  new THREE.Vector3(4.8, 2.05, -182),
  new THREE.Vector3(4.2, 2.55, -206),

  // Ch 06: The Hidden Intelligence (Local Code AI)
  new THREE.Vector3(2.5, 3.05, -228),
  new THREE.Vector3(1.2, 3.65, -242),

  // Ch 07: The Architect
  new THREE.Vector3(0, 4.02, -254),
  new THREE.Vector3(0, 4.15, -264),
  new THREE.Vector3(0, 4.15, -270),
];

export const ROAD_CURVE = new THREE.CatmullRomCurve3(ROAD_CONTROL_POINTS, false, 'catmullrom', 0.42);
export const ROAD_LENGTH = ROAD_CURVE.getLength();
