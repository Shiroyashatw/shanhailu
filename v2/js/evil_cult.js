'use strict';
/* V2-GD 拜裂教（邪派框架 evil.js 的第三個派 EVIL.cult）。只做不涉人的部分：供奉的只有異獸內丹、血苔、神骨碎片或銀兩。
 * 入口：沉淵祭窟洞口添炭的巫祝（dun_abyss.js 看門的兩個）。門路＝上過三次香；考驗＝辦一次供奉；受火印入教（通邪 +15）。
 * 義務：每五日供奉一次，過期兩日沒補就翻臉（脫離、追殺）。好處：洞口不用上香；被通緝時躲在祭窟裡風頭消得快；賜福（侵蝕 +3，三日內紅霧不侵、不遮眼）。
 * 擾祭：祀社的人夜裡來砸供桌，守壇或去鴉巢報信。紅霧潮來襲時，洞口的信徒排成一列往西走，那幾天不在。
 * 存檔 S.cult（讀檔補預設）：inc 上過幾天香、incD 上一次算的那天、brand 火印、due 上一次供奉的日子、warn 逾期警告過、ofl 桌上的祭品、
 * bless 賜福到幾點、raid 擾祭、wreck 供桌砸爛到幾點、march 上一次往西走的日子、hideD 躲在祭窟裡算到哪天、dawnD 清晨算過的日子。畫在 art_cult.js。 */
const CULT = {
  INC: 3, SILVER: 50, GIFTS: [['beast_core', 1], ['blood_moss', 2], ['bone_relic', 1]],
  DUTY: 5, GRACE: 2, BRAND_W: 15, GATE_W: 10, DAWN_CUT: 5,
  RITE_MINS: 30, OFFER_MINS: 10, BLESS: { cor: 3, days: 3, mins: 60 },
  RAID: { p: 0.15, guard: 60, merit: 3, rep: 1, crow: 1, wreck: 2 },
  HIDE: 2, VEIL: 4, COAL: 3, MOSS: 2, CARRY_PAY: 10, WATCH_MINS: 120
};
function cS() {
  const d = { inc: 0, incD: -1, brand: 0, due: 0, warn: 0, ofl: null, bless: 0, raid: null, wreck: 0, march: -9, hideD: -1, dawnD: -1 };
  if (!S.cult) S.cult = d; else for (const k in d) if (S.cult[k] === undefined) S.cult[k] = d[k];
  return S.cult;
}
const cultIn = () => evIn() === 'cult';
const cultOath = () => { const o = evS().oath; return o && o.id === 'cult' ? o : null; };
const cultBlessed = () => !!(S && S.cult && S.cult.bless > S.t);
const cultNight = () => jkNight();
const cultCtx = () => { const E = evS(), c = cS(); return cultIn() || !!cultOath() || (c.inc >= CULT.INC && !E.left.cult && !E.in); };

/* ---------- 東西、人 ---------- */
ITEMS.cult_parcel = { n: '封好的祭品包', t: 'goods', v: 1, w: 1, ic: 'parcel', desc: '油布包著，繩結上壓著一道紅泥印。裡頭是曬乾的血苔和幾塊獸骨。' };
FOE.cult_hunter = Object.assign({}, FOE.assassin, { name: '淵門的追手', law: undefined, ic: 'bandit' });
FOE.cult_smash = Object.assign({}, FOE.bandit, { name: '砸壇的祀社漢子', base: 'bandit_x' });
Object.assign(THREAT, { cult_smash: ['砸了這邪桌！', '拜裂的都該燒！', '別擋路！'], cult_hunter: ['背棄淵門的人。', '淵下記得你。'] });
FOE_SPR.cult_hunter = Object.assign({}, FOE_SPR.bandit, { cloth: '#4a1a22', pants: '#2a1418' });
FOE_SPR.cult_smash = { head: 'short', hair: '#2a2018', skin: 2, body: 'tunic', cloth: '#6a5a3a', pants: '#3a3028' };
DEF.cult_wz = { id: 'cult_wz', n: '添炭的巫祝' };   // 門派框架的「當家」：真人是 dun_abyss.js 看門的巫祝（怪），這裡只給名字
const CULT_PIL = CULT_LOOK.pil.map((look, i) => (DEF['cult_pil' + i] = { id: 'cult_pil' + i, n: '拜裂教信徒', role: '信徒', job: 'drifter', temper: 'timid', lvl: 2, look, pos: [0, 0], sched: [[0, 0, 0, 0]], lines: ['「霧來了，淵在叫。」', '「往西……往西。」', '「……」'] }));

/* ---------- 門派登記 ---------- */
EVIL.cult = {
  n: '拜裂教', short: '淵門', ranks: ['香客', '火工', '淵祝'], merit: [0, 12, 36], days: [0, 10, 30], karma: [KT_G, KT_G, KT_N],
  feat: [null, { key: 'cult:guard', label: '守過一次壇' }, { key: 'cult:bless', label: '受過一次賜福' }],
  oath: { label: '辦一次供奉：把祭品擺上洞口的供桌', give: {}, days: EVD.OATH_DAYS },
  mark: { item: 'cult_brand', n: '火印', at: 9, has: () => !!(S && S.cult && S.cult.brand), door: (n) => `「手背上烙著那個印，${n}不歡迎你。」` },
  hunt: { start: 30, noFlag: 0, p: [0.2, 0.35], foes: [['cult_hunter'], ['cult_hunter', 'cult_hunter']], pay: 8, title: '淵門的追手', text: '路邊的蘆葦裡站起一個人，袍角綴著暗紅的布條。淵門不放背棄的人。' },
  boss: 'cult_wz', stance: '邪',
  jobs: {
    cult_offer: { n: '供奉', ic: 'incense', min: 0, w: 3, how: '把一份祭品擺上供桌（內丹、兩份血苔、神骨碎片或 50 兩）。' },
    cult_coal: { n: '添炭', ic: 'wood', min: 0, w: 3, how: `弄 ${CULT.COAL} 根柴來，添進洞口的炭盆。` },
    cult_moss: { n: '採血苔', ic: 'blood_moss', min: 0, w: 2, how: `紅霧退了以後枯骨獸徑會長血苔。採 ${CULT.MOSS} 份交上來。`,
      hand: () => { const c = countItem('blood_moss'); return { label: `交 ${CULT.MOSS} 份血苔`, extra: `身上 ${c} 份`, ok: c >= CULT.MOSS }; },
      give: () => { if (countItem('blood_moss') < CULT.MOSS) return '「不夠。」'; takeItems('blood_moss', CULT.MOSS); evJobDone('cult_moss'); return '「淵下收了。」'; } },
    cult_watch: { n: '守壇', ic: 'w_spear', min: 0, w: 2, how: '夜裡到供桌前守 2 小時。' },
    cult_carry: { n: '送祭品', ic: 'parcel', min: 1, w: 2, how: '把一包祭品送到北岸水寨，交給沼民寨主。', pay: () => { P.gold += CULT.CARRY_PAY; return `「寨主收了？${CULT.CARRY_PAY} 兩，拿去。」`; } },
    cult_bone: { n: '取神骨', ic: 'bone_relic', min: 2, w: 1, how: '南荒酉神裂口的岩壁裡嵌著神骨。取一塊回來。',
      hand: () => { const c = countItem('bone_relic'); return { label: '交神骨碎片', extra: `身上 ${c} 塊`, ok: c >= 1 }; },
      give: () => { if (!countItem('bone_relic')) return '「骨呢？」'; takeItems('bone_relic', 1); evJobDone('cult_bone'); return '「……是淵底的骨頭。好。」'; } }
  }
};

/* ---------- 門路：上過三次香（一天算一次） ---------- */
function cultIncSync() {
  if (!S || !S.jk || CUR_MAP !== 'fuzhao' || cultIn()) return;
  const c = cS(); if (S.jk.pass !== jkDawn() || c.incD === jkDawn()) return;
  c.incD = jkDawn(); c.inc++;
  if (c.inc === CULT.INC && !evS().left.cult) {
    evS().known.cult = 1; const g = jkGuards()[0], t = '「三炷了。淵下的那位記得你的味道。」';
    if (g) say(g, t); log(`添炭的巫祝看了你一眼：${t}（撞他可以問入教的事）`, 'crime');
  }
}

/* ---------- 供桌：供奉（祭品擺上去看得到、炭盆竄高）、守壇；被砸爛時是一堆木頭 ---------- */
const cultGifts = () => CULT.GIFTS.filter(([id, n]) => countItem(id) >= n);
function cultOffer(id, n) {
  actRing(CULT.OFFER_MINS, '供奉', () => {
    passTime(CULT.OFFER_MINS, { safe: 1 }); if (S.over) return;
    const c = cS();
    if (id === 'gold') { if (P.gold < CULT.SILVER) return; P.gold -= CULT.SILVER; } else { if (countItem(id) < n) return; takeItems(id, n); }
    c.ofl = { id, until: S.t + 6 * 60 }; CULT_FLARE = performance.now();
    const what = id === 'gold' ? `${CULT.SILVER} 兩銀子` : `${ITEMS[id].n}${n > 1 ? ' ×' + n : ''}`, g = jkGuards()[0];
    log(`你把${what}擺上供桌。三個炭盆的火一下子竄起半人高，又慢慢落回去。`, 'crime');
    const o = cultOath();
    if (o) { o.rob = 1; if (g) say(g, '「……淵下收了。過來受印。」'); log('添炭的巫祝朝你點了點頭：考驗過了，去找他受火印。', 'crime'); }
    else if (cultIn()) { c.due = day(); c.warn = 0; evMerit(1, '供奉'); if (evJob('cult_offer')) evJobDone('cult_offer'); if (g) say(g, '「……淵下收了。」'); }
    UI.refresh();
  });
}
function cultWatch(raid) {
  const mins = raid ? CULT.RAID.guard : CULT.WATCH_MINS;
  actRing(mins, '守壇', () => {
    passTime(mins, { safe: 1 }); if (S.over) return;
    if (raid) return cultRaidCome();
    evFeat('cult:guard'); evJobDone('cult_watch'); log('你在供桌前守了 2 小時。炭盆一直沒熄。', 'good');
  });
}
{ const U0 = ODEF[O.JK_TABLE].use; ODEF[O.JK_TABLE].use = (x, y, k) => {
  cultIncSync();
  const c = cS(), raid = c.raid && c.raid.st === 'on' && cultIn();
  if (!cultIn() && !cultOath()) return U0(x, y, k);
  const opts = [];
  if (raid && cultNight()) opts.push([`守壇・等砸壇的人來（${CULT.RAID.guard} 分）`, () => cultWatch(true)]);
  if (evJob('cult_watch') && cultNight()) opts.push(['守壇・2 小時', () => cultWatch(false)]);
  for (const [id, n] of cultGifts()) opts.push([`擺上${ITEMS[id].n}${n > 1 ? ' ×' + n : ''}`, () => cultOffer(id, n)]);
  if (P.gold >= CULT.SILVER) opts.push([`擺上 ${CULT.SILVER} 兩`, () => cultOffer('gold')]);
  if (!cultIn() && jkSt().pass !== jkDawn() && countItem('incense')) opts.push(['上一炷香', () => U0(x, y, k)]);
  const left = cultIn() ? c.due + CULT.DUTY - day() : 0;
  const t = cultIn() ? (left >= 0 ? `下一次供奉：${left ? left + ' 天內' : '今天'}。` : `供奉晚了 ${-left} 天，再拖就翻臉。`) : '考驗：把一份祭品擺上供桌。';
  UI.choice('供桌', `${t}\n淵下收：異獸內丹、兩份血苔、神骨碎片，或 ${CULT.SILVER} 兩。` + (opts.length ? '' : '\n身上沒有能供的東西。'), opts);
}; }
{ const H0 = ODEF[O.JK_TABLE].hint; ODEF[O.JK_TABLE].hint = (k) => {
  if (!S || (!cultIn() && !cultOath())) return H0(k);
  const c = cS(), left = cultIn() ? c.due + CULT.DUTY - day() : 0;
  return { how: '撞上去', act: c.raid && c.raid.st === 'on' && cultIn() && cultNight() ? '守壇' : '供奉', t: CULT.OFFER_MINS + ' 分', st: cultIn() ? (left >= 0 ? `${left} 天內要供` : `晚了 ${-left} 天`) : '入教的考驗', off: false };
}; }
ODEF[O.CULT_WRECK].use = () => UI.info('砸爛的供桌', '供桌被劈成兩截，香爐翻在泥裡。巫祝說，過兩天再削一張新的。');
ODEF[O.CULT_WRECK].hint = () => ({ how: '撞上去', act: '看', t: '', st: '', off: false });
// 添炭（差事）：撞炭盆
ODEF[O.JK_BRAZIER].use = () => {
  if (!evJob('cult_coal')) return log(ODEF[O.JK_BRAZIER].t);
  if (countItem('wood') < CULT.COAL) return log(`添炭要 ${CULT.COAL} 根柴，身上只有 ${countItem('wood')} 根。`);
  actRing(20, '添炭', () => { passTime(20, { safe: 1 }); takeItems('wood', CULT.COAL); CULT_FLARE = performance.now(); evJobDone('cult_coal'); log('你把柴劈小了添進炭盆，火舌一下舔上來。', 'good'); });
};
ODEF[O.JK_BRAZIER].hint = () => (S && evJob('cult_coal') ? { how: '撞上去', act: '添炭', t: '20 分', st: '', off: countItem('wood') < CULT.COAL, need: countItem('wood') >= CULT.COAL ? '' : `缺柴（要 ${CULT.COAL} 根，身上 ${countItem('wood')} 根）・撞鎮外的樹撿，客棧也有賣` } : null);
// 供桌被砸爛的那兩天：換成碎木頭；信徒在紅霧潮來襲的日子不在
{ const YS0 = jkYardSync; jkYardSync = function () {
  YS0(); if (CUR_MAP !== 'fuzhao' || !S) return;
  const k = K(...JK_YARD.table), w = S.cult && S.cult.wreck > S.t;
  if (w && OB[k] === O.JK_TABLE) OB[k] = O.CULT_WRECK; else if (!w && OB[k] === O.CULT_WRECK) OB[k] = O.JK_TABLE;
  if (mistPhase() === 'strike') for (const [x, y] of JK_YARD.kneel) if (OB[K(x, y)] === O.JK_KNEEL) OB[K(x, y)] = 0;
}; }

/* ---------- 添炭的巫祝：撞他（有門路時）頭上出按鈕 ---------- */
Object.assign(HB, { cult_join: ['incense', '入教'], cult_brand: ['cult_brand', '受印'], cult_job: ['ui_quest', '差事'], cult_hand: ['parcel', '交貨'], cult_done: ['ui_quest', '交差'],
  cult_rank: ['ui_rep', '升階'], cult_bless: ['cult_brand', '賜福'], cult_quit: ['a_retreat', '退教'], cult_carry: ['parcel', '交祭品'], cult_rep: ['ui_rumor', '報信'] });
{ const VE0 = validEnt; validEnt = function (e) { if (typeof jkCalm === 'function' && jkCalm(e)) return mdist(e, P) <= 2 && !S.arrest && !S.over; return VE0(e); }; }
function cultHead(e) {
  const E = evS(), Q = EVIL.cult, c = cS();
  const jl = () => { const j = E.job; if (j) return j.st === 'done' ? `「${Q.jobs[j.id].n}辦好了？」` : `「${Q.jobs[j.id].n}還沒辦。」`; const id = evOffer(); return id && !E.offer.took ? `「今天：${Q.jobs[id].n}。${Q.jobs[id].how}」` : '「今天沒事了。」'; };
  headOpen({ kind: 'ent', e, line: cultIn() ? jl() : cultOath() ? (cultOath().rob ? '「淵下收了你的供奉。跪下，受印。」' : '「供奉呢？擺上供桌。」') : '「香上了三回。想進淵門？先辦一次供奉。」',
    rows() {
      const r = [{ act: 'talk', label: '交談' }];
      if (cultIn()) {
        const j = E.job, id = evOffer();
        if (!j && id && !E.offer.took) r.push({ act: 'cult_job', label: `接差事：${Q.jobs[id].n}`, extra: Q.jobs[id].how });
        if (j && j.st === 'on' && Q.jobs[j.id].hand) { const h = Q.jobs[j.id].hand(); r.push({ act: 'cult_hand', label: h.label, extra: h.extra, dis: !h.ok }); }
        if (j && j.st === 'done') r.push({ act: 'cult_done', label: '交差', extra: `門功 +${EVD.JOB.rep[E.rank]}` });
        const n = evNext(); if (n) r.push({ act: 'cult_rank', label: `升為${evRankName('cult', E.rank + 1)}`, extra: n.map(x => (x.ok ? '✓' : '✗') + x.t).join('・'), dis: !n.every(x => x.ok) });
        r.push({ act: 'cult_bless', label: '受賜福', extra: cultBlessed() ? `賜福還在（${tDur(c.bless - S.t)}）` : `跪在祭壇前 1 小時・侵蝕 +${CULT.BLESS.cor}・${CULT.BLESS.days} 日內紅霧不侵`, dis: cultBlessed() });
        r.push({ act: 'cult_quit', label: '退教', extra: `淵門記仇（敵意 ${Q.hunt.start}）・火印洗不掉`, cls: 'danger' });
      } else if (cultOath()) r.push({ act: 'cult_brand', label: '受火印', extra: cultOath().rob ? `跪下受印・${CULT.RITE_MINS} 分・通邪 +${CULT.BRAND_W}` : '先把祭品擺上供桌', dis: !cultOath().rob, cls: 'crime' });
      else r.push({ act: 'cult_join', label: '入教', extra: `考驗：${Q.oath.label}・${Q.oath.days} 天`, cls: 'crime' });
      return [r];
    },
    on: {
      talk() { this.line = pick(JK_SAY[jkNight() ? 'night' : 'day']); },
      cult_join() { evOath('cult'); this.line = '「去。祭品擺上供桌，淵下收了，我給你烙印。」'; },
      cult_brand() { headClose(); cultRite(e); },
      cult_job() { if (evJobTake()) { if (E.job.id === 'cult_carry') addItem('cult_parcel', 1); this.line = '「去吧。」'; } },
      cult_hand() { this.line = Q.jobs[E.job.id].give(); },
      cult_done() { this.line = evJobTurnIn() || '「好。」'; UI.refresh(); },
      cult_rank() { if (evPromote()) this.line = `「從今天起，你是淵門的${evRankName('cult')}。」`; },
      cult_bless() { headClose(); cultBless(); },
      cult_quit() { if (!this.q) { this.q = 1; this.line = '「想清楚了？手上的印可洗不掉。」（再按一次）'; return; } evLeave(false); headClose(); say(e, '「滾。淵下記得你。」'); }
    } });
}
{ const TM0 = tryMove; tryMove = function (dx, dy, atk) {
  const e = S && !atk && !P.stance && entAt(P.x + dx, P.y + dy);
  if (e && typeof jkCalm === 'function' && jkCalm(e)) { cultIncSync(); if (cultCtx()) { P.face = [dx, dy]; if (dx) P.fx = dx; stopHold(); cultHead(e); return false; } }
  return TM0(dx, dy, atk);
}; }

/* ---------- 受火印、受賜福：跪在供桌前，跑條、炭盆竄火（畫在 art_cult.js） ---------- */
// 跪在供桌北邊、兩個信徒中間，面朝裂口
function cultKneel() { const [x, y] = JK_YARD.table; if (!(P.x === x && P.y === y - 1)) placeNear(P, x, y - 1); P.face = [0, 1]; UI.refresh(); }
function cultRite(g) {
  cultKneel();
  actRing(CULT.RITE_MINS, '受火印', () => {
    passTime(CULT.RITE_MINS, { safe: 1 }); if (S.over || !cultOath()) return;
    const c = cS(); CULT_FLARE = performance.now();
    evJoin('cult'); c.brand = 1; c.due = day(); c.warn = 0;
    log('巫祝從炭盆裡夾出一塊燒紅的鐵印，按在你的左手背上。皮肉嘶的一聲，一股焦味。印是一道裂。', 'crime');
    addW('consort', null, CULT.BRAND_W);
    const d = Math.min(CULT.DAWN_CUT, repOf('dawn')); if (d > 0) facRep('dawn', -d, '入了拜裂教');
    if (g) say(g, '「從今天起，淵下認得你。」'); UI.refresh();
  });
}
function cultBless() {
  cultKneel();
  actRing(CULT.BLESS.mins, '受賜福', () => {
    passTime(CULT.BLESS.mins, { safe: 1 }); if (S.over || !cultIn()) return;
    const c = cS(); CULT_FLARE = performance.now();
    corruptAdd(CULT.BLESS.cor, '淵下的東西摸過你的額頭');
    c.bless = S.t + CULT.BLESS.days * 1440; evFeat('cult:bless');
    if (typeof facBanner === 'function') facBanner(`賜福・${CULT.BLESS.days} 日`);
    log(`炭火映紅了裂口。你覺得有什麼從底下往上看了你一眼。${CULT.BLESS.days} 日內，紅霧近不了你的身。`, 'good'); UI.refresh();
  });
}
// 賜福：紅霧的侵蝕不上身（視野那一層在 art_cult.js 的 mistFx）
{ const CA0 = corruptAdd; corruptAdd = function (n, why) {
  if (n > 0 && cultBlessed() && /紅霧/.test(why || '')) { if (!P._cultSaid) { P._cultSaid = 1; log('賜福護著你，紅霧沾不上身。', 'good'); } return 0; }
  return CA0(n, why);
}; }

/* ---------- 洞口：教徒不用上香；被通緝時躲在祭窟裡，差役不下淵，風頭消得快 ---------- */
{ const JM0 = jkMouth; jkMouth = function () {
  if (cultIn()) { jkSt().pass = jkDawn(); jkYardSync(); if (lawSt().w > 0) log('巫祝往旁邊讓開：「差役不下淵。進去躲著。」', 'crime'); }
  return JM0();
}; }
function cultHide() {
  const c = cS(), s = lawSt();
  if (!CUR_MAP.startsWith('jiku') || !cultIn() || !(s.w > 0) || s.case) { c.hideD = -1; return; }
  if (c.hideD < 0) { c.hideD = day(); return; }
  if (day() <= c.hideD) return;
  const n = day() - c.hideD, d = r2(n * CULT.HIDE * (LAW.DECAY.a - LAW.DECAY.k * HY.Gnom)); c.hideD = day();
  s.w = r2(Math.max(0, s.w - d)); if (s.w <= LAW.FELONY_CLEAR_W) s.felony = false;
  if (!s.w) clearW(0); else stepTier();
  log(`在祭窟裡躲著，外頭的風頭鬆了（通緝值 −${d}）。`, 'good');
}

/* ---------- 退教以後：洞口的巫祝見你就動手 ---------- */
{ const MT0 = monTurn; monTurn = function (e) {
  if (S.evil && S.evil.left.cult && typeof jkCalm === 'function' && jkCalm(e) && mdist(e, P) <= 6 && los(e.x, e.y, P.x, P.y)) { say(e, '「背棄淵門的人。」'); alertFoe(e, true); }
  return MT0(e);
}; }

/* ---------- 城門認出火印（框架的盤查，火印收不起來：不充公，記通邪） ---------- */
{ const GS0 = evGateStop; evGateStop = function (g, id) {
  if (id !== 'cult') return GS0(g, id);
  const sp = [[P.x, P.y - 1], [P.x - 1, P.y], [P.x + 1, P.y]].find(([x, y]) => passable(x, y, g) && !entAt(x, y)); if (sp) { g.x = sp[0]; g.y = sp[1]; g._path = null; }
  UI.stopAuto(); markOn(g, 'warn', 5000);
  const w = lawSt().w, b = Math.ceil(LAW.CHECK.bribe * Math.max(1, Math.round(LAW.PAYOFF * (BOUNTY(w + CULT.GATE_W) - BOUNTY(w)))));
  log(`${eName(g)}一把抓住你的手腕，翻過來看手背：「這是什麼？……火印？」`, 'npc');
  const own = () => { addW('consort', null, CULT.GATE_W); evOut(evTownId()); };
  const go = (t) => { headClose(); say(g, t); UI.refresh(); };
  headOpen({ kind: 'ent', e: g, line: '「拜裂的？手伸出來。」',
    rows() {
      return [[{ act: 'evg_own', label: '認了', extra: `通邪 +${CULT.GATE_W}・身分曝光` },
        { act: 'evg_talk', label: '說是燙傷', extra: `成功率 ${Math.round(talkP(CULT.GATE_W) * 100)}%` },
        { act: 'evg_bribe', label: '塞錢', extra: `${b} 兩・${Math.round(LAW.CHECK.bribeP * 100)}%`, cls: 'crime', dis: P.gold < b },
        { act: 'evg_flee', label: '轉身就走', extra: `成功率 ${Math.round(fleeP() * 100)}%`, cls: 'danger' }]];
    },
    on: {
      evg_own() { own(); go('「拜裂的。記上了。」'); },
      evg_talk() { if (rnd() < talkP(CULT.GATE_W)) go('「燙的？……走吧。」'); else { own(); go('「燙傷燙得這麼端正？記上了。」'); } },
      evg_bribe() { P.gold -= b; if (rnd() < LAW.CHECK.bribeP) go('「……沒看見。快走。」'); else { own(); go('「還想收買官差？罪加一等。」'); } },
      evg_flee() { if (rnd() < fleeP()) { P.y = townHere().gates[0][1] + 2; go('「站住！」'); } else { own(); go('「跑什麼跑！記上了。」'); } }
    } });
}; }

/* ---------- 死敵：入教後破曉的聲望漲不上去（正派的門口由框架攔） ---------- */
{ const FR0 = facRep; facRep = function (f, n, why) {
  if (f === 'dawn' && n > 0 && S && cultIn()) { log(`破曉的人不領拜裂教的情（${why || '聲望'}沒算）。`, 'bad'); return 0; }
  return FR0(f, n, why);
}; }

/* ---------- 擾祭：祀社的人夜裡來砸供桌。守壇（打跑他們）或去鴉巢報信 ---------- */
function cultRaidCome() {
  const c = cS(); if (!c.raid || c.raid.st !== 'on') return;
  c.raid.st = 'fight';
  const [tx, ty] = JK_YARD.table;
  for (const dx of [-1, 1]) { const m = spawnFoe('cult_smash', tx + dx, ty - 4); placeNear(m, tx + dx * 2, ty - 4); m.cultRaid = 1; alertFoe(m); }
  log('蘆葦那頭亮起兩支火把。兩個漢子提著斧頭衝過來：「砸了這邪桌！」', 'bad'); UI.stopAuto();
}
KILL_HOOKS.push((e) => {
  if (!e.cultRaid || S.ents.some(o => o !== e && o.cultRaid && !o.dead)) return;
  const c = cS(); if (!c.raid) return; c.raid.st = 'won';
  evMerit(CULT.RAID.merit, '守住了供桌'); evFeat('cult:guard');
  const g = jkGuards()[0]; if (g) say(g, '「……淵下看見了。」');
  log('砸壇的人倒下了。供桌還好好的，炭盆的火沒滅。', 'good');
});
{ const YP0 = ycPanel; ycPanel = function (e) {
  YP0(e); const c = S.cult;
  if (!HEAD || HEAD.e !== e || !cultIn() || !c || !c.raid || c.raid.st !== 'on') return;
  const r0 = HEAD.rows; HEAD.rows = function () { const r = r0.call(this); r[0].unshift({ act: 'cult_rep', label: '報信', extra: `祀社的人今夜要去砸祭窟的供桌・鴉衛 +${CULT.RAID.crow}` }); return r; };
  HEAD.on.cult_rep = function () { c.raid.st = 'rep'; facRep('crow', CULT.RAID.crow, '報信'); evMerit(CULT.RAID.rep, '替供桌報了信'); this.line = '「祀社那幫人？……我讓人夜裡去沼地轉一圈。」'; };
  headRender();
}; }

/* ---------- 送祭品（差事）：北岸水寨的沼民寨主 ---------- */
{ const to0 = talkOpts; talkOpts = function (e, sub, atk) {
  const o = to0(e, sub, atk);
  if (!sub && e.k === 'npc' && e.def === 'fz_keeper' && evJob('cult_carry') && countItem('cult_parcel')) o.unshift({ act: 'cult_carry', label: '交祭品包', extra: '淵門託的' });
  return o;
}; }
{ const ip0 = interactPanel; interactPanel = function (e, line) {
  ip0(e, line); if (!HEAD || HEAD.e !== e || !HEAD.on) return;
  HEAD.on.cult_carry = function () { takeItems('cult_parcel', 1); evJobDone('cult_carry'); this.line = '寨主掂了掂，塞進貨棚底下：「告訴巫祝，收到了。」'; };
}; }

/* ---------- 紅霧潮來襲：洞口的信徒起身，排成一列往西走 ---------- */
function cultMarch() {
  const c = cS(); if (CUR_MAP !== 'fuzhao' || mistPhase() !== 'strike' || day() - c.march <= 3) return;
  c.march = day();
  JK_YARD.kneel.forEach(([x, y], i) => {
    if (OB[K(x, y)] === O.JK_KNEEL) OB[K(x, y)] = 0;
    const m = mkNpc(CULT_PIL[i]); m.id = 'cultpil' + i; m.cultMarch = 1; m.fx = -1; placeNear(m, x + i, y); S.ents.push(m);
  });
  if (mdist(P, { x: JK_YARD.table[0], y: JK_YARD.table[1] }) < 20) log('洞口跪著的信徒一個一個站起來，排成一列往西走，誰也沒說話。', 'npc');
}
{ const NT0 = npcTurn; npcTurn = function (e) {
  if (!e.cultMarch) return NT0(e);
  e.cm = (e.cm || 0) + 1;
  if (e.cm > 60 || e.x <= 3 || mdist(e, P) > 26) { S.ents.splice(S.ents.indexOf(e), 1); return; }
  for (const [dx, dy] of [[-1, 0], [-1, -1], [-1, 1], [0, -1], [0, 1]]) { const nx = e.x + dx, ny = e.y + dy; if (passable(nx, ny, e) && !entAt(nx, ny) && !(P.x === nx && P.y === ny)) { moveEnt(e, nx, ny); e.fx = -1; return; } }
}; }

/* ---------- 每步、每天清晨 ---------- */
{ const MS0 = mapStepped; mapStepped = function () {
  const r = MS0(); if (!S || S.over) return r;
  cultIncSync(); cultHide(); cultMarch(); return r;
}; }
{ const BH0 = beastHour; beastHour = function () { BH0(); if (S) cultMarch(); }; }
{ const DW0 = dawn; dawn = function () {
  DW0(); if (!S.cult && !cultIn()) return; const c = cS(); if (c.dawnD === day()) return; c.dawnD = day();
  if (c.raid && day() > c.raid.d) {   // 昨夜的擾祭
    if (c.raid.st === 'on') { c.wreck = S.t + CULT.RAID.wreck * 1440; if (cultIn()) evMerit(-1, '沒守住供桌'); log('昨夜祀社的人把裂口前的供桌砸了。巫祝說要再削一張。', 'bad'); }
    else if (c.raid.st === 'rep') log('鴉衛的人夜裡去沼地轉過，砸壇的人沒敢來。', 'good');
    c.raid = null;
  }
  if (!cultIn()) return;
  if (!c.raid && (window.CULT_FORCE === 'raid' || (window.CULT_FORCE !== 'noraid' && wr('cult:raid', day(), 0) < CULT.RAID.p))) {
    c.raid = { d: day(), st: 'on' }; log('淵門傳來話：今夜十二祀社的人要去砸裂口前的供桌。去守壇，或者到鴉巢報信。', 'crime');
    if (typeof facBanner === 'function') facBanner('擾祭：今夜有人要砸供桌');
  }
  const late = day() - c.due - CULT.DUTY;
  if (late > CULT.GRACE) { log('你停供太久了。添炭的巫祝把你的名字從淵門的木牌上刮掉了。', 'bad'); evLeave(false); return; }
  if (late > 0 && !c.warn) { c.warn = 1; log(`該去供奉了：五日一供，已經晚了 ${late} 天。再拖 ${CULT.GRACE - late + 1} 天淵門就翻臉。`, 'bad'); if (typeof facBanner === 'function') facBanner('拜裂教・供奉逾期'); }
}; }

/* ---------- 勢力面板「門派」頁、狀態牌、說明頁 ---------- */
function cultPanelHTML() {
  const E = evS(), c = cS(), Q = EVIL.cult, cell = (ic, b, t, cls) => `<div class="evc${cls ? ' ' + cls : ''}"><img src="${icoURL(ic)}" alt=""><div><b>${b}</b><span>${t}</span></div></div>`;
  const m = E.in === 'cult' ? E.merit : 0, top = Q.merit[2] * 1.15, pc = (x) => Math.min(100, x / top * 100).toFixed(1);
  const ticks = Q.merit.slice(1).map(v => `<span class="tick${m >= v ? ' on' : ''}" style="left:${pc(v)}%"><img src="${icoURL('ui_rep')}" alt=""><em>${v}</em></span>`).join('');
  const pips = Q.ranks.map((r, i) => `<i class="${cultIn() && i <= E.rank ? 'on' : ''}"></i>`).join('');
  const st = cultIn() ? Q.ranks[E.rank] : E.left.cult ? '背教' : cultOath() ? '考驗中' : '有門路';
  let h = `<div class="fcard" style="--fc:#b8402a"><img class="fem" src="${icoURL('cult_brand')}" alt=""><div><div class="fnm"><b>${Q.n}</b><span>${st}・門功 ${m}</span><span class="pips">${pips}</span></div><div class="fbar"><i style="width:${pc(m)}%"></i>${ticks}</div></div>
<div class="fhow"><span><img src="${icoURL('incense')}" alt="">供奉 +1</span><span><img src="${icoURL('ui_quest')}" alt="">差事</span><span><img src="${icoURL('w_spear')}" alt="">守壇 +${CULT.RAID.merit}</span></div></div><div class="evg">`;
  const j = E.job, off = cultIn() && evOffer();
  h += j ? cell(Q.jobs[j.id].ic, Q.jobs[j.id].n, j.st === 'done' ? '辦好了，回去交差' : `第 ${j.due} 天前・${Q.jobs[j.id].how}`)
    : off && !E.offer.took ? cell(Q.jobs[off].ic, '今天的差事', `${Q.jobs[off].n}（找添炭的巫祝接）`) : cell('ui_quest', '差事', cultIn() ? '今天沒有了' : '入教才有', 'off');
  if (cultOath()) h += cell('incense', '考驗', `${cultOath().rob ? '供奉辦了，去受火印' : '把祭品擺上供桌'}・第 ${cultOath().until} 天前`);
  if (cultIn()) { const left = c.due + CULT.DUTY - day(); h += cell('incense', '供奉', left >= 0 ? `五日一供・還有 ${left} 天` : `晚了 ${-left} 天・超過 ${CULT.GRACE} 天就翻臉`, left < 0 ? 'bad' : ''); }
  const n = cultIn() && evNext(); if (n) h += cell('ui_rep', `升${Q.ranks[E.rank + 1]}`, n.map(x => (x.ok ? '✓' : '✗') + x.t).join('・'), n.every(x => x.ok) ? '' : 'off');
  h += cell('cult_brand', '火印', c.brand ? '手背上・進城可能被認出、正派的門不讓進' : '受印才有', c.brand ? 'bad' : 'off');
  h += cell('ui_fat', '賜福', cultBlessed() ? `還有 ${tDur(c.bless - S.t)}・紅霧不侵不遮眼` : '在祭壇前受', cultBlessed() ? '' : 'off');
  if (c.raid && c.raid.st === 'on') h += cell('w_spear', '擾祭', '今夜有人要砸供桌：守壇或去鴉巢報信', 'bad');
  const host = E.host.cult || 0; if (host || E.left.cult) h += cell('a_attack', '敵意', host ? `${host}・出城可能遇上${Q.hunt.title}・洞口的巫祝見你就動手` : '沒有', host ? 'bad' : 'off');
  const w = E.wit.length; h += cell('ui_explore', `目擊者 ${w}`, w ? '每天 15% 去告發' : '沒人看見過', w ? '' : 'off');
  const out = Object.keys(E.outed); h += cell('ui_rumor', '身分曝光', out.length ? out.map(t => TW_NAME[t] || t).join('、') + '・脫離後去鴉巢交帳' : '沒有', out.length ? 'bad' : 'off');
  h += '</div>';
  if (cultIn()) h += `<div class="acts"><button class="opt danger" type="button" data-act="evquit">退教（敵意 ${Q.hunt.start}，火印洗不掉）</button></div>`;
  return h;
}
{ const EP0 = evPanelHTML; evPanelHTML = function () {
  const E = evS(); if (E.in === 'cult' || (!E.in && (cultOath() || E.left.cult || (S.cult && S.cult.inc >= CULT.INC)))) return cultPanelHTML();
  return EP0();
}; }
{ const ST0 = stirTags; stirTags = function () {
  const r = ST0(); if (!S.cult) return r; const c = S.cult;
  return r + (c.brand ? `<span class="tag evil"${tipAt('cultbrand')}><img src="${icoURL('cult_brand')}" alt="" style="width:12px;height:12px;image-rendering:pixelated;vertical-align:-1px;margin-right:2px">火印</span>` : '')
    + (cultBlessed() ? `<span class="tag" style="color:#ffc070"${tipAt('cultbless')}>賜福</span>` : '');
}; }
TIPS.cultbrand = () => ({ t: '火印', what: '手背上烙的一道裂：拜裂教的記號，收不起來。', now: '進城時城門的差役可能認出來（通邪 +10、身分曝光）；藥鋪、窯神廟、破曉營的帳不讓進。', fix: '洗不掉。' });
TIPS.cultbless = () => ({ t: '賜福', what: '在裂口前的祭壇受的。', now: '紅霧裡不會被侵蝕，看得清楚。', left: `還有 ${tDur(S.cult.bless - S.t)}。` });
{ const TE0 = TIPS.evil; TIPS.evil = () => {
  const E = evS(); if (E.in !== 'cult') return TE0();
  return { t: `拜裂教・${EVIL.cult.ranks[E.rank]}`, what: `門功 ${E.merit}。按 J 看「門派」頁。`, now: `五日一供：還有 ${cS().due + CULT.DUTY - day()} 天。`, fix: `目擊者 ${E.wit.length} 人。` };
}; }
{ const HP0 = helpPages; helpPages = function () {
  const p = HP0(), g = p.find(x => x[0] === '門派'); if (!g) return p;
  g[1] += kv([['拜裂教', `沉淵祭窟洞口的供桌上過三天香，添炭的巫祝就肯談。考驗是辦一次供奉（異獸內丹、兩份血苔、神骨碎片或 ${CULT.SILVER} 兩擺上供桌），再跪著受火印：通邪 +${CULT.BRAND_W}，手背上的印收不起來`],
    ['淵門的規矩', `五日一供，晚了 ${CULT.GRACE} 天就翻臉。教徒進祭窟不用上香；被通緝時躲在祭窟裡，通緝值消得快一倍。受賜福（侵蝕 +${CULT.BLESS.cor}）${CULT.BLESS.days} 日內紅霧不侵、不遮眼。入教後破曉的聲望漲不上去；退教了洞口的巫祝見你就動手`]]);
  return p;
}; }
