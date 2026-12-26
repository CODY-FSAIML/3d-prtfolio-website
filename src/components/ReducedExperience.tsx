import { CHAPTERS } from '../config/sceneConfig';
import { PROJECTS } from '../data/projects';
import { IDENTITY_DIMENSIONS } from './IdentityBeat';

interface ReducedExperienceProps {
  reason: 'no-webgl' | 'reduced-motion';
  onEnter3D?: () => void;
}

/**
 * Accessible non-WebGL & prefers-reduced-motion experience showcasing
 * Ravi Sankar's identity, all four real engineering projects, and verified links.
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
            ? 'WebGL is unavailable on this browser. Explore the projects and identity overview below.'
            : 'Reduced motion is active in your system preferences. Explore the accessible overview below or enter the 3D experience.'}
        </p>

        <section className="reduced-projects" aria-label="Engineering projects">
          {PROJECTS.map((p) => (
            <article key={p.id} className="reduced-proj-item" style={{ '--proj-accent': p.accentHex } as React.CSSProperties}>
              <span className="reduced-roman">Chapter {p.chapterRoman} · {p.monumentTitle}</span>
              <h2>{p.name}</h2>
              <p className="reduced-dim-detail">{p.subtitle}</p>
              <p className="reduced-proj-desc">{p.description}</p>
              <div className="reduced-proj-links">
                <a href={p.githubUrl} target="_blank" rel="noopener noreferrer">Source Code ↗</a>
                {p.liveUrl && (
                  <a href={p.liveUrl} target="_blank" rel="noopener noreferrer">Live App ↗</a>
                )}
              </div>
            </article>
          ))}
        </section>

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
