import { smoothstep } from '../../utils/seededRandom';

/**
 * Reusable 8-state deterministic scroll-driven monument activation state machine.
 * Zero physics overhead, 100% reversible when scrolling backward.
 */
export type MonumentState =
  | 'dormant'
  | 'approaching'
  | 'awakening'
  | 'opening'
  | 'manifestation'
  | 'exploration'
  | 'closing'
  | 'continuation';

export interface MonumentRange {
  /** Scroll progress where monument first becomes visible / approaching */
  approach: number;
  /** Emissive cracks / lights begin waking up */
  awaken: number;
  /** Doors / lid / monolith panels physically separate */
  open: number;
  /** Holographic / procedural 3D project visualization emerges */
  manifest: number;
  /** Peak interactive exploration window (project info UI active) */
  exploreStart: number;
  exploreEnd: number;
  /** Monument gracefully seals / settles as bike departs */
  close: number;
  /** Fully dormant / culled behind camera */
  end: number;
}

export interface MonumentEval {
  state: MonumentState;
  visible: boolean;
  /** 0..1 emissive crack & rim wake level */
  awakenLevel: number;
  /** 0..1 physical lid / door / shard separation */
  openLevel: number;
  /** 0..1 project 3D network / city / core manifestation */
  manifestLevel: number;
  /** 0..1 project info editorial overlay alpha */
  uiLevel: number;
}

export function evaluateMonument(p: number, r: MonumentRange): MonumentEval {
  if (p < r.approach || p > r.end) {
    return {
      state: p < r.approach ? 'dormant' : 'continuation',
      visible: false,
      awakenLevel: 0,
      openLevel: 0,
      manifestLevel: 0,
      uiLevel: 0,
    };
  }

  let state: MonumentState = 'approaching';
  if (p >= r.close) state = 'closing';
  else if (p >= r.exploreStart && p <= r.exploreEnd) state = 'exploration';
  else if (p >= r.manifest) state = 'manifestation';
  else if (p >= r.open) state = 'opening';
  else if (p >= r.awaken) state = 'awakening';

  const awakenIn = smoothstep(r.awaken, r.open, p);
  const openIn = smoothstep(r.open, r.manifest, p);
  const manifestIn = smoothstep(r.manifest, r.exploreStart, p);
  const closeFade = 1 - smoothstep(r.exploreEnd, r.close, p);

  const uiIn = smoothstep(r.exploreStart - 0.015, r.exploreStart + 0.015, p);
  const uiOut = 1 - smoothstep(r.exploreEnd - 0.015, r.exploreEnd + 0.015, p);

  return {
    state,
    visible: true,
    awakenLevel: awakenIn * (0.25 + 0.75 * closeFade),
    openLevel: openIn * closeFade,
    manifestLevel: manifestIn * closeFade,
    uiLevel: uiIn * uiOut,
  };
}

/**
 * Exact non-overlapping activation windows for all 4 real engineering projects.
 */
export const MONUMENT_RANGES: Record<
  'tomato-live' | 'gridlock' | 'ghost-protocol' | 'local-code-ai',
  MonumentRange
> = {
  'tomato-live': {
    approach: 0.16,
    awaken: 0.255,
    open: 0.28,
    manifest: 0.305,
    exploreStart: 0.32,
    exploreEnd: 0.405,
    close: 0.445,
    end: 0.54,
  },
  gridlock: {
    approach: 0.32,
    awaken: 0.415,
    open: 0.44,
    manifest: 0.465,
    exploreStart: 0.48,
    exploreEnd: 0.565,
    close: 0.61,
    end: 0.72,
  },
  'ghost-protocol': {
    approach: 0.48,
    awaken: 0.575,
    open: 0.60,
    manifest: 0.625,
    exploreStart: 0.64,
    exploreEnd: 0.725,
    close: 0.765,
    end: 0.87,
  },
  'local-code-ai': {
    approach: 0.64,
    awaken: 0.735,
    open: 0.76,
    manifest: 0.785,
    exploreStart: 0.80,
    exploreEnd: 0.872,
    close: 0.90,
    end: 1.0,
  },
};
