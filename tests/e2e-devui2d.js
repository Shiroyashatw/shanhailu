/* 《山海錄》DEV-UI2-d 其餘建築的入口 — 驗收（Node + Playwright，headless Chromium）
 * 用法：node tests/e2e-devui2d.js [--shots]
 *   --shots  另存 1280×720 JPEG 至 docs/evidence/shots-devui2d-1201/（可用環境變數 SHOTS_DIR 覆寫）
 * 依據：docs/specs/SPEC-UI2.md 第 5 節（每一種建築的入口）、第 4 節（三段式、入口卡、狀態列、子頁、打烊拒絕出缺）、
 *       「行會、官府、地方搬進面板」、9.2（testid 保留）、第 12 節驗收 1–4（逐棟稽核）；第 13 節 Q1–Q9 甲（bp=flat、bp=0 在 DEV-UI2-f 拿掉，對照改成固定的期望值）。
 * 逐棟稽核用資料跑（D.BUILDINGS 全部，不寫死棟數）；不帶 bp=flat 的段落真的點卡、點狀態列。
 */
'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const { hash: HREC, tap } = require('./lib-bp'); // DEV-UI2-f：結算指紋

const ROOT = path.resolve(__dirname, '..');
const SHOTS = process.env.SHOTS_DIR ? path.resolve(ROOT, process.env.SHOTS_DIR) : path.join(ROOT, 'docs/evidence/shots-devui2d-1201');
const WANT_SHOTS = process.argv.includes('--shots');
const SEED = 20261201;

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
  results.push({ name, ok: !!ok });
  console.log((ok ? 'PASS' : 'FAIL') + '  ' + name + (detail !== undefined && detail !== '' ? '  — ' + (typeof detail === 'string' ? detail : JSON.stringify(detail)) : ''));
}
async function shot(page, name) {
  if (!WANT_SHOTS) return;
  fs.mkdirSync(SHOTS, { recursive: true });
  await page.mouse.move(1270, 715);
  await page.evaluate(() => document.querySelectorAll('.feel-banner').forEach((e) => e.remove())); // 里程碑的橫幅會蓋住標頭，截圖時拿掉
  await page.screenshot({ path: path.join(SHOTS, name), type: 'jpeg', quality: 80 });
}

const PRE = 'const G = window.SHL, D = window.SHL_DATA, K = G._k, BP = window.SHL_BP, TK = window.SHL_TALK; let S = G.state;'
  + 'const at = (loc, d, hh) => { G.setOverlay(null); S.overlay = null; S.t = (d - 1) * 1440 + Math.round(hh * 60); K.enterNode(loc); };'
  + 'const go = (bid, d, hh) => { G.setTab(null); at(D.BUILDINGS[bid].place, d, hh); G.setTab(bid); if (window.SHL_ISO && window.SHL_ISO.on() && BP.keeper(S, G.bld()) && !document.querySelector("[data-testid=ring]")) window.SHL_TALK.open(); };' // 2026-12-06：斜視角的屋裡要走到掌櫃旁邊按 E 才開環，這裡直接開（＝舊面板一進門就開） // UI-D：環就是首頁，不收（收起＝出門）
  + 'const give = (k, n) => G._debug.addItem({ k, n });'
  + 'const q = (t) => document.querySelector("[data-testid=\\"" + t + "\\"]");'
  + 'const sub = () => { const b = document.querySelector(".bpbody"); return b && b.getAttribute("data-sub"); };'
  // UI-D：入口卡拆掉：有掌櫃＝圖示環的「服務」（買賣在「交易」、客棧茶攤的打聽在「打聽」），沒有掌櫃＝小面板 .bpsm；ents＝這棟登記的入口（BP.cards 前面那一段）
  + 'const ents = () => { const n = BP.entries().length; return BP.cards(S, G.bld()).slice(0, n); };'
  + 'const svcIds = () => { if (!q("ring")) return null; TK.act("lv:svc"); const L = Array.from(document.querySelectorAll("[data-testid=ring-l2] .rgb")).map((b) => b.getAttribute("data-testid")).filter((t) => !/^ring-/.test(t)); TK.act("lv:svc"); return L; };'
  + 'const cards = () => { const sm = Array.from(document.querySelectorAll(".bpsm")).map((e) => e.getAttribute("data-bpk")); if (!q("ring")) return sm; const sv = svcIds(), all = BP.cards(S, G.bld()); return all.filter((c) => sv.includes(c.tid) || (c.k === "shop" && !!q("ring-trade")) || (c.k === "hear" && D.BUILDINGS[S.townTab].type !== "crow" && !q("ring-ask") && !!q("ring-talk"))).map((c) => c.id); };'
  + 'const tids = () => Array.from(document.querySelectorAll("#col-center [data-testid]")).map((e) => e.getAttribute("data-testid"));'
  + 'const dups = () => { const a = tids(); return a.filter((t, i) => a.indexOf(t) === i && a.lastIndexOf(t) !== i); };'
  // 中欄裡每一顆看得見、能按的鈕：中心點 elementFromPoint 是它自己（驗收 2，比照 devart3c 的 clickCheck；打烊時 pointer-events:none 的不算）
  + 'const cover = (scroll) => { const out = []; document.querySelectorAll("#col-center button, #col-center [data-a]").forEach((el) => {'
  + '  if (scroll) el.scrollIntoView({ block: "nearest" }); const r = el.getBoundingClientRect(), cs = getComputedStyle(el); if (r.width < 2 || r.height < 2 || cs.visibility === "hidden" || cs.pointerEvents === "none" || el.closest("[style*=\\"display:none\\"]")) return;'
  + '  const h = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); if (!h || !(el === h || el.contains(h))) out.push(el.getAttribute("data-testid") || el.textContent.trim().slice(0, 8)); }); return out; };';
const ev = (page, body) => page.evaluate('(() => {' + PRE + body + '})()');
const ui = (page, body) => ev(page, body + '; K.commit(); return true;');
// UI-D：工作台分三步（不在這一步的鈕 display:none）：先翻到它所在的那一步；不在工作台的鈕（入口卡）走掌櫃圖示環
const STEPTO = (t) => { const BN = window.SHL_BENCH, vis = () => { const e = document.querySelector('[data-testid="' + t + '"]'); return !!e && e.getClientRects().length > 0; }; if (vis() || !document.querySelector('.bench')) return; BN.act('step:-2'); for (let i = 0; i < 2 && !vis(); i++) BN.act('step:1'); };
const click = async (page, tid) => { await page.evaluate(STEPTO, tid); return tap(page, tid); };

async function open(browser, base, qs) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } });
  const page = await ctx.newPage();
  page.errs = [];
  page.on('console', (m) => { if (m.type() === 'error') page.errs.push(m.text()); });
  page.on('pageerror', (e) => page.errs.push(String(e)));
  await page.goto(base + 'index.html?seed=' + SEED + '&fresh=1&origin=drifter&fx=0&walk=0' + (qs || ''));
  await page.waitForSelector('[data-testid=town]');
  await ev(page, 'G._debug.calmWx(true); G._debug.forceWeather("clear"); if (G._debug.noSick) G._debug.noSick(true); G._debug.dyn(false); S.silver = 3000; return true;');
  return page;
}

(async () => {
  const srv = await serve();
  const base = 'http://127.0.0.1:' + srv.address().port + '/';
  const browser = await chromium.launch();
  const page = await open(browser, base);
  const errs = [];

  // ================= 資料：全部建築都登記了，表外的列出來 =================
  const reg = await ev(page, `const ids = Object.keys(D.BUILDINGS), types = Array.from(new Set(ids.map((b) => D.BUILDINGS[b].type)));
    return { n: ids.length, types, miss: types.filter((t) => !D.BP.BY_TYPE[t]), on: ids.filter((b) => !BP.on(D.BUILDINGS[b])) };`);
  check('[5.2] D.BUILDINGS 每一種類型都在 D.BP 登記（' + reg.n + ' 棟、' + reg.types.length + ' 種；規格寫 65 棟 15 種，九尾樓 qinglou 是之後加的）', reg.n >= 65 && !reg.miss.length && !reg.on.length, reg);

  // ================= 逐棟稽核（白天 10 點、夜裡 22 點各一輪） =================
  const AUDIT = (bid, hh) => `go(${JSON.stringify(bid)}, 3, ${hh}); const B = D.BUILDINGS[${JSON.stringify(bid)}];
    if (!S.townTab) return { bid: ${JSON.stringify(bid)}, refused: true, scene: S.scene };
    const box = (s) => { const e = document.querySelector(s); if (!e) return null; const r = e.getBoundingClientRect(), c = document.getElementById('col-center').getBoundingClientRect(); return [Math.round(r.top - c.top - document.getElementById('col-center').clientTop), Math.round(r.height)]; };
    const slots = Array.from(document.querySelectorAll('.bpslot')).map((e) => e.getAttribute('data-slot') + '@' + Math.round(e.getBoundingClientRect().left));
    return { bid: ${JSON.stringify(bid)}, type: B.type, head: box('.bphead'), body: box('.bpbody'), slots, keeper: BP.keeper(S, B), ring: !!q('ring'), small: !!q('bp-small'), all: BP.cards(S, B).map((c) => c.id), list: BP.entries(), who: !!(B && B.npc && D.NPCS[B.npc] && !(window.SHL_NPC && window.SHL_NPC.vacant && window.SHL_NPC.vacant(B.npc))), cards: cards(), sub: sub(), old: !!document.querySelector('.bbtns, .bpstat, .bpcard'), dup: dups(), cov: cover(), shut: !G.isOpen(S.townTab, S.t) };`;
  // UI-D：卡＝BP.cards 的那一項（環上、小面板上掛的就是它的 data-a／testid）；子頁用 BP.go 進
  const SUBCHK = (id) => `const el = ents().find((c) => c.id === "${id}"); if (!el) return { miss: true }; if (el.off) return { off: true };
    const a = el.a, tid = el.tid; if (a !== 'bp') return { act: a, tid };
    BP.go("${id}"); const r = { sub: sub(), crumb: q('bp-crumb') && q('bp-crumb').textContent, home: !!q('bp-home'), n: document.querySelectorAll('.bppage [data-testid], .bppage [data-a]').length, dup: dups(), cov: cover() }; BP.go(null); return r;`;
  const bad = [], acts = {}, perType = {};
  let nIn = 0, nOut = 0, nSub = 0, nCard = 0;
  for (const hh of [10, 22]) {
    for (const bid of await ev(page, `return Object.keys(D.BUILDINGS);`)) {
      const r = await ev(page, AUDIT(bid, hh));
      if (r.refused) { nOut++; if (hh === 10) perType[bid] = 'refused'; continue; }
      nIn++;
      // UI-D：狀態列（五格）、入口卡拆掉：有掌櫃＝首頁是圖示環，入口全在環上；沒有掌櫃＝小面板（≤6 項，照 BP.cards 的順序）
      const okFrame = r.head && r.head[0] === 0 && r.head[1] === 104 && r.body && r.body[0] === 140 && r.body[1] === 496 && !r.old && !r.slots.length && r.list.length <= 6
        && (r.sub !== 'home' ? r.list.length === 1 && !r.keeper && r.all.length === 1 : r.keeper ? r.ring && !r.small && JSON.stringify(r.cards) === JSON.stringify(r.all) : !r.ring && r.small && JSON.stringify(r.cards) === JSON.stringify((r.who ? ['talk'] : []).concat(r.all).slice(0, 6))); // ADDENDUM-1 第 2 條：有人在，小面板第一項是「說話」（算在 ≤6 內）
      if (!okFrame || r.dup.length || r.cov.length || !r.list.length) bad.push({ hh, bid, okFrame, dup: r.dup, cov: r.cov, list: r.list, all: r.all, cards: r.cards, sub: r.sub });
      if (hh === 10) perType[r.type] = (perType[r.type] || []).concat(bid);
      if (r.sub === 'home') {
        for (const id of r.list) {
          nCard++;
          const s = await ev(page, SUBCHK(id));
          if (s.act) { (acts[id] = acts[id] || new Set()).add(s.tid); continue; }
          if (s.off) { if (!r.shut && !/^bench:(duan|pi)$/.test(id)) bad.push({ hh, bid, id, off: 'card disabled while open' }); continue; }
          nSub++;
          const [k] = id.split(':');
          if (s.sub !== id || !s.home || !s.crumb || (s.n < 1 && k !== 'dyn') || s.dup.length || s.cov.length) bad.push({ hh, bid, id, k, s });
        }
      } else if (r.list.length === 1 && r.sub !== r.list[0]) bad.push({ hh, bid, single: r.sub, list: r.list });
    }
  }
  check('[驗收 1–3] 逐棟（白天＋夜裡）：標頭、主體在（UI-D：沒有狀態列、入口卡）；有掌櫃＝圖示環、入口都在環上，沒有掌櫃＝小面板 ≤6 項照順序；沒有重複的 testid、首頁沒有被蓋住的鈕', !bad.length, { nIn, nOut, bad: bad.slice(0, 6) });
  // UI-D：狀態列拿掉（SPEC-UI-D），「每一棟的狀態列五格 x 座標都一樣」那一條拿掉
  check('[4.4／驗收 2] 每張卡進對的子頁（麵包屑、‹ 首頁、內容都在），子頁裡每顆鈕中心點是它自己、testid 不重複', nSub >= 40 && !bad.some((b) => b.k), { nCard, nSub });
  const actT = Object.fromEntries(Object.keys(acts).map((k) => [k, Array.from(acts[k])]));
  check('[6.6] 工作台卡掛舊的 testid（藥爐 btn-open-furnace、鍛爐 btn-open-forge、皮架 btn-open-leather、符案 btn-open-fu、灶 inn-stove）；骰坊三張卡掛 casino-*；den 的行會卡', JSON.stringify(actT['bench:yao']) === '["btn-open-furnace"]' && JSON.stringify(actT['bench:peng']) === '["inn-stove"]' && JSON.stringify(actT['bench:fu']) === '["btn-open-fu"]' && JSON.stringify(actT['game:bj']) === '["casino-table"]' && JSON.stringify(actT.guild) === '["bp-card-guild"]', actT);
  check('[5.2] 16 種類型都進得去（後巷的鬼市沒引薦進不去，照 4.8 擋在門外）', Object.keys(perType).filter((k) => Array.isArray(perType[k])).length >= 16 && perType.houxiang_0 === 'refused', Object.keys(perType));

  // ================= 5.2 逐類型的入口（白天、資料不改的新局） =================
  const E = {};
  for (const bid of ['hy_market', 'hy_inn', 'yz_tea', 'sg_tent', 'fz06_1', 'yk08_1', 'yk08_0', 'hy_smith', 'px_quarter', 'hy_leather', 'hy_board', 'hy_shrine', 'zx_shrine', 'dy_tower', 'px_drill', 'yc_nest', 'px_medic', 'zx_dawn', 'luzhang_0', 'duanluwo_0', 'houxiang_1']) E[bid] = await ev(page, `go('${bid}', 4, 10); return { list: BP.entries(), sub: sub() };`);
  for (const bid of ['hx_dice', 'houxiang_4']) E[bid] = await ev(page, `go('${bid}', 4, 22); return { list: BP.entries(), sub: sub() };`);
  const L = (b) => E[b].list.join();
  // UI-D：只有一個入口也不直接開那一頁（有掌櫃＝首頁是圖示環；沒有掌櫃的還有行會、地方、官府，出小面板）：下面「直接是／直接開」改成首頁
  check('[5.2] market：天星分號＝買賣、暗處；礦戶收料（小攤只有買賣，UI-D：首頁是掌櫃的環）', L('hy_market') === 'shop,dark' && L('yk08_0') === 'shop' && E.yk08_0.sub === 'home', [E.hy_market, E.yk08_0]);
  check('[5.2] market 黑市：牙行沒到門檻只有暗處（偵察）（UI-D：首頁是掌櫃的環）', L('houxiang_1') === 'dark' && E.houxiang_1.sub === 'home', E.houxiang_1);
  check('[5.2] inn＝住宿、打聽、灶；tea＝住宿、打聽', L('hy_inn') === 'stay,hear,bench:peng' && L('yz_tea') === 'stay,hear', [E.hy_inn, E.yz_tea]);
  check('[5.2] bone：撿骨師＝買賣、住宿；水寨竹樓＝住宿、學藝；礦戶矮屋只有住宿（UI-D：首頁是掌櫃的環）', L('sg_tent') === 'shop,stay' && L('fz06_1') === 'stay,learn' && L('yk08_1') === 'stay' && E.yk08_1.sub === 'home', [E.sg_tent, E.fz06_1, E.yk08_1]);
  check('[5.2] smith：石記鐵鋪＝買賣、鍛爐、暗處；軍需帳沒有鍛爐；leather＝買賣、皮架', L('hy_smith') === 'shop,bench:duan,dark' && !/bench/.test(L('px_quarter')) && L('hy_leather') === 'shop,bench:pi', [E.hy_smith, E.px_quarter, E.hy_leather]);
  check('[5.2] board 只有委託、tower 只有遠望、drill 只有操練（UI-D：告示榜、望樓出小面板，操練場是掌櫃的環）', L('hy_board') === 'quest' && E.hy_board.sub === 'home' && L('dy_tower') === 'look' && E.dy_tower.sub === 'home' && L('px_drill') === 'drill' && E.px_drill.sub === 'home', [E.hy_board, E.dy_tower, E.px_drill]);
  check('[5.2] shrine：窯神廟＝祭祀、買賣、符案；鎮西神龕只有祭祀', L('hy_shrine') === 'pray,shop,bench:fu' && L('zx_shrine') === 'pray' && E.zx_shrine.sub === 'home', [E.hy_shrine, E.zx_shrine]);
  check('[5.2] crow＝打聽（回報、問天、辨傳聞）、學藝（鴉影）', L('yc_nest') === 'hear,learn', E.yc_nest);
  check('[5.2] medic（傷兵帳、鎮西破曉分營）＝治傷、藥爐、住宿', L('px_medic') === 'heal,bench:yao,stay' && L('zx_dawn') === 'heal,bench:yao,stay', [E.px_medic, E.zx_dawn]);
  check('[5.2] dice（夜裡）＝牌桌、搖錢匣、鬥坑、暗處；qinglou（九尾樓）只有一頁', L('hx_dice') === 'game:bj,game:slot,game:pit,dark' && L('houxiang_4') === 'ql' && E.houxiang_4.sub === 'home', [E.hx_dice, E.houxiang_4]);
  check('[4.2] den（守路棚、幫主屋）沒有自己的入口：行會、動靜做成卡（DEV-WILD-a：幫主屋另開「買賣」卡，沒引薦也能賣獸皮獸肉）', L('luzhang_0') === 'guild,dyn' && L('duanluwo_0') === 'shop,guild,dyn', [E.luzhang_0, E.duanluwo_0]);

  // 每種類型一張首頁截圖
  if (WANT_SHOTS) {
    let i = 1;
    for (const [bid, hh] of [['hy_market', 10], ['yk08_0', 10], ['houxiang_1', 22], ['hy_inn', 10], ['yz_tea', 10], ['sg_tent', 10], ['hy_apoth', 10], ['px_medic', 10], ['hy_smith', 10], ['hy_leather', 10], ['hy_board', 10], ['hy_shrine', 10], ['dy_tower', 10], ['px_drill', 10], ['yc_nest', 10], ['hx_dice', 22], ['luzhang_0', 10], ['houxiang_4', 22], ['yk08_1', 10]]) {
      await ev(page, `go('${bid}', 4, ${hh}); return 1;`);
      await shot(page, 'devui2d-' + String(i++).padStart(2, '0') + '-' + bid + '.jpg');
    }
  }

  // ================= 卡上的說明與捷徑 =================
  // UI-D：鍛爐在掌櫃環的「服務」：停用＝aria-disabled，原因寫在 hover（data-hov）最前面
  const sm = await ev(page, `go('hy_smith', 5, 10); TK.act('lv:svc'); const c = q('btn-open-forge'); return { dis: c.getAttribute('aria-disabled') === 'true', d: c.getAttribute('data-hov') };`);
  check('[6.5] 鍛爐卡：還沒入洪爐會反灰，原因寫在最前面（環上 hover 看得到）', sm.dis && /^鍛爐：要洪爐會匠徒以上/.test(sm.d), sm);
  // UI-D：「買柴」inn-wood 搬進住宿子頁
  const inn = await ev(page, `go('hy_inn', 5, 10); give('wood', 0); const w0 = G.countItem('wood'); BP.go('stay'); q('inn-wood').click(); const w1 = G.countItem('wood'); BP.go(null); if (!q('ring')) TK.open(); /* 2026-12-06 斜視角：回首頁＝回屋裡自己走、環收起，再走到掌櫃旁邊按 E */ TK.act('lv:svc'); return { w0, w1, stove: !!q('inn-stove') && q('inn-stove').getAttribute('aria-disabled') !== 'true' };`);
  check('[5.1] 客棧的「買柴」（inn-wood，同一個 svc；UI-D 搬進住宿子頁）：點了多一根柴；灶能用', inn.w1 === inn.w0 + 1 && inn.stove, inn);
  await click(page, 'inn-stove');
  const stove = await ev(page, `return { ov: S.overlay };`);
  check('[6.6] 灶卡＝原本的 inn-stove：打開烹食（S.overlay＝cook）', stove.ov === 'cook', stove);
  await ui(page, `G.setOverlay(null)`);

  // ================= 行會、官府、地方搬進面板 =================
  await ui(page, `go('hy_apoth', 6, 10); give('herb_zx', 6)`);
  await click(page, 'route-open-xuanhu');
  const g1 = await ev(page, `const ov = document.querySelector('.overlay'); return { ov: S.overlay, cls: ov && ov.className, tid: ov && ov.getAttribute('data-testid'), crumb: q('bp-crumb') && q('bp-crumb').textContent, title: q('route-title') && q('route-title').textContent, join: !!q('route-join'), head: !!q('bld-name'), home: !!q('bp-home'), dup: dups(), cov: cover() };`);
  check('[4.3／4.4] 行會（route-open-xuanhu，UI-D：在掌櫃環的「服務」）＝面板裡的行會子頁：標頭留著（狀態列拿掉），麵包屑「› 行會」，內容就是原本的（入會、階級、差事）', g1.ov === 'route' && /bpov/.test(g1.cls) && g1.tid === 'overlay-route' && g1.crumb === '› 行會' && /懸壺社/.test(g1.title) && g1.join && g1.head && g1.home && !g1.dup.length && !g1.cov.length, g1);
  await shot(page, 'devui2d-20-guild-sub.jpg');
  await click(page, 'route-join');
  const g2 = await ev(page, `return { ov: S.overlay, confirm: !!q('route-confirm') };`);
  check('[4.4] 行會子頁裡按鈕照舊（入會先問一句），還在面板裡', g2.ov === 'route' && g2.confirm, g2);
  await page.keyboard.press('Escape');
  const g3 = await ev(page, `return { ov: S.overlay, sub: sub(), tab: S.townTab };`);
  check('[4.4] Esc：行會子頁 → 首頁（不離開建築）', !g3.ov && g3.sub === 'home' && g3.tab === 'hy_apoth', g3);
  await ui(page, `go('hy_board', 6, 10); S.wanted.wang = Object.assign(S.wanted.wang || {}, { w: 2, tier: 1, charges: ['steal'] })`);
  await click(page, 'btn-law');
  const l1 = await ev(page, `const ov = document.querySelector('.overlay'); return { ov: S.overlay, cls: ov && ov.className, crumb: q('bp-crumb') && q('bp-crumb').textContent, title: !!q('law-title'), acts: Array.from(document.querySelectorAll('[data-testid^="law-law_"]')).map((e) => e.getAttribute('data-testid')), cov: cover() };`);
  // UI-D：狀態列拿掉，「被通緝時官府格字變紅」那一半拿掉（SPEC-UI-D）；官府在小面板上
  check('[4.3] 官府（btn-law，小面板）＝面板裡的官府子頁：這棟能辦的（繳罰金、自首）在最上面，下面是善惡與通緝', l1.ov === 'law' && /bpov/.test(l1.cls) && l1.crumb === '› 官府' && l1.title && l1.acts.includes('law-law_fine') && !l1.cov.length, l1);
  await shot(page, 'devui2d-21-board-law-sub.jpg');
  await click(page, 'bp-home');
  const l2 = await ev(page, `return { ov: S.overlay, sub: sub() };`);
  check('[4.4] 官府子頁的「‹ 首頁」回到首頁（UI-D：告示榜的小面板）', !l2.ov && l2.sub === 'home', l2);
  await ui(page, `S.wanted.wang.w = 0; S.wanted.wang.tier = 0; S.wanted.wang.charges = []`);
  await shot(page, 'devui2d-22-board-quest.jpg');
  await click(page, 'bp-st-place');
  const p1 = await ev(page, `return { sub: sub(), crumb: q('bp-crumb') && q('bp-crumb').textContent, donate: !!q('favor-donate'), line: !!document.querySelector('.bppage .bpline') };`);
  check('[4.3] 地方格＝地方子頁：捐輸（favor-donate）與好感說明', p1.sub === 'place' && p1.crumb === '› 地方' && p1.donate && p1.line, p1);
  await ui(page, `BP.go(null)`);

  // ================= den：守路棚 =================
  await ui(page, `go('luzhang_0', 6, 10)`);
  await shot(page, 'devui2d-23-luzhang-den.jpg');
  await click(page, 'bp-card-guild');
  const d1 = await ev(page, `return { ov: S.overlay, title: q('route-title') && q('route-title').textContent, crumb: q('bp-crumb') && q('bp-crumb').textContent };`);
  check('[4.2] 守路棚的行會卡＝窮奇寨的行會子頁（同 route-open-qiongqi）', d1.ov === 'route' && /窮奇寨/.test(d1.title) && d1.crumb === '› 行會', d1);
  await ui(page, `G.setOverlay(null)`);
  await click(page, 'bp-card-dyn');
  const d2 = await ev(page, `return { sub: sub(), opts: Array.from(document.querySelectorAll('[data-testid^="ev-"]')).map((e) => e.getAttribute('data-testid')), scene: S.scene };`);
  check('[4.2／4.5] 守路棚的動靜卡＝動靜子頁（不離開建築），拆路障等選項 ev-*', d2.sub === 'dyn' && d2.opts.length >= 1 && d2.scene === 'town', d2);
  await shot(page, 'devui2d-24-luzhang-dyn.jpg');

  // ================= 後巷（夜裡） =================
  await ui(page, `go('hx_dice', 6, 22)`);
  await click(page, 'casino-table');
  const x1 = await ev(page, `return { ov: S.overlay };`);
  check('[5.2] 骰坊（夜裡）牌桌卡＝原本的 casino-table：開湊廿一', x1.ov === 'casino_bj', x1);
  await ui(page, `G.setOverlay(null)`);
  // UI-D：三張在掌櫃環的「服務」：反灰＝aria-disabled，開門時間寫在 hover
  const x2 = await ev(page, `go('hx_dice', 6, 10); TK.act('lv:svc'); return { off: ents().filter((c) => c.off).map((c) => c.id), shut: q('shop-shut') && q('shop-shut').textContent, note: q('casino-table').getAttribute('data-hov'), dis: q('casino-table').getAttribute('aria-disabled') === 'true' };`);
  check('[4.8] 骰坊白天不開：牌桌、搖錢匣、鬥坑三張反灰寫開門時間；暗處（黑水的帳）照舊能按', JSON.stringify(x2.off) === '["game:bj","game:slot","game:pit"]' && /20:00 開門/.test(x2.shut) && /20:00 開門/.test(x2.note) && x2.dis, x2);
  await shot(page, 'devui2d-25-dice-shut.jpg');
  const ql = await ev(page, `go('houxiang_4', 6, 22); const s0 = S.silver; BP.go('ql'); q('ql-ask').click(); return { sub: sub(), spent: s0 - S.silver, ask: !!q('ql-ask') };`);
  check('[5.2] 九尾樓（夜裡）：樓裡那一頁（UI-D：從掌櫃環的「服務」進），打聽照舊（ql-ask 花錢）', ql.sub === 'ql' && ql.spent > 0, ql);
  await shot(page, 'devui2d-26-houxiang_4.jpg');
  const hx0 = await ev(page, `go('houxiang_0', 6, 22); return { tab: S.townTab };`);
  check('[4.8] 鬼市（沒引薦）擋在門外：不進面板', !hx0.tab, hx0);

  // ================= 軍醫類：藥爐卡開工作台、快煉列不在 =================
  await ui(page, `go('px_medic', 7, 10)`);
  const m1 = await ev(page, `TK.act('lv:svc'); const r = { strip: !!q('furnace-strip'), card: !!q('btn-open-furnace') && q('btn-open-furnace').classList.contains('rgb') }; TK.act('lv:svc'); return r;`); // UI-D：藥爐卡在掌櫃環的「服務」
  await click(page, 'btn-open-furnace');
  const m2 = await ev(page, `return { ov: S.overlay, bench: !!document.querySelector('.overlay.bench'), crumb: q('bp-crumb') && q('bp-crumb').textContent, strip: !!q('furnace-strip'), brew: document.querySelectorAll('[data-testid=btn-brew]').length };`);
  check('[6.6] 傷兵帳：快煉列拿掉；藥爐卡（btn-open-furnace）開整頁工作台（UI2-b），麵包屑「› 藥爐」', !m1.strip && m1.card && m2.ov === 'furnace' && m2.bench && m2.crumb === '› 藥爐' && !m2.strip && m2.brew === 1, { m1, m2 });
  await shot(page, 'devui2d-27-medic-bench.jpg');
  await page.keyboard.press('Escape');
  await click(page, 'bp-card-heal');
  const m3 = await ev(page, `return { sub: sub(), tids: ['svc-heal', 'svc-cleanse', 'svc-diag'].filter((t) => q(t)) };`);
  check('[5.1] 傷兵帳的治傷子頁＝治傷、清除侵蝕、看診', m3.sub === 'heal' && m3.tids.length === 3, m3);

  // ================= 對話面板打開時沒有重複的 testid =================
  // UI-D：對話面板換成掌櫃的圖示環（告示榜沒有掌櫃、不出環）；每一層打開時中欄都沒有重複的 testid
  const tk = [];
  for (const bid of ['hy_apoth', 'hy_board', 'hy_inn', 'hx_dice', 'luzhang_0']) {
    tk.push(await ev(page, `go('${bid}', 8, ${bid === 'hx_dice' ? 22 : 10}); const o = { bid: '${bid}', open: !!q('ring'), dup: dups(), talk: document.querySelectorAll('[data-testid=ring-talk]').length };
      if (o.open) ['talk', 'tip', 'trade', 'svc', 'hand'].forEach((lv) => { TK.act('lv:' + lv); o.dup = o.dup.concat(dups()); TK.act('lv:' + lv); }); return o;`));
  }
  check('[UI2-c 交接] 環打開時（每一層）：中欄沒有重複的 testid（對話只在環上一份）', tk.every((x) => (x.bid === 'hy_board' ? !x.open : x.open && x.talk === 1) && !x.dup.length), tk);
  await ev(page, `go('hy_apoth', 8, 10); TK.act('lv:talk'); return 1;`);
  await shot(page, 'devui2d-28-talk-open.jpg');

  // ================= 門路的「看見按鈕」：偷東西要點開暗處才算 =================
  const gd = await ev(page, `go('hy_market', 9, 10); K.commit(); const before = !!S.guide.h.an_steal; BP.go('dark'); K.commit(); return { before, after: !!S.guide.h.an_steal, from: S.guide.h.an_steal && S.guide.h.an_steal[1] };`);
  check('[定案二十 10] 門路 an_steal（偷東西）：進門不算看見，點開暗處才算', !gd.before && gd.after && gd.from === 'see', gd);

  // ================= 打烊（4.8，定案二十 11）=================
  // UI-D：入口卡換成 BP.cards（環上、小面板上掛的那幾項）
  const sh = await ev(page, `go('hy_inn', 9, 23.5); const C = ents(); return { shut: !G.isOpen(S.townTab, S.t), off: C.filter((c) => c.off).map((c) => c.id), talk: !!q('ring-talk') };`);
  const sh2 = await ev(page, `go('hy_smith', 9, 22); const C = ents(); return { shut: !G.isOpen(S.townTab, S.t), off: C.filter((c) => c.off).map((c) => c.id), on: C.filter((c) => !c.off).map((c) => c.id), tag: q('shop-shut') && q('shop-shut').textContent };`);
  check('[4.8／二十 11] 打烊：原本打烊時按不了的卡反灰（買賣、鍛爐），暗處照舊；標頭寫開門時間', sh2.shut && sh2.off.includes('shop') && sh2.on.includes('dark') && /開門/.test(sh2.tag), { sh, sh2 });
  await shot(page, 'devui2d-29-smith-shut.jpg');

  // ================= 規則不變：每種類型挑一棟做一件事（DEV-UI2-f：舊面板 ?bp=0 拿掉了；期望值是拿掉前舊面板與新面板都算出的指紋） =================
  const pNew = await open(browser, base);
  // guide.h 是門路的「看見」、guide.dot 是「有新的」紅點：新面板要點開暗處才看得見偷東西（定案二十 10），另比
  // DEV-WILD-b：主打在第一次換日時補上 S.wild.flag（連帶補出空的 S.wild）——指紋錄的是那之前的存檔，主打這一塊另由 tests/e2e-devwild.js 驗
  const SNAP = `const o = JSON.parse(JSON.stringify(S)); delete o.say; delete o.trade; delete o.meta; delete o.guide.h; delete o.guide.dot; if (o.wild) { delete o.wild.flag; const w = o.wild; if (!Object.keys(w.seen).length && !Object.keys(w.found).length && !Object.keys(w.cap).length && !w.opened) delete o.wild; } return JSON.stringify(o);`;
  const HEARD = `return Object.keys(S.guide.h).sort();`;
  // DEV-FOLK2：多了 32 個職位（沒有姓名的人改成有名字的人），整個 state 裡的 S.world.np（seats、各鎮 latent、next）、S.world.people、S.world.chron（與存檔的人名冊）跟著變，期望值重錄；
  // 把這三塊拿掉之後跟改之前（cc8d8e3）逐位一樣（九尾樓那一件另有 S.world.renlu.qlw 的 pid 往後挪 32）
  // UI-D：買賣卡拆掉，從掌櫃環的「交易」進買賣（ring-trade＝原本那張卡的 data-a）；其餘的卡在環的「服務」或小面板（tap 會走過去）
  // UI-D：期望值重錄。跟 UI-D 前逐項比過：只差行囊補成 25 格、換包囊那行日誌（「14 格」→「行囊負重上限 +12」）、S.hand 不再由右上「對路人下手」鈕順手建出來（連帶物件鍵的順序）
  // 2026-12-06 鎮上只有斜視角：期望值重錄。舊值用同一流程在 ?art=3（斜視角讓開、舊店面）重跑，本版與 344b2f2 算出的 16 個指紋逐一相同（規則沒動）；
  //   斜視角版逐案比過，銀兩、行囊、結果都一樣，差的只有斜視角那一側：早市三攤（S.shops／S.listed）、S.folk、早市多長出的人（S.world.people／np／chron 的 pid 往後挪）、開場說明一行、
  //   買賣視窗的日誌寫法（「剛才：買了…」）與它成交時記下的 S.stats.maxSilver／「手上有過三百兩、一千兩」里程碑（測試把銀設成 3000）
  const CASES = [ // [類型, 建築, 時, 準備, 要點的（卡）, 要點的鈕, 舊面板記下的指紋]
    ['market', 'hy_market', 10, '', ['ring-trade'], ['shop-0', 'btn-buy'], 'a11a866e:69646'],
    ['bone', 'sg_tent', 10, '', ['bp-card-stay'], ['svc-lodge'], 'b0190929:69987'],
    ['apoth', 'dy_apoth', 10, '', ['ring-trade'], ['shop-0', 'btn-buy'], '6d060d61:71674'],
    ['medic', 'px_medic', 10, 'S.hp = Math.max(1, S.hp - 20)', ['bp-card-heal'], ['svc-heal'], 'a1f3b4c6:72065'],
    ['smith', 'dy_smith', 10, '', ['ring-trade'], ['shop-1', 'btn-buy'], '13870e16:72190'],
    ['leather', 'hy_leather', 10, '', ['ring-trade'], ['shop-0', 'btn-buy'], '7b6b346d:72449'],
    ['inn', 'hy_inn', 20, '', ['bp-card-stay'], ['inn-rest'], '101c92fb:73844'],
    ['tea', 'yz_tea', 10, 'S.fatigue = 40', ['bp-card-stay'], ['svc-tea'], '67126550:74067'],
    ['board', 'hy_board', 10, '', [], ['@bounty'], '594671da:74219'],
    ['shrine', 'hy_shrine', 10, 'give("incense", 1)', ['bp-card-pray'], ['svc-offer'], 'f48fc989:74419'],
    ['tower', 'dy_tower', 10, '', [], ['svc-look'], 'ca873a89:74528'],
    ['drill', 'px_drill', 10, '', [], ['drill-dao'], 'f2e35ac7:74682'],
    ['crow', 'yc_nest', 10, 'S.codex.push(Object.keys(G.LORE().CODEX).find((k) => !S.codex.includes(k)))', ['bp-card-hear'], ['svc-report'], 'ae73db57:74945'],
    ['dice', 'hx_dice', 22, '', [], ['casino-slot'], '51020558:75273'],
    ['den', 'luzhang_0', 10, '', [], ['bp-card-guild'], '2399ea13:75510'],
    ['qinglou', 'houxiang_4', 22, '', [], ['ql-ask'], '71e11f73:76451'],
  ];
  // 合併 v2 那條線（拿掉說書人、乞兒；S.listed 多記裝備列）以後存檔變了，舊面板已拿掉無法再算：CASES 最後一欄的期望值重錄，只防之後的回歸
  const same = [];
  for (const [type, bid, hh, prep, cardsNew, both, want] of CASES) {
    await ev(pNew, `G.setOverlay(null); go('${bid}', 10, ${hh}); ${prep}; K.commit(); return 1;`);
    for (const t of cardsNew) await click(pNew, t);
    for (const t of both) {
      if (t === '@bounty') { const id = await ev(pNew, `BP.go('quest'); return Array.from(document.querySelectorAll('[data-testid^="bounty-"]')).map((e) => e.getAttribute('data-testid'))[0];`); await click(pNew, id); continue; }
      await click(pNew, t);
    }
    await ev(pNew, 'if (S.overlay === "trade") window.SHL_TRADE.close(true); return 1;');   // 2026-12-06 斜視角：灰窯的店是買賣視窗，買完關掉（玩家按 ✕）
    const fp = HREC(await ev(pNew, SNAP));
    same.push({ type, bid, same: fp === want, fp });
  }
  const hN = await ev(pNew, HEARD);
  check('[驗收 4] 16 種類型各一棟、同一個種子各做一件代表性的事：結算後 G.state 跟舊面板（bp=0，UI2-f 拿掉前記下的指紋）相同（門路的「看見」另比）', same.every((x) => x.same), same.filter((x) => !x.same).concat([{ n: same.length }]));
  check('[定案二十 10] 門路「看見」：比舊面板只少了偷東西（an_steal；舊面板一進店就在標頭，新面板在暗處子頁）', JSON.stringify(hN) === '["an_bj","jun_tiger","lie_skin","live_bed","roam_board","roam_crow","shang_peddler"]', hN);
  const did = await ev(pNew, `return { silver: S.silver, log: S.log.slice(-2).map((l) => l.text) };`);
  check('[驗收 4] 真的做了事（銀兩有動、日誌有字）', did.silver < 3000 && did.log.length === 2, did);
  errs.push(...pNew.errs);
  await pNew.context().close();

  // ================= 收尾 =================
  errs.push(...page.errs);
  check('[全程] 沒有 console 錯誤', !errs.length, errs.slice(0, 5));
  await browser.close(); srv.close();
  const fail = results.filter((r) => !r.ok).length;
  console.log('\n結果：' + (results.length - fail) + '/' + results.length + ' PASS' + (fail ? '，' + fail + ' FAIL' : ''));
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
