'use strict';
/* V2-NA 九尾樓與販人四階的畫：後巷崖上九尾樓的門（白天閂著、入夜開門透紅光，門邊兩盞紅燈籠）、樓裡的帳台、屏風、落地紅燈籠、矮几；
 * 買主小圖（帳本的格子用）、契印、帳本面板的紙色；押手牽人時第一條繩子接到玩家身上（e.rope === 'P'）。
 * 俯視、16×16、左上受光、外框 OUT（照 art.js、art_jy.js）。規則在 evil_jy.js。物件編號 970–989。 */
Object.assign(O, { QLDOOR: 970, QLDESK: 971, QLSCREEN: 972, QLLANT: 973, QLTABLE: 974 });
(function () {
  const d = (id, n, t) => { ODEF[id] = { n, b: true, s: false, l: 0, t: t || '' }; };
  d(O.QLDOOR, '九尾樓的門'); d(O.QLDESK, '帳台', '紅漆的帳台，邊上包著銅。算盤擦得發亮。');
  d(O.QLSCREEN, '屏風', '絹面屏風，畫的是九條尾巴的狐狸，尾巴一條繞著一條。');
  d(O.QLLANT, '紅燈籠', '落地的紅紗燈籠，燭火隔著紗，屋裡一片暗紅。'); d(O.QLTABLE, '矮几', '一張矮几，一壺冷茶，兩隻杯子。');
})();
for (const [id, c] of [[O.QLDOOR, '#5a1a1a'], [O.QLDESK, '#8a2a22'], [O.QLSCREEN, '#c8b088'], [O.QLLANT, '#d8402a'], [O.QLTABLE, '#5a3a26']]) ODEF[id].mini = c;

const QL_COL = { lac: ['#3a1010', '#5a1a1a', '#8a2a22', '#b8402e'], gold: ['#8a6a2a', '#c8a048', '#f0d080'], silk: ['#a89070', '#c8b088', '#e8d8b0'] };
function buildQlSprites() {
  const shadow = (g, x, y, w) => { R(g, 'rgba(20,16,30,.2)', x + 1, y, w - 2, 1); R(g, 'rgba(20,16,30,.26)', x, y + 1, w, 1); };
  const L = QL_COL.lac, Gd = QL_COL.gold, wood = ['#3a2618', '#5a3c26', '#7a5434', '#9a7048'];
  const lantern = (g, x, y, f, lit) => {   // 一盞小紅燈籠（5×7）
    R(g, OUT, x, y, 5, 7); R(g, lit ? (f ? '#f0603a' : '#e0502e') : '#6a1a14', x + 1, y + 1, 3, 5); R(g, lit ? '#ffb070' : '#8a2a22', x + 1, y + 2, 1, 2);
    R(g, Gd[1], x + 1, y, 3, 1); R(g, Gd[1], x + 1, y + 6, 3, 1); R(g, Gd[0], x + 2, y + 7, 1, 2);
  };
  // 九尾樓的門：崖上鑿的紅漆雙扇門、銅釘、門楣一塊黑底金字的小匾，兩邊掛紅燈籠。0 閂著（白天，燈籠不點）、1 開著（入夜，門裡紅光）
  defObj(O.QLDOOR, 16, 28, 2, 2, (g, v, f) => {
    if (OBJSPR[O.CLIFF]) g.drawImage(OBJSPR[O.CLIFF].v[0][0], 0, 0);
    R(g, OUT, 2, 9, 12, 19); R(g, '#140a0a', 3, 10, 10, 18);
    if (v) {
      R(g, '#2a0e0e', 3, 10, 10, 18); R(g, f ? '#c8402a' : '#b8382a', 6, 13, 4, 14); R(g, f ? '#ff9060' : '#f07848', 7, 15, 2, 8);
      R(g, L[1], 3, 10, 2, 18); R(g, L[2], 3, 10, 1, 18); R(g, L[1], 11, 10, 2, 18); R(g, L[0], 12, 10, 1, 18);
    } else {
      R(g, L[1], 3, 10, 10, 18); R(g, L[2], 3, 10, 4, 18); R(g, L[0], 8, 10, 1, 18);
      for (const y of [13, 18, 23]) for (const x of [4, 6, 10, 12]) R(g, Gd[1], x - (x > 8 ? 1 : 0), y, 1, 1);
      R(g, OUT, 5, 17, 7, 2); R(g, '#6a6a72', 5, 17, 7, 1);   // 橫閂
    }
    R(g, L[2], 2, 7, 12, 2); R(g, L[3], 2, 7, 12, 1);
    R(g, OUT, 5, 3, 7, 5); R(g, '#1a1214', 6, 4, 5, 3); R(g, Gd[2], 7, 5, 1, 1); R(g, Gd[2], 9, 5, 1, 1);   // 小匾
    lantern(g, 0, 10, f, v); lantern(g, 11, 10, f, v);
  });
  // 帳台：紅漆、包銅邊；台面一把算盤、一本冊子
  defObj(O.QLDESK, 16, 20, 1, 1, (g) => {
    shadow(g, 1, 18, 14);
    R(g, OUT, 0, 5, 16, 13); R(g, L[1], 1, 6, 14, 11); R(g, L[2], 1, 6, 14, 3); R(g, L[3], 1, 6, 14, 1); R(g, Gd[1], 1, 9, 14, 1); R(g, Gd[0], 1, 16, 14, 1);
    for (const x of [3, 12]) R(g, Gd[1], x, 11, 1, 4);
    R(g, OUT, 2, 3, 6, 5); R(g, '#e8dcc0', 3, 4, 4, 3); R(g, '#a83a2a', 4, 4, 1, 3);   // 冊子（紅籤）
    R(g, OUT, 9, 3, 6, 5); R(g, '#3a1a10', 10, 4, 4, 3); for (let x = 10; x < 14; x++) { R(g, Gd[2], x, 4, 1, 1); R(g, Gd[1], x, 6, 1, 1); }   // 算盤
  });
  // 屏風：三扇絹面，畫著一條繞過來的狐尾
  defObj(O.QLSCREEN, 16, 24, 2, 1, (g, v) => {
    shadow(g, 0, 22, 16);
    R(g, OUT, 0, 1, 16, 21);
    for (let i = 0; i < 3; i++) { const x = 1 + i * 5; R(g, wood[1], x, 2, 4, 19); R(g, QL_COL.silk[1], x, 3, 4, 16); R(g, QL_COL.silk[2], x, 3, 1, 16); }
    const tail = v ? [[3, 15], [4, 13], [6, 11], [8, 10], [10, 9], [12, 8], [13, 6]] : [[2, 8], [4, 9], [6, 11], [8, 12], [10, 11], [12, 9], [13, 7]];
    for (const [x, y] of tail) { R(g, '#c87038', x, y, 2, 2); R(g, '#f0c890', x, y, 1, 1); }
    R(g, L[2], 1, 19, 14, 2);
  });
  // 落地紅燈籠：竹架上一盞大紅紗燈（兩格：燭火明暗）
  defObj(O.QLLANT, 16, 26, 1, 2, (g, v, f) => {
    shadow(g, 4, 24, 8);
    R(g, OUT, 7, 14, 2, 11); R(g, wood[2], 7, 14, 1, 11); R(g, OUT, 4, 23, 8, 2); R(g, wood[1], 5, 23, 6, 1);
    R(g, 'rgba(232,80,48,.28)', 1, 0, 14, 16);
    R(g, OUT, 3, 2, 10, 12); R(g, f ? '#e8583a' : '#d84a30', 4, 3, 8, 10); R(g, f ? '#ffb070' : '#f8a060', 5, 5, 3, 5); R(g, '#fff0c0', 6, 7, 1, 2);
    R(g, Gd[1], 4, 2, 8, 1); R(g, Gd[1], 4, 13, 8, 1); R(g, Gd[0], 7, 14, 2, 1);
  });
  // 矮几：一壺、兩杯
  defObj(O.QLTABLE, 16, 14, 1, 1, (g) => {
    shadow(g, 1, 12, 14);
    R(g, OUT, 1, 4, 14, 8); R(g, wood[1], 2, 5, 12, 6); R(g, wood[2], 2, 5, 12, 2); R(g, wood[3], 2, 5, 12, 1);
    R(g, OUT, 2, 11, 2, 2); R(g, OUT, 12, 11, 2, 2);
    R(g, OUT, 5, 1, 5, 5); R(g, '#c8c0b0', 6, 2, 3, 3); R(g, '#f0e8d8', 6, 2, 1, 1); R(g, OUT, 10, 3, 2, 1);   // 壺
    for (const x of [3, 11]) { R(g, OUT, x, 6, 3, 3); R(g, '#e8e0d0', x + 1, 7, 1, 1); }
  });
}
{ const br0 = buildRoadSprites; buildRoadSprites = function () { br0(); buildQlSprites(); }; }

/* ---------- 小圖：買主四家、契印、帳本（帳本面板與狀態牌用） ---------- */
{
  const ic = (id, fn) => { const [c, g] = mkc(12, 12); fn(g); ICOURL.set(id, c.toDataURL()); };
  ic('jyb_bing', (g) => { R(g, OUT, 2, 2, 8, 9); R(g, '#8a8a92', 3, 3, 6, 7); R(g, '#c8c8d0', 3, 3, 6, 2); R(g, '#e8e8ee', 4, 6, 4, 1); R(g, OUT, 5, 7, 2, 3); R(g, '#b8302a', 5, 0, 2, 3); });   // 白虎軍：盔
  ic('jyb_huangu', (g) => { R(g, OUT, 1, 4, 10, 4); R(g, '#e8e0c8', 2, 5, 8, 2); R(g, OUT, 0, 3, 3, 6); R(g, '#f0e8d8', 1, 4, 1, 4); R(g, OUT, 9, 3, 3, 6); R(g, '#f0e8d8', 10, 4, 1, 4); });   // 換骨樓：骨
  ic('jyb_jipin', (g) => { R(g, OUT, 3, 0, 6, 12); R(g, '#3a1a1a', 4, 1, 4, 10); for (const [x, y] of [[6, 1], [5, 3], [6, 5], [5, 7], [6, 9]]) R(g, '#e8402a', x, y, 1, 2); });   // 拜裂教：裂
  ic('jyb_qinglou', (g) => { R(g, OUT, 2, 1, 8, 10); R(g, '#d8402a', 3, 2, 6, 8); R(g, '#ffa060', 4, 4, 2, 4); R(g, '#c8a048', 3, 1, 6, 1); R(g, '#c8a048', 3, 10, 6, 1); R(g, '#c8a048', 5, 11, 2, 1); });   // 九尾樓：燈籠
  ic('jy_seal', (g) => { R(g, OUT, 1, 1, 10, 10); R(g, '#7a1a1a', 2, 2, 8, 8); R(g, '#c8402a', 3, 3, 6, 6); R(g, '#7a1a1a', 4, 4, 4, 1); R(g, '#7a1a1a', 5, 5, 2, 3); R(g, '#7a1a1a', 4, 7, 4, 1); });   // 契印
  ic('jy_book', (g) => { R(g, OUT, 1, 1, 10, 10); R(g, '#e8dcc0', 2, 2, 8, 8); R(g, '#c8b898', 6, 2, 1, 8); for (const y of [3, 5, 7]) { R(g, '#5a4a40', 3, y, 2, 1); R(g, '#5a4a40', 8, y, 1, 1); } R(g, '#a83a2a', 2, 2, 1, 3); });   // 帳本
  ic('jy_hood', (g) => { R(g, OUT, 2, 1, 8, 9); R(g, '#8a7448', 3, 2, 6, 7); R(g, '#a89060', 3, 2, 4, 2); R(g, '#5a4028', 3, 9, 6, 1); R(g, OUT, 3, 10, 6, 2); R(g, '#5a5048', 4, 10, 4, 2); });   // 蒙頭的人
  ic('jy_watch', (g) => { R(g, OUT, 1, 3, 10, 6); R(g, '#e8e0c8', 2, 4, 8, 4); R(g, OUT, 4, 4, 4, 4); R(g, '#3a2a1e', 5, 5, 2, 2); R(g, '#fff', 5, 5, 1, 1); });   // 把風：眼
}

/* ---------- 帳本面板：泛黃的紙、豎格線（只在 .jyb 裡） ---------- */
{
  const st = document.createElement('style');
  st.textContent = `.panel.jyb .body{background:repeating-linear-gradient(90deg,#efe2c0 0 31px,#d9c79c 31px 32px);color:#3a2a1e;border-radius:4px}
.jyb .jyg{display:grid;grid-template-columns:repeat(auto-fill,minmax(118px,1fr));gap:6px;margin:6px 0 10px}
.jyb .jyc{display:flex;gap:6px;align-items:center;padding:5px 6px;border:1px solid #8a6a48;background:rgba(255,248,228,.75);border-radius:3px;color:#3a2a1e;font:inherit;text-align:left;cursor:pointer}
.jyb .jyc:disabled{opacity:.45;cursor:default}.jyb .jyc.on{border-color:#a8302a;box-shadow:inset 0 0 0 1px #a8302a}
.jyb .jyc img{width:24px;height:24px;image-rendering:pixelated;flex:none}.jyb .jyc b{display:block;font-size:13px}.jyb .jyc span{display:block;font-size:11px;color:#6a5040}
.jyb h4{margin:8px 0 2px;font-size:13px;color:#7a2a1e;border-bottom:1px solid #a8885a}.jyb .jyt{font-size:12px;color:#5a4030;margin:2px 0}
.jyb .jyrow{display:flex;gap:4px;flex-wrap:wrap;font-size:11px}.jyb .jyrow i{font-style:normal;padding:1px 4px;border:1px solid #b89868;border-radius:2px}
.jyb .jyrow i.paid{color:#7a2a1e}.jyb .jyrow i.free{color:#2a6a3a}.jyb .jyrow i.cut{color:#777;text-decoration:line-through}`;
  document.head.appendChild(st);
}

// 押手：第一個人的繩子牽在你手上（art_jy.js 只接 S.ents 裡的人）
{ const DE0 = drawEnt; drawEnt = function (e, p, now) {
  DE0(e, p, now);
  if (e.rope !== 'P' || e.dead) return;
  const sx = Math.round(p[0] * 16 - camx), sy = Math.round(p[1] * 16 - camy) - 3 - Math.round(p[2] || 0), q = rpos(P, now);
  const ax = sx + 8, ay = sy + 12, bx = Math.round(q[0] * 16 - camx) + 10, by = Math.round(q[1] * 16 - camy) + 8;
  vg.strokeStyle = '#7a5a34'; vg.lineWidth = 1; vg.beginPath(); vg.moveTo(ax + .5, ay + .5); vg.quadraticCurveTo((ax + bx) / 2, Math.max(ay, by) + 4, bx + .5, by + .5); vg.stroke();
}; }
