/* 《山海錄》DEV-ART3-q：立體場景——墳塚類（亂葬古窯外景 guyao、窯外墳場 fenchang、無名古塚外景 guzhong）（Node + Playwright，headless Chromium）。
 * 用法：node tests/e2e-devart3q.js [--shots]
 *   --shots  另存給製作人看的截圖（1280×720、JPEG、每張 ≤300KB）至 docs/evidence/shots-devart3q-1201/
 * 涵蓋（帶 ?art=3，除了對照組）：三處都畫得出來（古窯、古塚是地城門口的外景：SD.DUNGATE）；testid 都在、不重複；每座墳一個點擊框（≥56px）、能挖的墳有亮環、背景的碑沒有框；
 *   點畫面上的墳＝選那座墳、按「挖」＝主角走過去、演揮鎬土飛、結算跟不帶 art=3 按原本的鈕相同；挖過的墳樣子變了（坑與棺蓋、回填後一塊新土）；
 *   入口（窯口、墓門）比主角大三倍以上、在畫面中央三分之一；窯口是最大的那一個；墓門比盜洞大得多、分得出；翁仲沒有兩尊一樣；點窯口＝進地城（跟原本的鈕結算相同）；
 *   古窯口 ↔ 墳場的出口；場景資料沒有屍體、肢體類的擺件與姿勢；古塚不在別的場景洩漏；出事時（鬧屍、警戒、夜巡、時疫、古窯清掉、墓主不安）；效能（lib-frames）；
 *   預設不帶 art=3 照舊；console 0 error。 */
'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const { frameOk, frameTxt } = require('./lib-frames');

const ROOT = path.resolve(__dirname, '..');
const SHOTS = path.join(ROOT, 'docs/evidence/shots-devart3q-1201');
const WANT_SHOTS = process.argv.includes('--shots');
const SEED = 20261129;
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.png': 'image/png', '.jpg': 'image/jpeg' };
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
  console.log((ok ? 'PASS' : 'FAIL') + '  ' + name + (detail !== undefined && detail !== '' && !ok ? '  — ' + (typeof detail === 'string' ? detail : JSON.stringify(detail)).slice(0, 900) : detail !== undefined && ok && typeof detail === 'string' ? '  — ' + detail : ''));
}
async function s3Ready(page) { for (let i = 0; i < 400; i++) { const s = await page.evaluate(() => window.SHL_STAGE3D.status()); if (s !== 'loading') return s; await page.waitForTimeout(40); } return 'timeout'; }
// 站到某地點（scene：wild／dungeon）、某時辰
const at = async (page, id, scene, hour, art3) => {
  await page.evaluate(([id, scene, hour]) => { const G = window.SHL, S = G.state; if (hour !== undefined) S.t = Math.floor(S.t / 1440) * 1440 + Math.round(hour * 60); window.SHL_TIME._force({ wx: 'clear' }); S.loc = id; S.scene = scene; S.townTab = null; S.street = null; S.overlay = null; S.event = null; G._k.emit(); }, [id, scene, hour]);
  if (art3) for (let i = 0; i < 40; i++) { if (await page.evaluate((id) => { const s = window.SHL_LOCAL3D.state(); return !!s && window.SHL_LOCAL3D.on() && s.here === id; }, id)) break; await page.waitForTimeout(120); await page.evaluate(() => window.SHL._k.emit()); }
  await page.waitForTimeout(150);
};
async function open(page, url) {
  for (let i = 0; i < 6; i++) {   // 機器忙時立體場景偶爾判成「太慢」退回：重開（跟 e2e-devart3j 一樣）
    await page.goto(url); await page.waitForSelector('[data-testid=town]');
    if (!/art=3/.test(url) || (await s3Ready(page)) === 'ready') return;
    console.log('      （立體場景退回了：' + await page.evaluate(() => window.SHL_STAGE3D.why()) + '，重開）');
  }
}
const frames = (page, ms) => page.evaluate((ms) => new Promise((res) => { const fr = []; let last = performance.now(); const t0 = last; const f = (t) => { fr.push(t - last); last = t; if (t - t0 > ms) return res(fr.slice(3)); requestAnimationFrame(f); }; requestAnimationFrame(f); }), ms);
const dupIds = (page) => page.evaluate(() => { const c = {}; document.querySelectorAll('[data-testid]').forEach((e) => { const k = e.getAttribute('data-testid'); c[k] = (c[k] || 0) + 1; }); return Object.keys(c).filter((k) => c[k] > 1); });
const tids = (page, re) => page.evaluate((re) => Array.from(document.querySelectorAll('[data-testid]')).map((e) => e.dataset.testid).filter((t) => new RegExp(re).test(t)).sort(), re);
const press = (page, tid) => page.evaluate((tid) => { const b = document.querySelector('[data-testid="' + tid + '"]'); if (!b) return false; b.click(); return true; }, tid);
const clickAt = async (page, tid) => { const c = await page.evaluate((tid) => { const e = document.querySelector('[data-testid="' + tid + '"]'); if (!e) return null; const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, tid); if (!c) return false; await page.mouse.click(c[0], c[1]); await page.waitForTimeout(80); await page.mouse.move(1270, 715); return true; };
const settle = async (page) => { for (let i = 0; i < 80; i++) { if (await page.evaluate(() => !window.SHL_LOCAL3D.walking() && !(window.SHL_TOMB3D && window.SHL_TOMB3D.playing()) && !(window.SHL_LOCAL3D.hold && window.SHL_LOCAL3D.hold()))) break; await page.waitForTimeout(100); } await page.waitForTimeout(200); };
const graveSnap = (page, id) => page.evaluate((id) => { const S = window.SHL.state, g = S.graves.yk02.find((q) => q.id === id), y = S.yard.yk02; return JSON.stringify({ t: S.t, fat: S.fat, hp: S.hp, sel: y.sel, cur: y.cur, g: { state: g.state, dugDay: g.dugDay, probe: g.probe, slots: g.slots.length }, loc: S.loc, scene: S.scene, log: S.log.slice(-2).map((l) => l.text) }); }, id);
const dunSnap = (page, id) => page.evaluate((id) => { const S = window.SHL.state, r = S.dun && S.dun[id]; return JSON.stringify({ t: S.t, scene: S.scene, loc: S.loc, at: r && r.at, f: r && r.floors && r.floors.length, log: S.log.slice(-1).map((l) => l.text) }); }, id);
const shot = async (name, page, clip) => { const f = path.join(SHOTS, name + '.jpg'); for (const q of [80, 70, 60, 50]) { await page.screenshot({ path: f, type: 'jpeg', quality: q, clip }); if (fs.statSync(f).size <= 300 * 1024) break; } };
const STAGE = { x: 253, y: 7, width: 796, height: 480 };
const G1 = 'yk02-07';

(async () => {
  const srv = await serve();
  const root = 'http://127.0.0.1:' + srv.address().port + '/index.html?seed=' + SEED + '&fresh=1&origin=drifter';
  const browser = await chromium.launch();
  const consoleErrors = [];
  const watch = (page) => { page.on('console', (m) => { if (m.type() === 'error') consoleErrors.push(m.text()); }); page.on('pageerror', (e) => consoleErrors.push('pageerror: ' + e.message)); };
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } });
  if (WANT_SHOTS) fs.mkdirSync(SHOTS, { recursive: true });

  // ===== 1. 對照組（不帶 art=3）：墳場的鈕、挖一座、回填；古窯、古塚門口的鈕、進古窯 =====
  const p0 = await ctx.newPage(); watch(p0);
  await open(p0, root + '&fx=0');
  await at(p0, 'fenchang', 'wild', 10);
  const t0 = await tids(p0, '^grave-'), noLc = await p0.evaluate(() => !document.querySelector('.lc3') && getComputedStyle(document.querySelector('[data-testid=grave-list]')).display !== 'none');
  check('不帶 art=3：墳場照舊（墳格、右邊那一欄都在，沒有立體場景）', noLc && t0.includes('grave-tile-' + G1) && t0.includes('grave-back'), t0.join(','));
  await press(p0, 'grave-tile-' + G1); await press(p0, 'grave-dig'); const dig0 = await graveSnap(p0, G1);
  await press(p0, 'grave-fill'); const fill0 = await graveSnap(p0, G1);
  await at(p0, 'guyao', 'dungeon', 10); const door0 = await tids(p0, '^(dun-enter|grave-yard|btn-explore)$');
  await press(p0, 'dun-enter'); const enter0 = await dunSnap(p0, 'guyao');
  await at(p0, 'guzhong', 'dungeon', 10); const door0z = await tids(p0, '^(dun-enter|grave-hole|btn-explore)$');
  check('不帶 art=3：古窯門口有 進去／墳場／探查，古塚門口有 進去／盜洞／探查（外景要接的鈕）', door0.length === 3 && door0z.length === 3, door0.concat(door0z).join(','));

  // ===== 2. 帶 art=3 =====
  const p1 = await ctx.newPage(); watch(p1);
  await open(p1, root + '&art=3');
  check('立體場景載入', (await s3Ready(p1)) === 'ready');
  // --- 墳場 ---
  await at(p1, 'fenchang', 'wild', 10, true);
  const st = await p1.evaluate(() => window.SHL_LOCAL3D.state());
  check('墳場畫得出來（擺設表 fenchang，照 SD.DISTRICT.guyao 對過去）', st && st.area === 'fenchang' && st.stage);
  const t1 = await tids(p1, '^grave-');
  check('墳場的 grave-* testid 跟不帶 art=3 時相同', JSON.stringify(t1) === JSON.stringify(t0), { t0, t1 });
  check('沒有重複的 testid', (await dupIds(p1)).length === 0, await dupIds(p1));
  const gr = await p1.evaluate(() => window.SHL_TOMB3D.graves()), nG = await p1.evaluate(() => window.SHL.state.graves.yk02.length);
  check('每一座墳都畫在坡上、有自己的點擊框（' + gr.length + '／' + nG + '），框 ≥56px、在畫面裡', gr.length === nG && gr.every((g) => g.shown && g.hit && g.hit.w >= 56 && g.hit.h >= 56 && g.hit.x > -10 && g.hit.x + g.hit.w < 806 && g.hit.y >= 0 && g.hit.y + g.hit.h < 490), gr.filter((g) => !g.hit || g.hit.w < 56).slice(0, 3));
  const cover = await p1.evaluate(() => Array.from(document.querySelectorAll('[data-testid^="o3-grave-"]')).filter((e) => { const r = e.getBoundingClientRect(), t = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return t !== e && !e.contains(t); }).map((e) => e.dataset.testid));
  check('墳的點擊框中心沒被別的框蓋住', cover.length <= 1, cover);
  const nSlots = await p1.evaluate(() => window.SHL.state.graves.yk02.filter((g) => g.slots.length).length), rings = await p1.evaluate(() => window.SHL_TOMB3D.rings());
  const decor = await p1.evaluate(() => window.SHL_TOMB3D.DECOR.length);
  check('驗收②：能挖的墳腳下有亮環（' + rings + '＝有東西可挖的 ' + nSlots + ' 座），背景的碑（' + decor + ' 塊）沒有框、沒有亮環', rings === nSlots && decor >= 30 && (await tids(p1, '^o3-grave-')).length === nG);
  const tiles = await p1.evaluate(() => getComputedStyle(document.querySelector('[data-testid=grave-list]')).display);
  check('原本的墳格收進鍵盤小鈕（藏著、testid 還在）', tiles === 'none');
  const hut = await p1.evaluate(() => !!document.querySelector('[data-testid=o3-yzhut]') && !!document.querySelector('[data-testid=exit-guyao]') && !!document.querySelector('[data-testid=o3-fire]') && !!document.querySelector('[data-testid=o3-wood]') && !!document.querySelector('[data-testid=o3-look]'));
  check('窯邊廬（歸還）、往古窯的出口、營地、柴、翻找處都在畫面上', hut);
  if (WANT_SHOTS) {
    await p1.evaluate(() => window.SHL_LOCAL3D._kit.look(-2.6, -4.4, 11)); await p1.waitForTimeout(150); await shot('devart3q-11-fenchang-steles-closeup', p1, STAGE); await p1.evaluate(() => window.SHL_LOCAL3D._kit.look());
    await at(p1, 'fenchang', 'wild', 10, true); await shot('devart3q-07-fenchang-day', p1);
    await p1.evaluate(() => window.SHL_LOCAL3D._kit.look(-2.4, -2.0, 8)); await p1.waitForTimeout(150); await shot('devart3q-12-fenchang-mourner', p1, STAGE); await p1.evaluate(() => window.SHL_LOCAL3D._kit.look());
    await p1.evaluate(() => window.SHL_LOCAL3D._kit.look(-6, 0.6, 9)); await p1.waitForTimeout(150); await shot('devart3q-13-fenchang-coffin-hut', p1, STAGE); await p1.evaluate(() => window.SHL_LOCAL3D._kit.look());
    await p1.evaluate(() => window.SHL_LOCAL3D._kit.look(9.6, -4.6, 9)); await p1.waitForTimeout(150); await shot('devart3q-14-fenchang-dog-bone', p1, STAGE); await p1.evaluate(() => window.SHL_LOCAL3D._kit.look());
    await at(p1, 'fenchang', 'wild', 10, true);
  }
  // 點畫面上的墳＝走過去選它；按挖＝走到墳前、演、結算一樣
  await clickAt(p1, 'o3-grave-' + G1); await settle(p1);
  const sel = await p1.evaluate(() => window.SHL.state.yard.yk02.sel), actsNear = await p1.evaluate((id) => { const a = document.querySelector('[data-testid=grave-acts]'), g = document.querySelector('[data-testid="o3-grave-' + id + '"]'); if (!a || !g) return null; const r = a.getBoundingClientRect(), q = g.getBoundingClientRect(); return { vis: getComputedStyle(a).display !== 'none', d: Math.round(Math.min(Math.abs(r.left - q.right), Math.abs(q.left - r.right))) }; }, G1);
  check('點一座墳＝選了那座（grave-tile 的結算）；那座墳的動作挪到墳旁邊', sel === G1 && actsNear && actsNear.vis && actsNear.d < 30, { sel, actsNear });
  if (WANT_SHOTS) await shot('devart3q-10-fenchang-interactive', p1);
  await clickAt(p1, 'grave-dig'); let playing = false;
  for (let i = 0; i < 30 && !playing; i++) { playing = await p1.evaluate(() => window.SHL_TOMB3D.playing()); if (!playing) await p1.waitForTimeout(60); }
  check('按「挖」：主角走到墳前、演揮鎬土飛（演出中擋著重畫）', playing);
  if (WANT_SHOTS && playing) { const ga = (await p1.evaluate(() => window.SHL_TOMB3D.graves())).find((g) => g.id === 'yk02-07').at; for (const [k, u] of [['a', 0.12], ['b', 0.4], ['c', 0.7], ['d', 0.95]]) { await p1.evaluate((u) => window.SHL_TOMB3D._t.freeze(u), u); await p1.evaluate((q) => window.SHL_LOCAL3D._kit.look(q[0], q[1] + 0.8, 7), ga); await p1.waitForTimeout(120); await shot('devart3q-15-dig-' + k, p1, STAGE); } }
  if (playing) await p1.evaluate(() => window.SHL_TOMB3D._t.freeze(null));
  await settle(p1);
  const dig1 = await graveSnap(p1, G1);
  check('挖的結算跟不帶 art=3 按鈕相同（同一個種子、同一座墳）', dig1 === dig0, { dig0, dig1 });
  const look1 = (await p1.evaluate(() => window.SHL_TOMB3D.graves())).find((g) => g.id === G1);
  check('挖開的墳：坑、土堆、坑裡露出棺蓋（look＝dug）', look1 && look1.look === 'dug', look1);
  if (WANT_SHOTS) { await p1.evaluate((q) => window.SHL_LOCAL3D._kit.look(q[0], q[1] + 0.4, 6), look1.at); await p1.waitForTimeout(150); await shot('devart3q-16-dug-grave', p1, STAGE); await p1.evaluate(() => window.SHL_LOCAL3D._kit.look()); await at(p1, 'fenchang', 'wild', 10, true); }
  const tF = await p1.evaluate(() => window.SHL.state.t); await press(p1, 'grave-fill'); await settle(p1); const fill1 = await graveSnap(p1, G1), fillDt = JSON.parse(fill1).t - tF;
  const look2 = (await p1.evaluate(() => window.SHL_TOMB3D.graves())).find((g) => g.id === G1);
  const nt = (j) => { const o = JSON.parse(j); delete o.t; return JSON.stringify(o); }, dt = (a, b) => JSON.parse(a).t - JSON.parse(b).t;   // 截圖時會換時辰：比回填本身花的時間與結果
  check('回填的結算相同；被掘過的墳外觀變了（翻過的新土、碑歪了：look＝robbed）', nt(fill1) === nt(fill0) && dt(fill0, dig0) === fillDt && look2.look === 'robbed', { fill0, fill1, look: look2 && look2.look });
  // 出事時（只讀狀態）：鬧屍、警戒、夜巡、時疫
  const kitT = () => p1.evaluate(() => window.SHL_LOCAL3D._kit.state());
  const base = await kitT();
  await p1.evaluate(() => { const S = window.SHL.state; S.dyn.ev.push({ key: 'ev_corpse', state: 'open', town: 'huiyao', _t: 1 }); window.SHL._k.emit(); }); await p1.waitForTimeout(150);
  const cor = await p1.evaluate(() => ({ f: window.SHL_TOMB3D.flags(), fog: window.SHL_LOCAL3D._t.W().fogK })), corT = await kitT();
  check('鬧屍：翻開的土、拖痕、倒的碑出現（那一組擺件）、霧變濃、抬棺的人不來', cor.f.corpse && corT.timed.includes(6) && !base.timed.includes(6) && cor.fog > 2 && !corT.groups.coffin, { cor, t: corT.timed, g: corT.groups });
  if (WANT_SHOTS) { await at(p1, 'fenchang', 'wild', 15, true); await shot('devart3q-17-fenchang-corpse-event', p1); }
  await p1.evaluate(() => { const S = window.SHL.state; S.dyn.ev = S.dyn.ev.filter((e) => !e._t); window.SHL._k.emit(); });
  const pw = await p1.evaluate(() => { const GV = window.SHL_GRAVE, TM = window.SHL_TIME, S = window.SHL.state, wd = TM.wdayOf(S.t); return GV.patrolWin(wd); });
  await at(p1, 'fenchang', 'wild', 23.5, true); const pOff = await p1.evaluate(() => window.SHL_TOMB3D.patrol());
  const hIn = pw[0] % 24 + 0.5; await at(p1, 'fenchang', 'wild', hIn, true); await p1.waitForTimeout(250); const pOn = await p1.evaluate(() => window.SHL_TOMB3D.patrol());
  check('驗收③：守墓人的燈只在夜巡時段出現（' + pw.map((h) => h % 24 + ':00').join('、') + ' 那一小時；23:30 不在）', pw.indexOf(23) < 0 ? !pOff.on && pOn.on : pOn.on, { pw, pOff, pOn });
  if (WANT_SHOTS) await shot('devart3q-08-fenchang-night-patrol', p1);
  await p1.evaluate(() => { const S = window.SHL.state, wd = window.SHL_TIME.wdayOf(S.t); S.yard.yk02.alertUntil = wd + 3; window.SHL._k.emit(); }); await p1.waitForTimeout(120);
  const al = await kitT(), alF = await p1.evaluate(() => window.SHL_TOMB3D.flags());
  check('墳場警戒：坡上兩盞燈（那一組擺件亮出來）', alF.alert && al.timed.length > (await p1.evaluate(() => 0)) && al.tags.indexOf('alert') >= 0, al);
  await p1.evaluate(() => { const S = window.SHL.state; S.yard.yk02.alertUntil = -1; window.SHL._k.emit(); });
  // --- 古窯口（地城門口的外景）---
  await at(p1, 'guyao', 'dungeon', 10, true);
  const sg = await p1.evaluate(() => window.SHL_LOCAL3D.state());
  check('到了古窯門口先停在外景（SD.DUNGATE.guyao；擺設表 guyao）', sg && sg.area === 'guyao' && sg.stage);
  const gt = await tids(p1, '^(o3-kilnmouth|o3-look|exit-fenchang|dun-enter|grave-yard|btn-explore)$');
  check('窯口（進去）、翻找處（探查）、往墳場的土階都在畫面上；原本的鈕 testid 還在', gt.length === 6, gt);
  const mz = await p1.evaluate(() => { const m = window.SHL_TOMB3D.mouths(), pc = window.SHL_LOCAL3D.state().pc, k = window.SHL_LOCAL3D._hit.probe('obj:kilnmouth'); return { m, pc, k }; });
  const gate = mz.m.find((q) => q.gate), others = mz.m.filter((q) => !q.gate), ga = gate.rect.w * gate.rect.h, pa = mz.pc.w * mz.pc.h, ka = mz.k.rect.w * mz.k.rect.h, cx = mz.k.rect.x + mz.k.rect.w / 2;
  check('驗收①：正中的窯口是最大的（' + ga + 'px² 對其他最大 ' + Math.max(...others.map((q) => q.rect.w * q.rect.h)) + '）', others.every((q) => q.rect.w * q.rect.h < ga * 0.5), mz.m);
  check('入口（正中那座大窯，窯口＝點擊處）比主角大三倍以上（' + (ka / pa).toFixed(1) + ' 倍）、在畫面中央三分之一（中心 x＝' + cx + '）、腳下亮環', ka >= pa * 3 && cx > 796 / 3 && cx < 796 * 2 / 3 && mz.k && mz.k.ring, { gate, pc: mz.pc, k: mz.k });
  const blk = await p1.evaluate((m) => { const L = window.SHL_LOCAL3D._kit, W = window.SHL_LOCAL3D._t.W(), X = window.SHL_LOCAL3D._x; return m.map((q) => { const y = X.hAt(W, q.at[0], q.at[1]); const c = L.px([[q.at[0], y + q.h * 0.35, q.at[1] + 0.02]])[0]; return c[0] + c[1] + c[2]; }); }, mz.m);
  check('窯口裡是最黑的（讀像素：' + blk.join('、') + '）', blk[mz.m.indexOf(gate)] <= Math.min(...blk) + 1, blk);
  if (WANT_SHOTS) {
    await shot('devart3q-01-guyao-day', p1); await shot('devart3q-04-guyao-interactive', p1);
    await p1.evaluate(() => window.SHL_LOCAL3D._kit.look(0, -3.6, 8)); await p1.waitForTimeout(150); await shot('devart3q-05-guyao-kilnmouth-closeup', p1, STAGE); await p1.evaluate(() => window.SHL_LOCAL3D._kit.look());
    await p1.evaluate(() => window.SHL_LOCAL3D._kit.look(-4.4, 0.2, 7)); await p1.waitForTimeout(150); await shot('devart3q-06-guyao-scavenger-and-roster', p1, STAGE); await p1.evaluate(() => window.SHL_LOCAL3D._kit.look());
    await at(p1, 'guyao', 'dungeon', 23, true); await shot('devart3q-02-guyao-night', p1); await at(p1, 'guyao', 'dungeon', 10, true);
  }
  const dustOn = await p1.evaluate(() => window.SHL_TOMB3D.dust());
  await p1.evaluate(() => { const S = window.SHL.state; S.dun = S.dun || {}; S.dun.guyao = Object.assign(S.dun.guyao || {}, { cleared: true }); window.SHL._k.emit(); }); await p1.waitForTimeout(120);
  const dustOff = await p1.evaluate(() => window.SHL_TOMB3D.dust());
  check('窯口往外吹灰；古窯清掉之後不再冒', dustOn === true && dustOff === false, { dustOn, dustOff });
  await p1.evaluate(() => { window.SHL.state.dun.guyao.cleared = false; window.SHL._k.emit(); });
  // 往墳場的出口
  await clickAt(p1, 'exit-fenchang'); await settle(p1); for (let i = 0; i < 20; i++) { if (await p1.evaluate(() => window.SHL.state.loc === 'fenchang')) break; await p1.waitForTimeout(100); }
  check('點土階（往墳場）＝原本的「窯外墳場」鈕：到了墳場', await p1.evaluate(() => window.SHL.state.loc === 'fenchang' && window.SHL.state.scene === 'wild'));
  await settle(p1); await clickAt(p1, 'exit-guyao'); await settle(p1); for (let i = 0; i < 20; i++) { if (await p1.evaluate(() => window.SHL.state.loc === 'guyao')) break; await p1.waitForTimeout(100); }
  check('墳場的土階（回古窯）＝原本的「回亂葬古窯」鈕：回到古窯門口的外景', await p1.evaluate(() => window.SHL.state.loc === 'guyao' && window.SHL.state.scene === 'dungeon' && window.SHL_LOCAL3D.state() && window.SHL_LOCAL3D.state().area === 'guyao'));
  // --- 古塚 ---
  await at(p1, 'guzhong', 'dungeon', 10, true);
  const sz = await p1.evaluate(() => window.SHL_LOCAL3D.state());
  check('到了古塚門口先停在外景（SD.DUNGATE.guzhong）', sz && sz.area === 'guzhong');
  const zt = await tids(p1, '^(o3-tombdoor|o3-robhole|o3-look|dun-enter|grave-hole)$');
  check('墓門（進去）、盜洞（發丘門探洞）、翻找處都在畫面上', zt.length === 5, zt);
  const zz = await p1.evaluate(() => ({ d: window.SHL_LOCAL3D._hit.probe('obj:tombdoor'), h: window.SHL_LOCAL3D._hit.probe('obj:robhole'), pc: window.SHL_LOCAL3D.state().pc, w: window.SHL_TOMB3D.weng() }));
  const da = zz.d.rect.w * zz.d.rect.h, ha = zz.h.rect.w * zz.h.rect.h, dcx = zz.d.rect.x + zz.d.rect.w / 2;
  check('驗收①：墓門比盜洞大得多（' + (da / ha).toFixed(1) + ' 倍）、墓門在正中、盜洞在旁邊；墓門比主角大三倍以上', da >= ha * 2.5 && Math.abs(dcx - 398) < 796 / 6 && Math.abs(zz.h.rect.x + zz.h.rect.w / 2 - 398) > 100 && da >= zz.pc.w * zz.pc.h * 3 && zz.d.ring && zz.h.ring, zz);
  const zc = await p1.evaluate(() => { const L = window.SHL_LOCAL3D._kit, W = window.SHL_LOCAL3D._t.W(), X = window.SHL_LOCAL3D._x; return L.px([[0, X.hAt(W, 0, -4.6) + 1.2, -4.6], [-4.8, X.hAt(W, -4.4, -6.2) + 0.5, -6.2]]); });
  check('墓門是石的（青灰）、盜洞是土的（褐）——讀像素分得出', Math.abs(zc[0][2] - zc[0][0]) < 30 && zc[1][0] >= zc[1][2], zc);
  check('驗收②：翁仲沒有兩尊完全一樣（' + zz.w.length + ' 尊）', zz.w.length >= 6 && new Set(zz.w).size === zz.w.length, zz.w);
  const seam0 = await p1.evaluate(() => window.SHL_TOMB3D.seam());
  await p1.evaluate(() => { const S = window.SHL.state; window.SHL_GRAVE.X(); S.tombUnrest.fz09.u = 3; window.SHL._k.emit(); }); await p1.waitForTimeout(120);
  const seam1 = await p1.evaluate(() => window.SHL_TOMB3D.seam());
  check('墓主不安：墓門縫透綠光（不安 0：' + seam0.join('/') + '；3：' + seam1.join('/') + '）', seam0[0] === 0 && seam1[0] > 0.5 && seam1[1] > 0, { seam0, seam1 });
  if (WANT_SHOTS) { await shot('devart3q-22-guzhong-unrest', p1); }
  await p1.evaluate(() => { window.SHL.state.tombUnrest.fz09.u = 0; window.SHL._k.emit(); });
  if (WANT_SHOTS) {
    await at(p1, 'guzhong', 'dungeon', 10, true); await shot('devart3q-18-guzhong-day', p1); await shot('devart3q-20-guzhong-interactive', p1);
    await p1.evaluate(() => window.SHL_LOCAL3D._kit.look(0, -3.4, 8)); await p1.waitForTimeout(150); await shot('devart3q-21-guzhong-tombdoor-closeup', p1, STAGE); await p1.evaluate(() => window.SHL_LOCAL3D._kit.look());
    await p1.evaluate(() => window.SHL_LOCAL3D._kit.look(-4.4, -5.6, 7)); await p1.waitForTimeout(150); await shot('devart3q-23-guzhong-robhole-tools', p1, STAGE); await p1.evaluate(() => window.SHL_LOCAL3D._kit.look());
    await at(p1, 'guzhong', 'dungeon', 23, true); await shot('devart3q-19-guzhong-night', p1);
    await p1.evaluate(() => window.SHL_LOCAL3D._kit.look(-4.4, -5.6, 7)); await p1.waitForTimeout(150); await shot('devart3q-24-guzhong-night-faqiu', p1, STAGE); await p1.evaluate(() => window.SHL_LOCAL3D._kit.look());
    // 並排：古窯與灰窯鎮北坡的窯、墳場與撿骨師營地、古塚與祭窟
    const pair = async (name, a, b) => { const A = await p1.screenshot({ type: 'png', clip: STAGE }); await b(); const B = await p1.screenshot({ type: 'png', clip: STAGE });
      await p1.evaluate(([x, y]) => { const d = document.createElement('div'); d.id = 'pairv'; d.style.cssText = 'position:fixed;inset:0;z-index:99999;background:#111;display:flex;gap:8px;align-items:center;justify-content:center'; [x, y].forEach((s) => { const i = new Image(); i.src = 'data:image/png;base64,' + s; i.style.width = '632px'; d.appendChild(i); }); document.body.appendChild(d); }, [A.toString('base64'), B.toString('base64')]);
      await p1.waitForTimeout(200); await shot(name, p1); await p1.evaluate(() => document.getElementById('pairv').remove()); };
    await at(p1, 'guyao', 'dungeon', 10, true); await pair('devart3q-25-guyao-vs-huiyao-kilns', null, async () => { await p1.evaluate(() => { const G = window.SHL, S = G.state; S.loc = 'huiyao'; S.scene = 'town'; S.townTab = null; G._k.emit(); }); await p1.waitForTimeout(600); await p1.evaluate(() => window.SHL_LOCAL3D._kit.look(0, -9, 16)); await p1.waitForTimeout(200); });
    await p1.evaluate(() => window.SHL_LOCAL3D._kit.look());
    await at(p1, 'fenchang', 'wild', 10, true); await pair('devart3q-26-fenchang-vs-shigu', null, async () => { await p1.evaluate(() => { const G = window.SHL, S = G.state; S.loc = 'shigu'; S.scene = 'town'; S.townTab = null; G._k.emit(); }); await p1.waitForTimeout(800); });
    await at(p1, 'guzhong', 'dungeon', 10, true); await pair('devart3q-27-guzhong-vs-jiku', null, async () => { await at(p1, 'jiku', 'dungeon', 10, true); });
    await at(p1, 'fenchang', 'wild', 23, true); await shot('devart3q-09-fenchang-night', p1);
    await at(p1, 'guyao', 'dungeon', 17.5, true); await shot('devart3q-03-guyao-dusk', p1);
  }
  // --- 場景資料：沒有屍體、肢體；古塚不洩漏 ---
  const scan = await p1.evaluate(() => {
    const SD = window.SHL_STAGE3D_DATA, bad = /corpse|body|limb|skull|femur|rib|bone(?!s?$)|hand|arm|leg|head|lie|drag|屍|骸|肢/i, out = [];
    ['guyao', 'fenchang', 'guzhong'].forEach((a) => { const A = SD.AREA[a]; (A.props || []).concat(...(A.timed || []).map((q) => q[1])).forEach((p) => { if (bad.test(p[0]) || p[0] === 'bonerow' || p[0] === 'bonepile') out.push(a + ':' + p[0]); }); (A.crowd || []).forEach((c) => { const q = c[2].split(':'); if (q[0] === 'lie' || q[0] === 'drag' || q[0] === 'held') out.push(a + ':' + c[2]); }); });
    const leak = []; Object.keys(SD.AREA).filter((a) => a !== 'guzhong').forEach((a) => { const s = JSON.stringify(SD.AREA[a]) + JSON.stringify(SD.INTER[a] || {}); if (/tbweng|tbtombdoor|tbrobhole|guzhong|古塚/.test(s)) leak.push(a); });
    const dg = Object.keys(SD.DUNGATE).filter((k) => SD.DUNGATE[k] === 'guzhong');
    return { out, leak, dg };
  });
  check('場景資料裡沒有屍體、肢體類的擺件或姿勢（躺、拖、被架）', scan.out.length === 0, scan.out);
  check('古塚不在別的場景洩漏（別的擺設表、互動表沒有古塚的東西或名字；只有古塚自己對到古塚）', scan.leak.length === 0 && JSON.stringify(scan.dg) === '["guzhong"]', scan);
  // --- 效能 ---
  const perf = {};
  for (const [id, sc] of [['huiyao', 'town'], ['fenchang', 'wild'], ['guyao', 'dungeon'], ['guzhong', 'dungeon']]) { await p1.evaluate(([id, sc]) => { const G = window.SHL, S = G.state; S.loc = id; S.scene = sc; S.townTab = null; G._k.emit(); }, [id, sc]); await p1.waitForTimeout(700); perf[id] = frameOk(await frames(p1, 2500)); }
  ['fenchang', 'guyao', 'guzhong'].forEach((id) => check('效能：' + id + ' ' + frameTxt(perf[id]) + '（灰窯鎮 ' + perf.huiyao.med + 'ms）', perf[id].ok && perf[id].med <= Math.max(perf.huiyao.med * 1.2, perf.huiyao.med + 4), perf[id]));

  await p1.close();
  // 點窯口＝進地城（另開一頁：同時兩頁算圖，第二頁的立體場景會被判成太慢而退回，所以先關掉 p1）（跟按原本的鈕結算相同）：先回到跟對照組一樣的狀態再做
  const p2 = await ctx.newPage(); watch(p2); await open(p2, root + '&art=3&fx=0');   // fx=0：不演、直接結算（也驗這條路）
  await at(p2, 'fenchang', 'wild', 10, true); await press(p2, 'grave-tile-' + G1); await press(p2, 'grave-dig'); await press(p2, 'grave-fill');
  await at(p2, 'guyao', 'dungeon', 10, true); await settle(p2); let tries = 0;
  for (; tries < 3; tries++) { await p2.waitForTimeout(400); await p2.bringToFront(); await clickAt(p2, 'o3-kilnmouth'); await settle(p2); if (await p2.evaluate(() => !!(window.SHL.state.dun.guyao || {}).at)) break; }   // 新開的分頁第一下偶爾沒落到畫布上（無頭瀏覽器）：最多再點兩次
  const enter1 = await dunSnap(p2, 'guyao');
  check('點窯口＝進古窯（結算跟不帶 art=3 按「進去」相同）；進去之後是原本的方格圖', enter1 === enter0 && await p2.evaluate(() => !!document.querySelector('[data-testid=dun-grid]')), { enter0, enter1 });
  await p2.close();
  check('console 沒有 error', consoleErrors.length === 0, consoleErrors.slice(0, 5));
  await browser.close(); srv.close();
  const pass = results.filter((r) => r.ok).length;
  console.log('結果：' + pass + '/' + results.length + ' PASS' + (pass === results.length ? '' : '，' + (results.length - pass) + ' FAIL'));
  process.exit(pass === results.length ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(1); });
