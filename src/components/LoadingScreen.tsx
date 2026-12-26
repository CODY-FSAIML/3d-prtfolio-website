import { useProgress } from '@react-three/drei';
import { useEffect, useRef, useState } from 'react';

interface LoadingScreenProps {
  onReady: () => void;
}

declare global {
  interface Window {
    __RS_LOAD_MS__?: number;
  }
}

export function LoadingScreen({ onReady }: LoadingScreenProps) {
  const { active, progress, loaded, total } = useProgress();
  const [hidden, setHidden] = useState(false);
  const startRef = useRef<number>(typeof performance !== 'undefined' ? performance.now() : 0);

  useEffect(() => {
    if (hidden) return;
    const finish = () => {
      if (typeof performance !== 'undefined') {
        window.__RS_LOAD_MS__ = Math.round(performance.now() - startRef.current);
      }
      setHidden(true);
      onReady();
    };
    if (!active && loaded > 0 && progress >= 99) {
      const timer = window.setTimeout(finish, 320);
      return () => window.clearTimeout(timer);
    }
    const safety = window.setTimeout(() => {
      if (!active && progress >= 100) finish();
    }, 1500);
    return () => window.clearTimeout(safety);
  }, [active, progress, loaded, hidden, onReady]);

  const pct = Math.min(100, Math.round(progress));

  return (
    <div className={`loader-overlay${hidden ? ' is-hidden' : ''}`} aria-hidden={hidden}>
      <div className="loader-eyebrow">RAVI SANKAR</div>
      <div className="loader-tagline">Architect of the Unseen</div>
      <div className="loader-bar-track">
        <div className="loader-bar-fill" style={{ width: `${pct}%` }} />
      </div>
      <div className="loader-meta">
        Preparing the experience... {total > 0 ? `${pct}%` : ''}
      </div>
    </div>
  );
}
