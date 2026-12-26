import { CHAPTERS } from '../config/sceneConfig';

interface ReducedExperienceProps {
  reason: 'no-webgl' | 'reduced-motion';
  onEnter3D?: () => void;
}

/**
 * Priority 7 — Lightweight non-WebGL / prefers-reduced-motion fallback so no
 * visitor is ever trapped or shown a broken screen.
 */
export function ReducedExperience({ reason, onEnter3D }: ReducedExperienceProps) {
  return (
    <main className="reduced-shell">
      <div className="reduced-inner">
        <span className="reduced-eyebrow">Interactive Experience</span>
        <h1 className="reduced-title">Nocturne</h1>
        <p className="reduced-sub">Engineering beyond the ordinary.</p>

        <p className="reduced-note">
          {reason === 'no-webgl'
            ? 'WebGL is unavailable on this browser. Below is the quiet chapter outline of the journey.'
            : 'Reduced motion is active in your system preferences. You can explore the quiet overview below or enter the 3D scene.'}
        </p>

        <ol className="reduced-chapters">
          {CHAPTERS.map((c) => (
            <li key={c.id}>
              <span className="reduced-roman">{c.roman}</span>
              <span className="reduced-name">{c.title}</span>
            </li>
          ))}
        </ol>

        {reason === 'reduced-motion' && onEnter3D && (
          <button type="button" className="reduced-enter-btn" onClick={onEnter3D}>
            Enter 3D Experience
          </button>
        )}
      </div>
    </main>
  );
}
