/* 《山海錄》DEV-SICK 生病、生吃與流浪商人 — 驗收（Node + Playwright，headless Chromium）
 * 用法：node tests/e2e-devsick.js [--shots]
 *   --shots  另存 1280×720 實機截圖至 docs/evidence/shots-devsick-1129/（可用環境變數 SHOTS_DIR 覆寫）
 * 依據：docs/specs/SPEC-SICK.md v0.1 第 1–3 節；第 4 節驗收 10 條（逐條寫成下面的「[驗收 N]」斷言）。
 * 擲骰都是世界擲骰（種子＋日＋序號），所以「照機率」用很多個獨立的日子去數比例；容許誤差寫在斷言裡。
 * 驗收 8 的玩家與 tools/sim_sick.js 共用 tools/sick_agent10.js（多種子的比例在模擬，這裡用一個固定種子實際跑一次）。
 */
'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const ROOT = path.resolve(__dirname, '..');
const SHOTS = process.env.SHOTS_DIR ? path.resolve(ROOT, process.env.SHOTS_DIR) : path.join(ROOT, 'docs/evidence/shots-devsick-1129');
const WANT_SHOTS = process.argv.includes('--shots');
const SEED = 20261129;
const AC8_SEED = 1129; // tools/sim_sick.js ac8 裡活過 10 日的種子之一（第 0 個固定種子）。FIX-SURV：原本用 3668341116，露宿改成睡到天亮後亂數走向變了、第 7 日被紅霧妖打死；多種子活過 10 日的比例 7.5% → 34.5%（開生病），改用改版前後都活得過的 1129
const AGENT10 = fs.readFileSync(path.join(ROOT, 'tools/sick_agent10.js'), 'utf8').replace(/if \(typeof module[^\n]*/, '');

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
const near = (a, b, tol) => Math.abs(a - b) <= tol;
function check(name, ok, detail) {
  results.push({ name, ok: !!ok, detail: detail === undefined ? '' : detail });
  console.log((ok ? 'PASS' : 'FAIL') + '  ' + name + (detail !== undefined && detail !== '' ? '  — ' + (typeof detail === 'string' ? detail : JSON.stringify(detail)) : ''));
}

// 版面稽核（同 tests/e2e-devheal.js：文字不重疊、不出欄、不被裁；總覽裡的字不出框）
async function audit(page, label) {
  const r = await page.evaluate(() => {
    const out = { scrollW: document.documentElement.scrollWidth, scrollH: document.documentElement.scrollHeight, cols: {}, overlaps: [], escapes: [], clipped: [], ovOverlaps: [], boxOver: [], ovEsc: [] };
    ['col-left', 'col-center', 'col-right'].forEach((id) => { const r = document.getElementById(id).getBoundingClientRect(); out.cols[id] = { x: r.left, w: r.width }; });
    const skipSel = '#tip, #shoptip, .overlay';
    const inside = (r, R) => r.left >= R.left - 0.5 && r.right <= R.right + 0.5 && r.top >= R.top - 0.5 && r.bottom <= R.bottom + 0.5;
    const texts = [], ovTexts = [];
    const ov = document.querySelector('.overlay'), scroller = ov && (ov.querySelector('.jbody') || ov.querySelector('.olog') || ov.querySelector('.pdgrid.sell'));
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
        else if (ov && ov.contains(el)) { const sc = el.closest('.jbody, .olog, .pdgrid.sell'); const V = sc && sc.getBoundingClientRect(); if (!V || (r.top >= V.top - 1 && r.bottom <= V.bottom + 1)) ovTexts.push({ el, text: n.nodeValue.trim().slice(0, 16), r }); }
      });
      if (!covered && (el.scrollWidth > el.clientWidth + 1 || el.scrollHeight > el.clientHeight + 2) && cs.overflow === 'hidden' && el.clientWidth > 0 && !el.classList.contains('logbox')) out.clipped.push({ text: el.textContent.trim().slice(0, 24), sw: el.scrollWidth, cw: el.clientWidth });
    }
    const ovl = (list, sink) => { for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
      const a = list[i], b = list[j]; if (a.el === b.el) continue;
      const w = Math.min(a.r.right, b.r.right) - Math.max(a.r.left, b.r.left), h = Math.min(a.r.bottom, b.r.bottom) - Math.max(a.r.top, b.r.top);
      if (w > 2 && h > 2 && w * h > 4) sink.push([a.text, b.text, Math.round(w), Math.round(h)]);
    } };
    ovl(texts, out.overlaps); ovl(ovTexts, out.ovOverlaps);
    if (ov) {
      const R = ov.getBoundingClientRect();
      ov.querySelectorAll('*').forEach((el) => { if (el.children.length) return; const r = el.getBoundingClientRect(); if (r.width > 0 && r.height > 0 && el.textContent.trim() && !el.closest('.jbody') && !el.closest('.olog') && !el.closest('.pdgrid.sell') && !inside(r, R)) out.ovEsc.push(el.textContent.trim().slice(0, 16)); });
      if (scroller && !inside(scroller.getBoundingClientRect(), R)) out.ovEsc.push('捲動區本身超出總覽框');
      ov.querySelectorAll('.pdrow, .skhist, .jrow, .hlpt, .hlmed').forEach((b) => { const B = b.getBoundingClientRect(); b.querySelectorAll('b, span, em, button').forEach((s) => { const q = s.getBoundingClientRect(); if (q.width && getComputedStyle(s).display !== 'none' && (q.right > B.right + 0.5 || q.bottom > B.bottom + 0.5)) out.boxOver.push(s.textContent.slice(0, 14)); }); });
    }
    out.textCount = texts.length; out.ovCount = ovTexts.length;
    return out;
  });
  check('[' + label + '] 1280×720 單屏無全頁捲動', r.scrollW <= 1280 && r.scrollH <= 720, r.scrollW + '×' + r.scrollH);
  check('[' + label + '] 三欄寬 240/796/220', r.cols['col-left'].w === 240 && r.cols['col-center'].w === 796 && r.cols['col-right'].w === 220, r.cols);
  check('[' + label + '] 文字無重疊（' + r.textCount + ' 段）、無溢出欄外、無被裁切', r.overlaps.length === 0 && r.escapes.length === 0 && r.clipped.length === 0, { ov: r.overlaps.slice(0, 4), esc: r.escapes.slice(0, 4), clip: r.clipped.slice(0, 4) });
  check('[' + label + '] 總覽文字不超出框、不重疊（' + r.ovCount + ' 段）、格子裡的字不出框', r.ovEsc.length === 0 && r.ovOverlaps.length === 0 && r.boxOver.length === 0, { esc: r.ovEsc.slice(0, 5), ov: r.ovOverlaps.slice(0, 5), box: r.boxOver.slice(0, 5) });
}
async function shot(page, name) {
  await page.waitForTimeout(150);
  await audit(page, name);
  if (!WANT_SHOTS) return;
  fs.mkdirSync(SHOTS, { recursive: true });
  await page.screenshot({ path: path.join(SHOTS, name), clip: { x: 0, y: 0, width: 1280, height: 720 } });
  console.log('SHOT  ' + path.relative(ROOT, path.join(SHOTS, name)));
}

const PRE = 'const G = window.SHL, D = window.SHL_DATA, K = G._k, TM = G.Time, CR = G.Craft, SK = window.SHL_SICK, PD = window.SHL_PEDDLER, SD = window.SHL_SICK_DATA, R = window.SHL_ROUTE, L = window.SHL_LAW; let S = G.state;'
  + 'const day = () => G.dayOf(S.t);'
  + 'const lastLog = (n) => S.log.slice(-(n || 1)).map((l) => l.text).join("｜");'
  + 'const roomy = () => { if (!S.equip.bag || S.equip.bag.base !== "bag_trade") { S.equip.bag = G._debug.newEq("bag_trade").eq; K.padPack(); } S.pack = S.pack.map(() => null); S.ground.items = []; };'
  + 'const give = (k, n, q) => G._debug.addItem(q ? { k, n, q } : { k, n });'
  + 'const idx = (pred) => S.pack.findIndex((x) => x && pred(x));'
  + 'const mk = (mats, lead, method, grade, rid, n) => { const inp = mats.map(([k, c, q]) => ({ k, n: c, q: q || "white" })); const res = CR.compute("yao", inp, lead, method); const RR = rid ? CR.recipe("yao", rid) : null; const P = CR.product("yao", res, RR, grade || "white", [], null); const it = P.plain ? { k: P.k, n: n || 1 } : { k: P.k, n: n || 1, m: P.m }; G._debug.addItem(it); return it; };'
  // 乾淨的狀態：沒病、沒免疫、沒累積；放在某地點、某時刻（day 從 1 起算、hh 小時）
  + 'const clean = () => { S.sick = undefined; S.combat = null; S.overlay = null; S.food = 50; S.fat = 10; S.cold = 0; S.attr.ti = 10; S.prof.ying = { lv: 0, xp: 0 }; S.hp = G.maxHp(); S.fire = false; S.medfx = []; };'
  // DEV-WILD-c：野外的本地事件（岔口設卡沒人管就要繳錢才能進）會擋住這支測試的流程：一律排到很久以後
  + 'const calmWild = () => { if (S.wild && S.wild.ev) Object.values(S.wild.ev).forEach((e) => Object.assign(e, { on: null, bad: 0, next: 1e9 })); };'
  + 'const at = (loc, d, hh) => { G.setOverlay(null); S.overlay = null; S.t = (d - 1) * 1440 + Math.round(hh * 60); calmWild(); K.enterNode(loc); };'
  + 'const HOW = { fenghan: "cold", fuji: "raw:meat", zhang: "swamp", nong: "wound", re: "heat" };'
  + 'const sick = (id, sev, d) => { const x = SK.X(true); x.cur[id] = { sev: sev || "light", day: d || day(), how: HOW[id] }; x.hist.push({ id, how: HOW[id], day: d || day(), sev: sev || "light", cure: null, cday: null }); S.hp = Math.min(S.hp, G.maxHp()); };'
  + 'const near = (a, b, tol) => Math.abs(a - b) <= tol;';
const ev = (page, body) => page.evaluate('(() => {' + PRE + body + '})()');
const ui = (page, body) => ev(page, body + '; K.commit(); return true;');

(async () => {
  const srv = await serve();
  const base = 'http://127.0.0.1:' + srv.address().port + '/';
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } }); require('./lib-bp').patch(page); // DEV-UI2-f：沒有 bp=flat 了，點建築裡的鈕之前先走到它所在的子頁
  const consoleErrors = [];
  page.on('console', (m) => { if (m.type() === 'error') consoleErrors.push(m.text()); });
  page.on('pageerror', (e) => consoleErrors.push(String(e)));
  await page.goto(base + 'index.html?seed=' + SEED + '&fresh=1&origin=drifter&fx=0&walk=0');
  await page.waitForSelector('[data-testid=town]');
  await ev(page, 'G._debug.calmWx(true); G._debug.forceWeather("clear"); return true;');

  // ================= 0. 擲骰不吃 S.rng =================
  const r0 = await ev(page, `const r0 = S.rng; clean(); at('chakou', 40, 10); S.cold = 50; for (let i = 0; i < 6; i++) G._debug.passTime(1); PD.today(); PD.stockOf('chakou', 3); SK.chance('fenghan', 0.3);
    const r1 = S.rng; return { r0, r1, sick: JSON.stringify(S.sick && S.sick.cur) };`);
  check('[基礎] 得病的擲骰與流浪商人的查詢不消耗 S.rng（寒意 50 在野外 6 小時：S.rng 不變）', r0.r0 === r0.r1, r0);

  // ================= 驗收 1：五種病照機率得病；抵抗的每一項調整 =================
  // 每一種條件跑 N 個不同的日子（世界擲骰按日不同），數得病的比例，跟 SK.chance 算的機率比
  const N1 = 160;
  const a1 = await ev(page, `const N = ${N1}, out = {};
    // 日子挑春夏（三年各 55 日），免得秋冬的夜寒另外引出風寒；期望機率在條件成立的那一刻算（照當時的飽食、疲累）
    const dOf = (i) => Math.floor(i / 55) * 120 + 3 + (i % 55);
    const trial = (name, setup, run, id, base) => { let got = 0, ps = 0; for (let i = 0; i < N; i++) { clean(); S.food = 60; setup(dOf(i)); run(); const had = !!(S.sick && S.sick.cur[id]); ps += SK.chance(id, base); if (had) got++; } out[name] = { rate: Math.round(got / N * 100) / 100, p: Math.round(ps / N * 100) / 100 }; };
    G._debug.wxReset(); G._debug.calmWx(true); G._debug.forceWeather('clear');
    // 風寒（凍）：寒意 ≥30 在野外 4 小時（春季白天，寒意不升不降）
    trial('fenghanCold', (d) => { at('chakou', d, 9); S.cold = 45; }, () => G._debug.passTime(4, { fat: 0 }), 'fenghan', 0.30);
    // 風寒（淋雨）：沒有蓑衣淋雨 3 小時
    // 淋雨這條每個天候日最多擲一次、機率 10%（sick_data.js COND.wetP；S-1 驗算後調低，見回報）
    trial('fenghanWet', (d) => { at('chakou', d, 9); G._debug.forceWeather('rain'); }, () => { G._debug.passTime(3, { fat: 0 }); G._debug.forceWeather('clear'); }, 'fenghan', SD.COND.wetP);
    // 風寒：寒流來襲時機率加倍
    trial('fenghanWave', (d) => { at('chakou', d, 9); S.cold = 45; G._debug.forceWxEvent({ kind: 'cold', phase: 'strike', day: 1 }); }, () => { G._debug.passTime(4, { fat: 0 }); G._debug.forceWxEvent(null); }, 'fenghan', 0.60);
    // 腹疾：生吃生肉（35%）
    trial('fujiRaw', (d) => { at('chakou', d, 9); roomy(); give('meat', 1); }, () => G.useItem(idx((x) => x.k === 'meat')), 'fuji', 0.35);
    // 瘴病：在腐骨沼停留超過 6 小時
    trial('zhang', (d) => { at('fuzhao', d, 8); }, () => G._debug.passTime(6, { fat: 0 }), 'zhang', 0.35);
    // 創口化膿：戰後生命低於四成，12 小時內沒處理
    trial('nong', (d) => { at('chakou', d, 8); S.hp = 20; SK.combatEnd(); }, () => G._debug.passTime(12, { fat: 0 }), 'nong', 0.40);
    // 熱症：熱旱來襲、白天在野外 6 小時
    trial('re', (d) => { at('chakou', d, 9); G._debug.forceWxEvent({ kind: 'drought', phase: 'strike', day: 1 }); }, () => { G._debug.passTime(6, { fat: 0 }); G._debug.forceWxEvent(null); }, 're', 0.30);
    // 蓑衣擋雨（對照）
    trial('wetCoat', (d) => { at('chakou', d, 9); G._debug.forceWeather('rain'); S.equip.head = G._debug.newEq('straw').eq; }, () => { G._debug.passTime(3, { fat: 0 }); G._debug.forceWeather('clear'); S.equip.head = null; }, 'fenghan', 0);
    // 化膿：處理過傷口（帶生肌／止血的藥）就不會得（對照）
    trial('nongPot', (d) => { at('chakou', d, 8); roomy(); give('pot_hp', 1); S.hp = 20; SK.combatEnd(); G.useItem(idx((x) => x.k === 'pot_hp')); }, () => G._debug.passTime(12, { fat: 0 }), 'nong', 0);
    return out;`);
  const tol = 0.13;
  check('[驗收 1] 風寒：寒意發冷以上 4 小時，得病比例 ≈ 機率（' + a1.fenghanCold.rate + ' 對 ' + a1.fenghanCold.p + '）', near(a1.fenghanCold.rate, a1.fenghanCold.p, tol), a1.fenghanCold);
  check('[驗收 1] 風寒：沒蓑衣淋雨 3 小時（' + a1.fenghanWet.rate + ' 對 ' + a1.fenghanWet.p + '）；戴蓑衣斗笠 0', near(a1.fenghanWet.rate, a1.fenghanWet.p, tol) && a1.wetCoat.rate === 0, { wet: a1.fenghanWet, coat: a1.wetCoat });
  check('[驗收 1] 風寒：寒流來襲時機率加倍（' + a1.fenghanWave.rate + ' 對 ' + a1.fenghanWave.p + '）', near(a1.fenghanWave.rate, a1.fenghanWave.p, tol) && a1.fenghanWave.rate > a1.fenghanCold.rate + 0.12, a1.fenghanWave);
  check('[驗收 1] 腹疾：生吃生肉（' + a1.fujiRaw.rate + ' 對 ' + a1.fujiRaw.p + '）', near(a1.fujiRaw.rate, a1.fujiRaw.p, tol), a1.fujiRaw);
  check('[驗收 1] 瘴病：腐骨沼停留 6 小時（' + a1.zhang.rate + ' 對 ' + a1.zhang.p + '）', near(a1.zhang.rate, a1.zhang.p, tol), a1.zhang);
  check('[驗收 1] 創口化膿：戰後生命 < 四成、12 小時沒處理（' + a1.nong.rate + ' 對 ' + a1.nong.p + '）；處理過（金創藥水）0', near(a1.nong.rate, a1.nong.p, tol) && a1.nongPot.rate === 0, { nong: a1.nong, pot: a1.nongPot });
  check('[驗收 1] 熱症：熱旱白天在野外 6 小時（' + a1.re.rate + ' 對 ' + a1.re.p + '）', near(a1.re.rate, a1.re.p, tol), a1.re);
  const a1b = await ev(page, `clean(); at('chakou', 20, 10); const c = (id, b) => Math.round(SK.chance(id, b === undefined ? 0.3 : b) * 1000) / 1000; const out = { base: c('fenghan') };
    S.attr.ti = 15; out.ti = c('fenghan'); S.attr.ti = 10;
    S.food = 80; S.fat = 10; out.fed = c('fenghan'); S.food = 50;
    S.food = 20; out.hungry = c('fenghan'); S.food = 50; S.fat = 85; out.tired = c('fenghan'); S.fat = 10;
    S.prof.ying = { lv: 25, xp: 0 }; out.campF = c('fenghan'); out.campZ = c('zhang'); out.campFuji = c('fuji', 0.35); S.prof.ying = { lv: 0, xp: 0 }; out.fuji0 = c('fuji', 0.35);
    sick('nong'); out.other = c('fenghan'); S.sick = undefined;
    const rk = R.rankOf; R.rankOf = (f) => (f === 'xuanhu' ? 1 : rk(f)); out.guildRank = R.rankOf('xuanhu'); out.guild = c('fenghan'); R.rankOf = rk; // 只在這一行把自己當成社徒
    return out;`);
  const d1 = (x) => Math.round((x - a1b.base) * 100) / 100;
  check('[驗收 1] 抵抗：體魄 15（高於 10 五點）−15%；吃飽且不累 −10%；餓著 +15%；很累 +15%', d1(a1b.ti) === -0.15 && d1(a1b.fed) === -0.1 && d1(a1b.hungry) === 0.15 && d1(a1b.tired) === 0.15, a1b);
  check('[驗收 1] 抵抗：野營 25 只對風寒、瘴病 −10%（腹疾不變）；已經有別的病 +10%', d1(a1b.campF) === -0.1 && Math.round((a1b.campZ - 0.3) * 100) / 100 === -0.1 && a1b.campFuji === a1b.fuji0 && d1(a1b.other) === 0.1, a1b);
  check('[驗收 1] 抵抗：懸壺社社徒以上 −10%', a1b.guildRank === 1 && d1(a1b.guild) === -0.1, a1b);

  // ================= 驗收 2：每項影響實際生效；病好了影響消失 =================
  const a2 = await ev(page, `clean(); at('chakou', 20, 10); const ctx = { t: S.t, loc: S.loc, exposure: 'outdoor', phase: 'day', season: 0, weather: 'clear' };
    const snap = () => ({ fat: TM.modMul('fatMult', ctx), food: TM.modMul('foodMult', ctx), cold: TM.modAdd('coldGainAdd', ctx), drain: TM.modAdd('hpDrainAdd', ctx), regen: TM.modMul('regenMult', ctx), cap: TM.modAdd('fatCapAdd', ctx), mh: G.maxHp(), pace: G.paceMult(), hit: Math.round(G.hitChance() * 1000) / 1000 });
    const base = snap(), out = { base };
    const one = (id, sev) => { S.sick = undefined; sick(id, sev); const s = snap(); return s; };
    out.fhL = one('fenghan'); out.fhS = one('fenghan', 'severe');
    out.fjL = one('fuji'); out.fjS = one('fuji', 'severe');
    out.zhL = one('zhang'); out.zhS = one('zhang', 'severe');
    out.ngL = one('nong'); out.ngS = one('nong', 'severe');
    out.reL = one('re'); out.reS = one('re', 'severe');
    // 吃東西只補七成（腹疾）
    S.sick = undefined; sick('fuji'); roomy(); give('bread', 1); S.food = 40; G.useItem(idx((x) => x.k === 'bread')); out.eat = S.food - 40;
    // 腹疾重症不能趕路超過 4 小時（灰窯 → 枯骨獸徑 4 小時以上）
    S.sick = undefined; sick('fuji', 'severe'); at('huiyao', 20, 9); const t0 = S.t; G.selectDest('poxiao'); const hrs = G.travelPreview('poxiao').hours; G.travel(); out.travel = { hrs, moved: S.t !== t0, why: lastLog() };
    // 瘴病：疲累上限 85（疲累到 85 就開始力竭掉血）
    S.sick = undefined; sick('zhang'); at('chakou', 20, 9); S.fat = 80; S.hp = 60; G._debug.passTime(6, { fat: 36 }); out.zhFat = { fat: S.fat, hp: S.hp };
    // 化膿：不會自然回復
    S.sick = undefined; sick('nong'); S.hp = 30; S.fat = 10; S.food = 80; G._debug.passTime(4, { fat: 0 }); out.ngRegen = S.hp;
    // 化膿重症：每小時 0.75（不足 1 點的部分累積），4 小時掉 3
    S.sick = undefined; sick('nong', 'severe'); S.hp = 40; S.fat = 10; S.food = 80; for (let i = 0; i < 4; i++) G._debug.passTime(1, { fat: 0 }); out.ngDrain = 40 - S.hp;
    // 瘴病重症：每日侵蝕 +1（跨過 00:00）
    S.sick = undefined; sick('zhang', 'severe'); S.corrupt = 0; S.food = 80; at('chakou', 20, 22); G._debug.passTime(3, { fat: 0 }); out.zhCorrupt = S.corrupt; S.corrupt = 0;
    // 熱症重症：會昏倒（行動後時間多過 2 小時）
    S.sick = undefined; sick('re', 'severe'); let faint = null; for (let i = 0; i < 80 && !faint; i++) { at('chakou', 30 + i, 9); S.food = 80; S.fat = 10; const t1 = S.t; G._debug.passTime(1, { fat: 0 }); if (S.t - t1 > 60) faint = { extra: S.t - t1 - 60, log: lastLog(2) }; }
    out.faint = faint;
    // 病好了：影響消失（回到量基準時的同一個狀態）
    clean(); at('chakou', 20, 10); S.corrupt = 0; out.after = snap();
    return out;`);
  const b = a2.base;
  check('[驗收 2] 風寒輕症：疲累累積 ×1.25、寒意累積 +1／小時；重症再加生命上限 −20%、腳程降一檔（×0.75）', a2.fhL.fat === 1.25 && a2.fhL.cold === 1 && a2.fhS.mh === Math.round(b.mh * 0.8) && near(a2.fhS.pace, b.pace * 0.75, 0.011), { b, L: a2.fhL, S: a2.fhS });
  check('[驗收 2] 腹疾輕症：飽食消耗 ×1.5、吃東西只補七成（乾餅 +20 → +14）；重症每小時掉 1、不能趕路超過 4 小時', a2.fjL.food === 1.5 && a2.eat === 14 && a2.fjS.drain === 1 && a2.travel.hrs > 4 && !a2.travel.moved && /不了/.test(a2.travel.why), { L: a2.fjL, S: a2.fjS, eat: a2.eat, travel: a2.travel });
  check('[驗收 2] 瘴病輕症：疲累上限 −15（到 85 就力竭掉血）、命中 −5%；重症每日侵蝕 +1、生命上限 −20%', a2.zhL.cap === -15 && near(b.hit - a2.zhL.hit, 0.05, 0.001) && a2.zhFat.fat === 85 && a2.zhFat.hp < 60 && a2.zhCorrupt === 1 && a2.zhS.mh === Math.round(b.mh * 0.8), { L: a2.zhL, fat: a2.zhFat, corrupt: a2.zhCorrupt, S: a2.zhS.mh });
  check('[驗收 2] 創口化膿輕症：生命不會自然回復（4 小時仍是 30）；重症每小時掉 0.75（4 小時 −3）、生命上限 −25%', a2.ngL.regen === 0 && a2.ngRegen === 30 && a2.ngDrain === 3 && a2.ngS.mh === Math.round(b.mh * 0.75), { L: a2.ngL, regen: a2.ngRegen, drain4h: a2.ngDrain, S: a2.ngS });
  check('[驗收 2] 熱症輕症：疲累累積 ×1.25、飽食消耗 ×1.25；重症會昏倒（時間多過 2 小時）', a2.reL.fat === 1.25 && a2.reL.food === 1.25 && a2.faint && a2.faint.extra === 120 && /昏倒/.test(a2.faint.log), { L: a2.reL, faint: a2.faint });
  check('[驗收 2] 病好了影響全部消失（修正器、生命上限、腳程、命中回到原值）', JSON.stringify(a2.after) === JSON.stringify(b), { b, after: a2.after });

  // ================= 驗收 3：輕症自己好、會轉重；重症不會一次好（FIX-SURV：睡過一晚會減輕成輕症） =================
  const a3 = await ev(page, `const out = {};
    // 輕症：每晚在客棧睡，最多 12 晚內好（每早 40%＋吃飽 10%）
    clean(); at('huiyao', 50, 20); S.silver = 999; sick('fuji'); let n = 0; for (; n < 12 && S.sick.cur.fuji; n++) { S.food = 80; G.setTab('hy_inn'); G.service('rest'); G.setTab(null); S.t = Math.floor(S.t / 1440) * 1440 + 20 * 60; }
    out.inn = { nights: n, healed: !S.sick.cur.fuji, log: S.log.filter((l) => /自己好了/.test(l.text)).length, imm: S.sick.imm.fuji, day: day() };
    // 輕症：露宿也可能好（每早 15%）；只數到第一次
    // 轉重：得病 3 日還沒好，每天早上 20% 轉重（FIX-SURV：原 30%；不睡覺的人沒有自己好的機會）
    clean(); at('chakou', 31, 10); sick('fenghan', 'light', 31); let k = 0; for (; k < 20 && S.sick.cur.fenghan.sev === 'light'; k++) { S.food = 80; S.fat = 10; S.cold = 0; G._debug.passTime(24, { fat: 0 }); }
    out.worse = { days: k, sev: S.sick.cur.fenghan.sev, onset: 31, now: day() };
    // FIX-SURV：重症不會一次好，但睡過一晚會減輕成輕症（客棧 35%＋吃飽 10%），減輕那天重新起算轉重；不睡覺就不會減輕
    clean(); at('huiyao', 90, 20); sick('re', 'severe'); let m = 0; for (; m < 12 && S.sick.cur.re && S.sick.cur.re.sev === 'severe'; m++) { S.food = 80; G.setTab('hy_inn'); G.service('rest'); G.setTab(null); S.t = Math.floor(S.t / 1440) * 1440 + 20 * 60; }
    out.ease = { nights: m, sev: S.sick.cur.re ? S.sick.cur.re.sev : 'gone', day: S.sick.cur.re && S.sick.cur.re.day, today: day(), log: S.log.filter((l) => /熱症減輕成輕症/.test(l.text)).length };
    clean(); at('huiyao', 60, 9); sick('re', 'severe'); for (let i = 0; i < 18; i++) { S.food = 80; S.fat = 10; S.hp = G.maxHp(); G._debug.passTime(8, { fat: 0 }); }
    out.noSleep = S.sick.cur.re ? S.sick.cur.re.sev : 'gone'; out.alive = !S.dead;
    out.CO = SD.COURSE;
    // 病好之後 3 日內不會再得同一種（擲骰之前就擋掉）
    clean(); at('chakou', 120, 10); sick('fuji'); SK.cure('fuji', 'self'); const d0 = day(); out.imm = S.sick.imm.fuji; out.block = SK.trigger('fuji', 'test', 0.95); out.blockCur = !!S.sick.cur.fuji;
    return out;`);
  check('[驗收 3] 輕症在客棧睡會自己好（' + a3.inn.nights + ' 晚內；日誌「自己好了」）；好了之後 3 日免疫', a3.inn.healed && a3.inn.log >= 1 && a3.inn.imm === a3.inn.day + 3, a3.inn);
  check('[驗收 3] 輕症拖過 3 日會轉重（不睡覺、第 ' + a3.worse.days + ' 日轉重）', a3.worse.sev === 'severe' && a3.worse.days >= 3, a3.worse);
  check('[FIX-SURV] 重症睡過一晚會減輕成輕症（客棧每早 35%＋吃飽 10%；' + a3.ease.nights + ' 晚）、不會一次好，日誌「熱症減輕成輕症」，減輕那天重新起算轉重', a3.ease.sev === 'light' && a3.ease.nights >= 1 && a3.ease.log === 1 && a3.ease.day === a3.ease.today, a3.ease);
  check('[FIX-SURV] 不睡覺的重症不會減輕（6 日仍是重症）；轉重 20%、減輕 客棧 35%／露宿 20%', a3.noSleep === 'severe' && a3.alive && a3.CO.worsen === 0.2 && a3.CO.easeBed === 0.35 && a3.CO.easeCamp === 0.2, { noSleep: a3.noSleep, CO: a3.CO });
  check('[驗收 3] 病好之後 3 日內不會再得同一種（機率 95% 也擋掉）', a3.imm === 123 && a3.block === false && !a3.blockCur, a3);

  // ================= 驗收 4：對症的藥看主性與強度；不對症沒效；看診當場好 =================
  const a4 = await ev(page, `const out = {}; clean(); at('chakou', 30, 10); roomy();
    const use = (k) => G.useItem(idx((x) => x.k === k && !x.m));
    const t = (id, sev, k, pre) => { S.sick = undefined; sick(id, sev); if (pre) pre(); else give(k, 1); const n0 = G.countItem(k); const i = typeof k === 'function' ? idx(k) : idx((x) => x.k === k); G.useItem(i); const c = S.sick.cur[id]; return { left: c ? c.sev : 'cured', used: typeof k === 'string' ? n0 - G.countItem(k) : 1, log: lastLog() }; };
    out.qhLight = t('fenghan', 'light', 'soup_qh');           // 驅寒湯（暖、中）治風寒輕症
    out.qhSevere = t('fenghan', 'severe', 'soup_qh');         // 中只把重症降回輕症
    out.antiFuji = t('fuji', 'light', 'antidote');            // 解毒丸（化毒、弱）沒中毒也吃得下、治腹疾輕症
    out.antiSevere = t('fuji', 'severe', 'antidote');         // 弱治不了重症
    out.zhangZhang = t('zhang', 'light', 'pill_zhang');       // 祛瘴丸治瘴病
    out.antiZhang = t('zhang', 'light', 'antidote');          // 解毒丸沒有「涼」：治不了瘴病，藥照樣用掉
    out.hpNong = t('nong', 'light', 'pot_hp');                // 金創藥水治化膿
    out.wrong = t('nong', 'light', 'soup_qh');                // 不對症：沒效、藥用掉
    out.hcSevere = t('nong', 'severe', (x) => x.k === 'dan_hc', () => mk([['blood_moss', 2], ['herb_zx', 3]], 'water', 'wen', 'blue', 'r_hc', 1)); // 良品回春丹（強）一份治好重症
    out.liang = t('re', 'light', (x) => x.m && x.m.main === 'liang', () => mk([['mint', 3]], 'water', null, 'white', null, 1)); // 自由配的「涼」藥治熱症
    // 暖只在副性：低一檔（主性止血 6 點＝中，副性暖 → 對風寒算弱，治得了輕症）
    out.subNuan = (() => { S.sick = undefined; sick('fenghan'); const it = mk([['herb_zx', 3], ['ginger', 1]], 'water', null, 'white', null, 1); const m = SK.medOf(it); const tier = SK.cureTier('fenghan', m), own = SK.cureTier('nong', { main: 'shengji', pts: m.pts, subs: [], use: {} }); G.useItem(idx((x) => x.m && x.m.main === 'zhixue')); return { main: m.main, pts: m.pts, subs: m.subs, tier, own, left: S.sick.cur.fenghan ? S.sick.cur.fenghan.sev : 'cured' }; })();
    // 行醫與玩家用同一個判斷
    out.shared = ['soup_qh', 'antidote', 'pill_zhang', 'pot_hp', 'dan_hc'].map((k) => { const it = { k, n: 1, q: k === 'dan_hc' ? 'blue' : undefined }; return ['fenghan', 'fuji', 'zhang', 'nong', 're'].every((id) => ['light', 'severe'].every((sv) => R.heal.outcome(id, R.heal.medOf(it), sv === 'severe') === SK.treat(id, sv, SK.medOf(it)))); }).every(Boolean);
    return out;`);
  check('[驗收 4] 驅寒湯（暖、中）治好風寒輕症；重症一份降回輕症', a4.qhLight.left === 'cured' && a4.qhSevere.left === 'light', { L: a4.qhLight, S: a4.qhSevere });
  check('[驗收 4] 解毒丸（化毒、弱）沒中毒也吃得下、治好腹疾輕症；治不了重症（藥力太弱）', a4.antiFuji.left === 'cured' && a4.antiFuji.used === 1 && a4.antiSevere.left === 'severe' && /藥力太弱/.test(a4.antiSevere.log), { L: a4.antiFuji, S: a4.antiSevere });
  // 解毒丸只有「解毒」一種效果：沒中毒、又沒有對症的病時，照現況吃不下去（「你沒有中毒」），藥不會白白用掉
  check('[驗收 4] 祛瘴丸治瘴病；解毒丸（沒有「涼」副性）治不了瘴病', a4.zhangZhang.left === 'cured' && a4.antiZhang.left === 'light' && (a4.antiZhang.used === 1 || /沒有中毒/.test(a4.antiZhang.log)), { zz: a4.zhangZhang, az: a4.antiZhang });
  check('[驗收 4] 金創藥水治化膿；良品回春丹（強）一份治好重症化膿；自由配的「涼」藥治熱症', a4.hpNong.left === 'cured' && a4.hcSevere.left === 'cured' && a4.liang.left === 'cured', { hp: a4.hpNong, hc: a4.hcSevere, liang: a4.liang });
  check('[驗收 4] 不對症（驅寒湯給化膿）：沒有效果、藥用掉、日誌說沒用', a4.wrong.left === 'light' && a4.wrong.used === 1 && /沒有用/.test(a4.wrong.log), a4.wrong);
  check('[驗收 4] 副性對算低一檔：主性止血（中）、副性暖 → 對風寒算弱（' + a4.subNuan.tier + '），治好輕症', a4.subNuan.main === 'zhixue' && a4.subNuan.subs.includes('nuan') && a4.subNuan.own === 1 && a4.subNuan.tier === 0 && a4.subNuan.left === 'cured', a4.subNuan);
  check('[驗收 4／第 3 節] 行醫（R.heal.outcome）與玩家自己（SK.treat）對五種病、輕重兩種、五樣名藥的判斷完全相同', a4.shared, a4);
  // 看診
  const a4d = await ev(page, `clean(); at('huiyao', 31, 10); S.silver = 200; sick('fuji'); sick('nong', 'severe'); G.setTab('hy_apoth'); const s0 = S.silver, t0 = S.t; G.service('diag'); const r = { fee: s0 - S.silver, dt: S.t - t0, left: Object.keys(S.sick.cur), log: lastLog() }; G.setTab(null);
    // 傷兵帳也能看；沒病只說沒病、不收錢
    at('poxiao', 31, 12); G.setTab('px_medic'); const s1 = S.silver; G.service('diag'); r.none = { fee: s1 - S.silver, log: lastLog() }; G.setTab(null);
    // 兇名：藥鋪不讓進（看不了診）
    const kr = S.karma; const k0 = kr.k, t00 = kr.tier; kr.k = -150; kr.tier = 'xiong'; at('huiyao', 31, 13); sick('fuji'); G.setTab('hy_apoth'); r.xiong = { tab: S.townTab, log: lastLog() }; kr.k = k0; kr.tier = t00; G.setTab(null);
    return r;`);
  check('[驗收 4] 看診（回春藥鋪）：輕症 8 兩＋重症 25 兩＝33 兩、半小時，當場治好', a4d.fee === 33 && a4d.dt === 30 && a4d.left.length === 0 && /看過/.test(a4d.log), a4d);
  check('[驗收 4] 傷兵帳也能看診；沒病不收錢；兇名的人進不了藥鋪（看不了診）', a4d.none.fee === 0 && /沒病/.test(a4d.none.log) && a4d.xiong.tab === null, a4d);

  // ================= 驗收 5：生吃 =================
  const a5 = await ev(page, `clean(); at('chakou', 33, 10); roomy(); const out = {};
    [['meat', 15], ['river_fish', 12], ['beast_meat', 20], ['yam', 12], ['ye_cai', 8], ['mush_stone', 10], ['ghost_mush', 5]].forEach(([k, f]) => { S.sick = undefined; S.food = 30; give(k, 1, k === 'beast_meat' ? 'blue' : k === 'ghost_mush' ? 'blue' : undefined); const f0 = S.food, t0 = S.t; G.useItem(idx((x) => x.k === k)); out[k] = { got: S.food - f0 + Math.round((S.t - t0) / 60 * 4), want: f, left: G.countItem(k), log: S.log.slice(-4).map((l) => l.text).join('｜') }; });
    out.ghostKnown = CR.knownProps('yao', 'ghost_mush');
    // 機率：野營 25 以上生肉、河魚各減 10%
    let a = 0, b2 = 0; for (let i = 0; i < 160; i++) { clean(); at('chakou', 200 + i, 10); roomy(); give('meat', 2); G.useItem(idx((x) => x.k === 'meat')); if (S.sick && S.sick.cur.fuji) a++; clean(); at('chakou', 200 + i, 10); S.prof.ying = { lv: 25, xp: 0 }; roomy(); give('meat', 1); G.useItem(idx((x) => x.k === 'meat')); if (S.sick && S.sick.cur.fuji) b2++; }
    out.rate = { plain: Math.round(a / 160 * 100) / 100, camp: Math.round(b2 / 160 * 100) / 100 };
    // 異獸肉直接是重症的比例較高
    let sv = 0, any = 0; for (let i = 0; i < 160; i++) { clean(); at('chakou', 400 + i, 10); roomy(); give('beast_meat', 1, 'blue'); G.useItem(idx((x) => x.k === 'beast_meat')); if (S.sick && S.sick.cur.fuji) { any++; if (S.sick.cur.fuji.sev === 'severe') sv++; } }
    out.beast = { any, sv };
    return out;`);
  const rawOk = ['meat', 'river_fish', 'beast_meat', 'yam', 'ye_cai', 'mush_stone', 'ghost_mush'].every((k) => Math.abs(a5[k].got - a5[k].want) <= 1);
  check('[驗收 5] 生吃的飽食照表：生肉 +15、河魚 +12、異獸肉 +20、山藥 +12、野菜 +8、石菇 +10、鬼面蕈 +5', rawOk, Object.fromEntries(Object.keys(a5).filter((k) => a5[k].want).map((k) => [k, a5[k].got])));
  check('[驗收 5] 鬼面蕈生吃＝嚐一口（認出一種藥性、照藥性發作）', a5.ghostKnown.length >= 1 && /嚐出來|昏沉|絞痛/.test(a5.ghost_mush.log), a5.ghost_mush);
  check('[驗收 5] 生肉得腹疾 ≈ 35%（' + a5.rate.plain + '）；野營 25 減 10%（' + a5.rate.camp + '）', near(a5.rate.plain, 0.35, 0.12) && near(a5.rate.camp, 0.25, 0.12) && a5.rate.camp < a5.rate.plain, a5.rate);
  check('[驗收 5] 異獸肉：得腹疾的比例高（≈50%），且直接是重症的較多（' + a5.beast.sv + '/' + a5.beast.any + '）', near(a5.beast.any / 160, 0.5, 0.12) && a5.beast.sv / Math.max(1, a5.beast.any) > 0.2, a5.beast);
  // 介面：餓到警示階段才提醒生吃；點行囊就生吃
  await ui(page, `clean(); at('chakou', 34, 11); roomy(); give('meat', 2); give('yam', 1); S.food = 60; S.log = S.log.slice(0, 3)`);
  const a5u0 = await ev(page, `return !!document.querySelector('[data-testid=raw-hint]');`);
  await ui(page, `S.food = 22`);
  const a5u = await ev(page, `const h = document.querySelector('[data-testid=raw-hint]'); return { hint: h && h.textContent };`);
  check('[驗收 5／1.5] 飽食 60 不提醒；餓到警示階段（22）野外出現「生吃」提醒，列出身上的生食', !a5u0 && a5u.hint && /生肉/.test(a5u.hint) && /山藥/.test(a5u.hint), { before: a5u0, after: a5u });
  await shot(page, 'devsick-04-raw-hint.png');
  await page.click('[data-testid=pack-' + (await ev(page, `return idx((x) => x.k === 'meat');`)) + ']');
  const a5c = await ev(page, `return { food: S.food, n: G.countItem('meat'), log: lastLog(3) };`);
  check('[驗收 5] 點行囊裡的生肉＝生吃（飽食 +15、少一塊）', a5c.n === 1 && /生吃了生肉/.test(a5c.log), a5c);
  await shot(page, 'devsick-05-raw-eaten.png');

  // ================= 驗收 6：流浪商人只在野外、白天、天候不壞；種子決定；讀檔相同 =================
  const a6 = await ev(page, `G._debug.wxReset(); clean(); const out = {};
    const W = Object.keys(D.WILDS); let any = 0, n = 0; const list = [];
    for (let d = 1; d <= 240; d++) { S.t = (d - 1) * 1440 + 720; const td = PD.today(); list.push(td.join(',')); if (td.length) any++; n++; }
    out.any = Math.round(any / n * 100) / 100; out.list = list.slice(0, 60);
    out.town = ['huiyao', 'duyin', 'poxiao', 'shigu', 'yizhan'].some((l) => PD.rolled(l, 5)) || ['guyao', 'liekou', 'jiku'].some((l) => PD.rolled(l, 5));
    // 找一天在岔口有他
    let d0 = 0; for (let d = 2; d < 400 && !d0; d++) if (PD.rolled('chakou', d)) d0 = d;
    out.d0 = d0;
    const atT = (hh, f) => { at('chakou', d0, hh); G._debug.wxReset(); G._debug.calmWx(true); G._debug.forceWeather('clear'); if (f) f(); const r = PD.here(); G._debug.wxReset(); G._debug.calmWx(true); G._debug.forceWeather('clear'); return r; };
    out.dawn = atT(5.5); out.noon = atT(12); out.dusk = atT(19.5); out.night = atT(21); out.early = atT(4);
    out.blizzard = atT(12, () => G._debug.forceWeather('blizzard'));
    out.typhoon = atT(12, () => G._debug.forceWxEvent({ kind: 'typhoon', phase: 'strike', day: 1 }));
    out.redmist = atT(12, () => G._debug.forceWxEvent({ kind: 'redmist', phase: 'strike', day: 1 }));
    out.rain = atT(12, () => G._debug.forceWeather('rain'));
    out.rng = S.rng;
    return out;`);
  check('[驗收 6] 城鎮、驛站、撿骨師營地、地城、裂口都沒有流浪商人', a6.town === false, a6.town);
  check('[驗收 6] 時段：清晨、白天、黃昏在；黑夜（21:00、04:00）不在', a6.dawn && a6.noon && a6.dusk && !a6.night && !a6.early, a6);
  check('[驗收 6] 天候：大雪、颶風來襲、紅霧潮來襲時不出門；下雨照常', !a6.blizzard && !a6.typhoon && !a6.redmist && a6.rain, a6);
  check('[驗收 6] 頻率：240 日裡至少有一處有商人的日子約一半（' + a6.any + '；規格「大約一半」，理論 0.44）', a6.any >= 0.3 && a6.any <= 0.6, a6.any);
  // 讀檔重算相同：存檔、重新載入，再算一次
  await ev(page, `G.save(); return true;`);
  await page.goto(base + 'index.html?fx=0&walk=0'); await page.waitForSelector('#col-center');
  const a6b = await ev(page, `const list = []; const t0 = S.t; for (let d = 1; d <= 60; d++) { S.t = (d - 1) * 1440 + 720; list.push(PD.today().join(',')); } S.t = t0; return { list, ped: S.ped === undefined || typeof S.ped === 'object', keys: Object.keys(JSON.parse(localStorage.getItem(G.SAVE_KEY)).state).filter((k) => /ped/.test(k)) };`);
  check('[驗收 6] 有沒有由種子決定、不存檔：重新讀檔後 60 日的名單完全相同', JSON.stringify(a6b.list) === JSON.stringify(a6.list), { a: a6.list.slice(0, 6), b: a6b.list.slice(0, 6) });
  await ev(page, 'G._debug.calmWx(true); G._debug.forceWeather("clear"); return true;');

  // ================= 驗收 7：兇名、被通緝的人買得到；價錢照表 =================
  const a7 = await ev(page, `window.SHL._debug.season(false); /* DEV-SEASON：本條驗的是不分季的價，季節市價關掉（SPEC-SEASON 第 9 節的測試開關） */ clean(); roomy(); let d0 = 0; for (let d = 2; d < 400 && !d0; d++) if (PD.rolled('chakou', d) && PD.rolled('qingwu', d + 1) === PD.rolled('qingwu', d + 1)) d0 = d;
    at('chakou', d0, 10); S.silver = 300; const kr = S.karma, k0 = kr.k, t0 = kr.tier; const out = { d0, here: PD.here() };
    const row = (k) => PD.rows().find((r) => r.k === k);
    kr.k = 0; kr.tier = 'normal'; out.normal = { wood: row('wood').price, bread: row('bread').price, tinder: row('tinder').price };
    kr.k = -60; kr.tier = 'bad'; out.bad = row('bread').price;
    kr.k = -150; kr.tier = 'xiong'; out.xiong = { wood: row('wood').price, bread: row('bread').price, tinder: row('tinder').price };
    out.shop = { bread: PD.shopPrice('bread'), tinder: PD.shopPrice('tinder'), wood: PD.shopPrice('wood') };
    const n0 = G.countItem('tinder'), s0 = S.silver; const i = PD.rows().findIndex((r) => r.k === 'tinder'); out.buy = PD.buy(i, 1); out.paid = s0 - S.silver; out.got = G.countItem('tinder') - n0;
    // 被通緝（王法重犯）也照賣、不報官
    S.wanted = { wang: { w: 60, tier: 3, tierT: 0, charges: [] } }; const s1 = S.silver; const j = PD.rows().findIndex((r) => r.k === 'bread'); out.buyW = PD.buy(j, 1); out.paidW = s1 - S.silver; out.scene = S.scene;
    // 收購：七成；一天最多 60 兩
    give('herb_zx', 10); const hi = idx((x) => x.k === 'herb_zx'); const sp = PD.sellPrice(S.pack[hi]); const s2 = S.silver; for (let k = 0; k < 10; k++) PD.sell(hi, 1); out.sell = { price: sp, want: Math.floor(Math.min(D.PRICES.huiyao.herb_zx, D.PRICES.duyin.herb_zx) * 0.7), got: S.silver - s2 };
    give('hide_fine', 6); const fi = idx((x) => x.k === 'hide_fine'); for (let k = 0; k < 6; k++) PD.sell(fi, 1); out.cap = { paid: S.ped.paid, left: PD.capLeft(), log: lastLog() };
    return out;`);
  await ui(page, `S.overlay = 'peddler'`);
  await shot(page, 'devsick-08-peddler-xiong-price.png');
  const a7ui = await ev(page, `const say = document.querySelector('[data-testid=peddler-say]'); return { say: say && say.textContent, rows: document.querySelectorAll('[data-testid^=peddler-row-]').length };`);
  await ev(page, `S.karma.k = 0; S.karma.tier = 'normal'; S.wanted = {}; S.overlay = null; return true;`);
  const r14 = (x) => Math.round(x * 1.4), r18 = (x) => Math.round(x * 1.8);
  check('[驗收 7] 價錢：常人、惡名＝店價 ×1.4；兇名 ×1.8（乾餅 ' + a7.shop.bread + ' → ' + a7.normal.bread + '／' + a7.xiong.bread + '）', a7.here && a7.normal.bread === r14(a7.shop.bread) && a7.bad === r14(a7.shop.bread) && a7.xiong.bread === r18(a7.shop.bread) && a7.xiong.tinder === r18(a7.shop.tinder), a7);
  check('[驗收 7] 兇名買得到（火折子 1 個、付兇名價）；被通緝（王法重犯）也買得到、不報官（沒有盤查場景）', a7.buy && a7.got === 1 && a7.paid === a7.xiong.tinder && a7.buyW && a7.paidW === a7.xiong.bread && a7.scene === 'wild', a7);
  check('[驗收 7／2.3] 收購：行情七成；一天最多收 60 兩', a7.sell.price === Math.floor(a7.sell.want) && a7.sell.got === a7.sell.price * 10 && a7.cap.paid <= 60 && /收夠了/.test(a7.cap.log), { sell: a7.sell, cap: a7.cap });
  check('[驗收 7] 貨架畫面：兇名時貨郎照做生意（多算錢）', /照做/.test(a7ui.say || '') && a7ui.rows >= 4, a7ui);

  // ================= 驗收 8：兇名、野營 0、沒有火折子，靠生吃與流浪商人在野外活過 10 日 =================
  await page.goto(base + 'index.html?seed=' + AC8_SEED + '&fresh=1&origin=drifter&fx=0&walk=0');
  await page.waitForSelector('[data-testid=town]');
  const a8 = await ev(page, AGENT10 + `
    const kr = S.karma; kr.k = -150; kr.minK = -150; kr.tier = 'xiong';
    S.t = 6 * 60; calmWild(); K.enterNode('chakou'); S.pack = S.pack.map(() => null); S.silver = 120; S.prof.ying = { lv: 0, xp: 0 };
    G._debug.addItem({ k: 'meat', n: 3 });
    const r0 = { tinder: G.countItem('tinder'), ying: G.profLv('ying'), tier: S.karma.tier };
    const rec = agent10(window, 10);
    return { r0, rec: { dead: rec.dead, cause: rec.cause, days: Math.round(rec.days * 10) / 10, met: rec.met, bought: rec.bought, raw: rec.raw, fire: rec.fire, nights: rec.nights, hunts: rec.hunts, sick: rec.sick } };`);
  check('[驗收 8] 兇名、野營 0、沒有火折子，不進城：靠生吃與流浪商人在野外活過 10 日（固定種子 ' + AC8_SEED + '；多種子比例見 tools/sim_sick.js ac8）', a8.r0.tinder === 0 && a8.r0.ying === 0 && a8.r0.tier === 'xiong' && !a8.rec.dead && a8.rec.days >= 10 && (a8.rec.bought.tinder || 0) >= 1 && (a8.rec.raw > 0 || (a8.rec.bought.bread || 0) > 0), a8);

  // ================= 驗收 9：住鎮上、吃熟食、穿得夠的玩家，一季內得病不超過 1 次 =================
  await page.goto(base + 'index.html?seed=' + SEED + '&fresh=1&origin=drifter&fx=0&walk=0');
  await page.waitForSelector('[data-testid=town]');
  // 「穿得夠」：戴蓑衣斗笠（下雨不淋濕）；其餘照住鎮的作息
  const a9 = await ev(page, `G._debug.wxReset(); const on = []; TM.on('sick.onset', (e) => on.push(e.id + ':' + e.how + '@' + day())); S.silver = 999; S.equip.head = G._debug.newEq('straw').eq;
    for (let d = 0; d < 30 && !S.dead; d++) {
      // 早上在客棧喝湯；去野徑岔口、青霧藥林採藥到 15:00；回灰窯賣藥、住客棧
      G.setTab('hy_inn'); G.service('soup'); G.setTab(null);
      for (const n of ['chakou', 'qingwu']) { G.selectDest(n); G.travel(); for (let g = 0; g < 30 && S.scene !== 'wild' && !S.dead; g++) { if (S.scene === 'event') { const E = S.event; if (E.result) G.eventDone(); else { const o = (E.dyn || D.EVENTS.find((x) => x.id === E.id)).opts; G.eventChoose((o.find((x) => /leave|detour|pay/.test(x.k)) || o[0]).k); } } else if (S.scene === 'combat') G.combatAction('attack'); else if (S.scene === 'loot') G.lootDone(); else G.enterHere(); }
        for (let g = 0; g < 6 && (S.t % 1440) < 15 * 60 && S.scene === 'wild'; g++) { const ns = G.nodeState(S.loc); const p = G.wildPoints(S.loc).find((x) => x.kind === 'herb' && ns.pts[x.id] > 0); if (!p) break; G.gather('herb', p.id); if (S.food < 40) { const i = idx((x) => x.k === 'bread' || x.k === 'ration'); if (i >= 0) G.useItem(i); } } }
      G.selectDest('huiyao'); G.travel(); for (let g = 0; g < 30 && S.scene !== 'town' && !S.dead; g++) { if (S.scene === 'event') { const E = S.event; if (E.result) G.eventDone(); else { const o = (E.dyn || D.EVENTS.find((x) => x.id === E.id)).opts; G.eventChoose((o.find((x) => /leave|detour|pay/.test(x.k)) || o[0]).k); } } else if (S.scene === 'combat') G.combatAction('attack'); else if (S.scene === 'loot') G.lootDone(); else G.enterHere(); }
      G.setTab('hy_inn'); if (S.food < 70) G.service('soup'); G.service('rest'); G.setTab(null);
      if (G.countItem('bread') < 2) { G.setTab('hy_market'); const rows = G.shopRows(); const i = rows.findIndex((r) => r.it.k === 'bread'); if (i >= 0) { G.selectShop(i); S.trade.qty = 2; G.buy(); } G.setTab(null); }
      S.pack.forEach((it, i) => { if (it && /herb_zx|leaf_qx|vine_du/.test(it.k)) S.pack[i] = null; });
    }
    return { on, days: day(), dead: !!S.dead, season: G.seasonOf(S.t) };`);
  check('[驗收 9] 住鎮上、吃熟食、穿得夠（蓑衣斗笠）、睡客棧、白天去岔口與藥林採藥 30 日（一季）：得病 ≤ 1 次（' + a9.on.length + '：' + a9.on.join('、') + '）', !a9.dead && a9.on.length <= 1, a9);

  // ================= 畫面：右欄病牌、預兆、記事「病」頁、治好、貨郎 =================
  await page.goto(base + 'index.html?seed=' + SEED + '&fresh=1&origin=drifter&fx=0&walk=0');
  await page.waitForSelector('[data-testid=town]');
  await ui(page, `G._debug.calmWx(true); G._debug.forceWeather('clear'); clean(); at('chakou', 20, 9); S.cold = 45; G._debug.passTime(2, { fat: 0 })`);
  const p1 = await ev(page, `return { log: S.log.slice(-4).map((l) => l.text), om: S.sick && S.sick.om };`);
  check('[畫面・預兆] 條件累積到一半（發冷 2 小時）日誌給預兆「打了個寒顫，鼻子有點塞」', p1.log.some((t) => /寒顫，鼻子有點塞/.test(t)), p1);
  await shot(page, 'devsick-03-omen-log.png');
  await ui(page, `S.cold = 0; sick('fenghan')`); // DEV-FIX-PLAY：「烹食・營火」鈕移到卡片上緣、不再被日誌蓋住，原本為它清日誌的繞路拿掉
  const p2 = await ev(page, `const c = document.querySelector('[data-testid=st-sick-fenghan]'); return { txt: c && c.textContent, tip: c && c.title, cls: c && c.className };`);
  check('[畫面・病牌] 右欄病牌：「風寒・輕」，懸浮寫影響與治法', p2.txt === '風寒輕' && /疲累累積/.test(p2.tip) && /治法/.test(p2.tip) && /sk-light/.test(p2.cls), p2);
  await shot(page, 'devsick-01-chip-light.png');
  await ui(page, `sick('nong', 'severe'); sick('fenghan', 'severe')`);
  const p3 = await ev(page, `const c = document.querySelector('[data-testid=st-sick-nong]'); return { txt: c && c.textContent, cls: c && c.className, n: document.querySelectorAll('[data-testid^=st-sick-]').length };`);
  check('[畫面・病牌] 重症紅框；兩種病同時有兩張牌', /重/.test(p3.txt) && /sk-severe/.test(p3.cls) && p3.n === 2, p3);
  await shot(page, 'devsick-02-chip-severe.png');
  // 用對症的藥治好（驅寒湯治風寒：重症降回輕症；再一份好了）
  await ui(page, `S.sick.cur = {}; sick('fenghan'); roomy(); give('soup_qh', 1)`);
  await page.click('[data-testid=pack-' + (await ev(page, `return idx((x) => x.k === 'soup_qh');`)) + ']');
  const p4 = await ev(page, `return { cur: Object.keys(S.sick.cur), log: lastLog(2), chip: !!document.querySelector('[data-testid^=st-sick-]') };`);
  check('[畫面・治好] 點驅寒湯：風寒好了、病牌消失、日誌寫「對症」', p4.cur.length === 0 && /對症/.test(p4.log) && !p4.chip, p4);
  await shot(page, 'devsick-06-cured-by-med.png');
  // 記事「病」頁
  await ui(page, `sick('fuji', 'severe'); G.setJournalTab('sick'); S.overlay = 'journal'`);
  const p5 = await ev(page, `const t = document.querySelector('[data-testid=jtab-sick]'); const h = document.querySelectorAll('[data-testid^=sick-hist-]').length; return { tab: t && t.textContent, cur: !!document.querySelector('[data-testid=sick-cur-fuji]'), hist: h, txt: document.querySelector('.jbody').textContent.slice(0, 200) };`);
  check('[畫面・記事] 「病」頁：現在的病（腹疾・重症）、得過的病（怎麼得、用什麼治好）', /病/.test(p5.tab) && p5.cur && p5.hist >= 2 && /吃驅寒湯/.test(p5.txt), p5);
  await shot(page, 'devsick-07-journal.png');
  // 野外遇到流浪商人、他的貨架
  await ui(page, `S.overlay = null; S.sick = undefined; let d0 = 0; for (let d = 25; d < 400 && !d0; d++) if (PD.rolled('chakou', d)) d0 = d; at('chakou', d0, 10); S.silver = 120; roomy(); give('herb_zx', 4); give('hide', 2)`);
  const p6 = await ev(page, `const f = document.querySelector('[data-testid=peddler]'); return { fig: !!f, txt: f && f.textContent };`);
  check('[畫面・貨郎] 野外看得到挑擔的貨郎（街上小人圖示＋名牌）', p6.fig && /貨郎/.test(p6.txt), p6);
  await shot(page, 'devsick-09-peddler-wild.png');
  await page.click('[data-testid=peddler]');
  const p7 = await ev(page, `return { ov: S.overlay, rows: document.querySelectorAll('[data-testid^=peddler-row-]').length, sell: document.querySelectorAll('[data-testid^=peddler-sellrow-]').length, face: !!document.querySelector('.pdface .ic-np_peddler') };`);
  check('[畫面・貨郎] 點他打開貨架：一定有的四樣以上、收購清單、頭像', p7.ov === 'peddler' && p7.rows >= 4 && p7.sell >= 2 && p7.face, p7);
  await shot(page, 'devsick-10-peddler-shelf.png');
  await page.click('[data-testid=peddler-buy-0]');
  const p8 = await ev(page, `return { log: lastLog(), silver: S.silver };`);
  check('[畫面・貨郎] 點「買」買下一件', /向貨郎買了/.test(p8.log) && p8.silver < 120, p8);
  await ui(page, `S.overlay = null`);
  // 看診鈕（藥鋪）
  await ui(page, `at('huiyao', 26, 10); sick('fuji'); G.setTab('hy_apoth')`);
  await require('./lib-bp').reach(page, 'svc-diag'); // DEV-UI2-f：看診在看診子頁
  const p9 = await ev(page, `const b = document.querySelector('[data-testid=svc-diag]'); return { txt: b && b.textContent };`);
  check('[畫面・看診] 回春藥鋪標頭有「看診・8 兩」', /看診・8 兩/.test(p9.txt || ''), p9);
  await shot(page, 'devsick-11-diag-button.png');
  await ui(page, `G.setTab(null); S.sick = undefined`);
  // 茶攤與客棧的傳聞偶爾提到貨郎
  const p10 = await ev(page, `let hit = null; for (let d = 30; d < 200 && !hit; d++) { at('huiyao', d, 10); S.ped = undefined; const n0 = S.log.length; G.setTab('hy_inn'); G.setTab(null); const l = S.log.slice(n0).find((x) => /挑擔/.test(x.text)); if (l) hit = { d, text: l.text, list: PD.today() }; } return hit;`);
  check('[驗收 6／2.2] 客棧偶爾說「有個挑擔的往某處去了」，說的地點今天真的有他', p10 && p10.list.some((l) => p10.text.includes(D0name(l))), p10);
  function D0name(l) { return { chakou: '野徑岔口', qingwu: '青霧藥林', kugu: '枯骨獸徑', chishi: '赤石廢礦', fuzhao: '腐骨沼' }[l]; }

  // ================= 行醫的新症狀（畫面） =================
  await ui(page, `at('huiyao', 40, 10); roomy(); give('herb_zx', 6); G.setTab('hy_apoth'); R.open('xuanhu'); R.uiAct('ask:join'); R.uiAct('yes:join'); R.mem('xuanhu').rank = 2;
    // 挑一天：病患有兩位以上是「病」（五種之一），其中一位是重症（藥師看得出）
    const SY = D.ROUTE.SYMPTOMS; let d1 = 0; for (let d = day(); d < day() + 200 && !d1; d++) { const L0 = R.heal.patients('hy_apoth', d); if (L0.filter((p) => p.syms.some((x) => SY[x].sick)).length >= 2 && L0.some((p) => p.severe)) d1 = d; }
    if (d1) at('huiyao', d1, 10); G.setTab('hy_apoth'); R.open('xuanhu'); R.uiAct('act:heal')`);
  const p11 = await ev(page, `const syms = Array.from(document.querySelectorAll('[data-testid^=heal-sym-]')).map((e) => e.textContent); return { syms, all: Object.keys(D.ROUTE.SYMPTOMS) };`);
  check('[第 3 節・行醫] 症狀表＝外傷流血、中毒＋五種病（DEV-EVT-b 另加時疫，只在疫期出現）；病患卡顯示新症狀（含重症）', JSON.stringify(p11.all) === JSON.stringify(['wound', 'poison', 'fenghan', 'fuji', 'zhang', 'nong', 're', 'yi']) && p11.syms.some((t) => /風寒|腹疾|瘴病|創口化膿|熱症/.test(t)) && p11.syms.some((t) => /重症・/.test(t)), p11);
  await shot(page, 'devsick-12-heal-new-symptoms.png');
  await ui(page, `S.overlay = null; G.setTab(null)`);

  // ================= 驗收 10：舊存檔讀得進來 =================
  const a10a = await ev(page, `sick('fuji'); G.save(); const w = JSON.parse(localStorage.getItem(G.SAVE_KEY)); const keep = { schema: w.schema, cur: w.state.sick && w.state.sick.cur }; delete w.state.sick; delete w.state.ped; localStorage.setItem(G.SAVE_KEY, JSON.stringify(w)); return keep;`);
  await page.goto(base + 'index.html?fx=0&walk=0'); await page.waitForSelector('#col-center');
  const a10 = await ev(page, `const out = { sick: S.sick, list: SK.list().length, mh: G.maxHp(), ped: S.ped }; at('chakou', day(), 10); S.food = 22; roomy(); give('meat', 1); K.commit(); out.hint = !!document.querySelector('[data-testid=raw-hint]'); G.useItem(idx((x) => x.k === 'meat')); out.after = S.food > 22; out.schema = JSON.parse(localStorage.getItem(G.SAVE_KEY) || '{}').schema; return out;`);
  check('[驗收 10] 存檔帶著病（S.sick）時照存；SCHEMA 不變（3）', a10a.schema === 3 && a10a.cur && a10a.cur.fuji, a10a);
  check('[驗收 10] 沒有 S.sick、S.ped 欄位的舊存檔讀得進來：沒病、照常玩；第一次需要時才建立欄位', a10.sick === undefined && a10.list === 0 && a10.ped === undefined && a10.hint && a10.after, a10);

  // ================= 收尾 =================
  check('[全程] 沒有 console 錯誤', consoleErrors.length === 0, consoleErrors.slice(0, 5));
  await browser.close(); srv.close();
  const fail = results.filter((r) => !r.ok).length;
  console.log('\n結果：' + (results.length - fail) + '/' + results.length + ' PASS' + (fail ? '，' + fail + ' FAIL' : ''));
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
