interface FinalIdentityRevealProps {
  visible: boolean;
  onReplay: () => void;
}

/**
 * Chapter VI — Final Destination Personal Identity Reveal.
 * Pure editorial obsidian/ivory/amber composition reserving a clean authentic
 * portrait frame (no generated or fabricated photograph).
 */
export function FinalIdentityReveal({ visible, onReplay }: FinalIdentityRevealProps) {
  return (
    <section
      className={`final-reveal${visible ? ' is-visible' : ''}`}
      aria-hidden={!visible}
      aria-label="About V. V. S. Ravi Sankar"
    >
      <div className="final-reveal-grid">
        {/* Reserved authentic portrait slot — user will supply original photograph */}
        <div className="portrait-frame" aria-label="Portrait reserved">
          <div className="portrait-inner">
            <span className="portrait-monogram">
              RS<span className="monogram-dot">.</span>
            </span>
            <span className="portrait-caption">Portrait Reserved</span>
          </div>
        </div>

        <div className="final-identity-copy">
          <span className="final-eyebrow">Architect of the Unseen.</span>
          <h2 className="final-fullname">V. V. S. Ravi Sankar</h2>
          <p className="final-role">Software Engineer — Backend, AI &amp; Cloud.</p>
          <p className="final-edu">B.Tech Computer Science and Engineering · 2023–2027</p>

          <ul className="final-dimensions">
            <li>
              <span className="dim-label">Phantom</span>
              <span className="dim-text">Quiet focus beneath every build.</span>
            </li>
            <li>
              <span className="dim-label">Engineer</span>
              <span className="dim-text">Backend, AI integration, cloud &amp; system architecture.</span>
            </li>
            <li>
              <span className="dim-label">Innovator</span>
              <span className="dim-text">Original systems solving real technical problems.</span>
            </li>
            <li>
              <span className="dim-label">Individual</span>
              <span className="dim-text">NCC, martial arts, music, yoga, leadership &amp; international scouting.</span>
            </li>
          </ul>

          <button
            type="button"
            className="replay-journey-btn"
            onClick={onReplay}
            tabIndex={visible ? 0 : -1}
          >
            Return to the Beginning
          </button>
        </div>
      </div>
    </section>
  );
}
