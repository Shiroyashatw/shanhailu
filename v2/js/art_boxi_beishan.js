'use strict';
/* V2-9G 北山與崑崙的玩：畫。地圖物件（校場角抵的酒罈架、冰道上的擲石架與圈心、石屋坪的放鴉賽名次板與鴉架、單狐冰面上比大小的兩個冰洞），
 * 面板上的畫用到的零件（摔跤的人、冰上的石頭、飛的鴉、冰鱒）。畫法照 art.js（俯視、左上受光、外框 OUT，不畫屋頂）。規則在 boxi_beishan.js。
 * 物件 7280–7319：7280 酒罈架、7281 擲石架、7282 圈心、7283 名次板、7284 鴉架、7285 冰洞與小凳。 */
Object.assign(O, { BEI_JAR: 7280, BEI_STONES: 7281, BEI_HOUSE: 7282, BEI_CROWB: 7283, BEI_PERCH: 7284, BEI_FISH: 7285 });

function buildBeiSprites() {
  const sh = (g, x, y, w) => { R(g, 'rgba(20,16,30,.2)', x + 1, y, w - 2, 1); R(g, 'rgba(20,16,30,.26)', x, y + 1, w, 1); };
  const wood = ['#3a2618', '#5a3c26', '#7a5434', '#9a7048'];
  // 酒罈架：矮木架上三只黑陶酒罈，架邊立一面小鼓（角抵開場敲）
  defObj(O.BEI_JAR, 16, 20, 1, 1, (g) => {
    sh(g, 0, 18, 16); R(g, OUT, 0, 12, 16, 7); R(g, wood[1], 1, 13, 14, 5); R(g, wood[3], 1, 13, 14, 1);
    for (const x of [1, 6]) { R(g, OUT, x, 5, 6, 8); R(g, '#2a2a30', x + 1, 6, 4, 6); R(g, '#4a4a54', x + 1, 6, 1, 5); R(g, '#b8302a', x + 1, 5, 4, 1); }
    R(g, OUT, 11, 4, 5, 9); R(g, '#c8a058', 12, 5, 3, 7); R(g, '#e8d8b0', 12, 5, 3, 2); R(g, '#8a2a24', 12, 11, 3, 1);   // 小鼓
  });
  // 擲石架：一條長木凳，凳上擺六顆圓石（三顆灰、三顆紅漆把手），旁邊一把掃冰的帚
  defObj(O.BEI_STONES, 16, 18, 1, 1, (g) => {
    sh(g, 0, 16, 16); R(g, OUT, 0, 10, 16, 6); R(g, wood[2], 1, 11, 14, 3); R(g, wood[3], 1, 11, 14, 1); R(g, OUT, 1, 14, 2, 3); R(g, OUT, 13, 14, 2, 3);
    for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) { const x = 1 + i * 5, y = 4 + j * 4; R(g, OUT, x, y, 5, 4); R(g, '#8a929a', x + 1, y + 1, 3, 2); R(g, j ? '#c8302a' : '#2a4a8a', x + 2, y, 1, 1); }
    R(g, OUT, 14, 0, 2, 12); R(g, '#c8a058', 14, 1, 1, 10);
  });
  // 圈心：冰上畫的三圈（藍、白、紅），不擋路
  defObj(O.BEI_HOUSE, 16, 16, 1, 1, (g) => {
    const ring = (r, c) => { for (let a = 0; a < 64; a++) { const t = a / 64 * Math.PI * 2; R(g, c, Math.round(8 + Math.cos(t) * r - .5), Math.round(8 + Math.sin(t) * r * .7 - .5), 1, 1); } };
    ring(7.4, '#2a5a9a'); ring(5, '#eef4f8'); ring(2.6, '#c8302a'); R(g, '#c8302a', 7, 7, 2, 2);
  });
  OBJSPR[O.BEI_HOUSE].oy = 0;
  // 名次板：寬兩格。木框黑板，上面六道彩羽與粉筆寫的名次；板頂一隻鴉（兩格：歪頭）
  defObj(O.BEI_CROWB, 32, 26, 1, 4, CCD.BEI_CROWB);
  OBJSPR[O.BEI_CROWB].ox = 0;
  // 鴉架：一根橫木上蹲著三隻鴉，腳上各綁一道色帶
  defObj(O.BEI_PERCH, 16, 26, 1, 2, (g, v, f) => {
    sh(g, 4, 24, 8); R(g, OUT, 7, 8, 3, 17); R(g, wood[2], 8, 9, 1, 15); R(g, OUT, 0, 10, 16, 3); R(g, wood[3], 1, 11, 14, 1);
    [[1, '#c8302a'], [6, '#2a5a9a'], [11, '#e8c040']].forEach(([x, c], i) => { const up = (f + i) % 2; R(g, OUT, x - 1, 3 - up, 6, 8); R(g, '#1a1a22', x, 4 - up, 4, 6); R(g, '#3a3a4a', x, 4 - up, 1, 3); R(g, '#e8c040', x + 3, 5 - up, 2, 1); R(g, c, x + 1, 10, 2, 1); });
  });
  // 冰洞與小凳：寬兩格。兩個鑿開的冰洞，各插一根短竿，中間一張小板凳上擺一桿秤
  defObj(O.BEI_FISH, 32, 18, 1, 2, (g, v, f) => {
    for (const x of [2, 20]) { R(g, '#cfe6f2', x - 1, 7, 12, 9); R(g, OUT, x, 8, 10, 7); R(g, '#0e2a3a', x + 1, 9, 8, 5); R(g, '#2a5a7a', x + 2, 10 + f, 3, 1); R(g, OUT, x + 8, 0, 2, 10); R(g, '#c8a058', x + 8, 1, 1, 8); R(g, '#efe6cf', x + 5, 1, 4, 1); }
    R(g, OUT, 13, 9, 7, 6); R(g, wood[2], 14, 10, 5, 2); R(g, OUT, 14, 14, 1, 3); R(g, OUT, 18, 14, 1, 3); R(g, '#c8c0a8', 15, 8, 4, 1); R(g, '#8a8a84', 16, 6, 1, 3);
  });
  OBJSPR[O.BEI_FISH].ox = 0;
}
{ const br0 = buildRoadSprites; buildRoadSprites = function () { br0(); buildBeiSprites(); }; }
(function () {
  const d = (id, n, mini, t, b) => { ODEF[id] = { n, b: b !== false, s: false, l: 0, t, mini }; };
  d(O.BEI_JAR, '角抵的酒罈架', '#b8302a', '三只黑陶罈子，裝的是輸的人要請的酒。旁邊一面小鼓，敲一下就是開場。');
  d(O.BEI_STONES, '擲石架', '#8a929a', '一條木凳上擺著六顆磨圓的石頭，三顆繫藍布、三顆繫紅布。冰部的人說，石頭比人老實。');
  d(O.BEI_HOUSE, '冰上的圈', '#c8302a', '冰面上鑿淺、填了顏色的三道圈。石頭停得離正中那點越近越好。', false);
  d(O.BEI_CROWB, '放鴉賽的名次板', '#1e2a26', '黑板上六道彩羽，粉筆寫著每隻鴉近五場的名次。板頂蹲著一隻不肯走的老鴉。');
  d(O.BEI_PERCH, '鴉架', '#1a1a22', '橫木上蹲著幾隻腳綁色帶的鴉，是今天要飛的。牠們歪頭看你，像在估你身上有幾兩。');
  d(O.BEI_FISH, '比大小的冰洞', '#0e2a3a', '冰面上鑿開的兩個洞，各插一根短竿；中間一張小凳上擺著一桿秤。各釣一尾，比誰的長。');
})();

/* ---------- 面板上的零件 ---------- */
// 摔跤的人：側身、朝右（flip 朝左）。lean −1 後仰 … 1 前傾；crouch 預備（壓低）；down 倒地。s 倍
function beiWrestler(g, x, y, o) {
  const s = o.s || 4, im = eeWres(o.cloth || '#1e1e26', o.skin || '#d8a878', o.hair || '#1e1e22', o.crouch);
  g.save(); g.translate(x, y); if (o.flip) g.scale(-1, 1); g.rotate(o.down ? -Math.PI / 2 * 0.92 : (o.lean || 0) * 0.32);
  eePut(g, im, -13 * s, -31 * s, s); g.restore();
}
// 冰上的石頭（俯視）：圓的灰石、上面一個色把手；r 是畫面上的半徑
function beiStone(g, x, y, r, mine) { const c = eeStoneCv(r, mine); eePut(g, c, x - (c.width >> 1) * 2, y - (c.width >> 1) * 2, 2); }
// 鴉（朝右；f 0 蹲著、1 翅膀舉起、2 翅膀壓下）＋腳上的色帶；s 倍
function beiCrow(g, x, y, band, f, s) { const k = Math.max(1, Math.round((s || 3) * 2 / 3)); eePut(g, eeCrow(band, f), x - 11 * k, y - 10 * k, k); }
// 冰鱒（朝右）：len 寸決定畫多長
function beiFish(g, x, y, len) { const c = eeTrout(Math.max(1, Math.round(len))); eePut(g, c, Math.round(x - c.width), Math.round(y - c.height), 2); }
