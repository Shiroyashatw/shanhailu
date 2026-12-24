'use strict';
/* V2-0G 南山的三場大賽（照 cup.js 的底登記；介面 docs/specs/batch40/api_0A.md；獎盃畫在 art_cup_nanshan.js）：
 *   朱雀燈會番攤賽：鎮南城紅燈賭坊，春 16 日（燈會第二夜）20:00 開桌。番攤籌碼賽十二手，同桌五家各有打法：只押單雙的、專押一門的、
 *     跟著上一手開的押的、後三手才下重注的、什麼都押的。每一手開之前，桌邊看得到每家這一手押什麼、押多少、還剩多少籌碼。冠軍「番攤魁」、番攤銅碗、朱雀軍聲望。
 *   射日祭大比：甘淵箭場，夏 15 日射日祭（9、11、13 點三輪；觀日台射紙日照舊當預熱，下午的月射照舊）。賭箭淘汰賽：一輪各射三箭比總分，
 *     八強射近靶、四強射中靶（有風）、決賽射遠靶（會晃），用 map_ganyuan.js 射藝試煉那一套；對手是射日宗的弟子與外地的獵戶，阿衡是東道主。
 *     平手比最好的一箭，再平算你贏。冠軍「神射」、小金弓、射日宗聲望。
 *   秋興會：招搖鬥盆，秋 25 日（17、19、21 點三輪）。鬥蟋蟀淘汰賽：要有自己的蟋蟀才能報名，沒有的押冠軍。一場先咬贏兩口的贏；
 *     打完一場贏的膽 −1（累了）、輸的膽 −2，膽掉光不肯上盆；開咬前可以餵一口（黃豆或粟，沒有就場邊買一撮 2 兩）膽 +2。
 *     冠軍「蟲王」、描金蟋蟀罐（擺在家裡，秋天夜裡走近會叫）。招搖沒有鎮，不給人緣。
 * 測試：照 cup.js 的鉤（cupGo、cupMine、CUP_WIN、CUP_OFF）；射箭照 window.GY2_SHOT，對手三箭照 window.BOXI_FIX；蟋蟀一口照 BOXI_FIX（0 你贏、1 他贏）。 */

/* ================= 獎盃 ================= */
cupTrophyDef('cup_cnft', 'cup_t_cnft', { n: '番攤銅碗', o: O.CN_T_BOWL, comfort: 3, t: '朱雀燈會番攤賽冠軍的銅碗，倒扣在四門紅墊上' });
cupTrophyDef('cup_cnsr', 'cup_t_cnsr', { n: '小金弓', o: O.CN_T_BOW, comfort: 3, t: '射日祭大比冠軍的小金弓，握把纏紅，架在木座上' });
cupTrophyDef('cup_cnqx', 'cup_t_cnqx', { n: '描金蟋蟀罐', o: O.CN_T_JAR, comfort: 3, t: '秋興會冠軍的蟋蟀罐，罐身描一隻金蟋蟀；秋天夜裡擺在家裡，會聽見叫聲' });
const CN_L = (o) => Object.assign({ hair: '#2a2420', skin: 1, body: 'tunic', pants: '#2a2622' }, o);

/* ================= 朱雀燈會番攤賽：籌碼賽 ================= */
const CN_FT_STY = { oe: '只押單雙', one: '專押一門', last: '跟上一手', late: '後三手下重注', wild: '什麼都押' };
cupDef('cnft', {
  n: '朱雀燈會番攤賽', map: 'zhennan', where: '紅燈賭坊', site: 'zn_den_ft', game: 'fantan', at: [0, 16], fest: 'nsb_dengh', fee: 20, fmt: 'chip', rounds: [1200], stay: 150, beat: '贏了',
  foes: [
    { n: '周老帳房', s: 5, style: 'oe', look: CN_L({ head: 'beard', hair: '#8a847a', body: 'robe', cloth: '#3a4a5a' }), say: '「單雙各半，一手一成，熬得久。」' },
    { n: '鹽販老鄧', s: 4, style: 'one', door: 3, look: CN_L({ head: 'hat', hat: '#6a5a3a', cloth: '#7a6a4a' }), say: '「我只押三番。三是我的數。」' },
    { n: '跟手的小六', s: 4, style: 'last', look: CN_L({ head: 'cap', cloth: '#4a4a3a' }), say: '「上一手開什麼，這一手就押什麼。」' },
    { n: '沉香娘子', s: 6, style: 'late', look: CN_L({ head: 'bun', hair: '#1a1a1a', body: 'dress', cloth: '#8a2a3a', trim: '#f2c050', fem: 1 }), say: '「前頭小打小鬧，最後三手見真章。」' },
    { n: '船老大蔣橫', s: 5, style: 'wild', look: CN_L({ head: 'band', skin: 3, cloth: '#2a4a5a', build: 'tall' }), say: '「海上討生活的，不押就不痛快。」' },
    { n: '退伍的老魏', s: 5, style: 'one', door: 1, look: CN_L({ head: 'short', hair: '#6a6458', cloth: '#b5382c' }), say: '「一番。當年營裡的番號。」' }
  ],
  prize: { gold: [150, 60, 25], cup: 'cup_cnft', title: '番攤魁', rep: ['zhuque', 2] },
  board: [73, 44], flags: [[66, 44, 0], [75, 44, 1]],
  wait: [[71, 42], [71, 41], [71, 40], [71, 39], [70, 38]],
  crowd: [[74, 45, '看燈的客人', '「燈看完了，來看番攤賽。」', { head: 'hat', hat: '#8a6a3a', cloth: '#5a6a3a' }], [65, 45, '夜市的攤販', '「收了攤來湊熱鬧，賭坊裡擠不進去。」', { head: 'kerchief', cloth: '#7a5a3a' }],
    [76, 44, '押邊注的', '「我押鹽販老鄧，他三番押了十年。」', { head: 'cap', cloth: '#3a3a4a' }]]
});
BX.G.fantan.cupFix = (o) => o.n;   // 同桌六家開同一攤
// 對手這一手押什麼、押多少（照打法）；一手開之前先排好，桌邊看得到
function cnFtBet(D, c, i) {
  const f = D.foes[c.E[i]], ch = c.ch, n = ch.n[i], R = (a) => a[Math.floor(rnd() * a.length)], L = ch.last || [], lm = (L.find(x => x && x.out) || { out: {} }).out.m;
  let pk = R(['odd', 'even']), b = n * 0.1;
  if (f.style === 'one') { pk = 'f' + f.door; b = n * 0.15; }
  else if (f.style === 'last') { pk = lm ? 'f' + lm : pk; b = n * 0.2; }
  else if (f.style === 'late') { if (ch.h >= CUP_N.hands - 3) { pk = R(['f1', 'f2', 'f3', 'f4']); b = n * 0.5; } else b = 5; }
  else if (f.style === 'wild') { pk = R(FT_PICKS); b = n * (0.3 + rnd() * 0.3); }
  return [pk, n <= 10 ? n : clamp(Math.round(b), 1, n)];
}
function cnFtPlan(D, c) {
  const ch = c.ch; if (ch.pv && ch.pv.h === ch.h) return ch.pv;
  ch.pv = { h: ch.h, b: c.E.map((e, i) => (e === 'me' || ch.n[i] <= 0 ? null : cnFtBet(D, c, i))) }; return ch.pv;
}
{ const B0 = cupChipBet; cupChipBet = function (D, c, i) { return D.id === 'cnft' ? cnFtPlan(D, c).b[i] : B0.apply(this, arguments); }; }
// 籌碼賽面板底下那一排：每家的打法、籌碼、這一手押什麼（開之前就看得到）、上一手輸贏
function cnFtStrip(g, W, H) {
  const D = CUP.cnft, c = cupS().cur.cnft; if (!c || !c.ch) return;
  const top = 230, ch = c.ch, over = cupChipOver(c), pv = over ? null : cnFtPlan(D, c), w = W / c.E.length;
  eeSeats(g, W, H, top);
  c.E.forEach((e, i) => {
    const x = i * w, f = e === 'me' ? null : D.foes[e], out = !cupChipN(c)[i], L = CUPA.done && CUPA.res && CUPA.res[i], p = pv && pv.b[i];
    g.globalAlpha = out ? 0.4 : 1; portrait(g, f ? f.look : plook(), x + 6, top + 8, 3, !f, 'calm'); g.globalAlpha = 1;
    ctext(g, f ? f.n : '你', x + 58, top + 18, { b: 1, sz: 13, c: f ? '#efe6cf' : '#f2d27a' });
    ctext(g, out ? '出局' : `${cupChipN(c)[i]} 枚`, x + 58, top + 38, { b: 1, sz: 14, c: out ? '#ee6a5c' : '#f2d27a' });
    if (f) ctext(g, CN_FT_STY[f.style], x + 58, top + 56, { sz: 12, c: '#c8b898' });
    const now = !CUPA.done && CUPA.res && CUPA.res[i];   // 正在開的這一手：照押下去的寫
    if (now) ctext(g, `這手押${bxnFtName(now.pk)} ${now.b}`, x + w / 2, top + 80, { al: 'center', b: 1, sz: 13, c: '#ffd890' });
    else if (p && !out) ctext(g, `這手押${bxnFtName(p[0])} ${p[1]}`, x + w / 2, top + 80, { al: 'center', b: 1, sz: 13, c: '#ffd890' });
    else if (!f && !out && !over && CUPA.done) ctext(g, '這手：你選', x + w / 2, top + 80, { al: 'center', sz: 13, c: '#ffd890' });
    if (L) ctext(g, `上手押${bxnFtName(L.pk)} ${L.ret > L.b ? '+' + Math.round(L.ret - L.b) : '−' + Math.round(L.b - L.ret)}`, x + w / 2, top + 100, { al: 'center', sz: 12, c: L.ret > L.b ? '#8fd07f' : '#c8b898' });
  });
}
{ const C0 = casOpenPanel; casOpenPanel = function (def) { if (def && def.cupChip === 'cnft') { const d0 = def.draw; def.draw = function (g, W, H, now) { d0.call(this, g, W, H, now); cnFtStrip(g, W, H); }; } return C0.apply(this, arguments); }; }

/* ================= 射日祭大比：賭箭淘汰賽 ================= */
cupDef('cnsr', {
  n: '射日祭大比', map: 'ganyuan', where: '甘淵箭場', site: 'gy_arch', game: 'arch', at: [1, 15], fest: 'nsa_sheri', fee: 10, fmt: 'ko', rounds: [540, 660, 780], beat: '射贏了',
  foes: [
    { id: 'gy_arman', site: 'gy_arch', n: '阿衡', s: 6, look: DEF.gy_arman.look, say: '「師兄們都下場了，我守著自己的箭場。」' },
    { n: '宗門的韓珏', s: 8, look: CN_L({ head: 'topknot', body: 'robe', cloth: '#f0e8d0', trim: '#d9b45a', pants: '#5a4a3a', hand: 'bow' }), say: '「射日宗的弟子，不能在自己的箭場輸。」' },
    { n: '宗門的小滿', s: 4, look: CN_L({ head: 'topknot', cloth: '#e8dcc0', pants: '#5a4a3a', hand: 'bow' }), say: '「我才入門兩年，近靶還行。」' },
    { n: '宗門的蘇鳶', s: 7, look: CN_L({ head: 'pony', skin: 0, cloth: '#e8dcc0', pants: '#5a4a3a', hand: 'bow', fem: 1 }), say: '「遠靶那根繩子，我數過它晃幾下。」' },
    { n: '獵戶石大', s: 6, look: CN_L({ head: 'band', skin: 3, body: 'leather', cloth: '#6a5030', hand: 'bow', build: 'tall' }), say: '「山裡射兔子，比射靶難。」' },
    { n: '炎州的阿燼', s: 4, look: CN_L({ head: 'kerchief', hair: '#4a4a4a', skin: 2, cloth: '#5a4a44', hand: 'bow' }), say: '「炎州來的，灰裡也射得中。」' },
    { n: '獵戶阿桂', s: 5, look: CN_L({ head: 'hat', hat: '#7a6a3a', body: 'leather', cloth: '#8a5a3a', hand: 'bow' }), say: '「從青丘走了八小時來的。」' },
    { n: '遊俠沈青', s: 7, look: CN_L({ head: 'hood', cloth: '#3a5a6a', hand: 'bow' }), say: '「路過甘淵，聽說今天有大比。」' },
    { n: '弓戶村老秦', s: 3, look: CN_L({ head: 'beard', hair: '#c8c0b0', cloth: '#7a6a50', hand: 'bow' }), say: '「年紀大了，眼還不花。」' }
  ],
  host: 0, prize: { gold: [80, 30, 12], cup: 'cup_cnsr', title: '神射', rep: ['sheri', 3] },
  board: [57, 50], flags: [[60, 50, 0], [67, 50, 1]],
  wait: [[61, 50], [62, 50], [63, 50], [64, 50], [62, 51], [63, 51], [64, 51], [66, 51]],
  crowd: [[64, 55, '看大比的獵戶', '「射日宗的人一年才肯比這一回。」', { head: 'band', body: 'leather', cloth: '#6a5a3a' }], [65, 55, '弓戶村的嬸子', '「我押韓珏，他小時候就射得準。」', { head: 'kerchief', cloth: '#8a6a4a', fem: 1 }],
    [66, 56, '上山的香客', '「射完紙日又看射靶，今天值了。」', { head: 'hat', hat: '#5a4a3a', cloth: '#4a5a4a' }]]
});
if (typeof FL_STR !== 'undefined' && FL_STR.today.nsa_sheri) FL_STR.today.nsa_sheri += '箭場九點起有射日祭大比，大賽榜在射位樁旁。';
// 對手三箭：強度越高、靶越近越準（測試照 BOXI_FIX 給 [分, 分, 分]）
function cnSrOpp(s, st) { const f = bxFix(); if (f) return f; const q = clamp(0.2 + s * 0.07 - st * 0.08, 0.08, 0.85); return [0, 1, 2].map(() => { const u = rnd(); return u < q ? 10 : u < q + 0.3 ? 6 : u < q + 0.45 ? 3 : 0; }); }
const CNS = { on: 0, foe: null, opp: null, fin: 0, cb: null };
const cnSum = (a) => a.reduce((x, y) => x + y, 0);
function cnSrEnd(h) {
  const o = CNS.opp, so = cnSum(o), quit = h === -1, sm = quit ? 0 : cnSum(h), tie = !quit && sm === so;
  const win = !quit && (sm > so || (tie && Math.max(...h) >= Math.max(...o)));
  CNS.fin = win ? 1 : -1;
  if (GY2_TR) GY2_TR.msg = quit ? `你收了弓，這一場算${CNS.foe.n}贏。` : `你 ${sm} 分，${CNS.foe.n} ${so} 分${tie ? `，平手比最好的一箭（${Math.max(...h)} 對 ${Math.max(...o)}）` : ''}：${win ? '你贏了這一場。' : '你輸了這一場。'}`;
  const cb = CNS.cb; CNS.cb = null; if (cb) cb(win);
}
{ const A0 = gy2Arrow; gy2Arrow = function () { const r = A0.apply(this, arguments); if (CNS.on && !CNS.fin && GY2_TR && GY2_TR.done) cnSrEnd(GY2_TR.hits.map(x => x[0])); return r; }; }
// 彩頭桌是自己的撞法（賭箭先問一下），輪到你上場時改成上場
{ const A = ODEF[O.BXN_ARCH], U0 = A.use, H0 = A.hint;
  A.use = function (x, y) { const D = cupAtSite(x, y); if (D) return void cupPlay(D.id); return U0.apply(this, arguments); };
  A.hint = function (k, x, y) { const D = cupAtSite(x, y); if (D) return { how: '撞上去', act: `上場・${D.n}`, t: CUP_RN.ko[cupTurn(D).r], st: '輪到你了', off: false }; return H0.apply(this, arguments); }; }
// 你那一場：開射藝試煉那一關（輪次＝關），擋掉換關、再來、Esc，標題與說明換成大比的
BX.G.arch.cupDuel = function (foe, done, ctx) {
  Object.assign(CNS, { on: 1, foe, opp: cnSrOpp(foe.s, ctx.r), fin: 0, cb: done });
  gy2Trial(ctx.r);
  const pn = PANEL, R0 = pn.render, K0 = pn.key, St = GY2_STAGE[ctx.r];
  pn.locked = 1; pn.cnSr = 1; pn.on.stage = pn.on.again = () => {};
  pn.on.cnquit = () => { if (!MGAME && !CNS.fin) cnSrEnd(-1); };
  pn.on.cnleave = () => { if (CNS.fin) { CNS.on = 0; closePanel(); } };
  pn.render = function () {
    const r = R0.call(this), o = CNS.opp;
    r.title = `${esc(ctx.D.n)}・${ctx.rn}：對${esc(foe.n)}<small>${St.n}・${['定靶，風平', '有風，看風旗', '靶在崖上會晃'][ctx.r]}</small>`;
    r.body = r.body.replace(/^<div class="tabs">[\s\S]*?<\/div>/, '')
      .replace(/(<span>合計 <b>\d+<\/b>)／\d+/, `$1　對${esc(foe.n)} <b>${cnSum(o)}</b>`)
      .replace(/<p class="note">[\s\S]*?<\/p>/, `<p class="note">${esc(foe.n)}先射了：${o.join('、')}，合計 <b>${cnSum(o)}</b> 分。你在${St.n}射三箭，總分高的晉級；平手比最好的一箭，再平算你贏。賽裡不押錢。</p>`)
      .replace(/<div class="acts">[\s\S]*<\/div>$/, `<div class="acts">${CNS.fin ? '<button class="btn" type="button" data-act="cnleave">回去（Enter）</button>' : `<button class="btn" type="button" data-act="go"${MGAME ? ' disabled' : ''}>搭箭（空白鍵）</button><button class="btn ghost" type="button" data-act="cnquit">認輸</button>`}</div>`);
    return r;
  };
  pn.key = function (code) {
    if (CNS.fin && !MGAME) { if (['Enter', 'NumpadEnter', 'Space', 'Escape'].includes(code)) this.on.cnleave(); return true; }
    if (code === 'Escape' || /^Digit[1-3]$/.test(code)) return true;   // 中途不能走、不能換關
    return K0.call(this, code);
  };
  renderPanel();
};

/* ================= 秋興會：鬥蟋蟀淘汰賽 ================= */
// 對手的蟲：牙、力、膽照強度
const cnCr = (n, s, k) => { const i = CR_NAMES.indexOf(n); return { n, ya: clamp(s + [0, 1, -1][k % 3], 1, 9), li: clamp(s + [1, -1, 0][k % 3], 1, 9), dan: clamp(s, 1, 9), col: CR_COL[i][0], hd: CR_COL[i][1] }; };
const CN_QX = [['zy_crman', '老賈', 6, '黃麻頭', '「我養的蟲，今年讓給你們咬。」'], [0, '桂坡阿木', 2, '青頭', '「桂樹底下抓的，叫得最響。」'], [0, '船行鄭三', 4, '黑背', '「船上養的蟲，見過風浪。」'],
  [0, '魚市老蚌', 3, '油葫蘆', '「腥是腥了點，牙口好。」'], [0, '蟲癡宋五', 7, '紫金翅', '「我一年就等這一天。」'], [0, '白書生', 5, '白眉', '「書讀不進去，蟲倒養得好。」'],
  [0, '鹽幫胡七', 7, '鐵頭', '「鐵頭鐵頭，咬住不放。」'], [0, '鎮南阿蠻', 4, '紅牙', '「從鎮南走了六小時來的。」'], [0, '甘淵小獵戶', 3, '蟹殼青', '「師父說這隻膽大。」']];
const cnCric = () => bxnS().cric;
const cnCrBest = () => { let b = -1, p = -1; cnCric().forEach((c, i) => { if (c.dan > 0 && crPow(c) > p) { p = crPow(c); b = i; } }); return b; };
cupDef('cnqx', {
  n: '秋興會', map: 'zhaoyao', where: '招搖鬥盆', site: 'zy_cric', game: 'cric', at: [2, 25], fee: 8, fmt: 'ko', rounds: [1020, 1140, 1260], beat: '鬥贏了',
  foes: CN_QX.map(([id, n, s, cn, say], k) => Object.assign(id ? { id, site: 'zy_cric', look: DEF[id].look } : { look: CN_L({ head: ['straw', 'cap', 'band', 'hat', 'beard', 'short', 'kerchief', 'pony'][k % 8], cloth: ['#6a7a4a', '#4a4a3a', '#3a5a6a', '#7a6a4a', '#5a3a4a', '#e8dcc0', '#3a3a3a', '#8a3a2a', '#6a5030'][k] }) }, { n, s, say, cr: cnCr(cn, s, k) })),
  host: 0, prize: { gold: [60, 25, 10], cup: 'cup_cnqx', title: '蟲王' },
  meS: () => { const b = cnCrBest(); return b < 0 ? 1 : clamp(Math.round(crPow(cnCric()[b]) / 2.5), 1, 9); },
  need: (k) => (k === 'sign' && !cnCric().length ? '要有自己的蟋蟀才能報名：秋天夜裡在南山路邊的草裡抓（要蟋蟀罐）' : k === 'play' && cnCrBest() < 0 ? '你的蟋蟀膽都掉光了，不肯上盆' : ''),
  board: [45, 42], flags: [[44, 43, 3], [51, 43, 0]],
  wait: [[45, 44], [46, 44], [47, 44], [49, 44], [45, 45], [46, 45], [47, 45], [49, 45]],
  crowd: [[44, 42, '看鬥蟲的漁夫', '「秋興會一年一回，船都晚出了。」', { head: 'hat', cloth: '#5a6a7a' }], [46, 42, '桂花攤的大娘', '「鬥完了來買一包桂花糖。」', { head: 'kerchief', cloth: '#8a6a3a', fem: 1 }],
    [43, 45, '收網回來的', '「那隻紫金翅好大的個頭。」', { head: 'short', cloth: '#6a8a5a' }]]
});
const CN_FEED = ['soybean', 'millet'], CN_FEED_FEE = 2;
const CNQ = { foe: null, my: -1, sc: [0, 0], res: null, t0: 0, done: true, fin: 0, cb: null, fed: 0, msg: '' };
// 咬一口：照牙、力、膽擲；先咬贏兩口的贏。打完：贏的膽 −1（累了）、輸的膽 −2
function cnQxBite() {
  const c = cnCric()[CNQ.my], f = CNQ.foe.cr, x = bxFix(), w = x === null ? (rnd() < crP(c, f) ? 0 : 1) : x;
  CNQ.sc0 = CNQ.sc.slice(); CNQ.sc[w]++; CNQ.res = { ret: 0, out: { b: { a: c, b: f }, mine: Object.assign({ mine: 1 }, c), w } }; CNQ.t0 = performance.now(); CNQ.done = !casAnimOn();
  passTime(5, { safe: 1 });
  CNQ.msg = `第 ${CNQ.sc[0] + CNQ.sc[1]} 口：${w ? `${CNQ.foe.n}的${f.n}` : `你的${c.n}`}咬贏了（${CNQ.sc[0]}：${CNQ.sc[1]}）`;
  if (Math.max(...CNQ.sc) < 2) { CNQ.msg += '。'; return; }
  const won = CNQ.sc[0] === 2; c.dan = Math.max(0, c.dan - (won ? 1 : 2)); CNQ.fin = won ? 1 : -1;
  CNQ.msg += won ? `。你的${c.n}贏了這一場，累了，膽掉到 ${c.dan}。` : `。你的${c.n}掉頭跑了，膽掉到 ${c.dan}。`;
  const cb = CNQ.cb; CNQ.cb = null; CNQ.show = xfHold(CR_MS + 400, () => { if (cb) cb(won); });
}
const cnQxSc = () => (CNQ.done ? CNQ.sc : CNQ.sc0);   // 還在咬的時候照上一口寫
function cnQxFeed() {
  if (CNQ.fed || CNQ.sc[0] + CNQ.sc[1] || CNQ.fin) return;
  const c = cnCric()[CNQ.my], own = CN_FEED.find(id => countItem(id));
  if (!own && P.gold < CN_FEED_FEE) return void log('銀兩不夠。', 'bad');
  if (own) takeItems(own, 1); else P.gold = bxR2(P.gold - CN_FEED_FEE);
  c.dan = Math.min(9, c.dan + 2); CNQ.fed = 1; CNQ.msg = `餵了一口${own ? ITEMS[own].n : `場邊買的粟（${CN_FEED_FEE} 兩）`}，你的${c.n}膽回到 ${c.dan}。`; save();
}
function cnQxDraw(g, W, H, now) {
  const c = cnCric()[CNQ.my], f = CNQ.foe && CNQ.foe.cr; if (!c || !f) return;
  const pre = !CNQ.res, res = pre ? { ret: 0, out: { b: { a: c, b: f }, mine: Object.assign({ mine: 1 }, c), w: 0 } } : CNQ.res;
  bxnDrawCric(g, W, H, now, { res, t0: pre ? now : CNQ.t0, done: pre ? false : CNQ.done, bet: 0, sid: 'zy_cric' });
  if (!CNQ.done && now - CNQ.t0 >= CR_MS) { CNQ.done = true; if (CNQ.show) CNQ.show(); renderPanel(); }
  eeTile(g, W / 2 - 220, H - 24, 440, 24, '#3a2c3a', '#c8a860');
  ctext(g, `口數　你 ${cnQxSc()[0]}：${cnQxSc()[1]} ${CNQ.foe.n}　先咬贏兩口的贏`, W / 2, H - 12, { al: 'center', b: 1, sz: 14, c: '#f2d27a' });
}
BX.G.cric.cupDuel = function (foe, done, ctx) {
  Object.assign(CNQ, { foe, my: cnCrBest(), sc: [0, 0], res: null, done: true, fin: 0, cb: done, fed: 0, msg: '' });
  const rule = `一對一鬥蟋蟀，不押錢。兩隻放進盆裡對咬，先咬贏兩口的贏；每一口看牙、力、膽。\n打完一場，贏的累了膽 −1，輸的膽 −2；膽掉光的不肯上盆。\n開咬之前可以餵一口：膽 +2（自己的黃豆或粟，沒有就在場邊買一撮 ${CN_FEED_FEE} 兩），一場一口。`;
  casOpenPanel({
    cas: 1, cupDuel: 1, draw: cnQxDraw,
    render() {
      const L = cnCric(), c = L[CNQ.my], f = foe.cr, busy = !CNQ.done, started = CNQ.sc[0] + CNQ.sc[1] > 0, own = CN_FEED.find(id => countItem(id));
      const msg = busy ? '……' : CNQ.msg || `${foe.n}的${f.n}：${crTxt(f)}。挑你的蟲，按 Enter 放蟲。`;
      return { title: `${esc(ctx.D.n)}・${ctx.rn}：對${esc(foe.n)}的${esc(f.n)} <small>口數 ${cnQxSc()[0]}：${cnQxSc()[1]}・先咬贏兩口的贏${qHTML(rule)}</small>`, cls: 'cas bxp',
        body: cvHTML(880, 320)
          + (!started && !CNQ.fin ? `<div class="bxrow"><span>你的蟲</span>${cellsHTML(L.map((x, i) => ({ ic: bxnCricIcon(`m${x.n}`, x.col, x.hd, '你'), n: x.n, tip: `${crTxt(x)}${x.dan ? '' : '\n膽掉光了，不肯上盆'}`, act: 'pick', arg: i, sel: i === CNQ.my, dim: !x.dan, br: x.dan })), 0)}</div>` : '')
          + `<p class="note bxres">${esc(msg)}</p><div class="row">`
          + (CNQ.fin && !busy ? optHTML({ act: 'leave', label: '回去', extra: 'Enter', cls: 'hot', dis: busy })
            : optHTML({ act: 'go', label: started ? '再咬一口' : '放蟲', extra: 'Enter', cls: 'hot', dis: busy || !c || !c.dan })
              + optHTML({ act: 'feed', label: '餵一口', extra: CNQ.fed ? '這一場餵過了' : started ? '開咬了，不能餵' : `膽 +2・${own ? '用你的' + ITEMS[own].n : CN_FEED_FEE + ' 兩'}`, dis: busy || CNQ.fed || started || !c || c.dan >= 9 })
              + optHTML({ act: 'quit', label: '認輸', extra: '這一場算輸', dis: busy })) + '</div>' };
    },
    on: {
      pick(i) { if (!(CNQ.sc[0] + CNQ.sc[1]) && cnCric()[+i] && cnCric()[+i].dan) CNQ.my = +i; },
      feed() { if (CNQ.done) cnQxFeed(); UI.refresh(); },
      go() { const c = cnCric()[CNQ.my]; if (CNQ.done && !CNQ.fin && c && c.dan) { cnQxBite(); save(); UI.refresh(); } },
      quit() { if (!CNQ.done || CNQ.fin) return; CNQ.fin = -1; CNQ.msg = '你把蟲收回罐裡，這一場算輸。'; const cb = CNQ.cb; CNQ.cb = null; if (cb) cb(false); },
      leave() { if (CNQ.done) closePanel(); }
    },
    key(k) {
      if (!CNQ.done) return true;
      if ((k === 'ArrowLeft' || k === 'ArrowRight') && !(CNQ.sc[0] + CNQ.sc[1])) { const L = cnCric(); for (let j = 1; j <= L.length; j++) { const i = (CNQ.my + (k === 'ArrowLeft' ? -j : j) + L.length * 2) % L.length; if (L[i].dan) { CNQ.my = i; break; } } renderPanel(); return true; }
      if (k === 'Enter' || k === 'Space') { if (CNQ.fin) closePanel(); else { this.on.go(); renderPanel(); } return true; }
      if (k === 'Escape') { if (CNQ.fin) closePanel(); return true; }   // 打到一半不能走：要走按「認輸」
      return false;
    }
  });
};

/* ================= 描金蟋蟀罐：秋天夜裡走近會叫 ================= */
let CN_CHIRP = -1e9;
{ const T0 = mapTick; mapTick = function (o) {
  T0(o); if (!S || !S.t) return;
  if (CNS.on && !CNS.fin && !(PANEL && PANEL.cnSr)) cnSrEnd(-1);   // 射到一半面板沒了：算輸
  if (!crTime() || S.t - CN_CHIRP < 60) return;
  for (let dy = -6; dy <= 6; dy++) for (let dx = -6; dx <= 6; dx++) { const x = P.x + dx, y = P.y + dy; if (inb(x, y) && OB[K(x, y)] === O.CN_T_JAR) { CN_CHIRP = S.t; say([x, y], '唧唧——唧唧——'); return; } }
}; }
