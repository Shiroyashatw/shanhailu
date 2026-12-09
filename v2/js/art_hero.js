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
  defObj(O.BELLOWS, 16, 18, 1, 1, (g) => {
    sh(g, 1, 15, 14);
    R(g, OUT, 2, 4, 13, 12); R(g, WD[2], 3, 5, 11, 10); R(g, WD[3], 3, 5, 11, 3); R(g, WD[4], 3, 5, 10, 1); R(g, WD[1], 3, 8, 11, 1); R(g, WD[1], 12, 9, 2, 6); R(g, '#3d2a3a', 3, 14, 11, 1);
    for (const x of [6, 9]) R(g, WD[1], x, 9, 1, 5);
    R(g, OUT, 0, 9, 3, 3); R(g, IR[2], 0, 10, 3, 1); R(g, IR[3], 0, 10, 1, 1);   // 出風口
    R(g, OUT, 13, 1, 3, 9); R(g, WD[3], 14, 2, 1, 7); R(g, OUT, 11, 0, 5, 3); R(g, WD[4], 12, 1, 3, 1);   // 拉桿與握把
    for (const [x, y] of [[4, 6], [12, 6]]) R(g, IR[3], x, y, 1, 1);
  });
  // 煤筐：竹編筐，滿出來的煤塊
  defObj(O.COALBASK, 16, 14, 1, 1, (g) => {
    sh(g, 2, 11, 12);
    R(g, OUT, 2, 5, 12, 8); R(g, '#a8844e', 3, 6, 10, 6); for (let y = 6; y < 12; y++) for (let x = 3; x < 13; x++) if ((x + y * 2) % 4 === 0) R(g, '#7a5a34', x, y, 1, 1); R(g, '#c9a86a', 3, 6, 10, 1); R(g, '#5a4028', 12, 7, 1, 5);
    blob(g, 8, 5, 5.4, 3.2, 93, ['#15131a', '#23202a', '#34303c', '#4a4654']); for (const [x, y] of [[5, 3], [8, 2], [10, 4]]) R(g, '#7a7590', x, y, 1, 1);
  });
  // 淬火桶：木桶、黑水、斜插一把火鉗
  defObj(O.QUENCH, 16, 18, 1, 1, (g) => {
    sh(g, 2, 15, 12);
    R(g, OUT, 2, 4, 12, 13); R(g, WD[2], 3, 7, 10, 9); R(g, WD[3], 3, 7, 3, 9); R(g, WD[1], 11, 7, 2, 9); hoop(g, 3, 9, 10); hoop(g, 3, 14, 10);
    R(g, WD[3], 3, 5, 10, 2); R(g, '#1e2a34', 4, 5, 8, 2); R(g, '#3f5a6a', 5, 5, 3, 1); R(g, '#8fb0bc', 6, 5, 1, 1);
    R(g, OUT, 9, 0, 3, 7); R(g, IR[2], 10, 1, 1, 6); R(g, IR[3], 10, 1, 1, 2); R(g, IR[2], 11, 0, 1, 1);
  });
  // 工具架：靠北牆的木板，掛火鉗、錘、銼
  defObj(O.TOOLRACK, 16, 26, 1, 1, (g) => {
    R(g, OUT, 0, 2, 16, 16); R(g, WD[2], 1, 3, 14, 14); R(g, WD[3], 1, 3, 14, 1); R(g, WD[4], 1, 3, 1, 13); R(g, WD[1], 14, 4, 1, 13); R(g, WD[1], 1, 10, 14, 1);
    for (const x of [3, 7, 11]) R(g, IR[3], x, 4, 1, 1);
    R(g, IR[2], 2, 5, 1, 11); R(g, IR[2], 4, 5, 1, 11); R(g, IR[3], 2, 5, 1, 4); R(g, IR[1], 3, 14, 1, 2);   // 火鉗
    R(g, WD[3], 7, 6, 1, 10); R(g, OUT, 5, 5, 5, 3); R(g, IR[3], 6, 6, 3, 1);   // 錘
    R(g, WD[3], 11, 6, 1, 4); R(g, IR[2], 11, 10, 1, 6); R(g, IR[3], 11, 10, 1, 2); R(g, OUT, 10, 5, 3, 1);   // 銼
    R(g, OUT, 2, 18, 12, 7); R(g, WD[1], 3, 19, 10, 5); R(g, WD[2], 3, 19, 10, 1);   // 底下的工具箱
    R(g, IR[1], 4, 21, 3, 2); R(g, IR[3], 4, 21, 1, 1); R(g, IR[1], 9, 21, 3, 1);
  });
  // 磨刀輪：木架上一個石輪，下面水槽
  defObj(O.GRIND, 16, 18, 1, 1, (g) => {
    sh(g, 1, 15, 14);
    R(g, OUT, 1, 11, 14, 5); R(g, WD[2], 2, 12, 12, 3); R(g, '#6a7480', 3, 12, 10, 1); R(g, '#3d2a3a', 2, 14, 12, 1);   // 水槽
    for (const x of [2, 12]) { R(g, OUT, x, 6, 2, 6); R(g, WD[3], x, 6, 1, 5); }
    for (let y = 0; y < 12; y++) for (let x = 0; x < 12; x++) { const dx = x - 5.5, dy = y - 5.5, r = Math.hypot(dx, dy); if (r > 5.8) continue; R(g, r > 5 ? OUT : dx + dy < -3 ? IR[4] : dx + dy > 3 ? IR[1] : (r | 0) % 2 ? IR[3] : IR[2], 2 + x, 0 + y, 1, 1); }
    R(g, OUT, 7, 5, 2, 2); R(g, WD[2], 0, 5, 16, 1); R(g, WD[4], 0, 5, 3, 1); R(g, OUT, 14, 4, 2, 3);   // 軸、搖把
  });
  // 柴堆：劈開的木柴從截面看是一圈樹皮、裡面淺色的木頭，碼成三層
  defObj(O.FIREWOOD, 16, 18, 1, 1, (g) => {
    sh(g, 0, 15, 16);
    const LOG = ['.ooo.', 'obLbo', 'oLlLo', 'obLbo', '.ooo.'], C = [{ o: '#4a2c22', b: '#c9a070', L: '#e3c08e', l: '#8a6040' }, { o: '#5a3a26', b: '#b88a5a', L: '#d9b07a', l: '#7a5236' }];
    R(g, '#2a1e24', 1, 5, 14, 11);
    for (let r = 0; r < 3; r++) for (let i = 0; i < (r === 1 ? 2 : 3); i++) PX(g, LOG, C[(i + r) % 2], (r === 1 ? 3 : 0) + i * 5 + (r === 1 ? 0 : .5) | 0, 12 - r * 4);
    R(g, OUT, 1, 1, 14, 3); R(g, WD[2], 2, 2, 12, 1); R(g, WD[4], 3, 2, 5, 1); R(g, WD[1], 2, 3, 12, 1);   // 頂上橫擺一根
  });
  // 水缸：深色釉的大缸、木蓋半開、一把瓢
  defObj(O.WATERJAR, 16, 18, 1, 1, (g) => {
    sh(g, 2, 15, 12);
    for (let y = 4; y < 16; y++) { const w = y < 8 ? 12 + (y - 4) / 2 | 0 : y < 12 ? 14 : 14 - (y - 11) * 2; const x = 8 - (w >> 1); R(g, OUT, x - 1, y, w + 2, 1); R(g, '#3a4a5a', x, y, w, 1); R(g, '#5a6e80', x, y, 3, 1); R(g, '#2a3442', x + w - 3, y, 3, 1); }
    R(g, '#8fa8b8', 3, 6, 1, 4);
    R(g, OUT, 1, 2, 14, 4); R(g, '#1e2a34', 2, 3, 12, 2); R(g, '#4a7a96', 3, 3, 4, 1); R(g, '#a8d0e0', 4, 3, 1, 1);   // 缸口的水
    R(g, OUT, 8, 1, 7, 4); R(g, WD[3], 9, 2, 5, 2); R(g, WD[4], 9, 2, 5, 1);   // 半邊木蓋
    R(g, WD[1], 5, 0, 1, 4); R(g, OUT, 4, 3, 3, 2); R(g, WD[3], 5, 3, 1, 1);   // 瓢
  });
  // 酒罈：三只封紅紙的罈子
  defObj(O.WINEJARS, 16, 18, 1, 1, (g) => {
    sh(g, 0, 15, 16);
    const jar = (x, y, s) => {
      for (let j = 0; j < s + 2; j++) { const w = j < 2 ? s - 2 : j > s - 1 ? s - 2 : s; R(g, OUT, x + ((s - w) >> 1) - 1, y + j, w + 2, 1); R(g, '#7a4a2a', x + ((s - w) >> 1), y + j, w, 1); R(g, '#a8643a', x + ((s - w) >> 1), y + j, 2, 1); R(g, '#5a321e', x + ((s - w) >> 1) + w - 2, y + j, 2, 1); }
      R(g, OUT, x + 1, y - 3, s - 2, 3); R(g, '#d9c8a0', x + 2, y - 2, s - 4, 2); R(g, '#b0442e', x + 2, y - 1, s - 4, 1);   // 布封
      R(g, '#c8402a', x + 2, y + 3, s - 4, 3); R(g, '#e8c45a', x + (s >> 1) - 1, y + 4, 1, 1);   // 紅紙
    };
    jar(8, 6, 7); jar(1, 7, 7); jar(5, 10, 6);
  });
  // 蒸籠：竹蒸籠疊三層，蓋縫冒氣
  defObj(O.STEAMER, 16, 22, 1, 2, (g, v, f) => {
    sh(g, 1, 19, 14);
    R(g, OUT, 1, 17, 14, 3); R(g, '#3a3240', 2, 18, 12, 1);   // 爐座
    for (let i = 0; i < 3; i++) { const y = 13 - i * 4; R(g, OUT, 1, y - 1, 14, 5); R(g, '#c9b088', 2, y, 12, 3); R(g, '#e8d8a8', 2, y, 12, 1); R(g, '#9a8058', 2, y + 2, 12, 1); R(g, '#9a8058', 12, y, 2, 3); for (const x of [5, 9]) R(g, '#a8905e', x, y + 1, 1, 1); }
    R(g, OUT, 2, 2, 12, 3); R(g, '#b89a62', 3, 3, 10, 1); R(g, '#d9c08a', 3, 2, 8, 1); R(g, OUT, 7, 1, 2, 1);   // 蓋
    const a = 'rgba(240,244,246,.7)'; R(g, a, 4 + f, 0, 2, 1); R(g, a, 10 - f, 1, 1, 1);
  });
  // 案板：廚房的長案，砧板、菜刀、白菜
  defObj(O.CHOPBLOCK, 16, 16, 1, 1, (g) => {
    sh(g, 1, 13, 14);
    for (const x of [2, 12]) { R(g, WD[1], x, 9, 2, 6); R(g, '#3d2a3a', x + 1, 9, 1, 6); }
    R(g, OUT, 0, 2, 16, 9); R(g, WD[3], 1, 3, 14, 5); R(g, WD[4], 1, 3, 14, 1); R(g, WD[2], 1, 8, 14, 1); R(g, WD[1], 1, 9, 14, 1);
    R(g, OUT, 2, 3, 8, 5); R(g, '#c9a070', 3, 4, 6, 3); R(g, '#e3c08e', 3, 4, 5, 1); R(g, '#a8805a', 4, 6, 4, 1);   // 砧板
    R(g, IR[3], 4, 4, 3, 2); R(g, IR[4], 4, 4, 3, 1); R(g, '#3d2a3a', 7, 5, 2, 1);   // 菜刀
    R(g, OUT, 10, 1, 5, 6); R(g, '#7fb04a', 11, 2, 3, 3); R(g, '#e8ecd0', 11, 4, 3, 2); R(g, '#a8d06a', 11, 2, 1, 2);   // 白菜
  });
  // 茶簍：兩只竹簍，一只掀開看得到茶葉
  defObj(O.TEABASK, 16, 16, 1, 1, (g) => {
    sh(g, 0, 13, 16);
    const bask = (x, y, open) => { R(g, OUT, x, y, 8, 9); R(g, '#a8844e', x + 1, y + 1, 6, 7); for (let j = 1; j < 8; j++) for (let i = 1; i < 7; i++) if ((i + j) % 3 === 0) R(g, '#7a5a34', x + i, y + j, 1, 1); R(g, '#5a4028', x + 6, y + 2, 1, 6);
      if (open) { R(g, '#3f4a2a', x + 1, y + 1, 6, 2); R(g, '#6a7a3a', x + 2, y + 1, 2, 1); R(g, '#8a9a4a', x + 4, y + 2, 1, 1); } else { R(g, '#c9a86a', x + 1, y + 1, 6, 1); R(g, '#c8402a', x + 3, y + 3, 2, 3); } };
    bask(1, 5, 0); bask(7, 3, 1);
  });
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
