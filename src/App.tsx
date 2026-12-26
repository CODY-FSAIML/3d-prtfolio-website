import storyContent from './data/storyContent.json';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import * as THREE from 'three';
import { CHAPTERS } from './config/sceneConfig';
import { PROJECTS, SKILL_GROUPS, STORY_IDENTITY, type ProjectSpec } from './data/projects';
import { AmbientAudioEngine } from './audio/AmbientAudioEngine';
import { ErrorBoundary } from './components/ErrorBoundary';
import { FinalIdentityReveal } from './components/FinalIdentityReveal';
import { LoadingScreen } from './components/LoadingScreen';
import { OpeningTitle } from './components/OpeningTitle';
import { ProjectBar } from './components/ProjectBar';
import { ProjectOverlay } from './components/ProjectOverlay';
import { QuickNav } from './components/QuickNav';
import { ReducedExperience } from './components/ReducedExperience';
import { useDeviceTier } from './hooks/useDeviceTier';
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

  const profile = useDeviceTier();
  const [adaptiveDpr, setAdaptiveDpr] = useState<number>(profile.dpr[1]);

  const trackRef = useRef<HTMLDivElement>(null);
  const progressRailRef = useRef<HTMLDivElement>(null);
  const veilRef = useRef<HTMLDivElement>(null);
  const audioRef = useRef<AmbientAudioEngine | null>(null);

  const [preparation, setPreparation] = useState(0);
  const [sceneReady, setSceneReady] = useState(false);
  const [hasScrolled, setHasScrolled] = useState(false);
  const [audioOn, setAudioOn] = useState(AmbientAudioEngine.wantsSound);
  const [contextLost, setContextLost] = useState(false);
  const [activeChapterIdx, setActiveChapterIdx] = useState(0);
  const [uiProgress, setUiProgress] = useState(0);
  const [modalProject, setModalProject] = useState<ProjectSpec | null>(null);
  const [openContactModal, setOpenContactModal] = useState(false);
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
  const handleDprChange = useCallback((dpr: number) => setAdaptiveDpr(dpr), []);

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

  useEffect(() => {
    const engine = audioRef.current;
    if (!engine || !sceneReady || !audioOn) return;
    const start = () => void engine.enable();
    start();
    window.addEventListener('click', start);
    window.addEventListener('keydown', start);
    window.addEventListener('touchend', start);
    document.addEventListener('visibilitychange', start);
    return () => {
      window.removeEventListener('click', start);
      window.removeEventListener('keydown', start);
      window.removeEventListener('touchend', start);
      document.removeEventListener('visibilitychange', start);
    };
  }, [sceneReady, audioOn]);

  // Low-frequency UI/audio sync (~7 Hz) — zero React re-renders inside useFrame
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

  const handleToggleAudio = (event: React.MouseEvent) => {
    event.stopPropagation();
    if (audioOn) audioRef.current?.disable();
    else void audioRef.current?.enable();
    setAudioOn(!audioOn);
  };

  if (!hasWebGL) {
    return <ReducedExperience reason="no-webgl" />;
  }

  if (prefersReduced && !force3D) {
    return <ReducedExperience reason="reduced-motion" onEnter3D={() => setForce3D(true)} />;
  }

  const chapter = CHAPTERS[activeChapterIdx] || CHAPTERS[0];
  const showFinale = sceneReady && uiProgress >= 0.941;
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
            shadows={false}
            dpr={adaptiveDpr}
            camera={{
              fov: profile.isMobile ? 50 : 40,
              near: 0.15,
              far: 540,
              position: [2.25, 1.05, 22.45],
            }}
            gl={{
              antialias: true,
              powerPreference: 'default',
              toneMapping: THREE.ACESFilmicToneMapping,
              toneMappingExposure: 1.08,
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
              onPreparation={setPreparation}
              profile={profile}
              onDprChange={handleDprChange}
              scrollStateRef={scrollStateRef}
            />
          </Canvas>
        )}
      </div>

      {/* Opening darkness veil */}
      <div ref={veilRef} className="opening-veil" aria-hidden="true" />

      {/* Minimal preloader overlay */}
      <LoadingScreen preparation={preparation} onReady={handleReady} />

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
        onEnter={() => jumpToProgress(0.1)}
      />

      {/* Unboxed floating spatial controls paired with 3D PNG project inscriptions */}
      {activeScrollProject && (
        <ProjectBar
          key={activeScrollProject.id}
          project={activeScrollProject}
          onExplore={(proj) => setModalProject(proj)}
          onContinue={(nextP) => jumpToProgress(nextP)}
        />
      )}

      {/* Optional deep technical architecture modal */}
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

      {/* Final Chapter About Me HTML/CSS overlay above the 3D portal background */}
      <FinalIdentityReveal
        visible={showFinale && !modalProject}
        onContact={() => setOpenContactModal(true)}
        onReplay={() => jumpToProgress(0)}
      />

      {openContactModal && (
        <div className="nav-drawer" role="dialog" aria-label="Contact V. V. S. Ravi Sankar">
          <div className="nav-drawer-head">
            <span>Let&apos;s Build Something Extraordinary</span>
            <button type="button" onClick={() => setOpenContactModal(false)} aria-label="Close">
              ×
            </button>
          </div>
          <p className="nav-contact-copy">
            <strong>V. V. S. Ravi Sankar</strong> — B.Tech Computer Science and Engineering (2023–2027).
            Available for freelance projects, software engineering internships and development opportunities.
          </p>
          <div className="nav-contact-links">
            <a href="https://github.com/CODY-FSAIML" target="_blank" rel="noopener noreferrer">
              GitHub · CODY-FSAIML ↗
            </a>
            <a href="https://leetcode.com/u/kaju__katli/" target="_blank" rel="noopener noreferrer">
              LeetCode · kaju__katli ↗
            </a>
            <a href="https://github.com/CODY-FSAIML/Tomato-delivery-system" target="_blank" rel="noopener noreferrer">
              Tomato Live Repository ↗
            </a>
            <a href="https://github.com/The-Rebelions/Rebelions_resolve" target="_blank" rel="noopener noreferrer">
              Local Code AI Repository ↗
            </a>
          </div>
          <p className="nav-contact-note">
            Direct LinkedIn, professional email and downloadable resume links will be added once supplied.
          </p>
        </div>
      )}

      {/* Minimal chapter progress indicator (01..07) */}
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
              jumpToProgress(PROJECTS.find(p => p.id === c.projectId)?.jumpProgress ?? c.start + 0.025);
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

      {/* Single discreet sound toggle (all graphics quality modes removed) */}
      {sceneReady && (
        <div className="corner-controls">
          <button
            type="button"
            className={`whisper-btn${audioOn ? ' is-on' : ''}`}
            onClick={handleToggleAudio}
            aria-pressed={audioOn}
            title="Toggle sound"
          >
            {audioOn ? 'SOUND ON' : 'SOUND OFF'}
          </button>
        </div>
      )}

      {/* Semantic HTML representation for screen readers & SEO alongside 3D PNGs */}
      <section className="sr-only" aria-label="Portfolio Content Summary">
        <h1>{STORY_IDENTITY.fullName} — {STORY_IDENTITY.tagline}</h1>
        <p>{STORY_IDENTITY.role}. {STORY_IDENTITY.education}. {STORY_IDENTITY.bio}</p>
        <h2>Technical Skills</h2>
        {storyContent.skills.map(group => <p key={group.id}>{group.lines.join(", ")}</p>)}
        <ul>
          {SKILL_GROUPS.map((g) => (
            <li key={g.title}>{g.title}: {g.items.join(', ')}</li>
          ))}
        </ul>
        <h2>Engineering Projects</h2>
        {PROJECTS.map((p) => (
          <article key={p.id}>
            <h3>{p.name} — {p.subtitle}</h3>
            <p>{p.description}</p>
            <p>{p.discoveryHighlights.join(", ")}</p>
            <ul>
              {p.highlights.map((h, i) => <li key={i}>{h}</li>)}
            </ul>
            <a href={p.githubUrl}>View Source Code</a>
            {p.liveUrl && <a href={p.liveUrl}>Launch Live Application</a>}
          </article>
        ))}
      </section>

      {/* Extended scroll track */}
      <div ref={trackRef} className="scroll-track" aria-hidden="true" />
    </ErrorBoundary>
  );
}

export default App;
