import { useMemo } from 'react';

export type QualityTier = 'high' | 'medium' | 'low';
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
  anisotropy: number;
}

const PRESETS: Record<QualityTier, Omit<DeviceProfile, 'isMobile'>> = {
  // Tuned gracefully for GTX 1650 (4 GB VRAM) / desktop GPUs
  high: {
    tier: 'high',
    dpr: [1, 1.5],
    shadowMapSize: 2048,
    treeCount: 164,
    tombstoneCount: 84,
    rockCount: 95,
    leafCount: 190,
    fogCardCount: 44,
    emberCount: 140,
    dustCount: 280,
    enablePostProcessing: true,
    enableNoise: true,
    enableShadows: true,
    anisotropy: 8,
  },
  // Balanced 60 FPS target for GTX 1650 / 8 GB RAM laptops
  medium: {
    tier: 'medium',
    dpr: [1, 1.25],
    shadowMapSize: 1024,
    treeCount: 112,
    tombstoneCount: 58,
    rockCount: 64,
    leafCount: 120,
    fogCardCount: 30,
    emberCount: 95,
    dustCount: 180,
    enablePostProcessing: true,
    enableNoise: false,
    enableShadows: true,
    anisotropy: 4,
  },
  // Smooth low-VRAM / mobile mode
  low: {
    tier: 'low',
    dpr: [0.85, 1.0],
    shadowMapSize: 512,
    treeCount: 68,
    tombstoneCount: 36,
    rockCount: 38,
    leafCount: 70,
    fogCardCount: 18,
    emberCount: 55,
    dustCount: 100,
    enablePostProcessing: false,
    enableNoise: false,
    enableShadows: false,
    anisotropy: 2,
  },
};

export function useDeviceTier(override: QualityMode = 'auto'): DeviceProfile {
  return useMemo(() => {
    const isMobile =
      typeof window !== 'undefined' &&
      (window.innerWidth <= 820 || /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent));

    let tier: QualityTier;
    if (override !== 'auto') {
      tier = override;
    } else {
      const cores = typeof navigator !== 'undefined' ? navigator.hardwareConcurrency || 4 : 4;
      const mem = typeof navigator !== 'undefined' ? (navigator as { deviceMemory?: number }).deviceMemory || 8 : 8;
      if (isMobile || cores <= 4 || mem <= 4) {
        tier = 'low';
      } else if (mem <= 8 || cores <= 8) {
        // Default 8 GB RAM / GTX 1650 class machines to balanced medium for silky 60 FPS
        tier = 'medium';
      } else {
        tier = 'high';
      }
    }

    return {
      ...PRESETS[tier],
      isMobile,
    };
  }, [override]);
}
