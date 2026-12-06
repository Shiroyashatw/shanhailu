/* 《山海錄》DEV-DYN 動態地點與動態事件 — 驗收（Node + Playwright，headless Chromium）
 * 用法：node tests/e2e-devdyn.js [--shots] [--seeds N]
 *   --shots  另存 1280×720 截圖到 docs/evidence/shots-devdyn-1129/（可用環境變數 SHOTS_DIR 覆寫）
 *   --seeds  模擬類驗收（AC-DYN-4、20–25、30–32）的種子數，預設 200
 * 依據：docs/specs/SPEC-DYN.md 第 13 節（AC-DYN-1–17 單元、20–25 模擬、30–32 壓力、40–48 事件）。
 * 模擬的完整統計另見 tools/sim_dyn.js（多種子 120 日、不介入與積極清剿兩種玩家、腳本玩家）。
 */
'use strict';
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const { serve, ROOT } = require('./lib-serve.js');

const SHOTS = process.env.SHOTS_DIR ? path.resolve(ROOT, process.env.SHOTS_DIR) : path.join(ROOT, 'docs/evidence/shots-devdyn-1129');
const WANT_SHOTS = process.argv.includes('--shots');
const NSEED = (() => { const i = process.argv.indexOf('--seeds'); return i > 0 ? +process.argv[i + 1] : 200; })();
const SEED = 20261129;

const results = [];
function check(name, ok, detail) {
  results.push({ name, ok: !!ok });
  console.log((ok ? 'PASS' : 'FAIL') + '  ' + name + (detail !== undefined && detail !== '' ? '  — ' + (typeof detail === 'string' ? detail : JSON.stringify(detail)).slice(0, 600) : ''));
}
const near = (a, b, e) => Math.abs(a - b) <= (e === undefined ? 0.011 : e);

// 版面稽核：文字不出欄、彼此不重疊（照 tests/e2e-devroute.js 的做法，精簡）
async function audit(page, label) {
  const r = await page.evaluate(() => {
    const out = { scrollW: document.documentElement.scrollWidth, overlaps: [], escapes: [] };
    const texts = [];
    const walker = document.createTreeWalker(document.getElementById('app'), NodeFilter.SHOW_TEXT); let n;
    while ((n = walker.nextNode())) {
      if (!n.nodeValue.trim()) continue;
      const el = n.parentElement; const cs = getComputedStyle(el);
      if (cs.visibility === 'hidden' || cs.display === 'none' || el.closest('svg') || el.closest('#tip, #shoptip, .wtip, .hintbox')) continue;
      const rg = document.createRange(); rg.selectNodeContents(n);
      const col = el.closest('.col'); const C = col ? col.getBoundingClientRect() : null;
      // 捲動容器（例：委託板的 qgrid）裡捲到外面的字看不到，不算出欄或重疊
      let clip = null; for (let a = el.parentElement; a && a !== col; a = a.parentElement) { const s2 = getComputedStyle(a); if (/(auto|scroll|hidden)/.test(s2.overflowY + s2.overflowX)) { const r = a.getBoundingClientRect(); clip = clip ? { top: Math.max(clip.top, r.top), bottom: Math.min(clip.bottom, r.bottom), left: Math.max(clip.left, r.left), right: Math.min(clip.right, r.right) } : { top: r.top, bottom: r.bottom, left: r.left, right: r.right }; } }
      Array.from(rg.getClientRects()).filter((x) => x.width > 0.5 && x.height > 0.5).filter((x) => !clip || (x.top >= clip.top - 1 && x.bottom <= clip.bottom + 1 && x.left >= clip.left - 1 && x.right <= clip.right + 1)).forEach((x) => {
        if (C && (x.left < C.left - 0.5 || x.right > C.right + 0.5 || x.top < C.top - 0.5 || x.bottom > C.bottom + 0.5)) out.escapes.push(n.nodeValue.trim().slice(0, 16));
        texts.push({ el, t: n.nodeValue.trim().slice(0, 12), x });
      });
    }
    for (let i = 0; i < texts.length; i++) for (let j = i + 1; j < texts.length; j++) {
      const a = texts[i], b = texts[j]; if (a.el === b.el || a.el.contains(b.el) || b.el.contains(a.el)) continue;
      const ix = Math.min(a.x.right, b.x.right) - Math.max(a.x.left, b.x.left), iy = Math.min(a.x.bottom, b.x.bottom) - Math.max(a.x.top, b.x.top);
      if (ix > 2 && iy > 2) out.overlaps.push(a.t + ' × ' + b.t);
    }
    return out;
  });
  check('版面：' + label + '：文字不出欄、彼此不重疊、無橫向捲動', r.scrollW <= 1280 && !r.escapes.length && !r.overlaps.length, { esc: r.escapes.slice(0, 5), ov: r.overlaps.slice(0, 5) });
}
async function shot(page, name) {
  if (!WANT_SHOTS) return;
  fs.mkdirSync(SHOTS, { recursive: true });
  await page.waitForTimeout(150);
  await page.screenshot({ path: path.join(SHOTS, name), clip: { x: 0, y: 0, width: 1280, height: 720 } });
  console.log('SHOT  ' + path.relative(ROOT, path.join(SHOTS, name)));
}

(async () => {
  const srv = await serve();
  const base = 'http://127.0.0.1:' + srv.address().port + '/';
  const browser = await chromium.launch();
  const page = await (await browser.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 })).newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(base + 'index.html?seed=' + SEED + '&fresh=1&origin=drifter&fx=0&walk=0');
  await page.waitForFunction(() => window.SHL && window.SHL_DYN);
  const run = (fn, arg) => page.evaluate(fn, arg);
  // 每段開頭：重開新局、關雜訊、獸潮推遠、清空動態點
  // DEV-NPC-B2：首領位性情的城況偏移也走 offHooks；這一套驗動態地點自己的偏移，RESET 時關掉
  const RESET = (o) => { const G = window.SHL; G._debug.wxReset(); G.restart(o.seed, 'drifter'); const S = G.state; G._debug.setNoise(false); G._debug.dyn(true); if (!o.tide) { S.world.tide = null; S.world.next = 1e9; } window.SHL_DYN.clearAll(); if (window.SHL_NPCB2) window.SHL_NPCB2.cityFx(false); S.silver = 500; S.hp = G.maxHp(); return true; };
  const reset = (o) => run(RESET, Object.assign({ seed: SEED }, o || {}));
  const ui = async (fn, arg) => { await run(fn, arg); await page.waitForTimeout(60); };

  // ================= AC-DYN-1 空位資料 =================
  const a1 = await run(() => {
    const SL = window.SHL_DYN.SLOTS, ids = Object.keys(SL), cnt = {};
    ids.forEach((k) => (cnt[SL[k].block] = (cnt[SL[k].block] || 0) + 1));
    return { n: ids.length, pages: ids.every((k) => /^Z2-A[1-4]-S\d\d$/.test(k)), cnt, a6: ids.filter((k) => /^Z2-A6/.test(k)), a4s10: SL['Z2-A4-S10'], a1s01: SL['Z2-A1-S01'], a2s05: SL['Z2-A2-S05'] };
  });
  check('AC-DYN-1 空位：灰窯原恰 38 格、全在 Z2-A1–A4；官道帶 13、野徑藥林 2、窯礦坡 9、腐沼塚地 8、獸徑裂口 6；A6 的格不在清單', a1.n === 38 && a1.pages && JSON.stringify(a1.cnt) === JSON.stringify({ gd: 13, yk: 9, fz: 8, yj: 2, sj: 6 }) && !a1.a6.length, a1.cnt);
  check('AC-DYN-1 衍生欄位與附錄 A 一致（抽查：A4-S10 腐沼塚地・赤石廢礦・2.0 時・灰窯；A1-S01 官道帶・破曉營・0.5・渡陰；A2-S05 腐沼塚地）', a1.a4s10.block === 'fz' && a1.a4s10.near === 'chishi' && a1.a4s10.h === 2 && a1.a4s10.town === 'huiyao' && a1.a1s01.near === 'poxiao' && a1.a1s01.h === 0.5 && a1.a1s01.town === 'duyin' && a1.a1s01.types.includes('A') && a1.a2s05.block === 'fz', { a4s10: a1.a4s10, a1s01: a1.a1s01 });

  // ================= AC-DYN-6 偏移數值（例二） =================
  await reset();
  const a6 = await run(() => {
    const G = window.SHL, S = G.state, DY = window.SHL_DYN, T = S.world.towns;
    const hy0 = { P: T.huiyao.P, O: T.huiyao.O }, dy0 = { P: T.duyin.P, O: T.duyin.O };
    DY.force('camp', 'Z2-A2-S03', { big: true });
    S.t = 1440; G._debug.newDay(2);
    return { P: T.huiyao.P, O: T.huiyao.O, B: S.world.region.B, dy: { P: T.duyin.P, O: T.duyin.O }, dy0, hy0 };
  });
  check('AC-DYN-6 例二：灰窯所屬格放一座大營，第 1 次日結 灰窯 P 49.90、O 54.90、B 30.30；渡陰不變', near(a6.P, 49.9) && near(a6.O, 54.9) && near(a6.B, 30.3) && a6.dy.P === a6.dy0.P && a6.dy.O === a6.dy0.O, a6);

  // ================= AC-DYN-7 偏移上限 =================
  await reset();
  const a7 = await run(() => {
    const G = window.SHL, S = G.state, DY = window.SHL_DYN, T = S.world.towns;
    ['Z2-A2-S03', 'Z2-A2-S05', 'Z2-A2-S08'].forEach((s) => DY.force('camp', s, { big: true }));
    ['Z2-A2-S01', 'Z2-A2-S09'].forEach((s) => DY.force('ruin', s));
    const off = DY.info().off; const dmax = { P: 0, O: 0, B: 0 };
    for (let d = 2; d <= 40; d++) {
      const y = { P: T.huiyao.P, O: T.huiyao.O, B: S.world.region.B };
      DY.X().sites.forEach((x) => { x.until = 999; }); // 撐住 40 天
      S.t = (d - 1) * 1440; G._debug.newDay(d);
      DY.X().sites = DY.X().sites.filter((x) => ['Z2-A2-S03', 'Z2-A2-S05', 'Z2-A2-S08', 'Z2-A2-S01', 'Z2-A2-S09'].includes(x.slot)); DY.recompute();
      dmax.P = Math.max(dmax.P, Math.abs(T.huiyao.P - y.P)); dmax.O = Math.max(dmax.O, Math.abs(T.huiyao.O - y.O)); dmax.B = Math.max(dmax.B, Math.abs(S.world.region.B - y.B));
    }
    return { P: off.P.huiyao, O: off.O.huiyao, B: off.B, raw: off.raw, dmax };
  });
  check('AC-DYN-7 3 座大營＋2 處廢墟在灰窯：ΣΔP* = −4、ΣΔO* = −4（封頂）、ΣΔB* = +9；每日 dP、dO、dB 仍在 ±3 內', a7.P === -4 && a7.O === -4 && a7.B === 9 && a7.raw.P.huiyao === -5 && a7.dmax.P <= 3 && a7.dmax.O <= 3 && a7.dmax.B <= 3, a7);

  // ================= AC-DYN-8 獸潮間隔 =================
  await reset();
  const a8 = await run(() => {
    const G = window.SHL, S = G.state, DY = window.SHL_DYN, D = window.SHL_DATA, W = S.world;
    const rawOf = (d) => D.TIDE.gap[0] + Math.floor(G._debug.wrnd('tide-gap', d, 0) * (D.TIDE.gap[1] - D.TIDE.gap[0] + 1));
    const dayWith = (raw) => { for (let d = 10; d < 500; d++) if (rawOf(d) === raw) return d; return null; };
    const gapWith = (raw, dens) => {
      DY.clearAll(); ['Z2-A3-S03', 'Z2-A4-S02', 'Z2-A1-S08'].slice(0, dens).forEach((s) => DY.force('den', s));
      const d = dayWith(raw); W.tide = { town: 'huiyao', start: d - 2, end: d - 1, kills: 4, need: 4 }; S.t = (d - 1) * 1440; G._debug.worldTick(d);
      return W.next - d;
    };
    return { one6: gapWith(6, 1), three6: gapWith(6, 3), two5: gapWith(5, 2), none6: gapWith(6, 0), none5: gapWith(5, 0) };
  });
  check('AC-DYN-8 獸潮間隔：1 座獸巢 rawGap 6 → 5；3 座 → 5（下限 ×0.75）；rawGap 5、2 座 → 4；沒有獸巢時不變', a8.one6 === 5 && a8.three6 === 5 && a8.two5 === 4 && a8.none6 === 6 && a8.none5 === 5, a8);

  // ================= AC-DYN-9／10 剿匪單 =================
  await reset();
  const a9 = await run(() => {
    const G = window.SHL, S = G.state, DY = window.SHL_DYN;
    const raids = () => S.quests.filter((q) => q.kind === 'raid');
    const out = { none: raids().length };
    G._debug.dyn(false); for (let d = 2; d <= 4; d++) { S.t = (d - 1) * 1440; G._debug.newDay(d); } G._debug.dyn(true); // 沒有營的三天
    out.none3 = raids().length;
    const small = DY.force('camp', 'Z2-A2-S08', { big: false }), big = DY.force('camp', 'Z2-A1-S09', { big: true });
    const d0 = G.dayOf(S.t); small.until = big.until = d0 + 20; out.day1 = [];
    for (let d = d0 + 1; d <= d0 + 2; d++) { S.t = (d - 1) * 1440; G._debug.newDay(d); out.day1.push(raids().length); }
    const r = raids(); out.list = r.map((q) => [q.town, q.need, q.reward, q.siteId === small.id ? 'small' : 'big', q.title]);
    out.known = [small.known, big.known];
    // 鎮上沒有「剿匪」鈕：灰窯街上與鎮衙裡，按鈕文字都沒有「剿匪」
    S.loc = 'huiyao'; G.enterHere(); const btnStreet = Array.from(document.querySelectorAll('button')).filter((b) => /剿匪/.test(b.textContent)).length;
    S.t = Math.floor(S.t / 1440) * 1440 + 9 * 60; G.setTab('hy_board'); const btnBoard = Array.from(document.querySelectorAll('button')).filter((b) => /^剿匪$/.test(b.textContent.trim())).length;
    out.btn = [btnStreet, btnBoard];
    window.SHL_BP.go('quest'); // UI-D：鎮衙沒掌櫃、還有說話／行會／地方／官府，先出小面板，照點委託榜那張卡
    out.sheet = !!document.querySelector('[data-testid=qsheet-raid-' + small.id + ']');
    // AC-DYN-10：接下小營的單，營到期散去 → 撕榜，不扣聲望、不扣銀
    const q = raids().find((x) => x.siteId === small.id); G.questAct(q.id); out.taken = q.status;
    const rep0 = S.rep.dawn, sv0 = S.silver;
    small.until = G.dayOf(S.t); const dd = G.dayOf(S.t) + 1; S.t = (dd - 1) * 1440; G._debug.newDay(dd);
    out.torn = !raids().some((x) => x.siteId === small.id); out.rep = S.rep.dawn - rep0; out.sv = S.silver - sv0;
    // 官府清剿也撕榜
    const g = DY.force('camp', 'Z2-A4-S10', {}); g.born -= 3; const de = G.dayOf(S.t) + 1; S.t = (de - 1) * 1440; G._debug.newDay(de);
    out.postedG = raids().some((x) => x.siteId === g.id);
    DY.remove ? 0 : 0;
    return out;
  });
  check('AC-DYN-9 沒有流寇營時委託板沒有剿匪單', a9.none === 0 && a9.none3 === 0, a9);
  check('AC-DYN-9 流寇營存在滿 2 日後，所屬鎮委託板恰 1 張：小營 ×2／35 兩、大營 ×4／59 兩；營的 known 提到 1', JSON.stringify(a9.day1) === '[0,2]' && a9.list.some((x) => x[0] === 'huiyao' && x[1] === 2 && x[2] === 35 && x[3] === 'small') && a9.list.some((x) => x[0] === 'duyin' && x[1] === 4 && x[2] === 59 && x[3] === 'big') && a9.known.every((k) => k >= 1) && a9.sheet, a9);
  check('AC-DYN-9 鎮上（街上與鎮衙）沒有「剿匪」鈕，剿匪一律到營地做', a9.btn[0] === 0 && a9.btn[1] === 0, a9.btn);
  check('AC-DYN-10 接下的剿匪單：營到期散去 → 撕榜，不扣聲望、不扣銀', a9.taken === 'active' && a9.torn && a9.rep === 0 && a9.sv === 0, a9);

  // ================= AC-DYN-11 清剿／AC-DYN-12 攔路 =================
  await reset();
  const a11 = await run(() => {
    const G = window.SHL, S = G.state, DY = window.SHL_DYN, R = S.world.region;
    const s = DY.force('camp', 'Z2-A2-S08', { big: true }); s.known = 2; s.born -= 3;
    const d0 = G.dayOf(S.t) + 1; S.t = (d0 - 1) * 1440; G._debug.newDay(d0); // 貼單
    S.t = (d0 - 1) * 1440 + 9 * 60; S.loc = 'huiyao'; G.enterHere(); G.setTab('hy_board');
    const q = S.quests.find((x) => x.kind === 'raid' && x.siteId === s.id); G.questAct(q.id);
    S.loc = 'chakou'; G.enterHere();
    const B0 = R.B, crew0 = R.crew, out = { hours: [] };
    // 半路遇襲（若有）先打掉
    DY.go(s.id); if (S.scene === 'combat') { S.combat.enemies.forEach((e) => G._debug.killEnemy(e)); G._debug.victory(); G.lootDone(); }
    out.scene = S.scene;
    const B1 = R.B, crew1 = R.crew;
    for (let i = 0; i < 4; i++) {
      const t0 = S.t; DY.act('sneak'); out.hours.push((S.t - t0) / 60);
      out.foes = S.combat ? S.combat.enemies.length : -1;
      S.combat.enemies.forEach((e) => G._debug.killEnemy(e)); G._debug.victory(); G.lootDone(); S.hp = G.maxHp();
    }
    out.dB = +(R.B - B1).toFixed(2); out.dcrew = R.crew - crew1; out.state = s.state; out.pulse = DY.X().pulse.huiyao.O;
    out.cd = DY.X().slotCd[s.slot] - G.dayOf(S.t); out.blockCd = DY.X().blockCd.yj.camp - G.dayOf(S.t);
    out.q = [q.status, q.prog, q.need];
    out.pBefore = DY.blockP('yj', G.dayOf(S.t) + 1).camp;
    // 隔天日結：灰窯 O 多 +1（pulse）
    DY.leave(); const T = S.world.towns.huiyao, O0 = T.O; G._debug.setNoise(false);
    const d1 = G.dayOf(S.t) + 1; S.t = (d1 - 1) * 1440;
    const Ostar = T.O; G._debug.newDay(d1); out.dO = +(T.O - O0).toFixed(2);
    out.pulseAfter = DY.X().pulse.huiyao.O;
    // 剛剿過 ×0.5：同樣的世界數字下，把 blockCd 拿掉再算一次
    const bc = DY.X().blockCd.yj; DY.X().blockCd.yj = {}; out.pNoCd = DY.blockP('yj', G.dayOf(S.t)).camp; DY.X().blockCd.yj = bc; out.pCd = DY.blockP('yj', G.dayOf(S.t)).camp;
    // 交單：破曉 +3、35／59 兩照 questReward（漂泊者沒有加成）
    S.t = Math.floor(S.t / 1440) * 1440 + 9 * 60; S.loc = 'huiyao'; G.enterHere(); G.setTab('hy_board'); const rep0 = S.rep.dawn, sv0 = S.silver; G.questAct(q.id);
    out.turnin = [S.rep.dawn - rep0, S.silver - sv0, q.status];
    return out;
  });
  check('AC-DYN-11 清剿：每次「清剿」耗 2 小時、打 1 名', a11.scene === 'dynsite' && a11.hours.every((h) => h === 2) && a11.foes === 1, a11.hours);
  check('AC-DYN-11 殺光大營：B −10、crew −2、該格冷卻 10 日、該區塊 10 日流寇營機率 ×0.5', a11.dB === -10 && a11.dcrew === -2 && a11.state === 'cleared' && a11.cd === 10 && a11.blockCd === 10 && near(a11.pCd, a11.pNoCd * 0.5, 1e-9), a11);
  check('AC-DYN-11 隔日所屬鎮 O 多 +1（pulse，用完歸零）', a11.pulse === 1 && a11.pulseAfter === 0, a11);
  check('AC-DYN-11／9.1 剿匪單：殺光即達成，交單 59 兩、破曉 +3', a11.q[0] === 'done' && a11.turnin[0] === 3 && a11.turnin[1] === 59 && a11.turnin[2] === 'claimed', a11);
  await reset();
  const a12 = await run(() => {
    const G = window.SHL, S = G.state, DY = window.SHL_DYN, D = window.SHL_DATA;
    const s = DY.force('camp', 'Z2-A2-S08', { big: false }); s.born -= 3; const d = G.dayOf(S.t) + 1; S.t = (d - 1) * 1440; G._debug.newDay(d);
    const q = S.quests.find((x) => x.kind === 'raid'); q.status = 'active';
    S.loc = 'chakou'; S.event = { id: 'bandit', dest: 'chakou', result: null }; S.scene = 'event'; const out = { ev: !!D.EVENTS.find((e) => e.id === 'bandit') };
    G.eventChoose('fight'); out.combat = S.scene; const sv0 = S.silver;
    S.combat.enemies.forEach((e) => G._debug.killEnemy(e)); G._debug.victory(); out.loot = S.silver - sv0; G.lootDone();
    out.prog = q.prog; out.men = s.men; out.silverRange = D.ENEMIES.bandit.silver;
    return out;
  });
  check('AC-DYN-12 野徑「劫匪攔路」照舊可出現、可擊殺、掉 3–7 兩；殺的不計入剿匪單、不減營裡人手', a12.ev && a12.combat === 'combat' && a12.loot >= 3 && a12.loot <= 7 && a12.prog === 0 && a12.men === 2 && JSON.stringify(a12.silverRange) === '[3,7]', a12);

  // ================= AC-DYN-13 發現 =================
  await reset();
  const a13 = await run(() => {
    const G = window.SHL, S = G.state, DY = window.SHL_DYN, out = {};
    S.loc = 'chakou'; G.enterHere();
    const s = DY.force('camp', 'Z2-A2-S08', { big: false });
    const pt = () => DY.mapPoints().find((p) => p.id === s.id) || null; // 資料層：地圖的點來源回傳什麼（不綁地圖分頁結構）
    out.p0 = pt();
    // 聽傳聞：有未知點時題材加 site 40；一直聽到 site 為止（每次換一個新種子狀態）
    S.loc = 'huiyao'; G.enterHere(); S.t = Math.floor(S.t / 1440) * 1440 + 10 * 60; let tries = 0;
    while (!S.rumors.some((r) => r.kind === 'site') && tries++ < 40) { S.rumors = []; S.freeRumor = {}; G.setTab('hy_inn'); G.hearRumor(); }
    const r = S.rumors.find((x) => x.kind === 'site'); out.k1 = s.known; out.rumorText = r && r.text; out.truth = r && r.truth;
    out.p1 = pt();
    // 查探：餌就換一則屬實的
    if (r.truth !== 'true') r.truth = 'true';
    S.loc = 'chakou'; G.enterHere(); G.investigate(r.id); out.k2 = s.known; G.eventDone();
    out.p2 = pt(); const L = DY.SLOTS[s.slot];
    // 設為目的地：人在灰窯 → 目的地是近點，route() 有路；到了近點才「前往」
    S.loc = 'huiyao'; G.enterHere(); G.toMap(); DY.setGoal(s.id); out.dest = S.dest; out.route = G.route('huiyao', S.dest).stops; out.slotXY = [L.x, L.y];
    window.SHL_WMAP.setView({ cx: window.SHL_DATA.NODES.chakou.x, cy: window.SHL_DATA.NODES.chakou.y, z: 32 }, 0); /* DEV-ART2-f：小旗在近點旁，對準近點看 */ const fl = document.querySelector('[data-testid="dflag-chakou"]'); out.dom = !!fl && fl.dataset.ids.split(',').includes(s.id) && !document.querySelector('[data-testid="snode-' + s.id + '"]'); // 整合 DEV-MAP2：動態點經 SHL_WMAP.addPointSource 畫在連續縮放的地圖上；DEV-ART2-a（3.4）：已知的動態點改成近點那一區旁的小旗
    // 市集生成當日玩家在鎮上 → 日誌一行、known = 1
    S.loc = 'huiyao'; G.enterHere(); const n0 = S.log.length; const f = DY.force('fair', 'Z2-A2-S03'); out.fairKnown = f.known; out.fairLog = S.log.slice(n0).map((l) => l.text).join('｜');
    return out;
  });
  check('AC-DYN-13 新點 known = 0：地圖點來源（mapPoints）不回傳', a13.p0 === null, a13);
  check('AC-DYN-13 聽到 site 傳聞 → known 1：只回傳近點位置、state rumor、不能設為目的地', a13.k1 === 1 && a13.p1 && a13.p1.state === 'rumor' && a13.p1.travel === null && a13.p1.near === 'chakou' && /野徑岔口/.test(a13.rumorText || ''), a13.p1);
  check('AC-DYN-13 查探該傳聞 → known 2：回傳該格的 Z0 座標、state known、travel＝近點', a13.k2 === 2 && a13.p2 && a13.p2.state === 'known' && a13.p2.x === a13.slotXY[0] && a13.p2.y === a13.slotXY[1] && a13.p2.travel === 'chakou' && a13.p2.icon === 'n_dyn_camp', a13.p2);
  check('6.3 設為目的地：目的地是近點（野徑岔口）、route() 走得到；新地圖（addPointSource）在野徑岔口旁畫一面小旗', a13.dest === 'chakou' && a13.route && a13.route[a13.route.length - 1] === 'chakou' && a13.dom, a13);
  check('AC-DYN-13 市集生成時玩家在鎮上 → 日誌一行、known = 1', a13.fairKnown === 1 && /遊方市集/.test(a13.fairLog), a13);

  // ================= AC-DYN-14 探查順序 =================
  await reset();
  const a14 = await run(() => {
    const G = window.SHL, S = G.state, DY = window.SHL_DYN, out = {};
    S.loc = 'chakou'; G.enterHere(); S.found.chakou = 0;
    const s = DY.force('den', 'Z2-A2-S08'); s.known = 1;
    const rng0 = S.rng; G.explore(); out.k = s.known; out.found = S.found.chakou || 0; out.ev = S.event && S.event.id;
    G.eventDone(); const s2 = DY.force('relic', 'Z2-A4-S02'); out.n2 = s2.near; // 青霧藥林，不影響岔口
    G.explore(); out.found2 = S.found.chakou || 0;
    return out;
  });
  check('AC-DYN-14 近點有未發現動態點時，探查先判動態點；判中（known 1 必中）則本次不推進 EXPLORE 清單；沒有時照舊', a14.k === 2 && a14.found === 0 && a14.ev === 'dyn', a14);

  // ================= AC-DYN-15 祭壇日程 =================
  await reset();
  const a15 = await run(() => {
    const G = window.SHL, S = G.state, DY = window.SHL_DYN, out = { days: [], wild: [], hold: [] };
    G._debug.setNoise(true);
    for (let d = 2; d <= 121; d++) {
      S.t = (d - 1) * 1440; G._debug.newDay(d);
      const ds = G.dayOfSeason(S.t), F = DY.festOf(d), alt = DY.sites().filter((x) => x.kind === 'altar');
      if (F.on) out.days.push(ds); out.wild.push(alt.length);
      if (F.hold) { const bad = DY.sites().filter((x) => x.kind !== 'altar' && ['Z2-A1-S01', 'Z2-A3-S01', 'Z2-A4-S01'].includes(x.slot) && x.born >= F.d15 - 7); if (bad.length) out.hold.push(d); }
    }
    out.uniq = Array.from(new Set(out.days)); out.maxWild = Math.max(...out.wild); out.nDays = out.days.length;
    S.t = (14 - 1) * 1440 + 9 * 60; S.loc = 'huiyao'; G.enterHere(); G.setTab('hy_shrine'); out.btn = !!document.querySelector('[data-testid=dyn-bld]');
    return out;
  });
  check('AC-DYN-15 每季第 13–16 日窯神廟有祭場、野壇 ≤ 1；其他日子沒有；祭期前 5 日起野壇格不接受其他類', JSON.stringify(a15.uniq) === '[13,14,15,16]' && a15.nDays === 16 && a15.maxWild <= 1 && !a15.hold.length && a15.btn, a15);

  // ================= AC-DYN-16 第一版範圍、AC-DYN-3 類型對格、AC-DYN-2 決定性 =================
  await reset();
  const a2 = await run(() => {
    const G = window.SHL, DY = window.SHL_DYN, D = window.SHL_DATA;
    const runOnce = (seed, play) => {
      G.restart(seed, 'drifter'); const S = G.state; G._debug.setNoise(true); const log = [];
      const f = (id, x) => { if (!f.dead && /^dyn\.(spawn|gone)$/.test(id)) log.push([G.dayOf(S.t), id, x.id, x.kind || x.why, x.slot || '']); };
      G.onEvent(f);
      for (let d = 2; d <= 121; d++) {
        if (play) { S.loc = 'qingwu'; S.scene = 'wild'; S.t = (d - 2) * 1440 + 9 * 60; G.gather('herb'); S.hp = 999; S.food = 100; S.fat = 0; S.scene = 'town'; S.loc = 'huiyao'; }
        S.t = (d - 1) * 1440; G._debug.newDay(d); S.hp = 999; S.food = 100; S.fat = 0;
      }
      f.dead = true; return log;
    };
    const A = runOnce(77, false), B = runOnce(77, false), C = runOnce(77, true);
    const kinds = {}; A.filter((x) => x[1] === 'dyn.spawn').forEach((x) => { kinds[x[3]] = (kinds[x[3]] || 0) + 1; });
    const typeBad = A.filter((x) => x[1] === 'dyn.spawn').filter((x) => { const L = DY.SLOTS[x[4]], need = D.DYN.KINDS[x[3]].slot; return !L.types.includes(need); });
    return { same: JSON.stringify(A) === JSON.stringify(B), playSame: JSON.stringify(A) === JSON.stringify(C), n: A.length, kinds, typeBad: typeBad.length };
  });
  check('AC-DYN-2 決定性：同 seed 跑兩次 120 日，生成與消失的日期、格完全相同', a2.same && a2.n > 20, { n: a2.n, kinds: a2.kinds });
  check('AC-DYN-2 玩家只採集、睡覺時，與不做事的結果相同', a2.playSame, a2.playSame);
  check('AC-DYN-3 類型對格：流寇營、獸巢只在 C；市集只在 E；遺跡、廢墟只在 D；野壇只在 A', a2.typeBad === 0, a2);
  check('AC-DYN-16 要犯藏處、怪化者巢 120 日內生成 0 次', !a2.kinds.hideout && !a2.kinds.lair, a2.kinds);
  await reset();
  const a16 = await run(() => {
    const G = window.SHL, S = G.state, DY = window.SHL_DYN; const out = {};
    ['relic', 'ruin'].forEach((k, i) => { const s = DY.force(k, i ? 'Z2-A4-S03' : 'Z2-A3-S04'); s.known = 2; S.loc = s.near; G.enterHere(); DY.go(s.id); if (S.scene === 'combat') { S.combat.enemies.forEach((e) => G._debug.killEnemy(e)); G._debug.victory(); G.lootDone(); } out[k] = { scene: S.scene, enter: document.querySelectorAll('[data-testid=dyn-act-enter]').length, note: /進不去/.test(document.querySelector('[data-testid=dyn-panel]').textContent) }; DY.leave(); });
    return out;
  });
  check('AC-DYN-16（DEV-FIX-PLAY 改：SPEC-DUN 8.4 入口已開）遺跡、廢墟有「進去」鈕、不再寫「進不去」（進去之後的流程見 tests/e2e-devfixplay.js）', a16.relic.scene === 'dynsite' && a16.relic.enter === 1 && a16.ruin.enter === 1 && !a16.relic.note && !a16.ruin.note, a16);

  // ================= AC-DYN-17 存檔 =================
  await reset();
  const a17 = await run(() => {
    const G = window.SHL, S = G.state, DY = window.SHL_DYN;
    G._debug.setNoise(true); for (let d = 2; d <= 30; d++) { S.t = (d - 1) * 1440; G._debug.newDay(d); }
    const before = JSON.stringify(S.dyn); G.save();
    G.init({}); const after = JSON.stringify(G.state.dyn);
    const raw = G.readRaw(); delete raw.state.dyn; localStorage.setItem(G.SAVE_KEY, JSON.stringify(raw));
    let err = null; try { G.init({}); } catch (e) { err = String(e); }
    const fresh = G.state.dyn;
    return { same: before === after, n: JSON.parse(before).sites.length, err, filled: !!fresh && Array.isArray(fresh.sites) && fresh.sites.length === 0 && !!fresh.pulse };
  });
  check('AC-DYN-17 存讀後 S.dyn 完全一致；缺 S.dyn 的舊檔補空、不丟錯', a17.same && !a17.err && a17.filled, a17);

  // ================= FIX-DYN 開局第一週保證至少生成一個動態地點 =================
  const fw = await run(() => {
    const G = window.SHL, S = () => G.state, DY = window.SHL_DYN, Y = window.SHL_DATA.DYN, out = { seeds: 60, ok: 0, byDay: {} };
    for (let i = 1; i <= out.seeds; i++) {
      G.restart(9000 + i * 31, 'drifter'); G._debug.setNoise(true); G._debug.dyn(true);
      let got = 0; for (let d = 2; d <= 7 && !got; d++) { S().t = (d - 1) * 1440; G._debug.newDay(d); if (DY.X().firstBorn) got = d; }
      if (got) { out.ok++; out.byDay[got] = (out.byDay[got] || 0) + 1; }
    }
    // 強制情境：當日擲骰封頂 0（自然生成全關），只剩保底——第 2 日沒有、第 3 日恰一個、之後到第 7 日不再加
    const cap0 = Y.DAILY_P_CAP; Y.DAILY_P_CAP = 0;
    try {
      G.restart(9001, 'drifter'); G._debug.setNoise(true); G._debug.dyn(true); const n = [];
      for (let d = 2; d <= 7; d++) { S().t = (d - 1) * 1440; G._debug.newDay(d); n.push(DY.sites().length); }
      out.forced = n; out.kind = DY.sites()[0] && DY.sites()[0].kind;
    } finally { Y.DAILY_P_CAP = cap0; }
    return out;
  });
  check('FIX-DYN 開局第一週：' + fw.seeds + ' 個種子全都在第 7 日前生成至少一個動態地點', fw.ok === fw.seeds, fw);
  check('FIX-DYN 保底：自然生成全關時，第 2 日沒有、第 3 日恰好保底生一個、到第 7 日不再加', JSON.stringify(fw.forced) === '[0,1,1,1,1,1]' && !!fw.kind, fw);

  // ================= FIX-DYN 有傳聞或跡象（known 1）的點：改天走到近點就標上 =================
  await reset();
  const nr = await run(() => {
    const DY = window.SHL_DYN, out = {};
    const s = DY.force('camp', 'Z2-A2-S08', { big: false }); s.known = 1;
    DY.passed(['huiyao']); out.other = s.known;           // 不是近點：不變
    DY.passed(['chakou']); out.near = s.known;            // 近點：標上
    return out;
  });
  check('FIX-DYN known 1 的點，路線經過或抵達它的近點就標上（known 2）；經過別處不變', nr.other === 1 && nr.near === 2, nr);

  // ================= FIX-DYN 地圖上畫傳聞的大概位置（模糊範圍，不是精確的點） =================
  await reset();
  const ra = await run(() => {
    const G = window.SHL, S = G.state, DY = window.SHL_DYN, D = window.SHL_DATA, out = {};
    const s = DY.force('camp', 'Z2-A2-S08', { big: false }); s.known = 1;
    S.loc = 'huiyao'; G.enterHere(); G.toMap();
    const N = D.NODES[s.near], L = DY.SLOTS[s.slot]; window.SHL_WMAP.setView({ cx: N.x, cy: N.y, z: 16 }, 0);
    const p = DY.mapPoints().find((q) => q.id === s.id), c = document.querySelector('[data-testid="warea-' + s.id + '"]');
    // DEV-ART2-f：水墨輿圖拉開了：圓心、空位都換成畫面上的位置再比（像素輿圖兩者相同）
    const IG = window.SHL_INKGEO && window.SHL_INKGEO.on() ? window.SHL_INKGEO : null, disp = (k) => { const q = DY.SLOTS[k]; return IG ? IG.beside(q.near, q.x, q.y, q.h) : [q.x, q.y]; };
    out.pt = p && { x: p.x, y: p.y, area: IG ? IG.nearR(s.near) : p.area, state: p.state }; out.node = window.SHL_SITES.posOf(s.near); out.slot = disp(s.slot);
    out.circle = c && { cx: +c.getAttribute('data-x'), cy: +c.getAttribute('data-y'), r: +c.getAttribute('data-r'), rings: c.querySelectorAll('circle').length };
    out.slotIn = !!out.circle && Math.hypot(out.slot[0] - out.circle.cx, out.slot[1] - out.circle.cy) < out.circle.r;
    // 同一近點的所有空位都在圈裡（半徑不洩漏是哪一格）
    out.allIn = !!out.circle && Object.keys(DY.SLOTS).filter((k) => DY.SLOTS[k].near === s.near).every((k) => Math.hypot(disp(k)[0] - out.circle.cx, disp(k)[1] - out.circle.cy) < out.circle.r);
    const br = c && c.getBoundingClientRect(); out.px = br ? Math.round(br.width) : 0;
    s.known = 2; G.toMap(); out.after = !!document.querySelector('[data-testid="warea-' + s.id + '"]');
    s.known = 1; G.toMap(); window.SHL_WMAP.setView({ cx: N.x, cy: N.y, z: 16 }, 0);
    return out;
  });
  check('FIX-DYN 地圖：known 1 的點在近點一帶畫一圈模糊範圍（同心圓疊出濃淡、圓心＝近點、真正的格在圈內、同近點所有空位都在圈內、畫面上夠大）', !!ra.circle && Math.abs(ra.circle.cx - ra.node[0]) < 0.06 && Math.abs(ra.circle.cy - ra.node[1]) < 0.06 && Math.abs(ra.circle.r - ra.pt.area) < 0.06 && ra.circle.rings >= 3 && ra.slotIn && ra.allIn && ra.px >= 40, ra);
  check('FIX-DYN 地圖：標上（known 2）以後範圍拿掉、改畫在該格', ra.after === false, ra);
  if (WANT_SHOTS || process.env.FIXDYN_SHOTS) {
    const dir = path.join(ROOT, 'docs/evidence/shots-fixdyn-1129'); fs.mkdirSync(dir, { recursive: true });
    await page.waitForTimeout(400);
    await page.screenshot({ path: path.join(dir, 'fixdyn-01-rumor-area.png'), clip: { x: 0, y: 0, width: 1280, height: 720 } }); console.log('SHOT  docs/evidence/shots-fixdyn-1129/fixdyn-01-rumor-area.png');
    await ui(() => { const D = window.SHL_DATA, DY = window.SHL_DYN; const t = DY.force('den', 'Z2-A3-S03'); t.known = 1; const N = D.NODES[t.near]; window.SHL.toMap(); window.SHL_WMAP.setView({ cx: (N.x + D.NODES.chakou.x) / 2, cy: (N.y + D.NODES.chakou.y) / 2, z: 8 }, 0); });
    await page.waitForTimeout(400);
    await page.screenshot({ path: path.join(dir, 'fixdyn-02-rumor-areas-far.png'), clip: { x: 0, y: 0, width: 1280, height: 720 } }); console.log('SHOT  docs/evidence/shots-fixdyn-1129/fixdyn-02-rumor-areas-far.png');
  }

  // ================= AC-DYN-42、43 路上事件 =================
  await reset();
  const a42 = await run(() => {
    const G = window.SHL, S = G.state, DY = window.SHL_DYN, out = {};
    S.loc = 'huiyao'; S.t = 9 * 60; G.enterHere();
    const pv = (to) => G.travelPreview(to).risk;
    G._debug.dyn(false); const off = ['chakou', 'kugu', 'yizhan', 'fuzhao'].map(pv);
    G._debug.dyn(true); DY.clearAll(); const on0 = ['chakou', 'kugu', 'yizhan', 'fuzhao'].map(pv);
    const c = DY.force('camp', 'Z2-A2-S08', { big: true }); const on1 = ['chakou', 'kugu', 'yizhan', 'fuzhao'].map(pv);
    out.same = JSON.stringify(off) === JSON.stringify(on0); out.ratio = on1.map((v, i) => +(v / on0[i]).toFixed(3)); out.on0 = on0; out.on1 = on1;
    // 遇襲判定次數相同：同 seed、同路線 200 趟，有營與沒營時 rnd() 判遇襲的結果序列一樣（risk 相同的路線）
    return out;
  });
  check('AC-DYN-42 沒有動態點時 travelPreview().risk 與關掉 DYN 完全相同；有流寇營時只多局部路險倍率（經過野徑藥林的路線 ×1.15，不經過的不變）', a42.same && a42.ratio[0] === 1.15 && a42.ratio[2] === 1 , a42);
  await reset();
  const a43 = await run(() => {
    const G = window.SHL, S = G.state, DY = window.SHL_DYN, out = { dyn: 0, n: 0, keys: {} };
    DY.force('camp', 'Z2-A2-S08', { big: true });
    const edges = G.route('huiyao', 'chakou');
    for (let i = 0; i < 2000; i++) {
      S.t = (Math.floor(i / 20) + 1) * 1440 + 9 * 60; S.scene = 'map'; S.event = null;
      G._debug.startEvent ? 0 : 0;
      window.SHL._k.S; // noop
      G._debug.startEvent('chakou', edges);
      out.n++; if (S.event && S.event.id === 'dyn') { out.dyn++; out.keys[S.event.h] = (out.keys[S.event.h] || 0) + 1; }
    }
    out.share = +(out.dyn / out.n).toFixed(3);
    return out;
  });
  check('AC-DYN-43 有合格動態事件時，遇襲後抽到動態事件的比例 40%（2000 次，±3 個百分點）', Math.abs(a43.share - 0.4) <= 0.03, a43);

  // ================= AC-DYN-45（R1 退走後生廢墟 30%） =================
  await reset();
  const a45 = await run(() => {
    const G = window.SHL, S = G.state, DY = window.SHL_DYN; let ruin = 0, n = 0;
    for (let d = 2; d < 1202; d++) {
      DY.X().queue = []; S.t = (d - 1) * 1440 + 9 * 60;
      S.event = { id: 'dyn', h: 'ev_caravan', road: true, dest: 'chakou', result: null, stage: 'open', block: 'yj', dyn: { title: '', text: '', opts: [] } }; S.scene = 'event';
      G.eventChoose('leave'); n++; if (DY.X().queue.some((q) => q.kind === 'ruin')) ruin++;
    }
    return { share: +(ruin / n).toFixed(3), n };
  });
  check('AC-DYN-45 R1 商隊求援退走後生廢墟比例 30%（1200 次，±3 個百分點）', Math.abs(a45.share - 0.3) <= 0.03, a45);

  // ================= AC-DYN-46、48 =================
  const a48 = await run(() => {
    const D = window.SHL_DATA; const ev = D.DYN_EVENTS, txt = JSON.stringify(ev) + JSON.stringify(D.DYN_EV_STR);
    return { n: ev.length, brothel: ev.filter((e) => JSON.stringify(e.where || {}).match(/jiuwei|brothel|qinglou|九尾/)).length, bad: /迷藥|綁人|販人|九尾/.test(txt) };
  });
  check('AC-DYN-48 DYN_EVENTS 沒有任何一件掛九尾樓或其他青樓設施；選項裡沒有迷藥、綁人、販人', a48.brothel === 0 && !a48.bad, a48);

  // ================= DEV-DYN-b：城內、天象、勢力事件 =================
  // AC-DYN-41 熱區：城內事件只出現在 10.3 所列的既有建築；平面圖熱區（建築）數量不變
  const a41 = await run(() => {
    const D = window.SHL_DATA, DEF = window.SHL_DYN.EVDEF;
    const LIST = ['dy_board', 'hy_market', 'dy_market', 'hy_apoth', 'dy_apoth', 'hy_board', 'dy_tower', 'hy_inn', 'dy_inn'];
    const town = Object.keys(DEF).filter((k) => DEF[k].src === 'town' && !/^kid_/.test(k) && !['ev_famine', 'ev_corpse', 'ev_fire', 'ev_star_fair', 'ev_quack', 'ev_boar'].includes(k)), bad = []; // DEV-EVT-d 的中小事件另在 e2e-devevtd 驗（地點用角色找） // DEV-CHILD 的 K1–K5（kid_*）是 SPEC-CHILD 的小事件，另在 e2e-devchild 驗
    town.forEach((k) => Object.values(DEF[k].where).forEach((b) => { if (!LIST.includes(b) || !D.BUILDINGS[b]) bad.push(k + ':' + b); }));
    const all = []; Object.keys(DEF).forEach((k) => Object.values(DEF[k].where || {}).forEach((b) => all.push(b)));
    return { n: town.length, bad, allExist: all.every((b) => !!D.BUILDINGS[b]), counts: Object.keys(D.PLACES).filter((p) => !D.PLACES[p].reg).map((p) => D.PLACES[p].buildings.length).join(','), nb: Object.keys(D.BUILDINGS).filter((b) => D.PLACES[D.BUILDINGS[b].place] && !D.BUILDINGS[b].reg && !(window.SHL_ISO && Object.values(window.SHL_ISO._t.AREA).some((x) => x.stalls && x.stalls[b]))).length };   // 2026-12-06：早市三攤是斜視角登記的（js/ui_localiso.js AREA.stalls），不是地點資料 // DEV-REGION2：其他大區的城鎮另在 e2e-devregion2 驗 // DEV-NODE：新地點的建築（小攤、借宿、祠、烽台）不在平面圖上，不算
  });
  check('AC-DYN-41 城內 5 件只掛在 10.3 所列的既有建築；所有事件的地點都是既有建築；平面圖建築數不變（7,6,4,2,1,1；共 21 棟：DEV-HUNT 在灰窯鎮加了皮匠鋪）', a41.n === 5 && !a41.bad.length && a41.allExist && a41.counts === '7,6,4,2,1,1' && a41.nb === 21, a41);
  // 失竊：在天星分號開「動靜」→ 查案（檢定固定成功）→ 照線索追 → 打贏逃兵 → 15 兩、天星 +2、事件結束
  await reset();
  const t2 = await run(() => {
    const G = window.SHL, S = G.state, DY = window.SHL_DYN, out = {};
    const e = DY.startEv('ev_theft', 'huiyao', G.dayOf(S.t));
    S.t = Math.floor(S.t / 1440) * 1440 + 9 * 60; S.loc = 'huiyao'; G.enterHere();
    out.note = (document.querySelector('[data-testid=dyn-note]') || {}).textContent;
    G.setTab('hy_market'); window.SHL_TALK.open(); window.SHL_TALK.act('lv:svc'); out.btn = !!document.querySelector('[data-testid=dyn-bld]'); window.SHL_TALK.act('back'); // UI-D：「動靜」在掌櫃圖示環「服務」那一層
    const keep = G._k.rnd; G._k.rnd = () => 0;
    DY.openBld(); G.eventChoose(e.id + ':investigate'); out.r1 = S.event.result; G.eventDone(); G.setTab('hy_market');
    DY.openBld(); out.opts2 = S.event.dyn.opts.map((o) => o.k); const sv = S.silver, star = S.rep.star; G.eventChoose(e.id + ':chase');
    G._k.rnd = keep;
    out.combat = S.scene; S.combat.enemies.forEach((x) => G._debug.killEnemy(x)); G._debug.victory(); G.lootDone();
    out.after = { scene: S.scene, res: S.event && S.event.result, star: S.rep.star - star, open: S.dyn.ev.some((x) => x.id === e.id) };
    G.eventDone(); out.back = S.scene + '/' + S.townTab;
    return out;
  });
  check('10.3 失竊：街上有告示、天星分號有「動靜」；查案→照線索追→打贏逃兵：天星 +2、事件結束、回到店裡', /失竊/.test(t2.note || '') && t2.btn && t2.opts2.some((k) => /:chase$/.test(k)) && t2.combat === 'combat' && t2.after.star === 2 && !t2.after.open && /追回/.test(t2.after.res || '') && t2.back === 'town/hy_market', t2);
  // AC-DYN-40 節流（另見下方模擬的違反次數）、10.2 數字
  const c40 = await run(() => window.SHL_DYN.EVC);
  check('10.2 節流常數：每鎮每日封頂 0.30、每鎮 2 件、同建築 1 件、勢力 1 件且隔 3 日、小＋中 5 件（SPEC-EVT 4.4 由 4 改 5）、冷卻 10 日', c40.townDayCap === 0.3 && c40.perTown === 2 && c40.perBld === 1 && c40.facMax === 1 && c40.facGap === 3 && c40.totalMax === 5 && c40.cd === 10, c40);
  // AC-DYN-44 pulse：每鎮每日合計 ±2、匪勢 ±3（量 townTick／regionTick 實際拿到的值）
  await reset();
  const a44 = await run(() => {
    const G = window.SHL, S = G.state, DY = window.SHL_DYN; const seen = []; const orig = DY.takePulse;
    DY.takePulse = (tid) => { const v = orig(tid); seen.push([tid, tid === 'B' ? Math.abs(v) : Math.max(Math.abs(v.P), Math.abs(v.O))]); return v; }; // DEV-REGION2：城鎮循環多了鎮西城，改照 tid 分
    G._debug.setNoise(true);
    for (let d = 2; d <= 121; d++) { if (d % 7 === 0) { DY.addPulse('huiyao', { P: 5, O: -4 }); DY.addPulseB(-7); } S.t = (d - 1) * 1440; G._debug.newDay(d); }
    DY.takePulse = orig;
    return { n: seen.length, max: Math.max(...seen.map((x) => x[1])), town: Math.max(...seen.filter((x) => x[0] !== 'B').map((x) => x[1])), B: Math.max(...seen.filter((x) => x[0] === 'B').map((x) => x[1])) };
  });
  check('AC-DYN-44 pulse：每鎮每日 ±2 內、匪勢 ±3 內（灌超量也封頂）', a44.n > 300 && a44.town <= 2 && a44.B <= 3 && a44.town === 2 && a44.B === 3, a44);
  // AC-DYN-45 F2 無人介入的巡邏勝率：Geff 1 → 50%、Geff 2 → 65%
  await reset();
  const a45b = await run(() => {
    const G = window.SHL, S = G.state, DY = window.SHL_DYN, T = S.world.towns.huiyao; const rate = (g) => { let w = 0; for (let d = 1000; d < 3000; d++) { T.Geff = g; S.world.region.crew = 4; DY.X().queue = []; if (DY.patrolOutcome(d) === 'patrolWin') w++; } return +(w / 2000).toFixed(3); };
    return { g1: rate(1), g2: rate(2) };
  });
  check('AC-DYN-45 F2 斷路幫與巡邏衝突無人介入：巡邏勝率 Geff 1 時 50%、Geff 2 時 65%（各 2000 次，±3 個百分點）', Math.abs(a45b.g1 - 0.5) <= 0.03 && Math.abs(a45b.g2 - 0.65) <= 0.03, a45b);
  // AC-DYN-46 天象依賴：沒有連日天象時 W1–W4、R5 的紅霧潮條件 120 日內觸發 0 次
  await reset();
  const a46 = await run(() => {
    const G = window.SHL, S = G.state, DY = window.SHL_DYN; let wx = 0, r5 = 0;
    G._debug.forceWxEvent(null); G._debug.setNoise(true);
    const f = (id, x) => { if (id === 'dyn.ev.start' && /^wx_/.test(x.key)) wx++; }; G.onEvent(f);
    for (let d = 2; d <= 121; d++) { S.t = (d - 1) * 1440; G._debug.newDay(d); DY.X().sites = DY.X().sites.filter((s) => !(s.kind === 'den' && s.block === 'sj')); DY.recompute(); if (DY.ROAD.ev_bonepicker.weight({ blocks: new Set(['sj']), edges: [], B: 30 }) > 0) r5++; }
    G._debug.wxReset();
    return { wx, r5 };
  });
  check('AC-DYN-46 沒有連日天象時：W1–W4 觸發 0 次；R5 撿骨人的紅霧潮條件 0 次', a46.wx === 0 && a46.r5 === 0, a46);
  // 10.6 天象：種子 20261127 第 46 天候日颶風前兆 → 兩鎮委託板出「颶風前搶修」；加固（粗鐵 ×2、3 小時）得 15 兩；來襲首日該鎮衝擊減半（pulse）
  await reset({ seed: 20261127 });
  const w1 = await run(() => {
    const G = window.SHL, S = G.state, DY = window.SHL_DYN, out = {};
    G._debug.setNoise(true); for (let d = 2; d <= 47; d++) { S.t = (d - 1) * 1440; G._debug.newDay(d); }
    out.open = S.dyn.ev.filter((e) => e.key === 'wx_typhoon_prep').map((e) => e.town + ':' + e.bld);
    S.t += 9 * 60; S.loc = 'huiyao'; G.enterHere(); G._debug.addItem({ k: 'ore_fe', n: 2 }); G.setTab('hy_board'); DY.openBld();
    const e = S.dyn.ev.find((x) => x.key === 'wx_typhoon_prep' && x.town === 'huiyao'); const sv = S.silver; G.eventChoose(e.id + ':fix'); out.res = S.event.result; out.silver = S.silver - sv;
    G.eventDone();
    const p0 = DY.X().pulse.huiyao.P; S.t = (48 - 1) * 1440; G._debug.newDay(48); out.pulse = DY.X().pulse.huiyao.P - p0; out.closed = !S.dyn.ev.some((x) => x.key === 'wx_typhoon_prep' && x.state === 'open' && x.until < 48);
    return out;
  });
  check('10.6 W1 颶風前搶修：前兆日兩鎮委託板都有；加固得 15 兩；來襲首日加固過的鎮衝擊減半（pulse P +1）', w1.open.includes('huiyao:hy_board') && w1.open.includes('duyin:dy_board') && w1.silver === 15 && w1.pulse === 1, w1);
  if (WANT_SHOTS) {
    await ui(() => { const G = window.SHL, DY = window.SHL_DYN; G.restart(20261127, 'drifter'); const S = G.state; G._debug.setNoise(true); for (let d = 2; d <= 47; d++) { S.t = (d - 1) * 1440; G._debug.newDay(d); } const s = G.state; s.t += 10 * 60; s.loc = 'duyin'; G.enterHere(); G._debug.addItem({ k: 'ore_fe', n: 2 }); G.setTab('dy_board'); DY.openBld(); });
    await shot(page, 'devdyn-08-wx-typhoon-prep.png'); await audit(page, '天象事件：颶風前搶修');
    await ui(() => { const G = window.SHL, DY = window.SHL_DYN; G.restart(20261129, 'drifter'); const S = G.state; DY.clearAll(); DY.startEv('ev_theft', 'huiyao', G.dayOf(S.t)); DY.startEv('ev_brawl', 'huiyao', G.dayOf(S.t)); S.t = Math.floor(S.t / 1440) * 1440 + 9 * 60; S.loc = 'huiyao'; G.enterHere(); }, 0);
    await shot(page, 'devdyn-07a-town-note.png'); await audit(page, '街上的事件告示');
    await ui(() => { const G = window.SHL, DY = window.SHL_DYN; G.setTab('hy_market'); DY.openBld(); });
    await shot(page, 'devdyn-07-town-theft.png'); await audit(page, '城內事件：失竊');
  }

  // ================= 模擬（AC-DYN-4、20–25、30–32；完整統計見 tools/sim_dyn.js） =================
  const sim = require('../tools/sim_dyn.js');
  const SIM = {};
  for (const mode of ['none', 'raid', 'b60', 'tide']) SIM[mode] = await page.evaluate(sim.pageSim, { seeds: NSEED, days: 120, mode });
  const N = SIM.none;
  check('AC-DYN-4 ' + NSEED + ' seed × 120 日（四種情境）：每區塊同時 ≤ 上限、灰窯原 ≤ 8、各類 ≤ 類上限、同區塊同類 ≤ 1、一格 ≤ 1 點：違反 0 次', ['none', 'raid', 'b60', 'tide'].every((m) => SIM[m].capViol === 0), ['none', 'raid', 'b60', 'tide'].map((m) => SIM[m].capViol));
  check('AC-DYN-5 點消失後該格 5 日內（被清剿 10 日內）不再生成：違反 0 次', ['none', 'raid', 'b60', 'tide'].every((m) => SIM[m].cdViol === 0), ['none', 'raid', 'b60', 'tide'].map((m) => SIM[m].cdViol));
  check('AC-DYN-40 事件節流 ' + NSEED + ' seed × 120 日：每鎮城內 ≤ 2、同一建築 ≤ 1、小＋中 ≤ 5、中事件灰窯原 ≤ 2 且每鎮 ≤ 1、勢力 ≤ 1、同事件同地點 10 日冷卻：違反 0 次', ['none', 'raid', 'b60', 'tide'].every((m) => SIM[m].evViol === 0), ['none', 'raid', 'b60', 'tide'].map((m) => SIM[m].evViol + '/' + SIM[m].evOpenMax));
  const WK = await page.evaluate(sim.pageWalker, { seeds: Math.max(4, Math.round(NSEED / 20)), days: 60 });
  check('AC-DYN-47 腳本玩家（每日 3 趟、一半時間在鎮上）每日遇到新事 0.4–0.9 件（上限照 SPEC-EVT 待驗算第 1 項；DEV-RENLU-W 的難民棚與人路讓渡陰關的事變多，實測 0.817）', WK.perDay >= 0.4 && WK.perDay <= 0.9, WK);
  check('FIX-DYN 發現率：腳本玩家標上（known 2）的動態點占生成數 40–70%（SPEC-DYN 目標）', WK.foundShare >= 0.4 && WK.foundShare <= 0.7, WK.foundShare);
  check('AC-DYN-21 平均同時點數（祭壇外）1.5–3.5', N.liveMean >= 1.5 && N.liveMean <= 3.5, N.liveMean);
  check('AC-DYN-22 流寇營平均座數 0.6–1.5', N.kindMean.camp >= 0.6 && N.kindMean.camp <= 1.5, N.kindMean);
  check('AC-DYN-23 灰窯原一個點都沒有的日子 ≤ 30%', N.zeroShare <= 0.3, N.zeroShare);
  check('AC-DYN-24 B 平均 ≤ 38', N.B.mean <= 38, N.B);
  check('AC-DYN-16 要犯藏處、怪化者巢 ' + NSEED + ' seed × 120 日生成 0 次', ['none', 'raid', 'b60', 'tide'].every((m) => SIM[m].hideoutLair === 0));
  check('AC-DYN-31 匪勢強制 60 起手、不介入：120 日內 B 回到 ≤ 50 的 seed ≥ 90%', SIM.b60.b60back50 >= 0.9, SIM.b60.b60back50);
  check('AC-DYN-32 每次獸潮都沒守住：災後廢墟同時 ≤ 2；灰窯 P 沒有連續 30 日 ≤ 16', SIM.tide.ruinMax <= 2 && SIM.tide.pLow30seeds === 0, { ruinMax: SIM.tide.ruinMax, low: SIM.tide.pLow30seeds });
  check('AC-DYN-30 見營就清：B ≥ 0、P、O 在 SPEC-01 上下限內（P 15–80、O 0–100）', SIM.raid.B.min >= 0 && SIM.raid.P.huiyao.min >= 15 && SIM.raid.P.duyin.min >= 15 && SIM.raid.P.huiyao.max <= 80 && SIM.raid.O.huiyao.min >= 0, { B: SIM.raid.B, P: SIM.raid.P });
  // AC-DYN-25／30 的「每 30 日至少生成 1 座」：FIX-DYN 加了「連 15 日沒生營，流寇營機率 ×3」（D.DYN.CAMP_DRY）後才過
  check('AC-DYN-25 不介入：每個 seed 任一連續 30 日內至少生成 1 座流寇營', N.campNoLock30 === 1, { campNoLock30: N.campNoLock30, campAlive30: N.campAlive30 });
  check('AC-DYN-30 見營就清：流寇營仍每 30 日至少生成 1 座（≥ 95% seed）', SIM.raid.campNoLock30 >= 0.95, SIM.raid.campNoLock30);

  // ================= 截圖（--shots） =================
  if (WANT_SHOTS) {
    await reset();
    await ui(() => {
      const G = window.SHL, S = G.state, DY = window.SHL_DYN;
      [['camp', 'Z2-A2-S08', { big: true }], ['fair', 'Z2-A2-S03'], ['den', 'Z2-A3-S03'], ['relic', 'Z2-A4-S06'], ['ruin', 'Z2-A2-S09'], ['camp', 'Z2-A1-S07']].forEach(([k, s, o]) => { const x = DY.force(k, s, o); x.known = 2; });
      const q = DY.force('den', 'Z2-A4-S02'); q.known = 1;
      DY.X().sites[5].state = 'held'; DY.X().sites[5].owner = 'warlord';
      S.loc = 'huiyao'; G.toMap(); G.setMapView('HY');
    });
    await shot(page, 'devdyn-01-map-hy.png'); await audit(page, '灰窯原全圖的動態點');
    await ui(() => window.SHL.setMapView('Z2-A2'));
    await shot(page, 'devdyn-02-map-a2.png'); await audit(page, '地方頁 A2 的動態點');
    await ui(() => { const G = window.SHL, S = G.state, DY = window.SHL_DYN; const s = DY.sites().find((x) => x.kind === 'camp' && x.state === 'active'); DY.setGoal(s.id); });
    await shot(page, 'devdyn-03-map-goal.png'); await audit(page, '地圖選動態點為目的地');
    await ui(() => { const G = window.SHL, S = G.state, DY = window.SHL_DYN; const s = DY.sites().find((x) => x.kind === 'camp' && x.state === 'active'); S.loc = 'chakou'; G.enterHere(); S.t = Math.floor(S.t / 1440) * 1440 + 22 * 60; DY.go(s.id); if (S.scene === 'combat') { S.combat.enemies.forEach((e) => G._debug.killEnemy(e)); G._debug.victory(); G.lootDone(); } DY.act('scout'); });
    await shot(page, 'devdyn-04-camp.png'); await audit(page, '匪窩現場');
    await ui(() => { const G = window.SHL, S = G.state, DY = window.SHL_DYN; DY.leave(); const s = DY.sites().find((x) => x.kind === 'camp' && x.state === 'active'); s.born -= 3; const d = G.dayOf(S.t) + 1; S.t = (d - 1) * 1440; G._debug.newDay(d); S.t += 9 * 60; S.loc = 'huiyao'; G.enterHere(); G.setTab('hy_board'); });
    await page.evaluate(() => { const g = document.querySelector('[data-testid=quest-grid]'); if (g) g.scrollTop = g.scrollHeight; });
    await shot(page, 'devdyn-05-raid-board.png'); await audit(page, '鎮衙剿匪單');
    await ui(() => { const G = window.SHL, S = G.state, DY = window.SHL_DYN; const f = DY.sites().find((x) => x.kind === 'fair'); f.until = G.dayOf(S.t) + 2; S.loc = 'huiyao'; G.enterHere(); S.t = Math.floor(S.t / 1440) * 1440 + 10 * 60; DY.go(f.id); if (S.scene === 'combat') { S.combat.enemies.forEach((e) => G._debug.killEnemy(e)); G._debug.victory(); G.lootDone(); } G._debug.addItem({ k: 'herb_zx', n: 3 }); G._debug.addItem({ k: 'hide', n: 2 }); window.SHL._k.emit(); });
    await shot(page, 'devdyn-06-fair.png'); await audit(page, '遊方市集');
  }

  check('console 0 error', errors.length === 0, errors.slice(0, 5));
  const fail = results.filter((r) => !r.ok).length;
  console.log('\n結果：' + (results.length - fail) + '/' + results.length + ' PASS' + (fail ? '，' + fail + ' FAIL' : ''));
  await browser.close(); srv.close();
  process.exit(fail ? 1 : 0);
})();
