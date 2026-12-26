interface OpeningTitleProps {
  visible: boolean;
  onEnter: () => void;
}

/**
 * Unobstructed opening control layer:
 * Keeps the motorcycle and 3D world-space PNG typography 100% visible,
 * providing only a minimal bottom-anchored Enter My World action & Scroll cue.
 */
export function OpeningTitle({ visible, onEnter }: OpeningTitleProps) {
  return (
    <div className={`opening-title-wrap is-unobstructed${visible ? '' : ' is-hidden'}`} aria-hidden={!visible}>
      <div className="opening-bottom-bar">
        <button
          type="button"
          className="primary-cta-btn"
          onClick={onEnter}
          tabIndex={visible ? 0 : -1}
        >
          Enter My World.
        </button>

        <div className="opening-actions">
          <span className="opening-scroll-whisper">Scroll to Begin</span>
          <span className="opening-scroll-stem" />
        </div>
      </div>
    </div>
  );
}
