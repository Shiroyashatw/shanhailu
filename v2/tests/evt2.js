// V2-SB 大事件三件：春汛、旱年、獸王出山。觸發條件、各階段、看得到的擺設、正路（每件兩種以上）、暗路（偷照偷竊論、發災財）、
// 不管走到壞結局與後果、結局名與世間誌、「大事」頁、說明頁、物件說明、存讀檔。用法：node v2/tests/evt2.js [截圖資料夾]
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
  const shot = async (name) => { await p.evaluate(() => { UI.refresh(); }); await p.waitForTimeout(500); await p.screenshot({ path: `${SHOT}/${name}.png` }); };
  const fail = [];
  let STEP = 0; const ev = async (fn, arg) => { STEP++; let r; try { r = await p.evaluate(fn, arg); } catch (e) { console.log('FAIL evt2 step ' + STEP + '\n' + fail.concat(errs).join('\n'), e.message.slice(0, 2500)); await b.close(); process.exit(1); } if (r && r.fail) fail.push(...r.fail.map(f => `[${STEP}] ${f}`)); return r; };
  await p.evaluate(() => {
    window.T = {
      fail: [], ok(c, m) { if (!c) T.fail.push(m); },
      rest() { P.fat = 0; P.sat = 100; P.hp = maxHp(); P.sick = P.sick || {}; const s = lawSt(); if (s.w || S.arrest || s.pend) { s.w = 0; s.pend = null; s.mode = null; P.wanted = 0; S.arrest = null; calmTown(); } closePanel(); headClose(); },
      dawn(d, h) { T.rest(); S.t = (d - 1) * 1440 + 354; passTime(8, { safe: 1 }); T.rest(); if (h) { S.t = (d - 1) * 1440 + h * 60 - 2; passTime(2, { safe: 1 }); } SHL_TIME._force({ wx: 'clear' }); npcSync(); T.rest(); },
      next(h) { T.dawn(day() + 1, h || 10); },
      at(m, x, y) { if (mapId() !== m) gotoMap(m, x, y); const e = entAt(x, y); if (e) { const sp = DIRS.map(([a, c]) => [x + a, y + c]).find(([a, c]) => passable(a, c, e) && !entAt(a, c)); if (sp) { e.x = sp[0]; e.y = sp[1]; } } P.x = x; P.y = y; P._path = null; npcSync(); },
      bump(x, y) { T.rest(); interactObj(x, y); npcSync(); },
      obj(o) { const r = []; for (let k = 0; k < MW * MH; k++) if (OB[k] === o) r.push([k % MW, (k / MW) | 0]); return r; },
      ent(key) { return S.ents.find(e => e.ev2 === key && !e.dead); },
      head(e, act) { UI.interact(e); const h = HEAD; if (!h || !h.on || !h.on[act]) { T.fail.push(`${e.def} 頭上沒有 ${act}`); headClose(); return; } h.on[act].call(h); T.rest(); },
      pick(i) { const h = HEAD; if (!h || !h.opts || !h.opts[i]) { T.fail.push('小選單沒有第 ' + i + ' 項'); return; } headClose(); h.opts[i].fn(); npcSync(); },
      fresh() { S.evt.cur = null; S.evt.gap = 0; T.rest(); },
      hist() { return S.evt.hist[0] || {}; },
      out() { const f = T.fail; T.fail = []; return { fail: f }; }
    };
    closePanel(); T.rest(); P.gold = 500; tyS(); S.evt.x.pg = { last: 1e9, off: [], title: null };   // 時疫不擲
  });

  // 0. 觸發：三件各自的時節、條件、一年一次；ACT_FAST 下不自己開
  await ev(() => {
    const at = (s, td) => { S.t = ((s * 30 + td) - 1) * 1440 + 600; };
    const p0 = [FLO.P, DRO.P, KNG.P, KNG.HURT_P]; FLO.P = DRO.P = KNG.P = KNG.HURT_P = 1;
    at(0, 10); T.ok(floTry(day()) === 'huiyao', '春第 10 日春汛沒擲中');
    at(0, 3); T.ok(floTry(day()) === null, '春第 3 日也擲春汛');
    at(1, 10); T.ok(floTry(day()) === null, '夏天擲春汛');
    at(0, 10); floX().yr = SHL_TIME.yearOf(S.t); T.ok(floTry(day()) === null, '一年擲了兩次春汛'); floX().yr = -1;
    // 前一個冬天下過暴風雪：機率加倍（另一件工項提供 blizLastWinter）
    FLO.P = 0.5; let n0 = 0, n1 = 0; for (let d = 5; d <= 25; d++) { at(0, d); if (floTry(day())) n0++; }
    window.blizLastWinter = () => true; for (let d = 5; d <= 25; d++) { at(0, d); if (floTry(day())) n1++; } delete window.blizLastWinter;
    T.ok(n1 > n0 && n1 === 21, `暴風雪沒有加倍 ${n0}→${n1}`); FLO.P = 1;
    // 旱年：熱旱連著來兩次；找一年的夏天，熱旱過了以後才擲
    let hit = null, miss = 0;
    for (let y = 1; y < 30 && !hit; y++) for (let td = 1; td <= 30; td++) { S.t = ((y * 120 + 30 + td) - 1) * 1440 + 600; if (droTry(day())) { hit = [y, td]; break; } else miss++; }
    T.ok(hit && miss > 0, '旱年從沒擲中（或一入夏就擲中）' + JSON.stringify(hit));
    at(2, 10); T.ok(droTry(day()) === null, '秋天擲旱年');
    // 獸王：秋第 20 日以後；或一年受創三次以上
    at(2, 22); T.ok(kngTry(day()) === 'huiyao', '秋末沒擲獸王');
    at(2, 10); T.ok(kngTry(day()) === null, '秋第 10 日擲獸王');
    at(0, 10); kngX().hurts = [day() - 30, day() - 20, day() - 5]; T.ok(kngTry(day()) === 'huiyao', '受創三次沒擲獸王'); kngX().hurts = [];
    [FLO.P, DRO.P, KNG.P, KNG.HURT_P] = p0;
    // ACT_FAST 下不隨機開
    S.t = 9 * 1440 + 600; T.dawn(day() + 2); T.ok(!evtNow(), 'ACT_FAST 下開了大事');
    // 新物件都有說明
    for (let o = 1170; o <= 1184; o++) T.ok(ODEF[o] && ODEF[o].hint && ODEF[o].n, `物件 ${o} 沒有說明`);
    T.ok(BEAST.bk_king && BEAST.bk_king.length === 16 && BEAST.bk_king.every(r => r.length === 16), '山君的圖不是 16×16');
    return T.out();
  });

  // 1. 春汛：水漲扛沙包 → 潰堤（沒守住）撐筏救人、搬家當、高價賣糧、施糧；石橋斷、店停業、難民 → 退水清淤 → 水過留痕
  await ev(() => {
    T.fresh(); const d0 = day();
    // 田：南門菜地兩畦（長著的、熟了的），青霧藥林那邊一畦（不會淹）
    const pl = (m, x, y, o) => Object.assign({ m, x, y, own: 'rent', site: 'nan', rent: fmSid(S.t) + 1, till: 1, crop: 'ye_cai', st: 'grow', grow: 3, d0: gday(), dry: 0, wn: 0, rd: 0, bug: 0, bugH: 0, picked: 0, re: 0, fz: null, soy: 0 }, o);
    fmS().plots = [pl('wild', 90, 54), pl('wild', 91, 54, { st: 'ripe', grow: 4 }), pl(FM_SITES.yao.m, ...FM_SITES.yao.cells[0], { site: 'yao', grow: 3 })]; fmS().d = 1e9;   // 田不自己換日（只看春汛做了什麼）
    const e = evtStart('flood', 'huiyao'); T.ok(e && e.key === 'flood' && floSt(e) === 'rise', '春汛沒開');
    T.ok(S.evt.log.some(l => l.t.includes('你有 2 畦')), '水漲時沒警告田會泡水 ' + S.evt.log[0].t);
    T.ok(stirTags().includes('灰窯春汛・水漲'), '狀態牌沒有春汛');
    const r = rumorNew(); T.ok(r && r.kind === 'evt' && r.text.includes('灰窯'), '沒有春汛的傳聞');
    T.at('wild', 86, 44);
    T.ok(T.obj(O.EV2_PILE).length === 1, '南門外沒有沙包堆');
    const h = objHint(K(...FLO_AT.pile)); T.ok(h && h.act === '扛沙包固堤' && !h.off, '沙包堆說明不對 ' + JSON.stringify(h));
    const g0 = P.gold, r0 = repOf('dawn'); T.bump(...FLO_AT.pile); T.bump(...FLO_AT.pile);
    T.ok(e.d.bags === 2 && P.gold > g0 && repOf('dawn') > r0, `扛沙包沒算 bags=${e.d.bags} 錢 ${P.gold - g0}`);
    T.ok(T.obj(O.EV2_BAG).length > 0, '沙包堤沒長出來');
    return T.out();
  });
  await shot('flood1_rise');
  await ev(() => {
    const e = evtNow(); T.dawn(e.born + 3, 10);
    T.ok(floSt(e) === 'breach' && e.d.held === false, `沒進潰堤或竟然守住了 ${e.st} ${e.d.bags}+${e.d.town}`);
    T.ok(festShut('hy_apoth') === '水淹' && festShut('hy_leather') === '水淹' && !festShut('hy_inn'), '鎮南的店沒停業');
    T.ok(floBridge() && !coachWhy() && coachLegWhy('hy', 'dy').includes('石橋') && coachLegWhy('yz', 'zx').includes('石橋') && !coachLegWhy('hy', 'yz') && !coachLegWhy('dy', 'zx'), '石橋斷了卻不是只停過橋的那幾段');
    // 田：熟了的減收、長著的退兩天、都有淤泥；藥林那畦沒事；警告第二天又說一次
    const [f1, f2, f3] = fmS().plots;
    T.ok(f1.grow === 1 && f1.silt && f2.flood && f2.silt && !f3.silt && f3.grow === 3, '淹到的田沒受損或不該淹的也淹了 ' + JSON.stringify([f1.grow, f1.silt, f2.flood, f3.silt, f3.grow]));
    T.ok(f1.st === 'grow' && f2.st === 'ripe' && e.d.crops === 2, '泡水把田弄沒了（只該掉一階或減收）');
    T.ok(S.evt.log.filter(l => l.t.includes('你有 2 畦')).length >= 2, '起水那兩天沒有兩次警告');
    // 腳程：淹到的地走起來慢
    T.at('wild', 84, 40); const pw = wxPace(); T.at('wild', 84, 30); const pd = wxPace();
    T.ok(floWetAt(84, 40) && !floWetAt(84, 30) && Math.abs(pw - pd * FLO.PACE) < 0.01, `淹水的地腳程沒打折 ${pw} / ${pd}`);
    T.at('wild', 70, 40);
    const st = S.ents.filter(x => x.ev2 && x.yr === 'wave' && !x.dead); T.ok(st.length === 4, '屋脊上的人不是 4 個：' + st.length);
    T.ok(T.obj(O.EV2_RAFT).length === 2 && T.obj(O.EV2_GOODS).length === 3, '木筏或家當沒擺');
    return T.out();
  });
  await p.evaluate(() => { T.at('wild', 84, 39); });
  await shot('flood2_breach');
  await ev(() => {
    const e = evtNow(), g0 = P.gold; T.bump(...FLO_AT.raftIn[0]); T.bump(...FLO_AT.raftIn[0]);
    T.ok(e.d.saved === 2 && P.gold > g0, '撐筏沒救到人'); npcSync();
    T.ok(S.ents.filter(x => x.ev2 && x.yr === 'wave' && !x.dead && !x.ev2Gone).length === 2, '救起的人沒走');
    T.bump(...FLO_AT.raftIn[1]); T.bump(...FLO_AT.raftIn[1]); T.ok(e.d.saved === 4, '沒救完 ' + e.d.saved);
    const ro = objHint(K(...FLO_AT.raftIn[0])); T.ok(ro && ro.off, '沒人困著了木筏還能撐');
    // 暗路：搬家當（偷竊，旁邊有人看著）
    const k0 = P.karma, s0 = S.stats.stolen; T.at('wild', 89, 40); T.bump(...FLO_AT.goods[0]);
    T.ok(e.d.stolen === 1 && P.karma < k0, `搬家當沒算偷 stolen=${e.d.stolen} karma ${k0}→${P.karma}`);
    T.ok(!T.obj(O.EV2_GOODS).some(([a, c]) => a === FLO_AT.goods[0][0] && c === FLO_AT.goods[0][1]), '搬走的家當還在');
    // 災民：高價賣糧（發災財）、施糧
    T.rest(); T.at('wild', 80, 28); addItem('bread', 3); const v = T.ent('flvic'); T.ok(v, '廣場上沒有災民');
    if (v) { const g1 = P.gold, k1 = P.karma; T.head(v, 'fl_sell'); T.ok(e.d.gouge === 1 && P.gold > g1 && P.karma < k1, '高價賣糧沒算發災財'); T.head(v, 'fl_give'); T.ok(e.d.gave === 1, '施糧沒算'); }
    // 渡陰關：斷橋、逃水的人
    T.at('guandao', 60, 39);
    T.ok(T.obj(O.EV2_BROKE).length === 6, '官道上沒有斷橋 ' + T.obj(O.EV2_BROKE).length);
    T.ok(!passable(55, 39), '斷橋還走得過去');
    // 乘黃車：官道驛站往渡陰、鎮西灰掉寫原因，往灰窯照跑
    T.at('guandao', 77, 44); const yd = S.ents.find(x => x.def === 'coach_yz'); coachMenu(yd);
    const cg = [...panelEl.querySelectorAll('.cg')], cell = (t) => cg.find(c => c.textContent.includes(t));
    T.ok(cell('渡陰關').disabled && cell('渡陰關').textContent.includes('石橋') && cell('鎮西城').disabled && !cell('灰窯鎮').disabled, '站牌上過橋的沒灰掉、不過橋的被灰掉');
    closePanel(); T.ok(coachGo('yz', 'dy') === false && mapId() === 'guandao', '過橋的車還是開了');
    T.ok(coachGo('yz', 'hy') === true && mapId() === 'wild', '不過橋的車沒開');
    T.at('guandao', 12, 28); T.ok(S.ents.some(x => x.ev2 === 'flref0' && !x.dead), '渡陰關難民棚沒有逃水的人');
    return T.out();
  });
  await p.evaluate(() => { T.at('guandao', 52, 39); });
  await shot('flood3_bridge');
  await ev(() => {
    const e = evtNow(); T.dawn(e.born + 5, 10); T.at('wild', 80, 40);
    T.ok(floSt(e) === 'ebb' && e.d.mudN === 8 && T.obj(O.EV2_MUD).length === 8, '退水沒有八灘淤泥（含藥圃兩灘） ' + T.obj(O.EV2_MUD).length);
    // 自家田的淤泥：清了才長
    const f1 = fmS().plots[0], g1 = f1.grow; farmEndDay(gday()); T.ok(f1.grow === g1, '有淤泥的田還在長');
    T.at('wild', 90, 55); const hf = objHint(K(90, 54)); T.ok(hf && hf.act === '清淤', '田裡的淤泥沒說要清 ' + JSON.stringify(hf));
    T.bump(90, 54); T.ok(!f1.silt, '田裡的淤泥沒清掉'); T.ok(fmDesc(fmS().plots[1]).includes('泡過水'), '熟了的田沒寫泡過水');
    for (const m of FLO_AT.mud.slice(0, 4)) T.bump(...m);
    T.ok(e.d.mud === 4 && T.obj(O.EV2_MUD).length === FLO_AT.mud.length - 4, '清淤沒算 ' + e.d.mud);
    facPanel('evt'); const body = document.body.innerHTML; T.ok(PANEL && body.includes('灰窯鎮・春汛') && body.includes('淤泥'), '大事頁沒有春汛');
    return T.out();
  });
  await shot('flood4_panel');
  await ev(() => {
    const e = evtNow(), b = e.born; T.dawn(b + 8, 10);
    T.ok(!evtNow() && T.hist().key === 'flood' && T.hist().name === '水過留痕', '春汛結局不對 ' + JSON.stringify(T.hist()));
    T.ok(S.npc.chron.some(r => r.evt && r.evt.includes('春汛')), '世間誌沒記春汛');
    T.ok(chronTabHTML().includes('春汛'), '世間誌頁沒印出春汛');
    T.ok(S.evt.gap === day() + EVT_GAP - (day() - T.hist().d1), '結束後沒有 20 日空檔');
    // 不管：澤國
    T.fresh(); const e2 = evtStart('flood', 'huiyao'); T.dawn(e2.born + 8, 10);
    T.ok(T.hist().name === '澤國' && T.hist().res === 'grim', '不管春汛不是澤國 ' + T.hist().name);
    T.ok(kaS().hurt >= day() && floX().shut >= day() + 2 && festShut('hy_apoth') === '水淹', '澤國沒讓灰窯受創、店多關');
    T.ok(evtS().x.ev2off.L.some(o => o.town === 'duyin'), '澤國沒讓渡陰關冷清');
    // 守住：沙包夠了，救起堤外的兩個人 → 堤在人在
    T.fresh(); floX().shut = 0; floX().bridge = 0; for (const q of fmS().plots) { q.silt = 0; q.flood = 0; } const e3 = evtStart('flood', 'huiyao'); e3.d.town = FLO.NEED; T.dawn(e3.born + 3, 10); T.at('wild', 78, 47);
    T.ok(e3.d.held && e3.d.strand === 2 && !festShut('hy_apoth'), '守住了店還是停業');
    T.ok(!fmS().plots[0].silt && !fmS().plots[2].silt && !e3.d.crops, '堤守住了田還是泡水'); fmS().plots = []; fmS().d = gday();
    T.ok(floX().bridge === e3.sd + FLO.BRIDGE[0] - 1, '守住了石橋還是斷五天');
    T.bump(...FLO_AT.raftOut[0]); T.bump(...FLO_AT.raftOut[0]); T.dawn(e3.born + 8, 10);
    T.ok(T.hist().name === '堤在人在', '守住又救完不是堤在人在 ' + T.hist().name);
    return T.out();
  });

  // 2. 旱年：人龍、枯草、河床；挖井、運水、收治、祈雨（正）；裝水、偷水缸、高價賣水（暗）；甘井／赤地
  await ev(() => {
    T.fresh(); const e = evtStart('drought', 'huiyao'); T.ok(e && droSt(e) === 'low', '旱年沒開');
    T.at('wild', 86, 27);
    T.ok(T.obj(O.EV2_BUCKET).length === 3 && T.ent('drq0') && T.ent('drq1'), '井邊沒有水桶與人龍');
    T.ok(T.obj(O.EV2_DIG).length === 1 && T.obj(O.EV2_COT).length === 1, '沒有新井工地或中暑的人');
    const food = Object.keys(ITEMS).find(id => ITEMS[id].t === 'food'); T.ok(Math.abs(PRICE_MULTS.reduce((m, f) => m * f({ def: 'np_x' }, food), 1) - DRO.PRICE) < 0.01 || droDry(), '旱期糧價沒漲');
    T.ok(herbCap(4) <= 2, '旱期採集沒減半 ' + herbCap(4));
    return T.out();
  });
  await shot('drought1_queue');
  await ev(() => {
    const e = evtNow(), g0 = P.gold;
    for (let i = 0; i < 3; i++) T.bump(...droAt('dig'));
    T.ok(e.d.wellP === 3 && P.gold > g0 && T.obj(O.EV2_DIG).length === 1 && OVAR[K(...droAt('dig'))] === 1, '新井沒挖成 ' + e.d.wellP);
    // 收治中暑：沒薄荷說缺什麼；有了才做
    P.inv = P.inv.filter(it => it.id !== 'mint'); const hc = objHint(K(...DRO_AT.cots[0])); T.ok(hc && hc.need.includes('薄荷'), '中暑的人沒說缺薄荷 ' + JSON.stringify(hc));
    addItem('mint', 3); T.bump(...DRO_AT.cots[0]); T.ok(e.d.cured === 1, '收治沒算');
    T.dawn(e.born + 4, 10); T.ok(droSt(e) === 'ration' && T.obj(O.EV2_BUCKET).length === 5, '限水沒有五個水桶');
    T.at('wild', 31, 41); T.bump(...droAt('cart')); T.pick(0); T.bump(...droAt('cart')); T.pick(0);
    T.ok(e.d.water === 2, '運水沒算 ' + e.d.water);
    T.bump(...droAt('cart')); T.pick(1); T.ok(countItem('ev2_water') === 2, '裝自己的水沒拿到');
    return T.out();
  });
  await shot('drought2_cart');
  await ev(() => {
    const e = evtNow();
    // 偷水缸
    T.at('wild', 91, 42); const k0 = P.karma; T.bump(...DRO_AT.jars[0]); T.ok(e.d.stolen === 1 && countItem('ev2_water') === 4 && P.karma < k0, '偷水缸沒算偷');
    // 人龍：高價賣、送
    T.at('wild', 86, 27); const q = T.ent('drq0'); const g0 = P.gold;
    if (q) { T.head(q, 'dr_sell'); T.ok(e.d.hoard === 1 && P.gold === g0 + DRO.SELL, '高價賣水沒算'); T.head(q, 'dr_give'); T.ok(e.d.water === 3, '送水沒算'); }
    addItem('mint', 1); T.at('wild', 64, 38); for (const c of T.obj(O.EV2_COT)) { if (e.d.cured < 2) T.bump(...c); } T.ok(e.d.cured >= 2, '第二位中暑的沒收治 ' + e.d.cured);
    T.dawn(e.born + 9, 10); T.ok(droSt(e) === 'pray' && T.obj(O.EV2_ALTAR).length === 1, '祈雨沒搭壇');
    addItem('incense', 1); T.bump(...droAt('altar')); T.pick(0); T.ok(e.d.prayed === 1, '祈雨沒算');
    T.at('wild', 82, 26);
    facPanel('evt'); T.ok(document.body.innerHTML.includes('灰窯鎮・旱年'), '大事頁沒有旱年');
    return T.out();
  });
  await shot('drought3_panel');
  await ev(() => {
    closePanel(); const e = evtNow(); T.dawn(e.born + 15, 10);
    T.ok(!evtNow() && T.hist().name === '甘井', '旱年出力了不是甘井 ' + JSON.stringify(T.hist()));
    T.ok(droX().well === 1 && !droDry(), '甘井之後還在旱');
    T.at('wild', 100, 33); T.ok(T.obj(O.EV2_DIG).length === 1, '挖好的新井沒留下來');
    // 不管：赤地，糧價撐到季末
    T.fresh(); const e2 = evtStart('drought', 'huiyao'); T.dawn(e2.born + 15, 10);
    T.ok(T.hist().name === '赤地' && droDry() && droX().until >= day(), '不管旱年不是赤地或後果沒留');
    T.ok(herbCap(4) <= 2, '赤地之後採集沒減半');
    droX().until = 0;
    return T.out();
  });

  // 2b. 旱年求雨：遊方術士（花錢、不成不退）、自己上壇（祝術；失敗耗氣又累、一天一次；成了下三天雨、直接落雨）；枯柳村祈雨求成過就不再加成
  await ev(() => {
    T.fresh(); const fl = flS(); fl.rain = null; const e = evtStart('drought', 'huiyao'); T.dawn(e.born + 4, 10); T.at('wild', 82, 26);
    T.ok(droSt(e) === 'ration' && T.obj(O.EV2_ALTAR).length === 1, '限水時窯神廟前沒有壇');
    const m = T.ent('drmage'); T.ok(m, '壇邊沒有遊方術士');
    P.spells = (P.spells || []).filter(id => SP[id].school !== 'zhu');
    T.bump(...droAt('altar')); T.ok(HEAD && HEAD.opts && HEAD.opts[1].dis && HEAD.opts[1].label.includes('要會祝術'), '不會祝術也能上壇求雨'); T.rest();
    if (m) {
      window.EVT_ROLL = 0.99; const g0 = P.gold; T.head(m, 'dr_hire');
      T.ok(P.gold === g0 - DRO.HIRE && droSt(e) === 'ration' && !e.d.rainBy, '請術士失敗卻成了或沒收錢');
      UI.interact(m); T.ok(HEAD && HEAD.rows().flat().find(r => r.act === 'dr_hire').dis, '同一天還能再請術士'); T.rest();
    }
    // 自己上壇：失敗
    P.spells.push('zhuhuo'); P.qi = maxQi(); const q0 = P.qi; P.fat = 0;
    T.bump(...droAt('altar')); T.pick(1); T.ok(P.qi === q0 - FLQ.qi && P.fat >= DRO.FAIL_FAT && !e.d.rainBy && e.d.selfD === day(), '上壇失敗沒有代價 ' + [P.qi, q0, P.fat]);
    T.ok(droSelfWhy(e).includes('今天'), '一天上壇兩次');
    // 隔天：成了
    T.dawn(day() + 1, 10); P.qi = maxQi(); window.EVT_ROLL = 0; const w0 = e.d.water;
    T.bump(...droAt('altar')); T.pick(1); window.EVT_ROLL = undefined;
    T.ok(e.d.rainBy === 'self' && droSt(e) === 'rain' && e.d.water === w0 + 2, '上壇求成了旱沒往前 ' + droSt(e));
    T.ok(S.fl.rain && S.fl.rain.m === 'wild' && flRainHere() && SHL_TIME.weatherHere(S.t) === 'rain', '求成了灰窯原沒下雨');
    T.ok(S.npc.chron.some(r => r.evt && r.evt.includes('求來了三天雨')), '世間誌沒記求雨');
    T.ok(!T.ent('drmage'), '雨下了術士還在');
    T.at('xibei', 40, 40); T.ok(!flRainHere(), '灰窯求的雨下到了鎮西北郊'); T.at('wild', 82, 26);
    // 枯柳村祈雨在這場旱裡求成過：這裡不再加成
    T.fresh(); fl.rain = null; const e2 = evtStart('drought', 'huiyao'); T.dawn(e2.born + 4, 10);
    fl.rain = { until: S.t + FLQ.days * 1440 }; T.ok(droRained(e2) && droSelfWhy(e2).includes('求下來過'), '枯柳村求成了這裡還能再求');
    fl.rain = { until: S.t - 30 * 1440 }; T.ok(!droRained(e2), '去年的雨也算這場旱的');
    fl.rain = null; T.fresh();
    return T.out();
  });

  // 2c. 獸王的獸潮跟平常的獸潮（攻城）互相順延
  await ev(() => {
    T.fresh(); const e = evtStart('king', 'huiyao'); S.tide = { next: e.born + 2, start: 0, end: 0 };
    T.dawn(e.born + 2, 10); T.ok(tideOn() && !S.tide.king && e.d.wave === 0 && e.sd === e.born + 3, '平常的獸潮在撲，山君的波次沒順延 ' + JSON.stringify([e.d.wave, e.sd, S.tide]));
    T.ok(S.npc.chron.some(r => r.evt && r.evt.includes('按兵不動')), '世間誌沒記順延');
    let n = 0; while (e.d.wave === 0 && n++ < 8) T.dawn(day() + 1, 10);
    T.ok(e.d.wave === 1 && S.tide.king === S.tide.start && S.tide.start === day(), '平常的獸潮退了山君的第一波沒來');
    T.dawn(day() + 1, 10); T.ok(e.d.res.length === 1, '第一波沒收');
    S.tide.next = day() + 1; const d2 = day() + 1; T.dawn(d2, 10);
    T.ok(e.d.wave === 2 && S.tide.king === d2 && e.d.holdN === 1, '三波那幾天平常的獸潮沒讓路 ' + JSON.stringify([e.d.wave, S.tide, e.d.holdN]));
    T.ok(S.npc.chron.some(r => r.evt && r.evt.includes('讓了路')), '世間誌沒記平常的獸潮順延');
    const h0 = kaS().hurt; kaTideEnd({ start: d2, end: d2, king: d2 }, d2 + 1); T.ok(kaS().hurt === h0, '獸王的波次又走了一次破城');
    T.fresh(); S.tide = { next: day() + 40, start: 0, end: 0 };
    return T.out();
  });

  // 3. 獸王出山：腳印、三波獸潮（守住／破城）、城牆上的兵、空營的軍需箱；找巢（追蹤人、循跡）；進巢殺山君；引走；山君橫行
  await ev(() => {
    T.fresh(); const e = evtStart('king', 'huiyao'); T.ok(e && kngSt(e) === 'omen', '獸王沒開');
    T.at('wild', 84, 46); T.ok(T.obj(O.EV2_PAW).length === 3, '南門外沒有大腳印 ' + T.obj(O.EV2_PAW).length);
    T.dawn(e.born + 2, 10); T.ok(kngSt(e) === 'wave' && e.d.wave === 1 && tideOn(), '第一波沒來或不算獸潮');
    // 第一波：打倒三頭
    T.at('wild', 84, 50);
    for (let i = 0; i < 3; i++) { const w = spawnFoe('wolf', 84 + i, 53); killEnt(w, P); }
    T.ok(e.d.wk[0] === 3 && e.d.kills === 3, '第一波打倒的沒數到 ' + JSON.stringify(e.d.wk));
    T.ok(lairCap({ m: 'wolf', n: 2 }) >= 1, '');
    return T.out();
  });
  await p.evaluate(() => { T.at('wild', 84, 45); });
  await shot('king1_wall');
  await ev(() => {
    const e = evtNow(); T.dawn(e.born + 3, 10); T.ok(e.d.res[0] === 1 && e.d.breach === 0, '打滿三頭第一波沒守住');
    // 第二波：守軍空了，守不住 → 受創
    window.EVT_ROLL = 0.99; T.dawn(e.born + 4, 10); T.ok(e.d.wave === 2, '第二波沒來');
    // 空營：破曉營的營房
    T.at('guandao', 70, 27); const bx = T.obj(O.EV2_CBOX); T.ok(bx.length === 1, '空營房沒有軍需箱');
    if (bx.length) { const k0 = P.karma, g0 = P.gold; T.at('guandao', bx[0][0], bx[0][1] + 1); T.bump(...bx[0]); T.ok(e.d.box === 1 && P.gold > g0 && P.karma < k0, '撬軍需箱沒算偷'); }
    T.at('wild', 84, 30); T.dawn(e.born + 5, 10); T.ok(e.d.res[1] === 0 && e.d.breach === 1 && kaS().hurt >= day(), '第二波沒破城 ' + JSON.stringify([e.d.res, e.d.breach, kaS().hurt, day(), e.d.wave, e.sd, e.born]));
    window.EVT_ROLL = 0;
    T.dawn(e.born + 7, 10); window.EVT_ROLL = undefined; T.ok(kngSt(e) === 'seek' && e.d.res.length === 3, '三波沒結完 ' + JSON.stringify(e.d.res) + kngSt(e) + e.d.wave + ' ' + e.sd + ' ' + e.born + ' ' + day());
    // 找巢：追蹤人
    T.at('wild', 86, 46); const tr = T.ent('bktr'); T.ok(tr, '南門外沒有合獸門的追蹤人');
    T.ok(T.obj(O.EV2_PAW).length >= 6, '往巢的腳印沒擺 ' + T.obj(O.EV2_PAW).length);
    const g0 = P.gold; if (tr) T.head(tr, 'bk_hire');
    T.ok(e.d.found === 1 && P.gold === g0 - KNG.HIRE, '跟追蹤人走沒找到巢');
    const np = kngPos().nest; T.at('wild', np[0], np[1] + 2); T.ok(T.obj(O.EV2_NEST).length === 1, '巢穴入口沒出現');
    return T.out();
  });
  await shot('king2_nest');
  await ev(() => {
    const e = evtNow(), np = kngPos().nest; P.hp = maxHp();
    T.bump(...np); T.ok(HEAD && HEAD.opts && HEAD.opts.length === 1, '沒生肉時巢穴不該有引走的選項'); T.pick(0);
    const k = S.ents.find(x => x.mon === 'bk_king' && !x.dead); T.ok(k && k.boss && S.ents.filter(x => x.mon === 'wolf' && !x.dead && mdist(x, k) <= 4).length >= 2, '山君或狼沒出來');
    T.ok(portraitURL(k).startsWith('data:image'), '山君沒有立繪');
    if (k) { k.hp = Math.floor(k.mhp / 2) - 1; bossRage(k); T.ok(k.rage, '山君沒狂怒'); }
    window.__K = k;
    return T.out();
  });
  await p.evaluate(() => { const k = window.__K; if (k) { P.x = k.x; P.y = k.y + 2; } closePanel(); headClose(); });
  await shot('king3_fight');
  await ev(() => {
    const k = window.__K, n0 = S.gitems.length; killEnt(k, P);
    T.ok(!evtNow() && T.hist().key === 'king' && T.hist().name === '山君授首', '殺了山君結局不對 ' + JSON.stringify(T.hist()));
    T.ok(S.gitems.some(g => g.id === 'bk_fang'), '山君沒掉獠牙');
    T.ok(S.npc.chron.some(r => r.evt && r.evt.includes('山君')), '世間誌沒記山君');
    facPanel('evt'); T.ok(document.body.innerHTML.includes('山君授首'), '大事頁沒記山君');
    // 循跡＋引走：禍水西引
    T.fresh(); S.ents = S.ents.filter(x => x.mon !== 'wolf'); const e2 = evtStart('king', 'huiyao'); T.dawn(e2.born + 7, 10); T.at('wild', 84, 50);
    const paws = T.obj(O.EV2_PAW); for (const pw of paws.slice(0, 3)) { T.at('wild', pw[0], pw[1] + 1); T.bump(...pw); }
    T.ok(e2.d.found === 1 && e2.d.track.length === 3, '循跡三個沒找到巢');
    addItem('meat', 2); const np = kngPos().nest; T.at('wild', np[0], np[1] + 2); const k0 = P.karma; T.bump(...np); T.pick(1);
    T.ok(T.hist().name === '禍水西引' && P.karma < k0 && countItem('meat') === 0, '引走山君不對 ' + T.hist().name);
    // 不管：山君橫行，兩鎮受創，下一季獸潮更密
    T.fresh(); const e3 = evtStart('king', 'huiyao'); T.dawn(e3.born + 10, 10);
    T.ok(T.hist().name === '山君橫行' && kaS().hurt >= day() && kngX().short > day(), '不管獸王不是山君橫行');
    const w = S.tide; w.end = day() - 1; w.start = day() - 1; const d1 = day() + 1; T.dawn(d1, 10);
    T.ok(kngX().cut === S.tide.next && S.tide.next > d1, '山君橫行後獸潮間隔沒縮短 ' + (S.tide.next - d1));
    return T.out();
  });
  await shot('king4_panel');

  // 4. 說明頁、存讀檔
  await ev(() => {
    closePanel();
    const pg = helpPages().find(x => x[0] === '大事件'); T.ok(pg && pg[1].includes('春汛') && pg[1].includes('旱年') && pg[1].includes('山君'), '說明頁沒有大事件');
    T.ok(HELP_LEAD['大事件'] && helpCatOf('大事件') >= 0, '說明頁沒有導言或分類');
    T.fresh(); evtStart('flood', 'huiyao'); const s1 = serialize(); loadState(s1); T.ok(evtNow() && evtNow().key === 'flood', '讀檔後春汛不見');
    const o = JSON.parse(s1); delete o.evt.x.fl; delete o.evt.x.kg; delete o.evt.x.dr; delete o.evt.x.ev2off; loadState(o);
    T.ok(floX().bridge === 0 && kngX().hurts.length === 0 && droX().until === 0 && Array.isArray(evtS().x.ev2off ? evtS().x.ev2off.L : []), '舊檔沒補新欄位');
    T.dawn(day() + 1); T.ok(S.v === 3, '存檔版本變了');
    T.fresh();
    return T.out();
  });

  const all = fail.concat(errs);
  if (all.length) { console.log('FAIL evt2\n' + all.join('\n')); await b.close(); process.exit(1); }
  console.log('PASS evt2'); await b.close();
})();
