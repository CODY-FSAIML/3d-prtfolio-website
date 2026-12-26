import { useMemo } from 'react';

export type QualityTier = 'low' | 'balanced' | 'cinematic';
export type QualityMode = 'auto' | QualityTier;

export interface DeviceProfile {
  tier: QualityTier;
  isMobile: boolean;
  dpr: [number, number];
  shadowMapSize: number;
  treeCount: number;
  tombstoneCount: number;
  rockCount: number;
  leafCount: number;
  fogCardCount: number;
  emberCount: number;
  dustCount: number;
  enablePostProcessing: boolean;
  enableNoise: boolean;
  enableShadows: boolean;
  enableForestShadows: boolean;
  enableEnvironment: boolean;
  enableLightning: boolean;
  enableEnergyVeins: boolean;
  useLowLodModels: boolean;
  anisotropy: number;
}

const PRESETS: Record<QualityTier, Omit<DeviceProfile, 'isMobile'>> = {
  /**
   * LOW — Safe Default for ordinary laptops (6 GB RAM, integrated graphics, quad-core CPU).
   * Targets ~720p internal resolution, <100 draw calls, <150k visible triangles,
   * zero FBO postprocessing, zero Environment cubemap pass, zero dynamic shadows.
   */
  low: {
    tier: 'low',
    dpr: [0.75, 0.85],
    shadowMapSize: 512,
    treeCount: 44,
    tombstoneCount: 24,
    rockCount: 24,
    leafCount: 40,
    fogCardCount: 12,
    emberCount: 28,
    dustCount: 48,
    enablePostProcessing: false,
    enableNoise: false,
    enableShadows: false,
    enableForestShadows: false,
    enableEnvironment: false,
    enableLightning: false,
    enableEnergyVeins: false,
    useLowLodModels: true,
    anisotropy: 1,
  },
  /**
   * BALANCED — Optimized cinematic experience for mid-range GPUs.
   */
  balanced: {
    tier: 'balanced',
    dpr: [1, 1.2],
    shadowMapSize: 1024,
    treeCount: 96,
    tombstoneCount: 48,
    rockCount: 52,
    leafCount: 95,
    fogCardCount: 24,
    emberCount: 72,
    dustCount: 130,
    enablePostProcessing: true,
    enableNoise: false,
    enableShadows: true,
    enableForestShadows: false,
    enableEnvironment: true,
    enableLightning: true,
    enableEnergyVeins: true,
    useLowLodModels: false,
    anisotropy: 4,
  },
  /**
   * CINEMATIC — Full quality for capable dedicated desktop GPUs.
   */
  cinematic: {
    tier: 'cinematic',
    dpr: [1, 1.5],
    shadowMapSize: 2048,
    treeCount: 148,
    tombstoneCount: 76,
    rockCount: 84,
    leafCount: 155,
    fogCardCount: 36,
    emberCount: 112,
    dustCount: 210,
    enablePostProcessing: true,
    enableNoise: true,
    enableShadows: true,
    enableForestShadows: false,
    enableEnvironment: true,
    enableLightning: true,
    enableEnergyVeins: true,
    useLowLodModels: false,
    anisotropy: 8,
  },
};

export function useDeviceTier(
  override: QualityMode = 'auto',
  autoDetectedTier?: QualityTier | null
): DeviceProfile {
  return useMemo(() => {
    const isMobile =
      typeof window !== 'undefined' &&
      (window.innerWidth <= 820 || /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent));

    // Safe default: ALWAYS start in LOW on 'auto' rather than assuming hardware from RAM alone
    let tier: QualityTier = 'low';
    if (override !== 'auto') {
      tier = override;
    } else if (autoDetectedTier) {
      tier = autoDetectedTier;
    }

    return {
      ...PRESETS[tier],
      isMobile,
    };
  }, [override, autoDetectedTier]);
}
