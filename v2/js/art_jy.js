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
  defObj(O.YHDOOR, 16, 28, 3, 2, (g, v, f) => {
    if (OBJSPR[O.CLIFF]) g.drawImage(OBJSPR[O.CLIFF].v[0][0], 0, 0);
    R(g, OUT, 1, 8, 14, 20); R(g, '#140e0a', 2, 9, 12, 19);
    if (v === 1) {   // 開著：兩扇往裡推開，裡頭一點油燈光
      R(g, '#3a2414', 2, 9, 12, 19); R(g, f ? '#d8904a' : '#c07a3a', 6, 14, 4, 12); R(g, f ? '#ffc070' : '#e8a050', 7, 16, 2, 6);
      R(g, wood[1], 2, 9, 3, 19); R(g, wood[2], 2, 9, 1, 19); R(g, wood[1], 11, 9, 3, 19); R(g, wood[0], 13, 9, 1, 19);
    } else {
      R(g, wood[1], 2, 10, 12, 18); for (let x = 3; x < 14; x += 3) R(g, wood[2], x, 10, 1, 18); R(g, '#1a1410', 8, 10, 1, 18);
      R(g, '#2a2a30', 2, 13, 12, 1); R(g, '#2a2a30', 2, 22, 12, 1);
      if (v === 0) { R(g, OUT, 4, 16, 9, 3); R(g, '#6a6a72', 5, 17, 7, 1); R(g, '#a8a8b0', 5, 17, 3, 1); }   // 橫閂
      else {   // 封條：兩條白紙交叉，中間紅印
        for (let i = 0; i < 11; i++) { R(g, '#e8e0c8', 3 + i, 11 + i * 1.4 | 0, 2, 2); R(g, '#e8e0c8', 12 - i, 11 + i * 1.4 | 0, 2, 2); }
        R(g, OUT, 6, 16, 5, 5); R(g, '#b8302a', 7, 17, 3, 3); R(g, '#e85a48', 7, 17, 1, 1);
      }
    }
    R(g, wood[2], 1, 7, 14, 2); R(g, wood[3], 1, 7, 14, 1);   // 門楣
    R(g, OUT, 11, 3, 4, 5); R(g, '#4a1414', 12, 4, 2, 3); R(g, '#a8302a', 12, 4, 1, 1);   // 門楣上一盞不點的小紅燈籠（牙行的記號）
  });
  // 帳桌：桌面上攤一本帳、一把算盤、一方硯
  defObj(O.YDESK, 16, 20, 1, 1, (g) => {
    shadow(g, 1, 18, 14);
    R(g, OUT, 0, 5, 16, 12); R(g, wood[1], 1, 6, 14, 10); R(g, wood[2], 1, 6, 14, 2); R(g, wood[3], 1, 6, 14, 1);
    R(g, OUT, 1, 15, 3, 4); R(g, wood[0], 2, 15, 1, 3); R(g, OUT, 12, 15, 3, 4); R(g, wood[0], 13, 15, 1, 3);
    R(g, OUT, 2, 3, 7, 7); R(g, '#e8dcc0', 3, 4, 5, 5); R(g, '#d0c4a8', 5, 4, 1, 5); for (const y of [5, 7]) { R(g, '#5a5048', 3, y, 2, 1); R(g, '#5a5048', 6, y, 2, 1); }   // 帳本
    R(g, OUT, 9, 4, 6, 6); R(g, '#4a2a18', 10, 5, 4, 4); R(g, wood[3], 10, 6, 4, 1); for (let x = 10; x < 14; x++) { R(g, '#c8a868', x, 5, 1, 1); R(g, '#c8a868', x, 7 + (x % 2), 1, 1); }   // 算盤
    R(g, '#1a1a22', 3, 11, 3, 2); R(g, '#3a3a48', 3, 11, 1, 1);   // 硯
  });
  // 牆上的木牌：一排掛釘，每根掛一塊刻字的木牌（有幾塊翻了面）
  defObj(O.YPLAQ, 16, 18, 2, 1, (g, v) => {
    R(g, wood[0], 0, 2, 16, 2); R(g, wood[2], 0, 2, 16, 1);
    for (let i = 0; i < 3; i++) {
      const x = 1 + i * 5, y = 5 + ((i + v) % 2), back = (i + v * 2) % 3 === 2;
      R(g, '#8a8a92', x + 2, 3, 1, y - 3); R(g, OUT, x, y, 5, 8); R(g, back ? wood[1] : wood[3], x + 1, y + 1, 3, 6);
      if (!back) { R(g, '#3a2618', x + 2, y + 2, 1, 1); R(g, '#3a2618', x + 2, y + 4, 1, 2); }
    }
  });
  // 紅瓶架：兩層木架，一排紅瓷瓶，瓶頸繫著軍牌
  defObj(O.JYSHELF, 16, 24, 2, 1, (g, v) => {
    shadow(g, 1, 22, 14);
    R(g, OUT, 0, 2, 16, 20); R(g, wood[1], 1, 3, 14, 18);
    for (const y of [10, 19]) { R(g, wood[3], 1, y, 14, 1); R(g, wood[0], 1, y + 1, 14, 1); }
    for (const [row, n] of [[4, 3], [13, 3 - v]]) for (let i = 0; i < n; i++) {
      const x = 2 + i * 5; R(g, OUT, x, row, 4, 6); R(g, '#8a2a24', x + 1, row + 1, 2, 5); R(g, '#c8483a', x + 1, row + 1, 1, 2); R(g, '#3a2a1e', x + 1, row, 2, 1);
      R(g, '#a8a8b0', x + 3, row + 2, 1, 2);   // 軍牌
    }
  });
  // 青魂燈：瓷燈座上一朵不晃的青火（兩格：火心微微脹縮）
  defObj(O.JYLAMP, 16, 22, 1, 2, (g, v, f) => {
    shadow(g, 4, 20, 8);
    R(g, OUT, 5, 12, 6, 9); R(g, '#c8c8c0', 6, 13, 4, 7); R(g, '#e8e8e0', 6, 13, 1, 7); R(g, OUT, 4, 11, 8, 2); R(g, '#a8a8a0', 5, 11, 6, 1);
    R(g, 'rgba(90,200,184,.35)', 3, 2 - f, 10, 10 + f); R(g, '#3a9a8a', 6, 4 - f, 4, 7 + f); R(g, '#7ae8d8', 7, 6 - f, 2, 5 + f); R(g, '#e8fff8', 7, 9, 1, 2);
  });
  // 往上的石階：三級，左上亮
  defObj(O.JYSTEP, 16, 16, 1, 1, (g) => {
    for (let i = 0; i < 3; i++) { const y = 2 + i * 4; R(g, OUT, 1, y, 14, 5); R(g, stone[1 + (i === 0)], 2, y + 1, 12, 3); R(g, stone[3], 2, y + 1, 12, 1); R(g, stone[0], 2, y + 3, 12, 1); }
    R(g, '#e8e0c8', 7, 0, 2, 2);   // 上面透下來的一點光
  });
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
