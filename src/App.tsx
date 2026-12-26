import { useCallback, useRef, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import * as THREE from 'three';
import { ErrorBoundary } from './components/ErrorBoundary';
import { LoadingScreen } from './components/LoadingScreen';
import { ScrollCue } from './components/ScrollCue';
import { useDeviceTier } from './hooks/useDeviceTier';
import { useScrollTimeline } from './hooks/useScrollTimeline';
import { Experience } from './scene/Experience';

export function App() {
  const profile = useDeviceTier();
  const trackRef = useRef<HTMLDivElement>(null);
  const progressRailRef = useRef<HTMLDivElement>(null);
  const veilRef = useRef<HTMLDivElement>(null);
  const [sceneReady, setSceneReady] = useState(false);
  const [hasScrolled, setHasScrolled] = useState(false);
  const [contextLost, setContextLost] = useState(false);

  const handleReady = useCallback(() => setSceneReady(true), []);
  const handleScrolledChange = useCallback((scrolled: boolean) => setHasScrolled(scrolled), []);

  const scrollStateRef = useScrollTimeline(
    sceneReady,
    trackRef,
    progressRailRef,
    veilRef,
    handleScrolledChange
  );

  return (
    <ErrorBoundary>
      <div className="canvas-stage">
        {contextLost ? (
          <div className="error-fallback">
            <h1>Display Context Lost</h1>
            <p>WebGL paused by the browser. Reload the page to restore the midnight scene.</p>
          </div>
        ) : (
          <Canvas
            shadows={profile.enableShadows}
            dpr={profile.dpr}
            camera={{ fov: profile.isMobile ? 54 : 46, near: 0.15, far: 420, position: [0, 2.35, 25.8] }}
            gl={{
              antialias: true,
              powerPreference: 'high-performance',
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

      {/* Subtle diegetic scroll hint that fades away on first scroll */}
      <ScrollCue hidden={!sceneReady || hasScrolled} />

      {/* Invisible vertical scroll track driving GSAP ScrollTrigger */}
      <div ref={trackRef} className="scroll-track" aria-hidden="true" />
    </ErrorBoundary>
  );
}

export default App;
