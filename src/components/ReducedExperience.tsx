import { CHAPTERS } from '../config/sceneConfig';
import { IDENTITY_DIMENSIONS } from './IdentityBeat';

interface ReducedExperienceProps {
  reason: 'no-webgl' | 'reduced-motion';
  onEnter3D?: () => void;
}

/**
 * Lightweight accessible fallback for browsers without WebGL or visitors
 * with prefers-reduced-motion enabled.
 */
export function ReducedExperience({ reason, onEnter3D }: ReducedExperienceProps) {
  return (
    <main className="reduced-shell">
      <div className="reduced-inner">
        <span className="reduced-eyebrow">
          RS<span className="monogram-dot">.</span> · Architect of the Unseen.
        </span>
        <h1 className="reduced-title">Ravi Sankar</h1>
        <p className="reduced-sub">Software Engineer — Backend, AI &amp; Cloud.</p>
        <p className="reduced-edu">V. V. S. Ravi Sankar · B.Tech CSE, 2023–2027</p>

        <p className="reduced-note">
          {reason === 'no-webgl'
            ? 'WebGL is unavailable on this browser. Below is a quiet overview of the journey and four dimensions of my identity.'
            : 'Reduced motion is active in your system preferences. Explore the quiet overview below or enter the 3D experience.'}
        </p>

        <ul className="reduced-dimensions">
          {IDENTITY_DIMENSIONS.map((d) => (
            <li key={d.id}>
              <span className="reduced-roman">{d.index} · {d.title}</span>
              <span className="reduced-dim-detail">{d.detail}</span>
            </li>
          ))}
        </ul>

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
            Enter My World.
          </button>
        )}
      </div>
    </main>
  );
}
