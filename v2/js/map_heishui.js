'use strict';
/* V2-RE 海內・黑水渡：架在水上的城（圖代號 heishui，大區 haine）。不是走進來的：從瘴澤渡搭渡船約八個時辰到黑水西渡（ferry.js），再搭回去。
 * 地點（點位表 HN-01～HN-14 挑了八處）：黑水西渡（下船、長棧橋）、黑水渡（城：船屋客棧、酒肆、魚市、船具鋪、藥攤、苦力棚）、黑水渡碼頭（船桅疊著船桅、南渡）、
 * 天星水路碼頭（天星貨棧、跟黑水同一排泊位、東渡）、黑水盟總壇（只有外面與門房、北渡）、黑水渡鬼市（晚潮才開，暗棧橋或舢舨才到）、
 * 黑水灘（擱淺的舊船、黑水蚌、陵魚、水賊）、異國人的角落（羽民、結胸、貫胸的客商）。這一批做成「聚落」：有店、有地方睡，沒有律法（黑水盟說了算）。
 * 招牌：舢舨（租或買，在水格上撐，靠拴船樁上下）、潮（一天兩次：滿潮淹低棧橋與外圈泥灘，乾潮露出淺灘、船撐不過）、什麼都有的市（價錢看黑水聲望）、
 *   兩家碼頭的活（搬貨、盯對面；幫一邊另一邊冷臉一天）、黑水灘翻船殼（滿潮翻不了；有東西也有危險）。
 * 存檔 S.hs2 { boat { own, rent 到期時刻, x, y, ride }, done { hs, star 做過活的日子 }, cold { hs, star 冷臉的日子 }, job { side, k, d }, wreck { 格: 日 }, pick 被扒的日子, seen }。
 * 測試鉤：window.HS2_FORCE = { wreck: 'crab'|'leech'|'loot', spot: true/false, pick: true/false }。 */

const HS2 = { rent: 10, buy: 80, lodge: 8, haul: { mins: 90, pay: 8 }, watch: { mins: 60, pay: 12, spot: 0.3 }, wreck: { mins: 40 }, pick: { p: 0.004, lo: 3, hi: 8 } };
const HS2_ENTRY = [6, 42], HS2_HOME = [83, 33];
const hs2S = () => { const d = { boat: null, done: {}, cold: {}, job: null, wreck: {}, pick: -1, seen: 0 }; if (!S.hs2) S.hs2 = d; for (const k in d) if (S.hs2[k] === undefined) S.hs2[k] = d[k]; return S.hs2; };
const hs2Force = (k) => window.HS2_FORCE && k in window.HS2_FORCE ? window.HS2_FORCE[k] : undefined;
const hs2Here = () => S && mapId() === 'heishui';

/* ---------- 物品、敵人 ---------- */
Object.assign(ITEMS, {
  hs2_inkfish: { n: '墨鱗魚', t: 'material', v: 6, w: 1, ic: 'hs2_inkfish', desc: '黑水裡才有的魚，鱗黑得發亮，肉是白的。魚市一早就賣光。' },
  hs2_clam: { n: '黑水蚌', t: 'material', v: 3, w: 1, ic: 'hs2_clam', desc: '黑灘泥裡挖的蚌，殼黑肉肥。煮湯最鮮。' },
  hs2_pearl: { n: '黑珍珠', t: 'valuable', v: 60, w: 0, ic: 'hs2_pearl', gift: 10, desc: '黑水蚌裡偶爾養出來的珠子，黑裡透一點青紫。到了遠處更值錢。' },
  hs2_rope: { n: '船繩', t: 'material', v: 4, w: 1, ic: 'hs2_rope', desc: '桐油浸過的粗麻繩，泡水不爛。船具鋪的招牌貨。' },
  hs2_feather: { n: '羽民羽飾', t: 'valuable', v: 40, w: 0, ic: 'hs2_feather', gift: 8, slot: 'amulet', desc: '羽民國的人從自己背上換下來的一根羽，綁著一顆小青石。戴在胸前，輕得像沒戴。' },
  hs2_pole: { n: '貫胸長竿', t: 'weapon', v: 30, w: 3, ic: 'hs2_pole', slot: 'main', dmg: [5, 9], wtype: 'qiang', two: 1, desc: '貫胸國的人用的長竹竿，兩頭包銅。當棍使也行；帶在身上撐舢舨，一竿頂兩竿。' },
  hs2_balm: { n: '結胸順氣膏', t: 'potion', v: 18, w: 1, ic: 'hs2_balm', heal: 25, fat: -10, desc: '結胸國的藥膏，抹在胸口，一股涼氣往下走。生命 +25、疲累 −10。' },
  hs2_dried: { n: '黑水魚乾', t: 'food', v: 4, w: 0, ic: 'hs2_dried', sat: 22, desc: '小魚曬乾串成一串，又鹹又香。黑水的船工人手一串。' }
});
Object.assign(SHL_DATA.ITEMS, {
  hs2_inkfish: { name: '墨鱗魚', g: '魚', wt: 1, stack: 10, type: 'mat', desc: ITEMS.hs2_inkfish.desc }, hs2_clam: { name: '黑水蚌', g: '蚌', wt: 1, stack: 10, type: 'mat', desc: ITEMS.hs2_clam.desc },
  hs2_rope: { name: '船繩', g: '繩', wt: 1, stack: 10, type: 'mat', desc: ITEMS.hs2_rope.desc }
});
SHL_DATA.BASES.hs2_pole = { name: '貫胸長竿', slot: 'main', g: '竿', ic: 'hs2_pole', wtype: 'qiang', wt: 3, dmg: [5, 9], val: 30, twoHanded: true, desc: ITEMS.hs2_pole.desc };
SHL_DATA.BASES.hs2_feather = { name: '羽民羽飾', slot: 'amulet', g: '羽', ic: 'hs2_feather', wt: 0, val: 40, desc: ITEMS.hs2_feather.desc };
Object.assign(SHL_DATA.ITEM_CLASS, { hs2_inkfish: 'beast', hs2_clam: 'beast' });
if (typeof CK !== 'undefined' && CK.peng) Object.assign(CK.peng.mats, { hs2_inkfish: [['xian', 3], ['bao', 1]], hs2_clam: [['xian', 2], ['bu', 1]] });
// 釣魚：黑水的水上得來墨鱗魚（fish.js）
if (typeof FISH_WATER !== 'undefined') { FISH_WATER.heishui = 'black'; FISH_KINDS.hs2_inkfish = { w: 30, xp: 5, ok: c => c.kind === 'black' }; FISH_SELL.add('hs2_inkfish'); }
Object.assign(SHL_DATA.ENEMIES, {
  hs2_ling: { name: '陵魚', g: '陵', lv: 30, hp: 40, dmg: [5, 9], heavy: [12, 16], spd: 10, armor: 2, beast: true, pat: ['atk', 'charge', 'bleed', 'atk'], skin: [0, 0], meat: [0, 0], extra: 'hs2_inkfish' },
  hs2_pirate: { name: '水賊', g: '賊', lv: 32, hp: 42, dmg: [7, 11], heavy: [15, 20], spd: 10, armor: 3, pat: ['atk', 'charge', 'guard', 'atk'], silver: [6, 14] },
  hs2_crab: { name: '蟹群', g: '蟹', lv: 22, hp: 24, dmg: [3, 6], spd: 12, armor: 4, beast: true, pat: ['atk', 'guard', 'atk'], skin: [0, 0], meat: [0, 0], extra: 'hs2_clam' },
  hs2_leech: { name: '船蛭', g: '蛭', lv: 24, hp: 30, dmg: [4, 7], spd: 7, armor: 0, beast: true, pat: ['bleed', 'atk', 'poison'], skin: [0, 0], meat: [0, 0] }
});
Object.assign(THREAT, { hs2_pirate: ['船上的東西，留下。', '黑灘上沒有王法！', '上，把他拖下水！'] });

/* ---------- 地點、天候、窩、採集 ---------- */
const HS2_AREAS = [
  ['黑水灘', 18, 66, 15, 12],
  ['黑水渡鬼市', 26, 16, 8, 6, { nocamp: '鬼市的船板上不能睡。' }],
  ['黑水盟總壇', 88, 12, 15, 9, { nocamp: '總壇門口，打手盯著你。' }],
  ['黑水西渡', 8, 41, 7, 6, { wood: '少' }],
  ['天星水路碼頭', 93, 40, 8, 7, { nocamp: '泊位上全是貨，沒地方躺。' }],
  ['異國人的角落', 71, 50, 10, 6, { nocamp: '棧橋上不能紮營。去船屋住一晚。' }],
  ['黑水渡碼頭', 58, 64, 26, 6, { nocamp: '碼頭上不能紮營。去船屋住一晚。' }],
  ['黑水渡', 58, 36, 26, 18, { nocamp: '棧橋上不能紮營。去船屋住一晚。' }]
];
Object.assign(AREA_ID, { 黑水灘: 'hs2_beach', 黑水渡鬼市: 'hs2_ghost', 黑水盟總壇: 'hs2_hall', 黑水西渡: 'hs2_west', 天星水路碼頭: 'hs2_star', 異國人的角落: 'hs2_yi', 黑水渡碼頭: 'hs2_dock', 黑水渡: 'heishui' });
Object.assign(SHL_DATA.WILDS, {
  heishui: { risk: '低', wood: '少', scene: '架在水上的城。', points: [], wxOverride: { from: ['clear', 'overcast'], to: 'fog', p: 0.35 } },
  hs2_beach: { risk: '中', wood: '少', points: [{ id: 't1', kind: 'track', enemy: 'hs2_ling', max: 2, label: '陵魚' }] },
  hs2_ghost: { risk: '低', wood: '少', points: [] }, hs2_hall: { risk: '低', wood: '少', points: [] }, hs2_west: { risk: '低', wood: '少', points: [] },
  hs2_star: { risk: '低', wood: '少', points: [] }, hs2_yi: { risk: '低', wood: '少', points: [] }, hs2_dock: { risk: '低', wood: '少', points: [] }
});
// 黑水多雨：晴天三個時辰一塊，兩成改下雨（霧照 wxOverride）
{ const WH0 = SHL_TIME.weatherHere; SHL_TIME.weatherHere = (t, loc) => { const w = WH0(t, loc), L = loc || (S && MAPS[mapId()] && MAPS[mapId()].wx); return L === 'heishui' && w === 'clear' && h2(Math.floor(t / 180), 7, 2530) < 0.2 ? 'rain' : w; }; }
const HS2_LAIRS = [
  { x: 12, y: 64, m: 'hs2_ling', max: 2, label: '陵魚', rad: 5, tr: [13, 62] },
  { x: 22, y: 66, m: 'hs2_crab', max: 1, label: '蟹群', rad: 3, tr: [23, 68] },
  { x: 16, y: 72, m: 'hs2_leech', max: 1, label: '蛭跡', rad: 3, tr: [17, 70] },
  { x: 26, y: 69, m: 'hs2_pirate', max: 2, label: '水賊', rad: 6, night: 1 }
];
GN[O.GN_HS2_CLAM] = { item: 'hs2_clam', kind: 'herb' };
const HS2_LAYOUT = { 黑水灘: [[O.GN_HS2_CLAM, 3]], 黑水渡鬼市: [], 黑水盟總壇: [], 黑水西渡: [], 天星水路碼頭: [], 異國人的角落: [], 黑水渡碼頭: [], 黑水渡: [] };

/* ---------- 潮：一天兩次（滿潮 08–12、20–24；乾潮 02–06、14–18；其餘漲、退） ---------- */
const HS2_TIDE_N = { high: '滿潮', rise: '漲潮', fall: '退潮', low: '乾潮' };
const hs2Tide = (t) => { const h = Math.floor((t === undefined ? S.t : t) / 60) % 12; return h >= 8 ? 'high' : h >= 6 ? 'rise' : h < 2 ? 'fall' : 'low'; };
let HS2_GR0 = null, HS2_TK = null;
const HS2_FLOOD = [], HS2_SHOAL = [];   // 滿潮淹掉的格（低棧橋、外圈泥灘）、乾潮露出來的淺灘
function hs2TideApply(redraw) {
  if (CUR_MAP !== 'heishui' || !HS2_GR0) return;
  const st = hs2Tide(); if (st === HS2_TK) return; HS2_TK = st;
  for (const k of HS2_FLOOD) GR[k] = st === 'high' ? G.SHALLOW : HS2_GR0[k];
  for (const k of HS2_SHOAL) GR[k] = st === 'low' ? G.MUD : HS2_GR0[k];
  // 地表快取照潮分開存（MAPS.heishui.gkey，7L）：滿潮、乾潮、其餘三種地表各畫一次就留著，不必每次換潮整張重畫（一次一秒多）
  if (redraw && GSEASON >= 0) { mapRedraw(); if (!P._away) log(st === 'high' ? '潮水漫上來了，低處的棧橋泡進水裡。' : st === 'low' ? '潮退了，淺灘露了出來，有的水道撐不過船。' : st === 'rise' ? '起潮了。' : '潮在退。', 'sys'); }
}
const hs2GhostOpen = () => { const h = hour(); return h >= 20 || h < 2; };

/* ---------- 舢舨：租（到明早六點）或買；在水上撐，靠拴船樁上下 ---------- */
const hs2Boat = () => { const s = S && S.hs2; const b = s && s.boat; return b && (b.own || b.rent > S.t || b.ride) ? b : null; };
const hs2Riding = () => !!(S && mapId() === 'heishui' && S.hs2 && S.hs2.boat && S.hs2.boat.ride);
const hs2Water = (k) => GR[k] === G.DEEP || GR[k] === G.SHALLOW;
const hs2Post = (x, y) => [[0, 0], ...DIRS, [1, 1], [1, -1], [-1, 1], [-1, -1]].some(([dx, dy]) => inb(x + dx, y + dy) && OB[K(x + dx, y + dy)] === O.HS2_POST);
let HS2_BAT = null;
// 地圖上的舢舨：沒有你的船時，船具鋪的那條拴在鋪子後面；有就照 S.hs2.boat 擺（撐著時不擺）
function hs2BoatSync() {
  if (CUR_MAP !== 'heishui' || !OB) return;
  if (HS2_BAT !== null && OB[HS2_BAT] === O.HS2_SAMPAN) { OB[HS2_BAT] = 0; delete OVAR[HS2_BAT]; }
  HS2_BAT = null; const s = hs2S();
  if (s.boat && !s.boat.own && !(s.boat.rent > S.t) && !s.boat.ride) s.boat = null;   // 租期到了：船回鋪子
  const b = s.boat; if (b && b.ride) return;
  const [x, y] = b ? [b.x, b.y] : HS2_HOME, k = K(x, y);
  if (OB[k]) return; OB[k] = O.HS2_SAMPAN; OVAR[k] = b && b.own ? 1 : 0; HS2_BAT = k;
  if (typeof miniPaint === 'function' && typeof MINI_G !== 'undefined' && MINI_G) miniPaint(k);
}
function hs2Board(x, y) {
  const b = hs2Boat(); if (!b || b.x !== x || b.y !== y) return UI.info('舢舨', '船具鋪的舢舨，拴在鋪子後面。\n租一天十兩、買一條八十兩，找船具鋪的老闆。');
  if (mdist(P, { x, y }) !== 1) return;
  if (typeof mountRiding === 'function' && mountRiding()) return log('馬上不了舢舨。', 'bad');
  const fx = P.x, fy = P.y; b.ride = 1; hs2BoatSync(); UI.anim(P, fx, fy); P.x = x; P.y = y; P._path = null;
  log('你跳上舢舨，拿起竹篙一撐，船晃了兩晃。靠到有拴船樁的地方才上得了岸。', 'good'); UI.float(P.x, P.y, '上船', '#8ac0b0'); passTime(2, {}); UI.refresh();
}
function hs2Land() {
  const b = S.hs2.boat; b.ride = 0; b.x = P.x; b.y = P.y;
  if (!b.own && !(b.rent > S.t)) log('租期到了，你把舢舨拴好，船具鋪的人會來牽回去。');
}
{ const PA0 = passable; passable = function (x, y, e) {
  if (!e && hs2Riding()) { if (!inb(x, y)) return false; const k = K(x, y), o = OB[k]; return hs2Water(k) && (!o || !ODEF[o].b); }
  return PA0(x, y, e);
}; }
{ const TM0 = tryMove; tryMove = function (dx, dy, atk) {
  if (!hs2Riding() || S.over || S.arrest) return TM0(dx, dy, atk);
  const nx = P.x + dx, ny = P.y + dy; if (!inb(nx, ny)) return false;
  if (entAt(nx, ny)) return TM0(dx, dy, atk);
  if (dx) P.fx = dx; P.up = dy < 0 ? 1 : 0; P.face = [dx, dy];
  const k = K(nx, ny), o = OB[k];
  if (o && ODEF[o].b) { objBump(nx, ny); return false; }
  if (hs2Water(k)) { moveEnt(P, nx, ny); passTime(stepMins(), { w: actW('attack'), half: 1 }); mapStepped(); return true; }
  if (HS2_SHOAL.includes(k)) { stopHold(); say(P, '退潮了，水太淺，船撐不過去。'); return false; }
  if (!hs2Post(P.x, P.y) && !hs2Post(nx, ny)) { stopHold(); say(P, '這裡沒有拴船的樁，靠不了岸。'); return false; }
  hs2Land(); const r = TM0(dx, dy, atk);
  if (!r) { S.hs2.boat.ride = 1; return false; }   // 上不去（門鎖著之類）：還在船上
  hs2BoatSync(); log('你把舢舨拴在樁上，跳上了岸。'); return true;
}; }
// 帶著貫胸長竿撐船：一竿頂兩竿（每步的時間減半，照馬的做法累積）
{ const SM0 = stepMins; let acc = 0; stepMins = function () { const n = SM0(); if (!hs2Riding() || !(countItem('hs2_pole') || P.eq.main === 'hs2_pole')) return n; acc += n / 2; let out = 0; while (acc >= 2) { acc -= 2; out += 2; } return out; }; }
Object.assign(ODEF[O.HS2_SAMPAN], { use(x, y) { hs2Board(x, y); }, hint(k, x, y) { const b = hs2Boat(); const mine = b && b.x === x && b.y === y; return { how: '撞上去', act: mine ? '上船' : '看舢舨', t: '', st: mine ? '' : '租或買找船具鋪', off: !mine }; } });
Object.assign(ODEF[O.HS2_POST], { hint() { return null; } });
// 撐著船時抬頭的「撐船」標籤；黑水渡上一律有「潮」
{ const ST0 = stirTags; stirTags = function () {
  if (!hs2Here()) return ST0(); const st = hs2Tide();
  return ST0() + `<span class="tag" style="color:#8ac0b0"${tipAt('hs2tide')}>${HS2_TIDE_N[st]}</span>` + (hs2Riding() ? `<span class="tag" style="color:#c8aa66"${tipAt('hs2boat')}>撐船</span>` : '');
}; }
TIPS.hs2boat = () => hs2Riding() ? { t: '撐船', what: '你在舢舨上，只能走水路。', now: '靠到有拴船樁的地方，往岸上走就下船。', left: '', fix: '帶著貫胸長竿撐得快一倍。' } : null;
TIPS.hs2tide = () => hs2Here() ? { t: '潮・' + HS2_TIDE_N[hs2Tide()], what: '黑水一天漲退兩次。', now: hs2TideText(), left: '', fix: '碼頭的潮牌上也看得到。' } : null;
function hs2TideText() {
  const st = hs2Tide();
  return { high: '滿潮：低的棧橋與灘外圈泡在水裡，涉水慢一倍；船殼泡水翻不了。', rise: '漲潮：再 2 小時就滿潮，在黑灘上的人該往回走了。', fall: '退潮：水在退，灘上的船殼又露出來了。', low: '乾潮：淺灘露出來，西邊那條淺水道撐不過船；黑灘最好翻。' }[st]
    + `\n滿潮 08–12、20–24；乾潮 02–06、14–18。鬼市晚潮才開（20:00–02:00）。`;
}

/* ---------- 人 ---------- */
const HS2_SHOPS = {
  hs2_fish: { n: '魚市', buys: ['x'], only: ['hs2_inkfish', 'hs2_clam', 'fish_small', 'fish_eel', 'river_fish', 'fish_carp'], stock: [['hs2_inkfish', 6, 6], ['hs2_clam', 8, 3], ['hs2_dried', 6, 4], ['hs2_pearl', 1, 75]] },
  hs2_gear: { n: '船具鋪', buys: ['x'], only: ['hs2_rope', 'wood'], stock: [['hs2_rope', 6, 5], ['straw', 2, 12], ['rod_bamboo', 2, 8], ['worm', 10, 1], ['torch', 3, 3]] },
  hs2_herb: { n: '藥攤', buys: ['herb'], stock: [['pot_hp', 4, 7], ['antidote', 3, 7], ['zhang_ai', 3, 6], ['pill_zhang', 2, 14]] },
  hs2_wine: { n: '酒肆', stock: [['hs2_dried', 8, 4], ['bread', 6, 2], ['tea', 6, 1], ['ration', 4, 4]] },
  // 鬼市：什麼都收（收贓）、也什麼都賣：私鹽生鐵、開鎖針、影行藥水、迷藥、別處的特產
  hs2_ghost: { n: '黑水渡鬼市', buys: 'all', fence: 1, prices: SHL_DATA.PRICES.duyin, stock: [['salt', 10, 6], ['pig_iron', 6, 8], ['pick', 3, 18], ['shadow', 1, 110], ['r_mh', 2, 30], ['poison_oil', 3, 12],
    ['hs2_pearl', 2, 70], ['hs2_feather', 1, 55], ['hs2_balm', 2, 24], ['hs2_pole', 1, 40], ['chan_su', 2, 14], ['mask', 2, 12], ['fish_silver', 2, 22], ['beast_core', 1, 60]] },
  hs2_yu: { n: '羽民的攤', buys: [], stock: [['hs2_feather', 2, 45]] },
  hs2_jie: { n: '結胸國的攤', buys: [], stock: [['hs2_balm', 4, 20]] },
  hs2_guan: { n: '貫胸國的攤', buys: [], stock: [['hs2_pole', 2, 32]] }
};
for (const id in HS2_SHOPS) { const s = HS2_SHOPS[id]; s.stock = s.stock.filter(r => ITEMS[r[0]]); SHOPS[id] = s; SHOP_CASH[id] = id === 'hs2_ghost' ? 600 : 120; }
const HS2_NPCS = (function () {
  const nm = NPC_GEN.nameOf, fl = NPC_GEN.folkLines;
  const folk = (id, role, job, sex, temper, o) => Object.assign({ id, n: o.n || nm(id, job, sex), role, job, temper, map: 'heishui', lvl: 3, per: 4 }, o, { lines: (o.lines || []).concat(o.nofolk ? [] : fl(job, temper)) });
  const BLACK = { hat: '#141418', cloth: '#18181c', pants: '#18181c' };   // 黑水盟：黑巾黑衣
  return [
    folk('hs2_fw', '黑水西渡的船工', 'trader', 'm', 'quiet', { n: '劉泊岸', nofolk: 1, ferry: 'hw', look: { head: 'douli', hair: '#3a3028', skin: 2, body: 'suoyi', cloth: '#7a6a44', pants: '#3a3630' }, pos: [8, 42], bed: [12, 37], sleep: [21, 5], sched: [[5, 8, 42, 1]],
      lines: ['往瘴澤渡，二十五兩，八個時辰。上船。', '二十五兩就是二十五兩，多一文我不收。', '霧大，晚兩個時辰到。船費不加。', '黑水的船不問你是誰，只問你上不上。', '這條船跟了我二十年，木頭比我還老。', '徐錢帛那些舢舨，十條有三條漏水。', '六點開船，四點收篙。過了明天請早。'],
      warm: ['明早霧大，坐下午那班，穩。', '你上船，我不點人頭。算你熟客。', '單錦雲說你夜裡沒亂走。好，上船。'] }),
    folk('hs2_inn', '船屋掌櫃', 'trader', 'f', 'mild', { n: '單錦雲', nofolk: 1, lodge: HS2.lodge, look: { head: 'bun', hair: '#2a2420', skin: 1, body: 'apron', cloth: '#4a5a5a' }, pos: [44, 32], bed: [38, 28], sleep: [23, 6], sched: [[6, 44, 32, 1]],
      lines: ['通鋪八兩，枕頭底下就是水聲。', '睡得著嗎？水聲聽慣了，比搖籃還穩。', '後門拴著樁，撐船回來的從後門進。', '誰半夜下水，水聲一變我就醒。', '夜裡別往鬼市那頭去，那邊的水不響。', '石嫂以前在我這兒幫工，後來嫁去奇肱了。', '房錢先付。被子曬過的，沒有蟲。'],
      warm: ['昨夜三更有人從後門下水，不是你吧？', '你睡的那張鋪靠水最近，聽得最清楚。', '劉泊岸那條船靠岸的水聲，我一聽就認得。'] }),
    folk('hs2_wine', '酒肆老闆', 'trader', 'm', 'frank', { n: '杜轍跡', nofolk: 1, shop: 'hs2_wine', look: { head: 'beard', hair: '#3a3028', skin: 2, body: 'apron', cloth: '#5a3a2a' }, pos: [52, 32], bed: [50, 29], sleep: [3, 11], sched: [[11, 52, 32, 1]],
      lines: ['魚乾配酒，黑水人的飯。坐！', '骰子在裡間，輸了別在我這兒哭。', '天星的跟盟裡的，在我這兒不許動手。', '押大押小都行，酒錢先付，這是我的規矩。', '巢長生欠我三個月酒帳，我押他還不起。', '尉遲渡岸只喝一碗，喝完就盯著門口。', '輸光的別賒。賒了，明天你就不來了。'],
      warm: ['第三張桌子的骰子灌了鉛，別坐那兒。', '來，這碗我請。贏了再還我。', '今晚有人輸急了，你早點走。'] }),
    folk('hs2_fish', '魚市的魚婆', 'trader', 'f', 'stingy', { n: '甄綺羅', nofolk: 1, shop: 'hs2_fish', look: { head: 'kerchief', hair: '#2a2420', skin: 1, body: 'apron', cloth: '#3e5a5a', hat: '#6a8a8a' }, pos: [65, 33], bed: [38, 51], sleep: [21, 4], sched: [[4, 65, 33, 1], [15, 42, 49, 1]],
      lines: ['墨鱗魚，天亮前撈的。你說新不新？', '黑珍珠？一顆，要就快，不要別摸。', '你釣的魚我也收。死了三天的拿回去。', '網又給陵魚咬了個洞，誰賠？你賠？', '鱔要晚上撈，下雨天最肯鑽網。', '鼓氣魚生吃會死人，煮了才是寶。懂嗎？', '徐錢帛的船錢又漲，他當我是盟裡的？'],
      warm: ['留了兩條大的在盆底，別說是我給的。', '西邊淺水道今晚有鱔，自己去撈。', '秦九珠來查帳，說我差二兩。我差過嗎？'] }),
    folk('hs2_gear', '船具鋪老闆', 'trader', 'm', 'frank', { n: '徐錢帛', nofolk: 1, shop: 'hs2_gear', boat: 1, look: { head: 'short', hair: '#5a5048', skin: 2, body: 'vest', cloth: '#5a4a36' }, pos: [76, 31], bed: [79, 28], sleep: [21, 6], sched: [[6, 76, 31, 1]],
      lines: ['舢舨租一天十兩，明早六點前還。', '買一條八十兩，取個名字，牠就是你的。', '阿漏今天心情不好，別租牠。', '燕子最快，二姐最穩，小黑誰都不讓碰。', '退潮的時候，西邊那條水道撐不過去。', '晚還一個時辰罵一句，晚一天我去找人。', '劉泊岸那條渡船，比他人還老。'],
      warm: ['燕子給你撐。別讓牠撞樁，牠怕疼。', '你還船從沒晚過。說好了，算你的。', '甄綺羅又嫌我船錢貴，你評評理。'] }),
    folk('hs2_herb', '擺藥攤的老婆婆', 'herb', 'f', 'mild', { n: '卓溪聲', nofolk: 1, shop: 'hs2_herb', look: { head: 'bun', hair: '#9a948a', skin: 1, body: 'dress', cloth: '#4a5a44' }, pos: [50, 49], bed: [43, 51], sleep: [20, 5], sched: [[6, 50, 49, 1], [18, 42, 50, 1]],
      lines: ['被船蛭咬了，先放血，再抹藥，別硬拔。', '船蛭怕鹽。下水前先抹鹽，先腳後腿。', '瘴艾六兩一把，先燻腿，再下灘。', '苦力的腿十個有八個被咬過，我都記著。', '結胸那丫頭的膏是涼的。涼不等於治。', '慢點走，讓我先看看你的腳踝。'],
      warm: ['你上回的傷口收得好，我記在本子上了。', '這包鹽拿著，下灘前抹，先腳後腿。', '巢長生的腿要是再爛，你替我罵他。'] }),
    folk('hs2_porter', '苦力頭', 'miner', 'm', 'hot', { n: '巢長生', nofolk: 1, side: 'hs', look: Object.assign({ head: 'band', hair: '#222', skin: 3, body: 'bare' }, BLACK), pos: [46, 59], bed: [44, 47], sleep: [21, 5], sched: [[5, 46, 59, 2], [19, 41, 49, 1]],
      lines: ['盟裡的貨，天亮前要上船。搬！', '缺人手。搬一趟八兩，不搬讓開。', '天星那幫人，眼睛老往我們泊位瞟。', '尉遲渡岸那張臉，一看就是算盤成精。', '肩膀磨破了就換一邊，別停。', '杜轍跡的酒帳？下個月，下個月。', '苦力也是人，工錢一文不能少。'],
      warm: ['你搬貨像樣。下回重的留給你，錢多。', '那年老五欠我的，早不想要了。', '自己人。在碼頭上有事報我名字。'] }),
    folk('hs2_star', '天星的管事', 'trader', 'm', 'alert', { n: '尉遲渡岸', nofolk: 1, side: 'star', look: { head: 'futou', hair: '#222', skin: 0, body: 'robe', cloth: '#3a5a9a', trim: '#f2d040' }, pos: [92, 38], bed: [95, 31], sleep: [22, 6], sched: [[6, 92, 38, 1], [19, 92, 32, 1]],
      lines: ['天星的貨，一箱一封條，封條上寫著。', '在黑水做買賣，規矩是人家定的。照規矩。', '盯著對面，比盯著帳本要緊。', '你是哪邊的？先說清楚，省得麻煩。', '巢長生嗓門大，貨倒是沒少過。', '杜家酒肆一碗就夠，喝多了嘴會鬆。', '這價是天星的價，不是我的價。'],
      warm: ['自己人，我透一句：下旬鹽價要落。', '我女兒在南邊。你去過南邊嗎？', '下回有天星的活，我先找你。'] }),
    folk('hs2_gate', '總壇的門房', 'drifter', 'm', 'alert', { n: '蕭阿拴', lvl: 9, per: 5, brave: 1, nofolk: 1, look: Object.assign({ head: 'kerchief', hair: '#111', skin: 2, body: 'tunic', build: 'stout' }, BLACK), pos: [86, 21], sched: [[0, 86, 21, 0]],
      lines: ['生人只到前廳。進門小聲。', '總壇裡不許動手。刀先收好。', '一單一認，錢貨兩清。記住了？', '馬小雀，站直。別擋人家的路。', '誰進去、誰出來，我都數著。'],
      warm: ['你進出幾回了，我不搜你了。', '馬小雀那小子要是惹你，跟我說。'] }),
    folk('hs2_thug', '黑水打手', 'drifter', 'm', 'hot', { n: '馬小雀', lvl: 9, per: 4, brave: 1, nofolk: 1, look: Object.assign({ head: 'kerchief', hair: '#111', skin: 3, body: 'tunic', build: 'stout' }, BLACK), pos: [89, 21], sched: [[0, 89, 21, 1]],
      lines: ['看什麼？再看……再看我就不客氣了。', '在黑水，惹事的人都沉在水底。真的。', '我十六了，刀砍過人的。……砍過木樁。', '蕭大哥說站這兒，我就站這兒。', '那條舢舨……不關我的事。'],
      warm: ['你別跟徐錢帛說，船是我弄沉的。', '下回火併我要站前頭。你別笑。'] }),
    folk('hs2_ghost', '鬼市的牙郎', 'trader', 'm', 'quiet', { n: '郎貨通', shop: 'hs2_ghost', fence: 1, nofolk: 1, look: { head: 'hood', hair: '#111', skin: 1, body: 'robe', cloth: '#1e2a24', trim: '#3a5a44' }, pos: [26, 16], bed: [31, 19], sleep: [3, 19], sched: [[19, 26, 16, 0]],
      lines: ['什麼貨都收，什麼貨都有。不問。', '燈不點亮，是規矩。價錢用手比。', '錢貨兩清，出了這條船，誰也不認識誰。', '你的臉我記不住。對我們都好。', '柳半燈定的價，我照收，不多不少。'],
      warm: ['這件不賣生人。你不算生人了。', '天亮前別走大棧橋，有人在等。'] }),
    folk('hs2_yu', '羽民國的客商', 'trader', 'm', 'quiet', { n: '宓驛路', shop: 'hs2_yu', hs2x: 'wing', nofolk: 1, look: { head: 'short', hair: '#e8e4f0', skin: 0, body: 'robe', cloth: '#d8d4e8', trim: '#ffffff' }, pos: [65, 47], bed: [75, 48], sleep: [20, 6], sched: [[6, 65, 47, 0]],
      lines: ['……羽。', '（他指了指背上的羽，又指了指攤子。）', '羽，換新。舊的，賣。', '風大。不飛。', '黑水，濕。羽，重。'],
      warm: ['（他從背上拔下一根細羽，給你看。）', '你，熟。坐。'] }),
    folk('hs2_jie', '結胸國的客商', 'herb', 'f', 'mild', { n: '湯薇', shop: 'hs2_jie', hs2x: 'chest', nofolk: 1, look: { head: 'bald', hair: '#aaa', skin: 2, body: 'robe', cloth: '#c8a878', build: 'stout' }, pos: [65, 51], bed: [77, 48], sleep: [19, 7], sched: [[7, 65, 51, 0]],
      lines: ['慢……慢慢……說。', '這膏……順氣。我們國……人人……都抹。', '胸口……鼓著。走快……就喘。', '藥……缺一味。海那邊……才有。', '卓大娘……說我的膏……只是涼。哼。'],
      warm: ['你……坐。我……喘完……再說。', '抹一點……試試。不收……錢。'] }),
    folk('hs2_guan', '貫胸國的客商', 'trader', 'm', 'frank', { n: '游關津', shop: 'hs2_guan', hs2x: 'hole', nofolk: 1, look: { head: 'turban', hair: '#222', skin: 3, body: 'vest', cloth: '#8a6a9a', hand: 'pole' }, pos: [69, 47], bed: [79, 48], sleep: [20, 6], sched: [[6, 69, 47, 0]],
      lines: ['看什麼？胸口有個洞，風一吹就涼，好得很。', '我們那兒的貴人出門，拿竿子穿胸抬著走。', '夏天我最涼快。冬天……冬天就別提了。', '這竿子撐船好使，兩頭包銅。', '風從前胸進，後背出，吹得我心裡空。'],
      warm: ['你站我前頭，風大，借你擋一擋。', '跟你說話，洞裡不灌風。怪了。'] })
  ];
})();
for (const d of HS2_NPCS) { DEF[d.id] = d; AFF_GIFT[d.id] = GIFT_JOB[d.job] || GIFT_JOB.drifter; }
// 船屋借宿：通鋪睡到天亮
{ const L0 = fzLodge; fzLodge = function (e) {
  if (e.def !== 'hs2_inn') return L0(e);
  const c = lodgeCost(HS2.lodge); if (P.gold < c) { log('銀兩不夠。', 'bad'); return false; }
  P.gold -= c; log(`你付了 ${c} 兩。船屋的通鋪貼著水，整夜聽著棧橋底下的水聲，你睡著了。`, 'sys'); sleepUntilMorning({ bunk: 1 }); return true;
}; }
// 價錢看你跟黑水盟的交情；幫天星做過活的那天，黑水的店貴一成（異國客商不管這些）
const hs2Mult = () => { const r = hsRep(); return (r >= 20 ? 0.85 : r >= 8 ? 0.92 : 1) * (hs2S().cold.hs === day() ? 1.1 : 1); };
PRICE_MULTS.push((e) => { const sh = shopOf(e); return sh && HS2_SHOPS[sh] && !/^hs2_(yu|jie|guan)$/.test(sh) && S ? hs2Mult() : 1; });
// 鬼市晚潮才開
{ const CT0 = canTrade; canTrade = function (e) { if (shopOf(e) === 'hs2_ghost' && !hs2GhostOpen()) return '「晚潮來了才開市。」'; return CT0(e); }; }

/* ---------- 頭上按鈕：租買舢舨（船具鋪）、兩家碼頭的活（苦力頭、天星管事） ---------- */
Object.assign(HB, { hs2_rent: ['hs2_ic_boat', '租船'], hs2_buy: ['hs2_ic_boat', '買船'], hs2_haul: ['hs2_ic_cargo', '搬貨'], hs2_watch: ['hs2_ic_eye', '盯對面'] });
const HS2_SIDE = { hs: { n: '黑水盟', who: 'hs2_porter', other: 'star', cargo: 0 }, star: { n: '天星', who: 'hs2_star', other: 'hs', cargo: 1 } };
function hs2JobWhy(side) {
  const s = hs2S(), d = day();
  if (s.cold[side] === d) return side === 'hs' ? '今天幫天星跑腿的是你吧？明天再說' : '盟裡的狗腿子？今天別來';
  if (s.done[side] === d) return '今天的活做完了，明天再來';
  if (s.job && s.job.d === d) return '手上那件活先做完';
  return '';
}
function hs2Take(e, side, k) {
  const why = hs2JobWhy(side); if (why) return `「${why}。」`;
  hs2S().job = { side, k, d: day() };
  const own = side === 'hs' ? '碼頭那幾堆封著水紋的貨' : '貨棧門口那幾箱貼星的貨', other = side === 'hs' ? '天星泊位上那幾箱貼星的貨' : '碼頭上黑水封的那幾堆貨';
  return k === 'haul' ? `「${own}，搬上船。撞上去就搬。」` : `「去${other}旁邊蹲著，看他們今天卸了什麼。別讓人看見。」`;
}
function hs2Rent(buy) {
  const s = hs2S(), b = hs2Boat(); if (b && (b.own || !buy)) return '「你不是已經有船了？」';
  const c = buy ? HS2.buy : HS2.rent; if (P.gold < c) return '銀兩不夠。';
  P.gold -= c; const end = (Math.floor((S.t - 360) / 1440) + 1) * 1440 + 360;
  s.boat = { own: buy ? 1 : 0, rent: buy ? 0 : end, x: b ? b.x : HS2_HOME[0], y: b ? b.y : HS2_HOME[1], ride: 0 }; hs2BoatSync(); UI.refresh();
  return buy ? `「這條船是你的了。拴在鋪子後面，撞上去就上船。」（−${c} 兩）` : `「拴在鋪子後面那條。明早六點前還來。」（−${c} 兩）`;
}
{ const to0 = talkOpts; talkOpts = function (e, sub, atk) {
  const o = to0(e, sub, atk), d = e.k === 'npc' && DEF[e.def]; if (sub || !d || e.st === 's' || d.map !== 'heishui') return o;
  const at = (() => { const i = o.findIndex(x => x.act === 'gift' || x.act === 'crime'); return i < 0 ? o.length : i; })();
  if (d.boat) { const b = hs2Boat(); if (!b) o.splice(at, 0, { act: 'hs2_rent', label: '租舢舨', extra: `${HS2.rent} 兩・到明早` }); if (!b || !b.own) o.splice(at, 0, { act: 'hs2_buy', label: '買舢舨', extra: `${HS2.buy} 兩` }); }
  if (d.side) { const w = hs2JobWhy(d.side); o.splice(at, 0, { act: 'hs2_haul', label: '搬貨', extra: w || `${HS2.haul.mins / 60} 小時・${HS2.haul.pay} 兩`, dis: !!w }, { act: 'hs2_watch', label: '盯對面', extra: w || `${HS2.watch.mins / 60} 小時・${HS2.watch.pay} 兩・對面會記恨`, dis: !!w }); }
  return o;
}; }
{ const ip0 = interactPanel; interactPanel = function (e, line) {
  ip0(e, line); const d = DEF[e.def]; if (!HEAD || HEAD.e !== e || !HEAD.on || !d || d.map !== 'heishui') return;
  if (d.boat) { HEAD.on.hs2_rent = function () { this.line = hs2Rent(0); }; HEAD.on.hs2_buy = function () { this.line = hs2Rent(1); }; }
  if (d.side) { HEAD.on.hs2_haul = function () { this.line = hs2Take(e, d.side, 'haul'); }; HEAD.on.hs2_watch = function () { this.line = hs2Take(e, d.side, 'watch'); }; }
}; }
// 撞上貨堆：搬自己這邊的、盯對面的
function hs2Cargo(x, y) {
  const s = hs2S(), j = s.job, v = OVAR[K(x, y)] || 0, owner = v ? 'star' : 'hs';
  if (!j || j.d !== day()) return UI.info('貨堆', owner === 'star' ? '一箱箱貼著金星封條的貨，天星的。' : '麻包上一道水紋封條，黑水盟的貨。');
  const want = j.k === 'haul' ? j.side : HS2_SIDE[j.side].other;
  if (owner !== want) return UI.info('貨堆', j.k === 'haul' ? '不是這邊的貨。' : '要盯的是對面的貨。');
  if (dangerNear()) return log('附近有敵人，沒辦法專心。', 'bad');
  const J = HS2[j.k];
  actRing(J.mins, j.k === 'haul' ? '搬貨' : '盯著卸貨', () => {
    if (!passTime(J.mins, { fat: j.k === 'haul' ? 6 : 2 })) return;
    hs2JobDone(j);
  });
}
function hs2JobDone(j) {
  const s = hs2S(), side = j.side, other = HS2_SIDE[side].other, J = HS2[j.k], rep = (f, n, why) => (f === 'hs' ? hsRepAdd(n, why) : facRep('star', n, why));
  s.job = null; s.done[side] = day(); P.gold += J.pay;
  if (j.k === 'haul') { log(`你扛了 1.5 小時的貨，肩膀磨破了皮。${DEF[HS2_SIDE[side].who].n}數了 ${J.pay} 兩給你。`, 'good'); rep(side, 1, '搬貨'); }
  else {
    const spot = hs2Force('spot') !== undefined ? hs2Force('spot') : rnd() < J.spot;
    log(`你蹲在纜繩堆後面看了 1 小時：${side === 'hs' ? '天星今天卸了三十箱生鐵、兩箱封好的藥。' : '黑水今天卸了二十包私鹽，還有一口沒封條的箱子。'}回去報了信，拿了 ${J.pay} 兩。`, 'good');
    rep(side, 2, '盯對面'); rep(other, spot ? -2 : -1, spot ? '被對面看見了' : '對面聽說了');
    if (spot) log(`${HS2_SIDE[other].n}的人看見你了，指著你罵了一聲。`, 'bad');
  }
  s.cold[other] = day();
  log(`今天${HS2_SIDE[other].n}的人對你冷著臉${other === 'hs' ? '（黑水的店貴一成）' : ''}。`, 'sys'); UI.refresh();
}

/* ---------- 黑水灘翻船殼 ---------- */
const HS2_BIG = [K(46, 72)];   // 沙洲上那條大沉船：只有舢舨到得了，好東西多、船蛭也多
function hs2Wreck(x, y) {
  const s = hs2S(), k = K(x, y);
  if (s.wreck[k] === day()) return UI.info('擱淺的舊船', '這條船你今天翻過了，艙底只剩爛泥。');
  if (hs2Tide() === 'high') return UI.info('擱淺的舊船', '潮水漫上來了，船殼泡在水裡，翻不了。等退潮。');
  if (dangerNear()) return log('附近有敵人，沒辦法專心。', 'bad');
  actRing(HS2.wreck.mins, '翻船殼', () => {
    if (!passTime(HS2.wreck.mins, { fat: 3 })) return;
    s.wreck[k] = day(); OVAR[k] = 1; const big = HS2_BIG.includes(k);
    const r = hs2Force('wreck') || (rnd() < (big ? 0.35 : 0.2) ? (rnd() < 0.5 ? 'crab' : 'leech') : 'loot');
    if (r === 'crab' || r === 'leech') {
      const m = r === 'crab' ? 'hs2_crab' : 'hs2_leech', e = spawnFoe(m, x, y + 1); placeNear(e, x, y + 1); e.hx = e.x; e.hy = e.y; alertFoe(e, false);
      log(r === 'crab' ? '你掀開一塊艙板，底下一窩蟹橫著湧了出來！' : '艙底的黑水一動，一條手臂粗的船蛭朝你彈了過來！', 'bad'); UI.stopAuto();
    }
    const T = big ? [['hs2_pearl', 30], ['gold', 30], ['hs2_rope', 20], ['rust_box', 20]] : [['old_boot', 25], ['hs2_rope', 25], ['gold', 25], ['rust_box', 13], ['hs2_pearl', 6], ['wood', 6]];
    let u = rnd() * T.reduce((a, b) => a + b[1], 0), id = T[0][0]; for (const [i, w] of T) { if ((u -= w) < 0) { id = i; break; } }
    if (id === 'gold') { const n = big ? ri(20, 40) : ri(3, 12); P.gold += n; log(`艙縫裡摳出一個爛錢袋，${n} 兩。`, 'good'); }
    else if (ITEMS[id]) { addItem(id, 1); log(`你從艙底翻出${ITEMS[id].n}。`, 'good'); }
    if (hs2Tide() === 'rise') log('水已經漫到船腳了，潮要來了。', 'bad');
    UI.refresh();
  });
}
Object.assign(ODEF[O.HS2_WRECK], { use(x, y) { hs2Wreck(x, y); }, hint(k, x, y) { const done = S.hs2 && S.hs2.wreck[k] === day(), hi = hs2Tide() === 'high'; return { how: '撞上去', act: '翻船殼', t: `${HS2.wreck.mins} 分`, st: done ? '今天翻過了' : hi ? '滿潮泡在水裡' : '', off: done || hi }; } });

/* ---------- 物件的用法 ---------- */
const hs2Hint = (act, st, off) => ({ how: '撞上去', act, t: '', st: st || '', off: !!off });
Object.assign(ODEF[O.HS2_FERRY], { use(x, y) { const s = ferryAt(x, y); if (s) (FERRY_STOPS[s].shut ? ferryMenu(s) : ferryUse(s)); }, hint(k, x, y) { const s = ferryAt(x, y); return s ? ferryHint(s) : null; } });
Object.assign(ODEF[O.HS2_TIDE], { use() { UI.info('潮牌', `木牌上刻著刻度，浮標的指針停在「${HS2_TIDE_N[hs2Tide()]}」。\n\n${hs2TideText()}`); }, hint() { return hs2Hint('看潮', HS2_TIDE_N[hs2Tide()]); } });
Object.assign(ODEF[O.HS2_GATE], { use() { UI.info('沒有招牌的大門', '黑漆的兩扇門，門楣上本該掛匾的地方空著。銅環擦得發亮。\n門房伸手一攔：「渡主不見客。」\n\n（總壇進不去。）'); }, hint() { return hs2Hint('敲門', '渡主不見客', true); } });
Object.assign(ODEF[O.HS2_CARGO], { use(x, y) { hs2Cargo(x, y); }, hint(k, x, y) { const j = S.hs2 && S.hs2.job; return j && j.d === day() ? hs2Hint(j.k === 'haul' ? '搬貨' : '盯著卸貨') : hs2Hint('看貨'); } });
const hs2StallUse = (who, t) => (x, y) => { const e = S.ents.find(q => q.def === who && !q.dead && q.st !== 's' && mdist(q, { x, y }) <= 3); if (e) UI.interact(e); else UI.info(ODEF[OB[K(x, y)]].n, t); };
Object.assign(ODEF[O.HS2_FSTALL], { use: hs2StallUse('hs2_fish', '木盆裡只剩一點腥水，魚婆收攤了。'), hint() { return hs2Hint('找魚婆'); } });
Object.assign(ODEF[O.HS2_HSTALL], { use: hs2StallUse('hs2_herb', '攤子用布蓋著，老婆婆不在。'), hint() { return hs2Hint('找擺攤的'); } });
Object.assign(ODEF[O.HS2_YSTALL], { use(x, y) { const who = ['hs2_yu', 'hs2_jie', 'hs2_guan'][OVAR[K(x, y)] || 0]; hs2StallUse(who, '攤主不在。')(x, y); }, hint() { return hs2Hint('找攤主'); } });
Object.assign(ODEF[O.HS2_HULK], { use(x, y) { if (!hs2GhostOpen()) return UI.info('鬼市的船艙', '艙口用黑布蓋著，掀開一角，裡頭堆滿了貨，沒有人。\n鬼市晚潮才開（20:00–02:00）。'); hs2StallUse('hs2_ghost', '牙郎不在。')(x, y); }, hint() { return hs2Hint('看貨', hs2GhostOpen() ? '' : '晚潮才開', !hs2GhostOpen()); } });
Object.assign(ODEF[O.HS2_FLAG], { use(x, y) { UI.info('泊位旗', OVAR[K(x, y)] ? '藍底金星，天星商會的泊位。旗桿底下站著一個夥計，眼睛盯著隔壁。' : '黑底一道白水紋，黑水盟的泊位。泊位上的苦力光著膀子，一面幹活一面往天星那邊看。'); }, hint() { return hs2Hint('看旗'); } });

/* ---------- 每步：潮、舢舨、鬼市去過、扒手、第一次來 ---------- */
function heishuiTick(o) {
  if (!S || S.over) return;
  const s = hs2S();
  for (const id in HS2_SHOPS) if (!S.shops[id]) { S.shops[id] = HS2_SHOPS[id].stock.map(([i, n]) => ({ id: i, n })); shopCash(id); }
  hs2TideApply(1); hs2BoatSync();
  if (P._away || (o && o.sleep)) return;
  if (!s.seen) { s.seen = 1; ferryCodex('c_hs2_city'); }
  const a = areaAt(P.x, P.y), an = a && a[0];
  if (an === '黑水渡鬼市' && hs2GhostOpen()) hsS().seen = 1;   // 去過鬼市（黑水盟的門路，evil_hs.js）
  // 扒手：白天在城裡人擠人的地方，一天最多一次
  const f = hs2Force('pick'), h = hour();
  if (an === '黑水渡' && h >= 7 && h < 20 && P.gold >= 20 && s.pick !== day() && (f !== undefined ? f : rnd() < HS2.pick.p)) {
    const n = ri(HS2.pick.lo, HS2.pick.hi); s.pick = day(); P.gold -= n; log(`人擠人的時候，腰上一輕——錢袋被劃了個口子，少了 ${n} 兩。人早鑽進棧橋底下不見了。`, 'bad');
  }
}
SHL_LORE.CODEX.c_hs2_city = { cat: '地理', title: '黑水渡', text: '黑水河口上的城，屋子全架在木樁上，屋與屋之間是水道。天下的貨都到得了這裡，也什麼都買得到。黑水盟說了算，規矩是「一單一認，錢貨兩清」。' };

/* ---------- 生成 ---------- */
function buildHeishui() {
  GR = new Uint16Array(MW * MH).fill(G.DEEP); OB = new Uint16Array(MW * MH); ROAD = new Uint8Array(MW * MH); ZN = new Int16Array(MW * MH).fill(-1); BIN = new Int16Array(MW * MH).fill(-1);
  const put = (x, y, o, v) => { if (!inb(x, y)) return; const k = K(x, y); OB[k] = o; if (v !== undefined) OVAR[k] = v; };
  const wide = (x, y, o, v, n) => { put(x, y, o, v); for (let i = 1; i < (n || 2); i++) put(x + i, y, O.WIDE); };
  const rect = (x0, y0, x1, y1, fn) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (inb(x, y)) fn(x, y); };
  const deck = (x0, y0, x1, y1, road) => rect(x0, y0, x1, y1, (x, y) => { GR[K(x, y)] = G.BOARD; if (road) ROAD[K(x, y)] = 1; });
  const sign = (x, y, t) => { put(x, y, O.SIGN); SIGNS[K(x, y)] = t; };
  const house = (x0, y0, x1, y1, gaps) => { rect(x0, y0, x1, y1, (x, y) => { GR[K(x, y)] = G.WOOD; put(x, y, x === x0 || x === x1 || y === y0 || y === y1 ? O.WALL_H : 0); }); for (const [x, y] of gaps) put(x, y, 0); };
  HS2_FLOOD.length = 0; HS2_SHOAL.length = 0;
  // 黑水灘：外圈是潮來就淹的泥灘、裡圈的泥地，幾個積水的窪
  rect(2, 52, 36, 79, (x, y) => {
    const e = ((x - 18) / 15) ** 2 + ((y - 66) / 12) ** 2 + (vnoise(x / 3, y / 3, 2531) - .5) * .5; if (e >= 1) return;
    const k = K(x, y); GR[k] = G.MUD; if (e > .62) HS2_FLOOD.push(k); else if (vnoise(x / 2.5, y / 2.5, 2532) > .74) GR[k] = G.SHALLOW;
  });
  rect(44, 70, 50, 75, (x, y) => { if (((x - 47) / 3.4) ** 2 + ((y - 72.5) / 2.4) ** 2 < 1) GR[K(x, y)] = G.MUD; });   // 沙洲（只有舢舨到得了）
  rect(30, 44, 35, 56, (x, y) => { const k = K(x, y); if (GR[k] === G.DEEP) { GR[k] = G.SHALLOW; HS2_SHOAL.push(k); } });   // 西邊的淺水道：乾潮露出來
  // 黑水西渡：下船的平台、船工的小屋；長棧橋往東進城
  deck(3, 36, 13, 44); house(8, 35, 13, 39, [[10, 39]]); deck(14, 40, 35, 41, 1);
  for (let y = 42; y <= 58; y++) { const k = K(24, y); GR[k] = G.BOARD; ROAD[k] = 1; if (y > 43) HS2_FLOOD.push(k); }   // 低棧橋往南下黑灘：滿潮泡水
  // 城：大街（東西）、南北街；四塊棧台（A 船屋與酒肆、B 魚市與船具鋪、C 苦力棚與藥攤、D 異國人的角落）
  deck(34, 39, 86, 42, 1); deck(58, 3, 60, 74, 1);
  deck(36, 28, 56, 38); deck(62, 28, 82, 38); deck(36, 43, 56, 55); deck(62, 43, 82, 56);
  house(37, 27, 47, 34, [[42, 34], [39, 27]]); house(49, 28, 55, 34, [[52, 34]]); house(72, 27, 80, 34, [[76, 34]]);
  house(37, 46, 45, 52, [[41, 46]]); house(73, 47, 80, 53, [[73, 50]]);
  // 碼頭：長長的泊岸、四根伸進水裡的短棧橋
  deck(34, 58, 82, 61, 1); for (const x of [40, 50, 66, 76]) deck(x, 62, x + 1, 66);
  // 天星水路碼頭：泊岸、貨棧；東渡的棧橋
  deck(86, 36, 100, 46); house(88, 29, 96, 35, [[92, 35]]); deck(100, 40, 109, 41, 1);
  // 黑水盟總壇：一座石島、一圈高牆、門口的棧橋
  rect(74, 4, 102, 20, (x, y) => { GR[K(x, y)] = G.STONE; }); deck(61, 21, 90, 23, 1);
  rect(76, 5, 100, 19, (x, y) => { if (x === 76 || x === 100 || y === 5 || y === 19) put(x, y, O.WALL_S); });
  rect(82, 8, 94, 14, (x, y) => { if (x === 82 || x === 94 || y === 8 || y === 14) put(x, y, O.WALL_S); }); put(88, 14, 0);
  for (const [x, y] of [[79, 8], [97, 8], [79, 16], [97, 16]]) put(x, y, O.TREE);
  wide(87, 19, O.HS2_GATE);
  // 鬼市：水道深處一片浮台，幾條掀了頂的舊船當攤子；一條沒點燈的暗棧橋
  deck(20, 12, 32, 20); deck(33, 20, 35, 20); deck(35, 20, 35, 24); deck(35, 24, 57, 24);
  for (const [x, v] of [[21, 0], [25, 1], [29, 0]]) wide(x, 13, O.HS2_HULK, v);
  for (const x of [23, 27, 31]) put(x, 13, O.HS2_GLAMP);
  wide(22, 18, O.HS2_HULK, 1); put(31, 19, O.MAT);
  // 西渡：渡船、拴船樁、牌子；船工的小屋
  wide(5, 45, O.HS2_FERRY, 0, 3); put(12, 37, O.BED); put(9, 37, O.BARREL); put(11, 37, O.NETRACK);
  sign(4, 37, '「黑水西渡」\n渡船：往瘴澤渡，約 8 小時，二十五兩。06:00–16:00 開船。\n往東：長棧橋進黑水渡（城）\n半路往南：低棧橋下黑水灘（滿潮泡水）');
  // A：船屋客棧（通鋪、掌櫃的床、桌凳；後門拴船樁）、酒肆（桌凳、酒罈）
  for (const x of [43, 44, 45, 46]) put(x, 28, O.MAT); put(38, 28, O.BED); put(41, 31, O.TABLE); put(40, 31, O.CHAIR); put(42, 31, O.CHAIR); put(46, 33, O.BARREL); put(38, 33, O.STOVE);
  put(51, 30, O.TABLE); put(53, 30, O.TABLE); put(51, 31, O.CHAIR); put(53, 31, O.CHAIR); put(54, 29, O.BARREL); put(54, 33, O.BARREL); put(50, 29, O.MAT);
  // B：魚市的攤子、船具鋪（架子、繩捆、老闆的床）
  for (const [x, y] of [[63, 30], [67, 30], [63, 35], [67, 35]]) wide(x, y, O.HS2_FSTALL);
  for (const x of [73, 74, 75]) put(x, 28, O.SHELF); put(79, 28, O.BED); put(79, 31, O.CRATE); put(79, 32, O.CRATE); put(73, 32, O.BARREL);
  // C：苦力棚（一排草蓆、苦力頭的床）、藥攤
  for (const x of [38, 39, 40]) put(x, 51, O.MAT); put(43, 51, O.MAT); put(44, 47, O.BED); put(38, 47, O.BARREL);
  wide(49, 47, O.HS2_HSTALL);
  // D：異國人的角落：三個攤子、客商的寓所
  wide(64, 46, O.HS2_YSTALL, 0); wide(64, 50, O.HS2_YSTALL, 1); wide(68, 46, O.HS2_YSTALL, 2);
  for (const x of [75, 77, 79]) put(x, 48, O.MAT); put(74, 52, O.BARREL); put(79, 52, O.CRATE);
  // 碼頭：船桅疊著船桅；貨堆、泊位旗
  for (const [x, y, v] of [[37, 64, 0], [43, 65, 1], [47, 63, 0], [53, 64, 1], [62, 65, 0], [69, 64, 1], [73, 66, 0], [79, 64, 1], [88, 48, 1], [96, 48, 0]]) wide(x, y, O.HS2_MAST, v);
  for (const x of [44, 45, 52]) put(x, 58, O.HS2_CARGO, 0); put(96, 45, O.HS2_CARGO, 0);
  for (const x of [88, 90]) put(x, 45, O.HS2_CARGO, 1); put(89, 30, O.CRATE); put(90, 30, O.CRATE); put(89, 31, O.CRATE); put(95, 31, O.BED); put(93, 33, O.TABLE);
  put(86, 45, O.HS2_FLAG, 1); put(99, 45, O.HS2_FLAG, 0); put(56, 58, O.HS2_FLAG, 0);
  // 三個還沒通的渡口
  wide(61, 73, O.HS2_FERRY, 1, 3); sign(60, 74, '「黑水南渡」\n往南山的水路。\n（船捆在樁上。）');
  wide(61, 4, O.HS2_FERRY, 1, 3); sign(60, 3, '「黑水北渡」\n往北山的水路。\n（船捆在樁上。）');
  wide(105, 42, O.HS2_FERRY, 1, 3); sign(109, 40, '「黑水東渡」\n往東山的水路。\n（船捆在樁上。）');
  // 黑水灘：擱淺的舊船、白骨、水賊的小船；沙洲上的大沉船
  for (const [x, y] of [[11, 61], [20, 61], [13, 68], [21, 73]]) wide(x, y, O.HS2_WRECK, S && S.hs2 && S.hs2.wreck[K(x, y)] === day() ? 1 : 0);
  wide(46, 72, O.HS2_WRECK, S && S.hs2 && S.hs2.wreck[K(46, 72)] === day() ? 1 : 0); wide(27, 72, O.HS2_SKIFF);
  for (const [x, y] of [[8, 64], [17, 63], [25, 66], [15, 75], [9, 70]]) if (GR[K(x, y)] === G.MUD && !OB[K(x, y)]) put(x, y, O.BONES);
  // 拴船樁：西渡、船屋後門、船具鋪後面、鬼市、黑灘、沙洲、碼頭、天星泊位、北街
  for (const [x, y] of [[12, 44], [3, 44], [39, 27], [82, 33], [20, 19], [24, 58], [44, 72], [40, 66], [76, 66], [100, 44], [58, 10], [56, 55]]) put(x, y, O.HS2_POST);
  // 燈、潮牌、路牌
  for (const [x, y] of [[36, 39], [44, 39], [52, 39], [64, 39], [72, 39], [80, 39], [38, 58], [48, 58], [64, 58], [74, 58], [87, 38], [99, 38], [4, 41], [14, 39], [61, 22], [84, 22], [57, 5]]) if (!OB[K(x, y)]) put(x, y, O.HS2_LAMP);
  put(56, 43, O.HS2_TIDE); put(57, 58, O.HS2_TIDE);
  sign(36, 38, '「黑水渡」\n北：船屋、酒肆　東北：魚市、船具鋪（租船）\n南：藥攤、碼頭　東南：異國人的角落\n東：天星水路碼頭　北街到底：黑水盟總壇\n—— 一單一認，錢貨兩清');
  sign(57, 25, '「往鬼市」\n往西的暗棧橋。晚潮才開。');
  // 棧台上零星的桶、木箱、晾網（四周八格都是空棧板才放，不會堵住一格寬的路）
  const D8 = [...DIRS, [1, 1], [1, -1], [-1, 1], [-1, -1]], deco = [O.BARREL, O.CRATE, O.NETRACK, O.BARREL];
  for (let y = 2; y < MH - 2; y++) for (let x = 2; x < MW - 2; x++) {
    const k = K(x, y); if (GR[k] !== G.BOARD || ROAD[k] || OB[k] || h2(x, y, 2535) > .035) continue;
    if (!D8.every(([dx, dy]) => { const n = K(x + dx, y + dy); return GR[n] === G.BOARD && !OB[n] && !ROAD[n]; })) continue;
    if (HS2_NPCS.some(d => [d.pos].concat(d.sched.map(s => [s[1], s[2]])).some(p => Math.abs(p[0] - x) <= 1 && Math.abs(p[1] - y) <= 1))) continue;
    put(x, y, deco[(h2(x, y, 2536) * 4) | 0]);
  }
  // 水裡零星的舊木樁
  for (let y = 1; y < MH - 1; y++) for (let x = 1; x < MW - 1; x++) { const k = K(x, y); if (GR[k] === G.DEEP && !OB[k] && h2(x, y, 2533) < .012 && DIRS.every(([dx, dy]) => GR[K(x + dx, y + dy)] === G.DEEP)) put(x, y, O.HS2_PILE, h2(x, y, 2534) < .5 ? 0 : 1); }
  // 窩、獸跡；人站的格子清空
  for (const l of HS2_LAIRS) { rect(l.x - 1, l.y - 1, l.x + 1, l.y + 1, (x, y) => { if (OB[K(x, y)] === O.BONES) OB[K(x, y)] = 0; }); if (l.tr) put(l.tr[0], l.tr[1], O.TRACK); }
  for (const d of HS2_NPCS) for (const p of [d.pos].concat(d.sched.map(s => [s[1], s[2]]))) { const k = K(p[0], p[1]); if (OB[k] && OB[k] !== O.MAT && OB[k] !== O.BED && !isWallObj(OB[k])) OB[k] = 0; }
  // 潮：記下底子，照現在的時辰淹或露（換圖時地表照這個樣子重畫）
  HS2_GR0 = GR.slice(); HS2_TK = null; CUR_MAP = 'heishui'; hs2TideApply(0);
  HS2_BAT = null; if (S) hs2BoatSync();
  placeNodes(HS2_ENTRY);
  LIGHTS.length = 0;
  for (let k = 0; k < MW * MH; k++) { const o = OB[k]; if (o && ODEF[o].l) LIGHTS.push({ x: k % MW, y: (k / MW) | 0, r: ODEF[o].l, o }); }
}

/* ---------- 渡口：西渡開船；南、北、東三個碼頭的水路還沒通 ---------- */
Object.assign(FERRY_STOPS, {
  hw: { map: 'heishui', n: '黑水西渡', place: '黑水渡', boat: [5, 45], arr: [6, 43], who: 'hs2_fw' },
  hs: { map: 'heishui', n: '黑水南渡', place: '黑水渡', boat: [61, 73], arr: [59, 72], shut: '往南山的水路還沒通。水面泛紅，船工都不肯去。' },
  hn: { map: 'heishui', n: '黑水北渡', place: '黑水渡', boat: [61, 4], arr: [59, 5], shut: '往北山的水路還沒通。那邊的水結著薄冰。' },
  he: { map: 'heishui', n: '黑水東渡', place: '黑水渡', boat: [105, 42], arr: [104, 40], shut: '往東山的水路還沒通。水邊的神牌倒了一地，沒人敢靠岸。' }
});
FERRY_LEGS['zz-hw'] = [25, 8];

MAPS.heishui = {
  out: 1, name: '黑水渡', region: 'haine', entry: HS2_ENTRY, wx: 'heishui', fog: 1.4,
  desc: '黑水河口上的城，屋子全架在木樁上，屋與屋之間是水道。船桅疊著船桅，什麼貨都到得了這裡。',
  dawn: '天亮了。棧橋上濕漉漉的，魚市那頭已經在吆喝，霧還貼著水面。',
  areas: HS2_AREAS, lairs: HS2_LAIRS, layout: HS2_LAYOUT, exits: [],
  marks: [['黑水西渡', 8, 34], ['總壇', 88, 3], ['鬼市', 26, 10], ['黑水灘', 18, 78], ['天星碼頭', 93, 48], ['南渡', 62, 76], ['北渡', 66, 2], ['東渡', 104, 38]],
  spec: ['hs2_inkfish', 'hs2_clam', 'hs2_pearl', 'hs2_rope', 'hs2_feather', 'hs2_pole', 'hs2_balm', 'hs2_dried'],
  ground: heishuiGround, fx: heishuiFx, tick: heishuiTick, build: buildHeishui,
  gkey: () => (HS2_FLOOD.length && GR[HS2_FLOOD[0]] === G.SHALLOW ? 'h' : HS2_SHOAL.length && GR[HS2_SHOAL[0]] === G.MUD ? 'l' : 'm'),   // 地表照潮分開快取（render.js renderGround，7L）
  init() { hs2S(); for (const d of HS2_NPCS) { const e = mkNpc(d); S.ents.push(e); refreshBag(e); } heishuiTick({ sleep: 1 }); beastInit(); }
};

/* ---------- 說明頁「黑水渡」 ---------- */
HELP_CAT['黑水渡'] = 2;
HELP_LEAD['黑水渡'] = '黑水河口上架在木樁上的城：從瘴澤渡搭渡船來。租舢舨走水路、看潮翻船殼、兩家碼頭找活、晚潮逛鬼市。';
{ const HP0 = helpPages; helpPages = function () {
  const p = HP0(); p.push(['黑水渡', kv([
    ['怎麼去', `瘴澤南邊的瘴澤渡搭渡船，約 ${FERRY_LEGS['zz-hw'][1]} 小時、${FERRY_LEGS['zz-hw'][0]} 兩，到黑水西渡；${FERRY_CFG.hours[0]}–${FERRY_CFG.hours[1]} 點開船，颶風、紅霧潮不開。路上偶爾起霧（多 2 小時）或撞上水裡的東西`],
    ['城', `屋子架在木樁上。船屋客棧借宿 ${HS2.lodge} 兩；酒肆賣魚乾；魚市賣墨鱗魚、黑水蚌、偶爾一顆黑珍珠，也收你釣的魚；船具鋪賣船繩、蓑衣；藥攤。這裡沒有官府，黑水盟說了算`],
    ['舢舨', `船具鋪租一天 ${HS2.rent} 兩（到明早六點）、買一條 ${HS2.buy} 兩。撞上去上船，在水上撐；要靠到有拴船樁的地方才上得了岸。帶著貫胸長竿撐船快一倍`],
    ['潮', '滿潮 08–12、20–24：低棧橋與黑灘外圈泡水（涉水慢），船殼翻不了。乾潮 02–06、14–18：西邊那條淺水道露出來，船撐不過。抬頭的「潮」標籤、碼頭的潮牌看得到'],
    ['鬼市', '西北水道深處，走暗棧橋或撐船。晚潮才開（20:00–02:00），什麼都收（收贓）、也什麼都賣。黑水聲望 8 以上九二折、20 以上八五折'],
    ['兩家碼頭', '碼頭的苦力頭（黑水盟）、天星的管事各有活：搬貨、盯對面。一邊一天一件；幫了一邊，另一邊當天冷臉（不給活，幫天星那天黑水的店貴一成）'],
    ['黑水灘', `低棧橋往南。擱淺的舊船撞上去翻（${HS2.wreck.mins} 分），有船繩、錢、偶爾黑珍珠，也會翻出蟹群、船蛭；滿潮翻不了。泥裡挖得到黑水蚌。陵魚在灘上，夜裡有水賊`],
    ['敵人', '陵魚（人面魚身，撲咬見血）、水賊（夜裡上灘）、蟹群（硬殼）、船蛭（吸血、帶毒）。水底下有很大的影子，船工說是巴蛇'],
    ['特產', '墨鱗魚、黑水蚌、黑珍珠、船繩、羽民羽飾、貫胸長竿、結胸順氣膏、黑水魚乾']])]);
  return p;
}; }
// 鬼市什麼都收：贓物照黑攤的價，其他東西八折收（buysMult 在 trade.js；fence 的店原本只收贓、私貨）
{ const BM0 = buysMult; buysMult = function (sh, it) { const m = BM0(sh, it); if (sh !== 'hs2_ghost' || m || !ITEMS[it.id] || ITEMS[it.id].t === 'quest' || ITEMS[it.id].t === 'gold') return m; return 0.8; }; }
