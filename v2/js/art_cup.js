'use strict';
/* V2-0A 大賽的畫：大賽榜（地圖物件）、比賽日的彩旗、三座獎盃（家具，也是背包裡的物品圖）、面板上的小圖。規則在 cup.js，頭三場在 cup_base.js。
 * 物件 7600–7649：7600 大賽榜、7601 彩旗（變體 0–3 四種顏色）、7602 酒王罈、7603 金骰盅、7604 銅靴；7605–7649 留給以後。
 * 第二波的獎盃畫在自己的 art 檔（自己的區段），用 cupTrophy(物件) 拿面板上的大圖。 */
Object.assign(O, { CUP_BOARD: 7600, CUP_FLAG: 7601, CUP_T_JAR: 7602, CUP_T_DICE: 7603, CUP_T_BOOT: 7604 });
const CUP_FLAGC = ['#c8302a', '#e8c040', '#2a6a9a', '#3a8a4a'];

function buildCupSprites() {
  const shadow = (g, x, y, w) => { R(g, 'rgba(20,16,30,.22)', x + 1, y, w - 2, 1); R(g, 'rgba(20,16,30,.28)', x, y + 1, w, 1); };
  const wood = ['#3a2618', '#5a3c26', '#7a5434', '#9a7048'];
  // 大賽榜：兩根柱撐一塊大木板，板上貼紅紙（寫著字）、角上畫一只金盃
  defObj(O.CUP_BOARD, 16, 28, 1, 1, XGD.CUP_BOARD);
  // 彩旗：一根竹竿、一面三角旗（兩格飄），四種顏色
  defObj(O.CUP_FLAG, 16, 30, 4, 2, XGD.CUP_FLAG);
  // 酒王罈：一只大酒罈，紅布封口、貼一張「王」字
  defObj(O.CUP_T_JAR, 16, 20, 1, 1, XGD.CUP_T_JAR);
  // 金骰盅：圓盅倒扣在金盤上，盤邊兩顆骰
  defObj(O.CUP_T_DICE, 16, 18, 1, 1, XGD.CUP_T_DICE);
  // 銅靴：一雙銅鑄的短靴，立在木座上
  defObj(O.CUP_T_BOOT, 16, 18, 1, 1, XGD.CUP_T_BOOT);
  for (const o of [O.CUP_BOARD, O.CUP_FLAG]) OBJSPR[o].ox = 0;
}
{ const br0 = buildRoadSprites; buildRoadSprites = function () { br0(); buildCupSprites(); }; }
(function () {
  const d = (id, n, mini, t) => { ODEF[id] = { n, b: true, s: false, l: 0, t, mini }; };
  d(O.CUP_BOARD, '大賽榜', '#b8302a', '兩根柱撐一塊大木板，紅紙上寫著日子、怎麼比、對手和獎。');
  d(O.CUP_FLAG, '彩旗', '#e8c040', '竹竿上一面三角彩旗，比賽日才插。');
  d(O.CUP_T_JAR, '酒王罈', '#9a6234', '');
  d(O.CUP_T_DICE, '金骰盅', '#e8c040', '');
  d(O.CUP_T_BOOT, '銅靴', '#a8682c', '');
})();

/* ---------- 面板上的圖 ---------- */
// 獎盃的大圖（家具的畫放大），dataURL
const cupTrophy = (o, sc) => bxURL('cupt' + o + '_' + (sc || 4), 16 * (sc || 4), 28 * (sc || 4) / 2 + 8, (g) => {
  const s = OBJSPR[o], c = s && s.v[0][0]; if (!c) return; g.imageSmoothingEnabled = false; const k = sc || 4; g.drawImage(c, 0, Math.max(0, 14 * k + 8 - c.height * k), c.width * k, c.height * k);
});
// 人頭小圖：格子用
const cupFace = (key, look) => bxURL('cupf_' + key, 32, 32, (g) => portrait(g, look, 0, 0, 2, false, 'calm'));
// 你自己的小圖
const cupMeFace = () => bxURL('cupme_' + JSON.stringify(plook()).length, 32, 32, (g) => portrait(g, plook(), 0, 0, 2, true, 'calm'));
// 獎盃當物品的圖：家具的畫縮進 16×16
const cupIcon = (o) => () => { const [c, g] = mkc(16, 16), s = OBJSPR[o], v = s && s.v[0][0]; if (v) { g.imageSmoothingEnabled = false; const k = Math.min(16 / v.width, 16 / v.height); g.drawImage(v, (16 - v.width * k) / 2, 16 - v.height * k, v.width * k, v.height * k); } return c; };
Object.assign(ICON_FIX, { cup_t_jw: cupIcon(O.CUP_T_JAR), cup_t_dw: cupIcon(O.CUP_T_DICE), cup_t_yz: cupIcon(O.CUP_T_BOOT) });
