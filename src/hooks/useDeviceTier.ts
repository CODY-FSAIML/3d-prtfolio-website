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
  anisotropy: number;
}

const PRESETS: Record<QualityTier, Omit<DeviceProfile, 'isMobile'>> = {
  // Stable 60 FPS target on capable desktop GPUs
  cinematic: {
    tier: 'cinematic',
    dpr: [1, 1.5],
    shadowMapSize: 2048,
    treeCount: 156,
    tombstoneCount: 82,
    rockCount: 92,
    leafCount: 180,
    fogCardCount: 40,
    emberCount: 128,
    dustCount: 250,
    enablePostProcessing: true,
    enableNoise: true,
    enableShadows: true,
    enableForestShadows: false, // Disabled on distant instanced forest to save shadow vertex cost
    anisotropy: 8,
  },
  // Balanced target for GTX 1650 (4 GB VRAM) / 8 GB RAM laptops
  balanced: {
    tier: 'balanced',
    dpr: [1, 1.25],
    shadowMapSize: 1024,
    treeCount: 108,
    tombstoneCount: 54,
    rockCount: 60,
    leafCount: 115,
    fogCardCount: 28,
    emberCount: 86,
    dustCount: 165,
    enablePostProcessing: true,
    enableNoise: false,
    enableShadows: true,
    enableForestShadows: false,
    anisotropy: 4,
  },
  // 30+ FPS lightweight mode for lower-powered GPUs & mobile devices
  low: {
    tier: 'low',
    dpr: [0.85, 1.0],
    shadowMapSize: 512,
    treeCount: 64,
    tombstoneCount: 34,
    rockCount: 36,
    leafCount: 68,
    fogCardCount: 18,
    emberCount: 52,
    dustCount: 96,
    enablePostProcessing: false,
    enableNoise: false,
    enableShadows: false,
    enableForestShadows: false,
    anisotropy: 2,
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

    let tier: QualityTier;
    if (override !== 'auto') {
      tier = override;
    } else if (autoDetectedTier) {
      tier = autoDetectedTier;
    } else {
      const cores = typeof navigator !== 'undefined' ? navigator.hardwareConcurrency || 4 : 4;
      const mem =
        typeof navigator !== 'undefined'
          ? (navigator as { deviceMemory?: number }).deviceMemory || 8
          : 8;
      if (isMobile || cores <= 4 || mem <= 4) {
        tier = 'low';
      } else if (mem <= 8 || cores <= 8) {
        tier = 'balanced';
      } else {
        tier = 'cinematic';
      }
    }

    return {
      ...PRESETS[tier],
      isMobile,
    };
  }, [override, autoDetectedTier]);
}
