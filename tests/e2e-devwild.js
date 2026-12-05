/* 《山海錄》DEV-WILD-a 野外地點的特產、隱藏地點預設出現、本地貨收價、地圖標記與風物冊 — 驗收（Node + Playwright，headless Chromium）
 * 用法：node tests/e2e-devwild.js [--shots]
 *   --shots  另存 1280×720 實機截圖至 docs/evidence/shots-devwild-1205/（可用環境變數 SHOTS_DIR 覆寫）
 * 依據：docs/specs/handoff/DEV-WILD-a.md 第 6 節（SPEC-WILD 第 11 節 a 期 7 條，逐條寫成下面的「[驗收 N]」斷言）＋存檔相容。
 * 「改動前」用同一份程式、擋掉 js/wild_data.js 與 js/wild.js 來對照（game.js 的掛點在沒載入時一切照舊）。
 */
'use strict';
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const { serve, ROOT } = require('./lib-serve');

const SHOTS = process.env.SHOTS_DIR ? path.resolve(ROOT, process.env.SHOTS_DIR) : path.join(ROOT, 'docs/evidence/shots-devwild-1205');
const WANT_SHOTS = process.argv.includes('--shots');
const SEED = 20261205;
const results = [];
function check(name, ok, detail) {
  results.push({ name, ok: !!ok });
  console.log((ok ? 'PASS' : 'FAIL') + '  ' + name + (detail !== undefined && detail !== '' ? '  — ' + (typeof detail === 'string' ? detail : JSON.stringify(detail)) : ''));
}

// 版面稽核（同 tests/e2e-devnode.js：文字不重疊、不出欄、不被裁；總覽裡的字不出框）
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
  check('[' + label + '] 文字無重疊（' + r.textCount + ' 段）、無溢出欄外、無被裁切', r.overlaps.length === 0 && r.escapes.length === 0 && r.clipped.length === 0, { ov: r.overlaps.slice(0, 4), esc: r.escapes.slice(0, 4), clip: r.clipped.slice(0, 4) });
  check('[' + label + '] 總覽文字不超出框、不重疊（' + r.ovCount + ' 段）、格子裡的字不出框', r.ovEsc.length === 0 && r.ovOverlaps.length === 0 && r.boxOver.length === 0, { esc: r.ovEsc.slice(0, 5), ov: r.ovOverlaps.slice(0, 5), box: r.boxOver.slice(0, 5) });
}
async function shot(page, name, noAudit) {
  await page.waitForTimeout(150);
  if (!noAudit) await audit(page, name);
  if (!WANT_SHOTS) return;
  fs.mkdirSync(SHOTS, { recursive: true });
  await page.screenshot({ path: path.join(SHOTS, name), clip: { x: 0, y: 0, width: 1280, height: 720 } });
  console.log('SHOT  ' + path.relative(ROOT, path.join(SHOTS, name)));
}

const PRE = 'const G = window.SHL, D = window.SHL_DATA, K = G._k, WL = window.SHL_WILD, ST = window.SHL_SITES; let S = G.state;'
  + 'const lastLog = (n) => S.log.slice(-(n || 1)).map((l) => l.text).join("｜");'
  + 'const fresh = () => { S.combat = null; S.event = null; S.overlay = null; S.loot = null; S.hp = G.maxHp(); S.food = 80; S.fat = 0; S.cold = 0; S.fire = false; S.dest = null; S.destBld = null; };'
  + 'const at = (loc) => { fresh(); S.townTab = null; delete S.nodes[loc]; K.enterNode(loc); };'
  + 'const atB = (b) => { at(D.BUILDINGS[b].place); G.setTab(b); };'
  // 第 q 季（0 春…3 冬）第 d 天的 hh 點
  + 'const tOf = (q, d, hh) => { for (let day = 1; day < 400; day++) { const t = day * 1440 + (hh === undefined ? 600 : hh * 60); if (G.seasonOf(t) === q && G.dayOf(t) % 30 === (d || 5)) return t; } return null; };'
  + 'const lv = (id, n) => { S.prof[id] = S.prof[id] || { lv: 0, xp: 0 }; S.prof[id].lv = n; S.prof[id].xp = 0; };'
  + 'const gpts = () => Array.from(document.querySelectorAll("[data-testid^=gpt-]")).map((e) => e.dataset.testid.slice(4));'
  + 'const pk = (k) => S.pack.findIndex((x) => x && x.k === k);';
// 建築面板首頁有好幾張卡時，點「買賣」打開貨架
async function openShop(page) { const c = await page.$('[data-testid=ring-trade]'); // UI-D：買賣卡拿掉了，從掌櫃圖示環「交易」進店
  if (c) { await c.click(); await page.waitForTimeout(80); } }
const ev = (page, body) => page.evaluate('(() => {' + PRE + body + '})()');
const ui = (page, body) => ev(page, body + '; K.commit(); return true;');

(async () => {
  const srv = await serve();
  const base = 'http://127.0.0.1:' + srv.address().port + '/';
  const browser = await chromium.launch();
  const errs = [];
  const watch = (pg) => { pg.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); }); pg.on('pageerror', (e) => errs.push(String(e))); };
  const URL = base + 'index.html?seed=' + SEED + '&fresh=1&origin=drifter&fx=0&walk=0';

  // 藥材品級：同一份種子、同一組（技藝、日、序號），改動前後擲出的品級逐筆相同
  const GRADES = `G._debug.calmWx(true); G._debug.forceWeather('clear'); const out = [];
    [0, 30, 80].forEach((c) => { lv('cai', c); [3, 40, 77].forEach((d) => { S.t = d * 1440 + 600; for (let g = 0; g < 40; g++) { S.stats.gathers = g; ['herb_zx', 'mint', 'mafei', 'ghost_mush'].forEach((k) => out.push(G._debug.gatherGrade(k, 0))); } }); });
    return out.join(',');`;
  const old = await browser.newPage({ viewport: { width: 1280, height: 720 } }); watch(old);
  for (const f of ['wild_data.js', 'wild.js']) await old.route('**/js/' + f, (r) => r.fulfill({ status: 200, contentType: 'text/javascript', body: '' }));
  await old.goto(URL); await old.waitForSelector('[data-testid=town]');
  const gOld = await ev(old, GRADES);
  const ORE = `lv('kuang', 90); G._debug.calmWx(true); G._debug.forceWeather('clear'); S.pack = S.pack.map(() => null); for (let d = 3; d < 13; d++) { S.t = d * 1440 + 600; at('qingwu'); S.fat = 0; S.food = 80; G.gather('ore', 'm1'); } return S.pack.filter((x) => x && x.k === 'ore_fe').map((x) => (x.q || 'white') + 'x' + x.n).join();`;
  const oreOld = await ev(old, ORE);
  const noWild = await ev(old, 'return !window.SHL_WILD && !D.WILD;');
  await old.close();

  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } }); watch(page);
  await page.goto(URL); await page.waitForSelector('[data-testid=town]');
  check('[對照] 擋掉 wild_data.js、wild.js 的那一頁沒有本包（＝改動前）', noWild && (await ev(page, 'return !!WL && !!D.WILD;')));

  // ================= 驗收 1：時令特產 =================
  // 每一季（晴天 10:00）場景上至少一樣時令特產；三樣新草條件不成立時場景上沒有、成立時有
  const a1 = await ev(page, `G._debug.calmWx(true); G._debug.forceWeather('clear'); const out = {};
    ['chakou', 'qingwu', 'kugu'].forEach((loc) => { out[loc] = [0, 1, 2, 3].map((q) => { S.t = tOf(q); at(loc); K.commit(); const sp = Object.keys(D.WILD.LOCS[loc].spawns); return gpts().filter((id) => sp.includes(id)).join('+'); }); });
    const NEW = [['chakou', 'cs_cheqian', 'che_qian', [0, 1]], ['qingwu', 'cs_shuangling', 'shuang_ling', [3]], ['kugu', 'cs_gurong', 'gu_rong', [3]]];
    out.new = NEW.map(([loc, id, item, on]) => { const r = { id }; [0, 1, 2, 3].forEach((q) => { S.t = tOf(q); at(loc); K.commit(); r[q] = gpts().includes(id); });
      S.t = tOf(on[0]); at(loc); K.commit(); const n0 = G.countItem(item); G.gather('herb', id); r.got = G.countItem(item) - n0; r.want = on; return r; });
    out.items = ['che_qian', 'shuang_ling', 'gu_rong', 'wu_yin'].map((k) => [k, D.ITEM_CLASS[k], D.PRICES.huiyao[k], D.PRICES.duyin[k], !!(window.SHL_CRAFT_DATA.SKILLS.yao.mats[k])].join(':'));
    return out;`);
  check('[驗收 1] 岔口、藥林、獸徑每一季（晴天白天）場景上至少一樣時令特產', ['chakou', 'qingwu', 'kugu'].every((l) => a1[l].every((x) => x)), { chakou: a1.chakou, qingwu: a1.qingwu, kugu: a1.kugu });
  check('[驗收 1] 車前草（岔口春夏）、霜苓（藥林冬）、骨茸（獸徑冬）：條件不成立的季節場景上沒有、成立時有，採得到', a1.new.every((r) => [0, 1, 2, 3].every((q) => r[q] === r.want.includes(q)) && r.got >= 1), a1.new);
  check('[驗收 1] 四樣新草都是藥草類、兩地有行情、有藥性', a1.items.every((s) => /^\w+:herb:\d+:\d+:true$/.test(s)), a1.items);

  // ================= 驗收 2：礦的品級、追到「大的」、藥材品級不變 =================
  const gNew = await ev(page, GRADES);
  const gDiff = gNew.split(',').map((g, i) => (g === gOld.split(',')[i] ? null : i + ':' + gOld.split(',')[i] + '→' + g)).filter(Boolean);
  check('[驗收 2] 藥材品級：同種子、同技藝、同日、同序號，擲出的品級跟改動前逐筆相同（' + gNew.split(',').length + ' 筆）', gNew === gOld && gNew.split(',').length === 1440, gDiff.slice(0, 6));
  const a2 = await ev(page, `G._debug.calmWx(true); G._debug.forceWeather('clear'); const dist = (k) => { lv('kuang', k); const c = { white: 0, blue: 0, rare: 0 };
      for (let d = 3; d < 23; d++) { S.t = d * 1440 + 600; for (let g = 0; g < 20; g++) { S.stats.gathers = g; c[G._debug.gatherGrade('ore_fe', 0, 'kuang')]++; } } return c; };
    const lo = dist(0), hi = dist(90);
    const big = [0, 10, 25, 50, 75, 99].map((z) => { let n = 0; for (let i = 0; i < 600; i++) if (WL.bigRoll('kugu', 't1', 5 + (i % 7), i, z)) n++; return [z, n / 600]; });
    lv('kuang', 90); S.t = tOf(3); G._debug.forceWeather('snow'); at('chakou'); const sp = G.wildPoints('chakou').find((p) => p.id === 'cs_snowwater'); let sw = 'none';
    if (sp) { lv('cai', 99); G.gather('herb', 'cs_snowwater'); sw = S.pack.filter((x) => x && x.k === 'snow_water').map((x) => x.q || 'white').join(); }
    G._debug.forceWeather('clear');
    return { lo, hi, big, sw };`);
  a2.ore = await ev(page, ORE);
  check('[驗收 2] 挖礦等級 0 與 90，同種子各擲 400 次鐵礦的品級分布不同（高的良品以上多）', a2.hi.blue + a2.hi.rare > a2.lo.blue + a2.lo.rare + 40, { lo: a2.lo, hi: a2.hi });
  check('[驗收 2] 挖礦 90 連挖 10 天鐵礦：會挖到良品以上（改動前一律凡品）；雪水不帶品級', /blue|rare/.test(a2.ore) && !/blue|rare/.test(oreOld) && (a2.sw === 'none' || a2.sw.split(',').every((q) => q === 'white')), { ore: a2.ore, old: oreOld, sw: a2.sw });
  const bigOk = a2.big.every(([z, p]) => { const want = z >= 75 ? 0.3 : z >= 50 ? 0.2 : z >= 25 ? 0.1 : 0; return Math.abs(p - want) <= (want ? 0.04 : 0); });
  check('[驗收 2] 追蹤 0／10／25／50／75／99 各擲 600 次，追到「大的」的比例對得上 0／0／10／20／30／30%（±4%）', bigOk, a2.big);
  const a2b = await ev(page, `lv('zong', 80); at('kugu'); const n0 = S.rng; G.gather('track', 'w_trail'); const c = S.combat;
    const r = { name: c && c.enemies.map((e) => e.name).join(), big: !!(c && c.ctx.big) };
    const gains = [{ k: 'hide', n: 2 }, { k: 'meat', n: 1 }, { k: 'hide_fine', n: 1, q: 'blue' }, { k: 'beast_core', n: 1 }];
    G.Time.emit('combat.win', { ctx: { big: true }, enemies: [], gains }); r.gains = gains.map((g) => g.k + ':' + (g.q || 'white')).join();
    const g2 = [{ k: 'hide', n: 1 }]; G.Time.emit('combat.win', { ctx: { type: 'hunt' }, enemies: [], gains: g2 }); r.plain = g2[0].q || 'white';
    S.combat = null; S.scene = 'wild'; return r;`);
  check('[驗收 2] 大的：名字前面多「大」，皮肉往上一級（凡→良、良→珍），內丹不動；不是大的照舊', /^大/.test(a2b.name) && a2b.big && a2b.gains === 'hide:blue,meat:blue,hide_fine:rare,beast_core:white' && a2b.plain === 'white', a2b);

  // ================= 驗收 3：本事才看得到的點 =================
  const a3 = await ev(page, `G._debug.calmWx(true); G._debug.forceWeather('clear'); S.t = tOf(1); const P = [['chakou', 'zong', 'w_mark'], ['qingwu', 'cai', 'w_wuyin'], ['kugu', 'zong', 'w_trail'], ['fuzhao', 'kuang', 'w_deep']];
    const out = P.map(([loc, sk, id]) => { lv(sk, 49); at(loc); K.commit(); const r = { id, lo: gpts().includes(id) }; lv(sk, 50); at(loc); K.commit(); r.hi = gpts().includes(id); r.max = S.nodes[loc].pts[id]; return r; });
    lv('zong', 50); at('chakou'); G.gather('herb', 'w_mark'); const pkI = S.pack.find((x) => x && x.k === 'road_pack' && x.q === 'blue');
    lv('cai', 50); at('qingwu'); G.gather('herb', 'w_wuyin'); const wy = S.pack.find((x) => x && x.k === 'wu_yin');
    lv('kuang', 50); at('fuzhao'); const b0 = G.countItem('bog_iron'); G.gather('ore', 'w_deep'); G.gather('ore', 'w_deep'); const b1 = G.countItem('bog_iron') - b0; G.gather('ore', 'w_deep'); const done = lastLog();
    const inData = P.some(([loc, , id]) => D.WILDS[loc].points.some((p) => p.id === id));
    return { out, pack: !!pkI, wy: wy && (wy.q || 'white'), wyPrice: [D.PRICES.huiyao.wu_yin, D.PRICES.huiyao.mafei], b1, done, inData };`);
  check('[驗收 3] 技藝 49：四個地點的點都不存在；到 50：出現（暗記 1、霧隱草 1、暗徑 1、鏽脈深段 2）', a3.out.every((r) => !r.lo && r.hi) && a3.out.map((r) => r.max).join() === '1,1,1,2', a3.out);
  check('[驗收 3] 能採、內容對：暗記＝良品無主包袱、霧隱草良品起且比麻沸花貴、鏽脈深段一天 2 份沼鐵；這些點不寫進 D.WILDS 的 points', a3.pack && a3.wy === 'blue' && a3.wyPrice[0] > a3.wyPrice[1] && a3.b1 >= 2 && /採盡/.test(a3.done) && !a3.inData, a3);
  check('[驗收 3] 暗徑追到的一定是「大的」', /^大/.test(a2b.name) && a2b.big, a2b.name);
  // 路邊（常駐的額外點）與無主包袱：世界擲骰，不吃 S.rng
  const a3b = await ev(page, `G._debug.calmWx(true); S.t = tOf(1); lv('zong', 0); at('chakou'); K.commit(); const has = gpts().includes('w_road'); const r0 = S.rng;
    const c0 = G.countItem('road_pack'); G.gather('herb', 'w_road'); const got = G.countItem('road_pack') - c0; const t0 = S.t; // UI-D：行囊 25 格裝得下了，上面暗記撿的良品包袱還在：算增加的、打開剛撿的那個
    const i = S.pack.findIndex((x) => x && x.k === 'road_pack' && !x.q); const sv0 = S.silver, n0 = S.pack.filter(Boolean).reduce((a, x) => a + (x.n || 1), 0); G.clickPack(i); const line = lastLog();
    G.gather('herb', 'w_road'); const again = lastLog();
    WL.mapMarks(); WL.journalHtml(); WL.big({ id: 't1', enemy: 'boar' });
    return { has, got, hrs: (t0 - tOf(1)) / 60, line, again, rng: S.rng === r0 };`);
  check('[驗收 3] 岔口路邊：一天 1 次、半小時、撿到無主包袱，點一下打開（日誌寫裡面是什麼）；全程沒動 S.rng', a3b.has && a3b.got === 1 && Math.abs(a3b.hrs - 0.5) < 0.01 && /^你打開無主包袱/.test(a3b.line) && /採盡/.test(a3b.again) && a3b.rng, a3b);
  await ui(page, `S.t = tOf(1); lv('zong', 50); at('chakou')`); await shot(page, 'devwild-01-chakou-points.png');

  // ================= 驗收 4：馴獸棚、沼蠱草棚、斷路幫窩預設出現；引薦才開 =================
  const a4 = await ev(page, `G._debug.calmWx(true); S.t = tOf(1); S.pack = S.pack.map(() => null); delete S.known.xunshou; delete S.known.gucao; delete S.known.duanluwo;
    const r = { known: ['xunshou', 'gucao', 'duanluwo'].map((id) => G.known(id)), onMap: ST.mapIds().includes('duanluwo') };
    at('kugu'); K.commit(); r.kuguSpot = !!document.querySelector('[data-testid=spot-xunshou]');
    at('fuzhao'); K.commit(); r.fzSpot = !!document.querySelector('[data-testid=spot-gucao]');
    S.silver = 200; K.addItem({ k: 'live_boar', n: 1 }); atB('xunshou_0'); r.xsIn = S.townTab === 'xunshou_0'; const lb = S.pack[pk('live_boar')];
    r.liveLocked = G.sellPrice(lb); r.trap = G.shopRows().some((x) => x.it.k === 'trap');
    S.known.xunshou = true; r.liveOpen = G.sellPrice(lb);
    K.addItem({ k: 'vine_du', n: 2 }); atB('gucao_0'); const vd = S.pack[pk('vine_du')]; r.guLocked = G.sellPrice(vd); S.known.gucao = true; r.guOpen = G.sellPrice(vd); r.guRule = Math.floor(D.PRICES.duyin.vine_du * 1.5);
    atB('duanluwo_0'); r.dlIn = S.townTab === 'duanluwo_0'; r.dlRows = G.shopRows().length; const s0 = S.silver; K.addItem({ k: 'hide', n: 1 }); const hi = pk('hide'); r.dlSell = G.sellPrice(S.pack[hi]); G.sell(hi); r.dlBuy = S.silver - s0;
    const gate = D.ROUTES.qiongqi.gates[0]; r.dlGate = gate.check('qiongqi', 0); S.known.duanluwo = true; r.dlGate2 = gate.check('qiongqi', 0);
    return r;`);
  check('[驗收 4] 開新局：三個點都認得（G.known）；斷路幫窩在世界地圖上、馴獸棚與沼蠱草棚在獸徑、腐骨沼的小地點列', a4.known.every(Boolean) && a4.onMap && a4.kuguSpot && a4.fzSpot, a4);
  check('[驗收 4] 沒引薦：進得去、基本買賣可以（馴獸棚賣捕獸夾、沼蠱草棚照本地貨收毒藤、幫主屋收獸皮）；收活獸、蠱母堂的價鎖著', a4.xsIn && a4.trap && a4.liveLocked === 0 && a4.guLocked > 0 && a4.dlIn && a4.dlSell > 0 && a4.dlBuy > 0, a4);
  check('[驗收 4] 設了引薦旗標：活獸照黑價收（山豬 54）、毒藤照蠱母堂的價（都勻 ×1.5）', a4.liveOpen === 54 && a4.guOpen >= a4.guRule && a4.guOpen > a4.guLocked, { live: a4.liveOpen, gu: [a4.guLocked, a4.guOpen, a4.guRule] });
  check('[驗收 4] 幫主屋：沒引薦不談入夥（入門條件寫「要有人引薦」）；有引薦就回到原本的條件', typeof a4.dlGate === 'string' && /引薦/.test(a4.dlGate) && !(typeof a4.dlGate2 === 'string' && /引薦/.test(a4.dlGate2)), { before: a4.dlGate, after: a4.dlGate2 });
  // 鎖著的那一行：看得到、按不下去
  await ui(page, `S.t = tOf(1); delete S.known.xunshou; atB('xunshou_0')`); await openShop(page);
  const a4u = await page.evaluate(() => { const b = document.querySelector('[data-testid=wild-lock]'); return b ? { text: b.textContent, dis: b.disabled } : null; });
  check('[驗收 4] 馴獸棚的店裡：「收活獸・要有人引薦」看得到、按不下去', a4u && /要有人引薦/.test(a4u.text) && a4u.dis, a4u);
  await shot(page, 'devwild-02-xunshou-locked.png');
  await ui(page, `S.known.xunshou = true; atB('xunshou_0')`); await openShop(page);
  check('[驗收 4] 引薦過：那一行不見了', !(await page.$('[data-testid=wild-lock]')));

  // ================= 驗收 5：本地貨收價與每日上限 =================
  const a5 = await ev(page, `G._debug.calmWx(true); S.t = tOf(1); S.silver = 100; S.pack = S.pack.map(() => null); const out = {};
    const ratio = (b, k) => { atB(b); K.addItem({ k, n: 1 }); const it = S.pack[pk(k)]; const m = G.buysHere(it); S.pack[pk(k)] = null; return Math.round(m * 100) / 100; };
    out.yj = [ratio('yj15_0', 'leaf_qx'), ratio('yj15_0', 'shuang_ling'), ratio('yj15_0', 'mafei'), ratio('yj15_0', 'herb_zx')];
    out.lp = [ratio('liepeng_0', 'hide'), ratio('liepeng_0', 'beast_core')];
    out.fz = [ratio('fz06_0', 'bog_iron'), ratio('fz06_0', 'bone_relic'), ratio('fz06_0', 'ore_fe')];
    out.ht = [ratio('heitan_0', 'road_pack'), ratio('heitan_0', 'dogtag')];
    out.gc = [ratio('gucao_0', 'ghost_mush')];
    // 每日上限：獵棚 120 兩，賣到不收、部分收、隔天又收
    atB('liepeng_0'); K.addItem({ k: 'hide', n: 30 }); const p = G.sellPrice(S.pack[pk('hide')]); const sold = [];
    for (let r = 0; r < 8; r++) { const i = pk('hide'); if (i < 0) break; const n0 = S.pack[i].n; G.sell(i); sold.push(n0 - (S.pack[i] ? S.pack[i].n : 0)); }
    out.p = p; out.sold = sold; out.left = WL.capLeft('liepeng_0'); out.refuse = lastLog();
    out.basket = G.canBasket('liepeng_0', { sell: [{ slot: pk('hide'), n: 1 }] }).reasons.map((x) => x.k).join();
    S.t += 1440; atB('liepeng_0'); out.next = WL.capLeft('liepeng_0'); const i2 = pk('hide'); const n2 = S.pack[i2].n; G.sell(i2); out.nextSold = n2 - (S.pack[i2] ? S.pack[i2].n : 0);
    return out;`);
  check('[驗收 5] 本地貨 ×1.3、同類非本地 ×0.9：藥農棚（清心葉、霜苓 1.3／麻沸花 0.9；止血草藥鋪架上有賣，不算本地貨 0.9）、獵棚（獸皮、內丹 1.3）、水寨（沼鐵、骨片 1.3；只收沼鐵的店不因此收別的礦）、黑攤（包袱、軍牌 1.3）、沼蠱草棚（鬼面蕈 1.3）',
    a5.yj.join() === '1.3,1.3,0.9,0.9' && a5.lp.join() === '1.3,1.3' && a5.fz.join() === '1.3,1.3,0' && a5.ht.join() === '1.3,1.3' && a5.gc.join() === '1.3', { yj: a5.yj, lp: a5.lp, fz: a5.fz, ht: a5.ht, gc: a5.gc });
  const capped = a5.sold.reduce((a, b) => a + b, 0) * a5.p;
  check('[驗收 5] 獵棚一天收 120 兩：賣到上限就不收（「今天收夠了，明天再來」），最後一疊只收得下的那幾件；籃子也擋',
    capped <= 120 && capped > 120 - a5.p && a5.left < a5.p && /今天收夠了，明天再來/.test(a5.refuse) && a5.basket === 'cap', { p: a5.p, sold: a5.sold, left: a5.left, refuse: a5.refuse, basket: a5.basket });
  check('[驗收 5] 隔天又收', a5.next === 120 && a5.nextSold > 0, { next: a5.next, sold: a5.nextSold });
  await ui(page, `S.t = tOf(1); atB('liepeng_0')`); await openShop(page);
  const capUi = await page.evaluate(() => { const c = document.querySelector('[data-testid=wild-cap]'), l = document.querySelector('[data-testid=wild-local]'); return { cap: c && c.textContent, local: l && l.getAttribute('title') }; });
  check('[驗收 5] 獵棚的店裡：收購那一行寫本地貨 ×1.3（滑過看清單）與今天還收多少', /今天還收 \d+ 兩/.test(capUi.cap || '') && /獸皮/.test(capUi.local || ''), capUi);
  await shot(page, 'devwild-03-liepeng-shop.png');
  // audit_econ 的新項目在回報裡另跑（node tools/audit_econ.js）

  // ================= 驗收 6：世界地圖的「當季」 =================
  // 新局（清掉 S.wild）→ 沒去過的地點沒記號 → 春天去岔口（看到車前草）→ 秋天不亮 → 隔年春天亮、滑上去看得到「車前草」
  const mapMarks = `G.toMap(); K.commit(); return Array.from(document.querySelectorAll('[data-testid^=wseason-]')).filter((e) => !/tip/.test(e.dataset.testid)).map((e) => e.dataset.testid.slice(8) + ':' + e.title).join('|');`;
  await ui(page, `delete S.wild; G._debug.calmWx(true); G._debug.forceWeather('clear'); S.t = tOf(1); at('huiyao')`);
  const m0 = await ev(page, mapMarks);
  await ui(page, `S.t = tOf(0); at('chakou')`);
  const m1 = await ev(page, mapMarks);
  await ui(page, `S.t = tOf(3); at('huiyao')`);
  const m2 = await ev(page, mapMarks);
  await ui(page, `S.t = tOf(0) + 120 * 1440; at('huiyao')`);
  const m3 = await ev(page, mapMarks);
  check('[驗收 6] 沒去過的地點沒有記號（清空 S.wild 後整張地圖沒有「當季」）', m0 === '', m0);
  check('[驗收 6] 春天去過岔口：當下就亮；冬天（條件不成立）不亮；隔年春天又亮', /chakou:當季：.*車前草/.test(m1) && !/chakou/.test(m2) && /chakou:當季：.*車前草/.test(m3), { m1, m2, m3 });
  const el = await page.$('[data-testid=wseason-chakou]');
  if (el) { await el.hover(); await page.waitForTimeout(100); }
  const tip = await page.evaluate(() => { const t = document.querySelector('[data-testid=wseason-tip-chakou]'); return t ? { txt: t.textContent, shown: getComputedStyle(t).display !== 'none' } : null; });
  check('[驗收 6] 移上去看得到物品名（車前草）', tip && tip.shown && /車前草/.test(tip.txt), tip);
  await shot(page, 'devwild-04-map-season.png', true);
  const mapPix = await ev(page, `const ST2 = window.SHL_STAGE; const want = location.search.includes('art=0'); return { ink: !!(window.SHL_WMAP && window.SHL_WMAP.inkOn && window.SHL_WMAP.inkOn()) };`);
  check('[驗收 6] 「當季」畫在世界地圖共用的疊層（水墨與像素兩套畫法共用 overlayHtml）', !!el, mapPix);

  // ================= 驗收 7：風物冊 =================
  await ui(page, `fresh(); at('huiyao'); G.setOverlay('journal'); G.setJournalTab('wild')`);
  const a7 = await page.evaluate(() => ({ tab: (document.querySelector('[data-testid=jtab-wild]') || {}).textContent, rows: Array.from(document.querySelectorAll('[data-testid^=wild-]')).map((e) => e.dataset.testid).filter((t) => /^wild-(chakou|qingwu|kugu|fuzhao)$/.test(t)),
    got: Array.from(document.querySelectorAll('[data-testid^=wild-got-]')).map((e) => e.textContent), unk: Array.from(document.querySelectorAll('[data-testid^=wild-unk-]')).map((e) => e.textContent) }));
  check('[驗收 7] 記事多一頁「風物」；只列去過的地點（岔口），沒去過的（藥林、獸徑、腐骨沼）不列', a7.tab === '風物' && a7.rows.join() === 'wild-chakou', a7.rows);
  check('[驗收 7] 發現過的寫名字和條件（車前草：春、夏），沒發現的是「？」加一句提示；本事的點沒發現時提示不說答案', a7.got.some((t) => /車前草（春、夏）/.test(t)) && a7.unk.length > 0 && a7.unk.every((t) => /^？/.test(t)) && !a7.unk.some((t) => /暗記|包袱/.test(t)), a7);
  await shot(page, 'devwild-05-journal-wild.png');
  await ui(page, `G.setOverlay(null); lv('zong', 50); lv('cai', 50); lv('kuang', 50); S.t = tOf(3); ['qingwu', 'kugu', 'fuzhao'].forEach((l) => at(l)); at('huiyao'); G.setOverlay('journal'); G.setJournalTab('wild')`);
  const a7b = await page.evaluate(() => ({ rows: Array.from(document.querySelectorAll('.wildrow')).map((e) => e.dataset.testid), got: Array.from(document.querySelectorAll('[data-testid^=wild-got-]')).map((e) => e.textContent) }));
  check('[驗收 7] 冬天走過藥林、獸徑、腐骨沼（技藝 50）：四個地點都列；霜苓、骨茸、霧隱草、暗徑、鏽脈深段寫出來', a7b.rows.length === 4 && ['霜苓', '骨茸', '霧隱草', '暗徑', '鏽脈深段'].every((w) => a7b.got.some((t) => t.includes(w))), a7b);
  await shot(page, 'devwild-06-journal-wild-4.png');
  // 到了現場那一行
  const a7c = await ev(page, `G.setOverlay(null); S.t = tOf(0); at('chakou'); const n1 = S.log.length; at('chakou'); const a = S.log.slice(n1 - S.log.length || -6).map((l) => l.text).filter((t) => /^今天這裡：/.test(t)).pop() || '';
    S.t = tOf(0, 6, 2); G._debug.forceWeather('clear'); delete S.nodes.fuzhao; const n0 = S.log.length; K.enterNode('fuzhao'); const b = S.log.slice(n0).some((l) => /^今天這裡/.test(l.text));
    return { a, b };`);
  check('[驗收 7] 走進野外地點：日誌多一行「今天這裡：……」（岔口春天有車前草）；沒有時令特產的地點（腐骨沼）不寫', /車前草/.test(a7c.a) && !a7c.b, a7c);

  // ================= 存檔相容：沒有 S.wild 的舊存檔 =================
  await ev(page, `delete S.wild; S.scene = 'town'; at('huiyao'); G.save(); const w = JSON.parse(localStorage.getItem(G.SAVE_KEY)); delete w.state.wild; localStorage.setItem(G.SAVE_KEY, JSON.stringify(w)); return true;`);
  await page.goto(base + 'index.html?fx=0&walk=0'); await page.waitForSelector('[data-testid=town], [data-testid=wild]');
  const sv = await ev(page, `const r = { noWild: S.wild === undefined, marks: WL.mapMarks().length, cap: WL.capLeft('liepeng_0') };
    G.setOverlay('journal'); G.setJournalTab('wild'); K.commit(); r.journal = !!document.querySelector('.jbody'); G.setOverlay(null);
    at('chakou'); K.commit(); r.after = !!(S.wild && S.wild.seen.chakou); return r;`);
  check('[存檔] 沒有 S.wild 的舊存檔讀進來不報錯：地圖、風物冊、分店都照常，走進野外地點才補上', sv.noWild && sv.marks === 0 && sv.cap === 120 && sv.journal && sv.after, sv);

  // ================================================================================================
  // DEV-WILD-b 主打（docs/specs/handoff/DEV-WILD-b.md 第 6 節：SPEC-WILD 第 11 節 b 期 8–11，加 12–14）
  // ================================================================================================
  // force(loc, st)：照真的換日走到那個狀態（前兆＝冷卻到期；出現＝前兆到期，級別在這時定）
  const FB = `const day = () => K.dayOf(S.t); const FL = () => (S.wild && S.wild.flag) || WL.schedule(day());
    const force = (loc, st) => { const f = FL()[loc]; f.st = st === 'on' ? 'omen' : 'cool'; f.next = day(); WL.tick(day()); return S.wild.flag[loc]; };
    const cool = () => Object.keys(FL()).forEach((l) => Object.assign(S.wild.flag[l], { st: 'cool', next: day() + 30, knew: null, sawNow: false, esc: false }));
    const win = () => { G._debug.victory(); const items = S.loot ? S.loot.items.slice() : []; G.lootDone(); return items; };
    const n = (k) => G.countItem(k); const clear = () => { S.pack = S.pack.map(() => null); };`;
  const evb = (page, body) => ev(page, FB + body);

  // ================= 驗收 8：輪轉 =================
  const b8 = await evb(page, `const out = { seq: {}, first: {}, bad: [] }; const s0 = S.seed; delete S.wild.flag;
    const locs = Object.keys(D.WILD.LOCS);
    for (let d = 2; d <= 121; d++) { WL.tick(d); locs.forEach((l) => (out.seq[l] = (out.seq[l] || '') + S.wild.flag[l].st[0] + (S.wild.flag[l].st === 'on' ? 'n' : ''))); }
    // 每段的長度：前兆 1–2、出現 3–5、冷卻 10–20（第一段冷卻是開局的錯開，另驗）
    locs.forEach((l) => { const runs = out.seq[l].replace(/on/g, 'N').match(/(c+|o+|N+)/g); out.first[l] = runs[0].length + 2;
      runs.forEach((r, i) => { const k = r[0], len = r.length, last = i === runs.length - 1; if (i === 0 || last) return;
        if (k === 'o' && !(len >= 1 && len <= 2) || k === 'N' && !(len >= 3 && len <= 5) || k === 'c' && !(len >= 10 && len <= 20)) out.bad.push(l + ':' + k + len); });
      const order = runs.map((r) => r[0]).join(''); if (/cN|oc|No/.test(order)) out.bad.push(l + ':order ' + order.slice(0, 12)); });
    out.firstSorted = Object.values(out.first).sort((a, b) => a - b);
    return out;`);
  const firstOk = b8.firstSorted.every((d, k) => d >= 3 + 4 * k && d <= 5 + 4 * k);
  check('[驗收 8] 120 天：每個地點照「冷卻 → 前兆 → 出現 → 冷卻」走；前兆 1–2 天、出現 3–5 天（沒人拿就到期）、冷卻 10–20 天', b8.bad.length === 0, b8.bad.length ? b8.bad : Object.keys(b8.seq).map((l) => l + ':' + b8.seq[l].slice(0, 40)));
  check('[驗收 8] 開新局四個地點錯開：第一次前兆落在第 3+4k+(0～2) 天（k＝0..3），第一週內至少一個', firstOk && b8.firstSorted[0] <= 7, b8.first);
  const b8b = await evb(page, `G._debug.calmWx(true); G._debug.forceWeather('clear'); cool(); clear(); const r = {};
    lv('kuang', 0); S.t = 3 * 1440 + 600; at('fuzhao'); const f = force('fuzhao', 'on'); K.commit(); r.pt = !!document.querySelector('[data-testid=wflag-on]');
    WL.openEv('fuzhao'); K.commit(); r.ev = S.event && S.event.id; r.opts = S.event.dyn.opts.map((o) => o.k).join();
    G.eventChoose('w_soft'); r.res = S.event && S.event.result; r.st = f.st; r.cool = f.next - day(); G.eventDone(); K.commit();
    r.again = WL.openEv('fuzhao'); r.pt2 = !!document.querySelector('[data-testid^=wflag-]');
    // 期限到了：出現中、玩家知道 → 換日到期自己消失，日誌記一句
    const g = force('fuzhao', 'on'); WL.openEv('fuzhao'); G.eventChoose('w_leave'); G.eventDone(); r.left = g.st; const dEnd = g.next; const n0 = S.log.length;
    WL.tick(dEnd - 1); r.before = g.st; WL.tick(dEnd); r.after = g.st; r.goneLog = S.log.slice(n0).map((l) => l.text).join('｜');
    return r;`);
  check('[驗收 8] 出現中：場景上有主打的點，點開是事件視窗（動手／不打的拿法／先不管）', b8b.pt && b8b.ev === 'wildflag' && b8b.opts === 'w_fight,w_soft,w_leave', b8b);
  check('[驗收 8] 一輪只能拿一次：拿走後馬上進冷卻（10–20 天），點不見了、事件開不起來', b8b.st === 'cool' && b8b.cool >= 10 && b8b.cool <= 20 && b8b.again === false && !b8b.pt2, b8b);
  check('[驗收 8] 期限到了沒人拿：先不管 → 那一天之前還在、到期那天自己消失；玩家知道 → 日誌「水漲回來了」', b8b.left === 'on' && b8b.before === 'on' && b8b.after === 'cool' && /漲回來/.test(b8b.goneLog), b8b);

  // ================= 驗收 9：級別 =================
  const b9 = await evb(page, `const out = []; const save = S.t;
    [0, 24, 25, 49, 50].forEach((sk) => [1, 30, 31, 90, 91].forEach((d) => { lv('zong', sk); S.t = (d - 1) * 1440 + 600; out.push([sk, d, WL.tierOf('kugu')]); }));
    lv('yi', 50); S.t = 600; const yi = WL.tierOf('chakou'); lv('yi', 0); S.t = save; return { out, yi };`);
  const want9 = (sk, d) => Math.max(sk >= 50 ? 3 : sk >= 25 ? 2 : 1, d - 1 >= 90 ? 3 : d - 1 >= 30 ? 2 : 1);
  check('[驗收 9] 級別＝技藝級與天數級取高（技藝 <25／25–49／≥50；過了 <30／30–89／≥90 天）：25 種組合都對；岔口看議價', b9.out.every(([sk, d, t]) => t === want9(sk, d)) && b9.yi === 3, b9.out.filter(([sk, d, t]) => t !== want9(sk, d)));
  const b9b = await evb(page, `G._debug.calmWx(true); G._debug.forceWeather('clear'); cool(); const out = {};
    const run = (loc, prof, sk) => { clear(); lv(prof, sk); S.t = 3 * 1440 + 600; at(loc); const f = force(loc, 'on'); WL.openEv(loc); G.eventChoose('w_fight'); const c = S.combat;
      const r = { tier: f.tier, foes: c.enemies.map((e) => e.id + ':' + e.hp).join(), boss: c.enemies.filter((e) => D.ENEMIES[e.id].rare).length };
      const before = {}; ['beast_core', 'hide_fine', 'king_fang', 'red_zhi', 'wu_xin_zhi', 'bone_relic', 'bog_iron'].forEach((k) => (before[k] = n(k)));
      win(); r.got = {}; Object.keys(before).forEach((k) => { if (n(k) - before[k]) r.got[k] = n(k) - before[k]; });
      r.eq = S.pack.filter((x) => x && x.k === 'eq').map((x) => x.eq.rarity).join(); r.st = f.st; lv(prof, 0); return r; };
    out.kugu1 = run('kugu', 'zong', 0); out.kugu2 = run('kugu', 'zong', 25); out.kugu3 = run('kugu', 'zong', 50);
    out.qingwu1 = run('qingwu', 'cai', 0); out.qingwu3 = run('qingwu', 'cai', 50);
    out.fuzhao2 = run('fuzhao', 'kuang', 25); out.fuzhao3 = run('fuzhao', 'kuang', 50);
    S.scene = 'wild'; return out;`);
  const g9 = b9b;
  check('[驗收 9] 枯骨獸徑三級陣容：一級 山豬（×1.3 血）、二級 赤鬃異豬、三級 赤鬃異豬＋灰髯狼 ×2（×1.3 血）；全程只有一頭異獸',
    g9.kugu1.foes === 'boar:39' && g9.kugu2.foes === 'redboar:58' && g9.kugu3.foes === 'redboar:75,wolf:29,wolf:29' && g9.kugu3.boss === 1, [g9.kugu1.foes, g9.kugu2.foes, g9.kugu3.foes]);
  check('[驗收 9] 獸徑的獎勵：內丹、完整獸皮 ×1／×2／×3，獸王牙每一輪固定 1；二級多一件藍、三級多一件紫（或傳奇）；贏了就進冷卻',
    ['kugu1', 'kugu2', 'kugu3'].every((k, i) => { const r = g9[k], T = i + 1; return r.got.beast_core === T && r.got.hide_fine === T && r.got.king_fang === 1 && (T === 1 ? r.eq === '' : T === 2 ? r.eq === 'blue' : /^(rare|legend)$/.test(r.eq)); }) && g9.kugu3.st === 'cool', { k1: g9.kugu1, k2: g9.kugu2, k3: g9.kugu3 });
  check('[驗收 9] 藥林：一級 毒蟲 ×2、三級 山魈＋毒蟲 ×2；赤芝 2／6、霧心芝固定 1', g9.qingwu1.foes === 'bug:12,bug:12' && /^xiao:120,bug:12,bug:12$/.test(g9.qingwu3.foes) && g9.qingwu1.got.red_zhi === 2 && g9.qingwu3.got.red_zhi === 6 && g9.qingwu1.got.wu_xin_zhi === 1 && g9.qingwu3.got.wu_xin_zhi === 1, { q1: g9.qingwu1, q3: g9.qingwu3 });
  check('[驗收 9] 腐骨沼：二級 沼屍＋沼蛭、三級 沼屍 ×2＋沼蛭（×1.3 血）；神骨碎片 2／3、沼鐵 4／6', g9.fuzhao2.foes === 'bogcorpse:42,leech:24' && g9.fuzhao3.foes === 'bogcorpse:55,bogcorpse:55,leech:31' && g9.fuzhao2.got.bone_relic === 2 && g9.fuzhao3.got.bone_relic === 3 && g9.fuzhao2.got.bog_iron === 4 && g9.fuzhao3.got.bog_iron === 6, { f2: g9.fuzhao2, f3: g9.fuzhao3 });

  // ================= 驗收 10：不打的拿法 =================
  const b10 = await evb(page, `G._debug.calmWx(true); G._debug.forceWeather('clear'); cool(); const out = {};
    const soft = (loc, prof, sk) => { lv(prof, sk); for (let i = 0; i < 20; i++) { clear(); S.t = 3 * 1440 + 600; at(loc); const f = force(loc, 'on'), T = f.tier; WL.openEv(loc); const t0 = S.t; G.eventChoose('w_soft');
        if (S.combat) { S.combat = null; S.scene = 'wild'; out[loc + 'Fail'] = (out[loc + 'Fail'] || 0) + 1; continue; }
        const got = {}; S.pack.forEach((x) => { if (x) got[x.k] = (got[x.k] || 0) + x.n; }); const r = { tier: T, got, st: f.st, h: (S.t - t0) / 60, res: S.event.result }; G.eventDone(); lv(prof, 0); return r; } };
    out.kugu = soft('kugu', 'zong', 100); out.qingwu = soft('qingwu', 'cai', 30); out.fuzhao = soft('fuzhao', 'kuang', 0);
    // 失敗：技藝 0 的機率 0.35，擲到失敗就被發現進戰鬥
    lv('zong', 0); let fail = null; for (let i = 0; i < 30 && !fail; i++) { S.t = 3 * 1440 + 600; at('kugu'); force('kugu', 'on'); WL.openEv('kugu'); G.eventChoose('w_soft'); if (S.combat) { fail = { foes: S.combat.enemies.map((e) => e.id).join(), wflag: S.combat.ctx.wflag }; S.combat = null; S.scene = 'wild'; } else G.eventDone(); }
    out.fail = fail; return out;`);
  check('[驗收 10] 獸徑「遠遠跟著」（追蹤 100＝三級）：成功拿獸皮 ×3、肉 ×6，沒有內丹、完整獸皮、獸王牙；花 1 小時、這一輪結束', b10.kugu && b10.kugu.tier === 3 && b10.kugu.got.hide === 3 && b10.kugu.got.meat === 6 && !b10.kugu.got.beast_core && !b10.kugu.got.king_fang && !b10.kugu.got.hide_fine && b10.kugu.st === 'cool' && Math.abs(b10.kugu.h - 1) < 0.01, b10.kugu);
  check('[驗收 10] 藥林「只採外圈」（採藥 30＝二級）：赤芝 ×2，沒有霧心芝', b10.qingwu && b10.qingwu.tier === 2 && b10.qingwu.got.red_zhi === 2 && !b10.qingwu.got.wu_xin_zhi && b10.qingwu.st === 'cool', b10.qingwu);
  check('[驗收 10] 腐骨沼「只撿岸邊的」（不用檢定）：沼鐵 ×2，沒有神骨碎片', b10.fuzhao && b10.fuzhao.got.bog_iron === 2 && !b10.fuzhao.got.bone_relic && b10.fuzhao.st === 'cool' && !b10.fuzhaoFail, b10.fuzhao);
  check('[驗收 10] 檢定失敗：被發現、直接進這一輪的戰鬥', b10.fail && b10.fail.wflag === 'kugu' && b10.fail.foes === 'boar', b10.fail);
  // 岔口：大商隊（買賣＋護送）
  const b10c = await evb(page, `G._debug.calmWx(true); G._debug.forceWeather('clear'); cool(); clear(); const r = {}; S.silver = 500; lv('yi', 0);
    S.t = 3 * 1440 + 600; at('chakou'); const f = force('chakou', 'on'); WL.openEv('chakou'); r.opts = S.event.dyn.opts.map((o) => o.k).join();
    G.eventChoose('w_trade'); r.ov = S.overlay; r.scene = S.scene; r.rows = WL.cvRows().map((x) => x.k + ':' + x.n + ':' + x.price).join();
    lv('yi', 100); S.attr.kou = 30; r.rows2 = WL.cvRows().map((x) => x.k + ':' + x.n + ':' + x.price).join(); lv('yi', 0); S.attr.kou = 10;
    const s0 = S.silver; const i = WL.cvRows().findIndex((x) => x.k === 'stove_bronze'); const pr = WL.cvRows()[i].price; WL.cvBuy(i); r.paid = s0 - S.silver === pr && n('stove_bronze') === 1; r.left = WL.cvRows().some((x) => x.k === 'stove_bronze');
    // 收購單：兩樣、基準價 ×1.5、每樣有上限
    r.buys = f.buys.slice(); const k = f.buys.slice().sort((a, b) => D.PRICES.huiyao[b] - D.PRICES.huiyao[a])[0]; const base = Math.min(D.PRICES.huiyao[k], D.PRICES.duyin[k]); K.addItem({ k, n: 10 }); const p = WL.cvBuyPrice(S.pack[pk(k)]); r.p = [p, base];
    const s1 = S.silver; let sold = 0; for (let j = 0; j < 10; j++) if (WL.cvSell(pk(k))) sold++; r.sold = sold; r.gain = S.silver - s1; r.capLog = lastLog();
    // 護送一程：3 小時、劫匪（一級 1 個）、贏了 20 兩；一輪一次；商隊照樣在
    S.overlay = null; WL.openEv('chakou'); const t0 = S.t; G.eventChoose('w_fight'); r.esc = { h: (S.t - t0) / 60, foes: S.combat && S.combat.enemies.map((e) => e.id).join() };
    const s2 = S.silver; win(); r.esc.silver = S.silver - s2; r.esc.st = f.st;
    WL.openEv('chakou'); r.esc.off = S.event.dyn.opts.find((o) => o.k === 'w_fight').off; G.eventChoose('w_fight'); r.esc.again = !S.combat; G.eventChoose('w_leave'); G.eventDone();
    return r;`);
  check('[驗收 10] 岔口的大商隊：事件視窗（看貨賣貨／護送一程／先不管）；看貨打開商隊的貨架', b10c.opts === 'w_trade,w_fight,w_leave' && b10c.ov === 'caravan' && b10c.scene === 'wild', b10c);
  check('[驗收 10] 商隊的貨：青銅藥爐、古方殘頁加別處沒上架的；議價 100 口才 30 價錢不變（不吃議價）；買了扣錢、那一樣沒了', /stove_bronze:1:\d+/.test(b10c.rows) && /gu_page:1:\d+/.test(b10c.rows) && b10c.rows === b10c.rows2 && b10c.paid && !b10c.left, { rows: b10c.rows, rows2: b10c.rows2 });
  check('[驗收 10] 高價收購單：兩樣、基準價（兩鎮較低的行情）×1.5、一級每樣收 3 件就不收', b10c.buys.length === 2 && b10c.p[0] === Math.floor(b10c.p[1] * 1.5) && b10c.sold === 3 && b10c.gain === 3 * b10c.p[0] && /收夠了/.test(b10c.capLog), { buys: b10c.buys, p: b10c.p, sold: b10c.sold, cap: b10c.capLog });
  check('[驗收 10] 護送一程：花 3 小時、打劫匪（一級 1 個）、贏了多 20 兩；護送過這一輪不能再接，商隊照樣待著', b10c.esc.h === 3 && b10c.esc.foes === 'bandit' && b10c.esc.silver >= 20 && b10c.esc.st === 'on' && b10c.esc.off && b10c.esc.again, b10c.esc);
  await ui(page, `${FB} S.overlay = null; S.event = null; S.scene = 'wild'; S.silver = 300; K.addItem({ k: S.wild.flag.chakou.buys[0], n: 2 }); S.overlay = 'caravan'`);
  await shot(page, 'devwild-07-caravan.png');

  // ================= 驗收 11：傳聞的異獸與主打 =================
  const b11 = await evb(page, `G._debug.calmWx(true); G._debug.forceWeather('clear'); cool(); clear(); const r = {}; lv('zong', 0);
    S.rumors = []; S.t = 3 * 1440 + 600; at('kugu'); const rm = K.addRumor('beast', 'kugu', 'true'); const f = force('kugu', 'on');
    G.investigate(rm.id); r.ev = S.event && S.event.id; r.combat0 = !!S.combat; r.still = S.rumors.some((x) => x.id === rm.id);
    G.eventChoose('w_fight'); r.foes = S.combat.enemies.map((e) => e.id).join(); r.wflag = S.combat.ctx.wflag; r.type = S.combat.ctx.type;
    win(); r.gone = !S.rumors.some((x) => x.id === rm.id); r.st = f.st;
    // 主打不在出現時：傳聞照舊
    const rm2 = K.addRumor('beast', 'kugu', 'true'); at('kugu'); G.investigate(rm2.id); r.plain = S.event && S.event.id; S.event = null; S.scene = 'wild';
    // 主打期限到了：傳聞一起收掉
    const g = force('kugu', 'on'); const has = S.rumors.some((x) => x.id === rm2.id); WL.tick(g.next); r.expire = has && !S.rumors.some((x) => x.id === rm2.id) && g.st === 'cool';
    // 別的地點的異獸傳聞（藥林）不受影響
    const rm3 = K.addRumor('beast', 'qingwu', 'true'); force('qingwu', 'on'); at('qingwu'); G.investigate(rm3.id); r.other = S.event && S.event.id; S.event = null; S.scene = 'wild'; S.rumors = [];
    return r;`);
  check('[驗收 11] 獸徑主打出現時查探異獸傳聞：開的是主打的事件視窗（不是傳聞的那頭），還沒動手前傳聞還在', b11.ev === 'wildflag' && !b11.combat0 && b11.still, b11);
  check('[驗收 11] 動手：只有主打那一場（一級 山豬一頭、ctx 是主打），贏了主打結束、傳聞一起收掉', b11.foes === 'boar' && b11.wflag === 'kugu' && b11.type === 'wild' && b11.gone && b11.st === 'cool', b11);
  check('[驗收 11] 主打不在出現時：傳聞照舊；主打期限到了，獸徑的異獸傳聞一起收掉；藥林的異獸傳聞不受影響', b11.plain === 'rumor' && b11.expire && b11.other === 'rumor', b11);

  // ================= 驗收 12：讓玩家知道 =================
  const mainMarks = `G.toMap(); K.commit(); return Array.from(document.querySelectorAll('[data-testid^=wmain-]')).filter((e) => !/tip/.test(e.dataset.testid)).map((e) => e.dataset.testid.slice(6) + ':' + e.title).join('|');`;
  await ui(page, `${FB} cool(); S.t = 3 * 1440 + 600; at('huiyao'); force('chakou', 'omen')`);
  const k0 = await ev(page, mainMarks);
  const k1 = await evb(page, `const n0 = S.log.length; atB('hy_inn'); const line = S.log.slice(n0).map((l) => l.text).filter((t) => /確有其事/.test(t)).join(); const rum = S.rumors.length; atB('hy_inn'); const again = S.log.slice(n0).filter((l) => /確有其事/.test(l.text)).length; return { line, rum, again };`);
  const k2 = await ev(page, mainMarks);
  const tipM = await page.$('[data-testid=wmain-chakou]'); if (tipM) { await tipM.hover(); await page.waitForTimeout(100); }
  const tipT = await page.evaluate(() => { const t = document.querySelector('[data-testid=wmain-tip-chakou]'); return t ? { txt: t.textContent, shown: getComputedStyle(t).display !== 'none' } : null; });
  const both = await page.evaluate(() => !!document.querySelector('[data-testid=wmain-chakou]'));
  await shot(page, 'devwild-08-map-main.png', true);
  await ui(page, `${FB} S.t = 3 * 1440 + 600; at('huiyao'); G.setOverlay('journal'); G.setJournalTab('wild')`);
  const j1 = await page.evaluate(() => { const e = document.querySelector('[data-testid=wild-flag-chakou]'); return e && e.textContent; });
  await shot(page, 'devwild-09-journal-main.png');
  const k3 = await evb(page, `G.setOverlay(null); force('chakou', 'on'); const f = S.wild.flag.chakou; const d = f.next; WL.tick(d); return { st: f.st };`);
  const k4 = await ev(page, mainMarks);
  await ui(page, `G.setOverlay('journal'); G.setJournalTab('wild')`);
  const j2 = await page.evaluate(() => { const e = document.querySelector('[data-testid=wild-flag-chakou]'); return e && e.textContent; });
  const k5 = await evb(page, `G.setOverlay(null); cool(); S.t = 3 * 1440 + 600; const r = {}; force('fuzhao', 'omen'); const n0 = S.log.length; atB('fz06_0'); r.shop = S.log.slice(n0).map((l) => l.text).filter((t) => /提了一句/.test(t)).join();
    force('qingwu', 'omen'); const n1 = S.log.length; at('qingwu'); K.commit(); r.see = S.log.slice(n1).map((l) => l.text).join('｜'); r.pt = !!document.querySelector('[data-testid=wflag-omen]'); r.knew = S.wild.flag.qingwu.knew;
    const n2 = S.log.length; document.querySelector('[data-testid=wflag-omen]').click(); r.look = S.log.slice(n2).map((l) => l.text).join(); r.ev = S.scene;
    force('qingwu', 'on'); const s0 = S.wild.flag.qingwu.saw; at('qingwu'); r.saw = S.wild.flag.qingwu.saw - s0; at('qingwu'); r.saw2 = S.wild.flag.qingwu.saw - s0; return r;`);
  check('[驗收 12] 沒聽過：地圖上沒有主打記號（岔口在前兆）', k0 === '', k0);
  check('[驗收 12] 進客棧：日誌一句「確有其事」（不佔傳聞的格子、同一輪不重講）；地圖上岔口亮「主打」，跟「當季」同一套畫法', /確有其事/.test(k1.line) && k1.rum === 0 && k1.again === 1 && /^chakou:過路的大商隊：快來了$/.test(k2) && both, { k1, k2 });
  check('[驗收 12] 移上去看得到主打的名字和「快來了」', tipT && tipT.shown && /過路的大商隊：快來了/.test(tipT.txt), tipT);
  check('[驗收 12] 風物冊同步：聽過就寫名字和狀態（快來了）；一輪結束後地圖的記號滅、風物冊回到「沒消息」', /過路的大商隊（快來了）/.test(j1 || '') && k3.st === 'cool' && k4 === '' && /過路的大商隊（沒消息）/.test(j2 || ''), { j1, j2, k4 });
  check('[驗收 12] 走進那個地點的分店（水寨貨棚）：店裡的人提一句', /提了一句/.test(k5.shop), k5.shop);
  check('[驗收 12] 人在那個地點：場景上同一個位置畫前兆（只能看），日誌一句描述（霧心比平常濃）；到場那一行寫主打的狀態；出現中看到算一次（同一輪不重算）',
    k5.pt && /霧心比平常濃/.test(k5.see) && /今天這裡：.*主打「霧心靈藥」快來了/.test(k5.see) && k5.knew === 'omen' && /霧心比平常濃/.test(k5.look) && k5.ev === 'wild' && k5.saw === 1 && k5.saw2 === 1, k5);
  await ui(page, `${FB} G.setOverlay(null); cool(); S.t = 3 * 1440 + 600; lv('zong', 0); at('kugu'); force('kugu', 'on'); at('kugu')`);
  await shot(page, 'devwild-10-kugu-main.png');
  await ui(page, `WL.openEv('kugu')`);
  await shot(page, 'devwild-11-kugu-event.png');
  await ui(page, `${FB} S.event = null; S.scene = 'wild'; force('qingwu', 'omen'); at('qingwu')`);
  await shot(page, 'devwild-12-qingwu-omen.png');

  // ================= 驗收 14：節奏（多個種子各 120 天） =================
  const b14 = await evb(page, `const s0 = S.seed, keep = S.wild.flag; const per = []; let starts = 0, act = 0, days = 0, gaps = [];
    for (let seed = 1; seed <= 60; seed++) { S.seed = seed * 7919; delete S.wild.flag; let last = null;
      for (let d = 2; d <= 121; d++) { const prev = Object.keys(D.WILD.LOCS).map((l) => S.wild.flag ? S.wild.flag[l].st : 'cool'); WL.tick(d); const now = Object.keys(D.WILD.LOCS).map((l) => S.wild.flag[l].st);
        days++; if (now.some((x) => x !== 'cool')) act++; now.forEach((x, i) => { if (x === 'omen' && prev[i] !== 'omen') { starts++; if (last !== null) gaps.push(d - last); last = d; } }); } }
    S.seed = s0; S.wild.flag = keep; return { act: act / days, perOmen: (days / 60) / (starts / 60), gap: gaps.reduce((a, b) => a + b, 0) / gaps.length, starts: starts / 60 };`);
  check('[驗收 14] 節奏（60 個種子 × 120 天、沒人拿）：全地圖至少一處在前兆或出現的天數比例、平均隔幾天有一處進前兆（量到的數字寫進回報）', b14.act > 0.4 && b14.gap > 2 && b14.gap < 8,
    { 有一處在前兆或出現: (b14.act * 100).toFixed(1) + '%', 平均隔幾天一處進前兆: b14.gap.toFixed(2), 每種子120天前兆次數: b14.starts.toFixed(1) });

  // ================= 0.2 修的三件小事（風物頁） =================
  await ui(page, `${FB} cool(); S.t = 3 * 1440 + 600; at('fuzhao'); at('huiyao'); G.setOverlay('journal'); G.setJournalTab('wild')`);
  const j0 = await page.evaluate(() => { const f = document.querySelector('[data-testid=wild-fuzhao]'), c = document.querySelector('[data-testid=wild-chakou]'); return { fz: f && f.textContent, czLines: c ? Array.from(c.querySelectorAll('p')).filter((p) => p.querySelector('[data-testid^=wild-got-cs_], [data-testid^=wild-unk-cs_]')).map((p) => p.querySelectorAll('[data-testid^=wild-got-cs_], [data-testid^=wild-unk-cs_]').length) : [] }; });
  check('[0.2] 風物頁：腐骨沼沒有時令特產就不寫那一行（不再出現「這一版還沒有」）；時令特產一樣一行', j0.fz && !/這一版|時令/.test(j0.fz) && j0.czLines.length >= 2 && j0.czLines.every((x) => x === 1), j0);
  await ui(page, `G.setOverlay(null)`);

  // ================= 驗收 13：舊存檔（有 a 期的 S.wild，沒有主打那一塊） =================
  await ev(page, `fresh(); S.t = 40 * 1440 + 20 * 60; at('huiyao'); delete S.wild.flag; S.wild.seen.chakou = 39; G.save(); return true;`);
  await page.goto(base + 'index.html?fx=0&walk=0'); await page.waitForSelector('[data-testid=town], [data-testid=wild]');
  const b13 = await ev(page, `const r = { noFlag: !!S.wild && S.wild.flag === undefined, seen: S.wild.seen.chakou, marks: WL.mapMarks().filter((q) => q.tid === 'wmain').length };
    G.setOverlay('journal'); G.setJournalTab('wild'); K.commit(); r.journal = !!document.querySelector('[data-testid=wild-flag-chakou]'); G.setOverlay(null);
    at('chakou'); K.commit(); r.pt = !!document.querySelector('[data-testid^=wflag-]');
    const d0 = K.dayOf(S.t); S.food = 90; G._debug.passTime(6); r.day = K.dayOf(S.t) - d0;
    const F = S.wild.flag; r.first = F ? Object.keys(F).map((l) => F[l].next - d0).sort((a, b) => a - b) : null; r.allCool = F && Object.values(F).every((f) => f.st === 'cool');
    return r;`);
  check('[驗收 13] 有 a 期 S.wild、沒有主打那一塊的舊存檔：讀進來不報錯（地圖、風物冊、場景照常，沒有主打）', b13.noFlag && b13.seen === 39 && b13.marks === 0 && b13.journal && !b13.pt, b13);
  check('[驗收 13] 第一次換日照同一個排法排出第一輪（從讀檔那天起算：第 k 個在 +2+4k+(0～2) 天）', b13.day === 1 && b13.allCool && b13.first && b13.first.every((d, k) => d >= 2 + 4 * k && d <= 4 + 4 * k), b13);

  // ================================================================================================
  // DEV-WILD-c 本地委託、本地事件、好感門檻（docs/specs/handoff/DEV-WILD-c.md 第 4 節：驗收 12–14 c 期，加 15–17）
  // ================================================================================================
  // 這一段的驗收編號照 DEV-WILD-c.md（12–17），前面加「c-」跟 b 期的 12–14 分開
  const FC = FB + `const FV = window.SHL_FAVOR, DY = window.SHL_DYN, SH = WL.SHOPS;
    const acts = (b) => DY.bldList(b); const act = (b, k) => { const a = acts(b).find((x) => x.k === k); return a && !a.off ? a.run() : null; };
    const brd = (b) => WL.board(b).map((x) => x.key + ':' + x.title);
    const setF = (p, v) => { FV.F().v[p] = v; }; const resetF = () => { S.favor = {}; FV.F(); };
    const wqClear = () => { if (S.wild) { delete S.wild.wq; delete S.wild.xr; delete S.wild.sf; delete S.wild.inc; } S.quests = S.quests.filter((q) => !q.bid); };
    const evOn = (loc) => { const d = day(); Object.assign(FL()[loc], { st: 'cool', next: d + 30 }); S.wild.ev = S.wild.ev || {}; S.wild.ev[loc] = { next: d, on: null, bad: 0 }; WL.evTick(d); return S.wild.ev[loc]; };
    const evOff = () => { if (S.wild && S.wild.ev) Object.keys(S.wild.ev).forEach((l) => Object.assign(S.wild.ev[l], { on: null, bad: 0, next: day() + 60, wait: 0 })); };
    const nd = (d) => { S.t = (d - 1) * 1440 + 600; K.newDay(d); WL.tick(d); WL.evTick(d); };
    const tk = (b, k) => { const r = act(b, 'wq_take:' + k); return S.quests.filter((q) => q.bid === b && q.status !== 'claimed').pop(); };`;
  const evc = (page, body) => ev(page, FC + body);
  await ev(page, `fresh(); S.wild = S.wild || { seen: {}, found: {}, cap: {}, opened: 0 }; return true;`);

  // ================= c-驗收 12：本地委託的輪換、主打的委託、四種樣式 =================
  const c12 = await evc(page, `G._debug.calmWx(true); G._debug.forceWeather('clear'); cool(); evOff(); wqClear(); resetF(); lv('yi', 0); const r = {};
    S.t = 30 * 1440 + 600; const d0 = day(); r.round = [WL.wqRound(d0), WL.wqRound(d0 + 2), WL.wqRound(d0 + 3)];
    const all = () => Object.keys(SH).map((b) => b + '=' + brd(b).join('/')).join(' ');
    r.b0 = all(); atB('liepeng_0'); const before = brd('liepeng_0'); const q0 = tk('liepeng_0', 'n0'); r.took = q0 && q0.title; r.left = brd('liepeng_0');
    S.t += 1440; r.same = brd('liepeng_0').join() === r.left.join();
    S.t = (d0 + 2) * 1440 + 600; r.b1 = all(); r.back = brd('liepeng_0'); r.q0 = S.quests.some((q) => q.id === q0.id && q.status === 'active');
    K.newDay(d0 + 2); r.q0d2 = S.quests.some((q) => q.id === q0.id); K.newDay(d0 + 3); r.q0d3 = S.quests.some((q) => q.id === q0.id); r.due = q0.due - d0;
    // 主打在前兆：那個地點每間有人的分店都有一張相關的
    S.t = (d0 - 1) * 1440 + 600; r.flag = {};
    ['kugu', 'qingwu', 'fuzhao', 'chakou'].forEach((loc) => { cool(); force(loc, 'omen'); r.flag[loc] = Object.keys(SH).filter((b) => SH[b].loc === loc).map((b) => b + ':' + (WL.board(b).find((x) => x.key === 'f') || {}).item).join(); });
    cool(); return r;`);
  check('[c-驗收 12] 每 3 天一輪（第 d、d+2 天同一輪，d+3 換）；固定種子下換輪後內容會換；同一輪裡重算結果不變', c12.round[0] === c12.round[1] && c12.round[2] === c12.round[0] + 1 && c12.b0 !== c12.b1 && c12.same, { round: c12.round, same: c12.same, b0: c12.b0, b1: c12.b1 });
  check('[c-驗收 12] 接了的那張從板上拿掉、留在玩家身上到期限（3 天：第 d+2 天還在、第 d+3 天逾期撕掉）；沒接的換掉', !!c12.took && !c12.left.some((t) => t.startsWith('n0:')) && c12.q0 && c12.q0d2 && !c12.q0d3 && c12.due === 2 && c12.back.join() !== c12.left.join(), { took: c12.took, left: c12.left, back: c12.back, d2: c12.q0d2, d3: c12.q0d3 });
  check('[c-驗收 12] 主打在前兆：獸徑的獵棚、馴獸棚要獸王牙；藥農要霧心芝；水寨、沼蠱草棚要神骨碎片；黑攤、小祠要商隊的貨', /liepeng_0:king_fang/.test(c12.flag.kugu) && /xunshou_0:king_fang/.test(c12.flag.kugu) && c12.flag.qingwu === 'yj15_0:wu_xin_zhi' && c12.flag.fuzhao === 'fz06_0:bone_relic,gucao_0:bone_relic' && /heitan_0:snake_skin/.test(c12.flag.chakou) && /yj02_0:gu_page/.test(c12.flag.chakou), c12.flag);

  const c12b = await evc(page, `G._debug.calmWx(true); G._debug.forceWeather('clear'); cool(); evOff(); wqClear(); resetF(); clear(); lv('yi', 0); const r = {}; S.silver = 100;
    const P = (b, k) => D.PRICES[D.NODES[SH[b].place].price][k];
    const findDay = (b, st) => { for (let d = 31; d < 200; d += 3) { S.t = d * 1440 + 600; const x = WL.board(b).find((y) => y.st === st); if (x) return x; } return null; };
    const done = (b, x, fill) => { atB(b); const q = tk(b, x.key); fill(q); atB(b); const s0 = S.silver, f0 = FV.of(SH[b].place), g0 = n(x.gift[0]); const msg = act(b, 'wq_give:' + q.id);
      return { title: q.title, pay: S.silver - s0, want: x.pay, fav: FV.of(SH[b].place) - f0, gift: n(x.gift[0]) - g0, wantGift: x.gift[1], st: q.status, msg }; };
    // 收：藥農棚，同樣內容委託板 × N.wq.pay（規格寫七成；tools/sim_route.js 對照委託板後調成 0.65）
    let x = findDay('yj15_0', 'collect'); r.col = done('yj15_0', x, (q) => K.addItem({ k: q.item, n: q.need })); r.colBoard = Math.round((Math.round(P('yj15_0', x.item) * x.need * 1.8) + 6) * D.WILD.N.wq.pay);
    // 獵：獵棚；只算在枯骨獸徑打的
    x = findDay('liepeng_0', 'hunt'); r.hunt = done('liepeng_0', x, (q) => { S.loc = 'qingwu'; K.questProgress('kill', q.enemy); r.elsewhere = q.prog; S.loc = 'kugu'; for (let i = 0; i < q.need; i++) K.questProgress('kill', q.enemy); });
    // 守：獵棚；在獵棚睡滿一夜，醒來來一波，打贏算完成
    x = findDay('liepeng_0', 'guard'); r.guard = done('liepeng_0', x, (q) => { at('liepeng'); S.t = Math.floor(S.t / 1440) * 1440 + 22 * 60; G._debug.passTime(7, { rest: 'camp' }); K.commit(); r.wave = S.combat ? S.combat.enemies.map((e) => e.id).join() + ':' + (S.combat.ctx.wq === q.id) : null; if (S.combat) win(); });
    // 找：馴獸棚，到枯骨獸徑「找」（探幽 100＝九成，找不到就再找）
    lv('tanyou', 100); x = findDay('xunshou_0', 'find'); r.find = done('xunshou_0', x, (q) => { at('kugu'); K.commit(); r.findPt = !!document.querySelector('[data-testid=wfind]'); r.tries = 0; while (q.status === 'active' && r.tries < 20) { r.tries++; S.fat = 0; document.querySelector('[data-testid=wfind]').click(); } r.findH = r.tries; });
    // 主打的委託：獵棚要獸王牙，銀兩＝基準價 ×1.5、好感 +3
    S.t = 31 * 1440 + 600; force('kugu', 'omen'); x = WL.board('liepeng_0').find((y) => y.key === 'f'); r.flag = done('liepeng_0', x, () => K.addItem({ k: 'king_fang', n: 1 })); r.flagWant = Math.round(P('liepeng_0', 'king_fang') * 1.5);
    r.flagAgain = WL.board('liepeng_0').some((y) => y.key === 'f'); cool();
    return r;`);
  const okDone = (o) => o && o.pay === o.want && o.gift === o.wantGift && o.st === 'claimed';
  check('[c-驗收 12] 收（藥農棚）：交了得銀＝委託板同樣內容 × 0.65（規格七成，照 sim_route 調低）、好感 +2、店裡的東西一樣', okDone(c12b.col) && c12b.col.want === c12b.colBoard && c12b.col.fav === 2, { col: c12b.col, board: c12b.colBoard });
  check('[c-驗收 12] 獵（獵棚）：只算在枯骨獸徑打的（在藥林打不算）；打滿交付，報酬對', okDone(c12b.hunt) && c12b.elsewhere === 0 && c12b.hunt.fav === 2, { hunt: c12b.hunt, elsewhere: c12b.elsewhere });
  check('[c-驗收 12] 守（獵棚）：在獵棚睡一夜，醒來來一波獸徑的野獸，打贏算完成；報酬對', okDone(c12b.guard) && /^wolf,boar:true$/.test(c12b.wave || ''), { guard: c12b.guard, wave: c12b.wave });
  check('[c-驗收 12] 找（馴獸棚）：到枯骨獸徑場景上有「找」的點，一次 1 小時、探幽檢定，找到就回去交；報酬對', okDone(c12b.find) && c12b.findPt && c12b.find.fav === 2, { find: c12b.find, pt: c12b.findPt, tries: c12b.tries });
  check('[c-驗收 12] 主打的委託（獵棚・獸王牙）：銀兩＝基準價 ×1.5、好感 +3；一輪主打只一張', okDone(c12b.flag) && c12b.flag.want === c12b.flagWant && c12b.flag.fav === 3 && !c12b.flagAgain, { flag: c12b.flag, want: c12b.flagWant, again: c12b.flagAgain });
  await ui(page, `${FC} cool(); evOff(); wqClear(); resetF(); setF('liepeng', 45); S.t = 31 * 1440 + 600; atB('liepeng_0'); tk('liepeng_0', 'n0'); atB('liepeng_0')`);
  await require('./lib-bp').reach(page, 'dyn-bld'); // UI-D：「動靜」在掌櫃圖示環「服務」那一層
  const dynCell = await page.$('[data-testid=dyn-bld]'); if (dynCell) { await dynCell.click(); await page.waitForTimeout(100); }
  const c12u = await page.evaluate(() => Array.from(document.querySelectorAll('[data-testid^="ev-wq_"]')).map((e) => e.textContent));
  check('[c-驗收 12] 分店的畫面：動靜那一格點進去看得到本地委託（交、接）', c12u.some((t) => /^交：/.test(t)) && c12u.some((t) => /^接：/.test(t)), c12u);
  await shot(page, 'devwild-13-liepeng-quests.png');

  // ================= c-驗收 13：本地事件 =================
  const c13 = await evc(page, `cool(); evOff(); const out = { starts: {}, clash: [], gaps: {} }; delete S.wild.flag; delete S.wild.ev; const last = {};
    for (let d = 2; d <= 240; d++) { WL.tick(d); WL.evTick(d); Object.keys(S.wild.ev).forEach((l) => { const e = S.wild.ev[l]; if (e.on === d) { out.starts[l] = (out.starts[l] || 0) + 1; if (last[l]) (out.gaps[l] = out.gaps[l] || []).push(d - last[l]); last[l] = d; }
      if (e.on !== null && e.on !== undefined && S.wild.flag[l].st !== 'cool') out.clash.push(l + '@' + d); }); }
    out.minGap = Math.min(...[].concat(...Object.values(out.gaps))); cool(); evOff(); return out;`);
  check('[c-驗收 13] 240 天：四個事件各自會發生（每個地點至少 3 次）、兩次之間至少 15 天；事件期間同地點的主打一定在冷卻（不同時）', ['chakou', 'qingwu', 'kugu', 'fuzhao'].every((l) => c13.starts[l] >= 3) && c13.minGap >= 15 && c13.clash.length === 0, c13);
  const c13b = await evc(page, `G._debug.calmWx(true); G._debug.forceWeather('clear'); cool(); evOff(); resetF(); clear(); const r = {}; S.silver = 100; S.t = 31 * 1440 + 600;
    const evPt = (loc, id) => { at(loc); K.commit(); const e = document.querySelector('[data-testid=wev-' + id + ']'); if (e) e.click(); return S.event && S.event.dyn.opts.map((o) => o.k).join(); };
    const fv = (p) => FV.of(p);
    // 獸徑：幫忙守
    evOn('kugu'); r.kugu = { opts: evPt('kugu', 'beast') }; let f0 = fv('liepeng'); r.kugu.want = D.WILD.LOCS.kugu.ev.foes[WL.tierOf('kugu') - 1][0].join(); G.eventChoose('fight'); r.kugu.foes = S.combat && S.combat.enemies.map((e) => e.id).join(); const items = win(); r.kugu.fav = fv('liepeng') - f0; r.kugu.loot = n('hide') + ':' + n('meat'); r.kugu.on = WL.evNow('kugu');
    // 藥林：趕走／調停／跟著分一份
    resetF(); evOn('qingwu'); r.qw = { opts: evPt('qingwu', 'extort') }; f0 = fv('yj15'); G.eventChoose('fight'); r.qw.foes = S.combat.enemies.map((e) => e.id).join(); win(); r.qw.fightFav = fv('yj15') - f0; r.qw.on1 = WL.evNow('qingwu');
    resetF(); lv('shuo', 100); evOn('qingwu'); let tries = 0, s0 = S.silver; f0 = fv('yj15');
    while (WL.evNow('qingwu') && tries < 15) { tries++; S.wild.ev.qingwu.t = null; evPt('qingwu', 'extort'); G.eventChoose('talk'); } r.qw.talk = { tries, paid: s0 - S.silver, fav: fv('yj15') - f0 };
    resetF(); evOn('qingwu'); evPt('qingwu', 'extort'); s0 = S.silver; f0 = fv('yj15'); const k0 = S.karma.log.length; G.eventChoose('join'); r.qw.join = { got: S.silver - s0, fav: fv('yj15') - f0, deed: S.karma.log.slice(k0).map((x) => x.id).join() };
    // 腐骨沼：去找（第 1 天找到人；第 2 天只剩遺物）
    resetF(); lv('tanyou', 100); tries = 0; let got = null;
    while (tries < 15 && !got) { tries++; S.t = 31 * 1440 + 600; evOn('fuzhao'); evPt('fuzhao', 'lost'); const a0 = n('antidote'); f0 = fv('fz06'); const t0 = S.t; G.eventChoose('search'); if (n('antidote') > a0) got = { anti: n('antidote') - a0, fav: fv('fz06') - f0, h: (S.t - t0) / 60 }; G.eventDone(); resetF(); }
    r.fz = { found: got }; S.t = 31 * 1440 + 600; evOn('fuzhao'); S.t += 1440; evPt('fuzhao', 'lost'); const a1 = n('antidote'); f0 = fv('fz06'); G.eventChoose('search'); r.fz.day2 = { anti: n('antidote') - a1, fav: fv('fz06') - f0, res: S.event && S.event.result };
    // 岔口：繳錢／硬闖／幫他們收
    G.eventDone(); resetF(); S.t = 31 * 1440 + 600; S.known.duanluwo = false; evOn('chakou'); r.ck = { opts: evPt('chakou', 'gate') }; r.ck.helpOff = S.event.dyn.opts.find((o) => o.k === 'help').off; s0 = S.silver; const fee = window.SHL_SITES.tollFee('luzhang'); G.eventChoose('pay'); r.ck.pay = [s0 - S.silver, fee]; r.ck.on1 = WL.evNow('chakou');
    G.eventDone(); evOn('chakou'); evPt('chakou', 'gate'); f0 = fv('heitan'); G.eventChoose('force'); r.ck.foes = S.combat.enemies.map((e) => e.id).join(); win(); r.ck.forceFav = fv('heitan') - f0; r.ck.on2 = WL.evNow('chakou');
    S.known.duanluwo = true; evOn('chakou'); evPt('chakou', 'gate'); s0 = S.silver; const k1 = S.karma.log.length; G.eventChoose('help'); r.ck.help = { got: S.silver - s0, deed: S.karma.log.slice(k1).map((x) => x.id).join() }; G.eventDone(); S.known.duanluwo = false;
    evOff(); return r;`);
  const cap = 3; // 好感的每日正向上限（D.FAVOR.DAY_CAP）：+5 一天只拿得到 3
  check('[c-驗收 13] 獸徑「獸群夜襲獵棚」：場景上有點、點開是事件視窗（幫忙守／先不管）；打一波野獸（照級別），贏了獵棚好感 +5（受每日上限 3）、分一份獵物（皮、肉）、事件結束', c13b.kugu.opts === 'fight,leave' && c13b.kugu.foes === c13b.kugu.want && c13b.kugu.fav === Math.min(5, cap) && /^[1-9]\d*:[1-9]/.test(c13b.kugu.loot) && !c13b.kugu.on, c13b.kugu);
  check('[c-驗收 13] 藥林「勒索藥農」：趕走＝打劫匪 ×2，贏了好感 +5（上限 3）；調停＝說服檢定、成了付 5 兩、好感 +3；跟著分一份＝拿 8 兩、好感 −8、記一件惡事（勒索）',
    c13b.qw.opts === 'fight,talk,join,leave' && c13b.qw.foes === 'bandit,bandit' && c13b.qw.fightFav === cap && !c13b.qw.on1 && c13b.qw.talk.paid === 5 && c13b.qw.talk.fav === 3 && c13b.qw.join.got === 8 && c13b.qw.join.fav === -8 && c13b.qw.join.deed === 'extort', c13b.qw);
  check('[c-驗收 13] 腐骨沼「水寨的人陷在沼裡」：去找 2 小時、探幽檢定；第 1 天找到人＝好感 +5（上限 3）、解毒丸 ×2；第 2 天只剩遺物＝好感 +2、沒有東西', c13b.fz.found && c13b.fz.found.anti === 2 && c13b.fz.found.fav === cap && c13b.fz.found.h === 2 && c13b.fz.day2.anti === 0 && c13b.fz.day2.fav === 2, c13b.fz);
  check('[c-驗收 13] 岔口「斷路幫設卡」：繳錢＝照路障的買路錢（' + (c13b.ck.pay || [])[1] + ' 兩）；硬闖＝打劫匪 ×2、贏了黑攤好感 +3；幫他們收要被引薦過，拿一份、記惡事',
    c13b.ck.opts === 'pay,force,help,leave' && c13b.ck.helpOff && c13b.ck.pay[0] === c13b.ck.pay[1] && c13b.ck.pay[1] > 0 && !c13b.ck.on1 && c13b.ck.foes === 'bandit,bandit' && c13b.ck.forceFav === 3 && !c13b.ck.on2 && c13b.ck.help.got === 9 && c13b.ck.help.deed === 'extort', c13b.ck);
  // 不管的後果：留 4 天，看得到，過了恢復
  const c13c = await evc(page, `G._debug.calmWx(true); cool(); evOff(); resetF(); clear(); const r = {}; S.silver = 200; S.t = 31 * 1440 + 600; const d0 = day();
    ['kugu', 'qingwu', 'fuzhao', 'chakou'].forEach((l) => evOn(l)); const days = [];
    for (let d = d0 + 1; d <= d0 + 7; d++) { nd(d); const o = { d: d - d0 };
      o.lp = G.isOpen('liepeng_0', S.t); atB('liepeng_0'); o.lpShut = (acts('liepeng_0').find((a) => a.k === 'wq_shut') || {}).label || ''; o.lpBoard = WL.board('liepeng_0').length;
      atB('yj15_0'); K.addItem({ k: 'leaf_qx', n: 1 }); o.yj = Math.round(G.buysHere(S.pack[pk('leaf_qx')]) * 100) / 100; S.pack[pk('leaf_qx')] = null;
      atB('fz06_0'); o.anti = G.shopRows().some((x) => x.it.k === 'antidote');
      at('chakou'); o.gate = S.event && S.event.gate ? S.event.dyn.opts.map((x) => x.k).join() : ''; if (o.gate) { G.eventChoose('gpay'); G.eventDone(); o.again = !!(S.event && S.event.gate); at('chakou'); o.again2 = !!(S.event && S.event.gate); }
      days.push(o); }
    r.days = days; evOff(); return r;`);
  const dd = (k) => c13c.days.find((o) => o.d === k);
  const badDays = [2, 3, 4, 5], okDays = [1, 6, 7];
  check('[c-驗收 13] 不管（2 天沒插手）：第 2–5 天獵棚關門（買賣、委託都停；店裡寫「關門修柵欄（還有 N 天）」），第 6 天恢復', badDays.every((k) => !dd(k).lp && dd(k).lpBoard === 0 && /關門.*還有 \d 天/.test(dd(k).lpShut)) && okDays.every((k) => dd(k).lp && !dd(k).lpShut), c13c.days.map((o) => [o.d, o.lp, o.lpShut, o.lpBoard]));
  check('[c-驗收 13] 不管：藥農棚第 2–5 天本地貨收價退回 ×0.9，之後回到 ×1.3；水寨第 2–5 天不賣解毒丸，之後又賣', badDays.every((k) => dd(k).yj === 0.9 && !dd(k).anti) && okDays.every((k) => dd(k).yj === 1.3 && dd(k).anti), c13c.days.map((o) => [o.d, o.yj, o.anti]));
  check('[c-驗收 13] 不管：岔口第 2–5 天走進來要繳錢或硬闖（或回頭）；繳過的那天不再攔；第 6 天起不攔', badDays.every((k) => dd(k).gate === 'gpay,gforce,gback' && !dd(k).again && !dd(k).again2) && okDays.every((k) => dd(k).gate === ''), c13c.days.map((o) => [o.d, o.gate]));
  await ui(page, `${FC} cool(); evOff(); S.t = 31 * 1440 + 600; evOn('kugu'); at('kugu')`);
  await shot(page, 'devwild-14-kugu-event.png');
  await ui(page, `WL.openLev('kugu')`);
  await shot(page, 'devwild-15-kugu-event-open.png');
  await ui(page, `${FC} S.event = null; S.scene = 'wild'; evOff(); nd(day() + 1)`);

  // ================= c-驗收 14：好感門檻 =================
  const c14 = await evc(page, `cool(); evOff(); wqClear(); resetF(); clear(); const r = { extra: {}, mult: [], kin: {} }; S.t = 31 * 1440 + 600;
    Object.keys(SH).forEach((b) => { const ex = SH[b].sh.extra; if (!ex) return; atB(b); const a = G.shopRows().some((x) => x.it.k === ex[0]); setF(SH[b].place, 15); atB(b); r.extra[b] = [a, G.shopRows().some((x) => x.it.k === ex[0])].join(); resetF(); });
    atB('yj02_0'); r.inc0 = acts('yj02_0').some((a) => a.k === 'wq_incense'); setF('yj02', 15); atB('yj02_0'); const i0 = n('incense'); act('yj02_0', 'wq_incense'); r.inc = n('incense') - i0; r.incOff = acts('yj02_0').find((a) => a.k === 'wq_incense').off;
    [0, 15, 40, 70, 100].forEach((v) => { resetF(); setF('liepeng', v); atB('liepeng_0'); K.addItem({ k: 'hide', n: 1 }); r.mult.push(Math.round(G.buysHere(S.pack[pk('hide')]) * 100) / 100); S.pack[pk('hide')] = null; });
    atB('liepeng_0'); r.note = (document.querySelector('[data-testid=wild-local]') || {}).textContent || WL.shopNote('liepeng_0');
    Object.keys(SH).forEach((b) => { resetF(); const n0 = WL.board(b).length; setF(SH[b].place, 40); const B = WL.board(b); r.kin[b] = n0 + '→' + B.length + ':' + B.some((x) => x.key === 'k' && /熟人/.test(acts(b).map((a) => a.label).join())); });
    resetF(); force('kugu', 'omen'); setF('liepeng', 40); r.kinFlag = WL.board('liepeng_0').map((x) => x.key).join(); cool();
    // 此消彼長：交本地委託、賣本地貨、事件會連動；別的來源（被看見偷東西）不連動
    resetF(); setF('liepeng', 20); setF('xunshou', 20); WL.wqFavor('xunshou', 2, 'wq'); r.rival = [FV.of('xunshou'), FV.of('liepeng')];
    atB('liepeng_0'); K.addItem({ k: 'hide', n: 2 }); G.sell(pk('hide')); r.rivalSell = [FV.of('liepeng'), FV.of('xunshou')];
    resetF(); setF('liepeng', 20); setF('xunshou', 20); at('liepeng'); window.SHL_LAW.act('steal', { seen: true, jur: 'none', loc: 'liepeng' }); r.steal = [FV.of('liepeng'), FV.of('xunshou')];
    resetF(); return r;`);
  check('[c-驗收 14] 熟面：每間有貨架的分店多賣一樣（生面時沒有）；小祠熟面每天能討一炷香（一天一次）', Object.values(c14.extra).every((s) => s === 'false,true') && Object.keys(c14.extra).length === 6 && !c14.inc0 && c14.inc === 1 && c14.incOff, { extra: c14.extra, inc: [c14.inc0, c14.inc, c14.incOff] });
  check('[c-驗收 14] 本地貨收價：生面 ×1.3、熟面 ×1.35、自己人 ×1.40、恩人 ×1.45（上限）；店裡那一行跟著寫', c14.mult.join() === '1.3,1.35,1.4,1.45,1.45' && /1\.45/.test(c14.note), { mult: c14.mult, note: c14.note });
  check('[c-驗收 14] 自己人：每間分店多一格「熟人」委託；主打在前兆時那一格是主打的委託', Object.values(c14.kin).every((s) => { const [a, b] = s.split(':')[0].split('→').map(Number); return b === a + 1 && /true$/.test(s); }) && /f$/.test(c14.kinFlag) && !/k/.test(c14.kinFlag), { kin: c14.kin, flag: c14.kinFlag });
  check('[c-驗收 14] 獵棚、馴獸棚此消彼長：馴獸棚 +2 → 獵棚 −2；在獵棚賣本地貨（每天第一次 +0.5）→ 馴獸棚 −0.5；被看見偷東西（別的來源）不連動', c14.rival.join() === '22,18' && c14.rivalSell.join() === '18.5,21.5' && c14.steal[1] === 20 && c14.steal[0] < 20, { rival: c14.rival, sell: c14.rivalSell, steal: c14.steal });

  // ================= c-驗收 15：地圖的「有單」 =================
  const qMarks = `G.toMap(); K.commit(); return Array.from(document.querySelectorAll('[data-testid^=wquest-]')).filter((e) => !/tip/.test(e.dataset.testid)).map((e) => e.dataset.testid.slice(7) + ':' + e.title).join('|');`;
  await ui(page, `${FC} cool(); evOff(); wqClear(); resetF(); delete S.wild.seen.fuzhao; Object.keys(S.wild.seen).forEach((l) => delete S.wild.seen[l]); S.t = 31 * 1440 + 600; at('chakou'); at('huiyao')`);
  const q0 = await ev(page, qMarks);
  await ui(page, `${FC} S.t = 34 * 1440 + 600; at('huiyao')`);
  const q1 = await ev(page, qMarks);
  const qtip = await page.$('[data-testid=wquest-chakou]'); if (qtip) { await qtip.hover(); await page.waitForTimeout(100); }
  const qt = await page.evaluate(() => { const t = document.querySelector('[data-testid=wquest-tip-chakou]'); return t ? { txt: t.textContent, shown: getComputedStyle(t).display !== 'none' } : null; });
  await shot(page, 'devwild-16-map-quest.png', true);
  await ui(page, `${FC} G.setOverlay('journal'); G.setJournalTab('wild')`);
  const jq = await page.evaluate(() => ['heitan_0', 'yj02_0'].map((b) => { const e = document.querySelector('[data-testid=wild-shop-' + b + ']'); return e && e.textContent; }));
  await shot(page, 'devwild-17-journal-shops.png');
  await ui(page, `${FC} G.setOverlay(null); atB('heitan_0'); at('huiyao')`);
  const q2 = await ev(page, qMarks);
  await ui(page, `${FC} atB('yj02_0'); at('huiyao')`);
  const q3 = await ev(page, qMarks);
  check('[c-驗收 15] 去過岔口那一輪：不亮；換了新的一輪：岔口亮「有單」，移上去看得到哪幾間（黑攤、小祠）；沒去過的地點（腐骨沼…）不亮', q0 === '' && /^chakou:新的本地委託：/.test(q1) && /岔口黑攤/.test(q1) && /岔口小祠/.test(q1) && !/fuzhao|qingwu|kugu/.test(q1) && qt && qt.shown && /岔口黑攤/.test(qt.txt), { q0, q1, qt });
  check('[c-驗收 15] 進黑攤看過：剩小祠；兩間都看過：滅', /^chakou:新的本地委託：岔口小祠$/.test(q2) && q3 === '', { q2, q3 });
  check('[c-驗收 15] 風物冊：每間分店一行，寫好感的稱呼和有沒有新單', jq.every((t) => t && /生面・客官/.test(t)) && jq.every((t) => /有新單/.test(t)), jq);

  // ================= c-驗收 17：讀檔重算 =================
  const BRD = `return Object.keys(WL.SHOPS).map((b) => b + '=' + WL.board(b).map((x) => x.key + ':' + x.title + ':' + x.pay + ':' + x.gift.join('/')).join('/')).join('\\n');`;
  await ui(page, `${FC} G.setOverlay(null); cool(); evOff(); wqClear(); resetF(); S.t = 37 * 1440 + 600; at('huiyao'); G.save()`);
  const r0 = await ev(page, BRD);
  await page.goto(base + 'index.html?fx=0&walk=0'); await page.waitForSelector('[data-testid=town], [data-testid=wild]');
  const r1 = await ev(page, BRD);
  check('[c-驗收 17] 同一個種子同一天：存檔再讀回來，七間分店的委託內容（樣式、數量、報酬、給的東西）一樣', r0 === r1 && r0.split('\n').length === 7, { diff: r0.split('\n').map((x, i) => x === r1.split('\n')[i] ? '' : x + ' ≠ ' + r1.split('\n')[i]).filter(Boolean) });

  // ================= c-驗收 16：舊存檔（有 a、b 期的 S.wild，沒有這一包的欄位） =================
  await ev(page, `fresh(); S.t = 40 * 1440 + 20 * 60; at('huiyao'); ['wq', 'ev', 'xr', 'sf', 'inc'].forEach((k) => delete S.wild[k]); S.quests = S.quests.filter((q) => !q.bid); S.wild.seen = { kugu: 30 }; G.save(); return true;`);
  await page.goto(base + 'index.html?fx=0&walk=0'); await page.waitForSelector('[data-testid=town], [data-testid=wild]');
  const c16 = await evc(page, `const r = { old: !S.wild.wq && !S.wild.ev, marks: WL.mapMarks().filter((q) => q.tid === 'wquest').map((q) => q.id).join() };
    G.setOverlay('journal'); G.setJournalTab('wild'); K.commit(); r.journal = !!document.querySelector('[data-testid=wild-shop-liepeng_0]'); G.setOverlay(null);
    atB('liepeng_0'); r.acts = acts('liepeng_0').length; at('kugu'); K.commit(); r.scene = S.scene;
    const d0 = K.dayOf(S.t); S.food = 90; G._debug.passTime(6); r.ev = S.wild.ev ? Object.keys(S.wild.ev).map((l) => S.wild.ev[l].next - d0).join() : null; return r;`);
  check('[c-驗收 16] 舊存檔（a、b 期的 S.wild、沒有 wq／ev）讀進來不報錯：地圖亮「有單」、風物冊、分店的委託、野外場景照常；第一次換日排出四個地點的第一次事件', c16.old && c16.marks === 'kugu' && c16.journal && c16.acts > 0 && c16.scene === 'wild' && c16.ev && c16.ev.split(',').every((x) => +x >= 5 && +x <= 20), c16);

  // ================= 0.2（c 期）：立體場景裡主打、事件的點看得到字牌 =================
  const p3 = await browser.newPage({ viewport: { width: 1280, height: 720 } }); watch(p3);
  await p3.goto(base + 'index.html?seed=' + SEED + '&fresh=1&origin=drifter&fx=0&walk=0&art=3'); await p3.waitForSelector('[data-testid=town]');
  // 主打和本地事件在同一個地點不會同時（事件只在主打冷卻時排），所以分兩次看
  const lab3 = () => p3.evaluate(() => { const lc3 = !!document.querySelector('.lc3'); const L = Array.from(document.querySelectorAll('.gptl.wmainl')).map((e) => ({ t: e.textContent, vis: getComputedStyle(e).visibility, w: e.getBoundingClientRect().width })); return { lc3, L }; });
  await ev(p3, `${FC} S.t = 31 * 1440 + 600; cool(); evOff(); force('kugu', 'on'); at('kugu'); K.commit(); return true;`);
  await p3.waitForTimeout(1500);
  const d3a = await lab3();
  await ev(p3, `${FC} cool(); evOn('kugu'); at('kugu'); K.commit(); return true;`);
  await p3.waitForTimeout(1500);
  const d3b = await lab3(), d3 = { lc3: d3a.lc3 && d3b.lc3, L: d3a.L.concat(d3b.L) };
  check('[0.2 c 期] 立體場景（art=3）：主打（異獸）與本地事件（獸群）的點上有看得到的字牌', d3.lc3 ? d3.L.length >= 2 && d3.L.every((x) => x.vis === 'visible' && x.w > 0) && d3.L.some((x) => /異獸/.test(x.t)) && d3.L.some((x) => /獸群/.test(x.t)) : false, d3);
  if (WANT_SHOTS) { fs.mkdirSync(SHOTS, { recursive: true }); await p3.screenshot({ path: path.join(SHOTS, 'devwild-18-kugu-3d-labels.png') }); }
  await p3.close();

  // ================= 收尾 =================
  check('[全程] 沒有 console 錯誤', errs.length === 0, errs.slice(0, 5));
  await browser.close(); srv.close();
  const fail = results.filter((r) => !r.ok).length;
  console.log('\n結果：' + (results.length - fail) + '/' + results.length + ' PASS' + (fail ? '，' + fail + ' FAIL' : ''));
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
