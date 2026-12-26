import { useEffect, useState } from 'react';

interface FinalIdentityRevealProps {
  visible: boolean;
  onReplay: () => void;
}

const PORTRAIT_URL = '/images/ravi-portrait.webp';

/**
 * Chapter 07 — The Architect: Personal Identity & Portrait Reveal.
 * Preloads & decodes the authentic portrait before arrival without altering
 * facial structure, skin tone, or natural details. Falls back gracefully
 * to the RS. monogram frame if the image is unavailable.
 */
export function FinalIdentityReveal({ visible, onReplay }: FinalIdentityRevealProps) {
  const [portraitReady, setPortraitReady] = useState(false);
  const [portraitError, setPortraitError] = useState(false);

  useEffect(() => {
    let active = true;
    const img = new Image();
    img.src = PORTRAIT_URL;
    const onLoad = () => {
      if (!active) return;
      if (typeof img.decode === 'function') {
        img.decode().then(() => active && setPortraitReady(true)).catch(() => active && setPortraitReady(true));
      } else {
        setPortraitReady(true);
      }
    };
    const onErr = () => active && setPortraitError(true);
    img.addEventListener('load', onLoad);
    img.addEventListener('error', onErr);
    return () => {
      active = false;
      img.removeEventListener('load', onLoad);
      img.removeEventListener('error', onErr);
    };
  }, []);

  return (
    <section
      className={`final-reveal${visible ? ' is-visible' : ''}`}
      aria-hidden={!visible}
      aria-label="About V. V. S. Ravi Sankar"
    >
      <div className="final-reveal-grid">
        <div className="portrait-frame">
          <div className="portrait-inner">
            {!portraitError ? (
              <img
                src={PORTRAIT_URL}
                alt="V. V. S. Ravi Sankar"
                className={`portrait-photo${portraitReady ? ' is-loaded' : ''}`}
                loading="eager"
                decoding="async"
              />
            ) : (
              <>
                <span className="portrait-monogram">
                  RS<span className="monogram-dot">.</span>
                </span>
                <span className="portrait-caption">Portrait Unavailable</span>
              </>
            )}
          </div>
        </div>

        <div className="final-identity-copy">
          <span className="final-eyebrow">Architect of the Unseen.</span>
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
              <span className="dim-text">Software engineering, backend systems, AI &amp; cloud architecture.</span>
            </li>
            <li>
              <span className="dim-label">Discipline</span>
              <span className="dim-text">NCC &amp; leadership · Martial arts · Music · Yoga · International scouting.</span>
            </li>
          </ul>

          <div className="final-cta-block">
            <p className="final-cta-headline">Let&apos;s build something extraordinary.</p>
            <p className="final-cta-sub">
              Available for freelance projects, software engineering internships and development opportunities.
            </p>
            <div className="final-links-row">
              <a
                href="https://github.com/CODY-FSAIML"
                target="_blank"
                rel="noopener noreferrer"
                className="proj-link-btn is-primary"
                tabIndex={visible ? 0 : -1}
              >
                GitHub ↗
              </a>
              <a
                href="https://leetcode.com/u/kaju__katli/"
                target="_blank"
                rel="noopener noreferrer"
                className="proj-link-btn"
                tabIndex={visible ? 0 : -1}
              >
                LeetCode ↗
              </a>
              <button
                type="button"
                className="replay-journey-btn"
                onClick={onReplay}
                tabIndex={visible ? 0 : -1}
              >
                Return to Beginning
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
