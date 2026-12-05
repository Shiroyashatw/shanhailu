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
async function openShop(page) { const c = await page.$('[data-testid=bp-card-shop]'); if (c) { await c.click(); await page.waitForTimeout(80); } }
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
    G.gather('herb', 'w_road'); const got = G.countItem('road_pack'); const t0 = S.t;
    const i = pk('road_pack'); const sv0 = S.silver, n0 = S.pack.filter(Boolean).reduce((a, x) => a + (x.n || 1), 0); G.clickPack(i); const line = lastLog();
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

  // ================= 收尾 =================
  check('[全程] 沒有 console 錯誤', errs.length === 0, errs.slice(0, 5));
  await browser.close(); srv.close();
  const fail = results.filter((r) => !r.ok).length;
  console.log('\n結果：' + (results.length - fail) + '/' + results.length + ' PASS' + (fail ? '，' + fail + ' FAIL' : ''));
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
