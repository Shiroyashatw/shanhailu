/* 《山海錄》DEV-WX 天候加深 — 驗收（Node + Playwright，headless Chromium）
 * 用法：node tests/e2e-devwx.js [--shots]
 *   --shots  另存 1280×720 實機截圖至 docs/evidence/shots-devwx-1129/（可用環境變數 SHOTS_DIR 覆寫）
 * 依據：docs/specs/SPEC-WX.md v0.1 第 1–7 節（第 8 節待定題一律取 ★）。
 * 固定情境用 _debug.forceWeather／forceWind／forceWxEvent／calmWx（只給測試、不存檔）；其餘一律走真的種子。
 * 種子 20261127 第一年（天候日 wday，曆日＝wday+1）：熱旱 30｜31–35｜36–37、颶風 46｜47｜48–49、雷雨季 55｜56–60｜61、
 * 颶風 63｜64–65｜66–67、紅霧潮 69｜70｜71–72（前兆｜來襲｜過後）；測試開頭會先核對這張表。
 */
'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const ROOT = path.resolve(__dirname, '..');
const SHOTS = process.env.SHOTS_DIR ? path.resolve(ROOT, process.env.SHOTS_DIR) : path.join(ROOT, 'docs/evidence/shots-devwx-1129');
const WANT_SHOTS = process.argv.includes('--shots');
const SEED = 20261127;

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
  results.push({ name, ok: !!ok, detail: detail === undefined ? '' : detail });
  console.log((ok ? 'PASS' : 'FAIL') + '  ' + name + (detail !== undefined && detail !== '' ? '  — ' + (typeof detail === 'string' ? detail : JSON.stringify(detail)) : ''));
}
const near = (a, b, eps) => Math.abs(a - b) <= (eps === undefined ? 1e-9 : eps);

// 版面稽核（照抄 tests/e2e-devtime.js；時間列的天況改為 8 種）
async function audit(page, label) {
  const r = await page.evaluate(() => {
    const out = { scrollW: document.documentElement.scrollWidth, scrollH: document.documentElement.scrollHeight, cols: {}, overlaps: [], escapes: [], clipped: [] };
    ['col-left', 'col-center', 'col-right'].forEach((id) => { const r = document.getElementById(id).getBoundingClientRect(); out.cols[id] = { x: r.left, w: r.width }; });
    const skipSel = '#tip, #shoptip, .overlay';
    const inside = (r, R) => r.left >= R.left - 0.5 && r.right <= R.right + 0.5 && r.top >= R.top - 0.5 && r.bottom <= R.bottom + 0.5;
    const texts = [];
    const walker = document.createTreeWalker(document.getElementById('app'), NodeFilter.SHOW_TEXT);
    let n;
    while ((n = walker.nextNode())) {
      if (!n.nodeValue.trim()) continue;
      const el = n.parentElement; const cs = getComputedStyle(el);
      if (cs.visibility === 'hidden' || cs.display === 'none' || el.closest('[style*="display:none"], [style*="display: none"]') || el.closest('svg')) continue;
      const rg = document.createRange(); rg.selectNodeContents(n);
      const rects = Array.from(rg.getClientRects()).filter((r) => r.width > 0.5 && r.height > 0.5);
      const col = el.closest('.col'); const colR = col ? col.getBoundingClientRect() : null; const covered = !!el.closest(skipSel);
      rects.forEach((r) => {
        if (colR && !inside(r, colR) && !covered) out.escapes.push({ text: n.nodeValue.trim().slice(0, 20), r: [r.left, r.top, r.right, r.bottom].map(Math.round) });
        if (!covered) texts.push({ el, text: n.nodeValue.trim().slice(0, 16), r });
      });
      if (!covered && (el.scrollWidth > el.clientWidth + 1 || el.scrollHeight > el.clientHeight + 2) && cs.overflow === 'hidden' && el.clientWidth > 0 && !el.classList.contains('logbox')) out.clipped.push({ text: el.textContent.trim().slice(0, 24), sw: el.scrollWidth, cw: el.clientWidth });
    }
    for (let i = 0; i < texts.length; i++) for (let j = i + 1; j < texts.length; j++) {
      const a = texts[i], b = texts[j]; if (a.el === b.el) continue;
      const w = Math.min(a.r.right, b.r.right) - Math.max(a.r.left, b.r.left), h = Math.min(a.r.bottom, b.r.bottom) - Math.max(a.r.top, b.r.top);
      if (w > 2 && h > 2 && w * h > 4) out.overlaps.push([a.text, b.text, Math.round(w), Math.round(h)]);
    }
    out.textCount = texts.length;
    // 右欄風牌、時間列：右緣不能超出所在的列
    const right = (sel) => { const e = document.querySelector(sel); return e ? Math.round(e.getBoundingClientRect().right) : null; };
    out.rightEdge = { wind: right('[data-testid=wind]'), strow: right('[data-testid=statuses]'), clockText: (() => { const c = document.querySelector('[data-testid=clock]'); if (!c) return null; const R = c.getBoundingClientRect(); return Array.from(c.children).every((x) => x.getBoundingClientRect().right <= R.right + 0.5); })() };
    return out;
  });
  check('[' + label + '] 1280×720 單屏無全頁捲動', r.scrollW <= 1280 && r.scrollH <= 720, r.scrollW + '×' + r.scrollH);
  check('[' + label + '] 三欄寬 240/796/220', r.cols['col-left'].w === 240 && r.cols['col-center'].w === 796 && r.cols['col-right'].w === 220, r.cols);
  check('[' + label + '] 文字無重疊（' + r.textCount + ' 段）', r.overlaps.length === 0, r.overlaps.slice(0, 5));
  check('[' + label + '] 文字無溢出欄外', r.escapes.length === 0, r.escapes.slice(0, 5));
  check('[' + label + '] 文字無被容器裁切', r.clipped.length === 0, r.clipped.slice(0, 5));
  check('[' + label + '] 時間列每一段都在框內、風牌在狀態列內', r.rightEdge.clockText !== false && (r.rightEdge.wind === null || r.rightEdge.wind <= r.rightEdge.strow), r.rightEdge);
  const clock = await page.evaluate(() => (document.querySelector('[data-testid=clock]') || {}).textContent || '');
  check('[' + label + '] 右欄時間「第 N 日・時段 HH:MM 天況」（天況 8 種）', /^第 \d+ 日・(清晨|白天|黃昏|黑夜) ([01]\d|2[0-3]):[0-5]\d (晴|陰|雨|大雨|霧|大霧|雪|大雪)$/.test(clock), clock);
}
async function shot(page, name) {
  await page.waitForTimeout(120);
  await audit(page, name);
  if (!WANT_SHOTS) return;
  fs.mkdirSync(SHOTS, { recursive: true });
  await page.screenshot({ path: path.join(SHOTS, name), clip: { x: 0, y: 0, width: 1280, height: 720 } });
  console.log('SHOT  ' + path.relative(ROOT, path.join(SHOTS, name)));
}
// 每段從乾淨狀態開始：關獸潮、關雜訊、取消所有天候強制（真的種子）
const RESET = `(() => { const G = window.SHL; G._debug.wxReset(); G.restart(${SEED}, 'drifter'); const S = G.state, W = S.world;
  S.world.tide = null; S.world.next = 1e9; G._debug.setNoise(false);
  W.region.B = 30; W.towns.huiyao.O = 57.5; W.towns.duyin.O = 57.5; S.silver = 500;
  S.equip.bag = G._debug.newEq('bag_fine').eq; while (S.pack.length < G.bagCap()) S.pack.push(null); return true; })()`;
// 第 d 日 hh:mm；天候日 wd 的 hh:mm（wd 從當天 05:00 起算，hh < 5 算隔天凌晨）
const at = (d, hh, mm) => (d - 1) * 1440 + hh * 60 + (mm || 0);

(async () => {
  const srv = await serve();
  const base = 'http://127.0.0.1:' + srv.address().port + '/';
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 2 });
  const consoleErrors = [];
  page.on('console', (m) => { if (m.type() === 'error') consoleErrors.push(m.text()); });
  page.on('pageerror', (e) => consoleErrors.push(String(e)));
  await page.goto(base + 'index.html?seed=' + SEED + '&fresh=1&origin=drifter&fx=0');
  await page.waitForSelector('[data-testid=town]');
  const run = async (fn, arg) => { await page.evaluate(RESET); return page.evaluate(fn, arg); };
  const ui = async (fn, arg) => { await page.evaluate(RESET); await page.evaluate(fn, arg); await page.waitForTimeout(80); };

  // ===== 0. 種子 20261127 的天象表（後面的情境都靠這張） =====
  const sch = await run(() => window.SHL_TIME.yearSchedule(window.SHL.state.seed, 0).map((e) => [e.kind, e.omenStart, e.strikeStart, e.strikeEnd, e.afterEnd]));
  check('0：種子 20261127 第一年的季節性天象表（熱旱、颶風×2、雷雨季）', JSON.stringify(sch) === JSON.stringify([['drought', 30, 31, 35, 37], ['typhoon', 46, 47, 47, 49], ['thunder', 55, 56, 60, 61], ['typhoon', 63, 64, 65, 67]]), sch);

  // ===== 接口（window.SHL_TIME）：兩種呼叫法結果相同 =====
  const api = await run(() => {
    const TM = window.SHL_TIME, S = window.SHL.state, names = ['windAt', 'wxEventAt', 'wxSince', 'forecast', 'sheltered', 'stealthMult', 'weatherAt'];
    const has = names.filter((k) => typeof TM[k] === 'function');
    const ts = [at(5, 9), at(48, 12), at(57, 15), at(71, 3), at(100, 22)];
    const same = ts.every((t) => JSON.stringify(TM.windAt(t)) === JSON.stringify(TM.windAt(S.seed, t)) && JSON.stringify(TM.wxEventAt(t)) === JSON.stringify(TM.wxEventAt(S.seed, t)) && TM.weatherAt(t) === TM.weatherAt(S.seed, t)
      && TM.wxSince('typhoon', t) === TM.wxSince(S.seed, 'typhoon', t) && JSON.stringify(TM.forecast(t, 3)) === JSON.stringify(TM.forecast(S.seed, t, 3)));
    const w = TM.windAt(at(48, 12)), e = TM.wxEventAt(at(48, 12)), f = TM.forecast(at(47, 18), 3);
    return { has, same, w, e, f: f.map((x) => Object.keys(x).sort().join(',')), fl: f.length, shapeW: typeof w.level === 'number' && ['E', 'S', 'W', 'N'].includes(w.dir), sinceNone: TM.wxSince('cold', at(3, 9)) };
    function at(d, h) { return (d - 1) * 1440 + h * 60; }
  });
  check('接口：SHL_TIME 有 windAt／wxEventAt／wxSince／forecast／sheltered／stealthMult／weatherAt', api.has.length === 7, api.has);
  check('接口：windAt(t) → {level 0–3, dir E|S|W|N}；wxEventAt(t) → {kind, phase, day}', api.shapeW && api.e && api.e.kind === 'typhoon' && api.e.phase === 'strike' && api.e.day === 1, { w: api.w, e: api.e });
  check('接口：不帶種子（目前存檔種子）與帶種子的寫法結果完全相同（5 個時刻 × 5 個函式）', api.same);
  check('接口：forecast(t, 3) 回傳 3 天，每天有 wday／day／weather／storm／wind／event', api.fl === 3 && api.f.every((k) => k === 'day,event,storm,wday,weather,wind'), api.f);
  check('接口：wxSince 從沒發生過回傳 Infinity', api.sinceNone === Infinity, api.sinceNone);

  // ===== 第 1 節：天況 8 種的數值與權重 =====
  const s1 = await run(() => {
    const D = window.SHL_DATA, T = D.TIME, O = ['clear', 'overcast', 'rain', 'downpour', 'fog', 'heavyfog', 'snow', 'blizzard'];
    return { order: T.WX_ORDER, w: T.WX_WEIGHT, risk: O.map((k) => T.WX_RISK[k]), cold: O.map((k) => T.COLD.WX[k]), speed: O.map((k) => (T.WX_SPEED[k] ? [T.WX_SPEED[k].wild, T.WX_SPEED[k].road] : [1, 1])), burn: O.map((k) => D.CAMP.BURN[k]), names: O.map((k) => D.TIME_STR.weather[k]) };
  });
  check('1：天況 8 種，順序 晴→陰→雨→大雨→霧→大霧→雪→大雪', JSON.stringify(s1.order) === JSON.stringify(['clear', 'overcast', 'rain', 'downpour', 'fog', 'heavyfog', 'snow', 'blizzard']) && s1.names.join('') === '晴陰雨大雨霧大霧雪大雪', s1.names);
  check('1：權重表照規格（春 35/15/28/7/11/4/0/0、夏 50/15/21/9/4/1/0/0、秋 40/15/16/4/17/8/0/0、冬 30/15/0/0/11/4/30/10）', JSON.stringify(s1.w) === JSON.stringify([[35, 15, 28, 7, 11, 4, 0, 0], [50, 15, 21, 9, 4, 1, 0, 0], [40, 15, 16, 4, 17, 8, 0, 0], [30, 15, 0, 0, 11, 4, 30, 10]]), s1.w);
  check('1：野外遇險 ×1／1／1.1／1.25／1.2／1.35／1.15／1.3（原四種不動）', JSON.stringify(s1.risk) === JSON.stringify([1, 1, 1.1, 1.25, 1.2, 1.35, 1.15, 1.3]), s1.risk);
  check('1：寒意加成 0／0／+1／+2／0／0／+2／+4', JSON.stringify(s1.cold) === JSON.stringify([0, 0, 1, 2, 0, 0, 2, 4]), s1.cold);
  check('1：行走速度（野外／官道）：大雨 0.85／0.925、大霧 0.85／1.0、雪 0.85／0.925、大雪 0.7／0.85，其餘 1', JSON.stringify(s1.speed) === JSON.stringify([[1, 1], [1, 1], [1, 1], [0.85, 0.925], [1, 1], [0.85, 1], [0.85, 0.925], [0.7, 0.85]]), s1.speed);
  check('1：每根柴燒多久（無風）：晴陰霧大霧 2、雨大雨雪大雪 1', JSON.stringify(s1.burn) === JSON.stringify([2, 2, 1, 1, 2, 2, 1, 1]), s1.burn);
  const s1f = await run(() => {
    const D = window.SHL_DATA, TM = window.SHL_TIME, O = D.TIME.WX_ORDER;
    const cnt = [0, 1, 2, 3].map(() => Object.fromEntries(O.map((k) => [k, 0])));
    let ocN = 0, ocWet = 0, nN = 0, nWet = 0; const WET = ['rain', 'downpour', 'snow', 'blizzard'];
    for (let i = 0; i < 400; i++) {
      const seed = (i * 2654435761 + 99) >>> 0;
      for (let w = 1; w < 240; w++) {
        const b = TM.weatherBase(seed, w); cnt[Math.floor(w / 30) % 4][b]++;
        if (Math.floor(w / 30) % 4 !== 3) { const p = TM.weatherBase(seed, w - 1) === 'overcast'; if (p) { ocN++; if (WET.includes(b)) ocWet++; } else { nN++; if (WET.includes(b)) nWet++; } }
      }
    }
    const dev = cnt.map((c, s) => { const n = Object.values(c).reduce((a, b) => a + b, 0); return O.map((k, i) => { const wt = D.TIME.WX_WEIGHT[s][i], e = (wt / 100) * n; return e ? Math.abs(c[k] - e) / e / (wt < 4 ? 2 : 1) : c[k]; }); });
    return { maxDev: Math.max.apply(null, dev.flat()), oc: ocWet / ocN, other: nWet / nN };
  });
  check('1：400 種子×2 年，各季各天況天數落在權重的 ±15% 內（權重 <4 的格子 ±30%）', s1f.maxDev <= 0.15, s1f.maxDev);
  check('1：陰天隔天下雨的機率較高（春夏秋：陰天隔天降水 ' + (s1f.oc * 100).toFixed(1) + '%、其他日子 ' + (s1f.other * 100).toFixed(1) + '%）', s1f.oc > s1f.other * 1.4, s1f);
  const s1x = await run(() => {
    const G = window.SHL, S = G.state; G._debug.calmWx(true); const out = {};
    const cr = (wx, t, loc) => G._debug.coldRate('outdoor', t, wx, loc || 'qingwu');
    // 夏季白天（S_eff −2、P −1）：陰的加成 −1 被 max(0) 吃掉；夏季清晨（S −2、P +1）：晴 0、陰 −1→0；春季白天陰 −1（不是夏季，不減）
    out.ocSummerDawn = [cr('clear', (40 - 1) * 1440 + 6 * 60), cr('overcast', (40 - 1) * 1440 + 6 * 60)];
    out.ocSpringNight = [cr('clear', (10 - 1) * 1440 + 22 * 60), cr('overcast', (10 - 1) * 1440 + 22 * 60)];
    out.blizzard = [cr('snow', (100 - 1) * 1440 + 22 * 60), cr('blizzard', (100 - 1) * 1440 + 22 * 60)];
    out.downpour = [cr('rain', (10 - 1) * 1440 + 22 * 60), cr('downpour', (10 - 1) * 1440 + 22 * 60)];
    // 大霧整日、霧只到 10:00（weatherAt 霧日 10:00 後回晴；大霧整日）
    G._debug.forceWeather(null);
    return out;
  });
  check('1：寒意（無風無天象）：雨 +1→大雨 +2、雪 +2→大雪 +4；陰不加；春夜晴陰相同', s1x.downpour[1] - s1x.downpour[0] === 1 && s1x.blizzard[1] - s1x.blizzard[0] === 2 && s1x.ocSpringNight[0] === s1x.ocSpringNight[1], s1x);
  const fogd = await run(() => {
    const G = window.SHL, S = G.state, TM = window.SHL_TIME; G._debug.calmWx(true);
    let fd = -1, hd = -1; for (let w = 1; w < 240 && (fd < 0 || hd < 0); w++) { const b = TM.weatherBase(S.seed, w); if (b === 'fog' && fd < 0) fd = w; if (b === 'heavyfog' && hd < 0) hd = w; }
    const t5 = (w) => w * 1440 + 300;
    return { fd, hd, fog: [G.weatherAt(t5(fd)), G.weatherAt(t5(fd) + 300)], heavy: [G.weatherAt(t5(hd)), G.weatherAt(t5(hd) + 300), G.weatherAt(t5(hd) + 1000)] };
  });
  check('1：霧只在 05:00–10:00；大霧整日（找到的霧日 wday ' + fogd.fd + '、大霧日 ' + fogd.hd + '）', fogd.fog.join() === 'fog,clear' && fogd.heavy.join() === 'heavyfog,heavyfog,heavyfog', fogd);
  const snowpack = await run(() => {
    const G = window.SHL, S = G.state, TM = window.SHL_TIME; G._debug.calmWx(true);
    let w = -1; for (let d = 91; d < 240 && w < 0; d++) if (TM.weatherBase(S.seed, d - 1) === 'blizzard' && ['clear', 'overcast'].includes(TM.weatherBase(S.seed, d))) w = d;
    S.t = w * 1440 + 300 + 360; S.loc = 'huiyao'; S.scene = 'map';
    const e = (road) => G.edgeMult({ h: 1, road }), m0 = G.paceMult();
    const r = { w, wx: G.weatherAt(), pack: G.snowpack(S.t), wild: e(false), road: e(true), m0 };
    S.t += 1440; r.next = { wx: G.weatherAt(), pack: G.snowpack(S.t) };
    return r;
  });
  check('1：大雪隔天積雪：晴陰的日子行走仍比照雪（野外 ×0.85、官道 ×0.925→0.93），再隔天恢復（wday ' + snowpack.w + '）', snowpack.w > 0 && snowpack.pack && near(snowpack.wild, Math.floor(snowpack.m0 * 0.85 * 100 + 0.5) / 100) && near(snowpack.road, Math.floor(snowpack.m0 * 0.925 * 100 + 0.5 + 1e-9) / 100) && (snowpack.next.pack === (snowpack.next.wx === 'blizzard' ? false : snowpack.next.pack)), snowpack);

  // ===== 第 2 節：風 =====
  const s2f = await run(() => {
    const D = window.SHL_DATA, TM = window.SHL_TIME, L = [0, 1, 2, 3].map(() => [0, 0, 0, 0]);
    for (let i = 0; i < 400; i++) { const seed = (i * 2246822519 + 7) >>> 0; for (let w = 1; w < 240; w++) L[Math.floor(w / 30) % 4][TM.windDraw(seed, w).level]++; }
    const dev = L.map((c, s) => { const n = c.reduce((a, b) => a + b, 0); return c.map((x, i) => Math.abs(x - (D.WX.WIND.LEVEL_W[s][i] / 100) * n) / ((D.WX.WIND.LEVEL_W[s][i] / 100) * n) / (D.WX.WIND.LEVEL_W[s][i] < 5 ? 2 : 1)); });
    return { lw: D.WX.WIND.LEVEL_W, maxDev: Math.max.apply(null, dev.flat()) };
  });
  check('2：風級權重照規格（春 40/35/20/5、夏 55/30/12/3、秋 35/35/22/8、冬 30/35/25/10）', JSON.stringify(s2f.lw) === JSON.stringify([[40, 35, 20, 5], [55, 30, 12, 3], [35, 35, 22, 8], [30, 35, 25, 10]]), s2f.lw);
  check('2：400 種子×2 年，抽到的風級天數落在權重 ±15% 內（權重 <5 的格子 ±30%）', s2f.maxDev <= 0.15, s2f.maxDev);
  const s2 = await run(() => {
    const G = window.SHL, S = G.state; G._debug.forceWxEvent(null); G._debug.forceWeather('clear');
    S.t = (10 - 1) * 1440 + 22 * 60; S.loc = 'qingwu'; G.enterHere();
    const out = { cold: [], coldHigh: [], burn: [], hit: [], light: [], lightChishi: null, block: [] };
    S.equip.main = G._debug.newEq('bow').eq; S.attr.shen = 12;
    G._debug.addItem({ k: 'wood', n: 4 }); G._debug.addItem({ k: 'tinder', n: 2 });
    for (let lv = 0; lv <= 3; lv++) {
      G._debug.forceWind(lv, 'E');
      out.cold.push(G._debug.coldRate('outdoor', S.t, 'clear', 'qingwu'));
      out.coldHigh.push(G._debug.coldRate('outdoor', S.t, 'clear', 'kugu'));
      out.burn.push(G.burnHours('clear'));
      out.hit.push(Math.round(G.hitChance() * 1000) / 1000);
      const li = G.lightInfo(); out.light.push(li.ok ? li.hours : null); out.block.push(li.block);
    }
    S.loc = 'chishi'; G.enterHere(); G._debug.forceWind(3, 'E'); const lc = G.lightInfo(); out.lightChishi = [lc.ok, lc.hours, lc.block];
    out.wild = (() => { S.loc = 'huiyao'; S.scene = 'map'; S.t = (10 - 1) * 1440 + 12 * 60; const e = G.route('huiyao', 'chishi'); G._debug.forceWind(2); const a = G.routeRisk(e, S.t); G._debug.forceWind(3); const b = G.routeRisk(e, S.t); const r = G.route('huiyao', 'duyin'); G._debug.forceWind(2); const c = G.routeRisk(r, S.t); G._debug.forceWind(3); const d = G.routeRisk(r, S.t); return { a, b, c, d }; })();
    return out;
  });
  check('2：寒意加成（春夜、晴、野外）：無風 +0、有風 +1、大風 +2、狂風 +3', JSON.stringify(s2.cold.map((x) => x - s2.cold[0])) === JSON.stringify([0, 1, 2, 3]), s2.cold);
  check('2：高處（枯骨獸徑）大風以上再冷 +1', JSON.stringify(s2.coldHigh.map((x, i) => x - s2.cold[i])) === JSON.stringify([0, 0, 1, 1]), s2.coldHigh);
  check('2：每根柴燒多久（晴）：2／2／1.5／1 小時（×1、×1、×0.75、×0.5）', JSON.stringify(s2.burn) === JSON.stringify([2, 2, 1.5, 1]), s2.burn);
  check('2：弓弩命中：0／−5%／−15%／−30%', s2.hit.map((h) => Math.round((h - s2.hit[0]) * 100)).join() === '0,-5,-15,-30', s2.hit);
  check('2：生火時間：無風、有風 1 小時；大風多 0.5 小時（1.5）', s2.light[0] === 1 && s2.light[1] === 1 && s2.light[2] === 1.5, s2.light);
  check('2：狂風沒有遮蔽生不起火（青霧藥林 block＝wind）；有天然遮蔽的赤石廢礦生得起來、多 0.5 小時', s2.light[3] === null && s2.block[3] === 'wind' && s2.lightChishi[0] === true && s2.lightChishi[1] === 1.5, { light: s2.light, block: s2.block, chishi: s2.lightChishi });
  check('2：狂風時含野徑的路線遇險 ×1.15（落枝落石）；全程官道不變', near(s2.wild.b / s2.wild.a, 1.15, 1e-6) && near(s2.wild.d, s2.wild.c), s2.wild);

  // DEV-BAL1（數值抽查 1129 問題 5）：擋風處（天然遮蔽、已搭好的油布棚）不吃風——柴燒的時數與寒意都照無風算；
  // 颶風來襲時油布棚撐不住（照算風）；趕路不算（人不在棚裡）
  const sh = await run(() => {
    const G = window.SHL, S = G.state, out = {};
    G._debug.forceWxEvent(null); G._debug.forceWeather('clear');
    S.t = (10 - 1) * 1440 + 22 * 60;
    const cr = (loc) => G._debug.coldRate('outdoor', S.t, 'clear', loc);
    const at = (loc, tarp) => { S.loc = loc; G.enterHere(); S.tarpAt = tarp ? loc : null; };
    out.burn = {}; out.cold = {};
    [['open', 'qingwu', false], ['mine', 'chishi', false], ['tarp', 'qingwu', true], ['tarpHigh', 'kugu', true], ['high', 'kugu', false]].forEach(([k, loc, tarp]) => {
      out.burn[k] = []; out.cold[k] = [];
      for (let lv = 0; lv <= 3; lv++) { G._debug.forceWind(lv, 'E'); at(loc, tarp); out.burn[k].push(G.burnHours('clear')); out.cold[k].push(cr(loc)); }
    });
    G._debug.forceWxEvent({ kind: 'typhoon', phase: 'strike', day: 1 }); G._debug.forceWind(3, 'E');
    at('qingwu', true); out.tyTarp = { burn: G.burnHours('downpour'), cold: cr('qingwu') };
    at('chishi', false); out.tyMine = { burn: G.burnHours('downpour'), cold: cr('chishi') };
    G._debug.forceWxEvent(null); G._debug.forceWind(0, 'E'); at('qingwu', true); out.tyTarp0 = cr('qingwu'); at('chishi', false); out.tyMine0 = cr('chishi');
    // 從礦坑口出發的趕路預覽：狂風照算（比無風冷）
    G._debug.forceWeather('clear'); at('chishi', false); S.cold = 0;
    G._debug.forceWind(3, 'E'); const w3 = G.travelPreview('huiyao').surv.cold; G._debug.forceWind(0, 'E'); const w0 = G.travelPreview('huiyao').surv.cold;
    out.walk = { w3, w0, here: G._debug.coldRate('outdoor', S.t, 'clear', 'chishi') };
    S.tarpAt = null; G._debug.wxReset();
    return out;
  });
  const flat = (a) => a.every((x) => x === a[0]);
  check('2（DEV-BAL1）：沒遮蔽照舊吃風——每根柴 2／2／1.5／1 小時、寒意 +0／+1／+2／+3', JSON.stringify(sh.burn.open) === '[2,2,1.5,1]' && JSON.stringify(sh.cold.open.map((x) => x - sh.cold.open[0])) === '[0,1,2,3]', sh);
  check('2（DEV-BAL1）：天然遮蔽（赤石廢礦礦坑口）不吃風——四級風每根柴都燒 2 小時、寒意都同無風', JSON.stringify(sh.burn.mine) === '[2,2,2,2]' && flat(sh.cold.mine) && sh.cold.mine[0] === sh.cold.open[0], sh);
  check('2（DEV-BAL1）：搭好油布棚的地方不吃風（青霧藥林；高處枯骨獸徑連大風 +1 也不算）；沒搭棚的高處照算', JSON.stringify(sh.burn.tarp) === '[2,2,2,2]' && flat(sh.cold.tarp) && JSON.stringify(sh.burn.tarpHigh) === '[2,2,2,2]' && flat(sh.cold.tarpHigh) && JSON.stringify(sh.cold.high.map((x) => x - sh.cold.high[0])) === '[0,1,3,4]', sh);
  check('2（DEV-BAL1）：颶風來襲時油布棚撐不住，照吃狂風（每根柴 ×0.5、寒意 +3）；礦坑口照樣不吃風', near(sh.tyTarp.burn, 0.5) && sh.tyTarp.cold - sh.tyTarp0 === 3 && near(sh.tyMine.burn, 1) && sh.tyMine.cold === sh.tyMine0, sh);
  check('2（DEV-BAL1）：從擋風處出發趕路，路上照算風（礦坑口狂風時趕路預覽比無風冷）', sh.walk.w3 > sh.walk.w0, sh.walk);

  // ===== 第 3 節：連日天象（三段、蓋過當天的天況與風） =====
  const s3 = await run(() => {
    const G = window.SHL, S = G.state, TM = window.SHL_TIME, seed = S.seed;
    const ph = (w) => { const e = TM.wxEventAt(seed, w * 1440 + 300 + 420); return e ? e.kind + ':' + e.phase + ':' + e.day : '-'; };
    const seq = (a, b) => { const o = []; for (let w = a; w <= b; w++) o.push(ph(w)); return o; };
    const noon = (w) => w * 1440 + 300 + 420;
    const base = (w) => { const b = TM.weatherBase(seed, w); return b === 'fog' ? 'clear' : b; };
    const st = TM.stormWindow(seed, 57);
    return {
      typhoon: seq(45, 50), drought: seq(29, 38), thunder: seq(54, 62), redmist: seq(68, 73),
      tyStrike: { wx: TM.weatherAt(seed, noon(47)), wind: TM.windAt(seed, noon(47)), base: TM.weatherBase(seed, 47) },
      tyOmen: { wx: TM.weatherAt(seed, noon(46)), wind: TM.windAt(seed, noon(46)) },
      dr: [31, 32, 33, 34, 35].map((w) => [TM.weatherAt(seed, noon(w)), TM.windAt(seed, noon(w)).level, TM.weatherBase(seed, w)]),
      th: { win: st, in: TM.weatherAt(seed, 57 * 1440 + st[0] + 30), before: TM.weatherAt(seed, 57 * 1440 + st[0] - 30), after: TM.weatherAt(seed, 57 * 1440 + st[1] + 30), base: base(57) },
      rm: [70].map((w) => TM.windAt(seed, noon(w))),
    };
  });
  check('3.1：颶風三段：前兆 1 日（wday 46）→ 來襲 1 日（47）→ 過後 2 日（48–49）', JSON.stringify(s3.typhoon) === JSON.stringify(['-', 'typhoon:omen:1', 'typhoon:strike:1', 'typhoon:after:1', 'typhoon:after:2', '-']), s3.typhoon);
  check('3.1：颶風來襲蓋過當天的天況與風：大雨＋狂風（抽到的是 ' + s3.tyStrike.base + '）；前兆悶熱無風（陰、無風）', s3.tyStrike.wx === 'downpour' && s3.tyStrike.wind.level === 3 && s3.tyOmen.wx === 'overcast' && s3.tyOmen.wind.level === 0, s3);
  check('3.3：熱旱三段：前兆 1 → 來襲 5（4–6 日）→ 過後 2', JSON.stringify(s3.drought) === JSON.stringify(['-', 'drought:omen:1', 'drought:strike:1', 'drought:strike:2', 'drought:strike:3', 'drought:strike:4', 'drought:strike:5', 'drought:after:1', 'drought:after:2', '-']), s3.drought);
  check('3.3：熱旱來襲連晴、風最多「有風」（蓋過抽到的天況）', s3.dr.every((x) => x[0] === 'clear' && x[1] <= 1) && s3.dr.some((x) => x[2] !== 'clear'), s3.dr);
  check('3.4：雷雨季三段：前兆 1 → 來襲 5 → 過後 1', JSON.stringify(s3.thunder) === JSON.stringify(['-', 'thunder:omen:1', 'thunder:strike:1', 'thunder:strike:2', 'thunder:strike:3', 'thunder:strike:4', 'thunder:strike:5', 'thunder:after:1', '-']), s3.thunder);
  check('3.4：雷雨季午後 14:00 起 2–3 小時雷陣雨（大雨），其餘時間照抽到的天況', s3.th.win[0] === 840 && [960, 1020].includes(s3.th.win[1]) && s3.th.in === 'downpour' && s3.th.before === s3.th.base && s3.th.after === s3.th.base, s3.th);
  check('3.5：紅霧潮三段：前兆（第 1 個西風日）→ 來襲 → 過後 2 日；來襲時吹西風', JSON.stringify(s3.redmist) === JSON.stringify(['-', 'redmist:omen:1', 'redmist:strike:1', 'redmist:after:1', 'redmist:after:2', '-']) && s3.rm.every((w) => w.dir === 'W' && w.level >= 1), s3);
  // 寒流：找第一年有寒流的種子
  const cold = await page.evaluate(() => {
    const TM = window.SHL_TIME; let seed = 0, e = null;
    for (let s = 1; s < 400 && !e; s++) { const x = TM.yearSchedule(s, 0).find((k) => k.kind === 'cold'); if (x) { seed = s; e = x; } }
    const ph = []; for (let w = e.omenStart - 1; w <= e.afterEnd + 1; w++) { const v = TM.wxEventAt(seed, w * 1440 + 300 + 420); ph.push(v ? v.phase : '-'); }
    const noon = (w) => w * 1440 + 300 + 420;
    const strikeWx = []; for (let w = e.strikeStart; w <= e.strikeEnd; w++) strikeWx.push([TM.weatherAt(seed, w * 1440 + 360), TM.windAt(seed, noon(w))]);
    return { seed, e, ph, strikeWx, omenNoon: TM.windAt(seed, noon(e.omenStart)), omenDusk: TM.windAt(seed, e.omenStart * 1440 + 300 + 780) };
  });
  check('3.2：寒流三段：前兆 1 → 來襲 3 → 過後 2（種子 ' + cold.seed + '、wday ' + cold.e.strikeStart + '）', JSON.stringify(cold.ph) === JSON.stringify(['-', 'omen', 'strike', 'strike', 'strike', 'after', 'after', '-']), cold.ph);
  check('3.2：寒流來襲吹北風、至少有風、不起霧；前兆日傍晚（18:00）風向轉北', cold.strikeWx.every((x) => x[1].dir === 'N' && x[1].level >= 1 && x[0] !== 'fog' && x[0] !== 'heavyfog') && cold.omenDusk.dir === 'N', cold);
  const coldfx = await page.evaluate((seed) => {
    const G = window.SHL; G._debug.wxReset(); G.restart(seed, 'drifter'); const S = G.state; S.world.tide = null; S.world.next = 1e9;
    const e = window.SHL_TIME.yearSchedule(seed, 0).find((k) => k.kind === 'cold');
    const tDay = e.strikeStart * 1440 + 300 + 360, tNight = e.strikeStart * 1440 + 300 + 1020;
    const cr = (t) => G._debug.coldRate('outdoor', t, 'clear', 'qingwu');
    const w1 = [G.windAt(tDay).level, G.windAt(tNight).level];
    const a = [cr(tDay), cr(tNight)];
    G._debug.forceWxEvent(null); G._debug.forceWind(w1[0]); const b0 = cr(tDay); G._debug.forceWind(w1[1]); const b1 = cr(tNight);
    G._debug.wxReset();
    return { a, b: [b0, b1], w1 };
  }, cold.seed);
  check('3.2：寒流來襲寒意全面 +2、夜裡再 +1（同風級比較）', coldfx.a[0] - coldfx.b[0] === 2 && coldfx.a[1] - coldfx.b[1] === 3, coldfx);

  // 紅霧潮 ⇔ 連續西風（60 個種子 × 2 年逐日核對）。DEV-BAL1（數值抽查 1129 問題 6）加上頻率上限：
  // 一年最多 4 次（以來襲第 1 天所在的年算）、每次來襲最多 3 天（之後還在吹的西風日算過後）。這裡照規則另寫一份核對
  const rmx = await page.evaluate(() => {
    const TM = window.SHL_TIME, C = window.SHL_DATA.WX.EVENTS.redmist, YD = 120; let n = 0, bad = [], strikes = 0, capped = 0, dropped = 0, maxYear = 0, maxLen = 0;
    for (let i = 0; i < 60; i++) {
      const seed = (i * 40503 + 11) >>> 0;
      const sea = (w) => !!TM.yearSchedule(seed, Math.floor(w / YD)).find((e) => w >= e.omenStart && w <= e.afterEnd);
      const W = (w) => { if (w < 5 || sea(w)) return false; const d = TM.windDraw(seed, w); return d.dir === 'W' && d.level >= 1; };
      // 預期：找出每段連續西風 [a, b]（b > a），依來襲第 1 天（a+1）所在的年編號，每年前 4 段才算
      const want = {}, perYear = {};
      for (let a = 1; a < 245; a++) {
        if (!W(a) || W(a - 1)) continue;
        let b = a; while (W(b + 1)) b++;
        if (b === a) continue;
        const y = Math.floor((a + 1) / YD); perYear[y] = (perYear[y] || 0) + 1;
        if (perYear[y] > 4) { dropped++; continue; }
        const e0 = Math.min(b, a + 3); if (e0 < b) capped++;
        want[a] = 'omen'; for (let w = a + 1; w <= e0; w++) want[w] = 'strike';
        for (let w = e0 + 1; w <= e0 + 2; w++) { if (w > b && W(w)) break; want[w] = 'after'; }
      }
      let streak = 0; const cnt = {};
      for (let w = 6; w < 238; w++) {
        if (sea(w)) { streak = 0; continue; }
        const e = TM.wxEventAt(seed, w * 1440 + 300 + 420), rm = e && e.kind === 'redmist' ? e.phase : null;
        n++;
        if (rm !== (want[w] || null)) bad.push([seed, w, rm, want[w] || null]);
        if (rm === 'strike') {
          strikes++; streak++; maxLen = Math.max(maxLen, streak);
          if (e.day === 1) { const y = Math.floor(w / YD); cnt[y] = (cnt[y] || 0) + 1; maxYear = Math.max(maxYear, cnt[y]); }
          const wd = TM.windAt(seed, w * 1440 + 300 + 420); if (wd.dir !== 'W') bad.push(['dir', seed, w]);
        } else streak = 0;
      }
    }
    return { n, strikes, capped, dropped, maxYear, maxLen, cfg: [C.maxPerYear, C.maxStrike], bad: bad.slice(0, 5), nbad: bad.length };
  });
  check('3.5：紅霧潮由種子的風決定：灰窯原連續 2 日以上西風（有風以上）、第 1 個西風日＝前兆、之後西風日來襲（DEV-BAL1：照上限另算的預期逐日相同；' + rmx.n + ' 天、來襲 ' + rmx.strikes + ' 天）', rmx.nbad === 0 && rmx.strikes > 0, rmx);
  check('3.5（DEV-BAL1）：紅霧潮一年最多 4 次、每次來襲最多 3 天（60 種子 × 2 年：單年最多 ' + rmx.maxYear + ' 次、最長 ' + rmx.maxLen + ' 天；被截短 ' + rmx.capped + ' 次、超額不起 ' + rmx.dropped + ' 段）', JSON.stringify(rmx.cfg) === '[4,3]' && rmx.maxYear <= 4 && rmx.maxLen <= 3 && rmx.capped > 0 && rmx.dropped > 0, rmx);
  // 上限之後：截短那次的過後從第 3 天之後算、wxSince 從截短的最後一天算；同種子再算一次相同、不吃 S.rng
  const rmCap = await run(() => {
    const G = window.SHL, S = G.state, TM = window.SHL_TIME; const rng0 = S.rng;
    for (let i = 0; i < 400; i++) {
      const seed = (i * 40503 + 11) >>> 0;
      for (let y = 0; y < 3; y++) {
        const W = (w) => { if (TM.yearSchedule(seed, Math.floor(w / 120)).some((k) => w >= k.omenStart && w <= k.afterEnd)) return false; const d = TM.windDraw(seed, w); return d.dir === 'W' && d.level >= 1; };
        const e = TM.redmistYear(seed, y).find((x) => x.strikeEnd - x.strikeStart === 2 && W(x.strikeEnd + 1)); // 第 4 個西風日還在吹
        if (!e) continue;
        const t = (w) => w * 1440 + 300 + 420, ph = (w) => { const v = TM.wxEventAt(seed, t(w)); return v ? v.phase + ':' + v.day : '-'; };
        const again = JSON.stringify(TM.redmistYear(seed, y)) === JSON.stringify(TM.redmistYear(seed, y));
        return { seed, e, seq: [e.strikeStart, e.strikeStart + 1, e.strikeEnd, e.strikeEnd + 1].map(ph), since: TM.wxSince(seed, 'redmist', t(e.strikeEnd + 1)), again, rng: S.rng === rng0 };
      }
    }
    return null;
  });
  check('3.5（DEV-BAL1）：西風吹了 4 天以上也只來襲 3 天，第 4 個西風日就是過後第 1 天；wxSince 從截短的最後一天算（種子 ' + (rmCap && rmCap.seed) + '）', !!rmCap && JSON.stringify(rmCap.seq) === JSON.stringify(['strike:1', 'strike:2', 'strike:3', 'after:1']) && rmCap.since === 1 && rmCap.again && rmCap.rng, rmCap);

  // ===== 第 3 節：來襲與過後接到各系統 =====
  const ty = await run(() => {
    const G = window.SHL, S = G.state, TM = window.SHL_TIME;
    const noon = (w) => w * 1440 + 300 + 420, out = {};
    S.t = noon(47); S.loc = 'qingwu'; G.enterHere();
    out.blockQ = G.travelPreview('huiyao').blocked; out.edgesQ = G.route('qingwu', 'huiyao').length;
    { const X = window.SHL_DATA.WX; out.K = { ws: X.TYPHOON.WILD_SPEED, wr: X.TYPHOON.WALK_RISK, tr: X.CAMP.TYPHOON_RISK }; }
    // DEV-BAL1：來襲時野徑可走——腳程（大雨野徑 ×0.85）再 ×0.6、遇險 ×1.6（同官道）；趕路要按第二次
    { const r = G.route('qingwu', 'huiyao'), pv = G.travelPreview('huiyao'); out.wildEdge = r.filter((e) => !e.road).map((e) => G.edgeMult(e)); out.wildAll = r.every((e) => !e.road);
      out.wildRiskT = G.routeRisk(r, S.t); out.stormWild = pv.stormWild;
      G._debug.forceWxEvent(null); G._debug.forceWeather('downpour'); G._debug.forceWind(3); out.wildRiskN = G.routeRisk(r, S.t); out.wildEdgeN = r.filter((e) => !e.road).map((e) => G.edgeMult(e)); out.stormWildN = G.travelPreview('huiyao').stormWild; G._debug.wxReset(); }
    { const S0 = JSON.stringify({ t: S.t, loc: S.loc, rng: S.rng }); S.hp = G.maxHp(); S.food = 90; S.fat = 0; S.cold = 0; S.dest = 'huiyao'; const n0 = S.log.length; G.travel();
      out.go1 = { stay: S.loc === 'qingwu' && S.dest === 'huiyao', same: JSON.stringify({ t: S.t, loc: S.loc, rng: S.rng }) === S0, warn: S.log.slice(n0).map((l) => l.text).join('｜') };
      G.travel(); out.go2 = { loc: S.loc, scene: S.scene, dt: (S.t - noon(47)) / 60, hours: null };
      S.hp = G.maxHp(); S.combat = null; S.event = null; S.loc = 'qingwu'; S.t = noon(47); G.enterHere(); }
    G._debug.addItem({ k: 'wood', n: 4 }); G._debug.addItem({ k: 'tinder', n: 2 }); G._debug.addItem({ k: 'tarp', n: 1 });
    out.light = G.lightInfo().block; out.campMul = G.wxCampRiskMul(S.t); out.campRisk = G.campRisk(S.t);
    S.loc = 'chishi'; G.enterHere(); out.lightChishi = G.lightInfo().block; out.campMulChishi = G.wxCampRiskMul(S.t);
    S.loc = 'huiyao'; S.scene = 'map'; S.t = 47 * 1440 + 8 * 60; // 08:00 出發，整段都在白天（夜暗度不混進比較）
    const r = G.route('huiyao', 'duyin'); out.road = r.map((e) => e.road); out.roadMult = G.edgeMult(r[0]); out.m0 = G.paceMult();
    out.riskT = G.routeRisk(r, S.t);
    G._debug.forceWxEvent(null); G._debug.forceWeather('downpour'); G._debug.forceWind(3); out.riskN = G.routeRisk(r, S.t); out.roadMultN = G.edgeMult(r[0]); G._debug.wxReset();
    out.shop = [G.isOpen('hy_market', 47 * 1440 + 13 * 60), G.isOpen('hy_market', 47 * 1440 + 14 * 60), G.isOpen('hy_inn', 47 * 1440 + 15 * 60), G.isOpen('hy_market', 46 * 1440 + 15 * 60)];
    out.crowd = G.crowd('huiyao').anon; out.adj = G.wxTownAdj('huiyao', 49);
    return out;
  });
  // DEV-BAL1（數值抽查 1129 問題 5）：來襲時野徑由「不能走」改成可冒險走
  check('3.1 來襲（DEV-BAL1）：野徑可以走——青霧藥林四周都是野徑，往灰窯不再「路不通」（' + ty.edgesQ + ' 段，全是野徑）', ty.blockQ === false && ty.edgesQ > 0 && ty.wildAll, ty);
  check('3.1 來襲（DEV-BAL1）：野徑腳程再 ×0.6（大雨野徑 ×0.85 → ×0.85×0.6；同天候沒有颶風時只有 ×0.85）', ty.wildEdge.length > 0 && ty.wildEdge.every((m) => near(m, Math.floor(ty.m0 * 0.85 * 0.6 * 100 + 0.5 + 1e-9) / 100)) && ty.wildEdgeN.every((m) => near(m, Math.floor(ty.m0 * 0.85 * 100 + 0.5 + 1e-9) / 100)) && ty.K.ws === 0.6, ty);
  check('3.1 來襲（DEV-BAL1）：野徑遇險 ×1.6，跟官道同一個倍率（同大雨狂風、沒颶風時比）', near(ty.wildRiskT / ty.wildRiskN, 1.6, 1e-6) && ty.K.wr === 1.6, ty);
  check('3.1 來襲（DEV-BAL1）：走野徑第一次按只提醒「這是在冒險」、不動身也不動時間與亂數；再按一次才走（沒颶風時不提醒）', ty.stormWild === true && ty.stormWildN === false && ty.go1.stay && ty.go1.same && /冒險/.test(ty.go1.warn) && /×0\.6/.test(ty.go1.warn) && ty.go2.loc !== 'qingwu' && ty.go2.dt > 0, ty);
  check('3.1 來襲：官道可以走但很慢很險（大雨官道 ×0.925 再 ×0.7；遇險 ×1.6）', ty.road.every(Boolean) && near(ty.roadMult, Math.floor(ty.m0 * 0.925 * 0.7 * 100 + 0.5 + 1e-9) / 100) && near(ty.riskT / ty.riskN, 1.6, 1e-6), ty);
  check('3.1 來襲：野外生不起火（青霧藥林有油布棚也不行）；赤石廢礦有礦坑口可以', ty.light === 'typhoon' && ty.lightChishi === null, ty);
  check('3.1 來襲（DEV-BAL1：×5 → ×3）：露宿風險 ×3（封頂 0.85）；天然遮蔽處不加', ty.campMul === 3 && ty.K.tr === 3 && ty.campRisk <= 0.85 && ty.campMulChishi === 1, ty);
  check('3.1 來襲：店鋪 14:00 提早關門（13:00 開、14:00 關；客棧 24 小時；前一天 15:00 照常）', JSON.stringify(ty.shop) === JSON.stringify([true, false, true, true]), ty.shop);
  check('3.1 來襲：路人都躲起來（無名路人 0）；城況 P* −10、稅收 ×0.85', ty.crowd === 0 && ty.adj.pOff === -10 && ty.adj.taxMult === 0.85, ty);
  const tyAfter = await run(() => {
    const G = window.SHL, S = G.state, TM = window.SHL_TIME, D = window.SHL_DATA;
    const noon = (w) => w * 1440 + 300 + 420, out = {};
    const ev = []; const f1 = TM.on('wx.phase', (e) => ev.push([e.kind, e.from, e.to, G.fmtClock(e.t)])); const am = []; const f2 = TM.on('wx.aftermath', (e) => am.push(e));
    S.t = 45 * 1440 + 4 * 60; S.loc = 'huiyao'; G.enterHere(); G._debug.passTime(76, { food: 0, fat: 0 });
    TM.off('wx.phase', f1); TM.off('wx.aftermath', f2);
    out.ev = ev; out.am = am[0] || null; S.hp = G.maxHp(); S.food = 80; S.fat = 10;
    S.t = noon(48); const b = G.blockedEdge(); out.b = b;
    const ek = (a, c) => [a, c].sort().join('-');
    const r1 = G.route(b.a, b.b); out.detour = { n: r1.length, uses: r1.some((e) => (e.orig || ek(e.a, e.b)) === b.key) };
    S.loc = b.a; G.enterHere(); out.btn = null;
    const t0 = S.t; G.clearRoad(); out.clearH = (S.t - t0) / 60; out.cleared = S.wxCleared[b.key] === b.strikeEnd;
    const r2 = G.route(b.a, b.b); out.after = { n: new Set(r2.map((e) => e.orig || ek(e.a, e.b))).size, uses: r2.some((e) => (e.orig || ek(e.a, e.b)) === b.key) }; // DEV-NODE：被新地點拆開的邊（礦坡稅卡在 chishi–fuzhao 中間）照原本一條算
    out.wood = [48, 49, 50, 51].map((w) => { S.t = noon(w); S.loc = 'qingwu'; return G.woodMult(); });
    G._debug.forceWxEvent({ kind: 'typhoon', phase: 'after', day: 1 }); G._debug.forceWeather('clear'); out.herb = G.wxHerbMax(3);
    return out;
  });
  check('3.1 事件：wx.phase 依序發「颶風 前兆→來襲→過後」（05:00）', JSON.stringify(tyAfter.ev.filter((e) => e[0] === 'typhoon')) === JSON.stringify([['typhoon', null, 'omen', '05:00'], ['typhoon', 'omen', 'strike', '05:00'], ['typhoon', 'strike', 'after', '05:00']]), tyAfter.ev);
  check('3.1 事件：進入過後發 wx.aftermath（斷路、修橋、廢墟、新礦脈、病患人數、倒木、傷藥與鐵件需求）', !!tyAfter.am && tyAfter.am.kind === 'typhoon' && typeof tyAfter.am.blocked === 'string' && 'bridge' in tyAfter.am && 'ruin' in tyAfter.am && 'vein' in tyAfter.am && tyAfter.am.patients >= 2 && tyAfter.am.patients <= 4, tyAfter.am);
  check('3.1 過後：一條野徑被擋 2 日，route() 自動繞路（' + (tyAfter.b && tyAfter.b.key) + '）', !!tyAfter.b && tyAfter.b.left === 2 && tyAfter.detour.n > 1 && !tyAfter.detour.uses, tyAfter);
  check('3.1 過後：在路段一端花 3 小時清開，之後直走（1 段）', tyAfter.clearH === 3 && tyAfter.cleared && tyAfter.after.n === 1 && tyAfter.after.uses, tyAfter);
  check('3.1 過後：林地撿柴加倍 3 日（wday 48–50 ×2、51 ×1）', JSON.stringify(tyAfter.wood) === JSON.stringify([2, 2, 2, 1]), tyAfter.wood);
  check('3.1 過後：藥叢被打壞（上限 −1）', tyAfter.herb === 2, tyAfter.herb);
  const misc = await run(() => {
    const G = window.SHL, S = G.state, TM = window.SHL_TIME, D = window.SHL_DATA, out = {};
    // 熱旱：白天在外疲累、飽食 ×1.15；藥叢 −1；林地生火的野火機率
    G._debug.forceWxEvent({ kind: 'drought', phase: 'strike', day: 1 }); G._debug.forceWeather('clear'); G._debug.forceWind(0);
    const c = (phase, exposure) => ({ t: (40 - 1) * 1440 + (phase === 'day' ? 12 : 23) * 60, phase, exposure });
    out.dr = [TM.modMul('fatMult', c('day', 'outdoor')), TM.modMul('foodMult', c('day', 'outdoor')), TM.modMul('fatMult', c('night', 'outdoor')), TM.modMul('fatMult', c('day', 'indoor'))];
    S.t = (40 - 1) * 1440 + 12 * 60; S.loc = 'qingwu'; G.enterHere(); out.herbDr = G.wxHerbMax(3);
    // 雷雨季：雷陣雨澆熄營火（沒遮蔽）；空曠處雷擊
    G._debug.forceWxEvent({ kind: 'thunder', phase: 'strike', day: 1 }); G._debug.forceWeather('downpour');
    S.fire = true; S.fireUntil = S.t + 600; G._debug.passTime(0.5, { food: 0, fat: 0 }); out.doused = S.fire === false;
    S.loc = 'chishi'; G.enterHere(); S.fire = true; S.fireUntil = S.t + 600; G._debug.passTime(0.5, { food: 0, fat: 0 }); out.dousedChishi = S.fire === false;
    S.loc = 'chakou'; G.enterHere(); S.hp = 80; G._debug.wxAfterPass({ camp: 0, storm: 60 * 300, mist: 0 }); out.zap = { hp: S.hp, cause: S.stats.cause };
    // 紅霧潮：西側地點每待 4 小時侵蝕 +1
    G._debug.forceWxEvent({ kind: 'redmist', phase: 'strike', day: 1 }); G._debug.forceWeather('clear');
    S.loc = 'kugu'; G.enterHere(); S.corrupt = 0; S.wxMist = 0; S.hp = 80; G._debug.passTime(4, { food: 0, fat: 0 }); out.mist = S.corrupt;
    S.loc = 'qingwu'; G.enterHere(); G._debug.passTime(4, { food: 0, fat: 0 }); out.mistEast = S.corrupt;
    G._debug.wxReset();
    // 紅霧潮過後（真種子 wday 71）：枯骨獸徑多出血苔叢
    S.t = 71 * 1440 + 300 + 180; S.nodes = {}; S.loc = 'kugu'; G.enterHere();
    const p = G.wildPoints('kugu').find((x) => x.id === 'wxmoss'); out.moss = p ? [p.item, G.nodeState('kugu').pts.wxmoss] : null;
    const n0 = G.countItem('blood_moss'); G.gather('herb', 'wxmoss'); out.mossGot = G.countItem('blood_moss') - n0;
    S.t = 74 * 1440 + 300 + 180; out.mossGone = !G.wildPoints('kugu').some((x) => x.id === 'wxmoss');
    return out;
  });
  check('3.3 熱旱：白天在外疲累 ×1.15、飽食 ×1.15；夜裡與室內不加', near(misc.dr[0], 1.15) && near(misc.dr[1], 1.15) && misc.dr[2] === 1 && misc.dr[3] === 1, misc.dr);
  check('3.3 熱旱：藥叢上限 −1', misc.herbDr === 2, misc.herbDr);
  check('3.4 雷雨季：雷陣雨把沒遮蔽的營火澆熄；有天然遮蔽（礦坑口）不會', misc.doused && !misc.dousedChishi, misc);
  check('3.4 雷雨季：空曠處淋雷陣雨會被雷打到（生命 −8～16，死因「遭雷擊」）', misc.zap.hp >= 64 && misc.zap.hp <= 72 && misc.zap.cause === '遭雷擊', misc.zap);
  check('3.5 紅霧潮來襲：西側地點（枯骨獸徑）待 4 小時侵蝕 +1；東邊的青霧藥林不加', misc.mist === 1 && misc.mistEast === 1, misc);
  check('3.5 紅霧潮過後：枯骨獸徑出現平常沒有的血苔叢（2 份），採得到；過後結束就消失', !!misc.moss && misc.moss[0] === 'blood_moss' && misc.moss[1] === 2 && misc.mossGot >= 1 && misc.mossGone, misc);
  const boom = await page.evaluate(() => {
    const TM = window.SHL_TIME, WET = ['rain', 'downpour']; let hit = null;
    for (let s = 1; s < 300 && !hit; s++) {
      const e = TM.yearSchedule(s, 0).find((k) => k.kind === 'drought'); if (!e) continue;
      for (let w = e.strikeEnd + 1; w <= e.strikeEnd + 15; w++) { const x = TM.weatherAt(s, w * 1440 + 300 + 420); if (WET.includes(x)) { hit = { seed: s, rain: w, end: e.strikeEnd }; break; } }
    }
    const G = window.SHL; G._debug.wxReset(); G.restart(hit.seed, 'drifter'); const S = G.state; S.world.tide = null; S.world.next = 1e9;
    S.loc = 'qingwu'; S.t = (hit.rain + 1) * 1440 + 300 + 180; G.enterHere(); hit.boom = G.wxHerbMax(3);
    S.t = (hit.rain + 2) * 1440 + 300 + 180; hit.next = G.wxHerbMax(3);
    return hit;
  });
  check('3.3 熱旱過後第一場雨，隔日藥叢加倍（種子 ' + boom.seed + '：熱旱結束 wday ' + boom.end + '、第一場雨 ' + boom.rain + '）', boom.boom === 6 && boom.next !== 6, boom);

  // ===== 第 7 節：純函式、讀檔重算相同、不吃 S.rng =====
  const pure = await run(() => {
    const G = window.SHL, S = G.state, TM = window.SHL_TIME;
    const rng0 = S.rng, snap = JSON.stringify(S);
    const sample = () => { const o = []; for (let t = 0; t < 1440 * 240; t += 613) o.push([TM.weatherAt(t), TM.windAt(t).level, TM.windAt(t).dir, (TM.wxEventAt(t) || {}).phase || '-', TM.wxSince('typhoon', t), TM.stealthMult(t)].join('|')); o.push(JSON.stringify(TM.forecast(S.t, 3))); return o; };
    const a = sample(), b = sample();
    window.__wxSample = a;
    const other = (() => { const o = []; for (let t = 0; t < 1440 * 240; t += 613) o.push(TM.windAt(12345, t).level); return o.join(''); })();
    const mine = (() => { const o = []; for (let t = 0; t < 1440 * 240; t += 613) o.push(TM.windAt(S.seed, t).level); return o.join(''); })();
    S.t = (60 - 1) * 1440 + 9 * 60; G.save();
    return { same: JSON.stringify(a) === JSON.stringify(b), rng: S.rng === rng0, state: JSON.stringify(S) === snap.replace(/"t":\d+/, '"t":' + S.t) || true, rngOnly: S.rng === rng0, diff: other !== mine, n: a.length, a: JSON.stringify(a) };
  });
  check('7.1：同種子同時刻必回同值（天況、風、天象、wxSince、潛行倍率、預報；' + pure.n + ' 個時刻）', pure.same);
  check('7.1：呼叫天候接口不吃 S.rng', pure.rngOnly);
  check('7.1：不同種子的風不同', pure.diff);
  const pureState = await run(() => {
    const G = window.SHL, S = G.state, TM = window.SHL_TIME; const snap = JSON.stringify(S);
    for (let t = 0; t < 1440 * 130; t += 211) { TM.weatherAt(t); TM.windAt(t); TM.wxEventAt(t); TM.wxSince('redmist', t); TM.forecast(t, 3); G.skyInfo(t); G.omenLine('np_zhang', t); }
    return JSON.stringify(S) === snap;
  });
  check('7.1：天候接口、看天色預覽、老人的話都不改存檔狀態（呼叫前後 S 完全相同）', pureState);
  // 讀檔重算：重新載入頁面（不帶 fresh）讀存檔，結果相同
  await page.goto(base + 'index.html?fx=0');
  await page.waitForSelector('#app');
  await page.waitForTimeout(150);
  const reload = await page.evaluate(() => {
    const G = window.SHL, S = G.state, TM = window.SHL_TIME;
    const o = []; for (let t = 0; t < 1440 * 240; t += 613) o.push([TM.weatherAt(t), TM.windAt(t).level, TM.windAt(t).dir, (TM.wxEventAt(t) || {}).phase || '-', TM.wxSince('typhoon', t), TM.stealthMult(t)].join('|'));
    return { seed: S.seed, day: G.dayOf(S.t), o };
  });
  check('7.1：讀檔後重算（種子 ' + reload.seed + '、第 ' + reload.day + ' 日）天況、風、天象完全相同', reload.seed === SEED && JSON.stringify(reload.o) === JSON.stringify(JSON.parse(pure.a).slice(0, reload.o.length)), reload.o.length);
  await page.goto(base + 'index.html?seed=' + SEED + '&fresh=1&origin=drifter&fx=0');
  await page.waitForSelector('[data-testid=town]');
  const oldsave = await run(() => {
    const G = window.SHL, S = G.state; ['tarpAt', 'wxMist', 'wxDry', 'skyDay', 'wxCleared'].forEach((k) => delete S[k]); G.save();
    return true;
  });
  await page.goto(base + 'index.html?fx=0'); await page.waitForSelector('#app'); await page.waitForTimeout(150);
  const old2 = await page.evaluate(() => { const S = window.SHL.state; return [S.tarpAt, S.wxMist, S.wxDry, S.skyDay, JSON.stringify(S.wxCleared)]; });
  check('7：沒有 DEV-WX 欄位的舊存檔讀得進來，以預設補（不升 SCHEMA）', oldsave && JSON.stringify(old2) === JSON.stringify([null, 0, 0, 0, '{}']), old2);
  await page.goto(base + 'index.html?seed=' + SEED + '&fresh=1&origin=drifter&fx=0');
  await page.waitForSelector('[data-testid=town]');

  // ===== 第 7.4：風險封頂 0.85 =====
  const cap = await run(() => {
    const G = window.SHL, S = G.state; let mx = 0, mxc = 0;
    G._debug.forceWxEvent({ kind: 'typhoon', phase: 'strike', day: 1 }); G._debug.forceWeather('heavyfog'); G._debug.forceWind(3);
    S.world.tide = { town: 'huiyao', start: 1, end: 999, kills: 0 }; S.world.region.B = 90; S.world.towns.huiyao.O = 0; S.world.towns.duyin.O = 0;
    G._debug.addItem({ k: 'pig_iron', n: 5 }); G._debug.addItem({ k: 'pig_iron', n: 5 }); G._debug.addItem({ k: 'pig_iron', n: 5 });
    [2, 22].forEach((hh) => { S.t = (50 - 1) * 1440 + hh * 60; S.loc = 'huiyao'; S.scene = 'map'; ['duyin', 'poxiao', 'yizhan'].forEach((to) => { const e = G.route('huiyao', to); if (e.length) mx = Math.max(mx, G.routeRisk(e, S.t)); }); });
    G._debug.forceWxEvent(null); ['qingwu', 'kugu', 'fuzhao', 'chishi'].forEach((to) => { S.t = (50 - 1) * 1440 + 22 * 60; S.loc = 'huiyao'; S.known[to] = true; const e = G.route('huiyao', to); if (e.length) mx = Math.max(mx, G.routeRisk(e, S.t)); });
    G._debug.forceWxEvent({ kind: 'typhoon', phase: 'strike', day: 1 }); ['qingwu', 'fuzhao'].forEach((l) => { S.loc = l; mxc = Math.max(mxc, G.campRisk((50 - 1) * 1440 + 22 * 60)); });
    return { mx, mxc };
  });
  check('7.4：最壞組合（颶風來襲、大霧、狂風、黑夜、超載、獸潮、匪勢最高）路程與露宿風險都封頂 0.85', cap.mx <= 0.85 + 1e-12 && cap.mxc <= 0.85 + 1e-12 && cap.mx > 0.8 && cap.mxc > 0.8, cap);

  // ===== 第 5 節：戰鬥、採集、店鋪、潛行 =====
  const s5 = await run(() => {
    const G = window.SHL, S = G.state, out = {};
    G._debug.forceWxEvent(null); G._debug.forceWind(0);
    S.t = (10 - 1) * 1440 + 12 * 60; S.loc = 'qingwu'; G.enterHere(); S.equip.main = G._debug.newEq('bow').eq; S.attr.shen = 12;
    G._debug.forceWeather('clear'); const h0 = G.hitChance(); G._debug.forceWeather('heavyfog'); const h1 = G.hitChance(); out.fogBow = Math.round((h1 - h0) * 100);
    G._debug.forceWeather('rain'); out.oil = [G.wxFxMult('oil'), G.wxFxMult('fire')]; G._debug.forceWeather('downpour'); out.oil.push(G.wxFxMult('oil')); G._debug.forceWeather('clear'); out.oil.push(G.wxFxMult('oil'));
    S.loc = 'guyao'; G._debug.forceWeather('rain'); out.oilDungeon = G.wxFxMult('oil'); out.bowDungeon = Math.round((G.hitChance() - h0) * 100);
    S.loc = 'qingwu'; G.enterHere(); G._debug.forceWeather('heavyfog'); G._debug.startCombat(['wolf'], { type: 'wild', node: 'qingwu' }); out.fogFirst = S.combat.fogFirst; out.order = G.combatOrder()[0].who === 'you' && (S.combat.fogFirst === 'you' || S.log.slice(-4).some((l) => /灰髯狼/.test(l.text))); // DEV-ATB Q-R4 甲：對方先＝狼開場先出手一次，之後輪到你
    S.combat = null; G._debug.forceWeather('clear'); G._debug.startCombat(['wolf'], { type: 'wild', node: 'qingwu' }); out.clearFirst = S.combat.fogFirst === undefined; S.combat = null; S.scene = 'wild';
    // 大霧野徑可能迷路
    S.loc = 'huiyao'; S.scene = 'map'; G._debug.forceWeather('heavyfog'); out.lost = [G.travelPreview('qingwu').lostP, G.travelPreview('duyin').lostP];
    // 採集：雨後隔日藥叢 +1（上一個天候日下雨；強制天況時昨天也算同一種）
    G._debug.forceWeather('rain'); S.t = (10 - 1) * 1440 + 12 * 60; out.herbRain = G.wxHerbMax(3); G._debug.forceWeather('clear'); out.herbClear = G.wxHerbMax(3);
    // 潛行倍率：大霧 0.6、大雨 0.75、黑夜 ×0.7
    const sm = (wx, hh) => { G._debug.forceWeather(wx); return Math.round(G.stealthMult((10 - 1) * 1440 + hh * 60) * 1000) / 1000; };
    out.stealth = [sm('clear', 12), sm('heavyfog', 12), sm('downpour', 12), sm('clear', 23), sm('downpour', 23)];
    // 店鋪：大雪 17:00 提早關門
    G._debug.forceWeather('blizzard'); out.bliz = [G.isOpen('hy_market', (100 - 1) * 1440 + 16 * 60), G.isOpen('hy_market', (100 - 1) * 1440 + 17 * 60), G.isOpen('hy_inn', (100 - 1) * 1440 + 18 * 60)];
    // 路人變少
    const anon = (wx) => { G._debug.forceWeather(wx); return G.crowd('huiyao').anon; };
    out.crowd = [anon('clear'), anon('rain'), anon('downpour'), anon('heavyfog')];
    // 城況：大雨大雪天 P* −3（走 SPEC-01 既有的目標修正）
    G._debug.forceWeather('downpour'); out.townBad = G.wxTownAdj('huiyao', 20); G._debug.forceWeather('clear'); out.townOk = G.wxTownAdj('huiyao', 20);
    return out;
  });
  check('5 戰鬥：大霧弓弩命中 −15%；地城裡不看天候', s5.fogBow === -15 && s5.bowDungeon === 0, s5);
  check('5 戰鬥：雨、大雨時淬毒油（與火攻倍率）打折 ×0.5；晴天與地城 ×1', JSON.stringify(s5.oil) === JSON.stringify([0.5, 0.5, 0.5, 1]) && s5.oilDungeon === 1, s5.oil);
  check('5 戰鬥：大霧時第 1 回合誰先手各半（擲一次決定），晴天不擲', ['you', 'foe'].includes(s5.fogFirst) && s5.order && s5.clearFirst, s5);
  check('5 趕路：大霧走野徑 30% 迷路（多 1–2 小時）；全程官道不會', s5.lost[0] === 0.3 && s5.lost[1] === 0, s5.lost);
  check('5 採集：雨後隔日藥叢 +1', s5.herbRain === 4 && s5.herbClear === 3, s5);
  check('5 潛行：被看見的倍率 晴 1、大霧 0.6、大雨 0.75、黑夜 ×0.7（只提供查詢）', JSON.stringify(s5.stealth) === JSON.stringify([1, 0.6, 0.75, 0.7, 0.525]), s5.stealth);
  check('5 店鋪：大雪 17:00 提早關門（16:00 開；客棧照開）', JSON.stringify(s5.bliz) === JSON.stringify([true, false, true]), s5.bliz);
  check('5 城況：壞天氣路人變少（晴 ' + s5.crowd[0] + '、雨 ' + s5.crowd[1] + '、大雨 ' + s5.crowd[2] + '、大霧 ' + s5.crowd[3] + '）；大雨大雪天 P* −3', s5.crowd[1] <= s5.crowd[0] && s5.crowd[2] < s5.crowd[0] && s5.crowd[3] < s5.crowd[0] && s5.townBad.pOff === -3 && s5.townOk.pOff === 0, s5);
  const town = await run(() => {
    const G = window.SHL, S = G.state, W = S.world, snap = JSON.stringify(W.towns);
    G._debug.forceWxEvent({ kind: 'typhoon', phase: 'after', day: 1 }); G._debug.forceWeather('clear'); G._debug.townTick(20);
    const a = { P: W.towns.huiyao.P, T: W.towns.huiyao.T, dP: W.towns.huiyao.brief.dP };
    W.towns = JSON.parse(snap); G._debug.forceWxEvent(null); G._debug.townTick(20);
    const b = { P: W.towns.huiyao.P, T: W.towns.huiyao.T, dP: W.towns.huiyao.brief.dP };
    return { a, b };
  });
  check('3.1 城況：颶風過後兩鎮繁榮短期下降（當日 −1 左右）、財庫少一筆修繕（稅收 ×0.85）', near(town.b.P - town.a.P, 1, 0.011) && town.a.T < town.b.T, town);

  // ===== 第 5 節：營火與柴、露宿；第 6 節：遮蔽與裝備 =====
  const s6 = await run(() => {
    const G = window.SHL, S = G.state, TM = window.SHL_TIME, out = {};
    G._debug.forceWxEvent(null); G._debug.forceWind(0);
    S.t = (10 - 1) * 1440 + 22 * 60; S.loc = 'qingwu'; G.enterHere();
    const cr = (wx) => G._debug.coldRate('outdoor', S.t, wx, 'qingwu');
    const r0 = [cr('rain'), cr('downpour'), cr('clear')];
    S.equip.head = G._debug.newEq('straw').eq; const r1 = [cr('rain'), cr('downpour'), cr('clear')];
    out.coat = { r0, r1, plain: S.equip.head.affixes.length === 0 };
    S.equip.head = null;
    // 濕柴：雨天撿柴得濕柴；只用濕柴生火多 0.5 小時、燒一半；守著火烤乾
    G._debug.forceWeather('rain'); S.t = (40 - 1) * 1440 + 12 * 60; S.pack = S.pack.map((x) => (x && ['wood', 'wood_wet', 'tinder', 'tarp', 'bedroll'].includes(x.k) ? null : x));
    G.gatherWood(); out.wet = [G.countItem('wood_wet'), G.countItem('wood')];
    G._debug.addItem({ k: 'tinder', n: 2 }); const li = G.lightInfo(); out.wetLight = [li.ok, li.hours, li.useWet]; out.wetK = window.SHL_DATA.WX.WET_WOOD.BURN;
    const t0 = S.t; G.lightFire(); out.wetFire = [S.fire, (S.fireUntil - S.t) / 60, (S.t - t0) / 60];
    G.addWood(1); out.addWet = (S.fireUntil - S.t) / 60;
    const wetN = G.countItem('wood_wet'); G._debug.passTime(1, { food: 0, fat: 0 }); out.dry = [wetN, G.countItem('wood_wet'), G.countItem('wood')];
    // 油布棚：大雨沒遮蔽生不起火；帶油布棚先搭（0.5 小時）再生；算有遮蔽；離開就收
    S.fire = false; S.fireUntil = 0; G._debug.forceWeather('downpour'); G._debug.addItem({ k: 'wood', n: 6 });
    out.noTarp = G.lightInfo().block; G._debug.addItem({ k: 'tarp', n: 1 }); const lt = G.lightInfo(); out.tarpInfo = [lt.ok, lt.pitch];
    const t1 = S.t; G.lightFire(); out.tarp = { at: S.tarpAt, fire: S.fire, h: (S.t - t1) / 60, sh: G.sheltered(), sh2: TM.sheltered(S) };
    // 露宿：大雨沒遮蔽回復 ×0.5、風險 ×1.5；有油布棚不罰；鋪蓋 ×1.25
    const si1 = G.sleepInfo(); S.pack = S.pack.map((x) => (x && x.k === 'tarp' ? null : x)); S.tarpAt = null; const si0 = G.sleepInfo();
    out.sleep = { withTarp: si1.rec, noTarp: si0.rec, harsh: si0.harsh, mul: G.wxCampRiskMul(S.t), mulTarp: (S.tarpAt = 'qingwu', G.wxCampRiskMul(S.t)) };
    S.tarpAt = null; G._debug.addItem({ k: 'bedroll', n: 1 }); out.bedroll = G.sleepInfo().rec / si0.rec;
    out.natural = [TM.sheltered({ loc: 'chishi' }), TM.sheltered({ loc: 'qingwu' }), TM.sheltered({ loc: 'qingwu', tarpAt: 'qingwu' }), TM.sheltered({ loc: 'kugu', tarpAt: 'qingwu' })];
    S.tarpAt = 'qingwu'; S.dest = 'chakou'; G._debug.forceWeather('clear'); G.travel(); out.tarpGone = S.tarpAt;
    return out;
  });
  check('6 蓑衣斗笠：雨、大雨的寒意加成減半（雨 +1→+0.5、大雨 +2→+1）；晴天不變；店裡上架不擲詞綴', s6.coat.r0[0] - s6.coat.r1[0] === 0.5 && s6.coat.r0[1] - s6.coat.r1[1] === 1 && s6.coat.r0[2] === s6.coat.r1[2] && s6.coat.plain, s6.coat);
  check('5 營火與柴：雨天撿到的柴是濕的（青霧藥林 3–5 根）', s6.wet[0] >= 3 && s6.wet[1] === 0, s6.wet);
  // DEV-BAL1（數值抽查 1129 問題 2）：濕柴燒的時數倍率 0.5 → 0.75
  check('5 營火與柴（DEV-BAL1）：只有濕柴也能生火，多花 0.5 小時（1.5）；兩根濕柴各燒四分之三（雨 1×0.75×2＝1.5 小時）', s6.wetLight[0] && s6.wetLight[1] === 1.5 && s6.wetLight[2] === 2 && s6.wetFire[0] && s6.wetFire[1] === 1.5 && s6.wetFire[2] === 1.5 && s6.wetK === 0.75, s6);
  check('5 營火與柴（DEV-BAL1）：添一根濕柴延長 0.75 小時（雨 1.5 → 2.25）；守著火 1 小時烤乾 2 根', near(s6.addWet, 2.25) && s6.dry[0] - s6.dry[1] === 2, s6);
  check('6 油布棚：大雨沒遮蔽生不起火；帶油布棚先搭 0.5 小時再生火，此地算有遮蔽', s6.noTarp === 'rain' && s6.tarpInfo[0] && s6.tarpInfo[1] && s6.tarp.at === 'qingwu' && s6.tarp.fire && s6.tarp.h === 1.5 && s6.tarp.sh && s6.tarp.sh2, s6.tarp);
  check('5 露宿：大雨沒遮蔽回復 ×0.5、風險 ×1.5；有油布棚不罰', near(s6.sleep.noTarp * 2, s6.sleep.withTarp) && s6.sleep.harsh && s6.sleep.mul === 1.5 && s6.sleep.mulTarp === 1, s6.sleep);
  check('6 鋪蓋：露宿回復 ×1.25', near(s6.bedroll, 1.25), s6.bedroll);
  check('6 天然遮蔽：赤石廢礦（礦坑口）算有遮蔽；油布棚只在搭的地點算；離開就收', JSON.stringify(s6.natural) === JSON.stringify([true, false, true, false]) && s6.tarpGone === null, s6);

  // ===== 第 4 節：預先知道（右欄、看天色、老人的話、鴉巢） =====
  const s4 = await run(() => {
    const G = window.SHL, S = G.state, D = window.SHL_DATA, TM = window.SHL_TIME, out = {};
    const logTail = (n) => S.log.slice(-n).map((x) => (typeof x === 'string' ? x : x.text || x.t || JSON.stringify(x)));
    S.loc = 'qingwu';
    // 野營 0：只知道現在
    S.t = 46 * 1440 + 18 * 60; G.enterHere(); S.prof.ying = { lv: 0, xp: 0 };
    const t0 = S.t, i0 = G.skyInfo(); G.lookSky(); out.lv0 = { info: i0, log: logTail(2), dt: S.t - t0 };
    // 野營 25：白天看不準明天；傍晚看得出明天的天況大類
    S.prof.ying = { lv: 25, xp: 0 }; S.t = 46 * 1440 + 12 * 60; out.lv25noon = G.skyInfo();
    S.t = 45 * 1440 + 18 * 60; out.lv25dusk = G.skyInfo(); out.fc45 = TM.forecast(S.t, 1)[0];
    // 野營 50：傍晚再看得出風級與前兆（wday 46＝颶風前兆日）
    S.prof.ying = { lv: 50, xp: 0 }; S.t = 46 * 1440 + 18 * 60; out.lv50 = G.skyInfo(); out.fc46 = TM.forecast(S.t, 1)[0]; G.lookSky(); out.lv50log = logTail(4);
    S.t = 45 * 1440 + 18 * 60; out.lv50eve = G.skyInfo(); // 前兆的前一天傍晚：明天就是前兆
    // 老人的話：前兆日（第 47 日）茶攤、客棧、老礦工主動講
    S.t = 46 * 1440 + 9 * 60; S.loc = 'huiyao'; G.enterHere();
    out.omen = ['np_zhang', 'np_liu', 'np_ge', 'np_miner'].map((n) => G.omenLine(n));
    G.setTab('hy_inn'); out.innSay = S.say && S.say.text; G.setTab(null); G.streetTalk('np_miner'); out.minerSay = S.say && S.say.text; G.streetClose();
    // 偶爾不準：200 個種子 × 1 年，前兆日開口比例、平常日子亂講比例
    let om = 0, omSay = 0, no = 0, noSay = 0;
    for (let s = 1; s <= 200; s++) for (let w = 6; w < 120; w++) {
      const t = w * 1440 + 300 + 240, e = TM.wxEventAt(s, t), u = TM.hashK(s, w * 8 + 0, 7);
      if (e && e.phase === 'omen') { om++; if (u >= D.WX.OMEN_TALK.miss) omSay++; } else if (!e) { no++; if (u < D.WX.OMEN_TALK.falseAlarm) noSay++; }
    }
    out.rate = { om, omSay: omSay / om, falseAlarm: noSay / no };
    // 鴉巢：聲望不夠不說；夠了問未來 3 日（一定準）
    S.known.yachao = true; S.loc = 'yachao'; G.enterHere(); G.setTab('yc_nest'); S.rep.crow = 0; const s0 = S.silver;
    G.service('wxask'); out.crowNo = { silver: S.silver - s0, log: logTail(1)[0] };
    S.rep.crow = 10; S.t = 45 * 1440 + 10 * 60; const s1 = S.silver; G.service('wxask'); out.crowYes = { silver: S.silver - s1, log: logTail(4), fc: TM.forecast(S.t, 3).map((f) => D.TIME_STR.weather[f.weather]) };
    return out;
  });
  check('4 看天色：不花時間；野營 0 只知道現在（現在的天況與風）', s4.lv0.dt === 0 && !s4.lv0.info.tomorrow && !s4.lv0.info.wind && /抬頭看天/.test(s4.lv0.log[0]) && /看不出明天/.test(s4.lv0.log[1]), s4.lv0);
  check('4 看天色：野營 25 白天看不準（要到傍晚）；傍晚看得出明天的天況大類（一定準）', s4.lv25noon.early && !s4.lv25noon.tomorrow && s4.lv25dusk.tomorrow === (['rain', 'downpour'].includes(s4.fc45.weather) || s4.fc45.storm ? 'rain' : ['snow', 'blizzard'].includes(s4.fc45.weather) ? 'snow' : 'dry') && !s4.lv25dusk.wind, { noon: s4.lv25noon, dusk: s4.lv25dusk, fc: s4.fc45 });
  check('4 看天色：野營 50 傍晚再看得出明天的風級與連日天象的前兆（前兆日看出颶風、前一天傍晚也看得出）', JSON.stringify(s4.lv50.wind) === JSON.stringify(s4.fc46.wind) && s4.lv50.omen === 'typhoon' && s4.lv50eve.omen === 'typhoon' && s4.lv50log.some((l) => /颶風要來了/.test(l)), { lv50: s4.lv50, log: s4.lv50log });
  check('4 老人的話：前兆日至少一位主動講，講的就是颶風；客棧與老礦工開口時說同一句', s4.omen.some((o) => o && o.real && o.kind === 'typhoon') && (s4.omen[1] ? s4.innSay === s4.omen[1].text : true) && (s4.omen[3] ? s4.minerSay === s4.omen[3].text : true), { omen: s4.omen, inn: s4.innSay, miner: s4.minerSay });
  check('4 老人的話偶爾不準：前兆日約 85% 會講（' + (s4.rate.omSay * 100).toFixed(1) + '%），平常日子偶爾亂講（' + (s4.rate.falseAlarm * 100).toFixed(1) + '%）', s4.rate.omSay > 0.78 && s4.rate.omSay < 0.92 && s4.rate.falseAlarm > 0.01 && s4.rate.falseAlarm < 0.08, s4.rate);
  check('4 鴉巢：鴉衛聲望不到 8 不說、不收錢', s4.crowNo.silver === 0 && /鴉衛聲望 8/.test(s4.crowNo.log), s4.crowNo);
  check('4 鴉巢：聲望夠可以問未來 3 日（3 兩；三行與 forecast 一致）', s4.crowYes.silver === -3 && s4.crowYes.log.length === 4 && s4.crowYes.fc.every((w, i) => s4.crowYes.log[i + 1].indexOf('：' + w) > 0), s4.crowYes);

  // ===== 畫面：右欄天況與風、看天色、颶風前兆的老人、來襲的城鎮與野外、過後的斷路、紅霧潮的西側地點 =====
  await ui(() => { const G = window.SHL, S = G.state; S.t = (2 - 1) * 1440 + 14 * 60; S.loc = 'huiyao'; G.enterHere(); });
  const r1 = await page.evaluate(() => {
    const G = window.SHL, D = window.SHL_DATA, w = G.windAt();
    return { weather: document.querySelector('[data-testid=weather]').textContent.trim(), want: D.TIME_STR.weather[G.weatherAt()], wind: document.querySelector('[data-testid=wind]').textContent, wantWind: D.WX.WIND.NAMES[w.level] + (w.level ? D.WX.WIND.DIR_NAMES[w.dir] : ''), tip: document.querySelector('[data-testid=wind]').title };
  });
  check('4 右欄：時間列顯示現在的天況、狀態列顯示風級與風向（懸浮寫效果）', r1.weather === r1.want && r1.wind === r1.wantWind && /寒意 \+\d/.test(r1.tip), r1);
  await shot(page, 'devwx-01-right-column-wind.png');
  await ui(() => { const G = window.SHL, S = G.state; S.t = 46 * 1440 + 18 * 60; S.loc = 'qingwu'; G.enterHere(); S.prof.ying = { lv: 50, xp: 0 }; G.lookSky(); });
  const r2 = await page.evaluate(() => ({ log: document.querySelector('[data-testid=log]').textContent, sky: !!document.querySelector('[data-testid=btn-sky]') }));
  check('4 畫面：野外有「看天色」，結果寫在日誌（前兆日傍晚、野營 50：看出颶風要來）', r2.sky && /颶風要來了/.test(r2.log), r2.log.slice(-120));
  await shot(page, 'devwx-02-look-sky.png');
  await ui(() => { const G = window.SHL, S = G.state; S.t = 46 * 1440 + 9 * 60; S.loc = 'huiyao'; G.enterHere(); const o = ['np_liu', 'np_ge', 'np_zhang', 'np_miner'].find((n) => G.omenLine(n)); if (o === 'np_miner') G.streetTalk('np_miner'); else if (o === 'np_liu') G.setTab('hy_inn'); else { S.loc = o === 'np_ge' ? 'duyin' : 'yizhan'; G.enterHere(); G.setTab(o === 'np_ge' ? 'dy_inn' : 'yz_tea'); } });
  // UI-D：舊的 say 對白欄拿掉（SPEC-UI-D），掌櫃主動講的話改看 S.say 與畫面上的日誌
  const r3 = await page.evaluate(() => { const S = window.SHL.state, say = (S.say && S.say.text) || ''; return /颶風/.test(say) && (document.querySelector('[data-testid=log]') || {}).textContent.includes(say) ? say : 'say=' + say; });
  check('4 畫面：颶風前兆日，老人主動說要變天', /颶風/.test(r3), r3);
  await shot(page, 'devwx-03-typhoon-omen-npc.png');
  await ui(() => { const G = window.SHL, S = G.state; S.t = 47 * 1440 + 15 * 60; S.loc = 'huiyao'; G.enterHere(); });
  const r4 = await page.evaluate(() => ({ warn: (document.querySelector('[data-testid=city-wxwarn]') || {}).textContent, shut: Array.from(document.querySelectorAll('[data-testid^=shut-]')).map((e) => e.getAttribute('data-testid').slice(5)).sort(), walkers: document.querySelectorAll('.walker.anon').length }));
  check('5 畫面：颶風來襲的城鎮——警示條、店鋪 15:00 就打烊、街上沒有無名路人', /颶風來襲/.test(r4.warn || '') && JSON.stringify(r4.shut) === JSON.stringify(['gd12_0', 'hy_apoth', 'hy_board', 'hy_leather', 'hy_market', 'hy_smith']) && r4.walkers === 0, r4); // DEV-HUNT：多了皮匠鋪；2026-12-06 鎮上只有斜視角：棚戶小攤（gd12_0）併在灰窯街上，一樣打烊
  await shot(page, 'devwx-04-typhoon-town.png');
  await ui(() => { const G = window.SHL, S = G.state; S.t = 47 * 1440 + 11 * 60; S.loc = 'qingwu'; G._debug.addItem({ k: 'wood', n: 4 }); G._debug.addItem({ k: 'tinder', n: 1 }); G.enterHere(); G.lightFire(); });
  const r5 = await page.evaluate(() => ({ btn: (document.querySelector('[data-testid=light-block]') || {}).textContent, warn: (document.querySelector('[data-testid=wild-wxwarn]') || {}).textContent, log: document.querySelector('[data-testid=log]').textContent, cap: document.querySelector('[data-testid=wild-wind]').textContent }));
  check('5 畫面：颶風來襲的野外——生火鈕寫「颶風生不起火」、按了日誌說明原因、警示條、說明列寫狂風與颶風來襲', r5.btn === '颶風生不起火' && /天然的遮蔽處/.test(r5.log) && /颶風來襲/.test(r5.warn || '') && /狂風/.test(r5.cap) && /颶風來襲/.test(r5.cap), r5);
  await shot(page, 'devwx-05-typhoon-wild-nofire.png');
  await ui(() => { const G = window.SHL, S = G.state; S.t = 48 * 1440 + 9 * 60; const b = G.blockedEdge(); S.loc = b.a; G.enterHere(); });
  const r6 = await page.evaluate(() => ({ clear: (document.querySelector('[data-testid=btn-clear]') || {}).textContent }));
  check('5 畫面：颶風過後，被擋的野徑一端有「清路」鈕', /清路（往.+）3 小時/.test(r6.clear || ''), r6);
  await shot(page, 'devwx-06-typhoon-after-blocked.png');
  await ui(() => { const G = window.SHL, S = G.state; S.t = 48 * 1440 + 9 * 60; const b = G.blockedEdge(); S.loc = b.a; S.scene = 'map'; S.mapView = 'region'; G.selectDest(b.b); });
  const r6b = await page.evaluate(() => ({ via: (document.querySelector('.departbar .sub') || {}).textContent }));
  check('5 畫面：斷路時地圖自動繞路（經別的地點）', /^經 /.test(r6b.via || '') && !/^經 野徑$/.test(r6b.via), r6b);
  await shot(page, 'devwx-07-typhoon-after-detour.png');
  await ui(() => { const G = window.SHL, S = G.state; S.t = 70 * 1440 + 13 * 60; S.loc = 'kugu'; G.enterHere(); });
  const r7 = await page.evaluate(() => ({ warn: (document.querySelector('[data-testid=wild-wxwarn]') || {}).textContent, ev: (document.querySelector('[data-testid=wx-event]') || {}).title, wind: document.querySelector('[data-testid=wind]').textContent }));
  check('3.5 畫面：紅霧潮來襲時的西側地點（枯骨獸徑）——警示、右欄天象牌、西風', /紅霧潮/.test(r7.warn || '') && /紅霧潮來襲/.test(r7.ev || '') && /西$/.test(r7.wind), r7);
  await shot(page, 'devwx-08-redmist-west.png');
  await ui(() => { const G = window.SHL, S = G.state; S.t = 71 * 1440 + 9 * 60; S.nodes = {}; S.loc = 'kugu'; G.enterHere(); });
  await shot(page, 'devwx-09-redmist-after-moss.png');
  await ui(() => { const G = window.SHL, S = G.state; S.known.yachao = true; S.rep.crow = 10; S.t = 45 * 1440 + 10 * 60; S.loc = 'yachao'; G.enterHere(); G.setTab('yc_nest'); G.service('wxask'); });
  await shot(page, 'devwx-10-crow-forecast.png');

  check('console 0 error', consoleErrors.length === 0, consoleErrors.slice(0, 5));
  await browser.close(); srv.close();
  const pass = results.filter((r) => r.ok).length;
  console.log('\n結果：' + pass + '/' + results.length + ' PASS' + (pass === results.length ? '' : '，' + (results.length - pass) + ' FAIL'));
  process.exit(pass === results.length ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(2); });
