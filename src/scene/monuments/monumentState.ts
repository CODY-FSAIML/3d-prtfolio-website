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
  title: number;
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
  const manifestIn = smoothstep(r.manifest, r.title, p);
  const closeFade = 1 - smoothstep(r.exploreEnd, r.close, p);

  const uiIn = smoothstep(r.exploreStart - 0.004, r.exploreStart, p);
  const uiOut = 1 - smoothstep(r.exploreEnd, r.exploreEnd + 0.01, p);

  return {
    state,
    visible: true,
    awakenLevel: awakenIn * (0.25 + 0.75 * closeFade),
    openLevel: openIn * closeFade,
    manifestLevel: manifestIn * closeFade,
    uiLevel: uiIn * uiOut,
  };
}

// Keep distant geometry in view before and after the actual discovery shot.
function discovery(start: number, exploreEnd: number): MonumentRange {
  const duration = exploreEnd - start;
  return {
    approach: start - .11,
    awaken: start + duration * .25,
    open: start + duration * .30,
    manifest: start + duration * .50,
    title: start + duration * .70,
    exploreStart: start + duration * .85,
    exploreEnd,
    close: exploreEnd + .035,
    end: exploreEnd + .13,
  };
}

export const MONUMENT_RANGES = {
  'tomato-live': discovery(.257, .402),
  gridlock: discovery(.41, .562),
  'ghost-protocol': discovery(.57, .72),
  'local-code-ai': discovery(.732, .87),
};
