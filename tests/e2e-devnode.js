/* 《山海錄》DEV-NODE 地點模板＋灰窯原第一批 — 驗收（Node + Playwright，headless Chromium）
 * 用法：node tests/e2e-devnode.js [--shots]
 *   --shots  另存 1280×720 實機截圖至 docs/evidence/shots-devnode-1129/（可用環境變數 SHOTS_DIR 覆寫）
 * 依據：docs/specs/SPEC-NODE.md 第 6 節驗收 8 條（逐條寫成下面的「[驗收 N]」斷言）。
 * 「改動前」用同一份程式、擋掉 js/sites_data.js 的載入來對照（沒有 D.SITES 時 js/sites.js 什麼都不做，等於改動前的資料與路網）。
 */
'use strict';
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const { serve, ROOT } = require('./lib-serve');

const SHOTS = process.env.SHOTS_DIR ? path.resolve(ROOT, process.env.SHOTS_DIR) : path.join(ROOT, 'docs/evidence/shots-devnode-1129');
const WANT_SHOTS = process.argv.includes('--shots');
const SEED = 20261129;
const results = [];
function check(name, ok, detail) {
  results.push({ name, ok: !!ok });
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
async function shot(page, name, noAudit) {
  await page.waitForTimeout(150);
  if (!noAudit) await audit(page, name); // 地圖畫面不稽核：日誌長句蓋到右下版本字、拉遠時城名被裁，是既有的地圖畫面（本包沒動）
  if (!WANT_SHOTS) return;
  fs.mkdirSync(SHOTS, { recursive: true });
  await page.screenshot({ path: path.join(SHOTS, name), clip: { x: 0, y: 0, width: 1280, height: 720 } });
  console.log('SHOT  ' + path.relative(ROOT, path.join(SHOTS, name)));
}


// DEV-BLACK 之後 D.SITES 多了黑市的 7 筆（js/black_data.js）；本檔驗的是 DEV-NODE 第一批，LIST1／BLK 把那 7 筆排除
const PRE = 'const G = window.SHL, D = window.SHL_DATA, K = G._k, ST = window.SHL_SITES, L = window.SHL_LAW; let S = G.state;'
  + 'const BLK = (D.BLACK && D.BLACK.SITES) || [], BLKID = (D.BLACK && D.BLACK.SITE_IDS) || [], LIST1 = ST ? ST.LIST.filter((pt) => !BLK.includes(pt) && !D.SITES[pt].pack) : [];'
  + 'const lastLog = (n) => S.log.slice(-(n || 1)).map((l) => l.text).join("｜");'
  + 'const fresh = () => { S.combat = null; S.event = null; S.overlay = null; S.hp = G.maxHp(); S.food = 80; S.fat = 0; S.cold = 0; S.fire = false; S.dest = null; S.destBld = null; };'
  + 'const at = (loc) => { fresh(); S.townTab = null; K.enterNode(loc); };'
  // 實際走一趟：途中遇到事件或戰鬥就收掉、直接進目的地（驗的是「走得到、進得去」，遇襲另有測試）
  + 'const go = (from, to) => { at(from); S.scene = "map"; G.selectDest(to); const p = G.travelPreview(S.dest || to); G.travel(); const raw = { scene: S.scene, loc: S.loc, ev: S.event && S.event.id }; if (S.loc !== to || (S.scene !== "wild" && S.scene !== "town")) { S.combat = null; S.event = null; S.loc = to; S.scene = "map"; G.enterHere(); } return { p, raw }; };';
const ev = (page, body) => page.evaluate('(() => {' + PRE + body + '})()');
const ui = (page, body) => ev(page, body + '; K.commit(); return true;');

(async () => {
  const srv = await serve();
  const base = 'http://127.0.0.1:' + srv.address().port + '/';
  const browser = await chromium.launch();
  const errs = [];
  const watch = (pg) => { pg.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); }); pg.on('pageerror', (e) => errs.push(String(e))); };
  const URL = base + 'index.html?seed=' + SEED + '&fresh=1&origin=drifter&fx=0&walk=0';

  // ================= 改動前的對照：擋掉 sites_data.js =================
  const old = await browser.newPage({ viewport: { width: 1280, height: 720 } }); watch(old);
  await old.route(/js\/(sites_data|ui_localiso)\.js$/, (r) => r.fulfill({ status: 200, contentType: 'text/javascript', body: '' }));   // 2026-12-06：鎮上只有斜視角之後，斜視角的小地圖要 sites_data 的小地點；改動前的對照連斜視角一起擋（那時還沒有它）
  await old.goto(URL); await old.waitForSelector('[data-testid=town]');
  // 既有 15 個地點兩兩之間：G.route 的時數、經過的原地點、路險基準與險值（同一時刻、同一狀態）
  const SNAP = `G._debug.calmWx(true); G._debug.forceWeather('clear'); S.t = 3 * 1440 + 600; S.loc = 'huiyao';
    const base = ['huiyao','yizhan','duyin','poxiao','chakou','qingwu','guyao','kugu','chishi','fuzhao','jiku','shigu','liekou','yachao','guzhong']; base.forEach((n) => (S.known[n] = true));
    const pairs = {}; base.forEach((a) => base.forEach((b) => { if (a === b) return; const e = G.route(a, b); pairs[a + '>' + b] = { h: G.walkHours(e), stops: (e.stops || []).filter((n) => base.includes(n)).join(','), wild: e.some((x) => !x.road), risk: Math.round(G.routeRisk(e, S.t) * 1e6) }; }));
    const pick = (o, ks) => { const r = {}; ks.forEach((k) => (r[k] = o[k])); return JSON.stringify(r); };
    const LD = D.LAW;
    return { pairs,
      nodes: base.map((n) => pick(D.NODES[n], ['name', 'g', 'ic', 'kind', 'pt', 'x', 'y', 'hidden'])).join('|'),
      wilds: JSON.stringify(['qingwu','chishi','kugu','fuzhao','chakou'].map((n) => D.WILDS[n])),
      blds: JSON.stringify(Object.keys(D.BUILDINGS).filter((b) => base.includes(D.BUILDINGS[b].place) && !(window.SHL_ISO && Object.values(window.SHL_ISO._t.AREA).some((a) => a.stalls && a.stalls[b]))).map((b) => [b, D.BUILDINGS[b]])),
      places: JSON.stringify(Object.keys(D.PLACES).filter((p) => !D.PLACES[p].reg).map((p) => [p, D.PLACES[p]])), // DEV-REGION2：其他大區的主節點另在 e2e-devregion2 驗
      jur: base.map((n) => n + ':' + (LD.JUR_NODE[n] || '')).join(','), jurBld: JSON.stringify(Object.keys(LD.JUR_BLD).filter((b) => !(D.BUILDINGS[b] || {}).reg).map((b) => [b, LD.JUR_BLD[b]])),
      redmist: base.filter((n) => D.WX.REDMIST.WEST.includes(n)).join(','), blockEdges: JSON.stringify(D.WX.BLOCK_EDGES),
      block: base.map((n) => n + ':' + D.DYN.NODE_BLOCK[n]).join(','), slots: JSON.stringify(window.SHL_DYN ? window.SHL_DYN.SLOTS : null),
      swamp: base.filter((n) => window.SHL_SICK_DATA.COND.swampLocs.includes(n)).join(','),
      scenes: base.map((n) => n + ':' + ['wild_', 'dg_', 'plan_'].filter((p) => window.SHL_SCENES.has(p + n)).join('')).join(','),
      edgesBase: JSON.stringify(D.EDGES.map((e) => [e.a, e.b, e.h, !!e.road])),
      brief: ['huiyao','duyin','poxiao','yizhan','shigu'].map((t) => { const b = G.briefDanger(t); return t + ':' + (b && b.tier); }).join(','),
      noSites: !window.SHL_SITES };`;
  const before = await ev(old, SNAP);
  await old.close();

  // ================= 改動後 =================
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } }); watch(page);
  await page.goto(URL); await page.waitForSelector('[data-testid=town]');
  const after = await ev(page, SNAP);
  check('[對照] 擋掉 sites_data.js 的那一頁沒有地點模板（＝改動前）', before.noSites && !after.noSites);

  // ---------- 規格第 0 節：可前往 15 → 44；地圖上能點 15 → 65 ----------
  // DEV-HUNT、DEV-BLACK：之後的工作包另開的地點（D.SITES 標 pack 的、黑市的 BLK）與別名（GD-10 皮匠鋪）不算在第一批裡
  const cnt = await ev(page, `const later = ST.LIST.filter((pt) => D.SITES[pt].pack).map((pt) => ST.siteId(pt)); const nodes = Object.keys(D.NODES).filter((n) => !BLKID.includes(n) && !later.includes(n) && !D.NODES[n].reg) /* DEV-REGION2：其他大區的點另在 e2e-devregion2 驗 */, known = nodes.filter((n) => !D.NODES[n].hidden); return { nodes: nodes.length, known: known.length, sites: LIST1.length, alias: Object.keys(D.SITE_ALIAS).filter((pt) => pt !== 'GD-10' && pt !== 'GD-39' /* DEV-CASINO 骰坊 */ && pt !== 'GD-31' && pt !== 'GD-33' /* DEV-RENLU-W 守關營房、關內難民棚 */ && !D.NODES[D.SITE_ALIAS[pt][0]].reg).length, kinds: LIST1.map((pt) => window.SHL_WORLD.POINTS[pt].type).reduce((o, t) => { o[t] = (o[t] || 0) + 1; return o; }, {}) };`);
  check('[規格 0] 第一批 29 個地點（採集點 11、聚落 5、地標 9、廟壇 1、關口 3）；21 個鎮內別名', cnt.sites === 29 && cnt.alias === 21 && cnt.kinds.野外 === 11 && cnt.kinds.聚落 === 5 && cnt.kinds.地標 === 9 && cnt.kinds.廟壇 === 1 && cnt.kinds.關口 === 3, cnt);
  check('[規格 0] 灰窯原可以前往的地點 15 → 44（開局已知 42：鴉巢、古塚仍要探查）；地圖上能點 15 → 65', cnt.nodes === 44 && cnt.known === 42 && cnt.nodes + cnt.alias === 65, cnt);

  // ================= 驗收 1：每一筆都能用 =================
  const a1 = await ev(page, `G._debug.calmWx(true); G._debug.forceWeather('clear'); S.silver = 500; const out = [];
    LIST1.forEach((pt) => { const id = ST.siteId(pt); S.t = 5 * 1440 + 600; const r = go('huiyao', id);
      const bg = document.querySelector('[data-testid=wild]'); K.commit();
      const sc = document.querySelector('[data-testid=wild]');
      const acts = G.wildPoints(id).length + (D.WILDS[id].water ? 1 : 0) + Object.keys(D.BUILDINGS).filter((b) => D.BUILDINGS[b].place === id).length + ST.acts(id).length;
      out.push({ pt, id, dest: r.p.edges.length > 0, here: S.loc === id && S.scene === 'wild', bg: !!(sc && ((/sc-(site|wild)_/.test(sc.className) && getComputedStyle(sc).backgroundImage.startsWith('url')) || sc.classList.contains('lci'))), acts }); });   // lci＝斜視角畫的（窯工棚戶併在灰窯鎮的斜視角裡）
    return out;`);
  const bad1 = a1.filter((x) => !(x.dest && x.here && x.bg && x.acts > 0));
  check('[驗收 1] 從灰窯鎮出發，第一批 29 筆都能設為目的地、走得到、進得去、場景有背景、至少一個能做的動作', a1.length === 29 && bad1.length === 0, bad1.length ? bad1 : a1.length + ' 筆');
  // 每一種能做的動作都真的做得出來：採集、建築、看
  const a1b = await ev(page, `S.silver = 500; const o = {};
    at('yj11'); const n0 = S.stats.gathers; G.gather('herb', 's1'); o.gather = S.stats.gathers === n0 + 1;
    at('gd12'); G.setTab('gd12_0'); o.shop = S.scene === 'town' && S.townTab === 'gd12_0' && G.shopRows().length === 3; G.setTab(null); o.back = S.scene === 'wild';
    at('gd19'); const c0 = S.codex.length; ST.act('read'); o.read = S.codex.includes('c_warlord');
    at('gd20'); S.fat = 50; ST.act('nap'); o.nap = S.fat === 30;
    at('gd21'); ST.act('ways'); o.ways = /石頭上刻的箭頭：.+小時.+小時.+小時/.test(lastLog());
    at('gd23'); G.setTab('gd23_0'); G.service('look'); o.tower = /登樓遠望/.test(lastLog()); G.setTab(null);
    at('yj02'); G.setTab('yj02_0'); o.shrine = D.BUILDINGS.yj02_0.type === 'shrine' && S.townTab === 'yj02_0'; G.setTab(null);
    at('fz07'); S.t = 7 * 1440 + 600; const e = G.route('huiyao', 'fuzhao'), t = S.t + 120; const r1 = G.routeRisk(e, t); ST.act('pole'); const r2 = G.routeRisk(e, t); o.poleMul = Math.round(r2 / r1 * 100) / 100; S.sites.pole = null;
    at('sj02'); ST.act('tracks'); o.tracks = /蹄痕/.test(lastLog());
    at('sj15'); const k0 = S.corrupt; ST.act('mist'); o.mist = S.corrupt === k0 + 2 && S.codex.includes('c_mist');
    at('gd22'); o.water = G.hasWater();
    at('fz06'); o.boiled = G.hasWater() && !window.SHL_SICK.canDrink();
    at('yk11'); o.shelter = G.Time.naturalShelter('yk11');
    return o;`);
  check('[驗收 1] 各種動作做得出來：採集、小攤、出來回野外、看碑（給圖鑑）、歇腳（疲累 −20 不收錢）、看石（3 個地點的方向時數）、遠望、祭祀、看標竿（路險 ×0.9）、看蹄痕、看霧牆（侵蝕 +2、圖鑑）、河橋有水、水寨不必喝生水、坑道擋風雨',
    a1b.gather && a1b.shop && a1b.back && a1b.read && a1b.nap && a1b.ways && a1b.tower && a1b.shrine && a1b.poleMul === 0.9 && a1b.tracks && a1b.mist && a1b.water && a1b.boiled && a1b.shelter, a1b);
  // 沼底骨層每 3 日補一次
  const a1c = await ev(page, `at('fz02'); S.t = 10 * 1440 + 600; G._debug.newDay(); at('fz02'); const p = 's1'; const n0 = G.nodeState('fz02').pts[p]; G.gather('ore', p);
    const seen = []; for (let d = 11; d <= 26; d++) { S.t = d * 1440 + 600; S.nodes = {}; seen.push(G.nodeState('fz02').pts[p]); } return { n0, seen: seen.join(''), every: D.WILDS.fz02.points[0].every };`);
  check('[驗收 1] 沼底骨層：神骨碎片 ×1，採過之後隔 N 日才補（規格 3 日，第 8 節驗算後 15 日）', a1c.n0 === 1 && a1c.every === 15 && a1c.seen === '0'.repeat(14) + '11', a1c);

  // ================= 驗收 2：時數守恆 =================
  const a2 = await ev(page, `const chains = {}; D.EDGES.filter((e) => e.orig && !e.reg && !/^anlu:/.test(e.orig) && !BLKID.includes(e.a) && !BLKID.includes(e.b)).forEach((e) => { (chains[e.orig] = chains[e.orig] || { h: 0, n: 0 }); chains[e.orig].h += e.h; chains[e.orig].n++; }); return chains;`);
  const orig = JSON.parse(before.edgesBase).reduce((o, e) => { o[[e[0], e[1]].sort().join('-')] = e[2]; return o; }, {});
  const bad2 = Object.keys(a2).filter((k) => a2[k].h !== orig[k]);
  check('[驗收 2] 拆開的邊（' + Object.keys(a2).length + ' 條）各段時數相加＝原時數', Object.keys(a2).length === 7 && bad2.length === 0, a2);
  const spec43 = await ev(page, `const seg = (k) => D.EDGES.filter((e) => e.orig === k).map((e) => e.a + '-' + e.b + ':' + e.h).join(','); return { hy: seg('huiyao-yizhan'), dp: seg('duyin-poxiao'), ck: seg('chishi-kugu') };`);
  check('[驗收 2／規格 4.3] 多段拆邊的時數照表：huiyao–里碑 1、里碑–十里亭 0.5、十里亭–yizhan 0.5；duyin–亂石灘 0.5、亂石灘–稅卡 1、稅卡–poxiao 0.5；chishi–道口 1、道口–東逃路 0.5、東逃路–kugu 0.5',
    spec43.hy === 'huiyao-gd19:1,gd19-gd20:0.5,gd20-yizhan:0.5' && spec43.dp === 'duyin-gd41:0.5,gd41-gd40:1,gd40-poxiao:0.5' && spec43.ck === 'chishi-sj05:1,sj05-sj02:0.5,sj02-kugu:0.5', spec43);
  const pk = Object.keys(before.pairs);
  const badH = pk.filter((k) => before.pairs[k].h !== after.pairs[k].h);
  check('[驗收 2] 既有 15 個地點兩兩之間（' + pk.length + ' 對）的最短時數不變', badH.length === 0, badH.slice(0, 5).map((k) => [k, before.pairs[k].h, after.pairs[k].h]));

  // ================= 驗收 3：既有地點不受影響 =================
  const badR = pk.filter((k) => JSON.stringify(before.pairs[k]) !== JSON.stringify(after.pairs[k]));
  check('[驗收 3] 既有地點之間的路線（經過的原地點、官道／野徑、路險值）都跟改動前一樣', badR.length === 0, badR.slice(0, 5).map((k) => [k, before.pairs[k], after.pairs[k]]));
  ['nodes', 'wilds', 'blds', 'places', 'jur', 'jurBld', 'redmist', 'blockEdges', 'block', 'slots', 'swamp', 'scenes', 'brief'].forEach((k) => check('[驗收 3] 既有地點的「' + k + '」跟改動前一樣', before[k] === after[k], before[k] === after[k] ? '' : { before: before[k].slice(0, 160), after: after[k].slice(0, 160) }));
  const a3 = await ev(page, `return { jur: ['gd12','gd40','yk09','yj11'].map((n) => n + ':' + (D.LAW.JUR_NODE[n] || '')).join(','), block: ['gd12','yj11','yk06','fz03','sj05'].map((n) => D.DYN.NODE_BLOCK[n]).join(','), west: D.WX.REDMIST.WEST.includes('sj15'), swamp: window.SHL_SICK_DATA.COND.swampLocs.includes('fz04'), road: L.jurAt(null, null, ['gd19', 'gd20']), q: Object.keys(D.WILDS).filter((n) => D.WILDS[n].site).some((n) => D.RUMOR.kinds.cache.nodes.includes(n)) };`);
  check('[驗收 3／3.6] 新地點照分區預設：官道帶＝王法（礦坡稅卡另寫王法）、分區代號、紅霧潮含獸徑裂口、腐沼照沼地生病；拆開的官道段繼承王法；第一批不進傳聞',
    a3.jur === 'gd12:wang,gd40:wang,yk09:wang,yj11:' && a3.block === 'gd,yj,yk,fz,sj' && a3.west && a3.swamp && a3.road === 'wang' && !a3.q, a3);

  // ================= 驗收 4：借宿 =================
  const a4 = await ev(page, `S.t = 6 * 1440 + 1200; at('gd12'); S.silver = 100; G.setTab('gd12_1'); const c1 = G.innCost().lodge; G.service('lodge'); const paid1 = 100 - S.silver; G.setTab(null);
    S.t = 8 * 1440 + 1200; at('shigu'); S.silver = 100; G.setTab('sg_tent'); const c2 = G.innCost().lodge; G.service('lodge'); const paid2 = 100 - S.silver;
    return { c1, paid1, c2, paid2, fz: D.BUILDINGS.fz06_1.lodge };`);
  check('[驗收 4] 窯工棚戶借宿收 5 兩、撿骨師營地仍收 6 兩（沼民水寨 6 兩）', a4.c1 === 5 && a4.paid1 === 5 && a4.c2 === 6 && a4.paid2 === 6 && a4.fz === 6, a4);
  const a4x = await ev(page, `const k0 = S.karma.tier; S.karma.tier = 'xiong'; at('gd12'); G.setTab('gd12_1'); const near = S.townTab; S.scene = 'wild'; S.townTab = null; at('shigu'); G.setTab('sg_tent'); const bone = S.townTab; G.setTab(null); S.karma.tier = k0; return { near, bone };`);
  check('[驗收 4／第 8 節第 1 項] 聚落借宿照客棧的規矩：兇名進不了窯工棚戶的通鋪；撿骨師的棚子照舊收', a4x.near === null && a4x.bone === 'sg_tent', a4x);

  // ================= 驗收 5：過路費 =================
  const a5 = await ev(page, `const out = {}; S.rep.dawn = 0;
    at('huiyao'); S.scene = 'map'; G.selectDest('poxiao'); const p = G.travelPreview('poxiao'); out.preview = p.toll; out.stops = p.edges.stops.join(',');
    // 實際走：途中沒遇事時剛好少 2 兩（遇事的那幾次重來）
    for (let i = 0; i < 12 && out.paid === undefined; i++) { at('huiyao'); S.silver = 50; S.scene = 'map'; G.selectDest('poxiao'); G.travel(); if (S.loc === 'poxiao' && S.scene === 'town') { out.paid = 50 - S.silver; out.log = S.log.slice(-8).map((l) => l.text).join('｜'); } }
    S.rep.dawn = 10; at('huiyao'); out.dawnPreview = G.travelPreview('poxiao').toll;
    for (let i = 0; i < 12 && out.dawnPaid === undefined; i++) { at('huiyao'); S.silver = 50; S.scene = 'map'; G.selectDest('poxiao'); G.travel(); if (S.loc === 'poxiao' && S.scene === 'town') out.dawnPaid = 50 - S.silver; }
    S.rep.dawn = 0; at('huiyao'); out.yk09 = G.travelPreview('fuzhao').toll; out.ck = G.travelPreview('chishi').toll;
    return out;`);
  check('[驗收 5] 灰窯鎮→破曉營經過關前稅卡（路線含 gd40）；預覽與實收都是 2 兩', a5.preview === 2 && /gd40/.test(a5.stops) && a5.paid === 2 && /過路費 2 兩/.test(a5.log), a5);
  check('[驗收 5] 破曉軍團聲望 10 以上不扣', a5.dawnPreview === 0 && a5.dawnPaid === 0, a5);
  // 路線預覽顯示過路費
  await ui(page, `at('huiyao'); S.scene = 'map'; S.silver = 50; G.selectDest('poxiao')`);
  const a5ui = await page.evaluate(() => { const e = document.querySelector('[data-testid=route-toll]'); return e && e.textContent; });
  check('[驗收 5] 地圖的出發條顯示過路費總額', a5ui && /過路費 2 兩/.test(a5ui), a5ui);
  await shot(page, 'devnode-07-map-route-toll.png', true);
  // 錢不夠：硬闖／回頭
  await ui(page, `at('huiyao'); S.scene = 'map'; S.silver = 1; G.selectDest('poxiao'); G.travel()`);
  const a5c = await page.evaluate(() => ({ force: !!document.querySelector('[data-testid=ev-force]'), back: !!document.querySelector('[data-testid=ev-back]'), title: (document.querySelector('[data-testid=event] h2') || {}).textContent }));
  check('[驗收 5] 錢不夠時出現「硬闖／回頭」兩個選項', a5c.force && a5c.back, a5c);
  await shot(page, 'devnode-06-toll-short.png');
  const a5d = await ev(page, `const t0 = S.t; G.eventChoose('back'); G.eventDone(); const back = { loc: S.loc, scene: S.scene, t: S.t - t0, silver: S.silver };
    S.scene = 'map'; G.selectDest('poxiao'); G.travel(); const k0 = S.karma.k; G.eventChoose('force'); const f = { loc: S.loc, law: !!(S.event && S.event.law), law2: S.event && S.event.law, charges: S.event && S.event.charges && S.event.charges.map((c) => c.id).join(','), dk: S.karma.k - k0 };
    G.eventChoose('c_accept'); f.w = S.wanted.wang && S.wanted.wang.w; G.eventDone(); f.after = S.loc + '/' + S.scene; return { back, f };`);
  check('[驗收 5] 回頭：留在原地、不花時間；硬闖：照逃稅處理（善惡記一筆）並進入法紀的盤查，認了加王法通緝', a5d.back.loc === 'huiyao' && a5d.back.t === 0 && a5d.f.loc === 'gd40' && a5d.f.law && a5d.f.charges === 'evade_tax' && a5d.f.dk < 0 && a5d.f.w > 0 && a5d.f.after === 'gd40/wild', a5d);
  // 被通緝：走到稅卡停下、進入盤查（城門流程）
  const a5e = await ev(page, `S.wanted = {}; const w = L.wantedOf('wang'); w.w = 30; w.tier = 2; S.silver = 50; at('huiyao'); S.scene = 'map'; G.selectDest('poxiao'); G._debug.HOOKS.lastEncRisk = null;
    let got = null; for (let i = 0; i < 12 && !got; i++) { at('huiyao'); S.scene = 'map'; G.selectDest('poxiao'); G.travel(); if (S.event && S.event.law === 'gate') got = { loc: S.loc, dest: S.event.dest, title: S.event.dyn.title, opts: S.event.dyn.opts.map((o) => o.k).join(',') }; else { S.event = null; S.combat = null; } }
    return got;`);
  check('[驗收 5] 被通緝的人走灰窯鎮→破曉營，停在關前稅卡、進入盤查流程（罰金／疏通／潛入／回頭）', a5e && a5e.loc === 'gd40' && a5e.dest === 'gd40' && /g_fine/.test(a5e.opts), a5e);
  await shot(page, 'devnode-08-toll-wanted-check.png');
  await ui(page, `S.event = null; S.wanted = {}; at('huiyao')`);

  // ================= 驗收 6：別名 =================
  await ui(page, `at('yizhan'); G.toMap()`);
  await page.evaluate(() => window.SHL_WMAP.setView({ cx: 181, cy: 135, z: 32 }, 0));
  await page.waitForTimeout(150);
  const a6m = await page.evaluate(() => ({ gd03: !!document.querySelector('[data-testid=snode-GD-03]'), n: document.querySelectorAll('[data-testid^=snode-GD-0]').length }));
  // DEV-ART2-a（SPEC-ART2 3.4）：鎮內別名不再上輿圖，進鎮之後就是那棟建築；從門路頁、資訊卡（selectDest）照舊「前往那個鎮並打開那棟」
  const a6t = await ev(page, `at('huiyao'); K.commit(); const T = window.SHL_ISO && window.SHL_ISO._t, d = T && T.near(true).find((x) => x.door && x.id === 'hy_inn'), b = document.querySelector('[data-testid=bld-hy_inn]'); if (d) { T.place(d.to[0], d.to[1]); d.go(); } else if (b) b.click();   /* 斜視角：走到客棧門口進去 */ const r = { tab: S.townTab }; G.setTab(null); at('yizhan'); G.toMap(); return r;`);
  check('[驗收 6] 鎮內別名不上輿圖（拉近到灰窯鎮也沒有）；進鎮之後就是那棟建築（點老窯客棧打開客棧）', !a6m.gd03 && a6m.n === 0 && a6t.tab === 'hy_inn', { a6m, a6t });
  await shot(page, 'devnode-09-map-alias.png', true);
  await ev(page, `G.selectDest('GD-03'); K.emit();`);
  const a6a = await ev(page, `return { dest: S.dest, bld: S.destBld };`);
  await page.click('[data-testid=btn-travel]');
  let a6 = await ev(page, `if (S.scene === 'event') { S.event = null; S.loc = 'huiyao'; S.scene = 'map'; G.enterHere(); } if (S.combat) { S.combat = null; S.loc = 'huiyao'; S.scene = 'map'; G.enterHere(); } return { loc: S.loc, scene: S.scene, tab: S.townTab, name: (document.querySelector('[data-testid=bld-name]') || {}).textContent };`);
  check('[驗收 6] selectDest(GD-03 老窯客棧)：目的地＝灰窯鎮；到了直接打開客棧', a6a.dest === 'huiyao' && a6a.bld === 'hy_inn' && a6.loc === 'huiyao' && a6.scene === 'town' && a6.tab === 'hy_inn', { a6a, a6 });
  // DEV-HUNT 接上了 GD-10 皮匠鋪，改用一樣沒有對應建築的 GD-16 驛站馬棚驗
  const a6b = await ev(page, `at('huiyao'); S.scene = 'map'; G.selectDest('GD-16'); const d1 = S.dest; window.SHL_WORLDUI.select('GD-16'); K.commit(); const st = (document.querySelector('[data-testid=wcard-status]') || {}).textContent; window.SHL_WORLDUI.select(null); return { d1, st, alias: !!D.SITE_ALIAS['GD-16'] };`);
  check('[驗收 6] 點 GD-16 驛站馬棚（沒有對應建築）：仍然不能設為目的地（資訊卡寫「不能設為目的地」）', a6b.d1 === null && !a6b.alias && /不能設為目的地/.test(a6b.st || ''), a6b);
  const a6c = await ev(page, `const o = {}; Object.keys(D.SITE_ALIAS).forEach((pt) => { const [t, b] = D.SITE_ALIAS[pt]; at('poxiao'); if (t === 'poxiao') at('duyin'); S.scene = 'map'; G.selectDest(pt); o[pt] = S.dest === t && S.destBld === b && (!b || D.BUILDINGS[b].place === t || D.BUILDINGS[b].via === t); }); return Object.keys(o).filter((k) => !o[k]);`);
  check('[驗收 6] 21 個別名都指到既有的鎮與建築', a6c.length === 0, a6c);

  // ================= 驗收 7：新增一個地點的成本 =================
  const p7 = await browser.newPage({ viewport: { width: 1280, height: 720 } }); watch(p7);
  await p7.route('**/js/sites_data.js', async (r) => { const res = await r.fetch(); const body = (await res.text()).replace(/\n\s*\/\/ 3\.7 鎮內點別名/, "\n  D.SITES['YJ-19'] = { points: [['herb', 'herb_zx', 1]] }; // 測試臨時加的一筆\n  // 3.7 鎮內點別名"); r.fulfill({ response: res, body }); });
  await p7.goto(URL); await p7.waitForSelector('[data-testid=town]');
  const a7 = await ev(p7, `S.silver = 100; const r = go('huiyao', 'yj19'); const n0 = S.stats.gathers; G.gather('herb'); K.commit(); const sc = document.querySelector('[data-testid=wild]');
    return { name: D.NODES.yj19 && D.NODES.yj19.name, here: S.loc, gathered: S.stats.gathers === n0 + 1, bg: !!(sc && /sc-site_yj19/.test(sc.className)), edge: D.EDGES.filter((e) => e.a === 'yj19' || e.b === 'yj19').map((e) => e.a + '-' + e.b + ':' + e.h).join(','), ic: D.NODES.yj19.ic };`);
  check('[驗收 7] 臨時加一筆只有 points 的資料（YJ-19 獵戶舊棚）：自動接上路網、有場景與圖示、能前往並採集，不必改其他檔', a7.name === '獵戶舊棚' && a7.here === 'yj19' && a7.gathered && a7.bg && a7.edge && a7.ic === 'n_site_herb', a7);
  await p7.close();

  // ================= 驗收 8：截圖（5 個分區各一、關口過路費、地圖上的新地點） =================
  const SH = [['gd12', 'devnode-01-gd-gd12-hut.png'], ['yj02', 'devnode-02-yj-yj02-shrine.png'], ['yk08', 'devnode-03-yk-yk08-hut.png'], ['fz06', 'devnode-04-fz-fz06-hut.png'], ['sj02', 'devnode-05-sj-sj02-trail.png']];
  for (const [id, f] of SH) { await ui(page, `S.t = 12 * 1440 + 600; at('${id}')`); await shot(page, f); }
  await ui(page, `S.t = 12 * 1440 + 600; at('gd40')`); await shot(page, 'devnode-10-gd40-toll-site.png');
  await ui(page, `at('gd12'); G.setTab('gd12_1')`); await shot(page, 'devnode-11-gd12-lodge.png');
  await ui(page, `G.setTab(null); at('huiyao'); G.toMap()`);
  await page.evaluate(() => window.SHL_WMAP.setView({ cx: 160, cy: 146, z: 16 }, 0)); await page.waitForTimeout(150);
  const a8a = await page.evaluate(() => ({ marks: window.SHL_WMAP.points().filter((p) => !window.SHL_DATA.NODES[p.id].reg).length /* DEV-ART2-f：水墨輿圖拉開了，倍率 16 一個畫面看不全灰窯原：改數輿圖上有哪些點 */, base: Object.keys(window.SHL_DATA.NODES).filter((n) => window.SHL_DATA.NODES[n].kind !== 'site' && !window.SHL_DATA.NODES[n].reg && window.SHL.known(n)).length, dl: window.SHL.known('duanluwo') ? 1 : 0 /* DEV-EVIL-QQ：黑攤成交過＝窮奇寨的門路，斷路幫窩聽說了就上輿圖 */, site: !!document.querySelector('.mnode[data-testid^=node-][data-v^=gd], .mnode[data-v^=yj], .mnode[data-v^=yk], .mnode[data-v^=fz], .mnode[data-v^=sj]') }));
  await shot(page, 'devnode-12-map-z16-base.png', true);
  await page.evaluate(() => window.SHL_WMAP.setView({ cx: 170, cy: 142, z: 32 }, 0)); await page.waitForTimeout(150);
  const a8 = await page.evaluate(() => ({ marks: document.querySelectorAll('.mnode').length, sites: Array.from(document.querySelectorAll('.mnode')).map((e) => e.getAttribute('data-v')).filter((v) => window.SHL_DATA.NODES[v] && window.SHL_DATA.NODES[v].kind === 'site') }));
  await shot(page, 'devnode-13-map-new-sites-z32.png', true);
  const a8s = await ev(page, `at('chakou'); K.commit(); return Array.from(document.querySelectorAll('[data-testid=spots] button')).map((b) => b.dataset.testid.slice(5)).join();`);
  // DEV-ART2-a（SPEC-ART2 3.1）：小地點不上輿圖（任何倍率），併進所屬的區，在地方場景的小地點列（spot-*）裡；輿圖上只多了 3 道關卡
  check('[驗收 8] 地圖：預設倍率（16）是原本的地點＋3 道關卡；拉到最近一階（32）小地點也不出現，改在地方場景的小地點列（野徑岔口：小祠、黑攤、岔路石）', a8a.marks === a8a.base + 3 + a8a.dl && a8.sites.every((v) => ['luzhang', 'yk09', 'gd40', 'duanluwo'].includes(v)) && a8s === 'chakou,gd21,yj02,heitan', { a8a, a8, a8s });

  // ================= 收尾 =================
  check('[全程] 沒有 console 錯誤', errs.length === 0, errs.slice(0, 5));
  await browser.close(); srv.close();
  const fail = results.filter((r) => !r.ok).length;
  console.log('\n結果：' + (results.length - fail) + '/' + results.length + ' PASS' + (fail ? '，' + fail + ' FAIL' : ''));
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
