/**
 * Bounded Chapter Resource Manager.
 *
 * Implements a deterministic 6-state chapter lifecycle with hysteresis to prevent
 * repeated loading/unloading when scrolling near boundaries:
 *   unloaded -> preparing -> ready -> active -> inactive -> released
 *
 * Ensures only the current chapter + immediate neighbor are kept active/ready
 * so memory remains bounded on 6 GB RAM / integrated-graphics laptops.
 */
export type ChapterLifecycleState =
  | 'unloaded'
  | 'preparing'
  | 'ready'
  | 'active'
  | 'inactive'
  | 'released';

export interface ChapterWindow {
  id: string;
  start: number;
  end: number;
}

const WINDOWS: ChapterWindow[] = [
  { id: 'awakening', start: 0.0, end: 0.135 },
  { id: 'unknown', start: 0.135, end: 0.275 },
  { id: 'tomato-live', start: 0.275, end: 0.425 },
  { id: 'gridlock', start: 0.425, end: 0.585 },
  { id: 'ghost-protocol', start: 0.585, end: 0.75 },
  { id: 'local-code-ai', start: 0.75, end: 0.895 },
  { id: 'architect', start: 0.895, end: 1.0 },
];

const HYSTERESIS = 0.035;
const PREPARE_LEAD = 0.14;
const RELEASE_DISTANCE = 0.28;

export function evaluateChapterLifecycle(
  id: string,
  progress: number,
  prevState: ChapterLifecycleState = 'unloaded'
): ChapterLifecycleState {
  const w = WINDOWS.find((item) => item.id === id);
  if (!w) return 'unloaded';

  const inActive = progress >= w.start - HYSTERESIS && progress <= w.end + HYSTERESIS;
  if (inActive) return 'active';

  const dist =
    progress < w.start ? w.start - progress : progress > w.end ? progress - w.end : 0;

  if (dist <= PREPARE_LEAD) {
    return prevState === 'active' || prevState === 'inactive' ? 'ready' : 'preparing';
  }

  if (dist >= RELEASE_DISTANCE) {
    return prevState === 'unloaded' ? 'unloaded' : 'released';
  }

  return prevState === 'active' || prevState === 'ready' ? 'inactive' : prevState;
}
