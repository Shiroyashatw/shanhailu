'use strict';
/* V2-HC 回饋與警示（照舊版 js/feel.js 重寫）
 * 1. 飽食、疲累、寒意、生命跨過「留意」「危險」兩級：寫一行白話日誌（帶背包裡有什麼能解、或去哪），回到安全再跨才再寫；
 *    危險級畫面邊緣紅色暈影、那一條與狀態牌閃。侵蝕（每 10 點）、通緝、負重往上跨檔時也寫一行。
 * 2. 橫幅（panel_fac.js facBanner，同一處出）：委託達成（寫回哪交）、交付、入會、升階、熟練度到整十、拿到稀有以上的東西。
 * 3. 危險行動先問一次：出鎮、露宿前照現在的飽食與寒意估這一趟會不會斷糧或凍僵（可關）。
 * 4. 倒下時列出死前最後兩條警示與「最後一次吃東西是幾小時前」。
 * 存檔 S.feel = { w {food,fat,cold,hp 已寫過的級}, tr {corrupt,wanted,load 上次的檔}, said {『food1』這類: 上次說的時刻（六個時辰內不重說）}, sat 上次的飽食, ate 最後一次吃東西的時刻, hist [{t, text}] 最近四條, askT 上次問的時刻 }，缺了就補。
 * 跨局的設定（引導三檔、危險行動要不要問）存 localStorage「shanhailu2.guide」，guide.js 也用。
 * 測試（window.ACT_FAST）裡不問，除非 window.GUIDE_FORCE。日誌一律等下一格畫面才寫（不插在動作自己的那一句後面，lastLog 照舊）。 */
document.head.insertAdjacentHTML('beforeend', `<style>
#feelvig { position: absolute; inset: 0; pointer-events: none; opacity: 0; transition: opacity .6s; box-shadow: inset 0 0 140px 36px rgba(176, 24, 20, .6); }
#app.feel-danger #feelvig { opacity: 1; animation: fvPulse 2.4s ease-in-out infinite; }
@keyframes fvPulse { 50% { opacity: .5; } }
#app.fw-hp #b-hp i, #app.fw-food #b-sat i, #app.fw-fat #b-fat i { box-shadow: inset 0 0 0 1px #f2b441; }
#app.fd-hp #b-hp i, #app.fd-food #b-sat i, #app.fd-fat #b-fat i { animation: fdBar .8s steps(2) infinite; }
#app.fd-food [data-tip="stage:food"], #app.fd-fat [data-tip="stage:fat"], #app.fd-cold [data-tip="stage:cold"] { animation: fdTag .8s steps(2) infinite; }
@keyframes fdBar { 50% { box-shadow: inset 0 0 0 2px #ff4a3a; } }
@keyframes fdTag { 50% { background: #7a1f19; color: #fff !important; border-color: #ff4a3a; } }
.feel-why { margin: 0; padding: 6px 12px; border-left: 3px solid var(--danger); background: #1a1214; font-size: 13px; color: #e8c9c0; display: grid; gap: 2px; }
@media (prefers-reduced-motion: reduce) { #app.feel-danger #feelvig { animation: none; } }
</style>`);
{ const v = document.createElement('div'); v.id = 'feelvig'; v.setAttribute('aria-hidden', 'true'); $('vig').after(v); }

const FEEL_KEYS = ['food', 'fat', 'cold', 'hp'];
// 兩級門檻取舊版 SURVIVAL_STAGES 裡已經有後果的階：餓了（不回血）＝留意、飢餓起＝危險；疲憊／力竭；寒顫／凍僵起；生命三成／一成五
const FEEL_LV = { food: { hungry: 1, starving: 2, out: 2 }, fat: { weary: 1, spent: 2 }, cold: { shiver: 1, numb: 2, frozen: 2 } };
const FEEL_RAW = ['meat', 'beast_meat', 'river_fish'];   // 生吃會鬧肚子（sick.js sickRaw），不拿來建議
// 7H（製作人定案）：斷糧掉血放慢，新角色開局不吃要撐過四天（char.js tickBody 讀這個；狀態說明 stip.js 讀 SURVIVAL_STAGES 的 fx.drain）
const STARVE_H = 1;
SHL_DATA.SURVIVAL_STAGES.food.find(x => x.id === 'out').fx.drain = STARVE_H;
// 斷糧以後一路變差的幾段（生命剩幾成），每段說一句；三成、一成五由 hp 那兩句接
const FEEL_STARVE = [[0.75, '你斷糧好一陣子了，手腳發軟，生命還剩{p}成。{eat}'], [0.5, '你餓得眼前發黑，走路打晃，生命只剩一半。{eat}']];
const FEEL_STR = {
  food: ['你有點餓了，飽食低於 30 就不再自然回血。{eat}', `你餓得發慌，飽食見底了，之後每小時掉 ${STARVE_H} 點生命。{eat}`],
  fat: ['你累了，出手不準、腳步發沉。去客棧住一晚，或鎮外按 R 露宿睡一覺。', '你累到極限了，每小時掉 2 點生命。現在就找地方睡。'],
  cold: ['你冷得發抖，走得慢，也不再自然回血。{warm}', '你凍得手腳發僵，每小時都在掉生命。{warm}'],
  hp: ['你傷得不輕，生命只剩三成。{heal}', '你命懸一線，再挨一下就可能倒下。{heal}'],
  eat: '背包裡有{name}，在背包裡選它按「吃」。', eatNow: '背包裡有{name}，按 I 吃。', noFood: '背包裡沒有吃的：老窯客棧有熱湯，天星分號有乾糧。',
  fire: '背包裡有柴，鎮外按 R 生火。', noFire: '回鎮進屋，或撿柴生火。',
  pot: '背包裡有{name}，喝了先止血。', noPot: '回鎮上歇著，窯神廟能治傷，回春藥鋪有藥。',
  corrupt: '侵蝕到了 {n}，生命上限少了 {n}。住客棧一晚 −10，或配鎮煞丹。',
  wanted: '你被盯上了：{name}。差役會照這個檔次來找你；到鎮衙繳罰金或自首，或者先躲遠一點。',
  load: '身上太重了：{name}，走得慢、累得快。賣掉一些，或放進客房的櫃子。',
  questDone: '委託達成：回{town}・{where}交付', claimed: '交付委託「{title}」，得銀 {n} 兩', join: '入會：{name}・{rank}', rank: '升階：{name}・{rank}',
  prof: '{name}熟練度到了 {lv}', rare: '得到{grade}：{name}',
  ask: '先停一下', askStarve: '飽食 {sat}，連背包裡的吃的只撐得了約 {h} 小時，這一趟會斷糧。', askFreeze: '照現在的天候，約 {h} 小時後會凍僵，身上的柴不夠生火。',
  askCampFreeze: '沒有火就睡，約 {h} 小時後會凍僵。', eatGo: '先吃{name}', go: '照走', sleep: '照睡', never: '以後別問',
  ate: '你最後一次吃東西是 {h} 小時前。'
};
const fx = (s, o) => String(s).replace(/\{(\w+)\}/g, (m, k) => (o[k] === undefined ? m : o[k]));
const feelTest = () => !window.ACT_FAST || !!window.GUIDE_FORCE;   // 測試裡預設不跳問句、醒來面板、上門

/* ---------- 跨局設定 ---------- */
const GUIDE_KEY = 'shanhailu2.guide';
let GKEY = null;
function guideKey() { if (!GKEY) { let o = null; try { o = JSON.parse(localStorage.getItem(GUIDE_KEY)); } catch (e) { o = null; } GKEY = Object.assign({ opt: 0, noAsk: 0, lives: 0 }, o || {}); } return GKEY; }
function guideKeySave() { try { localStorage.setItem(GUIDE_KEY, JSON.stringify(guideKey())); } catch (e) { /* 無痕或停用儲存：只記在這一頁 */ } }

/* ---------- 狀態 ---------- */
function feelS() {
  const F = S.feel || (S.feel = {});
  if (!F.w) F.w = {}; if (!F.tr) F.tr = {}; if (!F.hist) F.hist = [];
  if (F.sat === undefined) F.sat = P.sat; if (F.ate === undefined) F.ate = S.t;
  return F;
}
function feelLv(k) {
  if (k === 'hp') { const r = P.hp / maxHp(); return r <= 0.15 ? 2 : r <= 0.3 ? 1 : 0; }
  return FEEL_LV[k][stageOf(k, k === 'food' ? P.sat : k === 'fat' ? P.fat : P.cold || 0).id] || 0;
}
// 背包裡最頂飽的熟食（序號，沒有 −1）、吃的總飽食
function feelFoodIdx() { let b = -1, v = 0; P.inv.forEach((it, i) => { const I = ITEMS[it.id]; if (I && I.t === 'food' && I.sat > v && !FEEL_RAW.includes(it.id)) { v = I.sat; b = i; } }); return b; }
const feelFoodSum = () => P.inv.reduce((s, it) => { const I = ITEMS[it.id]; return s + (I && I.t === 'food' && I.sat > 0 && !FEEL_RAW.includes(it.id) ? I.sat * it.n : 0); }, 0);
const feelEat = (now) => { const fi = feelFoodIdx(); return fi >= 0 ? fx(FEEL_STR[now ? 'eatNow' : 'eat'], { name: ITEMS[P.inv[fi].id].n }) : FEEL_STR.noFood; };
function feelText(k, l) {
  const pot = P.inv.find(it => ITEMS[it.id] && ITEMS[it.id].heal > 0);
  return fx(FEEL_STR[k][l - 1], {
    eat: feelEat(k === 'food' && l === 2),
    warm: countItem('wood') + countItem('wood_wet') ? FEEL_STR.fire : FEEL_STR.noFire,
    heal: feelHurtBy() || (pot ? fx(FEEL_STR.pot, { name: ITEMS[pot.id].n }) : FEEL_STR.noPot)
  });
}
// 血是餓、累、凍掉的：先說那一樣怎麼解（喝藥止不了）
function feelHurtBy() {
  if (P.sat <= 0) return '是餓的：' + feelEat(1);
  if (P.fat >= 100) return '是累的：去客棧住一晚，或鎮外按 R 露宿睡一覺。';
  if (feelLv('cold') >= 2) return '是凍的：' + (countItem('wood') + countItem('wood_wet') ? FEEL_STR.fire : FEEL_STR.noFire);
  return '';
}
// 日誌等下一格畫面才寫：動作自己的那一句仍是最後一句（各處的 lastLog 照舊）
const FEEL_Q = []; let FEEL_RAF = 0;
function feelSay(text, c) { FEEL_Q.push([text, c]); if (!FEEL_RAF) FEEL_RAF = requestAnimationFrame(feelFlush); }
function feelFlush() { FEEL_RAF = 0; const q = FEEL_Q.splice(0); if (S && !S.over) for (const [t, c] of q) log(t, c); }

const FEEL_QUIET = 360;   // 同一句狀態提示多久內不再說（分鐘）
function feelRecent(F, key) { const m = F.said || (F.said = {}); if (S.t - (m[key] ?? -1e9) < FEEL_QUIET) return true; m[key] = S.t; return false; }
function feelCheck() {
  if (!S || !P || S.over) return;
  const F = feelS();
  if (P.sat > F.sat + 0.5) F.ate = S.t;
  F.sat = P.sat;
  for (const k of FEEL_KEYS) {
    const l = feelLv(k);
    if (!l) { F.w[k] = 0; continue; }
    if (l <= (F.w[k] || 0)) continue;
    F.w[k] = l; if (feelRecent(F, k + l)) continue;   // 在門檻上下來回（吃一口又掉回去）：同一句六個時辰內只說一次
    const text = feelText(k, l);
    F.hist.push({ t: S.t, text }); if (F.hist.length > 4) F.hist.shift();
    feelSay(text, 'bad');
  }
  // 斷糧後一段一段變差
  const sv = P.sat <= 0 ? FEEL_STARVE.filter(([r]) => P.hp / maxHp() <= r).length : 0;
  if (sv > (F.sv || 0) && !feelRecent(F, 'sv' + sv)) feelSay(fx(FEEL_STARVE[sv - 1][1], { p: '一二三四五六七八九'[Math.max(0, Math.floor(P.hp / maxHp() * 10) - 1)] || '不到一', eat: feelEat(1) }), 'bad');
  F.sv = sv;
  const tr = { corrupt: Math.floor((P.corrupt || 0) / 10), wanted: P.wanted || 0, load: loadTier() >= 2 ? loadTier() : 0 };
  for (const k in tr) {
    const v = tr[k], v0 = F.tr[k]; F.tr[k] = v;
    if (v0 === undefined || v <= v0 || (k === 'load' && feelRecent(F, k + v))) continue;   // 負重：撿起放下來回跨檔也只說一次
    feelSay(fx(FEEL_STR[k], { n: v * 10, name: k === 'wanted' ? tierName() : LOAD_NAME[v] }), 'bad');
  }
  feelClasses();
}
function feelClasses() {
  let any = false;
  for (const k of FEEL_KEYS) { const l = S && P && !S.over ? feelLv(k) : 0; app.classList.toggle('fw-' + k, l === 1); app.classList.toggle('fd-' + k, l === 2); if (l === 2) any = true; }
  app.classList.toggle('feel-danger', any);
}

/* ---------- 橫幅：每次畫 HUD 跟上一次比（S 換了＝讀檔、重來，只記底不出） ---------- */
let FBS = null;
const feelReady = (q) => q.status === 'done' || (q.status === 'active' && q.kind === 'collect' && countItem(q.item) >= q.need);
function feelSnap() {
  const o = { S, q: new Set(S.quests.filter(feelReady).map(q => q.id)), prof: {}, items: {}, guild: {} };
  for (const id in P.prof) o.prof[id] = P.prof[id].lv;
  for (const it of P.inv) { const g = gradeOf(it); if (g === 'rare' || g === 'legend') { const k = it.id + '|' + g; o.items[k] = (o.items[k] || 0) + it.n; } }
  if (typeof GKEYS !== 'undefined') for (const f of GKEYS) o.guild[f] = guildRank(f);
  return o;
}
function feelHandIn(q) {
  const t = qTown(q), g = q.giver && DEF[q.giver];
  if (!g && !q.fq && q.town !== 'poxiao' && q.kind !== 'deliver') return '委託達成：回任何一塊委託榜交付';   // 第 43 批：榜上的討伐、收購、地城，哪一塊榜都收
  return fx(FEEL_STR.questDone, { town: townName(t), where: g ? '找' + g.n : BLD[BIDX[Q_BOARD[t] || 'hy_board']].n });
}
function feelBanDiff() {
  if (!S || !P || S.over) { FBS = null; return; }
  const now = feelSnap(), was = FBS; FBS = now;
  if (!was || was.S !== S) return;
  for (const q of S.quests) if (now.q.has(q.id) && !was.q.has(q.id)) facBanner(feelHandIn(q), 'quest');
  for (const id in now.prof) { const a = was.prof[id] || 0, b = now.prof[id]; if (Math.floor(b / 10) > Math.floor(a / 10) && PROF[id]) facBanner(fx(FEEL_STR.prof, { name: PROF[id].name, lv: Math.floor(b / 10) * 10 })); }
  for (const k in now.items) if (now.items[k] > (was.items[k] || 0)) { const [id, g] = k.split('|'); facBanner(fx(FEEL_STR.rare, { grade: gradeName(g), name: ITEMS[id].n }), 'rare'); }
  for (const f in now.guild) { const a = was.guild[f], b = now.guild[f]; if (b > a) facBanner(fx(a < 0 ? FEEL_STR.join : FEEL_STR.rank, { name: GUILD[f].n, rank: GUILD[f].ranks[b] })); }
}
{ const qc0 = questClaim; questClaim = function (q, giver) {
  const st = q.status, g0 = P.gold; const r = qc0(q, giver);
  if (st !== 'claimed' && q.status === 'claimed') facBanner(fx(FEEL_STR.claimed, { title: q.title.replace(/ ×\d+/, ''), n: P.gold - g0 }), 'quest');
  return r;
}; }

/* ---------- 危險行動先問 ---------- */
// 往後 hours 小時：飽食（連背包裡的吃的）撐幾小時、待在野外沒火幾小時凍僵（寒意到 90）；撐得過回 Infinity
function feelStarveH(food) { return (P.sat + feelFoodSum()) / Math.max(0.1, satRate(food === undefined ? {} : { food })); }
function feelFreezeH(hours) {
  const T = SHL_TIME, C = COLD; let c = P.cold || 0;
  for (let h = 0; h < hours; h++) {
    const t = S.t + h * 60;
    c += Math.max(C.OUT_FLOOR, T.sEff(t) + C.PHASE[T.phaseOf(t)] + C.WX[T.weatherHere(t)] + SHL_DATA.SEASON.REGION.default.COLD_OFFSET + mapCold() - warmPts());
    if (c >= 90) return h + 1;
  }
  return Infinity;
}
// 出鎮（12 小時）、露宿（camp：睡幾小時、沒火才算冷）的估計；會出事回一句話，不會回 ''
function feelRisk(hours, camp) {
  const sh = feelStarveH(camp ? 2 : undefined), a = [];
  if (sh < hours) a.push(fx(FEEL_STR.askStarve, { sat: Math.round(P.sat), h: Math.max(1, Math.floor(sh)) }));
  const wood = countItem('wood') + countItem('wood_wet');
  if (!(camp && fireNear(P.x, P.y)) && (camp || wood < 2)) { const fh = feelFreezeH(Math.ceil(hours)); if (fh <= hours) a.push(fx(camp ? FEEL_STR.askCampFreeze : FEEL_STR.askFreeze, { h: fh })); }
  return a.join('');
}
const feelAskOk = () => feelTest() && !guideKey().noAsk && S && !S.over && !S.arrest;
function feelAsk(msg, go, goLabel) {
  feelS().askT = S.t;
  const fi = feelFoodIdx(), opts = [];
  if (fi >= 0 && /斷糧/.test(msg)) opts.push([fx(FEEL_STR.eatGo, { name: ITEMS[P.inv[fi].id].n }), () => { useItem(feelFoodIdx()); UI.refresh(); go(); }]);
  opts.push([goLabel, go], [FEEL_STR.never, () => { guideKey().noAsk = 1; guideKeySave(); log('以後出鎮、露宿不再先問（說明面板「開始・引導」可以再打開）。', 'sys'); go(); }]);
  UI.stopAuto(); UI.choice(FEEL_STR.ask, msg, opts);
}
{ const tm0 = tryMove; tryMove = function (dx, dy, atk) {
  if (!atk && feelAskOk() && outdoors() && townHere() && inTown(P.x, P.y) && !inTown(P.x + dx, P.y + dy) && passable(P.x + dx, P.y + dy) && !entAt(P.x + dx, P.y + dy)) {
    const F = feelS(), m = !(F.askT > S.t - 360) && feelRisk(12, false);   // 問過一次，六個時辰內不再問
    if (m) return feelAsk(m, () => tm0(dx, dy, atk), FEEL_STR.go);
  }
  return tm0(dx, dy, atk);
}; }
{ const cs0 = campSleep; campSleep = function () {
  if (feelAskOk() && outdoors()) { const F = feelS(), m = !(F.askT > S.t - 60) && feelRisk(sleepInfo().hours, true); if (m) return feelAsk(m, () => cs0(), FEEL_STR.sleep); }
  return cs0();
}; }

/* ---------- 倒下：為什麼 ---------- */
function feelWhyHTML() {
  const F = S.feel; if (!F) return '';
  const L = (F.hist || []).slice(-2).map(x => `第 ${Math.floor(x.t / 1440) + 1} 日 ${hhmm(x.t % 1440)}・${x.text}`);
  if (!(S.over && S.over.end === 'exec')) L.push(fx(FEEL_STR.ate, { h: Math.max(0, Math.round((S.t - F.ate) / 60)) }));   // 伏法不是餓死，不列
  if (!L.length) return '';
  return `<div class="feel-why" data-testid="feel-why">${L.map(l => `<div>${esc(l)}</div>`).join('')}</div>`;
}
{ const d0 = UI.death; UI.death = () => {
  d0(); if (!PANEL) return; const r0 = PANEL.render;
  PANEL.render = function () { const r = r0.call(this); r.body = r.body.replace('<div class="opts">', feelWhyHTML() + '<div class="opts">'); return r; };
  renderPanel();
}; }

/* ---------- 掛點：每步身體結算後、每次畫 HUD ---------- */
{ const tp0 = tickPlayer; tickPlayer = function (o) { tp0(o); if (!PT_LAST) feelCheck(); }; }   // 最後一步交給緊接著的 refreshHUD
{ const rh0 = refreshHUD; refreshHUD = function () { rh0(); if (S && P) { feelCheck(); feelBanDiff(); } }; }
