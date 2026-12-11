'use strict';
/* V2-FA 南荒：灰窯原枯骨獸徑南端（20,79）往南一個時辰的戶外圖。北口進來，一條淡淡的土路通到中東邊的撿骨師營地，再往西南到酉神裂口。
 * 西邊一堵過不去的紅霧牆（靠近慢慢長侵蝕）；中間是遠征軍遺跡（翻倒的輜重車、斷旗、披甲的遺骸：翻一具給軍牌、偶爾一把舊兵器，翻過不再有）。
 * 白天灰髯狼、赤鬃異豬；夜裡紅霧妖在裂口邊遊蕩，紅霧潮時更多（舊版 WRAITH_P）。採集：裂口邊的血苔、清心叢、骨茸（時令）。
 * 撿骨師營地（一個人的營地：沒有律法、沒有地方好感）：骨棚、三排骨頭、編號木牌（四千一百零七起，賣他一塊軍牌加一）、兵器堆、攤開的家當、營火。
 *   買賣：照舊版 BUILDINGS.sg_tent（收軍牌、神骨碎片，渡陰關行情 ×1.15；遺屬軍牌 ×0.8、其餘有記號的不收）；賣骨粉 12、回程卷軸 60；
 *   三件包著的賭貨（舊版 game.js gamble：良 64.5／稀 35／傳 0.5，價 = 底價 ×0.9 + 12，買了才拆開），天亮換一批。
 *   借宿 6 兩：疲累、寒意清零。帶出地城的撿骨人每一個記一筆（S.nh.fav）：兩筆借宿免費、四筆回程卷軸八折。
 * 狀態 S.nh = { tags 賣給他的軍牌數, fav 救出的撿骨人, ruin {格: 1} 翻過的遺骸, cache 土堆挖過, cor 霧牆邊累積的分鐘 }（舊存檔沒有就補）。 */
Object.assign(GC, { [G.NHDUST]: '#aaa397', [G.NHBONE]: '#b9b2a3', [G.NHPATH]: '#8f8068', [G.NHPIT]: '#3a1210', [G.NHMIST]: '#7a2e24' });   // 小地圖的地色（render.js）
const NH_ENTRY = [40, 1], NH_SHOP = 'sg_tent';
function nhSt() { if (!S.nh) S.nh = {}; return Object.assign(S.nh, Object.assign({ tags: 0, fav: 0, ruin: {}, cache: 0, cor: 0 }, S.nh)); }
const NH_AREAS = [
  ['撿骨師營地', 77, 35, 10, 7, { wood: '少' }],
  ['遠征軍遺跡', 57, 49, 8, 5],
  ['酉神裂口', 27, 64, 23, 11, { nocamp: '裂口邊的地是鬆的，紅霧一陣一陣往上冒，沒法紮營。' }],
  ['紅霧牆', 3, 40, 5, 40, { nocamp: '紅霧就在跟前，這裡不能睡。' }],
  ['北口', 40, 6, 16, 6],
  ['荒原', 56, 40, 56, 40]
];
for (const a of NH_AREAS) AREA_ID[a[0]] = 'nanhuang';
// 窩：東北的狼、東邊的赤鬃異豬；夜裡裂口北緣的紅霧妖（紅霧潮來襲時多兩隻）
const NH_LAIRS = [
  { x: 92, y: 14, m: 'wolf', max: 2, label: '狼跡', rad: 3, tr: [93, 13] },
  { x: 97, y: 58, m: 'redboar', max: 1, label: '豬跡', rad: 3, tr: [98, 57] },
  { x: 24, y: 53, m: 'wraith', label: '紅霧妖', rad: 4, night: 1 }
];
Object.defineProperty(NH_LAIRS[2], 'max', { get: () => (S && mistPhase() === 'strike' ? 4 : 2), enumerable: true });
ODEF[O.GN_NHMOSS] = Object.assign({}, ODEF[O.GN_MOSS], { n: '血苔叢' });
GN[O.GN_NHMOSS] = { item: 'blood_moss', kind: 'herb' };
const NH_LAYOUT = { 撿骨師營地: [], 遠征軍遺跡: [], 酉神裂口: [[O.GN_NHMOSS, 2]], 紅霧牆: [], 北口: [], 荒原: [[O.GN_QX, 2], [O.GN_GURONG, 2]] };

/* ---------- 營地的位置 ---------- */
const NH_CAMP = { shed: [71, 32], bed: [72, 32], rows: [34, 36, 38], rowX: [75, 81], plaque: [74, 36], fire: [70, 36], seat: [69, 36], weap: [83, 33], gear: [77, 31], mound: [86, 40], sign: [67, 39],
  kneel: [[77, 35], [80, 37], [76, 37], [79, 35], [78, 37]] };
const nhPit = (x, y) => { const r = nhRift(x + .5, y + .5); return r.w > 0 && Math.abs(r.s) < r.w; };
// 北緣（往南第一格是裂口）、南緣的格子；第 x 欄
const nhRimN = (x) => { for (let y = 40; y < MH - 1; y++) if (nhPit(x, y + 1)) return y; return -1; };
const nhRimS = (x) => { for (let y = MH - 2; y > 40; y--) if (nhPit(x, y - 1)) return y; return -1; };
const NH_GATE_AT = [30, nhRimS(30) - 1], NH_OUT = [30, nhRimS(30)];   // 棧道頭（南緣往裂口裡一格）、從裂口出來站的地方
const NH_RIM = [38, nhRimN(38)];   // 撿骨師清晨揹籃子去的裂口邊

/* ---------- 撿骨師 ---------- */
const NH_LOOK = { head: 'hood', hair: '#8a847a', skin: 1, body: 'robe', cloth: '#6e5a44', trim: '#8a7860', pants: '#3a3630' };
const NH_PICKER = { id: 'np_bone', n: '計長生', role: '撿骨師', job: 'drifter', temper: 'quiet', lvl: 7, per: 6, shop: NH_SHOP, lodge: 6, brave: 1, look: NH_LOOK,
  pos: [72, 33], bed: NH_CAMP.bed, sleep: [21, 5],
  sched: [[5, NH_RIM[0], NH_RIM[1], 2], [9, 74, 33, 1]].concat(NH_CAMP.kneel.map(([x, y], i) => [11 + i, x, y, 0])).concat([[16, NH_CAMP.seat[0], NH_CAMP.seat[1], 0]]),
  lines: SHL_LORE.NPC.np_bone.chat.concat(['三十七塊木牌，今天寫完二十塊。', '灰窯義莊的季長庚，送來的客我都收。', '別問我叫什麼。牌子上沒有我。']),
  warm: ['你來。這塊牌，你幫我刻。刻深一點。', '四千一百二十。你那天撿回來的，算在裡頭。', '坐。不要數。今天我數就好。'] };
DEF.np_bone = NH_PICKER; AFF_GIFT.np_bone = GIFT_JOB.drifter;
const nhPicker = () => S.ents.find(e => e.def === 'np_bone' && !e.dead);
// 畫面上的樣子：清晨揹籃子、中午跪著排骨頭、傍晚坐在火邊
function nhPose(e) {
  if (e.st === 's' || e.st === 'h' || e.st === 'f' || ANIM.has(e.id)) return '';
  const h = hour();
  if (h >= 5 && h < 11) return 'basket';
  if (h >= 11 && h < 16 && NH_CAMP.kneel.some(([x, y]) => x === e.x && y === e.y)) return 'kneel';
  if (h >= 16 && h < 21 && e.x === NH_CAMP.seat[0] && e.y === NH_CAMP.seat[1]) return 'sit';
  return '';
}

/* ---------- 買賣：收軍牌、神骨碎片；骨粉、回程卷軸、三件賭貨 ---------- */
const NH_GAMBLE = { w: { blue: 64.5, rare: 35, legend: 0.5 }, n: 3 };   // 舊版 game.js gamble 與 BUILDINGS.sg_tent.gamble
for (let i = 0; i < NH_GAMBLE.n; i++) ITEMS['nh_wrap' + i] = { n: '包著的裝備', t: 'goods', v: 0, w: 2, ic: 'nh_wrap', desc: '破布裹著的一件裝備，買了才拆得開：多半是好貨，偶爾是傳家寶' };
ICONS.nh_wrap = [['...rr...', '..oRRo..', '.obbbbo.', 'obbrbbbo', 'obbrbbbo', 'obrrrrbo', 'obbbbbbo', '.oooooo.'], { b: '#9a8a6a', r: '#6a4a2e', R: '#8a6a44' }];
function nhDaily() {
  const out = [{ id: 'bone_dust', n: 3 }, { id: 'scroll_back', n: 1 }];
  for (let i = 0; i < NH_GAMBLE.n; i++) { const g = lootEq(NH_GAMBLE.w); out.push({ id: 'nh_wrap' + i, n: 1, gid: g.id, gq: g.q || 'white', gx: ixOf(g), p: Math.round(ITEMS[g.id].v * 0.9 + 12) }); }   // gx：詞綴、未鑑定（affix.js）
  return out;
}
SHOPS[NH_SHOP] = { n: '撿骨師的棚子', buys: ['tag', 'relic'], prices: SHL_DATA.PRICES.duyin, stock: [['bone_dust', 3, 12], ['scroll_back', 1, 60]].concat([0, 1, 2].map(i => ['nh_wrap' + i, 1, 0])), daily: nhDaily };
SHOP_CASH[NH_SHOP] = 300;
PRICE_MULTS.push((e, id) => (shopOf(e) === NH_SHOP && id === 'scroll_back' && S.nh && S.nh.fav >= 4 ? 0.8 : 1));
{ const BP0 = buyPrice; buyPrice = function (e, id, q) { if (id.startsWith('nh_wrap')) { const r = (S.shops[NH_SHOP] || []).find(x => x.id === id); return r ? r.p : 1; } return BP0(e, id, q); }; }
{ const BM0 = buysMult; buysMult = function (sh, it) { if (sh === NH_SHOP && it.st) return it.id === 'dogtag' && it.st === 'family' ? 0.8 * BM0(sh, { id: it.id }) : 0; return BM0(sh, it); }; }   // 舊版 black.js：撿骨師收遺屬軍牌 ×0.8，其他記號一律拒收
// 買賭貨：付錢、拆開，才知道是什麼品級
{ const B0 = buy; buy = function (e, i, n) {
  const sh = shopOf(e), s = sh === NH_SHOP && S.shops[sh][i]; if (!s || !s.id.startsWith('nh_wrap')) return B0(e, i, n);
  const why = canTrade(e); if (why) return why;
  if (P.gold < s.p) return '銀兩不夠。';
  P.gold -= s.p; S.cash[sh] = shopCash(sh) + s.p; S.shops[sh].splice(i, 1); const gx = s.gx || ixOf(eqRoll({ id: s.gid, n: 1, q: s.gq }, 1)); addItem(s.gid, 1, 0, s.gq === 'white' ? undefined : s.gq, 0, gx); gainYi(s.p); patron(e);   // 舊存檔的賭貨沒有 gx：買下時擲
  const nm = itemName(Object.assign({ id: s.gid, q: s.gq }, gx)), big = s.gq === 'rare' || s.gq === 'legend';
  log(`你付了 ${s.p} 兩，解開麻繩：${nm}。`, big ? 'good' : 'sys');
  UI.float(P.x, P.y, nm, s.gq === 'legend' ? '#ffb040' : s.gq === 'rare' ? '#f2d04a' : '#8ac8ff');
  say(e, s.gq === 'legend' ? '……那是他的。拿走。別讓我再看到。' : s.gq === 'rare' ? '運氣。' : '嗯。');
  UI.refresh(); return '';
}; }
// 賣軍牌：每一塊，木牌上的數加一；遺屬的軍牌算銷贓（輕）
{ const S0 = sell; sell = function (e, idx, n) {
  const it = P.inv[idx], n0 = it && it.n;
  if (it && it.st && shopOf(e) === NH_SHOP && !buysMult(NH_SHOP, it)) return '撿骨師看了一眼上面的記號，推了回來：「不收這個。」';   // 荒地裡沒人報官，不走灰窯的持贓、告密
  const r = S0(e, idx, n);
  if (r || !it || it.id !== 'dogtag' || shopOf(e) !== NH_SHOP) return r;
  const k = n0 - (P.inv.includes(it) ? it.n : 0); if (k <= 0) return r;
  nhSt().tags += k; nhPlaqueSprite();
  if (it.st === 'family') lawDeed('fence_family', false);
  UI.float(NH_CAMP.plaque[0], NH_CAMP.plaque[1], String(nhPlaqueNo()), '#e8c890');
  say(e, pick(['……' + String(nhPlaqueNo()) + '。', '又一個。', '他叫什麼，牌上沒寫。']));
  return r;
}; }

/* ---------- 頭上按鈕：借宿、問裂口 ---------- */
Object.assign(HB, { nh_ask: ['ui_rumor', '問裂口'] });
const nhFree = () => nhSt().fav >= 2;
// 兵器熟練最高的那一門當作「等級」（第二版沒有等級）；裂口的亡卒 lv 50、殘影 lv 80
const nhLevel = () => Math.max(...['dao', 'qiang', 'fu', 'gong', 'quan'].map(k => profLv(k) || 0));
function nhAdvice() {
  const lv = nhLevel();
  if (lv < 40) return `「你？」他看了一眼你的手。「底下的亡卒，生前個個比你能打。回去。」（建議兵器熟練 50 以上，你最高 ${lv}）`;
  if (lv < 65) return `「亡卒擋得住。底下那隻雞不行。聽見牠啼就上去打斷，別讓牠啼完。」（你最高的兵器熟練 ${lv}；殘影要 80 上下才穩）`;
  return '「看見門就回頭。」他把一捆繩子扔給你看了一眼，又收了回去。';
}
{ const to0 = talkOpts;
  talkOpts = function (e, sub, atk) {
    const o = to0(e, sub, atk); if (sub || e.def !== 'np_bone' || e.st === 's') return o;
    const l = o.find(x => x.act === 'lodge'); if (l) { l.label = '借宿'; l.extra = nhFree() ? '不收錢・草蓆一張' : lodgeCost(6) + ' 兩・草蓆一張'; }
    const i = o.findIndex(x => x.act === 'gift' || x.act === 'crime');
    o.splice(i < 0 ? o.length : i, 0, { act: 'nh_ask', label: '問裂口', extra: '酉神裂口' });
    return o;
  };
}
{ const ip0 = interactPanel; interactPanel = function (e, line) { ip0(e, line); if (HEAD && HEAD.e === e && HEAD.on && e.def === 'np_bone') HEAD.on.nh_ask = function () { this.line = nhAdvice(); }; }; }
// 借宿：草蓆一張，睡到天亮；疲累、寒意清零（舊版 lodge：生命 +30，不清侵蝕）
function nhLodge(e) {
  const c = nhFree() ? 0 : lodgeCost(6); if (P.gold < c) { log('銀兩不夠。', 'bad'); return false; }
  P.gold -= c; if (c) S.cash[NH_SHOP] = shopCash(NH_SHOP) + c;
  log(c ? `你付了 ${c} 兩。撿骨師朝帳子角落的草蓆抬了抬下巴，沒問你是誰。` : '撿骨師朝草蓆抬了抬下巴：「不收你的。」', 'sys');
  sleepUntilMorning({ bunk: 1 }); P.cold = 0; P.fat = 0; UI.refresh(); return true;
}
{ const L0 = fzLodge; fzLodge = function (e) { return e.def === 'np_bone' ? nhLodge(e) : L0(e); }; }

/* ---------- 物件的用法 ---------- */
const hintOf = (act, st, t) => ({ how: '撞上去', act, t: t || '', st: st || '', off: false });
Object.assign(ODEF[O.NH_PLAQUE], {
  use() { const C = SHL_LORE.CODEX.c_bonepicker, cx = S.codex || (S.codex = []), fresh = !cx.includes('c_bonepicker'); if (fresh) cx.push('c_bonepicker');
    UI.info('編號木牌', `木牌上刻著：${nhPlaqueNo()}。\n下面那一排排骨頭，每一具都繫著一塊一樣的小木牌，只有編號。` + (fresh ? `\n\n【見聞・${C.title}】${C.text}` : '')); },
  hint() { return hintOf('看木牌', S.codex && S.codex.includes('c_bonepicker') ? '' : '記一條見聞'); }
});
Object.assign(ODEF[O.NH_MOUND], {
  use(x, y, k) {
    if (nhSt().cache) return UI.info('土堆', '挖開過的土，底下什麼也沒有了。');
    UI.choice('土堆', '營地邊上一堆新翻的土，插著一塊沒寫字的木牌。土是鬆的。', [['挖開（20 分鐘）', () => actRing(20, '挖土堆', () => {
      passTime(20, { safe: 1 }); if (S.over) return; nhSt().cache = 1; mapSet(k, O.NH_MOUND, 1); addItem('dogtag', 2);
      log('土底下埋著兩塊軍牌，用油布包著，字還看得清。', 'good'); UI.float(x, y, '軍牌 ×2', '#e8c890');
      const e = nhPicker(); if (e && mdist(e, P) < 8) say(e, '……那是我埋的。拿去吧。他們也不要了。');
    })]]);
  },
  hint() { return hintOf('挖開', S.nh && S.nh.cache ? '挖過了' : '', '20 分鐘'); }
});
const NH_STELE_T = '酉神裂口\n\n破曉遠征軍第三營於此下裂口。\n計三百一十二人，歸者十一。\n\n—— 裂口之下，亡卒成列，酉神之影猶啼。\n非百戰之士勿入。（建議：兵器熟練 50 以上；最底下的殘影要 80）\n\n碑腳有人用刀刻了一行小字：「底下有門。」';
Object.assign(ODEF[O.NH_STELE], { use() { UI.info('石碑', NH_STELE_T); }, hint() { return hintOf('看碑'); } });
Object.assign(ODEF[O.NH_REMAINS], {
  use(x, y, k) {
    if (nhSt().ruin[k]) return UI.info('披甲的遺骸', '甲片翻開過了，骨頭散在一邊。身上沒有別的東西了。');
    if (dangerNear()) return log('附近有敵人，沒辦法專心。', 'bad');
    actRing(30, '翻找遺骸', () => {
      if (!passTime(30, {})) { if (!S.over) log('你被打斷了。', 'bad'); return; }
      nhSt().ruin[k] = 1; mapSet(k, O.NH_REMAINS, 1); addItem('dogtag', 1); const got = ['軍牌'];
      if (rnd() < .25) { const pool = EQ_TIER.white.concat(EQ_TIER.blue).filter(id => ITEMS[id].t === 'weapon'), w = pick(pool.length ? pool : EQ_TIER.white); addItem(w, 1); got.push(ITEMS[w].n); }
      log(`你掀開鏽死的甲片，摸到了${got.join('、')}。`, 'good'); UI.float(x, y, got.join('・'), '#e8c890'); UI.refresh();
    });
  },
  hint(k) { return hintOf('翻找', S.nh && S.nh.ruin[k] ? '翻過了' : '', '半小時'); }
});
ODEF[O.NH_GATE].hint = () => ({ how: '走上去', act: '下酉神裂口', t: '', st: '', off: false });
for (const o of [O.NH_BROW, O.NH_SHED, O.NH_WEAP, O.NH_GEAR]) ODEF[o].hint = () => ({ how: '撞上去', act: '看', t: '', st: '', off: false });   // V2-LD：撞上去有說明可看，描邊
for (const o of [O.NH_BROW, O.NH_SHED, O.NH_WEAP, O.NH_GEAR]) ODEF[o].use = (x, y) => { const e = nhPicker(); if (e && mdist(e, P) < 10) say(e, pick(SHL_LORE.NPC.np_bone.greet)); else UI.info(ODEF[OB[K(x, y)]].n, ODEF[OB[K(x, y)]].t || '一排排骨頭，排得整整齊齊。每一具都繫著一塊小木牌。'); };

/* ---------- 生成 ---------- */
function buildNanhuang() {
  GR = new Uint16Array(MW * MH); OB = new Uint16Array(MW * MH); ROAD = new Uint8Array(MW * MH); ZN = new Int16Array(MW * MH).fill(-1); BIN = new Int16Array(MW * MH).fill(-1);
  const put = (x, y, o, v) => { if (!inb(x, y)) return; const k = K(x, y); OB[k] = o; if (v !== undefined) OVAR[k] = v; };
  const free = (x, y) => inb(x, y) && !OB[K(x, y)] && !ROAD[K(x, y)] && GR[K(x, y)] !== G.NHPIT && GR[K(x, y)] !== G.NHMIST;
  // 地：西南骨頭越多
  for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) {
    const sw = ((MW - x) / MW + y / MH) / 2, b = vnoise(x / 5, y / 5, 401) * .5 + sw * .8;
    GR[K(x, y)] = x < nhWallX(y) ? G.NHMIST : nhPit(x, y) ? G.NHPIT : b > .78 ? G.NHBONE : G.NHDUST;
  }
  // 土路：北口 → 營地 → 遺跡 → 繞過裂口東端 → 南緣的棧道頭
  NH_SEGS.length = 0;
  const path = (pts) => { for (let i = 1; i < pts.length; i++) { const [ax, ay] = pts[i - 1], [bx, by] = pts[i], n = Math.max(Math.abs(bx - ax), Math.abs(by - ay));
    NH_SEGS.push([ax + 1, ay + .5, bx + 1, by + .5]);
    for (let j = 0; j <= n; j++) { const x = Math.round(ax + (bx - ax) * j / n), y = Math.round(ay + (by - ay) * j / n); for (const [dx, dy] of [[0, 0], [1, 0]]) { const k = K(x + dx, y + dy); if (GR[k] !== G.NHPIT && GR[k] !== G.NHMIST) { GR[k] = G.NHPATH; ROAD[k] = 1; } } } } };
  path([[40, 0], [41, 8], [48, 16], [58, 22], [66, 28], [68, 33], [68, 40], [62, 45], [56, 52], [52, 60], [51, 67], [50, 73], [44, 76], [36, 76], [NH_OUT[0], NH_OUT[1] + 1], NH_OUT]);
  path([[68, 33], [74, 33], [82, 33]]);   // 營地裡
  for (const [x, y] of NH_CAMP.kneel) ROAD[K(x, y)] = 0;
  // 霧牆、裂口：看不見的擋
  for (let k = 0; k < MW * MH; k++) { if (GR[k] === G.NHMIST) OB[k] = O.NH_MIST; else if (GR[k] === G.NHPIT) OB[k] = O.NH_PIT; }
  // 裂口：棧道頭、石碑、神骨堆、三根金羽殘柱
  put(...NH_GATE_AT, O.NH_GATE); GR[K(...NH_OUT)] = G.NHPATH;
  put(NH_OUT[0] + 2, NH_OUT[1], O.NH_STELE); put(NH_OUT[0] - 3, NH_OUT[1] + 1, O.NH_GODBONE); put(NH_OUT[0] - 2, NH_OUT[1] + 1, O.WIDE);
  for (const [x, v] of [[17, 0], [33, 2]]) put(x, nhRimN(x), O.NH_PILLAR, v);
  put(48, 71, O.NH_PILLAR, 1);
  // 撿骨師營地
  const C = NH_CAMP; for (let y = 29; y <= 41; y++) for (let x = 66; x <= 87; x++) if (GR[K(x, y)] === G.NHBONE) GR[K(x, y)] = G.NHDUST;
  for (let y = C.shed[1] - 2; y <= C.shed[1]; y++) for (let x = C.shed[0]; x <= C.shed[0] + 2; x++) { put(x, y, O.WIDE); ROAD[K(x, y)] = 0; }
  put(...C.shed, O.NH_SHED); put(...C.bed, O.MAT); OVAR[K(...C.bed)] = 0;
  C.rows.forEach((y, i) => { for (let x = C.rowX[0]; x <= C.rowX[1]; x++) put(x, y, O.NH_BROW, i); });
  put(...C.plaque, O.NH_PLAQUE); put(...C.fire, O.NH_FIRE); put(...C.weap, O.NH_WEAP); put(...C.gear, O.NH_GEAR); put(C.gear[0] + 1, C.gear[1], O.WIDE);
  put(...C.mound, O.NH_MOUND, S && S.nh && S.nh.cache ? 1 : 0);
  put(...C.sign, O.SIGN); SIGNS[K(...C.sign)] = '「撿骨師營地」\n（字是用炭寫的，底下又補了一行）\n收軍牌。不問來路。別碰骨頭。';
  // 遠征軍遺跡：翻倒的輜重車、斷旗、披甲的遺骸
  for (const [x, y, v] of [[51, 46, 0], [60, 44, 1], [54, 53, 1], [62, 50, 0]]) if (free(x, y) && free(x + 1, y)) { put(x, y, O.NH_WAGON, v); put(x + 1, y, O.WIDE); }
  for (const [x, y, v] of [[53, 44, 0], [58, 54, 1], [64, 47, 0], [49, 50, 1]]) if (free(x, y)) put(x, y, O.NH_BANNER, v);
  for (const [x, y] of [[53, 48], [57, 46], [59, 51], [63, 53], [50, 53], [61, 47]]) if (free(x, y)) put(x, y, O.NH_REMAINS, S && S.nh && S.nh.ruin[K(x, y)] ? 1 : 0);
  // 北口的路牌
  put(43, 3, O.SIGN); SIGNS[K(43, 3)] = '「南荒」\n北：回灰窯原枯骨獸徑（約 1 小時）\n東南：撿骨師營地　南：遠征軍遺跡\n西南：酉神裂口　西：紅霧牆，靠近會侵蝕\n—— 不知道誰插的';
  // 邊界、枯樹、風化石柱、碎骨
  for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) {
    const k = K(x, y), r = h2(x, y, 402); if (OB[k] || ROAD[k]) continue;
    if (y < 2 || y > MH - 3 || x > MW - 3) { if (Math.abs(x - 40) > 1 || y > 2) put(x, y, r > .5 ? O.NH_DEADTREE : r > .12 ? O.ROCK : O.NH_STONE, (r * 10 | 0) % 2); continue; }
    if (Math.abs(x - 40) <= 1 && y <= 4) continue;
    const a = areaAt(x, y), nm = a && a[0];
    if (nm === '撿骨師營地' || GR[k] === G.NHMIST) continue;
    if (r < .011) put(x, y, O.NH_DEADTREE, (r * 1000 | 0) % 2);
    else if (r < .016 && nm !== '遠征軍遺跡') put(x, y, O.NH_STONE, (r * 1000 | 0) % 2);
    else if (GR[k] === G.NHBONE && r < .03) put(x, y, O.BONES);
    else if (r < .019) put(x, y, O.ROCK);
  }
  // 窩、獸跡；撿骨師的站位
  for (const l of NH_LAIRS) { for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) { const k = K(l.x + dx, l.y + dy); if (inb(l.x + dx, l.y + dy) && (OB[k] === O.NH_DEADTREE || OB[k] === O.NH_STONE || OB[k] === O.ROCK || OB[k] === O.BONES || OB[k] === O.SKULL)) OB[k] = 0; } if (l.tr) put(l.tr[0], l.tr[1], O.TRACK); }
  for (const s of NH_PICKER.sched) { const k = K(s[1], s[2]); if (OB[k] && OB[k] !== O.MAT) OB[k] = 0; }
  nhShroud();
  exitPlace('nanhuang');
  placeNodes(NH_ENTRY);
  LIGHTS.length = 0;
  for (let k = 0; k < MW * MH; k++) { const o = OB[k]; if (o && ODEF[o].l) LIGHTS.push({ x: k % MW, y: (k / MW) | 0, r: ODEF[o].l, o }); }
}
// 紅霧潮來襲：撿骨師用布把排好的骨頭蓋起來
function nhShroud() {
  if (CUR_MAP !== 'nanhuang' && CUR_MAP !== null) return;
  const on = !!(S && mistPhase() === 'strike');
  NH_CAMP.rows.forEach((y, i) => { for (let x = NH_CAMP.rowX[0]; x <= NH_CAMP.rowX[1]; x++) { const k = K(x, y); if (OB[k] === O.NH_BROW) OVAR[k] = on ? 3 + ((x + i) % 3) : i; } });
}

/* ---------- 每步：霧牆邊、紅霧潮的侵蝕；補撿骨師的貨架（舊存檔） ---------- */
function nanhuangTick(o) {
  if (S.over || S.arrest) return;
  const st = nhSt(); if (!S.shops[NH_SHOP]) S.shops[NH_SHOP] = nhDaily();
  if (!S.cash || S.cash[NH_SHOP] == null) shopCash(NH_SHOP);
  if (P._away || (o && o.sleep)) return;
  const near = P.x - nhWallX(P.y) < 3, strike = mistPhase() === 'strike', rate = (near ? 1 : 0) + (strike ? 1 : 0);
  if (near && !P._nhWall) log('紅霧牆就在身邊翻滾，霧氣舔著你的皮膚。待久了會被侵蝕。', 'bad');
  P._nhWall = near;
  if (!rate) return;
  st.cor += 2 * rate;
  if (st.cor >= RMIST.CORRUPT_H * 60) { st.cor -= RMIST.CORRUPT_H * 60; corruptAdd(1, near ? '紅霧牆的霧氣' : '紅霧漫過南荒'); }
}
// 每小時：蓋布、紅霧潮夜裡的獸四成換成紅霧妖（同 mist.js 枯骨獸徑的做法）
{ const BH0 = beastHour; beastHour = function () {
  BH0(); if (CUR_MAP !== 'nanhuang') return; nhShroud();
  const on = mistPhase() === 'strike' && nightOut(), nt = mistNight();
  for (const e of S.ents) {
    if (e.dead || e.k !== 'mon' || e.aw || e.lair === undefined || (LAIRS[e.lair] && LAIRS[e.lair].m === 'wraith')) continue;
    if (mdist(e, P) < HIDE_R && los(e.x, e.y, P.x, P.y)) continue;
    if (on && !e.mon0 && e.mistN !== nt) { e.mistN = nt; if (rnd() < RMIST.WRAITH_P) { e.mon0 = e.mon; foeSwap(e, 'wraith'); } }
    else if (!on && e.mon0) { foeSwap(e, e.mon0); delete e.mon0; }
  }
}; }

/* ---------- 灰窯原：枯骨獸徑南端開一條往南荒的路 ---------- */
MAPS.wild.exits.push({ to: 'nanhuang', x: 20, y: 79, hours: 1 });
{ const B0 = buildWorld; buildWorld = function () {
  const r = B0.apply(this, arguments);
  for (let y = 75; y <= 78; y++) for (let x = 19; x <= 21; x++) { const k = K(x, y); if (OB[k] && OB[k] !== O.EXIT && !NODE_AT[k]) OB[k] = 0; }
  OB[K(22, 76)] = O.SIGN; SIGNS[K(22, 76)] = '「往南荒」\n往南 1 小時。撿骨師的營地在那邊，再往西南是酉神裂口。\n西邊有紅霧牆，別靠近。';
  return r;
}; MAPS.wild.build = buildWorld; }

MAPS.nanhuang = {
  out: 1, name: '南荒', desc: '灰白的荒地一路裂到天邊。西邊一堵紅霧，像牆一樣立著，不往前，也不散。', wx: 'kugu', fog: 1, entry: NH_ENTRY,
  dawn: '天亮了。營地那邊的營火還冒著煙，西邊的紅霧牆一動不動。',
  areas: NH_AREAS, lairs: NH_LAIRS, layout: NH_LAYOUT, exits: [{ to: 'wild', x: 40, y: 0, hours: 1 }],
  ground: nhGround, fx: (...a) => nhFx(...a), tick: nanhuangTick, build: buildNanhuang,
  marks: [['裂口入口', NH_GATE_AT[0], NH_GATE_AT[1] + 3]],
  init() { nhSt(); const e = mkNpc(NH_PICKER); S.ents.push(e); refreshBag(e); if (!S.shops[NH_SHOP]) S.shops[NH_SHOP] = nhDaily(); beastInit(); }
};

/* ---------- 畫面：撿骨師的樣子、霧牆、裂口的紅光、夜裡霧牆裡走過的亡卒 ---------- */
{ const DE0 = drawEnt; drawEnt = function (e, p, now) {
  const pose = e.def === 'np_bone' && CUR_MAP === 'nanhuang' ? nhPose(e) : '';
  if (!pose) return DE0(e, p, now);
  const sx = Math.round(p[0] * 16 - camx), sy = Math.round(p[1] * 16 - camy);
  if (pose === 'kneel') {   // 跪在兩排之間，面朝南，把骨頭一根根擺進前面那一排：彎腰、兩手往下放
    const spr = charSprite(NH_LOOK, 0), t = ((now + (e._seed || 0) * 9) % 2600) / 2600, reach = Math.max(0, Math.sin(t * Math.PI * 2)), bow = reach > .4 ? 2 : reach > .1 ? 1 : 0;
    R(vg, 'rgba(30,20,20,.3)', sx + 1, sy + 13, 14, 3);
    R(vg, OUT, sx + 1, sy + 10, 14, 6); R(vg, NH_LOOK.cloth, sx + 2, sy + 11, 12, 4); R(vg, shade(NH_LOOK.cloth, .78), sx + 2, sy + 14, 12, 1);   // 跪坐攤開的袍子
    vg.drawImage(spr, 0, 0, 16, 11, sx, sy + bow, 16, 11);
    const hy = sy + 8 + reach * 6;
    if (reach > .1) { R(vg, OUT, sx + 1, hy - 1, 14, 4); R(vg, NHB.bone, sx + 2, hy, 12, 2); R(vg, NHB.bone2, sx + 2, hy + 1, 12, 1); }   // 兩手捧著一根長骨往下放
    for (const hx of [sx + 2, sx + 12]) { R(vg, OUT, hx - 1, hy - 1, 4, 4); R(vg, '#c89a7a', hx, hy, 2, 2); }
    return;
  }
  if (pose === 'sit') {   // 坐在火邊，只畫上半身、袍子攤在地上
    const spr = charSprite(NH_LOOK, 0); R(vg, 'rgba(30,20,20,.3)', sx + 1, sy + 13, 14, 2);
    vg.save(); vg.translate(sx + 16, sy + 3); vg.scale(-1, 1); vg.drawImage(spr, 0, 0, 16, 10, 0, 0, 16, 10); vg.restore();
    R(vg, OUT, sx + 1, sy + 12, 14, 3); R(vg, NH_LOOK.cloth, sx + 2, sy + 12, 12, 2);
    if (((now / 900) | 0) % 3 === 0) R(vg, '#c89a7a', sx + 13, sy + 9, 2, 2);   // 往火裡伸手
    return;
  }
  DE0(e, p, now);   // 揹籃子：背上一只竹籃，裝著骨頭
  const dy = sy - 3 - Math.round(p[2] || 0), bx = sx + (e.fx < 0 ? 9 : 1);
  R(vg, OUT, bx - 1, dy + 3, 8, 9); R(vg, '#a8844e', bx, dy + 4, 6, 7); for (let y = dy + 5; y < dy + 11; y += 2) R(vg, '#7a5a34', bx, y, 6, 1);
  R(vg, NHB.bone, bx + 1, dy + 2, 4, 2); R(vg, NHB.bone2, bx + 3, dy + 1, 2, 2);
}; }
let NH_MISTC = null;
function nhFx(now, x0, y0, x1, y1, na, post) {
  // 霧牆：一張半格一點的小圖，雜訊往北慢慢翻，放大抹平；夜裡自己會亮
  const wx1 = 10, bh = (y1 - y0 + 3) * 3, bw = wx1 * 3;
  if (x0 <= wx1) {
    if (!post) {
      if (!NH_MISTC || NH_MISTC[0].height !== bh) NH_MISTC = mkc(bw, bh);
      const g = NH_MISTC[1], im = g.createImageData(bw, bh), dd = im.data, tt = now / 5200;
      for (let j = 0; j < bh; j++) for (let i = 0; i < bw; i++) {
        const tx = i / 3, ty = y0 - 1 + j / 3, edge = nhWallX(ty) + (vnoise(tx / 1.5, ty / 1.5 - tt * 1.3, 403) - .5) * 2.2 + 1.6 - tx;
        if (edge <= 0) continue;
        const n = vnoise(tx / 2.2 + Math.sin(tt) * .3, ty / 2.2 - tt * 2, 404), m = vnoise(tx / .9, ty / .9 - tt * 3.5, 405);
        const hot = clamp((n - .35) * 2.4 + (m - .5) * .8, 0, 1), o = (j * bw + i) * 4;
        dd[o] = 106 + (216 - 106) * hot; dd[o + 1] = 42 + (70 - 42) * hot; dd[o + 2] = 34 + (42 - 34) * hot; dd[o + 3] = 255 * Math.min(.96, edge * .5 + .1) * Math.min(1, edge / .6);   // 邊上從 0 淡進來，放大後不一格一格
      }
      g.putImageData(im, 0, 0);
      vg.imageSmoothingEnabled = true; vg.drawImage(NH_MISTC[0], -camx, (y0 - 1) * 16 - camy, bw * 16 / 3, bh * 16 / 3); vg.imageSmoothingEnabled = false;
      for (let i = 0; i < 18; i++) {   // 一團團往外鼓的霧
        const cy = ((h2(i, 1, 406) * MH * 16 - now * (.006 + h2(i, 2, 406) * .01)) % (MH * 16) + MH * 16) % (MH * 16), wx = nhWallX(cy / 16) * 16, cx = wx + Math.sin(now / 2600 + i) * 10 - 6, r = 18 + h2(i, 3, 406) * 20;
        if (cy - camy < -r || cy - camy > VH + r) continue;
        const gr = vg.createRadialGradient(cx - camx, cy - camy, 0, cx - camx, cy - camy, r); gr.addColorStop(0, `rgba(216,70,42,${.32 - na * .1})`); gr.addColorStop(1, 'rgba(216,70,42,0)');
        vg.fillStyle = gr; vg.fillRect(cx - camx - r, cy - camy - r, r * 2, r * 2);
      }
    } else if (na > .05 && NH_MISTC) {
      vg.globalCompositeOperation = 'lighter'; vg.globalAlpha = na * .45; vg.imageSmoothingEnabled = true;
      vg.drawImage(NH_MISTC[0], -camx, (y0 - 1) * 16 - camy, bw * 16 / 3, bh * 16 / 3); vg.imageSmoothingEnabled = false; vg.globalAlpha = 1; vg.globalCompositeOperation = 'source-over';
      // 夜裡霧牆裡走過的亡卒：一列黑影，扛著槍，往南走；眼窩兩點紅
      if (na > .3) for (let i = 0; i < 9; i++) {
        const span = 34 * 16, yy = 44 * 16 + ((now * .012 + i * 60) % span), xx = (nhWallX(yy / 16) - 1.6 + Math.sin(i * 1.7) * .4) * 16, sx = xx - camx, sy = yy - camy;
        if (sy < -20 || sy > VH + 20 || sx < -20 || sx > VW) continue;
        const a = (na - .3) * .9 * (.5 + .5 * Math.sin(now / 1500 + i)), st = ((now / 260 + i) | 0) % 2;
        vg.fillStyle = `rgba(20,4,4,${a})`; vg.fillRect(sx + 5, sy, 5, 4); vg.fillRect(sx + 4, sy + 4, 7, 6); vg.fillRect(sx + 4 + st, sy + 10, 2, 5); vg.fillRect(sx + 9 - st, sy + 10, 2, 5);
        vg.fillRect(sx + 11, sy - 8, 1, 18); vg.fillRect(sx + 10, sy - 9, 3, 2);
        vg.fillStyle = `rgba(255,70,50,${a})`; vg.fillRect(sx + 6, sy + 1, 1, 1); vg.fillRect(sx + 8, sy + 1, 1, 1);
      }
    }
  }
  // 裂口底下的紅光：一呼一吸；夜裡更亮
  if (x0 > 50 || y1 < 50) return;
  if (post && na < .05) return;
  vg.globalCompositeOperation = 'lighter';
  for (let t = .04; t < 1; t += .06) {
    const cx = (NH_A[0] + (NH_B[0] - NH_A[0]) * t) * 16, cy = (NH_A[1] + (NH_B[1] - NH_A[1]) * t) * 16, r = nhRift(cx / 16, cy / 16).w * 16; if (r <= 0) continue;
    const oy = r * .35, pulse = .5 + .5 * Math.sin(now / 1400 + t * 9), a = (post ? na * .35 : .12) * (.6 + .4 * pulse), sx = cx - camx, sy = cy + oy - camy;
    if (sx < -r * 2 || sx > VW + r * 2 || sy < -r * 2 || sy > VH + r * 2) continue;
    const gr = vg.createRadialGradient(sx, sy, 0, sx, sy, r * 1.3); gr.addColorStop(0, `rgba(230,60,30,${a})`); gr.addColorStop(1, 'rgba(230,60,30,0)');
    vg.fillStyle = gr; vg.fillRect(sx - r * 1.3, sy - r * 1.3, r * 2.6, r * 2.6);
  }
  vg.globalCompositeOperation = 'source-over';
}
