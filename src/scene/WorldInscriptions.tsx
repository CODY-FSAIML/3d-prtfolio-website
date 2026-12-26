import { WORLD } from '../config/sceneConfig';
import type { ScrollStateRef } from '../hooks/useScrollTimeline';
import { SpectralInscription } from './SpectralText';

interface WorldInscriptionsProps {
  scrollStateRef: React.MutableRefObject<ScrollStateRef>;
  lowQuality: boolean;
}

/**
 * Authored world-space SDF spectral typography anchored directly into the 3D scene.
 * Every title, subtitle, and engineering highlight sits in true 3D coordinates with
 * fixed authored orientation—responding naturally to camera parallax, perspective,
 * scene depth, and environmental occlusion.
 */
export function WorldInscriptions({ scrollStateRef, lowQuality }: WorldInscriptionsProps) {
  return (
    <group name="world_spectral_inscriptions">
      {/* Chapter 01 — The Awakening */}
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

      {/* Chapter 02 — Into the Unknown (technical skills along forest path) */}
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

      {/* Chapter 03 — Tomato Live (Progressive 3D reveal) */}
      <SpectralInscription
        text="TOMATO LIVE"
        position={[WORLD.discoveryPos.x, WORLD.discoveryPos.y + 7.1, WORLD.discoveryPos.z]}
        rotation={[0, -0.48, 0]}
        fontSize={1.1}
        font="display"
        color="#f2e4e4"
        edgeColor="#d93844"
        letterSpacing={0.18}
        range={[0.27, 0.31, 0.405, 0.455]}
        scrollStateRef={scrollStateRef}
        lowQuality={lowQuality}
        halfWidth={6.0}
      />
      <SpectralInscription
        text="REAL-TIME DELIVERY & DISPATCH SYSTEM"
        position={[WORLD.discoveryPos.x, WORLD.discoveryPos.y + 6.1, WORLD.discoveryPos.z]}
        rotation={[0, -0.48, 0]}
        fontSize={0.28}
        font="mono"
        color="#e2b9ba"
        edgeColor="#c9333e"
        letterSpacing={0.18}
        range={[0.295, 0.33, 0.405, 0.455]}
        scrollStateRef={scrollStateRef}
        lowQuality={lowQuality}
        halfWidth={5.2}
      />
      <SpectralInscription
        text="CONCURRENCY-SAFE DB LOCKING"
        position={[WORLD.discoveryPos.x - 5.2, WORLD.discoveryPos.y + 3.4, WORLD.discoveryPos.z + 2.8]}
        rotation={[0, -0.35, 0]}
        fontSize={0.24}
        font="mono"
        color="#e8c8c8"
        edgeColor="#d93844"
        letterSpacing={0.14}
        range={[0.32, 0.35, 0.405, 0.445]}
        scrollStateRef={scrollStateRef}
        lowQuality={lowQuality}
        halfWidth={3.6}
      />
      <SpectralInscription
        text="AUTOMATED DISPATCH · HMAC WEBHOOKS"
        position={[WORLD.discoveryPos.x + 4.8, WORLD.discoveryPos.y + 4.0, WORLD.discoveryPos.z - 2.4]}
        rotation={[0, -0.58, 0]}
        fontSize={0.24}
        font="mono"
        color="#e8c8c8"
        edgeColor="#d93844"
        letterSpacing={0.14}
        range={[0.332, 0.362, 0.405, 0.445]}
        scrollStateRef={scrollStateRef}
        lowQuality={lowQuality}
        halfWidth={4.2}
      />
      <SpectralInscription
        text="GITHUB ACTIONS CI/CD · AZURE CLOUD"
        position={[WORLD.discoveryPos.x - 4.4, WORLD.discoveryPos.y + 2.1, WORLD.discoveryPos.z - 3.6]}
        rotation={[0, -0.45, 0]}
        fontSize={0.23}
        font="mono"
        color="#d9b49a"
        edgeColor="#e0894a"
        letterSpacing={0.14}
        range={[0.345, 0.375, 0.405, 0.445]}
        scrollStateRef={scrollStateRef}
        lowQuality={lowQuality}
        halfWidth={4.0}
      />

      {/* Chapter 04 — Gridlock 2.0 (Primary Spatial Acceptance Target) */}
      <SpectralInscription
        text="GRIDLOCK 2.0"
        position={[WORLD.gridlockCityPos.x, WORLD.gridlockCityPos.y + 6.9, WORLD.gridlockCityPos.z]}
        rotation={[0, -0.35, 0]}
        fontSize={1.12}
        font="display"
        color="#f2e8d8"
        edgeColor="#e0984c"
        letterSpacing={0.18}
        range={[0.425, 0.465, 0.565, 0.615]}
        scrollStateRef={scrollStateRef}
        lowQuality={lowQuality}
        halfWidth={6.0}
      />
      <SpectralInscription
        text="EVENT-DRIVEN CONGESTION"
        position={[WORLD.gridlockCityPos.x, WORLD.gridlockCityPos.y + 5.85, WORLD.gridlockCityPos.z]}
        rotation={[0, -0.35, 0]}
        fontSize={0.3}
        font="mono"
        color="#e6cfa8"
        edgeColor="#d9964e"
        letterSpacing={0.2}
        range={[0.445, 0.485, 0.565, 0.615]}
        scrollStateRef={scrollStateRef}
        lowQuality={lowQuality}
        halfWidth={4.6}
      />
      <SpectralInscription
        text="CATBOOST"
        position={[WORLD.gridlockCityPos.x - 6.2, WORLD.gridlockCityPos.y + 3.8, WORLD.gridlockCityPos.z + 3.8]}
        rotation={[0, -0.25, 0]}
        fontSize={0.28}
        font="mono"
        color="#f0d9b5"
        edgeColor="#e0984c"
        letterSpacing={0.22}
        range={[0.47, 0.5, 0.565, 0.605]}
        scrollStateRef={scrollStateRef}
        lowQuality={lowQuality}
        halfWidth={2.4}
      />
      <SpectralInscription
        text="TRAFFIC INTELLIGENCE"
        position={[WORLD.gridlockCityPos.x + 5.4, WORLD.gridlockCityPos.y + 4.3, WORLD.gridlockCityPos.z - 2.6]}
        rotation={[0, -0.45, 0]}
        fontSize={0.25}
        font="mono"
        color="#e6cfa8"
        edgeColor="#d9964e"
        letterSpacing={0.16}
        range={[0.482, 0.512, 0.565, 0.605]}
        scrollStateRef={scrollStateRef}
        lowQuality={lowQuality}
        halfWidth={3.4}
      />
      <SpectralInscription
        text="EVENT-DRIVEN ANALYSIS"
        position={[WORLD.gridlockCityPos.x - 5.6, WORLD.gridlockCityPos.y + 2.3, WORLD.gridlockCityPos.z - 4.2]}
        rotation={[0, -0.3, 0]}
        fontSize={0.24}
        font="mono"
        color="#dfd3be"
        edgeColor="#d9964e"
        letterSpacing={0.15}
        range={[0.495, 0.525, 0.565, 0.605]}
        scrollStateRef={scrollStateRef}
        lowQuality={lowQuality}
        halfWidth={3.6}
      />
      <SpectralInscription
        text="CHRONOLOGICAL EVALUATION"
        position={[WORLD.gridlockCityPos.x + 4.6, WORLD.gridlockCityPos.y + 2.1, WORLD.gridlockCityPos.z + 5.0]}
        rotation={[0, -0.4, 0]}
        fontSize={0.24}
        font="mono"
        color="#dfd3be"
        edgeColor="#d9964e"
        letterSpacing={0.15}
        range={[0.508, 0.538, 0.565, 0.605]}
        scrollStateRef={scrollStateRef}
        lowQuality={lowQuality}
        halfWidth={3.8}
      />

      {/* Chapter 05 — Ghost Protocol (SIH 2026) */}
      <SpectralInscription
        text="GHOST PROTOCOL"
        position={[WORLD.mausoleumPos.x + 2.4, WORLD.mausoleumPos.y + 9.1, WORLD.mausoleumPos.z + 6.5]}
        rotation={[0, 0.46, 0]}
        fontSize={1.12}
        font="display"
        color="#edf0f5"
        edgeColor="#cfd6e2"
        letterSpacing={0.2}
        range={[0.585, 0.625, 0.725, 0.775]}
        scrollStateRef={scrollStateRef}
        lowQuality={lowQuality}
        halfWidth={6.8}
      />
      <SpectralInscription
        text="SIH 2026 · CYBERSECURITY INTELLIGENCE"
        position={[WORLD.mausoleumPos.x + 2.4, WORLD.mausoleumPos.y + 8.0, WORLD.mausoleumPos.z + 6.5]}
        rotation={[0, 0.46, 0]}
        fontSize={0.27}
        font="mono"
        color="#cbd2dc"
        edgeColor="#c93640"
        letterSpacing={0.18}
        range={[0.605, 0.645, 0.725, 0.775]}
        scrollStateRef={scrollStateRef}
        lowQuality={lowQuality}
        halfWidth={5.2}
      />
      <SpectralInscription
        text="PCAP · NETFLOW · CSV NORMALIZATION"
        position={[WORLD.mausoleumPos.x - 4.2, WORLD.mausoleumPos.y + 4.8, WORLD.mausoleumPos.z + 9.5]}
        rotation={[0, 0.38, 0]}
        fontSize={0.23}
        font="mono"
        color="#d7dde6"
        edgeColor="#cfd6e2"
        letterSpacing={0.14}
        range={[0.635, 0.665, 0.725, 0.765]}
        scrollStateRef={scrollStateRef}
        lowQuality={lowQuality}
        halfWidth={4.2}
      />
      <SpectralInscription
        text="TEMPORAL WINDOWS · HOST GRAPH"
        position={[WORLD.mausoleumPos.x + 8.2, WORLD.mausoleumPos.y + 5.2, WORLD.mausoleumPos.z + 6.2]}
        rotation={[0, 0.52, 0]}
        fontSize={0.23}
        font="mono"
        color="#e2b9bd"
        edgeColor="#c93640"
        letterSpacing={0.14}
        range={[0.652, 0.682, 0.725, 0.765]}
        scrollStateRef={scrollStateRef}
        lowQuality={lowQuality}
        halfWidth={4.0}
      />

      {/* Chapter 06 — Local Code AI */}
      <SpectralInscription
        text="LOCAL CODE AI"
        position={[WORLD.monolithPos.x, WORLD.monolithPos.y + 9.4, WORLD.monolithPos.z]}
        rotation={[0, -0.35, 0]}
        fontSize={1.06}
        font="display"
        color="#f4ebd8"
        edgeColor="#d8b46c"
        letterSpacing={0.18}
        range={[0.745, 0.785, 0.872, 0.915]}
        scrollStateRef={scrollStateRef}
        lowQuality={lowQuality}
        halfWidth={6.2}
      />
      <SpectralInscription
        text="OFFLINE AI CODING ASSISTANT"
        position={[WORLD.monolithPos.x, WORLD.monolithPos.y + 8.45, WORLD.monolithPos.z]}
        rotation={[0, -0.35, 0]}
        fontSize={0.26}
        font="mono"
        color="#e2d1aa"
        edgeColor="#d8b46c"
        letterSpacing={0.18}
        range={[0.765, 0.8, 0.872, 0.915]}
        scrollStateRef={scrollStateRef}
        lowQuality={lowQuality}
        halfWidth={4.8}
      />
      <SpectralInscription
        text="LOCAL GGUF · QWEN2.5-CODER"
        position={[WORLD.monolithPos.x - 4.8, WORLD.monolithPos.y + 5.2, WORLD.monolithPos.z + 2.4]}
        rotation={[0, -0.25, 0]}
        fontSize={0.23}
        font="mono"
        color="#ece2ca"
        edgeColor="#d8b46c"
        letterSpacing={0.14}
        range={[0.79, 0.82, 0.872, 0.905]}
        scrollStateRef={scrollStateRef}
        lowQuality={lowQuality}
        halfWidth={3.8}
      />
      <SpectralInscription
        text="VULKAN GPU · CPU FALLBACK"
        position={[WORLD.monolithPos.x + 4.6, WORLD.monolithPos.y + 4.4, WORLD.monolithPos.z - 2.2]}
        rotation={[0, -0.45, 0]}
        fontSize={0.23}
        font="mono"
        color="#ece2ca"
        edgeColor="#d8b46c"
        letterSpacing={0.14}
        range={[0.805, 0.835, 0.872, 0.905]}
        scrollStateRef={scrollStateRef}
        lowQuality={lowQuality}
        halfWidth={3.8}
      />

      {/* Chapter 07 — The Architect */}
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
