'use strict';
/* 第 38 批 8A 自己的家：物件編號與畫。規則在 home.js（宅地、買房、睡）、home_furn.js（家具表、佈置）。
 * 編號：8A 用 6800–6819；8B 6820–6879；8C 6880–6899；8D 6900–6919；8E 6920–6939；8F 6940–6969（api_8A.md）。
 * 家具的物件名字、擋不擋路、光由 home_furn.js homeFurn 照家具表寫進 ODEF；這裡只畫。
 * 寬的家具（佔兩格以上）：本體放在佔的那一塊的左下格，圖從那格往右、往上畫（ox 0、oy 往上）；其餘格放 O.HM_PART（home_furn.js）。
 * 轉向用變體：0 是家具表寫的方向，1 是轉過的（OVAR）。 */
Object.assign(O, { HM_SIGN: 6800, HM_SHUT: 6801, HM_PART: 6802, HM_RUG: 6809,
  HM_BED_OLD: 6810, HM_BED_WOOD: 6811, HM_BOX_OLD: 6812, HM_BOX_WOOD: 6813, HM_TABLE: 6814, HM_CHAIR: 6815, HM_LAMP: 6816, HM_STOVE: 6817, HM_HY_VASE: 6818, HM_HY_HEATER: 6819 });
ODEF[O.HM_SIGN] = { n: '木牌', b: true, s: false, l: 0, t: '' };
ODEF[O.HM_SHUT] = { n: '門', b: true, s: false, l: 0, t: '' };
ODEF[O.HM_PART] = { n: '', b: true, s: false, l: 0, t: '' };   // 名字、說明、用法都照本體那格（home_furn.js 包 wideRoot）
ODEF[O.HM_RUG] = { n: '地毯', b: false, s: false, l: 0, t: '' };   // 只給佈置那一排的圖示、影子用；擺上去是地面（G.CARPET）

// 拿現成物件的某一個變體當圖（art_xikou.js 的寫法）：舊床、舊箱、桌、椅、灶
function hmAlias(id, src, v) {
  Object.defineProperty(OBJSPR, id, { configurable: true, get: () => { const s = OBJSPR[src]; return s && { ox: s.ox, oy: s.oy, w: s.w, ms: s.ms, v: [s.v[v % s.v.length]] }; } });
}
hmAlias(O.HM_BED_OLD, O.BED, 1); hmAlias(O.HM_BOX_OLD, O.CHEST, 0); hmAlias(O.HM_TABLE, O.TABLE, 3); hmAlias(O.HM_CHAIR, O.CHAIR, 0); hmAlias(O.HM_STOVE, O.FURNACE, 1);

function hmSprites() {
  const sh = (g, x, y, w) => { R(g, 'rgba(20,16,30,.2)', x + 1, y - 1, w - 2, 1); R(g, 'rgba(20,16,30,.26)', x, y, w, 2); };
  const WD = ['#3d2a3a', '#6e4a33', '#8a6145', '#a87a52', '#c99a68'];
  // 待售木牌：一根樁上釘一塊板。0 待售（貼一張紅紙「售」）；1 買了：深色門牌，刻兩行金字（你的名字）
  defObj(O.HM_SIGN, 16, 22, 2, 1, DDD.HM_SIGN);
  // 木床：直放（頭朝北，佔上下兩格）與橫放（頭朝西，佔左右兩格）。床架、枕、深藍的被
  const Q = ['#2a3a5a', '#3a5078', '#4a6898', '#6a88b8', '#9ab0d0'];
  defObj(O.HM_BED_WOOD, 32, 34, 2, 1, DDD.HM_BED_WOOD);
  OBJSPR[O.HM_BED_WOOD].ox = 0;
  // 木箱：比舊箱深一色的木頭，兩道鐵箍、一把銅扣
  defObj(O.HM_BOX_WOOD, 16, 15, 1, 1, DDD.HM_BOX_WOOD);
  // 油燈：細木架上一盞陶燈，燈芯兩格閃
  defObj(O.HM_LAMP, 16, 22, 1, 4, DDD.HM_LAMP);
  // 地毯（圖示與影子）：暗紅底、米色邊、中間一朵團花
  defObj(O.HM_RUG, 32, 16, 1, 1, DDD.HM_RUG);
  OBJSPR[O.HM_RUG].ox = 0;
  // 窯變瓷瓶（灰窯鎮）：細頸大肚，釉從天青流到窯紅
  defObj(O.HM_HY_VASE, 16, 22, 1, 1, DDD.HM_HY_VASE);
  // 小窯爐暖爐（灰窯鎮）：縮小的饅頭窯，磚砌，窯口透紅光
  defObj(O.HM_HY_HEATER, 16, 22, 1, 4, DDD.HM_HY_HEATER);
}
{ const b0 = buildObjSprites; buildObjSprites = function () { b0(); hmSprites(); }; }

// 圖示（佈置那一排）：物件第一個變體第一格，縮放塞進 32×32
const HM_ICO = new Map();
function hmIconURL(o) {
  if (HM_ICO.has(o)) return HM_ICO.get(o);
  const s = OBJSPR[o]; if (!s) return '';
  const im = s.v[0][0], k = Math.max(1, Math.floor(32 / Math.max(im.width, im.height))), [c, g] = mkc(32, 32), w = im.width * k, h = im.height * k;
  g.imageSmoothingEnabled = false; const fit = Math.min(1, 32 / Math.max(w, h)); g.drawImage(im, (32 - w * fit) / 2, (32 - h * fit) / 2, w * fit, h * fit);
  const u = c.toDataURL(); HM_ICO.set(o, u); return u;
}

/* ---------- 牆與門：各處宅子的樣式（home.js HOME_STYLE）。宅子的牆一律放 O.WALL_S（擋視線），畫的時候換成那一處的色 ---------- */
// 換色時先把 CUR_MAP 拿掉：各圖自己包的 drawWall（寒淵、鎮北…）看 CUR_MAP 換自己的色，不能蓋過宅子的
function hmWithStyle(tx, ty, fn) {
  const st = typeof homeStyleAt === 'function' && homeStyleAt(tx, ty); if (!st) return fn();
  const P0 = WALLPAL[O.WALL_S], c0 = CUR_MAP; WALLPAL[O.WALL_S] = st.wall; CUR_MAP = null;
  try { return fn(); } finally { WALLPAL[O.WALL_S] = P0; CUR_MAP = c0; }
}
{ const dw = drawWall; drawWall = function (g, type, sx, sy, tx, ty, southWall, win) { return hmWithStyle(tx, ty, () => dw(g, type, sx, sy, tx, ty, southWall, win)); }; }
{ const dd = drawDoor; drawDoor = function (g, sx, sy, open, tx, ty, wall, locked, sign) { return hmWithStyle(tx, ty, () => dd(g, sx, sy, open, tx, ty, wall, locked, sign)); }; }
// 鎖著的門（還沒買）：照一般的門畫成上鎖，門上貼一張紅紙
{ const d0 = drawObj; drawObj = function (o, x, y, k, fr) {
  if (o !== O.HM_SHUT) return d0(o, x, y, k, fr);
  const sx = x * 16 - camx, sy = y * 16 - camy; drawDoor(vg, sx, sy, false, x, y, O.WALL_S, true, null);
  R(vg, OUT, sx + 4, sy + 3, 6, 7); R(vg, '#c8402a', sx + 5, sy + 4, 4, 5); R(vg, '#f4e6c8', sx + 6, sy + 5, 2, 1); R(vg, '#f4e6c8', sx + 6, sy + 7, 2, 1);
}; }

// 「佈置」鈕的圖示（home_furn.js hmBtnSync）：窯磚牆上一扇門、門邊一盞燈，32×32
let HM_HOUSE = '';
function hmHouseIcon() {
  if (HM_HOUSE) return HM_HOUSE;
  const [c, g] = mkc(32, 32), BK = ['#b87461', '#9a5d4c', '#7a4638'];
  R(g, OUT, 3, 6, 26, 23); for (let y = 7; y < 28; y++) for (let x = 4; x < 28; x++) R(g, y % 4 === 2 || (x + (((y / 4) | 0) % 2) * 3) % 6 === 0 ? BK[2] : y < 10 ? BK[0] : BK[1], x, y, 1, 1);
  R(g, OUT, 11, 13, 10, 16); R(g, '#6e4a33', 12, 14, 8, 15); R(g, '#8a6145', 12, 14, 8, 2); R(g, '#3d2a3a', 16, 14, 1, 15); R(g, '#e8c45a', 18, 21, 1, 2);
  R(g, OUT, 23, 12, 4, 6); R(g, '#f6b23c', 24, 13, 2, 4); R(g, '#fff1b0', 24, 14, 1, 2);
  HM_HOUSE = c.toDataURL(); return HM_HOUSE;
}
