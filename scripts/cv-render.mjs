// Draws the ATS CV as one HTML page, which scripts/build-cv.mjs prints to PDF.
// The data comes from scripts/cv-data.mjs. Text accepts [text](https://link) for a link and **text** for bold.

const HEADINGS = {
  en: {
    title: 'Resume',
    summary: 'Professional Summary',
    work: 'Work Experience',
    projects: 'Projects',
    publications: 'Publications',
    skills: 'Special Skills',
    certifications: 'Certifications',
    education: 'Education',
    organizations: 'Organizational Experience',
  },
  id: {
    title: 'CV',
    summary: 'Ringkasan Profil',
    work: 'Pengalaman Kerja',
    projects: 'Proyek',
    publications: 'Publikasi',
    skills: 'Keahlian Khusus',
    certifications: 'Sertifikat',
    education: 'Pendidikan',
    organizations: 'Pengalaman Organisasi',
  },
};

// Every rule sits under .cv so the CMS preview, which also loads the site stylesheet, draws it the same.
const CSS = [
  '.cv{font-family:Arial,Helvetica,sans-serif;font-size:9.3pt;line-height:1.28;color:#111;background:#fff;text-align:left}',
  '.cv *{box-sizing:border-box}',
  '.cv h1{font-family:inherit;font-size:20pt;font-weight:bold;line-height:1.28;margin:0 0 1px;padding:0;color:#1f3a5f;letter-spacing:.5px;text-transform:none}',
  '.cv .contact{font-size:8.6pt;margin-bottom:3px;color:#333;padding-bottom:3px;border-bottom:3px solid #1f3a5f}',
  '.cv h2{font-family:inherit;font-size:11pt;font-weight:bold;line-height:1.28;text-transform:uppercase;color:#1f3a5f;border-bottom:1.3px solid #1f3a5f;margin:12px 0 5px;padding:0 0 2px;letter-spacing:.9px;break-after:avoid}',
  // one entry = header row (title | date), meta row (role | location), then points
  '.cv .e{margin-top:4px;break-inside:avoid}',
  '.cv .row{display:grid;grid-template-columns:minmax(0,1fr) 34mm;column-gap:3mm}',
  '.cv .d{text-align:right;white-space:nowrap;font-weight:bold}',
  '.cv .l{text-align:right;white-space:nowrap;font-style:italic;color:#333}',
  '.cv .m{font-style:italic;color:#333}',
  '.cv ul{margin:1px 0 0;padding:0 0 0 14px;list-style:disc}',
  '.cv li{margin:0 0 1px;padding:0}',
  '.cv p{margin:0}',
  // body text runs to the right margin, justified
  '.cv .w{text-align:justify}',
  '.cv a{color:inherit;text-decoration:none}',
  '.cv b{font-weight:bold}',
  '.cv .nw{white-space:nowrap}',
].join('\n');

function escape(text) {
  return String(text == null ? '' : text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

// [text](url) and **bold**; a hyphenated word such as R-squared is never split across lines.
function inline(text) {
  return escape(text)
    .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, function (_, label, href) {
      return '<a href="' + href + '">' + label + '</a>';
    })
    .replace(/\*\*(.+?)\*\*/g, '<b>$1</b>')
    .replace(/(^|[\s(>])([A-Za-z0-9]+-[A-Za-z0-9-]*[A-Za-z0-9])(?=[\s,.;:)]|$)/g, function (_, before, word) {
      return before + '<span class="nw">' + word + '</span>';
    });
}

function list(items) {
  return Array.isArray(items) ? items.filter(function (item) {
    return item != null && item !== '';
  }) : [];
}

function points(items) {
  items = list(items);
  if (!items.length) return '';
  return '<ul class="w">' + items.map(function (item) {
    return '<li>' + inline(item) + '</li>';
  }).join('') + '</ul>';
}

function row(left, right, rightClass) {
  return '<div class="row"><span>' + left + '</span><span class="' + rightClass + '">' + escape(right) + '</span></div>';
}

// Work, education and organizations: title | dates, then role | location.
function entry(title, dates, role, location, items) {
  return '<div class="e">' + row('<b>' + inline(title) + '</b>', dates, 'd') +
    (role || location ? '<div class="row m"><span>' + inline(role) + '</span><span class="l">' + escape(location) + '</span></div>' : '') +
    points(items) + '</div>';
}

function section(heading, html) {
  return html ? '<h2>' + escape(heading) + '</h2>\n' + html + '\n' : '';
}

function body(data, lang) {
  data = data || {};
  var t = HEADINGS[lang] || HEADINGS.en;
  var contact = list(data.contact).map(function (item) {
    return item.href ? '<a href="' + escape(item.href) + '">' + escape(item.text) + '</a>' : escape(item.text);
  }).join(' | ');

  var out = '<h1>' + escape(data.name) + '</h1>\n<div class="contact">' + contact + '</div>\n';
  out += section(t.summary, data.summary ? '<p class="w">' + inline(data.summary) + '</p>' : '');
  out += section(t.work, list(data.work).map(function (job) {
    return entry(job.org, job.dates, job.role, job.location, job.points);
  }).join('\n'));
  out += section(t.projects, list(data.projects).map(function (project) {
    return '<div class="e">' + row('<b>' + inline(project.title) + '</b>', project.dates, 'd') +
      (project.tech ? '<div class="m">' + inline(project.tech) + '</div>' : '') + points(project.points) + '</div>';
  }).join('\n'));
  out += section(t.publications, points(data.publications));
  out += section(t.skills, points(list(data.skills).map(function (group) {
    return '**' + group.group + ':** ' + group.items;
  })));
  out += section(t.certifications, list(data.certifications).map(function (cert) {
    return '<div class="e">' + row('<b>' + inline(cert.title) + '</b>' + (cert.issuer ? ', ' + inline(cert.issuer) : ''), cert.year, 'd') +
      points(cert.points) + '</div>';
  }).join('\n'));
  out += section(t.education, list(data.education).map(function (school) {
    return entry(school.school, school.dates, school.degree, school.location, school.points);
  }).join('\n'));
  out += section(t.organizations, list(data.organizations).map(function (org) {
    return entry(org.org, org.dates, org.role, org.location, org.points);
  }).join('\n'));
  return out;
}

// The complete page that is printed to PDF.
function page(data, lang) {
  var t = HEADINGS[lang] || HEADINGS.en;
  return '<!doctype html>\n<html lang="' + (lang === 'id' ? 'id' : 'en') + '"><head><meta charset="utf-8">' +
    '<title>' + escape((data && data.name) || '') + ' - ' + t.title + '</title>\n<style>\n@page{size:A4;margin:9mm 13mm}\nbody{margin:0}\n' +
    CSS + '\n</style></head><body><div class="cv">\n' + body(data, lang) + '</div></body></html>\n';
}

export { CSS as css, body, page };
