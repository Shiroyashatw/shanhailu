/* 《山海錄》DEV-ROUTE 身分框架＋窯幫 — 驗收（Node + Playwright，headless Chromium）
 * 用法：node tests/e2e-devroute.js [--shots]
 *   --shots  另存 1280×720 實機截圖至 docs/evidence/shots-devroute-1129/（可用環境變數 SHOTS_DIR 覆寫）
 * 依據：docs/specs/SPEC-ROUTE.md 第 7 節 1–9；SPEC-FAC.md 第 1 節共用數字、3.1 窯幫、3.1b 探脈。
 * 擲骰要固定結果時，暫時改 SHL._k.rnd（js/route_kiln.js 每次都經由同一個物件取 rnd），測完還原。
 * 正式身分槽、敵對、善惡段、新差事種類、專屬動作都用「測試裡臨時註冊的假勢力」驗：只加資料與處理器，不改框架。
 */
'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const ROOT = path.resolve(__dirname, '..');
const SHOTS = process.env.SHOTS_DIR ? path.resolve(ROOT, process.env.SHOTS_DIR) : path.join(ROOT, 'docs/evidence/shots-devroute-1129');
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

// 版面稽核（照抄 tests/e2e-devlaw.js 的 audit，另加「總覽裡看得到的文字彼此不重疊」）
async function audit(page, label) {
  const r = await page.evaluate(() => {
    const out = { scrollW: document.documentElement.scrollWidth, scrollH: document.documentElement.scrollHeight, cols: {}, overlaps: [], escapes: [], clipped: [], ovOverlaps: [] };
    ['col-left', 'col-center', 'col-right'].forEach((id) => { const r = document.getElementById(id).getBoundingClientRect(); out.cols[id] = { x: r.left, w: r.width }; });
    const skipSel = '#tip, #shoptip, .overlay';
    const inside = (r, R) => r.left >= R.left - 0.5 && r.right <= R.right + 0.5 && r.top >= R.top - 0.5 && r.bottom <= R.bottom + 0.5;
    const texts = [], ovTexts = [];
    const ov = document.querySelector('.overlay'), scroller = ov && ov.querySelector('.rtpanel');
    const view = scroller ? scroller.getBoundingClientRect() : null;
    const walker = document.createTreeWalker(document.getElementById('app'), NodeFilter.SHOW_TEXT);
    let n;
    while ((n = walker.nextNode())) {
      if (!n.nodeValue.trim()) continue;
      const el = n.parentElement; const cs = getComputedStyle(el);
      if (cs.visibility === 'hidden' || cs.display === 'none' || el.closest('[style*="display:none"], [style*="display: none"]') || el.closest('svg')) continue;
      { const pl = el.closest('.plan'), q = el.getBoundingClientRect(), P = pl && pl.getBoundingClientRect(); if (P && (q.left < P.left || q.right > P.right || q.top < P.top || q.bottom > P.bottom)) continue; }   // 斜視角街上畫面邊上、畫面外的人：名牌被街景框（overflow: hidden）裁掉，看得到的部分一定在框裡，不算
      const rg = document.createRange(); rg.selectNodeContents(n);
      const rects = Array.from(rg.getClientRects()).filter((r) => r.width > 0.5 && r.height > 0.5);
      const col = el.closest('.col'); const colR = col ? col.getBoundingClientRect() : null; const covered = !!el.closest(skipSel);
      rects.forEach((r) => {
        if (colR && !inside(r, colR) && !covered) out.escapes.push({ text: n.nodeValue.trim().slice(0, 20), r: [r.left, r.top, r.right, r.bottom].map(Math.round) });
        if (!covered) texts.push({ el, text: n.nodeValue.trim().slice(0, 16), r });
        else if (ov && ov.contains(el) && (!view || !scroller.contains(el) || (r.top >= view.top - 1 && r.bottom <= view.bottom + 1))) ovTexts.push({ el, text: n.nodeValue.trim().slice(0, 16), r });
      });
      if (!covered && (el.scrollWidth > el.clientWidth + 1 || el.scrollHeight > el.clientHeight + 2) && cs.overflow === 'hidden' && el.clientWidth > 0 && !el.classList.contains('logbox')) out.clipped.push({ text: el.textContent.trim().slice(0, 24), sw: el.scrollWidth, cw: el.clientWidth });
    }
    const ovl = (list, sink) => { for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
      const a = list[i], b = list[j]; if (a.el === b.el) continue;
      const w = Math.min(a.r.right, b.r.right) - Math.max(a.r.left, b.r.left), h = Math.min(a.r.bottom, b.r.bottom) - Math.max(a.r.top, b.r.top);
      if (w > 2 && h > 2 && w * h > 4) sink.push([a.text, b.text, Math.round(w), Math.round(h)]);
    } };
    ovl(texts, out.overlaps); ovl(ovTexts, out.ovOverlaps);
    out.ovEsc = [];
    if (ov) {
      const R = ov.getBoundingClientRect();
      ov.querySelectorAll('*').forEach((el) => { if (el.children.length) return; const r = el.getBoundingClientRect(); if (r.width > 0 && r.height > 0 && el.textContent.trim() && !el.closest('.lawpanel') && !el.closest('.rtpanel') && !inside(r, R)) out.ovEsc.push(el.textContent.trim().slice(0, 16)); });
      if (scroller && !inside(scroller.getBoundingClientRect(), R)) out.ovEsc.push('rtpanel 本身超出總覽框');
      // 總覽裡省略號裁切（ellipsis）的字：列出來，不能裁到看不懂
      ov.querySelectorAll('.rtjob .rt b').forEach((el) => { if (el.scrollWidth > el.clientWidth + 1) out.clipped.push({ text: el.textContent.trim().slice(0, 24), sw: el.scrollWidth, cw: el.clientWidth }); });
    }
    out.textCount = texts.length; out.ovCount = ovTexts.length;
    return out;
  });
  check('[' + label + '] 1280×720 單屏無全頁捲動', r.scrollW <= 1280 && r.scrollH <= 720, r.scrollW + '×' + r.scrollH);
  check('[' + label + '] 三欄寬 240/796/220', r.cols['col-left'].w === 240 && r.cols['col-center'].w === 796 && r.cols['col-right'].w === 220, r.cols);
  check('[' + label + '] 文字無重疊（' + r.textCount + ' 段）', r.overlaps.length === 0, r.overlaps.slice(0, 5));
  check('[' + label + '] 文字無溢出欄外', r.escapes.length === 0, r.escapes.slice(0, 5));
  check('[' + label + '] 文字無被容器裁切', r.clipped.length === 0, r.clipped.slice(0, 5));
  check('[' + label + '] 總覽文字不超出框、看得到的部分不重疊（' + r.ovCount + ' 段）', r.ovEsc.length === 0 && r.ovOverlaps.length === 0, { esc: r.ovEsc.slice(0, 5), ov: r.ovOverlaps.slice(0, 5) });
}
async function shot(page, name) {
  await page.waitForTimeout(150);
  await audit(page, name);
  if (!WANT_SHOTS) return;
  fs.mkdirSync(SHOTS, { recursive: true });
  await page.screenshot({ path: path.join(SHOTS, name), clip: { x: 0, y: 0, width: 1280, height: 720 } });
  console.log('SHOT  ' + path.relative(ROOT, path.join(SHOTS, name)));
}

// 在頁面裡跑一段程式；提供 G、R（SHL_ROUTE）、D、S、K、TM 與 stub／unstub、移動與過時間的小工具
const PRE = 'const G = window.SHL, R = window.SHL_ROUTE, D = window.SHL_DATA, K = G._k, TM = G.Time; let S = G.state;'
  + 'window.__rnd0 = window.__rnd0 || K.rnd; const stub = (v) => { if (Array.isArray(v)) { const a = v.slice(); K.rnd = () => (a.length ? a.shift() : 0.5); } else K.rnd = typeof v === "function" ? v : () => v; }; const unstub = () => { K.rnd = window.__rnd0; };'
  + 'const keep = () => { S.food = 100; S.fat = 0; S.cold = 0; S.hp = G.maxHp(); };'
  + 'const adv = (h) => { const end = S.t + Math.round(h * 60); while (S.t < end) { keep(); G._debug.passTime(Math.min(6, (end - S.t) / 60)); } keep(); };'
  + 'const toDayHour = (d, hh) => { const t = (d - 1) * 1440 + hh * 60; if (t > S.t) adv((t - S.t) / 60); };'
  + 'const daytime = () => { const m = S.t % 1440; if (m < 540 || m > 960) toDayHour(G.dayOf(S.t) + (m > 960 ? 1 : 0), 10); };'
  + 'const town = (loc, tab) => { G.setOverlay(null); S.overlay = null; if (tab) daytime(); K.enterNode(loc); if (tab) G.setTab(tab); };'
  + 'const npc = (id) => { town("huiyao"); G.streetTalk(id); };'
  + 'const wild = (loc) => { S.overlay = null; K.enterNode(loc); };'
  + 'const roomy = () => { if (!S.equip.bag || S.equip.bag.base !== "bag_trade") { S.equip.bag = G._debug.newEq("bag_trade").eq; K.padPack(); } S.pack = S.pack.map(() => null); S.ground.items = []; };'
  + 'const give = (k, n) => G._debug.addItem({ k, n });'
  + 'const day = () => G.dayOf(S.t);'
  + 'const lastLog = (n) => S.log.slice(-(n || 1)).map((l) => l.text).join("｜");';
const ev = (page, body) => page.evaluate('(() => {' + PRE + body + '})()');
const ui = (page, body) => ev(page, body + '; K.commit(); return true;');

async function fresh(page, base) {
  await page.goto(base + 'index.html?seed=' + SEED + '&fresh=1&origin=drifter&fx=0&walk=0');
  await page.waitForSelector('[data-testid=town]');
}

(async () => {
  const srv = await serve();
  const base = 'http://127.0.0.1:' + srv.address().port + '/';
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  const consoleErrors = [];
  page.on('console', (m) => { if (m.type() === 'error') consoleErrors.push(m.text()); });
  page.on('pageerror', (e) => consoleErrors.push(String(e)));
  await fresh(page, base);

  // ================= 驗收 1：沒入會時，遊戲行為與現況完全相同 =================
  const a1 = await ev(page, `window.SHL._debug.season(false); /* DEV-SEASON：本條驗的是不分季的價，季節市價關掉（SPEC-SEASON 第 9 節的測試開關） */ 
    const r0 = { ident: S.ident, jobs: S.jobs };
    // 挖礦、賣礦、過一天：不寫任何新欄位
    roomy(); wild('chishi'); G.gather('ore', 'm1'); adv(20); S.prof.kuang = { lv: 0, xp: 0 };
    town('huiyao', 'hy_smith'); give('ore_xs', 1); const slot = S.pack.findIndex((x) => x && x.k === 'ore_xs');
    const price = G.sellPrice(S.pack[slot]);
    const nodeMax = (() => { wild('chishi'); S.nodes = {}; return G.nodeState('chishi').pts.m1; })();
    const pts = G.wildPoints('chishi').map((p) => p.id).join(',');
    const lm = G.Time.modMul('shop.sellMult', { bid: 'hy_smith', k: 'ore_xs' });   // 窯首的礦價（DEV-NPC-B3）：看這個種子生出的窯首是誰；取整之後才乘、四捨五入
    return { r0, ident: S.ident, jobs: S.jobs, lm, price, base: Math.round(Math.floor(14 * 1 * 1.15) * lm), fat: G.gatherFat('ore'), nodeMax, pts,
      sm: R.sellMult({ k: 'ore_xs', n: 1 }, D.BUILDINGS.hy_smith), bm: R.buyMult(null, D.BUILDINGS.hy_apoth), heal: G.innCost().heal, main: R.mainLabel(), gl: R.guildLine(), wild: R.actionsAt('wild').length };`);
  check('[驗收 1] 沒入會：存檔裡沒有 S.ident／S.jobs（挖礦、賣礦、過日都不寫）', a1.r0.ident === undefined && a1.ident === undefined && a1.jobs === undefined, a1);
  check('[驗收 1] 沒入會：收購價、疲累、採集點上限、採集點、買價、診療費與現況相同', a1.price === a1.base && a1.fat === 10 && a1.nodeMax === 3 && a1.pts === 'm1,m2,m3,h1' && a1.sm === 1 && a1.bm === 1 && a1.heal === 6, a1);
  check('[驗收 1] 沒入會：身分欄顯示平民、沒有行會列、荒野沒有專屬動作', a1.main === null && a1.gl === '' && a1.wild === 0, a1);
  await ui(page, `town('huiyao')`);
  const a1b = await page.evaluate(() => ({ age: document.querySelector('[data-testid=age]').textContent, gl: !!document.querySelector('[data-testid=ident-guilds]'), prof4: document.querySelector('[data-testid=prof-cai]').style.top }));
  check('[驗收 1] 畫面：右欄「平民・20歲」、沒有行會列、熟練度行距不變', a1b.age === '平民・20歲' && !a1b.gl && a1b.prof4 === '236px', a1b);

  // ================= 入口：老礦工（街上 NPC）多一個「窯幫」選項；入門考驗 =================
  await ui(page, `npc('np_miner')`);
  await ev(page, `window.SHL_TALK.act('lv:tip'); return 1;`); // UI-D：「窯幫」在街上圖示環「對話→打點」那一層
  check('[窯幫入口] 老礦工的對話多一個「窯幫」按鈕', !!(await page.$('[data-testid=route-open-yaobang]')));
  await page.click('[data-testid=route-open-yaobang]');
  const j0 = await ev(page, `return { title: document.querySelector('[data-testid=route-title]').textContent, join: document.querySelector('[data-testid=route-join]').disabled, why: document.querySelector('[data-testid=route-join]').textContent, can: R.canJoin('yaobang') };`);
  check('[窯幫入門] 粗鐵不夠時「入會」按不下，寫明還差多少', j0.title === '窯幫・老礦工' && j0.join && /入門考驗還差：粗鐵 \d\/6/.test(j0.why), j0);
  const j0b = await ev(page, `town('huiyao'); give('ore_fe', 6); return R.canJoin('yaobang');`);
  check('[窯幫入門] 不在入口（離開老礦工）不能入會', !j0b.ok && /入口/.test(j0b.why), j0b);
  await ui(page, `npc('np_miner'); R.open('yaobang'); S.pack.forEach((x, i) => { if (x && x.k === 'ore_fe') S.pack[i] = null; }); give('ore_fe', 6)`);
  await page.click('[data-testid=route-join]');
  const jc = await page.textContent('[data-testid=route-confirm]');
  check('[窯幫入門] 入會要確認：寫明交出粗鐵 ×6、成為窯工（外圍）、行會可兼任', /交出粗鐵 ×6/.test(jc) && /窯工（外圍）/.test(jc) && /兼任/.test(jc), jc);
  await page.click('[data-testid=route-yes]');
  const j1 = await ev(page, `return { rank: R.rankOf('yaobang'), fe: G.countItem('ore_fe'), rep: S.rep.yaobang || 0, ident: JSON.parse(JSON.stringify(S.ident)), log: lastLog(4) };`); // DEV-GUIDE-b：入會後多了里程碑與小目標各一行
  check('[驗收 2] 過入門考驗成為外圍：rankOf=0、粗鐵扣 6、聲望從現值起算', j1.rank === 0 && j1.fe === 0 && j1.rep === 0 && j1.ident.guilds.yaobang.rank === 0 && /成為窯工（外圍）/.test(j1.log), j1);
  await ui(page, `G.setOverlay(null); S.overlay = null; town('huiyao')`);
  const j1b = await page.evaluate(() => ({ age: document.querySelector('[data-testid=age]').textContent, gl: (document.querySelector('[data-testid=ident-guilds]') || {}).textContent }));
  check('[驗收 2] 身分欄仍是「平民・20歲」（行會不佔正式身分），行會另列「窯幫窯工」', j1b.age === '平民・20歲' && j1b.gl === '行會窯幫窯工', j1b);
  await shot(page, 'devroute-01-identity-guild.png');

  // ================= 差事（SPEC-FAC 第 1 節算式；每日刷新；同時上限；逾期） =================
  const p1 = await ev(page, `const K2 = R.KINDS.supply; const pay = (item, n) => K2.pay({ f: 'yaobang', entry: 'np_miner', kind: 'supply', item, n });
    return { fe: pay('ore_fe', 4), cu: pay('ore_cu', 2), bog: pay('bog_iron', 2), xs: pay('ore_xs', 1), board: Math.round(4 * 2 * 1.8) + 6 };`);
  check('[差事算式] 供料銀兩＝round(灰窯鎮收購價×數量×1.4)+4：粗鐵×4=26、赤銅×2=21、沼鐵×2=21、玄石×1=24', p1.fe.silver === 26 && p1.cu.silver === 21 && p1.bog.silver === 21 && p1.xs.silver === 24, p1);
  check('[差事算式] 供料聲望：普通材料 +1（粗鐵）、稀少材料 dl≥15 +2（赤銅、沼鐵、玄石）', p1.fe.rep === 1 && p1.cu.rep === 2 && p1.bog.rep === 2 && p1.xs.rep === 2, p1);
  const o1 = await ev(page, `npc('np_miner'); const d = day(); const a = R.offers('yaobang', 'np_miner'), b = R.offers('yaobang', 'np_miner', d + 1), a2 = R.offers('yaobang', 'np_miner');
    return { n: a.length, kinds: a.map((o) => o.kind + ':' + o.item + '×' + o.n), same: JSON.stringify(a) === JSON.stringify(a2), oidA: a.map((o) => o.oid), oidB: b.map((o) => o.oid), d,
      payOk: a.every((o) => o.pay.silver === R.KINDS.supply.pay(o).silver), rnd: S.rng };`);
  check('[差事] 每個入口每天 2 張，同一天看幾次都一樣（世界擲骰，不吃 S.rng）', o1.n === 2 && o1.same && o1.payOk, o1);
  check('[差事] 隔天是另一批單（單號帶日期）', o1.oidA.every((x) => x.endsWith(':' + o1.d + ':0') || x.endsWith(':' + o1.d + ':1')) && o1.oidB.every((x) => x.includes(':' + (o1.d + 1) + ':')), o1);
  await ui(page, `R.open('yaobang')`);
  await shot(page, 'devroute-02-jobs-offer.png');
  const t1 = await ev(page, `const offs = R.offers('yaobang', 'np_miner'); const silver0 = S.silver, rep0 = S.rep.yaobang || 0;
    R.take(offs[0].oid); R.take(offs[1].oid); const again = R.canTake(offs[0]);
    const j = S.jobs[0]; give(j.item, j.n); const before = { silver: S.silver, rep: S.rep.yaobang || 0 };
    R.turnIn(j.id);
    return { n: S.jobs.length, due: j.due, d: day(), again: again.why, pay: j.pay, dSilver: S.silver - before.silver, dRep: (S.rep.yaobang || 0) - before.rep, item: j.item, left: G.countItem(j.item), log: lastLog(2) };`);
  check('[差事] 接下兩張：期限＝接單日＋3、同一張不能再接；交差：扣貨、得銀與聲望照單上', t1.due === t1.d + 3 && /已經接了/.test(t1.again) && t1.dSilver === t1.pay.silver && Math.abs(t1.dRep - t1.pay.rep) < 1e-9 && t1.left === 0 && t1.n === 1, t1);
  const t2 = await ev(page, `adv(24); npc('np_miner'); const o = R.offers('yaobang', 'np_miner'); R.take(o[0].oid); const c = R.canTake(o[1]); return { n: S.jobs.length, cap: c.why, taken: Object.keys(S.ident.taken).length };`);
  check('[差事] 同時上限 2 張（隔天新單接得到第 2 張，第 3 張拒絕並寫原因）', t2.n === 2 && /同時只能接 2 張/.test(t2.cap), t2);
  const t3 = await ev(page, `const rep0 = S.rep.yaobang; const ids = S.jobs.map((j) => j.id + ':' + j.due); const due = Math.max(...S.jobs.map((j) => j.due));
    toDayHour(due, 23); const still = S.jobs.length; toDayHour(due + 1, 1);
    return { ids, still, after: S.jobs.length, rep: S.rep.yaobang, rep0, log: S.log.filter((l) => /逾期作廢/.test(l.text)).length, taken: Object.keys(S.ident.taken).length };`);
  check('[驗收 7] 差事逾期作廢（期限當日 23:00 還在、隔日 00:00 作廢），生計行會不扣聲望', t3.still >= 1 && t3.after === 0 && t3.rep === t3.rep0 && t3.log >= 2, t3);
  check('[驗收 7] 每日 00:00 刷新：前一天接走的單號清掉', t3.taken === 0, t3);

  // ================= 驗收 3：升把頭的條件（聲望、功績要同時滿足） =================
  const r3 = await ev(page, `npc('np_miner'); S.rep.yaobang = 12; const a = R.canRankUp('yaobang');
    S.rep.yaobang = 5; R.tally('dig:chishi:ore_xs', 1); give('ore_xs', 1); const xs0 = G.countItem('ore_xs'); const fg = R.canGiveFeat('yaobang'); R.giveFeat('yaobang'); const b = R.canRankUp('yaobang');
    return { a: a.why, b: b.why, feat: R.hasFeat('yaobang', 'yb_xs'), fg, xs: xs0 - G.countItem('ore_xs') };`);
  check('[驗收 3] 聲望 12 達標但功績沒做：不能升把頭', /功績還沒做/.test(r3.a), r3);
  check('[驗收 3] 功績做了（在赤石廢礦挖到玄石並交回）但聲望 5：不能升把頭', r3.feat && r3.fg.ok && /聲望不足（5\/12）/.test(r3.b) && r3.xs === 1, r3);
  const r3b = await ev(page, `wild('chishi'); const before = R.tallyOf('dig:chishi:ore_xs'); S.nodes = {}; G.nodeState('chishi'); G.gather('ore', 'm3'); return { before, after: R.tallyOf('dig:chishi:ore_xs'), got: G.countItem('ore_xs') };`);
  check('[功績計數] 在赤石廢礦挖玄石會記「dig:chishi:ore_xs」', r3b.after > r3b.before && r3b.got >= 1, r3b);
  await ui(page, `npc('np_miner'); S.rep.yaobang = 12; R.open('yaobang')`);
  await page.click('[data-testid=route-rank]');
  const rc = await page.textContent('[data-testid=route-confirm]');
  check('[升階] 要玩家自己回入口提、按下要確認：「升為窯幫的把頭」', /升為窯幫的把頭/.test(rc), rc);
  await shot(page, 'devroute-03-rankup-confirm.png');
  await page.click('[data-testid=route-yes]');
  const r4 = await ev(page, `return { rank: R.rankOf('yaobang'), has1: R.hasRank('yaobang', 1), has2: R.hasRank('yaobang', 2), skill: R.hasSkill('probe') };`);
  check('[窯幫] 升為把頭：rankOf=1、hasRank(1)、得探脈', r4.rank === 1 && r4.has1 && !r4.has2 && r4.skill, r4);

  // ================= 三階的好處 =================
  const b1 = await ev(page, `town('huiyao', 'hy_smith'); give('ore_xs', 1); const it = S.pack.find((x) => x && x.k === 'ore_xs');
    const r = R.rankOf('yaobang'); const at = (rk) => { R.mem('yaobang').rank = rk; return G.sellPrice(it); };
    const out = { r0: at(0), r1: at(1), r2: at(2) }; R.mem('yaobang').rank = r;
    out.lm = G.Time.modMul('shop.sellMult', { bid: 'hy_smith', k: 'ore_xs' });
    town('huiyao', 'hy_market'); out.market = G.sellPrice(it); town('huiyao', 'hy_apoth'); out.apoth = G.sellPrice(it); return out;`);
  const rd = (v) => Math.round(v * b1.lm);   // 再乘窯首的礦價（這個種子的窯首換人以後不是 1）
  check('[窯幫好處・價錢] 鐵鋪收購礦料：窯工 +10%（玄石 17）、把頭 +15%（18）、窯頭 +20%（19）；基準 16；之後再乘窯首的礦價', b1.r0 === rd(Math.floor(14 * 1.15 * 1.1)) && b1.r1 === rd(Math.floor(14 * 1.15 * 1.15)) && b1.r2 === rd(Math.floor(14 * 1.15 * 1.2)) && rd(17) === b1.r0 && rd(18) === b1.r1 && rd(19) === b1.r2, b1);
  check('[窯幫好處・價錢] 只在鐵鋪：商號照原價（14）', b1.market === 14, b1);

  // ================= DEV-BAL2（數值抽查 1129 問題 8）：同店收購價上限 =================
  // 口才 50（議價加成封頂 1.40）＋藥鋪八折、收 ×1.2 的修正器（比懸壺社藥師還寬），在每家店把架上每列非裝備貨買 1 件立刻賣回，
  // 並把回春藥鋪的金創藥水整列買光（架上沒了）再賣回 1 件：一組都不能賺
  const rs = await ev(page, `roomy(); S.silver = 99999; const kou0 = S.attr.kou; S.attr.kou = 50;
    const mb = TM.mod('route.buyMult', () => 0.8), ms = TM.mod('route.sellMult', () => 1.2);
    const out = { tried: 0, win: [], soldOut: null, unlisted: null };
    const shops = Object.keys(D.BUILDINGS).filter((b) => D.BUILDINGS[b].buys && !D.BUILDINGS[b].reg && (S.shops[b] || []).length); // DEV-REGION2：第二區的店另在 e2e-devregion2 驗（多掃 7 家店會把日誌擠到 200 行上限，後面用日誌長度切片的斷言會讀不到）
    shops.forEach((bid) => {
      town(D.BUILDINGS[bid].place, bid); if (S.townTab !== bid) return;
      G.shopRows().slice().forEach((row0) => {
        const i = G.shopRows().indexOf(row0); if (i < 0 || row0.it.k === 'eq' || G.rowLocked(row0)) return;
        S.pack = S.pack.map(() => null); const k = row0.it.k;
        G.selectShop(i); const s0 = S.silver; G.buy(); const paid = s0 - S.silver; if (!paid) return;
        const slot = S.pack.findIndex((x) => x && x.k === k); const s1 = S.silver; G.sell(slot, 1); const got = S.silver - s1;
        out.tried++; if (got > paid) out.win.push([bid, k, paid, got]);
      });
    });
    // 買光：回春藥鋪的金創藥水整列買下，架上不再有，賣回 1 件仍照上限
    town('huiyao', 'hy_apoth'); S.pack = S.pack.map(() => null);
    const ri = G.shopRows().findIndex((x) => x.it.k === 'pot_hp');
    if (ri >= 0) { const st = G.shopRows()[ri].stock; G.selectShop(ri); G.setQty(st - 1); const s0 = S.silver; G.buy(); const unit = (s0 - S.silver) / st;
      const slot = S.pack.findIndex((x) => x && x.k === 'pot_hp'); const left = G.shopRows().some((x) => x.it.k === 'pot_hp'); const s1 = S.silver; G.sell(slot, 1); out.soldOut = { unit, got: S.silver - s1, left }; }
    // 沒上架的貨：清心葉（回春藥鋪沒賣）收購價跟「這家店什麼都沒上架」時一樣
    S.pack = S.pack.map(() => null); give('leaf_qx', 1); const lq = S.pack.find((x) => x && x.k === 'leaf_qx');
    const shownQ = G.sellPrice(lq); const keepS = S.shops.hy_apoth, keepL = S.listed; S.shops.hy_apoth = []; S.listed = {}; const rawQ = G.sellPrice(lq); S.shops.hy_apoth = keepS; S.listed = keepL;
    give('pot_hp', 1); const ph = S.pack.find((x) => x && x.k === 'pot_hp'); const shownP = G.sellPrice(ph); S.shops.hy_apoth = []; S.listed = {}; const rawP = G.sellPrice(ph); S.shops.hy_apoth = keepS; S.listed = keepL;
    out.unlisted = { shownQ, rawQ, shownP, rawP };
    TM.unmod('route.buyMult', mb); TM.unmod('route.sellMult', ms); S.attr.kou = kou0;
    return out;`);
  check('[DEV-BAL2] 同店買進賣回：議價 1.40＋買八折、收 ×1.2，各店每列非裝備貨買 1 件立刻賣回，沒有一組賺錢', rs.tried >= 30 && rs.win.length === 0, rs);
  check('[DEV-BAL2] 同店買光再賣回：架上已沒有金創藥水，賣回 1 件仍不高於買價', rs.soldOut && rs.soldOut.left === false && rs.soldOut.got <= rs.soldOut.unit, rs.soldOut);
  check('[DEV-BAL2] 沒上架的貨（藥鋪的清心葉）收購價不受上限影響；有上架的金創藥水被壓到上限以下', rs.unlisted.shownQ === rs.unlisted.rawQ && rs.unlisted.shownQ > 0 && rs.unlisted.shownP < rs.unlisted.rawP, rs.unlisted);
  const b2 = await ev(page, `wild('chishi'); S.nodes = {}; const ns = G.nodeState('chishi'); const pts = G.wildPoints('chishi').map((p) => p.id + ':' + p.label);
    return { m1: ns.pts.m1, pit: ns.pts.yb_pit, pts, pitItem: (G.wildPoints('chishi').find((p) => p.id === 'yb_pit') || {}).item };`);
  check('[窯幫好處・技藝] 把頭「土法探礦」：赤石廢礦鐵脈上限 3 → 4', b2.m1 === 4, b2);
  check('[窯幫好處・門路] 把頭得知私礦口：赤石廢礦多一個採集點（赤銅 ×2）', b2.pit === 2 && b2.pitItem === 'ore_cu' && b2.pts.includes('yb_pit:私礦口'), b2);
  const b2g = await ev(page, `const n0 = G.countItem('ore_cu'); G.gather('ore', 'yb_pit'); return { got: G.countItem('ore_cu') - n0, left: G.nodeState('chishi').pts.yb_pit };`);
  check('[窯幫好處・門路] 私礦口挖得到赤銅', b2g.got >= 1 && b2g.left === 1, b2g);

  // ================= 探脈（3.1b） =================
  const pr0 = await ev(page, `wild('kugu'); const a = R.actionsAt('wild').map((x) => x.id); wild('chishi'); const b = R.actionsAt('wild').map((x) => x.id); const r = R.mem('yaobang').rank; R.mem('yaobang').rank = 0; const c = R.actionsAt('wild').map((x) => x.id); R.mem('yaobang').rank = r; return { a, b, c };`);
  check('[探脈] 把頭以上、有礦脈的地點才有「探脈」鈕（枯骨獸徑沒有；窯工沒有）', pr0.a.length === 0 && pr0.b.includes('probe') && pr0.c.length === 0, pr0);
  const pv = await ev(page, `wild('chishi'); S.prof.kuang.lv = 0; const p0 = R.kiln.pVein(); S.prof.kuang.lv = 50; const p50 = R.kiln.pVein(); S.prof.kuang.lv = 100; const p100 = R.kiln.pVein(); S.prof.kuang.lv = 0;
    return { p0, p50, p100, r: [R.kiln.rollResult(0.29), R.kiln.rollResult(0.31), R.kiln.rollResult(0.64), R.kiln.rollResult(0.66)], pick: [R.kiln.pickOre('chishi', 0), R.kiln.pickOre('chishi', 0.5), R.kiln.pickOre('chishi', 0.99)] };`);
  check('[探脈] 依挖礦熟練擲：新礦脈 0.30（熟練 0）→ 0.55（50）→ 0.80（100 封頂）；其後碎礦 0.35、其餘落空', Math.abs(pv.p0 - 0.3) < 1e-9 && Math.abs(pv.p50 - 0.55) < 1e-9 && Math.abs(pv.p100 - 0.8) < 1e-9 && pv.r.join() === 'vein,scrap,scrap,miss', pv);
  check('[探脈] 新礦脈種類從該地原有礦種抽，玄石最少（1/7）', pv.pick.join() === 'ore_fe,ore_cu,ore_xs', pv);
  const pr1 = await ev(page, `wild('chishi'); keep(); const t0 = S.t, f0 = S.fat; stub([0, 0, 0.99]); R.runAction('probe'); unstub();
    const x = S.ident.x.yaobang, v = x.veins.chishi[0];
    return { dt: S.t - t0, fat: S.fat - f0, v, d: day(), pt: G.wildPoints('chishi').some((p) => p.id === v.id), ns: S.nodes.chishi.pts[v.id], log: lastLog(), again: R.kiln.check().why };`);
  check('[探脈・新礦脈] 花 2 小時、疲累照挖礦（+10）；探到粗鐵新脈，存在 10 日（until＝今天＋9）', pr1.dt === 120 && pr1.fat === 10 && pr1.v.item === 'ore_fe' && pr1.v.life === 10 && pr1.v.until === pr1.v.born + 9 && /探到一處新礦脈：粗鐵（10 日後枯竭）/.test(pr1.log), pr1);
  check('[探脈・新礦脈] 新礦脈立刻變成採集點（每日 2 次）', pr1.pt && pr1.ns === 2, pr1);
  check('[探脈] 同一地點 5 日內只能探一次', /5 日內才探過/.test(pr1.again), pr1);
  await ui(page, `wild('chishi')`);
  await shot(page, 'devroute-04-probe-vein.png');
  const pr2 = await ev(page, `const v = S.ident.x.yaobang.veins.chishi[0]; const n0 = G.countItem('ore_fe'); G.gather('ore', v.id); return { got: G.countItem('ore_fe') - n0, left: G.nodeState('chishi').pts[v.id] };`);
  check('[探脈・新礦脈] 挖得到', pr2.got >= 1 && pr2.left === 1, pr2);
  const pr3 = await ev(page, `const x = S.ident.x.yaobang; x.probe.chishi = -99; const n0 = G.countItem('ore_fe'); stub([0.5, 0.99]); R.runAction('probe'); unstub(); const scrap = { got: G.countItem('ore_fe') - n0, log: lastLog() };
    S.log = []; x.probe.chishi = -99; let L0 = S.log.length; stub([0.999, 0.99]); R.runAction('probe'); unstub(); const miss = S.log.slice(L0).map((l) => l.text).join('｜'); // DEV-GUIDE-b：日誌滿 200 行後 slice(L0) 拿不到新行（里程碑多寫幾行就會滿），先清掉
    x.probe.chishi = -99; L0 = S.log.length; stub([0.999, 0.0]); R.runAction('probe'); unstub(); const rock = S.log.slice(L0).map((l) => l.text).join('｜');
    return { scrap, miss, rock, veins: x.veins.chishi.length };`);
  check('[探脈・碎礦] 只找到碎礦：粗鐵 ×1', pr3.scrap.got === 1 && /只找到碎礦：粗鐵 ×1/.test(pr3.scrap.log), pr3);
  check('[探脈・落空] 沒有脈', /沒有脈/.test(pr3.miss) && pr3.veins === 1, pr3);
  check('[探脈・落石] 赤石廢礦探脈有落石（現有傷害 5–9）', /探脈時頂上落石，生命 −[5-9]。/.test(pr3.rock), pr3);
  const pr4 = await ev(page, `const x = S.ident.x.yaobang; let n = 0; while (R.kiln.check().ok !== false || /才探過/.test(R.kiln.check().why)) { x.probe.chishi = -99; if (!R.kiln.check().ok) break; stub([0, 0.5, 0.99]); R.runAction('probe'); unstub(); if (++n > 5) break; }
    x.probe.chishi = -99; return { veins: x.veins.chishi.map((v) => v.item + '@' + v.x + ',' + v.y), why: R.kiln.check().why };`);
  check('[探脈] 同地新礦脈有上限（赤石廢礦 3 處），滿了就不能再探', pr4.veins.length === 3 && /夠多/.test(pr4.why), pr4);
  await ui(page, `wild('chishi')`);
  await shot(page, 'devroute-05-probe-veins-full.png');
  const pr5 = await ev(page, `const v = S.ident.x.yaobang.veins.chishi[0]; toDayHour(v.until, 22); const alive = G.wildPoints('chishi').some((p) => p.id === v.id); toDayHour(v.until + 1, 1);
    return { alive, gone: !G.wildPoints('chishi').some((p) => p.id === v.id), left: (S.ident.x.yaobang.veins.chishi || []).length, log: S.log.filter((l) => /枯竭了/.test(l.text)).map((l) => l.text).join('｜') };`);
  check('[礦脈壽命] 第 10 日還在，第 11 日 00:00 枯竭（日誌一行、採集點消失）', pr5.alive && pr5.gone && /赤石廢礦的新脈（粗鐵）枯竭了/.test(pr5.log || ''), pr5);

  // ================= 升窯頭：聲望 36、在會 30 日、功績（沼鐵 ×4 與赤銅 ×4）；窯頭好處 =================
  const c1 = await ev(page, `roomy(); S.prof.kuang = { lv: 0, xp: 0 }; npc('np_miner'); S.rep.yaobang = 36; give('bog_iron', 4); give('ore_cu', 4); R.mem('yaobang').since = day() - 29; const a = R.canRankUp('yaobang');
    R.giveFeat('yaobang'); const b = R.canRankUp('yaobang'); R.mem('yaobang').since = day() - 30; const c = R.canRankUp('yaobang'); R.rankUp('yaobang');
    return { a: a.why, b: b.why, c: c.ok, rank: R.rankOf('yaobang'), bog: G.countItem('bog_iron') };`);
  check('[窯幫] 升窯頭：功績沒交不行、在會 29 日不行、30 日且功績交了才行', /功績還沒做/.test(c1.a) && /在會天數不足（29\/30 日）/.test(c1.b) && c1.c && c1.rank === 2 && c1.bog === 0, c1);
  const c2 = await ev(page, `S.prof.kuang = { lv: 0, xp: 0 }; return { fat: G.gatherFat('ore'), herb: G.gatherFat('herb') };`);
  check('[窯頭好處] 挖礦疲累 −20%（10 → 8）；採藥不受影響（4）', Math.abs(c2.fat - 8) < 1e-9 && Math.abs(c2.herb - 4) < 1e-9, c2);
  // DEV-DUN-c：店裡多了提燈、回程卷軸兩列，前面買賣的日誌多到 200 行上限，用日誌長度切片會切到空的；先清掉日誌
  const c3 = await ev(page, `wild('chishi'); S.log = []; let rocks = 0, hurt = 0; for (let i = 0; i < 80; i++) { S.nodes = {}; G.nodeState('chishi'); keep(); const n0 = S.log.length; G.gather('ore', 'm1'); const L = S.log.slice(n0).map((l) => l.text).join('|'); if (/讓開了/.test(L)) rocks++; if (/坑道落石/.test(L)) hurt++; if (S.combat || S.dead) break; }
    const x = S.ident.x.yaobang; x.probe.chishi = -99; x.veins.chishi = []; const hp0 = S.hp; stub([0.999, 0.0]); R.runAction('probe'); unstub(); return { rocks, hurt, probeRock: lastLog(), hp: S.hp >= hp0 - 0 };`);
  check('[窯頭好處] 落石不傷：挖礦 80 次遇落石都讓開、沒有一次受傷；探脈落石也不傷', c3.rocks >= 1 && c3.hurt === 0 && /讓開了/.test(c3.probeRock), c3);
  const c4 = await ev(page, `const x = S.ident.x.yaobang; x.probe.chishi = -99; stub([0, 0, 0.99]); R.runAction('probe'); unstub(); const v = x.veins.chishi.slice(-1)[0]; return { life: v.life, until: v.until - v.born };`);
  check('[窯頭好處] 探到的礦脈存在 20 日', c4.life === 20 && c4.until === 19, c4);
  await ui(page, `npc('np_miner'); R.open('yaobang')`);
  const c5 = await ev(page, `const rep0 = S.rep.yaobang; const n0 = S.ident.x.yaobang.veins.chishi.length; const vis = R.actionsAt('entry').map((a) => a.id); R.runAction('probe_sell'); return { vis, d: S.rep.yaobang - rep0, n: S.ident.x.yaobang.veins.chishi.length - n0 };`);
  check('[窯頭好處] 把礦脈位置賣給窯幫：聲望 +2、礦脈移除（只有窯頭看得到這個鈕）', c5.vis.includes('probe_sell') && c5.d === 2 && c5.n === -1, c5);

  // ================= 驗收 4：兩個行會同時在會（懸壺社只靠資料就多一個） =================
  await ui(page, `roomy(); give('herb_zx', 6); give('ore_fe', 3); town('huiyao', 'hy_apoth')`); // UI-D：首頁就是掌櫃圖示環（act('close') 會出門），不再收起
  await require('./lib-bp').reach(page, 'route-open-xuanhu'); // UI-D：行會入口在圖示環「服務」那一層
  check('[入口建築] 回春藥鋪標頭多一個「懸壺社」選項', !!(await page.$('[data-testid=route-open-xuanhu]')));
  await shot(page, 'devroute-06-entry-building.png');
  const x1 = await ev(page, `roomy(); give('herb_zx', 6); R.open('xuanhu'); R.uiAct('ask:join'); R.uiAct('yes:join');
    const o = R.offers('xuanhu', 'hy_apoth'); o.forEach((x) => R.take(x.oid));
    return { rank: R.rankOf('xuanhu'), kiln: R.rankOf('yaobang'), offers: o.map((x) => x.kind + ':' + x.item), mineK: R.myJobs('yaobang').length, mineX: R.myJobs('xuanhu').length, all: S.jobs.length, kinds: Object.keys(D.ROUTES.xuanhu.jobs.filter((j) => !j.off).reduce((a, j) => (a[j.kind] = 1, a), {})) };`);
  check('[驗收 4] 窯幫窯頭＋懸壺社採藥人同時在會；差事清單各自獨立（各自上限 2）', x1.rank === 0 && x1.kiln === 2 && x1.mineX === Math.min(2, x1.offers.length) && x1.all === x1.mineK + x1.mineX, x1);
  // DEV-HEAL 改寫：原本是「只開供料（訂製差事待煉藥引擎，off）」；訂製差事已打開（詳細驗收在 tests/e2e-devheal.js）
  const x1b = await ev(page, `return D.ROUTES.xuanhu.jobs.map((j) => j.kind + ':' + j.item + ':' + (j.min || 0) + (j.off ? ':off' : ''));`);
  check('[C 懸壺社] 供料、訂製、外勤都開（DEV-HEAL 打開訂製）；外勤與新方要社徒、高階訂製要藥師', x1.kinds.join() === 'supply,order,field' && !x1b.some((s) => /:off$/.test(s)) && x1b.includes('field:route_pack:1') && x1b.includes('order:pot_zx:1') && x1b.includes('order:dan_hc:2') && x1b.includes('order:pot_hp:0'), { x1, x1b });
  const x2 = await ev(page, `roomy(); town('huiyao', 'hy_apoth'); give('herb_zx', 1); const it = S.pack.find((x) => x && x.k === 'herb_zx'); const p0 = G.sellPrice(it); const xs = (() => { give('ore_xs', 1); return G.sellPrice(S.pack.find((x) => x && x.k === 'ore_xs')); })();
    return { herb: p0, want: Math.floor(3 * 1.15 * 1.1), xs };`);
  check('[C 懸壺社] 採藥人：藥鋪收購藥材 +10%（窯幫的礦料加成不帶到藥鋪）', x2.herb === x2.want && x2.xs === 0, x2);
  await ui(page, `town('huiyao'); R.open(null)`);
  await shot(page, 'devroute-07-ident-overview.png');
  await ui(page, `G.setOverlay(null); S.overlay = null; S.profTab = 'wu'; town('huiyao')`);
  const x3 = await page.evaluate(() => ({ gl: document.querySelector('[data-testid=ident-guilds]').textContent, last: document.querySelector('[data-testid=prof-' + window.SHL_DATA.PROFS.filter((p) => p.grp === 'wu').slice(-1)[0].id + ']').getBoundingClientRect(), line: document.querySelector('[data-testid=ident-guilds]').getBoundingClientRect() }));
  check('[畫面] 兩個行會：右欄行會列「窯幫窯頭・懸壺社採藥人」，武藝九項不壓到行會列', x3.gl === '行會窯幫窯頭・懸壺社採藥人' && x3.last.bottom <= x3.line.top + 0.5, x3);
  await shot(page, 'devroute-08-identity-two-guilds.png');
  await ui(page, `S.profTab = 'ye'`);

  // ================= 驗收 6：退會無代價、聲望保留；再入要重做入門考驗；功績保留可直接提升階 =================
  const l1 = await ev(page, `const rep0 = S.rep.yaobang; const silver0 = S.silver; const nJobs = R.myJobs('yaobang').length; R.leave('yaobang');
    const out = { rank: R.rankOf('yaobang'), rep: S.rep.yaobang, rep0, silver: S.silver - silver0, jobs: R.myJobs('yaobang').length, nJobs, hist: S.ident.hist.yaobang, probe: R.hasSkill('probe'), fat: G.gatherFat('ore'), fat0: 10 * (1 - G.profLv('kuang') * 0.004) };
    npc('np_miner'); out.join = R.canJoin('yaobang').why; give('ore_fe', 6); R.join('yaobang'); out.rank2 = R.rankOf('yaobang'); out.up = R.canRankUp('yaobang'); R.rankUp('yaobang'); out.rank3 = R.rankOf('yaobang'); return out;`);
  check('[驗收 6] 退會：隨時可退、不扣銀兩、聲望保留、手上的窯幫差事作廢、好處失效', l1.rank === -1 && l1.rep === l1.rep0 && l1.silver === 0 && l1.jobs === 0 && !l1.probe && Math.abs(l1.fat - l1.fat0) < 1e-9, l1);
  check('[驗收 6] 再入：要重做入門考驗（交粗鐵 ×6）、回到外圍；功績與聲望保留，滿足條件可直接提升階', /入門考驗還差/.test(l1.join) && l1.rank2 === 0 && l1.up.ok && l1.rank3 === 1, l1);

  // ================= 驗收 5：正式身分槽（測試裡臨時註冊的假勢力） =================
  const m1 = await ev(page, `
    const mk = (id, name, extra) => Object.assign({ faction: id, name, short: name, slot: 'main', ranks: ['外甲', '正甲', '核甲'], gates: [{ trial: { kind: 'supply', item: 'bread', n: 1 } }, { rep: 1 }, { rep: 2, days: 1 }],
      entries: ['hy_inn'], enemies: [], leave: { anytime: false, rejoin: 'trial' }, expireRep: 1, perks: [[], [], []], jobs: [{ kind: 'supply', item: 'bread', n: 1, w: 1 }] }, extra || {});
    D.ROUTES.fk_a = mk('fk_a', '假軍甲'); D.ROUTES.fk_b = mk('fk_b', '假軍乙', { ranks: ['外乙', '正乙', '核乙'] }); D.ROUTES.fk_c = mk('fk_c', '假邪丙', { slot: 'guild', enemies: ['xuanhu'] });
    town('huiyao', 'hy_inn'); give('bread', 6); S.rep.fk_a = 5; S.rep.fk_b = 5;
    R.join('fk_a'); R.join('fk_b'); const outer = Object.keys(S.ident.outer).join();
    R.rankUp('fk_a'); const main = S.ident.main && S.ident.main.f; const b = R.canRankUp('fk_b');
    const c = R.canJoin('fk_c');
    return { outer, main, b: b.why, c: c.why, label: R.mainLabel(), guilds: R.guildList().map((g) => g.name + g.rankName + (g.outer ? '外' : '')).join() };`);
  check('[驗收 5] 外圍不佔正式身分槽：兩個大勢力的外圍可以同時掛', m1.outer === 'fk_a,fk_b', m1);
  check('[驗收 5] 升正式佔用正式身分槽；別的大勢力升正式被拒，文字說明原因', m1.main === 'fk_a' && /你已經是假軍甲正甲的人，正式身分只能有一個/.test(m1.b), m1);
  check('[敵對] enemies 欄：與懸壺社勢不兩立的勢力入不了', /懸壺社與假邪丙勢不兩立|假邪丙/.test(m1.c) && /勢不兩立/.test(m1.c), m1);
  await ui(page, `G.setOverlay(null); S.overlay = null; town('huiyao')`);
  const m2 = await page.evaluate(() => ({ age: document.querySelector('[data-testid=age]').textContent, gl: document.querySelector('[data-testid=ident-guilds]').textContent, tip: document.querySelector('[data-testid=ident-guilds]').title }));
  check('[畫面] 身分欄顯示正式身分與階名「假軍甲正甲・20歲」；外圍另列在行會列（超過兩個寫「等 N」，全文在提示）', m2.age === '假軍甲正甲・20歲' && /等3$/.test(m2.gl) && /假軍乙外乙（外圍）/.test(m2.tip), m2);
  const m3 = await ev(page, `town('huiyao'); const away = R.canLeave('fk_a').why; town('huiyao', 'hy_inn'); R.leave('fk_a');
    const out = { away, main: S.ident.main, left: S.ident.mainLeft && S.ident.mainLeft.f, cd: R.canRankUp('fk_b').why };
    adv(24 * 30); town('huiyao', 'hy_inn'); out.ok = R.canRankUp('fk_b').ok; R.rankUp('fk_b'); out.main2 = S.ident.main && S.ident.main.f;
    // 正式 → 核心：在會天數照算
    R.mem('fk_b').since = day(); out.core = R.canRankUp('fk_b').why; R.mem('fk_b').since = day() - 1; out.core2 = R.canRankUp('fk_b').ok; return out;`);
  check('[3.6] 大勢力要回入口辦退出；退後 30 日內不能升別的正式身分', /回入口/.test(m3.away) && m3.main === null && m3.left === 'fk_a' && /未滿 30 日/.test(m3.cd), m3);
  check('[3.6] 滿 30 日後可以升別的正式身分', m3.ok && m3.main2 === 'fk_b' && /在會天數不足（0\/1 日）/.test(m3.core) && m3.core2, m3);
  const m4 = await ev(page, `D.ROUTES.fk_k = Object.assign({}, D.ROUTES.fk_a, { faction: 'fk_k', name: '假正派', short: '假正派', slot: 'guild', gates: [{ trial: { kind: 'supply', item: 'bread', n: 1 }, karma: ['normal', 'good', 'yi'] }, { rep: 1, karma: ['good', 'yi'] }, { rep: 2 }] });
    town('huiyao', 'hy_inn'); give('bread', 2); S.karma = S.karma || {}; const t0 = S.karma.tier; S.karma.tier = 'bad'; const a = R.canJoin('fk_k').why; S.karma.tier = 'normal'; R.join('fk_k'); S.rep.fk_k = 3; const b = R.canRankUp('fk_k').why; S.karma.tier = 'good'; const c = R.canRankUp('fk_k').ok; S.karma.tier = t0 || 'normal';
    R.leave('fk_k'); delete D.ROUTES.fk_k; return { a, b, c };`);
  check('[善惡段] 入門與升階可以限善惡段（接 js/law.js 的 S.karma.tier）', /善惡段不符（要常人、良善、義名）/.test(m4.a) && /善惡段不符（要良善、義名）/.test(m4.b) && m4.c, m4);

  // ================= 延伸接口：假行會＋新差事種類＋專屬動作＋修正器，不改框架 =================
  const e1 = await ev(page, `
    R.jobKind('tribute', { title: (j) => '進貢' + j.n + ' 次', pay: (j) => ({ silver: 7, rep: 1.5 }), ready: (j) => (R.hereEntry(j.f) ? { ok: true } : { ok: false, why: '要在茶攤' }), consume: () => { S.__tribute = (S.__tribute || 0) + 1; } });
    D.ROUTES.fk_g = { faction: 'fk_g', name: '假茶會', short: '茶會', slot: 'guild', ranks: ['茶童', '茶師', '茶頭'], gates: [{ trial: { kind: 'tribute', n: 1 } }, { rep: 1 }, { rep: 2 }],
      entries: ['yz_tea'], enemies: [], leave: { anytime: true, rejoin: 'trial' }, expireRep: 0, perks: [[], [{ kind: 'sell', key: 't', items: ['tea'], at: ['tea', 'market'], mult: 2 }], []],
      jobs: [{ kind: 'tribute', n: 1, w: 1 }, { kind: 'supply', item: 'bread', n: 2, w: 1 }] };
    R.action('fk_bow', { f: 'fk_g', min: 1, where: 'entry', label: () => '品茶', run: () => { S.silver += 1; } });
    S.t = Math.floor(S.t / 1440) * 1440 + 600; K.enterNode('yizhan'); G.setTab('yz_tea');
    const out = { btn: !!document.querySelector('[data-testid=route-open-fk_g]') };
    R.join('fk_g'); out.rank = R.rankOf('fk_g'); out.trib = S.__tribute;
    const o = R.offers('fk_g', 'yz_tea'); out.offers = o.map((x) => x.kind).sort().join();
    const tj = o.find((x) => x.kind === 'tribute'); R.take(tj.oid); const j = S.jobs.find((x) => x.f === 'fk_g'); const s0 = S.silver, r0 = S.rep.fk_g || 0; R.turnIn(j.id); out.pay = [S.silver - s0, (S.rep.fk_g || 0) - r0];
    out.act0 = R.actionsAt('entry').map((a) => a.id).includes('fk_bow'); R.rankUp('fk_g'); out.act1 = R.actionsAt('entry').map((a) => a.id).includes('fk_bow');
    const s1 = S.silver; R.runAction('fk_bow'); out.bow = S.silver - s1;
    const fn = TM.mod('route.jobCount', (c) => (c.f === 'fk_g' ? 0.5 : 1)); out.mod = R.offers('fk_g', 'yz_tea').length; TM.unmod('route.jobCount', fn);
    const fn2 = TM.mod('route.jobSilver', (c) => (c.f === 'fk_g' ? 2 : 1)); out.silverMod = R.KINDS.tribute.pay({ f: 'fk_g' }).silver; out.silverMod2 = R.offers('fk_g', 'yz_tea').find((x) => x.kind === 'supply').pay.silver; TM.unmod('route.jobSilver', fn2);
    out.supplyBase = R.offers('fk_g', 'yz_tea').find((x) => x.kind === 'supply').pay.silver;
    return out;`);
  check('[延伸接口] 臨時註冊一個假行會（只加資料）：入口茶攤多一個選項、入門考驗用新登記的差事種類', e1.rank === 0 && e1.trib === 1, e1);
  check('[延伸接口] 新差事種類登記就能用：上差事單、接、交、照處理器給 7 兩聲望 +1.5', e1.offers === 'supply,tribute' && e1.pay[0] === 7 && e1.pay[1] === 1.5, e1);
  check('[延伸接口] 專屬動作登記：依階級顯示（茶童看不到、茶師看得到），能執行', !e1.act0 && e1.act1 && e1.bow === 1, e1);
  check('[延伸接口] 修正器：route.jobCount ×0.5 → 每日 1 張；route.jobSilver 乘在差事銀兩上（處理器不用改）', e1.mod === 1 && e1.silverMod2 === e1.supplyBase * 2, e1);
  const e2 = await ev(page, `const evs = []; const f1 = TM.on('route.rank', (e) => evs.push('rank:' + e.f + e.rank)), f2 = TM.on('route.leave', (e) => evs.push('leave:' + e.f));
    R.rankUp('fk_g'); S.rep.fk_g = 9; R.rankUp('fk_g'); R.leave('fk_g'); TM.off('route.rank', f1); TM.off('route.leave', f2); delete D.ROUTES.fk_g; return evs;`);
  check('[延伸接口] 事件掛鉤：升階、退會都發 Time 事件（route.rank／route.leave）', e2.join() === 'rank:fk_g2,leave:fk_g', e2);

  // ================= 營生與訂製（框架內建的另外兩種差事；用假行會驗） =================
  const w1 = await ev(page, `D.ROUTES.fk_w = { faction: 'fk_w', name: '假工會', short: '工會', slot: 'guild', ranks: ['學', '工', '頭'], gates: [{ trial: { kind: 'supply', item: 'bread', n: 1 } }, { rep: 5 }, { rep: 9 }],
      entries: ['yz_tea'], enemies: [], leave: { anytime: true, rejoin: 'trial' }, expireRep: 0, perks: [[], [], []],
      jobs: [{ kind: 'work', hours: 2, silver: 4, rep: 0.5, w: 1 }, { kind: 'order', item: 'pot_hp', n: 1, w: 1 }] };
    S.t = Math.floor(S.t / 1440) * 1440 + 600; K.enterNode('yizhan'); G.setTab('yz_tea'); roomy(); S.prof.kuang = { lv: 0, xp: 0 }; give('bread', 1); R.join('fk_w');
    const o = R.offers('fk_w', 'yz_tea'); o.forEach((x) => R.take(x.oid));
    const wj = S.jobs.find((j) => j.kind === 'work'), oj = S.jobs.find((j) => j.kind === 'order');
    const before = R.jobReady(wj).ok; const t0 = S.t, f0 = S.fat; R.jobAct(wj.id); const dt = S.t - t0, df = S.fat - f0; const s0 = S.silver; R.turnIn(wj.id); const wpay = S.silver - s0;
    give('pot_hp', 1); const s1 = S.silver, r1 = S.rep.fk_w; R.turnIn(oj.id); const opay = [S.silver - s1, S.rep.fk_w - r1, R.tallyOf('order:fk_w')];
    R.leave('fk_w'); delete D.ROUTES.fk_w; return { before, dt, df, wpay, opay, want: Math.round(D.PRICES.huiyao.pot_hp * 1 * 1.5) + 4 };`);
  check('[營生] 在入口做工 2 小時（疲累照挖礦，每小時 5）才能交差，得單上的 4 兩', !w1.before && w1.dt === 120 && w1.df === 10 && w1.wpay === 4, w1);
  check('[訂製] 交成品：銀兩＝round(成品收購價×數量×1.5)+4、聲望 +2、記功績計數 order:<勢力>', w1.opay[0] === w1.want && w1.opay[1] === 2 && w1.opay[2] === 1, w1);

  // ================= 外勤差事（框架的「送」）：懸壺社社徒，送藥包到另一個入口 =================
  const f1 = await ev(page, `S.t = Math.floor(S.t / 1440) * 1440 + 600; town('huiyao', 'hy_apoth'); S.rep.xuanhu = 12; R.feat('xuanhu', 'xh_brew'); R.rankUp('xuanhu'); S.jobs = S.jobs.filter((j) => j.f !== 'xuanhu'); S.ident.taken = {};
    let o = null; for (let d = day(); d < day() + 30 && !o; d++) o = R.offers('xuanhu', 'hy_apoth', d).find((x) => x.kind === 'field');
    if (!o) return { none: true };
    const dd = +o.oid.split(':')[2]; if (dd > day()) toDayHour(dd, 10); town('huiyao', 'hy_apoth');
    R.take(o.oid); const j = S.jobs.find((x) => x.kind === 'field'); const pack = G.countItem('route_pack'); const here = R.jobReady(j).why;
    const to = j.to; town(D.BUILDINGS[to].place, to); const s0 = S.silver; R.turnIn(j.id);
    return { rank: R.rankOf('xuanhu'), to, pack, here, got: S.silver - s0, left: G.countItem('route_pack'), title: j.title };`);
  check('[外勤] 送藥包：接單拿到藥包、在原入口交不了、送到另一個入口交差得 20 兩', !f1.none && f1.rank === 1 && f1.pack === 1 && /要送到/.test(f1.here) && f1.got === 20 && f1.left === 0 && f1.to !== 'hy_apoth', f1);

  // ================= 墓誌銘：最後的正式身分與階名、最高階的行會、平民出身 =================
  // ================= 驗收 8：舊存檔讀得進來，身分為平民、無行會 =================
  const s1 = await ev(page, `const w = JSON.parse(localStorage.getItem(G.SAVE_KEY)); delete w.state.ident; delete w.state.jobs; localStorage.setItem(G.SAVE_KEY, JSON.stringify(w)); return true;`);
  await page.goto(base + 'index.html?fx=0&walk=0'); await page.waitForSelector('[data-testid=town], [data-testid=wild]');
  const o2 = await ev(page, `return { ident: S.ident, jobs: S.jobs, main: R.mainLabel(), guilds: R.guildList().length, rank: R.rankOf('yaobang'), age: document.querySelector('[data-testid=age]').textContent, gl: !!document.querySelector('[data-testid=ident-guilds]') };`);
  check("[驗收 8] 舊存檔（沒有 S.ident／S.jobs）讀得進來：身分平民、無行會", s1 && o2.ident === undefined && o2.main === null && o2.guilds === 0 && o2.rank === -1 && o2.age === '平民・20歲' && !o2.gl, o2);
  const o3 = await ev(page, `G._debug.season(false); /* DEV-SEASON-2：10:00 找老礦工，春夏秋白天他在下礦（作息），季節關掉 */ S.t = Math.floor(S.t / 1440) * 1440 + 600; npc('np_miner'); give('ore_fe', 6); R.join('yaobang'); G.save(); return { rank: R.rankOf('yaobang'), ident: !!S.ident, jobs: Array.isArray(S.jobs) };`);
  await page.goto(base + 'index.html?fx=0&walk=0'); await page.waitForSelector('[data-testid=town], [data-testid=wild]');
  const o4 = await ev(page, `return { rank: R.rankOf('yaobang'), since: R.mem('yaobang').since };`);
  check('[驗收 8] 舊存檔之後照常入會；存讀檔不丟（缺欄位以預設補，不升 SCHEMA）', o3.rank === 0 && o3.ident && o3.jobs && o4.rank === 0, { o3, o4 });
  const d1 = await ev(page, `S.ident.guilds.yaobang.rank = 2; S.ident.guilds.xuanhu = { rank: 1, since: 1, feats: [] }; G._debug.die('測試'); K.emit(); return S.dead.ident;`);
  await page.waitForSelector('[data-testid=epitaph]');
  const d2 = await page.textContent('[data-testid=epitaph-sub]');
  check('[墓誌銘] 寫最後的身分：行會列最高階的一個，註「平民出身」', d1.main === null && d1.guild === '窯幫窯頭' && /^窯幫窯頭・平民出身・享年 \d+/.test(d2), { d1, d2 });

  check('console 0 error', consoleErrors.length === 0, consoleErrors.slice(0, 5));
  await browser.close(); srv.close();
  const pass = results.filter((r) => r.ok).length;
  console.log('\n結果：' + pass + '/' + results.length + ' PASS' + (pass === results.length ? '' : '，' + (results.length - pass) + ' FAIL'));
  process.exit(pass === results.length ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(2); });
