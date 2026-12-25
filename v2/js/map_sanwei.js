'use strict';
/* V2-TF 崑崙丘・三危與鴉衛祖地（圖 sanwei，大區 kunlun）：崑崙丘「三危遠望」往北一條鳥道，約六小時。崑崙丘最高處三座針一樣的尖峰，紅霧在腳下翻。
 * 地點：上山的鳥道（窄、陡、之字形，石堆上插黑羽）、三危鴉樁（枯樹上的樹屋，鴉衛的門面）、石屋坪（採蜜人的石屋、雪茶寮）、雪茶坡、
 *   三危峰（西峰、中峰、東峰；中峰與東峰的岩棚跟南邊隔著一道深谷：中間吊橋、東頭石樑）、三青鳥巢（中峰山腰）、望霧崖（東南崖邊，看整片紅霧）、
 *   鴉衛祖地（西峰腳下的岩縫後面：鴉舍、卷宗洞、祖師石室、寮房、觀霧台）。南、東是紅雲海，北、西是崖。聚落沒有律法（沒有 town 欄）。
 * 勢力：鴉衛（crow）的總壇。生人只到鴉樁；答得出暗號（或鴉衛聲望 8）＝客：岩縫開了，進祖地喝茶、借宿、查卷宗、接異象調查；
 *   三件調查做完受腰牌（或聲望 20）＝自己人：養鴉、密寫藥水、鴉羽斗篷；聲望 30 的自己人：鴉首傳〈鴉群〉。對頭：拜裂教、飲霧宗（查他們）、黑水盟（同行）；跟破曉合作。
 * 招牌：情報——卷宗（拿傳聞或聲望換：首領的弱點＝打他傷害 +25%、暗路、異獸今天在哪）、放鴉（看一張圖今天的天候與大事、遠端回報）、
 *   異象調查（三件，崑崙丘與三危兩頭跑；第三件的答案不是表面那樣）；三青鳥（供食隔天留東西；亂拾巢邊的青羽被趕下山兩天）；大風（吊橋過不去）。
 * 存檔 S.sw3 = { pass 答對暗號的日子, fail 答錯的日子, badge 受腰牌的日子, inv [三件的狀態 0 沒接 1 在查 2 結了], f {a1 a2 b1 b2 c1 c2 線索}, raven 領過鴉, rvBack 鴉回來的時刻,
 *   offer 供食的日子, ban 被趕下山到何時, weak {敵人代號: 1}, night 守樁謝過的那一夜, hunt 交皮的日子, aoD 披蓑獸換地方的那天 }。
 * 測試鉤：window.SW3_GALE（true／false＝大風）、window.SW3_GIFT（數字＝三青鳥回禮那一擲）。 */
const SW3 = { hours: 6, lodge: 4, guest: 8, own: 20, top: 30, fileRep: [3, 2], weak: 1.25, raven: 360, rvFee: 30, ban: 2880, rep: [3, 3, 4], hunt: 3 };
const SW3_ENTRY = [20, 78];
const sw3S = () => { if (!S.sw3) S.sw3 = {}; return Object.assign(S.sw3, Object.assign({ pass: 0, fail: -1, badge: 0, inv: [0, 0, 0], f: {}, raven: 0, rvBack: 0, offer: -1, ban: 0, weak: {}, night: -1, hunt: -9, aoD: -1 }, S.sw3)); };
const sw3Pass = () => !!(S && S.sw3 && S.sw3.pass) || repOf('crow') >= SW3.guest;
const sw3Mine = () => !!(S && S.sw3 && S.sw3.badge) || repOf('crow') >= SW3.own;
const sw3Top = () => sw3Mine() && repOf('crow') >= SW3.top;
const sw3Tier = () => (sw3Mine() ? 2 : sw3Pass() ? 1 : 0);
const SW3_TIER = ['生人', '客', '自己人'];

/* ---------- 物品：特產五樣、吃的、本地裝備、鴉、事 ---------- */
Object.assign(SHL_DATA.ITEMS, {
  sw3_feather: { name: '黑羽', g: '羽', reg: 'sw3', wt: 0, stack: 40, type: 'goods', desc: '三危的鴉換下來的翅羽，黑裡透紫。' },
  sw3_ink: { name: '密寫藥水', g: '水', reg: 'sw3', wt: 0, stack: 10, type: 'tool', desc: '鴉衛的密寫藥水，寫上去看不見字。' },
  sw3_tea: { name: '三危雪茶', g: '茶', reg: 'sw3', wt: 0, stack: 10, type: 'potion', desc: '雪線上的茶，葉背有白絨。' },
  sw3_whistle: { name: '鷹骨哨', g: '哨', reg: 'sw3', wt: 0, stack: 5, type: 'tool', desc: '鷹的腿骨鑽的哨。' },
  sw3_honey: { name: '崖蜜', g: '蜜', reg: 'sw3', wt: 1, stack: 10, type: 'food', desc: '崖縫裡野蜂的蜜，黑褐，香得發苦。' },
  sw3_cake: { name: '崖蜜糕', g: '糕', reg: 'sw3', wt: 0, stack: 10, type: 'food', desc: '炒麵拌崖蜜壓成的糕。' },
  sw3_pelt: { name: '雪豹皮', g: '皮', reg: 'sw3', wt: 2, stack: 5, type: 'mat', desc: '灰白帶黑環的皮，毛又厚又軟。' }
});
const sw3It = (id, o) => Object.assign({ desc: SHL_DATA.ITEMS[id] ? SHL_DATA.ITEMS[id].desc : '' }, o);
Object.assign(ITEMS, {
  sw3_feather: sw3It('sw3_feather', { n: '黑羽', t: 'goods', v: 6, w: 0, ic: 'sw3_feather', desc: '三危的鴉換下來的翅羽，黑裡透紫。鴉樁的石堆上插的就是這個。' }),
  sw3_ink: sw3It('sw3_ink', { n: '密寫藥水', t: 'tool', v: 30, w: 0, ic: 'sw3_ink', desc: '鴉衛的密寫藥水，寫上去看不見字，烤一烤才顯。放鴉送信要用一瓶。' }),
  sw3_tea: sw3It('sw3_tea', { n: '三危雪茶', t: 'potion', v: 8, w: 0, heal: 4, fat: -15, cold: -12, ic: 'sw3_tea', desc: '雪線上的茶，葉背有白絨，雪水三沸才出味。疲累 −15，暖身子。' }),
  sw3_whistle: sw3It('sw3_whistle', { n: '鷹骨哨', t: 'tool', v: 20, w: 0, ic: 'sw3_whistle', desc: '鷹的腿骨鑽的哨，吹起來尖得刺耳。放出去的鴉聽見就回來（哨子會裂，用一次）。' }),
  sw3_honey: sw3It('sw3_honey', { n: '崖蜜', t: 'food', v: 10, w: 1, sat: 15, heal: 8, ic: 'sw3_honey', desc: '崖縫裡野蜂的蜜，黑褐，香得發苦。三青鳥也愛吃。' }),
  sw3_cake: sw3It('sw3_cake', { n: '崖蜜糕', t: 'food', v: 5, w: 0, sat: 30, ic: 'sw3_cake', desc: '炒麵拌崖蜜壓成的糕，耐放，上山的人揣在懷裡。' }),
  sw3_pelt: sw3It('sw3_pelt', { n: '雪豹皮', t: 'material', v: 25, w: 2, ic: 'sw3_pelt', desc: '灰白帶黑環的皮，毛又厚又軟。獵戶收。' }),
  sw3_cloak: { n: '鴉羽斗篷', t: 'armor', v: 80, w: 2, slot: 'chest', armor: 2, ac: 'light', warm: 1, ic: 'sw3_cloak', desc: '黑麻布上一層一層綴著黑羽，擋風、擋雪。鴉衛自己人才穿。禦寒 1。' },
  sw3_raven: { n: '馴鴉', t: 'tool', v: 0, w: 0, ic: 'sw3_raven', desc: '祖地養的鴉，認得你的臉。放出去：看一張圖今天的天候與大事，或腿上綁信送回祖地。' },
  sw3_badge: { n: '鴉衛腰牌', t: 'quest', v: 0, w: 0, ic: 'sw3_badge', desc: '舊木牌，刻一隻閉著一隻眼的鴉。鴉衛自己人的身分。' },
  sw3_vial: { n: '霧丹空瓶', t: 'quest', v: 0, w: 0, ic: 'sw3_vial', desc: '望霧崖邊撿的小瓷瓶，瓶底黏著一點紅渣，聞起來像鐵鏽。' },
  sw3_token: { n: '裂紋木牌', t: 'quest', v: 0, w: 0, ic: 'sw3_token', desc: '拜裂教朝聖客身上的木牌，刻滿裂紋，綁著一撮紅布。' }
});
const SW3_SPEC = ['sw3_feather', 'sw3_ink', 'sw3_tea', 'sw3_whistle', 'sw3_honey'];

/* ---------- 敵人：鴟、披蓑獸、雪豹、拜裂教朝聖客（欽原借崑崙丘的） ---------- */
Object.assign(SHL_DATA.ENEMIES, {
  sw3_chi: { name: '鴟', g: '鴟', lv: 62, hp: 70, dmg: [9, 13], heavy: [18, 24], spd: 15, armor: 2, beast: true, pat: ['atk', 'charge', 'atk', 'bleed'], verbs: { heavy: '三個身子一齊撲下來' }, skin: [0, 0], meat: [0, 0], extra: 'sw3_feather' },
  sw3_ao: { name: '披蓑獸', g: '蓑', lv: 80, hp: 170, dmg: [13, 17], heavy: [28, 36], spd: 9, armor: 6, beast: true, rare: true, pat: ['atk', 'charge', 'guard', 'atk', 'bleed'], verbs: { heavy: '低頭四角一頂' }, skin: [2, 3], meat: [2, 4] },
  sw3_bao: { name: '雪豹', g: '豹', lv: 64, hp: 78, dmg: [10, 14], heavy: [20, 26], spd: 16, armor: 2, beast: true, pat: ['atk', 'atk', 'charge', 'bleed'], verbs: { heavy: '從岩上撲下來' }, skin: [0, 0], meat: [1, 2], extra: 'sw3_pelt' },
  sw3_pil: { name: '拜裂教朝聖客', g: '裂', lv: 58, hp: 80, dmg: [9, 13], heavy: [18, 24], spd: 10, armor: 3, pat: ['atk', 'corrupt', 'atk', 'guard'], silver: [3, 8] }
});
THREAT.sw3_chi = ['（三個身子，一個頭，一齊轉過來看你）'];
THREAT.sw3_ao = ['（一身白毛像披著蓑衣，四隻角低下來）'];
THREAT.sw3_bao = ['（岩上一條灰影，尾巴拖得老長）'];
THREAT.sw3_pil = ['鴉樁是假神的眼睛，拆了它！', '裂口在上面等你——別擋路。'];
Object.assign(FOE_SPR, { sw3_chi: { sw3: 'chi' }, sw3_ao: { sw3: 'ao' }, sw3_bao: { sw3: 'bao' },
  sw3_pil: { head: 'hood', hat: '#6a2a2a', hair: '#2a2420', skin: 2, body: 'robe', cloth: '#5a2424', trim: '#c8282e', pants: '#3a2a24', hand: 'staff', back: 'bundle', paint: '#c8282e' } });
Object.assign(SHL_LORE.CODEX, {
  c_sw3_chi: { cat: '異獸', title: '鴟', text: '「有鳥焉，一首而三身……其名曰鴟。」三危的岩棚上築巢，三個身子輪流睡，總有一個醒著。鴉衛說牠是天生的哨兵。' },
  c_sw3_ao: { cat: '異獸', title: '披蓑獸', text: '「有獸焉，其狀如牛，白身四角，其毫如披蓑，是食人。」書上那個名字山民念不順，就叫牠披蓑獸。在三危山上遊走，一天換一個地方。鴉衛的卷宗洞記得牠今天在哪。' },
  c_sw3_qing: { cat: '異獸', title: '三青鳥', text: '「三青鳥居之。」替西王母取食的鳥，大、青，在三危中峰的山腰築巢。供牠像樣的吃食，隔天會留下東西；拾牠巢邊的羽毛，三隻一齊把你趕下山。' },
  c_sw3_crow: { cat: '勢力', title: '鴉衛祖地', text: '鴉衛自稱三青鳥使者之後。總壇藏在三危西峰腳下的岩縫後面，上百隻鴉、一洞的竹筒卷宗。他們不掛旗、不掛匾，人死了不立名字。' }
});
KILL_HOOKS.push((e) => {
  if (!e || e.k !== 'mon' || mapId() !== 'sanwei') return;
  if (e.mon === 'sw3_chi') loreAdd('c_sw3_chi', '獵殺'); if (e.mon === 'sw3_ao') loreAdd('c_sw3_ao', '獵殺');
  if (e.mon !== 'sw3_pil') return;
  const s = sw3S();
  if (s.inv[1] === 1 && !s.f.b1) { s.f.b1 = 1; addItem('sw3_token', 1); log('朝聖客懷裡掉出一塊刻滿裂紋的木牌。鴉首要的就是這個。', 'good'); }
  const nt = Math.floor((S.t - 720) / 1440);
  if (nightOut() && s.night !== nt && Math.abs(P.x - SW3_POSTXY[0]) + Math.abs(P.y - SW3_POSTXY[1]) <= 14) { s.night = nt; facRep('crow', 1, '夜裡守了鴉樁'); const w = S.ents.find(x => x.def === 'sw3_post' && !x.dead); if (w) say(w, '多謝。樹上那個窗，今晚還亮著。'); }
});

/* ---------- 地形：紅雲海、深谷、針峰（形狀在 art_sanwei.js） ---------- */
const sw3RidgeL = (y) => 15 + Math.round(Math.sin(y / 3)), sw3RidgeR = (y) => 27 + Math.round(Math.sin(y / 4 + 2));
const sw3SeaY = (x) => 67 + Math.round(1.5 * Math.sin(x / 6) + Math.sin(x / 2.7 + 1));
const sw3SeaX = (y) => 105 + Math.round(Math.sin(y / 5));
const SW3_BRIDGE = [59, 60], SW3_BEAM = [96, 97], SW3_GAP = [28, 31];
function sw3Sea(x, y) { if (x >= sw3SeaX(y)) return true; if (y < sw3SeaY(x)) return false; return !(y >= 60 && x >= sw3RidgeL(y) && x <= sw3RidgeR(y)); }
function sw3Chasm(x, y) {
  if (SW3_BRIDGE.includes(x) || SW3_BEAM.includes(x)) { if (y >= SW3_GAP[0] && y <= SW3_GAP[1]) return false; }
  return (y >= SW3_GAP[0] && y <= SW3_GAP[1] && x >= 45) || ((x === 45 || x === 46) && y >= 2 && y <= SW3_GAP[1]);
}
const sw3OnBridge = (x, y) => SW3_BRIDGE.includes(x) && y >= SW3_GAP[0] && y <= SW3_GAP[1];

/* ---------- 地點、天候、窩、採集 ---------- */
const SW3_AREAS = [
  ['鴉衛祖地', 15, 16, 12, 14, { nocamp: '鴉衛的地方，不給外人露宿。寮房有鋪。' }],
  ['三危鴉樁', 27, 44, 4, 5],
  ['石屋坪', 39, 53, 11, 5, { nocamp: '石屋前頭不讓人露宿。採蜜的石老漢有鋪。' }],
  ['上山的鳥道', 21, 68, 8, 11],
  ['三青鳥巢', 60, 24, 10, 4, { nocamp: '在三青鳥的巢底下睡覺？牠們不會讓你睡到天亮。' }],
  ['望霧崖', 96, 62, 9, 5],
  ['雪茶坡', 54, 61, 6, 4],
  ['三危峰', 66, 14, 36, 13],
  ['三危山', 56, 40, 56, 40, { wood: '少' }]
];
Object.assign(AREA_ID, { 鴉衛祖地: 'sw3_zu', 三危鴉樁: 'sw3_post', 石屋坪: 'sw3_cun', 上山的鳥道: 'sw3_road', 三青鳥巢: 'sw3_nest', 望霧崖: 'sw3_cliff', 雪茶坡: 'sw3_tea', 三危峰: 'sw3_peak', 三危山: 'sanwei' });
Object.assign(SHL_DATA.WILDS, {
  sanwei: { risk: '極高', wood: '少', scene: '灰白的岩、薄雪、矮松，腳下是翻動的紅霧。', points: [], wxOverride: { from: ['fog', 'heavyfog', 'overcast', 'rain', 'downpour'], to: 'clear', p: 0.55 } },   // 在霧的上面：天很藍
  sw3_zu: { risk: '低', wood: '少', points: [] }, sw3_post: { risk: '中', wood: '少', points: [] }, sw3_cun: { risk: '低', wood: '少', points: [] }, sw3_road: { risk: '高', wood: '少', points: [] },
  sw3_nest: { risk: '中', wood: '少', points: [] }, sw3_cliff: { risk: '高', wood: '少', points: [] }, sw3_tea: { risk: '中', wood: '少', points: [] }, sw3_peak: { risk: '極高', wood: '少', points: [] }
});
const SW3_AO = [[52, 44], [80, 48], [100, 36]];   // 披蓑獸一天換一個地方
const sw3AoAt = (d) => SW3_AO[strH('sw3ao' + (d === undefined ? day() : d)) % SW3_AO.length];
const SW3_LAIRS = [
  { x: 84, y: 26, m: 'sw3_chi', max: 2, label: '鴟', rad: 4, tr: [87, 26] },
  { x: 72, y: 25, m: 'sw3_chi', max: 1, label: '鴟', rad: 3 },
  { x: 90, y: 42, m: 'sw3_bao', max: 2, label: '雪豹爪印', rad: 4, tr: [91, 44] },
  { x: 68, y: 61, m: 'sw3_bao', max: 1, label: '雪豹爪印', rad: 4, tr: [69, 59] },
  { get x() { return sw3AoAt()[0]; }, get y() { return sw3AoAt()[1]; }, m: 'sw3_ao', max: 1, label: '披蓑獸', rad: 3 },
  { x: 99, y: 22, m: 'kl_qinyuan', max: 1, label: '欽原', rad: 3 },
  { x: 21, y: 52, m: 'sw3_pil', max: 2, label: '朝聖客', rad: 3, night: 1 }
];
Object.assign(GN, { [O.GN_SW3_TEA]: { item: 'sw3_tea', kind: 'herb', many: 1 }, [O.GN_SW3_HONEY]: { item: 'sw3_honey', kind: 'herb' } });
const SW3_LAYOUT = { 鴉衛祖地: [], 三危鴉樁: [], 石屋坪: [], 上山的鳥道: [], 三青鳥巢: [], 望霧崖: [[O.GN_SW3_HONEY, 2]], 雪茶坡: [[O.GN_SW3_TEA, 3]], 三危峰: [], 三危山: [[O.GN_SW3_HONEY, 1], [O.GN_SW3_TEA, 1]] };

/* ---------- 建築：採蜜人的石屋、雪茶寮；祖地的鴉舍、卷宗洞、祖師石室、寮房（青黑的石牆，牆在 art_sanwei.js 換色；不掛招牌） ---------- */
const SW3_B = (id, n, x, y, w, h, door, wins) => ({ id, n, map: 'sanwei', x, y, w, h, wall: O.WALL_S, floor: G.SW3_FLOOR, doors: [[door[0], door[1], {}]], wins });
const SW3_BLD = [
  SW3_B('sw3_hut', '石家石屋', 30, 49, 9, 6, [34, 54], [[32, 54], [36, 54]]),
  SW3_B('sw3_teah', '雪茶寮', 41, 50, 7, 5, [44, 54], [[42, 54]]),
  SW3_B('sw3_roost', '鴉舍', 5, 4, 9, 6, [9, 9], [[7, 9], [11, 9]]),
  SW3_B('sw3_arch', '卷宗洞', 16, 4, 10, 6, [20, 9], []),
  SW3_B('sw3_cell', '祖師石室', 5, 14, 8, 6, [9, 19], [[7, 19]]),
  SW3_B('sw3_dorm', '寮房', 16, 23, 10, 6, [20, 23], [[18, 23], [23, 23]])
];
for (const b of SW3_BLD) { BIDX[b.id] = BLD.length; BLD.push(b); }
Object.assign(BUSE, { sw3_hut: ['蜜', '崖蜜、借宿'], sw3_teah: ['茶', '三危雪茶'], sw3_roost: ['鴉', '鷹骨哨、黑羽；自己人：密寫藥水、斗篷、領鴉'], sw3_arch: ['卷', '查卷宗'], sw3_dorm: ['茶', '雪茶、借宿'] });
Object.assign(BUSE_COL, { 蜜: '#e8a838', 鴉: '#9a8ab8', 卷: '#c8a868' });

/* ---------- 店 ---------- */
const SW3_SHOPS = {
  sw3_honeyshop: { n: '石家石屋', stock: [['sw3_honey', 4, 10], ['sw3_cake', 6, 5], ['sw3_tea', 2, 8], ['bread', 3, 3]] },
  sw3_teashop: { n: '雪茶寮', stock: [['sw3_tea', 6, 8], ['sw3_cake', 3, 5]] },
  sw3_crowshop: { n: '鴉舍', stock: [['sw3_whistle', 3, 20], ['sw3_feather', 10, 6], ['sw3_ink', 4, 30], ['sw3_cloak', 1, 80]] },
  sw3_mess: { n: '寮房', stock: [['sw3_tea', 4, 8], ['sw3_cake', 4, 5], ['kl_ration', 3, 6]] }
};
for (const id in SW3_SHOPS) { const s = SW3_SHOPS[id]; s.stock = s.stock.filter(r => ITEMS[r[0]]); SHOPS[id] = s; SHOP_CASH[id] = id === 'sw3_crowshop' ? 200 : 60; }
// 鴉舍的貨：密寫藥水、斗篷只給自己人
const SW3_OWN_ONLY = ['sw3_ink', 'sw3_cloak'];
{ const B0 = buy; buy = function (e, i, n) {
  const s = shopOf(e) === 'sw3_crowshop' && S.shops.sw3_crowshop && S.shops.sw3_crowshop[i];
  if (s && SW3_OWN_ONLY.includes(s.id) && !sw3Mine()) return '「這是給自己人的。受了腰牌再來。」';
  return B0(e, i, n);
}; }

/* ---------- 人：鴉衛六個（祖地五個、鴉樁一個）、石屋坪三個、獵戶 ---------- */
const SW3_BLACK = '#1e1c24', SW3_PURPLE = '#4a3a5e';
const SW3_POSTXY = [27, 44];
const SW3_NPCS = (function () {
  const P_ = (id, n, role, job, temper, lvl, o) => Object.assign({ id, n, role, job, temper, lvl, per: 5, map: 'sanwei', lookAsIs: 1 }, o);
  const crow = (o) => Object.assign({ body: 'cloak', cloth: SW3_BLACK, trim: SW3_PURPLE, pants: '#2a2630', arm: 'sw3feather' }, o);   // 鴉衛：黑斗篷、暗紫邊、臂上一束黑羽
  return [
    P_('sw3_head', '鴉首・闕羽', '鴉衛之首', 'drifter', 'quiet', 14, { look: crow({ head: 'hood', hat: '#24202c', hair: '#c8c4c0', skin: 1, build: 'tall', hand: 'staff', patch: 1, beardStyle: 'long', wrinkle: 1, arm: 'sw3crow' }),
      pos: [9, 17], bed: [11, 15], sleep: [22, 5], sched: [[5, 9, 17, 1], [8, 8, 27, 1], [11, 9, 17, 1], [16, 10, 12, 2], [19, 9, 17, 1]], brave: 1,
      warm: ['這回我說全：……我不知道。這也是一則消息。', '你帶來的消息，鴉都愛聽。', '卷宗洞裡有你一個竹筒了。不寫名字。'],
      lines: ['烏鴉不說謊，只是不說全。', '天裂那天，三青鳥一夜沒落地。我們從那天起記到今天。', '黑水盟賣消息，我們查消息。不是一回事。', '鴉落在誰家屋頂，誰家就有事。我們只是先到。', '小鴉說了我眼睛的事？讓他說。說錯了，才有人來問。', '你問的那件，我知道一半。另一半，你拿什麼換？', '青蕪記得每一句話。在她面前，少說。', '霧宮的事查了二十年。查到的，都在這隻眼睛裡。'] }),
    P_('sw3_clerk', '司簡・青蕪', '管卷宗的', 'scholar', 'alert', 8, { look: crow({ head: 'bun', hair: '#2a2228', skin: 0, build: 'thin', hand: 'book', hairpin: '#8a7ab0' }),
      pos: [20, 7], bed: [24, 8], sleep: [23, 6], sched: [[6, 20, 7, 1]],
      warm: ['你說過的話，我替你留了一筒。沒貼紅籤。', '我記得太多了。哪天你忘了什麼，來問我。', '你是我少數不想忘的人。……這句別記。'],
      lines: ['一格一個竹筒，一筒一件事。', '消息換消息。你拿來一則，我給你一筒。', '你上回說「只是路過」。路過三危的人，不多。', '遠征軍那一卷缺一頁。缺的那頁，在崑崙營。', '侯窩頭記名字，不記日子。日子我記。', '說謊的話也換一筒。只是筒口貼紅籤。', '我記得每一個上山的人。記得，不一定想記。', '卯字第三筒：去年今天，雪。'] }),
    P_('sw3_keeper', '老鷂', '養鴉人', 'trader', 'muddle', 7, { shop: 'sw3_crowshop', look: crow({ head: 'wild', hair: '#3a3430', skin: 2, build: 'stout', hand: 'bowl', beardStyle: 'stubble' }),
      pos: [9, 7], bed: [12, 8], sleep: [21, 5], sched: [[5, 9, 7, 1], [12, 14, 12, 2], [14, 9, 7, 1]],
      warm: ['來，摸摸牠。牠讓你摸，是看得起你。', '你這人……也還行。跟斷翎差不多。', '牠歪頭看你。老黑小時候也這樣。'],
      lines: ['鴉記人臉，比人記得牢。', '餵牠三天，牠就認你一輩子。', '你叫什麼？算了。這隻叫斷翎，記牠就好。', '小鴉那小子，比鴉笨三倍。鴉至少不頂嘴。', '老黑三天沒回來了。牠從不迷路。從不。', '黑旋逆風也飛得穩。人逆風就只會罵。'] }),
    P_('sw3_seer', '星婆', '觀霧台', 'priest', 'mild', 6, { look: crow({ head: 'veil', hat: '#3a2e4a', hair: '#d8d4cc', skin: 1, build: 'stoop', hand: 'cane', wrinkle: 1 }),
      pos: [8, 26], bed: [17, 25], sleep: [23, 5], sched: [[5, 8, 26, 1], [12, 21, 26, 1], [13, 8, 26, 1]],
      warm: ['這回說真的：明天晴。……好吧，一半一半。', '你問哪一半是真的？你在這裡，是真的。', '霧冊上，我給你留了一行。'],
      lines: ['霧是會說話的，一天一個樣。', '三十年的霧，我都記在冊子上。', '明天霧淡。也可能是大後天。兩句裡有一句準。', '我年輕時是三危最好看的。這句真，下句不真。', '霧裡有人走路。不是人，也不全是霧。', '老岑的茶，是三危唯一不說謊的東西。', '霧冊第一頁是我娘寫的。第二頁起，我自己編。'] }),
    P_('sw3_cook', '老岑', '寮房', 'trader', 'frank', 5, { shop: 'sw3_mess', lodge: 0, look: crow({ head: 'kerchief', hat: '#3a3442', hair: '#8a847a', skin: 2, body: 'apron', cloth: '#3a3440', hand: 'ladle', beardStyle: 'full', arm: 0 }),
      pos: [21, 25], bed: [24, 27], sleep: [21, 5], sched: [[5, 21, 25, 1]],
      warm: ['來，坐。茶給你留了一盞熱的。', '你說話也不繞。好。', '你來了，這壺就喝得完。'],
      lines: ['雪茶要用雪水煮，三沸才出味。', '進得了岩縫的，寮房就有你一張鋪。', '我說話不繞。這寨子裡，就我一個不繞。', '星婆的話信一半就好。哪一半，我也不知道。', '雪茶泡軍糧，窮人的吃法。我天天吃。', '崖耳燉雪豹，燉兩個時辰。燉爛了，人就暖了。', '石老漢的蜜賣人十兩，賣我八兩。別說出去。', '一壺茶，我一個人喝不完。喝不完就涼了。'] }),
    P_('sw3_young', '小鴉', '跑腿的鴉衛', 'drifter', 'hot', 4, { lively: 1, look: crow({ head: 'short', hair: '#1e1a1e', skin: 1, build: 'thin', back: 'pack' }),
      pos: [14, 13], bed: [17, 27], sleep: [21, 6], sched: [[6, 14, 13, 3], [9, 27, 46, 1], [11, 14, 13, 3], [15, 24, 14, 2]],
      warm: ['你要是聽到什麼，先跟我說，我替你送！', '其實鴉首那隻眼……我也不知道。我猜的。'],
      lines: ['我送信跑得比鴉慢，可我認得字。', '鴉首那隻眼睛，是查霧宮那年丟的。', '老鷂又罵我笨！他罵鴉從不罵！', '告訴你一件事，你別說是我說的。', '我認得兩百個字。鴉認得兩百張臉。扯平。'] }),
    P_('sw3_post', '烏七', '三危鴉樁', 'drifter', 'alert', 9, { look: crow({ head: 'hat', hat: '#2a2626', hair: '#2a2420', skin: 2, hand: 'spear', mask: 1 }),
      pos: [27, 46], sched: [[0, 27, 46, 0]], brave: 1,
      warm: ['十七隻，加你一個，十八。', '夜裡樁上冷。你路過，敲兩下樹。'],
      lines: ['樹上看得遠，誰上山都看得見。', '要進去，先答話。答不出來，就下山。', '十七隻。今天樁上十七隻。昨天十九。', '上山的先答話。下山的，我不問。', '小鴉又來樁上偷懶？告訴他，我數到他了。'] }),
    P_('sw3_honey', '石老漢', '石家石屋', 'trader', 'frank', 4, { shop: 'sw3_honeyshop', lodge: SW3.lodge, look: { head: 'band', hat: '#7a6a4a', hair: '#c8c4bc', skin: 3, body: 'vest', cloth: '#7a6a54', pants: '#4a4034', build: 'stout', hand: 'basket', beardStyle: 'full', wrinkle: 1 },
      pos: [34, 52], bed: [37, 50], sleep: [21, 5], sched: [[5, 34, 52, 1], [8, 58, 62, 3], [12, 34, 52, 1]],
      warm: ['（小聲）鴉衛那兒的茶，比不上我閨女泡的。', '給你挑一塊帶蜂巢的，嚼著香。', '我那繩子，哪天傳給你也行。……說笑的。'],
      lines: ['崖蜜要掛繩下去割，一年兩回。', '鴉衛的人不怎麼說話，付錢倒爽快。', '（他先往鴉樁看了一眼）……沒鴉。價錢好說。', '繩子是我爹傳的。爹的繩子，我的腿，都老了。', '二妹想下山。山下有什麼？沒蜜。', '鴉衛付錢爽快。可他們聽去的，比付的多。', '蜜一年割兩回。割第三回就是貪，崖蜂記仇。'] }),
    P_('sw3_teag', '石二妹', '雪茶寮', 'trader', 'mild', 3, { shop: 'sw3_teashop', look: { head: 'braid', hair: '#2a2018', skin: 1, body: 'short', cloth: '#6a8aa0', pants: '#3a4048', back: 'basket', flower: '#e8e8f0' },
      pos: [44, 52], bed: [46, 51], sleep: [21, 6], sched: [[6, 52, 59, 2], [11, 44, 52, 1]],
      warm: ['這把是頭採的，給你。別告訴爹。', '你下回下山，替我看看山下的河。'],
      lines: ['雪茶長在雪線上，一年只採一季。', '晚上別上鳥道。有披紅布的人上山。', '山下的茶也長在雪線上嗎？……不是吧。', '爹說山下沒蜜。山下有糖，我聽說的。', '（她先看了看鴉樁）你是頭泡，澀。多來幾回就順了。'] }),
    P_('sw3_hunter', '獵戶阿岱', '獵雪豹的', 'hunter', 'quiet', 7, { look: { head: 'furcap', hair: '#2a2420', skin: 3, body: 'furcoat', cloth: '#8a7a64', pants: '#3a3430', build: 'tall', hand: 'bow', back: 'spear', beardStyle: 'stubble' },
      pos: [88, 57], bed: [31, 50], sleep: [21, 5], sched: [[6, 88, 57, 2], [18, 33, 52, 1]], brave: 1,
      warm: ['東邊岩上有兩隻雪豹。母的別打。', '你走路輕了。像個獵戶了。', '這張皮給你看。不賣。我第一張。'],
      lines: ['雪豹的皮，一張抵半年。', '披蓑獸我不碰。那東西吃人。', '雪豹肉我不吃，只賣。吃了牠，牠跟你上崖。', '鴟叼走我三回獵物了。三個身子，搶一個頭的。', '腳印新的，往東。舊的，別追。', '（他瞄了一眼樁上）……有鴉。今天不說了。'] })
  ];
})();
for (const d of SW3_NPCS) { DEF[d.id] = d; AFF_GIFT[d.id] = GIFT_JOB[d.job] || GIFT_JOB.drifter; }
LW_REG.sanwei = { c: [SW3_BLACK, '#2a2630', '#3a3440', '#7a6a54'], p: ['#2a2630', '#3a3430'], y: [SW3_PURPLE, '#24202c'], h: ['hood'], b: [] };
// 借宿：石老漢的通鋪；寮房（客才能進來，自己人不收錢）
{ const L0 = fzLodge; fzLodge = function (e) {
  if (e.def !== 'sw3_honey' && e.def !== 'sw3_cook') return L0(e);
  const c = e.def === 'sw3_cook' ? (sw3Mine() ? 0 : 2) : lodgeCost(SW3.lodge); if (P.gold < c) { log('銀兩不夠。', 'bad'); return false; }
  P.gold -= c; log(e.def === 'sw3_cook' ? `${c ? `你付了 ${c} 兩。` : ''}老岑指了指靠牆的鋪：「睡吧，鴉叫了就是天亮。」` : `你付了 ${c} 兩。石老漢在火塘邊給你鋪了張羊皮。`, 'sys'); sleepUntilMorning({ bunk: 1 }); P.cold = 0; UI.refresh(); return true;
}; }

/* ---------- 大風：吊橋過不去 ---------- */
const sw3Gale = (t) => { if (typeof window.SW3_GALE === 'boolean') return window.SW3_GALE; t = t === undefined ? S.t : t;
  // 外區大事加的風（evt_out.js）只在人站在那張圖時才算進 windAt：這裡問的一律是三危，人在別處結算鴉賽才跟現場一樣
  const e = typeof ygOf === 'function' && S && ygLive() && !('wind' in SHL_TIME._forced()) ? ygOf('sanwei', Math.floor(t / 1440) + 1) : null;
  return Math.max(SHL_TIME.windAt(t).level, e && e.E.wind ? e.E.wind[e.p] : 0) >= 3 || strH('sw3g' + Math.floor(t / 120)) % 100 < 12; };
{ const p0 = passable; passable = function (x, y, e) {
  if (CUR_MAP === 'sanwei' && !e && inb(x, y) && sw3OnBridge(x, y) && !sw3OnBridge(P.x, P.y) && sw3Gale()) return false;
  return p0(x, y, e);
}; }
{ const TM0 = tryMove; tryMove = function (dx, dy, atk) {
  if (CUR_MAP === 'sanwei' && !S.over && !S.arrest) {
    const nx = P.x + dx, ny = P.y + dy, k = inb(nx, ny) ? K(nx, ny) : -1;
    if (k >= 0 && !entAt(nx, ny) && sw3OnBridge(nx, ny) && !sw3OnBridge(P.x, P.y) && sw3Gale()) { stopHold(); say(P, '風太大，吊橋甩得像鞭子。等風小，或往東走石樑。'); return false; }
    if (k >= 0 && OB[k] === O.SW3_CRACK && !sw3Pass()) { stopHold(); UI.info('岩縫', '崖壁上一道細縫，看起來只是石頭裂了。擠不進去。'); return false; }
  }
  return TM0(dx, dy, atk);
}; }
// 起風時人在橋上：趴著爬回近的那頭
function sw3BridgeWind() {
  if (!sw3OnBridge(P.x, P.y) || !sw3Gale()) return;
  const ny = P.y - SW3_GAP[0] <= SW3_GAP[1] - P.y ? SW3_GAP[0] - 1 : SW3_GAP[1] + 1;
  P.y = ny; P._path = null; UI.stopAuto(); log('一陣大風把吊橋甩了起來。你趴在木板上，一步一步爬回了橋頭。', 'bad');
}

/* ---------- 規矩、暗號 ---------- */
const SW3_RULE = '生人：只到鴉樁。\n答得出鴉樁的問話（或鴉衛聲望 8）：進祖地，喝茶、借宿、查卷宗、接異象調查。\n自己人（三件異象調查做完受腰牌，或聲望 20）：養鴉、密寫藥水、鴉羽斗篷。\n聲望 30 的自己人：鴉首傳〈鴉群〉。';
const SW3_CODE_Q = '「天上有幾隻鴉？」', SW3_CODE_A = ['一隻也沒有', '三隻青的', '數不清'];
function sw3Answer(i) {
  const s = sw3S(); if (sw3Pass()) return '「你已經答過了。」';
  if (s.fail === day()) return '「今天問過了。明天再來。」';
  if (i !== 1) { s.fail = day(); return '烏七看了你一會兒：「……下山去吧。」'; }
  s.pass = day(); facRep('crow', 1, '答對了鴉樁的暗號'); sw3OpenCrack(); loreAdd('c_sw3_crow', '鴉樁');
  log('烏七點點頭，朝西峰腳下一指：「岩縫，往裡擠。鴉會看著你。」', 'good'); UI.refresh();
  return '「三隻青的。」他把長槍收了回去。「進去吧，西峰腳下。」';
}
function sw3OpenCrack() { if (CUR_MAP !== 'sanwei') return; for (let k = 0; k < MW * MH; k++) if (OB[k] === O.SW3_CRACK) mapSet(k, O.SW3_CRACK, 1); }

/* ---------- 卷宗：拿一則傳聞或聲望換一筒 ---------- */
const SW3_WEAK = {
  yzh_lord: ['殃宅門主殷守拙', '唸「牽魂線」要三息，唸的時候手上的黑線全收在身前，不設防。打他就挑他開口的時候。'],
  gc_thing: ['蠱巢母池之物', '牠離不開母池的水，殼底下最軟。逼牠離池，牠就慢。'],
  qq3_chief: ['窮奇寨主雷萬山', '虎撲撲完要喘一口，那一口背門全開。他左膝舊傷，下雨天更跛。'],
  kl_chimera: ['崑崙丘的合獸', '幾樣獸拼起來的身子，接縫的地方皮最薄。']
};
const sw3Rumors = () => (S.npc ? S.npc.heard.filter(r => !r.sw3) : []);
const sw3FileCost = () => SW3.fileRep[sw3Mine() ? 1 : 0];
function sw3FileTopics() {
  const t = [];
  for (const id in SW3_WEAK) if (FOE[id]) t.push(['weak', id, '弱點：' + SW3_WEAK[id][0]]);
  for (const id in (typeof SFL === 'object' ? SFL : {})) t.push(['road', id, '暗路：' + SFL[id].n]);
  t.push(['beast', 'ao', '異獸：今天在哪']);
  return t;
}
// 付了才給；pay：'rumor' 交一則聽來的傳聞、'rep' 花鴉衛聲望。回傳那一筒寫的字（'' 開頭的「」是沒換成）
function sw3File(kind, id, pay) {
  const s = sw3S(); if (!sw3Pass()) return '「卷宗不給外人看。」';
  if (pay === 'rumor') { const r = sw3Rumors()[0]; if (!r) return '「你手上沒有新的消息。」'; r.sw3 = 1; }
  else { const c = sw3FileCost(); if (repOf('crow') < c) return `「要拿鴉衛的交情換（${c} 點），你的不夠。」`; facRep('crow', -c, '查卷宗'); }
  passTime(30, {});
  let txt = '';
  if (kind === 'weak') { const w = SW3_WEAK[id]; s.weak[id] = 1; txt = `〔${w[0]}〕${w[1]}\n（記住了：打他傷害 +${Math.round((SW3.weak - 1) * 100)}%）`; }
  else if (kind === 'road') { const L = SFL[id], m = MAPS[L.out[0]]; txt = `〔${L.n}〕在${m ? m.name : L.out[0]}（${L.out[1]}，${L.out[2]}）一帶。\n${L.rule.text(0)}`; if (L.lore && SHL_LORE.CODEX[L.lore]) loreAdd(L.lore, '卷宗'); }
  else {
    const a = sw3AoAt(), area = SW3_AREAS.find(r => r[0] !== '三危山' && Math.abs(a[0] - r[1]) <= r[3] && Math.abs(a[1] - r[2]) <= r[4]);
    txt = `〔披蓑獸〕今天在三危山${area ? area[0] + '一帶' : ''}（${a[0]}，${a[1]}），明天換地方。`;
    const rare = []; for (const mid in MAPS) { const M = MAPS[mid]; if (!M.out || mid === 'sanwei') continue; for (const l of M.lairs || []) if (FOE[l.m] && FOE[l.m].rare) rare.push(`${FOE[l.m].name}：${M.name}（${l.x}，${l.y}）的窩`); }
    if (rare.length) txt += '\n' + rare.slice(0, 4).join('\n');
    loreAdd('c_sw3_ao', '卷宗');
  }
  log('【卷宗】' + txt.replace(/\n/g, ' '), 'good'); UI.refresh(); return txt;
}
function sw3FileOpen() {
  if (!sw3Pass()) return UI.info('卷宗洞', '「卷宗不給外人看。」');
  const n = sw3Rumors().length, c = sw3FileCost();
  UI.choice('卷宗洞', `一格一個竹筒，封口是黑蠟。司簡等你說要查什麼。\n換的東西：一則聽來的傳聞（你有 ${n} 則），或鴉衛聲望 ${c} 點（你有 ${Math.floor(repOf('crow'))}）。`,
    sw3FileTopics().map(([k, id, lb]) => [lb + (k === 'weak' && sw3S().weak[id] ? '（查過）' : ''), () => UI.choice('拿什麼換', lb, [[`一則傳聞（${n}）`, n ? () => UI.info('卷宗', sw3File(k, id, 'rumor')) : null], [`鴉衛聲望 ${c}`, repOf('crow') >= c ? () => UI.info('卷宗', sw3File(k, id, 'rep')) : null], ['算了']])]).concat([['離開']]));
}
// 查過弱點的首領：打他傷害 +25%
{ const H0 = hitOn; hitOn = function (e, o) { if (e && e.mon && S.sw3 && S.sw3.weak && S.sw3.weak[e.mon]) o = Object.assign({}, o, { mult: (o && o.mult || 1) * SW3.weak }); return H0(e, o); }; }

/* ---------- 異象調查：三件，鴉首派、鴉首收 ---------- */
const SW3_INV = [
  { n: '青羽落地', ask: '「崑崙丘最前線的兵在三危遠望撿到青羽，說三青鳥病了。去遠望看一眼，再看看巢。」', need: '看崑崙丘的三危遠望、看三青鳥巢', ok: (f) => f.a1 && f.a2 },
  { n: '鴉樁的夜客', ask: '「夜裡有人上山拆鴉樁。打倒一個，拿他身上的木牌，去崑崙丘朝聖路上比對那些裂紋木杖。」', need: '夜裡打倒拜裂教朝聖客拿木牌、比對崑崙丘的裂紋木杖', ok: (f) => f.b1 && f.b2 },
  { n: '紅霧上走路的人', ask: '「採蜜的說，天剛亮時看見有人在紅霧上走，說是西王母的使者。破曉去望霧崖看，再問星婆的霧冊。」', need: '破曉（5–7 點）在望霧崖看、問星婆的霧冊', ok: (f) => f.c1 && f.c2 }
];
const SW3_C_ANS = ['西王母的使者', '霧裡的幻影', '飲霧宗的霧客'];
const sw3InvNow = () => { const s = sw3S(); return s.inv.indexOf(1); };
function sw3InvTake() {
  const s = sw3S(); if (!sw3Pass()) return '「你還不是客。」'; if (sw3InvNow() >= 0) return '「手上那件還沒查完。」';
  const i = s.inv.indexOf(0); if (i < 0) return '「三件都查完了。」';
  s.inv[i] = 1; log(`【異象調查・${SW3_INV[i].n}】${SW3_INV[i].need}。`, 'sys'); UI.refresh(); return SW3_INV[i].ask;
}
// 回報（當面或放鴉）；ans：第三件的答案（0–2）
function sw3Report(i, ans) {
  const s = sw3S(), D = SW3_INV[i]; if (s.inv[i] !== 1) return '「這件不在你手上。」'; if (!D.ok(s.f)) return `「還沒查完：${D.need}。」`;
  if (i === 2 && ans !== 2) { log('鴉首搖搖頭。', 'sys'); return ans === 0 ? '「使者不會掉瓶子。你撿到的是什麼，再想想。」' : '「幻影不留渣。瓶底那點紅的，是吃下去的霧。」'; }
  s.inv[i] = 2; facRep('crow', SW3.rep[i], '異象調查・' + D.n);
  if (i === 0) { P.gold += 10; UI.refresh(); return '「換羽了，不是病。三青鳥每三年換一回羽，落在遠望的是舊羽。」（10 兩）'; }
  if (i === 1) { takeItems('sw3_token', countItem('sw3_token')); P.gold += 15; if (FAC.cult) facRep('cult', -3, '查了拜裂教上山的路'); UI.refresh(); return '「同一把刀刻的。崑崙丘的朝聖路，有人一路往上指。」（15 兩）'; }
  takeItems('sw3_vial', countItem('sw3_vial')); addItem('sw3_ink', 1); if (FAC.yinwu) facRep('yinwu', -3, '識破了霧客');
  UI.refresh(); return '「飲霧宗的人吃了霧丹，化霧在雲上走。他們在看三危。」鴉首遞給你一瓶密寫藥水。';
}
function sw3Badge() {
  const s = sw3S(); if (s.badge) return '「你已經是自己人了。」'; if (s.inv.some(v => v !== 2)) return '「三件查完了再說。」';
  s.badge = day(); addItem('sw3_badge', 1); facRep('crow', Math.max(2, SW3.own - repOf('crow')), '受了鴉衛的腰牌');
  facRep('dawn', 2, '鴉衛的自己人'); if (FAC.heishui) facRep('heishui', -2, '投了鴉衛');
  log('鴉首把一塊舊木牌放在你手心。肩上的鴉歪頭看了你一眼。', 'good'); UI.refresh();
  return '「從今天起，你看見的，就是鴉衛看見的。」';
}

/* ---------- 放鴉 ---------- */
function sw3RavenLook(id) {
  const M = MAPS[id], s = sw3S(); if (!M) return '';
  const w = SHL_TIME.weatherHere(S.t, M.wx), wn = SHL_DATA.TIME_STR.weather[w] || w, ev = evtNow();
  let t = `${M.name}：今天${wn}。`;
  const mp = typeof mistPhase === 'function' ? mistPhase() : ''; if (mp) t += { omen: '西邊天色發紅，紅霧潮要來。', strike: '紅霧潮正壓著。', after: '紅霧潮剛退。' }[mp] || '';
  if (id === 'kunlun' && typeof klRaidDay === 'function' && klRaidDay(day())) t += '最前線今晚 19 點要衝營。';
  if (id === 'sanwei' && sw3Gale()) t += '三危風大，吊橋過不去。';
  if (ev && M.town && EVT_DEFS[ev.key].towns(ev).includes(M.town.id)) { const n = evtNote(); if (n) t += `大事：${n[0]}。`; }
  s.rvBack = S.t + SW3.raven; passTime(20, {}); log(`【放鴉】${t}`, 'good'); UI.refresh(); return t;
}
function sw3RavenSend() {
  const s = sw3S(); if (!countItem('sw3_ink')) return '沒有密寫藥水，信會被人截了看。';
  const rs = ycTold(), i = sw3InvNow(), inv = i >= 0 && SW3_INV[i].ok(s.f);
  if (!rs.length && !inv) return '沒有要送的東西：沒有查證過的傳聞，手上的調查也還沒查完。';
  takeItems('sw3_ink', 1); s.rvBack = S.t + SW3.raven; passTime(10, {});
  let t = '';
  if (rs.length) { rs.forEach(r => (r.told = 1)); facRep('crow', 2 * rs.length, `放鴉回報 ${rs.length} 則查證過的見聞`); t += `回報了 ${rs.length} 則見聞。`; }
  if (inv && i !== 2) t += sw3Report(i);
  log(`【放鴉】你用密寫藥水寫了信，綁在鴉腿上。${t}`, 'good'); UI.refresh(); return t;
}
function sw3RavenUse() {
  const s = sw3S();
  if (s.rvBack > S.t) return UI.info('馴鴉', `鴉還沒飛回來（約 ${Math.ceil((s.rvBack - S.t) / 60)} 小時）。吹鷹骨哨能叫牠立刻回來。`);
  const maps = Object.keys(MAPS).filter(id => MAPS[id].out && MAPS[id].name && (wmBeen(id) || id === 'kunlun'));
  const i = sw3InvNow(), c = i === 2 && SW3_INV[2].ok(s.f);
  UI.choice('放鴉', '鴉歪著頭看你。放出去，牠飛到那邊繞一圈再回來；腿上綁信，牠飛回祖地。回來之前要歇 6 小時。',
    maps.map(id => [`看一眼：${MAPS[id].name}`, () => UI.info('放鴉', sw3RavenLook(id))])
      .concat([['送信回祖地（密寫藥水 1）', countItem('sw3_ink') ? () => UI.info('放鴉', sw3RavenSend()) : null]])
      .concat(c ? SW3_C_ANS.map((a, k) => [`送信：紅霧上走路的是「${a}」`, () => { if (!countItem('sw3_ink')) return UI.info('放鴉', '沒有密寫藥水。'); takeItems('sw3_ink', 1); s.rvBack = S.t + SW3.raven; UI.info('放鴉', sw3Report(2, k)); }]) : [])
      .concat([['不放']]));
}
{ const U0 = useItem; useItem = function (idx) {
  const it = P.inv[idx]; if (!it) return U0(idx);
  if (it.id === 'sw3_raven') return sw3RavenUse();
  if (it.id === 'sw3_whistle') { const s = sw3S(); if (!(s.rvBack > S.t)) return log('你的鴉就在身邊，不用吹哨。', 'sys'); removeItem(idx, 1); s.rvBack = S.t; passTime(2, {}); log('你吹了一聲鷹骨哨，哨子裂了。不一會兒，一隻鴉從天上直直落到你肩上。', 'good'); UI.refresh(); return; }
  return U0(idx);
}; }
{ const ia0 = itemActs; itemActs = function (it) { const a = ia0(it); if (it.id === 'sw3_raven') a.unshift(['use', '放鴉']); if (it.id === 'sw3_whistle') a.unshift(['use', '吹哨']); return a; }; }

/* ---------- 三青鳥：供食、回禮；巢邊的青羽拾不得 ---------- */
const SW3_FOOD = ['sw3_honey', 'sw3_cake', 'gy2_cake', 'kl_ration'].filter(id => ITEMS[id]);
const sw3Roll = () => (typeof window.SW3_GIFT === 'number' ? window.SW3_GIFT : h2(day(), sw3S().offer, 4390));
function sw3Offer(id) {
  const s = sw3S(); if (s.offer >= 0) return '供台上已經擺著一份了。';
  if (!SW3_FOOD.includes(id) || !countItem(id)) return '你沒有像樣的吃食。';
  takeItems(id, 1); s.offer = day(); passTime(10, {}); loreAdd('c_sw3_qing', '供食');
  log(`你把一份${ITEMS[id].n}擺在供台的陶碗裡，退開幾步。中峰上一聲長鳴。`, 'sys'); UI.refresh(); return `擺上了${ITEMS[id].n}。明天再來看。`;
}
function sw3Gift() {
  const s = sw3S(); if (s.offer < 0) return ''; if (day() <= s.offer) return '供品還擺著，三青鳥還沒下來。';
  const r = sw3Roll(); s.offer = -1; let t;
  if (r < 0.5) { addItem('kl_feather', 1); t = '碗空了，碗底壓著一根青鳥羽。'; }
  else if (r < 0.85) {
    const pool = []; for (const id in MAPS) { const M = MAPS[id]; if (M.spec && M.region && M.region !== 'kunlun') for (const it of M.spec) if (ITEMS[it] && ITEMS[it].t !== 'weapon') pool.push(it); }
    const it = pool.length ? pool[Math.floor(r * 997) % pool.length] : 'kl_feather'; addItem(it, 1); t = `碗空了，碗裡放著一樣不是這座山上的東西：${ITEMS[it].n}。`;
  } else t = '碗空了，什麼也沒留下。三青鳥吃了就走了。';
  log('【三青鳥】' + t, 'good'); UI.refresh(); return t;
}
function sw3Grab() {
  const s = sw3S(); s.ban = S.t + SW3.ban; loreAdd('c_sw3_qing', '被趕下山');
  log('你的手剛碰到青羽，三聲長鳴從頭頂壓下來。三隻青鳥輪流俯衝，翅膀掃得你睜不開眼——你一路退、一路滾，退下了鳥道。', 'bad');
  P.hp = Math.max(1, P.hp - 8); passTime(SW3.hours * 60, { safe: 1 }); gotoMap('kunlun', 62, 2);
  log('三青鳥在北邊的山口盤旋，兩天之內不讓你上去。', 'bad'); UI.refresh();
}
{ const EG0 = exitGo; exitGo = function (e) {
  if (e && e.to === 'sanwei' && S.sw3 && S.sw3.ban > S.t) return UI.info('往三危', `三隻青鳥在鳥道口上空盤旋，一靠近就俯衝下來。\n（還要約 ${Math.ceil((S.sw3.ban - S.t) / 60)} 小時才肯放你上去。）`);
  return EG0(e);
}; }

/* ---------- 頭上按鈕 ---------- */
Object.assign(HB, { sw3_rule: ['ui_rumor', '問規矩'], sw3_code: ['ui_rumor', '對暗號'], sw3_inv: ['ui_quest', '調查'], sw3_rep: ['ui_quest', '回報'], sw3_badge: ['ui_quest', '腰牌'],
  sw3_file: ['scroll', '卷宗'], sw3_raven: ['ui_explore', '領鴉'], sw3_seer: ['ui_codex', '霧冊'], sw3_hunt: ['ui_coin', '交皮'] });
function sw3Opts(e) {
  const s = sw3S(), d = e.def, o = [], i = sw3InvNow();
  if (d === 'sw3_post' || d === 'sw3_head') o.push({ act: 'sw3_rule', label: '問規矩', extra: SW3_TIER[sw3Tier()] });
  if (d === 'sw3_post' && !sw3Pass()) o.push({ act: 'sw3_code', label: '對暗號', extra: s.fail === day() ? '今天答錯過了' : '答鴉樁的問話', dis: s.fail === day() });
  if (d === 'sw3_head') {
    if (i >= 0) o.push({ act: 'sw3_rep', label: '回報：' + SW3_INV[i].n, extra: SW3_INV[i].ok(s.f) ? '查完了' : SW3_INV[i].need, dis: !SW3_INV[i].ok(s.f) });
    else if (s.inv.includes(0)) o.push({ act: 'sw3_inv', label: '接異象調查', extra: sw3Pass() ? `第 ${s.inv.indexOf(0) + 1} 件・共三件` : '要先是客', dis: !sw3Pass() });
    else if (!s.badge) o.push({ act: 'sw3_badge', label: '受腰牌', extra: '三件都查完了' });
  }
  if (d === 'sw3_clerk') o.push({ act: 'sw3_file', label: '查卷宗', extra: `傳聞 ${sw3Rumors().length} 則・或聲望 ${sw3FileCost()}`, dis: !sw3Pass() });
  if (d === 'sw3_keeper') o.push({ act: 'sw3_raven', label: '領一隻鴉', extra: !sw3Mine() ? '要自己人' : countItem('sw3_raven') ? '已經有一隻了' : s.raven ? `${SW3.rvFee} 兩` : '頭一隻不要錢', dis: !sw3Mine() || !!countItem('sw3_raven') });
  if (d === 'sw3_seer') o.push({ act: 'sw3_seer', label: '問霧冊', extra: '今天各處的霧' });
  if (d === 'sw3_hunter') o.push({ act: 'sw3_hunt', label: '交雪豹皮 ×2', extra: day() - s.hunt < SW3.hunt ? '過幾天再來' : `身上 ${countItem('sw3_pelt')}／2・25 兩、鷹骨哨`, dis: day() - s.hunt < SW3.hunt || countItem('sw3_pelt') < 2 });
  return o;
}
{ const to0 = talkOpts; talkOpts = function (e, sub, atk) {
  const o = to0(e, sub, atk); if (sub || e.k !== 'npc' || e.st === 's') return o;
  const add = sw3Opts(e); if (!add.length) return o;
  const i0 = o.findIndex(x => x.act === 'gift' || x.act === 'crime'), at = i0 < 0 ? o.length : i0;
  o.splice(at, 0, ...add); return o;
}; }
{ const ip0 = interactPanel; interactPanel = function (e, line) {
  ip0(e, line); if (!HEAD || HEAD.e !== e || !HEAD.on) return;
  for (const a of ['sw3_rule', 'sw3_inv', 'sw3_badge', 'sw3_raven', 'sw3_seer', 'sw3_hunt']) HEAD.on[a] = function () { this.line = sw3Act(e, a); };
  HEAD.on.sw3_code = function () { headClose(); UI.choice(DEF.sw3_post.n, SW3_CODE_Q, SW3_CODE_A.map((a, i) => [a, () => UI.info(DEF.sw3_post.n, sw3Answer(i))]).concat([['不答']])); };
  HEAD.on.sw3_file = function () { headClose(); sw3FileOpen(); };
  HEAD.on.sw3_rep = function () { const i = sw3InvNow(); if (i === 2) { headClose(); UI.choice('鴉首・闕羽', '「紅霧上走路的，是什麼？」', SW3_C_ANS.map((a, k) => [a, () => UI.info('鴉首・闕羽', sw3Report(2, k))]).concat([['再想想']])); } else this.line = sw3Report(i); };
}; }
// 星婆的霧冊：崑崙丘各處今天的霧、往後兩天的紅霧潮（望霧崖看到的一樣）
function sw3MistNote() {
  const lv = (x, y) => (typeof klMistLv === 'function' ? ['無', '淡', '中', '濃', '血霧', '血霧'][klMistLv(x, y)] : '？');
  const ph = (d) => (typeof mistPhase === 'function' ? { omen: '前兆', strike: '來襲', after: '退了' }[mistPhase(S.t + d * 1440)] || '沒有' : '？');
  return `崑崙丘：最前線${lv(78, 30)}、霧原${lv(48, 44)}、丘口${lv(36, 21)}、遺址${lv(40, 68)}。\n紅霧潮：今天${ph(0)}、明天${ph(1)}、後天${ph(2)}。` + (typeof klRaidDay === 'function' ? `\n最前線${klRaidDay(day()) ? '今晚' : klRaidDay(day() + 1) ? '明晚' : '這兩天不會'}衝營。` : '');
}
function sw3Act(e, a) {
  const s = sw3S();
  if (a === 'sw3_rule') return `「${SW3_TIER[sw3Tier()]}。」\n` + SW3_RULE;
  if (a === 'sw3_inv') return sw3InvTake();
  if (a === 'sw3_badge') return sw3Badge();
  if (a === 'sw3_raven') {
    if (!sw3Mine()) return '「鴉只跟自己人。」'; if (countItem('sw3_raven')) return '「你那隻還在呢。」';
    if (s.raven && P.gold < SW3.rvFee) return `「再領一隻，${SW3.rvFee} 兩。」`; if (s.raven) P.gold -= SW3.rvFee;
    s.raven = 1; addItem('sw3_raven', 1); UI.refresh(); return '老鷂把一隻小鴉放到你肩上：「叫牠看哪裡，牠就飛哪裡。腿上綁了信，牠就回這裡。」';
  }
  if (a === 'sw3_seer') { if (s.inv[2] === 1 && !s.f.c2) { s.f.c2 = 1; log('星婆翻開霧冊：近半個月，破曉時望霧崖那邊的霧都少了一塊，像被人吸走了。', 'good'); } return '「' + sw3MistNote() + '」'; }
  if (a === 'sw3_hunt') {
    if (day() - s.hunt < SW3.hunt) return '「上回的皮還沒硝好。過幾天。」'; if (countItem('sw3_pelt') < 2) return '「兩張雪豹皮。東邊岩上有。」';
    takeItems('sw3_pelt', 2); s.hunt = day(); P.gold += 25; addItem('sw3_whistle', 1); UI.refresh(); return '「好皮。」他數了二十五兩，又塞給你一支鷹骨哨。';
  }
  return '';
}

/* ---------- 物件 ---------- */
const sw3Hint = (act, st, t, off) => ({ how: '撞上去', act, t: t || '', st: st || '', off: !!off });
Object.assign(ODEF[O.SW3_CAIRN], { use() { UI.info('黑羽石堆', '扁石一層一層疊上去，縫裡插著黑羽，風一吹就抖。\n石堆底下壓著一片竹簡：「鴉問幾何，答以三青。」'); }, hint() { return sw3Hint('看'); } });
Object.assign(ODEF[O.SW3_ROPE], { use() { UI.info('橋樁', sw3Gale() ? '繩子繃得嗡嗡響，吊橋整個甩起來。這種風，過不去。' : '粗木樁上纏著三圈繩子。吊橋晃，但走得過去。'); }, hint() { return sw3Hint('看', sw3Gale() ? '大風・過不去' : ''); } });
Object.assign(ODEF[O.SW3_CHIME], { use() { UI.info('風鈴竿', sw3Gale() ? '骨片風鈴響成一片，黑布扯得筆直。大風，吊橋過不去。\n（等風小，或往東走石樑繞過去。）' : '黑布垂著飄，風鈴偶爾響一聲。吊橋過得去。'); }, hint() { return sw3Hint('看風', sw3Gale() ? '大風' : '風小'); } });
Object.assign(ODEF[O.SW3_NEST], { use() {
  const s = sw3S(); let t = '枯枝搭的巢，比一間屋還大。墊著青羽，中間一顆青白的蛋。巢邊散著幾根舊羽。';
  if (s.inv[0] === 1 && !s.f.a2) { s.f.a2 = 1; t += '\n\n細看，巢邊的舊羽都是根上發白的——掉的是老羽，新羽已經長出來了。（記下了）'; }
  UI.info('三青鳥巢', t); loreAdd('c_sw3_qing', '看巢');
}, hint() { return sw3Hint('看巢'); } });
Object.assign(ODEF[O.SW3_BFEATHER], { use() { UI.choice('青羽', '一根青得發亮的長羽，就落在巢邊。拾起來，能賣個好價錢。\n頭頂上，三青鳥沒有叫。', [['拾起來', sw3Grab], ['不拾']]); }, hint() { return sw3Hint('拾', '巢邊的羽'); } });
Object.assign(ODEF[O.SW3_ALTAR], { use() {
  const s = sw3S();
  if (s.offer >= 0) return UI.info('供台', day() > s.offer ? sw3Gift() : '你擺的供品還在碗裡。三青鳥還沒下來。');
  const have = SW3_FOOD.filter(id => countItem(id));
  UI.choice('供台', '巢下一塊平石，石上一只陶碗。採蜜人說，替西王母取食的鳥，吃得起像樣的東西。\n（崖蜜、崖蜜糕、曬日餅、破曉軍糧）', have.map(id => [`供一份${ITEMS[id].n}`, () => UI.info('供台', sw3Offer(id))]).concat([['離開']]));
}, hint() { const s = S && S.sw3; return sw3Hint(s && s.offer >= 0 ? (day() > s.offer ? '看回禮' : '供品還在') : '供食', '', '', s && s.offer >= 0 && day() <= s.offer); } });
Object.assign(ODEF[O.SW3_POST], { use() { UI.info('三危鴉樁', '一棵枯樹，枝杈上架著一間小木屋，窗口朝著鳥道。樹幹上刻一行小字：\n「問鴉者答以三青；不答者，下山。」'); }, hint() { return sw3Hint('看'); } });
Object.assign(ODEF[O.SW3_CRACK], { use() { if (!sw3Pass()) UI.info('崖壁', '青灰的岩壁，結著冰。'); }, hint() { return sw3Pass() ? sw3Hint('進祖地') : sw3Hint('看', '', '', true); } });
Object.assign(ODEF[O.SW3_ROOST], { use() { UI.info('鴉架', pick(['一排鴉齊齊轉頭看你。', '一隻鴉叼著一截竹管落下來，又飛走了。', '鴉架底下白了一片。'])); }, hint() { return sw3Hint('看'); } });
Object.assign(ODEF[O.SW3_SCROLLS], { use() { UI.info('卷宗架', '一格一格插滿竹筒，筒口封著黑蠟，蠟上壓著日子。\n要查，找司簡。'); }, hint() { return sw3Hint('看'); } });
Object.assign(ODEF[O.SW3_SCOPE], { use() { UI.info('觀霧儀', '三道銅環套著一根窺管，對著南邊的紅雲海。\n' + sw3MistNote()); }, hint() { return sw3Hint('看霧'); } });
Object.assign(ODEF[O.SW3_FOUNDER], { use() { UI.info('祖師龕', '石像戴著兜帽，一隻眼睛鑿成閉著的，肩上蹲一隻石鴉。\n底下刻著：「見而不言，言必有據。」'); loreAdd('c_sw3_crow', '祖師龕'); }, hint() { return sw3Hint('看'); } });
Object.assign(ODEF[O.SW3_LOOKOUT], { use() {
  const s = sw3S(), h = hour(), dawn = h >= 5 && h < 7; let t = '腳下整片紅霧在翻，從西邊的山口一直漫到天邊。崑崙丘的營火在霧裡是一個個小紅點。\n\n' + sw3MistNote();
  if (dawn) t += '\n\n天剛亮。紅霧的面上，遠遠有一個人影，一步一步在雲上走，走著走著就散成了霧。';
  if (dawn && s.inv[2] === 1 && !s.f.c1) { s.f.c1 = 1; addItem('sw3_vial', 1); t += '\n崖邊的石縫裡卡著一只小瓷瓶，瓶底一點紅渣。（拿了霧丹空瓶）'; }
  passTime(10, {}); UI.info('望霧崖', t);
}, hint() { return sw3Hint('望霧', hour() >= 5 && hour() < 7 ? '破曉' : ''); } });
// 崑崙丘的兩樣東西：三危遠望（第一件調查）、裂紋木杖（第二件調查）；遠望的話改成「有路上去」
{ const u0 = ODEF[O.KL_VIEW].use; ODEF[O.KL_VIEW].use = function (...a) {
  const s = S.sw3, i0 = UI.info;
  UI.info = (t, x) => i0(t, String(x).replace('（三危在血霧的那一頭，走不到。）', '（往北有一條鳥道上三危，約 6 小時。）') + (s && s.inv[0] === 1 && !s.f.a1 ? '\n\n望台石縫裡卡著兩根青羽，根上發白，是脫下來的老羽。（記下了）' : ''));
  try { u0.apply(this, a); } finally { UI.info = i0; }
  if (s && s.inv[0] === 1) s.f.a1 = 1;
}; }
{ const u0 = ODEF[O.KL_STAFF].use; ODEF[O.KL_STAFF].use = function (...a) {
  const s = S.sw3; u0.apply(this, a);
  if (s && s.inv[1] === 1 && countItem('sw3_token') && !s.f.b2) { s.f.b2 = 1; log('你把裂紋木牌貼在木杖上比——裂紋一刀一刀對得上，是同一個人刻的。（記下了）', 'good'); }
}; }

/* ---------- 〈鴉群〉：鴉首傳（自己人、聲望 30） ---------- */
skDef({ id: 'sw3_yaqun', prof: 'shan', lv: 40, kind: 'act', way: 'teach', n: '鴉群', ic: 'sk_dodge',
  d: '一聲哨，一群鴉撲向對方的臉：這一手到你下次出手前閃避 +50%，對方行動條慢三成，三息。技能列上按。冷卻 6 手、疲累 5。',
  teach: [{ who: 'sw3_head', fee: 40, hrs: 4, why: () => (sw3Top() ? '' : `要鴉衛自己人、聲望 ${SW3.top}`) }],
  cd: 6, fat: 5, hv: 80,
  run(ctx) { ctx.eva = 0.5; const t = weTgt(ctx); if (t && weAlive(t)) { t.weSlow = 3; UI.float(t.x, t.y, '鴉群', '#9a8ab8'); log(`一群鴉撲到${eName(t)}臉上，牠什麼也看不見了。`, 'good'); } } });
WC_SAY.sw3_head = ['「鴉不跟鷹打。一群撲上去，鷹就瞎了。」', '（鴉首吹了一聲哨，鴉從四面八方落下來。4 小時後，牠們也聽你的哨了。）'];
// 鴉衛的聲望卡：這裡加更高的兩級（不給徽記）
facOpen('crow', {
  perks: [[SW3.own, 'ui_quest', '鴉衛・自己人', '三危祖地的鴉舍賣你密寫藥水、鴉羽斗篷，養鴉的老鷂給你一隻鴉；查卷宗少花一點交情。'],
    [SW3.top, 's_yaying', '〈鴉群〉', '鴉首闕羽傳〈鴉群〉：撲臉的鴉群讓你閃避 +50%、對方慢三成。']],
  how: [['ui_quest', '異象調查 +3～4'], ['w_spear', '夜裡守鴉樁 +1']]
});

/* ---------- 每刻 ---------- */
function sanweiTick(o) {
  const s = sw3S();
  for (const id in SW3_SHOPS) if (!S.shops[id]) { S.shops[id] = SHOPS[id].stock.map(([i, n]) => ({ id: i, n })); shopCash(id); }
  if (s.aoD !== day()) { s.aoD = day(); const a = sw3AoAt(); for (const e of S.ents) if (e.mon === 'sw3_ao' && !e.dead && !e.aw) { if (placeNear(e, a[0], a[1])) { e.hx = a[0]; e.hy = a[1]; } } }
  if (P._away || (o && o.sleep)) return;
  sw3BridgeWind();
}
{ const ST0 = stirTags; stirTags = function () {
  const s = ST0(); if (!S || !P || mapId() !== 'sanwei') return s;
  return s + `<span class="tag" style="color:${sw3Gale() ? '#f0f4ff' : '#9ab0c8'}"${tipAt('sw3gale')}>峰上風・${sw3Gale() ? '大（吊橋過不去）' : '小'}</span>`;
}; }

TIPS.sw3gale = () => (mapId() === 'sanwei' ? { t: '峰上風・' + (sw3Gale() ? '大' : '小'), what: '三危的峰頂風比山下大：山下颳大風時一定大，山下沒風時也會一陣一陣地起。', now: sw3Gale() ? '吊橋甩得厲害，上不去；人在橋上會被逼回橋頭。' : '吊橋過得去。', left: '', fix: '等風小（看橋頭的風鈴竿），或往東走石樑繞過深淵。' } : null);

/* ---------- 生成 ---------- */
function buildSanwei() {
  GR = new Uint16Array(MW * MH).fill(G.SW3_SNOW); OB = new Uint16Array(MW * MH); ROAD = new Uint8Array(MW * MH); ZN = new Int16Array(MW * MH).fill(-1); BIN = new Int16Array(MW * MH).fill(-1);
  const put = (x, y, o, v) => { if (!inb(x, y)) return; OB[K(x, y)] = o; if (v !== undefined) OVAR[K(x, y)] = v; };
  const gset = (x, y, g) => { if (inb(x, y)) GR[K(x, y)] = g; };
  const rect = (x0, y0, x1, y1, fn) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (inb(x, y)) fn(x, y); };
  const voidAt = (x, y, g) => { gset(x, y, g); put(x, y, O.SW3_VOID); };
  const cliff = (x, y) => put(x, y, O.SW3_CLIFF, (x * 7 + y * 3) % 3);
  const path = (pts, g, w) => { for (let i = 1; i < pts.length; i++) { const [ax, ay] = pts[i - 1], [bx, by] = pts[i], n = Math.max(Math.abs(bx - ax), Math.abs(by - ay)) || 1;
    for (let j = 0; j <= n; j++) { const x = Math.round(ax + (bx - ax) * j / n), y = Math.round(ay + (by - ay) * j / n); for (let dy = 0; dy < (w || 2); dy++) for (let dx = 0; dx < (w || 2); dx++) { const k = K(x + dx, y + dy); if (!inb(x + dx, y + dy) || OB[k] === O.SW3_VOID) continue; GR[k] = g || G.SW3_PATH; ROAD[k] = 1; OB[k] = 0; } } } };
  // 地：雪岩，碎石一片一片
  for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) if (vnoise(x / 6, y / 6, 4391) > .62) gset(x, y, G.SW3_SCREE);
  // 紅雲海、深谷、針峰
  for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) {
    if (sw3Sea(x, y)) voidAt(x, y, G.SW3_SEA); else if (sw3Chasm(x, y)) voidAt(x, y, G.SW3_CHASM); else if (sw3PeakAt(x, y)) voidAt(x, y, G.SW3_SPIRE);
  }
  // 北緣、西緣的崖
  for (let x = 0; x < MW; x++) for (let y = 0; y <= 1; y++) if (!OB[K(x, y)]) cliff(x, y);
  for (let y = 0; y < MH; y++) for (let x = 0; x <= 3; x++) if (!OB[K(x, y)]) cliff(x, y);
  // 吊橋、石樑
  for (let y = SW3_GAP[0]; y <= SW3_GAP[1]; y++) { for (const x of SW3_BRIDGE) gset(x, y, G.SW3_BRIDGE); for (const x of SW3_BEAM) gset(x, y, G.SW3_BEAM); }
  // 鴉衛祖地：四面崖，東邊一道岩縫
  rect(4, 3, 27, 30, (x, y) => gset(x, y, G.SW3_MOSS));
  for (let y = 2; y <= 31; y++) { cliff(3, y); cliff(28, y); } for (let x = 3; x <= 28; x++) { cliff(x, 2); cliff(x, 31); }
  rect(5, 23, 10, 28, (x, y) => gset(x, y, G.SW3_FLOOR));   // 觀霧台
  // 路：鳥道（之字）、石屋坪、往鴉樁、往岩縫、往吊橋、往石樑、往望霧崖；上面岩棚的小徑
  path([[20, 79], [20, 74], [25, 71], [18, 68], [24, 64], [19, 61], [23, 57], [27, 55]]);
  path([[26, 55], [50, 55]]); path([[27, 55], [27, 46]]); path([[27, 46], [30, 38], [30, 21], [29, 20]], G.SW3_PATH, 1);
  path([[50, 55], [55, 42], [59, 33]]); path([[50, 55], [70, 52], [92, 45], [96, 33]]); path([[70, 52], [95, 60]]);
  path([[59, 26], [62, 26], [76, 26], [96, 27]], G.SW3_PATH, 1);
  path([[22, 20], [28, 20]], G.SW3_MOSS, 1); path([[9, 10], [9, 13], [20, 13], [20, 10]], G.SW3_MOSS, 1); path([[14, 13], [14, 20], [20, 22]], G.SW3_MOSS, 1); path([[9, 20], [9, 22], [10, 24]], G.SW3_MOSS, 1);
  put(28, 20, O.SW3_CRACK, sw3Pass() ? 1 : 0);   // 岩縫放在路後面，不然被路清掉
  // 鳥道兩旁：山脊上全是亂石，只有之字路走得通
  for (let y = 58; y < MH; y++) for (let x = sw3RidgeL(y); x <= sw3RidgeR(y); x++) {
    const k = K(x, y); if (OB[k] || ROAD[k]) continue; const near = DIRS.some(([dx, dy]) => inb(x + dx, y + dy) && ROAD[K(x + dx, y + dy)]);
    if (!near && h2(x, y, 4392) < .8) put(x, y, h2(x, y, 4393) < .5 ? O.SW3_CLIFF : O.ROCK, (x + y) % 3);
  }
  for (const [x, y, v] of [[22, 74, 0], [26, 70, 1], [17, 67, 0], [25, 63, 1], [18, 60, 0], [24, 56, 1]]) put(x, y, O.SW3_CAIRN, v);
  // 建築
  for (const b of SW3_BLD) {
    const bi = BIDX[b.id], x1 = b.x + b.w - 1, y1 = b.y + b.h - 1;
    rect(b.x, b.y, x1, y1, (x, y) => { ZN[K(x, y)] = bi; BIN[K(x, y)] = bi; gset(x, y, b.floor); put(x, y, x === b.x || x === x1 || y === b.y || y === y1 ? b.wall : 0); ROAD[K(x, y)] = 0; });
    for (const [x, y, d] of b.doors) { put(x, y, O.DOOR); DOORS[K(x, y)] = Object.assign({ b: bi }, d); }
    for (const [x, y] of b.wins) put(x, y, O.WIN_S);
  }
  // 屋裡：石家石屋、雪茶寮、鴉舍、卷宗洞、祖師石室、寮房
  put(37, 50, O.BED); put(31, 50, O.BED); put(33, 50, O.STOVE); put(35, 51, O.TABLE); put(31, 53, O.BARREL); put(37, 53, O.SHELF);
  put(46, 51, O.BED); put(42, 51, O.STOVE); put(42, 53, O.TABLE); put(46, 53, O.BARREL);
  for (const x of [6, 8, 10]) put(x, 5, O.SW3_ROOST, x % 2); put(6, 8, O.SW3_ROOST, 1); put(12, 8, O.BED); put(12, 5, O.BARREL);
  for (const x of [17, 18, 19, 21, 22, 23, 24]) put(x, 5, O.SW3_SCROLLS, x % 2); put(17, 7, O.SW3_SCROLLS, 1); put(24, 8, O.BED); put(22, 7, O.TABLE);
  put(7, 15, O.SW3_FOUNDER); put(11, 15, O.BED); put(6, 18, O.TABLE); put(11, 18, O.SW3_ROOST, 1);
  put(24, 24, O.STOVE); put(22, 26, O.TABLE); put(23, 26, O.BENCH); for (const x of [17, 18, 19]) put(x, 27, O.BED); put(24, 27, O.BED); put(17, 25, O.BED);
  // 祖地外頭：觀霧儀、停鴉的枯樹、鴉架、鴉塚
  put(7, 25, O.SW3_SCOPE); put(5, 28, O.SW3_CROWTREE, 0);
  for (const [x, y, v] of [[14, 11, 1], [25, 15, 0], [5, 12, 1], [24, 19, 0]]) put(x, y, O.SW3_CROWTREE, v);
  for (const [x, y] of [[17, 15], [19, 17]]) put(x, y, O.SW3_ROOST, 0);
  for (const [x, y] of [[25, 11], [26, 12], [26, 10], [25, 29]]) put(x, y, O.SW3_TOMB);
  // 鴉樁（樹屋寬三格）、石屋坪
  put(SW3_POSTXY[0], SW3_POSTXY[1], O.SW3_POST); put(SW3_POSTXY[0] - 1, SW3_POSTXY[1], O.WIDE); put(SW3_POSTXY[0] + 1, SW3_POSTXY[1], O.WIDE);
  put(29, 57, O.SIGN); SIGNS[K(29, 57)] = '「石屋坪」\n石家石屋：崖蜜、借宿　雪茶寮：茶\n北：三危鴉樁　東北：吊橋、三青鳥巢　東南：望霧崖\n南：鳥道下山，回崑崙丘（約 6 小時）';
  put(21, 77, O.SIGN); SIGNS[K(21, 77)] = '「三危鳥道」\n往上是三危。路窄，夜裡別走。\n往下：崑崙丘三危遠望（約 6 小時，帶夠乾糧）';
  // 吊橋：四根橋樁、風鈴竿；石樑頭一塊石
  for (const [x, y] of [[58, 27], [61, 27], [58, 32], [61, 32]]) put(x, y, O.SW3_ROPE);
  put(62, 33, O.SW3_CHIME); put(95, 33, O.SW3_CHIME);
  // 三青鳥巢、供台、巢邊的青羽
  put(60, 23, O.SW3_NEST); put(59, 23, O.WIDE); put(61, 23, O.WIDE); put(60, 25, O.SW3_ALTAR, sw3S().offer >= 0 ? 1 : 0);
  for (const [x, y, v] of [[57, 24, 0], [63, 23, 1], [56, 22, 1], [64, 25, 0]]) put(x, y, O.SW3_BFEATHER, v);
  // 望霧崖
  put(96, 63, O.SW3_LOOKOUT);
  // 雪水溪：吊橋底下的雪融了往南流，到雪茶坡東邊滲進石縫（第 36 批 VE：魚在 klx_food.js）；路過的地方留成淺灘
  { const pts = [[66, 33], [65, 40], [63, 46], [62, 52], [61, 58], [60, 64], [59, 67]];
    for (let i = 1; i < pts.length; i++) { const [ax, ay] = pts[i - 1], [bx, by] = pts[i], n = Math.max(Math.abs(bx - ax), Math.abs(by - ay));
      for (let j = 0; j <= n; j++) { const x = Math.round(ax + (bx - ax) * j / n), y = Math.round(ay + (by - ay) * j / n);
        for (const xx of [x, x + 1]) { const k = K(xx, y); if (inb(xx, y) && !OB[k] && !ROAD[k] && ZN[k] < 0) GR[k] = G.WATER; } } } }
  // 矮松、石頭；聚落、路邊、祖地不長；圖邊
  for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) {
    const k = K(x, y), r = h2(x, y, 4394); if (OB[k] || ROAD[k] || ZN[k] >= 0 || GR[k] !== G.SW3_SNOW && GR[k] !== G.SW3_SCREE) continue;
    if (x <= 28 && y <= 31) continue; if (x >= 28 && x <= 50 && y >= 46 && y <= 58) continue; if (y >= 58 && x >= 14 && x <= 28) continue;
    if (DIRS.some(([dx, dy]) => inb(x + dx, y + dy) && ROAD[K(x + dx, y + dy)])) continue;
    if (r < .06) put(x, y, O.SW3_PINE, (r * 100 | 0) % 3); else if (r < .1) put(x, y, O.ROCK);
  }
  // 窩、人站的格子清空
  const natural = (o) => o === O.SW3_PINE || o === O.ROCK;
  const clear = (x, y, r) => rect(x - r, y - r, x + r, y + r, (a, b) => { if (natural(OB[K(a, b)])) OB[K(a, b)] = 0; });
  for (const l of SW3_LAIRS) { clear(l.x, l.y, 2); if (l.tr && !OB[K(l.tr[0], l.tr[1])]) put(l.tr[0], l.tr[1], O.TRACK); }
  for (const a of SW3_AO) clear(a[0], a[1], 2);
  for (const d of SW3_NPCS) for (const s of d.sched.concat([[0, ...d.pos]])) { const k = K(s[1], s[2]); if (natural(OB[k])) OB[k] = 0; }
  exitPlace('sanwei');
  placeNodes(SW3_ENTRY);
  LIGHTS.length = 0; for (let k = 0; k < MW * MH; k++) { const o = OB[k]; if (o && ODEF[o].l) LIGHTS.push({ x: k % MW, y: (k / MW) | 0, r: ODEF[o].l, o }); }
}

const SW3_EXIT = { to: 'kunlun', x: 20, y: 79, hours: SW3.hours };
MAPS.sanwei = {
  out: 1, name: '三危', region: 'kunlun', cold: 2, spec: SW3_SPEC,
  desc: '往北一條鳥道，約 6 小時，又窄又陡，帶夠乾糧。越走越高，紅霧落到腳下。三座針一樣的尖峰，鴉衛的地方。', wx: 'sanwei', fog: 0.4, entry: SW3_ENTRY,
  dawn: '天亮了。紅霧在腳下翻成一片海，三座峰頂先亮起來。',
  areas: SW3_AREAS, lairs: SW3_LAIRS, layout: SW3_LAYOUT, exits: [SW3_EXIT],
  marks: [['西峰', 40, 2], ['中峰', 60, 0], ['東峰', 84, 3], ['紅雲海', 70, 72]],
  ground: (g) => sanweiGround(g), fx: (...a) => sanweiFx(...a), tick: sanweiTick, build: buildSanwei,
  init() { sw3S(); for (const d of SW3_NPCS) { const e = mkNpc(d); S.ents.push(e); refreshBag(e); } sanweiTick({}); beastInit(); }
};
TW_NAME.sanwei = '三危';

/* ---------- 崑崙丘：三危遠望往北鋪一段山徑到圖邊、加出口（包一層 kunlun 的 build，不動 map_kunlun.js） ---------- */
const SW3_KL_EXIT = { to: 'sanwei', x: 62, y: 0, hours: SW3.hours };
MAPS.kunlun.exits.push(SW3_KL_EXIT);
{ const B0 = MAPS.kunlun.build; MAPS.kunlun.build = function () {
  const r = B0.apply(this, arguments);
  const road = (x, y) => { if (!inb(x, y)) return; const k = K(x, y); if (OB[k] === O.SIGN || OB[k] === O.KL_VIEW || OB[k] === O.WIDE) return; GR[k] = G.KLPATH; ROAD[k] = 1; if (OB[k] && !NODE_AT[k]) OB[k] = 0; };
  for (const [x, y] of [[58, 10], [59, 10], [60, 10], [61, 10], [62, 10]]) { road(x, y); road(x, y + 1); }
  for (let y = 0; y <= 10; y++) { road(61, y); road(62, y); }
  OB[K(SW3_KL_EXIT.x, SW3_KL_EXIT.y)] = O.EXIT;
  OB[K(63, 4)] = O.SIGN; SIGNS[K(63, 4)] = '「往三危」\n往北一條鳥道，約 6 小時。\n上頭是鴉衛的地方。路上沒有人家，帶夠乾糧。';
  return r;
}; }

/* ---------- 說明頁「三危」 ---------- */
HELP_CAT['三危'] = 4; HELP_LEAD['三危'] = '崑崙丘三危遠望往北 6 小時：三座針峰、紅霧在腳下；鴉衛的總壇藏在岩縫後——卷宗、放鴉、異象調查、三青鳥。';
{ const HP0 = helpPages; helpPages = function () {
  const p = HP0();
  p.push(['三危', kv([
    ['怎麼去', `崑崙丘三危遠望往北，約 ${SW3.hours} 小時。帶夠乾糧`],
    ['鴉衛的規矩', '生人只到鴉樁。答得出守樁人的問話（鳥道的黑羽石堆底下有提示），或鴉衛聲望 8：岩縫開了，進祖地。三件異象調查做完受腰牌（或聲望 20）＝自己人。聲望 30：鴉首傳〈鴉群〉'],
    ['卷宗', `卷宗洞的司簡：拿一則聽來的傳聞、或鴉衛聲望 ${SW3.fileRep[0]}（自己人 ${SW3.fileRep[1]}）換一筒——首領的弱點（打他傷害 +25%）、暗路、披蓑獸今天在哪`],
    ['放鴉', '自己人找養鴉的老鷂領一隻鴉：看一張圖今天的天候與大事；或用密寫藥水寫信，遠端回報傳聞、異象調查。放一次歇 6 小時，鷹骨哨叫回來'],
    ['異象調查', '鴉首派三件：青羽落地、鴉樁的夜客、紅霧上走路的人。崑崙丘與三危兩頭跑；最後一件別信表面'],
    ['三青鳥', '中峰山腰的巢下有供台：供一份崖蜜、崖蜜糕、曬日餅或破曉軍糧，隔天來看回禮。巢邊的青羽拾不得：會被趕下山兩天'],
    ['大風', '風大的時候吊橋過不去（看橋頭的風鈴竿）：等風小，或往東走石樑繞'],
    ['石屋坪', `石家石屋（崖蜜、借宿 ${SW3.lodge} 兩）、雪茶寮。獵戶阿岱收雪豹皮`],
    ['敵人', '鴟（東峰岩棚）、雪豹、披蓑獸（一天換一個地方，很兇）、欽原、夜裡上山的拜裂教朝聖客'],
    ['特產', '黑羽、密寫藥水、三危雪茶、鷹骨哨、崖蜜']])]);
  return p;
}; }
