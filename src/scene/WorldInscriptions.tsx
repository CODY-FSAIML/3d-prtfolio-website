import { WORLD } from '../config/sceneConfig';
import type { ScrollStateRef } from '../hooks/useScrollTimeline';
import { SpectralInscription } from './SpectralText';

interface WorldInscriptionsProps {
  scrollStateRef: React.MutableRefObject<ScrollStateRef>;
  lowQuality: boolean;
}

/**
 * Authored world-space SDF spectral typography anchored directly into the
 * 3D architecture, forest path, monuments, mausoleum, and final portal.
 *
 * Notice how every inscription sits in genuine world coordinates with fixed
 * authored orientation so camera parallax, perspective, fog, and tree/stone
 * occlusion behave like real supernatural writing inside the scene.
 */
export function WorldInscriptions({ scrollStateRef, lowQuality }: WorldInscriptionsProps) {
  return (
    <group name="world_spectral_inscriptions">
      {/* Chapter 01 — The Awakening (monumental name anchored behind iron gate arch) */}
      <SpectralInscription
        text="RAVI SANKAR"
        position={[0, 5.45, 3.6]}
        fontSize={1.38}
        font="display"
        color="#f2ede2"
        edgeColor="#d9964e"
        letterSpacing={0.22}
        range={[0.015, 0.068, 0.115, 0.165]}
        scrollStateRef={scrollStateRef}
        lowQuality={lowQuality}
        halfWidth={8.2}
      />
      <SpectralInscription
        text="ARCHITECT OF THE UNSEEN"
        position={[0, 4.15, 3.6]}
        fontSize={0.34}
        font="mono"
        color="#d8c6a6"
        edgeColor="#d9964e"
        letterSpacing={0.26}
        range={[0.032, 0.08, 0.115, 0.165]}
        scrollStateRef={scrollStateRef}
        lowQuality={lowQuality}
        halfWidth={5.6}
      />

      {/* Chapter 02 — Into the Unknown (technical skill inscriptions tucked between trees) */}
      <SpectralInscription
        text={"PYTHON · DJANGO · FASTAPI\nREST APIS · POSTGRESQL"}
        position={[-5.4, 2.75, -26]}
        rotation={[0, 0.55, 0]}
        fontSize={0.34}
        font="mono"
        color="#dfd9cc"
        edgeColor="#d9964e"
        letterSpacing={0.14}
        range={[0.13, 0.175, 0.22, 0.27]}
        scrollStateRef={scrollStateRef}
        lowQuality={lowQuality}
        halfWidth={4.2}
      />
      <SpectralInscription
        text={"ARTIFICIAL INTELLIGENCE\nLOCAL LLM INFERENCE"}
        position={[6.2, 3.0, -44]}
        rotation={[0, -0.58, 0]}
        fontSize={0.34}
        font="mono"
        color="#e2d9c8"
        edgeColor="#d8b46c"
        letterSpacing={0.14}
        range={[0.175, 0.22, 0.265, 0.305]}
        scrollStateRef={scrollStateRef}
        lowQuality={lowQuality}
        halfWidth={4.0}
      />
      <SpectralInscription
        text={"CLOUD · DOCKER · GIT\nSYSTEM ARCHITECTURE"}
        position={[-5.2, 2.85, -60]}
        rotation={[0, 0.48, 0]}
        fontSize={0.33}
        font="mono"
        color="#dadce0"
        edgeColor="#bcc4d0"
        letterSpacing={0.14}
        range={[0.215, 0.255, 0.295, 0.33]}
        scrollStateRef={scrollStateRef}
        lowQuality={lowQuality}
        halfWidth={3.9}
      />

      {/* Chapter 03 — Tomato Live (floating above levitating crimson tomb) */}
      <SpectralInscription
        text="TOMATO LIVE"
        position={[WORLD.discoveryPos.x, WORLD.discoveryPos.y + 6.9, WORLD.discoveryPos.z]}
        rotation={[0, -0.48, 0]}
        fontSize={1.08}
        font="display"
        color="#f2e4e4"
        edgeColor="#d93844"
        letterSpacing={0.18}
        range={[0.27, 0.325, 0.405, 0.455]}
        scrollStateRef={scrollStateRef}
        lowQuality={lowQuality}
        halfWidth={6.0}
      />
      <SpectralInscription
        text="REAL-TIME DISPATCH · DB LOCKING · AZURE"
        position={[WORLD.discoveryPos.x, WORLD.discoveryPos.y + 5.95, WORLD.discoveryPos.z]}
        rotation={[0, -0.48, 0]}
        fontSize={0.28}
        font="mono"
        color="#e2b9ba"
        edgeColor="#c9333e"
        letterSpacing={0.18}
        range={[0.295, 0.34, 0.405, 0.455]}
        scrollStateRef={scrollStateRef}
        lowQuality={lowQuality}
        halfWidth={5.2}
      />

      {/* Chapter 04 — Gridlock 2.0 (rising above ruined bridge & traffic city) */}
      <SpectralInscription
        text="GRIDLOCK 2.0"
        position={[WORLD.gridlockCityPos.x, WORLD.gridlockCityPos.y + 6.6, WORLD.gridlockCityPos.z]}
        rotation={[0, -0.35, 0]}
        fontSize={1.06}
        font="display"
        color="#f2e8d8"
        edgeColor="#e0984c"
        letterSpacing={0.18}
        range={[0.425, 0.475, 0.565, 0.615]}
        scrollStateRef={scrollStateRef}
        lowQuality={lowQuality}
        halfWidth={5.8}
      />
      <SpectralInscription
        text="CATBOOST ML · EVENT-DRIVEN CONGESTION"
        position={[WORLD.gridlockCityPos.x, WORLD.gridlockCityPos.y + 5.65, WORLD.gridlockCityPos.z]}
        rotation={[0, -0.35, 0]}
        fontSize={0.27}
        font="mono"
        color="#e6cfa8"
        edgeColor="#d9964e"
        letterSpacing={0.18}
        range={[0.445, 0.495, 0.565, 0.615]}
        scrollStateRef={scrollStateRef}
        lowQuality={lowQuality}
        halfWidth={5.2}
      />

      {/* Chapter 05 — Ghost Protocol (spectral silver-white over mausoleum entrance) */}
      <SpectralInscription
        text="GHOST PROTOCOL"
        position={[WORLD.mausoleumPos.x + 2.4, WORLD.mausoleumPos.y + 8.8, WORLD.mausoleumPos.z + 6.5]}
        rotation={[0, 0.46, 0]}
        fontSize={1.12}
        font="display"
        color="#edf0f5"
        edgeColor="#cfd6e2"
        letterSpacing={0.2}
        range={[0.585, 0.64, 0.725, 0.775]}
        scrollStateRef={scrollStateRef}
        lowQuality={lowQuality}
        halfWidth={6.8}
      />
      <SpectralInscription
        text="SIH 2026 · TEMPORAL & GRAPH INTELLIGENCE"
        position={[WORLD.mausoleumPos.x + 2.4, WORLD.mausoleumPos.y + 7.75, WORLD.mausoleumPos.z + 6.5]}
        rotation={[0, 0.46, 0]}
        fontSize={0.27}
        font="mono"
        color="#cbd2dc"
        edgeColor="#c93640"
        letterSpacing={0.18}
        range={[0.605, 0.655, 0.725, 0.775]}
        scrollStateRef={scrollStateRef}
        lowQuality={lowQuality}
        halfWidth={5.4}
      />

      {/* Chapter 06 — Local Code AI (beside golden splitting monolith) */}
      <SpectralInscription
        text="LOCAL CODE AI"
        position={[WORLD.monolithPos.x, WORLD.monolithPos.y + 9.4, WORLD.monolithPos.z]}
        rotation={[0, -0.35, 0]}
        fontSize={1.06}
        font="display"
        color="#f4ebd8"
        edgeColor="#d8b46c"
        letterSpacing={0.18}
        range={[0.745, 0.795, 0.872, 0.915]}
        scrollStateRef={scrollStateRef}
        lowQuality={lowQuality}
        halfWidth={6.2}
      />
      <SpectralInscription
        text="GGUF · QWEN2.5-CODER · VULKAN · OFFLINE"
        position={[WORLD.monolithPos.x, WORLD.monolithPos.y + 8.45, WORLD.monolithPos.z]}
        rotation={[0, -0.35, 0]}
        fontSize={0.26}
        font="mono"
        color="#e2d1aa"
        edgeColor="#d8b46c"
        letterSpacing={0.17}
        range={[0.765, 0.81, 0.872, 0.915]}
        scrollStateRef={scrollStateRef}
        lowQuality={lowQuality}
        halfWidth={5.2}
      />

      {/* Chapter 07 — The Architect (crowning the monumental portal arch) */}
      <SpectralInscription
        text="V. V. S. RAVI SANKAR"
        position={[WORLD.architectPos.x, WORLD.architectPos.y + 16.9, WORLD.architectPos.z - 12.2]}
        fontSize={1.26}
        font="display"
        color="#f4f0e8"
        edgeColor="#d9964e"
        letterSpacing={0.22}
        range={[0.885, 0.935, 1.0, 1.05]}
        scrollStateRef={scrollStateRef}
        lowQuality={lowQuality}
        halfWidth={9.2}
      />
    </group>
  );
}
