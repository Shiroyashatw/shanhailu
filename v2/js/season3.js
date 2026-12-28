'use strict';
/* V2-TE 四季的小事其餘七件＋施粥的擴充（docs/specs/SPEC-V2-CAL.md 第 4 節）。做法照 season2.js：擺設與臨時的人每格由 s3Sync 對一次（WK_SYNC），
 * 位置借 season2 的 seFind／sePos，第一次碰上那一年在日誌說一句（seOnce）。新手村溪口村不出。
 *   春：放牲（枯柳村、鹽井村、瘴口村、灰窯田邊：牛羊吃草；跑丟一頭時主人頭上「！」，循蹄印找回來，或牽去賣給收贓的）、
 *       化雪泥路（春第 1–6 日官道、灰窯原野外、鎮西北郊的土路：路面泥濘、腳程慢；官道乘黃車誤點、路邊陷住的車：幫忙推、或趁亂摸貨）
 *   夏：蟬蛻與蛇（灰窯原的林子：蟬蛻採集點；草叢裡的蛇，靠近會咬，打得到蛇肉、蛇膽）、洗衣埠的閒話（灰窯鎮西小溪、渡陰關石橋邊，白天：站旁邊聽，一天一次；
 *       說的多半是當下的世道：大事、城況、鎮上的動靜、物價、節、最近的案子、你的名聲，說到你時提示鎮上怎麼看你）
 *   秋：囤冬（三鎮秋第 13–30 日：柴、糧、乾貨一天天漲；委託榜多兩張代送單；廣場柴垛、挑擔的人）、
 *       候鳥過境（秋第 10–20 日：天上雁陣、水邊鳥群；靠近會驚飛，帶弓射得到鳥肉與羽毛，羽毛做翎羽箭）
 *   冬：狼群下山（冬第 15–30 日：村外夜裡的狼眼、羊圈；守圈一夜打退兩波狼；沒人守的夜裡羊圈可能被咬，村子好感掉）、
 *       施粥（鎮西城神龕的粥鍋：冬天施粥時排隊的人多了；捐糧、幫忙舀粥）
 * 存檔 S.se.s3 = { stray 跑丟的牲口 { p, m, d, x, y, kind, st, trail }, carts { 日:i: 做過什麼 }, snake { 圖:格: 採集日 }, wash 聽過閒話的採集日, gos [聽過的固定閒話], gk [聽過的世道閒話的鍵], cases [最近的案子 { d, town, who, seen }], fame [你的名聲 { d, n, why, town }],
 *   birds { 圖:格: 採集日 }, hq { 鎮: 貼單的日 }, watch 守圈中 { key, m, night, wave, next }, guard { 地: 守過的夜 }, bit { 地: 被咬的日 }, ladle 舀過粥的那一頓 }（缺了 s3S 補）。
 * 物品：s3_chantui 蟬蛻、s3_snake_meat 蛇肉、s3_snake_gall 蛇膽、s3_xionghuang 雄黃、s3_bird 鳥肉、s3_feather 羽毛、s3_arrow 翎羽箭。物件 1380–1387（art_season3.js）。
 * 測試鉤：window.S3_FORCE = { roll 固定擲骰, stray 真＝今天一定跑一頭 }；ACT_FAST 下蛇咬、泥路的腳程與誤點、陷住的車、夜裡的狼都關著，S3_FORCE 打開。 */

const S3 = {
  HERD: { from: 7, to: 18, stray: 0.5, pay: 15, aff: 8, fav: 2, sell: 45, track: 30, p: [0.55, 0.008] },   // 找牲口：追蹤擲 0.55＋追蹤熟練 ×0.008
  MUD: { days: 6, pace: 0.75, coach: 1.5, push: 60, pay: [8, 14], li: [0.45, 0.05] },                      // 泥路：腳程 ×0.75、乘黃車 ×1.5；推車擲 0.45＋（膂力−10）×0.05
  SNAKE: { near: 0.35, grass: 0.004, boots: 0.5, xh: 0.3, dmg: 4, kill: 10 },
  WASH: { from: 8, to: 17, mins: 30 },
  HOARD: { from: 13, top: 1.3, dry: 1.3 },
  BIRD: { from: 10, to: 20, mins: 10 },
  WOLF: { from: 15, waves: [3, 2], pay: 20, fav: 3, bite: 0.3 },
  ZHOU: { q: 4, mins: 60, fav: 2 }
};
const s3Live = () => !window.ACT_FAST || !!window.S3_FORCE;
const s3Roll = () => (window.S3_FORCE && typeof S3_FORCE.roll === 'number' ? S3_FORCE.roll : rnd());
function s3S() {
  const s = seS(), x = s.s3 || (s.s3 = {});
  const D = { stray: null, carts: {}, snake: {}, wash: -1, gos: [], gk: [], cases: [], fame: [], birds: {}, hq: {}, watch: null, guard: {}, bit: {}, ladle: -1 };
  for (const k in D) if (x[k] === undefined) x[k] = D[k];
  return x;
}
// 村子：放牲的草地、冬天的羊圈（地點代號、名字、中心）；村子的好感算到哪個鎮
const S3_VIL = { xibei: [['kuliu', '枯柳村', 62, 63], ['yanjing', '鹽井村', 40, 48]], zhangze: [['zhangkou', '瘴口村', 75, 12]], wild: [['tianbian', '灰窯田邊', 101, 60]] };
const S3_VTOWN = { xibei: 'zhenxi', zhangze: 'zhenxi', wild: 'huiyao' };
const s3Vil = (key) => { for (const m in S3_VIL) { const v = S3_VIL[m].find(q => q[0] === key); if (v) return { m, key, n: v[1], c: [v[2], v[3]] }; } return null; };

/* ---------- 物品、店、藥性與味性（舊版 js/ 不動，執行期補） ---------- */
Object.assign(ITEMS, {
  s3_chantui: { n: '蟬蛻', t: 'material', v: 3, w: 0, ic: 's3_chantui', desc: '夏天樹幹上蟬脫下的殼，輕得一吹就飛。入藥（涼、安神）。藥鋪收。' },
  s3_snake_meat: { n: '蛇肉', t: 'material', v: 3, w: 1, ic: 's3_snake_meat', desc: '剝了皮的草蛇肉，白嫩。烹食的料（鮮、補）。' },
  s3_snake_gall: { n: '蛇膽', t: 'material', v: 6, w: 0, ic: 's3_snake_gall', desc: '一顆墨綠的蛇膽，苦得很。入藥（涼、化毒）。' },
  s3_xionghuang: { n: '雄黃', t: 'tool', v: 6, w: 0, ic: 's3_xionghuang', desc: '一包橘黃的雄黃粉。帶在身上，夏天草叢裡的蛇聞了就躲：被咬的機會少七成。也能入藥（化毒）。' },
  s3_bird: { n: '鳥肉', t: 'material', v: 3, w: 1, ic: 's3_bird', desc: '秋天過境的水鳥，肥。烹食的料（鮮、飽）。' },
  s3_feather: { n: '水鳥羽毛', t: 'material', v: 1, w: 0, ic: 's3_feather', desc: '水鳥的翎羽，又直又硬。三根加一根柴在背包裡做得成五支翎羽箭。' },
  s3_arrow: { n: '翎羽箭', t: 'tool', v: 1, w: 0, ic: 's3_arrow', desc: '水鳥翎羽做尾的箭，飛得直。帶在身上，用弓射出去一支少一支，每箭傷害 +25%。' }
});
Object.assign(SHL_DATA.ITEM_CLASS, { s3_chantui: 'herb', s3_snake_gall: 'herb', s3_xionghuang: 'herb', s3_snake_meat: 'crop', s3_bird: 'crop' });
Object.assign(CK.yao.mats, { s3_chantui: [['liang', 2], ['anshen', 1]], s3_snake_gall: [['liang', 2], ['huadu', 1]], s3_xionghuang: [['huadu', 2], ['du', 1]] });
Object.assign(CK.peng.mats, { s3_snake_meat: [['xian', 2], ['bu', 1]], s3_bird: [['xian', 2], ['bao', 1]] });
for (const sh of ['hy_apoth', 'dy_apoth', 'zx_apoth']) if (SHOPS[sh]) SHOPS[sh].stock.push(['s3_xionghuang', 3, 6]);

/* ---------- 臨時的人與牲口 ---------- */
const S3_LOOK = {
  herd: { head: 'hat', hair: '#3a2a22', skin: 3, body: 'tunic', cloth: '#6a7a4a', pants: '#4a4038', hat: '#c8b070' },
  carter: { head: 'hood', hair: '#3a3028', skin: 2, body: 'tunic', cloth: '#7a5a3a', pants: '#3a3430' },
  wash1: { head: 'bun', hair: '#2a2622', skin: 1, body: 'dress', cloth: '#5a7a9a' },
  wash2: { head: 'long', hair: '#3a2a22', skin: 2, body: 'apron', cloth: '#8a6a5a', pants: '#4a4038' },
  porter: { head: 'hat', hair: '#2a2622', skin: 3, body: 'tunic', cloth: '#6a5a3a', pants: '#3a3430', hat: '#a89060' },
  keeper: { head: 'beard', hair: '#5a4a3a', skin: 2, body: 'tunic', cloth: '#5a4a3a', pants: '#3a3430' },
  q1: { head: 'hood', hair: '#3a3028', skin: 2, body: 'tunic', cloth: '#5a5048', pants: '#3a3430' },
  q2: { head: 'bun', hair: '#4a4038', skin: 1, body: 'dress', cloth: '#6a5a50' }
};
Object.assign(DEF, {
  s3_herd: stDef('s3_herd', '放牲的', '村裡放牛羊的', S3_LOOK.herd, ['開春了，草嫩，讓牠們吃個夠。', '一冬沒出圈，一放出來就撒歡。', '數一數……一、二、三。']),
  s3_cow: Object.assign(stDef('s3_cow', '黃牛', '村裡的牲口', null, ['哞——', '黃牛甩了甩尾巴。', '黃牛低頭嚼著嫩草。']), { spr: 's3cow', fur: '#a8743a', lvl: 3, rad: 3 }),
  s3_sheep: Object.assign(stDef('s3_sheep', '綿羊', '村裡的牲口', null, ['咩——', '綿羊抬頭看了你一眼。', '咩咩。']), { spr: 's3sheep', fur: '#3a3430', lvl: 1, rad: 3 }),
  s3_carter: stDef('s3_carter', '趕車的', '車陷在泥裡的', S3_LOOK.carter, ['這鬼路！輪子陷到軸了。', '來個人搭把手吧！', '一車貨誤了期，東家要扣錢的。'], { lvl: 2 }),
  s3_wash1: stDef('s3_wash1', '洗衣的婦人', '河邊洗衣的', S3_LOOK.wash1, ['（棒槌一下一下搥在石上）', '你聽說了沒？', '噓——小聲點。']),
  s3_wash2: stDef('s3_wash2', '洗衣的婆子', '河邊洗衣的', S3_LOOK.wash2, ['這事我只跟你說啊……', '哎喲，水真涼。', '男人們哪懂這些。']),
  s3_porter: stDef('s3_porter', '挑擔的', '囤冬的鎮民', S3_LOOK.porter, ['嘿——咻，又一擔柴。', '柴價又漲了，趁早囤。', '今冬聽說冷得早。']),
  s3_keeper: stDef('s3_keeper', '管圈的', '守羊圈的村民', S3_LOOK.keeper, ['夜裡柵外頭全是綠眼睛。', '狼下山了，村裡湊了點錢，找人守圈。', '昨夜又少了一隻羊。'], { lvl: 2 }),
  s3_q1: stDef('s3_q1', '排隊領粥的人', '等粥的窮人', S3_LOOK.q1, ['好冷……', '今天的粥稠不稠？', '排了一早上了。']),
  s3_q2: stDef('s3_q2', '排隊領粥的人', '等粥的窮人', S3_LOOK.q2, ['孩子在家等著。', '老天爺，這冬天怎麼過。', '……'])
});
// 放牲的牛羊（與跑丟的那頭）：多半站著低頭吃草，偶爾挪一兩格（不像路人那樣晃）；受驚照牲口原本的跑法
{ const T0 = stirTurn; stirTurn = function (e) {
  if (e.k !== 'ani' || !e.seAt || e.follow || !/^(an:|stray$)/.test(e.s3Tag || '')) return T0(e);
  if (e.st === 'f') return false;
  const [x, y] = e.seAt, far = Math.abs(e.x - x) + Math.abs(e.y - y) - e.seR;   // 擠在一起的會被擠到圈外一兩格：慢慢踱回去，不來回擠
  if (far > 2 || (far > 0 && rnd() < 0.1)) stepTo(e, x, y);
  else if (rnd() < 0.04) wander(e, x, y, e.seR);
  else if (!P._away && rnd() < 0.008 && mdist(e, P) < 7) UI.emote(e, pick(DEF[e.def].lines));
  return true;
}; }
// 牽著的牲口：只跟在身邊（不學同伴去咬人）
{ const F0 = followTurn; followTurn = function (e) { if (!e.s3Lead) return F0(e); if (!P._away && mdist(e, P) > 1) stepTo(e, P.x, P.y); }; }
// 換圖前收掉（牽著的牲口跟著走）
{ const G0 = gotoMap; gotoMap = function (id, x, y) {
  const w = S && S.se && S.se.s3 && S.se.s3.watch; if (w && w.m === mapId() && id !== w.m) { S.se.s3.watch = null; log('你離開了，羊圈沒人守了。', 'bad'); }
  S.ents = S.ents.filter(e => !e.s3Tag || e.follow); return G0(id, x, y);
}; }

/* ---------- 每季開哪幾件 ---------- */
const s3HerdOn = () => seSeason() === 0 && hour() >= S3.HERD.from && hour() < S3.HERD.to && !!S3_VIL[mapId()];
const s3MudOn = () => seSeason() === 0 && seDay() <= S3.MUD.days;
const S3_MUD_MAPS = ['guandao', 'wild', 'xibei'];   // 官道、灰窯原野外、鎮西北郊的土路
const s3MudHere = () => s3MudOn() && S3_MUD_MAPS.includes(mapId());
const S3_PAVED = () => [G.COBBLE, G.FLAG, G.STONE, G.BRIDGE, G.BOARD, G.WATER];   // 石板、橋、棧板不爛
const s3MudCell = (x, y) => !!ROAD[K(x, y)] && !inTown(x, y) && !S3_PAVED().includes(GR[K(x, y)]);
const s3SnakeOn = () => seSeason() === 1 && mapId() === 'wild';
const s3WashOn = () => seSeason() === 1 && hour() >= S3.WASH.from && hour() < S3.WASH.to && (mapId() === 'wild' || mapId() === 'guandao');
const s3HoardOn = () => seSeason() === 2 && seDay() >= S3.HOARD.from;
const s3BirdOn = () => seSeason() === 2 && seDay() >= S3.BIRD.from && seDay() <= S3.BIRD.to;
const s3BzStrike = () => typeof bzPh === 'function' && bzPh() === 'strike';
const s3WolfOn = () => seSeason() === 3 && seDay() >= S3.WOLF.from && !!S3_VIL[mapId()] && !s3BzStrike();   // 暴風雪來襲那幾天讓 bliz.js 的狼優先
const s3WolfNight = () => hour() >= 18 || hour() < 6;
const s3ZhouOn = () => mapId() === 'zhenxi' && seSeason() === 3 && typeof zxZhouNow === 'function' && zxZhouNow() >= 0;

/* ---------- 位置 ---------- */
// 水邊：站得住、四鄰有水（G.WATER／G.SHALLOW）、彼此隔一格、旁邊至少兩格走得過
function s3Bank(cx, cy, n, R, used) {
  const out = [], wet = (x, y) => inb(x, y) && (GR[K(x, y)] === G.WATER || GR[K(x, y)] === G.SHALLOW);
  for (let r = 0; r <= R && out.length < n; r++) for (let dy = -r; dy <= r && out.length < n; dy++) for (let dx = -r; dx <= r && out.length < n; dx++) {
    if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue; const x = cx + dx, y = cy + dy;
    if (!inb(x, y) || x < 2 || y < 2 || x > MW - 3 || y > MH - 3 || !openCell(x, y) || wet(x, y) || inTown(x, y)) continue;
    if (!DIRS.some(([a, b]) => wet(x + a, y + b)) || DIRS.filter(([a, b]) => passable(x + a, y + b) && !wet(x + a, y + b)).length < 2) continue;
    if (used.some(([a, b]) => Math.abs(a - x) <= 2 && Math.abs(b - y) <= 2)) continue;
    out.push([x, y]); used.push([x, y]);
  }
  return out;
}
const s3Beside = (x, y) => { for (const [dx, dy] of [[0, 1], [1, 0], [-1, 0], [0, -1], [1, 1], [-1, 1]]) { const a = x + dx, b = y + dy; if (passable(a, b) && !OB[K(a, b)] && GR[K(a, b)] !== G.WATER) return [a, b]; } return [x, y + 1]; };
// 放牲：草地上放牲的人站一處，蹄印一處；冬天的羊圈與管圈的
const s3HerdPos = (v) => sePos('s3h:' + v[0], () => { const u = [], h = seFind(v[2], v[3], 1, 10, null, u)[0]; if (!h) return {}; const f = seFind(h[0], h[1], 1, 12, (x, y) => Math.abs(x - h[0]) + Math.abs(y - h[1]) >= 6, u)[0]; return { herd: h, hoof: f || h }; });   // 蹄印離牛羊吃草的地方遠一點（不被踩住）
const s3FoldPos = (v) => sePos('s3f:' + v[0], () => { const u = [], L = seFind(v[2] + 3, v[3] - 2, 1, 10, null, u); return L[0] ? { fold: L[0], keeper: s3Beside(L[0][0], L[0][1]) } : null; });
// 陷住的車：官道驛站以東的路邊，一天一兩輛（照日子擲）
const s3CartPos = () => sePos('s3c:' + day(), () => {
  const road = []; for (let x = 62; x < 108; x += 3) for (let y = 30; y < 50; y++) if (ROAD[K(x, y)] && !inTown(x, y)) { road.push([x, y]); break; }
  const n = 1 + (wr('s3cart', day(), 9) < 0.5 ? 1 : 0), out = [], u = [];
  for (let i = 0; i < n * 4 && out.length < n && road.length; i++) {
    const [rx, ry] = road[Math.floor(wr('s3cart', day(), i) * road.length)], at = seFind(rx, ry, 1, 2, (x, y) => !ROAD[K(x, y)], u)[0];
    if (at) out.push({ at, man: s3Beside(at[0], at[1]) });
  }
  return out;
});
// 蛇：灰窯原林子與草叢，每天換地方
const S3_SNAKE_AT = [['青霧藥林', 4], ['枯骨獸徑', 3], ['野徑岔口', 1]];
const s3SnakePos = () => sePos('s3s:' + gday(), () => {
  const u = s3CicadaPos().slice(), out = [];   // 不跟蟬蛻樹擠同一格
  for (const [an, n] of S3_SNAKE_AT) { const a = AREAS.find(q => q[0] === an); if (!a) continue;
    const cx = a[1] + Math.round((wr('s3snake', gday(), out.length) - .5) * a[3]), cy = a[2] + Math.round((wr('s3snake', gday(), out.length + 7) - .5) * a[4]);
    out.push(...seFind(cx, cy, n, 12, (x, y) => areaAt(x, y) === a, u)); }
  return out;
});
// 蟬蛻樹：夏天才擺（不放進地圖 layout，免得動到野外生成的亂數），每年同一批位置
const S3_CICADA_AT = [['青霧藥林', 3], ['枯骨獸徑', 2]];
const s3CicadaPos = () => sePos('s3c', () => { const u = [], out = [];
  for (const [an, n] of S3_CICADA_AT) { const a = AREAS.find(q => q[0] === an); if (a) out.push(...seFind(a[1], a[2], n, 12, (x, y) => areaAt(x, y) === a && !ROAD[K(x, y)], u)); }
  return out; });
// 洗衣埠：灰窯鎮西的小溪、渡陰關石橋邊
const S3_WASH_AT = { wild: () => [creekX(36) + 1, 36], guandao: () => [57, 34] };
const s3WashPos = () => sePos('s3w', () => { const [cx, cy] = S3_WASH_AT[mapId()](), st = s3Bank(cx, cy, 2, 8, []); return st.map(([x, y]) => ({ at: [x, y], man: s3Beside(x, y) })); });
// 候鳥：小溪南段、腐骨沼北岸的淺水邊、官道河谷
const S3_BIRD_AT = { wild: () => [[creekX(58) + 1, 58], [creekX(66) + 1, 66], [creekX(74) + 1, 74]], fuzhao: () => [[34, 17], [62, 18], [86, 16]], guandao: () => [[57, 56], [55, 66]] };
const s3BirdPos = () => sePos('s3b', () => { const u = []; return [].concat(...S3_BIRD_AT[mapId()]().map(([x, y]) => s3Bank(x, y, 1, 7, u))); });
// 囤冬：廣場邊的柴垛、挑擔的人
const s3HoardPos = () => sePos('s3hd', () => { const [cx, cy] = SE_PLAZA[mapId()], u = []; return seFind(cx + 4, cy + 3, 3, 8, null, u); });
// 施粥：粥鍋（36, 55）東邊排一列
const s3QueuePos = () => sePos('s3q', () => { const o = []; for (let x = 43; x < 56 && o.length < S3.ZHOU.q; x++) for (const y of [55, 56]) if (passable(x, y) && !OB[K(x, y)] && !o.some(q => q[0] === x)) { o.push([x, y]); break; } return o; });

/* ---------- 跑丟的牲口 ---------- */
function s3StrayRoll() {
  const s = s3S(), st = s.stray, id = mapId();
  if (st && st.d !== day() && (st.st === 'lost' || st.st === 'track')) s.stray = null;   // 隔天沒人找：主人自己找回來了
  if (s.stray && s.stray.d === day()) return;
  if (s.stray && s.stray.st === 'led') return;
  for (const v of S3_VIL[id] || []) {
    if (!(window.S3_FORCE && S3_FORCE.stray) && wr('s3stray:' + v[0], day()) >= S3.HERD.stray) continue;
    const H = s3HerdPos(v); if (!H.herd) continue;
    for (let i = 0; i < 30; i++) {
      const a = wr('s3sa:' + v[0], day(), i) * Math.PI * 2, r = 12 + Math.floor(wr('s3sr:' + v[0], day(), i) * 10);
      const x = Math.round(H.hoof[0] + Math.cos(a) * r), y = Math.round(H.hoof[1] + Math.sin(a) * r);
      if (!inb(x, y) || !openCell(x, y) || !passMon(x, y) || inTown(x, y)) continue;
      const trail = trailPath(H.hoof, { x, y }); if (!trail || trail.length < 6) continue;
      s.stray = { p: v[0], m: id, d: day(), x, y, kind: wr('s3sk:' + v[0], day()) < 0.5 ? 's3_cow' : 's3_sheep', st: 'lost', trail: null }; return;
    }
  }
}
const s3Led = () => S.ents.find(e => e.s3Lead && !e.dead) || null;

/* ---------- 想要的擺設與人 ---------- */
function s3Want() {
  const o = [], p = [], id = mapId(), s = s3S();
  if (!outdoors() || id === 'xikou') return { o, p };
  if (s3HerdOn()) {
    s3StrayRoll();
    for (const v of S3_VIL[id]) {
      const H = s3HerdPos(v); if (!H.herd) continue;
      p.push(['hd:' + v[0], 's3_herd', H.herd, 1]);
      [['s3_cow', 0], ['s3_sheep', 1], ['s3_sheep', 2], ['s3_cow', 3]].forEach(([d, i]) => p.push(['an:' + v[0] + i, d, H.herd, 4, 1]));
      const st = s.stray; if (st && st.p === v[0] && (st.st === 'lost' || st.st === 'track')) { o.push([H.hoof[0], H.hoof[1], O.S3_HOOF, 0]); p.push(['stray', st.kind, [st.x, st.y], 1, 1]); }
    }
  }
  if (s3MudHere() && id === 'guandao' && s3Live()) s3CartPos().forEach((c, i) => { if (s.carts[day() + ':' + i]) return; o.push([c.at[0], c.at[1], O.S3_CART, 0]); p.push(['cart' + i, 's3_carter', c.man, 0]); });
  if (s3SnakeOn()) for (const [x, y] of s3CicadaPos()) o.push([x, y, O.S3_CICADA, 0]);
  if (s3SnakeOn()) for (const [x, y] of s3SnakePos()) if (s.snake[id + ':' + K(x, y)] !== gday()) o.push([x, y, O.S3_SNAKE, 0]);
  if (s3WashOn()) s3WashPos().forEach((w, i) => { o.push([w.at[0], w.at[1], O.S3_WASH, 0]); p.push(['wash' + i, i ? 's3_wash2' : 's3_wash1', w.man, 0]); if (i === 0) p.push(['wash2', 's3_wash2', w.man, 1]); });
  if (s3HoardOn() && SE_PLAZA[id] && hour() >= 6 && hour() < 20) {
    const L = s3HoardPos(), n = Math.min(L.length, 1 + Math.floor((seDay() - S3.HOARD.from) / 6));
    L.slice(0, n).forEach(([x, y]) => o.push([x, y, O.S3_WOODPILE, 0]));
    const [cx, cy] = SE_PLAZA[id]; p.push(['hd_p1', 's3_porter', [cx + 3, cy + 1], 6], ['hd_p2', 's3_porter', [cx - 3, cy + 2], 6]);
  }
  if (s3BirdOn() && S3_BIRD_AT[id] && hour() >= 5 && hour() < 19) for (const [x, y] of s3BirdPos()) if (s.birds[id + ':' + K(x, y)] !== gday()) o.push([x, y, O.S3_BIRDS, 0]);
  if (s3WolfOn()) for (const v of S3_VIL[id]) { const F = s3FoldPos(v); if (!F) continue; o.push([F.fold[0], F.fold[1], O.S3_FOLD, 0]); if (hour() >= 8 || hour() < 2) p.push(['kp:' + v[0], 's3_keeper', F.keeper, 0]); }
  if (s3ZhouOn()) s3QueuePos().forEach((q, i) => p.push(['zq' + i, i % 2 ? 's3_q2' : 's3_q1', q, 0]));
  return { o, p };
}
let S3_OB = null;
const S3_HAVE = new Map();
function s3Sync() {
  if (!S || !P || S.over) return;
  if (S3_OB !== OB) { S3_OB = OB; S3_HAVE.clear(); }
  const W = s3Want(), want = new Map(W.o.map(([x, y, o, v]) => [K(x, y), [o, v]]));
  for (const [k, o] of S3_HAVE) if (!want.has(k) || want.get(k)[0] !== o) { if (OB[k] === o) { OB[k] = 0; delete OVAR[k]; if (NODE_AT[k] && NODE_AT[k].o === o) delete NODE_AT[k]; } S3_HAVE.delete(k); }
  for (const [k, [o, v]] of want) {
    if (S3_HAVE.get(k) === o) { OVAR[k] = v; continue; }
    if (OB[k] || entAt(k % MW, (k / MW) | 0) || (P.x === k % MW && P.y === ((k / MW) | 0))) continue;
    OB[k] = o; OVAR[k] = v; S3_HAVE.set(k, o);
    if (GN[o]) NODE_AT[k] = { o, i: 0, n: 1, a: (areaAt(k % MW, (k / MW) | 0) || [''])[0] };   // 蟬蛻樹是採集點（gather.js）
  }
  const tags = new Set(W.p.map(q => q[0]));
  for (let i = S.ents.length - 1; i >= 0; i--) { const e = S.ents[i]; if (e.s3Tag && !e.follow && (!tags.has(e.s3Tag) || e.dead) && !(HEAD && HEAD.e === e)) S.ents.splice(i, 1); }
  s3WatchTick(); if (outdoors()) s3HoardQuests();
  if (P._away) return;
  for (const [tag, def, at, r, ani] of W.p) {
    const e = S.ents.find(q => q.s3Tag === tag);
    if (e) { if (!e.follow) { e.seAt = at; e.seR = r; } continue; }
    const D = DEF[def], n = ani ? mkAni(Object.assign({}, D, { pos: at })) : mkNpc(D); n.s3Tag = tag; n.seAt = at; n.seR = r; n.x = at[0]; n.y = at[1];
    if (tag === 'stray') n.s3Lost = 1;
    S.ents.push(n); placeNear(n, at[0], at[1]);
  }
  // 跑了牲口的主人頭上一個黃「！」
  const st = s3S().stray; if (st && st.st === 'lost' && st.m === mapId()) { const h = S.ents.find(e => e.s3Tag === 'hd:' + st.p); if (h && !(h._mk && h._mk.c === 's3ask' && h._mk.until > performance.now() + 500)) markOn(h, 's3ask', 3000); }
  s3Tell();
}
WK_SYNC.push(s3Sync);
GLYPH.s3ask = [GLYPH.warn[0], '#f2c94d'];
function s3Tell() {
  const id = mapId(), a = areaAt(P.x, P.y), an = a && a[0];
  if (s3HerdOn() && seOnce('s3herd:' + id)) log('開春了，村裡把牛羊放出圈，趕到草地上吃嫩草。', 'sys');
  if (s3MudHere() && s3MudCell(P.x, P.y) && seOnce('s3mud')) log('雪化了，鎮外的土路成了爛泥：車轍裡積著水，走起來一步一滑；官道上乘黃車也誤點。', 'bad');
  if (s3SnakeOn() && (an === '青霧藥林' || an === '枯骨獸徑') && seOnce('s3snake')) log('入夏了，林子裡的樹幹上掛著蟬蛻；草叢裡蛇也多了，留意草根底下那一段花花的身子。', 'sys');
  if (s3WashOn() && S3_HAVE.size && [...S3_HAVE.values()].includes(O.S3_WASH) && seOnce('s3wash')) log('河邊的石埠上有人在洗衣，棒槌搥得啪啪響。站在一旁，聽得到不少閒話。', 'sys');
  if (s3HoardOn() && SE_PLAZA[id] && inTown(P.x, P.y) && seOnce('s3hoard')) log('入秋了，鎮上的人開始囤冬：柴、糧、乾貨一天比一天貴，委託榜上也多了代送的單子。', 'sys');
  if (s3BirdOn() && S3_BIRD_AT[id] && seOnce('s3bird')) log('候鳥過境了：天上一行行雁陣往南飛，水邊停著一群群歇腳的水鳥。帶弓慢慢摸過去，從下風靠近。', 'sys');
  if (s3WolfOn() && seOnce('s3wolf:' + id)) log('入冬後半，山裡的狼下來了，夜裡柵外看得見一對對綠眼睛。村裡湊了錢，找人守羊圈。', 'bad');
  if (s3ZhouOn() && seOnce('s3zhou')) log('天冷了，神龕前排著領粥的人比平常多一倍。廟祝忙不過來。', 'sys');
}

/* ---------- 放牲：找回跑丟的牲口 ---------- */
Object.assign(HB, { s3_find: ['s3_fold', '找牲口'], s3_lead: ['s3_lead', '牽住'], s3_ret: ['ui_coin', '交還'], s3_sell: ['parcel', '賣牲口'], s3_hear: ['s3_bat', '聽閒話'],
  s3_guard: ['a_attack', '守圈'], s3_give: ['bread', '捐糧'], s3_ladle: ['s3_ladle', '舀粥'] });
WK_TALK.push((e) => {
  const s = s3S(), st = s.stray, o = [];
  if (e.def === 's3_herd' && st && e.s3Tag === 'hd:' + st.p) {
    if (st.st === 'lost') o.push({ act: 's3_find', label: '幫忙找跑丟的牲口', extra: '循蹄印去找・牽回來有工錢' });
    if (st.st === 'led' && s3Led()) o.push({ act: 's3_ret', label: '把牲口交還', extra: `工錢 ${S3.HERD.pay} 兩・人緣` });
  }
  if (DEF[e.def].fence && s3Led()) o.push({ act: 's3_sell', label: '把牽來的牲口賣了', extra: `${S3.HERD.sell} 兩・偷牲口`, cls: 'crime' });
  return o;
});
// 牲口自己的卡片：撫摸、餵食之外多一個「牽住」
{ const TO0 = talkOpts; talkOpts = function (e, sub, atk) { const o = TO0(e, sub, atk); if (!sub && e.s3Lost && !e.follow && e.k === 'ani') o.unshift({ act: 's3_lead', label: '牽住牠', extra: '牽回主人那裡' }); return o; }; }
WK_ON.s3_find = function () { const st = s3S().stray; if (!st) return; st.st = 'track'; this.line = `「跑了一頭${DEF[st.kind].n}！草地邊上有一串蹄印，你順著找找？找回來給你 ${S3.HERD.pay} 兩。」`; log(`${DEF[st.kind].n}跑丟了。草地邊上踩亂的草裡有蹄印：撞上去循著找。`, 'sys'); UI.refresh(); };
WK_ON.s3_lead = function (e) { const st = s3S().stray; if (!st) return; e.follow = 1; e.s3Lead = 1; e.s3Lost = 0; e.seAt = null; st.st = 'led'; st.trail = null; headClose(); const v = s3Vil(st.p); log(`你把${DEF[e.def].n}牽住了。牽回${v.n}（往${dyDir(e, v.c)}）交給主人——或是牽去收贓的那裡賣了。`, 'good'); UI.refresh(); };
WK_ON.s3_ret = function (e) {
  const st = s3S().stray, a = s3Led(); if (!st || !a) return;
  S.ents.splice(S.ents.indexOf(a), 1); st.st = 'done'; P.gold += S3.HERD.pay; e.aff = Math.min(100, (e.aff || 0) + S3.HERD.aff);
  favorAdd(S3.HERD.fav, '找回牲口', S3_VTOWN[st.m]); gainProf('zong', 3);
  this.line = '「可算回來了！這是工錢，拿著。」'; log(`你把${DEF[a.def].n}交還給主人，得 ${S3.HERD.pay} 兩。${s3Vil(st.p).n}的人記住你了。`, 'good'); UI.refresh();
};
WK_ON.s3_sell = function (e) {
  const st = s3S().stray, a = s3Led(); if (!a) return;
  S.ents.splice(S.ents.indexOf(a), 1); if (st) st.st = 'sold'; P.gold += S3.HERD.sell;
  this.line = '「牛羊不問出處。牽到後頭去。」'; log(`你把別人家的${DEF[a.def].n}賣給了${eName(e)}，得 ${S3.HERD.sell} 兩。偷牲口比摸錢袋缺德得多。`, 'crime');
  crime('steal', { value: S3.HERD.sell }); addKarma(-1.5); UI.refresh();
};
KILL_HOOKS.push((e) => { const st = S.se && S.se.s3 && S.se.s3.stray; if (st && (e.s3Lost || e.s3Lead) && (st.st === 'lost' || st.st === 'track' || st.st === 'led')) st.st = 'dead'; });
ODEF[O.S3_HOOF].hint = () => SE_H('循蹄印找牲口', S3.HERD.track + ' 分', `追蹤 ${Math.round(s3TrackP() * 100)}%・找到了腳印一路通到牠`);
ODEF[O.S3_HOOF].use = () => s3Track();
const s3TrackP = () => clamp(S3.HERD.p[0] + profLv('zong') * S3.HERD.p[1], 0.3, 0.95);
function s3Track(go) {
  const st = s3S().stray; if (!st || (st.st !== 'lost' && st.st !== 'track')) return;
  if (!go) return actRing(S3.HERD.track, '循蹄印', () => s3Track(1));
  if (!passTime(S3.HERD.track, { fat: 1 })) return;
  gainProf('zong', 4); if (st.st === 'lost') st.st = 'track';
  if (s3Roll() >= s3TrackP()) { log('蹄印叫別的牲口踩亂了，跟丟了。再找一次看看。', 'bad'); return UI.refresh(); }
  const H = s3HerdPos(S3_VIL[st.m].find(v => v[0] === st.p)); st.trail = trailPath(H.hoof, { x: st.x, y: st.y });
  const dir = COMPASS[(Math.round(Math.atan2(st.y - P.y, st.x - P.x) / (Math.PI / 4)) + 8) % 8];
  log(`你蹲下來看清了蹄印：往${dir}邊去了，大約 ${mdist(st, P)} 步。地上一串蹄印通到牠。`, 'good'); UI.refresh();
}
WK_FX.push((now, x0, y0, x1, y1) => { const st = S.se && S.se.s3 && S.se.s3.stray; if (st && st.trail && st.m === mapId() && (st.st === 'lost' || st.st === 'track')) wkPrints(now, x0, y0, x1, y1, st.trail); });

/* ---------- 化雪泥路：腳程、乘黃車、陷住的車 ---------- */
{ const w0 = wxPace; wxPace = function () { const v = w0(); return S && P && s3MudHere() && s3Live() && s3MudCell(P.x, P.y) ? v * S3.MUD.pace : v; }; }
{ const C0 = coachGo; coachGo = function (from, to) {
  if (!S || !s3MudOn() || !s3Live() || coachWhy()) return C0(from, to);
  const PT = passTime, t0 = S.t; passTime = function (m, o) { return PT(Math.round(m * S3.MUD.coach), o); };
  let r; try { r = C0(from, to); } finally { passTime = PT; }
  if (r) log(`官道化雪成了爛泥，車輪幾次陷住，多走了 ${Math.round((S.t - t0) * (1 - 1 / S3.MUD.coach))} 分鐘。`, 'bad');
  return r;
}; }
const s3CartIdx = (k) => s3CartPos().findIndex(c => K(c.at[0], c.at[1]) === k);
const s3PushP = () => clamp(S3.MUD.li[0] + (attrVal('li') - 10) * S3.MUD.li[1], 0.15, 0.95);
ODEF[O.S3_CART].hint = () => SE_H('幫忙推車', '1 小時', `膂力 ${Math.round(s3PushP() * 100)}%・推出來有賞錢・也可以趁亂摸貨`);
ODEF[O.S3_CART].use = (x, y, k) => {
  const i = s3CartIdx(k); if (i < 0) return;
  UI.choice('陷住的車', '一輛貨車的輪子陷在泥坑裡，趕車的急得直跺腳。車上捆著麻袋與布匹。', [
    [`幫忙推（1 小時・膂力 ${Math.round(s3PushP() * 100)}%）`, () => s3Push(i)], ['趁他推車時摸點貨（偷竊）', () => s3Rob(i)], ['走開']]);
};
function s3Push(i, go) {
  if (!go) return actRing(S3.MUD.push, '推車', () => s3Push(i, 1));
  if (!passTime(S3.MUD.push, { fat: 6 })) return;
  if (s3Roll() >= s3PushP()) { log('你和趕車的一起扛著車板喊號子，輪子在泥裡打滑，車紋絲不動。歇口氣再推一次？', 'bad'); return UI.refresh(); }
  const pay = ri(S3.MUD.pay[0], S3.MUD.pay[1]); s3S().carts[day() + ':' + i] = 'push'; P.gold += pay; gainProf('fuz', 2);
  log(`「一、二、起——！」車輪從泥坑裡滾了出來。趕車的千恩萬謝，塞給你 ${pay} 兩。`, 'good'); s3Sync(); UI.refresh();
}
const S3_LOOT = ['salt', 'tea', 'wheat', 'millet', 'bread', 'wood'];
function s3Rob(i, go) {
  if (!go) return actRing(10, '摸貨', () => s3Rob(i, 1), { crime: 1 });
  const man = S.ents.find(e => e.s3Tag === 'cart' + i && !e.dead), ids = S3_LOOT.filter(id => ITEMS[id]), id = pick(ids), n = ri(2, 4);
  s3S().carts[day() + ':' + i] = 'rob'; addItem(id, n, 1); passTime(10);
  log(`你趁趕車的低頭看輪子，從車上摸走了${ITEMS[id].n} ×${n}。`, 'crime');
  crime('steal', { victim: man, value: (ITEMS[id].v || 1) * n }); s3Sync(); UI.refresh();
}
// 畫：土路泥濘（路面變深、車轍、水窪）——這一幀第一次畫物件前鋪在地上
let S3R = 0;
{ const f0 = wxFrame; wxFrame = function (now) { f0(now); S3R = S && P && s3MudHere() ? 1 : 0; }; }
{ const DO0 = drawObj; drawObj = function (o, x, y, k, fr) { if (S3R) { S3R = 0; s3MudDraw(); } return DO0(o, x, y, k, fr); }; }
function s3MudDraw() {
  const x0 = Math.max(0, camx >> 4), x1 = Math.min(MW - 1, (camx + VW) >> 4), y0 = Math.max(0, camy >> 4), y1 = Math.min(MH - 1, (camy + VH) >> 4);
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    if (!s3MudCell(x, y)) continue; const sx = x * 16 - camx, sy = y * 16 - camy;
    R(vg, 'rgba(58,40,22,.5)', sx, sy, 16, 16);
    const hz = ROAD[K(x - 1, y)] || ROAD[K(x + 1, y)];   // 車轍順著路走
    if (hz) { R(vg, 'rgba(36,24,14,.55)', sx, sy + 4, 16, 1); R(vg, 'rgba(36,24,14,.55)', sx, sy + 11, 16, 1); } else { R(vg, 'rgba(36,24,14,.55)', sx + 4, sy, 1, 16); R(vg, 'rgba(36,24,14,.55)', sx + 11, sy, 1, 16); }
    if (h2(x, y, 1380) < .3) { const px = sx + 2 + ((h2(x, y, 1381) * 7) | 0), py = sy + 3 + ((h2(x, y, 1382) * 7) | 0); R(vg, 'rgba(110,138,160,.65)', px, py, 6, 3); R(vg, 'rgba(110,138,160,.65)', px + 1, py - 1, 4, 5); R(vg, 'rgba(200,220,232,.6)', px + 1, py, 2, 1); }   // 水窪
  }
}

/* ---------- 蟬蛻與蛇 ---------- */
Object.assign(GN, { [O.S3_CICADA]: { item: 's3_chantui', kind: 'herb', when: { season: [1] } } });
const s3Guard = () => (P.eq.boots ? S3.SNAKE.boots : 1) * (countItem('s3_xionghuang') ? S3.SNAKE.xh : 1);
const s3Grass = (x, y) => { const a = areaAt(x, y); return !!a && ['青霧藥林', '枯骨獸徑', '野徑岔口'].includes(a[0]) && !ROAD[K(x, y)]; };
function s3Bite(why) {
  P.hp = Math.max(1, P.hp - S3.SNAKE.dmg); P.poison = Math.max(P.poison || 0, 3); P.poisonBy = '草蛇';
  UI.float(P.x, P.y, '蛇咬', '#9be070'); log(`${why}腳踝一痛——草裡竄出一條蛇咬了你一口！你中毒了（3 息）。${P.eq.boots ? '' : '穿雙靴子、帶包雄黃會好得多。'}`, 'bad'); UI.stopAuto();
}
ODEF[O.S3_SNAKE].hint = () => SE_H('打蛇', S3.SNAKE.kill + ' 分', `身法 ${Math.round(s3SnakeP() * 100)}%・打到得蛇肉、蛇膽；靠近牠可能被咬，繞開就沒事`);
ODEF[O.S3_SNAKE].use = (x, y, k) => s3SnakeHit(k);
const s3SnakeP = () => clamp(0.5 + (attrVal('shen') - 10) * 0.04 + (P.eq.main ? 0.15 : 0), 0.2, 0.95);
function s3SnakeHit(k, go) {
  if (!go) return actRing(S3.SNAKE.kill, '打蛇', () => s3SnakeHit(k, 1));
  if (!passTime(S3.SNAKE.kill, {})) return;
  s3S().snake[mapId() + ':' + k] = gday(); s3Sync();
  if (s3Roll() >= s3SnakeP()) { if (s3Live() || window.ACT_FAST) s3Bite('一棍子打偏了，'); log('蛇鑽進草叢不見了。', 'bad'); return UI.refresh(); }
  addItem('s3_snake_meat', 1); addItem('s3_snake_gall', 1); gainProf('bo', 3);
  log('你一棍子打在七寸上，蛇不動了。剝下蛇肉，取了蛇膽。', 'good'); UI.refresh();
}

/* ---------- 每一步：蛇咬、驚飛水鳥 ---------- */
{ const TM0 = tryMove; tryMove = function (dx, dy, atk) {
  const x0 = P.x, y0 = P.y, r = TM0(dx, dy, atk);
  if (S && P && !S.over && (P.x !== x0 || P.y !== y0)) s3Step();
  return r;
}; }
function s3Step() {
  if (s3SnakeOn() && s3Live()) {
    const near = [...S3_HAVE].some(([k, o]) => o === O.S3_SNAKE && Math.abs(k % MW - P.x) <= 1 && Math.abs(((k / MW) | 0) - P.y) <= 1);
    const p = (near ? S3.SNAKE.near : s3Grass(P.x, P.y) ? S3.SNAKE.grass : 0) * s3Guard();
    if (p && s3Roll() < p) s3Bite(near ? '你從蛇身邊走過，' : '');
  }
  if (s3BirdOn()) for (const [k, o] of [...S3_HAVE]) {
    if (o !== O.S3_BIRDS) continue; const x = k % MW, y = (k / MW) | 0, d = Math.max(Math.abs(x - P.x), Math.abs(y - P.y));
    if (d <= 1 || d > s3BirdR()) continue;
    if (s3Roll() < s3FlushP(x, y)) s3Flush(k, '水鳥察覺了你，嘩啦一聲全飛了。下回從下風、慢慢摸過去。');
  }
}

/* ---------- 洗衣埠的閒話 ---------- */
const S3_GOSSIP = [
  '東頭鐵匠家的媳婦，三天兩頭往藥鋪跑，說是抓藥，誰知道抓的什麼。',
  '聽說客棧掌櫃夜裡收了一包東西，用油布裹著，連夥計都不讓碰。',
  '鎮衙那個書辦，上個月又買了兩畝地。他一個月的俸才幾個錢？準是收了錢。',
  '後巷那個人什麼都收，不問來路。我男人的煙袋丟了，第二天就在他那兒看見。',
  '雜貨店前兩天失竊，丟了一匹布。掌櫃的咬定是外鄉人，我看是他自家伙計。',
  '渡陰關的稅卒，塞五兩就不翻包袱。我娘家兄弟就是這麼過去的。',
  '賣餅的跟皮匠家的寡婦好上了，天不亮就從後門出來，鞋都穿反了。',
  '亂葬古窯那邊夜裡有人點燈，說是挖寶的。前幾天還抬出一口箱子。',
  '鹽井村熬鹽的，多出來的私鹽都往北坡送，換窮奇寨的皮子。',
  '廟裡的功德箱，鑰匙就掛在廟祝腰上。他午後打盹，一睡一個時辰。'
];
// 跟著世道說：大事、城況、鎮上的動靜、物價、節、最近的案子、你自己的名聲（固定句墊底）。回 [[鍵, 句子, 說的是你 1 好／−1 壞／0]]
const s3WashTown = () => (mapId() === 'guandao' ? 'duyin' : 'huiyao');
const S3_PRICE = [['rice', '米'], ['wood', '柴'], ['salt', '鹽']];
function s3GossipNow() {
  const out = [], d = day(), tw = s3WashTown(), x = s3S(), Y = seYear() * 4 + seSeason();
  const e = typeof evtNow === 'function' && evtNow();
  if (e) { const D = evtDef(e); out.push(['ev:' + e.id + ':' + e.st, `${TW_NAME[e.town] || ''}那邊的${D.n}，聽說已經到了「${D.stages[e.st].n}」。${e.town === tw ? '咱們這兒也躲不過，家裡能囤的先囤著。' : '但願別鬧到這邊來。'}`, 0]); }
  const h = S.evt && S.evt.hist && S.evt.hist[0];
  if (h && d - h.d1 <= 20) out.push(['eh:' + h.key + h.d1, `${TW_NAME[h.town] || ''}那場${EVT_DEFS[h.key] ? EVT_DEFS[h.key].n : '大事'}可算過去了。${String(h.line || '').replace(/^【[^】]*】/, '')}家家都還在收拾。`, 0]);
  if (S.towns) { const t = twOf(tw), n = t.news[0];
    out.push(['tw:' + tw + ':' + twLv(t) + ':' + Y, `這陣子${TW_NAME[tw]}市面${twPT(t.P)}，${t.P >= 60 ? '天天有外地客商進出，賣餅的都多開了一爐' : t.P < 40 ? '鋪子一家家關，我男人的活也斷了' : '不好不壞，湊合過'}；街面${twOT(t.O)}，${t.O < 35 ? '夜裡門閂要上兩道' : t.O >= 60 ? '夜裡出門也不怕' : '天黑了還是少出門'}。`, 0]);
    if (n && d - n.d <= 5) out.push(['tn:' + n.d + n.t, `聽說了沒？${n.t}`, 0]);
    const ot = tw === 'huiyao' ? 'duyin' : 'huiyao', o = twOf(ot); out.push(['to:' + ot + ':' + twLv(o) + ':' + Y, `跑${TW_NAME[ot]}那條路的都說，那邊市面${twPT(o.P)}、街面${twOT(o.O)}。${o.O < 35 ? '我是不敢去。' : ''}`, 0]); }
  for (const r of ((S.npc && S.npc.chron) || []).filter(r => d - r.d <= 15 && r.ev !== 'acting').slice(-2)) out.push(['cr:' + r.d + r.n + r.ev, `聽說${chronText(r)}。${r.ev === 'appoint' ? '新來的不知道好不好說話。' : r.ev === 'death' || r.ev === 'killed' ? '唉，人說沒就沒了。' : ''}`, 0]);
  for (const v of (S.stir && S.stir.ev) || []) if (STIR[v.id] && STIR[v.id].rumor && (STIR[v.id].town || 'huiyao') === tw) out.push(['st:' + v.key, STIR[v.id].rumor, 0]);
  for (const [id, n] of S3_PRICE) { if (!ITEMS[id]) continue; const m = seasonMult(id);
    if (m >= 1.1) out.push(['pu:' + id + Y, `${n}又漲了，一斗比上個月貴了好幾文。${s3HoardOn() ? '都在囤冬，誰也不肯先賣。' : '日子難過啊。'}`, 0]);
    else if (m <= 0.92) out.push(['pd:' + id + Y, `${n}倒是便宜了些，趁這陣子多買點存著。`, 0]); }
  if (typeof festsOf === 'function') for (let k = 1; k <= 5; k++) { const f = festsOf(S.t + k * 1440, tw).find(q => SHL_TIME.dayOf(q.s) === d + k); if (f) { out.push(['fs:' + f.F.id + seYear(), `再 ${k} 天就是${f.name}了，${k <= 2 ? '我家那口子新衣裳還沒做好。' : '今年可得熱鬧熱鬧。'}`, 0]); break; } }
  for (const c of x.cases.filter(c => c.town === tw && d - c.d <= 7).slice(-1)) out.push(['cs:' + c.d + c.who, c.seen ? `${c.who}前兩天遭了賊，有人看見了，是個外鄉人，就在鎮上晃。往後看緊自家的東西。` : `${c.who}前兩天遭了賊，到現在也不知道是誰幹的。`, c.seen ? -1 : 0]);
  for (const f of x.fame.filter(f => f.town === tw && d - f.d <= 10).slice(-1)) out.push(['fm:' + f.d + f.why, f.n > 0 ? `鎮上都在說那個外鄉人——${f.why}。看著冷冷的，倒是個熱心腸。` : `鎮上都在說那個外鄉人——${f.why}。往後看見他，把錢袋捂緊點。`, f.n > 0 ? 1 : -1]);
  const kt = kTier(P.karma);
  if (kt === 'xiong' || kt === 'bad') out.push(['kb:' + Y, '最近有個外鄉人，聽說手腳不乾淨、心也狠。我家丫頭天黑就不讓出門了。', -1]);
  else if (kt === 'yi' || kt === 'good') out.push(['kg:' + Y, '有個外鄉人到處幫人，施粥、救人都有他。這年頭這樣的人不多了。', 1]);
  return out;
}
// 挑一句：先挑跟你有關的、再挑世道上還沒聽過的，都聽過了才輪到固定的十句
function s3GossipPick() {
  const s = s3S(), D = s3GossipNow(), fresh = D.filter(g => !s.gk.includes(g[0]));
  const g = fresh.find(q => q[2]) || (fresh.length ? fresh[Math.floor(rnd() * fresh.length)] : null);
  if (g) { s.gk.push(g[0]); if (s.gk.length > 40) s.gk.shift(); return g; }
  const i = S3_GOSSIP.findIndex((t, j) => !s.gos.includes(j)); if (i >= 0) { s.gos.push(i); return ['fix:' + i, S3_GOSSIP[i], 0]; }
  const all = D.concat(S3_GOSSIP.map((t, j) => ['fix:' + j, t, 0])); return all[Math.floor(rnd() * all.length)];
}
// 記下最近的案子（偷、搶、偷奉獻箱；在鎮上的）與你的名聲（鎮上好感一點以上的變動，天災人禍那些不算你的）
DEED_HOOKS.push((kind, o) => {
  if (!S || !['steal', 'rob', 'holy'].includes(kind) || !townHere()) return;
  const b = BIN[K(P.x, P.y)], who = o.victim && o.victim.k === 'npc' ? eName(o.victim) + '家' : b >= 0 && BLD[b] && BLD[b].n ? BLD[b].n : '街上的攤子';
  const c = s3S().cases; c.push({ d: day(), town: townHere().id, who, seen: !!o.seen }); if (c.length > 5) c.shift();
});
const S3_FAME_SKIP = /^(decay|neglect|圍爐)$|杵太久|羊圈|身分曝光|礦道塌方/;
{ const FA0 = favorAdd; favorAdd = function (n, why, town, quiet) {
  const r = FA0(n, why, town, quiet);
  if (S && r && Math.abs(n) >= 1 && typeof why === 'string' && !S3_FAME_SKIP.test(why) && !(why === 'stir' && n < 0)) {
    const f = s3S().fame; f.push({ d: day(), n: r, why: (SHL_DATA.FAVOR_STR.why || {})[why] || why, town: town || fvTown() }); if (f.length > 8) f.shift(); }
  return r;
}; }
const s3WashKick = () => s3S().wash === gday();
ODEF[O.S3_WASH].hint = () => SE_H('站在旁邊聽閒話', '半小時', s3WashKick() ? '今天聽過了，再站下去會被趕' : '家長裡短、鎮上的事，也許說到你');
ODEF[O.S3_WASH].use = () => s3Hear();
WK_TALK.push((e) => (/^s3_wash/.test(e.def) ? [{ act: 's3_hear', label: '站旁邊聽閒話', extra: s3WashKick() ? '今天聽過了・會被趕' : '半小時・一天一次' }] : []));
WK_ON.s3_hear = function () { headClose(); s3Hear(); };
function s3Hear(go) {
  const s = s3S();
  if (s.wash === gday()) { log('洗衣的婆子把棒槌往石上一摔：「看什麼看？一個大男人整天杵在這兒，還不快走！」（今天聽夠了，明天再來）', 'bad'); const T = townHere() || MAPS.wild.town; if (T && s.kick !== gday()) { s.kick = gday(); favorAdd(-1, '在河邊杵太久', T.id); } return; }
  if (!go) return actRing(S3.WASH.mins, '聽閒話', () => s3Hear(1), { still: 1 });
  if (!passTime(S3.WASH.mins, {})) return;
  s.wash = gday();
  const [, text, me] = s3GossipPick();
  if (S.npc && S.npc.heard) { S.npc.heard.push({ d: day(), kind: 'people', text: '洗衣埠的閒話：' + text }); if (S.npc.heard.length > 30) S.npc.heard.shift(); }
  log(`你蹲在石埠邊，聽洗衣的人一邊搥衣一邊嚼舌根：「${text}」`, 'good');
  if (me) {   // 說的是你：她們沒認出你；聽聽鎮上怎麼看你
    const tw = s3WashTown(), c = FV_STR.call[favorTier(tw)], w = S.ents.find(e => /^wash/.test(e.s3Tag || '') && !e.dead);
    if (me < 0) { log(`（說的是你。${TW_NAME[tw]}的人背地裡叫你「${c}」——多做幾件好事，閒話自然會換個說法。）`, 'bad'); if (w) UI.emote(w, '噓——'); }
    else { log(`（說的是你。${TW_NAME[tw]}的人當你是「${c}」，你心裡一暖。）`, 'good'); if (w) UI.emote(w, '是個好人哪。'); }
  }
  UI.refresh();
}
// 畫：洗衣的人手上的棒槌一起一落
WK_FX.push((now) => {
  if (!s3WashOn()) return;
  for (const e of S.ents) {
    if (!/^wash/.test(e.s3Tag || '') || e.dead) continue; const p = rpos(e, now), sx = Math.round(p[0] * 16 - camx), sy = Math.round(p[1] * 16 - camy), up = ((now / 300 + e.x) | 0) % 2;
    R(vg, OUT, sx + 11, sy + (up ? -2 : 3), 2, 6); R(vg, '#c9a46a', sx + 11, sy + (up ? -1 : 4), 1, 4);
    if (!up) R(vg, 'rgba(220,236,244,.8)', sx + 13, sy + 9, 2, 1);   // 濺起的水
  }
});

/* ---------- 囤冬 ---------- */
const S3_HOARD_IDS = ['wood'].concat(SE_GRAIN);
const s3HoardMult = (t) => { const tt = t === undefined ? S.t : t; if (TM.seasonOf(tt) !== 2 || TM.dayOfSeason(tt) < S3.HOARD.from) return 1; return 1 + (S3.HOARD.top - 1) * Math.min(1, (TM.dayOfSeason(tt) - S3.HOARD.from + 1) / (30 - S3.HOARD.from + 1)); };
{ const SM0 = seasonMult; seasonMult = function (id, t) { const m = SM0(id, t); return S && S3_HOARD_IDS.includes(id) ? m * s3HoardMult(t) : m; }; }
dryPriceMult = function () { return S && s3HoardOn() ? S3.HOARD.dry : 1; };   // dry.js：囤冬期間乾貨行情 ×1.3
PRICE_MULTS.push((e, id) => (DRY_GOODS.includes(id) ? dryPriceMult() : 1));
// 委託榜：一天貼兩張代送單（柴、乾貨或糧），報酬比平常好
function s3HoardQuests() {
  const T = townHere(); if (!T || !Q_BOARD[T.id] || !s3HoardOn()) return;
  const s = s3S(); if (s.hq[T.id] === day()) return; s.hq[T.id] = day();
  S.quests = S.quests.filter(q => !(q.s3 && q.town === T.id && q.status === 'open'));
  const two = [['wood', 5], wr('s3hq:' + T.id, day()) < 0.5 ? ['dry_jerky', 2] : ['millet', 3]].filter(([id]) => ITEMS[id]);
  for (const [item, need] of two) S.quests.push({ id: 'q' + (++S.uid), town: T.id, kind: 'collect', g: '囤', fixed: false, prog: 0, status: 'open', s3: 1, item, need,
    title: `囤冬・代送${ITEMS[item].n} ×${need}`, reward: Math.round((ITEMS[item].v || 1) * need * 2.5) + 8, due: day() + 3 });
  questMark();
}
ODEF[O.S3_WOODPILE].hint = () => ({ how: '撞上去', act: '看柴垛', t: '', st: `囤冬：柴價 ×${s3HoardMult().toFixed(2)}，一天比一天貴`, off: true, need: '' });
ODEF[O.S3_WOODPILE].use = () => UI.info('囤冬的柴垛', `鎮民一擔一擔挑回來碼好的柴，準備過冬。這幾天柴、糧的價錢一天一個樣（現在 ×${s3HoardMult().toFixed(2)}），乾貨 ×${S3.HOARD.dry}。委託榜上有人託人代送。`);

/* ---------- 候鳥過境 ---------- */
const s3BirdR = () => Math.max(2, seeRange() - 2);
// 驚飛的機會：身法、偷竊熟練（同扒竊的 stealP 底子）；從下風靠近 ×0.4、夜裡 ×0.7
function s3FlushP(x, y) {
  const w = wxWind(), V = { E: [1, 0], W: [-1, 0], N: [0, -1], S: [0, 1] }[w.dir] || [0, 0];   // 風從哪邊來
  const down = w.level > 0 && (P.x - x) * -V[0] + (P.y - y) * -V[1] > 0;   // 人在鳥的下風（風吹過鳥再到人）
  return clamp(0.5 - 0.03 * (attrVal('shen') - 10) - 0.006 * profLv('tou'), 0.08, 0.9) * (down ? 0.4 : 1) * (isNight() ? 0.7 : 1);
}
const S3_FLY = [];   // 飛走的鳥：{ x, y, t0 }（只是畫面）
function s3Flush(k, msg) { s3S().birds[mapId() + ':' + k] = gday(); S3_FLY.push({ x: k % MW, y: (k / MW) | 0, t0: performance.now() }); s3Sync(); if (msg) log(msg, 'bad'); }
ODEF[O.S3_BIRDS].hint = () => SE_H('拉弓射水鳥', S3.BIRD.mins + ' 分', `驚飛 ${Math.round(s3FlushP(P.x, P.y) * 100)}%／步（${s3BirdR()} 格內）・得鳥肉、羽毛`, !isBow(), isBow() ? '' : needItem('bow', '鐵鋪有賣') + '・拿在手上');
ODEF[O.S3_BIRDS].use = (x, y, k) => s3Shoot(k);
const s3ShootP = () => clamp(0.55 + profLv('gong') * 0.01 + (attrVal('shen') - 10) * 0.02, 0.2, 0.95);
function s3Shoot(k, go) {
  if (!isBow()) return log(needLine('水鳥', needItem('bow', '鐵鋪有賣') + '・拿在手上'), 'bad');
  if (!go) return actRing(S3.BIRD.mins, '射水鳥', () => s3Shoot(k, 1), { still: 1 });
  if (!passTime(S3.BIRD.mins, {})) return;
  gainProf('gong', 3);
  if (s3Roll() >= s3ShootP()) { s3Flush(k, '弓弦一響，箭擦著鳥背飛過去，整群鳥撲啦啦全飛了。'); return UI.refresh(); }
  const n = ri(1, 2), f = n * ri(2, 3); addItem('s3_bird', n); addItem('s3_feather', f); s3Flush(k);
  log(`一箭過去，${n} 隻水鳥栽進泥灘，其餘的驚飛了。拔了 ${f} 根翎羽。`, 'good'); UI.refresh();
}
// 羽毛做箭：三根羽毛加一根柴，五支翎羽箭；用弓射出時每支傷害 +25%
function s3Fletch() { if (countItem('s3_feather') < 3 || !countItem('wood')) return false; takeItems('s3_feather', 3); takeItems('wood', 1); addItem('s3_arrow', 5); passTime(20); log('你把翎羽劈開、黏在削好的箭桿上，做成 5 支翎羽箭。', 'good'); return true; }
{ const IA0 = itemActs; itemActs = function (it) { const a = IA0(it); if (it.id === 's3_feather' && countItem('s3_feather') >= 3) a.unshift(['s3_fletch', countItem('wood') ? '做翎羽箭' : '做翎羽箭（缺柴）']); return a; }; }
{ const IP0 = invPanel; invPanel = function () { IP0(); if (PANEL && PANEL.on) PANEL.on.s3_fletch = function () { if (!s3Fletch()) log(needLine('做翎羽箭', countItem('s3_feather') < 3 ? '缺水鳥羽毛・要三根' : needItem('wood')), 'bad'); if (this.selIdx() < 0) this.sel = null; UI.refresh(); }; }; }
let S3_ARW = 0;
{ const PS0 = playerShoot; playerShoot = function (e) { if (countItem('s3_arrow')) { takeItems('s3_arrow', 1); S3_ARW = 1; } try { return PS0(e); } finally { S3_ARW = 0; } }; }
{ const H0 = hitOn; hitOn = function (e, o) { if (S3_ARW) { S3_ARW = 0; o = Object.assign({}, o, { mult: (o && o.mult || 1) * 1.25 }); } return H0(e, o); }; }
// 畫：天上的雁陣（地上一道影子）、驚飛的鳥
WK_FX.push((now) => {
  if (!s3BirdOn() || !outdoors() || mapId() === 'xikou') return;
  const T = 26000, ph = (now % T) / T; if (ph < 0.55) {
    const q = ph / 0.55, bx = VW + 40 - q * (VW + 120), by = 40 + Math.sin(now / 9000) * 30 + q * 60, f = ((now / 220) | 0) % 2;
    for (let i = 0; i < 7; i++) { const s = i === 0 ? 0 : Math.ceil(i / 2) * (i % 2 ? 1 : -1), x = Math.round(bx + Math.abs(s) * 9), y = Math.round(by + s * 7);
      R(vg, 'rgba(20,16,30,.16)', x + 30, y + 90, 6, 2);   // 地上的影子
      R(vg, OUT, x, y, 2, 2); R(vg, OUT, x - 3, y - (f ? 2 : 0), 3, 1); R(vg, OUT, x + 2, y - (f ? 2 : 0), 3, 1); }
  }
  for (let i = S3_FLY.length - 1; i >= 0; i--) {
    const b = S3_FLY[i], t = (now - b.t0) / 1600; if (t > 1) { S3_FLY.splice(i, 1); continue; }
    for (let j = 0; j < 5; j++) { const x = Math.round(b.x * 16 + 8 - camx + (j - 2) * 6 + t * 60 * (j % 2 ? 1 : -.4)), y = Math.round(b.y * 16 - camy - t * 90 - j * 3), f = ((now / 120 + j) | 0) % 2;
      R(vg, OUT, x, y, 2, 2); R(vg, '#efece4', x - 3, y - (f ? 2 : 0), 3, 1); R(vg, '#efece4', x + 2, y - (f ? 2 : 0), 3, 1); }
  }
});

/* ---------- 狼群下山：守圈一夜、羊圈被咬、柵外的狼眼 ---------- */
const s3VilKey = (e) => (e.s3Tag || '').replace(/^kp:/, '');
WK_TALK.push((e) => {
  if (e.def !== 's3_keeper') return [];
  const key = s3VilKey(e), s = s3S(), done = s.guard[key] === seNight(), h = hour(), ok = h >= 17 || h < 2;
  return [{ act: 's3_guard', label: '守圈一夜', extra: s.watch ? '正在守' : done ? '今晚有人守了' : ok ? `打退狼群・工錢 ${S3.WOLF.pay} 兩` : '傍晚 17 點以後來', dis: !!s.watch || done || !ok, cls: 'danger' }];
});
WK_ON.s3_guard = function (e) { headClose(); s3Watch(s3VilKey(e)); };
function s3Watch(key, go) {
  const s = s3S(); if (s.watch || s.guard[key] === seNight()) return;
  if (!go) return actRing(30, '守圈', () => s3Watch(key, 1), { still: 1 });
  s.guard[key] = seNight(); s.watch = { key, m: mapId(), night: seNight(), wave: 0, next: S.t };
  const m = S.t % 1440, wait = m >= 17 * 60 && m < 22 * 60 ? 22 * 60 - m : 30;   // 守到夜深狼才來
  P._away = 1; passTime(wait, { safe: 1 }); P._away = 0; if (S.over) return;
  s3Wave();
}
function s3Wave() {
  const w = s3S().watch, v = s3Vil(w.key), F = s3FoldPos(S3_VIL[v.m].find(q => q[0] === w.key)); if (!F) return;
  const n = S3.WOLF.waves[w.wave]; let got = 0;
  for (let i = 0; i < 80 && got < n; i++) {
    const a = rnd() * Math.PI * 2, r = 5 + rnd() * 3, x = Math.round(F.fold[0] + Math.cos(a) * r), y = Math.round(F.fold[1] + Math.sin(a) * r);
    if (!inb(x, y) || !passMon(x, y) || entAt(x, y) || (P.x === x && P.y === y) || inTown(x, y)) continue;
    const e = spawnFoe('wolf', x, y); e.s3w = 'watch'; alertFoe(e, false); got++;
  }
  w.wave++; w.next = 0;
  log(w.wave === 1 ? `夜深了，柵外的綠眼睛動了：${got} 頭狼撲向羊圈！` : `狼群退了一陣又回來了，這回 ${got} 頭！`, 'bad'); UI.emote(P, '!'); UI.stopAuto(); UI.refresh();
}
function s3WatchTick() {
  const s = s3S(), w = s.watch; if (!w) return;
  if (w.night !== seNight() || w.m !== mapId()) { s.watch = null; S.ents.forEach(e => { if (e.s3w === 'watch' && !e.aw) e.dead = 1; }); return; }
  if (S.ents.some(e => e.s3w === 'watch' && !e.dead)) return;
  if (w.wave < S3.WOLF.waves.length) { if (!w.next) { w.next = S.t + 60; log('狼退到柵外的黑暗裡，綠眼睛還在晃。等一等，牠們會再來。', 'sys'); } else if (S.t >= w.next) s3Wave(); return; }
  s.watch = null; P.gold += S3.WOLF.pay; favorAdd(S3.WOLF.fav, '守圈打退狼群', S3_VTOWN[w.m]); addKarma(0.5);
  const k = S.ents.find(e => e.s3Tag === 'kp:' + w.key); if (k) k.aff = Math.min(100, (k.aff || 0) + 6);
  log(`狼群叫你打退了，後半夜再沒來。管圈的塞給你 ${S3.WOLF.pay} 兩：「今晚一隻羊也沒少！」`, 'good'); UI.refresh();
}
// 夜裡（沒人守的時候）村外多一兩頭狼晃蕩；白天沒在追人的就散了
function s3WolfAmb() {
  const amb = S.ents.filter(e => e.s3w === 'amb' && !e.dead);
  if (!s3WolfOn() || !s3WolfNight() || !s3Live() || s3S().watch) { for (const e of amb) if (!e.aw && !(mdist(e, P) < 12 && los(e.x, e.y, P.x, P.y))) e.dead = 1; return; }
  for (const v of S3_VIL[mapId()]) {
    const F = s3FoldPos(v); if (!F || amb.length >= 2) continue;
    for (let i = 0; i < 30; i++) {
      const x = F.fold[0] + ri(-10, 10), y = F.fold[1] + ri(-10, 10), d = Math.abs(x - F.fold[0]) + Math.abs(y - F.fold[1]);
      if (d < 7 || !inb(x, y) || !passMon(x, y) || entAt(x, y) || inTown(x, y) || (mdist({ x, y }, P) < 10 && los(x, y, P.x, P.y))) continue;
      const e = spawnFoe('wolf', x, y); e.s3w = 'amb'; amb.push(e); break;
    }
  }
}
{ const tp0 = tickPlayer; tickPlayer = function (o) { tp0(o); if (S && !S.over && S.t % 60 === 0) s3WolfAmb(); }; }
ODEF[O.S3_FOLD].hint = () => { const s = s3S(); return SE_H('找管圈的守圈', '', s.watch ? '守圈中：打退每一波狼' : '夜裡狼會來・傍晚 17 點以後找管圈的接活', !S.ents.some(e => e.def === 's3_keeper' && !e.dead)); };
ODEF[O.S3_FOLD].use = () => { const e = S.ents.find(x => x.def === 's3_keeper' && !x.dead); if (e) UI.interact(e); else UI.info('羊圈', '圈裡擠著幾隻羊，木柵上有新的爪痕。管圈的半夜才回家。'); };
// 天亮：沒人守的羊圈可能被咬，村子好感掉
{ const D0 = dawn; dawn = function () {
  D0(); if (!S || S.over) return;
  const t = S.t - 720; if (TM.seasonOf(t) !== 3 || TM.dayOfSeason(t) < S3.WOLF.from) return;
  const s = s3S();
  for (const m in S3_VIL) for (const v of S3_VIL[m]) {
    if (s.bit[v[0]] === day() || s.guard[v[0]] === seNight()) continue;   // 清晨的 seNight 還是昨夜：昨夜有人守就沒事
    if (wr('s3bite:' + v[0], day()) >= S3.WOLF.bite || s3BzStrike()) continue;
    s.bit[v[0]] = day(); const T = S3_VTOWN[m]; fvToday(fvState(T)).last = day(); fvSet(fvState(T).v - 1, v[1] + '的羊圈被狼咬了', regionOf(m) !== regionOf(mapId()), T);   // 人在別的大區：好感照扣，訊息列不講（7O）
    if (mapId() === m) log(`${v[1]}的羊圈昨夜叫狼咬了，死了兩隻羊。村裡的人看你的眼神有點怨——沒人守圈。`, 'bad');
  }
}; }
// 畫：夜裡柵外的狼眼（光影後）
{ const NL0 = nightLife; nightLife = function (now, hh, na, wx) {
  NL0(now, hh, na, wx);
  if (!S || !s3WolfOn() || na < .2) return;
  for (const v of S3_VIL[mapId()]) {
    const F = s3FoldPos(v); if (!F) continue;
    for (let i = 0; i < 5; i++) {
      const a = h2(i, v[0].length, 1386) * Math.PI * 2, r = 7 + i, x = (F.fold[0] + Math.cos(a) * r) * 16 - camx, y = (F.fold[1] + Math.sin(a) * r) * 16 - camy;
      if (x < -8 || y < -8 || x > VW + 8 || y > VH + 8 || Math.sin(now / 900 + i * 2.1) < -.3) continue;
      const al = Math.min(1, na * 1.3), sx = Math.round(x + Math.sin(now / 1700 + i) * 3), sy = Math.round(y);
      R(vg, `rgba(180,255,120,${al * .25})`, sx - 1, sy - 1, 8, 4); R(vg, `rgba(200,255,140,${al})`, sx, sy, 2, 1); R(vg, `rgba(200,255,140,${al})`, sx + 4, sy, 2, 1);
    }
  }
}; }

/* ---------- 施粥（鎮西城神龕的粥鍋）：冬天排隊的人多、捐糧、幫忙舀粥 ---------- */
const S3_GIVE = (it) => !it.st && ITEMS[it.id] && (SE_GRAIN.includes(it.id) || ITEMS[it.id].t === 'food');
WK_TALK.push((e) => {
  if (e.def !== 'zx_monk' || seSeason() !== 3) return [];
  const z = typeof zxZhouNow === 'function' ? zxZhouNow() : -1, have = P.inv.filter(S3_GIVE).reduce((n, it) => n + it.n, 0), done = s3S().ladle === z;
  return [{ act: 's3_give', label: '捐糧給粥棚', extra: have ? `身上吃食 ${Math.min(5, have)} 份・善名・鎮上人緣` : '身上沒有吃食', dis: !have },
    { act: 's3_ladle', label: '幫忙舀粥', extra: z < 0 ? '施粥的時辰才要人・清晨 6 點、傍晚 5 點' : done ? '這一頓幫過了' : `${S3.ZHOU.mins / 60} 小時・善名・鎮上人緣`, dis: z < 0 || done }];
});
WK_ON.s3_give = function () {
  let n = 0; for (const it of P.inv.filter(S3_GIVE)) { const k = Math.min(it.n, 5 - n); if (k <= 0) break; takeItems(it.id, k); n += k; }
  if (!n) return; favorAdd(Math.ceil(n / 2), '捐糧施粥', 'zhenxi'); lawDeed('alms', true);
  this.line = `「阿彌陀佛，${n} 份，夠好幾個人喝一碗了。」`; log(`你把 ${n} 份吃食捐給了粥棚。`, 'good'); UI.refresh();
};
WK_ON.s3_ladle = function () { headClose(); s3Ladle(); };
function s3Ladle(go) {
  const z = zxZhouNow(); if (z < 0 || s3S().ladle === z) return;
  if (!go) return actRing(S3.ZHOU.mins, '舀粥', () => s3Ladle(1), { still: 1 });
  if (!passTime(S3.ZHOU.mins, { fat: 3 })) return;
  s3S().ladle = z; favorAdd(S3.ZHOU.fav, '幫忙施粥', 'zhenxi'); lawDeed('alms', true); P.sat = Math.min(100, P.sat + 10);
  log('你站在大鍋邊，一勺一勺把粥舀進排隊的人碗裡。廟祝最後也給你盛了一碗。', 'good'); UI.refresh();
}
{ const G0 = ODEF[O.ZX_GRUEL] && ODEF[O.ZX_GRUEL].hint; if (G0) ODEF[O.ZX_GRUEL].hint = function () { const h = G0.apply(this, arguments); if (h && seSeason() === 3 && zxZhouNow() >= 0) h.st = '冬天排隊的人多：找廟祝捐糧、幫忙舀粥'; return h; }; }

/* ---------- 說明 ---------- */
// 「過日子」那排頁籤已滿（再加一個會折行、別頁要捲），放「野外」類：這幾件多半在鎮外
HELP_GROUP[2].push('四季的事（二）');
HELP_LEAD['四季的事（二）'] = '四季的事的另一半：放牲、泥路、蟬蛻與蛇、洗衣埠、囤冬、候鳥、狼群下山、冬天的施粥。';
{ const HP0 = helpPages; helpPages = function () {
  const p = HP0();
  p.push(['四季的事（二）', kv([
    ['放牲', `春天 ${S3.HERD.from}–${S3.HERD.to} 時，枯柳村、鹽井村、瘴口村與灰窯田邊的草地上放著牛羊。偶爾跑丟一頭：主人頭上冒黃「！」，找他接下，撞草地邊的蹄印循著追（${S3.HERD.track} 分，看追蹤），一串蹄印通到牠；撞牠「牽住」，牽回去交還得 ${S3.HERD.pay} 兩與人緣。暗路：牽去給收贓的（後巷、鬼市、貨郎）賣 ${S3.HERD.sell} 兩，算偷竊，還更缺德`],
    ['化雪泥路', `春第 1–${S3.MUD.days} 日，官道、灰窯原與西北郊的土路成了爛泥：路上腳程 ×${S3.MUD.pace}，乘黃車多花一半時間。驛站以東的路邊每天有一兩輛陷住的車：幫忙推（1 小時，看膂力）得 ${S3.MUD.pay[0]}–${S3.MUD.pay[1]} 兩；暗路：趁亂摸貨`],
    ['蟬蛻與蛇', `夏天，青霧藥林、枯骨獸徑的樹上有蟬蛻可採（入藥：涼、安神）。草叢裡看得到一段蛇身：走到牠身邊 ${Math.round(S3.SNAKE.near * 100)}% 被咬（中毒），林下草裡亂走也偶爾被咬；穿靴減半、帶雄黃（藥鋪 6 兩）再少七成。撞上去打蛇得蛇肉（烹食）、蛇膽（入藥）`],
    ['洗衣埠的閒話', `夏天 ${S3.WASH.from}–${S3.WASH.to} 時，灰窯鎮西的小溪邊、渡陰關石橋北邊的石埠上有人洗衣。站旁邊聽半小時：多半說的是當下的事（大事、市面、物價、節、誰家遭賊，說不定說到你），也有暗路的線索，記進傳聞。一天一次，再站就被趕、鎮上人緣 −1`],
    ['囤冬', `秋第 ${S3.HOARD.from}–30 日，三鎮的柴、糧一天天漲（到秋末 ×${S3.HOARD.top}），乾貨 ×${S3.HOARD.dry}。廣場邊碼起柴垛、挑擔的人多了；灰窯與渡陰關的委託榜每天兩張代送單（柴、乾貨或糧），報酬比平常好`],
    ['候鳥過境', `秋第 ${S3.BIRD.from}–${S3.BIRD.to} 日，天上有雁陣，灰窯原小溪南段、腐骨沼北岸、官道河谷的水邊停著鳥群。靠近（看得到的距離減 2 格內）每走一步可能驚飛：身法、偷竊熟練越好越穩，從下風 ×0.4。摸到身邊、手上拿弓撞上去射：得鳥肉、羽毛。三根羽毛加一根柴做五支翎羽箭，射出去每支傷害 +25%`],
    ['狼群下山', `冬第 ${S3.WOLF.from}–30 日，村子（與灰窯田邊）夜裡柵外看得到狼眼，羊圈旁有管圈的。傍晚 17 點以後找他守圈一夜：夜深狼來 ${S3.WOLF.waves.join('、')} 頭兩波，打退得 ${S3.WOLF.pay} 兩與人緣。沒人守的夜裡羊圈可能被咬，村子人緣 −1。暴風雪來襲那幾天，鎮門外的狼歸暴風雪管`],
    ['施粥', '冬天，鎮西城神龕前的粥鍋施粥時（清晨 6 點、傍晚 5 點）排隊的人多一倍。找廟祝：捐糧（身上的吃食，一次最多 5 份）、幫忙舀粥（1 小時，一頓一次），都算施捨的善，鎮西城人緣上升']])]);
  return p;
}; }
