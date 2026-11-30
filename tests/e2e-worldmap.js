/* 《山海錄》世界地圖 — DEV-MAP2「一張連續縮放的地圖」驗收（Node + Playwright，headless Chromium）
 * 用法：node tests/e2e-worldmap.js [--shots]
 *   --shots  另存 1280×720 實機截圖（deviceScaleFactor 1）至 docs/evidence/shots-worldmap2-1129/（可用 SHOTS_DIR 覆寫）
 * 製作人原話（驗收標準）：「我不用一直點其他區域、一層一層點進去才能前往。比較像是拉遠收攏，我拉近放大，點了可以過去。」
 * 涵蓋：沒有分頁／麵包屑／頁框；滾輪以游標為中心縮放、拖曳平移、＋／－／回到我這裡／看全大陸、鍵盤；
 *       打開地圖的預設視野（對準此地、15 點都點得到）；聚合與散開；任何看得到的倍率都能直接設目的地並趕路；
 *       開放亮、未開放暗（取樣瓦片像素）；路只畫能走的路（官道與野徑都是實線、官道較粗）、路線依風險上色；
 *       勢力範圍圖層開關；資訊分級與名字不重疊（9 個倍率 × 4 個位置的版面檢查）；addPointSource；斷路；
 *       縮放過程沒有超過 50ms 的長幀；瓦片快取上限；季節換色；勢力總覽 65 個照舊；舊存檔的 mapView 讀得回來；console 0 error。
 * DEV-10／10b 的分頁斷言（三層切換、麵包屑、頁框、38 頁）隨分頁一起移除，改成上面的連續地圖斷言。
 */
'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const ROOT = path.resolve(__dirname, '..');
const SHOTS = process.env.SHOTS_DIR ? path.resolve(ROOT, process.env.SHOTS_DIR) : path.join(ROOT, 'docs/evidence/shots-worldmap2-1129');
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
async function shot(page, name) {
  if (!WANT_SHOTS) return;
  fs.mkdirSync(SHOTS, { recursive: true });
  await page.mouse.move(1270, 715);
  await page.screenshot({ path: path.join(SHOTS, name), clip: { x: 0, y: 0, width: 1280, height: 720 } });
  console.log('SHOT  ' + path.relative(ROOT, path.join(SHOTS, name)));
}
// 文字不重疊、不溢出中欄（同 tests/e2e.js 的稽核做法，只看中欄）
async function audit(page, label) {
  const r = await page.evaluate(() => {
    const out = { overlaps: [], escapes: [], n: 0 };
    const col = document.getElementById('col-center').getBoundingClientRect();
    const texts = [];
    const walker = document.createTreeWalker(document.getElementById('col-center'), NodeFilter.SHOW_TEXT);
    let n;
    while ((n = walker.nextNode())) {
      if (!n.nodeValue.trim()) continue;
      const el = n.parentElement; const cs = getComputedStyle(el);
      if (cs.visibility === 'hidden' || cs.display === 'none' || el.closest('[style*="display:none"], [style*="display: none"]') || el.closest('svg') || el.closest('.logbox')) continue;   // 日誌框不屬地圖（長句與版本標記的重疊是既有行為）
      let hidden = false; for (let e = el; e; e = e.parentElement) if (getComputedStyle(e).display === 'none') { hidden = true; break; }
      if (hidden) continue;
      const rg = document.createRange(); rg.selectNodeContents(n);
      Array.from(rg.getClientRects()).filter((q) => q.width > 0.5 && q.height > 0.5).forEach((q) => {
        if (q.left < col.left - 0.5 || q.right > col.right + 0.5 || q.top < col.top - 0.5 || q.bottom > col.bottom + 0.5) out.escapes.push(n.nodeValue.trim().slice(0, 12));
        texts.push({ el, t: n.nodeValue.trim().slice(0, 12), r: q });
      });
    }
    for (let i = 0; i < texts.length; i++) for (let j = i + 1; j < texts.length; j++) {
      const a = texts[i], b = texts[j]; if (a.el === b.el) continue;
      const w = Math.min(a.r.right, b.r.right) - Math.max(a.r.left, b.r.left), h = Math.min(a.r.bottom, b.r.bottom) - Math.max(a.r.top, b.r.top);
      if (w > 2 && h > 2 && w * h > 4) out.overlaps.push([a.t, b.t]);
    }
    out.n = texts.length;
    return out;
  });
  check('[' + label + '] 中欄文字無重疊（' + r.n + ' 段）、無溢出', r.overlaps.length === 0 && r.escapes.length === 0, { overlaps: r.overlaps.slice(0, 4), escapes: r.escapes.slice(0, 4) });
}
const st = (page) => page.evaluate(() => JSON.parse(JSON.stringify(window.SHL.state)));
const click = (page, tid) => page.click('[data-testid="' + tid + '"]');
const has = async (page, tid) => !!(await page.$('[data-testid="' + tid + '"]'));
// 趕路途中的事件、遭遇：事件選離開類選項，戰鬥直接用除錯擊倒（本檔不驗戰鬥）
async function settle(page) {
  for (let i = 0; i < 12; i++) {
    const s = await page.evaluate(() => ({ scene: window.SHL.state.scene, ev: window.SHL.state.event && { result: !!window.SHL.state.event.result } }));
    if (s.scene === 'event') {
      if (s.ev.result) { await click(page, 'btn-ev-done'); continue; }
      const prefer = ['leave', 'detour', 'study', 'pay', 'pick', 'dig', 'drop', 'fight', 'hunt', 'talk', 'r_leave', 'r_leave2', 'r_sneak', 'r_fight', 'r_boss', 'r_hunt', 'r_strike'];
      const opts = await page.evaluate(() => Array.from(document.querySelectorAll('[data-testid^=ev-]')).map((e) => e.getAttribute('data-testid').slice(3)));
      const pick = prefer.find((p) => opts.includes(p)) || opts[0];
      await click(page, 'ev-' + pick); continue;
    }
    if (s.scene === 'combat') { await page.evaluate(() => { const G = window.SHL; G.state.combat.enemies.forEach((e) => { if (e.hp > 0) G._debug.killEnemy(e); }); G._debug.victory(); G._k.emit(); }); continue; } // 整合 DEV-DYN：除錯擊倒不會自己重畫，補一次 emit
    if (s.scene === 'loot') { await click(page, 'btn-loot-done'); continue; }
    return s.scene;
  }
  return (await st(page)).scene;
}
// 藍圖的人名都是設計代號，遊戲內不得出現（藍圖檔頭、11.7.2）。抽查第 3–5 節出現的代號
const DESIGN_NAMES = ['秦守拙', '顧長風', '霍青', '韓厲', '晏星河', '錢四海', '賈掌櫃', '馬六', '青羽', '虞九淵', '崔一諾', '瘸七', '公輸衡', '明夷', '阿芷', '閻千重', '金嫂', '白承岳', '朱凝霜', '冉玄策', '葉蒼梧', '赤嬰', '禺姜', '虔叟', '趙千里', '破碗翁', '鄧三刀', '孟杏', '洪山', '殮公', '羿清和', '肱七巧', '三身子', '鱗山君', '絳雲', '雷禿子', '獨眼牛', '秤砣', '老蓑', '土爺', '阿柳', '老麻', '老熊', '缺耳', '胡九', '焦眉', '冰叔', '寒衣', '老桑', '粥婆', '阿雙', '莫遠', '銀針', '空兒', '賴三', '硝皮劉', '柳三娘', '老葛', '鐵嘴', '駝背張', '丁老七', '周里正', '啞伯', '烏婆', '殃婆', '青娘', '紫蛉', '祠婆'];   // 「赤鴉」同時是地名赤鴉哨（藍圖拍板第 46 項保留），不列入
// 既有 5 個勢力（data.js FACTIONS，本包前的 main 840e65c）：聲望門檻與文字都不能變
const FACTIONS_BEFORE = '{"dawn":{"name":"破曉軍團","g":"曉","ic":"f_dawn","desc":"冒險者、傭兵與亡國殘兵的聯合武裝，在各地建據點護民。","how":"完成委託、擊退獸潮、清空地城、上繳軍牌、資助巡邏","perks":[[10,"校場肯教〈破陣〉"],[20,"委託報酬 +15%"]]},"star":{"name":"天星商會","g":"星","ic":"f_star","desc":"天裂前就幾乎壟斷大陸經濟的金融帝國，災變後仍有辦法把貨運到。","how":"在天星商號與行商買賣、完成送貨、付費鑑定","perks":[[10,"商號九五折"],[25,"可買精工大囊、鑑定半價"]]},"crow":{"name":"鴉衛","g":"鴉","ic":"f_crow","desc":"人數極少的情報組織，專門調查天裂之後的異象。","how":"向鴉首回報見聞、查證傳聞","perks":[[6,"鴉首肯替你辨傳聞"],[14,"傳授〈鴉影〉"]]},"warlord":{"name":"鎮西將軍府","g":"將","reveal":"c_warlord","desc":"當年護民的人，三年後在官道上收稅。灰窯原名義上歸他們管。","how":"（下一版開放）","perks":[]},"cult":{"name":"拜裂教","g":"裂","reveal":"c_cult","desc":"他們拜的不是神，是裂口。沉淵祭窟的供桌是新的。","how":"（下一版開放）","perks":[]}}';
// DEV-NODE（SPEC-NODE 3.6）：地點名單改由 D.NODES 讀（手畫的 15 個＝kind 不是 site；地點模板開的新地點拉到最近一階才出現，另在 e2e-devnode 驗）
let TRAVEL_IDS = [];
// DEV-REGION2：畫面上第二區主節點的獨立圖示數（灰窯原的計數扣掉它們）
const regNodes = (page) => page.evaluate(() => Array.from(document.querySelectorAll('.wmap .mnode')).filter((e) => (window.SHL_DATA.NODES[e.getAttribute('data-v')] || {}).reg).length);

// ---- DEV-MAP2 用的小工具 ----
const view = (page) => page.evaluate(() => window.SHL_WMAP.view());
// 等飛行停下、瓦片畫完
async function idle(page, max) {
  for (let i = 0; i < (max || 400); i++) {
    const q = await page.evaluate(() => ({ a: window.SHL_WMAP.view().anim, q: window.SHL_WORLDMAP.tileStats().queue }));
    if (!q.a && !q.q) return true;
    await page.waitForTimeout(50);
  }
  return false;
}
async function still(page) { for (let i = 0; i < 100; i++) { if (!(await view(page)).anim) return; await page.waitForTimeout(30); } }
const setView = (page, cx, cy, z) => page.evaluate((v) => window.SHL_WMAP.setView(v, 0), { cx, cy, z });
const mapBox = (page) => page.evaluate(() => { const r = document.querySelector('.wmap').getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height }; });
// 元素中心點上最上層的是不是它自己（點得到）
const clickable = (page, ids) => page.evaluate((ids) => ids.map((id) => { const e = document.querySelector('[data-testid=node-' + id + ']'); if (!e) return [id, false, 'none']; const r = e.getBoundingClientRect(); const t = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); const m = document.querySelector('.wmap').getBoundingClientRect(); return [id, !!t && t.closest('[data-testid=node-' + id + ']') === e && r.left >= m.left && r.right <= m.right && r.top >= m.top && r.bottom <= m.bottom, t ? t.className : '']; }), ids);
// 版面檢查：所有看得到的字框（地點名、此地／目的地、聚合標記、地名、區名、名牌、勢力名、路線提示、斷路）兩兩不重疊，也不蓋住可前往地點的圖示
const layoutCheck = (page) => page.evaluate(() => {
  const vis = (e) => { for (let x = e; x; x = x.parentElement) { const c = getComputedStyle(x); if (c.visibility === 'hidden' || c.display === 'none') return false; } return true; };
  const R = (e) => { const r = e.getBoundingClientRect(); return { e, t: e.textContent.trim().slice(0, 8), l: r.left, r: r.right, u: r.top, d: r.bottom }; };
  const m = document.querySelector('.wmap').getBoundingClientRect();
  // 字框：跟著地圖走的字（不能互相重疊、不能蓋可前往圖示、不能出框）；工具列、圖例、資訊卡是固定的介面（字不能壓到它們；圖示被它們蓋住不算，拖一下就出來）
  const labels = Array.from(document.querySelectorAll('.wmap .mlabel, .wmap .here, .wmap .wlbl, .wmap .wtitle, .wmap .tipbubble, .wmap .cchip, .wmap .wclu, .wmap .wfac, .wmap .wbrk')).filter(vis).map(R);
  const chrome = Array.from(document.querySelectorAll('.wmap .wm-ctl button, .wmap .wleg, .wmap .wcard')).filter(vis).map(R);
  const icons = Array.from(document.querySelectorAll('.wmap .mnode')).filter(vis).map(R);
  const ov = (a, b) => Math.min(a.r, b.r) - Math.max(a.l, b.l) > 1 && Math.min(a.d, b.d) - Math.max(a.u, b.u) > 1;
  const bad = [], out = [];
  for (let i = 0; i < labels.length; i++) {
    const a = labels[i];
    if (a.l < m.left - 0.5 || a.r > m.right + 0.5 || a.u < m.top - 0.5 || a.d > m.bottom + 0.5) out.push(a.t);
    for (let j = i + 1; j < labels.length; j++) if (!a.e.contains(labels[j].e) && !labels[j].e.contains(a.e) && ov(a, labels[j])) bad.push([a.t, labels[j].t]);
    chrome.forEach((c) => { if (ov(a, c)) bad.push([a.t, '介面:' + c.t]); });
    icons.forEach((c) => { if (ov(a, c)) bad.push([a.t, '圖示:' + c.e.getAttribute('data-testid')]); });
  }
  for (let i = 0; i < icons.length; i++) for (let j = i + 1; j < icons.length; j++) if (ov(icons[i], icons[j])) bad.push(['圖示:' + icons[i].e.getAttribute('data-testid'), '圖示:' + icons[j].e.getAttribute('data-testid')]);
  return { n: labels.length, bad, out };
});
// 某倍率下畫面上「只能看的點」的類型、常駐名字數
const tierInfo = (page) => page.evaluate(() => {
  const WO = window.SHL_WORLD, types = {};
  document.querySelectorAll('.wmap .wpt[data-testid^=wpt-]').forEach((e) => { const p = WO.POINTS[e.getAttribute('data-v')]; if (p) types[p.type] = (types[p.type] || 0) + 1; });
  return { types, names: document.querySelectorAll('.wmap .wlbl').length, nodes: document.querySelectorAll('.wmap .mnode').length, clus: Array.from(document.querySelectorAll('.wmap .wclu:not(.dim)')).map((e) => e.textContent.trim()), chips: document.querySelectorAll('.wmap .cchip').length, titles: Array.from(document.querySelectorAll('.wmap .wtitle')).map((e) => e.textContent) };
});
const PT_TIER = { 大城: 0, 城: 0, 總壇: 0, 鎮: 1, 關口: 1, 渡口: 1, 裂口: 1, 驛站: 1 };
const TIER_Z = [4, 8, 16];
// 在頁面裡量長幀：開始記錄 → 做事 → 停止，回傳最長一幀（ms）與幀數
const frameStart = (page) => page.evaluate(() => { window.__fr = { ts: [], on: true }; const f = (t) => { if (!window.__fr.on) return; window.__fr.ts.push(t); requestAnimationFrame(f); }; requestAnimationFrame(f); });
const frameStop = (page) => page.evaluate(() => { window.__fr.on = false; const t = window.__fr.ts, d = []; for (let i = 1; i < t.length; i++) d.push(t[i] - t[i - 1]); d.sort((a, b) => b - a); return { n: t.length, max: Math.round((d[0] || 0) * 10) / 10, top3: d.slice(0, 3).map((x) => Math.round(x)), long: d.filter((x) => x > 50).length }; });

(async () => {
  const srv = await serve();
  const base = 'http://127.0.0.1:' + srv.address().port + '/';
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  const consoleErrors = [];
  page.on('console', (m) => { if (m.type() === 'error') consoleErrors.push(m.text()); });
  page.on('pageerror', (e) => consoleErrors.push('pageerror: ' + e.message));
  page.on('requestfailed', (r) => consoleErrors.push('requestfailed: ' + r.url()));
  const perf = {};

  // ===== 0. 資料（地理資料不動） =====
  await page.goto(base + 'index.html?seed=' + SEED + '&fresh=1&origin=drifter&fx=0&art=0');   // DEV-ART2-b：這套驗像素地圖（瓦片、計時、版面）；水墨畫面在 e2e-devart2b
  await page.waitForSelector('[data-testid=town]');
  const data = await page.evaluate(() => {
    const WD = window.SHL_WORLD_DATA, WO = window.SHL_WORLD, D = window.SHL_DATA;
    return {
      points: WD.points.length, z1: WD.z1.length, z2: WD.z2.length, slots: Object.values(WD.slots).reduce((a, v) => a + v.length, 0),
      gen: /產生檔，不要手改/.test(WD.note),
      travel: Object.keys(D.NODES).filter((id) => D.NODES[id].kind !== 'site' && !D.NODES[id].reg), // DEV-REGION2：第二區的主節點另在 e2e-devregion2 驗
      alias: Object.keys(D.NODES).map((id) => [id, D.NODES[id].pt, WO.POINTS[D.NODES[id].pt] && WO.POINTS[D.NODES[id].pt].x === D.NODES[id].x && WO.POINTS[D.NODES[id].pt].y === D.NODES[id].y]),
      text: JSON.stringify(WD) + JSON.stringify(WO.FACTIONS),
      tiers: window.SHL_WORLDMAP.TIERS, ladder: window.SHL_WMAP.ladder, tmax: window.SHL_WORLDMAP.TMAX,
      open: Object.keys(D.NODES).every((id) => WO.isOpen(D.NODES[id].x, D.NODES[id].y)),
    };
  });
  check('產生檔 js/world_data.js 照舊：358 點、動態空位 238 格（地理資料不動）', data.points === 358 && data.z1 === 9 && data.z2 === 27 && data.slots === 238 && data.gen, { points: data.points, slots: data.slots });
  TRAVEL_IDS = data.travel;
  check('15 個既有點：程式 id 不變，清單編號當別名 pt，座標＝points_v1（Z0 原生）（新地點同樣照點位座標）', TRAVEL_IDS.length === 15 && data.alias.every((a) => a[1] && a[2]), data.alias.filter((a) => !a[2]));
  check('已定用詞：資料裡沒有「血霧」（一律紅霧）、沒有「中高」', !data.text.includes('血霧') && !data.text.includes('中高') && data.text.includes('紅霧'));
  const leaked = DESIGN_NAMES.filter((n) => data.text.includes(n));
  check('藍圖設計代號人名不進遊戲資料（抽查 ' + DESIGN_NAMES.length + ' 個）', leaked.length === 0, leaked);
  check('倍率階梯 2–32（全大陸到比舊地方頁再近一點），每一階對應一組瓦片；瓦片快取有上限', data.ladder.join() === '2,3,4,6,8,12,16,24,32' && data.tiers.map((t) => t * 2).join() === data.ladder.join() && data.tmax > 0 && data.tmax <= 240, data);
  check('可前往的範圍＝灰窯原：15 個可前往地點都在裡面', data.open);

  // ===== 1. 打開地圖：預設視野對準此地、15 個點都點得到 =====
  // 城裡閒置時會先把「打開地圖的預設視野」畫起來（不在載入時同步畫）
  await page.waitForTimeout(1500);
  const pre = await page.evaluate(() => window.SHL_WORLDMAP.tileStats());
  check('閒置預畫：城裡閒置時已先畫好打開地圖要用的瓦片（' + pre.cached + ' 張）', pre.cached > 0, pre);
  const t0 = Date.now();
  await page.evaluate(() => window.SHL.toMap());
  await page.waitForSelector('[data-testid=worldmap]');
  perf.openMs = Date.now() - t0;
  const tt = Date.now(); await idle(page); perf.tilesMs = Date.now() - tt;
  const v0 = await view(page);
  const map0 = await page.evaluate(() => ({ crumb: !!document.querySelector('[data-testid=map-crumb], .wcrumb, .wfr, [data-testid=btn-up]'), page: document.querySelector('.wmap').getAttribute('data-page'), bg: getComputedStyle(document.querySelector('.wmap')).backgroundImage.startsWith('url'), tiles: document.querySelectorAll('.wmap canvas.wtile').length, nodes: document.querySelectorAll('.mnode').length }));
  check('沒有分頁、麵包屑、頁框、返回上一層', !map0.crumb);
  check('打開地圖：預設視野倍率 16、對準灰窯原（data-page 仍是 HY）、底圖由瓦片拼成', v0.z === 16 && map0.page === 'HY' && map0.bg && map0.tiles >= 2, { v0, map0 });
  check('打開地圖到可以操作 < 500ms（標記同步畫出，瓦片之後補）：' + perf.openMs + 'ms；預設視野瓦片補齊 ' + perf.tilesMs + 'ms', perf.openMs < 500 && perf.tilesMs < 4000, perf);
  const c13 = await clickable(page, TRAVEL_IDS.filter((x) => x !== 'yachao' && x !== 'guzhong'));
  check('預設視野：13 個已知地點都是獨立大圖示、在畫面內、點得到（沒有被字或別的東西蓋住）', map0.nodes === 13 && c13.every((x) => x[1]) && !(await has(page, 'node-yachao')) && !(await has(page, 'node-guzhong')), c13.filter((x) => !x[1]));
  const lay0 = await layoutCheck(page);
  check('預設視野：字框兩兩不重疊、不蓋圖示、不出框（' + lay0.n + ' 個）', lay0.n >= 15 && !lay0.bad.length && !lay0.out.length, { bad: lay0.bad.slice(0, 4), out: lay0.out });
  await audit(page, '預設視野');
  const here0 = await page.evaluate(() => { const n = document.querySelector('[data-testid=node-huiyao]'); const h = Array.from(document.querySelectorAll('.wmap .here')).find((e) => e.textContent === '此地'); return { cur: n.classList.contains('cur'), here: !!h }; });
  check('此地：灰窯鎮金框光圈＋「此地」', here0.cur && here0.here, here0);
  await shot(page, 'wm2-05-default.png');

  // ===== 2. 滾輪以游標為中心縮放、按住拖曳平移 =====
  const mb = await mapBox(page);
  const anchor = await page.evaluate(() => { const r = document.querySelector('[data-testid=node-qingwu]').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
  await page.mouse.move(anchor.x, anchor.y);
  await page.mouse.wheel(0, -120);
  await still(page);
  const v1 = await view(page);
  const after = await page.evaluate(() => { const r = document.querySelector('[data-testid=node-qingwu]').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
  check('滾輪往上：拉近一階（16 → 24），游標下的地點（青霧藥林）留在游標下', v1.z === 24 && Math.abs(after.x - anchor.x) <= 3 && Math.abs(after.y - anchor.y) <= 3, { v1, anchor, after });
  await page.mouse.wheel(0, 120); await still(page);
  check('滾輪往下：拉遠一階回到 16', (await view(page)).z === 16);
  // 拖曳：從空地按下拖 160px
  await page.mouse.move(mb.x + 400, mb.y + 520); await page.mouse.down();
  for (let i = 1; i <= 8; i++) await page.mouse.move(mb.x + 400 - i * 20, mb.y + 520 - i * 5);
  await page.mouse.up(); await still(page);
  const v2 = await view(page);
  check('按住拖曳平移：往左拖 160px＝中心往右 10 原生格（倍率 16），不會誤設目的地', Math.abs((v2.cx - v0.cx) * 16 - 160) <= 2 && Math.abs((v2.cy - v0.cy) * 16 - 40) <= 2 && (await st(page)).dest === null, { v0, v2 });
  // 拖曳時放開在地點上：不算點擊
  const yz = await page.evaluate(() => { const r = document.querySelector('[data-testid=node-yizhan]').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
  await page.mouse.move(yz.x + 60, yz.y + 30); await page.mouse.down(); await page.mouse.move(yz.x + 30, yz.y + 15); await page.mouse.move(yz.x, yz.y); await page.mouse.up(); await still(page);
  check('拖曳結束時游標剛好在地點上：不會被當成點擊（不設目的地）', (await st(page)).dest === null);

  // ===== 3. 按鈕與鍵盤 =====
  await click(page, 'btn-region'); await still(page);
  const vh = await view(page);
  check('「回到我這裡」：回到預設視野（對準此地、倍率 16）', vh.z === 16 && Math.abs(vh.cx - v0.cx) < 0.2 && Math.abs(vh.cy - v0.cy) < 0.2, vh);
  await click(page, 'btn-zoom-in'); await still(page);
  const zi = (await view(page)).z;
  await click(page, 'btn-zoom-out'); await still(page);
  const zo = (await view(page)).z;
  check('畫面上的「＋」「－」：一次一階（16 → 24 → 16）', zi === 24 && zo === 16, { zi, zo });
  await page.mouse.move(mb.x + 400, mb.y + 300);
  await page.keyboard.press('Minus'); await still(page);
  const k1 = (await view(page)).z;
  await page.keyboard.press('Equal'); await still(page);
  const k2 = (await view(page)).z;
  await page.keyboard.press('ArrowRight'); await still(page);
  const k3 = await view(page);
  await page.keyboard.press('ArrowDown'); await still(page);
  const k4 = await view(page);
  await page.keyboard.press('Home'); await still(page);
  const k5 = await view(page);
  check('鍵盤：－／＋ 縮放、方向鍵平移、Home 回到此地', k1 === 12 && k2 === 16 && k3.cx > vh.cx + 5 && k4.cy > k3.cy + 3 && k5.z === 16 && Math.abs(k5.cx - v0.cx) < 0.2, { k1, k2, k3, k4, k5 });
  await click(page, 'btn-continent'); await still(page);
  const vc = await view(page);
  const cont = await tierInfo(page);
  check('「看全大陸」：倍率 2、整個大陸一張圖；七大區名牌、此地', vc.z === 2 && (await has(page, 'continent')) && cont.chips === 7 && !!(await page.$('.chere')), { vc, chips: cont.chips });
  const chipTxt = await page.evaluate(() => Array.from(document.querySelectorAll('.cchip')).map((e) => e.textContent));
  check('最遠倍率：未開放的大區名牌寫「尚未開放」（中山「只能遠望」、大荒「禁地」）、西山寫灰窯原可去', chipTxt.filter((t) => /尚未開放/.test(t)).length === 4 && chipTxt.some((t) => /中山只能遠望/.test(t)) && chipTxt.some((t) => /西山.*灰窯原.*可去/.test(t)) /* DEV-REGION2：西山名牌改成「灰窯原、鎮西可去」 */, chipTxt);
  check('最遠倍率：只有大區名、可前往的區域（聚合「灰窯原 13」）與此地；沒有小點', cont.clus.length === 1 && /^13\s*灰窯原$/.test(cont.clus[0]) && cont.nodes === (await regNodes(page)) /* DEV-REGION2：第二區兩個主節點各自一顆 */ && Object.keys(cont.types).length === 0 && cont.names === 0, cont);
  const layc = await layoutCheck(page);
  check('全大陸：字框不重疊、不出框', !layc.bad.length && !layc.out.length, layc);
  await audit(page, '全大陸');
  await shot(page, 'wm2-01-continent.png');

  // ===== 4. 拉遠收攏、拉近散開 =====
  await page.click('.wclu');
  await still(page);
  const vs = await view(page), sp = await tierInfo(page);
  check('點聚合標記＝平順拉近到那一群全部散開（不是換頁）：13 個都成獨立圖示、沒有聚合', vs.z > 2 && sp.nodes - (await regNodes(page)) === 13 && sp.clus.length === 0, { vs, sp: { nodes: sp.nodes, clus: sp.clus } });
  await setView(page, 110, 120, 4); await idle(page);
  const x4 = await tierInfo(page);
  const sum4 = x4.nodes + x4.clus.reduce((a, t) => a + parseInt(t, 10), 0) - (await regNodes(page)); // DEV-REGION2：第二區的點另算
  check('中倍率（4）：擠在一起的地點合成聚合標記（數字＋區名），聚合＋獨立＝13', x4.clus.length >= 1 && sum4 === 13 && x4.clus.every((t) => /^\d+\s*\S+/.test(t)), x4.clus);
  await shot(page, 'wm2-02-xishan.png');
  await shot(page, 'wm2-06-cluster.png');
  // 資訊分級與名字不重疊：每一階都檢查
  const tierBad = [], layBad = [];
  for (const z of [2, 3, 4, 6, 8, 12, 16, 24, 32]) {
    for (const [cx, cy] of [[160, 146], [110, 120], [250, 90], [210, 200]]) {
      await setView(page, cx, cy, z); await still(page);
      const ti = await tierInfo(page);
      Object.keys(ti.types).forEach((t) => { const tr = PT_TIER[t] === undefined ? 2 : PT_TIER[t]; if (z < TIER_Z[tr]) tierBad.push([z, t]); });
      const cap = { 2: 0, 3: 0, 4: 8, 6: 10, 8: 12, 12: 12, 16: 14, 24: 16, 32: 18 }[z];
      if (ti.names > cap) tierBad.push([z, 'names ' + ti.names]);
      const L = await layoutCheck(page);
      if (L.bad.length || L.out.length) layBad.push([z, cx, cy, L.bad.slice(0, 2), L.out.slice(0, 2)]);
    }
  }
  check('資訊分級跟著倍率：大城／城／總壇 ≥4、鎮／關口／渡口／裂口／驛站 ≥8、村／地標／野外等 ≥16；常駐名字有上限', tierBad.length === 0, tierBad.slice(0, 6));
  check('9 個倍率 × 4 個位置：字框兩兩不重疊、不蓋可前往圖示、不出框', layBad.length === 0, layBad.slice(0, 3));
  await setView(page, 175, 141, 32); await idle(page);
  const near = await tierInfo(page);
  check('最近倍率（32）：村、地標、野外這些小點出現了（小而淡）', Object.keys(near.types).some((t) => PT_TIER[t] === undefined), near.types);
  await audit(page, '倍率 32');

  // ===== 5. 任何看得到的倍率都能直接設目的地、趕路 =====
  await page.evaluate(() => { const S = window.SHL.state; S.known.yachao = true; S.known.guzhong = true; S.food = 95; S.fat = 0; window.SHL.toMap(); });
  await idle(page);
  const c15 = await clickable(page, TRAVEL_IDS);
  check('預設視野：15 個（含探到的鴉巢、無名古塚）都是獨立圖示、點得到', c15.every((x) => x[1]), c15.filter((x) => !x[1]));
  const lay15 = await layoutCheck(page);
  check('預設視野（15 點）：字框不重疊、不蓋圖示、圖示彼此不疊', !lay15.bad.length && !lay15.out.length, lay15.bad.slice(0, 4));
  const direct = [];
  for (const [z, id, cx, cy] of [[6, 'liekou', 160, 146], [8, 'yizhan', 160, 146], [12, 'fuzhao', 170, 146], [24, 'chishi', 157, 151], [32, 'jiku', 182, 144]]) {
    await page.evaluate(() => { window.SHL.state.dest = null; });
    await setView(page, cx, cy, z); await still(page);
    const ok0 = await has(page, 'node-' + id);
    if (ok0) await click(page, 'node-' + id);
    direct.push([z, id, ok0 && (await st(page)).dest === id && (await has(page, 'route-tip'))]);
  }
  check('倍率 6／8／12／24／32 上直接點看得到的地點＝設為目的地（路程提示出現）', direct.every((d) => d[2]), direct);
  await click(page, 'btn-travel'); await settle(page);
  check('倍率 32 上設的目的地照常趕路抵達（沉淵祭窟）', (await st(page)).loc === 'jiku');
  const arrived = [];
  for (const id of ['yizhan', 'duyin', 'poxiao', 'guyao', 'qingwu', 'kugu', 'shigu', 'liekou', 'chishi', 'chakou', 'yachao', 'huiyao', 'fuzhao', 'jiku', 'guzhong']) {
    await page.evaluate(() => { const S = window.SHL.state; S.food = 95; S.fat = 0; S.hp = window.SHL.maxHp(); window.SHL.toMap(); });
    await click(page, 'node-' + id);
    const ok1 = (await st(page)).dest === id && (await has(page, 'btn-travel'));
    await click(page, 'btn-travel');
    await settle(page);
    arrived.push([id, ok1, (await st(page)).loc === id]);
  }
  check('15 個地點在剛打開的預設視野逐一點選、設為目的地並趕路抵達', arrived.every((a) => a[1] && a[2]), arrived.filter((a) => !a[1] || !a[2]));

  // ===== 6. 一眼看得出哪裡可以去：開放亮、未開放暗 =====
  await page.evaluate(() => { window.SHL.state.loc = 'huiyao'; window.SHL.state.dest = null; window.SHL.toMap(); });
  await setView(page, 199, 140, 2); await idle(page);
  const px = await page.evaluate(() => {
    const WO = window.SHL_WORLD, T = WO.grid('terrain'), acc = { o: [0, 0, 0], c: [0, 0, 0] };
    document.querySelectorAll('.wm-tier[data-tier="1"] canvas.wtile').forEach((cv) => {
      const [tx, ty] = cv.getAttribute('data-k').split(',').map(Number), d = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data;
      for (let v = 0; v < cv.height; v += 2) for (let u = 0; u < cv.width; u += 2) {
        const X = tx * 168 + u, Y = ty * 168 + v; if (X >= 398 || Y >= 280) continue;
        const k = T[Y * 398 + X]; if (k === 0 || k === 1) continue;            // 只比陸地
        const near = [[-3, 0], [3, 0], [0, -3], [0, 3]].some(([a, b]) => WO.isOpen(X + a, Y + b) !== WO.isOpen(X, Y)); if (near) continue;   // 交界帶不算
        const i = (v * cv.width + u) * 4, r = d[i], g = d[i + 1], b = d[i + 2], l = 0.3 * r + 0.59 * g + 0.11 * b, mx = Math.max(r, g, b), mn = Math.min(r, g, b);
        const rg = WO.grid('regions')[Y * 398 + X]; if (rg !== WO.OPEN_REGION && WO.isOpen(X, Y)) continue; /* DEV-REGION2：亮暗比只比灰窯原（瘴澤本來就暗） */ const a = WO.isOpen(X, Y) ? acc.o : acc.c; a[0] += l; a[1] += mx ? (mx - mn) / mx : 0; a[2]++;
      }
    });
    return { lumO: acc.o[0] / acc.o[2], lumC: acc.c[0] / acc.c[2], satO: acc.o[1] / acc.o[2], satC: acc.c[1] / acc.c[2], nO: acc.o[2], nC: acc.c[2] };
  });
  check('開放區亮、未開放區暗且降飽和（取樣瓦片像素：亮度比 ≥1.5、飽和度比 ≥1.5）', px.nO > 200 && px.nC > 2000 && px.lumO / px.lumC >= 1.5 && px.satO / px.satC >= 1.5, { lum: (px.lumO / px.lumC).toFixed(2), sat: (px.satO / px.satC).toFixed(2), px });
  // 只能看的點：點了出資訊卡、寫明尚未開放、不能設目的地
  await setView(page, 111, 104, 16); await idle(page); // DEV-NODE：灰礦坡稅卡開成地點了，改用鎮西東口關；DEV-REGION2：東口關也開了，改用鎮西北口關；DEV-REGION2-B：北口關也開了，改用窮奇寨前哨（只能看）
  await page.evaluate(() => { const e = document.querySelector('[data-testid=wpt-ZZ-27]'); if (e) e.scrollIntoView(); });
  const gd = await has(page, 'wpt-ZZ-27');
  if (gd) { await page.hover('[data-testid=wpt-ZZ-27]'); }
  const hov = await page.evaluate(() => { const t = document.querySelector('[data-testid=wpt-ZZ-27] .wtip'); return t ? [getComputedStyle(t).visibility, t.textContent] : null; });
  check('只能看的點（窮奇寨前哨）小而淡，滑過才出名字', gd && !!hov && hov[0] === 'visible' && hov[1] === '窮奇寨前哨', hov);
  await page.mouse.move(mb.x + 790, mb.y + 300);
  if (gd) await click(page, 'wpt-ZZ-27');
  const card = await page.evaluate(() => ({ name: (document.querySelector('[data-testid=wcard-name]') || {}).textContent, status: (document.querySelector('[data-testid=wcard-status]') || {}).textContent, txt: (document.querySelector('[data-testid=wcard]') || {}).textContent || '' }));
  check('點只能看的點出資訊卡：名稱、類型、控制勢力、「尚未開放：不能設為目的地」', card.name === '窮奇寨前哨' && /據點/.test(card.txt) && /控制：/.test(card.txt) && /尚未開放/.test(card.status), card);
  await page.evaluate(() => window.SHL.selectDest('ZZ-27'));
  check('未開放點不能設為目的地（selectDest 也不行）、沒有「前往」', (await st(page)).dest === null && !(await has(page, 'btn-travel')));
  await click(page, 'wpt-ZZ-27');
  check('再點一次收起資訊卡', !(await has(page, 'wcard')));
  // 未開放大區的點：北山
  await setView(page, 212, 40, 8); await idle(page);
  const bs = await page.evaluate(() => { const e = document.querySelector('.wmap .wpt[data-testid^=wpt-BS]'); return e ? e.getAttribute('data-testid') : null; });
  if (bs) await click(page, bs);
  const bsc = await page.evaluate(() => (document.querySelector('[data-testid=wcard-status]') || {}).textContent || '');
  check('未開放大區（北山）的點：資訊卡寫「尚未開放」', !!bs && /尚未開放/.test(bsc), { bs, bsc });
  await audit(page, '北山＋資訊卡');
  await shot(page, 'wm2-09-closed-card.png');
  if (bs) await click(page, bs);
  const dark = await page.evaluate(() => { const WO = window.SHL_WORLD; return WO.PLIST.filter((p) => p.zoom === 'dark').length; });
  await setView(page, 160, 146, 32);
  const darkShown = await page.evaluate(() => { const WO = window.SHL_WORLD; return Array.from(document.querySelectorAll('.wmap .wpt[data-testid^=wpt-]')).filter((e) => { const p = WO.POINTS[e.getAttribute('data-v')]; return p && (p.zoom === 'dark' || p.region === '裂縫外'); }).length; });
  check('暗路點（' + dark + ' 個）與裂縫外預設不顯示', dark === 11 && darkShown === 0);

  // ===== 7. 路：只畫能走的路；選了目的地路線亮起 =====
  // 天候固定晴（大霧時出發條會多一段「大霧可能迷路」的字，那是出發條本身的排版，不在本包）
  await page.evaluate(() => { const S = window.SHL.state; window.SHL._debug.forceWeather('clear'); S.loc = 'huiyao'; S.dest = null; window.SHL.toMap(); });
  await idle(page);
  const rd = await page.evaluate(() => {
    const G = window.SHL, D = window.SHL_DATA;
    const known = D.EDGES.filter((e) => G.known(e.a) && G.known(e.b) && !(e.stub && window.SHL_WMAP.view().z < 32)); // DEV-NODE：末端點的短路跟新地點一起，拉到最近一階才畫
    return { known: known.length, road: known.filter((e) => e.road).length, cores: document.querySelectorAll('.wsvg .wr').length, rd: document.querySelectorAll('.wsvg .wr.rd').length, tr: document.querySelectorAll('.wsvg .wr.tr').length, all: D.EDGES.length, nsvg: document.querySelectorAll('.wsvg').length,
      dash: getComputedStyle(document.querySelector('.wsvg .wr.tr')).strokeDasharray, solid: getComputedStyle(document.querySelector('.wsvg .wr.rd')).strokeDasharray,
      w: [getComputedStyle(document.querySelector('.wsvg .wr.rd')).strokeWidth, getComputedStyle(document.querySelector('.wsvg .wr.tr')).strokeWidth], nse: document.querySelector('.wsvg .wr').getAttribute('vector-effect') };
  });
  check('路只畫可前往地點之間實際能走的路（EDGES，已知 ' + rd.known + ' 條）：官道 ' + rd.rd + ' 條、野徑 ' + rd.tr + ' 條，都是實線（製作人 11-29：不用虛線）', rd.cores === rd.known && rd.rd === rd.road && rd.tr === rd.known - rd.road && rd.solid === 'none' && rd.dash === 'none', rd);
  check('官道比野徑粗、線寬不隨縮放變（non-scaling-stroke）', rd.nse === 'non-scaling-stroke' && parseFloat(rd.w[0]) > parseFloat(rd.w[1]), rd.w);
  await click(page, 'node-chishi');
  const rt = await page.evaluate(() => { const p = window.SHL.travelPreview('chishi'); return { edges: p.edges.length, on: document.querySelectorAll('.wsvg .wr.on').length, arr: document.querySelectorAll('.warr').length, routeOn: document.querySelector('.wsvg').classList.contains('route-on'), dim: getComputedStyle(document.querySelector('.wsvg .wr:not(.on)')).opacity, tip: (document.querySelector('[data-testid=route-tip]') || {}).textContent || '', tier: window.SHL_DATA.TIME.RISK_TIERS.indexOf(p.riskName), cls: Array.from(document.querySelectorAll('.wsvg .wr.on')).map((e) => (e.getAttribute('class').match(/\bt(\d)\b/) || [])[1]), stroke: getComputedStyle(document.querySelector('.wsvg .wr.on')).stroke }; });
  check('路線依風險上色：每段都帶這條路線的風險檔（低 0／中 1／高 2／極高 3），顏色與檔位對應', rt.tier >= 0 && rt.cls.every((c) => +c === rt.tier) && rt.stroke === ['rgb(134, 214, 166)', 'rgb(244, 197, 82)', 'rgb(243, 154, 69)', 'rgb(240, 88, 74)'][rt.tier], { tier: rt.tier, cls: rt.cls, stroke: rt.stroke });
  check('選了目的地：那條路線亮起（每段一個方向箭頭）、其他路退到背景、提示寫路程時數', rt.edges >= 1 && rt.on === rt.edges && rt.arr === rt.edges && rt.routeOn && +rt.dim < 0.6 && /路程 [\d.]+ 小時/.test(rt.tip), rt);
  const layr = await layoutCheck(page);
  check('選了目的地：字框與路線提示不重疊、不蓋圖示', !layr.bad.length && !layr.out.length, layr.bad.slice(0, 4));
  await audit(page, '路線');
  await shot(page, 'wm2-07-route.png');
  await page.evaluate(() => { window.SHL.state.dest = null; window.SHL.toMap(); });

  // ===== 8. 勢力範圍圖層：預設關、打開是淡色塊＋勢力名 =====
  await click(page, 'btn-continent'); await still(page);
  const f0 = await page.evaluate(() => ({ names: document.querySelectorAll('.wfac').length, layer: getComputedStyle(document.querySelector('.wm-facl')).display }));
  check('勢力範圍預設關閉（沒有地盤虛線、沒有勢力名）', f0.names === 0 && f0.layer === 'none', f0);
  await click(page, 'layer-faction'); await idle(page); await page.waitForTimeout(400);
  const f1 = await page.evaluate(() => { const cv = document.querySelector('.wfaccv'); const d = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data; let n = 0, a = 0; for (let i = 3; i < d.length; i += 16) if (d[i]) { n++; a += d[i]; } return { names: Array.from(document.querySelectorAll('.wfac')).map((e) => e.textContent), on: document.querySelector('[data-testid=layer-faction]').classList.contains('on'), filled: n, avgA: Math.round(a / Math.max(1, n)), layer: getComputedStyle(document.querySelector('.wm-facl')).display }; });
  check('打開「勢力範圍」：6 個領土型勢力的淡色塊（半透明）＋勢力名', f1.on && f1.layer !== 'none' && f1.names.length === 6 && f1.filled > 1000 && f1.avgA < 120, f1);
  const layf = await layoutCheck(page);
  check('勢力範圍圖層：勢力名與大區名牌不重疊', !layf.bad.length && !layf.out.length, layf.bad.slice(0, 4));
  await audit(page, '勢力範圍');
  await shot(page, 'wm2-08-faction.png');
  await page.click('.wfac');
  check('點勢力名開勢力資料（勢力總覽展開那一個）', await page.evaluate(() => !!document.querySelector('[data-testid^=fdet-]')));
  await page.evaluate(() => window.SHL.setOverlay('faction'));
  await click(page, 'layer-faction');
  check('再點一次關掉勢力範圍', (await page.$$('.wfac')).length === 0);
  // 總壇（只能看的點）→ 資訊卡 → 勢力資料
  await setView(page, 150, 214, 4); await still(page);
  await click(page, 'wpt-NS-24');
  const sealCard = await page.evaluate(() => ({ name: (document.querySelector('[data-testid=wcard-name]') || {}).textContent, link: !!document.querySelector('[data-testid=wcard] .flink') }));
  if (sealCard.link) await page.click('[data-testid=wcard] .flink');
  check('總壇（焚獄）點了出資訊卡，點控制勢力開勢力資料（九幽殿）', sealCard.name === '焚獄' && (await has(page, 'fdet-jiuyou')), sealCard);
  await page.evaluate(() => window.SHL.setOverlay('faction'));
  await click(page, 'wpt-NS-24');

  // ===== 9. 圖例：一顆小鈕，打開才展開，內容跟著看得到的東西變 =====
  await page.evaluate(() => { try { localStorage.removeItem('shl-wm2-legend'); } catch (e) { /* */ } window.SHL.toMap(); });
  const lg0 = await page.evaluate(() => { const e = document.querySelector('[data-testid=map-legend]'); const r = e.getBoundingClientRect(); return { c: e.classList.contains('wleg-c'), w: r.width, h: r.height }; });
  await click(page, 'map-legend');
  const lg1 = await page.evaluate(() => { const e = document.querySelector('[data-testid=map-legend]'); return { c: e.classList.contains('wleg-c'), t: e.textContent }; });
  await page.evaluate(() => window.SHL_WMAP.setView({ cx: 199, cy: 140, z: 2 }, 0));
  const lg2 = await page.evaluate(() => document.querySelector('[data-testid=map-legend]').textContent);
  check('圖例預設收成小鈕（≤90×30），打開才展開；內容跟著看得到的東西變（全大陸有「聚合」、灰窯原有地點類型）', lg0.c && lg0.w <= 90 && lg0.h <= 30 && !lg1.c && /官道/.test(lg1.t) && /野徑/.test(lg1.t) && /尚未開放/.test(lg1.t) && /聚合/.test(lg2) && lg1.t !== lg2, { lg0, lg1: lg1.t, lg2 });
  await page.click('[data-testid=map-legend] .wlegh');

  // ===== 10. 外部加點：window.SHL_WMAP.addPointSource(fn) =====
  await page.evaluate(() => {
    window.__rmSrc = window.SHL_WMAP.addPointSource(() => [
      { id: 'dyn1', x: 166, y: 150, name: '新坑口', kind: '野外', icon: 'n_mine', state: 'event', travel: 'chishi', tip: '最近有人挖出東西' },
      { id: 'dyn2', x: 166, y: 159, name: '流民營', kind: '聚落', icon: null, state: 'closed', travel: null, tip: '一片破帳篷' },
      { id: 'dyn3', x: 166.7, y: 159.4, name: '流民營・東', kind: '聚落', icon: null, state: 'closed', travel: null, tip: '' },
    ]);
    window.SHL.state.dest = null; window.SHL.toMap();
  });
  const ap0 = await page.evaluate(() => ({ s1: !!document.querySelector('[data-testid=snode-dyn1]') }));
  await setView(page, 199, 140, 2); await still(page);
  const apc = await tierInfo(page);
  await setView(page, 166, 155, 16); await still(page);
  const ap16 = await page.evaluate(() => ({ s1: !!document.querySelector('[data-testid=snode-dyn1]'), clu: Array.from(document.querySelectorAll('.wclu.dim')).map((e) => e.textContent), s2: !!document.querySelector('[data-testid=spt-dyn2]') }));
  await setView(page, 166, 157, 32); await still(page);
  const ap32 = await page.evaluate(() => ({ s2: !!document.querySelector('[data-testid=spt-dyn2]'), s3: !!document.querySelector('[data-testid=spt-dyn3]') }));
  const nKnown = await page.evaluate(() => Object.keys(window.SHL_DATA.NODES).filter((id) => window.SHL.known(id) && window.SHL_DATA.NODES[id].kind !== 'site' && !window.SHL_DATA.NODES[id].reg).length); // DEV-REGION2：第二區不在灰窯原的聚合裡；DEV-NODE：新地點拉到最近一階才出現，全大陸的聚合只算原本的地點
  check('addPointSource：可前往的外部點照常顯示、跟其他地點一起聚合（全大陸「灰窯原 ' + (nKnown + 1) + '」）', ap0.s1 && apc.clus.length === 1 && new RegExp('^' + (nKnown + 1) + '\\s*灰窯原$').test(apc.clus[0]), { ap0, clus: apc.clus });
  check('addPointSource：只能看的外部點照分級出現，擠在一起時聚合成「2 處」、拉近散開', ap16.s1 && ap16.clu.some((t) => /2 處/.test(t)) && !ap16.s2 && ap32.s2 && ap32.s3, { ap16, ap32 });
  await click(page, 'spt-dyn2');
  const apcard = await page.evaluate(() => (document.querySelector('[data-testid=wcard]') || {}).textContent || '');
  check('addPointSource：點只能看的外部點出資訊卡（名字、說明）', /流民營/.test(apcard) && /破帳篷/.test(apcard), apcard);
  await click(page, 'spt-dyn2');
  await setView(page, 166, 150, 16); await still(page);
  await click(page, 'snode-dyn1');
  check('addPointSource：點可前往的外部點＝把它的節點設為目的地（赤石廢礦）', (await st(page)).dest === 'chishi' && (await has(page, 'route-tip')));
  await page.evaluate(() => { window.__rmSrc(); window.SHL.state.dest = null; window.SHL.toMap(); });
  check('addPointSource 回傳的函式可以把來源拿掉', !(await has(page, 'snode-dyn1')));

  // ===== 11. 斷路：颶風過後那條野徑畫成斷開並標「斷」，路線繞開 =====
  const bt = await page.evaluate(() => { const G = window.SHL; for (let d = 1; d < 200; d++) { const t = d * 1440 + 9 * 60; const b = G.blockedEdge(t); if (b) return { t, b }; } return null; });
  if (bt) await page.evaluate((bt) => { const G = window.SHL, S = G.state; S.t = bt.t; S.loc = bt.b.a; S.dest = null; G.toMap(); }, bt);
  await idle(page);
  const brk = bt ? await page.evaluate((bt) => { const G = window.SHL; const e = document.querySelector('[data-testid=road-broken-' + bt.b.key + ']'); G.selectDest(bt.b.b); const p = G.travelPreview(bt.b.b); return { mark: !!e && e.textContent === '斷', brkLines: document.querySelectorAll('.wsvg .wr.brk').length, segs: window.SHL_DATA.EDGES.filter((x) => (x.orig || [x.a, x.b].sort().join('-')) === bt.b.key).length, n: document.querySelectorAll('.wbrk').length, via: p.edges.length, direct: p.edges.some((x) => [x.a, x.b].sort().join('-') === bt.b.key) }; }, bt) : null;
  // DEV-BLACK：被擋的路若被新地點拆成幾段（岔口路障把岔口—赤石廢礦拆成兩段），每段都畫斷開（2 條線 × 段數），「斷」只標一個
  check('斷路：被擋的野徑畫成斷開、中間標「斷」；路線自動繞開', !!brk && brk.mark && brk.brkLines === 2 * brk.segs && brk.n === 1 && brk.via >= 2 && !brk.direct, { bt, brk });
  await audit(page, '斷路');
  await shot(page, 'wm2-10-broken.png');
  await page.evaluate(() => { const S = window.SHL.state; S.t = 8 * 60; S.dest = null; S.loc = 'huiyao'; window.SHL.toMap(); });

  // ===== 12. 縮放過程沒有長幀（> 50ms） =====
  await page.evaluate(() => { window.SHL.toMap(); });
  await idle(page);
  await frameStart(page);
  const mb2 = await mapBox(page);
  await page.mouse.move(mb2.x + 300, mb2.y + 260);
  for (let i = 0; i < 3; i++) { await page.mouse.wheel(0, -120); await page.waitForTimeout(280); }
  for (let i = 0; i < 6; i++) { await page.mouse.wheel(0, 120); await page.waitForTimeout(280); }
  await page.mouse.move(mb2.x + 400, mb2.y + 400); await page.mouse.down();
  for (let i = 1; i <= 10; i++) { await page.mouse.move(mb2.x + 400 - i * 25, mb2.y + 400 - i * 12); await page.waitForTimeout(16); }
  await page.mouse.up();
  await page.click('.wclu').catch(() => {}); await still(page);
  await click(page, 'btn-region');
  await idle(page);
  const fr = await frameStop(page);
  perf.frames = fr;
  perf.tiles = await page.evaluate(() => window.SHL_WORLDMAP.tileStats());
  check('縮放、拖曳、飛行、補畫瓦片的全程：沒有超過 50ms 的長幀（最長 ' + fr.max + 'ms，' + fr.n + ' 幀）', fr.n > 60 && fr.long === 0, { fr, tiles: perf.tiles });
  check('瓦片快取不超過上限（' + perf.tiles.cached + '／' + perf.tiles.max + '），畫一塊瓦片的單一步不超過 30ms（最長 ' + perf.tiles.maxStep + 'ms）', perf.tiles.cached <= perf.tiles.max && perf.tiles.maxStep < 30, perf.tiles);
  // 瓦片接縫：在 9 個倍率、3 個位置，把「跨在兩塊瓦片接縫上」的一塊重畫一次，跟兩塊瓦片逐像素比對（地形、樹、田、霧都要接得起來）
  const seam = await page.evaluate(() => {
    const WM = window.SHL_WORLDMAP, T = WM.TILE, A = 12, B = T + 2 * A, out = [];
    for (const s of WM.TIERS) for (const [wx, wy] of [[150, 145], [200, 60], [300, 170]]) {
      const tx = Math.floor(wx * s / T), ty = Math.floor(wy * s / T);
      const t00 = WM._rect(s, tx * T - A, ty * T - A, B, B, 0), t10 = WM._rect(s, (tx + 1) * T - A, ty * T - A, B, B, 0), t01 = WM._rect(s, tx * T - A, (ty + 1) * T - A, B, B, 0);
      const mh = WM._rect(s, tx * T + 84 - A, ty * T - A, B, B, 0), mv = WM._rect(s, tx * T - A, ty * T + 84 - A, B, B, 0);
      let d = 0;
      for (let v = A; v < A + T; v++) for (let u = A; u < A + T; u++) {
        const mi = (v * B + u) * 4, gx = tx * T + 84 - A + u, gy = ty * T + 84 - A + v;
        let src = gx < (tx + 1) * T ? t00 : t10, si = (v * B + gx - (gx < (tx + 1) * T ? tx * T : (tx + 1) * T) + A) * 4;
        if (src[si] !== mh[mi] || src[si + 1] !== mh[mi + 1] || src[si + 2] !== mh[mi + 2]) d++;
        src = gy < (ty + 1) * T ? t00 : t01; si = ((gy - (gy < (ty + 1) * T ? ty * T : (ty + 1) * T) + A) * B + u) * 4;
        if (src[si] !== mv[mi] || src[si + 1] !== mv[mi + 1] || src[si + 2] !== mv[mi + 2]) d++;
      }
      out.push([s, wx, wy, d]);
    }
    return out;
  });
  check('瓦片接縫：9 個倍率 × 3 處，跨接縫重畫的一塊與相鄰兩塊瓦片逐像素相同（容許 ≤0.2% 像素）', seam.every((x) => x[3] <= 112), seam.filter((x) => x[3]));
  // 季節：冬天是另一組瓦片
  const se = await page.evaluate(() => { const G = window.SHL, S = G.state; const k0 = window.SHL_WORLDMAP.tileKeys().filter((k) => k.endsWith('/3')).length; window.__t0 = S.t; let d = 0; while (G.seasonOf(S.t + d * 1440) !== 3 && d < 400) d++; S.t += d * 1440; G.toMap(); return { k0, season: G.seasonOf(S.t), d }; });
  await idle(page);
  const se2 = await page.evaluate(() => window.SHL_WORLDMAP.tileKeys().filter((k) => k.endsWith('/3')).length);
  check('季節換色接上 seasonOf：冬季（3）是另一組瓦片', se.season === 3 && se.k0 === 0 && se2 > 0, { se, se2 });
  await shot(page, 'wm2-11-winter.png');
  await page.evaluate(() => { window.SHL.state.t = window.__t0; window.SHL.toMap(); });

  // ===== 13. 四個倍率的定裝截圖 =====
  for (const [nm, cx, cy, z] of [['wm2-01-continent.png', 199, 140, 2], ['wm2-02-xishan.png', 104, 128, 4], ['wm2-03-huiyao.png', 159, 146, 8], ['wm2-04-near-huiyao.png', 176, 141, 32]]) {
    await setView(page, cx, cy, z); await idle(page);
    await audit(page, nm.replace('.png', ''));
    await shot(page, nm);
  }

  // ===== 14. 勢力：65 個；原 5 個聲望行為不變 =====
  const fac = await page.evaluate(() => {
    const WO = window.SHL_WORLD, D = window.SHL_DATA, F = WO.FACTIONS, ids = Object.keys(F);
    const tiers = ['大', '中', '小'].map((t) => ids.filter((k) => F[k].tier === t).length);
    const fields = ids.every((k) => F[k].name && F[k].stance && F[k].seat && F[k].trade && F[k].desc && F[k].player && Array.isArray(F[k].rel));
    const relOk = ids.every((k) => F[k].rel.every((r) => F[r[0]]) && (!F[k].parent || F[F[k].parent]));
    const game = ['dawn', 'star', 'crow', 'warlord', 'cult'].every((k) => F[k] && F[k].game);
    const fs = JSON.stringify(D.FACTIONS);
    return { n: ids.length, tiers, fields, relOk, game, fs, warlord: F.warlord.name + '/' + F.warlord.alias, terr: Object.keys(WO.TERRITORY).join(), stance: ids.every((k) => ['正派', '偏正', '中立', '偏邪', '邪'].includes(F[k].stance)) };
  });
  check('勢力資料 65 個：大 9、中 21、小 35（附錄 A.1）', fac.n === 65 && fac.tiers.join() === '9,21,35', fac.tiers);
  check('每個勢力都有名稱、立場（五檔）、地盤或據點、營生、一句描述、關係、玩家往來；關係與上級都指到表內', fac.fields && fac.relOk && fac.stance);
  check('原 5 個勢力 id 對上新資料表（白虎軍＝鎮西將軍府＝warlord）', fac.game && fac.warlord === '白虎軍/鎮西將軍府', fac.warlord);
  check('原 5 個勢力的聲望資料（名稱、說明、怎麼漲、門檻好處、揭露條件）與本包前完全相同', fac.fs === FACTIONS_BEFORE);
  check('勢力範圍圖層只畫 6 個領土型勢力', fac.terr === 'warlord,zhuque,xuanwu,qinglong,yanzhu,beihai', fac.terr);
  const rep0 = await page.evaluate(() => ({ known: window.SHL.knownFactions(), reps: document.querySelectorAll('[data-testid^=rep-]').length }));
  check('開局知道的勢力仍是 3 個、左欄聲望 3 條', rep0.known.join() === 'dawn,star,crow' && rep0.reps === 3, rep0);
  await page.evaluate(() => { window.SHL._debug.addRep('crow', 6); });
  const rep1 = await page.evaluate(() => ({ crow: window.SHL.repOf('crow'), log: window.SHL.state.log.slice(-2).map((l) => l.text).join('｜') }));
  check('鴉衛聲望 +6：門檻好處照舊觸發', rep1.crow === 6 && /鴉衛聲望 6：鴉首肯替你辨傳聞/.test(rep1.log), rep1);
  await click(page, 'rep-dawn');
  check('點左欄勢力：開在「往來」分頁，仍是聲望卡（3 張）', (await has(page, 'overlay-faction')) && (await page.$$('.fcard')).length === 3 && (await page.$$('.frow')).length === 0);
  await click(page, 'ftab-all');
  const fl = await page.evaluate(() => ({ rows: document.querySelectorAll('.frow').length, h3: Array.from(document.querySelectorAll('.flist h3')).map((e) => e.textContent.replace(/\s/g, '')) }));
  check('勢力總覽：65 個，依級別分組（大 9、中 21、小 35）', fl.rows === 65 && fl.h3.join() === '大勢力9,中勢力21,小勢力35', fl.h3);
  await click(page, 'frow-heishui');
  const det = await page.evaluate(() => (document.querySelector('[data-testid=fdet-heishui]') || {}).textContent || '');
  check('點開勢力看立場、據點、營生、關係、玩家往來', /偏邪/.test(det) && /黑水渡/.test(det) && /營生/.test(det) && /暗中往來/.test(det) && /玩家往來/.test(det), det.slice(0, 80));
  const uiTxt = await page.evaluate(() => document.getElementById('app').textContent);
  check('勢力總覽畫面沒有設計代號人名', DESIGN_NAMES.filter((n) => uiTxt.includes(n)).length === 0);
  await click(page, 'ftab-rep');
  await page.evaluate(() => window.SHL.setOverlay('faction'));

  // ===== 15. 舊存檔的 mapView 讀得回來（不升存檔版本） =====
  const loadMV = async (mv) => {
    await page.evaluate((mv) => { const G = window.SHL; const w = G.readRaw(); w.state.loc = 'chakou'; w.state.known = { yachao: true }; w.state.mapView = mv; w.state.scene = 'map'; w.state.dest = null; w.state.overlay = null; w.state.combat = null; w.state.event = null; w.state.loot = null; localStorage.setItem(G.SAVE_KEY, JSON.stringify(w)); }, mv);
    await page.goto(base + 'index.html?seed=' + SEED + '&fx=0&art=0');   // DEV-ART2-b：同上
    await page.waitForSelector('[data-testid=worldmap]');
    return view(page);
  };
  const lv1 = await loadMV('continent');
  check('舊存檔 mapView「continent」＝全大陸（倍率 2）；位置、已知點照舊', lv1.z === 2 && (await st(page)).loc === 'chakou' && (await has(page, 'continent')), lv1);
  const lv2 = await loadMV('region');
  check('舊存檔 mapView「region」＝打開地圖的預設視野（對準此地、倍率 16）', lv2.z === 16 && lv2.page === 'HY', lv2);
  await click(page, 'node-yachao');
  check('舊存檔：鴉巢在圖上、可設目的地', (await st(page)).dest === 'yachao');
  const lv3 = await loadMV('Z1-3');
  check('舊存檔 mapView「Z1-3」（區域頁 id）＝北山中心、相當的倍率', Math.abs(lv3.cx - 197) < 30 && lv3.cy < 70 && lv3.z >= 4 && lv3.z <= 8, lv3);
  const lv4 = await loadMV('Z2-A2');
  check('舊存檔 mapView「Z2-A2」（地方頁 id）＝灰窯原官道東、倍率 32', lv4.z === 32 && Math.abs(lv4.cx - 174) < 8 && Math.abs(lv4.cy - 140) < 8, lv4);
  const lv5 = await loadMV('HY');
  check('舊存檔 mapView「HY」（灰窯原全圖）＝預設視野', lv5.z === 16, lv5);
  const lv6 = await loadMV('Z9-x');
  check('不認得的 mapView 退回預設視野，不會壞', lv6.z === 16, lv6);
  await setView(page, 120, 100, 6); await still(page);
  const mvNow = await page.evaluate(() => window.SHL.state.mapView);
  const lv7 = await loadMV(mvNow);
  check('新的 mapView（停下來時寫成「@x,y,z」）存了再讀回同一個視野', /^@/.test(mvNow) && lv7.z === 6 && Math.abs(lv7.cx - 120) < 1 && Math.abs(lv7.cy - 100) < 1, { mvNow, lv7 });
  check('存檔 schema 仍是 3（不升版）', await page.evaluate(() => window.SHL.readRaw().schema === 3));

  console.log('PERF  ' + JSON.stringify(perf));
  check('console 0 error', consoleErrors.length === 0, consoleErrors.slice(0, 5));
  await browser.close(); srv.close();
  const pass = results.filter((r) => r.ok).length;
  console.log('\n結果：' + pass + '/' + results.length + ' PASS' + (pass === results.length ? '' : '，' + (results.length - pass) + ' FAIL'));
  process.exit(pass === results.length ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(2); });
