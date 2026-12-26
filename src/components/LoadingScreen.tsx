import { useProgress } from '@react-three/drei';
import { useEffect, useState } from 'react';

interface LoadingScreenProps {
  onReady: () => void;
}

export function LoadingScreen({ onReady }: LoadingScreenProps) {
  const { active, progress, loaded, total } = useProgress();
  const [hidden, setHidden] = useState(false);

  useEffect(() => {
    if (hidden) return;
    if (!active && loaded > 0 && progress >= 99) {
      const timer = window.setTimeout(() => {
        setHidden(true);
        onReady();
      }, 420);
      return () => window.clearTimeout(timer);
    }
    // Safety fallback if progress never triggers active=true
    const safety = window.setTimeout(() => {
      if (!active && progress >= 100) {
        setHidden(true);
        onReady();
      }
    }, 1500);
    return () => window.clearTimeout(safety);
  }, [active, progress, loaded, hidden, onReady]);

  const pct = Math.min(100, Math.round(progress));

  return (
    <div className={`loader-overlay${hidden ? ' is-hidden' : ''}`} aria-hidden={hidden}>
      <div className="loader-eyebrow">Entering the Grounds</div>
      <div className="loader-bar-track">
        <div className="loader-bar-fill" style={{ width: `${pct}%` }} />
      </div>
      <div className="loader-meta">{total > 0 ? `${pct}%` : 'Awakening'}</div>
    </div>
  );
}
