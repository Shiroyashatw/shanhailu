'use strict';
/* V2-1E 時辰的聲與景（畫）：報時的聲波、店門的門板、更夫與點燈人手上的燈。全是畫面，不碰遊戲狀態。 */

// 聲波：從響的那一格往外擴的三道弧（左右各一段，像鐘聲散開），t 是 0–1 的進度；淡色、細線，不閃
function scRippleDraw(g, cx, cy, t, col) {
  for (let i = 0; i < 3; i++) {
    const u = t * 1.4 - i * 0.22; if (u <= 0 || u >= 1) continue;
    const r = 6 + u * 26, a = (1 - u) * 0.75;
    g.lineWidth = 1;
    for (const [c, al, dr] of [['42,34,51', a * .7, 1], [col, a, 0]]) {   // 深色描一道再疊亮的：淺色地面上也看得到
      g.strokeStyle = `rgba(${c},${al.toFixed(3)})`;
      g.beginPath(); g.arc(cx + .5, cy + .5 + dr, r, -0.6, 0.6); g.stroke();
      g.beginPath(); g.arc(cx + .5, cy + .5 + dr, r, Math.PI - 0.6, Math.PI + 0.6); g.stroke();
    }
  }
}
// 門板：店關著時門口橫豎幾塊木板（一格 16×16，畫在門那一格上）
function scPlankDraw(g, x, y) {
  R(g, OUT, x + 1, y + 1, 14, 15);
  for (let i = 0; i < 4; i++) { R(g, i % 2 ? '#7a5634' : '#8a6440', x + 2 + i * 3, y + 2, 3, 13); R(g, '#5a3e24', x + 4 + i * 3, y + 2, 1, 13); }
  R(g, OUT, x, y + 7, 16, 3); R(g, '#3a2614', x + 1, y + 8, 14, 1); R(g, '#c8a060', x + 7, y + 8, 2, 1);   // 橫的門槓，中間一個銅扣
}
// 手上的燈（提燈、點燈竿頭的火）：一點暖光
function scLampDraw(g, x, y, lit) {
  R(g, OUT, x - 1, y - 1, 4, 5); R(g, lit ? 'rgba(255,214,130,.95)' : '#7a6a50', x, y, 2, 3); R(g, '#3a2a1a', x, y - 1, 2, 1);
}
