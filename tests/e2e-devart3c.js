/* 《山海錄》DEV-ART3-c：立體場景的互動統一成「點畫面上的物件」、赤石廢礦修整（Node + Playwright，headless Chromium）。
 * 用法：node tests/e2e-devart3c.js [--shots]
 *   --shots  另存給製作人看的截圖（1280×720、JPEG、每張 ≤300KB）至 docs/evidence/shots-devart3c-1201/
 * 涵蓋：預設（不帶 art=3）照舊；?art=3：採集點、火塘、柴、獸跡、探查（主角）各有唯一的 testid 與點擊框、框蓋在投影出來的物件上、沒有圓形圖示；
 *   點物件＝點同一個按鈕（同一個種子比結算後的狀態）；採完的外觀變了、點不了；小卡的字＝按鈕上的字；火塘的小選單；行動清單展開後每個 act-* 都在；
 *   鍵盤 Tab＋Enter 做完一次採集；高亮在物件上（讀像素：移上去前後那一塊變亮）；主角先走到物件旁再做（fx=0 不播）；
 *   灰窯鎮：房子、人、井、委託板、路人的小選單；閒置、滑鼠移動、走動每幀 ≤50ms；沒有 WebGL 時退回原本的按鈕；console 0 error。 */
'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const { frameOk, frameTxt } = require('./lib-frames');   // DEV-ART3-f：每幀計時統一量法（中位數 ≤50ms、>100ms 的幀 ≤5%）

const ROOT = path.resolve(__dirname, '..');
const SHOTS = path.join(ROOT, 'docs/evidence/shots-devart3c-1201');
const WANT_SHOTS = process.argv.includes('--shots');
const SEED = 20261129;
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.png': 'image/png' };
function serve() {
  return new Promise((res) => {
    const srv = http.createServer((req, resp) => {
      let p = decodeURIComponent(req.url.split('?')[0]);
      if (p === '/') p = '/index.html';
      const f = path.join(ROOT, p);
      if (!f.startsWith(ROOT) || !fs.existsSync(f)) { resp.writeHead(404); return resp.end('404'); }
      resp.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' });
      fs.createReadStream(f).pipe(resp);
    });
    srv.listen(0, '127.0.0.1', () => res(srv));
  });
}
const results = [];
function check(name, ok, detail) {
  results.push({ name, ok: !!ok });
  console.log((ok ? 'PASS' : 'FAIL') + '  ' + name + (detail !== undefined && detail !== '' ? '  — ' + (typeof detail === 'string' ? detail : JSON.stringify(detail)) : ''));
}
async function s3Ready(page) { for (let i = 0; i < 400; i++) { const s = await page.evaluate(() => window.SHL_STAGE3D.status()); if (s !== 'loading') return s; await page.waitForTimeout(40); } return 'timeout'; }
const at = (page, id, hour, wx) => page.evaluate(([id, hour, wx]) => { const G = window.SHL, S = G.state; if (hour !== undefined) S.t = Math.floor(S.t / 1440) * 1440 + hour * 60; window.SHL_TIME._force(wx ? { wx } : {}); S.loc = id; S.townTab = null; S.street = null; S.overlay = null; S.scene = window.SHL_DATA.PLACES[id] ? 'town' : 'wild'; G._k.emit(); }, [id, hour, wx]);
// 合併 v2 那條線以後灰窯街上只剩老礦工（說書人、乞兒拿掉），他白天下礦：關掉作息（同 tests/e2e-devart3b.js），街上才有人可以驗
async function open(page, url) { await page.goto(url); await page.waitForSelector('[data-testid=town]'); await page.evaluate(() => { window.SHL._debug.season(false); window.SHL._k.emit(); }); await page.waitForTimeout(100); }
// 量功能的頁：不做開場的「太慢就降級／退回」（機器忙時會誤退回；效能另外在第 5 節量，那一頁照常）
const noProbe = (page) => page.addInitScript(() => { let v; Object.defineProperty(window, 'SHL_STAGE3D', { configurable: true, get: () => v, set: (x) => { x.probe = () => {}; v = x; } }); });
// 結算後的狀態（比規則用）
const snap = (page) => page.evaluate(() => { const S = window.SHL.state, ns = window.SHL.nodeState(S.loc); return JSON.stringify({ t: S.t, hp: S.hp, fat: S.fat, food: S.food, cold: S.cold, silver: S.silver, pack: S.pack, pts: ns.pts, fire: S.fire, fu: S.fireUntil, scene: S.scene, loc: S.loc, ov: S.overlay, log: S.log.filter((l) => !/^(WASD 或點空地走動|點建築進去辦事)/.test(l.text)).slice(-4).map((l) => l.text) }); });   // 開場的操作說明看斜視角開不開（?art=3 讓給立體場景），不比
const box = (page, sel) => page.evaluate((sel) => { const e = document.querySelector(sel); if (!e) return null; const p = e.closest('.lc3') || e.parentNode, r = e.getBoundingClientRect(), pr = p.getBoundingClientRect(); return { x: Math.round(r.left - pr.left), y: Math.round(r.top - pr.top), w: Math.round(r.width), h: Math.round(r.height), cx: r.left + r.width / 2, cy: r.top + r.height / 2 }; }, sel);
const hit = (page) => page.evaluate(() => window.SHL_LOCAL3D._hit.state());
// 畫布上一塊（場景座標）的平均亮度
const lum = (page, r) => page.evaluate((r) => {
  const c = document.querySelector('[data-testid=stage3d]'), k = c.width / c.clientWidth, g = document.createElement('canvas'); g.width = Math.max(1, Math.round(r.w * k)); g.height = Math.max(1, Math.round(r.h * k));
  const x = g.getContext('2d'); x.drawImage(c, r.x * k, r.y * k, g.width, g.height, 0, 0, g.width, g.height); const d = x.getImageData(0, 0, g.width, g.height).data; let s = 0; for (let i = 0; i < d.length; i += 4) s += d[i] + d[i + 1] + d[i + 2]; return s / (d.length / 4) / 3;
}, r);
const clickCheck = (page, sel) => page.evaluate((sel) => {
  const els = Array.from(document.querySelectorAll(sel)).filter((e) => e.offsetParent !== null || e.getClientRects().length), bad = [];
  els.forEach((e) => { const r = e.getBoundingClientRect(), t = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); if (!t || !(t === e || e.contains(t))) bad.push([e.dataset.testid || e.className, t && (t.dataset.testid || t.className)]); });
  return { n: els.length, bad };
}, sel);
const frames = (page, ms, during) => page.evaluate(([ms]) => new Promise((res) => { const fr = []; let last = performance.now(); const t0 = last; const f = (t) => { fr.push(t - last); last = t; if (t - t0 > ms) return res(fr.slice(3)); requestAnimationFrame(f); }; requestAnimationFrame(f); }), [ms, during]);
const giveFire = (page) => page.evaluate(() => { const D = window.SHL._debug; D.addItem({ k: 'wood', n: 4 }); D.addItem({ k: 'tinder', n: 2 }); window.SHL._k.emit(); });

(async () => {
  const srv = await serve();
  const root = 'http://127.0.0.1:' + srv.address().port + '/index.html?seed=' + SEED + '&fresh=1&origin=drifter&walk=0';
  const base = root + '&art=3';
  const browser = await chromium.launch();
  const consoleErrors = [];
  const watch = (page) => { page.on('console', (m) => { if (m.type() === 'error') consoleErrors.push(m.text()); }); page.on('pageerror', (e) => consoleErrors.push('pageerror: ' + e.message)); };
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } });

  // ===== 1. 預設（不帶 art=3）：照舊 =====
  const p0 = await ctx.newPage(); watch(p0);
  await open(p0, root + '&fx=0'); await at(p0, 'chishi', 10);
  const d0 = await p0.evaluate(() => ({ acts: getComputedStyle(document.querySelector('[data-testid=wild-acts]')).display, rec: getComputedStyle(document.querySelector('[data-testid=recipes]')).display, o3: document.querySelectorAll('[data-testid^=o3-], [data-o3]').length, ic: getComputedStyle(document.querySelector('[data-testid=gpt-m1] .px')).visibility, h: document.querySelector('[data-testid=wild]').offsetHeight }));
  check('預設不帶 art=3：行動列、配方面板、圓形圖示照舊，沒有 o3-* 點擊框，野外畫面高 404', d0.acts === 'flex' && d0.rec !== 'none' && d0.o3 === 0 && d0.ic === 'visible' && d0.h === 404, d0);
  await p0.close();

  // ===== 2. ?art=3、fx=0：赤石廢礦的物件 =====
  const pg = await ctx.newPage(); watch(pg); await noProbe(pg);
  await open(pg, base + '&fx=0');
  check('?art=3：立體場景就緒', (await s3Ready(pg)) === 'ready');
  await at(pg, 'chishi', 10); await pg.waitForTimeout(150);
  const HITS = ['gpt-m1', 'gpt-m2', 'gpt-m3', 'gpt-h1', 'o3-fire', 'o3-wood', 'o3-track', 'local-pc'];
  const c1 = await pg.evaluate((HITS) => {
    const el = document.querySelector('[data-testid=wild]'), er = el.getBoundingClientRect(), H = window.SHL_LOCAL3D._hit;
    const all = Array.from(document.querySelectorAll('[data-testid]')).map((e) => e.dataset.testid).filter((t) => /^(gpt|act|spot|bld|npc|o3)-/.test(t)), dup = all.filter((t, i) => all.indexOf(t) !== i);
    return {
      dup, h: el.offsetHeight,
      hits: HITS.map((t) => { const e = el.querySelector('[data-testid="' + t + '"]'); if (!e) return { t, none: 1 }; const r = e.getBoundingClientRect(), k = e.dataset.o3, pr = k && k !== 'pc' ? H.probe(k) : null; return { t, k, x: Math.round(r.left - er.left), y: Math.round(r.top - er.top), w: Math.round(r.width), h: Math.round(r.height), p: pr && pr.rect, shown: pr ? pr.shown : true }; }),
      icons: Array.from(el.querySelectorAll('.gpt > .px, .gptl')).every((e) => getComputedStyle(e).visibility === 'hidden'),
      acts: getComputedStyle(document.querySelector('[data-testid=wild-acts]')).display, rec: getComputedStyle(document.querySelector('[data-testid=recipes]')).display, nActs: document.querySelectorAll('[data-testid=wild-acts] [data-testid^=act-]').length,
    };
  }, HITS);
  check('採集點（鐵脈、銅脈、玄石、藥叢）、火塘、柴、獸跡、探查（主角）各有一個點擊框；gpt-*、act-*、spot-*、o3-* 沒有重複的 testid', c1.hits.every((h) => !h.none && h.k) && c1.dup.length === 0, { miss: c1.hits.filter((h) => h.none || !h.k).map((h) => h.t), dup: c1.dup });
  check('點擊框蓋在投影出來的物件上（框的中心＝物件外框的中心 ±2px、框不比物件小）、物件看得見', c1.hits.filter((h) => h.p).every((h) => h.shown && Math.abs(h.x + h.w / 2 - (h.p.x + h.p.w / 2)) <= 2 && Math.abs(h.y + h.h / 2 - (h.p.y + h.p.h / 2)) <= 2 && h.w >= h.p.w - 1 && h.h >= h.p.h - 1), c1.hits.map((h) => [h.t, [h.x, h.y, h.w, h.h], h.p && [h.p.x, h.p.y, h.p.w, h.p.h]]));
  check('沒有圓形圖示（圖示與數字牌都藏起來）；下方行動列收起（DOM 照舊 6 個 act-*）、配方面板收起；野外場景長高到 480', c1.icons && c1.acts === 'none' && c1.rec === 'none' && c1.nActs === 6 && c1.h === 480, c1);
  const k1 = await clickCheck(pg, '[data-testid=wild] [data-o3], [data-testid=o3-acts]');
  check('畫面上每個可點的東西（物件框、名牌、行動清單鈕）點中心點得到自己', k1.bad.length === 0 && k1.n >= 14, k1);
  // 小卡＝按鈕上的字
  const m1 = await box(pg, '[data-testid=gpt-m1]');
  const lum0 = await lum(pg, m1);
  await pg.mouse.move(m1.cx, m1.cy); await pg.waitForTimeout(80);
  const cd = await pg.evaluate(() => { const c = document.querySelector('[data-testid=o3-card]'), b = document.querySelector('[data-testid=act-ore]'), sp = Array.from(b.querySelectorAll(':scope > span:last-child > span')).map((s) => s.textContent), n = window.SHL.nodeState('chishi').pts.m1; return { card: c && c.innerText, sp, n, hl: window.SHL_LOCAL3D._hit.state().hl }; });
  const lum1 = await lum(pg, m1);
  check('滑鼠移到鐵脈上：小卡寫名字、要多久、耗多少（跟挖礦鈕一樣：' + cd.sp.join('・') + '）、還剩幾次', cd.card && /鐵脈/.test(cd.card) && cd.sp.every((s) => cd.card.includes(s)) && cd.card.includes('還剩 ' + cd.n + ' 次'), cd);
  check('高亮在 3D 物件上（那一塊的平均亮度 ' + lum0.toFixed(1) + ' → ' + lum1.toFixed(1) + '）', /m1/.test(cd.hl) && lum1 > lum0 + 6, { lum0, lum1, hl: cd.hl });
  await pg.mouse.move(1270, 715); await pg.waitForTimeout(80);
  const off = await pg.evaluate(() => ({ hl: window.SHL_LOCAL3D._hit.state().hl, card: !!document.querySelector('[data-testid=o3-card]') }));
  const lum2 = await lum(pg, m1);
  check('移開：高亮與小卡都拿掉（亮度回到 ' + lum2.toFixed(1) + '）', !off.hl && !off.card && Math.abs(lum2 - lum0) < 1.5, off);
  // 火塘、柴、獸跡、主角的小卡
  const cards = {};
  for (const [t, src] of [['o3-fire', 'act-light'], ['o3-wood', 'act-wood'], ['o3-track', 'act-track'], ['local-pc', 'btn-explore']]) {
    const b = await box(pg, '[data-testid=' + t + ']'); await pg.mouse.move(b.cx, b.cy); await pg.waitForTimeout(60);
    cards[t] = await pg.evaluate((src) => { const c = document.querySelector('[data-testid=o3-card]'), b = document.querySelector('[data-testid="' + src + '"]'); return { card: c && c.innerText, sp: Array.from(b.querySelectorAll(':scope > span:last-child > span')).map((s) => s.textContent), name: b.querySelector('b').textContent }; }, src);
  }
  await pg.mouse.move(1270, 715);
  check('火塘的小卡：生火做不到的原因照按鈕（' + cards['o3-fire'].sp.join('・') + '）', /火塘/.test(cards['o3-fire'].card) && cards['o3-fire'].sp.every((s) => cards['o3-fire'].card.includes(s)), cards['o3-fire']);
  check('柴、獸跡、主角的小卡：名字與時數、耗費照撿柴／追蹤／探查鈕', ['o3-wood', 'o3-track', 'local-pc'].every((t) => cards[t].card && cards[t].card.includes(cards[t].name) && cards[t].sp.every((s) => cards[t].card.includes(s))) && /附近已無獸跡/.test(cards['o3-track'].card) && /四處翻找/.test(cards['local-pc'].card), cards);
  // 火塘的小選單
  await pg.click('[data-testid=o3-fire]');
  const mn = await pg.evaluate(() => { const m = document.querySelector('[data-testid=o3-menu]'), t = (id) => { const b = document.querySelector('[data-testid="' + id + '"]'); return b && b.innerText.replace(/[\s・]+/g, ''); }; return { m: m && m.dataset.for, items: m ? Array.from(m.querySelectorAll('button')).map((b) => b.dataset.testid) : [], light: t('o3m-light'), lightBtn: t('act-light'), sleep: t('o3m-sleep'), sleepBtn: t('act-sleep'), card: !!document.querySelector('[data-testid=o3-card]') }; });
  check('點火塘：旁邊彈出小選單（生火、烹食、露宿），字跟按鈕一樣', mn.m === 'fire' && mn.items.join() === 'o3m-light,o3m-cook,o3m-sleep' && mn.light === mn.lightBtn && mn.sleep === mn.sleepBtn && !mn.card, mn);
  await pg.click('[data-testid=o3m-cook]');
  const ck = await pg.evaluate(() => ({ rec: getComputedStyle(document.querySelector('[data-testid=recipes]')).display, cook: !!document.querySelector('[data-testid=btn-open-cook]') && document.querySelector('[data-testid=btn-open-cook]').offsetParent !== null, menu: !!document.querySelector('[data-testid=o3-menu]') }));
  check('選「烹食・配方」：配方面板（烹食卡、烹食鈕）才出現', ck.rec !== 'none' && ck.cook && !ck.menu, ck);
  await pg.click('[data-testid=o3-cook-close]');
  check('收起配方面板', await pg.evaluate(() => getComputedStyle(document.querySelector('[data-testid=recipes]')).display === 'none'));
  // 行動清單
  await pg.click('[data-testid=o3-acts]');
  const ls = await pg.evaluate(() => { const v = Array.from(document.querySelectorAll('[data-testid^=act-]')).filter((e) => e.offsetParent !== null).map((e) => e.dataset.testid); return { v, ex: document.querySelector('[data-testid=o3-acts]').getAttribute('aria-expanded'), explore: document.querySelector('[data-testid=btn-explore]').offsetParent !== null }; });
  check('行動清單展開後每個 act-* 都在、看得到（' + ls.v.join('、') + '＋探查）', ls.ex === 'true' && ['act-herb', 'act-ore', 'act-track', 'act-wood', 'act-light', 'act-sleep'].every((t) => ls.v.includes(t)) && ls.explore, ls);
  const k2 = await clickCheck(pg, '[data-testid=wild-acts] button');
  check('展開的行動清單點得到', k2.bad.length === 0 && k2.n === 7, k2);
  await pg.click('[data-testid=o3-acts]');
  // 採完：外觀變了、點不了
  const x0 = await pg.evaluate(() => ({ p: window.SHL_LOCAL3D._hit.probe('chishi:m3:ore_xs'), n: window.SHL.nodeState('chishi').pts.m3 }));
  await pg.click('[data-testid=gpt-m3]');
  const x1 = await pg.evaluate(() => ({ p: window.SHL_LOCAL3D._hit.probe('chishi:m3:ore_xs'), n: window.SHL.nodeState('chishi').pts.m3, dis: document.querySelector('[data-testid=gpt-m3]').getAttribute('aria-disabled'), t: window.SHL.state.t, log: window.SHL.state.log.length }));
  await pg.click('[data-testid=gpt-m3]', { force: true });
  const x2 = await pg.evaluate(() => ({ t: window.SHL.state.t, log: window.SHL.state.log.length }));
  check('點玄石：挖到、玄石露頭的礦塊從 ' + x0.p.parts.chunks + ' 塊變 0、露出鑿空的黑洞', x0.n === 1 && x1.n === 0 && x0.p.parts.chunks === 1 && !x0.p.parts.empty && x1.p.parts.chunks === 0 && x1.p.parts.empty, [x0, x1]);
  check('採完的點不了（框標 aria-disabled；再點不花時間、不多一行日誌）', x1.dis === 'true' && x2.t === x1.t && x2.log === x1.log, [x1, x2]);
  const xm3 = await box(pg, '[data-testid=gpt-m3]'); await pg.mouse.move(xm3.cx, xm3.cy); await pg.waitForTimeout(60);
  check('採完的小卡寫「已採盡」', /已採盡/.test(await pg.evaluate(() => (document.querySelector('[data-testid=o3-card]') || {}).innerText || '')));
  await pg.mouse.move(1270, 715);
  // 鍵盤：Tab 走到銅脈、Enter 挖
  const kb0 = await pg.evaluate(() => { document.activeElement && document.activeElement.blur(); return window.SHL.nodeState('chishi').pts.m2; });
  let tabs = 0, seenObjs = new Set();
  for (; tabs < 300; tabs++) { await pg.keyboard.press('Tab'); const a = await pg.evaluate(() => { const e = document.activeElement; return e && (e.dataset.testid || ''); }); if (/^(gpt|o3|local)-/.test(a)) seenObjs.add(a); if (a === 'gpt-m2') break; }
  const kf = await pg.evaluate(() => ({ hl: window.SHL_LOCAL3D._hit.state().hl, card: (document.querySelector('[data-testid=o3-card]') || {}).innerText }));
  await pg.keyboard.press('Enter');
  const kb1 = await pg.evaluate(() => window.SHL.nodeState('chishi').pts.m2);
  check('鍵盤：Tab 走得到物件（停在銅脈上也有高亮與小卡），Enter＝挖（銅脈 ' + kb0 + ' → ' + kb1 + '）', tabs < 300 && /m2/.test(kf.hl) && /銅脈/.test(kf.card) && kb1 === kb0 - 1, { tabs, kf, seen: Array.from(seenObjs) });
  check('Tab 依序走過的物件包含火塘、柴、獸跡、主角', ['o3-fire', 'o3-wood', 'o3-track', 'local-pc', 'gpt-m1'].every((t) => seenObjs.has(t)) || await (async () => { for (let i = 0; i < 40; i++) { await pg.keyboard.press('Tab'); const a = await pg.evaluate(() => (document.activeElement || {}).dataset && document.activeElement.dataset.testid); if (a) seenObjs.add(a); } return ['o3-fire', 'o3-wood', 'o3-track', 'local-pc'].every((t) => seenObjs.has(t)); })(), Array.from(seenObjs));
  // 小地點：坑口／屋子＝走過去；礦戶的屋子＝進去
  const sp = await pg.evaluate(() => Array.from(document.querySelectorAll('[data-testid^=o3-spot-]')).map((e) => e.dataset.testid));
  check('從赤石廢礦看得到的坑口、玄石脈、礦戶各有一個點擊框（o3-spot-*）', ['o3-spot-yk11', 'o3-spot-yk06', 'o3-spot-yk08', 'o3-spot-yk12'].every((t) => sp.includes(t)), sp);
  await pg.click('[data-testid=o3-spot-yk08]');
  const y8 = await pg.evaluate(() => { const el = document.querySelector('[data-testid=wild]'), H = window.SHL_LOCAL3D._hit; return { loc: window.SHL.state.loc, blds: Array.from(el.querySelectorAll(':scope > .bld')).map((e) => { const r = e.getBoundingClientRect(), er = el.getBoundingClientRect(), p = H.probe(e.dataset.o3); return { t: e.dataset.testid, k: e.dataset.o3, d: [Math.round(r.left - er.left + r.width / 2), Math.round(r.top - er.top + r.height / 2)], p: p && [p.rect.x + p.rect.w / 2, p.rect.y + p.rect.h / 2] }; }) }; });
  check('點礦戶那一塊＝走到赤石礦戶；礦戶的兩間屋子就是 bld-* 的點擊框（框對在屋子上）', y8.loc === 'yk08' && y8.blds.length === 2 && y8.blds.every((b) => b.k && b.p && Math.abs(b.d[0] - b.p[0]) <= 2 && Math.abs(b.d[1] - b.p[1]) <= 2), y8);
  await pg.click('[data-testid=' + y8.blds[0].t + '] > span');
  check('點礦戶的屋子＝進去（townTab）', await pg.evaluate((t) => window.SHL.state.townTab === t.replace('bld-', ''), y8.blds[0].t));
  await pg.evaluate(() => window.SHL.setTab(null));
  // yk12：兩條礦脈（鐵、銅）擺在南坑旁
  await at(pg, 'yk12', 10);
  const y12 = await pg.evaluate(() => { const H = window.SHL_LOCAL3D._hit, o = H.objs(); return { g: Array.from(document.querySelectorAll('[data-testid=wild] .gpt[data-a=gpt]')).map((e) => [e.dataset.testid, e.dataset.o3, H.probe(e.dataset.o3).shown]), shown: Object.keys(o).filter((k) => o[k].g && o[k].g.visible).sort() }; });
  check('換到南坑：只擺南坑的採集點（鐵、銅兩條礦脈）＋火塘、柴、翻找處、獸跡；赤石廢礦的收起來', y12.g.length === 2 && y12.g.every((g) => /^yk12:/.test(g[1]) && g[2]) && y12.shown.every((k) => /^yk12:/.test(k)) && y12.shown.length === 6, y12);   // DEV-ART3-g：多了翻找處（o3-look）

  // ===== 3. 點物件＝點按鈕：同一個種子，比結算後的狀態 =====
  const pA = await ctx.newPage(); watch(pA); await noProbe(pA); await open(pA, base + '&fx=0'); await s3Ready(pA);
  const pB = await ctx.newPage(); watch(pB); await open(pB, root + '&fx=0');
  for (const p of [pA, pB]) { await at(p, 'chishi', 9); await giveFire(p); }
  const same0 = (await snap(pA)) === (await snap(pB));
  const steps = [['gpt-m1', 'gpt-m1'], ['gpt-h1', 'gpt-h1'], ['o3-wood', 'act-wood'], ['o3-track', 'act-track'], ['local-pc', 'btn-explore'], [['o3-fire', 'o3m-light'], 'act-light'], ['gpt-m2', 'gpt-m2'], [['o3-fire', 'o3m-sleep'], 'act-sleep']];
  const eq = [];
  for (const [a, b] of steps) {
    const sa = await pA.evaluate(() => window.SHL.state.scene), sb = await pB.evaluate(() => window.SHL.state.scene);
    if (sa !== 'wild' || sb !== 'wild') { for (const p of [pA, pB]) await at(p, 'chishi'); }
    for (const t of [].concat(a)) await pA.click('[data-testid=' + t + ']');
    await pB.click('[data-testid=' + b + ']');
    const A = await snap(pA), B = await snap(pB); eq.push([[].concat(a).join('→'), b, A === B, A === B ? '' : [A, B]]);
  }
  check('點物件跟點同一個按鈕，結算完全一樣（鐵脈、藥叢、柴、獸跡、主角＝探查、火塘→生火、銅脈、火塘→露宿）', same0 && eq.every((e) => e[2]), eq.map((e) => (e[2] ? e[0] + '✓' : e)));
  await pA.close(); await pB.close();

  // ===== 4. 灰窯鎮 =====
  await at(pg, 'huiyao', 10); await pg.waitForTimeout(150);
  const inn = await box(pg, '[data-testid=bld-hy_inn]');
  const li0 = await lum(pg, inn);
  await pg.mouse.move(inn.cx, inn.cy + inn.h * 0.2); await pg.waitForTimeout(80);
  const t1 = await pg.evaluate(() => ({ hl: window.SHL_LOCAL3D._hit.state().hl, card: (document.querySelector('[data-testid=o3-card]') || {}).innerText || '', border: getComputedStyle(document.querySelector('[data-testid=bld-hy_inn]')).borderTopColor }));
  const li1 = await lum(pg, inn);
  check('灰窯鎮：滑鼠移到客棧上，客棧在 3D 裡提亮（' + li0.toFixed(1) + ' → ' + li1.toFixed(1) + '）、小卡寫「老窯客棧・點＝進去」、沒有 DOM 外框', t1.hl === 'bld:hy_inn' && li1 > li0 + 4 && /老窯客棧/.test(t1.card) && /進去/.test(t1.card) && /rgba\(0, 0, 0, 0\)|transparent/.test(t1.border), t1);
  const npc = await pg.evaluate(() => (document.querySelector('[data-testid^=npc-]') || {}).dataset.testid);
  const nb = await box(pg, '[data-testid=' + npc + ']'); await pg.mouse.move(nb.cx, nb.cy); await pg.waitForTimeout(80);
  const t2 = await pg.evaluate((n) => ({ hl: window.SHL_LOCAL3D._hit.state().hl, card: (document.querySelector('[data-testid=o3-card]') || {}).innerText || '', name: document.querySelector('[data-testid=' + n + '] > span').textContent }), npc);
  check('滑鼠移到街上的人（' + t2.name + '）：人亮起來、小卡寫名字與「交談」', t2.hl === 'fig' && t2.card.includes(t2.name) && /交談/.test(t2.card), t2);
  const tw = await pg.evaluate(() => ['o3-well', 'o3-board', 'o3-forge'].map((t) => { const e = document.querySelector('[data-testid=' + t + ']'); return [t, !!e, e && e.dataset.o3for]; }));
  check('井、委託板、鐵匠爐有點擊框（委託板＝鎮衙、鐵匠爐＝鐵匠鋪；井只有名字）', tw.every((x) => x[1]) && tw[0][2] === undefined && tw[1][2] === 'bld-hy_board' && tw[2][2] === 'bld-hy_smith', tw);
  const wb = await box(pg, '[data-testid=o3-well]'); await pg.mouse.move(wb.cx, wb.cy); await pg.waitForTimeout(60);
  const wc = await pg.evaluate(() => ({ card: (document.querySelector('[data-testid=o3-card]') || {}).innerText || '', hl: window.SHL_LOCAL3D._hit.state().hl }));
  await pg.click('[data-testid=o3-well]');
  check('井：小卡只有名字、點了沒有事', /^井/.test(wc.card) && wc.hl === 'obj:well' && await pg.evaluate(() => !window.SHL.state.townTab && window.SHL.state.scene === 'town'), wc);
  await pg.click('[data-testid=o3-board]');
  check('點委託板＝進鎮衙（看委託）', await pg.evaluate(() => window.SHL.state.townTab === 'hy_board'));
  await pg.evaluate(() => window.SHL.setTab(null)); await pg.mouse.move(1270, 715);
  const k3 = await clickCheck(pg, '[data-testid=town] [data-testid^=o3-], [data-testid=town] [data-testid^=npc-], [data-testid=town] .bld > span');
  check('鎮上的物件框、人、名牌：點中心點得到自己', k3.bad.length === 0 && k3.n >= 14, k3);   // UI-D：右上「扒錢袋」「對路人下手」兩顆拿掉，可點的東西少兩樣
  // 路人：扒錢袋、對路人下手的小選單（路人要不帶 walk=0 才在街上走）
  const rootW = root.replace('&walk=0', ''), baseW = rootW + '&art=3';
  await open(pg, baseW + '&fx=0'); await s3Ready(pg); await at(pg, 'huiyao', 10); await pg.waitForTimeout(200);
  const wkAt = (p) => p.evaluate(() => { for (const e of document.querySelectorAll('.walker.o3w')) { const r = e.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2, t = document.elementFromPoint(x, y); if (t && e.contains(t)) return { x, y, kid: e.classList.contains('kid') || /fig_child/.test(e.innerHTML) }; } return null; });
  const wk = await wkAt(pg);
  if (wk) await pg.mouse.click(wk.x, wk.y);
  const wm = await pg.evaluate(() => { const m = document.querySelector('[data-testid=o3-menu]'); return m && { for: m.dataset.for, items: Array.from(m.querySelectorAll('button')).map((b) => [b.dataset.testid, b.innerText]) }; });
  const bp = await pg.evaluate(() => (document.querySelector('[data-testid=black-pick]') || {}).innerText);
  // DEV-FOLK：路人是有名字的人：小選單照有名字的人（搭話、動手…、更多…＝他的對話面板；扒錢袋改在面板背包裡偷錢袋）
  check('點路人（DEV-FOLK 改）：小選單有「搭話」「動手…」「更多…」；孩子不給這個選單', wk && !wk.kid && wm && wm.for === 'walker' && wm.items[0][0] === 'o3m-folk-talk' && wm.items.some((i) => i[0] === 'o3m-act') && wm.items[wm.items.length - 1][0] === 'o3m-more', { wk, wm, bp });
  await pg.keyboard.press('Escape'); await pg.mouse.click(700, 690);
  // 扒錢袋：點路人選單 vs 點右上的鈕（同一個種子）
  const pC = await ctx.newPage(); watch(pC); await noProbe(pC); await open(pC, baseW + '&fx=0'); await s3Ready(pC); await at(pC, 'huiyao', 10);
  const pD = await ctx.newPage(); watch(pD); await open(pD, rootW + '&fx=0'); await at(pD, 'huiyao', 10);
  const wk2 = await pC.evaluate(() => { const t = window.SHL_TOWNSFOLK.anyPurse(); if (t) window.SHL_TOWNSFOLK.open(t.key); return t; });   // DEV-FOLK：從那個人的面板偷錢袋
  // UI-D：點人＝圖示環：下手 → 偷 → 點錢袋 → 確認條「偷」；右上「扒錢袋」拿掉，對照改成直接呼叫同一條規則（SHL_BLACK.uiAct folk:…，不經確認條）
  await pC.waitForSelector('[data-testid=ring]'); await pC.click('[data-testid=ring-hand]'); await pC.click('[data-testid=ring-steal]'); await pC.click('[data-testid=bag-purse]'); await pC.click('[data-testid=confirm-ok]');
  await pD.evaluate(() => { const t = window.SHL_TOWNSFOLK.anyPurse(true); if (t) window.SHL_BLACK.uiAct('folk:' + t.key + ':purse'); });
  const pcs = await snap(pC), pds = await snap(pD);
  check('扒錢袋：從路人的圖示環偷錢袋（確認後），結算跟直接扒錢袋一樣', !!wk2 && pcs === pds, pcs === pds ? '' : [pcs, pds]);
  await pC.close(); await pD.close(); await pg.close();   // 量效能時別的頁都關掉

  // ===== 5. 走過去再做（不帶 fx=0；不做開場降級，量功能）=====
  const pv = await ctx.newPage(); watch(pv); await noProbe(pv);
  await open(pv, base); await s3Ready(pv);
  await at(pv, 'chishi', 10); await pv.waitForTimeout(300); await pv.mouse.move(1270, 715);
  const w0 = await pv.evaluate(() => ({ n: window.SHL.nodeState('chishi').pts.m2, t: window.SHL.state.t }));
  await pv.click('[data-testid=gpt-m2]');
  const w1 = await pv.evaluate(() => ({ walking: window.SHL_LOCAL3D.walking(), n: window.SHL.nodeState('chishi').pts.m2, veil: !!document.querySelector('[data-testid=local-veil]') }));
  await pv.waitForFunction(() => !window.SHL_LOCAL3D.walking(), null, { timeout: 5000 }).catch(() => {});
  const w2 = await pv.evaluate(() => { const S = window.SHL_LOCAL3D.state(), e = document.querySelector('[data-testid=gpt-m2]').getBoundingClientRect(), er = document.querySelector('[data-testid=wild]').getBoundingClientRect(); return { n: window.SHL.nodeState('chishi').pts.m2, t: window.SHL.state.t, pc: S.pc, g: { x: Math.round(e.left - er.left), y: Math.round(e.top - er.top), w: Math.round(e.width), h: Math.round(e.height) } }; });
  check('不帶 fx=0：點銅脈，主角先走過去（走的時候還沒挖、有幕擋著），走到了才挖（' + w0.n + ' → ' + w2.n + '、花 2 小時）', w1.walking && w1.veil && w1.n === w0.n && w2.n === w0.n - 1 && w2.t - w0.t === 120, [w0, w1, w2]);
  check('主角停在銅脈旁（主角腳下離銅脈的框不到 60px）', w2.pc && Math.abs(w2.pc.x + w2.pc.w / 2 - (w2.g.x + w2.g.w / 2)) < 60 && Math.abs(w2.pc.y + w2.pc.h - (w2.g.y + w2.g.h)) < 60, w2);
  await pv.evaluate(() => window.SHL_TRIP._t.setMode('off'));
  const o0 = await pv.evaluate(() => window.SHL.nodeState('chishi').pts.m1);
  await pv.click('[data-testid=gpt-m1]');
  check('選單「趕路演出：不演」：不走、直接挖', await pv.evaluate((o0) => !window.SHL_LOCAL3D.walking() && window.SHL.nodeState('chishi').pts.m1 === o0 - 1, o0));
  await pv.evaluate(() => window.SHL_TRIP._t.setMode('full'));
  await pv.close();

  // ===== 6. 效能（不帶 fx=0；開場照常量、該降級就降級）：閒置、滑鼠移動、走過去 =====
  const pw = await ctx.newPage(); watch(pw);
  await open(pw, base); const st5 = await s3Ready(pw);
  await at(pw, 'chishi', 10); await pw.waitForTimeout(300);
  const lv = await pw.evaluate(() => [window.SHL_STAGE3D.status(), window.SHL_STAGE3D.level()]);
  check('效能頁：立體場景開得起來（' + lv.join('・level ') + '）', st5 === 'ready' && lv[0] === 'ready', lv);
  if (lv[0] === 'ready') {
    const idle = await frames(pw, 1500);
    const fI = frameOk(idle); check('閒置：每幀中位數 ≤50ms、>100ms 的幀 ≤5%（' + frameTxt(fI) + '）', fI.ok, { level: lv[1], long: idle.filter((x) => x > 50).map(Math.round) });
    const pts = [];
    for (const t of ['gpt-m1', 'gpt-m2', 'o3-fire', 'o3-wood', 'gpt-h1', 'local-pc', 'o3-track']) { const b = await box(pw, '[data-testid=' + t + ']'); if (b) pts.push([b.cx, b.cy]); }
    const mv = pw.evaluate(() => new Promise((res) => { const fr = []; let last = performance.now(); const t0 = last; const f = (t) => { fr.push(t - last); last = t; if (t - t0 > 1600) return res(fr.slice(3)); requestAnimationFrame(f); }; requestAnimationFrame(f); }));
    for (let i = 0; i < 24; i++) { const b = pts[(i + 1) % pts.length]; await pw.mouse.move(b[0], b[1], { steps: 3 }); await pw.waitForTimeout(40); }
    const mvf = await mv;
    const fM = frameOk(mvf); check('滑鼠在物件之間移來移去（高亮、小卡一直換）：每幀中位數 ≤50ms、>100ms 的幀 ≤5%（' + frameTxt(fM) + '）', fM.ok, { long: mvf.filter((x) => x > 50).map(Math.round), n: mvf.length });
    await pw.mouse.move(1270, 715);
    await pw.click('[data-testid=o3-wood]');
    const wf = await pw.evaluate(() => new Promise((res) => { const fr = []; let last = performance.now(); const t0 = last; const f = (t) => { fr.push(t - last); last = t; if (!window.SHL_LOCAL3D.walking() || t - t0 > 4000) return res({ fr: fr.slice(3), ms: Math.round(t - t0) }); requestAnimationFrame(f); }; requestAnimationFrame(f); }));
    const fW = frameOk(wf.fr); check('走過去途中每幀中位數 ≤50ms、>100ms 的幀 ≤5%（' + wf.ms + 'ms，' + frameTxt(fW) + '）', wf.fr.length > 3 && fW.ok, { long: wf.fr.filter((x) => x > 50).map(Math.round), n: wf.fr.length });
  }
  await pw.close();

  // ===== 7. 退回：沒有 WebGL =====
  const pn = await ctx.newPage(); watch(pn);
  await pn.addInitScript(() => { const g = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (t, o) { return /webgl/.test(t) ? null : g.call(this, t, o); }; });
  await open(pn, base + '&fx=0'); await at(pn, 'chishi', 10); await pn.waitForTimeout(200);
  const fb = await pn.evaluate(() => ({ s3: window.SHL_STAGE3D.status(), acts: getComputedStyle(document.querySelector('[data-testid=wild-acts]')).display, o3: document.querySelectorAll('[data-testid^=o3-]').length, ic: getComputedStyle(document.querySelector('[data-testid=gpt-m1] .px')).visibility }));
  check('沒有 WebGL：退回原本的畫面，下方行動鈕、圓形圖示都在，沒有 o3-*', fb.s3 === 'failed' && fb.acts === 'flex' && fb.o3 === 0 && fb.ic === 'visible', fb);
  await pn.close();

  // ===== 8. 截圖 =====
  if (WANT_SHOTS) {
    fs.mkdirSync(SHOTS, { recursive: true });
    const sc = await browser.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
    const p = await sc.newPage(); watch(p); await noProbe(p);
    await open(p, base + '&fx=0'); await s3Ready(p);
    const save = (f, buf) => { fs.writeFileSync(path.join(SHOTS, f), buf); const kb = Math.round(buf.length / 1024); check('截圖 ' + f + '（' + kb + 'KB ≤ 300KB）', kb <= 300); };
    const shot = async (f, keep) => { if (!keep) await p.mouse.move(1270, 715); await p.evaluate(() => document.querySelectorAll('[data-testid=feel-banner]').forEach((e) => e.remove())); await p.waitForTimeout(250); save(f, await p.screenshot({ type: 'jpeg', quality: 80 })); };
    const hov = async (sel) => { const b = await box(p, sel); await p.mouse.move(b.cx, b.cy); await p.waitForTimeout(120); };
    await at(p, 'chishi', 10); await shot('devart3c-01-chishi-day.jpg');
    await hov('[data-testid=gpt-m1]'); await shot('devart3c-02-hover-vein.jpg', true);
    await p.mouse.move(1270, 715); await p.click('[data-testid=o3-fire]'); await shot('devart3c-03-fire-menu.jpg', true);
    await p.keyboard.press('Escape');
    await p.click('[data-testid=o3-acts]'); await shot('devart3c-06-action-list.jpg'); await p.click('[data-testid=o3-acts]');
    await at(p, 'huiyao', 10); await hov('[data-testid=bld-hy_inn]'); await shot('devart3c-07-town-hover-building.jpg', true);
    const n1 = await p.evaluate(() => (document.querySelector('[data-testid^=npc-]') || {}).dataset.testid); await hov('[data-testid=' + n1 + ']'); await shot('devart3c-08-town-hover-person.jpg', true);
    await at(p, 'yk08', 10); await hov('[data-testid=bld-yk08_1]'); await shot('devart3c-10-yk08-hut.jpg', true);
    await at(p, 'chishi', 10); await p.click('[data-testid=gpt-m3]'); await hov('[data-testid=gpt-m3]'); await shot('devart3c-04-vein-empty.jpg', true);
    await giveFire(p); await at(p, 'chishi', 21); await p.click('[data-testid=o3-fire]'); await p.click('[data-testid=o3m-light]'); await at(p, 'chishi', 22); await shot('devart3c-05-night-fire.jpg');
    await p.evaluate(() => { const S = window.SHL.state; window.SHL.nodeState('chishi').pts.m3 = 1; S.fire = false; window.SHL_LOCAL3D._t.W().pcAt = null; }); await at(p, 'chishi', 10); await shot('devart3c-09-compare-chishi-after.jpg');
    fs.copyFileSync(path.join(ROOT, 'docs/evidence/shots-devart3a-1201/devart3a-05-chishi-day.jpg'), path.join(SHOTS, 'devart3c-09-compare-chishi-before.jpg'));   // 改前＝DEV-ART3-a 交件時的同一個視角
    await sc.close();
  }

  check('console 0 error', consoleErrors.length === 0, consoleErrors.slice(0, 5));
  await browser.close(); srv.close();
  const pass = results.filter((r) => r.ok).length;
  console.log('\n結果：' + pass + '/' + results.length + ' PASS' + (pass === results.length ? '' : '，' + (results.length - pass) + ' FAIL'));
  process.exit(pass === results.length ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(2); });
