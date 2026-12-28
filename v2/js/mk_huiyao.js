'use strict';
/* V2-8B 市集區（灰窯鎮的一半＋兩鎮共用的接法；渡陰關在 mk_duyin.js，畫在 art_mk_hd.js）
 * 灰窯鎮「窯市」：西南的木柵往南推到 y54（world.js TOWN_EXT 多兩塊），裡面是陶坊、茶棚、兩間民居、八個攤位的空地。
 * 攤位只留空地，攤子、攤主、逛街的人、趕集夜市都讀 MAPS[圖].town.market 自己擺（8A）：
 *   rect 市集範圍（含牆）；slots [x, y, 等級 1–4, 貨類]：攤子畫在 (x,y) 寬兩格，攤主站 (x,y−1)，客人從 (x,y+1)、(x+1,y+1) 買，這五格永遠是空的；
 *   spots 逛街的人站的地方；night 夜市也擺的攤位（slots 的索引）。 */

/* ---------- 兩鎮共用 ---------- */
function xbkRect(x0, y0, x1, y1, fn) { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) fn(x, y, K(x, y)); }
// 擺設：[x, y, 物件, 變體, 寬兩格]
function xbkPut(list) { for (const [x, y, o, v, w] of list) { const k = K(x, y); OB[k] = o; if (v !== undefined) OVAR[k] = v; if (w) OB[k + 1] = O.WIDE; } }
// 貨價的八成不低於物品的原價：別家收購封頂在同圖店價的八成（trade.js sellPrice），訂低了會壓到玩家自己做的東西的賣價
// 店：{ id: [名字, 圖上的鎮, 種類, 營業時段, 貨架, 收什麼, 本錢, [小地圖的字, 用途]] }
function xbkShop(id, n, place, type, hours, stock, buy, cash, use) {
  SHL_DATA.BUILDINGS[id] = Object.assign({ place, type, name: n, reg: 'zz', hours }, buy.buys ? { buys: buy.buys } : {});   // reg：不算進灰窯原的行情
  SHOPS[id] = Object.assign({ n, stock }, buy); SHOP_CASH[id] = cash; BUSE[id] = use;
}
const XBK_FOLK = [];
function xbkNpc(id, map, role, job, sex, temper, look, o) {
  DEF[id] = Object.assign({ id, n: NPC_GEN.nameOf(id, job, sex), role, job, temper, lvl: 2, per: 4, map, look }, o);
  AFF_GIFT[id] = GIFT_JOB[job]; XBK_FOLK.push(id);
}
// 舊存檔、舊局：人和貨架補上；存檔時站在現在是牆的地方，挪到旁邊
{ const NS0 = npcSync; npcSync = function () {
  NS0.apply(this, arguments); if (!S || !S.ents) return; const m = mapId(), T = MAPS[m] && MAPS[m].town, R0 = T && T.market && T.market.rect; if (!R0) return;
  for (const id of XBK_FOLK) { const d = DEF[id]; if (d.map !== m) continue;
    if (d.shop && !S.shops[d.shop]) S.shops[d.shop] = SHOPS[d.shop].stock.map(([i, n]) => ({ id: i, n })); if (d.shop) shopCash(d.shop);
    if (!S.ents.some(e => e.def === id)) {
      if (m === 'wild') for (const e of S.ents) if (e.k === 'mon' && !e.dead && floInRect(R0, e.x, e.y)) placeNear(e, 74, 51);   // 舊存檔：那塊原本是荒地，野獸還站在裡面
      const e = mkNpc(d), a = anchorOf(d, hour()); refreshBag(e); S.ents.push(e); placeNear(e, a[1], a[2]);
    } }
  const walled = (x, y, e) => floInRect(R0, x, y) && OB[K(x, y)] && !passable(x, y, e.k === 'npc' ? e : undefined) && (isWallObj(OB[K(x, y)]) || OB[K(x, y)] === O.PALISADE || ODEF[OB[K(x, y)]].b);
  const free = (x, y) => T.market.spots.slice().sort((a, b) => Math.abs(a[0] - x) + Math.abs(a[1] - y) - Math.abs(b[0] - x) - Math.abs(b[1] - y)).find(([a, b]) => !entAt(a, b) && !(P.x === a && P.y === b));
  for (const e of [P].concat(S.ents, S.gitems || [])) if (e.st !== 's' && walled(e.x, e.y, e) && !(e === P && P._path)) { const p = free(e.x, e.y); if (p) [e.x, e.y] = p; }
}; }

/* ---------- 灰窯鎮的地 ---------- */
const XBK_YARD = [48, 43, 71, 54];
TOWN_EXT.push([48, 45, 71, 54], [61, 43, 71, 46]);
const xbkInYard = (x, y) => floInRect(XBK_YARD, x, y) && (y >= 45 || x >= 62);
{ const home = (id, x, d) => ({ id, n: '民居', x, y: 45, w: 5, h: 4, wall: O.WALL_H, floor: G.WOOD, doors: [[x + 2, 48, { night: 1 }]], wins: [[x + 1, 48]], house: 1 });
  for (const b of [
    { id: 'hy_xbcha', n: '窯邊茶棚', x: 48, y: 45, w: 6, h: 5, wall: O.WALL_H, floor: G.WOOD, doors: [[51, 49, { night: 2 }]], wins: [[49, 49]] },
    home('hy_xbh1', 53), home('hy_xbh2', 57),
    { id: 'hy_xbtao', n: '窯市陶坊', x: 65, y: 49, w: 7, h: 6, wall: O.WALL_H, floor: G.STONE, doors: [[67, 49, { night: 2 }]], wins: [[69, 49]] }
  ]) { BIDX[b.id] = BLD.length; BLD.push(b); } }
// 主街：從入口下來、橫過南邊那排攤子；其餘是灰燼地
const xbkBrickAt = (x, y) => (x >= 64 && x <= 66 && y <= 48) || (y >= 47 && y <= 48 && x >= 62 && x <= 68) || (x >= 61 && x <= 64 && y >= 49 && y <= 52) || (y >= 52 && y <= 53) || (x >= 50 && x <= 52 && y >= 50);
MAPS.wild.town.market = {
  rect: XBK_YARD,
  slots: [[62, 44, 1, 'food'], [67, 44, 1, 'goods'], [60, 51, 2, 'fresh'], [56, 51, 2, 'any'], [69, 44, 3, 'any'], [53, 51, 3, 'food'], [63, 51, 4, 'goods'], [49, 52, 4, 'fresh']],
  spots: [[64, 46], [66, 47], [65, 45], [63, 46], [58, 49], [56, 49], [52, 53], [58, 52], [62, 49], [55, 52], [62, 53], [64, 53], [67, 46], [52, 50]],
  night: [0, 1, 3, 4, 5]
};
// buildWorld 在長草木之前叫一次（world.js）；房子已經照 BLD 蓋好
function xbkHuiyao() {
  const [x0, , x1, y1] = XBK_YARD;
  xbkRect(62, 43, 70, 43, (x, y, k) => { OB[k] = 0; });   // 拆掉舊的南柵那一段
  xbkRect(x0, 43, x1, y1, (x, y, k) => {
    if (!xbkInYard(x, y) || BIN[k] >= 0) return;
    GR[k] = G.PATH; OB[k] = x === x1 || y === y1 || (x === x0 && y > 45) || (x === 61 && y < 46) ? O.PALISADE : 0;
  });
  xbkRect(62, 42, 68, 42, (x, y, k) => { GR[k] = G.PATH; });
  SIGNS[K(85, 19)] += '\n西南木柵外推：窯市（陶坊、茶棚、攤子）';
  xbkPut([
    [63, 42, O.XBK_ARCH, 0], [67, 42, O.XBK_PIL],
    [69, 48, O.XBK_KILN, 0, 1], [62, 47, O.XBK_RACK, 0, 1],
    [59, 53, O.XBK_WOOD, 0, 1], [54, 50, O.XBK_JARS, 1], [55, 53, O.XBK_LAMP, 0], [64, 50, O.XBK_LAMP, 0], [68, 46, O.XBK_LAMP, 0],
    [49, 50, O.XBK_FLAG, 1], [65, 48, O.XBK_FLAG, 0], [57, 49, O.XBK_JARS, 2],
    // 陶坊：貨架、櫃台、拉坯輪、晾著的罐；茶棚：茶灶、貨架、櫃台、桌椅
    [69, 50, O.XBK_SHELF, 0], [70, 50, O.XBK_SHELF, 0], [69, 52, O.COUNTER], [70, 52, O.COUNTER], [66, 53, O.XBK_WHEEL, 0], [70, 53, O.XBK_JARS, 0],
    [49, 46, O.XBK_STOVE, 0], [52, 46, O.XBK_SHELF, 1], [49, 47, O.COUNTER], [50, 47, O.COUNTER], [49, 48, O.TABLE, 3], [50, 48, O.STOOL, 2],
    [54, 46, O.BED, 1], [56, 46, O.BED, 0], [55, 46, O.XBK_JARS, 2], [58, 46, O.BED, 2], [60, 46, O.TABLE, 4]
  ]);
}
{ const R0 = regionName; regionName = function (x, y) { const r = R0.apply(this, arguments); return onWild() && r === TOWN_NAME && xbkInYard(x, y) ? '窯市' : r; }; }

/* ---------- 新柵壓到的事件座標挪開；窯市只在堤沒守住時淹 ---------- */
PG_AT.huiyao.route[2] = [70, 57];      // 灑石灰的路線：原本 (70,47) 在新柵裡
FEUD_AT.camp.hu = [75, 51];            // 火併的西營：原本 (64,48)
FEUD_AT.body[0] = [74, 54];            // 原本 (70,53)
Object.assign(DY_SLOTS.find(L => L.x === 70 && L.y === 50), { x: 53, y: 60, k: ['altar'] });   // 鎮南的荒地：原本 (70,50) 在南門的安全帶裡（safe.js），本來就只放得了野壇；新位置照舊只放野壇
FLO_AT.dike = FLO_AT.dike.filter(([x]) => x > 71);
{ const Z0 = floZone; floZone = function (m, a, b, k, x) { return m === 'wild' && xbkInYard(a, b) ? k === 'breach' && !x.held : Z0.apply(this, arguments); }; }
TW_PAT.huiyao.splice(3, 0, [15, 66, 46, 3]);   // 加派的巡邏下午繞進窯市

/* ---------- 店與人 ---------- */
xbkShop('hy_xbtao', '窯市陶坊', 'huiyao', 'market', [420, 1140], [['xj_bowl', 8, 8], ['se_jar', 8, 3], ['bxn_jar', 2, 7]], { buys: 'all', only: ['wood', 'xj_bowl', 'se_jar'] }, 160, ['陶', '買碗買罐，收柴']);
xbkShop('hy_xbcha', '窯邊茶棚', 'huiyao', 'tea', [330, 1170], [['tea', 10, 2], ['fl_kcake', 6, 4], ['bread', 6, 4], ['r_ck_ginger', 2, 15]], { buys: 'all', only: ['egg', 'veg_honey', 'se_tea'] }, 80, ['茶', '喝的吃的，收雞蛋和蜜']);
xbkNpc('xbk_tao', 'wild', '陶坊掌櫃', 'trader', 'm', 'frank', { head: 'beard', hair: '#8a8078', skin: 2, body: 'apron', cloth: '#9a4f36' },
  { shop: 'hy_xbtao', pos: [69, 51], bed: [54, 46], sleep: [21, 5], sched: [[6, 69, 51, 0], [19, 51, 47, 1]],
    lines: ['碗敲一敲再買，聲音清的才沒裂。', '龍窯燒大件，我這小窯專燒碗。', '罐底有我的指印，認得出是誰做的。', '柴我收。燒窯的人，柴永遠不嫌多。', '開窯那天來，剛出來的碗還燙手。'],
    warm: ['架子最裡面那排是我留的，你先挑。', '這只釉流得好看，本來捨不得賣。'] });
xbkNpc('xbk_tu', 'wild', '陶坊拉坯的', 'miner', 'f', 'mild', { head: 'bun', hair: '#2e2622', skin: 1, body: 'apron', cloth: '#6f7f8a' },
  { pos: [67, 53], bed: [56, 46], sleep: [22, 6], sched: [[6, 67, 53, 0], [11, 64, 47, 1], [13, 67, 53, 0], [18, 58, 50, 1]],
    lines: ['手一抖，碗就歪了。先別逗我笑。', '坯要晾三天，下雨就得五天。', '泥是東坡挖的，篩過兩遍才細。', '中午我到架子邊翻坯，一面曬一面翻。'],
    warm: ['給你拉一只小的，刻上你的名字？', '我想試一種青的釉，師傅說隨我。'] });
xbkNpc('xbk_cha', 'wild', '茶棚老闆娘', 'trader', 'f', 'frank', { head: 'bun', hair: '#3a2a22', skin: 1, body: 'dress', cloth: '#4f7d5a' },
  { shop: 'hy_xbcha', pos: [50, 46], bed: [58, 46], sleep: [21, 5], sched: [[5, 50, 46, 0], [20, 59, 50, 1]],
    lines: ['窯工下工先來我這兒，嗓子全是灰。', '薑湯現煮的，喝完額頭冒汗才算數。', '壺是隔壁燒的，摔了他還得賠我一把。', '雞蛋有就拿來，我烤餅用得兇。', '早市看人，晚市看月亮，我都有得看。'],
    warm: ['你坐裡邊，那張凳子不搖。', '這壺算我的，下回帶點蜜來。'] });
