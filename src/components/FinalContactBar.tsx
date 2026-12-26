interface FinalContactBarProps {
  visible: boolean;
  onContact: () => void;
  onReplay: () => void;
}

/**
 * Stage 7 — Unboxed Final Contact & Conversion Bar.
 * Sits cleanly beneath the 3D portal portrait & world-space biography/invitation
 * without covering the portrait with a static HTML card.
 */
export function FinalContactBar({ visible, onContact, onReplay }: FinalContactBarProps) {
  if (!visible) return null;

  return (
    <div className="final-contact-bar" role="region" aria-label="Contact and links">
      <div className="final-contact-primary">
        <button type="button" className="final-hire-btn" onClick={onContact}>
          Hire Me / Contact Me
        </button>
        <a
          href="https://github.com/CODY-FSAIML"
          target="_blank"
          rel="noopener noreferrer"
          className="spatial-cta-secondary"
        >
          GitHub ↗
        </a>
        <a
          href="https://leetcode.com/u/kaju__katli/"
          target="_blank"
          rel="noopener noreferrer"
          className="spatial-cta-secondary"
        >
          LeetCode ↗
        </a>
      </div>

      <button type="button" className="final-replay-link" onClick={onReplay}>
        Return to Beginning
      </button>
    </div>
  );
}
