interface OpeningTitleProps {
  visible: boolean;
  onSkip: () => void;
}

/**
 * Priority 2 — Minimal cinematic opening title card:
 * Obsidian, ivory typography, muted amber whisper, and a non-blocking skip button.
 */
export function OpeningTitle({ visible, onSkip }: OpeningTitleProps) {
  return (
    <div className={`opening-title-wrap${visible ? '' : ' is-hidden'}`} aria-hidden={!visible}>
      <h1 className="opening-brand">Nocturne</h1>
      <p className="opening-subtitle">Engineering beyond the ordinary.</p>
      <div className="opening-actions">
        <span className="opening-scroll-whisper">Scroll to Awaken</span>
        <span className="opening-scroll-stem" />
      </div>
      {visible && (
        <button type="button" className="skip-intro-btn" onClick={onSkip}>
          Skip Intro
        </button>
      )}
    </div>
  );
}
