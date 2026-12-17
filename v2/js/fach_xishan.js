'use strict';
/* V2-9J 西山的勢：窯幫（灰窯鎮西門外的龍窯）、白虎軍（鎮西城校場）、屍傀門（殃宅）、蠱母堂（蠱巢）、窮奇寨（窮奇洞）。
 * 每一家：總壇的樣子（9C 的旗、燈、標誌物、門額或立牌、徽紋，加一件大件地標與一種地面）、一段定時的事（到時辰人聚過去做、說一兩句）、
 * 一塊差事牌與四五件差事樣板（9B fqTpl）、兩件事件（9B feDef，整區有兩件是兩家對上：走屍、白虎軍圍寨）。
 * 圖在 art_fach_xishan.js；差事與事件的底在 facq.js、face.js（docs/specs/batch39/api_9B.md、api_9C.md）。
 * 存檔 S.xj = { seen: { 定時的事: 哪天提過 } }，舊檔沒有就補。不碰販人、擄人：邪派只做貨、賬、消息、打鬥、蟲與獸。 */

/* ---------- 東西 ---------- */
Object.assign(ITEMS, {
  xj_bowl: { n: '窯幫粗瓷碗', t: 'goods', v: 6, w: 1, ic: 'xj_bowl', desc: '龍窯新出的粗瓷碗，碗底蓋著窯幫的戳。厚實，摔兩下都不破。' },
  xj_odd: { n: '窯變瓷', t: 'valuable', v: 90, w: 1, ic: 'xj_odd', desc: '一窯裡只出一件的異色瓷，紫裡透藍，燈下看有金絲。燒窯的人說這是窯神賞的。' },
  xj_crate: { n: '窯貨箱', t: 'quest', v: 0, w: 3, ic: 'xj_crate', desc: '稻草塞得滿滿的一箱瓷器，箱蓋上蓋著窯幫的戳。輕放。' },
  xj_grain: { n: '白虎軍糧袋', t: 'quest', v: 0, w: 3, ic: 'qq3_grain', desc: '麻袋裝的軍糧，印著白虎軍的字號。送到驛站，交給押糧的兵。' },
  xj_pillbox: { n: '鎮屍丸匣', t: 'quest', v: 0, w: 1, ic: 'yzh_pill', desc: '一只黑漆小匣，裡頭十顆鎮屍丸，貼著殃宅的白封條。給義莊的。' },
  xj_danbox: { n: '解瘴丹包', t: 'quest', v: 0, w: 1, ic: 'gc_dan', desc: '油紙包著的一包解瘴丹，繩結打成蠱母堂的樣子。給瘴口村的。' }
});
Object.assign(ICON_FIX, {
  // 粗瓷碗：灰白的厚碗，碗口一道褐邊
  xj_bowl: ['................', '................', '................', '................', '................', '..nnnnnnnnnnnn..', '.nbBBBBBBBBBBbn.', '.nWWWWWWWWWWWan.', '.naWWWWWWWWWan..', '..naWWWWWWWan...', '...naaWWWaan....', '....nnaaann.....', '.....nbbbn......', '.....nnnnn......', '................', '................'],
  // 窯變瓷：紫藍的瓶，金絲
  xj_odd: ['................', '......uuuu......', '......usSu......', '.......uu.......', '......usSu......', '.....usssSu.....', '....usssssSu....', '...usyysssssu...', '...ussSyyssSu...', '...usssssyysu...', '...usSsssssSu...', '....usssssSu....', '.....usssSu.....', '......uuuu......', '................', '................'],
  // 窯貨箱：稻草塞口的木箱
  xj_crate: ['................', '................', '...y.y..y.y.y...', '..nnnnnnnnnnnn..', '..nBBBBBBBBBBn..', '..nBbbbbbbbbBn..', '..nBbnnbbnnbBn..', '..nBBBBBBBBBBn..', '..nBbbbbbbbbBn..', '..nBbbbbbbbbBn..', '..nBBBBBBBBBBn..', '..nBbbbrrbbbBn..', '..nBbbbrrbbbBn..', '..nnnnnnnnnnnn..', '................', '................']
});
// 軍糧、丸匣、丹包：借原圖（照 ICON_FIX 的物品 id 取圖）
Object.assign(ICON_FIX, { xj_grain: ICON_FIX.qq3_grain, xj_pillbox: ICON_FIX.yzh_pill, xj_danbox: ICON_FIX.gc_dan });
FACX_EMB.f_yaobang = FDS_EMB_YB;   // 窯幫沒有舊版徽：借 9C 畫的窯口（勢力面板、差事牌、右欄都用）
fqFac('yaobang', { n: '窯幫', ic: 'f_yaobang', rep: () => gd('yaobang').rep,
  add: (n, why) => { const g = gd('yaobang'), v0 = g.rep; g.rep = r2(Math.max(0, v0 + n)); n = r2(g.rep - v0); if (n) log(`窯幫聲望 ${n > 0 ? '+' : ''}${n}（${Math.floor(g.rep)}）${why ? '・' + why : ''}。`, n > 0 ? 'good' : 'bad'); } });

/* ---------- 地點 ---------- */
const XJ = {
  kiln: [50, 12],            // 灰窯：龍窯的本體（左下那格），寬三格（50–52）、高六格（7–12）；火口朝南
  arch: [17, 20],            // 鎮西：白石虎坊左柱，右柱 21，中間三格走人
  pup: [[17, 20], [18, 20], [19, 20], [26, 20], [27, 20], [28, 20]],   // 殃宅天井北邊一排屍傀架
  fan: [[16, 23], [29, 23]],
  toad: [21, 61],            // 瘴澤：巨蟾骨架本體（左下），寬四格（21–24）、高兩格（60–61）
  gate: [26, 31],            // 窮奇洞：獸骨寨門左柱，右柱 29（原來的木柵門 27–28 不動）
  totem: [24, 32], wine: [14, 21], spit: [30, 23]
};
// 窯幫的定時「開窯」：每三天（日子能被 3 整除）清晨
const xjKilnDay = (d) => (d === undefined ? day() : d) % 3 === 0;
const xjMin = () => (S ? S.t % 1440 : 0);

/* ---------- 大件地標、地面：每次蓋好那張圖就擺上（擺完再讓 9C 套一次門面） ---------- */
const XJ_LIGHT = { [O.XS_KILN]: '255,110,50', [O.XS_TOAD]: '150,240,110', [O.XS_SPIT]: '255,160,60' };
function xjPut(x, y, o, v, force) {
  const k = K(x, y); if (!force && OB[k]) return false;
  OB[k] = o; if (v === undefined) delete OVAR[k]; else OVAR[k] = v;
  if (ODEF[o].l && CUR_MAP && !SFL_CAVE.has(CUR_MAP)) LIGHTS.push({ x, y, r: ODEF[o].l, o, c: XJ_LIGHT[o] || '255,200,140', xj: 1 });
  return true;
}
// 一塊 w×h 的大件：本體在左下，其餘格放擋路的空物件
function xjBig(x0, y0, w, h, o, b) { for (let y = y0 - h + 1; y <= y0; y++) for (let x = x0; x < x0 + w; x++) xjPut(x, y, x === x0 && y === y0 ? o : b, undefined, 1); }
const SFL_CAVE = new Set(['yangzhai', 'guchao', 'qiongqi']);
// 9C 的件（旗、燈、標誌物、立牌）照各家的門口單擺；門前 3×3 的徽紋在下面 XJ_EMB 畫
const XJ_PLACE = {
  wild() {
    const [x, y] = XJ.kiln; xjBig(x, y, 3, 6, O.XS_KILN, O.XS_KILNB);
    for (const [rx, ry, v] of [[46, 13, 0], [47, 13, 1], [45, 6, 1], [46, 6, 0], [47, 6, 1], [45, 4, 0]]) xjPut(rx, ry, O.XS_RACK, v);
    xjFds('yaobang', [['post', 44, 13], ['mark', 45, 13, 0], ['flag', 48, 13], ['lamp', 50, 13], ['flag', 52, 13]]);
  },
  zhenxi() { const [x, y] = XJ.arch; xjPut(x, y, O.XS_ARCH, undefined, 1); xjPut(x + 4, y, O.XS_PIL, undefined, 1); xjFds('warlord', [['flag', 26, 20], ['flag', 27, 20], ['flag', 28, 20], ['flag', 16, 23], ['flag', 16, 26]]); },
  yangzhai() { XJ.pup.forEach(([x, y]) => xjPut(x, y, O.XS_PUP)); XJ.fan.forEach(([x, y]) => xjPut(x, y, O.XS_FAN)); xjFds('shikui', [['flag', 19, 34], ['flag', 26, 34]]); },
  zhangze() { const [x, y] = XJ.toad; xjBig(x, y, 4, 2, O.XS_TOAD, O.XS_TOADB); xjFds('gumu', [['flag', 12, 64], ['flag', 17, 64], ['lamp', 13, 63], ['mark', 12, 63, 0]]); },
  guchao() { xjFds('gumu', [['flag', 25, 32], ['mark', 31, 35, 1]]); },
  qiongqi() {
    const [x, y] = XJ.gate; xjPut(x, y, O.XS_BGATE, undefined, 1); xjPut(x + 3, y, O.XS_BGATEB, undefined, 1);
    xjPut(...XJ.totem, O.XS_TOTEM); xjPut(...XJ.wine, O.XS_WINE); xjPut(XJ.spit[0], XJ.spit[1], O.XS_SPIT); xjPut(XJ.spit[0] + 1, XJ.spit[1], O.WIDE);
    xjFds('qiongqi', [['flag', 21, 32], ['flag', 34, 32]]);
  }
};
// 只擺在空格上（別人的東西不動）
function xjFds(f, L) { for (const [p, x, y, v] of L) if (!OB[K(x, y)]) facDressPut(f, p, x, y, v); }
const XJ_EMB = { wild: ['yaobang', 51, 15], zhenxi: ['warlord', 19, 22], yangzhai: ['shikui', 22, 31], zhangze: ['gumu', 14, 66], guchao: ['gumu', 28, 34], qiongqi: ['qiongqi', 27, 33] };
function xjApply(m) {
  for (let i = LIGHTS.length - 1; i >= 0; i--) if (LIGHTS[i].xj) LIGHTS.splice(i, 1);
  XJ_PLACE[m]();
  if (FDS_HOOKED.has(m)) fdsApply(m);
  if (SFL_CAVE.has(m)) { sflLights(); for (const L of LIGHTS) { const f = FDS_OF(L.o); L.c = f ? FDS_SET[f[0]].light : XJ_LIGHT[L.o] || L.c; } }
}
for (const m in XJ_PLACE) { const B0 = MAPS[m].build; MAPS[m].build = function () { const r = B0.apply(this, arguments); const c0 = CUR_MAP; CUR_MAP = m; xjApply(m); CUR_MAP = c0; return r; }; }
{ const W0 = buildWorld; buildWorld = function () { const r = W0.apply(this, arguments); xjApply('wild'); return r; }; }
// 地面：灰窯龍窯前的紅磚地與晾坯場；校場點將台前的白灰線；殃宅天井的紙錢；蠱巢罐室的螢苔；窮奇洞寨門裡的碎骨與乾草
const XJ_FLOOR = {
  wild: (g) => { xjTiles(g, 44, 13, 54, 14, (x, y, px, py) => { R(g, '#8a4a30', px, py, 16, 16); for (let j = 0; j < 4; j++) { R(g, '#6a3422', px, py + j * 4 + 3, 16, 1); R(g, '#6a3422', px + ((j + x) % 2) * 8 + 3, py + j * 4, 1, 4); } R(g, 'rgba(255,200,140,.12)', px, py, 16, 2); });
    xjTiles(g, 44, 3, 49, 7, (x, y, px, py) => { R(g, '#b89a72', px, py, 16, 16); R(g, '#a8885e', px + (h2(x, y, 3601) * 12 | 0), py + (h2(y, x, 3602) * 12 | 0), 3, 2); R(g, '#c8ae86', px, py, 16, 1); }); },
  zhenxi: (g) => xjTiles(g, 17, 23, 28, 29, (x, y, px, py) => { if (y === 23 || y === 29) R(g, 'rgba(240,244,250,.55)', px, py + 7, 16, 2); if ((x - 17) % 3 === 0 && y > 23 && y < 29) R(g, 'rgba(240,244,250,.5)', px + 6, py + 6, 4, 4); }),
  yangzhai: (g) => xjTiles(g, 14, 19, 31, 27, (x, y, px, py) => { for (let i = 0; i < 2; i++) if (h2(x * 2 + i, y, 3611) > .6) { const a = px + (h2(x, y + i, 3612) * 12 | 0), b = py + (h2(y, x + i, 3613) * 12 | 0); R(g, '#e8e4da', a, b, 4, 4); R(g, '#b0aca0', a + 1, b + 1, 2, 2); } }),
  guchao: (g) => xjTiles(g, 39, 21, 52, 31, (x, y, px, py) => { if (h2(x, y, 3621) > .55) { const a = px + (h2(x, y, 3622) * 12 | 0), b = py + (h2(y, x, 3623) * 12 | 0); R(g, 'rgba(138,208,106,.55)', a, b, 3, 2); R(g, '#b8ff8a', a + 1, b, 1, 1); } }),
  qiongqi: (g) => xjTiles(g, 19, 32, 36, 37, (x, y, px, py) => { if (h2(x, y, 3631) > .55) { const a = px + (h2(x, y, 3632) * 11 | 0), b = py + (h2(y, x, 3633) * 12 | 0); R(g, '#d0bc90', a, b, 5, 2); R(g, '#e8dcb8', a, b, 2, 2); R(g, '#d0bc90', a + 4, b - 1, 1, 4); } if (h2(x, y, 3634) > .7) R(g, '#a8925a', px + 2, py + 11, 9, 2); })
};
function xjTiles(g, x0, y0, x1, y1, fn) { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const k = K(x, y); if (!inb(x, y) || ZN[k] >= 0 || GR[k] === G.WATER || GR[k] === G.DEEP || (OB[k] && isWallObj(OB[k]))) continue; fn(x, y, x * 16, y * 16); } }
// 門前的徽紋：照 9C fdsFloor 的畫法（石框、這家的底色、徽放大兩倍淡淡嵌進去）
function xjEmbFloor(g, f, cx, cy) {
  const S0 = FDS_SET[f], px = (cx - 1) * 16, py = (cy - 1) * 16;
  g.save(); g.beginPath(); xjTiles(g, cx - 1, cy - 1, cx + 1, cy + 1, (x, y, qx, qy) => g.rect(qx, qy, 16, 16)); g.clip();
  R(g, 'rgba(30,26,36,.55)', px + 3, py + 3, 42, 42); R(g, '#8a8894', px + 4, py + 4, 40, 40); R(g, '#a8a6b0', px + 4, py + 4, 40, 1);
  R(g, S0.trim, px + 6, py + 6, 36, 36); R(g, S0.cloth, px + 7, py + 7, 34, 34); for (let i = 0; i < 4; i++) R(g, 'rgba(255,255,255,.08)', px + 7, py + 15 + i * 8, 34, 1);
  g.globalAlpha = .85; g.imageSmoothingEnabled = false; g.drawImage(fdsEmb(f, 16), px + 8, py + 8, 32, 32); g.globalAlpha = 1; g.restore();
}
{ const F0 = floorPass; floorPass = function (g) { const r = F0.apply(this, arguments); if (XJ_FLOOR[CUR_MAP]) XJ_FLOOR[CUR_MAP](g); const E = XJ_EMB[CUR_MAP]; if (E) xjEmbFloor(g, ...E); return r; }; }
// 屍傀架：半夜點名（00:00–00:40）一起轉頭
const xjRollCall = () => xjMin() < 40;
{ const V0 = variantOf; variantOf = function (o, x, y, k) { if (o === O.XS_PUP) return xjRollCall() ? 1 : 0; return V0.apply(this, arguments); }; }
for (const o of [O.XS_KILN, O.XS_KILNB, O.XS_RACK, O.XS_ARCH, O.XS_PIL, O.XS_PUP, O.XS_FAN, O.XS_TOAD, O.XS_TOADB, O.XS_BGATE, O.XS_BGATEB, O.XS_TOTEM, O.XS_WINE, O.XS_SPIT])
  Object.assign(ODEF[o], { use() { UI.info(ODEF[o].n, ODEF[o].t + (XJ_WHEN[o] ? '\n\n' + XJ_WHEN[o] : '')); }, hint() { return { how: '撞上去', act: '看', t: '', st: XJ_WHEN[o] || '', off: false }; } });
const XJ_WHEN = { [O.XS_KILN]: '每三天清晨開一次窯，窯工都聚到火口。', [O.XS_KILNB]: '每三天清晨開一次窯。', [O.XS_ARCH]: '清晨點卯、傍晚收操，兵在坊後的校場列隊。', [O.XS_PIL]: '清晨點卯、傍晚收操。',
  [O.XS_PUP]: '半夜點名的時候，它們會一起轉頭。', [O.XS_TOAD]: '黃昏時蠱女在洞裡的罐室餵蠱。', [O.XS_TOADB]: '黃昏時蠱女在洞裡的罐室餵蠱。', [O.XS_SPIT]: '入夜以後，寨裡的人都在聚義堂喝酒。', [O.XS_TOTEM]: '入夜以後，寨裡的人都在聚義堂喝酒。' };

/* ---------- 定時的事：到了時辰這家的人聚過去，說一兩句；不擋路、不開面板，訊息列提一次 ---------- */
const XJ_RT = {}, XJ_RT_IDS = new Set();
const XJ_LK = {
  kiln: { head: 'band', hair: '#2a2420', skin: 3, body: 'apron', cloth: '#6a4a3a', pants: '#3a3028' },
  kilnhead: { head: 'bald', hair: '#777', skin: 3, body: 'tunic', cloth: '#7a3a22', trim: '#e8c070', pants: '#3a3028' },
  bh: BH_LOOK(2), bhwu: BH_LOOK(1, { head: 'beard', hair: '#4a4038', trim: '#e8ecf2' }),
  gu: { head: 'bun', hair: '#2a2028', skin: 1, body: 'robe', cloth: '#3a2a3a', trim: '#8ad06a' },
  lou: QQ3_LOOK.lou
};
// on(m)：分鐘數（一天裡的）在不在時辰裡；crew：[[x, y, 名, 樣子, 朝向]]；say：輪流說的話；msg：第一次撞見寫進訊息列
function xjRoutine(id, o) {
  XJ_RT[id] = Object.assign({ id }, o);
  o.crew.forEach(([x, y, n, look, dir], i) => { const k = `xjr_${id}_${i}`; XJ_RT_IDS.add(k); DEF[k] = { id: k, n, role: o.role, job: o.job || 'craft', temper: 'quiet', lvl: 4, per: 3, brave: 1, look, map: o.m, pos: [x, y], sched: [[0, x, y, dir || 0]], lines: o.say }; });
}
xjRoutine('kiln', { m: 'wild', role: '窯幫・開窯', job: 'miner', on: () => xjKilnDay() && xjMin() >= 330 && xjMin() < 420, msg: '龍窯開窯了：窯工都聚到火口，一件一件把瓷器搬出來。灰窯天星分號今天多一批粗瓷碗。',
  crew: [[51, 14, '窯頭', XJ_LK.kilnhead, 1], [49, 14, '窯工', XJ_LK.kiln, 1], [53, 15, '窯工', XJ_LK.kiln, 1], [50, 15, '窯工', XJ_LK.kiln, 1]],
  say: ['「開窯嘍——」', '「輕點！這一窯是青的。」', '「這只裂了，擱一邊。」', '「火候正好，窯神賞臉。」'] });
xjRoutine('dianmao', { m: 'zhenxi', role: '白虎軍・點卯', job: 'soldier', on: () => (xjMin() >= 360 && xjMin() < 420) || (xjMin() >= 1080 && xjMin() < 1120), msg: '校場上白虎軍列隊了：清晨點卯、傍晚收操，伍長一個一個喊名字。',
  crew: [[25, 23, '白虎軍伍長', XJ_LK.bhwu, 0], [23, 25, '白虎營兵', XJ_LK.bh, 1], [25, 25, '白虎營兵', XJ_LK.bh, 1], [27, 25, '白虎營兵', XJ_LK.bh, 1], [23, 27, '白虎營兵', XJ_LK.bh, 1], [25, 27, '白虎營兵', XJ_LK.bh, 1], [27, 27, '白虎營兵', XJ_LK.bh, 1]],
  say: ['「點卯——到！」', '「站直了！白虎軍的兵，腰桿是直的。」', '「收操！明早卯時，一個都不許少。」', '「左——轉！」'] });
xjRoutine('dianming', { m: 'yangzhai', role: '屍傀門・點名', on: () => xjRollCall(), msg: '半夜了。院裡的屍傀架上，一排屍傀同時轉過頭來——殃宅在點名。',
  crew: [[23, 21, '點名的門人', YZH_LOOK.steward, 1]], say: ['「……一、二、三……都在。」', '「家人們，歇了。」', '「……少了一個？不，在。」'] });
xjRoutine('weigu', { m: 'guchao', role: '蠱母堂・餵蠱', job: 'herb', on: () => xjMin() >= 1080 && xjMin() < 1140, msg: '黃昏了，蠱女們端著缽進了罐室，一罐一罐掀開油紙餵蠱。罐子裡沙沙響成一片。',
  crew: [[42, 24, '餵蠱的蠱女', XJ_LK.gu, 1], [47, 25, '餵蠱的蠱女', XJ_LK.gu, 1], [46, 28, '餵蠱的蠱女', XJ_LK.gu, 3]], say: ['「乖，吃吧。」', '「這罐餓瘦了，多給一勺。」', '「別伸手，牠認生。」'] });
xjRoutine('jiu', { m: 'qiongqi', role: '窮奇寨・喝酒', job: 'soldier', on: () => xjMin() >= 1200 && xjMin() < 1380, msg: '入夜了，窮奇寨的人都聚到聚義堂的火塘邊，一碗一碗地喝。',
  crew: [[25, 23, '喝酒的嘍囉', XJ_LK.lou, 3], [29, 21, '喝酒的嘍囉', XJ_LK.lou, 2]], say: ['「乾！」', '「敬窮奇！」', '「再來一碗，三碗不倒！」', '「肉呢？肉烤好了沒？」'] });
// 每格畫面對一次：該來的人擺上、時辰過了收走（照 face.js feSync）
function xjRtSync() {
  const want = new Set(); for (const id in XJ_RT) { const R0 = XJ_RT[id]; if (R0.m === CUR_MAP && R0.on()) R0.crew.forEach((c, i) => want.add(`xjr_${id}_${i}`)); }
  for (const e of S.ents.slice()) if (XJ_RT_IDS.has(e.def) && !want.has(e.def) && !(HEAD && HEAD.e === e)) S.ents.splice(S.ents.indexOf(e), 1);
  for (const id of want) if (!S.ents.some(e => e.def === id)) { const n = mkNpc(DEF[id]); n.id = id; S.ents.push(n); placeNear(n, DEF[id].pos[0], DEF[id].pos[1]); }
}
{ const fs0 = festSync; festSync = function () { fs0(); if (!S || !P || !OB) return; xjRtSync(); }; }
// 每 20 分鐘挑一個人說一句；第一次撞見寫一行訊息
function xjRtTick() {
  if (!S || P._away) return; const X = S.xj || (S.xj = { seen: {} }); X.seen = X.seen || {};
  for (const id in XJ_RT) {
    const R0 = XJ_RT[id]; if (R0.m !== CUR_MAP || !R0.on()) continue;
    const L = S.ents.filter(e => !e.dead && e.def && e.def.startsWith(`xjr_${id}_`)); if (!L.length) continue;
    if (X.seen[id] !== day() + ':' + (xjMin() < 720 ? 0 : 1)) { X.seen[id] = day() + ':' + (xjMin() < 720 ? 0 : 1); log(R0.msg, 'sys'); }
    if (S.t % 20 === 0) { const e = L[(S.t / 20) % L.length | 0]; say(e, R0.say[(S.t / 20 | 0) % R0.say.length]); }
  }
}
{ const M0 = mapTick; mapTick = function (o) { M0(o); xjRtTick(); }; }
// 開窯那天清晨：灰窯天星分號多一批粗瓷碗（三天）
{ const D0 = dawn; dawn = function () { D0(); if (S && !S.over && xjKilnDay()) feFx({ k: 'stock', shop: 'hy_market', id: 'xj_bowl', n: 6, p: 8, days: 3 }); }; }

/* ---------- 差事牌 ---------- */
fqBoard('fq_yb', { f: 'yaobang', m: 'wild', x: 49, y: 13, n: '龍窯口的窯幫差事牌' });
fqBoard('fq_wl', { f: 'warlord', m: 'zhenxi', x: 23, y: 20, n: '白石虎坊下的白虎軍差事牌' });
fqBoard('fq_wl_bh_wu', { f: 'warlord', who: 'bh_wu', m: 'guandao', n: '渡陰關白虎伍長' });
fqBoard('fq_sk', { f: 'shikui', m: 'yangzhai', x: 27, y: 32, n: '殃宅門廳的差事牌' });
fqBoard('fq_gm', { f: 'gumu', m: 'guchao', x: 26, y: 33, n: '蠱巢洞口的差事牌' });
fqBoard('fq_qq', { f: 'qiongqi', m: 'qiongqi', x: 32, y: 32, n: '窮奇寨門裡的差事牌' });

/* ---------- 窯幫 ---------- */
fqTpl('y_clay', { f: 'yaobang', n: '運坯土', kind: 'at', mk: 'sacks', w: 3, pay: 14, rep: 2, days: 2, act: '挖土挑回', hrs: 2, prof: 'kuang', fat: 2,
  say: '「坯土不夠了。去河灘挖兩擔黏的，要黃裡帶青那種。」', note: '到河灘的記號那裡挖兩小時。',
  gen: (c) => Object.assign(fqAt(c, [['wild', 31, 21, '鎮西河灘'], ['wild', 30, 36, '河灣淺灘']], 'sacks'), { title: '運兩擔坯土' }),
  doneLine: '兩擔坯土挑上了坡。回窯幫交差。' });
fqTpl('y_fire', { f: 'yaobang', n: '守窯火', kind: 'at', mk: 'lamp', w: 2, pay: 18, rep: 2, days: 2, act: '守窯火', dawnEnd: 1, prof: 'kuang', fat: 2,
  say: '「這一窯要燒一整夜。半夜添兩回柴，火不能斷，斷了一窯全廢。」', note: '入夜（20:00 以後）到龍窯口，守到 05:00。窯邊有柴。',
  gen: (c) => Object.assign(fqAt(c, [['wild', 52, 14, '龍窯口']], 'lamp'), { night: 1, title: '守一夜窯火' }),
  doneLine: '半夜添了兩回柴，火一直沒斷。天亮了，回窯幫交差。' });
fqTpl('y_recipe', { f: 'yaobang', n: '找回試釉方子', kind: 'at', mk: 'door', w: 2, pay: 16, rep: 2, days: 3, act: '討方子',
  say: '「新試的釉方子，讓一個學徒抄了帶走，人在鎮上。方子要拿回來，人別打。」', note: '好好問要一小時；塞錢馬上拿回來，但要自己出 10 兩。',
  pickText: '學徒的屋子。門縫裡看得到桌上攤著一張寫滿字的紙。',
  pick: [['好好問・1 小時', (q) => actRing(60, '講道理', () => { if (!passTime(60, {})) return; gainProf('shuo', 3); fqDone(q, '學徒紅著臉把方子還了：「我只是想學。」回窯幫交差。'); })],
    ['塞他 10 兩・馬上', (q) => { if (P.gold < 10) return log('銀兩不夠。', 'bad'); P.gold -= 10; fqDone(q, '學徒收了錢，把方子塞給你。回窯幫交差。'); }]],
  gen: (c) => Object.assign(fqAt(c, [['wild', 88, 29, '窯工棚戶'], ['wild', 70, 28, '灰窯鎮上']], 'door'), { title: '找回試釉方子' }) });
fqTpl('y_gy', { f: 'yaobang', n: '清古窯', kind: 'kill', w: 2, pay: 26, rep: 3, days: 3, min: 2, foe: { shikui: 1 },
  say: '「西門外的古窯，夜裡有東西爬出來，窯工都不敢去取土。進去清一清。」', note: '古窯在龍窯西邊的崖下。打倒三具裡頭的行屍。屍傀門不喜歡有人動那些屍。',
  gen: (c) => ({ foes: ['corpse'], need: 3, title: '清古窯裡的行屍 ×3', go: { m: 'wild', x: GY_MOUTH[0], y: GY_MOUTH[1] + 1, n: '古窯' }, where: '灰窯西門外・古窯' }),
  doneLine: '古窯裡安靜了。回窯幫交差。' });
fqTpl('y_ship', { f: 'yaobang', n: '押窯貨', kind: 'carry', mk: 'sacks', w: 2, min: 3, pay: 34, rep: 3, days: 4, need: 2,
  say: '「這一窯是鎮西城訂的。兩箱押過去，交到東市的窯貨攤，一只都不能碎。」', note: '先付押金 10 兩，交差時退。路上換到野外的圖可能被劫道的盯上。',
  gen: (c) => ({ item: 'xj_crate', at: { m: 'zhenxi', x: 82, y: 40, n: '鎮西東市・窯貨攤' }, dep: 10, ambush: 1, title: '押兩箱窯貨到鎮西' }),
  doneLine: '兩箱窯貨交到了鎮西東市。回窯幫交差。' });

/* ---------- 白虎軍 ---------- */
fqTpl('w_patrol', { f: 'warlord', n: '巡邊', kind: 'at', mk: 'stake', w: 3, pay: 16, rep: 2, days: 2, act: '查界樁', hrs: 0.5, prof: 'tan',
  say: '「北郊的界樁一路查過去，查到最遠那一根。樁倒了扶起來，有人動過就記著。」', note: '沿北郊的土路往東北走，到最遠那根界樁查半小時。',
  gen: (c) => Object.assign(fqAt(c, [['xibei', 104, 24, '北郊最遠的界樁'], ['xibei', 86, 58, '枯柳村外的界樁']], 'stake'), { title: '巡邊・查界樁', alts: null }),
  doneLine: '界樁查完了，有兩根讓人挪過。回白虎軍交差。' });
fqTpl('w_gate', { f: 'warlord', n: '城門查夾帶', kind: 'at', mk: 'post', w: 2, pay: 18, rep: 2, days: 2, act: '查夾帶', hrs: 2, prof: 'jian', foe: { hs: 1 },
  say: '「東口關今天人多。站兩個時辰，箱子打開看，夾帶的扣下來。」', note: '到東口關的記號那裡查兩小時。查到的多半是黑水那條線上的貨。',
  gen: (c) => Object.assign(fqAt(c, [['zhenxi', 98, 41, '東口關']], 'post'), { title: '東口關查夾帶' }),
  doneLine: '扣下兩包沒報稅的私鹽。回白虎軍交差。' });
fqTpl('w_grain', { f: 'warlord', n: '送軍糧', kind: 'carry', mk: 'sacks', w: 2, pay: 22, rep: 2, days: 3, need: 2,
  say: '「兩袋軍糧送到官道驛站，交給押糧的兵。路上窮奇寨的人盯著，別落單。」', note: '把兩袋軍糧放到官道驛站的記號那裡，再回白虎軍交差。換到野外的圖可能被劫道的盯上。',
  gen: (c) => ({ item: 'xj_grain', at: { m: 'guandao', x: 70, y: 42, n: '官道驛站' }, ambush: 1, title: '送兩袋軍糧到驛站' }),
  doneLine: '軍糧交到了驛站。回白虎軍交差。' });
fqTpl('w_beast', { f: 'warlord', n: '獵傷人的獸', kind: 'kill', w: 2, pay: 24, rep: 2, days: 3,
  say: '「北郊有兩頭瘴蟾咬傷了放羊的。去打了，皮不用帶回來。」', note: '在鎮西北郊打倒兩頭瘴蟾。',
  gen: (c) => ({ foes: ['zz_toad'], m: 'xibei', need: 2, title: '打倒北郊的瘴蟾 ×2', go: fqLairGo('xibei', 'zz_toad'), where: '鎮西北郊・蟾跡' }),
  doneLine: '兩頭瘴蟾都倒了。回白虎軍交差。' });
fqTpl('w_spar', { f: 'warlord', n: '陪練', kind: 'at', mk: 'post', w: 2, pay: 12, rep: 2, days: 2, act: '陪練', hrs: 2, prof: 'qiang', fat: 3,
  say: '「新兵手軟。下場陪他們過兩個時辰的招，別放水。」', note: '到校場的記號那裡陪練兩小時。',
  gen: (c) => Object.assign(fqAt(c, [['zhenxi', 26, 27, '白虎營校場']], 'post'), { title: '校場陪練' }),
  doneLine: '新兵讓你打得滿地找槍。伍長很滿意。回白虎軍交差。' });

/* ---------- 屍傀門 ---------- */
fqTpl('k_bone', { f: 'shikui', n: '收無主的骨', kind: 'give', w: 3, pay: 18, rep: 2, days: 3, need: 3, item: 'bone_dust', foe: { dawn: 1 },
  say: '「亂葬崗上沒人認的骨頭，收來磨成粉。三份，送到門廳。」', note: '交三份骨粉（亂葬崗撿得到）。破曉的人看不慣這種事。',
  gen: () => ({ item: 'bone_dust', need: 3, title: '收三份骨粉', where: '殃宅外亂葬崗撿骨，送回殃宅' }) });
fqTpl('k_pill', { f: 'shikui', n: '送鎮屍丸', kind: 'carry', mk: 'sacks', w: 2, pay: 20, rep: 2, days: 4,
  say: '「這一匣鎮屍丸送到鎮西義莊。他們嘴上罵，夜裡還是用得著。」', note: '把藥匣放到鎮西義莊門口的記號那裡，再回殃宅交差。',
  gen: () => ({ item: 'xj_pillbox', at: { m: 'zhenxi', x: 44, y: 74, n: '鎮西義莊門口' }, title: '送一匣鎮屍丸到義莊' }),
  doneLine: '藥匣放在義莊門口了。回殃宅交差。' });
fqTpl('k_lost', { f: 'shikui', n: '找回走失的屍傀', kind: 'at', mk: 'hurt', w: 2, pay: 18, rep: 2, days: 2, act: '牽回屍傀', hrs: 1,
  say: '「一具家人昨夜自己走出去了，線斷了。在亂葬崗那邊，牽牠回來。別燒，別砍。」', note: '到記號那裡把斷了的線接上，牽牠回殃宅（一小時）。',
  gen: (c) => Object.assign(fqAt(c, [['zhangze', 99, 49, '殃宅外亂葬崗'], ['zhangze', 104, 44, '亂葬崗東頭']], 'hurt'), { title: '找回走失的屍傀', alts: null }),
  doneLine: '線接上了，牠一頓一頓地跟著走回了殃宅。回門廳交差。' });
fqTpl('k_vigil', { f: 'shikui', n: '守一夜靈', kind: 'at', mk: 'lamp', w: 2, pay: 16, rep: 2, days: 2, act: '守靈', dawnEnd: 1, fat: 2,
  say: '「亂葬崗新埋了一個，頭一夜要人守。燈別滅，看見什麼都別出聲。」', note: '入夜（20:00 以後）到亂葬崗的記號那裡守到 05:00。',
  gen: (c) => Object.assign(fqAt(c, [['zhangze', 102, 45, '亂葬崗的新墳']], 'lamp'), { night: 1, title: '守一夜靈' }),
  doneLine: '燈一夜沒滅。天亮前你聽到墳裡有聲音，然後就停了。回殃宅交差。' });

/* ---------- 蠱母堂 ---------- */
fqTpl('g_herb', { f: 'gumu', n: '採毒草', kind: 'give', w: 3, pay: 16, rep: 2, days: 3, need: 3, item: 'vine_du',
  say: '「毒藤要新鮮的，三把。毒沼邊上多。手上有口子就別碰。」', note: '交三把毒藤（瘴澤毒沼採得到）。',
  gen: () => ({ item: 'vine_du', need: 3, title: '採三把毒藤', where: '瘴澤毒沼採，送回蠱巢' }) });
fqTpl('g_bug', { f: 'gumu', n: '捉活蟲', kind: 'kill', w: 2, pay: 20, rep: 2, days: 3,
  say: '「外頭的蠱蟲群野了。打散兩群，活的我們自己會撿。」', note: '在瘴澤打散兩群蠱蟲。',
  gen: () => ({ foes: ['zz_gu'], m: 'zhangze', need: 2, title: '打散兩群蠱蟲', go: fqLairGo('zhangze', 'zz_gu'), where: '瘴澤・蠱跡' }),
  doneLine: '兩群蠱蟲打散了，蠱女跟在你後頭撿活的。回蠱巢交差。' });
fqTpl('g_pill', { f: 'gumu', n: '送解瘴丹', kind: 'carry', mk: 'sacks', w: 2, pay: 18, rep: 2, days: 3,
  say: '「這包解瘴丹送到瘴口村口。村裡人不肯進洞，又離不了這東西。」', note: '把藥包放到瘴口村口的記號那裡，再回蠱巢交差。',
  gen: () => ({ item: 'xj_danbox', at: { m: 'zhangze', x: 62, y: 20, n: '瘴口村口' }, title: '送一包解瘴丹到瘴口村' }),
  doneLine: '藥包放在村口了，有人隔著門縫看你。回蠱巢交差。' });
const XJ_POISON = 25;
fqTpl('g_test', { f: 'gumu', n: '替新蠱試毒', kind: 'at', mk: 'tea', w: 1, min: 3, pay: 40, rep: 3, days: 2, act: '試毒',
  say: '「新煉的一種，要活人試一口。死不了，會難受一陣。」', note: `喝下去：生命 −${XJ_POISON}（不會低於 1）、疲累 +20、身上中毒一陣。報酬比別的高。`,
  pickText: '毒案上一只小碗，碗底一點黑綠的汁，還在冒泡。',
  pick: [[`喝下去・生命 −${XJ_POISON}、疲累 +20`, (q) => { P.hp = Math.max(1, P.hp - XJ_POISON); P.fat = Math.min(100, P.fat + 20); P.poison = Math.max(P.poison || 0, 3); UI.float(P.x, P.y, '-' + XJ_POISON, '#9be070'); gainProf('yao', 4); fqDone(q, '喉嚨燒了一路，手抖了半天才停。苗婆記了一行字。回蠱巢交差。'); }],
    ['不試了', () => log('你把碗放回毒案上。', 'sys')]],
  gen: (c) => Object.assign(fqAt(c, [['guchao', 44, 12, '蠱巢毒案室']], 'tea'), { title: '替新蠱試毒' }) });

/* ---------- 窮奇寨：只碰貨、錢、打鬥 ---------- */
fqTpl('q_toll', { f: 'qiongqi', n: '收買路錢', kind: 'at', mk: 'post', w: 3, pay: 10, rep: 2, days: 2, act: '收買路錢', foe: { warlord: 1 },
  say: '「劫道口今天輪到你。過路的收買路錢，嚇嚇就好，不許見血。」', note: '嚇唬他收得多但算勒索；好好說要一小時、收得少。白虎軍會記著。',
  pickText: '一個挑擔的貨郎停在坡下，不敢上來。',
  pick: [['嚇唬他・馬上・多收 12 兩（算勒索）', (q) => { q.t.bonus = 12; lawDeed('extort', false); fqDone(q, '貨郎抖著手數出錢來。你揮揮手讓他走了。回寨裡交差。'); }],
    ['好好說・1 小時・多收 4 兩', (q) => actRing(60, '講價', () => { if (!passTime(60, {})) return; q.t.bonus = 4; gainProf('shuo', 3); fqDone(q, '貨郎嘆口氣，給了一點。回寨裡交差。'); })]],
  gen: (c) => Object.assign(fqAt(c, [['xibei', 64, 22, '北坡劫道口']], 'post'), { title: '收一天買路錢' }) });
fqTpl('q_escort', { f: 'qiongqi', n: '護商隊', kind: 'at', mk: 'stake', w: 2, pay: 22, rep: 2, days: 3, act: '護送商隊', hrs: 2, prof: 'dun', fat: 2,
  say: '「有個商隊給了錢，要我們護一段。收了錢就是自家的貨，誰動誰死。」', note: '到北郊土路的記號那裡，陪商隊走兩小時。',
  gen: (c) => Object.assign(fqAt(c, [['xibei', 70, 45, '北郊土路']], 'stake'), { title: '護商隊過北郊' }),
  doneLine: '商隊平平安安過了北郊，領隊多塞了一壺酒。回寨裡交差。' });
fqTpl('q_wrestle', { f: 'qiongqi', n: '跟別寨比力氣', kind: 'at', mk: 'post', w: 2, pay: 18, rep: 3, days: 3, act: '比力氣', hrs: 1, prof: 'quan', fat: 3,
  say: '「舊營那邊的人說窮奇寨沒人了。去比一場力氣，摔倒他們的頭。」', note: '到遠征軍舊營的記號那裡比一場（一小時）。',
  gen: (c) => Object.assign(fqAt(c, [['xibei', 96, 24, '遠征軍舊營・別寨的人']], 'post'), { title: '跟別寨比力氣' }),
  doneLine: '對面的頭讓你摔了個四腳朝天，只好認了。回寨裡交差。' });
fqTpl('q_meat', { f: 'qiongqi', n: '烤架缺肉', kind: 'give', w: 2, pay: 16, rep: 2, days: 3, need: 4, item: 'meat',
  say: '「烤架空了兩天，兄弟們嘴裡淡出鳥來。弄四塊肉來。」', note: '交四塊生肉。',
  gen: () => ({ item: 'meat', need: 4, title: '弄四塊肉上烤架', where: '打獵或買，送回窮奇洞' }) });

/* ---------- 事件 ---------- */
Object.assign(FE_SHOP, { yaobang: { wild: 'hy_market' }, warlord: { guandao: 'dy_smith', zhenxi: 'zx_camp' }, shikui: { zhangze: 'yzh_shou', yangzhai: 'yzh_shou' }, gumu: { zhangze: 'gc_sell', guchao: 'gc_sell' }, qiongqi: { xibei: 'qq3_jiu', qiongqi: 'qq3_jiu' } });
Object.assign(FE_GUARD, {
  yaobang: { n: '窯幫的窯工', role: '窯幫・守著', look: XJ_LK.kiln, lines: ['「這幾天窯邊不讓人靠近。」', '「磚還燙，別碰。」'] },
  warlord: { n: '白虎營兵', role: '白虎軍・加崗', look: XJ_LK.bh, lines: ['「站住，哪來的？」', '「這幾天加了崗。」'] },
  shikui: { n: '屍傀門的門人', role: '屍傀門・看著', look: YZH_LOOK.steward, lines: ['「……」', '「別碰它們。」'] },
  gumu: { n: '蠱母堂的蠱婆', role: '蠱母堂・看著', look: XJ_LK.gu, lines: ['「這幾天蟲多，離遠點。」'] },
  qiongqi: { n: '窮奇的嘍囉', role: '窮奇寨・放哨', look: XJ_LK.lou, lines: ['「看什麼看。」', '「寨主說了，這幾天誰都別上山。」'] }
});
const xjP = (v) => [O.XS_PROP, XJ_PROP_V[v]];
for (const k of ['use', 'hint']) ODEF[O.XS_PROP][k] = ODEF[O.FE_PROP][k];
const XJ_ELK = {
  kilnhead: XJ_LK.kilnhead, kiln: XJ_LK.kiln, star: LK.star, bh: XJ_LK.bh, bhwu: XJ_LK.bhwu, pupp: YZH_LOOK.pupp, dawn: LK.sgt,
  keeper: { head: 'hat', hair: '#888', skin: 2, body: 'robe', cloth: '#5a5a52', pants: '#3a3540' }, elder: LK.poor, gu: XJ_LK.gu, lou: XJ_LK.lou, old: QQ3_LOOK.brewer
};
// 窯幫：窯變——開出一件異色瓷，幾個人搶著要，給誰誰記得
feDef('fe_yb_odd', { f: ['yaobang'], n: '窯變', w: 2, days: 2, what: '龍窯開出一件窯變的異色瓷，天星的管事、白虎軍的軍需都來搶，窯頭拿不定主意。', rumor: '灰窯龍窯開出一件窯變瓷',
  at: { wild: [48, 16] },
  props: (ev) => [ev.st.gone ? null : [0, -1, ...xjP('vase')], [3, -1, ...feP('crate')]],
  crew: [['ybh', -1, 1, { n: '窯頭', role: '窯變', job: 'miner', temper: 'frank', look: XJ_ELK.kilnhead, lines: ['「一窯就出這一件。給誰？」', '「窯神賞的，不能亂給。」'] }],
    ['ybs', -3, 0, { n: '天星的管事', role: '窯變', temper: 'stingy', look: XJ_ELK.star, lines: ['「這件我出八十兩。」', '「拿到鎮東城，翻三倍。」'] }],
    ['ybw', 2, 1, { n: '白虎軍的軍需', role: '窯變', job: 'soldier', temper: 'proud', look: XJ_ELK.bh, lines: ['「將軍府要的，誰敢搶？」'] }]],
  acts: (ev, e) => e.def.startsWith('fe_ybh_') ? [
    { label: '勸窯頭給天星', extra: '天星聲望 +2・白虎軍聲望 −1・窯幫分你 15 兩', fn: (ev) => { ev.st.gone = 1; P.gold += 15; fqRepAdd('star', 2, '窯變瓷給了天星'); fqRepAdd('warlord', -1, '窯變瓷沒給軍裡'); feEnd(ev, 'star'); return '「八十兩，天星拿走了。這是你的一份。」'; } },
    { label: '勸窯頭給白虎軍', extra: '白虎軍聲望 +2・天星聲望 −1', fn: (ev) => { ev.st.gone = 1; fqRepAdd('warlord', 2, '窯變瓷給了軍裡'); fqRepAdd('star', -1, '窯變瓷沒給天星'); feEnd(ev, 'warlord'); return '「給將軍府，往後軍裡的碗都歸我們燒。」'; } },
    { label: '勸窯頭供在窯神廟', extra: '窯幫聲望 +3', fn: (ev) => { ev.st.gone = 1; fqRepAdd('yaobang', 3, '窯變瓷供給窯神'); feEnd(ev, 'keep'); return '「對，窯神賞的，還給窯神。」'; } }] : [],
  end: (ev) => ev.res === 'star' ? { line: '窯變瓷進了天星的庫房。灰窯天星分號這幾天多擺了一件窯變瓷。', fx: [{ k: 'stock', shop: 'hy_market', id: 'xj_odd', n: 1, p: 160, days: 3 }] }
    : ev.res === 'warlord' ? { line: '窯變瓷送進了鎮西將軍府。白虎軍這幾天在龍窯口站了崗。', fx: [{ k: 'guard', f: 'warlord', m: ev.m, days: 3 }] }
    : ev.res === 'keep' ? { line: '窯變瓷供在了窯神廟。窯工說這一年的窯都會順。', fx: [{ k: 'stock', shop: 'hy_market', id: 'xj_bowl', n: 6, p: 6, days: 3 }] }
    : { line: '窯頭誰都沒給，把窯變瓷鎖了起來。天星的管事走的時候臉很臭，分號這幾天貴了一成。', fx: [{ k: 'price', shop: 'hy_market', mult: 1.1, days: 3 }] } });
// 窯幫：窯塌——鎮北的窯塌了一角，有窯工壓在磚底下
const XJ_RUB = [0, 1, 2];
feDef('fe_yb_fall', { f: ['yaobang'], n: '窯塌', w: 1, days: 1, what: '鎮北的一口窯塌了一角，一個窯工壓在磚底下，窯工頭在喊人來搬磚。', rumor: '灰窯鎮北的窯塌了',
  at: { wild: [76, 5] },
  props: (ev) => XJ_RUB.map((i, j) => ((ev.st.rb || 0) >> j & 1 ? null : [-2 + j * 2, 0, ...xjP('rubble')])),
  crew: [['ybf', 1, 2, { n: '窯工頭', role: '窯塌', job: 'miner', temper: 'frank', look: XJ_ELK.kilnhead, lines: ['「磚底下還有人！搬！」', '「輕點，別讓上頭再塌。」'] }]],
  hint: () => ({ how: '撞上去', act: '搬磚', t: '30 分鐘', st: '塌下來的窯磚，底下有人', off: false }),
  use: (ev, i) => UI.choice('塌下來的窯磚', '磚還是燙的。底下傳來悶悶的喊聲。', [['搬開・30 分鐘・窯幫聲望 +1', () => feBusy(ev, 30, '搬磚', () => {
    ev.st.rb = (ev.st.rb || 0) | (1 << i); fqRepAdd('yaobang', 1, '搬磚救人'); if (ev.st.rb === 7) { feEnd(ev, 'help'); } })]]),
  acts: (ev, e) => [{ label: '一起搬磚救人', extra: '2 小時・窯幫聲望 +3', fn: (ev) => { feBusy(ev, 120, '搬磚', () => { fqRepAdd('yaobang', 3, '窯塌時搬磚救人'); feEnd(ev, 'help'); }); return ''; } },
    { label: '跑去叫鎮上的大夫', extra: '馬上・窯幫聲望 +1・墊 10 兩藥錢', dis: P.gold < 10, fn: (ev) => { P.gold -= 10; fqRepAdd('yaobang', 1, '替窯塌的人叫大夫'); feEnd(ev, 'doc'); return '「快去快回！」'; } }],
  end: (ev) => ev.res === 'help' ? { line: '磚搬開了，壓著的窯工只斷了一條腿。窯幫的人這幾天守著塌窯修補。', fx: [{ k: 'guard', f: 'yaobang', m: ev.m, days: 3 }] }
    : ev.res === 'doc' ? { line: '大夫來得及時，壓著的窯工保住了。窯幫的人這幾天守著塌窯修補。', fx: [{ k: 'guard', f: 'yaobang', m: ev.m, days: 3 }] }
    : { line: '塌窯的人自己挖出來了，傷得不輕。少了一口窯，灰窯這幾天的貨貴了一成。', fx: [{ k: 'price', shop: 'hy_market', mult: 1.1, days: 3 }] } });
// 白虎軍：秋操——校場比武，玩家可以下場
const XJ_SPAR = () => Math.min(0.85, 0.35 + (P.lvl || 1) * 0.05);
feDef('fe_wl_qiu', { f: ['warlord'], n: '秋操', w: 2, days: 2, what: '白虎軍在校場大操，伍長在找人下場跟營裡的好手比一場。', rumor: '白虎軍在校場大操比武',
  ok: (d) => SHL_TIME.seasonOf((d - 1) * 1440) === 2,
  at: { zhenxi: [26, 27] },
  props: [[-3, -1, ...feP('rack')], [3, -1, ...feP('dummy')]],
  crew: [['wlq', -2, 1, { n: '主操的伍長', role: '秋操', job: 'soldier', temper: 'alert', look: XJ_ELK.bhwu, lines: ['「誰下場？贏了賞，輸了也賞一碗酒。」', '「別留手，這是操，不是演。」'] }],
    ['wlq2', 1, 0, { n: '營裡的好手', role: '秋操', job: 'soldier', temper: 'proud', look: XJ_ELK.bh, lines: ['「來啊。」', '「白虎軍的槍，不跟你客氣。」'] }]],
  acts: (ev, e) => e.def.startsWith('fe_wlq_') && !ev.st.did ? [
    { label: '下場比一場', extra: `1 小時・勝算約 ${Math.round(XJ_SPAR() * 100)}%・贏了 20 兩、白虎軍聲望 +3；輸了白虎軍聲望 +1`, fn: (ev) => { feBusy(ev, 60, '比武', () => {
      ev.st.did = 1; const win = (window.XJ_WIN !== undefined ? window.XJ_WIN : rnd() < XJ_SPAR()); gainProf('qiang', 6); gainProf('dun', 3);
      if (win) { P.gold += 20; fqRepAdd('warlord', 3, '秋操下場贏了'); log('你把營裡的好手掀翻在地。伍長賞了 20 兩。', 'good'); ev.res = 'win'; }
      else { P.hp = Math.max(1, P.hp - 10); fqRepAdd('warlord', 1, '秋操下場'); log('你讓營裡的好手一槍桿掃倒了。伍長拍拍你：「敢下場就是好漢。」', 'bad'); ev.res = 'lose'; } }); return ''; } },
    { label: '在場邊擂鼓', extra: '30 分鐘・白虎軍聲望 +1', fn: (ev) => { feBusy(ev, 30, '擂鼓', () => { ev.st.did = 1; fqRepAdd('warlord', 1, '秋操擂鼓'); ev.res = 'drum'; }); return ''; } }] : [],
  end: (ev) => ({ line: ev.res === 'win' ? '秋操收了。校場上都在說有個外人掀翻了營裡的好手，這幾天營門多站了兩個兵。' : '秋操收了。這幾天營門多站了兩個兵。', fx: [{ k: 'guard', f: 'warlord', m: ev.m, days: 3 }] }) });
// 白虎軍：邊哨失聯——北郊的哨好幾天沒回報，去看是怎麼了
feDef('fe_wl_post', { f: ['warlord'], n: '邊哨失聯', w: 2, days: 3, what: '北郊一處邊哨三天沒回報。哨上只剩一頂歪掉的帳篷，一個兵坐在地上。', rumor: '白虎軍北郊的邊哨失聯了',
  at: { xibei: [80, 17] },
  props: [[-2, -1, ...feP('tent')], [1, -1, ...xjP('stake')]],
  crew: [['wlp', 0, 1, { n: '受傷的哨兵', role: '邊哨失聯', job: 'soldier', temper: 'timid', look: XJ_ELK.bh, lines: ['「瘴蟾……夜裡一群瘴蟾沖過來，別的弟兄往北追，就沒回來。」', '「腿動不了了。」'] }]],
  acts: (ev, e) => [
    { label: '背他回鎮西營', extra: '1 小時・白虎軍聲望 +3', fn: (ev) => { feBusy(ev, 60, '背人', () => { fqRepAdd('warlord', 3, '背回邊哨的傷兵'); feEnd(ev, 'carry'); }); return ''; } },
    { label: '替他包紮、留些吃的', extra: countItem('herb_zx') ? '止血草 1・白虎軍聲望 +2' : '身上沒有止血草', dis: !countItem('herb_zx'), fn: (ev) => { takeItems('herb_zx', 1); fqRepAdd('warlord', 2, '替邊哨的傷兵包紮'); feEnd(ev, 'bind'); return '「謝了。我等營裡的人來接。」'; } }],
  end: (ev) => ev.res ? { line: '邊哨的事報回了營裡。白虎軍這幾天在北郊加了哨。', fx: [{ k: 'guard', f: 'warlord', m: ev.m, days: 4 }] }
    : { line: '營裡過了三天才派人去北郊，哨上的人自己走回來了。這幾天鎮西的軍需貴了一成。', fx: [{ k: 'price', shop: 'zx_camp', mult: 1.1, days: 3 }] } });
// 兩家對上：走屍——一具屍傀走出了殃宅，破曉要燒、屍傀門要收回
feDef('fe_sk_walk', { f: ['shikui', 'dawn'], n: '走屍', w: 2, days: 2, what: '一具屍傀斷了線，一頓一頓地走到了村外。破曉的兵要燒，屍傀門的傀師要收回去，兩邊僵著。', rumor: '有一具屍傀走出了殃宅',
  at: { zhangze: [62, 23], wild: [84, 52] },
  props: [[0, -1, ...xjP('walker')]],
  crew: [['skw', -2, 1, { n: '屍傀門的傀師', role: '走屍', job: 'craft', temper: 'frank', look: XJ_ELK.pupp, lines: ['「線斷了而已。牠是家人，不是柴。」', '「誰燒牠，我記著誰。」'] }],
    ['skd', 2, 1, { n: '破曉的兵', role: '走屍', job: 'soldier', temper: 'hot', look: XJ_ELK.dawn, lines: ['「死了就該躺著。燒了乾淨。」', '「火把呢？」'] }]],
  acts: (ev, e) => [
    { label: '幫屍傀門收回去', extra: '屍傀門聲望 +3・破曉營聲望 −3', fn: (ev) => { fqRepAdd('shikui', 3, '走屍時幫門裡收回'); fqRepAdd('dawn', -3, '走屍時站屍傀門'); feEnd(ev, 'shikui'); return '傀師把線接上，屍傀跟著他走了。'; } },
    { label: '幫破曉燒掉', extra: '破曉營聲望 +3・屍傀門聲望 −3', fn: (ev) => { fqRepAdd('dawn', 3, '走屍時幫著燒'); fqRepAdd('shikui', -3, '走屍時站破曉'); feEnd(ev, 'dawn'); return '火一點，屍傀一聲不吭地倒了。傀師盯著你看了很久。'; } }],
  end: (ev) => ev.res === 'shikui' ? { line: `${feMapN(ev.m)}的走屍讓屍傀門收回去了。門裡這幾天派人在附近看著。`, fx: [{ k: 'guard', f: 'shikui', m: ev.m, days: 3 }] }
    : ev.res === 'dawn' ? { line: `${feMapN(ev.m)}的走屍燒了。破曉這幾天在附近加了崗。`, fx: [{ k: 'guard', f: 'dawn', m: ev.m, days: 3 }] }
    : { line: `${feMapN(ev.m)}的走屍到天亮自己倒了。兩邊誰也不讓，這幾天都在附近派了人。`, fx: [{ k: 'guard', f: 'dawn', m: ev.m, days: 3 }] } });
// 屍傀門：亂葬崗翻墳——一夜之間好幾座墳翻開了
feDef('fe_sk_grave', { f: ['shikui'], n: '亂葬崗翻墳', w: 1, days: 2, what: '一夜之間亂葬崗翻開了好幾座墳。義莊的守墓人說是殃宅幹的，殃宅說是野狗。', rumor: '殃宅外的亂葬崗一夜翻了好幾座墳',
  at: { zhangze: [100, 47] },
  props: [[-1, -1, ...xjP('rubble')], [2, -1, ...xjP('rubble')]],
  crew: [['skg', 0, 1, { n: '義莊的守墓人', role: '亂葬崗翻墳', job: 'priest', temper: 'hot', look: XJ_ELK.keeper, lines: ['「骨頭少了一半！一定是殃宅那群——」', '「幫我把墳填回去吧。」'] }]],
  acts: (ev) => [
    { label: '幫著把墳填回去', extra: '2 小時・屍傀門聲望 −1・灰窯人緣 +2', fn: (ev) => { feBusy(ev, 120, '填墳', () => { fqRepAdd('shikui', -1, '幫義莊填墳'); favorAdd(2, '幫義莊填墳', 'huiyao'); feEnd(ev, 'fill'); }); return ''; } },
    { label: '替殃宅把散骨收走', extra: '屍傀門聲望 +2・骨粉 ×2・灰窯人緣 −2', fn: (ev) => { fqRepAdd('shikui', 2, '替殃宅收骨'); addItem('bone_dust', 2); favorAdd(-2, '替殃宅收骨', 'huiyao'); feEnd(ev, 'take'); return '守墓人氣得說不出話。'; } }],
  end: (ev) => ev.res === 'fill' ? { line: '亂葬崗的墳填回去了。殃宅這幾天派人在崗上看著。', fx: [{ k: 'guard', f: 'shikui', m: ev.m, days: 3 }] }
    : { line: '亂葬崗的散骨進了殃宅。殃宅這幾天收骨的價錢低了一成。', fx: [{ k: 'price', shop: 'yzh_shou', mult: 0.9, days: 3 }] } });
// 蠱母堂：蟲潮——毒蟲溢到瘴口村邊
const XJ_SW = [1, 2, 3];
feDef('fe_gm_tide', { f: ['gumu'], n: '蟲潮', w: 2, days: 2, what: '毒沼的蟲溢到了瘴口村邊，村長在找人驅蟲；蠱母堂的人在村口賣藥。', rumor: '瘴口村邊鬧蟲潮',
  at: { zhangze: [64, 22] },
  props: (ev) => [[-3, -1, ...feG('fire')]].concat(XJ_SW.map((i, j) => ((ev.st.sw || 0) >> j & 1 ? null : [-1 + j * 2, -2, ...xjP('swarm')]))),
  crew: [['gmt', 0, 1, { n: '瘴口村的村長', role: '蟲潮', job: 'farmer', temper: 'timid', look: XJ_ELK.elder, lines: ['「蟲爬進屋了，鍋碗瓢盆上全是。」', '「誰能把蟲趕走，村裡記著。」'] }],
    ['gms', 3, 1, { n: '賣藥的蠱婆', role: '蟲潮', job: 'herb', temper: 'stingy', look: XJ_ELK.gu, lines: ['「驅蟲粉，一包五兩。」', '「蟲是從沼裡來的，跟我們沒關係。」'] }]],
  hint: (ev, i) => (i === 0 ? { how: '', act: '看', t: '', st: '驅蟲的火堆', off: true } : { how: '撞上去', act: '撒灰驅蟲', t: '20 分鐘', st: '一團毒蟲，正往村裡爬', off: false }),
  use: (ev, i) => { if (!i) return UI.info('火堆', '村裡人燒的艾草堆，煙嗆得蟲往回爬。'); UI.choice('一團毒蟲', '黑壓壓的一片，邊上幾隻在往屋縫裡鑽。', [['撒灰驅蟲・20 分鐘', () => feBusy(ev, 20, '驅蟲', () => { ev.st.sw = (ev.st.sw || 0) | (1 << (i - 1)); if (ev.st.sw === 7) { favorAdd(2, '替瘴口村驅蟲'); feEnd(ev, 'help'); } })]]); },
  acts: (ev, e) => e.def.startsWith('fe_gmt_') ? [
    { label: '幫著驅蟲', extra: '2 小時・+6 兩・瘴口村的人記著你的好', fn: (ev) => { feBusy(ev, 120, '驅蟲', () => { P.gold += 6; favorAdd(3, '替瘴口村驅蟲'); gainProf('yao', 3); feEnd(ev, 'help'); }); return ''; } },
    { label: '趁機賣藥', extra: '馬上・+25 兩・蠱母堂聲望 +1・瘴口村的人記恨', cls: 'danger', fn: (ev) => { P.gold += 25; fqRepAdd('gumu', 1, '蟲潮時幫著賣藥'); favorAdd(-3, '蟲潮時趁機賣藥'); feEnd(ev, 'sell'); return '村長付了錢，一句話也沒說。'; } }] : [],
  end: (ev) => ev.res === 'help' ? { line: '瘴口村的蟲趕回了沼裡。村裡人說，下回有事還找你。', fx: [{ k: 'price', shop: 'gc_sell', mult: 1.1, days: 3 }] }
    : ev.res === 'sell' ? { line: '瘴口村的蟲退了，藥錢進了蠱母堂。蠱巢這幾天賣得便宜一成。', fx: [{ k: 'price', shop: 'gc_sell', mult: 0.9, days: 3 }] }
    : { line: '瘴口村的蟲自己退了，咬傷了幾個人。蠱母堂這幾天的解藥貴了一成。', fx: [{ k: 'price', shop: 'gc_sell', mult: 1.1, days: 3 }] } });
// 蠱母堂：蠱市——蠱婆在洞外擺一天攤，收毒草、賣蠱
feDef('fe_gm_mkt', { f: ['gumu'], n: '蠱市', w: 1, days: 1, what: '蠱母堂在毒沼洞外擺了一天蠱市，收毒草、賣解藥，懸壺社的人在遠處盯著。', rumor: '蠱母堂在洞外擺蠱市',
  at: { zhangze: [27, 64] },
  props: [[-1, -1, ...feP('mat')], [1, -1, ...feP('mat')], [3, -1, ...feG('lamp')]],
  crew: [['gmm', 0, 1, { n: '擺攤的蠱婆', role: '蠱市', job: 'herb', temper: 'frank', look: XJ_ELK.gu, lines: ['「毒藤三兩一把，有多少收多少。」', '「解瘴丹今天便宜。」'] }]],
  start: () => [{ k: 'price', shop: 'gc_sell', mult: 0.9 }],
  acts: (ev, e) => !ev.st.did ? [
    { label: '幫著看攤', extra: '1 小時・8 兩・蠱母堂聲望 +1', fn: (ev) => { feBusy(ev, 60, '看攤', () => { ev.st.did = 1; P.gold += 8; fqRepAdd('gumu', 1, '幫蠱市看攤'); ev.res = 'help'; }); return ''; } },
    { label: '去告訴懸壺社', extra: '懸壺社聲望 +2・蠱母堂聲望 −2', cls: 'danger', fn: (ev) => { const g = gd('xuanhu'); g.rep = r2(g.rep + 2); log('懸壺社聲望 +2・報了蠱市。', 'good'); fqRepAdd('gumu', -2, '把蠱市報給懸壺社'); feEnd(ev, 'report'); return '「……記住你了。」蠱婆收了攤。'; } }] : [],
  end: (ev) => ev.res === 'report' ? { line: '蠱市讓懸壺社的人攪散了。蠱母堂這幾天在洞口加了人。', fx: [{ k: 'guard', f: 'gumu', m: ev.m, days: 3 }] }
    : { line: '蠱市收了攤。蠱巢這幾天多一批解瘴丹。', fx: [{ k: 'stock', shop: 'gc_sell', id: 'gc_dan', n: 3, days: 3 }] } });
// 窮奇寨：分贓不均的內訌——寨主與二當家為一批貨吵翻了
feDef('fe_qq_split', { f: ['qiongqi'], n: '分贓內訌', w: 2, days: 2, what: '窮奇寨為上一票的分帳吵翻了：寨主要七成，二當家說兄弟們拼命只分三成。寨裡分成兩邊。', rumor: '窮奇寨為分帳吵翻了',
  at: { qiongqi: [34, 26] },
  props: [[-2, 0, ...xjP('jars')]],
  crew: [['qqs', -2, 1, { n: '管分帳的老嘍囉', role: '分贓內訌', job: 'soldier', temper: 'quiet', look: XJ_ELK.old, lines: ['「寨主那邊十二個，二當家那邊十一個。再吵下去要見血。」', '「你說句話，兩邊都聽外人的。」'] }]],
  acts: (ev) => [
    { label: '幫寨主說話', extra: '窮奇寨聲望 +2・寨主賞 15 兩', fn: (ev) => { P.gold += 15; fqRepAdd('qiongqi', 2, '內訌時站寨主'); feEnd(ev, 'chief'); return '「七成就七成。」二當家甩手走了。'; } },
    { label: '幫二當家說話', extra: '窮奇寨聲望 +2・二當家塞 15 兩', fn: (ev) => { P.gold += 15; fqRepAdd('qiongqi', 2, '內訌時站二當家'); feEnd(ev, 'second'); return '寨主瞪了你一眼，還是點了頭：「五五。」'; } },
    { label: '兩邊各讓一步', extra: '墊 20 兩酒錢・窮奇寨聲望 +3', dis: P.gold < 20, fn: (ev) => { P.gold -= 20; fqRepAdd('qiongqi', 3, '內訌時說和'); feEnd(ev, 'peace'); return '「六四，酒錢有人出了，喝！」'; } }],
  end: (ev) => ev.res === 'chief' ? { line: '窮奇寨照寨主的意思分了帳。二當家這幾天不見人影，寨門多了寨主的人。', fx: [{ k: 'guard', f: 'qiongqi', m: ev.m, days: 3 }] }
    : ev.res === 'second' ? { line: '窮奇寨改了分帳的規矩，嘍囉們這幾天喝得特別兇，酒窖的酒便宜了一成。', fx: [{ k: 'price', shop: 'qq3_jiu', mult: 0.9, days: 3 }] }
    : ev.res === 'peace' ? { line: '窮奇寨六四分了帳，兩邊喝了一夜。', fx: [{ k: 'price', shop: 'qq3_jiu', mult: 0.9, days: 3 }] }
    : { line: '窮奇寨的分帳吵了兩天，最後誰也沒拿到。酒窖這幾天貴了一成。', fx: [{ k: 'price', shop: 'qq3_jiu', mult: 1.1, days: 3 }] } });
// 兩家對上：白虎軍圍寨——白虎軍在劫道口下紮營，要找人帶路上山
feDef('fe_qq_siege', { f: ['warlord', 'qiongqi'], n: '白虎軍圍寨', w: 2, days: 3, what: '白虎軍在北坡劫道口下紮了營，要上山端窮奇寨，校尉在找認得路的人。', rumor: '白虎軍要圍窮奇寨',
  at: { xibei: [66, 18] },
  props: [[-2, -1, ...feP('tent')], [2, -1, ...feP('tent')], [0, -2, ...feP('rack')]],
  crew: [['qqw', -1, 1, { n: '白虎軍的校尉', role: '白虎軍圍寨', job: 'soldier', temper: 'proud', look: XJ_ELK.bhwu, lines: ['「誰認得上山的小路？賞錢有的是。」', '「窮奇寨劫了三回軍糧，這回連窩端。」'] }],
    ['qqw2', 2, 1, { n: '白虎營兵', role: '白虎軍圍寨', job: 'soldier', temper: 'alert', look: XJ_ELK.bh, lines: ['「坡上有人影。」'] }]],
  acts: (ev, e) => e.def.startsWith('fe_qqw_') ? [
    { label: '替白虎軍帶路', extra: '白虎軍聲望 +3・窮奇寨聲望 −3・賞 20 兩', fn: (ev) => { P.gold += 20; fqRepAdd('warlord', 3, '替白虎軍帶路圍寨'); fqRepAdd('qiongqi', -3, '替白虎軍帶路'); feEnd(ev, 'warlord'); return '「好！明早天沒亮就上山。」'; } },
    { label: '上山給窮奇寨報信', extra: '窮奇寨聲望 +3・白虎軍聲望 −3', cls: 'crime', fn: (ev) => { fqRepAdd('qiongqi', 3, '替窮奇寨報信'); fqRepAdd('warlord', -3, '給窮奇寨報了信'); feEnd(ev, 'qiongqi'); return '校尉沒看出什麼。你轉身往坡上走。'; } }] : [],
  end: (ev) => ev.res === 'warlord' ? { line: '白虎軍摸上了北坡，燒了窮奇寨兩處哨。劫道口這幾天白虎軍站著崗。', fx: [{ k: 'guard', f: 'warlord', m: ev.m, days: 4 }] }
    : ev.res === 'qiongqi' ? { line: '白虎軍上山撲了個空，窮奇寨早就把哨撤了。劫道口這幾天換成窮奇的人盯著。', fx: [{ k: 'guard', f: 'qiongqi', m: ev.m, days: 4 }] }
    : { line: '白虎軍在坡下守了三天，沒找到路，拔營回城了。', fx: [{ k: 'guard', f: 'warlord', m: ev.m, days: 2 }] } });
