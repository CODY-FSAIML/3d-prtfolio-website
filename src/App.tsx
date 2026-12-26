import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import * as THREE from 'three';
import { CHAPTERS } from './config/sceneConfig';
import { PROJECTS, type ProjectSpec } from './data/projects';
import { AmbientAudioEngine } from './audio/AmbientAudioEngine';
import { ErrorBoundary } from './components/ErrorBoundary';
import { FinalIdentityReveal } from './components/FinalIdentityReveal';
import { IdentityBeat } from './components/IdentityBeat';
import { LoadingScreen } from './components/LoadingScreen';
import { OpeningTitle } from './components/OpeningTitle';
import { ProjectBar } from './components/ProjectBar';
import { ProjectOverlay } from './components/ProjectOverlay';
import { QuickNav } from './components/QuickNav';
import { ReducedExperience } from './components/ReducedExperience';
import { useDeviceTier, type QualityMode, type QualityTier } from './hooks/useDeviceTier';
import { useScrollTimeline } from './hooks/useScrollTimeline';
import { evaluateMonument, MONUMENT_RANGES } from './scene/monuments/monumentState';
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
  const [modalProject, setModalProject] = useState<ProjectSpec | null>(null);
  const [tabHidden, setTabHidden] = useState(
    typeof document !== 'undefined' ? document.hidden : false
  );

  useEffect(() => {
    const onVis = () => setTabHidden(document.hidden);
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, []);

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

  const jumpToProgress = useCallback((targetP: number) => {
    scrollStateRef.current.introProgress = 1;
    if (veilRef.current) {
      veilRef.current.style.opacity = '0';
      veilRef.current.style.display = 'none';
    }
    const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
    window.scrollTo({
      top: Math.round(maxScroll * Math.max(0, Math.min(1, targetP))),
      behavior: 'smooth',
    });
  }, [scrollStateRef]);

  const handleToggleAudio = async () => {
    if (!audioRef.current) return;
    const enabled = await audioRef.current.toggle();
    setAudioOn(enabled);
  };

  const cycleQuality = () => {
    const order: QualityMode[] = ['auto', 'low', 'balanced', 'cinematic'];
    const next = order[(order.indexOf(qualityMode) + 1) % order.length];
    setAdaptiveDpr(null);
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
  const showFinale = sceneReady && uiProgress >= 0.92;

  // Determine which project overlay is currently active inside its monument exploration state
  const activeScrollProject =
    !modalProject && sceneReady && hasScrolled && !showFinale
      ? PROJECTS.find((proj) => evaluateMonument(uiProgress, MONUMENT_RANGES[proj.id]).uiLevel > 0.35) || null
      : null;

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
            frameloop={tabHidden ? 'never' : 'always'}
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

      {/* Minimal persistent recruiter-friendly navigation */}
      {sceneReady && (
        <QuickNav
          onHome={() => {
            setModalProject(null);
            jumpToProgress(0);
          }}
          onJumpProgress={(p) => {
            setModalProject(null);
            jumpToProgress(p);
          }}
          onSelectProject={(proj) => setModalProject(proj)}
          onSkip={() => {
            setModalProject(null);
            jumpToProgress(0.96);
          }}
        />
      )}

      {/* Opening personal branding reveal */}
      <OpeningTitle
        visible={sceneReady && !hasScrolled && !modalProject}
        onEnter={() => jumpToProgress(0.072)}
      />

      {/* Four dimensions of identity woven during transition beats */}
      {sceneReady && hasScrolled && !showFinale && !activeScrollProject && !modalProject && (
        <IdentityBeat progress={uiProgress} />
      )}

      {/* Unboxed floating spatial controls beneath 3D world-space inscriptions */}
      {activeScrollProject && (
        <ProjectBar
          key={activeScrollProject.id}
          project={activeScrollProject}
          onExplore={(proj) => setModalProject(proj)}
          onContinue={(nextP) => jumpToProgress(nextP)}
        />
      )}

      {/* Recruiter quick-access project brief modal (does not reset scroll!) */}
      {modalProject && (
        <ProjectOverlay
          key={`modal-${modalProject.id}`}
          project={modalProject}
          isModal
          onClose={() => setModalProject(null)}
          onContinue={(nextP) => {
            setModalProject(null);
            jumpToProgress(nextP);
          }}
        />
      )}

      {/* Final destination personal identity reveal */}
      <FinalIdentityReveal
        visible={showFinale && !modalProject}
        onReplay={() => jumpToProgress(0)}
      />

      {/* Minimal chapter progress indicator with clickable ticks (01..07) */}
      <nav className="progress-rail" aria-label="Chapter progress">
        <div ref={progressRailRef} className="progress-rail-fill" />
        {CHAPTERS.map((c, idx) => (
          <button
            key={c.id}
            type="button"
            className={`rail-tick${idx === activeChapterIdx ? ' is-active' : ''}`}
            style={{ top: `${Math.round(c.start * 100)}%` }}
            onClick={() => {
              setModalProject(null);
              jumpToProgress(c.start + 0.025);
            }}
            title={`${c.roman} · ${c.title}`}
            aria-label={`Jump to chapter ${c.roman}: ${c.title}`}
          />
        ))}
      </nav>

      {/* Small cinematic chapter title whisper */}
      {sceneReady && hasScrolled && !showFinale && !activeScrollProject && !modalProject && (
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

      {/* Extended scroll track (~75-100s deliberate 7-chapter exhibition) */}
      <div ref={trackRef} className="scroll-track" aria-hidden="true" />
    </ErrorBoundary>
  );
}

export default App;
