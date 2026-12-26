import { useMemo } from 'react';

export interface DeviceProfile {
  tier: 'high' | 'medium' | 'low';
  isMobile: boolean;
  dpr: [number, number];
  shadowMapSize: number;
  treeCount: number;
  tombstoneCount: number;
  fogCardCount: number;
  emberCount: number;
  dustCount: number;
  enablePostProcessing: boolean;
  enableNoise: boolean;
  enableShadows: boolean;
  anisotropy: number;
}

export function useDeviceTier(): DeviceProfile {
  return useMemo(() => {
    const isMobile =
      typeof window !== 'undefined' &&
      (window.innerWidth <= 820 || /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent));
    const cores = typeof navigator !== 'undefined' ? navigator.hardwareConcurrency || 4 : 4;
    const mem = typeof navigator !== 'undefined' ? (navigator as { deviceMemory?: number }).deviceMemory || 8 : 8;

    if (isMobile || cores <= 4 || mem <= 4) {
      return {
        tier: 'low',
        isMobile,
        dpr: [1, 1.35],
        shadowMapSize: 1024,
        treeCount: 72,
        tombstoneCount: 42,
        fogCardCount: 22,
        emberCount: 65,
        dustCount: 160,
        enablePostProcessing: true,
        enableNoise: false,
        enableShadows: true,
        anisotropy: 2,
      };
    }

    if (cores >= 8 && mem >= 8 && !isMobile) {
      return {
        tier: 'high',
        isMobile: false,
        dpr: [1, 1.75],
        shadowMapSize: 2048,
        treeCount: 148,
        tombstoneCount: 76,
        fogCardCount: 38,
        emberCount: 130,
        dustCount: 320,
        enablePostProcessing: true,
        enableNoise: true,
        enableShadows: true,
        anisotropy: 8,
      };
    }

    return {
      tier: 'medium',
      isMobile: false,
      dpr: [1, 1.5],
      shadowMapSize: 1024,
      treeCount: 108,
      tombstoneCount: 58,
      fogCardCount: 30,
      emberCount: 95,
      dustCount: 240,
      enablePostProcessing: true,
      enableNoise: false,
      enableShadows: true,
      anisotropy: 4,
    };
  }, []);
}
