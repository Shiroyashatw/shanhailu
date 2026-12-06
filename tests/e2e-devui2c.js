/* 《山海錄》DEV-UI2-c 對人的動作清單＋對話面板＋場景裡點人的小選單 — 驗收（Node + Playwright，headless Chromium）
 * 用法：node tests/e2e-devui2c.js [--shots]
 *   --shots  另存 1280×720 JPEG 至 docs/evidence/shots-devui2c-1201/（可用環境變數 SHOTS_DIR 覆寫）
 * 依據：docs/specs/SPEC-UI2.md 第 7 節（一份清單、過濾、對話面板、面板版與場景版共用）、第 8 節、9.2、第 12 節驗收 7、8；
 *       第 13 節定案 Q2（?bp=0）、Q5（成功率只留現有的）、Q6（打點不離開建築）、Q7（?bp=flat）甲；?bp=0、?bp=flat 在 DEV-UI2-f 拿掉，對照改成固定的期望值。
 * 這一套不帶 bp=flat：真的點說話、點人、點選單。
 */
'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const { hash: HREC, tap } = require('./lib-bp'); // DEV-UI2-f：結算指紋

const ROOT = path.resolve(__dirname, '..');
const SHOTS = process.env.SHOTS_DIR ? path.resolve(ROOT, process.env.SHOTS_DIR) : path.join(ROOT, 'docs/evidence/shots-devui2c-1201');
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
  console.log((ok ? 'PASS' : 'FAIL') + '  ' + name + (detail !== undefined && detail !== '' && !ok ? '  — ' + (typeof detail === 'string' ? detail : JSON.stringify(detail)) : ''));
}
async function shot(page, name) {
  if (!WANT_SHOTS) return;
  fs.mkdirSync(SHOTS, { recursive: true });
  await page.evaluate(() => document.querySelectorAll('.feel-banner').forEach((e) => e.remove()));
  await page.screenshot({ path: path.join(SHOTS, name), type: 'jpeg', quality: 80 });
}

const PRE = 'const G = window.SHL, D = window.SHL_DATA, K = G._k, N = window.SHL_NPC, T = N._t, PPL = window.SHL_PPL, TK = window.SHL_TALK, B2 = window.SHL_NPCB2, CH = window.SHL_CHILD; let S = G.state;'
  + 'if (!window.__W0) window.__W0 = K.wrnd;'
  + 'const wAs = (m) => { K.wrnd = (tag, d, i) => { for (const k in m) if (String(tag).indexOf(k) === 0) return m[k]; return window.__W0(tag, d, i); }; };'
  + 'const wReset = () => { K.wrnd = window.__W0; };'
  + 'const keep = () => { S.food = 100; S.fat = 0; S.cold = 0; S.hp = G.maxHp(); };'
  + 'const at = (loc, d, hh) => { G.setOverlay(null); S.overlay = null; S.event = null; S.combat = null; S.scene = "town"; S.street = null; S.townTab = null; S.t = (d - 1) * 1440 + Math.round(hh * 60); keep(); K.enterNode(loc); };'
  + 'const day = () => G.dayOf(S.t);'
  + 'const H = (x) => N.holderOf(x);'
  + 'const setRl = (x, f, q, c) => N.relSet(x, (r) => { r[0] = f; r[1] = q || 0; r[2] = c || 0; }, "test", { quiet: true });'
  + 'const q = (t) => document.querySelector("[data-testid=\\"" + t + "\\"]");'
  + 'const inBld = (bid) => { G.setTab(bid); if (window.SHL_ISO && window.SHL_ISO.on() && !q("ring")) TK.open(); };' // 2026-12-06 鎮上只有斜視角：屋裡要走到掌櫃旁邊按 E 才開環，這裡直接開（＝舊面板一進門就開）
  + 'const ids = (L) => L.map((x) => x.tid);'
  + 'const panelIds = () => Array.from(document.querySelectorAll(".tkp .tki")).map((b) => b.getAttribute("data-testid"));'
  + 'const grps = () => Array.from(document.querySelectorAll(".tkp .tkrow")).map((r) => r.getAttribute("data-testid").slice(9));'
  // UI-D：點人＝圖示環。ringAll：環第一層＋打點／交易／下手第二層上「原本那顆鈕」的 testid；ringWant：SHL_PPL.acts 裡該出現在第二層的（閒聊、下手、打聽另有環上的鈕）
  + 'const rowIds = (r) => Array.from(document.querySelectorAll("[data-testid=ring-" + (r || "l2") + "] .rgb")).map((b) => b.getAttribute("data-testid")).filter((t) => !/^ring-(back|more)$/.test(t));'
  + 'const ringAll = () => { if (!q("ring")) return null; const l1 = rowIds("l1"), items = []; ["tip", "trade", "hand"].forEach((lv) => { if (lv !== "tip" && !l1.includes("ring-" + lv)) return; TK.act("lv:" + lv); rowIds().forEach((t) => { if (!/^ring-/.test(t)) items.push(t); }); TK.act("lv:" + lv); }); return { l1, items }; };'
  + 'const ringWant = (L) => L.filter((x) => !/^(btn-talk|folk-talk|kid-talk|hand-act)$/.test(x.tid) && x.grp !== "ask").map((x) => x.tid);'
  + 'const sameSet = (a, b) => JSON.stringify(a.slice().sort()) === JSON.stringify(b.slice().sort());'
  + 'const famTip = () => (q("ring-fam") || {}).title || "";'
  + 'const setTemper = (p, t) => { for (let f = 1; f < 5000; f++) { p.face = f; if (N.temper(p) === t) return true; } return false; };'
  + 'const setAge = (p, a) => { p.born = day() - a * 120; };'
  + 'const actsOf = (who, bid) => PPL.acts(who, bid ? { where: "bld", bid } : { where: "street" });'
  + 'const snap = (keepEv, noEq) => { K.commit(); const s = JSON.parse(JSON.stringify(G.state)); ["say", "log", "street", "meta", "scene", "townTab", "trade"].concat(keepEv ? [] : ["event"]).forEach((k) => delete s[k]); if (noEq) Object.keys(s.listed || {}).forEach((b) => { s.listed[b] = s.listed[b].filter((r) => r.it.k !== "eq"); }); return JSON.stringify(s) + "|" + localStorage.getItem(G.SAVE_KEY + ".people"); };';
const ev = (page, body) => page.evaluate('(() => {' + PRE + body + '})()');
const ui = (page, body) => ev(page, body + '; K.commit(); return true;');
// 兩份狀態第一個不一樣的地方（前後各 80 字）
const diff = (a, b) => { let i = 0; while (i < a.length && a[i] === b[i]) i++; return [a.slice(Math.max(0, i - 80), i + 80), b.slice(Math.max(0, i - 80), i + 80)]; };
const sameSet = (a, b) => JSON.stringify(a.slice().sort()) === JSON.stringify(b.slice().sort()); // UI-D：環上第二層的項目與 SHL_PPL.acts 比集合（環照層分，順序不同）
// UI-D：工作台分三步（不在這一步的鈕 display:none）：先翻到它所在的那一步；不在工作台的鈕（入口卡）走掌櫃圖示環
const STEPTO = (t) => { const BN = window.SHL_BENCH, vis = () => { const e = document.querySelector('[data-testid="' + t + '"]'); return !!e && e.getClientRects().length > 0; }; if (vis() || !document.querySelector('.bench')) return; BN.act('step:-2'); for (let i = 0; i < 2 && !vis(); i++) BN.act('step:1'); };
const click = async (page, tid) => { await page.evaluate(STEPTO, tid); return tap(page, tid); };

async function s3Ready(page) { for (let i = 0; i < 400; i++) { const s = await page.evaluate(() => window.SHL_STAGE3D.status()); if (s !== 'loading') return s; await page.waitForTimeout(40); } return 'timeout'; }
// 立體場景裡一個點得到的路人（不是孩子、不是巡兵）的中心點
const wkAt = (p) => p.evaluate(() => { for (const e of document.querySelectorAll('.walker.o3w')) { const r = e.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2, t = document.elementFromPoint(x, y); if (t && e.contains(t)) return { x, y }; } return null; });
async function open(browser, base, qs, fx) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } });
  const page = await ctx.newPage();
  page.errs = [];
  page.on('console', (m) => { if (m.type() === 'error') page.errs.push(m.text()); });
  page.on('pageerror', (e) => page.errs.push(String(e)));
  await page.goto(base + 'index.html?seed=' + SEED + '&fresh=1&origin=drifter' + (fx === false ? '' : '&fx=0') + (qs === undefined ? '&walk=0' : qs));
  await page.waitForSelector('[data-testid=town]');
  await ev(page, 'G._debug.dyn(false); if (G._debug.noSick) G._debug.noSick(true); G._debug.calmWx(true); G._debug.forceWeather("clear"); S.silver = 500; return true;');
  return page;
}


(async () => {
  const srv = await serve();
  const base = 'http://127.0.0.1:' + srv.address().port + '/';
  const browser = await chromium.launch();
  const page = await open(browser, base);
  const pages = [page];
  const GRP = ['talk', 'ask', 'trade', 'favor', 'hand'];
  const cov = `const out = []; document.querySelectorAll('.ring .rgb').forEach((el) => { const r = el.getBoundingClientRect(); const h = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); if (!h || !(el === h || el.contains(h))) out.push(el.getAttribute('data-testid')); }); return out;`;
  const hit = (pg, tid) => pg.evaluate((t) => { const e = document.querySelector('[data-testid="' + t + '"]'); if (!e) return false; const r = e.getBoundingClientRect(); if (!r.width) return false; const h = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return !!h && (e === h || e.contains(h)); }, tid);

  // ================= 7.1 一份清單：八種人 =================
  const L = await ev(page, `const out = {}, pack = (L) => L.map((x) => [x.tid, x.grp, x.act, !!x.off]);
    at('huiyao', 3, 10); G.setTab('hy_apoth'); out.shop = pack(actsOf('np_baizhu', 'hy_apoth'));
    at('huiyao', 3, 10); out.miner = pack(actsOf('np_miner')); out.gone = ['np_story', 'np_aman'].filter((n) => D.NPCS[n]); out.rumorNpc = Object.keys(D.NPCS).filter((n) => D.NPCS[n].act === 'rumor'); // redoA1-6：說書人、乞兒拿掉了
    out.walker = pack(PPL.acts('walker', { where: 'scene' }));
    at('poxiao', 3, 10); const sol = D.PLACES.poxiao.street.find((n) => D.NPCS[n].fig === 'fig_soldier'); out.solN = sol; out.sol = sol ? pack(actsOf(sol)) : [];
    at('huiyao', 3, 23); G.setTab('hy_board'); out.headNight = pack(actsOf('np_zhou', 'hy_board'));
    at('huiyao', 3, 10); G.setTab('hy_board'); out.headDay = pack(actsOf('np_zhou', 'hy_board'));
    const p = H('np_baizhu'); setRl(p, 30, 2, 0); N._rel.X(true).credit[p.pid] = { n: 5, due: day() + 3 }; at('huiyao', 3, 10); G.setTab('hy_apoth'); out.owed = pack(actsOf('np_baizhu', 'hy_apoth'));
    setRl(p, 0, 0, 3); delete N._rel.X(true).credit[p.pid]; at('huiyao', 3, 10); G.setTab('hy_apoth'); out.feud = pack(actsOf('np_baizhu', 'hy_apoth'));
    setRl(p, 0, 0, 0); at('huiyao', 3, 10);
    return out;`);
  const okGrp = (l) => l.length > 0 && l.every((x) => GRP.includes(x[1])) && l.map((x) => GRP.indexOf(x[1])).every((g, i, a) => !i || a[i - 1] <= g);
  const has = (l, t) => l.some((x) => x[0] === t), grpOf = (l, t) => (l.find((x) => x[0] === t) || [])[1];
  check('[7.1] 掌櫃（回春藥鋪，白天）：說話＝閒談、交易＝看貨・買賣、人情＝送小禮／大禮；照五組的順序排', okGrp(L.shop) && grpOf(L.shop, 'btn-talk') === 'talk' && grpOf(L.shop, 'talk-shop') === 'trade' && grpOf(L.shop, 'ev-b2:gift:small') === 'favor' && has(L.shop, 'ev-b2:gift:big'), L.shop);
  check('[7.1] 街上有名字的人（老礦工）：閒談在說話組、下手（hand-act）在下手組', okGrp(L.miner) && grpOf(L.miner, 'btn-talk') === 'talk' && grpOf(L.miner, 'hand-act') === 'hand', { miner: L.miner });
  check('[7.1] 沒有乞兒阿滿、說書人（redoA1-6）：NPCS 查不到；「給一文錢」（act: rumor）只在老礦工身上（redoA2 (d) 暫掛）', L.gone.length === 0 && L.rumorNpc.join() === 'np_miner', { gone: L.gone, rumorNpc: L.rumorNpc });
  // UI-D：右上「扒錢袋」「對路人下手」兩顆拿掉（SPEC-UI-D）：路人的清單不再有；對路人下手走他的圖示環「下手」（見 7.3 老礦工）
  const noPick = await ev(page, `return !q('black-pick') && !q('hand-pass') && !q('black-pickDrug');`);
  check('[7.1] 路人：扒錢袋（black-pick）、對路人下手（hand-pass）拿掉了：清單裡沒有、街上也沒有那兩顆', !has(L.walker, 'black-pick') && !has(L.walker, 'hand-pass') && noPick, { walker: L.walker, noPick });
  check('[7.1] 兵（破曉營的 ' + L.solN + '）：有清單、照五組', okGrp(L.sol) && has(L.sol, 'btn-talk'), L.sol);
  check('[7.1] 首領（里正）：白天人情組有送禮；夜裡（23:00）下手組有夜裡上門的三項（下手、搶櫃、迷昏帶走）', has(L.headDay, 'ev-b2:gift:small') && ['kill', 'till', 'drug'].every((k) => grpOf(L.headNight, 'ev-b2:night:' + k) === 'hand'), { d: L.headDay, n: L.headNight });
  check('[7.1] 欠帳的人（人情 2、你欠他 5 兩）：人情組多「還帳」（rel-repay）', grpOf(L.owed, 'rel-repay') === 'favor', L.owed);
  check('[7.1] 跟你有仇（仇 3）：送禮整項不出現（打點原本就不給仇家送禮），說話照常', !has(L.feud, 'ev-b2:gift:small') && has(L.feud, 'btn-talk'), L.feud);

  // ================= 7.2 過濾：15 歲、17 歲、有職位、固定人物 =================
  const F = await ev(page, `const out = {}, cls = (L, bad) => L.filter((x) => bad.includes(N.actCls(x.act))).map((x) => x.tid);
    at('huiyao', 7, 10); const pm = H('np_miner'), m0 = pm.born;
    setAge(pm, 15); out.k15 = ids(actsOf('np_miner')); out.k15bad = cls(actsOf('np_miner'), ['normal', 'adult']);
    setAge(pm, 17); out.y17 = ids(actsOf('np_miner')); out.y17bad = cls(actsOf('np_miner'), ['adult']); pm.born = m0; out.m30 = ids(actsOf('np_miner'));
    at('huiyao', 7, 23); G.setTab('hy_board'); const pz = H('np_zhou'), z0 = pz.born;
    out.zAdult = ids(actsOf('np_zhou', 'hy_board'));
    setAge(pz, 17); out.z17 = ids(actsOf('np_zhou', 'hy_board')); out.z17bad = cls(actsOf('np_zhou', 'hy_board'), ['adult']);
    setAge(pz, 15); out.z15 = ids(actsOf('np_zhou', 'hy_board')); out.z15bad = cls(actsOf('np_zhou', 'hy_board'), ['normal', 'adult']);
    K.emit(); out.z15ring = !!q('ring'); // UI-D：告示榜（D.BP.NOKEEP）沒有掌櫃的圖示環，里正的清單在畫面上點不到（見報告）
    pz.born = z0;
    const fb = Object.keys(D.BUILDINGS).find((b) => D.BUILDINGS[b].npc === 'np_bone'); at(D.BUILDINGS[fb].place, 7, 10); G.setTab(fb); out.fixedSeat = !!(D.SEATS[D.SEAT_OF.np_bone] || {}).fixed; out.fixed = ids(actsOf('np_bone', fb)); out.fixedTab = S.townTab === fb;
    // SHL_NPC.scanList：把 15、17、30 歲輪流放進老礦工與里正的位子，凡是清單裡出現的動作，對象都要合規
    const ppl = [[pm, 'np_miner', null, 'huiyao', 10], [pz, 'np_zhou', 'hy_board', 'huiyao', 23]];
    const gen = (act) => (i) => { const [p, who, bid, loc, hh] = ppl[i % 2]; setAge(p, [15, 17, 30][Math.floor(i / 2) % 3]); if (bid && S.townTab !== bid) { at(loc, 7, hh); G.setTab(bid); } const r = actsOf(who, bid).some((x) => x.act === act) ? [p] : []; return r; };
    out.scan = ['kidnap', 'kill', 'rob', 'bribe', 'recommend', 'expose'].map((a) => { const r = N.scanList(a, gen(a), 12); return [a, r.ok, r.people]; });
    pm.born = m0; pz.born = z0; at('huiyao', 7, 10);
    return out;`);
  check('[7.2] 15 歲（老礦工的位子）：清單只剩照顧類（閒談），沒有下手、行會、學術', F.k15.length >= 1 && !F.k15bad.length && F.k15.includes('btn-talk') && !F.k15.includes('hand-act'), F);
  check('[7.2] 17 歲：沒有 adult 類（綁、勒贖、販人、殺手單、九尾樓）；一般的照常', !F.y17bad.length && F.y17.includes('hand-act'), F);
  check('[7.2] 有職位的里正：成年時夜裡有「迷昏帶走」；17 歲時這一項不出現（不是反灰）、下手與搶櫃照常；15 歲時只剩說話（面板上也一樣）', F.zAdult.includes('ev-b2:night:drug') && !F.z17.includes('ev-b2:night:drug') && F.z17.includes('ev-b2:night:kill') && !F.z17bad.length && !F.z15bad.length && JSON.stringify(F.z15) === '["btn-talk"]' && !F.z15ring, F); // UI-D：面板上那一半拿掉（告示榜留小面板，SPEC-UI-D）
  check('[7.2] 劇情固定人物（撿骨師，固定位子）：沒有下手、沒有打點，只有說話與現有的服務入口', F.fixedSeat && F.fixedTab && F.fixed.includes('btn-talk') && !F.fixed.some((t) => /^(hand-act|ev-b2:)/.test(t)), F);
  check('[7.2] SHL_NPC.scanList：15／17／30 歲輪流放，清單出現的每一類動作對象都合規（孩童 0、adult 類的少年 0）', F.scan.every((x) => x[1]) && F.scan.some((x) => x[2] > 0), F.scan);

  // ================= 7.3 對話面板：街上 =================
  // redoA1-6：原本點說書人（白天 10:00）；說書人拿掉了，改點老礦工，時間改黃昏 18:00（春天白天他在下礦）
  await ui(page, `at('huiyao', 3, 18)`);
  await click(page, 'npc-np_miner');
  // UI-D：點人＝圖示環（舊對話面板、離開鈕、他說的話那一欄拿掉）：交情塊（頭像、名字）、hover 寫「對話 名字（老礦工）」、環擺在中欄裡
  const s1 = await ev(page, `const d = q('ring'), r = d.getBoundingClientRect(), plan = document.querySelector('.plan').getBoundingClientRect();
    return { who: d.getAttribute('data-who'), name: q('ring-name').textContent, full: N.label('np_miner').full, hov: q('ring-talk').getAttribute('data-hov'), side: famTip().split('\\n'), ...ringAll(), acts: actsOf('np_miner'), inPlan: r.bottom <= plan.bottom + 1 && r.top >= plan.top, face: !!q('ring-fam').querySelector('.px, .gl'), want: ringWant(actsOf('np_miner')) };`);
  s1.acts = s1.acts.map((x) => x.tid);
  check('[7.3] 街上點老礦工＝圖示環（UI-D 取代對話面板）：頭像、名字、hover 寫身分（老礦工）', s1.who === 'np_miner' && s1.face && s1.name.length > 0 && s1.full.indexOf(s1.name) >= 0 && /老礦工/.test(s1.hov) && s1.inPlan, s1);
  check('[7.3] 關係欄（UI-D：交情塊的 hover）：交情、人情、仇、地方怎麼稱呼你', s1.side.length >= 4 && /^交情/.test(s1.side[0]) && /^人情/.test(s1.side[1]) && /^仇/.test(s1.side[2]) && s1.side.some((t) => /^地方 當你是/.test(t)), s1.side);
  check('[7.4] 環上的項目＝SHL_PPL.acts 的清單（同一份：閒談在「對話」、下手在「下手」、其餘在第二層）', s1.acts.includes('btn-talk') && s1.l1.includes('ring-talk') && s1.acts.includes('hand-act') === s1.l1.includes('ring-hand') && sameSet(s1.items, s1.want), s1);
  check('[7.3] 環上每一顆鈕都點得到（中心點是它自己）', !(await ev(page, cov)).length, await ev(page, cov));
  await shot(page, 'devui2c-01-street-story.jpg');
  const t0 = await ev(page, `return S.talk.np_miner || 0;`);
  await click(page, 'ring-talk'); await click(page, 'ring-chat'); // UI-D：對話 → 閒聊
  const t1 = await ev(page, `return { n: S.talk.np_miner, open: !!q('ring'), say: (q('bubble-npc') || {}).textContent };`);
  check('[7.3] 環上點「閒聊」：老礦工講下一句（泡泡），環還開著', t1.n === t0 + 1 && t1.open && !!t1.say, t1);
  // redoA1-6：說書人的面板是 閒談、動手 兩項（按 2）；老礦工多一列窯幫（閒談、窯幫、動手），動手在第 3 項
  // redoA2 (d)：老礦工暫掛一文錢傳聞（act: rumor）多一項，動手在第 4 項
  // UI-D：數字鍵選環上最後一列的第 n 顆：第一層按「下手」、第二層按「攻擊」→ 出確認條（預設停在「算了」），Esc＝算了
  await ui(page, `TK.act('close')`); await click(page, 'npc-np_miner'); // 收起再點他：環從第一層開
  const hk = String(s1.l1.indexOf('ring-hand') + 1);
  await page.keyboard.press(hk);
  const ak = await ev(page, `return String(rowIds().indexOf('ring-atk') + 1);`);
  await page.keyboard.press(ak);
  const t2 = await ev(page, `return { lv: TK.state().lv, conf: !!q('confirm-bar'), title: (q('confirm-title') || {}).textContent, focus: document.activeElement && document.activeElement.getAttribute('data-testid') };`);
  await page.keyboard.press('Escape');
  const t2b = await ev(page, `return { conf: !!q('confirm-bar'), scene: S.scene, street: S.street };`);
  check('[鍵盤] 街上的環按 ' + hk + '＝「下手」、再按 ' + ak + '＝「攻擊」：出確認條、焦點在「算了」；Esc 收確認條、沒動手', hk === '3' && t2.lv === 'hand' && t2.conf && /^攻擊 /.test(t2.title) && t2.focus === 'confirm-cancel' && !t2b.conf && t2b.scene === 'town' && t2b.street === 'np_miner', { t2, t2b });
  await page.keyboard.press('Escape'); await page.keyboard.press('Escape');
  check('[鍵盤] 街上的環按 Esc 一層一層退，第一層再按離開', await ev(page, `return !S.street && !q('ring');`));

  // ================= 7.3 建築裡：點立繪、說話、T =================
  await ui(page, `at('huiyao', 3, 10); inBld('hy_apoth')`);
  check('[10.1] 回春藥鋪的首頁沒有「人情」卡了（借宿、打點搬進對話面板）', await ev(page, `return !window.SHL_BP.entries().includes('rel') && !q('bp-card-rel') && !D.BP.BY_TYPE.apoth.includes('rel');`));
  // UI-D：有掌櫃的建築，首頁就是掌櫃的圖示環（立繪 bp-face、對話面板拿掉）：環在建築主體裡；名字、hover 寫身分（藥師）、交情塊 hover 寫年紀
  const b1 = await ev(page, `const d = q('ring'); if (!d) return null; const r = d.getBoundingClientRect(), body = document.querySelector('.bpbody').getBoundingClientRect();
    const o = { inbld: d.classList.contains('inbld'), name: q('ring-name').textContent, hov: q('ring-talk').getAttribute('data-hov'), sub: famTip(), ...ringAll(), acts: actsOf('np_baizhu', 'hy_apoth'), inside: r.top >= body.top - 1 && r.bottom <= body.bottom + 1, tab: S.townTab }; o.want = ringWant(o.acts); o.acts = ids(o.acts); return o;`);
  check('[7.3] 建築裡＝掌櫃的圖示環（在建築主體上）：名字、身分（藥師）、年紀', b1 && b1.inbld && b1.inside && b1.tab === 'hy_apoth' && b1.name.length > 0 && /藥師/.test(b1.hov) && /\d+ 歲/.test(b1.sub), b1);
  check('[7.3] 建築裡的環：對話、交易、服務、查看‖下手（UI-D 取代 背包、說話、交易、人情 四組）；第二層的項目＝SHL_PPL.acts', b1 && b1.l1.join() === 'ring-talk,ring-trade,ring-svc,ring-look,ring-hand' && b1.acts.includes('btn-talk') && sameSet(b1.items, b1.want), b1);
  check('[7.3] 建築裡的環每一顆鈕都點得到', !(await ev(page, cov)).length, await ev(page, cov));
  await shot(page, 'devui2c-02-bld-apoth-face.jpg');
  await click(page, 'ring-trade'); // UI-D：環上「交易」（只有看貨・買賣一項）＝直接開買賣
  // 2026-12-06 鎮上只有斜視角：灰窯的店在斜視角下是買賣視窗（js/ui_bp.js tavOn），不是買賣子頁
  check('[7.1] 交易「看貨・買賣」＝首頁的買賣卡：環收起、開買賣視窗（斜視角）', await ev(page, `return !q('ring') && S.overlay === 'trade' && !!q('trade-good-0');`));
  await ui(page, `window.SHL_TRADE.close(true); window.SHL_BP.go(null); TK.open()`);   // 關掉買賣視窗、回到掌櫃的環
  // UI-D：標頭的「打點 n」（b2-open）拿掉（SPEC-UI-D）；打點在環上：對話 → 打點
  const b2 = await ev(page, `return { chip: !!q('b2-open'), gd: !!document.querySelector('.bphead [data-a=guide]') };`);
  await click(page, 'ring-talk'); await click(page, 'ring-tip');
  const b3 = await ev(page, `return { scene: S.scene, lv: TK.state().lv, focus: document.activeElement && document.activeElement.getAttribute('data-testid') };`);
  check('[Q6 甲] 打點（UI-D：環上 對話 → 打點）：停在打點那一層，不跳到事件畫面', !b2.chip && b3.scene === 'town' && b3.lv === 'tip', { b2, b3 });
  check('[Q6 甲] 打點那一層：焦點停在送禮', /^ev-b2:gift/.test(b3.focus), b3);
  const g0 = await ev(page, `return { silver: S.silver, fam: N.rel(H('np_baizhu')).fam };`);
  await click(page, 'ev-b2:gift:small');
  // UI-D：回的話是掌櫃的泡泡；交情寫在交情塊的 hover；停用的鈕＝aria-disabled、原因在 hover
  const g1 = await ev(page, `return { silver: S.silver, fam: N.rel(H('np_baizhu')).fam, msg: (q('bubble-npc') || {}).textContent, scene: S.scene, side: famTip().split('\\n')[0] };`);
  check('[7.3] 送小禮：在環上做、回的話是泡泡；銀兩 −5、交情變了（交情塊跟著變）', g1.scene === 'town' && g1.silver === g0.silver - 5 && g1.fam > g0.fam && !!g1.msg && g1.side.includes(String(g1.fam)), { g0, g1 });
  await shot(page, 'devui2c-03-bld-gift.jpg');
  // UI-D：Esc 一層一層退（泡泡 → 打點 → 對話 → 第一層），第一層再按回街上；T 開環拿掉（環就是首頁，一直開著）
  const k0 = [];
  for (let i = 0; i < 3; i++) {
    await page.keyboard.press('Escape'); k0.push(await ev(page, `return [TK.state().lv, !!q('bubble-npc'), S.townTab];`));
    if (i === 0) { // UI-D v1.1：泡泡開著時環只留交情塊（RULES A1 ≤ 40 字）；收起泡泡回到打點那一層再看送禮那一格
      const gb = await ev(page, `const b = q('ev-b2:gift:small'); return { off: !!b && b.getAttribute('aria-disabled') === 'true', why: b && b.getAttribute('data-hov') };`);
      check('[7.2] 暫時做不了的（十日內送過）：反灰、寫原因，不是拿掉', gb.off === true && !!gb.why, gb);
    }
  }
  check('[鍵盤] 建築裡的環按 Esc：泡泡收起 → 退回對話 → 退回第一層，人還在店裡', JSON.stringify(k0) === JSON.stringify([['tip', false, 'hy_apoth'], ['talk', false, 'hy_apoth'], [null, false, 'hy_apoth']]), k0);
  const k1 = { focus: await ev(page, `return document.activeElement && document.activeElement.getAttribute('data-testid');`) };
  const tk0 = await ev(page, `return S.talk.np_baizhu || 0;`);
  await page.keyboard.press('1'); await page.keyboard.press('1');
  const tk1 = await ev(page, `return S.talk.np_baizhu;`);
  for (let i = 0; i < 4; i++) await page.keyboard.press('Escape');   // 2026-12-06 斜視角：屋裡才是首頁，環也要 Esc 收起，多按一下才回街上
  const k2 = await ev(page, `return { tab: S.townTab, ring: !!q('ring') };`);
  check('[鍵盤] 1＝對話、1＝閒聊；Esc 收泡泡、退回第一層、收起環（斜視角的屋裡）、再 Esc 回街上', tk1 === tk0 + 1 && !k2.tab && !k2.ring, { tk0, tk1, k2 });
  check('[鍵盤] 環的焦點在第一項（對話）', k1.focus === 'ring-talk', k1);

  // ================= 人情卡、門路回話搬走後還點得到 =================
  await ui(page, `const p = H('np_baizhu'); N._rel.X(true).credit[p.pid] = { n: 5, due: day() + 3 }; at('huiyao', 8, 10); inBld('hy_apoth')`);
  await click(page, 'ring-talk'); await click(page, 'ring-tip'); // UI-D：人情組併進環上的「打點」
  const r0 = await ev(page, `return { silver: S.silver, grp: q('rel-repay') && q('rel-repay').closest('[data-testid=ring-l2]').getAttribute('data-lv') };`);
  await click(page, 'rel-repay');
  const r1 = await ev(page, `return { silver: S.silver, cr: !!N._rel.X().credit[H('np_baizhu').pid], panel: !!q('ring') };`);
  check('[10.1] 還帳（rel-repay，原本在人情卡）：在環上的打點那一層、點了還 5 兩', r0.grp === 'tip' && r1.silver === r0.silver - 5 && !r1.cr && r1.panel, { r0, r1 });
  await ui(page, `at('huiyao', 8, 10); inBld('hy_apoth'); window.SHL_GUIDE.X().pv = { id: 'yi_lu', bid: 'hy_apoth' }`);
  const d0 = await ev(page, `const o = { panel: !!q('ring'), head: !!document.querySelector('.bphead [data-testid=gd-yes]') }; TK.act('lv:tip'); const L = rowIds(); o.first = L[0]; o.second = L[1]; return o;`); // UI-D：回話在環上的打點那一層最前面
  await shot(page, 'devui2c-07-guide-visit.jpg');
  await click(page, 'gd-yes');
  const d1 = await ev(page, `return { pv: !!S.guide.pv, say: S.say && S.say.text, panel: !!q('ring'), gd: !!q('gd-yes') };`);
  check('[7.3] 門路上門：環（首頁）開著，打點那一層最前面是回話（gd-yes／gd-no 照舊），標頭不再放', d0.panel && d0.first === 'gd-yes' && d0.second === 'gd-no' && !d0.head, d0);
  check('[7.3] 點 gd-yes＝原本的回話（他接著說），環還開著、回話鈕收掉', !d1.pv && !!d1.say && d1.panel && !d1.gd, d1);
  await ui(page, `TK.act('close'); G.setTab(null)`);

  // ================= 夜裡上門（D.NIGHT_OPTS） =================
  // UI-D：鎮衙是告示榜（D.BP.NOKEEP，留小面板、沒有里正的環），夜裡上門改在有掌櫃的回春藥鋪（同一份 D.NIGHT_OPTS）：環上「下手」那一層；動手前有確認條，結果寫在日誌
  await ui(page, `at('huiyao', 9, 23); inBld('hy_apoth')`);
  await click(page, 'ring-hand');
  const n1 = await ev(page, `const lb = (t) => { const b = q(t); return b && !b.classList.contains('off') ? b.innerText.trim() : null; }; return { l1: rowIds('l1'), items: rowIds(), shut: !!q('shop-shut'), drug: lb('ring-drug'), atk: lb('ring-atk'), rob: lb('ring-rob'), night: !!q('ring-night') };`);
  // UI-D v1.1（H4 乙）：夜裡上門不另開入口：同一層五格，藥→下藥（迷昏帶走）、攻擊→殺（下手）、搶劫（搶櫃）不換字；環下「夜」
  check('[4.8] 夜裡上門：打烊的藥鋪照樣有環（對話）；下手那一層夜裡是 下藥／殺／搶劫，都接得上夜裡上門', n1.shut && n1.l1.includes('ring-talk') && n1.drug === '下藥' && n1.atk === '殺' && n1.rob === '搶劫' && n1.night && !n1.items.some((t) => /^ev-b2:night:/.test(t)), n1);
  await shot(page, 'devui2c-04-night.jpg');
  await ui(page, `wAs({ 'npcb2:night': 0.99 })`);
  await click(page, 'ring-atk'); await click(page, 'confirm-ok'); // UI-D v1.1：「殺」＝攻擊那一格
  const n2 = await ev(page, `const r = { scene: S.scene, msg: S.log.slice(-1)[0].text, tab: S.townTab }; wReset(); return r;`);
  check('[Q6 甲] 夜裡上門・下手（他不在）：確認條「殺」→ 同一個 run()，「白跑」寫在日誌，人還在藥鋪', n2.scene === 'town' && /白跑/.test(n2.msg || '') && n2.tab === 'hy_apoth', n2);
  await ui(page, `TK.act('close'); G.setTab(null)`);

  // ================= 有仇的人、孩子 =================
  await ui(page, `setRl(H('np_miner'), 4, 0, 6); at('huiyao', 10, 18)`);   // redoA1-6：說書人改老礦工（黃昏在街上）
  await click(page, 'npc-np_miner');
  // UI-D：關係欄搬進交情塊的 hover（純文字，紅字拿掉（SPEC-UI-D））
  const f1 = await ev(page, `return { chou: famTip().split('\\n').find((l) => /^仇/.test(l)) };`);
  check('[7.3] 跟你有仇的人：交情塊 hover 寫仇（結怨／血仇＋數字）', /^仇 (結怨|血仇|嫌隙) \d+/.test(f1.chou || ''), f1);
  await shot(page, 'devui2c-05-street-feud.jpg');
  await ui(page, `setRl(H('np_miner'), 0, 0, 0); G.streetClose(); S.world.towns.huiyao.P = 80; S.karma.tier = 'normal'; at('huiyao', 11, 10)`);
  const kidOpen = await ev(page, `CH.act('open'); K.emit(); return S.street;`);
  // UI-D：孩子走同一個圖示環（沒有交易、下手）；底下那行字 kid-foot 拿掉（SPEC-UI-D）
  const k3 = await ev(page, `const d = q('ring'); if (!d) return null; const A = PPL.acts(CH.NPC, { where: 'street' }); return { kid: d.hasAttribute('data-kid'), name: q('ring-name').textContent, ...ringAll(), want: ringWant(A), cls: A.map((x) => N.actCls(x.act)), acts: ids(A) };`);
  check('[7.3] 孩子走同一個環：名牌「孩子」；只有對話、查看；清單只剩照顧類（care）', kidOpen === 'np_kid' && k3 && k3.kid && k3.name === '孩子' && k3.l1.join() === 'ring-talk,ring-look' && k3.cls.length >= 3 && k3.cls.every((c) => c === 'care') && sameSet(k3.items, k3.want), { kidOpen, k3 });
  await shot(page, 'devui2c-06-street-kid.jpg');
  await ui(page, `G.streetClose()`);

  // ================= 規則不變：同一個種子，新面板點（DEV-UI2-f：舊對話框 ?bp=0 拿掉了；期望值是拿掉前舊對話框與新面板都算出的指紋） =================
  const pA = await open(browser, base); pages.push(pA);
  // 門路的「看見某顆鈕」（how.see.btn）看 DOM：新建築面板把暗處收進卡裡（DEV-UI2-a），先都當聽說過，只比這一包的差別
  const seeAll = `window.SHL_GUIDE.X(); Object.keys(D.GUIDE.WAYS).forEach((k) => { const w = D.GUIDE.WAYS[k]; if (w.how && w.how.see && w.how.see.btn && !S.guide.h[k]) S.guide.h[k] = [1, 'self']; })`;
  await ui(pA, seeAll);
  // redoA1-6：拿掉說書人、乞兒（兩個職位與坐位子的人）後，存檔與人名冊整個變了，指紋（整個 state＋名冊的雜湊）全部不同；
  //   舊對話框在 UI2-f 已拿掉、無法再算一次，期望值改成本版（舊值 b1efe9b9／94f1e2a6／c7c4cd32／4f0f78ca／759bd3e5）重錄，只防之後的回歸
  // layout80 (F1)：S.listed 多記裝備列（同店轉賣上限也套裝備），整個 state 的指紋跟著變；拿掉 listed 裡的裝備列＝跟 redoA1-6 的舊值逐位一樣（證明只差這一項），整份另記 layout80 新值
  // DEV-FOLK2：多了 32 個職位（沒有姓名的人改成有名字的人），整個 state 裡的 S.world.np（seats、各鎮 latent、next）、S.world.people、S.world.chron（與存檔的人名冊）跟著變，期望值重錄；
  // 把這三塊拿掉之後跟改之前（cc8d8e3）逐位一樣（九尾樓那一件另有 S.world.renlu.qlw 的 pid 往後挪 32）
  // UI-D：期望值重錄（舊值 2628179e／7ca3cf83／7c90f346／20f24d43／d55d21f5 與 layout80 的 282bb78a／706f40eb／e9e409b2／c028b37f／282687b5）。跟 UI-D 前逐項比過：
  //   只差行囊補成 25 格（多 15 個 null）、S.hand 比較晚才建（物件鍵的順序）、下手選單拿掉「成功率 35%」那幾個字；名冊一樣
  // 2026-12-06 鎮上只有斜視角：斜視角的早市（三個攤子＋攤主、居民）一直開著，state 多 S.folk、shops／listed 的 hy_butcher／hy_veg／hy_fish、
  //   三個實體化的居民（people 82–84、np.next 82→85；告發那一件後面的 pid 跟著往後挪）；跟 344b2f2 逐項比過只差這些，期望值重錄
  //   （舊值 c0167f63／d1526e42／b45abe25／a4bbde58／4d10bc76 與整份 36a5ea57／49909222／aed85851／5db665dc／c633ec6a）
  const same = async (name, setup, a, want, keepEv, want80) => {
    await ui(pA, setup);
    for (const s of a) { if (typeof s === 'string') await click(pA, s); else await ui(pA, s.js); }
    const fp0 = HREC(await ev(pA, `return snap(${!!keepEv}, true);`)), fp = HREC(await ev(pA, `return snap(${!!keepEv});`));
    check('[驗收 4] 結算指紋（redoA1-6 重錄 ' + want + '；去掉 listed 裝備列）不變：' + name, fp0 === want, fp0);
    check('[驗收 4] 結算指紋（layout80 整份 ' + want80 + '）：' + name, fp === want80, fp);
    await ui(pA, `S.event = null; S.scene = 'town'; G.streetClose(); TK.act('close'); G.setTab(null)`);
  };
  await ui(pA, `at('huiyao', 3, 18)`); await click(pA, 'npc-np_miner'); await ui(pA, `G.streetClose()`); // 先打一次招呼（會擲骰；記指紋時兩頁都做了這一步）
  await same('說話（街上點老礦工、點閒談）', `at('huiyao', 3, 18)`, ['npc-np_miner', 'ring-talk', 'ring-chat'], 'a63e6066:76304', false, '50f42ab4:81276');
  // redoA1-6：「打聽（乞兒、給一文錢）」只有乞兒有，乞兒拿掉了：街上點不到他、也沒有一文錢的鈕
  await ui(pA, `at('huiyao', 3, 18)`);
  check('[驗收 4] 沒有乞兒：灰窯街上沒有 npc-np_aman、沒有 btn-cheap-rumor', await ev(pA, `return !q('npc-np_aman') && !q('btn-cheap-rumor') && !!q('npc-np_miner');`));
  await same('人情（打點・送小禮；舊的在事件畫面）', `at('huiyao', 4, 10); inBld('hy_apoth')`, ['ring-talk', 'ring-tip', 'ev-b2:gift:small'], 'f1b491bb:76472', false, '97020f01:81444');
  await same('人情（還帳 rel-repay）', `const p = H('np_baizhu'); N._rel.X(true).credit[p.pid] = { n: 5, due: day() + 3 }; at('huiyao', 4, 11); inBld('hy_apoth')`, ['ring-talk', 'ring-chat', 'ring-tip', 'rel-repay'], 'e804c162:76558', false, 'fa2413dc:81530');
  // UI-D：環上沒有「開下手選單」那一顆（改成 下手 → 攻擊／搶 → 確認條，另在下面比）；這裡照原本那顆鈕的 data-a／data-v 按一次，留著後面告發的指紋
  const handBtn = `const x = actsOf('np_miner').find((o) => o.tid === 'hand-act'), b = document.createElement('button'); b.setAttribute('data-a', x.a); b.setAttribute('data-v', x.v); document.getElementById('col-center').appendChild(b); b.click(); b.remove();`;
  await same('下手的入口（街上點老礦工、點下手：開同一個選單）', `at('huiyao', 4, 18.5)`, ['npc-np_miner', { js: handBtn }], 'bc9f4217:77022', true, '7af923a9:81994');
  const xp = await ev(pA, `const p = H('np_qian'); return p.pid;`);
  const exposeSetup = `const p = H('np_qian'); setTemper(p, 'tan'); N.relSet(p, (r) => { r[4] |= D.REL.FLAG.dirt; }, 'test', { quiet: true }); setRl(H('np_jia'), 15); at('duyin', 6, 10); G.setTab('dy_market'); wAs({ 'npcb2:expose': 0, 'npcb2:exposeTo': 0 })`;
  await same('告發（天星關市告發分號掌櫃）', exposeSetup, ['ring-talk', 'ring-tip', 'ev-b2:expose:' + xp], 'b0ce77de:79430', false, 'fb8a9678:84402');
  await ui(pA, 'wReset()');
  // UI-D：環上 下手 → 攻擊 → 確認條「攻擊」＝原本的下手（hand-act）再選「動手」：兩個新頁、同一個種子，結算一樣
  const pH = [await open(browser, base), await open(browser, base)]; pages.push(...pH);
  for (const pg of pH) await ui(pg, `at('huiyao', 4, 18.5)`);
  await click(pH[0], 'npc-np_miner'); await click(pH[0], 'ring-hand'); await click(pH[0], 'ring-atk'); await click(pH[0], 'confirm-ok');
  await click(pH[1], 'npc-np_miner'); await ui(pH[1], `const x = actsOf('np_miner').find((o) => o.tid === 'hand-act'); window.SHL_HAND.uiAct(x.v); window.SHL_HAND.choose('fight', S.event)`);
  const hA = await ev(pH[0], `return { s: snap(true), sc: S.scene };`), hB = await ev(pH[1], `return { s: snap(true), sc: S.scene };`);
  check('[驗收 4] 環上 下手 → 攻擊 → 確認＝原本的下手選單選「動手」（結算一樣）', hA.s === hB.s && hA.sc === hB.sc, hA.s === hB.s ? hA.sc : diff(hA.s, hB.s));
  for (const pg of pH) await pg.close();
  // 交易入口：從對話切到買賣子頁＝首頁點買賣卡
  await ui(pA, `at('huiyao', 7, 10); G.setTab('hy_apoth'); TK.open()`);
  await click(pA, 'ring-trade'); // UI-D：環上「交易」
  // 2026-12-06 鎮上只有斜視角：灰窯的店在斜視角下「買賣」＝開買賣視窗（js/ui_bp.js tavOn），兩條路都比 overlay 'trade'
  const sh1 = await ev(pA, `return { ov: S.overlay, s: snap() };`);
  await ui(pA, `window.SHL_TRADE.close(true); window.SHL_BP.go(null); window.SHL_BP.go('shop')`); // UI-D：首頁的買賣卡拿掉，比直接切到買賣子頁
  const sh2 = await ev(pA, `return { ov: S.overlay, s: snap() };`);
  check('[驗收 4] 交易入口：環上的「交易」＝買賣卡（同樣開買賣視窗、狀態一樣）', sh1.ov === 'trade' && sh2.ov === 'trade' && sh1.s === sh2.s, [sh1.ov, sh2.ov]);
  await ui(pA, `G.setTab(null); at('huiyao', 7, 10); inBld('hy_apoth')`); await click(pA, 'ring-talk'); await click(pA, 'ring-chat'); await shot(pA, 'devui2c-22-after-bld.jpg');

  // ================= 立體場景（art=3）：點人的小選單 =================
  const p3 = await open(browser, base, '&art=3&walk=0'); pages.push(p3);
  check('?art=3：立體場景就緒', (await s3Ready(p3)) === 'ready');
  await ui(p3, `at('huiyao', 3, 18)`); await p3.waitForTimeout(300);   // redoA1-6：說書人改老礦工（黃昏在街上）
  await click(p3, 'npc-np_miner');
  const m1 = await ev(p3, `const m = q('o3-menu'); return m && { for: m.getAttribute('data-for'), head: (m.querySelector('.o3mh') || {}).textContent, items: Array.from(m.querySelectorAll('button')).map((b) => [b.getAttribute('data-testid'), b.getAttribute('data-o3go'), b.querySelector('span') && b.querySelector('span').textContent]), acts: PPL.acts('np_miner', { where: 'scene' }).map((x) => [x.tid, x.grp, x.label]), street: S.street };`);
  const firstOf = m1 ? GRP.map((g) => m1.acts.find((x) => x[1] === g)).filter(Boolean).map((x) => x[0]) : [];
  check('[7.4] art=3 點有名字的人：先彈小選單（不直接開對話）；名字在最上面（DEV-FOLK2：名牌「老礦工　姓名」）', m1 && m1.for === 'npc' && /^老礦工　\S+$/.test(m1.head) && !m1.street, m1);
  check('[7.4] 小選單＝SHL_PPL.acts 每組最前面一項（字一樣）＋「更多…」', m1 && JSON.stringify(m1.items.slice(0, -1).map((x) => x[1])) === JSON.stringify(firstOf) && m1.items.slice(0, -1).every((x) => m1.acts.some((y) => y[0] === x[1] && y[2] === x[2])) && m1.items[m1.items.length - 1][0] === 'o3m-more', { m1, firstOf });
  await shot(p3, 'devui2c-10-s3-npc-menu.jpg');
  const waitWalk = async (pg) => { for (let i = 0; i < 80 && await pg.evaluate(() => window.SHL_LOCAL3D.walking()); i++) await pg.waitForTimeout(50); };
  await click(p3, 'o3m-more'); await waitWalk(p3);
  const m2 = await ev(p3, `return { street: S.street, ...(ringAll() || { items: null }), want: ringWant(PPL.acts('np_miner', { where: 'scene' })) };`);
  check('[7.4] 「更多…」＝走過去打開他的圖示環（UI-D）；環上第二層的項目集合＝場景版的清單', m2.street === 'np_miner' && !!m2.items && sameSet(m2.items, m2.want), m2);
  await shot(p3, 'devui2c-12-s3-more.jpg');
  await ui(p3, `G.streetClose(); at('huiyao', 3, 18)`); await p3.waitForTimeout(200);
  const tk3 = await ev(p3, `return S.talk.np_miner || 0;`);
  await click(p3, 'npc-np_miner'); await click(p3, 'o3m-talk'); await waitWalk(p3);
  check('[7.4] 選單點「閒談」：走過去、開對話、閒談一句（同一顆 btn-talk）', await ev(p3, `return S.street === 'np_miner' && S.talk.np_miner === ${tk3} + 1;`));
  await ui(p3, `G.streetClose()`);
  // 鍵盤：Tab 停到人、Enter 開選單（焦點在第一項）、Esc 收起
  const kb = await ev(p3, `const e = q('npc-np_miner'); e.focus(); return document.activeElement === e;`);
  await p3.keyboard.press('Enter');
  const kb1 = await ev(p3, `return { menu: !!q('o3-menu'), focus: document.activeElement && document.activeElement.getAttribute('data-testid') };`);
  await p3.keyboard.press('Escape');
  check('[鍵盤] art=3：停在人上按 Enter 開小選單、焦點在第一項；Esc 收起', kb && kb1.menu && /^o3m-/.test(kb1.focus || '') && await ev(p3, `return !q('o3-menu');`), kb1);
  await p3.close();

  // 路人：小選單讀 SHL_PPL；右上的兩顆收進鍵盤小鈕
  const pw = await open(browser, base, '&art=3'); pages.push(pw);
  await s3Ready(pw); await ui(pw, `at('huiyao', 3, 10)`); await pw.waitForTimeout(400);
  const fold0 = { pick: await ev(pw, `return !!q('black-pick') || !!q('hand-pass');`), btn: await ev(pw, `return !!q('o3-acts');`) };
  const wk = await wkAt(pw);
  if (wk) await pw.mouse.click(wk.x, wk.y);
  // DEV-FOLK：路人是有名字的人：小選單照有名字的人（名字一行、每組最前面一項、「更多…」開他的對話面板）；扒錢袋改在面板的背包裡偷錢袋
  const wm = await ev(pw, `const m = q('o3-menu'); return m && { for: m.getAttribute('data-for'), name: (m.querySelector('.o3mh') || {}).textContent, items: Array.from(m.querySelectorAll('button')).map((b) => [b.getAttribute('data-testid'), b.innerText]) };`);
  check('[7.4] art=3 點路人（DEV-FOLK 改）：小選單寫他的姓名與身分，第一項「搭話」、最後「更多…」', !!wk && wm && wm.for === 'walker' && /・|^巡邏兵　/.test(wm.name || '') && wm.items[0][0] === 'o3m-folk-talk' && wm.items[wm.items.length - 1][0] === 'o3m-more', { wk, wm });
  await shot(pw, 'devui2c-11-s3-walker-menu.jpg');
  await pw.keyboard.press('Escape');
  // UI-D：右上「扒錢袋」「對路人下手」兩顆拿掉（SPEC-UI-D），收它們的鍵盤小鈕 o3-acts 也就沒有了；點鍵盤小鈕展開那一條拿掉（SPEC-UI-D）
  check('[7.5] art=3：右上「扒錢袋」「對路人下手」拿掉了，鍵盤小鈕也不出現', !fold0.pick && !fold0.btn, fold0);
  await pw.close();
  // 扒錢袋：路人選單 vs 展開的鈕（同一個種子）
  const pC = await open(browser, base, '&art=3'), pD = await open(browser, base, '&art=3'); pages.push(pC, pD);
  await s3Ready(pC); await s3Ready(pD);
  await ui(pC, `at('huiyao', 3, 10)`); await ui(pD, `at('huiyao', 3, 10)`); await pC.waitForTimeout(400);
  // UI-D：black-pick 拿掉；從路人的圖示環 下手 → 偷 → 錢袋 → 確認條「偷」，跟直接照那一格的 data-v 偷（SHL_BLACK.uiAct，不經確認條）一樣
  const wk2 = await ev(pC, `const t = window.SHL_TOWNSFOLK.anyPurse(); if (t) window.SHL_TOWNSFOLK.open(t.key); return t;`); if (wk2) { await pC.waitForSelector('[data-testid=ring]'); for (const t of ['ring-hand', 'ring-steal', 'bag-purse', 'confirm-ok']) await click(pC, t); }
  if (wk2) await ui(pD, `window.SHL_TOWNSFOLK.open(${JSON.stringify(wk2.key)}); window.SHL_BLACK.uiAct('folk:' + ${JSON.stringify(wk2.key)} + ':purse')`);
  const sc = await ev(pC, `return snap();`), sd = await ev(pD, `return snap();`);
  check('[驗收 8] 扒錢袋：從路人的環偷錢袋（確認後），結算跟直接偷那一格（folk:…:purse）一樣', !!wk2 && sc === sd, sc === sd ? '' : diff(sc, sd));
  await pC.close(); await pD.close();

  // 走動中的人：點了選單跟著他，選了才走過去、結算
  const pM = await open(browser, base, '&art=3&walk=0', false); pages.push(pM);
  await s3Ready(pM);
  const at3 = (pg, hh, d) => pg.evaluate(([hh, d]) => { const G = window.SHL, S = G.state; S.t = (d - 1) * 1440 + Math.round(hh * 60); window.SHL_TIME._force({}); S.loc = 'huiyao'; S.townTab = null; S.street = null; S.overlay = null; S.scene = 'town'; G._k.emit(); }, [hh, d]);
  await at3(pM, 20.5, 2); await pM.waitForTimeout(2300); await at3(pM, 5.5, 3); await pM.waitForTimeout(400);   // redoA1-6：原本 8:30 說書人從客棧走出來；改成清晨 5:30 老礦工從牌樓走進來
  const mv0 = await pM.evaluate(() => { const e = document.querySelector('[data-testid=npc-np_miner]'), a = window.SHL_FOLK.state().acts.find((q) => q.id === 'np_miner'); if (!e) return null; const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, moving: !!a && !a.done }; });
  if (mv0) await pM.mouse.click(mv0.x, mv0.y);
  const mm = [];
  for (let i = 0; i < 6; i++) { mm.push(await pM.evaluate(() => { const m = document.querySelector('[data-testid=o3-menu]'), e = document.querySelector('[data-testid=npc-np_miner]'); return m && e ? [Math.round(parseFloat(m.style.left)), Math.round(e.getBoundingClientRect().left), window.SHL.state.street] : null; })); await pM.waitForTimeout(120); }
  const follow = mm.every(Boolean) && new Set(mm.map((x) => x[0])).size >= 2 && mm.every((x) => !x[2]);
  check('[7.4] 走動中點老礦工：彈小選單、還沒結算（沒開對話）；選單跟著他走', !!mv0 && mv0.moving && follow, { mv0, mm });
  await shot(pM, 'devui2c-14-s3-walking-menu.jpg');
  await click(pM, 'o3m-more'); await waitWalk(pM);
  check('[7.4] 選了「更多…」才走過去、開對話', await pM.evaluate(() => window.SHL.state.street === 'np_miner'));
  await pM.close();

  const errs = [].concat(...pages.map((p) => p.errs));
  check('沒有 console 錯誤', !errs.length, errs.slice(0, 5));
  console.log('\n結果：' + results.filter((r) => r.ok).length + '/' + results.length + ' PASS');
  await browser.close(); srv.close();
  process.exit(results.every((r) => r.ok) ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(1); });
