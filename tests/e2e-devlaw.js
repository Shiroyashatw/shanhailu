/* 《山海錄》DEV-LAW 善惡、通緝、逮捕與判決 — 驗收（Node + Playwright，headless Chromium）
 * 用法：node tests/e2e-devlaw.js [--shots]
 *   --shots  另存 1280×720 實機截圖至 docs/evidence/shots-devlaw-1129/（可用環境變數 SHOTS_DIR 覆寫）
 * 依據：docs/specs/SPEC-02.md v0.5 第 15 節驗收 1–34、第 13 節手算 E1–E12。
 * 擲骰要固定結果時，暫時改 SHL._k.rnd（js/law.js 每次都經由同一個物件取 rnd），測完還原。
 * 寫不成自動斷言的（驗收 30、31 的 200 seed 模擬）在回報說明；31 這裡只驗「傷人不列重罪、不進判決 J」。
 */
'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const ROOT = path.resolve(__dirname, '..');
const SHOTS = process.env.SHOTS_DIR ? path.resolve(ROOT, process.env.SHOTS_DIR) : path.join(ROOT, 'docs/evidence/shots-devlaw-1129');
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
  results.push({ name, ok: !!ok, detail: detail === undefined ? '' : detail });
  console.log((ok ? 'PASS' : 'FAIL') + '  ' + name + (detail !== undefined && detail !== '' ? '  — ' + (typeof detail === 'string' ? detail : JSON.stringify(detail)) : ''));
}
const near = (a, b, eps) => Math.abs(a - b) <= (eps === undefined ? 1e-9 : eps);

// 版面稽核（照抄 tests/e2e-devtime.js 的 audit）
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
    // 總覽（.overlay）裡的文字另外檢查：彼此不重疊、不超出總覽框
    const ov = document.querySelector('.overlay');
    out.ovEsc = [];
    if (ov) {
      const R = ov.getBoundingClientRect();
      ov.querySelectorAll('*').forEach((el) => { if (el.children.length) return; const r = el.getBoundingClientRect(); if (r.width > 0 && r.height > 0 && el.textContent.trim() && !el.closest('.lawpanel') && !inside(r, R)) out.ovEsc.push(el.textContent.trim().slice(0, 16)); });
    }
    out.textCount = texts.length;
    return out;
  });
  check('[' + label + '] 1280×720 單屏無全頁捲動', r.scrollW <= 1280 && r.scrollH <= 720, r.scrollW + '×' + r.scrollH);
  check('[' + label + '] 三欄寬 240/796/220', r.cols['col-left'].w === 240 && r.cols['col-center'].w === 796 && r.cols['col-right'].w === 220, r.cols);
  check('[' + label + '] 文字無重疊（' + r.textCount + ' 段）', r.overlaps.length === 0, r.overlaps.slice(0, 5));
  check('[' + label + '] 文字無溢出欄外', r.escapes.length === 0, r.escapes.slice(0, 5));
  check('[' + label + '] 文字無被容器裁切', r.clipped.length === 0, r.clipped.slice(0, 5));
  check('[' + label + '] 總覽文字不超出框', r.ovEsc.length === 0, r.ovEsc.slice(0, 5));
}
async function shot(page, name) {
  await page.waitForTimeout(150);
  await audit(page, name);
  if (!WANT_SHOTS) return;
  fs.mkdirSync(SHOTS, { recursive: true });
  await page.screenshot({ path: path.join(SHOTS, name), clip: { x: 0, y: 0, width: 1280, height: 720 } });
  console.log('SHOT  ' + path.relative(ROOT, path.join(SHOTS, name)));
}

// 在頁面裡跑一段程式；提供 G、L（SHL_LAW）、D、S、K、TM 與 reset()／stub(值或函式)／unstub()
const PRE = 'const G = window.SHL, L = window.SHL_LAW, D = window.SHL_DATA, K = G._k, TM = G.Time; let S = G.state;'
  + 'const reset = () => { S = G.state; S.karma = null; S.wanted = {}; S.hostility = {}; S.case = null; S.front = null; S.hunt = { on: false }; S.law = null; S.black = undefined; S.renlu = undefined; S.favor = undefined; L.ensure(S); };' // DEV-FAVOR：地方好感也是「別人怎麼看你」，一起清（被看見的惡事會讓灰窯冷淡、店價另加）
  + 'window.__rnd0 = window.__rnd0 || K.rnd; const stub = (v) => { K.rnd = typeof v === "function" ? v : () => v; }; const unstub = () => { K.rnd = window.__rnd0; };'
  + 'const at = (wd, hh) => 300 + wd * 1440 + (hh === undefined ? 60 : hh * 60 - 300);';
const ev = (page, body) => page.evaluate('(() => {' + PRE + body + '})()');

async function fresh(page, base) {
  await page.goto(base + 'index.html?seed=' + SEED + '&fresh=1&origin=drifter&fx=0');
  await page.waitForSelector('[data-testid=town]');
}

(async () => {
  const srv = await serve();
  const base = 'http://127.0.0.1:' + srv.address().port + '/';
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } }); require('./lib-bp').patch(page); // DEV-UI2-f：沒有 bp=flat 了，點建築裡的鈕之前先走到它所在的子頁
  const consoleErrors = [];
  page.on('console', (m) => { if (m.type() === 'error') consoleErrors.push(m.text()); });
  page.on('pageerror', (e) => consoleErrors.push(String(e)));
  await fresh(page, base);

  // ========== DEV-06 善惡值 ==========
  // 驗收 1：欄位、起手、存讀檔
  const a1 = await ev(page, `const k0 = { k: S.karma.k, tier: S.karma.tier }; L.act('alms', { seen: true }); L.act('escort_done', { seen: true }); G.save(); return { k0, k1: S.karma.k, strip: document.querySelector('[data-testid=lawstrip]') ? document.querySelector('[data-testid=lawstrip]').textContent : null };`);
  await page.goto(base + 'index.html?fx=0'); await page.waitForSelector('[data-testid=town]');
  const a1b = await ev(page, 'return { k: S.karma.k, tier: S.karma.tier, log: S.karma.log.length };');
  check('[驗收 1] S.karma 起手 k=0、tier=normal；左欄顯示「常人／清白」', a1.k0.k === 0 && a1.k0.tier === 'normal' && a1.strip === '常人清白', a1);
  check('[驗收 1] 存檔讀檔不丟（施捨＋護送後 K=1.2，重讀仍 1.2）', a1.k1 === 1.2 && a1b.k === 1.2 && a1b.tier === 'normal' && a1b.log === 2, { a1, a1b });

  // 驗收 2：五段門檻與 karma.tier 事件
  const a2 = await ev(page, `const pts = [100, 99, 30, 29, -29, -30, -99, -100].map((k) => [k, L.tierOfK(k)]);
    reset(); const evs = []; TM.on('karma.tier', (e) => evs.push(e.from + '>' + e.to));
    L.act('kill_innocent', { seen: true, detected: false }); L.act('kill_innocent', { seen: true, detected: false });
    return { pts, evs, k: S.karma.k };`);
  const want2 = { 100: 'yi', 99: 'good', 30: 'good', 29: 'normal', '-29': 'normal', '-30': 'bad', '-99': 'bad', '-100': 'xiong' };
  check('[驗收 2] 門檻 100 義名、99/30 良善、29/−29 常人、−30/−99 惡名、−100 兇名', a2.pts.every(([k, t]) => want2[k] === t), a2.pts);
  check('[驗收 2] 跨段發 karma.tier（常人→惡名→兇名）', JSON.stringify(a2.evs) === '["normal>bad","bad>xiong"]' && a2.k === -100, a2);

  // 驗收 3、E1、E2：殺良
  const a3 = await ev(page, `const r = {};
    const one = (ctx, k0) => { reset(); if (k0 !== undefined) S.karma.k = k0; return L.act('kill_innocent', Object.assign({ detected: false }, ctx)).dk; };
    r.seen = one({ seen: true }); r.unseen = one({ seen: false }); r.child = one({ seen: true, victim: ['weak'] }); r.childUnseen = one({ seen: false, victim: ['weak'] });
    r.guard = one({ seen: true, victim: ['guard'], jur: 'none' }); r.bandit = one({ seen: true, victim: ['enemy'] });
    reset(); S.karma.k = 100; S.karma.tier = 'yi'; L.act('kill_innocent', { seen: true, victim: ['weak'], detected: false }); r.yiChild = [S.karma.k, S.karma.tier];
    return r;`);
  check('[驗收 3／E1] 殺良民（有人看見）ΔK=−50；沒人在場 −25', a3.seen === -50 && a3.unseen === -25, a3);
  check('[驗收 3／E2] 殺孩童 −100（沒人看見 −50）；義名殺孩童 → 0（常人，跨兩段）', a3.child === -100 && a3.childUnseen === -50 && a3.yiChild[0] === 0 && a3.yiChild[1] === 'normal', a3);
  check('[驗收 3] 殺守衛 −35；殺劫匪（敵對）0', a3.guard === -35 && a3.bandit === 0, a3);

  // 驗收 4：日常善上限、05:00 歸零、00:00 不歸零
  const a4 = await ev(page, `reset(); const r = {};
    S.t = at(1, 9); let s = 0; for (let i = 0; i < 10; i++) s += L.act('alms', { seen: true }).dk; s += L.act('escort_done', { seen: true }).dk; s += L.act('escort_done', { seen: true }).dk; r.day0_29 = Math.round(s * 100) / 100;
    reset(); S.karma.k = -10; S.t = at(1, 9); s = 0; for (let i = 0; i < 3; i++) s += L.act('escort_done', { seen: true }).dk; r.neg = s;
    reset(); S.t = at(2, 23); r.a = L.act('escort_done', { seen: true }).dk; G._debug.passTime(2); r.b = L.act('escort_done', { seen: true }).dk; r.clockB = G.fmtClock(S.t);
    G._debug.passTime(4); r.c = L.act('escort_done', { seen: true }).dk; r.clockC = G.fmtClock(S.t);
    return r;`);
  check('[驗收 4] K 在 0–29：一個 wday 內輕善＋中善合計最多 +1.2', a4.day0_29 === 1.2, a4);
  check('[驗收 4] K<0：一個 wday 最多 +0.25', a4.neg === 0.25, a4);
  check('[驗收 4] 23:00 拿滿 1.2 → 01:00（過了 00:00）仍 0 → 05:00 後歸零再得 1.2', a4.a === 1.2 && a4.b === 0 && a4.clockB === '01:00' && a4.c === 1.2 && a4.clockC === '05:00', a4);

  // 驗收 5、32：重善
  const a5 = await ev(page, `const r = {};
    const one = (k0) => { reset(); S.karma.k = k0; S.karma.tier = L.tierOfK(k0); return L.act('hold_tide', { seen: true, t: at(3) }).dk; };
    r.k60 = one(60); r.k10 = one(10); r.kn20 = one(-20);
    reset(); r.s3 = [0, 15, 29].map((wd) => L.act('rescue_captive', { seen: true, t: at(wd) }).dk);
    reset(); r.gapShort = [L.act('hold_tide', { seen: true, t: at(3) }).dk, L.act('hold_tide', { seen: true, t: at(10) }).dk, S.karma.heavyCount, S.karma.good30.length];
    reset(); r.gapOk = [L.act('hold_tide', { seen: true, t: at(3) }).dk, L.act('hold_tide', { seen: true, t: at(18) }).dk, S.karma.heavyCount];
    reset(); r.nextSeason = [L.act('hold_tide', { seen: true, t: at(3) }).dk, L.act('hold_tide', { seen: true, t: at(28) }).dk, L.act('hold_tide', { seen: true, t: at(30) }).dk];
    return r;`);
  check('[驗收 5] 重善 K=60 → +9、K=10 → +12、K=−20 → +6', a5.k60 === 9 && a5.k10 === 12 && a5.kn20 === 6, a5);
  check('[驗收 5] 同一季第 3 件起 ΔK=0', a5.s3[0] === 12 && a5.s3[1] > 0 && a5.s3[2] === 0, a5.s3);
  check('[驗收 5／32] 第 1 件 wday 3、第 2 件 wday 10 → ΔK=0、heavyCount 不加、其他照給（功過簿仍記）', a5.gapShort[0] === 12 && a5.gapShort[1] === 0 && a5.gapShort[2] === 1 && a5.gapShort[3] === 2, a5.gapShort);
  check('[驗收 5／32] 第 2 件在 wday 18 → 計入', a5.gapOk[1] > 0 && a5.gapOk[2] === 2, a5.gapOk);
  check('[驗收 5／32] 下一季第 1 件不受間隔限制（wday 28 隔 25 天計入；wday 30 換季也計入）', a5.nextSeason[1] > 0 && a5.nextSeason[2] > 0, a5.nextSeason);

  // 驗收 6：銷過
  const a6 = await ev(page, `const r = {};
    reset(); S.karma.heavy = 50; S.karma.k = -50; r.a = L.sinRemove(true);
    reset(); S.karma.heavy = 50; S.karma.k = -52; r.b = L.sinRemove(true);
    reset(); S.karma.k = -100; r.c = L.sinRemove(true);
    reset(); S.karma.k = -20; S.silver = 200; S.loc = 'huiyao'; G.enterHere(); G.setTab('hy_shrine'); G.service('law_sin'); r.k1 = S.karma.k; r.silver1 = S.silver; G.service('law_sin'); G.service('law_sin'); r.k3 = S.karma.k; r.last = S.log[S.log.length - 1].text;
    return r;`);
  check('[驗收 6] heavy=50、K=−50 → +0；K=−52 → +2', a6.a.dk === 0 && !a6.a.ok && a6.b.dk === 2, a6);
  check('[驗收 6] K=−100（兇名）不可用', !a6.c.ok && a6.c.why === 'xiong', a6.c);
  check('[驗收 6] 窯神廟銷過：30 兩＋3；每季最多 2 次', a6.k1 === -17 && a6.silver1 === 170 && a6.k3 === -14 && /兩次/.test(a6.last), a6);

  // 驗收 7：價格與服務
  const a7 = await ev(page, `window.SHL._debug.season(false); /* DEV-SEASON：本條驗的是不分季的價，季節市價關掉（SPEC-SEASON 第 9 節的測試開關） */ const r = {};
    reset(); S.world.tide = null; S.karma.k = -50; S.karma.tier = 'bad'; S.loc = 'huiyao'; G.enterHere();
    r.bad = { apoth: L.priceMult(D.BUILDINGS.hy_apoth), inn: L.priceMult(D.BUILDINGS.hy_inn), star: L.priceMult(D.BUILDINGS.hy_market) };
    G.setTab('hy_apoth'); const row = G.shopRows().find((x) => x.it.k === 'pot_hp'); r.potBad = G.buyPrice(row); r.innRest = G.innCost().rest;
    S.karma.k = 0; S.karma.tier = 'normal'; r.potNormal = G.buyPrice(row);
    reset(); S.karma.k = -150; S.karma.tier = 'xiong'; G.setTab(null);
    r.xiong = { apoth: L.refuse('hy_apoth'), inn: L.refuse('hy_inn'), star: L.priceMult(D.BUILDINGS.hy_market), shrine: L.refuse('hy_shrine'), board: L.refuse('hy_board') };
    G.setTab('hy_apoth'); r.inApoth = S.townTab;
    let mx = 0; ['yi', 'good', 'normal', 'bad', 'xiong'].forEach((t) => { S.karma.tier = t; [0, 1, 2].forEach((wt) => { S.wanted = wt ? { wang: { w: 30, tier: wt, tierT: 0, charges: [] } } : {}; ['hy_market', 'hy_apoth', 'hy_inn', 'yz_tea'].forEach((b) => (mx = Math.max(mx, L.priceMult(D.BUILDINGS[b])))); }); });
    r.max = mx; return r;`);
  check('[驗收 7] 惡名：藥鋪 ×1.15、客棧 ×1.15（天星 ×1.10）', near(a7.bad.apoth, 1.15) && near(a7.bad.inn, 1.15) && near(a7.bad.star, 1.10), a7.bad);
  check('[驗收 7] 惡名實際買價：金創藥水 9 → 10；客棧歇一夜 8 → 9', a7.potNormal === 9 && a7.potBad === 10 && a7.innRest === 9, a7);
  check('[驗收 7] 兇名：藥鋪不賣、客棧不留、天星 ×1.25；廟仍可進、委託板關閉', !!a7.xiong.apoth && !!a7.xiong.inn && near(a7.xiong.star, 1.25) && a7.xiong.shrine === null && !!a7.xiong.board && a7.inApoth === null, a7.xiong);
  check('[驗收 7] 總倍率上限 1.5（所有善惡段×通緝檔組合）', a7.max <= 1.5 && near(a7.max, 1.35), a7.max);

  // 驗收 8：perkActive
  const a8 = await ev(page, `reset(); S.rep.dawn = 20; const r = {};
    S.karma.k = -40; S.karma.tier = L.tierOfK(-40); r.bad = G.questReward({ reward: 100 });
    S.karma.k = -29; S.karma.tier = L.tierOfK(-29); r.back = G.questReward({ reward: 100 }); r.rep = S.rep.dawn; return r;`);
  check('[驗收 8] 破曉聲望 20、K=−40：委託報酬 +15% 不生效；K=−29 恢復；聲望不變', a8.bad === 100 && a8.back === 115 && a8.rep === 20, a8);

  // ========== DEV-07 通緝 ==========
  // 驗收 9：欄位與管轄
  const a9 = await ev(page, `reset(); const r = {};
    r.jur = ['huiyao', 'yizhan', 'duyin', 'poxiao', 'shigu', 'yachao', 'qingwu', 'guyao'].map((x) => L.jurAt(x));
    r.dyBoard = L.jurAt('duyin', 'dy_board'); r.road = L.jurAt(null, null, ['duyin', 'poxiao']); r.wildRoad = L.jurAt(null, null, ['huiyao', 'chakou']);
    S.loc = 'huiyao'; L.act('assault', { seen: true, detected: true }); S.loc = 'poxiao'; L.act('assault', { seen: true, detected: true });
    r.fields = Object.keys(S.wanted).sort(); r.w = [S.wanted.wang.w, S.wanted.jun.w];
    D.LAW.JUR_BLACK.push('test_guishi'); r.black = L.jurAt('duyin', 'test_guishi'); S.loc = 'duyin'; const x = L.act('assault', { seen: true, detected: true, bld: 'test_guishi' }); r.blackDw = x.dw; D.LAW.JUR_BLACK.pop();
    return r;`);
  check('[驗收 9] S.wanted.wang／.jun 欄位（各自記）', JSON.stringify(a9.fields) === '["jun","wang"]' && a9.w[0] === 15 && a9.w[1] === 15, a9);
  check('[驗收 9] 管轄：灰窯／驛站／渡陰＝王法、破曉營＝軍規、撿骨師／鴉巢／野外／地城＝無', JSON.stringify(a9.jur) === '["wang","wang","wang","jun","none","none","none","none"]', a9.jur);
  check('[驗收 9] 破曉募兵處屬軍規；官道 duyin–poxiao 屬王法、野徑不屬', a9.dyBoard === 'jun' && a9.road === 'wang' && a9.wildRoad === 'none', a9);
  check('[驗收 9] 黑水管轄（鬼市、後巷、黑攤的建築 id 放進 JUR_BLACK）王法罪 W 不增', a9.black === 'black' && a9.blackDw === 0, a9);

  // 驗收 10、E1：升檔時間線
  const a10 = await ev(page, `reset(); S.loc = 'qingwu'; S.scene = 'wild'; S.t = 8 * 60; const t0 = S.t; const line = [[0, 0]];
    L.addW('wang', 'kill_innocent', { dw: 100 }); line[0] = [0, S.wanted.wang.tier];
    const feed = () => { S.food = 80; S.fat = 10; S.cold = 0; S.hp = G.maxHp(); }; // 只量升檔，別讓角色餓死
    for (let h = 1; h <= 37; h++) { feed(); G._debug.passTime(1); line.push([h, S.wanted.wang.tier]); }
    const pick = (h) => line[h][1];
    reset(); L.addW('wang', 'assault', { dw: 200 }); const light = S.wanted.wang.w; for (let h = 0; h < 60; h++) { feed(); G._debug.passTime(1); }
    return { t: [pick(0), pick(11), pick(12), pick(23), pick(24), pick(35), pick(36)], light, lightTier: S.wanted.wang.tier };`);
  check('[驗收 10／E1] W=100 重罪：t0 嫌疑、+12h 通緝、+24h 重犯、+36h 死罪（中間不提早）', JSON.stringify(a10.t) === '[1,1,2,2,3,3,4]', a10.t);
  check('[驗收 10] 非重罪 W 上限 79，最高到重犯檔', a10.light === 79 && a10.lightTier === 3, a10);

  // 驗收 11、E11：發現率
  const a11 = await ev(page, `reset(); Object.assign(K.townOf('huiyao'), { O: 55, Geff: 1 }); Object.assign(K.townOf('duyin'), { O: 60, Geff: 2 }); return { day: L.pDetect({ loc: 'huiyao', t: at(0, 12) }), night: L.pDetect({ loc: 'huiyao', t: at(0, 22) }), dyDay: L.pDetect({ loc: 'duyin', t: at(0, 12) }), dyNight: L.pDetect({ loc: 'duyin', t: at(0, 22) }), spHy: L.sPub('huiyao'), spDy: L.sPub('duyin'), steal: L.pDetect({ loc: 'huiyao', t: at(0, 12), stealOk: true }), road: L.pDetect({ road: ['huiyao', 'yizhan'], t: at(0, 12) }), wild: L.pDetect({ loc: 'qingwu' }), gameSpub: G.sPub('huiyao') };`);
  check('[驗收 11／E11] 灰窯起手 白天 0.57、黑夜 0.40；渡陰 0.69／0.48', near(a11.day, 0.57) && near(a11.night, 0.399) && near(a11.dyDay, 0.69) && near(a11.dyNight, 0.483), a11);
  check('[驗收 11／E11] S_PUB 灰窯 1.00、渡陰 1.21（與 SPEC-01 的 sPub 同值）', near(a11.spHy, 1) && near(a11.spDy, 0.69 / 0.57) && near(a11.gameSpub, 1), a11);
  check('[驗收 11] 偷竊成功時 P×0.3（0.171）；野外 0', near(a11.steal, 0.171) && a11.wild === 0, a11);

  // 驗收 12：盤查
  const a12 = await ev(page, `reset(); S.prof.shuo.lv = 20; S.attr.kou = 10; S.prof.shan.lv = 10; S.silver = 100; S.t = at(0, 12); S.loc = 'huiyao';
    const e = L.openCheck('huiyao', 'wang', [{ id: 'smuggle', ctx: { q_excess: 10 } }]); const r = { opts: e.dyn.opts.map((o) => o.k + ':' + o.note), dw: e.dw };
    stub(0.99); G.eventChoose('c_talk'); r.talkFail = S.wanted.wang.w; unstub();
    reset(); S.silver = 100; S.t = at(0, 12); L.openCheck('huiyao', 'wang', [{ id: 'smuggle', ctx: { q_excess: 10 } }]); stub(0.99); G.eventChoose('c_bribe'); r.bribeFail = [S.wanted.wang.w, S.silver]; unstub();
    reset(); L.openCheck('huiyao', 'jun', [{ id: 'assault' }]); r.junOpts = S.event.dyn.opts.map((o) => o.k);
    reset(); L.openCheck('huiyao', 'wang', [{ id: 'kill_innocent' }]); r.felOpts = S.event.dyn.opts.map((o) => o.k);
    reset(); L.openCheck('huiyao', 'wang', [{ id: 'smuggle', ctx: { q_excess: 10 } }]); stub(0.01); G.eventChoose('c_talk'); r.talkOk = [S.wanted.wang ? S.wanted.wang.w : 0, S.event.after]; unstub();
    return r;`);
  // UI-D：選項不再寫成功率（SPEC-UI-D）；改用擲骰卡在成功率兩側，看結果有沒有翻（K.rnd() < p 才成功；說服前會先漲說服經驗，經驗歸零免得當場升級）
  const a12p = await ev(page, `const C = D.LAW_STR.check, one = (k, v, win) => { reset(); S.prof.shuo.lv = 20; S.prof.shuo.xp = 0; S.attr.kou = 10; S.prof.shan.lv = 10; S.silver = 100; S.t = at(0, 12); S.loc = 'huiyao';
      const e = L.openCheck('huiyao', 'wang', [{ id: 'smuggle', ctx: { q_excess: 10 } }]); stub(v); G.eventChoose(k); unstub(); const r = e.result === win; S.event = null; S.combat = null; return r; };
    return [['c_talk', 0.392, C.talked], ['c_bribe', 0.85, C.bribed], ['c_flee', 0.39, C.fled]].map(([k, p, win]) => [one(k, p - 0.003, win), one(k, p + 0.003, win)].join()).join('|');`);
  check('[驗收 12／6 節手算] 走私 q_excess=10：ΔW=17；說服 39%（0.392）、賄賂 26 兩 85%、拋貨逃走 39%', a12.dw === 17 && a12.opts.includes('c_bribe:26 兩') && a12p === 'true,false|true,false|true,false', { opts: a12.opts, p: a12p });
  check('[驗收 12] 五個選項：接受、說服、賄賂、拋貨逃走、動手', JSON.stringify(a12.opts.map((x) => x.split(':')[0])) === '["c_accept","c_talk","c_bribe","c_flee","c_fight"]', a12.opts);
  check('[驗收 12] 賄賂只在王法、非重罪出現（軍規、重罪都沒有）', !a12.junOpts.includes('c_bribe') && !a12.felOpts.includes('c_bribe'), { jun: a12.junOpts, fel: a12.felOpts });
  check('[驗收 12] 說服失敗＝待加罪 17＋妨礙 5＝22；賄賂失敗：錢沒收、同樣 22', a12.talkFail === 22 && a12.bribeFail[0] === 22 && a12.bribeFail[1] === 74, a12);
  check('[驗收 12] 說服成功：放行、不加 W', a12.talkOk[0] === 0 && a12.talkOk[1] === 'enter', a12.talkOk);

  // 驗收 13：兇名＋王法重犯 24 小時內靠野外狩獵＋營火烤肉補到飽食
  // 整合 DEV-CAMP：生火要柴 ×2＋火種。兇名者店家不賣火折子，所以情境改成在林地撿柴、野營 10 鑽木取火。
  await fresh(page, base);
  const a13 = await ev(page, `reset(); S.karma.k = -150; S.karma.tier = 'xiong'; Object.assign(L.wantedOf('wang'), { w: 60, tier: 3, felony: false }); S.food = 10; S.loc = 'huiyao'; G.enterHere();
    const t0 = S.t; const r = { refuseApoth: !!L.refuse('hy_apoth'), refuseInn: !!L.refuse('hy_inn') };
    stub(0.99); G.selectDest('qingwu'); G.travel(); r.at = S.loc; r.scene = S.scene;
    stub(0.01); G.gather('track'); r.fight = !!S.combat; let g = 0; while (S.combat && g++ < 50) { S.combat.enemies.forEach((e) => (e.hp = Math.min(e.hp, 1))); S.hp = G.maxHp(); G.combatAction('attack'); }
    r.meat = G.countItem('meat'); G.lootDone(); r.meat2 = G.countItem('meat'); S.prof.ying.lv = 10; stub(0.99); G.gatherWood(); G.lightFire(); r.fire = S.fire; G.craft('r_ra'); r.ration = G.countItem('ration');
    const food0 = S.food; const i = S.pack.findIndex((x) => x && x.k === 'ration'); G.useItem(i); unstub();
    r.food = [food0, S.food]; r.hours = (S.t - t0) / 60; return r;`);
  check('[驗收 13] 兇名者店家不賣、客棧不留（灰窯）', a13.refuseApoth && a13.refuseInn, a13);
  check('[驗收 13] 兇名＋W=60：出鎮到青霧藥林狩獵、營火烤肉，24 小時內補到飽食（+35）', a13.at === 'qingwu' && a13.fight && a13.ration >= 1 && a13.food[1] - a13.food[0] >= 30 && a13.hours < 24, a13);

  // DEV-BAL2（數值抽查 1129 問題 4）：兇名＋通緝重犯也有地方過夜——撿骨師營地的借宿（6 兩一夜，睡法照破曉營通鋪）
  await fresh(page, base);
  const lodge = await ev(page, `reset(); S.karma.k = -150; S.karma.tier = 'xiong';
    Object.assign(L.wantedOf('wang'), { w: 200, tier: 4, felony: true }); Object.assign(L.wantedOf('jun'), { w: 120, tier: 4, felony: true });
    const r = {};
    // 對照：同一個人在灰窯客棧、破曉營傷兵帳都被拒
    r.refuseInn = !!L.refuse('hy_inn'); r.refuseMedic = !!L.refuse('px_medic');
    S.t = at(5, 22); S.loc = 'shigu'; G.enterHere(); r.scene = S.scene; r.loc = S.loc;
    r.refuseTent = L.refuse('sg_tent'); G.setTab('sg_tent'); r.tab = S.townTab; r.cost = G.innCost().lodge;
    // 錢不夠：不睡、時間不動
    S.silver = 5; const t0 = S.t; G.service('lodge'); r.poor = { t: S.t === t0, silver: S.silver };
    S.silver = 20; S.fat = 80; S.cold = 70; S.food = 80; S.hp = 40; const d0 = G.dayOf(S.t);
    G.service('lodge'); r.after = { silver: S.silver, fat: S.fat, cold: S.cold, hp: S.hp, wake: G.fmtClock(S.t), nextDay: G.dayOf(S.t) === d0 + 1, dead: !!S.dead, log: S.log[S.log.length - 1].text };
    // 被追捕（hunt.on）中也照收；常人價錢一樣 6 兩（不吃善惡段加價）
    S.hunt.on = true; r.refuseHunt = L.refuse('sg_tent'); S.hunt.on = false;
    S.karma.k = 0; S.karma.tier = 'normal'; r.costNormal = G.innCost().lodge;
    return r;`);
  check('[DEV-BAL2] 兇名＋王法、軍規重犯（tier 4）：客棧、傷兵帳照樣拒；撿骨師的棚子不拒、進得去', lodge.refuseInn && lodge.refuseMedic && lodge.scene === 'town' && lodge.loc === 'shigu' && lodge.refuseTent === null && lodge.tab === 'sg_tent', lodge);
  check('[DEV-BAL2] 借宿 6 兩一夜（兇名與常人同價）；錢不夠不睡、時間不動', lodge.cost === 6 && lodge.costNormal === 6 && lodge.poor.t && lodge.poor.silver === 5, lodge);
  check('[DEV-BAL2] 借宿效果照通鋪：22:00 睡到 08:00、銀兩 20→14、疲累清零、寒意歸 0、生命 +30（40→70）', lodge.after.silver === 14 && lodge.after.fat === 0 && lodge.after.cold === 0 && lodge.after.hp === 70 && lodge.after.wake === '08:00' && lodge.after.nextDay && !lodge.after.dead && /撿骨師/.test(lodge.after.log), lodge.after);
  check('[DEV-BAL2] 被追捕中（hunt.on）撿骨師也照收', lodge.refuseHunt === null, lodge.refuseHunt);

  // 驗收 14、7.2 手算：城門與潛入
  await fresh(page, base);
  const a14 = await ev(page, `reset(); S.prof.shan.lv = 10; Object.assign(L.wantedOf('wang'), { w: 60, tier: 3 }); S.loc = 'yizhan'; S.t = at(0, 12); G.enterHere(); stub(0.99);
    G.selectDest('huiyao'); G.travel(); const r = { scene: S.scene, law: S.event && S.event.law, opts: S.event && S.event.dyn.opts.map((o) => o.k + ':' + o.note) };
    unstub(); r.night = L.gate && (() => { S.t = at(0, 22); S.law.gatePass = null; L.gate('huiyao'); return S.event.dyn.opts.find((o) => o.k === 'g_sneak').note; })();
    S.wanted.wang.tier = 4; S.wanted.wang.felony = true; S.t = at(1, 12); L.gate('huiyao'); r.d4day = S.event.dyn.opts.map((o) => o.k + ':' + o.note); S.t = at(1, 22); L.gate('huiyao'); r.d4night = S.event.dyn.opts.find((o) => o.k === 'g_sneak').note;
    return r;`);
  check('[驗收 14] 重犯檔王法城門拒入（盤查事件，不進城）；可潛入、自首、離開', a14.scene === 'event' && a14.law === 'gate' && JSON.stringify(a14.opts.map((x) => x.split(':')[0])) === '["g_sneak","g_surr","g_leave"]', a14);
  // UI-D：潛入不再寫成功率；改用擲骰卡在成功率兩側（重犯檔白天、黑夜；死罪檔白天、黑夜）
  const a14p = await ev(page, `const one = (tier, hh, v) => { reset(); S.prof.shan.lv = 10; Object.assign(L.wantedOf('wang'), { w: 60, tier, felony: tier >= 4 }); S.loc = 'yizhan'; S.t = at(1, hh); S.law.gatePass = null; L.gate('huiyao');
      const e = S.event; stub(v); G.eventChoose('g_sneak'); unstub(); const r = e.result === D.LAW_STR.gate.sneaked; S.event = null; S.combat = null; return r; };
    return [[3, 12, 0.29], [3, 22, 0.49], [4, 12, 0.145], [4, 22, 0.245]].map(([t, h, p]) => [one(t, h, p - 0.003), one(t, h, p + 0.003)].join()).join('|');`);
  check('[驗收 14／7.2] 潛入（身法 10、閃躲 10）白天 29%、黑夜 49%', a14.opts[0] === 'g_sneak:' && /^true,false\|true,false\|/.test(a14p), a14p);
  check('[7.2 手算] 死罪檔 ×0.5：白天 14.5%、黑夜 24.5%；見面即捕：束手就擒／拒捕／逃跑', a14.d4day[0] === 'g_sneak:' && a14p === 'true,false|true,false|true,false|true,false' && a14.d4day.some((x) => x.startsWith('g_submit')) && a14.d4day.some((x) => x.startsWith('g_resist')) && a14.d4day.some((x) => x.startsWith('g_flee')), a14);
  const a14b = await ev(page, `reset(); Object.assign(L.wantedOf('wang'), { w: 20, tier: 2 }); S.silver = 50; S.t = at(0, 12); L.gate('huiyao'); const fine = S.event.fine, opts = S.event.dyn.opts.map((o) => o.k);
    const T0 = K.townOf('huiyao').T; stub(0.99); G.eventChoose('g_fine'); G.eventDone(); unstub();
    return { fine, opts, silver: S.silver, scene: S.scene, T: Math.round((K.townOf('huiyao').T - T0) * 100) / 100, innRefuse: !!L.refuse('hy_inn') };`);
  check('[7.1 手算／E8] 通緝檔 W=20：補罰金 8 兩才讓進（進財庫）；客棧拒住', a14b.fine === 8 && a14b.silver === 42 && a14b.scene === 'town' && a14b.T === 8 && a14b.innRefuse, a14b);
  check('[7.1] 通緝檔城門選項：補罰金、塞錢（王法非重罪）、潛入、離開', JSON.stringify(a14b.opts) === '["g_fine","g_bribe","g_sneak","g_leave"]', a14b.opts);
  const e8 = await ev(page, 'reset(); return [20, 30, 49].map((w) => L.gateFine(w));');
  check('[E8] 入城罰金 W=20 → 8、W=30 → 18、W=49 → 48', JSON.stringify(e8) === '[8,18,48]', e8);

  // 驗收 15：消除
  const a15 = await ev(page, `const r = {};
    reset(); Object.assign(L.wantedOf('wang'), { w: 49, tier: 2 }); S.silver = 200; S.loc = 'huiyao'; G.enterHere(); S.t = at(0, 12); G.setTab('hy_board'); const T0 = K.townOf('huiyao').T; G.service('law_fine'); r.fine = [200 - S.silver, S.wanted.wang.w, Math.round(K.townOf('huiyao').T - T0)];
    reset(); Object.assign(L.wantedOf('wang'), { w: 65, tier: 3 }); S.silver = 500; S.black = { rep: 10 }; const wd = Math.floor((S.t - 300) / 1440); const f = L.fix('black'); r.black = [500 - S.silver, S.wanted.wang.w, S.law.favor, f.ok];
    L.daily(wd + 10); r.h10 = S.hostility.black || 0; L.daily(wd + 11); r.h11 = S.hostility.black || 0;
    reset(); Object.assign(L.wantedOf('wang'), { w: 49, tier: 2, charges: [{ id: 'assault' }] }); S.loc = 'huiyao'; const C = L.arrest('wang', {}); r.jail = [C.verdict, (C.pendEnd - C.t0) / 1440];
    let guard = 0; while (S.case && guard++ < 200) { L.wait('next'); K.commit(); } r.out = [S.case, S.wanted.wang.w, S.scene, S.hp > 0];
    return r;`);
  check('[驗收 15／8.1] 繳罰金 W=49 付 120、W→0，罰金進財庫', JSON.stringify(a15.fine) === '[120,0,120]', a15.fine);
  check('[驗收 15／8.4] 黑水疏通 W=65（rep 10–19）付 212、W→5、favor=1', JSON.stringify(a15.black) === '[212,5,1,true]', a15.black);
  check('[驗收 15] 第 10 個 wday 還沒毀約；第 11 個 wday 未辦髒活 hostility.black +30', a15.h10 === 0 && a15.h11 === 30, a15);
  check('[驗收 15／8.2] 坐牢 W=49 為 5 天、出獄 W=5（牢內活著出來）', a15.jail[0] === 'jail' && a15.jail[1] === 5 && a15.out[0] === null && a15.out[1] === 5 && a15.out[2] === 'town' && a15.out[3], a15);

  // 驗收 16、E7：衰減
  const a16 = await ev(page, `const r = {}; const wd = Math.floor((S.t - 300) / 1440) + 5;
    reset(); Object.assign(L.wantedOf('wang'), { w: 40, tier: 2 }); S.loc = 'qingwu'; L.daily(wd); r.out = S.wanted.wang.w; r.g = L.gmax('wang');
    reset(); Object.assign(L.wantedOf('wang'), { w: 40, tier: 2 }); S.loc = 'huiyao'; L.daily(wd); r.inside = S.wanted.wang.w;
    reset(); Object.assign(L.wantedOf('wang'), { w: 40, tier: 2 }); S.case = { stage: 'jail', pendEnd: 1e9 }; L.daily(wd); r.jailed = S.wanted.wang.w; S.case = null;
    reset(); Object.assign(L.wantedOf('wang'), { w: 49, tier: 2, felony: true }); S.loc = 'qingwu'; let d = 0; while (S.wanted.wang.w > 19) { L.daily(wd + ++d); } r.to19 = d; r.felony = S.wanted.wang.felony; while (S.wanted.wang.w > 0) { L.daily(wd + ++d); } r.to0 = d;
    return r;`);
  check('[驗收 16] 灰窯原 Gmax=2：離開管轄每 wday −1.5、留在內 −0.75；收押期間不衰減', a16.g === 2 && a16.out === 38.5 && a16.inside === 39.25 && a16.jailed === 40, a16);
  check('[E7] W=49 躲到 19 要 20 天（felony 清除），再到 0 共 33 天', a16.to19 === 20 && a16.felony === false && a16.to0 === 33, a16);

  // 驗收 17、E5：獵人
  await fresh(page, base);
  const a17 = await ev(page, `const r = {};
    reset(); r.p = [50, 64, 80].map((w) => Math.round(L.hunterP(w, false) * 10000) / 10000); r.wild = L.hunterP(50, true);
    reset(); Object.assign(L.wantedOf('wang'), { w: 49, tier: 2 }); r.tier2 = L.travelHook('huiyao', 'yizhan', G.travelPreview('yizhan'));
    reset(); Object.assign(L.wantedOf('wang'), { w: 50, tier: 3 }); S.prof.shuo.lv = 20; S.attr.kou = 10; S.loc = 'huiyao'; stub(0.01); const p = G.travelPreview('yizhan'); r.tier3 = L.travelHook('huiyao', 'yizhan', p); unstub();
    r.opts = S.event && S.event.dyn.opts.map((o) => o.k + ':' + o.note);
    const k0 = S.karma.k, w0 = S.wanted.wang.w; G.eventChoose('h_fight'); S.combat.enemies.forEach((e) => (e.hp = 1)); stub(0.01); while (S.combat) { S.hp = G.maxHp(); G.combatAction('attack'); } unstub();
    r.after = { w: S.wanted.wang.w === w0, k: S.karma.k === k0, wuqi: S.hostility.wuqi, dead: S.law.hunters.filter((h) => h.state === 'dead').length };
    return r;`);
  check('[驗收 17／E5] 每段行程遭遇率 W=50 → 0.3125、W=64 → 0.512、W=80 → 封頂 0.60；荒野 ×0.5', JSON.stringify(a17.p) === '[0.3125,0.512,0.6]' && near(a17.wild, 0.15625), a17.p);
  check('[驗收 17] tier < 3 不出現獵人', a17.tier2 === false, a17.tier2);
  // UI-D：談判、收買不再寫成功率；改用擲骰卡在成功率兩側（談判 0.21、收買 0.85）
  const a17p = await ev(page, `const H = D.LAW_STR.hunter, one = (k, v, win) => { reset(); Object.assign(L.wantedOf('wang'), { w: 50, tier: 3 }); S.prof.shuo.lv = 20; S.prof.shuo.xp = 0; S.attr.kou = 10; S.silver = 300; S.loc = 'huiyao'; stub(0.01); L.travelHook('huiyao', 'yizhan', G.travelPreview('yizhan')); unstub();
      const e = S.event; stub(v); G.eventChoose(k); unstub(); const r = e.result === win; S.event = null; S.combat = null; return r; };
    return [['h_talk', 0.21, H.talked], ['h_bribe', 0.85, H.bribed]].map(([k, p, win]) => [one(k, p - 0.003, win), one(k, p + 0.003, win)].join()).join('|');`);
  check('[E5] W=50、說服 20、口才 10：談判 21%；收買 63 兩', a17.tier3 === true && a17.opts.includes('h_bribe:63 兩') && a17p === 'true,false|true,false', { opts: a17.opts, p: a17p });
  check('[驗收 17] 殺賞金獵人：不加 W、不算殺良、hostility.wuqi +30', a17.after.w && a17.after.k && a17.after.wuqi === 30 && a17.after.dead === 1, a17.after);

  // 驗收 18、E4：賞金
  const a18 = await ev(page, `reset(); const r = { b: [20, 50, 80, 100].map((w) => L.BOUNTY(w)) };
    K.townOf('huiyao').T = 200; Object.assign(L.wantedOf('wang'), { w: 80, tier: 4, felony: true, charges: [{ id: 'kill_innocent' }] }); const C = L.arrest('wang', { by: 'hunter', at: 'huiyao' }); r.paid = C.bountyPaid; r.T = K.townOf('huiyao').T;
    return r;`);
  check('[E4] BOUNTY(20)=40、(50)=250、(80)=640、(100)=1000', JSON.stringify(a18.b) === '[40,250,640,1000]', a18.b);
  check('[驗收 18／E4] 財庫 200 時 W=80 賞金實付 min(640, 200)=200，T 不為負', a18.paid === 200 && a18.T === 0, a18);

  // 驗收 19：城內扒手
  await fresh(page, base);
  const a19 = await ev(page, `const r = {};
    reset(); S.silver = 60; K.townOf('huiyao').O = 30; stub(0.01); G.setTab('hy_inn'); r.a = 60 - S.silver; G.setTab(null); G.setTab('hy_market'); r.again = 60 - S.silver; unstub();
    reset(); S.silver = 20; S.law.pick = {}; K.townOf('huiyao').O = 30; stub(0.01); G.setTab(null); G.setTab('hy_inn'); r.cap = 20 - S.silver; unstub();
    reset(); S.silver = 60; K.townOf('huiyao').O = 55; stub(0.01); G.setTab(null); G.setTab('hy_inn'); r.o55 = 60 - S.silver; unstub();
    r.k = S.karma.k; r.w = Object.keys(S.wanted).length; return r;`);
  check('[驗收 19] O<35：每 wday 首次進店 0.05 被扒 10–20 兩；同 wday 第二次不判', a19.a === 10 && a19.again === 10, a19);
  check('[驗收 19] 損失 ≤ 身上銀兩 25%（20 兩 → 5）；O=55 不觸發；不影響 K、不加 W', a19.cap === 5 && a19.o55 === 0 && a19.k === 0 && a19.w === 0, a19);

  // ========== DEV-08 判決、待決、前線、撈人 ==========
  // 驗收 20：9 個案例
  const a20 = await ev(page, `const J = (p) => L.judge(p).J, V = (p) => L.judge(p).verdict; const c = [
    { tier: 'bad', nKill: 1, fight: true, sponsors: 0 },
    { tier: 'xiong', nKill: 2, sponsors: 0 }, { tier: 'xiong', nKill: 2, sponsors: 1 },
    { tier: 'bad', nKill: 1, noble: true, sponsors: 0 }, { tier: 'bad', nKill: 1, noble: true, sponsors: 0, surrender: true },
    { tier: 'xiong', nKill: 5, massacre: true, sponsors: 0 },
    { tier: 'bad', traffick: true, renluTier: 1, sponsors: 0 }, { tier: 'bad', traffick: true, renluTier: 2, captives: true, sponsors: 0 },
    { tier: 'xiong', traffick: true, renluTier: 3, sponsors: 1 }, { tier: 'xiong', traffick: true, renluTier: 4, sponsors: 1 }];
    return c.map((p) => [J(p), V(p)]);`);
  const want20 = [[2, 'front'], [7, 'death'], [3, 'front'], [5, 'death'], [2, 'front'], [11, 'death'], [4, 'front'], [5, 'death'], [5, 'death'], [6, 'death']];
  check('[驗收 20／E9] 9.3 表的案例（含「有 1 條撈人路 → 3」）J 與判決全部一致', JSON.stringify(a20) === JSON.stringify(want20), a20);

  // 驗收 21：noExit
  const a21 = await ev(page, `reset(); S.karma.k = -200; S.karma.tier = 'xiong'; S.silver = 0; S.t = at(2, 22); const w = L.wantedOf('wang'); for (let i = 0; i < 5; i++) L.addW('wang', 'kill_innocent', { quiet: true }); L.addW('wang', 'massacre', { quiet: true });
    const C = L.arrest('wang', {}); K.commit(); const r = { verdict: C.verdict, noExit: C.noExit, J: C.J, sponsors: C.sponsors.length };
    r.esc = L.escape(); r.bribe = L.bribeGuard(); r.parole = L.parole(); r.rescues = L.rescues(C).length; r.btns = Array.from(document.querySelectorAll('[data-testid^=law-]')).map((e) => e.getAttribute('data-testid'));
    reset(); S.karma.k = -60; S.karma.tier = 'bad'; for (let i = 0; i < 5; i++) L.addW('wang', 'kill_innocent', { quiet: true }); L.addW('wang', 'massacre', { quiet: true }); r.badNoExit = L.arrest('wang', {}).noExit;
    return r;`);
  check('[驗收 21] 兇名＋屠殺＋無撈人路＋死刑 → noExit', a21.verdict === 'death' && a21.noExit === true && a21.sponsors === 0, a21);
  check('[驗收 21] noExit 時越獄、買通、贖罪、撈人皆不可選（畫面也沒有按鈕）', !a21.esc && !a21.bribe && !a21.parole && a21.rescues === 0 && !a21.btns.includes('law-escape') && !a21.btns.includes('law-bribe') && !a21.btns.includes('law-parole'), a21);
  check('[驗收 21] 非兇名（惡名）同案不成立 noExit', a21.badNoExit === false, a21.badNoExit);

  // 驗收 22、23：待決 120 小時、預告、執行、牢飯、墓誌銘
  await fresh(page, base);
  const a22 = await ev(page, `reset(); S.karma.k = -120; S.karma.tier = 'xiong'; S.silver = 0; L.addW('wang', 'kill_innocent', { quiet: true }); L.addW('wang', 'kill_innocent', { quiet: true });
    const C = L.arrest('wang', {}); K.commit(); const r = { verdict: C.verdict, pend: (C.pendEnd - C.t0) / 60, t0: C.t0 };
    const notices = []; let n = 0, minFood = 100, jumps = 0;
    while (!S.dead && n++ < 400) { const before = S.t; document.querySelector('[data-testid=law-waitNext]').click(); if (S.t - before > 24 * 60) jumps++; minFood = Math.min(minFood, S.food); }
    S.log.forEach((l) => { const m = /距行刑還有 (\\d+) 小時/.exec(l.text); if (m) notices.push([+m[1], (C.pendEnd - l.t) / 60]); });
    r.notices = notices; r.dead = !!S.dead; r.cause = S.dead && S.dead.cause; r.ep = S.dead && S.dead.epitaph; r.execAt = S.dead ? (S.t - C.pendEnd) : null; r.jumps = jumps; r.minFood = minFood;
    return r;`);
  check('[驗收 22] 王法死刑待決 120 小時', a22.verdict === 'death' && a22.pend === 120, a22);
  check('[驗收 22] 預告在 24、6、1 小時各一則（等待不會跳過）', JSON.stringify(a22.notices.map((x) => x[0])) === '[24,6,1]' && a22.notices.every((x) => x[1] === x[0]) && a22.jumps === 0, a22.notices);
  check('[驗收 22] 執行在第一個 t ≥ pendEnd 的切片', a22.dead && a22.execAt === 0, a22.execAt);
  check('[驗收 22] 牢內餓不死（每天 08:00、18:00 牢飯；飽食最低仍 ≥20，不進飢餓警示）', a22.dead && a22.cause === '伏法' && a22.minFood >= 20, { minFood: a22.minFood, cause: a22.cause });
  check('[驗收 23] die("伏法")：epitaph.cause="伏法"、名字為玩家自取名（沈衡）、有墓', a22.ep && a22.ep.cause === '伏法' && a22.ep.name === '沈衡' && a22.ep.grave === true && a22.ep.karmaTier === 'xiong', a22.ep);

  // 驗收 24：退路各走通一條
  await fresh(page, base);
  const a24 = await ev(page, `const r = {}; const mk = (w, tier) => { reset(); S.karma.k = tier === 'xiong' ? -120 : 0; S.karma.tier = tier || 'normal'; S.silver = 2000; const x = L.wantedOf('wang'); L.addW('wang', 'kill_innocent', { quiet: true }); x.w = w; return L.arrest('wang', {}); };
    // 逃獄：黑夜才可試
    let C = mk(60); S.t = Math.max(S.t, C.t0); r.escDay = (S.t = at(5, 12), L.escape()); S.t = at(5, 22); stub(0.01); r.esc = L.escape(); unstub(); r.escW = [S.case, S.wanted.wang.w, S.wanted.wang.fugitive];
    C = mk(30); stub(0.01); r.bribeCost = L.guardBribeCost(C); r.bribe = L.bribeGuard(); unstub(); r.bribeW = [S.case, S.wanted.wang.w];
    C = mk(60); r.paroleCost = L.paroleCost(C); r.paroleNoEvidence = L.parole(); L.act('hold_tide', { seen: true }); r.parole = L.parole(); r.paroleState = [S.case.verdict, (S.case.pendEnd - S.t) / 1440, S.wanted.wang.felony, S.wanted.wang.w, 2000 - 700 === S.silver];
    C = mk(60); S.rep.dawn = 10; r.dawnOk = L.rescueOk('r_dawn', C); r.dawn = L.rescue('r_dawn'); r.dawnV = S.case.verdict;
    C = mk(60); S.black = { rep: 10 }; r.blackCost = L.rescueCost('r_black', C); r.black = L.rescue('r_black'); r.blackW = [S.case, S.wanted.wang.w, S.law.favor];
    S.black = { rep: 20 }; r.blackCost20 = L.rescueCost('r_black', { wcase: 60 });
    return r;`);
  check('[驗收 24] 逃獄：白天不行；黑夜成功 → 案卷作廢、W=max(60+20, 50)=80、成為逃犯', a24.escDay === false && a24.esc === true && a24.escW[0] === null && a24.escW[1] === 80 && a24.escW[2] === true, a24);
  check('[驗收 24／E10] 買通獄卒：W=30 → max(100, 45)=100 兩；成功同逃獄', a24.bribeCost === 100 && a24.bribe === true && a24.bribeW[0] === null && a24.bribeW[1] === 50, a24);
  check('[驗收 24／E10] 贖罪 W=60 付 700：沒有功過簿證據不行；有重善 → 改判坐牢 7 天、felony 清除、W=5', a24.paroleCost === 700 && a24.paroleNoEvidence === false && a24.parole === true && JSON.stringify(a24.paroleState) === '["jail",7,false,5,true]', a24);
  check('[驗收 24] 破曉撈人：死刑 → 押前線', a24.dawnOk && a24.dawn && a24.dawnV === 'front', a24);
  check('[驗收 24／E10] 黑水撈人：W=60 抽成 0.4×360=144（rep≥20 為 108）；判決作廢、W=max(W+20,50)、欠人情', a24.blackCost === 144 && a24.blackCost20 === 108 && a24.black && a24.blackW[0] === null && a24.blackW[1] === 80 && a24.blackW[2] === 1, a24);
  const e10 = await ev(page, 'reset(); return L.guardBribeCost({ wcase: 60 });');
  check('[E10] 買通獄卒 W=60 → max(100, 180)=180', e10 === 180, e10);

  // 驗收 25、33：押前線（含前線求生、放人後 W=0）
  await fresh(page, base);
  const a25 = await ev(page, `reset(); const r = {}; S.silver = 0; const eq0 = S.equip.main.base; const pack0 = JSON.stringify(S.pack);
    L.addW('wang', 'kill_innocent', { quiet: true }); S.wanted.wang.w = 40; const C = L.arrest('wang', {}); r.v = C.verdict; r.pend = (C.pendEnd - C.t0) / 60;
    let n = 0; while (!S.front && n++ < 100) { L.wait('next'); K.commit(); }
    const F = S.front; r.gear = [S.equip.main.base, S.equip.off.base, S.equip.chest.base, G.countItem('pot_hp'), S.equip.head]; r.stash = F.stash.equip.main.base === eq0; r.waves = F.waves.map((t) => [G.dayOf(t) - F.startDay + 1, G.fmtClock(t)]); r.days = F.days;
    r.noDrop = G.drag('slot:main', 'ground') === false && !!S.equip.main;
    const waves = []; n = 0;
    while (S.front && n++ < 400) {
      if (S.combat) { waves.push(S.combat.enemies.map((e) => e.id).join('+')); r.retreat = (G.combatAction('retreat'), !!S.combat); stub(0.01); S.combat.enemies.forEach((e) => (e.hp = 1)); while (S.combat) { S.hp = G.maxHp(); G.combatAction('attack'); } unstub(); G.lootDone(); continue; }
      L.wait('next'); K.commit();
    }
    r.waveList = waves; r.released = [S.front, S.case, S.wanted.wang.w, S.equip.main.base === eq0, JSON.stringify(S.pack) === pack0, S.scene];
    // 破曉改判 7 天（驗收 33）
    reset(); S.rep.dawn = 10; L.addW('wang', 'kill_innocent', { quiet: true }); S.wanted.wang.w = 40; const C2 = L.arrest('wang', {}); L.rescue('r_dawn'); n = 0; while (!S.front && n++ < 100) { L.wait('next'); K.commit(); }
    r.dawn = [S.front.days, S.front.waves.map((t) => G.dayOf(t) - S.front.startDay + 1), G.countItem('pot_hp')];
    // 前線死亡、逃離前線
    stub(0.99); n = 0; while (!S.combat && n++ < 100) { L.wait('next'); K.commit(); } unstub(); G._debug.die('窯屍的攻擊'); r.deathCause = S.dead && S.dead.cause;
    return r;`);
  check('[驗收 25] 王法前線：J<5 判押前線，待決 48 小時後押送', a25.v === 'front' && a25.pend === 48, a25);
  check('[驗收 25] 行囊封存、發制式裝備（短刃、木盾、皮甲、金創藥水 ×4）', JSON.stringify(a25.gear) === '["blade_short","buckler","leather",4,null]' && a25.stash, a25.gear);
  check('[驗收 25] 制式裝備不能丟（SPEC-03 2.1 第 10 條）', a25.noDrop, a25.noDrop);
  check('[驗收 25] 三波在第 3、6、9 天黃昏 17:00；10 天', JSON.stringify(a25.waves) === '[[3,"17:00"],[6,"17:00"],[9,"17:00"]]' && a25.days === 10, a25.waves);
  check('[驗收 25] 波 1 窯屍×2、波 2 遠征亡卒＋窯屍、波 3 紅霧妖＋遠征亡卒；不可撤退', JSON.stringify(a25.waveList) === '["corpse+corpse","soldier_dead+corpse","wraith+soldier_dead"]' && a25.retreat === true, a25.waveList);
  check('[驗收 24／25] 前線求生：期滿放人、還裝備與行囊、該管轄 W=0', a25.released[0] === null && a25.released[1] === null && a25.released[2] === 0 && a25.released[3] && a25.released[4] && a25.released[5] === 'town', a25.released);
  check('[驗收 33] 破曉改判：7 天、波在第 2、4、6 天，藥水一樣 ×4', JSON.stringify(a25.dawn) === '[7,[2,4,6],4]', a25.dawn);
  check('[驗收 25] 前線戰死：epitaph.cause="死於前線"', a25.deathCause === '死於前線', a25.deathCause);
  await fresh(page, base);
  const a25b = await ev(page, `reset(); L.addW('wang', 'kill_innocent', { quiet: true }); S.wanted.wang.w = 40; L.arrest('wang', {}); let n = 0; while (!S.front && n++ < 100) { L.wait('next'); K.commit(); }
    const r = { desert: L.desert(), deserter: S.law.deserter, w: S.wanted.wang.w }; S.t += 60; const C = L.arrest('wang', {}); r.v = C.verdict; return r;`);
  check('[驗收 25] 逃離前線＝臨陣脫逃：W=max(W+20,50)、再被捕判斬', a25b.desert && a25b.deserter && a25b.w === 60 && a25b.v === 'death', a25b);

  // 驗收 26：邪派撈人
  const a26 = await ev(page, `const ok = (id, rank, m) => L.evilRescueOk(id, rank, m); return {
    cult: ok('e_cult', 'formal', true), jiuyou: ok('e_jiuyou', 'formal', true), black: ok('e_black', 'core', true), qiqi: ok('e_qiqi', 'core', true), blackN: ok('e_black', 'formal', false),
    bone: [ok('e_bone', 'formal', true), ok('e_bone', 'core', true), ok('e_bone', 'formal', false)], gu: [ok('e_gu', 'formal', true), ok('e_gu', 'core', true)], beast: [ok('e_beast', 'formal', true), ok('e_beast', 'core', true)], mist: [ok('e_mist', 'formal', true), ok('e_mist', 'core', true)],
    corpse: [ok('e_corpse', 'core', true), ok('e_corpse', 'formal', false)], outer: ['e_cult', 'e_jiuyou', 'e_bone', 'e_gu'].map((id) => ok(id, 'outer', false)) };`);
  check('[驗收 26] 拜裂教、九幽殿正式成員屠村級可撈；黑水盟、窮奇寨屠村級不撈（一般重罪可）', a26.cult && a26.jiuyou && !a26.black && !a26.qiqi && a26.blackN, a26);
  check('[驗收 26] 換骨樓、蠱母堂、合獸門、飲霧宗屠村級要核心階（正式階一般重罪即撈）', JSON.stringify([a26.bone, a26.gu, a26.beast, a26.mist]) === '[[false,true,true],[false,true],[false,true],[false,true]]', a26);
  check('[驗收 26] 屍傀門屠村級不適用；外圍一律不撈', a26.corpse[0] === false && a26.corpse[1] === true && a26.outer.every((x) => !x), a26);

  // 驗收 27、E12：販人
  const a27 = await ev(page, `const r = {}; reset(); L.addW('wang', 'traffick', { quiet: true }); L.addW('wang', 'consort', { quiet: true }); r.w = S.wanted.wang.w; r.felony = S.wanted.wang.felony;
    reset(); S.karma.k = 0; [L.act('renlu_enter').dk, L.act('renlu_shift').dk, L.act('renlu_shift').dk, L.act('renlu_shift').dk]; r.ba = [S.karma.k, S.karma.tier];
    for (let i = 0; i < 4; i++) L.act('renlu_order', { n: 5 }); r.ya = S.karma.k;
    reset(); S.karma.k = 0; for (let i = 0; i < 4; i++) L.act('renlu_order', { n: 5 }); r.ya0 = [S.karma.k, S.karma.tier];
    reset(); S.karma.k = -32; S.karma.tier = 'bad'; S.renlu = { tier: 1 }; L.addW('wang', 'traffick', { quiet: true }); L.addW('wang', 'consort', { quiet: true }); S.black = { rep: 20 }; S.silver = 0; const C = L.arrest('wang', {}); r.case = [C.J, C.verdict]; r.blackNo = L.rescueOk('r_black', C);
    r.leader = L.judge({ tier: 'xiong', traffick: true, renluTier: 3, sponsors: 1 }); return r;`);
  check('[驗收 27] 把風當場抓：販人 30＋通邪 15＝W 45（重罪）', a27.w === 45 && a27.felony, a27);
  check('[驗收 27] 把風被抓（惡名、無人保）J=4 押前線；黑水不撈 renlu.tier≥1', a27.case[0] === 4 && a27.case[1] === 'front' && a27.blackNo === false, a27);
  check('[驗收 27] 掌帳＋派保 J=5 死刑（仍有撈人路）', a27.leader.J === 5 && a27.leader.verdict === 'death', a27.leader);
  check('[E12] 把風第一夜 −20＋3×(−4)＝−32（惡名）；押手 4 單×5 人＝−100（兇名）', a27.ba[0] === -32 && a27.ba[1] === 'bad' && a27.ya0[0] === -100 && a27.ya0[1] === 'xiong', a27);

  // 驗收 28、29：終融與墓誌銘
  const a28 = await ev(page, `reset(); L.addW('wang', 'kill_innocent', { quiet: true }); L.arrest('wang', {}); const had = !!S.case; L.setHunt(true); const r = { had, void: S.case === null, again: L.arrest('wang', {}), refused: (S.loc = 'yizhan', L.gate('huiyao'), S.event && S.event.dyn.opts.map((o) => o.k)) };
    r.ep = L.epitaph('遭獵'); reset(); S.renlu = { tier: 1 }; r.ep2 = L.epitaph('伏法'); reset(); S.karma.minK = -120; S.karma.k = -20; r.ep3 = L.epitaph('凍死'); reset(); S.karma.minK = -90; S.karma.k = 0; r.ep4 = L.epitaph('凍死'); return r;`);
  check('[驗收 28] 終融（S.hunt.on=true）：案卷作廢、不進判決；正派城門拒入', a28.had && a28.void && a28.again === null && JSON.stringify(a28.refused) === '["g_leave"]', a28);
  check('[驗收 29] grave：終融者、renlu.tier≥1 為 false', a28.ep.grave === false && a28.ep2.grave === false, a28);
  check('[驗收 29] 曾兇名（minK ≤ −100）且現 K≥−29 → repented=true；沒到兇名過 → false', a28.ep3.repented === true && a28.ep4.repented === false, a28);

  // 驗收 31（可自動驗的部分）：傷人不列重罪
  const a31 = await ev(page, `reset(); S.loc = 'huiyao'; L.act('assault', { seen: true, detected: true }); L.act('assault', { seen: true, detected: true }); const C = L.arrest('wang', {}); return { felony: C.felony, verdict: C.verdict, J: C.J };`);
  check('[驗收 31] 傷人不列重罪、不進判決 J（被捕走輕罪坐牢）', a31.felony === false && a31.verdict === 'jail' && a31.J === undefined, a31);

  // 驗收 34：長期委託逾期（K、W 不動；聲望罰另由 tests/e2e-dev05.js 驗）
  const a34 = await ev(page, `reset(); const k0 = JSON.stringify(S.karma); const r = L.act('longquest_expire', { seen: true }); return { dk: r.dk, dw: r.dw, same: JSON.stringify(S.karma) === k0, w: Object.keys(S.wanted).length };`);
  check('[驗收 34] longquest_expire：K 0、W 0，S.karma 不變', a34.dk === 0 && a34.dw === 0 && a34.same && a34.w === 0, a34);

  // ===== 已接上的實際玩法 =====
  await fresh(page, base);
  const wire = await ev(page, `const r = {};
    reset(); const W = S.world; W.tide = { town: 'huiyao', start: 3, end: 4, kills: 4, need: 4 }; G._debug.worldTick(5); r.tide = S.karma.k;
    reset(); W.tide = { town: 'huiyao', start: 3, end: 4, kills: 0, need: 4 }; G._debug.worldTick(5); r.tide0 = S.karma.k;
    reset(); S.loc = 'duyin'; G.enterHere(); const q = S.quests.find((x) => x.id === 'b_refugee'); q.status = 'active'; G._debug.addItem({ k: 'dogtag', n: 1 }); G.streetTalk('np_refugee'); G.questAct('b_refugee'); r.kin = S.karma.k;
    reset(); S.world.region.crew = 0.5; S.world.region.crewWiped = false; G._debug.banditKilled(); r.camp = S.karma.k;
    return r;`);
  check('[接線] 獸潮被擋下且期間殺過野獸＝擋下獸潮（重善 +12）；沒出力不算', wire.tide === 12 && wire.tide0 === 0, wire);
  check('[接線] 交付難民婦人「丈夫的軍牌」＝替遺屬找回軍牌（重善 +12）', wire.kin === 12, wire);
  check('[接線] 斷路幫據點被端＝剿匪（中善 1.5，常人當日上限 1.2 → +1.2）', wire.camp === 1.2, wire);

  // 拒捕戰鬥：殺守衛＝傷官（殺）重罪、W+40；戰死＝死於拒捕
  const res = await ev(page, `reset(); Object.assign(L.wantedOf('wang'), { w: 85, tier: 4, felony: true }); S.loc = 'yizhan'; L.gate('huiyao'); G.eventChoose('g_resist'); const n = S.combat.enemies.length;
    stub(0.01); S.combat.enemies.forEach((e) => (e.hp = 1)); const w0 = S.wanted.wang.w, k0 = S.karma.k; while (S.combat) { S.hp = G.maxHp(); G.combatAction('attack'); } unstub();
    const r = { n, dw: S.wanted.wang.w - w0, dk: S.karma.k - k0, charges: S.wanted.wang.charges.map((c) => c.id) }; G.lootDone(); r.scene = S.scene;
    reset(); Object.assign(L.wantedOf('wang'), { w: 85, tier: 4, felony: true }); L.gate('huiyao'); G.eventChoose('g_resist'); G._debug.die('巡邏兵的攻擊'); r.cause = S.dead && S.dead.cause; return r;`);
  check('[第 6、7.3 節] 拒捕：守衛 min(3, Geff+1)=2 名；擊倒＝殺守衛 −35×2、傷官（殺）重罪（W 封頂 100）', res.n === 2 && res.dk === -70 && res.charges.filter((c) => c === 'kill_officer').length === 2 && res.dw === 15, res);
  check('[7.3] 拒捕戰死：死因「死於拒捕」', res.cause === '死於拒捕', res.cause);

  // ===== 畫面與截圖 =====
  await fresh(page, base);
  const ui = (body) => ev(page, body + '; K.commit(); return true;');
  // 1. 善惡與通緝：左欄小牌＋總覽
  await ui(`reset(); S.karma.k = -45; S.karma.tier = 'bad'; S.karma.log = []; L.act('escort_done', { seen: true }); S.t = at(0, 14); L.act('kill_innocent', { seen: true, detected: true }); L.act('assault', { seen: false, detected: false }); S.loc = 'huiyao'; G.enterHere(); G.setOverlay('law')`);
  const s1 = await page.evaluate(() => ({ strip: document.querySelector('[data-testid=lawstrip]').textContent, k: document.querySelector('[data-testid=law-karma]').textContent, wang: document.querySelector('[data-testid=law-wanted-wang]').textContent }));
  check('[畫面] 左欄小牌與總覽顯示善惡段「惡名」與「王法 嫌疑」，含升檔預兆（約 12 小時後升通緝）', s1.strip.startsWith('惡名') && /升通緝12時/.test(s1.strip) && s1.k === '惡名' && /嫌疑/.test(s1.wang) && /約 12 小時後升為「通緝」/.test(s1.wang), s1);
  await shot(page, 'devlaw-01-karma-wanted-panel.png');
  // 2. 升檔預兆：通緝檔、告示（懸賞令寫名字與賞金）
  await ui(`G.setOverlay(null); G._debug.passTime(12); G.setOverlay('law')`);
  const s2 = await page.evaluate(() => ({ strip: document.querySelector('[data-testid=lawstrip]').textContent, poster: (document.querySelector('[data-testid=law-poster-wang]') || {}).textContent, log: Array.from(document.querySelectorAll('.olog div, [data-testid=log] div')).map((e) => e.textContent).join('|') }));
  check('[畫面] 12 小時後升到通緝：告示寫玩家名字、罪名與 BOUNTY(40)＝160 兩；日誌有預兆', /沈衡/.test(s2.poster || '') && /殺良/.test(s2.poster || '') && /160 兩/.test(s2.poster || '') && s2.strip === '惡名王法通緝' && /告示榜上出現了你的名字/.test(s2.log), s2);
  await shot(page, 'devlaw-02-tier-omen-poster.png');
  // 3. 盤查選項
  await ui(`G.setOverlay(null); reset(); S.prof.shuo.lv = 20; S.t = at(1, 12); S.loc = 'huiyao'; L.openCheck('huiyao', 'wang', [{ id: 'smuggle', ctx: { q_excess: 10 } }])`);
  check('[畫面] 盤查事件顯示五個選項', (await page.$$('[data-testid^=ev-c_]')).length === 5);
  await shot(page, 'devlaw-03-checkpoint-options.png');
  // 4. 城門被擋（重犯）
  await ui(`reset(); Object.assign(L.wantedOf('wang'), { w: 60, tier: 3 }); S.loc = 'yizhan'; S.t = at(1, 12); L.gate('huiyao')`);
  check('[畫面] 城門拒入：潛入／自首／離開', (await page.$$('[data-testid^=ev-g_]')).length === 3);
  await shot(page, 'devlaw-04-gate-blocked.png');
  // 5. 判決書與待決
  await ui(`reset(); S.karma.k = -60; S.karma.tier = 'bad'; S.rep.dawn = 12; S.silver = 2000; S.t = at(1, 21); S.loc = 'huiyao'; L.act('kill_innocent', { seen: true, detected: true, noble: true }); L.act('kill_innocent', { seen: true, detected: true }); S.wanted.wang.noble = true; const C = L.arrest('wang', {}); G._debug.passTime(11); C.visitors = L.rescues(C)`);
  check('[畫面] 判決書：名字、罪名、J、判決、執行時刻與倒數', !!(await page.$('[data-testid=verdict-j]')) && /沈衡/.test(await page.textContent('[data-testid=verdict-title]')) && /倒數/.test(await page.textContent('[data-testid=countdown]')));
  await shot(page, 'devlaw-05-verdict-pending.png');
  // 6. 押前線
  await ui(`reset(); L.addW('wang', 'kill_innocent', { quiet: true }); S.wanted.wang.w = 40; L.arrest('wang', {}); let n = 0; while (!S.front && n++ < 100) L.wait('next')`);
  check('[畫面] 前線：第 N／10 天、下一波', /前線第 1／10 天/.test(await page.textContent('[data-testid=front-day]')));
  await shot(page, 'devlaw-06-front.png');
  // 7. 建築內：窯神廟銷過、鎮衙繳罰金／自首（總覽上方）
  await ui(`G.setOverlay(null); reset(); S.karma.k = -40; S.karma.tier = 'bad'; S.karma.heavy = 0; Object.assign(L.wantedOf('wang'), { w: 30, tier: 2, charges: [{ id: 'assault' }] }); S.t = at(2, 10); S.loc = 'huiyao'; G.enterHere(); G.setTab('hy_board'); G.setOverlay('law')`);
  check('[畫面] 鎮衙：繳罰金 45 兩、自首', /45 兩/.test(await page.textContent('[data-testid=law-law_fine]')) && !!(await page.$('[data-testid=law-law_surr]')));
  await shot(page, 'devlaw-07-yamen-actions.png');
  // 8. DEV-BAL2：撿骨師的棚子「借宿」——兇名＋重犯也能點；點下去睡到早上（截圖另存 docs/evidence/shots-devbal2-1129/）
  await ui(`G.setOverlay(null); reset(); S.karma.k = -150; S.karma.tier = 'xiong'; Object.assign(L.wantedOf('wang'), { w: 200, tier: 4, felony: true }); S.t = at(3, 21); S.loc = 'shigu'; G.enterHere(); G.setTab('sg_tent'); S.silver = 30; S.fat = 75; S.cold = 55; S.hp = 35; window.SHL_BP.go('stay')`); // DEV-UI2-f：借宿在住宿子頁
  const lg = await page.evaluate(() => { const b = document.querySelector('[data-testid=svc-lodge]'), n = document.querySelector('[data-testid=lodge-note]'); const r = b && b.getBoundingClientRect(), t = b && b.lastElementChild.getBoundingClientRect();
    return { has: !!b, text: b ? b.textContent : '', note: n ? n.textContent : '', dis: b ? b.classList.contains('dis') : null, fits: !!(r && t && t.right <= r.right + 0.5) }; });
  check('[畫面][DEV-BAL2] 撿骨師的棚子有「借宿」：6 兩、睡到幾點，效果寫在下方說明；字不超出按鈕框；兇名＋重犯可點', lg.has && !lg.dis && lg.fits && /借宿/.test(lg.text) && /6 兩/.test(lg.text) && /睡到/.test(lg.text) && /寒意歸 0/.test(lg.note) && /生命 \+30/.test(lg.note), lg);
  await audit(page, 'devbal2-01-bone-lodge');
  if (WANT_SHOTS) { const d = path.join(ROOT, 'docs/evidence/shots-devbal2-1129'); fs.mkdirSync(d, { recursive: true }); await page.screenshot({ path: path.join(d, 'devbal2-01-bone-lodge.png'), clip: { x: 0, y: 0, width: 1280, height: 720 } }); console.log('SHOT  docs/evidence/shots-devbal2-1129/devbal2-01-bone-lodge.png'); }
  await page.click('[data-testid=svc-lodge]'); await page.waitForTimeout(100);
  const lg2 = await ev(page, `return { silver: S.silver, fat: S.fat, cold: S.cold, hp: S.hp, clock: G.fmtClock(S.t), log: document.querySelector('[data-testid=log]').textContent };`);
  check('[畫面][DEV-BAL2] 點「借宿」：銀兩 30→24、疲累 0、寒意 0、生命 35→65、睡到 08:00，日誌寫撿骨師', lg2.silver === 24 && lg2.fat === 0 && lg2.cold === 0 && lg2.hp === 65 && lg2.clock === '08:00' && /撿骨師/.test(lg2.log), lg2);
  if (WANT_SHOTS) { await page.waitForTimeout(150); await page.screenshot({ path: path.join(ROOT, 'docs/evidence/shots-devbal2-1129/devbal2-02-bone-lodge-morning.png'), clip: { x: 0, y: 0, width: 1280, height: 720 } }); console.log('SHOT  docs/evidence/shots-devbal2-1129/devbal2-02-bone-lodge-morning.png'); }

  check('console 0 error', consoleErrors.length === 0, consoleErrors.slice(0, 5));
  await browser.close(); srv.close();
  const pass = results.filter((r) => r.ok).length;
  console.log('\n結果：' + pass + '/' + results.length + ' PASS' + (pass === results.length ? '' : '，' + (results.length - pass) + ' FAIL'));
  process.exit(pass === results.length ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(2); });
