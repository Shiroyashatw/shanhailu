// V2-9H 外區三座鎮城的人事更替：三十個職位、六十位接班人、交接看得見（先說、學徒、消息）、二十年全換過且不缺人、
// 碑與告老的人、人情與仇的交接、掛在人身上的東西照常、玩家的兩個位子、存讀檔與舊存檔、孩子不在表裡。用法：node v2/tests/npcs_out.js [截圖資料夾]
const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const shots = process.argv[2], b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
  await p.addInitScript(() => { window.ACT_FAST = true; });
  const errs = [];
  p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  p.on('pageerror', e => errs.push('PAGEERR ' + e.message));
  await p.goto('file://' + path.resolve(__dirname, '../index.html')); await p.waitForFunction(() => typeof S !== 'undefined' && S && P);
  await p.evaluate(() => {
    const T = window.T = { fail: [], out: {} }; T.ok = (c, m) => { if (!c) T.fail.push(m); };
    T.go = (t, x, y) => { closePanel(); headClose(); if (mapId() !== t) gotoMap(t, x, y); else { P.x = x; P.y = y; } coachSync(); S.ents = S.ents.filter(e => e.k !== 'mon'); };
    T.at = { zhenbei: [56, 45], zhendong: [50, 46], zhennan: [50, 42] };
    // 過一天：停在早上六點，城裡的換日照跑
    T.dawn = () => { S.t = (Math.floor((S.t - 360) / 1440) + 1) * 1440 + 360; P.sat = 100; P.wanted = 0; dawn(); };
    T.to = (id, left) => { const st = yhoSt(id); for (const k in YHO) if (k !== id && yhoSt(k).ret < day() + 60) yhoSt(k).ret = day() + 2000 + YHO_ORD[NPC_BASE[k].map].indexOf(k) * 20; st.ret = day() + left; };
    T.ent = (id) => S.ents.find(e => e.def === id && !e.dead);
    T.near = (e) => { for (const [dx, dy] of DIRS) if (passable(e.x + dx, e.y + dy) && !entAt(e.x + dx, e.y + dy)) { P.x = e.x + dx; P.y = e.y + dy; return; } };
  });
  const run = async (f) => { try { await p.evaluate(f); } catch (e) { errs.push('EVAL ' + e.message.slice(0, 600)); } };

  // 1. 表：三十個職位、六十位大人；名字不重複、五個字以內、行當跟原本一樣、輪廓在同城同行裡不重複；族別有對到
  await run(() => {
    const { ok } = T, ids = Object.keys(YHO); newGame(); closePanel();
    ok(ids.length === 30 && YHO_TOWNS.every(t => YHO_ORD[t].length === 10), '不是三城各十個：' + ids.length);
    const names = new Map(Object.values(DEF).map(d => [d.n, d.id])), sil = (l) => [l.head, l.build || '', l.hand || '', l.back || ''].join('/'), says = new Set();
    for (const id of ids) {
      const Y = YHO[id], d = DEF[id]; ok(Y.s.length === 2 && Y.a >= 30 && !SEAT[id].kid && childOk(id), id + ' 表不對');
      ok(Y.s.every(s => s[4] >= 20 && !s[6].kid && 'tko'.includes(s[3]) && (!s[2] || RACES[s[2]])), id + ' 接班人的歲數、關係、族別不對');
      const used = new Map(Object.values(DEF).filter(x => x.id !== id && x.look && !x.look.spr && !LW_SKIP.test(x.id) && lwRegion(x) === d.map && !/^yho_/.test(x.id)).map(x => [lwOcc(x) + sil(x.look), x.id]));
      for (const s of Y.s) {
        ok(!names.has(s[0]) && s[0].length <= 5, `${s[0]} 名字跟 ${names.get(s[0])} 重複或太長`); names.set(s[0], id);
        const x = Object.assign({}, d, { n: s[0], role: Y.role || d.role }), k = lwOcc(x) + sil(s[6]);
        ok(lwOcc(x) === lwOcc(d), `${s[0]} 被當成別的行當 ${lwOcc(x)}≠${lwOcc(d)}`); ok(!used.has(k), `${s[0]} 跟 ${used.get(k)} 輪廓一樣 ${k}`);
        if (s[1] === 'f') ok(s[6].fem, s[0] + ' 沒標女'); ok(s.slice(7).every(q => q && q.length <= LN.MAX && !says.has(q)), s[0] + ' 的話太長或重複：' + s.slice(7).find(q => q.length > LN.MAX || says.has(q))); s.slice(7).forEach(q => says.add(q));
      }
      ok(sil(Y.s[0][6]) !== sil(Y.s[1][6]) && sil(d.look) !== sil(Y.s[0][6]) && sil(d.look) !== sil(Y.s[1][6]), id + ' 前後任輪廓一樣');
      ok(sackAdult(id) === false, id + ' 進了不該進的名單');
    }
    for (const id in DEF) if (DEF[id].look && DEF[id].look.kid) ok(!YHO[id], id + ' 是孩子');
    // 坐的地方、立碑的地方走得到、不擋路
    for (const t of YHO_TOWNS) { T.go(t, ...T.at[t]); for (const [x, y] of YHO_SIT[t]) ok(passable(x, y) && BIN[K(x, y)] < 0 && DIRS.filter(([a, c]) => passable(x + a, y + c)).length >= 3, `${t} 坐的地方不對 ${x},${y}`); for (const [x, y] of YHO_TOMB[t]) ok(!OB[K(x, y)] && BIN[K(x, y)] < 0 && !ROAD[K(x, y)] && passable(x, y) && findPath(P, P.x, P.y, x, y, MW * MH), `${t} 立碑的地方不對 ${x},${y}`); }
  });

  // 2. 交接看得見：先說 → 學徒 → 消息、報名字；人情一半、仇六成
  await run(() => {
    const { ok } = T; newGame(); closePanel(); T.go('zhenbei', ...T.at.zhenbei); const id = 'zb_innkeep', old = DEF[id].n;
    T.to(id, 11); ok(!T.ent('yho_zhenbei_ap') && yhoTag(id) === '', '還沒到就有學徒');
    T.dawn(); npcSync(); const e = T.ent(id); ok(/不做了/.test(greetLine(e)), '快交棒的沒說：' + greetLine(e)); ok(lnLines(e, chatCtx()).some(x => /教給|不做了/.test(x.s)), '快交棒的閒話沒有');
    ok(yhoTalk('zhenbei', T.ent('zb_smith')).some(s => s.includes(old)), '街坊沒提快交棒的人'); ok(!T.ent('yho_zhenbei_ap'), '學徒太早來');
    for (let i = 0; i < 5; i++) T.dawn(); npcSync(); const ap = T.ent('yho_zhenbei_ap'); ok(ap && DEF[ap.def].n === '賴有餘' && mdist(ap, T.ent(id)) <= 4, '學徒沒站在旁邊');
    for (let i = 0; i < 10; i++) passTime(2, { safe: 1 });
    e.aff = 30; tyAddQ(id, 5, '測試'); const l0 = S.log.length; for (let i = 0; i < 6; i++) T.dawn(); npcSync();
    ok(DEF[id].n === '賴有餘' && S.log.slice(l0).some(l => l.t.includes(old) && l.t.includes('賴有餘') && l.t.includes('接手')), '交接那天沒有消息');
    ok(S.npc.chron.some(r => r.ev === 'retire' && r.n === old) && chronText(S.npc.chron.find(r => r.ev === 'retire')).startsWith('鎮北城'), '人事頁沒記');
    ok(!T.ent('yho_zhenbei_ap'), '交接完學徒還在'); ok(tyQ(id) === 2 && T.ent(id).aff === 12, `人情、熟識接得不對 ${tyQ(id)} ${T.ent(id).aff}`);
    const g = greetLine(T.ent(id)); ok(g.includes('幫過我們'), '接手的沒提前任的人情：' + g); ok(!greetLine(T.ent(id)).includes('幫過我們'), '每次都提');
    ok(yhoTalk('zhenbei', T.ent('zb_smith')).some(s => s.includes('賴有餘')), '街坊沒提換人'); ok(!DEF.zb_bathlady.lines.concat(DEF.zb_bathlady.warm).some(s => s.includes(old)), '別人還在說離任的人');
    ok(DEF[id].inn === 1 && talkOpts(T.ent(id), 0).some(o => o.act === 'room'), '新掌櫃不能住店');
    // 告老留在城裡：白天坐著，晚上收
    S.t += 5 * 60; YHO_K = ''; npcSync(); const ex = T.ent('yho_zhenbei_ex0'); ok(ex && DEF[ex.def].n === old && yaSeat(ex), '告老的人沒坐在城裡'); ok(ex && ex.aff === 30, '告老的人不認得你');
    P.x = 100; P.y = 70; S.t += 11 * 60; npcSync(); ok(!T.ent('yho_zhenbei_ex0'), '夜裡還坐在外頭');
    // 仇：輕一點；死在你手上：全接
    T.to('zb_bathlady', 1); tyAddC('zb_bathlady', 5, '測試'); T.dawn(); ok(tyC('zb_bathlady') === 3 && /不是什麼好話/.test(greetLine(T.ent('zb_bathlady'))), '仇接得不對 ' + tyC('zb_bathlady'));
    tyAddC('zb_smith', 6, '測試'); tyAddQ('zb_smith', 3, '測試'); const sm = DEF.zb_smith.n, n0 = (S.yho.tomb.zhenbei || []).length; killEnt(T.ent('zb_smith'), P); P.wanted = 0; S.arrest = null;
    ok(!yhoSt('zb_smith').p, '死了沒出缺'); for (let i = 0; i < 25 && !yhoSt('zb_smith').p; i++) T.dawn();
    ok(yhoSt('zb_smith').p && DEF.zb_smith.shop === 'zb_armor' && tyC('zb_smith') >= 6 && tyQ('zb_smith') === 0, `死在你手上之後不對 ${tyC('zb_smith')} ${tyQ('zb_smith')}`);
    npcSync(); const at = YHO_TOMB.zhenbei[n0]; ok(S.yho.tomb.zhenbei.length === n0 + 1 && OB[K(...at)] === O.YHO_STELE && graveText(yhoStele(...at)).includes(sm), '沒立碑');
    // 血仇在自己城外攔路，別的地方不攔
    window.TIE_FORCE = { revenge: true }; let out = null; for (let k = 0; k < MW * MH && !out; k++) if (passable(k % MW, k / MW | 0) && !inTown(k % MW, k / MW | 0) && BIN[k] < 0) out = [k % MW, k / MW | 0];
    if (out) { P.x = out[0]; P.y = out[1]; S.ties.rvDay = 0; tyRevenge(); ok(S.ents.some(m => m.tyBy === 'zb_smith'), '血仇沒在城外攔路'); } window.TIE_FORCE = {};
    // 學徒死在你手上：換人接、延後
    T.to('zb_star', 3); YHO_K = ''; T.dawn(); npcSync(); const a2 = T.ent('yho_zhenbei_ap'), nm = a2 && DEF[a2.def].n; if (a2) killEnt(a2, P); P.wanted = 0; S.arrest = null; ok(a2 && yhoNext('zb_star').n !== nm && yhoLeft('zb_star') > 10, '學徒沒了還照原本的接');
    // 心事聽到一半不走；忙完才走
    T.to('zb_captain', 1); htS().zb_captain = { st: 1, i: 0 }; T.dawn(); ok(!yhoNew('zb_captain'), '心事沒了結就走了'); htS().zb_captain = { st: 2 }; T.to('zb_captain', 1); T.dawn(); ok(yhoNew('zb_captain') && !htCur('zb_captain') && heartSt('zb_captain') === '', '心事了結了還不走，或接的人接著說前任的心事');
  });

  // 3. 玩家的兩個位子
  await run(() => {
    const { ok } = T;
    for (const k in YHO_JOB) {
      if (YHO_JOB[k].yt) continue;   // 三軍副手（V2-9T）多一條「已經是隊正」，在 mil_out 測
      newGame(); closePanel(); const J = YHO_JOB[k], boss = DEF[J.boss]; T.go(J.t, ...T.at[J.t]); S.t = Math.floor(S.t / 1440) * 1440 + 600; const e = T.ent(J.boss); e.st = 'n'; T.near(e);
      ok(yhoJobNeed(k).length === 2, k + ' 生面孔就能坐：' + yhoJobNeed(k)); yhoTake(k); ok(!yhoMe(), k + ' 沒擋住');
      e.aff = 20; fvState(J.t).v = 20; interactPanel(e); const o = HEAD.rows()[0].find(x => x.act === 'yho_job'); ok(o, k + ' 頭上沒有差使'); HEAD.on.yho_job ? HEAD.on.yho_job.call(HEAD) : WK_ON.yho_job(e);
      const f = HEAD && HEAD.opts && HEAD.opts.find(x => /接下/.test(x.label)); ok(f, k + ' 沒有接下'); f && f.fn(); ok(yhoMe() && yhoMe().k === k, k + ' 沒接成');
      const o2 = Object.keys(YHO_JOB).find(x => x !== k); ok(yhoJobNeed(o2).some(s => /已經是/.test(s)), '能坐兩個位子');
      if (J.give) { ok(/0\/4/.test(yhoWhyNot(k)), '沒東西也能交'); addItem(J.give[0], 5); } const g0 = P.gold, t0 = S.t, had = J.give && countItem(J.give[0]); yhoWork(e, k);
      ok(P.gold === g0 + J.pay && yhoMe().ok && (J.give ? countItem(J.give[0]) === had - J.give[1] : S.t - t0 >= J.mins - 2), `${k} 辦事不對 ${P.gold - g0} ${S.t - t0}`); yhoWork(e, k); ok(P.gold === g0 + J.pay, k + ' 一期領兩次');
      charPanel(); PANEL.tab = 'chron'; renderPanel(); const me = document.querySelector('[data-testid=yho-me]'); ok(me && me.textContent.includes(J.n), k + ' 人事頁沒列'); closePanel();
      for (let i = 0; i < 11; i++) T.dawn(); ok(yhoMe() && !yhoMe().ok && yhoMe().miss === 0, k + ' 下一期沒開'); for (let i = 0; i < 10; i++) T.dawn(); ok(yhoMe() && yhoMe().miss === 1, k + ' 沒記漏一期'); for (let i = 0; i < 10; i++) T.dawn(); ok(!yhoMe(), k + ' 連漏兩期還坐著');
      fvState(J.t).v = 20; const e2 = T.ent(J.boss); e2.aff = 20; yhoTake(k); yhoQuit(k); ok(!yhoMe() && S.npc.chron.some(r => r.ev === 'resign' && r.seat === J.n), k + ' 辭不掉');
    }
  });

  // 4. 快轉二十年：三十個全換過、不缺人、後來的人輪廓不撞、掛在人身上的東西照常
  await run(() => {
    const { ok, out } = T; newGame(); closePanel(); for (const t of YHO_TOWNS) T.go(t, ...T.at[t]); const first = Object.keys(YHO).map(id => yhoSt(id).ret);
    ok(Math.min(...first) - day() >= 20 && Math.max(...first) - day() <= 10 * YEAR, '第一輪日子不對');
    const sil = (l) => [l.head, l.build || '', l.hand || '', l.back || ''].join('/'), cnt = {}, w0 = Object.fromEntries(Object.keys(YHO).map(id => [id, DEF[id].n])), t0 = performance.now(); let gap = 0, last = Object.assign({}, w0), clash = new Set(), same = 0;
    for (let i = 0; i < 20 * YEAR; i++) {
      S.t += 1440; yhoDawn(); const chg = {};
      for (const id in YHO) { const st = yhoSt(id); if (!st.p) gap++; if (DEF[id].n !== last[id]) { last[id] = DEF[id].n; cnt[id] = (cnt[id] || 0) + 1; const t = NPC_BASE[id].map; chg[t] = (chg[t] || 0) + 1; ok(ageOf(st.p) >= 20, id + ' 接的人不是大人 ' + ageOf(st.p));
        const me = lwOcc(DEF[id]) + sil(DEF[id].look); for (const x of Object.values(DEF)) if (x.id !== id && x.look && !x.look.spr && !LW_SKIP.test(x.id) && !/^yho_/.test(x.id) && lwRegion(x) === t && lwOcc(x) + sil(x.look) === me) clash.add(`${DEF[id].n}=${x.n}`); } }
      if (Object.values(chg).some(n => n > 1)) same++;
    }
    out.ms20 = Math.round(performance.now() - t0); out.turns = Object.values(cnt).reduce((a, n) => a + n, 0); out.tomb = Object.values(S.yho.tomb).map(L => L.length); out.ex = S.yho.ex.length; out.save = JSON.stringify(S.yho).length + Object.keys(YHO).reduce((n, id) => n + JSON.stringify(yhoSt(id)).length, 0);
    ok(Object.keys(YHO).every(id => cnt[id] >= 1), '有人二十年沒換：' + Object.keys(YHO).filter(id => !cnt[id])); ok(!gap, '有過空缺 ' + gap); ok(!same, '同一天換了兩位'); ok(!clash.size, '輪廓撞了：' + [...clash].slice(0, 6)); ok(out.tomb.length && out.tomb.every(n => n <= 6), '沒有碑或太多');
    ok(new Set(Object.values(last)).size === 30, '有同名的');
    // 分會、榜、驛站、店、田、宿敵
    for (const id of ['zb_bathlady', 'zb_dawnsgt', 'zd_doctor', 'zd_innkeep', 'zn_farmer']) ok(tyHeld(id), id + ' 分會的人不在');
    for (const t of YHO_TOWNS) {
      T.go(t, ...T.at[t]); S.t = Math.floor(S.t / 1440) * 1440 + 660; npcSync(); const bid = { zhenbei: 'yx_zb', zhendong: 'yx_zd', zhennan: 'yx_zn' }[t];
      for (const c of 'khfmdu') { const w = xqbWho({ id: 'q' + c }, bid, c); ok(w && DEF[w], `${t} 榜上 ${c} 沒有委託人`); if (YHO[w]) ok(xqbWhoHTML(w).includes(DEF[w].n), '榜上不是現在的人'); }
      const co = YHO_ORD[t].find(id => /^coach_/.test(id)), ce = T.ent(co); ok(ce && talkOpts(ce, 0).some(o => o.act === 'horse'), t + ' 驛丞不能寄馬');
      for (const id of YHO_ORD[t]) { const e = T.ent(id); ok(e, id + ' 不在城裡'); if (e) { const l = talkLine(e); ok(l && !/undefined|\{/.test(l), id + ' 說的話不對 ' + l); lnLines(e, chatCtx()); charSprite(lookOf(e)); bustCanvas(lookOf(e), 'calm'); if (DEF[id].shop) ok(shopOf(e) === NPC_BASE[id].shop && S.shops[DEF[id].shop], id + ' 店沒了'); } }
      ok(YHO_TOMB[t].filter(([x, y]) => OB[K(x, y)] === O.YHO_STELE).length === (S.yho.tomb[t] || []).length, t + ' 碑沒立齊');
    }
    out.farm = ['bei', 'dong', 'nan'].map(k => { const d = DEF['xt_nong_' + k]; return !!d && !YHO[d.id]; }); ok(out.farm.every(Boolean), '田主不見了');
    ok(!Object.keys(YHO).some(id => typeof YF_WHO === 'object' && YF_WHO[id]), '表裡有同行夥伴');
    out.chron = S.npc.chron.slice(-3).map(chronText); out.names = Object.keys(YHO).map(id => DEF[id].n).join(' ');
    const o = serialize(); window.OLDN = Object.keys(YHO).map(id => DEF[id].n).join(); newGame(); ok(!yhoNew('zb_star') && DEF.zb_star.n === YHO_FACE.zb_star, '開新局還是上一局的人'); ok(loadState(o) && Object.keys(YHO).map(id => DEF[id].n).join() === window.OLDN, '讀回來人不對');
  });

  // 5. 舊存檔：沒有這些欄位的，從讀的那天算起
  await run(() => {
    const { ok } = T; newGame(); closePanel(); T.go('zhendong', ...T.at.zhendong); S.t += 1440 * 800; const o = JSON.parse(serialize()); delete o.yho; for (const id in YHO) delete o.npc.seats[id]; o.ents = o.ents.filter(e => !/^yho_/.test(e.def));
    ok(loadState(o), '舊存檔讀不進來'); for (const id in YHO) { const st = yhoSt(id); ok(st.p && ageOf(st.p) === YHO[id].a && st.ret > day() + 20 && DEF[id].n === YHO_FACE[id], id + ' 舊存檔補算了以前的歲數 ' + (st.p && ageOf(st.p))); } T.dawn(); ok(!Object.keys(YHO).some(yhoNew), '讀進來隔天就換人');
    charPanel(); PANEL.tab = 'chron'; renderPanel(); const h = (t) => document.querySelectorAll(`[data-testid=npc-seats-${t}] > div`).length; ok(h('zhendong') === 10 && h('zhenbei') === 0, '人事頁不對 ' + h('zhendong') + ' ' + h('zhenbei')); ok(document.querySelectorAll('[data-testid=npc-seats-zhendong] .tyi').length === 10, '人事頁沒有人情'); closePanel();
  });
  const r = await p.evaluate(() => ({ fail: T.fail, out: T.out }));
  if (shots) { await p.evaluate(() => { charPanel(); PANEL.tab = 'chron'; renderPanel(); document.querySelector('[data-testid=npc-seats-zhendong]').scrollIntoView(); }); await p.waitForTimeout(300); await p.screenshot({ path: path.join(shots, 'panel.png') }); }
  await b.close(); console.log(JSON.stringify(r.out, null, 1));
  const bad = r.fail.concat(errs); if (bad.length) { console.log('FAIL\n' + bad.slice(0, 60).join('\n')); process.exit(1); } console.log('OK');
})();
