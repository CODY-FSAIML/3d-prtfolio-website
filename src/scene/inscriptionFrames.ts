import { WORLD } from '../config/sceneConfig';

// Fixed world landmarks. Scale reflects each monument's distance along the road.
// The camera can aim here, but its transform never feeds back into these frames.
export const frames = {
  'tomato-live': { origin: WORLD.discoveryPos.clone().setY(WORLD.discoveryPos.y + 3), yaw: -1.1, scale: 1 },
  gridlock: { origin: WORLD.gridlockCityPos.clone().setY(WORLD.gridlockCityPos.y + 3), yaw: -1.03, scale: 1.94 },
  'ghost-protocol': { origin: WORLD.mausoleumPos.clone().add({ x: 3, y: 4.3, z: 7 }), yaw: .52, scale: 2.23 },
  'local-code-ai': { origin: WORLD.monolithPos.clone().setY(WORLD.monolithPos.y + 4.5), yaw: -.67, scale: 1.64 },
};
export const projectIds = Object.keys(frames) as (keyof typeof frames)[];
