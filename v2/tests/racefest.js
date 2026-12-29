// V2-R2a 三族的祭典（race_fest.js）：逐日祭、乘黃祭、歸羽節。每節：日子到了才有、節前備料、擺設與人到、站位不疊格不堵門、時段會換、玩家參加一次拿到好處且當年不重複、
// 是那一族時不一樣、節後擺設留三天再收乾淨、外地同族人掛東西、平日不多做事、舊存檔沒有 S.wn 也照跑；沒有頁面錯誤。
const { chromium } = require('playwright');
const url = 'file://' + require('path').resolve(__dirname, '../index.html');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
  await p.addInitScript(() => { window.ACT_FAST = true; window.NO_TUT = 1; });
  const errs = []; p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); }); p.on('pageerror', e => errs.push('PAGEERR ' + e.message));
  await p.goto(url); await p.waitForTimeout(500);
  const r = await p.evaluate(async () => {
    closePanel(); const fail = [], out = {}, ok = (c, m) => { if (!c) fail.push(m); };
    let wx = 'clear'; SHL_TIME.weatherHere = () => wx;
    const T = (s, d, m) => { S.t = (s * 30 + d - 1) * 1440 + m; }, cnt = (o) => OB.filter(x => x === o).length, ent = (id) => S.ents.find(e => e.def === id && !e.dead);
    const guard = (n, f) => { try { f(); } catch (e) { fail.push(n + ' 丟錯：' + e.message + ' ' + (e.stack || '').split('\n')[1]); closePanel(); headClose(); } };
    const heal = () => { P.hp = maxHp(); P.fat = 0; P.sat = 90; P.cold = 0; }, tick = (n) => { for (let i = 0; i < (n || 1); i++) passTime(2, { safe: 1 }); };
    const at = (map, s, d, m, x, y) => { T(s, d, m); S.pw && S.pw.list.splice(0, S.pw.list.length, ...S.pw.list.filter(e => e.ps === 'follow')); gotoMap(map, x, y); for (const e of S.ents) e._wn = 0; WNR_PL.key = ''; festSync(); tick(2); festSync(); tick(1); heal(); };
    const spot = (tag) => { const w = wnrNow(), sp = wnrSpots(w), seen = new Set(); let here = 0;
      for (const e of S.ents) { if (e.dead || e.k === 'mon') continue; const k = K(e.x, e.y); ok(!seen.has(k), `${tag} 疊格 ${e.def} ${e.x},${e.y}`); seen.add(k); }
      for (const [id, q] of sp) { const e = ent(id); if (e && mdist(e, { x: q[0], y: q[1] }) <= 2) here++; ok(!DIRS.some(([a, c]) => OB[K(q[0] + a, q[1] + c)] === O.DOOR), `${tag} ${id} 站在門口`); ok(q[3] || !OB[K(q[0], q[1])] || passable(q[0], q[1]), `${tag} ${id} 站在擺設上`); }
      out[tag] = [sp.size, here]; return here; };
    const opt = (id, act) => { const e = ent(id); return e && talkOpts(e).find(o => o.act === act); };
    const press = (id, act) => { const e = ent(id), me = { line: '' }; WK_ON[act].call(Object.assign(e, { line: '' }), e); return e.line || me.line; };
    const pick1 = (re) => { const o = HEAD && HEAD.opts.find(x => re.test(x.label)); if (!o) { fail.push('沒有選項 ' + re + (HEAD ? '：' + HEAD.opts.map(x => x.label) : '（沒開）')); return; } headClose(); o.fn(); };
    const bump = (o, re) => { const k = OB.indexOf(o); ODEF[o].use(k % MW, k / MW | 0, k); if (re) pick1(re); };
    P.gold = 1000; heal(); P.race = 'human'; REVT_CFG.p = -1; _rvC.clear();

    // 零、登記
    for (const id of WNR_IDS) ok(FL_IDS.includes(id) && FLX[id].days === 2 && FL_STR.today[id] && FL_STR.eve[id] && FL_STR.talk[id].length > 1 && UD_AT[id] && UD_DO[id] && YXX_RF[id], id + ' 沒登記齊');
    for (const id of Object.keys(FL_NPC)) if (/^wn_/.test(id)) ok(DEF[id].n.length <= 5, '名字超過五字 ' + DEF[id].n);
    for (const id of ['wn_paizi', 'wn_rou', 'wn_bingguo', 'wn_xiaozhang', 'wn_caisheng', 'wn_maibing', 'wn_yushan', 'wn_yubi', 'wn_yushi']) ok(ITEMS[id] && ICON_FIX[id], '物品或圖示沒有 ' + id);
    ok(!S.wn, '還沒參加就建了 S.wn');

    // 一、逐日祭
    guard('逐日祭', () => {
    at('hanyuan', 1, 17, 600, 95, 65); ok(!wnrNow() && !ent('wn_za0') && !cnt(O.WNR_PREP) && !cnt(O.WNR_DRUM), '節前三天就有東西');
    at('hanyuan', 1, 19, 600, 95, 65); ok(cnt(O.WNR_PREP) === 2 && !cnt(O.WNR_DRUM) && !ent('wn_za0'), '節前一天沒備料，或人先到了');
    at('hanyuan', 1, 20, 300, 95, 65); ok(cnt(O.WNR_DRUM) === 1 && cnt(O.WNR_SUNST) === 1 && cnt(O.WNR_WATER) === 3 && cnt(O.WNR_STALL) === 1, '逐日祭的擺設不齊'); ok(spot('迎日') >= 15, '迎日的人太少');
    ok(LIGHTS.filter(l => l.o === O.WNR_LAMP).length >= 4, '夜裡沒有燈');
    { const f0 = P.fat = 50; ok(opt('wn_za0', 'wn_dawn'), '迎日沒有選項'); press('wn_za0', 'wn_dawn'); ok(P.fat < f0, '迎日沒有解乏'); ok(/站過/.test(press('wn_za0', 'wn_dawn')), '迎日一天可以站兩次'); P.race = 'kuafu'; ok(/敲/.test(opt('wn_za0', 'wn_dawn').label), '夸父沒有敲鼓的選項'); P.race = 'human'; }
    at('hanyuan', 1, 20, 500, 77, 66); spot('逐日跑'); { const a = WNR_RUNNERS.map(id => ent(id).x); tick(6); const c = WNR_RUNNERS.map(id => ent(id).x); ok(a.some((x, i) => x !== c[i]), '跑的人沒在動'); }
    // 真的跑一趟：三桶水都喝
    const run = (skip) => { press('wn_za0', 'wn_run'); ok(wnrRun(), '報名了沒開跑'); let n = 0; const go = (x, y) => { while ((P.x !== x || P.y !== y) && n++ < 400 && wnrRun()) { const q = findPath(P, P.x, P.y, x, y, 20000); if (!q || !q.length) break; const k = q[q.length - 1], dx = k % MW - P.x, dy = (k / MW | 0) - P.y, o = entAt(P.x + dx, P.y + dy); if (o) { const f = nsaNearFree(o.x, o.y + 3); o.x = f[0]; o.y = f[1]; } headClose(); tryMove(dx, dy); } };
      for (const i of [0, 1, 2]) { const [x, y] = WNR_WATERS[i]; if (skip) { go(x + 1, 65); continue; } go(x, y === 63 ? 64 : 65); ODEF[O.WNR_WATER].use(x, y, K(x, y)); }
      go(106, 64); tick(); go(77, 65); tick(); if (wnrRun()) { go(76, 65); tick(); } };
    P.x = 77; P.y = 65; WNR_C.t = -1; const g0 = P.gold; run(0); const R1 = wnrRec('run'); out.run = [R1.t, R1.rank, R1.miss, WNR.RUN.base.map((_, i) => wnrRunT(i))]; ok(R1.done && R1.miss === 0 && R1.t < 110, '喝了三桶水沒跑完 ' + JSON.stringify(R1));
    ok(R1.rank > 3 || (P.gold > g0 && countItem('wn_paizi') === 1), '前三名沒有賞'); ok(/跑過/.test(press('wn_za0', 'wn_run')) && !wnrRun(), '一年可以跑兩次');
    const w0 = S.wn; S.wn = undefined; S.fl.did = {}; at('hanyuan', 1, 20, 500, 77, 65); run(1); out.dry = wnrRec('run'); ok(out.dry.done && out.dry.miss === 3 && out.dry.t > R1.t, '不喝水沒有比較慢 ' + JSON.stringify(out.dry)); S.wn = w0;
    // 杖林
    at('hanyuan', 1, 20, 800, 82, 72); ok(cnt(O.WNR_ZHANG) >= 1 && cnt(O.WNR_ZHANG) < 6, '剛開始就插滿了'); at('hanyuan', 1, 20, 1060, 82, 72); ok(cnt(O.WNR_ZHANG) >= 9, '杖林沒長出來 ' + cnt(O.WNR_ZHANG)); spot('杖林');
    { const c0 = carryCap(), g = P.gold; takeItems('wood', countItem('wood')); bump(O.WNR_ZHANG, /力氣/); ok(carryCap() === c0 + 6 && P.gold === g - 8, '許了力氣沒有多背 ' + [c0, carryCap(), g, P.gold]); headClose(); bump(O.WNR_ZHANG); ok(!HEAD || !HEAD.opts || HEAD.info, '一年可以插兩根'); headClose();
      ok(/節福/.test(stirTags()) && /力氣/.test(TIPS.wnfx().now), '狀態列沒有節福'); const u = S.t; S.t += 121 * 1440; ok(carryCap() === c0 && !/節福/.test(stirTags()), '過了一年還有祝福'); S.t = u;
      P.race = 'kuafu'; const c1 = carryCap(); S.wn.z = undefined; addItem('wood', 1); bump(O.WNR_ZHANG, /力氣/); ok(S.wn.z.kin === 1 && !countItem('wood'), '夸父的願沒有多一點，或沒用木料'); S.wn.z.k = 'han'; P.race = 'human'; }
    at('hanyuan', 1, 21, 1090, 98, 64); ok(cnt(O.WNR_POT) === 3 && spot('大鍋宴') >= 14, '大鍋宴沒開'); P.sat = 20; bump(O.WNR_POT); ok(P.sat === 100, '喝了湯沒有飽 ' + P.sat); P.sat = 20; bump(O.WNR_POT); ok(P.sat < 40, '可以喝兩碗'); headClose();
    at('hanyuan', 1, 23, 600, 95, 65); ok(cnt(O.WNR_ZHANG) === 12 && !cnt(O.WNR_POT) && !cnt(O.WNR_DRUM) && !ent('wn_za0'), '節後杖林沒留，或人沒散 ' + cnt(O.WNR_ZHANG));
    at('hanyuan', 1, 26, 600, 95, 65); ok(!OB.some(o => o >= O.WNR_DRUM && o <= O.WNR_PREP), '節後沒收乾淨');
    });

    // 二、乘黃祭
    guard('乘黃祭', () => {
    at('xibei', 0, 24, 600, 76, 62); ok(cnt(O.WNR_PREP) >= 1 && !cnt(O.WNR_TUB), '乘黃祭前一天沒備料');
    at('xibei', 0, 25, 520, 76, 62); ok(cnt(O.WNR_TUB) === 4 && ent('wn_hb0') && ent('wn_hb0').k === 'ani' && ent('wn_hb4'), '牲口或小轎沒來'); ok(spot('洗獸') >= 18, '洗獸的人太少');
    at('xibei', 0, 25, 805, 80, 61); const RT = wnrRoute(); out.route = RT.length; ok(RT.length > 70 && RT.length < 140, '巡行的路 ' + RT.length); ok(RT.every(([x, y]) => passable(x, y)), '巡行的路有走不過的格');
    const tail = () => { const q = wnrTail(wnrM()); P.x = q[0]; P.y = q[1]; };
    tail(); tick(); ok(S.wn.p && S.wn.p.st === '', '沒帶牲口也排進去了'); const pet = pwAdd('dog', { ps: 'follow' }) || pwCur(); ok(pwCur(), '測試的狗沒有來'); pwCur().xp = 0; window.WNR_ROLL = 0; let bk = 0, n = 0;
    while (wnrM() < 1040 && n++ < 200 && (S.wn.p.st === '' || S.wn.p.st === 'on')) { tail(); if (HEAD && HEAD.title && /不肯走/.test(HEAD.title)) { bk++; pick1(/順順/); } else tick(); if (S.wn.p.st === 'on' && n === 12) { spot('巡行'); const h = ent('wn_ha0'), z = ent('wn_hb3'); ok(mdist(h, z) >= 6, '隊伍沒拉開'); } }
    out.par = [S.wn.p, bk, n]; ok(S.wn.p.st === 'done' && bk === 2, '跟完巡行：狀態 ' + S.wn.p.st + '、鬧脾氣 ' + bk); ok(wnrFx('c') && countItem('wn_caisheng') === 1, '沒有得到彩繩');
    { const e = pwCur(), x = e.xp; pwXp(e, 10); ok(Math.abs(e.xp - x - 12) < .01, '彩繩沒讓親近變快 ' + (e.xp - x)); }
    { S.wn.p = undefined; at('xibei', 0, 25, 815, 80, 61); tail(); tick(); ok(S.wn.p && S.wn.p.st === 'on', '第二次排不進'); P.x = 60; P.y = 52; for (let i = 0; i < 8; i++) tick(); ok(S.wn.p.st === 'out', '離隊很遠沒有退出'); headClose(); }
    { S.wn.p = S.wn.c = undefined; const lst = S.pw.list; S.pw.list = []; S.mount = { own: 1, n: '小紅', map: 'xibei', x: 80, y: 61, d: 3, ride: 1, tie: 0, since: S.t, lost: null, acc: 0, xr: xrNew('horse', '小紅') }; mountSync(); at('xibei', 0, 25, 815, 80, 61); tail(); tick(); const B = wnrMine(); ok(B && B.k === 'mt' && S.wn.p && S.wn.p.st === 'on', '騎馬排不進隊伍');
      S.wn.p.n = 0; for (let i = 0; i < 160 && S.wn.p.st === 'on'; i++) { tail(); tick(); } ok(S.wn.p.st === 'done' && S.wn.c && S.wn.c.k === 'mt', '騎馬走不完巡行 ' + S.wn.p.st); const X = xrCur(), q = X.q; X.q = 10; xrBond(X, 5); ok(Math.abs(X.q - 16) < .01, '坐騎的彩繩沒有用 ' + X.q); X.q = q; S.mount = { own: 0 }; mountSync(); S.pw.list = lst; }
    at('xibei', 0, 26, 560, 74, 61); ok(spot('喚獸會') >= 18, '喚獸會的人太少'); ok(opt('wn_ha0', 'wn_call'), '沒有喚獸會的選項'); { const g = P.gold; press('wn_ha0', 'wn_call'); ok(PANEL, '喚獸會沒開面板'); for (let i = 0; i < 3; i++) PANEL.key('Digit1'); ok(/步/.test(document.querySelector('.panel, #panel, .wncv') ? document.body.innerText : ''), '沒有名次表'); closePanel(); ok(wnrRec('h').rank === 1 && P.gold === g + 30 && countItem('xm_quan') === 1 && cupCall() === '喚獸手', '喚獸會第一名沒有獎 ' + JSON.stringify(wnrRec('h'))); ok(/喚過/.test(press('wn_ha0', 'wn_call')), '一年可以喚兩次'); }
    window.WNR_ROLL = undefined; ok(wnrCallP({ aff: 1 }, 'hay', 'bag') > wnrCallP({ aff: 0 }, 'hay', 'bag') && wnrCallP({ aff: 0 }, 'hay', 'bag') > wnrCallP({ aff: 0 }, 'hay', 'name'), '親近與法子沒有差別');
    at('xibei', 0, 26, 1030, 80, 61); ok(!wnrWild(), '還沒放歸就有野馬'); press('wn_ha0', 'wn_free'); at('xibei', 0, 26, 1120, 80, 61); ok(!ent('wn_hb0') && ent('wn_hb1'), '放歸的馬還在村裡'); ok(wnrWild() && ZQ_CATCH.wn_ma.ph.length === 3, '放歸後沒有彩繩野馬');
    at('xibei', 1, 28, 600, 80, 61); ok(!wnrWild(), '過了一季野馬還在'); at('xibei', 0, 28, 600, 80, 61); ok(cnt(O.WNR_FLAG) === 2 && !cnt(O.WNR_TUB), '節後彩旗沒留'); at('xibei', 1, 2, 600, 80, 61); ok(!OB.some(o => o >= O.WNR_DRUM && o <= O.WNR_PREP), '乘黃祭沒收乾淨');
    });

    // 三、歸羽節
    guard('歸羽節', () => {
    at('heishui', 2, 5, 450, 74, 60); ok(!cnt(O.WNR_BOAT) && !ent('wn_ya0') && ent('wn_ya7'), '船還沒到人就在了'); at('heishui', 2, 5, 500, 74, 60); ok(cnt(O.WNR_BOAT) === 1 && ent('wn_ya0') && cnt(O.WNR_PILE) === 10, '船沒到或木樁沒立'); ok(spot('船到') >= 10, '羽民太少');
    at('heishui', 2, 5, 700, 68, 57); spot('羽衣市'); at('heishui', 2, 5, 1070, 74, 60); spot('放羽'); { const f0 = Object.keys(FERRY_STOPS).map(s => ferryLeg('hs', s)).find(Boolean); bump(O.WNR_TAI, /平安/); const f1 = Object.keys(FERRY_STOPS).map(s => ferryLeg('hs', s)).find(Boolean); out.ferry = [f0 && f0.fare, f1 && f1.fare]; ok(!f0 || f1.fare < f0.fare, '船資沒便宜'); ok(WNR_FLY.length > 5, '羽毛沒飛');
      const m = PRICE_MULTS.filter(f => /wnr/.test(f.toString())).reduce((a, f) => a * f({ def: 'hs2_yu' }), 1); ok(m === WNR.YU.shop, '羽民的攤沒便宜'); }
    at('heishui', 2, 6, 560, 67, 66); spot('踏竿'); { const go = (yes) => { window.WNR_ROLL = yes ? 0 : 1; P.x = 67; P.y = 66; ODEF[O.WNR_PILE].use(67, 67, K(67, 67)); pick1(/踏上去/); };
      go(0); ok(!WNR_TG && passable(P.x, P.y) && P.el && P.el.wet, '落水沒有拉上來或沒濕'); go(1); ok(WNR_TG && P.y === 67, '沒踏上第一根'); for (let i = 0; i < 9; i++) tryMove(1, 0); ok(WNR_TG && P.x === 76, '沒走到最後一根 ' + P.x); const k = WNR_TG.n; waitTurn(); ok(WNR_TG.n === k + 1 && WNR_TG.st, '空白鍵沒有站穩'); tryMove(0, -1); ok(!WNR_TG && P.y === 66 && countItem('wn_yushi') === 1 && wnrRec('tg').done && wnrRec('tg').n === 12 && wnrRec('tg').rank === 1 + [0, 1, 2, 3, 4].filter(i => wnrTgScore(i) < 12).length, '踏完沒有羽鈴墜 ' + JSON.stringify(wnrRec('tg'))); out.tg = wnrRec('tg'); ODEF[O.WNR_PILE].use(67, 67, 0); ok(!HEAD || !HEAD.opts || !HEAD.opts.length, '一年可以踏兩次'); headClose(); window.WNR_ROLL = undefined;
      // 新角色每根都站穩再踏：三次機會過橋的機率五成半到六成半（V2-O3 的目標）
      { const q = WNR_PILES.slice(1).reduce((a, _, i) => a * wnrTgP(i + 1, 1), 1), p3 = 1 - (1 - q) ** 3; ok(p3 >= .55 && p3 <= .65, '新角色三次內過橋的機率 ' + p3.toFixed(3)); }
      const p0 = wnrTgP(1, 0); P.race = 'yumin'; ok(wnrTgP(1, 0) > p0, '羽民沒有比較穩'); P.race = 'human'; ok(xxTxt({ dod: 2 }) && ITEMS.wn_yushi.xx.dod === 2, '羽鈴墜沒有效果'); }
    wx = 'rain'; at('heishui', 2, 6, 600, 74, 57); ok(/eaves/.test(WNR_PL.key || (wnrSpots(wnrNow()), WNR_PL.key)), '下雨沒有躲到屋簷下 ' + WNR_PL.key); spot('屋簷'); ok(opt('wn_ya0', 'wn_tale'), '下雨沒有說書'); press('wn_ya0', 'wn_tale'); ok(countItem('wn_yubi') === 1, '聽完沒有羽毛筆'); wx = 'clear';
    at('heishui', 2, 6, 1100, 78, 60); ok(!cnt(O.WNR_BOAT) && !ent('wn_ya0') && ent('wn_ya7') && ent('wn_ya8'), '船沒開走，或沒有人留下來送'); at('heishui', 2, 8, 600, 74, 60); ok(cnt(O.WNR_FSTR) === 3 && !cnt(O.WNR_PILE), '節後羽串沒留'); at('heishui', 2, 13, 600, 74, 60); ok(!OB.some(o => o >= O.WNR_DRUM && o <= O.WNR_PREP), '歸羽節沒收乾淨');
    });

    // 四、外地的同族人
    const kin = (map, s, d, m, x, y) => { at(map, s, d, m, x, y); const h = wnrHome(); return h ? h.at.size : -1; };
    out.kin = { bei: kin('zhenbei', 1, 20, 366, 50, 40), dan: kin('danhu', 1, 20, 366, 100, 66), xi: kin('zhenxi', 0, 25, 800, 50, 40), hy: kin('zhennan', 2, 5, 1070, 50, 40) }; ok(out.kin.bei > 0 && out.kin.dan > 0 && out.kin.xi > 0, '外地同族人沒掛東西 ' + JSON.stringify(out.kin));
    at('danhu', 1, 20, 366, 100, 66); ok(cnt(O.WNR_HOME) > 0 && cnt(O.WNR_POT) === 1, '單狐沒有過小的'); { const [id, q] = [...wnrHome().at][0]; for (let i = 0; i < 12; i++) tick(); out.stand = [id, ent(id) && [ent(id).x, ent(id).y], q]; }
    at('danhu', 1, 25, 600, 100, 66); ok(!cnt(O.WNR_HOME) && !cnt(O.WNR_POT) && !wnrHome(), '外地的掛物沒收');

    // 五、存檔：讀舊的（沒有 S.wn）照跑；人在木樁上讀檔回到棧橋；一年之後可以再參加
    { const s0 = S.wn; delete S.wn; at('hanyuan', 1, 20, 500, 95, 65); tick(3); ok(!S.wn, '沒參加就寫了存檔'); S.wn = s0; const j = JSON.parse(serialize()); ok(j.wn && !JSON.stringify(j.ents).includes('_wn'), '存檔寫進暫存欄'); S.t += 120 * 1440; ok(!wnrRec('run') && !wnrRec('z'), '隔年還算參加過'); }
    // 六、平日不多做事：wnrNow 是空的、快取有用
    at('hanyuan', 1, 10, 600, 95, 65); ok(wnrNow() === null && wnrHome() === null && !WNR_DK, '平日還在忙'); { const a = wnrNow; ok(a() === a(), ''); }
    out.kidhurt = CHILD_HURT.length; ok(!CHILD_HURT.length, '孩子受了傷'); return { fail, out };
  });
  console.log(JSON.stringify(r.out)); for (const f of r.fail) console.log('✗', f); for (const e of errs) console.log('錯誤', e);
  await b.close(); if (r.fail.length || errs.length) process.exit(1); console.log('racefest 全過');
})();
