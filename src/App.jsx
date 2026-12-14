import { useEffect, useRef, useState } from 'react';
import { usePreference } from './preferences';
import { useLanguage } from './language';
import Batik from './Batik';
import Canting from './Canting';
import Medallion from './Medallion';
import ProjectDeck from './ProjectDeck';
import TechIcon from './TechIcon';
import {
  profile,
  photo,
  about,
  availability,
  coreStack,
  batikMotifs,
  facts,
  kinds,
  projects,
  experience,
  research,
  skills,
  education,
  certifications,
  inlineParts,
} from './data/content';

// Batik patches complete the last row of three in the core stack.
const sparePatches = (3 - (coreStack.length % 3)) % 3;

const NAV = [
  { id: 'work', label: 'Projects' },
  { id: 'about', label: 'About' },
  { id: 'experience', label: 'Experience' },
  { id: 'research', label: 'Research' },
  { id: 'skills', label: 'Skills' },
  { id: 'contact', label: 'Contact' },
];

const FILTERS = [{ id: 'all', label: 'All' }].concat(
  Object.entries(kinds).map(([id, label]) => ({ id, label })),
);

const pickTheme = (saved) => {
  if (saved === 'light' || saved === 'dark') return saved;
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
};

const pickMotif = (saved) => (batikMotifs.includes(saved) ? saved : batikMotifs[0]);

// Tracks which section sits in the reading band of the viewport.
function useActiveSection(ids) {
  const [active, setActive] = useState(null);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) setActive(entry.target.id);
        });
      },
      { rootMargin: '-35% 0px -60% 0px' },
    );
    ids.forEach((id) => {
      const element = document.getElementById(id);
      if (element) observer.observe(element);
    });
    return () => observer.disconnect();
  }, [ids]);

  return active;
}

const NAV_IDS = NAV.map((item) => item.id);

// Both icons are in the page and CSS shows the right one, so it is correct before React loads.
function ThemeIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <g className="icon-sun">
        <circle cx="12" cy="12" r="4.5" />
        <path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
      </g>
      <path className="icon-moon" d="M20.5 14.5A8.5 8.5 0 0 1 9.5 3.5a8.5 8.5 0 1 0 11 11z" />
    </svg>
  );
}

function ExternalLink({ href, children, className }) {
  return (
    <a className={className} href={href} target="_blank" rel="noreferrer">
      {children}
    </a>
  );
}

// Text written for the CV, split by inlineParts: links open in a new tab, **bold** stays bold.
function Inline({ parts }) {
  return parts.map((part, index) =>
    part.href ? (
      <ExternalLink key={index} href={part.href}>
        {part.text}
      </ExternalLink>
    ) : part.bold ? (
      <strong key={index}>{part.text}</strong>
    ) : (
      part.text
    ),
  );
}

// Wax already on the cloth when the page opens.
const HERO_STROKE = 'M1060 60C860 20 700 130 830 230S1010 330 840 400 640 480 760 560 980 520 1060 600';
const CONTACT_STROKE = 'M1060 90C900 60 800 160 900 260S980 420 820 450 640 560 700 640';

function SectionHead({ title, children }) {
  return (
    <header className="section-head">
      <h2>{title}</h2>
      {children}
    </header>
  );
}

function Portrait({ motif }) {
  const { t } = useLanguage();
  return (
    <div className="portrait">
      <Batik motif={motif} className="portrait-cloth" />
      <div className="portrait-frame">
        <img src={photo} alt={t('Portrait of {name}', { name: profile.name })} />
      </div>
    </div>
  );
}

// The headline shows the first name on one line and the rest below it.
const [firstName, ...restOfName] = profile.name.split(' ');
const lastNames = restOfName.join(' ');

const ROW_LABELS = { live: 'Live site', demo: 'Demo', code: 'Code' };

function RowLink({ link }) {
  const { t } = useLanguage();
  if (!link) return <span className="work-link" />;
  return (
    <ExternalLink className="work-link" href={link.href}>
      {t(ROW_LABELS[link.type])}
    </ExternalLink>
  );
}

function findLinks(project) {
  return {
    site:
      project.links.find((link) => link.type === 'live') ||
      project.links.find((link) => link.type === 'demo'),
    code: project.links.find((link) => link.type === 'code'),
  };
}

// The whole card opens the details; its links sit above that click area.
// Without a cover image the card shows cloth instead.
function ProjectCard({ project, motif, onOpen }) {
  const { t } = useLanguage();
  const { site, code } = findLinks(project);

  return (
    <>
      <div className="card-cover" data-dye={project.order % 3}>
        {project.thumbnail ? (
          <img src={project.thumbnail} alt="" width="1100" height="603" loading="lazy" draggable="false" />
        ) : (
          <>
            <Batik motif={motif} />
            <Medallion className="card-medallion" />
          </>
        )}
      </div>
      <div className="card-body">
        <p className="card-meta">
          <span>{t(kinds[project.kind])}</span>
          <span className="status" data-status={project.status}>
            {t(project.status)}
          </span>
        </p>
        <h3>
          <button type="button" className="card-open" onClick={() => onOpen(project)}>
            {project.title}
          </button>
        </h3>
        <p className="work-role">
          {t(project.role)} · {project.year}
        </p>
        <p className="card-summary">{t(project.summary)}</p>
        <ul className="tags" aria-label={t('Technology')}>
          {project.stack.map((tech) => (
            <li key={tech}>{t(tech)}</li>
          ))}
        </ul>
        <p className="card-links">
          <span className="card-more" aria-hidden="true">
            {t('Details')} →
          </span>
          {site && <RowLink link={site} />}
          {code && <RowLink link={code} />}
        </p>
      </div>
    </>
  );
}

// The index beside the pile: choosing a title brings its card to the top.
function ProjectRow({ project, number, current, onPick }) {
  const { t } = useLanguage();
  return (
    <li className="work">
      <button
        type="button"
        className="work-open"
        aria-current={current ? 'true' : undefined}
        onClick={() => onPick(project)}
      >
        <span className="work-number">{number}</span>
        <span className="work-title">{project.title}</span>
        <span className="work-role">
          {t(project.role)} · {project.year}
        </span>
      </button>
    </li>
  );
}

function ProjectDialog({ project, position, total, motif, onClose, onStep }) {
  const { t } = useLanguage();
  const ref = useRef(null);

  useEffect(() => {
    const dialog = ref.current;
    if (project && !dialog.open) dialog.showModal();
    if (!project && dialog.open) dialog.close();
  }, [project]);

  // a new project starts at the top of the dialog
  useEffect(() => {
    if (!project) return;
    ref.current.querySelector('h3').focus({ preventScroll: true });
    ref.current.scrollTop = 0;
  }, [project]);

  return (
    <dialog
      ref={ref}
      className="dialog"
      aria-labelledby="dialog-title"
      onClose={onClose}
      onClick={(event) => {
        // a click on the backdrop lands on the dialog element itself
        if (event.target === ref.current) onClose();
      }}
      onKeyDown={(event) => {
        if (event.key === 'ArrowRight') onStep(1);
        if (event.key === 'ArrowLeft') onStep(-1);
      }}
    >
      {project && (
        <>
          <Batik motif={motif} className="dialog-strip" rowHeight={24} />
          <div className="dialog-body">
            <div className="dialog-bar">
              <span className="dialog-count">
                {t('{a} of {b}', { a: position, b: total })}
              </span>
              <button type="button" className="chip" onClick={() => onStep(-1)}>
                {t('Previous')}
              </button>
              <button type="button" className="chip" onClick={() => onStep(1)}>
                {t('Next')}
              </button>
              <button type="button" className="chip dialog-close" onClick={onClose}>
                {t('Close')}
              </button>
            </div>
            <div className="dialog-meta">
              <span>
                {project.year} · {t(kinds[project.kind])}
              </span>
              <span className="status" data-status={project.status}>
                {t(project.status)}
              </span>
            </div>
            <h3 id="dialog-title" tabIndex={-1}>{project.title}</h3>
            <p className="work-role">
              {t(project.role)} · {t(project.context)}
            </p>
            {project.links.length > 0 && (
              <p className="dialog-links">
                {project.links.map((link) => (
                  <ExternalLink
                    key={link.href}
                    className={link.type === 'code' ? 'button ghost' : 'button'}
                    href={link.href}
                  >
                    {t(link.label)}
                  </ExternalLink>
                ))}
              </p>
            )}
            {(project.images || []).slice(0, 1).map((image) => (
              <figure className="dialog-figure" key={image.src}>
                <img src={image.src} alt={image.alt} loading="lazy" />
                {image.caption && <figcaption>{t(image.caption)}</figcaption>}
              </figure>
            ))}
            <p>{t(project.summary)}</p>
            {project.points.length > 0 && (
              <ul className="points">
                {project.points.map((point) => (
                  <li key={point}>{t(point)}</li>
                ))}
              </ul>
            )}
            <ul className="tags" aria-label={t('Technology')}>
              {project.stack.map((tech) => (
                <li key={tech}>{t(tech)}</li>
              ))}
            </ul>
            {(project.images || []).slice(1).map((image) => (
              <figure className="dialog-figure" key={image.src}>
                <img src={image.src} alt={image.alt} loading="lazy" />
                {image.caption && <figcaption>{t(image.caption)}</figcaption>}
              </figure>
            ))}
          </div>
        </>
      )}
    </dialog>
  );
}

export default function App() {
  const [theme, setTheme] = usePreference('theme', pickTheme, 'light');
  const [motif, setMotif] = usePreference('motif', pickMotif, batikMotifs[0]);
  const { t, lang, setLang } = useLanguage();
  const cvHref = (lang === 'id' && profile.cvId) || profile.cv;
  const [filter, setFilter] = useState('all');
  const [showAll, setShowAll] = useState(false);
  const [selected, setSelected] = useState(null);
  const [topProject, setTopProject] = useState(null);
  const deckRef = useRef(null);
  const active = useActiveSection(NAV_IDS);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const matching = filter === 'all' ? projects : projects.filter((p) => p.kind === filter);
  // the featured cut only applies to the unfiltered view
  const expanded = showAll || filter !== 'all';
  const shown = expanded ? matching : matching.filter((p) => p.featured);
  const hidden = matching.length - shown.length;
  // a top card that the filter removed falls back to the first one
  const top = Math.max(0, shown.indexOf(topProject));

  const pick = (project) => {
    setTopProject(project);
    // the pile sits above the index and may be out of view
    deckRef.current.scrollIntoView();
  };

  const selectedIndex = shown.indexOf(selected);
  const step = (offset) => {
    if (selectedIndex < 0) return;
    setSelected(shown[(selectedIndex + offset + shown.length) % shown.length]);
  };

  return (
    <>
      <a className="skip" href="#main">
        {t('Skip to content')}
      </a>

      <header className="topbar dyed">
        <a className="brand" href="#top">
          Rucirasatti<span>.</span>
        </a>
        <nav aria-label={t('Sections')}>
          {NAV.map((item) => (
            <a
              key={item.id}
              href={`#${item.id}`}
              aria-current={active === item.id ? 'true' : undefined}
            >
              {t(item.label)}
            </a>
          ))}
        </nav>
        <button
          type="button"
          className="lang-toggle"
          lang={lang === 'id' ? 'en' : 'id'}
          aria-label={lang === 'id' ? 'EN: switch to English' : 'ID: ganti ke Bahasa Indonesia'}
          title={lang === 'id' ? 'English' : 'Bahasa Indonesia'}
          onClick={() => setLang(lang === 'id' ? 'en' : 'id')}
        >
          {lang === 'id' ? 'EN' : 'ID'}
        </button>
        <button
          type="button"
          className="theme-toggle"
          aria-label={t(theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode')}
          title={t(theme === 'dark' ? 'Light mode' : 'Dark mode')}
          onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
        >
          <ThemeIcon />
        </button>
      </header>

      <main id="main">
        <section className="hero dyed" id="top">
          <Canting motif={motif} stroke={HERO_STROKE} />
          <div className="hero-text">
            <h1>
              {firstName}
              <br />
              {lastNames}
            </h1>
            <p className="hero-role">
              {t(profile.role)}, {t(profile.location)}
            </p>
            <p className="lede">{t(profile.intro)}</p>
            <p className="availability">{t(availability)}</p>
            <p className="actions">
              <a className="button" href={cvHref} download>
                {t('Download CV')}
              </a>
              <a className="button ghost" href={`mailto:${profile.email}`}>
                {profile.email}
              </a>
            </p>
            <p className="link-row">
              <ExternalLink href={profile.github}>GitHub</ExternalLink>
              <ExternalLink href={profile.linkedin}>LinkedIn</ExternalLink>
            </p>
          </div>
          {photo && <Portrait motif={motif} />}
          <div className="hero-foot">
            <p>{t('Move across the cloth to draw batik. Every motif here is code.')}</p>
            <div className="motifs" role="group" aria-label={t('Batik motif')}>
              {batikMotifs.map((name) => (
                <button
                  key={name}
                  type="button"
                  className="chip"
                  aria-pressed={motif === name}
                  onClick={() => setMotif(name)}
                >
                  {name}
                </button>
              ))}
            </div>
          </div>
        </section>

        <section id="work" className="dyed night">
          <SectionHead title={t('Projects')}>
            <div className="filters" role="group" aria-label={t('Filter projects')}>
              {FILTERS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className="chip"
                  aria-pressed={filter === item.id}
                  onClick={() => setFilter(item.id)}
                >
                  {t(item.label)}
                </button>
              ))}
            </div>
          </SectionHead>
          <div className="showcase">
            <div className="showcase-deck" ref={deckRef}>
              <ProjectDeck
                projects={shown}
                top={top}
                onTop={setTopProject}
                renderCard={(project, index) => (
                  <ProjectCard
                    project={project}
                    motif={batikMotifs[(batikMotifs.indexOf(motif) + index) % batikMotifs.length]}
                    onOpen={setSelected}
                  />
                )}
              />
            </div>
            <ol className="works">
              {shown.map((project, index) => (
                <ProjectRow
                  key={project.title}
                  project={project}
                  number={index + 1}
                  current={index === top}
                  onPick={pick}
                />
              ))}
            </ol>
          </div>
          {filter === 'all' && (
            <p className="works-more">
              <button type="button" className="button ghost" onClick={() => setShowAll(!showAll)}>
                {showAll
                  ? t('Show selected projects only')
                  : t('Show {n} more projects', { n: hidden })}
              </button>
            </p>
          )}
        </section>

        <section id="about">
          <SectionHead title={t('About')} />
          <div className="about">
            <div className="about-text">
              {about.map((paragraph) => (
                <p key={paragraph}>{t(paragraph)}</p>
              ))}
            </div>
            <aside className="about-side">
              <h3>{t('Core stack')}</h3>
              <ul className="patchwork">
                {coreStack.map((item) => (
                  <li className="patch" key={item}>
                    <TechIcon name={item} />
                    <span>{t(item).replace('/', '/​')}</span>
                  </li>
                ))}
                {Array.from({ length: sparePatches }, (_, index) => (
                  <li className="patch plain-cloth" key={index} aria-hidden="true">
                    <Batik motif={motif} />
                  </li>
                ))}
              </ul>
            </aside>
          </div>
          <dl className="facts">
            {facts.map((fact) => (
              <div key={fact.label}>
                <dt>{fact.value}</dt>
                <dd>{t(fact.label)}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section id="experience">
          <SectionHead title={t('Experience')} />
          <div className="kain">
            <Batik motif={motif} className="kain-cloth" />
          <ol className="timeline">
            {experience.map((job) => (
              <li key={job.title + job.dates}>
                <p className="timeline-dates">{t(job.dates)}</p>
                <div>
                  <h3>{t(job.title)}</h3>
                  <p className="timeline-org">{t(job.org)}</p>
                  <ul className="points">
                    {job.points.map((point) => (
                      <li key={point}>{t(point)}</li>
                    ))}
                  </ul>
                </div>
              </li>
            ))}
          </ol>
          </div>
        </section>

        <section id="research" className="dyed">
          <SectionHead title={t('Research and publications')} />
          <ul className="research">
            {research.map((item) => (
              <li key={item.title}>
                <p className="research-meta">
                  {t(item.type)} · {item.year}
                </p>
                <h3>
                  {item.href ? (
                    <ExternalLink href={item.href}>{item.title}</ExternalLink>
                  ) : (
                    item.title
                  )}
                </h3>
                <p>
                  {item.venue}. {t(item.note)}
                </p>
              </li>
            ))}
          </ul>
        </section>

        <section id="skills">
          <SectionHead title={t('Skills and education')} />
          <div className="columns">
            <div>
              {skills.map((group) => (
                <div className="skill-group" key={group.group}>
                  <h3>{t(group.group)}</h3>
                  <ul className="skill-list">
                    {group.items.map((item) => (
                      <li key={item}>
                        <TechIcon name={item} />
                        <span>{t(item).replace('/', '/​')}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
            <div>
              <h3>{t('Education')}</h3>
              <ul className="plain">
                {education.map((item) => (
                  <li key={item.school}>
                    <strong>{item.school}</strong>
                    <span className="muted"> · {item.dates}</span>
                    <br />
                    {t(item.detail)}
                  </li>
                ))}
              </ul>
              <h3>{t('Certifications')}</h3>
              <ul className="plain compact">
                {certifications.map((item) => (
                  <li key={item.name}>
                    {item.href ? <ExternalLink href={item.href}>{item.name}</ExternalLink> : <Inline parts={item.parts} />}
                    {item.rest && `, ${item.rest}`}
                    {item.points.length > 0 && (
                      <ul className="cert-points">
                        {item.points.map((point) => (
                          <li key={point}>
                            <Inline parts={inlineParts(t(point))} />
                          </li>
                        ))}
                      </ul>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        <section id="contact" className="contact dyed night">
          <Canting motif={motif} stroke={CONTACT_STROKE} />
          <SectionHead title={t('Need a portal, an ERP, or a model?')} />
          <p className="lede">
            {t('I have built all three. Email is the fastest way to reach me.')}
          </p>
          <p className="actions">
            <a className="button" href={`mailto:${profile.email}`}>
              {profile.email}
            </a>
            <a className="button ghost" href={cvHref} download>
              {t('Download CV')}
            </a>
          </p>
          <p className="link-row">
            <ExternalLink href={profile.linkedin}>LinkedIn</ExternalLink>
            <ExternalLink href={profile.github}>GitHub</ExternalLink>
          </p>
        </section>
      </main>

      <footer className="footer">
        <div className="footer-row">
          <p suppressHydrationWarning>
            © {new Date().getFullYear()} {profile.name}
          </p>
          <a href="#top">{t('Back to top')}</a>
        </div>
      </footer>

      <ProjectDialog
        project={selected}
        position={selectedIndex + 1}
        total={shown.length}
        motif={motif}
        onClose={() => setSelected(null)}
        onStep={step}
      />
    </>
  );
}
