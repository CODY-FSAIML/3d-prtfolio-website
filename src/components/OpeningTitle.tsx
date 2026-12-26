interface OpeningTitleProps {
  visible: boolean;
  onEnter: () => void;
  onSkip: () => void;
}

/**
 * Hero opening personal branding sequence:
 * Smoke-inspired typography reveal placing Ravi Sankar at the center of the experience,
 * with non-blocking scroll pass-through and explicit Enter / Skip controls.
 */
export function OpeningTitle({ visible, onEnter, onSkip }: OpeningTitleProps) {
  return (
    <div className={`opening-title-wrap${visible ? '' : ' is-hidden'}`} aria-hidden={!visible}>
      <div className="opening-hero-content">
        <p className="opening-role">Software Engineer — Backend, AI &amp; Cloud.</p>
        <h1 className="opening-brand">Ravi Sankar</h1>
        <p className="opening-tagline">Architect of the Unseen.</p>

        <div className="opening-statement-block">
          <p className="opening-statement">I build what others only imagine.</p>
          <p className="opening-supporting">
            Intelligent systems. Scalable architecture. Immersive experiences.
          </p>
        </div>

        <div className="opening-cta-row">
          <button
            type="button"
            className="primary-cta-btn"
            onClick={onEnter}
            tabIndex={visible ? 0 : -1}
          >
            Enter My World.
          </button>
        </div>

        <div className="opening-actions">
          <span className="opening-scroll-whisper">Scroll to Begin</span>
          <span className="opening-scroll-stem" />
        </div>
      </div>

      {visible && (
        <button type="button" className="skip-intro-btn" onClick={onSkip}>
          Skip Experience
        </button>
      )}
    </div>
  );
}
