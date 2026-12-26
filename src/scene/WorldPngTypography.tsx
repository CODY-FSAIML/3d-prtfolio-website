import { WORLD } from '../config/sceneConfig';
import type { ScrollStateRef } from '../hooks/useScrollTimeline';
import { SpectralPngPlane } from './SpectralPngPlane';

interface WorldPngTypographyProps {
  scrollStateRef: React.MutableRefObject<ScrollStateRef>;
  isMobile: boolean;
}

/**
 * Authored world-space transparent PNG typography anchored across all 7 chapters.
 * - Opening sequence leaves the motorcycle completely unobstructed at scroll=0, then
 *   progressively reveals RAVI SANKAR, Architect of the Unseen, role & statement in 3D space.
 * - All 4 projects display PROJECT 01..04 / 04, title, subtitle, full description & highlights.
 */
export function WorldPngTypography({ scrollStateRef, isMobile }: WorldPngTypographyProps) {
  return (
    <group name="world_png_typography">
      {/* ================= CHAPTER 01 — THE AWAKENING (Unobstructed Hero) ================= */}
      <SpectralPngPlane
        assetKey="ch01-name"
        position={[0, 6.25, 3.6]}
        width={11.4}
        range={[0.0, 0.015, 0.055, 0.115, 0.165]}
        scrollStateRef={scrollStateRef}
        isMobile={isMobile}
        edgeColor="#d9964e"
      />
      <SpectralPngPlane
        assetKey="ch01-tagline"
        position={[0, 4.85, 3.6]}
        width={7.4}
        range={[0.0, 0.03, 0.07, 0.115, 0.165]}
        scrollStateRef={scrollStateRef}
        isMobile={isMobile}
        edgeColor="#d9964e"
      />
      <SpectralPngPlane
        assetKey="ch01-role"
        position={[0, 3.85, 3.6]}
        width={8.4}
        range={[0.0, 0.045, 0.085, 0.118, 0.165]}
        scrollStateRef={scrollStateRef}
        isMobile={isMobile}
        edgeColor="#e2d9c8"
      />
      <SpectralPngPlane
        assetKey="ch01-statement"
        position={[0, 2.9, 3.6]}
        width={7.8}
        range={[0.0, 0.058, 0.095, 0.12, 0.165]}
        scrollStateRef={scrollStateRef}
        isMobile={isMobile}
        edgeColor="#c6cdd6"
      />

      {/* ================= CHAPTER 02 — INTO THE UNKNOWN (SKILLS) ================= */}
      <SpectralPngPlane
        assetKey="ch02-title"
        position={[0, 5.4, -22]}
        width={9.2}
        range={[0.06, 0.125, 0.165, 0.225, 0.27]}
        scrollStateRef={scrollStateRef}
        isMobile={isMobile}
        edgeColor="#d9964e"
      />
      <SpectralPngPlane
        assetKey="ch02-backend"
        position={[-5.0, 3.1, -28]}
        rotation={[0, 0.45, 0]}
        width={6.6}
        range={[0.08, 0.135, 0.175, 0.225, 0.27]}
        scrollStateRef={scrollStateRef}
        isMobile={isMobile}
        edgeColor="#d9964e"
      />
      <SpectralPngPlane
        assetKey="ch02-ai"
        position={[5.6, 3.3, -44]}
        rotation={[0, -0.48, 0]}
        width={6.6}
        range={[0.11, 0.175, 0.215, 0.265, 0.305]}
        scrollStateRef={scrollStateRef}
        isMobile={isMobile}
        edgeColor="#d8b46c"
      />
      <SpectralPngPlane
        assetKey="ch02-cloud"
        position={[-4.8, 3.15, -58]}
        rotation={[0, 0.42, 0]}
        width={7.0}
        range={[0.14, 0.21, 0.25, 0.295, 0.335]}
        scrollStateRef={scrollStateRef}
        isMobile={isMobile}
        edgeColor="#bcc4d0"
      />

      {/* ================= PROJECT 01 / 04 — TOMATO LIVE ================= */}
      <SpectralPngPlane
        assetKey="tomato-live-chapter"
        position={[WORLD.discoveryPos.x - 1.2, WORLD.discoveryPos.y + 8.45, WORLD.discoveryPos.z + 1.2]}
        rotation={[0, -0.45, 0]}
        width={7.6}
        range={[0.2, 0.265, 0.305, 0.405, 0.455]}
        scrollStateRef={scrollStateRef}
        isMobile={isMobile}
        edgeColor="#c9333e"
      />
      <SpectralPngPlane
        assetKey="tomato-live-title"
        position={[WORLD.discoveryPos.x - 1.2, WORLD.discoveryPos.y + 7.2, WORLD.discoveryPos.z + 1.2]}
        rotation={[0, -0.45, 0]}
        width={9.6}
        range={[0.2, 0.275, 0.315, 0.405, 0.455]}
        scrollStateRef={scrollStateRef}
        isMobile={isMobile}
        edgeColor="#d93844"
      />
      <SpectralPngPlane
        assetKey="tomato-live-sub"
        position={[WORLD.discoveryPos.x - 1.2, WORLD.discoveryPos.y + 6.05, WORLD.discoveryPos.z + 1.2]}
        rotation={[0, -0.45, 0]}
        width={7.6}
        range={[0.21, 0.29, 0.33, 0.405, 0.455]}
        scrollStateRef={scrollStateRef}
        isMobile={isMobile}
        edgeColor="#c9333e"
      />
      <SpectralPngPlane
        assetKey="tomato-live-desc"
        position={[WORLD.discoveryPos.x - 6.6, WORLD.discoveryPos.y + 4.1, WORLD.discoveryPos.z + 4.4]}
        rotation={[0, -0.28, 0]}
        width={7.8}
        range={[0.22, 0.305, 0.345, 0.405, 0.45]}
        scrollStateRef={scrollStateRef}
        isMobile={isMobile}
        edgeColor="#d93844"
      />
      <SpectralPngPlane
        assetKey="tomato-live-highlights"
        position={[WORLD.discoveryPos.x + 5.8, WORLD.discoveryPos.y + 3.9, WORLD.discoveryPos.z - 2.2]}
        rotation={[0, -0.58, 0]}
        width={7.6}
        range={[0.23, 0.32, 0.36, 0.405, 0.45]}
        scrollStateRef={scrollStateRef}
        isMobile={isMobile}
        edgeColor="#e0894a"
      />

      {/* ================= PROJECT 02 / 04 — GRIDLOCK 2.0 ================= */}
      <SpectralPngPlane
        assetKey="gridlock-chapter"
        position={[WORLD.gridlockCityPos.x - 1.0, WORLD.gridlockCityPos.y + 8.6, WORLD.gridlockCityPos.z + 0.8]}
        rotation={[0, -0.35, 0]}
        width={7.8}
        range={[0.35, 0.42, 0.46, 0.565, 0.615]}
        scrollStateRef={scrollStateRef}
        isMobile={isMobile}
        edgeColor="#e0984c"
      />
      <SpectralPngPlane
        assetKey="gridlock-title"
        position={[WORLD.gridlockCityPos.x - 1.0, WORLD.gridlockCityPos.y + 7.35, WORLD.gridlockCityPos.z + 0.8]}
        rotation={[0, -0.35, 0]}
        width={9.8}
        range={[0.35, 0.43, 0.47, 0.565, 0.615]}
        scrollStateRef={scrollStateRef}
        isMobile={isMobile}
        edgeColor="#e0984c"
      />
      <SpectralPngPlane
        assetKey="gridlock-sub"
        position={[WORLD.gridlockCityPos.x - 1.0, WORLD.gridlockCityPos.y + 6.1, WORLD.gridlockCityPos.z + 0.8]}
        rotation={[0, -0.35, 0]}
        width={8.2}
        range={[0.36, 0.445, 0.485, 0.565, 0.615]}
        scrollStateRef={scrollStateRef}
        isMobile={isMobile}
        edgeColor="#d9964e"
      />
      <SpectralPngPlane
        assetKey="gridlock-desc"
        position={[WORLD.gridlockCityPos.x - 7.4, WORLD.gridlockCityPos.y + 4.15, WORLD.gridlockCityPos.z + 4.2]}
        rotation={[0, -0.22, 0]}
        width={8.0}
        range={[0.37, 0.46, 0.5, 0.565, 0.61]}
        scrollStateRef={scrollStateRef}
        isMobile={isMobile}
        edgeColor="#e0984c"
      />
      <SpectralPngPlane
        assetKey="gridlock-highlights"
        position={[WORLD.gridlockCityPos.x + 6.6, WORLD.gridlockCityPos.y + 4.0, WORLD.gridlockCityPos.z - 2.4]}
        rotation={[0, -0.46, 0]}
        width={7.8}
        range={[0.38, 0.475, 0.515, 0.565, 0.61]}
        scrollStateRef={scrollStateRef}
        isMobile={isMobile}
        edgeColor="#d9964e"
      />

      {/* ================= PROJECT 03 / 04 — GHOST PROTOCOL ================= */}
      <SpectralPngPlane
        assetKey="ghost-protocol-chapter"
        position={[WORLD.mausoleumPos.x + 2.4, WORLD.mausoleumPos.y + 10.7, WORLD.mausoleumPos.z + 6.8]}
        rotation={[0, 0.46, 0]}
        width={8.2}
        range={[0.51, 0.58, 0.62, 0.725, 0.775]}
        scrollStateRef={scrollStateRef}
        isMobile={isMobile}
        edgeColor="#cfd6e2"
      />
      <SpectralPngPlane
        assetKey="ghost-protocol-title"
        position={[WORLD.mausoleumPos.x + 2.4, WORLD.mausoleumPos.y + 9.4, WORLD.mausoleumPos.z + 6.8]}
        rotation={[0, 0.46, 0]}
        width={10.4}
        range={[0.51, 0.59, 0.63, 0.725, 0.775]}
        scrollStateRef={scrollStateRef}
        isMobile={isMobile}
        edgeColor="#cfd6e2"
      />
      <SpectralPngPlane
        assetKey="ghost-protocol-sub"
        position={[WORLD.mausoleumPos.x + 2.4, WORLD.mausoleumPos.y + 8.1, WORLD.mausoleumPos.z + 6.8]}
        rotation={[0, 0.46, 0]}
        width={8.4}
        range={[0.52, 0.605, 0.645, 0.725, 0.775]}
        scrollStateRef={scrollStateRef}
        isMobile={isMobile}
        edgeColor="#c93640"
      />
      <SpectralPngPlane
        assetKey="ghost-protocol-desc"
        position={[WORLD.mausoleumPos.x - 4.8, WORLD.mausoleumPos.y + 5.2, WORLD.mausoleumPos.z + 10.2]}
        rotation={[0, 0.34, 0]}
        width={8.2}
        range={[0.53, 0.62, 0.66, 0.725, 0.77]}
        scrollStateRef={scrollStateRef}
        isMobile={isMobile}
        edgeColor="#cfd6e2"
      />
      <SpectralPngPlane
        assetKey="ghost-protocol-highlights"
        position={[WORLD.mausoleumPos.x + 9.0, WORLD.mausoleumPos.y + 5.2, WORLD.mausoleumPos.z + 5.8]}
        rotation={[0, 0.56, 0]}
        width={8.0}
        range={[0.54, 0.635, 0.675, 0.725, 0.77]}
        scrollStateRef={scrollStateRef}
        isMobile={isMobile}
        edgeColor="#c93640"
      />

      {/* ================= PROJECT 04 / 04 — LOCAL CODE AI ================= */}
      <SpectralPngPlane
        assetKey="local-code-ai-chapter"
        position={[WORLD.monolithPos.x - 0.8, WORLD.monolithPos.y + 10.7, WORLD.monolithPos.z + 0.6]}
        rotation={[0, -0.35, 0]}
        width={8.0}
        range={[0.67, 0.74, 0.78, 0.872, 0.915]}
        scrollStateRef={scrollStateRef}
        isMobile={isMobile}
        edgeColor="#d8b46c"
      />
      <SpectralPngPlane
        assetKey="local-code-ai-title"
        position={[WORLD.monolithPos.x - 0.8, WORLD.monolithPos.y + 9.45, WORLD.monolithPos.z + 0.6]}
        rotation={[0, -0.35, 0]}
        width={9.8}
        range={[0.67, 0.75, 0.79, 0.872, 0.915]}
        scrollStateRef={scrollStateRef}
        isMobile={isMobile}
        edgeColor="#d8b46c"
      />
      <SpectralPngPlane
        assetKey="local-code-ai-sub"
        position={[WORLD.monolithPos.x - 0.8, WORLD.monolithPos.y + 8.2, WORLD.monolithPos.z + 0.6]}
        rotation={[0, -0.35, 0]}
        width={7.6}
        range={[0.68, 0.765, 0.805, 0.872, 0.915]}
        scrollStateRef={scrollStateRef}
        isMobile={isMobile}
        edgeColor="#d8b46c"
      />
      <SpectralPngPlane
        assetKey="local-code-ai-desc"
        position={[WORLD.monolithPos.x - 6.4, WORLD.monolithPos.y + 5.2, WORLD.monolithPos.z + 3.4]}
        rotation={[0, -0.22, 0]}
        width={7.8}
        range={[0.69, 0.78, 0.815, 0.872, 0.91]}
        scrollStateRef={scrollStateRef}
        isMobile={isMobile}
        edgeColor="#d8b46c"
      />
      <SpectralPngPlane
        assetKey="local-code-ai-highlights"
        position={[WORLD.monolithPos.x + 5.8, WORLD.monolithPos.y + 5.0, WORLD.monolithPos.z - 2.2]}
        rotation={[0, -0.48, 0]}
        width={7.6}
        range={[0.7, 0.795, 0.83, 0.872, 0.91]}
        scrollStateRef={scrollStateRef}
        isMobile={isMobile}
        edgeColor="#d8b46c"
      />

      {/* ================= CHAPTER 07 — THE ARCHITECT ================= */}
      <SpectralPngPlane
        assetKey="ch07-name"
        position={[WORLD.architectPos.x, WORLD.architectPos.y + 17.1, WORLD.architectPos.z - 12.2]}
        width={11.8}
        range={[0.82, 0.885, 0.935, 1.0, 1.05]}
        scrollStateRef={scrollStateRef}
        isMobile={isMobile}
        edgeColor="#d9964e"
      />
      <SpectralPngPlane
        assetKey="ch07-sub"
        position={[WORLD.architectPos.x, WORLD.architectPos.y + 15.6, WORLD.architectPos.z - 12.2]}
        width={8.4}
        range={[0.83, 0.9, 0.945, 1.0, 1.05]}
        scrollStateRef={scrollStateRef}
        isMobile={isMobile}
        edgeColor="#d9964e"
      />
    </group>
  );
}
