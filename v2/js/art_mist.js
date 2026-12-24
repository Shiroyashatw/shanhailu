'use strict';
/* V2-CC 紅霧潮的畫：紅霧妖（一團人形的紅霧、沒有腳、邊緣會散，三格飄動）、祭窟巫祝（骨面、羽冠、持骷髏杖），
 * 紅霧潮過後的血苔、霧蘭採集點。物件編號 220–229。敵人的畫不走 charSprite 的色盤：FOE_SPR 給 { mist: 代號 }，
 * render.js drawEnt 換成 mistSprite(代號, 時間)。 */
Object.assign(O, { GN_MOSS: 220, GN_ORCHID: 221 });
[[O.GN_MOSS, '血苔叢'], [O.GN_ORCHID, '霧蘭']].forEach(([id, n]) => { ODEF[id] = { n, b: true, s: false, l: 0, t: '' }; });
Object.assign(FOE_SPR, { wraith: { mist: 'wraith' }, shaman: { mist: 'shaman' } });

// f：時間（每 240 毫秒一格，可帶小數）；回傳 16×16 的畫布。畫在 art_beast2.js 的 CB['mist:…']，水裡的倒影、洞口坐著的巫祝從這裡拿
const mistSprite = (id, f) => cbImg({ mist: id }, Math.floor(f || 0) % 2 ? 's1' : 's0');

/* ---------- 採集點：血苔叢（骨頭上一團暗紅的苔，冒著細絲）、霧蘭（細莖頂上一朵白裡透紅的蘭） ---------- */
function buildMistSprites() {
  const shadow = (g, x, y, w) => { R(g, 'rgba(20,16,30,.18)', x + 1, y, w - 2, 1); R(g, 'rgba(20,16,30,.22)', x, y + 1, w, 1); };
  defObj(O.GN_MOSS, 16, 16, 2, 1, DDD.GN_MOSS);
  defObj(O.GN_ORCHID, 16, 16, 2, 1, DDD.GN_ORCHID);
}
