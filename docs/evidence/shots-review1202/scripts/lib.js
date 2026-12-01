'use strict';
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const ROOT = path.resolve(__dirname, '../main');
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.png': 'image/png' };
function serve(port) {
  return new Promise((res) => {
    const srv = http.createServer((req, resp) => {
      let p = decodeURIComponent(req.url.split('?')[0]); if (p === '/') p = '/index.html';
      const f = path.join(ROOT, p);
      if (!f.startsWith(ROOT) || !fs.existsSync(f)) { resp.writeHead(404); return resp.end('404'); }
      resp.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' });
      fs.createReadStream(f).pipe(resp);
    });
    srv.listen(port || 0, '127.0.0.1', () => res(srv));
  });
}
async function launch(opts) {
  opts = opts || {};
  const browser = await chromium.launch({ headless: false, args: ['--disable-blink-features=AutomationControlled', '--window-size=1400,900', '--window-position=0,0'] });
  return browser;
}
async function ctx(browser, video) {
  const o = { viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 };
  if (video) o.recordVideo = { dir: video, size: { width: 1280, height: 720 } };
  const c = await browser.newContext(o);
  const page = await c.newPage();
  page._errs = [];
  page.on('console', (m) => { if (m.type() === 'error' || /立體場景|水墨/.test(m.text())) page._errs.push(m.type() + ': ' + m.text()); });
  page.on('pageerror', (e) => page._errs.push('pageerror: ' + e.message));
  return { c, page };
}
module.exports = { serve, launch, ctx, ROOT };
