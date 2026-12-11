'use strict';
/* V2-PG 教學的第一段「西山道」：開場播完，人在西邊山裡出來的一條山道上，獨自一人，清早。圖照共用的 MW×MH，能走的只有中間約 44×14 的一條林間路，其餘是密林。
 * 由西往東一路擺著教學要撞的東西（流程在 tut.js）：路牌 → 路邊的樹（撿柴）→ 野莓叢 → 路北的空地（生火）→ 路上一根粗樹枝 → 瘸腿的小狼（tut.js 到那一步才放）
 * → 陷在路邊的乘黃車與車把式。走完搭他的車進溪口村（tut.js tutToVillage），這張圖就收掉（S.maps.xishan 刪掉）。
 * 天候：平常是陰天；教學到「生火」那一步下小雨（S.tut.rain），火生起來雨就停。不出天象、不擲大事件。 */

const XS_PY = (x) => 40 + Math.round(Math.sin((x - 34) / 7) * 2);   // 路的中線
const XS_ENTRY = [36, XS_PY(36)];
const XS_SIGN = [42, XS_PY(42) - 1];
const XS_BERRY = [[52, XS_PY(52) - 2], [54, XS_PY(54) + 2], [50, XS_PY(50) + 2]];
const XS_FIRE = [57, XS_PY(57) - 4];   // 路北的空地
const XS_BRANCH = [61, XS_PY(61)];
const XS_CUB = [66, XS_PY(66)];
const XS_CART = [71, XS_PY(71)];      // 寬兩格（71、72）
const XS_DRV = [70, XS_PY(70) + 1];

Object.assign(O, { XS_CART: 1136 });
ODEF[O.XS_CART] = { n: '陷住的乘黃車', b: true, s: false, l: 0, t: '', mini: '#d0a040' };
Object.defineProperty(OBJSPR, O.XS_CART, { get: () => OBJSPR[O.COACH], configurable: true });   // 借官道乘黃車的畫

// 路上撿的粗樹枝：跟獵戶的硬木棍同一個圖示，稍弱
SHL_DATA.ITEMS.xs_branch = { name: '粗樹枝', g: '棍', slot: 'main', wtype: 'qiang', wt: 2, dmg: [3, 5], val: 1, ic: 'xk_stick' };
ITEMS.xs_branch = { n: '粗樹枝', t: 'weapon', v: 1, w: 2, ic: 'xk_stick', slot: 'main', dmg: [3, 5], wtype: 'qiang', desc: '山道邊撿的一截粗樹枝，掂掂還算順手。' };
// 瘸腿的小狼：照灰髯狼，血少、咬得輕、跑不快
FOE.xs_cub = Object.assign({}, FOE.wolf, { name: '瘸腿的小狼', hp: 8, dmg: [1, 3], spd: 8, pat: ['atk', 'atk', 'guard'], base: 'wolf' });
FOE_SPR.xs_cub = FOE_SPR.wolf;
// 車把式：跟溪口村的是同一個人（同名同樣子），這張圖上另一份登記
{ const d = DEF.xk_driver; DEF.xs_driver = Object.assign({}, d, { id: 'xs_driver', map: 'xishan', pos: XS_DRV, bed: XS_DRV, sched: [[5, XS_DRV[0], XS_DRV[1], 0]], sleep: [23, 4],
  lines: ['這段路一下雨就爛，年年陷車。', '再往東三里就是溪口村。'] }); AFF_GIFT.xs_driver = AFF_GIFT.xk_driver; }

{ const W0 = SHL_TIME.weatherHere; SHL_TIME.weatherHere = (t, loc) => (S && mapId() === 'xishan' && !loc ? (S.tut && S.tut.rain ? 'rain' : 'overcast') : W0(t, loc)); }
{ const E0 = SHL_TIME.wxEventAt; SHL_TIME.wxEventAt = (a, b) => (b === undefined && S && mapId() === 'xishan' ? null : E0(a, b)); }
{ const D0 = dawn; dawn = function () {
  if (mapId() !== 'xishan') return D0();
  const o = window.EVT_OFF; window.EVT_OFF = 1;
  try { return D0(); } finally { window.EVT_OFF = o; }
}; }
FEST_PLACE.xishan = 'none';

function buildXishan() {
  GR = new Uint16Array(MW * MH).fill(G.DGRASS); OB = new Uint16Array(MW * MH); ROAD = new Uint8Array(MW * MH); ZN = new Int16Array(MW * MH).fill(-1); BIN = new Int16Array(MW * MH).fill(-1);
  const put = (x, y, o) => { if (inb(x, y)) OB[K(x, y)] = o; };
  // 能走的：路兩旁四、五格，加上路北生火的空地
  const open = (x, y) => x >= 34 && x <= 78 && (Math.abs(y - XS_PY(x)) + (vnoise(x / 3, y / 3, 1137) - .5) * 2.4 < 4.6 || mdist({ x, y }, { x: XS_FIRE[0], y: XS_FIRE[1] }) <= 3);
  for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) {
    const k = K(x, y), r = h2(x, y, 1138);
    if (!open(x, y)) { OB[k] = r < .6 ? O.TREE : O.PINE; continue; }
    GR[k] = r < .5 ? G.GRASS : G.DGRASS;
    if (y === XS_PY(x) || (x > 34 && y >= Math.min(XS_PY(x), XS_PY(x - 1)) && y <= Math.max(XS_PY(x), XS_PY(x - 1)))) { GR[k] = G.PATH; ROAD[k] = 1; continue; }   // 路一格寬，轉彎處補一格連起來
    if (Math.abs(y - XS_PY(x)) === 1 || mdist({ x, y }, { x: XS_FIRE[0], y: XS_FIRE[1] }) <= 2) continue;
    if (r < .06) OB[k] = O.TREE; else if (r < .1) OB[k] = O.BUSH; else if (r < .15) OB[k] = O.FLOWER; else if (r < .17) OB[k] = O.ROCK;
  }
  // 路西頭是進山的路（擋死），東頭是往溪口村的路（走不出去：搭車才到）
  for (let x = 34; x <= 78; x++) { const y = XS_PY(x); for (const xx of [33, 79]) if (x === 34 || x === 78) put(xx, y, O.PINE); }
  const sign = (x, y, t) => { put(x, y, O.SIGN); SIGNS[K(x, y)] = t; };
  sign(XS_SIGN[0], XS_SIGN[1], '「西山道」\n往東三里，溪口村。乘黃車在那裡停。\n天冷，路滑，林子裡有狼。');
  for (const [x, y] of [[46, XS_PY(46) - 2], [47, XS_PY(47) + 2], [45, XS_PY(45) + 3]]) put(x, y, O.TREE);   // 撿柴的樹：貼著路
  for (const [x, y] of XS_BERRY) put(x, y, O.BERRY);
  put(XS_CART[0], XS_CART[1], O.XS_CART); put(XS_CART[0] + 1, XS_CART[1], O.WIDE);
  for (const [x, y] of [XS_DRV, XS_CUB, XS_BRANCH, XS_ENTRY, [XS_CART[0] - 1, XS_CART[1]], [XS_CART[0] + 2, XS_CART[1]]]) { const k = K(x, y); if (OB[k] !== O.XS_CART) OB[k] = 0; }
  placeNodes(XS_ENTRY);
  LIGHTS.length = 0;
}

MAPS.xishan = {
  out: 1, name: '西山道', desc: '西邊進山的路，往東三里是溪口村。', entry: XS_ENTRY,
  dawn: '天亮了，林子裡的鳥叫起來。',
  areas: [['西山道', 56, 40, 26, 14, { wood: '多' }]], lairs: [], layout: { 西山道: [] }, exits: [],
  marks: [['路牌', XS_SIGN[0], XS_SIGN[1] - 2], ['乘黃車', XS_CART[0], XS_CART[1] - 2]],
  build: buildXishan,
  init() { const e = mkNpc(DEF.xs_driver); S.ents.push(e); refreshBag(e); }
};
// 撞陷住的車：教學到推車那一步是推一把（跑條），其餘找車把式
Object.assign(ODEF[O.XS_CART], { use() {
  if (typeof tutPush === 'function' && tutPush()) return;
  const e = S.ents.find(x => x.def === 'xs_driver' && !x.dead); if (e) interactPanel(e); else UI.info('乘黃車', '車輪陷在泥裡。');
} });
{ const OH0 = objHint; objHint = function (k) { return OB[k] === O.XS_CART ? { how: '撞上去', act: S.tut && S.tut.did && S.tut.did.help && !S.tut.did.out ? '推車' : '找車把式', t: '', st: '車輪陷在泥裡', off: false } : OH0(k); }; }
