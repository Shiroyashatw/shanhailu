'use strict';
/* V2-IA 鎮西城的畫：城門與門樓、角樓、鐘鼓樓、石獅、影壁、大案、高腳倉、大鍛爐、風箱、淬火池、兵器胚、香爐、粥鍋、晾衣繩、牌樓（橫、直）、
 * 鎖著的門（義莊、不掛牌的門）、稅卡桌、懸賞榜、積水、藥櫃、晾藥架、神像、棺木、鐵柵、市集攤（布、雜貨、炊餅）、告示牌、公用的灶。
 * 物件 580–607（V2-IA 分到 580–619）。畫法照 art.js（俯視、16×16、左上受光、外框 OUT、不畫屋頂）；接在 buildRoadSprites 後面，換季一起重畫。
 * 城牆用 O.WALL_T（art_road.js 已改成青黑石色、長苔）；坊牆用 O.WALL_S。 */
Object.assign(O, { ZX_GATE: 580, ZX_GTOWER: 581, ZX_DRUM: 582, ZX_LION: 583, ZX_SCREEN: 584, ZX_DESK: 585, ZX_GRANARY: 586, ZX_FORGE: 587,
  ZX_BELLOWS: 588, ZX_QUENCH: 589, ZX_BLANKS: 590, ZX_CENSER: 591, ZX_GRUEL: 592, ZX_LINE: 593, ZX_ARCH: 594, ZX_ARCHV: 595, ZX_LOCKED: 596,
  ZX_TOLL: 597, ZX_BOUNTY: 598, ZX_PUDDLE: 599, ZX_MEDCAB: 600, ZX_DRYRACK: 601, ZX_IDOL: 602, ZX_COFFIN: 603, ZX_IRON: 604, ZX_STALL: 605,
  ZX_NOTICE: 606, ZX_ZAO: 607 });
(function () {
  const d = (id, n, b, l, t, s) => { ODEF[id] = { n, b: !!b, s: !!s, l: l || 0, t: t || '' }; };
  d(O.ZX_GATE, '城門', 1, 0, '', 1); d(O.ZX_GTOWER, '門樓', 1, 0, '包磚的墩台上架著木樓，欄杆漆成黑紅兩色。', 1);
  d(O.ZX_DRUM, '鐘鼓樓', 1, 0, '石台上一面大鼓、一口銅鐘。晨鐘暮鼓，城門照這個開關。');
  d(O.ZX_LION, '石獅', 1, 0, '一對青石獅子，爪下踩著繡球。獅頭被摸得發亮。');
  d(O.ZX_SCREEN, '影壁', 1, 0, '進門一堵影壁，壁心浮雕一頭下山虎。', 1); d(O.ZX_DESK, '大案', 1, 0, '堂上一張烏木大案，案上擺著令箭筒、印匣、一疊公文。');
  d(O.ZX_GRANARY, '高腳倉', 1, 0, '木柱把倉底撐離地面，防潮也防鼠。倉門上了鎖，貼著封條。');
  d(O.ZX_FORGE, '大鍛爐', 1, 3, '一人高的鍛爐，爐火日夜不熄。');
  d(O.ZX_BELLOWS, '風箱', 1, 0, '雙人推的大風箱，拉桿磨得發亮。'); d(O.ZX_QUENCH, '淬火池', 1, 0, '石砌的淬火池，水面浮著一層鐵屑與油花。');
  d(O.ZX_BLANKS, '兵器胚', 1, 0, '一排還沒開刃的刀胚槍頭，等著回爐。'); d(O.ZX_CENSER, '香爐', 1, 1.2, '三足銅香爐，插滿了香，煙一直沒斷過。');
  d(O.ZX_GRUEL, '粥鍋', 1, 1.5); d(O.ZX_LINE, '晾衣繩', 0, 0, '兩根竹竿拉一條繩，晾著洗過的衣裳。');
  d(O.ZX_ARCH, '牌樓', 1); d(O.ZX_ARCHV, '牌樓', 1); d(O.ZX_LOCKED, '鎖著的門', 1);
  d(O.ZX_TOLL, '稅卡桌', 1, 0, '白虎軍的稅卡桌：帳簿、算盤、一桿小秤，桌角插著令旗。'); d(O.ZX_BOUNTY, '懸賞榜', 1);
  d(O.ZX_PUDDLE, '積水', 0, 0, '一窪混濁的積水，踩下去濺得滿腳泥。'); d(O.ZX_MEDCAB, '藥櫃', 1, 0, '頂天的藥櫃，一格一個小抽屜，每格貼著藥名。');
  d(O.ZX_DRYRACK, '晾藥架', 1, 0, '竹匾一層一層架著，攤著切片的藥材。'); d(O.ZX_IDOL, '神像', 1, 0, '泥塑的山神像，披著褪色的紅袍，手裡捧著一束穀穗。');
  d(O.ZX_COFFIN, '棺木', 1, 0, '一口薄棺，沒上漆，蓋上用粉筆寫著一個日子。'); d(O.ZX_IRON, '鐵柵', 1, 0, '拇指粗的鐵條，鏽得發紅。');
  d(O.ZX_STALL, '攤子', 1); d(O.ZX_NOTICE, '告示牌', 1); d(O.ZX_ZAO, '公用的灶', 1, 2, '幾塊土磚壘的灶，一口大鐵鍋，巷子裡的人輪流用。');
})();

function buildZhenxiSprites() {
  const shadow = (g, x, y, w) => { R(g, 'rgba(20,16,30,.2)', x + 1, y, w - 2, 1); R(g, 'rgba(20,16,30,.26)', x, y + 1, w, 1); };
  const wood = ['#3a281a', '#5a3c26', '#7a5236', '#9a6c48'], stone = ['#3e4450', '#565e6c', '#727a88', '#949aa6'], iron = ['#2a2830', '#4a4854', '#6a6878', '#9a9ca6'];
  const red = ['#5a1e18', '#8a2e24', '#b0402e'], blk = '#22222a';
  const box = (g, x, y, w, h, c) => { R(g, OUT, x - 1, y - 1, w + 2, h + 2); R(g, c[1], x, y, w, h); R(g, c[2], x, y, w, 1); R(g, c[0], x, y + h - 1, w, 1); };
  const post = (g, x, y, h, c) => { R(g, OUT, x - 1, y, 4, h); R(g, c[1], x, y, 2, h); R(g, c[2], x, y, 1, h); };
  // 城門：0 正面（南、北門）厚門板帶鐵釘；1 側面（東門：從上面看到門板的頂）
  defObj(O.ZX_GATE, 16, 30, 2, 1, (g, v) => {
    if (v === 0) {
      R(g, OUT, 0, 2, 16, 28); R(g, wood[1], 1, 3, 14, 27); R(g, wood[2], 1, 3, 14, 2);
      for (let x = 1; x < 15; x += 4) R(g, wood[0], x, 3, 1, 27);
      for (const y of [8, 16, 24]) { R(g, iron[1], 1, y, 14, 2); for (let x = 2; x < 15; x += 3) R(g, iron[3], x, y, 1, 1); }
      R(g, '#c8a040', 12, 14, 2, 3);
    } else {
      R(g, OUT, 3, 0, 10, 30); R(g, wood[1], 4, 1, 8, 29); R(g, wood[3], 4, 1, 8, 2); R(g, wood[2], 4, 3, 2, 26);
      for (const y of [7, 15, 23]) { R(g, iron[1], 4, y, 8, 2); R(g, iron[3], 5, y, 1, 1); R(g, iron[3], 10, y, 1, 1); }
    }
  });
  // 門樓、角樓（寬兩格）：包磚墩台、垛口，台上木柱與黑紅欄杆（不畫頂）；1 角樓多一面白虎小旗
  defObj(O.ZX_GTOWER, 32, 54, 2, 4, CCD.ZX_GTOWER);
  // 鐘鼓樓（三格寬）：兩層石台，台上一面大鼓與一口銅鐘
  defObj(O.ZX_DRUM, 48, 72, 1, 1, CCD.ZX_DRUM);
  // 石獅：0 朝右（左邊那隻）、1 朝左
  defObj(O.ZX_LION, 16, 26, 2, 1, (g, v) => {
    shadow(g, 1, 24, 14);
    R(g, OUT, 1, 18, 14, 7); R(g, stone[1], 2, 19, 12, 5); R(g, stone[2], 2, 19, 12, 1);
    const Rm = (c, x, y, w, h) => R(g, c, v ? 16 - x - w : x, y, w, h);
    Rm(OUT, 3, 5, 10, 14); Rm(stone[2], 4, 6, 8, 12); Rm(stone[3], 4, 6, 3, 10);
    Rm(OUT, 7, 2, 8, 8); Rm(stone[2], 8, 3, 6, 6); Rm(stone[3], 8, 3, 4, 2); for (const [x, y] of [[7, 3], [7, 6], [9, 2], [12, 2]]) Rm(stone[1], x, y, 2, 2);   // 鬃
    Rm(OUT, 12, 5, 1, 1); Rm(OUT, 13, 7, 2, 1);
    Rm(OUT, 9, 13, 6, 5); Rm(stone[1], 10, 14, 4, 3); Rm('#b8bcc4', 10, 14, 2, 1);   // 繡球
  });
  // 影壁（三格寬）：灰磚壁身、壁心一塊白底浮雕虎紋、壁頂一道瓦脊
  defObj(O.ZX_SCREEN, 48, 34, 1, 1, CCD.ZX_SCREEN);
  // 大案（寬兩格）：烏木案面、令箭筒、印匣、公文
  defObj(O.ZX_DESK, 32, 20, 1, 1, (g) => {
    shadow(g, 1, 18, 30);
    R(g, OUT, 1, 8, 30, 11); R(g, '#2a1a14', 2, 9, 28, 9); R(g, '#4a3024', 2, 9, 28, 2); for (const x of [3, 27]) R(g, '#1a1010', x, 13, 2, 5);
    R(g, red[2], 2, 12, 28, 1);
    R(g, OUT, 5, 1, 5, 9); R(g, '#3a2a1e', 6, 2, 3, 7); for (const x of [6, 7, 8]) R(g, x === 7 ? '#c84a2a' : '#e8d8a0', x, 0, 1, 3);   // 令箭筒
    R(g, OUT, 13, 5, 6, 5); R(g, '#c8a040', 14, 6, 4, 3); R(g, '#e8c45a', 14, 6, 4, 1);   // 印匣
    R(g, OUT, 21, 5, 8, 5); R(g, '#e8dcc0', 22, 6, 6, 3); R(g, '#a89a80', 23, 7, 4, 1);
  });
  // 高腳倉（寬兩格）：四根木柱撐起的木倉，倉門貼封條
  defObj(O.ZX_GRANARY, 32, 40, 1, 1, CCD.ZX_GRANARY);
  // 大鍛爐（寬兩格）：磚砌爐身、爐口火光（兩格閃）
  defObj(O.ZX_FORGE, 32, 40, 1, 4, CCD.ZX_FORGE);
  defObj(O.ZX_BELLOWS, 16, 22, 1, 2, (g, v, f) => {
    shadow(g, 1, 20, 14);
    R(g, OUT, 1, 8, 14, 12); R(g, wood[2], 2, 9, 12, 10); R(g, wood[3], 2, 9, 12, 1); R(g, '#6a4a34', 2, 12 + f, 12, 3);
    R(g, OUT, 6, 2 + f * 2, 3, 8); R(g, wood[1], 7, 3 + f * 2, 1, 6); R(g, OUT, 3, 1 + f * 2, 9, 2); R(g, wood[3], 4, 1 + f * 2, 7, 1);
  });
  defObj(O.ZX_QUENCH, 32, 18, 1, 2, (g, v, f) => {
    shadow(g, 0, 16, 32);
    R(g, OUT, 0, 3, 32, 14); R(g, stone[1], 1, 4, 30, 12); R(g, stone[2], 1, 4, 30, 1);
    R(g, '#2a3a44', 3, 6, 26, 8); R(g, '#3a5260', 3, 6, 26, 2); R(g, '#8a8a8a', 6 + f * 3, 9, 5, 1); R(g, '#a89878', 18 - f * 2, 11, 6, 1);
  });
  defObj(O.ZX_BLANKS, 16, 26, 2, 1, (g, v) => {
    shadow(g, 0, 24, 16);
    R(g, OUT, 0, 18, 16, 3); R(g, wood[2], 1, 19, 14, 1); for (const x of [1, 13]) post(g, x, 19, 6, wood);
    for (let i = 0; i < 4; i++) { const x = 2 + i * 3; R(g, OUT, x, 2 + (i % 2) * 2, 3, 17); R(g, v ? '#7a7c86' : '#5a5c66', x + 1, 3 + (i % 2) * 2, 1, 15); R(g, '#a0a2aa', x + 1, 3 + (i % 2) * 2, 1, 3); }
  });
  // 香爐：三足銅爐、插香、煙（兩格）
  defObj(O.ZX_CENSER, 16, 26, 1, 2, (g, v, f) => {
    shadow(g, 1, 24, 14);
    R(g, OUT, 3, 15, 10, 8); R(g, '#7a5a2a', 4, 16, 8, 6); R(g, '#a8823a', 4, 16, 8, 2); for (const x of [4, 7, 10]) R(g, OUT, x, 22, 2, 3);
    R(g, OUT, 2, 13, 12, 3); R(g, '#c8a040', 3, 14, 10, 1);
    for (const x of [5, 7, 9, 11]) { R(g, '#a8302a', x, 9, 1, 5); R(g, '#ffb070', x, 8, 1, 1); }
    R(g, 'rgba(200,200,210,.45)', 6 + f, 3, 2, 4); R(g, 'rgba(200,200,210,.3)', 8 - f, 0, 2, 4);
  });
  // 粥鍋：灶上一口大鍋，冒白汽（兩格）
  defObj(O.ZX_GRUEL, 16, 24, 1, 2, (g, v, f) => {
    shadow(g, 0, 22, 16);
    R(g, OUT, 1, 13, 14, 9); R(g, '#8a6a4a', 2, 14, 12, 7); R(g, '#a8845a', 2, 14, 12, 1); R(g, '#2a1a10', 6, 17, 4, 4); R(g, '#e8672e', 7, 19, 2, 2);
    R(g, OUT, 2, 8, 12, 6); R(g, '#3a3a40', 3, 9, 10, 4); R(g, '#e8e0c8', 4, 9, 8, 2);
    R(g, 'rgba(240,240,240,.5)', 5 + f, 3, 3, 5); R(g, 'rgba(240,240,240,.35)', 9 - f, 1, 2, 5);
  });
  // 晾衣繩：0 洗過的衣裳；1 東郊的破衣（兩格擺動）
  defObj(O.ZX_LINE, 16, 26, 2, 2, (g, v, f) => {
    for (const x of [0, 14]) { R(g, OUT, x, 3, 2, 22); R(g, '#9a8a52', x, 4, 1, 20); }
    R(g, '#d8d0c0', 0, 6, 16, 1);
    const cs = v ? ['#6a5a48', '#5a5048', '#7a6a50'] : ['#4a6a9a', '#e8e0d0', '#a8483a'];
    [[2, 6], [7, 5], [11, 4]].forEach(([x, w], i) => { const h = 7 + (i % 2) * 2; R(g, OUT, x - 1 + (f && i === 1 ? 1 : 0), 7, w + 1, h + 1); R(g, cs[i], x + (f && i === 1 ? 1 : 0), 7, w - 1, h); if (v) R(g, '#3a3028', x + 1, 9, 1, 2); });
  });
  // 牌樓：橫的（五格寬，跨在南北向的路上）；匾的字照變體：0 南城、1 軍城
  const plaque = (g, x, y, w, t) => { R(g, OUT, x, y, w, 9); R(g, '#1c1c24', x + 1, y + 1, w - 2, 7); R(g, '#d9b45a', x + 2, y + 2, w - 4, 1); R(g, '#d9b45a', x + 2, y + 6, w - 4, 1); for (let i = 0; i < 2; i++) { const cx = x + w / 2 - 6 + i * 8; R(g, '#d9b45a', cx, y + 3, 4, 1); R(g, '#d9b45a', cx + 1 + (t + i) % 3, y + 3, 1, 3); R(g, '#d9b45a', cx, y + 5, 4, 1); } };
  defObj(O.ZX_ARCH, 80, 60, 2, 1, (g, v) => { CCD.ZX_ARCH(g); plaque(g, 30, 20, 20, v); });
  // 牌樓：直的（東西向的大街上，從上面看是一道窄長的樑；五格高，畫在南邊那根柱子的格子上）
  defObj(O.ZX_ARCHV, 16, 100, 1, 1, CCD.ZX_ARCHV);
  // 鎖著的門（嵌在牆上）：0 義莊（門楣一盞白燈籠、門上貼黃符）；1 不掛牌的門（門板發黑，門縫底下透一線光）
  defObj(O.ZX_LOCKED, 16, 28, 2, 1, (g, v) => {
    R(g, '#4f4d5c', 0, 4, 16, 8); R(g, '#65636f', 0, 4, 16, 2);
    R(g, OUT, 1, 11, 14, 17); R(g, v ? '#2a2018' : wood[1], 2, 12, 12, 16); R(g, v ? '#3a2a20' : wood[2], 2, 12, 5, 16); R(g, OUT, 7, 12, 2, 16);
    R(g, iron[1], 3, 19, 10, 2); R(g, OUT, 7, 18, 2, 4); R(g, iron[3], 7, 19, 2, 1);   // 門閂與鎖
    if (v === 0) { R(g, '#e8d870', 10, 13, 3, 5); R(g, '#a8302a', 11, 14, 1, 3); R(g, OUT, 6, 0, 4, 2); R(g, OUT, 5, 2, 6, 8); R(g, '#e8e4dc', 6, 3, 4, 6); R(g, '#2a2a30', 7, 5, 2, 2); }
    else R(g, 'rgba(255,150,90,.6)', 3, 27, 10, 1);
  });
  // 稅卡桌：帳簿、算盤、小秤、令旗
  defObj(O.ZX_TOLL, 16, 26, 1, 2, (g, v, f) => {
    shadow(g, 0, 24, 16);
    R(g, OUT, 0, 12, 16, 12); R(g, wood[2], 1, 13, 14, 5); R(g, wood[3], 1, 13, 14, 1); for (const x of [1, 13]) R(g, wood[1], x, 18, 2, 6);
    R(g, '#e8dcc0', 2, 10, 5, 4); R(g, '#a89a80', 3, 11, 3, 1);
    R(g, OUT, 8, 11, 6, 3); R(g, '#3a2a1e', 9, 12, 4, 1); for (const x of [9, 11]) R(g, '#c8a040', x, 12, 1, 1);
    R(g, OUT, 14, 0, 1, 14); R(g, OUT, 10 - f, 0, 4 + f, 5); R(g, '#1c1c24', 11 - f, 1, 3 + f, 3); R(g, '#e8ecf2', 12 - f, 2, 1, 1);
  });
  // 懸賞榜：黑框，貼三張帶畫像的榜文，蓋白虎軍的朱印
  defObj(O.ZX_BOUNTY, 16, 30, 1, 1, (g) => {
    shadow(g, 1, 28, 14);
    for (const x of [1, 13]) { R(g, OUT, x, 12, 3, 17); R(g, wood[1], x + 1, 13, 1, 15); }
    R(g, OUT, 0, 2, 16, 15); R(g, '#1c1c24', 1, 3, 14, 13);
    for (const x of [2, 7, 11]) { R(g, '#e8dcc0', x, 5, 4, 9); R(g, '#6a5a48', x + 1, 6, 2, 3); R(g, '#8a7a62', x + 1, 10, 2, 1); R(g, '#b5382c', x + 2, 12, 1, 1); }
  });
  defObj(O.ZX_PUDDLE, 16, 16, 2, 1, (g, v) => {
    const w = v ? 10 : 13, x0 = v ? 3 : 1;
    R(g, 'rgba(40,36,30,.35)', x0, 6, w, 7); R(g, '#3a4a50', x0 + 1, 7, w - 2, 5); R(g, '#5a6e74', x0 + 2, 7, w - 5, 1); R(g, '#8aa0a4', x0 + 3, 9, 2, 1);
  });
  // 藥櫃：一整面小抽屜
  defObj(O.ZX_MEDCAB, 16, 30, 1, 1, (g) => {
    R(g, OUT, 0, 0, 16, 29); R(g, wood[2], 1, 1, 14, 27); R(g, wood[3], 1, 1, 14, 1);
    for (let y = 2; y < 27; y += 5) for (let x = 1; x < 15; x += 5) { R(g, wood[1], x, y, 4, 4); R(g, '#e8dcc0', x + 1, y + 1, 2, 1); R(g, '#c8a040', x + 1, y + 3, 2, 1); }
  });
  defObj(O.ZX_DRYRACK, 16, 28, 1, 1, (g) => {
    shadow(g, 1, 26, 14);
    for (const x of [1, 13]) post(g, x, 4, 23, ['#5a5a3a', '#8a8a5a', '#aaa870']);
    for (const y of [5, 12, 19]) { R(g, OUT, 0, y, 16, 4); R(g, '#c8b880', 1, y + 1, 14, 2); for (let x = 2; x < 14; x += 3) R(g, ['#6a8a4a', '#a88a5a', '#8a5a3a'][(x + y) % 3], x, y + 1, 2, 1); }
  });
  // 神像：泥塑山神，紅袍，捧穀穗；神台
  defObj(O.ZX_IDOL, 16, 34, 1, 1, (g) => {
    shadow(g, 0, 32, 16);
    R(g, OUT, 0, 22, 16, 11); R(g, wood[2], 1, 23, 14, 9); R(g, wood[3], 1, 23, 14, 1); R(g, red[1], 1, 27, 14, 1);
    R(g, OUT, 3, 7, 10, 16); R(g, red[1], 4, 8, 8, 14); R(g, red[2], 4, 8, 3, 14);
    R(g, OUT, 4, 1, 8, 8); R(g, '#c8a070', 5, 2, 6, 6); R(g, '#e0b888', 5, 2, 3, 2); R(g, '#3a2a20', 6, 4, 1, 1); R(g, '#3a2a20', 9, 4, 1, 1); R(g, '#6a5a50', 5, 7, 6, 2);
    R(g, '#d9b45a', 6, 12, 4, 6); R(g, '#e8c45a', 7, 11, 2, 2);
  });
  defObj(O.ZX_COFFIN, 16, 16, 1, 1, (g) => {
    shadow(g, 1, 14, 14);
    R(g, OUT, 1, 2, 14, 12); R(g, '#8a7458', 2, 3, 12, 10); R(g, '#a89070', 2, 3, 12, 2); R(g, '#6a5440', 2, 12, 12, 1); R(g, '#e8e4dc', 5, 6, 6, 1);
  });
  defObj(O.ZX_IRON, 16, 24, 1, 1, (g) => {
    shadow(g, 0, 22, 16);
    R(g, OUT, 0, 2, 16, 2); R(g, '#7a4a3a', 0, 2, 16, 1); R(g, OUT, 0, 20, 16, 2);
    for (let x = 1; x < 16; x += 3) { R(g, OUT, x, 2, 2, 20); R(g, '#8a5a48', x, 3, 1, 18); }
  });
  // 市集攤：0 布攤（一疊一疊的布匹）、1 雜貨（碗、簍、繩）、2 炊餅（蒸籠冒汽）
  defObj(O.ZX_STALL, 16, 26, 3, 2, (g, v, f) => {
    shadow(g, 0, 24, 16);
    R(g, OUT, 0, 13, 16, 11); R(g, wood[2], 1, 14, 14, 4); R(g, wood[3], 1, 14, 14, 1); for (const x of [1, 13]) R(g, wood[1], x, 18, 2, 6);
    for (const x of [0, 14]) { R(g, OUT, x, 0, 2, 14); R(g, wood[1], x, 1, 1, 12); }
    R(g, OUT, 0, 0, 16, 4); for (let x = 1; x < 15; x += 2) R(g, x % 4 === 1 ? '#e8e0d0' : ['#4a6a9a', '#7a8a4a', '#a8483a'][v], x, 1, 2, 2);
    if (v === 0) for (let i = 0; i < 3; i++) { R(g, OUT, 2 + i * 4, 9, 4, 5); R(g, ['#4a6a9a', '#a8483a', '#d8c890'][i], 3 + i * 4, 10, 2, 3); }
    else if (v === 1) { R(g, OUT, 2, 9, 5, 5); R(g, '#c8b080', 3, 10, 3, 3); R(g, OUT, 8, 10, 6, 4); R(g, '#e8e4dc', 9, 11, 4, 2); R(g, '#4a6a9a', 9, 12, 4, 1); }
    else { for (const x of [2, 8]) { R(g, OUT, x, 8, 6, 6); R(g, '#c8a870', x + 1, 9, 4, 4); R(g, '#a8885a', x + 1, 11, 4, 1); } R(g, 'rgba(240,240,240,.45)', 4 + f, 4, 2, 4); R(g, 'rgba(240,240,240,.35)', 10 - f, 5, 2, 3); }
  });
  // 告示牌：兩根柱子撐一塊板，貼著城門時辰與過路費的告示
  defObj(O.ZX_NOTICE, 16, 30, 1, 1, (g) => {
    shadow(g, 1, 28, 14);
    for (const x of [2, 12]) { R(g, OUT, x, 10, 3, 19); R(g, wood[2], x + 1, 11, 1, 17); }
    R(g, OUT, 0, 1, 16, 14); R(g, wood[1], 1, 2, 14, 12); R(g, '#1c1c24', 1, 2, 14, 2);
    R(g, '#e6dcc0', 2, 5, 12, 8); for (let y = 6; y < 12; y += 2) R(g, '#5a5040', 3, y, 10, 1); R(g, '#c03a2e', 11, 10, 2, 2);
  });
  // 公用的灶：土磚灶、大鐵鍋（兩格冒煙）
  defObj(O.ZX_ZAO, 16, 22, 1, 2, (g, v, f) => {
    shadow(g, 0, 20, 16);
    R(g, OUT, 0, 10, 16, 10); R(g, '#8a6a4a', 1, 11, 14, 8); R(g, '#a8845a', 1, 11, 14, 1); R(g, '#6a4a34', 4, 13, 1, 6); R(g, '#6a4a34', 10, 12, 1, 7);
    R(g, OUT, 5, 15, 6, 5); R(g, '#2a1a10', 6, 16, 4, 4); R(g, f ? '#f6b23c' : '#e8672e', 7, 17, 2, 2);
    R(g, OUT, 2, 7, 12, 4); R(g, '#2a2a30', 3, 8, 10, 2);
    R(g, 'rgba(200,200,200,.4)', 6 + f, 1, 3, 6);
  });
  for (const id of [O.ZX_GTOWER, O.ZX_SCREEN, O.ZX_DESK, O.ZX_GRANARY, O.ZX_FORGE, O.ZX_QUENCH, O.ZX_ARCH, O.ZX_DRUM]) OBJSPR[id].ox = 0;   // 寬的：從左邊那格畫起（其餘格放 O.WIDE）
  if (SEASON === 3) for (const id of [O.ZX_GTOWER, O.ZX_DRUM, O.ZX_LION, O.ZX_SCREEN, O.ZX_GRANARY, O.ZX_ARCH, O.ZX_ARCHV, O.ZX_BOUNTY, O.ZX_NOTICE, O.ZX_STALL, O.ZX_TOLL]) for (const fs of OBJSPR[id].v) for (const c of fs) snowCap(c, id);
}
{ const br0 = buildRoadSprites; buildRoadSprites = function () { br0(); buildZhenxiSprites(); }; }
for (const [id, c] of [[O.ZX_GATE, '#7a5236'], [O.ZX_GTOWER, '#241d2c'], [O.ZX_DRUM, '#8a2e24'], [O.ZX_SCREEN, '#565e6c'], [O.ZX_GRANARY, '#9a6c48'], [O.ZX_FORGE, '#e8672e'],
  [O.ZX_ARCH, '#b0402e'], [O.ZX_ARCHV, '#b0402e'], [O.ZX_LOCKED, '#e8c45a'], [O.ZX_TOLL, '#9a6c48'], [O.ZX_BOUNTY, '#1c1c24'], [O.ZX_PUDDLE, '#3a4a50'], [O.ZX_STALL, '#c8a870'], [O.ZX_COFFIN, '#8a7458']]) ODEF[id].mini = c;
