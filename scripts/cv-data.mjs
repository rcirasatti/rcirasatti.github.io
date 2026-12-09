// Gathers the CV from the same CMS data as the website, so everything is entered once:
// - projects, experience, education, certifications and research come from the website menus;
//   each item has a "cv" block that says whether it shows on the full CV, the short CV, or neither,
//   and may replace its title, dates, or points with CV-only wording;
// - the summary, phone, skills and organizations come from the CV menu (src/data/cv/cv.json);
// - Indonesian uses the website's translations (src/data/id.json and src/data/translations.json),
//   and month names are converted here.
import { readFileSync, readdirSync } from 'node:fs';

const read = (file) => JSON.parse(readFileSync(file, 'utf8'));
const site = (name) => read(`src/data/site/${name}.json`);

// Where an item shows: none, the full CV, both CVs, or the short CV only.
// A missing value means the full CV only; a project never edited for the CV stays off it.
export const SHOW = { none: 'none', full: 'full', both: 'both', short: 'short' };
const shows = (item, variant, fallback = SHOW.full) => {
  const value = item?.cv?.show || fallback;
  return variant === 'short' ? value === SHOW.both || value === SHOW.short : value === SHOW.full || value === SHOW.both;
};

const filled = (list) => (Array.isArray(list) ? list.filter((text) => text && String(text).trim()) : []);
const pick = (override, fallback) => (filled(override).length ? filled(override) : filled(fallback));
// The short CV keeps one point per item so it fits on a page.
const cut = (points, variant) => (variant === 'short' ? points.slice(0, 1) : points);

// "CV. OmahIoT, Semarang" → org and location
function splitPlace(text) {
  const at = text.lastIndexOf(', ');
  return at < 0 ? { org: text, location: '' } : { org: text.slice(0, at), location: text.slice(at + 2) };
}

// A project's first live site, demo, source or document becomes the link on its title.
function linked(title, links = []) {
  const order = ['live', 'demo', 'code', 'doc'];
  const link = [...links].sort((a, b) => order.indexOf(a.type) - order.indexOf(b.type))[0];
  return link?.href ? `[${title}](${link.href})` : title;
}

const MONTHS = { May: 'Mei', Aug: 'Agu', Oct: 'Okt', Dec: 'Des', Present: 'Sekarang' };

export function dictionary() {
  const automatic = read('src/data/translations.json').items || [];
  return new Map([...Object.entries(read('src/data/id.json')), ...automatic.map((item) => [item.en, item.id])]);
}

function translator(lang) {
  if (lang !== 'id') return { text: (text) => text, date: (text) => text };
  const words = dictionary();
  return {
    text: (text) => (text && words.get(text)) || text,
    date: (text) => String(text || '').replace(/\b(May|Aug|Oct|Dec|Present)\b/g, (month) => MONTHS[month]),
  };
}

function projectFiles() {
  return readdirSync('src/data/projects')
    .filter((file) => file.endsWith('.json'))
    .map((file) => read(`src/data/projects/${file}`));
}

// The CV in English, before translation: the same shape scripts/cv-render.mjs draws.
function english(variant) {
  const cv = read('src/data/cv/cv.json');
  const profile = site('profile');
  const education = site('education');
  const bare = (url) => url.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '');

  const contact = [
    { text: profile.location },
    cv.phone && { text: cv.phone },
    { text: profile.email, href: `mailto:${profile.email}` },
    profile.linkedin && { text: bare(profile.linkedin), href: profile.linkedin.replace(/\/$/, '') },
    cv.website && { text: bare(cv.website), href: cv.website.replace(/\/$/, '') },
  ].filter(Boolean);

  const work = site('experience').items
    .filter((job) => shows(job, variant))
    .map((job) => {
      const { org, location } = splitPlace(job.org);
      return { org, role: job.cv?.role || job.title, location, dates: job.dates, points: cut(pick(job.cv?.points, job.points), variant) };
    });

  const projects = projectFiles()
    .filter((project) => shows(project, variant, SHOW.none))
    .sort((a, b) => (a.cv?.order ?? 0) - (b.cv?.order ?? 0))
    .map((project) => ({
      title: project.cv?.title || linked(project.title, project.links),
      dates: project.cv?.dates || String(project.year || '').replace(/\s*–\s*/, ' – '),
      tech: project.cv?.tech || filled(project.stack).join(', '),
      points: cut(pick(project.cv?.points, project.points), variant),
    }));

  const publications = site('research').items
    .filter((item) => shows(item, variant))
    .map((item) => item.cv?.text || `${item.href ? `["${item.title},"](${item.href})` : `"${item.title},"`} ${item.venue} (${item.year}). ${item.note}`);

  const certifications = (education.certifications || [])
    .filter((cert) => shows(cert, variant))
    .map((cert) => ({
      title: cert.title,
      issuer: cert.issuer || '',
      year: cert.year,
      points: variant === 'short' ? [] : filled(cert.points),
    }));

  const schools = education.items
    .filter((item) => shows(item, variant))
    .map((item) => ({
      school: item.school,
      degree: item.cv?.degree || item.detail,
      location: item.location || '',
      dates: item.cv?.dates || item.dates,
      points: cut(filled(item.cv?.points), variant),
    }));

  const organizations = (cv.organizations || [])
    .filter((item) => shows(item, variant))
    .map((item) => ({ org: item.org, role: item.role, location: item.location || '', dates: item.dates, points: cut(filled(item.points), variant) }));

  return {
    name: profile.name.toUpperCase(),
    contact,
    summary: cv.summary,
    work,
    projects,
    publications,
    skills: (cv.skills || []).map((group) => ({ group: group.group, items: group.items })),
    certifications,
    education: schools,
    organizations,
  };
}

// variant: 'full' or 'short'; lang: 'en' or 'id'
export function cvData(variant, lang) {
  const data = english(variant);
  const { text: t, date } = translator(lang);
  const points = (list) => list.map(t);
  return {
    name: data.name,
    contact: data.contact,
    summary: t(data.summary),
    work: data.work.map((job) => ({ org: t(job.org), role: t(job.role), location: t(job.location), dates: date(job.dates), points: points(job.points) })),
    projects: data.projects.map((project) => ({ title: t(project.title), dates: date(project.dates), tech: t(project.tech), points: points(project.points) })),
    publications: points(data.publications),
    skills: data.skills.map((group) => ({ group: t(group.group), items: t(group.items) })),
    certifications: data.certifications.map((cert) => ({ title: t(cert.title), issuer: t(cert.issuer), year: date(cert.year), points: points(cert.points) })),
    education: data.education.map((school) => ({ school: t(school.school), degree: t(school.degree), location: t(school.location), dates: date(school.dates), points: points(school.points) })),
    organizations: data.organizations.map((org) => ({ org: t(org.org), role: t(org.role), location: t(org.location), dates: date(org.dates), points: points(org.points) })),
  };
}

// ---- The short CV (one page, the layout of the earlier one-page CV). Each item may give
// CV-ringkas wording (shortPoints, short); without it the website text is used.
const lowerFirst = (text) => (text ? text[0].toLowerCase() + text.slice(1) : text);
const JOIN = {
  en: { publications: '**Publications:** co-authored ', and: '; and ' },
  id: { publications: '**Publikasi:** turut menulis ', and: '; dan ' },
};

function shortEnglish() {
  const cv = read('src/data/cv/cv.json');
  const education = site('education');
  const variant = 'short';

  const work = site('experience').items
    .filter((job) => shows(job, variant))
    .map((job) => {
      const { org, location } = splitPlace(job.org);
      return { role: job.cv?.role || job.title, org, location, dates: job.dates, points: pick(job.cv?.shortPoints, job.points) };
    });

  const projects = projectFiles()
    .filter((project) => shows(project, variant, SHOW.none))
    .sort((a, b) => (a.cv?.order ?? 0) - (b.cv?.order ?? 0))
    .map((project) => project.cv?.short || `**${linked(project.title, project.links)} (${project.year}):** ${project.summary}`);

  const publications = site('research').items
    .filter((item) => shows(item, variant))
    .map((item) => item.cv?.short || `${item.href ? `["${item.title},"](${item.href})` : `"${item.title},"`} ${item.venue} (${item.year})`);

  const schools = education.items
    .filter((item) => shows(item, variant))
    .map((item) => ({ school: item.school, detail: item.detail, dates: item.cv?.dates || item.dates, points: filled(item.cv?.shortPoints) }));

  const organizations = (cv.organizations || [])
    .filter((item) => shows(item, variant))
    .map((item) => ({ org: item.org, role: item.role, dates: item.dates, point: filled(item.points)[0] || '' }));

  return {
    summary: cv.shortSummary || cv.summary,
    work,
    projects,
    publications,
    skills: cv.shortSkills?.length ? cv.shortSkills : cv.skills || [],
    education: schools,
    certifications: filled(cv.shortCertifications),
    organizations,
  };
}

// The short CV in 'en' or 'id': the shape scripts/cv-render.mjs shortBody draws.
export function cvShortData(lang) {
  const data = shortEnglish();
  const { text: t, date } = translator(lang);
  const words = JOIN[lang] || JOIN.en;
  const full = english('full');
  const highlights = data.projects.map(t);
  if (data.publications.length) highlights.push(words.publications + data.publications.map(t).join(words.and) + '.');
  return {
    name: full.name,
    contact: full.contact,
    summary: t(data.summary),
    work: data.work.map((job) => ({ role: t(job.role), org: t(job.org), location: t(job.location), dates: date(job.dates), points: job.points.map(t) })),
    highlights,
    skills: data.skills.map((group) => ({ group: t(group.group), items: t(group.items) })),
    education: data.education.map((school) => ({ school: t(school.school), detail: t(school.detail), dates: date(school.dates), points: school.points.map(t) })),
    certifications: data.certifications.map(t),
    organizations: data.organizations.map((org) =>
      `${t(org.org)}, ${t(org.role)} (${date(org.dates)})${org.point ? `; ${lowerFirst(t(org.point))}` : '.'}`),
  };
}

// Every English text of the full CV, for scripts/translate.mjs. Names and titles stay as written,
// and a text with a link or bold mark is left for a person to translate in the CMS.
export function cvTexts() {
  const data = english('full');
  const texts = [
    data.summary,
    ...data.work.flatMap((job) => [job.location, ...job.points]),
    ...data.projects.flatMap((project) => project.points),
    ...data.skills.flatMap((group) => [group.group, group.items]),
    ...data.certifications.flatMap((cert) => cert.points),
    ...data.education.flatMap((school) => [school.degree, school.location, ...school.points]),
    ...data.organizations.flatMap((org) => [org.role, org.location, ...org.points]),
  ];
  const short = shortEnglish();
  texts.push(
    short.summary,
    ...short.work.flatMap((job) => job.points),
    ...short.projects,
    ...short.publications,
    ...short.skills.flatMap((group) => [group.group, group.items]),
    ...short.education.flatMap((school) => [school.detail, ...school.points]),
    ...short.certifications,
  );
  return texts.filter((text) => text && !/\]\(|\*\*/.test(text));
}
