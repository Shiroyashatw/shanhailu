'use strict';
/* V2-IB 瘴澤：鎮西城南門往南一個時辰的戶外圖。北緣 (56,0) 接鎮西城南門（zhenxi 的 (60,80)）；鎮西城還沒有時出口顯示「路還沒通」。
 * 五段：瘴口村（四間高腳屋圍一口井、掛艾的攤、借宿；村南一道木柵）、瘴澤（中段：枯樹、水窪、蘆葦、冒泡的泥，瘴艾與毒藤，三處瘴蟾窩、一群蠱蟲）、
 * 瘴澤毒沼（西南：墨綠的死水、巨蟾骨架、蟾酥、兩群蠱蟲）、瘴澤渡（南緣：茶棚、半沉的渡船、渡口木樁）、殃宅外亂葬崗（東：歪墓碑、紙錢、封死的殃宅、骨粉、屍傀，夜裡多）。
 * 數字照舊版 js/region_zz.js：物品 :13-21、敵人 :22-26（屍傀 :80）、瘴澤 :85-91（瘴艾 2、毒藤 1、採藥驚動蠱蟲 0.2、晴陰四成改霧）、
 * 小地點 ZZ-16 瘴口村（蒙面巾 8 兩、瘴艾 5 兩 ×4、收藥材、借宿 5 兩）、ZZ-21 毒沼（毒藤 1、蟾酥 1、蠱跡 2、伏擊 0.3）、ZZ-22 渡口茶棚、ZZ-24 亂葬崗（骨粉 1、屍跡 1）。
 * 瘴氣的規則在 miasma.js；這張圖用 MAPS.zhangze.miasma(x, y) 告訴它每一格的濃度。 */

/* ---------- 物品與敵人（舊版代號；舊版 region_zz.js 第二版沒載入，這裡照抄進 SHL_DATA 與 ITEMS） ---------- */
Object.assign(SHL_DATA.ITEMS, {
  zhang_ai: { name: '瘴艾', g: '艾', reg: 'zz', wt: 1, stack: 10, type: 'mat', desc: '瘴澤邊長的艾草，藥性化毒、帶涼。只有鎮西一帶收。' },
  chan_su: { name: '蟾酥', g: '酥', reg: 'zz', wt: 1, stack: 5, type: 'mat', desc: '瘴蟾背上刮下的毒漿，可做淬毒油。只有鎮西一帶收。' }
});
SHL_DATA.BASES.mask = { name: '蒙面巾', slot: 'head', g: '巾', ic: 'zz_mask', ac: 'light', wt: 1, armor: 0, val: 8, zhangMask: 0.5, plain: true, reg: 'zz', desc: '浸過藥汁的粗布巾，蒙住口鼻。戴著時瘴氣累積減半。' };
Object.assign(SHL_DATA.ITEM_CLASS, { zhang_ai: 'herb', chan_su: 'herb' });
{ const YAO = SHL_CRAFT_DATA.SKILLS && SHL_CRAFT_DATA.SKILLS.yao; if (YAO) Object.assign(YAO.mats, { zhang_ai: [['huadu', 3], ['liang', 1]], chan_su: [['du', 4], ['ma', 1]] }); }
Object.assign(ITEMS, {
  zhang_ai: { n: '瘴艾', t: 'material', v: 4, w: 1, ic: 'zz_ai' },
  chan_su: { n: '蟾酥', t: 'material', v: 9, w: 1, ic: 'zz_su' },
  mask: { n: '蒙面巾', t: 'gear', v: 8, w: 1, ic: 'zz_mask', slot: 'head', armor: 0, ac: 'light' }
});
Object.assign(SHL_DATA.ENEMIES, {
  zz_toad: { name: '瘴蟾', g: '蟾', lv: 25, hp: 36, dmg: [4, 8], spd: 8, armor: 1, beast: true, pat: ['poison', 'atk', 'guard'], skin: [0, 0], meat: [0, 0], extra: 'chan_su' },
  zz_gu: { name: '蠱蟲群', g: '蠱', lv: 30, hp: 26, dmg: [4, 7], spd: 14, armor: 0, beast: true, pat: ['poison', 'bleed', 'atk'], skin: [0, 0], meat: [0, 0], extra: 'vine_du' },
  zz_bandit: { name: '窮奇嘍囉', g: '囉', lv: 30, hp: 39, dmg: [7, 10], heavy: [16, 21], spd: 10, armor: 4, pat: ['atk', 'charge', 'guard', 'atk'], silver: [5, 10] },
  zz_puppet: { name: '屍傀', g: '傀', lv: 40, hp: 65, dmg: [8, 12], heavy: [20, 25], spd: 5, armor: 4, pat: ['atk', 'charge', 'poison', 'atk'], drop: ['bone_dust', 1] }
});
Object.assign(THREAT, { zz_bandit: ['窮奇寨的地盤，留下買路錢！', '識相的，把包袱丟過來。', '兄弟們，有肥羊！'], zz_puppet: ['……咯……咯咯……', '（喉嚨裡一陣咯咯響）', '……'] });
// 蟾酥、瘴艾只有鎮西一帶收（舊版只列在鎮西價格表）：別處的店一律不收。鎮西城的店（代號 zx_ 開頭）與這張圖的攤子收；別項要加的店往 ZZ_LOCAL_SHOPS 推
const ZZ_LOCAL = ['zhang_ai', 'chan_su'], ZZ_LOCAL_SHOPS = [];
{ const BM0 = buysMult; buysMult = function (sh, it) { if (ZZ_LOCAL.includes(it.id) && !(/^z[xz]/.test(sh) || ZZ_LOCAL_SHOPS.includes(sh))) return 0; return BM0(sh, it); }; }

/* ---------- 地點、天候、窩、採集 ---------- */
const ZZ_ENTRY = [56, 1];
const ZZ_AREAS = [
  ['瘴口村', 56, 11, 13, 8, { wood: '少' }],
  ['瘴澤渡', 58, 73, 13, 5, { wood: '少' }],
  ['殃宅外亂葬崗', 95, 41, 14, 13, { nocamp: '墳頭一個挨一個，土是鬆的。這裡不能睡。' }],
  ['瘴澤毒沼', 20, 64, 18, 13, { nocamp: '四面都是冒泡的死水，沒有一塊乾地能躺。' }],
  ['瘴澤', 56, 48, 58, 25]
];
Object.assign(AREA_ID, { 瘴口村: 'zz_cun', 瘴澤渡: 'zz_du', 殃宅外亂葬崗: 'zz_yang', 瘴澤毒沼: 'zz_dusha', 瘴澤: 'zhangze' });
// 舊版 WILDS 的格式（露宿的夜警、撿柴、採藥驚動蠱蟲讀這裡；天候讀 zhangze 的 wxOverride）
Object.assign(SHL_DATA.WILDS, {
  zhangze: { risk: '高', wood: '少', scene: '低窪毒沼，瘴氣貼地。', points: [{ id: 'h1', kind: 'herb', item: 'zhang_ai', max: 2, label: '瘴艾' }, { id: 'h2', kind: 'herb', item: 'vine_du', max: 1, label: '毒藤' },
    { id: 't1', kind: 'track', enemy: 'zz_toad', max: 2, label: '蟾跡' }, { id: 't2', kind: 'track', enemy: 'zz_gu', max: 1, label: '蠱跡' }],
    ambush: { on: 'herb', enemy: 'zz_gu', p: 0.2 }, wxOverride: { from: ['clear', 'overcast'], to: 'fog', p: 0.4 } },
  zz_dusha: { risk: '極高', wood: '少', points: [{ id: 't1', kind: 'track', enemy: 'zz_gu', max: 2, label: '蠱跡' }], ambush: { on: 'herb', enemy: 'zz_gu', p: 0.3 } },
  zz_yang: { risk: '高', wood: '少', points: [{ id: 't1', kind: 'track', enemy: 'zz_puppet', max: 1, label: '屍跡' }] },
  zz_cun: { risk: '低', wood: '少', points: [] }, zz_du: { risk: '低', wood: '少', points: [] }
});
// 窩：三處瘴蟾窩（舊版每日 2，第二版三處各 1）、澤裡一群蠱蟲、毒沼兩群、亂葬崗一具屍傀，夜裡再多兩具
const ZZ_LAIRS = [
  { x: 30, y: 33, m: 'zz_toad', max: 1, label: '瘴蟾窩', rad: 4, tr: [30, 33], nest: 1 },
  { x: 70, y: 52, m: 'zz_toad', max: 1, label: '瘴蟾窩', rad: 4, tr: [70, 52], nest: 1 },
  { x: 42, y: 47, m: 'zz_toad', max: 1, label: '瘴蟾窩', rad: 4, tr: [42, 47], nest: 1 },
  { x: 66, y: 30, m: 'zz_gu', max: 1, label: '蠱跡', rad: 6, tr: [67, 29] },
  { x: 24, y: 58, m: 'zz_gu', max: 2, label: '蠱跡', rad: 5, tr: [25, 57] },
  { x: 96, y: 47, m: 'zz_puppet', max: 1, label: '屍跡', rad: 5, tr: [97, 46] },
  { x: 88, y: 38, m: 'zz_puppet', max: 2, label: '屍跡', rad: 5, night: 1 }
];
Object.assign(GN, { [O.GN_ZHANGAI]: { item: 'zhang_ai', kind: 'herb', many: 1 }, [O.GN_CHANSU]: { item: 'chan_su', kind: 'herb' }, [O.GN_ZZBONE]: { item: 'bone_dust', kind: 'ore' } });
const ZZ_LAYOUT = { 瘴口村: [], 瘴澤渡: [], 殃宅外亂葬崗: [[O.GN_ZZBONE, 1]], 瘴澤毒沼: [[O.GN_DU, 1], [O.GN_CHANSU, 1]], 瘴澤: [[O.GN_ZHANGAI, 2], [O.GN_DU, 1]] };
// 瘴氣濃度（miasma.js 問）：木柵以北的村子 1、亂葬崗 1、渡口 0、澤與毒沼 2（舊版 SPEC-REGION2 第 7 節）
function zzMiasma(x, y) { if (y <= 19) return 1; const a = areaAt(x, y), n = a && a[0]; return n === '瘴澤渡' ? 0 : n === '殃宅外亂葬崗' ? 1 : 2; }

/* ---------- 人：掛艾的老婦（攤）、村長（借宿）、燻艾的村漢、渡口茶棚的老船工 ---------- */
const ZZ_SHOP = 'zz16_0';
SHOPS[ZZ_SHOP] = { n: '村口雜貨', buys: ['herb'], stock: [['mask', 2, 8], ['zhang_ai', 4, 5]] };
SHOP_CASH[ZZ_SHOP] = 80;
const ZZ_NPCS = (function () {
  const FL = SHL_DATA.FOLK.LINES, jl = (job) => [].concat(...Object.values(FL.job[job] || {}));
  return [
    { id: 'zz_aiwife', n: '蒙阿蕎', role: '掛艾的老婦',  job: 'herb', temper: 'stingy', lvl: 3, per: 5, shop: ZZ_SHOP, brave: 1,
      look: { head: 'bun', hair: '#a8a296', skin: 1, body: 'dress', cloth: '#5a6a4a' }, pos: [59, 12], bed: [45, 14], sleep: [21, 5], sched: [[5, 59, 12, 0], [19, 47, 15, 1]],
      lines: ['蒙面巾八兩一條，戴上了瘴氣吸進去少一半。', '艾我也收，別的藥草也收。', '柵外頭那股味，聞慣了就聞不到了。聞不到才要命。', '霧起的日子別往南走，瘴氣比平常重一半。', '瘴鱧艾湯十二兩一碗，進澤前喝。', '村長那人心軟，價錢都讓人砍光了。', '聞聞，這艾曬了三天，香吧？'],
      warm: ['巾給你十兩，別說我讓了價。', '你身上的瘴味淡了，聞得出來。', '我男人也愛霧天出去，跟你一樣傻。'] },
    { id: 'zz_chief', n: '覃老根', role: '瘴口村村長', job: 'drifter', temper: 'frank', lvl: 5, per: 6, lodge: 5,
      look: { head: 'beard', hair: '#8a847a', skin: 2, body: 'robe', cloth: '#6a5a44', trim: '#8a7860', pants: '#3a3630' }, pos: [57, 10], bed: [64, 5], sleep: [22, 5], sched: [[6, 57, 10, 2], [12, 61, 15, 1], [17, 57, 10, 2]],
      lines: ['要過夜就睡我屋裡的通鋪，五兩。', '鎮西城的懸壺總社賣祛瘴丸，一顆頂四個時辰。', '東邊那座宅子，誰也別去敲門。', '我們這村子，井要煮三遍才喝。', '我們這村子十一戶，走了四戶。', '石頭那孩子，整天往澤裡鑽。', '水生補船那筆錢，我借的。'],
      warm: ['我們這村子，你算半個村裡人了。', '我們這村子缺人手，你要是肯留下……算了。', '石頭那孩子跟你提過想出去吧？我知道。'] },
    { id: 'zz_smoker', n: '覃石頭', role: '燻艾的村漢', job: 'hunter', temper: 'quiet', lvl: 5, per: 5,
      look: { head: 'hat', hair: '#2a2622', skin: 2, body: 'tunic', cloth: '#4a5a4a', hat: '#a8955c', pants: '#3e3a2e', scarf: 1 }, pos: [60, 8], bed: [67, 14], sleep: [21, 5], sched: [[6, 60, 8, 1], [10, 53, 17, 2], [15, 60, 8, 1]],
      lines: ['瘴蟾的窩在澤裡，泥堆上一圈黃卵的就是。', '蠱蟲成群地飛，聽見嗡嗡聲就往回走。', '亂葬崗那邊天一黑就有東西站起來。', '泥上這是蟾的腳印，剛過去。', '蟾腿燻過才能吃。', '我爹不讓我出澤。'],
      warm: ['跟我來。蟾窩，我帶你看。', '鎮西城什麼樣？你跟我說說。', '腿燻好了，拿兩條。'] },
    { id: 'zz_ferry', n: '韋水生', role: '撐篙的老船工', job: 'trader', temper: 'mild', lvl: 4, per: 5, tea: 1,
      look: { head: 'hat', hair: '#9a948a', skin: 1, body: 'apron', cloth: '#5a5a4a', hat: '#a8955c' }, pos: [55, 71], bed: [50, 71], sleep: [21, 5], sched: [[5, 55, 71, 1]],
      lines: ['渡船要等對岸開。對岸不開，我這棚子就只賣茶。', '船底爛了一半，修好也沒人渡。', '對岸是誰的地盤？這幾年換了三回旗。', '喝碗茶吧，這口水是煮過三遍的。'] }
  ];
})();
for (const d of ZZ_NPCS) { DEF[d.id] = d; AFF_GIFT[d.id] = GIFT_JOB[d.job] || GIFT_JOB.drifter; }
// 村長家借宿：通鋪睡到天亮（照水寨的規矩）
{ const L0 = fzLodge; fzLodge = function (e) {
  if (e.def !== 'zz_chief') return L0(e);
  const no = lawRefuse(e); if (no) { log(no, 'npc'); return false; }
  const c = lodgeCost(DEF[e.def].lodge); if (P.gold < c) { log('銀兩不夠。', 'bad'); return false; }
  P.gold -= c; log(`你付了 ${c} 兩。村長點了一把瘴艾插在門口，屋裡一股苦煙，你在通鋪上躺下。`, 'sys'); sleepUntilMorning({ bunk: 1 }); return true;
}; }

/* ---------- 物件的用法與提示 ---------- */
const zzHint = (act, st, off) => ({ how: '撞上去', act, t: '', st: st || '', off: !!off });
Object.assign(ODEF[O.ZZ_WARN], { use() { UI.info('警示木牌', '木板上用石灰畫了一個骷髏，打了一個紅叉。底下刻著一行字：\n「柵外有瘴。蒙巾、服丸，再走。」\n\n（過了木柵就是瘴氣：沼邊 6 小時、深處 3 小時擲一次瘴病。）'); }, hint() { return zzHint('看木牌'); } });
Object.assign(ODEF[O.ZZ_NEST], { use(x, y) { trackPrompt(x, y); }, hint() { return { how: '撞上去', act: '追蹤', t: '1 小時', st: '', off: false }; } });
Object.assign(ODEF[O.ZZ_TOMB], { use(x, y) { UI.info('墓碑', ['碑上的名字被人鑿掉了。', '「殃宅□氏之墓」。中間那個字也被鑿掉了。', '碑倒了一半，底下的土被翻過。', '木牌上寫著「無名」，墨是新的。'][(h2(x, y, 3) * 4) | 0]); }, hint() { return zzHint('看墓碑'); } });
Object.assign(ODEF[O.ZZ_YGATE], { use() { UI.info('殃宅大門', '兩扇黑紅的大門，橫豎釘了七八塊木板，門縫裡塞滿了符紙。門楣上的匾，字被刮掉了。\n貼著門板聽，裡頭什麼聲音也沒有。可門板是溫的。\n\n（門封死了，進不去。）'); }, hint() { return zzHint('察看大門', '封死了，只能看', true); } });
Object.assign(ODEF[O.ZZ_BOAT], { use() { UI.info('半沉的渡船', '平底船的船尾泡在水裡，船板爛了好幾塊。竹篙還插在船上。\n老船工說：「渡船要等對岸開。」\n\n（渡口還沒開，過不了河。）'); }, hint() { return zzHint('看渡船', '還沒開，過不了河', true); } });
Object.assign(ODEF[O.ZZ_TEASHED], { use() { const e = S.ents.find(x => x.def === 'zz_ferry' && !x.dead); if (e && mdist(e, P) < 8) say(e, '要喝茶找我。'); else UI.info('茶棚', '蘆蓆搭的棚子，灶上一把燻黑的大壺。'); }, hint() { return zzHint('看茶棚'); } });
Object.assign(ODEF[O.ZZ_STALL], { use() { const e = S.ents.find(x => x.def === 'zz_aiwife' && !x.dead); if (e && mdist(e, P) < 6) say(e, '要巾還是要艾？'); else UI.info('村口的攤子', '桌上疊著蒙面巾、一捆捆瘴艾。攤主不在。'); }, hint() { return zzHint('看攤子'); } });
Object.assign(ODEF[O.ZZ_NOROAD], { use() { UI.info('往鎮西城', '往北 1 小時是鎮西城的南門。\n\n（路還沒通。）'); }, hint() { return zzHint('往鎮西城', '路還沒通', true); } });

/* ---------- 生成 ---------- */
function buildZhangze() {
  GR = new Uint16Array(MW * MH); OB = new Uint16Array(MW * MH); ROAD = new Uint8Array(MW * MH); ZN = new Int16Array(MW * MH).fill(-1); BIN = new Int16Array(MW * MH).fill(-1);
  const put = (x, y, o, v) => { if (!inb(x, y)) return; const k = K(x, y); OB[k] = o; if (v !== undefined) OVAR[k] = v; };
  const RK = [G.DEEP, G.SHALLOW, G.MUD, G.DRY], H = new Float32Array(MW * MH);
  const raise = (x, y, h) => { if (inb(x, y)) H[K(x, y)] = Math.max(H[K(x, y)], h); };
  for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) {
    const n = vnoise(x / 6, y / 6, 611) * .6 + vnoise(x / 2.5, y / 2.5, 612) * .4;
    let h = y <= 19 ? 3.4 + n * .6 : y >= 77 ? .2 : .7 + n * 2.5 - (y > 66 ? (y - 66) * .14 : 0);
    const dd = ((x - 20) / 18) ** 2 + ((y - 64) / 13) ** 2; if (dd < 1 && y > 19) h -= (1 - dd) * 2.4;   // 毒沼：往中間沉成死水
    const m = Math.min(x, MW - 1 - x); if (y > 19 && m < 4) h -= (4 - m) * .4;   // 東西兩邊是深水
    H[K(x, y)] = h;
  }
  const mound = (cx, cy, rx, ry, top, s) => {
    for (let y = Math.floor(cy - ry * 1.6); y <= cy + ry * 1.6; y++) for (let x = Math.floor(cx - rx * 1.6); x <= cx + rx * 1.6; x++) {
      const e = ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 + (vnoise(x / 3, y / 3, s) - .5) * .5;
      if (e < .5) raise(x, y, top); else if (e < 1) raise(x, y, 2.5); else if (e < 1.9) raise(x, y, 1.4);
    }
  };
  const ridge = (pts) => { for (let i = 1; i < pts.length; i++) { const [ax, ay] = pts[i - 1], [bx, by] = pts[i], n = Math.max(Math.abs(bx - ax), Math.abs(by - ay)) * 2;
    for (let j = 0; j <= n; j++) { const x = Math.round(ax + (bx - ax) * j / n), y = Math.round(ay + (by - ay) * j / n);
      for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) { const d = Math.abs(dx) + Math.abs(dy); raise(x + dx, y + dy, d === 0 ? 2.6 : d === 1 ? 2.2 : 1.3); } } } };
  mound(95, 42, 13, 12, 3.6, 621); mound(97, 25, 12, 5, 3.6, 622);   // 亂葬崗的土坡、殃宅
  mound(58, 71, 13, 4.5, 3.2, 623);                                   // 渡口的岸
  for (const l of ZZ_LAIRS) mound(l.x, l.y, 3, 2.4, 2.6, 624 + l.x);   // 窩的泥墩
  mound(16, 62, 4.5, 3, 2.6, 625); mound(27, 69, 3, 2.4, 2.6, 626);   // 毒沼：骨架那塊、蟾酥那塊
  // 小路：村門往南到渡口；往東到亂葬崗；往西南到毒沼邊，再兩條泥脊進毒沼
  const MAIN = [[56, 19], [57, 26], [52, 34], [55, 44], [60, 52], [58, 62], [58, 69]], EAST = [[55, 44], [68, 42], [80, 40], [90, 36], [96, 31]], WEST = [[52, 34], [42, 40], [36, 50], [31, 56]];
  for (const p of [MAIN, EAST, WEST, [[31, 56], [27, 60], [17, 62]], [[27, 60], [27, 68]]]) ridge(p);
  for (let k = 0; k < MW * MH; k++) GR[k] = RK[clamp(Math.floor(H[k]), 0, 3)];
  for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) {   // 村子的夯土、亂葬崗與殃宅的灰土
    const k = K(x, y); if (GR[k] !== G.DRY) continue;
    if (((x - 56) / 12.5) ** 2 + ((y - 11) / 7.5) ** 2 < 1) GR[k] = G.ZZEARTH; else if (x > 78 && y > 19 && y < 60) GR[k] = G.ZZGRAVE;
  }
  // 路面：泥路，碰到水就鋪木板
  const path = (pts) => { for (let i = 1; i < pts.length; i++) { const [ax, ay] = pts[i - 1], [bx, by] = pts[i], n = Math.max(Math.abs(bx - ax), Math.abs(by - ay));
    for (let j = 0; j <= n; j++) { const k = K(Math.round(ax + (bx - ax) * j / n), Math.round(ay + (by - ay) * j / n)); if (wetGround(GR[k])) GR[k] = G.BOARD; else if (GR[k] === G.DRY || GR[k] === G.SHALLOW) GR[k] = G.MUD; ROAD[k] = 1; } } };
  for (let y = 0; y <= 19; y++) { const k = K(56, y); if (GR[k] !== G.ZZEARTH) GR[k] = G.MUD; ROAD[k] = 1; }
  path(MAIN); path(EAST); path(WEST);
  // 瘴口村：四間高腳屋（木板台面、四面板牆、門朝井），屋邊掛艾的架子
  const rect = (x0, y0, x1, y1, fn) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (inb(x, y)) fn(x, y); };
  const house = (x0, y0, door) => { rect(x0, y0, x0 + 5, y0 + 4, (x, y) => { GR[K(x, y)] = G.BOARD; if (x === x0 || x === x0 + 5 || y === y0 || y === y0 + 4) put(x, y, O.WALL_H); }); OB[K(...door)] = 0; };
  house(44, 4, [49, 6]); house(63, 4, [63, 6]); house(44, 13, [49, 15]); house(63, 13, [63, 15]);
  put(45, 5, O.MAT); put(47, 7, O.FIREPAN); put(48, 5, O.BARREL);           // 西北：空屋
  put(64, 5, O.MAT); put(67, 5, O.MAT); put(65, 7, O.FIREPAN); put(67, 7, O.CRATE);   // 東北：村長家的通鋪
  put(45, 14, O.MAT); put(48, 14, O.BARREL); put(45, 16, O.CRATE);           // 西南：老婦
  put(67, 14, O.MAT); put(66, 16, O.FIREPAN); put(64, 14, O.BARREL);         // 東南：村漢
  for (const [x, y] of [[50, 5], [50, 7], [62, 5], [62, 7], [50, 14], [50, 16], [62, 14], [62, 16]]) put(x, y, O.ZZ_AIRACK);
  put(56, 11, O.WELL); put(60, 12, O.ZZ_STALL); put(61, 12, O.WIDE); put(53, 9, O.FIREPAN); put(59, 8, O.FIREPAN);
  put(58, 2, O.SIGN); SIGNS[K(58, 2)] = '「瘴澤」\n北：往鎮西城南門（約 1 小時）\n南：過了木柵就是瘴澤，再往南是渡口\n東：殃宅外的亂葬崗　西南：毒沼\n—— 瘴口村';
  // 村南的木柵：整排橫過去，只在路口留一道缺口；缺口邊一塊骷髏木牌
  for (let x = 1; x < MW - 1; x++) if (Math.abs(x - 56) > 1) { put(x, 19, O.ZZ_FENCE); GR[K(x, 19)] = G.DRY; }
  put(54, 18, O.ZZ_WARN);
  // 殃宅：一圈石牆，南面一道封死的大門；裡頭是塌了的殘牆與枯樹
  rect(86, 21, 107, 29, (x, y) => { GR[K(x, y)] = G.ZZGRAVE; if (x === 86 || x === 107 || y === 21 || y === 29) put(x, y, O.WALL_S); });
  put(96, 29, O.ZZ_YGATE); put(97, 29, O.WIDE);
  for (const [x, y] of [[89, 24], [90, 24], [91, 24], [100, 23], [100, 24], [103, 26], [104, 26]]) put(x, y, O.WALL_R);
  for (const [x, y, v] of [[94, 24, 0], [98, 26, 1], [88, 27, 0]]) put(x, y, O.ZZ_DEADTREE, v);
  put(98, 31, O.ZZ_FLAG, 0); put(94, 31, O.ZZ_FLAG, 1);
  // 亂葬崗：歪墓碑、墳包、紙錢
  for (let y = 31; y < 57; y++) for (let x = 80; x < 108; x++) {
    const k = K(x, y), r = h2(x, y, 627); if (GR[k] !== G.ZZGRAVE || OB[k] || ROAD[k]) continue;
    if (r < .06) put(x, y, O.ZZ_TOMB, (h2(x, y, 628) * 4) | 0); else if (r < .1) put(x, y, O.ZZ_MOUND, (h2(x, y, 629) * 3) | 0); else if (r < .16) put(x, y, O.ZZ_PAPER, (h2(x, y, 630) * 3) | 0);
  }
  for (let i = 1; i < EAST.length; i++) { const [x, y] = EAST[i]; if (x > 78) for (const [dx, dy] of [[1, 1], [-1, -1]]) if (!OB[K(x + dx, y + dy)] && !wetGround(GR[K(x + dx, y + dy)])) put(x + dx, y + dy, O.ZZ_PAPER, i % 3); }
  // 毒沼：巨蟾骨架
  put(14, 62, O.ZZ_TOADBONE); put(15, 62, O.WIDE); put(16, 62, O.WIDE);
  // 瘴澤渡：茶棚、茶桌、渡船、木樁、短棧橋、路牌
  put(52, 70, O.ZZ_TEASHED); put(53, 70, O.WIDE); put(50, 71, O.MAT); put(54, 72, O.BENCH);
  for (let y = 73; y <= 76; y++) { GR[K(61, y)] = G.BOARD; ROAD[K(61, y)] = 1; }
  put(59, 77, O.ZZ_BOAT); put(60, 77, O.WIDE); put(61, 77, O.WIDE); put(58, 76, O.ZZ_PILE); put(63, 76, O.ZZ_PILE);
  put(57, 74, O.SIGN); SIGNS[K(57, 74)] = '「瘴澤渡」\n渡船：等對岸開。\n（底下有人用炭補了一句：「別等了。」）';
  // 植被與雜物：北邊的枯林、澤裡的掛苔枯樹、蘆葦、冒泡的泥
  for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) {
    const k = K(x, y), g = GR[k], r = h2(x, y, 631); if (OB[k] || ROAD[k] || g === G.BOARD) continue;
    const near = (q) => DIRS.some(([dx, dy]) => inb(x + dx, y + dy) && GR[K(x + dx, y + dy)] === q);
    if (y < 2 || ((x < 2 || x > MW - 3) && y < 19)) { if (Math.abs(x - 56) > 1) put(x, y, r > .4 ? O.DEADTREE : O.SNAG, r > .7 ? 1 : 0); continue; }
    if (Math.abs(x - 56) <= 1 && y <= 4) continue;
    if (y <= 18) { if (g === G.DRY && r < .045) put(x, y, O.DEADTREE); else if (g === G.DRY && r < .07) put(x, y, O.BUSH); continue; }
    if (g === G.ZZGRAVE) continue;
    if (g === G.SHALLOW && near(G.MUD) && r < .16) put(x, y, O.REED);
    else if (g === G.MUD && r < .035) put(x, y, O.ZZ_DEADTREE, r < .018 ? 1 : 0);
    else if (g === G.MUD && r < .06) put(x, y, O.ZZ_BUBBLE, (r * 1000 | 0) % 2);
    else if (g === G.SHALLOW && r < .02) put(x, y, O.ZZ_BUBBLE, 1);
    else if (g === G.DRY && r < .05) put(x, y, O.SNAG);
  }
  // 窩、獸跡；人的站位
  for (const l of ZZ_LAIRS) { for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) { const k = K(l.x + dx, l.y + dy); if (inb(l.x + dx, l.y + dy) && [O.ZZ_DEADTREE, O.ZZ_BUBBLE, O.REED, O.SNAG, O.ZZ_TOMB, O.ZZ_MOUND, O.ZZ_PAPER].includes(OB[k])) OB[k] = 0; }
    if (l.tr) put(l.tr[0], l.tr[1], l.nest ? O.ZZ_NEST : O.TRACK); }
  for (const d of ZZ_NPCS) for (const s of d.sched.concat([[0, ...d.pos]])) { const k = K(s[1], s[2]); if (OB[k] && OB[k] !== O.MAT) OB[k] = 0; }
  if (MAPS.zhenxi) exitPlace('zhangze'); else put(56, 0, O.ZZ_NOROAD);
  placeNodes(ZZ_ENTRY);
  LIGHTS.length = 0;
  for (let k = 0; k < MW * MH; k++) { const o = OB[k]; if (o && ODEF[o].l) LIGHTS.push({ x: k % MW, y: (k / MW) | 0, r: ODEF[o].l, o }); }
}

// 每步：舊存檔或第一次來補攤子的貨與本錢
function zhangzeTick() { if (!S.shops[ZZ_SHOP]) S.shops[ZZ_SHOP] = SHOPS[ZZ_SHOP].stock.map(([id, n]) => ({ id, n })); shopCash(ZZ_SHOP); }

const ZZ_EXIT = { to: 'zhenxi', x: 56, y: 0, hours: 1 };
MAPS.zhangze = {
  out: 1, name: '瘴澤', desc: '地勢一路往下陷，綠水上浮著一層黃白的氣，貼著地面不散。吸一口，頭就昏了。', wx: 'zhangze', fog: 1.5, entry: ZZ_ENTRY,
  dawn: '天亮了。瘴口村的屋簷下又點起了艾，木柵外的瘴氣黃黃的一片。',
  areas: ZZ_AREAS, lairs: ZZ_LAIRS, layout: ZZ_LAYOUT,
  get exits() { return MAPS.zhenxi ? [ZZ_EXIT] : []; },   // 鎮西城（V2-IA）還沒有時沒有出口，北緣擺一個「路還沒通」的路口
  marks: [['殃宅', 97, 25], ['渡船', 60, 78], ['巨蟾骨架', 15, 60]],
  ground: zhangzeGround, fx: zhangzeFx, tick: zhangzeTick, build: buildZhangze, miasma: zzMiasma,
  init() { for (const d of ZZ_NPCS) { const e = mkNpc(d); S.ents.push(e); refreshBag(e); } zhangzeTick(); beastInit(); }
};

/* ---------- 說明頁「瘴澤」 ---------- */
HELP_CAT['瘴澤'] = 2;
{ const HP0 = helpPages; helpPages = function () {
  const p = HP0(); p.push(['瘴澤', kv([
    ['怎麼去', '鎮西城南門往南約 1 小時'],
    ['瘴口村', '四間高腳屋圍一口井。掛艾的老婦擺攤：蒙面巾 8 兩、瘴艾 5 兩，收藥材；村長家借宿 5 兩。村南一道木柵，過了就是瘴氣'],
    ['瘴氣', '村裡與亂葬崗是沼邊（6 小時擲一次瘴病）、澤裡與毒沼是深處（3 小時一次）、渡口沒有。霧天累積 ×1.5；戴蒙面巾減半；吃祛瘴丸 4 小時內不累積。下方「瘴氣」牌子看得到累積到幾成，滑鼠停上去有說明'],
    ['露宿', '在有瘴氣的地方露宿，醒來擲一次瘴病（祛瘴丸的藥力還在就不擲）。毒沼與亂葬崗不能睡'],
    ['瘴澤', '瘴艾、毒藤可以採；採藥時兩成會驚動蠱蟲。三處瘴蟾窩（泥堆上一圈黃卵，撞上去追蹤）；蠱蟲群是一團亂飛的黑點，會追人'],
    ['毒沼', '西南角的墨綠死水，巨蟾骨架那一帶。蟾酥、毒藤；採藥三成驚動蠱蟲。最危險'],
    ['瘴澤渡', '南緣的茶棚，老船工賣茶、讓人小睡。渡船要等對岸開'],
    ['亂葬崗', '東邊。骨粉可以挖；屍傀白天一具，天黑再多兩具。殃宅的大門封死了，只能看'],
    ['敵人', '瘴蟾（毒、守，掉蟾酥）、蠱蟲群（快、毒、撕咬，掉毒藤）、屍傀（硬、蓄力重擊、毒，掉骨粉）'],
    ['特產', '瘴艾、蟾酥只有鎮西一帶收（瘴口村的攤、鎮西城），灰窯、渡陰關不收']])]);
  return p;
}; }
