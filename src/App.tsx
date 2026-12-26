import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import * as THREE from 'three';
import { CHAPTERS } from './config/sceneConfig';
import { AmbientAudioEngine } from './audio/AmbientAudioEngine';
import { ErrorBoundary } from './components/ErrorBoundary';
import { LoadingScreen } from './components/LoadingScreen';
import { OpeningTitle } from './components/OpeningTitle';
import { ReducedExperience } from './components/ReducedExperience';
import { useDeviceTier, type QualityMode, type QualityTier } from './hooks/useDeviceTier';
import { useScrollTimeline } from './hooks/useScrollTimeline';
import { Experience } from './scene/Experience';

function detectWebGLSupport(): boolean {
  try {
    const c = document.createElement('canvas');
    return !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl')));
  } catch {
    return false;
  }
}

export function App() {
  const hasWebGL = useMemo(() => detectWebGLSupport(), []);
  const prefersReduced = useMemo(
    () =>
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches,
    []
  );
  const [force3D, setForce3D] = useState(false);

  const [qualityMode, setQualityMode] = useState<QualityMode>('auto');
  const [autoTier, setAutoTier] = useState<QualityTier | null>(null);
  const profile = useDeviceTier(qualityMode, autoTier);

  const trackRef = useRef<HTMLDivElement>(null);
  const progressRailRef = useRef<HTMLDivElement>(null);
  const veilRef = useRef<HTMLDivElement>(null);
  const audioRef = useRef<AmbientAudioEngine | null>(null);

  const [sceneReady, setSceneReady] = useState(false);
  const [hasScrolled, setHasScrolled] = useState(false);
  const [audioOn, setAudioOn] = useState(false);
  const [contextLost, setContextLost] = useState(false);
  const [activeChapterIdx, setActiveChapterIdx] = useState(0);

  const handleReady = useCallback(() => setSceneReady(true), []);
  const handleScrolledChange = useCallback((scrolled: boolean) => setHasScrolled(scrolled), []);
  const handleAutoDowngrade = useCallback((tier: QualityTier) => setAutoTier(tier), []);

  const handleLightningFlash = useCallback(() => {
    audioRef.current?.triggerThunder();
  }, []);

  const scrollStateRef = useScrollTimeline(
    sceneReady,
    trackRef,
    progressRailRef,
    veilRef,
    handleScrolledChange
  );

  // Lazy-init audio engine only on demand & dispose cleanly on unmount
  useEffect(() => {
    audioRef.current = new AmbientAudioEngine();
    return () => {
      audioRef.current?.dispose();
      audioRef.current = null;
    };
  }, []);

  // Low-frequency update (~7 Hz) for chapter intertitle & procedural audio modulation
  useEffect(() => {
    const start = performance.now();
    const id = window.setInterval(() => {
      const s = scrollStateRef.current;
      const found = CHAPTERS.findIndex((c) => s.smoothProgress >= c.start && s.smoothProgress <= c.end);
      if (found >= 0) setActiveChapterIdx(found);
      audioRef.current?.update(s.smoothProgress, s.velocity, (performance.now() - start) / 1000);
    }, 140);
    return () => window.clearInterval(id);
  }, [scrollStateRef]);

  const handleToggleAudio = async () => {
    if (!audioRef.current) return;
    const enabled = await audioRef.current.toggle();
    setAudioOn(enabled);
  };

  const handleSkipIntro = () => {
    scrollStateRef.current.introProgress = 1;
    if (veilRef.current) {
      veilRef.current.style.opacity = '0';
      veilRef.current.style.display = 'none';
    }
    // Smoothly glide right past the opening orbit into Chapter I gate reveal
    window.scrollTo({
      top: Math.round(document.documentElement.scrollHeight * 0.068),
      behavior: 'smooth',
    });
  };

  const jumpToChapter = (startProgress: number) => {
    const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
    window.scrollTo({
      top: Math.round(maxScroll * Math.min(0.999, startProgress + 0.015)),
      behavior: 'smooth',
    });
  };

  const cycleQuality = () => {
    const order: QualityMode[] = ['auto', 'low', 'balanced', 'cinematic'];
    setQualityMode(order[(order.indexOf(qualityMode) + 1) % order.length]);
  };

  if (!hasWebGL) {
    return <ReducedExperience reason="no-webgl" />;
  }

  if (prefersReduced && !force3D) {
    return <ReducedExperience reason="reduced-motion" onEnter3D={() => setForce3D(true)} />;
  }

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
              antialias: profile.tier !== 'low',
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
            <Experience
              profile={profile}
              isAutoMode={qualityMode === 'auto'}
              onAutoDowngrade={handleAutoDowngrade}
              onLightningFlash={handleLightningFlash}
              scrollStateRef={scrollStateRef}
            />
          </Canvas>
        )}
      </div>

      {/* Opening darkness veil */}
      <div ref={veilRef} className="opening-veil" aria-hidden="true" />

      {/* Minimal preloader overlay */}
      <LoadingScreen onReady={handleReady} />

      {/* Priority 2 — Opening NOCTURNE title sequence (non-blocking & skippable) */}
      <OpeningTitle visible={sceneReady && !hasScrolled} onSkip={handleSkipIntro} />

      {/* Minimal chapter progress indicator with clickable ticks */}
      <nav className="progress-rail" aria-label="Chapter progress">
        <div ref={progressRailRef} className="progress-rail-fill" />
        {CHAPTERS.map((c, idx) => (
          <button
            key={c.id}
            type="button"
            className={`rail-tick${idx === activeChapterIdx ? ' is-active' : ''}`}
            style={{ top: `${Math.round(c.start * 100)}%` }}
            onClick={() => jumpToChapter(c.start)}
            title={`${c.roman} · ${c.title}`}
            aria-label={`Jump to chapter ${c.roman}: ${c.title}`}
          />
        ))}
      </nav>

      {/* Small cinematic chapter title whisper */}
      {sceneReady && hasScrolled && (
        <div className="chapter-whisper" key={chapter.id} aria-hidden="true">
          <span className="chapter-roman">{chapter.roman}</span>
          <span className="chapter-title">{chapter.title}</span>
        </div>
      )}

      {/* Discreet bottom-left controls: graphics preset & spatial audio toggle */}
      {sceneReady && (
        <div className="corner-controls">
          <button
            type="button"
            className="whisper-btn"
            onClick={cycleQuality}
            title="Cycle graphics preset (Auto / Low / Balanced / Cinematic)"
          >
            {qualityMode === 'auto' ? `AUTO · ${profile.tier.toUpperCase()}` : qualityMode.toUpperCase()}
          </button>
          <span className="whisper-sep" aria-hidden="true">/</span>
          <button
            type="button"
            className={`whisper-btn${audioOn ? ' is-on' : ''}`}
            onClick={handleToggleAudio}
            aria-pressed={audioOn}
            title="Toggle procedural atmospheric audio"
          >
            {audioOn ? 'SOUND ON' : 'SOUND OFF'}
          </button>
        </div>
      )}

      {/* Extended scroll track (~60-90s deliberate cinematic scrolling) */}
      <div ref={trackRef} className="scroll-track" aria-hidden="true" />
    </ErrorBoundary>
  );
}

export default App;
