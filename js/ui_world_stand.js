/* 《山海錄》輿圖上的地點（DEV-ART2-c 立牌 → DEV-ART2-e 水墨小景）。須在 js/stage.js、js/icons_stand.js、js/icons_ink.js 之後載入。
 * 小景是畫在舞台上的圖：點擊、名字、此地與目的地的標記仍是 js/ui_world.js 的 DOM（.mnode 是比小景略大的透明可點範圍）。
 * ・對齊：ui_world.js 排好版面後把每個點的 DOM 框（相對原生座標的偏移與大小）交給 sync()；水墨底圖每次重畫（js/ui_world_ink.js 的 redraw，
 *   只在視角停下時）呼叫 place(視角) 把小景擺到框底的中點（腳底）。拖曳縮放途中整張畫布用 CSS 移動，小景跟著走，不重畫。
 * ・哪一幅：沿用 SHL_STAND.artFor（灰窯原 15 區各一幅、關卡一款、暗路點一款、第二區借同類型）；畫法在 js/icons_ink.js（SHL_INKVIG），
 *   每個倍率畫一次並快取（canvas 依倍率 k 與解析度重畫，不放大像素）。
 * ・大小：倍率 24 以上 3.2 倍、16 是 2.5 倍、12 是 2 倍、8 是 1.4 倍、以下 1.1 倍；遠看（倍率 6 以下）只留城鎮級（SHL_STAND.TOWN），其他點由 DOM 畫一個小墨點。
 * ・時辰：腳下一抹淡墨影子照時辰轉（SHL_STAGE.stand）；黃昏與夜裡窗與燈點亮（小景的點燈版）、加一圈暖光。
 *   小景不跟底圖同一個調色：放在第 6 層「光」裡的一個容器，入夜照同一張表調色但只調五成五，夜裡仍讀得出輪廓（DEV-ART2-c 留下的「夜裡立牌整片偏暗」）。 */
'use strict';

(function () {
  const ST = window.SHL_STAGE, SS = window.SHL_STAND, IV = window.SHL_INKVIG, SD = window.SHL_STAGE_DATA;
  if (!ST || !SS || !IV) return;
  const HX = 398, HY = 280, NIGHT_K = 0.55;
  let LIST = [], LIVE = [], VG = null;
  const scaleFor = (z) => (z >= 24 ? 3.2 : z >= 16 ? 2.5 : z >= 12 ? 2 : z >= 8 ? 1.4 : 1.1);
  const far = (z) => z <= 6;
  // DEV-ART2-f：水墨輿圖拉開後（js/ink_geo.js）小景照規模分級放大縮小、城與村另有一幅；大片的地方（林、沼…）不畫小景，整片由底圖畫、整片可點
  const IG = () => (window.SHL_INKGEO && window.SHL_INKGEO.on() ? window.SHL_INKGEO : null);
  const artOf = (id) => (IG() && IG().art(id)) || SS.artFor(id);
  const kOf = (id, z) => scaleFor(z) * (IG() ? IG().mult(id) : 1);
  const isPatch = (id, z) => !far(z) && !!(IG() && IG().patch(id));
  // 這個點在這個倍率要不要小景（ui_world.js 也用它決定 DOM 要不要畫成小墨點）
  const shows = (id, z) => !isPatch(id, z) && (!far(z) || !!SS.TOWN[artOf(id)] || artOf(id) === 'st_city');
  const size = (id, z) => IV.size(artOf(id), kOf(id, z));
  // 可點範圍：比小景的畫略大（左右各多 5px、上面多 4px；底邊＝腳底）
  const box = (id, z) => { if (!shows(id, z)) return null; const k = kOf(id, z), s = size(id, z); return [Math.round(s[0] - 4 * k + 10), Math.round(s[1] + 4)]; };
  function sync(marks) { LIST = marks; }
  function clear() { LIVE.forEach((o) => o.remove()); LIVE = []; if (VG && VG.parent) VG.parent.removeChild(VG); }   // 容器也拿下：地方場景共用「光」層
  // 小景的調色：同一張時辰與天候表，時辰只調 NIGHT_K（五成五）
  const FILT = {};
  function moodFilter(key) {
    if (key in FILT) return FILT[key];
    const q = key.split('|'), a = SD.MOOD[q[0]], b = SD.WX[q[1]];
    const soft = a && { mul: a.mul && a.mul.map((v) => 1 - (1 - v) * NIGHT_K), add: a.add && a.add.map((v) => v * NIGHT_K), sat: a.sat === undefined ? undefined : 1 - (1 - a.sat) * NIGHT_K };
    let f = null; if (soft || b) { f = new window.PIXI.ColorMatrixFilter(); f.matrix = ST._t.matrix(soft, b); }
    return (FILT[key] = f);
  }
  function place(V) {
    clear();
    if (!ST.ready() || !LIST.length) return;
    const P = window.PIXI, key = ST.moodKey() || 'day|clear', ph = key.split('|')[0], lit = ph === 'night' || ph === 'dusk', k = scaleFor(V.z), res = ST.app().renderer.resolution;
    if (!VG) { VG = new P.Container(); VG.label = 'vign'; }
    ST.layer('light').addChildAt(VG, 0);
    const f = moodFilter(key); VG.filters = f ? [f] : null;
    LIST.slice().sort((a, b) => a.y - b.y).forEach((m) => {   // 後面（北）的先畫，前面的蓋在上面
      if (!shows(m.id, V.z)) return;
      const art = artOf(m.id), km = kOf(m.id, V.z), c = IV.canvas(art, km, { lit, res }), w = c._css[0], h = c._css[1];
      const fx = Math.round((m.x - V.cx) * V.z + HX + m.ox), fy = Math.round((m.y - V.cy) * V.z + HY + m.oy + m.h / 2);
      const s = ST.stand(c, fx, fy, { scale: 1 / res, smooth: true }); if (!s) return;
      VG.addChild(s.sprite);
      s.shadow.width *= 0.8; s.shadow.alpha *= 0.6;   // 水墨小景自帶一抹地，影子只是淡淡一層方向
      const glows = [];
      if (lit) IV.lit(art).forEach((q) => {
        const g = new P.Sprite(ST.glow().texture); g.anchor.set(0.5); g.blendMode = 'add';
        g.position.set(fx - w / 2 + q[0] * km, fy - h + q[1] * km); g.width = g.height = (ph === 'night' ? 8 : 6) * km; g.alpha = ph === 'night' ? 0.5 : 0.3;   // 光暈小一點：蓋太大會把屋頂的墨也提亮
        ST.layer('light').addChild(g); glows.push(g);
      });
      LIVE.push({ id: m.id, art, x: fx - w / 2, y: fy - h, w, h, remove() { s.remove(); glows.forEach((g) => g.destroy()); } });
    });
  }
  // 滑過可點範圍：名字跟著加重（範圍本身的淡墨暈是 CSS）
  function hot(v) {   // 整頁重繪後名字是新的節點：每次滑過都重設
    document.querySelectorAll('.wmap .mlabel.hot').forEach((e) => e.classList.remove('hot'));
    if (v) document.querySelectorAll('.wmap.st .mlabel[data-v="' + (window.CSS && CSS.escape ? CSS.escape(v) : v) + '"]').forEach((e) => e.classList.add('hot'));
  }
  document.addEventListener('pointerover', (e) => { const n = e.target.closest && e.target.closest('.wmap.st .mnode'); hot(n ? n.dataset.v : null); });
  window.SHL_MAP_STAND = {
    sync, place, clear, shows, scaleFor, box, size, isPatch, artOf, kOf,
    list: () => LIVE.map((o) => ({ id: o.id, art: o.art, ink: true, x: o.x, y: o.y, w: o.w, h: o.h })),   // 測試用：每幅小景在畫布上的位置（視角停下時＝地圖框內的座標）
  };
})();
