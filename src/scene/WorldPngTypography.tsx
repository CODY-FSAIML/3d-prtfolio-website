import { MONUMENT_RANGES } from './monuments/monumentState';
import { WORLD } from '../config/sceneConfig';
import type { ScrollStateRef } from '../hooks/useScrollTimeline';
import { SpectralPngPlane } from './SpectralPngPlane';

const projects = [
  ['tomato-live', WORLD.discoveryPos],
  ['gridlock', WORLD.gridlockCityPos],
  ['ghost-protocol', WORLD.mausoleumPos],
  ['local-code-ai', WORLD.monolithPos],
] as const;
const parts = ['chapter', 'title', 'sub', 'desc', 'highlights'] as const;

interface WorldPngTypographyProps {
  scrollStateRef: React.MutableRefObject<ScrollStateRef>;
  isMobile: boolean;
}

/**
 * Authored world-space transparent PNG typography anchored across all 7 chapters.
 * - Opening sequence leaves the motorcycle completely unobstructed at scroll=0, then
 *   progressively reveals RAVI SANKAR, Architect of the Unseen, role & statement in 3D space.
 * - All 4 projects display PROJECT 01..04 / 04, title, subtitle, overview & selected highlights.
 */
export function WorldPngTypography({ scrollStateRef, isMobile }: WorldPngTypographyProps) {
  return (
    <group name="world_png_typography">
      {/* ================= CHAPTER 01 — THE AWAKENING (Unobstructed Hero) ================= */}
      <SpectralPngPlane
        assetKey="ch01-name"
        position={[0, 6.25, 3.6]}
        width={11.4}
        range={[0.0, 0.015, 0.055, 0.115, 0.135]}
        scrollStateRef={scrollStateRef}
        isMobile={isMobile}
      />
      <SpectralPngPlane
        assetKey="ch01-tagline"
        position={[0, 4.85, 3.6]}
        width={7.4}
        range={[0.0, 0.03, 0.07, 0.115, 0.135]}
        scrollStateRef={scrollStateRef}
        isMobile={isMobile}
      />
      <SpectralPngPlane
        assetKey="ch01-role"
        position={[0, 3.85, 3.6]}
        width={8.4}
        range={[0.0, 0.045, 0.085, 0.118, 0.135]}
        scrollStateRef={scrollStateRef}
        isMobile={isMobile}
      />
      <SpectralPngPlane
        assetKey="ch01-statement"
        position={[0, 2.9, 3.6]}
        width={7.8}
        range={[0.0, 0.058, 0.095, 0.12, 0.135]}
        scrollStateRef={scrollStateRef}
        isMobile={isMobile}
      />

      {/* ================= CHAPTER 02 — INTO THE UNKNOWN (SKILLS) ================= */}
      <SpectralPngPlane
        assetKey="ch02-title"
        position={[0, 5.4, -22]}
        width={9.2}
        range={[0.06, 0.125, 0.165, 0.225, 0.268]}
        scrollStateRef={scrollStateRef}
        isMobile={isMobile}
      />
      <SpectralPngPlane
        assetKey="ch02-backend"
        position={[-5.0, 3.1, -28]}
        rotation={[0, 0.45, 0]}
        width={6.6}
        range={[0.08, .14, .155, .175, .188]}
        scrollStateRef={scrollStateRef}
        isMobile={isMobile}
      />
      <SpectralPngPlane
        assetKey="ch02-ai"
        position={[5.6, 3.3, -44]}
        rotation={[0, -0.48, 0]}
        width={6.6}
        range={[0.11, .186, .198, .216, .23]}
        scrollStateRef={scrollStateRef}
        isMobile={isMobile}
      />
      <SpectralPngPlane
        assetKey="ch02-cloud"
        position={[-4.8, 3.15, -58]}
        rotation={[0, 0.42, 0]}
        width={7.0}
        range={[0.14, .228, .24, .26, .274]}
        scrollStateRef={scrollStateRef}
        isMobile={isMobile}
      />

      {projects.map(([id, anchor]) => {
        const r = MONUMENT_RANGES[id];
        return parts.map((part, i) => (
          <SpectralPngPlane
            key={id + part}
            assetKey={`${id}-${part}`}
            position={[anchor.x, anchor.y + 8 - i, anchor.z]}
            width={8}
            range={[r.awaken - .08, r.title + i * .002, r.exploreStart - (4 - i) * .002, r.exploreEnd, r.exploreEnd + .014]}
            scrollStateRef={scrollStateRef}
            isMobile={isMobile}
          />
        ));
      })}

      {(['chapter', 'name', 'tagline', 'role', 'sub', 'bio', 'eng', 'disc', 'creat', 'invite'] as const)
        .map((part, i) => (
          <SpectralPngPlane
            key={part}
            assetKey={`ch07-${part}`}
            position={[WORLD.architectPos.x, WORLD.architectPos.y + 12 - i, WORLD.architectPos.z]}
            width={9}
            range={i < 5 ? [0.82, 0.888, 0.898, 0.911, 0.916] : [0.83, 0.916, 0.925, 0.937, 0.943]}
            scrollStateRef={scrollStateRef}
            isMobile={isMobile}
          />
        ))}
    </group>
  );
}
