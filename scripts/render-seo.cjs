'use strict';
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const seo = require('../js/seo.js');
const escape = value => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'}[c]));

module.exports = function renderSEO(output, source) {
  // Evaluate only the local literal catalogue, never the page scripts or remote data.
  const start = source.indexOf('var services = {');
  const end = source.indexOf('\nlocalStorage.removeItem("lang");', start);
  if (start < 0 || end < 0) throw new Error('Service catalogue markers changed');
  const context = {};
  vm.runInNewContext(source.slice(start, end), context, {timeout: 1000});
  const services = context.services;

  function render(route) {
    const meta = seo.get(route);
    let html = source.replace(/<title>[^<]*<\/title>/, '<title>' + escape(meta.title) + '</title>');
    for (const [attribute, key, value] of [
      ['name', 'description', meta.description], ['name', 'robots', meta.robots],
      ['property', 'og:title', meta.title], ['property', 'og:description', meta.description],
      ['property', 'og:url', meta.canonical], ['name', 'twitter:title', meta.title],
      ['name', 'twitter:description', meta.description], ['property', 'og:image', meta.image],
      ['name', 'twitter:image', meta.image], ['property', 'og:type', meta.pageId === 'page-korhex-article' ? 'article' : 'website']
    ]) {
      html = html.replace(new RegExp('<meta ' + attribute + '="' + key + '" content="[^"]*">'),
        '<meta ' + attribute + '="' + key + '" content="' + escape(value) + '">');
    }
    html = html.replace(/<link rel="canonical" href="[^"]*">/, '<link rel="canonical" href="' + meta.canonical + '">');
    html = html.replace(/<div class="page(?: active)?" id="([^"]+)">/g,
      (_, id) => '<div class="page' + (id === meta.pageId ? ' active' : '') + '" id="' + id + '">');
    if (route.startsWith('/usluge/')) {
      const service = services[route.split('/')[2]];
      if (!service) throw new Error('Missing service for ' + route);
      for (const [id, content] of [
        ['spIcon', escape(service.icon)], ['spTitle', escape(service.title)],
        ['spSubtitle', escape(service.subtitle)], ['spDesc', service.desc],
        ['spModels', service.models.map(model => '<span class="model-tag">' + escape(model) + '</span>').join('')],
        ['spBenefits', '<ul>' + service.benefits.map(benefit => '<li>' + escape(benefit) + '</li>').join('') + '</ul>']
      ]) {
        const pattern = new RegExp('(<(h1|p|div|span)[^>]*\\bid="' + id + '"[^>]*>)(</\\2>)');
        if (!pattern.test(html)) throw new Error('Missing empty template slot: ' + id);
        html = html.replace(pattern, (_, open, tag, close) => open + content + close);
      }
      html = html.replace(/href="#" id="spWaBtn"/, 'href="https://wa.me/381600779443" id="spWaBtn"');
    }
    if (meta.pageId === 'page-korhex-article') {
      html = html.replace('</head>', '<script type="application/ld+json" id="korhexArticleSchema">' + JSON.stringify(seo.article) + '</script>\n</head>');
    }
    return html;
  }
  for (const route of Object.keys(seo.pages)) {
    const target = path.join(output, route === '/' ? '' : route.slice(1));
    fs.mkdirSync(target, {recursive: true});
    fs.writeFileSync(path.join(target, 'index.html'), render(route));
  }
  const sitemap = '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
    Object.keys(seo.pages).map(route => '  <url><loc>' + seo.get(route).canonical + '</loc></url>').join('\n') + '\n</urlset>\n';
  fs.writeFileSync(path.join(output, 'sitemap.xml'), sitemap);
  console.log('Generated ' + Object.keys(seo.pages).length + ' route documents and sitemap.');
};
