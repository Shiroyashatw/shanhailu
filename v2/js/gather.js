'use strict';
/* V2-M 採集：舊版每個採集點的「每日上限 N」，第二版是地圖上真的有 N 處，各採一次，天亮（06:00）補滿。
 * 規則照舊版 js/game.js 的 gather、gatherYield、gatherFat、spawnOn、nodeState（季節加減、雨後藥叢）、gatherWood 搬。
 * 季節與雨後的上限加減用「多開或少開幾處」：藥叢多擺兩處，每天依上限只顯示前幾處。 */
const AREA_ID = { 野徑岔口: 'chakou', 青霧藥林: 'qingwu', 赤石廢礦: 'chishi', 枯骨獸徑: 'kugu' };
// 產物照舊版 WILDS（藥叢、清心叢、礦脈）、EXPLORE（毒藤）與時令採集點 SPAWNS（when 照舊版資料；沒載入的兩檔照抄並註明）
// many：舊版 WILDS 的常駐藥叢，一次採 1–2 份，吃季節與雨後的上限加減；其餘條件點一次 1 份
const GN = {
  [O.GN_ZX]: { item: 'herb_zx', kind: 'herb', many: 1 }, [O.GN_QX]: { item: 'leaf_qx', kind: 'herb', many: 1 }, [O.GN_DU]: { item: 'vine_du', kind: 'herb', many: 1 },
  [O.GN_MUSH]: { item: 'mush_stone', kind: 'herb', sp: 'cs_mush' }, [O.GN_MINT]: { item: 'mint', kind: 'herb', sp: 'cs_mint' },
  [O.GN_CAI]: { item: 'ye_cai', kind: 'herb', when: { season: [0, 1, 2] } },          // 舊版 craft_cook.js 的 cs_yecai
  [O.GN_GINGER]: { item: 'ginger', kind: 'herb', sp: 'cs_ginger' }, [O.GN_CHE]: { item: 'che_qian', kind: 'herb', sp: 'cs_cheqian' },
  [O.GN_SHUANG]: { item: 'shuang_ling', kind: 'herb', sp: 'cs_shuangling' }, [O.GN_GURONG]: { item: 'gu_rong', kind: 'herb', sp: 'cs_gurong' },
  [O.GN_MAFEI]: { item: 'mafei', kind: 'herb', sp: 'cs_mafei' }, [O.GN_YEVINE]: { item: 'ye_vine', kind: 'herb', sp: 'cs_yevine' },
  [O.GN_WUYIN]: { item: 'wu_yin', kind: 'herb', skill: 'cai' },                         // 舊版 wild_data.js LOCS.qingwu.skill：採藥 50 才看得到
  [O.GN_SNAKE]: { item: 'snake_skin', kind: 'herb', sp: 'cs_snake' },
  [O.GN_SNOW]: { item: 'snow_water', kind: 'herb', when: { wx: ['snow', 'blizzard'] } }, // 舊版 craft_forge.js 的 cs_snowwater
  [O.GN_SNOWHERB]: { item: 'snow_herb', kind: 'herb', sp: 'cs_snow' },
  [O.GN_PACK]: { item: 'road_pack', kind: 'pick' },                                     // 舊版 wild_data.js LOCS.chakou 的「路邊」
  [O.GN_FE]: { item: 'ore_fe', kind: 'ore' }, [O.GN_CU]: { item: 'ore_cu', kind: 'ore' }, [O.GN_XS]: { item: 'ore_xs', kind: 'ore' }
};
for (const d of Object.values(GN)) if (d.sp) d.when = SHL_CRAFT_DATA.SPAWNS.find(s => s.id === d.sp).when;
// 各地點擺什麼、幾處（工項文件「四個地點」的表；數量 = 舊版每日上限）。赤銅另 2 處在支坑，支坑還沒做
let LAYOUT = {   // 換圖時換成那張圖的（maps.js）
  野徑岔口: [[O.GN_ZX, 2], [O.GN_PACK, 1], [O.GN_CAI, 2], [O.GN_CHE, 2], [O.GN_GINGER, 2], [O.GN_SNOW, 2]],
  青霧藥林: [[O.GN_ZX, 3], [O.GN_QX, 3], [O.GN_FE, 1], [O.GN_DU, 2], [O.GN_MUSH, 2], [O.GN_MINT, 2], [O.GN_YEVINE, 1], [O.GN_CAI, 2], [O.GN_SHUANG, 2], [O.GN_WUYIN, 1]],
  赤石廢礦: [[O.GN_FE, 3], [O.GN_CU, 2], [O.GN_XS, 1], [O.GN_ZX, 1], [O.GN_SNAKE, 1], [O.GN_SNOWHERB, 1]],
  枯骨獸徑: [[O.GN_QX, 2], [O.GN_MUSH, 2], [O.GN_MAFEI, 2], [O.GN_CAI, 2], [O.GN_GURONG, 2]],
  亂葬古窯: []   // 採集點這批不做
};
let NODE_REACH = null;   // 這張圖從入口走得到的格子（placeNodes 每次重蓋圖都重算；fish.js 用它擋掉走不到岸邊的魚影）
const NODE_AT = {};   // 格子 → { o, i 同地點同種第幾處, n 舊版上限, a 地點名, cliff 長在赤岩上 }

/* ---------- 擺放（buildWorld 呼叫）：散在地點範圍內、走得到、不擋路 ---------- */
function placeNodes(from) {   // from：從哪一格算走得到（沒給＝灰窯鎮南門）
  for (const k in NODE_AT) delete NODE_AT[k];
  const walk = (x, y) => inb(x, y) && GR[K(x, y)] !== G.WATER && GR[K(x, y)] !== G.DEEP && (!OB[K(x, y)] || !ODEF[OB[K(x, y)]].b || OB[K(x, y)] === O.DOOR);
  // 從南門走得到的格子（沒有人、門都當開著）
  const reach = new Uint8Array(MW * MH), q = [from ? K(from[0], from[1]) : K(GATE_X, TOWN[3] + 1)]; reach[q[0]] = 1;
  while (q.length) { const c = q.pop(), x = c % MW, y = (c / MW) | 0; for (const [dx, dy] of DIRS) { const nx = x + dx, ny = y + dy; if (walk(nx, ny) && !reach[K(nx, ny)]) { reach[K(nx, ny)] = 1; q.push(K(nx, ny)); } } }
  NODE_REACH = reach;
  // 獸跡、破棚周圍半徑 2 格不擺（beast.js 的 LAIRS；窩就在獸跡旁一格）
  const spawn = new Set(), keep = (x, y, r) => { for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) spawn.add(K(x + dx, y + dy)); };
  for (const dx of [-1, 0, 1]) spawn.add(K(STALL[0] + dx, STALL[1] - 1));   // 岔口黑攤的棚下（攤主站的地方）與往鋪蓋的路（stall.js）
  for (const l of LAIRS) { if (l.tr) keep(l.tr[0], l.tr[1], 2); if (l.shed) { keep(l.shed[0], l.shed[1], 2); keep(l.shed[0] + 1, l.shed[1], 2); } }
  const roadNear = (x, y) => DIRS.concat([[0, 0]]).some(([dx, dy]) => ROAD[K(x + dx, y + dy)]);
  // 地上：本格空、不在路上或路邊、不在野獸的窩；四周走得到的格子沿著外圈連成一段（擺上去不會把路截斷），而且至少一邊站得到人
  const RING = [[0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1]];
  const ground = (x, y, loose) => { const k = K(x, y); if (OB[k] || ZN[k] >= 0 || GR[k] === G.WATER || GR[k] === G.BRIDGE || wetGround(GR[k]) || GR[k] === G.BOARD || ROAD[k] || (!loose && roadNear(x, y)) || spawn.has(k) || !reach[k]) return false;
    const w = RING.map(([dx, dy]) => walk(x + dx, y + dy)); let runs = 0;
    for (let i = 0; i < 8; i++) if (w[i] && !w[(i + 7) % 8]) runs++;
    return w.some(v => !v) ? runs === 1 && w.some((v, i) => v && i % 2 === 0) : true; };
  // 赤岩上：北邊一格是走得到的空地（礦脈露在岩壁面上）
  const cliff = (x, y) => OB[K(x, y)] === O.CLIFF && !OB[K(x, y - 1)] && reach[K(x, y - 1)];
  for (const a of AREAS) {
    const nm = a[0], cells = [], placed = [];
    for (let y = a[2] - a[4] - 2; y <= a[2] + a[4] + 2; y++) for (let x = a[1] - a[3] - 2; x <= a[1] + a[3] + 2; x++) if (inb(x, y) && x > 1 && y > 1 && x < MW - 2 && y < MH - 2 && areaAt(x, y) === a) cells.push([x, y]);
    const mine = nm === '赤石廢礦';
    for (const [o, n] of LAYOUT[nm]) {
      const ore = GN[o].kind === 'ore', onCliff = ore && mine, cnt = Math.max(n + (GN[o].many ? 2 : 0), GN[o].fog || 0);   // 藥叢多擺兩處：春天、雨後各多開一處；起霧多開的照霧天的數擺
      // 礦脈靠近礦口排前面；其餘照雜湊打散
      const cand = cells.filter(([x, y]) => onCliff ? cliff(x, y) : ground(x, y, 1))
        .map(([x, y]) => [x, y, onCliff ? Math.hypot(x - 65.5, y - 70) + h2(x, y, o) * 6 : h2(x, y, o + 97) + (o === O.GN_PACK && !roadNear(x, y) ? 1 : 0)])   // 包袱擺路邊.sort((p, q2) => p[2] - q2[2]);
      // 先求散開、離路遠；擺不下再放寬（地方小的岔口才會用到貼著路邊）
      for (let i = 0, D = 12; i < cnt && D >= 2; D--) for (const [x, y] of cand) {
        if (i >= cnt) break;
        const sp = D === 2 ? 1 : Math.max(2, D >> 1), loose = D < 4;   // 最後一輪可以相鄰（外圈連通的檢查照樣擋住截路）
        if (!(onCliff ? cliff(x, y) : ground(x, y, loose)) || placed.some(([px, py]) => Math.abs(px - x) + Math.abs(py - y) < sp) || false) continue;
        const k = K(x, y); OB[k] = o; NODE_AT[k] = { o, i: i++, n, a: nm, cliff: onCliff }; placed.push([x, y]);
      }
    }
  }
}

/* ---------- 每天開哪幾處 ---------- */
const gday = () => Math.floor((S.t - 360) / 1440);   // 採集日：06:00 天亮換日
// 前一天下過雨：天候是種子與時刻的純函式，直接問昨天正午（不另存）；預覽強制天候時照舊版當作昨天也是那樣
function rainedYesterday() { return SHL_DATA.WX.RAIN_KINDS.includes(SHL_TIME.weatherAt((SHL_TIME.wdayOf(S.t) - 1) * 1440 + 720)); }
// 舊版 nodeState：藥叢上限 + 季節（SEASON.YIELD.herb 春 +1、冬 −1）+ 雨後隔日 +1（wxHerbMax 的 RAIN_HERB；熱旱、颶風沒搬）
function herbCap(n) { return Math.max(0, n + SHL_DATA.SEASON.REGION.default.YIELD.herb[SHL_TIME.seasonOf(S.t)] + (rainedYesterday() ? SHL_DATA.WX.RAIN_HERB : 0)); }
// 舊版 spawnOn：季、時段、天候、前一天下雨、每日機率（世界擲骰，同一天同一種點結果一樣）
function spawnOn(w, o) {
  const T = SHL_TIME;
  if (w.season && !w.season.includes(T.seasonOf(S.t))) return false;
  if (w.phase && !w.phase.includes(T.phaseOf(S.t))) return false;
  if (w.wx && !w.wx.includes(T.weatherHere(S.t))) return false;
  if (w.rainYesterday && !rainedYesterday()) return false;
  if (w.after && !(T.wxSince(w.after.kind, S.t) <= w.after.days || T.hash01(((S.seed || 0) + o * 7919 + 1) >>> 0, gday()) < (w.orChance || 0))) return false;   // 天象過後幾天內，或平常的小機率（霧蘭）
  if (w.chance !== undefined && !(T.hash01(((S.seed || 0) + o * 7919) >>> 0, gday()) < w.chance)) return false;
  return true;
}
function nodeShown(k) {
  const N = NODE_AT[k], d = GN[N.o];
  if (d.many) return N.i < herbCap(N.n);
  if (d.skill && profLv(d.skill) < SHL_DATA.WILD.N.skillLv) return false;
  if (d.fog) return N.i < (fogDay() ? d.fog : N.n);
  if (d.mist) return mistPhase() === d.mist;   // 血苔：紅霧潮過後才有（mist.js）   // 鬼面蕈：起霧的日子多幾處（舊版 SPAWNS 的 wxMax）
  return !d.when || spawnOn(d.when, N.o);
}
// 今天起霧了沒：霧只在清晨（SHL_TIME 05:00–10:00，大霧整日），看今天 07:00 的天候
const fogDay = () => /fog/.test(SHL_TIME.weatherHere(Math.floor(S.t / 1440) * 1440 + 420));
const nodeHidden = (k) => !!NODE_AT[k] && !nodeShown(k);   // 看不到的點當作空地（可以走過去）
const nodePicked = (k) => !!S.nodes && S.nodes[k] === gday();
/* 這一格現在採得到東西嗎（render.js 用來閃星、靠近描黃邊）：野外採集點、野莓與藥圃、古窯的礦脈與骨粉堆。
 * shortcut: 樹下撿柴、別人田裡的作物不標（太多、後者算偷），要標時在這裡加 */
function canGather(k) {
  const o = OB[k];
  if (NODE_AT[k]) return nodeShown(k) && !nodePicked(k);
  if (o === O.VEIN_FE || o === O.BONEDUST) return OVAR[k] !== 1;
  return (o === O.BERRY || ((o === O.HERB || o === O.MUSHROOM) && ZN[k] >= 0)) && !plantGone(k);
}
function nodeVar(k) { const N = NODE_AT[k]; return (GN[N.o].kind === 'ore' && !N.cliff ? 2 : 0) + (nodePicked(k) ? 1 : 0); }

/* ---------- 採集 ---------- */
// 舊版 gatherFat：採藥 4、挖礦 10，熟練每點 −0.4%；帶礦鎬挖礦 ×0.85（craft_forge.js FORGE_N.pickaxeFat）
function gatherFat(kind) { return kind === 'herb' ? 4 * (1 - profLv('cai') * 0.004) : 10 * (1 - profLv('kuang') * 0.004) * (countItem('pickaxe') > 0 ? 0.85 : 1) * guildFat(kind); }
// 採藥舊版 1 小時；第二版要真的走過去（鎮到青霧藥林單程近 4 小時，舊版 2 小時），試玩整天採藥只賺 16–22 兩，改半小時
const gatherHours = (kind) => kind === 'ore' ? 2 : kind === 'pick' ? SHL_DATA.WILD.N.pick.hours : 0.5;
// 撞採集點：不問，直接採（跑條，act.js）；採過了、有敵人就說為什麼
function gatherAt(k) {
  const N = NODE_AT[k], nm = ODEF[N.o].n, ore = GN[N.o].kind === 'ore';
  if (nodePicked(k)) return log(ore ? `${nm}已經挖過了，明天天亮再來。` : `這裡的${nm}已經被採走了，明天天亮再來。`);
  doGather(k);
}
// 附近有敵人做不了花時間的事：說是誰、在哪個方向（同 dangerNear：6 格內看得到的最近那一隻）。hint.js、fish.js、skin.js、camp.js、farm.js、dry.js 共用
function foeWhere() {
  let b = null; for (const e of S.ents) if (!e.dead && isHostile(e) && mdist(e, P) <= 6 && los(e.x, e.y, P.x, P.y) && (!b || mdist(e, P) < mdist(b, P))) b = e;
  return b ? `${eName(b)}在${COMPASS[(Math.round(Math.atan2(b.y - P.y, b.x - P.x) / (Math.PI / 4)) + 8) % 8]}邊 ${mdist(b, P)} 格` : '';
}
const needFoe = () => { const w = foeWhere(); return w ? w + '・先打退或走遠' : NEED_FOE; };
const foeLog = (what) => log(`${what}：${needFoe()}。`, 'bad');
function doGather(k, go) {
  const N = NODE_AT[k], d = GN[N.o], kind = d.kind;
  if (S.over || S.arrest || nodePicked(k) || !nodeShown(k)) return;
  if (dangerNear()) return foeLog('沒辦法專心採');
  const h = gatherHours(kind), fat = kind === 'pick' ? SHL_DATA.WILD.N.pick.fat : gatherFat(kind), m = gatherLeft(k, h * 60);
  if (!go) { actRing(m, (m < h * 60 ? '接著' : '') + (kind === 'ore' ? '挖礦' : kind === 'pick' ? '撿' : '採集'), () => doGather(k, 1)); if (ACT) ACT.node = [k, h * 60 - m, h * 60]; return; }
  const t0 = S.t;
  if (!passTime(m, { fat: fat / h })) { gatherKeep(k, h * 60 - m + S.t - t0); if (!S.over && !S.arrest) log(`你被打斷了：做了一半，進度留著，今天回來再撞就接著做（還要 ${gatherLeft(k, h * 60)} 分）。`, 'bad'); return; }
  if (S.nodeT) delete S.nodeT[k];
  (S.nodes || (S.nodes = {}))[k] = gday();
  if (kind === 'pick') { addItem(d.item, 1); log(SHL_DATA.WILD.STR.pickWhite, 'good'); return; }
  gatherYield(N.rich ? Object.assign({ rich: 1 }, d) : d);   // 傳聞放的富脈（npcs.js）
  gatherMishap(N.a, kind);
  UI.refresh();
}
// 跑條中停手（移動鍵、Esc、有危險靠近）已經過去的時間也記成進度：包 actCancel 在 skin.js（act.js 比這支晚載入）
// 被打斷的採集進度：S.nodeT = { 格: [採集日, 已做幾分] }，當天有效（天亮就不算了）
function gatherLeft(k, full) { const v = S.nodeT && S.nodeT[k]; return v && v[0] === gday() ? Math.max(2, full - v[1]) : full; }
function gatherKeep(k, done) { const T = S.nodeT || (S.nodeT = {}); for (const q in T) if (T[q][0] !== gday()) delete T[q]; if (done > 0) T[k] = [gday(), Math.round(done / 2) * 2]; }
// 採到的品級（舊版 gatherGrade、GATHER_GRADE）：良品＝2% ＋ 熟練（採藥或挖礦）× 0.3%，昨天下雨 ×2；稀有 0.4%；
// 材料的基本品級是下限，基本品級已是良品的只會往上到稀有（機率 ÷4）。也給剝皮的副產用（舊版 skinDrops 看採藥熟練）
function gatherGrade(id, sk) {
  const G = SHL_CRAFT_DATA.GATHER_GRADE, base = baseGrade(id), sp = G.special[id];
  const pBlue = (G.blue + profLv(sk) * G.perLv) * (rainedYesterday() ? G.rainMul : 1);
  const pRare = sp && SHL_TIME.wxSince && SHL_TIME.wxSince(sp.after, S.t) <= sp.days ? sp.rare : G.rare, u = rnd();   // 血苔：紅霧潮後 3 日稀有大增
  if (base === 'white') return u < pRare ? 'rare' : u < pRare + pBlue ? 'blue' : 'white';
  return base === 'blue' && u < pBlue / G.highDiv ? 'rare' : base;
}
// 舊版 gatherYield：份數、雙份、多挖一塊、靈覺、辨出毒藤、熟練、品級（一次採的整份同一級）
function gatherYield(d) {
  const herb = d.kind === 'herb', notes = [];
  let n = d.n || (herb && d.many ? ri(1, 2) : 1);   // d.n：固定份數（血苔兩份）
  if (herb && perk('cai', 50) && rnd() < 0.4) { n *= 2; notes.push('雙份'); }
  if (!herb && perk('kuang', 50) && rnd() < 0.35) { n += 1; notes.push('多挖一塊'); }
  if (rnd() < (attrVal('ling') - 10) * 0.02) { n += 1; notes.push('靈覺'); }
  if (d.rich) { n += 2; notes.push('富脈'); }
  if (rnd() < affixSum('gather') / 100) n += 1;   // 詞綴「採集收成」（affix.js）
  const q0 = gatherGrade(d.item, herb ? 'cai' : 'kuang'), q = d.rich && gIdx(q0) < gIdx('blue') ? 'blue' : q0;
  addItem(d.item, n, 0, q);
  if (herb && perk('cai', 25) && rnd() < 0.25) { addItem('vine_du', 1); notes.push('辨出毒藤 ×1'); }
  gainProf(herb ? 'cai' : 'kuang', herb ? 6 : 7, (SHL_DATA.ITEMS[d.item] || {}).dl);
  log((herb ? '採得' : '挖得') + itemName({ id: d.item, q }) + ' ×' + n + (notes.length ? '（' + notes.join('、') + '）' : '') + '。', 'good');
  return n;
}
// 舊版 gather 的偶發：青霧藥林採藥驚動毒蟲（季節倍率 SEASON.AMBUSH，採藥 75 不怕）、赤石廢礦挖礦落石（挖礦 25 傷害減半）
function gatherMishap(area, kind) {
  const W = SHL_DATA.WILDS[AREA_ID[area]], A = W && W.ambush;
  if (!A || A.on !== kind) return;
  const mul = A.enemy ? (SHL_DATA.SEASON.REGION.default.AMBUSH[A.enemy] || [1, 1, 1, 1])[SHL_TIME.seasonOf(S.t)] : 1;
  if (!(rnd() < A.p * mul * (A.enemy ? jiaoRisk() : 1)) || (A.enemy && perk('cai', 75))) return;   // 腳力 25 眼觀六路：驚動毒蟲 −20%
  if (A.enemy) {
    const sp = DIRS.map(([dx, dy]) => [P.x + dx, P.y + dy]).find(([x, y]) => passable(x, y) && !entAt(x, y));
    if (!sp) return;
    spawnFoe(A.enemy, sp[0], sp[1]); log('驚動了' + FOE[A.enemy].name + '！', 'bad'); UI.stopAuto(); return;
  }
  if (guildRockSafe()) return log('頂上落石，你早一步讓開了（窯頭）。');
  const dmg = Math.ceil(ri(5, 9) * (perk('kuang', 25) ? 0.5 : 1));
  P.hp -= dmg; UI.float(P.x, P.y, '-' + dmg, '#ff7a6b'); log('坑道落石，生命 −' + dmg + '。', 'bad');
  if (P.hp <= 0) playerDie('落石');
}

/* ---------- 撿柴（舊版 gatherWood）：1 小時、疲累 3、野營熟練 +4；數量照地點的柴多中少，雨雪天是濕柴 ---------- */
function gatherWood(x, y, go) {
  if (S.over || S.arrest) return;
  if (dangerNear()) return foeLog('沒辦法撿柴');
  if (!go) return actRing(SHL_DATA.CAMP.GATHER.h * 60, '撿柴', () => gatherWood(x, y, 1));
  const a = areaAt(x, y), W = Object.assign({}, a && SHL_DATA.WILDS[AREA_ID[a[0]]], a && a[5]), GW = SHL_DATA.CAMP.GATHER, rg = GW.yield[W.wood] || GW.yield['中'];
  if (!passTime(GW.h * 60, { fat: GW.fat / GW.h })) return;
  const n = ri(rg[0], rg[1]), wet = SHL_DATA.WX.PRECIP.includes(SHL_TIME.weatherHere(S.t));
  gainProf('ying', 4);
  if (n) addItem(wet ? 'wood_wet' : 'wood', n);
  if (n && W.wood === '多' && rnd() < SHL_CRAFT_DATA.FORGE_N.hardwoodP) { addItem('wood_hard', 1); log('撿到一截硬木。', 'good'); }   // 舊版：林地撿柴 15%
  log(n ? `撿了 ${n} 根${wet ? '濕柴' : '柴'}。${wet ? SHL_DATA.WX_STR.wetWood : ''}` : '附近找不到能燒的柴。', n ? '' : 'bad');
  UI.refresh();
}
