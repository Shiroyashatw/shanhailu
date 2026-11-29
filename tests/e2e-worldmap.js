/* 《山海錄》DEV-10 世界地圖三層＋勢力資料 — 新增驗收（Node + Playwright，headless Chromium）
 * 用法：node tests/e2e-worldmap.js [--shots]
 *   --shots  另存 1280×720 實機截圖（deviceScaleFactor 1）至 docs/evidence/shots-worldmap-1129/（可用 SHOTS_DIR 覆寫）
 * 依據：docs/proposals/phase4-map（題 3、4、5、8、9、15、16 照製作人取值）、docs/art/world-map-v1/WORLD-MAP-SPEC.md、
 *       docs/design/world-blueprint-v0.3.md 第 3–5、7、8 節與附錄 A.1。
 * 涵蓋：三層切換與返回、15 個既有點都在且可設目的地並趕路、未開放點不能設目的地、未開放區可瀏覽、中山只能遠望、
 *       勢力清單 65 個且原 5 個聲望行為不變、大陸圖地盤與總壇印、舊存檔（schema 3）讀得進來、頁面延遲繪製、季節換色、
 *       地名用詞（紅霧、無中高、無設計代號人名）、地圖頁文字不重疊、console 0 error。
 * DEV-10b：趕路預設頁由區域 Z1-2 改為「灰窯原全圖」HY（地方頁 A1–A4 的聯集、7.5×）；相關斷言照新行為改寫（見各處註解），
 *       並新增第 1b 節：全圖 15 點、設目的地與趕路、往上往下切頁、地名取捨與不重疊、未開放點滑過才出名字、圖例收合。
 */
'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const ROOT = path.resolve(__dirname, '..');
const SHOTS = process.env.SHOTS_DIR ? path.resolve(ROOT, process.env.SHOTS_DIR) : path.join(ROOT, 'docs/evidence/shots-worldmap-1129');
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
const pageId = (page) => page.evaluate(() => { const m = document.querySelector('.map'); return m && m.getAttribute('data-page'); });
// DEV-10b：頁框上常蓋著地點或別的頁框，找一個「最上層就是這個頁框」的位置再點（像玩家會點空地一樣）
async function clickFrame(page, k) {
  const pos = await page.evaluate((k) => {
    const f = document.querySelector('[data-testid=wfr-' + k + ']'); if (!f) return null; const r = f.getBoundingClientRect();
    for (let y = 8; y < r.height - 4; y += 9) for (let x = 8; x < r.width - 4; x += 9) { const e = document.elementFromPoint(r.left + x, r.top + y); if (e && e.closest('.wfr') === f) return { x, y }; }
    return null;
  }, k);
  await page.click('[data-testid=wfr-' + k + ']', pos ? { position: pos } : undefined);
}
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
    if (s.scene === 'combat') { await page.evaluate(() => { const G = window.SHL; G.state.combat.enemies.forEach((e) => { if (e.hp > 0) G._debug.killEnemy(e); }); G._debug.victory(); }); continue; }
    if (s.scene === 'loot') { await click(page, 'btn-loot-done'); continue; }
    return s.scene;
  }
  return (await st(page)).scene;
}
// 藍圖的人名都是設計代號，遊戲內不得出現（藍圖檔頭、11.7.2）。抽查第 3–5 節出現的代號
const DESIGN_NAMES = ['秦守拙', '顧長風', '霍青', '韓厲', '晏星河', '錢四海', '賈掌櫃', '馬六', '青羽', '虞九淵', '崔一諾', '瘸七', '公輸衡', '明夷', '阿芷', '閻千重', '金嫂', '白承岳', '朱凝霜', '冉玄策', '葉蒼梧', '赤嬰', '禺姜', '虔叟', '趙千里', '破碗翁', '鄧三刀', '孟杏', '洪山', '殮公', '羿清和', '肱七巧', '三身子', '鱗山君', '絳雲', '雷禿子', '獨眼牛', '秤砣', '老蓑', '土爺', '阿柳', '老麻', '老熊', '缺耳', '胡九', '焦眉', '冰叔', '寒衣', '老桑', '粥婆', '阿雙', '莫遠', '銀針', '空兒', '賴三', '硝皮劉', '柳三娘', '老葛', '鐵嘴', '駝背張', '丁老七', '周里正', '啞伯', '烏婆', '殃婆', '青娘', '紫蛉', '祠婆'];   // 「赤鴉」同時是地名赤鴉哨（藍圖拍板第 46 項保留），不列入
// 既有 5 個勢力（data.js FACTIONS，本包前的 main 840e65c）：聲望門檻與文字都不能變
const FACTIONS_BEFORE = '{"dawn":{"name":"破曉軍團","g":"曉","ic":"f_dawn","desc":"冒險者、傭兵與亡國殘兵的聯合武裝，在各地建據點護民。","how":"完成委託、擊退獸潮、清空地城、上繳軍牌、資助巡邏","perks":[[10,"校場肯教〈破陣〉"],[20,"委託報酬 +15%"]]},"star":{"name":"天星商會","g":"星","ic":"f_star","desc":"天裂前就幾乎壟斷大陸經濟的金融帝國，災變後仍有辦法把貨運到。","how":"在天星商號與行商買賣、完成送貨、付費鑑定","perks":[[10,"商號九五折"],[25,"可買精工大囊、鑑定半價"]]},"crow":{"name":"鴉衛","g":"鴉","ic":"f_crow","desc":"人數極少的情報組織，專門調查天裂之後的異象。","how":"向鴉首回報見聞、查證傳聞","perks":[[6,"鴉首肯替你辨傳聞"],[14,"傳授〈鴉影〉"]]},"warlord":{"name":"鎮西將軍府","g":"將","reveal":"c_warlord","desc":"當年護民的人，三年後在官道上收稅。灰窯原名義上歸他們管。","how":"（下一版開放）","perks":[]},"cult":{"name":"拜裂教","g":"裂","reveal":"c_cult","desc":"他們拜的不是神，是裂口。沉淵祭窟的供桌是新的。","how":"（下一版開放）","perks":[]}}';
const TRAVEL_IDS = ['huiyao', 'yizhan', 'duyin', 'poxiao', 'chakou', 'qingwu', 'guyao', 'kugu', 'chishi', 'fuzhao', 'jiku', 'shigu', 'liekou', 'yachao', 'guzhong'];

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

  // ===== 0. 資料 =====
  await page.goto(base + 'index.html?seed=' + SEED + '&fresh=1&origin=drifter&fx=0');
  await page.waitForSelector('[data-testid=town]');
  const lazy0 = await page.evaluate(() => window.SHL_WORLDMAP.cached());
  check('效能：載入時不畫任何地圖頁（第一次看到才畫）', lazy0.length === 0, lazy0);
  const data = await page.evaluate(() => {
    const WD = window.SHL_WORLD_DATA, WO = window.SHL_WORLD, D = window.SHL_DATA;
    const pages = Object.keys(WO.PAGES);
    return {
      points: WD.points.length, z1: WD.z1.length, z2: WD.z2.length, slots: Object.values(WD.slots).reduce((a, v) => a + v.length, 0),
      pages: [pages.filter((k) => WO.PAGES[k].lv === 0).length, pages.filter((k) => WO.PAGES[k].lv === 1).length, pages.filter((k) => WO.PAGES[k].lv === 2).length],
      gen: /產生檔，不要手改/.test(WD.note),
      alias: Object.keys(D.NODES).map((id) => [id, D.NODES[id].pt, WO.POINTS[D.NODES[id].pt] && WO.POINTS[D.NODES[id].pt].x === D.NODES[id].x && WO.POINTS[D.NODES[id].pt].y === D.NODES[id].y]),
      text: JSON.stringify(WD) + JSON.stringify(WO.FACTIONS),
    };
  });
  check('產生檔 js/world_data.js：358 點、Z1 9 頁、Z2 27 頁、動態空位 238 格（備用，不顯示）', data.points === 358 && data.z1 === 9 && data.z2 === 27 && data.slots === 238 && data.gen, { points: data.points, z1: data.z1, z2: data.z2, slots: data.slots });
  check('三層頁數：大陸 1、區域 9、地方 27', data.pages.join() === '1,9,27', data.pages);
  check('15 個既有點：程式 id 不變，清單編號當別名 pt，座標＝points_v1（Z0 原生）', data.alias.length === 15 && data.alias.every((a) => a[1] && a[2]), data.alias.filter((a) => !a[2]));
  check('已定用詞：資料裡沒有「血霧」（一律紅霧）、沒有「中高」', !data.text.includes('血霧') && !data.text.includes('中高') && data.text.includes('紅霧'));
  const leaked = DESIGN_NAMES.filter((n) => data.text.includes(n));
  check('藍圖設計代號人名不進遊戲資料（抽查 ' + DESIGN_NAMES.length + ' 個）', leaked.length === 0, leaked);

  // ===== 1. 行旅頁＝灰窯原全圖 HY：13 個已知地點（2 個隱藏）（DEV-10b：原為區域 Z1-2） =====
  await page.evaluate(() => window.SHL.toMap());
  await page.waitForSelector('[data-testid=worldmap]');
  const lazy1 = await page.evaluate(() => window.SHL_WORLDMAP.cached());
  check('效能：開地圖時只畫看到的那一頁（行旅頁＝灰窯原全圖 HY）', lazy1.join() === 'wm_HY_0', lazy1);
  check('離鎮到地圖：行旅頁是灰窯原全圖（地方頁 A1–A4 的範圍），底圖是程式畫的', (await pageId(page)) === 'HY' && await page.evaluate(() => getComputedStyle(document.querySelector('.map')).backgroundImage.includes('data:image/png')));
  check('行旅頁：13 個已知地點可點、2 個隱藏地點不在圖上', (await page.$$('.mnode')).length === 13 && !(await has(page, 'node-yachao')) && !(await has(page, 'node-guzhong')));
  const crumb0 = await page.textContent('[data-testid=map-crumb]');
  check('麵包屑：大陸 › 瘴澤・灰窯原 › 灰窯原', crumb0.replace(/\s/g, '') === '大陸›瘴澤・灰窯原›灰窯原', crumb0);
  await audit(page, '行旅頁 HY');
  await shot(page, 'wm-18-hy-travel.png');

  // ===== 2. 三層切換與返回 =====
  await click(page, 'btn-continent');
  check('麵包屑「大陸」→ 大陸 Z0（796×560）', (await pageId(page)) === 'Z0' && (await has(page, 'continent')) && await page.evaluate(() => { const r = document.querySelector('.map').getBoundingClientRect(); return r.width === 796 && r.height === 560; }));
  const z0 = await page.evaluate(() => ({ chips: document.querySelectorAll('.cchip').length, here: !!document.querySelector('.chere'), frames: Array.from(document.querySelectorAll('.wfr')).map((e) => e.getAttribute('data-v')), seals: document.querySelectorAll('.wseal').length, legend: document.querySelectorAll('[data-testid=territory-legend] span[data-a=fsel]').length }));
  check('大陸 Z0：七大區名牌、此地、9 個區域分頁框可點', z0.chips === 7 && z0.here && z0.frames.length === 9, z0);
  check('大陸 Z0：6 個領土型勢力地盤圖例、14 個總壇印', z0.legend === 6 && z0.seals === 14, z0);
  await audit(page, '大陸 Z0');
  await shot(page, 'wm-01-z0-continent.png');
  await click(page, 'wfr-Z1-3');
  check('點區塊往下鑽：大陸 → 區域 Z1-3 北山', (await pageId(page)) === 'Z1-3');
  check('未開放區可瀏覽：北山 Z1 沒有旅行點，只有資訊點', (await page.$$('.mnode')).length === 0 && (await page.$$('.wpt')).length > 5);
  await audit(page, '區域 Z1-3 北山');
  await shot(page, 'wm-03-z1-3-beishan.png');
  await click(page, 'wfr-Z2-B4');
  check('再往下鑽：區域 Z1-3 → 地方 Z2-B4（單狐與鎮北城）', (await pageId(page)) === 'Z2-B4' && (await page.textContent('[data-testid=map-crumb]')).includes('北山'));
  await audit(page, '地方 Z2-B4');
  await shot(page, 'wm-08-z2-b4.png');
  await click(page, 'btn-up');
  check('返回上一層：Z2-B4 → Z1-3', (await pageId(page)) === 'Z1-3');
  await click(page, 'btn-up');
  check('返回上一層：Z1-3 → Z0', (await pageId(page)) === 'Z0');
  await click(page, 'btn-region');
  check('回行旅圖：Z0 → 灰窯原全圖 HY（DEV-10b：原為 Z1-2）', (await pageId(page)) === 'HY');
  // DEV-10b：全圖上滿是地點，頁框中央常被地點蓋住，所以找頁框露出來的空地點下去（clickFrame）
  await clickFrame(page, 'Z2-A2');
  check('行旅頁往下鑽到地方 Z2-A2：旅行點 38px、照常可點；麵包屑 大陸 › 瘴澤・灰窯原 › 灰窯原 › 灰窯原・官道東', (await pageId(page)) === 'Z2-A2' && await page.evaluate(() => { const n = document.querySelector('[data-testid=node-huiyao]'); return !!n && n.getBoundingClientRect().width === 38; }) && (await page.textContent('[data-testid=map-crumb]')).replace(/\s/g, '') === '大陸›瘴澤・灰窯原›灰窯原›灰窯原・官道東');
  await click(page, 'btn-up');
  check('地方頁 A2 返回上一層＝灰窯原全圖 HY', (await pageId(page)) === 'HY');
  await clickFrame(page, 'Z2-A2');
  await click(page, 'crumb-Z1-2');
  check('麵包屑中段可點：Z2-A2 → Z1-2', (await pageId(page)) === 'Z1-2');
  check('區域 Z1-2 上有灰窯原全圖的頁框可往下點', await has(page, 'wfr-HY'));
  await audit(page, '區域 Z1-2');
  await shot(page, 'wm-02-z1-2-travel.png');
  // 每一頁都畫得出來（季節 0）、Z1／Z2 互相對得上
  const allPages = await page.evaluate(() => { const WO = window.SHL_WORLD, out = []; Object.keys(WO.PAGES).forEach((p) => { const c = window.SHL_WORLDMAP.ensure(p, 0); out.push([p, !!c]); }); return { ok: out.every((x) => x[1]), n: out.length, z2up: Object.keys(WO.PAGES).filter((k) => WO.PAGES[k].lv === 2).every((k) => WO.chain(k).some((q) => WO.PAGES[q].lv === 1) && WO.PAGES[WO.PAGES[k].up] && WO.PAGES[WO.PAGES[k].up].lv < 2) }; });
  // DEV-10b：多了灰窯原全圖 HY（lv 1.5，掛在 Z1-2 底下；A1–A4 改掛在 HY 底下），共 38 頁
  check('38 頁（37＋灰窯原全圖）都畫得出來；每張 Z2 都經由上層鏈接回一張 Z1', allPages.ok && allPages.n === 38 && allPages.z2up, allPages);
  const season = await page.evaluate(() => { const a = window.SHL_WORLDMAP.ensure('Z1-2', 0), b = window.SHL_WORLDMAP.ensure('Z1-2', 3); return { a, b, G: window.SHL.seasonOf(window.SHL.state.t) }; });
  check('季節換色接上 seasonOf：冬季（3）是另一張快取', season.a !== season.b && season.G === 0, season);

  // ===== 3. 15 個既有點：都在、可設目的地、可趕路 =====
  await page.evaluate(() => { const S = window.SHL.state; S.known.yachao = true; S.known.guzhong = true; window.SHL.toMap(); });
  const nodesOn = await page.evaluate((ids) => ids.map((id) => [id, !!document.querySelector('[data-testid=node-' + id + ']')]), TRAVEL_IDS);
  check('15 個既有點都在行旅頁（隱藏點探到後出現）', nodesOn.every((x) => x[1]), nodesOn.filter((x) => !x[1]));
  const z2home = await page.evaluate((ids) => { const D = window.SHL_DATA, WO = window.SHL_WORLD; return ids.map((id) => [id, WO.POINTS[D.NODES[id].pt].z2]); }, TRAVEL_IDS);
  check('15 個既有點都落在灰窯原地方頁 Z2-A1～A4', z2home.every((x) => /^Z2-A[1-4]$/.test(x[1])), z2home);
  const arrived = [];
  for (const id of ['yizhan', 'duyin', 'poxiao', 'guyao', 'qingwu', 'kugu', 'shigu', 'liekou', 'chishi', 'chakou', 'yachao', 'huiyao', 'fuzhao', 'jiku', 'guzhong']) {
    await page.evaluate(() => { const S = window.SHL.state; S.food = 95; S.fat = 0; S.hp = window.SHL.maxHp(); window.SHL.toMap(); });
    await click(page, 'node-' + id);
    const ok1 = (await st(page)).dest === id && (await has(page, 'btn-travel'));
    await click(page, 'btn-travel');
    await settle(page);
    const s = await st(page);
    arrived.push([id, ok1, s.loc === id]);
  }
  check('15 個既有點逐一點選設為目的地並趕路抵達', arrived.every((a) => a[1] && a[2]), arrived.filter((a) => !a[1] || !a[2]));
  // 在地方頁上也能設目的地
  await page.evaluate(() => { window.SHL.toMap(); window.SHL.setMapView('Z2-A1'); });
  await click(page, 'node-duyin');
  check('地方頁 Z2-A1 上點渡陰關：設為目的地、路線提示出現', (await st(page)).dest === 'duyin' && (await has(page, 'route-tip')));
  await audit(page, '地方 Z2-A1＋路線');
  await shot(page, 'wm-04-z2-a1.png');

  // ===== 3b. 灰窯原全圖 HY（DEV-10b 新增）：15 點大圖示、未開放點小而淡、地名取捨與不重疊、趕路、上下切頁、圖例 =====
  await page.evaluate(() => { const S = window.SHL.state; S.dest = null; S.food = 95; S.fat = 0; window.SHL.toMap(); });
  await page.mouse.move(1270, 715);
  const hy = await page.evaluate((ids) => {
    const box = (e) => { const r = e.getBoundingClientRect(); return [r.left, r.top, r.width, r.height]; };
    const nodes = ids.map((id) => { const e = document.querySelector('[data-testid=node-' + id + ']'); return [id, !!e && e.getBoundingClientRect().width === 38]; });
    const wpts = Array.from(document.querySelectorAll('.wpt')).map(box);
    const tipsHidden = Array.from(document.querySelectorAll('.wpt .wtip')).every((t) => getComputedStyle(t).visibility === 'hidden');
    return { page: document.querySelector('.map').getAttribute('data-page'), nodes, nWpt: wpts.length, maxWpt: Math.max(...wpts.map((r) => Math.max(r[2], r[3]))), wlbl: document.querySelectorAll('.wlbl').length, tipsHidden, titles: Array.from(document.querySelectorAll('.wtitle')).map((e) => e.textContent) };
  }, TRAVEL_IDS);
  check('全圖 HY：15 個既有點都在、都是大圖示（38px）', hy.page === 'HY' && hy.nodes.every((x) => x[1]), hy.nodes.filter((x) => !x[1]));
  check('全圖 HY：「尚未開放」點是小記號（點擊區 ≤ 14px）、預設不顯示名字（滑過才出）', hy.nWpt > 40 && hy.maxWpt <= 14 && hy.wlbl === 0 && hy.tipsHidden, { n: hy.nWpt, max: hy.maxWpt, wlbl: hy.wlbl });
  check('全圖 HY：底圖標題是灰窯原分區名（大一號、較淡）', hy.titles.length >= 3 && hy.titles.every((t) => ['官道帶', '野徑藥林', '窯礦坡', '腐沼塚地', '獸徑裂口'].includes(t)), hy.titles);
  // 版面檢查：所有地名（地點名、此地／目的地標籤、區塊標題、路線提示）兩兩不重疊，也不蓋住可前往地點的圖示
  const layoutCheck = () => page.evaluate(() => {
    const R = (e) => { const r = e.getBoundingClientRect(); return { t: e.textContent.trim().slice(0, 8), l: r.left, r: r.right, u: r.top, d: r.bottom }; };
    const labels = Array.from(document.querySelectorAll('.map .mlabel, .map .here, .map .wlbl, .map .wtitle, .map .tipbubble')).map(R);
    const icons = Array.from(document.querySelectorAll('.map .mnode')).map(R);
    const ov = (a, b) => Math.min(a.r, b.r) - Math.max(a.l, b.l) > 1 && Math.min(a.d, b.d) - Math.max(a.u, b.u) > 1;
    const bad = [];
    for (let i = 0; i < labels.length; i++) { for (let j = i + 1; j < labels.length; j++) if (ov(labels[i], labels[j])) bad.push([labels[i].t, labels[j].t]); icons.forEach((c) => { if (ov(labels[i], c)) bad.push([labels[i].t, '圖示:' + c.t]); }); }
    return { n: labels.length, bad };
  });
  const lay0 = await layoutCheck();
  check('全圖 HY：地名兩兩不重疊、不蓋住可前往地點的圖示（' + lay0.n + ' 個字框）', lay0.n >= 15 && lay0.bad.length === 0, lay0.bad.slice(0, 4));
  await audit(page, '灰窯原全圖 HY');
  await page.hover('[data-testid=wpt-GD-11]');
  const hov = await page.evaluate(() => { const t = document.querySelector('[data-testid=wpt-GD-11] .wtip'); return t ? [getComputedStyle(t).visibility, t.textContent] : null; });
  check('全圖 HY：滑過未開放點（灰礦坡稅卡）才出名字', !!hov && hov[0] === 'visible' && hov[1] === '灰礦坡稅卡', hov);
  await page.mouse.move(1270, 715);
  await click(page, 'wpt-GD-11');
  check('全圖 HY：點未開放點出資訊卡（尚未開放、不能設目的地）', /尚未開放/.test(await page.textContent('[data-testid=wcard-status]')) && (await st(page)).dest === null);
  await click(page, 'wpt-GD-11');
  await click(page, 'node-chishi');
  check('全圖 HY：點赤石廢礦設為目的地，路線提示與前往鈕出現', (await st(page)).dest === 'chishi' && (await has(page, 'route-tip')) && (await has(page, 'btn-travel')));
  const lay1 = await layoutCheck();
  check('全圖 HY＋路線：地名與路線提示不重疊、不蓋圖示', lay1.bad.length === 0, lay1.bad.slice(0, 4));
  await audit(page, '灰窯原全圖 HY＋路線');
  await shot(page, 'wm-19-hy-route.png');
  const from = (await st(page)).loc;
  await click(page, 'btn-travel');
  await settle(page);
  check('全圖 HY：趕路抵達赤石廢礦（從 ' + from + '）', (await st(page)).loc === 'chishi');
  await page.evaluate(() => window.SHL.toMap());
  check('抵達後再開地圖仍是灰窯原全圖，「此地」在赤石廢礦', (await pageId(page)) === 'HY' && await page.evaluate(() => document.querySelector('[data-testid=node-chishi]').classList.contains('cur')));
  await click(page, 'btn-up');
  check('全圖 HY 返回上一層＝區域 Z1-2', (await pageId(page)) === 'Z1-2');
  await clickFrame(page, 'HY');
  check('區域 Z1-2 點灰窯原頁框往下＝全圖 HY', (await pageId(page)) === 'HY');
  for (const k of ['Z2-A1', 'Z2-A3', 'Z2-A4']) {
    await clickFrame(page, k);
    const ok = (await pageId(page)) === k && (await page.textContent('[data-testid=map-crumb]')).includes('灰窯原');
    await click(page, 'btn-up');
    check('全圖 HY 往下點進 ' + k + ' 再返回', ok && (await pageId(page)) === 'HY');
  }
  await page.click('[data-testid=map-legend] .wlegh');
  const legC = await page.evaluate(() => document.querySelector('[data-testid=map-legend]').classList.contains('wleg-c'));
  await click(page, 'map-legend');
  const legO = await page.evaluate(() => !document.querySelector('[data-testid=map-legend]').classList.contains('wleg-c') && /官道/.test(document.querySelector('[data-testid=map-legend]').textContent));
  check('圖例可收合、再展開（官道、驛路、野徑、地盤、四種狀態）', legC && legO);
  // DEV-10c：地方頁圖例預設收成一顆小鈕；展開後是緊湊格狀（不超過約 270×96，舊版約 404×81）
  await page.evaluate(() => window.SHL.setMapView('Z2-A4'));
  const leg2 = await page.evaluate(() => { const e = document.querySelector('[data-testid=map-legend]'); const r = e.getBoundingClientRect(); return { c: e.classList.contains('wleg-c'), w: r.width, h: r.height }; });
  await click(page, 'map-legend');
  const leg2o = await page.evaluate(() => { const e = document.querySelector('[data-testid=map-legend]'); const r = e.getBoundingClientRect(); return { c: e.classList.contains('wleg-c'), w: r.width, h: r.height, n: e.querySelectorAll('.wlegg img').length }; });
  await page.click('[data-testid=map-legend] .wlegh');
  check('地方頁圖例：預設收成小鈕（≤90×30）、點開是緊湊格狀（≤270×96、8 種圖示）', leg2.c && leg2.w <= 90 && leg2.h <= 30 && !leg2o.c && leg2o.w <= 270 && leg2o.h <= 96 && leg2o.n === 8, { leg2, leg2o });
  const icz = await page.evaluate(() => ['c2L', 'c2', 't2'].map((id) => window.SHL_WORLDMAP.spriteSize(id)));
  check('地方頁城鎮圖示是一小群屋舍（大城 26×20、城 22×16、鎮 18×14）', icz.map((z) => z.join('x')).join() === '26x20,22x16,18x14', icz);
  await page.evaluate(() => window.SHL.setMapView('region'));

  // ===== 4. 未開放點：資訊卡，不能設目的地 =====
  await page.evaluate(() => { window.SHL.state.dest = null; window.SHL.setMapView('Z2-A2'); });
  const gd11 = await page.evaluate(() => !!document.querySelector('[data-testid=wpt-GD-11]'));
  await click(page, 'wpt-GD-11');
  const card = await page.evaluate(() => ({ name: (document.querySelector('[data-testid=wcard-name]') || {}).textContent, status: (document.querySelector('[data-testid=wcard-status]') || {}).textContent, txt: (document.querySelector('[data-testid=wcard]') || {}).textContent || '' }));
  check('灰窯原新點（GD-11 灰礦坡稅卡）只顯示在地圖上，點了出資訊卡（名稱、類型、控制勢力、尚未開放）', gd11 && card.name === '灰礦坡稅卡' && /關口/.test(card.txt) && /控制：/.test(card.txt) && /尚未開放/.test(card.status), card);
  const s4 = await st(page);
  check('未開放點不能設為目的地：dest 不變、沒有「前往」', s4.dest === null && !(await has(page, 'btn-travel')));
  await page.evaluate(() => window.SHL.selectDest('GD-11'));
  check('直接呼叫 selectDest(清單編號) 也不會成為目的地', (await st(page)).dest === null);
  await audit(page, '地方 Z2-A2＋資訊卡');
  await shot(page, 'wm-05-z2-a2-card.png');
  await click(page, 'wpt-GD-11');
  check('再點一次收起資訊卡', !(await has(page, 'wcard')));
  for (const [pg, nm] of [['Z2-A3', 'wm-06-z2-a3.png'], ['Z2-A4', 'wm-07-z2-a4.png']]) {
    await page.evaluate((p) => window.SHL.setMapView(p), pg);
    await audit(page, '地方 ' + pg);
    await shot(page, nm);
  }

  // ===== 5. 未開放區可瀏覽；中山只能遠望；暗路點不顯示 =====
  await page.evaluate(() => window.SHL.setMapView('Z1-5'));
  check('未開放區東山 Z1-5 可瀏覽', (await pageId(page)) === 'Z1-5' && (await page.$$('.wpt')).length > 5);
  await shot(page, 'wm-09-z1-5-dongshan.png');
  await click(page, 'wfr-Z2-C3');
  await page.click('.wpt');
  check('未開放區的地方頁 Z2-C3 可瀏覽、點了出資訊卡（不能旅行）', (await pageId(page)) === 'Z2-C3' && /尚未開放/.test(await page.textContent('[data-testid=wcard-status]')) && !(await has(page, 'btn-travel')));
  await page.evaluate(() => window.SHL.setMapView('Z1-4'));
  const zs = await page.evaluate(() => { const f = document.querySelector('[data-testid=wfr-Z2-C1]'); return { far: !!f && f.classList.contains('far'), clickable: !!f && f.hasAttribute('data-a') }; });
  await page.evaluate(() => window.SHL.setMapView('Z2-C1'));
  check('中山只能遠望：Z1-4 上的中山地方頁框不能點（Z2-C1）', zs.far && !zs.clickable, zs);
  const darkShown = await page.evaluate(() => { const WO = window.SHL_WORLD; const dark = WO.PLIST.filter((p) => p.zoom === 'dark').map((p) => p.id); const shown = []; Object.keys(WO.PAGES).forEach((pg) => window.SHL_WORLDMAP.layout(pg).forEach((o) => { if (dark.includes(o.id)) shown.push(o.id); })); return { n: dark.length, shown }; });
  check('暗路點（11 個）預設不顯示在任何一頁', darkShown.n === 11 && darkShown.shown.length === 0, darkShown);
  const rift = await page.evaluate(() => window.SHL_WORLD.PLIST.some((p) => p.region === '裂縫外'));
  check('裂縫外不出現', !rift);
  await page.evaluate(() => window.SHL.setMapView('Z1-1'));
  await audit(page, '區域 Z1-1 崑崙丘');
  await shot(page, 'wm-10-z1-1-kunlun.png');
  for (const [pg, nm] of [['Z2-B1', 'wm-11-z2-b1.png'], ['Z2-C2', 'wm-12-z2-c2.png'], ['Z2-D1', 'wm-13-z2-d1.png'], ['Z1-6', 'wm-14-z1-6.png'], ['Z1-7', 'wm-15-z1-7.png']]) {
    await page.evaluate((p) => window.SHL.setMapView(p), pg);
    await audit(page, pg);
    await shot(page, nm);
  }

  // ===== 6. 勢力：65 個；原 5 個聲望行為不變 =====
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
  check('大陸圖地盤只畫 6 個領土型勢力', fac.terr === 'warlord,zhuque,xuanwu,qinglong,yanzhu,beihai', fac.terr);
  const rep0 = await page.evaluate(() => ({ known: window.SHL.knownFactions(), rep: JSON.parse(JSON.stringify(window.SHL.state.rep)), reps: document.querySelectorAll('[data-testid^=rep-]').length }));
  check('開局知道的勢力仍是 3 個（沒有發現勢力機制）、左欄聲望 3 條', rep0.known.join() === 'dawn,star,crow' && rep0.reps === 3, rep0);
  await page.evaluate(() => { window.SHL._debug.addRep('crow', 6); });
  const rep1 = await page.evaluate(() => ({ crow: window.SHL.repOf('crow'), ok: window.SHL.repOk ? window.SHL.repOk('crow', 6) : null, log: window.SHL.state.log.slice(-2).map((l) => l.text).join('｜') }));
  check('鴉衛聲望 +6：門檻好處照舊觸發（日誌「鴉衛聲望 6：鴉首肯替你辨傳聞」）', rep1.crow === 6 && /鴉衛聲望 6：鴉首肯替你辨傳聞/.test(rep1.log), rep1);
  await click(page, 'rep-dawn');
  check('點左欄勢力：開在「往來」分頁，仍是聲望卡（3 張）', (await has(page, 'overlay-faction')) && (await page.$$('.fcard')).length === 3 && (await page.$$('.frow')).length === 0);
  await click(page, 'ftab-all');
  const fl = await page.evaluate(() => ({ rows: document.querySelectorAll('.frow').length, h3: Array.from(document.querySelectorAll('.flist h3')).map((e) => e.textContent.replace(/\s/g, '')), txt: document.querySelector('[data-testid=faction-list]').textContent }));
  check('勢力總覽：65 個，依級別分組（大 9、中 21、小 35）', fl.rows === 65 && fl.h3.join() === '大勢力9,中勢力21,小勢力35', fl.h3);
  await shot(page, 'wm-16-factions.png');
  await click(page, 'frow-heishui');
  const det = await page.evaluate(() => (document.querySelector('[data-testid=fdet-heishui]') || {}).textContent || '');
  check('點開勢力看立場、據點、營生、關係、玩家往來', /偏邪/.test(det) && /黑水渡/.test(det) && /營生/.test(det) && /暗中往來/.test(det) && /玩家往來/.test(det), det.slice(0, 80));
  await click(page, 'frow-warlord');
  const det2 = await page.evaluate(() => (document.querySelector('[data-testid=fdet-warlord]') || {}).textContent || '');
  check('白虎軍：上級四象軍、附屬灰窯鎮衙等、聲望一欄沿用原「怎麼漲」', /四象軍/.test(det2) && /灰窯鎮衙/.test(det2) && /下一版開放/.test(det2), det2.slice(0, 80));
  await shot(page, 'wm-17-faction-detail.png');
  const uiTxt = await page.evaluate(() => document.getElementById('app').textContent);
  const leakedUi = DESIGN_NAMES.filter((n) => uiTxt.includes(n));
  check('勢力總覽畫面沒有設計代號人名', leakedUi.length === 0, leakedUi);
  await click(page, 'ftab-rep');
  check('切回「往來」分頁：聲望卡照舊', (await page.$$('.fcard')).length === 3);
  await page.evaluate(() => window.SHL.setOverlay('faction'));
  // 大陸圖總壇印 → 勢力總覽該勢力
  await page.evaluate(() => window.SHL.setMapView('continent'));
  await click(page, 'seal-NS-24');
  check('大陸圖點總壇印（焚獄）→ 勢力總覽展開九幽殿', (await has(page, 'fdet-jiuyou')));
  await page.evaluate(() => window.SHL.setOverlay('faction'));

  // ===== 7. 舊存檔（schema 3）讀得進來：位置、已知點、地圖視圖 =====
  const sample = await page.evaluate(() => {
    const G = window.SHL; const w = G.readRaw();
    w.state.loc = 'chakou'; w.state.known = { yachao: true }; w.state.mapView = 'continent'; w.state.scene = 'map'; w.state.dest = null; w.state.overlay = null; w.state.combat = null; w.state.event = null; w.state.loot = null;
    localStorage.setItem(G.SAVE_KEY, JSON.stringify(w)); return { schema: w.schema };
  });
  await page.goto(base + 'index.html?seed=' + SEED + '&fx=0');
  await page.waitForSelector('[data-testid=continent]');
  const ld = await st(page);
  check('舊存檔 schema 3 讀得進來：位置、已知點、地圖視圖（continent＝大陸 Z0）照舊', sample.schema === 3 && ld.loc === 'chakou' && ld.known.yachao === true && (await pageId(page)) === 'Z0', { schema: sample.schema, loc: ld.loc, known: ld.known, page: await pageId(page) });
  await click(page, 'btn-region');
  check('舊存檔：回行旅圖後鴉巢在圖上、可設目的地', (await has(page, 'node-yachao')) && (await click(page, 'node-yachao'), (await st(page)).dest === 'yachao'));
  await page.evaluate(() => { const G = window.SHL; const w = G.readRaw(); w.state.mapView = 'region'; w.state.dest = null; localStorage.setItem(G.SAVE_KEY, JSON.stringify(w)); });
  await page.goto(base + 'index.html?seed=' + SEED + '&fx=0');
  await page.waitForSelector('.map');
  check('舊存檔 mapView「region」＝行旅頁（DEV-10b：灰窯原全圖 HY）', (await pageId(page)) === 'HY');
  await page.evaluate(() => { const G = window.SHL; const w = G.readRaw(); w.state.mapView = 'Z1-2'; localStorage.setItem(G.SAVE_KEY, JSON.stringify(w)); });
  await page.goto(base + 'index.html?seed=' + SEED + '&fx=0');
  await page.waitForSelector('.map');
  check('舊存檔 mapView「Z1-2」（上一包的頁 id）照舊讀回區域 Z1-2', (await pageId(page)) === 'Z1-2');
  await page.evaluate(() => { const G = window.SHL; const w = G.readRaw(); w.state.mapView = 'Z9-x'; localStorage.setItem(G.SAVE_KEY, JSON.stringify(w)); });
  await page.goto(base + 'index.html?seed=' + SEED + '&fx=0');
  await page.waitForSelector('.map');
  check('不認得的 mapView 退回行旅頁（HY），不會壞', (await pageId(page)) === 'HY');
  check('存檔 schema 仍是 3（id 沒改，不需要升版）', await page.evaluate(() => window.SHL.readRaw().schema === 3));

  check('console 0 error', consoleErrors.length === 0, consoleErrors.slice(0, 5));
  await browser.close(); srv.close();
  const pass = results.filter((r) => r.ok).length;
  console.log('\n結果：' + pass + '/' + results.length + ' PASS' + (pass === results.length ? '' : '，' + (results.length - pass) + ' FAIL'));
  process.exit(pass === results.length ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(2); });
