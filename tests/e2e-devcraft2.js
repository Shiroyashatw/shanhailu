/* 《山海錄》DEV-CRAFT2 生活系統引擎套到烹食與打造 — 驗收（Node + Playwright，headless Chromium）
 * 用法：node tests/e2e-devcraft2.js [--shots]
 *   --shots  另存 1280×720 實機截圖至 docs/evidence/shots-devcraft2-1129/（可用環境變數 SHOTS_DIR 覆寫）
 * 依據：docs/specs/SPEC-CRAFT-2.md 第 1、2 節（第 5 節待定題一律取 ★）、SPEC-CRAFT.md 第 8 節。
 * 合成的擲骰（稀有度、變異、詞綴、煉壞）用 _debug.craftForce 固定；天候用 _debug.forceWeather。
 */
'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const ROOT = path.resolve(__dirname, '..');
const SHOTS = process.env.SHOTS_DIR ? path.resolve(ROOT, process.env.SHOTS_DIR) : path.join(ROOT, 'docs/evidence/shots-devcraft2-1129');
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
// 每段從乾淨狀態開始：關獸潮、關雜訊、天候固定晴、夏季第 40 日 12:00；大背包；合成擲骰固定成「凡品、不變異、不打壞」
const RESET = `(() => { const G = window.SHL; G.restart(${SEED}, 'drifter'); const S = G.state;
  S.world.tide = null; S.world.next = 1e9; G._debug.setNoise(false); G._debug.forceWeather('clear');
  S.t = (40 - 1) * 1440 + 12 * 60; S.hp = G.maxHp(); S.food = 60; S.fat = 10; S.cold = 0; S.silver = 500;
  S.equip.bag = G._debug.newEq('bag_fine').eq; while (S.pack.length < G.bagCap()) S.pack.push(null);
  G._debug.craftForce({ grade: 0, up: 0.99, ruin: 0.99, blast: 0.99, all: 0.5 });
  // DEV-FORGE：鍛爐改成洪爐會匠徒以上才能用（CRAFT2 題 1 ★「行會上線後改回限匠徒以上」），本套的打造驗收都以匠徒身分做
  window.SHL_ROUTE.ensure(); S.ident.guilds.honglu = { rank: 1, since: 1, feats: [] };
  window.T = {
    CR: G.Craft,
    add(list) { list.forEach(([k, n, q]) => G._debug.addItem(q ? { k, n, q } : { k, n })); },
    wild(loc) { S.loc = loc || 'qingwu'; G.enterHere(); },
    fire() { G._debug.addItem({ k: 'wood', n: 6 }); G._debug.addItem({ k: 'tinder', n: 1 }); G.lightFire(); S.fireUntil = S.t + 24 * 60; },
    town(bid) { S.loc = D.BUILDINGS[bid].place; G.enterHere(); G.setTab(bid); },
    // 用引擎做一次：mats＝[[k, n, q]]；lead、method；pick＝圖樣 id（打造）
    make(sk, mats, lead, method, pick) { const CR = G.Craft; this.add(mats); const L = CR.K(sk).leads[lead]; if (L && L.item) G._debug.addItem({ k: L.item, n: 1 });
      S.t = Math.floor(S.t / 1440) * 1440 + 12 * 60; S.fat = Math.min(S.fat, 40); // 每次都在白天（店開著）
      CR.clear(sk); if (CR.K(sk).pickRecipe) CR.pick(sk, pick || ''); CR.clear(sk); mats.forEach(([k, n, q]) => CR.add(sk, k, n, undefined, q || 'white')); CR.setLead(sk, lead); if (method) CR.setMethod(sk, method);
      const before = S.pack.map((x) => x && JSON.stringify(x)); const t0 = S.t, s0 = S.silver; const r = CR.brew(sk); const made = S.pack.filter((x) => x && !before.includes(JSON.stringify(x)));
      return { it: r || null, made, dt: S.t - t0, paid: s0 - S.silver, log: S.log.slice(-4).map((l) => l.text).join('｜') }; },
    // 直接用引擎算一份食物放進行囊
    food(mats, lead, method, grade, aff, rid) { const inp = mats.map(([k, n, q]) => ({ k, n, q: q || 'white' })); const res = G.Craft.compute('peng', inp, lead, method); const R = rid ? G.Craft.recipe('peng', rid) : null; const P = G.Craft.product('peng', res, R, grade || 'white', aff || [], null); const it = P.plain ? { k: P.k, n: 1 } : { k: P.k, n: 1, m: P.m }; G._debug.addItem(it); return S.pack.findIndex((x) => x && x.m && x.m.id === (it.m && it.m.id)); },
    strip(eq) { const o = JSON.parse(JSON.stringify(eq)); delete o.uid; delete o.sign; return JSON.stringify(o); }, // DEV-FORGE：落款欄（eq.sign）是打的人的記號，不算數值
  };
  const D = window.SHL_DATA;
  return true; })()`.replace('const D = window.SHL_DATA;\n  return true;', 'return true;').replace('window.T = {', 'const D = window.SHL_DATA; window.T = {');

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

  // ================= 烹食：資料 =================
  const cd = await page.evaluate(() => {
    const D = window.SHL_DATA, T = window.SHL_CRAFT_DATA.SKILLS.peng, IC = window.SHL_ICONS;
    const newItems = ['pot_walk', 'jiang', 'ye_cai', 'river_fish', 'beast_meat', 'food_kao', 'food_tang', 'food_xun', 'food_yan'];
    return { props: T.order.join(), oppose: JSON.stringify(T.oppose), mats: Object.keys(T.mats).join(), leads: T.leadOrder.join(), methods: T.methodOrder.join(),
      recipes: T.recipes.map((r) => r.id + ':' + r.grade).join(), affixes: Object.keys(T.affixes).join(), stations: T.stations.map((s) => s.id + ':' + s.grade + ':' + s.slots + ':' + (s.methods || []).join('/') + ':' + (s.fee || 0)).join(),
      noIcon: newItems.filter((k) => !IC.has(k)), noForm: Object.keys(T.forms).flatMap((f) => T.order.concat(['za']).map((p) => 'cf_' + f + '_' + p)).filter((k) => !IC.has(k)),
      shop: D.BUILDINGS.hy_market.stock.filter((r) => ['pot_walk', 'jiang', 'river_fish'].includes(r[0])).map((r) => r[0] + ':' + r[1]).join(), meatGrade: D.ITEMS.beast_meat.grade, dex: T.dexName };
  });
  check('1.2 味性 6 種（飽暖涼補鮮膩）、相剋 暖↔涼、補↔膩', cd.props === 'bao,nuan,liang,bu,xian,ni' && cd.oppose === '[["nuan","liang"],["bu","ni"]]', cd);
  check('1.3 材料：生肉、山藥、乾餅、石菇、薑根、薄荷、赤芝（跟藥材共用）＋野菜、河魚、異獸肉（良品起）＋DEV-WILD-a 的車前草、霜苓、骨茸', cd.mats === 'meat,yam,bread,mush_stone,ginger,mint,red_zhi,ye_cai,river_fish,beast_meat,che_qian,shuang_ling,gu_rong' && cd.meatGrade === 'blue', cd.mats);
  check('1.4 調味：無、鹽、酒、蜜、醬；工法：烤、煮、燻、醃', cd.leads === 'none,salt,wine,honey,jiang' && cd.methods === 'kao,zhu,xun,yan', cd);
  check('1.1 器具：營火 2 格（烤燻）、行腳鍋 3 格（煮）、客棧的灶良品 4 格（四法、1 兩）', cd.stations === 'fire:white:2:kao/xun:0,pot_walk:white:3:zhu:0,inn:blue:4:kao/zhu/xun/yan:1', cd.stations);
  check('1.5 食譜 6 張（凡方 3、良方 2、秘方 1）；1.6 詞綴 5 條；圖鑑叫食單', cd.recipes === 'r_ra:fan,r_ck_stew:fan,r_ck_ginger:fan,r_ck_mush:liang,r_ck_xun:liang,r_ck_zhi:mi' && cd.affixes === 'naiji,nuanwei,xingshen,xiajiu,xingliang' && cd.dex === '食單', cd);
  check('1.1、1.3 市集賣行腳鍋 20 兩、醬、河魚', /pot_walk:20/.test(cd.shop) && /jiang/.test(cd.shop) && /river_fish/.test(cd.shop), cd.shop);
  check('圖示：新物品與 4 種食物輪廓 × 7 色都有', !cd.noIcon.length && !cd.noForm.length, { noIcon: cd.noIcon, noForm: cd.noForm.slice(0, 5) });

  // ================= 烹食：烤肉乾糧照舊 =================
  const ra = await run(() => { const G = window.SHL, S = G.state, out = {};
    T.wild('qingwu'); T.add([['meat', 3]]);
    let a = G.countItem('ration'); G.craft('r_ra'); out.noFire = G.countItem('ration') - a;
    T.fire(); const m0 = G.countItem('meat'), t0 = S.t, p0 = S.prof.peng.lv * 1000 + S.prof.peng.xp, c0 = S.stats.crafts; a = G.countItem('ration');
    G.craft('r_ra'); out.got = G.countItem('ration') - a; out.meat = G.countItem('meat') - m0; out.dt = S.t - t0; out.prof = S.prof.peng.lv * 1000 + S.prof.peng.xp > p0; out.crafts = S.stats.crafts - c0;
    out.item = JSON.stringify(S.pack.find((x) => x && x.k === 'ration')); out.log = S.log.slice(-1)[0].text;
    const f0 = S.food; G.useItem(S.pack.findIndex((x) => x && x.k === 'ration')); out.food = S.food - f0;
    // 從烹食面板照食譜做（生肉 ×1、調味無、烤）也是同一個東西
    G.Craft.clear('peng'); G.Craft.add('peng', 'meat', 1); G.Craft.setLead('peng', 'none'); G.Craft.setMethod('peng', 'kao'); out.panel = JSON.stringify(G.Craft.brew('peng'));
    return out; });
  check('烤肉乾糧照舊：沒營火不能烤；有營火（沒鍋）生肉 −1、烤肉乾糧 +1、1 小時、烹食熟練、製作數 +1', ra.noFire === 0 && ra.got === 1 && ra.meat === -1 && ra.dt === 60 && ra.prof && ra.crafts === 1 && ra.log === '製成烤肉乾糧', ra);
  check('烤肉乾糧照舊：成品就是舊物品（凡品、沒有實例欄位）、吃了食 +35', ra.item === '{"k":"ration","n":1}' && ra.food === 35 && ra.panel === '{"k":"ration","n":1}', ra);

  // ================= 烹食：器具與工法 =================
  const st = await run(() => { const G = window.SHL, S = G.state, CR = G.Craft, out = {};
    T.wild('qingwu'); out.noFire = CR.station('peng'); out.noFireOk = out.noFire.ok; out.why = out.noFire.why;
    T.fire(); out.fireMethods = CR.info('peng').methods.map((x) => x.id).join(); out.fireSlots = CR.station('peng').slots;
    T.add([['pot_walk', 1]]); out.potMethods = CR.info('peng').methods.map((x) => x.id).join(); CR.setMethod('peng', 'zhu'); out.pot = CR.station('peng').sname + ':' + CR.station('peng').slots;
    CR.setMethod('peng', 'kao'); out.back = CR.station('peng').sname;
    T.town('hy_inn'); const s = CR.station('peng'); out.inn = s.sname + ':' + s.slots + ':' + s.ok; out.innMethods = CR.info('peng').methods.map((x) => x.id).join();
    T.town('hy_apoth'); out.apoth = CR.stationsHere('peng').length;
    return out; });
  check('1.1 野外沒生火：烹食不能用（要先生起營火）', !st.noFireOk && /營火/.test(st.why), st);
  check('1.1 營火：2 格、只能烤與燻；帶行腳鍋多了煮，煮的時候用行腳鍋（3 格）', st.fireMethods === 'kao,xun' && st.fireSlots === 2 && st.potMethods === 'kao,zhu,xun' && st.pot === '行腳鍋:3' && st.back === '營火', st);
  check('1.1 客棧的灶 4 格、烤煮燻醃都行；藥鋪沒有灶', st.inn === '客棧的灶:4:true' && st.innMethods === 'kao,zhu,xun,yan' && st.apoth === 0, st);

  const mt = await run(() => { const G = window.SHL, S = G.state, CR = G.Craft, out = {};
    const c = (mats, lead, m) => CR.compute('peng', mats.map(([k, n]) => ({ k, n, q: 'white' })), lead, m).pts;
    out.oppose = c([['ginger', 2], ['mint', 1]], 'none', 'kao'); out.wine = c([['meat', 1]], 'wine', 'kao'); out.jiang = c([['meat', 1]], 'jiang', 'kao'); out.honey = c([['meat', 1]], 'honey', 'kao');
    out.zhu = c([['ginger', 2]], 'none', 'zhu'); out.xun = c([['meat', 3]], 'none', 'xun');
    T.town('hy_inn');
    let r = T.make('peng', [['ginger', 2]], 'none', 'zhu'); out.soup = { dt: r.dt, paid: r.paid, x: r.made[0] && r.made[0].x, day: G.dayOf(S.t), name: r.made[0] && r.made[0].m.name };
    r = T.make('peng', [['ginger', 2]], 'salt', 'zhu'); out.salt = { x: r.made[0] && r.made[0].x || 0 };
    r = T.make('peng', [['meat', 3]], 'salt', 'xun'); out.xunMake = { dt: r.dt, x: r.made[0] && (r.made[0].x || 0), name: r.made[0] && r.made[0].m && r.made[0].m.name };
    r = T.make('peng', [['ye_cai', 2]], 'none', 'yan'); out.yan = { made: r.made.length, wait: CR.waiting('peng').length, log: r.log };
    out.early = CR.collect('peng'); S.t += 24 * 60; const n0 = S.pack.filter((x) => x && x.k === 'food_yan').reduce((a, x) => a + x.n, 0); out.late = CR.collect('peng'); out.yanN = S.pack.filter((x) => x && x.k === 'food_yan').reduce((a, x) => a + x.n, 0) - n0;
    return out; });
  check('1.2 相剋：薑根 ×2＋薄荷 ×1 → 暖 4 − 涼 2 ＝ 暖 2、沒有涼', mt.oppose.nuan === 2 && !mt.oppose.liang, mt.oppose);
  check('1.4 調味：酒 暖 +2；醬 鮮 +2；蜜 補 +1、膩 −1（生肉的膩 1 被抵掉）', mt.wine.nuan === 2 && mt.jiang.xian === 2 && !mt.honey.ni && mt.honey.bu === 1, mt);
  check('1.4 工法：煮 暖 ×1.25（薑根 ×2 → 5）；燻 飽 ×0.9（生肉 ×3 → 5.4）', mt.zhu.nuan === 5 && mt.xun.bao === 5.4, { zhu: mt.zhu, xun: mt.xun });
  check('1.4 煮：1 小時、成品是湯、3 日會壞；客棧借灶 1 兩', mt.soup.dt === 60 && mt.soup.paid === 1 && mt.soup.x === mt.soup.day + 3, mt.soup);
  check('1.4 鹽：可久放（湯也不會壞）', mt.salt.x === 0, mt.salt);
  check('1.4 燻：2 小時、可久放；生肉 ×3＋鹽＋燻 悟出燻肉條', mt.xunMake.dt === 120 && mt.xunMake.x === 0 && mt.xunMake.name === '燻肉條', mt.xunMake);
  check('1.4 醃：做好不進行囊、隔日才能取；一次三份', mt.yan.made === 0 && mt.yan.wait === 1 && mt.early === false && mt.late === true && mt.yanN === 3, mt);

  // ================= 烹食：圖譜比對、悟出、客棧教、自由做 =================
  const rc = await run(() => { const G = window.SHL, S = G.state, CR = G.Craft, out = {};
    T.town('hy_inn');
    let r = T.make('peng', [['ginger', 2]], 'none', 'zhu'); out.learn = /琢磨出一道菜：「薑湯」/.test(r.log) && CR.knownList('peng').includes('r_ck_ginger'); out.ginger = r.made[0].m.use;
    r = T.make('peng', [['yam', 2], ['meat', 1]], 'none', 'zhu'); out.stewFree = r.made[0].m.named; out.stewKnown = CR.knownList('peng').includes('r_ck_stew');
    out.teach = CR.teachable('peng').map((x) => x.id).join(); const s0 = S.silver; out.bought = CR.learnAt('peng', 'r_ck_stew'); out.cost = s0 - S.silver;
    r = T.make('peng', [['yam', 2], ['meat', 1]], 'none', 'zhu'); out.stew = r.made[0].m.name + ':' + JSON.stringify(r.made[0].m.use);
    r = T.make('peng', [['river_fish', 2]], 'none', 'kao'); out.free = r.made[0].m.name + ':' + r.made[0].m.named + ':' + JSON.stringify(r.made[0].m.use);
    out.hint = S.log.slice(-1)[0].text;
    out.panel = CR.panel('peng', { ico: () => '', esc: (s) => String(s), pos: () => '' }).length > 200;
    return out; });
  check('1.5 自己悟出：薑根 ×2＋煮 → 薑湯（凡方，寒 −25、寒意累積變慢 4 小時）', rc.learn && rc.ginger.cold === -25 && rc.ginger.bw === 3 && rc.ginger.mins === 240, rc);
  check('1.5 山藥燉肉只能客棧教（自己做出來是無名的）；客棧付 4 兩學會後照食譜做', rc.stewFree === false && !rc.stewKnown && /r_ck_stew/.test(rc.teach) && rc.bought && rc.cost === 4 && /^山藥燉肉:/.test(rc.stew), rc);
  check('自由做：河魚 ×2＋烤 → 無名的「飽鮮烤物」（鮮為主、飽為副；照算出來的效果打八折）', /^飽鮮烤物:false/.test(rc.free) && rc.panel, rc.free);

  // ================= 烹食：增益與詞綴的實際效果 =================
  const bf = await run(() => { const G = window.SHL, S = G.state, out = {};
    T.wild('qingwu');
    // 暖：冬夜在外面寒意累積變慢
    const cold = (warm) => { G.restart && 0; S.t = (100 - 1) * 1440 + 20 * 60; S.cold = 0; S.medfx = []; S.fire = false; if (warm) G.fBuff('f_warm', 3, 600); G._debug.passTime(2, { food: 0, fat: 0 }); return S.cold; };
    out.cold0 = cold(false); out.cold1 = cold(true);
    // 補：每小時回命
    S.t = (40 - 1) * 1440 + 12 * 60; S.medfx = []; S.hp = 30; S.food = 10; G._debug.passTime(2, { food: 0, fat: 0 }); out.hp0 = S.hp; S.hp = 30; G.fBuff('f_regen', 4, 600); G._debug.passTime(2, { food: 0, fat: 0 }); out.hp1 = S.hp;
    // 鮮：下次露宿疲累回復
    S.medfx = []; out.rec0 = G.sleepInfo().rec; G.fBuff('f_fresh', 25, 1440); out.rec1 = G.sleepInfo().rec;
    // 膩：腳程
    S.medfx = []; out.sp0 = G.speedMult(); G.fBuff('f_greasy', 4, 120); out.sp1 = G.speedMult();
    // 同類不疊加，取強的
    S.medfx = []; G.fBuff('f_warm', 3, 120); G.fBuff('f_warm', 1, 480); out.keep = G.fAt('f_warm'); G.fBuff('f_warm', 5, 60); out.up = G.fAt('f_warm');
    // 吃一碗薑湯：寒意 −25、身上有暖
    S.medfx = []; S.cold = 40; const i = T.food([['ginger', 2]], 'none', 'zhu', 'white', [], 'r_ck_ginger'); G.useItem(i); out.eat = { cold: S.cold, warm: G.fAt('f_warm'), buffs: G.foodBuffs().map((b) => b.k + ':' + b.v + ':' + b.left).join() };
    return out; });
  check('1.2 暖：冬夜在外 2 小時，寒意累積變慢（有暖 < 沒暖）', bf.cold1 < bf.cold0, { without: bf.cold0, with: bf.cold1 });
  check('1.2 補：一段時間內每小時回生命（2 小時多回 8）', bf.hp1 - bf.hp0 === 8, bf);
  check('1.2 鮮：下一次露宿疲累回復 +25%', Math.abs(bf.rec1 / bf.rec0 - 1.25) < 1e-9, bf);
  check('1.2 膩：腳程 −4%', Math.abs(bf.sp1 / bf.sp0 - 0.96) < 1e-9, bf);
  check('1.2 同類增益不疊加、取強的', bf.keep === 3 && bf.up === 5, bf);
  check('吃薑湯：寒意 −25、身上有「暖」4 小時', bf.eat.cold === 15 && bf.eat.warm === 3 && /f_warm:3:240/.test(bf.eat.buffs), bf.eat);

  const af = await run(() => { const G = window.SHL, S = G.state, out = {};
    T.wild('qingwu'); const mk = (aff) => T.food([['bread', 2]], 'none', 'kao', 'blue', [aff]);
    // 耐飢：之後 8 小時飽食消耗 −20%
    S.food = 80; G._debug.passTime(4, { fat: 0 }); out.f0 = 80 - S.food; S.food = 60; G.useItem(mk('naiji')); const fa = S.food; G._debug.passTime(4, { fat: 0 }); out.f1 = fa - S.food;
    // 醒神：另減疲累 10
    S.fat = 50; G.useItem(mk('xingshen')); out.fat = S.fat;
    // 行糧：重量減半
    const i = mk('xingliang'); out.wt = G._k ? 0 : 0; out.wtHalf = (() => { const it = S.pack[i]; const w0 = G.totalWt(); S.pack[i] = null; const w1 = G.totalWt(); S.pack[i] = it; return w0 - w1; })();
    // 暖胃：寒顫階段的懲罰減半（命中、腳程）
    S.medfx = []; S.cold = 70; const h0 = G.hitChance(), s0 = G.speedMult(); G.useItem(mk('nuanwei')); out.gut = G.fAt('f_gut'); const h1 = G.hitChance(), s1 = G.speedMult(); out.hit = [h0, h1]; out.spd = [s0, s1];
    // 下酒：在客棧吃，當天打聽傳聞半價
    T.town('hy_inn'); S.freeRumor[S.loc] = G.dayOf(S.t); const c0 = S.silver; G.hearRumor(); out.full = c0 - S.silver; G.useItem(mk('xiajiu')); S.rumors = []; const c1 = S.silver; G.hearRumor(); out.half = c1 - S.silver;
    return out; });
  check('1.6 耐飢：4 小時的飽食消耗打八折', Math.abs(af.f1 - af.f0 * 0.8) <= 1, af);
  check('1.6 醒神：吃完另減疲累 10', af.fat === 40, af);
  check('1.6 行糧：重量減半（乾餅做的烤物 1 → 0.5）', af.wtHalf === 0.5, af);
  check('1.6 暖胃：寒顫的命中、腳程懲罰減半', af.gut === 1 && af.hit[1] > af.hit[0] && af.spd[1] > af.spd[0], af);
  check('1.6 下酒：在客棧吃了，當天打聽傳聞半價', af.full > 0 && af.half === Math.ceil(af.full / 2), af);

  // 稀有度與詞綴（引擎擲骰）：灶有變異，強制升一級 → 良品、1 條詞綴
  const gr = await run(() => { const G = window.SHL, S = G.state; T.town('hy_inn'); G._debug.craftForce({ grade: 0, up: 0, ruin: 0.99, all: 0.5 }); const r = T.make('peng', [['meat', 2]], 'none', 'kao'); return { grade: r.made[0].m ? r.made[0].m.grade : 'white', aff: r.made[0].m ? r.made[0].m.aff : [], food: r.made[0].m && r.made[0].m.use.food }; });
  check('稀有度：客棧的灶會變異（良品 ×1.25、1 條詞綴）', gr.grade === 'blue' && gr.aff.length === 1 && gr.food === Math.round(35 * 2 * 1.25), gr);

  // ================= 打造：資料 =================
  const fd = await page.evaluate(() => {
    const D = window.SHL_DATA, T = window.SHL_CRAFT_DATA.SKILLS.duan, IC = window.SHL_ICONS;
    return { props: T.order.join(), oppose: JSON.stringify(T.oppose), mats: Object.keys(T.mats).join(), leads: T.leadOrder.join(), methods: T.methodOrder.join(),
      fan: T.recipes.filter((r) => r.grade === 'fan').map((r) => r.base || r.outItem).join(), liang: T.recipes.filter((r) => r.grade === 'liang').map((r) => r.base).join(),
      mi: T.recipes.filter((r) => r.grade === 'mi').length, gu: T.recipes.filter((r) => r.grade === 'gu').length, counts: T.recipes.filter((r) => r.grade === 'fan' || r.grade === 'liang').map((r) => r.id.slice(2) + ':' + r.minCount + (r.items ? '+' + Object.keys(r.items).join('/') : '')).join(),
      stations: T.stations.map((s) => s.id + ':' + s.grade + ':' + s.slots + ':' + (s.bids || []).filter((b) => !(window.SHL_DATA.BUILDINGS[b] || {}).reg).join('/') /* DEV-REGION2：其他大區的鐵鋪另在 e2e-devregion2 驗 */ + ':' + (s.fee || 0)).join(), dex: T.dexName,
      noIcon: ['wood_hard', 'sinew', 'silver_sand', 'meteor', 'pickaxe', 'trap', 'beast_blood', 'snow_water'].filter((k) => !IC.has(k) || !D.ITEMS[k]), prof: D.PROFS.find((p) => p.id === 'duan').name };
  });
  check('2.2 礦性 6 種（堅鋒韌沉靈煞）、鋒↔沉相剋', fd.props === 'jian,feng,ren,chen,ling,sha' && fd.oppose === '[["feng","chen"]]', fd);
  check('2.3 材料：粗鐵、生鐵、赤銅、沼鐵、玄石、神骨碎片＋硬木、獸筋、銀砂、隕鐵', fd.mats === 'ore_fe,pig_iron,ore_cu,bog_iron,ore_xs,bone_relic,wood_hard,sinew,silver_sand,meteor', fd.mats);
  check('2.4 淬火：水、油、雪水、獸血；工法：粗鍛、細鍛、百鍛', fd.leads === 'water,veg_oil,snow_water,beast_blood' && fd.methods === 'cu,xi,bai', fd);
  check('2.1 鍛爐：石記鐵鋪、軍械坊（良品 4 格、爐火費 3 兩）；古鍛台（稀有 5 格）只放資料', fd.stations === 'forge:blue:4:hy_smith/dy_smith:3,forge_gu:rare:5::0', fd.stations);
  check('2.5 圖樣：凡樣（短刃、鐵鎚、長槍、木盾、礦鎬、捕獸夾）、良樣 8 張；秘樣、古樣只放資料', fd.fan === 'blade_short,hammer,spear,buckler,pickaxe,trap' && fd.liang === 'saber,bow,axe2h,helm,mail,ironshield,gauntlet,ironboots' && fd.mi >= 2 && fd.gu >= 2, fd);
  check('2.5 用料＝max(2, round(基底價÷12))；長槍另要硬木、獵弓另要硬木與獸筋', /blade_short:2,hammer:3,spear:3\+wood_hard,buckler:2/.test(fd.counts) && /bow:2\+wood_hard\/sinew/.test(fd.counts) && /mail:5/.test(fd.counts) && /axe2h:5/.test(fd.counts), fd.counts);
  check('圖示：硬木、獸筋、銀砂、隕鐵、礦鎬、捕獸夾、獸血、雪水；熟練度「打造」；圖鑑叫兵譜', !fd.noIcon.length && fd.prof === '打造' && fd.dex === '兵譜', fd);

  // ================= 打造：2.7 基準配方與店售品逐項相同 =================
  const cmp = await run(() => { const G = window.SHL, S = G.state, CR = G.Craft, out = [];
    T.town('dy_smith'); CR.K('duan').recipes.filter((R) => R.grade === 'liang').forEach((R) => CR.knownList('duan').includes(R.id) || CR.knownList('duan').push(R.id));
    CR.K('duan').recipes.filter((R) => (R.grade === 'fan' || R.grade === 'liang') && R.base).forEach((R) => {
      const mats = [['ore_fe', R.minCount]].concat(Object.keys(R.items || {}).map((k) => [k, R.items[k]]));
      const r = T.make('duan', mats, 'water', 'xi', R.id); const mine = r.made.find((x) => x.k === 'eq');
      const shop = G._debug.newEq(R.base, 'white');
      out.push({ id: R.id, same: !!mine && T.strip(mine.eq) === T.strip(shop.eq), paid: r.paid, dt: r.dt, mine: mine && T.strip(mine.eq) });
    });
    return out; });
  check('2.7／M-4：凡樣與良樣＋剛好用料的凡品粗鐵（長槍、獵弓另加硬木、獸筋）＋水＋細鍛 → 與店裡的凡品逐項相同（12 張）', cmp.length === 12 && cmp.every((x) => x.same), cmp.filter((x) => !x.same));
  check('2.1／2.4：每打一次付爐火費 3 兩、細鍛 2 小時', cmp.every((x) => x.paid === 3 && x.dt === 120), cmp.map((x) => x.paid + '/' + x.dt).join());

  // ================= 打造：器具、礦性、淬火、工法 =================
  const fs1 = await run(() => { const G = window.SHL, S = G.state, CR = G.Craft, out = {};
    T.town('hy_smith'); out.hy = CR.station('duan').ok; T.town('dy_smith'); out.dy = CR.station('duan').ok; T.town('px_quarter'); out.px = CR.stationsHere('duan').length; T.wild('chishi'); out.wild = CR.stationsHere('duan').length;
    T.town('hy_smith');
    const stat = (mats, lead, m, pick) => { const r = T.make('duan', mats, lead, m, pick); const e = r.made.find((x) => x.k === 'eq'); return e ? G.eqBase(e.eq) : null; };
    out.feng = stat([['ore_fe', 2], ['bog_iron', 3]], 'water', 'xi', 'p_blade_short').dmg; // 鋒 6 → 上限 +24%
    out.xs = stat([['ore_xs', 3]], 'water', 'xi', 'p_hammer'); out.xs = { dmg: out.xs.dmg, wt: out.xs.wt };          // 沉 6：鎚 傷害上下 +18%、重 +36%
    out.cu = stat([['ore_cu', 2]], 'water', 'xi', 'p_buckler'); out.cu = { wt: out.cu.wt, armor: out.cu.armor };       // 韌 4：重 −20%
    out.cap = stat([['ore_fe', 4, 'legend']], 'water', 'bai', 'p_buckler').armor; // 堅很高：護甲最多 +30%
    const c = (mats, lead, m) => CR.compute('duan', mats.map(([k, n]) => ({ k, n, q: 'white' })), lead, m).pts;
    out.snow = c([['ore_fe', 2]], 'snow_water', 'xi'); out.oil = c([['ore_fe', 2]], 'veg_oil', 'xi'); out.blood = c([['ore_fe', 2]], 'beast_blood', 'xi'); out.opp = c([['bog_iron', 2], ['ore_xs', 1]], 'water', 'xi');
    out.cu1 = c([['ore_fe', 4]], 'water', 'cu'); out.bai = c([['ore_fe', 4]], 'water', 'bai');
    G._debug.craftForce({ grade: 0, up: 0, ruin: 0.99, all: 0.5 });
    let r = T.make('duan', [['ore_fe', 3, 'rare'], ['ore_fe', 1]], 'water', 'cu', 'p_blade_short'); out.cuGrade = r.made[0].eq.rarity; out.cuDt = r.dt;
    r = T.make('duan', [['ore_fe', 3, 'rare'], ['ore_fe', 1]], 'water', 'bai', 'p_blade_short'); out.baiGrade = r.made[0].eq.rarity; out.baiDt = r.dt;
    return out; });
  check('2.1 鍛爐只在石記鐵鋪、軍械坊（軍需帳、野外沒有）', fs1.hy && fs1.dy && fs1.px === 0 && fs1.wild === 0, fs1);
  check('2.2 鋒：短刃（粗鐵 2＋沼鐵 3，鋒 6）傷害上限 8 → 10（+24%）', JSON.stringify(fs1.feng) === '[5,10]', fs1.feng);
  check('2.2 沉：鐵鎚（玄石 3，沉 6）傷害上下都 +18%、重量 +36% 但封頂 +30%（6 → 7.8）', fs1.xs.dmg[0] === 7 && fs1.xs.dmg[1] === 12 && fs1.xs.wt === 7.8, fs1.xs);
  check('2.2 韌：木盾（赤銅 2，韌 4）重量 −20%', fs1.cu.wt === 3.2 && fs1.cu.armor === 5, fs1.cu);
  check('2.2 單一數值加成上限 +30%（木盾護甲 5 → 最多 6）', fs1.cap === 6, fs1.cap);
  check('2.4 淬火：雪水 鋒 +2、油 韌 +1、獸血 煞 +2 靈 +1；鋒與沉相剋', fs1.snow.feng === 2 && fs1.oil.ren === 1 && fs1.blood.sha === 2 && fs1.blood.ling === 1 && fs1.opp.feng === 2 && !fs1.opp.chen, fs1);
  check('2.4 工法：粗鍛 ×0.75、百鍛 ×1.25', fs1.cu1.jian === 6 && fs1.bai.jian === 10, { cu: fs1.cu1, bai: fs1.bai });
  check('2.4 粗鍛 1 小時、不會出良品以上；百鍛 6 小時、會升級', fs1.cuGrade === 'white' && fs1.cuDt === 60 && fs1.baiGrade !== 'white' && fs1.baiDt === 360, fs1);

  // ================= 打造：悟出、自由打、軍械坊教良樣 =================
  const fl = await run(() => { const G = window.SHL, S = G.state, CR = G.Craft, out = {};
    T.town('hy_smith');
    let r = T.make('duan', [['ore_fe', 2]], 'water', 'xi', ''); const e = r.made[0].eq; out.free = { name: e.name, armor: G.eqBase(e).armor, base: e.base, unid: e.unid, forged: !!e.forged };
    r = T.make('duan', [['bog_iron', 5]], 'water', 'xi', ''); out.learn = /記下圖樣「長刀」/.test(r.log) && CR.knownList('duan').includes('p_saber'); out.saber = r.made[0].eq.base + ':' + r.made[0].eq.name;
    r = T.make('duan', [['ore_fe', 1]], 'water', 'xi', ''); out.tooFew = r.made.length === 0 && /至少要 2 件/.test(S.log.slice(-1)[0].text);
    r = T.make('duan', [['ore_fe', 2]], 'water', 'xi', 'p_spear'); out.spearMiss = r.made.length === 0 && /硬木|必要/.test(S.log.slice(-1)[0].text);
    T.town('hy_smith'); out.hyTeach = CR.teachable('duan').length; T.town('dy_smith'); out.dyTeach = CR.teachable('duan').map((x) => x.id).join(); const s0 = S.silver; out.bought = CR.learnAt('duan', 'p_mail'); out.cost = s0 - S.silver;
    T.add([['ore_fe', 2], ['wood_hard', 1]]); CR.pick('duan', 'p_spear'); out.fill = CR.info('duan').slots.filter(Boolean).map((x) => x.k + x.n).join();
    return out; });
  check('2.5 自由打：主性決定胚型（粗鐵 ×2＝堅→盾），無名盾的護甲是木盾的八成；自己打的不用鑑定', out_ok(fl.free), fl.free);
  function out_ok(f) { return f.name === '無名盾' && f.base === 'buckler' && f.armor === 4 && f.unid === false && f.forged; }
  check('2.5 自由打剛好滿足沒學過的圖樣 → 悟出（沼鐵 ×5：鋒 10、5 件 → 長刀）', fl.learn && fl.saber === 'saber:長刀', fl);
  check('自由打至少 2 件；圖樣缺必要材料（長槍要硬木）不能打', fl.tooFew && fl.spearMiss, fl);
  check('良樣在軍械坊教（石記鐵鋪不教）：付 12 兩學鐵甲；點圖樣會自動填料', fl.hyTeach === 0 && /p_mail/.test(fl.dyTeach) && fl.bought && fl.cost === 12 && fl.fill === 'ore_fe3,wood_hard1', fl);

  // ================= 打造：稀有度與詞綴的實際效果、煞 =================
  const rq = await run(() => { const G = window.SHL, S = G.state, CR = G.Craft, out = {};
    T.town('hy_smith');
    G._debug.craftForce({ grade: 0.99, up: 0.99, ruin: 0.99, all: 0.5, affn: 0.99, aff0: 0.01 });
    // 粗鐵（良）×6：堅 18 − 12 ＝ 6（中）→ 強制良品
    let r = T.make('duan', [['ore_fe', 6, 'blue']], 'water', 'xi', 'p_buckler'); let e = r.made[0].eq; out.blue = { rarity: e.rarity, aff: e.affixes.map((a) => a.id + a.v).join(), unid: e.unid, armor: G.eqBase(e).armor, val: G.eqBase(e).val, name: e.name };
    const a0 = G.armor(), i = S.pack.findIndex((x) => x && x.k === 'eq' && x.eq === e); G.useItem(i); out.armorGain = G.armor() - a0; out.affArmor = e.affixes.filter((a) => a.id === 'armor').reduce((s, a) => s + a.v, 0);
    out.sell = G.sellPrice({ k: 'eq', eq: e }); out.shopSell = G.sellPrice(G._debug.newEq('buckler', 'blue'));
    // 偏移：堅偏護甲與生命（抽第一條時權重 ×3）
    G._debug.craftForce({ grade: 0.99, up: 0.99, ruin: 0.99, all: 0.5, affn: 0, aff0: 0.05 }); r = T.make('duan', [['ore_fe', 6, 'blue']], 'water', 'xi', 'p_buckler'); out.bias = r.made[0].eq.affixes.map((a) => a.id).join();
    // 煞 ≥4：異效詞綴、每日侵蝕 +1
    G._debug.craftForce({ grade: 0, up: 0.99, ruin: 0.99, all: 0.5, odd: 0 });
    r = T.make('duan', [['bone_relic', 2], ['bog_iron', 2]], 'beast_blood', 'xi', 'p_blade_short'); e = r.made[0].eq; out.odd = e.odd && e.odd.id; out.sha = e.sha;
    S.equip.main = null; G.useItem(S.pack.findIndex((x) => x && x.k === 'eq' && x.eq === e)); out.oddSum = G.oddSum('x_xixue');
    const c0 = S.corrupt; S.t = (Math.floor(S.t / 1440) + 1) * 1440 - 30; G._debug.passTime(1, { food: 0, fat: 0 }); out.corrupt = S.corrupt - c0;
    return out; });
  check('2.6 稀有度：良品（照 RARITY 抽 1–2 條詞綴、不用鑑定）', rq.blue.rarity === 'blue' && rq.blue.aff.length > 0 && rq.blue.unid === false, rq.blue);
  check('2.6 詞綴與礦性加成的實際效果：穿上後護甲增加＝打出來的護甲＋護甲詞綴', rq.armorGain >= rq.blue.armor + rq.affArmor && rq.blue.armor === 6, rq);
  check('2.6 賣價：自己打的良品（數值加成）高於店裡良品木盾的收購價', rq.sell > rq.shopSell, { mine: rq.sell, shop: rq.shopSell });
  check('2.6 礦性偏移詞綴種類：堅偏護甲、生命', /^(armor|hp)$/.test(rq.bias), rq.bias);
  check('2.6 煞 ≥4：多一條異效（吸血），穿著時每日侵蝕 +1', rq.odd === 'x_xixue' && rq.sha === 1 && rq.oddSum > 0 && rq.corrupt === 1, rq);

  // ================= 打造：新材料來源、礦鎬、捕獸夾 =================
  const src = await run(() => { const G = window.SHL, S = G.state, CR = G.Craft, out = {};
    T.wild('qingwu'); let hw = 0; for (let i = 0; i < 80; i++) { S.t = (40 - 1) * 1440 + 9 * 60 + i * 7; S.fat = 10; S.food = 90; const n0 = G.countItem('wood_hard'); G.gatherWood(); hw += G.countItem('wood_hard') - n0; S.pack = S.pack.map((x) => (x && /wood/.test(x.k) ? null : x)); } out.hardwood = hw;
    T.wild('chishi'); hw = 0; for (let i = 0; i < 40; i++) { S.t = (40 - 1) * 1440 + 9 * 60 + i * 7; const n0 = G.countItem('wood_hard'); G.gatherWood(); hw += G.countItem('wood_hard') - n0; } out.mineWood = hw;
    let sn = 0, bl = 0; for (let i = 0; i < 300; i++) { S.stats.kills = i; G._debug.skinDrops(window.SHL_CRAFT_DATA.FORGE_SKIN, 3).forEach((g) => { if (g.k === 'sinew') sn++; if (g.k === 'beast_blood') bl++; }); } out.sinew = sn; out.blood = bl;
    T.wild('chishi'); out.fat0 = G.gatherFat('ore'); T.add([['pickaxe', 1]]); out.fat1 = G.gatherFat('ore');
    T.wild('kugu'); T.add([['trap', 2]]); S.nodes = {}; G.gather('track', 't1'); out.trap = G.countItem('trap'); out.stun = S.combat && S.combat.stun; out.trapLog = S.log.some((l) => /捕獸夾/.test(l.text));
    return out; });
  check('2.3 硬木：林地撿柴時低機率（80 次撿到 ' + src.hardwood + ' 截）；礦坑撿柴沒有', src.hardwood > 2 && src.hardwood < 30 && src.mineWood === 0, src);
  check('2.3、2.4 獸筋、獸血：剝皮時機率（300 次各 ' + src.sinew + '、' + src.blood + '）', src.sinew > 50 && src.sinew < 140 && src.blood > 40 && src.blood < 120, src);
  check('礦鎬：帶著挖礦疲累 −15%', Math.abs(src.fat1 / src.fat0 - 0.85) < 1e-9, src);
  check('捕獸夾：追蹤時先下夾子（耗 1 個），野獸第一回合動不了', src.trap === 1 && src.stun >= 1 && src.trapLog, src);

  // ================= 任意投料不丟例外 =================
  const fuzz = await run(() => { const G = window.SHL, S = G.state, CR = G.Craft; let err = 0, n = 0; let seed = 7; const r = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
    G._debug.craftForce(null);
    [['peng', 'hy_inn'], ['duan', 'hy_smith']].forEach(([sk, bid]) => { const T2 = CR.K(sk), mats = Object.keys(T2.mats);
      for (let i = 0; i < 120; i++) { try { T.town(bid); S.t = (40 - 1) * 1440 + 12 * 60; S.silver = 500; S.fat = 10; S.food = 80; S.hp = G.maxHp(); const k = 1 + Math.floor(r() * 3), list = [];
        for (let j = 0; j < k; j++) list.push([mats[Math.floor(r() * mats.length)], 1 + Math.floor(r() * 3), ['white', 'blue', 'rare', 'legend'][Math.floor(r() * 4)]]);
        const lead = T2.leadOrder[Math.floor(r() * T2.leadOrder.length)], m = T2.methodOrder[Math.floor(r() * T2.methodOrder.length)];
        const pk = T2.pickRecipe && r() < 0.5 ? T2.recipes[Math.floor(r() * 6)].id : '';
        T.make(sk, list, lead, m, pk); CR.panel(sk, { ico: () => '', esc: (s) => String(s), pos: () => '' }); n++; } catch (e) { err++; window.__fz = String(e.stack || e); } } });
    return { err, n, msg: window.__fz || '' }; });
  check('任意投料（烹食、打造各 120 次，隨機材料、品級、引子、工法、圖樣）不丟例外', fuzz.err === 0 && fuzz.n === 240, fuzz);

  // ================= 舊存檔 =================
  await page.evaluate(RESET);
  await page.evaluate(() => { const G = window.SHL, S = G.state; G.save(); const w = JSON.parse(localStorage.getItem(G.SAVE_KEY));
    delete w.state.crafts.peng; delete w.state.crafts.duan; delete w.state.prof.duan; delete w.state.medfx; delete w.state.shopPage; delete w.state.fDrink;
    w.state.pack.push({ k: 'eq', eq: { uid: 999, base: 'saber', rarity: 'blue', name: '長刀', affixes: [{ id: 'dmg', v: 2 }], unique: null, unid: false } });
    localStorage.setItem(G.SAVE_KEY, JSON.stringify(w)); });
  await page.goto(base + 'index.html?fx=0');
  await page.waitForSelector('[data-testid=town]');
  const old = await page.evaluate(() => { const G = window.SHL, S = G.state, CR = G.Craft; const e = S.pack.find((x) => x && x.k === 'eq' && x.eq.uid === 999);
    return { peng: !!S.crafts.peng, duan: !!S.crafts.duan, prof: JSON.stringify(S.prof.duan), known: CR.knownList('peng').join() + '|' + CR.knownList('duan').length, sess: CR.sess('duan').method + ':' + CR.sess('duan').pick, eq: JSON.stringify(G.eqBase(e.eq).dmg), wait: CR.rec('peng').wait.length }; });
  check('舊存檔讀得進來：缺 crafts.peng／duan、熟練度「打造」、增益表都以預設補；舊裝備照基底算', old.peng && old.duan && old.prof === '{"lv":0,"xp":0}' && old.known === 'r_ra|6' && old.sess === 'xi:null' && old.eq === '[7,11]' && old.wait === 0, old);
  await page.goto(base + 'index.html?seed=' + SEED + '&fresh=1&origin=drifter&fx=0');
  await page.waitForSelector('[data-testid=town]');

  // ================= 實機畫面（1280×720） =================
  // 1. 營火的烹食面板（烤）
  await ui(() => { const G = window.SHL, S = G.state; T.wild('qingwu'); T.fire(); T.add([['meat', 3], ['ginger', 2], ['ye_cai', 2], ['mush_stone', 2], ['jiang', 1], ['salt', 1], ['wine', 1]]); G.Craft.fill('peng', 'r_ra'); G.openCraft('peng'); });
  const c1 = await page.evaluate(() => ({ prev: document.querySelector('.cpan[data-sk=peng] [data-testid=fpreview]').textContent, methods: Array.from(document.querySelectorAll('.cpan[data-sk=peng] [data-testid^=fmethod-]')).map((x) => x.textContent).join() }));
  check('畫面：營火的烹食面板——照食譜預覽「成品：烤肉乾糧・食 +35」，工法只有烤、燻', /成品：烤肉乾糧・食 \+35/.test(c1.prev) && c1.methods === '烤,燻', c1);
  await shot(page, 'devcraft2-01-cook-fire.png');
  // 2. 行腳鍋（煮）
  await ui(() => { const G = window.SHL, S = G.state; T.wild('qingwu'); T.fire(); T.add([['pot_walk', 1], ['meat', 2], ['ginger', 2], ['mush_stone', 2], ['yam', 2], ['honey', 1], ['jiang', 1]]); G.Craft.setMethod('peng', 'zhu'); G.Craft.add('peng', 'mush_stone', 2); G.Craft.add('peng', 'meat', 1); G.Craft.setLead('peng', 'jiang'); G.openCraft('peng'); });
  const c2 = await page.evaluate(() => ({ h2: document.querySelector('.overlay h2').textContent, est: document.querySelector('.cpan[data-sk=peng] [data-testid=fest]').textContent }));
  check('畫面：帶行腳鍋煮——浮層標題是行腳鍋（3 格）、預計鮮為主・湯', /行腳鍋/.test(c2.h2) && /3 格/.test(c2.h2) && /鮮為主/.test(c2.est) && /湯/.test(c2.est), c2);
  await shot(page, 'devcraft2-02-cook-pot.png');
  // 3. 客棧的灶（會教的食譜、醃）
  await ui(() => { const G = window.SHL, S = G.state; T.town('hy_inn'); T.add([['meat', 3], ['yam', 2], ['ginger', 2], ['ye_cai', 3], ['salt', 2], ['honey', 1]]); G.Craft.setMethod('peng', 'yan'); G.Craft.add('peng', 'ye_cai', 3); G.Craft.setLead('peng', 'salt'); G.openCraft('peng'); });
  const c3 = await page.evaluate(() => ({ learn: Array.from(document.querySelectorAll('[data-testid^=flearn-]')).map((x) => x.getAttribute('data-testid')).join(), methods: document.querySelectorAll('.cpan[data-sk=peng] [data-testid^=fmethod-]').length, prev: document.querySelector('.cpan[data-sk=peng] [data-testid=fpreview]').textContent }));
  check('畫面：客棧的灶——四種工法、列出客棧教的食譜（山藥燉肉、薑湯）、醃寫「隔日取」', c3.methods === 4 && /flearn-r_ck_stew/.test(c3.learn) && /flearn-r_ck_ginger/.test(c3.learn) && /隔日取/.test(c3.prev), c3);
  await shot(page, 'devcraft2-03-inn-stove.png');
  // 4. 鐵鋪的鍛爐列
  await ui(() => { const G = window.SHL; T.town('hy_smith'); T.add([['ore_fe', 3]]); });
  await require('./lib-bp').reach(page, 'btn-open-forge'); // UI-D：鍛爐入口在掌櫃圖示環「服務」那一層
  check('畫面：石記鐵鋪有鍛爐列（爐火費 3 兩、打開鍛爐）', await page.evaluate(() => !!document.querySelector('[data-testid=btn-open-forge]') && /爐火費 3 兩/.test(document.querySelector('[data-testid=btn-open-forge]').getAttribute('data-hov')))) // UI-D：環上的鈕只寫「鍛爐」，爐火費在 hover 那行);
  await shot(page, 'devcraft2-04-smith-strip.png');
  // 5. 鍛爐：照圖樣
  await ui(() => { const G = window.SHL, S = G.state; T.town('dy_smith'); T.add([['ore_fe', 5], ['ore_xs', 2], ['bog_iron', 2], ['wood_hard', 1], ['sinew', 1], ['veg_oil', 1], ['beast_blood', 1], ['snow_water', 1]]); G.Craft.knownList('duan').push('p_saber', 'p_mail'); G.Craft.pick('duan', 'p_mail'); G.openCraft('duan'); });
  const f5 = await page.evaluate(() => ({ prev: document.querySelector('.cpan[data-sk=duan] [data-testid=fpreview]').textContent, pick: document.querySelector('[data-testid=frec-p_mail]').className, learn: document.querySelectorAll('[data-testid^=flearn-]').length }));
  check('畫面：鍛爐照圖樣——選了鐵甲、預覽「成品：鐵甲」、軍械坊列出可學的良樣', /成品：鐵甲/.test(f5.prev) && /on/.test(f5.pick) && f5.learn >= 4, f5);
  await shot(page, 'devcraft2-05-forge-pattern.png');
  // 6. 鍛爐：自由打
  await ui(() => { const G = window.SHL, S = G.state; T.town('hy_smith'); T.add([['bog_iron', 3], ['ore_fe', 2], ['bone_relic', 1], ['beast_blood', 1]]); G.Craft.pick('duan', ''); G.Craft.add('duan', 'bog_iron', 3); G.Craft.add('duan', 'ore_fe', 1); G.Craft.setLead('duan', 'beast_blood'); G.openCraft('duan'); });
  const f6 = await page.evaluate(() => ({ prev: document.querySelector('.cpan[data-sk=duan] [data-testid=fpreview]').textContent, est: document.querySelector('.cpan[data-sk=duan] [data-testid=fest]').textContent, free: document.querySelector('[data-testid=fpick-free]').className }));
  check('畫面：鍛爐自由打——「自由打」亮著、預覽寫看主性決定胚型、預計鋒為主', /自由打/.test(f6.prev) && /on/.test(f6.free) && /鋒為主/.test(f6.est), f6);
  await shot(page, 'devcraft2-06-forge-free.png');
  // 7. 打出良品的裝備說明（行囊提示卡）
  await ui(() => { const G = window.SHL, S = G.state; T.town('hy_smith'); G._debug.craftForce({ grade: 0.99, up: 0.99, ruin: 0.99, all: 0.5, affn: 0.99 }); T.make('duan', [['ore_fe', 2, 'blue'], ['bog_iron', 3]], 'snow_water', 'xi', 'p_blade_short'); G.setTab(null); });
  const ei = await page.evaluate(() => window.SHL.state.pack.findIndex((x) => x && x.k === 'eq' && x.eq.forged));
  await page.hover('[data-testid=pack-' + ei + ']');
  await page.waitForTimeout(150);
  const tip = await page.evaluate(() => document.getElementById('tip').textContent);
  check('畫面：自己打的良品短刃——提示卡寫良品、詞綴、自己打的（短刃圖樣）、比店裡的短刃傷害多多少', /良品/.test(tip) && /自己打的（短刃圖樣）/.test(tip) && /比店裡的短刃：傷害 5–8→/.test(tip), tip);
  await shot(page, 'devcraft2-07-eq-blue-tip.png');
  // 8. 食單
  await ui(() => { const G = window.SHL, S = G.state; T.town('hy_inn'); T.make('peng', [['ginger', 2]], 'none', 'zhu'); T.make('peng', [['river_fish', 2]], 'jiang', 'kao'); G.setJournalTab('dex_peng'); G.setOverlay('journal'); });
  const d8 = await page.evaluate(() => ({ tab: document.querySelector('[data-testid=jtab-dex_peng]').textContent, recs: document.querySelectorAll('[data-testid^=dex-rec-]').length, mats: document.querySelectorAll('[data-testid^=dex-mat-]').length }));
  check('畫面：記事的「食單」——13 種材料（DEV-WILD-a 多 3 種）、6 張食譜', /^食單/.test(d8.tab) && d8.recs === 6 && d8.mats === 13, d8);
  await shot(page, 'devcraft2-08-dex-food.png');
  // 9. 兵譜
  await ui(() => { const G = window.SHL, S = G.state; T.town('hy_smith'); T.make('duan', [['ore_fe', 2]], 'water', 'xi', 'p_blade_short'); T.make('duan', [['bog_iron', 5]], 'water', 'xi', ''); G.setJournalTab('dex_duan'); G.setOverlay('journal'); });
  const d9 = await page.evaluate(() => ({ tab: document.querySelector('[data-testid=jtab-dex_duan]').textContent, recs: document.querySelectorAll('[data-testid^=dex-rec-]').length, made: document.querySelector('[data-testid=dex-made]').textContent }));
  check('畫面：記事的「兵譜」——列出全部圖樣（含秘樣、古樣）、打過的成品', /^兵譜/.test(d9.tab) && d9.recs === 20 && /短刃/.test(d9.made) && /長刀/.test(d9.made), d9);
  await shot(page, 'devcraft2-09-dex-forge.png');

  check('console 0 error', consoleErrors.length === 0, consoleErrors.slice(0, 5));
  await browser.close(); srv.close();
  const pass = results.filter((r) => r.ok).length;
  console.log('\n結果：' + pass + '/' + results.length + ' PASS' + (pass === results.length ? '' : '，' + (results.length - pass) + ' FAIL'));
  process.exit(pass === results.length ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(2); });
