'use strict';
/* V2-0A 頭三場大賽（各用一種賽制，照 cup.js 的底登記；介面見 docs/specs/batch40/api_0A.md）：
 *   酒王會：灰窯老窯客棧，冬 5 日窯神祭那一夜（18、20、22 點三輪）。划拳淘汰賽：各地客店的八個酒客來七個（那天不在自己的店裡），地主老胡在你報名時讓出位子；
 *     一輪比一輪難灌（強的要多灌幾碗才倒、出拳也不照習慣）。你一場喝到五碗就輸，酒意兩場之間一小時退一碗。冠軍「酒王」、一只大酒罈、灰窯鎮人緣。
 *   賭王會：渡陰關鬼市骰坊，夏 11 日（鬼市大開第二夜）20:30 開桌。骰寶籌碼賽十二手，同桌五家穩的、猛的、跟風的。冠軍「賭王」、金骰盅、黑水盟聲望。
 *   驛傳大賽：官道驛站，春 25 日（射柳同一天，射柳上午、驛傳午後）。賽腳力的腳夫八個，兩組預賽各取前二、四人決賽；你自己下場（不能騎馬），
 *     按住空白鍵衝刺、留力到最後（照賽馬下場那一套：rcStep），腳程看身法、腳力熟練、體魄，太累跑不動。冠軍「飛毛腿」、一雙銅靴、渡陰關人緣。
 * 玩法那一邊的接線（第二波照抄）：淘汰賽 BX.G.hq.cupDuel、競速賽 BX.G.foot.cupRun＋cupSim、籌碼賽 BX.G.sicbo.cupFix。 */

/* ================= 獎盃 ================= */
cupTrophyDef('cup_jw', 'cup_t_jw', { n: '酒王罈', o: O.CUP_T_JAR, comfort: 3, t: '酒王會冠軍的大酒罈，紅布封口，貼著「王」字' });
cupTrophyDef('cup_dw', 'cup_t_dw', { n: '金骰盅', o: O.CUP_T_DICE, comfort: 3, t: '賭王會冠軍的金骰盅，倒扣在金盤上' });
cupTrophyDef('cup_yz', 'cup_t_yz', { n: '銅靴', o: O.CUP_T_BOOT, comfort: 3, t: '驛傳大賽冠軍的一雙銅靴，立在木座上' });

/* ================= 酒王會：划拳淘汰賽 ================= */
// 對手：各地客店的酒客（hqInn 登記的那九個人）；強度 s：越強越要多灌幾碗才倒（cap）、出拳越不照習慣（hab）
const CUP_HQ = [['hy_inn_hq', 4], ['dy_inn_hq', 8], ['zx_inn_hq', 3], ['yz_tea_hq', 5], ['hq_zb_inn', 6], ['hq_zn_inn', 4], ['hq_zd_inn', 7], ['hq_zy_inn', 5], ['hq_hs_inn', 6]];
cupDef('jw', {
  n: '酒王會', map: 'wild', where: '灰窯老窯客棧', site: 'hy_inn_hq', game: 'hq', at: [3, 5], fest: 'rit_kiln', fee: 5, fmt: 'ko', rounds: [1080, 1200, 1320], beat: '灌倒了',
  foes: CUP_HQ.map(([sid, s]) => { const S0 = BX.S[sid], d = DEF[sid + '_w']; return { id: d.id, site: sid, n: d.n, look: d.look, s, say: d.lines[0], f: S0.hq.f, q: S0.hq.q }; }),
  host: 0, prize: { gold: [60, 25, 10], cup: 'cup_jw', title: '酒王', fav: ['huiyao', 2] },
  board: [93, 23], flags: [[93, 22, 0], [93, 24, 1]],
  wait: [[89, 22], [90, 22], [91, 22], [88, 26], [89, 26], [90, 26], [92, 26], [94, 26]],
  crowd: [[102, 18, '看熱鬧的窯工', '「賭老孫，當過兵的能喝。」', { head: 'band', cloth: '#5a4a3a' }], [103, 18, '端茶的跑堂', '「今晚酒錢記窯神廟的帳。」', { head: 'cap', body: 'apron', cloth: '#7a6a50' }],
    [92, 24, '趕集的貨郎', '「酒王會一年才一回，來晚了沒位子。」', { head: 'hat', hat: '#8a7a52', cloth: '#3a5a6a' }], [94, 25, '窯幫的小夥子', '「灌倒一個少一個，看誰撐到最後。」', { head: 'short', cloth: '#6a3a2a', build: 'tall' }]]
});
// 划拳一對一（不押錢）：酒客 foe 對你；他喝到 cap 碗倒下你贏，你酒意到五碗就輸
boxiSite('cup_hq', { n: '酒王會', map: 'wild', at: [], games: ['hq'], xs: 1, hq: HQ_W[0] });
const CUPH = { w: null, res: null, t0: 0, done: true, mine: 0, gs: 0, fin: 0, cb: null };
const cupHqCap = (s) => 2 + Math.ceil(s / 3);
function cupHqHand(w, dr) { const p = Math.max(0.12, w.hab - dr * 0.06); return { o: rnd() < p ? w.f : Math.floor(rnd() * 6), g: rnd() < p ? w.q : Math.floor(rnd() * 6) }; }
function cupHqThrow() {
  const A = CUPH, w = A.w, st = hqSt(bxSt('cup_hq')), M = hqMe(), me = Math.min(A.mine, hqMax()), gs = A.gs, h = bxFix() || cupHqHand(w, st.dr);
  const iHit = h.o === gs, heHit = h.g === me; let tag = iHit ? 'both' : 'none';
  if (iHit && !heHit) { tag = 'win'; st.dr++; } else if (heHit && !iHit) { tag = 'lose'; M.v++; M.t = Math.min(M.t, S.t); }
  st.h.push([h.o, h.o + h.g]); if (st.h.length > 6) st.h.shift();
  passTime(2, { safe: 1 });
  const won = st.dr >= w.cap, lost = !won && M.v >= 5;
  const txt = `他出 ${h.o} 喊${HQ_CALL[h.o + h.g]}，你出 ${me} 喊${HQ_CALL[me + gs]}` + { win: `，你喊中，${w.n}喝一碗`, lose: '，他喊中，你喝一碗', both: '，都喊中，不算', none: '，都沒喊中，不算' }[tag];
  A.res = { ret: 0, txt, out: { me, gs, o: h.o, g: h.g, tag, dr: st.dr, mv: M.v, line: won ? `${w.n}趴到桌上：「……你、你是酒王。」` : lost ? '你眼前一花，杯子拿不穩了。' : '' } };
  Object.assign(A, { t0: performance.now(), done: !casAnimOn() });
  if (won || lost) { A.fin = won ? 1 : -1; const cb = A.cb; A.cb = null; if (cb) cb(won); }
}
BX.G.hq.cupDuel = function (foe, done, ctx) {
  const w = CUPH.w = { n: foe.n, look: foe.look, f: foe.f, q: foe.q, cap: cupHqCap(foe.s), hab: 0.62 - foe.s * 0.04 };
  BX.S.cup_hq.hq = w; Object.assign(hqSt(bxSt('cup_hq')), { dr: 0, h: [], out: 0 });
  Object.assign(CUPH, { res: null, done: true, fin: 0, cb: done, mine: Math.min(CUPH.mine, hqMax()) });
  const rule = `一對一划拳，不押錢。他喝到 ${w.cap} 碗倒下，你贏；你酒意到五碗，你輸。\n兩人同時伸手指（0 到 5）、喊合計；只有一邊喊中，另一邊喝一碗。\n看他前幾把愛出幾、愛喊幾。你喝多了伸不出那麼多手指；兩場之間一小時退一碗。`;
  casOpenPanel({
    cas: 1, cupDuel: 1, draw: (g, W, H, now) => { xsDrawHq(g, W, H, now, { res: CUPH.res, t0: CUPH.t0, done: CUPH.done, sid: 'cup_hq' }); if (!CUPH.done && now - CUPH.t0 >= 1500) { CUPH.done = true; renderPanel(); } },
    render() {
      const mx = hqMax(), busy = !CUPH.done, st = hqSt(bxSt('cup_hq')); CUPH.mine = Math.min(CUPH.mine, mx);
      const msg = busy ? '……' : CUPH.fin ? (CUPH.fin > 0 ? `${w.n}倒了，你贏了這一場。` : `你撐不住了，輸給${w.n}。`) : CUPH.res ? CUPH.res.txt + '。' : `選你出幾（數字鍵 0–5）、喊幾，按 Enter。`;
      return { title: `${esc(ctx.D.n)}・${ctx.rn}：對${esc(w.n)} <small>他喝了 ${st.dr}／${w.cap} 碗・你的酒意 ${Math.min(5, hqMe().v)}／5${qHTML(rule)}</small>`, cls: 'cas bxp',
        body: `${cvHTML(880, 280)}`
          + (CUPH.fin ? '' : `<div class="bxrow"><span>我出</span>${cellsHTML([0, 1, 2, 3, 4, 5].map(n => ({ ic: bxURL('xh' + n, 32, 32, (g) => xsHand(g, 0, 0, n, 2)), n: `出 ${n}`, tip: n > mx ? '喝多了，手指頭伸不出那麼多' : `按 ${n} 也行`, act: 'mine', arg: n, sel: n === CUPH.mine, dim: n > mx })), 0)}</div>`
          + `<div class="bxrow"><span>喊幾</span>${cellsHTML([0, 1, 2, 3, 4, 5].map(n => ({ ic: bxTokURL(String(CUPH.mine + n)), n: `喊${HQ_CALL[CUPH.mine + n]}`, tip: `你出 ${CUPH.mine}、猜他出 ${n}：合計 ${CUPH.mine + n}`, act: 'gs', arg: n, sel: n === CUPH.gs })), 0)}</div>`)
          + `<p class="note bxres">${esc(msg)}</p><div class="row">${CUPH.fin ? optHTML({ act: 'leave', label: '回去', extra: 'Esc', cls: 'hot', dis: busy }) : optHTML({ act: 'go', label: '划', extra: 'Enter', cls: 'hot', dis: busy }) + optHTML({ act: 'quit', label: '認輸', extra: '這一場算輸', dis: busy })}</div>` };
    },
    on: {
      mine(n) { if (CUPH.done && +n <= hqMax()) CUPH.mine = +n; }, gs(n) { if (CUPH.done) CUPH.gs = +n; },
      go() { if (CUPH.done && !CUPH.fin) { cupHqThrow(); save(); UI.refresh(); } },
      quit() { if (!CUPH.done || CUPH.fin) return; CUPH.fin = -1; const cb = CUPH.cb; CUPH.cb = null; if (cb) cb(false); },
      leave() { if (CUPH.done) closePanel(); }
    },
    key(c) {
      if (!CUPH.done) return true;
      const m = /^(?:Digit|Numpad)([0-5])$/.exec(c); if (m && !CUPH.fin) { this.on.mine(m[1]); renderPanel(); return true; }
      if ((c === 'ArrowUp' || c === 'ArrowDown') && !CUPH.fin) { CUPH.gs = (CUPH.gs + (c === 'ArrowUp' ? 5 : 1)) % 6; renderPanel(); return true; }
      if (c === 'Enter' || c === 'Space') { if (CUPH.fin) closePanel(); else { this.on.go(); renderPanel(); } return true; }
      if (c === 'Escape' && !CUPH.fin) return true;   // 一場打到一半不能按 Esc 走掉：要走按「認輸」
      return false;
    }
  });
};

/* ================= 賭王會：骰寶籌碼賽 ================= */
const CUP_DWL = (o) => Object.assign({ hair: '#2a2622', skin: 2, body: 'tunic', pants: '#1a1a1e' }, o);
cupDef('dw', {
  n: '賭王會', map: 'guandao', where: '鬼市骰坊', site: 'gm_dice_sb', game: 'sicbo', at: [1, 11], fest: 'guishi', fee: 30, fmt: 'chip', rounds: [1230], stay: 120, beat: '贏了',
  foes: [
    { n: '銀牙老六', s: 6, style: 'steady', look: CUP_DWL({ head: 'beard', hair: '#6a6458', cloth: '#3a2a2a', trim: '#c8a050', body: 'robe' }), say: '「十二手，穩著押，熬到最後的才是王。」' },
    { n: '紅袖三娘', s: 5, style: 'wild', look: CUP_DWL({ head: 'bun', hair: '#1a1a1a', skin: 1, body: 'robe', cloth: '#8a2a34', trim: '#e0b050' }), say: '「押圍骰才叫賭，押大小那叫過日子。」' },
    { n: '跟莊的小吳', s: 4, style: 'follow', look: CUP_DWL({ head: 'cap', hair: '#2a2622', cloth: '#4a4a3a' }), say: '「誰手氣旺我就跟誰，錯不了。」' },
    { n: '鐵手魯九', s: 6, style: 'wild', look: CUP_DWL({ head: 'bald', hair: '#777', skin: 3, cloth: '#2a3434', build: 'tall' }), say: '「一把翻身，一把見底，痛快。」' },
    { n: '賬房阿萍', s: 5, style: 'steady', look: CUP_DWL({ head: 'kerchief', hair: '#3a3028', skin: 1, cloth: '#3a4a5a' }), say: '「每一手都記在心裡，輸贏有數。」' },
    { n: '皮貨商老董', s: 4, style: 'follow', look: CUP_DWL({ head: 'hat', hat: '#5a4a32', cloth: '#6a5a3a' }), say: '「頭一回來鬼市，就趕上賭王會。」' },
    { n: '黑水二掌櫃', s: 5, style: 'steady', look: CUP_DWL({ head: 'hood', hair: '#222', cloth: '#1e2a2e', trim: '#3a5a5e', body: 'robe' }), say: '「盟裡讓我來坐一桌，輸了算公帳。」' }
  ],
  prize: { gold: [240, 90, 40], cup: 'cup_dw', title: '賭王', rep: ['hs', 3] }, calls: ['guandao'],
  board: [13, 59], flags: [[15, 57, 0], [18, 57, 2]],
  wait: [[9, 66], [12, 66], [13, 67], [14, 67], [15, 67], [9, 64]],
  crowd: [[10, 64, '押邊注的', '「賭王會的桌子，看一眼也好。」', { head: 'hood', cloth: '#2a3030' }], [13, 64, '鬼市的攤主', '「收了攤來看，今晚誰坐莊都一樣。」', { head: 'band', cloth: '#3a2a20' }]]
});
BX.G.sicbo.cupFix = (o) => o.d;   // 同桌六家開同一盅

/* ================= 驛傳大賽：賽腳力競速賽 ================= */
// 八個腳夫（boxi_xishan.js FT_R）：腳力 spd、性子 tmp；耐力 sta 照性子推（性子大的衝得猛、後勁差）
const CUP_YZ_HEAD = ['kerchief', 'short', 'band', 'hat', 'bald', 'cap', 'beard', 'hood'];
cupDef('yz', {
  n: '驛傳大賽', map: 'guandao', where: '官道驛站', site: 'yz_foot', game: 'foot', at: [0, 25], fest: 'm2_sl', fee: 5, fmt: 'race', rounds: [840, 900, 960], beat: '跑贏了',
  foes: FT_R.map((h, i) => ({ n: h.n, s: h.spd, spd: h.spd, tmp: h.tmp, sta: clamp(8 - Math.floor(h.tmp / 2), 3, 9), c: h.c,
    look: { head: CUP_YZ_HEAD[i], hat: '#6a5a3a', hair: ['#2a2018', '#3a3028', '#1a1a1a', '#5a4a3a'][i % 4], skin: 1 + (i % 3), body: 'tunic', cloth: h.c, pants: '#3a3028', build: i % 3 === 1 ? 'tall' : undefined },
    say: ['「驛傳跑的是一口氣，不是兩條腿。」', '「我挑擔子跑了十年，空手跑還怕誰？」', '「起步就衝，誰也別想跟上。」', '「慢慢跑，前頭的會累。」', '「去年第二，今年要那雙銅靴。」', '「十里亭的路我閉著眼都認得。」', '「我是來湊人數的，別看我。」', '「衝起來我自己都停不住。」'][i] })),
  prize: { gold: [50, 20, 10], cup: 'cup_yz', title: '飛毛腿', fav: ['duyin', 2] }, calls: ['guandao'],
  meS: () => cupYzMe().spd,
  need: (k) => (k === 'play' && typeof mountRiding === 'function' && mountRiding() ? '先下馬：驛傳大賽靠自己的腳。' : ''),
  board: [65, 36], flags: [[63, 36, 3], [66, 36, 0]],
  wait: [[59, 36], [60, 36], [61, 36], [63, 34], [64, 34], [65, 34], [67, 34], [68, 34]],
  crowd: [[57, 39, '看熱鬧的車夫', '「射柳看完看驛傳，今天值了。」', { head: 'hat', hat: '#3a3a3a', cloth: '#4a4038' }], [70, 39, '押了注的行商', '「我押猴子，腿快。」', { head: 'cap', cloth: '#6a4a30' }],
    [58, 40, '破曉營的小兵', '「營裡今天放半天假。」', { head: 'helmet', body: 'armor', cloth: '#5f6650' }]]
});
// 你的腳程：身法、腳力熟練、體魄；太累（疲累 50 以上）跑不動
function cupYzMe() {
  const a = (k) => (typeof attrVal === 'function' ? attrVal(k) || 10 : 10), pf = typeof profLv === 'function' ? profLv('jiao') : 0;
  return { me: 1, n: '你', spd: clamp(Math.round(3 + (a('shen') - 10) * 0.4 + pf / 25 - (P.fat >= 50 ? 1.5 : 0)), 2, 9), sta: clamp(Math.round(9 + (a('ti') - 10) * 0.3), 6, 10), tmp: 2, mud: 0 };
}
const cupYzH = (f) => (f.me ? cupYzMe() : { n: f.n, spd: f.spd, sta: f.sta, tmp: f.tmp, mud: 0, c: f.c });
BX.G.foot.cupSim = (field, rng) => rcRun(field.map(cupYzH), false, rng).order;
const CUPR = { H: null, st: null, rng: null, mi: -1, press: -1e9, last: 0, auto: null, fin: 0, cb: null, msg: '' };
const CUP_RUN_AUTO = { smart: (st, i) => st.pos[i] > 70, mash: () => true, idle: () => false };
function cupRunUrge(i, st) { if (i !== CUPR.mi) return false; return CUPR.auto ? CUP_RUN_AUTO[CUPR.auto](st, i) : performance.now() - CUPR.press < 260; }
function cupRunEnd() {
  if (CUPR.fin) return; CUPR.fin = 1; const o = rcOrder(CUPR.st); CUPR.st.order = o;
  CUPR.msg = CUPR.mi >= 0 ? `你跑第 ${o.indexOf(CUPR.mi) + 1}。` : `${CUPR.H[o[0]].n}先到。`;
  const cb = CUPR.cb; CUPR.cb = null; if (cb) cb(o);
}
// 一組人跑一趟：驛站到十里亭；fix＝指定名次（看別人那一組時照排好的名次演）
BX.G.foot.cupRun = function (field, done, ctx, fix) {
  const H = field.map(cupYzH), seed = strH('cupr:' + ctx.D.id) + ctx.c.y * 7 + ctx.r, rng = rcRng(seed);
  Object.assign(CUPR, { H, rng, mi: field.findIndex(f => f.me), press: -1e9, last: performance.now(), fin: 0, cb: done, msg: '', ctx });
  CUPR.auto = CUPR.mi < 0 ? 'idle' : window.CUP_RUN || (!casAnimOn() ? 'smart' : null);
  if (CUPR.mi >= 0) passTime(20, { safe: 1 });
  CUPR.st = rcNew(H, rng);
  if (fix) { const st = rcRun(H, false, rng), tr = st.tr.map(r => r.slice()), fin = st.fin.slice(); fix.forEach((hi, p) => { const from = st.order[p]; st.tr.forEach((row, t) => { row[hi] = tr[t][from]; }); st.fin[hi] = fin[from]; }); CUPR.st = st; CUPR.pre = 1; }
  else CUPR.pre = 0;
  if (CUPR.auto && !fix) { while (!rcDone(CUPR.st)) rcStep(CUPR.st, H, false, rng, cupRunUrge); }
  CUPR.t0 = performance.now();
  if (!casAnimOn() || (CUPR.auto && CUPR.mi >= 0)) { if (CUPR.pre) { CUPR.st.order = rcOrder(CUPR.st); CUPR.fin = 1; CUPR.msg = `${H[CUPR.st.order[0]].n}先到。`; } else cupRunEnd(); }
  casOpenPanel({
    cas: 1, cupRun: 1, draw: cupRunDraw,
    render() {
      return { title: `${esc(ctx.D.n)}・${ctx.rn} <small>驛站跑到十里亭・${CUPR.mi >= 0 ? '按住空白鍵衝刺，衝太兇力氣見底會掉速' : '看這一組'}</small>`, cls: 'cas bxp',
        body: `${cvHTML(880, 300)}<p class="note bxres">${esc(CUPR.fin ? CUPR.msg : '……')}</p><div class="row">${optHTML({ act: 'leave', label: '回去', extra: 'Esc', cls: 'hot', dis: !CUPR.fin })}</div>` };
    },
    on: { leave() { if (CUPR.fin) closePanel(); } },
    key(c) { if (!CUPR.fin) { if (c === 'Space') CUPR.press = performance.now(); return true; } if (c === 'Enter' || c === 'Space') { closePanel(); return true; } return false; }
  });
};
const CUP_RUN_TICK = 150;
function cupRunDraw(g, W, H, now) {
  g.imageSmoothingEnabled = false;
  g.fillStyle = '#6a8a4a'; g.fillRect(0, 0, W, H); g.fillStyle = '#9a7a50'; g.fillRect(0, 44, W, H - 70);
  for (let i = 0; i < 120; i++) { g.fillStyle = 'rgba(60,40,20,.3)'; g.fillRect((i * 97) % W, 46 + (i * 31) % (H - 74), 4, 2); }
  ctext(g, '驛站', 40, 24, { al: 'center', b: 1, sz: 15 }); ctext(g, '十里亭', W - 50, 24, { al: 'center', b: 1, sz: 15 });
  const X0 = 70, X1 = W - 80, st = CUPR.st, Hs = CUPR.H, lane = (H - 74) / Math.max(4, Hs.length);
  g.fillStyle = '#efe6cf'; g.fillRect(X0, 44, 3, H - 70); g.fillStyle = '#c8302a'; g.fillRect(X1, 44, 3, H - 70);
  // 往前推：自己跑的那一組一格一格推；看別人的（或已經算完的）照軌跡內插
  let tt;
  if (!CUPR.pre && !CUPR.fin && !CUPR.auto) { while (now - CUPR.last >= CUP_RUN_TICK && !rcDone(st)) { CUPR.last += CUP_RUN_TICK; rcStep(st, Hs, false, CUPR.rng, cupRunUrge); } if (rcDone(st)) { cupRunEnd(); renderPanel(); } tt = st.tr.length - 1 + Math.min(1, (now - CUPR.last) / CUP_RUN_TICK); }
  else { tt = casAnimOn() ? (now - CUPR.t0) / CUP_RUN_TICK : 1e9; if (CUPR.pre && !CUPR.fin && tt >= st.tr.length + 4) { CUPR.fin = 1; CUPR.msg = `${Hs[rcOrder(st)[0]].n}先到。`; renderPanel(); } }
  const posAt = (i) => { const a = Math.min(st.tr.length - 1, Math.floor(tt)), b = Math.min(st.tr.length - 1, a + 1), u = Math.min(1, Math.max(0, tt - a)); return st.tr[a][i] + (st.tr[b][i] - st.tr[a][i]) * u; };
  const ord = rcOrder(st);
  Hs.forEach((h, i) => {
    const y = 50 + i * lane, p = Math.min(RC_D, posAt(i)), x = X0 + (X1 - X0 - 40) * p / RC_D, f = p > 0 && p < RC_D ? Math.floor(now / 130) % 2 : 0;
    g.fillStyle = 'rgba(255,255,255,.12)'; g.fillRect(0, y + lane - 2, W, 1);
    g.save(); g.translate(x, y + 4); g.drawImage(xsPorterCv(h.c || '#c8302a', f, 0), 0, 0, 44, 40); g.restore();
    const pl = st.fin[i] <= tt ? ord.indexOf(i) + 1 : 0;
    ctext(g, pl ? `第 ${pl}・${h.n}` : h.n, x + 52, y + lane / 2, { b: !!pl || i === CUPR.mi, sz: 13, c: i === CUPR.mi ? '#f2d27a' : '#efe6cf' });
  });
  if (CUPR.mi >= 0) { const e = Math.max(0, st.e[CUPR.mi]) / RC_E(Hs[CUPR.mi]); g.fillStyle = '#0d0a08'; g.fillRect(W - 250, H - 22, 210, 16); g.fillStyle = e > 0.25 ? '#8fd07f' : '#ee6a5c'; g.fillRect(W - 248, H - 20, 206 * e, 12); ctext(g, '力氣', W - 282, H - 14, { sz: 13, b: 1 }); if (!CUPR.fin) ctext(g, '按住空白鍵衝刺，留力到最後', 20, H - 14, { sz: 14, b: 1, c: '#f2d27a' }); }
  if (CUPR.fin && CUPR.msg) { g.fillStyle = 'rgba(10,6,4,.8)'; g.fillRect(W / 2 - 200, H / 2 - 20, 400, 40); ctext(g, CUPR.msg, W / 2, H / 2, { al: 'center', b: 1, sz: 16, c: '#f2d27a' }); }
}
