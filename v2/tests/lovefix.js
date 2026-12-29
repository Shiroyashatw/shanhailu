// V2-M5 情緣收尾：溪口村來回、酒席寫實際人數、對象只畫情緣那一排心、對他動手／撐不住／換人／冷落各一條規矩、同行一天 +10、
//   交往後四成、情緣的鈕不收進「其他」、說明頁；真鍵盤：坐車去溪口、撞紀巖、買同心結、坐車回來表白
const { mk } = require('./keylib.js'); const path = require('path');
const T = mk('lovefix', path.join(process.env.TMPDIR || '/tmp', 'lovefix')), ok = T.ok; if (process.env.SHOTS === undefined) process.env.SHOTS = '0';
(async () => {
  T.limit(600); const p = await T.open(); await p.keyboard.press('Escape');
  await p.evaluate(() => { window.ACT_FAST = true;
    window.TW = {
      calm() { S.ents = S.ents.filter(e => e.k !== 'mon'); P.hp = maxHp(); P.sat = 90; P.fat = 0; if (S.pw) S.pw.list = []; },
      who(id, st, min) { headClose(); closePanel(); delete S.ly; delete S.hun; delete S.jia; lyAdd(id, 600); if (st) { lySet(id, 1); lyAdd(id, 200); if (st > 1) lySet(id, 2); if (st > 2) { lySet(id, 3); jiaS(); } } Object.assign(lyRec(id), { lypE: { 2: 1, 4: 1, 6: 1, 8: 1 } });
        P.gold = 9000; P.wanted = P.karma = 0; const m = hunHome(id); if (mapId() !== m) gotoMap(m, ...DEF[id].pos); unstick(); S.t = Math.floor(S.t / 1440) * 1440 + (min || 600); this.calm(); const e = lyEnt(id); Object.assign(e, { st: 'n', down: null, anger: 0, follow: 0, yf: 0, hp: e.mhp, hurt: 0 }); return e; }
    }; });

  // 一、酒席：寫的人數＝當天真的來的人數；多不出客人的那一檔灰掉、「簡單」永遠可訂
  for (const id of ['fz_daughter', 'xk_hunter', 'np_yan', 'zn_shiling']) {
    const r = await p.evaluate((id) => { TW.who(id, 2); const h = S.ents.find(e => e.def === hunHost(id)), out = []; if (!h) return { bad: '沒有主事人' };
      hunBook(h); HEAD.opts[0].fn(); const L = HEAD.opts.map(o => ({ t: o.label, dis: !!o.dis })); headClose(); let top = -1;
      for (let lv = 0; lv < 3; lv++) { const o = L[lv], n = +((/(\d+) 位客人/.exec(o.t) || [])[1]); if (/湊不到/.test(o.t)) { if (!o.dis || !lv) out.push('該灰沒灰 ' + o.t); continue; }
        if (o.dis || !(n > top)) out.push('人數沒比便宜的多 ' + o.t); top = n; hunClear(); hunBook(h); HEAD.opts[0].fn(); HEAD.opts[lv].fn(); headClose(); if (!hunOn() || S.hun.lv !== lv) { out.push('沒訂到 ' + lv); continue; }
        const t = S.t; S.t = (S.hun.day - 1) * 1440 + 500; const g = hunGuests(), come = [...g.at.keys()].filter(d => S.ents.some(e => e.def === d)).length; if (come !== n) out.push(`${o.t}，當天來 ${come}`); S.t = t; }
      hunClear(); return { bad: out.join('；'), L: L.map(o => o.t).join('｜') }; }, id);
    ok(!r.bad, `${id} 的酒席：${r.L} ${r.bad}`);
  }

  // 二、心：對象只有十格那一排；別人照舊五格
  const B = await p.evaluate(() => { const F = [], e = TW.who('np_yan', 3), o = S.ents.find(q => q.def === 'np_ge'), cnt = (h) => (h.match(/class="hearts/g) || []).length; e.aff = o.aff = 45; lyRec('np_yan').lypT = day();
    for (const [n, h] of [['抬頭', talkCardWho(e)], ['面板', whoHTML(e)]]) if (cnt(h) !== 1 || !/lyph/.test(h) || /class="fd/.test(h)) F.push(n + ' 不是只有一排');
    e.aff = 47; if (/class="fd/.test(talkCardWho(e))) F.push('人情的 +2 掛在情緣的心旁邊'); if (!/>47</.test(favorRow(e))) F.push('人情的數字不見了');
    if (cnt(talkCardWho(o)) !== 2 || /lyph/.test(talkCardWho(o)) || cnt(whoHTML(o)) !== 1) F.push('別人的心壞了'); return F; }); ok(!B.length, '心只畫一排 ' + B);

  // 三、同一條規矩：交往、訂親、成親各試一次
  const C = await p.evaluate(() => { const F = [], id = 'np_yan', ck = (c, m) => { if (!c) F.push(m); };
    for (const st of [1, 2, 3]) {
      let e = TW.who(id, st); const q0 = lyPts(id); e.hp = 0; killEnt(e, null); ck(!e.dead && e.st === 'n' && e.hp === e.mhp && e.hurt === day() + LYP.REST && lyStage(id) === st && lyPts(id) === q0, st + ' 撐不住沒回家歇');
      e = TW.who(id, st); knockDown(e, 'fight'); ck(!e.down && e.hurt === day() + LYP.REST && lyStage(id) === st, st + ' 被打倒沒回家歇');
      e = TW.who(id, st); const n = DEF[id].n; for (const w of ['player', 'world', 'plague', 'old']) seatLeave(id, 'x', w); tyRecFill('np_jia', id); ck(DEF[id].n === n && lyIs(id) && yhoHold(id), st + ' 被換掉了');
      for (const [m, f] of [['打', () => provoke(e)], ['威嚇', () => threaten(e)], ['下藥', () => { addItem('r_mh', 1); drugIt(e, 1); }]]) { e = TW.who(id, st); const c = S.log.length; f(); ck(!lyCur() && !lyIs(id) && S.ly.h[id].p === 0 && S.ly.cool === day() + LY.COOL && !S.jia, `${st} ${m} 沒歸零`); ck(S.log.slice(c).filter(l => /來往了|完了/.test(l.t)).length <= 1, m + ' 說了兩次'); }
      e = TW.who(id, st); while (countItem('r_mh')) takeItems('r_mh', 1); drugIt(e, 1); ck(lyStage(id) === st, st + ' 身上沒有藥也分開了');
    }
    // 冷落：交往與訂親十天起 −5；成親十四天起 −10
    for (const [st, why] of [[1, 'idle'], [2, 'idle'], [3, 'cold']]) { TW.who(id, st); const got = []; LY_HOOKS.add.push((d, n, v, w) => got.push(w + n)); lyRec(id).lypT = day(); S.ly.lypDay = day(); for (let i = 0; i < 16; i++) { S.t += 1440; lypStep(); jiaStep(); } LY_HOOKS.add.pop();
      const want = st < 3 ? 'idle-5' : 'cold-10'; ck(got.length >= 2 && got.every(x => x === want), `${st} 冷落 ${got}`); }
    return F; }); ok(!C.length, '動手、撐不住、換人、冷落各一條規矩 ' + C.join('；'));

  // 四、配偶同行一天 +10；同行中打不到他、不會因此分開
  const D = await p.evaluate(() => { const F = [], id = 'np_yan', e = TW.who(id, 3); delete S.yf; S.t = Math.floor(S.t / 1440) * 1440 + 600; let g = 0; while (!yfFree(e) && g++ < 9) S.t += 1440; S.ly.lypDay = day(); S.jia.day = S.jia.tk = day();
    if (yfWhy(e) || !yfJoin(e)) return ['不能直接同行 ' + yfWhy(e)]; S.t = day() * 1440 - 4; const p0 = lyPts(id); for (let i = 0; i < 6; i++) { TW.calm(); passTime(1, { safe: 1 }); } if (lyPts(id) - p0 !== 10) F.push('同行一天加 ' + (lyPts(id) - p0));
    for (let i = 0; i < 6; i++) passTime(1, { safe: 1 }); if (lyPts(id) - p0 !== 10) F.push('同一天加了兩次'); provoke(e); if (lyStage(id) !== 3) F.push('同行中誤觸就和離了'); yfHome(e, ''); return F; }); ok(!D.length, '配偶同行一天 +10 ' + D);

  // 五、交往後四成；情緣的鈕排在交談後面；說明頁
  const E = await p.evaluate(() => { const F = [], id = 'np_yan'; let e = TW.who(id, 0); lyRec(id).p = 100; lypMeet(e); if (lyPts(id) !== 108) F.push('沒在一起時說話 ' + lyPts(id)); e = TW.who(id, 1); lyRec(id).p = 700; delete lyRec(id).lypT; lypMeet(e); if (lyPts(id) !== 703) F.push('交往後說話 ' + lyPts(id));
    TW.who(id, 0); S.flags.lypKnot = 1; const h = helpPages().find(x => x[0] === '情緣')[1]; for (const w of ['提親', '訂日子', '喜事當天', '成親以後', '冷落、和離']) if (!h.includes(w)) F.push('說明頁沒有 ' + w); if (/undefined/.test(h)) F.push('說明頁字壞了'); return F; }); ok(!E.length, '節奏與說明頁 ' + E);

  // 六、場景二選一只留自己的選項（請教、事件的鈕都不出現），選完恢復；對象本人是客棧老闆時不賣你同心結，別家照賣
  const G = await p.evaluate(() => { const F = [], acts = () => headRows().map(r => r.map(o => o.act).join()).join('|'); let e = TW.who('hs2_yu', 0); delete lyRec('hs2_yu').lypE; delete lyRec('hs2_yu').lypN; interactPanel(e);
    if (!HEAD.rows()[0].some(o => o.act === 'wc_ask')) F.push('前提：宓驛路沒有請教'); const r0 = HEAD.rows; HEAD.rows = function () { const r = r0.call(this); r[0].unshift({ act: 'x_front', label: '別的' }); return r; };
    if (acts() !== 'lyp_p0,lyp_p1' || headActive()[0].act !== 'lyp_p0') F.push('場景多了鈕 ' + acts()); headClose(); lyRec('hs2_yu').lypE = { 2: 1, 4: 1, 6: 1, 8: 1 }; interactPanel(e); if (!headRows().flat().some(o => o.act === 'wc_ask') && !headRows()[0].some(o => o.act === 'wb51_more')) F.push('平常的請教不見了 ' + acts());
    const buy = (q) => talkOpts(q, 0, 0).some(o => o.act === 'lyp_buy'); e = TW.who('qq2_inn', 0); S.flags.lypKnot = 1; if (buy(e)) F.push('蘇晚棠賣同心結給要向她表白的人'); delete S.flags.lypKnot; interactPanel(e); if (S.flags.lypKnot) F.push('蘇晚棠自己說起同心結'); headClose();
    S.flags.lypKnot = 1; gotoMap('wild', ...DEF.np_liu.pos); if (!buy(S.ents.find(q => q.def === 'np_liu'))) F.push('柳三娘不賣了'); return F; }); ok(!G.length, '場景只留自己的選項、對象本人不賣同心結 ' + G);

  // 七、真鍵盤：灰窯驛站坐車去溪口 → 撞紀巖 → 坐車回灰窯 → 客棧買結 → 再去表白
  await p.evaluate(() => { newGame(); closePanel(); TW.who('xk_hunter', 0); delete S.flags.lypKnot; gotoMap('wild', 86, 46); S.t = Math.floor(S.t / 1440) * 1440 + 1440 + 480; P.gold = 200; window.ACT_FAST = false; window.KM = setInterval(() => TW.calm(), 200); });
  const morn = () => p.evaluate(() => { S.t = Math.floor(S.t / 1440) * 1440 + 1440 + 540; for (let i = 0; i < 25; i++) passTime(1, { safe: 1 }); }), bump = async (d) => T.bumpEnt(await p.evaluate((d) => S.ents.find(e => e.def === d).id, d));
  // 照鈕上的數字按：前八顆裡就要看得到
  const act = async (a) => { for (let i = 0; i < 12 && await p.evaluate(() => headWait()); i++) { await p.keyboard.press('Space'); await p.waitForTimeout(320); } const i = await p.evaluate((a) => headActive().findIndex(o => o.act === a && !o.dis), a); if (i < 0) return false; await p.keyboard.press(String((i + 1) % 10)); await T.idle(); return true; };
  const ride = async (to) => { if (to === 'xikou') { if (!await bump('coach_hy') || !await act('coach')) return false; const w = await p.evaluate(() => lyzWhy()); if (w) { console.log('     不發車：' + w); return false; } await p.locator('#panel .cg', { hasText: '溪口村' }).click(); } else if (!await bump('xk_driver') || !await act('lyz_back')) return false; await p.waitForFunction((m) => mapId() === m, to, { timeout: 15000 }).catch(() => {}); return p.evaluate((m) => mapId() === m && !!P && passable(P.x, P.y), to); };
  ok(await ride('xikou') && await p.evaluate(() => P.gold) === 194, '坐車到溪口村，6 兩'); ok(await bump('xk_hunter'), '撞到紀巖'); ok(await p.evaluate(() => headActive()[1].act === 'lyp_go'), '邀約排在交談後面'); await T.esc();
  await p.evaluate(() => { P.wanted = 1; }); await morn(); ok(await p.evaluate(() => lyzWhy(1) === '' && lyzWhy() !== ''), '吃官司時還出得了村'); await p.evaluate(() => { P.wanted = 0; }); ok(await ride('wild'), '坐車回灰窯'); await morn();
  ok(await bump('np_liu') && await act('lyp_buy') && await T.count('lyp_knot') === 1, '客棧老闆說起同心結，當場就買得到 ' + await T.lastLog()); await T.esc(); await morn();
  ok(await ride('xikou') && await p.evaluate(() => !!lyEnt('xk_hunter')), '再去溪口村'); await morn(); ok(await bump('xk_hunter') && await act('lyp_tell') && await p.evaluate(() => lyStage('xk_hunter') === 1 && !countItem('lyp_knot')), '表白，交往了 ' + await T.lastLog());
  ok(!T.errs.length, '沒有錯誤 ' + T.errs.slice(0, 3).join('｜')); console.log(T.fail ? `FAIL ${T.fail} 項` : `lovefix ok（${T.checks} 項）`); await T.close(); process.exit(T.fail ? 1 : 0);
})().catch(e => { console.log('FAIL ' + e.stack); process.exit(1); });
