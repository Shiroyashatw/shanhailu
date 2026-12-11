'use strict';
/* V2-QD 生活玩法收尾（docs/specs/SPEC-V2-LIFE.md 3.3b）：雞蛋的味性、8 道叫得出名字的菜、番薯丟進營火烤。
 * 菜的料用 items（一定要有的料）或 anyOf（每一組至少一樣，例如「魚＋蔥或薑」；craft.js craftMisses、recMats 認得）。
 * 客棧教：魚湯、蘿蔔燉肉、辣子肉（同山藥燉肉，只能學不能悟）；其餘五道料對了自己試得出來。 */
CK.peng.mats.egg = CK.peng.mats.egg || [['bao', 1], ['bu', 1]];

const CK_FISH = ['river_fish', 'fish_small', 'fish_carp', 'fish_eel', 'fish_silver'], CK_MEAT = ['meat', 'beast_meat'];
const CK_INN = { teach: { type: 'inn', cost: 4 }, learn: false }, CK_SELF = { learn: true };
// [id, 名字, 單字, 方子的欄位, 成品]
const CK_DISH = [
  ['r_ck_sp', '烤番薯', '薯', { main: 'bao', min: 2, method: 'kao', mats: { sweet_potato: 1 }, items: { sweet_potato: 1 }, src: CK_SELF },
    { sat: 30, cold: -5, v: 2, desc: '便宜頂飽，捧在手裡是熱的。營火邊就能烤，不用鍋。' }],
  ['r_ck_corn', '玉米餅', '餅', { main: 'bao', min: 2, method: 'kao', mats: { corn: 2 }, items: { corn: 2 }, yield: 2, src: CK_SELF },
    { sat: 30, v: 3, desc: '玉米磨了烙的餅，硬實，放得久，出遠門的乾糧。' }],
  ['r_ck_su', '粟餅', '粟', { out: 'bread', main: 'bao', min: 2, method: 'kao', mats: { millet: 2 }, items: { millet: 2 }, yield: 2, src: CK_SELF }, null],
  ['r_ck_fish', '魚湯', '魚', { main: null, min: 0, method: 'zhu', mats: {}, anyOf: [CK_FISH, ['scallion', 'ginger']], src: CK_INN },
    { sat: 25, cold: -10, fat: -8, v: 3, desc: '魚加蔥或薑熬的湯，鮮，喝了身子暖。三日就壞（加鹽不會）。' }],
  ['r_ck_luobo', '蘿蔔燉肉', '燉', { main: null, min: 0, method: 'zhu', mats: {}, anyOf: [CK_MEAT, ['radish']], src: CK_INN },
    { sat: 50, heal: 12, v: 6, desc: '蘿蔔吸了肉汁，飽、補，不膩。三日就壞（加鹽不會）。' }],
  ['r_ck_lazi', '辣子肉', '辣', { main: null, min: 0, method: null, mats: {}, anyOf: [CK_MEAT, ['chili']], src: CK_INN },
    { sat: 40, cold: -40, v: 6, desc: '辣椒炒的肉，一口下去從喉嚨燒到肚子。冬天、暴風雪趕路靠它。' }],
  ['r_ck_nangua', '南瓜粥', '粥', { main: null, min: 0, method: 'zhu', mats: { pumpkin: 1, millet: 1 }, items: { pumpkin: 1, millet: 1 }, src: CK_SELF },
    { sat: 60, heal: 8, v: 5, desc: '南瓜和粟熬的粥，稠，甜，頂飽又養人。三日就壞（加鹽不會）。' }],
  ['r_ck_yanbai', '醃白菜', '醃', { main: null, min: 0, lead: 'salt', method: 'yan', mats: { cabbage: 1 }, items: { cabbage: 1 }, yield: 3, src: CK_SELF },
    { sat: 20, v: 2, desc: '白菜抹鹽醃進缸裡，放得久。醃一次四份（白菜多出一份）。' }]
];
// 登記一道菜（各區的菜也叫這個：ckDish([id, 名字, 單字, 方子, 成品])；成品可以多帶別的物品欄位，例如 cure、buff，另給 eff 補一句效果的字；圖示自己加 ICONS.ck_xxx 與 16×16）
function ckDish([id, name, g, r, it]) {
  if (it) ITEMS[id] = Object.assign({ n: name, t: 'food', w: 1, ic: id.replace('r_', '') }, it);
  const eff = r.out ? '就是乾餅' : ['sat', 'heal', 'cold', 'fat'].filter(k => it[k]).map(k => ({ sat: '食 +', heal: '命 +', cold: '寒 −', fat: '疲累 −' }[k] + Math.abs(it[k]))).concat(it.eff || []).join('・');
  if (!CK.peng.recipes.find(x => x.id === id)) CK.peng.recipes.push(Object.assign({ id, grade: 'fan', name, g, lead: null, use: {}, eff }, r));
}
CK_DISH.forEach(ckDish);

/* ---------- 圖示（8×8；ck_ 開頭） ---------- */
Object.assign(ICONS, {
  ck_sp: [['....g...', '...oo...', '..okyo..', '.okyYyo.', '.okyyYo.', '.okkyko.', '..okko..', '...oo...'], { k: '#6a3040', y: '#f0c050', Y: '#e09a30', g: '#5fa04a' }],
  ck_corn: [['........', '..oooo..', '.oyyYyo.', 'oyYyyyYo', 'oyyyYyyo', 'oYyyyYyo', '.oyyyyo.', '..oooo..'], { y: '#e8c050', Y: '#b88030' }],
  ck_fish: [['..w..w..', '...w..w.', '.oooooo.', 'osfffsso', 'obsssgbo', '.obbbbo.', '..oooo..', '........'], { s: '#e8e0c8', f: '#a8b0b8', g: '#5fa04a', b: '#8a5a3a', w: '#d8e0e8' }],
  ck_luobo: [['..w..w..', '...w..w.', '.oooooo.', 'osmwwsmo', 'obwmswbo', '.obbbbo.', '..oooo..', '........'], { s: '#c8a070', m: '#8a4a2a', w: '#f4f0e8', b: '#5a4a6a' }],
  ck_lazi: [['........', '...g....', '..rrr.m.', '.rmrmmrm', 'oommrmmo', 'oppppppo', '.oooooo.', '........'], { r: '#e03a2a', m: '#9a4a2a', g: '#4a8a3a', p: '#e8e0d0' }],
  ck_nangua: [['..w..w..', '...w..w.', '.oooooo.', 'oaAaaAao', 'obaaaabo', '.obbbbo.', '..oooo..', '........'], { a: '#f0a040', A: '#f8d070', b: '#6a5a4a', w: '#e8e0d8' }],
  ck_yanbai: [['..oooo..', '.ollllo.', '.oyyyyo.', 'ojlyyljo', 'ojjjjjjo', 'ojJjjJjo', '.ojjjjo.', '..oooo..'], { l: '#7ab858', y: '#d8ecb0', j: '#8a5a36', J: '#6a4228' }]
});

/* ---------- 番薯丟進營火烤：身邊有燒著的營火，不用鍋、跑條短 ---------- */
const CK_ROAST = { mins: 10, xp: 2 };
function ckRoast() {
  if (S.over || S.arrest || !countItem('sweet_potato')) return false;
  if (!fireNear(P.x, P.y)) { log('要在燒著的營火旁邊才烤得了。', 'bad'); return false; }
  if (dangerNear()) { log('附近有敵人，沒辦法烤。', 'bad'); return false; }
  actRing(CK_ROAST.mins, '烤番薯', () => {
    if (!passTime(CK_ROAST.mins, {}) || !countItem('sweet_potato')) return;
    takeItems('sweet_potato', 1); addItem('r_ck_sp', 1); gainProf('peng', CK_ROAST.xp);
    if (!learned().includes('r_ck_sp')) learned().push('r_ck_sp');
    log(`你把番薯埋進火邊的熱灰裡，${CK_ROAST.mins} 分鐘後扒出來：烤番薯 ×1。`, 'good'); UI.refresh();
  });
  return true;
}
{ const ia0 = itemActs; itemActs = function (it) { const a = ia0(it); if (it.id === 'sweet_potato' && fireNear(P.x, P.y)) a.unshift(['ck_roast', '丟進營火烤']); return a; }; }
{ const ip0 = invPanel; invPanel = function () { ip0(); if (PANEL && PANEL.on) PANEL.on.ck_roast = function () { ckRoast(); }; }; }
