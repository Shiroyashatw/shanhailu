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
  defObj(O.ZX_GATE, 16, 30, 2, 1, DDD.ZX_GATE);
  // 門樓、角樓（寬兩格）：包磚墩台、垛口，台上木柱與黑紅欄杆（不畫頂）；1 角樓多一面白虎小旗
  defObj(O.ZX_GTOWER, 32, 54, 2, 4, CCD.ZX_GTOWER);
  // 鐘鼓樓（三格寬）：兩層石台，台上一面大鼓與一口銅鐘
  defObj(O.ZX_DRUM, 48, 72, 1, 1, CCD.ZX_DRUM);
  // 石獅：0 朝右（左邊那隻）、1 朝左
  defObj(O.ZX_LION, 16, 26, 2, 1, DDD.ZX_LION);
  // 影壁（三格寬）：灰磚壁身、壁心一塊白底浮雕虎紋、壁頂一道瓦脊
  defObj(O.ZX_SCREEN, 48, 34, 1, 1, CCD.ZX_SCREEN);
  // 大案（寬兩格）：烏木案面、令箭筒、印匣、公文
  defObj(O.ZX_DESK, 32, 20, 1, 1, CCD.ZX_DESK);
  // 高腳倉（寬兩格）：四根木柱撐起的木倉，倉門貼封條
  defObj(O.ZX_GRANARY, 32, 40, 1, 1, CCD.ZX_GRANARY);
  // 大鍛爐（寬兩格）：磚砌爐身、爐口火光（兩格閃）
  defObj(O.ZX_FORGE, 32, 40, 1, 4, CCD.ZX_FORGE);
  defObj(O.ZX_BELLOWS, 16, 22, 1, 2, DDD.ZX_BELLOWS);
  defObj(O.ZX_QUENCH, 32, 18, 1, 2, DDD.ZX_QUENCH);
  defObj(O.ZX_BLANKS, 16, 26, 2, 1, DDD.ZX_BLANKS);
  // 香爐：三足銅爐、插香、煙（兩格）
  defObj(O.ZX_CENSER, 16, 26, 1, 4, DDD.ZX_CENSER);
  // 粥鍋：灶上一口大鍋，冒白汽（兩格）
  defObj(O.ZX_GRUEL, 16, 24, 1, 4, DDD.ZX_GRUEL);
  // 晾衣繩：0 洗過的衣裳；1 東郊的破衣（兩格擺動）
  defObj(O.ZX_LINE, 16, 26, 2, 4, DDD.ZX_LINE);
  // 牌樓：橫的（五格寬，跨在南北向的路上）；匾的字照變體：0 南城、1 軍城
  const plaque = (g, x, y, w, t) => { R(g, OUT, x, y, w, 9); R(g, '#1c1c24', x + 1, y + 1, w - 2, 7); R(g, '#d9b45a', x + 2, y + 2, w - 4, 1); R(g, '#d9b45a', x + 2, y + 6, w - 4, 1); for (let i = 0; i < 2; i++) { const cx = x + w / 2 - 6 + i * 8; R(g, '#d9b45a', cx, y + 3, 4, 1); R(g, '#d9b45a', cx + 1 + (t + i) % 3, y + 3, 1, 3); R(g, '#d9b45a', cx, y + 5, 4, 1); } };
  defObj(O.ZX_ARCH, 80, 60, 2, 1, (g, v) => { CCD.ZX_ARCH(g); plaque(g, 30, 20, 20, v); });
  // 牌樓：直的（東西向的大街上，從上面看是一道窄長的樑；五格高，畫在南邊那根柱子的格子上）
  defObj(O.ZX_ARCHV, 16, 100, 1, 1, CCD.ZX_ARCHV);
  // 鎖著的門（嵌在牆上）：0 義莊（門楣一盞白燈籠、門上貼黃符）；1 不掛牌的門（門板發黑，門縫底下透一線光）
  defObj(O.ZX_LOCKED, 16, 28, 2, 1, DDD.ZX_LOCKED);
  // 稅卡桌：帳簿、算盤、小秤、令旗
  defObj(O.ZX_TOLL, 16, 26, 1, 2, DDD.ZX_TOLL);
  // 懸賞榜：黑框，貼三張帶畫像的榜文，蓋白虎軍的朱印
  defObj(O.ZX_BOUNTY, 16, 30, 1, 1, DDD.ZX_BOUNTY);
  defObj(O.ZX_PUDDLE, 16, 16, 2, 1, DDD.ZX_PUDDLE);
  // 藥櫃：一整面小抽屜
  defObj(O.ZX_MEDCAB, 16, 30, 1, 1, DDD.ZX_MEDCAB);
  defObj(O.ZX_DRYRACK, 16, 28, 1, 1, DDD.ZX_DRYRACK);
  // 神像：泥塑山神，紅袍，捧穀穗；神台
  defObj(O.ZX_IDOL, 16, 34, 1, 1, DDD.ZX_IDOL);
  defObj(O.ZX_COFFIN, 16, 16, 1, 1, DDD.ZX_COFFIN);
  defObj(O.ZX_IRON, 16, 24, 1, 1, DDD.ZX_IRON);
  // 市集攤：0 布攤（一疊一疊的布匹）、1 雜貨（碗、簍、繩）、2 炊餅（蒸籠冒汽）
  defObj(O.ZX_STALL, 16, 26, 3, 4, DDD.ZX_STALL);
  // 告示牌：兩根柱子撐一塊板，貼著城門時辰與過路費的告示
  defObj(O.ZX_NOTICE, 16, 30, 1, 1, DDD.ZX_NOTICE);
  // 公用的灶：土磚灶、大鐵鍋（兩格冒煙）
  defObj(O.ZX_ZAO, 16, 22, 1, 4, DDD.ZX_ZAO);
  for (const id of [O.ZX_GTOWER, O.ZX_SCREEN, O.ZX_DESK, O.ZX_GRANARY, O.ZX_FORGE, O.ZX_QUENCH, O.ZX_ARCH, O.ZX_DRUM]) OBJSPR[id].ox = 0;   // 寬的：從左邊那格畫起（其餘格放 O.WIDE）
  if (SEASON === 3) for (const id of [O.ZX_GTOWER, O.ZX_DRUM, O.ZX_LION, O.ZX_SCREEN, O.ZX_GRANARY, O.ZX_ARCH, O.ZX_ARCHV, O.ZX_BOUNTY, O.ZX_NOTICE, O.ZX_STALL, O.ZX_TOLL]) for (const fs of OBJSPR[id].v) for (const c of fs) snowCap(c, id);
}
{ const br0 = buildRoadSprites; buildRoadSprites = function () { br0(); buildZhenxiSprites(); }; }
for (const [id, c] of [[O.ZX_GATE, '#7a5236'], [O.ZX_GTOWER, '#241d2c'], [O.ZX_DRUM, '#8a2e24'], [O.ZX_SCREEN, '#565e6c'], [O.ZX_GRANARY, '#9a6c48'], [O.ZX_FORGE, '#e8672e'],
  [O.ZX_ARCH, '#b0402e'], [O.ZX_ARCHV, '#b0402e'], [O.ZX_LOCKED, '#e8c45a'], [O.ZX_TOLL, '#9a6c48'], [O.ZX_BOUNTY, '#1c1c24'], [O.ZX_PUDDLE, '#3a4a50'], [O.ZX_STALL, '#c8a870'], [O.ZX_COFFIN, '#8a7458']]) ODEF[id].mini = c;
