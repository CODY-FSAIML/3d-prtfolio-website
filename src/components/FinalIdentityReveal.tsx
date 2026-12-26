import { useEffect, useState } from 'react';

interface FinalIdentityRevealProps {
  visible: boolean;
  onContact: () => void;
  onReplay: () => void;
}

const PORTRAIT_URL = '/images/ravi-portrait.jpeg';

/**
 * Final Chapter About Me Section:
 * Standard HTML/CSS overlay above the 3D portal background (z-index: 22),
 * using the original JPEG portrait blended naturally into the dark environment
 * with zero rectangular borders.
 */
export function FinalIdentityReveal({ visible, onContact, onReplay }: FinalIdentityRevealProps) {
  const [portraitReady, setPortraitReady] = useState(false);

  useEffect(() => {
    let active = true;
    const img = new Image();
    img.src = PORTRAIT_URL;
    const onLoad = () => active && setPortraitReady(true);
    img.addEventListener('load', onLoad);
    return () => {
      active = false;
      img.removeEventListener('load', onLoad);
    };
  }, []);

  if (!visible) return null;

  return (
    <section
      className="final-reveal is-visible"
      aria-label="About V. V. S. Ravi Sankar"
    >
      <div className="final-reveal-grid">
        <div className="portrait-blend-wrap">
          <img
            src={PORTRAIT_URL}
            alt="V. V. S. Ravi Sankar"
            className={`portrait-photo-blend${portraitReady ? ' is-loaded' : ''}`}
            loading="eager"
            decoding="async"
          />
        </div>

        <div className="final-identity-copy">
          <span className="final-eyebrow">The Architect · The Man Behind The Machine</span>
          <h2 className="final-fullname">V. V. S. Ravi Sankar</h2>
          <p className="final-role">Software Engineering · Backend · AI Integration · Cloud Infrastructure</p>
          <p className="final-edu">B.Tech Computer Science and Engineering · 2023–2027</p>

          <p className="final-bio">
            I am a computer science engineering student focused on backend engineering, intelligent
            systems, AI integration and cloud infrastructure. I enjoy solving complex technical
            problems and transforming ideas into functional software systems—combining engineering
            logic, creative experimentation and discipline beyond technology.
          </p>

          <ul className="final-dimensions">
            <li>
              <span className="dim-label">Engineering</span>
              <span className="dim-text">Backend systems, artificial intelligence and cloud architecture.</span>
            </li>
            <li>
              <span className="dim-label">Discipline</span>
              <span className="dim-text">NCC, leadership and martial arts.</span>
            </li>
            <li>
              <span className="dim-label">Creativity</span>
              <span className="dim-text">Music, yoga and international scouting.</span>
            </li>
          </ul>

          <div className="final-cta-block">
            <p className="final-cta-headline">
              Every system begins with an idea. Let&apos;s build something extraordinary.
            </p>
            <p className="final-cta-sub">
              Available for freelance projects, software engineering internships and development opportunities.
            </p>
            <div className="final-links-row">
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
              <button type="button" className="final-replay-link" onClick={onReplay}>
                Return to Beginning
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
