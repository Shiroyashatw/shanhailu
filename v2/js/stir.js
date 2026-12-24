'use strict';
/* V2-CD 鎮上的動靜：灰窯鎮每天清晨擲一次，街上演出一件事（人站在那裡、東西擺出來、撞他頭上出按鈕、跑條、反應）。
 * 規則照舊版 js/dyn_town.js：節流（每天新生 ≤1、同時 ≤2、每棟建築 1 件；小事件冷卻 10 天、中事件 15 天）、
 * 各事件的觸發機率、選項、說服公式（stTalk）、無人介入的結局。舊版的城況（繁榮、秩序）走 townShift（V2-CB，有才叫）。
 * 存檔：S.stir = { ev: [{ id, key, born, until, d }], cd: { 事件: 冷卻到哪天 }, seq, day 今天生過了, x: { ruin, price, disc, theftT, medT } }。
 * 臨時的人是 DEF 裡 stir 的角色（不在 NPCS），身上 e.sev＝事件；結束時走出城門或散去。臨時擺設（210–215）每格由 stirSync 寫回地圖。 */

/* ---------- 物件 210–215（210 燒塌的瓦礫 O.BURNT；路上塌下來的碎磚瓦是 art_road.js 的 O.RUBBLE 172） ---------- */
Object.assign(O, { BURNT: 210, FALLEN: 211, BARRI: 212, SFALL: 213, QSTALL: 214, DUGUP: 215 });
ODEF[O.BURNT] = { n: '瓦礫', b: false, s: false, l: 0, t: '燒塌的樑柱和碎瓦，還冒著一點煙。' };
ODEF[O.FALLEN] = { n: '倒樹', b: true, s: false, l: 0, t: '颶風颳倒的大樹，橫在路上。' };
ODEF[O.BARRI] = { n: '拒馬', b: true, s: false, l: 0, t: '削尖的木樁綁成的拒馬。' };
ODEF[O.SFALL] = { n: '翻倒的攤子', b: true, s: false, l: 0, t: '攤子被撞翻了，菜滾了一地。' };
ODEF[O.QSTALL] = { n: '藥攤', b: true, s: false, l: 0, t: '一塊布上擺滿紙包的藥丸，旁邊插著「包治百病」的旗子。' };
ODEF[O.DUGUP] = { n: '翻開的墳土', b: true, s: false, l: 0, t: '墳土被從裡面翻開了。' };
function buildStirSprites() {
  const sh = (g, x, y, w) => { R(g, 'rgba(20,16,30,.22)', x, y, w, 2); };
  defObj(O.BURNT, 16, 16, 3, 1, (g, v) => {
    sh(g, 1, 13, 14);
    for (let i = 0; i < 7; i++) { const x = (h2(i, v, 211) * 12) | 0, y = 4 + ((h2(v, i, 212) * 9) | 0); R(g, OUT, x, y, 5, 3); R(g, i % 2 ? '#5a4a40' : '#6e6a72', x + 1, y + 1, 3, 1); }
    R(g, '#2a2220', 3 + v * 3, 2, 2, 10); R(g, '#3a2c24', 4 + v * 3, 2, 1, 9);   // 燒黑的樑
    R(g, '#e8672e', 9 - v, 11, 1, 1);
  });
  defObj(O.FALLEN, 16, 16, 3, 1, (g, v) => {
    sh(g, 0, 13, 16); R(g, OUT, 0, 6, 16, 7); R(g, '#6b4424', 0, 7, 16, 5); R(g, '#8a5c34', 0, 7, 16, 1); R(g, '#553419', 0, 11, 16, 1);
    if (v === 0) { R(g, '#c9a070', 0, 7, 3, 5); R(g, '#a87446', 1, 8, 1, 3); }   // 斷口
    if (v === 2) { blob(g, 11, 5, 6, 4.5, 91, ['#2a5733', '#35703f', '#448847', '#62a352'], 1); }   // 樹冠
    if (v === 1) { R(g, '#6b4424', 6, 2, 2, 5); R(g, '#6b4424', 10, 12, 2, 3); }
  });
  defObj(O.BARRI, 16, 18, 1, 1, (g) => {
    sh(g, 1, 15, 14);
    for (const [a, b] of [[1, 14], [14, 1]]) for (let i = 0; i < 14; i++) { const x = a + (b > a ? i : -i), y = 2 + i; R(g, OUT, x - 1, y, 3, 1); R(g, '#a87446', x, y, 1, 1); }
    R(g, OUT, 0, 8, 16, 3); R(g, '#8a5c34', 0, 9, 16, 1); R(g, '#e6dfcf', 1, 2, 2, 1); R(g, '#e6dfcf', 13, 2, 2, 1);
  });
  defObj(O.SFALL, 16, 16, 1, 1, (g) => {
    sh(g, 0, 13, 16); R(g, OUT, 1, 7, 14, 6); R(g, '#8a5c34', 2, 8, 12, 4); R(g, '#6b4424', 2, 11, 12, 1);
    R(g, OUT, 10, 1, 2, 8); R(g, '#a87446', 10, 2, 1, 6);   // 翹起來的腳
    for (const [x, y] of [[0, 13], [4, 14], [13, 13], [7, 4]]) { R(g, '#4a7a3a', x, y, 3, 2); R(g, '#7aa85a', x, y, 2, 1); }
  });
  defObj(O.QSTALL, 16, 26, 1, 2, DDD.QSTALL);
  defObj(O.DUGUP, 16, 14, 2, 1, (g, v) => {
    blob(g, 8, 8, 7, 4.5, 61 + v, ['#2e241e', '#4a3a2e', '#5e4a3a', '#76604a']); R(g, '#1a1412', 5, 7, 6, 3);
    R(g, '#d8d0bc', 3 + v * 6, 4, 3, 1); R(g, '#d8d0bc', 4 + v * 6, 3, 1, 3);   // 露出來的骨頭
  });
}

/* ---------- 臨時的人 ---------- */
const SLOOK = {
  ref: { head: 'hood', hair: '#3a3530', skin: 2, body: 'robe', cloth: '#6a6258', trim: '#4a4438', patch: 1 },
  ref2: { head: 'long', hair: '#2a2622', skin: 1, body: 'dress', cloth: '#7a6e5e', patch: 1 },
  thief: { head: 'hat', hair: '#222', skin: 1, body: 'tunic', cloth: '#4a4a52', pants: '#33302c', hat: '#6a5a3a' },
  wit: { head: 'bun', hair: '#4a3a2a', skin: 0, body: 'dress', cloth: '#9a6a5a' },
  sick: { head: 'short', hair: '#3a3530', skin: 3, body: 'tunic', cloth: '#7a7468', pants: '#4a4438', scarf: '#8a8070' },
  brawl: { head: 'bald', hair: '#2a2622', skin: 2, body: 'tunic', cloth: '#8a4a3a', pants: '#3a3430' },
  brawl2: { head: 'beard', hair: '#3a2a22', skin: 1, body: 'apron', cloth: '#5a6a4a', pants: '#3a3430' },
  crowd: { head: 'short', hair: '#4a3a2a', skin: 1, body: 'tunic', cloth: '#6a7a8a', pants: '#3a3430' },
  quack: { head: 'beard', hair: '#d8d0c0', skin: 0, body: 'robe', cloth: '#6a3a6a', trim: '#e6c84a' },
  help: { head: 'short', hair: '#2a2622', skin: 2, body: 'apron', cloth: '#5a5040', pants: '#3a3430' },
  cart: { head: 'hat', hair: '#3a2a22', skin: 3, body: 'tunic', cloth: '#7a6a4a', pants: '#4a4038', hat: '#a8885a' },
  sol: { head: 'helmet', hair: '#2a2622', skin: 2, body: 'armor', cloth: '#6a4a3a', pants: '#3a3430' }
};
const stDef = (id, n, role, look, lines, o) => Object.assign({ id, n, role, job: 'drifter', temper: 'quiet', lvl: 1, look, pos: [83, 24], sched: [[0, 83, 24, 2]], lines, stir: 1 }, o || {});
Object.assign(DEF, {
  stir_ref: stDef('stir_ref', '難民', '逃難的人', SLOOK.ref, ['……有口吃的嗎？', '家裡的田都叫獸踩了。']),
  stir_ref2: stDef('stir_ref2', '難民', '逃難的人', SLOOK.ref2, ['孩子兩天沒吃東西了。', '求求您……']),
  stir_thief: stDef('stir_thief', '戴斗笠的人', '閒漢', SLOOK.thief, ['看什麼看？', '借過。'], { lvl: 3 }),
  stir_wit: stDef('stir_wit', '賣花的姑娘', '目擊的人', SLOOK.wit, ['我好像看見了……']),
  stir_sick: stDef('stir_sick', '病人', '等著看病的人', SLOOK.sick, ['咳、咳……', '藥鋪說沒藥了……']),
  stir_brawl: stDef('stir_brawl', '光頭窯工', '打架的人', SLOOK.brawl, ['你再說一次！'], { lvl: 3, brave: 1 }),
  stir_brawl2: stDef('stir_brawl2', '鬍子腳夫', '打架的人', SLOOK.brawl2, ['來啊！怕你不成！'], { lvl: 3, brave: 1 }),
  stir_crowd: stDef('stir_crowd', '看熱鬧的', '路人', SLOOK.crowd, ['打啊！', '嘖嘖。']),
  stir_quack: stDef('stir_quack', '游方郎中', '賣藥的', SLOOK.quack, ['祖傳秘方，包治百病！', '一帖五兩，不靈不要錢！'], { lvl: 2 }),
  stir_help: stDef('stir_help', '提水的鎮民', '救火的人', SLOOK.help, ['快！水！', '燒過來了！']),
  stir_cart: stDef('stir_cart', '趕車的', '車夫', SLOOK.cart, ['這樹倒得真不是地方。', '車過不去啊。']),
  stir_sol: stDef('stir_sol', '巡防兵', '兵', SLOOK.sol, ['站住。', '前面封了。'], { lvl: 5, brave: 1 }),
  stir_boar: Object.assign(stDef('stir_boar', '野豬', '闖進鎮裡的野豬', null, ['哼哧！', '野豬刨著地，鼻子噴著氣。']), { spr: 'boar', fur: '#6e5444', rad: 3, lvl: 4 })
});
ITEMS.quack_pill = { n: '百病丸', t: 'food', v: 5, w: 0, ic: 'pot_zx', sat: 2 };   // 吃了才知道：麵粉搓的

/* ---------- 共用 ---------- */
const SC = { townDayCap: 0.30, perTown: 2, perBld: 1, cd: 10, mMax: 2, mDayCap: 0.15, mCd: 15 };   // 舊版 dyn_town.js C
const stTalk = () => clamp(0.25 + profLv('shuo') * 0.007 + (attrVal('kou') - 10) * 0.05, 0.05, 0.92);   // 舊版 r_talk
const roll = (p) => (window.STIR_ROLL ?? rnd()) < p;   // 測試可以用 window.STIR_ROLL 固定骰子
const stPc = (p) => Math.round(p * 100) + '%';
const stS = () => S.stir || (S.stir = { ev: [], cd: {}, seq: 0, day: 0, x: {} });
const stEv = (key) => S.stir && S.stir.ev.find(v => v.key === key);
const stOn = (id) => S.stir && S.stir.ev.find(v => v.id === id);
const stNpc = (id) => S.ents.find(e => e.def === id && !e.dead);
const HYO = () => (typeof twOf === 'function' ? twOf('huiyao').O : HY.O);   // 鎮上動靜只在灰窯鎮：讀灰窯鎮的治安（towns.js）
const shift = (k, n) => { if (typeof townShift === 'function') townShift(k, n); };
const repAdd = (f, n) => { if (typeof facRep === 'function' && SHL_DATA.FACTIONS[f]) return facRep(f, n, '鎮上的事');   // 破曉、天星、鴉衛（fac.js）
  if (typeof GUILD === 'undefined' || !GUILD[f]) return; const g = gd(f); g.rep = Math.round((g.rep + n) * 100) / 100; log(`${GUILD[f].n}聲望 +${n}（${Math.floor(g.rep)}）。`, 'good'); };
const GATE_OUT = [GATE_X, TOWN[3] + 3];
// 哪些鎮有鎮上動靜，一鎮一份：map 哪張圖、out 散場的人往哪走（城門）、cap 一天合計的機率上限、mCap 中事件的上限、perTown 同時幾件。
// 事件用 at 寫自己是哪個鎮的（沒寫＝灰窯鎮這一套，含 stir2.js 渡陰關與驛站的那幾件）；節流（同時幾件、一天新生幾件）各鎮分開算。其他五鎮在 stir3.js 登記
const STIR_TOWN = { huiyao: { map: 'wild', out: GATE_OUT, cap: SC.townDayCap, mCap: SC.mDayCap, perTown: SC.perTown } };
const stTown = (id) => STIR[id].at || 'huiyao';
const stOut = () => (Object.values(STIR_TOWN).find(T => T.map === mapId()) || STIR_TOWN.huiyao).out;
const STIR_END = [];   // 事件結束時通知：f(ev, res)（V2-CB 的廢墟可以掛在這裡）
const nightKey = () => hour() < 6 ? day() - 1 : day();
const wxNowEv = () => SHL_TIME.wxEventAt(S.t);
const foodIds = () => P.inv.filter(it => ITEMS[it.id] && ITEMS[it.id].t === 'food' && it.id !== 'quack_pill').map(it => it.id);
function stSpawn(ev, def, x, y, o) {
  const d = DEF[def], e = d.spr ? mkAni(d) : mkNpc(d);
  Object.assign(e, { id: ev.key + '_' + (ev.d.n = (ev.d.n || 0) + 1), sev: ev.key, at: [x, y], sr: 'stand', inv: [], gold: 0 }, o || {});
  e.x = x; e.y = y; S.ents.push(e); placeNear(e, x, y); return e;
}
function stWin(e, text, fl) { if (e) { say(e, text); UI.float(e.x, e.y, fl || '成了', '#8fd07f'); } log(text, 'good'); }
function stLose(e, text, fl) { if (e) { say(e, text); UI.float(e.x, e.y, fl || '沒成', '#ee6a5c'); } log(text, 'bad'); }
const left = (ev) => ev.until - day() + 1;
const shelfCut = (sh) => { const st = S.shops[sh]; if (st && st.length > 1) st.pop(); };

/* ---------- 十四件事 ---------- */
// 每件：n 名字、tier s／m、src town／wx／fac、bld 佔哪棟（節流）、days、p() 每天的機率、start、btn(ev, e) 頭上的按鈕、
// obj(ev, x, y, o) 撞物件、tick(ev) 每一步、neglect(ev) 沒人管的結局、tip 說明卡的「是什麼」與「不管會怎樣」、rumor 客棧傳聞
const STIR = {
  refugee: { n: '難民湧入', tier: 'm', src: 'town', bld: 'gate', days: 3,
    p: () => S.tide && S.tide.end && S.tide.end === day() - 1 ? 1 : 0,   // 自訂：獸潮剛退的隔天（第二版沒有舊版的受創日）
    start(ev) { [[77, 41], [78, 41], [79, 41], [80, 41]].forEach(([x, y], i) => stSpawn(ev, i % 2 ? 'stir_ref2' : 'stir_ref', x, y, { sr: 'sit' })); },
    btn(ev, e) {
      const n = foodIds().reduce((s, id) => s + countItem(id), 0), p = stTalk(), tried = ev.d.tried === day();
      return [{ ic: 'bread', label: n >= 5 ? '施粥（5 份吃的）' : '施粥 20 兩', dis: n < 5 && P.gold < 20, fn: () => {
        if (n >= 5) { let k = 5; for (const id of foodIds()) { const c = Math.min(k, countItem(id)); takeItems(id, c); k -= c; if (!k) break; } } else P.gold -= 20;
        lawDeed('alms', true); stWin(e, '「謝謝恩人！謝謝恩人！」', '施粥'); stEnd(ev, 'ok'); endTurn(10); } },
      { ic: 'ui_talk', label: `找鎮衙安置 ${stPc(p)}`, extra: '說服，4 小時', dis: tried, fn: () => actRing(240, '安置難民', () => {
        ev.d.tried = day(); gainProf('shuo', 6, 20);
        if (roll(p)) { stWin(e, '書吏答應在棚戶後頭騰一塊地給他們。', '安置'); stEnd(ev, 'ok'); } else stLose(e, '鎮衙說沒地方，明天再來。');
        passTime(240, {}); }) }];
    },
    neglect() { shift('O', -1); stS().x.theftT = day() + 5; log('難民散進了鎮上，這幾天門戶得看緊些。', 'bad'); },
    what: '南門內蹲著一排逃難的人。', bad: '秩序 −1，之後五天失竊多一倍。', rumor: '南門進來好些逃難的，鎮衙還沒管。' },

  theft: { n: '失竊', tier: 's', src: 'town', bld: 'hy_market', days: 2,
    p: () => { const O = HYO(); return O < 60 ? clamp(0.05 * (1 + (55 - O) / 15), 0, 0.15) * (stS().x.theftT >= day() ? 2 : 1) : 0; },
    pin: { np_qian: [66, 17] },
    start(ev) {
      stSpawn(ev, 'stir_wit', 71, 18, { sr: 'stand' });
      stSpawn(ev, 'stir_thief', 92, 29, { sr: 'thief', hid: 1, wp: 0 });
    },
    btn(ev, e) {
      const th = S.ents.find(x => x.sev === ev.key && x.def === 'stir_thief' && !x.dead);
      if (e.def === 'stir_wit' || e.def === 'np_qian') {
        const p = clamp(0.40 + 0.006 * profLv('zong') + 0.004 * profLv('tan'), 0, 0.95);
        return [{ ic: 'ui_rumor', label: `問看見的人 ${stPc(p)}`, extra: '半小時，只能問一次', dis: ev.d.asked || !th || !th.hid, fn: () => actRing(30, '打聽', () => {
          ev.d.asked = 1; gainProf('zong', 3);
          if (roll(p)) { th.hid = 0; const dx = th.x - e.x, dy = th.y - e.y; stWin(e, `「戴斗笠那個！往${Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? '東' : '西') : dy > 0 ? '南' : '北'}邊去了，走得飛快！」`, '有線索'); }
          else stLose(e, '「沒看清楚……一眨眼人就不見了。」');
          passTime(30, {}); }) }];
      }
      if (e === th && th.hid) { const p = stTalk(); return [{ ic: 'ui_talk', label: `盤問 ${stPc(p)}`, dis: ev.d.ask2 === day(), fn: () => { ev.d.ask2 = day(); if (roll(p)) { th.hid = 0; stWin(e, '他眼神一閃，袖子裡掉出一包天星的貨。', '露餡'); } else stLose(e, '「關你什麼事？」'); endTurn(); } }]; }
      if (e === th) {
        const p = clamp(0.35 + (attrVal('shen') - 10) * 0.05 + profLv('quan') * 0.006, 0.1, 0.9);
        return [{ ic: 'a_attack', label: `拿下 ${stPc(p)}`, extra: '撲上去扭住他', fn: () => {
          if (roll(p)) { P.gold += 15; lawDeed('return_item', true); repAdd('star', 2); stWin(e, '你把他按在地上，搜回了天星的貨。錢掌櫃賞你 15 兩。', '拿下'); e.sr = 'leave'; e.to = [79, 19]; stEnd(ev, 'ok'); }
          else { e.st = 'f'; e.anger = 30; stLose(e, '他一扭身掙脫，拔腿就跑！', '掙脫'); }
          endTurn(); } },
        { ic: 'parcel', label: '放他走（收封口錢）', cls: 'crime', fn: () => { const n = ri(5, 10); P.gold += n; if (typeof addKarma === 'function') addKarma(-2); say(e, '「算你識相。」'); log(`你收了 ${n} 兩，看著他溜出城門。`, 'crime'); e.sr = 'leave'; stEnd(ev, 'let'); endTurn(); } }];
      }
      return [];
    },
    neglect() { shelfCut('hy_market'); shift('P', -0.5); log('天星分號被偷的貨沒追回來，貨架空了一格。', 'bad'); },
    what: '錢掌櫃在店門口嚷著遭了賊；賊混在街上的人裡，走得比別人快。', bad: '天星分號少上架一樣貨，繁榮 −0.5。', rumor: '天星分號遭了賊，錢掌櫃正四處問人。' },

  med: { n: '藥鋪缺藥', tier: 'm', src: 'town', bld: 'hy_apoth', days: 3,
    p: () => stS().x.medT === day() ? 0.5 : TM.seasonOf(S.t) === 3 ? 0.04 : 0,
    pin: { np_baizhu: [68, 39] },
    start(ev) { [[63, 39], [64, 39], [65, 39]].forEach(([x, y]) => stSpawn(ev, 'stir_sick', x, y, { sr: 'sit' })); },
    btn(ev) {
      const a = Math.round(ITEMS.herb_zx.v * 6 * 1.6), b = Math.round(ITEMS.pot_hp.v * 3 * 1.6);
      const give = (id, n, pay) => () => { takeItems(id, n); P.gold += pay; lawDeed('give_potion', true); repAdd('xuanhu', 2); stWin(stNpc('np_baizhu'), `白大夫收下藥，付了你 ${pay} 兩：「總算能開方子了。」`, '+' + pay + ' 兩'); stEnd(ev, 'ok'); endTurn(); };
      return [{ ic: 'herb_zx', label: `交止血草 ×6・${a} 兩`, dis: countItem('herb_zx') < 6, fn: give('herb_zx', 6, a) },
        { ic: 'pot_hp', label: `交金創藥水 ×3・${b} 兩`, dis: countItem('pot_hp') < 3, fn: give('pot_hp', 3, b) }];
    },
    neglect() { stS().x.price = { b: 'hy_apoth', m: 1.3, until: day() + 2 }; stS().x.medT = day() + 1; log('回春藥鋪缺藥，藥價漲了三成。', 'bad'); },
    what: '回春藥鋪門口排著看病的人，櫃上的藥賣光了。', bad: '藥鋪藥價 ×1.3 三天。', rumor: '回春藥鋪缺藥，門口排了一串人。' },

  brawl: { n: '鬥毆', tier: 's', src: 'town', bld: 'hy_inn', days: 1,
    p: () => HYO() < 65 ? clamp(0.04 * (1 + (60 - HYO()) / 20), 0, 0.10) : 0,
    start() {},   // 17:00 才開打（tick）
    tick(ev) {
      if (!ev.d.on && (hour() >= 17 || ev.d.now)) {
        ev.d.on = S.t;
        stSpawn(ev, 'stir_brawl', 88, 23, { sr: 'brawl', foe: 1 }); stSpawn(ev, 'stir_brawl2', 89, 23, { sr: 'brawl', foe: -1 });
        [[87, 22], [90, 22], [88, 25], [90, 24]].forEach(([x, y]) => stSpawn(ev, 'stir_crowd', x, y, { sr: 'crowd' }));
        if (inTown(P.x, P.y)) log('廣場上有人打起來了！', 'bad');
      }
      if (ev.d.on && !ev.d.cops && S.t - ev.d.on >= 180) {   // 沒人管：差役來了兩個都抓
        ev.d.cops = 1; const gs = [stSpawn(ev, 'stir_sol', 85, 24, { n: '差役' }), stSpawn(ev, 'stir_sol', 86, 23)];
        say(gs[0], '都給我帶走！');
        for (const e of S.ents) if (e.sev === ev.key) { e.sr = 'leave'; e.to = e.def === 'stir_crowd' ? null : [83, 19]; }
        stEnd(ev, 'neglect', 1);
      }
    },
    btn(ev, e) {
      if (!ev.d.on || e.def === 'stir_crowd') return [];
      const p = stTalk(), q = clamp(0.3 + (attrVal('li') - 10) * 0.05 + profLv('quan') * 0.005, 0.1, 0.9), cool = ev.d.cool > S.t;
      const done = (how) => { shift('O', 0.5); if (how) P.gold += 8; S.npc.rfree = -1; stWin(e, how ? '兩人被你架開，喘著氣各自走了。看熱鬧的塞給你 8 兩。' : '兩人罵罵咧咧地散了。客棧老闆說今晚的酒錢算他的。', '散了'); for (const x of S.ents) if (x.sev === ev.key) x.sr = 'leave'; stEnd(ev, 'ok'); };
      const fail = () => { ev.d.cool = S.t + 60; P.hp = Math.max(1, P.hp - ri(2, 4)); UI.bump(e, P.x - e.x, P.y - e.y); stLose(e, '「滾開！關你屁事！」你挨了一拳。', '挨揍'); };
      return [{ ic: 'ui_talk', label: `勸架 ${stPc(p)}`, dis: cool, extra: cool ? '剛挨了罵，等一下再說' : '說服', fn: () => { gainProf('shuo', 6, 20); if (roll(p)) done(0); else fail(); endTurn(); } },
        { ic: 'w_hammer', label: `拉開 ${stPc(q)}`, extra: '膂力', fn: () => { if (roll(q)) done(1); else fail(); endTurn(); } }];
    },
    neglect() { if (rnd() < 0.5) shift('O', -0.5); log('差役把打架的兩個人都抓走了。', 'sys'); },
    what: '兩個人在廣場上對打，旁邊圍了一圈看熱鬧的（傍晚五點以後）。', bad: '3 小時後差役來把兩個都抓走；秩序可能 −0.5。', rumor: '聽說今晚廣場上有人要算帳。' },

  quack: { n: '假郎中', tier: 's', src: 'town', bld: 'hy_market', days: 2,
    p: () => { const x = stS().x.price; return x && x.b === 'hy_apoth' && x.m >= 1.3 && x.until >= day() ? 0.05 : 0; },
    start(ev) { stSpawn(ev, 'stir_quack', 79, 22, { sr: 'stand' }); stSpawn(ev, 'stir_crowd', 78, 23, { sr: 'crowd' }); stSpawn(ev, 'stir_crowd', 81, 23, { sr: 'crowd' }); },
    want: () => [[79, 21, O.QSTALL]],
    btn(ev, e) {
      if (e.def !== 'stir_quack') return [];
      const p = clamp(0.3 + 0.01 * profLv('yao') + 0.005 * profLv('cai'), 0.05, 0.95);
      return [{ ic: 'pot_zx', label: `揭穿 ${stPc(p)}`, extra: '嘗一顆，看你懂不懂藥', dis: ev.d.tried, fn: () => {
        ev.d.tried = 1; gainProf('yao', 2);
        if (roll(p)) { P.gold += 8; say(e, '「你、你血口噴人！」'); stWin(null, '你當眾說出那是麵粉搓的。郎中收攤溜了，被騙的人湊了 8 兩謝你。'); UI.float(e.x, e.y, '揭穿', '#8fd07f'); e.sr = 'leave'; stEnd(ev, 'ok'); }
        else stLose(e, '你嚼了半天，說不出哪裡不對。');
        endTurn(); } },
      { ic: 'parcel', label: '買一帖・5 兩', dis: P.gold < 5, fn: () => { P.gold -= 5; addItem('quack_pill', 1); say(e, '「一天一顆，包好！」'); log('你買了一帖百病丸。', 'sys'); endTurn(); } }];
    },
    neglect() { log('吃了百病丸的人鬧肚子，郎中早就走了。', 'bad'); },
    what: '廣場上多了一個擺攤賣藥的游方郎中。', bad: '吃了他的藥的人鬧肚子。', rumor: '廣場上來了個賣百病丸的，說是祖傳秘方。' },

  boar: { n: '野豬闖市', tier: 's', src: 'town', bld: 'hy_market', days: 1,
    p: () => { const w = S.tide; return (w && !w.end && w.next - day() <= 2) || tideOn() || TM.seasonOf(S.t) === 2 ? 0.04 : 0; },
    pin: { stall_veg: [79, 20] },
    start(ev) { stSpawn(ev, 'stir_boar', 81, 23, { sr: 'boar' }); },
    want: () => [[77, 19, O.SFALL]],
    btn(ev, e) {
      if (e.def !== 'stir_boar') return [];
      const p = clamp(0.35 + (attrVal('li') - 10) * 0.04 + profLv(weaponType()) * 0.006, 0.1, 0.92), f = foodIds();
      return [{ ic: 'a_attack', label: `打 ${stPc(p)}`, extra: '十分鐘', fn: () => actRing(10, '打野豬', () => {
        if (roll(p)) { addItem('meat', 2); stWin(e, '野豬哼了一聲倒下了。菜販塞給你兩塊肉。', '打倒'); e.dead = 1; e.gone = 1; stEnd(ev, 'ok'); }
        else { P.hp = Math.max(1, P.hp - ri(3, 6)); UI.bump(e, P.x - e.x, P.y - e.y); stLose(e, '野豬一頭撞在你腿上！', '被撞'); }
        passTime(10, {}); }) },
      { ic: 'meat', label: '拿吃的引出城門', extra: f.length ? '牠會跟著你' : '身上沒有吃的', dis: !f.length || e.sr === 'follow', fn: () => { takeItems(f[0], 1); e.sr = 'follow'; say(e, '哼哧哼哧……'); log(`你掰了一塊${ITEMS[f[0]].n}，野豬跟上來了。帶牠出南門。`, 'sys'); endTurn(); } }];
    },
    neglect() { shelfCut('hy_market'); log('野豬把早市的攤子拱得亂七八糟，天星分號今天少了一樣貨。', 'bad'); },
    what: '一頭野豬闖進了廣場，攤子被拱翻了。', bad: '天星分號少上架一樣貨一天。', rumor: '聽說今早有頭野豬從南門衝進來了。' },

  famine: { n: '糧荒', tier: 'm', src: 'town', bld: 'hy_board', days: 6,
    p: () => TM.seasonOf(S.t) === 3 && TM.dayOfSeason(S.t) <= 20 && stS().x.famY !== TM.yearOf(S.t) ? 0.015 : 0,
    pin: { hy_clerk: [68, 18] },
    start(ev) { stS().x.famY = TM.yearOf(S.t); ev.d.got = 0; [[63, 18], [64, 18], [65, 18]].forEach(([x, y]) => stSpawn(ev, 'stir_sick', x, y, { sr: 'sit', n: '等糧的人' })); },
    stage: (ev) => Math.min(2, Math.floor((day() - ev.born) / 2)),
    dawn(ev) {   // 鋪子的糧減半；最後一段有人餓倒在門口
      for (const r of S.shops.hy_market || []) if (ITEMS[r.id] && ITEMS[r.id].t === 'food') r.n = Math.ceil(r.n / 2);
      if (STIR.famine.stage(ev) === 2 && !ev.d.weak) { ev.d.weak = 1; [[62, 18], [66, 18]].forEach(([x, y]) => stSpawn(ev, 'stir_sick', x, y, { sr: 'lie', n: '餓倒的人', down: { how: 'hunger' }, ko: 1e9 })); }
    },
    btn(ev) {
      const f = foodIds(), n = Math.min(5, f.reduce((s, id) => s + countItem(id), 0)), haul = ev.d.haul === day();
      return [{ ic: 'bread', label: n ? `交糧 ×${n}・${n * 4} 兩` : '交糧（身上沒有吃的）', extra: `已收 ${ev.d.got}/10`, dis: !n, fn: () => {
        let k = n; for (const id of f) { const c = Math.min(k, countItem(id)); takeItems(id, c); k -= c; if (!k) break; }
        ev.d.got += n; P.gold += n * 4; STIR.famine.chk(ev, `書吏記下 ${n} 份，付了你 ${n * 4} 兩。`); endTurn(); } },
      { ic: 'bag', label: '去野外運一車糧・20 兩', extra: '4 小時，算 5 份；一天一次', dis: haul || P.gold < 20, fn: () => actRing(240, '運糧', () => { P.gold -= 20; ev.d.haul = day(); ev.d.got += 5; STIR.famine.chk(ev, '你從岔口的莊子運回一車糧。'); passTime(240, {}); }) }];
    },
    chk(ev, t) { const c = stNpc('hy_clerk'); if (ev.d.got >= 10) { stWin(c, t + '糧價穩住了。', '平糧'); stEnd(ev, 'ok'); } else { say(c || [P.x, P.y], t); log(t, 'good'); } },
    neglect() { shift('P', -1); log('糧荒拖了六天，鎮上有人餓倒，誰也忘不了這個冬天。', 'bad'); },
    what: '糧價一天比一天高，天星分號的糧架空了一半，門口排著等糧的人。分三段：缺糧、搶糧、平糧（各兩天）。', bad: '最後一段有人餓倒；繁榮 −1。', rumor: '今冬糧不夠吃，聽說糧價還要漲。' },

  corpse: { n: '鬧屍', tier: 'm', src: 'town', bld: 'hy_board', days: 3,
    p: () => { const G = S.npc && S.npc.graves; return G && G.some(g => g.died === day() - 1) ? 0.4 : 0; },   // 自訂：新墳的隔天四成（舊版看受創日）
    pin: { np_yabo: [66, 28] },
    start(ev) { ev.d.held = {}; ev.d.spots = [[57, 20], [55, 22]]; },
    want: (ev) => ev.d.spots.map(([x, y], i) => [x, y, O.DUGUP, i]),
    tick(ev) {
      const m = S.t % 1440, nk = nightKey();
      if (m === 1260 && !ev.d.held[nk] && ev.d.night !== nk) { ev.d.night = nk; ev.d.kill = 0; for (const [x, y] of ev.d.spots) { const c = spawnFoe('corpse', x + 1, y); c.sev = ev.key; placeNear(c, x + 1, y); } if (!inTown(P.x, P.y) || mdist(P, { x: 57, y: 21 }) < 30) log('西邊墳地那頭，有東西在土裡動。', 'bad'); }
      if (m === 300) { const rest = S.ents.filter(e => e.sev === ev.key && e.k === 'mon' && !e.dead); for (const e of rest) e.gone = e.dead = 1; if (rest.length) log('天快亮了，墳地的東西縮回了土裡。', 'bad'); }
    },
    kill(ev, e) { if (++ev.d.kill >= 2) STIR.corpse.hold(ev, '墳地的東西都打倒了。'); },
    hold(ev, t) { const nk = nightKey(); if (ev.d.held[nk]) return; ev.d.held[nk] = 1; for (const e of S.ents) if (e.sev === ev.key && e.k === 'mon' && !e.dead) e.gone = e.dead = 1; const n = Object.keys(ev.d.held).length; log(`${t}守住了第 ${n} 夜。`, 'good'); if (n >= 2) { stWin(stNpc('np_yabo'), '連著兩夜沒再出事，雅伯說可以安心了。', '守住'); stEnd(ev, 'ok'); } },
    btn(ev, e) {
      if (e.def !== 'np_yabo') return [];
      const nk = nightKey();
      return [{ ic: 'w_blade', label: '請人守今晚・15 兩', dis: P.gold < 15 || ev.d.held[nk], fn: () => { P.gold -= 15; STIR.corpse.hold(ev, '你出錢請了兩個窯工守墳。'); endTurn(); } }];
    },
    obj(ev, x, y, o) {
      if (o !== O.DUGUP) return false;
      UI.choice('翻開的墳土', '土是從裡面翻開的。', [['收屍重埋（1 小時）', () => actRing(60, '重埋', () => { lawDeed('bury_corpse', true); gainProf('fuz', 2); STIR.corpse.hold(ev, '你把翻出來的屍骨重新埋好，壓上了石頭。'); passTime(60, {}); })]]);
      return true;
    },
    neglect() { log('墳地鬧了三夜，鎮上人心惶惶。', 'bad'); },
    what: '西邊墳地的土被翻開，夜裡（九點以後）有東西爬出來。守住兩夜就平息。', bad: '鎮上人心惶惶。', rumor: '有人說夜裡看見墳地裡有東西在走。' },

  fire: { n: '走水', tier: 'm', src: 'town', bld: 'hy_market', days: 3,
    p: () => { const w = wxNowEv(); return w && w.kind === 'drought' && w.phase === 'strike' ? 0.02 : TM.seasonOf(S.t) === 1 ? 0.01 : 0; },
    pin: { np_qian: [73, 18] },
    start(ev) {
      ev.d.h = 2; ev.d.t = S.t;
      [[71, 18, 0], [70, 19, 1]].forEach(([x, y, i]) => stSpawn(ev, 'stir_help', x, y, { sr: 'bucket', leg: i }));
      for (const [x, id] of [[63, 'salt'], [64, 'bread'], [65, 'cloth']]) if (ITEMS[id]) S.gitems.push({ x, y: 17, id, n: 2, z: BIDX.hy_market, st: 0, stir: ev.key });
      if (inTown(P.x, P.y)) log('天星分號冒煙了！走水啦！', 'bad');
    },
    tiles(ev) {   // 正面那堵牆從窗口（71,16）往兩邊燒；火大了燒上屋頂
      const n = Math.max(0, Math.ceil(ev.d.h * 1.6)), row = []; for (let x = 62; x <= 73; x++) row.push([x, 16]); row.sort((a, b) => Math.abs(a[0] - 71) - Math.abs(b[0] - 71));
      const out = row.slice(0, n); if (ev.d.h >= 4) for (let x = 73 - Math.round(ev.d.h); x <= 73; x++) out.push([x, 8]);
      return out;
    },
    tick(ev) {
      if ((S.t - ev.d.t) % 120 === 0 && S.t > ev.d.t) { ev.d.h += 1; if (ev.d.h >= 7) STIR.fire.burn(ev); }
    },
    burn(ev) {
      const x = stS().x; x.ruin = { b: 'hy_market', until: day() + 3 };
      const b = BLD[BIDX.hy_market]; for (const e of S.ents.concat([P])) if (e.x >= b.x && e.x < b.x + b.w && e.y >= b.y && e.y < b.y + b.h) placeNear(e, 67, 18);
      S.gitems = S.gitems.filter(g => g.stir !== ev.key);
      log('天星分號燒塌了，只剩一片瓦礫。店要關三天重建。', 'bad'); shift('P', -1);
      stEnd(ev, 'neglect');
    },
    btn(ev, e) {
      if (e.def !== 'np_qian' || ev.d.goods) return [];
      return [{ ic: 'bag', label: '幫忙搶出貨物', extra: '1 小時', fn: () => actRing(60, '搬貨', () => { ev.d.goods = 1; P.gold += 10; S.gitems = S.gitems.filter(g => g.stir !== ev.key); stWin(e, '「謝了！」錢掌櫃塞給你 10 兩。', '+10 兩'); passTime(60, {}); }) }];
    },
    obj(ev, x, y, o) {
      if (o === O.WELL) {
        UI.choice('水井', P._water ? '你手上已經提著一桶水。' : '天星分號那頭火正大。', [[P._water ? '' : '打一桶水去救火', P._water ? null : () => actRing(10, '打水', () => { P._water = 1; UI.float(P.x, P.y, '提水', '#9fd3f0'); log('你提起一桶水，快去撞著火的牆。', 'sys'); passTime(10, {}); })],
          ['喝口水', () => { P.sat = Math.min(100, P.sat + 2); log('你喝了一口清涼的井水。'); endTurn(); }]]);
        return true;
      }
      if (!STIR.fire.tiles(ev).some(([a, b]) => a === x && b === y)) return false;
      if (!P._water) { log('火燒得正旺。去井邊打水來！', 'bad'); UI.float(x, y, '要水', '#ee6a5c'); return true; }
      actRing(20, '潑水', () => {
        P._water = 0; ev.d.h -= 1.5; UI.float(x, y, '嘩！', '#9fd3f0');
        if (ev.d.h <= 0) { lawDeed('alms', true); repAdd('star', 1); stWin(stNpc('np_qian'), '火撲滅了！錢掌櫃抓著你的手直道謝。', '滅了'); stEnd(ev, 'ok'); }
        else log(`火小了一些（還有 ${Math.ceil(ev.d.h / 1.5)} 桶左右）。`, 'good');
        passTime(20, {}); });
      return true;
    },
    neglect() {},
    what: '天星分號起火了，火從窗口往兩邊燒。去井邊打水（撞井），提到火場撞著火的牆潑上去。', bad: '燒成瓦礫，店關三天後重建；繁榮 −1。', rumor: '天星分號那頭冒煙了！' },

  typhoon: { n: '颶風前搶修', tier: 's', src: 'wx', bld: 'board', days: 1,
    wx: (w) => w && w.kind === 'typhoon' && w.phase === 'omen',
    until: (w) => day() + Math.max(0, w.strikeStart - TM.wdayOf(S.t) - 1),   // 舊版：做到來襲那天
    pin: { np_qian: [68, 17], np_baizhu: [68, 39], np_shigan: [102, 29], np_liu: [100, 20], np_pijiang: [78, 39] },
    btn(ev, e) {
      if (!STIR.typhoon.pin[e.def]) return [];
      return [{ ic: 'w_hammer', label: '幫忙釘窗', extra: '3 小時', fn: () => actRing(180, '釘木板', () => { stS().x.disc = day() + 6; stWin(e, '窗子都封好了。「這幾天來買東西，算你便宜一成。」', '封好'); stEnd(ev, 'ok'); passTime(180, {}); }) }];
    },
    neglect() { log('颶風來了，鎮上好幾扇窗被吹破。', 'bad'); },
    what: '颶風要來了，店家在門口往窗上釘木板。', bad: '窗子被吹破。', rumor: '天色不對，怕是颶風要來，大家都在釘窗。' },

  frost: { n: '寒流後凍傷', tier: 'm', src: 'wx', bld: 'hy_apoth', days: 3,
    wx: (w) => w && w.kind === 'cold' && w.phase === 'after' && w.day === 1,
    start(ev) { [[69, 39], [71, 39], [73, 39]].forEach(([x, y]) => stSpawn(ev, 'stir_sick', x, y, { sr: 'lie', n: '凍傷的人', down: { how: 'frost' }, ko: 1e9 })); },
    btn(ev, e) {
      if (!e.down) return [];
      const up = (t) => { e.down = null; e.ko = 0; e.st = 'n'; e.sr = 'leave'; e.to = [67, 38]; stWin(e, t, '暖過來了'); if (!S.ents.some(x => x.sev === ev.key && x.down && !x.dead)) stEnd(ev, 'ok'); endTurn(10); };
      return [{ ic: 'soup_qh', label: '餵驅寒湯', dis: !countItem('soup_qh'), fn: () => { takeItems('soup_qh', 1); up('他喝下熱湯，臉色慢慢回來了。'); } },
        { ic: 'wood', label: '生火取暖（柴 ×2）', dis: countItem('wood') < 2, fn: () => { takeItems('wood', 2); up('你生起一堆火，他的手腳慢慢有了知覺。'); } },
        { ic: 'ui_coin', label: '請大夫・5 兩', dis: P.gold < 5, fn: () => { P.gold -= 5; up('白大夫出來把他扶了進去。'); } }];
    },
    neglect() { shift('O', -1); if (rnd() < 0.5) stS().x.medT = day() + 1; log('凍傷的人沒人管，有人落下了病根。', 'bad'); },
    what: '寒流過後，藥鋪外躺著凍傷的人。給驅寒湯、生火或請大夫。', bad: '秩序 −1，藥鋪可能跟著缺藥。', rumor: '寒流過後，藥鋪外頭躺了好幾個凍傷的。' },

  road: { n: '颶風後斷路', tier: 's', src: 'wx', bld: 'road', days: 2,
    wx: (w) => w && w.kind === 'typhoon' && w.phase === 'after' && w.day === 1,
    start(ev) { stSpawn(ev, 'stir_cart', 84, 48, { sr: 'stand' }); },
    want: () => [[81, 50, O.FALLEN, 2], [82, 50, O.FALLEN, 1], [83, 50, O.FALLEN, 1], [84, 50, O.FALLEN, 1], [85, 50, O.FALLEN, 0]],   // 兩頭留著草地繞過去
    obj(ev, x, y, o) {
      if (o !== O.FALLEN) return false;
      const axe = P.inv.find(it => ITEMS[it.id] && ITEMS[it.id].wtype === 'fu');
      UI.choice('倒樹', axe ? '用斧頭把樹砍成幾段推到路邊。' : '要有斧頭（斧、鎚）才砍得開。旁邊的草地繞得過去。', [[axe ? '砍開（3 小時）' : '', axe ? () => actRing(180, '砍樹', () => { addItem('wood', 4); gainProf('fuz', 4); stWin(null, '路通了。鎮衙為清路付了你 15 兩。'); P.gold += 15; shift('O', 0.5); stEnd(ev, 'ok'); passTime(180, {}); }) : null]]);
      return true;
    },
    btn() { return []; },
    neglect() { log('倒樹拖了兩天才有人來清。', 'bad'); },
    what: '颶風過後，南門外的路上倒了一棵大樹（旁邊草地繞得過去）。要斧頭才砍得開。', bad: '路要兩天後才清。', rumor: '南門外的路叫倒樹堵了。' },

  lockdown: { n: '紅霧潮戒嚴', tier: 'm', src: 'wx', bld: 'trail', days: 3,
    wx: () => typeof mistPhase === 'function' && mistPhase(S.t) === 'strike',
    until: (w) => w && w.kind === 'redmist' ? day() + Math.max(0, w.strikeEnd - TM.wdayOf(S.t)) : 0,
    start(ev) { stSpawn(ev, 'stir_sol', 20, 59, { sr: 'stand' }); stSpawn(ev, 'stir_sol', 22, 57, { sr: 'stand' }); },
    want: () => [[19, 58, O.BARRI], [21, 58, O.BARRI]],
    tick(ev) {   // 來襲日不放人往枯骨獸徑
      if (S.t % 10 || regionName(P.x, P.y) !== '枯骨獸徑' || (typeof repOf === 'function' && repOf('dawn') >= 10)) return;   // 破曉聲望 10 放行（fac.js）
      P.x = 20; P.y = 56; const s = S.ents.find(e => e.sev === ev.key && !e.dead); if (s) say(s, '紅霧潮！前面封了，回去！'); log('巡防兵把你攔了回來：紅霧潮期間不放人往枯骨獸徑。', 'bad');
    },
    btn(ev, e) {
      if (e.def !== 'stir_sol') return [];
      return [{ ic: 'w_blade', label: '協防守夜・12 兩', extra: '4 小時；一天一次', dis: ev.d.g === day(), fn: () => actRing(240, '守夜', () => { ev.d.g = day(); P.fat = Math.min(100, P.fat + 14); P.gold += 12; ev.d.ok = 1; repAdd('dawn', 2); stWin(e, '「辛苦了。」兵塞給你 12 兩。', '+12 兩'); passTime(240, {}); }) }];
    },
    neglect() {},
    what: '紅霧潮來襲，往枯骨獸徑的路口設了拒馬與兵，不放人過去。', bad: '來襲期間過不去。', rumor: '紅霧潮要來了，獸徑那頭要封路。' },

  arms: { n: '獸潮前軍械急單', tier: 's', src: 'fac', bld: 'hy_smith', days: 2,
    p: () => { const w = S.tide; return w && !w.end && w.next - 2 === day() ? 0.5 : 0; },
    pin: { np_shigan: [100, 29] },
    btn(ev, e) {
      if (e.def !== 'np_shigan') return [];
      const a = Math.round(ITEMS.ore_fe.v * 6 * 1.4), units = [];
      for (const it of P.inv) if (ITEMS[it.id] && ITEMS[it.id].slot === 'main' && ITEMS[it.id].dmg) for (let i = eqCount(it.id); i < it.n && units.length < 2; i++) units.push(it.id);   // 身上拿著的不算
      const wv = units.reduce((s, id) => s + Math.round(ITEMS[id].v * 0.6 * 1.4), 0);
      const done = (t) => { repAdd('honglu', 2); stWin(e, t, '交貨'); stEnd(ev, 'ok'); endTurn(); };
      return [{ ic: 'ore_fe', label: `交粗鐵 ×6・${a} 兩`, dis: countItem('ore_fe') < 6, fn: () => { takeItems('ore_fe', 6); P.gold += a; done(`石師傅收了鐵，付你 ${a} 兩。`); } },
        { ic: 'w_blade', label: units.length >= 2 ? `交兵器 ×2・${wv} 兩` : '交兵器 ×2（不夠）', dis: units.length < 2, fn: () => { for (const id of units) takeItems(id, 1); P.gold += wv; done(`石師傅掂了掂，付你 ${wv} 兩：「守城的人用得上。」`); } }];
    },
    neglect() { log('軍械急單沒湊齊，獸潮來時守城的人手上的傢伙不夠。', 'bad'); },
    what: '獸潮要來了，石記鐵鋪門口貼了收兵器、收鐵的急單。', bad: '守城的人兵器不夠。', rumor: '石記在收兵器，說是獸潮要來了。' }
};

/* ---------- 生、滅 ---------- */
function stirStart(id, o) {
  const D = STIR[id], x = stS(), ev = { id, key: 'sv' + (++x.seq), born: day(), until: day() + D.days - 1, t0: S.t, d: {} };
  if (o && o.until) ev.until = o.until;
  x.ev.push(ev); x.cd[id] = day() + (D.tier === 'm' ? SC.mCd : SC.cd);
  if (D.start) D.start(ev);
  if (D.dawn) D.dawn(ev);
  for (const id in D.pin || {}) { const e = stNpc(id); if (e) e._path = null; }   // 被事件留住的鎮民照 stirAnchor 走過去，走到了才算在演（stPinned）
  stirSync(); return ev;
}
// res：ok 處理好了、neglect 沒人管（到期或燒掉）、let 放走了；quiet＝結局自己寫好了
function stirEnd(ev, res, keep) {
  const x = stS(), D = STIR[ev.id]; if (!x.ev.includes(ev)) return;
  x.ev.splice(x.ev.indexOf(ev), 1);
  if (res === 'ok') favorAdd(FV.EV[D.tier], 'ev');   // 第 37 批 7M：原本記 'stir'，訊息列直接印出「（stir）」
  else if (res === 'neglect' || res === 'let') {   // 沒人管：人緣的那一句併進結局那一句的尾巴（清晨幾件事一起到期，一件兩句會洗版）
    const dv = res === 'neglect' ? favorAdd(FV.NEGLECT, D.n + '沒人管', undefined, true) : 0, L0 = log; let n = 0;
    log = function (t, c) { return L0(dv && !n++ ? `${t}（人緣 −${-dv}）` : t, c); };
    try { D.neglect(ev); } finally { log = L0; }
    if (dv && !n) log(`${townName(fvTown())}人緣 −${-dv}（${D.n}沒人管）`, 'bad');
  }
  for (const e of S.ents) if (e.sev === ev.key) { if (e.k === 'mon') { if (!e.dead) e.gone = e.dead = 1; } else if (!keep && e.sr !== 'leave' && !e.gone) { e.sr = 'leave'; e.down = null; e.ko = 0; e.st = 'n'; } }
  S.gitems = S.gitems.filter(g => g.stir !== ev.key);
  for (const f of STIR_END) f(ev, res);
  stirSync(); UI.refresh();
}
const stEnd = stirEnd;
const busyOf = (town) => stS().ev.filter(v => STIR[v.id].src !== 'wx' && stTown(v.id) === (town || 'huiyao'));
function canStart(id) {
  const D = STIR[id], x = stS(), B = busyOf(stTown(id));
  if ((x.cd[id] || 0) > day() || stOn(id)) return false;
  if (x.ev.some(v => STIR[v.id].bld === D.bld)) return false;
  if (D.tier === 'm' && B.filter(v => STIR[v.id].tier === 'm').length >= SC.mMax) return false;
  if (D.src === 'town' && B.filter(v => STIR[v.id].src === 'town').length >= STIR_TOWN[stTown(id)].perTown) return false;
  if (D.src === 'fac' && B.some(v => STIR[v.id].src === 'fac')) return false;
  return true;
}
// 一個鎮擲一次（同一天生過了沒有由叫的人記）：有必發的先發，否則合計封頂後擲一次。生了就回事件代號
function stirRoll(at) {
  const T = STIR_TOWN[at], town = Object.keys(STIR).filter(id => STIR[id].src === 'town' && stTown(id) === at);
  const f = town.find(id => STIR[id].p() >= 1 && canStart(id));
  if (f) { stirStart(f); return f; }
  const cand = town.map(id => [id, canStart(id) ? STIR[id].p() : 0]).filter(c => c[1] > 0);
  const mSum = cand.reduce((a, c) => a + (STIR[c[0]].tier === 'm' ? c[1] : 0), 0);
  if (mSum > T.mCap) cand.forEach(c => { if (STIR[c[0]].tier === 'm') c[1] *= T.mCap / mSum; });
  let sum = cand.reduce((a, c) => a + c[1], 0); const sc = sum > T.cap ? T.cap / sum : 1; sum = Math.min(sum, T.cap);
  const u = window.STIR_ROLL ?? rnd(); let acc = 0;
  if (u < sum) for (const [id, p] of cand) { acc += p * sc; if (u < acc) { stirStart(id); return id; } }
  return '';
}
// 每天清晨（game.js dawn）：到期的跑結局 → 天象 → 強制 → 擲一次（合計封頂 0.30，中事件封頂 0.15） → 勢力
function stirDawn() {
  const x = stS(), d = day();
  if (x.x.ruin && x.x.ruin.until <= d) { log(`${BLD[BIDX[x.x.ruin.b]].n}重新蓋好了，照常開門。`, "sys"); x.x.ruin = null; stirSync(); }
  for (const ev of x.ev.slice()) {
    const D = STIR[ev.id]; if (D.at) continue;
    if (D.wx && !D.wx(wxNowEv()) && ev.id !== 'frost' && ev.id !== 'road') { stirEnd(ev, ev.d.ok ? 'ok' : 'neglect'); continue; }
    if (ev.until < d) stirEnd(ev, 'neglect');
    else if (D.dawn) D.dawn(ev);
  }
  if (window.STIR_OFF) return;
  const w = wxNowEv();
  for (const id in STIR) if (STIR[id].wx && STIR[id].wx(w) && canStart(id)) stirStart(id, { until: STIR[id].until && STIR[id].until(w) });
  if (x.day === d) return;
  if (stirRoll('huiyao')) x.day = d;
  for (const id in STIR) if (STIR[id].src === 'fac' && canStart(id) && roll(STIR[id].p())) stirStart(id);
}
// 每一步（game.js passTime）
const stMap = (ev) => STIR[ev.id].map || 'wild';   // 事件在哪張圖（V2-JE：渡陰關、驛站的事帶 map: 'guandao'）
function stirTick() {
  if (!S.stir) return;
  for (const ev of S.stir.ev.slice()) if (STIR[ev.id].tick && stMap(ev) === mapId()) STIR[ev.id].tick(ev);
  if (S.ents.some(e => e.gone)) S.ents = S.ents.filter(e => !e.gone);
}
KILL_HOOKS.push((e) => { const ev = e.sev && stEv(e.sev); if (ev && STIR[ev.id].kill) STIR[ev.id].kill(ev, e); });

/* ---------- 臨時的人怎麼動（game.js npcTurn 叫；回 false 照一般鎮民） ---------- */
const THIEF_WP = [[92, 29], [92, 21], [75, 21], [75, 29], [70, 30], [79, 30]];
function stirTurn(e) {
  if (!e.sev) return false;
  if (e.st === 'h' || (e.st === 'f' && e.sr !== 'thief')) return false;
  const ev = stEv(e.sev); if (!ev && e.sr !== 'leave') { e.sr = 'leave'; e.down = null; }
  switch (e.sr) {
    case 'leave': {   // 走到 to（沒給就出南門）就散；三小時還走不到也散
      const g = e.to || stOut(); e.lt = e.lt || S.t;
      if ((e.x === g[0] && e.y === g[1]) || mdist(e, { x: g[0], y: g[1] }) <= 1 || S.t - e.lt > 180) { e.gone = e.dead = 1; return true; }
      if (!stepTo(e, g[0], g[1]) && ++e._lw > 30) e.gone = e.dead = 1; return true;
    }
    case 'thief': {
      if (e.st === 'f') { if (--e.anger <= 0) e.st = 'n'; else if (S.t % 6) fleeStep(e); return true; }   // 跑三步歇一步：追得上
      const w = THIEF_WP[e.wp % THIEF_WP.length]; if (e.x === w[0] && e.y === w[1]) e.wp++; else stepTo(e, w[0], w[1]); return true;
    }
    case 'boar': {
      if (rnd() < .6) wander(e, e.at[0], e.at[1], 3);
      if (rnd() < .1) UI.emote(e, '哼！');
      return true;
    }
    case 'follow': {
      if (e.y >= TOWN[3] + 1) { stWin(e, '野豬跟出了南門，一頭鑽進草叢不見了。', '引走'); e.gone = e.dead = 1; if (ev) stirEnd(ev, 'ok'); return true; }
      if (mdist(e, P) > 1) stepTo(e, P.x, P.y); return true;
    }
    case 'brawl': {
      const o = S.ents.find(x => x.sev === e.sev && x.sr === 'brawl' && x !== e);
      if (o) { e.fx = o.x > e.x ? 1 : -1; if (rnd() < .35) UI.bump(e, Math.sign(o.x - e.x), 0); if (rnd() < .08) UI.emote(e, pick(['混帳！', '找死！', '來啊！'])); }
      return true;
    }
    case 'crowd': { if (rnd() < .06) UI.emote(e, pick(DEF[e.def].lines)); return true; }
    case 'bucket': {   // 井 ↔ 火場來回
      const to = e.leg ? [72, 17] : [82, 24];
      if (mdist(e, { x: to[0], y: to[1] }) <= 1) { e.leg = e.leg ? 0 : 1; if (!e.leg) UI.float(e.x, e.y, '嘩！', '#9fd3f0'); } else stepTo(e, to[0], to[1]);
      return true;
    }
    case 'lie': return true;
    default: {   // stand／sit：回到自己的位置
      if (e.x !== e.at[0] || e.y !== e.at[1]) { if (!stepTo(e, e.at[0], e.at[1])) e.at = [e.x, e.y]; }
      else if (e.sr === 'stand' && rnd() < .04) UI.emote(e, pick(DEF[e.def].lines));
      return true;
    }
  }
}
// 被事件留在某處的鎮民（anchorOf 先問這裡）：店主站門口、書吏站在等糧的人旁邊；店燒掉的那三天掌櫃站在瓦礫前
function stirAnchor(d) {
  if (!S.stir) return null;
  for (const ev of S.stir.ev) { const p = STIR[ev.id].pin; if (p && p[d.id] && (ev.id !== 'brawl')) return [0, p[d.id][0], p[d.id][1], 0]; }
  const r = S.stir.x.ruin; if (r && d.shop === r.b) { const b = BLD[BIDX[r.b]], [dx, dy] = b.doors[0]; return [0, dx + 1, dy + 2, 1]; }
  return null;
}
// 被事件留住、而且已經走到位（兩格內）的鎮民：走到之前不出事件的按鈕與記號
const stPinned = (e, v) => { const p = STIR[v.id].pin; return !!(p && p[e.def] && v.id !== 'brawl' && mdist(e, { x: p[e.def][0], y: p[e.def][1] }) <= 2); };
const stInvolved = (e) => { if (e.sev) return !e.hid && !e.mute && e.sr !== 'leave' && e.sr !== 'crowd' && e.sr !== 'bucket'; if (!S.stir) return false; return S.stir.ev.some(v => stPinned(e, v)); };

/* ---------- 撞人：頭上的按鈕 ---------- */
function stBtns(e, h) {
  const out = []; if (!S.stir) return out;
  for (const ev of S.stir.ev) {
    if (e.sev && e.sev !== ev.key) continue;
    const D = STIR[ev.id]; if (!e.sev && !(D.pin && D.pin[e.def] && (ev.id === 'brawl' || stPinned(e, ev)))) continue;
    for (const b of D.btn(ev, e) || []) {
      const act = 'st' + out.length; HB[act] = [b.ic || 'ui_talk', b.label];
      out.push({ act, label: b.label, extra: b.extra, dis: b.dis, cls: b.cls });
      h.on[act] = function () { const r = b.fn(); if (typeof r === 'string') this.line = r; };
    }
  }
  return out;
}
function stirPanel(e) {
  closePanel(); const d = DEF[e.def];
  headOpen({ kind: 'ent', e, line: e.down ? '……好冷……' : pick(d.lines), on: {},
    rows() { const r = stBtns(e, this); return [r.length ? r : [{ act: 'stbye', label: '走開' }]]; } });
  HEAD.on.stbye = () => headClose();
}
const _stInteract = UI.interact;
UI.interact = (e) => {
  if (e.sr === 'thief' && e.st === 'f') { e.st = 'n'; e.anger = 0; UI.float(e.x, e.y, '堵住了', '#f2c94d'); }   // 追上了：他被你堵住
  if (e.sev && !isHostile(e)) return stirPanel(e);
  _stInteract(e);
  if (!e.sev && HEAD && HEAD.e === e && stInvolved(e)) { const h = HEAD, r0 = h.rows; h.rows = function () { const r = r0.call(this), b = stBtns(e, this); if (b.length) r[0] = b.concat(r[0]); return r; }; headRender(); }
};
// 撞物件：井、著火的牆、倒樹、翻開的墳土
const _stObj = interactObj;
interactObj = function (x, y) {
  if (S.stir) { const o = OB[K(x, y)]; for (const ev of S.stir.ev) if (typeof STIR[ev.id].obj === 'function' && stMap(ev) === mapId() && STIR[ev.id].obj(ev, x, y, o)) return; }
  return _stObj(x, y);
};
const _stUse = useItem;
useItem = function (idx) { const q = P.inv[idx] && P.inv[idx].id === 'quack_pill'; _stUse(idx); if (q) log('……嚼起來一股麵粉味。百病丸是麵粉搓的。', 'bad'); };

/* ---------- 價錢、開門 ---------- */
PRICE_MULTS.push((e, id) => {
  const sh = shopOf(e), x = S.stir && S.stir.x; if (!x) return 1; let m = 1;
  if (x.price && x.price.b === sh && x.price.until >= day()) m *= x.price.m;
  if (x.disc >= day()) m *= 0.9;
  const f = stOn('famine'); if (f && sh === 'hy_market' && ITEMS[id] && ITEMS[id].t === 'food') m *= [1.25, 1.5, 1.75][STIR.famine.stage(f)];   // 自訂：舊版整段 ×1.5，第二版分三段
  return m;
});
const stirShut = (sh) => !!(S && S.stir && S.stir.x.ruin && S.stir.x.ruin.b === sh);

/* ---------- 擺設寫回地圖、頭上的「！」 ---------- */
let ST_KS = [], ST_KEY = '';
const ST_WALLK = new Set();   // 燒塌的店外牆那一圈（門除外）：瓦礫畫出來，但照樣擋路（game.js passable）
function stWant() {
  const out = [], x = S.stir; if (!x) return out;
  for (const ev of x.ev) if (STIR[ev.id].want && stMap(ev) === CUR_MAP) out.push(...STIR[ev.id].want(ev));
  if (x.x.ruin && CUR_MAP === 'wild') {
    const b = BLD[BIDX[x.x.ruin.b]];
    for (let yy = b.y; yy < b.y + b.h; yy++) for (let xx = b.x; xx < b.x + b.w; xx++) {
      const k = K(xx, yy), o = OB[k], edge = xx === b.x || yy === b.y || xx === b.x + b.w - 1 || yy === b.y + b.h - 1;
      if ((edge && (o === O.BURNT || o === b.wall || o === O.WIN_H || o === O.WIN_S || o === O.DOOR || o === O.WALL_T || o === O.WALL_R)) || (!edge && (!o || o === O.BURNT) && h2(xx, yy, 213) < .22)) out.push([xx, yy, O.BURNT, (h2(xx, yy, 214) * 3) | 0, edge && !b.doors.some(([dx, dy]) => dx === xx && dy === yy) ? 1 : 0]);
    }
  }
  return out;
}
function stirSync() {
  if (!S) return;
  if (!OBJSPR[O.BURNT]) buildStirSprites();
  const want = stWant(), key = want.map(w => w.join(',')).join(';');
  if (key !== ST_KEY || !ST_KS.every(([k, o]) => OB[k] === o)) {
    for (let i = ST_KS.length - 1; i >= 0; i--) { const [k, o, o0, v0] = ST_KS[i]; if (OB[k] === o) { OB[k] = o0; if (v0 === undefined) delete OVAR[k]; else OVAR[k] = v0; } }
    ST_KS = []; ST_KEY = key; ST_WALLK.clear();
    for (const [xx, yy, o, v, wall] of want) { const k = K(xx, yy); if (wall) ST_WALLK.add(k); if (OB[k] === o) continue; ST_KS.push([k, o, OB[k], OVAR[k]]); OB[k] = o; if (v !== undefined) OVAR[k] = v; }
  }
  for (let i = LIGHTS.length - 1; i >= 0; i--) if (LIGHTS[i].stir) LIGHTS.splice(i, 1);
  const f = stOn('fire'); if (f && CUR_MAP === 'wild') LIGHTS.push({ x: 70, y: 16, r: 2 + f.d.h * .6, o: 0, stir: 1 });
  const c = stOn('corpse'); if (c && CUR_MAP === 'wild' && isNight()) for (const [x, y] of c.d.spots) LIGHTS.push({ x, y, r: 1.4, o: 0, stir: 1 });   // 墳地翻開的土透著一點光
  const now = performance.now();
  if (S.stir && S.stir.ev.length) for (const e of S.ents) if (!e.dead && stInvolved(e) && !(e._mk && e._mk.c !== 'stir' && e._mk.until > now)) e._mk = { c: 'stir', until: now + 400 };
}
GLYPH.stir = [['.##.', '.##.', '.##.', '.##.', '....', '.##.'], '#ffc23a'];

/* ---------- 火、煙、木板、告示（render.js 光影前畫） ---------- */
function stirFx(now, x0, y0, x1, y1) {
  if (!S.stir || CUR_MAP !== 'wild') return;
  const at = (x, y) => [x * 16 - camx, y * 16 - camy], vis = (x, y) => x >= x0 - 1 && x <= x1 + 1 && y >= y0 - 2 && y <= y1 + 1;
  const f = stOn('fire');
  if (f) for (const [x, y] of STIR.fire.tiles(f)) {
    if (!vis(x, y)) continue; const [sx, sy] = at(x, y), fr = ((now / 140 + x * 3) | 0) % 2;
    R(vg, 'rgba(24,12,8,.65)', sx, sy - 2, 16, 16); R(vg, 'rgba(232,103,46,.25)', sx - 2, sy + 12, 20, 4);   // 燒黑的牆、地上的火光
    flame(vg, sx + 1, sy + 13, fr, 1); flame(vg, sx + 6, sy + 8, 1 - fr, 1); flame(vg, sx + 10, sy + 12, fr, f.d.h > 3);
    if (f.d.h > 3) flame(vg, sx + 4, sy + 1, 1 - fr, 1);
    for (let i = 0; i < 4; i++) { const t = ((now / 1100 + i / 4 + x * .37) % 1), r = 3 + t * 9; vg.fillStyle = `rgba(52,48,54,${.75 * (1 - t)})`; vg.fillRect(Math.round(sx + 8 + Math.sin(t * 5 + x) * 3 + t * 8 - r / 2), Math.round(sy - 6 - t * 34 - r / 2), Math.round(r), Math.round(r)); }
  }
  const ty = stOn('typhoon');
  if (ty) {
    const frac = clamp(.45 + (S.t - (ty.t0 || S.t)) / 600, .45, 1);   // 一開始釘了一半，越晚釘得越多
    for (const id of ['hy_market', 'hy_apoth', 'hy_smith', 'hy_inn', 'hy_leather']) BLD[BIDX[id]].wins.forEach(([x, y], i) => {
      if (!vis(x, y) || (ty.d.ok ? 0 : h2(x, y, 7) > frac)) return; const [sx, sy] = at(x, y);
      R(vg, OUT, sx + 1, sy + 3, 14, 4); R(vg, '#b5804f', sx + 2, sy + 4, 12, 2); R(vg, OUT, sx + 1, sy + 9, 14, 4); R(vg, '#a36f44', sx + 2, sy + 10, 12, 2); R(vg, '#3a3430', sx + 4, sy + 5, 1, 1); R(vg, '#3a3430', sx + 11, sy + 11, 1, 1);
    });
  }
  if (stOn('arms') && vis(99, 28)) { const [sx, sy] = at(99, 28); R(vg, OUT, sx + 3, sy + 1, 10, 12); R(vg, '#efe6cf', sx + 4, sy + 2, 8, 10); for (let i = 0; i < 4; i++) R(vg, '#3a3430', sx + 5, sy + 4 + i * 2, 6 - (i % 2) * 2, 1); R(vg, '#b03a3a', sx + 9, sy + 9, 2, 2); }
  for (const e of S.ents) if (e.sev && e.down && !e.dead && vis(e.x, e.y)) { const [sx, sy] = at(e.x, e.y); glyph(GLYPH.stir[0], GLYPH.stir[1], sx + 6, sy - 4); }   // 躺著的人（drawEnt 不畫記號）
  if (P._water && f) { const p = rpos(P, now), sx = Math.round(p[0] * 16 - camx), sy = Math.round(p[1] * 16 - camy); R(vg, OUT, sx + 11, sy + 4, 5, 6); R(vg, '#8a5c34', sx + 12, sy + 5, 3, 4); R(vg, '#9fd3f0', sx + 12, sy + 5, 3, 1); }
}

/* ---------- 左上角那一行、說明卡、傳聞 ---------- */
function stirTags() {
  if (!S.stir) return '';
  return S.stir.ev.filter(ev => stMap(ev) === mapId()).map(ev => { const n = left(ev); return `<span class="stirl"${tipAt('stir:' + ev.key)}>鎮上：${STIR[ev.id].n}，${n > 1 ? `還有 ${n} 天` : '今天'}</span>`; }).join('');
}
TIPS.stir = (key) => {
  const ev = stEv(key); if (!ev) return { t: '鎮上', what: '這件事已經過去了。' };
  const D = STIR[ev.id], n = left(ev);
  return { t: '鎮上：' + D.n, what: D.what, now: '頭上有「！」的人可以撞上去處理；按鈕上寫著成數。' + (ev.id === 'famine' ? `已收 ${ev.d.got || 0}/10 份糧。` : ''),
    left: n > 1 ? `還有 ${n} 天。` : '今天就過去了。', fix: '沒人管的話：' + D.bad };
};
RUMOR_NAME.stir = '鎮上';
const _stRumor = rumorNew;
rumorNew = function () {
  const ev = onWild() && S.stir && S.stir.ev.find(v => !S.npc.heard.some(h => h.sk === v.key));
  if (ev) { const r = { d: day(), kind: 'stir', text: STIR[ev.id].rumor, sk: ev.key }; S.npc.heard.push(r); if (S.npc.heard.length > 30) S.npc.heard.shift(); return r; }
  return _stRumor();
};
