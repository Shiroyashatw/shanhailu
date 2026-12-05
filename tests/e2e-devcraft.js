/* 《山海錄》DEV-CRAFT 生活系統引擎＋煉藥 — 驗收（Node + Playwright，headless Chromium）
 * 用法：node tests/e2e-devcraft.js [--shots]
 *   --shots  另存 1280×720 實機截圖至 docs/evidence/shots-devcraft-1129/（可用環境變數 SHOTS_DIR 覆寫）
 * 依據：docs/specs/SPEC-CRAFT.md v0.1（第 2–9 節；第 10 節待定題一律取 ★）。
 * 合成的擲骰（稀有度、變異、詞綴、煉壞、炸爐）用 _debug.craftForce 固定；天候用 _debug.forceWeather。
 */
'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const ROOT = path.resolve(__dirname, '..');
const SHOTS = process.env.SHOTS_DIR ? path.resolve(ROOT, process.env.SHOTS_DIR) : path.join(ROOT, 'docs/evidence/shots-devcraft-1129');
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
  console.log((ok ? 'PASS' : 'FAIL') + '  ' + name + (detail !== undefined && detail !== '' ? '  — ' + (typeof detail === 'string' ? detail : JSON.stringify(detail)).slice(0, 600) : ''));
}

// 版面稽核：浮層（藥爐、記事）開著時，稽核浮層裡的字；被浮層蓋住的底下的字不算
async function audit(page, label) {
  const r = await page.evaluate(() => {
    const out = { scrollW: document.documentElement.scrollWidth, scrollH: document.documentElement.scrollHeight, cols: {}, overlaps: [], escapes: [], clipped: [], btnOver: [] };
    ['col-left', 'col-center', 'col-right'].forEach((id) => { const r = document.getElementById(id).getBoundingClientRect(); out.cols[id] = { x: r.left, w: r.width }; });
    const ov = document.querySelector('.overlay'), ovR = ov ? ov.getBoundingClientRect() : null;
    const inside = (r, R) => r.left >= R.left - 0.5 && r.right <= R.right + 0.5 && r.top >= R.top - 0.5 && r.bottom <= R.bottom + 0.5;
    const hits = (r, R) => R && r.left < R.right && r.right > R.left && r.top < R.bottom && r.bottom > R.top;
    const texts = [];
    const walker = document.createTreeWalker(document.getElementById('app'), NodeFilter.SHOW_TEXT);
    let n;
    while ((n = walker.nextNode())) {
      if (!n.nodeValue.trim()) continue;
      const el = n.parentElement; const cs = getComputedStyle(el);
      if (cs.visibility === 'hidden' || cs.display === 'none' || el.closest('[style*="display:none"], [style*="display: none"]') || el.closest('svg') || el.closest('#tip, #shoptip')) continue;
      const rg = document.createRange(); rg.selectNodeContents(n);
      const rects = Array.from(rg.getClientRects()).filter((x) => x.width > 0.5 && x.height > 0.5);
      const inOv = !!(ov && el.closest('.overlay'));
      // 捲動容器（記事、日誌）裡捲出可視範圍的字不算
      const sc = el.closest('.jbody, .olog'); const scR = sc ? sc.getBoundingClientRect() : null;
      const box = inOv ? ovR : (el.closest('.col') || document.body).getBoundingClientRect();
      rects.forEach((x) => {
        if (scR && !inside(x, scR)) return;
        if (!inside(x, box)) out.escapes.push({ text: n.nodeValue.trim().slice(0, 20), r: [x.left, x.top, x.right, x.bottom].map(Math.round) });
        if (inOv || !hits(x, ovR)) texts.push({ el, text: n.nodeValue.trim().slice(0, 16), r: x });
      });
      if ((inOv || !ov) && (el.scrollWidth > el.clientWidth + 1 || el.scrollHeight > el.clientHeight + 2) && cs.overflow === 'hidden' && el.clientWidth > 0 && !el.classList.contains('logbox')) out.clipped.push({ text: el.textContent.trim().slice(0, 24), sw: el.scrollWidth, cw: el.clientWidth });
    }
    for (let i = 0; i < texts.length; i++) for (let j = i + 1; j < texts.length; j++) {
      const a = texts[i], b = texts[j]; if (a.el === b.el) continue;
      const w = Math.min(a.r.right, b.r.right) - Math.max(a.r.left, b.r.left), h = Math.min(a.r.bottom, b.r.bottom) - Math.max(a.r.top, b.r.top);
      if (w > 2 && h > 2 && w * h > 4) out.overlaps.push([a.text, b.text, Math.round(w), Math.round(h)]);
    }
    document.querySelectorAll('#col-center .frec, #col-center .cchip, #col-center .btn, #col-center .dexm, #col-center .dexr').forEach((b) => { const R = b.getBoundingClientRect(); b.querySelectorAll('b, span, i').forEach((s) => { const q = s.getBoundingClientRect(); if (q.width && getComputedStyle(s).display !== 'none' && (q.right > R.right + 0.5 || q.bottom > R.bottom + 0.5)) out.btnOver.push(s.textContent.slice(0, 12)); }); });
    out.textCount = texts.length;
    return out;
  });
  check('[' + label + '] 1280×720 單屏無全頁捲動', r.scrollW <= 1280 && r.scrollH <= 720, r.scrollW + '×' + r.scrollH);
  check('[' + label + '] 三欄寬 240/796/220', r.cols['col-left'].w === 240 && r.cols['col-center'].w === 796 && r.cols['col-right'].w === 220, r.cols);
  check('[' + label + '] 文字無重疊（' + r.textCount + ' 段）', r.overlaps.length === 0, r.overlaps.slice(0, 5));
  check('[' + label + '] 文字無溢出欄外／浮層外', r.escapes.length === 0, r.escapes.slice(0, 5));
  check('[' + label + '] 文字無被容器裁切', r.clipped.length === 0, r.clipped.slice(0, 5));
  check('[' + label + '] 按鈕、圖譜卡、藥典列裡的字沒有超出框', r.btnOver.length === 0, r.btnOver.slice(0, 5));
}
async function shot(page, name) {
  await page.waitForTimeout(150);
  await audit(page, name);
  if (!WANT_SHOTS) return;
  fs.mkdirSync(SHOTS, { recursive: true });
  await page.screenshot({ path: path.join(SHOTS, name), clip: { x: 0, y: 0, width: 1280, height: 720 } });
  console.log('SHOT  ' + path.relative(ROOT, path.join(SHOTS, name)));
}
// 每段從乾淨狀態開始：關獸潮、關雜訊、天候固定晴、夏季第 40 日 12:00；大背包；合成擲骰固定成「凡品、不變異、不煉壞、不炸爐」
const RESET = `(() => { const G = window.SHL; G.restart(${SEED}, 'drifter'); const S = G.state;
  S.world.tide = null; S.world.next = 1e9; G._debug.setNoise(false); G._debug.forceWeather('clear');
  S.t = (40 - 1) * 1440 + 12 * 60; S.hp = G.maxHp(); S.food = 90; S.fat = 10; S.cold = 0; S.silver = 500;
  S.equip.bag = G._debug.newEq('bag_fine').eq; while (S.pack.length < G.bagCap()) S.pack.push(null);
  G._debug.craftForce({ grade: 0, up: 0.99, ruin: 0.99, blast: 0.99, all: 0.5 });
  window.T = {
    CR: G.Craft,
    // 直接用引擎做一份成品放進行囊：mats＝[[k, n, q]]；R＝圖譜 id 或 null
    mk(mats, lead, method, grade, aff, uq, rid) { const inp = mats.map(([k, n, q]) => ({ k, n, q: q || 'white' })); const res = G.Craft.compute('yao', inp, lead, method); const R = rid ? G.Craft.recipe('yao', rid) : null; const P = G.Craft.product('yao', res, R, grade || 'white', aff || [], uq || null); const it = P.plain ? { k: P.k, n: 1 } : { k: P.k, n: 1, m: P.m }; const F = G.Craft.K('yao').forms[res.form]; if (F.expire && !(R && R.keep)) it.x = G.dayOf(G.state.t) + F.expire; G._debug.addItem(it); return it; },
    idx(pred) { return G.state.pack.findIndex((x) => x && pred(x)); },
    brew(mats, lead, method) { const S = G.state; S.t = (40 - 1) * 1440 + 12 * 60; mats.forEach(([k, n, q]) => G._debug.addItem(q ? { k, n, q } : { k, n })); const L = G.Craft.K('yao').leads[lead]; if (L && L.item) G._debug.addItem({ k: L.item, n: 1 }); G.furnaceClear(); mats.forEach(([k, n, q]) => G.furnaceAdd(k, n, undefined, q || 'white')); G.furnaceLead(lead); if (method) G.furnaceMethod(method);
      const before = S.pack.map((x) => x && JSON.stringify(x)); const t0 = S.t; const r = G.furnaceBrew(); const made = S.pack.filter((x) => x && !before.includes(JSON.stringify(x))); return { it: r || null, made, dt: S.t - t0, log: S.log.slice(-4).map((l) => l.text).join('｜') }; },
  };
  return true; })()`;

(async () => {
  const srv = await serve();
  const base = 'http://127.0.0.1:' + srv.address().port + '/';
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 2 }); require('./lib-bp').patch(page); // DEV-UI2-f：沒有 bp=flat 了，點建築裡的鈕之前先走到它所在的子頁
  const consoleErrors = [];
  page.on('console', (m) => { if (m.type() === 'error') consoleErrors.push(m.text()); });
  page.on('pageerror', (e) => consoleErrors.push(String(e)));
  await page.goto(base + 'index.html?seed=' + SEED + '&fresh=1&origin=drifter&fx=0');
  await page.waitForSelector('[data-testid=town]');
  const run = async (fn, arg) => { await page.evaluate(RESET); return page.evaluate(fn, arg); };
  const ui = async (fn, arg) => { await page.evaluate(RESET); await page.evaluate(fn, arg); await page.waitForTimeout(80); };
  const apoth = `const G = window.SHL, S = G.state; S.loc = 'huiyao'; G.enterHere(); G.setTab('hy_apoth');`;

  // ===== 資料與圖示 =====
  const data = await page.evaluate(() => {
    const D = window.SHL_DATA, C = window.SHL_CRAFT_DATA, T = C.SKILLS.yao, IC = window.SHL_ICONS;
    const newMats = ['mush_stone', 'ginger', 'mint', 'ye_vine', 'ghost_mush', 'mafei', 'snake_skin', 'beast_gall', 'snow_herb', 'red_zhi', 'mist_orchid', 'bone_dust'];
    const forms = Object.keys(T.forms), props = T.order.concat(['za']);
    return {
      props: T.order.length, oppose: T.oppose.length, mats: Object.keys(T.mats).filter((k) => !(D.ITEMS[k] || {}).reg).length, /* DEV-REGION2：其他大區的材料（瘴艾、蟾酥）另在 e2e-devregion2 驗 */ newMats: newMats.filter((k) => D.ITEMS[k] && T.mats[k]).length,
      grades: newMats.map((k) => D.ITEMS[k].grade || 'white').join(),
      leads: T.leadOrder.join(), methods: T.methodOrder.join(),
      noIcon: newMats.concat(['wine', 'honey', 'veg_oil', 'waterskin', 'gu_page', 'yao_tang', 'yao_wan', 'yao_san', 'yao_you', 'yao_jiu']).filter((k) => !IC.has(k)),
      noFormIcon: forms.flatMap((f) => props.map((p) => 'cf_' + f + '_' + p)).filter((k) => !IC.has(k)),
      stations: T.stations.map((s) => s.id + ':' + s.grade + ':' + s.slots + ':' + s.cap).join(),
      recGrades: T.recipes.map((r) => r.id + ':' + r.grade).join(), affixes: Object.keys(T.affixes).length,
      water: Object.keys(D.WILDS).filter((k) => D.WILDS[k].water && !D.WILDS[k].site).join(), // DEV-NODE：新地點（河橋、淺灘、水寨）另在 e2e-devnode 驗
    };
  });
  check('2.1：13 種藥性、5 組相剋；材料 21 種（現有 9＋新 12）＋DEV-WILD-a 的車前草、霜苓、骨茸、霧隱草 4 種、DEV-WILD-b 的霧心芝 1 種', data.props === 13 && data.oppose === 5 && data.mats === 26 && data.newMats === 12, data);
  check('2.3：新材料的基本品級（鬼面蕈、麻沸花、蛇蛻、獸膽良品；雪見草、赤芝、霧蘭、骨粉稀有）', data.grades === 'white,white,white,white,blue,blue,blue,blue,rare,rare,rare,rare', data.grades);
  check('3.1／3.3：五種藥引（水、酒、油、蜜、鹽）、兩種火候', data.leads === 'water,wine,veg_oil,honey,salt' && data.methods === 'wen,wu', data);
  check('6.1：器具品級（行腳凡品 3 格、藥鋪良品 4 格、青銅良品 4 格、古丹爐稀有 5 格）', data.stations === 'stove_ancient:rare:5:10,stove_bronze:blue:4:8,stove:white:3:6,apoth:blue:4:8,medic:white:3:6', data.stations);
  check('4.3：圖譜四級（凡方 4、良方、秘方、古方）；詞綴 8 條', /r_hp:fan,r_ft:fan,r_oil:fan,r_anti:fan/.test(data.recGrades) && /r_hc:mi/.test(data.recGrades) && /gu/.test(data.recGrades) && data.affixes === 8, data.recGrades);
  check('圖示：12 種新材料、3 種藥引、水囊、殘頁、5 種形態底物品都有像素圖示', data.noIcon.length === 0, data.noIcon);
  check('圖示：成品「形態 × 主性」換色 5 × 14 張齊全', data.noFormIcon.length === 0, data.noFormIcon.slice(0, 5));
  check('水：野外有水的地點標在 WILDS.water（青霧藥林、野徑岔口）', data.water === 'qingwu,chakou', data.water);

  // ===== K-2：既有四藥與四新藥照圖譜、用凡品材料做，效果與改動前相同 =====
  const k2 = await run(new Function(`${apoth}
    S.recipes.push('r_zx', 'r_zhang', 'r_hc', 'r_qh');
    const out = {};
    const one = (rid, mats, lead, method) => { const b = T.brew(mats, lead, method); const it = b.made[0] || {}; return { k: it.k, plain: !it.m, use: it.m ? it.m.use : window.SHL_DATA.ITEMS[it.k] && window.SHL_DATA.ITEMS[it.k].use, grade: G.gradeOf(it), x: it.x || 0, dt: b.dt }; };
    out.hp = one('r_hp', [['herb_zx', 2]], 'water');
    out.ft = one('r_ft', [['leaf_qx', 2]], 'water');
    out.oil = one('r_oil', [['vine_du', 2]], 'veg_oil');
    out.anti = one('r_anti', [['leech_gland', 1]], 'honey');
    out.zx = one('r_zx', [['herb_zx', 2], ['leech_gland', 1]], 'salt');
    out.zhang = one('r_zhang', [['vine_du', 1], ['leaf_qx', 2]], 'honey', 'wu');
    out.hc = one('r_hc', [['blood_moss', 2], ['herb_zx', 3]], 'water', 'wen');
    out.qh = one('r_qh', [['ginger', 2], ['meat', 1]], 'water', 'wen');
    // 實際使用的數值（凡品金創藥水：命 +30；煉藥 0）
    const i = T.idx((x) => x.k === 'pot_hp'); S.prof.yao.lv = 0; S.hp = 10; G.useItem(i, false); out.heal = S.hp - 10;
    return out;`));
  const plainOk = (x, k, use) => x.k === k && x.plain && JSON.stringify(x.use) === JSON.stringify(use) && x.grade === 'white';
  check('K-2：金創藥水（止血草 ×2＋水）＝舊物品 pot_hp、命 +30，不會壞；喝下實回 30', plainOk(k2.hp, 'pot_hp', { hp: 30 }) && k2.hp.x === 0 && k2.heal === 30, k2.hp);
  check('K-2：提神湯藥（清心葉 ×2＋水）＝pot_ft、疲 −25', plainOk(k2.ft, 'pot_ft', { fat: -25 }), k2.ft);
  check('K-2：淬毒油（毒藤 ×2＋油）＝poison_oil（塗刃照舊 50% 中毒）', plainOk(k2.oil, 'poison_oil', { oil: 1 }), k2.oil);
  check('K-2：解毒丸（蛭腺 ×1＋蜜）＝antidote、解毒', plainOk(k2.anti, 'antidote', { cure: 1 }), k2.anti);
  check('K-2（DEV-CAMP 四新藥）：止血散（止血草 2＋蛭腺 1＋鹽）＝pot_zx、命 +10 止血', plainOk(k2.zx, 'pot_zx', { hp: 10, unbleed: 1 }), k2.zx);
  check('K-2：祛瘴丸（毒藤 1＋清心葉 2＋蜜・武火）＝pill_zhang、解毒、4 小時不中沼毒', plainOk(k2.zhang, 'pill_zhang', { cure: 1, ward: 240 }), k2.zhang);
  check('K-2：回春丹（血苔 2＋止血草 3＋水・文火）命 +60（秘方保底良品）', k2.hc.k === 'dan_hc' && k2.hc.use.hp === 60 && k2.hc.grade === 'blue', k2.hc);
  check('K-2：驅寒湯（薑根 2＋生肉 1＋水・文火）＝soup_qh、寒 −25 食 +10；湯劑三日會壞', plainOk(k2.qh, 'soup_qh', { cold: -25, food: 10 }) && k2.qh.x === 40 + 3, k2.qh);

  // ===== 任意投料都有成品：材料 × 藥引 × 火候（單材料 1–3 件、雙材料） =====
  const sweep = await run(() => {
    const CR = window.SHL.Craft, T = CR.K('yao'), mats = Object.keys(T.mats), bad = []; let n = 0;
    const go = (inp) => T.leadOrder.forEach((lead) => T.methodOrder.forEach((m) => {
      try {
        n++; const res = CR.compute('yao', inp, lead, m); const R = CR.matches('yao', res, inp)[0] || null; const P = CR.product('yao', res, R, 'white', [], null);
        const fx = CR.fxLines('yao', P.m);
        if (!P.m.name || !P.k || !(fx.length || res.mixed || Object.keys(P.m.use).length)) bad.push(inp.map((x) => x.k + '×' + x.n).join('+') + '/' + lead + '/' + m + '：' + P.m.name + JSON.stringify(P.m.use));
      } catch (e) { bad.push(inp.map((x) => x.k).join('+') + '/' + lead + '/' + m + '：' + e.message); }
    }));
    mats.forEach((a) => [1, 2, 3].forEach((c) => go([{ k: a, q: 'white', n: c }])));
    for (let i = 0; i < mats.length; i++) for (let j = i + 1; j < mats.length; j++) go([{ k: mats[i], q: 'white', n: 1 }, { k: mats[j], q: 'white', n: 2 }]);
    return { n, bad: bad.slice(0, 8), nb: bad.length };
  });
  check('3.2／0.1：亂放也做得出東西——' + sweep.n + ' 種「材料 × 藥引 × 火候」組合不丟例外，成品都有名字與效果（或是雜湯）', sweep.nb === 0 && sweep.n > 2000, sweep);
  // 實際走藥爐煉一批亂配（含品級、靈、煞、迷），不丟例外、都有成品
  const real = await run(new Function(`${apoth}
    const combos = [[['ghost_mush', 1, 'blue'], ['mint', 2]], [['bone_relic', 1], ['herb_zx', 2]], [['beast_core', 1], ['yam', 2]], [['mist_orchid', 1, 'rare'], ['ye_vine', 2]], [['snow_herb', 1, 'rare']], [['meat', 1]], [['beast_gall', 1, 'blue'], ['leaf_qx', 1]]];
    const L = ['water', 'wine', 'veg_oil', 'honey', 'salt']; const out = [];
    combos.forEach((c, i) => { const b = T.brew(c, L[i % 5], i % 2 ? 'wu' : 'wen'); out.push(b.made.length ? b.made[0].m ? b.made[0].m.name : b.made[0].k : '（沒有）'); });
    return out;`));
  check('實際藥爐：7 種亂配（含良品、稀有、靈、煞）都煉出成品', real.every((x) => x !== '（沒有）'), real);

  // ===== 3.2 相剋、主性副性、強度四檔、雜湯 =====
  const calc = await run(() => {
    const CR = window.SHL.Craft, c = (m, lead, me) => CR.compute('yao', m.map(([k, n, q]) => ({ k, n, q: q || 'white' })), lead || 'water', me || 'wen');
    const moss = c([['blood_moss', 3]]), zx = c([['herb_zx', 2], ['leech_gland', 1]]), mix = c([['herb_zx', 1], ['vine_du', 1]]);
    const t = [c([['herb_zx', 2]]), c([['herb_zx', 3]]), c([['herb_zx', 4]]), c([['herb_zx', 4, 'rare']], 'water', 'wu')].map((r) => r.tier + ':' + r.pts.zhixue);
    const opp = c([['ginger', 2], ['mint', 1]]); const opp2 = c([['leaf_qx', 2], ['ye_vine', 1]]);
    const ling = c([['herb_zx', 2], ['beast_core', 1]], 'water', 'wu');
    return { moss: [moss.raw.shengji, moss.raw.sha, moss.pts.shengji, moss.pts.sha || 0, moss.main], zx: [zx.main, zx.subs.join(), zx.pts.huadu], mix: [mix.main, mix.mixed, CR.nameOf(CR.K('yao'), mix, null)], t, opp: [opp.pts.nuan, opp.pts.liang || 0], opp2: [opp2.pts.tishen, opp2.pts.anshen || 0], ling: ling.pts.zhixue };
  });
  check('3.2 相剋：血苔 ×3（生肌 6、煞 3）→ 生肌 3、煞 0（文火再 ×1.25＝3.75）', calc.moss.join() === '6,3,3.75,0,shengji', calc.moss);
  check('3.2 相剋：暖剋涼（薑根 2＋薄荷 1：暖 4−2＝2，文火 ×1.25＝2.5；涼 0）、提神剋安神（清心葉 2＋夜交藤 1：提神 4−2＝2）', calc.opp.join() === '2.5,0' && calc.opp2.join() === '2,0', { opp: calc.opp, opp2: calc.opp2 });
  check('3.2 主性副性：止血草 2＋蛭腺 1 → 主性止血、副性 化毒 3（蛭腺 化毒 4 − 毒 1）與生肌', calc.zx[0] === 'zhixue' && calc.zx[1] === 'huadu,shengji' && calc.zx[2] === 3, calc.zx);
  check('3.2 強度四檔：止血 4 弱、6 中、8 強、稀有 ×2 → 16 極', calc.t.join() === '弱:4,中:6,強:8,極:16', calc.t);
  check('3.2 靈：異獸內丹的靈 3 讓其他性各 +30%（止血 4 → 5.2）', calc.ling === 5.2, calc.ling);
  check('3.2 雜湯：沒有任何性達到 3 → 雜湯', calc.mix[0] === null && calc.mix[1] && calc.mix[2] === '雜湯', calc.mix);

  // ===== 4 圖譜：替代材料、加成與保底、悟出、方向提示 =====
  const rec = await run(new Function(`${apoth}
    const CR = G.Craft, T2 = CR.K('yao'), out = {};
    S.recipes.push('r_hc');
    // 4.1 用赤芝（稀有）代替血苔做回春丹：條件照樣滿足，成品更強
    const b = T.brew([['red_zhi', 1, 'rare'], ['herb_zx', 3]], 'water', 'wen'); out.sub = b.made[0] && b.made[0].m ? [b.made[0].m.name, b.made[0].m.use.hp, b.made[0].m.named] : b.log;
    // 4.2 照圖譜 vs 自由配：同一爐（清心葉 2＋水）照圖譜是 −25，自由配是 −16（＝照算 ×0.8；照圖譜＝照算 ×1.25）
    const inp = [{ k: 'leaf_qx', q: 'white', n: 2 }], res = CR.compute('yao', inp, 'water', 'wen');
    out.named = CR.product('yao', res, CR.recipe('yao', 'r_ft'), 'white', [], null).m.use.fat; out.free = CR.product('yao', res, null, 'white', [], null).m.use.fat;
    out.namedSell = G.sellPrice({ k: 'pot_ft', n: 1, m: CR.product('yao', res, CR.recipe('yao', 'r_ft'), 'blue', [], null).m });
    out.freeSell = G.sellPrice({ k: 'yao_tang', n: 1, m: Object.assign({}, CR.product('yao', res, null, 'blue', [], null).m) });
    // 保底：秘方（回春丹）就算擲到凡品也至少良品；良方（止血散）凡品照凡品
    out.floor = CR.rollGrade('yao', CR.compute('yao', [{ k: 'blood_moss', q: 'white', n: 2 }, { k: 'herb_zx', q: 'white', n: 3 }], 'water', 'wen'), CR.recipe('yao', 'r_hc'), { mut: 0 }, () => 0.01);
    // 4.4 悟出：止血草 2＋蛭腺 1＋鹽（沒學過的止血散）→ 當場學會、算照圖譜、日誌、藥典、熟練大加
    const y0 = S.prof.yao.lv * 100 + S.prof.yao.xp; const w = T.brew([['herb_zx', 2], ['leech_gland', 1]], 'salt');
    out.learn = { learned: S.recipes.includes('r_zx'), made: w.made[0] && w.made[0].k, log: w.log, dex: CR.rec('yao').learned.slice(), xp: S.prof.yao.lv * 100 + S.prof.yao.xp - y0 };
    // 古方不能悟出
    const guIn = [{ k: 'red_zhi', q: 'rare', n: 2 }, { k: 'blood_moss', q: 'white', n: 2 }, { k: 'beast_core', q: 'white', n: 1 }];
    out.gu = CR.matches('yao', CR.compute('yao', guIn, 'water', 'wen'), guIn).map((r) => r.id);
    guIn.forEach((x) => G._debug.addItem(x)); G.furnaceClear(); guIn.forEach((x) => G.furnaceAdd(x.k, x.n, undefined, x.q)); G.furnaceLead('water'); G.furnaceMethod('wen'); G.furnaceBrew(); out.guLearned = S.recipes.includes('r_gu_hun');
    // 4.5 方向提示：清心葉 2＋毒藤 1＋蜜＋文火（祛瘴丸差在火候）——熟練 0／20／50 三種說法
    const hint = (lv) => { S.prof.yao.lv = lv; S.recipes = S.recipes.filter((x) => x !== 'r_zhang'); const r = T.brew([['leaf_qx', 2], ['vine_du', 1]], 'honey', 'wen'); return r.log; };
    out.h0 = hint(0); out.h20 = hint(20); out.h50 = hint(50);
    return out;`));
  check('4.1 圖譜比對用替代材料也算：赤芝（稀有）代替血苔照樣是回春丹，而且更強（命 > 60）', Array.isArray(rec.sub) && rec.sub[0] === '回春丹' && rec.sub[1] > 60 && rec.sub[2], rec.sub);
  check('4.2 照圖譜的加成：同一爐照圖譜（提神湯藥）疲 −25，自由配只有 −16（照算 ×0.8）', rec.named === -25 && rec.free === -16, { named: rec.named, free: rec.free });
  check('4.2 賣價：無名藥只值七成（同品級同效果比較：自由配 < 照圖譜）', rec.freeSell < rec.namedSell, { named: rec.namedSell, free: rec.freeSell });
  check('4.2 保底：秘方回春丹擲到凡品也提成良品', rec.floor === 'blue', rec.floor);
  check('4.4 悟出：滿足沒學的圖譜 → 當場學會、成品算照圖譜、日誌「你悟出了一張方子」、藥典記一筆、熟練大加', rec.learn.learned && rec.learn.made === 'pot_zx' && /你悟出了一張方子：「止血散」/.test(rec.learn.log) && rec.learn.dex.includes('r_zx') && rec.learn.xp >= 20, rec.learn);
  check('4.4 古方不能悟出（還魂湯的條件滿足了也不會學到，要殘頁）', rec.gu.includes('r_gu_hun') && !rec.guLearned, rec);
  check('4.5 方向提示（熟練 0）：模糊的一句「這味道像是什麼名藥，只是少了點什麼。」', /這味道像是什麼名藥，只是少了點什麼/.test(rec.h0), rec.h0);
  check('4.5 方向提示（熟練 20）：說得出差在哪一類（火候）', /只差在火候/.test(rec.h20) && !/祛瘴丸/.test(rec.h20), rec.h20);
  check('4.5 方向提示（熟練 50）：直接說名字與差什麼（「祛瘴丸」該用武火）', /祛瘴丸/.test(rec.h50) && /武火/.test(rec.h50), rec.h50);

  // ===== 2.2 材料品級：倍率、分開堆疊、採集 =====
  const grade = await run(new Function(`${apoth}
    const CR = G.Craft, out = {};
    G._debug.addItem({ k: 'herb_zx', n: 2 }); G._debug.addItem({ k: 'herb_zx', n: 2, q: 'blue' }); G._debug.addItem({ k: 'herb_zx', n: 1, q: 'blue' });
    out.stacks = S.pack.filter((x) => x && x.k === 'herb_zx').map((x) => (x.q || 'white') + ':' + x.n).join();
    out.names = S.pack.filter((x) => x && x.k === 'herb_zx').map((x) => G.itemName(x)).join();
    const p = (q) => CR.compute('yao', [{ k: 'herb_zx', q, n: 2 }], 'water', 'wu').raw.zhixue;
    out.mult = [p('white'), p('blue'), p('rare'), p('legend')];
    out.legendLing = CR.compute('yao', [{ k: 'herb_zx', q: 'legend', n: 1 }], 'water', 'wu').raw.ling;
    out.sell = [G.sellPrice({ k: 'herb_zx', n: 1 }), G.sellPrice({ k: 'herb_zx', n: 1, q: 'blue' }), G.sellPrice({ k: 'herb_zx', n: 1, q: 'rare' })];
    // 投料分品級：良品與凡品各占一格
    G.furnaceClear(); G.furnaceAdd('herb_zx', 1, undefined, 'white'); G.furnaceAdd('herb_zx', 1, undefined, 'blue'); out.slots = JSON.stringify(G.furnaceInfo().slots.filter(Boolean));
    // 拖拉合併：不同品級不合併
    const a = S.pack.findIndex((x) => x && x.k === 'herb_zx' && !x.q), b = S.pack.findIndex((x) => x && x.k === 'herb_zx' && x.q === 'blue');
    G.drag('pack:' + b, 'pack:' + a); out.swap = S.pack.filter((x) => x && x.k === 'herb_zx').length;
    // 採集品級（世界擲骰）：採藥 100 時良品常見；基本良品的鬼面蕈至少良品；前一天下雨良品機率加倍
    S.prof.cai.lv = 100; let blue = 0, n = 400; for (let i = 0; i < n; i++) { S.stats.gathers = i; if (G._debug.gatherGrade('herb_zx') !== 'white') blue++; }
    out.blueRate = blue / n; let gm = 0; for (let i = 0; i < 100; i++) { S.stats.gathers = i; if (G._debug.gatherGrade('ghost_mush') === 'white') gm++; } out.ghostWhite = gm;
    S.prof.cai.lv = 0; let dry = 0, wet = 0; for (let i = 0; i < 2000; i++) { S.stats.gathers = i; if (G._debug.gatherGrade('herb_zx') !== 'white') dry++; } G._debug.forceWeather('rain'); for (let i = 0; i < 2000; i++) { S.stats.gathers = i; if (G._debug.gatherGrade('herb_zx') !== 'white') wet++; } G._debug.forceWeather('clear');
    out.rain = [dry, wet];
    return out;`));
  check('2.2：品級不同的同種材料分開堆疊（凡品 2、良品 3 各一疊），名字標品級', grade.stacks === 'white:2,blue:3' && /止血草（良品）/.test(grade.names), grade);
  check('2.2：點數倍率 凡 ×1、良 ×1.5、稀 ×2、傳奇 ×3（止血草 ×2：4／6／8／12），傳奇多一種性（靈 2）', grade.mult.join() === '4,6,8,12' && grade.legendLing === 2, grade.mult);
  check('第 9 節物價：材料賣價乘品級倍率（1、1.6、2.6）', grade.sell[1] > grade.sell[0] && grade.sell[2] > grade.sell[1], grade.sell);
  // DEV-BAL1（數值抽查 1129 問題 8）：止血散行情 灰窯 5 → 12、渡陰 6 → 14；回春藥鋪收藥 ×1.15
  const zxPrice = await run(new Function(`${apoth}
    const D = window.SHL_DATA, k0 = S.attr.kou, y0 = S.prof.yi.lv; S.attr.kou = 10; S.prof.yi.lv = 0; // 口才 10、議價 0：priceBonus 1
    const r = { tbl: [D.PRICES.huiyao.pot_zx, D.PRICES.duyin.pot_zx], sell: G.sellPrice({ k: 'pot_zx', n: 1 }) }; S.attr.kou = k0; S.prof.yi.lv = y0; return r;`));
  check('第 9 節物價（DEV-BAL1）：止血散行情 灰窯 12、渡陰 14；灰窯藥鋪（口才 10、議價 0）收凡品止血散 floor(12 × 1.15)＝13 兩', JSON.stringify(zxPrice.tbl) === '[12,14]' && zxPrice.sell === 13, zxPrice);
  check('2.2：投料分品級各占一格；拖拉時不同品級不合併', grade.slots === '[{"k":"herb_zx","n":1},{"k":"herb_zx","q":"blue","n":1}]' && grade.swap === 2, grade);
  check('2.2：採集品級——採藥 100 時良品常見（' + (grade.blueRate * 100).toFixed(0) + '%）、基本良品的鬼面蕈不會是凡品、前一天下雨良品機率約加倍', grade.blueRate > 0.2 && grade.ghostWhite === 0 && grade.rain[1] > grade.rain[0] * 1.5, grade);

  // ===== 2.3 材料的出現條件 =====
  const spawn = await run(() => {
    const G = window.SHL, S = G.state, out = {}, at = (day, h) => { S.t = (day - 1) * 1440 + h * 60; S.nodes = {}; };
    const ids = (loc) => G.spawnPoints(loc).map((p) => p.item);
    at(10, 12); out.spring = ids('qingwu'); at(10, 22); out.night = ids('qingwu');
    at(70, 12); out.autumn = ids('chakou'); at(40, 12); out.summerKugu = ids('kugu');
    G._debug.forceWeather('fog'); at(40, 7); out.fog = G.spawnPoints('fuzhao').map((p) => p.item + ':' + p.max); G._debug.forceWeather('clear'); out.clear = G.spawnPoints('fuzhao').map((p) => p.item + ':' + p.max);
    G._debug.forceWeather('snow'); out.snow = ids('chishi'); G._debug.forceWeather('rain'); at(40, 12); out.rainNext = ids('qingwu'); G._debug.forceWeather('clear');
    // 颱風、紅霧潮：有 SHL_TIME.wxSince 就用（這裡臨時裝一個假的），沒有就只剩每日 3% 的次要來源
    let zhi = 0; for (let d = 1; d <= 400; d++) { at(d, 12); if (ids('qingwu').includes('red_zhi')) zhi++; } out.zhiNo = zhi;
    window.SHL_TIME.wxSince = (k) => (k === 'typhoon' ? 1 : Infinity); at(5, 12); out.zhiYes = ids('qingwu').includes('red_zhi'); out.orchidNo = ids('kugu').includes('mist_orchid') ? 'maybe' : 'no'; delete window.SHL_TIME.wxSince;
    // 採下去：條件採集點一次 1 份、帶基本品級
    at(40, 12); S.loc = 'fuzhao'; G.enterHere(); G._debug.forceWeather('fog'); S.t = 39 * 1440 + 7 * 60; G.enterHere(); const n0 = G.countItem('ghost_mush'); G.gather('herb', 'cs_ghost'); out.got = [G.countItem('ghost_mush') - n0, (S.pack.find((x) => x && x.k === 'ghost_mush') || {}).q]; G._debug.forceWeather('clear');
    return out;
  });
  check('2.3：薄荷春夏在藥林；夜交藤只有黑夜；薑根秋冬在野徑；麻沸花夏在獸徑', spawn.spring.includes('mint') && !spawn.spring.includes('ye_vine') && spawn.night.includes('ye_vine') && spawn.autumn.includes('ginger') && spawn.summerKugu.includes('mafei'), spawn);
  check('2.3：鬼面蕈霧天較多（霧 3、晴 1）；雪見草只有下雪天；石菇雨後隔日', spawn.fog.includes('ghost_mush:3') && spawn.clear.includes('ghost_mush:1') && spawn.snow.includes('snow_herb') && spawn.rainNext.includes('mush_stone'), spawn);
  check('2.3：赤芝——颱風過後（SHL_TIME.wxSince 存在時）出現；沒有這個接口時只靠每日約 3% 的次要來源（400 日出現 ' + spawn.zhiNo + ' 次）', spawn.zhiYes && spawn.zhiNo > 2 && spawn.zhiNo < 30, spawn);
  check('2.3：採條件採集點一次 1 份、帶基本品級（鬼面蕈良品）', spawn.got[0] === 1 && spawn.got[1] === 'blue', spawn.got);
  const gall = await run(() => { const G = window.SHL, S = G.state; let n = 0; for (let i = 0; i < 300; i++) { S.stats.kills = i; if (G._debug.skinDrops().length) n++; } return n; });
  check('2.3：獸膽——剝皮時低機率（300 次約 8%：' + gall + '）', gall > 10 && gall < 45, gall);
  const bone = await run(() => { const S = window.SHL.state; return (S.shops.sg_tent || []).some((r) => r.it.k === 'bone_dust'); });
  check('2.3：骨粉——撿骨師常備', bone);

  // ===== 5 成品稀有度與詞綴（每條詞綴都有實際效果） =====
  const rar = await run(new Function(`${apoth}
    const CR = G.Craft, out = {}; G._debug.craftForce({ grade: 0, up: 0.99, ruin: 0.99, blast: 0.99, all: 0.5 });
    const g = (mats, lead, me, roll) => CR.rollGrade('yao', CR.compute('yao', mats.map(([k, n, q]) => ({ k, n, q: q || 'white' })), lead, me), null, { mut: 0.1 }, roll || (() => 0.5));
    out.weak = g([['herb_zx', 2]], 'water', 'wen'); out.strong = g([['herb_zx', 4]], 'water', 'wen'); out.ext = g([['herb_zx', 4, 'rare']], 'water', 'wu');
    out.mut = g([['herb_zx', 2]], 'water', 'wen', (t) => (t === 'up' ? 0.05 : 0.5));
    out.noLegend = g([['herb_zx', 4, 'rare']], 'water', 'wu', () => 0.0);
    out.legendMat = g([['herb_zx', 2, 'legend']], 'water', 'wu', (t) => (t === 'up' ? 0 : 0.99));
    const res = CR.compute('yao', [{ k: 'herb_zx', q: 'white', n: 2 }], 'water', 'wen');
    out.fx = ['white', 'blue', 'rare', 'legend'].map((q) => CR.product('yao', res, CR.recipe('yao', 'r_hp'), q, [], null).m.use.hp);
    out.nAff = ['white', 'blue', 'rare'].map((q) => CR.affixesFor('yao', res, 'drink', q, () => 0.5, CR.recipe('yao', 'r_hp')).length);
    return out;`));
  check('5.1 稀有度：弱＝凡品、強＝良品、極＝稀有；器具變異能升一級；傳奇不靠機率（只有傳奇材料或古方）', rar.weak === 'white' && rar.strong === 'blue' && rar.ext === 'rare' && rar.mut === 'blue' && rar.noLegend === 'rare' && rar.legendMat === 'legend', rar);
  check('5.2：效果數值 凡 ×1、良 ×1.25、稀 ×1.5、傳奇 ×2（金創藥水 30／38／45／60）；詞綴 0／1／2 條', rar.fx.join() === '30,38,45,60' && rar.nAff.join() === '0,1,2', rar);
  const aff = await run(new Function(`${apoth}
    const out = {}, use = (pred) => G.useItem(T.idx(pred), !!S.combat);
    // 綿長：總量多三成、先發四成，其餘三小時內發完
    T.mk([['blood_moss', 3]], 'water', 'wen', 'blue', ['mianchang']); S.hp = 20; use((x) => x.m && x.m.aff.includes('mianchang')); const now = S.hp - 20; G._debug.passTime(3, { food: 0, fat: 0 }); out.mian = [now, S.hp - 20];
    out.mianBase = window.SHL.Craft.product('yao', window.SHL.Craft.compute('yao', [{ k: 'blood_moss', q: 'white', n: 3 }], 'water', 'wen'), null, 'blue', [], null).m.use.hp;
    // 回甘：另外疲累 −5
    T.mk([['leaf_qx', 2]], 'water', 'wen', 'blue', ['huigan']); S.fat = 50; use((x) => x.m && x.m.aff.includes('huigan')); out.huigan = S.fat;
    // 定心：之後紅霧侵蝕減半；不會被迷倒
    T.mk([['ye_vine', 2]], 'water', 'wen', 'blue', ['dingxin']); S.corrupt = 0; use((x) => x.m && x.m.aff.includes('dingxin')); G._debug.addCorrupt(4); out.ding = S.corrupt;
    T.mk([['ghost_mush', 2, 'blue']], 'wine', 'wu', 'white', []); const t0 = S.t; use((x) => x.m && x.m.main === 'mi'); out.dingSleep = S.t - t0;
    // 煞氣：效果 ×1.5、用一次侵蝕 +2
    S.corrupt = 0; S.medfx = []; T.mk([['blood_moss', 3]], 'water', 'wen', 'white', ['shaqi']); const sha = S.pack[T.idx((x) => x.m && x.m.aff.includes('shaqi'))].m.use.hp; S.hp = 10; use((x) => x.m && x.m.aff.includes('shaqi')); out.sha = [sha, S.corrupt];
    // 靈潤：一份用兩次
    T.mk([['leaf_qx', 2]], 'water', 'wen', 'blue', ['lingrun']); const i = T.idx((x) => x.m && x.m.aff.includes('lingrun')); G.useItem(i, false); const mid = S.pack[i] && S.pack[i].n; G.useItem(i, false); out.ling = [mid, S.pack[i]];
    // 通靈（傳奇）：侵蝕全清
    S.corrupt = 6; T.mk([['blood_moss', 3]], 'water', 'wen', 'legend', [], 'tongling'); use((x) => x.m && x.m.uq === 'tongling'); out.tong = S.corrupt;
    // 戰鬥：速效（不耗這一手）、透骨（無視一半護甲）、無味（塗刃第一下必發作、撒出必中）
    S.hp = G.maxHp(); G._debug.startCombat(['golem'], { type: 'wild', node: 'qingwu' }); const c = S.combat;
    T.mk([['herb_zx', 2]], 'water', 'wen', 'blue', ['suxiao']); const r0 = c.round, e0 = S.hp; const sx = window.SHL.combatActions().find((a) => a.kind === 'item' && /速效|血/.test(a.desc + a.name) && a.key.includes('m'));
    G.combatAction('do', sx.id); out.suxiao = [c.round === r0, S.log.some((l) => /速效：不耗這一手/.test(l.text))];
    // 透骨：同一個亂數狀態，塗了透骨油的普攻傷害比較高（守墓俑護甲 9）
    const e = c.enemies[0]; const hitOnce = (oil) => { c.oil = oil; e.hp = 999; e.guard = 0; e.brk = 0; S.rng = 12345; S.attr.shen = 30; return 999 - (G._debug.strike(e, { mult: 1, label: '試', sure: true }), e.hp); };
    out.tougu = [hitOnce(false), hitOnce({ pierce: true })];
    // 無味：命中率只有 5% 的毒油，第一下必定中毒
    c.oil = false; T.mk([['vine_du', 1], ['herb_zx', 1]], 'veg_oil', 'wu', 'blue', ['wuwei']); const oi = T.idx((x) => x.m && x.m.aff.includes('wuwei'));
    S.pack[oi].m.hit = { poison: 0.05, poisonTurns: 3 }; S.pack[oi].m.mode = 'coat';
    G.useItem(oi, true); e.poison = 0; e.hp = 999; G._debug.strike(e, { mult: 1, label: '試', sure: true }); out.wuwei = [c.oil.first, e.poison];
    // 撒：迷散撒出（無味必中）→ 敵人昏睡（失衡兩回合）
    e.stag = 0; T.mk([['ghost_mush', 2, 'blue']], 'salt', 'wu', 'blue', ['wuwei']); const si = T.idx((x) => x.m && x.m.mode === 'throw'); const sm = S.pack[si].m; sm.hit = { sleep: 0.05, sleepTurns: 2 }; G.useItem(si, true); out.throw = [sm.mode, e.stag];
    return out;`));
  check('5.3 綿長：先發四成，其餘三小時內發完，總量多三成', aff.mian[0] === Math.round(Math.round(aff.mianBase * 1.3) * 0.4) && aff.mian[1] >= Math.round(aff.mianBase * 1.3) - 1, aff);
  check('5.3 回甘：用完另外疲累 −5', aff.huigan === 50 - 0 + window_huigan(aff), aff.huigan);
  check('5.3 定心：紅霧侵蝕減半（+4 → +2）、喝了迷藥也不會昏睡', aff.ding === 2 && aff.dingSleep === 0, aff);
  check('5.3 煞氣：效果 ×1.5、用一次侵蝕 +2', aff.sha[1] === 2 && aff.sha[0] > aff.mianBase * 0.8, aff.sha);
  check('5.3 靈潤：一份可以用兩次', aff.ling[0] === 1 && aff.ling[1] === null, aff.ling);
  check('5.2 傳奇的獨有效果（通靈）：侵蝕全清', aff.tong === 0, aff.tong);
  check('5.3 速效：戰鬥中使用不耗這一手（回合數不變）', aff.suxiao[0] && aff.suxiao[1], aff.suxiao);
  check('5.3 透骨：塗刃時無視一半護甲（同一擲骰，傷害較高）', aff.tougu[1] > aff.tougu[0], aff.tougu);
  check('5.3 無味：塗刃第一下必定發作（5% 的毒也中）', aff.wuwei[0] === true && aff.wuwei[1] >= 3, aff.wuwei);
  check('3.3 散撒向敵人：迷散撒出 → 敵人昏睡兩回合（無味必中）', aff.throw[0] === 'throw' && aff.throw[1] === 2, aff.throw);

  // ===== 2.4 發現藥性：煉過、嚐一口、請教（直接告訴你）、鑑物看得出幾種；藥典；預覽不洩漏 =====
  const disc = await run(new Function(`${apoth}
    const CR = G.Craft, out = {};
    out.k0 = CR.knownProps('yao', 'herb_zx').join();
    T.brew([['herb_zx', 2]], 'water', 'wen'); out.k1 = CR.knownProps('yao', 'herb_zx').join();
    G._debug.addItem({ k: 'vine_du', n: 1 }); G._debug.addItem({ k: 'ghost_mush', n: 1, q: 'blue' }); G._debug.addItem({ k: 'mafei', n: 1, q: 'blue' }); G._debug.addItem({ k: 'blood_moss', n: 1 });
    const hp0 = S.hp; G.furnaceTaste('vine_du'); out.vine = [CR.knownProps('yao', 'vine_du').join(), G.countItem('vine_du'), S.hp - hp0];
    const hp1 = S.hp; G.furnaceTaste('ghost_mush', 'blue'); out.ghost = [CR.knownProps('yao', 'ghost_mush').join(), S.hp - hp1];
    const t0 = S.t; G.furnaceTaste('mafei', 'blue'); out.mafei = [CR.knownProps('yao', 'mafei').join(), S.t - t0];
    S.corrupt = 0; G.furnaceTaste('blood_moss'); out.moss = [CR.knownProps('yao', 'blood_moss').join(), S.corrupt];
    G._debug.addItem({ k: 'leaf_qx', n: 1 }); const s0 = S.silver; G.furnaceTeach(); out.teach = [CR.knownProps('yao', 'leaf_qx').join(), s0 - S.silver];
    const dx = CR.dex('yao'); out.dex = { found: dx.found, all: dx.all, tastes: dx.tastes, learned: dx.learned, made: dx.made.map((m) => m.name).join() };
    // 預覽：只用已知的性；未知的寫成「？」
    G.furnaceClear(); G._debug.addItem({ k: 'snake_skin', n: 2, q: 'blue' }); G._debug.addItem({ k: 'ye_vine', n: 1 }); G.furnaceAdd('snake_skin', 2, undefined, 'blue'); G.furnaceAdd('ye_vine', 1);
    const P = G.furnaceInfo().preview; out.prev = { pts: Object.keys(P.pts).join(), unknown: P.unknown };
    return out;`));
  check('2.4 煉過記錄：煉過止血草後，「生肌」被記下來', disc.k0 === 'zhixue' && disc.k1 === 'zhixue,shengji', [disc.k0, disc.k1]);
  check('2.4 嚐一口：毒藤嚐出麻（耗 1 件、沒代價）', disc.vine[0] === 'du,ma' && disc.vine[1] === 0 && disc.vine[2] === 0, disc.vine);
  check('2.4 嚐一口的代價：鬼面蕈嚐出毒 → 受傷 5；麻沸花嚐出迷 → 打盹 1 小時；血苔嚐出煞 → 侵蝕 +2', disc.ghost[0] === 'mi,du' && disc.ghost[1] === -5 && disc.mafei[0] === 'ma,mi' && disc.mafei[1] === 60 && disc.moss[0] === 'shengji,sha' && disc.moss[1] === 2, disc);
  check('2.4 請教（行會、說書人那一類「直接告訴你」，先做在藥鋪）：付 3 兩說出一種', /,/.test(disc.teach[0]) && disc.teach[1] === 3, disc.teach);
  check('2.4／7 藥典：發現的藥性、嚐過、悟出、做過的成品都記下來', disc.dex.found >= 25 && disc.dex.tastes === 4 && /金創藥水/.test(disc.dex.made), disc.dex);
  check('預覽不洩漏未知藥性：蛇蛻（靈未知）＋夜交藤 → 預覽只算化毒、安神，標「？」', disc.prev.pts === 'huadu,anshen' && disc.prev.unknown, disc.prev);

  // ===== 3.3 五種形態的用法；湯劑到期 =====
  const forms = await run(new Function(`${apoth}
    const out = {};
    // 湯：平時喝；丸：戰鬥中可吃；散（止血）外敷；油：只能戰鬥中塗刃；酒劑：自己喝有暖、不能在戰鬥中喝
    T.mk([['blood_moss', 3]], 'water', 'wen'); T.mk([['blood_moss', 3]], 'honey', 'wen'); T.mk([['herb_zx', 3]], 'salt', 'wen'); T.mk([['vine_du', 2]], 'veg_oil', 'wu'); T.mk([['ginger', 2]], 'wine', 'wen');
    const f = (form) => T.idx((x) => x.m && x.m.form === form);
    out.modes = ['tang', 'wan', 'san', 'you', 'jiu'].map((x) => S.pack[f(x)].m.mode).join();
    S.hp = 10; G.useItem(f('tang'), false); out.tang = S.hp > 10;
    out.youOut = G.useItem(f('you'), false); out.youLog = S.log.slice(-1)[0].text;
    S.cold = 50; G.useItem(f('jiu'), false); out.jiu = S.cold;
    G._debug.startCombat(['wolf'], { type: 'wild', node: 'qingwu' });
    const acts = window.SHL.combatActions().filter((a) => a.kind === 'item').map((a) => a.name);
    out.inBar = acts.join();
    S.combat.bleed = 3; S.hp = 20; G.useItem(f('san'), true); out.san = [S.combat.bleed, S.hp > 20];
    G.useItem(f('you'), true); out.coat = !!S.combat.oil;
    S.combat = null; S.scene = 'town';
    // 湯劑到期：三日後的換日變藥渣（金創藥水等封存的藥水不會壞）
    T.mk([['blood_moss', 3]], 'water', 'wen'); const x = S.pack[f('tang')].x; G._debug.addItem({ k: 'pot_hp', n: 1 });
    G._debug.passTime(24 * 3 + 11, { food: 0, fat: 0 }); out.before = !!S.pack.find((y) => y && y.m && y.m.form === 'tang');
    G._debug.passTime(24, { food: 0, fat: 0 }); out.after = !!S.pack.find((y) => y && y.m && y.m.form === 'tang'); out.dregs = G.countItem('dregs'); out.pot = G.countItem('pot_hp'); out.x = x;
    return out;`));
  check('3.3 五種形態：湯＝內服、丸＝內服、散（止血）＝外敷、油（毒）＝塗刃、酒劑＝內服', forms.modes === 'drink,drink,apply,coat,drink', forms.modes);
  check('3.3 湯平時就能喝；油不在戰鬥中不能用（「要在戰鬥中塗上武器」）', forms.tang && forms.youOut === false && /戰鬥中塗上武器/.test(forms.youLog), forms);
  check('3.3 酒劑：自己喝有暖（薑根酒寒意下降比形態多 −5）', forms.jiu < 50 - 5, forms.jiu);
  check('3.3 戰鬥行動列：丸、散、油在列，酒劑不在', /生肌丸|肌丸/.test(forms.inBar) && /散/.test(forms.inBar) && /油/.test(forms.inBar) && !/酒劑/.test(forms.inBar), forms.inBar);
  check('3.3 散外敷：止血、回命；油塗刃：本場有效', forms.san[0] === 0 && forms.san[1] && forms.coat, forms);
  check('10 題 6：湯劑三日會壞（到期日之後的換日變藥渣），封存的金創藥水不會壞', forms.before && !forms.after && forms.dregs >= 1 && forms.pot >= 1, forms);

  // ===== 3.4 炸爐、煉壞、副作用 =====
  const blast = await run(new Function(`${apoth}
    const out = {}; G._debug.craftForce({ grade: 0, up: 0.99, ruin: 0.99, blast: 0, all: 0.5 });
    const hp0 = S.hp = G.maxHp(); const b = T.brew([['vine_du', 3], ['leech_gland', 2]], 'water', 'wen');
    out.blast = { made: b.made.length, hp: S.hp - hp0, vine: G.countItem('vine_du'), log: b.log, ok: G.stoveInfo().ok, why: G.stoveInfo().why, broken: G.Craft.rec('yao').broken };
    const again = T.brew([['herb_zx', 2]], 'water'); out.blocked = again.made.length;
    const s0 = S.silver; G.furnaceRepair(); out.repair = [s0 - S.silver, G.stoveInfo().ok];
    G._debug.craftForce({ grade: 0, up: 0.99, ruin: 0, blast: 0.99, all: 0.5 });
    const r = T.brew([['herb_zx', 3], ['leaf_qx', 3]], 'water', 'wen'); out.ruin = r.log;
    G._debug.craftForce({ grade: 0, up: 0.99, ruin: 0.99, blast: 0.99, all: 0.5 });
    const sd = T.brew([['bone_relic', 2], ['bone_dust', 1, 'rare']], 'water', 'wu'); out.side = sd.made[0] && sd.made[0].m && sd.made[0].m.side;
    // 內服的毒藥：自己喝了會中毒（受傷）
    T.mk([['vine_du', 3]], 'water', 'wu'); S.hp = 50; G.useItem(T.idx((x) => x.m && x.m.main === 'du'), false); out.poison = S.hp;
    return out;`));
  check('3.4 炸爐：毒、化毒原本都很高、相減後剩很少 → 材料全毀、受傷 8、藥爐停用（要修）', blast.blast.made === 0 && blast.blast.hp === -8 && blast.blast.vine === 0 && !blast.blast.ok && /炸/.test(blast.blast.log), blast.blast);
  check('3.4 炸壞的爐不能用；付修理費（設施爐賠 10 兩）後恢復', blast.blocked === 0 && blast.repair[0] === 10 && blast.repair[1], blast);
  check('3.4 煉壞：熟練低、件數多 → 強度掉一檔（日誌「藥力弱了一截」）', /藥力弱了一截/.test(blast.ruin), blast.ruin);
  check('3.4 煞達到 4：成品帶副作用（服用侵蝕 +）', blast.side > 0, blast.side);
  check('3.4 內服的成品主性是毒＝毒藥：自己喝了會受傷', blast.poison < 50, blast.poison);
  const packStove = await run(() => { const G = window.SHL, S = G.state; G._debug.craftForce({ grade: 0, up: 0.99, ruin: 0.99, blast: 0, all: 0.5 }); S.loc = 'qingwu'; G.enterHere(); ['stove', 'tinder'].forEach((k) => G._debug.addItem({ k, n: 1 })); G._debug.addItem({ k: 'wood', n: 4 }); G.lightFire(); T.brew([['vine_du', 3], ['leech_gland', 2]], 'water', 'wen');
    const a = G.stoveInfo(); S.loc = 'huiyao'; G.enterHere(); G.setTab('hy_apoth'); const rp = G.Craft.repairInfo('yao'); const s0 = S.silver; G.furnaceRepair(rp[0] && rp[0].key); S.loc = 'qingwu'; G.enterHere(); S.fire = true; S.fireUntil = S.t + 600; return { broken: !a.ok && a.broken, rp: rp.map((x) => x.name + ':' + x.cost), paid: s0 - S.silver, ok: G.stoveInfo().ok }; });
  check('3.4 行腳藥爐炸壞：野外不能用，到藥鋪付 15 兩修好', packStove.broken && packStove.rp.join() === '行腳藥爐:15' && packStove.paid === 15 && packStove.ok, packStove);

  // ===== 引擎不綁煉藥：臨時註冊一份極小的假技能資料表 =====
  const fake = await run(new Function(`${apoth}
    const CR = G.Craft;
    CR.register('test_cook', {
      name: '試烹', prof: 'peng', station: '鍋', verb: '煮', dexName: '食單', propWord: '味性', leadWord: '調味', methodWord: '工法',
      props: { bao: { name: '飽', c: '飽', solo: '飽足', col: ['#000', '#111', '#222', '#333', '#444'] }, xian: { name: '鮮', c: '鮮', solo: '鮮', col: ['#000', '#111', '#222', '#333', '#444'] } },
      order: ['bao', 'xian'], oppose: [], boostProp: null, boostPer: 0, effectless: [], mainMin: 2, subMin: 1, subMax: 1,
      tiers: [{ min: 2, name: '小' }, { min: 4, name: '大' }],
      mats: { meat: [['bao', 2], ['xian', 1]], yam: [['bao', 1]] }, legendExtra: null,
      leads: { salt: { name: '鹽', form: 'roast', item: 'salt' } }, leadOrder: ['salt'],
      forms: { roast: { name: '烤物', item: 'ration', mode: 'drink', mult: 1, combat: false } }, hitProps: [],
      methods: { kao: { name: '烤', boost: {} } }, methodOrder: ['kao'],
      effects: { bao: { self: { food: 5 } }, xian: { self: { fat: -1 } } }, hitCap: {}, hitTurns: {},
      N: { free: 0.8, freePrice: 0.7, mixed: 0.3, sideAt: 99, ruinBase: 9, ruinPer: 0, ruinLv: 0, ruinMul: 1, upRareMat: 0, upLing: 0, blastHp: 0, repairPack: 1, repairBld: 1, hours: 1, fat: 0, xp: { brew: 1, learn: 2, taste: 1, blast: 0 }, hintLv: [1, 2], jianCount: 99, teachCost: 1, taste: {}, priceCoef: { food: 0.1, fat: 0.1 }, perks: {} },
      tierGrade: { 小: { white: 1 }, 大: { blue: 1 } }, gradeFx: { white: 1, blue: 1.2 }, gradeAffix: { white: 0, blue: 0 },
      stations: [{ id: 'pot', bld: 'apoth', name: '鍋', grade: 'white', slots: 2, cap: 4, mut: 0 }], maxSlots: 2,
      affixes: {}, affixN: {}, unique: {}, recipes: [{ id: 't_roast', grade: 'fan', name: '鹽烤肉', g: '烤', main: 'bao', min: 2, lead: 'salt', method: null, mats: { meat: 1 }, use: { food: 30 }, eff: '食 +30', src: { start: true } }],
      recipeGrades: { fan: { name: '家常', floor: 'white' } }, dex: { name: '食單' }, S: { mixed: '雜', part: {}, learn: '學會「{name}」', blast: '', ruin: '', noLead: '沒鹽', noWater: '' },
    });
    CR.fields('test_cook'); CR.setLead('test_cook', 'salt');
    const free = CR.product('test_cook', CR.compute('test_cook', [{ k: 'yam', q: 'white', n: 3 }], 'salt', 'kao'), null, 'white', [], null);
    G._debug.addItem({ k: 'meat', n: 1 }); G._debug.addItem({ k: 'salt', n: 1 }); CR.add('test_cook', 'meat', 1); const it = CR.brew('test_cook');
    const out = { free: [free.m.name, free.m.use.food, free.k], brewed: it && (it.m ? it.m.name + ':' + it.m.use.food : it.k), panel: CR.panel('test_cook', { ico: () => '', esc: (s) => String(s), pos: () => '' }).length > 100, dex: CR.dex('test_cook').name, yaoUntouched: CR.K('yao').recipes.length };
    CR.unregister('test_cook'); return out;`));
  check('8.1 引擎不綁煉藥：臨時註冊「試烹」技能表（2 種味性、1 種調味、1 張食譜），算得出自由配（飽足烤物）與照食譜的成品，面板與圖鑑照樣畫', fake.free[0] === '飽足烤物' && fake.free[1] > 0 && fake.brewed === '鹽烤肉:30' && fake.panel && fake.dex === '食單' && fake.yaoUntouched === 15, fake); // DEV-EVT-b 加了清瘟散（r_wen），煉藥圖譜 13 → 14；DEV-MAGIC-b 加了凝神丸（r_ning）→ 15

  // ===== 舊存檔：舊的藥與材料當凡品、無詞綴 =====
  await page.evaluate(RESET);
  await page.evaluate(() => { const G = window.SHL, S = G.state; S.loc = 'huiyao'; G.enterHere(); G._debug.addItem({ k: 'herb_zx', n: 3 }); G._debug.addItem({ k: 'poison_oil', n: 1 }); G.save();
    const w = JSON.parse(localStorage.getItem(G.SAVE_KEY)); delete w.state.crafts; delete w.state.medfx; w.state.furnace = { slots: [null, null, null] }; localStorage.setItem(G.SAVE_KEY, JSON.stringify(w)); });
  await page.goto(base + 'index.html?fx=0');
  await page.waitForSelector('[data-testid=town]');
  const old = await page.evaluate(() => { const G = window.SHL, S = G.state; return { herb: G.gradeOf(S.pack.find((x) => x && x.k === 'herb_zx')), oil: G.useOf(S.pack.find((x) => x && x.k === 'poison_oil')).aff.length, crafts: !!S.crafts.yao, slots: S.furnace.slots.length, lead: S.furnace.lead, method: S.furnace.method, medfx: Array.isArray(S.medfx), pot: G.sellPrice({ k: 'pot_hp', n: 1 }) }; });
  check('舊存檔讀得進來：舊材料當凡品、舊藥沒有詞綴、缺的欄位（crafts、medfx、藥引、火候、投料格）以預設補', old.herb === 'white' && old.oil === 0 && old.crafts && old.slots === 5 && old.lead === null && old.method === 'wen' && old.medfx, old);
  await page.goto(base + 'index.html?seed=' + SEED + '&fresh=1&origin=drifter&fx=0');
  await page.waitForSelector('[data-testid=town]');

  // ===== 實機畫面（1280×720） =====
  // 1. 藥鋪的藥爐：照已知圖譜（回春丹）
  await ui(new Function(`${apoth} S.recipes.push('r_hc', 'r_qh', 'r_zx'); [['herb_zx', 5], ['leaf_qx', 3], ['vine_du', 3], ['leech_gland', 2], ['blood_moss', 3], ['meat', 2], ['ginger', 2], ['honey', 2], ['salt', 2], ['wine', 1], ['veg_oil', 1]].forEach(([k, n]) => G._debug.addItem({ k, n })); G._debug.addItem({ k: 'herb_zx', n: 2, q: 'blue' }); G.furnaceFill('r_hc'); G.openFurnace();`));
  const s1 = await page.evaluate(() => ({ prev: document.querySelector('[data-testid=fpreview]').textContent, mode: document.querySelector('[data-testid=furnace]').getAttribute('data-mode'), fknown: document.querySelector('[data-testid=fknown]').textContent }));
  check('畫面：藥爐浮層——照已知圖譜，預覽「成品：回春丹・命 +60」', /成品：回春丹・命 \+60/.test(s1.prev) && s1.mode === 'brew', s1);
  await shot(page, 'devcraft-01-furnace-recipe.png');
  // 2. 自由配（野外：行腳藥爐＋營火）
  await ui(() => { const G = window.SHL, S = G.state; S.loc = 'qingwu'; G.enterHere(); ['stove', 'tinder'].forEach((k) => G._debug.addItem({ k, n: 1 })); G._debug.addItem({ k: 'wood', n: 6 }); [['ginger', 2], ['mint', 2], ['meat', 2], ['honey', 1], ['herb_zx', 2]].forEach(([k, n]) => G._debug.addItem({ k, n })); G.lightFire(); G.furnaceAdd('ginger', 2); G.furnaceAdd('meat', 2); G.furnaceLead('honey'); G.furnaceMethod('wen'); G.openFurnace(); });
  const s2 = await page.evaluate(() => ({ prev: document.querySelector('[data-testid=fpreview]').textContent, est: document.querySelector('[data-testid=fest]').textContent }));
  check('畫面：自由配——預覽寫「自由配」、預計主性與形態（丸）', /^自由配/.test(s2.prev) && /暖為主/.test(s2.est) && /丸/.test(s2.est), s2);
  await shot(page, 'devcraft-02-furnace-free-wild.png');
  // 3. 含未知藥性的預覽
  await ui(new Function(`${apoth} [['snake_skin', 2, 'blue'], ['ye_vine', 2], ['bone_relic', 1], ['blood_moss', 2]].forEach(([k, n, q]) => G._debug.addItem(q ? { k, n, q } : { k, n })); G.furnaceAdd('snake_skin', 2, undefined, 'blue'); G.furnaceAdd('ye_vine', 2); G.furnaceAdd('blood_moss', 1); G.openFurnace();`));
  const s3 = await page.evaluate(() => document.querySelector('[data-testid=fknown]').textContent);
  check('畫面：預覽只列已知藥性、未知的寫「？」，不出現靈與煞', /？/.test(s3) && !/靈|煞/.test(s3), s3);
  await shot(page, 'devcraft-03-furnace-unknown.png');
  // 4. 帶詞綴的成品說明（行囊提示卡）
  await ui(new Function(`${apoth} T.mk([['blood_moss', 3]], 'honey', 'wen', 'rare', ['mianchang', 'suxiao']); S.townTab = null; S.scene = 'town'; G.setTab(null);`));
  const pi = await page.evaluate(() => window.SHL.state.pack.findIndex((x) => x && x.m));
  await page.hover('[data-testid=pack-' + pi + ']');
  await page.waitForTimeout(150);
  const tipTxt = await page.evaluate(() => document.getElementById('tip').textContent);
  check('畫面：成品提示卡寫出形態、效果、詞綴（綿長、速效）與品級', /稀有/.test(tipTxt) && /綿長/.test(tipTxt) && /速效/.test(tipTxt) && /命 \+/.test(tipTxt), tipTxt);
  await shot(page, 'devcraft-04-item-affix-tip.png');
  // 5. 藥典（記事 → 藥典）
  await ui(new Function(`${apoth} S.recipes.push('r_zx'); T.brew([['herb_zx', 2]], 'water'); T.brew([['blood_moss', 3]], 'honey', 'wen'); G._debug.addItem({ k: 'vine_du', n: 1 }); G.furnaceTaste('vine_du'); G.setJournalTab('dex'); G.setOverlay('journal');`));
  const dexOk = await page.evaluate(() => ({ mats: Array.from(document.querySelectorAll('[data-testid^=dex-mat-]')).filter((e) => !(window.SHL_DATA.ITEMS[e.getAttribute('data-testid').slice(8)] || {}).reg).length, /* DEV-REGION2 */ recs: document.querySelectorAll('[data-testid^=dex-rec-]').length, vine: document.querySelector('[data-testid=dex-mat-vine_du]').textContent }));
  check('畫面：藥典列出 26 種材料（DEV-WILD-a 多 4 種、DEV-WILD-b 多霧心芝）、15 張圖譜（沒學的寫？？？；DEV-EVT-b 加了清瘟散、DEV-MAGIC-b 加了凝神丸），毒藤已認出毒、麻', dexOk.mats === 26 && dexOk.recs === 15 && /毒 2・麻 1/.test(dexOk.vine), dexOk);
  await shot(page, 'devcraft-05-dex.png');
  // 6. 嚐一口（藥爐浮層＋日誌）
  await ui(new Function(`${apoth} G._debug.addItem({ k: 'ghost_mush', n: 2, q: 'blue' }); G._debug.addItem({ k: 'herb_zx', n: 2 }); G.openFurnace();`));
  await page.evaluate(() => { const B = window.SHL_BENCH; B.act('step:-2'); B.act('step:1'); }); // UI-D：「嚐」在工作台第 2 步（放料）
  await page.click('[data-testid=taste-ghost_mush-blue]');
  const tasted = await page.evaluate(() => window.SHL.state.log.slice(-2).map((l) => l.text).join('｜'));
  check('畫面：點「嚐」→ 日誌寫出嚐到的藥性（鬼面蕈的毒，受傷）', /嚐了一口鬼面蕈：有毒的藥性/.test(tasted), tasted);
  await shot(page, 'devcraft-06-taste.png');
  // 7. 悟出圖譜的日誌
  await ui(new Function(`${apoth} T.brew([['herb_zx', 2], ['leech_gland', 1]], 'salt'); G.setOverlay('log');`));
  check('畫面：日誌有「你悟出了一張方子：「止血散」」', /你悟出了一張方子：「止血散」/.test(await page.textContent('.olog')));
  await shot(page, 'devcraft-07-learn-log.png');
  // 8. 炸爐
  await ui(new Function(`${apoth} G._debug.craftForce({ grade: 0, up: 0.99, ruin: 0.99, blast: 0, all: 0.5 }); T.brew([['vine_du', 3], ['leech_gland', 2]], 'water', 'wen'); G._debug.addItem({ k: 'herb_zx', n: 2 }); G.openFurnace();`));
  const s8 = await page.evaluate(() => ({ repair: !!document.querySelector('[data-testid=btn-repair]'), warn: document.querySelector('[data-testid=fwarn]').textContent, log: window.SHL.state.log.slice(-1)[0].text }));
  check('畫面：炸爐後藥爐浮層出現「修」按鈕、寫藥爐炸壞了要修', s8.repair && /炸壞/.test(s8.warn), s8);
  await shot(page, 'devcraft-08-blast.png');
  // 9. 快煉列（藥鋪）：已會的圖譜、打開藥爐
  await ui(new Function(`${apoth} S.recipes.push('r_hc', 'r_qh', 'r_zx', 'r_zhang'); [['herb_zx', 3], ['leaf_qx', 2]].forEach(([k, n]) => G._debug.addItem({ k, n })); G.furnaceFill('r_hp');`));
  await shot(page, 'devcraft-09-strip-apoth.png');

  check('console 0 error', consoleErrors.length === 0, consoleErrors.slice(0, 5));
  await browser.close(); srv.close();
  const pass = results.filter((r) => r.ok).length;
  console.log('\n結果：' + pass + '/' + results.length + ' PASS' + (pass === results.length ? '' : '，' + (results.length - pass) + ' FAIL'));
  process.exit(pass === results.length ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(2); });
// 回甘：喝提神（疲 −16 的良品 ×1.25＝−20）再 −5；在 node 端算預期值
function window_huigan() { return -20 - 5; }
