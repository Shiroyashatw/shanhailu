'use strict';
/* V2-JE 鎮上事件補齊：舊版 js/dyn_town.js 有做、第二版還沒有的九件，登記在 stir.js 的 STIR 表裡（同一套：臨時的人、擺設、頭上的按鈕、不管也會收場）。
 * 灰窯鎮的（稅卡加徵、窯稅之爭、巡邏衝突、搶獵場、擾祭）跟現有十四件一起由 stirDawn 擲；
 * 渡陰關與驛站的（渡陰的稅卡加徵、天星大集、偷魚的孩子）在官道圖的清晨由 stir2Dawn 擲；入冬囤糧、春耕缺人照日子開（兩張圖各自的那天清晨）。
 * 事件多帶的欄位：map（哪張圖，沒寫＝灰窯原）、town（哪個鎮，evtBusy 用）、je（本檔的）、over(ev) 到期時回結局（'neglect' 才算沒人管、扣好感，其餘照自己的寫法收場）。
 * 規則與數字照舊版 dyn_town.js（T4 :108-121、F1 :177-191、F2 :193-219、F4 :236-247／:542-555、F5 :249-272、M4 :351-360）、dyn_events.js（C6、C7）、child.js（偷魚的孩子）。
 * 測試裡（window.ACT_FAST）不自己生，除非 window.STIR2_RAND；window.STIR_OFF 一律不生。測試直接 stirStart(代號)。
 * 存檔：S.stir.x.je = { stock, spring, herbUp, fairS, fairP, ybStop, shStop, campT, day }（讀檔時沒有就補）。物件 750–756。 */

/* ---------- 物件 750–756 ---------- */
Object.assign(O, { JTAX: 750, JGRAIN: 751, JFSTALL: 752, JFURROW: 753, JCENSER: 754, JFISH: 755, JCAGE: 756 });
ODEF[O.JTAX] = { n: '稅卡桌', b: true, s: false, l: 0, t: '一張搬到門口的方桌，攤著稅冊，旁邊插著「加徵」的小旗。' };
ODEF[O.JGRAIN] = { n: '糧袋', b: true, s: false, l: 0, t: '收上來的糧，一袋一袋疊著，袋口縫著鎮衙的記號。' };
ODEF[O.JFSTALL] = { n: '大集的攤子', b: true, s: false, l: 0, t: '天星商會大集臨時搭的攤子，布篷底下擺滿了貨。' };
ODEF[O.JFURROW] = { n: '藥田', b: false, s: false, l: 0, t: '翻好的藥田，一畦一畦等著下苗。' };
ODEF[O.JCENSER] = { n: '倒了的香爐', b: false, s: false, l: 0, t: '廟門口的香爐被人推倒了，香灰撒了一地。' };
ODEF[O.JFISH] = { n: '魚攤', b: true, s: false, l: 0, t: '一塊木板上擺著幾條河魚，旁邊一只濕竹簍。' };
ODEF[O.JCAGE] = { n: '木籠', b: true, s: false, l: 0, t: '粗木條綁成的籠子，籠門用麻繩拴著。合獸門的人帶來裝活獸的。' };
function buildJeSprites() {
  const sh = (g, x, y, w) => R(g, 'rgba(20,16,30,.24)', x, y, w, 2);
  defObj(O.JTAX, 16, 22, 1, 2, (g, v, f) => {
    sh(g, 0, 19, 16); R(g, OUT, 0, 9, 16, 8); R(g, '#8a5c34', 1, 10, 14, 3); R(g, '#a87446', 1, 10, 14, 1); R(g, '#6b4424', 1, 13, 14, 3);
    R(g, OUT, 1, 16, 2, 4); R(g, OUT, 13, 16, 2, 4); R(g, '#6b4424', 1, 16, 1, 3); R(g, '#6b4424', 14, 16, 1, 3);
    R(g, '#efe6cf', 3, 9, 6, 3); R(g, '#3a3430', 4, 10, 4, 1); R(g, '#3a3430', 6, 9, 1, 3);   // 攤開的稅冊
    R(g, '#2a2622', 10, 10, 2, 1); R(g, '#c9a45a', 12, 9, 2, 2);   // 硯台、一串錢
    R(g, OUT, 14, 0, 1, 10); R(g, OUT, 8 + f, 1, 6, 5); R(g, '#b03a3a', 9 + f, 2, 5, 3); R(g, '#efe6cf', 10 + f, 3, 2, 1);   // 加徵小旗
  });
  defObj(O.JGRAIN, 16, 18, 2, 1, (g, v) => {
    sh(g, 0, 15, 16);
    const sack = (x, y, w, h) => { R(g, OUT, x, y, w, h); R(g, '#c9b28a', x + 1, y + 1, w - 2, h - 2); R(g, '#e0cca4', x + 1, y + 1, w - 2, 1); R(g, '#a89070', x + 1, y + h - 2, w - 2, 1); R(g, '#7a5a3a', x + (w >> 1), y, 1, 2); };
    sack(0, 8, 8, 8); sack(8, 8, 8, 8); if (v === 0) sack(4, 2, 8, 8); else { sack(1, 2, 7, 7); R(g, '#e6dfcf', 10, 12, 3, 2); }   // 撒出來的米
    R(g, '#b03a3a', 3, 11, 2, 2); R(g, '#b03a3a', 11, 11, 2, 2);
  });
  defObj(O.JFSTALL, 16, 28, 3, 1, (g, v) => {
    const C = [['#3f5a7a', '#e6dfcf'], ['#9a3a32', '#e8c86a'], ['#4a6a3a', '#e6dfcf']][v];
    sh(g, 0, 25, 16); R(g, OUT, 1, 6, 2, 19); R(g, OUT, 13, 6, 2, 19); R(g, '#8a5c34', 1, 7, 1, 17); R(g, '#8a5c34', 13, 7, 1, 17);
    R(g, OUT, 0, 2, 16, 7); for (let i = 0; i < 4; i++) R(g, i % 2 ? C[0][1] : C[0][0], 1 + i * 3.5 | 0, 3, 4, 5);   // 條紋布篷
    for (let i = 0; i < 8; i++) R(g, C[0][0], 1 + i * 2, 8, 1, 1);
    R(g, OUT, 0, 16, 16, 6); R(g, '#a87446', 1, 17, 14, 4); R(g, '#8a5c34', 1, 20, 14, 1);
    const goods = [['#c9b28a', '#e6dfcf', '#b03a3a'], ['#6a8a4a', '#c9a45a', '#8a6a9a'], ['#b5804f', '#e6dfcf', '#3f5a7a']][v];
    for (let i = 0; i < 4; i++) { R(g, OUT, 1 + i * 4, 13, 3, 4); R(g, goods[i % 3], 2 + i * 4, 14, 1, 2); R(g, goods[(i + 1) % 3], 2 + i * 4 + 1, 14, 1, 2); }
  });
  defObj(O.JFURROW, 16, 16, 2, 1, (g, v) => {
    for (const y of [3, 9]) { R(g, '#4a3628', 0, y, 16, 4); R(g, '#6a4e38', 0, y, 16, 1); R(g, '#382a20', 0, y + 3, 16, 1); }
    if (v) for (const y of [2, 8]) for (let x = 1; x < 16; x += 4) { R(g, '#4a8a3a', x, y, 1, 2); R(g, '#7ab85a', x + 1, y - 1, 1, 2); R(g, '#7ab85a', x - 1, y, 1, 1); }
    else { R(g, '#8a7a5a', 5, 13, 3, 1); R(g, '#8a7a5a', 11, 1, 2, 1); }   // 沒下苗：只有翻開的土塊
  });
  defObj(O.JCENSER, 16, 14, 1, 1, (g) => {
    R(g, '#8a8680', 1, 10, 13, 3); R(g, '#b0aca4', 3, 10, 8, 2); R(g, '#6a6660', 0, 12, 4, 1);   // 撒了一地的香灰
    R(g, OUT, 6, 3, 8, 7); R(g, '#8a6a3a', 7, 4, 6, 5); R(g, '#c9a45a', 7, 4, 6, 1); R(g, '#5a4428', 11, 5, 2, 4);   // 倒在地上的爐
    R(g, OUT, 3, 6, 3, 2); R(g, '#8a6a3a', 4, 6, 1, 1);   // 爐腳
    for (const [x, y] of [[2, 4], [5, 2], [13, 11]]) R(g, '#c94a3a', x, y, 3, 1);   // 斷掉的香
  });
  defObj(O.JFISH, 16, 18, 1, 2, (g, v, f) => {
    sh(g, 0, 15, 16); R(g, OUT, 0, 8, 16, 5); R(g, '#8a5c34', 1, 9, 14, 3); R(g, OUT, 1, 12, 2, 4); R(g, OUT, 13, 12, 2, 4);
    for (const [x, y, w] of [[2, 6, 5], [8, 7, 6], [3, 9, 6]]) { R(g, OUT, x - 1, y, w + 2, 3); R(g, '#a8b8c4', x, y, w, 2); R(g, '#e6eef2', x, y, w - 1, 1); R(g, '#a8b8c4', x + w, y - (f ? 0 : 1), 1, 3); R(g, '#222', x + 1, y, 1, 1); }
    R(g, OUT, 10, 12, 6, 5); R(g, '#b5904f', 11, 13, 4, 3); R(g, '#7a5a3a', 11, 14, 4, 1);   // 竹簍
  });
  defObj(O.JCAGE, 16, 18, 1, 1, (g) => {
    sh(g, 0, 15, 16); R(g, OUT, 0, 2, 16, 14); R(g, '#3a2e26', 1, 3, 14, 12);
    for (let x = 1; x < 16; x += 3) { R(g, '#8a5c34', x, 3, 2, 12); R(g, '#a87446', x, 3, 1, 12); }
    R(g, '#6b4424', 1, 3, 14, 2); R(g, '#6b4424', 1, 13, 14, 2); R(g, '#d9c8a0', 6, 7, 4, 2); R(g, '#d9c8a0', 7, 9, 1, 3);   // 麻繩結
  });
}

/* ---------- 人 ---------- */
const JE_LOOK = {
  tax: { head: 'hat', hair: '#2a2622', skin: 1, body: 'robe', cloth: '#3e4654', trim: '#b03a3a', hat: '#1a1a1e' },
  pay1: { head: 'short', hair: '#3a2a22', skin: 2, body: 'tunic', cloth: '#7a6a4a', pants: '#4a4038' },
  pay2: { head: 'bun', hair: '#4a3a2a', skin: 1, body: 'dress', cloth: '#8a6a5a' },
  acct: { head: 'hat', hair: '#3a3530', skin: 0, body: 'robe', cloth: '#5a5a6a', trim: '#d9b45a', hat: '#2a2733' },
  miner: { head: 'short', hair: '#2a2018', skin: 3, body: 'tunic', cloth: '#5a4a3a', pants: '#33302c', scarf: '#8a3a2a' },
  mhead: { head: 'beard', hair: '#2a2622', skin: 2, body: 'apron', cloth: '#4a3a2e', pants: '#2a2622' },
  capt: { head: 'helmet', hair: '#2a2622', skin: 1, body: 'armor', cloth: '#5a3a2a', pants: '#3a3430' },
  band: { head: 'short', hair: '#2a2018', skin: 3, body: 'tunic', cloth: '#6a5a40', pants: '#3a3028', trim: '#a8322a' },
  hunter: { head: 'hood', hair: '#4a3a2a', skin: 2, body: 'tunic', cloth: '#5a6a3a', pants: '#4a3a2a' },
  hes: { head: 'hood', hair: '#1a1410', skin: 1, body: 'robe', cloth: '#2a3a3a', trim: '#7a8a5a' },
  cult: { head: 'hood', hair: '#3a3028', skin: 1, body: 'robe', cloth: '#5a5048', trim: '#7a1a22' },
  keep: { head: 'bald', hair: '#2a2622', skin: 1, body: 'robe', cloth: '#7a5a3a', trim: '#d9b45a' },
  stew: { head: 'hat', hair: '#3a3028', skin: 1, body: 'robe', cloth: '#3f5a7a', trim: '#d9b45a', hat: '#2a2733' },
  buy1: { head: 'hat', hair: '#4a3a2a', skin: 3, body: 'tunic', cloth: '#7a6a4a', pants: '#4a4038', hat: '#a8885a' },
  buy2: { head: 'long', hair: '#2a2622', skin: 1, body: 'dress', cloth: '#6a7a8a' },
  porter: { head: 'bald', hair: '#2a2622', skin: 3, body: 'tunic', cloth: '#8a7a5a', pants: '#3a3430' },
  farmer: { head: 'hat', hair: '#d8d0c0', skin: 3, body: 'tunic', cloth: '#6a7458', pants: '#4a4438', hat: '#c9a45a' },
  fishm: { head: 'short', hair: '#3a2a22', skin: 2, body: 'apron', cloth: '#5a6a7a', pants: '#3a3430' },
  kid: { head: 'short', hair: '#2a2018', skin: 2, body: 'kid', cloth: '#7a6a5a', kid: 1 },
  mom: { head: 'bun', hair: '#4a4038', skin: 1, body: 'dress', cloth: '#5a4a3a', patch: 1 }
};
Object.assign(DEF, {
  je_tax: stDef('je_tax', '稅吏', '收加徵的', JE_LOOK.tax, ['一人多一成，排好！', '補欠餉，上頭的意思。', '下一個。'], { lvl: 4 }),
  je_pay1: stDef('je_pay1', '排隊的人', '繳稅的', JE_LOOK.pay1, ['又加一成？', '上個月才收過！', '這日子沒法過了。']),
  je_pay2: stDef('je_pay2', '排隊的人', '繳稅的', JE_LOOK.pay2, ['家裡就這點錢了……', '能不能緩幾天？']),
  je_acct: stDef('je_acct', '鎮衙帳房', '來收窯稅的', JE_LOOK.acct, ['帳上寫得清清楚楚，少了三成。', '私開礦坑，還敢瞞稅？']),
  je_miner: stDef('je_miner', '窯工', '窯幫的人', JE_LOOK.miner, ['礦都挖空了，拿什麼繳！', '鎮衙收得比礦出得還多！'], { lvl: 3, brave: 1 }),
  je_mhead: stDef('je_mhead', '窯幫領頭', '窯幫的人', JE_LOOK.mhead, ['要稅沒有，要命一條。', '弟兄們，別讓他們進窯！'], { lvl: 4, brave: 1 }),
  je_capt: stDef('je_capt', '巡檢', '帶巡邏的', JE_LOOK.capt, ['人手不夠啊。', '岔口那幫斷路的，今天非掃了不可。'], { lvl: 6, brave: 1 }),
  je_band: stDef('je_band', '斷路幫的人', '在岔口晃的', JE_LOOK.band, ['看什麼看？', '這條路誰說了算，等著瞧。'], { lvl: 4, brave: 1 }),
  je_hunter: stDef('je_hunter', '山獵盟的獵戶', '要清巢的', JE_LOOK.hunter, ['這窩東西不清，山道沒法走。', '讓開，別礙事。'], { lvl: 4, brave: 1 }),
  je_hes: stDef('je_hes', '合獸門的人', '要活捉的', JE_LOOK.hes, ['活的才值錢。', '這巢是我們先看上的。'], { lvl: 4 }),
  je_cultl: stDef('je_cultl', '鬼祟的人', '在廟外轉的', JE_LOOK.cult, ['……', '淵在叫。'], { lvl: 3 }),
  je_keep: stDef('je_keep', '守祭的香工', '十二神祭看壇的', JE_LOOK.keep, ['香爐昨晚又被推倒了。', '我一個人看不住整夜啊。', '啞伯睡了，我替他守著。'], { lvl: 3 }),
  je_stew: stDef('je_stew', '天星管事', '辦大集的', JE_LOOK.stew, ['大集五天，貨價九折！', '缺人押貨去灰窯，有工錢。'], { lvl: 3 }),
  je_buy1: stDef('je_buy1', '趕集的人', '趕集的', JE_LOOK.buy1, ['這價錢不錯。', '再便宜點？']),
  je_buy2: stDef('je_buy2', '趕集的人', '趕集的', JE_LOOK.buy2, ['給我包兩斤。', '難得大集。']),
  je_grain: stDef('je_grain', '收糧的書吏', '收糧的', JE_LOOK.acct, ['入冬前收糧，價錢好。', '一人一天最多收五件。'], { lvl: 3 }),
  je_porter: stDef('je_porter', '扛糧的', '腳夫', JE_LOOK.porter, ['借過借過！', '嘿——咻！']),
  je_farmer: stDef('je_farmer', '老藥農', '缺人手的', JE_LOOK.farmer, ['人都去哪兒了……', '這畦藥苗再不下土就晚了。', '一個人翻不完啊。']),
  je_fishm: stDef('je_fishm', '魚販', '被偷了魚的', JE_LOOK.fishm, ['小賊！把魚還來！', '別跑！'], { lvl: 3 }),
  je_kid: stDef('je_kid', '瘦小的孩子', '抱著魚的孩子', JE_LOOK.kid, ['……', '我、我沒有……'], { job: 'kid', pos: [10, 25], sched: [[0, 10, 25, 2]] }),
  je_mom: stDef('je_mom', '孩子的娘', '難民', JE_LOOK.mom, ['我家的娃呢？', '這孩子又跑哪去了……'], { pos: [10, 25], sched: [[0, 10, 25, 2]] })
});
FOE.je_cultist = Object.assign({}, FOE.bandit, { name: '拜裂教徒' });
FOE.je_seam = Object.assign({}, FOE.redboar, { name: '縫過的獸' });
FOE_SPR.je_cultist = Object.assign({}, FOE_SPR.bandit, JE_LOOK.cult);
FOE_SPR.je_seam = FOE_SPR.redboar;
THREAT.je_cultist = ['淵在叫！', '誰也別想守這壇！'];

/* ---------- 共用 ---------- */
// 舊版的數字（dyn_town.js、dyn_data.js、child_data.js）
const JE = {
  LEVY: { days: 5, pay: 40, tax: 1.2, P: -1, yday: 116, p: 0.3 },
  KILN: { p: [0.4, 0.6], audit: { h: 2, T: 30, yb: -3, stop: 5 }, hide: { caught: 0.3, yb: 2 }, med: 1, forced: { T: 20, P: -1 }, resist: { O: -1, camp: 1.5, days: 10 } },
  PATROL: { p: 0.15, crew: 3, foes: 3, tip: { O: -1, F: 25 }, win: { O: 1 }, lose: { O: -1, camp: 0.5, ruin: 0.3 }, go: 14 * 60, fight: 180 },
  DEN: { p: 0.2, held: 5, rep: 2, stop: 5 },
  RITE: { p: [0.15, 0.15, 0.1], from: 13, to: 16, h: 4, foeP: 0.5, crow: 1, O: -1, relic: 0.5 },
  FAIR: { p: 0.04, P: 40, buy: 0.9, sell: 1.1, h: 3, pay: 15, off: 5 },
  STOCK: { from: 26, foods: ['meat', 'ration', 'smoked', 'bread', 'yam'], mult: 1.3, perDay: 5, goal: 10, bread: 1.2, winter: 10, theft: 1.5, P: 1 },
  SPRING: { days: 10, h: 4, pay: 12, herb: 2, need: 2, mult: 1.15 },
  KID: { p: 0.05, pay: 2, mins: 30 }
};
const jeX = () => { const x = stS().x; if (!x.je) x.je = {}; const d = { stock: null, spring: null, herbUp: null, fairS: {}, fairP: 0, ybStop: 0, shStop: 0, campT: 0, day: {} }; for (const k in d) if (x.je[k] === undefined) x.je[k] = d[k]; return x.je; };
const jeAuto = () => !window.STIR_OFF && (!window.ACT_FAST || !!window.STIR2_RAND);
const jeTown = (id) => STIR[id].town || 'huiyao';
const jeBig = (id) => typeof evtBusy === 'function' && evtBusy(jeTown(id));
const jeShift = (k, n, town) => { if (typeof twShift === 'function') twShift(k, n, town || 'huiyao'); };
const jeAt = (ev) => stEv(ev.key) === ev;
const jeOf = (ev, def) => S.ents.filter(e => e.sev === ev.key && e.def === def && !e.dead);
const jeYS = () => TM.yearOf(S.t) + ':' + TM.seasonOf(S.t);
function jeSpawn(ev, def, x, y, o) { const e = stSpawn(ev, def, x, y, o); if (!e.to) e.to = STIR[ev.id].out || null; return e; }
function jeFoe(ev, type, x, y) { const m = spawnFoe(type, x, y); m.sev = ev.key; placeNear(m, x, y); m.hx = m.x; m.hy = m.y; alertFoe(m); return m; }
const jeNight = () => { const h = hour(); return h >= 19 || h < 5; };
const jeFoods = () => JE.STOCK.foods.filter(id => ITEMS[id] && countItem(id) > 0);

/* ---------- 九件事 ---------- */
// 稅卡加徵（灰窯在鎮衙門口、渡陰在關樓門口）：一年一次第 116 日；財庫欠餉或見底時每天三成
function jeLevy(id, town, map, bld, off, q, out) {
  return { n: '稅卡加徵', tier: 'm', src: town === 'huiyao' ? 'town' : 'town2', town, map, bld, days: JE.LEVY.days, je: 1, levy: 1, out,
    p() {
      if (!jeAuto()) return 0; const yr = TM.yearOf(S.t), J = jeX();
      if (TM.dayOfYear(S.t) === JE.LEVY.yday && J.day['levy:' + town] !== yr) return 1;
      const t = typeof twOf === 'function' && twOf(town); return t && (t.debt >= 1 || t.T < 3 * SHL_DATA.WORLD.UPKEEP[t.Gnom]) ? JE.LEVY.p : 0;
    },
    start(ev) {
      jeX().day['levy:' + town] = TM.yearOf(S.t);
      jeSpawn(ev, 'je_tax', off[0], off[1], { sr: 'stand' });
      q.forEach(([x, y], i) => jeSpawn(ev, i % 2 ? 'je_pay2' : 'je_pay1', x, y, { sr: 'queue' }));
      if (mapId() === map && townHere()) log(`${town === 'huiyao' ? '鎮衙' : '關樓'}門口擺出了稅卡，說是補欠餉，每人多收一成。`, 'bad');
    },
    want: () => [[off[0], off[1] + 1, O.JTAX]],
    btn(ev, e) {
      if (e.def !== 'je_tax') return [];
      const p = stTalk();
      return [{ ic: 'ui_talk', label: `說情 ${stPc(p)}`, extra: ev.d.pleaded ? '已經說過了' : '說服・成了加徵只收到後天', dis: !!ev.d.pleaded, fn: () => {
        ev.d.pleaded = 1; gainProf('shuo', 6, 20);
        if (roll(p)) { ev.until = Math.max(day(), Math.min(ev.until, ev.born + 1)); stWin(e, '「……行吧，看在街坊的面子上，加徵只收到後天。」', '說動了'); }
        else stLose(e, '「上頭的意思，我說了不算。」');
        endTurn(); } },
      { ic: 'ui_coin', label: `代繳 ${JE.LEVY.pay} 兩`, extra: '替街坊繳了，稅卡今天就撤', dis: P.gold < JE.LEVY.pay, fn: () => {
        P.gold -= JE.LEVY.pay; jeShift('T', JE.LEVY.pay, town); lawDeed('alms', true);
        for (const x of S.ents) if (x.sev === ev.key && x.def !== 'je_tax') UI.emote(x, '謝謝恩人！');
        stWin(e, `你替排隊的人繳了 ${JE.LEVY.pay} 兩。稅吏收起稅冊：「有人繳足了，撤！」`, '撤卡'); stEnd(ev, 'ok'); endTurn(); } }];
    },
    over() { log(`${town === 'huiyao' ? '灰窯鎮' : '渡陰關'}的加徵收滿了日子，稅卡撤了。`, 'sys'); return 'quiet'; },
    neglect() {},
    what: `${town === 'huiyao' ? '鎮衙' : '關樓'}門口擺了稅卡，每人多收一成，排隊的人怨聲載道。這幾天鎮上的稅收多兩成、市面冷一點。`, bad: '五天後自己撤；這段時間稅收 ×1.2、繁榮往下拉。',
    rumor: `${town === 'huiyao' ? '鎮衙' : '關樓'}又在加徵了，說是補欠餉。` };
}

const STIR2 = {
  levy: jeLevy('levy', 'huiyao', 'wild', 'hy_board', [87, 19], [[88, 21], [89, 21], [90, 21], [91, 22]], null),
  levyDy: jeLevy('levyDy', 'duyin', 'guandao', 'dy_tower', [15, 36], [[16, 38], [17, 38], [18, 38], [19, 38]], [36, 39]),

  // F1 窯稅之爭：每季第 1 日四成（加徵中六成）；鎮衙的帳房與窯幫在窯口對峙
  kiln: { n: '窯稅之爭', tier: 'm', src: 'fac', town: 'huiyao', bld: 'kiln', days: 5, je: 1,
    p: () => !jeAuto() || TM.dayOfSeason(S.t) !== 1 ? 0 : JE.KILN.p[stOn('levy') ? 1 : 0],
    start(ev) {
      jeSpawn(ev, 'je_acct', 84, 5, { sr: 'face', fx0: 1 }); jeSpawn(ev, 'stir_sol', 84, 6, { sr: 'face', fx0: 1, n: '差役' });
      jeSpawn(ev, 'je_mhead', 87, 5, { sr: 'face', fx0: -1 }); jeSpawn(ev, 'je_miner', 88, 6, { sr: 'face', fx0: -1 }); jeSpawn(ev, 'je_miner', 87, 7, { sr: 'face', fx0: -1 });
      if (onWild() && inTown(P.x, P.y)) log('窯口那頭吵起來了：鎮衙的帳房帶著差役來查窯稅，窯工們堵在窯前不讓進。', 'bad');
    },
    btn(ev, e) {
      const p = stTalk(), med = { ic: 'ui_talk', label: `調停 ${stPc(p)}`, extra: ev.d.med === day() ? '今天說不動了' : '說服・兩邊各退一步', dis: ev.d.med === day(), fn: () => {
        ev.d.med = day(); gainProf('shuo', 8, 25);
        if (roll(p)) { repAdd('yaobang', JE.KILN.med); stWin(e, '兩邊各退一步：窯稅延到下一季再收。', '調停'); stEnd(ev, 'ok'); }
        else stLose(e, '兩邊都不聽，吵得更兇了。');
        endTurn(); } };
      if (e.def === 'je_acct') return [{ ic: 'ore_fe', label: '幫鎮衙查私礦', extra: `去赤石廢礦 ${JE.KILN.audit.h} 小時・窯幫會翻臉`, fn: () => actRing(JE.KILN.audit.h * 60, '查私礦', () => {
        passTime(JE.KILN.audit.h * 60, {}); jeShift('T', JE.KILN.audit.T); repAdd('yaobang', JE.KILN.audit.yb); jeX().ybStop = day() + JE.KILN.audit.stop - 1;
        stWin(e, `你在赤石廢礦找到兩口私坑。鎮衙多收了 ${JE.KILN.audit.T} 兩稅；窯工們瞪著你，往後幾天窯幫沒有差事給你。`, '查到了');
        for (const x of S.ents) if (x.sev === ev.key && x.def !== 'je_acct') UI.emote(x, '呸！');
        stEnd(ev, 'ok'); }) }, med];
      if (e.def === 'je_mhead') return [{ ic: 'parcel', label: '替窯幫瞞報', cls: 'crime', extra: `改帳・${Math.round(JE.KILN.hide.caught * 100)}% 被查到（逃稅）`, fn: () => {
        const caught = roll(JE.KILN.hide.caught); repAdd('yaobang', JE.KILN.hide.yb);
        if (caught) { lawDeed('evade_tax', true); if (typeof addW === 'function') addW('evade_tax'); stLose(stNpc('hy_clerk') || e, '帳對不上，被鎮衙查到了。', '查到了'); }
        else stWin(e, '「帳做得乾淨，鎮衙看不出來。這情窯幫記下了。」', '瞞過了');
        stEnd(ev, 'quiet'); endTurn(); } }, med];
      return [];
    },
    over: () => (rnd() < 0.5 ? 'neglect' : (STIR.kiln.resist(), 'quiet')),
    neglect() { jeShift('T', JE.KILN.forced.T); shift('P', JE.KILN.forced.P); log('窯稅之爭拖了五天，鎮衙派兵強收了窯稅，窯工們罵著散了。', 'bad'); },
    resist() { shift('O', JE.KILN.resist.O); jeX().campT = day() + JE.KILN.resist.days - 1; log('窯幫抗稅到底，幾個窯工一氣之下跑去落草了。', 'bad'); },
    what: '鎮衙說窯幫私開礦坑、瞞了稅；窯幫說鎮衙收得比礦出得還多。兩邊在窯口對峙。', bad: '一半鎮衙強收（繁榮 −1），一半窯幫抗稅（秩序 −1，古窯一帶多生流寇營十天）。',
    rumor: '鎮衙跟窯幫為了窯稅在窯口吵起來了。' },

  // F2 斷路幫與巡邏衝突：資助巡邏中（實到駐軍多於編制）且斷路幫人手 ≥3，或剿匪單貼了三天沒人接：每天一成五
  patrol: { n: '斷路幫與巡邏衝突', tier: 'm', src: 'fac', town: 'huiyao', bld: 'fork', days: 2, je: 1,
    p() {
      if (!jeAuto() || typeof twOf !== 'function') return 0; const t = twOf('huiyao'), R = twS().reg;
      if (t.Geff > t.Gnom && R.crew >= JE.PATROL.crew) return JE.PATROL.p;
      for (const q of S.quests || []) if (q.kind === 'clear' && q.enemy === 'bandit' && q.status === 'open') { q.jeSeen = q.jeSeen || day(); if (day() - q.jeSeen >= 3) return JE.PATROL.p; }
      return 0;
    },
    start(ev) {
      ev.d.go = Math.max(S.t, Math.floor(S.t / 1440) * 1440 + JE.PATROL.go);
      jeSpawn(ev, 'je_capt', 83, 39, { sr: 'stand', side: 1 }); jeSpawn(ev, 'stir_sol', 82, 39, { sr: 'stand', side: 1 }); jeSpawn(ev, 'stir_sol', 84, 39, { sr: 'stand', side: 1 });
      [[86, 58], [87, 59], [88, 58]].forEach(([x, y]) => jeSpawn(ev, 'je_band', x, y, { sr: 'stand', side: 2, to: [92, 66] }));
    },
    tick(ev) {
      const side = (n) => S.ents.filter(e => e.sev === ev.key && e.side === n && !e.dead && e.k === 'npc');
      if (!ev.d.march && S.t >= ev.d.go) {
        ev.d.march = 1; side(1).forEach((e, i) => { e.sr = 'march'; e.mt = [[85, 57], [84, 57], [84, 58]][i]; });
        if (inTown(P.x, P.y)) log('巡邏隊出了南門，往岔口去了。', 'sys');
      }
      if (ev.d.march && !ev.d.clash && side(1).some(e => mdist(e, { x: 86, y: 58 }) <= 3)) {
        ev.d.clash = S.t; for (const e of side(1)) if (mdist(e, { x: e.mt[0], y: e.mt[1] }) > 1) placeNear(e, e.mt[0], e.mt[1]); for (const e of side(1).concat(side(2))) e.sr = 'brawl';
        if (mdist(P, { x: 85, y: 57 }) < 30) log('岔口那頭打起來了！巡邏跟斷路幫扭成一團。', 'bad');
      }
      if (ev.d.clash && !ev.d.help && S.t - ev.d.clash >= JE.PATROL.fight) stEnd(ev, STIR.patrol.over(ev));
    },
    btn(ev, e) {
      if (e.def === 'je_capt' && !ev.d.help) return [{ ic: 'a_attack', label: `助巡邏（劫匪 ×${JE.PATROL.foes}）`, extra: '跟巡邏一起掃岔口的斷路幫', fn: () => {
        ev.d.help = 1; ev.d.kill = 0; ev.d.go = Math.min(ev.d.go, S.t);
        for (const b of jeOf(ev, 'je_band')) { jeFoe(ev, 'bandit', b.x, b.y); b.gone = b.dead = 1; }
        say(e, '「好！跟上，岔口那三個！」'); log('斷路幫的人在岔口亮了刀。', 'bad'); endTurn(); } },
      { ic: 'ui_explore', label: '在旁邊看', extra: '不插手', dis: !!ev.d.watch, fn: () => { ev.d.watch = 1; say(e, '「不幫就站遠點。」'); log('你沒插手，讓他們自己打。', 'sys'); endTurn(); } }];
      if (e.def === 'je_band' && !ev.d.help && !ev.d.clash) return [{ ic: 'ui_rumor', label: '通風報信', cls: 'crime', extra: '把巡邏的路線賣給他們・輕惡', fn: () => {
        addKarma(-2); shift('O', JE.PATROL.tip.O); const t = twOf('huiyao'); t.F = Math.max(0, Math.round((t.F - JE.PATROL.tip.F) * 100) / 100);
        if (typeof evIn === 'function' && evIn() === 'qq' && typeof evMerit === 'function') evMerit(1, '通風報信');
        say(e, '「哦？官兵要來？……謝了，兄弟。」'); log('你把巡邏的路線賣給了斷路幫的眼線。他們吹了聲口哨，散進了林子。', 'crime');
        for (const x of S.ents) if (x.sev === ev.key) { x.sr = 'leave'; if (x.side === 1) x.to = [83, 39]; }
        stEnd(ev, 'quiet', 1); endTurn(); } }];
      return [];
    },
    kill(ev) { if (++ev.d.kill < JE.PATROL.foes) return; shift('O', JE.PATROL.win.O); stWin(jeOf(ev, 'je_capt')[0], '巡邏把斷路幫打散了。巡檢拍拍你的肩：「好身手。」', '打散'); stEnd(ev, 'ok'); },
    over(ev) {   // 舊版 patrolOutcome：勝率 0.5 + 0.15 ×（實到駐軍 − 1）
      const t = twOf('huiyao'), R = twS().reg, win = rnd() < 0.5 + 0.15 * (t.Geff - 1);
      if (win) { R.crew = Math.max(0, R.crew - 1); jeShift('B', -2); log('巡邏在岔口把斷路幫打跑了，斷路幫少了一個人手。', 'good'); for (const e of S.ents) if (e.sev === ev.key && e.side === 1) { e.sr = 'leave'; e.to = [83, 39]; } }
      else {
        shift('O', JE.PATROL.lose.O); log('巡邏在岔口吃了虧，帶著傷退回鎮上。', 'bad'); for (const e of S.ents) if (e.sev === ev.key && e.side === 2) e.sr = 'stand';
        if (typeof dynSpawn === 'function') { if (rnd() < JE.PATROL.lose.camp) dynSpawn('camp', { block: pick(['yj', 'gd']) }); if (rnd() < JE.PATROL.lose.ruin) dynSpawn('ruin', { block: pick(['yj', 'gd']), why: 'clash' }); }
      }
      ev.d.res = win ? 'win' : 'lose'; return 'quiet';
    },
    neglect() {},
    what: '鎮衙的巡邏要去野徑岔口掃斷路幫，人手不夠。下午兩點出南門，到了岔口就打起來。', bad: '照巡邏的勝算定輸贏；輸了秩序 −1，野徑或官道可能多一座流寇營。',
    rumor: '巡檢在找人手，說要去岔口掃斷路幫。' },

  // F4 合獸門搶獵場：獸徑或野徑有獸巢，且（秋天或巢在了三天以上）：每天兩成
  den: { n: '合獸門搶獵場', tier: 's', src: 'fac', town: 'huiyao', bld: 'den', days: 3, je: 1,
    site: () => (typeof dySites === 'function' ? dySites() : []).find(s => s.kind === 'den' && s.st === 'on' && !s.src && !s.held && (s.b === 'sj' || s.b === 'yj') && (TM.seasonOf(S.t) === 2 || day() - s.born >= 3)),
    p: () => (jeAuto() && STIR.den.site() ? JE.DEN.p : 0),
    start(ev) {
      const s = STIR.den.site(); if (!s) { ev.d.none = 1; return; }
      ev.d.site = s.id; s.known = Math.max(s.known || 0, 1); const L = dySlot(s); ev.d.at = [L.x, L.y];
      jeSpawn(ev, 'je_hunter', L.x - 3, L.y, { sr: 'face', fx0: 1 }); jeSpawn(ev, 'je_hunter', L.x - 3, L.y + 1, { sr: 'face', fx0: 1 });
      jeSpawn(ev, 'je_hes', L.x + 4, L.y, { sr: 'face', fx0: -1 }); jeSpawn(ev, 'je_hes', L.x + 4, L.y + 1, { sr: 'face', fx0: -1 });
      ev.d.cage = [L.x + 5, L.y - 1]; if (!passable(L.x + 5, L.y - 1)) ev.d.cage = null;
    },
    want: (ev) => (ev.d.cage ? [[ev.d.cage[0], ev.d.cage[1], O.JCAGE]] : []),
    tick(ev) { const s = ev.d.site && dySites().find(x => x.id === ev.d.site); if ((ev.d.none || !s || s.st !== 'on') && !ev.d.fight) stEnd(ev, 'quiet'); },
    btn(ev, e) {
      const s = dySites().find(x => x.id === ev.d.site); if (!s || ev.d.fight) return [];
      if (e.def === 'je_hunter') return [{ ic: 'a_attack', label: '助山獵盟（縫過的獸 ×2）', extra: '把巢清掉', fn: () => {
        ev.d.fight = 1; ev.d.kill = 0; for (let i = 0; i < 2; i++) jeFoe(ev, 'je_seam', ev.d.at[0] + i, ev.d.at[1] + 1);
        say(e, '「出來了！小心，那是縫過的！」'); log('巢裡衝出兩頭身上帶著粗線縫痕的大獸。', 'bad'); endTurn(); } }];
      if (e.def === 'je_hes') return [{ ic: 'parcel', label: '助合獸門活捉', cls: 'crime', extra: '1 小時・中惡・獵場歸合獸門', fn: () => actRing(60, '套活獸', () => {
        passTime(60, {}); lawDeed('sell_live', true); STIR.den.hold(s);
        for (const m of S.ents) if (m.site === s.id && m.k === 'mon' && !m.dead) m.gone = m.dead = 1;   // 巢裡的東西都套走了
        stWin(e, '「好手！」合獸門的人把巢裡的東西一隻隻套進籠子。獵場歸了他們。', '套走了'); stEnd(ev, 'quiet'); }) }];
      return [];
    },
    kill(ev) {
      if (++ev.d.kill < 2) return; const s = dySites().find(x => x.id === ev.d.site);
      repAdd('shanlie', JE.DEN.rep); if (s) { for (const m of S.ents) if (m.site === s.id && m.k === 'mon' && !m.dead) m.gone = m.dead = 1; if (typeof dyCleared === 'function') dyCleared(s); }
      stWin(jeOf(ev, 'je_hunter')[0], '縫過的獸倒下了。獵戶們衝進去把巢清了：「這份情山獵盟記著。」', '清巢'); stEnd(ev, 'ok');
    },
    hold(s) { s.held = 'hes'; s.until = Math.max(s.until, day() + JE.DEN.held - 1); jeX().shStop = day() + JE.DEN.stop - 1; },
    over(ev) { const s = dySites().find(x => x.id === ev.d.site); if (s && s.st === 'on') STIR.den.hold(s); log('合獸門把獸巢圍了起來，獵場歸了他們。山獵盟的人氣得幾天沒派差事。', 'bad'); return 'quiet'; },
    neglect() {},
    what: '山獵盟的獵戶和合獸門的人在獸巢外對峙：一邊要清巢，一邊要活捉。', bad: '獸巢歸合獸門，多留五天；山獵盟的差事少一張，五天。',
    rumor: '獸巢那邊，山獵盟跟合獸門的人槓上了。' },

  // F5 拜裂教擾祭：十二神祭設壇期間（各季 13–16 日）每天一成五；獸徑或沼邊有遺跡再加一成五；秋天再加一成
  rite: { n: '拜裂教擾祭', tier: 'm', src: 'fac', town: 'huiyao', bld: 'hy_shrine', days: 1, je: 1,
    p() {
      const dos = TM.dayOfSeason(S.t); if (!jeAuto() || dos < JE.RITE.from || dos > JE.RITE.to) return 0;
      const relic = typeof dySites === 'function' && dySites().some(s => s.kind === 'relic' && s.st !== 'gone' && (s.b === 'sj' || s.b === 'fz'));
      return JE.RITE.p[0] + (relic ? JE.RITE.p[1] : 0) + (TM.seasonOf(S.t) === 2 ? JE.RITE.p[2] : 0);
    },
    start(ev) { ev.until = day() + Math.max(0, JE.RITE.to - TM.dayOfSeason(S.t)); jeSpawn(ev, 'je_keep', 65, 29, { sr: 'stand' }); },
    want: () => [[64, 29, O.JCENSER]],
    tick(ev) {   // 夜裡廟外有兩個鬼祟的人轉；天亮就散
      const L = jeOf(ev, 'je_cultl'), night = isNight();
      if (night && !L.length && !ev.d.fight && ev.d.lurk !== nightKey()) { ev.d.lurk = nightKey(); [[61, 29], [62, 30]].forEach(([x, y]) => jeSpawn(ev, 'je_cultl', x, y, { sr: 'lurk', at: [61, 29], to: [58, 29] })); }
      if (!night && L.length) for (const e of L) e.sr = 'leave';
    },
    btn(ev, e) {
      if (e.def !== 'je_keep' || ev.d.fight) return [];
      const out = [];
      if (!(typeof cultIn === 'function' && cultIn())) out.push({ ic: 'w_spear', label: `守壇（夜裡 ${JE.RITE.h} 小時）`, extra: jeNight() ? `${Math.round(JE.RITE.foeP * 100)}% 遇上擾祭的人` : '天黑以後（19 點起）', dis: !jeNight(), fn: () => actRing(JE.RITE.h * 60, '守壇', () => {
        passTime(JE.RITE.h * 60, { safe: 1 });
        if (roll(JE.RITE.foeP)) { ev.d.fight = 1; ev.d.kill = 0; for (const c of jeOf(ev, 'je_cultl')) c.gone = c.dead = 1; for (const dx of [-1, 1]) jeFoe(ev, 'je_cultist', 66 + dx * 3, 29); log('黑地裡竄出兩個披紅布條的人，直撲廟門口的供桌！', 'bad'); }
        else STIR.rite.win(ev, '你守了半夜，擾祭的人沒敢靠近。');
      }) });
      out.push({ ic: 'ui_rumor', label: '報鴉衛', extra: `鴉衛聲望 +${JE.RITE.crow}`, fn: () => { repAdd('crow', JE.RITE.crow); stWin(e, '鴉衛的人來轉了一圈，那些人散了。', '散了'); stEnd(ev, 'ok'); endTurn(); } });
      return out;
    },
    kill(ev) { if (++ev.d.kill >= 2) STIR.rite.win(ev, '擾祭的人倒下了。'); },
    win(ev, t) { lawDeed('alms', true); stWin(jeOf(ev, 'je_keep')[0] || null, t + '祭場守住了，香工對你合掌一拜。', '守住'); stEnd(ev, 'ok'); },
    over: () => (rnd() < 0.5 ? 'neglect' : (log('擾祭的人沒再來，十二神祭平平安安過去了。', 'sys'), 'quiet')),
    neglect() { shift('O', JE.RITE.O); log('十二神祭的祭場夜裡被人砸了，香爐倒了一地。鎮上人心惶惶。', 'bad'); if (typeof dynSpawn === 'function' && rnd() < JE.RITE.relic) dynSpawn('relic', { block: pick(['sj', 'fz']) }); },
    what: '十二神祭前後，夜裡有人在窯神廟外頭轉，香爐被推倒過一次。守祭的香工說是拜裂教的人。', bad: '一半被擾成：秩序 −1，獸徑或沼邊可能冒出遺跡。',
    rumor: '窯神廟的香爐被人推倒了，聽說是拜裂教的人幹的。' },

  // M4 天星大集（驛站）：灰窯繁榮 ≥40、這一季還沒辦過：每天 4%
  fair: { n: '天星大集', tier: 'm', src: 'town2', town: 'yizhan', map: 'guandao', bld: 'yz', days: 5, je: 1, out: [86, 39],
    p: () => (jeAuto() && typeof twOf === 'function' && twOf('huiyao').P >= JE.FAIR.P && !jeX().fairS[jeYS()] ? JE.FAIR.p : 0),
    start(ev) {
      jeX().fairS[jeYS()] = 1; ev.d.runs = 0;
      jeSpawn(ev, 'je_stew', 72, 45, { sr: 'stand' });
      [[65, 46, 'je_buy1'], [69, 44, 'je_buy2'], [76, 47, 'je_buy1'], [80, 44, 'je_buy2']].forEach(([x, y, d]) => jeSpawn(ev, d, x, y, { sr: 'shop', at: [x, y] }));
      if (mapId() === 'guandao') log('天星商會在驛站辦大集，攤子沿著官道擺開了。', 'good');
    },
    want: () => [[64, 45, O.JFSTALL, 0], [66, 45, O.JFSTALL, 1], [68, 45, O.JFSTALL, 2], [77, 46, O.JFSTALL, 1], [79, 46, O.JFSTALL, 0]],
    btn(ev, e) {
      if (e.def !== 'je_stew') return [];
      return [{ ic: 'bag', label: `押貨送灰窯・${JE.FAIR.pay} 兩`, extra: `${JE.FAIR.h} 小時・一天一趟（押過 ${ev.d.runs} 趟）`, dis: ev.d.run === day(), fn: () => actRing(JE.FAIR.h * 60, '押貨', () => {
        passTime(JE.FAIR.h * 60, {}); ev.d.run = day(); ev.d.runs++; P.gold += JE.FAIR.pay; favorAdd(1, 'stir');
        stWin(e, `貨平安送到灰窯。管事點過數，付了你 ${JE.FAIR.pay} 兩。`, '+' + JE.FAIR.pay + ' 兩'); }) }];
    },
    over(ev) { if (ev.d.runs) { jeX().fairP = day() + JE.FAIR.off - 1; log('天星大集散了。貨一車車送進灰窯，鎮上這幾天熱鬧了些。', 'good'); } else log('天星大集散了，攤子收了。', 'sys'); return 'quiet'; },
    neglect() {},
    what: '天星商會在驛站辦大集，五天內騾車的貨九折、收購加一成。管事在找人押貨送灰窯。', bad: '沒什麼壞處；有人押貨的話，灰窯之後五天繁榮往上拉。',
    rumor: '驛站在辦天星大集，貨便宜、收得也高。' },

  // C6 入冬囤糧（兩鎮）：秋第 26–30 日；鎮衙（渡陰在募兵處）收糧 ×1.3，每天每鎮最多五件
  stock: null, stockDy: null,
  // C7 春耕缺人：春第 1–10 日；青霧藥林的藥田缺人手
  spring: { n: '春耕缺人', tier: 's', src: 'cal', town: 'huiyao', bld: 'field', days: JE.SPRING.days, je: 1,
    cal: () => TM.seasonOf(S.t) === 0 && TM.dayOfSeason(S.t) <= JE.SPRING.days,
    calUntil: () => day() + JE.SPRING.days - TM.dayOfSeason(S.t),
    start() { const J = jeX(), y = TM.yearOf(S.t); if (!J.spring || J.spring.y !== y) J.spring = { y, n: 0, last: 0 }; },
    want() { const n = jeX().spring ? jeX().spring.n : 0, out = []; for (let x = 24; x <= 30; x++) for (const y of [64, 65]) out.push([x, y, O.JFURROW, x - 24 < n * 3 ? 1 : 0]); return out; },
    tick(ev) { if (!jeOf(ev, 'je_farmer').length) jeSpawn(ev, 'je_farmer', 31, 65, { sr: 'stand', to: [31, 60] }); },
    btn(ev, e) {
      if (e.def !== 'je_farmer') return []; const sp = jeX().spring;
      return [{ ic: 'herb_zx', label: `幫藥田・${JE.SPRING.pay} 兩`, extra: sp.last === day() ? '今天已經幫過了' : `${JE.SPRING.h} 小時・另給止血草 ×${JE.SPRING.herb}`, dis: sp.last === day(), fn: () => actRing(JE.SPRING.h * 60, '幫藥田', () => {
        passTime(JE.SPRING.h * 60, {}); sp.last = day(); sp.n++; P.gold += JE.SPRING.pay; addItem('herb_zx', JE.SPRING.herb); lawDeed('alms', true);
        stWin(e, `你在藥田忙了一個上午。老藥農塞給你 ${JE.SPRING.pay} 兩和兩把止血草。`, '下苗了'); }) }];
    },
    over() {
      const sp = jeX().spring, n = sp ? sp.n : 0;
      if (n < JE.SPRING.need) { jeX().herbUp = { y: TM.yearOf(S.t) }; log('春耕的人手沒湊齊，藥林的藥苗下得晚。回春藥鋪的止血草要貴到開春過完。', 'bad'); }
      else log('藥林的藥田都下了苗。', 'good');
      return 'quiet';
    },
    neglect() {},
    what: '開春了，青霧藥林南邊的藥田缺人手，只剩一個老藥農在翻土。鎮衙貼了外勤：幫一天 12 兩。', bad: '十天裡幫不到兩次：回春藥鋪的止血草貴一成五，到春天結束。',
    rumor: '藥林那邊的藥田缺人，老藥農一個人翻不完。' },

  // 渡陰關「偷魚的孩子」：難民棚的草蓆睡滿四成以上（舊版難民棚 ≥ 75）時每天 5%；只活一天
  kid: { n: '偷魚的孩子', tier: 's', src: 'town2', town: 'duyin', map: 'guandao', bld: 'dy_market', days: 1, je: 1, out: [10, 25],
    p: () => (jeAuto() && S.renlu && S.renlu.ppl && S.renlu.ppl.filter(r => r.at === 'camp').length >= 4 ? JE.KID.p : 0),
    start(ev) {
      jeSpawn(ev, 'je_fishm', 33, 38, { sr: 'chase', to: [34, 38] }); jeSpawn(ev, 'je_kid', 28, 38, { sr: 'dodge', at: [27, 38] });
      if (mapId() === 'guandao') log('關市那頭有人喊：「抓小偷！」一個孩子抱著魚鑽進了人堆。', 'bad');
    },
    want: () => [[33, 37, O.JFISH]],
    btn(ev, e) {   // 孩子頭上的三個按鈕在 jeKidPanel（只放照顧類）；魚販頭上只有付錢
      if (e.def !== 'je_fishm') return [];
      return [{ ic: 'ui_coin', label: `替孩子付魚錢・${JE.KID.pay} 兩`, dis: P.gold < JE.KID.pay, fn: () => STIR.kid.pay(ev) }];
    },
    pay(ev) { P.gold -= JE.KID.pay; lawDeed('alms', true); const f = jeOf(ev, 'je_fishm')[0], k = jeOf(ev, 'je_kid')[0]; if (f) say(f, '「……算了算了，有人付就好。」'); if (k) UI.emote(k, '……謝謝。'); log('你替孩子付了魚錢。魚販嘟囔了兩句，回攤子去了。', 'good'); stEnd(ev, 'ok'); endTurn(); },
    over() { log('天黑了，魚販罵罵咧咧地收了攤。那孩子早不知躲哪兒去了。', 'sys'); return 'quiet'; },
    neglect() {},
    what: '關市的魚攤少了一條魚，一個瘦小的孩子抱著魚躲來躲去，魚販在後面追。', bad: '天黑魚販收攤，孩子自己溜走（沒有人會抓他）。',
    rumor: '關市有個孩子偷了魚，魚販追了半條街。' }
};
// C6 兩鎮各一件
function jeStock(id, town, map, at, grain, run, out) {
  return { n: '入冬囤糧', tier: 'm', src: 'cal', town, map, bld: 'stock:' + town, days: 5, je: 1, out,
    cal: () => TM.seasonOf(S.t) === 2 && TM.dayOfSeason(S.t) >= JE.STOCK.from,
    calUntil: () => day() + 30 - TM.dayOfSeason(S.t),
    start(ev) {
      const J = jeX(), y = TM.yearOf(S.t); if (!J.stock || J.stock.y !== y) J.stock = { y, got: { huiyao: 0, duyin: 0 }, day: {} };
      jeSpawn(ev, 'je_grain', at[0], at[1], { sr: 'stand' });
      run.forEach((leg, i) => jeSpawn(ev, 'je_porter', leg[i % 2][0], leg[i % 2][1], { sr: 'haul', legs: leg, leg: i % 2 }));
    },
    want: () => grain.map(([x, y], i) => [x, y, O.JGRAIN, i % 2]),
    btn(ev, e) {
      if (e.def !== 'je_grain') return [];
      const st = jeX().stock, key = town + '@' + day(), used = st.day[key] || 0, f = jeFoods(), have = Math.min(JE.STOCK.perDay - used, f.reduce((s, id) => s + countItem(id), 0));
      const price = (id) => (SHL_DATA.PRICES[town] && SHL_DATA.PRICES[town][id] || ITEMS[id].v) * JE.STOCK.mult * (typeof seasonMult === 'function' ? seasonMult(id) : 1);   // 整筆算完才取整，便宜的糧也拿得到加成
      return [{ ic: 'bread', label: have > 0 ? `交糧 ×${have}` : used >= JE.STOCK.perDay ? '今天收滿了' : '交糧（身上沒有糧）', extra: `收購價 ×${JE.STOCK.mult}・今天收了 ${used}/${JE.STOCK.perDay}・${town === 'huiyao' ? '灰窯' : '渡陰'}共收 ${st.got[town] || 0} 件`, dis: have <= 0, fn: () => {
        let n = 0, sv = 0; for (const id of f) while (n < have && countItem(id) > 0) { takeItems(id, 1); n++; sv += price(id); }
        sv = Math.round(sv); st.day[key] = used + n; st.got[town] = (st.got[town] || 0) + n; P.gold += sv;
        stWin(e, `書吏記下 ${n} 件糧，付了你 ${sv} 兩。`, '+' + sv + ' 兩'); endTurn(); } }];
    },
    over() { const st = jeX().stock, n = st ? st.got[town] || 0 : 0; log(`${town === 'huiyao' ? '灰窯鎮' : '渡陰關'}的收糧結束了，一共收了 ${n} 件。${n >= JE.STOCK.goal ? '這個冬天穩當些。' : ''}`, n >= JE.STOCK.goal ? 'good' : 'sys'); return 'quiet'; },
    neglect() {},
    what: `入冬前${town === 'huiyao' ? '鎮衙' : '募兵處'}收糧，價錢比平常好（×1.3），每天最多收五件。天星的乾餅這幾天貴兩成。`, bad: `收到十件的話，冬天頭十天${town === 'huiyao' ? '灰窯' : '渡陰'}的繁榮往上拉；灰窯沒收夠還可能鬧糧荒。`,
    rumor: `${town === 'huiyao' ? '鎮衙' : '募兵處'}在收糧，價錢給得好。` };
}
STIR2.stock = jeStock('stock', 'huiyao', 'wild', [82, 20], [[79, 20], [80, 20]], [[[83, 40], [82, 21]], [[82, 21], [83, 40]]], null);
STIR2.stockDy = jeStock('stockDy', 'duyin', 'guandao', [27, 49], [[24, 49], [25, 49]], [[[21, 52], [26, 50]], [[26, 50], [21, 52]]], [36, 39]);
Object.assign(STIR, STIR2);
const JE_CAL = ['stock', 'stockDy', 'spring'], JE_GD = ['levyDy', 'fair', 'kid'];

/* ---------- 生：官道圖的清晨（灰窯的由 stirDawn 擲；到期都先照 over 收） ---------- */
function jeExpire() {
  if (!S.stir) return;
  for (const ev of S.stir.ev.slice()) { const D = STIR[ev.id]; if (D.je && ev.until < day()) stirEnd(ev, D.over ? D.over(ev) : 'neglect'); }
}
function jeCanStart(id) {
  const D = STIR[id], x = stS(), B = busyOf();
  if ((x.cd[id] || 0) > day() || stOn(id) || x.ev.some(v => STIR[v.id].bld === D.bld)) return false;
  if (D.tier === 'm' && (B.filter(v => STIR[v.id].tier === 'm').length >= SC.mMax || jeBig(id))) return false;
  if (B.filter(v => (STIR[v.id].src === 'town' || STIR[v.id].src === 'town2') && jeTown(v.id) === jeTown(id)).length >= SC.perTown) return false;
  return true;
}
function stir2Dawn() {
  jeExpire(); if (!jeAuto()) return;
  const J = jeX(), d = day(), y = TM.yearOf(S.t);
  for (const id of JE_CAL) { const D = STIR[id]; if ((D.map || 'wild') === mapId() && D.cal() && !stOn(id) && J.day[D.bld] !== y) { J.day[D.bld] = y; stirStart(id, { until: D.calUntil() }); } }
  if (mapId() !== 'guandao') return;
  for (const id of JE_GD) { const t = jeTown(id); if (J.day['roll:' + t] === d) continue; if (jeCanStart(id) && roll(STIR[id].p() * (STIR[id].tier === 's' && jeBig(id) ? 0.5 : 1))) { J.day['roll:' + t] = d; stirStart(id); } }
}
{ const SD0 = stirDawn; stirDawn = function () { jeExpire(); SD0(); if (!window.STIR_OFF) stir2Dawn(); }; }   // 灰窯原：囤糧、春耕照日子開
{ const DW0 = dawn; dawn = function () { DW0(); if (outdoors() && !onWild()) stir2Dawn(); }; }   // 官道圖（與其他戶外圖）：到期照收，官道圖另外擲
// 大事件期間同鎮不起新的中事件、小事件機率減半（舊版 bigIn；現有十四件也照這條）
{ const CS0 = canStart; canStart = function (id) { const D = STIR[id]; if (D.tier === 'm' && D.src !== 'wx' && jeBig(id)) return false; return CS0(id); }; }
for (const id in STIR) { const D = STIR[id]; if (D.tier === 's' && D.p && D.src !== 'wx') { const p0 = D.p; D.p = () => p0() * (jeBig(id) ? 0.5 : 1); } }

/* ---------- 牽連到別的系統 ---------- */
// 城況日結：加徵中稅收 ×1.2、繁榮目標 −1；囤糧收滿十件的鎮冬天頭十天繁榮目標 +1；大集押過貨，灰窯五天繁榮目標 +1（舊版 offHooks：目標差 1 ≈ 當天 K_REG）
function jeOff(id) {
  const J = S.stir && S.stir.x && S.stir.x.je, o = { P: 0, tax: 1 };
  if (S.stir && S.stir.ev.some(v => STIR[v.id].levy && STIR[v.id].town === id)) { o.P += JE.LEVY.P; o.tax = JE.LEVY.tax; }
  if (!J) return o;
  const st = J.stock; if (st && st.y === TM.yearOf(S.t) && TM.seasonOf(S.t) === 3 && TM.dayOfSeason(S.t) <= JE.STOCK.winter && (st.got[id] || 0) >= JE.STOCK.goal) o.P += JE.STOCK.P;
  if (id === 'huiyao' && J.fairP >= day()) o.P += 1;
  return o;
}
if (typeof twTick === 'function') { const TT0 = twTick; twTick = function (d) {
  const W = twS(), C = SHL_DATA.WORLD, pre = {}; for (const id of ['huiyao', 'duyin']) pre[id] = { P: W[id].P, O: W[id].O };
  TT0(d);
  for (const id of ['huiyao', 'duyin']) {
    const t = W[id], o = jeOff(id);
    if (o.tax > 1) t.T = Math.round((t.T + (o.tax - 1) * C.K_TAX[id] * pre[id].P * (C.TAX_O0 + C.TAX_O1 * pre[id].O)) * 100) / 100;
    if (o.P) t.P = Math.round(clamp(t.P + C.K_REG * o.P, C.P_MIN, C.P_CAP) * 100) / 100;
  }
}; }
// 價錢：大集期間天星騾車九折、收購加一成；囤糧期間天星的乾餅 ×1.2；春耕沒幫夠，止血草 ×1.15 到春天結束
const jeStockOn = () => TM.seasonOf(S.t) === 2 && TM.dayOfSeason(S.t) >= JE.STOCK.from;
PRICE_MULTS.unshift((e, id) => {   // 放最前面：plague 測試把最後一個當成時疫的加價
  if (!S.stir) return 1; const sh = shopOf(e); let m = 1;
  if (sh === 'yz_peddler' && stOn('fair')) m *= JE.FAIR.buy;
  if (id === 'bread' && ['hy_market', 'dy_market', 'yz_peddler'].includes(sh) && jeStockOn()) m *= JE.STOCK.bread;
  const h = S.stir.x.je && S.stir.x.je.herbUp; if (h && id === 'herb_zx' && sh === 'hy_apoth' && h.y === TM.yearOf(S.t) && TM.seasonOf(S.t) === 0) m *= JE.SPRING.mult;
  return m;
});
SELL_MULTS.push((e) => (S.stir && shopOf(e) === 'yz_peddler' && stOn('fair') ? JE.FAIR.sell : 1));
// 囤糧期間灰窯繁榮 <40：失竊 ×1.5；灰窯收滿十件：這個冬天不鬧糧荒
{ const p0 = STIR.theft.p; STIR.theft.p = () => p0() * (jeStockOn() && typeof twOf === 'function' && twOf('huiyao').P < 40 ? JE.STOCK.theft : 1); }
{ const p0 = STIR.famine.p; STIR.famine.p = () => { const st = S.stir && S.stir.x.je && S.stir.x.je.stock; return st && st.y === TM.yearOf(S.t) && (st.got.huiyao || 0) >= JE.STOCK.goal ? 0 : p0(); }; }
// 窯幫抗稅：古窯一帶生流寇營 ×1.5 十天；查私礦後窯幫的差事停五天；獵場歸合獸門後山獵盟的差事少一張五天
if (typeof pCamp === 'function') { const pc0 = pCamp; pCamp = function (b) { const J = S.stir && S.stir.x.je; return pc0(b) * (b === 'yk' && J && J.campT >= day() ? JE.KILN.resist.camp : 1); }; }
if (typeof guildOffers === 'function') { const go0 = guildOffers; guildOffers = function (f) {
  const o = go0(f), J = S.stir && S.stir.x.je; if (!J) return o;
  if (f === 'yaobang' && J.ybStop >= day()) return [];
  if (f === 'shanlie' && J.shStop >= day()) return o.slice(0, Math.max(0, o.length - 1));
  return o;
}; }

/* ---------- 臨時的人怎麼動 ---------- */
{ const T0 = stirTurn; stirTurn = function (e) {
  if (!e.sev || (e.st === 'h' || (e.st === 'f' && e.sr !== 'thief'))) return T0(e);
  const ev = stEv(e.sev); if (!ev) return T0(e);
  switch (e.sr) {
    case 'queue': if (rnd() < .03) UI.emote(e, pick(DEF[e.def].lines)); if (e.x !== e.at[0] || e.y !== e.at[1]) stepTo(e, e.at[0], e.at[1]); return true;
    case 'face': e.fx = e.fx0 || e.fx; if (rnd() < .05) { UI.emote(e, pick(DEF[e.def].lines)); UI.bump(e, e.fx, 0); } if (e.x !== e.at[0] || e.y !== e.at[1]) stepTo(e, e.at[0], e.at[1]); return true;
    case 'march': { const g = { x: e.mt[0], y: e.mt[1] }; if (mdist(e, g) <= 0) return true; stepTo(e, g.x, g.y, 20000); const d = mdist(e, g); if (e._bd == null || d < e._bd) { e._bd = d; e._lw = 0; } else if (++e._lw > 20) { e._lw = 0; placeNear(e, g.x, g.y); } return true; }   // 被人擋住、二十步沒更近，就直接到
    case 'haul': { const g = e.legs[e.leg]; if (mdist(e, { x: g[0], y: g[1] }) <= 1) { e.leg = 1 - e.leg; if (!e.leg) UI.float(e.x, e.y, '放下', '#e0cca4'); } else stepTo(e, g[0], g[1], 20000); return true; }
    case 'shop': if (rnd() < .5) wander(e, e.at[0], e.at[1], 3); if (rnd() < .03) UI.emote(e, pick(DEF[e.def].lines)); return true;
    case 'lurk': if (rnd() < .3) wander(e, e.at[0], e.at[1], 2); return true;
    case 'dodge': {   // 孩子：魚販靠近就往旁邊躲，不會被抓到
      const f = jeOf(ev, 'je_fishm')[0]; if (!f || mdist(e, f) > 3) { if (rnd() < .2) wander(e, e.at[0], e.at[1], 4); return true; }
      let best = null, bd = mdist(e, f);
      for (const [dx, dy] of DIRS) { const nx = e.x + dx, ny = e.y + dy; if (!passable(nx, ny, e) || entAt(nx, ny) || (P.x === nx && P.y === ny) || Math.abs(nx - e.at[0]) + Math.abs(ny - e.at[1]) > 6) continue; const dd = Math.abs(nx - f.x) + Math.abs(ny - f.y) + rnd() * .5; if (dd > bd) { bd = dd; best = [nx, ny]; } }
      if (best) moveEnt(e, best[0], best[1]); return true;
    }
    case 'chase': {   // 魚販：追到兩格內就站著罵，喘口氣再追
      const k = jeOf(ev, 'je_kid')[0]; if (!k) { if (e.x !== e.at[0] || e.y !== e.at[1]) stepTo(e, e.at[0], e.at[1]); return true; }
      if (mdist(e, k) > 2 && rnd() < .6) stepTo(e, k.x, k.y); else if (rnd() < .1) UI.emote(e, pick(DEF[e.def].lines));
      return true;
    }
  }
  return T0(e);
}; }
// 孩子頭上只出照顧類的按鈕（child.js 只放 CHILD_CARE 登記過的；child.js 在本檔之後才載入，開面板時才登記）
Object.assign(HB, { je_klet: ['ui_talk', '放他走'], je_kpay: ['ui_coin', '替他付錢・' + JE.KID.pay + ' 兩'], je_kfind: ['ui_explore', '帶他去找大人'] });
function jeKidPanel(e) {
  const ev = stEv(e.sev); if (!ev) return; closePanel();
  if (typeof childCare === 'function') childCare('je_klet', 'je_kpay', 'je_kfind');
  headOpen({ kind: 'ent', e, line: '「……我、我娘兩天沒吃東西了。」', on: {
    je_klet() { const f = jeOf(ev, 'je_fishm')[0]; if (f) say(f, '「……哼，算我倒楣！」'); log('你讓孩子走了。他抱著魚一溜煙跑回難民棚。', 'sys'); e.sr = 'leave'; e.to = [10, 25]; stEnd(ev, 'quiet', 1); headClose(); endTurn(); },
    je_kpay() { if (P.gold < JE.KID.pay) return; STIR.kid.pay(ev); headClose(); },
    je_kfind() { actRing(JE.KID.mins, '帶孩子找大人', () => {
      const m = jeSpawn(ev, 'je_mom', 10, 26, { sr: 'stand' }); e.x = m.x + 1; e.y = m.y; placeNear(e, m.x + 1, m.y); P.x = m.x; P.y = m.y + 1; placeNear(P, m.x, m.y + 1);
      say(m, '「你這孩子！……多謝恩人。魚錢我們一定還。」'); log('你牽著孩子回到難民棚，找到了他娘。', 'good');
      const f = jeOf(ev, 'je_fishm')[0]; if (f) { f.sr = 'stand'; f.at = [33, 38]; }
      ev.d.mom = 1; for (const x of [e, m]) { x.sr = 'stand'; x.at = [x.x, x.y]; }
      passTime(JE.KID.mins, {}); stEnd(ev, 'ok', 1); }); }
  }, rows: () => [[{ act: 'je_klet', label: '放他走' }, { act: 'je_kpay', label: `替他付錢・${JE.KID.pay} 兩`, dis: P.gold < JE.KID.pay }, { act: 'je_kfind', label: '帶他去找大人', extra: '半小時，難民棚' }]] });
}
{ const I0 = UI.interact; UI.interact = (e) => { if (e && e.def === 'je_kid' && e.sev && stEv(e.sev)) return jeKidPanel(e); return I0(e); }; }

/* ---------- 擺設、光、畫在人身上的東西 ---------- */
{ const SY0 = stirSync; stirSync = function () {
  if (S && !OBJSPR[O.JTAX]) buildJeSprites();
  SY0();
  if (!S || !S.stir) return;
  for (let i = LIGHTS.length - 1; i >= 0; i--) if (LIGHTS[i].je) LIGHTS.splice(i, 1);
  if (isNight()) for (const e of S.ents) if (e.sev && !e.dead && (e.def === 'je_cultl' || (e.k === 'mon' && e.mon === 'je_cultist'))) LIGHTS.push({ x: e.x, y: e.y, r: 1.6, o: 0, je: 1 });   // 火把
}; }
{ const FX0 = stirFx; stirFx = function (now, x0, y0, x1, y1) {
  FX0(now, x0, y0, x1, y1);
  if (!S.stir || !S.stir.ev.length) return;
  for (const e of S.ents) {
    if (!e.sev || e.dead || e.x < x0 - 1 || e.x > x1 + 1 || e.y < y0 - 2 || e.y > y1 + 1) continue;
    const p = rpos(e, now), sx = Math.round(p[0] * 16 - camx), sy = Math.round(p[1] * 16 - camy);
    if (e.def === 'je_porter' && e.leg === 1) { R(vg, OUT, sx + 2, sy - 6, 12, 7); R(vg, '#c9b28a', sx + 3, sy - 5, 10, 5); R(vg, '#e0cca4', sx + 3, sy - 5, 10, 1); R(vg, '#b03a3a', sx + 7, sy - 4, 2, 2); }   // 肩上的糧袋
    if (e.def === 'je_kid' && e.sr !== 'leave') { R(vg, OUT, sx + 3, sy + 7, 10, 4); R(vg, '#a8b8c4', sx + 4, sy + 8, 8, 2); R(vg, '#e6eef2', sx + 4, sy + 8, 7, 1); R(vg, '#a8b8c4', sx + 12, sy + 7 + ((now / 200 | 0) % 2), 1, 3); }   // 懷裡的魚，尾巴一甩一甩
    if (e.def === 'je_hes') { R(vg, '#d9c8a0', sx + 12, sy + 6, 1, 8); R(vg, '#d9c8a0', sx + 11, sy + 13, 3, 1); }   // 套索
    if (e.def === 'je_farmer') { R(vg, OUT, sx + 12, sy + 2, 2, 12); R(vg, '#8a5c34', sx + 12, sy + 3, 1, 10); R(vg, OUT, sx + 10, sy + 13, 5, 2); R(vg, '#9aa0a8', sx + 10, sy + 13, 4, 1); }   // 鋤頭
    if (e.def === 'je_cultl' && isNight()) { const f = (now / 140 | 0) % 2; R(vg, OUT, sx + 13, sy + 1, 2, 9); R(vg, '#8a5c34', sx + 13, sy + 2, 1, 7); flame(vg, sx + 12, sy + 2, f, 0); }   // 火把
  }
}; }

/* ---------- 說明 ---------- */
{ const HP0 = helpPages; helpPages = function () {
  const p = HP0();
  p.push(['鎮上的事', kv([['怎麼看', '下方狀態牌「鎮上：……還有 N 天」；頭上有「！」的人撞上去，按鈕上寫著成數與要花的時間。不管的話，日子到了自己收場'],
    ['稅卡加徵', `灰窯鎮衙、渡陰關樓門口擺稅卡，排隊的人在罵。每年第 ${JE.LEVY.yday} 日一次，財庫欠餉或見底時也會加。找稅吏說情（成了只收到後天）或代繳 ${JE.LEVY.pay} 兩（當天撤卡）。加徵期間鎮上稅收 ×1.2、市面冷一點`],
    ['窯稅之爭', `每季第 1 日，鎮衙帳房帶差役在窯口跟窯工對峙。幫帳房查私礦（${JE.KILN.audit.h} 小時，窯幫翻臉、五天沒差事）、替窯幫瞞報（三成被查到，算逃稅）或調停。不管：一半強收、一半抗稅`],
    ['巡邏衝突', '巡檢在南門內找人手，下午兩點帶隊出南門，到岔口跟斷路幫打起來。助巡邏就跟三個劫匪真打；找斷路幫的人通風報信是輕惡。不管就照巡邏的勝算定輸贏'],
    ['搶獵場', '獸徑或野徑的獸巢外，山獵盟的獵戶跟合獸門的人對峙。助獵戶打兩頭「縫過的獸」清巢，或幫合獸門活捉（中惡）。不管獵場歸合獸門'],
    ['擾祭', '十二神祭前後（各季 13–16 日），夜裡窯神廟外有拜裂教的人在轉。找廟口守祭的香工守壇（天黑以後 4 小時，五成真的打起來）或報鴉衛。入了拜裂教的人不會被找去守壇'],
    ['天星大集', `驛站前多出一圈攤子，五天內天星騾車的貨九折、收購加一成。找管事押貨送灰窯（${JE.FAIR.h} 小時、${JE.FAIR.pay} 兩，一天一趟）`],
    ['入冬囤糧', `秋天第 ${JE.STOCK.from}–30 日，鎮衙（渡陰在募兵處）門口收糧，價錢 ×${JE.STOCK.mult}，每天最多五件；一個鎮收滿十件，冬天頭十天市面好一點`],
    ['春耕缺人', `開春頭十天，青霧藥林南邊的藥田只剩老藥農一個人。幫一次 ${JE.SPRING.h} 小時、${JE.SPRING.pay} 兩加止血草；十天裡沒人幫到兩次，止血草要貴到春天結束`],
    ['偷魚的孩子', '渡陰關市有孩子抱著魚躲魚販。只能放他走、替他付錢，或帶他回難民棚找大人；孩子不會挨打、也不會被抓'],
    ['大事件', '鎮上有大事（時疫之類）時，那個鎮不會再起新的中事件，小事件也少一半']])]);
  return p;
}; }
HELP_CAT['鎮上的事'] = 3;
