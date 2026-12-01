'use strict';
// helpers shared by capture scripts (run inside REPL: const H = require('./h.js'))
const fs = require('fs'), path = require('path');
const OUT = '/home/user/shanhailu/docs/evidence/shots-review1202';
const H = { OUT };
H.sleep = (ms) => new Promise((r) => setTimeout(r, ms));
H.boot = async (page, base, seed, extra) => {
  for (let i = 0; i < 5; i++) {
    await page.goto(base + '?seed=' + (seed || 20261202) + '&fresh=1&origin=drifter' + (extra || ''));
    await page.waitForSelector('[data-testid=town]');
    for (let k = 0; k < 200; k++) { const s = await page.evaluate(() => window.SHL_STAGE3D.status()); if (s !== 'loading') break; await page.waitForTimeout(50); }
    await page.waitForTimeout(1500);
    const s = await page.evaluate(() => [window.SHL_STAGE3D.status(), window.SHL_STAGE.status()]);
    if (s[0] === 'ready') return s;
  }
  throw new Error('3D stage not ready');
};
H.mapIdle = async (page, max) => { const t0 = Date.now(); for (;;) { const b = await page.evaluate(() => window.SHL_WMAP_INK.busy() || window.SHL_WMAP.view().anim); if (!b) break; if (Date.now() - t0 > (max || 20000)) break; await page.waitForTimeout(50); } await page.waitForTimeout(250); return Date.now() - t0; };
H.shot = async (page, name) => { await page.screenshot({ path: path.join(OUT, name) }); return name; };
H.json = (name, o) => fs.writeFileSync(path.join(OUT, name), JSON.stringify(o, null, 2) + '\n');
H.clickSel = async (page, sel) => { const c = await page.evaluate((sel) => { const e = document.querySelector(sel); if (!e) return null; const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, sel); if (!c) throw new Error('no ' + sel); await page.mouse.click(c[0], c[1]); return c; };
H.clickText = async (page, sel, text) => { const c = await page.evaluate(([sel, text]) => { const e = Array.from(document.querySelectorAll(sel)).find((q) => q.textContent.trim().includes(text) && q.getBoundingClientRect().width > 0); if (!e) return null; const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, [sel, text]); if (!c) throw new Error('no ' + sel + ' ~ ' + text); await page.mouse.click(c[0], c[1]); return c; };
H.env = (page) => page.evaluate(() => { const c = document.createElement('canvas'), gl = c.getContext('webgl2') || c.getContext('webgl'), ext = gl && gl.getExtension('WEBGL_debug_renderer_info'); return { ua: navigator.userAgent, webdriver: navigator.webdriver, cores: navigator.hardwareConcurrency, dpr: devicePixelRatio, viewport: [innerWidth, innerHeight], gpu: ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : null, search: location.search }; });
// frame recorder inside page: start() then stop() -> stats
H.fpsStart = (page) => page.evaluate(() => { const R = window.__fps = { fr: [], on: true, t0: performance.now() }; let last = performance.now(); const f = (t) => { if (!R.on) return; R.fr.push(t - last); last = t; requestAnimationFrame(f); }; requestAnimationFrame((t) => { last = t; requestAnimationFrame(f); }); });
H.fpsStop = (page) => page.evaluate(() => { const R = window.__fps; R.on = false; const fr = R.fr.slice(1), dur = performance.now() - R.t0, sum = fr.reduce((a, b) => a + b, 0), max = Math.max.apply(null, fr), s = fr.slice().sort((a, b) => a - b); const r1 = (v) => Math.round(v * 10) / 10;
  // min fps over 1-second windows
  let wmin = 1e9, acc = 0, n = 0; fr.forEach((d) => { acc += d; n++; if (acc >= 1000) { wmin = Math.min(wmin, n * 1000 / acc); acc = 0; n = 0; } });
  return { durationMs: Math.round(dur), frames: fr.length, avgFps: r1(fr.length * 1000 / sum), minFps1sWindow: wmin === 1e9 ? null : r1(wmin), minFpsInstant: r1(1000 / max), maxFrameMs: r1(max), p95FrameMs: r1(s[Math.floor(s.length * 0.95)]), longFramesOver50ms: fr.filter((d) => d > 50).length }; });
module.exports = H;
// video pass: fn(page, mark) ; mark() = seconds since video start. returns {ret, cut(name, from, to)}
H.video = async (G, fn) => {
  const { execFileSync } = require('child_process');
  const dir = path.join(__dirname, 'vid', String(Date.now())); fs.mkdirSync(dir, { recursive: true });
  const t0 = Date.now(); const { c, page } = await G.L.ctx(G.browser, dir);
  const mark = () => (Date.now() - t0) / 1000;
  let ret, err; try { ret = await fn(page, mark); } catch (e) { err = e; }
  const v = page.video(); await c.close(); const src = await v.path();
  const cut = (name, from, to, crf) => { const dst = path.join(OUT, name); execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-ss', String(Math.max(0, from)), '-i', src, '-t', String(to - from), '-an', '-c:v', 'libx264', '-preset', 'slow', '-crf', String(crf || 30), '-pix_fmt', 'yuv420p', '-movflags', '+faststart', dst]); return { file: name, bytes: fs.statSync(dst).size, seconds: Math.round((to - from) * 10) / 10 }; };
  if (err) throw err;
  return { ret, cut, src };
};
