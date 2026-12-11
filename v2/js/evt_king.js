'use strict';
/* V2-SB 大事件・獸王出山（SPEC-V2-CAL 第 2 節第 3 列）。共用的 ev2* 在 evt_flood.js；最後一段是三件合寫的說明頁「大事件」。
 * 時節：秋第 20 日以後每天擲；或一年內灰窯鎮受創（mil_dark.js 的 kaS().hurt，獸潮破城、春汛、旱年都算）三次以上，任何時候都擲。一年最多一次。
 * 階段：異兆 2 日 → 三波獸潮 5 日 → 找巢 2 日 → 決戰 1 日（約 10 日）。
 *   異兆：南門外出現比臉盆大的腳印，鎮民說山裡有東西下來了。
 *   三波獸潮：第 1、3、5 天各一波（接 fest.js 的獸潮：那天 tideOn()，每個野獸窩再多一隻、比平常硬）；木柵上站滿一排兵。
 *     一波裡在灰窯原打倒 3 頭野獸算守住；沒打滿看守軍（駐軍檔次，比平常難 15%），守不住灰窯鎮受創一天。
 *   找巢：南門外有合獸門的追蹤人，跟他追（兩小時）就找到；或自己循著腳印走（一個印子半小時，循三個找到）。找到了枯骨獸徑那頭露出巢穴入口。
 *   決戰：還沒找到的話，山君自己出了巢。撞巢穴入口進去殺牠（山君＋兩頭灰髯狼；半血狂怒時長嘯再喚兩頭狼）；
 *     暗路：帶兩塊生肉把牠引去斷路幫的地盤（中惡，有人看見破曉記你一筆）。三波獸潮時破曉營營房空著，可以撬軍需箱（偷竊）。
 *   跟平常的獸潮（攻城，mil_dark.js 那一套）互相排除：那邊正撲著灰窯時，這邊的波次順延一天（這一段多一天）；這邊三波那幾天，那邊的獸潮順延；
 *     獸王的波次自己擲守不守得住，不再走 mil_dark.js 的破城那一擲（S.tide.king 記是哪一天的波次）。各記一句世間誌。
 * 結局：山君授首（殺了、破城 ≤1 次）、血戰退獸（殺了但破城多）、禍水西引（引走了）、山君橫行（沒管：兩鎮受創、接下來一季獸潮間隔縮短四成）。
 * 存檔：S.evt.cur.d；S.evt.x.kg = { yr, hurts[] 受創的日子, last 上次記到的受創日, short 獸潮間隔縮短到哪天, cut 已縮過的那一次 }。物品 bk_fang（山君獠牙）；敵人 bk_king。 */
const KNG = {
  ST: [['omen', '異兆', 2], ['wave', '三波獸潮', 5], ['seek', '找巢', 2], ['fight', '決戰', 1]],
  P: 0.05, HURT_P: 0.04, FROM: 20, HURTS: 3, NEED: 3, DEF_CUT: 0.15, TRACK: 3, HIRE: 10, MEAT: 2, SHORT: [30, 0.6], BOX: [20, 35]
};
const KNG_AT = { gate: [[80, 48], [88, 50], [79, 52]], trail: [[78, 58], [68, 59], [58, 59], [48, 60], [40, 61], [30, 62], [22, 64], [16, 66]], nest: [10, 70], tracker: [86, 47],
  wall: [76, 77, 78, 79, 80, 81, 86, 87, 88, 89, 90, 91].map(x => [x, 43]), box: [64, 21] };
FOE.bk_king = { name: '山君', g: '君', ic: 'boar', lv: 45, hp: 150, dmg: [9, 13], heavy: [22, 30], spd: 10, armor: 5, boss: true, beast: true, pat: ['atk', 'charge', 'bleed', 'atk', 'guard', 'charge'], skin: [2, 3], meat: [2, 3], silver: [20, 40] };
ITEMS.bk_fang = { n: '山君獠牙', t: 'goods', v: 90, w: 1, ic: 'beast_core', desc: '比手掌還長的獠牙，根上還帶著血。合獸門、皮匠鋪都搶著收；掛在身上，山裡的狼見了都繞路。' };
const kngEv = () => ev2Ev('king');
const kngSt = (e) => KNG.ST[e.st][0];
const kngX = () => ev2X('kg', { yr: -1, hurts: [], last: 0, short: 0, cut: 0 });
let KNG_POS = null;   // 腳印與巢的格子：第一次在灰窯原時找好空地（地形不變）
function kngPos() {
  if (KNG_POS || mapId() !== 'wild') return KNG_POS;
  const f = (p) => ev2Free(p[0], p[1], 4) || p;
  return (KNG_POS = { gate: KNG_AT.gate.map(f), trail: KNG_AT.trail.map(f), nest: f(KNG_AT.nest), tracker: f(KNG_AT.tracker) });
}
let KNG_BOX = null;
const kngBox = () => KNG_BOX || (mapId() === 'guandao' ? (KNG_BOX = ev2Free(KNG_AT.box[0], KNG_AT.box[1], 3) || KNG_AT.box) : null);

function kngTry(d) {
  const X = kngX(), yr = SHL_TIME.yearOf(S.t); if (X.yr === yr) return null;
  const hurts = X.hurts.filter(h => d - h <= SHL_DATA.TIME.SEASON_DAYS * 4).length;
  const p = (SHL_TIME.seasonOf(S.t) === 2 && SHL_TIME.dayOfSeason(S.t) >= KNG.FROM ? KNG.P : 0) + (hurts >= KNG.HURTS ? KNG.HURT_P : 0);
  return p && ev2R('king', d) < p ? 'huiyao' : null;
}
// 一波結束：打滿 3 頭算守住；不然守軍擲（比平常難）
function kngWaveEnd(ev, d) {
  const x = ev.d, i = x.res.length; if (i >= x.wave) return;
  const t = twOf('huiyao'), p = clamp(SHL_DATA.WORLD.P_DEF[clamp(t.Geff, 0, 3)] - KNG.DEF_CUT, 0.05, 0.9);
  const held = x.wk[i] >= KNG.NEED || (window.EVT_ROLL ?? ev2R('kwave', d, i)) < p; x.res.push(held ? 1 : 0);
  if (held) evtLog(`【獸王】第 ${i + 1} 波獸潮${x.wk[i] >= KNG.NEED ? '叫你擋了下來' : '撞在木柵上，守軍擋住了'}。`, 'good');
  else { x.breach++; ev2Hurt('huiyao', 1); evtLog(`【獸王】第 ${i + 1} 波獸潮沖破了南門，灰窯鎮受創。`, 'bad'); if (onWild()) edgeFlash('rgba(160,60,30,.5)'); }
}
// 平常的獸潮正撲著灰窯（不是這件放出來的那一波）
const kngBusy = (d) => { const w = S.tide; return !!(w && w.end && d >= w.start && d <= w.end && w.king !== w.start); };
function kngWave(ev, d) {
  const x = ev.d; if (x.tried === d) return; x.tried = d;   // 進這一段那天 enter 與 day 都會叫
  if (kngBusy(d)) {   // 順延：這一段多一天
    ev.sd++; evtLog('【獸王】南門外的獸潮還沒退，山君的獸群在山裡多等了一天。', false);
    if (!x.waitN) ev2Chron('灰窯鎮正擋著一波獸潮，山君的獸群在山裡按兵不動，等了一天才下山。'); x.waitN = (x.waitN || 0) + 1; return;
  }
  const w = S.tide || (S.tide = { next: 0, start: 0, end: 0 });
  w.start = d; w.end = d; w.next = d + 30; w.king = d; x.wave++; x.wk.push(0);   // 接 fest.js 的獸潮：這天 tideOn()；平常那一輪等這件過了再排
  evtLog(`【獸王】第 ${x.wave} 波獸潮來了！山裡的東西被趕著往下衝。（在灰窯原打倒 ${KNG.NEED} 頭算守住這一波）`, 'bad');
}
function kngEnter(ev, i, d) {
  const k = KNG.ST[i][0], x = ev.d;
  if (k === 'omen') { kngX().yr = SHL_TIME.yearOf(S.t); evtLog('【獸王】南門外的泥地上出現比臉盆還大的爪印。合獸門的人說：山君出山了。', 'bad'); }
  if (k === 'wave') kngWave(ev, d);
  if (k === 'seek') { kngWaveEnd(ev, d); evtLog('【獸王】三波過去了。合獸門的追蹤人在南門外等人，要去找山君的巢。'); }
  if (k === 'fight' && !x.found) { x.found = 1; evtLog('【獸王】沒人找得到巢——山君自己出來了，枯骨獸徑那頭整夜咆哮。巢穴入口就在獸徑盡頭。', 'bad'); }
}
// 三波：放一波、隔天收，再放下一波（順延的日子照樣往後排）；第三波在進「找巢」時收
function kngDay(ev, d) {
  const x = ev.d; if (kngSt(ev) !== 'wave' || x.tried === d) return;   // 一天只做一件：放一波、收一波、或順延
  if (x.wave > x.res.length) { x.tried = d; kngWaveEnd(ev, d); } else if (x.wave < 3) kngWave(ev, d);
}
function kngEnd(ev, d) {
  const x = ev.d, X = kngX();
  const res = x.killed ? (x.breach <= 1 ? 'held' : 'hard') : x.lured ? 'hard' : 'grim', name = x.killed ? (res === 'held' ? '山君授首' : '血戰退獸') : x.lured ? '禍水西引' : '山君橫行';
  if (res === 'grim') { ev2Hurt('huiyao', 4); ev2Hurt('duyin', 6, -1, -1); X.short = d + KNG.SHORT[0]; }
  ev2Chron({ 山君授首: '山君出山，被人追進巢裡斬了，獠牙掛在鎮衙門口', 血戰退獸: '山君出山，南門破了幾回，最後總算斬了牠', 禍水西引: '山君出山，不知被誰引去了斷路幫的地盤', 山君橫行: '山君出山沒人收拾，灰窯、渡陰都受了創' }[name] + '。');
  return { res, name, line: `山君出山（${name}）。三波獸潮破城 ${x.breach} 次、你打倒野獸 ${x.kills} 頭${x.killed ? '，親手斬了山君' : x.lured ? '，你把牠引去了斷路幫的地盤' : ''}${x.box ? `；撬了空營的軍需箱` : ''}。` };
}
EVT_DEFS.king = {
  n: '獸王出山', stages: KNG.ST.map(([k, n, days]) => ({ k, n, days })),
  roll: kngTry,
  start(ev) { Object.assign(ev.d, { wave: 0, wk: [], res: [], breach: 0, kills: 0, found: 0, track: [], hired: 0, killed: 0, lured: 0, box: 0 }); },
  enter: kngEnter, day: kngDay, end: kngEnd,
  dawn(d) {   // 記受創的日子（觸發用）
    const X = kngX(), h = S.ka ? S.ka.hurt : 0; if (h > X.last) { X.last = h; X.hurts.push(d); X.hurts = X.hurts.filter(t => d - t <= 120); }
  },
  towns: () => ['huiyao', 'duyin'],
  tag: (ev) => `山君出山・${KNG.ST[ev.st][1]}${kngSt(ev) === 'wave' ? `・第 ${ev.d.wave} 波` : ''}${ev.d.found && !ev.d.killed ? '・巢已找到' : ''}`,
  what: (ev) => ({ omen: '南門外有大腳印。幾天內獸潮要一波一波來。', wave: `第 ${ev.d.wave} 波獸潮：在灰窯原打倒 ${KNG.NEED} 頭野獸守住這一波。`, seek: ev.d.found ? '巢找到了：枯骨獸徑盡頭，撞入口進去。' : '跟南門外合獸門的人去追，或自己循著腳印找巢。', fight: '決戰：巢穴入口在枯骨獸徑盡頭。今天不殺牠，兩鎮都要受創。' })[kngSt(ev)],
  rumor(ev) { return { omen: '聽說灰窯南門外有比臉盆還大的爪印，合獸門的人說是山君。', wave: '灰窯那邊的獸潮一波接一波，木柵上站滿了兵。', seek: '合獸門在找山君的巢，說在枯骨獸徑那頭。', fight: '山君就在枯骨獸徑盡頭的巢裡，誰敢進去？' }[kngSt(ev)]; },
  notice: (ev) => ['山君出山', { omen: '山裡有大東西下來了。獸潮期間鎮外小心。', wave: `擊退獸潮：每一波在灰窯原打倒 ${KNG.NEED} 頭野獸。破曉營調兵上了木柵。`, seek: `懸賞找巢：南門外找合獸門的追蹤人（${KNG.HIRE} 兩）。斬山君者，鎮衙重賞。`, fight: '斬山君者，鎮衙重賞。巢穴在枯骨獸徑盡頭。' }[kngSt(ev)]],
  view(ev) {
    const x = ev.d;
    return ev2Num([['dogtag', '獸潮', `${x.wave}／3 波`], ['a_retreat', '破城', x.breach], ['bag', '你打倒', x.kills], ['ui_explore', '巢', x.found ? '找到了' : `循跡 ${x.track.length}／${KNG.TRACK}`], ['incense', '山君', x.killed ? '斬了' : x.lured ? '引走了' : '還在']])
      + `<p class="note">每波打倒 ${KNG.NEED} 頭算守住，不然看守軍。殺了山君、破城不超過一次是「山君授首」；破城多是「血戰退獸」；引走是「禍水西引」；決戰那天過了牠還在是「山君橫行」：兩鎮受創、接下來一季獸潮來得更密。</p>`;
  }
};

/* ---------- 獸潮：數你打倒的、窩裡多一隻；山君的掉落、狂怒時喚狼 ---------- */
const kngWaveOn = () => { const e = kngEv(); return !!(e && kngSt(e) === 'wave' && tideOn()); };
KILL_HOOKS.push((e) => {
  if (e.k !== 'mon' || !FOE[e.mon]) return;
  const ev = kngEv();
  if (e.mon === 'bk_king') {
    e.inv.push({ id: 'bk_fang', n: 1 }, { id: 'hide_fine', n: 2 }, { id: 'beast_core', n: 1 });
    if (!ev) return; ev.d.killed = 1; facRep('dawn', 8, '斬山君'); lawDeed('hold_tide', true); favorAdd(4, 'king', 'huiyao');
    const p = ev2Pay('huiyao', 60); log(`你斬了山君！鎮衙從財庫撥了 ${p} 兩重賞。`, 'good'); evtEnd(ev, day()); UI.refresh(); return;
  }
  if (ev && kngWaveOn() && FOE[e.mon].beast && onWild()) { ev.d.wk[ev.d.wave - 1]++; ev.d.kills++; }
});
{ const L0 = lairCap; lairCap = function (l) { return L0(l) + (S && S.evt && kngWaveOn() && FOE[l.m].beast && onWild() ? 1 : 0); }; }
{ const B0 = bossRage; bossRage = function (e) {
  const was = e.rage; B0(e);
  if (e.mon !== 'bk_king' || was || !e.rage) return;
  log('山君仰頭長嘯，林子裡應了兩聲狼嚎！', 'bad'); UI.float(e.x, e.y, '長嘯', '#ff4a3a');
  for (let i = 0; i < 2; i++) { const p = ev2Free(e.x + (i ? 2 : -2), e.y + 1, 3); if (p) spawnFoe('wolf', p[0], p[1]); }
}; }
// 山君橫行之後一季：獸潮間隔縮短四成
{ const T0 = tideDawn; tideDawn = function (d, say) {
  const ev = kngEv(), w0 = S.tide;
  if (ev && kngSt(ev) === 'wave' && w0 && !w0.end && d >= w0.next) {   // 三波那幾天：平常的獸潮順延
    w0.next = d + 1; if (!ev.d.holdN) ev2Chron('山君的獸群連著撲了灰窯幾回，平常那一輪獸潮讓了路，晚幾天才來。'); ev.d.holdN = (ev.d.holdN || 0) + 1;
  }
  T0(d, say); const w = S.tide; if (!w || !S.evt || !S.evt.x || !S.evt.x.kg) return; const X = kngX();
  if (X.short >= d && !w.end && w.next > d && X.cut !== w.next && !kngEv()) { w.next = d + Math.max(2, Math.round((w.next - d) * KNG.SHORT[1])); X.cut = w.next; }
}; }

// 獸王的波次不走破城那一擲（kngWaveEnd 自己擲過了）
{ const E0 = kaTideEnd; kaTideEnd = function (w0, d) { if (w0 && w0.king && w0.king === w0.start) { S.quests = S.quests.filter(q => q.kind !== 'tide'); return; } return E0(w0, d); }; }

/* ---------- 看得到的：腳印、巢、軍需箱；城牆上的兵；追蹤人 ---------- */
EV2_OBJ.push(() => {
  const ev = kngEv(), out = []; if (!ev) return out;
  const k = kngSt(ev), x = ev.d;
  if (mapId() === 'guandao' && k === 'wave' && !x.box) { const b = kngBox(); if (b) out.push([b[0], b[1], O.EV2_CBOX]); }
  if (mapId() !== 'wild') return out;
  const A = kngPos();
  if (k === 'omen' || k === 'wave') A.gate.forEach(([a, b], i) => out.push([a, b, O.EV2_PAW, i % 2]));
  if (k === 'seek' || k === 'fight') A.trail.forEach(([a, b], i) => out.push([a, b, O.EV2_PAW, i % 2]));
  if (x.found) out.push([A.nest[0], A.nest[1], O.EV2_NEST]);
  return out;
});
EV2_FX.push((now, x0, y0, x1, y1) => {
  const ev = kngEv(); if (!ev || mapId() !== 'wild' || ev.st < 1) return;
  for (const [a, b] of KNG_AT.wall) if (a >= x0 && a <= x1 && b >= y0 && b <= y1 + 1) ev2Wallman(a, b, now);
});
ev2Def('bk_tracker', '合獸門的追蹤人', '合獸門', { head: 'hood', hair: '#3a3028', skin: 2, body: 'tunic', cloth: '#5a6a4a', pants: '#3a3430', trim: '#8a7a5a' }, ['這爪印，少說四百斤。', '牠往西南去了，跟得上就走。'], { lvl: 8, brave: 1 });
EV2_ENT.push(() => { const ev = kngEv(); return ev && mapId() === 'wild' && kngSt(ev) === 'seek' && !ev.d.found ? { bktr: { def: 'bk_tracker', at: kngPos().tracker } } : {}; });
HB.bk_hire = ['ui_explore', '一起追']; HB.bk_ask = ['ui_talk', '問山君'];
DEF.bk_tracker.head = (e) => headOpen({ kind: 'ent', e, line: '「山君的巢不好找。跟我走一趟，兩個時辰，十兩銀子。」',
  rows() { return [[{ act: 'bk_hire', label: '一起追', extra: `${KNG.HIRE} 兩・2 小時・找到巢`, dis: P.gold < KNG.HIRE }, { act: 'bk_ask', label: '問山君' }, { act: 'ev2_bye', label: '走開' }]]; },
  on: {
    bk_hire() { const ev = kngEv(); if (!ev || P.gold < KNG.HIRE) return; P.gold -= KNG.HIRE; ev.d.hired = 1;
      ev2Work(120, '追蹤', () => { ev.d.found = 1; facRep('dawn', 1, '找到山君的巢'); log('合獸門的人帶著你循著爪印一路往西南，在枯骨獸徑盡頭的亂石間找到一個黑洞：山君的巢。', 'good'); evtLog('【獸王】山君的巢找到了，在枯骨獸徑盡頭。', false); }); },
    bk_ask() { this.line = '「一身灰黑斑紋，額上一道白。牠急了會長嘯喚狼。帶夠藥，別一個人硬碰。」'; headRender(); },
    ev2_bye() { headClose(); }
  } });

/* ---------- 撞上去：循跡、進巢或引走、撬軍需箱 ---------- */
ODEF[O.EV2_PAW].hint = (k) => { const ev = kngEv(); return ev && kngSt(ev) === 'seek' && !ev.d.found ? ev2H('循跡', '半小時', `循了 ${ev.d.track.length}／${KNG.TRACK} 個`) : { how: '撞上去', act: '看', t: '', st: '比臉盆還大的爪印', off: true, need: '' }; };
ODEF[O.EV2_PAW].go = (a, b) => {
  const ev = kngEv(), k = K(a, b); if (!ev || kngSt(ev) !== 'seek' || ev.d.found || ev.d.track.includes(k)) return;
  ev2Work(30, '循跡', () => {
    ev.d.track.push(k); gainProf('shan', 3, 20);
    if (ev.d.track.length >= KNG.TRACK) { ev.d.found = 1; log('爪印一路往西南：枯骨獸徑盡頭的亂石間，有一個黑洞。山君的巢。', 'good'); evtLog('【獸王】你自己循著爪印找到了山君的巢。', false); }
    else log(`爪印很新，往西南去了（${ev.d.track.length}／${KNG.TRACK}）。`);
  });
};
ODEF[O.EV2_NEST].hint = () => { const ev = kngEv(); return ev ? ev2H('進巢', '', '山君在裡頭・或帶生肉引走牠') : { how: '撞上去', act: '看', t: '', st: '空了的巢', off: true, need: '' }; };
ODEF[O.EV2_NEST].go = (a, b) => {
  const ev = kngEv(); if (!ev || !ev.d.found) return;
  if (S.ents.some(e => e.mon === 'bk_king' && !e.dead)) return log('山君就在洞口，先對付牠。', 'bad');
  const meat = countItem('meat');
  UI.choice('山君的巢', `洞裡一股腥臊，黑暗裡有兩點黃光。${meat < KNG.MEAT ? `（要引走牠得帶 ${KNG.MEAT} 塊生肉）` : ''}`, [
    ['進去殺牠', () => kngFight(a, b)],
    [`用 ${KNG.MEAT} 塊生肉引去斷路幫的地盤（中惡）`, meat >= KNG.MEAT ? () => kngLure(ev) : null]]);
};
function kngFight(a, b) {
  const p = ev2Free(a, b + 1, 3) || [a, b + 1], k = spawnFoe('bk_king', p[0], p[1]); k.boss = 1; k.st = 'h';
  for (let i = 0; i < 2; i++) { const q = ev2Free(a + (i ? 2 : -2), b + 1, 3); if (q) spawnFoe('wolf', q[0], q[1]); }
  log('黑洞裡亮起兩點黃光——山君撲了出來，身後跟著兩頭灰髯狼！', 'bad'); UI.float(p[0], p[1], '山君', '#ff4a3a'); UI.refresh();
}
function kngLure(ev) {
  ev2Work(60, '引獸', () => {
    takeItems('meat', KNG.MEAT); ev.d.lured = 1; const seen = witnesses().length > 0 || ev.d.hired;
    lawDeed('ev2_lure', seen); const R = twS().reg; R.crew = Math.max(0, R.crew - 2);
    if (seen) { facRep('dawn', -5, '引獸害人'); log('你拖著血淋淋的生肉，把山君引向西邊斷路幫的地盤……合獸門的人看在眼裡。', 'crime'); }
    else log('你拖著血淋淋的生肉，把山君引向西邊斷路幫的地盤。沒人看見。', 'crime');
    evtEnd(ev, day());
  }, { crime: 1 });
}
ODEF[O.EV2_CBOX].hint = () => ({ how: '撞上去', act: '撬軍需箱', t: '半小時', st: '兵都上了木柵・拿了算偷，破曉會記', off: false, need: '' });
ODEF[O.EV2_CBOX].go = () => { const ev = kngEv(); if (!ev || ev.d.box) return; const n = ri(KNG.BOX[0], KNG.BOX[1]);
  ev2Steal('撬軍需箱', 30, n, (seen) => { ev.d.box = 1; P.gold += n; addItem('pot_hp', 1, 1); if (seen) facRep('dawn', -6, '偷空營'); log(`營房空著，你撬開軍需箱摸走了 ${n} 兩軍餉和一瓶傷藥${seen ? '——被留守的兵看見了' : ''}。`, 'crime'); }); };

/* ---------- 說明頁：三件合一頁 ---------- */
{ const HP0 = helpPages; helpPages = function () {
  const p = HP0();
  p.push(['大事件', kv([
    ['春汛', `春第 ${FLO.DAYS[0]}–${FLO.DAYS[1]} 日，灰窯鎮；前一冬下過暴風雪更容易。水漲 3 → 潰堤 2 → 退水 3 日`],
    ['固堤', `水漲時撞南門外沙包堆扛沙包（1 小時，${FLO.PAY.bag} 兩）。潰堤那天有 ${FLO.NEED} 包就守住；不夠鎮南泡水、兩間店停業，鎮南與南門菜地的田泡水（長著的退 ${FLO.SET} 天、熟的減半）`],
    ['救人與清淤', `潰堤時撞木筏救屋脊上的人（1 小時，${FLO.PAY.raft} 兩）；退水後撞淤泥清（1 小時，${FLO.PAY.mud} 兩），清完店才開、自家田才長。淹水的地走起來慢`],
    ['石橋', `官道石橋斷（守住 ${FLO.BRIDGE[0]} 日、沒守住 ${FLO.BRIDGE[1]} 日）：過橋的乘黃車停，灰窯到官道驛站照跑`],
    ['旱年', `夏天，熱旱連來兩次之後。井水降 4 → 限水 5 → 祈雨 4 → 落雨 2 日。糧價 ×${DRO.PRICE}、採集減半、易起野火`],
    ['挖井與運水', `挖新井（2 小時，${DRO.PAY.dig} 兩，三回挖成）；運水車推水進鎮（1.5 小時，${DRO.PAY.haul} 兩）；薄荷收治中暑的人`],
    ['求雨', `限水起窯神廟前有壇：會祝術的自己上壇（一天一次，失敗耗氣又累）；不會的請術士（${DRO.HIRE} 兩，不成不退）。成了下三天雨`],
    ['獸王出山', '秋第 20 日以後，或一年灰窯受創三次。異兆 2 → 三波獸潮 5 → 找巢 2 → 決戰 1 日；跟平常的獸潮撞日互相順延'],
    ['守城與斬山君', `每波在灰窯原打倒 ${KNG.NEED} 頭算守住。找巢：跟合獸門的人走（${KNG.HIRE} 兩）或自己循爪印三個。進巢殺山君（半血長嘯喚狼），掉獠牙`],
    ['暗路', '春汛搬泡水的家當、高價賣糧；旱年裝水、偷水缸再高價賣；獸潮時撬空營軍需箱、用生肉把山君引去斷路幫地盤。偷照偷竊論；高價賣叫發災財'],
    ['不管', '澤國：灰窯受創、渡陰冷清、鎮南店多關；赤地：糧價、採集、野火撐到季末；山君橫行：兩鎮受創、下一季獸潮更密']])]);
  return p;
}; }
HELP_CAT['大事件'] = 1; HELP_LEAD['大事件'] = '春汛、旱年、獸王出山：什麼時候來、正路暗路怎麼插手、不管會怎樣。進行中的大事按 J 的「大事」頁看。';
