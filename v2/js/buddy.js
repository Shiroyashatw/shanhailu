'use strict';
/* V2-9F 同行夥伴：了了心事的熟人可以跟你出門，同時只帶一位。
 * 人還是 S.ents 裡原來那一個（e.follow 換位、換圖、挨打都是現成的），多一個 e.yf 記號；話在 buddy_talk.js。
 * 規矩：只有成年人（childOk）；對方自願、隨時能回家；不會死，撐不住就先回去歇幾天。
 * 存檔（用到才建）：S.yf = { cur { d 誰, t0 哪時離家, ord 'fight'|'guard'|'stay', ask 說過想回去, sk 這一場用過本事, sharp… }, 沒人是 null
 *   m { 誰: { n 同行幾次, pl [走過的地方], bo [打過的首領], fe [過過的節], st 過了幾個門檻, rest 歇到第幾天, go 帶你去過 } }, said { 誰: { 代號: 時刻 } }, did { cup|fish|jail|boss: 時刻 }, tk 上一句的時刻 }
 * 給別項：yfCur() 現在跟著的人（沒有是 null）、yfHas(def) 這個人在不在你身邊幫忙、yfHome(e, why) 送他回家。 */
const YF_N = { AFF: 30, HP: .6, DMG: .35, HIT: .9, LOW: .3, R: 7, GAP: 45, AGAIN: 3 * 1440, STAY: 2, REST: 3, GATE: [4, 10, 16],
  LOOT: .4, HERB: .35, PACE: .93, FEED: 15, SELL: 1.06, COLD: .7, CORR: .7, GUARD: .25, SEE: 1.5, CARRY: 12, HEAL: .12, SHARP: .06, WARN: 12 };
// n 本名（換了人就不算）；ab/abt 本事；days 幾天想家；free 今天有沒有空（這一季第幾日、季、天氣）、ft 什麼時候有空；sk 打起來用一次：[說法, 種類, 幾格內, 倍數]；gift／prof 門檻一、二；go 門檻三
const YF_WHO = {
  np_shigan: { n: '石敢', ab: '磨刃', abt: '兵器傷害多一點', days: 5, free: (d) => [8, 9, 0].includes(d % 10), ft: '日數逢八、九、十', sk: ['掄起錘子砸下去', 'hit', 1, 2], gift: ['xr_ti', 1], prof: 'duan', go: ['guandao', 56, 39, '石橋'] },
  xb_f2: { n: '卓柚', ab: '認野菜', abt: '採集有時多一份', days: 3, free: (d, s) => s === 1 || s === 3, ft: '夏天、冬天', sk: ['撒了一把土', 'stag', 2], gift: ['r_xsb_maifan', 1], prof: 'nong', go: ['guandao', 56, 62, '河谷'] },
  xk_chief: { n: '溫守田', ab: '認路', abt: '野外走快一點', days: 6, free: (d, s) => s !== 2, ft: '秋天以外', sk: ['拿拐杖絆了一下', 'stag', 1], gift: ['dry_larou', 1], prof: 'jiao', go: ['guandao', 46, 52, '廢烽台'] },
  np_ge: { n: '老葛', ab: '管灶', abt: `一起露宿，飽食 +${YF_N.FEED}`, days: 4, free: (d) => d % 3 === 0, ft: '日數是三的倍數', sk: ['潑了一瓢熱湯', 'stag', 2], gift: ['xsb_jiu', 1], prof: 'peng', go: ['ganyuan', 64, 66, '浴日潭'] },
  qq2_inn: { n: '蘇晚棠', ab: '會開價', abt: '外地賣價好一點', days: 5, free: (d, s) => s !== 2, ft: '秋天以外', sk: ['彈出一點狐火', 'hit', 3, 1.6], gift: ['qq2_wine', 1], prof: 'yi', go: ['zhaoyao', 40, 7, '望海石'] },
  yzu_elder: { n: '灰老九', ab: '暖火', abt: '寒意長得慢', days: 7, free: (d, s) => s !== 3, ft: '冬天以外', sk: ['噴出一口火', 'hit', 3, 1.8], gift: ['yzu_cake', 3], prof: 'kuang', go: ['ganyuan', 64, 66, '浴日潭'] },
  hyn_hunter: { n: '朔', ab: '獵眼', abt: '早看到獸，肉多一份', days: 8, free: (d, s) => s !== 3, ft: '冬天以外', sk: ['射出一箭', 'hit', 6, 1.8], gift: ['hyn_hide', 1], prof: 'zong', go: ['danhu', 57, 10, '冰牆下'] },
  ds_sweeper: { n: '解阿麥', ab: '淨塵', abt: '侵蝕少受三成', days: 6, free: (d) => d % 3 !== 0, ft: '日數不是三的倍數', sk: ['橫過掃帚定住了牠', 'stag', 2], gift: ['ds_xiang2', 1], prof: 'ying', go: ['fusang', 96, 14, '扶桑神木'] },
  kl_cook: { n: '詹雲帆', ab: '替你擋', abt: '有時擋掉半下', days: 5, free: (d) => d % 5 < 2, ft: '日數逢五、六、十、一', sk: ['一勺敲在牠頭上', 'hit', 1, 2], gift: ['r_klx_paofan', 1], prof: 'dun', go: ['kunlun', 58, 9, '三危遠望'] },
  hs2_yu: { n: '宓驛路', ab: '眼力', abt: '夜裡霧裡看得遠', days: 10, free: (d, s, w) => !/rain|downpour|snow|blizzard/.test(w), ft: '不下雨雪的時候', sk: ['甩出一根硬羽', 'hit', 4, 1.5], gift: ['s3_feather', 3], prof: 'jian', go: ['sanwei', 96, 62, '望霧崖'] },
  ss3_doc: { n: '白大夫', ab: '看傷', abt: '歇息多回，治輕風寒', days: 5, free: (d) => [2, 3, 7, 8].includes(d % 10), ft: '日數逢二、三、七、八', sk: ['替你按住了傷口', 'heal', 3, .15], gift: ['r_hwx_glj', 1], prof: 'yao', go: ['sanshen', 56, 68, '海外荒灘'] },
  qg_pilot: { n: '肱燕', ab: '騾車', abt: `負重 +${YF_N.CARRY}，騎馬跟得上`, days: 7, free: (d) => d % 2 === 0, ft: '日數逢雙', ride: 'mule', sk: ['射出一枚彈簧釘', 'hit', 4, 1.6], gift: ['qg_spring', 2], prof: 'qima', go: ['qigong', 66, 68, '奇肱南灘'] }
};
const YF_ORD = { fight: '打', guard: '守', stay: '別動' };
const yfS = () => { const x = S.yf || (S.yf = {}); for (const k of ['m', 'said', 'did']) if (!x[k]) x[k] = {}; return x; };
const yfM = (d) => { const m = yfS().m; return m[d] || (m[d] = { n: 0, pl: [], bo: [], fe: [], st: 0, rest: 0 }); };
const yfCur = () => (S && S.yf && S.yf.cur && S.ents.find(e => e.yf && e.follow && !e.dead)) || null;
const yfHas = (def) => { const e = yfCur(); return !!e && e.def === def && S.yf.cur.ord !== 'stay'; };
const yfAway = (sh) => { const e = yfCur(); return !!e && DEF[e.def].shop === sh; };   // trade.js 問：掌櫃是不是跟你出門了
const yfHomeMap = (d) => DEF[d].map || 'wild';
const yfTx = (d, k) => (YF_TALK[d] || {})[k] || '';
const yfSay = (e, s) => { if (s) say(e, chQuote(s), { chat: 1 }); };
const yfPts = (m) => m.pl.length + 2 * m.bo.length + 2 * m.fe.length;
const yfWx = () => (outdoors() ? SHL_TIME.weatherHere(S.t) : 'clear');

/* ---------- 邀請 ---------- */
// 出不出現「同行」這一顆：名單上、本人、成年、心事了了
const yfCan = (e) => { const W = e && e.k === 'npc' && YF_WHO[e.def]; return !!W && DEF[e.def].n === W.n && childOk(e) && !childIs(e) && (heartSt(e.def) === 'done' || lySpouse() === e.def); };
// 不能去的理由（可以去回 ''）；busy 是他自己推掉，還是會答一句
function yfWhy(e) {
  const W = YF_WHO[e.def], c = yfCur(), m = S.yf && S.yf.m && S.yf.m[e.def];
  if ((e.aff || 0) < YF_N.AFF) return `好感到 ${YF_N.AFF} 才肯`;
  if (c) return `${eName(c)}已經跟著你了`;
  if (P.wanted) return '你正被通緝';
  if ((m && m.rest >= day()) || e.hurt >= day()) return '還在歇著';
  return '';
}
const yfFree = (e) => YF_WHO[e.def].free(SHL_TIME.dayOfSeason(S.t), SHL_TIME.seasonOf(S.t), yfWx());
function yfJoin(e) {
  if (!yfCan(e) || yfWhy(e) || !yfFree(e) || e.down || e.st !== 'n') return false;
  yfS().cur = { d: e.def, t0: S.t, ord: 'fight' }; yfM(e.def).n++;
  e.yh = [e.hp, e.mhp]; e.mhp = Math.max(e.mhp, Math.round(maxHp() * YF_N.HP)); e.hp = e.mhp;
  e.follow = 1; e.yf = 1; e._path = null; UI.emote(e, '♥');
  log(`${eName(e)}跟你一起出門了。大概 ${YF_WHO[e.def].days} 天後會想家。`, 'good'); return true;
}

/* ---------- 回家：在自己那張圖就走回去，在外頭就從這張圖收走、放回原來那張圖 ---------- */
function yfHome(e, why) {
  if (!e || !e.yf) return; const d = e.def, D = DEF[d], home = yfHomeMap(d), down = why === 'down';
  if (HEAD && HEAD.e === e) headClose();
  if (yfTx(d, why)) log(`${eName(e)}：${chQuote(yfTx(d, why))}`, 'npc');
  e.follow = 0; e.yf = 0; e.mercUntil = 0; e.st = 'n'; e.anger = 0; e._path = null; e.down = null; e.ko = 0; e.dead = 0; e.bleed = e.poison = e.brk = 0; delete e.el;
  const h = e.yh || [e.mhp, e.mhp]; e.mhp = h[1]; e.hp = h[1]; delete e.yh; S.yf.cur = null;
  if (down) { e.hurt = day() + YF_N.REST; yfM(d).rest = e.hurt; }   // hurt：這幾天待在自己床邊（game.js npcTurn 現成的）
  const at = down ? D.bed || D.pos : D.pos;
  if (home !== mapId()) {
    const i = S.ents.indexOf(e); if (i >= 0) S.ents.splice(i, 1);
    const M = S.maps && S.maps[home]; e.x = at[0]; e.y = at[1];
    if (M) { M.ents = M.ents.filter(x => x.def !== d); M.ents.push(e); }
  } else if (down) placeNear(e, at[0], at[1]);
  log(down ? `${eName(e)}撐不住，先回去了，要歇 ${YF_N.REST} 天。` : `${eName(e)}回家去了。`, down ? 'bad' : 'sys'); UI.refresh();
}
// 舊存檔、換圖：本人在外頭，家裡那張圖不要又補出一個
function yfFix() {
  if (!S || !S.yf) return; const c = S.yf.cur;
  const e = c && S.ents.find(x => x.yf && x.def === c.d);
  if (c && !e) S.yf.cur = null;
  if (!e) return;
  S.ents = S.ents.filter(x => x === e || x.def !== c.d);
  for (const k in S.maps || {}) if (S.maps[k].ents) S.maps[k].ents = S.maps[k].ents.filter(x => x.def !== c.d);
}
{ const L0 = loadState; loadState = function () { const r = L0.apply(this, arguments); if (r) yfFix(); return r; }; }
{ const G0 = gotoMap; gotoMap = function () {
  const r = G0.apply(this, arguments); if (yfCur()) { yfFix(); if (S.yf.cur.ord === 'stay') S.yf.cur.ord = 'fight'; } return r;
}; }

/* ---------- 不會死、你也打不到他 ---------- */
{ const F0 = killEnt; killEnt = function (e) { if (e && e.yf) { e.hp = 1; return yfHome(e, 'down'); } return F0.apply(this, arguments); }; }
{ const F0 = knockDown; knockDown = function (e) { if (e && e.yf) return yfHome(e, 'down'); return F0.apply(this, arguments); }; }
{ const F0 = strike; strike = function (e) { return e && e.yf ? 0 : F0.apply(this, arguments); }; }
{ const F0 = hitOn; hitOn = function (e) { return e && e.yf ? 0 : F0.apply(this, arguments); }; }
{ const F0 = spellFx; spellFx = function (id, e) { return e && e.yf ? undefined : F0.apply(this, arguments); }; }
{ const F0 = provoke; provoke = function (e) { return e && e.yf ? undefined : F0.apply(this, arguments); }; }

/* ---------- 打架 ---------- */
// 他出一手：你兵器平均傷害的三成五上下（所以跟著你的等級走）
function yfHit(e, o, mul) {
  if (o.x !== e.x) e.fx = o.x > e.x ? 1 : -1;
  UI.bump(e, Math.sign(o.x - e.x), Math.sign(o.y - e.y));
  if (pwRnd() >= YF_N.HIT) { UI.float(o.x, o.y, '閃開', '#cfd8dc'); return 0; }
  const w = weaponDmg(), dmg = Math.max(1, Math.round((w[0] + w[1]) / 2 * YF_N.DMG * (.8 + pwRnd() * .4) * (mul || 1)));
  o.hp -= dmg; UI.float(o.x, o.y, '-' + dmg, '#c8f0a8'); UI.flash(o); if (o.hp <= 0) killEnt(o, e); return dmg;
}
{ const F0 = attack; attack = function (a, d) { if (d && d.yf && a === P) return 0; return a && a.yf ? yfHit(a, d) : F0.apply(this, arguments); }; }
// 只打正在找你麻煩的：沒察覺的不去驚動；要抓的坐騎、擂台上的對手不插手
const yfFoes = (e) => S.ents.filter(o => o.k === 'mon' && !o.dead && o.aw && !o.ret && !o.zq && !o.tnMe && !o.pitMe && mdist(o, P) <= YF_N.R).sort((a, b) => mdist(a, e) - mdist(b, e));
function yfSkill(e, foe, c) {
  const [t, k, r, v] = YF_WHO[e.def].sk; if (c.sk) return false;
  if (k === 'heal') { if (P.hp >= maxHp() * .35 || mdist(e, P) > r) return false; const n = Math.round(maxHp() * v); P.hp = Math.min(maxHp(), P.hp + n); UI.float(P.x, P.y, '+' + n, '#9ad06a'); }
  else { if (mdist(e, foe) > r || !los(e.x, e.y, foe.x, foe.y)) return false; if (k === 'hit') yfHit(e, foe, v); else { stagger(foe); UI.float(foe.x, foe.y, '失衡', '#f2d45c'); } }
  c.sk = 1; log(`${eName(e)}${t}。`, 'good'); return true;
}
// 往離敵人遠、又不離你太遠的那一格退
function yfBack(e, foe) {
  const b = DIRS.map(([x, y]) => ({ x: e.x + x, y: e.y + y })).filter(q => passable(q.x, q.y, e) && !entAt(q.x, q.y) && !(q.x === P.x && q.y === P.y) && mdist(q, P) <= YF_N.R).sort((p, q) => mdist(q, foe) - mdist(p, foe))[0];
  if (b && mdist(b, foe) > mdist(e, foe)) stepTo(e, b.x, b.y);
}
// 走丟了（隔太遠、路不通）：回到你旁邊的空格
function yfNear(e) {
  for (let r = 1; r < 4; r++) for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) {
    const nx = P.x + x, ny = P.y + y; if ((x || y) && passable(nx, ny, e) && !entAt(nx, ny) && los(P.x, P.y, nx, ny)) { e.x = nx; e.y = ny; e._path = null; return; }
  }
}
function yfTurn(e) {
  const c = S.yf.cur; if (!c || P._away) return;
  const L = yfFoes(e), foe = L[0];
  if (!foe) { if (e.hp < e.mhp) e.hp++; if (c.sk && ++c.calm > 10) c.sk = 0; } else c.calm = 0;
  if (c.ord === 'stay') return;
  if (foe) {
    if (e.hp < e.mhp * YF_N.LOW) return yfBack(e, foe);
    if (yfSkill(e, foe, c)) return;
    if (mdist(e, foe) === 1) { attack(e, foe); return; }
    const t = c.ord === 'fight' ? foe : L.find(o => mdist(o, P) <= 1);   // 守：貼到你身上的才過去
    if (t) { stepTo(e, t.x, t.y); return; }
  }
  const far = mdist(e, P); if (far <= (c.ord === 'guard' ? 1 : 2)) { e._yn = 0; return; }
  const ok = stepTo(e, P.x, P.y); e._yn = far > 6 || ok === false ? (e._yn || 0) + 1 : 0; if (e._yn > 6 || far > 14) { yfNear(e); e._yn = 0; }
}
{ const F0 = followTurn; followTurn = function (e) { return e.yf ? yfTurn(e) : F0.apply(this, arguments); }; }

/* ---------- 頭上的按鈕 ---------- */
Object.assign(HB, { yf_ask: ['ui_explore', '同行'], yf_cmd: ['xmi_cmd', '吩咐'], yf_fight: ['a_attack', '打'], yf_guard: ['a_defend', '守'], yf_stay: ['xmi_wait', '別動'], yf_bye: ['a_retreat', '回家'] });
const YF_HIDE = ['trade', 'crime', 'room', 'lodge', 'soup', 'rumor', 'diag', 'yf_ask'];   // 出門在外做不了的
{ const T0 = talkOpts; talkOpts = function (e, sub, atk) {
  if (e.yf && sub === 4) return [['fight', '靠近就打'], ['guard', '守在你身邊'], ['stay', '站著等，本事不管用']].map(([k, t]) => ({ act: 'yf_' + k, label: YF_ORD[k], extra: S.yf.cur.ord === k ? '現在這樣' : t }));
  const o = T0.apply(this, arguments); if (sub || e.st === 's' || e.down) return o;
  if (e.yf) return o.filter(x => !YF_HIDE.includes(x.act)).concat({ act: 'yf_cmd', label: '吩咐', extra: `現在：${YF_ORD[S.yf.cur.ord]}` }, { act: 'yf_bye', label: '請他先回家', extra: '以後還能再邀' });
  if (!e.follow && yfCan(e)) { const w = yfWhy(e), i = o.findIndex(x => x.act === 'gift' || x.act === 'crime'); o.splice(i < 0 ? o.length : i, 0, { act: 'yf_ask', label: '邀他同行', extra: w || `${YF_WHO[e.def].ab}・${YF_WHO[e.def].ft}有空`, dis: !!w }); }
  return o;
}; }
const YF_ON = {
  yf_ask(e) { if (!yfCan(e) || yfWhy(e)) return; const ok = yfFree(e); this.line = chQuote(yfTx(e.def, ok ? 'yes' : 'no')); if (ok) yfJoin(e); },
  yf_cmd(e) { if (e.yf) this.sub = 4; },
  yf_bye(e) { yfHome(e, 'bye'); }
};
for (const k in YF_ORD) YF_ON['yf_' + k] = function (e) { if (!e.yf) return; S.yf.cur.ord = k; headClose(); log(`你叫${eName(e)}${{ fight: '放手去打', guard: '守在身邊', stay: '在原地別動' }[k]}。`); };
{ const I0 = interactPanel; interactPanel = function (e, line) {
  I0.apply(this, arguments); if (!HEAD || HEAD.e !== e || !HEAD.on || !YF_WHO[e.def]) return;
  for (const k in YF_ON) HEAD.on[k] = function () { YF_ON[k].call(this, e); };
  const t0 = HEAD.on.talk; HEAD.on.talk = function () { const s = e.yf && yfPick(e); if (s) { this.line = chQuote(s); return; } return t0.apply(this, arguments); };
}; }
{ const G0 = eyesOn; eyesOn = function () { return HEAD && HEAD.e && HEAD.e.yf && !(ACT && ACT.crime) ? false : G0.apply(this, arguments); }; }   // 吩咐展開的第二圈不是壞事
{ const C0 = canTrade; canTrade = function (e) { return e && e.yf ? '出門在外，不做買賣。' : C0.apply(this, arguments); }; }
{ const T0 = TIPS.pal; TIPS.pal = function (id) {
  const r = T0.apply(this, arguments), e = yfCur(); if (!r || !e || String(e.id) !== id) return r; const W = YF_WHO[e.def], n = W.days * 1440 - (S.t - S.yf.cur.t0);
  return Object.assign(r, { what: `${W.ab}：${W.abt}。吩咐：${YF_ORD[S.yf.cur.ord]}。`, left: n > 0 ? `${tDur(n)}後會想家。` : '想回家了。', fix: '對他按 F，請他先回家。' });
}; }

/* ---------- 話 ---------- */
// 現在的景：代號一串，前面的先說（剛做過的事、眼前的景，再來才是天氣、時辰、季節）
function yfKeys(e) {
  const c = lnCtx(), h = hour(), M = MAPS[mapId()], A = [], B = [], x = yfS(), wx = c.wx, T = M.market;
  for (const k of ['boss', 'cup', 'fish', 'jail', 'win']) if (S.t - (x.did[k] ?? -1e9) < (k === 'win' ? 30 : 2 * 1440) && !((x.said[e.def] || {})[k] >= x.did[k])) A.push(k);
  if (outdoors()) {
    if (mapId() === 'wild' && dySites().some(s => s.st === 'on' && dySlot(s) && mdist(dySlot(s), P) <= 10)) B.push('dyn');
    if (Object.values(TP_DUN).some(D => D.map === mapId() && D.at && mdist({ x: D.at[0], y: D.at[1] }, P) <= 6)) B.push('dun');
    if (T && inTown(P.x, P.y) && xvNightOn(M).length) B.push('night');
    if (fireNear(P.x, P.y)) B.push('camp');
  } else B.push('dun');
  if (c.fz.some(f => f.st === 'on')) B.push('fest');
  if (B.length) A.push(...B);
  const D = [M.region || 'xishan'];
  if (inTown(P.x, P.y)) D.push('town');
  if (outdoors()) {
    if (/rain|downpour/.test(wx)) D.push('rain'); else if (/snow|blizzard/.test(wx)) D.push('snow'); else if (/fog/.test(wx)) D.push('fog');
    if (c.wind) D.push('wind'); if (c.ssn === 1 && h >= 11 && h < 16) D.push('hot');
    if (h >= 5 && h < 8) D.push('dawn'); else if (h >= 17 && h < 19) D.push('dusk');
  }
  D.push(LN_SSN[c.ssn], 'pal1', 'pal2'); return [A, D];
}
function yfPick(e) {
  const x = yfS(), sd = x.said[e.def] || (x.said[e.def] = {}), [A, D] = yfKeys(e), DID = ['boss', 'cup', 'fish', 'jail', 'win'];
  const ok = (k) => yfTx(e.def, k) && (DID.includes(k) || S.t - (sd[k] ?? -1e9) >= YF_N.AGAIN), a = A.filter(ok), d = D.filter(ok);
  const k = a[0] || d[Math.floor(pwRnd() * d.length)]; if (!k) return ''; sd[k] = S.t; x.tk = S.t; return yfTx(e.def, k);
}

/* ---------- 每一步：想家、說話、記下走過的地方、門檻 ---------- */
const yfPlace = () => { const M = MAPS[mapId()]; return M.out ? M.name : M.name.split('・')[0]; };
function yfNote(m, k, n) { if (n && !m[k].includes(n)) m[k].push(n); }
function yfStep() {
  if (!S || !P || S.over || !S.yf || !S.yf.cur) return; const e = yfCur(); if (!e) { S.yf.cur = null; return; }
  const c = S.yf.cur, W = YF_WHO[e.def], m = yfM(e.def);
  if (mapId() === yfHomeMap(e.def)) { c.t0 = S.t; c.ask = 0; }   // 回到自己那張圖就算回過家
  const d = (S.t - c.t0) / 1440;
  if (d >= W.days + YF_N.STAY && !yfFoes(e).length) return yfHome(e, 'gone');
  if (d >= W.days && !c.ask) { c.ask = 1; yfSay(e, yfTx(e.def, 'ask')); log(`${eName(e)}想家了，再 ${YF_N.STAY} 天就會自己回去。`, 'npc'); return; }
  yfNote(m, 'pl', yfPlace()); if (S.t !== c.ft && S.t % 60 < 2) { c.ft = S.t; for (const f of lnFests()) if (f.st === 'on') yfNote(m, 'fe', f.n); }
  if (yfFoes(e).length) { c.fg = 1; return; }
  if (c.fg) { c.fg = 0; yfS().did.win = S.t; }
  const G = W.go; if (m.st >= 3 && !m.go && mapId() === G[0] && mdist({ x: G[1], y: G[2] }, P) <= 5) { m.go = 1; yfSay(e, yfTx(e.def, 'go')); e.aff = Math.min(100, (e.aff || 0) + 10); UI.emote(e, '♥'); log(`你跟${eName(e)}一起到了${G[3]}。好感 +10。`, 'good'); return; }
  if (m.st < 3 && yfPts(m) >= YF_N.GATE[m.st]) return yfGate(e, W, m);
  if (window.CHAT_OFF || HEAD || PANEL || S.t - (S.yf.tk ?? -1e9) < YF_N.GAP) return;
  yfSay(e, yfPick(e));
}
function yfGate(e, W, m) {
  const k = ++m.st; yfSay(e, yfTx(e.def, 'th' + k)); UI.emote(e, '♥');
  if (k === 1) { addItem(W.gift[0], W.gift[1]); log(`${eName(e)}送你${ITEMS[W.gift[0]].n}${W.gift[1] > 1 ? ' ×' + W.gift[1] : ''}。`, 'good'); }
  else if (k === 2) { gainProf(W.prof, 40); log(`${eName(e)}教了你一手，${PROF[W.prof].name}長進了。`, 'good'); }
  else log(`${eName(e)}想帶你去${MAPS[W.go[0]].name}的${W.go[3]}，到了那張圖看小地圖黃點。`, 'good');
}
{ const F0 = passTime; passTime = function () { const r = F0.apply(this, arguments); hookRun(yfStep); return r; }; }
{ const D0 = drawMini; drawMini = function () { D0.apply(this, arguments); const e = yfCur(); if (!e) return; const G = YF_WHO[e.def].go, m = S.yf.m[e.def]; if (m && m.st >= 3 && !m.go && mapId() === G[0]) wayDot(G[1], G[2]); }; }
// 你做過的事：身邊有人的時候才記
const yfDid = (k) => { if (yfCur()) yfS().did[k] = S.t; };
KILL_HOOKS.push((o) => { const e = o.k === 'mon' && (o.boss || FOE[o.mon].boss) && yfCur(); if (!e) return; yfNote(yfM(e.def), 'bo', eName(o)); yfDid('boss'); });
{ const F0 = cupAward; cupAward = function (D) { const n = () => (S.cup && S.cup.won && S.cup.won[D.id]) || 0, a = n(), r = F0.apply(this, arguments); if (n() > a) yfDid('cup'); return r; }; }
{ const F0 = fishLand; fishLand = function (id) { const r = F0.apply(this, arguments); if (FISH_KINDS[id] && FISH_KINDS[id].big) yfDid('fish'); return r; }; }
{ const F0 = lawArrest; lawArrest = function () { const e = yfCur(); if (e) { yfHome(e, ''); } const r = F0.apply(this, arguments); if (e) { yfS().jail = 1; } return r; }; }   // 你被關，他先回家；下次同行會提
{ const F0 = yfJoin; yfJoin = function (e) { const r = F0(e); if (r && S.yf.jail) { delete S.yf.jail; S.yf.did.jail = S.t; } return r; }; }

/* ---------- 各一項本事 ---------- */
{ const F0 = weaponDmg; weaponDmg = function () { const w = F0.apply(this, arguments); return P.eq.main && yfHas('np_shigan') ? [w[0], w[1] + Math.max(1, Math.round(w[1] * YF_N.SHARP))] : w; }; }
{ const F0 = gatherYield; gatherYield = function (d) { const n = F0.apply(this, arguments); if (!yfHas('xb_f2') || pwRnd() >= YF_N.HERB) return n; addItem(d.item, 1); log(`卓柚又找到一份${ITEMS[d.item].n}。`, 'good'); return n + 1; }; }
{ const F0 = wxPace; wxPace = function () { const v = F0.apply(this, arguments); return outdoors() && !inTown(P.x, P.y) && yfHas('xk_chief') ? v * YF_N.PACE : v; }; }
SELL_MULTS.push(() => (yfHas('qq2_inn') && mapId() !== 'qingqiu' ? YF_N.SELL : 1));
{ const F0 = coldRate; coldRate = function () { const v = F0.apply(this, arguments); return v > 0 && yfHas('yzu_elder') ? v * YF_N.COLD : v; }; }
{ const F0 = beastLoot; beastLoot = function (E, add, o) {
  if (!yfHas('hyn_hunter') || pwRnd() >= YF_N.LOOT) return F0.apply(this, arguments);
  const f = (o || {}).mt; return F0(E, add, Object.assign({}, o, { mt: (n) => { const v = f ? f(n) : n; return v > 0 ? v + 1 : v; } }));
}; }
// 朔：還沒察覺你的猛獸先說一聲（一隻說一次）
{ const F0 = yfStep; yfStep = function () {
  if (S && S.yf && yfHas('hyn_hunter')) { const e = yfCur(), o = S.ents.find(o => o.k === 'mon' && !o.dead && !o.aw && !o._yw && FOE[o.mon].beast && !FOE[o.mon].prey && mdist(o, P) <= YF_N.WARN); if (o) { o._yw = 1; UI.emote(e, '!'); log(`${eName(e)}：「${zqDirTo(o)}。${eName(o)}。」`, 'npc'); } }
  return F0.apply(this, arguments);
}; }
{ const F0 = corruptAdd; corruptAdd = function (n, why) { return F0.call(this, n > 0 && yfHas('ds_sweeper') ? Math.floor(n * YF_N.CORR + pwRnd()) : n, why); }; }
let YF_BLK = 0;
{ const H0 = hurtMult; hurtMult = function () { return H0.apply(this, arguments) * (YF_BLK ? .5 : 1); }; }
{ const F0 = foeAct; foeAct = function (e) {
  const b = yfHas('kl_cook') && yfCur(); if (!b || mdist(b, P) > 2 || pwRnd() >= YF_N.GUARD) return F0.apply(this, arguments);
  const h = P.hp; YF_BLK = 1; try { return F0.apply(this, arguments); } finally { YF_BLK = 0; if (P.hp < h) log(`${eName(b)}替你擋掉了半下。`, 'good'); }
}; }
{ const F0 = lightVal; lightVal = function () { const v = F0.apply(this, arguments); return v > 0 && yfHas('hs2_yu') ? v + 1 : v; }; }
document.addEventListener('DOMContentLoaded', () => { const X0 = xeSight; xeSight = function () { const v = X0.apply(this, arguments); return S && yfHas('hs2_yu') ? Math.round(v * YF_N.SEE) : v; }; });
{ const F0 = seeVis; seeVis = function (e) { return F0.apply(this, arguments) || (outdoors() && nightAlpha() >= .3 && yfHas('hs2_yu') && mdist(e, P) <= Math.round(seeRange() * YF_N.SEE) && los(P.x, P.y, e.x, e.y)); }; }
{ const F0 = carryCap; carryCap = function () { return F0.apply(this, arguments) + (S && yfHas('qg_pilot') ? YF_N.CARRY : 0); }; }
// 一起歇：老葛管飯、白大夫看傷（輕的風寒會好）；露宿時夥伴也睡一覺
function yfRested(camp) {
  const e = yfCur(); if (!e || S.over || S.yf.cur.ord === 'stay') return;
  if (camp) { e.hp = e.mhp; log(`${eName(e)}也在旁邊歇了一夜。`); }
  if (e.def === 'np_ge' && camp) { P.sat = Math.min(100, P.sat + YF_N.FEED); log('老葛煮了一鍋，飽食 +' + YF_N.FEED + '。', 'good'); }
  if (e.def === 'ss3_doc') {
    P.hp = Math.min(maxHp(), P.hp + Math.round(maxHp() * YF_N.HEAL));
    const s = sickList().find(c => c.id === 'fenghan' && c.sev === 'light'); if (s) { sickCure('fenghan'); log('白大夫替你治好了風寒。', 'good'); }
  }
  UI.refresh();
}
{ const F0 = rest; rest = function () { const t = S.t, r = F0.apply(this, arguments); if (S.t - t >= 60) yfRested(0); return r; }; }
{ const F0 = campSleep; campSleep = function () { const t = S.t, r = F0.apply(this, arguments); if (S.t - t >= 120) yfRested(1); return r; }; }

/* ---------- 畫：你騎馬時，自己有坐騎的那一位也騎著（其他人小跑） ---------- */
{ const D0 = drawEnt; drawEnt = function (e, p, now) {
  const k = e.yf && YF_WHO[e.def].ride; if (!k || !mountRiding()) return D0.apply(this, arguments);
  const sx = Math.round(p[0] * 16 - camx), sy = Math.round(p[1] * 16 - camy), mv = ANIM.get(e.id), go = mv && mv.type === 'move', d = e.fx > 0 ? 1 : 0;
  const fr = go ? ((now - mv.t0) / mv.dur < .5 ? 0 : 1) + (((e.x + e.y) & 1) << 1) : ((now / 700) | 0) % 2, bob = go ? fr & 1 : 0, look = Object.assign({}, eLook(e), { hand: undefined });
  vg.drawImage(mtFrame(k, d, 1, (go ? 'w' : 's') + fr), sx - 4, sy - 5 - bob);
  vg.save(); const rx = d ? sx - 2 : sx + 2, ry = sy - 10 - bob; if (d) vg.translate(rx, ry); else { vg.translate(rx + 16, ry); vg.scale(-1, 1); }
  vg.drawImage(charSprite(look), 0, 0, 16, 12, 0, 0, 16, 12); const tp = charTop(look); if (tp) vg.drawImage(tp, 0, -tp.h);
  R(vg, OUT, 9, 11, 3, 5); R(vg, look.pants || '#4a4458', 10, 11, 1, 4); vg.restore();
  R(vg, '#8fd07f', sx + 7, ry - 6, 2, 2);
}; }

/* ---------- 人物面板「夥伴」頁 ---------- */
const yfList = (L) => (L.length > 6 ? L.slice(-6).join('、') + ` 等 ${L.length} 處` : L.join('、'));
function yfCard(d) {
  const W = YF_WHO[d], m = yfM(d), e = yfCur(), on = e && e.def === d, n = on ? Math.max(0, Math.ceil(W.days - (S.t - S.yf.cur.t0) / 1440)) : 0, nx = YF_N.GATE[m.st];
  const where = on ? `跟著你・${n ? n + ' 天後想家' : '想回家了'}` : m.rest >= day() ? `在家歇著，還有 ${m.rest - day() + 1} 天` : `${MAPS[yfHomeMap(d)].name}・${W.ft}有空`;
  const row = (t, L) => (L.length ? `<div class="yfr"><small>${t}</small>${esc(yfList(L))}</div>` : '');
  return `<div class="pwc"><img class="pwface" src="${portraitURL(e && on ? e : { k: 'npc', def: d, aff: 30, hp: 1, mhp: 1, st: 'n' }, 'calm')}" alt=""><div class="pwci"><div class="pwch"><b>${esc(W.n)}</b><small>${esc(where)}</small></div>`
    + `<div class="yfr"><small>${W.ab}</small>${esc(W.abt)}</div>${row('走過', m.pl)}${row('打過', m.bo)}${row('過節', m.fe)}${m.go ? row('一起去了', [W.go[3]]) : m.st >= 3 ? row('想帶你去', [MAPS[W.go[0]].name + '・' + W.go[3]]) : `<div class="yfr"><small>交情 ${yfPts(m)}／${nx}</small>多走幾處、一起過節</div>`}</div></div>`;
}
pwTabAdd(() => {
  const ds = Object.keys(YF_WHO).filter(d => (S.yf && S.yf.m && S.yf.m[d]) || heartSt(d) === 'done'); if (!ds.length) return '';
  const c = yfCur(); ds.sort((a, b) => (c && b === c.def) - (c && a === c.def)); return `<div class="sec">同行</div><div class="pwcs">${ds.map(yfCard).join('')}</div>`;
});
document.head.insertAdjacentHTML('beforeend', '<style>.yfr { font-size: 13px; line-height: 1.45; } .yfr small { display: inline-block; min-width: 4em; margin-right: 6px; color: #f2d27a; }</style>');
