/* 《山海錄》DEV-UI2-d 其餘建築的入口 — 驗收（Node + Playwright，headless Chromium）
 * 用法：node tests/e2e-devui2d.js [--shots]
 *   --shots  另存 1280×720 JPEG 至 docs/evidence/shots-devui2d-1201/（可用環境變數 SHOTS_DIR 覆寫）
 * 依據：docs/specs/SPEC-UI2.md 第 5 節（每一種建築的入口）、第 4 節（三段式、入口卡、狀態列、子頁、打烊拒絕出缺）、
 *       「行會、官府、地方搬進面板」、9.2（testid 保留、bp=flat、bp=0）、第 12 節驗收 1–4（逐棟稽核）；第 13 節 Q1–Q9 甲。
 * 逐棟稽核用資料跑（D.BUILDINGS 全部，不寫死棟數）；不帶 bp=flat 的段落真的點卡、點狀態列。
 */
'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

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
  + 'const go = (bid, d, hh) => { G.setTab(null); at(D.BUILDINGS[bid].place, d, hh); G.setTab(bid); if (TK) TK.act("close"); };'
  + 'const give = (k, n) => G._debug.addItem({ k, n });'
  + 'const q = (t) => document.querySelector("[data-testid=\\"" + t + "\\"]");'
  + 'const sub = () => { const b = document.querySelector(".bpbody"); return b && b.getAttribute("data-sub"); };'
  + 'const cards = () => Array.from(document.querySelectorAll(".bpcard")).map((e) => e.getAttribute("data-bpk"));'
  + 'const tids = () => Array.from(document.querySelectorAll("#col-center [data-testid]")).map((e) => e.getAttribute("data-testid"));'
  + 'const dups = () => { const a = tids(); return a.filter((t, i) => a.indexOf(t) === i && a.lastIndexOf(t) !== i); };'
  // 中欄裡每一顆看得見、能按的鈕：中心點 elementFromPoint 是它自己（驗收 2，比照 devart3c 的 clickCheck；打烊時 pointer-events:none 的不算）
  + 'const cover = (scroll) => { const out = []; document.querySelectorAll("#col-center button, #col-center [data-a]").forEach((el) => {'
  + '  if (scroll) el.scrollIntoView({ block: "nearest" }); const r = el.getBoundingClientRect(), cs = getComputedStyle(el); if (r.width < 2 || r.height < 2 || cs.visibility === "hidden" || cs.pointerEvents === "none" || el.closest("[style*=\\"display:none\\"]")) return;'
  + '  const h = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); if (!h || !(el === h || el.contains(h))) out.push(el.getAttribute("data-testid") || el.textContent.trim().slice(0, 8)); }); return out; };';
const ev = (page, body) => page.evaluate('(() => {' + PRE + body + '})()');
const ui = (page, body) => ev(page, body + '; K.commit(); return true;');
const click = (page, tid) => page.click('[data-testid="' + tid + '"]');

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
    return { bid: ${JSON.stringify(bid)}, type: B.type, head: box('.bphead'), stat: box('.bpstat'), body: box('.bpbody'), slots, list: BP.entries(), cards: cards(), sub: sub(), old: !!document.querySelector('.bbtns'), dup: dups(), cov: cover(), shut: !G.isOpen(S.townTab, S.t) };`;
  const SUBCHK = (id) => `const el = document.querySelector('.bpcard[data-bpk="${id}"]'); if (!el) return { miss: true }; if (el.disabled) return { off: true };
    const a = el.getAttribute('data-a'), tid = el.getAttribute('data-testid'); if (a !== 'bp') return { act: a, tid };
    el.click(); const r = { sub: sub(), crumb: q('bp-crumb') && q('bp-crumb').textContent, home: !!q('bp-home'), n: document.querySelectorAll('.bppage [data-testid], .bppage [data-a]').length, dup: dups(), cov: cover() }; BP.go(null); return r;`;
  const bad = [], acts = {}, perType = {};
  let nIn = 0, nOut = 0, nSub = 0, nCard = 0;
  const xs0 = [];
  for (const hh of [10, 22]) {
    for (const bid of await ev(page, `return Object.keys(D.BUILDINGS);`)) {
      const r = await ev(page, AUDIT(bid, hh));
      if (r.refused) { nOut++; if (hh === 10) perType[bid] = 'refused'; continue; }
      nIn++;
      const xs = r.slots.map((s) => s.split('@')[1]).join();
      xs0.push(xs);
      const okFrame = r.head && r.head[0] === 0 && r.head[1] === 104 && r.stat && r.stat[0] >= 104 && r.body && r.body[0] === 140 && r.body[1] === 496 && !r.old
        && r.slots.map((s) => s.split('@')[0]).join() === 'fac,guild,place,dyn,law' && r.list.length <= 6 && (r.sub === 'home' ? JSON.stringify(r.cards) === JSON.stringify(r.list) : r.list.length === 1 && !r.cards.length);
      if (!okFrame || r.dup.length || r.cov.length || !r.list.length) bad.push({ hh, bid, okFrame, dup: r.dup, cov: r.cov, list: r.list, sub: r.sub });
      if (hh === 10) perType[r.type] = (perType[r.type] || []).concat(bid);
      if (r.sub === 'home') {
        for (const id of r.cards) {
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
  check('[驗收 1–3] 逐棟（白天＋夜裡）：三段在、狀態列五格照順序、入口卡 ≤6 照登記順序、沒有重複的 testid、首頁沒有被蓋住的鈕；只有一個入口時直接是那一頁', !bad.length, { nIn, nOut, bad: bad.slice(0, 6) });
  check('[驗收 3] 每一棟的狀態列五格 x 座標都一樣', new Set(xs0).size === 1, Array.from(new Set(xs0)));
  check('[4.4／驗收 2] 每張卡進對的子頁（麵包屑、‹ 首頁、內容都在），子頁裡每顆鈕中心點是它自己、testid 不重複', nSub >= 40 && !bad.some((b) => b.k), { nCard, nSub });
  const actT = Object.fromEntries(Object.keys(acts).map((k) => [k, Array.from(acts[k])]));
  check('[6.6] 工作台卡掛舊的 testid（藥爐 btn-open-furnace、鍛爐 btn-open-forge、皮架 btn-open-leather、符案 btn-open-fu、灶 inn-stove）；骰坊三張卡掛 casino-*；den 的行會卡', JSON.stringify(actT['bench:yao']) === '["btn-open-furnace"]' && JSON.stringify(actT['bench:peng']) === '["inn-stove"]' && JSON.stringify(actT['bench:fu']) === '["btn-open-fu"]' && JSON.stringify(actT['game:bj']) === '["casino-table"]' && JSON.stringify(actT.guild) === '["bp-card-guild"]', actT);
  check('[5.2] 16 種類型都進得去（後巷的鬼市沒引薦進不去，照 4.8 擋在門外）', Object.keys(perType).filter((k) => Array.isArray(perType[k])).length >= 16 && perType.houxiang_0 === 'refused', Object.keys(perType));

  // ================= 5.2 逐類型的入口（白天、資料不改的新局） =================
  const E = {};
  for (const bid of ['hy_market', 'hy_inn', 'yz_tea', 'sg_tent', 'fz06_1', 'yk08_1', 'yk08_0', 'hy_smith', 'px_quarter', 'hy_leather', 'hy_board', 'hy_shrine', 'zx_shrine', 'dy_tower', 'px_drill', 'yc_nest', 'px_medic', 'zx_dawn', 'luzhang_0', 'duanluwo_0', 'houxiang_1']) E[bid] = await ev(page, `go('${bid}', 4, 10); return { list: BP.entries(), sub: sub() };`);
  for (const bid of ['hx_dice', 'houxiang_4']) E[bid] = await ev(page, `go('${bid}', 4, 22); return { list: BP.entries(), sub: sub() };`);
  const L = (b) => E[b].list.join();
  check('[5.2] market：天星分號＝買賣、暗處；礦戶收料（小攤只有買賣）直接是買賣', L('hy_market') === 'shop,dark' && L('yk08_0') === 'shop' && E.yk08_0.sub === 'shop', [E.hy_market, E.yk08_0]);
  check('[5.2] market 黑市：牙行沒到門檻只有暗處（偵察）→ 直接開暗處', L('houxiang_1') === 'dark' && E.houxiang_1.sub === 'dark', E.houxiang_1);
  check('[5.2] inn＝住宿、打聽、灶；tea＝住宿、打聽', L('hy_inn') === 'stay,hear,bench:peng' && L('yz_tea') === 'stay,hear', [E.hy_inn, E.yz_tea]);
  check('[5.2] bone：撿骨師＝買賣、住宿；水寨竹樓＝住宿、學藝；礦戶矮屋只有住宿 → 直接是借宿', L('sg_tent') === 'shop,stay' && L('fz06_1') === 'stay,learn' && L('yk08_1') === 'stay' && E.yk08_1.sub === 'stay', [E.sg_tent, E.fz06_1, E.yk08_1]);
  check('[5.2] smith：石記鐵鋪＝買賣、鍛爐、暗處；軍需帳沒有鍛爐；leather＝買賣、皮架', L('hy_smith') === 'shop,bench:duan,dark' && !/bench/.test(L('px_quarter')) && L('hy_leather') === 'shop,bench:pi', [E.hy_smith, E.px_quarter, E.hy_leather]);
  check('[5.2] board 只有委託 → 不出首頁；tower 只有遠望、drill 只有操練 → 直接開', L('hy_board') === 'quest' && E.hy_board.sub === 'quest' && E.dy_tower.sub === 'look' && E.px_drill.sub === 'drill', [E.hy_board, E.dy_tower, E.px_drill]);
  check('[5.2] shrine：窯神廟＝祭祀、買賣、符案；鎮西神龕只有祭祀', L('hy_shrine') === 'pray,shop,bench:fu' && L('zx_shrine') === 'pray' && E.zx_shrine.sub === 'pray', [E.hy_shrine, E.zx_shrine]);
  check('[5.2] crow＝打聽（回報、問天、辨傳聞）、學藝（鴉影）', L('yc_nest') === 'hear,learn', E.yc_nest);
  check('[5.2] medic（傷兵帳、鎮西破曉分營）＝治傷、藥爐、住宿', L('px_medic') === 'heal,bench:yao,stay' && L('zx_dawn') === 'heal,bench:yao,stay', [E.px_medic, E.zx_dawn]);
  check('[5.2] dice（夜裡）＝牌桌、搖錢匣、鬥坑、暗處；qinglou（九尾樓）只有一頁', L('hx_dice') === 'game:bj,game:slot,game:pit,dark' && L('houxiang_4') === 'ql' && E.houxiang_4.sub === 'ql', [E.hx_dice, E.houxiang_4]);
  check('[4.2] den（守路棚、幫主屋）沒有自己的入口：行會、動靜做成卡', L('luzhang_0') === 'guild,dyn' && L('duanluwo_0') === 'guild,dyn', [E.luzhang_0, E.duanluwo_0]);

  // 每種類型一張首頁截圖
  if (WANT_SHOTS) {
    let i = 1;
    for (const [bid, hh] of [['hy_market', 10], ['yk08_0', 10], ['houxiang_1', 22], ['hy_inn', 10], ['yz_tea', 10], ['sg_tent', 10], ['hy_apoth', 10], ['px_medic', 10], ['hy_smith', 10], ['hy_leather', 10], ['hy_board', 10], ['hy_shrine', 10], ['dy_tower', 10], ['px_drill', 10], ['yc_nest', 10], ['hx_dice', 22], ['luzhang_0', 10], ['houxiang_4', 22], ['yk08_1', 10]]) {
      await ev(page, `go('${bid}', 4, ${hh}); return 1;`);
      await shot(page, 'devui2d-' + String(i++).padStart(2, '0') + '-' + bid + '.jpg');
    }
  }

  // ================= 卡上的說明與捷徑 =================
  const sm = await ev(page, `go('hy_smith', 5, 10); const c = q('btn-open-forge'); return { dis: c.disabled, d: c.querySelector('.bpd').textContent, key: document.querySelector('.bpkeys').textContent };`);
  check('[6.5] 鍛爐卡：還沒入洪爐會反灰，原因寫在最前面（卡上看得到）', sm.dis && /^要洪爐會匠徒以上/.test(sm.d), sm);
  const inn = await ev(page, `go('hy_inn', 5, 10); give('wood', 0); const w0 = G.countItem('wood'); q('inn-wood').click(); return { w0, w1: G.countItem('wood'), stove: !q('inn-stove').disabled };`);
  check('[5.1] 客棧的灶卡旁邊是「買柴」（inn-wood，同一個 svc）：點了多一根柴', inn.w1 === inn.w0 + 1 && inn.stove, inn);
  await click(page, 'inn-stove');
  const stove = await ev(page, `return { ov: S.overlay };`);
  check('[6.6] 灶卡＝原本的 inn-stove：打開烹食（S.overlay＝cook）', stove.ov === 'cook', stove);
  await ui(page, `G.setOverlay(null)`);

  // ================= 行會、官府、地方搬進面板 =================
  await ui(page, `go('hy_apoth', 6, 10); give('herb_zx', 6)`);
  await click(page, 'route-open-xuanhu');
  const g1 = await ev(page, `const ov = document.querySelector('.overlay'); return { ov: S.overlay, cls: ov && ov.className, tid: ov && ov.getAttribute('data-testid'), crumb: q('bp-crumb') && q('bp-crumb').textContent, title: q('route-title') && q('route-title').textContent, join: !!q('route-join'), head: !!q('bld-name'), stat: !!q('bp-stat'), home: !!q('bp-home'), dup: dups(), cov: cover() };`);
  check('[4.3／4.4] 狀態列的行會格（route-open-xuanhu）＝面板裡的行會子頁：標頭與狀態列留著，麵包屑「› 行會」，內容就是原本的（入會、階級、差事）', g1.ov === 'route' && /bpov/.test(g1.cls) && g1.tid === 'overlay-route' && g1.crumb === '› 行會' && /懸壺社/.test(g1.title) && g1.join && g1.head && g1.stat && g1.home && !g1.dup.length && !g1.cov.length, g1);
  await shot(page, 'devui2d-20-guild-sub.jpg');
  await click(page, 'route-join');
  const g2 = await ev(page, `return { ov: S.overlay, confirm: !!q('route-confirm') };`);
  check('[4.4] 行會子頁裡按鈕照舊（入會先問一句），還在面板裡', g2.ov === 'route' && g2.confirm, g2);
  await page.keyboard.press('Escape');
  const g3 = await ev(page, `return { ov: S.overlay, sub: sub(), tab: S.townTab };`);
  check('[4.4] Esc：行會子頁 → 首頁（不離開建築）', !g3.ov && g3.sub === 'home' && g3.tab === 'hy_apoth', g3);
  await ui(page, `go('hy_board', 6, 10); S.wanted.wang = Object.assign(S.wanted.wang || {}, { w: 2, tier: 1, charges: ['steal'] })`);
  await click(page, 'btn-law');
  const l1 = await ev(page, `const ov = document.querySelector('.overlay'); return { ov: S.overlay, cls: ov && ov.className, crumb: q('bp-crumb') && q('bp-crumb').textContent, title: !!q('law-title'), acts: Array.from(document.querySelectorAll('[data-testid^="law-law_"]')).map((e) => e.getAttribute('data-testid')), red: q('btn-law').classList.contains('red'), cov: cover() };`);
  check('[4.3] 官府格（btn-law）＝面板裡的官府子頁：這棟能辦的（繳罰金、自首）在最上面，下面是善惡與通緝；被通緝時格子字變紅', l1.ov === 'law' && /bpov/.test(l1.cls) && l1.crumb === '› 官府' && l1.title && l1.acts.includes('law-law_fine') && l1.red && !l1.cov.length, l1);
  await shot(page, 'devui2d-21-board-law-sub.jpg');
  await click(page, 'bp-home');
  const l2 = await ev(page, `return { ov: S.overlay, sub: sub() };`);
  check('[4.4] 官府子頁的「‹ 首頁」回到委託單（委託是唯一入口）', !l2.ov && l2.sub === 'quest', l2);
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
  const x2 = await ev(page, `go('hx_dice', 6, 10); return { off: Array.from(document.querySelectorAll('.bpcard')).filter((c) => c.disabled).map((c) => c.getAttribute('data-bpk')), shut: q('shop-shut') && q('shop-shut').textContent, note: q('casino-table').textContent };`);
  check('[4.8] 骰坊白天不開：牌桌、搖錢匣、鬥坑三張反灰寫開門時間；暗處（黑水的帳）照舊能按', JSON.stringify(x2.off) === '["game:bj","game:slot","game:pit"]' && /20:00 開門/.test(x2.shut) && /20:00 開門/.test(x2.note), x2);
  await shot(page, 'devui2d-25-dice-shut.jpg');
  const ql = await ev(page, `go('houxiang_4', 6, 22); const s0 = S.silver; q('ql-ask').click(); return { sub: sub(), spent: s0 - S.silver, ask: !!q('ql-ask') };`);
  check('[5.2] 九尾樓（夜裡）直接是樓裡那一頁，打聽照舊（ql-ask 花錢）', ql.sub === 'ql' && ql.spent > 0, ql);
  await shot(page, 'devui2d-26-houxiang_4.jpg');
  const hx0 = await ev(page, `go('houxiang_0', 6, 22); return { tab: S.townTab };`);
  check('[4.8] 鬼市（沒引薦）擋在門外：不進面板', !hx0.tab, hx0);

  // ================= 軍醫類：藥爐卡開工作台、快煉列不在 =================
  await ui(page, `go('px_medic', 7, 10)`);
  const m1 = await ev(page, `return { strip: !!q('furnace-strip'), card: q('btn-open-furnace') && q('btn-open-furnace').classList.contains('bpcard') };`);
  await click(page, 'btn-open-furnace');
  const m2 = await ev(page, `return { ov: S.overlay, bench: !!document.querySelector('.overlay.bench'), crumb: q('bp-crumb') && q('bp-crumb').textContent, strip: !!q('furnace-strip'), brew: document.querySelectorAll('[data-testid=btn-brew]').length };`);
  check('[6.6] 傷兵帳：快煉列拿掉；藥爐卡（btn-open-furnace）開整頁工作台（UI2-b），麵包屑「› 藥爐」', !m1.strip && m1.card && m2.ov === 'furnace' && m2.bench && m2.crumb === '› 藥爐' && !m2.strip && m2.brew === 1, { m1, m2 });
  await shot(page, 'devui2d-27-medic-bench.jpg');
  await page.keyboard.press('Escape');
  await click(page, 'bp-card-heal');
  const m3 = await ev(page, `return { sub: sub(), tids: ['svc-heal', 'svc-cleanse', 'svc-diag'].filter((t) => q(t)) };`);
  check('[5.1] 傷兵帳的治傷子頁＝治傷、清除侵蝕、看診', m3.sub === 'heal' && m3.tids.length === 3, m3);

  // ================= 對話面板打開時沒有重複的 testid =================
  const tk = [];
  for (const bid of ['hy_apoth', 'hy_board', 'hy_inn', 'hx_dice', 'luzhang_0']) {
    await ev(page, `go('${bid}', 8, ${bid === 'hx_dice' ? 22 : 10}); return 1;`);
    await click(page, 'btn-talk');
    tk.push(await ev(page, `return { bid: '${bid}', open: !!q('talk-panel'), dup: dups(), talk: document.querySelectorAll('[data-testid=btn-talk]').length };`));
    await ui(page, `TK.act('close')`);
  }
  check('[UI2-c 交接] 對話面板打開時：中欄沒有重複的 testid（btn-talk、打點只在面板裡一份）', tk.every((x) => x.open && !x.dup.length && x.talk === 1), tk);
  await ev(page, `go('hy_apoth', 8, 10); return 1;`); await click(page, 'btn-talk');
  await shot(page, 'devui2d-28-talk-open.jpg');
  await ui(page, `TK.act('close')`);

  // ================= 門路的「看見按鈕」：偷東西要點開暗處才算 =================
  const gd = await ev(page, `go('hy_market', 9, 10); K.commit(); const before = !!S.guide.h.an_steal; BP.go('dark'); K.commit(); return { before, after: !!S.guide.h.an_steal, from: S.guide.h.an_steal && S.guide.h.an_steal[1] };`);
  check('[定案二十 10] 門路 an_steal（偷東西）：進門不算看見，點開暗處才算', !gd.before && gd.after && gd.from === 'see', gd);

  // ================= 打烊（4.8，定案二十 11）=================
  const sh = await ev(page, `go('hy_inn', 9, 23.5); const C = Array.from(document.querySelectorAll('.bpcard')); return { shut: !G.isOpen(S.townTab, S.t), off: C.filter((c) => c.disabled).map((c) => c.getAttribute('data-bpk')), talk: !q('btn-talk').disabled };`);
  const sh2 = await ev(page, `go('hy_smith', 9, 22); const C = Array.from(document.querySelectorAll('.bpcard')); return { shut: !G.isOpen(S.townTab, S.t), off: C.filter((c) => c.disabled).map((c) => c.getAttribute('data-bpk')), on: C.filter((c) => !c.disabled).map((c) => c.getAttribute('data-bpk')), tag: q('shop-shut') && q('shop-shut').textContent };`);
  check('[4.8／二十 11] 打烊：原本打烊時按不了的卡反灰（買賣、鍛爐），暗處照舊；標頭寫開門時間', sh2.shut && sh2.off.includes('shop') && sh2.on.includes('dark') && /開門/.test(sh2.tag), { sh, sh2 });
  await shot(page, 'devui2d-29-smith-shut.jpg');

  // ================= 規則不變：每種類型挑一棟，舊面板與新面板各做一件事 =================
  const pOld = await open(browser, base, '&bp=0'), pNew = await open(browser, base);
  // guide.h 是門路的「看見」、guide.dot 是「有新的」紅點：新面板要點開暗處才看得見偷東西（定案二十 10），另比
  const SNAP = `const o = JSON.parse(JSON.stringify(S)); delete o.say; delete o.trade; delete o.meta; delete o.guide.h; delete o.guide.dot; return JSON.stringify(o);`;
  const HEARD = `return Object.keys(S.guide.h).sort();`;
  const CASES = [ // [類型, 建築, 時, 準備, 新面板要點的（卡）, 兩邊都點的]
    ['market', 'hy_market', 10, '', ['bp-card-shop'], ['shop-0', 'btn-buy']],
    ['bone', 'sg_tent', 10, '', ['bp-card-stay'], ['svc-lodge']],
    ['apoth', 'dy_apoth', 10, '', ['bp-card-shop'], ['shop-0', 'btn-buy']],
    ['medic', 'px_medic', 10, 'S.hp = Math.max(1, S.hp - 20)', ['bp-card-heal'], ['svc-heal']],
    ['smith', 'dy_smith', 10, '', ['bp-card-shop'], ['shop-1', 'btn-buy']],
    ['leather', 'hy_leather', 10, '', ['bp-card-shop'], ['shop-0', 'btn-buy']],
    ['inn', 'hy_inn', 20, '', ['bp-card-stay'], ['inn-rest']],
    ['tea', 'yz_tea', 10, 'S.fatigue = 40', ['bp-card-stay'], ['svc-tea']],
    ['board', 'hy_board', 10, '', [], ['@bounty']],
    ['shrine', 'hy_shrine', 10, 'give("incense", 1)', ['bp-card-pray'], ['svc-offer']],
    ['tower', 'dy_tower', 10, '', [], ['svc-look']],
    ['drill', 'px_drill', 10, '', [], ['drill-dao']],
    ['crow', 'yc_nest', 10, 'S.codex.push(Object.keys(G.LORE().CODEX).find((k) => !S.codex.includes(k)))', ['bp-card-hear'], ['svc-report']],
    ['dice', 'hx_dice', 22, '', [], ['casino-slot']],
    ['den', 'luzhang_0', 10, '', [], ['@guild']],
    ['qinglou', 'houxiang_4', 22, '', [], ['ql-ask']],
  ];
  const same = [];
  for (const [type, bid, hh, prep, cardsNew, both] of CASES) {
    const SET = `G.setOverlay(null); go('${bid}', 10, ${hh}); ${prep}; K.commit(); return 1;`;
    await ev(pOld, SET); await ev(pNew, SET);
    for (const t of cardsNew) await click(pNew, t);
    for (const t of both) {
      if (t === '@bounty') { const id = await ev(pNew, `return Array.from(document.querySelectorAll('[data-testid^="bounty-"]')).map((e) => e.getAttribute('data-testid'))[0];`); await click(pNew, id); await ev(pOld, `q('${id}').click(); return 1;`); continue; }
      if (t === '@guild') { await click(pNew, 'bp-card-guild'); await ev(pOld, `q('route-open-qiongqi').click(); return 1;`); continue; }
      await click(pNew, t); await ev(pOld, `q('${t}').click(); return 1;`); // 舊面板有的鈕被蓋住（規格 2.6），直接觸發
    }
    const a = await ev(pNew, SNAP), b = await ev(pOld, SNAP);
    const diff = (() => { const x = JSON.parse(a), y = JSON.parse(b); return Object.keys(x).filter((k) => JSON.stringify(x[k]) !== JSON.stringify(y[k])).map((k) => (x[k] && typeof x[k] === 'object' ? k + ':' + Object.keys(x[k]).filter((j) => JSON.stringify(x[k][j]) !== JSON.stringify(y[k][j])).map((j) => j + '=' + JSON.stringify(x[k][j]) + '/' + JSON.stringify(y[k][j])).join(',') : k)); })();
    same.push({ type, bid, same: a === b, diff });
  }
  const hN = await ev(pNew, HEARD), hO = await ev(pOld, HEARD);
  check('[驗收 4] 16 種類型各一棟、同一個種子：舊面板（bp=0）與新面板各做一件代表性的事，結算後 G.state 相同（門路的「看見」另比）', same.every((x) => x.same), same.filter((x) => !x.same).concat([{ n: same.length }]));
  check('[定案二十 10] 門路「看見」的差別只有偷東西（an_steal）：舊面板一進店就在標頭，新面板在暗處子頁', hO.filter((k) => !hN.includes(k)).every((k) => k === 'an_steal') && hN.every((k) => hO.includes(k)), { onlyOld: hO.filter((k) => !hN.includes(k)) });
  const did = await ev(pNew, `return { silver: S.silver, log: S.log.slice(-2).map((l) => l.text) };`);
  check('[驗收 4] 新面板那邊真的做了事（銀兩有動、日誌有字）', did.silver < 3000 && did.log.length === 2, did);
  if (WANT_SHOTS) { // 改前改後對照（同一棟、同一刻）
    for (const [bid, hh, n] of [['hy_board', 10, 30], ['hy_inn', 10, 31], ['hx_dice', 22, 32], ['luzhang_0', 10, 33]]) {
      await ev(pOld, `G.setOverlay(null); go('${bid}', 11, ${hh}); return 1;`); await ev(pNew, `G.setOverlay(null); go('${bid}', 11, ${hh}); return 1;`);
      await shot(pOld, 'devui2d-' + n + 'a-' + bid + '-before-bp0.jpg'); await shot(pNew, 'devui2d-' + n + 'b-' + bid + '-after.jpg');
    }
  }
  // ?bp=0：舊面板
  const o0 = [];
  for (const bid of ['hy_market', 'hy_inn', 'hy_board', 'hx_dice', 'luzhang_0', 'px_medic', 'houxiang_4']) o0.push(await ev(pOld, `go('${bid}', 12, 22); return [!!document.querySelector('.bbtns'), !document.querySelector('.bphead')];`));
  await ev(pOld, `go('hy_board', 12, 10); return 1;`); await click(pOld, 'btn-law');
  const o1 = await ev(pOld, `const ov = document.querySelector('.overlay'); return ov && ov.className;`);
  check('[Q2 甲] ?bp=0：每種類型都是舊面板（右欄 .bbtns），官府照舊是浮層', o0.every((x) => x[0] && x[1]) && o1 === 'overlay', { o0, o1 });
  errs.push(...pOld.errs, ...pNew.errs);
  await pOld.context().close(); await pNew.context().close();

  // ================= ?bp=flat：全部建築的 testid 跟舊面板一樣點得到 =================
  const po = await open(browser, base, '&bp=0'), pf = await open(browser, base, '&bp=flat');
  const miss = [], covF = [];
  for (const hh of [10, 22]) {
    for (const bid of await ev(po, `return Object.keys(D.BUILDINGS);`)) {
      const T = `go('${bid}', 13, ${hh}); return S.townTab ? Array.from(new Set(tids())) : [];`;
      const a = await ev(po, T), b = await ev(pf, T);
      const m = a.filter((t) => !b.includes(t)); if (m.length) miss.push([hh, bid, m]);
      const c = await ev(pf, `return S.townTab ? { dup: dups(), cov: cover(true) } : { dup: [], cov: [] };`);
      if (c.dup.length || c.cov.length) covF.push([hh, bid, c]);
    }
  }
  check('[9.2／Q7 甲] bp=flat：每一棟（白天＋夜裡）舊面板的 testid 都在', !miss.length, miss.slice(0, 5));
  check('[9.2／Q7 甲] bp=flat：每一棟的鈕捲到看得見時都點得到（中心點是它自己）、testid 不重複', !covF.length, covF.slice(0, 5));
  await ev(pf, `go('hy_board', 14, 10); return 1;`); await click(pf, 'btn-law');
  const f1 = await ev(pf, `const ov = document.querySelector('.overlay'); return { cls: ov && ov.className, ov: S.overlay };`);
  check('[9.2] bp=flat：官府照舊是浮層（既有測試不用改）', f1.ov === 'law' && f1.cls === 'overlay', f1);
  errs.push(...po.errs, ...pf.errs);
  await po.context().close(); await pf.context().close();

  // ================= 收尾 =================
  errs.push(...page.errs);
  check('[全程] 沒有 console 錯誤', !errs.length, errs.slice(0, 5));
  await browser.close(); srv.close();
  const fail = results.filter((r) => !r.ok).length;
  console.log('\n結果：' + (results.length - fail) + '/' + results.length + ' PASS' + (fail ? '，' + fail + ' FAIL' : ''));
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
