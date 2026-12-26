import { useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';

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
}

declare global {
  interface Window {
    __RS_PERF__?: RSPerfSnapshot;
  }
}

interface PerformanceProbeProps {
  minDpr: number;
  maxDpr: number;
  onDprChange: (dpr: number) => void;
}

const RING_SIZE = 180;

/**
 * Lightweight frame-pacing telemetry probe measuring avg FPS, 1% low FPS,
 * p95/p99 frame time, draw calls, triangles, memory counts & JS heap.
 * Adjusts internal DPR smoothly between 480p–720p with hysteresis cooldowns.
 */
export function PerformanceProbe({ minDpr, maxDpr, onDprChange }: PerformanceProbeProps) {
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
    currentDpr: maxDpr,
  });

  useFrame((_, rawDt) => {
    const dtMs = Math.min(250, Math.max(0.5, rawDt * 1000));
    const s = stateRef.current;

    ringRef.current[s.idx] = dtMs;
    s.idx = (s.idx + 1) % RING_SIZE;
    if (s.filled < RING_SIZE) s.filled += 1;
    s.elapsed += rawDt;
    if (s.cooldown > 0) s.cooldown -= rawDt;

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

    const view = sortedRef.current.subarray(0, count);
    view.sort();
    const p95Ms = view[Math.min(count - 1, Math.floor(count * 0.95))];
    const p99Ms = view[Math.min(count - 1, Math.floor(count * 0.99))];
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
    };

    if (s.cooldown <= 0) {
      if (avgFps < 27 || low1Fps < 18) {
        s.lowStreak += 1;
        s.highStreak = 0;
      } else if (avgFps > 54 && low1Fps > 34) {
        s.highStreak += 1;
        s.lowStreak = 0;
      } else {
        s.lowStreak = 0;
        s.highStreak = 0;
      }

      if (s.lowStreak >= 4) {
        s.lowStreak = 0;
        const nextDpr = Math.max(minDpr, +(s.currentDpr - 0.1).toFixed(2));
        if (nextDpr < s.currentDpr - 0.01) {
          s.currentDpr = nextDpr;
          s.cooldown = 5.0;
          onDprChange(nextDpr);
        }
      } else if (s.highStreak >= 6) {
        s.highStreak = 0;
        const nextDpr = Math.min(maxDpr, +(s.currentDpr + 0.08).toFixed(2));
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
