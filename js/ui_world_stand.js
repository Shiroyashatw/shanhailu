/* 《山海錄》DEV-ART2-c 輿圖立牌（SPEC-ART2 5.1 第 3、4、6 層；8.1）。須在 js/stage.js、js/icons_stand.js 之後載入。
 * 立牌是畫在舞台上的圖：點擊、名牌、此地與目的地的標記仍是 js/ui_world.js 的 DOM（.mnode 變成透明的可點區）。
 * ・對齊：ui_world.js 排好版面後把每個點的 DOM 框（相對原生座標的偏移與大小）交給 sync()；水墨底圖每次重畫（js/ui_world_ink.js 的 redraw，
 *   只在視角停下時）呼叫 place(視角) 把立牌擺到框底的中點（腳底）。拖曳縮放途中整張畫布用 CSS 移動，立牌跟著走，不重畫底圖。
 * ・大小：倍率 24 以上放大 3 倍、12–16 放大 2 倍、以下 1 倍；遠看（倍率 6 以下）只留城鎮級（SHL_STAND.TOWN），其他點由 DOM 畫一個小墨點。
 * ・時辰：影子由 SHL_STAGE.stand() 照時辰轉；黃昏與夜裡窗亮（立牌的夜版），夜裡窗邊加一圈淡淡的暖光（第 6 層，不跟著壓暗）。 */
'use strict';

(function () {
  const ST = window.SHL_STAGE, SS = window.SHL_STAND;
  if (!ST || !SS) return;
  const HX = 398, HY = 280;
  let LIST = [], LIVE = [];
  const scaleFor = (z) => (z >= 24 ? 3 : z >= 12 ? 2 : 1);
  const far = (z) => z <= 6;
  // 這個點在這個倍率要不要立牌（ui_world.js 也用它決定 DOM 要不要畫成小墨點）
  const shows = (id, z) => !far(z) || !!SS.TOWN[SS.artFor(id)];
  function sync(marks) { LIST = marks; }
  function clear() { LIVE.forEach((o) => o.remove()); LIVE = []; }
  function place(V) {
    clear();
    if (!ST.ready() || !LIST.length) return;
    const P = window.PIXI, ph = (ST.moodKey() || 'day').split('|')[0], lit = ph === 'night' || ph === 'dusk', k = scaleFor(V.z);
    LIST.forEach((m) => {
      if (!shows(m.id, V.z)) return;
      const art = SS.artFor(m.id), c = SS.canvas(art, { night: lit }), w = c.width * k, h = c.height * k;
      const fx = Math.round((m.x - V.cx) * V.z + HX + m.ox), fy = Math.round((m.y - V.cy) * V.z + HY + m.oy + m.h / 2);
      const s = ST.stand(c, fx, fy, { scale: k }); if (!s) return;
      s.shadow.alpha = Math.min(0.62, s.shadow.alpha * 1.45); s.shadow.height *= 1.3;   // 立牌腳下自帶一條地面，影子要再濃一點才看得出方向
      const glows = [];
      if (lit && SS.LIT[art]) SS.LIT[art].forEach((q) => {
        const g = new P.Sprite(ST.glow().texture); g.anchor.set(0.5); g.blendMode = 'add';
        g.position.set(fx - w / 2 + q[0] * k, fy - h + q[1] * k); g.width = g.height = (ph === 'night' ? 16 : 10) * k; g.alpha = ph === 'night' ? 0.55 : 0.3;
        ST.layer('light').addChild(g); glows.push(g);
      });
      LIVE.push({ id: m.id, x: fx - w / 2, y: fy - h, w, h, remove() { s.remove(); glows.forEach((g) => g.destroy()); } });
    });
  }
  window.SHL_MAP_STAND = {
    sync, place, clear, shows, scaleFor,
    list: () => LIVE.map((o) => ({ id: o.id, x: o.x, y: o.y, w: o.w, h: o.h })),   // 測試用：每張立牌在畫布上的位置（視角停下時＝地圖框內的座標）
  };
})();
