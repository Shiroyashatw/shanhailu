'use strict';
/* V2-SA 雪封（SPEC-V2-CAL 第 2 節表第 4 列）：冬天暴風雪一個冬天第二次來、或一次下滿三天，過後第一天灰窯鎮被雪封。登記成 EVT_DEFS.snow（evt.js），排在時疫後面。
 * 三段約七天：封山 2 日 → 斷糧 3 日 → 開路 2 日。
 * 粥棚存糧 pool 是一個數字：封山每天吃 3、斷糧每天吃 6、開路每天吃 3；不夠的那一截每 3 份凍死／餓死一人（只記數字＋一行紀錄），秩序跟著掉。
 * 好路：城門外雪牆撞上去帶人挖（2 小時一趟，三趟打通；開路時鎮上自己也挖）；路通了到驛站扛糧（2 小時，存糧 +10，最多三趟）；
 *   粥鍋捐自己的吃食（一份 +1）；北邊林子裡困著一個獵戶，背他下山（1 小時）。
 * 暗路：斷糧時糧價翻倍，在灰窯鎮的店賣吃食＝發災財（惡）；夜裡（21–5 時）撬鎮衙糧倉（偷竊，存糧 −6）。
 * 看得到的：城門外一道雪牆、挖路的人龍（有人挖過或到了開路）、窯神廟前的粥棚與排隊的人（斷糧起）。
 * 存檔 S.evt.cur.d = { pool, dead, dug, open: '' | 'you' | 'town', hauled, gave, hunter: 'trap' | 'saved' | 'dead', sold, stole, thief 偷過的那晚 }。 */
Object.assign(O, { SN_WALL: 1153, SN_POT: 1154, SN_SHED: 1155, SN_GRAN: 1156, SN_SACK: 1157 });
ODEF[O.SN_WALL] = { n: '雪牆', b: true, s: false, l: 0, t: '風雪把城門外堆成一道比人還高的雪牆，路整個斷了。' };
ODEF[O.SN_POT] = { n: '粥鍋', b: true, s: false, l: 0, t: '架在柴火上的大鐵鍋，稀得照得見人影的粥。' };
ODEF[O.SN_SHED] = { n: '粥棚', b: true, s: false, l: 0, t: '幾根竹竿撐著草蓆，鎮衙搭的施粥棚。' };
ODEF[O.SN_GRAN] = { n: '鎮衙糧倉', b: true, s: false, l: 0, t: '鎮衙的糧倉，門上掛著大鎖，裡頭堆著救命的糧。' };
ODEF[O.SN_SACK] = { n: '驛站的糧包', b: true, s: false, l: 0, t: '從外頭運到驛站的糧，等人扛進城。' };
const SN = {
  ST: [['seal', '封山', 2], ['short', '斷糧', 3], ['dig', '開路', 2]], TOWN: 'huiyao',
  POOL: 12, EAT: [3, 6, 3], PER_DEAD: 3, O_HIT: -0.5,
  DIG: 120, DIG_N: 3, HAUL: 120, HAUL_ADD: 10, HAUL_MAX: 3, TOWN_OPEN: 6, HUNT: 60, HUNT_GIFT: 15,
  STEAL: 30, STEAL_N: 4, STEAL_POOL: 6, PRICE: 2,
  END: { held: [0, '熬過'], hard: [4, '吃緊'], grim: [1e9, '饑寒'] }
};
// 灰窯原上的佈置（wild 圖）：雪牆一排（中間兩格是路）、驛站糧包、粥鍋與棚、排隊、挖路的人、糧倉、困住的獵戶
const SN_AT = {
  wall: [76, 91, 47], road: [83, 84], sack: [[86, 46], [87, 46]], pot: [75, 25], shed: [74, 25], queue: [[76, 25], [77, 25], [78, 25], [79, 25], [80, 25], [81, 25]],
  dig: [[83, 48], [84, 49], [83, 50], [84, 51], [83, 52], [84, 53]], gran: [[91, 21], [92, 21]], hunter: [20, 66]
};
const snEv = () => { const e = evtNow(); return e && e.key === 'snow' ? e : null; };
const snHere = () => (snEv() && CUR_MAP === 'wild' ? snEv() : null);
const snSt = (ev) => SN.ST[ev.st][0];
const snWallOn = (ev) => !ev.d.open;

/* ---------- 起事：暴風雪過後第一天 ---------- */
function snRoll(d) {
  if (!S) return null; const seed = S.seed >>> 0, e = blizAtW(seed, d - 1);
  if (!e || e.phase !== 'after' || e.day !== 1) return null;
  const all = blizYear(seed, Math.floor((d - 1) / BZ_YD)), i = all.findIndex(x => x.strikeStart === e.strikeStart);
  return e.strikeEnd - e.strikeStart + 1 >= 3 || i >= 1 ? SN.TOWN : null;
}
function snDay(ev, d) {
  const x = ev.d, k = ev.st, eat = SN.EAT[k]; if (d <= (x.ate || 0) || d <= ev.born) return;   // 補跑的日子比開封還早（evt.js 一次補多天）：不算
  x.ate = d; x.pool -= eat;
  if (x.pool < 0) {
    const n = Math.max(1, Math.round(-x.pool / SN.PER_DEAD)); x.pool = 0; x.dead += n;
    twShift('O', SN.O_HIT, SN.TOWN);
    evtLog(`灰窯鎮的粥棚斷了粥：難民棚裡一夜凍死、餓死了 ${n} 人（雪封以來共 ${x.dead} 人）。`, 'bad');
  }
  if (snSt(ev) === 'dig' && !x.open && d - ev.sd >= 1) { x.open = 'town'; x.pool += SN.TOWN_OPEN; evtLog('鎮上的人自己把城門外的雪牆挖通了，驛站的糧車進了城。'); }
}
function snEnter(ev, i) {
  const x = ev.d;
  if (i === 0) evtLog('暴風雪把灰窯鎮封住了：城門外一道雪牆，驛站的糧車進不來。鎮衙在窯神廟前開了粥棚。');
  if (i === 1) evtLog(`灰窯鎮斷糧了：糧價翻倍，粥棚前排起長隊（存糧 ${x.pool} 份）。`);
  if (i === 2) {
    if (x.hunter === 'trap') { x.hunter = 'dead'; x.dead++; evtLog('困在北邊林子裡的獵戶，沒等到人去找。'); }
    evtLog(x.open ? '雪牆已經通了，鎮上的人接著清路。' : '鎮衙召齊了人手，一排人扛著鏟子去挖城門外的雪牆。');
  }
}
function snEnd(ev) {
  const x = ev.d, E = x.dead <= SN.END.held[0] ? SN.END.held : x.dead <= SN.END.hard[0] ? SN.END.hard : SN.END.grim, res = E === SN.END.held ? 'held' : E === SN.END.hard ? 'hard' : 'grim';
  if (res === 'grim') twShift('P', -1, SN.TOWN);
  const good = [x.dug && `挖雪牆 ${x.dug} 趟`, x.hauled && `扛糧 ${x.hauled} 趟`, x.gave && `捐吃食 ${x.gave} 份`, x.hunter === 'saved' && '救下獵戶'].filter(Boolean);
  const bad = [x.sold && `趁荒賣糧 ${x.sold} 份`, x.stole && `夜偷糧倉 ${x.stole} 次`].filter(Boolean);
  const me = good.length || bad.length ? `你${good.concat(bad).join('、')}。` : '你沒有插手。';
  return { res, name: E[1], line: `灰窯鎮雪封七日（${E[1]}）。凍死、餓死 ${x.dead} 人。${me}` };
}
EVT_DEFS.snow = {
  n: '雪封', stages: SN.ST.map(([k, n, days]) => ({ k, n, days })),
  roll: snRoll,
  start(ev) { Object.assign(ev.d, { pool: SN.POOL, dead: 0, dug: 0, open: '', hauled: 0, gave: 0, hunter: 'trap', sold: 0, stole: 0, thief: -1 }); },
  enter: snEnter, day: snDay, end: snEnd,
  towns: () => [SN.TOWN],
  tag: (ev) => `灰窯雪封・${SN.ST[ev.st][1]}${ev.d.open ? '・路通了' : ''}`,
  what: (ev) => `城門外雪牆${ev.d.open ? '已經挖通' : '封著路'}；粥棚存糧 ${ev.d.pool} 份，${['封山', '斷糧', '開路'][ev.st]}每天吃 ${SN.EAT[ev.st]} 份，不夠就有人凍死、餓死（已經 ${ev.d.dead} 人）。`,
  rumor: (ev) => ({ seal: '灰窯鎮叫雪封了，城門外的雪堆得比人高，車進不去。', short: '灰窯鎮斷糧了，窯神廟前的粥棚排了好長一條隊。', dig: '灰窯鎮在挖路了，驛站的糧等著進城。' }[snSt(ev)]),
  notice: (ev) => ['灰窯雪封', `城門外雪牆封路：撞雪牆帶人挖（2 小時一趟，三趟打通）；路通了到驛站扛糧進城（2 小時）；窯神廟前粥棚收吃食。${ev.d.hunter === 'trap' ? '北邊林子裡困了一個獵戶，有人去找嗎？' : ''}`],
  view(ev) {
    const x = ev.d, ic = (i, label, v) => `<span><img src="${icoURL(i)}" alt="">${label} <b>${v}</b></span>`;
    return `<div class="evnum">${ic('bread', '粥棚存糧', x.pool)}${ic('incense', '凍死餓死', x.dead)}${ic('hoe', '雪牆', x.open ? '通了' : `${x.dug}/${SN.DIG_N}`)}${ic('sack', '你扛糧', x.hauled)}${ic('ration', '你捐吃食', x.gave)}${ic('bedroll', '獵戶', { trap: '困著', saved: '救下了', dead: '沒了' }[x.hunter])}</div>`
      + `<p class="note">存糧封山、開路每天吃 ${SN.EAT[0]} 份，斷糧每天吃 ${SN.EAT[1]} 份；不夠的每 ${SN.PER_DEAD} 份死一人。沒有人死是熬過、${SN.END.hard[0]} 人以內吃緊、更多是饑寒。</p>`;
  }
};

/* ---------- 乘黃車：雪牆沒通不跑；斷糧時灰窯鎮的吃食買賣都翻倍 ---------- */
{ const c0 = coachWhy; coachWhy = function () { const ev = snEv(); return ev && !ev.d.open ? '灰窯鎮雪封，城門外的雪牆還沒挖通' : c0(); }; }
const snFood = (id) => ITEMS[id] && ITEMS[id].t === 'food' && id !== 'quack_pill';
const snDear = (e, id) => { const ev = snEv(), sh = shopOf(e); return !!ev && snSt(ev) === 'short' && /^hy_/.test(sh || '') && snFood(id); };
PRICE_MULTS.unshift((e, id) => (snDear(e, id) ? SN.PRICE : 1));
SELL_MULTS.unshift((e, it) => (snDear(e, it.id) ? SN.PRICE : 1));
{ const S0 = sell; sell = function (e, idx, n) {
  const it = P.inv[idx], hot = it && snDear(e, it.id), id = it && it.id, c0 = it ? countItem(id) : 0;
  const r = S0(e, idx, n), k = hot ? c0 - countItem(id) : 0;
  if (k > 0) { snEv().d.sold += k; lawDeed('profiteer', witnesses().length > 1); log('雪封斷糧，你把吃食高價賣給店家：這叫發災財。', 'crime'); }
  return r;
}; }

/* ---------- 地圖上的東西 ---------- */
const SN_KS = [];
function snWantObj(ev) {
  const w = new Map(), x = ev.d, k = snSt(ev);
  if (snWallOn(ev)) for (let i = SN_AT.wall[0]; i <= SN_AT.wall[1]; i++) w.set(K(i, SN_AT.wall[2]), [O.SN_WALL, SN_AT.road.includes(i) ? 1 + Math.min(2, x.dug) : (i * 7) % 3 === 0 ? 4 : 0]);
  w.set(K(...SN_AT.pot), [O.SN_POT, 0]); w.set(K(...SN_AT.shed), [O.SN_SHED, 0]);
  SN_AT.gran.forEach(([a, b], i) => w.set(K(a, b), [O.SN_GRAN, i]));
  if (x.open && x.hauled < SN.HAUL_MAX) SN_AT.sack.forEach(([a, b], i) => w.set(K(a, b), [O.SN_SACK, i]));
  return w;
}
// 臨時的人：排隊的、挖路的、困住的獵戶
const snDef = (id, n, role, look, lines, pos) => (DEF[id] = { id, n, role, job: 'drifter', temper: 'quiet', lvl: 1, look, pos, sched: [[0, pos[0], pos[1], 0]], lines });
const SN_LOOK = [['#6a5e50', '#4a4038'], ['#5a6070', '#3a4050'], ['#7a6040', '#4a3a28'], ['#5a5a48', '#3a3a30'], ['#706458', '#4a4038'], ['#4e5a50', '#30382e']];
SN_AT.queue.forEach((p, i) => snDef('sn_q' + i, '排隊領粥的人', '難民', i % 2 ? { head: 'bun', hair: '#2a2622', skin: 1 + (i % 3), body: 'dress', cloth: SN_LOOK[i][0] } : { head: 'hood', hair: '#3a3028', skin: 2, body: 'tunic', cloth: SN_LOOK[i][0], pants: SN_LOOK[i][1] }, ['……還有粥嗎？', '排了一早上了。', '好冷……'], p));
SN_AT.dig.forEach((p, i) => snDef('sn_d' + i, '挖路的人', '鎮上的壯丁', { head: i % 2 ? 'hat' : 'short', hair: '#2a2622', skin: 1 + (i % 3), body: 'tunic', cloth: SN_LOOK[(i + 2) % 6][0], pants: '#3a3430', hat: '#8a7a5a' }, ['嘿——喲！', '再挖兩丈就通了。', '手都凍裂了。'], p));
snDef('sn_hunter', '困住的獵戶', '山裡的獵戶', { head: 'hood', hair: '#3a3028', skin: 2, body: 'tunic', cloth: '#5a5434', pants: '#3a3430' }, ['……腿……斷了……'], SN_AT.hunter);
function snWantEnts(ev) {
  const w = {}, x = ev.d, h = hour(), day0 = h >= 6 && h < 19;
  if (ev.st >= 1 && day0) SN_AT.queue.forEach((p, i) => { w['q' + i] = { def: 'sn_q' + i, at: p }; });
  if ((!x.open && (x.dug > 0 || snSt(ev) === 'dig')) || (snSt(ev) === 'dig' && day0)) SN_AT.dig.forEach((p, i) => { w['d' + i] = { def: 'sn_d' + i, at: p }; });
  if (x.hunter === 'trap') w.hunter = { def: 'sn_hunter', at: SN_AT.hunter, lie: 1 };
  return w;
}
function snSyncEnts(ev) {
  const w = ev && CUR_MAP === 'wild' ? snWantEnts(ev) : {};
  for (const e of S.ents) if (e.sn && !e.dead && !w[e.sn]) e.dead = e.snGone = 1;
  if (S.ents.some(e => e.snGone)) S.ents = S.ents.filter(e => !e.snGone);
  for (const key in w) {
    if (S.ents.some(e => e.sn === key && !e.dead)) continue;
    const o = w[key]; if (entAt(o.at[0], o.at[1]) || (P.x === o.at[0] && P.y === o.at[1])) continue;
    const m = mkNpc(DEF[o.def]); Object.assign(m, { id: 'sn' + key + '_' + ev.id, sn: key, at: o.at, x: o.at[0], y: o.at[1], gold: 0, inv: [] });
    if (o.lie) Object.assign(m, { down: { how: 'frost' }, ko: 1e9 });
    S.ents.push(m);
  }
}
function snSync() {
  if (!S || !OB || !P || !S.ents) return;
  if (!OBJSPR[O.SN_WALL]) snSprites();
  const ev = snHere(); bzPlace(ev ? snWantObj(ev) : new Map(), SN_KS); snSyncEnts(ev);
}
{ const NS0 = npcSync; npcSync = function () { NS0(); snSync(); }; }
{ const tp0 = tickPlayer; tickPlayer = function (o) { tp0(o); if (S && !S.over && P) snSync(); }; }
{ const NT0 = npcTurn; npcTurn = function (e) {
  if (!e.sn || e.down || e.st === 'h' || e.st === 'f') return NT0(e);
  if (e.x !== e.at[0] || e.y !== e.at[1]) { stepTo(e, e.at[0], e.at[1]); return; }
  if (rnd() < (e.sn[0] === 'd' ? .04 : .015)) UI.emote(e, pick(DEF[e.def].lines));
}; }
{ const OB0 = outBack; outBack = function (t0) { const keep = S.ents.filter(e => e.sn).map(e => [e, e.x, e.y]); OB0(t0); for (const [e, x, y] of keep) { e.x = x; e.y = y; } }; }
// 挖路的人手裡一把鏟子（一上一下）
WK_DRAW.push((e, p, now) => {
  if (!e.sn || e.sn[0] !== 'd' || e.down) return false;
  const sx = Math.round(p[0] * 16 - camx), sy = Math.round(p[1] * 16 - camy), up = ((now / 420 + e.at[1]) | 0) % 2;
  R(vg, OUT, sx + 11, sy - 1 + up * 2, 3, 11); R(vg, '#8a5c34', sx + 12, sy + up * 2, 1, 9); R(vg, '#9aa4b0', sx + 11, sy - 1 + up * 2, 3, 3);
  if (up) { R(vg, '#ffffff', sx + 13, sy - 3, 1, 1); R(vg, '#eef3fa', sx + 10, sy - 2, 1, 1); }   // 揚起的雪
  return false;
});

/* ---------- 撞上去：挖雪牆、扛糧、捐吃食、偷糧倉；救獵戶 ---------- */
function snDig(ev) {
  actRing(SN.DIG, '挖路', () => {
    if (!passTime(SN.DIG, { fat: 10 })) return; if (S.over) return;
    const x = ev.d; x.dug++; gainProf('fuz', 3); favorAdd(1, 'snow', SN.TOWN);
    if (x.dug >= SN.DIG_N) { x.open = 'you'; evtLog('你帶著鎮上的人，把城門外的雪牆挖通了！驛站的糧可以運進城了。', 'good'); UI.float(P.x, P.y, '路通了', '#9fe07f'); }
    else log(`你跟著挖路的人挖了 2 小時（${x.dug}/${SN.DIG_N}）。`, 'good');
    snSync(); UI.refresh();
  });
}
function snHaul(ev) {
  actRing(SN.HAUL, '扛糧', () => {
    if (!passTime(SN.HAUL, { fat: 10 })) return; if (S.over) return;
    const x = ev.d; x.hauled++; x.pool += SN.HAUL_ADD; favorAdd(1, 'snow', SN.TOWN); lawDeed('alms', true);
    log(`你把驛站的糧扛進城，倒進粥棚的缸裡（存糧 ${x.pool} 份）。`, 'good'); snSync(); UI.refresh();
  });
}
function snPot(ev) {
  const ids = foodIds(), n = ids.reduce((a, id) => a + countItem(id), 0);
  UI.choice('粥棚', `存糧 ${ev.d.pool} 份，${SN.ST[ev.st][1]}每天要吃 ${SN.EAT[ev.st]} 份。你身上的吃食一份頂一份。`, [
    [n ? '捐一份吃食' : '（身上沒有吃食）', n ? () => snGive(ev, 1) : null], [n > 1 ? `全捐（${n} 份）` : null, n > 1 ? () => snGive(ev, n) : null]]);
}
function snGive(ev, n) {
  let k = n; for (const id of foodIds()) { const c = Math.min(k, countItem(id)); if (c) { takeItems(id, c); k -= c; } if (!k) break; }
  const g = n - k; if (!g) return; ev.d.gave += g; ev.d.pool += g; lawDeed('alms', true); favorAdd(0.5 * Math.ceil(g / 2), 'snow', SN.TOWN);
  UI.float(SN_AT.pot[0], SN_AT.pot[1], `存糧 ${ev.d.pool}`, '#8fd07f'); log(`你把 ${g} 份吃食倒進粥棚（存糧 ${ev.d.pool} 份）。`, 'good'); UI.refresh();
}
const snNight = () => { const h = hour(); return h >= 21 || h < 5; };
function snSteal(ev) {
  actRing(SN.STEAL, '偷糧', () => {
    passTime(SN.STEAL, {}); if (S.over || S.arrest) return;
    const x = ev.d; x.stole++; x.thief = day(); x.pool = Math.max(0, x.pool - SN.STEAL_POOL); addItem('ration', SN.STEAL_N);
    crime('steal', { value: ITEMS.ration.v * SN.STEAL_N * 4 });
    log(`你撬開鎮衙的糧倉，扛走了 ${SN.STEAL_N} 份乾糧。粥棚少了 ${SN.STEAL_POOL} 份糧。`, 'crime'); snSync(); UI.refresh();
  }, { crime: 1 });
}
{ const IO0 = interactObj; interactObj = function (x, y) {
  const ev = snHere(), o = OB[K(x, y)];
  if (ev && o === O.SN_WALL) { if (SN_AT.road.includes(x)) return snDig(ev); return log('雪牆太厚，從路那一段（城門正南）挖才挖得通。'); }
  if (ev && o === O.SN_SACK) return snHaul(ev);
  if (ev && o === O.SN_POT) return snPot(ev);
  if (ev && o === O.SN_GRAN) { if (!snNight()) return log('大白天的，糧倉門口有人看著。夜裡（21 時以後）再說。'); if (ev.d.thief === day()) return log('今晚已經偷過一回了。'); return snSteal(ev); }
  return IO0(x, y);
}; }
{ const H0 = objHint; objHint = function (k) {
  const ev = snHere(), o = OB[k], x = k % MW;
  if (o === O.SN_WALL) return ev && SN_AT.road.includes(x) ? { how: '撞上去', act: '挖路', t: `2 小時一趟・${ev.d.dug}/${SN.DIG_N}` } : { how: '看', act: '雪牆', t: '從路那一段（城門正南）挖才挖得通', off: true, need: '要從路上那兩格挖' };
  if (o === O.SN_SACK) return { how: '撞上去', act: '扛糧', t: `2 小時・粥棚存糧 +${SN.HAUL_ADD}` };
  if (o === O.SN_POT) return foodIds().length ? { how: '撞上去', act: '捐吃食', t: '一份吃食頂一份存糧' } : { how: '撞上去', act: '捐吃食', off: true, need: '缺吃食・乾糧、饅頭都算' };
  if (o === O.SN_GRAN) return snNight() ? { how: '撞上去', act: '偷糧（犯罪）', t: `半小時・乾糧 ${SN.STEAL_N} 份・粥棚少 ${SN.STEAL_POOL} 份` } : { how: '撞上去', act: '偷糧（犯罪）', off: true, need: '白天有人看著・夜裡 21 時以後' };
  if (o === O.SN_SHED) return { how: '看', act: '粥棚', t: '鎮衙搭的施粥棚', off: true };
  return H0(k);
}; }
HB.sn_carry = ['bedroll', '背下山']; HB.sn_bye = ['a_retreat', '走開'];
function snHunterHead(e) {
  closePanel();
  headOpen({ kind: 'ent', e, line: '一個獵戶半埋在雪裡，腿壓在倒下的樹底下：「……腿……斷了……」',
    rows() { return [[{ act: 'sn_carry', label: '背他下山', extra: `${SN.HUNT / 60} 小時・回灰窯鎮` }, { act: 'sn_bye', label: '走開' }]]; },
    on: { sn_carry() { actRing(SN.HUNT, '背人', () => snHunt(e)); }, sn_bye() { headClose(); } } });
}
function snHunt(e) {
  const ev = snEv(); if (!ev || ev.d.hunter !== 'trap') return false;
  passTime(SN.HUNT, { fat: 8 }); if (S.over) return false;
  ev.d.hunter = 'saved'; e.dead = e.snGone = 1; S.ents = S.ents.filter(q => !q.snGone);
  P.gold += SN.HUNT_GIFT; lawDeed('alms', true); favorAdd(2, 'snow', SN.TOWN); addItem('hide', 1);
  evtLog(`你把困在林子裡的獵戶背回了灰窯鎮。他塞給你 ${SN.HUNT_GIFT} 兩和一張皮子。`, 'good'); UI.refresh(); return true;
}
{ const ui0 = UI.interact; UI.interact = (e) => { if (e.sn === 'hunter' && e.down) return snHunterHead(e); return ui0(e); }; }
if (!FV_STR.why.snow) FV_STR.why.snow = '雪封時出力';

/* ---------- 畫：雪牆、粥鍋、粥棚、糧倉、糧包 ---------- */
function snSprites() {
  // 雪牆：0、4 一般（4 有半截樹枝）；1–3 路那一段（挖過幾趟，越挖越低）
  defObj(O.SN_WALL, 16, 26, 5, 1, (g, v) => {
    const dug = v >= 1 && v <= 3 ? v - 1 : 0;
    R(g, 'rgba(60,80,120,.3)', 0, 23, 16, 3);
    for (let x = 0; x < 16; x++) {   // 一欄欄起伏的雪：深邊、藍影、白面、頂上一線亮
      const h = 18 - dug * 5 + Math.round(2 * Math.sin(Math.PI * x / 15 * (v % 2 + 1)) + (v === 4 ? Math.sin(Math.PI * x / 15) : 0)), top = 24 - h;   // 拼起來的地方高度一樣
      R(g, OUT, x, top - 1, 1, h + 1); R(g, '#a8bad0', x, top, 1, h); R(g, '#c8d6e6', x, top, 1, h - 4); R(g, '#e8eef8', x, top, 1, Math.max(2, h - 9)); R(g, '#ffffff', x, top, 1, 1);
      if ((x * 5 + v * 3) % 7 === 0) R(g, '#b8c8da', x, top + 6 + (x % 3), 2, 1);   // 風吹出來的一道道紋
    }
    R(g, '#9fb2c8', 0, 21, 16, 3);
    if (dug) for (let i = 0; i < dug + 1; i++) { R(g, '#8a9cb4', 2 + i * 4, 14 + dug * 2, 3, 1); R(g, '#7a8ca4', 3 + i * 4, 15 + dug * 2, 2, 1); }   // 鏟過的印子
    if (v === 4) { R(g, '#5a4a3a', 4, 6, 1, 6); R(g, '#5a4a3a', 5, 8, 3, 1); R(g, '#eef3fa', 4, 6, 2, 1); }   // 露出半截樹枝
  });
  // 粥鍋：架在柴火上的大鐵鍋，冒白氣
  defObj(O.SN_POT, 16, 18, 1, 2, (g, v, f) => {
    R(g, 'rgba(20,16,30,.3)', 1, 15, 14, 3);
    R(g, OUT, 1, 4, 14, 8); R(g, '#3a3a40', 2, 5, 12, 6); R(g, '#55555c', 2, 5, 12, 1); R(g, '#e8e0c8', 3, 5, 10, 1);   // 鍋與粥面
    R(g, OUT, 2, 12, 2, 3); R(g, OUT, 12, 12, 2, 3);   // 鍋腳
    R(g, '#5a3a22', 4, 14, 8, 2); R(g, '#ff9a3a', 5, 13, 6, 1); R(g, '#ffd24a', 6 + f * 2, 12, 2, 1); R(g, '#ff9a3a', 7 - f, 12, 1, 1);   // 柴火
    R(g, 'rgba(240,244,250,.7)', 5 + f, 0, 2, 3); R(g, 'rgba(240,244,250,.5)', 9 - f, 0, 2, 4);   // 白氣
  });
  // 粥棚：竹竿撐著的草蓆頂，壓了一層雪
  defObj(O.SN_SHED, 16, 28, 1, 1, (g) => {
    R(g, 'rgba(20,16,30,.25)', 1, 25, 14, 3);
    R(g, OUT, 2, 8, 3, 18); R(g, '#8a6a3a', 3, 8, 1, 17); R(g, OUT, 12, 8, 3, 18); R(g, '#8a6a3a', 13, 8, 1, 17);   // 竹竿
    R(g, OUT, 0, 4, 16, 6); R(g, '#b8a070', 1, 5, 14, 4); R(g, '#9a8050', 1, 8, 14, 1);   // 草蓆
    R(g, '#eef3fa', 0, 3, 16, 2); R(g, '#ffffff', 2, 3, 9, 1);   // 頂上的雪
    R(g, OUT, 5, 12, 7, 5); R(g, '#d8c8a0', 6, 13, 5, 3); R(g, '#8a3a2a', 7, 14, 3, 1);   // 「粥」字布條
  });
  // 鎮衙糧倉：疊起來的糧包，前面一道上鎖的木柵
  defObj(O.SN_GRAN, 16, 20, 2, 1, (g, v) => {
    R(g, 'rgba(20,16,30,.3)', 0, 17, 16, 3);
    for (const [x, y] of [[1, 9], [8, 9], [4, 3]]) { R(g, OUT, x, y, 8, 8); R(g, '#c8b080', x + 1, y + 1, 6, 6); R(g, '#a89060', x + 1, y + 5, 6, 1); R(g, '#e8d8b0', x + 2, y + 1, 3, 1); }
    R(g, '#eef3fa', 4, 2, 8, 1);
    for (let x = 0; x < 16; x += 3) { R(g, OUT, x, 11, 2, 7); R(g, '#6b4424', x, 12, 1, 6); }
    R(g, '#6b4424', 0, 13, 16, 1);
    if (v === 0) { R(g, OUT, 13, 12, 3, 4); R(g, '#c8a040', 14, 13, 1, 2); }   // 大鎖
  });
  // 驛站的糧包：兩三包疊在路邊
  defObj(O.SN_SACK, 16, 16, 2, 1, (g, v) => {
    R(g, 'rgba(20,16,30,.3)', 1, 13, 14, 3);
    for (const [x, y] of v ? [[1, 6], [7, 7]] : [[2, 7], [8, 6], [5, 2]]) { R(g, OUT, x, y, 8, 8); R(g, '#c8b080', x + 1, y + 1, 6, 6); R(g, '#a89060', x + 1, y + 5, 6, 1); R(g, '#8a3a2a', x + 3, y + 3, 2, 1); }
    R(g, '#eef3fa', 2, v ? 6 : 2, 10, 1);
  });
}
{ const br0 = buildRoadSprites; buildRoadSprites = function () { br0(); snSprites(); }; }

/* ---------- 說明頁 ---------- */
HELP_CAT['雪封'] = 1;
HELP_GROUP[1].splice(HELP_GROUP[1].indexOf('大事') + 1, 0, '雪封');
HELP_LEAD['雪封'] = '冬天的大事：暴風雪把灰窯鎮封住七天。挖雪牆、運糧、捐吃食救人；也有人趁機發災財。';
{ const HP0 = helpPages; helpPages = function () {
  const p = HP0(); p.push(['雪封', kv([
    ['什麼時候', '冬天的暴風雪一個冬天來第二次、或一次下滿三天，雪停後第一天灰窯鎮被雪封（同時只有一件大事）。三段：封山 2 日、斷糧 3 日、開路 2 日'],
    ['粥棚存糧', `窯神廟前搭粥棚。存糧開頭 ${SN.POOL} 份，封山、開路每天吃 ${SN.EAT[0]} 份，斷糧每天吃 ${SN.EAT[1]} 份；不夠的每 ${SN.PER_DEAD} 份就有一人凍死、餓死，鎮上秩序跟著掉`],
    ['挖雪牆', `城門外一道雪牆，乘黃車不跑。撞路上那一段帶人挖（${SN.DIG / 60} 小時一趟，${SN.DIG_N} 趟打通）；沒人挖的話，開路第二天鎮上自己挖通`],
    ['扛糧', `路通了，驛站堆著糧包：撞上去扛進城（${SN.HAUL / 60} 小時，存糧 +${SN.HAUL_ADD}，最多 ${SN.HAUL_MAX} 趟）`],
    ['捐吃食', '撞粥鍋，把身上的吃食倒進去：一份頂一份存糧'],
    ['獵戶', `北邊林子裡困著一個斷了腿的獵戶，撞上去背他下山（${SN.HUNT / 60} 小時，得 ${SN.HUNT_GIFT} 兩與皮子）。斷糧過完還沒人去，他就死了`],
    ['暗路', `斷糧時灰窯鎮的吃食買賣都 ×${SN.PRICE}：這時把吃食賣給店家＝發災財（惡）。夜裡 21 時以後撬鎮衙糧倉：乾糧 ${SN.STEAL_N} 份，算偷竊，粥棚少 ${SN.STEAL_POOL} 份`],
    ['結局', `沒有人死是「${SN.END.held[1]}」、${SN.END.hard[0]} 人以內「${SN.END.hard[1]}」、更多是「${SN.END.grim[1]}」（繁榮也掉）。世間誌記一行`]])]);
  return p;
}; }
