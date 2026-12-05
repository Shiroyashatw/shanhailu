/* 《山海錄》DEV-REGION2-A 分區框架＋通路＋鎮西城 — 驗收（Node + Playwright，headless Chromium）
 * 用法：node tests/e2e-devregion2.js [--shots]
 *   --shots  另存 1280×720 實機截圖至 docs/evidence/shots-devregion2-1130/（可用環境變數 SHOTS_DIR 覆寫）
 * 依據：docs/specs/SPEC-REGION2.md 第 12 節驗收（屬於 A 包的 1–12 條，逐條寫成「[驗收 N]」）。
 * 「改動前」用同一份程式、擋掉 js/region_zz.js 的載入來對照（沒有第二區時，D.REGIONS 只有灰窯原，等於改動前的資料、路網與亂數序列）。
 * 開新大區的成本（驗收 11）：另開一頁，在 region_zz.js 後面接一筆只有一個野外主節點的假大區（崑崙丘），不改任何其他檔。
 */
'use strict';
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const { serve, ROOT } = require('./lib-serve');

const SHOTS = process.env.SHOTS_DIR ? path.resolve(ROOT, process.env.SHOTS_DIR) : path.join(ROOT, 'docs/evidence/shots-devregion2-1130');
const WANT_SHOTS = process.argv.includes('--shots');
const SEED = 20261130;
const results = [];
function check(name, ok, detail) {
  results.push({ name, ok: !!ok });
  console.log((ok ? 'PASS' : 'FAIL') + '  ' + name + (detail !== undefined && detail !== '' ? '  — ' + (typeof detail === 'string' ? detail : JSON.stringify(detail)) : ''));
}
// 版面稽核（精簡版：單屏、文字不重疊、不出欄）
async function audit(page, label) {
  const r = await page.evaluate(() => {
    const out = { scrollW: document.documentElement.scrollWidth, scrollH: document.documentElement.scrollHeight, overlaps: [], escapes: [] };
    const texts = []; const walker = document.createTreeWalker(document.getElementById('app'), NodeFilter.SHOW_TEXT); let n;
    while ((n = walker.nextNode())) {
      if (!n.nodeValue.trim()) continue;
      const el = n.parentElement, cs = getComputedStyle(el);
      if (cs.visibility === 'hidden' || cs.display === 'none' || el.closest('#tip, #shoptip, .overlay, svg')) continue;
      const rg = document.createRange(); rg.selectNodeContents(n);
      const col = el.closest('.col'), C = col && col.getBoundingClientRect();
      Array.from(rg.getClientRects()).filter((q) => q.width > 0.5 && q.height > 0.5).forEach((q) => {
        if (C && (q.left < C.left - 0.5 || q.right > C.right + 0.5 || q.top < C.top - 0.5 || q.bottom > C.bottom + 0.5)) out.escapes.push(n.nodeValue.trim().slice(0, 16));
        texts.push({ el, t: n.nodeValue.trim().slice(0, 12), q });
      });
    }
    for (let i = 0; i < texts.length; i++) for (let j = i + 1; j < texts.length; j++) {
      const a = texts[i], b = texts[j]; if (a.el === b.el) continue;
      const w = Math.min(a.q.right, b.q.right) - Math.max(a.q.left, b.q.left), h = Math.min(a.q.bottom, b.q.bottom) - Math.max(a.q.top, b.q.top);
      if (w > 2 && h > 2 && w * h > 4) out.overlaps.push([a.t, b.t]);
    }
    return out;
  });
  check('[' + label + '] 1280×720 單屏、文字不重疊、不出欄', r.scrollW <= 1280 && r.scrollH <= 720 && !r.overlaps.length && !r.escapes.length, { ov: r.overlaps.slice(0, 4), esc: r.escapes.slice(0, 4) });
}
async function shot(page, name, noAudit) {
  await page.waitForTimeout(150);
  if (!noAudit) await audit(page, name);
  if (!WANT_SHOTS) return;
  fs.mkdirSync(SHOTS, { recursive: true });
  await page.screenshot({ path: path.join(SHOTS, name), clip: { x: 0, y: 0, width: 1280, height: 720 } });
  console.log('SHOT  ' + path.relative(ROOT, path.join(SHOTS, name)));
}

const PRE = 'const G = window.SHL, D = window.SHL_DATA, K = G._k, ST = window.SHL_SITES, L = window.SHL_LAW; let S = G.state;'
  + 'const lastLog = (n) => S.log.slice(-(n || 1)).map((l) => l.text).join("｜");'
  + 'const fresh = () => { S.combat = null; S.event = null; S.overlay = null; S.hp = G.maxHp(); S.food = 80; S.fat = 0; S.cold = 0; S.fire = false; S.dest = null; S.destBld = null; };'
  + 'const at = (loc) => { fresh(); S.townTab = null; K.enterNode(loc); };'
  + 'const go = (from, to) => { at(from); S.scene = "map"; G.selectDest(to); const p = G.travelPreview(S.dest || to); const s0 = S.silver; G.travel(); const raw = { scene: S.scene, loc: S.loc, ev: S.event && S.event.id, paid: s0 - S.silver }; if (S.loc !== (S.dest || to) || (S.scene !== "wild" && S.scene !== "town")) { S.combat = null; S.event = null; S.scene = "map"; G.enterHere(); } return { p, raw }; };';
const ev = (page, body) => page.evaluate('(() => {' + PRE + body + '})()');
const ui = (page, body) => ev(page, body + '; K.commit(); return true;');

// 驗收 3 的同一組操作：灰窯原裡走幾趟、採集、過兩天；記下亂數、編號、委託、店、日誌
const SAME = `G._debug.calmWx(true); G._debug.forceWeather('clear');
  const shops = () => JSON.stringify(Object.keys(S.shops).filter((b) => !D.BUILDINGS[b].reg).map((b) => [b, S.shops[b]]));
  const r0 = { rng: S.rng, uid: S.uid, quests: S.quests.filter((q) => q.town !== 'zhenxi').map((q) => q.id + ':' + q.kind + ':' + (q.item || q.enemy || q.to)).join(','), shops: shops() };
  ['chakou', 'qingwu'].forEach((to) => { S.scene = 'map'; G.selectDest(to); G.travel(); S.combat = null; S.event = null; if (S.loc !== to) { S.loc = to; S.scene = 'map'; G.enterHere(); } });
  G.gather('herb', 'h1'); G._debug.passTime(48, { fat: 0, food: 0 });
  S.scene = 'map'; S.loc = 'huiyao'; G.enterHere();
  return { r0, rng: S.rng, uid: S.uid, pack: JSON.stringify(S.pack), quests: S.quests.filter((q) => q.town !== 'zhenxi').map((q) => q.id + ':' + q.status).join(','), shops: shops(), log: S.log.map((l) => l.text).filter((t) => !/鎮西/.test(t)).join('|'),
    towns: JSON.stringify([S.world.towns.huiyao, S.world.towns.duyin]), region: JSON.stringify(S.world.region),
    seats: Object.keys(D.SEATS).filter((id) => !/^seat_zx/.test(id) && id !== 'seat_hx_pit' /* DEV-ARENA-b 坑主排在其他大區之後：有沒有第二區，抽到的人不同 */ && !D.SEATS[id].byJob /* DEV-FOLK2 的 32 個職位同理排在最後 */).map((id) => { const x = S.world.np.seats[id]; const p = x && S.world.people[x.p]; return p ? p.sur + p.given : '-'; }).join(',') };`;
const PAIRS = `G._debug.calmWx(true); G._debug.forceWeather('clear'); S.t = 3 * 1440 + 600; S.loc = 'huiyao';
  const base = Object.keys(D.NODES).filter((n) => !D.NODES[n].reg); base.forEach((n) => (S.known[n] = true));
  const pairs = {}; ['huiyao','yizhan','duyin','poxiao','chakou','qingwu','kugu','fuzhao','shigu','gd40','yj11'].forEach((a) => base.forEach((b) => { if (a === b || D.NODES[b].sub) return; const e = G.route(a, b); pairs[a + '>' + b] = G.walkHours(e) + ':' + Math.round(G.routeRisk(e, S.t) * 1e6); }));
  return { pairs, brief: ['huiyao','duyin','poxiao','yizhan','shigu'].map((t) => { const b = G.briefDanger(t); return t + ':' + (b && b.risk); }).join(','), noRegion: !D.REGIONS.zz };`;

(async () => {
  const srv = await serve();
  const base = 'http://127.0.0.1:' + srv.address().port + '/';
  const browser = await chromium.launch();
  const errs = [];
  const watch = (pg) => { pg.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); }); pg.on('pageerror', (e) => errs.push(String(e))); };
  const URL = base + 'index.html?seed=' + SEED + '&fresh=1&origin=drifter&fx=0&walk=0';

  // ================= 改動前的對照：擋掉 region_zz.js =================
  const old = await browser.newPage({ viewport: { width: 1280, height: 720 } }); watch(old);
  await old.route('**/js/region_zz.js', (r) => r.fulfill({ status: 200, contentType: 'text/javascript', body: '' }));
  await old.goto(URL); await old.waitForSelector('[data-testid=town]');
  const bSame = await ev(old, SAME);
  await old.goto(URL); await old.waitForSelector('[data-testid=town]');
  const bPairs = await ev(old, PAIRS);
  await old.close();

  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } }); watch(page);
  await page.goto(URL); await page.waitForSelector('[data-testid=town]');
  const aSame = await ev(page, SAME);
  await page.goto(URL); await page.waitForSelector('[data-testid=town]');
  const aPairs = await ev(page, PAIRS);
  check('[對照] 擋掉 region_zz.js 的那一頁沒有第二區（＝改動前）', bPairs.noRegion && !aPairs.noRegion);

  // ================= 驗收 3：灰窯原不受影響 =================
  const keys = ['rng', 'uid', 'pack', 'quests', 'shops', 'log', 'towns', 'region', 'seats'];
  check('[驗收 3] 開局的亂數、編號、委託、灰窯原的店：跟改動前相同', JSON.stringify(aSame.r0) === JSON.stringify(bSame.r0), keys.filter((k) => aSame.r0[k] !== bSame.r0[k]));
  const diff = keys.filter((k) => aSame[k] !== bSame[k]);
  check('[驗收 3] 同一種子、同一組操作（走兩趟、採集、過兩天）：亂數、行囊、委託、店、日誌、兩鎮城況、匪勢、職位的人都跟改動前相同', diff.length === 0, diff);
  const badP = Object.keys(bPairs.pairs).filter((k) => bPairs.pairs[k] !== aPairs.pairs[k]);
  check('[驗收 2] 灰窯原既有地點兩兩之間（' + Object.keys(bPairs.pairs).length + ' 對）的最短時數與路險不變；出城路險不變', badP.length === 0 && bPairs.brief === aPairs.brief, { bad: badP.slice(0, 5), b: bPairs.brief, a: aPairs.brief });

  // ================= 驗收 1、2：走得到、時數守恆 =================
  await ui(page, `G._debug.calmWx(true); G._debug.forceWeather('clear'); S.silver = 200; S.t = 2 * 1440 + 6 * 60; at('huiyao')`);
  const a1 = await ev(page, `S.known.zhenxi = true; G._debug.HOOKS.lastEncRisk = null;
    const p = G.travelPreview('zhenxi'); const stops = (p.edges.stops || []).join(',');
    let got = null; for (let i = 0; i < 20 && !got; i++) { at('huiyao'); S.scene = 'map'; G.selectDest('zhenxi'); const s0 = S.silver, t0 = S.t; G.travel(); if (S.loc === 'zhenxi' && S.scene === 'town') got = { h: (S.t - t0) / 60, paid: s0 - S.silver, log: lastLog(3) }; else { S.combat = null; S.event = null; } }
    const px = G.route('poxiao', 'zhenxi'), zz = G.route('zhenxi', 'zhangze');
    return { h: p.hours, toll: p.toll, stops, got, px: G.walkHours(px), pxN: px.length, zz: G.walkHours(zz), zzSeg: zz.map((e) => e.h).join('+'), pxSeg: px.map((e) => e.h).join('+'), pxStops: px.stops.join(',') };`);
  check('[驗收 1] 灰窯鎮→鎮西城：官道 9 小時，經關前稅卡與東口關，共扣 4 兩', a1.h === 9 && a1.toll === 4 && /gd40/.test(a1.stops) && /zz13/.test(a1.stops) && a1.got && a1.got.h === 9 && a1.got.paid === 4, a1);
  check('[驗收 2] 破曉營－東口關－鎮西城 2＋1＝3；鎮西城－瘴口村－瘴澤 1.5＋1.5＝3', a1.px === 3 && a1.pxSeg === '2+1' && a1.pxStops === 'zz13,zhenxi' && a1.zz === 3 && a1.zzSeg === '1.5+1.5', a1);
  const a1t = await ev(page, `return { log: S.log.map((l) => l.text).filter((t) => /東口關的守兵/.test(t)).length };`);
  check('[4.3] 第一次過東口關，守兵提醒一句（蒙面巾、祛瘴丸）', a1t.log === 1, a1t);
  // 免收：白虎軍聲望 10
  const a1f = await ev(page, `S.rep.warlord = 10; const f = ST.tollFee('zz13'); S.rep.warlord = 0; return { free: f, fee: ST.tollFee('zz13') };`);
  check('[5.4] 東口關：白虎軍聲望 10 免收；平常 2 兩', a1f.free === 0 && a1f.fee === 2, a1f);
  await ui(page, `S.scene = 'map'; S.loc = 'zz13'; G.enterHere()`);
  await shot(page, 'devregion2-03-toll.png');

  // ================= 驗收 5：分坊 =================
  await ui(page, `at('zhenxi')`);
  const a5 = await page.evaluate(() => {
    const S = window.SHL.state, D = window.SHL_DATA, r = {};
    r.btns = Array.from(document.querySelectorAll('[data-testid^=ward-]')).map((b) => b.textContent).join(',');
    r.gate = (document.querySelector('[data-testid=bld-gate]') || {}).textContent;
    r.city = !!document.querySelector('[data-testid=city-bar], .citybar, .cbar');
    r.ward = {};
    return r;
  });
  const wards = ['dongshi', 'juncheng', 'nancheng'];
  for (const w of wards) {
    await page.click('[data-testid=ward-' + w + ']'); await page.waitForTimeout(60);
    const list = await page.evaluate(() => Array.from(document.querySelectorAll('.bld[data-testid^=bld-zx_]')).map((e) => e.getAttribute('data-testid').slice(4)));
    a5.ward[w] = list.join(',');
    if (WANT_SHOTS || w === 'dongshi') await shot(page, 'devregion2-0' + (wards.indexOf(w) + 4) + '-ward-' + w + '.png');
  }
  const wantW = { dongshi: 'zx_market,zx_inn,zx_apoth,zx_post', juncheng: 'zx_fu,zx_camp,zx_granary,zx_dawn', nancheng: 'zx_forge,zx_shrine' };
  check('[驗收 5] 鎮西城街上有東市、軍城、南城三個坊的按鈕；城門叫「城門」', a5.btns === '東市,軍城,南城' && a5.gate === '城門', a5);
  check('[驗收 5] 每坊列出該坊的建築（灰盒：格子排法）', wards.every((w) => a5.ward[w] === wantW[w]), a5.ward);
  const open = {};
  for (const w of wards) for (const b of wantW[w].split(',')) {
    await page.click('[data-testid=ward-' + w + ']'); await page.click('[data-testid=bld-' + b + ']'); await page.waitForTimeout(30);
    open[b] = await page.evaluate(() => window.SHL.state.townTab);
    await page.evaluate(() => window.SHL.setTab(null));
  }
  check('[驗收 5] 10 棟建築每棟都點得開', Object.keys(open).length === 10 && Object.keys(open).every((b) => open[b] === b), open);

  // ================= 驗收 6：城鎮循環＋舊存檔 =================
  const a6 = await ev(page, `const t = S.world.towns.zhenxi; G._debug.townTick(K.dayOf(S.t)); return { has: !!t, P: t.P, O: t.O, G: t.Geff, T: t.T, inc: t.brief.Inc, net: t.brief.treasuryNet, sPub: Math.round(G.sPub('zhenxi') * 0.57 * 100) / 100 };`);
  check('[驗收 6] 鎮西城有城況（起手繁榮 60、治安 65、駐軍守備）；日稅約 100 兩養得起守備；盤查發現率 0.81', a6.has && a6.G === 3 && Math.abs(a6.inc - 100) < 3 && a6.net > 0 && Math.abs(a6.sPub - 0.81) < 0.011, a6);
  await ui(page, `delete S.world.towns.zhenxi; S.quests = S.quests.filter((q) => q.id !== 'b_zz_toad'); K.save()`);
  await page.goto(base + 'index.html?seed=' + SEED + '&fx=0&walk=0'); await page.waitForSelector('[data-testid=town]');
  const a6b = await ev(page, `const t = S.world.towns.zhenxi, t0 = t && [t.P, t.T, t.O, t.Gnom]; at('zhenxi'); G._debug.townTick(K.dayOf(S.t)); return { t: t0, q: S.quests.filter((q) => q.id === 'b_zz_toad').length, scene: S.scene };`);
  check('[驗收 6] 沒有 world.towns.zhenxi 與第二區懸賞的存檔讀進來：不出錯，鎮西城以起手值出現、固定懸賞補上', a6b.t && a6b.t.join() === '60,600,65,3' && a6b.q === 1 && a6b.scene === 'town', a6b);
  const city = await page.evaluate(() => !!document.querySelector('[data-testid=city-bar]') || /城況/.test(document.getElementById('col-center').textContent));
  check('[驗收 6] 鎮西城街上有城況列', city);

  // ================= 驗收 7：法紀 =================
  const a7 = await ev(page, `S.wanted = {}; const w = L.wantedOf('wang'); w.w = 30; w.tier = 2; S.silver = 80;
    let got = null; for (let i = 0; i < 12 && !got; i++) { at('poxiao'); S.scene = 'map'; G.selectDest('zhenxi'); G.travel(); if (S.event && S.event.law) got = { loc: S.loc, dest: S.event.dest }; else { S.event = null; S.combat = null; } }
    S.event = null; S.wanted = {}; const w2 = L.wantedOf('wang'); w2.w = 30; w2.tier = 2; fresh(); S.loc = 'zz13'; S.scene = 'map'; const g2 = L.gate('zhenxi'); const gate = { on: g2, title: S.event && S.event.dyn && S.event.dyn.title };
    S.event = null; S.wanted = {}; const w3 = L.wantedOf('wang'); w3.w = 30; w3.tier = 1; at('zhenxi'); const C = L.surrender('wang');
    return { got, gate, jail: S.loc, scene: S.scene, jur: L.jurAt('zhenxi', 'zx_dawn'), jurT: L.jurAt('zhenxi') };`);
  check('[驗收 7] 灰窯原的王法通緝：走破曉營→鎮西城，停在東口關盤查；到鎮西城城門也盤查', a7.got && a7.got.loc === 'zz13' && a7.gate.on === true, a7);
  check('[驗收 7] 在鎮西城被捕（自首）關進鎮西城的牢；破曉分營算軍規、城裡算王法', a7.jail === 'zhenxi' && a7.scene === 'law' && a7.jur === 'jun' && a7.jurT === 'wang', a7);
  await ui(page, `S.case = null; S.wanted = {}; at('zhenxi')`);

  // ================= 驗收 8：瘴氣 =================
  const a8 = await ev(page, `G._debug.calmWx(true); G._debug.forceWeather('clear'); G._debug.noSick(false); S.sick = null; S.wardUntil = 0; S.equip.head = null;
    const acc = () => ((S.sick && S.sick.acc && S.sick.acc.swamp) || 0);
    const run = (h) => { const out = []; for (let i = 0; i < h * 2; i++) { G._debug.passTime(0.5, { fat: 0, food: 0 }); out.push(acc()); } return out; };
    at('zhangze'); const inLog = lastLog(1); const r = {};
    r.bare = run(3); S.sick = null; S.equip.head = G._debug.newEq('mask').eq; r.mask = run(6);
    S.sick = null; S.equip.head = null; S.wardUntil = S.t + 240; r.ward = run(4);
    G._debug.forceWeather('fog'); S.sick = null; S.wardUntil = 0; r.fog = run(2);
    at('zz16'); S.sick = null; G._debug.forceWeather('clear'); r.edge = run(6);
    at('zhenxi'); r.town = ST.zhangLv('zhenxi');
    return { r, inLog, lv: [ST.zhangLv('zhangze'), ST.zhangLv('zz16')] };`);
  const R8 = a8.r, last = (a) => a[a.length - 1];
  check('[驗收 8] 瘴澤（深處）沒防護：累積到 3 小時擲一次（第 3 小時歸零）', R8.bare[4] === 2.5 && R8.bare[5] === 0, R8.bare);
  check('[驗收 8] 戴蒙面巾：累積減半，要 6 小時才擲', R8.mask[5] === 1.5 && R8.mask[10] === 2.75 && R8.mask[11] === 0, R8.mask);
  check('[驗收 8] 吃了祛瘴丸：4 小時內不累積', R8.ward.every((x) => x === 0), R8.ward);
  check('[第 7 節] 霧天累積 ×1.5（2 小時就到 3 小時份）；瘴口村（沼邊）6 小時擲一次；鎮西城沒有瘴氣', R8.fog[1] === 1.5 && R8.fog[3] === 0 && R8.edge[10] === 5.5 && R8.edge[11] === 0 && R8.town === 0, { fog: R8.fog, edge: R8.edge });
  check('[第 7 節] 進入有瘴氣的地點記一行提示；濃度 瘴澤 2、瘴口村 1', /瘴氣/.test(a8.inLog) && a8.lv.join() === '2,1', a8);
  await ui(page, `S.sick = null; G._debug.forceWeather('fog'); at('zhangze')`);
  const a8u = await page.evaluate(() => ({ pill: (document.querySelector('[data-testid=site-zhang]') || {}).textContent, bg: (document.querySelector('[data-testid=wild]') || {}).className }));
  check('[第 7 節] 瘴澤野外畫面標出瘴氣濃度；場景由組裝器出 site_zhangze（底圖退回腐沼）', a8u.pill === '瘴氣・深處' && /sc-site_zhangze/.test(a8u.bg), a8u);
  await shot(page, 'devregion2-07-zhangze.png');
  await ui(page, `G._debug.forceWeather('clear')`);

  // ================= 驗收 9：物價 =================
  const a9 = await ev(page, `const H = D.PRICES.huiyao, Y = D.PRICES.duyin, Z = D.PRICES.zhenxi, bad = [];
    Object.keys(Z).forEach((k) => { if (H[k] === undefined || Y[k] === undefined) return; if (Z[k] < Math.min(H[k], Y[k]) || Z[k] > Math.max(H[k], Y[k])) bad.push(k); });
    const miss = Object.keys(H).filter((k) => Y[k] !== undefined && Z[k] === undefined);
    at('huiyao'); G.setTab('hy_apoth'); const p1 = G.sellPrice({ k: 'zhang_ai', n: 1 }), p2 = G.sellPrice({ k: 'chan_su', n: 1 }), p0 = G.sellPrice({ k: 'herb_zx', n: 1 });
    at('zhenxi'); G.setTab('zx_apoth'); const z1 = G.sellPrice({ k: 'zhang_ai', n: 1 });
    return { bad, miss, n: Object.keys(Z).length, p1, p2, p0, z1, ex: [Z.ore_fe, Z.ore_xs, Z.herb_zx, Z.pot_hp, Z.salt, Z.dogtag] };`);
  check('[驗收 9] 鎮西價格表每一樣都在灰窯與渡陰之間（' + a9.n + ' 樣）；兩鎮都有價的沒有漏', a9.bad.length === 0 && a9.miss.length === 0 && a9.ex.join() === '7,22,4,5,5,12', a9);
  check('[驗收 9] 瘴艾、蟾酥在灰窯原的店賣不掉；在懸壺總社收', a9.p1 === 0 && a9.p2 === 0 && a9.p0 > 0 && a9.z1 > 0, a9);
  const a9b = await ev(page, `at('zhenxi'); G.setTab('zx_inn'); return { rest: G.innCost().rest, granary: S.shops.zx_granary.map((r) => r.it.k + r.price).join(','), uids: S.shops.zx_market.filter((r) => r.it.eq).every((r) => r.it.eq.uid >= 1e7) };`);
  check('[5.2] 西城客棧住一晚 10 兩；糧倉賣乾餅、乾糧、山藥、粗鹽；鎮西的店補貨另算編號', a9b.rest === 10 && /bread/.test(a9b.granary) && /salt/.test(a9b.granary) && a9b.uids, a9b);
  await ui(page, `G.setTab(null)`);

  // ================= 驗收 10：敵人換表 =================
  const a10 = await ev(page, `S.event = { id: 'bandit', dest: 'zhangze', result: null }; S.scene = 'event'; G.eventChoose('fight'); const e1 = S.combat && S.combat.enemies.map((e) => e.id).join(',');
    S.combat = null; S.event = { id: 'bandit', dest: 'qingwu', result: null }; S.scene = 'event'; G.eventChoose('fight'); const e2 = S.combat && S.combat.enemies.map((e) => e.id).join(',');
    S.combat = null; S.event = { id: 'tracks2', dest: 'zhangze', result: null }; S.scene = 'event'; G.eventChoose('hunt'); const e3 = S.combat && S.combat.enemies.map((e) => e.id).join(',');
    S.combat = null; S.event = null; at('zhenxi'); return { e1, e2, e3 };`);
  check('[驗收 10] 去瘴澤的路上「劫匪攔路」打窮奇嘍囉、「異獸蹤跡」打瘴蟾；灰窯原照舊打劫匪', a10.e1 === 'zz_bandit' && a10.e2 === 'bandit' && a10.e3 === 'zz_toad', a10);
  const a10b = await ev(page, `const q = S.quests.find((x) => x.id === 'b_zz_toad'); return { q: q && [q.town, q.status, q.reward].join(), gen: S.quests.filter((x) => x.town === 'zhenxi' && !x.fixed).length };`);
  check('[Q5] 鎮西城委託板只有固定懸賞（瘴蟾 ×3、45 兩），不進每日生成', a10b.q === 'zhenxi,open,45' && a10b.gen === 0, a10b);

  // ================= 驗收 4：地圖 =================
  const a4 = await ev(page, `const WO = window.SHL_WORLD; return { open: WO.isOpen(124, 131) && WO.isOpen(106, 121) && WO.isOpen(160, 146), closed: !WO.isOpen(212, 26), alias: Object.keys(D.SITE_ALIAS).filter((p) => /^ZZ-/.test(p)).length };`);
  check('[驗收 4] 瘴澤與鎮西城不再壓暗（灰窯原照舊亮、北山照舊暗）；9 個城內別名', a4.open && a4.closed && a4.alias === 9, a4);
  await ui(page, `at('zhenxi'); G.toMap()`);
  await page.evaluate(() => window.SHL_WMAP.setView({ cx: 124, cy: 131, z: 32 }, 0)); await page.waitForTimeout(150);
  const a4m = await page.evaluate(() => ({ n: document.querySelectorAll('[data-testid^=snode-ZZ-]').length, z07: !!document.querySelector('[data-testid=snode-ZZ-07]') }));
  // DEV-ART2-a（SPEC-ART2 3.3、3.4）：城內別名不上輿圖（進城之後就是坊裡的建築）；輿圖上第二區是 10 個點
  const a4p = await page.evaluate(() => window.SHL_WMAP.points().filter((p) => window.SHL_DATA.NODES[p.id].reg).length);
  check('[驗收 4] 鎮西城附近拉到最近一階：城內別名不上輿圖；第二區輿圖上 10 個點', a4m.n === 0 && !a4m.z07 && a4p === 10, { a4m, a4p });
  await shot(page, 'devregion2-08-map-alias.png', true);
  await ui(page, `at('poxiao'); G.toMap()`);
  await page.evaluate(() => window.SHL_WMAP.setView({ cx: 124, cy: 131, z: 32 }, 0)); await page.waitForTimeout(150);
  await ev(page, `G.selectDest('ZZ-07'); K.emit();`); // DEV-ART2-a：別名改從門路頁、資訊卡（selectDest）走
  const a4d = await ev(page, `return { dest: S.dest, bld: S.destBld };`);
  await ev(page, `S.silver = 50; G.travel(); if (S.scene !== 'town') { S.event = null; S.combat = null; S.loc = 'zhenxi'; S.scene = 'map'; S.destBld = 'zx_forge'; G.enterHere(); } return true;`);
  const a4e = await ev(page, `return { loc: S.loc, tab: S.townTab, ward: G.place().ward };`);
  check('[驗收 4] selectDest(ZZ-07 洪爐會總坊)：前往鎮西城，直接打開總坊，畫面在南城', a4d.dest === 'zhenxi' && a4d.bld === 'zx_forge' && a4e.loc === 'zhenxi' && a4e.tab === 'zx_forge' && a4e.ward === 'nancheng', { a4d, a4e });
  await shot(page, 'devregion2-06b-forge-from-alias.png');
  await ui(page, `G.setTab(null); G.toMap()`);
  await page.evaluate(() => window.SHL_WMAP.setView({ cx: 135, cy: 133, z: 8 }, 0)); await page.waitForTimeout(250);
  const a4r = await page.evaluate(() => Array.from(document.querySelectorAll('.wmap polyline')).map((p) => p.getAttribute('points').split(' ').length).filter((n) => n > 4).length);
  check('[驗收 4] 破曉營到鎮西城的官道畫出來（沿地圖的官道折線）', a4r > 0, a4r);
  await shot(page, 'devregion2-09-map-region2.png', true);
  await page.click('[data-testid=btn-continent]'); await page.waitForTimeout(300);
  const chips = await page.evaluate(() => Array.from(document.querySelectorAll('.cchip')).map((e) => e.textContent));
  check('[驗收 4] 西山名牌顯示新狀態字（灰窯原、鎮西可去）', chips.some((t) => /西山灰窯原、鎮西可去/.test(t)), chips);
  await shot(page, 'devregion2-10-continent.png', true);

  // ================= 新系統的最小接法 =================
  const ax = await ev(page, `const N = window.SHL_NPC; return { favor: !!D.FAVOR.PLACES.zhenxi && !!D.FAVOR.PLACES.zz16, cap: D.NPC.CAP.zhenxi, towns: D.NPC.TOWNS.join(), seats: Object.keys(D.SEATS).filter((s) => /^seat_zx/.test(s)).length, held: Object.keys(D.SEATS).filter((s) => /^seat_zx/.test(s)).every((s) => S.world.np.seats[s] && S.world.np.seats[s].p), pop: N && N._t ? N._t.popCount('zhenxi') : null,
    forge: window.SHL_ROUTE.entryName ? window.SHL_ROUTE.entryName('zx_forge') : null, mil: D.ROUTES.warlord.entries.includes('zx_fu'), xh: D.ROUTES.xuanhu.entries.includes('zx_apoth') };`);
  check('[接法] 地方好感：鎮西城、瘴口村各算一個地方；NPC：鎮西城人口上限 400、10 個職位都有人；白虎軍入口在將軍府、懸壺社入口在總社', ax.favor && ax.cap === 400 && /other,zhenxi$/.test(ax.towns) && ax.seats === 10 && ax.held && ax.mil && ax.xh, ax);
  await page.close();

  // ================= 驗收 11：開新大區的成本（只加一筆 D.REGIONS） =================
  const fake = await browser.newPage({ viewport: { width: 1280, height: 720 } }); watch(fake);
  const src = fs.readFileSync(path.join(ROOT, 'js/region_zz.js'), 'utf8');
  const FAKE = `\n;window.SHL_DATA.addRegion('kl', { name: '崑崙丘', mtn: '西山', chip: '崑崙', open: true, blocks: { 'Z2-B1': 'kb' }, towns: [], dyn: false,
    nodes: { kl_test: { node: { name: '測試野地', g: '測', ic: 'n_forest', kind: 'wild', pt: 'KL-04', x: 93, y: 90 }, wild: { risk: '中', wood: '中', look: 'herb', points: [['herb', 'herb_zx', 2]] } } },
    edges: [{ a: 'zhenxi', b: 'kl_test', h: 4 }] });\n`;
  await fake.route('**/js/region_zz.js', (r) => r.fulfill({ status: 200, contentType: 'text/javascript', body: src + FAKE }));
  await fake.goto(URL); await fake.waitForSelector('[data-testid=town]');
  const a11 = await ev(fake, `G._debug.calmWx(true); G._debug.forceWeather('clear'); S.silver = 100; const r = go('zhenxi', 'kl_test'); const n0 = G.nodeState('kl_test').pts.s1; G.gather('herb', 's1');
    return { h: r.p.hours, loc: S.loc, scene: S.scene, n0, n1: G.nodeState('kl_test').pts.s1, herb: S.pack.filter((x) => x && x.k === 'herb_zx').reduce((a, x) => a + x.n, 0) > 0, scene2: window.SHL_SCENES.has('site_kl_test'), open: window.SHL_WORLD.isOpen(93, 90) };`);
  check('[驗收 11] 只加一筆假大區（一個野外主節點）：前往得了（4 小時）、能採集、有場景、地圖不壓暗', a11.h === 4 && a11.loc === 'kl_test' && a11.scene === 'wild' && a11.n0 >= 2 && a11.n1 === a11.n0 - 1 && a11.herb && a11.scene2 && a11.open, a11);
  await fake.close();

  check('console 0 error', errs.length === 0, errs.slice(0, 5));
  await browser.close(); srv.close();
  const ok = results.filter((r) => r.ok).length;
  console.log('\n結果：' + ok + '/' + results.length + ' PASS');
  process.exit(ok === results.length ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(2); });
