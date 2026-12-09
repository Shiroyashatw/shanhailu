'use strict';
/* V2-NA 九幽殿、販人四階與九尾樓（邪派框架 evil.js 的第四個派 EVIL.jy；人路的另一面接 renlu.js、麻布袋的反應接 sack.js）。
 * 舊版：js/evil_jy.js（規則）、js/evil_jy_data.js（D.JY 的數字）、js/evil_data.js:125-149（九幽殿三階）、js/renlu_data.js（四頭買主）；數字照舊版，第二版新定的寫在 JY 裡標「新」。
 * 硬規矩（不能放寬）：
 *   1. 名單與每一單只有成年人（18 歲以上）：押手單、分櫃的人一律經 jyFill → jyAdult（age ≥ 18 且 child.js 的 childOk）；自帶單經 sackAdult；贖身名冊也過 jyAdult。
 *   2. 販人只記帳：交接之後不描寫；路上只畫蒙頭、一條繩牽著的人或麻布袋。
 *   3. 沒有性內容：九尾樓的留宿就是貴的客房（30 兩、睡到五更、之後 12 小時疲累 ×0.8，不選人）；不做「自願營生的人」名單。
 *   4. 每一階都有回頭路：押送中隨時放人；退線；揭發、端窩對自己的單一樣有效（帳頁撕得下來、交接後被押的人端窩時放回來）。
 *   5. 不做殺手單、預警；寄魂鋪只做「交邪物材料換門功」；投名狀不是販人（收兩塊帶遺屬記號的軍牌，或交一份邪物材料）。
 * 四段：入九幽殿（寄魂鋪的老婦）→ 販人四階（S.renlu.tier：1 把風、2 押手、3 掌帳、4 分櫃；牙行領班的「帳本」）→ 九尾樓（後巷崖上新開的門：打聽、贖身、交接、留宿）
 *   → 另一面（押著人被鎮民看見、差役與兵盤查、破曉的兵攔路；被抓、被揭發的後果）。
 * 存檔 S.jy（讀檔補預設，S.v 不動）；S.renlu.tier、S.renlu.sold 也在這裡改。畫在 art_jy2.js。
 * 測試鉤：window.JY_FORCE = { near 把風時有人過來, cut 破曉攔路, rep 鎮民去報官, expose 暴露, haggle 議價, cand 押手單的候選人（函式） }。 */

const JY = {
  FORMAL_W: 15, MAT: { bone_relic: 1, blood_moss: 3 }, MAT_NEED: [3, 5], MAT_REP: 1.5, OATH_TAGS: 2,   // evil_jy_data.js:15-19；投名狀收軍牌 evil_data.js:129
  SHIFT: { h: 3, pay: 12, max: 3, near: 0.3, up: 9 }, PENDING: [0, 0, 2, 3, 1],                       // evil_jy_data.js:24-25
  EXPOSE: { shift: 0.03, bing: 0.06, jipin: 0.10, huangu: 0.05, qinglou: 0.05, ledger: 0.03, own: 0.04, cover: 0.5, ql: 0.7 },
  COVER: { orders: 3, heads: 12 }, LEDGER: { cut: 0.1, h: 1, haggle: 0.1, a: 0.5, kKou: 0.05, kShuo: 0.008, lo: 0.1, hi: 0.9 },
  UP: { orders: 10, periods: 6, period: 3 }, TAU: 0.15, WAGE: 24, POOL: { add: 3, cap: 24 }, SELF: { price: 0.6, share: 0.2, own: 0.85 },
  HUNT: { priority: 10, free: 20, confess: 20 }, CAUGHT: { duyin: -40 }, BOOK: 30, DUE: 2,
  LOU: { stay: 30, wake: 5, fat: 0.8, h: 12 }, RANSOM: [80, 120], RANSOM_DAY: 30,                      // evil_jy_data.js:40、renlu_data.js:16
  BUY: { bing: { k: 1.0, h: 1, n: [4, 6] }, jipin: { k: 1.3, h: 5, n: [3, 5] }, huangu: { k: 1.0, h: 0.5, n: [3, 5] }, qinglou: { k: 1.0, h: 0.5, n: [2, 4] } },   // evil_jy_data.js:44-47、renlu_data.js:13-16
  // ---- 以下第二版新定 ----
  LEAD_PACE: 0.8, OUT_MIN: 60, HAND_MIN: 30, CUT: 0.25, REP: 0.3, SPOT_R: 2, OPEN: [20, 5],
  WAIT: [[33, 71], [35, 71], [37, 71], [38, 71], [39, 71], [33, 70]],
  SPOTS: [{ n: '後巷口', at: [33, 56] }, { n: '關內難民棚', at: [12, 24] }, { n: '驛站難民棚', at: [66, 48] }],
  QL: { door: [34, 60], front: [34, 59], step: [42, 69], in: [43, 69], keep: [47, 70], desk: [[45, 70], [46, 70]], screen: [[43, 72], [44, 72], [47, 72], [48, 72]], lant: [[42, 71], [48, 69], [44, 75]], table: [[43, 74], [46, 74], [48, 75]] }
};
const JY_TIER = ['', '把風', '押手', '掌帳', '分櫃'];
const JY_KEY = { bing: '白虎軍', huangu: '換骨樓', jipin: '拜裂教', qinglou: '九尾樓' };
const JY_SAY = {
  folk: ['「……那幾個蒙著頭的，是什麼人？」', '（盯著繩子看了兩眼，往後退了一步）', '「大半夜牽著人走……」'], law: '「站住！牽的是什麼人？」',
  trader: '（別過頭去，裝作沒看見）', nod: '（看了一眼，擺擺手讓過）', rep: '「有人牽著一串蒙頭的人！來人啊！」'
};

/* ---------- 存檔 ---------- */
function jyS() {
  const d = { seal: 0, mats: 0, shifts: 0, shiftN: null, entered: 0, ordersDone: 0, periodsOk: 0, period: -1, periodN: 0, supply: {}, guanOrders: 0, cover: 0, ledgerHeld: 0,
    routeCut: {}, book: [], seq: 0, esc: null, pool: 6, poolWd: -1, pend: null, keep: null, ownDay: -1, prio: null, hire: [], turned: 0, confessed: 0, swallow: 0,
    grudge: 0, hot: -1, qlBuff: 0, dd: -1, cutAt: 0, exposed: 0, raided: 0 };
  if (!S.jy) S.jy = d; else for (const k in d) if (S.jy[k] === undefined) S.jy[k] = d[k];
  return S.jy;
}
const jyTier = () => (S && S.renlu && S.renlu.tier) || 0;
const jyIn = () => evIn() === 'jy';
const jyForce = (k) => (window.JY_FORCE && window.JY_FORCE[k] !== undefined ? window.JY_FORCE[k] : undefined);
const jyRoll = (k, p) => { const f = jyForce(k); return f !== undefined ? !!f : rnd() < p; };
const jyBg = (k, p) => { const f = jyForce(k); return f !== undefined ? !!f : !window.ACT_FAST && rnd() < p; };   // 背景亂數：ACT_FAST 下不自己發生
// 硬規矩 1：每個名單上的人都過這裡（成年 18 歲以上、child.js 的總閘）
const jyAdult = (r) => !!r && r.age >= 18 && childOk(r) && childOk('rl_p' + r.id);
const jyLead = () => !!(S && S.jy && S.jy.esc && S.jy.esc.st === 'lead');
const jyEscPay = (b, n) => Math.round(n * (4 + 2 * JY.BUY[b].h) * JY.BUY[b].k);   // 舊版 evil_jy.js:251
const jyOpenQL = () => jyIn() || hour() >= JY.OPEN[0] || hour() < JY.OPEN[1];
const inQL = (x, y) => x >= 41 && x <= 49 && y >= 68 && y <= 76;
const jyAt = (b) => (b === 'qinglou' ? JY.QL.keep : RL.BUY[b].to);

/* ---------- 九尾樓：後巷崖上新開一扇門，門後挖進南崖的樓（x41–49、y68–76） ---------- */
RL.BUY.qinglou = { n: '九尾樓', P: 40, win: 9999, w: 1 / 4, to: JY.QL.front, at: '九尾樓' };   // renlu_data.js:16（P 40；窗口：贖身前一直在）
{ const b = { id: 'dy_jiuwei', n: '九尾樓', x: 41, y: 68, w: 9, h: 9, wall: O.WALL_S, floor: G.WOOD, doors: [], wins: [], map: 'guandao' }; BIDX[b.id] = BLD.length; BLD.push(b); DY_BLD.push(b); }
{ const b0 = MAPS.guandao.build;
  MAPS.guandao.build = function () {
    b0();
    const Q = JY.QL, put = (x, y, o, v) => { OB[K(x, y)] = o; if (v !== undefined) OVAR[K(x, y)] = v; };
    put(...Q.door, O.QLDOOR, 0); put(...Q.step, O.JYSTEP);
    for (const p of Q.desk) put(...p, O.QLDESK); for (const p of Q.screen) put(...p, O.QLSCREEN, p[0] % 2);
    for (const p of Q.lant) put(...p, O.QLLANT); for (const p of Q.table) put(...p, O.QLTABLE);
    for (let i = LIGHTS.length - 1; i >= 0; i--) if (LIGHTS[i].jy) LIGHTS.splice(i, 1);
    for (const [x, y] of Q.lant) LIGHTS.push({ x, y, r: 3.2, o: O.LAMP, jy: 1 });
    if (S) jyDoorSync();
  };
}
function jyDoorSync() { if (CUR_MAP !== 'guandao') return; const k = K(...JY.QL.door); if (OB[k] !== O.QLDOOR) OB[k] = O.QLDOOR; OVAR[k] = jyOpenQL() && !(hour() >= JY.OPEN[1] && hour() < JY.OPEN[0]) ? 1 : 0; }
Object.assign(ODEF[O.QLDOOR], {
  use() { if (jyOpenQL()) return rlEnter(JY.QL.in); UI.info('九尾樓的門', '紅漆門閂著，燈籠沒點。九尾樓入夜才開（20:00–05:00）。'); },
  hint() { return jyOpenQL() ? { how: '撞上去', act: '進九尾樓', t: '', st: '20:00–05:00', off: false } : { how: '撞上去', act: '看', t: '', st: '入夜才開', off: true }; }
});
{ const u0 = ODEF[O.JYSTEP].use; ODEF[O.JYSTEP].use = function (x, y) { if (!inQL(x, y)) return u0.call(this, x, y); const F = JY.QL.front; if (entAt(...F)) return log('門外有人擋著。'); P.x = F[0]; P.y = F[1]; P._path = null; log('你順著石階上去，推門回到後巷。'); endTurn(); }; }
for (const id of [O.QLDESK, O.QLSCREEN, O.QLLANT, O.QLTABLE]) Object.assign(ODEF[id], { use() { UI.info(ODEF[id].n, ODEF[id].t); }, hint() { return { how: '撞上去', act: '看', t: '', st: '', off: false }; } });
// 成員進牙行、寄魂鋪不看時辰（舊版 evil_jy_data.js 第 5.3.2 節）
{ const u0 = ODEF[O.YHDOOR].use; ODEF[O.YHDOOR].use = function (x, y, k) { if (jyIn() && !rlShut() && !rlAway() && !(S.renlu.raid && S.renlu.raid.st >= 1)) return rlEnter(RL.YH.in); return u0.call(this, x, y, k); }; }
{ const u0 = ODEF[O.GDOOR].use; ODEF[O.GDOOR].use = function (x, y) { if (x === RL.JH.door[0] && P.y < y && jyIn()) return rlEnter(RL.JH.in); return u0.call(this, x, y); }; }

/* ---------- 人 ---------- */
Object.assign(DEF, {
  yh_ql: { id: 'yh_ql', n: '九尾樓的掌櫃', role: '九尾樓・九幽殿', job: 'trader', temper: 'quiet', lvl: 3, per: 6, look: { head: 'bun', hair: '#1a1214', skin: 1, body: 'dress', cloth: '#5a1a1a', trim: '#c8a048' }, pos: JY.QL.keep, sched: [[0, ...JY.QL.keep, 0]], rl: 'ql',
    lines: ['「客官要歇腳？樓上有房。」', '「這裡的帳，九幽殿管。」', '「贖人？名冊在我這兒。」'] },
  jy_px: { id: 'jy_px', n: '破曉的兵', role: '破曉・攔路', job: 'soldier', temper: 'alert', lvl: 9, per: 6, guard: 1, brave: 1, look: { head: 'helmet', hair: '#333', body: 'armor', cloth: MIL_RED, skin: 1 }, pos: [33, 56], sched: [[0, 33, 56, 0]], lines: ['「站住！」'] },
  jy_pat: { id: 'jy_pat', n: '巡夜的兵', role: '守關兵・夜巡', job: 'soldier', temper: 'alert', lvl: 9, per: 5, look: { head: 'helmet', hair: '#333', body: 'armor', cloth: '#3e4654', skin: 2 }, pos: [33, 56], sched: [[0, 33, 56, 0]], lines: ['「這麼晚了，站這兒幹什麼？」'] }
});
for (const id of ['yh_ql', 'jy_px', 'jy_pat']) AFF_GIFT[id] = GIFT_JOB[DEF[id].job] || GIFT_JOB.drifter;
RL_ASK_AT.push('yh_ql');
FOE.jy_hunter = Object.assign({}, FOE.assassin, { name: '契債人', law: undefined, ic: 'bandit' });
FOE_SPR.jy_hunter = Object.assign({}, FOE_SPR.bandit, { cloth: '#2a1a2a', pants: '#1a1418' });
THREAT.jy_hunter = ['契滿了。', '九幽殿來收契。'];
Object.assign(DEED_N, { renlu_enter: '頭一回替牙行辦事', renlu_shift: '把風', renlu_order: '押人' });
SHL_DATA.FAVOR_STR.why.jy_caught = '販人被抓';
SHL_DATA.FAVOR_STR.why.renlu_expose = SHL_DATA.FAVOR_STR.why.renlu_expose || '揭發牙行';

/* ---------- 門派登記（舊版 evil_data.js:125-149） ---------- */
EVIL.jy = {
  n: '九幽殿', short: '九幽殿', ranks: ['雜役', '獄使', '獄將'], merit: [0, 12, 36], days: [0, 0, 30], karma: [['bad', 'xiong'], ['xiong'], ['xiong']],
  feat: [null, { key: 'jy:mat3', label: `交 ${JY.MAT_NEED[0]} 份邪物材料` }, { key: 'jy:mat5', label: `交 ${JY.MAT_NEED[1]} 份邪物材料` }],
  oath: { label: `替寄魂鋪收 ${JY.OATH_TAGS} 塊帶遺屬記號的軍牌（或交一份邪物材料）`, give: {}, days: EVD.OATH_DAYS },
  mark: { item: 'jy_seal', n: '契印', at: 9, has: () => !!(S && S.jy && S.jy.seal), door: (n) => `「手腕上那個契印，${n}不歡迎你。」` },
  hunt: { start: 50, noFlag: 0, p: [0.35, 0.55], foes: [['jy_hunter'], ['jy_hunter', 'jy_hunter']], pay: 10, title: '契債人', text: '城門外有人等著你，袖口露出和你身上一樣的印。九幽殿來收契了。' },
  boss: 'jh_po', stance: '邪', jobs: {}
};
const jyMatOk = () => Object.keys(JY.MAT).every(id => countItem(id) >= JY.MAT[id]);
const jyTags = () => P.inv.filter(it => it.id === 'dogtag' && it.st === 'family').reduce((a, it) => a + it.n, 0);
function jyTakeMat() { for (const id in JY.MAT) takeItems(id, JY.MAT[id]); }
function jyOathGive(how) {
  if (how === 'mat') { if (!jyMatOk()) return '「材料不夠。」'; jyTakeMat(); }
  else {
    if (jyTags() < JY.OATH_TAGS) return `「帶遺屬記號的軍牌，${JY.OATH_TAGS} 塊。」`;
    let n = JY.OATH_TAGS; for (const it of P.inv.filter(x => x.id === 'dogtag' && x.st === 'family')) { const k = Math.min(n, it.n); removeItem(P.inv.indexOf(it), k); n -= k; if (!n) break; }
  }
  evJoin('jy'); return '「名字記上了。從今天起，你是九幽殿的雜役。」';
}
function jyMatGive() {
  if (!jyMatOk()) return '「一份是神骨碎片一塊、血苔三份。」';
  const J = jyS(); jyTakeMat(); J.mats++; evMerit(JY.MAT_REP, '交邪物材料');
  if (J.mats === JY.MAT_NEED[0]) evFeat('jy:mat3'); if (J.mats === JY.MAT_NEED[1]) evFeat('jy:mat5');
  return `「收了。」（第 ${J.mats} 份）`;
}
// 升獄使那一刻：手腕上烙契印、通邪 +15（舊版 FORMAL_W）
{ const p0 = evPromote; evPromote = function () {
  const ok = p0(); if (ok && evIn() === 'jy' && evS().rank === 1 && !jyS().seal) { S.jy.seal = 1; addW('consort', null, JY.FORMAL_W); log('老婦拿燒紅的銅印在你手腕內側按了一下：一個「契」字。', 'crime'); }
  return ok;
}; }
// 脫離：押手放人記下的仇這時才算進追殺（還在殿裡時不能算，不然 evHuntRoll 會派人）
{ const l0 = evLeave; evLeave = function (back) { const id = evIn(); l0(back); if (id === 'jy' && S.jy && S.jy.grudge) { S.evil.host.jy = Math.min(100, (S.evil.host.jy || 0) + S.jy.grudge); S.jy.grudge = 0; } }; }
// 城門認出契印（照 evil_cult.js 火印：收不起來，記通邪）
{ const GS0 = evGateStop; evGateStop = function (g, id) {
  if (id !== 'jy') return GS0(g, id);
  UI.stopAuto(); markOn(g, 'warn', 5000); log(`${eName(g)}一把抓住你的手腕：「這是什麼？……九幽殿的契印？」`, 'npc');
  const go = (t) => { headClose(); say(g, t); UI.refresh(); }, own = () => { addW('consort', null, 10); evOut(evTownId()); };
  headOpen({ kind: 'ent', e: g, line: '「九幽殿的？手伸出來。」',
    rows() { return [[{ act: 'evg_own', label: '認了', extra: '通邪 +10・身分曝光' }, { act: 'evg_talk', label: '說是胎記', extra: `成功率 ${Math.round(talkP(10) * 100)}%` }, { act: 'evg_flee', label: '轉身就走', extra: `成功率 ${Math.round(fleeP() * 100)}%`, cls: 'danger' }]]; },
    on: {
      evg_own() { own(); go('「九幽殿的。記上了。」'); },
      evg_talk() { if (rnd() < talkP(10)) go('「胎記？……走吧。」'); else { own(); go('「胎記長成字？記上了。」'); } },
      evg_flee() { if (rnd() < fleeP()) { P.y = townHere().gates[0][1] + 2; go('「站住！」'); } else { own(); go('「跑什麼跑！記上了。」'); } }
    } });
}; }

// 勢力面板「門派」頁（照 evil_cult.js 的格子）
function jyPanelHTML() {
  const E = evS(), Q = EVIL.jy, J = jyS(), cell = (ic, b, t, cls) => `<div class="evc${cls ? ' ' + cls : ''}"><img src="${icoURL(ic)}" alt=""><div><b>${b}</b><span>${t}</span></div></div>`;
  const m = jyIn() ? E.merit : 0, top = Q.merit[2] * 1.15, pc = (x) => Math.min(100, x / top * 100).toFixed(1);
  const ticks = Q.merit.slice(1).map(v => `<span class="tick${m >= v ? ' on' : ''}" style="left:${pc(v)}%"><img src="${icoURL('ui_rep')}" alt=""><em>${v}</em></span>`).join('');
  const pips = Q.ranks.map((r, i) => `<i class="${jyIn() && i <= E.rank ? 'on' : ''}"></i>`).join('');
  const st = jyIn() ? Q.ranks[E.rank] : E.left.jy ? '叛出' : '投名狀';
  let h = `<div class="fcard" style="--fc:#8a2a3a"><img class="fem" src="${icoURL('jy_seal')}" alt=""><div><div class="fnm"><b>${Q.n}</b><span>${st}・門功 ${m}</span><span class="pips">${pips}</span></div><div class="fbar"><i style="width:${pc(m)}%"></i>${ticks}</div></div>
<div class="fhow"><span><img src="${icoURL('bone_relic')}" alt="">交材料 +${JY.MAT_REP}</span><span><img src="${icoURL('jy_book')}" alt="">牙行的帳本</span></div></div><div class="evg">`;
  if (E.oath && E.oath.id === 'jy') h += cell('dogtag', '投名狀', `軍牌 ${jyTags()}/${JY.OATH_TAGS} 或一份材料・第 ${E.oath.until} 天前`);
  const n = jyIn() && evNext(); if (n) h += cell('ui_rep', `升${Q.ranks[E.rank + 1]}`, n.map(c => (c.ok ? '✓' : '✗') + c.t).join('・'), n.every(c => c.ok) ? '' : 'off');
  h += cell('bone_relic', `材料 ${J.mats} 份`, '一份＝神骨碎片 1、血苔 3');
  h += cell('jy_seal', '契印', J.seal ? '手腕上・進城可能被認出、正派的門不讓進' : '升獄使時烙', J.seal ? 'bad' : 'off');
  h += cell('jy_book', jyTier() ? `人路・${JY_TIER[jyTier()]}` : '人路', jyTier() ? `押過 ${Math.floor(J.ordersDone * 10) / 10} 單・帳期 ${J.periodsOk}` : '找牙行領班入線', jyTier() ? 'bad' : 'off');
  const host = E.host.jy || 0; h += cell('a_attack', '敵意', host ? `${host}・出城可能遇上契債人` : J.grudge ? `記著 ${J.grudge}・脫離時算進追殺` : '沒有', host || J.grudge ? 'bad' : 'off');
  const out = Object.keys(E.outed); h += cell('ui_rumor', '身分曝光', out.length ? out.map(t => TW_NAME[t] || t).join('、') : '沒有', out.length ? 'bad' : 'off');
  h += '</div>';
  if (jyIn()) h += `<div class="acts"><button class="opt danger" type="button" data-act="evquit">脫離（契債人追殺，敵意 ${Q.hunt.start}）</button></div>`;
  return h;
}
{ const EP0 = evPanelHTML; evPanelHTML = function () { const E = evS(); if (E.in === 'jy' || (!E.in && ((E.oath && E.oath.id === 'jy') || E.left.jy))) return jyPanelHTML(); return EP0(); }; }
{ const TE0 = TIPS.evil; TIPS.evil = () => { const E = evS(); if (E.in !== 'jy') return TE0(); return { t: `九幽殿・${EVIL.jy.ranks[E.rank]}`, what: `門功 ${E.merit}。按 J 看「門派」頁。`, now: S.jy.seal ? '手腕上的契印：進城可能被認出，正派的門不讓進。' : '', fix: `目擊者 ${E.wit.length} 人。` }; }; }

/* ---------- 帳本（舊版 page）與人手池 ---------- */
function jyPage(o) { const J = S.jy, pg = Object.assign({ i: ++J.seq, d: day(), st: 'paid' }, o); J.book.push(pg); while (J.book.length > JY.BOOK) J.book.shift(); return pg; }
const jyPageOf = (id) => S.jy.book.find(g => g.oid === id) || null;
function jyPool() { const J = S.jy, wd = wday(); if (J.poolWd !== wd) { J.pool = Math.min(JY.POOL.cap, J.pool + JY.POOL.add * Math.max(1, J.poolWd < 0 ? 1 : wd - J.poolWd)); J.poolWd = wd; } return J.pool; }   // 舊版 :257（難民棚人數上限第二版沒有）
// 押手單：牙行領班每個 wday 派 2 單（舊版 pend :297-301）
function jyPend() {
  const J = S.jy, wd = wday(), ks = Object.keys(JY.BUY), n = JY.PENDING[Math.min(jyTier(), 2)] || 0;
  if (!J.pend || J.pend.wd !== wd) J.pend = { wd, list: Array.from({ length: n }, (_, i) => { const b = ks[Math.floor(wr('jy:pend', wd, i) * ks.length)], N = JY.BUY[b].n; return { buyer: b, n: N[0] + Math.floor(wr('jy:pendn', wd, i) * (N[1] - N[0] + 1)), took: 0 }; }) };
  return J.pend.list;
}
// 湊人：從人手池出 n 個成年人（硬規矩 1：每一個都過 jyAdult，過不了的不上名單、記下來）
function jyFill(n, at) {
  const J = S.jy, out = [], cand = jyForce('cand') || (() => rlNew(at));
  for (let i = 0; i < n && J.pool > 0; i++) {
    const r = cand(); if (!r) continue;
    if (!jyAdult(r)) { S.renlu.ppl = S.renlu.ppl.filter(q => q !== r); (window.JY_BLOCKED = window.JY_BLOCKED || []).push(r.age); continue; }
    r.at = at; r.hood = 1; r.mat = null; rlDef(r); out.push(r.id); J.pool--;
  }
  return out;
}
function jySupplied(b, n) {   // 舊版 supplied :252-255
  const J = S.jy; J.supply[b] = (J.supply[b] || 0) + n; S.renlu.sold = (S.renlu.sold || 0) + n;
  if (b === 'bing') { J.guanOrders++; if (!J.cover && J.guanOrders >= JY.COVER.orders && J.supply.bing >= JY.COVER.heads) { J.cover = 1; log('白虎軍的人記住了你的臉：往後替他們送人，關上的兵睜一眼閉一眼。', 'crime'); } }
}
// 暴露（舊版 expose :212-222）：擲中了就有人去報官，一個時辰後記上販人罪；這期間被抓照被抓算（jyCaught）
function jyExpose(p, b) {
  const J = S.jy; p *= (b === 'bing' && J.cover ? JY.EXPOSE.cover : 1) * (b === 'qinglou' ? JY.EXPOSE.ql : 1);
  if (!jyBg('expose', p)) return false;
  const s = lawSt(), c = { id: 'traffick', dw: CHARGE.traffick.wang };
  if (s.pend) s.pend.c.push(c); else s.pend = { t: S.t, c: [c] };
  J.hot = S.t; const g = nearestGuard(P.x, P.y); if (g) { g._call = [P.x, P.y]; g._callT = S.t + 120; }
  log('暗處有人看見了，往關樓那邊跑去。一個時辰內，販人的罪就會記到你頭上。', 'bad'); if (typeof facBanner === 'function') facBanner('人路・露了風聲'); UI.stopAuto();
  return true;
}
// 被抓、被揭發（舊版 caught :224-232）：渡陰關好感 −40（名單上的人家鄉、親屬第二版沒有，回報）
function jyCaught() { favorAdd(JY.CAUGHT.duyin, 'jy_caught', 'duyin'); S.jy.hot = -1; log('販人的事傳開了。渡陰關的人看你的眼神都變了。', 'bad'); }
{ const a0 = lawArrest; lawArrest = function (o) { if (S.jy && S.jy.hot >= 0 && S.t - S.jy.hot <= 1440) jyCaught(); return a0(o); }; }

/* ---------- 把風（舊版 shift :269-294）：入夜在後巷口、兩個難民棚站 3 小時，一夜最多 3 班 ---------- */
const jySpotHere = () => (mapId() === 'guandao' ? JY.SPOTS.find(s => mdist(P, { x: s.at[0], y: s.at[1] }) <= JY.SPOT_R) || null : null);
function jyShiftWhy() {
  const J = S.jy, nk = nightOf(S.t);
  if (jyTier() < 1) return '入了線才能把風';
  if (!jySpotHere()) return '把風點：後巷口、關內難民棚、驛站難民棚';
  if (!isNight()) return '入夜才把風';
  if (jyLead()) return '押著人';
  if (J.shiftN && J.shiftN.k === nk && J.shiftN.n >= JY.SHIFT.max) return `一夜最多 ${JY.SHIFT.max} 班`;
  return '';
}
// 看見的人：九幽殿自己人、被押著的人不算目擊（不然他們會去告發你）
const jyCrime = (kind) => crime(kind, { seenBy: witnesses({}).filter(w => !DEF[w.def].rl && !w.jyEsc && !w.jyWait) });
function jyEnter() { const J = S.jy; if (!J.entered) { J.entered = 1; lawDeed('renlu_enter', true); } }
function jyShift() {
  if (jyShiftWhy()) return log(jyShiftWhy() + '。');
  const J = S.jy, nk = nightOf(S.t), sp = jySpotHere();
  if (!J.shiftN || J.shiftN.k !== nk) J.shiftN = { k: nk, n: 0 };
  actRing(JY.SHIFT.h * 60, '把風', () => {
    passTime(JY.SHIFT.h * 60, { safe: 1 }); if (S.over || S.arrest) return;
    J.shiftN.n++; J.shifts++; jyEnter(); jyCrime('renlu_shift');
    if (jyBg('near', JY.SHIFT.near)) return jyNear(sp);
    jyShiftPay(1);
  }, { crime: 1 });
}
function jyNear(sp) {
  const e = mkNpc(DEF.jy_pat); e.id = 'jy_pat' + S.t; e.jyPat = S.t + 90; placeNear(e, P.x + 5, P.y + 1); S.ents.push(e); UI.stopAuto();
  log('有人提著燈朝這邊走過來：巡夜的兵。', 'bad');
  headOpen({ kind: 'obj', at: [P.x, P.y], title: `把風・${sp ? sp.n : ''}`, text: '巡夜的兵提著燈走過來了。',
    opts: [{ label: `打暗號・照常 ${JY.SHIFT.pay} 兩`, cls: 'crime', fn: () => jyShiftPay(1) }, { label: `不出聲・錢減半、記一次反水`, fn: () => { S.jy.turned++; log('你沒出聲。牙行的人什麼也沒聽到，這一班只給一半。'); jyShiftPay(0.5); } }] });
}
function jyShiftPay(m) { const n = Math.round(JY.SHIFT.pay * m); P.gold += n; log(`一班把風下來，領了 ${n} 兩。`, 'crime'); jyExpose(JY.EXPOSE.shift); UI.refresh(); }

/* ---------- 押手（舊版 startEsc/hand/free/lapse :311-364）：在牙行接單 → 人蒙頭等在屋裡 → 帶出（1 小時）→ 牽著走到買主那裡交接 ---------- */
function jyTake(i) {
  const J = S.jy, q = jyPend()[i]; if (!q || q.took || J.esc || jyTier() < 2 || jyPool() < 1) return false;
  const ids = jyFill(Math.min(q.n, J.pool), 'jyw'); if (!ids.length) return false;
  q.took = 1; J.esc = { id: 'e' + (++J.seq), buyer: q.buyer, ids, due: day() + JY.DUE, own: null, st: 'wait' };
  jyPage({ oid: J.esc.id, kind: 'esc', buyer: q.buyer, n: ids.length, P: RL.BUY[q.buyer].P, mine: 0, st: 'wait' });
  rlSync(); log(`領班在帳上畫了一筆：${JY_KEY[q.buyer]}，${ids.length} 人。人蒙著頭，等在屋裡。`, 'crime'); return true;
}
function jyOut() {
  const J = S.jy, o = J.esc; if (!o || o.st !== 'wait') return;
  actRing(JY.OUT_MIN, '帶出', () => {
    passTime(JY.OUT_MIN, { safe: 1 }); if (S.over || S.arrest || S.jy.esc !== o) return;
    o.st = 'lead'; o.t0 = S.t; jyEnter(); jyCrime('renlu_order'); if (o.ids.length > 1) setK(P.karma + DEED.renlu_order.dk * (o.ids.length - 1));   // 舊版 perN：每人 −5
    for (const id of o.ids) { const r = rlRec(id); if (r) r.at = 'jy'; }
    const pg = jyPageOf(o.id); if (pg) pg.st = 'move';
    if (jyBg('cut', JY.CUT)) J.cutAt = S.t + 20;
    rlSync(); log(`你把繩頭繞在手上。${o.ids.length} 個蒙著頭的人跟在後面，一個牽著一個。交接：${RL.BUY[o.buyer].at}。`, 'crime');
  }, { crime: 1 });
}
const jyNearHand = () => { const o = S.jy && S.jy.esc; if (!o || o.st !== 'lead' || mapId() !== 'guandao') return false; const t = jyAt(o.buyer); return mdist(P, { x: t[0], y: t[1] }) <= 2; };
function jyHand() {
  const J = S.jy, o = J.esc; if (!o || o.st !== 'lead' || !jyNearHand()) return false;
  actRing(JY.HAND_MIN, '交接', () => {
    passTime(JY.HAND_MIN, { safe: 1 }); if (S.over || S.arrest || J.esc !== o) return;
    const b = o.buyer, B = RL.BUY[b], ids = o.ids.filter(id => (rlRec(id) || {}).at === 'jy'), n = ids.length;
    for (const id of ids) { const r = rlRec(id); r.at = 'held'; r.until = day() + B.win; r.by = b; r.hd = day(); const e = rlOf('rl_p' + id); if (e) e.rlGone = 1; }
    const pay = o.own === 'self' ? Math.round(n * B.P * (1 - JY.TAU)) - JY.WAGE : jyEscPay(b, n);
    P.gold += pay; if (!o.own) J.ordersDone++; jySupplied(b, n); J.periodN++; S.renlu.desk++;
    const pg = jyPageOf(o.id); if (pg) { pg.st = 'paid'; pg.mine = pay; pg.n = n; }
    J.esc = null; rlSync();
    log(`人交到了${B.at}。門開了又關上。你拿了 ${pay} 兩。`, 'crime');
    jyExpose(o.own ? JY.EXPOSE.own : JY.EXPOSE[b], b); UI.refresh();
  }, { crime: 1 });
  return true;
}
// 放人：押送中任何時候都行。他們扯下麻袋，跟著你回難民棚（renlu.js 的「救下」：破曉賞銀、重善一季兩件）；九幽殿記仇 +20、記一次反水
function jyRelease(why) {
  const J = S.jy, o = J.esc; if (!o) return false;
  for (const id of o.ids) { const r = rlRec(id); if (!r) continue; r.at = 'free'; r.hood = 0; r.rw = 'jy' + o.id; rlDef(r); const e = rlOf('rl_p' + id); if (e) { e.hood = 0; e.rope = null; e.jyEsc = 0; e.jyWait = 0; e._path = null; } }
  if (HEAD && HEAD.kind === 'obj') headClose();
  J.esc = null; J.turned++; if (jyIn()) J.grudge += JY.HUNT.free; else S.evil.host.jy = Math.min(100, (S.evil.host.jy || 0) + (evS().left.jy ? JY.HUNT.free : 0));
  const pg = jyPageOf(o.id); if (pg) pg.st = 'free';
  const first = rlOf('rl_p' + o.ids[0]); if (first) say(first, '「……謝謝、謝謝你！」');
  log(`${why || '你解開繩頭，'}把他們頭上的麻袋一個個扯下來。帶他們回難民棚吧。九幽殿會記下這一筆。`, 'good'); rlSync(); UI.refresh(); return true;
}
function jyLapse(o) {   // 舊版 :358-364：過了期限沒交接，人散了，這一單不算
  for (const id of o.ids) { const r = rlRec(id); if (!r) continue; r.hood = 0; delete r.rw; rlSettle(r, true); const e = rlOf('rl_p' + id); if (e) { e.hood = 0; e.rope = null; e.jyEsc = 0; e.jyWait = 0; } }
  S.jy.esc = null; const pg = jyPageOf(o.id); if (pg) pg.st = 'cut'; log('押送過了期限，名單上的人散了。', 'bad');
}

/* ---------- 牽著人走：跟在你身後一個接一個；你換位置（石階、門）他們跟上；撞到他們就換位 ---------- */
{ const NT0 = npcTurn; npcTurn = function (e) {
  if (e.jyPat) return jyPatTurn(e);
  if (HEAD && HEAD.e === e && HEAD.on && HEAD.on.jy_show) return;   // 攔下盤查的人站著等你回話
  if (e.jyEsc || e.jyWait) { const r = rlRecOf(e); if (r && (r.at === 'jy' || r.at === 'jyw')) return jyFollow(e, r); e.jyEsc = e.jyWait = 0; }
  return NT0(e);
}; }
function jyFollow(e, r) {
  e._skT = S.t; e.st = 'n';
  if (r.at === 'jyw') return;
  const o = S.jy.esc, i = o ? o.ids.indexOf(r.id) : -1; if (i < 0) return;
  const t = i ? rlOf('rl_p' + o.ids[i - 1]) || P : P;
  if (mdist(e, t) > 3 || inYH(e.x, e.y) !== inYH(t.x, t.y) || inQL(e.x, e.y) !== inQL(t.x, t.y)) { if (!rlHop(e, t.x, t.y, true)) jyHopWide(e, t); }
  else if (mdist(e, t) > 1) stepTo(e, t.x, t.y);
}
// 石階外只有一格能站、又被路人佔了時，往外多找兩圈
function jyHopWide(e, t) {
  for (let d = 2; d <= 3; d++) for (let dx = -d; dx <= d; dx++) for (let dy = -d; dy <= d; dy++) {
    const x = t.x + dx, y = t.y + dy; if (Math.abs(dx) + Math.abs(dy) !== d || inYH(x, y) !== inYH(t.x, t.y) || inQL(x, y) !== inQL(t.x, t.y)) continue;
    if (passable(x, y, e) && !entAt(x, y) && !(P.x === x && P.y === y)) return rlHop(e, x, y);
  }
  return false;
}
function jyPatTurn(e) {   // 巡夜的兵：走到你面前看一眼，再走開
  if (S.t > e.jyPat) { S.ents.splice(S.ents.indexOf(e), 1); return; }
  if (!e._seen) { if (mdist(e, P) <= 1) { e._seen = 1; say(e, DEF.jy_pat.lines[0]); e.fx = P.x < e.x ? -1 : 1; } else stepTo(e, P.x, P.y); return; }
  wander(e, e.x + 4, e.y, 3);
}
{ const TM0 = tryMove; tryMove = function (dx, dy, atk) {
  const e = S && !atk && entAt(P.x + dx, P.y + dy);
  if (e && e.jyEsc) { e.x = P.x; e.y = P.y; e._path = null; UI.anim(e, P.x + dx, P.y + dy); }
  return TM0(dx, dy, atk);
}; }
{ const sm0 = stepMins; stepMins = function () { if (jyLead()) P.pace = (P.pace || 0) + 2 / JY.LEAD_PACE - 2; return sm0(); }; }
{ const eg0 = exitGo; exitGo = function (e) { if (jyLead()) { log('押著一串人走不了遠路。先交接，或者放人。', 'bad'); return; } return eg0(e); }; }
// 馬與乘黃車（mount.js、map_guandao.js）：押著人不能上馬、不能搭車
{ const mo0 = mountOn; mountOn = function () { if (jyLead()) { log('押著一串人，騎不了馬。', 'bad'); return false; } return mo0.apply(this, arguments); }; }
{ const cg0 = coachGo; coachGo = function () { if (jyLead()) { log('押著一串人上不了車。先交接，或者放人。', 'bad'); return; } return cg0.apply(this, arguments); }; }
// 換圖（被押走、昏倒被抬走）：人留在原地沒人看，算過期
{ const g0 = gotoMap; gotoMap = function (id, x, y) { if (S && S.jy && S.jy.esc && mapId() === 'guandao' && id !== 'guandao') jyLapse(S.jy.esc); return g0(id, x, y); }; }
{ const rs0 = rlSync; rlSync = function () { rs0(); jySync(); }; }
function jySync() {
  if (!S.jy || mapId() !== 'guandao') return;
  const o = S.jy.esc;
  if (o) o.ids.forEach((id, i) => {
    const r = rlRec(id); if (!r || (r.at !== 'jy' && r.at !== 'jyw')) return;
    let e = rlOf('rl_p' + id); if (!e) { const at = r.at === 'jyw' ? JY.WAIT[i % JY.WAIT.length] : [P.x, P.y]; e = rlSpawn('rl_p' + id, at[0], at[1]); }
    e.hood = 1; e.jyEsc = r.at === 'jy' ? 1 : 0; e.jyWait = r.at === 'jyw' ? 1 : 0; e.rope = r.at === 'jy' ? (i ? 'rl_p' + o.ids[i - 1] : 'P') : null;
  });
  for (let i = S.ents.length - 1; i >= 0; i--) { const e = S.ents[i]; if (e.def === 'jy_px' && (!jyLead() || S.t - (e.jyT || 0) > 120)) { if (HEAD && HEAD.e === e) headClose(); S.ents.splice(i, 1); } }
  if (!rlOf('yh_ql')) rlSpawn('yh_ql', ...JY.QL.keep);
  jyDoorSync();
}
// 被押的人在 renlu.js 的名單裡：押送中、等在牙行的人不收掉（renlu.js rlSync 的 keep 也認 jy、jyw）

/* ---------- 被看見（接 sack.js 的反應：鎮民起疑、差役與兵走過來盤查、城門一定查；邪派不查、商旅裝沒看見） ---------- */
{ const sh0 = sackShowing; sackShowing = function () { const s = sh0(); if ((s && s.kind) || !jyLead()) return s; return { kind: 'lead', mv: null, bags: [], hay: false, lead: 1 }; }; }
const jyLooking = () => { const s = sackShowing(); return !!(s && s.lead); };
// 白虎軍（守關兵）就是買主：送白虎軍的單、或有白虎軍的掩護時不查
const jyBuyerEye = (e) => DEF[e.def].role === '守關兵' && (S.jy.cover || (S.jy.esc && S.jy.esc.buyer === 'bing'));
{ const ss0 = sackSeen; sackSeen = function () {
  if (!jyLooking()) return ss0();
  if (HEAD || PANEL || ACT) return;
  const R = sackSeeR();
  for (const e of S.ents) {
    if (e.dead || e.k !== 'npc' || e.sk || e.jyEsc || e.jyWait || e.jyPat || e.st === 's' || e.follow || isHostile(e) || e.down || childIs(e) || DEF[e.def].rl === 'p') continue;
    if (mdist(e, P) > R || !los(e.x, e.y, P.x, P.y) || (e._skT && S.t - e._skT < SACK.COOL)) continue;
    e._skT = S.t; e.fx = P.x < e.x ? -1 : 1;
    const k = sackKind(e);
    if (k === 'law') { if (jyBuyerEye(e)) { markOn(e, 'none', 1600); say(e, JY_SAY.nod); } else if (!(e._skOK > S.t)) jyChase(e); continue; }
    if (k === 'evil') { markOn(e, 'none', 1600); continue; }
    if (k === 'trader') { markOn(e, 'none', 2000); say(e, JY_SAY.trader); continue; }
    markOn(e, 'sus', 3200); say(e, pick(JY_SAY.folk));
    if (jyBg('rep', JY.REP)) jyShout(e);
  }
}; }
function jyShout(w) {   // 鎮民去報官（照 sackShout：喊人、跑去找差役，差役往這邊來）
  markOn(w, 'warn', 4000); say(w, JY_SAY.rep); UI.emote(w, '！'); log(`${eName(w)}大喊：${JY_SAY.rep}`, 'npc'); UI.stopAuto();
  const g = nearestGuard(P.x, P.y); w._rep = S.t + 120; w._repTo = g ? [g.x, g.y] : null; w._repG = g && g.id; if (w.st === 'n' && !DEF[w.def].brave) { w.st = 'f'; w.anger = 25; }
  if (g) { g._call = [P.x, P.y]; g._callT = S.t + 120; }
}
// shortcut: 押著一串人時，追的人常被牽著的人擋在斜角走不過來；兩格內就算追到（jyCheck 會把他挪到身邊）
{ const c0 = sackChaseTurn; sackChaseTurn = function (e) { if (jyLead() && sackShowing() && S.t - e._skGo <= 60 && !P._away && mdist(e, P) === 2) { e._skGo = 0; sackCheck(e, {}); return true; } return c0(e); }; }
function jyChase(e) { e._skGo = S.t; markOn(e, 'warn', 4000); say(e, JY_SAY.law); UI.stopAuto(); log(`${eName(e)}盯著你身後那串人：${JY_SAY.law}`, 'npc'); }
// 盤查：sack.js 的 sackCheck（城門、走過來的差役與兵）押著人時換成這一套
Object.assign(HB, { jy_show: ['jy_hood', '讓他看'], jy_talk: ['ui_talk', '說是長工'], jy_bribe: ['ui_coin', '塞錢'], jy_free: ['a_retreat', '放人'], jy_fight: ['a_attack', '動手'] });
{ const sc0 = sackCheck; sackCheck = function (g, o) { if (!jyLooking()) return sc0(g, o); jyCheck(g, o || {}); }; }
const jyTalkP = (o) => (o.sure ? 0 : clamp(talkP(CHARGE.traffick.wang, true), 0, 0.95));
function jyCheck(g, o) {
  closePanel(); UI.stopAuto(); g._lost = S.t + 6; g.fx = P.x < g.x ? -1 : 1; g._skGo = 0;
  if (mdist(g, P) > 1) { const sp = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1], [2, 0], [-2, 0], [0, 2], [0, -2]].map(([dx, dy]) => [P.x + dx, P.y + dy]).filter(([x, y]) => passable(x, y, g) && !entAt(x, y)).sort((a, b) => mdist({ x: a[0], y: a[1] }, g) - mdist({ x: b[0], y: b[1] }, g))[0]; if (sp) { g.x = sp[0]; g.y = sp[1]; g._path = null; } }
  markOn(g, 'warn', 4000);
  const line = o.gate ? '「站住！牽著的人，頭套掀開。」' : JY_SAY.law, tp = jyTalkP(o), bn = sackBribeN(), greedy = temperKey(DEF[g.def]) === 'stingy';
  log(`${eName(g)}攔住你：${line}`, 'npc'); for (const q of SAYS.slice()) if (q.at === g) sayDrop(q);
  const open = () => headOpen({ kind: 'ent', e: g, atk: 0, sub: 0, line,
    rows() {
      const r = [{ act: 'jy_show', label: '讓他看', extra: '掀開頭套＝販人・當場拿人', cls: 'crime' }];
      if (!o.sure) r.push({ act: 'jy_talk', label: '說是長工', extra: `雇去關外做活的・成功率 ${Math.round(tp * 100)}%`, dis: !tp });
      if (!o.gate) r.push({ act: 'jy_bribe', label: `塞錢 ${bn} 兩`, extra: greedy ? '他看起來貪' : '他看起來不收', cls: 'crime', dis: P.gold < bn });
      r.push({ act: 'jy_free', label: '放人', extra: '當著他的面解開繩子・不算你的罪' }, { act: 'jy_fight', label: this.atk ? '確定動手？再按一次' : '動手', extra: '拒捕', cls: 'danger' });
      return [r];
    },
    on: {
      jy_show() { headClose(); jyFound(g); },
      jy_talk() { gainProf('shuo', 8, 20); if (jyRoll('talk', tp)) { headClose(); g._skOK = S.t + 1440; say(g, '「……做活的？快走，別在這兒晃。」'); log('你說是雇去關外做活的長工，對方擺擺手讓你過了。', 'crime'); } else { log('對方不信，伸手去掀頭套。', 'bad'); if (DEF[g.def].guard) addW('obstruct'); headClose(); jyFound(g); } },
      jy_bribe() {
        if (P.gold < bn) return; P.gold -= bn;
        if (greedy && jyRoll('bribe', LAW.CHECK.bribeP)) { headClose(); g._skOK = S.t + 1440; g.gold += bn; say(g, '「我什麼也沒看見。」'); log(`你塞了 ${bn} 兩。對方收下，別過頭去。`, 'crime'); lawDeed('extort', false); }
        else { headClose(); P.gold += bn; log('「你當我是什麼人？」錢被扔回地上，對方伸手去掀頭套。', 'bad'); if (DEF[g.def].guard) addW('obstruct'); jyFound(g); }
      },
      jy_free() { headClose(); jyRelease('你當著他的面解開繩頭，'); g._skOK = S.t + 1440; say(g, '「……人我看著他們回去。你，滾。」'); },
      jy_fight() { if (!this.atk) { this.atk = 1; return; } headClose(); if (DEF[g.def].guard) resist(g); else provoke(g); }
    } });
  if (window.ACT_FAST) open(); else setTimeout(() => { if (!S.over && !PANEL) open(); }, 700);
}
// 搜出：人放回難民棚；販人罪（重罪）；兵、差役當場拿人；被抓的後果
{ const sf0 = sackFound; sackFound = function (g) { if (!jyLooking()) return sf0(g); jyFound(g); }; }
function jyFound(g) {
  const J = S.jy, o = J.esc; if (!o) return;
  for (const id of o.ids) { const r = rlRec(id); if (!r) continue; r.hood = 0; delete r.rw; rlSettle(r, false); const e = rlOf('rl_p' + id); if (e) { e.hood = 0; e.rope = null; e.jyEsc = 0; e.jyWait = 0; e._path = null; } }
  J.esc = null; const pg = jyPageOf(o.id); if (pg) pg.st = 'cut';
  log(`${eName(g)}掀開頭套：底下是難民棚的人。`, 'bad'); say(g, DEF[g.def].guard ? '「販人！人贓俱獲，跟我走！」' : '「販人的！我這就去報官！」');
  addW('traffick'); S.stats.caught++; jyCaught(); rlSync();
  if (DEF[g.def].guard) return lawArrest({});
  UI.refresh();
}
// 另一面：破曉的兵在後巷附近攔押送（帶出後 20 分鐘，機率 JY.CUT；第二版新定）
function jyCutStep() {
  const J = S.jy; if (!J.cutAt || S.t < J.cutAt) return; J.cutAt = 0;
  if (!jyLead() || mapId() !== 'guandao' || inYH(P.x, P.y) || inQL(P.x, P.y)) return;
  const at = RL.RAIDAT.filter(([x, y]) => mdist(P, { x, y }) >= 3).sort((a, c) => mdist(P, { x: a[0], y: a[1] }) - mdist(P, { x: c[0], y: c[1] }))[0] || [P.x, P.y - 3];   // 後巷兩頭
  const e = mkNpc(DEF.jy_px); e.id = 'jy_px' + S.t; e.jyT = S.t; placeNear(e, at[0], at[1]);
  S.ents.push(e); jyChase(e); log('巷口轉出一個破曉的兵，手按在刀上朝你走過來。', 'bad');
}

/* ---------- 掌帳（舊版 keep :367-391）：帳上世界湊好的單，議價、抽一成；一天 3 單 ---------- */
const jyHaggleP = () => { const H = JY.LEDGER; return clamp(H.a + H.kKou * (attrVal('kou') - 10) + H.kShuo * profLv('shuo'), H.lo, H.hi); };
const jyKeepLeft = () => { const J = S.jy; if (!J.keep || J.keep.d !== day()) J.keep = { d: day(), n: 0 }; return JY.PENDING[3] - J.keep.n; };
const jyKeepable = () => { const o = S.renlu.o; return o && o.st === 'gather' && !o.kept && o.ids.every(id => jyAdult(rlRec(id))) && !S.jy.routeCut[o.buyer] ? o : null; };
function jyKeep(done) {
  const J = S.jy, o = jyKeepable(); if (!o || jyTier() < 3 || jyKeepLeft() <= 0) return false;
  actRing(JY.LEDGER.h * 60, '掌帳', () => {
    passTime(JY.LEDGER.h * 60, { safe: 1 }); if (S.over || S.arrest || o.kept) return;
    const n = o.n, up = jyRoll('haggle', jyHaggleP()), p = Math.round(RL.BUY[o.buyer].P * (1 + (up ? 1 : -1) * JY.LEDGER.haggle)), pay = Math.round(JY.LEDGER.cut * n * p);
    P.gold += pay; o.kept = 1; J.keep.n++; J.ledgerHeld = 1; J.periodN++; S.renlu.sold = (S.renlu.sold || 0) + n;
    jyCrime('renlu_order'); if (J.prio && J.prio.oid === o.id) J.prio = null;
    jyPage({ oid: 'w' + o.id, kind: 'keep', buyer: o.buyer, n, P: p, mine: pay });
    log(up ? `你把價抬到每人 ${p} 兩，對方咬咬牙認了。抽一成，${pay} 兩。` : `對方壓價，每人只肯出 ${p} 兩。抽一成，${pay} 兩。`, 'crime');
    jyExpose(JY.EXPOSE.ledger, o.buyer); if (done) done(up, p, pay);
  }, { crime: 1 });
  return true;
}

/* ---------- 分櫃（舊版 own :394-433）：自己開單，一天一單；自己押（淨 F × 0.85 − 24）或雇人押（隔天結帳） ---------- */
function jyOwnWhy(b) { const J = S.jy; return jyTier() < 4 ? '分櫃才能開單' : J.ownDay === day() ? '今天開過一單了' : J.routeCut[b] ? '這條線斷了' : J.esc && b ? '手上還押著一單' : jyPool() < 1 ? '人手池空了' : ''; }
function jyOwn(b, how) {
  const J = S.jy; jyPool(); if (jyOwnWhy(how === 'hire' ? null : b) || J.routeCut[b]) return false;
  const N = JY.BUY[b].n, n = N[0] + Math.floor(rnd() * (N[1] - N[0] + 1));
  J.ownDay = day();
  if (how === 'self') {
    const ids = jyFill(n, 'jyw'); if (!ids.length) return false;
    J.esc = { id: 'e' + (++J.seq), buyer: b, ids, due: day() + JY.DUE, own: 'self', st: 'wait' };
    jyPage({ oid: J.esc.id, kind: 'own', buyer: b, n: ids.length, P: RL.BUY[b].P, mine: 0, st: 'wait' }); rlSync();
    log(`你自己開了一單：${JY_KEY[b]}，${ids.length} 人。自己押。`, 'crime'); return true;
  }
  const ids = jyFill(n, 'jyh'); if (!ids.length) return false;
  const id = 'h' + (++J.seq); J.hire.push({ id, buyer: b, ids, d: day() });
  jyCrime('renlu_order'); jyPage({ oid: id, kind: 'own', buyer: b, n: ids.length, P: RL.BUY[b].P, mine: 0, st: 'move' });
  log(`你開了一單：${JY_KEY[b]}，${ids.length} 人，雇牙行的打手押。明天結帳。`, 'crime'); return true;
}
function jyHireSettle() {   // 舊版 settleHire :414-433
  const J = S.jy;
  for (const h of J.hire.slice()) {
    if (day() <= h.d) continue;
    J.hire = J.hire.filter(x => x !== h);
    const b = h.buyer, B = RL.BUY[b], ids = h.ids.filter(id => (rlRec(id) || {}).at === 'jyh'), n = ids.length, pg = jyPageOf(h.id);
    if (!n) { if (pg) pg.st = 'cut'; continue; }
    for (const id of ids) Object.assign(rlRec(id), { at: 'held', until: day() + B.win, by: b, hd: day() });
    const pay = Math.round(n * B.P * (1 - JY.TAU)) - jyEscPay(b, n) - JY.WAGE;
    P.gold += pay; jySupplied(b, n); J.periodN++; if (pg) { pg.st = 'paid'; pg.mine = pay; }
    log(`雇的人把單押到了${B.at}。帳結了，你拿 ${pay} 兩。`, 'crime'); jyExpose(JY.EXPOSE.own, b);
  }
}

/* ---------- 自帶單（舊版 selfIn :437-455）：押手以上把背上麻布袋裡的人放進帳本（契價 × 0.6，算 0.2 單；分櫃 × 0.85） ---------- */
function jySelfIn(b) {
  const J = S.jy, x = sackBack(); if (!x || jyTier() < 2 || !inYH(P.x, P.y) || !RL.BUY[b] || !sackAdult(x.def)) return false;
  const t4 = jyTier() >= 4, pay = Math.round(RL.BUY[b].P * (t4 ? JY.SELF.own : JY.SELF.price));
  sackHome(x, 'sold'); P.gold += pay; S.renlu.sold = (S.renlu.sold || 0) + 1; if (!t4) J.ordersDone += JY.SELF.share;
  jyEnter(); jyCrime('renlu_order'); jyPage({ oid: 's' + x.id, kind: 'self', buyer: b, n: 1, P: RL.BUY[b].P, mine: pay });
  log(`領班在帳上添了一行：${JY_KEY[b]}，一人。你拿 ${pay} 兩。`, 'crime'); endTurn(); return true;
}

/* ---------- 升階、退線、斷線、認罪（舊版 upLack :187-194、backLack/cut/confess :458-480） ---------- */
function jyUpLack(t) {
  const J = S.jy, rk = jyIn() ? evS().rank : -1, k = kTier(P.karma), out = [];
  if (t === 1) { if (rk < 0) out.push('入九幽殿'); if (!['bad', 'xiong'].includes(k)) out.push('善惡惡名以下'); }
  if (t === 2) { if (!(rk >= 1 || (rk >= 0 && J.shifts >= JY.SHIFT.up))) out.push(`獄使／把風 ${J.shifts}/${JY.SHIFT.up} 班`); if (!['bad', 'xiong'].includes(k)) out.push('善惡惡名以下'); }
  if (t === 3) { if (rk < 1) out.push('獄使'); if (k !== 'xiong') out.push('兇名'); if (J.ordersDone < JY.UP.orders) out.push(`押送 ${Math.floor(J.ordersDone * 10) / 10}/${JY.UP.orders} 單`); }
  if (t === 4) { if (rk < 2) out.push('獄將'); if (k !== 'xiong') out.push('兇名'); if (J.periodsOk < JY.UP.periods) out.push(`帳期 ${J.periodsOk}/${JY.UP.periods}`); if (J.swallow) out.push('吞過帳'); }
  return out;
}
function jyUp() {
  const t = jyTier() + 1; if (t > 4 || jyUpLack(t).length) return false;
  S.renlu.tier = t; const J = S.jy; if (t >= 3) J.ledgerHeld = 1; if (t === 3 && J.period < 0) J.period = day();
  if (typeof facBanner === 'function') facBanner(`人路・${JY_TIER[t]}`);
  log(t === 1 ? '領班把你的名字寫上帳本的最後一頁：入了線。' : `你成了人路的${JY_TIER[t]}。`, 'crime'); UI.refresh(); return true;
}
function jyBackLack() {
  const J = S.jy, t = jyTier(), out = [], cut = Object.keys(JY.BUY).filter(b => J.routeCut[b]).length;
  if (!J.turned) out.push('放過一次人或把風時不出聲'); if (!J.confessed) out.push('去鴉巢或募兵處說清楚'); if (jyIn()) out.push('脫離九幽殿');
  if (t >= 3 && J.ledgerHeld) out.push('帳本還在你手上（說清楚或端窩時交出去）'); if (t >= 3 && !cut) out.push('斷一條線'); if (t >= 4 && cut < 4) out.push('四條線都斷');
  return out;
}
function jyBack() { if (jyTier() < 1 || jyBackLack().length) return false; S.renlu.tier = 0; S.jy.ledgerHeld = 0; S.jy.cover = 0; log('你把帳本上自己那一頁撕了扔進火盆。從今天起，人路沒有你這個人。', 'good'); UI.refresh(); return true; }
function jyCut(b) { if (jyTier() < 3 || S.jy.routeCut[b]) return false; S.jy.routeCut[b] = 1; log(`你不再接${JY_KEY[b]}的單。`, 'good'); return true; }
function jyTear() {   // 帳本撕一頁：自己經手的單一樣能拿去揭發
  const pg = S.jy.book.find(g => !g.torn && g.st === 'paid'); if (!pg || jyTier() < 1) return false;
  pg.torn = 1; addItem('ledger_page', 1); log('你趁領班不注意，從帳本上撕了一頁塞進懷裡。', 'crime'); return true;
}
Object.assign(HB, { jy_conf: ['scroll', '說清楚'] });
{ const to0 = talkOpts; talkOpts = function (e, sub, atk) {
  const o = to0(e, sub, atk); if (sub || e.k !== 'npc' || e.st === 's' || !S.jy) return o;
  if (EVD.CONFESS_AT.includes(e.def) && jyTier() >= 1 && !S.jy.confessed) o.push({ act: 'jy_conf', label: '說清楚人路的事', extra: '帳本交出去・1 小時' + (jyIn() ? `・九幽殿記仇 +${JY.HUNT.confess}` : '') });
  return o;
}; }
function jyConfess(e) {
  actRing(60, '說清楚', () => {
    passTime(60, { safe: 1 }); const J = S.jy; if (S.over || J.confessed) return;
    J.confessed = 1; J.ledgerHeld = 0; if (jyIn()) J.grudge += JY.HUNT.confess;
    log(`你把替牙行辦過的事、帳本上的單一五一十說了。${eName(e)}記下來：「回頭就好。」`, 'good'); say(e, '「回頭就好。」'); UI.refresh();
  });
}

/* ---------- 頭上的按鈕：寄魂鋪的老婦（入殿）、牙行領班（帳本、帶出、自帶單）、等著的人（帶出）、九尾樓掌櫃 ---------- */
Object.assign(HB, { jy_join: ['jy_seal', '入殿'], jy_oath: ['dogtag', '投名狀'], jy_omat: ['bone_relic', '交材料'], jy_mat: ['bone_relic', '交材料'], jy_rank: ['ui_rep', '升階'], jy_quit: ['a_retreat', '脫離'],
  jy_book: ['jy_book', '帳本'], jy_out: ['jy_hood', '帶出'], jy_redeem: ['ui_coin', '贖身'], jy_stay: ['ui_fat', '留宿'], jy_hand: ['jy_hood', '交接'] });
{ const to0 = talkOpts; talkOpts = function (e, sub, atk) {
  const o = to0(e, sub, atk); if (sub || e.k !== 'npc' || e.st === 's' || !S.jy) return o;
  const E = evS(), J = S.jy, add = [], d = DEF[e.def];
  if (e.def === 'jh_po') {
    if (jyIn()) {
      add.push({ act: 'jy_mat', label: '交邪物材料', extra: `一份＝神骨碎片 1、血苔 3・門功 +${JY.MAT_REP}・交過 ${J.mats} 份`, dis: !jyMatOk() });
      const n = evNext(); if (n) add.push({ act: 'jy_rank', label: `升為${evRankName('jy', E.rank + 1)}`, extra: n.map(x => (x.ok ? '✓' : '✗') + x.t).join('・') + (E.rank === 0 ? `・烙契印、通邪 +${JY.FORMAL_W}` : ''), dis: !n.every(x => x.ok) });
      add.push({ act: 'jy_quit', label: '脫離', extra: `契債人追殺（敵意 ${EVIL.jy.hunt.start}${J.grudge ? '+' + J.grudge : ''}）`, cls: 'danger' });
    } else if (E.oath && E.oath.id === 'jy') {
      add.push({ act: 'jy_oath', label: '交軍牌', extra: `帶遺屬記號的軍牌 ${jyTags()}/${JY.OATH_TAGS}`, dis: jyTags() < JY.OATH_TAGS }, { act: 'jy_omat', label: '交一份材料', extra: '神骨碎片 1、血苔 3', dis: !jyMatOk() });
    } else if (!E.in && !E.left.jy && !E.oath && ['bad', 'xiong'].includes(kTier(P.karma))) add.push({ act: 'jy_join', label: '入殿', extra: `投名狀：${EVIL.jy.oath.label}・${EVIL.jy.oath.days} 天`, cls: 'crime' });
  }
  if (e.def === 'yh_ban' && (jyIn() || jyTier() >= 1)) {
    add.push({ act: 'jy_book', label: '帳本', extra: jyTier() ? `人路・${JY_TIER[jyTier()]}` : '入線' });
    if (J.esc && J.esc.st === 'wait') add.push({ act: 'jy_out', label: '帶出', extra: `${J.esc.ids.length} 人・${JY.OUT_MIN} 分`, cls: 'crime' });
  }
  if (e.jyWait && J.esc && J.esc.st === 'wait') add.push({ act: 'jy_out', label: '帶出', extra: `${J.esc.ids.length} 人・${JY.OUT_MIN} 分`, cls: 'crime' });
  if (e.def === 'yh_ql') {
    if (J.esc && J.esc.st === 'lead' && J.esc.buyer === 'qinglou') add.push({ act: 'jy_hand', label: '交接', extra: `${J.esc.ids.length} 人・${JY.HAND_MIN} 分`, cls: 'crime' });
    add.push({ act: 'jy_redeem', label: '贖身', extra: `名冊 ${jyRoster().length} 人・${JY.RANSOM[0]}／${JY.RANSOM[1]} 兩` });
    add.push({ act: 'jy_stay', label: '留宿', extra: isNight() ? `${jyStayCost()} 兩・睡到五更・醒來 ${JY.LOU.h} 小時不容易累` : '入夜才有房', dis: !isNight() || P.gold < jyStayCost() });
  }
  if (add.length) { const i = o.findIndex(x => x.act === 'gift' || x.act === 'crime'); o.splice(i < 0 ? o.length : i, 0, ...add); }
  return o;
}; }
const JY_ON = {
  jy_join() { evOath('jy'); this.line = `「${JY.OATH_TAGS} 塊帶遺屬記號的軍牌。或者一份材料。${EVIL.jy.oath.days} 天。」`; },
  jy_oath() { this.line = jyOathGive('tag'); UI.refresh(); }, jy_omat() { this.line = jyOathGive('mat'); UI.refresh(); },
  jy_mat() { this.line = jyMatGive(); UI.refresh(); },
  jy_rank() { if (evPromote()) this.line = `「從今天起，你是九幽殿的${evRankName('jy')}。」`; },
  jy_quit(e) { if (!this.q) { this.q = 1; this.line = '「想清楚了？契上有你的名字。」（再按一次）'; return; } evLeave(false); headClose(); say(e, '「契債，總要還的。」'); },
  jy_book() { jyBook(); }, jy_out() { jyOut(); },
  jy_hand() { headClose(); jyHand(); },
  jy_redeem() { jyRedeemPanel(); }, jy_stay() { if (jyStay()) headClose(); else this.line = lastLog(); },
  jy_conf(e) { jyConfess(e); }
};
{ const ip0 = interactPanel; interactPanel = function (e, line) {
  ip0(e, line); if (!HEAD || HEAD.e !== e || !HEAD.on) return;
  for (const k in JY_ON) HEAD.on[k] = function () { JY_ON[k].call(this, e); };
}; }
// 撞押著的人：換位（不開選單）；F 或點狀態牌開押送的選單
{ const ui0 = UI.interact; UI.interact = (e) => { if (e && e.jyEsc) return jyLeadMenu(); return ui0(e); }; }
function jyLeadMenu() {
  const o = S.jy.esc; if (!o) return;
  const near = jyNearHand(), opts = [];
  if (o.buyer !== 'qinglou') opts.push({ label: near ? `交接・${JY.HAND_MIN} 分` : `交接（到${RL.BUY[o.buyer].at}）`, cls: 'crime', dis: !near, fn: () => jyHand() });
  else opts.push({ label: '交接（找九尾樓的掌櫃）', dis: true });
  opts.push({ label: '放人', fn: () => jyRelease() });
  headOpen({ kind: 'obj', at: [P.x, P.y], title: `押著 ${o.ids.length} 人・${JY_KEY[o.buyer]}`, text: `第 ${o.due} 天前交到${RL.BUY[o.buyer].at}。`, opts });
}
{ const ik0 = interactKey; interactKey = function () {
  if (canAct() && S.jy && !DIRS.some(d => touchable(d, 1))) {
    if (jyLead()) return jyLeadMenu();
    const sp = jySpotHere(); if (sp && jyTier() >= 1) { const w = jyShiftWhy(); return headOpen({ kind: 'obj', at: [P.x, P.y], title: `把風・${sp.n}`, text: w || `站 ${JY.SHIFT.h} 小時，看見人就打暗號。`, opts: [{ label: `把風・${JY.SHIFT.h} 小時・${JY.SHIFT.pay} 兩`, cls: 'crime', dis: !!w, fn: () => jyShift() }] }); }
  }
  return ik0();
}; }

/* ---------- 帳本面板（牙行領班）：一格一格的單，點了就接 ---------- */
const jyCard = (act, arg, ic, b, t, o) => `<button class="jyc${o && o.on ? ' on' : ''}" type="button" data-act="${act}"${arg !== undefined ? ` data-arg="${arg}"` : ''}${o && o.dis ? ' disabled' : ''}${o && o.tip ? tipAt(o.tip) : ''}><img src="${icoURL(ic)}" alt=""><div><b>${b}</b><span>${t}</span></div></button>`;
function jyBook() {
  closePanel(); headClose();
  openPanel({ msg: '',
    render() {
      const J = S.jy, t = jyTier(), here = inYH(P.x, P.y), ks = Object.keys(JY.BUY);
      let h = `<p class="jyt">${t ? `人路・<b>${JY_TIER[t]}</b>` : '還沒入線'}・押過 ${Math.floor(J.ordersDone * 10) / 10} 單・帳期 ${J.periodsOk}・人手池 ${jyPool()}${J.cover ? '・白虎軍睜一眼閉一眼' : ''}${this.msg ? `　<b>${esc(this.msg)}</b>` : ''}</p>`;
      h += '<h4>人路</h4><div class="jyg">';
      for (let i = 1; i <= 4; i++) { const lack = i === t + 1 ? jyUpLack(i) : null; h += jyCard('up', i, ['jy_watch', 'jy_hood', 'jy_book', 'jy_seal'][i - 1], JY_TIER[i], i <= t ? '✓' : lack ? (lack.length ? '✗ ' + lack.join('・') : (i === 1 ? '入線' : '升上去')) : '', { on: i === t, dis: !(lack && !lack.length) }); }
      h += '</div>';
      if (t >= 2) {
        h += '<h4>押手單</h4><div class="jyg">';
        jyPend().forEach((q, i) => { h += jyCard('take', i, 'jyb_' + q.buyer, `${JY_KEY[q.buyer]}・${q.n} 人`, q.took ? '接過了' : `${jyEscPay(q.buyer, q.n)} 兩・${JY.DUE} 天內`, { dis: q.took || !!J.esc || jyPool() < 1 || !here }); });
        if (J.esc) h += jyCard('noop', undefined, 'jy_hood', `手上：${JY_KEY[J.esc.buyer]}`, `${J.esc.ids.length} 人・${J.esc.st === 'wait' ? '等著帶出' : '押送中'}`, { dis: true });
        h += '</div>';
        const x = sackBack();
        if (x && sackAdult(x.def)) { h += '<h4>自帶單・背上的人</h4><div class="jyg">'; for (const b of ks) h += jyCard('self', b, 'jyb_' + b, JY_KEY[b], `${Math.round(RL.BUY[b].P * (t >= 4 ? JY.SELF.own : JY.SELF.price))} 兩`, { dis: !here }); h += '</div>'; }
      }
      if (t >= 3) {
        const o = jyKeepable(), left = jyKeepLeft();
        h += `<h4>掌帳・今天還能接 ${left} 單・議價 ${Math.round(jyHaggleP() * 100)}%</h4><div class="jyg">`;
        h += o ? jyCard('keep', undefined, 'jyb_' + o.buyer, `${JY_KEY[o.buyer]}・${o.n} 人`, `抽一成 ≈ ${Math.round(JY.LEDGER.cut * o.n * RL.BUY[o.buyer].P)} 兩・${JY.LEDGER.h} 小時`, { dis: left <= 0 || !here }) : jyCard('noop', undefined, 'jy_book', '帳上沒有湊人中的單', '', { dis: true });
        h += '</div><h4>斷線</h4><div class="jyg">';
        for (const b of ks) h += jyCard('cut', b, 'jyb_' + b, JY_KEY[b], J.routeCut[b] ? '斷了' : '不再接這條線', { dis: !!J.routeCut[b] });
        h += '</div>';
      }
      if (t >= 4) { h += `<h4>分櫃・自己開單（一天一單）</h4><div class="jyg">`; for (const b of ks) { const w = jyOwnWhy(b); h += jyCard('own', b + ':self', 'jyb_' + b, `${JY_KEY[b]}・自己押`, w || `淨 ≈ 契價 × ${1 - JY.TAU} − ${JY.WAGE}`, { dis: !!w || !here }) + jyCard('own', b + ':hire', 'jyb_' + b, `${JY_KEY[b]}・雇人押`, jyOwnWhy(null) || '隔天結帳', { dis: !!jyOwnWhy(null) || !!J.routeCut[b] || J.ownDay === day() || !here }); } h += '</div>'; }
      if (t >= 1) {
        const bl = jyBackLack();
        h += '<h4>回頭</h4><div class="jyg">' + jyCard('back', undefined, 'a_retreat', '退線', bl.length ? '✗ ' + bl.join('・') : '可以退了', { dis: !!bl.length }) + jyCard('tear', undefined, 'scroll', '撕一頁帳', '拿去揭發', { dis: !J.book.some(g => !g.torn && g.st === 'paid') }) + '</div>';
      }
      if (J.book.length) h += '<h4>帳</h4><div class="jyrow">' + J.book.slice(-12).reverse().map(g => `<i class="${g.st}">第${g.d}天 ${JY_KEY[g.buyer]} ${g.n}人 ${g.mine ? g.mine + '兩' : { wait: '等', move: '押', free: '放了', cut: '散了' }[g.st] || ''}</i>`).join('') + '</div>';
      return { title: '帳本', cls: 'wide jyb', body: h };
    },
    on: {
      up(i) { if (+i === jyTier() + 1 && jyUp()) this.msg = `${JY_TIER[jyTier()]}`; renderPanel(); },
      take(i) { if (jyTake(+i)) { closePanel(); } else { this.msg = '接不了'; renderPanel(); } },
      self(b) { if (jySelfIn(b)) this.msg = '記上了'; renderPanel(); },
      keep() { if (!jyKeep((up, p, pay) => { this.msg = `${up ? '抬價' : '被壓價'}：每人 ${p} 兩，抽 ${pay} 兩`; if (PANEL === this) renderPanel(); else { openPanel(this); } })) { this.msg = '接不了'; renderPanel(); } },
      cut(b) { jyCut(b); renderPanel(); }, own(a) { const [b, how] = a.split(':'); if (jyOwn(b, how)) closePanel(); else { this.msg = '開不了'; renderPanel(); } },
      back() { if (jyBack()) closePanel(); else renderPanel(); }, tear() { jyTear(); renderPanel(); }, noop() {}
    } });
}

/* ---------- 九尾樓（舊版 :500-547）：打聽、贖身、交接、留宿 ---------- */
const jyRoster = () => S.renlu.ppl.filter(r => r.at === 'held' && r.by === 'qinglou' && jyAdult(r));
const jyRedeemCost = (r) => (day() - (r.hd || day()) < JY.RANSOM_DAY ? JY.RANSOM[0] : JY.RANSOM[1]);
function jyRedeem(id) {
  const r = jyRoster().find(x => x.id === id); if (!r) return false; const c = jyRedeemCost(r); if (P.gold < c) return false;
  P.gold -= c; r.hood = 0; r.rw = 'ql' + r.id; rlSettle(r, true); log(`你付了 ${c} 兩。掌櫃在名冊上劃掉一行：${r.n}從後門出去，自己回了${r.at === 'camp' ? '難民棚' : '家'}。`, 'good'); UI.refresh(); return true;
}
function jyRedeemPanel() {
  closePanel(); headClose();
  openPanel({
    render() {
      const L = jyRoster(), h = L.length ? `<div class="jyg">${L.map(r => jyCard('rd', r.id, 'jy_hood', r.n, `${jyRedeemCost(r)} 兩・第 ${r.hd} 天到的`, { dis: P.gold < jyRedeemCost(r) })).join('')}</div>` : '<p class="jyt">名冊上沒有人。</p>';
      return { title: '九尾樓・名冊', cls: 'wide jyb', body: `<p class="jyt">贖身：到樓裡 ${JY.RANSOM_DAY} 天內 ${JY.RANSOM[0]} 兩、之後 ${JY.RANSOM[1]} 兩。贖出來的人自己回難民棚。身上 ${P.gold} 兩。</p>${h}` };
    },
    on: { rd(id) { jyRedeem(+id); renderPanel(); } } });
}
const jyStayCost = () => lodgeCost(JY.LOU.stay);
function jyStay() {   // 舊版 stay :528-539：就是一間貴的客房（不選人）
  const c = jyStayCost(); if (!isNight()) return !!log('入夜才有房。'); if (P.gold < c) return !!log('銀兩不夠。', 'bad') && false;
  P.gold -= c; let mins = ((24 + JY.LOU.wake - hour()) % 24) * 60 - (S.t % 60); if (mins <= 0) mins += 1440;
  log(`你付了 ${c} 兩，掌櫃領你上樓。一間乾淨的客房，門一關，什麼聲音都沒有。`);
  const lamp = lampSleep(); P._away = 1; passTime(mins, { sleep: 1, safe: 1 }); P._away = 0; lampWake(lamp);
  const fed = P.sat > 0; if (fed) P.hp = maxHp(); P.fat = 0; restQi('bed', 1); unstick();
  S.jy.qlBuff = S.t + JY.LOU.h * 60; log(`五更醒來，渾身舒坦。之後 ${JY.LOU.h} 小時不容易累。`, 'good'); save(); UI.refresh(); return true;
}
{ const tb0 = tickBody; tickBody = function (o) { if (S && S.jy && S.jy.qlBuff > S.t && !o.sleep) o = Object.assign({}, o, { fat: (o.fat !== undefined ? o.fat : 2) * JY.LOU.fat }); return tb0(o); }; }

/* ---------- 每一步、每天 ---------- */
{ const M0 = mapTick; mapTick = function (o) { M0(o); if (S && !S.over && S.renlu) jyStep(); }; }
function jyStep() {
  const J = jyS(), R = S.renlu;
  if (J.dd !== day() && hour() >= 6) { J.dd = day(); jyDaily(); }
  if (J.esc && J.esc.st === 'lead') jyCutStep();
  if (R.pages >= 3 && !J.exposed && jyTier() >= 1) { J.exposed = 1; J.cover = 0; if (!(lawSt().w > 0)) addW('traffick'); jyCaught(); }   // 舊版 cutLoose :235-242
  if (R.raidDone && !J.raided) { J.raided = 1; if (jyTier() >= 3) { J.ledgerHeld = 0; J.cover = 0; } }
}
function jyDaily() {   // 舊版 :483-498
  const J = S.jy, d = day();
  if (J.esc && d > J.esc.due) jyLapse(J.esc);
  jyHireSettle();
  if (jyTier() >= 3 && J.period >= 0 && d - J.period >= JY.UP.period) { if (J.periodN > 0 && !J.swallow) J.periodsOk++; J.period = d; J.periodN = 0; }
  if (jyTier() >= 4) {
    if (J.prio && J.prio.d < d) { J.grudge += JY.HUNT.priority; log(`牙行當家派的優先單你沒接。九幽殿記了一筆（+${JY.HUNT.priority}）。`, 'bad'); J.prio = null; }
    const o = S.renlu.o; if (o && o.st === 'gather' && !o.kept && !J.prio) J.prio = { d, oid: o.id };
  }
}
{ const ng0 = newGame; newGame = function () { ng0(); jyS(); }; }
{ const l0 = loadState; loadState = function (o) { const r = l0(o); if (r && S) { jyS(); if (S.renlu) rlSync(); } return r; }; }
// 交接、押送的人到了九尾樓：記下到樓那天（贖身價看這個）
{ const h0 = rlHand; rlHand = function (o) { h0(o); for (const id of o.cap) { const r = rlRec(id); if (r && r.at === 'held' && !r.hd) r.hd = day(); } }; }

/* ---------- 狀態牌、說明 ---------- */
{ const ct0 = campTags; campTags = function () {
  let s = ct0(); if (!S || !S.jy) return s;
  const o = S.jy.esc;
  if (o && o.st === 'lead') s += `<span class="tag" style="color:#e8a070;cursor:pointer" data-jy="1"${tipAt('jy:lead')}>押著人 ${o.ids.length}${jyNearHand() ? '・到了' : ''}</span>`;
  else if (o) s += `<span class="tag" style="color:#e8a070"${tipAt('jy:wait')}>牙行等著帶出 ${o.ids.length}</span>`;
  if (!o && jyTier() >= 1 && jySpotHere()) s += `<span class="tag" style="color:#c8b8a0"${tipAt('jy:spot')}>把風點${isNight() ? '' : '・入夜'}</span>`;
  if (S.jy.qlBuff > S.t) s += `<span class="tag" style="color:#ffb070"${tipAt('jy:buff')}>舒坦</span>`;
  return s;
}; }
{ const ST0 = stirTags; stirTags = function () { const r = ST0(); return r + (jyTier() ? `<span class="tag evil"${tipAt('jy:tier')}>人路・${JY_TIER[jyTier()]}</span>` : ''); }; }
TIPS.jy = (w) => {
  const J = S.jy, o = J && J.esc;
  if (w === 'lead' && o) return { t: `押著 ${o.ids.length} 人・${JY_KEY[o.buyer]}`, what: '蒙著頭、一條繩牽著。販人是重罪。',
    now: `腳程 ×${JY.LEAD_PACE}，走不了遠路。鎮民看見會起疑、去報官；差役與兵走過來盤查，城門一定查。${o.buyer === 'bing' || J.cover ? '守關兵（白虎軍）不查。' : ''}`,
    left: `第 ${o.due} 天前交到${RL.BUY[o.buyer].at}，過期人就散了。`, fix: '按 F 或點這個牌子：到了交接點交接；隨時可以放人。' };
  if (w === 'wait' && o) return { t: '牙行等著帶出', what: `${o.ids.length} 個蒙著頭的人等在牙行。`, fix: '撞他們或領班按「帶出」（1 小時）。' };
  if (w === 'spot') return { t: '把風點', what: '後巷口、關內難民棚、驛站難民棚。', now: `入夜按 F：站 ${JY.SHIFT.h} 小時，${JY.SHIFT.pay} 兩，一夜最多 ${JY.SHIFT.max} 班。`, fix: '每班惡名 −4，頭一回 −20。' };
  if (w === 'buff') return { t: '舒坦', what: '在九尾樓睡了一夜。', now: `疲累累積 ×${JY.LOU.fat}。`, left: `還有 ${tDur(J.qlBuff - S.t)}。` };
  if (w === 'tier') return { t: `人路・${JY_TIER[jyTier()]}`, what: '你在牙行的帳本上有名字。按牙行領班的「帳本」看單、升階、退線。', now: J.cover ? '白虎軍掩護：送白虎軍的單暴露減半，守關兵不查。' : '', fix: `退線：${jyBackLack().join('、') || '可以退了'}。` };
  return null;
};
document.addEventListener('click', (ev) => { const t = ev.target.closest && ev.target.closest('[data-jy]'); if (t && canAct() && jyLead()) jyLeadMenu(); });
HELP_CAT['九幽殿與人路'] = 4;
HELP_GROUP[5].push('九幽殿與人路'); HELP_LEAD['九幽殿與人路'] = '入九幽殿與牙行的四階：把風、押手、掌帳、分櫃，還有九尾樓；找渡陰關後巷寄魂鋪的老婦。';
{ const HP0 = helpPages; helpPages = function () {
  const p = HP0(), i = p.findIndex(x => x[0] === '人路') + 1 || p.length;
  p.splice(i, 0, ['九幽殿與人路', kv([
    ['入殿', `善惡惡名以下，去後巷寄魂鋪找老婦：投名狀是 ${JY.OATH_TAGS} 塊帶遺屬記號的軍牌，或一份邪物材料（神骨碎片 1、血苔 3）。三階：雜役、獄使（門功 12、交過 3 份材料、兇名；手腕烙契印，通邪 +${JY.FORMAL_W}）、獄將（門功 36、入殿 30 天、交過 5 份）。成員進牙行、寄魂鋪不看時辰`],
    ['人路四階', `找牙行領班看「帳本」。把風（入線）→ 押手（獄使，或把風 ${JY.SHIFT.up} 班）→ 掌帳（獄使、兇名、押過 ${JY.UP.orders} 單）→ 分櫃（獄將、兇名、${JY.UP.periods} 個帳期、沒吞過帳）。名單上只有成年人`],
    ['把風', `入夜在後巷口、關內難民棚、驛站難民棚按 F：站 ${JY.SHIFT.h} 小時、${JY.SHIFT.pay} 兩，一夜最多 ${JY.SHIFT.max} 班。有人過來時：打暗號照常拿錢，不出聲錢減半、記一次反水`],
    ['押手', `帳本上接單（每天兩單），人蒙著頭等在牙行；按「帶出」（1 小時）後一條繩牽在你身後。腳程 ×${JY.LEAD_PACE}、走不了遠路。牽到買主那裡按 F 交接：白虎軍（守關營房）、換骨樓（暗診的門）、拜裂教（東門外往石橋的路）、九尾樓（掌櫃）。工錢＝人數 ×（4＋2×路程）× 係數。${JY.DUE} 天內沒交，人就散了`],
    ['被看見', '鎮民起疑，有人會跑去報官；差役與兵走過來盤查：讓他看（當場拿人）、說是長工、塞錢、放人、動手。城門一定查。守關兵是白虎軍：送他們的單不查。破曉的兵有時會在巷口攔路'],
    ['掌帳、分櫃、自帶單', `掌帳：帳上湊人中的單，議價（口才、說服）抽一成，一天 ${JY.PENDING[3]} 單、每 ${JY.UP.period} 天一個帳期。分櫃：自己開單，一天一單，自己押或雇人押。押手以上，背上麻布袋裡的人可以記進帳本（契價 × ${JY.SELF.price}）`],
    ['九尾樓', `後巷東頭、牙行旁邊那扇紅漆門，20:00–05:00 開。掌櫃：打聽、贖身（到樓 ${JY.RANSOM_DAY} 天內 ${JY.RANSOM[0]} 兩、之後 ${JY.RANSOM[1]} 兩，贖出的人自己回難民棚）、交接、留宿（${JY.LOU.stay} 兩的客房，睡到五更，醒來 ${JY.LOU.h} 小時疲累 ×${JY.LOU.fat}）`],
    ['回頭', `押送中隨時能放人（九幽殿記仇 +${JY.HUNT.free}）。退線：放過一次人、去鴉巢或募兵處說清楚、脫離九幽殿；掌帳以上還要交出帳本、斷線。帳本能撕一頁去揭發，自己交出去的人端窩時一樣放回來`],
    ['代價', `把風每班惡名 −4、頭一回 −20；押人每人 −5。每一單都可能露風聲：一個時辰後記上販人罪。被抓、被揭發：渡陰關好感 ${JY.CAUGHT.duyin}`]
  ])]);
  return p;
}; }
// 提示列：牽著的人按 F 是繩頭選單，不是交談
{ const ht0 = hintText; hintText = function () { const t = ht0(); return jyLead() ? t.replace(/蒙著頭的人（交談）/g, '蒙著頭的人（繩頭）') : t; }; }
