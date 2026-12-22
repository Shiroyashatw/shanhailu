'use strict';
/* V2-0E 西山的兩場大賽（照 cup.js 的底登記；介面見 docs/specs/batch40/api_0A.md；獎盃畫在 art_cup_xishan.js）：
 *   白虎盃：鎮西跑馬場，春 20 日（白虎校閱那天：上午校場列陣，午後跑馬場的白虎盃當重頭戲）13、15、17 點。賽馬競速賽，八騎兩組預賽各取前二、四騎決賽。
 *     自己的馬下場（要有馬、上場時牽在身邊；馬的底照騎術 rdHorse，按住空白鍵催馬，跑法照 boxi_race 下場那一套 rcStep）；沒有馬只押冠軍。
 *     對手是有名有姓的騎手與馬（白虎軍的騎兵、洪爐會的少東、官道的驛卒、外地的馬販）：先衝的、後勁長的、怕泥的、愛泥的。
 *     當天上午到開跑前下過雨就跑泥地（cxMud）：榜上寫、跑的時候算（rcStep 的 mud）。冠軍「白虎盃魁首」、一匹銅馬、白虎軍聲望。下場跑完長騎術。
 *   鬥雞大會：鎮西雞場，秋 5 日 10、13、16 點。鬥雞淘汰賽，自己養的雞下場（9D 的養雞）；沒養雞只押冠軍。
 *     一輪打完雞會累、會傷：下一輪照剩下的力氣打（c.cxh）；兩輪之間找雞販朱大嗓餵一口、讓牠歇一歇（各一次）。輸了養傷兩三天，不會死（9D 的規矩）。
 *     冠軍「雞王」、金雞籠、鎮西人緣；你的雞名字前面多「常勝」，之後平常下場彩金少給（人人都知道牠會贏）。
 * 存檔：大賽的進度在 S.cup.cur.<id>（底的），另加 cxh 你的雞剩幾成力氣、cxn 鬥了幾場、cxf／cxr 哪一場之後餵過／歇過；雞的 cx＝拿過雞王。都可缺。
 * 測試：window.CX_MUD＝true|false 指定白虎盃的場地；鬥雞那一場可以塞 window.BOXI_FIX＝['r'|'b']（r 你贏）。 */

/* ================= 獎盃 ================= */
cupTrophyDef('cup_cxbh', 'cup_t_cxbh', { n: '白虎盃銅馬', o: O.CX_T_HORSE, comfort: 3, t: '白虎盃魁首的一匹銅馬，前蹄揚起，立在木座上' });
cupTrophyDef('cup_cxck', 'cup_t_cxck', { n: '金雞籠', o: O.CX_T_CAGE, comfort: 3, t: '鬥雞大會雞王的金漆雞籠，籠頂立一隻銅雞' });
const CX_LK = (o) => Object.assign({ hair: '#2a2622', skin: 2, body: 'tunic', pants: '#2a2622' }, o);

/* ================= 白虎盃：賽馬競速賽 ================= */
// 騎手、馬、毛色（RC_H 的序號）、快 耐 性子 泥地（1 愛泥、−1 怕泥）、強度（押冠軍的賠率用）
const CX_RIDERS = [
  ['騎兵韓烈', '烏騅', 1, 8, 7, 3, 0, 8, { head: 'helmet', body: 'armor', cloth: '#dfe6ee' }, '「烏騅是營裡的頭馬，出閘就搶，一路領到底。」'],
  ['伍長石敢', '白額', 2, 6, 9, 1, 1, 7, { head: 'helmet', body: 'armor', cloth: '#9aa2ae', skin: 3 }, '「白額後勁長。頭一圈讓你們，最後一段見真章。」'],
  ['少東洪二', '赤焰', 6, 9, 4, 7, -1, 7, { head: 'cap', body: 'robe', cloth: '#8a3a24', trim: '#e0b050', skin: 1 }, '「赤焰起步沒人追得上，就怕下雨，一沾泥就慢。」'],
  ['驛卒小魯', '快腳', 4, 6, 8, 2, 1, 6, { head: 'hat', hat: '#4a5a3a', cloth: '#3a5a3a' }, '「天天送文書，雨天的泥路我們跑慣了。」'],
  ['馬販阿史', '黃沙', 3, 7, 6, 5, 0, 6, { head: 'hood', cloth: '#7a6a40', skin: 3 }, '「黃沙脾氣不定，心情好就是頭馬。」'],
  ['胡商老康', '雪青', 9, 7, 5, 6, -1, 5, { head: 'beard', hair: '#6a5a4a', body: 'robe', cloth: '#4a3a6a' }, '「雪青是西邊來的好馬，就怕泥，求老天別下雨。」'],
  ['牧戶阿木', '花斑', 7, 5, 8, 3, 1, 5, { head: 'band', cloth: '#6a5a3a', skin: 3 }, '「花斑在草原上長大，泥地乾地一樣跑。」'],
  ['老騎手秦三', '老青', 4, 4, 9, 1, 1, 4, { head: 'short', hair: '#8a8478', cloth: '#4a4038' }, '「騎了三十年，今年跑最後一回，不爭頭名。」']
].map(([n, hn, h, spd, sta, tmp, mud, s, look, say]) => ({ n, hn, coat: RC_H[h].coat, mane: RC_H[h].mane, spd, sta, tmp, mud, s, look: CX_LK(look), say }));
cupDef('cxbh', {
  n: '白虎盃', map: 'zhenxi', where: '鎮西跑馬場', site: 'zx_race', game: 'race', at: [0, 20], fest: 'baihu', fee: 10, fmt: 'race', rounds: [780, 900, 1020], beat: '跑贏了',
  foes: CX_RIDERS,
  prize: { gold: [80, 30, 15], cup: 'cup_cxbh', title: '白虎盃魁首', rep: ['warlord', 3] },
  meS: () => clamp(4 + Math.floor(rideLv() / 20), 1, 9),
  need: (k) => (k === 'sign' ? (S.mount && S.mount.own ? (typeof zqRaceWhy === 'function' ? zqRaceWhy() : '') : '要有自己的馬才能下場，沒有馬可以押冠軍')
    : rcMeHere() ? '' : '把你的馬牽到跑馬場（騎著或帶在身邊）才上得了場。'),
  board: [96, 24], flags: [[98, 22, 0], [100, 23, 1], [104, 23, 2], [106, 22, 3]],
  wait: [[94, 25], [95, 25], [97, 25], [98, 25], [105, 25], [107, 25], [109, 25], [110, 25]],
  crowd: [[99, 23, '看校閱的老漢', '「校閱看完看賽馬，今年春天沒白過。」', { head: 'beard', hair: '#8a8478', cloth: '#5a4a3a' }],
    [105, 23, '白虎營的兵', '「韓烈騎烏騅，營裡押他的人最多。」', { head: 'helmet', body: 'armor', cloth: '#9aa2ae' }],
    [108, 23, '押注的行商', '「押冷門才有意思，賠得多。」', { head: 'hat', hat: '#5a4a32', cloth: '#6a5a3a' }],
    [109, 22, '牽馬的小廝', '「少東家的赤焰昨晚多吃了一斗豆子。」', { head: 'cap', cloth: '#7a3a2a' }]]
});
// 場地：那天 6 點到開跑前下過雨就是泥地（跟跑馬場平常一樣看 SHL_TIME.weatherHere）
function cxMud(y) {
  if (typeof window.CX_MUD === 'boolean') return window.CX_MUD;
  const T = SHL_DATA.TIME, D = CUP.cxbh, t0 = (y * T.YEAR_DAYS + D.at[0] * T.SEASON_DAYS + D.at[1] - 1) * 1440;
  return [6, 8, 10, 12, 13].some(h => /rain|downpour|storm|typhoon/.test(SHL_TIME.weatherHere(t0 + h * 60)));
}
const cxMudNow = () => { const c = cupS().cur.cxbh; return c ? cxMud(c.y) : false; };
// 場上的一匹：你的馬照騎術（rdHorse）
const cxRH = (f) => (f.me ? Object.assign(rdHorse(S.mount && S.mount.n), { me: 1 }) : { n: f.hn, who: f.n, spd: f.spd, sta: f.sta, tmp: f.tmp, mud: f.mud, coat: f.coat, mane: f.mane });
BX.G.race.cupSim = (field, rng) => rcRun(field.map(cxRH), cxMudNow(), rng).order;
// 你那一組：照驛傳的那一套（CUPR、cupRunUrge、cupRunEnd 在 cup_base.js），換成馬、算泥地
BX.G.race.cupRun = function (field, done, ctx) {
  const mud = cxMud(ctx.c.y), H = field.map(cxRH), rng = rcRng(strH('cxbh:' + ctx.c.y) + ctx.r * 7);
  Object.assign(CUPR, { H, rng, mud, mi: field.findIndex(f => f.me), press: -1e9, last: performance.now(), fin: 0, msg: '', ctx, pre: 0,
    cb: (o) => { const pl = o.indexOf(CUPR.mi); gainProf('qima', pl === 0 ? 8 : 4); done(o); } });
  CUPR.auto = window.CUP_RUN || (!casAnimOn() ? 'smart' : null);
  passTime(20, { safe: 1 });
  CUPR.st = rcNew(H, rng);
  if (CUPR.auto) { while (!rcDone(CUPR.st)) rcStep(CUPR.st, H, mud, rng, cupRunUrge); cupRunEnd(); }
  CUPR.t0 = performance.now();
  casOpenPanel({
    cas: 1, cupRun: 1, draw: cxRunDraw,
    render() {
      return { title: `${esc(ctx.D.n)}・${ctx.rn} <small>跑一圈・${mud ? '雨後泥地' : '乾地'}・按住空白鍵催馬，催太兇馬力見底會掉速</small>`, cls: 'cas bxp',
        body: `${cvHTML(880, 300)}<p class="note bxres">${esc(CUPR.fin ? CUPR.msg + '騎術長了。' : '……')}</p><div class="row">${optHTML({ act: 'leave', label: '回去', extra: 'Esc', cls: 'hot', dis: !CUPR.fin })}</div>` };
    },
    on: { leave() { if (CUPR.fin) closePanel(); } },
    key(c) { if (!CUPR.fin) { if (c === 'Space') CUPR.press = performance.now(); return true; } if (c === 'Enter' || c === 'Space') { closePanel(); return true; } return false; }
  });
};
// 畫：看台這一面的直道，四條道；馬從左跑到右（照 rcDraw）
function cxRunDraw(g, W, H, now) {
  g.imageSmoothingEnabled = false;
  const st = CUPR.st, Hs = CUPR.H, mud = CUPR.mud, TK = CUP_RUN_TICK;
  g.fillStyle = '#5a7a3a'; g.fillRect(0, 0, W, H);
  g.fillStyle = '#3a2a20'; g.fillRect(0, 0, W, 46);
  for (let i = 0; i < 80; i++) { const x = (i * 53) % W, y = 8 + (i * 17) % 30; g.fillStyle = ['#8a3a34', '#dfe6ee', '#6a6a3a', '#c8a080'][i % 4]; g.fillRect(x, y, 6, 8); g.fillStyle = '#e0b890'; g.fillRect(x + 1, y - 4, 4, 4); }   // 看台上的人（白的是白虎兵）
  for (let i = 0; i < 12; i++) { const x = 30 + i * 74; g.fillStyle = CUP_FLAGC[i % 4]; g.beginPath(); g.moveTo(x, 2); g.lineTo(x + 14, 6); g.lineTo(x, 10); g.fill(); }   // 彩旗
  g.fillStyle = '#eeeee6'; g.fillRect(0, 48, W, 4); g.fillRect(0, H - 22, W, 4);
  g.fillStyle = mud ? '#6a5038' : '#a07848'; g.fillRect(0, 54, W, H - 78);
  for (let i = 0; i < 160; i++) { g.fillStyle = mud ? 'rgba(40,28,20,.45)' : 'rgba(60,40,20,.25)'; g.fillRect((i * 97) % W, 56 + (i * 31) % (H - 82), mud ? 9 : 3, mud ? 3 : 1); }
  const L = 60, X1 = W - 70, lane = (H - 80) / Hs.length;
  let tt;
  if (!CUPR.fin && !CUPR.auto) { while (now - CUPR.last >= TK && !rcDone(st)) { CUPR.last += TK; rcStep(st, Hs, mud, CUPR.rng, cupRunUrge); } if (rcDone(st)) { cupRunEnd(); renderPanel(); } tt = st.tr.length - 1 + Math.min(1, (now - CUPR.last) / TK); }
  else tt = casAnimOn() ? (now - CUPR.t0) / TK : 1e9;
  g.fillStyle = '#efe6cf'; g.fillRect(X1, 52, 3, H - 74); g.fillStyle = '#c8302a'; g.fillRect(X1 - 2, 52, 7, 6);
  const posAt = (i) => { const a = Math.min(st.tr.length - 1, Math.floor(tt)), b = Math.min(st.tr.length - 1, a + 1), u = Math.min(1, Math.max(0, tt - a)); return Math.min(RC_D + 4, st.tr[a][i] + (st.tr[b][i] - st.tr[a][i]) * u); };
  const ord = rcOrder(st);
  Hs.forEach((h, i) => {
    const y = 58 + i * lane, p = posAt(i), x = L + (X1 - L) * p / RC_D, run = p < RC_D + 3 && p > 0, f = run ? Math.floor(now / 110) % 2 : 0;
    g.fillStyle = 'rgba(255,255,255,.12)'; g.fillRect(0, y + lane - 1, W, 1);
    const im = h.me ? bxHorse(MT_C.b, MT_C.mane, RC_CLOTH[5], f) : bxHorse(h.coat, h.mane, RC_CLOTH[i], f);
    g.save(); g.translate(x + 30, y + lane / 2 - 22); g.scale(-1.5, 1.5); g.drawImage(im, 0, 0); g.restore();
    const pl = st.fin[i] <= tt ? ord.indexOf(i) + 1 : 0, nm = h.me ? `你・${h.n}` : `${h.who}・${h.n}`;
    ctext(g, pl ? `第 ${pl}・${nm}` : nm, pl ? x - 34 : x + 36, y + lane / 2, { sz: 13, b: !!pl || !!h.me, c: h.me ? '#f2d27a' : '#efe6cf', al: pl ? 'right' : 'left' });
  });
  ctext(g, mud ? '雨後泥地：怕泥的馬慢、愛泥的快' : '乾地', W - 20, H - 9, { al: 'right', sz: 12, c: '#efe6cf' });
  if (CUPR.mi >= 0) { const e = Math.max(0, st.e[CUPR.mi]) / RC_E(Hs[CUPR.mi]); g.fillStyle = 'rgba(13,10,8,.85)'; g.fillRect(W - 272, 10, 262, 26); if (!CUPR.fin) g.fillRect(12, 10, 236, 26); g.fillStyle = '#0d0a08'; g.fillRect(W - 230, 14, 210, 18); g.fillStyle = e > 0.25 ? '#8fd07f' : '#ee6a5c'; g.fillRect(W - 228, 16, 206 * e, 14); ctext(g, '馬力', W - 262, 23, { sz: 13, b: 1 }); if (!CUPR.fin) ctext(g, '按住空白鍵催馬，留力到最後', 20, 24, { sz: 14, b: 1, c: '#f2d27a' }); }
  if (CUPR.fin && CUPR.msg && tt >= st.tr.length - 1) { g.fillStyle = 'rgba(10,6,4,.8)'; g.fillRect(W / 2 - 200, H / 2 - 20, 400, 40); ctext(g, CUPR.msg, W / 2, H / 2, { al: 'center', b: 1, sz: 16, c: '#f2d27a' }); }
}
// 輪到你的時候撞押注的棚子也是上場（棚子有自己的面板，不走 boxiUse）
{ const B = ODEF[O.BX_BOOTH], U0 = B.use, H0 = B.hint, t = () => mapId() === 'zhenxi' && cupTurn(CUP.cxbh);
  B.use = function () { if (t()) return void cupPlay('cxbh'); return U0.apply(this, arguments); };
  B.hint = function () { const r = t(); return r ? { how: '撞上去', act: '上場・白虎盃', t: CUP_RN.race[r.r], st: '輪到你了', off: false } : H0.apply(this, arguments); }; }
// 白虎校閱那天：上午校閱、午後白虎盃，同一件事
FL_STR.today.baihu += '午後跑馬場辦白虎盃，13 點起跑。';
FL_STR.talk.baihu.push('校閱看完去跑馬場，白虎盃午後開跑。');

/* ================= 鬥雞大會：鬥雞淘汰賽 ================= */
// 主人、雞、毛色（XS_CKC）、力、性子、強度
const CX_CKS = [
  ['屠戶胡大', '鐵頭', 0, 6, 7, 5, { head: 'band', body: 'apron', cloth: '#7a3a2a', build: 'tall' }, '「鐵頭吃肉末長大的，啄人見血。」'],
  ['茶博士阿福', '白玉兒', 2, 4, 5, 3, { head: 'cap', cloth: '#4a5a6a', skin: 1 }, '「養著玩的，輸了也不心疼。」'],
  ['老兵趙瘸', '獨眼龍', 1, 7, 8, 7, { head: 'short', hair: '#8a8478', cloth: '#4a5040' }, '「獨眼龍瞎了一隻眼，照樣把對手啄跑。」'],
  ['鄉紳錢老爺', '金冠', 3, 8, 4, 6, { head: 'hat', hat: '#2a2622', body: 'robe', cloth: '#6a4a2a', trim: '#e0b050', skin: 1 }, '「金冠花了五十兩，別讓我丟臉。」'],
  ['劉嬸', '蘆花', 5, 5, 6, 4, { head: 'bun', hair: '#4a3a30', body: 'robe', cloth: '#5a6a4a', skin: 1 }, '「蘆花是我一把米一把米餵大的。」'],
  ['雞頭王麻子', '黑煞', 1, 9, 7, 9, { head: 'beard', hair: '#2a2018', cloth: '#2a2a30', trim: '#c8302a' }, '「黑煞上場，別的雞腿就軟了。」'],
  ['腳夫石柱', '大紅袍', 0, 6, 5, 4, { head: 'kerchief', cloth: '#6a5a3a', skin: 3 }, '「搬了一年貨，就等這一天。」'],
  ['白虎兵阿彪', '虎崽', 3, 7, 7, 7, { head: 'helmet', body: 'armor', cloth: '#9aa2ae' }, '「營裡湊錢養的，輸了回去要挨罵。」'],
  ['藥鋪小伙', '青腳', 4, 5, 8, 5, { head: 'short', body: 'apron', cloth: '#4a6a4a' }, '「餵藥渣長大的，脾氣燥得很。」']
].map(([n, ck, c, pw, gt, s, look, say]) => ({ n, ck, c, pw, gt, s, look: CX_LK(look), say }));
const CX_CK = { win: 20, feed: 0.3, rest: 0.2, foe: [1, 0.85, 0.75] };   // 常勝雞平常下場的彩金、餵一口／歇一歇回幾成、對手每一輪剩幾成力氣（他也打過）
cupDef('cxck', {
  n: '鬥雞大會', map: 'zhenxi', where: '鎮西雞場', site: 'zx_cock', game: 'cock', at: [2, 5], fee: 10, fmt: 'ko', rounds: [600, 780, 960], beat: '鬥贏了',
  foes: CX_CKS,
  prize: { gold: [60, 25, 10], cup: 'cup_cxck', title: '雞王', fav: ['zhenxi', 2] },
  meS: () => { const m = ckMine(); return m ? clamp(Math.round((m.pw * 2 + m.gt) / 3), 1, 9) : 3; },
  need: (k) => { const m = ckMine(); if (!m || !ckHas()) return k === 'sign' ? '要有自己養的鬥雞才能下場（雞販朱大嗓那裡買），沒有雞可以押冠軍' : '你沒帶著自己的鬥雞。'; return k === 'play' && m.hurt > day() ? `${m.n}還在養傷，上不了場。` : ''; },
  board: [74, 54], flags: [[68, 54, 0], [71, 54, 1], [78, 54, 2]],
  wait: [[60, 55], [61, 55], [62, 55], [63, 55], [64, 55], [65, 55], [64, 53], [66, 53]],
  crowd: [[70, 51, '賣雞蛋的大娘', '「鬥雞大會一年一回，雞蛋都好賣。」', { head: 'bun', body: 'robe', cloth: '#7a5a4a', skin: 1 }],
    [72, 51, '看熱鬧的挑夫', '「我賭黑煞，去年牠連啄倒三隻。」', { head: 'kerchief', cloth: '#5a4a3a' }],
    [75, 52, '布莊的伙計', '「掌櫃的放我半天假來看雞。」', { head: 'cap', cloth: '#3a4a6a' }],
    [77, 52, '營裡的伙夫', '「阿彪的虎崽，是我拿剩飯餵的。」', { head: 'band', body: 'apron', cloth: '#6a6a5a' }]]
});
// 一場：照 ckFight，只是兩邊起手的血照上一輪剩的（h0）；累的雞更容易見血就逃
function cxFight(A, B, h0, rng) {
  const F = [A, B], hp = h0.slice(), ev = [];
  for (let t = 0; t < 40; t++) {
    const i = rng() < 0.5 + (A.gt - B.gt) * 0.03 ? 0 : 1, j = 1 - i, a = F[i];
    const heavy = rng() < 0.3 + a.gt * 0.05, hit = rng() < (heavy ? 0.55 : 0.8), dmg = hit ? Math.max(1, Math.round((heavy ? 3 + a.pw * 0.7 : 1 + a.pw * 0.35) * (0.7 + rng() * 0.6))) : 0;
    hp[j] = Math.max(0, hp[j] - dmg); ev.push({ i, mv: heavy ? 1 : 2, hit, hp: hp.slice() });
    if (!hp[j]) return { win: i, how: '倒', ev, hp };
    if (hp[j] < ckHp(F[j]) * 0.35 && rng() < (10 - F[j].gt) * 0.05) return { win: i, how: '逃', ev, hp };
  }
  const r = hp.map((h, k) => h / ckHp(F[k])); return { win: r[0] >= r[1] ? 0 : 1, how: '時', ev, hp };
}
const CXK = { res: null, t0: 0, done: true, fin: 0, A: null, B: null, h0: null, cb: null, ctx: null };
BX.G.cock.cupDuel = function (foe, done, ctx) {
  const m = ckMine(), c = ctx.c; if (c.cxh === undefined) c.cxh = 1;
  const A = Object.assign({ c: 0 }, m), B = { n: foe.ck, c: foe.c, pw: foe.pw, gt: foe.gt };
  Object.assign(CXK, { res: null, done: true, fin: 0, A, B, h0: [Math.max(1, Math.round(ckHp(A) * c.cxh)), Math.round(ckHp(B) * CX_CK.foe[ctx.r])], cb: done, ctx, foe });
  const rule = `你的雞對${foe.n}的${foe.ck}，鬥到一隻倒下或逃出圈。\n一輪打完雞會累、會傷，下一輪照剩下的力氣打；贏得快省力氣。\n兩輪之間找雞販朱大嗓餵一口、讓牠歇一歇（各一次）。輸了養傷兩三天，不會死。`;
  casOpenPanel({
    cas: 1, cupDuel: 1, draw: cxCkDraw,
    render() {
      const busy = !CXK.done, msg = busy ? '……' : CXK.fin ? CXK.res.txt + '。' : `${A.n}：力 ${A.pw}・性子 ${A.gt}・力氣 ${Math.round(c.cxh * 10)} 成。按 Enter 放雞。`;
      return { title: `${esc(ctx.D.n)}・${ctx.rn}：對${esc(foe.n)}的${esc(foe.ck)} <small>${ckBody(foe.pw)}・${ckTemp(foe.gt).replace(/，.*/, '')}${qHTML(rule)}</small>`, cls: 'cas bxp',
        body: `${cvHTML(880, 300)}<p class="note bxres">${esc(msg)}</p><div class="row">${CXK.fin ? optHTML({ act: 'leave', label: '回去', extra: 'Esc', cls: 'hot', dis: busy }) : optHTML({ act: 'go', label: '放雞', extra: 'Enter', cls: 'hot', dis: busy })}</div>` };
    },
    on: { go() { cxCkGo(); }, leave() { if (CXK.done) closePanel(); } },
    key(k) {
      if (!CXK.done) return true;
      if (k === 'Enter' || k === 'Space') { if (CXK.fin) closePanel(); else { cxCkGo(); renderPanel(); } return true; }
      return k === 'Escape' && !CXK.fin;   // 放雞前不能按 Esc 走掉
    }
  });
};
function cxCkGo() {
  if (CXK.fin || !CXK.done) return;
  const { A, B, h0, ctx } = CXK, c = ctx.c, fx = bxFix(), want = fx ? (fx === 'b' ? 1 : 0) : undefined;
  let f = null; for (let n = 0; n < 200; n++) { f = cxFight(A, B, h0, rcRng(strH('cxck:' + c.y) + ctx.r * 31 + n)); if (want === undefined || f.win === want) break; }
  const won = f.win === 0, m = ckMine(), left = f.hp[0] / ckHp(A);
  c.cxh = won ? left : 0; c.cxn = (c.cxn || 0) + 1;
  m.fought = day(); if (won) m.w++; else { m.l++; m.hurt = day() + (f.how === '倒' ? 3 : 2); }
  passTime(15, { safe: 1 });
  const txt = won ? `${m.n}${f.how === '倒' ? `把${B.n}啄倒了` : f.how === '逃' ? `把${B.n}趕出了圈` : `傷得輕，贏了${B.n}`}，還剩 ${Math.round(left * 10)} 成力氣`
    : `${m.n}${f.how === '逃' ? '逃出了圈' : f.how === '倒' ? '被啄倒了' : '傷得重，判輸'}，要養 ${m.hurt - day()} 天傷`;
  CXK.res = { out: { A, B, f }, txt }; Object.assign(CXK, { t0: performance.now(), done: !casAnimOn(), fin: won ? 1 : -1 });
  const cb = CXK.cb; CXK.cb = null; if (cb) cb(won);
  if (won && ctx.r < 2) log(`${m.n}還剩 ${Math.round(left * 10)} 成力氣。下一輪 ${cupHM(ctx.D.rounds[ctx.r + 1])}，這中間可以找朱大嗓餵一口、讓牠歇一歇。`, 'sys');
  save(); UI.refresh();
}
// 畫：竹圈裡兩隻雞（照 xsDrawCock 的樣子；血條照這一場起手的血）
function cxCkDraw(g, W, H, now) {
  g.imageSmoothingEnabled = false;
  g.fillStyle = '#2a2018'; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 70; i++) { const x = (i * 61) % W, y = 6 + (i * 13) % 34; g.fillStyle = ['#8a3a34', '#3a5a6a', '#6a6a3a', '#c8a080'][i % 4]; g.fillRect(x, y + 6, 8, 10); g.fillStyle = '#e0b890'; g.fillRect(x + 1, y, 6, 6); }
  for (let i = 0; i < 10; i++) { const x = 40 + i * 88; g.fillStyle = CUP_FLAGC[i % 4]; g.beginPath(); g.moveTo(x, 2); g.lineTo(x + 14, 6); g.lineTo(x, 10); g.fill(); }
  g.fillStyle = OUT; g.beginPath(); g.ellipse(W / 2, H / 2 + 34, 380, 110, 0, 0, 7); g.fill();
  g.fillStyle = '#b0905a'; g.beginPath(); g.ellipse(W / 2, H / 2 + 34, 374, 104, 0, 0, 7); g.fill();
  const r = CXK.res, f = r && r.out.f, ev = f ? f.ev : [], t = r ? now - CXK.t0 : 0, per = ev.length ? Math.min(420, 7400 / ev.length) : 400;
  const end = !!r && (!casAnimOn() || t >= ev.length * per), i = Math.max(0, Math.min(ev.length - 1, Math.floor(t / per))), ph = (t % per) / per, e = ev[i];
  if (r && !CXK.done && t >= ev.length * per + 500) { CXK.done = true; renderPanel(); }
  const hp = !r ? CXK.h0 : end ? f.hp : (i > 0 ? ev[i - 1].hp : CXK.h0), F = [CXK.A, CXK.B], cy = H / 2 + 30, X = [W / 2 - 150, W / 2 + 150], dx = [0, 0], dy = [0, 0], fr = [0, 0];
  if (r && !end) { const a = e.i, b = 1 - a, sg = a ? -1 : 1, s = Math.sin(ph * Math.PI); dx[a] = sg * s * (e.mv === 1 ? 150 : 110); dy[a] = e.mv === 1 ? -s * 40 : 0; fr[a] = e.mv; if (e.hit && ph > 0.5) dx[b] = sg * 18 * (1 - ph); }
  const loser = end ? 1 - f.win : -1;
  for (const k of [0, 1]) {
    if (k === loser && f.how === '逃') continue;
    const im = xsCockCv(XS_CKC[F[k].c], fr[k]), w = 108, h = 96;
    g.save(); g.translate(X[k] + dx[k], cy + dy[k] - h / 2); if (k) g.scale(-1, 1);
    if (k === loser) { g.translate(0, h / 2); g.rotate(-0.5); g.globalAlpha = 0.85; g.translate(0, -h / 2); }
    g.drawImage(im, -w / 2, 0, w, h); g.restore();
  }
  for (const k of [0, 1]) {
    const x = k ? W - 330 : 30, v = Math.max(0, hp[k]) / ckHp(F[k]);
    g.fillStyle = k ? '#2a2a30' : '#8a2a22'; g.fillRect(x, 54, 300, 26); ctext(g, k ? `${CXK.foe.n}的${F[1].n}` : `你的${F[0].n}`, x + 8, 67, { b: 1, sz: 15 });
    g.fillStyle = '#0d0a08'; g.fillRect(x, 82, 300, 10); g.fillStyle = v > 0.35 ? '#8fd07f' : '#ee6a5c'; g.fillRect(x + 1, 83, 298 * v, 8);
  }
  if (r && !end) ctext(g, e.mv === 1 ? (e.hit ? '撲中了！' : '撲了個空') : (e.hit ? '啄中了' : '啄偏了'), W / 2, 112, { al: 'center', b: 1, sz: 18, c: '#f2d27a' });
  const msg = end ? r.txt : !r ? '血條是這一場起手的力氣（上一輪打剩的）' : '';
  if (msg) { g.fillStyle = 'rgba(10,6,4,.8)'; g.fillRect(W / 2 - 260, H - 52, 520, 40); ctext(g, msg, W / 2, H - 32, { al: 'center', b: 1, sz: 16, c: end ? (f.win ? '#ee6a5c' : '#8fd07f') : '#efe6cf' }); }
}
// 兩輪之間（你鬥過、還沒出局、大賽還沒完）：雞販那裡餵一口、歇一歇，各一次
function cxCkBreak() {
  const D = CUP.cxck, c = cupS().cur.cxck;
  return c && c.E && !c.done && !c.off && cupUntil(D) === 0 && c.cxn > 0 && c.cxh > 0 && c.cxn < 3 && ckMine() && ckHas() ? c : null;
}
function cxCkFeed() {
  const c = cxCkBreak(), m = ckMine(); if (!c) return '「大賽的雞，上過場才餵。」'; if (c.cxf === c.cxn) return '「這一輪餵過了，再餵牠跑不動。」';
  const own = ['millet', 'wheat'].find(id => ITEMS[id] && countItem(id));
  if (own) takeItems(own, 1); else if (P.gold < XS.ckGrain) return '銀兩不夠。'; else P.gold = bxR2(P.gold - XS.ckGrain);
  c.cxf = c.cxn; c.cxh = Math.min(1, c.cxh + CX_CK.feed); save(); UI.refresh();
  log(`餵了${m.n}一口${own ? ITEMS[own].n : '穀子'}：力氣回到 ${Math.round(c.cxh * 10)} 成。`, 'good');
  return '「吃一口，下一場才有力氣撲。」';
}
function cxCkRest() {
  const c = cxCkBreak(), m = ckMine(); if (!c) return '「還沒上場，歇什麼？」'; if (c.cxr === c.cxn) return '「這一輪歇過了。」';
  c.cxr = c.cxn; passTime(30, { safe: 1 }); c.cxh = Math.min(1, c.cxh + CX_CK.rest); save(); UI.refresh();
  log(`讓${m.n}在竹籠裡歇了半個小時：力氣回到 ${Math.round(c.cxh * 10)} 成。`, 'good');
  return '「蓋上布，讓牠靜一靜。」';
}
{ const to0 = talkOpts; talkOpts = function (e, sub) {
  const o = to0.apply(this, arguments), c = !sub && e.def === 'zx_ckman' && cxCkBreak(); if (!c) return o;
  const i = o.findIndex(x => x.act === 'trade'), own = ['millet', 'wheat'].some(id => ITEMS[id] && countItem(id));
  o.splice(i < 0 ? o.length : i + 1, 0, { act: 'cx_feed', label: '大賽・餵一口', extra: c.cxf === c.cxn ? '這一輪餵過了' : `力氣 +${CX_CK.feed * 10} 成・${own ? '用自己的' : XS.ckGrain + ' 兩'}`, dis: c.cxf === c.cxn },
    { act: 'cx_rest', label: '大賽・讓牠歇一歇', extra: c.cxr === c.cxn ? '這一輪歇過了' : `半小時・力氣 +${CX_CK.rest * 10} 成`, dis: c.cxr === c.cxn });
  return o;
}; }
{ const ip0 = interactPanel; interactPanel = function (e) {
  ip0.apply(this, arguments); if (!HEAD || HEAD.e !== e || !HEAD.on || e.def !== 'zx_ckman') return;
  Object.assign(HEAD.on, { cx_feed() { this.line = cxCkFeed(); }, cx_rest() { this.line = cxCkRest(); } });
}; }
// 雞王：你的雞名字前面多「常勝」；之後平常下場彩金少給
function cxCkChamp() { const m = ckMine(); if (!m) return; if (!/^常勝/.test(m.n)) m.n = '常勝' + m.n; m.cx = 1; log(`雞場的人都叫你的雞「${m.n}」了。往後牠平常下場，人人都知道牠會贏，彩金只給 ${CX_CK.win} 兩。`, 'good'); }
{ const A0 = cupAward; cupAward = function (D, c, champ) { const r = A0.apply(this, arguments); if (D.id === 'cxck' && c.E[champ] === 'me') cxCkChamp(); return r; }; }
{ const G = BX.G.ckown, P0 = G.play; G.play = function () { const r = P0.apply(this, arguments), m = ckMine(); if (m && m.cx && r.ret) { r.ret = CX_CK.win; r.txt += `（常勝雞，彩金只給 ${CX_CK.win} 兩）`; } return r; };
  G.rule.push(`拿過鬥雞大會雞王的「常勝」雞，平常下場贏了只給 ${CX_CK.win} 兩。`); }

/* ================= 榜上多寫的：資格、對手的性子、場地 ================= */
const CX_RULE = {
  cxbh: () => { const c = cupS().cur.cxbh, day0 = c && cupUntil(CUP.cxbh) === 0;
    return ['資格：要有自己的馬，上場時牽在身邊；騎術越高馬越穩、越快。',
      '對手：白虎軍的騎兵、洪爐會的少東、官道的驛卒、外地的馬販，各騎各的馬：有先衝的、後勁長的、怕泥的、愛泥的（滑過對手看他怎麼說）。',
      `場地：${day0 ? (cxMud(c.y) ? '今天上午下過雨，雨後泥地：怕泥的馬慢、愛泥的快。' : '今天乾地。') : '那天上午到開跑前下過雨就跑泥地：怕泥的馬慢、愛泥的快。'}`,
      '白虎校閱那天：上午校場列陣，午後白虎盃是重頭戲。'].join('\n'); },
  cxck: () => ['資格：要有自己養的鬥雞（雞販朱大嗓那裡買、天天餵、天天練）。',
    '一輪打完雞會累、會傷，下一輪照剩下的力氣打：贏得快省力氣。兩輪之間找朱大嗓餵一口、讓牠歇一歇（各一次）。',
    '輸了養傷兩三天，不會死。冠軍的雞名字前面多「常勝」兩字。'].join('\n')
};
{ const R0 = cupRule; cupRule = function (D) { const r = R0.apply(this, arguments), x = CX_RULE[D.id]; return x ? r + '\n' + x() : r; }; }
{ const B0 = cupBoardDraw; cupBoardDraw = function (g, W, H, D) {
  B0.apply(this, arguments); if (!CX_RULE[D.id]) return;
  const c = cupS().cur[D.id], m = ckMine();
  const t = D.id === 'cxbh' ? (c && cupUntil(D) === 0 ? `場地：${cxMud(c.y) ? '雨後泥地' : '乾地'}` : '下過雨就跑泥地') + (S.mount && S.mount.own ? `・你的${S.mount.n}・騎術 ${rideLv()}` : '・要自己的馬')
    : m && ckHas() ? `你的${m.n}：力 ${m.pw}・性子 ${m.gt}${c && c.cxh !== undefined ? `・力氣 ${Math.round(c.cxh * 10)} 成` : ''}` : '要自己養的雞';
  ctext(g, t, 300, 238, { al: 'center', sz: 13, c: '#efe6cf' });
}; }
