'use strict';
/* V2-UB 南山北半的三件事（登記在 revt.js 的 REVT，大區 nanshan；排程由框架定）與五種路上遇到的人。
 *   火山悶響（炎州，4 天）：落灰變重（炎州天天灰雨）、礦上封了（礦道口、熔道都下不去）、一段岩漿漫過往基山村的路、祝火台前擺了祈福壇。
 *     能做的（都算「安山」的分）：替基山村背救急的貨（鎮上灰餅攤旁撿、交給基山村的婦人或老村長，一天一擔，+1）、
 *     到礦場把困住的赤銅礦車推出來（兩輛，各 +1）、找卜祝做大卜（卜骨、硫磺、黑炭各一，+2，一次）、祈福壇上香（一天一次，+1）。
 *     結束時照分數擲：分越多越可能「只是悶響」；不然噴了：基山村的田埋一半灰（十天）、炎州吃的貴三成（十天）。
 *   狐火引路（青丘，3 天）：夜裡（19–5 時）粉紅的狐火在堂庭村三個林口晃，引的是牲口和大人（不引小孩）。
 *     能做的：跟著狐火走到底（真相照世界骰子：墮了的狐，打掉；或一隻寂寞的老狐，陪牠一下）；或在三個林口掛上桂枝（果農那裡討），狐火就進不來。
 *     不管：事完了，堂庭村少兩頭羊、被引進林子的大人天亮在林邊找到，呆了好幾天；青丘的棪木果貴三成（十天）。
 *   天狗食日（甘淵，1 天，只在夏天；一年最多一兩次）：07–17 時天暗得像黃昏，崖上一個黑影；夜裡的東西出來；射日宗在觀日台朝黑影放箭。
 *     能做的：找宗主或撞黑影，射三箭——中一箭，日頭就回來了（賞錢、日影石、射日宗聲望）。不管：那一天甘淵的野地多出夜裡的東西。
 *   路上遇到（每張圖每天最多一次，白天在野地走時擲）：迷路的採果人（其實是狐）、賣「真狐尾」的騙子（青丘）、背灰餅上山還願的老人、
 *     礦上偷赤銅的小偷（炎州）、射偏的箭帶來一封信（甘淵）。
 * 存檔 S.nsa.ev[事件:起日] = { pts, done, … } 這一次做了什麼；S.nsa.ro[事件] = { start, res, until } 結果與後續；S.nsa.enc { 圖: 哪天 } 路上遇過。
 * 測試鉤：window.REVT_FORCE（框架的）；NSA_FORCE.after = { id, start, end } 讓「剛結束的那一次」是這個；NSA_FORCE.enc＝'picker'|'con'|'elder'|'thief'|'arrow' 下一步就遇到；
 *   NSA_FORCE.volc（true 只是悶響、false 噴）；NSA_FORCE.fox（'old'|'bad'）。 */

REVT.nsa_volc = { n: '火山悶響', region: 'nanshan', maps: ['yanzhou'], len: 4, tag: (e) => `火山悶響・第 ${e.day} 天`,
  what: '祝融山這幾天一直在悶響，灰落得厲害，礦上封了，往基山村的路被岩漿漫過一段。', rumor: '祝融山在悶響，炎州的人怕要噴' };
REVT.nsa_fox = { n: '狐火引路', region: 'nanshan', maps: ['qingqiu'], len: 3, tag: (e) => `狐火引路・第 ${e.day} 夜`,
  what: '這幾夜堂庭村的林口有粉紅的狐火在晃，牲口跟著走，大人也有被引進林子的。', rumor: '青丘的狐火在引人' };
REVT.nsa_ecl = { n: '天狗食日', region: 'nanshan', maps: ['ganyuan'], len: 1, season: [1], tag: () => '天狗食日',
  what: '甘淵的日頭被天狗咬了，白天黑得像黃昏，射日宗的人在觀日台放箭。', rumor: '甘淵那邊天狗食日' };

const nsaEvRec = (id, ev) => { const s = nsaS(), k = id + ':' + ev.start; if (!s.ev[k]) s.ev[k] = { id, start: ev.start, end: ev.end, pts: 0, done: 0, d: {} }; return s.ev[k]; };
// 剛結束的那一次（十天內）：先看記下來的，再看排程
function nsaEvLast(id, within) {
  const f = nsaF('after'); if (f && f.id === id) return f;
  const s = nsaS(), d = day(); let best = null;
  for (const k in s.ev) { const r = s.ev[k]; if (r.id === id && r.end <= d && d - r.end <= within && (!best || r.end > best.end)) best = r; }
  if (!best) for (let k = Math.floor((d - 1) / REVT_CFG.slot) + 1; k >= Math.floor((d - 1) / REVT_CFG.slot) - 2; k--) { const sl = revtSlot('nanshan', k); if (sl && sl.id === id && sl.end <= d && d - sl.end <= within) { best = sl; break; } }
  return best;
}
// 結果：第一次問到時擲一次，記住
function nsaEvResult(id, within, roll) {
  const L = nsaEvLast(id, within); if (!L) return null;
  const s = nsaS(), o = s.ro[id];
  if (o && o.start === L.start) return o.until > day() ? o : null;
  const rec = s.ev[id + ':' + L.start] || { pts: 0, done: 0, d: {} };
  const res = roll(rec, L); s.ro[id] = { start: L.start, res, until: L.end + 10, told: 0 };
  return s.ro[id];
}

/* ---------- 一、火山悶響 ---------- */
const NSA_VO = { cargo: [52, 31], copper: [[18, 44], [22, 45]], alt: [63, 37], flow: [39, 40, 41, 42, 43, 44].map(x => [x, 50]), ash: [[48, 40], [55, 27], [44, 53], [66, 46], [36, 47]],
  field: [[33, 52], [36, 53], [38, 55], [33, 57], [46, 56], [48, 58], [44, 61], [36, 60]], div: { yzu_bone: 1, yzu_sulfur: 1, yzu_coal: 1 }, base: 0.15, per: 0.14, food: 1.3 };
const nsaVo = () => revtOn('nsa_volc');
const nsaVoRec = () => { const e = nsaVo(); return e ? nsaEvRec('nsa_volc', e) : null; };
const nsaVoChance = (pts) => clamp(NSA_VO.base + pts * NSA_VO.per, NSA_VO.base, 0.95);
const nsaVoRes = () => nsaEvResult('nsa_volc', 10, (rec, L) => { const f = nsaF('volc'); return (f !== undefined ? f : wr('nsa:volc', L.start, 0) < nsaVoChance(rec.pts)) ? 'rumble' : 'erupt'; });
const nsaVoPt = (n, why) => { const r = nsaVoRec(); if (!r) return; r.pts += n; log(`${why}（安山 +${n}，共 ${r.pts}：只是悶響的機會 ${Math.round(nsaVoChance(r.pts) * 100)}%）`, 'good'); };
// 火山悶響的那幾天炎州落灰（測試強制的天候不動）
{ const W0 = SHL_TIME.weatherHere; SHL_TIME.weatherHere = function (t, loc) { if (!loc && S && mapId() === 'yanzhou' && nsaVo() && !SHL_TIME._forced().wx) return 'heavyfog'; return W0.apply(this, arguments); }; }
PRICE_MULTS.push((e, id) => { if (mapId() !== 'yanzhou' || !ITEMS[id] || ITEMS[id].t !== 'food') return 1; const r = nsaVoRes(); return r && r.res === 'erupt' ? NSA_VO.food : 1; });
// 礦上封了
{ const A = ODEF[O.YZU_ADIT], U0 = A.use, H0 = A.hint;
  A.use = function (x, y, k) { if (mapId() === 'yanzhou' && nsaVo()) return UI.info('礦道口', '礦道口拉了一條麻繩，掛著紅布條。礦工頭蹲在旁邊：「山在響，礦上封了。等它靜下來再說。」\n（困在礦場的礦車，倒是可以幫著推出來。）'); return U0.call(this, x, y, k); };
  A.hint = function (k, x, y) { return mapId() === 'yanzhou' && nsaVo() ? { how: '撞上去', act: '看', t: '', st: '山在響，礦上封了', off: true } : H0.call(this, k, x, y); };
}
Object.assign(ODEF[O.NSA_CARGO], {
  use() {
    const r = nsaVoRec(); if (!r) return UI.info('一擔貨', '一擔捆好的貨，沒人要了。');
    if (r.d.cargo === day()) return log('今天的那一擔已經有人背走了。');
    if (countItem('nsa_cargo')) return log('你身上已經有一擔了。送到基山村去。');
    addItem('nsa_cargo', 1); r.d.cargo = day(); log('你把一擔水囊和灰餅扛上肩。基山村在南邊，路被岩漿漫過一段——繞過去。', 'sys'); UI.refresh();
  },
  hint() { const r = nsaVoRec(); return { how: '撞上去', act: '背貨', t: '', st: r && r.d.cargo === day() ? '今天背過了' : '送去基山村・安山 +1', off: !r || r.d.cargo === day() }; }
});
Object.assign(ODEF[O.NSA_COPPER], {
  use(x, y, k) {
    const r = nsaVoRec(); if (!r) return UI.info('礦車', '一輛空礦車。');
    const i = NSA_VO.copper.findIndex(([a, b]) => Math.abs(a - x) <= 1 && Math.abs(b - y) <= 1); r.d.cu = r.d.cu || [];
    if (r.d.cu.includes(i)) return log('這輛已經推出來了。');
    actRing(60, '推礦車', () => { passTime(60, { fat: 8 }); if (S.over) return; r.d.cu.push(i); yzuS().heat = Math.min(100, yzuS().heat + 15); addItem('yzu_ore', 2); nsaVoPt(1, '你把困在落石後面的礦車一寸一寸推了出來，礦工頭塞給你兩塊礦'); UI.refresh(); });
  },
  hint(k) { const r = nsaVoRec(); return { how: '撞上去', act: '推出礦車', t: '1 小時', st: '熱・安山 +1', off: !r }; }
});
Object.assign(ODEF[O.NSA_PRAYALT], {
  use() {
    const r = nsaVoRec(); if (!r) return UI.info('祈福壇', '香灰冷了。');
    if (r.d.pray === day()) return log('你今天上過香了。');
    actRing(30, '上香', () => { passTime(30, { safe: 1 }); if (S.over) return; r.d.pray = day(); nsaVoPt(1, '你在祈福壇前點了三炷香，跟著祝部的人跪了半個時辰'); UI.refresh(); });
  },
  hint() { const r = nsaVoRec(); return { how: '撞上去', act: '上香', t: '30 分', st: r && r.d.pray === day() ? '今天上過了' : '一天一次・安山 +1', off: !r || r.d.pray === day() }; }
});
Object.assign(ODEF[O.NSA_FLOW], { use() { UI.info('漫過路的岩漿', '一舌岩漿從北邊的山腳淌下來，漫過往基山村的路，表面結了黑殼，底下還是紅的。\n繞過去。'); }, hint() { return { how: '撞上去', act: '看', t: '', st: '過不去，繞路', off: true }; } });
Object.assign(ODEF[O.NSA_ASHPILE], { use() { UI.info('灰堆', '厚厚一堆火山灰，一腳踩下去沒到腳踝。'); }, hint() { return { how: '走上去', act: '', t: '', st: '', off: true }; } });
function nsaVoSync() {
  const m = mapId(), on = m === 'yanzhou' && nsaVo();
  nsaDeco('volc', on ? [...NSA_VO.flow.map(([x, y]) => [x, y, O.NSA_FLOW, 0, 2]), ...NSA_VO.ash.map(([x, y]) => [x, y, O.NSA_ASHPILE, 1]), [NSA_VO.cargo[0], NSA_VO.cargo[1], O.NSA_CARGO], [NSA_VO.alt[0], NSA_VO.alt[1], O.NSA_PRAYALT, 0, 1.4],
    ...NSA_VO.copper.map(([x, y]) => [x, y, O.NSA_COPPER])] : null);
  const r = m === 'yanzhou' && !on ? nsaVoRes() : null;
  nsaDeco('volcafter', r && r.res === 'erupt' ? NSA_VO.field.map(([x, y], i) => [x, y, O.NSA_ASHPILE, i % 2]) : null);
  if (r && !r.told && !P._away) { r.told = 1; log(r.res === 'erupt' ? '【火山悶響】祝融山噴了一回。火山灰落了一天一夜，基山村的田埋了一半，炎州吃的東西貴了三成。' : '【火山悶響】山悶響了幾天，又靜下來了。礦上重新開了，基山村的人說是有人去上了香。', r.res === 'erupt' ? 'bad' : 'good'); }
}
// 背去基山村、找卜祝大卜
Object.assign(HB, { nsa_cargo: ['nsa_cargo', '交貨'], nsa_div: ['yzu_bone', '大卜'], nsa_guizhi: ['nsa_guizhi', '討桂枝'], nsa_ecl: ['gy2_arrow', '射天狗'] });
WK_TALK.push((e) => {
  const d = e.def, o = [], r = nsaVoRec();
  if (r && (d === 'yzu_villw' || d === 'yzu_elder')) o.push({ act: 'nsa_cargo', label: '交救急的貨', extra: countItem('nsa_cargo') ? '安山 +1・10 兩' : '鎮上灰餅攤旁有一擔', dis: !countItem('nsa_cargo') });
  if (r && d === 'yzu_buzhu') o.push({ act: 'nsa_div', label: '請卜祝大卜', extra: r.d.div ? '卜過了' : '卜骨、硫磺、黑炭各一・安山 +2', dis: !!r.d.div || !Object.entries(NSA_VO.div).every(([i, n]) => countItem(i) >= n) });
  if (d === 'qq2_farmer' && nsaFx()) o.push({ act: 'nsa_guizhi', label: '討三枝桂枝', extra: P.gold >= 6 ? '6 兩・掛在林口' : '銀兩不足', dis: P.gold < 6 });
  if (d === 'gy2_master' && nsaEc()) o.push({ act: 'nsa_ecl', label: '射天狗的影子', extra: nsaEcRec().shot ? '日頭回來了' : '三箭・中一箭就好', dis: !!nsaEcRec().shot || !!nsaEcRec().tried });
  return o;
});
Object.assign(WK_ON, {
  nsa_cargo() { if (!countItem('nsa_cargo')) return; takeItems('nsa_cargo', 1); P.gold += 10; this.line = '「水！灰餅！」她接過去就往屋裡搬：「這幾天井裡的水都是灰。」（10 兩）'; nsaVoPt(1, '你把一擔救急的貨背到了基山村'); UI.refresh(); },
  nsa_div() {
    const r = nsaVoRec(); if (!r || r.d.div) return; for (const [i, n] of Object.entries(NSA_VO.div)) takeItems(i, n); r.d.div = 1; passTime(30, { safe: 1 });
    this.line = '卜祝把骨頭埋進硫磺與炭裡燒，裂紋一道一道爬開。他看了很久：「山在問，我們答。答得好，它就只是說說。」'; nsaVoPt(2, '卜祝替炎州做了一回大卜'); UI.refresh();
  },
  nsa_guizhi() { if (P.gold < 6) return; P.gold -= 6; addItem('nsa_guizhi', 3); this.line = '「桂枝？狐怕這個味。三個林口一處掛一枝，掛在木樁上。」'; UI.refresh(); },
  nsa_ecl() { nsaEcShoot.call(this); }
});

/* ---------- 二、狐火引路 ---------- */
const NSA_FX = { mouth: [[79, 45], [108, 48], [94, 37]], end: [100, 19], fruit: 1.3 };
const nsaFx = () => revtOn('nsa_fox');
const nsaFxRec = () => { const e = nsaFx(); return e ? nsaEvRec('nsa_fox', e) : null; };
const nsaFxTruth = (rec) => { const f = nsaF('fox'); return f || (wr('nsa:fox', rec.start, 0) < 0.5 ? 'old' : 'bad'); };
const nsaFxNight = () => { const h = Math.floor(nsaMin() / 60); return h >= 19 || h < 5; };
const nsaFxRes = () => nsaEvResult('nsa_fox', 10, (rec) => (rec.done ? rec.done : 'lost'));
PRICE_MULTS.push((e, id) => { if (mapId() !== 'qingqiu' || id !== 'qq2_fruit') return 1; const r = nsaFxRes(); return r && r.res === 'lost' ? NSA_FX.fruit : 1; });
Object.assign(ODEF[O.NSA_GUIZHI], {
  use(x, y, k) {
    const r = nsaFxRec(); if (!r) return UI.info('林口的木樁', '一根木樁，上頭掛著一枝乾了的桂枝。');
    const i = NSA_FX.mouth.findIndex(([a, b]) => Math.abs(a - x) <= 1 && Math.abs(b - y) <= 1); r.d.hung = r.d.hung || [];
    if (r.d.hung.includes(i)) return UI.info('林口的木樁', '桂枝掛好了，一股甜香。狐火不會從這裡進來。');
    if (!countItem('nsa_guizhi')) return log('身上沒有桂枝。果農那裡討得到。', 'bad');
    takeItems('nsa_guizhi', 1); r.d.hung.push(i); OVAR[k] = 1; log(`你把桂枝綁在林口的木樁上。（${r.d.hung.length}／${NSA_FX.mouth.length}）`, 'good');
    if (r.d.hung.length >= NSA_FX.mouth.length && !r.done) { r.done = 'guard'; loreAdd('c_nsa_fox', '掛桂枝'); log('三個林口都掛上了桂枝。夜裡的狐火在林子邊晃了晃，進不來，散了。', 'good'); }
    UI.refresh();
  },
  hint() { const r = nsaFxRec(); return { how: '撞上去', act: '掛桂枝', t: '', st: r ? `${(r.d.hung || []).length}／${NSA_FX.mouth.length}` : '', off: !r }; }
});
Object.assign(ODEF[O.NSA_LURE], {
  use() { UI.choice('引路的狐火', '一團粉紅的火停在林口，晃一晃、往林子裡飄一點，再停下來等。\n村裡的牲口、幾個大人就是這樣被引進去的。', [['跟上去，看它要帶到哪', nsaFxFollow], ['不跟']]); },
  hint() { return { how: '撞上去', act: '跟上去', t: '約 40 分', st: '看它引到哪', off: false }; }
});
function nsaFxFollow() {
  const r = nsaFxRec(); if (!r) return;
  passTime(40, { safe: 1 }); if (S.over) return;
  const [x, y] = nsaNearFree(NSA_FX.end[0], NSA_FX.end[1] + 2); P.x = x; P.y = y; P._path = null; unstick(); r.d.found = 1;
  if (nsaFxTruth(r) === 'old') log('狐火引你到林子深處一棵空心的老槐下，滅了。樹洞邊趴著一隻毛都白了的老狐，抬起頭看你——牠只是想要有人來。', 'sys');
  else { if (!S.ents.some(e => e.mon === 'nsa_corfox' && !e.dead)) { const e = spawnFoe('nsa_corfox', NSA_FX.end[0], NSA_FX.end[1]); placeNear(e, NSA_FX.end[0], NSA_FX.end[1]); e.aw = 1; } log('狐火一滅，暗處站起一隻毛掉了一半的狐，眼睛是灰的——墮了的狐，專吃被引來的東西！', 'bad'); }
  UI.refresh();
}
Object.assign(ODEF[O.NSA_OLDFOX], {
  use() {
    const r = nsaFxRec() || {}; if (r.done) return UI.info('老狐', '老狐蜷在樹洞邊睡著了，尾巴蓋著鼻子。');
    const id = ['qq2_fruit', 'qq2_wine', 'nsa_candy'].find(i => countItem(i));
    UI.choice('老狐', '老狐把下巴擱在前爪上看你。牠太老了，連狐火都點不穩，點出來的是粉紅的。\n牠引牲口、引人，只是想要有誰來陪牠一下。', [
      [id ? `分牠一份${ITEMS[id].n}，坐下來陪牠一會兒` : '坐下來陪牠一會兒', () => { if (id) takeItems(id, 1); passTime(30, { safe: 1 }); if (S.over) return; r.done = 'old'; addItem('qq2_jade', 1); loreAdd('c_nsa_fox', '陪老狐'); log('你在樹洞邊坐了半個時辰。老狐把一顆磨得發亮的水玉推到你腳邊，閉上眼睛睡了。那幾夜之後，林口再沒有粉紅的狐火。', 'good'); UI.refresh(); }],
      ['離開']]);
  },
  hint() { return { how: '撞上去', act: '陪牠', t: '30 分', st: '', off: false }; }
});
KILL_HOOKS.push((e) => { if (e && e.mon === 'nsa_corfox') { const r = nsaFxRec(); if (r && !r.done) r.done = 'kill'; loreAdd('c_nsa_fox', '獵殺墮狐'); log('墮狐倒下，林口的粉紅狐火一盞一盞滅了。', 'good'); } });
function nsaFxSync() {
  const m = mapId(), r = m === 'qingqiu' ? nsaFxRec() : null;
  if (r) {
    const hung = r.d.hung || [], list = NSA_FX.mouth.map(([x, y], i) => [x, y, O.NSA_GUIZHI, hung.includes(i) ? 1 : 0]);
    if (!r.done && nsaFxNight()) NSA_FX.mouth.forEach(([x, y], i) => { if (!hung.includes(i)) list.push([x + (x < 90 ? -2 : x > 100 ? 2 : 0), y - (x >= 90 && x <= 100 ? 2 : 0), O.NSA_LURE, 0, 2]); });
    if (r.d.found && nsaFxTruth(r) === 'old') list.push([NSA_FX.end[0], NSA_FX.end[1], O.NSA_OLDFOX]);
    nsaDeco('fox', list);
  } else nsaDeco('fox', null);
  const o = m === 'qingqiu' && !r ? nsaFxRes() : null;
  if (o && !o.told && !P._away) { o.told = 1; log(o.res === 'lost' ? '【狐火引路】那幾夜堂庭村少了兩頭羊；被引進林子的兩個大人，天亮在林邊找到了，呆了好幾天才說得出話。棪木果貴了三成。' : '【狐火引路】林口的狐火散了。堂庭村的人說，那幾夜多虧有人。', o.res === 'lost' ? 'bad' : 'good'); }
}

/* ---------- 三、天狗食日 ---------- */
const NSA_EC = { dark: [420, 1020], shadow: [81, 10], spawn: ['qq2_fox', 'gy2_quru'], cap: 3, rep: 3, gold: 20 };
const nsaEc = () => revtOn('nsa_ecl');
const nsaEcRec = () => { const e = nsaEc(); return e ? nsaEvRec('nsa_ecl', e) : {}; };
const nsaEcDark = () => { const e = nsaEc(); if (!e || mapId() !== 'ganyuan') return false; const m = nsaMin(); return m >= NSA_EC.dark[0] && m < NSA_EC.dark[1] && !nsaEcRec().shot; };
function nsaEcShoot() {
  const r = nsaEcRec(); if (!nsaEc() || r.shot || r.tried) { if (this) this.line = r.shot ? '「日頭回來了。」' : '「射過了，讓宗裡的人來。」'; return; }
  r.tried = 1; if (this) this.line = '宗主把自己的弓遞給你：「影子在崖上，會晃。三箭，中一箭就好。」';
  setTimeout(() => nsaShoot({ title: '天狗食日<small>觀日台・射崖上的黑影</small>', note: '崖上的黑影一伸一縮，風從谷裡往上捲。三箭裡中一箭，天狗就鬆口。', n: 3, stage: [{ n: '天狗', d: 100, wind: 0.9, move: 1, mul: 1, dog: 1 }], done: nsaEcDone }), 0);
}
function nsaEcDone(pts) {
  const r = nsaEcRec(), hit = pts.some(p => p > 0);
  if (!hit) { log('【天狗食日】三箭都落進了谷裡。黑影還咬著日頭。', 'bad'); return '三箭都沒中。宗主拍拍你的肩：「天狗咬不了一整天。」'; }
  r.shot = S.t; P.gold += NSA_EC.gold; addItem('nsa_sunstone', 1); facRep('tiangong', NSA_EC.rep, '射退天狗'); loreAdd('c_nsa_ecl', '射天狗');
  for (let i = S.ents.length - 1; i >= 0; i--) if (S.ents[i].nsaEc) S.ents.splice(i, 1);
  log('【天狗食日】你的箭穿過崖上的黑影，牠哀叫一聲鬆了口——日頭一下子亮了回來。', 'good');
  return `中了！日頭回來了。宗主給你 ${NSA_EC.gold} 兩、一塊日影石。`;
}
Object.assign(ODEF[O.NSA_TIANGOU], { use() { if (nsaEcDark()) return UI.choice('崖上的黑影', '崖上蹲著一個狗形的黑影，嘴裡咬著什麼發光的東西，日頭就從那裡一點一點被吞掉。', [['射牠（三箭）', () => nsaEcShoot.call(null)], ['算了']]); UI.info('崖上', '崖上什麼也沒有。'); },
  hint() { return { how: '撞上去', act: '射天狗', t: '', st: '中一箭就好', off: !nsaEcDark() }; } });
function nsaEcSync() {
  const dark = nsaEcDark(); nsaDeco('ecl', dark ? [[NSA_EC.shadow[0], NSA_EC.shadow[1], O.NSA_TIANGOU]] : null);
  if (!dark) { if (mapId() === 'ganyuan' || !nsaEc()) for (let i = S.ents.length - 1; i >= 0; i--) if (S.ents[i].nsaEc && S.ents[i].dead) S.ents.splice(i, 1); }
}
// 每小時：黑的時候夜裡的東西出來（不超過三隻）、射日宗放箭的聲音
{ const T0 = MAPS.ganyuan.tick; MAPS.ganyuan.tick = function (o) {
  if (T0) T0(o); if (!S || P._away) return;
  if (nsaEcDark() && S.t % 60 === 0) {
    const n = S.ents.filter(e => e.nsaEc && !e.dead).length;
    if (n < NSA_EC.cap) { for (let i = 0; i < 6; i++) { const x = P.x + ri(-12, 12), y = P.y + ri(-9, 9); if (Math.abs(x - P.x) + Math.abs(y - P.y) < 7 || !passable(x, y) || ROAD[K(x, y)]) continue; const e = spawnFoe(pick(NSA_EC.spawn), x, y); e.nsaEc = 1; break; } }
    log(pick(['觀日台上一陣弓弦響，箭都落進了谷裡。', '天暗得像黃昏，林子裡有東西在叫。', '射日宗的人朝崖上的黑影喊，黑影一動不動。']), 'sys');
  }
}; }
{ const FX0 = MAPS.ganyuan.fx; MAPS.ganyuan.fx = function (now, x0, y0, x1, y1, na, layer) {
  if (FX0) FX0(now, x0, y0, x1, y1, na, layer);
  if (layer !== 1 || !S || !nsaEcDark()) return;
  R(vg, 'rgba(30,14,28,.55)', 0, 0, VW, VH); R(vg, 'rgba(255,110,40,.08)', 0, 0, VW, VH);
  const cx = VW - 90, cy = 70; vg.fillStyle = 'rgba(255,200,120,.5)'; vg.beginPath(); vg.arc(cx, cy, 24, 0, 7); vg.fill(); vg.fillStyle = '#120a10'; vg.beginPath(); vg.arc(cx + 10 + Math.sin(now / 900) * 2, cy - 4, 22, 0, 7); vg.fill();
}; }
// 天狗的靶：黑的
{ const D0 = MGK.nsa_shot.draw; MGK.nsa_shot.draw = function (x, g, t) {
  D0(x, g, t); const D = g.D || nsaShStage(); if (!D.dog) return;
  const tt = g.idle ? 0 : g.res ? (g.te0 || t) : t, ty = 20 + (D.move ? 8 * Math.sin(tt * 2.6 + (g.ph || 0)) : 0);
  x.fillStyle = '#3a2a34'; x.fillRect(D.d - 10, 0, 20, MGH); x.fillStyle = '#120a10'; for (let y = -5; y <= 5; y++) { const w = Math.round(Math.sqrt(25 - y * y) * 1.3); x.fillRect(D.d - w, Math.round(ty + y), w * 2 + 1, 1); }
  x.fillStyle = '#ff3a2a'; x.fillRect(D.d + 2, Math.round(ty) - 2, 1, 1); x.fillStyle = '#ffd060'; x.fillRect(D.d - 1, Math.round(ty), 2, 1);
}; }

/* ---------- 新怪：墮狐 ---------- */
SHL_DATA.ENEMIES.nsa_corfox = { name: '墮狐', g: '狐', lv: 30, hp: 56, dmg: [6, 10], heavy: [14, 18], spd: 13, armor: 1, beast: true, pat: ['atk', 'bleed', 'charge', 'atk'], skin: [0, 0], meat: [0, 0], verbs: { bleed: '撕' }, drop: ['nsa_fur', 1] };
FOE_SPR.nsa_corfox = { nsa: 'corfox' };
THREAT.nsa_corfox = ['（喉嚨裡咕嚕咕嚕地響）', '（一條禿了的尾巴拖在地上）'];
NSA_SPR.corfox = ['................', '..o.o...........', '.oaoao..........', '.oaaaaoo........', 'oaeaaaaao.......', 'oaaaaaaao...o.o.', '.ooaaaaaooooaoao', '...oaAaAaaaaaaao', '...oaaaaAaaAaao.', '...oaAaaaaaaAo..', '...oAAoAAAAAo...', '...oao.oao.ao...', '...oao.oao.oo...', '...oo..oo.......', '................', '................'];
NSA_SPAL.corfox = [{ o: '#120a10', a: '#5a4a5a', A: '#3a2a3a', e: '#c8c8c8' }, { o: '#120a10', a: '#5a4a5a', A: '#3a2a3a', e: '#ffffff' }];

/* ---------- 物品 ---------- */
Object.assign(ITEMS, {
  nsa_cargo: { n: '救急的貨', t: 'quest', v: 0, w: 4, ic: 'nsa_cargo', desc: '一擔水囊與灰餅，要送去基山村。' },
  nsa_guizhi: { n: '桂枝', t: 'tool', v: 2, w: 0, ic: 'nsa_guizhi', desc: '帶花的桂枝，一股甜香。狐不喜歡這個味——掛在林口，狐火就不進來。' },
  nsa_sunstone: { n: '日影石', t: 'valuable', v: 40, w: 0, ic: 'nsa_sunstone', desc: '天狗食日那天，觀日台上撿的黑石頭，對著光看，裡頭有一圈金。' },
  nsa_letter: { n: '箭上的信', t: 'quest', v: 0, w: 0, ic: 'nsa_letter', desc: '綁在射偏的箭上的一封信，封口寫著「弓戶村 阿鵲 收」。' },
  nsa_foxtail: { n: '「真狐尾」', t: 'valuable', v: 2, w: 0, ic: 'nsa_foxtail', desc: '騙子賣的狐尾。仔細看，是染了色的狗尾巴，根上還有膠。' }
});

/* ---------- 路上遇到的人 ---------- */
const NSA_ENC = {
  picker: { map: 'qingqiu', n: '迷路的採果人', look: flL({ head: 'hat', hat: '#b89a5c', hair: '#e8a050', skin: 1, body: 'tunic', cloth: '#8a8a6a', pants: '#4a4034', back: 'basket' }), lines: ['「堂庭村……往哪邊走？我在林子裡轉了一上午。」'] },
  con: { map: 'qingqiu', n: '賣狐尾的', look: flL({ head: 'hood', hair: '#2a2420', skin: 3, body: 'robe', cloth: '#6a5a3a', pants: '#3a3028' }), lines: ['「真狐尾！九尾狐身上掉的，掛在門上，狐火不敢進！」'] },
  elder: { map: 'yanzhou', n: '背灰餅的老人', look: flL({ head: 'topknot', hair: '#c8c4b8', skin: 2, body: 'tunic', cloth: '#5a4a3a', pants: '#3a3028', back: 'basket', build: 'stoop', wrinkle: 1, mask: 1 }), lines: ['「上祝火台還願……一年一回，背九個灰餅。」'] },
  thief: { map: 'yanzhou', n: '鬼鬼祟祟的礦工', look: flL({ head: 'short', hair: '#1a1416', skin: 3, body: 'tunic', cloth: '#4a3a30', pants: '#2a2420', mask: 1, back: 'basket' }), lines: ['「看什麼看？」'] },
  arrow: { map: 'ganyuan', obj: 1 }
};
for (const k in NSA_ENC) { const E = NSA_ENC[k]; if (E.obj) continue; const id = 'nsa_enc_' + k; DEF[id] = { id, n: E.n, role: '路上遇到的', job: 'drifter', temper: 'quiet', lvl: 3, per: 3, look: E.look, pos: [0, 0], sched: [], lines: E.lines, nsaEnc: k }; AFF_GIFT[id] = GIFT_JOB.drifter; }
{ const NT0 = npcTurn; npcTurn = function (e) { const d = DEF[e.def]; if (d && d.nsaEnc) { e._path = null; return; } return NT0(e); }; }   // 路上遇到的人站著等你
const nsaEncS = () => { const s = nsaS(); if (!s.enc) s.enc = {}; return s.enc; };
const nsaEncEnt = () => S.ents.find(e => DEF[e.def] && DEF[e.def].nsaEnc);
// passTime 一次走超過一步（做事、休息）時記著：路遇只在走路、站著的時候出
let NSA_BUSY = 0;
{ const PT0 = passTime; passTime = function (mins) { const long = mins > 2; if (long) NSA_BUSY++; try { return PT0.apply(this, arguments); } finally { if (long) NSA_BUSY--; } }; }
function nsaEncTick() {
  const m = mapId(), es = nsaEncS(), cur = nsaEncEnt();
  if (cur && (cur._nsaGone <= S.t || m !== cur._nsaMap)) { S.ents.splice(S.ents.indexOf(cur), 1); return; }
  if (cur) return;   // 一次只有一個
  const f = nsaF('enc'), hr = nsaMin() / 60;
  if (!f && NSA_BUSY) return;   // 做長工作（清井、背東西、睡覺……）的中途不跳路遇
  if (!f && (es[m] === day() || hr < 8 || hr > 17 || BIN[K(P.x, P.y)] >= 0)) return;
  const ks = Object.keys(NSA_ENC).filter(k => NSA_ENC[k].map === m); if (!ks.length) return;
  if (!f && (wr('nsa:enc:' + m, day(), 0) > 0.3 || S.t % 1440 < 600 + Math.floor(wr('nsa:enc:' + m, day(), 1) * 300))) return;   // 三成的日子，白天某個時刻
  const k = f && NSA_ENC[f] && NSA_ENC[f].map === m ? f : ks[Math.floor(wr('nsa:enc:' + m, day(), 2) * ks.length)];
  if (f) delete window.NSA_FORCE.enc;
  es[m] = day();
  let at = null; for (let i = 0; i < 20 && !at; i++) { const x = P.x + ri(-5, 5), y = P.y + ri(-4, 4); if (Math.abs(x - P.x) + Math.abs(y - P.y) >= 3 && passable(x, y) && !entAt(x, y)) at = [x, y]; }
  if (!at) return;
  if (k === 'arrow') { const a0 = nsaS().arrow; if (a0 && a0.m === m && OB[a0.k] === O.NSA_ARROW) OB[a0.k] = 0;   // 一次只插著一支
    nsaS().arrow = { d: day(), k: K(at[0], at[1]), m }; mapSet(K(at[0], at[1]), O.NSA_ARROW); log('「咻——」一支箭從崖上斜斜地落下來，插在你前面不遠的地上。箭桿上綁著一卷紙。', 'sys'); UI.stopAuto(); return; }
  const e = mkNpc(DEF['nsa_enc_' + k]); e.x = at[0]; e.y = at[1]; e._nsaGone = S.t + 180; e._nsaMap = m; S.ents.push(e); UI.emote(e, '!');
  log({ picker: '路邊有個背簍的人在原地打轉，像是迷了路。', con: '一個披斗篷的人從樹後閃出來，手裡晃著一條毛茸茸的尾巴。', elder: '一個背著竹簍的老人一步一步往山上挪，竹簍裡疊著灰餅。', thief: '一個礦工抱著鼓鼓的竹簍，看見你就把頭低下去。' }[k], 'sys');
}
for (const m of ['qingqiu', 'yanzhou', 'ganyuan']) { const T0 = MAPS[m].tick; MAPS[m].tick = function (o) { if (T0) T0(o); if (S && !P._away) nsaEncTick(); }; }
// 回到戶外圖時（outBack 照作息表擺人）先把路上遇到的人收掉：他們沒有作息表，只是路過
{ const OB0 = outBack; outBack = function (t0) { for (let i = S.ents.length - 1; i >= 0; i--) { const d = DEF[S.ents[i].def]; if (d && d.nsaEnc) S.ents.splice(i, 1); } return OB0(t0); }; }
const nsaEncDone = (e, msg, cls) => { e._nsaGone = S.t + 4; log(msg, cls || 'sys'); UI.refresh(); };
Object.assign(HB, { nsa_e1: ['ui_quest', '幫忙'], nsa_e2: ['ui_rumor', '說破'], nsa_e3: ['gold', '買'] });
WK_TALK.push((e) => {
  const k = DEF[e.def] && DEF[e.def].nsaEnc; if (!k || e._nsaDone) return [];
  if (k === 'picker') return [{ act: 'nsa_e1', label: '帶他去堂庭村', extra: '約 20 分' }, { act: 'nsa_e2', label: '問他是哪家的', extra: qq2See() ? '你看見他的影子有尾巴' : '' }];
  if (k === 'con') return [{ act: 'nsa_e3', label: '買一條「真狐尾」', extra: '30 兩', dis: P.gold < 30 }, { act: 'nsa_e2', label: '說破他', extra: qq2See() || profLv('jian') >= 3 ? '你看得出是假的' : '你看不太出來' }];
  if (k === 'elder') return [{ act: 'nsa_e1', label: '替他背一段', extra: '約 30 分・炎祝部' }, { act: 'nsa_e3', label: '給他一囊水', extra: countItem('yzu_water') ? '' : '身上沒水', dis: !countItem('yzu_water') }];
  if (k === 'thief') return [{ act: 'nsa_e2', label: '叫他把礦放下', extra: '交回礦工頭' }, { act: 'nsa_e1', label: '當沒看見', extra: '' }];
  return [];
});
Object.assign(WK_ON, {
  nsa_e1(e) {
    const k = DEF[e.def].nsaEnc; e._nsaDone = 1;
    if (k === 'picker') { passTime(20, { safe: 1 }); addItem('qq2_fruit', 3); this.line = '「多謝、多謝！」他塞給你三顆棪木果。走到籬笆邊一回頭——竹簍後面露出一截紅色的尾巴，一晃就不見了。'; loreAdd('c_nsa_picker', '帶路'); return nsaEncDone(e, '你把迷路的採果人帶到了堂庭村的籬笆邊。', 'good'); }
    if (k === 'elder') { passTime(30, { fat: 6 }); addItem('yzu_cake', 2); facRep('yanzhu', 1, '替還願的老人背灰餅'); this.line = '「祝融記得你。」老人從竹簍裡拿了兩個灰餅給你：「九個是給火的，這兩個是給你的。」'; return nsaEncDone(e, '你替老人把灰餅背上了一段山路。', 'good'); }
    if (k === 'thief') { this.line = '他愣了一下，抱著竹簍一溜煙跑了。'; return nsaEncDone(e, '你當沒看見。'); }
  },
  nsa_e2(e) {
    const k = DEF[e.def].nsaEnc; e._nsaDone = 1;
    if (k === 'picker') { this.line = qq2See() ? '「哪家的？」他眨眨眼，影子裡的尾巴縮了一下：「……被你看出來了。」他把竹簍放下，留下兩顆棪木果，就往林子裡跑了。' : '「東、東邊那家的！」他說得很快，眼睛一直往林子那邊看。'; if (qq2See()) addItem('qq2_fruit', 2); return nsaEncDone(e, qq2See() ? '迷路的採果人原來是一隻狐。' : '採果人支支吾吾地走了。'); }
    if (k === 'con') { const see = qq2See() || profLv('jian') >= 3; this.line = see ? '「這是狗尾巴染的，根上的膠還沒乾。」他臉一白，扔下五兩銀子：「大哥，別聲張。」轉身就跑。' : '「你懂什麼！」他把尾巴往懷裡一塞，走了。'; if (see) P.gold += 5; return nsaEncDone(e, see ? '你說破了賣假狐尾的騙子。' : '騙子走了。'); }
    if (k === 'thief') { addItem('yzu_ore', 3); this.line = '「別、別報官！」他把竹簍往地上一放，裡頭三塊赤銅礦，人跑了。'; nsaS().thief = day(); return nsaEncDone(e, '你攔下了偷礦的小偷，拿回三塊赤銅礦。交回礦工頭，他會謝你。', 'good'); }
  },
  nsa_e3(e) {
    const k = DEF[e.def].nsaEnc; e._nsaDone = 1;
    if (k === 'con') { P.gold -= 30; addItem('nsa_foxtail', 1); this.line = '「好眼光！」他把尾巴塞給你，數了錢就走。'; return nsaEncDone(e, '你花 30 兩買了一條「真狐尾」。', 'bad'); }
    if (k === 'elder') { takeItems('yzu_water', 1); this.line = '老人喝了一大口，把水囊還你一半：「好人。山會保佑你。」'; yzuS().heat = Math.max(0, yzuS().heat - 10); return nsaEncDone(e, '你給了老人一囊水。', 'good'); }
  }
});
// 礦工頭收回偷走的礦
WK_TALK.push((e) => (e.def === 'yzu_minehead' && S.nsa && S.nsa.thief && countItem('yzu_ore') >= 3 ? [{ act: 'nsa_ore', label: '交回被偷的礦', extra: '三塊赤銅礦・10 兩' }] : []));
Object.assign(HB, { nsa_ore: ['yzu_ore', '交回礦'] });
WK_ON.nsa_ore = function () { takeItems('yzu_ore', 3); delete S.nsa.thief; P.gold += 10; this.line = '「又是那小子！」礦工頭數了數，塞給你十兩：「謝了。」'; UI.refresh(); };
// 箭上的信：拔起來、送給弓戶村的阿鵲（射日宗的弟子收）
Object.assign(ODEF[O.NSA_ARROW], {
  use(x, y, k) { mapSet(k, 0); addItem('nsa_letter', 1); delete nsaS().arrow; log('你拔起箭，解下那卷紙：封口寫著「弓戶村 阿鵲 收」。射日宗的弟子大概認得。', 'sys'); UI.refresh(); },
  hint() { return { how: '撞上去', act: '拔箭', t: '', st: '上頭綁著一封信', off: false }; }
});
WK_TALK.push((e) => (e.def === 'gy2_disc' && countItem('nsa_letter') ? [{ act: 'nsa_letter', label: '交出箭上的信', extra: '弓戶村 阿鵲 收' }] : []));
Object.assign(HB, { nsa_letter: ['nsa_letter', '交信'] });
WK_ON.nsa_letter = function () { takeItems('nsa_letter', 1); P.gold += 8; addItem('gy2_arrow', 2); facRep('tiangong', 1, '送箭上的信'); this.line = '「是我師兄寫給阿鵲的……他每次都說要射到她家門口，結果每次都偏。」弟子笑得肩膀直抖，塞給你八兩、兩支箭。'; UI.refresh(); };
// 箭在地上留到隔天（換圖讀回）
function nsaArrowSync() { const a = S.nsa && S.nsa.arrow; if (!a) return; if (a.d !== day()) { delete S.nsa.arrow; return; } if (mapId() === a.m && OB[a.k] === 0) OB[a.k] = O.NSA_ARROW; }

/* ---------- 每格畫面 ---------- */
{ const fs0 = festSync; festSync = function () { fs0(); if (!S || !P) return; nsaVoSync(); nsaFxSync(); nsaEcSync(); nsaArrowSync(); nsaMaskSync(); }; }
// 狐面只在青丘戴著：一離開青丘就收進包袱
function nsaMaskSync() { const s = S.nsa; if (s && s.mask && mapId() !== 'qingqiu') { s.mask = 0; log('出了青丘，你把狐面摘下來收好。', 'sys'); } }
// 換日：事件那幾天的一句
{ const D0 = dawn; dawn = function () {
  D0(); if (!S || P._away || !outdoors()) return; const m = mapId();
  if (m === 'yanzhou' && nsaVo()) log('祝融山又悶響了一夜，地在腳底下抖。灰落得比平常厚。', 'bad');
  if (m === 'qingqiu' && nsaFx() && !(nsaFxRec() || {}).done && nsaFxRec().start < day()) log('昨夜林口的狐火又在晃。村裡有個大人迷迷糊糊跟著走了一段，被家人拉了回來；羊圈的門開了一夜。', 'bad');
  if (m === 'ganyuan' && nsaEc()) log('今天的日頭升得不對勁——邊上缺了一塊。', 'bad');
}; }

/* ---------- 見聞、說明（接在青丘、炎州、甘淵那三頁後面） ---------- */
Object.assign(SHL_LORE.CODEX, {
  c_nsa_fox: { cat: '異獸', title: '粉紅的狐火', text: '青丘的狐火多是藍的。粉紅的那種，是老狐點的——火力不足，顏色就淡。老狐引牲口、引人，有的是餓，有的只是寂寞。掛一枝桂，牠們就不進村。' },
  c_nsa_ecl: { cat: '異獸', title: '天狗', text: '「有獸焉，其狀如狸而白首，名曰天狗，其音如榴榴，可以禦凶。」甘淵的人說的天狗不是這一種：是蹲在崖上咬日頭的黑影。射日宗說，射中了，牠就鬆口。' },
  c_nsa_picker: { cat: '異象', title: '迷路的採果人', text: '青丘的狐有時候也會迷路，變成採果人問路。帶牠回村，牠會留下幾顆果子——走的時候別回頭看牠的影子。' }
});
{ const HP0 = helpPages; helpPages = function () {
  const p = HP0(), add = (name, rows) => { const pg = p.find(x => x[0] === name); if (pg) pg[1] += kv(rows); };
  add('青丘', [['塗山狐塚', '西南的塚門，三層、七天換一輪。門、箱、敵人有幻的（幻門繞回、幻箱燙手、幻身一碰就散）；帶灌灌羽或向石狐上供就看得出。塚主九身一真，也能在供台擺齊桂酒、兩顆棪木果、水玉請牠安靜。老嫗給委託'],
    ['狐火引路', '大區事件（3 夜）：狐火在三個林口引牲口和大人。跟到底，或向果農討桂枝掛滿林口。不管：少兩頭羊、棪木果貴十天'],
    ['路上', '白天偶爾遇到迷路的採果人（帶路）、賣「真狐尾」的騙子（看得出幻或鑑定 3 能說破）']]);
  add('炎州', [['熔道', `礦道口下去，七天換一輪。「轟」一聲後岩漿漲，低處每步燙 ${NSA.burn}，走高處；越待越熱（風口、水囊降熱）。礦車推進溝當橋。禍斗掉地火種、赤銅精、火浣手套。礦工頭給委託`],
    ['火山悶響', '大區事件（4 天）：落灰、礦上封、路被漫過。背貨去基山村、推礦車、請大卜、上香，做得多就只是悶響；噴了田埋一半、吃的貴十天'],
    ['路上', '偶爾遇到背灰餅還願的老人、偷赤銅的礦工（礦交回礦工頭有賞）']]);
  add('甘淵', [['月射', '每季 15 日 14–18 時，箭場找判官射三箭比分；前三有賞，連三回第一得名號'],
    ['天狗食日', '夏天大區事件：白天變暗、夜獸出沒；找宗主射中黑影，日頭就回來。路上偶有射偏的箭帶信落下，交給射日宗弟子']]);
  // 各地的節這頁本來就排滿了（1280×800 剛好不用捲）：加了南山三個節之後，這一頁的列距收一點，免得要捲
  { const pg = p.find(x => x[0] === '各地的節'); if (pg) pg[1] = '<style>.help .keys.nsa-t{gap:1px 14px}.help .keys.nsa-t span{line-height:1.38}.help .keys.nsa-t b{line-height:1.45}</style>' + pg[1].replace('<div class="keys">', '<div class="keys nsa-t">'); }
  return p;
}; }
