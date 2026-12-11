'use strict';
/* V2-KB 牢房裡看得到的事（規則在 law.js）：
 * 牢門畫成鐵柵（關著的時候）；V2-BA 不開面板：左上的小框（罪名、判決、還剩多久、下一頓與會客），撞床睡、撞牢門逃獄／買通／贖罪／跟柵外的人說話；獄卒一天兩頓端飯到柵前、碗推進來；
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
      jv_yes() { headClose(); if (lawRescue(r)) UI.float(P.x, P.y, LAWS.rescue[r].split('・')[1] || '撈人', '#e8c45a'); },
      jv_no() { headClose(); C.vis = C.vis.filter(v => v !== r); say(e, '那你自己保重。'); setTimeout(jailVisit, 1200); }
    } });
  UI.refresh();
}
// 柵外的人不動，離兩格以內都算能說話（中間隔著鐵柵）
{ const nt0 = npcTurn; npcTurn = function (e) { if (jailx(e)) return; return nt0(e); }; }
{ const ve0 = validEnt; validEnt = function (e) { if (jailx(e)) return !e.dead && mdist(e, P) <= 3 && !S.over; return ve0(e); }; }
/* ---------- 撞牢門、撞床（V2-BA：原本判決書上的按鈕，規則照 law.js lawJail、jailWait） ---------- */
// 贖罪缺什麼（law.js paroleOk 的各條）
const paroleMiss = (C) => [C.stage !== 'pend' && '只有重罪待決的能贖', C.noExit && '沒有退路', !(P.karma > -100) && '兇名在外', C.massacre && '屠過村', !goodEvidence() && '近 30 天一件重善或三件中善'].filter(Boolean).join('、');
function jailDoorMenu() {
  const C = lawSt().case, J = LAWS.jail, d = jailDoor(), pend = C.stage === 'pend' && !C.noExit, night = TM.phaseOf(S.t) === 'night';
  const gb = guardBribeCost(C), pr = paroleCost(C), pOk = paroleOk(C), no = C.noExit ? '沒有退路' : pend ? '' : '輕罪，坐滿就放';
  const opts = C.vis.map(r => ({ label: `跟${DEF[JV_DEF[r]].n}說話・${LAWS.rescue[r]}`, fn: () => jailTalk(r) }));
  opts.push({ label: `撬鎖逃獄・${pc(escapeP())}` + (no ? `（${no}）` : !night ? `（${J.escapeNote}）` : C.escWday === wday() ? `（${J.escapeTried}）` : ''), cls: 'crime', dis: !pend || !night || C.escWday === wday(), fn: () => lawJail('escape') });
  opts.push({ label: `買通獄卒・${gb} 兩・${pc(LAW.BRIBE_GUARD.p)}` + (no ? `（${no}）` : C.bribed ? '（這一案買通過了）' : P.gold < gb ? '（銀兩不夠）' : ''), cls: 'crime', dis: !pend || C.bribed || P.gold < gb, fn: () => lawJail('bribe') });
  opts.push({ label: pOk ? `贖罪改判・${pr} 兩・改坐牢 ${LAW.JAIL.parole.days} 天${P.gold < pr ? '（銀兩不夠）' : ''}` : `贖罪改判（缺：${paroleMiss(C)}）`, dis: !pOk || P.gold < pr, fn: () => lawJail('parole') });
  headOpen({ kind: 'obj', at: [d.x, d.y], title: '牢門・鎖著', text: C.noExit ? J.noExitTip : pend ? `${hLeft(C.end - S.t)}後${whatNext(C)}。逃獄要等天黑，每晚一次；買通一案一次。` : `${hLeft(C.end - S.t)}後出獄，案子就了了。`, opts });
}
function jailBedMenu(x, y) {
  const C = lawSt().case, pend = C.stage === 'pend', left = C.end - S.t;
  headOpen({ kind: 'obj', at: [x, y], title: '草床', text: `躺下就睡，牢飯${pend ? '、訪客、預告' : ''}會把你叫醒。`, opts: [
    { label: `睡到下一件事（${pend ? '牢飯、訪客、預告' : '牢飯或出獄'}）`, fn: () => jailWait(true) },
    { label: pend ? `睡到${whatNext(C)}前 1 小時（還有 ${hLeft(left)}；08:00 有訪客會醒）` : `睡到出獄（還有 ${hLeft(left)}）`, dis: pend && left <= 60, fn: () => jailWait('all') }] });
}
const cellObj = (k) => inCell() && ZN[k] === BIDX[jailOf().b];
{ const lp0 = UI.lockPrompt; UI.lockPrompt = function (kind, k, L) { if (kind === 'door' && inCell() && k === jailDoor().k) return jailDoorMenu(); return lp0(kind, k, L); }; }
{ const io0 = interactObj; interactObj = function (x, y) {
  const k = K(x, y), o = OB[k];
  if (cellObj(k) && o === O.BED) return jailBedMenu(x, y);
  if (cellObj(k) && o === O.WIN_S) return UI.info('高窗', '窗開在頭頂上，手搆不著，只看得見一小方天。' + (isNight() ? '外頭黑了。' : ''));
  return io0(x, y);
}; }
{ const oh0 = objHint0; objHint0 = function (k) {
  if (cellObj(k) && k === jailDoor().k) return { how: '撞上去', act: '撬鎖逃獄、買通獄卒、贖罪' + (lawSt().case.vis.length ? '、跟柵外的人說話' : ''), t: '', st: '', off: false };
  if (cellObj(k) && OB[k] === O.BED) return { how: '撞上去', act: '睡到下一件事或出獄', t: '', st: '', off: false };
  if (cellObj(k) && OB[k] === O.WIN_S) return { how: '撞上去', act: '看', t: '', st: '', off: false };
  return oh0(k);
}; }
// 便桶（牢裡的木桶，蓋著蓋子；第二版自畫）
O.JL_PAIL = 1777; ODEF[O.JL_PAIL] = { n: '便桶', b: true, s: false, l: 0, t: '', use() { UI.info('便桶', '蓋著一塊木板，味道還是鑽出來。'); }, hint() { return { how: '撞上去', act: '看', t: '', st: '', off: false }; } };
{ const bo0 = buildObjSprites; buildObjSprites = function () {
  bo0();
  defObj(O.JL_PAIL, 16, 16, 1, 1, (g) => {
    R(g, 'rgba(20,16,30,.25)', 3, 14, 11, 2);
    R(g, OUT, 3, 4, 10, 11); R(g, '#6e4a33', 4, 6, 8, 8); R(g, '#8a6145', 4, 6, 2, 8); R(g, '#4a3322', 10, 6, 2, 8);
    R(g, '#3a3a42', 4, 8, 8, 1); R(g, '#3a3a42', 4, 12, 8, 1);   // 兩道鐵箍
    R(g, OUT, 2, 3, 12, 3); R(g, '#a87a54', 3, 4, 10, 1);   // 木蓋
    R(g, '#5a5e4a', 6, 2, 4, 1);
  });
}; }
// 關著的時候牢門畫成鐵柵
{ const dd0 = drawDoor; drawDoor = function (g, sx, sy, open, tx, ty, wall, locked, sign) {
  if (open || !inCell() || K(tx, ty) !== jailDoor().k) return dd0(g, sx, sy, open, tx, ty, wall, locked, sign);
  wallTop(g, WALLPAL[wall] || WALLPAL[O.WALL_H], sx, sy, tx, ty, 8);
  R(g, '#1d1622', sx, sy, 16, 16); R(g, '#2a2228', sx, sy + 12, 16, 4);
  for (let x = 1; x < 16; x += 3) { R(g, OUT, sx + x - 1, sy, 3, 16); R(g, '#6a6e7a', sx + x, sy, 1, 16); R(g, '#9a9eaa', sx + x, sy + 1, 1, 4); }
  R(g, OUT, sx, sy + 6, 16, 3); R(g, '#5a5e6a', sx, sy + 7, 16, 1); R(g, '#c9ccd6', sx + 11, sy + 8, 2, 2);
}; }
// 牢裡碗上的提示
Object.assign(ODEF[O.FR_BOWL], { use() { UI.info('飯碗', '碗已經空了，碗底還黏著幾粒米。'); }, hint() { return { how: '撞上去', act: '看', t: '', st: '', off: false }; } });

/* ---------- 左上的小框（V2-BA；位置、樣子照教學框 #tutbox，教學中不會被關，兩個不會同時在） ---------- */
document.head.insertAdjacentHTML('beforeend', `<style>
#jailbox { position: absolute; left: 12px; top: 12px; width: 232px; padding: 7px 10px 8px; display: grid; gap: 3px; pointer-events: none; }
#jailbox[hidden] { display: none; }
#jailbox .th { display: flex; justify-content: space-between; align-items: baseline; font: 700 13px var(--f-ui); color: #ff8a7a; letter-spacing: .1em; }
#jailbox .th small { color: var(--muted); letter-spacing: 0; font-weight: 500; white-space: nowrap; margin-left: 6px; }
#jailbox .tg { font: 14px/1.45 var(--f-story); color: var(--paper); }
#jailbox .tg span { color: var(--muted); font: 12px var(--f-ui); margin-right: 6px; }
#jailbox .tk { font: 12px/1.45 var(--f-ui); color: #cfe3d0; padding: 3px 6px; background: #0f1a20; border-left: 2px solid #ff8a7a; }
#jailbox .q { pointer-events: auto; cursor: help; float: right; color: #ffd84a; font-weight: 700; padding: 0 4px; }
</style>`);
document.getElementById('app').insertAdjacentHTML('beforeend', '<section id="jailbox" class="card" aria-label="牢房" aria-live="polite" hidden></section>');
const hh2 = (h) => `${String(h % 24).padStart(2, '0')}:00`;
function jailDraw() {
  const box = document.getElementById('jailbox'), C = inCell() && lawSt().case;
  if (!C) { box.hidden = true; return; }
  const L = LAW.JAIL, h = hour(), pend = C.stage === 'pend', left = hLeft(C.end - S.t), ml = L.meals.find(m => m > h);
  const meal = ml === undefined ? '明早 ' + hh2(L.meals[0]) : hh2(ml), vt = h < L.visitHour ? hh2(L.visitHour) : '明早 ' + hh2(L.visitHour);
  const row = (k, v) => `<div class="tg"><span>${k}</span>${v}</div>`;
  const next = C.noExit ? '' : C.vis.length ? `柵外有人等你：${C.vis.map(r => DEF[JV_DEF[r]].n).join('、')}（${hh2(L.visitHour + JAIL_VISIT_H)} 前，撞牢門說話）` : `牢飯 ${meal}` + (pend ? `・會客 ${vt}` : '');
  const after = !pend ? '' : C.verdict === 'death' ? '時候到了就行刑。有人來撈、贖罪或逃出去才有轉機' : `押送前線 ${C.dawn ? LAW.FRONT.daysDawn : LAW.FRONT.days} 天，撐過三波獸潮就放人`;
  box.innerHTML = `<div class="th"><span>${esc(jailName())}</span><small>${clock()}<b class="q"${tipAt('jail')}>？</b></small></div>`
    + row('罪名', esc(C.charges.map(c => CHARGE_N[c] || c).join('、') || '—'))
    + row('判決', `<b data-testid="verdict">${verdictText(C)}</b>`)
    + row(pend ? '待決' : '刑期', pend ? `${left}後${whatNext(C)}` : `還剩 ${left}`)
    + (after ? row('之後', after) : '')
    + (C.noExit ? `<div class="tk">${LAWS.jail.noExitTip}</div>` : `<div class="tk">${next}</div>`);
  box.hidden = false;
}
{ const rh0 = refreshHUD; refreshHUD = function () { const r = rh0.apply(this, arguments); if (S && P) jailDraw(); return r; }; }
// 「？」的說明卡（stip.js）：規則、判決分數的拆解、怎麼出去
TIPS.jail = () => {
  const C = lawSt().case; if (!C) return null; const pend = C.stage === 'pend', L = LAW.JAIL;
  const jp = C.Jp ? Object.keys(C.Jp).filter(k => C.Jp[k]).map(k => `${J_PART[k] || (C.Jp[k] > 0 ? '沒人保' : '有人保')} ${sgn(C.Jp[k])}`).join('、') : '';
  return { t: `${LAWS.jail.title}・${verdictText(C)}`,
    what: pend ? `重罪待決。牢飯一天兩頓（${L.meals.map(hh2).join('、')}），每天 ${hh2(L.visitHour)} 會客，來的人站在柵外。` : `輕罪坐牢。牢飯一天兩頓（${L.meals.map(hh2).join('、')}）；刑期滿了牢門就開，這一案了結、通緝歸零。`,
    now: C.J !== undefined ? `判決分數 J ${C.J}（${LAW.JUDGE_J_DEATH} 以上判斬）：${jp}` : '',
    left: `${hLeft(C.end - S.t)}後${whatNext(C)}。`,
    fix: C.noExit ? LAWS.jail.noExitTip : '方向鍵在牢裡走動，空白鍵等一回合，R 睡 1 小時。撞床：睡到下一件事或出獄。' + (pend ? '撞牢門：黑夜撬鎖逃獄、買通獄卒、近 30 天有善行的贖罪改判；柵外有人時也是撞牢門跟他說話。' : '') };
};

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
