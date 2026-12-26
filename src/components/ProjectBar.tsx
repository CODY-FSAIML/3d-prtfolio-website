import type { ProjectSpec } from '../data/projects';

interface ProjectBarProps {
  project: ProjectSpec;
  onExplore: (project: ProjectSpec) => void;
  onContinue: (nextProgress: number) => void;
}

function GitHubIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M12 .3a12 12 0 0 0-3.8 23.4c.6.1.8-.3.8-.6v-2.2c-3.3.7-4-1.4-4-1.4-.6-1.4-1.4-1.8-1.4-1.8-1-.7.1-.7.1-.7 1.2.1 1.8 1.2 1.8 1.2 1 1.8 2.8 1.3 3.5 1 .1-.8.4-1.3.8-1.6-2.7-.3-5.5-1.3-5.5-5.9 0-1.3.5-2.4 1.2-3.2 0-.4-.5-1.6.2-3.2 0 0 1-.3 3.3 1.2a11.5 11.5 0 0 1 6 0c2.3-1.5 3.3-1.2 3.3-1.2.7 1.6.2 2.8.1 3.2.8.8 1.2 1.9 1.2 3.2 0 4.6-2.8 5.6-5.5 5.9.5.4.9 1.1.9 2.2v3.3c0 .3.2.7.8.6A12 12 0 0 0 12 .3z" />
    </svg>
  );
}

function ExternalIcon() {
  return (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
      <polyline points="15 3 21 3 21 9" />
      <line x1="10" y1="14" x2="21" y2="3" />
    </svg>
  );
}

/**
 * Prominent, restrained ivory & antique-gold project actions with recognizable
 * GitHub & external-link icons, positioned cleanly in the lower-third reading zone.
 */
export function ProjectBar({ project, onExplore, onContinue }: ProjectBarProps) {
  return (
    <div
      className="spatial-project-bar"
      style={{ '--proj-accent': project.accentHex } as React.CSSProperties}
      role="region"
      aria-label={`${project.name} actions`}
    >
      <div className="spatial-bar-primary">
        {project.liveUrl && (
          <a
            href={project.liveUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="spatial-cta-primary"
          >
            <ExternalIcon />
            <span>Launch Live Application</span>
          </a>
        )}
        <a
          href={project.githubUrl}
          target="_blank"
          rel="noopener noreferrer"
          className={`spatial-cta-secondary${!project.liveUrl ? ' is-emphasized' : ''}`}
        >
          <GitHubIcon />
          <span>View Source Code on GitHub</span>
        </a>
      </div>

      <div className="spatial-bar-secondary">
        <button
          type="button"
          className="spatial-action-link"
          onClick={() => onExplore(project)}
        >
          Explore Technical Architecture
        </button>
        <span className="spatial-sep" aria-hidden="true">·</span>
        <button
          type="button"
          className="spatial-action-link is-accent"
          onClick={() => onContinue(project.nextProgress)}
        >
          Continue Journey →
        </button>
      </div>
    </div>
  );
}
