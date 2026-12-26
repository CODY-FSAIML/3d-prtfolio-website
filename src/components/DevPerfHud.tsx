import { useEffect, useState } from 'react';
import type { RSPerfSnapshot } from '../scene/PerformanceProbe';

interface DevPerfHudProps {
  chapterLabel: string;
  progress: number;
}

/**
 * Development-only performance diagnostic overlay.
 * Completely tree-shaken / disabled in production builds (`import.meta.env.DEV`).
 */
export function DevPerfHud({ chapterLabel, progress }: DevPerfHudProps) {
  const [snap, setSnap] = useState<RSPerfSnapshot | null>(null);

  useEffect(() => {
    if (!import.meta.env.DEV) return;
    const id = window.setInterval(() => {
      if (window.__RS_PERF__) setSnap({ ...window.__RS_PERF__ });
    }, 500);
    return () => window.clearInterval(id);
  }, []);

  if (!import.meta.env.DEV || !snap) return null;

  return (
    <aside className="dev-perf-hud" aria-label="Development Performance Diagnostics">
      <div>FPS: {snap.avgFps} (1% low {snap.low1Fps})</div>
      <div>Frame: {snap.frameTimeMs}ms (p95 {snap.p95FrameTimeMs}ms)</div>
      <div>Ch: {chapterLabel} ({Math.round(progress * 100)}%)</div>
      <div>Calls: {snap.drawCalls} | Tris: {snap.triangles.toLocaleString()}</div>
      <div>Geo: {snap.geometries} | Tex: {snap.textures} | DPR: {snap.dpr}</div>
      {snap.jsHeapMB !== null && <div>JS Heap: {snap.jsHeapMB} MB</div>}
    </aside>
  );
}
