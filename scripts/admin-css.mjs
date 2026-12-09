// The CMS preview reuses the site stylesheet and the CV layout, so copy them next to the admin page.
import { copyFileSync, mkdirSync } from 'node:fs';

mkdirSync('public/admin', { recursive: true });
copyFileSync('src/index.css', 'public/admin/site.css');
copyFileSync('scripts/cv-render.mjs', 'public/admin/cv-render.mjs');
