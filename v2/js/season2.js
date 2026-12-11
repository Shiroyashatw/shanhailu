'use strict';
/* V2-SE 四季的小事八件（docs/specs/SPEC-V2-CAL.md 第 4 節、第 7 節第 8、9 條）。每季兩件，只在那一季出現；新手村溪口村不出。
 *   春：春筍與春茶（青霧藥林、岔口的時令採集點）、出蟄（枯骨獸徑的獸頭十天又餓又兇，皮多一個「厚」）
 *   夏：納涼夜市（三鎮廣場 19–23 時：小吃攤、說書、套圈、乘涼的人）、螢火（灰窯原河邊與藥林的夜裡：抓螢火蟲、做螢火燈）
 *   秋：秋收（灰窯南郊稻田、鎮西北郊乾田，秋 1–12 日：割稻、打穀、挑擔；收完糧價降）、菌子季（藥林、腐骨沼深沼，雨後兩天）
 *   冬：圍爐（三鎮客棧冬夜：坐一晚，客人輪流講見聞與傳聞，自己也能講一段走過的路）、冰釣與鑿冰（冬 5–28 日各張有水的圖的冰面，暴風雪後冰厚；冰存進客棧冰窖，夏天賣）
 * 採集點走 gather.js（GN、LAYOUT）；其餘的擺設與人每格由 seSync 對一次（照 stir.js stirSync：想要的擺上去、不要的收回原樣）。
 * 臨時的人是 stDef 的角色，身上 e.seTag（哪一個）、e.seAt（站哪）、e.seR（晃多遠）；換圖前收掉，回來再補。
 * 存檔 S.se = { hv 秋收 { y, n, last }, ice { 鎮: 冰窖裡幾塊 }, holes { 圖:格: 哪個冬天鑿開的 }, cut { 圖:格: 哪天鑿過冰塊 }, fish { 圖:格: [日, 尾] },
 *   ff { 圖:格: 哪一夜抓過 }, lamps [螢火燈死的那天], tale 聽書的夜, hearth 圍爐的夜, told { 事: 年 }, yarn [圍爐講過的走過的路] }（缺了 seS 補）。
 * 物品：se_shoot 春筍、se_tea 春茶、se_mush_unk 不認得的菌子（it.mk = { ok, med, bad } 各幾朵）、se_mush_ok／med／bad、se_firefly、se_jar、se_fflamp、se_ice、
 *   夜市的 se_bingfen、se_skewer、se_douhua，套圈的 se_candy、se_doll。獸皮多一個欄位 hou（厚）。物件 1250–1262（art_season2.js）。
 * 測試鉤：window.SE_MUSH_FORCE（真＝菌子出來）、window.SE_YARN_FORCE（真／假＝圍爐講一段講得好不好，真也一定有人請酒）。 */

const SE = {
  TEA: 1.6,                                                  // 客棧收春茶的倍率（雜貨店照原價）
  ZHE: { days: 10, see: 3, hide: 1.5 },                      // 出蟄：春第 1–10 日；看得遠 3 格、追得遠一倍、出手 ×1.3（RAGE_MUL）；厚獸皮賣價 ×1.5
  NM: { from: 19, to: 23 },                                  // 納涼夜市
  TALE: { mins: 60, cost: 2 }, RING: { cost: 2, n: 3, p: [0.55, 0.3, 0.12], silver: 12 },
  FF: { mins: 20, n: [3, 5], lamp: 5, days: 3, light: 0.5 },  // 一次抓幾隻、幾隻做一盞燈、燈撐幾天、照明（火把 1）
  HV: { days: 12, goal: 6, jobs: { cut: ['割稻', 4, 18], thresh: ['打穀', 3, 15], carry: ['挑擔', 2, 10] }, cheap: [0.8, 0.9] },   // 春耕 4 小時 12 兩
  MUSH: { n: 3, know: 30, p: [['ok', 45], ['med', 25], ['bad', 30]] },
  ICE: { from: 5, to: 28, chisel: 60, got: 2, per: 4, bite: 0.6, sell: 8, thick: 1.5 },   // thick：暴風雪後冰厚，鑿冰的時間 ×1.5、冰塊多一塊
  HEARTH: { fat: 20, fav: 2, aff: 4, yarn: 5, wine: 0.35 }   // yarn：講得好旁邊的人熟幾點；wine：有人請一碗酒的機會
};
const SE_INNS = ['hy_inn', 'dy_inn', 'zx_inn'];
const SE_PLAZA = { wild: [84, 25], guandao: [30, 33], zhenxi: [53, 41] };   // 夜市擺在哪（三鎮的廣場）
const SE_FIELD = { wild: { r: [96, 46, 108, 52], n: '灰窯南郊的稻田' }, xibei: { r: [94, 52, 106, 66], n: '乾田' } };   // 秋收
const SE_GRAIN = ['bread', 'ration', 'millet', 'wheat', 'corn', 'rice', 'yam'];
const seSeason = () => TM.seasonOf(S.t), seDay = () => TM.dayOfSeason(S.t), seYear = () => TM.yearOf(S.t);
const seNight = () => Math.floor((S.t - 720) / 1440);   // 「這一夜」：正午到隔天正午算同一夜
function seS() {
  const s = S.se || (S.se = {});
  const D = { hv: null, ice: {}, holes: {}, cut: {}, fish: {}, ff: {}, lamps: [], tale: 0, hearth: 0, told: {}, yarn: [] };
  for (const k in D) if (s[k] === undefined) s[k] = D[k];
  return s;
}
const seOnce = (k) => { const t = seS().told; if (t[k] === seYear()) return false; t[k] = seYear(); return true; };

/* ---------- 物品、店、味性（舊版 js/ 不動，執行期補） ---------- */
Object.assign(ITEMS, {
  se_shoot: { n: '春筍', t: 'material', v: 2, w: 1, ic: 'se_shoot', desc: '開春才冒頭的嫩筍，剝了殼脆甜。烹食的料（鮮、飽）。' },
  se_tea: { n: '春茶', t: 'goods', v: 4, w: 0, ic: 'se_tea', desc: '野茶樹頭一撥的嫩芽。客棧收得比雜貨店好。' },
  se_mush_unk: { n: '不認得的菌子', t: 'food', v: 1, w: 0, ic: 'se_mush_unk', desc: '雨後採的一把菌子，有的能吃、有的入藥、有的有毒。採藥熟練夠了自己分得出，或拿給藥鋪的人看。吃之前想清楚。' },
  se_mush_ok: { n: '雞樅菌', t: 'food', v: 3, w: 0, ic: 'se_mush_ok', sat: 15, desc: '能吃的菌子，鮮得很。生吃也行，下鍋更好（鮮、補）。' },
  se_mush_med: { n: '赤芝', t: 'material', v: 6, w: 0, ic: 'se_mush_med', desc: '入藥的菌子（補、靈）。藥鋪收。' },
  se_mush_bad: { n: '白點毒傘', t: 'material', v: 1, w: 0, ic: 'se_mush_bad', desc: '紅傘白點的毒菌，吃了上吐下瀉。煉毒的料。' },
  se_firefly: { n: '螢火蟲', t: 'material', v: 1, w: 0, ic: 'se_firefly', desc: `夏夜抓的螢火蟲，入藥（安神、涼）。${SE.FF.lamp} 隻加一個空陶罐做得成一盞螢火燈。` },
  se_jar: { n: '空陶罐', t: 'tool', v: 2, w: 1, ic: 'se_jar', desc: '紮了透氣孔的小陶罐。夏夜抓螢火蟲要用；也是螢火燈的燈罩。' },
  se_fflamp: { n: '螢火燈', t: 'tool', v: 4, w: 1, ic: 'se_fflamp', desc: `陶罐裡關著一窩螢火蟲。照明比火把弱，但風吹不滅、雨也不怕。做好 ${SE.FF.days} 天蟲就死了。` },
  se_ice: { n: '冰塊', t: 'material', v: 1, w: 2, ic: 'se_ice', desc: '冬天河面鑿下來的冰。放在背包裡過一天就化了；存進客棧的冰窖，夏天拿出來賣給客棧或夜市，一塊好幾兩。' },
  se_bingfen: { n: '冰粉', t: 'food', v: 2, w: 0, ic: 'se_bingfen', sat: 10, fat: -6, desc: '夜市才有：一碗涼滑的冰粉，澆紅糖水。消暑解乏。' },
  se_skewer: { n: '烤魚串', t: 'food', v: 3, w: 0, ic: 'se_skewer', sat: 25, desc: '夜市才有：炭火烤的小魚串，撒了鹽和花椒。' },
  se_douhua: { n: '涼豆花', t: 'food', v: 2, w: 0, ic: 'se_douhua', sat: 15, heal: 4, desc: '夜市才有：井水鎮過的豆花，配黃豆和糖。' },
  se_candy: { n: '糖人', t: 'food', v: 1, w: 0, ic: 'se_candy', sat: 3, desc: '套圈套中的小獎：一支吹成小馬的糖人。' },
  se_doll: { n: '泥偶', t: 'goods', v: 6, w: 1, ic: 'se_doll', gift: 2, desc: '套圈套中的小獎：捏得憨憨的泥娃娃。送孩子正好。' }
});
Object.assign(SHL_DATA.ITEM_CLASS, { se_shoot: 'crop', se_mush_ok: 'crop', se_mush_med: 'herb', se_mush_bad: 'herb', se_firefly: 'herb' });
Object.assign(CK.peng.mats, { se_shoot: [['xian', 2], ['bao', 1]], se_mush_ok: [['xian', 3], ['bu', 1]] });
Object.assign(CK.yao.mats, { se_mush_med: [['bu', 2], ['ling', 1]], se_mush_bad: [['du', 2], ['mi', 1]], se_firefly: [['anshen', 1], ['liang', 1]] });
SHOPS.hy_market.stock.push(['se_jar', 4, 3]); if (SHOPS.dy_market) SHOPS.dy_market.stock.push(['se_jar', 4, 3]);
SHOPS.se_snack = { n: '夜市小吃攤', stock: [['se_bingfen', 8, 3], ['se_skewer', 8, 4], ['se_douhua', 8, 3]] }; SHOP_CASH.se_snack = 60;
// 客棧另外收春茶（比雜貨店好）；夏天客棧與夜市收冰塊
{ const B0 = buysMult; buysMult = function (sh, it) {
  const inn = SE_INNS.includes(sh);
  if ((inn || sh === 'se_snack') && !it.st) { if (inn && it.id === 'se_tea') return SE.TEA; if (it.id === 'se_ice') return seSeason() === 1 ? SE.ICE.sell : 0; }
  return B0(sh, it);
}; }
// 秋收完糧價降：秋第 13 日起到秋天結束；幫得夠多降兩成，不然一成
{ const SM0 = seasonMult; seasonMult = function (id, t) {
  const m = SM0(id, t), tt = t === undefined ? S.t : t;
  if (!SE_GRAIN.includes(id) || TM.seasonOf(tt) !== 2 || TM.dayOfSeason(tt) <= SE.HV.days) return m;
  const h = S.se && S.se.hv; return m * SE.HV.cheap[h && h.y === TM.yearOf(tt) && h.n >= SE.HV.goal ? 0 : 1];
}; }

/* ---------- 見聞（說書、圍爐講的） ---------- */
const SE_TALES = {
  c_se_qinghe: { cat: '地理', title: '青河改道', text: '夜市說書人拍了一下醒木：「灰窯原的小溪，早年是一條大河，叫青河。神墜那夜地動，河從藥林西邊改了道，留下今天這一線細水。老人說河底還沉著當年渡口的石獸，冬天水淺時看得見一隻耳朵。」' },
  c_se_kilnking: { cat: '人物', title: '窯王的女婿', text: '說書人講的段子：老窯王把女兒許給燒得出青釉的人。來了三十個窯工，燒出來全是灰的。最後一個是外鄉的啞巴，他把自己的血滴進釉裡，燒出一窯青。灰窯鎮的人到今天還說：青釉是拿命換的。' },
  c_se_wolfmoon: { cat: '異象', title: '狼月', text: '說書人壓低嗓子：「每逢開春出蟄那幾夜，月亮邊上會多一圈紅暈，叫狼月。枯骨獸徑的狼對著月亮叫，叫一聲，林子裡的鳥就往南飛一陣。獵戶說那是狼在數冬天裡餓死了幾個兄弟。」' },
  c_se_frost: { cat: '人物', title: '凍死的信差', text: '圍爐的客人說：前些年大雪封山，一個信差從渡陰關趕來，凍死在客棧門口，懷裡的信一個字都沒濕。拆開來看，是一封家書，寫著「勿念，今冬必歸」。客棧掌櫃到今天還留著那封信。' },
  c_se_icefish: { cat: '地理', title: '冰下的銀梭', text: '老漁人在爐邊說：銀梭這魚怪，冬天越冷越往淺處游。冰鑿開一個洞，牠以為是天光，自己就湊過來。所以冬天釣魚不用餌也行——只是手會凍掉。' },
  c_se_redsnow: { cat: '異象', title: '紅雪', text: '圍爐的獵戶說，他在渡陰關外見過下紅雪。雪落在手上是溫的，化了是一攤鐵鏽色的水。那年冬天關外的狼沒有一隻下山，大概都凍死了，也可能是被什麼吃了。' }
};
for (const id in SE_TALES) if (!SHL_LORE.CODEX[id]) SHL_LORE.CODEX[id] = SE_TALES[id];
const SE_TALE_IDS = { tale: ['c_se_qinghe', 'c_se_kilnking', 'c_se_wolfmoon'], hearth: ['c_se_frost', 'c_se_icefish', 'c_se_redsnow'] };
// 聽一段：還沒聽過的見聞先講；講完了就說一則傳聞；都沒有就是閒話
function seLore(kind) {
  const id = SE_TALE_IDS[kind].find(c => !(S.codex || []).includes(c));
  if (id) { loreAdd(id, kind === 'tale' ? '聽書' : '圍爐'); return SHL_LORE.CODEX[id].title; }
  const r = typeof rumorNew === 'function' && rumorNew();
  if (r) { log(`聽來一則${RUMOR_NAME[r.kind]}傳聞：${r.text}`, 'good'); return '傳聞'; }
  log(kind === 'tale' ? '說書人講了一段老掉牙的公案，底下的人照樣叫好。' : '爐邊的人東一句西一句，講的都是聽過的事。');
  return '';
}

/* ---------- 臨時的人 ---------- */
const SE_LOOK = {
  snack: { head: 'bun', hair: '#3a2a22', skin: 1, body: 'apron', cloth: '#8a5a3a', pants: '#4a4038' },
  teller: { head: 'beard', hair: '#d8d0c0', skin: 1, body: 'robe', cloth: '#3f5a7a', trim: '#d9b45a' },
  ring: { head: 'hat', hair: '#2a2622', skin: 2, body: 'tunic', cloth: '#7a5a8a', pants: '#3a3430', hat: '#c9a45a' },
  walk1: { head: 'long', hair: '#2a2622', skin: 0, body: 'dress', cloth: '#9a6a7a' },
  walk2: { head: 'short', hair: '#3a2a22', skin: 2, body: 'tunic', cloth: '#6a7a8a', pants: '#3a3430' },
  reap: { head: 'hat', hair: '#3a2a22', skin: 3, body: 'tunic', cloth: '#7a6a4a', pants: '#4a4038', hat: '#d8c070' },
  zhuang: { head: 'beard', hair: '#4a3a2a', skin: 2, body: 'robe', cloth: '#6a5a3a', trim: '#c9a45a' },
  guest1: { head: 'hood', hair: '#4a3a2a', skin: 2, body: 'tunic', cloth: '#5a6a3a', pants: '#4a3a2a' },
  guest2: { head: 'hat', hair: '#3a3530', skin: 1, body: 'robe', cloth: '#5a5a6a', hat: '#2a2733' },
  guest3: { head: 'bald', hair: '#2a2622', skin: 3, body: 'tunic', cloth: '#8a7a5a', pants: '#3a3430' }
};
Object.assign(DEF, {
  se_snack: stDef('se_snack', '小吃攤販', '夜市擺攤的', SE_LOOK.snack, ['冰粉、豆花，涼的熱的都有！', '烤魚串，剛上火！', '有冰塊的話我收，天熱。'], { shop: 'se_snack' }),
  se_teller: stDef('se_teller', '說書先生', '夜市說書的', SE_LOOK.teller, ['話說那年神墜……', '列位看官，坐下聽一段？', '欲知後事如何——'], { lvl: 2 }),
  se_ringman: stDef('se_ringman', '套圈的', '擺套圈攤的', SE_LOOK.ring, ['三個圈兩兩！套中就拿走！', '遠的那錠銀子，誰套得中？']),
  se_walk1: stDef('se_walk1', '乘涼的人', '出來乘涼的', SE_LOOK.walk1, ['夜裡涼快多了。', '去夜市轉轉。']),
  se_walk2: stDef('se_walk2', '乘涼的人', '出來乘涼的', SE_LOOK.walk2, ['白天熱得出不了門。', '聽說今晚說書講窯王。']),
  se_reap: stDef('se_reap', '割稻的', '秋收的人', SE_LOOK.reap, ['嘿——咻！', '今年穀子飽。', '腰都直不起來了。']),
  se_zhuang: stDef('se_zhuang', '莊頭', '管秋收的', SE_LOOK.zhuang, ['人手不夠，誰來都給工錢！', '趁天好趕緊收，下雨就爛在田裡了。'], { lvl: 3 }),
  se_guest1: stDef('se_guest1', '烤火的獵戶', '圍爐的客人', SE_LOOK.guest1, ['這雪再下，山就封了。', '去年冬天的狼，比今年的瘦。']),
  se_guest2: stDef('se_guest2', '烤火的行商', '圍爐的客人', SE_LOOK.guest2, ['坐，坐，爐邊暖。', '我給你講個渡陰關的事。']),
  se_guest3: stDef('se_guest3', '烤火的窯工', '圍爐的客人', SE_LOOK.guest3, ['窯火停了，人也就歇了。', '再添塊炭。'])
});
// 走到該站的地方，站著或在附近晃；偶爾冒一句
{ const T0 = stirTurn; stirTurn = function (e) {
  if (!e.seAt) return T0(e);
  if (e.st === 'h' || e.st === 'f') return false;
  const [x, y] = e.seAt, r = e.seR || 0;
  if (Math.abs(e.x - x) + Math.abs(e.y - y) > r) stepTo(e, x, y);
  else if (r && rnd() < 0.3) wander(e, x, y, r);
  else if (!P._away && rnd() < 0.015 && mdist(e, P) < 9) UI.emote(e, pick(DEF[e.def].lines));
  return true;
}; }
// 換圖前收掉（回來時 seSync 再補，不讓 outBack 把他們送到 DEF 的站位）
{ const G0 = gotoMap; gotoMap = function (id, x, y) { S.ents = S.ents.filter(e => !e.seTag); return G0(id, x, y); }; }

/* ---------- 擺在哪：找空地（四周八格都走得到，擺上去不截路；彼此隔一格） ---------- */
let SE_OB = null, SE_POS = {};
const seOpen = (x, y, used) => inb(x, y) && x > 1 && y > 1 && x < MW - 2 && y < MH - 2 && openCell(x, y) && !used.some(([a, b]) => Math.abs(a - x) <= 1 && Math.abs(b - y) <= 1)
  && DIRS.concat([[-1, -1], [1, -1], [-1, 1], [1, 1]]).every(([dx, dy]) => passable(x + dx, y + dy) && OB[K(x + dx, y + dy)] !== O.DOOR && !NODE_AT[K(x + dx, y + dy)]);
function seFind(cx, cy, n, R, ok, used) {
  const out = []; used = used || [];
  for (let r = 0; r <= R && out.length < n; r++) for (let dy = -r; dy <= r && out.length < n; dy++) for (let dx = -r; dx <= r && out.length < n; dx++) {
    if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue; const x = cx + dx, y = cy + dy;
    if (seOpen(x, y, used) && (!ok || ok(x, y))) { out.push([x, y]); used.push([x, y]); }
  }
  return out;
}
// 這張圖的位置只算一次（地圖重蓋就重算）
function sePos(name, f) { if (SE_OB !== OB) { SE_OB = OB; SE_POS = {}; SE_HAVE.clear(); } return SE_POS[name] || (SE_POS[name] = f()); }
// 夜市：兩個小吃攤、說書桌與兩條長板凳、套圈攤、三盞燈籠
const seNmPos = () => sePos('nm', () => { const [cx, cy] = SE_PLAZA[mapId()], u = []; const L = seFind(cx, cy, 9, 7, null, u); return { stall: L.slice(0, 2), tale: L[2], stool: L.slice(3, 5), ring: L[5], lamp: L.slice(6, 9) }; });
// 螢火：小溪兩岸三叢、藥林兩叢
const seFfPos = () => sePos('ff', () => {
  const u = [], bank = seFind(creekX(50) - 4, 50, 3, 10, (x, y) => Math.abs(x - creekX(y)) >= 3 && Math.abs(x - creekX(y)) <= 4, u);
  const a = AREAS.find(q => q[0] === '青霧藥林'); return bank.concat(a ? seFind(a[1] - 6, a[2] - 2, 2, 8, (x, y) => areaAt(x, y) === a, u) : []);
});
// 秋收：田裡的空地鋪稻田，邊上一個打穀桶
const seHvPos = () => sePos('hv', () => {
  const F = SE_FIELD[mapId()], [x0, y0, x1, y1] = F.r, cells = [];
  // 找一塊 8×4 大半是空地的角落，隔格擺（田埂走得過去）
  let bx = x0, by = y0, best = -1;
  for (let y = y0; y + 3 <= y1; y++) for (let x = x0; x + 7 <= x1; x++) { let n = 0; for (let j = 0; j < 4; j++) for (let i = 0; i < 8; i++) if (openCell(x + i, y + j) && passable(x + i, y + j)) n++; if (n > best) { best = n; bx = x; by = y; } }
  for (let j = 0; j < 4; j++) for (let i = 0; i < 8; i++) { const x = bx + i, y = by + j; if (openCell(x, y) && passable(x, y) && (x + y) % 2 === 0) cells.push([x, y]); }
  const u = cells.slice(), th = seFind(bx + 3, by + 5, 1, 4, null, u)[0] || seFind(bx + 3, by - 2, 1, 4, null, u)[0];
  return { paddy: cells, thresh: th, boss: th ? [th[0] + 1, th[1] + 1] : [x0, y1 + 1] };
});
// 冰面：灰窯原小溪西半邊的水上（西邊一格是站得住的岸）；別張有水的圖照錨點找岸邊的水格（四鄰有一格站得住的地），彼此隔開
const SE_ICE_AT = { guandao: [[57, 23], [58, 49], [57, 65]], xibei: [[34, 34], [89, 38], [13, 64]], zhangze: [[43, 22], [17, 30]], fuzhao: [[30, 16], [63, 12], [87, 18]], zhenxi: [[76, 9]] };
const seWet = (x, y) => inb(x, y) && (GR[K(x, y)] === G.WATER || GR[K(x, y)] === G.DEEP);
function seIceFind(cx, cy, used) {
  for (let r = 0; r <= 6; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
    if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue; const x = cx + dx, y = cy + dy, k = K(x, y);
    if (!seWet(x, y) || OB[k] || NODE_AT[k] || ROAD[k] || used.some(([a, b]) => Math.abs(a - x) + Math.abs(b - y) < 4)) continue;
    if (DIRS.some(([a, b]) => passable(x + a, y + b) && !seWet(x + a, y + b) && !OB[K(x + a, y + b)])) { used.push([x, y]); return [x, y]; }
  }
  return null;
}
const seIcePos = () => sePos('ice', () => {
  if (mapId() === 'wild') return [32, 38, 44, 50, 56, 62, 68, 74].map(y => [creekX(y) - 1, y]).filter(([x, y]) => GR[K(x, y)] === G.WATER && passable(x - 1, y) && !OB[K(x, y)]);
  const u = []; return (SE_ICE_AT[mapId()] || []).map(([x, y]) => seIceFind(x, y, u)).filter(Boolean);
});
// 冰厚：這個冬天下過暴風雪（過後那幾天或已經過去）：鑿得久、冰塊多一塊、大魚多
const seThick = () => typeof bzPh === 'function' && (bzPh() === 'after' || (bzLive() && (() => { const wd = SHL_TIME.wdayOf(S.t); return seSeason() === 3 && blizYear(S.seed >>> 0, Math.floor(wd / BZ_YD)).some(e => e.strikeEnd < wd); })()));
// 圍爐：客棧大堂一個炭盆
function seInnB() { const T = townHere(); if (!T) return null; return BLD.find(b => SE_INNS.includes(b.id) && bldOn(b)) || null; }
const seHearthPos = () => sePos('hearth', () => {
  const b = seInnB(); if (!b) return null; const [dx, dy] = b.doors[0];
  const free = (x, y) => !OB[K(x, y)] && !entAt(x, y) && !(P.x === x && P.y === y);
  const near = (x, y) => DIRS.concat([[-1, -1], [1, -1], [-1, 1], [1, 1]]).every(([a, c]) => passable(x + a, y + c) && OB[K(x + a, y + c)] !== O.DOOR);
  for (let r = 2; r < 9; r++) for (let yy = dy - r; yy <= dy - 2; yy++) for (let xx = dx - r; xx <= dx + r; xx++) if (inb(xx, yy) && BIN[K(xx, yy)] === BIDX[b.id] && free(xx, yy) && near(xx, yy) && xx !== dx) return { at: [xx, yy] };
  return null;
});

/* ---------- 每季開哪幾件 ---------- */
const seNmOn = () => seSeason() === 1 && hour() >= SE.NM.from && hour() < SE.NM.to && !!SE_PLAZA[mapId()];
const seFfOn = () => seSeason() === 1 && onWild() && (hour() >= 20 || hour() < 4) && !SHL_DATA.WX.PRECIP.includes(SHL_TIME.weatherHere(S.t));
const seHvOn = () => seSeason() === 2 && seDay() <= SE.HV.days && !!SE_FIELD[mapId()];
const seHearthOn = () => seSeason() === 3 && (hour() >= 19 || hour() < 5) && !!seInnB();
const seIceOn = () => seSeason() === 3 && seDay() >= SE.ICE.from && seDay() <= SE.ICE.to && (onWild() || !!SE_ICE_AT[mapId()]);
const seRain = (k) => SHL_DATA.WX.RAIN_KINDS.includes(SHL_TIME.weatherAt((SHL_TIME.wdayOf(S.t) - k) * 1440 + 720));
const seMushOn = () => !!window.SE_MUSH_FORCE || (seSeason() === 2 && (seRain(1) || seRain(2)));
const seWinter = () => seYear() * 4 + 3;
const seHv = () => { const s = seS(); if (!s.hv || s.hv.y !== seYear()) s.hv = { y: seYear(), n: 0, last: {} }; return s.hv; };

// 想要的擺設 [x, y, 物件, 變體] 與人 [tag, def, [x, y], 晃多遠]
function seWant() {
  const o = [], p = [], id = mapId();
  if (!outdoors() || id === 'xikou') return { o, p };
  if (seNmOn()) {
    const N = seNmPos();
    N.stall.forEach(([x, y], i) => { o.push([x, y, O.SE_NSTALL, i % 3]); p.push(['nm_snack' + i, 'se_snack', [x, y - 1], 0]); });   // 攤販站在攤子後頭（北邊）：跟說書先生（桌子北邊）不會搶同一格
    if (N.tale) { o.push([N.tale[0], N.tale[1], O.SE_TALE, 0]); p.push(['nm_teller', 'se_teller', [N.tale[0], N.tale[1] - 1], 0]); }
    N.stool.forEach(([x, y]) => o.push([x, y, O.SE_STOOL, 0]));
    if (N.ring) { o.push([N.ring[0], N.ring[1], O.SE_RING, 0]); p.push(['nm_ring', 'se_ringman', [N.ring[0] + 1, N.ring[1]], 0]); }
    N.lamp.forEach(([x, y]) => o.push([x, y, O.SE_NLAMP, 0]));
    const [cx, cy] = SE_PLAZA[id]; p.push(['nm_w1', 'se_walk1', [cx - 2, cy + 2], 4], ['nm_w2', 'se_walk2', [cx + 2, cy - 1], 4], ['nm_w3', 'se_walk1', [cx, cy + 3], 4]);
  }
  if (seFfOn()) for (const [x, y] of seFfPos()) if (seS().ff[id + ':' + K(x, y)] !== seNight()) o.push([x, y, O.SE_FFLY, 0]);
  if (seHvOn()) {
    const H = seHvPos(), n = seHv().n, cut = Math.round(H.paddy.length * Math.min(1, n / SE.HV.goal));
    H.paddy.forEach(([x, y], i) => o.push([x, y, O.SE_PADDY, i < cut ? 1 : 0]));
    if (H.thresh) o.push([H.thresh[0], H.thresh[1], O.SE_THRESH, 0]);
    p.push(['hv_boss', 'se_zhuang', H.boss, 0]);
    if (H.paddy.length) { const a = H.paddy[0], b = H.paddy[H.paddy.length - 1]; p.push(['hv_r1', 'se_reap', [a[0], a[1] + 1], 2], ['hv_r2', 'se_reap', [b[0], b[1] - 1], 2]); }
  }
  if (seHearthOn()) {
    const H = seHearthPos(); if (H) {
      const [x, y] = H.at; o.push([x, y, O.SE_BRAZIER, 0]);
      p.push(['hr_g1', 'se_guest1', [x - 1, y], 0], ['hr_g2', 'se_guest2', [x + 1, y], 0], ['hr_g3', 'se_guest3', [x, y - 1], 0]);
    }
  }
  if (seIceOn()) for (const [x, y] of seIcePos()) o.push([x, y, O.SE_ICE, seS().holes[id + ':' + K(x, y)] === seWinter() ? 1 : 0]);
  return { o, p };
}
// 對一次：擺上要的、收回不要的（只動自己擺的格）；人補上、收掉；夜裡的光
const SE_HAVE = new Map();   // 格 → 物件
function seSync() {
  if (!S || !P || S.over) return;
  if (SE_OB !== OB) { SE_OB = OB; SE_POS = {}; SE_HAVE.clear(); }
  const W = seWant(), want = new Map(W.o.map(([x, y, o, v]) => [K(x, y), [o, v]]));
  for (const [k, o] of SE_HAVE) if (!want.has(k) || want.get(k)[0] !== o) { if (OB[k] === o) { OB[k] = 0; delete OVAR[k]; } SE_HAVE.delete(k); }
  for (const [k, [o, v]] of want) {
    if (SE_HAVE.get(k) === o) { OVAR[k] = v; continue; }
    if (OB[k] || entAt(k % MW, (k / MW) | 0) || (P.x === k % MW && P.y === ((k / MW) | 0))) continue;
    OB[k] = o; OVAR[k] = v; SE_HAVE.set(k, o);
  }
  for (let i = LIGHTS.length - 1; i >= 0; i--) if (LIGHTS[i].se) LIGHTS.splice(i, 1);
  for (const [k, o] of SE_HAVE) if (ODEF[o].l) LIGHTS.push({ x: k % MW, y: (k / MW) | 0, r: ODEF[o].l, o: 0, se: 1 });
  const tags = new Set(W.p.map(q => q[0]));
  for (let i = S.ents.length - 1; i >= 0; i--) { const e = S.ents[i]; if (e.seTag && (!tags.has(e.seTag) || e.dead) && !(HEAD && HEAD.e === e)) S.ents.splice(i, 1); }
  if (P._away) return;
  for (const [tag, def, at, r] of W.p) {
    const e = S.ents.find(q => q.seTag === tag);
    if (e) { e.seAt = at; e.seR = r; continue; }
    const n = mkNpc(DEF[def]); n.seTag = tag; n.seAt = at; n.seR = r; n.x = at[0]; n.y = at[1]; S.ents.push(n); placeNear(n, at[0], at[1]);
  }
  if (W.p.some(q => q[1] === 'se_snack') && !S.shops.se_snack) { S.shops.se_snack = SHOPS.se_snack.stock.map(([id, n]) => ({ id, n })); shopCash('se_snack'); }
  seTell();
}
WK_SYNC.push(seSync);
// 每一件第一次碰上的那一年，日誌說一句
function seTell() {
  const s = seSeason(), d = seDay(), a = areaAt(P.x, P.y), an = a && a[0];
  if (seZheOn() && an === '枯骨獸徑' && seOnce('zhe')) log('開春了，枯骨獸徑的獸剛出蟄，餓了一冬，紅著眼到處找吃的。這幾天牠們看得遠、追得遠、下手也重——但皮最厚。', 'bad');
  if (onWild() && s === 0 && (an === '青霧藥林' || an === '野徑岔口') && seOnce('spring')) log('春雨過後，林子裡冒出了春筍，野茶樹也抽了新芽。春茶客棧收得好。', 'sys');
  if (s === 1 && seNmOn() && seOnce('nm:' + mapId())) log('天黑了，廣場上點起燈籠，夜市擺出來了：小吃攤、說書的、套圈的。晚上街上的人反而比白天多。', 'good');
  if (s === 1 && seFfOn() && seOnce('ff')) log('河邊的草叢裡亮起一片螢火。帶個空陶罐就抓得到。', 'sys');
  if (s === 2 && seHvOn() && seOnce('hv:' + mapId())) log(`秋收了，${SE_FIELD[mapId()].n}一片金黃。莊頭在找人手，工錢比春耕高。`, 'good');
  if (s === 2 && seMushOn() && onWild() && an === '青霧藥林' && seOnce('mush')) log('雨後，林子裡的菌子一下子冒出來了。能吃的、能入藥的、有毒的長在一起。', 'sys');
  if (s === 3 && seHearthOn() && BIN[K(P.x, P.y)] >= 0 && SE_INNS.includes(BLD[BIN[K(P.x, P.y)]].id) && seOnce('hearth:' + mapId())) log('冬夜，客棧大堂生了一盆炭火，幾個客人圍著烤火講古。', 'sys');
  if (s === 3 && seIceOn() && seIcePos().some(([x, y]) => Math.abs(P.x - x) + Math.abs(P.y - y) <= 5) && seOnce('ice')) log('河邊結了薄冰，河心的水還流著。岸邊有幾處冰面鑿得開：鑿下來的冰塊可以存進客棧的冰窖，夏天賣；鑿開的洞也能下竿。', 'sys');
}

/* ---------- 春筍與春茶、菌子：時令採集點（gather.js） ---------- */
Object.assign(GN, {
  [O.SE_SHOOT]: { item: 'se_shoot', kind: 'herb', when: { season: [0] } },
  [O.SE_TEA]: { item: 'se_tea', kind: 'herb', when: { season: [0] } },
  [O.SE_MUSH]: { item: 'se_mush_unk', kind: 'herb', seMush: 1 }
});
MAPS.wild.layout.青霧藥林.push([O.SE_SHOOT, 3], [O.SE_TEA, 2], [O.SE_MUSH, SE.MUSH.n]);
MAPS.wild.layout.野徑岔口.push([O.SE_SHOOT, 1], [O.SE_TEA, 1]);
if (MAPS.fuzhao && MAPS.fuzhao.layout.深沼) MAPS.fuzhao.layout.深沼.push([O.SE_MUSH, SE.MUSH.n]);
{ const NS0 = nodeShown; nodeShown = function (k) { const N = NODE_AT[k]; if (N && GN[N.o].seMush) return seMushOn(); return NS0(k); }; }
{ const GY0 = gatherYield; gatherYield = function (d) { return d.seMush ? seMushYield() : GY0(d); }; }
// 菌子：一次一兩朵，種類照權重擲；採藥熟練夠了直接認得，不夠就是「不認得的菌子」（混在一疊裡，記著各幾朵）
function seMushYield() {
  const n = ri(1, 2), know = perk('cai', SE.MUSH.know), got = {};
  for (let i = 0; i < n; i++) { const k = pickWt(SE.MUSH.p); got[k] = (got[k] || 0) + 1; if (know) addItem('se_mush_' + k, 1); else seUnkAdd(k, 1); }
  gainProf('cai', 6);
  log(know ? `採得${Object.keys(got).map(k => ITEMS['se_mush_' + k].n + ' ×' + got[k]).join('、')}。` : `採得不認得的菌子 ×${n}。分不出能不能吃（採藥 ${SE.MUSH.know} 才認得，或拿給藥鋪的人看）。`, 'good');
  if (know) seIdentify(true);
  return n;
}
function seUnk() { const it = P.inv.find(i => i.id === 'se_mush_unk'); if (it) seMk(it); return it; }
// 一疊的 mk 跟數量對齊（賣掉、丟掉幾朵：隨機少幾朵；別處加進來的：隨機補）
function seMk(it) {
  const m = it.mk || (it.mk = { ok: 0, med: 0, bad: 0 }), sum = () => m.ok + m.med + m.bad;
  while (sum() > it.n) { const ks = Object.keys(m).filter(k => m[k] > 0); m[pick(ks)]--; }
  while (sum() < it.n) m[pickWt(SE.MUSH.p)]++;
  return m;
}
function seUnkAdd(k, n) { const it = seUnk(); if (it) { it.n += n; it.mk[k] += n; } else P.inv.push({ id: 'se_mush_unk', n, mk: Object.assign({ ok: 0, med: 0, bad: 0 }, { [k]: n }) }); }
// 認出來：換成三種認得的菌子
function seIdentify(quiet) {
  const it = seUnk(); if (!it) return '';
  const m = seMk(it), idx = P.inv.indexOf(it); P.inv.splice(idx, 1);
  const out = []; for (const k of ['ok', 'med', 'bad']) if (m[k]) { addItem('se_mush_' + k, m[k]); out.push(ITEMS['se_mush_' + k].n + ' ×' + m[k]); }
  const t = `認出來了：${out.join('、')}。`; if (!quiet) log(t, 'good'); return t;
}
// 吃菌子：不認得的照那疊裡的比例擲；吃到毒的就病
function seEatMush(idx) {
  const it = P.inv[idx]; let k = it.id.replace('se_mush_', '');
  if (it.id === 'se_mush_unk') { const m = seMk(it); k = pickWt(Object.entries(m).filter(([, v]) => v > 0)); m[k]--; }
  removeItem(idx, 1);
  if (k === 'bad') { P.hp = Math.max(1, P.hp - 5); log('嚼下去有點發麻……肚子一陣絞痛。是毒菌！', 'bad'); sickCatch('fuji', 1, 'mush'); }
  else if (k === 'med') { P.sat = Math.min(100, P.sat + 5); P.hp = Math.min(maxHp(), P.hp + 5); log('苦得很，但吃下去身子一暖。是入藥的赤芝。', 'good'); }
  else { P.sat = Math.min(100, P.sat + ITEMS.se_mush_ok.sat); log('鮮！是能吃的雞樅菌。', 'good'); }
  passTime(2, { w: actW('item') }); UI.refresh();
}
{ const U0 = useItem; useItem = function (idx) {
  const it = P.inv[idx]; if (!it) return U0(idx);
  if (it.id === 'se_mush_unk' || it.id === 'se_mush_bad') return seEatMush(idx);
  if (it.id === 'se_fflamp') return seLampUse();
  return U0(idx);
}; }
{ const IA0 = itemActs; itemActs = function (it) {
  const a = IA0(it);
  if (it.id === 'se_mush_bad' && !a.some(x => x[0] === 'use')) a.unshift(['use', '吃']);
  if ((it.id === 'se_firefly' || it.id === 'se_jar') && countItem('se_firefly') >= SE.FF.lamp && countItem('se_jar')) a.unshift(['se_lamp', '做螢火燈']);
  return a;
}; }
{ const IP0 = invPanel; invPanel = function () { IP0(); if (PANEL && PANEL.on) PANEL.on.se_lamp = function () { seMakeLamp(); if (this.selIdx() < 0) this.sel = null; UI.refresh(); }; }; }
// 藥鋪的人認菌子（不收錢）
const SE_APOTH = ['hy_apoth', 'dy_apoth', 'zx_apoth'];
WK_TALK.push((e) => (SE_APOTH.includes(DEF[e.def].shop) && countItem('se_mush_unk') ? [{ act: 'se_mushid', label: '請他認菌子', extra: `不認得的菌子 ×${countItem('se_mush_unk')}・不收錢` }] : []));
WK_ON.se_mushid = function () { const t = seIdentify(); this.line = `「我看看……」他把菌子一朵朵翻過來。「${t.replace('認出來了：', '這些是')}毒的別吃。」`; UI.refresh(); };

/* ---------- 出蟄：枯骨獸徑的獸，春第 1–10 日 ---------- */
const seZheOn = () => onWild() && seSeason() === 0 && seDay() <= SE.ZHE.days && seYear() > 0;   // 元年開春不算（還沒過過冬，也讓新開局的頭幾天別太凶）
const seZheOk = (e) => !!(e && e.k === 'mon' && seZheOn() && e.lair !== undefined && LAIRS[e.lair] && LAIRS[e.lair].src && LAIRS[e.lair].src[0] === 'kugu' && FOE[e.mon] && FOE[e.mon].beast);
const seZhe = (e) => !e.dead && seZheOk(e);
// 主動：看得遠、聽得近
{ const N0 = notices; notices = function (e) {
  if (N0(e)) return true; if (!seZhe(e) || !playerOut()) return false;
  const d = mdist(e, P); return d <= HEAR + 1 || (d <= seeRange() + SE.ZHE.see && los(e.x, e.y, P.x, P.y));
}; }
// 追得遠：追人時把窩當成在半路（離窩的距離算一半）
{ const M0 = monTurn; monTurn = function (e) {
  if (!e.aw || !seZhe(e)) return M0(e);
  const hx = e.hx, hy = e.hy; e.hx = Math.round((hx + e.x) / 2); e.hy = Math.round((hy + e.y) / 2);
  try { return M0(e); } finally { e.hx = hx; e.hy = hy; }
}; }
// 下手重：出手 ×1.3（同首領狂怒的倍率）
{ const F0 = foeAct; foeAct = function (e) { if (!seZhe(e) || e.rage) return F0(e); e.rage = 1; try { return F0(e); } finally { delete e.rage; } }; }
{ const A0 = alertFoe; alertFoe = function (e, pack) { A0(e, pack); if (seZhe(e) && pack !== false) log(`剛出蟄的${FOE[e.mon].name}餓得眼都紅了，撲了過來！`, 'bad'); }; }
KILL_HOOKS.push((e) => { if (seZheOk(e)) e.zhe = 1; });
// 剝下來的獸皮多一個「厚」：背包裡另疊一疊，名字前加「厚」，賣價 ×1.5
let SE_HOU = 0;
{ const SD0 = skinDone; skinDone = function (e) { SE_HOU = e.zhe ? 1 : 0; try { return SD0(e); } finally { SE_HOU = 0; } }; }
{ const AI0 = addItem; addItem = function (id, n, st, q, lk, x) {
  if ((id !== 'hide' && id !== 'hide_fine') || st || lk || x) return AI0(id, n, st, q, lk, x);
  q = gradeOf({ id, q }); const hou = !!SE_HOU;
  const f = P.inv.find(i => i.id === id && !i.st && !i.lk && gradeOf(i) === q && !!i.hou === hou && !ixOf(i)); if (f) { f.n += n; return; }
  const it = { id, n }; if (q !== 'white') it.q = q; if (hou) it.hou = 1; P.inv.push(it);
}; }
{ const AN0 = afName; afName = function (it) { const n = AN0(it); return it && it.hou ? '厚' + n : n; }; }
SELL_MULTS.push((e, it) => (it.hou ? SE.ZHE.hide : 1));
// 畫：出蟄的獸眼睛冒紅光、嘴邊呼白氣
WK_FX.push((now, x0, y0, x1, y1) => {
  if (!seZheOn()) return;
  for (const e of S.ents) {
    if (e.k !== 'mon' || e.x < x0 - 1 || e.x > x1 + 1 || e.y < y0 - 1 || e.y > y1 + 1 || !seZhe(e)) continue;
    const p = rpos(e, now), sx = Math.round(p[0] * 16 - camx), sy = Math.round(p[1] * 16 - camy), f = (now / 260 + e.x) | 0, fx = e.fx < 0 ? 0 : 1;
    R(vg, 'rgba(255,60,40,.35)', sx + (fx ? 9 : 3), sy + 1, 4, 3); R(vg, '#ff4a3a', sx + (fx ? 10 : 4), sy + 2, 2, 1);
    R(vg, `rgba(236,240,244,${.25 + (f % 3) * .12})`, sx + (fx ? 14 : -2) + (f % 3) * (fx ? 1 : -1), sy + 4 - (f % 3), 3, 2);
  }
});

/* ---------- 納涼夜市：說書、套圈、小吃攤（攤販有店：se_snack） ---------- */
Object.assign(HB, { se_tale: ['scroll', '聽書'], se_ring: ['se_candy', '套圈'], se_mushid: ['se_mush_unk', '認菌子'], se_icein: ['se_ice', '存冰'], se_iceout: ['se_jar', '取冰'] });
WK_TALK.push((e) => {
  if (e.def === 'se_teller') { const done = seS().tale === seNight(); return [{ act: 'se_tale', label: '坐下聽一段', extra: done ? '今晚聽過了' : `${SE.TALE.mins / 60} 小時・${SE.TALE.cost} 兩`, dis: done || P.gold < SE.TALE.cost }]; }
  if (e.def === 'se_ringman') return [{ act: 'se_ring', label: '套圈', extra: `${SE.RING.n} 個圈 ${SE.RING.cost} 兩`, dis: P.gold < SE.RING.cost }];
  return [];
});
WK_ON.se_tale = function () { seTale(); this.line = '「列位看官，下回分解！」'; };
WK_ON.se_ring = function () { seRingPanel(); };
function seTale(go) {
  if (seS().tale === seNight()) return log('今晚的書聽過了。', 'bad');
  if (P.gold < SE.TALE.cost) return log(`銀兩不足（${SE.TALE.cost} 兩）。`, 'bad');
  if (!go) return actRing(SE.TALE.mins, '聽書', () => seTale(1));
  P.gold -= SE.TALE.cost; seS().tale = seNight();
  if (!passTime(SE.TALE.mins, { fat: -3 })) return;
  const t = seLore('tale'); log(`你在長板凳上坐下，聽了一段${t ? '「' + t + '」' : '書'}。`, 'good'); UI.refresh();
}
// 套圈：花兩兩買三個圈，每個圈挑近、中、遠；身法高準一點
function seRingP(i) { return clamp(SE.RING.p[i] + (attrVal('shen') - 10) * 0.02, 0.05, 0.9); }
function seRingThrow(i) {
  const st = seRingThrow.st; if (!st || st.left <= 0) return;
  st.left--; passTime(2, {});
  if (rnd() < seRingP(i)) {
    if (i === 0) { addItem('se_candy', 1); st.msg = '套中了！一支糖人。'; }
    else if (i === 1) { addItem('se_doll', 1); st.msg = '套中了！一個泥偶。'; }
    else { P.gold += SE.RING.silver; st.msg = `套中了遠處那錠銀子！+${SE.RING.silver} 兩。`; }
    st.won.push(st.msg); log(st.msg, 'good');
  } else st.msg = ['竹圈在瓶口轉了一圈，掉了出去。', '差一點。', '圈打在泥偶頭上彈開了。'][i];
}
function seRingPanel() {
  if (P.gold < SE.RING.cost) return log('銀兩不足。', 'bad');
  P.gold -= SE.RING.cost; seRingThrow.st = { left: SE.RING.n, msg: '', won: [] };
  const T = ['近處的瓶子（糖人）', '中間的泥偶', '遠處的小銀錠'];
  openPanel({ render() {
    const st = seRingThrow.st;
    const btn = st.left > 0 ? T.map((t, i) => optHTML({ act: 't' + i, label: t, extra: `中的機會 ${Math.round(seRingP(i) * 100)}%` })).join('')
      : optHTML({ act: 'again', label: `再買 ${SE.RING.n} 個圈`, extra: SE.RING.cost + ' 兩', dis: P.gold < SE.RING.cost }) + optHTML({ act: 'done', label: '不玩了' });
    return { title: `套圈<small>手上還有 ${st.left} 個圈</small>`, body: `<p class="note">${esc(st.msg || '竹圈握在手裡，地上的獎品遠近排開。身法越好越準。')}</p>${st.won.length ? `<p class="note">今晚套中：${esc(st.won.length + ' 樣')}</p>` : ''}<div class="opts">${btn}</div>` };
  }, on: { t0() { seRingThrow(0); }, t1() { seRingThrow(1); }, t2() { seRingThrow(2); },
    again() { if (P.gold < SE.RING.cost) return; P.gold -= SE.RING.cost; seRingThrow.st.left = SE.RING.n; seRingThrow.st.msg = ''; }, done() { closePanel(); UI.refresh(); } } });
}
// 撞攤子、說書桌、長板凳、套圈攤：找那個人
function seWho(def) { return S.ents.filter(e => e.def === def && !e.dead).sort((a, b) => mdist(a, P) - mdist(b, P))[0] || null; }
const SE_H = (act, t, st, off, need) => ({ how: '撞上去', act, t: t || '', st: st || '', off: !!off, need: need || '' });
ODEF[O.SE_NSTALL].hint = () => SE_H('買夜市的吃食', '', '冰粉、烤魚串、涼豆花，只有夜市有', !seWho('se_snack'));
ODEF[O.SE_NSTALL].use = () => { const e = seWho('se_snack'); if (e) UI.interact(e); else log('攤販不在。'); };
ODEF[O.SE_TALE].hint = ODEF[O.SE_STOOL].hint = () => { const d = seS().tale === seNight(); return SE_H('坐下聽書', '1 小時', d ? '今晚聽過了' : `${SE.TALE.cost} 兩・聽得到見聞或傳聞`, d, !d && P.gold < SE.TALE.cost ? `缺銀兩・聽一段 ${SE.TALE.cost} 兩` : ''); };
ODEF[O.SE_TALE].use = ODEF[O.SE_STOOL].use = () => seTale();
ODEF[O.SE_RING].hint = () => SE_H('套圈', '', `${SE.RING.n} 個圈 ${SE.RING.cost} 兩，套中有獎`, false, P.gold < SE.RING.cost ? `缺銀兩・${SE.RING.cost} 兩` : '');
ODEF[O.SE_RING].use = () => seRingPanel();

/* ---------- 螢火：抓螢火蟲、做螢火燈（照明 0.5、風吹不滅、幾天就死） ---------- */
ODEF[O.SE_FFLY].hint = (k) => SE_H('抓螢火蟲', SE.FF.mins + ' 分', '', !countItem('se_jar'), countItem('se_jar') ? '' : needItem('se_jar', '天星分號有賣'));
ODEF[O.SE_FFLY].use = (x, y, k) => seCatch(k);
function seCatch(k, go) {
  if (!countItem('se_jar')) return log(needLine('螢火草叢', needItem('se_jar')), 'bad');
  if (!go) return actRing(SE.FF.mins, '抓螢火蟲', () => seCatch(k, 1));
  if (!passTime(SE.FF.mins, {})) return;
  const n = ri(SE.FF.n[0], SE.FF.n[1]); seS().ff[mapId() + ':' + k] = seNight(); seSync(); addItem('se_firefly', n); gainProf('cai', 2);
  log(`你拿陶罐輕輕一兜，抓了 ${n} 隻螢火蟲。${countItem('se_firefly') >= SE.FF.lamp ? `（湊滿 ${SE.FF.lamp} 隻可以在背包裡做一盞螢火燈）` : ''}`, 'good'); UI.refresh();
}
function seMakeLamp() {
  if (countItem('se_firefly') < SE.FF.lamp || !countItem('se_jar')) return false;
  takeItems('se_firefly', SE.FF.lamp); takeItems('se_jar', 1); addItem('se_fflamp', 1); seS().lamps.push(day() + SE.FF.days); passTime(10);
  log(`你把 ${SE.FF.lamp} 隻螢火蟲關進陶罐，做成一盞螢火燈。蟲撐得了 ${SE.FF.days} 天。`, 'good'); return true;
}
LIGHT_NAME.ffly = '螢火燈';
function seLampUse() {
  const L = P.lights && P.lights.ffly; if (L && L.until > S.t) { lightAdd('ffly', 0); log('你用布把螢火燈蓋上。'); return; }
  const last = Math.max(...seS().lamps, day() + 1);   // 燈撐到最後一盞死掉那天清晨
  lightAdd('ffly', SE.FF.light, Math.max(10, (last - 1) * 1440 + 360 - S.t)); log('你掀開螢火燈的蓋布，一團青綠的光亮了起來。風再大也吹不滅。', 'good');
}
// 狂風吹滅火把（螢火燈照亮）
{ const LT0 = lightTick; lightTick = function () {
  LT0();
  const L = P && P.lights; if (L && L.torch && L.torch.until > S.t && outdoors() && wxWind().level >= 3) { delete L.torch; log('一陣狂風，火把被吹滅了。' + (countItem('se_fflamp') ? '螢火燈倒是不怕風。' : ''), 'bad'); }
}; }
// 畫：每叢身邊一片飄來飄去的螢光
{ const NL0 = nightLife; nightLife = function (now, hh, na, wx) {
  NL0(now, hh, na, wx);
  if (!S || SE_OB !== OB) return;
  for (const [k, o] of SE_HAVE) {
    if (o !== O.SE_FFLY) continue;
    const cx = (k % MW) * 16 + 8 - camx, cy = ((k / MW) | 0) * 16 + 4 - camy; if (cx < -40 || cy < -40 || cx > VW + 40 || cy > VH + 40) continue;
    for (let i = 0; i < 14; i++) {
      const t = now / 1600 + i * 1.3 + k, al = Math.max(0, Math.sin(now / 430 + i * 2.3 + k)) * Math.max(.4, na * 1.4); if (al < .08) continue;
      const sx = Math.round(cx + Math.sin(t) * 22 + Math.sin(t * 2.3) * 6), sy = Math.round(cy + Math.cos(t * .9) * 14 - 6);
      R(vg, `rgba(214,255,140,${al * .25})`, sx - 1, sy - 1, 3, 3); R(vg, `rgba(240,255,180,${Math.min(1, al)})`, sx, sy, 1, 1);
    }
  }
}; }

/* ---------- 秋收：割稻、打穀、挑擔，一天各一次 ---------- */
WK_TALK.push((e) => {
  if (e.def !== 'se_zhuang') return [];
  const h = seHv(); return Object.entries(SE.HV.jobs).map(([k, [n, hr, pay]]) => ({ act: 'se_hv_' + k, label: `${n}・${pay} 兩`, extra: h.last[k] === day() ? '今天做過了' : `${hr} 小時`, dis: h.last[k] === day() }));
});
// 三樣活各一個鈕（圖示不重複）
Object.assign(HB, { se_hv_cut: ['wheat', '割稻'], se_hv_thresh: ['bread', '打穀'], se_hv_carry: ['bag', '挑擔'] });
for (const k in SE.HV.jobs) WK_ON['se_hv_' + k] = function () { seHvDo(k); };
function seHvDo(k, go) {
  const h = seHv(), [n, hr, pay] = SE.HV.jobs[k];
  if (h.last[k] === day()) return log(`今天的${n}已經做過了。`);
  if (!go) return actRing(hr * 60, n, () => seHvDo(k, 1));
  if (!passTime(hr * 60, { fat: 4 })) return;
  h.last[k] = day(); h.n++; P.gold += pay; gainProf('nong', 3);
  const z = seWho('se_zhuang'); if (z) z.aff = Math.min(100, (z.aff || 0) + 2);
  log(`你${n}忙了 ${hr} 個時辰，莊頭點給你 ${pay} 兩。${h.n >= SE.HV.goal ? '今年的稻子收得差不多了。' : ''}`, 'good'); UI.refresh();
}
ODEF[O.SE_PADDY].hint = ODEF[O.SE_THRESH].hint = () => SE_H('找莊頭幫忙秋收', '', `割稻、打穀、挑擔，一天各一次・收了 ${seHv().n}/${SE.HV.goal}`, !seWho('se_zhuang'));
ODEF[O.SE_PADDY].use = ODEF[O.SE_THRESH].use = () => { const e = seWho('se_zhuang'); if (e) UI.interact(e); else log('莊頭不在。'); };

/* ---------- 圍爐：冬夜客棧，坐一晚到清晨（不用房錢、睡不好）：客人輪流講一段（見聞、大事、世間誌、傳聞，記進聽過的消息）；
 * 輪到你也可以講一段自己走過的路（guide.js 的 S.guide.mile）：講得好旁邊的人熟一點、鎮上好感小加、偶爾有人請一碗酒 ---------- */
ODEF[O.SE_BRAZIER].hint = () => { const d = seS().hearth === seNight(); return SE_H('圍爐坐一晚', '到清晨', d ? '今晚坐過了' : '不用房錢・客人輪流講古（見聞、傳聞）、你也能講一段，但睡不好', d); };
ODEF[O.SE_BRAZIER].use = () => seHearthAsk();
// 走過的路：新的在前，沒講過的優先
function seYarnList() {
  const m = (S.guide && S.guide.mile) || {}, s = seS();
  return Object.keys(m).filter(id => GDATA.MILE[id]).sort((a, b) => (s.yarn.includes(a) - s.yarn.includes(b)) || m[b] - m[a]);
}
function seHearthAsk() {
  if (seS().hearth === seNight()) return log('今晚已經在爐邊坐過了。');
  const M = seYarnList().slice(0, 3); if (!M.length) return seHearth();
  UI.choice('圍爐', '炭盆邊坐著幾個烤火的客人，輪流講著聽來的事。坐下來過一夜？輪到你的時候，也可以講一段自己走過的路。',
    [['坐下來聽', () => seHearth()]].concat(M.map(id => [`也講一段：「${GDATA.MILE[id].n}」${seS().yarn.includes(id) ? '（講過了）' : ''}`, () => seHearth(0, id)]), [['走開']]));
}
function seHearth(go, tell) {
  if (seS().hearth === seNight()) return log('今晚已經在爐邊坐過了。');
  const mins = ((360 - S.t % 1440) + 1440) % 1440 || 1440;
  if (!go) return actRing(mins, '圍爐夜話', () => seHearth(1, tell), { still: 1 });
  seS().hearth = seNight();
  const G = S.ents.filter(e => /^hr_g/.test(e.seTag || '') && !e.dead);   // 天亮客人就散了：先記下爐邊的人
  passTime(mins, { safe: 1 });
  P.fat = clamp(P.fat - SE.HEARTH.fat, 0, 100);
  const n = seHearthTales(), T = townHere(); if (T) favorAdd(SE.HEARTH.fav, '圍爐', T.id);
  const k = S.ents.find(e => e.k === 'npc' && !e.dead && DEF[e.def].inn && SE_INNS.includes(DEF[e.def].shop)); if (k) k.aff = Math.min(100, (k.aff || 0) + SE.HEARTH.aff);
  if (tell) seYarn(tell, G.concat(k ? [k] : []));
  log(`你在爐邊坐了一夜，聽客人講了 ${n} 段${tell ? '，自己也講了一段' : ''}，跟在場的人都混熟了。天亮了，腰有點酸——沒睡好。`, 'good'); UI.refresh();
}
// 客人輪流講：見聞（圍爐的老段子，講完了換鎮上閒談裡的）、剛過去的大事、世間誌、傳聞；最多三段（三個客人）
const SE_GUEST_N = ['烤火的獵戶', '烤火的行商', '烤火的窯工'];
function seHearthTales() {
  const N = S.npc, out = [], heard = (t) => N.heard.some(h => h.text === t);
  const put = (kind, text) => { N.heard.push({ d: day(), kind, text }); if (N.heard.length > 30) N.heard.shift(); out.push(text); };
  const cx = jwCx(), lore = SE_TALE_IDS.hearth.find(c => !cx.includes(c)) || (pick(JW_TALK.filter(t => !cx.includes(t[1]))) || [])[1];
  if (lore && loreAdd(lore, '圍爐')) out.push(`「${SHL_LORE.CODEX[lore].title}」（記進見聞錄）`);
  const h = S.evt && S.evt.hist && S.evt.hist[0], ht = h && `${TW_NAME[h.town] || ''}那場${EVT_DEFS[h.key] ? EVT_DEFS[h.key].n : '大事'}，${String(h.line || h.name || '').replace(/^【[^】]*】/, '')}`;
  if (ht && day() - h.d1 <= 30 && !heard(ht)) put('evt', ht);
  const c = N.chron.slice(-10).reverse().map(r => '聽說' + chronText(r) + '。').find(t => !heard(t)); if (c && out.length < 3) put('people', c);
  while (out.length < 3) { const r = rumorNew(); if (!r) break; out.push(r.text); }
  out.forEach((t, i) => log(`${SE_GUEST_N[i]}講了一段：${t}`, 'npc'));
  if (!out.length) log('爐邊的人東一句西一句，講的都是聽過的事。');
  return out.length;
}
// 你講一段：口才、說服熟練；講過的再講就沒人愛聽；暗路的事講得再好，爐邊也冷下來。G：爐邊的客人與掌櫃（講得好熟一點）
const SE_YARN_SAY = { live: '頭一回在野地裡過夜，火一滅，四面八方都是眼睛。', roam: '揹著委託單走遍灰窯原，鞋底磨穿了兩雙。', yi: '頭一爐藥熬糊了，滿屋子苦味，三天散不掉。',
  jiang: '礦道裡一鎬下去，火星子濺了一臉，耳朵嗡嗡響了半天。', lie: '那頭畜生到死都瞪著你，剝皮的時候手還在抖。', jun: '在破曉的名冊上按了手印，墨還沒乾就被叫上了城牆。',
  shang: '銀子在手上過了一圈又一圈，才知道錢比人好說話。', an: '那天夜裡手伸進別人的口袋，心跳得比打更的梆子還響。' };
const seYarnP = (again) => clamp(0.4 + profLv('shuo') * 0.01 + (attrVal('kou') - 10) * 0.03 + (again ? -0.3 : 0.15), 0.1, 0.9);
function seYarn(id, G) {
  const M = GDATA.MILE[id]; if (!M) return '';
  const s = seS(), again = s.yarn.includes(id), life = id.split('_')[0], f = window.SE_YARN_FORCE;
  if (!again) s.yarn.push(id);
  const good = f !== undefined ? !!f : rnd() < seYarnP(again); G = G || S.ents.filter(e => /^hr_g/.test(e.seTag || '') && !e.dead);
  log(`輪到你了。你講起「${M.n}」那時候的事：${SE_YARN_SAY[life] || ''}`, 'npc');
  if (!good) { log(again ? '爐邊有人打了個呵欠：「這段上回聽你講過了。」' : '你講得結結巴巴，爐邊的人客氣地點點頭，接著烤火。'); return 'flat'; }
  if (life === 'an') { G.forEach(e => { e.aff = Math.max(-100, (e.aff || 0) - 2); }); log('你講得活靈活現，爐邊卻一下子靜了。有人往旁邊挪了挪凳子。', 'bad'); return 'dark'; }
  G.forEach(e => { e.aff = Math.min(100, (e.aff || 0) + SE.HEARTH.yarn); }); const T = townHere(); if (T) favorAdd(1, '圍爐講古', T.id);
  const wine = f !== undefined ? !!f : rnd() < SE.HEARTH.wine;
  if (wine) { P.fat = clamp(P.fat - 5, 0, 100); P.sat = Math.min(100, P.sat + 3); }
  log(`爐邊的人聽得入神，講完一陣叫好。${wine ? '行商一拍大腿，喊夥計給你篩了一碗熱酒。' : ''}`, 'good'); return wine ? 'wine' : 'good';
}

/* ---------- 冰釣與鑿冰：冬第 5–28 日，灰窯原小溪的冰面 ---------- */
const seIceTool = () => ['pickaxe', 'hoe'].find(id => ITEMS[id] && countItem(id)) || null;
const seIceKey = (k) => mapId() + ':' + k;
const seHole = (k) => seS().holes[seIceKey(k)] === seWinter();
const seIceLeft = (k) => { const u = seS().fish[seIceKey(k)]; return SE.ICE.per - (u && u[0] === gday() ? u[1] : 0); };
ODEF[O.SE_ICE].hint = (k) => {
  const th = seThick(), hr = th ? '1.5 小時' : '1 小時', got = SE.ICE.got + (th ? 1 : 0);
  if (!seHole(k)) return SE_H('鑿冰洞', hr, `鑿下 ${got} 塊冰${th ? '・暴風雪後冰厚，大魚多' : ''}`, !seIceTool(), seIceTool() ? '' : needItem('pickaxe', '鐵鋪打得出'));
  const cut = seS().cut[seIceKey(k)] === day();
  return SE_H('冰釣、鑿冰塊', '', `冰洞今天還有 ${Math.max(0, seIceLeft(k))} 尾${th ? '・冰厚，大魚多' : ''}${cut ? '・冰塊今天鑿過了' : ''}`, false, !fishRod() && (cut || !seIceTool()) ? needItem('rod_bamboo') : '');
};
ODEF[O.SE_ICE].use = (x, y, k) => {
  if (!seHole(k)) return seChisel(k);
  const o = [[fishRod() ? `冰釣（冰洞還有 ${Math.max(0, seIceLeft(k))} 尾）` : `冰釣（${needItem('rod_bamboo')}）`, fishRod() ? () => seIceFish(k) : null]];
  if (seS().cut[seIceKey(k)] !== day()) o.push([seIceTool() ? `鑿冰塊（${seThick() ? '1.5 小時' : '1 小時'}・${SE.ICE.got + (seThick() ? 1 : 0)} 塊）` : `鑿冰塊（${needItem('pickaxe', '鐵鋪打得出')}）`, seIceTool() ? () => seChisel(k) : null]);
  if (o.filter(q => q[1]).length === 1) return o.find(q => q[1])[1]();
  UI.choice('冰洞', '鑿開的冰洞，底下黑沉沉的河水。', o);
};
// 撞冰面：水格的冰（game.js tryMove 撞水會先說過不去，fish.js 會下竿）先接住
{ const TM0 = tryMove; tryMove = function (dx, dy, atk) {
  const x = P.x + dx, y = P.y + dy;
  if (S && !S.over && !S.arrest && inb(x, y) && OB[K(x, y)] === O.SE_ICE && !entAt(x, y)) { P.face = [dx, dy]; if (dx) P.fx = dx; stopHold(); objBump(x, y); return false; }
  return TM0(dx, dy, atk);
}; }
function seChisel(k, go) {
  const tool = seIceTool(); if (!tool) return log(needLine('冰面', needItem('pickaxe', '鐵鋪打得出')), 'bad');
  if (seHole(k) && seS().cut[seIceKey(k)] === day()) return log('這個冰洞今天鑿過冰塊了。');
  const th = seThick(), mins = Math.round(SE.ICE.chisel * (th ? SE.ICE.thick : 1)), got = SE.ICE.got + (th ? 1 : 0);
  if (!go) return actRing(mins, seHole(k) ? '鑿冰塊' : '鑿冰洞', () => seChisel(k, 1));
  if (!passTime(mins, { fat: th ? 5 : 3 })) return;
  const first = !seHole(k); seS().holes[seIceKey(k)] = seWinter(); seS().cut[seIceKey(k)] = day(); seSync(); addItem('se_ice', got);
  log(`${first ? '你用' + ITEMS[tool].n + '一下一下鑿開了冰面，露出黑沉沉的' + (th ? '河水。暴風雪過後冰厚了一倍，鑿得手都麻了。' : '河水。') : '你沿著冰洞的邊鑿了一圈。'}鑿下 ${got} 塊冰。冰塊過一天就化，要存就趕緊送去客棧的冰窖。`, 'good'); UI.refresh();
}
// 冰釣：接 fish.js 的上鉤與拉竿；魚偏冬天的（銀梭多、肥鯉少）
const SE_ICE_FISH = [['fish_small', 30], ['river_fish', 35], ['fish_silver', 25], ['fish_carp', 10]];
const SE_ICE_FISH_THICK = [['fish_small', 10], ['river_fish', 30], ['fish_silver', 35], ['fish_carp', 25]];   // 冰厚：魚躲在深處，上來的多是大的
function seIceFish(k, go) {
  if (!fishRod()) return log(needLine('冰洞', needItem('rod_bamboo')), 'bad');
  if (seIceLeft(k) <= 0) return log('這個冰洞今天釣不到了，魚都散了。');
  const mins = 30; if (!go) return actRing(mins, '冰釣', () => seIceFish(k, 1));
  if (!passTime(mins, { fat: 2 })) return;
  const bait = fishBaitId(), f = window.FISH_FORCE && window.FISH_FORCE.bite;
  if (!(f !== undefined ? f : rnd() < SE.ICE.bite * (bait ? 1 : 0.8))) { gainProf('diao', 1); log('冰洞裡的浮漂一動也不動，手倒是凍僵了。'); UI.refresh(); return; }
  if (bait) takeItems(bait, 1);
  const u = seS().fish, key = seIceKey(k); u[key] = [gday(), (u[key] && u[key][0] === gday() ? u[key][1] : 0) + 1];
  const id = (window.FISH_FORCE && window.FISH_FORCE.id) || pickWt(seThick() ? SE_ICE_FISH_THICK : SE_ICE_FISH);
  if (FISH_KINDS[id] && FISH_KINDS[id].big) fishFight(id, null); else fishLand(id, null);
}
// 冰窖：客棧掌櫃收著，記數量；夏天客棧、夜市收冰
WK_TALK.push((e) => {
  const d = DEF[e.def], T = townHere(); if (!d.inn || !SE_INNS.includes(d.shop) || !T) return [];
  const o = [], n = seS().ice[T.id] || 0;
  if (countItem('se_ice')) o.push({ act: 'se_icein', label: `存冰進冰窖 ×${countItem('se_ice')}`, extra: `冰窖裡有 ${n} 塊・不收錢` });
  if (n) o.push({ act: 'se_iceout', label: '從冰窖取冰', extra: `冰窖裡 ${n} 塊・${seSeason() === 1 ? '夏天賣給客棧或夜市' : '拿出來一天就化'}` });
  return o;
});
WK_ON.se_icein = function () { const T = townHere(), n = countItem('se_ice'); if (!n) return; takeItems('se_ice', n); seS().ice[T.id] = (seS().ice[T.id] || 0) + n; this.line = `「${n} 塊，記下了。冰窖裡現在 ${seS().ice[T.id]} 塊，夏天來取。」`; log(`你把 ${n} 塊冰存進${T.name}客棧的冰窖。`, 'good'); UI.refresh(); };
WK_ON.se_iceout = function () { const T = townHere(), n = seS().ice[T.id] || 0; if (!n) return; seS().ice[T.id] = 0; addItem('se_ice', n); this.line = `「${n} 塊，都給你了。天熱，趁早出手。」`; log(`你從冰窖取出 ${n} 塊冰。`, 'good'); UI.refresh(); };

/* ---------- 天亮：冰塊化掉、螢火燈的蟲死了 ---------- */
{ const D0 = dawn; dawn = function () {
  D0(); if (!outdoors() || !S || S.over) return;
  const n = countItem('se_ice'); if (n) { takeItems('se_ice', n); log(`背包裡的 ${n} 塊冰化成了一攤水。`, 'bad'); }
  const s = seS(); s.lamps = s.lamps.filter(d => d > day()).slice(-countItem('se_fflamp'));
  const dead = countItem('se_fflamp') - s.lamps.length;
  if (dead > 0) { takeItems('se_fflamp', dead); if (P.lights && P.lights.ffly && !countItem('se_fflamp')) lightAdd('ffly', 0); log('螢火燈裡的蟲都死了，罐子也被你扔了。', 'bad'); }
}; }

/* ---------- 說明 ---------- */
HELP_CAT['四季的事'] = 1;
HELP_GROUP[1].push('四季的事');
HELP_LEAD['四季的事'] = '每季只有那一季才有的小事：春筍春茶、出蟄、夜市、螢火、秋收、菌子、圍爐、冰釣。日誌會在你第一次碰上時說一句。';
{ const HP0 = helpPages; helpPages = function () {
  const p = HP0();
  p.push(['四季的事', kv([
    ['春筍與春茶', '春天，青霧藥林、野徑岔口多了春筍和野茶樹（閃星的採集點）。春筍是烹食的料（鮮、飽）；春茶賣給三鎮的客棧，比雜貨店多收六成'],
    ['出蟄', `春第 1–${SE.ZHE.days} 日（元年除外），枯骨獸徑的獸剛出蟄（眼冒紅光、呼白氣）：看得遠、追得遠一倍、出手重三成。這幾天剝下的獸皮是「厚獸皮」，賣價 ×${SE.ZHE.hide}`],
    ['納涼夜市', `夏天每晚 ${SE.NM.from}–${SE.NM.to} 時，灰窯鎮水井廣場、渡陰關關市廣場、鎮西城鐘鼓樓前擺夜市：小吃攤賣冰粉、烤魚串、涼豆花（只有夜市有）；說書先生一段 ${SE.TALE.cost} 兩、坐一個時辰，聽得到見聞或傳聞；套圈 ${SE.RING.n} 個圈 ${SE.RING.cost} 兩，身法越好越準`],
    ['螢火', `夏夜（20 時到 4 時、沒下雨），灰窯原小溪邊與藥林有幾叢螢火。帶空陶罐（天星分號 3 兩）撞上去抓，一次 ${SE.FF.n[0]}–${SE.FF.n[1]} 隻（入藥）。${SE.FF.lamp} 隻加一個罐子在背包裡做螢火燈：照明比火把弱，但狂風吹不滅；${SE.FF.days} 天後蟲死了燈就沒了`],
    ['秋收', `秋第 1–${SE.HV.days} 日，灰窯南郊的稻田、鎮西北郊的乾田在收稻。找莊頭：割稻 4 小時 18 兩、打穀 3 小時 15 兩、挑擔 2 小時 10 兩，一天各一次。秋收過後糧價降一成，幫滿 ${SE.HV.goal} 次降兩成，到秋天結束`],
    ['菌子季', `秋天下過雨的隔天、後天，青霧藥林與腐骨沼深沼冒出菌子。採藥 ${SE.MUSH.know} 以前分不出來（背包裡是「不認得的菌子」），拿給藥鋪的人看就認得：雞樅菌能吃、赤芝入藥、白點毒傘吃了鬧肚子`],
    ['圍爐', '冬夜（19 時到清晨）三鎮客棧的大堂生炭盆。撞炭盆坐一晚到清晨（不用房錢、睡不好）：客人輪流講見聞、大事、傳聞，記進聽過的消息；你也能講一段自己走過的路，講得好有人請酒'],
    ['冰釣與鑿冰', `冬第 ${SE.ICE.from}–${SE.ICE.to} 日，灰窯原小溪、官道河谷、西北郊、瘴澤與腐骨沼、鎮西池塘有可鑿的冰面（暴風雪後冰厚：鑿得久、多一塊、大魚多）。要礦鎬或鋤頭鑿洞（1 小時、冰塊 ${SE.ICE.got} 塊），之後在冰洞冰釣（一洞一天 ${SE.ICE.per} 尾，銀梭多）、一天再鑿一次冰塊。冰塊過一天就化：存進客棧冰窖（找掌櫃），夏天取出來賣給客棧或夜市，一塊約 ${SE.ICE.sell} 兩`]])]);
  return p;
}; }
