// V2-UD 東山的節與活動：輪值神祭（日子輪著、燈籠籤筒擺在當月的廟、司祭備供與庇佑、抽籤的話是真的、內龕只那天開、十二位備齊得玉、
// 那天廟算有人管）；萬神大會（秋 9 日三天、燈、香客、點燈自己／替人、掛單三件、喝粥、辯神、幫抬燈油）；曬經（下雨順延、搬書、挑蛀書、讀禁書）；
// 鬥茶（每旬末、對手、贏輸、好水好炭、茶名、小遊戲按得動）；說明頁與日曆；存讀檔；截圖（DSX_SHOT）；沒有頁面錯誤
const { chromium } = require('playwright');
const url = 'file://' + require('path').resolve(__dirname, '../index.html');
const SHOT = process.env.DSX_SHOT;
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
  await p.addInitScript(() => { window.ACT_FAST = true; window.NO_TUT = 1; });
  const errs = [];
  p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  p.on('pageerror', e => errs.push('PAGEERR ' + e.message));
  await p.goto(url); await p.waitForTimeout(500);
  const fail = [], out = {};
  const shot = async (name, js) => { if (!SHOT) return; try { const v = await p.evaluate(js || (() => 0)); if (v !== undefined) console.log('shot', name, JSON.stringify(v)); } catch (e) { fail.push('截圖 ' + name + ' 擺不好：' + e.message.split('\n')[0]); return; }
    await p.evaluate(() => { closePanel(); headClose(); UI.refresh(); }); await p.waitForTimeout(900); await p.evaluate(() => { const b = document.getElementById('facban'); if (b) b.innerHTML = ''; }); await p.screenshot({ path: `${SHOT}/${name}.png` }); };
  const run = async (fn, arg) => { let r; try { r = await p.evaluate(fn, arg); } catch (e) { fail.push('丟錯 ' + e.message.split('\n').slice(0, 4).join(' | ')); return {}; } fail.push(...r.fail); Object.assign(out, r.out || {}); return r; };
  await p.evaluate(() => {
    closePanel();
    window.T = {
      day(s, d, h, y) { S.t = ((y || 1) * SHL_DATA.TIME.YEAR_DAYS + s * SHL_DATA.TIME.SEASON_DAYS + d - 1) * 1440 + h * 60; SHL_TIME._force({ wx: 'clear' }); },
      rest() { P.fat = 0; P.sat = 80; P.thirst = 0; P.hp = maxHp(); P.cold = 0; },
      opt(re) { const h = HEAD; if (!h || !h.opts) return false; const o = h.opts.find(x => re.test(x.label)); headClose(); if (!o) return false; o.fn(); return true; },
      npc(id) { return S.ents.find(e => e.def === id && !e.dead); },
      near(e) { const q = freeNear(e.x, e.y); P.x = q[0]; P.y = q[1]; },
      talk(id, act, arg) { const e = T.npc(id); if (!e) return [false, 'no ' + id]; T.near(e); interactPanel(e); const H = HEAD && HEAD.on && HEAD.on[act]; if (H) H.call(HEAD, arg); const l = HEAD && HEAD.line; headClose(); return [!!H, l]; },
      opts(id) { const e = T.npc(id); return e ? [].concat(...WK_TALK.map(f => f(e) || [])) : []; },
      sync() { festSync(); npcSync(); },
      said() { return SAYS.map(s => s.el.textContent).join('|'); }
    };
    T.rest(); P.gold = 800;
  });

  // 1. 輪值神祭
  await run(() => {
    const fail = [], out = {}, ok = (c, m) => { if (!c) fail.push(m); };
    T.day(0, 3, 10); ok(JSON.stringify(FLX.dsx_lunzhi.at) === '[0,5]', '春 3 日下一個輪值不是春 5 日 ' + FLX.dsx_lunzhi.at);
    T.day(0, 16, 10); ok(JSON.stringify(FLX.dsx_lunzhi.at) === '[0,25]', '春 16 日下一個輪值不是春 25 日');
    T.day(0, 26, 10); ok(JSON.stringify(FLX.dsx_lunzhi.at) === '[1,5]', '春 26 日下一個輪值不是夏 5 日');
    T.day(0, 15, 10); ok(flOn('dsx_lunzhi') && lzGod() === 'mao', '春 15 日沒在過輪值神祭或神不是卯');
    gotoMap('miaoqun', 40, 34); T.sync(); T.sync();
    const Tm = lzTemple(); ok(Tm.id === 'kongsang', '卯神的廟不是空桑古廟');
    const deco = FLX.dsx_lunzhi.deco, put = deco.filter(([x, y, o]) => [[x, y], [x, y + 1], [x - 1, y], [x + 1, y], [x, y - 1]].some(([a, b]) => OB[K(a, b)] === o));
    ok(put.length === deco.length, '燈籠、籤筒沒擺齊 ' + put.length + '/' + deco.length);
    ok(T.npc('dsx_sj'), '司祭沒來');
    // 六座廟的內龕都擺得下；只有今天這座開
    ok(Object.keys(LZ_NICHE).length === 6, '內龕不是六座 ' + Object.keys(LZ_NICHE));
    ok(OVAR[LZ_NICHE.kongsang] === 1 && OVAR[LZ_NICHE.dufu] === 0, '內龕開錯了');
    const nk = LZ_NICHE.dufu; ODEF[O.DSX_NICHE].use(nk % MW, (nk / MW) | 0, nk); ok(!countItem('dsx_charm'), '別的廟的內龕也開得了');
    const kk = LZ_NICHE.kongsang; ODEF[O.DSX_NICHE].use(kk % MW, (kk / MW) | 0, kk); ok(countItem('dsx_charm') === 1, '內龕拿不到護符');
    ODEF[O.DSX_NICHE].use(kk % MW, (kk / MW) | 0, kk); ok(countItem('dsx_charm') === 1, '一年拿了兩枚護符');
    // 備供
    const need = lzNeed('mao'); out.need = need; ok(need.length === 3 && new Set(need).size === 3, '備供不是三樣');
    let [had, line] = T.talk('dsx_sj', 'dsx_lzgive'); ok(had && /還少/.test(line), '東西不夠也收了 ' + line);
    for (const id of need) addItem(id, 1);
    [had, line] = T.talk('dsx_sj', 'dsx_lzgive'); ok(dsxS().lz.mao === flYear(S.t) && S.ds.bless && S.ds.bless.br === 'mao', '備供沒記或沒庇佑 ' + line);
    // 抽籤
    addItem('ds_xiang', 1); const lk = K(Tm.x0 + 7, Tm.y0 + 4), lx = OB[lk] === O.DSX_LOTS ? [Tm.x0 + 7, Tm.y0 + 4] : null;
    ODEF[O.DSX_LOTS].use(); ok(T.opt(/抽籤/), '籤筒沒有抽籤');
    out.lot = dsxS().lotT; const L = lzLot(); ok(out.lot && L.includes(out.lot), '籤上的話不是從真的事裡挑的');
    const sdg = sdGodC(sdCycle(), 1); ok(L.some(l => l.includes(dsGodName(sdg)) && l.includes(ITEMS[DSX_LIKE[sdg][0]].n)), '籤沒有神道前殿的神');
    // 這天沒人管的廟也算照管
    ok(dsCared('kongsang') && !dsCared('dufu'), '輪值那天的照管不對');
    // 十二位都備過
    for (const br of DS_BR) dsxS().lz[br] = flYear(S.t); dsxS().lz.mao = 0; for (const id of need) addItem(id, 1); dsSt();
    T.talk('dsx_sj', 'dsx_lzgive'); ok(dsxS().lzAll === 1 && countItem('dsx_jade') === 1, '十二位都備過沒給玉');
    // 用護符：當月的神護三天
    const ci = P.inv.findIndex(it => it.id === 'dsx_charm'); useItem(ci); ok(S.ds.bless.until >= S.t + 3 * 1440 - 1, '護符沒給三天庇佑');
    // 隔天：燈籠收了、內龕關、司祭走
    T.day(0, 16, 10); T.sync(); T.sync(); ok(!flOn('dsx_lunzhi') && !T.npc('dsx_sj') && OVAR[LZ_NICHE.kongsang] === 0, '隔天還在過輪值');
    return { fail, out };
  });
  await shot('fest_lunzhi', () => { T.day(0, 25, 11); gotoMap('miaoqun', 40, 34); T.sync(); T.sync(); const Tm = lzTemple(); P.x = Tm.x0 + 5; P.y = Tm.y0 + 10; for (let i = 0; i < 40; i++) passTime(2, { safe: 1 }); T.sync(); return Tm.n; });

  // 2. 萬神大會
  await run(() => {
    const fail = [], out = {}, ok = (c, m) => { if (!c) fail.push(m); };
    T.day(2, 8, 10); gotoMap('fusang', 74, 44); T.sync(); ok(!flOn('dsx_wanshen'), '秋 8 日就開了萬神大會');
    T.day(2, 10, 10); T.sync(); T.sync(); ok(flOn('dsx_wanshen'), '秋 10 日（第二天）沒在過萬神大會');
    const lamps = OB.filter(o => o === O.DSX_LAMP).length; out.lamps = lamps; ok(lamps >= 12, '燈太少 ' + lamps);
    ok(['dsx_pgn', 'dsx_pgs', 'dsx_pgq', 'dsx_wsz', 'dsx_wsd', 'dsx_wsold'].every(id => T.npc(id)), '香客或知客沒來');
    let [h, l] = T.talk('dsx_pgn', 'dsx_news'); ok(h && l && l.length > 6, '北山香客不說遠方的事');
    // 點燈：自己、替人
    const hp0 = maxHp(); P.x = 77; P.y = 38; ODEF[O.DSX_LAMPRACK].use(); ok(T.opt(/替自己/), '燈架沒有替自己點'); ok(maxHp() === hp0 + DSX_WS.hp, '替自己點燈生命上限沒 +5 ' + hp0 + '/' + maxHp());
    const pg = T.npc('dsx_pgs'); pg.x = 78; pg.y = 39; const a0 = pg.aff || 0; ODEF[O.DSX_LAMPRACK].use(); ok(T.opt(/替南山/), '燈架沒有替人點'); ok((pg.aff || 0) === a0 + DSX_WS.aff, '替人點燈沒加好感');
    // 掛單：施粥、扶老人；喝粥
    const r0 = repOf('wanshen'); T.talk('dsx_wsz', 'dsx_whelp', 'zhou'); T.talk('dsx_wsz', 'dsx_whelp', 'fu');
    ok(repOf('wanshen') === r0 + 2, '掛單兩件沒加萬神教聲望 ' + r0 + '→' + repOf('wanshen'));
    T.talk('dsx_wsz', 'dsx_whelp', 'zhou'); ok(repOf('wanshen') === r0 + 2, '同一天施粥兩次都算');
    P.sat = 40; T.talk('dsx_wsz', 'dsx_wzhou'); ok(P.sat === 40 + DSX_WS.porridge, '大鍋粥沒有飽食');
    // 幫抬燈油（挑油的腳夫在坡上某處歇著）
    T.talk('dsx_wsz', 'dsx_whelp', 'find'); const w = wsS(); ok(w.lost && w.lost[2] === day(), '沒派找人的差事');
    T.sync(); const kid = T.npc('dsx_wslost'); ok(kid && mdist(kid, { x: w.lost[0], y: w.lost[1] }) <= 4, '挑油的腳夫沒在說的地方');
    const r1 = repOf('wanshen'); if (kid) T.talk('dsx_wslost', 'dsx_wfound'); ok(repOf('wanshen') === r1 + 2 && !T.npc('dsx_wslost'), '抬回燈油不對');
    // 辯神：三種結果都可能（不同的年）
    const res = new Set(); for (let y = 0; y < 30 && res.size < 3; y++) res.add(Math.floor(wr('dsx:deb:ren', y, 0) * 3)); ok(res.size === 3, '辯神只會一種結果');
    const r2 = repOf('wanshen'); T.talk('dsx_wsd', 'dsx_wdeb', 0); ok(wsS().deb === flYear(S.t), '辯神沒記');
    T.talk('dsx_wsd', 'dsx_wdeb', 1); out.deb = repOf('wanshen') - r2;
    // 過了三天收攤
    T.day(2, 12, 10); T.sync(); T.sync(); ok(!flOn('dsx_wanshen') && !OB.includes(O.DSX_LAMP) && !T.npc('dsx_pgn'), '萬神大會過了還在');
    return { fail, out };
  });
  await shot('fest_wanshen', () => { T.day(2, 9, 19); gotoMap('fusang', 74, 44); T.sync(); T.sync(); P.x = 74; P.y = 43; for (let i = 0; i < 60; i++) passTime(2, { safe: 1 }); T.sync(); });

  // 3. 曬經
  await run(() => {
    const fail = [], out = {}, ok = (c, m) => { if (!c) fail.push(m); };
    const Y = SHL_DATA.TIME.YEAR_DAYS, Sd = SHL_DATA.TIME.SEASON_DAYS; SHL_TIME._force({});
    // 順延：找一年夏 6 日下雨的，日子要往後挪到第一個不下雨的
    let yy = -1; for (let y = 1; y < 40 && yy < 0; y++) if (sjWet((y * Y + Sd + 5) * 1440 + 720)) yy = y;
    ok(yy > 0, '四十年裡夏 6 日都沒下雨（測不了順延）');
    if (yy > 0) { S.t = (yy * Y + Sd + 5) * 1440 + 600; SHL_TIME._force({ wx: 'clear' }); const at = FLX.dsx_shaijing.at; SHL_TIME._force({}); out.post = [yy, at]; ok(at[0] === 1 && at[1] > 6, '下雨沒順延 ' + at);
      for (let d = 6; d < at[1]; d++) ok(sjWet((yy * Y + Sd + d - 1) * 1440 + 720), '順延跳過了不下雨的日子 ' + d);
      ok(at[1] === 30 || !sjWet((yy * Y + Sd + at[1] - 1) * 1440 + 720), '曬經那天在下雨'); }
    const at = sjAt(S.t); S.t = (flYear(S.t) * Y + Sd + at[1] - 1) * 1440 + 600; SHL_TIME._force({ wx: 'clear' });
    gotoMap('zhendong', 44, 28); T.sync(); T.sync(); ok(flOn('dsx_shaijing'), '曬經那天沒在過');
    ok(OB.filter(o => o === O.DSX_BOOKS).length >= 6 && OB.includes(O.DSX_BOOKCART), '書沒攤開或沒書車');
    ok(T.npc('dsx_sjm'), '書吏沒來');
    ok((T.opts('dsx_sjm').find(o => o.act === 'dsx_sjworm') || {}).dis, '書沒搬就能挑蛀書');
    const ck = OB.indexOf(O.DSX_BOOKCART); for (let i = 0; i < 3; i++) ODEF[O.DSX_BOOKCART].use(ck % MW, (ck / MW) | 0, ck);
    ok(sjS().carry === 3, '搬書沒算 ' + sjS().carry);
    // 挑蛀書：真的開面板挑三本
    T.talk('dsx_sjm', 'dsx_sjworm'); ok(PANEL && PANEL.dsxWorm, '挑蛀書沒開面板');
    if (PANEL && PANEL.dsxWorm) { for (const i of SJ_G.bad) PANEL.on.p.call(PANEL, i); closePanel(); }
    ok(sjS().worm === 1, '挑對了沒算');
    const bk0 = P.inv.filter(it => ITEMS[it.id].t === 'book').length; T.talk('dsx_sjm', 'dsx_sjread', 'page');
    ok(P.inv.filter(it => ITEMS[it.id].t === 'book').length === bk0 + 1, '讀禁書沒得技能書');
    T.talk('dsx_sjm', 'dsx_sjread', 'map'); ok(!countItem('dsx_oldmap'), '一年讀了兩本');
    // 舊地圖（另給一張試用）
    addItem('dsx_oldmap', 1); useItem(P.inv.findIndex(it => it.id === 'dsx_oldmap')); ok(S.codex.includes('c_dsx_shuifu'), '舊地圖沒標出水府');
    return { fail, out };
  });
  await shot('fest_shaijing', () => { const at = sjAt(S.t); S.t = (flYear(S.t) * SHL_DATA.TIME.YEAR_DAYS + SHL_DATA.TIME.SEASON_DAYS + at[1] - 1) * 1440 + 660; SHL_TIME._force({ wx: 'clear' }); T.sync(); T.sync(); P.x = 45; P.y = 28; for (let i = 0; i < 40; i++) passTime(2, { safe: 1 }); T.sync(); });

  // 4. 鬥茶
  await run(() => {
    const fail = [], out = {}, ok = (c, m) => { if (!c) fail.push(m); };
    T.day(1, 19, 14); gotoMap('zhendong', 10, 34); T.sync(); ok(!teaOn() && !T.npc('dsx_tj'), '不是旬末也在鬥茶');
    T.day(1, 20, 10); T.sync(); ok(!teaOn(), '旬末上午就在鬥茶');
    T.day(1, 20, 14); T.sync(); ok(teaOn() && T.npc('dsx_tj') && teaWho().every(id => T.npc(id)), '旬末午後茶客、評茶的沒來');
    ok(OB[K(...DSX_TEA.table)] === O.DSX_TEATABLE, '茶棚沒有鬥茶桌');
    // 沒帶茶葉不能下場
    while (countItem('zd_cha')) takeItems('zd_cha', 1); teaPlay(); ok(teaS().d !== day(), '沒帶茶也下場了');
    // 輸：每段 0 分
    addItem('zd_cha', 3); window.DSX_FORCE = { tea: [0, 0, 0] }; const r0 = teaS().win; teaPlay(); ok(teaS().d === day() && teaS().win === r0 && !countItem('dsx_tuancha'), '零分還贏了');
    teaPlay(); ok(countItem('zd_cha') === 2, '一天鬥了兩回');
    // 贏：滿分＋好水好炭
    T.day(1, 30, 14); T.sync(); window.DSX_FORCE = { tea: [3, 3, 3] }; addItem('fl_water', 1); T.talk('zd_tea', 'dsx_tan'); ok(countItem('dsx_tan') === 1, '買不到細炭');
    const foes = teaFoe(), r = teaJudge([3, 3, 3]); out.tea = [r, foes]; ok(r.win && r.me === 11 && countItem('dsx_tuancha') === 1, '滿分加好水好炭沒贏 ' + JSON.stringify(r));
    ok(!countItem('fl_water') && !countItem('dsx_tan'), '好水好炭沒用掉');
    teaS().win = 6; ok(teaRank() === '茶仙', '茶名沒往上走');
    const f0 = 60; P.fat = f0; useItem(P.inv.findIndex(it => it.id === 'dsx_tuancha')); out.fat = P.fat; ok(P.fat <= f0 - 39, '好茶沒解乏 ' + P.fat);
    window.DSX_FORCE = null;
    // 小遊戲真的按：開面板、按三次空白鍵會出結果
    T.day(2, 10, 14); T.sync(); teaS().d = -1; teaPlay(); ok(PANEL && PANEL.dsxTea, '鬥茶沒開面板');
    if (PANEL && PANEL.dsxTea) { PANEL.on.go.call(PANEL); ok(MGAME && MGAME.k === 'dsx_tea', '小遊戲沒開始'); if (MGAME) { for (let i = 0; i < 3; i++) mgameKey('Space'); out.mg = MGAME.pts; ok(MGAME.res && MGAME.pts.length === 3, '按三下沒出結果'); } }
    return { fail, out };
  });
  await p.waitForTimeout(1500);
  await run(() => { const fail = []; if (PANEL) fail.push('鬥茶結果後面板沒收'); if (teaS().d !== day()) fail.push('真的玩完沒記下這一旬'); return { fail }; });
  await shot('act_tea', () => { T.day(2, 20, 15); T.sync(); P.x = 11; P.y = 34; });
  if (SHOT) { await p.evaluate(() => { teaS().d = -1; addItem('zd_cha', 1); teaPlay(); PANEL.on.go.call(PANEL); renderPanel(); }); await p.waitForTimeout(1200); await p.keyboard.press('Space'); await p.waitForTimeout(500); await p.screenshot({ path: `${SHOT}/act_tea_game.png` }); }
  await p.evaluate(() => { mgameStop(); closePanel(); });

  // 5. 說明頁、日曆、存讀檔
  await run(() => {
    const fail = [], ok = (c, m) => { if (!c) fail.push(m); };
    const txt = JSON.stringify(helpPages()); ok(['輪值神祭', '萬神大會', '曬經', '鬥茶'].every(w => txt.includes(w)), '說明頁沒寫齊');
    ok(FEST_EXTRA.some(f => f.id === 'dsx_wanshen') && UD_AT.dsx_shaijing, '日曆沒登記');
    T.day(2, 7, 10); gotoMap('fusang', 74, 44); const s = udSoon(); ok(s && s.id === 'dsx_wanshen' && s.k === 2, '萬神大會前兩天日期卡沒提示 ' + JSON.stringify(s));
    save(); return { fail };
  });
  await p.reload(); await p.waitForTimeout(500);
  const r2 = await p.evaluate(() => { closePanel(); const okk = loadState(localStorage.getItem(SAVE_KEY)); return { okk, lzAll: S.dsx && S.dsx.lzAll, jade: countItem('dsx_jade'), win: S.dsx && S.dsx.tea && S.dsx.tea.win }; });
  if (!(r2.okk && r2.lzAll === 1 && r2.jade === 1 && r2.win >= 6)) fail.push('讀檔後不對 ' + JSON.stringify(r2));
  console.log(JSON.stringify(out));
  console.log('ERRS', JSON.stringify(errs.slice(0, 8)));
  const all = fail.concat(errs);
  console.log(all.length ? 'FAIL ' + JSON.stringify(all, null, 1) : 'dsx_fest ok');
  await b.close();
  process.exit(all.length ? 1 : 0);
})();
