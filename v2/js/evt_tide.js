'use strict';
/* V2-TC 大事件・紅霧大潮（SPEC-V2-CAL 第 2 節表第 6 列）。共用的 ev2* 在 evt_flood.js；畫在 art_evt_tide.js。
 * 平常的紅霧潮在 mist.js，這件是它的加強版：大潮期間 mistPhase() 照大潮的階段回答（天發紅＝omen、霧過關＝strike、退霧＝after），
 *   所以平常紅霧潮會做的事（枯骨獸徑的霧與侵蝕、夜裡的紅霧妖、南荒整片侵蝕、裂口往下多 +1、拜裂教信徒西行、霧後的血苔）都照樣發生。
 * 觸發：平常的紅霧潮來襲第一天（連日西風之後；SHL_TIME.wxEventAt），擲 TD.P；一年最多一次。
 * 階段：天發紅 2 日 → 霧過關 3 日 → 退霧 1 日（約 6 日）。
 *   天發紅：全原天色帶紅（西邊越重）、西邊的窩多一隻（獸躁動）；渡陰關打開封死的西門收人：門口排隊的難民、關外困著四個人（採藥的、撿骨的、商隊兩個）。
 *   霧過關：官道西段的霧牆照日子往東推過關門。霧裡長侵蝕（關外快、關裡慢）、看不遠、白天也出紅霧妖（官道西段與枯骨獸徑）；關市休市、乘黃車停駛。
 *     每天一波：在官道西段打倒 TD.NEED 隻紅霧妖、或撞關牆下的火盆上牆守（一小時算一隻、一波最多三回），就算守住；不然看守軍（比平常難）。破兩波＝霧進了關。
 *   退霧：霧退回關外；地上留下發光的神骨碎片、被霧蝕過的屍首（留三天）；西邊塌開幾處遺跡入口（一季）。
 * 正路：守牆；撤人（撞被困的人「帶他回關」，他跟著你，一起穿過西門就算撤回，一個一個算）；替懸壺社分避霧散（藥攤旁的藥箱拿，分給排隊的難民）。
 * 暗路：趁霧進裂口撿神骨（裂口每層多三處，一處兩塊、侵蝕 +3）；替拜裂教帶路（難民棚裡藏著兩個信徒，帶到關外霧裡的祭點：重惡；
 *   帶他們出西門時守門的兵擲一次，看見了算通邪、破曉記一筆；每帶出一個，守軍守住一波的機會少一成）。
 * 結局：關在人還（守住、四個人都撤回）、關在人散（守住但有人沒回來：渡陰關冷清兩天）、
 *   霧進了關（破兩波以上：渡陰關受創六天、西邊地點的侵蝕底數偏高到年底、遺跡多開兩處）。名字與一句記事進世間誌。
 * 存檔：S.evt.cur.d；S.evt.x.td = { yr 哪一年發過, cor 侵蝕偏高的那一年, ruin 遺跡開到哪天, ruinN 開幾處, left 碎片與屍首留到哪天, got [撿過的], rgot [探過的遺跡] }；
 *   P.tdAcc 霧裡累積的分鐘、P.tdBone 帶著霧浸神骨累積的分鐘。物件 1330–1337，物品 td_ward（避霧散）、td_bone（霧浸神骨）。
 * 對外：tdEv()、tdOn(階段)、tdWallX()、tdHigh()、tdTry(d)、TD、TD_AT。 */
// 霧浸神骨（V2-UF）：大潮的神骨另成一樣，比一般神骨值錢；帶在身上慢慢長侵蝕（TD.BONE_COR 分鐘一點，塊數越多越快、最多算五塊）。
//   黑攤與暗買主收、賣給祭窟的巫祝（撞供桌，通匪記一筆、價高）、交給懸壺社淨化（白朮、苦參頭上，善行）、打造與畫符當材料（靈、煞重）
ITEMS.td_bone = { n: '霧浸神骨', t: 'material', v: 80, w: 2, ic: 'bone_relic', desc: '大潮從裂口底下沖上來的神骨，泡過紅霧，金裡透紅、摸著發燙。比一般神骨值錢；帶在身上，紅霧會順著它慢慢爬上手。黑市、拜裂教都收；懸壺社肯替人淨化。' };
Object.assign(CK.duan.mats, { td_bone: [['ling', 3], ['sha', 3]] });
if (CK.fu) Object.assign(CK.fu.mats, { td_bone: [['gui', 3], ['ming', 2], ['sha', 2]] });
ITEMS.td_ward = { n: '避霧散', t: 'potion', v: 8, w: 1, corrupt: -2, ic: 'pot_ft', desc: '懸壺社配的藥粉，含在舌下，紅霧沾身時沒那麼兇。侵蝕 −2。' };
const TD = {
  ST: [['red', '天發紅', 2], ['pass', '霧過關', 3], ['ebb', '退霧', 1]],
  P: 0.35, NEED: 3, WALL_MAX: 3, DEF_CUT: 0.3, LEAD_CUT: 0.1, BREACH: 2, SEEN: 0.5,
  PAY: { wall: 6, save: 10, lead: 40 }, MEDS: 4, MED_TAKE: 4, MED_MAX: 8,
  COR_OUT: 120, COR_IN: 240, COR_HIGH: 480, BONE: [3, 2, 3], FOES: 3,
  RUIN_DAYS: 30, LEFT_DAYS: 3, HURT: [2, 6], RUINS: [2, 4], LOSE: 12,
  BONE_COR: 600, BONE_CAP: 5, BONE_CULT: 1.4, BONE_REP: 0.5
};
// 官道西段（渡陰關）的格子；遺跡、碎片的錨點，實際位置在第一次到那張圖時找附近的空地
const TD_AT = {
  gk: [8, 37], queue: [[10, 37], [11, 37], [12, 37], [13, 37]],
  fire: [[8, 28], [8, 50]], wallmen: [22, 26, 30, 34, 43, 47, 51, 55], wallfire: [24, 32, 45, 53],
  out4: [[2, 22], [2, 52], [2, 68], [3, 70]], cart: [1, 66], rite: [2, 44], cult: [[10, 22], [10, 24]], meds: [29, 33],
  shard: { guandao: [[10, 29], [16, 44], [21, 51], [30, 46], [14, 52], [2, 30], [3, 56]], nanhuang: [[10, 30], [12, 60], [9, 45]] },
  corpse: { guandao: [[2, 36], [3, 60], [10, 50]], nanhuang: [[11, 50]] },
  ruin: [['nanhuang', [13, 22]], ['wild', null], ['nanhuang', [14, 58]], ['xibei', [8, 40]]]
};
const TD_OUT = ['td_herb', 'td_picker', 'td_mer0', 'td_mer1'];
const tdEv = () => ev2Ev('tide');
const tdSt = (e) => TD.ST[e.st][0];
const tdOn = (k) => { const e = S && S.evt && tdEv(); return !!e && (!k || tdSt(e) === k); };
const tdX = () => ev2X('td', { yr: -1, cor: -1, ruin: 0, ruinN: 0, left: 0, got: [], rgot: [] });
const tdHigh = () => !!(S && S.evt && S.evt.x && S.evt.x.td && tdX().cor === SHL_TIME.yearOf(S.t));
// 這一波是霧過關的第幾天（清晨 6 點換）
const tdWave = (e) => clamp(Math.floor((S.t - ((e.sd - 1) * 1440 + 360)) / 1440), 0, 2);
// 霧牆的邊（官道西段的 x，西邊是霧）：照開始後第幾天、這天過了多少，往東推再退回；破的波越多推得越深
function tdWallX(e) {
  e = e || tdEv(); if (!e) return -9;
  const b = e.d.breach, K0 = [-4, 1, 6, 18, 24 + 4 * b, 14 + 10 * b, -1];
  const t = S.t - ((e.born - 1) * 1440 + 360), j = clamp(Math.floor(t / 1440), 0, 5), f = clamp((t - j * 1440) / 1440, 0, 1);
  return K0[j] + (K0[j + 1] - K0[j]) * f;
}
const tdKugu = () => { const A = AREAS.find(a => a[0] === '枯骨獸徑'); return A ? [A[1] - 2, A[2]] : [20, 60]; };
const TD_POS = {};
function tdPos(m) {
  if (TD_POS[m] || mapId() !== m) return TD_POS[m] || null;
  const f = (p, r) => ev2Free(p[0], p[1], r || 4) || p.slice(0, 2);
  const o = { shard: (TD_AT.shard[m] || []).map(p => f(p)), corpse: (TD_AT.corpse[m] || []).map(p => f(p)), ruin: TD_AT.ruin.map(([mm, p]) => (mm === m ? f(p || tdKugu(), 6) : null)) };
  if (m === 'guandao') Object.assign(o, { fire: TD_AT.fire.map(p => f(p)), out4: TD_AT.out4.map(p => f(p)), cart: f(TD_AT.cart), rite: f(TD_AT.rite), cult: TD_AT.cult.map(p => f(p)), meds: f(TD_AT.meds) });
  return (TD_POS[m] = o);
}

/* ---------- 起事：平常的紅霧潮來襲第一天 ---------- */
function tdTry(d) {
  const t = (d - 1) * 1440 + 600; if (tdX().yr === SHL_TIME.yearOf(t)) return null;
  const e = SHL_TIME.wxEventAt(S.seed >>> 0, t);
  return e && e.kind === 'redmist' && e.phase === 'strike' && e.day === 1 && (window.EVT_ROLL ?? ev2R('tide', d)) < TD.P ? 'duyin' : null;
}
// 一波結束：打滿 TD.NEED 隻（含上牆）算守住；不然看守軍，比平常難、帶出去的信徒越多越難
function tdWaveEnd(ev, d, upto) {
  const x = ev.d;
  while (x.res.length < Math.min(upto, 3)) {
    const i = x.res.length, t = twOf('duyin'), p = clamp(SHL_DATA.WORLD.P_DEF[clamp(t.Geff, 0, 3)] - TD.DEF_CUT - TD.LEAD_CUT * x.led, 0.05, 0.9);
    const held = x.wk[i] >= TD.NEED || (window.EVT_ROLL ?? ev2R('twave', d, i)) < p; x.res.push(held ? 1 : 0);
    if (held) evtLog(`【紅霧大潮】第 ${i + 1} 波霧妖${x.wk[i] >= TD.NEED ? '叫你擋了下來' : '撲上關牆，守軍擋住了'}。`, 'good');
    else { x.breach++; evtLog(`【紅霧大潮】第 ${i + 1} 波霧妖翻過了關牆，守軍退到關市廣場${x.breach >= TD.BREACH ? '：霧進了關' : ''}。`, 'bad'); if (mapId() === 'guandao') edgeFlash('rgba(176,24,40,.6)'); }
  }
}
function tdEnter(ev, i, d) {
  const k = TD.ST[i][0], x = ev.d, X = tdX();
  if (k === 'red') { X.yr = SHL_TIME.yearOf(S.t); evtLog('【紅霧大潮】西邊的天整片紅了，連日的西風把紅霧往關上推，這回不是平常的紅霧潮。渡陰關打開封死的西門收人：關外還困著採藥的、撿骨的和一支商隊。', 'bad'); }
  if (k === 'pass') evtLog('【紅霧大潮】紅霧漫過了渡陰關的關牆！霧裡白天也有紅霧妖在走。關市休市，乘黃車停駛。破曉營招人上牆守關。', 'bad');
  if (k === 'ebb') {
    tdWaveEnd(ev, d, 3);
    x.lost = x.out.filter(s => s !== 'safe').length; x.out = x.out.map(s => (s === 'safe' ? s : 'lost'));
    if (x.lost) evtLog(`【紅霧大潮】霧退的時候，關外還有 ${x.lost} 個人沒回來。`, 'bad');
    X.left = d + TD.LEFT_DAYS - 1; X.got = []; X.rgot = []; X.ruin = d + TD.RUIN_DAYS - 1; X.ruinN = TD.RUINS[x.breach >= TD.BREACH ? 1 : 0];
    evtLog(`【紅霧大潮】霧退回關外了。關前關外的地上一閃一閃，是霧帶出來的神骨碎片；西邊塌開了 ${X.ruinN} 處遺跡入口。`);
  }
}
function tdDay(ev, d) { if (tdSt(ev) === 'pass') tdWaveEnd(ev, d, d - ev.sd); }
const TD_NAME = { held: '關在人還', hard: '關在人散', grim: '霧進了關' };
function tdEnd(ev, d) {
  const x = ev.d, X = tdX(), saved = x.out.filter(s => s === 'safe').length;
  const res = x.breach >= TD.BREACH ? 'grim' : saved === x.out.length ? 'held' : 'hard', name = TD_NAME[res];
  if (res === 'grim') { ev2Hurt('duyin', TD.HURT[1], -1, -1); X.cor = SHL_TIME.yearOf(S.t); }
  if (res === 'hard') ev2Hurt('duyin', TD.HURT[0], -0.5, -0.5);
  if (res === 'held' && x.kills + x.wall >= TD.NEED) favorAdd(3, 'tide', 'duyin');
  ev2Chron({ held: '紅霧大潮漫過渡陰關，關守住了，關外的人一個不少都撤了回來', hard: '紅霧大潮漫過渡陰關，關守住了，可關外有人沒能回來', grim: '紅霧大潮衝進了渡陰關，關裡死了人，西邊的霧到年底都沒散乾淨' }[res] + '。');
  const me = [x.kills && `打倒霧妖 ${x.kills} 隻`, x.wall && `上牆守 ${x.wall} 回`, saved && `撤回 ${saved} 人`, x.meds && `分避霧散 ${x.meds} 帖`, x.bones && `趁霧在裂口撿神骨 ${x.bones} 處`, x.led && `替拜裂教帶路 ${x.led} 人`].filter(Boolean);
  return { res, name, line: `渡陰關紅霧大潮（${name}）。三波破 ${x.breach} 波、關外 ${x.out.length - saved} 人沒回來。${me.length ? `你${me.join('、')}。` : '你沒有插手。'}` };
}
EVT_DEFS.tide = {
  n: '紅霧大潮', stages: TD.ST.map(([k, n, days]) => ({ k, n, days })),
  roll: tdTry,
  start(ev) { Object.assign(ev.d, { wk: [0, 0, 0], ww: [0, 0, 0], res: [], breach: 0, kills: 0, wall: 0, out: TD_OUT.map(() => 'trap'), lost: 0, cult: ['hide', 'hide'], led: 0, seen: 0, meds: 0, medT: 0, gv: [], bones: 0, rb: {} }); },
  enter: tdEnter, day: tdDay, end: tdEnd,
  towns: () => ['duyin'],
  tag: (ev) => `渡陰紅霧大潮・${TD.ST[ev.st][1]}${tdSt(ev) === 'pass' ? `・第 ${tdWave(ev) + 1} 波` : ''}${ev.d.breach ? `・破 ${ev.d.breach} 波` : ''}`,
  what: (ev) => ({ red: '西天發紅，紅霧大潮要過關了。渡陰關開了西門收人：關外困著四個人，帶他們穿過西門回關。', pass: `紅霧漫過關牆：今天這一波打倒 ${ev.d.wk[tdWave(ev)]}／${TD.NEED} 隻霧妖（或撞關牆下的火盆上牆守）就算守住。破兩波霧就進了關。`, ebb: '霧退回關外了：地上有發光的神骨碎片，西邊塌出幾處遺跡。' })[tdSt(ev)],
  rumor: (ev) => ({ red: '西邊的天紅得像血，關上的老兵說這回不是平常的紅霧潮，是大潮。', pass: '紅霧漫過渡陰關的關牆了！關市休市，乘黃車也不跑了。', ebb: '渡陰關的紅霧退了，關前地上撿得到神骨碎片，西邊還塌出了幾處遺跡。' })[tdSt(ev)],
  notice: (ev) => [`紅霧大潮・${TD.ST[ev.st][1]}`, {
    red: `渡陰關開西門收人：關外困著採藥的、撿骨的、商隊，誰帶他們回關，一個 ${TD.PAY.save} 兩。懸壺社在關市藥攤旁擺了避霧散，請人分給西門排隊的難民。`,
    pass: `破曉營招人守關：撞關牆下的火盆上牆（1 小時，${TD.PAY.wall} 兩），或在官道西段打倒紅霧妖；每天一波，${TD.NEED} 隻算守住。關市休市，乘黃車停駛。`,
    ebb: '霧退回關外了。關前地上的神骨碎片誰撿到算誰的；西邊塌開了幾處遺跡，進去小心侵蝕。' }[tdSt(ev)]],
  view(ev) {
    const x = ev.d, saved = x.out.filter(s => s === 'safe').length, pass = tdSt(ev) === 'pass';
    return ev2Num([['dogtag', '三波', `守 ${x.res.filter(Boolean).length}・破 ${x.breach}`], pass && ['bag', '這一波', `${x.wk[tdWave(ev)]}／${TD.NEED}`], ['a_retreat', '你打倒／上牆', `${x.kills}／${x.wall}`],
      ['bedroll', '撤回關裡', `${saved}／${x.out.length}`], ['pot_ft', '避霧散', `${x.meds}／${TD.MEDS}`], x.bones && ['bone_relic', '裂口撿骨', x.bones], x.led && ['cult_brand', '帶路', x.led]])
      + `<p class="note">霧過關三天，一天一波：打倒 ${TD.NEED} 隻（上牆一回算一隻）算守住，不然看守軍。破兩波以上是「霧進了關」（渡陰關受創、西邊侵蝕到年底、遺跡多開）；守住而且關外四個人都撤回是「關在人還」，有人沒回來是「關在人散」。</p>`;
  }
};
Object.assign(DEED, { td_lead: { cls: 'evil', base: 6 } }); DEED_N.td_lead = '替邪教帶路';
FV_STR.why.tide = '紅霧大潮時出力';

/* ---------- 接平常的紅霧潮：大潮期間 mistPhase 照大潮的階段回答 ---------- */
{ const M0 = mistPhase; mistPhase = function (t) {
  const e = S && S.evt && mapId() !== 'xikou' && tdEv();
  if (e && (t === undefined || Math.floor(t / 1440) + 1 === day())) return { red: 'omen', pass: 'strike', ebb: 'after' }[tdSt(e)];
  return M0(t);
}; }
// 霧過關的白天：枯骨獸徑的獸也照夜裡那樣換成紅霧妖（夜裡 mist.js 自己換）
{ const MB0 = mistBeasts; mistBeasts = function () {
  if (!tdOn('pass')) return MB0();
  const nt = mistNight();
  for (const e of S.ents) {
    if (e.dead || e.k !== 'mon' || e.aw || e.lair === undefined || e.mon0) continue;
    const l = LAIRS[e.lair]; if (!l || !l.src || l.src[0] !== 'kugu' || e.mistN === nt) continue;
    if (mdist(e, P) < HIDE_R && los(e.x, e.y, P.x, P.y)) continue;
    e.mistN = nt; if (rnd() < RMIST.WRAITH_P) { e.mon0 = e.mon; foeSwap(e, 'wraith'); }
  }
}; }
// 天發紅、霧過關：西邊的窩多一隻
{ const L0 = lairCap; lairCap = function (l) {
  const e = S && S.evt && tdEv(), m = mapId();
  return L0(l) + (e && tdSt(e) !== 'ebb' && (m === 'guandao' || m === 'nanhuang' || m === 'xibei' || (l.src && l.src[0] === 'kugu')) ? 1 : 0);
}; }
// 官道西段霧裡的紅霧妖：霧過關時每小時補到 TD.FOES 隻（霧牆以西）；霧過了就收掉離你遠的
function tdFoes() {
  if (mapId() !== 'guandao') return;
  const ev = tdEv();
  if (!ev || tdSt(ev) !== 'pass') { if (S.ents.some(e => e.tdFoe && !e.dead)) S.ents = S.ents.filter(e => !(e.tdFoe && !e.dead && mdist(e, P) > 5)); return; }
  const wx = Math.min(34, Math.floor(tdWallX(ev)));
  for (let n = S.ents.filter(e => e.tdFoe && !e.dead).length, i = 0; n < TD.FOES && i < 80; i++) {
    const a = Math.floor(rnd() * Math.max(2, wx)), b = 20 + Math.floor(rnd() * 39), k = K(a, b);
    if (OB[k] || !passable(a, b) || BIN[k] >= 0 || entAt(a, b) || mdist({ x: a, y: b }, P) < 6) continue;
    spawnFoe('wraith', a, b).tdFoe = 1; n++;
  }
}
{ const BH0 = beastHour; beastHour = function () { BH0(); if (S && S.evt) tdFoes(); }; }
KILL_HOOKS.push((e) => {
  const ev = tdEv(); if (!ev || tdSt(ev) !== 'pass' || e.k !== 'mon' || mapId() !== 'guandao' || !/^wraith/.test(e.mon)) return;
  const i = tdWave(ev); ev.d.wk[i]++; ev.d.kills++;
  if (ev.d.wk[i] === TD.NEED) { log('這一波紅霧妖叫你打退了。', 'good'); facRep('dawn', 2, '守渡陰關'); }
});

/* ---------- 侵蝕：官道西段的霧裡（關外快、關裡慢）；霧進了關那年，西邊地點到年底都慢慢長 ---------- */
const tdWest = () => { const m = mapId(); return m === 'nanhuang' || m.startsWith('rift') || (m === 'guandao' && P.x <= 7) || (m === 'wild' && (areaAt(P.x, P.y) || [])[0] === '枯骨獸徑'); };
function tdTick() {
  if (!S || S.over || P._away || !S.evt) return;
  const ev = tdEv(); let per = 0, why = '';
  if (ev && mapId() === 'guandao' && P.x < tdWallX(ev)) {
    const out = P.x <= 4, k = tdSt(ev); per = out ? (k === 'pass' ? TD.COR_OUT : TD.COR_IN) : k === 'pass' ? TD.COR_IN : 0; why = out ? '關外的紅霧裹上來' : '紅霧漫進了關裡';
  } else if (!ev && tdHigh() && tdWest()) { per = TD.COR_HIGH; why = '大潮過後，西邊的霧一直沒散乾淨'; }
  if (!per) return;
  P.tdAcc = (P.tdAcc || 0) + 2;
  if (P.tdAcc >= per) { P.tdAcc -= per; corruptAdd(1, why); }
}
// 霧浸神骨帶在身上：慢慢長侵蝕（不管有沒有大潮）
function tdBoneTick() {
  if (!S || S.over || P._away) return; const n = Math.min(countItem('td_bone'), TD.BONE_CAP); if (!n) return;
  P.tdBone = (P.tdBone || 0) + 2 * n; if (P.tdBone >= TD.BONE_COR) { P.tdBone -= TD.BONE_COR; corruptAdd(1, '包袱裡的霧浸神骨'); }
}
{ const MT0 = mistTick; mistTick = function (o) { MT0(o); tdTick(); tdBoneTick(); }; }

/* ---------- 不管的後果、休市、停駛 ---------- */
{ const fs0 = festShut; festShut = function (sh, t) { return fs0(sh, t) || (sh === 'dy_market' && tdOn('pass') ? '紅霧' : ''); }; }
{ const c0 = coachWhy; coachWhy = function () { return tdOn('pass') ? '紅霧漫過了渡陰關，西段的車都停了' : c0(); }; }

/* ---------- 西門：大潮期間開著，撞門出關、進關；跟著你的人一起過 ---------- */
const tdGateAt = (x, y) => mapId() === 'guandao' && x >= 5 && x <= 7 && y >= 38 && y <= 40;
const tdPals = () => S.ents.filter(e => e.follow && !e.dead && e.ev2 && /^td_[oc]/.test(e.ev2) && mdist(e, P) <= 8);
function tdGate() {
  const ev = tdEv(); if (!ev) return;
  const out = P.x < 5, pals = tdPals(), y = clamp(P.y, 38, 40), to = out ? [8, y] : [4, y], x = ev.d;
  ev2Work(10, out ? '進關' : '出關', () => {
    const at = passable(to[0], to[1]) && !entAt(to[0], to[1]) ? to : ev2Free(to[0] + (out ? 1 : -1), to[1], 4) || to;
    P.x = at[0]; P.y = at[1]; P._path = null;
    for (const e of pals) { if (e.dead) continue; placeNear(e, at[0] + (out ? 1 : -1), at[1]); e._path = null; }
    if (out) { for (const e of pals) if (/^td_o/.test(e.ev2)) tdSaved(ev, e); log(pals.length ? '守門的兵把你們讓進了關。' : '你從西門回到關裡。'); return; }
    const cult = pals.filter(e => /^td_c/.test(e.ev2));
    if (cult.length && (window.EVT_ROLL ?? rnd()) < TD.SEEN) {
      x.seen = 1; addW('consort'); facRep('dawn', -8, '替拜裂教帶路');
      evtLog('守西門的兵認出了你身後那兩個人袖口的火印：「拜裂的！站住——」你帶著拜裂教的人出了關。', 'crime');
    } else log(cult.length ? '你低著頭帶人出了西門，守門的兵沒多看。' : '守門的兵拉開側門：「霧裡的人，能帶一個是一個。」你出了關。', cult.length ? 'crime' : 'sys');
  });
}
function tdSaved(ev, e) {
  const i = +e.ev2.slice(4); if (ev.d.out[i] === 'safe') return;
  ev.d.out[i] = 'safe'; e.follow = 0; e.ev2Gone = 1;
  const p = ev2Pay('duyin', TD.PAY.save); lawDeed('ev2_save', true); facRep('dawn', 1, '撤人進關'); favorAdd(1, 'tide', 'duyin');
  say(e, '總算……回到關裡了。'); log(`你把${DEF[e.def].n.replace('困在關外的', '')}帶回了關裡（撤回 ${ev.d.out.filter(s => s === 'safe').length}／${ev.d.out.length}）。關上付了 ${p} 兩。`, 'good');
}
{ const IO0 = interactObj; interactObj = function (x, y) { if (tdGateAt(x, y) && tdEv()) return tdGate(); return IO0(x, y); }; }
{ const H0 = objHint; objHint = function (k) {
  const x = k % MW, y = (k / MW) | 0;
  if (S && S.evt && tdGateAt(x, y) && tdEv()) { const n = tdPals().length; return { how: '撞上去', act: P.x < 5 ? '進關' : '出關', t: '10 分', st: n ? `帶著 ${n} 個人一起過` : '大潮期間西門開著', off: false, need: '' }; }
  return H0(k);
}; }

/* ---------- 看得到的：火盆、藥箱、祭點、翻倒的貨車；裂口裡霧浸的神骨；退霧後的碎片、屍首、遺跡 ---------- */
const TD_RK = {};
function tdRiftSpots(m) {
  const key = MAPS[m].key(); if (TD_RK[m] && TD_RK[m].key === key) return TD_RK[m].at;
  const at = [];
  for (let i = 0; at.length < TD.BONE[0] && i < 6000; i++) {
    const k = Math.floor(h2(i, +m.slice(4), 1336) * MW * MH), a = k % MW, b = (k / MW) | 0;
    if (OB[k] || !passable(a, b) || at.some(([p, q]) => Math.abs(p - a) + Math.abs(q - b) < 8)) continue; at.push([a, b]);
  }
  return (TD_RK[m] = { key, at }).at;
}
const tdKey = (m, a, b) => `${m}:${a},${b}`;
EV2_OBJ.push(() => {
  if (!S.evt) return [];
  const ev = tdEv(), m = mapId(), out = [], X = tdX(), d = day();
  if (ev && tdSt(ev) !== 'ebb' && m.startsWith('rift')) { const got = ev.d.rb[m] || []; tdRiftSpots(m).forEach(([a, b], i) => { if (!got.includes(i)) out.push([a, b, O.TD_RBONE]); }); }
  if (m !== 'guandao' && m !== 'nanhuang' && m !== 'wild' && m !== 'xibei') return out;
  const A = tdPos(m); if (!A) return out;
  if (ev && m === 'guandao' && tdSt(ev) !== 'ebb') {
    A.fire.forEach(([a, b]) => out.push([a, b, O.TD_FIRE])); out.push([A.meds[0], A.meds[1], O.TD_MEDS], [A.rite[0], A.rite[1], O.TD_RITE], [A.cart[0], A.cart[1], O.TD_CART]);
  }
  if (X.left >= d) for (const [kind, o] of [['shard', O.TD_SHARD], ['corpse', O.TD_CORPSE]]) A[kind].forEach(([a, b], i) => { if (!X.got.includes(tdKey(m, a, b))) out.push([a, b, o, i % 2]); });
  if (X.ruin >= d) A.ruin.slice(0, X.ruinN).forEach((p) => { if (p && !X.rgot.includes(tdKey(m, p[0], p[1]))) out.push([p[0], p[1], O.TD_RUIN]); });
  return out;
});
// 臨時的人：西門排隊的難民、守門的兵、關外困著的四個人、難民棚裡藏著的兩個信徒
const TD_LOOK = {
  herb: { head: 'hat', hair: '#3a3028', skin: 2, body: 'tunic', cloth: '#5a6a4a', pants: '#3a3430', hat: '#a8885a' },
  picker: { head: 'hood', hair: '#4a4038', skin: 3, body: 'robe', cloth: '#6a6258', trim: '#3a3430', patch: 1 },
  mer0: { head: 'short', hair: '#2a2420', skin: 1, body: 'tunic', cloth: '#7a5a3a', pants: '#4a4038' },
  mer1: { head: 'hat', hair: '#3a3530', skin: 2, body: 'robe', cloth: '#5a4a6a', trim: '#c8a040', hat: '#4a3a2a' },
  gk: { head: 'helmet', hair: '#333', skin: 2, body: 'armor', cloth: '#6a4a3a', pants: '#3a3430' },
  cult: { head: 'hood', hair: '#222', skin: 2, body: 'robe', cloth: '#5a4a48', trim: '#4a1a22' }
};
[['td_herb', '困在關外的採藥人', '採藥的', TD_LOOK.herb, ['霧……霧從腳底下冒上來了！', '這邊！有人嗎！']],
  ['td_picker', '困在關外的撿骨人', '撿骨的', TD_LOOK.picker, ['骨頭不要了，命要緊。', '門……關門開了嗎？']],
  ['td_mer0', '困在關外的商隊夥計', '商隊', TD_LOOK.mer0, ['車翻了，騾子跑了……', '掌櫃的腿扭了，走不快。']],
  ['td_mer1', '困在關外的商隊掌櫃', '商隊', TD_LOOK.mer1, ['貨不要了！帶我們進關！', '咳、咳……這霧吃人。']]].forEach(([id, n, role, look, lines]) => ev2Def(id, n, role, look, lines, { lvl: 1 }));
TD_AT.queue.forEach((p, i) => ev2Def('td_q' + i, '排隊進關的難民', '關外逃進來的', i % 2 ? SLOOK.ref2 : SLOOK.ref, ['咳……這霧嗆得人喘不過氣。', '關上有藥嗎？', '後面還有人沒進來……'], { lvl: 1 }));
ev2Def('td_gk', '守西門的兵', '破曉營', TD_LOOK.gk, ['西門開著，霧裡的人能帶一個是一個。', '霧要是過了牆，大家都上去。', '別在門口擋著。'], { lvl: 8, brave: 1 });
[0, 1].forEach(i => ev2Def('td_cult' + i, '縮在難民棚裡的人', '難民？', TD_LOOK.cult, ['……霧在叫。', '（他把手縮進袖子裡，袖口有一道燒焦的印子。）'], { lvl: 2 }));
// 跟著你的人（撤回的、帶路的）：照 maps.js gotoMap 帶同伴的那套跟你過圖（這裡把他們登記進每張圖的「臨時的人」，ev2Sync 才不收掉）；
//   離你超過 TD.LOSE 格就跟丟了（回原處等），被打倒算沒了
const tdFolKey = (k, i) => (k === 'out' ? 'td_o' : 'td_c') + i;
function tdFolCheck(x) {
  for (const k of ['out', 'cult']) x[k].forEach((s, i) => {
    if (s !== 'fol') return; const e = S.ents.find(o => o.ev2 === tdFolKey(k, i));
    if (e && e.dead) { x[k][i] = k === 'out' ? 'lost' : 'gone'; evtLog(`你帶著的${DEF[e.def].n.replace('困在關外的', '')}倒在了路上。`, 'bad'); }
    else if (!e || !e.follow) { x[k][i] = k === 'out' ? 'trap' : 'hide'; if (e) { e.follow = 0; e._path = null; } log(`${e ? DEF[e.def].n.replace('困在關外的', '') : '跟著你的人'}跟丟了，回原處等著。`, 'bad'); }
  });
}
EV2_ENT.push(() => {
  const ev = S.evt && tdEv(), w = {}; if (!ev) return w;
  const x = ev.d; tdFolCheck(x);
  for (const k of ['out', 'cult']) x[k].forEach((s, i) => { if (s !== 'fol') return; const e = S.ents.find(o => o.ev2 === tdFolKey(k, i) && !o.dead); if (e) w[tdFolKey(k, i)] = { def: e.def, at: [e.x, e.y] }; });
  if (mapId() !== 'guandao' || tdSt(ev) === 'ebb') return w;
  const A = tdPos('guandao');
  TD_AT.queue.forEach((at, i) => (w['td_q' + i] = { def: 'td_q' + i, at }));
  w.td_gk = { def: 'td_gk', at: TD_AT.gk };
  x.out.forEach((s, i) => { if (s === 'trap' || s === 'fol') w['td_o' + i] = w['td_o' + i] || { def: TD_OUT[i], at: A.out4[i], yr: 'wave' }; });
  x.cult.forEach((s, i) => { if (s === 'hide' || s === 'fol') w['td_c' + i] = w['td_c' + i] || { def: 'td_cult' + i, at: A.cult[i] }; });
  return w;
});
// 跟著你的人：走在你後面（不打架）
{ const NT0 = npcTurn; npcTurn = function (e) {
  if (!e.follow || !e.ev2 || !/^td_/.test(e.ev2) || e.dead) return NT0(e);
  if (P._away) return;
  if (mdist(e, P) > TD.LOSE) { e.follow = 0; return; }   // 跟丟：下一次 ev2 同步時記回「困著」
  if (mdist(e, P) > 1) stepTo(e, P.x, P.y); else if (rnd() < .03) UI.emote(e, pick(DEF[e.def].lines));
}; }
// 光影之後：天光、霧牆、光（mist.js 的紅霧畫完再畫）
const TD_WEST = { wild: .35, fuzhao: .3, zhangze: .45, zhenxi: .55, xibei: .7, guandao: .7, nanhuang: .85, front: 1 };
function tdSkyS() {
  const ev = tdEv(), m = mapId(); let w = TD_WEST[m]; if (!ev || w === undefined) return 0;
  if (m === 'guandao' || m === 'wild') w += .3 * (1 - clamp(camx / 16 + VW / 32, 0, MW) / MW) - .1;   // 同一張圖也是越往西越重
  return clamp(w, 0, 1) * [.65, 1, .35][ev.st];
}
{ const MF0 = mistFx; mistFx = function (now, hh, na) {
  MF0(now, hh, na); if (!S || !S.evt) return;
  const ev = tdEv(), m = mapId(), X = tdX();
  if (ev) {
    const gd = m === 'guandao', wall = gd ? tdWallX(ev) : null, pp = rpos(P, now);
    tdSkyDraw(now, tdSkyS(), wall, na, gd && P.x < wall + 2 ? [pp[0] * 16 + 8 - camx, pp[1] * 16 + 6 - camy] : null, 8);
    if (gd && camx < 12 * 16) {   // 關牆上的守軍與火盆畫在霧上面：霧再濃也看得到牆頭有人守
      const y0 = Math.max(0, (camy >> 4) - 1), y1 = Math.min(MH - 1, ((camy + VH) >> 4) + 1);
      tdWallDraw(now, 0, y0, 12, y1, tdSt(ev) === 'ebb' ? [] : TD_AT.wallmen, TD_AT.wallfire);
      for (const y of TD_AT.wallfire) tdGlow(6, y - 1, now, 'fire');
    }
  }
  if (ev || X.left >= day()) {
    const x0 = Math.max(0, (camx >> 4) - 1), x1 = Math.min(MW - 1, ((camx + VW) >> 4) + 1), y0 = Math.max(0, (camy >> 4) - 1), y1 = Math.min(MH - 1, ((camy + VH) >> 4) + 1);
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const o = OB[K(x, y)]; if (o === O.TD_SHARD) tdGlow(x, y, now, 'bone'); else if (o === O.TD_FIRE) tdGlow(x, y, now, 'fire'); }
  }
}; }
// 裂口裡：霧浸的神骨在黑暗裡自己發光（看過的格子就看得到）
{ const DD0 = dunDark; dunDark = function (now, pp, x0, y0, x1, y1) {
  DD0(now, pp, x0, y0, x1, y1); if (!S.evt || !tdEv() || !mapId().startsWith('rift')) return;
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const k = K(x, y); if (OB[k] === O.TD_RBONE && SEEN[k]) tdGlow(x, y, now, 'bone'); }
}; }
{ const NS0 = npcSync; npcSync = function () { NS0(); if (!S || !S.ents) return; if (!OBJSPR[O.TD_FIRE]) buildTideSprites(); if (S.evt && mapId() === 'guandao' && TD_FOE_AT !== day() + ':' + hour()) { TD_FOE_AT = day() + ':' + hour(); tdFoes(); } }; }
let TD_FOE_AT = '';

/* ---------- 撞上去：上牆守、拿藥、祭點、撿神骨、碎片、屍首、遺跡 ---------- */
ODEF[O.TD_FIRE].hint = () => {
  const ev = tdEv(); if (!ev || tdSt(ev) !== 'pass') return { how: '撞上去', act: '看', t: '', st: '霧還沒過關，守軍在牆上候著', off: true, need: '' };
  const i = tdWave(ev), n = ev.d.ww[i];
  return ev2H('上牆守關', '1 小時', `這一波 ${ev.d.wk[i]}／${TD.NEED}・破曉付 ${TD.PAY.wall} 兩`, n >= TD.WALL_MAX ? `這一波你在牆上守了 ${TD.WALL_MAX} 回・等明天清晨的下一波，或去霧裡打霧妖` : '');
};
ODEF[O.TD_FIRE].go = () => {
  const ev = tdEv(); if (!ev || tdSt(ev) !== 'pass') return; const i = tdWave(ev); if (ev.d.ww[i] >= TD.WALL_MAX) return;
  ev2Work(60, '守牆', () => {
    ev.d.ww[i]++; ev.d.wall++; ev.d.wk[i]++; const hurt = ri(3, 8); P.hp = Math.max(1, P.hp - hurt);
    const p = ev2Pay('duyin', TD.PAY.wall); facRep('dawn', 1, '上牆守關'); favorAdd(0.5, 'tide', 'duyin');
    log(`你在牆頭守了 1 小時，往霧裡射箭、拿槍捅翻上來的霧妖，自己也挨了幾下（生命 −${hurt}）。這一波 ${ev.d.wk[i]}／${TD.NEED}。破曉付了 ${p} 兩。`, 'good');
  });
};
ODEF[O.TD_MEDS].hint = () => {
  const ev = tdEv(), left = ev ? TD.MED_MAX - ev.d.medT : 0;
  if (!ev || left <= 0) return { how: '撞上去', act: '看', t: '', st: '藥箱空了', off: true, need: '' };
  return countItem('td_ward') ? ev2H('拿避霧散', '', '', `身上還有 ${countItem('td_ward')} 帖・先分給西門排隊的難民`) : ev2H('拿避霧散', '', `一次 ${TD.MED_TAKE} 帖・分給西門排隊的難民`);
};
ODEF[O.TD_MEDS].go = () => {
  const ev = tdEv(); if (!ev || countItem('td_ward') || ev.d.medT >= TD.MED_MAX) return;
  const n = Math.min(TD.MED_TAKE, TD.MED_MAX - ev.d.medT); ev.d.medT += n; addItem('td_ward', n);
  log(`懸壺社的人塞給你 ${n} 帖避霧散：「西門排隊的，一人一帖。」`, 'good'); UI.refresh();
};
ODEF[O.TD_RITE].hint = () => {
  const ev = tdEv(), n = tdPals().filter(e => /^td_c/.test(e.ev2)).length;
  if (!ev || tdSt(ev) === 'ebb') return { how: '撞上去', act: '看', t: '', st: '燒焦的平石', off: true, need: '' };
  return n ? { how: '撞上去', act: '交人上祭（重惡）', t: '', st: `帶著 ${n} 個信徒・一個 ${TD.PAY.lead} 兩`, off: false, need: '', crime: 1 } : { how: '撞上去', act: '看', t: '', st: '拜裂教的祭點', off: true, need: '' };
};
ODEF[O.TD_RITE].go = () => {
  const ev = tdEv(); if (!ev || tdSt(ev) === 'ebb') return;
  const L = tdPals().filter(e => /^td_c/.test(e.ev2) && mdist(e, P) <= 4); if (!L.length) return log('平石上的紅蠟燒得正旺，四下沒有人。');
  for (const e of L) {
    const i = +e.ev2.slice(4); ev.d.cult[i] = 'led'; ev.d.led++; e.follow = 0; e.ev2Gone = 1; P.gold += TD.PAY.lead; say(e, '淵下……記你一筆。');
    lawDeed('td_lead', !!ev.d.seen);
  }
  if (typeof cultIn === 'function' && cultIn()) evMerit(L.length, '替淵門帶路');
  evtLog(`你把 ${L.length} 個拜裂教的人帶到了霧裡的祭點。他們跪下來，對著霧唱起來，霧好像更濃了。`, 'crime'); UI.refresh();
};
ODEF[O.TD_CART].hint = () => ({ how: '撞上去', act: '看', t: '', st: '商隊的貨車，人比貨要緊', off: true, need: '' });
ODEF[O.TD_RBONE].hint = () => ev2H('撿神骨', '半小時', `兩塊・侵蝕 +${TD.BONE[2]}`);
ODEF[O.TD_RBONE].go = (a, b) => {
  const ev = tdEv(), m = mapId(); if (!ev) return; const i = tdRiftSpots(m).findIndex(([p, q]) => p === a && q === b); if (i < 0) return;
  ev2Work(30, '撿神骨', () => {
    (ev.d.rb[m] || (ev.d.rb[m] = [])).push(i); ev.d.bones++; addItem('td_bone', TD.BONE[1]);
    log(`你從霧裡扒出一截燙手的神骨，敲成 ${TD.BONE[1]} 塊霧浸神骨。`, 'good'); corruptAdd(TD.BONE[2], '大潮的紅霧順著神骨爬上手臂');
  });
};
const tdPick = (kind) => (a, b) => {
  const X = tdX(), key = tdKey(mapId(), a, b); if (X.got.includes(key)) return;
  ev2Work(kind === 'shard' ? 10 : 20, kind === 'shard' ? '撿碎片' : '翻屍首', () => {
    X.got.push(key);
    if (kind === 'shard') { addItem('td_bone', 1); log('你把地上那截發光的骨片撿了起來：霧浸神骨，摸著發燙。', 'good'); }
    else { const n = ri(3, 12); P.gold += n; addItem('dogtag', 1); log(`屍首身上還有 ${n} 兩碎銀和一塊軍牌。`); corruptAdd(1, '屍首上還沾著紅霧'); }
  });
};
ODEF[O.TD_SHARD].hint = () => ev2H('撿神骨碎片', '10 分', '霧帶出來的，誰撿到算誰的');
ODEF[O.TD_SHARD].go = tdPick('shard');
ODEF[O.TD_CORPSE].hint = () => ev2H('翻屍首', '20 分', `侵蝕 +1`);
ODEF[O.TD_CORPSE].go = tdPick('corpse');
ODEF[O.TD_RUIN].hint = () => ev2H('探遺跡', '1 小時', `侵蝕 +1・裡頭可能有霧妖・開到第 ${tdX().ruin} 日`);
ODEF[O.TD_RUIN].go = (a, b) => {
  const X = tdX(), key = tdKey(mapId(), a, b); if (X.rgot.includes(key)) return;
  ev2Work(60, '探遺跡', () => {
    X.rgot.push(key); const n = ri(15, 40), it = pick(['td_bone', 'blood_moss', 'dogtag']); P.gold += n; addItem(it, 1);
    log(`你摸進塌開的石砌通道，在一具披甲的遺骸旁找到 ${n} 兩和一份${ITEMS[it].n}。通道再往裡就塌死了。`, 'good'); corruptAdd(1, '遺跡裡的紅霧');
    if ((window.EVT_ROLL ?? rnd()) < 0.35) { const q = ev2Free(a, b + 1, 3); if (q) { spawnFoe('wraith', q[0], q[1]); log('霧裡跟著你爬出來一隻紅霧妖！', 'bad'); } }
  });
};
// 人：關外困著的（帶他回關）、排隊的難民（給避霧散）、藏著的信徒（帶路）
HB.td_take = ['bedroll', '帶他回關']; HB.td_give = ['pot_ft', '給避霧散']; HB.td_lead = ['cult_brand', '帶他出關']; HB.td_ask = ['ui_talk', '問'];
TD_OUT.forEach(id => { DEF[id].head = (e) => headOpen({ kind: 'ent', e, line: `「${pick(DEF[e.def].lines)}」`,
  rows() { return [[{ act: 'td_take', label: '帶他回關', extra: '他跟著你走，一起穿過西門就算撤回' }, { act: 'ev2_bye', label: '走開' }]]; },
  on: { td_take() { const ev = tdEv(), i = +e.ev2.slice(4); if (!ev || ev.d.out[i] === 'safe') return headClose(); ev.d.out[i] = 'fol'; e.follow = 1; headClose(); say(e, `我跟著你！回關走西門，往${dyDir(e, [6, 39])}。`); UI.refresh(); }, ev2_bye() { headClose(); } } }); });
TD_AT.queue.forEach((p, i) => { DEF['td_q' + i].head = (e) => {
  const ev = tdEv(), gave = ev && ev.d.gv.includes(i), n = countItem('td_ward');
  headOpen({ kind: 'ent', e, line: gave ? '「藥含著呢，好多了。」' : '「咳……關上有藥嗎？」',
    rows() { return [[{ act: 'td_give', label: '給避霧散', extra: gave ? '給過了' : n ? `一帖・身上 ${n} 帖` : '身上沒有・關市藥攤旁懸壺社的藥箱拿', dis: gave || !n }, { act: 'ev2_bye', label: '走開' }]]; },
    on: { td_give() {
      const ev = tdEv(); if (!ev || ev.d.gv.includes(i) || !countItem('td_ward')) return; headClose(); takeItems('td_ward', 1); ev.d.gv.push(i); ev.d.meds++;
      const g = gd('xuanhu'); g.rep = r2(g.rep + 0.5); lawDeed('alms', true); favorAdd(0.5, 'tide', 'duyin'); say(e, '謝謝……謝謝。');
      log(`你把一帖避霧散給了排隊的難民（${ev.d.meds}／${TD.MEDS}）。懸壺社聲望 +0.5。`, 'good'); UI.refresh();
    }, ev2_bye() { headClose(); } } });
}; });
[0, 1].forEach(i => { DEF['td_cult' + i].head = (e) => headOpen({ kind: 'ent', e, line: e.follow ? '「走吧。祭點就在關外的霧裡。」' : '（他壓低聲音）「你是要出關的？帶我們到霧裡的祭點去，淵下記你一筆。四十兩。」',
  rows() { return [[{ act: 'td_lead', label: '帶他出關（重惡）', extra: `關外霧裡的祭點・${TD.PAY.lead} 兩・出西門時守兵可能看見`, cls: 'crime', dis: !!e.follow }, { act: 'td_ask', label: '問' }, { act: 'ev2_bye', label: '走開' }]]; },
  on: {
    td_lead() { const ev = tdEv(); if (!ev || tdSt(ev) === 'ebb') return headClose(); ev.d.cult[i] = 'fol'; e.follow = 1; headClose(); say(e, '……走。出西門，祭點在關外的霧裡。'); UI.refresh(); },
    td_ask() { this.line = '「淵在叫。大潮一年才一回，霧進得越深，淵就醒得越多。」他袖口那道火印一閃就收了回去。'; headRender(); },
    ev2_bye() { headClose(); } } }); });

/* ---------- 霧浸神骨的去處：黑市收、賣給巫祝、懸壺社淨化 ---------- */
{ const B0 = stallBuys; stallBuys = function (it, sh) { return it.id === 'td_bone' && !SHOPS[sh].ped ? 1 : B0(it, sh); }; }   // 黑攤、後巷暗買主照價收（貨郎不收）
const tdBoneCult = () => Math.round(ITEMS.td_bone.v * TD.BONE_CULT);
CULT.GIFTS.push(['td_bone', 1]);   // 入了教的也能拿來供奉
{ const U0 = ODEF[O.JK_TABLE].use; ODEF[O.JK_TABLE].use = (x, y, k) => {
  const n = countItem('td_bone'); if (!n) return U0(x, y, k);
  UI.choice('供桌', `添炭的巫祝盯著你包袱裡透出的紅光：「霧浸的骨頭……淵下要。一塊 ${tdBoneCult()} 兩。」`, [
    [`賣給巫祝（${n} 塊・${n * tdBoneCult()} 兩・通匪）`, () => { const m = countItem('td_bone'); if (!m) return; takeItems('td_bone', m); P.gold += m * tdBoneCult(); lawDeed('consort', false); CULT_FLARE = performance.now(); log(`你把 ${m} 塊霧浸神骨擺上供桌，巫祝數了 ${m * tdBoneCult()} 兩給你。炭盆的火竄得老高。`, 'crime'); UI.refresh(); }],
    ['先不賣，看看供桌', () => U0(x, y, k)]]);
}; }
Object.assign(DEED, { td_purify: { cls: 'good_mid', base: 1 } }); DEED_N.td_purify = '淨化神骨';
HB.td_purify = ['bone_relic', '淨化'];
WK_TALK.push((e) => (e.def === 'np_baizhu' || e.def === 'np_kushen') && countItem('td_bone') ? [{ act: 'td_purify', label: '交霧浸神骨淨化', extra: `${countItem('td_bone')} 塊・懸壺社聲望 +${TD.BONE_REP} 一塊・不給錢` }] : []);
WK_ON.td_purify = function () {
  const n = countItem('td_bone'); if (!n) return; takeItems('td_bone', n);
  const g = gd('xuanhu'); g.rep = r2(g.rep + TD.BONE_REP * n); lawDeed('td_purify', true);
  this.line = '「這東西不能留在外頭。社裡用艾火和藥湯慢慢燙，燙到不發紅了，再埋回地裡。」'; log(`你把 ${n} 塊霧浸神骨交給懸壺社淨化。懸壺社聲望 +${r2(TD.BONE_REP * n)}。`, 'good'); headRender(); UI.refresh();
};

/* ---------- 說明頁：「大事件」那頁接幾列、「紅霧與侵蝕」那頁補一句 ---------- */
{ const HP0 = helpPages; helpPages = function () {
  const p = HP0(), big = p.find(x => x[0] === '大事件'), mist = p.find(x => x[0] === '紅霧與侵蝕'), add = (pg, rows) => { if (pg) pg[1] = pg[1].replace(/<\/div>$/, kv(rows).replace(/^<div class="keys">/, '')); };
  add(big, [
    ['紅霧大潮', `紅霧潮第一天可能變大潮（一年最多一次）：天發紅 2 日 → 霧過關 3 日 → 退霧 1 日。撞渡陰關西門出入，帶關外困著的人回關；霧過關時一天一波，打倒 ${TD.NEED} 隻紅霧妖或撞火盆上牆守；藥箱拿避霧散分給排隊的難民`],
    ['大潮的暗路與結局', `暗路：裂口裡撿霧浸神骨；替拜裂教信徒帶路到關外祭點（重惡，被看見算通邪）。全撤回又守住是「${TD_NAME.held}」，有人沒回是「${TD_NAME.hard}」，破兩波是「${TD_NAME.grim}」（關受創、西邊侵蝕偏高到年底）。退霧後撿神骨碎片、探塌開的遺跡`]]);
  add(mist, [['紅霧大潮', '一年最多一次的加強版：霧漫過渡陰關的關牆，關裡也長侵蝕、白天也出紅霧妖（見「大事件」頁）。撿到的霧浸神骨帶著會長侵蝕：黑市、祭窟巫祝收，懸壺社肯淨化']]);
  return p;
}; }
if (HELP_LEAD['大事件']) HELP_LEAD['大事件'] = HELP_LEAD['大事件'].replace('獸王出山：', '獸王出山、紅霧大潮：');
