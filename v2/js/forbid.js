'use strict';
/* V2-KD 霧派禁術與收尾：研讀霧經殘頁、三招禁術（霧焚、斷霧掌、還魂霧）與回不去的代價（年紀、手、失味、生命上限）、妖術被看見、
 * 懂行的人說破、比武判輸、老死的預兆與結局；凝神丸的學法、通靈清侵蝕；異獸皮、內丹的來源、老獵的異獸獵單；節慶聲望的記帳；地城裡丟生肉、夾子困住一群。
 * 規則照舊版 js/magic.js（mods、preview、castWu、payPrice、loseHand、foul、witness、bld.enter 的說破、time.newDay 的老死、殘頁掉落）
 * 與 js/magic_data.js（SPELLS 的 wufen／duanwu／huanhun、AGE_STEPS、MAGIC.FORBID、MAGIC.RX）；地城的餌照 js/dun.js（DUN_MON.baitSteps、baitAdd）。
 * 存檔：P.ageAdd（禁術加上去的歲數）、P.forbid = { uses { 術: 次數 }, hand { left, right }, tasteless, maxhp（負的）, spotted { 地方: 1 } }（第一次施禁術才建）、
 *       P.wuEnd（大限：到這個時刻壽終）、P.gpend { 行會: 還沒入會時記下的聲望 }。不存檔：P._wuArm（舉起來還沒放的那一招）、P._wuUsed（這一場用過的）。
 * 畫面（紅霧、掌上的霧、身上冒霧、首領泛紅、手垂著、白髮）在 art_forbid.js。
 * 測試鉤：window.WU_OLD_FORCE（70 歲起每天擲老死必中）、window.WU_SEEN_FORCE（禁術被看見一定有人喊）。 */
const WUF = SHL_DATA.MAGIC.FORBID, WU_AGE = SHL_DATA.AGE_STEPS, WU_PAUSE = WUF.confirmPause, WU_ARM_MS = 8000;
const WU_START = 20;   // 舊版 game.js START_AGE：開局 20 歲，每過一年 +1
const wuAge = () => WU_START + SHL_TIME.yearOf(S.t) + (P.ageAdd || 0);
const wuF = () => P.forbid || (P.forbid = { uses: {}, hand: { left: false, right: false }, tasteless: false, maxhp: 0, spotted: {} });
const wuUses = (id) => (P.forbid && P.forbid.uses[id]) || 0;

/* ---------- 年紀門檻、霧蝕、手廢：一處查表（舊版 mods） ---------- */
const WU_NONE = { attr: {}, maxhp: 0, fatMult: 1, pace: 1, dieDay: 0, left: false, right: false, noHands: false };
let WU_MK = null, WU_MV = WU_NONE;
function wuMods() {
  if (!S || !P) return WU_NONE;
  const f = P.forbid, age = wuAge(); if (age < WU_AGE[0].at && !f) return WU_NONE;
  const key = age + '|' + (f ? f.maxhp + '|' + f.hand.left + '|' + f.hand.right : ''); if (key === WU_MK) return WU_MV;
  const m = { attr: {}, maxhp: f ? f.maxhp : 0, fatMult: 1, pace: 1, dieDay: 0, left: !!(f && f.hand.left), right: !!(f && f.hand.right) };
  m.noHands = m.left && m.right;
  const add = (k, v) => (m.attr[k] = (m.attr[k] || 0) + v);
  for (const st of WU_AGE) {
    if (age < st.at) continue;
    for (const k in st.attr || {}) add(k, st.attr[k]);
    if (st.attrAll) SHL_DATA.ATTRS.forEach(a => add(a.id, st.attrAll));
    if (st.maxhp) m.maxhp += st.maxhp; if (st.fatMult) m.fatMult *= st.fatMult; if (st.pace) m.pace *= st.pace; if (st.dieDay) m.dieDay = st.dieDay;
  }
  WU_MK = key; WU_MV = m; return m;
}
{ const A0 = attrVal; attrVal = function (id) { const v = A0(id), d = wuMods().attr[id]; return d ? Math.max(1, v + d) : v; }; }
{ const M0 = maxHp; maxHp = function () { const d = wuMods().maxhp; return d ? Math.max(10, M0() + d) : M0(); }; }
{ const W0 = wxPace; wxPace = function () { return W0() * wuMods().pace; }; }

/* ---------- 手廢了能做與不能做的（舊版 MAGIC.FORBID.hand：時間倍率，0＝不能做） ---------- */
const wuHandMul = (sk) => { const m = wuMods(), H = m.noHands ? WUF.hand.both : m.left ? WUF.hand.left : null; return H && H[sk] !== undefined ? H[sk] : 1; };
const wuHandNo = (sk) => log(mtx(MGS.wuHandNo, { what: MGS.wuSkill[sk] || '這件事' }), 'bad');
{ const E0 = equip; equip = function (id, q, src) {
  const m = wuMods(), slot = slotFor(id), I = ITEMS[id];
  const why = slot === 'off' && m.left ? MGS.wuNoOff : slot === 'main' && m.right ? MGS.wuNoMain : slot === 'main' && I.two && m.left ? mtx(MGS.wuNoTwo, { name: I.n }) : '';
  if (why) { log(why, 'bad'); return false; }
  return E0(id, q, src);
}; }
// 兩手都廢：普攻改成踢，1–3＋膂力加成（不看拳腳熟練）
{ const D0 = weaponDmg; weaponDmg = function () { if (!wuMods().noHands) return D0(); const f = Math.floor((attrVal('li') - 10) / 2); return [Math.max(1, WUF.kick[0] + f), Math.max(1, WUF.kick[1] + f)]; }; }
{ const C0 = craftPlan; craftPlan = function (c) { const pl = C0(c), m = wuHandMul(c.sk); if (!m) pl.why.push(mtx(MGS.wuHandNo, { what: MGS.wuSkill[c.sk] })); else if (m !== 1) pl.hours *= m; return pl; }; }
{ const T0 = craftTan; craftTan = function () { if (!wuHandMul('pi')) { wuHandNo('pi'); return false; } return T0(); }; }
// 挖礦：左手廢 ×1.5 時間、兩手廢不能挖（gatherHours 是常數，挖的那一下把花的時間放大）
{ const G0 = doGather; doGather = function (k, go) {
  const N = NODE_AT[k], m = N && GN[N.o].kind === 'ore' ? wuHandMul('kuang') : 1;
  if (!m) return wuHandNo('kuang');
  if (m === 1) return G0(k, go);
  const pt = passTime, ar = actRing;
  passTime = (mins, o) => pt(mins * m, o); actRing = (mins, l, d, o) => ar(mins * m, l, d, o);
  try { return G0(k, go); } finally { passTime = pt; actRing = ar; }
}; }
// 兩手都廢：剝不了皮（獸皮、完整獸皮、剝皮順手得的料都沒有；異獸皮照舊版一定有）
KILL_HOOKS.push((e) => {
  if (e.k !== 'mon' || !FOE[e.mon].beast || wuHandMul('bo')) return;
  const skin = ['hide', 'hide_fine', 'beast_core'].concat(SHL_CRAFT_DATA.SKIN_DROPS.concat(SHL_CRAFT_DATA.FORGE_SKIN).map(d => d.item));
  const n = e.inv.length; e.inv = e.inv.filter(it => !skin.includes(it.id)); if (e.inv.length < n) wuHandNo('bo');
});
// 失味：嚐不出藥材的性（V2-JD craftTaste）
{ const T0 = craftTaste; craftTaste = function (id) { if (P.forbid && P.forbid.tasteless) { log(MGS.wuTasteNo + '（禁術的代價：失味）', 'bad'); return false; } return T0(id); }; }

/* ---------- 研讀霧經殘頁（magic.js readScroll 轉來）：侵蝕 10 以上看得懂；代價寫在頁邊，按兩次才學 ---------- */
function wuRead(idx, id) {
  const sp = SP[id];
  if ((P.corrupt || 0) < sp.req.corruptMin) return log(mtx(MGS.wuCant, { n: sp.req.corruptMin }), 'bad');
  if (knows(id)) return log(mtx(MGS.already, { name: sp.name }));
  const page = P.inv[idx].id;
  openPanel({ armed: 0, msg: '',
    render() {
      const L = [MGS.wuPage].concat(MGS.wuPrice[id]), go = this.armed ? MGS.wuAgain : MGS.wuRead;
      return { title: mtx(MGS.wuAskTitle, { name: sp.name }), body: `<div data-testid="wu-ask">${L.map(x => `<p class="note">${esc(x)}</p>`).join('')}<p class="note warn">${MGS.wuTwiceNote}</p>`
        + (this.msg ? `<p class="say">${esc(this.msg)}</p>` : '') + `<div class="opts">${optHTML({ act: 'go', label: go, cls: 'crime' })}${optHTML({ act: 'no', label: MGS.wuNo })}</div></div>` };
    },
    on: {
      go() {
        const now = performance.now();
        if (!this.armed) { this.armed = now; this.msg = ''; return; }
        if (now - this.armed < WU_PAUSE) { this.msg = MGS.wuWait; return; }
        const i = P.inv.findIndex(it => it.id === page); closePanel(); if (i < 0) return;
        removeItem(i, 1); P.spells.push(id); if (!onBar('sp:' + id)) barToggle('sp:' + id);
        log(mtx(MGS.pageRead, { name: sp.name }), 'bad'); UI.refresh();
      },
      no() { closePanel(); }
    } });
}

/* ---------- 施禁術：侵蝕 10 以上、打鬥中、一場一次、不耗氣；先在技能欄舉起來（第一下），停一下再按才放 ---------- */
function wuFoes(id) { return SP[id].target === 'foe' ? S.ents.filter(e => !e.dead && isHostile(e) && !e.follow && mdist(e, P) === 1) : spellFoes(); }   // 斷霧掌是一掌，要貼身（第二版自訂）
function wuWhy(id) {
  const sp = SP[id];
  if ((P.corrupt || 0) < sp.req.corruptMin) return `侵蝕不到 ${sp.req.corruptMin}，霧在身上聚不起來。`;
  if (id === 'duanwu' && wuMods().right) return MGS.wuLost.both + '，這一掌再也打不出來。';
  if (!inFight()) return `〈${sp.name}〉要在打鬥中放。`;
  if (P._wuUsed && P._wuUsed[id]) return `〈${sp.name}〉${MGS.wuUsed}。`;
  if (sp.only && P.hp > maxHp() * sp.only.hpBelow) return `〈${sp.name}〉${MGS.wuHigh}。`;
  if (sp.target !== 'self' && !wuFoes(id).length) return sp.target === 'foe' ? '斷霧掌要貼身打：身邊沒有敵人。' : `${SP_RANGE} 格內沒有看得到的敵人。`;
  return '';
}
// 這一次會發生什麼（舊版 preview）：twice 的意義第二版不分，一律按兩次
function wuPreview(id) {
  const sp = SP[id], Pr = sp.price, f = P.forbid, n = wuUses(id) + 1, c = P.corrupt || 0, out = [mtx(MGS.wuBase, { c, c2: Math.min(CORRUPT_MAX, c + sp.use.corrupt) })];
  if (Pr.k === 'age') {
    const a = wuAge(), b = a + Pr.v, next = WU_AGE.find(x => x.at > b);
    out.push(mtx(MGS.wuAge, { a, b }));
    WU_AGE.filter(x => x.at > a && x.at <= b).forEach(x => out.push(mtx(MGS.wuCross, { at: x.at, txt: x.txt })));
    if (next) out.push(mtx(MGS.wuNext, { at: next.at, txt: next.txt, k: Math.ceil((next.at - b) / Pr.v) }));
  } else if (Pr.k === 'hand') {
    const side = Pr.at[n];
    out.push(side ? MGS.wuLose[side] : mtx(MGS.wuOmenNow, { n, omen: MGS.wuOmen[(n < 3 ? 'L' : 'R') + Pr.omen[n]] }));
    const nx = Object.keys(Pr.at).map(Number).find(k => k > n); if (nx) out.push(mtx(MGS.wuHandNext, { k: nx - n, side: MGS.wuSide[Pr.at[nx]] }));
  } else {
    const mh = maxHp(); out.push(mtx(MGS.wuBody, { a: mh, b: Math.max(10, mh + Pr.maxhp) }));
    if (!(f && f.tasteless)) out.push(MGS.wuTaste);
  }
  if (typeof tnFight === 'function' && tnFight()) out.unshift(MGS.wuFoulAsk);
  else if (jurHere() !== 'none' && witnesses().length) out.unshift('旁邊有人看著：用了會被當成妖術。');
  return out;
}
// combat.js useSlot 叫：回 true＝這一下只是舉起來（或按得太快），不放
function wuArm(id) {
  if (SP[id].school !== 'wu') return false;
  const a = P._wuArm, now = performance.now();
  if (!a || a.id !== id || now - a.t > WU_ARM_MS) {
    P._wuArm = { id, t: now }; UI.float(P.x, P.y, '再按一次', '#ff7a8a');
    log(`〈${SP[id].name}〉：${wuPreview(id).join(' ')}（${MGS.wuTwiceNote}）`, 'bad'); wuAskShow(); return true;
  }
  if (now - a.t < WU_PAUSE) { log(MGS.wuWait); wuAskShow(); return true; }
  return false;
}
function wuCast(id, tgt) {
  const sp = SP[id];
  P._wuArm = null; wuAskShow(); (P._wuUsed || (P._wuUsed = {}))[id] = 1;
  log(mtx(MGS.wuCastLog, { name: sp.name }), 'bad'); UI.float(P.x, P.y, sp.name, '#ff4a6a');
  if (sp.target === 'foe') { if (!tgt || !wuFoes(id).includes(tgt)) tgt = wuFoes(id)[0]; UI.bump(P, Math.sign(tgt.x - P.x), Math.sign(tgt.y - P.y)); }
  wuFx(id, tgt);
  corruptAdd(sp.use.corrupt, `〈${sp.name}〉把紅霧吸進身子`);
  wuPay(id);
  if (typeof tnFight === 'function' && tnFight()) return wuFoul();   // 大會比武：當場判輸
  if (sp.target === 'foes') for (const e of spellFoes()) wuHit(id, e);
  else if (sp.target === 'foe') wuHit(id, tgt);
  else { const d = maxHp() - P.hp; P.hp = maxHp(); P.bleed = 0; P.poison = 0; log(mtx(MGS.heal, { name: sp.name, d: Math.round(d) }) + '。流血、中毒一併止住。', 'good'); UI.float(P.x, P.y, '+' + Math.round(d), '#8fd07f'); }
  wuSeen(false);
  if (!S.over) passTime(2, { w: actW(id) });
}
function wuHit(id, e) {
  const sp = SP[id]; if (!e || e.dead || e.hp <= 0) return;
  for (const f of sp.fx) {
    if (e.dead || e.hp <= 0) break;
    if (f.k === 'dmg') {   // 必中、不看護甲；防禦照樣減半（舊版 resolve）
      let d = f.base + f.kCorrupt * (P.corrupt || 0); if (e.guard) d *= 0.5; d = Math.max(1, Math.round(d)); e.hp -= d;
      UI.float(e.x, e.y, '-' + d, '#ff6a8a'); UI.flash(e); log(mtx(sp.hitTxt, { foe: eName(e), d }) + '。', 'good');
      if (e.hp <= 0) { if (downable(e)) knockDown(e, 'fight', 1); else foeDown(e); }
    } else if (f.k === 'bleed') { e.bleed = f.beats; log(`${eName(e)}身上的傷口滲出血來（流血 ${f.beats} 息）。`, 'good'); }
    else if (f.k === 'stagger' && e.k === 'mon') { stagger(e); log(mtx(sp.stagTxt, { foe: eName(e) }), 'good'); UI.float(e.x, e.y, '失衡', '#f2b441'); }
  }
}
// 付代價（舊版 payPrice）：每一筆都寫進日誌
function wuPay(id) {
  const Pr = SP[id].price, f = wuF(), n = f.uses[id] = (f.uses[id] || 0) + 1;
  if (Pr.k === 'age') {
    const a = wuAge(); P.ageAdd = (P.ageAdd || 0) + Pr.v; const b = wuAge();
    log(mtx(MGS.wuAged, { a, b }), 'bad'); UI.float(P.x, P.y, `老了 ${Pr.v} 歲`, '#d8d2e8');
    WU_AGE.filter(x => x.at > a && x.at <= b).forEach(x => log(mtx(MGS.wuCross, { at: x.at, txt: x.txt }), 'bad'));
  } else if (Pr.k === 'hand') {
    const side = Pr.at[n];
    if (side) wuLoseHand(side); else if (Pr.omen[n]) log(`代價：${mtx(MGS.wuOmenLog, { omen: MGS.wuOmen[(n < 3 ? 'L' : 'R') + Pr.omen[n]] })}`, 'bad');
  } else {
    f.maxhp += Pr.maxhp; log(mtx(MGS.wuMaxhp, { n: -Pr.maxhp }), 'bad');
    if (!f.tasteless) { f.tasteless = true; log(MGS.wuTasteLog, 'bad'); }
  }
  P.hp = Math.min(P.hp, maxHp()); wuLook();
}
function wuLoseHand(side) {
  wuF().hand[side] = true; log(MGS.wuLost[side], 'bad'); UI.float(P.x, P.y, side === 'left' ? '左手廢了' : '右手廢了', '#ff7a6b');
  const slots = side === 'left' ? ['off'].concat(P.eq.main && ITEMS[P.eq.main].two ? ['main'] : []) : ['main'];
  for (const s of slots) if (P.eq[s]) { const n = itemName(slotIt(s)); P.eq[s] = null; log(mtx(MGS.wuDrop, { name: n })); }
}
// 大會比武用禁術（舊版 foul）：台下人人看見，當場判輸
function wuFoul() { log(MGS.wuFoul, 'bad'); for (const e of S.ents) if (!e.dead && e.k === 'npc' && mdist(e, P) <= 9 && rnd() < 0.3) UI.emote(e, '妖術！'); wuSeen(true); tnFightDone(false); UI.refresh(); }
// 「妖術」（舊版 witness）：有王法的地方，旁邊看得到你的人照報官率喊出來；善惡 −2、通緝 +8（D.LAW 的 yaoshu）。地城、荒野不管
function wuSeen(all) {
  if (!all && jurHere() === 'none') return;
  const ws = witnesses(); if (!ws.length) return;
  log(MGS.wuSeen, 'bad'); UI.emote(ws.sort((a, b) => mdist(a, P) - mdist(b, P))[0], '妖術！');
  crime('yaoshu', { sure: all || window.WU_SEEN_FORCE ? 1 : 0 });
}

/* ---------- 技能欄、狀態卡、角色面板 ---------- */
function wuSlotView(s) {
  const sp = SP[s.id], why = inFight() ? wuWhy(s.id) : '', used = P._wuUsed && P._wuUsed[s.id], arm = P._wuArm && P._wuArm.id === s.id;
  return { url: icoURL(sp.ic), name: sp.name, em: '禁', dim: !!why, on: !!arm, cd: used ? '過' : 0,
    tip: `<b>${sp.name}</b>　<small>霧・禁術・用過 ${wuUses(s.id)} 次</small>\n${sp.desc}\n<small>侵蝕 +${sp.use.corrupt}（要 ${sp.req.corruptMin} 以上）・不耗氣・一場一次・後搖 ${actW(s.id)}・按一下舉起來，停一下再按才放${why ? '\n' + why : ''}</small>` };
}
// 舉起來時技能欄上方的確認卡：代價、停一下的那條（填滿才能再按）
let WU_ASK = null;
function wuAskShow() {
  const a = P && P._wuArm;
  if (!a) { if (WU_ASK) WU_ASK.hidden = true; return; }
  if (!WU_ASK) { WU_ASK = document.createElement('div'); WU_ASK.id = 'wuask'; WU_ASK.className = 'card'; app.appendChild(WU_ASK); }
  const i = barSlots().findIndex(x => x.k === 'spell' && x.id === a.id) + 1;
  WU_ASK.innerHTML = `<b>禁術・${SP[a.id].name}</b>${wuPreview(a.id).map(x => `<p>${esc(x)}</p>`).join('')}<div class="wu-wait"><i style="animation-duration:${WU_PAUSE}ms"></i></div><p class="wu-go">停一下，再按一次 <kbd>${i || '?'}</kbd> 才放。做別的事就收手。</p>`;
  WU_ASK.hidden = false; WU_ASK.dataset.t = a.t;
}
setInterval(() => { if (WU_ASK && !WU_ASK.hidden && (!P || !P._wuArm || performance.now() - P._wuArm.t > WU_ARM_MS)) { if (P && P._wuArm) { P._wuArm = null; log('你收了手，霧散回身子裡。'); renderSkillBar(); } WU_ASK.hidden = true; } }, 250);
document.head.insertAdjacentHTML('beforeend', `<style>
#wuask { position: absolute; left: 50%; bottom: 128px; transform: translateX(-50%); width: 460px; z-index: 6; padding: 10px 14px; background: rgba(28,10,16,.94); border: 1px solid #b0304a; box-shadow: 0 0 22px rgba(176,24,70,.55); color: #efe6cf; font-size: 13px; line-height: 1.5; pointer-events: none; }
#wuask b { color: #ff8aa0; font-size: 15px; } #wuask p { margin: 3px 0; } #wuask .wu-go { color: #f2d27a; margin-top: 6px; }
#wuask .wu-wait { height: 4px; background: #3a1822; margin-top: 6px; } #wuask .wu-wait i { display: block; height: 100%; background: #ff5a7a; width: 100%; animation: wuwait linear both; }
@keyframes wuwait { from { width: 0; } to { width: 100%; } }
</style>`);
function wuHandState(side) {   // 0 好的、1 發黑、2 抬不過肩、3 廢了（斷霧掌第 1、2 次是左手的徵兆，4、5 次是右手）
  const f = P.forbid; if (f && f.hand[side]) return 3; const n = wuUses('duanwu'), lo = side === 'left' ? 0 : 3;
  return n - lo === 1 ? 1 : n - lo === 2 ? 2 : 0;
}
const WU_HAND_TXT = { left: '左手廢了：盾、副手兵器、雙手兵器拿不了，盾擊用不了；挖礦慢五成', both: '兩手都廢了：拿不了兵器，普攻改成踢、招式使不出、斷霧掌打不出來；打造、製皮、硝皮、製符、挖礦、剝皮做不了，煉藥、烹食要兩倍時間' };
function wuCharHTML() {
  if (!P) return ''; const f = P.forbid, age = wuAge(), L = [];
  if (P.ageAdd) L.push(mtx(MGS.wuCharAge, { n: P.ageAdd }) + '，頭髮白了');
  for (const s of ['left', 'right']) { const h = wuHandState(s); if (h && h < 3) L.push(MGS.wuOmen[(s === 'left' ? 'L' : 'R') + (h === 1 ? 'black' : 'stiff')]); }
  if (f && (f.hand.left || f.hand.right)) L.push(f.hand.right ? WU_HAND_TXT.both : WU_HAND_TXT.left);
  if (f && f.maxhp) L.push(mtx(MGS.wuCharMax, { n: -f.maxhp }));
  if (f && f.tasteless) L.push('失味：嚐不出藥材的性');
  const ages = WU_AGE.filter(x => age >= x.at).map(x => `${x.at}：${x.txt}`);
  if (!L.length && !ages.length) return '';
  return `<div class="sec" style="margin-top:10px">年紀與禁術的痕跡</div><p class="note" data-testid="wu-char" style="white-space:normal">${age} 歲${ages.length ? '（' + ages.join('；') + '）' : ''}${L.length ? '<br><span style="color:#ff8aa0">' + L.map(esc).join('<br>') + '</span>' : ''}</p>`;
}
{ const H0 = sickCharHTML; sickCharHTML = function () { return H0() + wuCharHTML(); }; }
TIPS.rage = (id) => { const e = S.ents.find(x => x.id == id && !x.dead); return e && { t: `怒・${eName(e)}`, what: '首領的生命掉到一半以下，狂怒了。', now: `出手的傷害 ×${RAGE_MUL}。`, left: '一直到打倒為止。', fix: '防禦、走開讓重擊落空，或趁失衡多打幾下。' }; };

/* ---------- 每步：收手、換場、說破、老死 ---------- */
{ const TP0 = tickPlayer; tickPlayer = function (o) { TP0(o); wuTick(); }; }
function wuTick() {
  if (!S || S.over) return;
  if (P._wuArm) { P._wuArm = null; wuAskShow(); }   // 舉起來之後做了別的事：收手
  if (P._wuUsed && !dangerNear()) P._wuUsed = null;   // 一場打完（附近沒有敵人）
  wuSpot();
  if (S.t % 1440 === 360) { wuDawn(); wuLook(); }
  if (P.wuEnd && S.t >= P.wuEnd) wuDie();
}
// 懂行的人說破（舊版 bld.enter）：身上有痕跡（老了、手、失味），第一次走進懸壺社的藥鋪、破曉營傷兵帳、鴉巢，那一鎮好感 −3；照樣治、照樣交易
const WU_SPOT = [
  { k: 'hy_apoth', town: 'huiyao', who: 'np_baizhu', at: () => mapId() === 'wild' && BIN[K(P.x, P.y)] === BIDX.hy_apoth },
  { k: 'px_medic', town: 'duyin', at: () => mapId() === 'guandao' && typeof MIL_MEDIC !== 'undefined' && P.x >= MIL_MEDIC.rect[0] && P.x <= MIL_MEDIC.rect[2] && P.y >= MIL_MEDIC.rect[1] && P.y <= MIL_MEDIC.rect[3] },
  { k: 'yc_nest', town: 'huiyao', who: 'yc_crow', at: () => mapId() === 'wild' && typeof NEST !== 'undefined' && Math.abs(P.x - NEST.man[0]) + Math.abs(P.y - NEST.man[1]) <= 2 }
];
const wuMarked = () => { const f = P.forbid; return !!(f && (f.hand.left || f.hand.right || f.tasteless)) || (P.ageAdd || 0) > 0; };
function wuSpot() {
  if (P._away || !wuMarked()) return;
  const W = WU_SPOT.find(w => !P.forbid.spotted[w.k] && w.at()); if (!W) return;
  const e = W.who ? S.ents.find(x => x.def === W.who && !x.dead && mdist(x, P) <= 8) : S.ents.filter(x => !x.dead && x.k === 'npc' && x.st !== 's' && mdist(x, P) <= 6).sort((a, b) => mdist(a, P) - mdist(b, P))[0];
  if (!e) return;   // 人不在就等下次
  P.forbid.spotted[W.k] = 1;
  say(e, '……這是霧燒過的。'); log(mtx(MGS.wuSpot, { who: eName(e) }), 'bad');
  favorAdd(WUF.spotFavor, '被看出身上有禁術的痕跡', W.town);
}
// 70 歲起每天清晨擲一次（舊版每日 00:00）：中了是大限，那天夜裡壽終；白天看得到預兆
function wuDawn() {
  const p = wuMods().dieDay; if (!p || P.wuEnd) return;
  if (!(window.WU_OLD_FORCE || rnd() < p)) return;
  P.wuEnd = S.t + 18 * 60 - 1;   // 那天 23:59（還算同一天的夜裡）
  log('早上醒來，你覺得身子輕得出奇，像是走了很遠的路。窗外的烏鴉叫了三聲。', 'bad'); UI.float(P.x, P.y, '大限', '#cfc6e0');
  if (typeof facBanner === 'function') facBanner('大限將至：今夜子時', 'bad');
}
function wuDie() {
  P.wuEnd = 0; P.hp = 0; S.over = { cause: MGS.wuOldCause, wanted: P.wanted, day: day(), end: 'old', age: wuAge() };
  log(MGS.wuOldLog, 'bad'); UI.stopAuto(); UI.death(); save();
}
// 壽終是結局：不再睜開眼睛，只能重新開始
{ const D0 = UI.death; UI.death = () => {
  if (!(S.over && S.over.end === 'old')) return D0();
  const o = S.over, u = Object.keys((P.forbid || {}).uses || {}).filter(k => P.forbid.uses[k]).map(k => SP[k].name + ' ×' + P.forbid.uses[k]);
  openPanel({ locked: 1, render() {
    return { title: '壽終', body: `<div data-testid="wu-end"><p class="say me">${esc(P.name)}，享年 ${o.age} 歲。第 ${o.day} 天的夜裡，在睡夢裡走了。</p>`
      + `<p class="note">${u.length ? esc(mtx(MGS.wuEpi, { list: u.join('、') })) + '。霧借給你的，都拿回去了。' : '這一生沒碰過霧。'}</p>`
      + `<p class="note">這一局到這裡結束。</p><div class="opts">${optHTML({ act: 'again', label: '重新開始' })}</div></div>` };
  }, on: { again() { newGame(); save(); closePanel(); UI.refresh(); UI.log(); } } });
}; }

/* ---------- 凝神丸（舊版 MAGIC.RX）：懸壺社社徒以上、會祝或咒，在藥鋪付 20 兩學 ---------- */
{ const R = CK.yao.recipes.find(x => x.id === SHL_DATA.MAGIC.RX.id); if (R) R.src = Object.assign({}, R.src, { teach: { cost: SHL_DATA.MAGIC.RX.cost } }); }
{ const T0 = craftTeachable; craftTeachable = function (c) {
  const RX = SHL_DATA.MAGIC.RX;
  return T0(c).filter(R => R.id !== RX.id || (RX.at.includes(c.place) && guildRank(RX.rank[0]) >= RX.rank[1] && qiOn()));
}; }
// 通靈（舊版 craft_data.js 傳奇的獨有效果）：傳奇品級的藥服下去，侵蝕全清
{ const U0 = useItem; useItem = function (idx) {
  const it = P.inv[idx], tl = it && (ITEMS[it.id].t === 'potion' || ITEMS[it.id].t === 'drug') && gradeOf(it) === 'legend', n0 = it ? countItem(it.id) : 0, id = it && it.id;
  U0(idx);
  if (tl && countItem(id) < n0 && P.corrupt > 0) { corruptAdd(-P.corrupt); log('通靈：侵蝕全清。', 'good'); }
}; }

/* ---------- 霧經殘頁的掉落（舊版 FORBID.drops）：霧焚在 dun_rift.js；斷霧掌紅霧妖 5%、還魂霧沉淵祭窟的王（巫祝）20%。已經會或身上有就不掉 ---------- */
KILL_HOOKS.push((e) => {
  if (e.k !== 'mon') return;
  const b = FOE[e.mon].base || e.mon;
  for (const d of WUF.drops) {
    const id = SHL_DATA.ITEMS[d.page].spell; if (knows(id) || countItem(d.page)) continue;
    const hit = d.foe ? b === d.foe : d.node === 'jiku' && e.dun && e.boss && b.startsWith(d.boss);
    if (hit && rnd() < d.p) e.inv.push({ id: d.page, n: 1 });
  }
});

/* ---------- 異獸皮、內丹、老獵的異獸獵單、皮匠行收異獸皮 ---------- */
// 任何異獸必掉一張異獸皮（良品；舊版 route_hunt.js，不擲骰、不看剝皮）
KILL_HOOKS.push((e) => { if (e.k === 'mon' && FOE[e.mon].beast && FOE[e.mon].rare && !e.caught) { e.inv.push({ id: 'beast_hide', n: 1, q: 'blue' }); log(`${eName(e)}的皮又厚又韌：異獸皮 ×1。`, 'good'); } });
// 無名古塚的箱子補上極稀有材料（地城產生器已擲好 d.rare；高一級的箱子有 5–10% 內丹）
{ const T0 = tombInit; tombInit = function (f) {
  T0(f);
  for (const rm of tombLayout(f).rooms) { const c = rm.k === 'chest' && rm.d.rare && S.cont[chestK(rm)]; if (c) for (const [it, n] of rm.d.rare) if (ITEMS[it]) c.items.push({ id: it, n }); }
}; }
// 老獵的異獸獵單（舊版 route_hunt.js HUNT.rare：赤鬃異豬，銀 20、聲望 +3）；皮匠行的供料差事收異獸皮
GUILD.shanlie.jobs.push(['kill', 'redboar', 1, 2, 1]);
GUILD.pijiang.jobs.push(['supply', 'beast_hide', 1, 1, 1]);
{ const J0 = jobPay; jobPay = function (f, j) { return j.kind === 'kill' && j.item === 'redboar' ? { g: 20, rep: 3 } : J0(f, j); }; }
// 還沒入會時記下的聲望（節慶，fest.js festRep），入會那天算進去
{ const J0 = guildJoin; guildJoin = function (f) {
  const r = J0(f), n = P.gpend && P.gpend[f];
  if (n && guildRank(f) >= 0) { gd(f).rep += n; delete P.gpend[f]; log(`${GUILD[f].n}記著你以前幫過的忙：聲望 +${n}。`, 'good'); }
  return r;
}; }

/* ---------- 地城裡丟生肉（舊版 dun.js meat、arrive）：附近的野獸先去吃，吃 6 步才回去；困在夾子裡的整群走不了 ---------- */
const WU_MEAT_STEP = SHL_DATA.DUN_STEP.meat * SHL_DATA.DUN_STEP.min, WU_TRAP_STEP = SHL_DATA.DUN_STEP.trap * SHL_DATA.DUN_STEP.min;
{ const L0 = lightLabel; lightLabel = function (id) { return id === 'meat' && !outdoors() ? '丟生肉' : L0(id); }; }
{ const U0 = lightUse; lightUse = function (id) { if (id === 'meat' && !outdoors()) { meatDrop(); return true; } return U0(id); }; }
{ const M0 = dunMonTurn; dunMonTurn = function (e) {
  if (e.trapW > 0) { e.trapW--; if (e.aw && !P._away) foeAct(e); return; }
  if (e.bait > 0) { if (--e.bait <= 0) { e.ret = 1; e.aw = 0; e._path = null; } return; }
  if (FOE[e.mon].beast && !e.boss) {
    const m = traps().filter(t => t.k === 'meat' && t.m === mapId()).find(t => mdist(t, e) <= dunSense(e) + DMON.baitAdd);
    if (m) {
      if ((e.x !== m.x || e.y !== m.y) && (mdist(m, e) > 1 || stepTo(e, m.x, m.y))) { if (mdist(m, e) > 0) stepTo(e, m.x, m.y); }   // 還沒走到：往肉走（貼著肉卻擠不進那格就地吃）
      else {
        S.traps.splice(S.traps.indexOf(m), 1); trapSync(); e.bait = DMON.baitSteps; e.aw = 0; e._path = null;
        if (VIS[K(e.x, e.y)]) { log(`${eName(e)}低頭啃起生肉。`, 'good'); UI.float(e.x, e.y, '吃肉', '#e8a0a0'); }
      }
      return;
    }
  }
  return M0(e);
}; }

/* ---------- 說明：「禁術」一頁（接在「紅霧與侵蝕」後面） ---------- */
HELP_CAT['禁術'] = 2;
{ const HP0 = helpPages; helpPages = function () {
  const p = HP0(), i = p.findIndex(x => x[0] === '紅霧與侵蝕') + 1 || p.length;
  p.splice(i, 0, ['禁術', kv([['殘頁', '霧經殘頁要侵蝕 10 以上才看得懂；頁邊寫著代價，按兩次（中間停一下）才學。霧焚在天裂、斷霧掌是紅霧妖掉的、還魂霧是祭窟的巫祝掉的'],
    ['施放', '侵蝕 10 以上、打鬥中、一場一次、不耗氣，侵蝕 +4。按一下舉起來看代價，停一下再按同一格才放；做別的事就收手'],
    ['霧焚', '紅霧捲過全場，視野內的敵人都挨打並流血。代價：老 10 歲；30、40、50 歲各有門檻，70 歲起每天可能壽終（有預兆）'],
    ['斷霧掌', '貼身一掌，重傷並失衡。代價：第 1、2 次左手發黑、抬不起，第 3 次左手廢；第 4、5 次換右手，第 6 次右手廢。兩手都廢只能踢'],
    ['還魂霧', '生命四分之一以下才能用：補滿、止血解毒。代價：生命上限 −8，第一次起失味（嚐不出藥材）'],
    ['被看見', '有王法的地方被人看到就是「妖術」：善惡 −2、通緝 +8。大會比武用了當場判輸。藥鋪、醫官、鴉巢的人看得出痕跡，那一鎮好感 −3'],
    ['清侵蝕', '凝神丸（懸壺社社徒、會祝或咒，在藥鋪學）；傳奇品級的藥「通靈」，侵蝕全清。痕跡在角色面板']])]);
  return p;
}; }
