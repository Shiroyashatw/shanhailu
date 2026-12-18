'use strict';
/* V2-0H 北山與崑崙的大賽（照 cup.js 的底登記；介面見 docs/specs/batch40/api_0A.md；獎盃畫在 art_cup_beishan.js）：
 *   大閱角抵：鎮北玄武營校場，秋 20 日大閱那天（10、13、16 點三輪），角抵淘汰賽。內城門口立榜；那天內城門衛整天放行到校場，校場平常的角抵停一天。
 *     對手：9G 的三個（房小滿、褚大樁、聶不倒）加外地來的冰部獵手、鴉衛、白虎軍、玄武營的，各有路數（愛推、愛絆、愛拉、預備半拍特別短）。
 *     一場越久越累，三輪之間疲累不回（疲累 50 以上條子晃得快、格子窄）。冠軍「大閱角抵魁」、金腰帶、玄武軍聲望。
 *   長夜火擲石：寒淵冰道，冬 15 日長夜火白天（9、11:30、14 點），冰上擲石淘汰賽；一局各三顆，和了再擲一局。冰部不收銀兩：報名交一份東西（9G 換貨那幾樣），獎也是東西。
 *     那天大雪順延到隔天，隔天再大雪就停辦。冠軍「擲石手」、浪紋冰石、冰部聲望。
 *   賽鴉：三危石屋坪，春 20 日放鴉日（14、15、16 點），放鴉賽競速賽：八隻鴉衛的鴉兩組預賽各取前二、決賽四隻。沒有馴鴉的只押冠軍；
 *     自己的馴鴉餵過放過三回（klx_fest.js 的條件）能報名下場。這一天石屋坪平常的放鴉賽、鴉樁的押注與馴鴉報名都併進大賽（同一天只押一處）。
 *     押中冠軍另送一根冠軍鴉的尾羽（黑羽）。你的鴉奪冠：「鴉王」、烏木鴉架、鴉衛聲望。
 * 大賽那天撞那個玩法的東西（酒罈架、擲石架、名次板）：輪到你就上場，不然開大賽榜。
 * 測試鉤：底的 cupGo／cupMine／CUP_WIN／CUP_ORDER；window.CB_BLIZ = [大雪的日子（Math.floor(S.t / 1440)）…]；角抵、擲石照 9G 的 BOXI_FIX（'win'|'lose'）與 BEI_AUTO。 */

/* ================= 共用 ================= */
const cbDay = (id) => { const c = S && S.cup && S.cup.cur[id]; return !!c && !c.off && cupUntil(CUP[id]) === 0; };
// 大賽那天：那個場子平常的玩法停一天（場子的人照舊在）；撞上去輪到你就上場，不然開大賽榜
function cbHook(o, id) {
  const D = CUP[id], U = ODEF[o].use, H = ODEF[o].hint;
  ODEF[o].use = function () { if (!cbDay(id)) return U.apply(this, arguments); if (cupTurn(D)) cupPlay(id); else cupBoard(id); };
  ODEF[o].hint = function () {
    if (!cbDay(id)) return H.apply(this, arguments);
    const t = cupTurn(D); return { how: '撞上去', act: t ? `上場・${D.n}` : `看大賽榜・${D.n}`, t: t ? CUP_RN[D.fmt][t.r] : '今天辦大賽', st: t ? '輪到你了' : cupS().cur[id].sign ? '你報了名' : '押冠軍', off: false };
  };
}
const CB_L = (o) => Object.assign({ hair: '#1e1e22', skin: 2, body: 'tunic', pants: '#1a1a20' }, o);

/* ================= 獎盃 ================= */
cupTrophyDef('cup_cbjd', 'cup_t_cbjd', { n: '金腰帶', o: O.CB_T_BELT, comfort: 3, t: '大閱角抵冠軍的金腰帶，掛在木架上，金扣上刻著龜蛇' });
cupTrophyDef('cup_cbcu', 'cup_t_cbcu', { n: '浪紋冰石', o: O.CB_T_STONE, comfort: 3, t: '長夜火擲石冠軍的一顆擲石，面上刻三道浪，是石頭做的，不會化' });
cupTrophyDef('cup_cbcy', 'cup_t_cbcy', { n: '烏木鴉架', o: O.CB_T_PERCH, comfort: 3, t: '大賽鴉冠軍的烏木鴉架，橫木上插著一根冠軍鴉的尾羽' });

/* ================= 大閱角抵：角抵淘汰賽 ================= */
// 路數：pk 他出手前愛停在哪一格（六成），tell 預備的半拍幾格（越短越難接）
const CB_JD_NEW = [
  { n: '烏勒', s: 5, way: '愛推', jd: { spd: 0.10, wait: [40, 65], tell: 8, pk: 'push' }, look: CB_L({ head: 'furcap', hat: '#d8d4c8', skin: 2, body: 'furcoat', cloth: '#5a5a52', trim: '#eef2f4', build: 'stout' }), say: '「冰部摔人，先把人往後推倒。」' },
  { n: '阿克塔', s: 3, way: '愛拉', jd: { spd: 0.08, wait: [50, 75], tell: 10, pk: 'pull' }, look: CB_L({ head: 'braid', hair: '#2a2420', skin: 2, body: 'furcoat', cloth: '#6a5a4a', trim: '#c8c0b0' }), say: '「頭一回下山來摔，別笑我。」' },
  { n: '夜梟', s: 6, way: '預備的半拍特別短', jd: { spd: 0.09, wait: [45, 70], tell: 4 }, look: CB_L({ head: 'hood', hair: '#3a3a3a', skin: 1, body: 'robe', cloth: '#1e1e26', trim: '#5a5a6a' }), say: '「鴉衛出手，不先打招呼。」' },
  { n: '孟虎牙', s: 6, way: '愛絆', jd: { spd: 0.12, wait: [35, 55], tell: 7, pk: 'trip' }, look: CB_L({ head: 'band', hat: '#c8b070', hair: '#2a2018', skin: 3, cloth: '#8a7a5a', build: 'tall', scar: 1 }), say: '「白虎軍派我來，摔完就回西山。」' },
  { n: '岳石頭', s: 5, way: '什麼都來', jd: { spd: 0.11, wait: [40, 60], tell: 7 }, look: CB_L({ head: 'helmet', hair: '#222', skin: 2, body: 'armor', cloth: '#26262e' }), say: '「牆上站了三年崗，腳底下生了根。」' },
  { n: '鐵蹄娃', s: 4, way: '愛推', jd: { spd: 0.09, wait: [45, 70], tell: 8, pk: 'push' }, look: CB_L({ head: 'short', hair: '#4a3a2a', skin: 3, cloth: '#5a3a2a', build: 'stout' }), say: '「冰原上摔牛犢長大的。」' }
];
const CB_JD_WAY = ['新兵，晃得慢', '下盤穩、出招急', '營裡第一，半拍短'];
cupDef('cb_jd', {
  n: '大閱角抵', map: 'zhenbei', where: '玄武營校場', site: 'zb_jiaodi', game: 'jiaodi', at: [2, 20], fest: 'bsx_dayue', fee: 5, fmt: 'ko', rounds: [600, 780, 960], beat: '摔倒了',
  foes: JD_OPP.map((o, i) => ({ id: o.id, n: o.n, s: [2, 4, 7][i], way: CB_JD_WAY[i], jd: { spd: o.spd, wait: o.wait, tell: o.tell }, look: o.look, say: o.lines[0] })).concat(CB_JD_NEW),
  prize: { gold: [40, 15, 8], cup: 'cup_cbjd', title: '大閱角抵魁', rep: ['xuanwu', 3] },
  board: [39, 31], flags: [[47, 22, 0], [50, 22, 2], [40, 31, 1]],
  wait: [[43, 24], [44, 24], [43, 25], [49, 24], [49, 25], [43, 27], [44, 27]],
  crowd: [[48, 22, '看大閱的兵', '「大閱不摔一場，算什麼大閱。」', { head: 'helmet', body: 'armor', cloth: '#2a2a32' }], [49, 22, '火頭軍', '「我押聶不倒，營裡誰不押他。」', { head: 'band', body: 'apron', cloth: '#3a3a40' }],
    [45, 27, '城裡的鐵匠', '「難得進內城一回，看個痛快。」', { head: 'short', body: 'apron', cloth: '#4a3a2a', build: 'stout' }]]
});
const CBJ = { foe: null, ctx: null };
// 9G 的角抵一格一格跑時讀 JD_OPP[st.oi]：大賽的對手掛在 st.o，跑那一格時暫時換上
{ const S0 = jdStep; jdStep = function (st, rng, act) {
  if (!st.o) return S0.apply(this, arguments);
  const o0 = JD_OPP[st.oi], had = st.tell > 0; JD_OPP[st.oi] = st.o;
  try { S0(st, rng, act); } finally { JD_OPP[st.oi] = o0; }
  if (!had && st.tell > 0 && st.o.pk && rng() < 0.6) st.tz = st.o.pk;   // 路數：愛停在那一格
}; }
{ const D0 = jdDraw; jdDraw = function () {
  const st = BJDA.st; if (!st || !st.o) return D0.apply(this, arguments);
  const o0 = JD_OPP[BJDA.oi]; JD_OPP[BJDA.oi] = st.o; try { D0.apply(this, arguments); } finally { JD_OPP[BJDA.oi] = o0; }
}; }
{ const E0 = jdEnd; jdEnd = function () { if (!BJDA.cup) return E0.apply(this, arguments); cbJdEnd(); }; }
// 一場打完：越久越累（疲累 +3 到 +12），兩場之間不回
function cbJdEnd() {
  const st = BJDA.st, win = st.sc[0] >= 2, f = CBJ.foe, fat = clamp(Math.round(st.t / 25), 3, 12), cb = BJDA.cup;
  P.fat = clamp(P.fat + fat, 0, 100); BJDA.done = true; BJDA.cup = null;
  BJDA.msg = win ? `你 ${st.sc[0]}：${st.sc[1]} 摔倒${f.n}。疲累 +${fat}。` : `${f.n} ${st.sc[1]}：${st.sc[0]} 摔倒你。疲累 +${fat}。`;
  cb(win);
}
BX.G.jiaodi.cupDuel = function (foe, done, ctx) {
  const tired = jdTired(), fix = bxFix(), rng = rcRng(rcSeed(S.t, 47) + foe.i), o = { n: foe.n, look: foe.look, say: foe.way, spd: foe.jd.spd, wait: foe.jd.wait, tell: foe.jd.tell, pk: foe.jd.pk };
  passTime(BJD.mins, { safe: 1 });
  const st = jdNew(0, rng, tired); st.o = o; st.next = o.wait[0] + Math.floor(rng() * (o.wait[1] - o.wait[0]));
  Object.assign(BJDA, { mode: 'fight', oi: 0, bet: 0, rng, st, last: performance.now(), msg: '', done: false, cup: done }); Object.assign(CBJ, { foe, ctx });
  const rule = ['上面那條是他的重心：他後仰時推（← 或 1）、站正時絆（↓ 或 2）、前傾時拉（→ 或 3）；按錯了被他反摔。', '他出招前身子一壓、條子停在一格：那半拍裡按那一格是借力，不按就被摔。三下兩勝。',
    `一場 ${BJD.mins} 分鐘；打得越久越累，三輪之間疲累不回。疲累 ${BJD.tired} 以上條子晃得快、格子窄。`];
  casOpenPanel({
    cas: 1, cupDuel: 1, draw: jdDraw,
    render() {
      const fin = BJDA.done;
      return { title: `${esc(ctx.D.n)}・${ctx.rn}：對${esc(foe.n)} <small>${esc(foe.way)}・三下兩勝・你的疲累 ${Math.round(P.fat)}${qHTML(rule.join('\n'))}</small>`, cls: 'cas bxp',
        body: `${cvHTML(880, 300)}` + (fin ? `<p class="note bxres">${esc(BJDA.msg)}</p><div class="row">${optHTML({ act: 'leave', label: '回去', extra: 'Esc', cls: 'hot' })}</div>`
          : `<p class="note bxres">${esc(`${foe.n}：${foe.say.replace(/^「|」$/g, '')}`)}</p><div class="row">${['push', 'trip', 'pull'].map((m, i) => optHTML({ act: 'mv', arg: m, label: JD_MOVE[m], extra: ['←・1', '↓・2', '→・3'][i] })).join('')}</div>`) };
    },
    on: { mv(m) { if (!BJDA.done && BJDA.st) BJDA.st.press = m; }, leave() { if (BJDA.done) closePanel(); } },
    key(c) { if (!BJDA.done) { const m = JD_KEY[c]; if (m) BJDA.st.press = m; return true; } if (c === 'Enter' || c === 'Space') { closePanel(); return true; } return false; }
  });
  const auto = beiAuto();
  if (fix) { st.sc = fix === 'win' ? [2, 0] : [0, 2]; st.over = 1; st.lastW = fix === 'win' ? 0 : 1; st.last = fix === 'win' ? '他往後仰，你一推，他倒在沙上' : '他往前一撲，你沒接住'; }
  else if (auto) while (!st.over && st.t < 5000) jdStep(st, rng, JD_AUTO[auto]);
  if (st.over) { jdEnd(); renderPanel(); }
};
cbHook(O.BEI_JAR, 'cb_jd');
// 大賽那天：內城門衛整天放行到校場（9G 的放行只在角抵的時辰）
{ const B0 = zbBlockWhy; zbBlockWhy = function (x, y) {
  const w = B0(x, y); if (!w || w[0] !== '內城門衛' || !cbDay('cb_jd')) return w;
  const s = beiS(); if (s.gate !== day()) { s.gate = day(); log('內城門衛：「看大閱角抵的？今天校場整天放行，別往別處走。」', 'sys'); }
  return null;
}; }
// 9G 的三個角抵手平常 15–18 點站在校場；大賽那天歸大賽排（站在等候的格子）
{ const C0 = beiCrew; beiCrew = function (map) { if (map === 'zhenbei' && cupLive(CUP.cb_jd, S.cup && S.cup.cur.cb_jd)) return; return C0.apply(this, arguments); }; }
UD_DO.bsx_dayue += '校場辦大閱角抵。';
FL_STR.today.bsx_dayue += '玄武營校場辦大閱角抵，內城整天放行到校場。';

/* ================= 長夜火擲石：冰上擲石淘汰賽 ================= */
const CB_CUL = (o) => CB_L(Object.assign({ head: 'furcap', hat: '#d8d4c8', body: 'furcoat', trim: '#eef2f4', pants: '#3a3830' }, o));
const CB_CU_PRIZE = [[['hyn_fat', 3], ['hyn_urchin', 3]], [['dh_zun', 4]], [['wood', 4]]].map(L => L.filter(([id]) => ITEMS[id]));
const cbCuPz = (i) => CB_CU_PRIZE[i].map(([id, n]) => `${ITEMS[id].n} ×${n}`).join('、') || '一份東西';
const cbCuStake = () => CU_STAKE.find(([id, n]) => countItem(id) >= n) || null;
const cbBliz = (d) => (window.CB_BLIZ ? window.CB_BLIZ.includes(d) : /blizzard/.test(SHL_TIME.weatherHere(d * 1440 + 720, MAPS.hanyuan.wx)));
cupDef('cb_cu', {
  n: '長夜火擲石', map: 'hanyuan', where: '寒淵冰道', site: 'hy_bingshi', game: 'bingshi', fest: 'bsx_lnl', fee: 0, fmt: 'ko', rounds: [540, 690, 840], beat: '擲贏了',
  at: [3, 15],
  foes: [
    { id: 'hyn_cuman', n: '凌鐵', s: 6, look: BX.S.hy_bingshi.npc.look, say: '「後手好。最後一顆，你擲。」' },
    { n: '烏力', s: 3, look: CB_CUL({ cloth: '#5a4a3a' }), say: '「頭一年擲，手還抖。」' },
    { n: '薩仁', s: 5, look: CB_CUL({ head: 'braid', hair: '#1a1a1e', cloth: '#4a5a5a' }), say: '「石頭要推，不要丟。」' },
    { n: '巴圖', s: 4, look: CB_CUL({ cloth: '#6a5a4a', build: 'stout' }), say: '「北帳的石頭，都是我磨的。」' },
    { n: '冰眼', s: 8, look: CB_CUL({ hair: '#c8c2b8', cloth: '#3a4a5a', beardStyle: 'full', wrinkle: 1 }), say: '「圈心在哪，冰會告訴你。」' },
    { n: '鐵脊', s: 7, look: CB_CUL({ cloth: '#2a3a4a', build: 'tall' }), say: '「你的石頭進圈，我就把它打出去。」' },
    { n: '雪娘', s: 5, look: CB_CUL({ head: 'braid', hair: '#2a2420', skin: 1, cloth: '#7a6a5a' }), say: '「長夜擲石，擲完回去點燈。」' },
    { n: '老鯨', s: 2, look: CB_CUL({ hair: '#8a847a', cloth: '#5a5a4a', wrinkle: 1 }), say: '「我是來湊一帳的人數。」' },
    { n: '阿古拉', s: 6, look: CB_CUL({ cloth: '#4a3a5a' }), say: '「東帳今年要把冰石拿回去。」' }
  ],
  prize: { gold: [0, 0, 0], cup: 'cup_cbcu', title: '擲石手', rep: ['beihai', 3] },
  need: (k) => (k === 'sign' && !cbCuStake() ? `冰部不收銀兩：報名交一份東西（${CU_STAKE.map(([id, n]) => `${ITEMS[id].n} ×${n}`).join('、')}，任一樣）` : ''),
  off: () => (cbBliz(Math.floor(S.t / 1440)) ? '連著兩天大雪，冰道看不清' : ''),
  board: [19, 41], flags: [[22, 46, 1], [29, 46, 2], [36, 46, 0], [26, 40, 1]],
  wait: [[22, 45], [23, 45], [24, 45], [25, 45], [26, 45], [27, 45], [28, 45]],
  crowd: [[30, 41, '冰部的孩子', '「冰眼爺爺從來沒輸過！」', { head: 'furcap', cloth: '#7a5a4a', build: 'short' }], [31, 41, '鑿燈的婦人', '「擲完了來幫我鑿冰燈。」', { head: 'braid', body: 'furcoat', cloth: '#6a5a4a' }],
    [33, 41, '蔓聯村漁戶', '「這一顆要是進圈就好看了。」', { head: 'hood', body: 'furcoat', cloth: '#4a5a5a' }]]
});
// 大雪順延一天：日子跟著這一屆的 pp 走（cupDef 會把 getter 抄成值，所以登記後再掛）
Object.defineProperty(CUP.cb_cu, 'at', { get() { const c = S && S.cup && S.cup.cur.cb_cu; return [3, c && c.pp ? 16 : 15]; } });
// 大雪：比賽日一開始就看天，大雪順延到隔天（at 跟著變）；隔天再大雪由 off() 停辦
{ const S0 = cupStep; cupStep = function (D, c, m) {
  if (D.id === 'cb_cu' && c && m === undefined && !c.pp && !c.chk && !c.off && cupUntil(D) === 0 && cbBliz(Math.floor(S.t / 1440))) {
    c.pp = 1; if (regionOf(mapId()) === regionOf(D.map)) log(`【大賽】寒淵大雪，冰道看不清：今年的${D.n}順延到明天（冬 16 日）。`, 'sys'); return;
  }
  return S0.apply(this, arguments);
}; }
// 報名交東西、停辦退東西、獎發東西
{ const S0 = cupSign; cupSign = function (id) {
  if (id !== 'cb_cu') return S0.apply(this, arguments);
  const D = CUP[id], c = cupCur(D, 1), w = cupSignWhy(D, c); if (w) return log(w + '。', 'bad'), false;
  const [it, n] = cbCuStake(); takeItems(it, n); c.sign = 1; c.stake = [it, n];
  log(`報名了${D.n}：交給冰部${ITEMS[it].n} ×${n}（不退）。${cupDate(D)} ${cupHM(D.rounds[0])}前後一小時到${D.where}。`, 'good'); save(); return true;
}; }
{ const C0 = cupCancel; cupCancel = function (D, c, why) {
  const st = D.id === 'cb_cu' && c.sign && c.stake; C0.apply(this, arguments);
  if (st) { addItem(st[0], st[1]); log(`冰部退回你報名交的${ITEMS[st[0]].n} ×${st[1]}。`, 'sys'); }
}; }
{ const A0 = cupAward; cupAward = function (D, c, champ) {
  A0.apply(this, arguments);
  if (D.id === 'cb_cu' && c.place >= 1 && c.place <= 3) { for (const [id, n] of CB_CU_PRIZE[c.place - 1]) addItem(id, n); log(`冰部給第 ${c.place} 名的獎：${cbCuPz(c.place - 1)}。`, 'good'); save(); }
  if (D.id === 'cb_cy') {
    const f = c.E[champ] === 'me' ? null : D.foes[c.E[champ]];
    if (f && (cupHere(D) || c.bet)) log(`老嘎把彩羽掛在${f.own}的肩上：${f.own}的${f.cr}是今年的冠軍鴉。`, 'sys');
    if (c.bet && c.bet.ret && ITEMS.sw3_feather) { addItem('sw3_feather', 1); log(`${f ? f.own : '鴉衛'}從冠軍鴉尾上拔了一根羽毛給押中的你。`, 'good'); save(); }
  }
}; }
// 報名費與獎都是東西：底寫「報名 0 兩」「冠軍 0 兩」的地方換成東西
const cbFix = (D, s) => (D.id !== 'cb_cu' || typeof s !== 'string' ? s : s.replace(/報名・0 兩/g, '報名・交一份東西').replace(/報名 0 兩/g, '報名交一份東西')
  .replace(/冠軍 0 兩、亞軍 0 兩、季軍 0 兩/, `冠軍${cbCuPz(0)}、亞軍${cbCuPz(1)}、季軍${cbCuPz(2)}`).replace(/、0 兩。/, `、${cbCuPz(0)}。`));
const CB_RULE = { cb_jd: '一場越久越累，三輪之間疲累不回；那天內城門衛整天放行到校場。', cb_cu: '一局各三顆，和了再擲一局；那天大雪順延到隔天，再大雪就停辦。',
  cb_cy: '沒有馴鴉的只押冠軍；自己的馴鴉餵過、放過三回能報名下場。押中冠軍另送一根冠軍鴉的尾羽。' };
{ const R0 = cupRule; cupRule = function (D) { const r = cbFix(D, R0.apply(this, arguments)); return CB_RULE[D.id] ? r.replace('八個人分兩組', '八隻鴉分兩組') + '\n' + CB_RULE[D.id] : r; }; }
{ const B0 = cupBoard; cupBoard = function (id) {
  B0.apply(this, arguments); if (id !== 'cb_cu' || !PANEL || PANEL.cupBoard !== id) return;
  const r0 = PANEL.render; PANEL.render = function () { const r = r0.apply(this, arguments); r.title = cbFix(CUP[id], r.title); r.body = cbFix(CUP[id], r.body); return r; }; renderPanel();
}; }
{ const D0 = cupBoardDraw; cupBoardDraw = function (g, W, H, D) {
  D0.apply(this, arguments); if (D.id !== 'cb_cu') return;
  g.fillStyle = '#9a2a24'; g.fillRect(140, 88, 320, 20); g.fillRect(16, 210, 150, 22);
  ctext(g, `${cupG(D).n}・${CUP_FMT[D.fmt]}・報名交一份東西`, 300, 98, { al: 'center', sz: 14 }); ctext(g, '冠亞季都是東西', 88, 220, { al: 'center', sz: 13 });
}; }
{ const P0 = cupPost; cupPost = function (D, c) {
  if (D.id !== 'cb_cu') return P0.apply(this, arguments);
  if (c.said) return; c.said = 1;
  const t = `${D.where}立了大賽榜：${cupDate(D)}${D.n}，比冰上擲石（淘汰賽），報名交一份東西，冰部不收銀兩。`;
  if (regionOf(mapId()) === regionOf(D.map)) log('【大賽】' + t, 'sys');
  if (S.npc) { S.npc.heard.push({ d: day(), kind: 'people', text: `聽說${t}` }); if (S.npc.heard.length > 30) S.npc.heard.shift(); }
}; }
// 擲石一對一：照 9G 的冰道（BCUA、cuDraw）；對手越強手越穩、越會打掉你的石頭
const CBC = { foe: null, ctx: null, n: 1 };
const cbCuHim = (f) => [0.12 - f.s * 0.012, 1.8 - f.s * 0.17, 0.1 + f.s * 0.1];
{ const T0 = cuTick; cuTick = function (now) {
  if (!BCUA.cup) return T0(now);
  const h = CU_HIM.slice(); CU_HIM.splice(0, 3, ...cbCuHim(CBC.foe)); try { T0(now); } finally { CU_HIM.splice(0, 3, ...h); }
}; }
const cbCuReset = () => Object.assign(BCUA, { st: { stones: [], t: 0 }, k: 0, ph: 'him', aim: 0, wait: performance.now() + 1200, last: performance.now() });
{ const E0 = cuEnd; cuEnd = function (who) {
  if (!BCUA.cup) return E0.apply(this, arguments);
  if (who === 'tie') { CBC.n++; cbCuReset(); log(`${CBC.ctx.D.n}：圈裡沒有石頭，算和，再擲一局。`); return; }
  const win = who === 'me', cb = BCUA.cup; Object.assign(BCUA, { done: true, who, ph: 'done', cup: null });
  BCUA.msg = win ? `你的石頭離圈心最近，贏了${CBC.foe.n}。` : `${CBC.foe.n}的石頭離圈心最近，你輸了。`;
  cb(win);
}; }
BX.G.bingshi.cupDuel = function (foe, done, ctx) {
  passTime(BCU.mins, { safe: 1 });
  const rng = rcRng(rcSeed(S.t, 49) + foe.i); Object.assign(BCUA, { mode: 'play', si: 0, rng, msg: '', done: false, who: '', cup: done }); cbCuReset(); BCUA.wait = performance.now() + 700;
  Object.assign(CBC, { foe, ctx, n: 1 });
  const rule = ['各擲三顆，冰部先、你後手。← → 修方向，按住空白鍵（或在冰上按住滑鼠）蓄力，放開就擲；力道條上亮的那段剛好停在圈裡。', '石頭會撞開別的石頭。六顆擲完，圈裡離正中最近的是誰的誰贏；圈裡沒有石頭算和，再擲一局。'];
  casOpenPanel({
    cas: 1, cupDuel: 1, draw: cuDraw,
    render() {
      const A = BCUA, play = !A.done;
      return { title: `${esc(ctx.D.n)}・${ctx.rn}：對${esc(foe.n)} <small>${cupStars(foe.s)}・各三顆、你後手${CBC.n > 1 ? `・第 ${CBC.n} 局` : ''}${qHTML(rule.join('\n'))}</small>`, cls: 'cas bxp',
        body: `${cvHTML(880, 300)}` + (play ? `<p class="note bxres">${A.ph === 'aim' || A.ph === 'charge' ? `第 ${(A.k + 1) / 2} 顆：← → 修方向，按住空白鍵蓄力、放開就擲。` : A.ph === 'him' ? `${esc(foe.n)}在瞄……` : '石頭在冰上滑……'}</p><div class="row">${optHTML({ act: 'al', label: '往左', extra: '←' })}${optHTML({ act: 'ar', label: '往右', extra: '→' })}</div>`
          : `<p class="note bxres">${esc(A.msg)}</p><div class="row">${optHTML({ act: 'leave', label: '回去', extra: 'Esc', cls: 'hot' })}</div>`) };
    },
    on: { al() { if (BCUA.ph === 'aim') BCUA.aim = Math.max(-BCU.aim, BCUA.aim - 0.5); }, ar() { if (BCUA.ph === 'aim') BCUA.aim = Math.min(BCU.aim, BCUA.aim + 0.5); }, leave() { if (BCUA.done) closePanel(); } },
    key(c) {
      if (!BCUA.done) { if (c === 'ArrowLeft') this.on.al(); else if (c === 'ArrowRight') this.on.ar(); else if (c === 'Space') cuCharge(performance.now()); return true; }
      if (c === 'Enter' || c === 'Space') { closePanel(); return true; } return false;
    }
  });
  const fix = bxFix(), auto = beiAuto();
  if (fix) cuEnd(fix === 'win' ? 'me' : 'him');
  else if (auto) for (let n = 0; BCUA.cup; n++) {   // 一局整個跑完；和了再一局（第六局還和算他贏）
    for (; BCUA.k < 6; BCUA.k++) { const me = BCUA.k % 2 === 1, [p, ay] = me ? CU_AUTO[auto](BCUA.st, rng) : cuPlan(BCUA.st, 0, rng, ...cbCuHim(foe)); cuThrow(BCUA.st, p, ay, me ? 1 : 0, rng); let m = 0; while (BCUA.st.moving && m++ < 2000) cuStep(BCUA.st); }
    const w = cuWho(BCUA.st); cuEnd(w === 'tie' && n >= 5 ? 'him' : w);
  }
  renderPanel();
};
cbHook(O.BEI_STONES, 'cb_cu');
UD_DO.bsx_lnl += '白天冰道上辦長夜火擲石。';

/* ================= 賽鴉：放鴉賽競速賽 ================= */
// 八隻鴉衛的鴉（9G 放鴉賽那十二隻裡挑的），名字寫「主人・鴉」
const CB_CY = [['阿圖', 0, '「老墨跟了我九年，風大也不怕。」'], ['烏蘭', 1, '「鐵嘴出籠快，你看著。」'], ['秋娘', 2, '「小霜膽小，今天風小就好。」'], ['黑山', 3, '「黑旋飛第一還是飛丟，看牠心情。」'],
  ['老岩', 4, '「烏金慢，可是不歇。」'], ['葛三', 5, '「斷羽老了，飛完這屆就養著。」'], ['莫娃', 6, '「雲裡是我自己孵的。」'], ['鐵翎', 7, '「掠影繞峰繞得最貼。」'], ['石嬸', 10, '「雪眉風大拿手，就看今天的風。」']];
const CB_CYL = ['#1e1e26', '#2a2630', '#3a3442', '#26262e'];
// 強度（押冠軍的賠率用）：照放鴉賽那一套隨機飛三百組四隻，看各隻贏的比例
const CB_CYS = (() => {
  const r = rcRng(4242), w = CB_CY.map(() => [0, 0]);
  for (let n = 0; n < 300; n++) { const L = CB_CY.map((_, i) => i); for (let i = L.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [L[i], L[j]] = [L[j], L[i]]; }
    const H = L.slice(0, 4), o = rcRun(H.map(i => CR_B[CB_CY[i][1]]), r() < 0.5, r).order; H.forEach(i => w[i][1]++); w[H[o[0]]][0]++; }
  const q = w.map(([a, b]) => a / Math.max(1, b)), lo = Math.min(...q), hi = Math.max(...q);
  return q.map(v => clamp(Math.round(2 + 7 * (v - lo) / Math.max(0.01, hi - lo)), 2, 9));
})();
cupDef('cb_cy', {
  n: '大賽鴉', map: 'sanwei', where: '三危石屋坪', site: 'sw_crow', game: 'crow', at: [0, 20], fest: 'klx_fangya', fee: 10, fmt: 'race', rounds: [840, 900, 960], beat: '飛贏了',
  foes: CB_CY.map(([own, ci, say], i) => { const h = CR_B[ci]; return { n: `${own}・${h.n}`, own, cr: h.n, ci, s: CB_CYS[i], say,
    look: CB_L({ head: ['hood', 'braid', 'bun', 'short', 'hood', 'band', 'braid', 'hood', 'kerchief'][i], hair: ['#2a2420', '#3a3a3a', '#c8c2b8'][i % 3], skin: 1 + (i % 3), body: 'robe', cloth: CB_CYL[i % 4], trim: '#5a5a6a' }) }; }),
  prize: { gold: [120, 60, 30], cup: 'cup_cbcy', title: '鴉王', rep: ['crow', 2] },
  need: (k) => (k === 'sign' && !klxCanEnter() ? (countItem('sw3_raven') ? `你的馴鴉餵過、放過才 ${klxRS().fed + klxRS().fly} 回，要 ${KLXF.raceNeed} 回才飛得動` : '沒有自己的馴鴉不能下場，可以押冠軍') : ''),
  board: [37, 58], flags: [[36, 57, 0], [45, 57, 2], [39, 61, 3], [44, 61, 1]],
  wait: [[33, 60], [34, 60], [35, 60], [46, 60], [47, 60], [48, 60], [49, 60]],
  crowd: [[39, 63, '外地的客人', '「一年就這一場，八隻鴉一起飛。」', { head: 'hat', cloth: '#5a4a3a' }], [43, 63, '鴉衛的孩子', '「我家的鴉明年也要飛！」', { head: 'short', cloth: '#2a2630', build: 'short' }],
    [45, 63, '押注的行商', '「押冠軍押到了，還送一根羽毛。」', { head: 'cap', cloth: '#6a4a30' }]]
});
// 你的馴鴉：餵過放過越多回越快
const cbCyMe = () => { const n = Math.min(10, klxRS().fed + klxRS().fly); return { n: '你的鴉', spd: 4 + Math.round(n * 0.4), sta: 6, tmp: 3, mud: 0 }; };
const cbCyH = (f) => (f.me ? cbCyMe() : CR_B[f.ci]);
BX.G.crow.cupSim = (field, rng) => rcRun(field.map(cbCyH), crWindy(crDay()), rng).order;
// 你那一組：你的鴉跟三隻鴉衛的鴉繞三座針峰（你不用按，看著）
const CBY = { H: null, st: null, t0: 0, n: [], mi: -1, msg: '' };
BX.G.crow.cupRun = function (field, done, ctx) {
  passTime(20, { safe: 1 });
  const H = field.map(cbCyH), st = rcRun(H, crWindy(crDay()), rcRng(strH('cupcy') + ctx.c.y * 7 + ctx.r)), mi = field.findIndex(f => f.me);
  Object.assign(CBY, { H, st, t0: performance.now(), n: field.map(f => (f.me ? '你的鴉' : f.n)), mi, msg: `你的鴉第 ${st.order.indexOf(mi) + 1} 個回到鴉架。` });
  casOpenPanel({
    cas: 1, cupRun: 1, draw: cbCyDraw,
    render() { return { title: `${esc(ctx.D.n)}・${ctx.rn} <small>四隻鴉繞三座針峰一圈・${crWindy(crDay()) ? '峰上風大' : '峰上風小'}</small>`, cls: 'cas bxp', body: `${cvHTML(880, 300)}<p class="note bxres">${esc(CBY.msg)}</p><div class="row">${optHTML({ act: 'leave', label: '回去', extra: 'Esc', cls: 'hot' })}</div>` }; },
    on: { leave() { closePanel(); } },
    key(c) { if (c === 'Enter' || c === 'Space') { closePanel(); return true; } return false; }
  });
  done(st.order);
};
function cbCyDraw(g, W, H, now) {
  const sky = g.createLinearGradient(0, 0, 0, H); sky.addColorStop(0, '#6a5a7a'); sky.addColorStop(0.6, '#c87850'); sky.addColorStop(1, '#e8a060'); g.fillStyle = sky; g.fillRect(0, 0, W, H);
  const cx = W / 2, cy = 150;
  for (const [x, h, w] of [[cx - 120, 150, 38], [cx, 200, 46], [cx + 120, 165, 40]]) { g.fillStyle = OUT; g.beginPath(); g.moveTo(x - w - 3, H - 30); g.lineTo(x, H - 34 - h); g.lineTo(x + w + 3, H - 30); g.fill(); g.fillStyle = '#3a3440'; g.beginPath(); g.moveTo(x - w, H - 30); g.lineTo(x, H - 30 - h); g.lineTo(x + w, H - 30); g.fill(); }
  g.fillStyle = OUT; g.fillRect(cx - 4, H - 70, 8, 50); g.fillRect(cx - 30, H - 72, 60, 5); g.fillStyle = '#7a5434'; g.fillRect(cx - 28, H - 71, 56, 3);
  const st = CBY.st; if (!st) return;
  const tt = casAnimOn() ? (now - CBY.t0) / CR_TICK : 1e9, ord = st.order;
  CBY.H.forEach((h, i) => {
    const a = Math.min(st.tr.length - 1, Math.floor(tt)), b = Math.min(st.tr.length - 1, a + 1), p = Math.min(RC_D, st.tr[a][i] + (st.tr[b][i] - st.tr[a][i]) * Math.min(1, tt - a)), u = p / RC_D;
    const k = 1 + (i - 1.5) * 0.06, x = cx - 330 * k * Math.sin(u * 6.283), y = cy + 100 * k * Math.cos(u * 6.283), fly = p > 0 && p < RC_D;
    g.save(); g.translate(fly ? x : cx - 42 + i * 28, fly ? y : H - 84 - (i % 2) * 6); if (fly && Math.cos(u * 6.283) < 0) g.scale(-1, 1); beiCrow(g, 0, 0, CR_BAND[i], fly ? Math.floor(now / 90 + i) % 2 : 0, 3); g.restore();
    const pl = st.fin[i] <= tt ? ord.indexOf(i) + 1 : 0;
    ctext(g, `${CR_BANDN[i]}・${CBY.n[i]}${pl ? `　第 ${pl}` : ''}`, 20, 22 + i * 22, { sz: 14, b: !!pl || i === CBY.mi, c: i === CBY.mi ? '#f2d27a' : '#efe6cf' });
  });
  if (tt >= st.tr.length + 4) { g.fillStyle = 'rgba(10,6,4,.8)'; g.fillRect(W / 2 - 220, H / 2 - 20, 440, 40); ctext(g, CBY.msg, W / 2, H / 2, { al: 'center', b: 1, sz: 16, c: '#f2d27a' }); }
}
cbHook(O.BEI_CROWB, 'cb_cy');
// 鴉樁那邊（klx_fest.js 的賽鴉）春 20 日的押注與馴鴉報名併進大賽：同一天只在石屋坪押
{ const B0 = klxBet; klxBet = function () { if (cbDay('cb_cy')) { this.line = '「今天的大賽鴉在石屋坪。押冠軍、讓你的鴉報名，都去坪上的大賽榜。」'; return; } return B0.apply(this, arguments); }; }
{ const E0 = klxEnter; klxEnter = function () { if (cbDay('cb_cy')) { this.line = '「今天的大賽鴉在石屋坪，馴鴉去那邊的大賽榜報名。」'; return; } return E0.apply(this, arguments); }; }
{ const U0 = ODEF[O.KLX_RACEBD].use; ODEF[O.KLX_RACEBD].use = function () { if (cbDay('cb_cy')) return UI.info('賽鴉榜', '今天放鴉日，大賽鴉改在石屋坪辦：八隻鴉兩組預賽、四隻決賽。\n押冠軍、讓馴鴉報名，都去石屋坪的大賽榜。'); return U0.apply(this, arguments); }; }
FL_STR.today.klx_fangya = FL_STR.today.klx_fangya.replace('今天也是一年一次的大賽鴉。', '今天也是一年一次的大賽鴉：石屋坪立了大賽榜，13 點前押冠軍，14 點開飛。');
UD_DO.klx_fangya = UD_DO.klx_fangya.replace('大賽鴉獎加倍', '石屋坪的大賽鴉（押冠軍、馴鴉報名）');
{ const HP0 = helpPages; helpPages = function () {
  const p = HP0(), sw = p.find(x => x[0] === '三危'), cp = p.find(x => x[0] === '大賽');
  if (sw) sw[1] = sw[1].replace('（放鴉日加倍）', '（春 20 日併進石屋坪的大賽鴉）');
  if (cp) cp[1] = cp[1].replace('寒淵冰道・冰上擲石淘汰賽・報名 0 兩', '寒淵冰道・冰上擲石淘汰賽・報名交一份東西');
  return p;
}; }
