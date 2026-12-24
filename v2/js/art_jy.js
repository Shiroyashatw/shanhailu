'use strict';
/* V2-GB 九幽殿在後巷的據點與人路的畫：牙行的門（閂著、開著、貼封條）、帳桌（帳本與算盤）、牆上一排人契的木牌、寄魂鋪的紅瓶架、青魂燈、往上的石階；
 * 押送時蒙頭的麻袋與牽人的繩子（接在 drawEnt 後面）。俯視、不畫屋頂、左上受光。規則在 renlu.js。物件編號 460–479。 */
Object.assign(O, { YHDOOR: 460, YDESK: 461, YPLAQ: 462, JYSHELF: 463, JYLAMP: 464, JYSTEP: 465 });
(function () {
  const d = (id, n, b, t) => { ODEF[id] = { n, b: !!b, s: false, l: 0, t: t || '' }; };
  d(O.YHDOOR, '牙行的門', 1); d(O.YDESK, '帳桌', 1); d(O.YPLAQ, '木牌', 1, '牆上一排巴掌大的木牌，每一塊刻著一個名字、一個日子。有的木牌翻了面，背面是空的。');
  d(O.JYSHELF, '紅瓶架', 1, '架上一排封了蠟的紅瓷瓶，每一隻瓶頸上繫著一塊軍牌。瓶子很涼。');
  d(O.JYLAMP, '青魂燈', 1, '一盞燒得發青的燈。火不晃，也不熱。'); d(O.JYSTEP, '石階', 1);
})();
for (const [id, c] of [[O.YHDOOR, '#2a1c14'], [O.YDESK, '#6e4a33'], [O.YPLAQ, '#8a6145'], [O.JYSHELF, '#8a2a24'], [O.JYLAMP, '#5ac8b8'], [O.JYSTEP, '#62646e']]) ODEF[id].mini = c;

function buildJySprites() {
  const shadow = (g, x, y, w) => { R(g, 'rgba(20,16,30,.2)', x + 1, y, w - 2, 1); R(g, 'rgba(20,16,30,.26)', x, y + 1, w, 1); };
  const wood = ['#3a2618', '#5a3c26', '#7a5434', '#9a7048'], stone = ['#4a4c56', '#62646e', '#80828c', '#a0a2aa'];
  // 牙行的門：鑿進崖裡、比別扇寬一點的雙扇門。0 閂著（鐵閂）、1 開著（門縫透燈光、門檻磨亮）、2 貼著鎮衙的封條（兩條交叉、紅印）
  defObj(O.YHDOOR, 16, 28, 3, 2, DDD.YHDOOR);
  // 帳桌：桌面上攤一本帳、一把算盤、一方硯
  defObj(O.YDESK, 16, 20, 1, 1, DDD.YDESK);
  // 牆上的木牌：一排掛釘，每根掛一塊刻字的木牌（有幾塊翻了面）
  defObj(O.YPLAQ, 16, 18, 2, 1, DDD.YPLAQ);
  // 紅瓶架：兩層木架，一排紅瓷瓶，瓶頸繫著軍牌
  defObj(O.JYSHELF, 16, 24, 2, 1, DDD.JYSHELF);
  // 青魂燈：瓷燈座上一朵不晃的青火（兩格：火心微微脹縮）
  defObj(O.JYLAMP, 16, 22, 1, 2, DDD.JYLAMP);
  // 往上的石階：三級，左上亮
  defObj(O.JYSTEP, 16, 16, 1, 1, DDD.JYSTEP);
}
{ const br0 = buildRoadSprites; buildRoadSprites = function () { br0(); buildJySprites(); }; }

// 押送：蒙頭的麻袋、牽在前一個人腰上的繩子（renlu.js 在人身上記 hood、rope＝前一個人的 id）
{ const DE0 = drawEnt; drawEnt = function (e, p, now) {
  DE0(e, p, now);
  if (!e.hood || e.dead) return;
  const sx = Math.round(p[0] * 16 - camx), sy = Math.round(p[1] * 16 - camy) - 3 - Math.round(p[2] || 0);
  R(vg, OUT, sx + 3, sy - 1, 10, 9); R(vg, '#8a7448', sx + 4, sy, 8, 7); R(vg, '#a89060', sx + 4, sy, 6, 2); R(vg, '#6e5a36', sx + 5, sy + 3, 6, 1);
  R(vg, '#5a4028', sx + 4, sy + 7, 8, 1);   // 頸上繫的繩
  const f = e.rope && S.ents.find(o => o.id === e.rope && !o.dead); if (!f) return;
  const q = rpos(f, now), ax = sx + 8, ay = sy + 12, bx = Math.round(q[0] * 16 - camx) + 8, by = Math.round(q[1] * 16 - camy) + 9;
  vg.strokeStyle = '#7a5a34'; vg.lineWidth = 1; vg.beginPath(); vg.moveTo(ax + .5, ay + .5); vg.quadraticCurveTo((ax + bx) / 2, Math.max(ay, by) + 4, bx + .5, by + .5); vg.stroke();
}; }
