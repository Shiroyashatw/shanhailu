'use strict';
/* V2-9D 西山的玩：鬥雞（鎮西城市集南邊的雞場）、划拳（各地客棧通用：hqInn 一行登記）、賽腳力（官道驛站）、西山各處的骰寶桌。
 * 全走 9A 的底（boxiGame／boxiSite／共用面板／收攤上限／記錄），介面見 docs/specs/batch39/api_9A.md；畫在 art_boxi_xishan.js。
 * 鬥雞：純運氣。兩隻雞看得到體格、性子、近三場；賠率＝0.9／勝率（同一套鬥法跑三百回算勝率），回收約九成。
 *   自己養：跟莊家買一隻（背包裡一件「鬥雞」），一天餵一回（粟或麥穗、生肉，沒有就跟莊家買）長力氣、一天練一回長性子；一天下場一次，輸了養傷兩三天，不會死。
 * 划拳：靠眼力。兩人同時出 0–5 根手指、喊合計；只有一邊喊中，另一邊喝一碗、輸這一注。每個酒客愛出幾、愛猜你出幾，看幾把看得出來；他越醉越亂，醉倒了說一句平常不說的話。
 *   你喝多了（酒意，只在划拳裡用，一小時退一碗）伸不出那麼多手指；五碗坐不穩，歇一陣才能再划。
 * 賽腳力：純運氣。三個腳夫挑著擔子從驛站跑到十里亭再回來，押誰先回；看擔子輕重、近三趟。
 * 測試：window.BOXI_FIX＝[結果]：鬥雞 'r'|'b'（哪邊贏）、划拳 { o 他出, g 他猜你出 }、賽腳力 [名次]。
 * 存檔 S.boxi.ck { form {雞: [近三場 'W'|'L']}, mine { n, pw, gt, hurt, fed, tr, fought, w, l } }、S.boxi.hq { v 酒意, t }、S.boxi.ft { form {腳夫: [名次]} }；缺了補。 */
const XS = { ckFee: 5, ckPrize: 30, ckBuy: 20, ckGrain: 1, ckMeat: 3, hqWin: 1.8, hqCap: 30, cut: 0.9, mc: 300 };
const xsS = (k) => { const B = bxS(), o = B[k] || (B[k] = {}); if (!o.form) o.form = {}; return o; };
// 照勝率扣一成：押 1 兩中了拿回 0.9／勝率（捨到 0.05）
const xsOdds = (p) => Math.min(12, Math.max(1.1, Math.floor(XS.cut / p * 20) / 20));
const xsForm = (L) => (L && L.length ? L.join(' ') : '沒上過場');
// 一天裡第幾場：存在場子今天的狀態裡
const xsKey = (st, k, mul) => { if (st[k + 'd'] !== day()) { st[k + 'd'] = day(); st[k] = 0; } return day() * mul + st[k]; };

/* ================= 鬥雞 ================= */
// 十隻：名字、毛色（XS_CKC）、力（3–9）、性子（1–9，越大越敢撲、越不會逃）
const CK_R = [['紅冠子', 0, 7, 6], ['黑旋風', 1, 6, 8], ['白玉', 2, 4, 3], ['金爪', 3, 8, 4], ['泥鰍', 4, 3, 7], ['鐵將軍', 5, 9, 5],
  ['火燒雲', 0, 5, 9], ['老烏', 1, 7, 2], ['小霸王', 3, 5, 6], ['灰毛', 5, 6, 5]].map(([n, c, pw, gt], i) => ({ i, n, c, pw, gt }));
const ckBody = (pw) => (pw >= 8 ? '魁梧' : pw >= 6 ? '壯實' : pw >= 4 ? '中等' : '瘦小');
const ckTemp = (gt) => (gt >= 8 ? '兇，一上來就撲' : gt >= 6 ? '狠' : gt >= 4 ? '穩' : '膽小，打不過會跑');
const ckHp = (c) => 20 + c.pw * 2;
// 一場怎麼鬥：一來一往，撲（重、常落空）或啄（輕、準）；血見底倒下，膽小的見血少了會逃出圈；四十回合沒分出來看誰傷得輕
function ckFight(A, B, rng) {
  const F = [A, B], hp = F.map(ckHp), ev = [];
  for (let t = 0; t < 40; t++) {
    const i = rng() < 0.5 + (A.gt - B.gt) * 0.03 ? 0 : 1, j = 1 - i, a = F[i];
    const heavy = rng() < 0.3 + a.gt * 0.05, hit = rng() < (heavy ? 0.55 : 0.8), dmg = hit ? Math.max(1, Math.round((heavy ? 3 + a.pw * 0.7 : 1 + a.pw * 0.35) * (0.7 + rng() * 0.6))) : 0;
    hp[j] = Math.max(0, hp[j] - dmg); ev.push({ i, mv: heavy ? 1 : 2, hit, hp: hp.slice() });
    if (!hp[j]) return { win: i, how: '倒', ev };
    if (hp[j] < ckHp(F[j]) * 0.35 && rng() < (10 - F[j].gt) * 0.05) return { win: i, how: '逃', ev };
  }
  const r = hp.map((h, k) => h / ckHp(F[k])); return { win: r[0] >= r[1] ? 0 : 1, how: '時', ev };
}
const CKP = new Map();
const ckP = (a, b, k) => { const key = a + ',' + b + ',' + k; if (!CKP.has(key)) { const r = rcRng(rcSeed(k, 52)); let w = 0; for (let n = 0; n < XS.mc; n++) if (ckFight(CK_R[a], CK_R[b], r).win === 0) w++; CKP.set(key, w / XS.mc); if (CKP.size > 60) CKP.delete(CKP.keys().next().value); } return CKP.get(key); };
// 第 k 場配哪兩隻：勝率落在兩成五到七成五（太懸殊的不配）
function ckPair(k) {
  const r = rcRng(rcSeed(k, 51));
  for (let n = 0; n < 40; n++) { const a = Math.floor(r() * CK_R.length), b = Math.floor(r() * CK_R.length); if (a === b) continue; const p = ckP(a, b, k); if (p >= 0.25 && p <= 0.75) return { k, a, b, p, o: [xsOdds(p), xsOdds(1 - p)] }; }
  const p = ckP(0, 9, k); return { k, a: 0, b: 9, p, o: [xsOdds(p), xsOdds(1 - p)] };
}
const ckCur = (sid) => ckPair(xsKey(bxSt(sid), 'ck', 40));
// 真的鬥：另一個種子；測試塞了哪邊贏，就換種子直到那邊贏（畫面照那一場演）
function ckRun(A, B, k, want) {
  let f = null; for (let n = 0; n < 200; n++) { f = ckFight(A, B, rcRng(rcSeed(k, 53 + n))); if (want === undefined || f.win === want) break; }
  return f;
}
const ckMine = () => xsS('ck').mine || null;
const ckHas = () => countItem('xs_cock') > 0;
ITEMS.xs_cock = { n: '鬥雞', t: 'goods', v: 0, w: 1, ic: 'xs_cock',
  get desc() { const m = ckMine(); return m ? `自己養的鬥雞「${m.n}」：力 ${m.pw}、性子 ${m.gt}、${m.w} 勝 ${m.l} 敗${m.hurt > day() ? `，還在養傷（${m.hurt - day()} 天）` : ''}。鎮西雞場的莊家那裡餵、練、報名下場。` : '一隻鬥雞。'; } };
function ckForm(i, won) { const F = xsS('ck').form, L = F[i] || (F[i] = []); L.push(won ? 'W' : 'L'); if (L.length > 3) L.shift(); }

boxiGame('cock', {
  n: '鬥雞', luck: 1, mins: 15, bet: [1, 30], ms: 8600, cv: [880, 300],
  rule: ['兩隻雞下場鬥，押紅布或黑布那一隻。滑過格子看體格、性子、近三場；格子右下角是賠率：押 1 兩中了拿回那麼多。', '一隻倒下或逃出圈就分輸贏。賠率照勝率扣一成，純看運氣，玩久了莊家贏一成。', '自己養了雞，跟莊家說一聲就能報名下場。'],
  picks: ({ s }) => { const c = ckCur(s.id); return [c.a, c.b].map((i, j) => { const R = CK_R[i]; return { id: j ? 'b' : 'r', n: `${j ? '黑' : '紅'}布・${R.n}`, ic: xsCockIc(XS_CKC[R.c], j), tip: `體格${ckBody(R.pw)}・性子${ckTemp(R.gt)}\n近三場：${xsForm(xsS('ck').form[i])}\n押 1 兩中了拿回 ${c.o[j]} 兩`, odds: c.o[j] }; }); },
  play({ st, pick, bet, s }) {
    const c = ckCur(s.id), fx = bxFix(), f = ckRun(CK_R[c.a], CK_R[c.b], c.k, fx ? (fx === 'b' ? 1 : 0) : undefined), j = pick === 'b' ? 1 : 0, ret = f.win === j ? bxR2(bet * c.o[j]) : 0;
    st.ck++; ckForm(c.a, f.win === 0); ckForm(c.b, f.win === 1);
    const W = CK_R[f.win ? c.b : c.a], L = CK_R[f.win ? c.a : c.b];
    return { ret, out: { A: CK_R[c.a], B: CK_R[c.b], f }, txt: `${W.n}${f.how === '倒' ? `把${L.n}啄倒了` : f.how === '逃' ? `把${L.n}趕出了圈` : `傷得輕，贏了${L.n}`}；你押${CK_R[j ? c.b : c.a].n}` };
  },
  draw: (g, W, H, now, A) => xsDrawCock(g, W, H, now, A)
});
// 自己的雞下場：一天一場、報名 5 兩；對手照天數輪；贏了拿 30 兩，輸了養傷
boxiGame('ckown', {
  n: '自己的雞下場', luck: 0, mins: 20, bet: [XS.ckFee, XS.ckFee], ms: 8600, cv: [880, 300],
  rule: [`報名 ${XS.ckFee} 兩，跟雞場的一隻雞鬥一場；贏了拿 ${XS.ckPrize} 兩，一天一場。`, '力氣靠餵（粟、麥穗、生肉），性子靠每天練一回。', '輸了要養傷兩三天，不會死。'],
  play({ s }) {
    const m = ckMine(), R = CK_R[(day() * 7 + 3) % CK_R.length], fx = bxFix(), f = ckRun(m, R, day() * 40 + 39, fx ? (fx === 'b' ? 1 : 0) : undefined), won = f.win === 0;
    m.fought = day(); if (won) m.w++; else { m.l++; m.hurt = day() + (f.how === '倒' ? 3 : 2); }
    ckForm(R.i, !won);
    return { ret: won ? XS.ckPrize : 0, out: { A: Object.assign({ c: 0 }, m), B: R, f, mine: 1 }, txt: won ? `${m.n}贏了${R.n}，領彩金` : `${m.n}${f.how === '逃' ? '逃出了圈' : '被啄倒了'}，要養 ${m.hurt - day()} 天傷` };
  },
  draw: (g, W, H, now, A) => xsDrawCock(g, W, H, now, A)
});
function ckWhy(gid) {
  if (gid !== 'ckown') return '';
  const m = ckMine();
  if (!m || !ckHas()) return '你沒帶著自己的鬥雞：跟莊家買一隻。';
  if (m.hurt > day()) return `${m.n}還在養傷，${m.hurt - day()} 天後才能下場。`;
  if (m.fought === day()) return `${m.n}今天鬥過了，明天再來。`;
  return '';
}

/* ---------- 雞場：鎮西城市集南邊那條土街（竹圈、三只雞籠、收注的小桌、莊家白天在） ---------- */
const CK_AT = { desk: [69, 54], ring: [72, 54], coops: [[75, 54], [76, 54], [77, 54]], man: [69, 53] };
const CK_RING_CELLS = [[CK_AT.ring[0], CK_AT.ring[1]], [CK_AT.ring[0] + 1, CK_AT.ring[1]], [CK_AT.ring[0], CK_AT.ring[1] - 1], [CK_AT.ring[0] + 1, CK_AT.ring[1] - 1]];
boxiSite('zx_cock', {
  n: '鎮西雞場', map: 'zhenxi', at: [CK_AT.desk].concat(CK_RING_CELLS), games: ['cock', 'ckown'], hours: [9, 17], bet: [1, 30], cap: 150, big: 60, xs: 1,
  put: [[...CK_AT.desk, O.XS_CKDESK], [...CK_AT.ring, O.XS_RING, 0], ...CK_RING_CELLS.slice(1).map(([x, y]) => [x, y, O.WIDE]), ...CK_AT.coops.map(([x, y], i) => [x, y, O.XS_COOP, i])],
  why: ckWhy,
  npc: { id: 'zx_ckman', n: '雞販朱大嗓', role: '鎮西雞場・收注的莊家', job: 'trader', temper: 'frank', look: { head: 'band', hair: '#2a2018', skin: 2, body: 'vest', cloth: '#8a3a24', trim: '#e0b050', pants: '#3a3028' },
    pos: CK_AT.man, fx: 1, lines: ['「紅布黑布，押定了不退！」', '「看雞看腿，腿粗的撲得狠。」', '「自己養一隻？二十兩，我挑隻好的給你。」', '「孩子站遠點，雞會啄人。」'] }
});
MAPS.zhenxi.marks.push(['雞場', CK_AT.ring[0], CK_AT.ring[1]]);
// 開場的時候竹圈裡兩隻雞對著
{ const T0 = boxiTick; boxiTick = function () { T0(); if (mapId() !== 'zhenxi') return; const k = K(...CK_AT.ring); if (OB[k] === O.XS_RING) OVAR[k] = bxOpenAt(BX.S.zx_cock) ? 1 : 0; }; }
// 莊家：買雞、餵、練、報名下場
function ckBuy() {
  if (P.gold < XS.ckBuy) return '「二十兩，少一文都不賣。」';
  P.gold = bxR2(P.gold - XS.ckBuy); takeItems('xs_cock', countItem('xs_cock')); addItem('xs_cock', 1);
  const n = pick(['小鐵嘴', '赤羽', '虎頭', '大冠', '黑豆']); xsS('ck').mine = { n, pw: 3, gt: 3, hurt: 0, fed: -1, tr: -1, fought: -1, w: 0, l: 0 };
  UI.refresh(); log(`買了一隻鬥雞「${n}」，裝在小竹籠裡揹著（背包）。`, 'good');
  return `「這隻叫${n}，骨架子好。天天餵、天天練，過幾天就能下場。」`;
}
function ckFeed(meat) {
  const m = ckMine(); if (!m || !ckHas()) return '「雞呢？」'; if (m.fed === day()) return '「今天餵過了，撐壞了不鬥。」'; if (m.pw >= 10) return '「夠壯了，再餵就肥了。」';
  const own = meat ? (countItem('meat') ? 'meat' : '') : ['millet', 'wheat'].find(id => ITEMS[id] && countItem(id)) || '', cost = meat ? XS.ckMeat : XS.ckGrain;
  if (own) takeItems(own, 1); else if (P.gold < cost) return '銀兩不夠。'; else P.gold = bxR2(P.gold - cost);
  m.fed = day(); m.pw = Math.min(10, m.pw + (meat ? 2 : 1)); UI.refresh();
  log(`餵了${m.n}一${meat ? '把肉末' : '把穀子'}${own ? `（用了自己的${ITEMS[own].n}）` : `（${cost} 兩）`}：力 ${m.pw}。`, 'good');
  return meat ? '「吃肉的雞，啄人狠。」' : '「穀子養骨頭。」';
}
function ckTrain() {
  const m = ckMine(); if (!m || !ckHas()) return '「雞呢？」'; if (m.tr === day()) return '「今天練過了，明天再來。」'; if (m.gt >= 10) return '「這性子夠烈了。」';
  m.tr = day(); m.gt = Math.min(10, m.gt + 1); passTime(60, { safe: 1 }); log(`陪${m.n}練了一個小時（拿草把子逗牠撲）：性子 ${m.gt}。`, 'good');
  return '「看見沒，脖子上的毛都豎起來了。」';
}
{ const to0 = talkOpts; talkOpts = function (e, sub, atk) {
  const o = to0(e, sub, atk); if (sub || e.def !== 'zx_ckman') return o;
  const m = ckMine(), has = m && ckHas(), w = ckWhy('ckown');
  if (!has) o.unshift({ act: 'ck_buy', label: '買一隻鬥雞', extra: `${XS.ckBuy} 兩・自己養`, dis: P.gold < XS.ckBuy });
  else o.unshift({ act: 'ck_grain', label: '餵穀子', extra: m.fed === day() ? '今天餵過了' : `力 +1・${['millet', 'wheat'].some(id => ITEMS[id] && countItem(id)) ? '用自己的' : XS.ckGrain + ' 兩'}`, dis: m.fed === day() || m.pw >= 10 },
    { act: 'ck_meat', label: '餵肉末', extra: m.fed === day() ? '今天餵過了' : `力 +2・${countItem('meat') ? '用自己的生肉' : XS.ckMeat + ' 兩'}`, dis: m.fed === day() || m.pw >= 10 },
    { act: 'ck_train', label: '練一回', extra: m.tr === day() ? '今天練過了' : '1 小時・性子 +1', dis: m.tr === day() || m.gt >= 10 },
    { act: 'ck_fight', label: `讓${m.n}下場`, extra: w ? w.replace(/[。：].*$/, '') : `力 ${m.pw}・性子 ${m.gt}・報名 ${XS.ckFee} 兩`, dis: !!w });
  return o;
}; }
{ const ip0 = interactPanel; interactPanel = function (e, line) {
  ip0(e, line); if (!HEAD || HEAD.e !== e || !HEAD.on || e.def !== 'zx_ckman') return;
  Object.assign(HEAD.on, { ck_buy() { this.line = ckBuy(); }, ck_grain() { this.line = ckFeed(0); }, ck_meat() { this.line = ckFeed(1); }, ck_train() { this.line = ckTrain(); },
    ck_fight() { const w = boxiWhy('zx_cock', 'ckown', XS.ckFee); if (w) { this.line = w; return; } headClose(); boxiOpen('zx_cock', 'ckown'); } });
}; }

/* ================= 划拳 ================= */
const HQ_CALL = ['寶拳', '一點紅', '哥倆好', '三星照', '四季財', '五魁首', '六六順', '七巧', '八仙', '九連環', '全福壽'];
// 酒客：愛出幾（f）、愛猜你出幾（q）；醉倒了說一句平常不說的話（sec）
const HQ_W = [
  { n: '酒客老胡', f: 3, q: 2, look: { head: 'beard', hair: '#4a3a2a', skin: 2, body: 'tunic', cloth: '#5a4a3a', pants: '#2a2622' },
    lines: ['「來來來，划兩拳！輸的喝！」', '「三星照，三星照……」', '「我這手，三十年沒輸過幾回。」'], sec: '「嗝……我跟你說，那年窯塌，是我先跑的。我沒喊人。……別說出去。」' },
  { n: '腳夫鄧二', f: 5, q: 5, look: { head: 'kerchief', hair: '#2a2018', skin: 3, body: 'tunic', cloth: '#6a5a3a', pants: '#3a3028' },
    lines: ['「挑了一天擔子，喝兩碗才睡得著。」', '「五魁首！五魁首！」', '「划拳？行啊，輸了別賴。」'], sec: '「……我那擔子裡，有一回少了兩匹布。是我拿去換了酒。東家到今天都不知道。」' },
  { n: '酒客何秀才', f: 1, q: 0, look: { head: 'cap', hair: '#3a3028', skin: 1, body: 'robe', cloth: '#4a5a6a', trim: '#c8c0a0' },
    lines: ['「斯文人也划拳，入鄉隨俗。」', '「一點紅……此乃雅號。」', '「酒過三巡，詩興就來了。」'], sec: '「我、我考過四回……第四回根本沒進考場。在門口站了一天，就回來了。」' },
  { n: '老兵孫瘸子', f: 0, q: 4, look: { head: 'short', hair: '#8a8478', skin: 2, body: 'tunic', cloth: '#4a5040', pants: '#2a2e2a' },
    lines: ['「當兵的時候，划拳贏過校尉一罈酒。」', '「出拳要狠。寶拳！」', '「這條腿？狼咬的。別問。」'], sec: '「這條腿不是狼咬的……是自己人誤傷的。我替他瞞了二十年。」' },
  { n: '貨郎小錢', f: 4, q: 1, look: { head: 'hat', hair: '#2a2622', skin: 1, body: 'tunic', cloth: '#2f4a7a', hat: '#a8955c', pants: '#3a3540' },
    lines: ['「四季發財！划一個？」', '「今天生意好，請你一碗。」', '「賒帳？那得看交情。」'], sec: '「我那秤……短了二兩。一直都短二兩。你、你別跟天星的人說。」' },
  { n: '趕車的老羅', f: 2, q: 3, look: { head: 'hat', hair: '#3a3028', skin: 2, body: 'tunic', cloth: '#6a4a30', hat: '#5a4a32', pants: '#3a3028' },
    lines: ['「哥倆好啊！」', '「明早還要趕車，喝三碗就停。」', '「這條路我走了十五年，哪個坑我都認得。」'], sec: '「十五年……其實我認不得路。是馬認得。我睡著了牠都走得回去。」' }
];
const HQA = { mine: 0 };
function hqMe() { const B = bxS(), h = B.hq || (B.hq = { v: 0, t: S.t }); const dt = Math.floor((S.t - h.t) / 60); if (dt > 0) { h.v = Math.max(0, h.v - dt); h.t += dt * 60; } if (h.t > S.t) h.t = S.t; return h; }
const hqMax = () => 5 - Math.max(0, hqMe().v - 1);   // 酒意兩碗起，一碗少伸一根指頭
function hqSt(st) { if (st.hqd !== day()) Object.assign(st, { hqd: day(), dr: 0, h: [], out: 0, rep: 0 }); return st; }
// 他這一把：清醒時一半照習慣，一碗少一成；其餘亂出
const hqHand = (w, dr, r) => { const p = Math.max(0.12, 0.55 - dr * 0.09); return { o: r() < p ? w.f : Math.floor(r() * 6), g: r() < p ? w.q : Math.floor(r() * 6) }; };
const hqWho = (s) => (s.who ? DEF[s.who].n.replace(/^.*・/, '') : s.hq.n);
// 一間客棧有划拳：hqInn(場子, { n 客棧名, map, at 撞哪張桌子, pos 酒客站哪, fx, w 第幾個酒客（HQ_W）, put（沒給就把那格擺成放酒壺的桌子；false 不擺）, who 用現成的人當對手（不另擺人）, why, win 贏了以後 })
function hqInn(sid, d) {
  const w = Object.assign({}, HQ_W[d.w || 0], d.hq), at = d.at;
  return boxiSite(sid, {
    n: d.n, map: d.map, at: [at], games: ['hq'], hours: d.hours || [18, 26], bet: [1, 5], cap: XS.hqCap, big: 0, xs: 1, hq: w, who: d.who, win: d.win,
    put: d.put === false ? undefined : d.put || [[at[0], at[1], O.TABLE, 4]],
    npc: d.who ? undefined : { id: sid + '_w', n: w.n, role: `${d.n}・酒客`, job: 'drifter', temper: 'frank', look: w.look, pos: d.pos, fx: d.fx || 0, lines: w.lines },
    why(gid) {
      const s = BX.S[sid], st = hqSt(bxSt(sid)), n = hqWho(s);
      if (d.why) { const r = d.why(gid); if (r) return r; }
      if (st.out) return `${n}醉倒了，給人扶回去了。明天再來。`;
      if (gid && hqMe().v >= 5) return '你喝多了，坐都坐不穩。歇兩個小時再來。';
      return '';
    }
  });
}
boxiGame('hq', {
  n: '划拳', luck: 0, mins: 2, bet: [1, 5], ms: 1500, cv: [880, 280],
  rule: ['兩人同時伸手指（0 到 5）、喊合計。只有一邊喊中，另一邊喝一碗、輸這一注；都中或都沒中再來。', '上一排選你出幾，下一排選喊幾（就是猜他出幾）。看他前幾把：每個人都有愛出、愛喊的數。', '他越喝越亂，醉倒了會說平常不說的話。你自己喝多了伸不出那麼多手指，五碗坐不穩。'],
  picks: () => [0, 1, 2, 3, 4, 5].map(g => ({ id: 'g' + g, n: `喊${HQ_CALL[HQA.mine + g]}`, ic: bxTokURL(String(HQA.mine + g)), tip: `你出 ${HQA.mine}、猜他出 ${g}：合計 ${HQA.mine + g}` })),
  play({ s, st, pick, bet }) {
    hqSt(st); const w = s.hq, me = Math.min(HQA.mine, hqMax()), gs = +pick.slice(1), h = bxFix() || hqHand(w, st.dr, rnd), n = hqWho(s);
    const iHit = h.o === gs, heHit = h.g === me, M = hqMe();
    st.h.push([h.o, h.o + h.g]); if (st.h.length > 6) st.h.shift();
    let ret = bet, tag = iHit ? 'both' : 'none', line = '';
    if (iHit && !heHit) {
      ret = bxR2(bet * XS.hqWin); tag = 'win'; st.dr++;
      if (st.dr >= 5 && !st.out) { st.out = 1; line = w.sec; const r = rumorNew(); log(`${n}趴到桌上之前嘟囔：${w.sec}`, 'npc'); if (r) log(`他還說：「${r.text}」`, 'npc'); }
      if (s.win && !st.rep) { st.rep = 1; s.win(); }
    } else if (heHit && !iHit) { ret = 0; tag = 'lose'; M.v++; M.t = Math.min(M.t, S.t); }
    const head = `他出 ${h.o} 喊${HQ_CALL[h.o + h.g]}，你出 ${me} 喊${HQ_CALL[me + gs]}`;
    const txt = head + { win: `，你喊中了，${n}喝一碗`, lose: '，他喊中了，你喝一碗', both: '，都喊中，不算', none: '，都沒喊中，這把不算' }[tag];
    return { ret, out: { me, gs, o: h.o, g: h.g, tag, dr: st.dr, mv: M.v, line }, txt };
  },
  draw: (g, W, H, now, A) => xsDrawHq(g, W, H, now, A)
});
// 共用面板多一排「我出」：數字鍵 0–5 也能選
{ const B0 = boxiOpen; boxiOpen = function (sid, gid) {
  B0.apply(this, arguments); if (gid !== 'hq' || !PANEL || !PANEL.boxi) return;
  const P0 = PANEL, R0 = P0.render, K0 = P0.key;
  P0.render = function () {
    const r = R0.call(this), mx = hqMax(); HQA.mine = Math.min(HQA.mine, mx);
    const row = `<div class="bxrow"><span>我出</span>${cellsHTML([0, 1, 2, 3, 4, 5].map(n => ({ ic: bxURL('xh' + n, 32, 32, (g) => xsHand(g, 0, 0, n, 2)), n: `出 ${n}`, tip: n > mx ? '喝多了，手指頭伸不出那麼多' : `按 ${n} 也行`, act: 'hqm', arg: n, sel: n === HQA.mine, dim: n > mx })), 0)}</div>`;
    r.body = r.body.replace('<div class="bxrow"><span>押什麼</span>', row + '<div class="bxrow"><span>喊幾</span>'); return r;
  };
  P0.on.hqm = (n) => { if (!bxBusy() && +n <= hqMax()) HQA.mine = +n; };
  P0.key = function (c) { const m = /^(?:Digit|Numpad)([0-5])$/.exec(c); if (m && !bxBusy()) { P0.on.hqm(m[1]); renderPanel(); return true; } return K0.call(this, c); };
  renderPanel();
}; }
// 各處的划拳：灰窯老窯客棧、渡陰關關下酒肆、鎮西西城客棧、官道驛站的茶攤；窮奇寨聚義堂的長桌（馬三碗，入了夥或熟客才上桌，贏了寨裡聲望 +1，一天一次）
hqInn('hy_inn_hq', { n: '老窯客棧', map: 'wild', at: [97, 16], pos: [97, 17], fx: 0, w: 0 });
hqInn('dy_inn_hq', { n: '關下酒肆', map: 'guandao', at: [25, 25], pos: [25, 24], fx: 0, w: 3 });
hqInn('zx_inn_hq', { n: '西城客棧', map: 'zhenxi', at: [60, 35], pos: [60, 36], fx: 0, w: 4 });
hqInn('yz_tea_hq', { n: '官道驛站', map: 'guandao', at: [66, 37], pos: [66, 36], fx: 0, w: 1, hours: [17, 23] });
// 別區的客店也划：各有一個本地酒客（桌子用店裡現成的）。場子代號不用各圖的字首（zy_ 之類）：各圖的測試照字首數人
[
  ['hq_zb_inn', '鎮北客店', 'zhenbei', [40, 45], [39, 45], { n: '皮貨客老韓', f: 2, q: 5, look: { head: 'hat', hair: '#3a3028', skin: 2, body: 'tunic', cloth: '#5a4a40', hat: '#7a6a58', pants: '#2a2622' },
    lines: ['「北邊冷，不喝兩碗手都伸不直。」', '「哥倆好！哥倆好！」', '「今年的皮子好，雪下得早。」'], sec: '「那張白狐皮……是拿石灰水漂的。賣了三十兩。我到現在都繞著那家走。」' }],
  ['hq_zn_inn', '鎮南客店', 'zhennan', [40, 39], [40, 38], { n: '鹽販阿滿', f: 4, q: 3, look: { head: 'kerchief', hair: '#2a2018', skin: 3, body: 'tunic', cloth: '#7a4a3a', pants: '#3a3028' },
    lines: ['「南邊熱，酒要喝涼的。」', '「四季財！來不來？」', '「鹽這東西，走一趟山路重一趟。」'], sec: '「我那鹽……下雨天摻過沙。就那一回。那家的小孩後來見了我還喊叔。」' }],
  ['hq_zd_inn', '鎮東客店', 'zhendong', [39, 49], [40, 49], { n: '船工老秦', f: 1, q: 4, look: { head: 'short', hair: '#6a6458', skin: 3, body: 'tunic', cloth: '#3a5a6a', pants: '#2a3038' },
    lines: ['「船靠了岸，人才算活著回來。」', '「一點紅——」', '「海上不許喝，上了岸補回來。」'], sec: '「那回起大浪，我說是繩子自己斷的……是我砍的。不砍，一船人都得下去。貨主到今天還在找那根繩子。」' }],
  ['hq_zy_inn', '招搖客店', 'zhaoyao', [55, 49], [55, 48], { n: '採藥的老桂', f: 5, q: 0, look: { head: 'beard', hair: '#8a8478', skin: 2, body: 'tunic', cloth: '#4a6a4a', pants: '#3a3a2a' },
    lines: ['「山上下來，先喝一碗壓壓驚。」', '「五魁首！」', '「桂花開的時候，這店裡坐不下人。」'], sec: '「我說我在崖上見過祝餘草成片地長……沒有的事。我就是怕人家說我老了、爬不上去了。」' }],
  ['hq_hs_inn', '船屋客棧', 'heishui', [41, 31], [40, 31], { n: '撐船的老莫', f: 0, q: 2, look: { head: 'hat', hair: '#2a2622', skin: 3, body: 'tunic', cloth: '#2a3a3a', hat: '#4a4a3a', pants: '#22282a' },
    lines: ['「黑水渡的規矩：酒桌上的話，下了桌不算。」', '「寶拳！」', '「夜裡的船錢，比白天貴一倍。」'], sec: '「有一夜我載過一個人，到了對岸他沒給錢，我也沒敢要。……第二天盟裡的人來問，我說那夜沒出船。」' }]
].forEach(([sid, n, map, at, pos, hq]) => hqInn(sid, { n, map, at, pos, put: false, hq }));
hqInn('qq_hall_hq', { n: '聚義堂', map: 'qiongqi', at: [34, 20], put: false, who: 'qq3_l2',
  hq: { f: 3, q: 3, sec: '「三碗不倒……四碗倒。我、我其實兩碗就暈了。前頭那兩碗，是水。」' },
  why: () => !S.ents.some(e => e.def === 'qq3_l2' && !e.dead) ? '馬三碗不在。' : evIn() === 'qq' || sflTier('qiongqi') >= 1 ? '' : '這張桌子寨裡的人才上：入了夥，或是在寨裡混熟了。',
  win: () => facRep('qiongqi', 1, '划拳贏了馬三碗') });

/* ================= 賽腳力 ================= */
// 八個腳夫：名字、衣色、腳力（3–9）、性子（0–8，越大越會失腳也越會衝）
const FT_R = [['鄧二', '#6a5a3a', 7, 3], ['大牛', '#4a5a3a', 5, 1], ['猴子', '#8a3a24', 8, 7], ['老秦', '#4a4a5a', 4, 0], ['黑皮', '#2a2a30', 6, 5], ['小喜', '#2a5a7a', 6, 2], ['石頭', '#6a6a60', 3, 1], ['阿旺', '#7a5a2a', 7, 6]]
  .map(([n, c, spd, tmp], i) => ({ i, n, c, spd, tmp }));
const FT_LOAD = ['輕擔', '中擔', '重擔'];
const ftSay = (h) => (h.tmp >= 6 ? '腳快，就是常絆跤。' : h.spd >= 7 ? '這條路他閉著眼都跑得完。' : h.spd <= 4 ? '穩，就是慢。' : '說不準，看今天腿腳。');
// 一趟：各自要幾刻（腳力快、擔子輕跑得快；性子大的起伏大、會失腳）
function ftRun(H, r) {
  const T = H.map(h => { let t = 30 / (1 + h.spd * 0.04 - h.load * 0.05) * (1 + (r() - 0.5) * (0.3 + h.tmp * 0.03)); if (r() < 0.04 + h.tmp * 0.012) t += 2.5; return t; });
  return { T, order: T.map((t, i) => [t, i]).sort((a, b) => a[0] - b[0]).map(x => x[1]) };
}
// 第 k 趟：八個裡抽三個、各挑一副擔子；勝率太懸殊（有人不到一成）就重抽
function ftRace(k) {
  for (let n = 0; ; n++) {
    const r = rcRng(rcSeed(k, 61 + n * 7)), L = FT_R.map(h => h.i);
    for (let i = L.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [L[i], L[j]] = [L[j], L[i]]; }
    const H = L.slice(0, 3).map(i => Object.assign({}, FT_R[i], { load: Math.floor(r() * 3) })), m = rcRng(rcSeed(k, 62)), w = [0, 0, 0];
    for (let q = 0; q < XS.mc; q++) w[ftRun(H, m).order[0]]++;
    if (w.every(c => c >= XS.mc * 0.1) || n > 30) return { k, H, o: w.map(c => xsOdds(Math.max(1, c) / XS.mc)) };
  }
}
const FTC = new Map();
const ftCur = (sid) => { const k = xsKey(bxSt(sid), 'ft', 30); if (!FTC.has(k)) { FTC.set(k, ftRace(k)); if (FTC.size > 20) FTC.delete(FTC.keys().next().value); } return FTC.get(k); };
boxiGame('foot', {
  n: '賽腳力', luck: 1, mins: 30, bet: [1, 20], ms: 6500, cv: [880, 280],
  rule: ['三個腳夫挑著擔子從驛站跑到十里亭再回來，押誰先回。滑過格子看擔子輕重、近三趟、腳行頭的話。', '格子右下角是賠率：押 1 兩中了拿回那麼多。一趟半個小時。', '純看運氣：賠率照勝率扣一成，玩久了莊家贏一成。'],
  picks: ({ s }) => { const c = ftCur(s.id); return c.H.map((h, j) => ({ id: 'p' + j, n: `${h.n}・${FT_LOAD[h.load]}`, ic: bxURL('ftp' + h.i + h.load, 32, 32, (g) => g.drawImage(xsPorterCv(h.c, 0, h.load), 5, 6)), tip: `近三趟：${xsForm(xsS('ft').form[h.i])}\n腳行頭：「${ftSay(h)}」\n押 1 兩中了拿回 ${c.o[j]} 兩`, odds: c.o[j] })); },
  play({ s, st, pick, bet }) {
    const c = ftCur(s.id), fx = bxFix(); let run = ftRun(c.H, rcRng(rcSeed(c.k, 63)));
    if (fx) { const T = run.order.map(i => run.T[i]); run = { T: c.H.map((h, i) => T[fx.indexOf(i)]), order: fx.slice() }; }
    st.ft++; const F = xsS('ft').form; run.order.forEach((i, p) => { const L = F[c.H[i].i] || (F[c.H[i].i] = []); L.push(p + 1); if (L.length > 3) L.shift(); });
    const j = +pick.slice(1), ret = run.order[0] === j ? bxR2(bet * c.o[j]) : 0;
    return { ret, out: { H: c.H, run, j }, txt: `${c.H[run.order[0]].n}先回到驛站；你押${c.H[j].n}` };
  },
  draw: (g, W, H, now, A) => xsDrawFoot(g, W, H, now, A)
});
const FT_AT = [64, 36];
boxiSite('yz_foot', {
  n: '官道驛站', map: 'guandao', at: [FT_AT], games: ['foot'], hours: [7, 17], bet: [1, 20], cap: 100, big: 50, xs: 1, put: [[...FT_AT, O.XS_FOOT]],
  npc: { id: 'yz_ftman', n: '腳行頭老馮', role: '官道驛站・腳行頭', job: 'trader', temper: 'frank', look: { head: 'hat', hair: '#3a3028', skin: 2, body: 'tunic', cloth: '#5a4030', hat: '#6a5a3a', pants: '#2a2622' },
    pos: [FT_AT[0], FT_AT[1] + 1], fx: 0, lines: ['「押哪個？挑重擔的別小看。」', '「一趟到十里亭來回，半個小時。」', '「腳夫跑贏了，彩頭分他一份。」'] }
});

/* ================= 西山各處的骰寶桌（9A 的骰寶） ================= */
const xsSbMan = (id, n, role, pos, cloth) => ({ id, n, role, job: 'trader', look: { head: 'short', hair: '#2a2622', skin: 2, body: 'tunic', cloth, pants: '#2a2622' }, pos, fx: -1,
  lines: ['「買定離手，開！」', '「大小一賠一，圍骰通殺。」', '「孩子回家去，這桌不是你玩的。」'] });
// 關下酒肆不擺骰寶桌：屋裡只有一條走道，兩格寬的桌子怎麼擺都會擋住櫃台後面或東邊的門（road 測試查得到）。渡陰關要賭骰寶去鬼市骰坊；酒肆留划拳。
boxiSite('zx_inn_sb', { n: '西城客棧', map: 'zhenxi', at: [[63, 35]], games: ['sicbo'], hours: [17, 24], bet: [1, 20], cap: 120, big: 60,
  put: [[63, 35, O.BX_SBT], [64, 35, O.WIDE]], npc: xsSbMan('zx_sbman', '搖盅的柳三娘', '西城客棧・骰寶桌', [65, 35], '#7a3a4a') });
boxiSite('gm_dice_sb', { n: CASD.name, map: 'guandao', at: [[10, 67]], games: ['sicbo'], bet: [2, 50], cap: 200, big: 100, lic: false,
  put: [[10, 67, O.BX_SBT], [11, 67, O.WIDE]], why: () => (casOpen() ? '' : casWhy()), npc: xsSbMan('gm_sbman', '搖盅的啞巴陳', '鬼市骰坊・骰寶桌', [12, 67], '#3a2a3a') });

/* ---------- 撞上去、提示列：我的場子擺在現成的桌子上（客棧的桌子、窮奇寨的長桌），撞那一格就開，不靠物件自己的 use ---------- */
const xsSiteAt = (x, y) => { const s = boxiSiteAt(x, y); return s && s.xs ? s : null; };
{ const I0 = interactObj; interactObj = function (x, y) { if (xsSiteAt(x, y)) return boxiUse(x, y); return I0.apply(this, arguments); }; }
{ const H0 = objHint0; objHint0 = function (k) { const r = wideRoot(k), x = r % MW, y = (r / MW) | 0; return OB[r] && xsSiteAt(x, y) ? boxiHint(r, x, y) : H0.apply(this, arguments); }; }

/* ---------- 說明頁「博戲」多幾列 ---------- */
{ const HP0 = helpPages; helpPages = function () {
  const p = HP0(), pg = p.find(x => x[0] === '博戲'); if (pg) pg[1] += kv([
    ['鬥雞', `鎮西城市集南邊的雞場，白天開。押紅布或黑布，賠率照勝率扣一成。跟莊家買一隻自己養（${XS.ckBuy} 兩）：一天餵一回、練一回，一天下場一次，贏了 ${XS.ckPrize} 兩，輸了養傷`],
    ['划拳', '灰窯老窯客棧、渡陰關關下酒肆、鎮西西城客棧、官道驛站，傍晚以後有酒客。看他愛出幾、愛喊幾；你喝多了伸不出那麼多手指。窮奇寨聚義堂也划，寨裡的人才上桌'],
    ['賽腳力', '官道驛站白天：三個腳夫挑擔子跑到十里亭來回，押誰先回'],
    ['骰寶', '灰窯老窯客棧之外，西城客棧傍晚也開，鬼市骰坊開市時有一張大注的']]);
  return p;
}; }
