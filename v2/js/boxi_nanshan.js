'use strict';
/* V2-9E 南山的玩（9A 博戲的底：boxiGame／boxiSite／boxiPlay／boxiRec）。畫在 art_boxi_nanshan.js。
 * 一、鎮南城夜市賭坊「紅燈賭坊」（夜市街北側、擂台廣場東邊新蓋一間，門朝南對著夜市街；跟夜市一樣 18 點開、隔天 4 點收）：
 *   兩台火輪匣（9A 的拉霸換赤銅外觀與名字，累積獎這一場子自己算）、一張骰寶桌、一張番攤桌，各有一個管的人；朱雀軍巡街兵燕定遠半夜一點進來轉一圈（有牌照，只看）。
 * 二、番攤：一堆銅錢蓋碗裡，掀開四個四個撥，剩一到四個。押番（一門）、押角（相鄰兩門）、押單雙；賠率扣一成（拿回的錢＝公平賠率×0.9，三種押法都回收 90%）。
 * 三、鬥蟋蟀（招搖鎮客店西邊桂樹下的鬥盆，秋蟲老賈 16–22 點在，賣蟋蟀罐）：
 *   秋天夜裡（19–5 點）南山四張圖（鎮南、招搖、甘淵、青丘）路邊草地上有幾處「草在抖、有音符」的格子，撞兩下抓（10 分鐘、六成五抓得到），要有空的蟋蟀罐；
 *   蟋蟀有牙、力、膽（1–9）與字首名，活到入冬。鬥盆一天六場：押紅或押黑（照強弱給賠率，莊家抽一成）；自己有蟋蟀可以下場對老賈的蟲（贏拿回 1.9 倍、膽 +1；輸了膽 −2，膽 0 不肯鬥）。
 * 四、賭箭（甘淵箭場射位樁北邊的彩頭桌，射日宗弟子阿衡 8–17 點在）：押 10 兩，接 map_ganyuan.js 現成的射藝試煉射中靶三箭，比弟子三箭的總分；
 *   贏拿回 19 兩、平手退注、輸了沒了；射到一半收弓算輸。
 * 五、猜火色（炎州石屋客店的火盆，撒灰的阿炭 18–24 點在）：撒一撮礦粉，火變赤（一半）、青（三成三）、紫（一成七），押中拿回 1.8／2.7／5.4 倍（都是 90%）。
 * 存檔 S.boxi.ns { cric [{ n, ya, li, dan, col, hd }] 罐裡的蟋蟀, got { 'map:夜': [格子] } 今晚抓過的, heard 'map:夜' 提過蟲鳴, cold 哪一年冬天死光過 }，缺了補。
 * 測試：window.BOXI_FIX（番攤＝銅錢總數；鬥蟋蟀＝0 左贏／1 右贏；猜火色＝'red'|'cyan'|'purple'；賭箭＝弟子三箭 [10,6,3]）；
 *   window.BXN_CATCH＝true／false（抓蟋蟀那一擲）；射箭照 map_ganyuan.js 的 window.GY2_SHOT。物件 7240–7279。 */
const bxnS = () => { const b = bxS(), n = b.ns || (b.ns = {}); if (!Array.isArray(n.cric)) n.cric = []; if (!n.got || typeof n.got !== 'object') n.got = {}; return n; };

/* ================= 一、紅燈賭坊（鎮南城） ================= */
const BXN_DEN = { id: 'zn_b_bxn', n: '紅燈賭坊', map: 'zhennan', x: 66, y: 37, w: 7, h: 7, doors: [[70, 43, {}]], wins: [[67, 43]], wall: O.WALL_S, floor: G.ZN2_FLOOR };
BIDX[BXN_DEN.id] = BLD.length; BLD.push(BXN_DEN);
Object.assign(BUSE, { zn_b_bxn: ['賭', '番攤、骰寶、火輪匣（入夜才開）'] }); BUSE_COL.賭 = '#e8503a';
{ const b0 = MAPS.zhennan.build; MAPS.zhennan.build = function () {
  const r = b0.apply(this, arguments), b = BXN_DEN, bi = BIDX[b.id];
  for (let y = b.y; y < b.y + b.h; y++) for (let x = b.x; x < b.x + b.w; x++) { const k = K(x, y); ZN[k] = bi; BIN[k] = bi; ROAD[k] = 0; GR[k] = b.floor; delete OVAR[k]; OB[k] = x === b.x || y === b.y || x === b.x + b.w - 1 || y === b.y + b.h - 1 ? b.wall : 0; }
  for (const [x, y, d] of b.doors) { OB[K(x, y)] = O.DOOR; DOORS[K(x, y)] = Object.assign({ b: bi }, d); }
  for (const [x, y] of b.wins) OB[K(x, y)] = O.WIN_S;
  OB[K(71, 38)] = O.BXN_LAMP; OB[K(67, 44)] = O.BXN_LAMP; OB[K(72, 44)] = O.BXN_LAMP;
  OB[K(68, 44)] = O.BXN_BAN; BXN_SIGN = '「紅燈賭坊」\n番攤、骰寶、火輪匣。\n酉時（18:00）開，寅時（04:00）收。\n有朱雀軍的牌照。孩子不進。';
  return r;
}; }
// 燈：各圖 build 最後才照物件算 LIGHTS；場子的東西是蓋完才擺的，補上
const bxnLights = () => { for (let k = 0; k < MW * MH; k++) { const o = OB[k]; if ((o === O.BXN_LAMP || o === O.BXN_FIRE) && !LIGHTS.some(l => l.x === k % MW && l.y === ((k / MW) | 0))) LIGHTS.push({ x: k % MW, y: (k / MW) | 0, r: ODEF[o].l, o }); } };
MAPS.zhennan.marks.push(['賭坊', 69, 40]);

const BXN_DEN_H = [18, 28];   // 跟夜市一樣：18 點開、隔天 4 點收
const bxnLook = (o) => Object.assign({ head: 'short', hair: '#2a2420', skin: 1, body: 'tunic', pants: '#2a2622' }, o);
// 火輪匣：搖錢匣換名字、換赤銅的櫃（畫面用 0 號櫃色），規則同一套
boxiGame('hlslot', Object.assign({}, BX.G.slot, {
  n: '火輪匣', rule: ['一拉 1 兩，三個輪一個一個停：三帝江、三旋龜、三當康、三文鰩照左邊的賠率，雜三獸退本，有空齒就沒了。', '三飛車開這一台的累積獎（每拉加一點）。鎮南的匣子赤銅打的，規矩跟鬼市的搖錢匣一樣。', '純看運氣：玩久了莊家贏一成多。'],
  draw(g, W, H, now, A) { bxDrawSlot(g, W, H, now, Object.assign({}, A, { v: 0, cop: 1 })); ctext(g, '鎮南・火輪匣', 760, 270, { al: 'center', b: 1, sz: 15, c: '#f2a030' }); }
}));
boxiSite('zn_den_slot', { n: '紅燈賭坊', map: 'zhennan', at: [[67, 38], [68, 38]], games: ['hlslot'], hours: BXN_DEN_H, cap: 0, big: 80, put: [[67, 38, O.BXN_SLOT, 0], [68, 38, O.BXN_SLOT, 1]],
  npc: { id: 'zn_bxslot', n: '看匣子的小甄', role: '紅燈賭坊・火輪匣', look: bxnLook({ head: 'twin', cloth: '#c8402e', fem: 1 }), pos: [69, 38], fx: 0, lines: ['「一拉一兩，拉桿往下扳到底。」', '「三飛車開累積獎，上個月開過一回。」', '「卡住了？拍一下左邊，別拍右邊。」'] } });
boxiSite('zn_den_sb', { n: '紅燈賭坊', map: 'zhennan', at: [[67, 40]], games: ['sicbo'], hours: BXN_DEN_H, bet: [1, 20], cap: 120, big: 60, put: [[67, 40, O.BX_SBT], [68, 40, O.WIDE]],
  npc: { id: 'zn_bxsb', n: '搖盅的紅姑', role: '紅燈賭坊・骰寶桌', look: bxnLook({ head: 'bun', cloth: '#8a2a3a', trim: '#f2c050', body: 'dress', fem: 1 }), pos: [69, 40], fx: -1, lines: ['「買定離手——開！」', '「圍骰通殺，不服明天再來。」', '「朱雀的兵來了也是看看，這裡有牌照。」'] } });
boxiSite('zn_den_ft', { n: '紅燈賭坊', map: 'zhennan', at: [[67, 42]], games: ['fantan'], hours: BXN_DEN_H, bet: [1, 30], cap: 150, big: 60, put: [[67, 42, O.BXN_FT], [68, 42, O.WIDE]],
  npc: { id: 'zn_bxft', n: '撥錢的阿七', role: '紅燈賭坊・番攤桌', look: bxnLook({ head: 'band', cloth: '#3a2a22', hand: 'pipe' }), pos: [69, 42], fx: -1, lines: ['「一把銅錢，四個四個撥，剩幾個你說了算——押了才算。」', '「我撥了二十年，手上沒有一個錢多過。」', '「押單雙最穩，押番最肥。」'] } });
for (const s of ['zn_den_slot', 'zn_den_sb', 'zn_den_ft']) BX.S[s].lic = true;
Object.assign(ODEF[O.BXN_SLOT], { use: boxiUse, hint: boxiHint }); Object.assign(ODEF[O.BXN_FT], { use: boxiUse, hint: boxiHint });
ODEF[O.BXN_LAMP].hint = () => null;
let BXN_SIGN = '';
Object.assign(ODEF[O.BXN_BAN], { use() { UI.info('紅燈賭坊', BXN_SIGN); }, hint() { return { how: '撞上去', act: '看幌子', t: '', st: '紅燈賭坊・入夜才開', off: false }; } });
// 巡街兵燕定遠半夜一點進賭坊轉一圈
if (DEF.zn_p2) { DEF.zn_p2.sched.push([1, 70, 41, 2]); DEF.zn_p2.sched.sort((a, b) => a[0] - b[0]); DEF.zn_p2.lines = DEF.zn_p2.lines.concat(['賭坊有牌照。我進來看一眼就走。']); }

/* ================= 二、番攤 ================= */
const FT_MS = 3400, FT_RET = { f: 3.6, j: 1.8, o: 1.8 };   // 拿回幾倍（含本）＝公平賠率×0.9
const bxnFtName = (p) => p[0] === 'f' ? `${'一二三四'[p[1] - 1]}番` : p[0] === 'j' ? `${'一二三四'[p[1] - 1]}${'一二三四'[p[2] - 1]}角` : p === 'odd' ? '單' : '雙';
const FT_PICKS = ['f1', 'f2', 'f3', 'f4', 'j12', 'j23', 'j34', 'j41', 'odd', 'even'];
// 押 pick 一兩、剩 m 個：拿回幾兩
function ftRet(m, pick) {
  if (pick[0] === 'f') return +pick[1] === m ? FT_RET.f : 0;
  if (pick[0] === 'j') return +pick[1] === m || +pick[2] === m ? FT_RET.j : 0;
  return (m % 2 === 1) === (pick === 'odd') ? FT_RET.o : 0;
}
boxiGame('fantan', {
  n: '番攤', luck: 1, mins: 10, bet: [1, 30], ms: FT_MS, cv: [880, 280],
  rule: ['莊家抓一把銅錢蓋在碗下，掀開四個四個撥，最後剩一、二、三或四個。', '押番（一門）中了 1 賠 2.6；押角（相鄰兩門）、押單雙 1 賠 0.8。', '賠率扣了一成：純看運氣，玩久了莊家贏一成。'],
  picks: () => FT_PICKS.map(id => ({ id, n: bxnFtName(id), ic: bxnFtIcon(id), tip: id[0] === 'f' ? '剩的數正好是這門：1 賠 2.6' : id[0] === 'j' ? '剩的數是這兩門之一：1 賠 0.8' : `剩${id === 'odd' ? '一或三' : '二或四'}：1 賠 0.8`, odds: id[0] === 'f' ? 2.6 : 0.8 })),
  play({ pick, bet }) {
    const n = bxFix() || 4 * (4 + Math.floor(rnd() * 7)) + 1 + Math.floor(rnd() * 4), m = (n - 1) % 4 + 1, ret = bxR2(ftRet(m, pick) * bet);
    return { ret, out: { n, m }, txt: `${n} 個銅錢，剩 ${m} 個；你押${bxnFtName(pick)}${ret ? '，中了' : '，沒中'}` };
  },
  draw: (g, W, H, now, A) => bxnDrawFantan(g, W, H, now, A)
});

/* ================= 三、鬥蟋蟀 ================= */
const CR_MS = 3200, CR_MAX = 6, CR_CUT = 0.9, CR_MINE = 1.9;
const CR_NAMES = ['青頭', '紅牙', '黃麻頭', '黑背', '白眉', '紫金翅', '蟹殼青', '鐵頭', '油葫蘆', '琵琶翅'];
const CR_COL = [['#4a6a3a', '#2a4a2a'], ['#6a3a22', '#8a2a1a'], ['#8a6a2a', '#6a4a1a'], ['#2a2420', '#1a1410'], ['#5a4a3a', '#d8d0c0'], ['#4a2a4a', '#c8902a'], ['#3a5a5a', '#2a3a3a'], ['#3a3a40', '#6a6a72'], ['#5a3a1a', '#3a2410'], ['#6a5030', '#4a3420']];
const crPow = (c) => c.ya + c.li + c.dan * 0.5;
const crP = (a, b) => 1 / (1 + Math.exp(-(crPow(a) - crPow(b)) / 2.5));   // a 咬贏 b 的機率
const crOdds = (p) => Math.max(1.05, Math.floor(CR_CUT / p * 20) / 20);   // 押中拿回幾倍
function crMake(r, lo) { const i = Math.floor(r() * CR_NAMES.length), v = () => lo + Math.floor(r() * (9 - lo)); return { n: CR_NAMES[i], ya: v(), li: v(), dan: v(), col: CR_COL[i][0], hd: CR_COL[i][1] }; }
// 鬥盆今天第幾場的兩隻（老賈與鎮上人的蟲，種子照存檔與日子）
function bxnBout(sid) { const k = bxSt(sid || 'zy_cric').n, r = rcRng(rcSeed(day() * 8 + Math.min(k, CR_MAX - 1), 9)); const a = crMake(r, 3), b = crMake(r, 3); if (b.n === a.n) b.n = '老' + b.n; return { a, b, k }; }
const bxnPickMine = (pick) => { if (!pick || pick[0] !== 'm') return null; const c = bxnS().cric[+pick.slice(1)]; return c ? Object.assign({ mine: 1 }, c) : null; };
const crTxt = (c) => `牙 ${c.ya}・力 ${c.li}・膽 ${c.dan}`;
boxiGame('cric', {
  n: '鬥蟋蟀', luck: 1, mins: 15, bet: [1, 20], ms: CR_MS, cv: [880, 280],
  rule: ['紅黑兩隻放進盆裡對咬，押哪隻贏；格子右下角是押中拿回幾倍，看牙、力、膽押。', '自己罐裡有蟋蟀可以下場對老賈的蟲：贏了拿回 1.9 倍、膽漲；輸了掉膽，膽掉光就不肯鬥。', '一天鬥六場。押別人的蟲純看運氣，莊家抽一成。'],
  picks({ s }) {
    const B = bxnBout(s.id), pa = crP(B.a, B.b), L = [{ id: 'red', n: `押紅・${B.a.n}`, ic: bxnCricIcon(`r${B.a.n}`, B.a.col, B.a.hd, '紅'), tip: `${crTxt(B.a)}\n押中拿回 ${crOdds(pa)} 倍`, odds: crOdds(pa) },
      { id: 'black', n: `押黑・${B.b.n}`, ic: bxnCricIcon(`b${B.b.n}`, B.b.col, B.b.hd, '黑'), tip: `${crTxt(B.b)}\n押中拿回 ${crOdds(1 - pa)} 倍`, odds: crOdds(1 - pa) }];
    bxnS().cric.forEach((c, i) => { if (c.dan) L.push({ id: 'm' + i, n: `你的${c.n}下場`, ic: bxnCricIcon(`m${c.n}`, c.col, c.hd, '你'), tip: `${crTxt(c)}\n對黑方${B.b.n}：贏了拿回 1.9 倍`, odds: CR_MINE }); });   // 膽掉光的不肯鬥，不列
    return L;
  },
  play({ s, pick, bet }) {
    const B = bxnBout(s.id), my = bxnPickMine(pick), L = my || B.a, p = crP(L, B.b), f = bxFix(), w = f === null ? (rnd() < p ? 0 : 1) : f;
    let ret, txt;
    if (my) {
      const c = bxnS().cric[+pick.slice(1)]; ret = w === 0 ? bxR2(bet * CR_MINE) : 0;
      if (w === 0) c.dan = Math.min(9, c.dan + 1); else c.dan = Math.max(0, c.dan - 2);
      txt = `你的${c.n}${w === 0 ? `咬贏了${B.b.n}，膽漲到 ${c.dan}` : `輸給${B.b.n}，膽掉到 ${c.dan}${c.dan ? '' : '，再也不肯鬥了'}`}`;
    } else { ret = (w === 0) === (pick === 'red') ? bxR2(bet * crOdds(pick === 'red' ? p : 1 - p)) : 0; txt = `${(w === 0 ? B.a : B.b).n}咬贏了；你押${pick === 'red' ? '紅' : '黑'}${ret ? '，中了' : '，沒中'}`; }
    return { ret, out: { b: B, mine: my, w }, txt };
  },
  draw: (g, W, H, now, A) => bxnDrawCric(g, W, H, now, A)
});
boxiSite('zy_cric', { n: '招搖鬥盆', map: 'zhaoyao', at: [[48, 43]], games: ['cric'], hours: [16, 22], bet: [1, 20], cap: 60, big: 40, put: [[48, 43, O.BXN_POT]],
  why: () => bxSt('zy_cric').n >= CR_MAX ? `今天 ${CR_MAX} 場都鬥完了，明天傍晚再來。` : '',
  npc: { id: 'zy_crman', n: '秋蟲老賈', role: '招搖鬥盆・賣蟋蟀罐', job: 'trader', shop: 'bxn_cric', look: bxnLook({ head: 'hat', hair: '#c8c0b0', body: 'robe', cloth: '#6a7a4a', hand: 'fan' }), pos: [49, 43], fx: -1,
    lines: ['「秋天晚上，路邊草裡聽見叫的，撞兩下就抓得到。要有罐子。」', '「牙看咬勁、力看推勁、膽看肯不肯上。三樣都要。」', '「輸多了的蟲，膽就沒了。別逼牠。」', '「入了冬，罐裡的就不叫了。」'] } });
Object.assign(ODEF[O.BXN_POT], { use: boxiUse, hint: boxiHint });
MAPS.zhaoyao.marks.push(['鬥蟋蟀', 48, 43]);
// 蟋蟀罐：秋蟲老賈的擔子
ITEMS.bxn_jar = { n: '蟋蟀罐', t: 'tool', v: 5, w: 0, ic: 'bxn_jar', desc: '青灰瓦罐、竹編的蓋，一罐養一隻蟋蟀。秋天夜裡在南山的草地上聽見蟲叫，撞上去抓。抓到的拿去招搖的鬥盆鬥。' };
SHOPS.bxn_cric = { n: '秋蟲老賈的擔子', stock: [['bxn_jar', 6, 5]] }; SHOP_CASH.bxn_cric = 30;

// 抓蟋蟀：秋天夜裡（19–5 點）南山四張圖路邊的草地，一晚五處
const CR_GRASS = { zhennan: ['ZN2_SLOPE', 'ZN2_RED'], zhaoyao: ['ZY_GRASS'], ganyuan: ['GY2_GRASS'], qingqiu: ['QK_MOSS', 'QK_LEAF'] }, CR_SPOTS = 5, CR_CATCH = 0.65;
const crTime = (t) => { const h = Math.floor(((t === undefined ? S.t : t) % 1440) / 60); return SHL_TIME.seasonOf(S.t) === 2 && (h >= 19 || h < 5); };
const crNight = () => Math.floor((S.t - 300) / 1440);   // 5 點前算前一晚
const CRSP = new Map();
function crSpots(m, n) {
  const key = m + ':' + n; if (CRSP.has(key)) return CRSP.get(key);
  const gs = CR_GRASS[m].map(x => G[x]), T = MAPS[m].town, L = [];
  const free = (x, y) => inb(x, y) && !OB[K(x, y)] && !ROAD[K(x, y)];
  for (let y = 2; y < MH - 2; y++) for (let x = 2; x < MW - 2; x++) {
    const k = K(x, y); if (OB[k] || ROAD[k] || ZN[k] >= 0 || !gs.includes(GR[k]) || (T && inR4(T.rect, x, y))) continue;
    if (!DIRS.every(([dx, dy]) => free(x + dx, y + dy))) continue;   // 四邊空著：不擋路
    let near = false; for (let dy = -2; dy <= 2 && !near; dy++) for (let dx = -2; dx <= 2; dx++) if (ROAD[K(x + dx, y + dy)]) { near = true; break; }
    if (near) L.push([h2(x, y, 7240 + n), k]);
  }
  const out = L.sort((a, b) => a[0] - b[0]).slice(0, CR_SPOTS).map(a => a[1]); CRSP.set(key, out); if (CRSP.size > 20) CRSP.delete(CRSP.keys().next().value); return out;
}
function crSync() {
  const m = mapId(), on = !!CR_GRASS[m] && crTime(), N = bxnS(), key = m + ':' + crNight(), got = N.got[key] || [];
  const want = on ? crSpots(m, crNight()).filter(k => !got.includes(k)) : [];
  for (let k = 0; k < MW * MH; k++) if (OB[k] === O.BXN_CRI && !want.includes(k)) OB[k] = 0;
  for (const k of want) if (!OB[k]) OB[k] = O.BXN_CRI;
  if (on && N.heard !== key) { N.heard = key; log('入夜了，路邊的草裡蟋蟀叫成一片。有幾處的草在抖。', 'sys'); }
  for (const k in N.got) if (+k.split(':')[1] < crNight() - 1) delete N.got[k];
}
let CR_ASK = null;
function crCatch(x, y) {
  const k = K(x, y), N = bxnS();
  if (N.cric.length >= countItem('bxn_jar')) return log(countItem('bxn_jar') ? '罐子都裝滿了。再買一個蟋蟀罐（招搖鎮鬥盆旁的秋蟲老賈）。' : '沒有空的蟋蟀罐，抓了也沒地方放。招搖鎮鬥盆旁的秋蟲老賈有賣。', 'bad');
  if (!(CR_ASK && CR_ASK.k === k && CR_ASK.t === S.t)) { CR_ASK = { k, t: S.t }; say([x, y], '再撞一下或按 F：抓蟋蟀・約 10 分', { info: 1 }); return; }
  CR_ASK = null; passTime(10, { safe: 1 });
  const key = mapId() + ':' + crNight(); (N.got[key] || (N.got[key] = [])).push(k); OB[k] = 0;
  const ok = typeof window.BXN_CATCH === 'boolean' ? window.BXN_CATCH : rnd() < CR_CATCH;
  if (!ok) { log('你撲了個空，蟋蟀一蹦鑽進草根，不叫了。', 'bad'); save(); return; }
  const c = crMake(rnd, 1); N.cric.push(c);
  log(`抓到一隻${c.n}，裝進罐裡（${crTxt(c)}）。拿去招搖鎮的鬥盆鬥。`, 'good'); save(); UI.refresh();
}
Object.assign(ODEF[O.BXN_CRI], { use: crCatch, hint() { const N = bxnS(), j = countItem('bxn_jar') > N.cric.length; return { how: '撞上去', act: '抓蟋蟀', t: '10 分', st: j ? '有空罐子' : '沒有空的蟋蟀罐', off: !j }; } });
// 入冬：罐裡的蟋蟀都死了
function crWinter() { const N = bxnS(); if (!N.cric.length || SHL_TIME.seasonOf(S.t) !== 3) return; const n = N.cric.length; N.cric = []; log(`天冷了，罐裡的 ${n} 隻蟋蟀都不叫了。明年秋天再抓。`, 'sys'); }

/* ================= 四、賭箭（甘淵箭場） ================= */
const AR_BET = 10, AR_WIN = 1.9, AR_ST = 1;   // 射中靶（有風）
const AR_OPP = [[10, 0.6], [6, 0.3], [3, 0.08], [0, 0.02]];   // 弟子一箭的分數與機率
const arOpp = () => bxFix() || [0, 1, 2].map(() => { let u = rnd(); for (const [p, q] of AR_OPP) { if ((u -= q) < 0) return p; } return 0; });
let BXN_AR = null;   // 這一局：{ bet, opp [三箭], t0 }
boxiGame('arch', { n: '賭箭', luck: 0, mins: 20, bet: [AR_BET, AR_BET], rule: [] });
boxiSite('gy_arch', { n: '甘淵箭場', map: 'ganyuan', at: [[58, 52]], games: ['arch'], hours: [8, 17], bet: [AR_BET, AR_BET], cap: 60, big: 0, put: [[58, 52, O.BXN_ARCH]],
  npc: { id: 'gy_arman', n: '射日宗弟子阿衡', role: '甘淵箭場・賭箭', job: 'drifter', temper: 'frank', look: bxnLook({ head: 'pony', hair: '#1e1a1e', body: 'leather', cloth: '#c8b890', hand: 'bow' }), pos: [59, 52], fx: -1,
    lines: ['「中靶三箭，比總分。押十兩，贏的拿十九兩。」', '「看風旗。風往哪吹，就往反邊瞄。」', '「師父說賭箭傷心。我說不賭手生。」'] } });
function arStart() {
  const w = boxiWhy('gy_arch', 'arch', AR_BET); if (w) return log(w, 'bad');
  P.gold = bxR2(P.gold - AR_BET); BXN_AR = { bet: AR_BET, opp: arOpp() };
  gy2Trial(AR_ST); GY2_TR.msg = `賭箭：阿衡先射三箭，${BXN_AR.opp.join('、')}，合計 ${BXN_AR.opp.reduce((a, b) => a + b, 0)} 分。你在中靶射三箭，總分高的贏（贏拿回 ${bxR2(AR_BET * AR_WIN)} 兩，平手退注）。`;
  log(`押了 ${AR_BET} 兩跟阿衡賭箭。`); renderPanel();
}
function arEnd(sum, quit) {
  const A = BXN_AR; if (!A) return; BXN_AR = null;
  const o = A.opp.reduce((a, b) => a + b, 0), ret = quit ? 0 : sum > o ? bxR2(A.bet * AR_WIN) : sum === o ? A.bet : 0;
  P.gold = bxR2(P.gold + ret); boxiRec('gy_arch', 'arch', A.bet, ret);
  const t = quit ? '你收了弓，這一局算輸，押的 10 兩歸阿衡。' : `賭箭：你 ${sum} 分，阿衡 ${o} 分——${ret > A.bet ? `你贏了，拿回 ${ret} 兩。` : ret ? '平手，押的退回來。' : `你輸了 ${A.bet} 兩。`}`;
  log(t, ret > A.bet ? 'good' : ret ? '' : 'bad'); if (!quit && GY2_TR) GY2_TR.msg = t + (GY2_TR.msg && !/^賭箭/.test(GY2_TR.msg) ? '\n' + GY2_TR.msg : ''); save(); UI.refresh();
}
{ const A0 = gy2Arrow; gy2Arrow = function () { const r = A0.apply(this, arguments); if (BXN_AR && GY2_TR && GY2_TR.done) arEnd(GY2_TR.hits.reduce((a, h) => a + h[0], 0)); return r; }; }
Object.assign(ODEF[O.BXN_ARCH], {
  use(x, y) { const w = boxiWhy('gy_arch', 'arch', AR_BET); if (w) return log(w, 'bad'); if (!(CR_ASK && CR_ASK.k === K(x, y) && CR_ASK.t === S.t)) { CR_ASK = { k: K(x, y), t: S.t }; say([x, y], `再撞一下或按 F：押 ${AR_BET} 兩跟阿衡賭三箭`, { info: 1 }); return; } CR_ASK = null; arStart(); },
  hint(k, x, y) { const h = boxiHint(k, x, y); return h && Object.assign(h, { act: '賭箭', t: `押 ${AR_BET} 兩・中靶三箭比總分` }); }
});

/* ================= 五、猜火色（炎州客店） ================= */
const FC_ODDS = { red: { p: 1 / 2, r: 1.8, txt: '1 賠 0.8' }, cyan: { p: 1 / 3, r: 2.7, txt: '1 賠 1.7' }, purple: { p: 1 / 6, r: 5.4, txt: '1 賠 4.4' } };
boxiGame('fire', {
  n: '猜火色', luck: 1, mins: 10, bet: [1, 20], ms: 2400, cv: [880, 280],
  rule: ['阿炭往火盆裡撒一撮礦粉，火會變色：赤火最常見（一半），青火三成，紫火最少（一成多）。', '押中赤火 1 賠 0.8、青火 1 賠 1.7、紫火 1 賠 4.4。', '純看運氣：玩久了莊家贏一成。'],
  picks: () => Object.keys(FC_ODDS).map(id => ({ id, n: `押${BXN_FC[id][0]}火`, ic: bxnFireIcon(id), tip: FC_ODDS[id].txt, odds: bxR2(FC_ODDS[id].r - 1) })),
  play({ pick, bet }) {
    let c = bxFix(); if (!c) { const u = rnd(); c = u < 0.5 ? 'red' : u < 5 / 6 ? 'cyan' : 'purple'; }
    const ret = c === pick ? bxR2(bet * FC_ODDS[pick].r) : 0;
    return { ret, out: { c }, txt: `${BXN_FC[c][0]}火；你押${BXN_FC[pick][0]}火${ret ? '，中了' : '，沒中'}` };
  },
  draw: (g, W, H, now, A) => bxnDrawFire(g, W, H, now, A)
});
boxiSite('yz_fire', { n: '石屋客店', map: 'yanzhou', at: [[37, 22]], games: ['fire'], hours: [18, 24], bet: [1, 20], cap: 100, big: 50, put: [[37, 22, O.BXN_FIRE]],
  npc: { id: 'yz_fcman', n: '撒灰的阿炭', role: '石屋客店・猜火色', job: 'drifter', look: bxnLook({ head: 'kerchief', hair: '#4a4a4a', skin: 2, body: 'apron', cloth: '#5a4a44' }), pos: [36, 22], fx: 1,
    lines: ['「礦場撿的粉，撒進去火就變。什麼色，我也不知道。」', '「紫火少見。見了紫火，今晚喝酒。」', '「臉上的灰？炎州人都這樣。」'] } });
Object.assign(ODEF[O.BXN_FIRE], { use: boxiUse, hint: boxiHint });
for (const m of ['zhennan', 'yanzhou']) { const b0 = MAPS[m].build; MAPS[m].build = function () { const r = b0.apply(this, arguments); bxnLights(); return r; }; }

/* ================= 每一步、說明頁 ================= */
{ const T0 = mapTick; mapTick = function (o) {
  T0(o); if (!S || !S.t) return;
  crSync(); crWinter();
  if (BXN_AR && !(PANEL && PANEL.gy2)) arEnd(0, 1);   // 射到一半收弓：算輸
  if (mapId() === 'zhaoyao' && S.shops && !S.shops.bxn_cric) { S.shops.bxn_cric = SHOPS.bxn_cric.stock.map(([i, n]) => ({ id: i, n })); shopCash('bxn_cric'); }
}; }
{ const HP0 = helpPages; helpPages = function () {
  const p = HP0(), pg = p.find(x => x[0] === '博戲'); if (pg) pg[1] += kv([
    ['鎮南賭坊', '鎮南城夜市街北邊的紅燈賭坊，18 點開、隔天 4 點收：兩台火輪匣（拉霸）、骰寶、番攤'],
    ['番攤', '一堆銅錢四個四個撥，押剩幾個：押番 1 賠 2.6、押角或單雙 1 賠 0.8'],
    ['鬥蟋蟀', '招搖鎮客店西邊的鬥盆，16–22 點、一天六場。秋天夜裡在南山路邊草裡聽見叫的撞兩下抓（要蟋蟀罐，鬥盆的秋蟲老賈賣）；自己的蟲可以下場，入冬就死'],
    ['賭箭', '甘淵箭場的彩頭桌，8–17 點：押 10 兩跟射日宗弟子比中靶三箭，贏拿回 19 兩'],
    ['猜火色', '炎州石屋客店的火盆，傍晚到半夜：押赤、青、紫哪個火色']]);
  return p;
}; }
