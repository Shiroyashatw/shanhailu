/* 《山海錄》DEV-ART3-b：立體場景——灰窯鎮的比例與人（Node + Playwright，headless Chromium；全部帶 ?art=3）。
 * 用法：node tests/e2e-devart3b.js [--shots]
 *   --shots  另存給製作人看的截圖（1280×720、JPEG、每張 ≤300KB）至 docs/evidence/shots-devart3b-1201/
 * 涵蓋：人放大（畫面上人高 44–52px）；街＋鎮心空地看得到的地面比改之前多（量街與空地的可見像素占比）；7 棟＋牌樓＋井同一個畫面看得到；
 *   有名字的人依角色／所在的那棟分到站位、彼此腳底至少隔一個半人寬；20 人壓力測試：每個人都點得到、名牌不互相蓋住超過一半；
 *   路人走在街上（DEV-ART3-e 起照行程走）、同時最多 walkCap 個；主角走到房子後面時畫出剪影；閒置、走動、20 人時每幀 ≤50ms；赤石廢礦的人跟著放大、沒壞；console 0 error。 */
'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const { frameOk, frameTxt } = require('./lib-frames');   // DEV-ART3-f：每幀計時統一量法（中位數 ≤50ms、>100ms 的幀 ≤5%）

const ROOT = path.resolve(__dirname, '..');
const SHOTS = path.join(ROOT, 'docs/evidence/shots-devart3b-1201');
const BEFORE = path.join(ROOT, 'docs/evidence/shots-devart3a-1201/devart3a-01-huiyao-day.jpg');   // 改之前（DEV-ART3-a）同一個視角
const WANT_SHOTS = process.argv.includes('--shots');
const SEED = 20261129;
// 改之前（335cddd，DEV-ART3-a）用同一個量法量的：灰窯鎮 10 點、主角在鎮心，街＋空地（柵內）看得到的地面占整個畫面的比例
const GROUND_BEFORE = 0.070;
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
  console.log((ok ? 'PASS' : 'FAIL') + '  ' + name + (detail !== undefined && detail !== '' ? '  — ' + (typeof detail === 'string' ? detail : JSON.stringify(detail)) : ''));
}
async function s3Ready(page) { for (let i = 0; i < 300; i++) { const s = await page.evaluate(() => window.SHL_STAGE3D.status()); if (s !== 'loading') return s; await page.waitForTimeout(40); } return 'timeout'; }
const at = (page, id, hour, wx) => page.evaluate(([id, hour, wx]) => { const G = window.SHL, S = G.state; if (hour !== undefined) S.t = Math.floor(S.t / 1440) * 1440 + hour * 60; window.SHL_TIME._force(wx ? { wx } : {}); S.loc = id; S.townTab = null; S.street = null; S.overlay = null; S.scene = window.SHL_DATA.PLACES[id] ? 'town' : 'wild'; G._k.emit(); }, [id, hour, wx]);
// 機器忙時第一次量幀可能超過門檻、立體場景自己退回（js/stage3d.js probe）：那就重開，最多三次（退回本身由 e2e-devart3a 測）
async function open(page, url) {
  for (let i = 0; i < 3; i++) {
    await page.goto(url); await page.waitForSelector('[data-testid=town]'); await s3Ready(page);
    if (!/art=3/.test(url)) return;
    await at(page, 'huiyao', 10); await page.waitForTimeout(150);
    if (await page.evaluate(() => window.SHL_STAGE3D.status() === 'ready' && window.SHL_LOCAL3D.on())) return;
    console.log('      （立體場景退回了：' + await page.evaluate(() => window.SHL_STAGE3D.why()) + '，重開）');
  }
}
const clickCheck = (page, sel) => page.evaluate((sel) => {
  const els = Array.from(document.querySelectorAll(sel)).filter((e) => e.offsetParent !== null), bad = [];
  els.forEach((e) => { const r = e.getBoundingClientRect(), t = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); if (!t || !(t === e || e.contains(t))) bad.push([e.dataset.testid || e.className, t && (t.dataset.testid || t.className)]); });
  return { n: els.length, bad };
}, sel);
const frames = (page, ms) => page.evaluate((ms) => new Promise((res) => { const fr = []; let last = performance.now(); const t0 = last; const f = (t) => { fr.push(t - last); last = t; if (t - t0 > ms) return res(fr.slice(3)); requestAnimationFrame(f); }; requestAnimationFrame(f); }), ms);
// 街＋鎮心空地（柵內）看得到的地面占畫面的比例：地面換成「街與空地＝洋紅、其他＝黑」的平塗圖畫一張，數洋紅
const groundFrac = (page) => page.evaluate(() => {
  const W = window.SHL_LOCAL3D._t.W(), T = window.THREE, R = window.SHL_STAGE3D.renderer(), A = W.A, G = A.ground;
  let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; A.fence.forEach((f) => { x0 = Math.min(x0, f[0], f[2]); x1 = Math.max(x1, f[0], f[2]); z0 = Math.min(z0, f[1], f[3]); z1 = Math.max(z1, f[1], f[3]); });
  const ds = (px, pz, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], L = dx * dx + dz * dz || 1; let t = ((px - a[0]) * dx + (pz - a[1]) * dz) / L; t = Math.max(0, Math.min(1, t)); return Math.hypot(px - a[0] - t * dx, pz - a[1] - t * dz); };
  const c = document.createElement('canvas'); c.width = G.w * 4; c.height = G.d * 4; const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, c.width, c.height); g.fillStyle = '#f0f';
  const PZ = A.plaza;
  for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) {
    const wx = G.x0 + (x + 0.5) / 4, wz = G.z0 + (y + 0.5) / 4; if (wx < x0 || wx > x1 || wz < z0 || wz > z1) continue;
    if (A.streets.some((s) => ds(wx, wz, s[0], s[1]) < s[2]) || (PZ && ((wx - PZ[0]) / PZ[2]) ** 2 + ((wz - PZ[1]) / PZ[3]) ** 2 < 1)) g.fillRect(x, y, 1, 1);
  }
  const tex = new T.CanvasTexture(c), mat = new T.MeshBasicMaterial({ map: tex, fog: false }), old = W.ground.material; W.ground.material = mat;
  const w = 398, h = W.h >> 1, rt = new T.WebGLRenderTarget(w, h); R.setRenderTarget(rt); R.render(W.scene, W.cam); const px = new Uint8Array(w * h * 4); R.readRenderTargetPixels(rt, 0, 0, w, h, px); R.setRenderTarget(null);
  let n = 0; for (let i = 0; i < px.length; i += 4) if (px[i] > 200 && px[i + 1] < 60 && px[i + 2] > 200) n++;
  W.ground.material = old; rt.dispose(); tex.dispose(); mat.dispose(); window.SHL_LOCAL3D._t.draw();
  return Math.round(n / (w * h) * 1000) / 1000;
});
// 站位、名牌、可點框：世界座標的最小間距、名牌兩兩重疊（占小的那張的幾成）
const crowdStat = (page) => page.evaluate(() => {
  const st = window.SHL_LOCAL3D.state(), P = st.npcs, L = Object.values(st.labs);
  let dmin = 99, omax = 0;
  for (let i = 0; i < P.length; i++) for (let j = i + 1; j < P.length; j++) dmin = Math.min(dmin, Math.hypot(P[i][0] - P[j][0], P[i][1] - P[j][1]));
  for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) { const a = L[i], b = L[j], ox = Math.max(0, Math.min(a[0] + a[2], b[0] + b[2]) - Math.max(a[0], b[0])), oy = Math.max(0, Math.min(a[1] + a[3], b[1] + b[3]) - Math.max(a[1], b[1])); omax = Math.max(omax, ox * oy / Math.min(a[2] * a[3], b[2] * b[3])); }
  const W = window.SHL_LOCAL3D._t.W(), pc = [W.pc.position.x, W.pc.position.z], dpc = Math.min.apply(null, P.map((p) => Math.hypot(p[0] - pc[0], p[1] - pc[1])).concat([99]));
  return { n: P.length, dom: document.querySelectorAll('[data-testid=town] [data-testid^=npc-]').length, labs: L.length, dmin: Math.round(dmin * 100) / 100, dpc: Math.round(dpc * 100) / 100, omax: Math.round(omax * 100) / 100, gap: 1.35 * 0.75 * 1.5 };
});

(async () => {
  const srv = await serve();
  const root = 'http://127.0.0.1:' + srv.address().port + '/index.html?seed=' + SEED + '&fresh=1&origin=drifter';
  const browser = await chromium.launch();
  const consoleErrors = [];
  const watch = (page) => { page.on('console', (m) => { if (m.type() === 'error') consoleErrors.push(m.text()); }); page.on('pageerror', (e) => consoleErrors.push('pageerror: ' + e.message)); };
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } });

  // ===== 1. 預設（不帶 art=3）照舊 =====
  const p0 = await ctx.newPage(); watch(p0);
  await p0.goto(root + '&walk=0&fx=0'); await p0.waitForSelector('[data-testid=town]'); await at(p0, 'huiyao', 10); await p0.waitForTimeout(300);
  await p0.waitForSelector('[data-testid=isostage]', { timeout: 15000 }).catch(() => {});
  check('預設不帶 art=3：沒有立體場景、灰窯鎮是斜視角街景（平面街景已拿掉）', await p0.evaluate(() => typeof window.THREE === 'undefined' && !document.querySelector('[data-testid=stage3d]') && !!document.querySelector('[data-testid=isostage]')));
  await p0.close();

  // ===== 2. 比例：人、地面、全鎮同一個畫面 =====
  const pg = await ctx.newPage(); watch(pg);
  await open(pg, root + '&art=3&walk=0&fx=0');
  await at(pg, 'huiyao', 10); await pg.waitForTimeout(200);
  const v1 = await pg.evaluate(() => { const st = window.SHL_LOCAL3D.state(), el = document.querySelector('[data-testid=town]'), er = el.getBoundingClientRect(); return { pc: st.pc, blds: st.blds, ew: Math.round(er.width), eh: Math.round(er.height), well: (() => { const W = window.SHL_LOCAL3D._t.W(), T = window.THREE, v = new T.Vector3(W.A.well.x, 1, W.A.well.z).project(W.cam); return [Math.round((v.x + 1) / 2 * 796), Math.round((1 - v.y) / 2 * W.h)]; })() }; });
  const ph = Math.round(v1.pc.h * 20 / 24);   // 立牌 24 格高、人占 20 格
  check('人放大：1280×720 的畫面裡主角高 ' + ph + 'px（44–52）', ph >= 44 && ph <= 52, v1.pc);
  const gf = await groundFrac(pg);
  check('看得到的空地（街＋鎮心，柵內）：' + GROUND_BEFORE + ' → ' + gf + '（' + (gf / GROUND_BEFORE).toFixed(2) + ' 倍，要 ≥1.8 倍）', gf >= GROUND_BEFORE * 1.8, gf);
  check('7 棟＋牌樓都在同一個畫面裡（外框不出畫面、各自至少 60×50px）、井也在', v1.blds.length === 8 && v1.blds.every((b) => b.x >= -4 && b.y >= -4 && b.x + b.w <= v1.ew + 4 && b.y + b.h <= v1.eh + 4 && b.w >= 60 && b.h >= 50) && v1.well[0] > 0 && v1.well[0] < 796 && v1.well[1] > 0 && v1.well[1] < 520, v1.blds.map((b) => [b.id, b.x, b.y, b.w, b.h]));
  // 相對位置照舊：天星分號在西北、客棧在東北、鎮衙在北邊中間、藥鋪在西南、鐵鋪在東、牌樓在南
  const B = Object.fromEntries(v1.blds.map((b) => [b.id, [b.x + b.w / 2, b.y + b.h / 2]]));
  check('相對位置照舊（分號西北、鎮衙北、客棧東北、廟西、鐵鋪東、藥鋪西南、牌樓南）', B.hy_market[0] < B.hy_board[0] && B.hy_board[0] < B.hy_inn[0] && B.hy_shrine[0] < B.hy_smith[0] && B.hy_apoth[1] > B.hy_shrine[1] && B.gate[1] > B.hy_board[1] && B.hy_apoth[0] < B.gate[0] && B.hy_shrine[1] > B.hy_market[1], B);

  // ===== 3. 站位 =====
  // redoA1-6：說書人、乞兒拿掉後，灰窯有名字的只剩老礦工（春天白天他在下礦）：這一段（到 crowd(0) 還原）季節關掉讓他上街
  await pg.evaluate(() => { window.SHL._debug.season(false); window.SHL._k.emit(); }); await pg.waitForTimeout(100);
  const s0 = await pg.evaluate(() => { const st = window.SHL_LOCAL3D.state(), A = window.SHL_LOCAL3D._t.W().A, ids = Array.from(document.querySelectorAll('[data-testid=town] .fig[data-a=street]')).map((e) => e.dataset.v); return { ids, npcs: st.npcs, roles: A.roles, stations: A.stations }; });
  const inGroup = (p, g) => s0.stations[g].some((q) => Math.hypot(q[0] - p[0], q[1] - p[1]) < 0.01);
  check('有名字的人照角色站：老礦工在井邊（' + s0.ids.join('、') + '）；沒有說書人、乞兒的角色與說書站位', s0.ids.includes('np_miner') && s0.roles.np_miner === 'well' && s0.ids.every((id, i) => !s0.roles[id] || inGroup(s0.npcs[i], s0.roles[id])) && !s0.ids.includes('np_story') && !s0.ids.includes('np_aman') && !('np_story' in s0.roles) && !('np_aman' in s0.roles) && !('story' in s0.stations), s0);
  const c0 = await crowdStat(pg);
  check('平常人數：站位不重疊（腳底最近 ' + c0.dmin + '，至少 ' + c0.gap.toFixed(2) + '）、也不站在主角身上', c0.dmin >= c0.gap - 0.01 && c0.dpc >= c0.gap - 0.01, c0);
  // 店裡的人站自己那棟的門口：把掌櫃放上街看他站哪
  const sh = await pg.evaluate(() => { const P = window.SHL_DATA.PLACES.huiyao, keep = P.street.slice(); P.street.push('np_shigan'); window.SHL._k.emit(); const st = window.SHL_LOCAL3D.state(), i = Array.from(document.querySelectorAll('[data-testid=town] .fig[data-a=street]')).findIndex((e) => e.dataset.v === 'np_shigan'), p = st.npcs[i]; P.street.length = 0; keep.forEach((q) => P.street.push(q)); window.SHL._k.emit(); return { p, st: window.SHL_LOCAL3D._t.W().A.stations.hy_smith }; });
  check('店裡的人（石記鐵鋪的掌櫃）上街時站自家門口的站位', sh.p && sh.st.some((q) => Math.hypot(q[0] - sh.p[0], q[1] - sh.p[1]) < 0.01), sh);

  // ===== 4. 20 人壓力測試 =====
  const n20 = await pg.evaluate(() => window.SHL_LOCAL3D._t.crowd(20));
  const c20 = await crowdStat(pg);
  check('壓力測試：鎮上 ' + n20 + ' 個有名字的人都畫出來（立牌、可點框、名牌各 20）', n20 === 20 && c20.n === 20 && c20.dom === 20 && c20.labs === 20, c20);
  check('20 人：站位不重疊（腳底最近 ' + c20.dmin + '）、不站在主角身上', c20.dmin >= c20.gap - 0.01 && c20.dpc >= c20.gap - 0.01, c20);
  check('20 人：名牌兩兩重疊最多 ' + Math.round(c20.omax * 100) + '%（不超過一半）', c20.omax <= 0.5, c20);
  const k20 = await clickCheck(pg, '[data-testid=town] [data-testid^=npc-]');
  check('20 人：每個人的中心點得到自己', k20.n === 20 && k20.bad.length === 0, k20);
  const k20b = await clickCheck(pg, '[data-testid=town] .bld > span, [data-testid=town] [data-testid^=spot-]');
  check('20 人：房子的名牌、小地點名牌照樣點得到', k20b.bad.length === 0 && k20b.n >= 11, k20b);
  const last = await pg.evaluate(() => { const e = Array.from(document.querySelectorAll('[data-testid=town] [data-testid^=npc-]')).pop(); return e.dataset.testid; });
  await pg.click('[data-testid=' + last + ']'); await pg.click('[data-testid=o3m-more]'); for (let i = 0; i < 80 && await pg.evaluate(() => window.SHL_LOCAL3D.walking()); i++) await pg.waitForTimeout(50);   // DEV-UI2-c：點人先彈小選單
  check('20 人：點其中一個＝小選單「更多…」跟他說話（' + last + '）', await pg.evaluate((n) => window.SHL.state.street === n.replace('npc-', ''), last));
  await pg.evaluate(() => { window.SHL.state.street = null; window.SHL._k.emit(); });
  const st20 = await pg.evaluate(() => window.SHL_LOCAL3D.state().npcs.length);
  check('還原：crowd(0) 回到原本的人數', await pg.evaluate(() => window.SHL_LOCAL3D._t.crowd(0)) === s0.ids.length, st20);
  await pg.evaluate(() => { window.SHL._debug.season(true); window.SHL._k.emit(); });

  // ===== 5. 遮擋時的剪影 =====
  const gh = await pg.evaluate(() => { const T = window.SHL_LOCAL3D._t; T.place(7.2, -8.0, 3); const a = T.vis(), ga = T.ghost(); T.place(1.7, 1.9, 0); const b = T.vis(), gb = T.ghost(); return { behind: a, ghost: ga, open: b, ghostOpen: gb }; });
  check('主角走到客棧後面：大半被擋住（看得到 ' + gh.behind.seen + '／' + gh.behind.all + '），房子上畫出剪影（' + gh.ghost + ' 個像素）', gh.behind.all > 60 && gh.behind.frac < 0.5 && gh.ghost > gh.behind.all * 0.3, gh);
  check('主角站在空地：整個看得到（' + gh.open.seen + '／' + gh.open.all + '），沒有多畫剪影（' + gh.ghostOpen + '）', gh.open.frac > 0.95 && gh.ghostOpen < 10, gh);
  await at(pg, 'huiyao', 22); await pg.waitForTimeout(100);
  const gn = await pg.evaluate(() => { const T = window.SHL_LOCAL3D._t; T.place(7.2, -8.0, 3); const g = T.ghost(); T.place(1.7, 1.9, 0); return g; });
  check('夜裡剪影照樣看得到（' + gn + ' 個像素）', gn > 60, gn);

  // ===== 6. 赤石廢礦：人跟著放大、沒壞 =====
  await at(pg, 'chishi', 10); await pg.waitForTimeout(150);
  const ch = await pg.evaluate(() => { const st = window.SHL_LOCAL3D.state(), el = document.querySelector('[data-testid=wild]'), er = el.getBoundingClientRect(), pc = el.querySelector('[data-testid=local-pc]').getBoundingClientRect(); return { area: st.area, pc: st.pc, box: [Math.round(pc.left - er.left), Math.round(pc.top - er.top), Math.round(pc.width), Math.round(pc.height)], tags: Object.keys(st.tags).length }; });
  const cph = Math.round(ch.pc.h * 20 / 24);
  check('赤石廢礦：主角跟著放大（' + cph + 'px）、可點框對得上、5 個名牌都在', ch.area === 'chishi' && cph >= 42 && cph <= 70 && Math.abs(ch.box[0] - ch.pc.x) <= 1 && Math.abs(ch.box[3] - ch.pc.h) <= 1 && ch.tags === 5, ch);
  await pg.close();

  // ===== 7. 路人：路線與上限；效能 =====
  const pw = await ctx.newPage(); watch(pw);
  await open(pw, root + '&art=3');
  await at(pw, 'huiyao', 10); await pw.waitForTimeout(400);
  const wk = await pw.evaluate(() => {
    const W = window.SHL_LOCAL3D._t.W(), A = W.A, st = window.SHL_LOCAL3D.state();
    // DEV-ART3-e：路人改照行程走（js/stage3d_folk.js），不再沿 A.walks 來回；改成檢查「不穿進房子」
    const on = (m) => !Object.values(A.blds).some((B) => Math.abs(m.position.x - B.x) < B.w / 2 && Math.abs(m.position.z - B.z) < B.d / 2);
    const dom = Array.from(document.querySelectorAll('[data-testid=town] .walker')), shown = dom.filter((e) => e.style.display !== 'none');
    return { total: dom.length, shown: shown.length, vis: st.walkers, cap: st.walkCap, onRoute: W.walkers.filter((m) => m.visible).every(on), kid: dom.filter((e) => e.classList.contains('kid')).every((e) => e.style.display !== 'none') };
  });
  // DEV-ART3-e：進了店、還沒進鎮的路人不畫（框也收起來），所以畫出來的不一定等於 min(DOM, 上限)
  check('路人：同時最多 ' + wk.cap + ' 個（DOM ' + wk.total + ' 個、畫出 ' + wk.vis + ' 個），可點的孩子一定在', wk.cap > 0 && wk.vis <= wk.cap && wk.shown === wk.vis && wk.vis >= 1 && wk.kid, wk);
  check('路人走在街上（畫出來的都不在房子的牆裡）', wk.onRoute && wk.vis > 0, wk);
  const idle = await frames(pw, 1500);
  const fI = frameOk(idle); check('閒置（路人在走）：每幀中位數 ≤50ms、>100ms 的幀 ≤5%（' + frameTxt(fI) + '）', fI.ok, idle.filter((x) => x > 50).map(Math.round));
  await pw.evaluate(() => window.SHL_LOCAL3D._t.crowd(20)); await pw.waitForTimeout(300);
  const idle20 = await frames(pw, 1500);
  const b20 = await pw.evaluate(() => window.SHL_LOCAL3D._t.bench(20));
  console.log('      量一幀（20 人＋路人上限）：' + JSON.stringify(b20));
  const f20 = frameOk(idle20); check('20 人＋路人：每幀中位數 ≤50ms、>100ms 的幀 ≤5%（' + frameTxt(f20) + '；單畫一幀平均 ' + b20.avg + 'ms）', f20.ok && b20.avg <= 50, idle20.filter((x) => x > 50).map(Math.round));
  await pw.click('[data-testid=spot-gd12]');
  const wf = await pw.evaluate(() => new Promise((res) => { const fr = []; let last = performance.now(); const f = (t) => { fr.push(t - last); last = t; if (!window.SHL_LOCAL3D.walking()) return res(fr.slice(3)); requestAnimationFrame(f); }; requestAnimationFrame(f); }));
  const fW = frameOk(wf); check('20 人時區內走動：每幀中位數 ≤50ms、>100ms 的幀 ≤5%（' + frameTxt(fW) + '）', wf.length > 10 && fW.ok, wf.filter((x) => x > 50).map(Math.round));
  await pw.evaluate(() => window.SHL_LOCAL3D._t.crowd(0));
  await pw.close();

  // ===== 8. 截圖 =====
  if (WANT_SHOTS) {
    fs.mkdirSync(SHOTS, { recursive: true });
    const sc = await browser.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
    const save = (f, buf) => { fs.writeFileSync(path.join(SHOTS, f), buf); const kb = Math.round(buf.length / 1024); check('截圖 ' + f + '（' + kb + 'KB ≤ 300KB）', kb <= 300); return buf; };
    const p = await sc.newPage(); watch(p);
    await open(p, root + '&art=3&walk=0&fx=0');
    const shot = async (q, f) => { await q.mouse.move(1270, 715); await q.waitForTimeout(250); return save(f, await q.screenshot({ type: 'jpeg', quality: 80 })); };
    await at(p, 'huiyao', 10); const after = await shot(p, 'devart3b-01-huiyao-day.jpg');
    await at(p, 'huiyao', 22); await shot(p, 'devart3b-02-huiyao-night.jpg');
    await at(p, 'huiyao', 18); await shot(p, 'devart3b-03-huiyao-dusk.jpg');
    await at(p, 'huiyao', 10); await p.evaluate(() => window.SHL_LOCAL3D._t.crowd(20)); await shot(p, 'devart3b-05-crowd20.jpg'); await p.evaluate(() => window.SHL_LOCAL3D._t.crowd(0));
    await at(p, 'huiyao', 15); await p.evaluate(() => window.SHL_LOCAL3D._t.place(7.2, -8.0, 3)); await shot(p, 'devart3b-06-ghost-behind-inn.jpg');
    await at(p, 'chishi', 10); await shot(p, 'devart3b-08-chishi-day.jpg');
    // 平常人數：路人在走（不帶 walk=0、fx=0）
    const q = await sc.newPage(); watch(q); await open(q, root + '&art=3'); await at(q, 'huiyao', 10); await q.waitForTimeout(1500); await shot(q, 'devart3b-04-huiyao-normal.jpg'); await q.close();
    // 改前改後：同一個視角（灰窯鎮 10 點、fx=0），左舊右新，裁中間的場景
    const cmp = await sc.newPage();
    await cmp.setContent('<body style="margin:0;background:#111"><canvas id="c" width="1280" height="720"></canvas></body>');
    await cmp.evaluate(async ([a, b]) => {
      const load = (s) => new Promise((r) => { const i = new Image(); i.onload = () => r(i); i.src = 'data:image/jpeg;base64,' + s; });
      const A = await load(a), B = await load(b), g = document.getElementById('c').getContext('2d');
      g.fillStyle = '#16140f'; g.fillRect(0, 0, 1280, 720); g.imageSmoothingEnabled = true;
      [[A, 0, '改前（DEV-ART3-a）'], [B, 642, '改後（DEV-ART3-b）']].forEach(([im, x, t]) => { g.drawImage(im, 253, 7, 794, 520, x, 150, 638, 418); g.fillStyle = '#d8c9a0'; g.font = '22px sans-serif'; g.fillText(t, x + 12, 136); });
    }, [fs.readFileSync(BEFORE).toString('base64'), after.toString('base64')]);
    save('devart3b-07-compare-before-after.jpg', await cmp.screenshot({ type: 'jpeg', quality: 85 }));
    await sc.close();
  }

  check('console 0 error', consoleErrors.length === 0, consoleErrors.slice(0, 5));
  await browser.close(); srv.close();
  const pass = results.filter((r) => r.ok).length;
  console.log('\n結果：' + pass + '/' + results.length + ' PASS' + (pass === results.length ? '' : '，' + (results.length - pass) + ' FAIL'));
  process.exit(pass === results.length ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(2); });
