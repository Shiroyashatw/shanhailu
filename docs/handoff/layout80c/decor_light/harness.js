// 唯讀 repo + 覆蓋目錄的伺服器；puppeteer-core 驅動 SwiftShader 無頭 Chrome，重現鐵鋪 day／night／closed 截圖
const fs = require('fs'), path = require('path'), http = require('http');
const puppeteer = require('/workspace/shanhailu_review_mockups/_tools/node_modules/puppeteer-core');
const ROOT = '/workspace/town-layout-v2-ro/main';
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css', '.png': 'image/png', '.json': 'application/json' };
const OV = process.env.OVERRIDE || '', OUT = process.argv[2] || 'shots_base', HOURS = JSON.parse(process.env.HOURS || '[[10,"day"],[19.5,"night"],[20.5,"closed"]]');
const serve = () => new Promise((res) => { const s = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p === '/') p = '/index.html'; let f = path.join(ROOT, p);
  if (OV && fs.existsSync(path.join(OV, p))) f = path.join(OV, p);
  if (!fs.existsSync(f)) { r.writeHead(404); return r.end('404'); } r.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }); s.listen(0, '127.0.0.1', () => res(s)); });
const noProbe = () => { let v; Object.defineProperty(window, 'SHL_STAGE3D', { configurable: true, get: () => v, set: (x) => { x.probe = () => {}; v = x; } }); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const srv = await serve(), browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--window-size=1280,720'] });
  const p = await browser.newPage(); await p.setViewport({ width: 1280, height: 720 }); await p.evaluateOnNewDocument(noProbe);
  p.on('pageerror', (e) => console.log('PAGEERR', e.message)); p.on('console', (m) => { const t = m.text(); if (/error|Error/.test(t)) console.log('CONSOLE', t.slice(0, 200)); });
  await p.goto('http://127.0.0.1:' + srv.address().port + '/index.html?seed=7&fresh=1&origin=drifter&art=3e'); await p.waitForSelector('[data-testid=town]');
  await p.waitForFunction(() => window.SHL_LOCAL3D.on(), { timeout: 60000 });
  const setT = (h) => p.evaluate((h) => { const G = window.SHL, S = G.state; S.t = Math.floor(S.t / 1440) * 1440 + Math.round(h * 60); window.SHL_TIME._force({ wx: 'clear' }); S.loc = 'huiyao'; S.townTab = null; S.overlay = null; S.scene = 'town'; G._k.emit(); }, h);
  await setT(10); await p.evaluate(([c, r]) => { const M = window.SHL_LOCAL3D._move; M.cancel(); let best = null; for (let d = 0; d < 8 && !best; d++) for (let dz = -d; dz <= d && !best; dz++) for (let dx = -d; dx <= d && !best; dx++) if (M.okCell(c + dx, r + dz)) best = [c + dx, r + dz]; M.teleport(best[0], best[1]); }, [69, 48]); await sleep(1500);
  await p.evaluate(() => window.SHL_LOCAL3D._move.goTo([[69, 45]]));
  for (let i = 0; i < 100 && !(await p.evaluate(() => !window.SHL_LOCAL3D._move.state().moving && window.SHL_LOCAL3D._shop.state().open)); i++) await sleep(100);
  if (process.env.CELL) { const [c, r] = process.env.CELL.split(',').map(Number); await p.evaluate(([c, r]) => { const M = window.SHL_LOCAL3D._move; M.cancel(); M.teleport(c, r); }, [c, r]); await sleep(2500); }
  const info = {};
  for (const [h, nm] of HOURS) {
    await p.evaluate((h) => { const S = window.SHL.state; S.t = Math.floor(S.t / 1440) * 1440 + Math.round(h * 60); window.SHL._k.emit(); }, h); await sleep(4500);
    await p.screenshot({ path: path.join(OUT, 'smith_' + nm + '.png') });
    await p.evaluate(() => { const W = window.SHL_LOCAL3D._x.cur().W; W.scene.traverse((o) => { if (o.userData && o.userData.decor) o.visible = false; }); window.SHL._k.emit(); }); await sleep(700);
    await p.screenshot({ path: path.join(OUT, 'smith_' + nm + '_nodecor.png') });
    await p.evaluate(() => { const W = window.SHL_LOCAL3D._x.cur().W; W.scene.traverse((o) => { if (o.userData && o.userData.decor) o.visible = true; }); window.SHL._k.emit(); }); await sleep(700);
    info[nm] = await p.evaluate(() => { window.__W = window.SHL_LOCAL3D._x.cur().W; const X = window.SHL_LOCAL3D._x, W = X.cur().W; return { phase: W.phase, open: window.SHL.isOpen('hy_smith'), tint: W.sunTint, gain: W.figGain, dark: W.sunDark, tintFig: W.tintFig, tintScene: W.tintScene, warm: W.tintWarm, hemi: [W.hemi.color.getHex(), W.hemi.intensity], sun: [W.sun.color.getHex(), W.sun.intensity], lk: W.lk, bounce: W.bounce && W.bounce.toArray(), rim: W.rim && W.rim.toArray(), mist: W.mist, lights: (() => { const o = {}; W.scene.traverse((x) => { if (x.isLight) o[x.type] = (o[x.type] || 0) + 1; }); return o; })(), post: { bloom: W.post.bloom, lift: W.post.lift, gain: W.post.gain, sat: W.post.sat }, decor: window.SHL_LOCAL3D._shop.decor() }; });
  }
  info._proj = await p.evaluate(() => { const X = window.SHL_LOCAL3D._x, W = X.cur().W, T = X.T(); const cvs = [...document.querySelectorAll('canvas')].map((c) => { const r = c.getBoundingClientRect(); return [c.width, c.height, r.x, r.y, r.width, r.height]; });
    const cam = W.cam; cam.updateMatrixWorld && cam.updateMatrixWorld(); const out = {}; window.SHL_LOCAL3D._shop.decor().quads.forEach((q) => { out[q.id] = q.P.map((P) => { const v = new T.Vector3(P[0], P[1], P[2]).project(cam); return [v.x, v.y]; }); }); return { cvs, camType: cam.type, quads: out }; });
  info._keys = await p.evaluate(() => Object.keys(window.SHL_LOCAL3D._x.cur().W).join(','));
  fs.writeFileSync(path.join(OUT, 'info.json'), JSON.stringify(info, null, 1));
  console.log('done', Object.keys(info));
  await browser.close(); srv.close();
})().catch((e) => { console.error('FAIL', e); process.exit(1); });
