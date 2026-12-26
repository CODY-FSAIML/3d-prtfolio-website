import { useState } from 'react';
import type { ProjectSpec } from '../data/projects';

interface ProjectOverlayProps {
  project: ProjectSpec;
  onContinue: (nextProgress: number) => void;
  onClose?: () => void;
  /** True when opened manually from quick Projects drawer */
  isModal?: boolean;
}

/**
 * Premium editorial project showcase integrated cleanly beside the 3D monument.
 * Avoids generic card grids: ivory serif headline, subtle accent hairline,
 * concise overview, expandable technical architecture, and safe new-tab links.
 */
export function ProjectOverlay({
  project,
  onContinue,
  onClose,
  isModal = false,
}: ProjectOverlayProps) {
  const [expanded, setExpanded] = useState(false);

  return (
    <aside
      className={`project-overlay${isModal ? ' is-modal' : ''}`}
      style={{ '--proj-accent': project.accentHex } as React.CSSProperties}
      aria-label={`${project.name} project details`}
    >
      <div className="proj-eyebrow-row">
        <span className="proj-chapter">
          Chapter {project.chapterRoman} · {project.monumentTitle}
        </span>
        {isModal && onClose && (
          <button type="button" className="proj-close-btn" onClick={onClose} aria-label="Close">
            ×
          </button>
        )}
      </div>

      <h2 className="proj-title">{project.name}</h2>
      <p className="proj-subtitle">{project.subtitle}</p>
      <p className="proj-desc">{project.description}</p>

      <div className="proj-accent-rule" />

      <ul className="proj-highlights">
        {project.highlights.slice(0, expanded ? project.highlights.length : 4).map((h, i) => (
          <li key={i}>{h}</li>
        ))}
      </ul>

      <button
        type="button"
        className="proj-expand-btn"
        onClick={() => setExpanded((v) => !v)}
        aria-expanded={expanded}
      >
        {expanded ? 'Hide Technical Architecture −' : 'Explore Technical Architecture +'}
      </button>

      {expanded && (
        <div className="proj-arch-panel">
          <div className="proj-arch-label">{project.architectureLabel}</div>
          <ol className="proj-arch-list">
            {project.architectureSteps.map((step, i) => (
              <li key={i}>{step}</li>
            ))}
          </ol>

          {project.plannedFeatures && project.plannedFeatures.length > 0 && (
            <>
              <div className="proj-arch-label proj-planned-label">
                Planned Development Direction (Not Yet Released)
              </div>
              <ul className="proj-planned-list">
                {project.plannedFeatures.map((pf, i) => (
                  <li key={i}>{pf}</li>
                ))}
              </ul>
            </>
          )}

          {project.statusNote && <p className="proj-status-note">{project.statusNote}</p>}
        </div>
      )}

      <div className="proj-actions">
        <a
          href={project.githubUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="proj-link-btn is-primary"
        >
          View Source Code
        </a>
        {project.liveUrl && (
          <a
            href={project.liveUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="proj-link-btn"
          >
            Launch Live Application
          </a>
        )}
        {project.marketplaceUrl && (
          <a
            href={project.marketplaceUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="proj-link-btn"
          >
            VS Code Marketplace
          </a>
        )}
        <button
          type="button"
          className="proj-continue-btn"
          onClick={() => onContinue(project.nextProgress)}
        >
          Continue Journey →
        </button>
      </div>
    </aside>
  );
}
