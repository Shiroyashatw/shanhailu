'use strict';
/* V2-BA 腐骨沼：灰窯原往南兩個時辰的第二張戶外圖（MW×MH）。五段：北岸（枯草地、出口）、淺水帶（棧道與涉水）、水寨（沼民的貨棚）、
 * 骨丘（沼鐵、沼屍）、深沼（泥脊、毒藤、鬼面蕈、封住的沉淵祭窟洞口）。地與物件的畫在 art_swamp.js。
 * 數字照舊版：WILDS.fuzhao（毒藤 2、沼鐵 2、蛭跡 2、屍跡 1、採藥驚動沼蛭 0.2、晴陰三成改霧）、LOCS.fuzhao.skill（鏽脈深段 2，挖礦 50）、
 * cs_ghost（鬼面蕈 1，霧天 3）、sites_data.js FZ-06 水寨貨棚（解毒丸 8 兩 ×3、蛭腺 12 兩 ×2，只收沼鐵）、FZ-07 標竿（路險 ×0.9）、
 * sick_data.js 的沼地（待滿 6 小時擲瘴病）與淋濕（10%，每天最多一次）。 */
const FZ_ENTRY = [56, 1];
// 地點（areaAt 取第一個對上的）；a[5]：wood 覆寫撿柴的柴量、nocamp 不能紮營
const FZ_AREAS = [
  ['水寨', 56, 44, 12, 8],
  ['骨丘', 89, 40, 16, 14, { nocamp: '骨丘上不能紮營：一躺下就聽見土裡有東西在翻身。' }],
  ['北岸', 56, 4, 80, 11, { wood: '中' }],
  ['深沼', 56, 70, 80, 18, { nocamp: '泥脊太窄，四面都是深水，沒地方紮營。' }],
  ['淺水帶', 56, 32, 80, 22, { nocamp: '泥墩泡在水裡，沒有乾的地方紮營。' }]
];
for (const a of FZ_AREAS) AREA_ID[a[0]] = 'fuzhao';
// 窩：舊版 WILDS.fuzhao 的蛭跡（西邊淺水的泥墩）、屍跡（骨丘南坡）
const FZ_LAIRS = [
  { src: ['fuzhao', 't1'], x: 30, y: 31, tr: [31, 30], rad: 5 },
  { src: ['fuzhao', 't2'], x: 92, y: 46, tr: [93, 45], rad: 4 }
].map(lairOf);
Object.assign(GN, {
  [O.GN_GHOST]: { item: 'ghost_mush', kind: 'herb', fog: 3 },        // 舊版 craft_data.js cs_ghost：每天 1 處，霧天 3 處
  [O.GN_BOG]: { item: 'bog_iron', kind: 'ore' },                      // 舊版 WILDS.fuzhao m1
  [O.GN_BOGDEEP]: { item: 'bog_iron', kind: 'ore', skill: 'kuang' }   // 舊版 LOCS.fuzhao.skill w_deep：挖礦 50 才摸得到
});
const FZ_LAYOUT = { 骨丘: [[O.GN_BOG, 2], [O.GN_BOGDEEP, 2]], 深沼: [[O.GN_DU, 2], [O.GN_GHOST, 1]], 北岸: [], 水寨: [], 淺水帶: [] };
GPACE[G.SHALLOW] = 0.5;   // 涉水：一步兩倍時間

/* ---------- 水寨的人（不在 NPCS：只在這張圖上，第一次來時產生） ---------- */
const FZ_SHOP = 'fz06_0';
SHOPS[FZ_SHOP] = { n: '水寨貨棚', buys: ['ore'], only: ['bog_iron', 'bone_relic'], stock: [['antidote', 3, 8], ['leech_gland', 2, 12]] };
// 舊版本地貨（沼鐵、神骨碎片）×1.3、每天收 120 兩為止：收購價把專門店的 ×1.15 換成 ×1.3，上限是貨棚的本錢 120 兩（trade.js 每天補）
SHOP_CASH[FZ_SHOP] = 120;
SELL_MULTS.push((e, it) => (shopOf(e) === FZ_SHOP && SHOPS[FZ_SHOP].only.includes(it.id) ? 1.3 / 1.15 : 1));
const FZ_NPCS = (function () {
  const FL = SHL_DATA.FOLK.LINES, jl = (job) => [].concat(...Object.values(FL.job[job] || {}));
  const hat = (cloth, hair, skin, o) => Object.assign({ head: 'hat', hair, skin, body: 'tunic', cloth, hat: '#a8955c', pants: '#3e3a2e' }, o);
  return [
    { id: 'fz_keeper', n: '郁長堤', role: '沼民寨主', job: 'trader', temper: 'stingy', lvl: 6, per: 5, shop: FZ_SHOP, brave: 1,
      look: hat('#5a6a4a', '#3a3028', 2, { head: 'beard' }), pos: [46, 42], bed: [44, 40], sleep: [22, 5], sched: [[5, 46, 42, 0]],
      lines: ['解毒丸、蛭腺，就這兩樣。要不要？', '沼鐵我收，別的拿去灰窯鎮賣。', '棧道斷了三處，沒人肯修。', '標竿上那條紅布泡到水裡，就別往深處走。', '價錢不還。沼裡的東西，命換的。', '我那閨女心太好，白給人藥。'],
      warm: ['你要的，我算你九成。別讓人知道。', '棧道的繩子，你幫過一回，我記著。', '寨裡的酒，你喝一碗再走。'] },
    { id: 'fz_daughter', n: '郁荇', role: '寨主的女兒', job: 'herb', temper: 'mild', lvl: 3, per: 6, lodge: 6,
      look: { head: 'long', hair: '#2a2420', skin: 2, body: 'dress', cloth: '#6a7a5a' }, pos: [57, 44], bed: [62, 38], sleep: [21, 5], sched: [[6, 57, 44, 3], [18, 61, 39, 1]],
      lines: ['腿上貼了蛭子別硬拔，拿火燎一下就掉了。', '起霧那幾天，深沼的泥脊上會冒出鬼面蕈。', '水別喝生的，寨裡的水都煮過。', '記得，鞋要綁緊，泥會吸鞋。', '烏三姑懂蠱，我偷偷學了一點。', '爹嘴硬，藥錢其實常給人免。'],
      warm: ['記得來換藥，傷口別碰水。', '這包解毒的你拿著，別告訴我爹。', '你上回帶的話，烏三姑聽了。'] },
    { id: 'fz_poler', n: '卞二', role: '撐篙的沼民', job: 'hunter', temper: 'frank', lvl: 5, per: 6,
      look: hat('#4a5a5a', '#2a2622', 1), pos: [55, 39], bed: [56, 50], sleep: [22, 5], sched: [[6, 54, 39, 2], [12, 66, 44, 1], [17, 55, 47, 2]],
      lines: ['骨丘那邊晚上有東西爬出來，別一個人去。', '深沼的泥脊踩實了再走，踩空就上不來了。', '南邊那個洞口，封了比我爺爺的歲數還久。', '我爺爺一篙能撐過整片深沼。', '祁阿桑說我嘴大，我嘴是大，篙也長。', '打個賭？我閉著眼撐到骨丘。'],
      warm: ['你膽子不小，跟我爺爺一樣。', '下回帶你撐一趟，不收錢。', '我爺爺說過，肯幫人的，沼不收。'] },
    { id: 'fz_netter', n: '祁阿桑', role: '補網的老婦', job: 'drifter', temper: 'timid', lvl: 2, per: 4,
      look: { head: 'bun', hair: '#9a948a', skin: 1, body: 'dress', cloth: '#5a4a3a' }, pos: [67, 45], bed: [58, 50], sleep: [20, 6], sched: [[7, 67, 45, 1], [16, 58, 47, 2]],
      lines: ['網裡撈上來的，十回有八回是骨頭。', '夜裡水上那些綠火，別跟著走。', '這沼底下埋的不是人，是比人大得多的東西。', '小聲點……沼會聽見。', '卞二那張嘴，早晚把東西招來。', '這網破了，是蛭咬的。'],
      warm: ['你衣裳破了，我給你補。小聲點。', '你身上乾淨，沼不找你。', '卞二那孩子，其實篙撐得穩。別跟他說。'] }
  ];
})();
for (const d of FZ_NPCS) { DEF[d.id] = d; AFF_GIFT[d.id] = d.shop ? ['antidote', 1] : GIFT_JOB[d.job] || GIFT_JOB.drifter; }

/* ---------- 物件的用法與提示（game.js interactObj、hint.js objHint） ---------- */
const FZ_POLE = '標竿插在水邊，一節紅一節白。今天的水痕在第{n}道刻度{w}。\n\n水退了一點，棧道兩邊的泥墩露出來，下水比較不容易踩空：今天腐骨沼一帶的路險 ×0.9（沼蛭少一點）。';
Object.assign(ODEF[O.POLE], {
  use() { const n = 2 + (day() % 3); S.flags.pole = day(); UI.info('量水標竿', FZ_POLE.replace('{n}', '一二三四'[n]).replace('{w}', n > 2 ? '上面' : '下面')); },
  hint() { return { how: '撞上去', act: '看標竿', t: '', st: S.flags.pole === day() ? '今天看過了' : '', off: false }; }
});
Object.assign(ODEF[O.STELE], {
  use() { UI.info('石碑', '碑面的字被水泡得只剩幾個還認得：「沉淵」「祭」「勿啟」。\n碑腳壓著一張新一點的符紙，墨還沒褪。有人不久前來過。'); },
  hint() { return { how: '撞上去', act: '看碑', t: '', st: '', off: false }; }
});
Object.assign(ODEF[O.CAVE], {
  use() { UI.info('封住的洞口', '沉淵祭窟的入口。大石塊從裡面堆到外面，用鐵鍊橫著鎖死，鍊上貼滿了符。\n石縫裡有冷風往外吹，帶著一股說不上來的腥甜。\n\n（還進不去。）'); },
  hint() { return { how: '撞上去', act: '察看洞口', t: '', st: '封住了，還進不去', off: true }; }
});
Object.assign(ODEF[O.SNAG], {
  use(x, y) { gatherWood(x, y); },   // 撞上去直接撿（跑條，act.js）
  hint() { return { how: '撞上去', act: '撿柴', t: SHL_DATA.CAMP.GATHER.h + ' 小時', st: '', off: false }; }
});
ODEF[O.EXIT].hint = (k, x, y) => { const e = exitAt(x, y); return e && { how: '走上去', act: `往${MAPS[e.to].name}（約 ${e.hours} 小時）`, t: '', st: '', off: false }; };

/* ---------- 生成 ---------- */
function buildFuzhao() {
  GR = new Uint16Array(MW * MH); OB = new Uint16Array(MW * MH); ROAD = new Uint8Array(MW * MH); ZN = new Int16Array(MW * MH).fill(-1); BIN = new Int16Array(MW * MH).fill(-1);
  const put = (x, y, o) => { if (inb(x, y)) OB[K(x, y)] = o; };
  const RK = [G.DEEP, G.SHALLOW, G.MUD, G.DRY], H = new Float32Array(MW * MH);   // 高度：<1 深水、<2 淺水、<3 泥、其餘枯草
  const raise = (x, y, h) => { if (inb(x, y)) H[K(x, y)] = Math.max(H[K(x, y)], h); };
  const bankY = (x) => 11 + Math.round(4 * vnoise(x / 7, 0, 511));
  for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) {
    const n = vnoise(x / 6, y / 6, 512) * .6 + vnoise(x / 2.5, y / 2.5, 513) * .4, b = bankY(x);
    let h = y <= b ? 2.3 + (b - y) * .4 + n * .8 : .25 + n * 2.3 - Math.max(0, y - 46) * .2;   // 北岸往南一路降，46 以南沉到深水
    const m = Math.min(x, MW - 1 - x, MH - 1 - y); if (m < 6 && y > b - 2) h -= (6 - m) * .32;   // 東、西、南三邊是深水
    H[K(x, y)] = h;
  }
  // 土丘：橢圓內是泥，中心是 top 的高度；外圈一圈淺水
  const mound = (cx, cy, rx, ry, top, s) => {
    for (let y = Math.floor(cy - ry * 1.6); y <= cy + ry * 1.6; y++) for (let x = Math.floor(cx - rx * 1.6); x <= cx + rx * 1.6; x++) {
      const e = ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 + (vnoise(x / 3, y / 3, s) - .5) * .5;
      if (e < .5) raise(x, y, top); else if (e < 1) raise(x, y, 2.5); else if (e < 1.9) raise(x, y, 1.4);
    }
  };
  // 泥脊：沿著折線一格寬（step 寬兩格），兩側淺水
  const ridge = (pts, wide) => { for (let i = 1; i < pts.length; i++) { const [ax, ay] = pts[i - 1], [bx, by] = pts[i], n = Math.max(Math.abs(bx - ax), Math.abs(by - ay)) * 2;
    for (let j = 0; j <= n; j++) { const x = Math.round(ax + (bx - ax) * j / n), y = Math.round(ay + (by - ay) * j / n);
      for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) { const d = Math.abs(dx) + Math.abs(dy); raise(x + dx, y + dy, d === 0 || (wide && d === 1 && dx >= 0 && dy >= 0) ? 2.5 : d <= 2 ? 1.3 : 0); } } } };
  mound(56, 44, 9, 6, 3.2, 521);     // 水寨
  mound(89, 40, 13, 11, 4, 522);     // 骨丘
  mound(99, 69, 5, 4, 3.2, 523);     // 無名古塚（四面深水，上不去）
  mound(52, 75, 6, 3.5, 2.6, 524);   // 祭窟前的泥台
  mound(30, 30, 3, 2.5, 2.6, 525);   // 蛭跡的泥墩
  mound(71, 24, 3.5, 2.5, 2.6, 526); mound(38, 40, 3, 2, 2.6, 527); mound(76, 32, 2.5, 2, 2.6, 528);   // 淺水裡幾個泥墩
  ridge([[56, 50], [52, 55], [55, 60], [49, 65], [51, 70], [52, 73]], 1);   // 水寨往南進深沼
  ridge([[55, 60], [62, 62], [67, 63], [70, 58]], 0);                        // 東支
  ridge([[49, 65], [42, 66], [38, 62]], 0);                                  // 西支
  for (const [x, y, r] of [[55, 60, 2.2], [67, 63, 2.4], [38, 62, 2.4], [49, 66, 1.8], [70, 58, 2]]) mound(x, y, r, r * .8, 2.6, 530 + x);   // 泥脊上幾處寬一點的地方（毒藤、鬼面蕈長在這裡）
  mound(66, 40, 3, 2.5, 2.6, 529); ridge([[69, 41], [76, 40]], 0);           // 水寨往東到骨丘：涉水才過得去
  for (let k = 0; k < MW * MH; k++) GR[k] = H[k] >= 3.5 && Math.hypot(k % MW - 89, ((k / MW) | 0) - 40) < 14 ? G.BONEG : RK[clamp(Math.floor(H[k]), 0, 3)];   // 骨丘頂是骨土
  // 北岸的土路：出口往南到棧道頭
  for (let y = 0; y <= 14; y++) { const k = K(56, y); if (!wetGround(GR[k])) { GR[k] = G.MUD; ROAD[k] = 1; } }
  // 棧道：北岸到水寨，三處斷掉（只剩斷樁，要下水）
  const board = (pts) => { for (let i = 1; i < pts.length; i++) { const [ax, ay] = pts[i - 1], [bx, by] = pts[i];
    for (let x = Math.min(ax, bx); x <= Math.max(ax, bx); x++) for (let y = Math.min(ay, by); y <= Math.max(ay, by); y++) { const k = K(x, y); if (wetGround(GR[k])) GR[k] = G.BOARD; ROAD[k] = 1; } } };
  let y0 = 0; while (!wetGround(GR[K(56, y0)])) y0++;
  board([[56, y0], [56, 19], [50, 19], [50, 26], [59, 26], [59, 32], [55, 32], [55, 38]]);
  for (const [x, y] of [[53, 19], [50, 23], [59, 29]]) { GR[K(x, y)] = G.SHALLOW; ROAD[K(x, y)] = 0; put(x, y, O.STAKE); }
  // 水寨：四座高腳台（沒有屋頂）
  const rect = (x0, y0, x1, y1, fn) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (inb(x, y)) fn(x, y); };
  const deck = (x0, y0, x1, y1) => rect(x0, y0, x1, y1, (x, y) => { GR[K(x, y)] = G.BOARD; });
  deck(43, 40, 48, 44); deck(60, 36, 65, 39); deck(54, 49, 60, 51); deck(66, 43, 69, 46);
  // 貨棚：櫃台、貨箱、火盆、寨主的草蓆
  rect(47, 41, 47, 43, (x, y) => put(x, y, O.COUNTER)); put(43, 42, O.CRATE); put(43, 43, O.BARREL); put(45, 44, O.CRATE); put(44, 40, O.MAT); put(48, 40, O.FIREPAN);
  put(46, 40, O.SIGN); SIGNS[K(46, 40)] = '「水寨貨棚」\n解毒丸、蛭腺。收沼鐵。\n（字是用炭寫在木板上的）';
  put(62, 38, O.MAT); put(64, 38, O.MAT); put(60, 36, O.FIREPAN); put(65, 36, O.BARREL);   // 寨主家
  put(56, 50, O.MAT); put(58, 50, O.MAT); put(54, 51, O.FIREPAN); put(60, 49, O.CRATE);     // 南台
  put(68, 43, O.NETRACK); put(66, 46, O.NETRACK); put(69, 46, O.BARREL);                   // 晾網台
  put(57, 41, O.FIREPAN); put(52, 46, O.NETRACK);
  // 量水標竿、路牌
  put(57, y0, O.POLE); put(58, 3, O.SIGN);
  SIGNS[K(58, 3)] = '「腐骨沼」\n北：往灰窯原（約兩個時辰）\n南：棧道通水寨，斷了三處要下水\n東南：骨丘　南：深沼（泥脊）\n—— 水寨';
  // 骨丘：肋骨、頭骨
  for (const [x, y] of [[84, 36], [91, 33]]) { put(x, y, O.RIBS); put(x + 1, y, O.WIDE); }
  put(95, 39, O.SKULL); put(86, 43, O.SKULL);
  // 深沼盡頭：封住的洞口與石碑
  put(51, 77, O.CAVE); put(52, 77, O.WIDE); put(54, 76, O.STELE);
  for (const [x, y] of [[49, 77], [50, 76], [53, 77], [48, 76]]) if (!wetGround(GR[K(x, y)])) put(x, y, O.ROCK);
  put(99, 68, O.TOMB); put(97, 69, O.DEADTREE); put(101, 70, O.BONES);
  // 植被：北岸枯樹、歪倒的枯樹、枯草叢；水邊蘆葦；骨丘碎骨
  for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) {
    const k = K(x, y), g = GR[k], r = h2(x, y, 541); if (OB[k] || ROAD[k] || g === G.BOARD) continue;
    const near = (q) => DIRS.some(([dx, dy]) => inb(x + dx, y + dy) && GR[K(x + dx, y + dy)] === q);
    if (y < 2 || ((x < 2 || x > MW - 3) && !wetGround(g))) { if (Math.abs(x - 56) > 1) put(x, y, h2(x, y, 542) > .4 ? O.DEADTREE : O.SNAG); continue; }   // 北邊界的枯樹林（出口除外）
    if (Math.abs(x - 56) <= 1 && y <= 15) continue;   // 出口到棧道頭這一段留空
    if (g === G.DRY && y <= 16) { if (r < .05) put(x, y, O.DEADTREE); else if (r < .08) put(x, y, O.SNAG); else if (r < .11) put(x, y, O.BUSH); else if (r < .13) put(x, y, O.ROCK); }
    else if (g === G.SHALLOW && near(G.MUD) && r < .2) put(x, y, O.REED);
    else if (g === G.SHALLOW && r < .025) put(x, y, O.REED);
    else if (g === G.MUD && y > 16 && r < .04 && !(Math.abs(x - 56) < 12 && Math.abs(y - 44) < 8) && Math.hypot(x - 52, y - 77) > 5) put(x, y, O.SNAG);
    else if (g === G.BONEG && r < .02) put(x, y, O.BONES);
  }
  // 窩、獸跡
  for (const l of LAIRS) { for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) if (inb(l.x + dx, l.y + dy) && OB[K(l.x + dx, l.y + dy)] !== O.WIDE && OB[K(l.x + dx, l.y + dy)] !== O.RIBS && OB[K(l.x + dx, l.y + dy)] !== O.SKULL) OB[K(l.x + dx, l.y + dy)] = 0; if (l.tr) put(l.tr[0], l.tr[1], O.TRACK); }
  for (const d of FZ_NPCS) { for (const s of d.sched) { const k = K(s[1], s[2]); if (OB[k] && OB[k] !== O.MAT) OB[k] = 0; } }
  { const [px, py] = PED_LOCS.fuzhao; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) OB[K(px + dx, py + dy)] = 0; }   // 北岸貨郎的站位（black.js）
  exitPlace('fuzhao');
  placeNodes(FZ_ENTRY);
  LIGHTS.length = 0;
  for (let k = 0; k < MW * MH; k++) { const o = OB[k]; if (o && ODEF[o].l) LIGHTS.push({ x: k % MW, y: (k / MW) | 0, r: ODEF[o].l, o }); }
}

/* ---------- 每步：涉水、瘴氣、沼蛭 ---------- */
function fuzhaoTick(o) {
  if (S.over || S.arrest) return;
  const x = P.sick, wade = GR[K(P.x, P.y)] === G.SHALLOW, a = areaAt(P.x, P.y), away = P._away || (o && o.sleep);
  if (wade && !P._wade && !away) log('你踩進黑水裡，水沒過小腿，每一步都被泥吸住。', 'bad');
  P._wade = wade;
  // 沼地待滿 6 小時擲一次瘴病（舊版 swampLocs；過夜也算）；水寨裡有煮過的水、燻蚊的火，不算。離開十分鐘以上就重算
  if (S.t - (x.swampAt || 0) > 10) x.acc.swamp = 0;
  if (!(a && a[0] === '水寨')) { x.swampAt = S.t; sickAcc('swamp', 'zhang', SKC.swampH, SKL.zhang.base, 'swamp'); }
  if (!wade) return;
  // 涉水：渾身濕透，照淋雨算風寒（每天最多擲一次）
  if (x.wetDay !== day() && sickAcc('wade', 'fenghan', SKC.wetH, SKC.wetP, 'wet')) x.wetDay = day();
  // 沼蛭：涉水每步 1.2%，看過標竿 ×0.9；附近已經有一隻就不再來
  if (away || rnd() >= 0.012 * (S.flags.pole === day() ? 0.9 : 1) || S.ents.some(e => !e.dead && e.mon === 'leech' && mdist(e, P) < 8)) return;
  const sp = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]].map(([dx, dy]) => [P.x + dx, P.y + dy])
    .find(([nx, ny]) => inb(nx, ny) && GR[K(nx, ny)] === G.SHALLOW && passable(nx, ny) && !entAt(nx, ny));
  if (!sp) return;
  const e = spawnFoe('leech', sp[0], sp[1]); e.camp = 1; alertFoe(e, false);   // camp：天亮沒在打的就散了（camp.js）
  log('黑水裡有東西貼著你的腿游過來——沼蛭！', 'bad'); UI.stopAuto();
}

// 水寨竹樓借宿（舊版 sites_data.js FZ-06：6 兩一夜、照客棧的規矩不收兇名與通緝、睡法同通鋪不清侵蝕）：就地睡到天亮
// 了了寨主的心事（xsa_heart.js）之後，在郁荇那裡借宿不收錢
function fzLodge(e) {
  const no = lawRefuse(e); if (no) { log(no, 'npc'); return false; }
  const c = e.def === 'fz_daughter' && typeof heartSt === 'function' && heartSt('fz_keeper') === 'done' ? 0 : lodgeCost(DEF[e.def].lodge); if (P.gold < c) { log('銀兩不足。', 'bad'); return false; }
  P.gold -= c; log(`你付了 ${c} 兩，在竹樓的通鋪上找了個位子躺下。`, 'sys'); sleepUntilMorning({ bunk: 1 }); return true;
}

MAPS.fuzhao = {
  out: 1, name: '腐骨沼', desc: SHL_LORE.VISIT.fuzhao, wx: 'fuzhao', fog: 1.5, entry: FZ_ENTRY,
  dawn: '天亮了，沼上的霧還沒散，水寨那邊有人在燒火。',
  areas: FZ_AREAS, lairs: FZ_LAIRS, layout: FZ_LAYOUT, exits: [{ to: 'wild', x: 56, y: 0, hours: 2 }],
  ground: swampGround, fx: swampFx, tick: fuzhaoTick, build: buildFuzhao,
  init() { for (const d of FZ_NPCS) { const e = mkNpc(d); S.ents.push(e); refreshBag(e); } beastInit(); }
};
