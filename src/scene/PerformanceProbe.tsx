import { useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import type { QualityTier } from '../hooks/useDeviceTier';

export interface RSPerfSnapshot {
  avgFps: number;
  low1Fps: number;
  frameTimeMs: number;
  p95FrameTimeMs: number;
  p99FrameTimeMs: number;
  drawCalls: number;
  triangles: number;
  geometries: number;
  textures: number;
  jsHeapMB: number | null;
  dpr: number;
  tier: QualityTier;
}

declare global {
  interface Window {
    __RS_PERF__?: RSPerfSnapshot;
  }
}

interface PerformanceProbeProps {
  tier: QualityTier;
  isAutoMode: boolean;
  minDpr: number;
  maxDpr: number;
  onAutoDowngrade: (newTier: QualityTier) => void;
  onDprChange: (dpr: number) => void;
}

const RING_SIZE = 180; // ~3s of frames at 60 FPS for stable avg & 1% low measurements

/**
 * Zero-UI frame-pacing profiler measuring avg FPS, 1% low FPS, p99 frame time,
 * draw calls, triangles, geometries, and textures via gl.info.
 * Implements adaptive DPR with hysteresis + cooldown so resolution never oscillates.
 */
export function PerformanceProbe({
  tier,
  isAutoMode,
  minDpr,
  maxDpr,
  onAutoDowngrade,
  onDprChange,
}: PerformanceProbeProps) {
  const { gl } = useThree();
  const ringRef = useRef<Float32Array>(new Float32Array(RING_SIZE));
  const sortedRef = useRef<Float32Array>(new Float32Array(RING_SIZE));
  const stateRef = useRef({
    idx: 0,
    filled: 0,
    elapsed: 0,
    lowStreak: 0,
    highStreak: 0,
    cooldown: 3.0,
    downgraded: false,
    currentDpr: Math.min(maxDpr, Math.max(minDpr, typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1)),
  });

  useFrame((_, rawDt) => {
    const dtMs = Math.min(250, Math.max(0.5, rawDt * 1000));
    const s = stateRef.current;

    ringRef.current[s.idx] = dtMs;
    s.idx = (s.idx + 1) % RING_SIZE;
    if (s.filled < RING_SIZE) s.filled += 1;
    s.elapsed += rawDt;
    if (s.cooldown > 0) s.cooldown -= rawDt;

    // Publish telemetry at ~1.25 Hz (zero hot-loop overhead)
    if (s.elapsed < 0.8) return;
    s.elapsed = 0;

    const count = s.filled;
    if (count < 8) return;

    let sum = 0;
    for (let i = 0; i < count; i++) {
      const v = ringRef.current[i];
      sortedRef.current[i] = v;
      sum += v;
    }
    const avgMs = sum / count;
    const avgFps = Math.round(1000 / Math.max(1, avgMs));

    // Sort only the populated slice for true 1% low / p99 frame time
    const view = sortedRef.current.subarray(0, count);
    view.sort();
    const p95Idx = Math.min(count - 1, Math.floor(count * 0.95));
    const p99Idx = Math.min(count - 1, Math.floor(count * 0.99));
    const p95Ms = view[p95Idx];
    const p99Ms = view[p99Idx];
    const low1Fps = Math.max(1, Math.round(1000 / Math.max(1, p99Ms)));

    const info = gl.info;
    const perfMem = (performance as unknown as { memory?: { usedJSHeapSize?: number } }).memory;
    const jsHeapMB =
      perfMem && typeof perfMem.usedJSHeapSize === 'number'
        ? +(perfMem.usedJSHeapSize / 1048576).toFixed(1)
        : null;

    window.__RS_PERF__ = {
      avgFps,
      low1Fps,
      frameTimeMs: +avgMs.toFixed(2),
      p95FrameTimeMs: +p95Ms.toFixed(2),
      p99FrameTimeMs: +p99Ms.toFixed(2),
      drawCalls: info.render.calls,
      triangles: info.render.triangles,
      geometries: info.memory.geometries,
      textures: info.memory.textures,
      jsHeapMB,
      dpr: +s.currentDpr.toFixed(2),
      tier,
    };

    // Hysteresis-gated adaptive DPR (prevents rapid resolution oscillation!)
    if (s.cooldown <= 0) {
      if (avgFps < 34 || low1Fps < 20) {
        s.lowStreak += 1;
        s.highStreak = 0;
      } else if (avgFps > 56 && low1Fps > 38) {
        s.highStreak += 1;
        s.lowStreak = 0;
      } else {
        s.lowStreak = 0;
        s.highStreak = 0;
      }

      if (s.lowStreak >= 4) {
        s.lowStreak = 0;
        const nextDpr = Math.max(minDpr, +(s.currentDpr - 0.15).toFixed(2));
        if (nextDpr < s.currentDpr - 0.01) {
          s.currentDpr = nextDpr;
          s.cooldown = 4.5;
          onDprChange(nextDpr);
        } else if (isAutoMode && !s.downgraded && avgFps < 28) {
          s.downgraded = true;
          s.cooldown = 6.0;
          if (tier === 'cinematic') onAutoDowngrade('balanced');
          else if (tier === 'balanced') onAutoDowngrade('low');
        }
      } else if (s.highStreak >= 6) {
        s.highStreak = 0;
        const nextDpr = Math.min(maxDpr, +(s.currentDpr + 0.1).toFixed(2));
        if (nextDpr > s.currentDpr + 0.01) {
          s.currentDpr = nextDpr;
          s.cooldown = 6.0;
          onDprChange(nextDpr);
        }
      }
    }
  });

  return null;
}
