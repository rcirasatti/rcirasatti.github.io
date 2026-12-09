// Prints the full and the short CV, in English and Indonesian, to PDF.
// Usage: node scripts/build-cv.mjs [output folder]   (default dist/cv)
// The content comes from scripts/cv-data.mjs and the layout from scripts/cv-render.mjs.
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { cvData, cvShortData } from './cv-data.mjs';
import { page, shortPage } from './cv-render.mjs';

const OUT = resolve(process.argv[2] || 'dist/cv');
// The site links the two full CVs; the short ones are only linked from the CMS.
const FILES = [
  { variant: 'full', lang: 'en', pdf: 'Rucirasatti-Nariswana-CV.pdf' },
  { variant: 'full', lang: 'id', pdf: 'Rucirasatti-Nariswana-CV-ID.pdf' },
  { variant: 'short', lang: 'en', pdf: 'Rucirasatti-Nariswana-CV-Short.pdf' },
  { variant: 'short', lang: 'id', pdf: 'Rucirasatti-Nariswana-CV-Ringkas-ID.pdf' },
];

// Chrome on the GitHub runner, Edge or Chrome on Windows. CHROME overrides both.
function findBrowser() {
  const candidates = [
    process.env.CHROME,
    'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
    'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
    'C:/Program Files/Google/Chrome/Application/chrome.exe',
    '/usr/bin/google-chrome',
    '/usr/bin/google-chrome-stable',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  ];
  const found = candidates.find((path) => path && existsSync(path));
  if (!found) throw new Error('No Chrome or Edge found to print the CV. Set CHROME to its path.');
  return found;
}

const browser = findBrowser();
const work = mkdtempSync(join(tmpdir(), 'cv-'));
mkdirSync(OUT, { recursive: true });

// The assembled CV for the preview in the CMS menu "CV (PDF)" (public/admin/preview.js).
writeFileSync(join(OUT, 'cv-data.json'), JSON.stringify({
  en: { full: cvData('full', 'en'), short: cvShortData('en') },
  id: { full: cvData('full', 'id'), short: cvShortData('id') },
}));

try {
  for (const { variant, lang, pdf } of FILES) {
    const html = join(work, `cv-${variant}-${lang}.html`);
    writeFileSync(html, variant === 'short' ? shortPage(cvShortData(lang), lang) : page(cvData(variant, lang), lang));
    const target = join(OUT, pdf);
    rmSync(target, { force: true });
    execFileSync(browser, [
      '--headless',
      '--disable-gpu',
      '--no-sandbox',
      '--no-pdf-header-footer',
      `--user-data-dir=${join(work, 'profile')}`,
      `--print-to-pdf=${target}`,
      pathToFileURL(html).href,
    ], { stdio: 'ignore', timeout: 120000 });
    if (!existsSync(target) || statSync(target).size < 1000) throw new Error(`The browser did not write ${target}`);
    console.log(`CV ${variant} ${lang}: ${target}`);
  }
} finally {
  rmSync(work, { recursive: true, force: true });
}
