'use strict';
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const output = path.join(root, 'dist');
// Explicit public allowlist: do not publish backups or development settings.
const entries = ['index.html', 'privatnost.html', '404.html', '_redirects', 'robots.txt', 'sitemap.xml',
  'sw.js', 'googleec132d1c0f5d6150.html', 'css', 'js', 'images', 'video'];
fs.mkdirSync(output, { recursive: true });
for (const entry of entries) {
  const source = path.join(root, entry);
  if (!fs.existsSync(source)) throw new Error('Missing public asset: ' + entry);
  fs.cpSync(source, path.join(output, entry), { recursive: true });
}
let source = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
for (const name of ['korhex-home', 'korhex-article', 'partners']) {
  const marker = '<!-- @include ' + name + ' -->';
  if (!source.includes(marker)) throw new Error('Missing content marker: ' + name);
  source = source.replace(marker, fs.readFileSync(path.join(root, 'content', name + '.html'), 'utf8'));
}
require('./render-seo.cjs')(output, source);
console.log('Netlify publish folder ready: ' + output);
