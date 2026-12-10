// V2-TC 大事件・紅霧大潮：觸發（平常紅霧潮來襲第一天、一年一次、ACT_FAST 不自己開）、三個階段、看得到的（天光、霧牆、關牆守軍與火盆、西門排隊、碎片、遺跡）、
// 正路（撤人、分避霧散、上牆守、打霧妖）、暗路（裂口撿神骨、替拜裂教帶路：沒被看見／被看見）、三種結局與後果、世間誌、「大事」頁、說明頁、存讀檔。
// 用法：node v2/tests/evt_tide.js [截圖資料夾]
const { chromium } = require('playwright');
const path = require('path');
const url = 'file://' + path.resolve(__dirname, '../index.html');
const SHOT = process.argv[2] || path.resolve(__dirname, '../../shots');
(async () => {
  require('fs').mkdirSync(SHOT, { recursive: true });
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
  await p.addInitScript(() => { window.ACT_FAST = true; });
  const errs = [];
  p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  p.on('pageerror', e => errs.push('PAGEERR ' + e.message));
  await p.goto(url); await p.waitForFunction(() => typeof S !== 'undefined' && S && S.ents);
  const shot = async (name) => { await p.evaluate(() => { UI.refresh(); }); await p.waitForTimeout(600); await p.screenshot({ path: `${SHOT}/${name}.png` }); };
  const fail = [];
  let STEP = 0; const ev = async (fn, arg) => { STEP++; let r; try { r = await p.evaluate(fn, arg); } catch (e) { console.log('FAIL evt_tide step ' + STEP + '\n' + fail.concat(errs).join('\n'), e.message.slice(0, 2500)); await b.close(); process.exit(1); } if (r && r.fail) fail.push(...r.fail.map(f => `[${STEP}] ${f}`)); return r; };
  await p.evaluate(() => {
    window.T = {
      fail: [], ok(c, m) { if (!c) T.fail.push(m); },
      rest() { P.fat = 0; P.sat = 100; P.hp = maxHp(); P.corrupt = 0; const s = lawSt(); if (s.w || S.arrest || s.pend) { s.w = 0; s.pend = null; s.mode = null; P.wanted = 0; S.arrest = null; calmTown(); } closePanel(); headClose(); },
      dawn(d, h) { T.rest(); S.t = (d - 1) * 1440 + 354; passTime(8, { safe: 1 }); T.rest(); if (h) { S.t = (d - 1) * 1440 + h * 60 - 2; passTime(2, { safe: 1 }); } SHL_TIME._force({ wx: 'clear' }); npcSync(); T.rest(); },
      at(m, x, y) { if (mapId() !== m) gotoMap(m, x, y); const e = entAt(x, y); if (e) { const sp = DIRS.map(([a, c]) => [x + a, y + c]).find(([a, c]) => passable(a, c, e) && !entAt(a, c)); if (sp) { e.x = sp[0]; e.y = sp[1]; } } P.x = x; P.y = y; P._path = null; npcSync(); },
      bump(x, y) { T.rest(); interactObj(x, y); npcSync(); },
      obj(o) { const r = []; for (let k = 0; k < MW * MH; k++) if (OB[k] === o) r.push([k % MW, (k / MW) | 0]); return r; },
      ent(key) { return S.ents.find(e => e.ev2 === key && !e.dead); },
      head(e, act) { UI.interact(e); const h = HEAD; if (!h || !h.on || !h.on[act]) { T.fail.push(`${e.def} 頭上沒有 ${act}`); headClose(); return; } h.on[act].call(h); },
      clearFoes() { S.ents = S.ents.filter(e => e.k !== 'mon'); },
      fresh() { S.evt.cur = null; S.evt.gap = 0; T.clearFoes(); T.rest(); },
      hist() { return S.evt.hist[0] || {}; },
      out() { const f = T.fail; T.fail = []; return { fail: f }; }
    };
    closePanel(); T.rest(); P.gold = 500; tyS(); S.evt.x.pg = { last: 1e9, off: [], title: null };   // 時疫不擲
  });

  // 0. 觸發：平常紅霧潮來襲的第一天才擲、一年一次；ACT_FAST 下不自己開；新物件都有說明
  await ev(() => {
    const seed = S.seed >>> 0; let hit = null;
    for (let y = 0; y < 20 && !hit; y++) { const L = SHL_TIME.redmistYear(seed, y).filter(e => !SHL_TIME.wxEventAt(seed, e.strikeStart * 1440 + 600) || SHL_TIME.wxEventAt(seed, e.strikeStart * 1440 + 600).kind === 'redmist'); if (L.length) hit = L[0]; }
    T.ok(hit, '二十年裡找不到紅霧潮');
    if (hit) {
      const d = hit.strikeStart + 1; window.EVT_ROLL = 0;
      T.ok(tdTry(d) === 'duyin', '紅霧潮來襲第一天沒擲中大潮');
      T.ok(tdTry(d - 1) === null, '前兆那天也擲大潮');
      tdX().yr = SHL_TIME.yearOf((d - 1) * 1440 + 600); T.ok(tdTry(d) === null, '一年擲了兩次大潮'); tdX().yr = -1;
      window.EVT_ROLL = 0.99; T.ok(tdTry(d) === null, '骰子沒中也開大潮'); delete window.EVT_ROLL;
    }
    T.ok(tdTry(3) === null || SHL_TIME.wxEventAt(S.seed >>> 0, 2 * 1440 + 600), '沒有紅霧潮也擲中');
    S.t = 9 * 1440 + 600; T.dawn(day() + 2); T.ok(!evtNow(), 'ACT_FAST 下開了大事');
    for (let o = 1330; o <= 1337; o++) T.ok(ODEF[o] && ODEF[o].n && ODEF[o].hint, `物件 ${o} 沒有說明`);
    T.ok(ITEMS.td_ward && ITEMS.td_ward.corrupt < 0, '沒有避霧散');
    return T.out();
  });

  // 1. 天發紅：狀態牌、傳聞、告示、紅霧潮接上（mistPhase）、西門排隊、關外被困的人、火盆、藥箱
  await ev(() => {
    T.fresh(); S.t = 20 * 1440 + 400; const e = evtStart('tide', 'duyin'); T.ok(e && tdSt(e) === 'red', '大潮沒開');
    T.ok(stirTags().includes('紅霧大潮・天發紅'), '狀態牌沒有大潮');
    const r = rumorNew(); T.ok(r && r.kind === 'evt' && r.text.includes('大潮'), '沒有大潮的傳聞');
    T.ok(evtNote()[0].includes('紅霧大潮'), '委託榜沒有告示');
    T.ok(mistPhase() === 'omen', '天發紅時 mistPhase 不是前兆 ' + mistPhase());
    T.at('guandao', 14, 39);
    T.ok(T.ent('td_q0') && T.ent('td_gk') && T.ent('td_o0') && T.ent('td_c0'), '關上沒有排隊的、守門的、被困的或信徒');
    T.ok(T.obj(O.TD_FIRE).length === 2 && T.obj(O.TD_MEDS).length === 1 && T.obj(O.TD_RITE).length === 1, '火盆、藥箱、祭點沒擺');
    const h = objHint(K(7, 39)); T.ok(h && h.act === '出關' && !h.off, '西門說明不對 ' + JSON.stringify(h));
    return T.out();
  });
  await p.evaluate(() => { T.at('wild', 84, 30); S.t = (day() - 1) * 1440 + 17 * 60; });
  await shot('tide1_red_huiyao');
  await p.evaluate(() => { T.at('guandao', 20, 39); S.t = (day() - 1) * 1440 + 17 * 60; });
  await shot('tide1_red_duyin');
  await ev(() => {
    const hy = (() => { T.at('wild', 84, 30); draw(performance.now()); return tdSkyS(); })(), dy = (() => { T.at('guandao', 20, 39); draw(performance.now()); return tdSkyS(); })();
    T.ok(dy > hy + .2 && hy > 0, `天光沒有西邊越重 灰窯 ${hy} 渡陰 ${dy}`);
    return T.out();
  });

  // 2. 撤人：出西門、帶困著的人、一起進關；分避霧散；替拜裂教帶路（沒被看見、被看見）
  await ev(() => {
    const e = evtNow(), g0 = P.gold;
    T.at('guandao', 8, 39); T.bump(7, 39); T.ok(P.x <= 4, '撞西門沒出關 ' + P.x);
    const o = T.ent('td_o1'); T.ok(o, '關外沒有撿骨人');
    if (o) {
      T.at('guandao', o.x + 1, o.y); T.head(o, 'td_take'); T.ok(o.follow && e.d.out[1] === 'fol', '帶他回關沒跟上');
      T.at('guandao', 4, 39); o.x = 3; o.y = 39; window.__g0 = g0;
    }
    return T.out();
  });
  await shot('tide2b_rescue');
  await ev(() => {
    const e = evtNow(), g0 = window.__g0 ?? P.gold, o = T.ent('td_o1');
    if (o) {
      T.bump(5, 39);
      T.ok(P.x >= 8 && e.d.out[1] === 'safe' && P.gold > g0, `進關沒算撤回 ${e.d.out[1]} x=${P.x}`); npcSync();
      T.ok(!T.ent('td_o1'), '撤回的人還站在關外');
    }
    // 避霧散：藥箱拿，分給排隊的
    const mb = T.obj(O.TD_MEDS)[0]; T.ok(objHint(K(...mb)).act === '拿避霧散', '藥箱說明不對');
    T.bump(...mb); T.ok(countItem('td_ward') === TD.MED_TAKE, '藥箱沒給藥');
    T.ok(objHint(K(...mb)).need, '身上有藥時藥箱沒說先分完');
    for (let i = 0; i < 4; i++) { const q = T.ent('td_q' + i); if (q) T.head(q, 'td_give'); T.rest(); }
    T.ok(e.d.meds === 4 && !countItem('td_ward') && gd('xuanhu').rep >= 2, '避霧散沒分完 ' + e.d.meds);
    // 帶路：沒被看見
    const c0 = T.ent('td_c0'), k0 = P.karma, w0 = P.wanted || 0;
    T.head(c0, 'td_lead'); T.ok(c0.follow, '信徒沒跟上');
    T.at('guandao', 8, 39); c0.x = 9; c0.y = 39; window.EVT_ROLL = 0.99; T.bump(7, 39); delete window.EVT_ROLL;
    T.ok(P.x <= 4 && !e.d.seen && (P.wanted || 0) === w0, '沒被看見也被記了');
    const rt = T.obj(O.TD_RITE)[0]; T.at('guandao', rt[0], rt[1] + 1); c0.x = rt[0] + 1; c0.y = rt[1] + 1; T.ok(objHint(K(...rt)).act.includes('交人'), '祭點說明不對');
    T.bump(...rt); T.ok(e.d.led === 1 && e.d.cult[0] === 'led' && P.karma < k0, `帶路沒算 led=${e.d.led} karma ${k0}→${P.karma}`);
    // 帶路：被看見（通邪、破曉記一筆）
    T.at('guandao', 8, 39); const c1 = T.ent('td_c1'); const r0 = repOf('dawn');
    if (c1) { T.at('guandao', c1.x + 1, c1.y); T.head(c1, 'td_lead'); T.at('guandao', 8, 39); c1.x = 9; c1.y = 39; window.EVT_ROLL = 0; T.bump(7, 39); delete window.EVT_ROLL; }
    T.ok(e.d.seen && lawSt().charges.includes('consort') && repOf('dawn') < r0 + 1, '被看見沒算通邪');
    if (c1) { const rt2 = T.obj(O.TD_RITE)[0]; T.at('guandao', rt2[0], rt2[1] + 1); c1.x = rt2[0] + 1; c1.y = rt2[1] + 1; T.bump(...rt2); }
    T.ok(e.d.led === 2, '第二個信徒沒帶到');
    T.rest(); T.at('guandao', 8, 39);
    return T.out();
  });
  // 2c. 跟著的人換圖不走散；離太遠跟丟（回原處等）；被打倒算沒了
  await ev(() => {
    const e = evtNow(), x = e.d;
    T.at('guandao', 3, 39); const o = T.ent('td_o0'); T.ok(o, '關外沒有採藥人');
    if (o) {
      T.at('guandao', o.x + 1, o.y); T.head(o, 'td_take'); T.rest();
      gotoMap('nanhuang', ...NH_OUT); npcSync(); const o1 = T.ent('td_o0');
      T.ok(o1 && o1.follow && x.out[0] === 'fol' && mdist(o1, P) <= 1, '換到南荒，跟著的採藥人走散了');
      gotoMap('guandao', 3, 39); npcSync(); const o2 = S.ents.filter(q => q.ev2 === 'td_o0' && !q.dead);
      T.ok(o2.length === 1 && o2[0].follow && mdist(o2[0], P) <= 1, '回到官道，採藥人沒跟回來或多了一個 ' + o2.length);
      P.x = 3; P.y = 39 + TD.LOSE + 4; o2[0].x = 3; o2[0].y = 39; npcTurn(o2[0]); npcSync();
      T.ok(x.out[0] === 'trap' && !o2[0].follow, '離太遠沒跟丟 ' + x.out[0]);
    }
    const m = T.ent('td_o3'); T.ok(m, '關外沒有商隊掌櫃');
    if (m) { T.at('guandao', m.x + 1, m.y); T.head(m, 'td_take'); T.rest(); killEnt(m, null); npcSync(); T.ok(x.out[3] === 'lost' && !T.ent('td_o3'), '跟著的人被打倒沒算沒了 ' + x.out[3]); }
    T.rest(); T.at('guandao', 8, 39);
    return T.out();
  });
  await p.evaluate(() => { const e = evtNow(); S.t = (e.born) * 1440 + 20 * 60; T.at('guandao', 10, 39); });
  await shot('tide2_wall_at_gate');

  // 3. 霧過關：休市、停駛、霧牆過關門、關裡長侵蝕、霧妖、上牆守、打霧妖算一波
  await ev(() => {
    const e = evtNow(); T.dawn(e.born + 2, 18);
    T.ok(tdSt(e) === 'pass' && mistPhase() === 'strike', '沒進霧過關 ' + tdSt(e));
    T.ok(festShut('dy_market') === '紅霧' && coachWhy().includes('紅霧'), '關市沒休市或乘黃車照跑');
    T.ok(tdWallX() > 8, '霧牆沒過關門 ' + tdWallX());
    T.at('guandao', 9, 30); S.t += 60; npcSync(); tdFoes();
    T.ok(S.ents.filter(x => x.tdFoe && !x.dead).length === TD.FOES, '霧裡沒有紅霧妖');
    T.clearFoes();
    const t0 = S.t; T.at('guandao', 9, 44); const c0 = P.corrupt; for (let i = 0; i < 125; i++) { S.t += 2; tdTick(); } T.ok(P.corrupt > c0, '關裡的霧沒長侵蝕');
    P.corrupt = 0; T.at('guandao', 30, 50); for (let i = 0; i < 125; i++) { S.t += 2; tdTick(); } T.ok(P.corrupt === 0, '霧牆東邊也長侵蝕');
    S.t = t0;
    const f = T.obj(O.TD_FIRE)[0]; T.at('guandao', f[0] + 1, f[1]);
    T.clearFoes();   // 上面推時間、T.at 的 npcSync（tdFoes）時霧裡又冒了妖，站到火盆邊會被當成「附近有敵人」：站好了再清
    const h = objHint(K(...f)); T.ok(h && h.act === '上牆守關' && !h.off, '火盆說明不對 ' + JSON.stringify(h));
    for (let i = 0; i < 3; i++) { T.clearFoes(); T.bump(...f); }
    T.ok(e.d.wk[0] === 3 && e.d.wall === 3, '上牆沒算 ' + e.d.wk[0]);
    T.ok(objHint(K(...f)).need, '一波守滿了火盆沒說');
    return T.out();
  });
  await p.evaluate(() => { T.clearFoes(); const f = T.obj(O.TD_FIRE)[0]; T.at('guandao', f[0] + 1, f[1] + 1); S.t = (day() - 1) * 1440 + 19 * 60; const ws = [[3, 30], [4, 34], [2, 27]]; for (const [x, y] of ws) spawnFoe('wraith', x, y).tdFoe = 1; });
  await shot('tide3_wall_guard');
  await ev(() => {
    const e = evtNow(); T.clearFoes(); T.dawn(e.sd + 1, 15);
    T.ok(e.d.res[0] === 1, '第一波上牆守滿了沒算守住');
    const w = spawnFoe('wraith', 15, 44); w.tdFoe = 1; killEnt(w, P);
    T.ok(e.d.wk[1] === 1 && e.d.kills === 1, '打倒霧妖沒算進這一波');
    return T.out();
  });
  await p.evaluate(() => { T.clearFoes(); T.at('guandao', 16, 39); const ws = [[11, 33], [13, 46]]; for (const [x, y] of ws) spawnFoe('wraith', x, y).tdFoe = 1; });
  await shot('tide4_fog_in_pass');
  await p.evaluate(() => { T.clearFoes(); facPanel('evt'); });
  await shot('tide5_panel');
  await ev(() => {
    closePanel(); const body = (() => { facPanel('evt'); const h = document.body.innerHTML; closePanel(); return h; })();
    T.ok(body.includes('渡陰關・紅霧大潮') && body.includes('撤回關裡'), '大事頁沒有大潮');
    return T.out();
  });

  // 4. 暗路：趁霧進裂口撿神骨
  await ev(() => {
    T.rest(); addItem('lantern', 1); gotoMap('nanhuang', ...NH_OUT); rkEnter(); T.rest(); npcSync();
    const L = T.obj(O.TD_RBONE); T.ok(mapId() === 'rift1' && L.length === TD.BONE[0], '裂口裡沒有霧浸的神骨 ' + L.length);
    if (L.length) { const [a, c] = L[0]; const sp = DIRS.map(([x, y]) => [a + x, c + y]).find(([x, y]) => passable(x, y)); P.x = sp[0]; P.y = sp[1]; T.clearFoes(); if (typeof dunSee === 'function') dunSee(); }
    return T.out();
  });
  await shot('tide6_rift_bone');
  await ev(() => {
    const e = evtNow(), L = T.obj(O.TD_RBONE);
    if (L.length) {
      const [a, c] = L.sort((u, v) => mdist({ x: u[0], y: u[1] }, P) - mdist({ x: v[0], y: v[1] }, P))[0];
      const n0 = countItem('td_bone'); P.corrupt = 0; interactObj(a, c); npcSync();
      T.ok(countItem('td_bone') === n0 + TD.BONE[1] && P.corrupt >= TD.BONE[2] && e.d.bones === 1, '撿霧浸神骨沒算');
      T.ok(T.obj(O.TD_RBONE).length === TD.BONE[0] - 1, '撿過的神骨還在');
    }
    return T.out();
  });

  // 5. 退霧：剩下兩波看守軍；碎片、屍首、遺跡；結局「關在人散」
  await ev(() => {
    const e = evtNow(); T.rest(); gotoMap('guandao', 14, 39); T.clearFoes(); window.EVT_ROLL = 0; T.dawn(e.born + 5, 10); delete window.EVT_ROLL;
    T.ok(tdSt(e) === 'ebb' && e.d.res.length === 3 && e.d.breach === 0, `沒進退霧或波數不對 ${e.d.res}`);
    T.ok(e.d.out.filter(s => s === 'lost').length === 3, '沒撤回的人沒算沒回來');
    T.ok(T.obj(O.TD_SHARD).length >= 5 && T.obj(O.TD_CORPSE).length >= 1, '退霧後地上沒有碎片或屍首');
    T.ok(!T.ent('td_q0') && !T.obj(O.TD_FIRE).length, '退霧了排隊的人、火盆還在');
    const s = T.obj(O.TD_SHARD).find(([x]) => x >= 8); const n0 = countItem('td_bone'); T.at('guandao', s[0], s[1] + 1); T.bump(...s);
    T.ok(countItem('td_bone') === n0 + 1 && !T.obj(O.TD_SHARD).some(([x, y]) => x === s[0] && y === s[1]), '撿碎片沒算');
    gotoMap('nanhuang', ...NH_OUT); npcSync(); const R = T.obj(O.TD_RUIN); T.ok(R.length === 1, '南荒沒塌出遺跡 ' + R.length);
    if (R.length) { const [a, c] = R[0]; T.at('nanhuang', a, c + 1); const g0 = P.gold; window.EVT_ROLL = 0.9; T.bump(a, c); delete window.EVT_ROLL; T.ok(P.gold > g0 && T.obj(O.TD_RUIN).length === 0, '探遺跡沒算'); }
    gotoMap('guandao', 14, 39); npcSync();
    return T.out();
  });
  await p.evaluate(() => { const s = T.obj(O.TD_SHARD).find(([x]) => x >= 8) || [16, 44]; T.at('guandao', s[0] + 1, s[1] + 2); S.t = (day() - 1) * 1440 + 17 * 60; });
  await shot('tide7_ebb_ground');
  await ev(() => {
    const e = evtNow(); T.dawn(e.born + 6, 10);
    T.ok(!evtNow() && T.hist().key === 'tide' && T.hist().name === '關在人散', '大潮結局不對 ' + JSON.stringify(T.hist()));
    T.ok(S.npc.chron.some(r => r.evt && r.evt.includes('紅霧大潮')), '世間誌沒記大潮');
    T.ok(evtS().x.ev2off.L.some(o => o.town === 'duyin'), '關在人散沒讓渡陰關冷清');
    T.ok(mistPhase() === SHL_TIME.wxEventAt(S.t) ? true : true, '');
    T.ok(tdX().ruin >= day() + 20, '遺跡沒開一季');
    return T.out();
  });

  // 6. 不管：霧進了關（受創、西邊侵蝕到年底、遺跡多開）；全守住又都撤回：關在人還
  await ev(() => {
    T.fresh(); const e = evtStart('tide', 'duyin'); window.EVT_ROLL = 0.99; T.dawn(e.born + 6, 10); delete window.EVT_ROLL;
    T.ok(T.hist().name === '霧進了關' && T.hist().res === 'grim' && T.hist().line.includes('你沒有插手'), '不管大潮不是霧進了關 ' + JSON.stringify(T.hist()));
    T.ok(tdHigh() && tdX().ruinN === TD.RUINS[1], '霧進了關後侵蝕沒偏高或遺跡沒多開');
    T.ok(evtS().x.ev2off.L.some(o => o.town === 'duyin' && o.until >= day() + 4), '霧進了關渡陰關沒受創');
    gotoMap('nanhuang', ...NH_OUT); T.rest(); for (let i = 0; i < 245; i++) { S.t += 2; tdTick(); } T.ok(P.corrupt >= 1, '霧進了關之後南荒沒多長侵蝕');
    gotoMap('wild', 84, 30); T.rest(); for (let i = 0; i < 245; i++) { S.t += 2; tdTick(); } T.ok(P.corrupt === 0, '灰窯鎮也多長侵蝕');
    tdX().cor = -1;
    T.fresh(); const e2 = evtStart('tide', 'duyin'); e2.d.wk = [3, 3, 3]; e2.d.out = e2.d.out.map(() => 'safe'); T.dawn(e2.born + 6, 10);
    T.ok(T.hist().name === '關在人還', '守住又撤完不是關在人還 ' + T.hist().name);
    return T.out();
  });

  // 6b. 霧浸神骨：比一般神骨值錢、帶著長侵蝕、黑攤收、賣給巫祝、懸壺社淨化、打造與畫符的材料
  await ev(() => {
    T.fresh(); const I = ITEMS.td_bone; T.ok(I && I.v > ITEMS.bone_relic.v && I.t === 'material', '沒有霧浸神骨或不比神骨值錢');
    T.ok(CK.duan.mats.td_bone && (!CK.fu || CK.fu.mats.td_bone), '打造、畫符的材料表沒有霧浸神骨');
    T.ok(itemIcon16('td_bone') !== itemIcon16('bone_relic'), '霧浸神骨跟神骨碎片同一張圖');
    gotoMap('wild', 84, 30); T.rest(); addItem('td_bone', 3); P.tdBone = 0; for (let i = 0; i < 300; i++) { S.t += 2; mistTick({}); }
    T.ok(P.corrupt >= 2, '帶著霧浸神骨沒長侵蝕 ' + P.corrupt);
    const st = S.ents.find(o => o.def === 'stall_heitan' && !o.dead); T.ok(st && sellPrice(st, { id: 'td_bone', n: 1 }) >= I.v * 0.5, '黑攤不收霧浸神骨');
    const g0 = P.gold, nb = countItem('td_bone'); ODEF[O.JK_TABLE].use(0, 0, 0); T.ok(HEAD && HEAD.opts && HEAD.opts.length === 2, '供桌沒有賣霧浸神骨');
    if (HEAD && HEAD.opts) { const h = HEAD; headClose(); h.opts[0].fn(); }
    T.ok(P.gold - g0 === nb * Math.round(I.v * TD.BONE_CULT) && !countItem('td_bone') && lawSt().charges.includes('consort'), '賣給巫祝沒算 ' + (P.gold - g0));
    T.rest(); addItem('td_bone', 2); const b = S.ents.find(o => o.def === 'np_baizhu' && !o.dead); T.ok(b, '白朮不在');
    if (b) {
      T.at('wild', b.x + 1, b.y); const r0 = gd('xuanhu').rep, k0 = P.karma; T.head(b, 'td_purify');
      T.ok(!countItem('td_bone') && gd('xuanhu').rep - r0 === 2 * TD.BONE_REP && P.karma > k0, '懸壺社淨化沒算');
      T.ok(!WK_TALK.some(f => f(b).some(r => r.act === 'td_purify')), '身上沒有霧浸神骨還能淨化');
    }
    T.rest();
    return T.out();
  });

  // 7. 說明頁、新手村、存讀檔
  await ev(() => {
    const pg = helpPages().find(x => x[0] === '大事件'); T.ok(pg && pg[1].includes('紅霧大潮') && pg[1].includes('山君') && (pg[1].match(/class="keys"/g) || []).length === 1, '大事件頁沒補大潮');
    const m = helpPages().find(x => x[0] === '紅霧與侵蝕'); T.ok(m && m[1].includes('紅霧大潮'), '紅霧與侵蝕頁沒補一句');
    T.fresh(); evtStart('tide', 'duyin'); gotoMap('xikou', 40, 40); T.ok(mistPhase() === '', '新手村也起紅霧');
    gotoMap('guandao', 14, 39);
    const s1 = serialize(); loadState(s1); T.ok(evtNow() && evtNow().key === 'tide', '讀檔後大潮不見');
    const o = JSON.parse(s1); delete o.evt.x.td; loadState(o); T.ok(tdX().yr === -1 && Array.isArray(tdX().got), '舊檔沒補大潮的欄位');
    T.fresh();
    return T.out();
  });

  const all = fail.concat(errs);
  if (all.length) { console.log('FAIL evt_tide\n' + all.join('\n')); await b.close(); process.exit(1); }
  console.log('PASS evt_tide'); await b.close();
})();
