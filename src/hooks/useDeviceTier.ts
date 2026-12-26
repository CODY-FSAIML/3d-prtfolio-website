import { useMemo } from 'react';

export interface DeviceProfile {
  isMobile: boolean;
  dpr: [number, number];
  treeCount: number;
  tombstoneCount: number;
  rockCount: number;
  leafCount: number;
  fogCardCount: number;
  emberCount: number;
  dustCount: number;
  anisotropy: number;
}

/**
 * Single universally optimized low-resource rendering profile for all devices
 * (4 GB RAM laptops with integrated graphics & smartphones, targeting stable 30 FPS).
 * Eliminates multiple quality modes and expensive FBO post-processing passes.
 */
export function useDeviceTier(): DeviceProfile {
  return useMemo(() => {
    const isMobile =
      typeof window !== 'undefined' &&
      (window.innerWidth <= 820 || /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent));

    return {
      isMobile,
      // Adaptive 480p–720p internal resolution range
      dpr: isMobile ? [0.65, 0.85] : [0.75, 0.95],
      treeCount: 34,
      tombstoneCount: 14,
      rockCount: 18,
      leafCount: 36,
      fogCardCount: 10,
      emberCount: 18,
      dustCount: 32,
      anisotropy: 2,
    };
  }, []);
}
