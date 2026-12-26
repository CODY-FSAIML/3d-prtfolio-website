import { useCallback, useEffect, useRef, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import * as THREE from 'three';
import { CHAPTERS } from './config/sceneConfig';
import { ErrorBoundary } from './components/ErrorBoundary';
import { LoadingScreen } from './components/LoadingScreen';
import { ScrollCue } from './components/ScrollCue';
import { useDeviceTier, type QualityMode } from './hooks/useDeviceTier';
import { useScrollTimeline } from './hooks/useScrollTimeline';
import { Experience } from './scene/Experience';

export function App() {
  const [qualityMode, setQualityMode] = useState<QualityMode>('auto');
  const profile = useDeviceTier(qualityMode);
  const trackRef = useRef<HTMLDivElement>(null);
  const progressRailRef = useRef<HTMLDivElement>(null);
  const veilRef = useRef<HTMLDivElement>(null);
  const [sceneReady, setSceneReady] = useState(false);
  const [hasScrolled, setHasScrolled] = useState(false);
  const [contextLost, setContextLost] = useState(false);
  const [activeChapterIdx, setActiveChapterIdx] = useState(0);

  const handleReady = useCallback(() => setSceneReady(true), []);
  const handleScrolledChange = useCallback((scrolled: boolean) => setHasScrolled(scrolled), []);

  const scrollStateRef = useScrollTimeline(
    sceneReady,
    trackRef,
    progressRailRef,
    veilRef,
    handleScrolledChange
  );

  // Low-frequency polling (8 Hz) to update subtle fading chapter intertitle without per-frame React renders
  useEffect(() => {
    const id = window.setInterval(() => {
      const p = scrollStateRef.current.smoothProgress;
      const found = CHAPTERS.findIndex((c) => p >= c.start && p <= c.end);
      if (found >= 0) setActiveChapterIdx(found);
    }, 140);
    return () => window.clearInterval(id);
  }, [scrollStateRef]);

  const cycleQuality = () => {
    const order: QualityMode[] = ['auto', 'high', 'medium', 'low'];
    const next = order[(order.indexOf(qualityMode) + 1) % order.length];
    setQualityMode(next);
  };

  const chapter = CHAPTERS[activeChapterIdx] || CHAPTERS[0];

  return (
    <ErrorBoundary>
      <div className="canvas-stage">
        {contextLost ? (
          <div className="error-fallback">
            <h1>Display Context Lost</h1>
            <p>WebGL paused by the browser. Reload the page to restore the experience.</p>
          </div>
        ) : (
          <Canvas
            shadows={profile.enableShadows}
            dpr={profile.dpr}
            camera={{ fov: profile.isMobile ? 48 : 38, near: 0.15, far: 540, position: [2.1, 1.1, 22.3] }}
            gl={{
              antialias: true,
              powerPreference: 'high-performance',
              toneMapping: THREE.ACESFilmicToneMapping,
              toneMappingExposure: 1.04,
            }}
            onCreated={({ gl }) => {
              const canvas = gl.domElement;
              const onLost = (e: Event) => {
                e.preventDefault();
                setContextLost(true);
              };
              const onRestored = () => setContextLost(false);
              canvas.addEventListener('webglcontextlost', onLost, false);
              canvas.addEventListener('webglcontextrestored', onRestored, false);
            }}
          >
            <Experience profile={profile} scrollStateRef={scrollStateRef} />
          </Canvas>
        )}
      </div>

      {/* Opening darkness curtain lifted by GSAP intro reveal timeline */}
      <div ref={veilRef} className="opening-veil" aria-hidden="true" />

      {/* Minimal preloader overlay */}
      <LoadingScreen onReady={handleReady} />

      {/* Minimal hairline progress rail */}
      <div className="progress-rail" aria-hidden="true">
        <div ref={progressRailRef} className="progress-rail-fill" />
      </div>

      {/* Whisper-thin diegetic chapter intertitle (no cards, no portfolio UI) */}
      {sceneReady && hasScrolled && (
        <div className="chapter-whisper" key={chapter.id} aria-hidden="true">
          <span className="chapter-roman">{chapter.roman}</span>
          <span className="chapter-title">{chapter.title}</span>
        </div>
      )}

      {/* Subtle adjustable graphics quality whisper for GTX 1650 / low-end tuning */}
      {sceneReady && (
        <button
          type="button"
          className="quality-whisper"
          onClick={cycleQuality}
          title="Adjust rendering quality"
        >
          {qualityMode === 'auto' ? `AUTO · ${profile.tier.toUpperCase()}` : qualityMode.toUpperCase()}
        </button>
      )}

      {/* Subtle scroll cue */}
      <ScrollCue hidden={!sceneReady || hasScrolled} />

      {/* Extended invisible scroll track (~60–90s deliberate cinematic scrolling) */}
      <div ref={trackRef} className="scroll-track" aria-hidden="true" />
    </ErrorBoundary>
  );
}

export default App;
