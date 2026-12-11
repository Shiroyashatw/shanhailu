// 海內・海外（V2-UF）節與活動：飛車會（奇肱國夏 10）、放水燈（黑水渡秋 15 夜）、同面日（三身國冬 1）、機關鬥（奇肱國每旬第 5 日）
const { chromium } = require('playwright'); const path = require('path');
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1280, height: 800 } }), errs = [];
  await p.addInitScript(() => { window.ACT_FAST = true; window.NO_TUT = 1; });
  p.on('pageerror', e => errs.push('PAGEERR ' + e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto('file://' + path.resolve(__dirname, '../index.html')); await p.waitForFunction(() => typeof S !== 'undefined' && S && S.ents);
  const r = await p.evaluate(() => {
    const fail = [], out = {}, ok = (c, m) => { if (!c) fail.push(m); };
    const at = (s, d, h) => (s * 30 + d - 1) * 1440 + Math.round(h * 60);
    const peace = () => { closePanel(); headClose(); S.over = 0; S.arrest = null; P.wanted = 0; P.hp = maxHp(); P.fat = 0; P.sat = 90; };
    const go = (m, x, y, t) => { peace(); S.t = t; if (mapId() !== m) gotoMap(m, x, y); P.x = x; P.y = y; S.t = t; festSync(); festSync(); peace(); };
    const npc = (id) => S.ents.find(e => e.def === id && !e.dead);
    const btns = (e) => { let o = []; for (const f of WK_TALK) o = o.concat(f(e) || []); return o; };
    const say = (e, act) => { const c = { line: '' }; WK_ON[act].call(c, e); return c.line; };
    const pickChoice = (re, fn) => { const C0 = UI.choice; UI.choice = (t, b2, o) => { const x = o.find(q => re.test(q[0])); if (x && x[1]) x[1](); }; try { fn(); } finally { UI.choice = C0; } };
    const cnt = (o) => { let n = 0; for (let k = 0; k < OB.length; k++) if (OB[k] === o) n++; return n; };
    P.gold = 500;
    // ---------- 飛車會 ----------
    go('qigong', 22, 16, at(1, 10, 10));
    ok(flOn('hwx_feiche') && OB[K(16, 12)] === O.HWX_RACE && cnt(O.HWX_EXPO) === 5 && npc('hwx_fcoff') && npc('hwx_fc2'), '飛車會沒擺上');
    WXT = S.t; WXNOW = 'clear';   // 下雨不飛：把今天的天氣定成晴
    const off = npc('hwx_fcoff'); ok(btns(off).some(x => x.act === 'hwx_race' && !x.dis), '司令沒有報名按鈕 ' + JSON.stringify(btns(off)));
    window.HWX_RACE = '好'; const g0 = P.gold; hwxRacePanel(); PANEL.on.go.call(PANEL); window.HWX_RACE = null;
    ok(P.gold === g0 + 30 && countItem('hwx_kmodel') === 1, '飛得好該頭名 ' + (P.gold - g0));
    ok(/今年比過了/.test(hwxRaceWhy()), '比過了還能再比');
    closePanel();
    // 百工展：試玩、買木鳥
    const ek = K(21, 18); pickChoice(/試玩/, () => ODEF[O.HWX_EXPO].use(21, 18, ek)); ok(flDid('hwx_expo0'), '百工展試玩沒記');
    pickChoice(/買一個/, () => ODEF[O.HWX_EXPO].use(21, 18, ek)); ok(countItem('hwx_toybird') === 1, '買不到木鳥');
    // 隔天收了
    go('qigong', 22, 16, at(1, 11, 10)); ok(!flOn('hwx_feiche') && !npc('hwx_fcoff') && cnt(O.HWX_EXPO) === 0, '飛車會隔天沒收');
    // ---------- 放水燈（夜）----------
    go('heishui', 54, 61, at(2, 15, 15)); ok(!flOn('hwx_lamp'), '放水燈白天不該開');
    go('heishui', 54, 61, at(2, 15, 21)); ok(flOn('hwx_lamp') && cnt(O.HWX_WLAMP) >= 8 && OB[K(52, 60)] === O.HWX_LDESK && npc('hwx_lmk'), '放水燈沒擺上 ' + cnt(O.HWX_WLAMP));
    out.wlamp = cnt(O.HWX_WLAMP);
    const g1 = P.gold; pickChoice(/不知名/, () => say(npc('hwx_lmk'), 'hwx_lampmk')); ok(P.gold === g1 - 2 && hwxFx().lamp && hwxFx().lamp.n === '不知名的', '做燈不對');
    ok(cnt(O.HWX_DRIFT) === 4, '漂回來的燈不對 ' + cnt(O.HWX_DRIFT));
    ODEF[O.HWX_DRIFT].use(47, 62, K(47, 62)); ok(countItem('hwx_lampnote') === 1 && hwxFx().notes.includes('hs2_porter'), '撈燈沒字條');
    const por = npc('hs2_porter'); if (por) { const g2 = P.gold; say(por, 'hwx_note'); ok(P.gold === g2 + 10 && !countItem('hwx_lampnote'), '字條交不出去'); } else fail.push('找不到苦力頭');
    go('heishui', 54, 61, at(2, 16, 3)); ok(!flOn('hwx_lamp') && cnt(O.HWX_WLAMP) === 0, '放水燈過了沒收');
    // ---------- 同面日 ----------
    go('sanshen', 52, 35, at(3, 1, 10)); ok(flOn('hwx_same') && OB[K(50, 34)] === O.HWX_MASKST, '同面日沒擺上');
    const herb = npc('ss3_herb'); ok(herb && eName(herb) === '？', '名字沒變成「？」：' + (herb && eName(herb)));
    ok(lookOf(herb).hwxMask, '本地人沒戴面具');
    const lou = S.ents.find(e => e.k === 'npc' && btns(e).length >= 0 && talkOpts(e, null, false).some(x => x.act === 'ss3_bone'));
    if (lou) ok(talkOpts(lou, null, false).find(x => x.act === 'ss3_bone').dis, '同面日還能動刀');
    const bath = npc('ss3_bath'), soak = bath && talkOpts(bath, null, false).find(x => x.act === 'ss3_soak'); if (soak) ok(!soak.dis && /免錢/.test(soak.extra), '藥浴沒免錢');
    out.bone = !!lou; out.soak = !!soak;
    const g3 = P.gold; say(npc('hwx_tmask'), 'hwx_mask'); ok(P.gold === g3 - 12 && countItem('hwx_mask') === 1, '面具買不到');
    useItem(P.inv.findIndex(i => i.id === 'hwx_mask')); ok(hwxS().mask === 1 && plook().hwxMask, '面具戴不上');
    // 認人
    say(npc('hwx_task'), 'hwx_tmtake'); ok(countItem('hwx_tmgift') === 1, '布包沒拿到'); const want = hwxTmT().id, other = HWX_TMT.find(x => x.id !== want).id;
    ok(btns(npc(other)).some(x => x.act === 'hwx_tmtry'), '認人沒有按鈕');
    say(npc(other), 'hwx_tmtry'); ok(countItem('hwx_tmgift') === 1 && hwxFx().tm.wrong === 1, '認錯了還交出去');
    const g4 = P.gold; say(npc(want), 'hwx_tmtry'); ok(!countItem('hwx_tmgift') && P.gold === g4 + 15 && hwxFx().tm.done, '認對了沒交出去');
    go('sanshen', 52, 35, at(3, 2, 10)); ok(!flOn('hwx_same') && eName(npc('ss3_herb')) !== '？', '同面日過了名字沒換回來');
    // ---------- 各地的節：說明、年曆 ----------
    const hp = helpPages().find(x => x[0] === '各地的節'); ok(hp, '沒有各地的節');   // 那一頁在主線已滿，三個節不加行（見回報）
    ok(['hwx_feiche', 'hwx_lamp', 'hwx_same'].every(id => FL_IDS.includes(id) && UD_AT[id] && UD_DO[id]), '節沒登記全');
    // ---------- 機關鬥 ----------
    go('qigong', 62, 58, at(0, 4, 15)); ok(!hwxBoutOn() && !npc('hwx_bhost'), '不是第五日不該有機關鬥');
    go('qigong', 62, 58, at(0, 5, 15)); ok(hwxBoutOn() && npc('hwx_bhost') && OB[K(63, 57)] === O.HWX_ARENA, '第五日機關鬥沒擺上');
    // 押注
    hwxBoutPanel(); const g5 = P.gold; PANEL.on.bet.call(PANEL); ok(hwxBt().bet && /贏了/.test(hwxBt().betRes) && (P.gold === g5 - 10 || P.gold === g5 + 10), '押注不對 ' + (P.gold - g5));
    // 自己組：照相剋挑最好的零件對第一個對手 → 這一場一定贏
    const card = hwxBoutCard(), o0 = card[0].p, beat = (k) => HWX_BEAT[k].indexOf(o0[k]);
    addItem('qg_gear', 6); addItem('qg_spring', 2);
    PANEL.on.p.call(PANEL, 'leg,' + beat('leg')); PANEL.on.p.call(PANEL, 'arm,' + beat('arm')); PANEL.on.p.call(PANEL, 'core,' + beat('core')); PANEL.on.build.call(PANEL);
    ok(hwxBt().mine && hwxEdge(hwxBt().mine.p, o0) === 3, '機關獸沒組起來');
    PANEL.on.fight.call(PANEL, 'atk'); if (!hwxBt().fight.end) PANEL.on.half.call(PANEL, 'atk');
    ok(hwxBt().fight.end && !hwxBt().fight.lose && hwxBt().won === 1, '相剋全佔還輸了 ' + JSON.stringify(hwxBt().fight.log));
    out.fight = hwxBt().fight.log.slice(-2);
    // 把剩下的打完（不管輸贏）：收工有錢
    let guard = 0; while (!hwxBt().done && guard++ < 10) { const B = hwxBt(); if (B.fight && B.fight.end) PANEL.on.next.call(PANEL); else if (!B.fight) PANEL.on.fight.call(PANEL, 'def'); else PANEL.on.half.call(PANEL, 'def'); }
    ok(hwxBt().done, '機關鬥打不完'); out.won = hwxBt().won; closePanel();
    // 輸的那條：下一旬，挑最差的零件
    go('qigong', 62, 58, at(0, 15, 15)); ok(hwxBoutOn() && !hwxBt().mine && !hwxBt().done, '下一旬機關鬥沒重來');
    hwxBoutPanel(); const c2 = hwxBoutCard()[0].p, lose = (k) => HWX_BEAT[k][c2[k]];
    PANEL.on.p.call(PANEL, 'leg,' + lose('leg')); PANEL.on.p.call(PANEL, 'arm,' + lose('arm')); PANEL.on.p.call(PANEL, 'core,' + lose('core')); PANEL.on.build.call(PANEL);
    PANEL.on.fight.call(PANEL, 'def'); if (!hwxBt().fight.end) PANEL.on.half.call(PANEL, 'def');
    ok(hwxBt().fight.lose, '被全剋還贏了'); const g6 = P.gold; PANEL.on.next.call(PANEL); ok(hwxBt().done === 'lose' && P.gold === g6, '輸了不該拿錢'); closePanel();
    go('qigong', 62, 58, at(0, 15, 19)); ok(!npc('hwx_bhost'), '機關鬥散了主事還在');
    save();
    return { fail, out };
  });
  console.log(JSON.stringify(r.out)); console.log('ERRS', JSON.stringify(errs.slice(0, 8)));
  const fail = r.fail.concat(errs); console.log(fail.length ? 'FAIL ' + JSON.stringify(fail, null, 1) : 'hwx2 ok'); await b.close(); process.exit(fail.length ? 1 : 0);
})();
