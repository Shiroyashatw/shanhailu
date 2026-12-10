'use strict';
/* V2-YB 指路：出了新手村以後，跟教學一樣用黃箭頭指「現在該去的那一個地方」（畫法是 tut.js 的 wayPoint、wayDot，兩邊共用）。
 * 一次只指一個：地圖上標著的目的地（點「眼下」、消息頁、醒來面板標的 S.guide.tgt）＞「眼下」第一條有去處的＞手上最近接的那件委託（私人委託找交代的人，榜上的回榜、去討伐的地方）。
 * 目標是人（go.who，guide.js gdWhere）時跟著他現在站的地方；在別張圖就指往那張圖的出口（gdMapAt）。
 * 在畫面裡：目標上方跳動的箭頭；不在：玩家身邊指過去。小地圖：目的地本來就有黃框（guide.js），其餘的畫一個黃點。
 * 不畫：教學中（tut.js 自己畫）、引導不是「全開」（說明的「引導」頁，跟「眼下」同一個開關）、測試（feelTest）、開著面板、附近有敵人、人已經在那棟屋裡／那個地點邊上。 */
const wfQuest = () => activeQuests().filter(q => !q.site).sort((a, b) => (b.taken || 0) - (a.taken || 0))[0] || null;
// 現在要指的去處（go），沒有回 null；畫面每一格都問，同一回合、同一個目的地只算一次
let WF_C = null;
function wfGo() {
  const g = gX(), k = [S, S.t, S.turn, g.tgt];
  if (WF_C && k.every((v, i) => v === WF_C[0][i])) return WF_C[1];
  return (WF_C = [k, wfGo0()])[1];
}
function wfGo0() {
  const g = gX();
  if (g.tgt) return g.tgt.go;
  const n = gdNow().find(x => x.go && gdWhere(x.go)); if (n) return n.go;
  const q = wfQuest(); if (!q) return null;
  if (q.giver && DEF[q.giver] && feelReady(q)) return { who: q.giver };
  return feelReady(q) ? { b: Q_BOARD[qTown(q)] || 'hy_board' } : gdQuestGo(q);
}
// 這張圖上要標的那一點：{ x, y, lift, e }；不用標回 null
function wfAt() {
  if (!gdLive() || gdOpt() !== 0 || !feelTest() || PANEL || S.arrest || (S.tut && mapId() === 'xikou') || dangerNear()) return null;
  const go = wfGo(), w = go && gdWhere(go); if (!w) return null;
  if (w.m !== mapId()) { const a = gdMapAt(go); return a ? { x: a[0], y: a[1] } : null; }
  if ((w.b && gdIn(w.b)) || (w.a && mdist(P, w) <= 5)) return null;
  return { x: w.x, y: w.y, lift: w.e ? 6 : 0, e: w.e };
}
{ const ds0 = drawSparks; drawSparks = function (now, dn) {
  ds0(now, dn); if (!S || !P) return;
  const t = wfAt(); if (!t) return;
  if (t.e) { const p = rpos(t.e, now); wayPoint(now, p[0], p[1], t.lift); } else wayPoint(now, t.x, t.y, 0);   // 人走動時箭頭跟著補間走
}; }
{ const dm0 = drawMini; drawMini = function () {
  dm0(); if (!S || !P || (S.guide && S.guide.tgt)) return;   // 標著目的地的已經有黃框
  const t = wfAt(); if (t) wayDot(t.x, t.y);
}; }
