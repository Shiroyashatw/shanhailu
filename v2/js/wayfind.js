'use strict';
/* V2-YB 指路：出了新手村以後，跟教學一樣用黃箭頭指去處（畫法是 tut.js 的 wayPoint、wayDot，兩邊共用）。
 * V2-BB：只指打了勾的（track.js）：「眼下」勾著的每一列、「委託」勾著的每一件；可以同時好幾個，箭頭旁帶那一列的小圖示。沒勾就什麼都不畫。
 * 目標是人（go.who，guide.js gdWhere）時跟著他現在站的地方；在別張圖就指往那張圖的出口（gdMapAt）。
 * 在畫面裡：目標上方跳動的箭頭；不在：玩家身邊指過去。小地圖：各畫一個黃點。
 * 不畫：教學中的溪口村（tut.js 自己畫，也聽勾）、測試（feelTest）、開著面板、附近有敵人、人已經在那棟屋裡／那個地點邊上。 */
// 勾著的列：[{ go, url 小圖示 }]；畫面每一格都問，同一回合、勾沒變就只算一次
let WF_C = null;
function wfList() {
  const k = [S, S.t, S.turn, TRK_V, JSON.stringify(S.trkq || 0)];   // 事情了結時勾被清掉（track.js）也要重算
  if (WF_C && k.every((v, i) => v === WF_C[0][i])) return WF_C[1];
  const L = gdNow().filter(x => x.go && trkOn(x.k)).map(x => ({ k: x.k, go: x.go, url: icoURL(x.ic || 'ui_quest') }));
  for (const q of activeQuests()) { const kq = 'q' + q.id, go = trkOn(kq) && !L.some(x => x.k === kq) && trkQGo(q); if (go) L.push({ k: kq, go, url: q.kind === 'collect' || q.kind === 'deliver' || SHL_DATA.ENEMIES[q.enemy] ? qIcon(q) : icoURL('ui_quest') }); }
  if (typeof htS === 'function') for (const h in htS()) { const go = trkOn('h' + h) && trkHGo(h); if (go) L.push({ k: 'h' + h, go, url: icoURL('ui_quest') }); }   // 勾著的心事
  return (WF_C = [k, L])[1];
}
// 這張圖上要標的點：[{ x, y, lift, e, url }]
function wfAt() {
  if (!gdLive() || !feelTest() || PANEL || S.arrest || (S.tut && mapId() === 'xikou') || dangerNear()) return [];
  const out = [];
  for (const t of wfList()) {
    const w = gdWhere(t.go); if (!w) continue;
    if (w.m !== mapId()) { const a = gdMapAt(t.go); if (a) out.push({ x: a[0], y: a[1], url: t.url }); continue; }
    if ((w.b && gdIn(w.b)) || (w.a && mdist(P, w) <= 5)) continue;
    out.push({ x: w.x, y: w.y, lift: w.e ? 6 : 0, e: w.e, url: t.url });
  }
  return out;
}
{ const ds0 = drawSparks; drawSparks = function (now, dn) {
  ds0(now, dn); if (!S || !P) return;
  for (const t of wfAt()) { if (t.e) { const p = rpos(t.e, now); wayPoint(now, p[0], p[1], t.lift, t.url); } else wayPoint(now, t.x, t.y, 0, t.url); }   // 人走動時箭頭跟著補間走
}; }
{ const dm0 = drawMini; drawMini = function () {
  dm0(); if (!S || !P) return;
  for (const t of wfAt()) wayDot(t.x, t.y);
}; }
// 箭頭旁的小圖示（那一列的圖）：12×12，深色底
const WF_IMG = new Map();
function wayIco(x, y, url) {
  if (!url) return; let im = WF_IMG.get(url); if (!im) { im = new Image(); im.src = url; WF_IMG.set(url, im); } if (!im.complete || !im.naturalWidth) return;
  const g = vg, X = Math.round(x), Y = Math.round(y); g.fillStyle = '#0d141a'; g.fillRect(X - 7, Y - 7, 14, 14); g.imageSmoothingEnabled = false; g.drawImage(im, X - 6, Y - 6, 12, 12);
}
