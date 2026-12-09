'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const seo = require('../js/seo.js');
const hours = require('../js/business-hours.js');
const root = path.resolve(__dirname, '..', 'dist');
const titles = new Set();
for (const route of Object.keys(seo.pages)) {
  const html = fs.readFileSync(path.join(root, route.slice(1), 'index.html'), 'utf8');
  const meta = seo.get(route);
  const title = html.match(/<title>([^<]+)<\/title>/)[1];
  assert.ok(!titles.has(title), 'Duplicate title: ' + route); titles.add(title);
  assert.ok(html.includes('<link rel="canonical" href="' + meta.canonical + '">'), route);
  assert.ok(html.includes('<div class="page active" id="' + meta.pageId + '">'), route);
  assert.equal([...html.matchAll(/class="page active"/g)].length, 1);
  assert.ok(html.includes('Mo-Su 09:00-15:00'));
  assert.ok(html.includes('"postalCode": "31300"'));
  assert.ok(!html.includes('"reviewCount": "200"'));
  if (route.startsWith('/usluge/')) {
    assert.match(html, /id="spTitle">[^<]+<\/h1>/, 'Static service H1: ' + route);
    assert.match(html, /id="spDesc">[^<\s]|id="spDesc"><div/, 'Static description: ' + route);
  }
}
// Sunday, opening boundary, closing boundary and winter daylight-saving offset.
for (const [date, expected] of [
  ['2026-09-06T06:59:00Z', false], ['2026-09-06T07:00:00Z', true],
  ['2026-09-06T12:59:00Z', true], ['2026-09-06T13:00:00Z', false],
  ['2026-12-06T07:59:00Z', false], ['2026-12-06T08:00:00Z', true],
  ['2026-12-06T14:00:00Z', false]
]) assert.equal(hours.isOpen(new Date(date)), expected, date);
assert.equal(seo.get('/usluge/carplay/?utm_source=test').canonical, 'https://hadzalic.co/usluge/carplay');
assert.equal(seo.get('/booking').canonical, 'https://hadzalic.co/zakazi');
assert.equal(seo.get('/admin').robots, 'noindex, follow');
console.log('PASS: ' + Object.keys(seo.pages).length + ' unique route titles/canonicals, static service content, address/schema and 7 Belgrade hours boundary checks.');
