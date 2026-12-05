/* 《山海錄》DEV-BLACK 黑市與壞事 — 驗收（Node + Playwright，headless Chromium）
 * 用法：node tests/e2e-devblack.js [--shots]
 *   --shots  另存 1280×720 實機截圖至 docs/evidence/shots-devblack-1129/（可用環境變數 SHOTS_DIR 覆寫）
 * 依據：docs/specs/SPEC-BLACK.md 第 11 節驗收 15 條（第 1 條＝SPEC-03 第 11 節 DEV-09 驗收 1–10，各自寫成「[03-N]」），
 *       以及範圍內其他條文（Q6 流浪商人、Q9 暗方、8.2 暗買主、8.3 社規、9 揭發、3.5 引薦、4.2 過路費、岔口路障）。
 * 機率的分支用「把 K.rnd 換成固定值」擲出（黑市與法紀都經 SHL._k.rnd），測完換回。
 */
'use strict';
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const { serve, ROOT } = require('./lib-serve');

const SHOTS = process.env.SHOTS_DIR ? path.resolve(ROOT, process.env.SHOTS_DIR) : path.join(ROOT, 'docs/evidence/shots-devblack-1129');
const WANT_SHOTS = process.argv.includes('--shots');
const SEED = 20261129;
const results = [];
function check(name, ok, detail) {
  results.push({ name, ok: !!ok });
  console.log((ok ? 'PASS' : 'FAIL') + '  ' + name + (detail !== undefined && detail !== '' ? '  — ' + (typeof detail === 'string' ? detail : JSON.stringify(detail)) : ''));
}
// 版面稽核（精簡版，同 tests/e2e-devnode.js：可見文字不重疊、不出欄）
async function audit(page, label) {
  const r = await page.evaluate(() => {
    const out = { overlaps: [], escapes: [] }, texts = [];
    const inside = (r, R) => r.left >= R.left - 0.5 && r.right <= R.right + 0.5 && r.top >= R.top - 0.5 && r.bottom <= R.bottom + 0.5;
    const walker = document.createTreeWalker(document.getElementById('app'), NodeFilter.SHOW_TEXT); let n;
    while ((n = walker.nextNode())) {
      if (!n.nodeValue.trim()) continue;
      const el = n.parentElement, cs = getComputedStyle(el);
      if (cs.visibility === 'hidden' || cs.display === 'none' || el.closest('#tip, #shoptip, .overlay, svg, [style*="display:none"]')) continue;
      const rg = document.createRange(); rg.selectNodeContents(n);
      const col = el.closest('.col'), colR = col ? col.getBoundingClientRect() : null;
      Array.from(rg.getClientRects()).filter((x) => x.width > 0.5 && x.height > 0.5).forEach((x) => { if (colR && !inside(x, colR)) out.escapes.push(n.nodeValue.trim().slice(0, 16)); texts.push({ el, t: n.nodeValue.trim().slice(0, 14), r: x }); });
    }
    for (let i = 0; i < texts.length; i++) for (let j = i + 1; j < texts.length; j++) {
      const a = texts[i], b = texts[j]; if (a.el === b.el) continue;
      const w = Math.min(a.r.right, b.r.right) - Math.max(a.r.left, b.r.left), h = Math.min(a.r.bottom, b.r.bottom) - Math.max(a.r.top, b.r.top);
      if (w > 2 && h > 2 && w * h > 4) out.overlaps.push([a.t, b.t]);
    }
    return out;
  });
  check('[' + label + '] 版面：文字不重疊、不出欄', r.overlaps.length === 0 && r.escapes.length === 0, { ov: r.overlaps.slice(0, 4), esc: r.escapes.slice(0, 4) });
}
async function shot(page, name, noAudit) {
  await page.waitForTimeout(120);
  if (!noAudit) await audit(page, name);
  if (!WANT_SHOTS) return;
  fs.mkdirSync(SHOTS, { recursive: true });
  await page.screenshot({ path: path.join(SHOTS, name), clip: { x: 0, y: 0, width: 1280, height: 720 } });
  console.log('SHOT  ' + path.relative(ROOT, path.join(SHOTS, name)));
}

const PRE = 'const G = window.SHL, D = window.SHL_DATA, K = G._k, BK = window.SHL_BLACK, L = window.SHL_LAW, LD = D.LAW, DY = window.SHL_DYN; let S = G.state;'
  + 'window.__R0 = window.__R0 || K.rnd; const rndAs = (v) => { const q = [].concat(v); K.rnd = () => (q.length > 1 ? q.shift() : q[0]); }; const rndReset = () => { K.rnd = window.__R0; };'
  + 'const lastLog = (n) => S.log.slice(-(n || 1)).map((l) => l.text).join("｜");'
  + 'const clearPack = () => { S.pack = S.pack.map(() => null); };'
  + 'const reset = () => { rndReset(); S.combat = null; S.event = null; S.overlay = null; S.loot = null; S.case = null; S.front = null; S.hp = G.maxHp(); S.food = 80; S.fat = 0; S.cold = 0; S.fire = false; S.dest = null; S.destBld = null;'
  + '  S.dead = false; Object.keys(D.BLACK.DARK_NODES).forEach((k) => D.BLACK.DARK_NODES[k].forEach((n) => delete S.known[n]));'
  + '  S.wanted = {}; S.hostility = {}; S.karma.k = 0; S.karma.tier = "normal"; S.karma.goodToday = 0; S.karma.log = []; S.law.favor = 0; S.law.gatePass = null; S.law.sneak = null; S.law.pending = null; S.black = null; S.silver = 300; S.prof.yi.lv = 0; S.attr.kou = 10; S.attr.shen = 10; S.prof.tou.lv = 0; clearPack(); };'
  + 'const at = (loc) => { S.combat = null; S.event = null; S.overlay = null; S.townTab = null; K.enterNode(loc); };'
  + 'const inB = (loc, bid) => { at(loc); G.setTab(bid); return S.townTab === bid; };'
  + 'const night = (d) => { S.t = (d || 6) * 1440 + 21 * 60; }; const noon = (d) => { S.t = (d || 6) * 1440 + 11 * 60; };'
  + 'const idx = (f) => S.pack.findIndex((it) => it && f(it)); const slot = (k) => idx((it) => it.k === k);'
  + 'const guishi = () => { const x = BK.X(); x.known.guishi = true; x.raidDay = G.Time.wdayOf(S.t); return inB("houxiang", "houxiang_0"); };'
  + 'G._debug.calmWx(true); G._debug.forceWeather("clear");';
const ev = (page, body) => page.evaluate('(() => {' + PRE + body + '})()');
const ui = (page, body) => ev(page, body + '; K.commit(); return true;');

(async () => {
  const srv = await serve();
  const base = 'http://127.0.0.1:' + srv.address().port + '/';
  const browser = await chromium.launch();
  const errs = [];
  const watch = (pg) => { pg.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); }); pg.on('pageerror', (e) => errs.push(String(e))); };
  const URL = base + 'index.html?seed=' + SEED + '&fresh=1&origin=drifter&fx=0&walk=0';

  // ================= 改動前的對照：擋掉 black_data.js 與 black.js =================
  const SNAP = `return { prices: JSON.stringify(D.PRICES), blds: JSON.stringify(Object.keys(D.BUILDINGS).filter((b) => !/^(heitan|houxiang|yanlupeng|shoupai|luzhang|hx)_/.test(b)).map((b) => [b, D.BUILDINGS[b].buys, D.BUILDINGS[b].buyMult, D.BUILDINGS[b].stock])) };`;
  const old = await browser.newPage({ viewport: { width: 1280, height: 720 } }); watch(old);
  await old.route(/js\/black(_data)?\.js$/, (r) => r.fulfill({ status: 200, contentType: 'text/javascript', body: '' }));
  await old.goto(URL); await old.waitForSelector('[data-testid=town]');
  const before = await ev(old, SNAP);
  await old.close();

  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } }); watch(page);
  await page.goto(URL); await page.waitForSelector('[data-testid=town]');
  const after = await ev(page, SNAP);

  // ================= a 段：SPEC-03 DEV-09 驗收 1–10 =================
  const s1 = await ev(page, `reset(); noon(); const o = {};
    K.addItem(BK.mkItem('salt', 2, 'star', 'rob')); inB('duyin', 'dy_market'); G.sell(slot('salt'));
    o.ev = S.event && S.event.law; o.recognized = !!(S.event && S.event.recognized); o.talk = !!(S.event && S.event.dyn.opts.some((x) => x.k === 'c_talk')); o.charge = S.event && S.event.charges.map((c) => c.id).join(',');
    L.choose('c_accept'); o.seized = slot('salt') < 0; o.w = S.wanted.wang && S.wanted.wang.w;
    reset(); noon(); const it = BK.mkItem('salt', 2, 'star', 'rob'); delete it.mark; it.washed = true; K.addItem(it); inB('duyin', 'dy_market');
    o.washedPrice = G.sellPrice(S.pack[slot('salt')]); o.clean = D.PRICES.duyin.salt; o.name = G.itemName(S.pack[slot('salt')]);
    return o;`);
  check('[03-1] 帶 star 記號的天星貨在天星關市被認出：走盤查（認出時不能說服）、查扣、記「持贓」；洗過的照原價收', s1.ev === 'check' && s1.recognized && !s1.talk && s1.charge === 'stolen' && s1.seized && s1.w >= 8 && s1.washedPrice === s1.clean && /洗過/.test(s1.name), s1);

  const s2 = await ev(page, `reset(); night(); const o = {};
    K.addItem(BK.mkItem('beast_core', 1, 'star', 'rob')); const i = slot('beast_core');
    guishi(); o.base = BK.baseVal(S.pack[i]); o.guishi = G.sellPrice(S.pack[i]);
    inB('heitan', 'heitan_0'); o.stall = G.sellPrice(S.pack[i]);
    guishi(); const s0 = S.silver; BK.washIn(i); o.fee = s0 - S.silver; o.washing = BK.X().wash.length;
    return o;`);
  check('[03-2] 異獸內丹（渡陰關行情 55）實收：鬼市 35、黑攤 27、洗貨費 17（→ 關市 55 − 17 ＝ 38）', s2.base === 55 && s2.guishi === 35 && s2.stall === 27 && s2.fee === 17 && s2.washing === 1, s2);

  const s3 = await ev(page, `reset(); noon(); const o = {};
    K.addItem({ k: 'salt', n: 8 }); K.addItem({ k: 'pig_iron', n: 6 }); const c = BK.cargo(); o.q = c.q; o.ex = c.q_excess;
    at('yizhan'); rndAs(0); BK.depart('duyin', G.travelPreview('duyin')); S.loc = 'duyin'; o.took = BK.arrive('duyin'); o.P = BK.lastP; rndReset();
    // 實際走一趟（沒遇事時）
    for (let k = 0; k < 10; k++) { reset(); noon(); K.addItem({ k: 'salt', n: 8 }); K.addItem({ k: 'pig_iron', n: 6 }); at('yizhan'); S.scene = 'map'; G.selectDest('duyin'); G.travel(); if (S.scene === 'town' && S.loc === 'duyin') { o.walked = true; o.realP = BK.lastP; break; } }
    return o;`);
  check('[03-3] 現有跑商（鹽 8＋生鐵 6，14 件 < 16）從驛站走官道進渡陰關：不查驗（P＝0）', s3.q === 14 && s3.ex === 0 && s3.took === false && s3.P === 0 && s3.walked && s3.realP === 0, s3);

  const s4 = await ev(page, `reset(); noon(); const o = {};
    K.addItem({ k: 'salt', n: 20 }); const c = BK.cargo(); o.ex = c.q_excess; o.P1 = Math.round(BK.checkP(c.q_excess, 0, 'none') * 1000) / 1000;
    o.spub = Math.round(L.sPub('duyin') * 100) / 100; o.Pduyin = Math.round(BK.checkP(c.q_excess, 0, 'duyin') * 1000) / 1000; o.want = Math.round(Math.min(0.5, 0.18 * L.sPub('duyin')) * 1000) / 1000;
    at('yizhan'); rndAs(0); BK.depart('duyin', G.travelPreview('duyin')); S.loc = 'duyin'; o.took = BK.arrive('duyin'); o.title = S.event && S.event.dyn.title; o.charge = S.event && S.event.charges.map((x) => x.id + (x.ctx && x.ctx.q_excess ? ':' + x.ctx.q_excess : '')).join(',');
    L.choose('c_accept'); o.seized = BK.cargo().q; o.w = S.wanted.wang && S.wanted.wang.w; rndReset();
    // 走私鹽道：不經關稅，過鹽驢棚收 10 兩
    reset(); noon(); K.addItem({ k: 'salt', n: 20 }); BK.unlockYanlu(); at('chakou'); const p = G.travelPreview('houxiang'); o.via = p.edges.stops.join(','); const s0 = S.silver; rndAs(0); BK.depart('houxiang', p); o.toll = s0 - S.silver; S.loc = 'houxiang'; o.dark = BK.arrive('houxiang'); rndReset();
    return o;`);
  check('[03-4] 持鹽 20 件走官道進渡陰關：查驗率 0.18 × S_pub（S_pub＝1 時 0.18；渡陰關當日 S_pub 時照乘、封頂 0.5）；查到＝渡陰關關稅、走私、違禁全收', s4.ex === 4 && s4.P1 === 0.18 && s4.Pduyin === s4.want && s4.took && s4.title === '渡陰關關稅' && s4.charge === 'smuggle:4' && s4.seized === 0 && s4.w === 14, s4);
  check('[03-4] 走私鹽道不查驗，經過鹽驢棚收過路費 ceil(0.5 × 20) ＝ 10 兩', s4.via === 'cangyan,yanlupeng,houxiang' && s4.toll === 10 && s4.dark === false, s4);

  const s5 = await ev(page, `reset(); noon(); BK.unlockYanlu(); const a = G.route('huiyao', 'houxiang'), b = G.route('huiyao', 'duyin');
    return { dark: G.walkHours(a), road: G.walkHours(b), stops: a.stops.join(','), via: (G.route('chakou', 'houxiang').map((e) => e.h)).join('+') };`);
  check('[03-5] 私鹽道總時數 4 小時（灰窯鎮→岔口 1 ＋ 暗路 0.5＋1.5＋1），與官道一致，而且不經過渡陰關', s5.dark === 4 && s5.road === 4 && !/duyin/.test(s5.stops) && s5.via === '0.5+1.5+1', s5);

  const s6 = await ev(page, `reset(); noon(); const o = {};
    inB('poxiao', 'px_quarter'); K.addItem({ k: 'dogtag', n: 1 }); o.plain = G.sellPrice(S.pack[slot('dogtag')]) > 0; clearPack();
    K.addItem(BK.mkItem('dogtag', 1, 'family', 'steal')); o.famPrice = G.sellPrice(S.pack[slot('dogtag')]);
    const s0 = S.silver, r0 = G.repOf('dawn'), k0 = S.karma.k; o.btn = /black-ret/.test(BK.bldBtn(S, D.BUILDINGS.px_quarter)); BK.returnTags();
    o.silver = S.silver - s0; o.rep = Math.round((G.repOf('dawn') - r0) * 100) / 100; o.dk = S.karma.k - k0; o.left = slot('dogtag'); o.buys = JSON.stringify(D.BUILDINGS.px_quarter.buys);
    return o;`);
  check('[03-6] 軍需帳：收購清單照舊（獸皮、獸肉、軍牌）；遺屬軍牌交出＝不付錢、輕善 +0.5、破曉聲望 +1', s6.plain && s6.famPrice === 0 && s6.btn && s6.silver === 0 && s6.rep === 1 && s6.dk === 0.5 && s6.left < 0 && s6.buys === '["beast","tag"]', s6);

  const s7 = await ev(page, `reset(); noon(); const o = { ref: [] };
    [['hy_market', 'salt'], ['hy_apoth', 'herb_zx'], ['hy_smith', 'ore_fe']].forEach(([b, k]) => { clearPack(); K.addItem(BK.mkItem(k, 1, 'guan', 'steal')); inB('huiyao', b); rndAs(0.9); G.sell(slot(k)); o.ref.push(b + ':' + (slot(k) >= 0 && !S.event)); });
    clearPack(); K.addItem(BK.mkItem('salt', 1, 'guan', 'steal')); inB('huiyao', 'hy_market'); rndAs(0.2); G.sell(slot('salt')); o.wInf = S.wanted.wang && S.wanted.wang.w;
    S.wanted = {}; rndAs(0.3); G.sell(slot('salt')); o.wNo = S.wanted.wang ? S.wanted.wang.w : 0; rndReset(); o.P = D.BLACK.INFORMER;
    return o;`);
  check('[03-7] 灰窯鎮任何店賣記號物都被拒收；每次試賣有眼線 0.25（擲到＝嫌疑，持贓 +8）', s7.ref.every((x) => /:true$/.test(x)) && s7.wInf === 8 && s7.wNo === 0 && s7.P === 0.25, s7);

  const s8 = await ev(page, `reset(); night(); const o = {}; const x = BK.X(); K.addItem(BK.mkItem('beast_core', 1, 'star', 'rob')); const i = slot('beast_core');
    [0, 10, 20].forEach((r) => { x.rep = r; const T = D.BLACK.TIERS[BK.tierOf()]; guishi(); o['r' + r] = [BK.tierOf(), T.c, T.w, T.raid, Math.round(BK.buysHere(D.BUILDINGS.houxiang_0, S.pack[i]) * 10000) / 10000].join('/'); });
    // 突查率：聲望 20 時 0.06（擲 0.059 中、0.061 不中）
    x.rep = 20; x.raidDay = -1; at('houxiang'); rndAs(0.061); G.setTab('houxiang_0'); o.miss = S.townTab === 'houxiang_0' && !S.event;
    x.raidDay = -1; at('houxiang'); rndAs(0.059); G.setTab('houxiang_0'); o.hit = S.event && S.event.dyn.title; o.seized = slot('beast_core') < 0; rndReset();
    return o;`);
  check('[03-8] 黑水聲望 0／10／20 的抽成、洗貨費率、突查率照 3.3 表（0.15/0.30/0.10、0.12/0.28/0.08、0.10/0.25/0.06）', s8.r0 === '0/0.15/0.3/0.1/0.6375' && s8.r10 === '1/0.12/0.28/0.08/0.66' && s8.r20 === '2/0.1/0.25/0.06/0.675' && s8.miss && s8.hit === '鬼市突查' && s8.seized, s8);

  const s9 = await ev(page, `reset(); night(10); const o = {}; const x = BK.X(); x.known.guishi = true; S.silver = 999;
    K.addItem(BK.mkItem('beast_core', 1, 'star', 'rob')); guishi(); BK.washIn(slot('beast_core')); const wd0 = G.Time.wdayOf(S.t);
    night(11); guishi(); o.d1 = BK.washOut(0); night(12); guishi(); o.d2 = BK.washOut(0); o.got = S.pack[slot('beast_core')] && S.pack[slot('beast_core')].washed && !BK.markOf(S.pack[slot('beast_core')]);
    // 逾期：交件後第 9 個黑市日的清晨被收走
    clearPack(); K.addItem(BK.mkItem('beast_core', 1, 'star', 'rob')); night(13); guishi(); BK.washIn(slot('beast_core')); const w = x.wash[0];
    G.Time.emit('time.phase', { to: 'dawn', t: (13 + 8) * 1440 + 5 * 60 }); o.d8 = x.wash.length; G.Time.emit('time.phase', { to: 'dawn', t: (13 + 9) * 1440 + 5 * 60 }); o.d9 = x.wash.length;
    // 最多 6 筆
    x.wash = []; for (let k = 0; k < 7; k++) { clearPack(); K.addItem(BK.mkItem('ore_fe', 1, 'guan', 'steal')); BK.washIn(slot('ore_fe')); } o.n = x.wash.length;
    return o;`);
  check('[03-9] 洗貨：2 日後黑夜才取得到（隔 1 日不行）、取回是洗過的貨；8 日內沒取，第 9 日被收走；最多 6 筆', s9.d1 === false && s9.d2 === true && s9.got && s9.d8 === 1 && s9.d9 === 0 && s9.n === 6, s9);
  check('[03-10] 不改既有物價與既有商店的收購清單（跟擋掉本包的頁面比）', before.prices === after.prices && before.blds === after.blds, before.blds === after.blds ? '' : 'buildings differ');

  // ================= a 段：SPEC-BLACK 11 第 2–7 條 =================
  const a2 = await ev(page, `reset(); night(); const o = {};
    K.addItem({ k: 'salt', n: 3 }); K.addItem(BK.mkItem('salt', 2, 'star', 'rob')); o.stacks = S.pack.filter((it) => it && it.k === 'salt').length;
    o.names = S.pack.filter((it) => it && it.k === 'salt').map((it) => G.itemName(it)).join('|');
    K.addItem(BK.mkItem('salt', 2, 'star', 'rob')); o.stacks2 = S.pack.filter((it) => it && it.k === 'salt').length;
    // 賣掉一部分（黑攤只收超量的違禁；這裡賣贓）：剩下的仍有記號
    inB('heitan', 'heitan_0'); const i = idx((it) => it.k === 'salt' && it.mark); G.sell(i, 1); o.left = S.pack[i] && S.pack[i].n + ':' + (S.pack[i].mark && S.pack[i].mark.o);
    // 查扣只收記號物
    L.openCheck('duyin', 'wang', [{ id: 'stolen' }], {}); L.choose('c_accept'); o.after = S.pack.filter((it) => it && it.k === 'salt').map((it) => it.n + (it.mark ? 'm' : '')).join(',');
    return o;`);
  check('[11-2] 記號物不和同種的乾淨貨疊在一起；賣出一部分後剩下的仍帶記號；查扣只收記號物', a2.stacks === 2 && a2.stacks2 === 2 && /贓・天星貨/.test(a2.names) && a2.left === '3:star' && a2.after === '3', a2);

  const a3 = await ev(page, `reset(); noon(); const o = {};
    const ev0 = { id: 'dyn', h: 'ev_caravan', dest: 'yizhan', block: 'gd', dyn: { opts: [] }, result: null }; S.event = ev0; DY.EV.handlers.ev_caravan.choose(ev0, 'steal');
    const i = idx((it) => BK.markOf(it)); const it = S.pack[i]; o.got = it && it.k + ':' + BK.markOf(it).o; o.goods = D.BLACK.STAR_GOODS.includes(it.k); o.noItem = !D.ITEMS.star_goods;
    inB('heitan', 'heitan_0'); o.stall = G.sellPrice(it) > 0;
    guishi(); night(); o.wash = /black-in-/.test(BK.overlayHtml(S));
    noon(); inB('huiyao', 'hy_market'); const acts = []; DY.bldActs.forEach((f) => (f('hy_market') || []).forEach((a) => acts.push(a))); const g = acts.find((a) => a.k === 'goods');
    const r0 = G.repOf('star'); o.ret = !!g; if (g) g.run(); o.rep = Math.round((G.repOf('star') - r0) * 100) / 100; o.gone = idx((x) => BK.markOf(x)) < 0;
    return o;`);
  check('[11-3] 「趁亂摸貨」改給帶 star 記號的實際貨物（天星貨包不再是物品）：能在黑攤賣、能交鬼市洗、能還給天星（聲望 +1）', a3.goods && /:star$/.test(a3.got) && a3.noItem && a3.stall && a3.wash && a3.ret && a3.rep === 1 && a3.gone, a3);

  const a4 = await ev(page, `reset(); noon(); const o = {};
    o.k0 = ['houxiang', 'cangyan', 'yanlupeng', 'shoupai', 'junpaizhan'].map((n) => G.known(n)).join(','); o.r0 = G.route('huiyao', 'houxiang').length; o.r1 = G.route('chakou', 'yanlupeng').length;
    G.toMap(); K.commit(); o.svg0 = document.querySelectorAll('polyline').length; o.node0 = !!document.querySelector('[data-v=houxiang]');
    BK.unlockYanlu(); o.k1 = ['houxiang', 'cangyan', 'yanlupeng', 'shoupai', 'junpaizhan'].map((n) => G.known(n)).join(',');
    K.commit(); o.svg1 = document.querySelectorAll('polyline').length;
    G.selectDest('houxiang'); K.commit(); o.dk = document.querySelectorAll('.wsvg .wr.on.dk').length; S.dest = null; // DEV-ART2-a（SPEC-ART2 3.4）：暗路平常不畫，走在上面（路線）才畫成淡墨虛線
    const e = G.route('huiyao', 'houxiang'); o.h = G.walkHours(e); o.stops = e.stops.join(',');
    // 實際走：沒遇事的那一次，抵達後巷時沒有關稅盤查
    for (let k = 0; k < 12; k++) { reset(); noon(); BK.unlockYanlu(); K.addItem({ k: 'salt', n: 20 }); at('huiyao'); S.scene = 'map'; G.selectDest('houxiang'); G.travel(); if (S.loc === 'houxiang' && S.scene === 'wild') { o.walked = true; o.toll = 300 - S.silver; break; } }
    return o;`);
  check('[11-4] 暗路解鎖前地圖看不到、尋路不走；解鎖後平常也不畫（DEV-ART2-a），設了目的地才畫成虛線；灰窯鎮經私鹽道到後巷 4 小時，不經過渡陰關關稅', a4.k0 === 'false,false,false,false,false' && a4.r0 === 0 && a4.r1 === 0 && !a4.node0 && a4.k1 === 'true,true,true,true,true' && a4.svg1 === a4.svg0 && a4.dk === 3 && a4.h === 4 && !/duyin/.test(a4.stops) && a4.walked && a4.toll === 10, a4);

  const a5 = await ev(page, `reset(); night(); const o = {}; BK.unlockYanlu(); BK.X().known.guishi = true;
    const w = L.wantedOf('wang'); w.w = 55; w.tier = 3; S.loc = 'yizhan'; o.gate = L.gate('duyin') && S.event && S.event.dyn.text; o.noEnter = !(S.event && S.event.dyn.opts.some((x) => x.k === 'g_fine'));
    S.event = null; at('chakou'); S.scene = 'map'; const p = G.travelPreview('houxiang'); BK.depart('houxiang', p); S.loc = 'houxiang'; o.alley = !BK.arrive('houxiang') && !L.gate('houxiang'); at('houxiang'); o.scene = S.scene;
    BK.X().raidDay = G.Time.wdayOf(S.t); G.setTab('houxiang_0'); o.guishi = S.townTab === 'houxiang_0'; G.setTab(null);
    o.street = BK.toStreet(); o.stay = S.loc;
    return o;`);
  check('[11-5] 重犯：城門進不了渡陰關；能經暗路到後巷、能進鬼市；不敢從後巷回街上', /重犯告示/.test(a5.gate) && a5.noEnter && a5.alley && a5.scene === 'wild' && a5.guishi && a5.street === false && a5.stay === 'houxiang', a5);

  const a6 = await ev(page, `reset(); night(); const o = {}; S.hostility.black = 5; K.addItem(BK.mkItem('beast_core', 1, 'star', 'rob')); const i = slot('beast_core');
    guishi(); o.price = G.sellPrice(S.pack[i]); G.sell(i); o.sold = slot('beast_core') >= 0 && /壞了規矩/.test(lastLog()); o.wash = BK.washIn(i) === false;
    inB('heitan', 'heitan_0'); o.stall = G.sellPrice(S.pack[i]) > 0;
    guishi(); S.silver = 100; BK.payH(); o.payH = [S.hostility.black, 100 - S.silver].join('/');
    S.hostility.black = 15; const t0 = S.t; BK.job(); o.job = [S.hostility.black, (S.t - t0) / 60].join('/');
    S.hostility.black = 0; BK.X().rep = 10; const w = L.wantedOf('wang'); w.w = 40; w.tier = 2; S.silver = 999; BK.fixBlack(); o.fix = [Math.round(S.wanted.wang.w), S.law.favor].join('/');
    const h = BK.overlayHtml(S); o.btns = ['payh', 'job', 'fix'].every((k) => h.includes('black-' + k));
    return o;`);
  check('[11-6] 追殺值 ≥1：鬼市與洗貨拒絕服務、黑攤照常；賠罪（8×H 兩，H 歸 0）、接髒活（H −10）、疏通（黑水聲望 10、王法 −60、欠人情）三個按鈕能用', a6.price === 0 && a6.sold && a6.wash && a6.stall && a6.payH === '0/40' && a6.job === '5/3' && a6.fix === '0/1' && a6.btns, a6);

  const a7 = await ev(page, `reset(); noon(); const o = {};
    o.jur = ['houxiang', 'heitan', 'yanlupeng', 'cangyan', 'shoupai', 'junpaizhan'].map((n) => L.jurAt(n)).join(','); o.edge = L.jurAt(null, null, ['yanlupeng', 'houxiang']);
    at('houxiang'); const r = L.act('steal', { seen: true, detected: true }); o.steal = r.dw;
    at('cangyan'); const k0 = S.karma.k; rndAs(0); BK.openAmb('walker'); BK.choose('demand', S.event); o.rob = S.wanted.wang ? S.wanted.wang.w : 0; o.karma = S.karma.k - k0; rndReset();
    return o;`);
  check('[11-7] JUR_BLACK（後巷、鬼市、黑攤、鹽驢棚、藏鹽谷、收牌攤、軍牌路站與暗路的邊）裡偷竊、劫道不加王法通緝（善惡照記）', a7.jur === 'black,black,black,black,black,black' && a7.edge === 'black' && a7.steal === 0 && a7.rob === 0 && a7.karma === -8, a7);

  // ================= b 段 =================
  const b8 = await ev(page, `reset(); const o = {}; o.p0 = BK.stealP(false); S.attr.shen = 20; S.prof.tou.lv = 25; o.p1 = Math.round(BK.stealP(false) * 100) / 100; o.p1d = Math.round(BK.stealP(true) * 100) / 100;
    S.attr.shen = 10; S.prof.tou.lv = 0; o.p0d = Math.round(BK.stealP(true) * 100) / 100; o.unlocked = !D.PROFS.find((p) => p.id === 'tou').locked; return o;`);
  check('[11-8] 偷竊成功率照 SPEC-02 5.2：身法 10、熟練度 0 時 0.30；身法 20、熟練度 25 時 0.75（偷竊熟練度已解鎖）', b8.p0 === 0.3 && b8.p1 === 0.75 && b8.unlocked, b8);

  const b9 = await ev(page, `reset(); noon(); const o = {};
    const one = (loc, bid) => { clearPack(); inB(loc, bid); const r = G.shopRows().findIndex((row) => G.buyPrice(row) <= 20 && row.stock > 0); rndAs([0.0, 0.99]); const res = BK.steal(r, false); rndReset(); const it = S.pack.find((x) => x && BK.markOf(x)); return it ? BK.markOf(it).o + ':' + BK.markOf(it).c : 'none:' + JSON.stringify(res); };
    o.star = one('huiyao', 'hy_market'); o.again = (() => { G.setTab('hy_market'); const r = G.shopRows().findIndex((row) => G.buyPrice(row) <= 20); return BK.steal(r, false); })();
    o.other = one('huiyao', 'hy_smith'); o.guan = one('poxiao', 'px_quarter');
    // 失手：必被發現，走盤查，罪名偷竊
    clearPack(); noon(7); inB('duyin', 'dy_apoth'); const k0 = S.karma.k; rndAs(0.99); BK.steal(0, false); rndReset(); o.fail = S.event && S.event.law + ':' + S.event.charges.map((c) => c.id).join(','); L.choose('c_accept'); o.w = S.wanted.wang && S.wanted.wang.w; o.k = S.karma.k - k0;
    // 破曉營不辦偷竊（軍規 0）：被發現也沒有盤查
    S.wanted = {}; clearPack(); noon(8); inB('poxiao', 'px_quarter'); rndAs(0.99); BK.steal(G.shopRows().findIndex((row) => G.buyPrice(row) <= 20), false); rndReset(); o.jun = !S.event && !S.wanted.jun;
    // 街上扒錢袋（DEV-FOLK：找一個今天還沒下過手的路人，拿他背包裡的錢袋；每人每天一次）
    reset(); noon(9); at('duyin'); const FO = window.SHL_TOWNSFOLK, tg = FO.anyPurse(); o.pv = tg && FO.bag(tg.key).find((r) => r.rk === 'purse').silver;
    const s0 = S.silver; rndAs([0.0, 0.99]); BK.steal('street', false); rndReset(); o.street = S.silver - s0; o.hit = !!tg && FO.hitToday(tg.key) && !FO.bag(tg.key).some((r) => r.rk === 'purse'); o.next = FO.anyPurse(); o.next = !!o.next && o.next.key !== tg.key;
    return o;`);
  check('[11-9] 店鋪偷到的貨帶對應記號（天星店 star、其他店 star、軍需帳 guan）；同一棟同一天可以再下手（UIC-T1 偷貨定版：不再一天一次，被發現那家今天收架）；失手必被發現走盤查（偷竊 +6、輕惡）；破曉營不辦偷竊；街上扒錢袋（DEV-FOLK 改）：拿到的是那個路人背包裡的錢袋，那一列不見、他今天下過手了，下一次換別人',
    b9.star === 'star:steal' && !!b9.again && typeof b9.again.ok === 'boolean' && b9.other === 'star:steal' && b9.guan === 'guan:steal' && b9.fail === 'check:steal' && b9.w === 6 && b9.k === -2 && b9.jun && b9.pv > 0 && b9.street === b9.pv && b9.hit && b9.next, b9);

  const b10 = await ev(page, `reset(); noon(); const o = { log: [] };
    const win = () => { S.combat.enemies.forEach((e) => G._debug.killEnemy(e)); G._debug.victory(); G.lootDone(); };
    at('gd19'); rndAs(0); BK.openAmb('trader'); BK.choose('fight', S.event); o.foe = S.combat && S.combat.enemies.map((e) => e.name).join(','); win();
    o.goods = S.pack.filter((it) => it && BK.markOf(it) && BK.markOf(it).o === 'star').length; o.w1 = S.wanted.wang && S.wanted.wang.w; o.k1 = S.karma.k; o.felony1 = S.wanted.wang.felony;
    for (let k = 0; k < 2; k++) { at('gd19'); BK.openAmb('walker'); BK.choose('demand', S.event); }
    o.felony3 = S.wanted.wang.felony; o.n = S.wanted.wang.charges.filter((c) => c.id === 'rob').length; rndReset();
    // 遭遇比例
    reset(); noon(); at('gd19'); const cnt = {}; for (let k = 0; k < 300; k++) { noon(20 + k); S.food = 80; S.fat = 0; S.hp = G.maxHp(); at('gd19'); const w = BK.ambush(); cnt[w] = (cnt[w] || 0) + 1; S.event = null; } o.road = cnt;
    const c2 = {}; for (let k = 0; k < 200; k++) { noon(400 + k); S.food = 80; S.fat = 0; S.hp = G.maxHp(); at('sj02'); const w = BK.ambush(); c2[w] = (c2[w] || 0) + 1; S.event = null; } o.trail = c2;
    night(); at('gd19'); o.night = BK.ambush();
    return o;`);
  check('[11-10] 埋伏遇到行商、打贏：得帶 star 記號的貨；官道上被發現＝劫道通緝 +20、中惡（−8）；同一案 3 次以上算重罪', b10.foe === '行商護衛' && b10.goods >= 1 && b10.w1 === 20 && b10.k1 === -8 && !b10.felony1 && b10.n === 3 && b10.felony3, b10);
  check('[7.1] 埋伏的遭遇：官道 行人／行商／巡邏 約 50／30／20%，野徑沒有巡邏；天黑沒有人經過', b10.road.walker > 120 && b10.road.trader > 60 && b10.road.patrol > 35 && !b10.trail.patrol && b10.trail.walker > 110 && b10.night === false, { road: b10.road, trail: b10.trail });

  const b11 = await ev(page, `reset(); noon(); at('yizhan'); const e = G.route('yizhan', 'duyin'); rndAs(0); DY.EV.startRoad([{ key: 'ev_escort_raid', w: 1 }], 'duyin', e);
    const ev0 = S.event; const edge = ev0 && ev0.edge && ev0.edge.join('-'); G.eventChoose('rob'); rndReset(); return { edge, w: S.wanted.wang && S.wanted.wang.w, jur: L.jurAt(null, null, ev0.edge) };`);
  check('[11-11] 鏢車事件的劫道會加通緝（傳事件那條邊，jurAt 判得出王法）', b11.jur === 'wang' && b11.w === 20, b11);

  const b12 = await ev(page, `reset(); noon(); const o = {}; K.addItem(BK.drug('r_mh', 2)); o.drug = BK.isDark(S.pack[idx((x) => x.m && x.m.rid === 'r_mh')]);
    o.p = Math.round((BK.stealP(true) - BK.stealP(false)) * 100) / 100;
    at('gd19'); BK.openAmb('trader'); const op = S.event.dyn.opts.find((x) => x.k === 'drug'); o.opt = op && !op.off; rndAs(0.99); BK.choose('drug', S.event); rndReset(); o.combat = !!S.combat; o.res = S.event && S.event.result;
    o.goods = S.pack.filter((it) => it && BK.markOf(it)).length; o.left = S.pack.reduce((a, it) => a + (it && it.m && it.m.rid === 'r_mh' ? it.n : 0), 0);
    return o;`);
  check('[11-12] 蒙汗藥：偷竊檢定 +0.35；遇到行商下藥免戰、直接拿貨（用掉一份）', b12.drug && b12.p === 0.35 && b12.opt && !b12.combat && /昏睡|打呼/.test(b12.res) && b12.goods >= 1 && b12.left === 1, b12);

  const b13 = await ev(page, `window.SHL._debug.season(false); /* DEV-SEASON：本條驗的是不分季的價，季節市價關掉（SPEC-SEASON 第 9 節的測試開關） */ reset(); noon(); const o = {}; K.addItem(BK.drug('r_mh', 1)); const i = idx((x) => x.m && x.m.rid === 'r_mh'), it = S.pack[i];
    inB('huiyao', 'hy_apoth'); o.apoth = G.sellPrice(it); G.sell(i); o.msg = lastLog(); o.still = !!S.pack[i];
    inB('duyin', 'dy_market'); o.star = G.sellPrice(it);
    night(); guishi(); o.guishi = G.sellPrice(it); o.want = Math.floor(34 * K.priceBonus()); /* SPEC-DARK 4.1（DEV-DARK-b）：鬼市改固定黑價，蒙汗藥 34 */
    return o;`);
  check('[11-13] 一般藥鋪、天星各店拒收暗藥（「這東西不能在這裡賣」）；鬼市照固定黑價收（SPEC-DARK 4.1：蒙汗藥 34）', b13.apoth === 0 && b13.msg === '這東西不能在這裡賣。' && b13.still && b13.star === 0 && b13.guishi === b13.want && b13.guishi > 0, b13);

  const b14 = await ev(page, `reset(); night(); const o = {}; window.SHL_ROUTE.ensure(); S.ident.guilds.xuanhu = { f: 'xuanhu', rank: 1, since: 1, feats: [] }; o.m0 = window.SHL_ROUTE.rankOf('xuanhu');
    K.addItem(BK.drug('r_mh', 2)); guishi(); const i = idx((x) => x.m && x.m.rid === 'r_mh');
    const W0 = K.wrnd; K.wrnd = () => 0.5; G.sell(i, 1); o.m1 = window.SHL_ROUTE.rankOf('xuanhu'); /* SPEC-DARK（DEV-DARK-b）：同行檢舉改擲世界擲骰 */
    K.wrnd = () => 0.05; G.sell(i, 1); K.wrnd = W0; o.m2 = window.SHL_ROUTE.rankOf('xuanhu'); o.log = S.log.slice(-4).map((l) => l.text).join('｜');
    noon(); inB('huiyao', 'hy_apoth'); G.selectShop(0); const s0 = S.silver; G.buy(); o.buy = S.silver === s0; o.banned = /不賣東西給你/.test(lastLog());
    return o;`);
  check('[11-14] 懸壺社成員在鬼市賣暗藥，被眼線發現（0.10）時除名；三處懸壺社入口 30 日內不賣東西', b14.m0 === 1 && b14.m1 === 1 && b14.m2 === -1 && /除了名/.test(b14.log) && b14.buy && b14.banned, b14);

  // ================= 範圍內其他條文 =================
  const c1 = await ev(page, `reset(); noon(); const P = window.SHL_PEDDLER; const clean = { k: 'salt', n: 1 }, dirty = BK.mkItem('salt', 1, 'star', 'rob');
    return { clean: P.sellPrice(clean), dirty: P.sellPrice(dirty), dark: P.sellPrice(BK.drug('r_mh', 1)) > 0 };`);
  check('[Q6] 流浪商人照黑攤 0.50 收記號物（乾淨貨照舊七成）', c1.clean === Math.floor(3 * 0.7) && c1.dirty === Math.floor(3 * 0.5) && c1.dark, c1);

  const c2 = await ev(page, `reset(); night(); const o = {}; const x = BK.X(); guishi(); x.rep = 9; o.r9 = BK.buyRecipe('r_mh'); x.rep = 10; const s0 = S.silver; o.r10 = BK.buyRecipe('r_mh'); o.cost = s0 - S.silver; o.known = G.Craft.knownList('yao').includes('r_mh'); o.again = BK.buyRecipe('r_mh'); return o;`);
  check('[Q9] 鬼市賣暗方：每張 40 兩，黑水聲望 10 以上才買得到，買了就學會', c2.r9 === false && c2.r10 === true && c2.cost === 40 && c2.known && c2.again === false, c2);

  const c3 = await ev(page, `reset(); noon(); const o = {}; /* FIX9 九 17：黑攤只收自己煉的（有 m） */ const CR = window.SHL_CRAFT, RC = CR.recipe('yao', 'r_hp'), pr = CR.product('yao', CR.compute('yao', Object.keys(RC.mats).map((k) => ({ k, q: 'white', n: RC.mats[k] })), [].concat(RC.lead)[0], RC.method), RC, 'white', [], null);
    K.addItem({ k: 'pot_hp', n: 2, m: pr.m || { sk: 'yao', rid: 'r_hp' } }); const own = () => S.pack.findIndex((it) => it && it.k === 'pot_hp' && it.m); inB('heitan', 'heitan_0'); o.price = G.sellPrice(S.pack[own()]); o.want = Math.floor(12 * K.priceBonus()); /* SPEC-DARK 4.1（DEV-DARK-b）：黑攤改固定黑價 12 */
    const k0 = S.karma.k; G.sell(own(), 1); o.dk = S.karma.k - k0; o.aid = window.SHL_DARK.n('heal') === 1; /* 資匪改記流向帳 heal（SPEC-DARK 7.2，取代 aidDay） */
    o.known = BK.X().known.stall + ',' + BK.X().known.yanlu; K.addItem(BK.mkItem('ore_fe', 1, 'guan', 'steal')); G.sell(slot('ore_fe')); o.guishi = BK.X().known.guishi; return o;`);
  check('[8.2、FIX9 九 17] 黑攤（斷路幫）收自己煉的金創藥水、解毒丸（SPEC-DARK 4.1：固定 12、10）：資匪＝中惡（黑市成交沒人看見，−4）、記進流向帳 heal', c3.price === c3.want && c3.dk === -4 && c3.aid, c3);
  check('[3.5] 引薦：黑攤成交 1 次＝知道私鹽道（與軍牌路）；黑攤或鹽驢棚累計成交 2 次＝鬼市口信', c3.known === 'true,true' && c3.guishi === true, c3);

  const c4 = await ev(page, `reset(); noon(); const o = {}; inB('duyin', 'dy_inn'); o.btn = /black-ask/.test(BK.bldBtn(S, D.BUILDINGS.dy_inn)); const s0 = S.silver; BK.askYanlu(); o.cost = s0 - S.silver; o.known = BK.X().known.yanlu;
    inB('huiyao', 'hy_board'); o.e0 = /black-expose/.test(BK.bldBtn(S, D.BUILDINGS.hy_board)); BK.X().known.guishi = true; const k0 = S.karma.k; BK.expose(); o.dk = S.karma.k - k0; o.id = S.karma.log.slice(-1)[0].id; o.H = S.hostility.black; o.until = BK.X().exposeUntil - G.Time.wdayOf(S.t);
    // 揭發之後突查率 ×2（聲望 0：0.10 → 0.20）
    night(); K.addItem(BK.mkItem('ore_fe', 1, 'guan', 'steal')); BK.X().raidDay = -1; S.hostility.black = 0; at('houxiang'); rndAs(0.15); G.setTab('houxiang_0'); o.raid = S.event && S.event.dyn.title; rndReset();
    return o;`);
  check('[3.5／9] 關下酒肆打聽〈鹽驢〉（5 兩）＝知道私鹽道；知道鬼市後可在鎮衙告發：中善（+1.5，善惡 0–29 一天上限 1.2）、追殺值 +30、之後 3 個黑市日突查率 ×2', c4.btn && c4.cost === 5 && c4.known && !c4.e0 && c4.dk === 1.2 && c4.id === 'expose_hs' && c4.H === 30 && c4.until === 3 && c4.raid === '鬼市突查', c4);

  const c5 = await ev(page, `reset(); noon(); const o = {}; K.addItem(BK.drug('r_mh', 1)); L.wantedOf('wang').w = 30; L.wantedOf('wang').tier = 2; L.arrest('wang', { at: 'huiyao' });
    o.case = !!S.case; K.commit(); o.btn = !!document.querySelector('[data-testid=black-jail]');
    rndAs(0.4); BK.jailEscape(); rndReset(); o.free = !S.case && S.scene === 'map'; o.w = S.wanted.wang.w;
    reset(); noon(); K.addItem(BK.drug('r_mh', 1)); L.wantedOf('wang').w = 30; L.arrest('wang', { at: 'huiyao' }); rndAs(0.6); BK.jailEscape(); rndReset(); o.stay = !!S.case; o.w2 = S.wanted.wang.w; o.once = BK.jailBtn(S.case) === '';
    return o;`);
  check('[8.1] 被押解途中身上有蒙汗藥：多一個「脫身」（0.5）；成功＝逃跑成功、失敗＝罪加拒捕，只能試一次', c5.case && c5.btn && c5.free && c5.w === 40 && c5.stay && c5.w2 === 40 && c5.once, c5);

  const c6 = await ev(page, `reset(); noon(); const o = {};
    // 黑攤只收超量的違禁：鹽 20 件只賣得掉 4 件
    K.addItem({ k: 'salt', n: 20 }); inB('heitan', 'heitan_0'); o.p = G.sellPrice(S.pack[slot('salt')]); G.sell(slot('salt')); o.left = BK.cargo().q;
    // 鹽驢棚：超量的鹽 0.765
    clearPack(); K.addItem({ k: 'salt', n: 20 }); BK.unlockYanlu(); inB('yanlupeng', 'yanlupeng_0'); o.yanlu = G.sellPrice(S.pack[slot('salt')]); o.yWant = Math.floor(9 * 0.765);
    // 收牌攤：軍牌照撿骨師、遺屬軍牌 ×0.80、白虎記號拒收
    clearPack(); inB('shoupai', 'shoupai_0'); K.addItem({ k: 'dogtag', n: 1 }); K.addItem(BK.mkItem('dogtag', 1, 'family', 'steal')); K.addItem(BK.mkItem('dogtag', 1, 'guan', 'steal'));
    o.tags = S.pack.filter((x) => x && x.k === 'dogtag').map((x) => G.sellPrice(x)).join(','); o.tWant = [Math.floor(13 * 1.15), Math.floor(13 * 0.8), 0].join(',');
    // 稅卡 GD-40 只查記號物：查到就停在稅卡盤查
    clearPack(); K.addItem(BK.mkItem('ore_fe', 1, 'guan', 'steal')); at('duyin'); rndAs(0); const st = BK.depart('poxiao', G.travelPreview('poxiao')); S.loc = st; o.stop = st; o.chk = BK.arrive(st) && S.event && S.event.dyn.title; rndReset();
    clearPack(); K.addItem({ k: 'salt', n: 30 }); at('duyin'); rndAs(0); o.salt = BK.depart('poxiao', G.travelPreview('poxiao')); rndReset();
    return o;`);
  check('[3.2] 黑攤、鬼市只收超量的違禁（鹽 20 件賣掉 4 件）；鹽驢棚照 0.765 收超量的鹽；收牌攤：軍牌照撿骨師、遺屬軍牌 ×0.80、白虎記號拒收', c6.p > 0 && c6.left === 16 && c6.yanlu === c6.yWant && c6.tags === c6.tWant, c6);
  check('[4.3] 關前稅卡 GD-40 用同一公式只查記號物（查到停在稅卡盤查）；超量的鹽不查', c6.stop === 'gd40' && /查驗/.test(c6.chk) && c6.salt === null, c6);

  const c7 = await ev(page, `reset(); noon(); const o = {}; at('chakou'); o.toll = G.travelPreview('chishi').toll; o.stops = G.travelPreview('chishi').edges.stops.join(',');
    S.silver = 1; S.scene = 'map'; G.selectDest('chishi'); G.travel(); o.ev = S.event && S.event.dyn.title; o.opt = S.event && S.event.dyn.opts.map((x) => x.label).join(','); G.eventChoose('force'); o.fight = S.combat && S.combat.enemies.map((e) => e.id).join(',');
    S.combat = null; const R = S.world.region, c0 = R.crew; R.crew = 0; at('chakou'); o.free = G.travelPreview('chishi').toll; R.crew = c0;
    const sum = D.EDGES.filter((e) => e.orig === 'chakou-chishi').reduce((a, e) => a + e.h, 0); o.h = sum;
    return o;`);
  check('[SPEC-NODE Q3] 岔口路障（YJ-04）：插在岔口往赤石廢礦的路上（時數守恆 2），斷路幫收 3 兩買路錢；錢不夠硬闖＝跟斷路幫打；據點被端（人手 0）後不收', c7.toll === 3 && /luzhang/.test(c7.stops) && /買路錢/.test(c7.ev) && /硬闖/.test(c7.opt) && c7.fight === 'bandit,bandit' && c7.free === 0 && c7.h === 2, c7);

  const c8 = await ev(page, `reset(); night(20); const o = {}; K.addItem(BK.mkItem('beast_core', 2, 'star', 'rob')); guishi(); G.sell(slot('beast_core'));
    const x = BK.X(); o.val = x.stats.fenceValueToday; o.r0 = x.rep; G.Time.emit('time.phase', { to: 'dawn', t: 21 * 1440 + 300 }); o.r1 = x.rep; G.Time.emit('time.phase', { to: 'dawn', t: 22 * 1440 + 300 }); o.r2 = x.rep; return o;`);
  check('[3.3] 黑水聲望：每個黑市日結一次，rep += min(3, floor(當日鬼市成交原價 / 12))（110 兩 → +3）', c8.val === 110 && c8.r0 === 0 && c8.r1 === 3 && c8.r2 === 3, c8);

  const c9 = await ev(page, `reset(); noon(); const o = {}; at('duyin'); K.commit(); o.btn = !!document.querySelector('[data-testid=black-alley]'); G.state && null;
    BK.toAlley(); o.loc = S.loc + ':' + S.scene; o.t = S.t; BK.toStreet(); o.back = S.loc + ':' + S.scene + ':' + (S.t === o.t);
    BK.toAlley(); G.toMap(); o.map = S.loc; return o;`);
  check('[4.1] 後巷不接路網：從渡陰關街上點「後巷」直接進去、不花時間；回街上不查驗；還不知道暗路時從後巷出去＝回到渡陰關', c9.btn && c9.loc === 'houxiang:wild' && c9.back === 'duyin:town:true' && c9.map === 'duyin', c9);

  // ================= 截圖 =================
  await ui(page, `reset(); noon(30); at('duyin')`); await shot(page, 'devblack-01-duyin-street-alley.png');
  await ui(page, `night(30); BK.X().known.guishi = true; at('houxiang')`); await shot(page, 'devblack-02-houxiang-alley.png');
  await ui(page, `K.addItem(BK.mkItem('beast_core', 1, 'star', 'rob')); K.addItem({ k: 'salt', n: 20 }); guishi()`); await shot(page, 'devblack-03-guishi-shop.png');
  await ui(page, `S.overlay = 'black'`); await shot(page, 'devblack-04-guishi-panel.png', true);
  await ui(page, `S.overlay = null; noon(31); inB('heitan', 'heitan_0')`); await shot(page, 'devblack-05-heitan-stall.png');
  await ui(page, `reset(); noon(31); inB('huiyao', 'hy_market'); S.overlay = 'black'`); await shot(page, 'devblack-06-steal-overlay.png', true);
  await ui(page, `S.overlay = null; at('gd19')`); await shot(page, 'devblack-07-gd19-ambush-btn.png');
  await ui(page, `BK.openAmb('trader')`); await shot(page, 'devblack-08-ambush-trader.png');
  await ui(page, `reset(); noon(31); K.addItem({ k: 'salt', n: 20 }); at('yizhan'); rndAs(0); BK.depart('duyin', G.travelPreview('duyin')); S.loc = 'duyin'; BK.arrive('duyin'); rndReset()`); await shot(page, 'devblack-09-checkpoint-duyin.png');
  await ui(page, `reset(); noon(31); BK.unlockYanlu(); at('chakou'); G.toMap(); G.selectDest('houxiang')`);
  await page.evaluate(() => window.SHL_WMAP && window.SHL_WMAP.setView({ cx: 163, cy: 141, z: 32 }, 0)); await shot(page, 'devblack-10-map-dark-road.png', true);
  await ui(page, `reset(); noon(32); at('chakou'); S.silver = 1; S.scene = 'map'; G.selectDest('chishi'); G.travel()`); await shot(page, 'devblack-11-luzhang-toll.png');

  check('[全程] 沒有 console 錯誤', errs.length === 0, errs.slice(0, 5));
  await browser.close(); srv.close();
  const fail = results.filter((r) => !r.ok).length;
  console.log('\n結果：' + (results.length - fail) + '/' + results.length + ' PASS' + (fail ? '，' + fail + ' FAIL' : ''));
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
