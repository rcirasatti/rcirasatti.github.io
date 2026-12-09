// Adds an Indonesian version of every new English text to src/data/translations.json.
// Run by the deploy workflow. Existing entries are never changed, so corrections made in the CMS stay.
// A text that cannot be translated safely is skipped: the site shows it in English and the next run retries.
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { cvTexts } from './cv-data.mjs';

const FILE = 'src/data/translations.json';
const API = process.env.TRANSLATE_API || 'https://api.mymemory.translated.net/get';
const MAX_BYTES = 480; // the service accepts 500 bytes per request
const MONTHS = { May: 'Mei', Aug: 'Agu', Oct: 'Okt', Dec: 'Des', Present: 'sekarang' };

const read = (file) => JSON.parse(readFileSync(file, 'utf8'));
const site = (name) => read(`src/data/site/${name}.json`);

// Job titles, organisations, technologies, and titles of works stay as written.
function collect() {
  const { role, location, intro, availability } = site('profile');
  const about = site('about');
  const jobs = site('experience').items;
  const texts = [role, location, intro, availability, ...(about.paragraphs || [])];
  texts.push(...(about.facts || []).map((fact) => fact.label));
  texts.push(...jobs.flatMap((job) => job.points || []));
  texts.push(...site('research').items.flatMap((item) => [item.type, item.note]));
  texts.push(...site('skills').groups.map((group) => group.group));
  texts.push(...site('education').items.map((item) => item.detail));
  for (const name of readdirSync('src/data/projects').filter((file) => file.endsWith('.json'))) {
    const project = read(`src/data/projects/${name}`);
    texts.push(project.role, project.context, project.summary, ...(project.points || []));
    texts.push(...(project.links || []).map((link) => link.label));
    texts.push(...(project.images || []).map((image) => image.caption));
  }
  // the CV's own wording, so the Indonesian CV follows (scripts/cv-data.mjs)
  texts.push(...cvTexts());
  // a bare address such as polines.ac.id needs no translation
  return {
    texts: [...new Set(texts)].filter((text) => text?.trim() && !/^\S+\.\S+$/.test(text)),
    dates: [...new Set(jobs.map((job) => job.dates))].filter(Boolean),
  };
}

const bytes = (text) => Buffer.byteLength(text);

// Splits a long text at its sentences so that each request stays under the limit.
function split(text) {
  const parts = [];
  for (const sentence of text.split(/(?<=[.!?])\s+(?=[A-Z])/)) {
    const joined = parts.length ? `${parts.at(-1)} ${sentence}` : sentence;
    if (parts.length && bytes(joined) <= MAX_BYTES) parts[parts.length - 1] = joined;
    else parts.push(sentence);
  }
  return parts;
}

const numbers = (text) => (text.match(/\d+/g) || []).sort().join(' ');
const ENTITIES = { '&#39;': "'", '&quot;': '"', '&lt;': '<', '&gt;': '>', '&amp;': '&' };
const quotaError = () => Object.assign(new Error('daily quota used up'), { quota: true });

async function request(text) {
  if (bytes(text) > MAX_BYTES) throw new Error('sentence is too long');
  const query = new URLSearchParams({ q: text, langpair: 'en|id' });
  const response = await fetch(`${API}?${query}`, { signal: AbortSignal.timeout(15000) });
  if (response.status === 429) throw quotaError();
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  const data = await response.json();
  const result = (data.responseData?.translatedText || '')
    .replace(/&(#39|quot|lt|gt|amp);/g, (entity) => ENTITIES[entity])
    .trim();
  // the service reports a used-up quota inside a normal reply
  if (data.quotaFinished || Number(data.responseStatus) === 429 || /MYMEMORY WARNING/i.test(result)) {
    throw quotaError();
  }
  if (Number(data.responseStatus) !== 200 || !result) throw new Error('no translation');
  if (numbers(result) !== numbers(text)) throw new Error('numbers changed');
  if (result.length > text.length * 2.5 + 20 || result.length < text.length * 0.3) {
    throw new Error('unlikely length');
  }
  return result;
}

// Technical terms stay in English in the Indonesian texts (the user's choice): when the source uses the
// English term and the service rendered it in Indonesian, the English term is put back.
const TERMS = [
  ['website', /situs (web|website)/gi],
  ['dashboard', /dasbor/gi],
  ['outlier', /pencilan/gi],
  ['database', /basis data/gi],
  ['template', /templat\b/gi],
  ['supplier', /pemasok/gi],
  ['offline', /luring/gi],
  ['online', /daring/gi],
  ['mobile', /seluler/gi],
  ['unit test', /(pengujian|tes|uji) unit/gi],
  ['sitemap', /peta situs/gi],
  ['dataset', /kumpulan data/gi],
  ['framework', /kerangka( kerja)?/gi],
  ['deploy', /penyebaran|penerapan/gi],
  ['frontend', /ujung depan/gi],
  ['backend', /ujung belakang/gi],
];

function keepTerms(en, id) {
  let result = id;
  for (const [term, indonesian] of TERMS) {
    if (!en.toLowerCase().includes(term)) continue;
    result = result.replace(indonesian, (found) =>
      found[0] === found[0].toUpperCase() ? term[0].toUpperCase() + term.slice(1) : term,
    );
  }
  return result;
}

const manual = read('src/data/id.json');
const items = read(FILE).items || [];
const known = new Set([...Object.keys(manual), ...items.map((item) => item.en)]);
const { texts, dates } = collect();
const added = [];

for (const en of dates.filter((text) => !known.has(text))) {
  const id = en.replace(/[A-Za-z]+/g, (word) => MONTHS[word] || word);
  if (id !== en) added.push({ en, id });
}

for (const en of texts.filter((text) => !known.has(text))) {
  try {
    const parts = [];
    for (const part of split(en)) parts.push(await request(part));
    added.push({ en, id: keepTerms(en, parts.join(' ')) });
  } catch (error) {
    console.log(`::warning::Left in English (${error.message}): ${en.replace(/\s+/g, ' ')}`);
    if (error.quota) break;
  }
}

if (added.length) {
  writeFileSync(FILE, `${JSON.stringify({ items: [...added, ...items] }, null, 2)}\n`);
}
console.log(`${added.length} added`);
