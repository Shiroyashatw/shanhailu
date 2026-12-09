'use strict';
/* V2-KB 牢房裡看得到的事（規則在 law.js、面板在 panel_law.js）：
 * 牢門畫成鐵柵（關著的時候）、撞牢門打開判決書；獄卒一天兩頓端飯到柵前、碗推進來；
 * 08:00 會客的人站在柵外，走近用頭上按鈕答話（答應＝撈人、不必）；欠鴉衛、黑水的人情怎麼還；
 * 鬥坑收屍（舊版 pit.js bury：一小時，坑主給 2 兩，善惡照 bury_corpse）。
 * 破曉撈人是柵外的破曉訪客（fac.js 舊的判決書按鈕已拿掉）。
 * 存檔：S.eb.pit.bodies = { d 哪一晚, list [{ id, n }] 今晚坑裡死的鬥士 }，舊存檔沒有就當沒有。 */
DEF.jl_guard = { id: 'jl_guard', n: '獄卒', role: '獄卒', job: 'guard_jail', temper: 'quiet', lvl: 6, per: 3, jailx: 1, pos: [0, 0], sched: [], look: { head: 'hat', hair: '#333', skin: 2, body: 'tunic', cloth: '#3a3a44', hat: '#2a2a30', pants: '#2a2a30' }, lines: [] };
const JV_DEF = { r_dawn: 'jv_dawn', r_star: 'jv_star', r_crow: 'jv_crow', r_shrine: 'jv_shrine', r_black: 'jv_black' };
const JV_LINE = {
  r_dawn: '「破曉缺人守壕溝。你點個頭，我回去在名冊上改，死罪改押前線，七天。」',
  r_star: '「天星的規矩：錢到，案子了。{n} 兩，畫個押就行。」',
  r_crow: '「鴉衛可以讓這份案卷不見。條件是你欠我們一件事，十五天內來回話。」',
  r_shrine: '「祀社在神前替你請命，香火錢 {n} 兩。死罪改押前線，押前線的改服勞役。」',
  r_black: '「今晚子時，牆根的磚是鬆的。{n} 兩，外加欠盟裡一個人情。出去了你就是逃犯。」'
};
for (const [r, id, n, look] of [
  ['r_dawn', 'jv_dawn', '破曉的校尉', { head: 'helmet', hair: '#333', skin: 1, body: 'armor', cloth: '#8a2a22', pants: '#3a3430' }],
  ['r_star', 'jv_star', '天星的掌櫃', { head: 'hat', hair: '#333', skin: 0, body: 'robe', cloth: '#2a4a6a', hat: '#c8a040', trim: '#e8c45a' }],
  ['r_crow', 'jv_crow', '鴉衛的線人', { head: 'hood', hair: '#222', skin: 2, body: 'robe', cloth: '#22222a', pants: '#1a1a20', mask: 1 }],
  ['r_shrine', 'jv_shrine', '祭祀處的祝官', { head: 'bun', hair: '#c8c4b8', skin: 1, body: 'robe', cloth: '#d8d0b8', trim: '#b83a2a' }],
  ['r_black', 'jv_black', '黑水的人', { head: 'hood', hair: '#222', skin: 3, body: 'tunic', cloth: '#1a2a2a', pants: '#1a1a1a', mask: 1 }]]) {
  DEF[id] = { id, n, role: LAWS.rescue[r], job: 'drifter', temper: 'quiet', lvl: 6, per: 3, jailx: 1, jv: r, pos: [0, 0], sched: [], look, lines: [] };
}
const jailx = (e) => !!(DEF[e.def] && DEF[e.def].jailx);
Object.assign(HB, { jv_yes: ['ui_coin', '答應'], jv_no: ['a_retreat', '不必'], pit_bury: ['parcel', '收屍'] });

// 柵外的格子：門外那一格、往兩邊各一格、再往外一格、兩格
function jailOutside(n) {
  const d = jailDoor(), dx = d.out[0] - d.x, dy = d.out[1] - d.y;
  return [d.out, [d.out[0] + dy, d.out[1] + dx], [d.out[0] - dy, d.out[1] - dx], [d.out[0] + dx, d.out[1] + dy], [d.out[0] + 2 * dx, d.out[1] + 2 * dy]][n] || d.out;
}
const jailEnt = (def, at) => { const e = mkNpc(Object.assign({}, DEF[def], { pos: at })); placeNear(e, at[0], at[1]); S.ents.push(e); return e; };
function jailGone() {
  S.ents = S.ents.filter(e => !jailx(e));
  const C = lawSt().case; if (C && C.map === mapId()) { const d = jailDoor(), k = K(d.inn[0], d.inn[1]); if (OB[k] === O.FR_BOWL) mapSet(k, 0); }
}
// 獄卒端飯：從走廊那頭走到柵前，碗從柵縫推進來，站一下再走
function jailServe() {
  const C = lawSt().case; if (!C || C.map !== mapId()) return;
  S.ents = S.ents.filter(e => e.def !== 'jl_guard');
  const d = jailDoor(), far = jailOutside(4), e = jailEnt('jl_guard', far), ik = K(d.inn[0], d.inn[1]);
  const step = (at, t) => setTimeout(() => { if (e.dead || !S.ents.includes(e)) return; e.x = at[0]; e.y = at[1]; }, t);
  step(jailOutside(3), 350); step(d.out, 700);
  setTimeout(() => {
    if (!S.ents.includes(e)) return;
    say(e, pick(['吃飯了。', '趁熱吃，涼了就跟石頭一樣。', '碗吃完放門邊。']));
    if (!OB[ik]) mapSet(ik, O.FR_BOWL);
    UI.float(d.inn[0], d.inn[1], `+${LAW.JAIL.meal} 飽食`, '#8fd07f');
  }, 900);
  setTimeout(() => { S.ents = S.ents.filter(q => q !== e); }, 6000);
}
// 訪客：照 C.vis 站到柵外；走了的收掉
function jailVisit() {
  const C = lawSt().case, vis = C && C.map === mapId() ? C.vis : [];
  S.ents = S.ents.filter(e => !(jailx(e) && DEF[e.def].jv && !vis.includes(DEF[e.def].jv)));
  vis.forEach((r, i) => { if (S.ents.some(e => e.def === JV_DEF[r])) return; const e = jailEnt(JV_DEF[r], jailOutside(i)); if (!i) say(e, '有人來看你了。'); });
}
// 見訪客：走到柵邊，頭上兩顆按鈕
function jailTalk(r) {
  const C = lawSt().case, e = S.ents.find(q => q.def === JV_DEF[r] && !q.dead); if (!C || !e) return;
  const d = jailDoor(); if (!entAt(d.inn[0], d.inn[1])) { P.x = d.inn[0]; P.y = d.inn[1]; P._path = null; }
  const n = r === 'r_shrine' ? LAW.RESCUE.shrine.cost : rescueCost(r, C), ok = rescueOk(r, C);
  headOpen({ kind: 'ent', e, line: fill(JV_LINE[r], { n }),
    rows() { return [[{ act: 'jv_yes', label: '答應', extra: n ? `${n} 兩` : LAWS.rescue[r], dis: !ok }, { act: 'jv_no', label: '不必', extra: '請回' }]]; },
    on: {
      jv_yes() { headClose(); if (lawRescue(r)) { UI.float(P.x, P.y, LAWS.rescue[r].split('・')[1] || '撈人', '#e8c45a'); if (lawSt().case) UI.jail(); } },
      jv_no() { headClose(); C.vis = C.vis.filter(v => v !== r); say(e, '那你自己保重。'); setTimeout(jailVisit, 1200); }
    } });
  UI.refresh();
}
// 柵外的人不動，離兩格以內都算能說話（中間隔著鐵柵）
{ const nt0 = npcTurn; npcTurn = function (e) { if (jailx(e)) return; return nt0(e); }; }
{ const ve0 = validEnt; validEnt = function (e) { if (jailx(e)) return !e.dead && mdist(e, P) <= 3 && !S.over; return ve0(e); }; }
// 撞牢門：打開判決書；關著的時候牢門畫成鐵柵
{ const lp0 = UI.lockPrompt; UI.lockPrompt = function (kind, k, L) { if (kind === 'door' && inCell() && k === jailDoor().k) return UI.jail(); return lp0(kind, k, L); }; }
{ const dd0 = drawDoor; drawDoor = function (g, sx, sy, open, tx, ty, wall, locked, sign) {
  if (open || !inCell() || K(tx, ty) !== jailDoor().k) return dd0(g, sx, sy, open, tx, ty, wall, locked, sign);
  wallTop(g, WALLPAL[wall] || WALLPAL[O.WALL_H], sx, sy, tx, ty, 8);
  R(g, '#1d1622', sx, sy, 16, 16); R(g, '#2a2228', sx, sy + 12, 16, 4);
  for (let x = 1; x < 16; x += 3) { R(g, OUT, sx + x - 1, sy, 3, 16); R(g, '#6a6e7a', sx + x, sy, 1, 16); R(g, '#9a9eaa', sx + x, sy + 1, 1, 4); }
  R(g, OUT, sx, sy + 6, 16, 3); R(g, '#5a5e6a', sx, sy + 7, 16, 1); R(g, '#c9ccd6', sx + 11, sy + 8, 2, 2);
}; }
// 牢裡碗上的提示
Object.assign(ODEF[O.FR_BOWL], { use() { UI.info('飯碗', '碗已經空了，碗底還黏著幾粒米。'); }, hint() { return { how: '撞上去', act: '看', t: '', st: '', off: false }; } });

/* ---------- 欠的人情：鴉衛（找鴉衛的人做事、聲望漲了就算還了）、黑水（替盟裡辦事、聲望漲了就算還了） ---------- */
if (typeof facRep === 'function') { const fr0 = facRep; facRep = function (f, n, why) { const r = fr0(f, n, why); const s = P && P.law; if (s && s.crowDebt && f === 'crow' && n > 0) { s.crowDebt = null; log('欠鴉衛的那件事，算是還了。', 'good'); } return r; }; }
if (typeof hsRepAdd === 'function') { const hr0 = hsRepAdd; hsRepAdd = function (n, why) { const r = hr0(n, why); const s = P && P.law; if (s && s.hsDebt && n > 0) { s.hsDebt = null; log('欠黑水的人情，算是還了。', 'good'); } return r; }; }

/* ---------- 鬥坑收屍：今晚坑裡死了的鬥士，坑主給 2 兩請人抬出去（退下的不算） ---------- */
if (typeof pitDrop === 'function') {
  { const pd0 = pitDrop; pitDrop = function (id) {
    const r = pitE(id), x = S.eb && S.eb.pit;
    if (r && x && r.w < PTD.retire.wins && r.age < PTD.retire.age) { const d = pitNight(); if (!x.bodies || x.bodies.d !== d) x.bodies = { d, list: [] }; x.bodies.list.push({ id, n: r.n }); }
    return pd0(id);
  }; }
  const pitBodies = () => { const x = S.eb && S.eb.pit, b = x && x.bodies; return b && b.d === pitNight() ? b.list : []; };
  const pitBuryWhy = () => pitWhyNot() || (pitBodies().length ? '' : '今晚坑裡沒有要抬出去的人');
  function pitBury(e) {
    const why = pitBuryWhy(); if (why) return log(why + '。', 'bad');
    const B = PTD.bury;
    actRing(B.h * 60, PSTR.bury, () => {
      if (!passTime(B.h * 60, { safe: 1 })) { if (!S.over) log('你被打斷了，人沒抬完。', 'bad'); return; }   // 坑裡的鬥士對打不算危險
      const b = pitBodies().shift(); if (!b) return;
      lawDeed('bury_corpse', true); P.gold += B.pay;
      log(fill(PSTR.buried, { name: b.n, n: B.pay }), 'good'); UI.float(P.x, P.y, `+${B.pay} 兩`, '#e8c45a');
      UI.refresh();
    });
  }
  window.pitBury = pitBury;
  { const to0 = talkOpts; talkOpts = function (e, sub, atk) {
    const o = to0(e, sub, atk); if (sub || e.k !== 'npc' || e.def !== 'eb_kengzhu') return o;
    const w = pitBuryWhy(); o.push({ act: 'pit_bury', label: PSTR.bury, extra: w || fill(PSTR.buryNote, { n: PTD.bury.pay }), dis: !!w }); return o;
  }; }
  { const ip0 = interactPanel; interactPanel = function (e, line) {
    ip0(e, line); if (!HEAD || HEAD.e !== e || !HEAD.on || e.def !== 'eb_kengzhu') return;
    HEAD.on.pit_bury = function () { pitBury(e); if (HEAD === this) this.line = lastLog(); };
  }; }
}
// 關著、押在前線的時候不顯示「向差役自首」
{ const rf0 = UI.refresh; UI.refresh = function () { const r = rf0.apply(this, arguments); if (S && P && P.law && P.law.case) $('bar').classList.remove('wanted'); return r; }; }
// 牢外的獄卒、訪客只在這張圖上演：換圖前收掉（他們沒有作息表，outBack 排不了位置）
{ const gm0 = gotoMap; gotoMap = function (id, x, y) { S.ents = S.ents.filter(e => !jailx(e)); return gm0(id, x, y); }; }
// 獄卒端飯是一段幾秒的動畫：中途存的檔讀回來，那個獄卒不留在柵前（下一頓再來）
{ const ls0 = loadState; loadState = function (o) { const r = ls0(o); if (r) S.ents = S.ents.filter(e => e.def !== 'jl_guard'); return r; }; }
