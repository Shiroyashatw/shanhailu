'use strict';
/* 第 40 批 V2-0D 零碎補完：勢力面板「天下」每一家前面畫它的徽、黑水總壇裡掛黑水盟的建築件、
 * 白虎軍巡邊三根界樁與秋操下場、火山悶響與炎祝「火山異動」併一件、鬼市搖錢匣走共用押注面板。各條的檢查在 tests/fix40.js。 */

/* ---------- 1. 勢力面板「天下」：每一列前面畫徽（FDS_SET 有的照它；沒有的用勢力卡的圖示；都沒有就只有立場的圓點） ---------- */
const BW_EMB = new Map();
function bwEmbURL(id) {
  if (BW_EMB.has(id)) return BW_EMB.get(id);
  const u = FDS_SET[id] ? fdsEmb(id, 16).toDataURL() : FAC[id] && FAC[id].ic && FAC[id].ic !== 'ui_rep' ? icoURL(FAC[id].ic) : '';
  BW_EMB.set(id, u); return u;
}
document.head.insertAdjacentHTML('beforeend', `<style>
.fac .frow .fsl { width: 16px; height: 16px; flex: none; display: inline-flex; align-items: center; justify-content: center; }
.fac .frow .fsl img { width: 16px; height: 16px; image-rendering: pixelated; border-bottom: 2px solid var(--st); box-sizing: content-box; }
.fac .frow.un .fsl img { filter: grayscale(1) brightness(.7); }
.fac .fst { padding: 0; border: 0; }   /* 釣魚的 .fst（fish.js）有內距與左框，把立場的圓點撐成一顆膠囊 */
</style>`);
// 有徽的：徽佔立場圓點的位子（底下一道立場色）；沒有的：圓點留在同一格裡，名字照樣對齊
{ const W0 = facTabWorld; facTabWorld = function (sel) {
  return W0.apply(this, arguments).replace(/data-arg="(\w+)"><span class="fst" style="background:([^"]*)"><\/span>/g, (m, id, col) => {
    const u = bwEmbURL(id);
    return `data-arg="${id}"><span class="fsl">${u ? `<img src="${u}" alt="" style="--st:${col}">` : `<span class="fst" style="background:${col}"></span>`}</span>`;
  });
}; }

/* ---------- 2. 黑水總壇：前廳（屏門前）與跳板口各掛一組黑水盟的建築件 ---------- */
// 往旁邊的正向：朝南的門往西。屏門、跳板都是兩格寬（x 28、29），旁邊一律跳過 29、30 兩欄
facDressAdd({ fac: 'heishui', map: 'hstan', door: [28, 32], face: 's', tag: 'bw_hall',
  slots: { post: [[1, -6], [1, -5]], flag: [[1, 3], [1, 4], [1, 5]], mark: [[1, 5], [2, 5], [5, 5]], lamp: [[1, -5], [2, -6], [5, -6]], mark2: [[5, -6], [2, -5], [2, -6]] } });
facDressAdd({ fac: 'heishui', map: 'hstan', door: [28, 24], face: 's', tag: 'bw_dock',
  slots: { post: [[1, 2], [1, 3]], flag: [[1, -3], [1, -4]], mark: [[1, 4], [1, 5]], lamp: [[1, -5], [1, -6]], mark2: [[2, -4], [2, -5]] } });

/* ---------- 3a. 白虎軍巡邊：三根界樁一趟查完（順序隨你），每根一成五碰到事 ---------- */
// 樁：北郊最遠、枯柳村外（原有的兩根）、西邊官道口（新加）。樣板在 fach_xishan.js 的 w_patrol（gen 給 ss 三根），這裡管記號、撞樁、碰到的事
const BW_STAKES = [['xibei', 104, 24, '北郊最遠的界樁'], ['xibei', 86, 58, '枯柳村外的界樁'], ['xibei', 30, 24, '西邊官道口的界樁']];
const BW_EV_P = 0.15;
const bwSs = (q) => (q && q.t && q.t.ss) || null;
// 記號只認 q.t.at：每次都把它指回第一根還沒查的（存讀檔以後 at 跟 ss 是兩份物件）
function bwAim(q, s) { const L = bwSs(q); if (!L) return; q.t.at = s || L.find(x => !x.done) || L[L.length - 1]; q.prog = L.filter(x => x.done).length; }
const bwStakeAt = (x, y) => { for (const q of fqAll()) { const L = bwSs(q); const s = L && !q.ok && L.find(a => !a.done && a.m === CUR_MAP && a.fix && a.x === x && a.y === y); if (s) return [q, s]; } return null; };
{ const M0 = fqMarks; fqMarks = function () {
  for (const q of fqAll()) if (bwSs(q)) bwAim(q);
  const out = M0.apply(this, arguments);
  for (const q of fqAll()) { const L = bwSs(q); if (!L || q.ok) continue; for (const a of L) if (!a.done && a !== q.t.at && a.m === CUR_MAP) { const p = fqSpot(a); if (p) out.push([p[0], p[1], O.FQ_MARK, FQ_MARK_V[q.t.mk || 'stake'] || 0]); } }
  return out;
}; }
{ const D = ODEF[O.FQ_MARK], U0 = D.use, H0 = D.hint;
  D.use = function (x, y) { const h = bwStakeAt(x, y); if (h) bwAim(h[0], h[1]); return U0.apply(this, arguments); };
  D.hint = function (k, x, y) { const h = bwStakeAt(x, y); if (h) bwAim(h[0], h[1]); const r = H0.apply(this, arguments); if (h && r) r.st += `・${FQ_T[h[0].fq].ptn || '界樁'} ${h[0].prog}／${bwSs(h[0]).length}`; return r; };
}
// 碰到的事：一兩句、一個小選擇；後果是多一點賞錢（q.t.bonus，交差時一起給）或白虎軍聲望
const BW_EVS = {
  pull: { t: '這根樁讓人拔了，扔在路邊的溝裡，樁頭還沾著新泥。', o: [['扶正埋好・30 分鐘・賞錢 +4', (q) => bwBusy(30, '扶樁', () => { q.t.bonus = (q.t.bonus || 0) + 4; log('你把界樁扶正、踩實了土。交差時多 4 兩。', 'good'); })],
    ['記下來，回去報', (q) => { q.t.bonus = (q.t.bonus || 0) + 1; log('你在冊子上記了一筆：某處界樁被拔。交差時多 1 兩。'); }]] },
  track: { t: '樁邊的泥地上一串新腳印，往北去了，步子很重，像是挑著擔。', o: [['跟一小段・30 分鐘・白虎軍聲望 +1', (q) => bwBusy(30, '跟腳印', () => { fqRepAdd('warlord', 1, '巡邊跟了一段腳印'); gainProf('tan', 2); log('腳印在一道土坎後斷了，地上丟著一個空鹽袋——私鹽販子。你記下了地方。', 'good'); })],
    ['不跟了', () => log('你在樁上刻了一道記號，接著往下查。')]] },
  fire: { t: '三個流民圍著樁邊一小堆火取暖，看見你的腰牌，都站了起來。', o: [['趕他們走・白虎軍聲望 +1', () => { fqRepAdd('warlord', 1, '巡邊趕走流民'); log('流民收起破鍋，往南邊去了。'); }],
    ['讓他們烤完・賞錢 +2', (q) => { q.t.bonus = (q.t.bonus || 0) + 2; log('「謝了，軍爺。」走之前，一個老流民跟你說了前兩天看見的一隊馬。你記下了，交差時多 2 兩。', 'good'); }]] }
};
const bwBusy = (mins, label, fn) => actRing(mins, label, () => { if (!passTime(mins, { fat: 1 })) return log('被打斷了。', 'bad'); fn(); UI.refresh(); });
function bwPatrolUse(q) {
  const s = q.t.at; if (!s || s.done) return;
  actRing(30, '查界樁', () => {
    if (!passTime(30, { fat: 1 })) return log('被打斷了，這根樁沒查完。', 'bad');
    s.done = 1; gainProf('tan', 2); bwAim(q); const left = bwSs(q).filter(a => !a.done).length;
    UI.float(P.x, P.y, `界樁 ${q.prog}／${bwSs(q).length}`, '#e8ecf2');
    const k = window.BW_EV !== undefined ? window.BW_EV : rnd() < BW_EV_P ? pick(Object.keys(BW_EVS)) : null;
    if (left) log(`${s.n}查過了。還有 ${left} 根：${bwSs(q).filter(a => !a.done).map(a => a.n).join('、')}。`, 'sys');
    else fqDone(q, FQ_T[q.fq].doneLine);
    if (k && BW_EVS[k]) { const E = BW_EVS[k]; ACT_AT = [s.x, s.y]; UI.choice(s.n, E.t, E.o.map(([l, f]) => [l, () => f(q)])); ACT_AT = null; }
    UI.refresh();
  });
}

/* ---------- 3b. 白虎軍秋操：下場就在白灰圈裡真的打（借鍛劍大會比武那一套：tnFightStart 的 chal） ---------- */
const BW_RING = TN_LAY.shan.ring, BW_RR = 3;   // 跟山會比武同一個圈（避開木人、箭靶、點將台）
const bwQiuBusy = () => { const c = tnNow(); return !!c && !c.over && !!tnStage(c) && (c.tier === 'shan' || c.tier === 'world'); };   // 大會用著校場
const bwStr = () => clamp(Math.ceil((P.lvl || 1) / 2), 1, 5);
let BW_OBJ = [], BW_F = null;
function bwRingPut(on) {
  for (const [k, o] of BW_OBJ) if (OB[k] === o) { OB[k] = 0; delete OVAR[k]; } BW_OBJ = [];
  if (!on || CUR_MAP !== 'zhenxi') return;
  const [rx, ry] = BW_RING; for (let y = ry - 4; y <= ry + 4; y++) for (let x = rx - 4; x <= rx + 4; x++) { const d = Math.hypot(x - rx, y - ry), k = K(x, y); if (d >= BW_RR - .5 && d < BW_RR + .6 && !OB[k]) { OB[k] = O.TRING; OVAR[k] = (x - rx + 4) * 9 + (y - ry + 4); BW_OBJ.push([k, O.TRING]); } }
}
const bwFightOf = () => { const f = S && S.tourn && S.tourn.chalF; return f && f.bw ? f : null; };
// 圈裡站著的人先退到圈外看
function bwClear(on) {
  const [rx, ry] = BW_RING, used = new Set(), spots = [];
  if (on) for (let y = ry - 5; y <= ry + 5; y++) for (let x = rx - 6; x <= rx + 6; x++) { const d = Math.hypot(x - rx, y - ry); if (d >= 3.6 && d <= 4.7 && passable(x, y) && !OB[K(x, y)]) spots.push([x, y]); }
  for (const e of S.ents) { if (e.k !== 'npc' || e.dead) continue; const d = Math.hypot(e.x - rx, e.y - ry);
    if (on && d <= 7) { let at = [e.x, e.y]; if (d <= BW_RR + .5) { const sp = spots.find(([x, y]) => !used.has(K(x, y)) && !entAt(x, y)); if (sp) at = sp; } used.add(K(at[0], at[1])); e.bwHold = at; e.tnFan = 1; }
    else if (!on && e.bwHold) { delete e.bwHold; e.tnFan = 0; }
  }
}
{ const f0 = npcTurn; npcTurn = function (e) { if (e.bwHold && bwFightOf()) { if (e.x !== e.bwHold[0] || e.y !== e.bwHold[1]) stepTo(e, e.bwHold[0], e.bwHold[1], 4000); else e.fx = e.x < BW_RING[0] ? 1 : -1; return; } return f0(e); }; }
function bwQiuStart(ev) {
  if (bwQiuBusy()) return '「大會借了校場，今天不操。」';
  if (tnFight()) return '「你手上還有一場沒打完。」';
  const s = bwStr();
  tnFightStart('chal', s, '營裡的好手', XJ_ELK.bh, BW_RING, [BW_RING[0] + 2, BW_RING[1]]);
  const f = S.tourn.chalF; f.bw = ev.id; f.s = s; ev.st.bwF = 1;
  bwRingPut(true); bwClear(true);
  log(`伍長用槍桿在地上畫了一個白灰圈：「走進圈就開打。生命掉到兩成判輸，出圈算認輸。」（對手：營裡的好手，強度 ${'★'.repeat(s)}）`, 'sys');
  feSync(); return '「好！進圈！」';
}
{ const f0 = tnFightDone; tnFightDone = function (won) { const f = tnFight(); BW_F = f && f.bw ? f : null; return f0.apply(this, arguments); }; }
{ const f0 = tnChalDone; tnChalDone = function (won) { if (!BW_F) return f0.apply(this, arguments); const f = BW_F; BW_F = null; return bwQiuDone(f, won); }; }
function bwQiuDone(f, won) {
  bwRingPut(false); bwClear(false);
  const ev = feOn().find(x => x.id === f.bw); if (ev) { ev.st.bwF = 0; ev.st.did = 1; ev.res = won ? 'win' : 'lose'; }
  if (won) { P.gold += 20; fqRepAdd('warlord', 3, '秋操下場贏了'); log('營裡的好手撐不住，單膝跪地。伍長賞了 20 兩：「好身手！」（白虎軍聲望 +3）', 'good'); }
  else { fqRepAdd('warlord', 1, '秋操下場'); log('你輸了這一場。伍長拍拍你：「敢下場就是好漢。」（白虎軍聲望 +1）', 'bad'); }
  if (ev) feSync(); save();
}
// 等了一小時沒進圈、離開鎮西：算棄權
{ const f0 = mapTick; mapTick = function (o) { f0(o); const f = bwFightOf(); if (f && !f.on && S.t - f.t0 > 60) { log('伍長等了 1 小時不見你進圈：「不打就算了。」', 'bad'); tnFightDone(false); } }; }
{ const f0 = gotoMap; gotoMap = function () { if (bwFightOf()) tnFightDone(false); return f0.apply(this, arguments); }; }
{ const f0 = loadState; loadState = function () { const r = f0.apply(this, arguments); if (r && bwFightOf()) { S.tourn.chalF = null; S.ents = S.ents.filter(e => !e.tnMe); } BW_OBJ = []; return r; }; }

/* ---------- 4. 火山：地區事件「火山悶響」在或剛過三天內，不起炎祝的「火山異動」；悶響那幾天炎祝的差事牌上多一件「送祝火上山口」 ---------- */
const bwVolcNear = (d) => { for (let i = -3; i <= FE.fe_nk_volcano.days; i++) { const e = revtAt('nanshan', d + i); if (e && e.id === 'nsa_volc') return true; } return false; };
{ const D = FE.fe_nk_volcano, ok0 = D.ok; D.ok = (d, m) => !bwVolcNear(d) && (!ok0 || ok0(d, m)); }
fqTpl('bw_fire', { f: 'yanzhu', n: '送祝火上山口', kind: 'at', mk: 'stake', w: 0, pay: 12, rep: 3, days: 1, act: '送祝火上山口', hrs: 3, prof: 'dun',
  say: '「山在叫。祝火要送上山口，倒進石龕裡鎮山。路上灰重，捂著嘴走。」', note: '到祝融山口的記號那裡，3 小時。做完了這一回悶響安山 +2。',
  ok: () => false, extra: 1,   // 不進平常的抽籤：悶響那幾天另外加在牌上（下面包 fqOffers）；extra：tests/facq.js 不要求它三十天內上過牌
  gen: () => ({ at: { m: 'yanzhou', x: 63, y: 42, n: '祝融山口' }, title: '送祝火上山口' }),
  use(q) { actRing(180, '送祝火上山口', () => {
    if (!passTime(180, { fat: 4 })) return log('被打斷了，祝火沒送到。', 'bad');
    const r = nsaVoRec(); if (r) nsaVoPt(2, '你捧著祝火爬上山口，把火倒進石龕。地底的悶響低了一些');
    else log('你捧著祝火爬上山口，把火倒進石龕。');
    fqDone(q, '祝火送上山口了。回祝火大殿前的差事牌交差。');
  }); },
  doneLine: '祝火送上山口了。回祝火大殿前的差事牌交差。' });
{ const O0 = fqOffers; fqOffers = function (f) {
  const L = O0.apply(this, arguments);
  if (f === 'yanzhu' && typeof nsaVo === 'function' && nsaVo() && !L.some(o => o.id === 'bw_fire')) L.push({ k: 'bw_fire:' + fqS().d, id: 'bw_fire', t: FQ_T.bw_fire.gen() });
  return L;
}; }

/* ---------- 7. 勢力事件的擺設：要擺的那格有人路過（官道鬼市口晚上人來人往），先請他挪開再擺 ---------- */
{ const F0 = feSync; feSync = function () {
  const ev = S && feAt(CUR_MAP), D = ev && FE[ev.key];
  if (D) {
    const [ax, ay] = D.at[ev.m], L = (typeof D.props === 'function' ? D.props(ev) : D.props).filter(Boolean).map(([dx, dy]) => K(ax + dx, ay + dy)), cell = new Set(L);
    for (const e of S.ents) if (!e.dead && e !== P && cell.has(K(e.x, e.y)) && !OB[K(e.x, e.y)]) {
      let to = null; for (let r = 1; r <= 4 && !to; r++) for (let dy = -r; dy <= r && !to; dy++) for (let dx = -r; dx <= r && !to; dx++) { const x = e.x + dx, y = e.y + dy; if (Math.abs(dx) + Math.abs(dy) === r && inb(x, y) && passable(x, y) && !cell.has(K(x, y)) && !entAt(x, y) && !(P.x === x && P.y === y)) to = [x, y]; }
      if (to) { e.x = to[0]; e.y = to[1]; }
    }
  }
  return F0.apply(this, arguments);
}; }
