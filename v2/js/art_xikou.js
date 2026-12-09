'use strict';
/* V2-RA 溪口村的畫：物件編號 1090–1129。只畫灰窯鎮沒有的三樣（老槐樹、雞舍、拆下的車輪）與教學用的硬木棍圖示；
 * 木人樁、藥爐、乘黃車、晾的衣裳借別張圖的畫（另給編號，用法不一樣）。畫法照 art.js（俯視、16×16、左上受光）。 */
Object.assign(O, { XK_HUAI: 1090, XK_COOP: 1091, XK_AXLE: 1092, XK_DUMMY: 1093, XK_STOVE: 1094, XK_CART: 1095, XK_CLOTH: 1096 });
(function () {
  const d = (id, n, t, mini) => { ODEF[id] = { n, b: true, s: false, l: 0, t: t || '' }; if (mini) ODEF[id].mini = mini; };
  d(O.XK_HUAI, '老槐樹', '村口的老槐樹，樹身得兩個人才抱得過來。樹下的土被坐得發亮。', '#4f8233');
  d(O.XK_COOP, '雞舍', '竹子編的雞舍，裡頭鋪著乾草，聞得到雞屎味。', '#a87a4a');
  d(O.XK_AXLE, '拆下的車輪', '乘黃車的一隻輪子卸在地上，車軸斷成兩截。', '#6a4a2a');
  d(O.XK_DUMMY, '木人樁', '獵戶埋的木人樁，樁身纏著草繩，被打得坑坑疤疤。', '#8a5a36');
  d(O.XK_STOVE, '藥爐', '泥爐上坐著黑陶藥罐，一股苦味。', '#8a5a3a');
  d(O.XK_CART, '乘黃車', '', '#d0a040');
  d(O.XK_CLOTH, '晾的衣裳', '竹竿上晾著幾件粗布衣裳，被風吹得一鼓一鼓。', '#b8a888');
})();
// 借畫：取的時候才去拿（別張圖的畫在哪一支 build 裡先後不一定）
for (const [id, src] of [[O.XK_DUMMY, O.DUMMY], [O.XK_STOVE, O.MSTOVE], [O.XK_CART, O.COACH], [O.XK_CLOTH, O.CLOTH]]) Object.defineProperty(OBJSPR, id, { get: () => OBJSPR[src], configurable: true });

function buildXikouSprites() {
  const shadow = (g, x, y, w) => { R(g, 'rgba(20,16,30,.2)', x + 1, y, w - 2, 1); R(g, 'rgba(20,16,30,.26)', x, y + 1, w, 1); };
  const wood = ['#4a3020', '#6b4a2f', '#8a6440', '#a87e52'];
  const leaf = [['#5a7a3a', '#76a046', '#94c25a', '#b8dc78'], ['#3d6a2a', '#4f8233', '#67a03e', '#88bd52'], ['#8a6a24', '#b08a2e', '#d0a840', '#e8c860'], null][SEASON];
  // 老槐樹：寬兩格，粗短的樹身分兩枝，樹冠一大團；冬天光禿
  defObj(O.XK_HUAI, 32, 44, 1, 1, (g) => {
    shadow(g, 3, 40, 26);
    R(g, OUT, 12, 24, 9, 18); R(g, wood[1], 13, 25, 7, 16); R(g, wood[2], 13, 25, 2, 15); R(g, wood[0], 19, 25, 1, 16);
    R(g, wood[0], 15, 30, 1, 3); R(g, wood[0], 17, 35, 2, 1);   // 樹皮的裂紋
    R(g, OUT, 10, 40, 13, 2); R(g, wood[1], 11, 40, 3, 1); R(g, wood[1], 19, 40, 3, 1);   // 樹根
    R(g, wood[1], 9, 18, 5, 3); R(g, wood[1], 19, 17, 6, 3);   // 兩枝
    if (!leaf) { for (const [ex, ey] of [[4, 8], [28, 9], [16, 2], [9, 3], [23, 3]]) { let x = 16, y = 22; const n = Math.max(Math.abs(ex - x), Math.abs(ey - y)); for (let i = 0; i <= n; i++) R(g, '#5a4434', Math.round(x + (ex - x) * i / n), Math.round(y + (ey - y) * i / n), 1, 1); } return; }
    blob(g, 9, 17, 8.5, 8.5, 1091, leaf, 1); blob(g, 23, 16, 8.5, 9, 1092, leaf, 1); blob(g, 16, 12, 11.5, 11, 1093, leaf, 1);
    if (SEASON === 1) for (const [x, y] of [[7, 17], [13, 8], [22, 11], [26, 18], [17, 19], [10, 12]]) R(g, '#f4f0d8', x, y, 2, 1);   // 夏天開的白花
  });
  OBJSPR[O.XK_HUAI].ox = 0;
  // 雞舍：寬兩格，竹編的小屋，茅草頂，前面一個小門洞
  defObj(O.XK_COOP, 32, 26, 1, 1, (g) => {
    shadow(g, 1, 23, 30);
    R(g, OUT, 3, 11, 26, 13); R(g, '#a87a4a', 4, 12, 24, 11); for (let x = 5; x < 28; x += 3) R(g, '#8a5e34', x, 12, 1, 11); for (let y = 14; y < 23; y += 3) R(g, '#c0925a', 4, y, 24, 1);
    R(g, OUT, 13, 16, 7, 8); R(g, '#2a1c14', 14, 17, 5, 7);   // 門洞
    for (let y = 2; y < 12; y++) { const w = 15 - Math.round(Math.max(0, 7 - y) * 1.4); R(g, OUT, 16 - w - 1, y, (w + 1) * 2, 1); R(g, y < 5 ? '#e0c878' : y < 9 ? '#c8a858' : '#a88a40', 16 - w, y, w * 2, 1); }
    for (let x = 4; x < 28; x += 2) R(g, '#8a6a30', x, 9 + (x % 3), 1, 2);
    R(g, '#f4f0e6', 21, 20, 3, 2); R(g, '#d8433b', 23, 19, 1, 1);   // 門口探頭的雞
  });
  OBJSPR[O.XK_COOP].ox = 0;
  // 拆下的車輪：輪子平放、一截斷掉的車軸
  defObj(O.XK_AXLE, 16, 14, 1, 1, (g) => {
    shadow(g, 1, 12, 14);
    for (let y = 0; y < 12; y++) for (let x = 0; x < 14; x++) { const dx = (x + .5 - 7) / 6.5, dy = (y + .5 - 6) / 5, r = dx * dx + dy * dy; if (r > 1) continue; g.fillStyle = r > .6 ? (dy < 0 ? wood[3] : wood[1]) : r < .08 ? OUT : (Math.abs(dx) < .12 || Math.abs(dy) < .14) ? wood[2] : 'rgba(0,0,0,0)'; g.fillRect(x + 1, y, 1, 1); }
    R(g, OUT, 6, 9, 10, 3); R(g, wood[2], 7, 10, 8, 1); R(g, '#d8c8a0', 15, 9, 1, 3);   // 斷口
  });
}
{ const BR0 = buildRoadSprites; buildRoadSprites = function () { BR0(); buildXikouSprites(); }; }

// 獵戶給的硬木棍：長兵，跟鏽刃差不多；教學第五步裝上
ICONS.xk_stick = [['.......o', '......ob', '.....ob.', '....ob..', '...ob...', '..ob....', '.oa.....', 'oa......'], { o: '#3a2618', b: '#a87e52', a: '#6b4a2f' }];
SHL_DATA.ITEMS.xk_stick = { name: '硬木棍', g: '棍', slot: 'main', wtype: 'qiang', wt: 3, dmg: [4, 7], val: 4, ic: 'xk_stick' };
ITEMS.xk_stick = { n: '硬木棍', t: 'weapon', v: 4, w: 3, ic: 'xk_stick', slot: 'main', dmg: [4, 7], wtype: 'qiang', desc: '溪口村的獵戶削的棗木棍，打狼夠用了。' };
