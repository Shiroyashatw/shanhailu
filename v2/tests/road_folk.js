// V2-1G 路上的人：各區白天有人從邊進、從邊出（或走到路邊歇腳再回頭）；夜裡、大雨少；節慶前後多；同時不超過上限；走的格子是路（不踩田、不進屋）；
// 跑五天 S.ents 與存檔不長、存檔裡沒有過路人、讀檔後照時辰重新生；撞他有話（從哪來往哪去）、各區的話不重複、名字五字內；遇獸會跑、被追上會喊、救了給一點銀子一天一次；
// 世界鐘關著、玩家自己走路也會生會走；畫面一格不丟錯。
const { chromium } = require('playwright');
const url = 'file://' + require('path').resolve(__dirname, '../index.html');
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1280, height: 800 } }), errs = [];
  await p.addInitScript(() => { window.ACT_FAST = true; window.NO_TUT = 1; });
  p.on('pageerror', e => errs.push('PAGEERR ' + e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto(url); await p.waitForFunction(() => typeof S !== 'undefined' && S && P && S.ents);
  const fail = [], out = {};
  const run = async (name, f, arg) => { const r = await p.evaluate(f, arg); out[name] = r.out; for (const m of r.fail) fail.push(name + '：' + m); };
  await p.evaluate(() => {
    closePanel(); S.tut = 0; window.CHAT_OFF = 1; SHL_TIME.wxEventAt = () => null;   // 颶風、暴雪、獸潮來襲時本來就少人：這裡先當作沒有
    window.__r = {
      calm() { if (PANEL) closePanel(); headClose(); S.arrest = null; P.wanted = 0; P.hp = maxHp(); P.sat = 100; P.fat = 0; P.thirst = 0; P.cold = 0; },
      at(d, h, wx) { S.t = d * 1440 + h * 60; SHL_TIME._force({ wx: wx || 'clear' }); RF_FK = ''; },
      // 玩家站到離出入口都遠的路外空地，不擋路
      park() { const E = rfMap().ends; let best = null, bd = -1; for (let y = 3; y < MH - 3; y += 2) for (let x = 3; x < MW - 3; x += 2) { if (!passable(x, y) || ROAD[K(x, y)] || BIN[K(x, y)] >= 0 || entAt(x, y)) continue; const d = Math.min(...E.map(e => mdist(e, { x, y }))); if (d > bd) { bd = d; best = [x, y]; } } if (best) { P.x = best[0]; P.y = best[1]; } },
      step() { S.t += 2; tickPlayer({}); worldStep(ATB.BEAT); }
    };
  });

  // 1. 名字、話：五字內、全部的話不重複；每區至少四種；孩子只說孩子話
  await run('kinds', () => {
    const fail = [], ok = (c, m) => { if (!c) fail.push(m); }, seen = {}, grp = {};
    for (const id in RF_KINDS) {
      const k = RF_KINDS[id], d = DEF[id]; ok(d && d.rf && d.lookAsIs, id + ' 沒登記成人');
      ok([...k.n].length <= 5, id + ' 名字超過五字 ' + k.n); ok(/^rf_/.test(id), id + ' 代號不是 rf_ 開頭');
      ok(k.lines.length >= 3, id + ' 話太少');
      for (const s of k.lines) { ok(!seen[s], '重複的話 ' + s); seen[s] = 1; ok([...s].length <= 30, '這句太長 ' + s); }
      if (k.g) grp[k.g] = (grp[k.g] || 0) + 1;
    }
    for (const g of ['hy', 'xi', 'bei', 'nan', 'dong', 'kun', 'hw']) ok(grp[g] >= 4, g + ' 不到四種 ' + grp[g]);
    ok([...DEF.rf_homekid.n].length <= 5 && DEF.rf_homekid.job === 'kid' && !DEF.rf_homekid.pos, '跟著的孩子不對');
    ok(RF_KINDS.rf_fox.m.includes('qingqiu') && RF_KINDS.rf_fox.hours[0] >= 17, '青丘的狐面人不是夜裡');
    return { out: grp, fail };
  });

  // 2. 什麼時候上路（只看規則，二十天平均）：清晨多、正午少、夜裡幾乎沒有；大雨少；節慶前後多
  await run('rate', () => {
    const fail = [], ok = (c, m) => { if (!c) fail.push(m); };
    gotoMap('wild', GATE_X, TOWN[3] + 1);
    const cnt = (h0, h1, wx) => { let n = 0; for (let d = 3; d < 23; d++) { __r.at(d, 0, wx); for (let t = d * 1440 + h0 * 60; t < d * 1440 + h1 * 60; t += RF_SLOT) if (rfPlan(t)) n++; } return n; };
    const morn = cnt(5, 9), noon = cnt(11, 15), night = cnt(0, 4), rain = cnt(5, 9, 'downpour'), eve = cnt(15, 19);
    ok(morn > noon * 1.8, `清晨沒比正午多 ${morn}/${noon}`); ok(night * 10 < morn, `夜裡太多 ${night}/${morn}`); ok(rain * 2.5 < morn, `大雨天沒少 ${rain}/${morn}`);
    // 黃昏往鎮上去的多
    let toTown = 0, all = 0; for (let d = 3; d < 23; d++) for (let t = d * 1440 + 15 * 60; t < d * 1440 + 19 * 60; t += RF_SLOT) { __r.at(d, 0); const pl = rfPlan(t); if (pl) { all++; if (rfMap().ends[pl.d].k === 'gate') toTown++; } }
    ok(toTown * 2.5 > all, `黃昏進鎮的不到四成 ${toTown}/${all}`);   // 灰窯原四個出口一個城門：從城門出來的那一趟不會再進鎮
    // 節慶：灰窯原的節那天加倍
    const F = fjCal().find(E => !E.map); __r.at(0, 8); const d0 = day();
    S.t = ((F.at[0] * SHL_DATA.TIME.SEASON_DAYS + F.at[1]) - 1) * 1440 + 8 * 60; RF_FK = ''; const fe = rfFest();
    S.t = ((F.at[0] * SHL_DATA.TIME.SEASON_DAYS + F.at[1]) + 8) * 1440 + 8 * 60; RF_FK = ''; const no = rfFest();
    ok(fe === 2 && no === 1, `節慶前後沒有變多 ${F.n} ${fe}/${no}`);
    // 大賽那天：那張圖多
    const C = CUP[CUP_IDS[0]]; gotoMap(C.map, ...(MAPS[C.map].entry || [56, 40])); S.t = ((C.at[0] * SHL_DATA.TIME.SEASON_DAYS + C.at[1]) - 1) * 1440 + 600; RF_FK = ''; ok(rfFest() === 2, '大賽那天沒有變多 ' + C.n);
    gotoMap('wild', GATE_X, TOWN[3] + 1);
    return { out: { morn, noon, night, rain, eve, toTown, all, d0 }, fail };
  });

  // 3. 各圖白天八個小時（只有一個出口的十二個小時）：有人從邊（或渡口）進來、走到另一頭出去或進鎮；同時不超過上限；走的是路，不踩田、不進屋
  await run('maps', () => {
    const fail = [], ok = (c, m) => { if (!c) fail.push(m); }, res = {};
    window.RF_TEST = 1;
    for (const m of Object.keys(MAPS).filter(id => MAPS[id].out)) {
      __r.calm(); gotoMap(m, ...(MAPS[m].entry || [56, 40])); __r.at(4 + Object.keys(res).length % 5, 6);
      S.ents = S.ents.filter(e => e.k !== 'mon');   // 野獸另外測（這裡只看路）
      const E = rfMap().ends; if (E.length < 2) { res[m] = '沒有路'; continue; }
      __r.park(); rfTick(); const old = new Set(S.ents.filter(rfIs).map(e => e.id));
      // 有的路線自己就有一大半沒有路（三身國渡口到南邊那條）：那幾天剛好多半走這一條，比例就低。照距離表走的那條線不到五成五是路的，線上的格算走對
      const WAY = {}, way = (o, d) => WAY[o + '>' + d] || (WAY[o + '>' + d] = (() => {
        const D = rfField(E[d].x, E[d].y), L = []; let x = E[o].x, y = E[o].y;
        for (let n = 0; n < 600; n++) { const k = K(x, y); L.push(k); const q = DIRS.map(([a, b]) => [x + a, y + b]).filter(([a, b]) => inb(a, b) && D[K(a, b)] < D[k]).sort((a, b) => D[K(...a)] - D[K(...b)])[0]; if (!q) break; [x, y] = q; }
        return new Set(L.filter(k => ROAD[k]).length < L.length * .55 ? L : []); })());
      const born = new Set(), gone = new Set(), bad = [], cells = { road: 0, all: 0 }; let mx = 0, inEdge = 0;
      for (let i = 0, n = E.some(q => q.k === 'rest') ? 360 : 240; i < n; i++) {   // 只有一個出口的：走到路邊歇腳再回頭，一趟要五六個小時
        const before = new Map(S.ents.filter(rfIs).map(e => [e.id, e]));
        S.ents = S.ents.filter(e => e.k !== 'mon');   // 開頭清過，但八個小時裡會再長出來：站在路上的一隻就讓人來回躲好幾個小時（受驚後每次都逃開再走回來），量的就不是路了
        __r.step(); __r.calm();
        for (const e of S.ents) { if (!e.rf || e.dead) continue;
          if (!before.has(e.id) && !old.has(e.id)) { born.add(e.id); if (!e.rf.lead && E.some(q => mdist(q, e) <= 2)) inEdge++; }
          const k = K(e.x, e.y); cells.all++; if (ROAD[k] || inTown(e.x, e.y) || E.some(q => q.x === e.x && q.y === e.y) || way(e.rf.o, e.rf.d).has(k) || way(e.rf.d, e.rf.o).has(k)) cells.road++;
          if (e.rf.back && !e.rf.lead) gone.add(e.id);   // 去路邊歇腳的：到了那頭就算走到（來回超過十小時的會在半路收掉，等不到他走回來）
          if (GR[k] === G.FIELD || BIN[k] >= 0) bad.push(e.def + '@' + e.x + ',' + e.y);
        }
        for (const [id, e] of before) if (!S.ents.includes(e) && !e.rf.lead) { const q = E[e.rf.back ? e.rf.o : e.rf.d]; if (mdist(e, q) <= 1) gone.add(id); }
        mx = Math.max(mx, rfCount());
      }
      res[m] = { born: born.size, inEdge, gone: gone.size, mx, road: Math.round(cells.road / Math.max(1, cells.all) * 100) };
      ok(inEdge >= 1, m + ' 八個小時沒人從邊進來 ' + JSON.stringify(res[m]));
      ok(gone.size >= 1 || m === 'fuzhao', m + ' 八個小時沒人走到另一頭 ' + JSON.stringify(res[m]));
      ok(mx <= RF_CAP, m + ' 同時超過上限 ' + mx);
      ok(!bad.length, m + ' 踩田或進屋 ' + bad.slice(0, 3));
      ok(cells.road >= cells.all * 0.55, m + ' 走在路上的不到五成五 ' + res[m].road + '%');   // 崑崙丘、三身國、瘴澤的路本來就斷成幾截（渡口也不在路上），中間只能走路外；其餘的圖九成以上。第 44 批：路上站著怪會繞開（不再原地等），三身國從七成降到六成多
    }
    return { out: res, fail };
  });

  // 4. 世界鐘開著跑五天（灰窯原）：S.ents、存檔不長；存檔裡沒有過路人；讀檔後照時辰重新生
  await run('soak', () => {
    const fail = [], ok = (c, m) => { if (!c) fail.push(m); };
    window.RF_TEST = 0; window.LIVE_TEST = 1; __r.calm(); gotoMap('wild', GATE_X, TOWN[3] + 1); __r.at(30, 5); __r.park();
    const daily = []; let mx = 0;
    for (let d = 0; d < 5; d++) {
      for (let i = 0; i < 720; i++) { __r.calm(); lvTick(); mx = Math.max(mx, rfCount()); }
      daily.push([S.ents.length, S.ents.filter(rfIs).length, serialize().length]);
    }
    ok(mx <= RF_CAP, '五天裡同時超過上限 ' + mx);
    ok(daily.every(r => r[1] <= RF_CAP) && !S.ents.some(e => e.rf && e.dead && S.t - e.deadT > 130), '五天過路人越來越多或倒下的沒收 ' + JSON.stringify(daily));   // 其他系統（野獸、動態地點）自己會增減，這裡只看過路人
    ok(daily[4][2] < daily[0][2] * 1.2, '五天存檔長了 ' + JSON.stringify(daily));
    __r.at(36, 7); for (let i = 0; i < 300 && rfCount() < 2; i++) lvTick();
    const s = serialize(), had = rfCount();
    const hit = /.{60}("rf"|"def":"rf_).{60}/.exec(s); ok(had > 0 && !hit, '存檔裡有過路人 ' + (hit && hit[0]));
    ok(loadState(s) && rfCount() === 0, '讀檔後過路人沒有先清掉');
    lvTick(); ok(rfCount() > 0, '讀檔後沒有照時辰重新生');
    // 換圖：帶不過去、那張圖存起來的也沒有
    gotoMap('guandao', 110, 39); ok(!S.maps.wild.ents.some(rfIs), '換圖時過路人被收進灰窯原的存檔');
    gotoMap('wild', GATE_X, TOWN[3] + 1);
    window.LIVE_TEST = 0;
    return { out: { daily, mx }, fail };
  });

  // 5. 撞他：頭上的話寫從哪來往哪去；第二句是路上聽來的（有傳聞時）；孩子只說孩子話
  await run('talk', () => {
    const fail = [], ok = (c, m) => { if (!c) fail.push(m); };
    window.RF_TEST = 1; __r.calm(); __r.at(40, 7); rfTick();
    const pl = { o: 1, d: rfMap().ends.findIndex(e => e.k === 'gate'), kind: 'rf_home' };
    S.ents = S.ents.filter(e => !rfIs(e) && e.k !== 'mon'); P.x = 60; P.y = 60;
    const e = rfSpawn(S.t, pl, [P.x + 1, P.y]); ok(e && S.ents.some(x => x.rf && x.rf.lead === e.id), '返鄉的漢子沒帶孩子');
    tryMove(1, 0); const line = hmEl.textContent;
    ok(HEAD && HEAD.e === e && line.includes('打官道西段來') && line.includes('進灰窯鎮去'), '撞他沒說從哪來往哪去：' + line.slice(0, 60));
    S.npc.heard.push({ d: day(), kind: 'people', text: '聽說鎮上的老窯頭要退了。' });
    const l2 = rfLine(e), l3 = rfLine(e);
    const news = [0, 1, 2, 3, 4].map(i => { e.rf.i = i; return rfNews(e); });
    ok(l2.length > 4 && !RF_KINDS.rf_home.lines.some(s => l2.includes(s)) && news.some(s => s.includes('老窯頭')) && RF_KINDS.rf_home.lines.some(s => l3.includes(s)), '第二、三句不對：' + l2 + '／' + l3);
    S.npc.heard.pop(); headClose();
    const kid = S.ents.find(x => x.rf && x.rf.lead === e.id); ok(RF_KID.lines.includes(talkLine(kid)), '孩子說了大人話');
    // 走到終點就收掉，孩子跟著不見
    e.x = rfMap().ends[pl.d].x; e.y = rfMap().ends[pl.d].y; npcTurn(e); npcTurn(kid);
    ok(!S.ents.includes(e), '走到城門沒收掉 ' + JSON.stringify([e.st, e.down, e.rf, !!HEAD, !!PANEL, !!rfFoe(e)])); ok(!S.ents.includes(kid), '大人走了孩子沒跟著收掉');
    return { out: { line: line.slice(0, 40), l2 }, fail };
  });

  // 6. 遇獸會跑、被追上會喊；你把野獸打死，他道謝給一點銀子（一天一次）
  await run('beast', () => {
    const fail = [], ok = (c, m) => { if (!c) fail.push(m); };
    __r.calm(); __r.at(41, 8); S.ents = S.ents.filter(e => !rfIs(e) && e.k !== 'mon');
    P.x = 20; P.y = 60;
    const e = rfSpawn(S.t, { o: 0, d: 1, kind: 'rf_kiln' }, [30, 60]); ok(e, '生不出來');
    const m = spawnFoe('wolf', 31, 60); m.aw = 0;
    const d0 = mdist(e, m), says = SAY_N; npcTurn(e);
    ok(mdist(e, m) > d0 && e.rf.scare === S.t, '遇到野獸沒跑 ' + [d0, mdist(e, m)]);
    m.x = e.x + 1; m.y = e.y; if (!passable(m.x, m.y)) m.x = e.x - 1; npcTurn(e); ok(SAY_N > says, '被追上沒喊');
    const g0 = P.gold; killEnt(m, P); const got = P.gold - g0;
    ok(got >= 3 && got <= 6 && S.flags.rfThx === day(), '救了他沒給銀子 ' + got);
    const m2 = spawnFoe('wolf', e.x + 1, e.y); npcTurn(e); const g1 = P.gold; killEnt(m2, P); ok(P.gold === g1, '一天給了兩次');
    return { out: { got }, fail };
  });

  // 7. 世界鐘關著（設定關掉）：玩家自己走路，時間照樣推，過路人照生照走
  await run('walk', () => {
    const fail = [], ok = (c, m) => { if (!c) fail.push(m); };
    window.RF_TEST = 1; lvSet({ on: 0 }); __r.calm(); gotoMap('guandao', 110, 39); __r.at(44, 6); P.x = 90; P.y = 39; S.ents = S.ents.filter(e => e.k !== 'mon');
    let seen = new Set(), moved = 0; const pos = new Map();
    for (let i = 0; i < 400; i++) { __r.calm(); const d = DIRS[(i >> 4) % 2 ? 1 : 3]; tryMove(d[0], d[1]); for (const e of S.ents) if (e.rf) { seen.add(e.id); const q = pos.get(e.id); if (q && q !== e.x + ',' + e.y) moved++; pos.set(e.id, e.x + ',' + e.y); } }
    ok(seen.size >= 2 && moved >= 20, '世界鐘關著時自己走路，過路人沒生或沒走 ' + [seen.size, moved]);
    lvSet({ on: 1 });
    // 畫一格：牽的、推的、狐面、一步一拜都不丟錯
    for (const id of Object.keys(RF_KINDS)) { const e = rfSpawn(S.t + 1 + Object.keys(RF_KINDS).indexOf(id), { o: 0, d: 1, kind: id }, [P.x + 2, P.y]); if (e) { e.rf.dir = [0, -1]; draw(performance.now()); e.rf.dir = [-1, 0]; draw(performance.now()); S.ents.splice(S.ents.indexOf(e), 1); } }
    window.RF_TEST = 0;
    return { out: { seen: seen.size, moved }, fail };
  });

  console.log(JSON.stringify(out));
  console.log('ERRS', JSON.stringify(errs.slice(0, 5)));
  if (fail.length || errs.length) { console.log('FAIL\n' + fail.join('\n')); process.exit(1); }
  console.log('road_folk ok');
  await b.close();
})();
