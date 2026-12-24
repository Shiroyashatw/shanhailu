// V2-9G 外區大事與區事件：六件大事各走完整個過程（預兆→階段→餘波→還原，地圖逐格比）、一年最多一次、玩家每種做法、每種系統影響、
// 事中存讀檔不卡住、每區八件區事件都排得到也都做得完、西山大事的餘波、告示與大事頁、內容紅線。用法：node v2/tests/evt_out.js
const { chromium } = require('playwright'); const path = require('path'), fs = require('fs');
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1280, height: 800 } }), errs = [], fail = [];
  await p.addInitScript(() => { window.ACT_FAST = true; window.NO_TUT = 1; });
  p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto('file://' + path.resolve(__dirname, '../index.html')); await p.waitForFunction(() => typeof S !== 'undefined' && S && S.ents);
  const only = process.argv[2];   // 只跑名字裡有這個字的段（除錯用）
  const ev = async (n, fn, a) => { if (only && !n.includes(only)) return; const r = await p.evaluate(fn, a); fail.push(...r.map(x => `[${n}] ${x}`)); console.log(n, r.length ? '有錯\n  ' + r.slice(0, 8).join('\n  ') : 'ok'); };
  await p.evaluate(() => { window.T = {
    L: [], ok(c, m) { if (!c) T.L.push(m); }, out() { const l = T.L; T.L = []; T.off(); return l; },
    off() { window.YG_FORCE = window.REVT_FORCE = null; headClose(); closePanel(); },
    rest() { headClose(); closePanel(); P.fat = 0; P.sat = 100; P.hp = maxHp(); P.wanted = 0; S.arrest = null; S.ents = S.ents.filter(e => e.k !== 'mon'); },
    go(m) { S.maps = S.maps || {}; const e = MAPS[m].entry; T.rest(); if (mapId() !== m || CUR_MAP !== m) gotoMap(m, e[0], e[1]); npcSync(); },
    t(se, h) { S.t = (120 + se * 30 + 15) * 1440 + (h === undefined ? 10 : h) * 60; },
    force(id, d, m, h) { const st = 120 + YG_EV[id].se * 30 + 12; window.YG_FORCE = { id, start: st }; S.t = (st + d - 2) * 1440 + (h === undefined ? 10 : h) * 60; T.go(m || YG_EV[id].maps[0]); npcSync(); T.rest(); },
    at(f) { return [...YG_HIT.entries()].filter(([k, h]) => f(h)).map(([k]) => [k % MW, (k / MW) | 0]); },
    bump(q) { T.rest(); if (S.over) T.L.push('死了 ' + S.over.cause); interactObj(q[0], q[1]); }, pick(re) { const o = HEAD && HEAD.opts && HEAD.opts.find(x => re.test(x.label)); if (!o) { T.L.push('沒有選項 ' + re); return; } headClose(); o.fn(); npcSync(); },
    rep(r) { return yeRep(r); }, rec(id) { return S.yg.r[id]; } }; T.rest(); P.gold = 500; });

  await ev('排程', () => {
    const s0 = S.seed; let n = 0;
    for (let s = 1; s <= 30; s++) { S.seed = s * 7919; for (const id of YG_IDS) for (let y = 0; y < 5; y++) { const a = ygStart(id, y); if (!a) continue; n++; const E = YG_EV[id];
      T.ok(Math.floor((a - 1) / 120) === y && Math.floor((a + E.len - 2) / 120) === y, id + ' 跨年'); T.ok(SHL_TIME.seasonOf((a - 1) * 1440) === E.se && SHL_TIME.seasonOf((a + E.len - 2) * 1440) === E.se, `${id} 不在季裡 ${a}`); T.ok(a >= 8, id + ' 太早 ' + a); } }
    S.seed = s0; T.ok(n > 30 * 30 * .7 && n < 30 * 30 * .9, '一年一次的機率不對 ' + n); T.ok(ygStart('bai', 3) === ygStart('bai', 3), '排程不穩');
    window.ACT_FAST = false; let c = 0; for (const id of YG_IDS) for (let y = 0; y < 4; y++) { const D = []; for (let d = y * 120 + 1; d <= y * 120 + 120; d++) if (ygAt(id, d)) D.push(d); T.ok(D.length === 0 || (D.length === YG_EV[id].len && D[D.length - 1] - D[0] === D.length - 1), `${id} 一年不只一次 ${D}`); if (D.length) c++; } window.ACT_FAST = true;
    T.ok(c > 10, '四年裡大事太少 ' + c); T.ok(!ygNow().length, 'ACT_FAST 下不該有大事');
    for (const id of YG_IDS) { const E = YG_EV[id]; T.ok(E.st[0][0] === '預兆' && E.st[0][1] >= 2 && E.st[0][1] <= 3 && E.st.length >= 4 && Object.keys(E.acts).length + 3 >= 4, id + ' 階段或做法不夠'); T.ok(E.tag.length === E.st.length && E.omen.length > 1 && E.talk.length > 1, id + ' 話不夠'); } return T.out(); });

  for (const id of await p.evaluate(() => YG_IDS)) await ev('全程 ' + id, (id) => {
    const E = YG_EV[id], snap = () => [GR.slice(), OB.slice(), JSON.stringify(Object.entries(OVAR).sort())];
    for (const m of E.maps) {
      T.off(); T.t(E.se); T.go(m); npcSync(); const [g0, o0, v0] = snap(); let any = 0; const seen = new Set();
      for (let d = 1; d <= E.len; d++) { window.YG_FORCE = { id, day: d }; npcSync(); npcSync(); const e = ygOf(m); seen.add(e.p); const n = [...YG_HIT.keys()].filter(k => /^YG_/.test(Object.keys(O).find(x => O[x] === OB[k]) || '')).length; any = Math.max(any, n); T.ok([...YG_HIT.keys()].every(k => OB[k] || entAt(k % MW, (k / MW) | 0) || k === K(P.x, P.y)), `${m} 第 ${d} 天擺漏了 ${n}/${YG_HIT.size}`); T.ok(e.aft ? n === 0 : YG_HIT.size > 0, `${m} 第 ${d} 天擺設不對 ${n}`); T.ok(/大事：/.test(stirTags()), '狀態牌沒寫'); }
      T.ok(seen.size === E.st.length && any >= 8, `${m} 階段沒走完 ${[...seen]} ${any}`);
      window.YG_FORCE = null; npcSync(); npcSync(); const [g1, o1, v1] = snap(); let bad = 0; for (let k = 0; k < g0.length; k++) if (g0[k] !== g1[k] || o0[k] !== o1[k]) bad++; T.ok(!bad && v0 === v1, `${m} 過後沒還原，差 ${bad} 格`);
      T.ok(!S.ents.some(x => x.yg), m + ' 獸沒散');
    } return T.out(); }, id);

  for (const id of await p.evaluate(() => YG_IDS)) await ev('做法 ' + id, (id) => {
    const E = YG_EV[id], R = E.region; delete S.yg;
    for (const a in E.acts) { const A = E.acts[a], d = E.st.slice(0, Math.max(1, A.p[0])).reduce((n, s) => n + s[1], 0) + 1; const m = E.maps[E.maps.length - 1]; T.force(id, d, m, A.night ? 21 : 10); if (A.need) addItem(A.need[0], A.need[1]);
      const L = T.at(h => h.a === a && !h.done), rep = T.rep(R); T.ok(L.length === A.c, `${a} 處數 ${L.length}/${A.c}`); if (!L.length) continue; const c0 = A.get ? countItem(A.get[0]) : 0;
      T.bump(L[0]); T.ok(T.rec(id).n[a] === 1, a + ' 沒記到'); if (A.pts) T.ok(T.rep(R) === rep + A.pts, a + ' 名聲沒加'); if (A.get) T.ok(countItem(A.get[0]) > c0, a + ' 沒拿到東西'); T.ok(T.at(h => h.a === a && !h.done).length === A.c - 1, a + ' 做完還在'); }
    if (E.acts.orch) { T.force(id, 4, E.maps[0], 11); const n = T.rec(id).n.orch; T.bump(T.at(h => h.a === 'orch')[0]); T.ok(T.rec(id).n.orch === n, '白天採到夜裡的蘭'); }
    const m = E.maps[0]; T.force(id, 4, m, 10); addItem(E.need[0], 20); let rep = T.rep(R), g = P.gold; const who = S.ents.find(x => x.def === E.who[m]); T.ok(who, '記得你的人不在 ' + E.who[m]); if (who) who.aff = 10;
    const B = T.at(h => h.board)[0]; T.bump(B); T.pick(/^捐/); T.ok(T.rep(R) === rep + 2 && T.rec(id).n.don === 1 && (!who || who.aff > 10), '捐了沒記'); rep = T.rep(R); T.bump(B); T.pick(/^捐/); T.ok(T.rep(R) === rep, '一天捐了兩次');
    addItem(ygWants(ygOf(m))[0], 10); T.bump(B); g = P.gold; T.pick(/^照價/); T.ok(P.gold > g && T.rep(R) === rep, '照價讓不對'); addItem(ygWants(ygOf(m))[0], 5); T.bump(B); const g2 = P.gold, af = who && who.aff; T.pick(/^抬價/); T.ok(P.gold > g2 && T.rep(R) === rep - 2 && (!who || who.aff < af), '抬價沒壞名聲');
    if (E.veil) { T.bump(B); T.pick(/艾布面巾/); T.ok(countItem('yg_mian') > 0, '沒換到面巾'); }
    T.force(id, 4, m, 20); const pt = T.rec(id).pts, F = T.at(h => h.fire)[0]; for (let i = 0; i < 9 && T.rec(id).pts === pt; i++) { T.bump(F); T.pick(/^守到/); } T.ok(Math.abs(S.t % 1440 - 360) < 6 && T.rec(id).pts === pt + 2, `守夜不對 ${hhmm(S.t % 1440)} ${T.rec(id).pts - pt}`);
    // 族：做得快一半、多一分
    const [rc, a] = E.race, A = E.acts[a], r0 = P.race; P.race = rc; T.force(id, E.st[0][1] + 1, E.maps[E.maps.length - 1], 10); T.ok(/分/.test(ygHint(K(...T.at(h => h.a === a && !h.done)[0])).t), '提示沒寫時間'); const p0 = T.rec(id) ? T.rec(id).pts : 0; T.bump(T.at(h => h.a === a && !h.done)[0]); T.ok(T.rec(id).pts === p0 + A.pts + 1, '族的好處沒算'); P.race = r0;
    // 餘波：記得你、謝禮、話
    T.rec(id).pts = YG.GOOD; T.force(id, E.len, m, 10); const w = S.ents.find(x => x.def === E.who[m]), o = WK_TALK.flatMap(f => f(w) || []).find(q => q && q.act === 'yg_mem'); T.ok(o, '沒人記得'); if (o) { const c0 = countItem(YG_THX[id][0]), X = {}; WK_ON.yg_mem.call(X, w); T.ok(countItem(YG_THX[id][0]) > c0 && X.line, '沒謝禮'); }
    let hit = 0; for (let i = 0; i < 80; i++) if (E.good.includes(talkLine(w))) hit++; T.ok(hit > 5, '餘波沒人提 ' + hit); T.force(id, 1, m, 10); hit = 0; for (let i = 0; i < 80; i++) { const q = S.ents.find(x => x.def === E.who[m]); if (E.omen.includes(talkLine(q))) hit++; } T.ok(hit > 5, '預兆沒人說 ' + hit);
    return T.out(); }, id);

  await ev('影響', () => {
    const wx = (h) => { S.t = Math.floor(S.t / 1440) * 1440 + h * 60; SHL_TIME._force({}); return SHL_TIME.weatherHere(S.t); }, px = (id) => ygPrice(id); delete S.yg;
    T.force('bai', 4, 'zhenbei', 7); T.ok(wx(7) === 'blizzard' && xvBad('zhenbei', day()), '白災早上該大雪、趕集順延'); T.ok(px('wood') === 2.5 && px('bread') === 1.4 && px('herb_zx') === 1, '白災物價 ' + [px('wood'), px('bread')]);
    { const F = window.YG_FORCE, a = xamDayTier('zhenbei', 3); window.YG_FORCE = null; const b0 = xamDayTier('zhenbei', 3); window.YG_FORCE = F; T.ok(a === b0 - 1, `攤數沒少 ${a} ${b0}`); }
    zqS().herd = [{ k: 'horse', n: '試', at: 'dong', d: 1 }]; T.ok(/大雪封路/.test(xrHaul(0, 'bei')), '驛站沒停'); for (const q of T.at(h => h.a === 'drift').slice(0, 3)) T.bump(q); T.ok(!/大雪封路/.test(xrHaul(0, 'bei')), '鏟開了驛站還停'); zqS().herd = [];
    T.ok(S.ents.length && (T.rec('bai').foe.zhenbei === day()), '獸沒多'); { const n0 = S.ents.length; T.rec('bai').foe.zhenbei = 0; npcSync(); T.ok(S.ents.filter(x => x.yg).length >= 1, '沒有補獸 ' + n0); }
    const plot = (site, x, st) => ({ site, m: 'zhenbei', x, y: 42, own: 'rent', rent: 1e9, till: 1, crop: 'radish', st, grow: 1, dry: 0, wn: 9, rd: 0, bug: 0, bugH: 0, picked: 0, re: 0, flood: 0 }); const F0 = S.farm;
    delete S.yg; fmS().plots = [plot('bei', 4, 'grow')]; farmEndDay(day()); T.ok(S.farm.plots[0].grow === 1, '雪地的菜還長'); T.off(); S.farm.plots[0].wn = 9; farmEndDay(day()); T.ok(S.farm.plots[0].grow === 2, '平常的菜不長');
    T.force('mei', 4, 'zhendong', 7); T.ok(wx(7) === 'downpour' && xvBad('zhendong', day()), '霉雨早上該大雨'); T.ok(px('zd_cha') === 1.7 && px('yg_gu') < 1, '茶價'); fmS().plots = Array.from({ length: 20 }, (_, i) => plot('dong', 27 + i, 'ripe')); farmEndDay(day()); T.ok(S.farm.plots.some(q => q.flood), '沒有發霉');
    T.force('zhang', 4, 'zhennan', 7); T.ok(/fog/.test(wx(7)) && px('leaf_qx') === 1.7, '瘴潮霧、藥價'); fmS().plots = Array.from({ length: 20 }, (_, i) => plot('nanx', 104 + i, 'grow')); farmEndDay(day()); T.ok(S.farm.plots.some(q => q.bug), '沒有生蟲'); S.farm = F0;
    { const E = MAPS.zhennan.entry; P.x = E[0]; P.y = E[1]; const eq = P.eq.head; P.eq.head = null; P.fat = 0; YG_VT = S.t; const f = inTown(P.x, P.y); S.t += 31; tickPlayer({}); const a = P.fat; P.eq.head = 'yg_mian'; P.fat = 0; YG_VT = S.t; S.t += 31; tickPlayer({}); T.ok(f || a > P.fat, `面巾沒用 ${a} ${P.fat}`); P.eq.head = eq; }
    T.force('hui', 4, 'yanzhou', 10); T.ok(wx(10) === 'heavyfog' && px('yzu_water') === 2, '落灰天候、水價');
    delete S.yg; T.force('gang', 7, 'kunlun', 10); window.ACT_FAST = false; T.ok(SHL_TIME.windAt(S.t).level === 3, '沒有狂風'); window.ACT_FAST = true; T.ok(px('kl_jade') < 1 && ygNoRide() && mountOn() === false, '罡風該騎不得'); for (const q of T.at(h => h.a === 'flag')) T.bump(q); T.ok(!ygNoRide(), '旗陣沒用');
    T.force('chao', 4, 'qigong', 12); T.ok(YG_SEA && YG_SEA.dry.size > 100 && [...YG_SEA.dry].every(k => passable(k % MW, (k / MW) | 0) || OB[k]), '灘沒露出來'); T.ok(px('hwx_crab') < 1, '海貨沒便宜'); { const st = Object.keys(FERRY_STOPS).filter(s => YG_BYMAP[FERRY_STOPS[s].map] === 'chao'); T.ok(st.length && Object.keys(FERRY_STOPS).some(s => s !== st[0] && /擱著/.test(ferryNo(st[0], s))), '船照開'); }
    { const k = [...YG_SEA.dry].find(k => !OB[k]); P.x = k % MW; P.y = (k / MW) | 0; window.YG_FORCE = null; npcSync(); T.ok(passable(P.x, P.y), '潮水回來把人留在水裡'); }
    delete S.yg; T.force('bai', YG_EV.bai.len, 'zhenbei', 10); T.ok(px('wood') === YG.LATE, '沒出力，餘波該還貴'); ygRec(ygOf('zhenbei')).pts = 9; T.ok(px('wood') === 1, '出了力，價錢該回落'); return T.out(); });

  await ev('存讀檔', () => {
    T.force('chao', 4, 'sanshen', 11); T.bump(T.at(h => h.a === 'pole')[0]); const n = T.at(h => h.a === 'pole' && !h.done).length, s = JSON.parse(JSON.stringify(S, (k, v) => (v instanceof Set || v instanceof Map ? undefined : v))); T.ok(s.yg && s.yg.r.chao, '沒存'); T.ok(!JSON.stringify(s.yg).includes('was'), '地表不該進存檔');
    delete S.yg; npcSync(); T.ok(T.at(h => h.a === 'pole' && !h.done).length === n + 1, '舊檔（沒有 S.yg）該從頭來'); S.yg = s.yg; ygTouch(); npcSync(); T.ok(T.at(h => h.a === 'pole' && !h.done).length === n, '讀回來要記得做過的');
    S.yg = { r: { bai: { st: 3, pts: 6, n: { drift: 2 }, dn: {}, foe: {}, seen: {} } } }; window.YG_FORCE = null; T.t(1); T.go('zhenbei'); npcSync(); T.ok(S.yg.hist && S.yg.hist.length === 1 && /白災過去了/.test(S.yg.hist[0].line), '過期的一次沒收掉'); return T.out(); });
  await ev('讀進事中的檔', () => {
    T.force('chao', 4, 'heishui', 11); T.bump(T.at(h => h.a === 'pole')[0]); const k = [...YG_SEA.dry].find(k => !OB[k]); P.x = k % MW; P.y = (k / MW) | 0; const s = serialize();
    T.ok(loadState(s), '讀不進來'); npcSync(); T.ok(S.yg.r.chao.n.pole === 1 && passable(P.x, P.y), '讀回來不對');
    window.YG_FORCE = null; T.ok(loadState(s), '事過後讀不進來'); headClose(); npcSync(); npcSync(); T.ok(passable(P.x, P.y) && !YG_HIT.size && !YG_SEA, '事過後的舊檔卡在水裡');
    const o = JSON.parse(s); delete o.yg; window.YG_FORCE = { id: 'chao', day: 4 }; T.ok(loadState(o), '沒有 yg 的舊檔讀不進來'); npcSync(); T.ok(YG_HIT.size > 5 && passable(P.x, P.y), '舊檔沒接上'); return T.out(); });

  await ev('區事件排程', () => {
    const by = {}; for (const id in REVT) (by[REVT[id].region] = by[REVT[id].region] || []).push(id); const s0 = S.seed, seen = new Set();
    for (const r of ['beishan', 'dongshan', 'nanshan', 'kunlun', 'haine', 'haiwai']) { const L = by[r] || []; T.ok(L.length >= 8, `${r} 只有 ${L.length} 件`);
      const wx = L.filter(id => REVT[id].season || (YR[id] && YR[id].wx) || id === 'nsa_volc' || id === 'hwx_tide'); T.ok(wx.length * 2 >= L.length, `${r} 看季節天氣的只有 ${wx.length}/${L.length}`);
      T.ok(L.filter(id => YR[id] && YR[id].opt.some(o => o[1].race)).length >= 2, r + ' 有族別做法的不到兩件'); }
    for (let s = 1; s <= 12; s++) { S.seed = s * 104729; for (const r in by) for (let d = 1; d <= 480; d++) { const v = revtAt(r, d); if (v) seen.add(v.id); } } S.seed = s0;
    for (const id in REVT) T.ok(seen.has(id), id + ' 排不到'); return T.out(); });

  await ev('區事件做法', () => {
    const r0 = P.race;
    for (const id in YR) { const Q = YR[id], R = REVT[id]; T.ok(O[Q.o] && ODEF[O[Q.o]], id + ' 沒有物件'); T.ok(Q.ok && Q.no, id + ' 沒有過後的話');
      Q.opt.forEach((o, j) => { const A = o[1], m = R.maps[0]; delete S.yg; T.off(); T.t(R.season ? R.season[0] : 1, 10); window.REVT_FORCE = { id, day: 1 }; P.race = A.race ? A.race[0] : 'human'; if (A.need) addItem(...A.need); P.gold = 100; T.go(m); npcSync(); T.rest();
        for (const g of A.get || []) T.ok(ITEMS[g[0]], `${id} 沒這樣東西 ${g[0]}`); if (A.need) T.ok(ITEMS[A.need[0]], `${id} 沒這樣東西 ${A.need[0]}`);
        const L = T.at(h => h.v === id); if (!L.length) { T.L.push(`${id} 在 ${m} 沒擺出來`); return; } const rnd0 = rnd, rep = T.rep(R.region); T.bump(L[0]); const re = o[0].replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); T.pick(new RegExp('^' + re)); const v = S.yg && S.yg.v && S.yg.v[id]; T.ok(v && v.dn && Object.values(v.dn)[0] === j, `${id} 選項 ${j} 沒做成`); if (A.r && !A.p) T.ok(T.rep(R.region) === rep + A.r, `${id} 選項 ${j} 名聲 ${T.rep(R.region) - rep}`); T.ok(T.at(h => h.v === id).length === L.length - 1, id + ' 做完還在'); void rnd0; });
    } P.race = r0; delete S.yg; T.off(); return T.out(); });

  await ev('西山餘波', () => {
    for (const k in YG_ECHO) { const X = YG_ECHO[k], m = { beishan: 'zhenbei', dongshan: 'zhendong', nanshan: 'zhennan', kunlun: 'kunlun', haine: 'heishui' }[(X.rg || ['beishan'])[0]]; T.off(); T.t(1, 10); T.go(m); const V0 = S.evt; S.evt = null; evtS(); S.evt.cur = null; evtStart(k, 'huiyao'); T.rest();
      try { T.ok(ygEcho() === X, k + ' 沒傳到 ' + m); const [id, v] = X.px.find(q => q[0] !== 'food') || X.px[0]; T.ok(ygPrice(id) === v, `${k} ${id} ${ygPrice(id)}`); T.ok(tcNews(S.ents.find(q => q.k === 'npc')).some(q => q.t === X.t), k + ' 打聽沒說'); if (X.men) { npcSync(); T.ok(S.ents.some(q => q.def === 'yg_bh2'), '沒有白虎兵'); } } finally { S.evt = V0; } npcSync(); }
    T.ok(!S.ents.some(q => /^yg_bh/.test(q.def || '')), '白虎兵沒走'); return T.out(); });

  await ev('告示', () => {
    for (const [id, m, bd] of [['bai', 'zhenbei', 'yx_zb'], ['mei', 'zhendong', 'yx_zd'], ['hui', 'qingqiu', 'yx_qq'], ['zhang', 'zhennan', 'yx_zn'], ['gang', 'kunlun', 'yx_kl'], ['chao', 'heishui', 'yx_hs']]) { T.force(id, 4, m, 10); const E = YG_EV[id]; boardPanel(bd); T.ok(PANEL && PANEL.render().body.includes(`告示・${FAR.NAME[E.region]}${E.n}`), bd + ' 沒貼'); closePanel();
      T.ok(evtPanelHTML().includes(E.n), id + ' 大事頁沒寫'); T.ok(festLabel().includes(E.n), id + ' 時鐘旁沒寫'); T.ok(WM.MARKS.some(f => (f(m) || []).some(q => q.t === '災')), id + ' 天下圖沒標'); const t = TIPS.yg(); T.ok(t.what && t.now, id + ' 說明不全'); }
    T.ok(helpPages().some(q => q[0] === '外區的大事') && HELP_CAT['外區的大事'], '說明頁沒有'); for (const i of ['yg_bing', 'yg_gu', 'yg_li', 'yg_lan', 'yg_mian', 'yg_bei']) T.ok(ITEMS[i] && ITEMS[i].desc && itemIcon16(ITEMS[i].ic || i), i); return T.out(); });

  // 紅線：新檔案裡不准出現的字
  for (const f of ['evt_out.js', 'art_evt_out.js']) { const t = fs.readFileSync(path.resolve(__dirname, '../js', f), 'utf8'), m = t.match(/走失|失蹤|救出|護送|拐|溺|燒焦|擄/); if (m) fail.push(`[紅線] ${f}：${t.slice(Math.max(0, m.index - 12), m.index + 12)}`); }

  console.log(fail.concat(errs).slice(0, 40).join('\n')); console.log(fail.length + errs.length ? 'FAIL evt_out ' + fail.length + ' ' + errs.length : 'evt_out ok'); await b.close(); process.exit(fail.length + errs.length ? 1 : 0);
})();
