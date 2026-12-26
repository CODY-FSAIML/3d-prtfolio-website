import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import * as THREE from 'three';
import { CHAPTERS } from './config/sceneConfig';
import { AmbientAudioEngine } from './audio/AmbientAudioEngine';
import { ErrorBoundary } from './components/ErrorBoundary';
import { FinalIdentityReveal } from './components/FinalIdentityReveal';
import { IdentityBeat } from './components/IdentityBeat';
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
  const [adaptiveDpr, setAdaptiveDpr] = useState<number | null>(null);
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
  const [uiProgress, setUiProgress] = useState(0);

  const handleReady = useCallback(() => setSceneReady(true), []);
  const handleScrolledChange = useCallback((scrolled: boolean) => setHasScrolled(scrolled), []);
  const handleAutoDowngrade = useCallback((tier: QualityTier) => setAutoTier(tier), []);
  const handleDprChange = useCallback((dpr: number) => setAdaptiveDpr(dpr), []);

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

  useEffect(() => {
    audioRef.current = new AmbientAudioEngine();
    return () => {
      audioRef.current?.dispose();
      audioRef.current = null;
    };
  }, []);

  // Low-frequency UI/audio sync (~7 Hz) — zero React re-renders inside useFrame!
  useEffect(() => {
    const start = performance.now();
    const id = window.setInterval(() => {
      const s = scrollStateRef.current;
      const p = s.smoothProgress;
      setUiProgress((prev) => (Math.abs(p - prev) > 0.004 ? p : prev));
      const found = CHAPTERS.findIndex((c) => p >= c.start && p <= c.end);
      if (found >= 0) setActiveChapterIdx(found);
      audioRef.current?.update(p, s.velocity, (performance.now() - start) / 1000);
    }, 140);
    return () => window.clearInterval(id);
  }, [scrollStateRef]);

  const handleToggleAudio = async () => {
    if (!audioRef.current) return;
    const enabled = await audioRef.current.toggle();
    setAudioOn(enabled);
  };

  const handleEnterWorld = () => {
    scrollStateRef.current.introProgress = 1;
    if (veilRef.current) {
      veilRef.current.style.opacity = '0';
      veilRef.current.style.display = 'none';
    }
    const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
    window.scrollTo({
      top: Math.round(maxScroll * 0.075),
      behavior: 'smooth',
    });
  };

  const handleSkipExperience = () => {
    scrollStateRef.current.introProgress = 1;
    if (veilRef.current) {
      veilRef.current.style.opacity = '0';
      veilRef.current.style.display = 'none';
    }
    const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
    window.scrollTo({
      top: Math.round(maxScroll * 0.96),
      behavior: 'smooth',
    });
  };

  const handleReplay = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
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
    const next = order[(order.indexOf(qualityMode) + 1) % order.length];
    setAdaptiveDpr(null); // reset adaptive DPR when user picks a preset manually
    setQualityMode(next);
  };

  if (!hasWebGL) {
    return <ReducedExperience reason="no-webgl" />;
  }

  if (prefersReduced && !force3D) {
    return <ReducedExperience reason="reduced-motion" onEnter3D={() => setForce3D(true)} />;
  }

  const chapter = CHAPTERS[activeChapterIdx] || CHAPTERS[0];
  const resolvedDpr: [number, number] | number =
    adaptiveDpr !== null ? adaptiveDpr : profile.dpr;
  const showFinale = sceneReady && uiProgress >= 0.915;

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
            dpr={resolvedDpr}
            camera={{
              fov: profile.isMobile ? 48 : 39,
              near: 0.15,
              far: 540,
              position: [2.25, 1.05, 22.45],
            }}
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
              onDprChange={handleDprChange}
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

      {/* Persistent minimal RS. monogram */}
      {sceneReady && (
        <button
          type="button"
          className="rs-monogram"
          onClick={handleReplay}
          title="Ravi Sankar — Return to top"
          aria-label="Ravi Sankar — Return to top"
        >
          RS<span className="monogram-dot">.</span>
        </button>
      )}

      {/* Opening personal branding reveal */}
      <OpeningTitle
        visible={sceneReady && !hasScrolled}
        onEnter={handleEnterWorld}
        onSkip={handleSkipExperience}
      />

      {/* Four dimensions of identity woven subtly across the journey */}
      {sceneReady && hasScrolled && !showFinale && <IdentityBeat progress={uiProgress} />}

      {/* Final destination personal identity reveal */}
      <FinalIdentityReveal visible={showFinale} onReplay={handleReplay} />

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
      {sceneReady && hasScrolled && !showFinale && (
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
            {qualityMode === 'auto'
              ? `AUTO · ${profile.tier.toUpperCase()}`
              : qualityMode.toUpperCase()}
          </button>
          <span className="whisper-sep" aria-hidden="true">
            /
          </span>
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
