import type { ProjectSpec } from '../data/projects';

interface ProjectBarProps {
  project: ProjectSpec;
  onExplore: (project: ProjectSpec) => void;
  onContinue: (nextProgress: number) => void;
}

/**
 * Unboxed, restrained floating text controls shown beneath the 3D world-space
 * inscriptions during chapter exploration—replacing the static left sidebar.
 */
export function ProjectBar({ project, onExplore, onContinue }: ProjectBarProps) {
  return (
    <div
      className="spatial-project-bar"
      style={{ '--proj-accent': project.accentHex } as React.CSSProperties}
      role="region"
      aria-label={`${project.name} actions`}
    >
      <button
        type="button"
        className="spatial-action-link is-accent"
        onClick={() => onExplore(project)}
      >
        Explore Technical Architecture
      </button>
      <span className="spatial-sep" aria-hidden="true">·</span>
      <a
        href={project.githubUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="spatial-action-link"
      >
        Source Code ↗
      </a>
      {project.liveUrl && (
        <>
          <span className="spatial-sep" aria-hidden="true">·</span>
          <a
            href={project.liveUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="spatial-action-link"
          >
            Live App ↗
          </a>
        </>
      )}
      <span className="spatial-sep" aria-hidden="true">·</span>
      <button
        type="button"
        className="spatial-action-link"
        onClick={() => onContinue(project.nextProgress)}
      >
        Continue Journey →
      </button>
    </div>
  );
}
