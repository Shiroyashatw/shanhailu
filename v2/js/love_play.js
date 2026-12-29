'use strict';
/* 第 52 批 M1：情緣的玩法與畫面（字首 lyp）。狀態只透過 love.js 讀寫；對象的資料在 love_who.js（M2 在 love_who2.js）。
 * 每人那一筆（lyRec）加的欄位，用到才建：lypT 上次說話日、lypG 上次收禮日、lypH 心事算過了、lypE { 心數: 1 } 看過的場景、lypEd 上次看場景那天、
 *   lypD 上次邀約走完那天、lypC 走過幾次、lypN 表白被婉拒那天、lypF { 節: 年 }、lypB 同行算過的那天、lypX 1＝再也不是對象。
 * S.ly.lypOut = { d 誰, i 去哪一處, t0 出門時刻, m 哪張圖, at 1＝走到了 }（邀約中）、S.ly.lypDay 每天檢查過的那天；S.flags.lypKnot 聽說過同心結。
 * 給別項：lypIs(def) 還是不是對象；lypMain(e) 頭上那一顆的內容（包一層就能在同一個位子換成別的）；lypOpts(e, atk) 展開那一圈；
 *   lypPlay(e, 句子, [[選項, 分, 回話]…], done) 播一段；lypEnd(e, 話) 歸零且不再是對象；lypRest(e) 撐不住回家歇著。 */
const LYP = {
  TALK: 8, GIFT: { love: 60, like: 30, plain: 10, hate: -20 }, KNOW: { love: 20, like: 5, plain: 1, hate: -1 }, HEART: 100, FEST: 50, BUDDY: 10,
  DATE: 40, DATE_CD: 3, DATE_MIN: 120, DATE_FAR: 18, DATE_AT: 4, TELL_CD: 7, PART: -300, IDLE: 10, IDLE_N: -5, IDLE_LO: 400, REST: 3, KNOT: 30,
  // 交往以後，每天重複的那幾樣（說話、送禮、邀約、同行）只算四成：八顆心要再走十五天以上
  SLOW: .4,
  // 當他的面：做了什麼扣多少；wanted 是帶著通緝去見他（一天一次）
  BAD: { steal: -50, assault: -100, rob: -100, drug_spiked: -100, kill_innocent: -200 }, STEAL_ME: -200, WANTED: -50
};
const LYP_WHEN = { any: '隨時', day: '白天', dusk: '傍晚', night: '夜裡' }, LYP_HOUR = { day: '5:00–17:00', dusk: '17:00–20:00', night: '20:00 以後' };
const LYP_ST = ['', '交往中', '訂了親', '成親了'];
// 資料沒寫時墊著的話，照性情（folkTemper）挑；沒有那一種性情用 mild
const LYP_GEN = {
  say: { hot: '又是你！來就來，別擋光！', alert: '你來了。我看見了。', quiet: '……嗯。', stingy: '來了啊。坐吧，坐不用錢。', frank: '喲，來啦！', mild: '你來了，今天還好嗎？' },
  gift: { love: '這個……我很喜歡。', like: '謝謝，用得上。', plain: '有心了。', hate: '這個……我用不來。' },
  date: { hot: '走這麼慢！……慢也行。', alert: '這裡看得遠，我喜歡。', quiet: '……這裡安靜。', stingy: '走路不用錢，真好。', frank: '出來走走就是舒服！', mild: '跟你出來走走，真好。' },
  pick: [['陪他多坐一會兒', 20, '……謝謝你陪我。'], ['說差不多該走了', 0, '好，那就走吧。']],
  yes: '好。我也這麼想。', no: '再等等，好嗎？我還沒想好。', part: '……我明白了。你保重。'
};
const lypHas = (def) => (S.ly && S.ly.h[def]) || null;
const lypIs = (def) => lyIs(def) && !(lypHas(def) || {}).lypX;
const lypEnt = (e) => !!e && e.k === 'npc' && lypIs(e.def);
const lypFill = (def, k, sub) => { const v = (LY_WHO[def][k] || {})[sub]; return v || LYP_GEN[k][sub]; };
const lypTemp = (def, L) => L[folkTemper(DEF[def])] || L.mild;
const lypGain = (def, n) => (n > 0 && lyStage(def) === 1 ? Math.round(n * LYP.SLOW) : n);
const lypSlot = () => { const h = hour(); return h >= 5 && h < 17 ? 'day' : h >= 17 && h < 20 ? 'dusk' : 'night'; };
const lypOut = () => (S && S.ly && S.ly.lypOut) || null;
const lypBadName = () => P.wanted > 0 || ['bad', 'xiong'].includes(kTier(P.karma));

/* ---------- 情有變化：一行小字；不再是對象的人加不上去 ---------- */
LY_HOOKS.add.push((def, n, now, why) => {
  const r = lyRec(def); if (r.lypX) { if (now > 0) lyAdd(def, -now, 'x'); return; }
  const h0 = Math.floor((now - n) / LY.HEART), h = Math.floor(now / LY.HEART), t = `${DEF[def].n} ♥${h !== h0 ? ' ' + h + ' 顆心' : n < 0 ? ' 淡了一點' : ''}`;
  if (why !== 'x' && lastLog() !== t) log(t, n > 0 ? 'good' : 'bad');
});
LY_HOOKS.stage.push((def, st, old, why) => { if (st === 1) log(`你跟${DEF[def].n}在一起了。`, 'good'); else if (!st && (old < 3 || why !== 'part')) log(`你跟${DEF[def].n}分開了。`, 'sys'); });
// 歸零、分開、以後不再是對象
function lypEnd(e) {
  if (!lypEnt(e)) return; const def = e.def, r = lyRec(def);
  if (lypOut() && lypOut().d === def) lypHome(e);
  lyAdd(def, -LY.HEART * LY.MAX, 'x'); if (lyStage(def)) lySet(def, 0, 'hurt');
  r.lypX = 1; log(`${DEF[def].n}不想再跟你來往了。`, 'bad');
}

/* ---------- 面板：名字旁邊十格小心（好感收在滑過才開的小卡裡） ---------- */
const lypHeartsHTML = (def) => { const h = lyHearts(def); return `<span class="hearts lyph" aria-label="情 ${h}／${LY.MAX}">${'♥'.repeat(h)}<i>${'♥'.repeat(LY.MAX - h)}</i></span>`; };
{ const F0 = talkCardWho; talkCardWho = function (e) { const h = F0.apply(this, arguments); return lypEnt(e) ? h.replace(/<span class="hearts" aria-label="好感 [^"]*">.*?<\/i><\/span>/, lypHeartsHTML(e.def)).replace(/<span class="fd [^"]*">[^<]*<\/span>/, '') : h; }; }
// 對象只畫情緣那一排：小卡的五顆收掉（人情的數字與等級還在），別的面板抬頭換成十顆
{ const F0 = favorRow; favorRow = function (e) { const h = F0.apply(this, arguments); return lypEnt(e) ? h.replace(/<span class="hearts">.*?<\/i><\/span>/, '') : h; }; }
{ const F0 = whoHTML; whoHTML = function (e) { const h = F0.apply(this, arguments); return lypEnt(e) ? h.replace(/<span class="hearts">♥*<i>.*?<\/i><\/span>/, lypHeartsHTML(e.def)) : h; }; }
document.head.insertAdjacentHTML('beforeend', '<style>.rg .rgs:has(.lyph) { max-width: 370px; } .rgh .lyph, .pwc .lyph { font-size: 11px; letter-spacing: 0; } .rg .hb[data-act="lyp_p0"] .lb { left: auto; right: 0; top: 48px; transform: none; } .rg .hb[data-act="lyp_p1"] .lb { left: 0; top: 48px; transform: none; }</style>');

/* ---------- 說話 ---------- */
function lypSay(def) {
  const W = LY_WHO[def].say || {}, k = ['', 'dating', 'engaged', 'wed'][lyStage(def)] || (lyHearts(def) >= 4 ? '4' : '0'), L = W[k];
  return chQuote(L && L.length ? L[(day() + strH(def)) % L.length] : lypTemp(def, LYP_GEN.say));
}
// 當天頭一次說話：回 1＝頭一次（招呼換成 say 的）
let LYP_HI = null;
{ const F0 = greetLine; greetLine = function (e) {
  const l = F0.apply(this, arguments); if (!LYP_HI || LYP_HI.e !== e) return l;
  // 要緊話不蓋：通緝與惡名、有心事、鎮上的動靜指定他說、結仇
  if (lypBadName() || heartMark(e) || xpFx('say').some(f => f.id === e.def) || (tyNamed(e) && tyC(e.def) > 0)) return l;
  return (LYP_HI.l = lypSay(e.def));
}; }
function lypMeet(e) {
  const def = e.def, r = lyRec(def), d = day(); if (r.lypT === d) return 0;
  r.lypT = d; lyAdd(def, lypGain(def, P.wanted ? LYP.WANTED : LYP.TALK), 'talk');
  if (heartSt(def) === 'done' && !r.lypH) { r.lypH = 1; lyAdd(def, LYP.HEART, 'heart'); }
  if (!P.wanted) for (const f of lnFests()) if (f.st === 'on' && (r.lypF || {})[f.id] !== flYear(S.t)) { (r.lypF || (r.lypF = {}))[f.id] = flYear(S.t); lyAdd(def, LYP.FEST, 'fest'); log(`${DEF[def].n}跟你一起過${f.n}。`, 'good'); }
  return 1;
}
{ const F0 = HT_ON.ht_done; HT_ON.ht_done = function (e) {
  const r = F0.apply(this, arguments); if (lypEnt(e) && heartSt(e.def) === 'done' && !lyRec(e.def).lypH) { lyRec(e.def).lypH = 1; lyAdd(e.def, LYP.HEART, 'heart'); } return r;
}; }

/* ---------- 情緣場景 ---------- */
// 節的要緊時段（有節的日子傍晚起）不播，讓他過節
const lypFestBusy = () => hour() >= 17 && hour() < 23 && lnFests().some(f => f.st === 'on');
const lypAwake = (e) => e.st === 'n' && !e.down && !isHostile(e);
function lypScene(e) {
  const def = e.def, E = LY_WHO[def].ev, r = lypHas(def), h = lyHearts(def);
  if (!E || !r || r.lypEd === day() || (lyCur() && lyCur() !== def) || lypBadName() || whmBusy(e) || lypFestBusy() || lypOut()) return 0;
  const k = [2, 4, 6, 8].find(n => h >= n && E[n] && !(r.lypE || {})[n]);
  return k && (!E[k].at || E[k].at === 'any' || E[k].at === lypSlot()) ? k : 0;
}
const lypPick = (o, i) => ({ act: 'lyp_p' + i, label: o[0], extra: '', cls: 'new lypk' });
function lypPlay(e, lines, pick, done) {
  closePanel();
  const on = {}, go = (i) => function () { headClose(); done(pick[i]); if (validEnt(e)) interactPanel(e, chQuote(pick[i][2])); };
  pick.forEach((o, i) => { on['lyp_p' + i] = go(i); });
  headOpen({ kind: 'ent', e, sub: 0, line: lines.join('\n'), rows() { return [pick.map(lypPick)]; }, on });
}
function lypShow(e, k) {
  const V = LY_WHO[e.def].ev[k];
  lypPlay(e, V.lines, V.pick, (o) => {
    const r = lyRec(e.def); (r.lypE || (r.lypE = {}))[k] = 1; r.lypEd = day(); log(`【${V.t}】`, 'good'); if (o[1]) { UI.emote(e, '♥'); lyAdd(e.def, o[1], 'scene'); }
    if (k === 6 && !lyStage(e.def)) log(S.flags.lypKnot ? '想說的話，帶著同心結去說。' : '想說的話該怎麼說，找個客棧老闆問問。', 'sys');
  });
}
{ const F0 = interactPanel; interactPanel = function (e, line) {
  if (!S || !e || e.k !== 'npc' || lyOff()) return F0.apply(this, arguments);
  if (!lypEnt(e) || !lypAwake(e)) { F0.apply(this, arguments); if (!line) lypHint(e); return; }
  const o = lypOut(); if (o && o.d === e.def && o.at && !line) return lypArrive(e);
  const first = lypMeet(e); if (!line) { const k = lypScene(e); if (k) return lypShow(e, k); }
  LYP_HI = first && !line ? { e } : null; try { F0.apply(this, arguments); } finally { LYP_HI = null; }
}; }

/* ---------- 送禮：跟現成的同一顆；一天頭一份才算情 ---------- */
const lypLike = (def, id) => { const W = LY_WHO[def]; for (const k of ['love', 'like', 'hate']) if ((W[k] || []).includes(id)) return k; return 'plain'; };
const lypBorn = (def) => { const b = LY_WHO[def].born; return !!b && SHL_TIME.seasonOf(S.t) === b[0] && SHL_TIME.dayOfSeason(S.t) === b[1]; };
{ const F0 = giveGift; giveGift = function (e, idx) {
  const it = P.inv[idx], n0 = it && it.n, id = it && it.id;
  if (id === 'lyp_knot' && e.k === 'npc') return log('同心結不隨手送人，要當面說清楚。');
  const r = F0.apply(this, arguments);
  if (!it || !lypEnt(e) || (P.inv[idx] === it && it.n === n0)) return r;
  const def = e.def, k = lypLike(def, id), R0 = lyRec(def); (e.know || (e.know = {}))[id] = LYP.KNOW[k];
  if (R0.lypG === day()) return r;
  R0.lypG = day(); const b = lypBorn(def); lyAdd(def, lypGain(def, LYP.GIFT[k] * (b ? 2 : 1)), 'gift'); if (k === 'love') UI.emote(e, '♥');
  log(`${DEF[def].n}：${chQuote((b && k !== 'hate' ? '你記得今天是我生辰？' : '') + lypFill(def, 'gift', k))}`, 'npc'); return r;
}; }

/* ---------- 邀約 ---------- */
const lypClock = (m) => `${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
const lypSpots = (def) => LY_WHO[def].spot || [];
const lypDateLeft = (def) => { const d = (lypHas(def) || {}).lypD; return d ? Math.max(0, d + LYP.DATE_CD - day()) : 0; };
// 去不了的理由（可以去回 ''），附上什麼時候可以
function lypWhy(e, i) {
  const d = DEF[e.def], at = lypSpots(e.def)[i], wx = SHL_TIME.weatherHere(S.t), h = d.shop && SHL_DATA.BUILDINGS[d.shop] && SHL_TIME.hoursOf(SHL_DATA.BUILDINGS[d.shop]);
  if (P.wanted) return '差役在找你。先把事情了了，再來找我。';
  if (e.yf || e.follow) return '我們不是正走著嗎？';
  if (whmBusy(e)) return '手上有點事，等我一會兒。';
  if (lypFestBusy()) return '今天過節，走不開。過了節再去。';
  if (/downpour|blizzard/.test(wx)) return `${wx === 'blizzard' ? '這麼大的雪' : '這麼大的雨'}，走不了。停了再來找我。`;
  if (d.shop && h && isOpen(d.shop)) return `鋪子要顧。${lypClock(h[1])} 以後再來。`;
  if (d.shop && !h && lypSlot() === 'day') return '白天要顧著這裡。17:00 以後再來。';
  if (at[3] && at[3] !== 'any' && at[3] !== lypSlot()) return `${at[2]}要${LYP_WHEN[at[3]]}去才好。${LYP_HOUR[at[3]]}來找我。`;
  return '';
}
function lypGo(e, i) {
  lyS().lypOut = { d: e.def, i, t0: S.t, m: mapId() }; e.follow = 1; e.mercUntil = 0; e._path = null; UI.emote(e, '♥');
  log(`${DEF[e.def].n}跟你去${lypSpots(e.def)[i][2]}。看小地圖黃點。`, 'good'); refreshHUD();
}
// 自己回去：走原本的作息回家
function lypHome(e, why) {
  if (S.ly) delete S.ly.lypOut; if (e) { e.follow = 0; e._path = null; if (HEAD && HEAD.e === e && why) headClose(); }
  if (why && e) log(`${DEF[e.def].n}${why}，自己先回去了。`, 'sys'); refreshHUD();
}
function lypArrive(e) {
  const o = lypOut(), def = e.def, W = LY_WHO[def], r = lyRec(def), L = W.date || [], n = r.lypC || 0; o.at = 1; UI.stopAuto();
  lypPlay(e, [chQuote(L.length ? L[n % L.length] : lypTemp(def, LYP_GEN.date))], (W.dp && W.dp[o.i]) || LYP_GEN.pick, (c) => {
    r.lypC = n + 1; r.lypD = day(); lypHome(e); log(`跟${DEF[def].n}一起去了${lypSpots(def)[o.i][2]}。`, 'good'); lyAdd(def, lypGain(def, LYP.DATE + c[1]), 'date'); UI.emote(e, '♥');
  });
}
function lypStep() {
  if (!S || !P || S.over || !S.ly || lyOff()) return; if (S.ly.lypDay !== day()) lypDaily();
  const o = lypOut(); if (!o) return; const e = o.m === mapId() ? lyEnt(o.d) : null;
  if (!e || !e.follow || !lypIs(o.d) || S.arrest) return lypHome(e, e && e.st === 'n' ? '有事' : '');
  const at = lypSpots(o.d)[o.i];
  if (S.t - o.t0 > LYP.DATE_MIN) return lypHome(e, '等得久了');
  if (mdist(e, P) > LYP.DATE_FAR) return lypHome(e, '跟不上你');
  if (!o.at && !HEAD && !PANEL && !P._away && mdist(P, { x: at[0], y: at[1] }) <= LYP.DATE_AT && mdist(e, P) <= 2) lypArrive(e);
}
// 一天一次：同行一天加一點；在一起以後太久沒說話，慢慢淡（不低於四顆心；成親以後由 wed_life.js 管）
function lypDaily() {
  const s = lyS(), d0 = s.lypDay, d = day(), f = yfCur(), c = lyCur(); s.lypDay = d; if (!d0) return;
  if (f && lypEnt(f) && lyRec(f.def).lypB !== d) { lyRec(f.def).lypB = d; lyAdd(f.def, lypGain(f.def, LYP.BUDDY), 'buddy'); }
  if (!c || lyStage(c) > 2) return; const r = lyRec(c), n = d - Math.max(d0, (r.lypT || s.since) + LYP.IDLE - 1);
  if (n > 0 && r.p > LYP.IDLE_LO) lyAdd(c, Math.max(LYP.IDLE_N * n, LYP.IDLE_LO - r.p), 'idle');
}
{ const F0 = passTime; passTime = function () { const r = F0.apply(this, arguments); hookRun(lypStep); return r; }; }
{ const F0 = gotoMap; gotoMap = function () { const o = lypOut(); if (o) lypHome(lyEnt(o.d), '不出遠門'); return F0.apply(this, arguments); }; }
{ const F0 = drawMini; drawMini = function () { F0.apply(this, arguments); const o = lypOut(); if (o && !o.at && o.m === mapId() && LY_WHO[o.d]) { const at = lypSpots(o.d)[o.i]; wayDot(at[0], at[1]); } }; }

/* ---------- 表白、分開、同心結 ---------- */
const lypTellOk = (def) => lyHearts(def) >= 6 && !!((lypHas(def) || {}).lypE || {})[6] && lyFree() && !lypBadName();
const lypTellWait = (def) => { const n = (lypHas(def) || {}).lypN; return n ? Math.max(0, n + LYP.TELL_CD - day()) : 0; };
function lypTell(e) {
  const def = e.def, T = LY_WHO[def].tell || {}; if (!lyFree() || lypTellWait(def) || !countItem('lyp_knot')) return '';
  if (lypTellOk(def) && lySet(def, 1, 'tell')) { takeItems('lyp_knot', 1); UI.emote(e, '♥'); return chQuote(T.yes || LYP_GEN.yes); }
  lyRec(def).lypN = day(); return chQuote(T.no || LYP_GEN.no);
}
const lypInn = (e) => !!e && e.k === 'npc' && !childIs(e) && !lyIs(e.def) && (!!DEF[e.def].inn || /inn/.test(DEF[e.def].shop || ''));
const lypWish = () => !!S.ly && lyFree() && Object.keys(S.ly.h).some(d => lypIs(d) && lyHearts(d) >= 4);
// 客棧老闆提起這個風俗（一次）
function lypHint(e) {
  if (S.flags.lypKnot || !lypInn(e) || !lypAwake(e) || P.wanted || !lypWish() || !HEAD || HEAD.e !== e || heartMark(e)) return;
  S.flags.lypKnot = 1; HEAD.line = '「心裡有人了？我們這兒的老規矩：兩股紅繩編個同心結，墜一顆玉珠，當面交給人家。我這裡就有編好的。」'; headRender();
}

/* ---------- 頭上的按鈕：一顆，照走到哪一步換；按了展開成一圈 ---------- */
Object.assign(HB, { lyp_go: ['lyp_hua', '邀約'], lyp_tell: ['lyp_knot', '表白'], lyp_date: ['ui_explore', '邀約'], lyp_part: ['a_retreat', '分開'], lyp_home: ['a_retreat', '先回去'], lyp_buy: ['lyp_knot', '同心結'], lyp_p0: ['ui_talk', '一'], lyp_p1: ['ui_talk', '二'] });
const lypTellOpt = (def) => ({ act: 'lyp_tell', label: '表白', extra: '帶著同心結去說' });
function lypMain(e) {
  const def = e.def, o = lypOut(); if (o && o.d === def) return { act: 'lyp_home', label: '先回去', extra: '下回再約' };
  if (lyCur() && lyCur() !== def) return null;
  if (countItem('lyp_knot') && lypTellOk(def) && !lypTellWait(def)) return lypTellOpt(def);
  return lyHearts(def) >= 4 || lyStage(def) ? { act: 'lyp_go', label: '邀約', extra: '一起出去走走' } : null;
}
function lypOpts(e, atk) {
  const def = e.def, w = lypDateLeft(def), o = lypSpots(def).map((q, i) => ({ act: 'lyp_date', arg: i, label: q[2], extra: w ? `${w} 天後再約` : LYP_WHEN[q[3] || 'any'], dis: !!w, cls: 'new lypk' }));
  if (!lyStage(def) && lyFree() && countItem('lyp_knot')) { const n = lypTellWait(def); o.push(Object.assign(lypTellOpt(def), n ? { dis: 1, extra: `${n} 天後才能再問` } : null)); }
  if (lyStage(def) === 1) o.push({ act: 'lyp_part', label: '分開', extra: atk ? '再按一次就分開' : '我們還是分開吧', cls: atk ? 'danger new' : '' });
  return o;
}
WK_TALK.push((e) => { if (!lypEnt(e) || !lypAwake(e)) return []; const o = lypMain(e); return o ? [o] : []; });
WK_TALK.push((e) => (S.flags.lypKnot && !lyOff() && lypInn(e) && lyFree() && lypWish() && !countItem('lyp_knot') ? [{ act: 'lyp_buy', label: '同心結', extra: `${LYP.KNOT} 兩`, dis: P.gold < LYP.KNOT }] : []));
{ const F0 = talkOpts; talkOpts = function (e, sub, atk) { return sub === 5 ? lypOpts(e, atk) : F0.apply(this, arguments); }; }
{ const F0 = eyesOn; eyesOn = function () { return HEAD && HEAD.sub === 5 && !(ACT && ACT.crime) ? false : F0.apply(this, arguments); }; }
// 選項字長，直接寫在鈕上（別的鈕照舊：圖下兩個字）
{ const F0 = hbHTML; hbHTML = function (o) { const h = F0.apply(this, arguments); return /\blypk\b/.test(o.cls || '') ? h.replace(/<span class="lb">.*<\/span><\/button>$/, `<span class="lb"><b>${esc(o.label)}</b>${o.extra ? `<small>${esc(o.extra)}</small>` : ''}</span></button>`) : h; }; }
Object.assign(WK_ON, {
  lyp_go() { this.sub = 5; this.atk = 0; },
  lyp_date(e, i) { i = +i; if (!lypSpots(e.def)[i] || lypDateLeft(e.def)) return; const w = lypWhy(e, i); this.sub = 0; if (w) { this.line = chQuote(w); return; } headClose(); lypGo(e, i); },
  lyp_home(e) { headClose(); lypHome(e, '說好下回再去'); },
  lyp_tell(e) { const l = lypTell(e); this.sub = 0; if (l) this.line = l; },
  lyp_part(e) { if (!this.atk) { this.atk = 1; return; } this.sub = this.atk = 0; if (lySet(e.def, 0, 'part')) lyAdd(e.def, LYP.PART, 'part'); this.line = chQuote(LYP_GEN.part); },
  lyp_buy() { if (P.gold < LYP.KNOT) { this.line = '「銀兩不夠。先欠著可不行，這是心意。」'; return; } P.gold -= LYP.KNOT; addItem('lyp_knot', 1); log(`花 ${LYP.KNOT} 兩買了同心結。`, 'good'); this.line = '「拿好。話要自己說，結只是陪著你。」'; UI.refresh(); }
});

/* ---------- 傷了他：歸零、分開、不再是對象；當他的面做壞事：扣 ---------- */
DEED_HOOKS.push((kind, o) => {
  if (!S || lyOff()) return; const v = o.victim;
  if (lypEnt(v) && kind !== 'steal' && LYP.BAD[kind]) lypEnd(v);
  else if (lypEnt(v) && kind === 'steal' && o.witnesses.includes(v)) lyAdd(v.def, LYP.STEAL_ME, 'bad');
  if (LYP.BAD[kind]) for (const w of o.witnesses) if (w !== v && lypEnt(w) && lyPts(w.def)) lyAdd(w.def, LYP.BAD[kind], 'bad');
});
{ const F0 = threaten; threaten = function (e) { if (lypEnt(e)) lypEnd(e); return F0.apply(this, arguments); }; }
{ const F0 = drugIt; drugIt = function (e, go) { if (go && lypEnt(e) && countItem('r_mh')) lypEnd(e); return F0.apply(this, arguments); }; }
{ const F0 = provoke; provoke = function (e) { if (lypEnt(e) && !e.yf) lypEnd(e); return F0.apply(this, arguments); }; }
{ const F0 = spellFx; spellFx = function (id, e) { if (lypEnt(e) && !e.yf) lypEnd(e); return F0.apply(this, arguments); }; }

/* ---------- 在一起的人不會死、不會換掉：撐不住就回家歇幾天 ---------- */
function lypRest(e) {
  // 配偶搬到你家了（wed_life.js）就回你家歇
  const d = DEF[e.def], s = lySpouse() === e.def && jiaSite(e.def), b = (s && mapId() === s.map && jiaSpot(s)) || d.bed || d.pos;
  if (HEAD && HEAD.e === e) headClose(); if (lypOut() && lypOut().d === e.def) lypHome(e);
  Object.assign(e, { hp: e.mhp, st: 'n', anger: 0, follow: 0, dead: 0, down: null, ko: 0, _path: null, hurt: day() + LYP.REST }); e.bleed = e.poison = e.brk = 0; delete e.el;
  placeNear(e, b[0], b[1]); log(`${d.n}撐不住，先回去歇 ${LYP.REST} 天。`, 'bad'); UI.refresh();
}
const lypSafe = (e) => lypEnt(e) && !e.yf && (lyStage(e.def) > 0 || (!!lypOut() && lypOut().d === e.def));
{ const F0 = killEnt; killEnt = function (e, by) { if (by === P && lypEnt(e) && !e.yf) lypEnd(e); return lypSafe(e) ? lypRest(e) : F0.apply(this, arguments); }; }
{ const F0 = knockDown; knockDown = function (e) { return lypSafe(e) ? lypRest(e) : F0.apply(this, arguments); }; }
// 四顆心起就不會自己調走、告老、病故（好不容易熟了的人不要忽然換掉）；被殺、時疫只護在一起的
const lypKeep = (id, cause) => lypIs(id) && (lyStage(id) > 0 || (lyHearts(id) >= 4 && !['player', 'world', 'plague'].includes(cause)));
{ const F0 = seatLeave; seatLeave = function (id, why, cause) { return lypKeep(id, cause) ? undefined : F0.apply(this, arguments); }; }
{ const F0 = tyRecFill; tyRecFill = function (id, who) { return lypKeep(who) ? seatFill(id) : F0.apply(this, arguments); }; }
{ const F0 = yhoHold; yhoHold = function (id) { return lypKeep(id) || F0.apply(this, arguments); }; }

// 時疫挑死者跳過跟著你的人（evt_plague.js pgDie）：在一起的人也照那樣跳過
{ const F0 = pgDie; pgDie = function () { const c = lyCur(), e = c && seatEnt(c), f = e && e.follow; if (e) e.follow = 1; try { return F0.apply(this, arguments); } finally { if (e) e.follow = f; } }; }

/* ---------- 採藥順手摘一把野花 ---------- */
{ const F0 = gatherYield; gatherYield = function (d) { const n = F0.apply(this, arguments); if (d.kind === 'herb' && !lyOff() && wr('lyphua:' + S.t, day(), 0) < .15) { addItem('lyp_hua', 1); log('順手摘了一把野花。', 'good'); } return n; }; }

/* ---------- 一覽（角色面板「夥伴」頁的一段）、說明 ---------- */
const lypBornTx = (def) => { const b = LY_WHO[def].born; return b ? `${LN_SSN_N[b[0]]}季第 ${b[1]} 日` : ''; };
function lypCard(def) {
  const e = lyEnt(def) || { k: 'npc', def, aff: 30, hp: 1, mhp: 1, st: 'n' }, st = lyStage(def), M = MAPS[LY_WHO[def].map || DEF[def].map || 'wild'];
  return `<div class="pwc"><img class="pwface" src="${portraitURL(e, 'calm')}" alt=""><div class="pwci"><div class="pwch"><b>${esc(DEF[def].n)}</b><small>${esc(M.name)}${st ? '・' + LYP_ST[st] : ''}</small></div><div class="pwch">${lypHeartsHTML(def)}</div><div class="yfr"><small>生辰</small>${lypBornTx(def)}${lypBorn(def) ? '・就是今天' : ''}</div></div></div>`;
}
pwTabAdd(() => {
  const L = lyOff() || !S.ly ? [] : Object.keys(S.ly.h).filter(d => lypIs(d)); if (!L.length) return '';
  L.sort((a, b) => lyStage(b) - lyStage(a) || lyPts(b) - lyPts(a)); return `<div class="sec">情緣</div><div class="pwcs">${L.map(lypCard).join('')}</div>`;
});
{ const G = HELP_GROUP.find(g => g.includes('人情與位子')); G.splice(G.indexOf('人情與位子') + 1, 0, '情緣'); }
HELP_LEAD['情緣'] = '跟有些人能慢慢熟成一對：名字旁有十格小心的就是。角色面板的「夥伴」頁看。';
{ const F0 = helpPages; helpPages = function () {
  const p = F0.apply(this, arguments); if (lyOff()) return p;
  p.push(['情緣', kv([['心', '有些人名字旁有十格小心。每天說說話、送對禮、了了他的心事、一起過節，心就會滿。生辰當天送禮加倍'],
    ['邀約', '四顆心起可以約他出去走走，三天一次。到了地方陪他說幾句'],
    ['表白', '六顆心、看過他心裡的話，帶著同心結去說。同心結問客棧老闆。被婉拒就過七天再問'],
    ['在一起', '一次只跟一個人。十天沒說話，情會慢慢淡。分開後三十天內不能再跟人交往'],
    ['別傷人', '當他的面打人、偷東西，情會掉。對他動手、下藥、威嚇，就再也回不來了']])]); return p;
}; }
