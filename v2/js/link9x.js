'use strict';
/* V2-9X 連動第二輪：大事、元素、路邊的地點接到委託榜；趕集上大地圖、路牌、渡船；族別的說法與過節；過節的路邊小攤；寵物的吃食。
 * 只包別人的函式，不改別人的檔。規格 docs/specs/batch48/b48_9X.md。
 * 委託：kind 'yxx'，op 是 'yg'（大事裡出力）、'el'（元素）、'yb'（路邊的地點），xt 是對象；進 S.quests，交付、逾期、信譽都走 qboard.js 那一套。
 * 自動測試（ACT_FAST）不自己貼、不擺節攤，window.LINK9X_TEST 打開。 */
const yxxLive = () => !window.ACT_FAST || !!window.LINK9X_TEST;
Q_KIND.yxx = '差事';

/* ===================== 一、委託的底 ===================== */
const yxxOn = (op) => S.quests.filter(q => q.kind === 'yxx' && q.op === op && q.status === 'active');
function yxxAdd(q, n) {
  if (q.status !== 'active') return; q.prog = Math.min(q.need, q.prog + n);
  if (q.prog >= q.need) { q.status = 'done'; log(`委託「${q.title}」辦成了，回任何一塊委託榜交。`, 'good'); } else UI.float(P.x, P.y, `${q.prog}／${q.need}`, '#e8ecf2');
  UI.refresh();
}
const YXX_ELN = { lit: '點著火盆', douse: '澆熄火盆', ice: '凍住水面', melt: '化開冰面' };
const YXX_ELT = { lit: '拿點著的火把、提燈撞上去，或丟火符、射火矢。', douse: '拿水囊撞上去，或丟水符、冰符。', ice: '對著水面丟冰符，凍一格算一格。', melt: '對著冰面丟火符、射火矢，化一格算一格。' };
function yxxTip(q) {
  const X = q.xt;
  if (q.op === 'el') return YXX_ELT[X.el];
  if (q.op === 'yb') { const D = YB_KIND[X.k]; return X.i < 0 ? `走到${D.n}旁邊看一眼就行。` : `到${D.n}：${D.opts[X.i].l}。${D.opts[X.i].who ? '6–20 點才有人。' : ''}`; }
  return X.a === 'don' ? '在救急棚捐。' : X.a === 'watch' ? '晚上 19 點以後，在守夜的火盆守到天亮。' : '接下之後做的才算。';
}
function yxxIc(q) {
  const X = q.xt; if (q.op === 'el') return X.el === 'ice' ? itemIconURL('ex_fu_ice') : X.el === 'melt' ? itemIconURL('ex_fu_fire') : ybPic(O.XN_BRAZ);
  if (q.op === 'yb') return ybPic(O[YB_KIND[X.k].o[0][2]]);
  const E = YG_EV[X.id]; return X.a === 'don' ? itemIconURL(E.need[0]) : ybPic(X.a === 'watch' ? O.YG_FIRE : O[E.acts[X.a].o]);
}
// 面板上的一列：圖示、角標、說明換成自己的；討伐與收購照你的族別換一種說法（第 4 條）
{ const R0 = qbQRow; qbQRow = function (q) {
  const mine = q.kind === 'yxx'; if (mine) q.ic = yxxIc(q);
  let r; try { r = R0.apply(this, arguments); } finally { if (mine) delete q.ic; }
  if (mine) {
    const c = r.cells.find(c => c.ic === 'prog'); if (c) c.tip = yxxTip(q);
    r.sub = q.op === 'yg' ? '災' : q.op === 'yb' ? '路' : q.xt.el === 'ice' || q.xt.el === 'melt' ? '冰' : '火';
    if (!r.btn.dis) r.btn.tip = (r.held ? '' : yxxTip(q)) + '任何一塊委託榜都收。';
  } else { const w = yxxWhy(q); if (w) r.why = w; }
  return r;
}; }
{ const C0 = xqbCat; xqbCat = function (q) { return q.kind === 'yxx' ? q.cat || 'd' : C0(q); }; }
{ const T0 = TIPS.qh; TIPS.qh = (id) => { const r = T0(id), q = r && S.quests.find(x => String(x.id) === id); if (q && q.kind === 'yxx' && r.rows) r.rows[2][1] = `${q.op === 'el' ? YXX_ELN[q.xt.el] : q.title} ${q.prog}／${q.need}`; return r; }; }
// 指路
{ const G0 = gdQuestGo; gdQuestGo = function (q) {
  if (!q || q.kind !== 'yxx') return G0(q);
  const X = q.xt, m = q.gm, here = m === CUR_MAP, near = (L) => L.sort((a, b) => mdist(a, P) - mdist(b, P))[0], xy = (k) => ({ x: k % MW, y: (k / MW) | 0 }), H = ygHub(m); let c = null;
  if (q.op === 'yb') { const s = yxxSite(q); c = s && ybSlot(s); }
  else if (here && q.op === 'yg') c = near([...YG_HIT].filter(([, h]) => (X.a === 'don' ? h.board : X.a === 'watch' ? h.fire : h.a === X.a && !h.done)).map(([k]) => xy(k)));
  else if (here && X.at) c = near(X.at.filter(a => !a[2]).map(([x, y]) => ({ x, y })));
  else if (here) { if (!X.p) { const L = []; for (let k = 0; k < MW * MH; k++) if (X.el === 'ice' ? elWater(k) : (elCell(k) || {}).f === 'ice') L.push(xy(k)); X.p = near(L) || xy(K(...H)); } c = X.p; }
  c = c || { x: H[0], y: H[1] }; return { m, x: c.x, y: c.y, n: q.where };
}; }

/* ===================== 二、大事期間的委託（第 1 條） ===================== */
const YXX_YB = { bai: ['yx_zb'], mei: ['yx_zd'], hui: ['yx_qq'], zhang: ['yx_zn'], gang: ['yx_kl'], chao: ['yx_qg', 'yx_ss', 'yx_hs'] };
// 事（evt_out.js 的 acts、don 捐、watch 守夜、foe 趁亂出來的獸）: [名字, 幾回, 由來, 酬勞, 找哪一行的人託]
const YXX_YG = {
  bai: { drift: ['鏟雪開路', 2, '大雪封了路，要人一鏟一鏟開。', 34, 'd'], hay: ['替牲口扒草', 2, '草捆壓在雪底下，牲口餓得直叫。', 28, 'f'], don: ['送柴到棚裡', 1, '救急棚的柴見底了，先借一捆是一捆。', 22, 'm'], watch: ['守一夜火盆', 1, '夜裡沒人添柴，屋裡的人要凍壞。', 30, 'u'], foe: ['', 2, '雪大沒東西吃，山揮逼到牆下來了。'] },
  mei: { pud: ['鋪石墊路', 2, '雨泡爛了路，挑擔的人摔了好幾個。', 32, 'd'], tea: ['翻茶烘焙', 2, '茶葉全潮了，再不烘就要發霉。', 26, 'f'], don: ['送乾柴到棚', 1, '家家的柴都濕了，焙火等著乾柴。', 22, 'm'], watch: ['守一夜焙火', 1, '焙火不能大也不能滅，缺個守夜的。', 30, 'u'] },
  hui: { ash: ['掃灰運走', 2, '灰蓋住了菜苗，一家人掃不完。', 34, 'f'], well: ['蓋好井口', 2, '灰進了井，三天喝不得，先蓋起來。', 24, 'h'], don: ['送布條到棚', 1, '遮口鼻的布不夠分。', 16, 'm'], watch: ['守一夜火星', 1, '夜裡火星亂飄，屋頂都是草。', 30, 'u'], foe: ['', 2, '灌灌被落灰趕下山，啄人搶食。'] },
  zhang: { mug: ['點艾草盆', 2, '瘴氣漫到街口了，艾盆還沒點齊。', 22, 'h'], pot: ['熬一鍋藥湯', 1, '咳嗽的人越來越多，藥湯不夠喝。', 34, 'h'], don: ['送葉子到棚', 1, '清心葉賣光了，救急棚還等著用。', 22, 'h'], watch: ['守一夜艾煙', 1, '艾煙一斷，瘴氣就回頭。', 30, 'u'], foe: ['', 3, '瘴一來，赤蛇全爬到路上。'] },
  gang: { flag: ['重掛風馬旗', 2, '旗倒了，馬不敢走，信也送不出去。', 32, 'd'], stall: ['綁棚壓石', 2, '再颳一夜，棚子就要飛了。', 24, 'm'], don: ['送乾糧到棚', 1, '糧車上不來，先湊一點給守夜的。', 34, 'f'], watch: ['守一夜繩頭', 1, '繩子一鬆，棚子就掀，要人盯著。', 30, 'u'], foe: ['', 2, '風大，土螻躲到營邊來了。'] },
  chao: { boat: ['推船下滾木', 1, '船擱在灘上，再曬船底就裂了。', 28, 'd'], pole: ['立好潮標', 2, '海要回頭了，潮標還沒插。', 24, 'k'], don: ['送船繩到棚', 1, '船全靠繩子拉著，不夠用。', 30, 'm'], watch: ['守一夜潮', 1, '夜裡水回頭沒人喊，灘上的人來不及走。', 30, 'u'], foe: ['', 2, '潮一退，蟹群全爬上灘來。'] }
};
// 那件事做得到第幾段為止；那一段的最後一天
const yxxLastP = (E, a) => (E.acts[a] ? Math.min(E.acts[a].p[1], E.st.length - 2) : E.st.length - 2);
const yxxLastD = (e, p) => e.start + e.E.st.slice(0, p + 1).reduce((n, s) => n + s[1], 0) - 1;
const yxxHeld = (f) => S.quests.some(q => q.xt && (q.status === 'active' || q.status === 'done') && f(q.xt, q));
function yxxYgGen(bid, d) {
  const m = QB_BOARD[bid].m, e = ygOf(m, d); if (!e || !e.main || !YXX_YB[e.id].includes(bid)) return [];
  const E = e.E, T = YXX_YG[e.id], L = [];
  for (const a in T) {
    const [title, need, why, pay, cat] = T[a], A = E.acts[a], p = yxxLastP(E, a), xt = { id: e.id, st: e.start, a, p }; if (e.p > p || (A && e.p < A.p[0]) || yxxHeld(X => X.st === e.start && X.a === a)) continue;
    if (a === 'foe') { if (E.foe[m]) { const q = qrKill([E.foe[m], need, m, why], bid, d); if (!qrBusy(bid, q)) L.push(Object.assign(q, { xt, due: yxxLastD(e, p) })); } continue; }
    if (A && A.c - ygDone(e, a, m) < need) continue;   // 這張圖剩下的處數不夠做了
    L.push({ kind: 'yxx', op: 'yg', qbType: 'deliver', xt, cat, title, need, why, reward: pay, due: yxxLastD(e, p), gm: m, where: `${QR_MN[m] || MAPS[m].name}・${a === 'don' ? '救急棚' : a === 'watch' ? '火盆' : '附近'}`, risk: 0 });
  }
  L.sort((a, b) => wr('yxxg:' + a.xt.a + bid, d, 0) - wr('yxxg:' + b.xt.a + bid, d, 0));
  return L.slice(0, wr('yxxg:' + bid, d, 1) < .5 ? 2 : 1);
}
{ const D0 = ygDeed; ygDeed = function (e, key) { const r = D0.apply(this, arguments); for (const q of yxxOn('yg')) if (q.xt.st === e.start && q.xt.id === e.id && q.xt.a === key) yxxAdd(q, 1); return r; }; }
// 大事過了、那一段過了：還沒辦成的撤下來，不扣信譽
function yxxSweep() {
  S.quests = S.quests.filter(q => {
    if (!q.xt || !q.xt.st || (q.status !== 'open' && q.status !== 'active')) return true;
    const e = ygAt(q.xt.id, day()); if (e && e.start === q.xt.st && e.p <= q.xt.p) return true;
    if (q.status === 'active') log(`${YG_EV[q.xt.id].n}緩下來了，委託「${q.title}」撤了。`, 'sys'); return false;
  });
}
{ const D0 = dawn; dawn = function () { if (S && S.quests && !S.over) { yxxSweep(); for (const q of yxxOn('yb')) if (!yxxSite(q)) q.due = Math.max(q.due, day() + 1); } return D0.apply(this, arguments); }; }

/* ===================== 三、用得到元素的委託（第 2 條） ===================== */
// 榜: [[哪張圖, 要做什麼, 幾處, 名字, 由來, 找哪一行的人託]]；lit、douse 會在那張圖擺出火盆（地城的火盆，過了就收）
const YXX_EL = {
  yx_zb: [['zhenbei', 'lit', 3, '點牆下的火盆', '天黑得早，牆下的火盆還沒人點。', 'u'], ['danhu', 'melt', 3, '化開湖面', '湖凍得太厚，牧戶打不到水。', 'f']],
  yx_zd: [['miaoqun', 'lit', 3, '點廟前的火盆', '山裡潮，廟前的火盆又全滅了。', 'u']],
  yx_kl: [['kunlun', 'lit', 3, '點山道的火盆', '霧大，火盆一滅，信使就看不見路。', 'k']],
  yx_zn: [['yanzhou', 'douse', 3, '熄路邊的火盆', '炎州路邊的火盆沒人收，風大會燒草。', 'd']],
  yx_qq: [['yanzhou', 'douse', 2, '熄歇腳的火盆', '商隊走得急，歇腳處的火盆忘了熄。', 'f']],
  yx_hs: [['heishui', 'ice', 5, '凍住一段水面', '有箱貨卡在淺水裡，凍住了好走過去搬。', 'm']],
  yx_qg: [['qigong', 'douse', 3, '熄試車的火盆', '試車場外的火盆還燒著，匠人睡不安穩。', 'u']]
};
function yxxElGen(bid, d) {
  const T = YXX_EL[bid]; if (!T || wr('yxxe:' + bid, d, 0) >= .35) return [];
  const [m, el, need, title, why, cat] = T[Math.floor(wr('yxxe:' + bid, d, 1) * T.length)], hrs = m === QB_BOARD[bid].m ? 0 : qrHrs(bid, m); if (yxxHeld((X, q) => X.el && q.bd === bid)) return [];
  return [{ kind: 'yxx', op: 'el', qbType: 'deliver', xt: { el }, cat, title, need, why, gm: m, hrs: hrs || undefined, reward: Math.round(18 + need * 7 + hrs * QR_X.perH), due: d + 3 + Math.floor(hrs / 24), where: QR_MN[m] || MAPS[m].name, risk: 0 }];
}
const YXX_HIT = new Map();   // 這張圖擺著的火盆：格 → [委託, 第幾處]
let YXX_LIT = '';
EV2_OBJ.push(() => {
  YXX_HIT.clear(); if (!S || !P || !S.quests || CUR_MAP !== mapId() || !outdoors()) return []; const out = [];
  for (const q of S.quests) {
    if (q.op !== 'el' || q.gm !== CUR_MAP || (q.status !== 'active' && q.status !== 'done') || (q.xt.el !== 'lit' && q.xt.el !== 'douse')) continue;
    if (!q.xt.at) q.xt.at = ygSpots('yxx' + q.id, ygHub(CUR_MAP), [3, 14], q.need, (YB_SLOT[CUR_MAP] || []).map(([x, y]) => [x, y])).map(([x, y]) => [x, y, 0]);
    q.xt.at.forEach(([x, y, done], i) => { YXX_HIT.set(K(x, y), [q, i]); out.push([x, y, O.XN_BRAZ, (q.xt.el === 'lit') === !!done ? 0 : 1]); });
  }
  if (out.some(([x, y, o]) => OB[K(x, y)] !== o)) EV2_KEY = '';   // 有人站著沒擺成的，下一格再試
  const lit = out.filter(o => !o[3]), key = CUR_MAP + lit.map(o => K(o[0], o[1])).join();
  if (key !== YXX_LIT || lit.length !== LIGHTS.filter(l => l.yxx).length) { YXX_LIT = key; for (let i = LIGHTS.length - 1; i >= 0; i--) if (LIGHTS[i].yxx) LIGHTS.splice(i, 1); for (const [x, y] of lit) LIGHTS.push({ x, y, r: 3.4, o: O.XN_BRAZ, yxx: 1 }); }
  return out;
});
// 這個元素對這格的火盆有沒有用
const yxxCan = (k, kind) => { const h = YXX_HIT.get(k); return !!h && !h[0].xt.at[h[1]][2] && (h[0].xt.el === 'lit' ? kind === 'fire' : kind === 'water' || kind === 'ice'); };
{ const H0 = elHit; elHit = function (x, y, kind, o) {
  const res = H0.apply(this, arguments); if (!S || S.over || !o || o.by !== P) return res; const r = o.r || 0, k0 = elKind(kind);
  for (const k of [...YXX_HIT.keys()]) { const a = k % MW, b = (k / MW) | 0; if (Math.abs(a - x) + Math.abs(b - y) > r || !yxxCan(k, k0)) continue;
    const [q, i] = YXX_HIT.get(k); q.xt.at[i][2] = 1; elFx(a, b, k0 === 'fire' ? 'ignite' : 'steam'); if (k0 === 'fire') res.lit++; else res.douse++; yxxAdd(q, 1); }
  for (const q of yxxOn('el')) { const n = q.gm === mapId() ? { ice: res.ice, melt: res.melt }[q.xt.el] : 0; if (n) yxxAdd(q, n); }
  return res;
}; }
{ const R0 = exReact; exReact = function (kind, k) { return yxxCan(k, kind) || R0(kind, k); }; }
// 丟過去、射過去：火盆擋得住人，打得到
{ const R0 = exRay; exRay = function (d, n) {
  const r = R0(d, n), i = r.cells.length + 1, x = P.x + d[0] * i, y = P.y + d[1] * i; if (i > n || !inb(x, y) || !YXX_HIT.has(K(x, y)) || (r.cells.length && r.cells[r.cells.length - 1].e)) return r;
  r.cells.push({ x, y, k: K(x, y), e: null }); r.wall = ''; return r;
}; }
const yxxLight = (x, y, k) => { if (elRainOn(k)) log('雨裡點不著。', 'bad'); else elHit(x, y, 'fire', { by: P, skipP: 1 }); passTime(2, { w: actW('item') }); };
{ const T0 = elTorchUse; elTorchUse = function () { const [x, y] = elFace(), k = K(x, y); if (!elTorch() || !yxxCan(k, 'fire')) return T0(); UI.bump(P, x - P.x, y - P.y); yxxLight(x, y, k); }; }
const yxxSkin = () => countItem('waterskin') > 0 && exSkin() > 0;
{ const D = ODEF[O.XN_BRAZ], u0 = D.use, h0 = D.hint;
  D.use = function (x, y, k) {
    const h = YXX_HIT.get(k); if (!h) return u0.apply(this, arguments);
    const lit = h[0].xt.el === 'lit'; if (h[0].xt.at[h[1]][2]) return log(lit ? '這一盆點著了，燒得正旺。' : '這一盆澆熄了。', 'sys');
    if (lit ? !xnTorch() : !yxxSkin()) return log(lit ? '要有火：點著的火把、提燈，或是火符、火矢。' : '水囊是空的。到水邊裝滿，或用水符、冰符。', 'bad');
    UI.bump(P, x - P.x, y - P.y); if (lit) return yxxLight(x, y, k); exSpend('waterskin'); elHit(x, y, 'water', { by: P, skipP: 1 }); passTime(2, { w: actW('item') });
  };
  D.hint = function (k) { const h = YXX_HIT.get(k); if (!h) return h0.apply(this, arguments); const lit = h[0].xt.el === 'lit', done = h[0].xt.at[h[1]][2]; return done ? xnH('看', lit ? '點著了' : '熄了') : xnH(lit ? '點著' : '澆熄', `${h[0].prog}／${h[0].need}`, '', lit ? (xnTorch() ? '' : '點著的火把或提燈') : yxxSkin() ? '' : '水囊裡有水'); }; }

/* ===================== 四、指到路邊地點的委託（第 8 條） ===================== */
const yxxSite = (q) => (S.yb && S.yb.s.find(s => s.id === q.xt.sid)) || null;
// 這塊榜管的野外：榜在的那張圖，不然是隔壁的
const yxxYbM = (bid) => { const B = QB_BOARD[bid]; return B.region === 'xs' ? [] : YB_REG[B.m] ? [B.m] : (MAPS[B.m].exits || []).map(e => e.to).filter(m => YB_REG[m]); };
// 在那張圖擺一處（留一個空位給別的）；want 指定哪一種
function yxxSpawn(m, d, want) {
  const on = ybS().s.filter(s => s.m === m); if (on.length >= YB_SLOT[m].length - 1) return null;
  const free = (k) => ybFree(m, k, d, m === CUR_MAP ? P : null), ks = ybKinds(m).filter(k => (!want || k === want) && ybOk({ ssn: YB_KIND[k].ssn }, ybDayT(d)) && !on.some(s => s.k === k) && free(k).length); if (!ks.length) return null;
  const k = ks[Math.floor(wr('yxxs:' + m, d, 5) * ks.length)], f = free(k); return ybPut(k, m, f[Math.floor(wr('yxxs:' + m, d, 6) * f.length)], d + YBN.life[1]);
}
// 去這一處做什麼（不用碰運氣的才指）：-1 是看一眼
function yxxTask(bid, s, d) {
  const D = YB_KIND[s.k], L = [-1].concat(D.opts.map((o, i) => i).filter(i => { const o = D.opts[i]; return !o.p && !o.when && (s.u[i] || 0) < (o.max || 1) && !(s.dead && o.who); }));
  const i = L[Math.floor(wr('yxxt:' + bid + s.id, d, 0) * L.length)], o = D.opts[i], hrs = s.m === QB_BOARD[bid].m ? 0 : qrHrs(bid, s.m);
  return { xt: { sid: s.id, k: s.k, i }, title: i < 0 ? '看看' + D.n : o.l, why: i < 0 ? `聽說路邊多了${D.n}，去看一眼回來說。` : `路過${D.n}時${o.l}，回來說一聲。`,
    gm: s.m, where: QR_MN[s.m] || MAPS[s.m].name, hrs: hrs || undefined, reward: Math.round(14 + hrs * QR_X.perH + (o ? (o.gold || 0) + (o.give ? ITEMS[o.give[0]].v * o.give[1] : 0) + (o.mins || 0) / 10 : 0)), due: d + 3 + Math.floor(hrs / 24) };
}
function yxxYbGen(bid, d) {
  const M = yxxYbM(bid); if (!M.length || wr('yxxs:' + bid, d, 0) >= .5 || yxxHeld((X, q) => X.sid !== undefined && q.bd === bid)) return [];
  const m = M[Math.floor(wr('yxxs:' + bid, d, 1) * M.length)], L = ybS().s.filter(s => s.m === m && !YB_KIND[s.k].now && !s.dead && s.until > d), s = L.length ? L[Math.floor(wr('yxxs:' + bid, d, 2) * L.length)] : yxxSpawn(m, d); if (!s) return [];
  const q = Object.assign({ kind: 'yxx', op: 'yb', qbType: 'deliver', cat: 'd', need: 1, risk: 0 }, yxxTask(bid, s, d)); s.until = Math.max(s.until, q.due); return [q];
}
// 地點收了、人不在了：換一處，擺不出來就把期限往後延，隔天再找
function yxxMove(q) {
  const s = yxxSpawn(q.gm, day(), q.xt.k) || yxxSpawn(q.gm, day()), old = YB_KIND[q.xt.k].n;
  if (!s) { q.due = Math.max(q.due, day() + 2); if (q.xt.sid) log(`${old}收了，委託「${q.title}」往後延，等下一處。`, 'sys'); q.xt.sid = 0; q.xt.d = day(); return; }
  const T = yxxTask(q.bd, s, day()); delete T.reward; T.due = Math.max(q.due, T.due); s.until = Math.max(s.until, T.due); Object.assign(q, T); log(`${old}收了，委託改成：${q.title}（${q.where}）。`, 'sys');
}
{ const D0 = ybDrop; ybDrop = function (s) { const r = D0.apply(this, arguments); for (const q of yxxOn('yb')) if (q.xt.sid === s.id) yxxMove(q); return r; }; }
{ const T0 = questTake; questTake = function (q) {
  const st = q.status, r = T0.apply(this, arguments); if (st !== 'open' || q.status !== 'active' || q.op !== 'yb') return r;
  const s = yxxSite(q); if (!s) yxxMove(q); else { s.until = Math.max(s.until, q.due); if (q.xt.i >= 0) delete s.u[q.xt.i]; }   // 接之前自己做過的不算，讓他再做一次
  return r;
}; }
{ const S0 = ybSee; ybSee = function () { S0(); for (const q of yxxOn('yb')) if (q.xt.i < 0 && q.gm === CUR_MAP) { const s = yxxSite(q), L = s && ybSlot(s); if (L && mdist(L, P) <= YBN.see && los(P.x, P.y, L.x, L.y)) yxxAdd(q, 1); } }; }
{ const D0 = ybDo; ybDo = function (o, i, u, why, e, at, r, done) {
  return D0.call(this, o, i, u, why, e, at, r, () => { if (done) done(); for (const q of yxxOn('yb')) { const s = yxxSite(q); if (s && s.u === u && q.xt.i === i) yxxAdd(q, 1); } });
}; }
{ const T0 = mapTick; mapTick = function (o) { T0(o); if (S && !S.over) for (const q of yxxOn('yb')) { const s = yxxSite(q), D = YB_KIND[q.xt.k]; if (!s ? q.xt.d !== day() : s.dead && q.xt.i >= 0 && D.opts[q.xt.i].who) yxxMove(q); } }; }

// 貼在最前面（占榜上的張數，等於換掉一張平常的）；榜已經滿了，大事的那張另外加
QB_GEN.unshift((bid, d) => {
  if (!yxxLive()) return []; yxxSweep(); const g = yxxYgGen(bid, d); if (g.length && qbCap(bid) - qbOpenQ(bid).length - yxOpen(bid).length < 1) g[0].x = 1;
  return g.concat(yxxElGen(bid, d), yxxYbGen(bid, d));
});

/* ===================== 五、族別的說法（第 4 條） ===================== */
// 榜:怪或東西 → [族, 那張委託對這一族的人換成怎麼說]；酬勞一樣
const YXX_RC = {
  'yx_zb:dh_pelt': ['kuafu', '夸父手大，剝皮利落，幫我挑兩張厚的。'], 'yx_zb:dh_zhuhuai': ['kuafu', '牠撞得翻軍馬。你們夸父站得住，正面頂。'], 'yx_zb:hyn_stone': ['kuafu', '黑石沉，別人抱一塊，夸父扛了就走。'],
  'yx_qq:qq2_fruit': ['fox', '自己人，棪木果熟沒熟，你聞一聞就知道。'], 'yx_qq:qq2_ru': ['fox', '狐民夜裡看得遠，天黑再去，牠們犯睏。'], 'yx_zn:nsb_jiao': ['fox', '你們狐民會挑，生的熟的都替我揀好的。'],
  'yx_zx:redboar': ['baimin', '白民懂獸，牠幾時睡你最清楚，趁那時去。'], 'yx_zx:xsb_mai': ['baimin', '北郊那幾畝多是白民種的，你去好說話。'], 'yx_kl:kl_tulou': ['baimin', '騾子怕哪條路，你問問牠們，土螻就在那。'],
  'yx_zn:yzu_rat': ['yanhuo', '火鼠的窩燙人，厭火人走得進去。'], 'yx_zn:yzu_ore': ['yanhuo', '赤銅礦邊上燙腳，就你們厭火人走得慣。'], 'yx_zn:nsa_huojiao': ['yanhuo', '你們拿火椒當零嘴，哪株最辣你說了算。'],
  'yx_hs:hwx_caltrop': ['yumin', '羽民身子輕，踩著淺水邊也不陷，好摘。'], 'yx_hs:hs2_crab': ['yumin', '羽民落地沒聲音，走到蟹群背後牠都不知道。'], 'yx_kl:kl_mistgem': ['yumin', '霧晶長在崖邊，羽民摔不傷，去最合適。'],
  'yx_qg:qg_gear': ['qigong', '自己人看齒輪，磨圓了的一眼就挑掉。'], 'yx_qg:qg_patrol': ['qigong', '木人的機括在後頸，奇肱人都知道往那打。'], 'yx_ss:ss3_guard': ['qigong', '骨機關也是機關，你看它的縫就知道打哪。'],
  'yx_zd:dsx_xun': ['maomin', '哪段倒木長香蕈，你們毛民比我清楚。'], 'yx_zd:dsx_sun': ['maomin', '剛頂土的筍最嫩，毛民腳底踩得出來。'], 'yx_zd:ds_cong': ['maomin', '從從走的是老獸路，山裡的路毛民最熟。']
};
function yxxWhy(q) { if (q.town !== 'qb' || q.ch !== undefined || q.xt) return ''; const R = YXX_RC[q.bd + ':' + (q.enemy || q.item)]; return R && xiIs(R[0]) ? R[1] : ''; }

/* ===================== 六、趕集：天下圖、路口、路牌、渡船與乘黃車（第 3 條） ===================== */
const yxxFairs = () => Object.keys(XV_DAY).filter(t => xvWhen(t) === '今天趕集');
const yxxFairAt = (m) => yxxFairs().find(t => xamMap(t) === m) || '';
WM.MARKS.push((m) => { const t = S && yxxFairAt(m); return t ? [{ c: '#f0a840', t: '集', n: `${townName(t)}：今天趕集` }] : []; });
{ const D0 = exitDesc; exitDesc = function (e) { const t = yxxFairAt(e.to); return D0.apply(this, arguments) + (t ? `${townName(t)}今天趕集，晚上七點散。\n` : ''); }; }
// 路牌：牌上寫到的鎮，或牌子邊那個路口通到的鎮
{ const IO0 = interactObj; interactObj = function (x, y) {
  const k = K(x, y), T = OB[k] === O.SIGN ? SIGNS : OB[k] === O.ZD_BOARD ? ZD_BOARD_T : null, s0 = T && T[k]; if (!s0) return IO0.apply(this, arguments);
  const near = (MAPS[mapId()].exits || []).filter(e => mdist(e, { x, y }) <= 10).map(e => yxxFairAt(e.to)), L = yxxFairs().filter(t => s0.includes(townName(t)) || near.includes(t)); if (!L.length) return IO0.apply(this, arguments);
  T[k] = `${s0}\n\n牌子上插了面小旗：${L.map(townName).join('、')}今天趕集。`; try { return IO0.apply(this, arguments); } finally { T[k] = s0; }
}; }
// 目的地那一格空著的那行：那個鎮今天趕集；渡口自己不是鎮的，看上岸後路口通到的鎮
const yxxFairBy = (m) => yxxFairAt(m) || (MAPS[m].exits || []).map(e => yxxFairAt(e.to)).find(Boolean) || '';
function yxxCells(stops) {
  if (!PANEL || !yxxFairs().length) return; const R0 = PANEL.render;
  PANEL.render = function () { const r = R0.call(this); r.body = r.body.replace(/(data-arg="(\w+)"(?:(?!<\/button>).)*)<em><\/em>/gs, (all, a, s) => { const m = stops[s] && stops[s].map, t = m && yxxFairBy(m); return t ? `${a}<em style="color:var(--accent)">${townName(t)}趕集</em>` : all; }); return r; };
  renderPanel();
}
{ const F0 = ferryMenu; ferryMenu = function (from) { const r = F0.apply(this, arguments); if (!FERRY_STOPS[from].shut) yxxCells(FERRY_STOPS); return r; }; }
{ const C0 = coachMenu; coachMenu = function () { const r = C0.apply(this, arguments); yxxCells(COACH_STOPS); return r; }; }

/* ===================== 七、過節的路邊小攤（第 5 條） ===================== */
// 圖: [哪個節, 攤子的樣子（現成的節攤）, 名字, 說明, 賣的 [東西, 幾兩], 人的話, 長相, 族]
const YXX_ST = {
  danhu: ['bsx_lnf', 11, '長夜火湯攤', '雪地裡一口熱鍋，給趕去烤火的人暖身子。', [['bsx_tang', 1], ['dh_jiu', 6]], ['「夜長，喝一碗再走。」', '「火堆在邊春村，看著亮光走。」'], { head: 'furcap', hat: '#8a6a4a', body: 'furcoat', cloth: '#7a5a42' }, 'kuafu'],
  hanyuan: ['bsx_lnl', 12, '冰燈湯攤', '湯鍋旁邊擺著鯨脂，給你點自己的冰燈。', [['bsx_tang', 1], ['hyn_fat', 8]], ['「鯨脂耐燒，一塊點到天亮。」', '「冰燈要自己點，才算過了夜。」'], { head: 'furcap', hat: '#5a7a8a', body: 'furcoat', cloth: '#4a6a7a' }, 'kuafu'],
  qingqiu: ['nsa_huj', 15, '喜事小攤', '紅布底下是喜糖和狐面，戴上才好混進隊伍裡。', [['nsa_candy', 3], ['nsa_mask', 12]], ['「戴上面具，誰是狐誰是人？」', '「喜糖拿一顆，沾沾喜氣。」'], { head: 'bun', skin: 1, body: 'dress', cloth: '#c2503a' }, 'fox'],
  yanzhou: ['nsa_zhuhuo', 16, '祝火小攤', '烤得焦香的祝火餅，旁邊一把一把的火紋香。', [['nsa_zhcake', 4], ['nsa_fxiang', 8]], ['「餅要趁燙，香要趁旺。」', '「今天誰家的火都不准滅。」'], { head: 'short', hair: '#b8482a', body: 'vest', cloth: '#8a4a2a' }, 'yanhuo'],
  ganyuan: ['nsa_sheri', 17, '日餅挑子', '一挑圓圓的日餅，扁擔頭插著紙紮的日頭。', [['nsa_suncake', 4], ['nsa_papersun', 15]], ['「買個紙日，射下來算你準。」', '「餅是圓的，一口咬掉一個日頭。」'], { head: 'band', hat: '#d8a83c', body: 'short', cloth: '#a8763a' }],
  miaoqun: ['dsx_lunzhi', 10, '祭餅挑子', '挑去廟裡的祭餅，路上也零賣。', [['ds_cake', 3], ['incense', 2]], ['「今年輪到哪一尊，香就往哪一尊上。」', '「供過的餅才甜。」'], { head: 'kerchief', hat: '#6a7a4a', body: 'apron', cloth: '#5a6a5a' }, 'maomin'],
  fusang: ['dsx_wanshen', 21, '香燭挑子', '給上坡拜神的人備的平安符和祭餅。', [['fsg_fu', 15], ['ds_cake', 3]], ['「萬神堂裡擠，先在這備齊了。」', '「一尊一尊拜，要拜三天。」'], { head: 'kerchief', hat: '#a8483a', body: 'dress', cloth: '#6a5a7a' }, 'maomin'],
  zhaoyao: ['nsb_kaiy', 22, '蝦餅挑子', '剛起鍋的蝦餅，給上船的人帶著。', [['nsb_xiabing', 2], ['zn_candy', 2]], ['「出海前吃一片，網網有魚。」', '「糖是給海娘娘的，你也可以吃。」'], { head: 'douli', hat: '#a8885a', skin: 3, body: 'short', cloth: '#4a7a9a' }],
  zhennan: ['nsb_dengh', 20, '湯圓挑子', '一頭是湯圓，一頭是花燈，都等著天黑。', [['nsb_yuanxiao', 2], ['nsb_huadeng', 3]], ['「提盞燈進城，才像過節。」', '「湯圓吃雙數。」'], { head: 'cap', hat: '#c2402e', skin: 3, body: 'vest', cloth: '#a8603a' }],
  kunlun: ['klx_wusan', 30, '河燈小攤', '一疊紙河燈，旁邊一籃沙棠果。', [['klx_lamp', 6], ['klx_shatang', 3]], ['「霧一散就放燈，順水走得遠。」', '「一年就這天看得清山頂。」'], { head: 'hood', body: 'cloak', cloth: '#5a6a8a' }],
  sanwei: ['klx_saiya', 32, '鴉食小攤', '一袋一袋的鴉食，幾隻烏鴉在旁邊盯著。', [['klx_food', 3], ['sw3_cake', 6]], ['「餵飽了才飛得高。」', '「別把手伸太近，牠認食不認人。」'], { head: 'hood', body: 'cloak', cloth: '#4a4658' }, 'yumin'],
  heishui: ['hwx_lamp', 30, '河燈挑子', '一挑折好的河燈，天黑了拿去碼頭放。', [['fs_hedeng', 2], ['hs2_dried', 5]], ['「燈放出去就別回頭看。」', '「一人一盞，多的替遠處的人放。」'], { head: 'douli', hat: '#6a6a5a', body: 'robe', cloth: '#3a5a6a' }, 'yumin'],
  qigong: ['hwx_feiche', 10, '看賽小攤', '海藻餅堆得老高，看飛車的人邊走邊吃。', [['qg_cake', 4], ['hwx_orange', 2]], ['「今年那輛紅的，輪子是我磨的。」', '「抬頭看，別只顧著吃。」'], { head: 'band', hat: '#8a6a3a', body: 'leather', cloth: '#6a5a4a' }, 'qigong'],
  sanshen: ['hwx_same', 15, '同面小攤', '白面具一張一張排著，今天人人戴同一張臉。', [['hwx_mask', 12], ['ss3_congee', 2]], ['「戴上，今天沒有你我。」', '「白粥白面，一年一回。」'], { head: 'hood', body: 'robe', cloth: '#d8d4cc' }]
};
// 不列舉：dyn2.js 照天抽地點、風物頁數種類時都看不到，只有節期裡由這裡擺
for (const m in YXX_ST) {
  const [, v, n, t, G, lines, look, race] = YXX_ST[m], k = 'yxx_' + m, D = { r: YB_REG[m], n, now: 1, m: [m], o: [[0, 0, 'FL_STALL', v]], t, npc: { n: '擺節攤的', role: n, at: [1, 0], look, lines, race },
    opts: G.map(([id, p]) => ({ l: '買' + ITEMS[id].n, s: ITEMS[id].n.slice(-2), ic: ITEMS[id].ic, gold: p, get: [[id, 1]], max: 3, who: 1, say: '過節好！', t: `你買了一份${ITEMS[id].n}。` })) };
  Object.defineProperty(YB_KIND, k, { value: D, enumerable: false }); ybDef('yb_' + k, D.npc);
}
function yxxStalls() {
  if (!ybHere()) return; const X = ybS();
  for (const s of X.s.filter(s => /^yxx_/.test(s.k) && flDayOf(FLX[YXX_ST[s.m][0]], S.t) < 0 && !(s.m === CUR_MAP && HEAD && HEAD.e && HEAD.e.id === 'yb' + s.id))) ybDrop(s, day() - YBN.cool);
  const m = CUR_MAP, k = 'yxx_' + m; if (!YXX_ST[m] || flDayOf(FLX[YXX_ST[m][0]], S.t) < 0 || X.s.some(s => s.k === k)) return;
  const f = ybFree(m, k, day(), P); if (f.length) ybPut(k, m, f[Math.floor(wr('yxxst:' + m, day(), 0) * f.length)]);
}
{ const T0 = ybTick; ybTick = function () { if (yxxLive()) yxxStalls(); T0(); }; }
{ const D = ODEF[O.FL_STALL], u0 = D.use, h0 = D.hint, mine = (k) => YB_OBJS && ybHere() && YB_OBJS[k]; D.use = function (x, y) { return mine(K(x, y)) ? ybUse(x, y) : u0.apply(this, arguments); }; D.hint = function (k) { return mine(k) ? ybHint(k) : h0.apply(this, arguments); }; }

/* ===================== 八、在自己那族的地方過節（第 6 條） ===================== */
// 節: [族, 按鈕, 幾分鐘, 做完那句, 他說的]；找同族的大人，一天一回
const YXX_RF = {
  nsa_huj: ['fox', '照狐民的規矩送親', 30, '你們把尾巴梳蓬了，一人叼一盞小燈，跟在轎子後頭走了一段。外人只看見一排藍火。', '小時候就這樣走，路都不用看。'],
  bsx_lnf: ['kuafu', '跟族人比踏火步', 30, '你跟幾個夸父圍著火堆踏步，一步一喊，雪從棚頂上震下來。渾身都熱了。', '祖上追太陽，我們守火，一樣的。'],
  bsx_lnl: ['kuafu', '跟族人抬大冰燈', 30, '那座大冰燈要六個人抬，你們兩個就抬起來了。放穩時，火光映了滿臉。', '好力氣！是我們家的人。'],
  nsa_zhuhuo: ['yanhuo', '跟族人含火祝火', 30, '你們含一口酒對著火盆一噴，火苗竄得老高。外族的人往後退，你們笑成一團。', '火認得自己人，不燒我們。'],
  hwx_lamp: ['yumin', '跟族人從高處放燈', 30, '你們爬上船篷，張開翅膀順著風把河燈送出去。燈輕輕落在水上，一點聲音也沒有。', '老家看不見了，燈看得見。'],
  hwx_feiche: ['qigong', '跟族人調車軸', 30, '你們三個人圍著一輛飛車，你聽軸、他看縫、另一個上油。起飛時一點雜音都沒有。', '這一下磨得漂亮！老手藝。'],
  dsx_lunzhi: ['maomin', '照毛民的規矩獻蕈', 30, '你們把頭一朵香蕈擺在石階上，不進廟門，對著山拜了三拜。', '山先吃，神再吃，人最後。'],
  dsx_wanshen: ['maomin', '跟族人掛苔繩', 30, '你們把編好的青苔繩掛上老樹，一尊神一個結，掛了長長一串。', '數清楚了，漏一個結，祂要來問的。'],
  kaicheng: ['baimin', '跟族人先餵秤台的騾', 30, '開秤前，你們先抓一把鹽給馱鹽的騾子舔。牠們甩甩耳朵，這才肯上秤台。', '牠們馱了一年，頭一口該牠們嚐。'],
  qiyu: ['baimin', '跟族人學獸喚雨', 30, '你們對著乾河溝學蛙叫、學鶴叫。叫到第三遍，遠遠地真有蛙應了一聲。', '獸比人早曉得雨。聽，牠們說快了。']
};
const yxxRf = () => Object.keys(YXX_RF).find(id => xiIs(YXX_RF[id][0]) && FLX[id].map === mapId() && flOn(id)) || '';
HB.yxx_rf = ['fs_hedeng', '過節'];
{ const T0 = talkOpts; talkOpts = function (e, sub, atk) {
  const o = T0(e, sub, atk), id = !sub && e.k === 'npc' && e.st !== 's' && tyAdult(e) && raceOf(e) === P.race && yxxRf(); if (!id) return o;
  const i = o.findIndex(x => x.act === 'gift' || x.act === 'crime'), did = flDid('yxx_rf'); o.splice(i < 0 ? o.length : i, 0, { act: 'yxx_rf', label: YXX_RF[id][1], extra: did ? '今天過了' : '半小時', dis: did }); return o;
}; }
function yxxRfDo(e) {
  const id = yxxRf(); if (!id || flDid('yxx_rf')) return; const [, label, mins, t, say1] = YXX_RF[id]; headClose();
  actRing(mins, label, () => { if (!passTime(mins, {})) return; flMark('yxx_rf'); P.fat = Math.max(0, (P.fat || 0) - 15); e.aff = Math.min(100, (e.aff || 0) + 5); log(t, 'good'); say(e, `「${say1}」`); UI.refresh(); });
}
{ const I0 = interactPanel; interactPanel = function (e) { I0.apply(this, arguments); if (HEAD && HEAD.e === e && HEAD.on) HEAD.on.yxx_rf = function () { yxxRfDo(e); }; }; }

/* ===================== 九、寵物的吃食（第 7 條） ===================== */
const YXX_PET = { r_yxx_rou: 4, r_yxx_yu: 4, r_yxx_cai: 3 }, YXX_PXP = 2;   // 貓狗攤賣幾兩；吃了親密多幾點（平常一餐 1 點）
{ const have = (L) => L.filter(id => ITEMS[id] && CK.peng.mats[id]), meat = Object.keys(CK.peng.mats).filter(id => ITEMS[id] && ITEMS[id].t !== 'food' && /肉$/.test(ITEMS[id].n)), fish = Object.keys(CK.peng.mats).filter(id => ITEMS[id] && ITEMS[id].t !== 'food' && !meat.includes(id) && /魚|鱔|鯉|梭|鱗|石斑|鱧/.test(ITEMS[id].n)), rice = have(['millet', 'zd_mi', 'xsb_mai', 'corn']);
  const it = (w, eat) => ({ sat: 12, v: 3, desc: `給寵物的飯：${w}。沒放鹽，人吃淡得很。${eat}吃了，親密漲得比較快。` }), R = (A) => ({ main: null, min: 0, method: 'zhu', mats: {}, anyOf: [A, rice], yield: 3, src: CK_SELF });
  ckDish(['r_yxx_rou', '寵物肉飯', '肉', R(meat), it('當地的肉切碎，拌煮軟的穀子', '貓、狗、吃葷的')]);
  ckDish(['r_yxx_yu', '寵物魚飯', '魚', R(fish), it('魚去了刺，拌煮軟的穀子', '貓、狗、吃葷的')]);
  ckDish(['r_yxx_cai', '寵物菜飯', '菜', R(have(['cabbage', 'radish', 'ye_cai', 'dsx_jiao'])), it('菜葉切碎，拌煮軟的穀子', '狗和吃素的')]); }
{ const F0 = pwFood; pwFood = function (e) { return P.inv.find(it => YXX_PET[it.id] && pwEats(e.kind, it.id)) || F0(e); }; }
{ const F0 = pwFeed; pwFeed = function (e) {
  const it = pwFood(e), id = it && YXX_PET[it.id] && e.ps !== 'stray' ? it.id : '', n = id && countItem(id), r = F0.apply(this, arguments);
  if (id && countItem(id) < n) { log(`${e.n}把碗底都舔乾淨了。`, 'good'); pwXp(e, YXX_PXP); } return r;
}; }
{ const S0 = pwShop; pwShop = function (m) {
  S0.apply(this, arguments); if (!PANEL || !PANEL.on || !PANEL.on.xm_buy) return; const R0 = PANEL.render;
  PANEL.render = function () { const r = R0.call(this); r.body += `<div class="acts">${Object.keys(YXX_PET).map(id => optHTML({ act: 'yxx_pf', arg: id, label: '買' + ITEMS[id].n.slice(2), extra: P.gold < YXX_PET[id] ? '銀兩不夠' : `${YXX_PET[id]} 兩`, dis: P.gold < YXX_PET[id] })).join('')}</div>`; return r; };
  PANEL.on.yxx_pf = function (id) { if (P.gold < YXX_PET[id]) return; P.gold -= YXX_PET[id]; addItem(id, 1); log(`你買了一份${ITEMS[id].n}。對著寵物按 F 餵牠。`, 'good'); UI.refresh(); renderPanel(); }; renderPanel();
}; }
// 圖示：矮木碗，碗邊刻根骨頭；上頭堆的不一樣
{ const TOP = {
    yxx_rou: ['......oooo......', '....oomMmmoo....', '...omMmmwmMmo...', '..omwwMmmwwMmo..'],
    yxx_yu: ['..oo.....oo.....', '.osso.oooSSoo...', '.oSssosswSssbo..', '..osSwwsSSswwoo.'],
    yxx_cai: ['.....oo..oo.....', '...oogGoogLoo...', '..ogLGwgGwLGgo..', '..oGgwwLgwwgGo..'] }, BOWL = ['.oooooooooooooo.', '.oKkkkkkkkkkkKo.', '.oKKwKKKKKwKKko.', '..oKwwwwwwwwKo..', '..oKwKKKKKwKko..', '...oKKKKKKKko...', '....oooooooo....'];
  const PAL = { o: '#0d0c0a', m: '#a04a30', M: '#d07a50', w: '#f4e8c8', s: '#8fa8b8', S: '#d0e0e8', b: '#1a1a22', g: '#4a8a3a', G: '#7ab858', L: '#b8d870', K: '#a8703c', k: '#d8a060' };
  const S8 = { yxx_rou: 'mM', yxx_yu: 'sS', yxx_cai: 'gG' }, E = '................';
  for (const k in TOP) { const a = [E, E, E].concat(TOP[k], BOWL, [E, E]), [p, q] = S8[k]; ICON_FIX['r_' + k] = () => fixPX(a, PAL);
    ICONS[k] = [['........', '..oooo..', `.o${p}${q}${p}${q}o.`, `o${q}w${p}${q}w${p}o`, 'okkkkkko', 'oKKKKKKo', '.oKKKKo.', '..oooo..'], PAL]; } }
