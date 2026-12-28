'use strict';
/* V2-9E 勢力加深：補齊各家三級的好處（多半是據點的便利）、把 37 件「去某處」的差事改成六種做法、六個外區各自的名聲、兩邊都熟時各來找你一次、據點裡屬於你的一件東西。
 * 差事的框架在 facq.js，好處的名單在 fac.js／fac_more.js；這裡只補、只包，不改它們。畫在 art_fac2.js。
 * 給別人用：yeRep(區)、yeRepAdd(區, n, 為什麼)、yeTier(區)（−1 壞、0 生面孔、1–3）；區＝farprice.js 的大區代號（beishan…haiwai，西山不算）。
 * 存檔 S.ye = { reg { 區: 名聲 }, sv { 便利: 用過的日 }, mk { k, until }, both { 對: { 家: 1 }, d 上一次來找你的日 } }，全部用到才補；舊檔從 0 開始。
 * 測試鉤：window.YE_BOTH（ACT_FAST 底下也讓兩邊的人來找你）。 */
const YE = { tier: [10, 25, 50], cut: [1, 0.98, 0.96, 0.94], bad: 1.05, min: -20, max: 100, good: 2, both: 8, half: 0.5, watch: 15, sus: 5 };
const yeS = () => { const X = S.ye || (S.ye = {}); for (const k of ['reg', 'sv', 'both']) if (!X[k]) X[k] = {}; return X; };
const yeR = (q, n) => wr('ye:' + q.id, q.taken, n);   // 照這件差事自己的種子擲，讀檔不變

/* ---------- 一、外區的名聲 ---------- */
const YE_REGS = ['beishan', 'dongshan', 'nanshan', 'kunlun', 'haine', 'haiwai'];
const YE_BT = { bs: 'beishan', ds: 'dongshan', ns: 'nanshan', kl: 'kunlun', hn: 'haine', hw: 'haiwai' };
const YE_TN = ['生面孔', '面熟', '信得過', '自己人'];
const yeReg = (m) => { const r = regionOf(m || mapId()); return YE_REGS.includes(r) ? r : ''; };
const yeRep = (r) => (S && S.ye && S.ye.reg && S.ye.reg[r]) || 0;
const yeTier = (r) => { const v = yeRep(r); return v < 0 ? -1 : YE.tier.filter(t => v >= t).length; };
function yeRepAdd(r, n, why) {
  if (!YE_REGS.includes(r) || !n) return 0;
  const X = yeS().reg, t0 = yeTier(r), v0 = yeRep(r); X[r] = clamp(r2(v0 + n), YE.min, YE.max); const d = r2(X[r] - v0); if (!d) return 0;
  log(`${FAR.NAME[r]}名聲 ${d > 0 ? '+' : '−'}${Math.abs(d)}（${X[r]}）${why ? '・' + why : ''}。`, d > 0 ? 'good' : 'bad');
  const t = yeTier(r); if (t > t0 && t > 0) facBanner(`${FAR.NAME[r]}・${YE_TN[t]}`, 'rare');
  return d;
}
// 加：差事、委託、鎮上動靜、捐修、懸賞
{ const C0 = fqClaim; fqClaim = function (q, bid) {
  const st = q && q.status, r = C0.apply(this, arguments);
  if (st === 'active' && q.status === 'claimed') yeRepAdd((q.t.at && yeReg(q.t.at.m)) || yeReg(), 2, '辦了當地的差事');
  return r;
}; }
for (const k of ['questClaim', 'yxClaim']) { const C0 = window[k]; window[k] = function (q) {
  const st = q && q.status, r = C0.apply(this, arguments);
  if (q && st !== 'claimed' && q.status === 'claimed') { const b = xqbBid(q); if (b) yeRepAdd(yeReg(QB_BOARD[b].m), 2, '交了委託'); }
  return r;
}; }
{ const A0 = xpApply; xpApply = function (ev, res, away) {
  const r = A0.apply(this, arguments), D = STIR[ev.id]; if (!away && (res === 'ok' || D.ends[res].good)) yeRepAdd(yeReg(D.map), 3, '幫了鎮上的忙'); return r;
}; }
{ const G0 = xvGive; xvGive = function (town, j) { const n = xvFix(town)[j], r = G0.apply(this, arguments); if (xvFix(town)[j] > n) yeRepAdd(yeReg(), 2, '捐修市集'); return r; }; }
{ const C0 = btClaim; btClaim = function (b) { const st = b.st, r = C0.apply(this, arguments); if (st !== 2 && b.st === 2) yeRepAdd(YE_BT[b.region], 3, '除了當地的害'); return r; }; }
// 減：偷、打人（有人看見才算）、欠債逾期
const YE_EVIL = { steal: [3, '有人看見你偷東西'], holy: [3, '動了奉獻箱'], lock: [2, '撬人家的鎖'], extort: [3, '嚇唬人要錢'], rob: [5, '搶人'], assault: [4, '在街上打人'], kill_innocent: [10, '出了人命'] };
DEED_HOOKS.push((kind, o) => { const E = YE_EVIL[kind]; if (S && E && o.seen) yeRepAdd(yeReg(), -E[0], E[1]); });
{ const D0 = dawn; dawn = function () {
  const T = S && S.ties && S.ties.debt, was = T ? Object.keys(T).filter(id => T[id].due < day()) : [], r = D0.apply(this, arguments);
  for (const id of was) if (!T[id] && DEF[id]) yeRepAdd(yeReg(DEF[id].map || 'wild'), -3, '欠錢沒還');
  return r;
}; }
// 店價：小幅。插在第二個（stir3 測試把第一個當動靜的、plague 測試把最後一個當時疫的）
const yePrice = () => { const r = S && yeReg(); if (!r) return 1; const t = yeTier(r); return t < 0 ? YE.bad : YE.cut[t]; };
PRICE_MULTS.splice(1, 0, yePrice);
// 招呼：每區三級各三句、壞名聲兩句
const YE_HI = {
  beishan: [['「你的事，牆上都傳開了。別靠我的攤。」', '「風雪天，沒人給你留門。」'],
    ['「你就是前幾天那個幫忙的？進來烤烤火。」', '「看你眼熟，外頭冷，圍巾繫緊。」', '「聽巡牆的提過你。」'],
    ['「你來了就好，這陣子靠你不少。」', '「火盆邊那個位子，給你空著。」', '「你說的話，牆根這幾家都信。」'],
    ['「回來了？鍋裡還有熱的。」', '「北山的門，你敲哪一扇都有人應。」', '「昨夜颳大風，我們還念著你在哪條路上。」']],
  dongshan: [['「山裡人記性好，你做過什麼我們都記得。」', '「茶是有，不賣你。」'],
    ['「聽廟裡的人提過你，路上辛苦了。」', '「是你啊，前兩天有人誇你手腳勤快。」', '「來喝口茶，不收你錢。」'],
    ['「你辦事，我們放心。」', '「這幾天霧大，走慢一點，別讓我們擔心。」', '「有話直說，山裡人不繞彎。」'],
    ['「自己人還客氣什麼，坐。」', '「今年的新茶，頭一包留給你。」', '「山門前的燈，我們替你多點了一盞。」']],
  nanshan: [['「就是你？離我的攤遠一點！」', '「熱天火氣大，你別來招我。」'],
    ['「哎，見過你！上回那件事辦得漂亮。」', '「你也來買東西？往裡擠，別客氣。」', '「聽街坊說你人不錯。」'],
    ['「來來來，好的在底下，我翻給你看。」', '「你開口，價錢好說。」', '「南邊這幾條街，提你的名字好使。」'],
    ['「我還跟孩子他娘說，你該來了！」', '「自家人，賬先記著都行。」', '「今晚街口擺桌，少了你不開席。」']],
  kunlun: [['「山上地方小，壞名聲傳得快。」', '「你走你的，我不跟你搭話。」'],
    ['「又見面了。山上難得見到同一張臉。」', '「聽他們說，你肯往霧裡走。」', '「水囊滿的？那就好。」'],
    ['「有你在，今晚能睡沉一點。」', '「前頭的路你熟，我們跟著你的腳印走。」', '「缺什麼就說，山上東西少，也有你一份。」'],
    ['「你那份口糧，我們一直留著。」', '「霧再濃，看你的燈就認得。」', '「活著回來的人不多，你算一個。」']],
  haine: [['「船上不載手腳不乾淨的。」', '「碼頭上都傳遍了，你還敢來。」'],
    ['「是你啊，上回那趟船還是你幫的忙。」', '「風平的時候，常來坐。」', '「碼頭上的人說你講信用。」'],
    ['「你的貨，我們先卸。」', '「有風聲我第一個告訴你。」', '「你站的那塊板子，潮水淹不到，我們都讓給熟人。」'],
    ['「纜繩給你留著，什麼時候靠岸都行。」', '「自己人，船錢免談。」', '「水上的人沒有家，有你這樣的朋友就夠了。」']],
  haiwai: [['「外來的，我們認得你的臉。」', '「東西收好了，那個人又來了。」'],
    ['「你就是從海那邊來的？他們說你手很巧。」', '「你的口音聽久了，也順耳了。」', '「又來了？島上難得有熟客。」'],
    ['「你教的那句話，我們都學會了。」', '「有新做的東西，先給你看。」', '「你要去哪？我畫張圖給你。」'],
    ['「島上的人都說，你早就不算外來的了。」', '「回來了？你的杯子還掛在那裡。」', '「下一班船幾時走都行，多住幾天。」']]
};
const yeHi = (r, t, i) => { const L = YE_HI[r][t < 0 ? 0 : t]; return L[i % L.length]; };
{ const G0 = greetLine; greetLine = function (e) {
  const r = S && e && e.k === 'npc' && yeReg(), t = r ? yeTier(r) : 0;
  if (!t || P.wanted || P.karma <= -30 || isKid(e) || xpFx('say').some(f => f.id === e.def) || DEF[e.def].guard || (typeof qgGarbled === 'function' && qgGarbled(e)) || wr('yehi:' + e.def, day(), 0) >= YE.half) return G0.apply(this, arguments);
  return yeHi(r, t, Math.floor(wr('yehi:' + e.def, day(), 1) * 99));
}; }

/* ---------- 二、六種做法 ---------- */
const yeWho = (id) => (DEF[id] ? DEF[id].n : id);
// 後果：rep 勢力聲望、aff 那個人的好感、fav 這個鎮的人緣、reg 這一區的名聲、bonus 交差多給幾兩、prof 熟練
const yeSgn = (n) => (n > 0 ? '+' : '−') + Math.abs(n);
const yeEffT = (E) => [E.mins ? (E.mins < 60 ? `${E.mins} 分鐘` : `${E.mins / 60} 小時`) : '', ...Object.entries(E.rep || {}).map(([f, n]) => `${fqName(f)}聲望 ${yeSgn(n)}`), ...Object.entries(E.aff || {}).map(([id, n]) => `${yeWho(id)}好感 ${yeSgn(n)}`),
  E.fav ? `人緣 ${yeSgn(E.fav)}` : '', E.reg ? `當地名聲 ${yeSgn(E.reg)}` : '', E.bonus ? `賞錢 ${yeSgn(E.bonus)}` : ''].filter(Boolean).join('・');
function yeEff(q, E) {
  for (const f in E.rep || {}) fqRepAdd(f, E.rep[f], q.title);
  for (const id in E.aff || {}) { const e = S.ents.find(x => x.def === id && !x.dead); if (e) { e.aff = clamp((e.aff || 0) + E.aff[id], -100, 100); UI.emote(e, E.aff[id] > 0 ? '♥' : '…'); } }
  if (E.fav && townHere()) favorAdd(E.fav, q.title);
  if (E.reg) yeRepAdd(yeReg(), E.reg, q.title);
  if (E.bonus) q.t.bonus = Math.max(0, (q.t.bonus || 0) + E.bonus);
  if (E.prof) gainProf(E.prof, 2);
}
const yeAt = (q, fn) => { const a = q.t.at, o = ACT_AT; ACT_AT = [a.x, a.y]; try { fn(); } finally { ACT_AT = o; } };
const yeOpt = (q, l, E, fn) => [`${l}${yeEffT(E) ? '・' + yeEffT(E) : ''}`, () => { const go = () => { yeEff(q, E); if (E.t) log(E.t, 'good'); fn(); UI.refresh(); }; if (E.mins) bwBusy(E.mins, l, go); else go(); }];
const yeWork = (q, mins, label, fn) => actRing(mins, label, () => { if (!passTime(mins, { fat: FQ_T[q.fq].fat || 1 })) return log('被打斷了，差事沒做完。', 'bad'); fn(); UI.refresh(); });
// 只辦成一半：交差的錢少一半（照原來對賬那件的規矩）
const yePoor = (q, line) => { q.reward = Math.round(q.reward / 2); fqDone(q, line + '交差時錢少一半。'); };
const yeFine = (q) => { const T = FQ_T[q.fq]; if (T.prof) gainProf(T.prof, 4); fqDone(q, T.doneLine); };

// 查驗：三樣裡挑出不對的那一樣。sets：[線索, 不對的, 對的, 對的]
function yeVerify(q) {
  const D = FQ_T[q.fq].ye, [c, ...L] = D.sets[Math.floor(yeR(q, 1) * D.sets.length)], ord = [0, 1, 2].sort((a, b) => yeR(q, 2 + a) - yeR(q, 2 + b));
  const ask = () => yeAt(q, () => UI.choice(q.title, `${c}${q.t.out ? `\n（${L[q.t.out]}：沒問題。）` : ''}`, ord.filter(i => i !== q.t.out).map(i => [L[i], () => (i ? yePoor(q, D.bad || '你指錯了，真的那一樣後來才被別人翻出來。') : yeFine(q))])
    .concat([['再看仔細一點・30 分鐘', !q.t.out && (() => bwBusy(30, '再看一遍', () => { q.t.out = ord.find(i => i); ask(); }))]])));
  if (q.t.seen) return ask();
  yeWork(q, (q.t.hrs || FQ_T[q.fq].hrs || 1) * 60, FQ_T[q.fq].act, () => { q.t.seen = 1; ask(); });
}
// 調停：兩個大人各說一句；聽哪邊，或花兩小時談個折衷
function yeMediate(q) {
  const D = FQ_T[q.fq].ye, done = (l) => () => fqDone(q, l);
  yeAt(q, () => UI.choice(q.title, `${D.a[0]}：${D.a[1]}\n${D.b[0]}：${D.b[1]}`, [yeOpt(q, D.a[2], D.a[3], done(D.a[4])), yeOpt(q, D.b[2], D.b[3], done(D.b[4])), yeOpt(q, D.mid[0], Object.assign({ mins: 120, prof: 'shuo' }, D.mid[1]), done(D.mid[2]))]));
}
// 籌辦：帶齊三樣當地的東西來做；料錢交差時照價還
const yeMats = (T) => T.ye.mats.map(([id, n]) => `${ITEMS[id].n} ×${n}`).join('、');
const yeLack = (T) => T.ye.mats.filter(([id, n]) => countItem(id) < n);
function yeGather(q) {
  const T = FQ_T[q.fq], L = yeLack(T);
  if (L.length) return log(`料還不齊，還缺${L.map(([id, n]) => `${ITEMS[id].n} ×${n - countItem(id)}`).join('、')}。${T.ye.src}`, 'bad');
  yeWork(q, (T.hrs || 1) * 60, T.act, () => {
    if (yeLack(T).length) return log('料不夠了。', 'bad');
    for (const [id, n] of T.ye.mats) takeItems(id, n);
    q.t.bonus = (q.t.bonus || 0) + T.ye.mats.reduce((s, [id, n]) => s + ITEMS[id].v * n, 0); yeFine(q);
  });
}
// 巡看：三處走一圈（記號與指路借 fix40.js 巡邊的 q.t.ss），其中一處碰到一件小事
function yePatrol(q) {
  const T = FQ_T[q.fq], s = q.t.at, L = bwSs(q); if (!L) return yeWork(q, 60, T.act, () => yeFine(q));   // 舊檔裡接到一半的只有一處
  if (!s || s.done) return;
  yeWork(q, T.ye.mins || 20, T.act, () => {
    s.done = 1; bwAim(q); UI.float(P.x, P.y, `${T.ptn} ${q.prog}／${L.length}`, '#e8ecf2');
    const left = L.filter(a => !a.done);
    if (left.length) log(`${s.n}好了。還有：${left.map(a => a.n).join('、')}。`, 'sys');
    const E = T.ye.ev, end = () => { if (bwSs(q).every(a => a.done)) yeFine(q); };
    if (L.indexOf(s) !== Math.floor(yeR(q, 1) * L.length) || q.t.evd) return end();
    q.t.evd = 1; ACT_AT = [s.x, s.y]; UI.choice(s.n, E[0], E.slice(1).map(([l, X]) => yeOpt(q, l, X, () => {}))); ACT_AT = null; end();
  });
}
// 比試：三回合，每回合看對方露出的樣子挑一手；看錯了熟練高的還來得及補救
function yeBout(q) {
  const D = FQ_T[q.fq].ye, T = FQ_T[q.fq], used = [];
  const round = (n, win) => {
    if (n >= 3) { q.t.bout = 0; return win >= 2 ? yeFine(q) : yePoor(q, D.lose); }
    const L = D.tells.map((_, i) => i).filter(i => !used.includes(i)), i = L[Math.floor(yeR(q, 10 + n) * L.length)]; used.push(i);
    yeAt(q, () => UI.choice(`${q.title}・第 ${n + 1} 回合（贏 ${win}）`, D.tells[i][0], D.mv.map((l, j) => [l, () => {
      const hit = j === D.tells[i][1] || rnd() < Math.min(.5, profLv(T.prof || 'zong') * .005);
      if (T.prof) gainProf(T.prof, 1); log(hit ? D.hit : D.miss, hit ? 'good' : 'bad'); round(n + 1, win + (hit ? 1 : 0));
    }])));
  };
  yeWork(q, (T.hrs || 1) * 60, T.act, () => round(0, 0));
}

// 盯梢：入夜那個人才出來。離他 3–7 格、看得見，累計夠久就算；湊太近、站在他眼前會起疑，起疑太多他就走了，明晚再來
DEF.ye_mark = { id: 'ye_mark', n: '可疑的人', role: '夜裡在這一帶走動', job: 'drifter', temper: 'alert', lvl: 5, per: 4, look: { head: 'hood', hair: '#222', skin: 2, body: 'robe', cloth: '#4a3a5a', trim: '#6a5a7a' },
  pos: [0, 0], sched: [[0, 0, 0, 0]], lines: ['「……有事？」', '「走你的路。」'] };
const yeDist = (e) => Math.max(Math.abs(e.x - P.x), Math.abs(e.y - P.y));
const yeEnt = (q) => S.ents.find(e => e.def === 'ye_mark' && e.fqq === q.id && !e.dead);
// 他走的三個點：從記號走得到、在屋外、離記號 5–8 格
function yeWay(a) {
  const seen = new Map([[K(a.x, a.y), 0]]), qu = [[a.x, a.y]], L = [];
  for (let i = 0; i < qu.length; i++) { const [x, y] = qu[i], d = seen.get(K(x, y)); if (d >= 10) continue;
    for (const [dx, dy] of DIRS) { const nx = x + dx, ny = y + dy, k = K(nx, ny); if (!inb(nx, ny) || seen.has(k) || !passable(nx, ny) || ZN[k] >= 0) continue; seen.set(k, d + 1); qu.push([nx, ny]); if (d + 1 >= 5) L.push([nx, ny]); } }
  if (L.length < 3) return L; const far = (p, W) => Math.min(...W.map(w => Math.abs(w[0] - p[0]) + Math.abs(w[1] - p[1]))), W = [L[L.length - 1]];
  while (W.length < 3) W.push(L.reduce((b, p) => (far(p, W) > far(b, W) ? p : b)));
  return W;
}
function yeWatch(q) {
  const t = q.t, D = FQ_T[q.fq].ye; if (t.wd === fqDay()) return log('他今晚起了疑心，不會再出來了。明晚再來。', 'bad');
  if (t.w) return log(`${D.who}就在附近。離他三到七格，跟著看。`, 'sys');
  const W = yeWay(t.at); if (W.length < 3) return yeFine(q);
  const e = mkNpc(DEF.ye_mark); e.fqq = q.id; e.id = 'yew' + q.id; S.ents.push(e); placeNear(e, W[0][0], W[0][1]);
  t.w = { ok: t.w0 || 0, sus: 0, i: 1, W, m: mapId() }; ACT_AT = null;
  log(`${D.see}離他三到七格、看得見他就算在盯；靠太近、站到他面前，他會起疑。`, 'sys'); UI.refresh();
}
function yeWatchEnd(q, res) {
  const t = q.t, w = t.w, D = FQ_T[q.fq].ye, e = yeEnt(q); t.w = null; t.w0 = w ? Math.floor(w.ok) : 0;
  if (res === 'seen') { t.wd = fqDay(); if (e) { UI.emote(e, '！'); log(`${D.who}回頭看見了你，掉頭就走。明晚再來。`, 'bad'); } }
  if (res === 'lost') log('你跟丟了。回到記號那裡按 F 躲好，他會再出來。', 'bad');
  S.ents = S.ents.filter(x => !(x.def === 'ye_mark' && x.fqq === q.id));
  if (res === 'ok') yeFine(q);
}
function yeWatchTick() {
  for (const q of fqAll()) {
    const t = q.t, w = t.w; if (!w) continue; const e = w.m === mapId() && yeEnt(q);
    if (!e) { yeWatchEnd(q, 'lost'); continue; }
    if (!(hour() >= 20 || hour() < 5)) { yeWatchEnd(q, 'lost'); continue; }
    if (S.t % 4 === 0) UI.emote(e, '…');   // 讓人認得出是誰
    const d = yeDist(e), sight = d <= 9 && los(P.x, P.y, e.x, e.y), front = (P.x - e.x) * e.fx > 0 && Math.abs(P.y - e.y) <= 1;
    if (sight && P.shadow <= 0 && (d <= 2 || (d <= 4 && front))) { w.sus++; if (w.sus === 1 || w.sus === YE.sus - 1) { UI.emote(e, '？'); log(`${FQ_T[q.fq].ye.who}往你這邊看了一眼。退遠一點。`, 'bad'); } if (w.sus >= YE.sus) { yeWatchEnd(q, 'seen'); continue; } }
    else if (sight && d <= 7) { w.ok++; w.far = 0; if (w.ok % 5 === 0) UI.float(P.x, P.y, `盯著 ${w.ok}／${YE.watch}`, '#cfe0f0'); if (w.ok >= YE.watch) yeWatchEnd(q, 'ok'); }
    else if (d > 14 && (w.far = (w.far || 0) + 1) > 10) yeWatchEnd(q, 'lost');
  }
}
{ const M0 = mapTick; mapTick = function (o) { M0(o); if (S && !S.over && S.quests) hookRun(yeWatchTick); }; }
{ const C0 = chatOk; chatOk = function (e) { return e.def !== 'ye_mark' && !e.yeMsg && C0.apply(this, arguments); }; }   // 他不跟人閒聊
{ const N0 = npcTurn; npcTurn = function (e) {
  if (e.def !== 'ye_mark') return N0.apply(this, arguments);
  const q = fqAll().find(x => x.id === e.fqq), w = q && q.t.w; if (!w) { e.dead = 1; return; }
  const [x, y] = w.W[w.i % 3]; if (Math.abs(e.x - x) + Math.abs(e.y - y) <= 1) { e._yr = (e._yr || 0) + 1; if (e._yr > 3) { e._yr = 0; w.i++; } return; }
  if (S.t % 4 === 0) stepTo(e, x, y, 2000);
}; }

const YE_MODE = { verify: yeVerify, mediate: yeMediate, gather: yeGather, patrol: yePatrol, bout: yeBout, watch: yeWatch };
const yeNight = () => hour() >= 20 || hour() < 4;
function yeUse(q) {
  const T = FQ_T[q.fq]; if (q.ok) return;
  if (q.t.night && !yeNight() && !q.t.w) return log(`${T.act}要入夜才做（20:00 以後）。`, 'bad');
  YE_MODE[T.ye.k](q);
}
// 測試鉤：直接照最好的做法做完（tests/facq.js 的 tfin）
function yeFin(q) {
  const T = FQ_T[q.fq], k = T.ye.k; if (q.ok) return; headClose();
  if (k === 'gather') { for (const [id, n] of T.ye.mats) addItem(id, n); yeUse(q); }
  else if (k === 'watch') { if (!q.t.w) yeUse(q); if (q.t.w) yeWatchEnd(q, 'ok'); }
  else if (k === 'patrol') { for (const a of bwSs(q)) if (!a.done) { a.done = 1; } bwAim(q); yeFine(q); }
  else yeFine(q);
}
const yePts = (m, L) => L.map(([x, y, n]) => ({ m, x, y, n }));
// 改一件現成的差事：o 蓋掉樣板的欄位，t 蓋掉擲出來的欄位（標題、地點…），報酬、聲望、得罪誰照舊
function yeMod(id, ye, o, t) {
  const T = FQ_T[id], G0 = T.gen; o = Object.assign({}, o); t = t || {};
  Object.assign(T, { ye, use: yeUse, tfin: yeFin, pick: undefined, dawnEnd: undefined, act: { verify: '查驗', mediate: '聽兩邊怎麼說', gather: '動手', patrol: '看一看', bout: '比試', watch: '躲著盯' }[ye.k] }, o);
  if (ye.k === 'watch' || ye.k === 'mediate') T.hrs = .5; if (ye.k === 'patrol') T.hrs = Math.round((ye.mins || 20) / 6) / 10;
  if (ye.k === 'gather') T.note = `帶齊 ${yeMats(T)}，到記號那裡做。料錢交差時照價還你。${ye.src}`;
  if (ye.k === 'watch') T.note = `入夜（20:00 以後）到記號那裡按 F 躲好，他就會出來。離他三到七格、看得見他，盯滿半小時。被他起疑就得明晚再來。${o.note || ''}`;
  T.gen = function (c) {
    const x = Object.assign(G0 ? G0(c) : {}, t);
    if (ye.k === 'watch') x.night = 1;
    if (ye.pts) { x.ss = yePts(ye.m, ye.pts); x.at = Object.assign({}, x.ss[0]); x.alts = null; if (ye.loc) { x.loc = {}; for (const m in ye.loc) { const ss = yePts(m, ye.loc[m]); x.loc[m] = { ss, at: Object.assign({}, ss[0]) }; } } x.need = x.ss.length; x.mk = x.mk || T.mk; }
    return x;
  };
  return T;
}
// 籌辦的料差多少，提示列也看得到
{ const D = ODEF[O.FQ_MARK], H0 = D.hint; D.hint = function (k, x, y) {
  const h = H0.apply(this, arguments), q = h && fqAtCell(x, y), T = q && FQ_T[q.fq]; if (!T || !T.ye) return h;
  if (T.ye.k === 'gather') { const L = yeLack(T); h.st += L.length ? `・還缺${L.map(([id]) => ITEMS[id].n).join('、')}` : '・料齊了'; }
  if (T.ye.k === 'watch') h.t = q.t.w ? `盯著 ${Math.floor(q.t.w.ok)}／${YE.watch}` : '半小時';
  return h;
}; }

/* ----- 查驗（7 件；hst 的對賬原本就是這種做法，不動） ----- */
yeMod('s_fake', { k: 'verify', bad: '你指的那包是真貨，攤主氣得直跳腳。', sets: [
  ['真的金星封條：五個角，蠟是藍的，邊上壓著月份。攤上三包：', '五角星、藍蠟，邊上什麼都沒壓', '五角星、藍蠟，壓著「七月」', '五角星、藍蠟，壓著「臘月」'],
  ['天星的麻繩一律打雙結，結頭塞在底下。攤上三包：', '單結，結頭露在外面', '雙結，結頭塞著', '雙結，繩子舊了，結頭塞著']] },
  { say: '「有人掛我們的金星封條賣次貨。去那攤看一看，把假的那包挑出來，記下貨從哪來。」', note: '到記號那裡看一小時，三包裡挑出假的。挑錯了錢少一半。查的是黑水那條線上的貨。', doneLine: '假的那包挑出來了，貨從黑水那條線上來。回天星交差。' });
yeMod('cw_omen', { k: 'verify', bad: '你把這一處報了上去，鴉繞了一圈，飛回來搖頭。', sets: [
  ['合獸走路，前爪深、後爪淺，爪印旁邊沒有草。三串腳印：', '前深後淺，旁邊的草枯了一圈', '前後一樣深，草好好的', '只有後爪，像兔子跳過去'],
  ['霧從哪來，石頭的哪一面就先紅。三塊石頭：', '背風的那一面全紅了', '迎風的一面有點紅', '四面都是灰的']] },
  { note: '到別張圖的記號那裡看一小時，三處痕跡裡挑出不對的。挑錯了錢少一半。', doneLine: '看清楚了：那一處是新的，往霧裡去。回鴉衛回報。' });
yeMod('w_gate', { k: 'verify', bad: '你扣的那箱是乾淨的，真的夾帶從你身後過了關。', sets: [
  ['貨單寫的：布十匹、鐵鍋四口、乾棗兩袋。三口箱子抬起來掂一掂：', '布箱，沉得兩個人才抬得動', '鍋箱，一動就噹噹響', '棗箱，袋口漏出兩顆棗'],
  ['私鹽怕潮，底下總要墊東西。三輛車的車底：', '鋪了三層油紙，紙是新的', '鋪著乾草，草裡有馬糞', '什麼都沒鋪，露著木板']] },
  { say: '「東口關今天人多。箱子一口一口看，夾帶的扣下來。」', note: '到東口關的記號那裡查兩小時，三口箱子裡挑出夾帶的。挑錯了錢少一半。查到的多半是黑水那條線上的貨。' });
yeMod('zq_niter', { k: 'verify', bad: '你扣的是一包鹽。攤主把鹽收了回去，笑得很難看。', sets: [
  ['硝石丟進水裡，水會變涼。攤上三包白的，各捏一撮下水：', '水面一下子冰手', '水是溫的，嚐起來鹹', '不化，沉在碗底'],
  ['硝石撒在炭火上會噴紫火。三包各撒一撮：', '嘶的一聲，竄起紫的火', '劈啪響，火是黃的', '冒一股白煙，火暗了']] },
  { note: '到記號那裡查一小時，三包裡挑出硝石。挑錯了錢少一半。私硝多半走黑水那條線。' });
yeMod('k_lost', { k: 'verify', bad: '你牽回來的是別家的，門主看了一眼，叫人送回去。', sets: [
  ['我們家的：左腕繫紅線，額頭的符是三筆。墳邊立著三具：', '左腕紅線，符是三筆，鞋掉了一隻', '右腕紅線，符是三筆', '左腕紅線，符是五筆'],
  ['我們家的走路先邁左腳，袖口縫白邊。墳邊走著三具：', '先邁左腳，袖口白邊沾了泥', '先邁右腳，袖口白邊', '先邁左腳，袖口是青的']] },
  { n: '認回自家的屍傀', say: '「一具家人昨夜自己走出去了，線斷了。那邊還有別家的，認清楚了再牽。別燒，別砍。」', note: '到記號那裡看一小時，三具裡認出自家的那一具，牽回殃宅。認錯了錢少一半。',
    doneLine: '線接上了，牠一頓一頓地跟著走回了殃宅。回門廳交差。' }, { title: '認回自家的屍傀' });
yeMod('q_copy', { k: 'verify', bad: '監院對了一遍，圈出另一個錯字。這份只能算草稿。', sets: [
  ['底本寫：「春生夏長，秋收冬藏。」你抄好的三份：', '春生夏長，秋收冬臧', '春生夏長，秋收冬藏（墨淡）', '春生夏長，秋收冬藏（字歪）'],
  ['底本寫：「上善若水，水利萬物。」你抄好的三份：', '上善若水，水利萬勿', '上善若水，水利萬物（有墨點）', '上善若水，水利萬物（紙皺）']] },
  { n: '校一卷經', say: '「經閣有一卷舊經蟲蛀了，抄了三份新的。你坐下來校，一筆都不能少。」', act: '校經', note: '到經閣外的書桌校兩小時，三份裡挑出有錯字的。挑錯了錢少一半。交差另給一張經文拓本。',
    doneLine: '錯的那份挑出來燒了，剩下兩份收進經閣。回青龍營交差。' }, { title: '校一卷經' });
yeMod('yw_dew', { k: 'verify', bad: '瓶裡混了鏽水，知客聞了一下，倒掉一半。', sets: [
  ['霧露是涼的，沾在指上不留色。三塊石頭上都有紅的：', '涼的，一抹就沒了', '溫的，指頭染紅了', '涼的，聞起來一股鐵鏽味'],
  ['霧露只結在朝上的石面。三處都掛著紅珠子：', '石頂上，圓圓一粒，不往下淌', '石縫裡，順著縫往下淌', '石底下，滴在沙裡']] },
  { say: '「霧最濃的地方，石頭上會結紅色的露。旁邊也有鏽水，別收錯了。用這個瓶子。」', note: '到霧裡的記號那裡找一小時，三處裡挑出真的霧露（霧裡待久了侵蝕會漲）。收錯了錢少一半。' });

/* ----- 夜裡盯梢（6 件） ----- */
yeMod('d_watch', { k: 'watch', who: '那個影子', see: '一個影子從黑裡走出來，在這一帶打轉。' },
  { say: '「這幾晚有人在那一帶打轉，不知道是誰的眼線。你去守，他出來就跟著看，別讓他發現。」', doneLine: '你看清楚了：他在數巡哨的人頭，記在一塊木片上。回破曉交差。' });
yeMod('h_news', { k: 'watch', who: '天星的押貨人', see: '天星的押貨人出來透氣，一邊走一邊念著日子。' },
  { n: '夜裡聽消息', say: '「天星那邊這幾天要走什麼貨，押貨的夜裡會出來走走，嘴裡念個不停。跟著聽，別讓他看見。」', doneLine: '聽到了天星下一批貨的日子。回黑水交差。' }, { title: '夜裡聽一個消息' });
{ const T = yeMod('cw_tail', { k: 'watch', who: '那個人', see: '他從門裡出來了，左右看了看才邁步。' },
  { say: '「這個人這幾天夜裡見了誰、去了哪，記下來。他不能知道有人在看他。」', doneLine: '他把一張紙條塞進牆縫就走了。你把紙條上的字抄了下來。回鴉衛回報。' }), G0 = T.gen;
T.gen = (c) => { const t = G0(c); if (t.at.m === 'zhenbei') t.at = { m: 'zhenxi', x: 82, y: 42, n: '鎮西東市・黑水的賬房' }; return t; }; }   // 鎮北城夜裡宵禁，盯不了人
yeMod('k_vigil', { k: 'watch', who: '摸黑來的人', see: '有個人提著小鏟子，在墳堆之間找什麼。' },
  { say: '「亂葬崗新埋了一個，這種夜裡常有人來翻陪葬。別出聲，看清楚是誰就好。」', doneLine: '他在新墳邊蹲了一會兒，磕了個頭就走了。你認得那雙鞋：是死者的同鄉。回殃宅交差。' });
yeMod('q_book', { k: 'watch', who: '賣書的人', see: '賣書的收了攤，懷裡揣著一包東西出來了。' },
  { say: '「城裡有人在賣拜裂教的小冊子，白天翻不出來。入夜以後跟著那個賣書的，看他把書藏在哪。」', note: '貨是天星運進來的，天星會不高興。', doneLine: '他把小冊子塞在牆根的磚洞裡。你等他走遠，全收了。回青龍營交差。' });
yeMod('t_watch', { k: 'watch', who: '稅關的人', see: '稅關的人揣著一本藍皮冊子，沿著渡口走。' },
  { say: '「朱雀稅關派了個人在西渡口問東問西，入夜才出來走動。跟著看他去了哪，回來說。」', note: '朱雀軍會知道有人盯他。', doneLine: '他數了泊船的數目，記在一本藍皮冊子上。回差事牌交差。' });

/* ----- 巡看（10 件） ----- */
yeMod('s_route', { k: 'patrol', m: 'xibei', mins: 20, pts: [[56, 40, '北郊荒地'], [70, 45, '北郊土路'], [84, 50, '枯柳村外的岔路']], ev: ['路中間橫著一棵倒下的枯樹，車過不去。',
  ['挪開它', { mins: 30, bonus: 4, t: '你把樹拖到路邊，車過得去了。' }], ['繞過去，記一筆', { bonus: 1, t: '你在圖上畫了一個叉。' }]] },
  { act: '記路況', ptn: '路段', say: '「想開一條新路。你走一趟，三處要緊的地方都看過，回來說說路好不好走。」', note: '三處記號都走到，記下路況（一處 20 分鐘，順序隨你）。' });
yeMod('h_watch', { k: 'patrol', m: 'guandao', mins: 30, pts: [[20, 57, '鬼市巷口'], [28, 60, '巷子東頭'], [14, 60, '巷子西頭']], loc: { heishui: [[25, 15, '黑水渡鬼市口'], [32, 16, '鬼市東頭'], [22, 21, '鬼市南頭']], zhaoyao: [[76, 66, '南山鬼市口'], [70, 64, '灘邊的岔路'], [88, 66, '鬼市後頭']] }, ev: ['一個提燈的差役在巷口停下腳步，朝裡頭看。',
  ['上前搭話，把他引開', { rep: { hs: 1 }, prof: 'shuo', t: '你問他哪家的酒好，他說著說著就走遠了。' }], ['把燈壓低，等他走', { mins: 30, bonus: 2, t: '他站了一會兒，打個呵欠走了。' }]] },
  { act: '望風', ptn: '哨位', say: '「今晚鬼市開，三個口子缺一雙眼睛。輪著看，有巡的來，把燈壓低。」', note: '入夜（20:00 以後）把三處記號都看過（一處半小時）。' });
yeMod('zq_wall', { k: 'patrol', m: 'zhennan', mins: 30, pts: [[53, 59, '南門城樓下'], [44, 60, '南牆西段'], [66, 60, '南牆東段']], ev: ['牆角一盞哨燈滅了，守的兵靠著牆睡著了。',
  ['叫醒他，把燈點上', { rep: { zhuque: 1 }, t: '他一個激靈站直了，小聲說了句謝。' }], ['替他把燈點上，讓他睡', { mins: 30, bonus: 3, t: '你替他站了半小時。他醒來塞給你幾個錢。' }]] },
  { n: '夜巡南牆', act: '巡牆', ptn: '牆段', say: '「南牆今晚缺一個巡的。三段都走一遍，招搖那頭上來的火光都記下。」', note: '入夜（20:00 以後）把南牆三處都看過（一處半小時）。', doneLine: '三段都看過了，南邊的海上只有漁火。回朱雀交差。' }, { title: '夜巡南牆' });
yeMod('w_cloth', { k: 'patrol', m: 'fusang', mins: 20, pts: [[10, 37, '西口坡道的舊神龕'], [22, 40, '坡腰的石龕'], [34, 38, '山道邊的小龕']], ev: ['龕前跪著一個婦人，手裡攥著一條舊布條，不肯放。',
  ['讓她留著那條舊的', { fav: 1, reg: 1, t: '她把舊布條繫在手腕上，朝你拜了一拜。' }], ['陪她把舊的燒了', { mins: 30, rep: { wanshen: 1 }, t: '布條燒成灰，她看著灰飄走，站了起來。' }]] },
  { n: '替三座舊神龕換布條', act: '換布條', ptn: '神龕', say: '「坡上三座舊神龕的布條都褪成白的了。帶新的去換上，舊的收回來燒。」', note: '三處神龕各換一回（一處 20 分鐘，順序隨你）。' }, { title: '替三座舊神龕換布條' });
yeMod('k_lamp', { k: 'patrol', m: 'qigong', mins: 30, pts: [[49, 40, '城西的發條燈'], [58, 41, '街心的發條燈'], [62, 38, '橋邊的發條燈']], ev: ['這一盞的發條沒鬆，是有人把一隻小銅鳥塞進了燈芯。',
  ['取出來，擺在燈座上', { reg: 1, t: '燈亮了。第二天早上，銅鳥不見了，燈座上多了一顆橘子。' }], ['收起來，交給總閣', { bonus: 3, t: '你把銅鳥包好，記在單子上。' }]] },
  { act: '擰發條', ptn: '路燈', say: '「城裡三盞發條燈都不亮了，發條鬆了。去一盞一盞擰緊。」', note: '三盞燈各擰一回（一盞半小時，順序隨你）。' });
yeMod('xw_walk', { k: 'patrol', m: 'zhenbei', mins: 30, pts: [[43, 2, '冰牆頭西段'], [54, 2, '冰牆頭中段'], [65, 2, '冰牆頭東段']], ev: ['垛口外頭，霧裡有什麼東西動了一下。',
  ['趴下來，盯到它走', { mins: 30, rep: { xuanwu: 1 }, t: '是一頭落單的雪鹿。你鬆了口氣，記了下來。' }], ['記下時辰，接著走', { bonus: 2, t: '你在牌子背面刻了一道。' }]] },
  { act: '巡牆', ptn: '牆段', say: '「今晚牆頭缺一個人。從西段走到東段。看見影子別喊，回來報。」', note: '入夜（20:00 以後）把牆頭三段都走過（一段半小時）。', doneLine: '三段巡完，牆外只有風。回玄武交差。' });
yeMod('q_escort', { k: 'patrol', m: 'xibei', mins: 40, pts: [[70, 45, '北郊土路'], [58, 38, '荒地邊的溝'], [44, 34, '北坡下的彎道']], ev: ['彎道邊的草叢裡藏著一堆石頭，像是有人準備好要堵路的。',
  ['把石頭全推下溝', { mins: 30, bonus: 4, t: '石頭滾了一路。今天誰也別想堵這條道。' }], ['在石頭上插一面寨裡的旗', { rep: { qiongqi: 1 }, t: '誰看見這面旗，都知道該換條路埋伏。' }]] },
  { n: '替商隊探路', act: '探路', ptn: '路段', say: '「有個商隊給了買路錢，明早要過北郊。收了錢就得讓人過得去：你先把路探一遍。」', note: '三處記號都看過（一處 40 分鐘，順序隨你）。',
    doneLine: '三處都看過了，路是通的。回寨裡交差。' }, { title: '替商隊探北郊的路' });
yeMod('bh_sled', { k: 'patrol', m: 'hanyuan', mins: 20, pts: [[84, 36, '橇痕的起頭'], [90, 33, '冰脊邊的橇痕'], [96, 31, '淵東的冰邊']], ev: ['橇痕旁邊散著幾張凍硬的皮子，一路掉過去。',
  ['一張一張撿回來', { mins: 30, rep: { beihai: 1 }, t: '你把皮子捆在背上，沉，但一張沒少。' }], ['先追雪橇要緊', { bonus: 2, t: '你順著痕跡加快了腳步。' }]] },
  { act: '順著橇痕看', ptn: '橇痕', say: '「昨夜起風，一架雪橇從營邊滑走了，順著冰一路往東。順著橇痕去追，橇要回來。」', note: '三處橇痕都看過，雪橇就在最後那一處（一處 20 分鐘）。' });
yeMod('t_boat', { k: 'patrol', m: 'heishui', mins: 30, pts: [[90, 22, '總壇棧橋頭'], [84, 24, '棧橋根'], [76, 24, '貨棚外']], ev: ['水面上亮了一下：三短一長。後頭還跟著另一盞，不太對。',
  ['照回三短一長', { rep: { hs: 1 }, t: '前頭那盞滅了，後頭那盞也滅了。是同一條船拖著的小艇。' }], ['先滅燈，等一等', { mins: 30, bonus: 3, t: '等後頭那盞漂遠了，你才把燈打亮。' }]] },
  { act: '掛信燈', ptn: '信燈', say: '「今晚有條船不點大燈進港。你沿著棧橋掛三盞信燈，看見三短一長就回三短一長。」', note: '入夜（20:00 以後）把三盞信燈都掛上（一盞半小時）。' });
yeMod('y_fire', { k: 'patrol', m: 'wild', mins: 60, pts: [[52, 14, '龍窯口'], [46, 14, '窯腰的投柴孔'], [40, 14, '窯尾的煙孔']], ev: ['這一孔的火色發白，再燒下去釉要流了。',
  ['壓一鏟灰，悶一悶', { mins: 30, rep: { yaobang: 1 }, t: '火色慢慢轉回橘紅。看火的老師傅點了點頭。' }], ['喊看火的師傅來', { bonus: 2, t: '師傅看了一眼：「叫得早，還救得回來。」' }]] },
  { act: '添柴看火', ptn: '火孔', say: '「這一窯要燒一整夜。三個孔輪著添柴，火不能斷，斷了一窯全廢。」', note: '入夜（20:00 以後）把三處火孔都看過（一處一小時）。窯邊有柴。', doneLine: '三個孔都添過柴，火一直沒斷。回窯幫交差。' });

/* ----- 比試（4 件） ----- */
yeMod('w_spar', { k: 'bout', mv: ['架住', '閃開', '搶先出槍'], hit: '你接得穩，順勢把他撥了個踉蹌。', miss: '你慢了半拍，胸口挨了一下。', lose: '今天是新兵贏了，伍長搖了搖頭。',
  tells: [['他雙手高舉，整桿槍要往下劈。', 0], ['他退了半步，槍尖縮到腰後，要直直刺過來。', 1], ['他喘著氣，槍尖垂到了地上。', 2], ['他橫著一掃，掃得很低，衝著你的腳。', 1], ['他眼睛往旁邊瞟，在等同伴喊他。', 2], ['他轉了半圈，槍桿平平掃向你的肩。', 0]] },
  { act: '下場陪練', say: '「新兵手軟。下場陪他們過三招，別放水。」', note: '到校場的記號那裡陪練兩小時，打三回合。看他的架勢出手，贏兩回合算數，輸了錢少一半。' });
yeMod('q_wrestle', { k: 'bout', mv: ['沉住腰', '側身借力', '一把抱起'], hit: '他腳底一滑，差點坐到地上。', miss: '你被他頂得連退三步。', lose: '你讓人摔了個四腳朝天，寨裡的臉今天是丟了。',
  tells: [['他悶著頭，整個人撞過來。', 1], ['他兩手扣住你的腰，正要往上拔。', 0], ['他兩腳並在一起，站得筆直。', 2], ['他拽著你的胳膊，拼命往自己那邊拉。', 1], ['他蹲得低低的，用肩膀頂你的肚子。', 0], ['他換手的時候，兩隻手都鬆開了。', 2]] },
  { act: '比力氣', note: '到遠征軍舊營的記號那裡比三回合（一小時）。看他怎麼使力，贏兩回合算數，輸了錢少一半。' });
yeMod('bh_hole', { k: 'bout', mv: ['一錘砸下去', '換個邊鑿', '停手聽一聽'], hit: '冰面乖乖裂成你要的樣子。', miss: '冰渣噴了你一臉，裂口歪了。', lose: '洞是鑿開了，只是歪歪扭扭，下不了大鉤。',
  tells: [['鑿下去是悶的，冰還厚得很。', 0], ['裂紋往你腳底下跑過來了。', 1], ['底下傳來一聲長長的「嗚——」。', 2], ['鑿尖卡進一條老裂縫，再敲就要歪了。', 1], ['冰面濕了一圈，水聲就在底下。', 2], ['鑿出來的冰渣是白的、乾的。', 0]] },
  { act: '鑿冰', say: '「舊洞凍死了。往東再鑿一個。冰會說話，聽著它下錘。」', note: '到漁場東邊的記號那裡鑿兩小時，下三錘。看冰的樣子決定怎麼鑿，對兩錘算數，歪了錢少一半。' });
yeMod('yw_guard', { k: 'bout', mv: ['攔在路上', '遞個手勢，請他繞道', '吹熄燈，不出聲'], hit: '腳步聲遠了，坐霧的人沒有動。', miss: '坐霧的人眉頭皺了一下。', lose: '他睜開眼，嘆了口氣：「今天就到這裡。」',
  tells: [['一個喝醉的腳夫，邊走邊唱，直直往這邊來。', 0], ['一個採藥的婦人，背著簍子，正要開口問路。', 1], ['遠處有火把晃，一隊人在找落腳的地方。', 2], ['一個霧客抱著酒罈跑過來，喊著師兄的名字。', 0], ['兩個趕路的，壓低了聲音在商量走哪條。', 1], ['一頭什麼東西在霧裡嗅來嗅去。', 2]] },
  { act: '守著', say: '「師兄在霧裡坐霧，三個鐘頭。有人走近，想辦法，別弄出聲音。」', note: '到記號那裡守三小時，會有三撥人靠近。看來的是誰決定怎麼做，擋住兩撥算數，吵醒他錢少一半。' });

/* ----- 籌辦（5 件） ----- */
yeMod('yz_copy', { k: 'gather', mats: [['yzu_coal', 2], ['yzu_cake', 2], ['nsa_huojiao', 1]], src: '炎州街上的餅攤、炭鋪都買得到。' },
  { n: '備一回火卜的供', act: '擺供', hrs: 1, say: '「明早要燒骨頭問山。炭、餅、火椒，一樣都不能少。備齊了，替我擺到火卜台上。」', doneLine: '供擺好了，炭火映得骨頭發紅。回炎祝交差。' }, { title: '備一回火卜的供' });
yeMod('w_med', { k: 'gather', mats: [['fsg_leaf', 2], ['fsg_tea', 1], ['wn_strip', 2]], src: '絲坊賣桑葉和葉茶，醫棚賣布條。' },
  { n: '替難民棚熬一鍋藥', act: '熬藥', say: '「難民棚這兩天發熱的多。桑葉、葉茶、乾淨布條備齊了，到棚裡熬一鍋，一家一碗。」', doneLine: '藥分完了，喝過的人都說身上鬆快些。回萬神殿交差。' }, { title: '替難民棚熬一鍋藥' });
yeMod('xw_brick', { k: 'gather', mats: [['wood', 3], ['yzu_coal', 2], ['bsx_tang', 2]], src: '城裡的炭鋪賣柴和黑炭，湯鋪賣熱湯。' },
  { n: '備料補牆', act: '化雪補牆', say: '「冰牆下又凍裂了一道。要柴要炭，化雪灌縫；再帶兩碗熱湯，給抬磚的弟兄。」' }, { title: '備料補牆' });
yeMod('q_canal', { k: 'gather', mats: [['wood', 2], ['zd_mi', 2], ['fsg_paper', 1]], src: '柴和稻米天星分號有，桑皮紙在紙鋪、書鋪。' },
  { n: '備料修渠', act: '砌渠岸', say: '「那段渠岸塌了幾塊石頭，雨一來就漏。稻米熬漿、柴火燒灰、桑皮紙記工，備齊了去砌好。」' }, { title: '備料修渠' });
yeMod('y_clay', { k: 'gather', mats: [['salt', 2], ['wood', 2], ['se_jar', 1]], src: '柴和鹽雜貨鋪有，空陶罐在陶器攤。' },
  { n: '配一罐釉料', act: '配釉', say: '「下一窯要鹽釉。鹽、柴灰、一只空罐，備齊了到河灘淘洗乾淨，要黃裡帶青那種。」', doneLine: '一罐釉料淘好了，黃裡帶青。回窯幫交差。' }, { title: '配一罐釉料' });

/* ----- 調停（5 件） ----- */
yeMod('w_fight', { k: 'mediate', a: ['紅姑', '「這塊鋪位我先鋪的草，憑什麼讓？」', '讓紅姑睡這裡', { aff: { fsg_wife: 8, fsg_q5: -4 } }, '紅姑把草鋪好了。雷大柱扛著鋪蓋走開，一句話沒說。回萬神殿交差。'],
  b: ['雷大柱', '「我娘咳得厲害，這裡才避風。」', '讓雷大柱睡這裡', { aff: { fsg_q5: 8, fsg_wife: -4 } }, '雷大柱把老娘扶了進來。紅姑抱著草，換到了風口。回萬神殿交差。'],
  mid: ['掛一張布簾，一人一半', { aff: { fsg_wife: 4, fsg_q5: 4 } }, '布簾掛起來了，兩邊都避得到風。回萬神殿交差。'] },
  { act: '勸一勸', say: '「難民棚為了一塊鋪位吵起來了。去聽聽兩邊怎麼說，別動手。」', note: '兩邊各有各的理。偏向哪邊，哪邊就記得你；折衷要兩小時。' });
yeMod('g_old', { k: 'mediate', a: ['老鍾', '「這隻手跟了我二十年，我不換。」', '讓老鍾留著舊的', { aff: { ss3_old: 8 }, rep: { huangu: -1 } }, '你在單子上寫「再用一年」。老鍾用那隻舊手拍了拍你。回工坊交差。'],
  b: ['送貨的匠人', '「膠都裂了，再戴下去要爛到骨頭裡。」', '照匠人說的換新的', { aff: { ss3_old: -4 }, bonus: 3 }, '新的接上了。老鍾把舊手包在布裡，不肯給。回工坊交差。'],
  mid: ['換新的，舊的留給他作紀念', { aff: { ss3_old: 4 } }, '新手戴上了，舊手掛在他床頭。回工坊交差。'] },
  { n: '勸人換一副新手', act: '勸一勸', say: '「外村的老鍾，舊義肢的骨膠壞了還不肯換。匠人去了兩趟都吵起來。你去說說。」', note: '兩邊各有各的理。偏向哪邊看你；折衷要兩小時。萬神教看不慣換骨，會不高興。' }, { title: '勸人換一副新手' });
yeMod('q_ferry', { k: 'mediate', a: ['撐船的老張', '「我手都凍壞了，一趟收兩文，過分嗎？」', '照老張的價', { fav: -1, reg: 1, bonus: 2 }, '過渠的人嘟囔著掏了錢。老張揉著手，朝你點頭。回青龍營交差。'],
  b: ['挑菜的漢子', '「橋淹了是官府的事，憑什麼要我們出錢？」', '這幾天不收錢', { fav: 1, rep: { qinglong: -1 } }, '挑擔的人一窩蜂上了船。老張看著空錢罐嘆氣，記在營裡賬上。回青龍營交差。'],
  mid: ['空手的一文，挑擔的免', { fav: 1 }, '大家算了算，都說公道。回青龍營交差。'] },
  { n: '渡口評個理', act: '評理', say: '「矮石板橋一下雨就淹，過渠的人跟船家為了船錢吵了三天。你去評個理。」', note: '兩邊各有各的理。偏向哪邊看你；折衷要兩小時。' }, { title: '渡口評個理' });
yeMod('y_recipe', { k: 'mediate', a: ['帶走方子的窯工', '「方子裡有兩味是我試出來的，怎麼不算我的？」', '讓他留一份抄本', { fav: 1, rep: { yaobang: -1 } }, '他把原本交了出來，抄本揣進懷裡。回窯幫交差。'],
  b: ['窯上的管事', '「柴是窯裡的，土是窯裡的，方子當然是窯裡的。」', '方子全數收回', { fav: -1, rep: { yaobang: 1 } }, '他把方子拍在桌上，轉身進屋，門關得很響。回窯幫交差。'],
  mid: ['方子歸窯上，窯上補他一份工錢', { fav: 1 }, '他把方子交了，手裡掂著錢，說改天回去看看。回窯幫交差。'] },
  { n: '爭一張釉方', act: '評理', say: '「新試的釉方子，讓一個走了的窯工帶出去了。人在鎮上，管事也在，兩個人正吵著。你去把話說開。」', note: '兩邊各有各的理。偏向哪邊看你；折衷要兩小時。' }, { title: '爭一張釉方' });
yeMod('s_debt', { k: 'mediate', a: ['欠賬的掌櫃', '「貨到的時候就潮了一半，憑什麼要我全付？」', '算他只欠一半', { fav: 1, rep: { star: -1 } }, '他當場付了一半，連聲道謝。回天星交差。'],
  b: ['天星的賬房', '「白紙黑字，三個月了，一文都沒見著。」', '照字據全收', { fav: -1, bonus: 4 }, '他翻箱倒櫃湊齊了，臉黑得像鍋底。回天星交差。'],
  mid: ['潮的扣掉，剩下的分兩回付', { fav: 1 }, '兩邊在字據上添了一行，各自按了手印。回天星交差。'] },
  { n: '說和一筆舊賬', act: '說和', say: '「賒了三個月，他說貨是潮的，我們說字據在這兒。你去聽聽，把賬說清楚。」', note: '兩邊各有各的理。偏向哪邊看你；折衷要兩小時。' }, { title: '說和一筆舊賬' });

/* ----- 各區信得過的人才接得到的（6 件）：當地名聲到「信得過」，那一家的牌上每天多一件 ----- */
const YE_GOOD = { beishan: 'yg_bs', dongshan: 'yg_ds', nanshan: 'yg_ns', kunlun: 'yg_kl', haine: 'yg_hn', haiwai: 'yg_hw' };
function yeGood(id, f, n, ye, o, t) { fqTpl(id, Object.assign({ f, n, kind: 'at', w: 0, extra: 1, ok: () => false, pay: 28, rep: 3, days: 3, gen: () => ({ title: n }) }, o)); yeMod(id, ye, o, Object.assign({ title: n }, t)); }
yeGood('yg_bs', 'xuanwu', '點三座烽火', { k: 'patrol', m: 'zhenbei', mins: 30, pts: [[15, 14, '西烽燧下'], [56, 12, '中關前場'], [97, 14, '東烽燧下']], ev: ['火堆裡的柴讓雪浸透了，怎麼點都不著。',
  ['刮掉濕皮，慢慢點', { mins: 30, rep: { xuanwu: 1 }, t: '煙嗆得你直流眼淚，火總算起來了。' }], ['拆自己的火把來引', { bonus: 3, t: '火一下子竄起來。燧台上的兵喊了一聲好。' }]] },
  { mk: 'lamp', act: '點烽火', ptn: '烽火', prof: 'ying', say: '「一年一回的試火，只交給信得過的人。三座都要點起來，讓內城看得見。」', note: '三處都點過（一處半小時，順序隨你）。', doneLine: '三道煙都升起來了，內城的鼓回了三聲。回玄武交差。' });
yeGood('yg_ds', 'qinglong', '評一回新茶', { k: 'verify', bad: '三家茶農你看我、我看你，誰都不服氣。', sets: [
  ['今年的頭採茶：芽尖帶白毛，湯色是淺綠的。三盞茶：', '湯色深黃，芽尖光光的', '湯色淺綠，白毛浮在面上', '湯色淺綠，杯底沉著一層白毛'],
  ['山上的茶聞起來是蘭花香，山下的是青草香。三包都寫「山上」：', '青草香，葉子大', '蘭花香，葉子碎', '蘭花香，還有一點炭火味']] },
  { mk: 'tea', act: '評茶', hrs: 1, prof: 'yao', say: '「三家都說自己送的是今年的頭採，要營裡挑一家混充的退回去。你評，他們肯聽。」', note: '到記號那裡評一小時，三樣裡挑出混充的。挑錯了錢少一半。', doneLine: '混充的那一份退了回去，另外兩家朝你拱手。回青龍營交差。' }, { at: { m: 'zhendong', x: 45, y: 27, n: '經閣外的茶席' } });
yeGood('yg_ns', 'zhuque', '驗一船赤銅', { k: 'verify', bad: '你挑的那一錠切開來，裡外都是好銅。', sets: [
  ['好的赤銅錠，敲起來是一聲長響。碼頭上抽三錠：', '敲一下「咚」，悶的', '敲一下「噹——」，響得久', '敲一下「噹——」，面上有綠鏽'],
  ['一樣大的錠，摻了鉛的會重。掂一掂抽出來的三錠：', '比另外兩錠沉了一截', '跟秤砣上寫的一樣', '輕了一點，角上磕掉一塊']] },
  { mk: 'sacks', act: '驗銅', hrs: 1, prof: 'jian', say: '「這船銅是鑄炮用的，摻了東西要出人命。別人驗我不放心，你去。」', note: '到記號那裡驗一小時，三錠裡挑出摻假的。挑錯了錢少一半。', doneLine: '摻鉛的挑了出來，船主的臉都白了。回朱雀交差。' }, { at: { m: 'zhennan', x: 60, y: 56, n: '南門內的卸貨場' } });
yeGood('yg_kl', 'crow', '看三處鴉巢', { k: 'patrol', m: 'sanwei', mins: 30, pts: [[36, 26, '崖下的老巢'], [44, 34, '坡腰的新巢'], [30, 42, '谷口的巢']], ev: ['一隻小鴉掉在巢底下，撲騰著飛不起來。',
  ['托回巢裡', { mins: 30, rep: { crow: 1 }, t: '老鴉繞著你飛了一圈，落回巢邊。' }], ['留一撮乾糧，退遠看著', { bonus: 3, t: '過了一會兒，老鴉自己把牠叼了回去。' }]] },
  { mk: 'post', act: '看鴉巢', ptn: '鴉巢', prof: 'tan', say: '「哪幾處有巢，只跟信得過的人說。替我去看看，今年孵了幾隻。」', note: '三處都看過（一處半小時，順序隨你）。', doneLine: '三處一共七隻小鴉，都好好的。回鴉衛回報。' });
yeGood('yg_hn', 'hst', '分一艘沉船的貨', { k: 'mediate', a: ['撈貨的船老大', '「是我的人下水撈的，撈的歸撈的。」', '貨歸船老大', { rep: { hs: 1 }, bonus: -4 }, '船老大咧嘴一笑，招呼人搬貨。回差事牌交差。'],
  b: ['丟船的東家', '「船底還漆著我的字號，那是我半輩子的本錢。」', '貨還給東家', { reg: 1, rep: { hs: -1 }, bonus: 4 }, '東家抹了抹眼睛，把一包錢塞進你手裡。回差事牌交差。'],
  mid: ['東家拿貨，船老大拿三成工錢', { bonus: 2 }, '兩個人在船板上擊了掌。回差事牌交差。'] },
  { mk: 'sacks', act: '評理', say: '「一條沉船撈上來，兩邊都說貨是自己的。碼頭上的人說，你講的話他們肯聽。」', note: '兩邊各有各的理。偏向哪邊看你；折衷要兩小時。' }, { at: { m: 'heishui', x: 78, y: 26, n: '貨棚外的空地' } });
yeGood('yg_hw', 'qianji', '替鐘樓備一套新零件', { k: 'gather', mats: [['qg_gear', 2], ['qg_spring', 1], ['wood', 2]], src: '城裡的零件鋪都有。' },
  { mk: 'stall', act: '換零件', hrs: 1, prof: 'gong', say: '「街心的大鐘慢了半刻，島上的人都照它過日子。這種活只交給自己人。」', doneLine: '大鐘重新走了起來，整條街的人都停下來聽。回總閣交差。' }, { at: { m: 'qigong', x: 58, y: 42, n: '街心的鐘座' } });
{ const O0 = fqOffers; fqOffers = function (f) {
  const L = O0.apply(this, arguments);
  for (const r in YE_GOOD) { const id = YE_GOOD[r]; if (FQ_T[id].f === f && yeTier(r) >= YE.good && !L.some(o => o.id === id)) L.push({ k: id + ':' + fqS().d, id, t: FQ_T[id].gen({}) }); }
  return L;
}; }

/* ---------- 三、對頭：替一家辦事，對頭那家稍微不高興（沒寫得罪誰的差事才加） ---------- */
const YE_PAIR = [['star', 'hs'], ['warlord', 'qiongqi'], ['wanshen', 'huangu'], ['zhuque', 'hs'], ['xuanwu', 'beihai'], ['heshou', 'yinwu']];
const YE_RIVAL = { star: 'hs', hs: 'star', warlord: 'qiongqi', qiongqi: 'warlord', wanshen: 'huangu', huangu: 'wanshen', zhuque: 'hs', xuanwu: 'beihai', beihai: 'xuanwu', heshou: 'yinwu', yinwu: 'heshou' };
for (const T of Object.values(FQ_T)) if (YE_RIVAL[T.f] && !T.foe) T.foe = { [YE_RIVAL[T.f]]: .5 };

/* ---------- 四、兩邊都熟：各來找你一次，說的話不一樣 ---------- */
const YE_BOTH = {
  star_hs: { star: ['「有人看見你從鬼市出來。生意歸生意，我不攔你，只是貨單上的事，別往那邊說。」', '貨單的事我不會說', { rep: { star: 1 } }, '「那就好。」他把一張新的價目塞給你。'],
    hs: ['「天星的客人也往我們這兒跑，稀奇。放心，我們不問你從哪來，只問你帶不帶尾巴。」', '我一個人來的', { rep: { hs: 1 } }, '他朝你身後看了一眼，點點頭走了。'] },
  warlord_qiongqi: { warlord: ['「你往山上那個寨子走得很勤。校尉叫我問一句：真打起來，你站哪邊？」', '我不幫著打，也不幫著瞞', { rep: { warlord: 1 } }, '「這話我照實回。」他抱了抱拳。'],
    qiongqi: ['「營裡的飯好吃嗎？大當家說，你兩頭吃他不管，別把寨裡的路畫給人家就行。」', '路在我腦子裡，不在紙上', { rep: { qiongqi: 1 } }, '他哈哈一笑，拍得你肩膀發麻。'] },
  wanshen_huangu: { wanshen: ['「聽說你也去換骨樓。身子是天給的，換了就不是自己的。長老說，門還是替你開著。」', '我記著長老的話', { rep: { wanshen: 1 } }, '她在你手腕上繫了一條白布條。'],
    huangu: ['「神廟的人勸你別來？他們燒香，我們接骨，斷了腿的人來敲的可是我們的門。」', '能走路的就是好法子', { rep: { huangu: 1 } }, '「這話我要刻在門上。」他說。'] },
  zhuque_hs: { zhuque: ['「稅關的冊子上有你的名字，寫在黑水那一頁。我替你劃掉了，只劃這一次。」', '多謝，沒有下一次', { rep: { zhuque: 1 } }, '他把冊子合上，走得很快。'],
    hs: ['「稅關的人跟你喝過茶。別緊張，水上的人都得跟岸上的人喝茶。他問起船期，你說不知道就好。」', '我本來就不知道', { rep: { hs: 1 } }, '他笑了笑，往水邊去了。'] },
  xuanwu_beihai: { xuanwu: ['「你在冰部的營帳裡過過夜？他們跟牆外的東西靠得太近。你替我們看著點。」', '他們也在防同一樣東西', { rep: { xuanwu: 1 } }, '他沉默了一會兒：「……也許是。」'],
    beihai: ['「牆上的人問你我們有幾頂帳了吧。告訴他們沒關係，冰上的帳天天搬。」', '我只說冰很厚', { rep: { beihai: 1 } }, '她大笑起來，白氣噴了你一臉。'] },
  heshou_yinwu: { heshou: ['「你身上有霧味。那幫喝霧的瘋子說我們的獸吵，你去勸勸他們，離欄遠點坐。」', '我會帶到', { rep: { heshou: 1 } }, '他從腰間的袋裡抓了把肉乾，自己嚼著走了。'],
    yinwu: ['「欄裡的東西夜夜在叫，師兄們坐不住。你跟門主說得上話，請他把欄往南挪三丈。」', '我問問看', { rep: { yinwu: 1 } }, '霧客合掌，往後退了一步，就看不見了。'] }
};
for (const f of new Set(YE_PAIR.flat())) { const F0 = FDS_SET[f === 'hs' ? 'heishui' : f];
  DEF['ye_msg_' + f] = { id: 'ye_msg_' + f, n: `${fqName(f)}的人`, role: '有話跟你說', job: 'drifter', temper: 'quiet', lvl: 5, per: 4, look: { head: f === 'warlord' || f === 'xuanwu' || f === 'zhuque' ? 'helmet' : f === 'hs' || f === 'yinwu' ? 'hood' : 'band', hair: '#2a2622', skin: 2, body: f === 'wanshen' || f === 'yinwu' || f === 'star' ? 'robe' : 'tunic', cloth: F0.cloth, trim: F0.trim, pants: '#3a3430' },
    pos: [0, 0], sched: [[0, 0, 0, 0]], lines: ['「話說完了，你忙你的。」'] }; }
const yePairS = (p) => { const B = yeS().both, k = p.join('_'); return B[k] || (B[k] = {}); };
// 現在輪到哪一對的哪一家來：兩家都到 YE.both、還沒來過、前一次是別天、這張圖有這家的牌子或是鎮上
function yeBothNext() {
  if ((yeS().both.d || 0) >= day() || !(townHere() || Object.values(FQ_B).some(B => B.m === mapId()))) return null;
  for (const p of YE_PAIR) { if (p.some(f => fqRepOf(f) < YE.both)) continue; const s = yePairS(p); for (const f of p) if (!s[f] && (townHere() || fqBoardsOf(f).some(B => B.m === mapId()))) return [p, f]; }
  return null;
}
const yeMsg = () => S.ents.find(e => e.yeMsg && !e.dead);
function yeBothTick() {
  const e = yeMsg();
  if (e) { if (S.t - e.yeT > (e.yeSaid ? 6 : 60)) S.ents.splice(S.ents.indexOf(e), 1); return; }
  if ((window.ACT_FAST && !window.YE_BOTH) || S.t % 10 || !(hour() >= 7 && hour() < 21) || P.wanted || S.arrest || P._away || HEAD || PANEL || !outdoors() || ZN[K(P.x, P.y)] >= 0 || dangerNear()) return;
  const nx = yeBothNext(); if (!nx) return;
  const at = [[6, 0], [-6, 0], [0, 6], [0, -6], [4, 3], [-4, 3]].map(([dx, dy]) => [P.x + dx, P.y + dy]).find(([x, y]) => inb(x, y) && passable(x, y) && ZN[K(x, y)] < 0 && !entAt(x, y) && findPath(null, x, y, P.x, P.y, 400)); if (!at) return;
  const m = mkNpc(DEF['ye_msg_' + nx[1]]); Object.assign(m, { id: 'yem' + S.t, yeMsg: 1, yeT: S.t, yeP: nx[0], yeF: nx[1], x: at[0], y: at[1] }); S.ents.push(m); say(m, '「等一等，有話跟你說。」');
}
function yeBothSay(e) {
  if (e.yeSaid) return; e.yeSaid = 1; e.yeT = S.t; UI.stopAuto();
  const f = e.yeF, [line, ans, E, end] = YE_BOTH[e.yeP.join('_')][f]; yePairS(e.yeP)[f] = 1; yeS().both.d = day();
  log(`${fqName(f)}的人：${line}`, 'npc'); const o = ACT_AT; ACT_AT = [e.x, e.y];
  UI.choice(`${fqName(f)}的人`, line, [[`${ans}・${yeEffT(E)}`, () => { fqRepAdd(f, E.rep[f], '說開了'); say(e, end); log(end, 'good'); }], ['不必跟我說這些', () => say(e, '「……知道了。」')]]); ACT_AT = o;
}
{ const M0 = mapTick; mapTick = function (o) { M0(o); if (S && !S.over) hookRun(yeBothTick); }; }
{ const N0 = npcTurn; npcTurn = function (e) { if (!e.yeMsg) return N0.apply(this, arguments); if (e.yeSaid || P._away) return; if (mdist(e, P) <= 1) { if (!HEAD && !PANEL && !ACT) yeBothSay(e); } else stepTo(e, P.x, P.y, 1500); }; }
{ const I0 = interactPanel; interactPanel = function (e) { if (e && e.yeMsg && !e.yeSaid) return yeBothSay(e); return I0.apply(this, arguments); }; }

/* ---------- 五、補齊三級的好處 ---------- */
const YE_ALIAS = { hst: 'hs', qianji: 'tiangong', sheri: 'tiangong' }, yeF = (f) => YE_ALIAS[f] || f;
const yeLv = (f) => (f === 'hs' ? hsRep() : f === 'huli' ? fqRepOf('huli') : repOf(f));
// [聲望, 小圖示, 名稱, 說明, 牌子上的按鈕：{ l 名, x 小字, day 一天一次, why() 不行的理由, do() }]
const yeBed = (l, x) => ({ l, get x() { return `${wb51Wake()}・${x}`; }, do() { closePanel(); sleepUntilMorning({ bunk: 1 }); } });
const yeHerbs = () => new Set([...REGROW_LEAF(), ...REGROW_FUNGI()]);
function yeGo(L, h, line) {
  const T = L.filter(a => a[0] !== mapId()); closePanel();
  UI.choice('去哪', `路上 ${h} 小時，不收錢。`, T.map(([m, x, y, n]) => [n, () => { if (dangerNear()) return log('附近有敵人，走不開。', 'bad'); passTime(h * 60, { safe: 1 }); if (S.over || S.arrest) return; gotoMap(m, x, y); log(line, 'good'); save(); }]));
}
const YE_PERK = {
  dawn: [[30, 'pot_hp', '營裡包紮', '在破曉的差事牌前找營醫：一天一回，半小時，傷勢回一半。', { l: '找營醫包紮', x: '半小時・生命回一半', day: 1, why: () => (P.hp >= maxHp() ? '你沒受傷' : ''), do() { closePanel(); actRing(30, '包紮', () => { if (!passTime(30, { fat: 0 })) return; P.hp = Math.min(maxHp(), P.hp + Math.ceil(maxHp() / 2)); yeUsed('dawn', '營裡包紮'); log('營醫替你把傷口都裹好了。', 'good'); UI.refresh(); }); } }]],
  star: [[40, 'ui_coin', '看行情', '在天星的差事牌前問一聲：背包裡的特產，拿到哪一區賣最值錢。', { l: '問行情', x: '背包裡的特產賣到哪最值錢', do() { closePanel(); yeQuote(); } }]],
  shikui: [[12, 'bedroll', '空棺一夜', '殃宅的空棺借你躺一夜，不收錢。', yeBed('借一口空棺', '不收錢')],
    [20, 'boots', '搭送靈隊', '入夜以後，跟著送靈的隊伍走，到渡陰關或瘴澤，不收錢。', { l: '搭送靈隊', x: '入夜・3 小時・不收錢', why: () => (yeNight() ? '' : '入夜才走'), do() { yeGo([['guandao', 26, 50, '渡陰關外'], ['zhangze', 96, 52, '瘴澤・殃宅外']], 3, '搖鈴聲停了，你到了。'); } }]],
  gumu: [[12, 'pot_hp', '蠱浴', '一天一回，泡一池藥蠱：瘴病退了，疲累消一半。', { l: '泡蠱浴', x: '1 小時・治瘴病・疲累消一半', day: 1, do() { closePanel(); actRing(60, '泡蠱浴', () => { if (!passTime(60, { fat: 0 })) return; if (sickHas('zhang')) sickCure('zhang'); P.fat = Math.round(P.fat / 2); yeUsed('gumu', '蠱浴'); log('滿池的小蟲啄過一遍，身上輕了。', 'good'); UI.refresh(); }); } }],
    [20, 'herb_zx', '尋草蟲', '帶一隻尋草蟲走：一天之內，地圖上標出離你最近的五處藥草。', { l: '帶一隻尋草蟲', x: '一天內地圖標出近處的藥草', do() { yeS().mk = { k: 'herb', until: S.t + 1440 }; log('小蟲伏在你的袖口，觸鬚朝著有草的方向。', 'good'); } }]],
  qiongqi: [[12, 'wine', '寨裡的酒', '一天一回，坐下來喝一碗：飽食 +25、疲累 −25，不收錢。', { l: '喝碗寨裡的酒', x: '半小時・飽食 +25・疲累 −25', day: 1, do() { closePanel(); actRing(30, '喝酒', () => { if (!passTime(30, { fat: 0 })) return; P.sat = Math.min(100, P.sat + 25); P.fat = Math.max(0, P.fat - 25); yeUsed('qiongqi', '寨裡的酒'); log('一碗下肚，有人拍桌子唱了起來。', 'good'); UI.refresh(); }); } }],
    [20, 'boots', '快馬捎一程', '寨裡的快馬捎你到北郊或官道驛站，不收錢。', { l: '搭寨裡的快馬', x: '2 小時・不收錢', do() { yeGo([['xibei', 70, 46, '北郊土路'], ['guandao', 72, 43, '官道驛站外']], 2, '馬上的人一揚手，塵土裡就不見了。'); } }]],
  heshou: [[12, 'beast_core', '認獸跡', '馴獸的教你認腳印：一天之內，地圖上標出這張圖的獸窩。', { l: '學認獸跡', x: '一天內地圖標出獸窩', do() { yeS().mk = { k: 'lair', until: S.t + 1440 }; log('他拿樹枝在沙上畫了一遍：深的是前爪，淺的是後爪。', 'good'); } }],
    [20, 'hide', '代鞣獸皮', '一天一回，三張獸皮換一張完整獸皮。', { l: '獸皮 ×3 換完整獸皮', x: '不收錢', day: 1, why: () => (countItem('hide') < 3 ? '要三張獸皮' : ''), do() { takeItems('hide', 3); addItem('hide_fine', 1); yeUsed('heshou', '代鞣獸皮'); log('鐵嫂把三張皮拼成一張，看不出縫。', 'good'); } }]],
  yinwu: [[12, 'bedroll', '淨霧', '一天一回，霧客替你把身上的霧引走：侵蝕 −15。', { l: '請霧客淨霧', x: '半小時・侵蝕 −15', day: 1, why: () => (P.corrupt > 0 ? '' : '你身上沒有侵蝕'), do() { closePanel(); actRing(30, '淨霧', () => { if (!passTime(30, { fat: 0 })) return; corruptAdd(-15, '霧客把霧引走了'); yeUsed('yinwu', '淨霧'); UI.refresh(); }); } }],
    [20, 'shadow', '一縷影霧', '一天一回，披一縷霧走：一小時內腳步沒有聲音。', { l: '披一縷影霧', x: '影行・1 小時', day: 1, do() { P.shadow = Math.max(P.shadow || 0, 30); yeUsed('yinwu', '一縷影霧'); log('霧貼上你的肩，腳步聲不見了。', 'good'); } }]],
  hs: [[5, 'ui_coin', '鬼市熟面孔', '渡陰關與南山的鬼市，買東西九五折。'],
    [10, 'bedroll', '藏身鋪', '黑水的人給你一張藏身的鋪位，不收錢。', yeBed('借藏身鋪', '不收錢')],
    [20, 'boots', '夜船', '入夜以後搭黑水的船，在渡陰關、黑水渡、招搖之間來去，不收錢。', { l: '搭夜船', x: '入夜・4 小時・不收錢', why: () => (yeNight() ? '' : '入夜才開船'), do() { yeGo([['guandao', 26, 58, '渡陰關'], ['heishui', 82, 24, '黑水渡'], ['zhaoyao', 76, 60, '招搖鎮']], 4, '船靠了岸，船家沒點燈，也沒說話。'); } }]],
  huli: [[15, 'ui_coin', '狐市的熟客', '狐市的攤子買東西九五折。']]
};
const yeUsed = (f, n) => { yeS().sv[f + ':' + n] = day(); };
for (const f in YE_PERK) if (FAC_IDS.includes(f)) FAC_PERK[f] = (FAC_PERK[f] || []).concat(YE_PERK[f].map(p => p.slice(0, 4))).sort((a, b) => a[0] - b[0]);
PRICE_MULTS.splice(1, 0, (e) => { const sh = S && e && shopOf(e); return (sh === 'gui_dy' || sh === 'zy_ghost') && hsRep() >= 5 ? .95 : e && e.qqFox && fqRepOf('huli') >= 15 ? .95 : 1; });
function yeQuote() {
  const L = [...new Set(P.inv.map(i => i.id))].filter(specHome).slice(0, 6).map(id => { const h = specHome(id), far = Object.keys(FAR.NAME).reduce((b, r) => (farHops(r, h) > farHops(b, h) ? r : b)); return `${ITEMS[id].n}：${FAR.NAME[far]} ×${FAR.MULT[farHops(far, h)]}，這裡 ×${farMult(id)}`; });
  UI.info('行情', L.length ? '管事翻了翻冊子：\n' + L.join('\n') : '管事看了看你的背包：「都是到處有的東西，賣哪都一樣。」');
}
// 牌子的面板底下多一排「這裡的便利」
const yeSvs = (f) => (YE_PERK[yeF(f)] || []).filter(p => p[4]);
const yeSvWhy = (f, p) => { const v = yeLv(yeF(f)); return v < p[0] ? `要聲望 ${p[0]}` : p[4].day && yeS().sv[yeF(f) + ':' + p[2]] === day() ? '今天用過了' : p[4].why ? p[4].why() : ''; };
{ const F0 = fqPanel; fqPanel = function (bid) {
  F0.apply(this, arguments); const f = FQ_B[bid].f, L = yeSvs(f), D = PANEL; if (!L.length || !D) return;
  const r0 = D.render; D.render = function () { const r = r0.call(this);
    r.body += `<p class="note">這裡的便利</p><div class="acts yesv">${L.map((p, i) => { const w = yeSvWhy(f, p); return optHTML({ act: 'yesv', arg: i, label: p[4].l, extra: w || p[4].x, dis: !!w }); }).join('')}</div>`; return r; };
  D.on.yesv = (i) => { const p = L[+i]; if (p && !yeSvWhy(f, p)) p[4].do(); };
  renderPanel();
}; }
// 尋草蟲、認獸跡：臨時的地標（MAPS[].marks，畫地圖的照讀），每半小時重算一次，過期、換圖就收
let YE_MKEY = '';
function yeMarkSync() {
  const k = S.ye && S.ye.mk, on = k && S.t < k.until, key = on ? `${CUR_MAP}:${k.k}:${Math.floor(S.t / 30)}` : ''; if (key === YE_MKEY) return; YE_MKEY = key;
  for (const m in MAPS) if (MAPS[m].marks && MAPS[m].marks.some(a => a.ye)) MAPS[m].marks = MAPS[m].marks.filter(a => !a.ye);
  if (!on || !outdoors()) return; let L;
  if (k.k === 'lair') L = LAIRS.map(l => [FOE[l.m].name + '的窩', l.x, l.y]);
  else { const H = yeHerbs(); L = Object.keys(NODE_AT).map(Number).filter(c => H.has(NODE_AT[c].o) && canGather(c)).map(c => [ODEF[NODE_AT[c].o].n, c % MW, (c / MW) | 0]).sort((a, b) => Math.abs(a[1] - P.x) + Math.abs(a[2] - P.y) - Math.abs(b[1] - P.x) - Math.abs(b[2] - P.y)).slice(0, 5); }
  MAPS[CUR_MAP].marks = (MAPS[CUR_MAP].marks || []).concat(L.map(a => Object.assign(a, { ye: 1 })));
}
// 黑水、狐市不在勢力卡的名單裡：到了門檻說一聲
{ const H0 = hsRepAdd; hsRepAdd = function (n) { const v = hsRep(), r = H0.apply(this, arguments); for (const p of YE_PERK.hs) if (v < p[0] && hsRep() >= p[0]) log(`黑水聲望到了 ${p[0]}：${p[2]}。${p[3]}`, 'good'); return r; }; }

/* ---------- 六、據點裡屬於你的那一件：聲望到最高一級，擺在差事牌附近 ---------- */
const YE_KEEP = {   // 圖、x、y、名稱、說明（{n} 你的名字）
  dawn: ['wild', 87, 19, '留給你的盔', '樁上掛著一頂擦亮的盔，銅牌上刻著「{n}」。輪到你守夜，拿了就走。'],
  star: ['wild', 67, 18, '你的椅子', '天星分號門口留給你的椅子，墊子天天有人拍。椅腳的銅牌：「{n}・老主顧」。'],
  crow: ['sanwei', 33, 23, '認得你的鴉', '牠歪著頭看你，叫了一聲。橫木上的銅牌刻著「{n}」。'],
  warlord: ['zhenxi', 26, 21, '你的槍位', '兵器架上空著一格，牌子上寫「{n}」。別人的槍不許往這裡擺。'],
  yanzhu: ['yanzhou', 83, 38, '你的火', '石座上一朵小火，守窟人每晚替你添一回炭。座上刻著「{n}」。'],
  zhuque: ['zhennan', 50, 62, '刻了你名字的鼓', '城樓換下來的舊鼓，鼓邊一圈刻著立過功的人。最後一個是「{n}」。'],
  wanshen: ['fusang', 79, 41, '你的平安牌', '神木枝做的牌子，正面一個「安」字，背面是「{n}」。五色布條是大家一人一條繫上的。'],
  tiangong: ['qigong', 76, 37, '你的那一枚齒', '牆板上的齒輪一直在轉，中間那一枚刻著「{n}」。少了它，後面的都不動。'],
  xuanwu: ['zhenbei', 51, 11, '牆上記的一筆', '一塊牆磚，磚上刻著「{n}」，底下幾道短線，一道是一夜。'],
  shikui: ['yangzhai', 29, 34, '替你留的棺', '一口上好的空棺，棺頭繫著紅線，牌子寫「{n}・不急」。'],
  gumu: ['guchao', 28, 34, '你的蠱罐', '罐裡的東西認得你的腳步，一靠近就亮。罐上貼著「{n}」。'],
  qiongqi: ['qiongqi', 34, 34, '你的交椅', '鋪了獸皮的交椅，排在三當家後面。扶手上刀刻的兩個字：「{n}」。'],
  huangu: ['sanshen', 59, 31, '你的抽屜', '藥櫃最順手的一格是你的，骨牌上寫著「{n}」。裡頭備著一套尺寸剛好的零件。'],
  qinglong: ['zhendong', 75, 29, '借你用的書桌', '桌上攤著一本沒抄完的書，銅牌刻著「{n}」。筆洗得乾乾淨淨。'],
  beihai: ['hanyuan', 61, 52, '你的皮凳', '鯨骨撐的皮凳，坐面磨得發亮。牌子上畫了一個人，旁邊寫「{n}」。'],
  heshou: ['kunlun', 65, 74, '你的掌印', '繃在架上的皮，中間按著一枚掌印，是你的。角上的牌子寫著「{n}」。'],
  yinwu: ['kunlun', 17, 66, '你的蒲團', '蒲團上總浮著一縷紅霧，不散。邊上的牌子刻著「{n}」。'],
  hs: ['heishui', 30, 18, '你的貨箱', '碼頭上寫著「{n}」的箱子，沒有人會去開。箱上那盞燈，夜裡蓋著罩。']
};
const yeTop = (f) => Math.max(...((f === 'hs' ? YE_PERK.hs : FAC_PERK[f]).map(p => p[0])));
const yeKeepOn = (f) => yeLv(f) >= yeTop(f);
const yeKeepAt = (x, y) => Object.keys(YE_KEEP).find(f => { const L = YE_KEEP[f]; return L[0] === CUR_MAP && L[1] === x && L[2] === y; });
{ const fs0 = festSync; festSync = function () { fs0(); if (!S || !P || !OB) return; yeMarkSync();
  hwxObjs('yekeep', Object.keys(YE_KEEP).filter(f => YE_KEEP[f][0] === CUR_MAP && yeKeepOn(f)).map(f => [YE_KEEP[f][1], YE_KEEP[f][2], O.YE_KEEP, YE_KEEP_V.indexOf(f)])); }; }
Object.assign(ODEF[O.YE_KEEP], {
  use(x, y) { const f = yeKeepAt(x, y); if (f) log(YE_KEEP[f][4].replace('{n}', P.name)); },
  hint(k, x, y) { const f = yeKeepAt(x, y); return f ? { how: '撞上去', act: `看${YE_KEEP[f][3]}`, t: '', st: fqName(f), off: false } : null; }
});

/* ---------- 七、勢力面板：外區名聲一塊、黑水與狐市的好處 ---------- */
document.head.insertAdjacentHTML('beforeend', `<style>
.fac .yereg { display: grid; grid-template-columns: repeat(3, 1fr); gap: 6px; margin: 4px 0 10px; } .fac .yereg > div { border: 1px solid var(--line); padding: 6px 10px 8px; }
.fac .yereg b { font: 700 15px var(--f-story); } .fac .yereg span { margin-left: 8px; color: var(--muted); font-size: 12px; } .fac .yereg .bad { color: var(--danger); }
.fac .yereg i { display: block; position: relative; height: 6px; margin-top: 6px; background: rgba(255,255,255,.06); border: 1px solid var(--line); } .fac .yereg i u { position: absolute; left: 0; top: 0; bottom: 0; background: var(--accent); }
.fqp .yesv { display: grid; grid-template-columns: repeat(2, 1fr); gap: 6px; } .fqp .yesv .opt { margin: 0; }
</style>`);
const yeRegHTML = () => `<p class="rep">外區名聲：辦當地的差事、委託、懸賞、動靜、捐修會漲；偷、打人被看見、欠債不還會掉。面熟 ${YE.tier[0]}、信得過 ${YE.tier[1]}（牌上多一件好差事）、自己人 ${YE.tier[2]}；店價各少 2%。</p><div class="yereg">${YE_REGS.map(r => {
  const v = yeRep(r), t = yeTier(r), nx = YE.tier.find(x => v < x); return `<div><b>${FAR.NAME[r]}</b><span${t < 0 ? ' class="bad"' : ''}>${t < 0 ? '壞名聲' : YE_TN[t]}・${v}${nx && t >= 0 ? `，下一級 ${nx}` : ''}</span><i><u style="width:${clamp(v / YE.tier[2] * 100, 0, 100)}%"></u></i></div>`; }).join('')}</div>`;
{ const T0 = facTabRep; facTabRep = function () {
  let h = T0.apply(this, arguments);
  for (const f of ['hs', 'huli']) { const L = YE_PERK[f].map(p => `<span${yeLv(f) >= p[0] ? ' style="color:var(--paper)"' : ''} title="${esc(p[3])}">${p[0]} ${p[2]}</span>`).join('');
    h = h.replace(new RegExp(`(<b>${fqName(f)}</b><span>聲望 \\d+</span></div></div><div class="fhow">)(</div>)`), `$1${L}$2`); }
  return h + yeRegHTML();
}; }
