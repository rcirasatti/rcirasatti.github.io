// Writes the rendered page into dist/index.html, so it can be read without JavaScript.
import { readFileSync, writeFileSync } from 'node:fs';
import { StrictMode, createElement } from 'react';
import { renderToString } from 'react-dom/server';
import { createServer } from 'vite';

const vite = await createServer({
  server: { middlewareMode: true, ws: false },
  appType: 'custom',
  logLevel: 'error',
});

try {
  const { default: App } = await vite.ssrLoadModule('/src/App.jsx');
  const markup = renderToString(createElement(StrictMode, null, createElement(App)));
  const file = 'dist/index.html';
  const html = readFileSync(file, 'utf8');
  const slot = '<div id="root"></div>';
  if (!html.includes(slot)) throw new Error('No empty #root in ' + file);
  writeFileSync(file, html.replace(slot, () => `<div id="root">${markup}</div>`));
} finally {
  await vite.close();
}
