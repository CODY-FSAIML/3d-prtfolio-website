import { useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import type { QualityTier } from '../hooks/useDeviceTier';

export interface NocturnePerfSnapshot {
  fps: number;
  frameTimeMs: number;
  drawCalls: number;
  triangles: number;
  geometries: number;
  textures: number;
  tier: QualityTier;
}

declare global {
  interface Window {
    __NOCTURNE_PERF__?: NocturnePerfSnapshot;
  }
}

interface PerformanceProbeProps {
  tier: QualityTier;
  isAutoMode: boolean;
  onAutoDowngrade: (newTier: QualityTier) => void;
}

/**
 * Lightweight zero-UI telemetry probe measuring real WebGL draw calls,
 * triangle counts, FPS, frame time, geometries & textures via gl.info.
 * Automatically steps down quality once if sustained frame time lags
 * while in Auto mode (respects manual user overrides).
 */
export function PerformanceProbe({
  tier,
  isAutoMode,
  onAutoDowngrade,
}: PerformanceProbeProps) {
  const { gl } = useThree();
  const sampleAccRef = useRef({ frames: 0, elapsed: 0, slowStreak: 0, downgraded: false });

  useFrame((_, dt) => {
    const acc = sampleAccRef.current;
    acc.frames += 1;
    acc.elapsed += dt;

    // Sample cleanly every 0.75s to keep overhead essentially zero
    if (acc.elapsed < 0.75) return;

    const fps = Math.round(acc.frames / acc.elapsed);
    const frameTimeMs = +((acc.elapsed / acc.frames) * 1000).toFixed(2);
    const info = gl.info;

    window.__NOCTURNE_PERF__ = {
      fps,
      frameTimeMs,
      drawCalls: info.render.calls,
      triangles: info.render.triangles,
      geometries: info.memory.geometries,
      textures: info.memory.textures,
      tier,
    };

    if (isAutoMode && !acc.downgraded) {
      if (fps < 26) {
        acc.slowStreak += 1;
        if (acc.slowStreak >= 3) {
          acc.downgraded = true;
          if (tier === 'cinematic') onAutoDowngrade('balanced');
          else if (tier === 'balanced') onAutoDowngrade('low');
        }
      } else {
        acc.slowStreak = 0;
      }
    }

    acc.frames = 0;
    acc.elapsed = 0;
  });

  return null;
}
