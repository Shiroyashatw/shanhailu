'use strict';
/* V2-IA 鎮西城與東郊：第二大區的城（白虎軍的治所）。官道圖北緣、石橋西頭往北的岔路走 3 小時到東緣。
 * 圖照共用的 MW×MH（112×80）排：文件寫的約 124×92，座標照比例收進來（城牆 x14–90、y4–74；東門 y39–41；南門、北門 x49–51）。
 * 由東往西：東緣的官道 → 東郊雜居巷（路北）→ 東口關（稅卡、白虎兵、拒馬）＝城的東門 → 東西大街（y39–41）與南北大街（x49–51）→ 鐘鼓樓前的十字口。
 * 城裡三坊用坊牆與牌樓分開：東市（大街兩側：西城客棧、天星商號、懸壺總社、市集空地、鎮西驛）、軍城（自己一圈坊牆，門朝南：牢、將軍府、糧倉、
 * 白虎營的校場與營房、軍需帳、破曉分營）、南城（洪爐會總坊、神龕與施粥、民居、井、晾衣巷、不掛牌的門與義莊，兩扇都鎖著）。西邊是城牆，沒有門。
 * 這一批：店能買賣、客棧與東郊能住、城門照時辰開關（22:00–05:00）、東口關收過路費、施粥、糧倉只收生肉。王法盤查、城況、第三套物價、牢的規則、
 * 固定懸賞、總社與本營的入會、山會留給第 17 批：那些地方先有建築、人、牌子與榜，互動只說一句。
 * 舊版依據：docs/specs/SPEC-REGION2.md（:19-20、:228-254、:421-438）、js/region_zz.js（物品 :13-21、建築與貨架 :29-48、職位 :50-56、夜閉 :149）。
 * 存檔 S.zx { paid 東口關付過的日, inn 這次住哪裡（'inn' 西城客棧／'jiao' 東郊）, zhou 領過粥的那一頓, warn 第一次進關的提醒 }，缺了就補。 */

const ZX_ENTRY = [110, 40];
const zxS = () => S.zx || (S.zx = { paid: -1, inn: 'inn', zhou: -1, warn: 0 });
const ZX_WALL = [14, 4, 90, 74];   // 城牆外框（兩格厚）
const ZX_EXT = [[0, 55, 15, 74]];   // 第 38 批 8C：南城的西牆往外推出去的一塊（含牆），大宅在裡面（home_xishan.js）
const ZX_GATES = { e: [[89, 39], [89, 40], [89, 41]], s: [[49, 73], [50, 73], [51, 73]], n: [[49, 5], [50, 5], [51, 5]] };   // 門扇（關門時擺 O.ZX_GATE）
const ZX_SHUT = [22, 5];   // 夜閉：22:00–05:00（舊版 region_zz.js:149）
const ZX = { toll: 2, bribe: 5, jiao: 4, inn: 10, heal: 6, gruel: 25 };   // 過路費、塞給門卒、東郊借宿、西城客棧、破曉分營包紮（同破曉營）、一碗粥的飽食
const ZX_ZHOU = [[6, 7], [17, 18]];   // 施粥：清晨、傍晚各一個時辰
const zxGateShut = (t) => SHL_TIME.inHours([ZX_SHUT[0] * 60, ZX_SHUT[1] * 60], t === undefined ? S.t : t);
const zxZhouNow = () => { const h = hour(); const i = ZX_ZHOU.findIndex(([a, b]) => h >= a && h < b); return i < 0 ? -1 : day() * 2 + i; };

/* ---------- 建築（BLD 收所有鎮的，帶 map） ---------- */
const ZX_HOUSE = (id, x, y, north) => ({ id, n: '民居', x, y, w: 6, h: 5, wall: O.WALL_H, floor: G.WOOD, doors: [[x + 2, north ? y : y + 4, { night: 1 }]], wins: [[x + 4, north ? y : y + 4]], house: 1 });
const ZX_SHED = (id, x, y, w, north) => ({ id, n: '東郊棚屋', x, y, w, h: 4, wall: O.WALL_H, floor: G.TAMP, doors: [[x + 2, north ? y : y + 3, {}]], wins: [], house: 1 });
const ZX_BLD = [
  // 軍城
  { id: 'zx_jail', n: '鎮西大牢', x: 16, y: 6, w: 6, h: 8, wall: O.WALL_S, floor: G.STONE, doors: [[18, 13, { always: 3 }], [18, 10, { always: 3, inner: 1 }]], wins: [[19, 6]] },   // 柵門（V2-BA）
  { id: 'zx_fu', n: '鎮西將軍府', x: 23, y: 6, w: 16, h: 13, wall: O.WALL_S, floor: G.STONE, doors: [[30, 18, { night: 3 }], [30, 12, { always: 2, inner: 1 }]], wins: [[26, 18], [35, 18]], iw: [[24, 12, 37, 12]] },
  { id: 'zx_granary', n: '鎮西糧倉', x: 40, y: 6, w: 7, h: 14, wall: O.WALL_S, floor: G.TAMP, doors: [[43, 19, { night: 2 }]], wins: [] },
  { id: 'zx_bar1', n: '白虎營營房', x: 34, y: 21, w: 13, h: 4, wall: O.WALL_S, floor: G.TAMP, doors: [[40, 24, {}]], wins: [[37, 24], [44, 24]] },
  { id: 'zx_bar2', n: '白虎營營房', x: 34, y: 26, w: 13, h: 4, wall: O.WALL_S, floor: G.TAMP, doors: [[40, 29, {}]], wins: [[37, 29], [44, 29]] },
  { id: 'zx_bar3', n: '白虎營營房', x: 34, y: 31, w: 13, h: 4, wall: O.WALL_S, floor: G.TAMP, doors: [[40, 34, {}]], wins: [[37, 34], [44, 34]] },
  // 東市
  { id: 'zx_inn', n: '西城客棧', x: 58, y: 26, w: 12, h: 12, wall: O.WALL_H, floor: G.WOOD, doors: [[63, 37, {}], [60, 31, { always: 2, room: 'r1', inner: 1 }], [63, 31, { always: 2, inner: 1 }], [67, 31, { always: 2, inner: 1 }]],
    wins: [[60, 37], [67, 37]], iw: [[59, 31, 68, 31], [62, 27, 62, 30], [65, 27, 65, 30]] },
  { id: 'zx_market', n: '鎮西天星商號', x: 71, y: 23, w: 14, h: 15, wall: O.WALL_H, floor: G.WOOD, doors: [[77, 37, { night: 2 }], [77, 30, { always: 2, inner: 1 }]], wins: [[73, 37], [82, 37]], iw: [[72, 30, 83, 30]] },
  { id: 'zx_apoth', n: '懸壺總社', x: 58, y: 43, w: 10, h: 9, wall: O.WALL_H, floor: G.WOOD, doors: [[62, 43, { night: 2 }]], wins: [[60, 43], [65, 43]] },
  { id: 'zx_post', n: '鎮西驛', x: 80, y: 43, w: 9, h: 9, wall: O.WALL_H, floor: G.WOOD, doors: [[84, 43, { night: 2 }]], wins: [[82, 43], [86, 43]] },
  // 南城
  { id: 'zx_forge', n: '洪爐會總坊', x: 16, y: 45, w: 14, h: 10, wall: O.WALL_S, floor: G.STONE, doors: [[23, 54, {}]], wins: [[19, 54], [27, 54]] },
  { id: 'zx_shrine', n: '鎮西神龕', x: 34, y: 45, w: 12, h: 9, wall: O.WALL_S, floor: G.STONE, doors: [[39, 53, {}]], wins: [[36, 53], [43, 53]] },
  { id: 'zx_ghost', n: '不掛牌的屋子', x: 34, y: 64, w: 6, h: 5, wall: O.WALL_H, floor: G.TAMP, doors: [], wins: [], locked: [36, 64, 1] },
  { id: 'zx_yizhuang', n: '義莊', x: 41, y: 64, w: 6, h: 9, wall: O.WALL_S, floor: G.STONE, doors: [], wins: [], locked: [43, 64, 0] },
  ZX_HOUSE('zx_h1', 16, 57), ZX_HOUSE('zx_h2', 23, 57), ZX_HOUSE('zx_h3', 34, 57), ZX_HOUSE('zx_h4', 41, 57),
  ZX_HOUSE('zx_h5', 16, 64, 1), ZX_HOUSE('zx_h6', 23, 64, 1),
  ZX_HOUSE('zx_h7', 53, 56), ZX_HOUSE('zx_h8', 60, 56), ZX_HOUSE('zx_h9', 53, 64, 1), ZX_HOUSE('zx_h10', 60, 64, 1),
  ZX_HOUSE('zx_h11', 54, 8), ZX_HOUSE('zx_h12', 61, 8), ZX_HOUSE('zx_h13', 54, 15), ZX_HOUSE('zx_h14', 61, 15),
  // 東郊雜居巷（城外，路北）
  ZX_SHED('zx_s1', 94, 27, 5), ZX_SHED('zx_s2', 100, 26, 5), ZX_SHED('zx_s3', 106, 27, 4),
  ZX_SHED('zx_s4', 94, 33, 5, 1), ZX_SHED('zx_s5', 100, 33, 5, 1), ZX_SHED('zx_s6', 106, 33, 4, 1)
];
for (const b of ZX_BLD) { b.map = 'zhenxi'; BIDX[b.id] = BLD.length; BLD.push(b); }
const ZX_RECT = [14, 4, 90, 74];
const ZX_INNS = { inn: { pos: [60, 29], bed: [59, 27] }, jiao: { pos: [95, 29], bed: [95, 28] } };   // 西城客棧左邊那間客房；東郊第一間棚屋的草鋪
const ZX_JAIL = [18, 8], ZX_EVID = K(20, 12);
// 鎮內小地名
const zxWhere = (x, y) => (x >= 16 && x <= 47 && y <= 36 ? '軍城' : x <= 47 && y >= 43 ? '南城' : x >= 48 && x <= 57 && y >= 32 && y <= 46 ? '鐘鼓樓前' : y >= 38 && y <= 42 ? (x <= 47 ? '東西大街' : '東市') : x >= 49 && x <= 51 ? '南北大街' : x >= 52 && y >= 22 && y <= 52 ? '東市' : x >= 52 ? '東市後街' : '');

/* ---------- 店（貨架照 region_zz.js 的 stock；行情第 17 批才有第三套，先用標價；ITEMS 還沒有的代號補貨時濾掉） ---------- */
const ZX_SHOP = {
  zx_market: { type: 'market', buys: 'all', identify: true, stock: [['bag_travel', 48], ['bag_trade', 96], ['bag_fine', 180], ['cap', 9], ['hat', 7], ['gloves', 8], ['boots', 14], ['belt', 12], ['mask', 8], ['bread', 3, 10], ['tea', 2, 6], ['incense', 1, 5], ['wood', 1, 10], ['tinder', 2, 5], ['straw', 10], ['tarp', 18, 2], ['bedroll', 12, 2]] },
  zx_inn: { type: 'inn', stock: [] },
  zx_apoth: { type: 'apoth', buys: ['herb', 'potion'], stock: [['pot_hp', 9, 6], ['antidote', 8, 4], ['pill_zhang', 12, 4], ['rx_r_zhang', 30, 1], ['stove', 45, 1]] },
  zx_camp: { type: 'smith', stock: [['helm', 30], ['mail', 64], ['saber', 48], ['spear', 42]] },
  zx_granary: { type: 'market', only: ['meat'], stock: [['bread', 2, 12], ['ration', 4, 8], ['yam', 7, 8], ['salt', 6, 8]] },
  zx_forge: { type: 'smith', buys: ['ore', 'eq'], stock: [['blade_short', 30], ['hammer', 34], ['spear', 40], ['axe2h', 60], ['buckler', 18], ['leather', 34]] }
};
const zxHave = (id) => !!(ITEMS[id] || SHL_DATA.BASES[id]);
for (const id in ZX_SHOP) {
  const B = ZX_SHOP[id], n = BLD[BIDX[id]] ? BLD[BIDX[id]].n : id === 'zx_camp' ? '白虎營軍需帳' : id;
  // 營業時段照種類（舊版 TIME.HOURS）；reg：不算進灰窯原的行情（black.js pedBase）
  SHL_DATA.BUILDINGS[id] = { place: 'zhenxi', type: B.type, name: n, buys: B.buys, identify: B.identify, reg: 'zz' };
  const rows = B.stock.map(rowOf);
  SHOPS[id] = { n, buys: B.buys || (B.only ? 'all' : undefined), only: B.only, stock: rows, daily: () => rows.filter(r => zxHave(r[0])).map(([i, k]) => ({ id: i, n: k })) };
}
SHOPS.zx_inn.stock.push(['wood', 10, SHL_DATA.CAMP.INN_WOOD]);
SHOP_CASH.zx_host = 0;   // 二房東沒有店，借宿、熱湯、請酒的錢記在自己的帳（DEF.zx_host.till）
Object.assign(SHOP_CASH, { zx_market: 500, zx_inn: 80, zx_apoth: 250, zx_camp: 200, zx_granary: 150, zx_forge: 350 });   // 本錢：第二版自訂（大城比灰窯多兩成上下）

/* ---------- 人（只在這張圖上，第一次來時產生） ---------- */
const ZX_NPCS = (function () {
  const FL = (job, temper) => NPC_GEN.folkLines(job, temper);
  const mk = (id, role, job, sex, temper, lvl, per, look, o, lines) => Object.assign({ id, n: NPC_GEN.nameOf(id, look.kid ? 'kid' : job, sex, look.kid), role, job: look.kid ? 'kid' : job, temper, lvl, per, look, map: 'zhenxi',
    lines: lines || FL(look.kid ? null : job, temper) }, o);   // 第 36 批：各人自己的話（人設在 xsb_talk.js），不再接通用句
  const BH = (skin, o) => Object.assign({ head: 'helmet', hair: '#333', body: 'armor', cloth: '#2a2a34', pants: '#22222a', skin }, o);   // 白虎兵：黑甲
  const bh = (id, role, sex, temper, skin, o, lines) => mk(id, role, 'soldier', sex, temper, 9, 6, BH(skin), Object.assign({ guard: 1, brave: 1 }, o), lines);
  return [
    // 每棟一位主事（職位照 region_zz.js:50-56）
    mk('zx_star', '天星商號掌櫃', 'trader', 'm', 'stingy', 4, 6, { head: 'beard', hair: '#3a3028', skin: 0, body: 'robe', cloth: '#2f4a7a', trim: '#d9b45a' },
      { pos: [77, 34], bed: [83, 25], sleep: [22, 6], sched: [[7, 77, 34, 1], [20, 79, 27, 1]], shop: 'zx_market',
        warm: ['你的貨不用折了，照鎮西價。', '跟你說句實話：皮子再壓三天才收。', '往後先來找我，別往渡陰跑。'] },
      ['「天星的貨，走遍西山都認。」', '「瘴澤回來的，先把蒙面巾洗了再進門。」', '「鑑定？擺上來，看了再說價。」', '窯上來的？灰窯的貨，到這兒先折一成。', '渡陰那個分號，帳總晚半個月。', '今天鹽九文，鐵十二，皮子跌了。', '祁寶通那點布錢，他天天在街上嚷。']),
    mk('zx_innk', '西城客棧掌櫃', 'trader', 'f', 'frank', 3, 5, { head: 'bun', hair: '#2a2420', skin: 1, body: 'dress', cloth: '#8a3a34' },
      { pos: [66, 34], bed: [67, 28], sleep: [1, 8], sched: [[8, 66, 34, 1]], shop: 'zx_inn', inn: 1, zxRest: ZX.inn, zxInn: 'inn',
        warm: ['給你留了朝南那間。這回不說笑。', '房錢這回算八兩，別跟胡阿蓮說。', '坐，我請一壺。今天客少。'] },
      ['一晚十兩，熱水另算。說笑的，熱水不另算。', '城門二更就關，晚了別在外頭晃。', '胡阿蓮那草鋪也叫床？說笑的，也叫。', '軍爺住了半個月，房錢記在將軍府帳上。', '樓上的被子三天一曬，比東郊乾淨。', '冉遺魚羹一碗六兩，喝了睡得沉。']),
    mk('zx_herb', '懸壺總社藥師', 'herb', 'm', 'mild', 3, 4, { head: 'beard', hair: '#d7d2c8', skin: 3, body: 'robe', cloth: '#5d7a3a', trim: '#3f5a2a' },
      { pos: [60, 46], bed: [66, 49], sleep: [21, 5], sched: [[5, 60, 46, 1], [17, 64, 48, 1], [19, 60, 46, 1]], shop: 'zx_apoth',
        warm: ['這包你先拿去，錢下回。', '想學配藥？每月初一來，我教兩錢的。', '你身子底好，別糟蹋了。'] },
      ['「往瘴澤去的，祛瘴丸帶兩顆，一顆管四個時辰。」', '「這方子抄本三十兩，抄的人手都抖了。」', '破曉那位杜醫官，刀快藥少。各走各的路。', '冉遺魚燉湯，一碗管一夜不做夢。', '灰窯的白朮是我師弟，手笨，心細。', '藥是一錢一錢算的，別貪多。']),
    mk('zx_postm', '鎮西驛驛丞', 'trader', 'm', 'quiet', 3, 5, { head: 'hat', hair: '#3a3028', skin: 2, body: 'tunic', cloth: '#4a5a3a', hat: '#3a3a2a', pants: '#3a3540' },
      { pos: [84, 47], bed: [87, 50], sleep: [21, 5], sched: [[5, 84, 47, 1], [12, 85, 56, 2], [14, 84, 47, 1]], tea: 1, zxAsk: 1,
        warm: ['給你挑匹穩的。', '信放這兒，明早頭一匹走。', '北路今天好走。我看過。'] },
      ['「驛車？沒有，這裡只換馬。」', '「往南是瘴澤，往北是北郊，往東三個時辰到官道。」', '管順兒的車，我的馬。他總忘。', '換一匹馬，二十兩。押金另算。', '北郊兩個時辰。遇上鹽車，多半個。', '將軍府的公文先走，私信後走。']),
    mk('zx_clerk', '將軍府書辦', 'soldier', 'm', 'alert', 3, 6, { head: 'hat', hair: '#2e2a38', skin: 0, body: 'robe', cloth: '#2a2a34', trim: '#c9c2b0', hat: '#1c1c24' },
      { pos: [25, 15], bed: [37, 13], sleep: [22, 6], sched: [[7, 25, 15, 0], [12, 31, 21, 2], [13, 25, 15, 0]], zxFu: 1,
        warm: ['你的案卷，我放最上面了。', '私下說一句：這月北坡那張榜划算。', '印蓋了，拿去，不用排號。'] },
      ['「府裡的事，一張一張排著辦。」', '「懸賞的榜文還沒蓋印，揭不得。」', '從軍先填籍貫。灰窯來的寫「窯戶」。', '令狐矩的稅帳又差二兩。第三回了。', '衛軍需的領料單，我不簽他就領不到。', '照章辦。章程第四條。']),
    mk('zx_qm', '白虎營軍需官', 'soldier', 'm', 'stingy', 7, 5, BH(2, { head: 'short', cloth: '#3a3a44' }),
      { pos: [27, 34], bed: [35, 32], sleep: [22, 6], sched: [[6, 27, 34, 0]], shop: 'zx_camp', brave: 1, zxJoin: '從軍去將軍府找書辦報名。營兵起在我這裡買軍需打折：營兵九折、什長八五、百夫長八折。',
        warm: ['你算半個營裡人了。', '這副甲我替你留著，別人要我沒給。', '打過北坡沒有？下回帶你。'] },
      ['「盔甲刀槍，照官價。要賒帳，免談。」', '「營裡的兵九折？那得先是營裡的兵。」', '我在白虎營十九年，打過北坡三回。', '奚磚的刀又晚了五天。爐頭就是爐頭。', '董書辦不簽字，我一根箭都發不出去。', '什長八五，百夫長八折。資歷擺在那。']),
    mk('zx_cang', '鎮西糧倉倉官', 'soldier', 'm', 'quiet', 5, 5, { head: 'hat', hair: '#555', skin: 1, body: 'tunic', cloth: '#5a5040', hat: '#3a3a2a', pants: '#3a3540' },
      { pos: [42, 17], bed: [45, 17], sleep: [21, 5], sched: [[5, 42, 17, 1], [11, 43, 21, 2], [13, 42, 17, 1]], shop: 'zx_granary',
        warm: ['給你多舀一合。', '倉後頭有陳麥，便宜。', '你多買一份，我不記。'] },
      ['「平價糧，一人一天限買，別囤。」', '「收生肉，別的不收。肉要新鮮的。」', '倉裡還夠全城吃四十二天。', '北郊閔津梁的斗，比官斗小一指。', '新麥進倉，先曬三天。', '一斗三十文。不二價。']),
    mk('zx_medic', '破曉分營醫官', 'soldier', 'f', 'mild', 5, 4, { head: 'bun', hair: '#4a3a2a', skin: 3, body: 'robe', cloth: '#7a3a2a', trim: '#e8dcc0' },
      { pos: [20, 33], bed: [18, 34], sleep: [22, 6], sched: [[6, 20, 33, 1]], zxHeal: 1,
        warm: ['你來了，借你張床躺躺。', '這瓶藥是溫姑托我給熟人的。給你。', '破曉那邊，有人記著你。'] },
      ['「破曉的人在白虎的城裡，借一塊地方治傷。」', '「傷口別碰瘴水，爛得快。」', '毛藥師的方子好，貴。我這兒只有刀。', '溫姑在官道營裡。我每月寄藥給她。', '床位借了六張，還欠白虎兩張。', '先止血，再說話。']),
    mk('zx_smith', '洪爐會總坊爐頭', 'miner', 'm', 'hot', 8, 3, { head: 'beard', hair: '#2e2a28', skin: 2, body: 'apron', cloth: '#4a3a32' },
      { pos: [22, 50], bed: [28, 52], sleep: [23, 5], sched: [[5, 22, 50, 1]], shop: 'zx_forge', brave: 1,
        warm: ['你的礦成色好，價多給你。', '爐邊坐，暖和。不許碰錘。', '我給你打一把。三天後來。'] },
      ['「三座爐，一座都不許熄。」', '「礦拿來，好的我都收。」', '渡陰那個嚴鐵娘，小爐子打小刀。', '赤銅三成，鐵七成。錯一分就是爛刀。', '衛關催刀？讓他催，爐火不聽人催。', '窯上的礦，雜質多。洗三遍再拿來。']),
    mk('zx_monk', '鎮西神龕廟祝', 'drifter', 'm', 'mild', 3, 4, { head: 'bald', hair: '#888', skin: 3, body: 'robe', cloth: '#8a6a3a', trim: '#5a4a2a' },
      { pos: [39, 48], bed: [44, 46], sleep: [21, 5], sched: [[5, 39, 48, 1], [6, 37, 55, 0], [7, 39, 48, 1], [17, 37, 55, 0], [18, 39, 48, 1]], zxZhou: 1,
        warm: ['你的名字我也念。保平安的。', '坐，粥還熱。', '今天多煮了一碗，你的。'] },
      ['「粥是城裡大戶捐的米，早晚各一鍋。」', '「山神保佑，路上平安。」', '焦阿來今天沒來排隊。病了？', '我每天念一遍名字。疫裡走的，霧裡走的。', '城裡人上香要排位。我這兒不排。', '莘燕兒幫我洗碗，換一碗粥。']),
    // 東郊雜居巷的二房東：借宿 4 兩
    mk('zx_host', '東郊二房東', 'drifter', 'f', 'stingy', 2, 5, { head: 'bun', hair: '#4a4038', skin: 2, body: 'dress', cloth: '#5a4a3a' },
      { pos: [97, 31], bed: [97, 28], sleep: [22, 6], sched: [[6, 97, 31, 2], [12, 101, 37, 2], [16, 97, 31, 2]], inn: 1, zxRest: ZX.jiao, zxInn: 'jiao', till: 'zx_host',
        warm: ['給你算三兩。別讓隔壁聽見。', '你的鋪我墊了兩層草。', '熟客了，晚點回來也給你開門。'] },
      ['「四兩一晚，草鋪一張，被子自己帶。」', '「進不了城的，都擠在這條巷子。」', '卓通寶十兩一晚？吃人不吐骨頭。', '城裡人看不起東郊？他們的菜誰挑進去的。', '窯上來的？窯上的人睡哪都一樣，四兩。', '欠一晚，我記牆上。跑了我也找得到。']),
    // 東口關：收錢的兵、站崗的兵
    bh('zx_toll1', '東口關稅卒', 'm', 'stingy', 1, { pos: [93, 38], sched: [[0, 93, 38, 0]], zxToll: 1, warm: ['熟面孔，一兩就好。', '你的擔子不用翻了。', '這兩個月你過了九回，我記得。'] },
      ['「過路費二兩，擔子打開。」', '窯上來的？擔子底下也翻開。', '董書辦說我帳差二兩。他算錯了。', '鄉下人進城，先把鞋上的泥跺乾淨。', '白虎的關，白虎的價。', '鹽擔加一兩，皮貨加二兩。']),
    bh('zx_toll2', '東口關守卒', 'm', 'alert', 0, { pos: [92, 42], sched: [[0, 92, 42, 0]] }, ['「天黑前進城，二更關門。」', '鄉下來的，靠右走。', '進城不許帶活禽。']),
    // 城門：南、北門各一個；將軍府門口兩個；牢頭
    bh('zx_sg', '南門守卒', 'm', 'quiet', 2, { pos: [48, 71], sched: [[0, 48, 71, 0]] }, ['南門往瘴澤，少有人走。', '出城？登記。', '瘴澤回來的，門外站一會兒。']),
    bh('zx_ng', '北門守卒', 'm', 'hot', 3, { pos: [52, 7], sched: [[0, 52, 7, 0]] }, ['北門出去是北郊，鹽車走這！', '別堵門！鹽車要過！', '北郊的人進城，名字先寫上！']),
    bh('zx_fg1', '將軍府衛兵', 'm', 'alert', 0, { pos: [28, 19], sched: [[0, 28, 19, 0]] }, ['將軍府。止步。', '遞狀子找書辦，不找我。', '站遠點，三步外。']),
    bh('zx_fg2', '將軍府衛兵', 'm', 'quiet', 1, { pos: [32, 19], sched: [[0, 32, 19, 0]] }, ['……府門。', '將軍不見客。', '站了六個時辰了。']),
    bh('zx_jailer', '牢頭', 'm', 'stingy', 2, { pos: [19, 14], sched: [[0, 19, 14, 0]] }, ['「看什麼看？想進去住幾天？」', '牢飯一天兩文，自己出。', '探監一兩。規矩。']),
    // 巡街的白虎兵：白天巡大街，夜裡帶提燈
    bh('zx_pat1', '巡街白虎兵', 'm', 'frank', 1, { pos: [60, 40], bed: [35, 22], sleep: [8, 16], lantern: 1, sched: [[16, 60, 40, 4], [19, 30, 40, 4], [22, 50, 60, 4], [1, 75, 40, 4], [4, 50, 20, 4]] },
      ['夜裡提燈走，別鑽巷子。', '東郊那邊少去，偷兒多。', '巡完這條街，去林老闆那喝碗茶。']),
    bh('zx_pat2', '巡街白虎兵', 'f', 'alert', 3, { pos: [50, 50], bed: [37, 22], sleep: [20, 4], lantern: 1, sched: [[4, 50, 50, 4], [7, 70, 40, 4], [10, 50, 25, 4], [13, 30, 62, 4], [16, 80, 40, 4]] },
      ['站住。哪裡來的？', '窯上來的？路引看看。', '城裡不許賭，抓到罰十兩。']),
    // 校場操練的兵
    bh('zx_sol1', '白虎兵', 'm', 'hot', 0, { pos: [20, 25], bed: [37, 27], sleep: [21, 5], sched: [[5, 20, 25, 3], [12, 40, 35, 2], [14, 22, 24, 3], [18, 40, 25, 2]] },
      ['白虎營！讓開！', '校閱我站第二排！', '北坡那幫嘍囉，等上頭准了，我一個人去。']),
    bh('zx_sol2', '白虎兵', 'm', 'frank', 2, { pos: [26, 25], bed: [39, 27], sleep: [21, 5], sched: [[5, 26, 25, 3], [12, 40, 30, 2], [14, 27, 26, 3], [18, 41, 25, 2]] },
      ['操練完了，城裡的酒去不去？', '我娘在北郊，月月寄餉回去。', '新來的將軍，聽說愛看操。']),
    // 挑夫：糧倉與市集、東門之間來回
    mk('zx_porter1', '挑夫', 'miner', 'm', 'quiet', 4, 2, { head: 'hat', hair: '#222', skin: 2, body: 'tunic', cloth: '#5a5048', hat: '#8a7a52', pants: '#3a3430' },
      { pos: [43, 22], bed: [54, 57], sleep: [21, 5], sched: [[5, 43, 22, 2], [8, 72, 44, 3], [11, 86, 40, 2], [14, 43, 22, 2], [17, 72, 48, 3]], warm: ['你擔過？肩膀給我看看。', '這條路我熟，跟著我走。'] },
      ['一擔八文。', '糧倉到東門，一天十二趟。', '常倉官數得清，一斤都少不了。', '肩上的繭，比錢厚。']),
    mk('zx_porter2', '挑夫', 'miner', 'm', 'hot', 4, 2, { head: 'short', hair: '#2a2622', skin: 1, body: 'tunic', cloth: '#4a4650', pants: '#2a2733' },
      { pos: [74, 46], bed: [57, 57], sleep: [21, 5], sched: [[5, 74, 46, 2], [9, 43, 22, 2], [12, 82, 56, 2], [15, 74, 46, 3], [18, 30, 40, 3]], warm: ['你力氣不小，來挑一擔？', '下工了，喝一碗去！'] },
      ['讓讓！擔子重！', '城裡人走路慢吞吞！', '北郊的鹽車又擋道了！', '工錢一天一結，少一文我掀攤。']),
    // 市集的攤販
    mk('zx_v1', '菜販', 'herb', 'f', 'mild', 1, 4, { head: 'long', hair: '#3a2a22', skin: 1, body: 'dress', cloth: '#7a8f4a' },
      { pos: [70, 45], bed: [61, 57], sleep: [21, 5], sched: [[5, 70, 45, 0], [13, 62, 61, 2]], warm: ['留了兩顆嫩的給你。', '新麥下來了，給你帶一把。'] },
      ['北郊的菜，挑進城貴一倍。', '白菜三文一顆，城裡人還嫌老。', '我男人在糧倉扛包，常倉官手下。', '天沒亮就從北門進來，守門的認得我。']),
    mk('zx_v2', '布販', 'trader', 'm', 'stingy', 2, 4, { head: 'hat', hair: '#444', skin: 0, body: 'tunic', cloth: '#4a6a9a', hat: '#2a2733', pants: '#3a3540' },
      { pos: [73, 45], bed: [35, 58], sleep: [21, 5], sched: [[6, 73, 45, 0], [18, 64, 61, 2]], warm: ['這塊邊角料，你拿去縫鞋墊。', '給你一尺算十文，別聲張。'] },
      ['這是鎮西織的，渡陰那邊的是粗貨。', '一尺十二文，不二價。', '天星的柏掌櫃賒我的布，說月底給。', '白虎軍的旗布，是我家織的。']),
    mk('zx_v3', '賣炊餅的', 'trader', 'f', 'frank', 2, 4, { head: 'bun', hair: '#2e2a28', skin: 0, body: 'apron', cloth: '#a8683f' },
      { pos: [76, 49], bed: [54, 67], sleep: [20, 4], sched: [[4, 76, 49, 0], [14, 55, 62, 2]], warm: ['拿著，熱的，不收錢！', '給你挑個大的！'] },
      ['炊餅，熱的！兩文一個！', '林老闆又說他家老大，聽了八百遍了。', '白虎酥是點心鋪的，我烙的是吃飽的。', '校閱那天一早賣了三百個。']),
    mk('zx_v4', '雜貨攤主', 'trader', 'm', 'quiet', 2, 4, { head: 'beard', hair: '#555', skin: 2, body: 'tunic', cloth: '#6a5a3a', pants: '#3a3430' },
      { pos: [70, 50], bed: [61, 67], sleep: [21, 5], sched: [[6, 70, 50, 0], [18, 63, 62, 2]], warm: ['……這個，送你。', '你要的，留著。'] },
      ['針線、燈油、火折。', '渡陰來的貨，貴一成。', '……要什麼，指。', '夜裡不開攤。']),
    mk('zx_tea', '茶攤老闆', 'trader', 'm', 'frank', 2, 4, { head: 'bald', hair: '#9a948a', skin: 1, body: 'apron', cloth: '#6a5a44' },
      { pos: [54, 45], bed: [55, 9], sleep: [21, 5], sched: [[5, 54, 45, 0]], tea: 1, warm: ['我家老大的信，念給你聽？', '坐，茶給你續上。', '你這人，要在營裡早當什長了。'] },
      ['我家老大在白虎營，什長。明年升百夫長。', '這條街，三家出了什長。', '康家烙餅的嗓門，隔三條街都聽得到。', '窯上來的？窯上沒出過一個將軍。', '一碗茶一文，坐多久都行。', '北門那家，兒子在營裡當伙頭。伙頭也算？']),
    // 買菜的
    mk('zx_buy1', '買菜的', 'herb', 'f', 'timid', 1, 3, { head: 'long', hair: '#2a2420', skin: 0, body: 'dress', cloth: '#6a5a8a' },
      { pos: [55, 58], bed: [64, 67], sleep: [21, 6], sched: [[6, 72, 46, 4], [9, 55, 62, 2], [16, 72, 46, 4], [18, 55, 62, 2]], warm: ['你、你幫過我，我記得。', '這把蔥，給、給你。'] },
      ['菜、菜又漲了……', '我家小子在營裡當伙頭，林老闆總笑。', '城裡人說話快，我聽不過來。', '我是北郊嫁過來的。']),
    mk('zx_buy2', '買菜的', 'drifter', 'm', 'mild', 2, 3, { head: 'short', hair: '#3a3028', skin: 3, body: 'tunic', cloth: '#5a6a4a', pants: '#3a3540' },
      { pos: [25, 60], bed: [24, 58], sleep: [21, 6], sched: [[7, 74, 47, 4], [10, 25, 62, 2], [15, 72, 45, 4], [18, 25, 62, 2]], warm: ['包蒔的菜最新鮮，你去她那買。', '今天買多了，分你兩顆蛋。'] },
      ['一天買一回，多了放不住。', '糧倉排隊排到街口了。', '孩子他娘想吃冉遺魚，貴死了。', '城南的井水比城北甜。']),
    mk('zx_wash', '洗衣婦', 'herb', 'f', 'frank', 1, 4, { head: 'bun', hair: '#4a3a2a', skin: 1, body: 'dress', cloth: '#8a7a5a' },
      { pos: [27, 62], bed: [17, 58], sleep: [21, 5], sched: [[6, 27, 62, 1], [12, 19, 62, 1], [15, 27, 62, 1]], warm: ['衣裳脫下來，我順手給你洗了。', '你見著官道營的人，替我問聲好。'] },
      ['將軍府的衣裳，一件三文，洗不乾淨要扣。', '白虎的軍服，血洗不掉，要用鹽搓。', '我男人在官道營，破曉的。這城裡不愛聽。', '井水冷，手都裂了。']),
    // 孩童（照 child.js）
    mk('zx_kid1', '孩子', 'drifter', 'm', 'muddle', 1, 1, { head: 'short', hair: '#3a2a22', skin: 1, body: 'kid', cloth: '#a8683f', kid: 1 },
      { pos: [31, 62], bed: [24, 67], sleep: [20, 7], lively: 1, sched: [[7, 31, 62, 5], [11, 52, 40, 4], [15, 31, 66, 3]] },
      ['白虎營的大旗好大！', '我爹說我長大要當什長。', '炊餅姨給我一塊餅邊。', '校場的鼓咚咚咚！']),
    mk('zx_kid2', '孩子', 'drifter', 'f', 'timid', 1, 1, { head: 'long', hair: '#2a2622', skin: 0, body: 'kid', cloth: '#7a6a9a', kid: 1 },
      { pos: [57, 62], bed: [57, 67], sleep: [20, 7], lively: 1, sched: [[8, 57, 62, 4], [12, 52, 62, 3], [16, 57, 62, 3]] },
      ['牢、牢房那邊好黑。', '我撿到一根白羽毛。', '晏師父給我一顆糖。', '我會數到一百了。']),
    // 乞丐：施粥的時辰到神龕前排隊；城外那個睡東郊
    mk('zx_beg1', '乞丐', 'drifter', 'm', 'timid', 1, 2, { head: 'beard', hair: '#6a6460', skin: 2, body: 'tunic', cloth: '#5a5048', pants: '#3a3430' },
      { pos: [48, 44], bed: [45, 54], sleep: [21, 5], sched: [[5, 39, 55, 0], [7, 48, 44, 1], [17, 40, 55, 0], [18, 48, 44, 1]], beggar: 1, warm: ['你、你又給了？我記著。', '晏師父說你是好人。'] },
      ['一文……一文就好。', '晏師父的粥，早晚各一碗。', '城裡人走路不看地上。', '別、別趕我，我就坐這兒。']),
    mk('zx_beg2', '乞丐', 'drifter', 'f', 'mild', 1, 2, { head: 'long', hair: '#5a5048', skin: 3, body: 'dress', cloth: '#4a4038' },
      { pos: [38, 56], bed: [45, 56], sleep: [21, 5], sched: [[5, 41, 55, 0], [7, 30, 41, 2], [17, 42, 55, 0], [18, 30, 41, 2]], beggar: 1, warm: ['你的袖口破了，我給你補。', '今天的粥稠，你也來一碗？'] },
      ['我幫晏師父洗碗，換一碗粥。', '北郊旱那年，我一路走來的。', '客棧後門有剩飯，卓掌櫃不趕人。', '我會補衣裳。補一件一文。']),
    mk('zx_jiao1', '東郊住戶', 'drifter', 'm', 'quiet', 2, 3, { head: 'hood', hair: '#3a3028', skin: 2, body: 'tunic', cloth: '#4a4038', pants: '#2a2622' },
      { pos: [103, 31], bed: [102, 28], sleep: [21, 5], sched: [[5, 103, 31, 3], [9, 98, 40, 3], [15, 103, 31, 3]], warm: ['……坐。', '牆根背風。給你。'] },
      ['進城二兩。不進。', '東郊。住了六年。', '城門關了，就看城牆。', '胡阿蓮的鋪四兩。我睡牆根。']),
    mk('zx_jiao2', '東郊住戶', 'herb', 'f', 'timid', 1, 3, { head: 'bun', hair: '#2a2420', skin: 1, body: 'dress', cloth: '#5a5a48' },
      { pos: [107, 31], bed: [107, 35], sleep: [20, 5], sched: [[5, 107, 31, 2], [11, 104, 37, 2]], warm: ['你、你肯跟我們說話。', '孩子撿的柴，分你一捆。'] },
      ['我、我們等文書，等了四個月。', '城裡不收北郊來的人。', '胡大娘人凶，不壞。', '孩子在城外撿柴。'])
  ];
})();
for (const d of ZX_NPCS) { DEF[d.id] = d; AFF_GIFT[d.id] = d.shop && SHOPS[d.shop].stock.length ? [SHOPS[d.shop].stock[0][0], 1] : GIFT_JOB[d.job] || GIFT_JOB.drifter; }

/* ---------- 生成 ---------- */
function buildZhenxi() {
  GR = new Uint16Array(MW * MH).fill(G.STEPPE); OB = new Uint16Array(MW * MH); ROAD = new Uint8Array(MW * MH); ZN = new Int16Array(MW * MH).fill(-1); BIN = new Int16Array(MW * MH).fill(-1);
  const put = (x, y, o, v) => { if (!inb(x, y)) return; OB[K(x, y)] = o; if (v !== undefined) OVAR[K(x, y)] = v; };
  const wide = (x, y, o, w, h, v) => { for (let dy = 0; dy < (h || 1); dy++) for (let dx = 0; dx < (w || 2); dx++) put(x + dx, y - dy, O.WIDE); put(x, y, o, v); };
  const gset = (x, y, g) => { if (inb(x, y)) GR[K(x, y)] = g; };
  const rect = (x0, y0, x1, y1, fn) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (inb(x, y)) fn(x, y); };
  const cont = (x, y, o, lock, z, extra) => { put(x, y, o); CONT_INIT[K(x, y)] = Object.assign({ items: contItems(z, extra), lock, z }, extra || {}); };
  const sign = (x, y, t) => { put(x, y, O.SIGN); SIGNS[K(x, y)] = t; };
  const road = (x, y) => { gset(x, y, G.LOESS); ROAD[K(x, y)] = 1; OB[K(x, y)] = 0; };
  const Z = BIDX;
  // 城裡：夯土；大街與十字口鋪石板
  rect(16, 6, 88, 72, (x, y) => gset(x, y, G.TAMP));
  rect(16, 39, 88, 41, (x, y) => gset(x, y, G.FLAG)); rect(49, 6, 51, 72, (x, y) => gset(x, y, G.FLAG)); rect(48, 35, 57, 46, (x, y) => gset(x, y, G.FLAG));
  // 城牆（兩格厚）與三座門的門洞
  const [X0, Y0, X1, Y1] = ZX_WALL;
  rect(X0, Y0, X1, Y1, (x, y) => { if (x <= X0 + 1 || x >= X1 - 1 || y <= Y0 + 1 || y >= Y1 - 1) { put(x, y, O.WALL_T); gset(x, y, G.TAMP); } });
  rect(89, 39, 90, 41, (x, y) => { put(x, y, 0); gset(x, y, G.FLAG); });
  rect(49, 73, 51, 74, (x, y) => { put(x, y, 0); gset(x, y, G.FLAG); }); rect(49, 4, 51, 5, (x, y) => { put(x, y, 0); gset(x, y, G.FLAG); });
  // 門樓（門洞兩邊）與四角的角樓
  wide(89, 38, O.ZX_GTOWER, 2, 1, 0); wide(89, 43, O.ZX_GTOWER, 2, 1, 0);
  wide(47, 74, O.ZX_GTOWER, 2, 1, 0); wide(52, 74, O.ZX_GTOWER, 2, 1, 0); wide(47, 5, O.ZX_GTOWER, 2, 1, 0); wide(52, 5, O.ZX_GTOWER, 2, 1, 0);
  wide(14, 5, O.ZX_GTOWER, 2, 1, 1); wide(89, 5, O.ZX_GTOWER, 2, 1, 1); wide(14, 74, O.ZX_GTOWER, 2, 1, 1); wide(89, 74, O.ZX_GTOWER, 2, 1, 1);
  // 城外的路：東邊官道、南北兩條往城門的路
  rect(91, 39, MW - 1, 41, road); rect(49, 75, 51, MH - 1, road); rect(49, 0, 51, 3, road);
  // 坊牆：軍城一圈（門朝南，x30–32）、南城（北面 x30–32、東面 y61–63 開口）
  rect(47, 6, 47, 36, (x, y) => put(x, y, O.WALL_S)); rect(16, 36, 47, 36, (x, y) => { if (x < 30 || x > 32) put(x, y, O.WALL_S); });
  rect(16, 43, 47, 43, (x, y) => { if (x < 30 || x > 32) put(x, y, O.WALL_S); }); rect(47, 43, 47, 72, (x, y) => { if (y < 61 || y > 63) put(x, y, O.WALL_S); });
  // 牌樓：軍城、南城的坊門（橫的、五格寬），東市在大街上（直的）
  wide(29, 37, O.ZX_ARCH, 1, 1, 1); put(33, 37, O.WIDE); wide(29, 42, O.ZX_ARCH, 1, 1, 0); put(33, 42, O.WIDE);
  put(58, 38, O.WIDE); put(58, 42, O.ZX_ARCHV, 0);
  // 建築
  for (const b of ZX_BLD) {
    const bi = BIDX[b.id], x1 = b.x + b.w - 1, y1 = b.y + b.h - 1;
    rect(b.x, b.y, x1, y1, (x, y) => { ZN[K(x, y)] = bi; BIN[K(x, y)] = bi; gset(x, y, b.floor); put(x, y, x === b.x || x === x1 || y === b.y || y === y1 ? b.wall : 0); });
    for (const [ax, ay, bx, by] of b.iw || []) rect(ax, ay, bx, by, (x, y) => put(x, y, b.wall));
    for (const [x, y, d] of b.doors) { put(x, y, O.DOOR); DOORS[K(x, y)] = Object.assign({ b: bi }, d); }
    for (const [x, y] of b.wins) put(x, y, b.wall === O.WALL_S ? O.WIN_S : O.WIN_H);
    if (b.locked) put(b.locked[0], b.locked[1], O.ZX_LOCKED, b.locked[2]);
  }
  // —— 軍城 ——
  // 牢：鐵柵隔出牢房（柵門鎖著）與看守的那一間；草床、便桶、高窗；證物箱
  rect(17, 10, 20, 10, (x, y) => { if (x !== 18) put(x, y, O.ZX_IRON); }); put(17, 7, O.BED); put(17, 9, O.JL_PAIL);
  cont(20, 12, O.CHEST, 3, Z.zx_jail, { evid: 1 }); put(17, 12, O.TABLE); put(17, 11, O.CHAIR);
  // 將軍府：後堂大案、令旗、兵器架；前堂書辦的桌子、候見的長凳；進門一堵影壁
  wide(29, 9, O.ZX_DESK); put(29, 8, O.CHAIR); put(25, 7, O.BHFLAG); put(35, 7, O.BHFLAG); put(24, 10, O.RACK); put(37, 10, O.RACK); put(24, 8, O.CANDLE); put(37, 8, O.CANDLE);
  cont(36, 7, O.CHEST, 3, Z.zx_fu); put(27, 11, O.BENCH); put(33, 11, O.BENCH);
  wide(29, 16, O.ZX_SCREEN, 3, 1); put(25, 14, O.TABLE); put(26, 14, O.TABLE); put(24, 13, O.CABINET); put(37, 13, O.BED); put(34, 14, O.BENCH); put(35, 14, O.BENCH); put(37, 17, O.BARREL);
  cont(36, 13, O.CHEST, 2, Z.zx_fu);
  put(29, 19, O.ZX_LION, 0); put(31, 19, O.ZX_LION, 1); put(34, 19, O.ZX_BOUNTY);
  // 糧倉：四座高腳倉、櫃台、桿秤、糧袋
  for (const [x, y] of [[41, 9], [44, 9], [41, 13], [44, 13]]) wide(x, y, O.ZX_GRANARY);
  rect(41, 16, 42, 16, (x, y) => put(x, y, O.COUNTER)); put(45, 16, O.HS_SCALE); put(45, 17, O.BED); put(41, 18, O.SACKS, 0); put(45, 18, O.SACKS, 1);
  // 校場：點將台、木人樁、箭靶、兵器架、白虎旗
  rect(17, 21, 31, 29, (x, y) => gset(x, y, G.SAND));
  rect(23, 21, 25, 22, (x, y) => put(x, y, O.DAIS, (x === 23 ? 1 : 0) | (x === 25 ? 2 : 0) | (y === 21 ? 4 : 0) | (y === 22 ? 8 : 0)));
  for (const [x, y] of [[18, 27], [20, 27], [22, 27]]) put(x, y, O.DUMMY, x % 2);
  put(30, 24, O.TARGET); put(30, 27, O.TARGET); put(17, 21, O.RACK); put(18, 21, O.RACK); put(31, 21, O.BHFLAG); put(17, 29, O.BARREL);
  // 營房：一排通鋪
  for (const b of ['zx_bar1', 'zx_bar2', 'zx_bar3']) { const B = BLD[BIDX[b]]; for (let x = B.x + 1; x <= B.x + B.w - 2; x++) if (x !== 40 && x % 2) put(x, B.y + 1, O.BED); put(B.x + B.w - 2, B.y + 2, O.RACK); cont(B.x + 1, B.y + 2, O.CHEST, 1, BIDX[b]); }
  // 軍需帳、破曉分營：帆布圍子（頂掀開）
  const tent = (x0, y0, x1, y1, door) => rect(x0, y0, x1, y1, (x, y) => { if (x === door[0] && y === door[1]) return; if (x === x0 || x === x1 || y === y0 || y === y1) put(x, y, O.CANVAS, (x === x0 || x === x1) && (y === y0 || y === y1) ? 2 : x === x0 || x === x1 ? 1 : 0); });
  tent(24, 31, 30, 35, [28, 31]); rect(26, 33, 28, 33, (x, y) => put(x, y, O.COUNTER)); put(29, 34, O.ARMOR); put(29, 32, O.RACK); put(29, 33, O.CRATE);
  tent(16, 31, 22, 35, [22, 33]); put(17, 32, O.MAT); put(17, 34, O.MAT); put(19, 32, O.MSTOVE); put(21, 32, O.CLOTH); put(18, 34, O.BED); put(16, 30, O.FLAGSTAND);
  put(45, 35, O.WOODPILE); put(46, 35, O.BARREL);
  // —— 東市 ——
  // 西城客棧：前堂桌椅、櫃台、爐；後面三間房（左邊那間可租）
  put(59, 27, O.BED); cont(61, 27, O.CABINET, 0, Z.zx_inn, { free: 1 }); put(63, 27, O.BED); put(64, 29, O.CHAIR); put(66, 27, O.BED); put(67, 28, O.BED); cont(68, 30, O.CHEST, 3, Z.zx_inn);
  rect(65, 33, 68, 33, (x, y) => put(x, y, O.COUNTER)); put(68, 32, O.FURNACE); put(68, 35, O.BARREL); put(68, 36, O.BARREL);
  for (const [x, y] of [[60, 33], [60, 35]]) { put(x, y, O.TABLE); put(x - 1, y, O.CHAIR); put(x + 1, y, O.CHAIR); } put(59, 32, O.CANDLE);
  // 天星商號：前櫃（櫃台、貨架）、後頭庫房（貨箱、麻包、帶鎖的箱子）
  rect(73, 33, 80, 33, (x, y) => put(x, y, O.COUNTER)); rect(72, 31, 75, 31, (x, y) => put(x, y, O.SHELF)); rect(79, 31, 83, 31, (x, y) => put(x, y, O.SHELF));
  put(83, 35, O.CRATE); put(83, 36, O.BARREL); put(72, 36, O.CRATE); put(83, 33, O.BANNER);
  for (const [x, y] of [[72, 24], [73, 24], [72, 25], [75, 24], [76, 24], [79, 24], [72, 28], [73, 28], [80, 28], [81, 28]]) put(x, y, (x + y) % 3 ? O.CRATE : O.BARREL);
  put(76, 27, O.SACKS, 0); put(77, 27, O.SACKS, 1); put(83, 25, O.BED); cont(83, 28, O.CHEST, 3, Z.zx_market); cont(82, 24, O.CHEST, 2, Z.zx_market);
  // 懸壺總社：南牆一整面藥櫃、櫃台、藥爐、晾藥架、診桌
  rect(59, 50, 66, 50, (x, y) => put(x, y, O.ZX_MEDCAB)); rect(59, 46, 61, 46, (x, y) => put(x, y, O.COUNTER));
  put(66, 45, O.MSTOVE); put(66, 47, O.ZX_DRYRACK); put(65, 47, O.ZX_DRYRACK); put(63, 47, O.TABLE); put(63, 48, O.CHAIR); put(66, 49, O.BED); cont(59, 44, O.CABINET, 1, Z.zx_apoth); put(64, 44, O.POT);
  // 市集空地：六個攤子（菜、魚、肉、布、雜貨、炊餅）
  rect(69, 43, 78, 52, (x, y) => gset(x, y, G.FLAG));
  put(70, 44, O.MSTALL, 0); put(71, 44, O.MSTALL, 1); put(73, 44, O.ZX_STALL, 0); put(76, 48, O.ZX_STALL, 2); put(70, 49, O.ZX_STALL, 1); put(77, 44, O.MSTALL, 2);
  put(74, 51, O.BARREL); put(69, 52, O.CRATE); put(78, 52, O.CRATE);
  // 鎮西驛：茶水櫃台、桌凳、告示；南邊馬棚
  rect(81, 46, 83, 46, (x, y) => put(x, y, O.COUNTER)); put(87, 45, O.STOVE); put(87, 50, O.BED); put(81, 49, O.TABLE); put(81, 50, O.BENCH); put(83, 49, O.TABLE); put(83, 50, O.BENCH); cont(87, 47, O.CHEST, 2, Z.zx_post);
  rect(80, 54, 88, 54, (x, y) => put(x, y, O.FENCE)); rect(80, 55, 80, 59, (x, y) => put(x, y, O.FENCE)); rect(80, 59, 88, 59, (x, y) => { if (x !== 84) put(x, y, O.FENCE); });
  put(81, 55, O.HAY); put(82, 55, O.HAY); put(87, 55, O.TROUGH); for (const x of [83, 84, 85, 86]) put(x, 57, O.HITCH, x === 85 ? 1 : 0);
  // 十字口：鐘鼓樓、告示牌、茶攤
  wide(53, 34, O.ZX_DRUM, 3, 3); put(56, 37, O.ZX_NOTICE); put(48, 37, O.LAMP); put(57, 44, O.LAMP);
  put(53, 44, O.STOVE); put(55, 46, O.TABLE); put(54, 46, O.BENCH); put(56, 46, O.BENCH); put(52, 46, O.BENCH);
  // 東門內：白虎旗兩面、路牌
  put(88, 37, O.BHFLAG); put(88, 43, O.BHFLAG);
  sign(86, 38, '「鎮西城」\n東市：西城客棧、天星商號、懸壺總社、市集、鎮西驛\n北：軍城（將軍府、白虎營、糧倉、破曉分營）\n南：南城（洪爐會總坊、神龕、民居）\n大街走到底：西市（皮貨、鹽、餅、攤子）\n南門往瘴澤，北門往北郊；西邊沒有門\n—— 鎮西將軍府');
  // 東市後街：池塘、柳樹、長凳；菜園
  rect(72, 9, 80, 15, (x, y) => { if (((x - 76) / 4.6) ** 2 + ((y - 12) / 3.4) ** 2 < 1) gset(x, y, G.WATER); });
  for (const [x, y] of [[70, 8], [82, 9], [70, 15], [82, 16], [76, 18], [86, 12]]) put(x, y, O.TREE); put(74, 17, O.BENCH); put(78, 17, O.BENCH);
  rect(69, 56, 77, 69, (x, y) => { gset(x, y, G.FIELD); if (y % 3 !== 2) put(x, y, O.CROP); }); rect(68, 55, 78, 55, (x, y) => put(x, y, O.FENCE)); put(68, 62, O.SCARECROW);
  for (const [x, y] of [[84, 63], [86, 67], [82, 70], [87, 70], [56, 22], [64, 22]]) put(x, y, O.TREE);
  // —— 南城 ——
  // 洪爐會總坊：三座大鍛爐一字排開、風箱、鐵砧、淬火池、成排的兵器胚
  for (const x of [17, 21, 25]) { wide(x, 46, O.ZX_FORGE); put(x + 2, 46, O.ZX_BELLOWS); put(x + 1, 49, O.ANVIL); }
  wide(17, 52, O.ZX_QUENCH); for (const x of [20, 21, 22, 24, 25]) put(x, 52, O.ZX_BLANKS, x % 2); put(28, 52, O.BED); cont(28, 50, O.CHEST, 2, Z.zx_forge); put(28, 48, O.COAL); put(28, 47, O.COAL);
  // 神龕：山神像、香爐、燭、蒲團長凳；門外施粥的大鍋
  put(39, 46, O.ZX_IDOL); put(37, 46, O.CANDLE); put(41, 46, O.CANDLE); put(39, 48, O.ZX_CENSER); rect(39, 49, 39, 52, (x, y) => gset(x, y, G.CARPET));
  for (const x of [36, 37, 41, 42]) put(x, 50, O.BENCH); put(44, 46, O.BED); cont(44, 51, O.CHEST, 1, Z.zx_shrine, { holy: 1 }); put(35, 46, O.ZX_DRYRACK);
  put(36, 55, O.ZX_GRUEL); put(35, 55, O.WOODPILE);
  // 民居：床、桌、櫃，屋屋不同
  for (const b of ZX_BLD) if (b.house) {
    const n = b.doors[0][1] === b.y, by = n ? b.y + b.h - 2 : b.y + 1, ty = n ? b.y + 1 : b.y + b.h - 2, bi = BIDX[b.id], v = strH(b.id);
    put(b.x + 1, by, O.BED); if (b.w > 5) put(b.x + 4, by, v % 2 ? O.BED : O.SHELF);
    if (b.h > 4) { put(b.x + b.w - 2, ty, O.POT); put(b.x + 1, ty, v % 3 ? O.TABLE : O.BARREL); }
    cont(b.x + (b.w > 5 ? 3 : 2), by, O.CABINET, 0, bi);
  }
  // 巷子：井、晾衣繩、柴堆；東郊的積水、破衣、公用的灶
  put(27, 62, O.WELL); put(57, 62, O.WELL); for (const x of [18, 19, 20]) put(x, 62, O.ZX_LINE, 0); for (const x of [35, 36]) put(x, 62, O.ZX_LINE, 0);
  for (const [x, y] of [[17, 70], [21, 70], [26, 70], [31, 70]]) put(x, y, O.WOODPILE); put(29, 71, O.TREE); put(38, 70, O.TREE); put(24, 71, O.BUSH);
  // 不掛牌的屋子、義莊：鎖著（看得到裡面）
  put(45, 54, O.MAT); put(45, 56, O.MAT); put(102, 28, O.MAT);   // 乞丐睡神龕牆根、東郊住戶的草鋪
  put(35, 66, O.CRATE); put(38, 67, O.BARREL); put(35, 67, O.TABLE);
  for (const [x, y] of [[42, 66], [44, 66], [42, 69], [44, 69], [45, 71]]) put(x, y, O.ZX_COFFIN); put(45, 66, O.CANDLE);
  // 燈：大街、十字口、各門
  for (const x of [20, 28, 36, 44, 64, 72, 80, 86]) { put(x, 38, O.LAMP); put(x, 42, O.LAMP); }
  for (const y of [10, 18, 26, 52, 60, 68]) put(48, y, O.LAMP);
  for (const [x, y] of [[48, 72], [52, 72], [48, 6], [91, 37], [91, 43]]) put(x, y, O.FIREPAN);
  // —— 東口關（東門外）：稅卡桌、稅箱、拒馬、火盆、白虎旗 ——
  rect(91, 37, 98, 43, (x, y) => { if (!ROAD[K(x, y)]) gset(x, y, G.TAMP); });
  put(94, 38, O.ZX_TOLL); put(95, 38, O.TAXBOX); for (const x of [96, 97]) { put(x, 38, O.CHEVAL); put(x, 42, O.CHEVAL); } put(93, 43, O.BHFLAG);
  // 東郊雜居巷：巷子踩成泥、積水、破衣、灶
  rect(93, 25, 111, 37, (x, y) => { if (ZN[K(x, y)] < 0) gset(x, y, G.TAMP); });
  for (const b of ZX_BLD) if (b.id.startsWith('zx_s')) { put(b.x + 1, b.doors[0][1] === b.y ? b.y + 2 : b.y + 1, O.MAT); put(b.x + b.w - 2, b.doors[0][1] === b.y ? b.y + 2 : b.y + 1, O.MAT); }
  put(ZX_INNS.jiao.bed[0], ZX_INNS.jiao.bed[1], O.BED);
  put(104, 31, O.ZX_ZAO); put(99, 32, O.ZX_PUDDLE, 0); put(108, 32, O.ZX_PUDDLE, 1); put(96, 37, O.ZX_PUDDLE, 1); put(101, 31, O.ZX_LINE, 1); put(102, 31, O.ZX_LINE, 1);
  put(93, 31, O.CRATE); put(111, 30, O.BARREL); put(105, 37, O.MAT);
  sign(99, 38, '「東郊」\n借宿四兩，找二房東。\n——（字是用炭寫的）');
  // 城外的荒坡：稀稀落落的樹、灌木、石頭（路、牆根、東郊不長）
  for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) {
    const k = K(x, y), r = h2(x, y, 760); if (OB[k] || ROAD[k] || GR[k] !== G.STEPPE) continue;
    if (x >= X0 - 1 && x <= X1 + 1 && y >= Y0 - 1 && y <= Y1 + 1) continue;
    if (Math.abs(y - 40) <= 2 && x > X1) continue;
    if (r < .04) put(x, y, h2(x, y, 761) < .4 ? O.TREE : O.DEADTREE); else if (r < .075) put(x, y, O.BUSH); else if (r < .09) put(x, y, O.ROCK);
  }
  // 第 38 批 8C：南城西牆往外推（ZX_EXT）：北、南兩格厚接原本的城牆，西面 x0–1（宅子那幾排由宅子的西牆當第二層）；原本西牆 y57–72 拆掉。
  // 宅子（x1–15、y57–68）南邊鋪兩格寬的巷子接回南城的後巷（y69–72）；靠牆擺井、晾衣繩、柴堆，巷口一盞燈
  { const [x0, y0, x1, y1] = ZX_EXT[0];
    rect(x0, y0, x1, y1, (x, y) => { OB[K(x, y)] = 0; gset(x, y, G.TAMP); if (y <= y0 + 1 || y >= y1 - 1 || x === x0 || (x === x0 + 1 && y > 68)) put(x, y, O.WALL_T); });
    wide(0, 74, O.ZX_GTOWER, 2, 1, 1); wide(0, 55, O.ZX_GTOWER, 2, 1, 1);   // 西南角樓挪到推出去那塊的角上（原本 (14,74) 那座跟著拆）
    put(2, 69, O.LAMP); put(4, 72, O.WELL); for (const x of [9, 10, 11]) put(x, 72, O.ZX_LINE, 0); put(14, 72, O.WOODPILE); }
  if (typeof coachPlace === 'function') coachPlace('zhenxi');   // 東口關外的驛站（map_guandao.js、mount.js）
  // 人站的格子清空
  for (const d of ZX_NPCS) for (const p of [d.pos].concat(d.sched.map(s => [s[1], s[2]]))) { const k = K(p[0], p[1]); if (OB[k] && OB[k] !== O.BED && OB[k] !== O.MAT && !isWallObj(OB[k]) && OB[k] !== O.WIDE) OB[k] = 0; }
  for (const e of ZX_EXITS) OB[K(e.x, e.y)] = O.EXIT;   // 往瘴澤、北郊的路口：那張圖還沒有時，撞上去說路還沒通（zxExitAsk）
  ZX_KEY = ''; if (S && CUR_MAP === 'zhenxi') zxGateSync();
  LIGHTS.length = 0;
  for (let k = 0; k < MW * MH; k++) { const o = OB[k]; if (o && ODEF[o].l) LIGHTS.push({ x: k % MW, y: (k / MW) | 0, r: ODEF[o].l, o }); }
}

/* ---------- 出口：東緣回官道；南門往瘴澤（V2-IB）、北門往北郊（V2-IC）；對方的圖還沒有時路口照擺，撞上去說路還沒通 ---------- */
const ZX_EXITS = [{ to: 'guandao', x: 111, y: 40, hours: 3 }, { to: 'zhangze', x: 50, y: 79, hours: 1 }, { to: 'xibei', x: 50, y: 0, hours: 1 }];
{ const ea0 = exitAsk; exitAsk = function (x, y) {
  const e = mapId() === 'zhenxi' && ZX_EXITS.find(z => z.x === x && z.y === y);
  if (e && typeof MAPS[e.to] === 'undefined') return UI.info('路還沒通', e.to === 'zhangze' ? '南門外的路往瘴澤去，守卒說前頭塌了一段，路還沒通。' : '北門外的路往北郊去，守卒說前頭的橋斷了，路還沒通。');
  return ea0(x, y);
}; }
{ const h0 = ODEF[O.EXIT].hint; ODEF[O.EXIT].hint = (k, x, y) => { const e = mapId() === 'zhenxi' && ZX_EXITS.find(z => z.x === x && z.y === y); return e && !MAPS[e.to] ? { how: '走上去', act: '路還沒通', t: '', st: '', off: true } : h0(k, x, y); }; }

/* ---------- 城門：22:00–05:00 關上（門洞擺上門扇）；撞上去：等天亮、去東郊借宿、塞錢走小門 ---------- */
let ZX_KEY = '';
function zxGateSync() {
  if (!S || CUR_MAP !== 'zhenxi') return;
  const shut = zxGateShut(), key = shut ? 's' : 'o'; if (key === ZX_KEY) return; ZX_KEY = key;
  for (const side in ZX_GATES) for (const [x, y] of ZX_GATES[side]) { const k = K(x, y);
    if (shut) { if (!OB[k] && !entAt(x, y) && !(P.x === x && P.y === y)) { OB[k] = O.ZX_GATE; OVAR[k] = side === 'e' ? 1 : 0; } }
    else if (OB[k] === O.ZX_GATE) { OB[k] = 0; delete OVAR[k]; } }
  if (typeof mapRedraw === 'function' && typeof MINI_G !== 'undefined' && MINI_G) for (const side in ZX_GATES) for (const [x, y] of ZX_GATES[side]) miniPaint(K(x, y));
}
function zxGateUse(x, y) {
  const inside = inTown(P.x, P.y) && !(P.x >= 89), east = x === 89, open = hhmm(ZX_SHUT[1] * 60);
  const opts = [['等到天亮', () => zxWait()]];
  if (east && !inside) opts.push([`去東郊借宿（${lodgeCost(ZX.jiao)} 兩・${wb51Wake()}）`, () => { const h = S.ents.find(e => e.def === 'zx_host' && !e.dead); if (h) zxLodge(h); else log('二房東不在。'); }]);
  opts.push([`塞 ${ZX.bribe} 兩給門卒，走小門${inside ? '出去' : '進去'}`, () => zxBribe(x, y, inside)]);
  UI.choice('城門關了', `關門已經上了閂，城頭的燈籠一盞一盞熄了。守門的兵隔著門縫說：「天亮再來。」（城門 ${open} 開）`, opts);
}
function zxWait() {
  const m = (ZX_SHUT[1] * 60 - S.t % 1440 + 1440) % 1440; if (!m) return;
  actRing(Math.min(m, 30), '等天亮', () => { passTime(m, {}); if (S.over) return; zxGateSync(); log('天邊泛白，城門吱呀一聲開了。', 'sys'); UI.refresh(); });
}
function zxBribe(x, y, inside) {
  if (P.gold < ZX.bribe) return log('銀兩不夠。', 'bad');
  P.gold -= ZX.bribe; if (!inside) zxS().paid = day();
  const to = x === 89 ? [inside ? 91 : 88, y] : y === 73 ? [x, inside ? 75 : 72] : [x, inside ? 3 : 6];
  P.x = to[0]; P.y = to[1]; P._path = null; unstick(); endTurn(5);
  log(`你從門縫塞了 ${ZX.bribe} 兩。門卒嘀咕一聲，開了旁邊的小門讓你${inside ? '出去' : '進來'}。`, 'crime'); UI.refresh();
}
Object.assign(ODEF[O.ZX_GATE], {
  use(x, y) { zxGateUse(x, y); },
  hint() { return { how: '撞上去', act: '城門關了', t: '', st: `${hhmm(ZX_SHUT[1] * 60)} 開`, off: false }; }
});

/* ---------- 東口關：從東邊走進門洞要先交過路費（一天一次，給一支竹籤）；收錢的兵橫在路上，選項出在他頭上 ---------- */
Object.assign(HB, { zx_pay: ['ui_coin', '交錢'], zx_back: ['a_retreat', '回頭'], zx_join: ['ui_rep', '入會'], zx_ask: ['ui_rumor', '打聽'], zx_heal: ['pot_hp', '治傷'], zx_zhou: ['bread', '領粥'], zx_fu: ['scroll', '公事'] });
const zxTollMan = () => S.ents.find(e => e.def === 'zx_toll1' && !e.dead && !e.down);
function zxTollStop() {
  const g = zxTollMan(); if (!g) return false;
  UI.stopAuto && UI.stopAuto();
  headOpen({ kind: 'ent', e: g, sub: 0, line: zxS().warn ? '「過路費二兩。擔子打開看看。」' : '「站住。過路費二兩，擔子打開看看。——往西去瘴澤的，帶上蒙面巾跟祛瘴丸；沒有的，進城買。」',
    rows() { return [[{ act: 'zx_pay', label: '交過路費', extra: `${ZX.toll} 兩・驗貨・今天進出不再收`, dis: P.gold < ZX.toll }, { act: 'zx_back', label: '回頭' }]]; },
    on: {
      zx_pay() {
        if (P.gold < ZX.toll) { this.line = '「沒錢？那就在外頭待著。」'; return; }
        P.gold -= ZX.toll; zxS().paid = day(); zxS().warn = 1; headClose();
        say(g, '「（翻了翻你的擔子）行了，拿著籤子，進去吧。」'); log(`你交了 ${ZX.toll} 兩過路費。稅卒翻了翻你的擔子，丟給你一支竹籤：今天進出不再收。`, 'sys'); UI.refresh();
      },
      zx_back() { zxS().warn = 1; headClose(); }
    } });
  return true;
}
// 鎮西大：鎮民走一趟可能比預設的找路上限（3000 格）遠，在這張圖上放寬
{ const st0 = stepTo; stepTo = function (e, tx, ty, maxN) { return st0(e, tx, ty, maxN || (CUR_MAP === 'zhenxi' && e && e.k === 'npc' ? 12000 : undefined)); }; }
// 白虎軍聲望 10 起免過路費（舊版 region_zz.js 的 toll.free）
const zxTollFree = () => repOf('warlord') >= ZX_TOLL_FREE;
{ const tm0 = tryMove; tryMove = function (dx, dy, atk) {
  if (mapId() === 'zhenxi' && !atk && dx < 0 && P.x === 91 && P.y >= 39 && P.y <= 41 && !zxGateShut()) {
    if (zxLawGate()) return false;
    zxRelease();
    if (zxS().paid !== day() && !zxTollFree() && zxTollStop()) return false;
  }
  return tm0(dx, dy, atk);
}; }

/* ---------- 東口關盤查（舊版 law.js gate、gateCheck，數字讀 LAW.CHECK、LAW.SNEAK）：
   嫌疑：身上有贓物五成、有重罪一定翻擔子，沒東西的一成五被瞄一眼；通緝：補罰金、塞錢、潛入、離開；重犯：潛入、自首、離開；死罪：潛入、束手、拒捕、逃。
   兵橫身擋在門洞前，選項出在他頭上；翻擔子跑進度環，翻出東西他頭上紅「！」。一天過了一次關就不再攔 ---------- */
const ZX_TOLL_FREE = 10, ZX_SEARCH_MIN = 20;
Object.assign(HB, { zg_fine: ['ui_coin', '補罰金'], zg_bribe: ['ui_coin', '塞錢'], zg_sneak: ['ui_explore', '潛入'], zg_leave: ['a_retreat', '離開'], zg_surr: ['dogtag', '自首'],
  zg_submit: ['dogtag', '束手'], zg_fight: ['a_attack', '動手'], zg_flee: ['a_retreat', '逃'], zg_accept: ['bag', '受查'], zg_talk: ['ui_talk', '說情'], zg_cbribe: ['ui_coin', '塞錢'] });
const zxSneakP = (t) => { const S0 = LAW.SNEAK, p = clamp(S0.a + S0.kShen * (attrVal('shen') - 10) + S0.kShan * profLv('shan') + (TM.phaseOf(S.t) === 'night' ? S0.night : 0), S0.lo, S0.hi); return t >= 4 ? p * S0.deathMult : p; };
// 測試掛鉤：window.ZX_ROLL 設成數字時，東口關的擲骰都用它
const zxRoll = () => (typeof window.ZX_ROLL === 'number' ? window.ZX_ROLL : rnd());
// 放行：當天不再攔；擋在門洞前的兵讓到旁邊，再慢慢走回崗位
function zxPassed() { zxS().gk = day(); zxRelease(); }
function zxRelease() {
  const g = zxTollMan(); if (!g || !g._zxHold) return; g._zxHold = 0;
  if (g.y === P.y && g.x < P.x) { const sp = [[g.x, g.y - 1], [g.x, g.y + 1]].find(([x, y]) => passable(x, y, g) && !entAt(x, y)); if (sp) { g.x = sp[0]; g.y = sp[1]; g._path = null; } }
}
// 兵橫身站到你面前的路上（duyin.js taxStop 的做法）
function zxGateStand(g) {
  const sp = [[P.x - 1, P.y], [P.x, P.y - 1], [P.x, P.y + 1]].find(([x, y]) => passable(x, y, g) && !entAt(x, y));
  if (sp) { g.x = sp[0]; g.y = sp[1]; g._path = null; }
  g.fx = P.x < g.x ? -1 : 1; UI.stopAuto(); g._zxHold = S.t + 15;   // 站住不回崗，等你選完
}
// 沒通緝、身上有贓物：舊版東口關是會查的稅卡（region_zz.js ZZ-13 check），只查記號物，P = min(0.5, (0.10 + 0.05·件數) × S_pub)，S_pub 照鎮西的治安與守備（black.js checkP）
function zxStolenP() {
  const n = cargo().n; if (!n) return 0;
  const P0 = LAW.P_DETECT, t = twOf('zhenxi');
  return Math.min(CHECKP.cap, (CHECKP.a + CHECKP.kn * n) * clamp(P0.a + P0.kO * t.O + P0.kG * t.Geff, P0.lo, P0.hi) / 0.57);
}
function zxLawGate() {
  const s = lawSt(), t = P.wanted || 0, g = zxTollMan(), G = LAWS.gate;
  if (!g || s.case || S.arrest || HEAD || zxS().gk === day()) return false;
  if (!t) { if (zxRoll() < zxStolenP()) { zxSearch(g); return true; } return false; }   // 每過一趟擲一次（舊版每趟查一次）
  if (t === 1) return zxGateCheck(g);
  zxGateStand(g); UI.emote(g, '!'); s.gate = 1;
  log((t === 2 ? fill(G.t2, { fine: fineOf() }) : t === 3 ? G.t3 : G.t4).replace(/城門/g, '東口關').replace(/守衛/g, '守卒'), 'bad');
  zxGateHead(g, t, true); return true;
}
const ZX_GATE_LINE = { 2: (f) => `「門上貼著你的懸賞令。補了罰金才准進，${f} 兩。」`, 3: () => '「告示上的重犯，不准進城。」', 4: () => '「死罪犯人！拿下！」' };
function zxGateHead(g, t, sneakOk) {
  const s = lawSt(), G = LAWS.gate, f = fineOf(), b = Math.ceil(LAW.CHECK.bribe * f);
  const sn = { act: 'zg_sneak', label: G.sneak, extra: `${pc(zxSneakP(t))}・失手就被盯上`, cls: 'crime' }, lv = { act: 'zg_leave', label: G.leave, extra: '回頭' };
  const rows = t === 2 ? [{ act: 'zg_fine', label: G.payFine, extra: `${f} 兩・進城`, dis: P.gold < f }].concat(s.felony ? [] : [{ act: 'zg_bribe', label: G.bribe, extra: `${b} 兩・${pc(LAW.CHECK.bribeP)}`, cls: 'crime', dis: P.gold < b }], [sn, lv])
    : t === 3 ? [sn, { act: 'zg_surr', label: G.surrender, extra: '押進牢房' }, lv]
    : (sneakOk ? [sn] : []).concat([{ act: 'zg_submit', label: G.submit, extra: G.submitNote }, { act: 'zg_flee', label: G.flee, extra: pc(fleeP()) }, { act: 'zg_fight', label: G.resist, extra: '守卒會動刀', cls: 'danger' }]);
  const go = (a) => { headClose(); s.mode = t >= 4 ? 'arrest' : 'surr'; lawChoose(a, g); };
  headOpen({ kind: 'ent', e: g, sub: 0, line: ZX_GATE_LINE[Math.min(4, t)](f), rows() { return [rows]; },
    on: {
      zg_fine() {
        if (P.gold < f) return; P.gold -= f; s.pass = S.t + 1440; headClose(); log(fill(G.paid, { n: f }), 'sys');
        if (!zxGateCheck(g)) { say(g, '「罰金收了。進去吧。」'); zxPassed(); } UI.refresh();
      },
      zg_bribe() {
        if (P.gold < b) return; P.gold -= b; headClose();
        if (zxRoll() < LAW.CHECK.bribeP) { zxPassed(); s.pass = S.t + 1440; say(g, '「（把錢揣進袖子）……沒看見你。」'); log(fill(G.bribed, { n: b }), 'crime'); }
        else { addW('obstruct'); say(g, '「錢我收了，人還是不准進。」'); log(G.bribeFail, 'bad'); }
        UI.refresh();
      },
      zg_sneak() {
        headClose();
        if (zxRoll() < zxSneakP(t)) { const y = P.y; zxPassed(); P.x = 88; P.y = y; P._path = null; unstick(); log(G.sneaked, 'good'); endTurn(5); UI.refresh(); return; }
        log(G.sneakFail, 'bad'); UI.emote(g, '!'); markOn(g, 'warn', 6000);
        if (t >= 4) return zxGateHead(g, t, false);
        s.mode = 'check'; s.gate = 1;   // 舊版：潛入失手只剩拋貨跑、動手
        headOpen({ kind: 'ent', e: g, sub: 0, line: '「想從哪溜進去？站住！」', rows() { return [[{ act: 'zg_flee', label: LAWS.check.flee, extra: pc(fleeP()) }, { act: 'zg_fight', label: LAWS.check.fight, extra: '守卒會動刀', cls: 'danger' }]]; },
          on: { zg_flee() { headClose(); lawChoose('flee', g); }, zg_fight() { headClose(); lawChoose('fight', g); } } });
      },
      zg_leave() { headClose(); g._zxHold = 0; log(G.left); },
      zg_surr() { go('surr'); }, zg_submit() { go('submit'); }, zg_fight() { go('fight'); }, zg_flee() { go('flee'); }
    } });
}
// 嫌疑檔（或通緝補完罰金）：有贓物、重罪才擲要不要翻；沒東西的偶爾被瞄一眼。回 true：攔下來翻擔子
function zxGateCheck(g) {
  const s = lawSt(), felony = !!s.felony;
  if (hasStolen() || felony) {
    if (zxRoll() < (felony ? LAW.CHECK.p1Felony : LAW.CHECK.p1)) { zxSearch(g); return true; }
    zxPassed(); return false;
  }
  zxPassed();
  if (zxRoll() < LAW.CHECK.p1Patrol) { UI.emote(g, '…'); say(g, '「（瞄了一眼擔子）走吧。」'); log(LAWS.gate.t1pass); }
  return false;
}
function zxSearch(g) {
  const s = lawSt(); zxGateStand(g); s.gate = 1;
  UI.emote(g, '…'); log(`${eName(g)}橫身擋住門洞：「站住，包袱打開。」他蹲下來一件一件翻你的背包。`, 'npc');
  actRing(ZX_SEARCH_MIN, '翻背包', () => {
    passTime(ZX_SEARCH_MIN, { safe: 1 }); if (S.over) return;
    zxGateStand(g); const k = checkInfo(); s.mode = 'check'; s.gate = 1; zxS().gk = day();
    UI.emote(g, '!'); markOn(g, 'warn', 8000);
    const what = k.c.length ? k.c.map(x => CHARGE_N[x.id]).join('、') : '';
    log(what ? `${eName(g)}翻出了東西（${what}），一把按住你的擔子。` : `${eName(g)}認出了你。`, 'bad');
    headOpen({ kind: 'ent', e: g, sub: 0, line: (what ? '「這是什麼？哪來的？」' : '「慢著……你這張臉，告示上見過。」') + meetText('check').replace(/^.*?。/, ''),
      rows() { return [meetOpts('check').map(([a, label, extra, cls, dis]) => ({ act: a === 'bribe' ? 'zg_cbribe' : 'zg_' + a, label, extra, cls, dis }))]; },
      on: Object.fromEntries(['accept', 'talk', 'cbribe', 'flee', 'fight'].map(a => ['zg_' + a, function () { headClose(); lawChoose(a === 'cbribe' ? 'bribe' : a, g); if (!lawSt().case && !S.arrest) zxRelease(); }])) });
  });
}
// 門口兩名守卒：人在關外（x ≥ 89）由上面的盤查接手，不自己走過來拿人；拒捕、死罪被看見照舊動手
{ const gt0 = guardTurn; guardTurn = function (e) {
  if (mapId() === 'zhenxi' && (e.def === 'zx_toll1' || e.def === 'zx_toll2') && P.x >= 89 && !lawSt().resist && !(P.wanted >= 4 && e.st === 'h')) { if (e.st === 'h') e.st = 'n'; e._law = 0; return S.t < (e._zxHold || 0); }
  return gt0(e);
}; }
// 城門進鎮的違禁查驗（black.js）在鎮西由東口關盤查代替，不再擲第二次
{ const gc0 = gateCheckP; gateCheckP = function () { return mapId() === 'zhenxi' ? 0 : gc0(); }; }

/* ---------- 人的頭上按鈕：二房東與客棧掌櫃的價錢、入會、打聽、治傷、施粥、公事、借宿 ---------- */
function zxLodge(e) {
  const d = DEF[e.def], r0 = INN.rest; INN.rest = d.zxRest; zxS().inn = d.zxInn;
  try { return rentRoom(e); } finally { INN.rest = r0; }
}
const ZX_ASK = ['「南門出去一個時辰就是瘴口村，再往南是瘴澤。霧黃的地方別待久。」', '「北門外是北郊，枯柳村、鹽井村，再往北的坡上有窮奇寨的人。」',
  '「往東三個時辰接官道，石橋西頭就是。破曉營在河那邊。」', '「城裡的事問將軍府，買賣找天星，看病找總社。」'];
{ const to0 = talkOpts;
  talkOpts = function (e, sub, atk) {
    const o = to0(e, sub, atk); if (sub || e.k !== 'npc' || e.st === 's' || mapId() !== 'zhenxi') return o;
    const d = DEF[e.def], add = [], i = o.findIndex(x => x.act === 'gift' || x.act === 'crime');
    if (d.zxRest) { const r = o.find(x => x.act === 'room'); if (r) { r.extra = lodgeCost(d.zxRest) + ' 兩' + (d.zxInn === 'jiao' ? '・草鋪' : ''); if (d.zxInn === 'jiao') r.label = '借宿一晚'; } }
    if (d.zxJoin) add.push({ act: 'zx_join', label: '入會', extra: '問問怎麼入' });
    if (d.zxAsk) add.push({ act: 'zx_ask', label: '打聽', extra: '問路' });
    if (d.zxHeal) add.push({ act: 'zx_heal', label: '治傷', extra: `${ZX.heal} 兩・1 小時・生命回滿`, dis: P.gold < ZX.heal });
    if (d.zxZhou) { const z = zxZhouNow(); add.push({ act: 'zx_zhou', label: '領粥', extra: z < 0 ? '清晨 6 點、傍晚 5 點施粥' : zxS().zhou === z ? '這一頓領過了' : `一碗・飽食 +${ZX.gruel}`, dis: z < 0 || zxS().zhou === z }); }
    if (d.zxFu) add.push({ act: 'zx_fu', label: '懸賞', extra: '將軍府的懸賞榜' });
    if (d.zxToll && zxS().paid !== day()) add.push({ act: 'zx_pay', label: '交過路費', extra: `${ZX.toll} 兩`, dis: P.gold < ZX.toll });
    o.splice(i < 0 ? o.length : i, 0, ...add); return o;
  };
}
const ZX_ON = {
  room(e) { if (zxLodge(e)) headClose(); else this.line = lastLog(); },
  zx_join(e) { this.line = `「${DEF[e.def].zxJoin}」`; },
  zx_ask() { this.line = pick(ZX_ASK); },
  zx_heal(e) {
    if (P.gold < ZX.heal) { this.line = '「藥錢都沒有？先去討口粥吧。」'; return; }
    headClose(); actRing(60, '包紮', () => { P.gold -= ZX.heal; passTime(60, { safe: 1 }); if (S.over) return; P.hp = maxHp(); if (typeof woundClear === 'function') woundClear(); log(`${eName(e)}替你清了傷口、上藥包紮。生命回滿。`, 'good'); UI.refresh(); });
  },
  zx_zhou(e) {
    const z = zxZhouNow(); if (z < 0 || zxS().zhou === z) { this.line = '「這頓施完了，下一頓再來。」'; return; }
    zxS().zhou = z; P.sat = Math.min(100, P.sat + ZX.gruel); this.line = '「（舀了一大勺）燙，慢點喝。」'; log(`你領了一碗稀粥。飽食 +${ZX.gruel}。`, 'good'); endTurn(10);
  },
  zx_fu() { headClose(); boardPanel(); },
  zx_pay(e) { if (P.gold < ZX.toll) { this.line = '「沒錢？」'; return; } P.gold -= ZX.toll; zxS().paid = day(); zxS().warn = 1; this.line = '「（收下）拿著籤子。」'; log(`你交了 ${ZX.toll} 兩過路費。`, 'sys'); UI.refresh(); }
};
{ const ip0 = interactPanel;
  interactPanel = function (e, line) {
    ip0(e, line);
    if (mapId() === 'zhenxi' && HEAD && HEAD.e === e && HEAD.on) for (const k in ZX_ON) if (k !== 'room' || DEF[e.def].zxRest) HEAD.on[k] = function () { ZX_ON[k].call(this, e); };
  };
}

/* ---------- 物件：鎖著的門、懸賞榜、告示牌、粥鍋、牌樓、鐘鼓樓 ---------- */
const ZX_READ = {
  [O.ZX_NOTICE]: ['告示牌', `「城門晨五更開、夜二更閉（${hhmm(ZX_SHUT[1] * 60)}／${hhmm(ZX_SHUT[0] * 60)}）。\n東口關過路，每人二兩；鹽鐵另議。\n城內不許動刀，違者送將軍府。\n—— 鎮西將軍府」\n旁邊一張小紙：「神龕早晚施粥。」`],
  [O.ZX_DRUM]: ['鐘鼓樓', '石台上一面大鼓、一口銅鐘。晨鐘一響開城門，暮鼓三通關城門。\n台下的拱門裡有人擺了個賣糖人的小攤，攤子空著。'],
  [O.ZX_ARCH]: ['牌樓', '紅柱青瓦的牌樓，匾上的金字被風沙磨淡了。'], [O.ZX_ARCHV]: ['牌樓', '「東市」兩個金字，掛在大街正中的牌樓上。']
};
Object.assign(ODEF[O.ZX_BOUNTY], { use() { boardPanel(); }, hint() { return { how: '撞上去', act: '看懸賞', t: '鎮西將軍府', st: boardOpen() ? '' : '府衙下班了，只能看', off: false }; } });
for (const id in ZX_READ) Object.assign(ODEF[id], { use() { UI.info(ZX_READ[id][0], ZX_READ[id][1]); }, hint() { return { how: '撞上去', act: '看', t: '', st: '', off: false }; } });
Object.assign(ODEF[O.ZX_LOCKED], {
  use(x, y) {
    const v = OVAR[K(x, y)];
    UI.info(v ? '不掛牌的門' : '義莊', v ? '門板發黑，沒有招牌。門縫底下透著一線光，裡面有人壓低聲音說話。敲了兩下，聲音停了，沒人來開。' : '門楣掛一盞白燈籠，門上貼著黃符。門閂得死死的，門縫裡一股石灰味。');
  },
  hint(k, x, y) { return { how: '撞上去', act: '敲門', t: '', st: '鎖著', off: false }; }
});
Object.assign(ODEF[O.ZX_GRUEL], {
  use() { const e = S.ents.find(x => x.def === 'zx_monk' && !x.dead && x.st !== 's'); if (e && zxZhouNow() >= 0 && mdist(e, P) <= 4) return interactPanel(e); UI.info('粥鍋', zxZhouNow() < 0 ? '鍋底刮得乾乾淨淨。施粥在清晨六點、傍晚五點。' : '粥熬好了，找廟祝舀。'); },
  hint() { return { how: '撞上去', act: '領粥', t: '', st: zxZhouNow() < 0 ? '清晨 6 點、傍晚 5 點' : '', off: zxZhouNow() < 0 }; }
});
Object.assign(ODEF[O.ZX_TOLL], { use() { const g = zxTollMan(); if (g) interactPanel(g); else UI.info('稅卡桌', ODEF[O.ZX_TOLL].t); }, hint() { return { how: '撞上去', act: '找稅卒', t: '', st: zxS().paid === day() ? '今天交過了' : `過路費 ${ZX.toll} 兩`, off: false }; } });

/* ---------- 每一步：城門照時辰開關、施粥時排隊的人 ---------- */
function zxTick() { zxGateSync(); }

/* ---------- 畫面特效：城頭的白虎小旗、鍛爐與粥鍋的煙、夜巡的提燈 ---------- */
const ZX_TMP = [];
function zxFx(now, x0, y0, x1, y1, na, post) {
  if (post) {
    LIGHTS.splice(LIGHTS.length - ZX_TMP.length, ZX_TMP.length);
    for (const [sx, sy] of ZX_TMP) { R(vg, 'rgba(255,220,140,.9)', sx, sy, 2, 3); R(vg, OUT, sx, sy - 1, 2, 1); }
    ZX_TMP.length = 0; return;
  }
  const flag = (tx, ty) => { const sx = tx * 16 + 6 - camx, sy = ty * 16 - 22 - camy, f = ((now / 260 + tx + ty) | 0) % 2; if (sx < -16 || sx > VW || sy < -24 || sy > VH) return;
    R(vg, OUT, sx, sy, 2, 16); R(vg, '#6e4a33', sx, sy + 1, 1, 14); R(vg, OUT, sx + 2, sy, 7, 6); R(vg, '#1c1c24', sx + 2, sy + 1, 6 - f, 4); R(vg, '#e8ecf2', sx + 4, sy + 2, 2, 1); };
  for (let x = 20; x <= 84; x += 8) { flag(x, 4); flag(x, 73); } for (let y = 12; y <= 66; y += 8) { flag(14, y); flag(89, y); }
  // 煙：三座鍛爐（日夜不熄，白天濃）、施粥時的粥鍋
  const smoke = (tx, ty, a) => { for (let i = 0; i < 4; i++) { const t = (now / 1800 + i / 4 + tx * .13) % 1, sx = tx * 16 + 16 - camx + Math.sin(t * 6 + i) * 4, sy = ty * 16 - 20 - camy - t * 40; if (sy < -20 || sy > VH || sx < -20 || sx > VW + 20) continue; vg.fillStyle = `rgba(120,116,120,${(a * (1 - t)).toFixed(3)})`; vg.beginPath(); vg.arc(sx, sy, 4 + t * 8, 0, 7); vg.fill(); } };
  if (x0 <= 30 && y1 >= 40) for (const x of [17, 21, 25]) smoke(x, 46, na > .5 ? .25 : .45);
  if (zxZhouNow() >= 0) smoke(36, 55, .3);
  if (na > .2) for (const e of S.ents) {
    if (e.dead || e.k !== 'npc' || e.st === 's' || !DEF[e.def].lantern || e.x < x0 - 4 || e.x > x1 + 4 || e.y < y0 - 4 || e.y > y1 + 4) continue;
    const [ax, ay] = rpos(e, now); LIGHTS.push({ x: ax, y: ay, r: 3.2, o: 0 }); ZX_TMP.push([Math.round(ax * 16 + 12 - camx), Math.round(ay * 16 + 6 - camy)]);
  }
}

/* ---------- 圖 ---------- */
MAPS.zhenxi = {
  out: 1, name: '鎮西城', desc: '鎮西城是白虎軍的治所。高牆一圈圍著糧倉與兵營，東門外的東口關收過路費，二更關門、五更開門。', entry: ZX_ENTRY,
  dawn: '晨鐘響了，城門吱呀一聲開了。鍛爐的煙已經在南城上空飄著。',
  areas: [['東郊雜居巷', 102, 31, 9, 6, { nocamp: '巷子裡擠得連躺的地方都沒有。借宿四兩，找二房東。' }], ['東口關', 94, 40, 3, 3, { nocamp: '稅卡前面不許躺。' }]],
  lairs: [], layout: { 東郊雜居巷: [], 東口關: [] },
  get exits() { return ZX_EXITS.filter(e => typeof MAPS[e.to] !== 'undefined'); },
  town: { id: 'zhenxi', name: '鎮西城', rect: ZX_RECT, ext: ZX_EXT, gates: ZX_GATES.e.concat(ZX_GATES.s, ZX_GATES.n), jail: { pos: ZX_JAIL, b: 'zx_jail', evid: ZX_EVID }, get inn() { return ZX_INNS[(S && S.zx && S.zx.inn) || 'inn']; }, label: [52, 30], where: zxWhere },
  marks: [],
  ground: roadGround, fx: zxFx, build: buildZhenxi, tick: zxTick,
  init() {
    for (const k in CONT_INIT) { const c = CONT_INIT[k]; S.cont[k] = { items: c.items.map(([id, n]) => ({ id, n: Array.isArray(n) ? ri(n[0], n[1]) : n })), lock: c.lock, lock0: c.lock, z: c.z, free: c.free || 0, holy: c.holy || 0, evid: c.evid || 0 }; }
    for (const d of ZX_NPCS) { const e = mkNpc(d); S.ents.push(e); refreshBag(e); }
    for (const id in ZX_SHOP) if (!S.shops[id]) { S.shops[id] = SHOPS[id].daily(); shopCash(id); }
    zxS(); ZX_KEY = ''; zxGateSync();
  }
};
// 官道圖北緣的往鎮西出口（石橋西頭往北的岔路，map_guandao.js 鋪路）
MAPS.guandao.exits.push({ to: 'zhenxi', x: 48, y: 0, hours: 3 });

TW_NAME.zhenxi = '鎮西城';   // 進城的橫幅、時疫波及的鎮名（towns.js、evt_plague.js）

/* ---------- 大地圖：民居、棚屋不一間一間標名字 ---------- */
{ const bm0 = bigMapURL; bigMapURL = function () {
  const hid = ZX_BLD.filter(b => b.house), n0 = hid.map(b => b.n);
  if (mapId() === 'zhenxi') hid.forEach(b => { b.n = ''; });
  try { return bm0(); } finally { hid.forEach((b, i) => { b.n = n0[i]; }); }
}; }

/* ---------- 說明頁 ---------- */
{ const HP0 = helpPages; helpPages = function () {
  const p = HP0();
  p.push(['鎮西城', kv([
    ['怎麼去', `官道西段石橋西頭往北的岔路，走到圖邊（約 3 小時）。南門往瘴澤、北門往北郊，各約 1 小時；西邊是城牆，沒有門`],
    ['東口關', `城的東門。從東邊進門洞要交過路費 ${ZX.toll} 兩（稅卒翻一下擔子），當天再進出不收；白虎軍聲望 ${ZX_TOLL_FREE} 起免收。身上有案的另有盤查`],
    ['城門', `${hhmm(ZX_SHUT[0] * 60)} 關、${hhmm(ZX_SHUT[1] * 60)} 開。關了撞城門：等到天亮、去東郊借宿（${ZX.jiao} 兩）、或塞 ${ZX.bribe} 兩給門卒走小門`],
    ['東市', `西城客棧（住一晚 ${ZX.inn} 兩）、天星商號（什麼都收、能鑑定）、懸壺總社（祛瘴丸、方子抄本）、市集、鎮西驛（茶水、問路）`],
    ['西市', '東西大街往西走到底：皮貨行（收皮）、鹽棧、餅鋪，兩頭擺攤'],
    ['軍城', `將軍府（門外懸賞榜）、白虎營的軍需帳（盔甲刀槍）、糧倉（平價糧，只收生肉）、破曉分營（治傷 ${ZX.heal} 兩）、牢`],
    ['南城', '洪爐會總坊（兵器、收礦與裝備）、神龕（清晨 6 點、傍晚 5 點施粥，一頓一碗）、民居。義莊和一扇不掛牌的門都鎖著'],
    ['規矩', '王法、東口關盤查、牢、懸賞、行情、總坊總社的入會、山會，見「鎮西的規矩」頁']])]);
  return p;
}; }
HELP_CAT['鎮西城'] = 4;
