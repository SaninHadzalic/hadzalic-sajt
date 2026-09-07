'use strict';
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8', '.json': 'application/json',
  '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png',
  '.webp': 'image/webp', '.gif': 'image/gif', '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon', '.woff': 'font/woff', '.woff2': 'font/woff2',
  '.xml': 'application/xml', '.mp4': 'video/mp4', '.webm': 'video/webm',
  '.txt': 'text/plain; charset=utf-8'
};

// Local validation of this project's 200 rewrites, not a full Netlify emulator.
function createServer(rootDir = path.join(__dirname, 'dist')) {
  rootDir = path.resolve(rootDir);
  const rules = fs.readFileSync(path.join(rootDir, '_redirects'), 'utf8')
    .split(/\r?\n/).map(line => line.trim()).filter(line => line && !line.startsWith('#'))
    .map(line => line.split(/\s+/));
  return http.createServer((req, res) => {
    if (!['GET', 'HEAD'].includes(req.method)) {
      res.writeHead(405, { Allow: 'GET, HEAD' }); res.end(); return;
    }
    let url;
    try { url = decodeURIComponent(req.url.split('?')[0]); }
    catch { res.writeHead(400); res.end('Bad request'); return; }
    if (url.includes('\0') || url.includes('\\') || url.split('/').some(part => part.startsWith('.'))) {
      res.writeHead(403); res.end('Forbidden'); return;
    }
    url = url.replace(/\/+$/, '') || '/';
    let filePath = path.resolve(rootDir, '.' + (url === '/' ? '/index.html' : url));
    if (!filePath.startsWith(rootDir + path.sep)) {
      res.writeHead(403); res.end('Forbidden'); return;
    }
    const isFile = file => { try { return fs.statSync(file).isFile(); } catch { return false; } };
    // Match Netlify's static directory documents before fallback rewrites.
    if (isFile(path.join(filePath, 'index.html'))) filePath = path.join(filePath, 'index.html');
    let status = 200;
    if (!isFile(filePath)) {
      const rule = rules.find(([from, , code]) => code === '200' &&
        (from.endsWith('*') ? url.startsWith(from.slice(0, -1)) : url === from));
      filePath = path.join(rootDir, rule ? rule[1].replace(/^\//, '') : '404.html');
      status = rule ? 200 : 404;
    }
    fs.readFile(filePath, (err, data) => {
      if (err) { res.writeHead(500); res.end('Build output missing'); return; }
      res.writeHead(status, { 'Content-Type': TYPES[path.extname(filePath)] || 'application/octet-stream' });
      res.end(req.method === 'HEAD' ? undefined : data);
    });
  });
}

if (require.main === module) {
  const port = Number(process.env.PORT || 3000);
  createServer().listen(port, '127.0.0.1', () => console.log('Preview: http://127.0.0.1:' + port));
}
module.exports = { createServer };
