import { useState } from 'react';
import { PROJECTS, SKILL_GROUPS, type ProjectSpec } from '../data/projects';

interface QuickNavProps {
  onHome: () => void;
  onJumpProgress: (p: number) => void;
  onSelectProject: (p: ProjectSpec) => void;
  onSkip: () => void;
}

/**
 * Minimal persistent recruiter-friendly navigation bar.
 * Grants instant access to Home, all 4 Projects, Skills, About, and Contact
 * without trapping visitors inside the scroll journey.
 */
export function QuickNav({
  onHome,
  onJumpProgress,
  onSelectProject,
  onSkip,
}: QuickNavProps) {
  const [openMenu, setOpenMenu] = useState<'none' | 'projects' | 'skills' | 'contact'>('none');

  const toggle = (menu: 'projects' | 'skills' | 'contact') => {
    setOpenMenu((prev) => (prev === menu ? 'none' : menu));
  };

  return (
    <>
      <header className="top-nav">
        <button
          type="button"
          className="rs-monogram"
          onClick={() => {
            setOpenMenu('none');
            onHome();
          }}
          title="V. V. S. Ravi Sankar — Home"
          aria-label="V. V. S. Ravi Sankar — Home"
        >
          RS<span className="monogram-dot">.</span>
        </button>

        <nav className="top-nav-links" aria-label="Primary navigation">
          <button
            type="button"
            onClick={() => {
              setOpenMenu('none');
              onHome();
            }}
          >
            Home
          </button>
          <button
            type="button"
            className={openMenu === 'projects' ? 'is-active' : ''}
            onClick={() => toggle('projects')}
          >
            Projects
          </button>
          <button
            type="button"
            className={openMenu === 'skills' ? 'is-active' : ''}
            onClick={() => toggle('skills')}
          >
            Skills
          </button>
          <button
            type="button"
            onClick={() => {
              setOpenMenu('none');
              onJumpProgress(0.955);
            }}
          >
            About
          </button>
          <button
            type="button"
            className={openMenu === 'contact' ? 'is-active' : ''}
            onClick={() => toggle('contact')}
          >
            Contact
          </button>
          <button type="button" className="nav-skip-link" onClick={onSkip}>
            Skip
          </button>
        </nav>
      </header>

      {/* Lightweight Projects Quick-Index Drawer */}
      {openMenu === 'projects' && (
        <div className="nav-drawer" role="dialog" aria-label="Projects index">
          <div className="nav-drawer-head">
            <span>Selected Engineering Projects</span>
            <button type="button" onClick={() => setOpenMenu('none')} aria-label="Close">
              ×
            </button>
          </div>
          <div className="nav-projects-list">
            {PROJECTS.map((proj) => (
              <div
                key={proj.id}
                className="nav-project-item"
                style={{ '--proj-accent': proj.accentHex } as React.CSSProperties}
              >
                <div className="nav-proj-meta">
                  <span className="nav-proj-ch">{proj.chapterRoman}</span>
                  <div>
                    <div className="nav-proj-name">{proj.name}</div>
                    <div className="nav-proj-sub">{proj.subtitle}</div>
                  </div>
                </div>
                <div className="nav-proj-btns">
                  <button
                    type="button"
                    onClick={() => {
                      setOpenMenu('none');
                      onJumpProgress(proj.jumpProgress);
                    }}
                  >
                    Visit
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setOpenMenu('none');
                      onSelectProject(proj);
                    }}
                  >
                    Brief
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Lightweight Skills Overview Drawer */}
      {openMenu === 'skills' && (
        <div className="nav-drawer" role="dialog" aria-label="Technical skills">
          <div className="nav-drawer-head">
            <span>Technical Capabilities</span>
            <button type="button" onClick={() => setOpenMenu('none')} aria-label="Close">
              ×
            </button>
          </div>
          <div className="nav-skills-grid">
            {SKILL_GROUPS.map((g) => (
              <div key={g.title} className="nav-skill-group">
                <h4>{g.title}</h4>
                <ul>
                  {g.items.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Verified Contact Drawer (no fabricated emails or unverified profiles) */}
      {openMenu === 'contact' && (
        <div className="nav-drawer" role="dialog" aria-label="Contact information">
          <div className="nav-drawer-head">
            <span>Let&apos;s Build Something Extraordinary</span>
            <button type="button" onClick={() => setOpenMenu('none')} aria-label="Close">
              ×
            </button>
          </div>
          <p className="nav-contact-copy">
            <strong>V. V. S. Ravi Sankar</strong> — B.Tech Computer Science and Engineering (2023–2027).
            Available for freelance projects, software engineering internships and development opportunities.
          </p>
          <div className="nav-contact-links">
            <a href="https://github.com/CODY-FSAIML" target="_blank" rel="noopener noreferrer">
              GitHub · CODY-FSAIML ↗
            </a>
            <a href="https://leetcode.com/u/kaju__katli/" target="_blank" rel="noopener noreferrer">
              LeetCode · kaju__katli ↗
            </a>
            <a href="https://github.com/CODY-FSAIML/Tomato-delivery-system" target="_blank" rel="noopener noreferrer">
              Tomato Live Repository ↗
            </a>
            <a href="https://github.com/The-Rebelions/Rebelions_resolve" target="_blank" rel="noopener noreferrer">
              Local Code AI Repository ↗
            </a>
          </div>
          <p className="nav-contact-note">
            Direct LinkedIn, professional email and downloadable resume links will be added once supplied.
          </p>
        </div>
      )}
    </>
  );
}
