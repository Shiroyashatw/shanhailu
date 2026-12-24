'use strict';
/* V2-0C 青丘的勢「狐市」的畫（物件 7660–7699）：狐市的幡、狐面燈柱、石狐／狐面架、立牌（照 9C fdsFlag／fdsLamp／fdsPost 的畫法，色與徽是狐市的）、
 * 還沒點的燈籠柱（入夜掌燈前）、事件擺設（斷紅繩、攤租告示）、九尾石上九條石尾繫的紅繩（疊在原圖上，不重畫原物）、九尾石前的狐帖（差事牌多兩個樣子）、
 * 石前到空場一路的狐爪印（地面）。俯視、16×16 一格、左上受光、外框 OUT，建築不畫屋頂。規則在 fach_qingqiu.js。 */
const HU_EMB = [['................', '.oo..........oo.', '.oro........oro.', '.orwo......owro.', '.owwwoooooowwwo.', '.owwwwwwwwwwwwo.', 'owwrrwwwwwwrrwwo', 'owrrkrwwwwrkrrwo',
  'owwwwwwwwwwwwwwo', '.owwwwwrrwwwwwo.', '.owwwwrrrrwwwwo.', '..owwwwkkwwwwo..', '...owwwwwwwwo...', '....owwwwwwo....', '.....oooooo.....', '................'],
  { o: '#2a1a1e', w: '#f4eee2', r: '#c8302a', k: '#1a1418' }];   // 白底紅紋的狐面
// 狐市不在二十家裡（代號段已滿）：只登一筆 FDS_SET 讓 fdsEmb／fdsFlag／fdsLamp／fdsPost 認得，FDS_ORDER 不動
FDS_SET.huli = { n: '狐市', emb: HU_EMB, cloth: '#f0e8d8', trim: '#c8302a', flag: 'fan', lamp: 'lantern', light: '170,215,255', glow: '#cfe8ff' };
FACX_EMB.f_huli = HU_EMB;   // 勢力面板、差事牌、右欄的徽
Object.assign(O, { HU_FLAG: 7660, HU_LAMP: 7661, HU_MARK: 7662, HU_POST: 7663, HU_LANOFF: 7664, HU_PROP: 7665 });
const HU_MARK_T = [['石狐', '一隻巴掌高的石狐蹲在路邊，脖子上繫著紅繩。狐市的人說牠替九尾石看門。'], ['狐面架', '竹架上掛著幾張白底紅紋的狐面。入夜逛狐市的人自己取一張戴上，天亮掛回來。']];
const HU_PROP_V = { rope: 0, lease: 1 };
(function () {
  const d = (id, n, l, t, mini) => { ODEF[id] = { n, b: true, s: false, l: l || 0, t: t || '', mini }; };
  d(O.HU_FLAG, '狐市的幡', 0, '竹竿挑著一長條白紙幡，畫著一張紅紋狐面。入夜狐市開了，幡下就有人擺攤。', '#c8302a');
  d(O.HU_LAMP, '狐面燈柱', 3.4, '木桿挑著一盞紙燈，燈紙剪成狐面的樣子。夜裡透出青白的光，跟狐市攤上的燈一個顏色。', '#cfe8ff');
  d(O.HU_MARK, '狐市的擺設', 0, '', '#c8302a');
  d(O.HU_POST, '狐市的牌子', 0, '兩根木樁頂著一塊匾，匾上一張狐面。往東就是空場，入夜（19:00–05:00）是狐市。', '#c8302a');
  d(O.HU_LANOFF, '燈籠柱', 0, '還沒點的紙燈籠。入夜 19:00 糊燈籠的程月明會沿街一盞一盞點上。', '#8a4a3a');
  d(O.HU_PROP, '擺設', 0, '', '#c8302a');
})();
(function buildHuSprites() {
  const sh = (g, x, y, w) => { R(g, 'rgba(20,16,30,.2)', x + 1, y - 1, w - 2, 1); R(g, 'rgba(20,16,30,.24)', x, y, w, 2); };
  const paint = () => {
    defObj(O.HU_FLAG, 16, 32, 2, 2, (g, v, fr) => XGD.FDS_FLAG(g, 'huli', v, fr));   // v0 平常、v1 起風（FDS_FLAGS 照風換）
    defObj(O.HU_LAMP, 16, 32, 1, 2, (g, v, fr) => XGD.FDS_LAMP(g, 'huli', fr));
    defObj(O.HU_POST, 16, 32, 1, 1, (g) => XGD.FDS_POST(g, 'huli'));
    // 石狐（蹲坐、紅繩）／狐面架（竹架掛三張狐面）
    defObj(O.HU_MARK, 16, 22, 2, 2, XGD.HU_MARK);
    // 還沒點的燈籠柱：照原燈籠柱的形，燈紙暗、沒有火
    defObj(O.HU_LANOFF, 16, 34, 1, 1, XGD.HU_LANOFF);
    // 事件擺設：0 斷了的紅繩（地上一圈鬆掉的繩、斷頭散開）；1 攤租告示（木架上釘一張白紙，紙上一個大紅戳）
    defObj(O.HU_PROP, 16, 22, 2, 2, XGD.HU_PROP);
    ODEF[O.HU_LAMP].mini = FDS_SET.huli.glow;
  };
  { const b0 = buildObjSprites; buildObjSprites = function () { b0.apply(this, arguments); paint(); }; }
  paint();
})();
FDS_FLAGS.add(O.HU_FLAG);   // 起風二級以上換大擺那張（facdress.js 的 variantOf 鉤子）

/* ---------- 九尾石：九條石尾上各繫一道紅繩（疊在原圖上；原圖在 buildQingqiuSprites 裡，每次重畫後再疊） ---------- */
function huStoneRopes() {
  const sp = OBJSPR[O.QK_STONE9]; if (!sp) return;
  for (const fs of sp.v) for (const c of fs) {
    if (c.huRope) continue; c.huRope = 1; const g = c.getContext('2d');
    for (let i = 0; i < 9; i++) {   // 尾巴的位置照 art_land2.js 的 QK_STONE9
      const a = -Math.PI / 2 + (i - 4) * .36, x = Math.round(15 + Math.cos(a) * 9), y = Math.round(19 + Math.sin(a) * 9);
      R(g, '#c8302a', x - 1, y, 3, 1); R(g, '#e85a40', x - 1, y, 1, 1); if (i % 2) R(g, '#f0c060', x, y + 1, 1, 1);
    }
  }
}
{ const BR0 = buildRoadSprites; buildRoadSprites = function () { BR0.apply(this, arguments); huStoneRopes(); }; }
if (OBJSPR[O.QK_STONE9]) huStoneRopes();

/* ---------- 狐帖：九尾石前繫在石上的差事牌（替 FQ_BOARD 多畫兩個樣子：沒有新的／有新的） ---------- */
FQ_BOARD_V.huli = 3 + FQ_BOARD_X.length;   // art_facq.js 的樣子數是 6 + 2×FQ_BOARD_X；狐市接在最後
function huBoardSpr(isNew) {
  const [c, g] = mkc(16, 22);
  R(g, 'rgba(20,16,30,.24)', 4, 20, 8, 2);
  R(g, OUT, 7, 10, 3, 11); R(g, '#7a5232', 8, 11, 1, 9);                                   // 一根樁
  R(g, OUT, 2, 1, 12, 13); R(g, '#d8c8a8', 3, 2, 10, 11); R(g, '#efe2c4', 3, 2, 10, 1);     // 木帖
  R(g, '#c8302a', 2, 4, 12, 1); R(g, '#c8302a', 2, 11, 12, 1); R(g, '#e85a40', 2, 4, 3, 1);   // 繫帖的兩道紅繩
  g.drawImage(fdsEmb('huli', 6), 5, 5);
  R(g, '#c8302a', 1, 11, 1, 4); R(g, '#f0c060', 1, 15, 1, 1); R(g, '#c8302a', 14, 4, 1, 4); R(g, '#f0c060', 14, 8, 1, 1);
  if (isNew) { R(g, OUT, 12, 0, 4, 6); R(g, '#d8433b', 13, 1, 2, 4); }
  return c;
}
{ const SP = OBJSPR[O.FQ_BOARD], d0 = Object.getOwnPropertyDescriptor(SP, 'v');
  Object.defineProperty(SP, 'v', { get() { const v = d0.get.call(SP); if (!v.hu) { v.push([huBoardSpr(0)], [huBoardSpr(1)]); v.hu = 1; } return v; }, set(x) { d0.set.call(SP, x); }, enumerable: true, configurable: true }); }

/* ---------- 物品圖示 ---------- */
ICON_FIX.hu_rope = () => { const [c, g] = mkc(16, 16);
  for (let i = 0; i < 11; i++) { const x = 3 + i, y = 8 + Math.round(Math.sin(i * .9) * 2); R(g, OUT, x, y - 1, 1, 3); }
  for (let i = 0; i < 11; i++) { const x = 3 + i, y = 8 + Math.round(Math.sin(i * .9) * 2); R(g, i % 3 ? '#c8302a' : '#e85a40', x, y, 1, 1); }
  R(g, OUT, 6, 5, 4, 4); R(g, '#c8302a', 7, 6, 2, 2); R(g, '#f0c060', 7, 9, 1, 3); R(g, '#f0c060', 8, 9, 1, 4); return c; };
ICON_FIX.hu_card = () => { const [c, g] = mkc(16, 16);
  R(g, OUT, 2, 3, 12, 10); R(g, '#c8302a', 3, 4, 10, 8); R(g, '#e85a40', 3, 4, 10, 1); R(g, '#f0c060', 6, 6, 4, 4); R(g, '#c8302a', 7, 7, 2, 2); R(g, '#8a1a1a', 3, 11, 10, 1); return c; };

/* ---------- 地面：九尾石前到空場一路的狐爪印（青石板與苔徑上淡淡的一串） ---------- */
function huFloor(g) {
  if (CUR_MAP !== 'qingqiu') return;
  const paw = (px, py) => { R(g, 'rgba(70,40,30,.42)', px, py + 1, 3, 2); R(g, 'rgba(70,40,30,.42)', px - 1, py - 1, 1, 1); R(g, 'rgba(70,40,30,.42)', px + 1, py - 2, 1, 1); R(g, 'rgba(70,40,30,.42)', px + 3, py - 1, 1, 1); };
  for (let x = 16; x <= 44; x++) for (const y of [31, 32, 33]) {
    const k = K(x, y); if (!inb(x, y) || OB[k] && ODEF[OB[k]] && ODEF[OB[k]].b || ZN[k] >= 0) continue;
    if (h2(x, y, 7661) > .45) continue;
    const r = h2(y, x, 7662); paw(x * 16 + 3 + (r * 8 | 0), y * 16 + 5 + ((x % 2) ? 6 : 0));
  }
}
{ const F0 = floorPass; floorPass = function (g) { const r = F0.apply(this, arguments); huFloor(g); return r; }; }
