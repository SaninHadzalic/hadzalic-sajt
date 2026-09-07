'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { createServer } = require('../serve.js');
const root = path.resolve(__dirname, '..', 'dist');

(async () => {
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  for (const match of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)) {
    if (/application\/ld\+json/.test(match[1])) JSON.parse(match[2]);
    else if (!/\bsrc=/.test(match[1]) && match[2].trim()) new vm.Script(match[2]);
  }
  for (const privateFile of ['index.backup.html', '.git', '.claude', '.agents', 'serve.js', 'netlify.toml']) {
    assert.equal(fs.existsSync(path.join(root, privateFile)), false, privateFile + ' must not be published');
  }
  const server = createServer(root);
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const origin = 'http://127.0.0.1:' + server.address().port;
  let count = 0;
  try {
    const routes = fs.readFileSync(path.join(root, '_redirects'), 'utf8').split(/\r?\n/)
      .filter(line => line.trim() && !line.startsWith('#')).map(line => line.split(/\s+/)[0].replace('*', 'test-article'));
    const sitemapRoutes = [...fs.readFileSync(path.join(root, 'sitemap.xml'), 'utf8')
      .matchAll(/<loc>https:\/\/hadzalic\.co([^<]*)<\/loc>/g)].map(match => match[1] || '/');
    for (const route of new Set(['/', ...routes, ...sitemapRoutes])) {
      for (const suffix of ['', '?utm_source=test', '/']) {
        const response = await fetch(origin + (route === '/' && suffix === '/' ? '/' : route + suffix));
        assert.equal(response.status, 200, route + suffix);
        const staticPath = path.join(root, route.slice(1), 'index.html');
        const expected = fs.existsSync(staticPath) ? fs.readFileSync(staticPath, 'utf8') : html;
        assert.equal(await response.text(), expected, 'Expected route document at ' + route);
        count++;
      }
    }
    for (const route of ['/does-not-exist', '/usluge/not-a-service', '/info/missing', '/missing.js', '/index.backup.html']) {
      const response = await fetch(origin + route);
      assert.equal(response.status, 404, route);
      assert.match(await response.text(), /Ova stranica nije pronađena/);
      count++;
    }
    const css = await fetch(origin + '/css/style.css');
    assert.equal(css.status, 200); assert.match(css.headers.get('content-type'), /text\/css/);
    const head = await fetch(origin + '/kontakt', { method: 'HEAD' });
    assert.equal(head.status, 200); assert.equal(await head.text(), '');
    console.log('PASS: ' + count + ' route checks, CSS, HEAD, script syntax, JSON-LD and public file allowlist.');
  } finally { await new Promise(resolve => server.close(resolve)); }
})().catch(error => { console.error(error); process.exitCode = 1; });
