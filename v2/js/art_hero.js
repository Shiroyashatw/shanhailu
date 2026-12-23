'use strict';
/* V2-PB 大件與火光：爐照屋子選圖（鍛爐／磚灶／小藥爐）、鐵鋪與客棧的附屬擺設（物件 990–1000）、
 * 白天室內爐火的暖光、煙囪與鍋上的煙和蒸氣。擺設跟著地圖蓋（換圖、讀檔都重蓋），所以舊存檔也長得出來。 */
Object.assign(O, { BELLOWS: 990, COALBASK: 991, QUENCH: 992, TOOLRACK: 993, GRIND: 994, FIREWOOD: 995, WATERJAR: 996, WINEJARS: 997, STEAMER: 998, CHOPBLOCK: 999, TEABASK: 1000 });
(function () {
  const d = (id, n, t, mini) => { ODEF[id] = { n, b: true, s: false, l: 0, t, mini }; };
  d(O.BELLOWS, '風箱', '木頭風箱，拉桿磨得發亮。一推一拉，爐裡的炭就紅一層。', '#6e4a33');
  d(O.COALBASK, '煤筐', '竹筐裡裝滿了打碎的煤，筐底漏下一圈黑灰。', '#2e2b3a');
  d(O.QUENCH, '淬火桶', '桶裡的水黑得看不見底，浮著一層鐵屑。', '#4a4758');
  d(O.TOOLRACK, '工具架', '火鉗、大小錘子、銼刀掛在牆上的木架，各有各的釘子。', '#6e4a33');
  d(O.GRIND, '磨刀輪', '腳踏的磨刀石輪，底下的水槽裡積著灰色的石漿。', '#6c6a7c');
  d(O.FIREWOOD, '柴堆', '劈好的柴碼得整整齊齊，堆到齊腰高。', '#8a6145');
  d(O.WATERJAR, '水缸', '一口大水缸，缸沿擱著木瓢。', '#4a5a6a');
  d(O.WINEJARS, '酒罈', '幾罈封著紅紙的燒酒，泥封還沒開。', '#8a3a2a');
  d(O.STEAMER, '蒸籠', '疊得老高的竹蒸籠，縫裡冒著白氣，聞得到麵香。', '#c9b088');
  d(O.CHOPBLOCK, '案板', '厚木案板上一把菜刀、半顆白菜。刀痕密密麻麻。', '#8f6040');
  d(O.TEABASK, '茶簍', '竹簍裡裝著粗茶葉，壓得結結實實。', '#6a7a4a');
})();

// 哪一棟有哪些（[x, y, 物件]）；格子是空的才放（別的系統先放了東西就讓）。爐、櫃台、箱子都要留一格摸得到（tests/hero.js 會查）
const HERO_PUT = {
  wild: [[98, 23, O.BELLOWS], [97, 25, O.COALBASK], [97, 26, O.QUENCH], [101, 23, O.TOOLRACK],   // 石記鐵鋪
    [98, 14, O.CHOPBLOCK]],   // 老窯客棧（醃缸在灶下那格，jianwen.js）。只放案板：柴堆、水缸排在灶邊會把客房門前夾成一格寬（tests/town.js 的屋內夾道）
  guandao: [[13, 42, O.QUENCH], [12, 44, O.COALBASK], [12, 46, O.GRIND], [15, 42, O.TOOLRACK],   // 渡陰軍械坊
    [30, 25, O.WINEJARS],   // 關下酒肆（灶邊只剩掌櫃的站位，柴與缸放不下）
    [71, 31, O.FIREWOOD], [72, 31, O.TEABASK]],   // 官道驛站的茶爐
  zhenxi: [[65, 36, O.WATERJAR], [66, 36, O.STEAMER]]   // 西城客棧：櫃台後面那排（爐兩邊都是走道，放不下）
};
// 爐照屋子選圖：鐵鋪、軍械坊、洪爐會＝鍛爐；客棧、酒肆＝灶；其餘＝小藥爐。牆在右邊就用左右相反的那張
function heroFurnaceVar(k) {
  const b = BLD[ZN[k]], id = b ? b.id : '', kind = /smith|forge/.test(id) ? 0 : /inn/.test(id) ? 1 : 2;
  const x = k % MW, wallR = x < MW - 1 && isWallObj(OB[k + 1]) && !(x > 0 && isWallObj(OB[k - 1]));
  return kind + (wallR ? 3 : 0);
}
function heroPlace(id) {
  for (const [x, y, o] of HERO_PUT[id] || []) { const k = K(x, y); if (!OB[k]) { OB[k] = o; delete OVAR[k]; } }
  for (let k = 0; k < MW * MH; k++) if (OB[k] === O.FURNACE) OVAR[k] = heroFurnaceVar(k);
}
for (const id of ['wild', 'guandao', 'zhenxi']) { const b0 = MAPS[id].build; MAPS[id].build = function () { const r = b0.apply(this, arguments); heroPlace(id); return r; }; }
{ const B0 = buildWorld; buildWorld = function () { const r = B0.apply(this, arguments); heroPlace('wild'); return r; }; }   // 開局直接叫 buildWorld（input.js）；MAPS.wild.build 不換（renlu.js 包在它外面）

function buildHeroSprites() {
  const WD = ['#3d2a3a', '#674233', '#8f6040', '#b5804f', '#dcae72'], IR = ['#2e2b3a', '#4a4758', '#6c6a7c', '#9c9aac', '#d8d4cc'];
  const sh = (g, x, y, w) => { R(g, 'rgba(20,16,30,.24)', x, y, w, 2); R(g, 'rgba(20,16,30,.18)', x + 1, y + 2, w - 2, 1); };
  const hoop = (g, x, y, w) => { R(g, IR[1], x, y, w, 1); R(g, IR[3], x + 1, y, 2, 1); };
  // 風箱：長方木箱，右邊一根拉桿，左邊一截鐵管接到爐
  defObj(O.BELLOWS, 16, 18, 1, 1, DDD.BELLOWS);
  // 煤筐：竹編筐，滿出來的煤塊
  defObj(O.COALBASK, 16, 14, 1, 1, DDD.COALBASK);
  // 淬火桶：木桶、黑水、斜插一把火鉗
  defObj(O.QUENCH, 16, 18, 1, 1, DDD.QUENCH);
  // 工具架：靠北牆的木板，掛火鉗、錘、銼
  defObj(O.TOOLRACK, 16, 26, 1, 1, DDD.TOOLRACK);
  // 磨刀輪：木架上一個石輪，下面水槽
  defObj(O.GRIND, 16, 18, 1, 1, DDD.GRIND);
  // 柴堆：劈開的木柴從截面看是一圈樹皮、裡面淺色的木頭，碼成三層
  defObj(O.FIREWOOD, 16, 18, 1, 1, DDD.FIREWOOD);
  // 水缸：深色釉的大缸、木蓋半開、一把瓢
  defObj(O.WATERJAR, 16, 18, 1, 1, DDD.WATERJAR);
  // 酒罈：三只封紅紙的罈子
  defObj(O.WINEJARS, 16, 18, 1, 1, DDD.WINEJARS);
  // 蒸籠：竹蒸籠疊三層，蓋縫冒氣
  defObj(O.STEAMER, 16, 22, 1, 4, DDD.STEAMER);
  // 案板：廚房的長案，砧板、菜刀、白菜
  defObj(O.CHOPBLOCK, 16, 16, 1, 1, DDD.CHOPBLOCK);
  // 茶簍：兩只竹簍，一只掀開看得到茶葉
  defObj(O.TEABASK, 16, 16, 1, 1, DDD.TEABASK);
}
{ const b0 = buildObjSprites; buildObjSprites = function () { b0(); buildHeroSprites(); }; }

/* ---------- 火光與煙（render.js draw 在光影之前叫） ---------- */
// 白天室內：爐、灶、茶爐、藥爐四周兩三格暖光，會閃（夜裡淡掉，交給原本的燈光）；煙囪、鍋、窯頂冒煙與蒸氣
const HERO_FIRE = () => [O.FURNACE, O.STOVE, O.MSTOVE];
function heroFx(now, x0, y0, x1, y1, na) {
  const fires = HERO_FIRE(), day = Math.max(0, 1 - na / .5);
  for (const L of LIGHTS) {
    if (L.x < x0 - 3 || L.x > x1 + 3 || L.y < y0 - 3 || L.y > y1 + 3) continue;
    const k = K(L.x | 0, L.y | 0), o = OB[k], cx = L.x * 16 + 8 - camx, cy = L.y * 16 - camy;
    if (fires.includes(L.o) && ZN[k] >= 0 && day > 0) {
      const fl = 1 + Math.sin(now / 83 + L.x) * .05 + Math.sin(now / 31 + L.y) * .03, r = 2.6 * 16 * fl, gy = cy + 10;
      const gr = vg.createRadialGradient(cx, gy, 0, cx, gy, r); gr.addColorStop(0, `rgba(255,150,60,${.4 * day * fl})`); gr.addColorStop(.45, `rgba(255,120,50,${.16 * day})`); gr.addColorStop(1, 'rgba(255,120,50,0)');
      vg.globalCompositeOperation = 'lighter'; vg.fillStyle = gr; vg.fillRect(cx - r, gy - r, r * 2, r * 2); vg.globalCompositeOperation = 'source-over';
    }
    let sx = null, sy, steam = 0;
    if (o === O.FURNACE) { const v = OVAR[k] | 0, m = v >= 3 ? -1 : 1; if (v % 3 === 0) { sx = cx; sy = cy - 20; } else if (v % 3 === 1) { sx = cx - 5 * m; sy = cy - 14; heroPuff(now, cx + 2 * m, cy, k + 7, 1); } else { sx = cx; sy = cy; steam = 1; } }
    else if (o === O.KILN) { sx = cx + 8; sy = cy - 24; }
    else if (o === O.STEAMER) { sx = cx; sy = cy - 6; steam = 1; }
    if (sx !== null) heroPuff(now, sx, sy, k, steam);
  }
}
// 一縷煙：五團，每團從出口往上飄、往右偏一點、慢慢變大變淡
function heroPuff(now, x, y, seed, steam) {
  for (let i = 0; i < 6; i++) {
    const t = (now / (steam ? 1300 : 2300) + i / 6 + (seed % 7) / 7) % 1, px = Math.round(x + Math.sin(t * 4 + i + seed) * 1.5 + t * 5 - 1), py = Math.round(y - t * (steam ? 14 : 26)), s = t < .3 ? 2 : t < .7 ? 3 : 4;
    vg.fillStyle = steam ? `rgba(240,244,248,${.6 * (1 - t)})` : `rgba(206,202,214,${.8 * (1 - t * .8)})`; vg.fillRect(px - (s >> 1), py, s, s - (t < .3 ? 0 : 1));
  }
}
