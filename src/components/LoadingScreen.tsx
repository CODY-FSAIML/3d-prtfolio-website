import { useProgress } from '@react-three/drei';
import { useEffect, useRef, useState } from 'react';

interface LoadingScreenProps {
  preparation: number;
  onReady: () => void;
}

declare global {
  interface Window {
    __RS_LOAD_MS__?: number;
  }
}

export function LoadingScreen({ preparation, onReady }: LoadingScreenProps) {
  const { loaded } = useProgress();
  const [hidden, setHidden] = useState(false);
  const startRef = useRef<number>(typeof performance !== 'undefined' ? performance.now() : 0);

  useEffect(() => {
    if (hidden || preparation < 100) return;
    window.__RS_LOAD_MS__ = Math.round(performance.now() - startRef.current);
    setHidden(true);
    onReady();
  }, [preparation, hidden, onReady]);

  // The six model requests can finish in separate loading-manager batches.
  const pct = Math.max(preparation, Math.min(30, loaded * 5));

  return (
    <div className={`loader-overlay${hidden ? ' is-hidden' : ''}`} aria-hidden={hidden}>
      <div className="loader-eyebrow">RAVI SANKAR</div>
      <div className="loader-tagline">Architect of the Unseen</div>
      <div className="loader-bar-track">
        <div className="loader-bar-fill" style={{ width: `${pct}%` }} />
      </div>
      <div className="loader-meta">
        Preparing the experience... {pct}%
      </div>
    </div>
  );
}
