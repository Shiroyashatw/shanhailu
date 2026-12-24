'use strict';
/* V2-UF 海內・海外的兩座地城：千機試煉塔（奇肱國，千機總閣旁的銅塔）與廢料井（三身國，工坊廢料場的井）。
 * 千機試煉塔：固定五層、一層一間大房（手繪，HWX_TF）。每層先解機關、再打守關的機關；解得漂亮（步數少、沒觸發警報、試轉少、扳鏡少）
 *   守關的就弱一截（生命六成）或直接停擺（不出來）；解得難看多一隻。一層：推銅塊壓三塊機括；二層：照「齒→鳥→魚→弓」的順序踩地磚；
 *   三層：齒輪台（沿用 map_qigong.js 的 qgEval）把斷橋接上；四層：扳銅鏡把光折到受光座；五層：千機鎖（沒有血條——在它出手的空檔扳對四個扳手）。
 *   每旬（十天）重置；塔外銅榜記「誰幾步過了第幾層」，跟幾個有名字的匠人比。閣主或議事廳的左書記給委託（上一個上去的學徒還沒下來）。
 * 廢料井：照 dun_tomb.js 用 dun_gen 生成三層（中型 9×5、七天一輪）。「動靜」：跑、打、開箱都有聲音，滿了整層的東西一起醒；蓋布上走沒聲音、
 *   帶著裹布開箱小聲。拼起來的敵人：打散一隻，散件會爬去找別的拼成一團；幾個還會說話的（一句話、一個託付）；首領「第一個換的人」可以打，
 *   也可以叫他本來的名字、替他做最後一件事（兩種結局，樓主說的話不同）。老鍾要他歇著，匠首老鉤要他倒下。
 * 內容紅線：不寫手術細節、不寫拿人當材料的可玩內容；井底只寫換下來的東西與「靜」。
 * 存檔 S.hwx：tw 試煉塔這一旬 { c, f: { 層: 狀態 }, best }、key 拿到塔的鑰匙、badge 試過塔的人、appr 學徒下來了、well 廢料井 { s, c, n 動靜, end, name, ... }、wc 外村謝過幾次。
 * 測試鉤 window.HWX_FORCE = { grade, noise, enc, ... }。 */

const hwxS = () => { const d = { tw: null, well: null, key: 0, badge: 0, appr: 0, wc: 0, ev: {}, fx: {}, enc: {}, bout: null, mask: 0 }; if (!S.hwx) S.hwx = {}; for (const k in d) if (S.hwx[k] === undefined) S.hwx[k] = d[k]; return S.hwx; };
const hwxForce = (k) => window.HWX_FORCE && k in window.HWX_FORCE ? window.HWX_FORCE[k] : undefined;
const hwxHint = (act, st, off) => ({ how: '撞上去', act, t: '', st: st || '', off: !!off });
const hwxHurt = (d, why) => { P.hp -= d; UI.float(P.x, P.y, '-' + d, '#ff7a6b'); UI.flash(P); UI.stopAuto(); if (P.hp <= 0) playerDie(why); };
// 說明頁：接在現成那一頁後面（不另開新頁）
const HWX_HELP = {};
const hwxHelp = (page, rows) => { (HWX_HELP[page] || (HWX_HELP[page] = [])).push(...rows); };
{ const HP0 = helpPages; helpPages = function () { const p = HP0(); for (const pg of p) if (HWX_HELP[pg[0]]) pg[1] += kv(HWX_HELP[pg[0]]); return p; }; }

/* ---------- 東西 ---------- */
Object.assign(ITEMS, {
  hwx_cog: { n: '千機芯輪', t: 'material', v: 60, w: 0, ic: 'hwx_cog', desc: '千機鎖裡拆下來的芯輪，銅鏽發青，齒細得像頭髮。千機閣的人說，一整座城也找不出第二顆一樣的。' },
  hwx_blue: { n: '銅鏡燈圖紙', t: 'quest', v: 0, w: 0, ic: 'hwx_blue', desc: '試煉塔頂層拿到的圖紙：一盞用銅鏡把光聚成一束的燈。拿去給奇肱工坊的阿雙，帶齒輪 3、發條 2、千機芯輪 1，她照著做。' },
  hwx_mirror: { n: '銅鏡燈', t: 'tool', v: 120, w: 1, ic: 'hwx_mirror', verb: '點亮', desc: '照圖紙做的燈：銅鏡把燈芯的光聚成一束，照得又遠又亮（照明 +3、6 小時），燒的是發條不是油。別處沒有。' },
  hwx_badge: { n: '試塔銅牌', t: 'quest', v: 0, w: 0, ic: 'hwx_badge', desc: '千機閣主給的小銅牌，刻著你的名字與「試過塔」三個字。奇肱人看了，修機關多給工錢、機關鬥的配件少算兩成。' },
  hwx_oldpart: { n: '還能用的舊部件', t: 'material', v: 30, w: 1, ic: 'hwx_oldpart', desc: '廢料井底撿上來的舊關節與鐵片，擦乾淨了還能動。義肢鋪的肢娘說，兩件就能打一副更好的外用護手。' },
  hwx_brace: { n: '舊件護手', t: 'armor', v: 90, w: 1, slot: 'gloves', armor: 5, ac: 'light', ic: 'hwx_brace', desc: '肢娘拿井底的舊部件打的外用護手：白漆鐵片、皮帶扣，關節是舊的，比新的還順。不動刀，戴上就是。' },
  hwx_notes: { n: '樓主的舊筆記', t: 'tool', v: 0, w: 0, ic: 'hwx_notes', verb: '讀', desc: '一本泡過水的小冊子，字跡是年輕時的換骨樓主。讀了記進見聞錄。' },
  hwx_wrap: { n: '裹布', t: 'tool', v: 6, w: 0, ic: 'hwx_wrap', desc: '外村的人織的厚白布。帶在身上，開箱時拿它裹著蓋子，聲音小很多（廢料井的動靜）。' },
  hwx_button: { n: '一顆骨扣', t: 'quest', v: 0, w: 0, ic: 'hwx_button', desc: '井底一個還會說話的託你帶上去的骨扣：「給外村的老鍾。他認得。」' },
  hwx_letter: { n: '沒寄出的信', t: 'quest', v: 0, w: 0, ic: 'hwx_letter', desc: '一封折得很小的信，封口沒拆過。井底那個說：「給外村的啞姑。她不會說，但她看得懂。」' }
});
Object.assign(SHL_DATA.ENEMIES, {
  hwx_tpatrol: { name: '巡塔木人', g: '巡', lv: 36, hp: 56, dmg: [7, 11], heavy: [15, 20], spd: 8, armor: 5, pat: ['atk', 'guard', 'charge', 'atk'], drop: ['qg_gear', 0.6] },
  hwx_xbow: { name: '弩機', g: '弩', lv: 36, hp: 40, dmg: [6, 9], spd: 6, armor: 6, pat: ['chant', 'spell', 'atk', 'guard'], spell: { name: '連弩', dmg: [9, 13] }, drop: ['qg_spring', 0.5] },
  hwx_bee: { name: '發條蜂', g: '蜂', lv: 34, hp: 22, dmg: [5, 8], spd: 15, armor: 1, pat: ['atk', 'atk', 'bleed'], drop: ['qg_spring', 0.3] },
  hwx_lock: { name: '千機鎖', g: '鎖', lv: 45, hp: 1, dmg: [12, 12], spd: 1, armor: 0, pat: ['atk'], boss: 1 },
  hwx_arms: { name: '多臂的', g: '臂', lv: 38, hp: 50, dmg: [7, 10], heavy: [14, 18], spd: 8, armor: 3, pat: ['atk', 'atk', 'charge'] },
  hwx_crawl: { name: '沒有腿的', g: '拖', lv: 36, hp: 36, dmg: [6, 9], spd: 6, armor: 2, pat: ['atk', 'bleed', 'atk'] },
  hwx_hand: { name: '只剩一隻手的', g: '手', lv: 32, hp: 16, dmg: [4, 6], spd: 12, armor: 0, pat: ['atk', 'atk'] },
  hwx_bits: { name: '散件', g: '散', lv: 30, hp: 8, dmg: [1, 2], spd: 6, armor: 0, pat: ['guard'] },
  hwx_heap: { name: '拼成的', g: '團', lv: 42, hp: 80, dmg: [9, 13], heavy: [18, 24], spd: 7, armor: 4, pat: ['atk', 'charge', 'atk', 'guard'] },
  hwx_first: { name: '第一個換的人', g: '初', lv: 46, hp: 140, dmg: [9, 14], heavy: [20, 26], spd: 8, armor: 5, boss: 1, pat: ['atk', 'chant', 'spell', 'atk', 'charge'], spell: { name: '借手', dmg: [12, 16] } }
});
Object.assign(THREAT, {
  hwx_tpatrol: ['（木人胸口的齒輪喀喀轉起來。）', '（銅臂舉高了。）'], hwx_xbow: ['（弩臂嘎一聲張開。）'], hwx_bee: ['（嗡——）', '（銅翅一陣亂響。）'],
  hwx_arms: ['（布底下好幾隻手一起動了。）'], hwx_crawl: ['（拖著身子往前挪。）'], hwx_hand: ['（指頭在瓷磚上答答答地走。）'], hwx_bits: ['（喀啦。）'], hwx_heap: ['（一團白的東西站了起來，不太穩。）'],
  hwx_first: ['「……你也是來換的嗎。」', '（他舉起一隻不是他的手。）']
});
SHL_LORE.CODEX.c_hwx_tower = { cat: '地理', title: '千機試煉塔', text: '千機總閣旁邊一座八角銅塔，門上一把大鎖。千機閣考匠人的地方：五層，一層一道機關題、一場機關戰。塔外的銅榜每旬換一次。' };
SHL_LORE.CODEX.c_hwx_well = { cat: '地理', title: '廢料井', text: '三身國工坊廢料場角落的一口井。換骨樓幾十年換下來的東西都倒在下面，蓋著白布，布角縫著編號。下面很靜，靜得聽得見自己的心跳。' };
SHL_LORE.CODEX.c_hwx_lord = { cat: '人物', title: '樓主的舊筆記', text: '換骨樓主年輕時的筆記。頭一頁寫著：「季鳴的手是在礦裡壓壞的。他說，只要能再拿得起碗。」後面一頁比一頁字小，最後一頁只寫了一行：「他問我，換到哪裡為止。我答不出來。」' };

/* ==================== 千機試煉塔 ==================== */
// 地圖：# 齒輪牆、. 地板、+ 門洞、D 往下（一層是塔門）、U 往上、G 守關的銅閘、L 銅燈、P 題板、C 箱子、g 守關的站位、
// B 銅塊、p 機括、0–3 刻字的地磚（齒鳥魚弓）、K 齒輪台、X 斷橋、M 銅鏡、E 光源、R 受光座、V 扳手、W 千機鎖、A 學徒
const HWX_TF = {
  1: ['##########################', '#L....#............#....L#', '#.....#....#.......#.....#', '#.....#..B...B..p..#..g..#', '#.D...+.....##.....G...U.#',
    '#.....#...B....p...#..g..#', '#P....#........#p..#....C#', '#L....#............#....L#', '##########################'],
  2: ['##########################', '#L....#########.........L#', '#.....#3201302#..........#', '#.....#2230123G......g...#', '#.D...+0121010#........U.#',
    '#.....#1302302#......g...#', '#P....#2013231#........C.#', '#L....#########.........L#', '##########################'],
  3: ['##########################', '#L....#.....X......#....L#', '#.....#..K..X......#..g..#', '#.....#.....X......#.....#', '#.D...+.....X......G...U.#',
    '#.....#.....X......#..g..#', '#P....#.....X......#....C#', '#L....#.....X......#....L#', '##########################'],
  4: ['##########################', '#L....#............#....L#', '#.A...#..M..M..M...#.....#', '#.....#............#..g..#', '#.D...+..M.........G...U.#',
    '#.....#............#..g..#', '#P....E.....M..M..R#....C#', '#L....#............#....L#', '##########################'],
  5: ['##########################', '#L....####################', '#.....######WWWW##########', '#.....#..................#', '#.D...+..V...V..V...V....#',
    '#.....#..................#', '#P....#..................#', '#L....#...........C....L.#', '##########################']
};
const HWX_TO = [10, 12];   // 房間左上角在地圖上的位置
const HWX_TN = ['', '銅塊層', '刻字層', '斷橋層', '銅鏡層', '千機鎖'];
const HWX_TG = { 1: ['hwx_tpatrol', 'hwx_tpatrol'], 2: ['hwx_xbow', 'hwx_xbow'], 3: ['hwx_bee', 'hwx_bee'], 4: ['hwx_tpatrol', 'hwx_xbow'] };
const HWX_TC = { cycle: 10, sokoPar: 50, sokoOk: 80, reset: 10, gear: { g: ['M..#.', '.#...', '...#T'], inv: { s: 1, L: 2, '=': 2 }, want: [-1, 1] }, mir0: 18, mirPar: 4,
  lock: { gap: 4, warn: 2, cyc: 7, hit: 12, bad: 8 }, alarm: 4, enterRep: 10 };
const hwxTCycle = () => Math.floor((day() - 1) / HWX_TC.cycle);
const hwxTF = () => +String(mapId()).replace(/^hwx_t/, '') || 0;
const hwxInT = () => !!S && /^hwx_t\d$/.test(mapId());
const hwxAt = (f, ch) => { const out = []; HWX_TF[f].forEach((r, y) => [...r].forEach((c, x) => { if (c === ch) out.push([HWX_TO[0] + x, HWX_TO[1] + y]); })); return out; };
const hwxCh = (f, x, y) => { const r = HWX_TF[f][y - HWX_TO[1]]; return r ? r[x - HWX_TO[0]] || '#' : '#'; };
const HWX_MIRS = {}; for (const f of [4]) HWX_MIRS[f] = hwxAt(f, 'M');
function hwxTw() {
  const s = hwxS(); if (!s.tw) s.tw = { c: -1, f: {}, best: null, gate: 0 };
  return s.tw;
}
function hwxTSt(f) {
  const t = hwxTw(); if (t.f[f]) return t.f[f];
  const st = t.f[f] = { done: 0, steps: 0, alarm: 0, tries: 0, flips: 0, grade: -1, spawned: 0, idle: [] };
  if (f === 1) st.blk = hwxAt(1, 'B').map(p => p.slice());
  if (f === 2) { st.seq = 0; st.lit = []; }
  if (f === 4) st.mir = HWX_MIRS[4].map((_, i) => (HWX_TC.mir0 >> i) & 1);
  if (f === 5) { st.ph = 0; st.pulled = 0; st.order = [0, 1, 2, 3].sort((a, b) => wr('hwx:lock', t.c * 4 + a, 0) - wr('hwx:lock', t.c * 4 + b, 0)); }
  return st;
}
// 新的一旬：全塔重來
function hwxTReset() {
  const t = hwxTw(), c = hwxTCycle(); if (t.c === c) return false;
  t.c = c; t.f = {}; t.best = null; if (S.maps) for (let f = 1; f <= 5; f++) delete S.maps['hwx_t' + f];
  return true;
}
// 四層的光：從光源往右射，碰到銅鏡轉彎；回傳走過的格、有沒有照到受光座
function hwxBeam(f) {
  const st = hwxTSt(f), [ex, ey] = hwxAt(f, 'E')[0], R = hwxAt(f, 'R')[0], path = []; let x = ex, y = ey, dx = 1, dy = 0, hit = false;
  for (let i = 0; i < 80; i++) {
    x += dx; y += dy; if (x === R[0] && y === R[1]) { hit = true; break; }
    const c = hwxCh(f, x, y); if ('#GLPRDU+'.includes(c)) break;
    path.push([x, y]);
    const mi = HWX_MIRS[f].findIndex(m => m[0] === x && m[1] === y);
    if (mi >= 0) { if (!st.mir[mi]) [dx, dy] = [-dy, -dx]; else [dx, dy] = [dy, dx]; }
  }
  return { path, hit };
}

/* ---------- 每一層的地圖 ---------- */
function hwxTBuild(f) {
  const N = MW * MH, st = hwxTSt(f);
  GR = new Uint16Array(N).fill(G.HWX_BRASS); OB = new Uint16Array(N).fill(O.HWX_TWALL); ZN = new Int16Array(N).fill(-1); BIN = new Int16Array(N).fill(-1); ROAD = new Uint8Array(N);
  LIGHTS.length = 0;
  const put = (x, y, o, v) => { const k = K(x, y); OB[k] = o; if (v === undefined) delete OVAR[k]; else OVAR[k] = v; };
  HWX_TF[f].forEach((r, ry) => [...r].forEach((c, rx) => {
    const x = HWX_TO[0] + rx, y = HWX_TO[1] + ry; if (c === '#') return;
    put(x, y, 0);
    if (c === 'L') put(x, y, O.HWX_LAMP); if (c === 'P') put(x, y, O.HWX_PLAQUE);
    if (c === 'D') put(x, y, f === 1 ? O.HWX_TEXIT : O.HWX_TDN); if (c === 'U') put(x, y, O.HWX_TUP);
    if (c === 'G' && !st.done) put(x, y, O.HWX_GATE);
    if (c === 'C' && (f < 5 || st.done)) put(x, y, O.CHEST);
    if (c === 'p') put(x, y, O.HWX_PLATE, 0);
    if (c >= '0' && c <= '3') put(x, y, O.HWX_TILE, +c + (st.lit && st.lit.includes(K(x, y)) ? 4 : 0));
    if (c === 'K') put(x, y, O.HWX_CONSOLE);
    if (c === 'X') { if (st.done) GR[K(x, y)] = G.HWX_BRIDGE; else put(x, y, O.HWX_CHASM); }
    if (c === 'M') put(x, y, O.HWX_MIRROR, st.mir[HWX_MIRS[f].findIndex(m => m[0] === x && m[1] === y)]);
    if (c === 'E') put(x, y, O.HWX_EMIT); if (c === 'R') put(x, y, O.HWX_RECV, st.done ? 1 : 0);
    if (c === 'V') { const i = hwxAt(5, 'V').findIndex(v => v[0] === x && v[1] === y); put(x, y, O.HWX_LEVER, st.done || st.order.indexOf(i) < st.pulled ? 1 : 0); }
    if (c === 'W') { if (HWX_TF[f][ry][rx - 1] !== 'W') put(x, y, O.HWX_LOCK, st.done ? 2 : 0); else put(x, y, O.WIDE); }
  }));
  if (f === 1) for (const [x, y] of st.blk) put(x, y, O.HWX_BLOCK);
  for (const [x, y] of st.idle) put(x, y, O.HWX_IDLE);
  for (let k = 0; k < N; k++) { const o = OB[k]; if (o && ODEF[o] && ODEF[o].l) LIGHTS.push({ x: k % MW, y: (k / MW) | 0, r: ODEF[o].l, o }); }
  hwxLightMap();
}
function hwxTInit(f) {
  const st = hwxTSt(f), t = hwxTw();
  for (const [x, y] of hwxAt(f, 'C')) if (f < 5) S.cont[K(x, y)] = { items: [{ id: 'gold', n: 8 + f * 4 }, { id: f % 2 ? 'qg_gear' : 'qg_spring', n: 1 + (f >> 1) }], lock: 0, lock0: 0, z: -1, free: 0, holy: 0, evid: 0 };
  if (f === 4 && !hwxS().appr) S.ents.push(mkNpc(DEF.hwx_appr));
  if (st.done && f < 5 && st.grade < 2 && !st.spawned) hwxGuards(f);
  void t;
}
for (let f = 1; f <= 5; f++) MAPS['hwx_t' + f] = { name: '千機試煉塔・第' + '一二三四五'[f - 1] + '層', build: () => hwxTBuild(f), init: () => hwxTInit(f), ground: hwxTowerGround, key: () => 'hwx_t:' + hwxTw().c + ':' + f,
  tick: f === 5 ? hwxLockTick : undefined };

/* ---------- 解了：評等、守關的機關 ---------- */
function hwxGrade(f, st) {
  const g = hwxForce('grade'); if (g !== undefined) return g;
  if (f === 1) return st.steps <= HWX_TC.sokoPar ? 2 : st.steps <= HWX_TC.sokoOk ? 1 : 0;
  if (f === 2) return !st.alarm ? 2 : st.alarm <= 2 ? 1 : 0;
  if (f === 3) return st.tries <= 1 ? 2 : st.tries <= 3 ? 1 : 0;
  if (f === 4) return st.flips <= HWX_TC.mirPar ? 2 : st.flips <= HWX_TC.mirPar * 2 ? 1 : 0;
  return 1;
}
const HWX_GRADE_T = ['解得難看：守關的機關多出來一隻。', '解得還行：守關的機關慢了半拍，弱了一截。', '解得漂亮：守關的機關認了，垂下手不動了。'];
function hwxSolve(f) {
  const st = hwxTSt(f); if (st.done) return; st.done = 1; st.grade = hwxGrade(f, st);
  for (const [x, y] of hwxAt(f, 'G')) mapSet(K(x, y), 0);
  if (f === 3) for (const [x, y] of hwxAt(3, 'X')) { mapSet(K(x, y), 0); GR[K(x, y)] = G.HWX_BRIDGE; } if (f === 3 && typeof mapRedraw === 'function') mapRedraw();
  log(`銅閘嘎啦啦升了上去。${HWX_GRADE_T[st.grade]}（${hwxScore(f, st)}）`, st.grade === 2 ? 'good' : st.grade ? 'sys' : 'bad');
  hwxGuards(f); hwxBoard(); UI.refresh();
}
const hwxScore = (f, st) => f === 1 ? `${st.steps} 步` : f === 2 ? `${st.steps} 步・警報 ${st.alarm} 次` : f === 3 ? `${st.steps} 步・試轉 ${st.tries} 次` : f === 4 ? `${st.steps} 步・扳鏡 ${st.flips} 次` : `${st.steps} 步`;
function hwxGuards(f) {
  const st = hwxTSt(f), spots = hwxAt(f, 'g'), ids = HWX_TG[f]; if (!ids || st.spawned) return; st.spawned = 1;
  if (st.grade === 2) { st.idle = spots.map(p => p.slice()); for (const [x, y] of spots) mapSet(K(x, y), O.HWX_IDLE); return; }
  const list = ids.map((id, i) => [id, spots[i]]); if (st.grade === 0) list.push([ids[0], spots[0]]);
  list.forEach(([id, p], i) => {
    const q = i < spots.length ? p : freeNear(p[0], p[1]) || p, e = spawnFoe(id, q[0], q[1]);
    Object.assign(e, { dun: 1, grp: 'hwxg' + f, hx: q[0], hy: q[1], ri: 1, gold: 0, hwxG: 1 });
    if (st.grade === 1) { e.mhp = e.hp = Math.round(e.mhp * 0.6); e.slowed = 1; }
  });
}
const hwxGuardsUp = () => S.ents.some(e => e.hwxG && !e.dead);

/* ---------- 銅榜：這一旬誰幾步過了第幾層 ---------- */
const HWX_RIVALS = ['肱九斤', '老銅匠肱伯', '阿雙', '肱燕', '學徒肱小六'];
function hwxBoard() {   // 記下你這一旬到哪一層、總共幾步
  const t = hwxTw(); let fl = 0, steps = 0; for (let f = 1; f <= 5; f++) { const st = t.f[f]; if (!st || !st.done) break; fl = f; steps += st.steps; }
  if (fl && (!t.best || fl > t.best.fl || (fl === t.best.fl && steps < t.best.steps))) t.best = { fl, steps };
}
function hwxBoardRows() {
  const t = hwxTw(), c = hwxTCycle(), rows = HWX_RIVALS.map((n, i) => { const fl = 1 + Math.floor(wr('hwx:board', c * 7 + i, 0) * (i === 4 ? 3 : 5)); return { n, fl, steps: Math.round(fl * 46 + wr('hwx:board', c * 7 + i, 1) * fl * 30) }; });
  if (t.c === c && t.best) rows.push({ n: '你', fl: t.best.fl, steps: t.best.steps, me: 1 });
  return rows.sort((a, b) => b.fl - a.fl || a.steps - b.steps);
}

/* ---------- 進出、樓梯 ---------- */
const HWX_TOWER_AT = [66, 23], HWX_BOARD_AT = [69, 24];
const hwxTDoor = (f, ch) => { const p = hwxAt(f, ch)[0]; return ch === 'U' ? [p[0] - 1, p[1]] : [p[0] + 1, p[1]]; };
function hwxTEnter() {
  if (S.over || S.arrest) return; passTime(4, { safe: 1 }); if (S.over) return;
  const fresh = hwxTReset();
  gotoMap('hwx_t1', ...hwxTDoor(1, 'D')); loreAdd('c_hwx_tower', '進了試煉塔');
  log('你推開銅門，進了千機試煉塔。齒輪在牆裡轉，每一層都點著燈。' + (fresh ? '（這一旬的塔重新擺過了。）' : ''), 'sys'); save();
}
function hwxTOut() { passTime(4, { safe: 1 }); gotoMap('qigong', HWX_TOWER_AT[0], HWX_TOWER_AT[1] + 1); log('你從塔門出來，外頭的風車照舊轉著。', 'sys'); save(); UI.refresh(); }
function hwxTGo(f, ch) { passTime(3, { safe: 1 }); gotoMap('hwx_t' + f, ...hwxTDoor(f, ch)); log(`你到了試煉塔第${'一二三四五'[f - 1]}層（${HWX_TN[f]}）。`, 'sys'); }
Object.assign(ODEF[O.HWX_TOWER], {
  use() {
    const s = hwxS(), ok = s.key || repOf('tiangong') >= HWX_TC.enterRep || hwxForce('open');
    if (!ok) return UI.info('千機試煉塔', '八角的銅塔，門上一把大鎖，鎖眼是一圈齒輪。\n千機閣考匠人的地方。沒有閣主點頭，門不會開。\n\n（找千機閣主或議事廳的左書記；天工盟聲望 ' + HWX_TC.enterRep + ' 以上也能進。）');
    const t = hwxTw(), n = hwxTCycle() !== t.c ? '這一旬還沒人上去過——至少你沒有。' : t.best ? `這一旬你過了第 ${t.best.fl} 層，${t.best.steps} 步。` : '這一旬你進去過。';
    UI.choice('千機試煉塔', `五層，一層一道機關題、一場機關戰。題解得漂亮，守關的就弱、甚至不動。每旬重擺一次。\n${n}`, [['進塔', hwxTEnter], ['離開']]);
  },
  hint() { const s = hwxS(); const ok = s.key || repOf('tiangong') >= HWX_TC.enterRep; return hwxHint('進塔', ok ? '' : '鎖著・找閣主', !ok); }
});
Object.assign(ODEF[O.HWX_BOARD], {
  use() { UI.info('試煉塔的銅榜', `這一旬（${hwxTCycle() * HWX_TC.cycle + 1}–${hwxTCycle() * HWX_TC.cycle + HWX_TC.cycle} 日）：\n` + hwxBoardRows().map((r, i) => `${i + 1}. ${r.me ? '【你】' : r.n}　第 ${r.fl} 層・${r.steps} 步`).join('\n') + '\n\n銅牌每旬熔掉重刻。'); },
  hint() { return hwxHint('看銅榜'); }
});
Object.assign(ODEF[O.HWX_TEXIT], { use() { UI.choice('塔門', '出塔，回到奇肱國。', [['出塔', hwxTOut], ['留下']]); }, hint() { return hwxHint('出塔'); } });
ODEF[O.HWX_TUP].hint = () => hwxHint('往上一層', hwxGuardsUp() ? '守關的機關還站著' : '', false);
ODEF[O.HWX_TDN].hint = () => hwxHint('往下一層');
Object.assign(ODEF[O.HWX_GATE], { use() { UI.info('守關的銅閘', '一排銅柵擋著路。這一層的機關解開了，閘自己會升。'); }, hint() { return hwxHint('看銅閘', '先解這一層的機關', true); } });
Object.assign(ODEF[O.HWX_LAMP], { hint() { return null; } });
Object.assign(ODEF[O.HWX_IDLE], { use() { UI.info('停擺的守關機關', ODEF[O.HWX_IDLE].t); }, hint() { return hwxHint('看機關'); } });
const HWX_PLQ = {
  1: '「三塊機括，三塊銅。壓滿了閘就開。」\n推得動、拉不動；推到牆角就推不出來了。走越少步，守關的越服你（五十步以內最好）。',
  2: '「齒、鳥、魚、弓，齒、鳥、魚、弓。」\n照這個順序一格一格踩過去，踩錯了警報響、從頭來。最後一格在閘邊。',
  3: '「橋斷了，齒輪台接得上。」\n台上的零件要全部用上；斷橋那一頭的機括要反著轉、快一倍。試轉越少次越好。',
  4: '「光要落在受光座上。」\n撞一下銅鏡就換一個斜向。光源在西牆下。扳越少次越好（四次就夠）。',
  5: '「千機鎖不流血。」\n它出手前地上會先紅一片——別站在紅的地方。四個扳手要照順序扳：亮起來的那一個，趁它還沒出手的時候扳。扳錯了它會打你，還會把扳好的退回去一個。'
};
Object.assign(ODEF[O.HWX_PLAQUE], {
  use() {
    const f = hwxTF(), st = hwxTSt(f), can = (f === 1 || f === 4) && !st.done;
    UI.choice('題板・第' + '一二三四五'[f - 1] + '層', HWX_PLQ[f] + `\n\n這一層你走了 ${st.steps} 步。`, can ? [[`重擺（多算 ${HWX_TC.reset} 步）`, () => hwxReset(f)], ['離開']] : [['離開']]);
  },
  hint() { return hwxHint('讀題板'); }
});
function hwxReset(f) {
  const st = hwxTSt(f); if (st.done) return; st.steps += HWX_TC.reset;
  if (f === 1) { for (const [x, y] of st.blk) mapSet(K(x, y), hwxCh(1, x, y) === 'p' ? O.HWX_PLATE : 0, hwxCh(1, x, y) === 'p' ? 0 : undefined); st.blk = hwxAt(1, 'B').map(p => p.slice()); for (const [x, y] of st.blk) mapSet(K(x, y), O.HWX_BLOCK); }
  if (f === 4) { st.mir = HWX_MIRS[4].map((_, i) => (HWX_TC.mir0 >> i) & 1); HWX_MIRS[4].forEach(([x, y], i) => mapSet(K(x, y), O.HWX_MIRROR, st.mir[i])); }
  log('機括咔咔咔退回原位，一切重擺。', 'sys'); UI.refresh();
}

/* ---------- 一層：推銅塊 ---------- */
function hwxPlates() { const st = hwxTSt(1); for (const [x, y] of hwxAt(1, 'p')) { const k = K(x, y); if (OB[k] === O.HWX_PLATE) OVAR[k] = 0; } return hwxAt(1, 'p').every(([x, y]) => st.blk.some(b => b[0] === x && b[1] === y)); }
Object.assign(ODEF[O.HWX_BLOCK], {
  use(x, y) {
    const st = hwxTSt(1), dx = Math.sign(x - P.x), dy = Math.sign(y - P.y); if (st.done || Math.abs(x - P.x) + Math.abs(y - P.y) !== 1) return UI.info('銅塊', ODEF[O.HWX_BLOCK].t);
    const nx = x + dx, ny = y + dy, nk = K(nx, ny), c = hwxCh(1, nx, ny);
    if ((OB[nk] && OB[nk] !== O.HWX_PLATE) || entAt(nx, ny) || c === '#' || c === 'G' || c === '+') { log('銅塊卡住了，推不動。'); return; }
    const b = st.blk.find(p => p[0] === x && p[1] === y); b[0] = nx; b[1] = ny;
    mapSet(K(x, y), hwxCh(1, x, y) === 'p' ? O.HWX_PLATE : 0, hwxCh(1, x, y) === 'p' ? 0 : undefined); mapSet(nk, O.HWX_BLOCK);
    if (hwxCh(1, nx, ny) === 'p') { log('喀！銅塊壓上了機括。', 'good'); UI.float(nx, ny, '喀', '#7cc4b0'); }
    tryMove(dx, dy);
    if (hwxPlates()) hwxSolve(1);
  },
  hint() { return hwxHint('推銅塊', hwxTSt(1).done ? '機關已經解開' : '', hwxTSt(1).done); }
});
ODEF[O.HWX_PLATE].hint = () => null;

/* ---------- 二層：照順序踩地磚 ---------- */
const HWX_GLY = ['齒', '鳥', '魚', '弓'];
function hwxTileStep() {
  const st = hwxTSt(2), k = K(P.x, P.y); if (st.done || OB[k] !== O.HWX_TILE) return;
  if (st.lit.includes(k)) return;   // 踩回亮著的不算
  const v = OVAR[k] & 3, want = st.seq % 4;
  if (v === want) {
    st.seq++; st.lit.push(k); OVAR[k] = v + 4; UI.float(P.x, P.y, HWX_GLY[v], '#ffd86a');
    if (hwxCh(2, P.x + 1, P.y) === 'G') hwxSolve(2);
    return;
  }
  st.alarm++; log(`警報！你踩了「${HWX_GLY[v]}」，該踩的是「${HWX_GLY[want]}」。牆裡射出一支短箭（生命 −${HWX_TC.alarm}），地磚全暗了。`, 'bad');
  for (const lk of st.lit) if (OB[lk] === O.HWX_TILE) OVAR[lk] &= 3; st.lit = []; st.seq = 0;
  const [ox, oy] = hwxAt(2, '+')[0]; P.x = ox; P.y = oy; P._path = null; ANIM.delete(P.id);
  hwxHurt(HWX_TC.alarm, '試煉塔的警報箭');
}
ODEF[O.HWX_TILE].hint = () => null;

/* ---------- 三層：齒輪台接斷橋（盤面照 map_qigong.js） ---------- */
function hwxGearPanel() {
  const st = hwxTSt(3), C = HWX_TC.gear; let rows = C.g.slice(), res = '';
  if (st.done) return UI.info('齒輪台', '橋已經接上了，齒輪還在轉。');
  const left = (p) => C.inv[p] - rows.join('').split(p).length + 1;
  const pic = (c) => c === 'M' ? `<img src="${icoURL('qg_spring')}" alt="" style="width:30px;image-rendering:pixelated">` : c === 'T' ? `<img src="${icoURL('hwx_cog')}" alt="" style="width:30px;image-rendering:pixelated">`
    : c === 's' ? `<img src="${icoURL('qg_gear')}" alt="" style="width:22px;image-rendering:pixelated">` : c === 'L' ? `<img src="${icoURL('qg_gear')}" alt="" style="width:38px;image-rendering:pixelated">`
    : c === '=' ? '<span style="display:inline-block;width:38px;height:8px;background:#b87a44;border:2px solid #2a2233;border-radius:3px"></span>' : '';
  openPanel({ render() {
    const ok = res === 'ok';
    const grid = rows.map((r, y) => `<div style="display:flex;gap:4px;margin:2px 0">${[...r].map((c, x) => {
      const fix = c === 'M' || c === 'T' || c === '#', bg = c === '#' ? 'repeating-linear-gradient(45deg,#1a1620 0 6px,#2a2233 6px 12px)' : c === 'M' || c === 'T' ? '#4a3a2a' : '#3a4448';
      return `<button type="button" data-act="cell" data-arg="${x},${y}"${fix || ok ? ' disabled' : ''} style="width:52px;height:52px;background:${bg};border:1px solid #6a5a4a;display:flex;align-items:center;justify-content:center">${pic(c)}</button>`;
    }).join('')}</div>`).join('');
    const parts = Object.keys(C.inv).map(p => `<b style="display:inline-block;margin:2px 4px;padding:1px 6px;border:1px solid #b87a44;border-radius:3px">${QG_PN[p]} 剩 ${left(p)}</b>`).join(' ');
    return { title: '斷橋的齒輪台', cls: 'wide', body: `<p class="say">斷橋那一頭的機括要<b>反著轉、快一倍</b>。零件全部用上。</p><p class="note">點空格換零件：空 → 小齒輪 → 大齒輪 → 連桿。齒輪咬齒輪反著轉，大帶小快一倍、小帶大慢一半；連桿照傳。已經試轉 ${st.tries} 次。</p>`
      + `<div style="display:flex;gap:18px;align-items:center"><div>${grid}</div><div>${parts}<p>${res ? (ok ? '✓ ' : '✗ ') + QG_PZR[res] : '左上是動力，右下是斷橋的機括。'}</p></div></div>`
      + `<div class="row"><button class="opt" type="button" data-act="go"${ok ? ' disabled' : ''}>試轉</button> <button class="opt" type="button" data-act="clear"${ok ? ' disabled' : ''}>拆光重來</button></div>` };
  }, on: {
    cell(a) { const [x, y] = a.split(',').map(Number), c = rows[y][x], cyc = ['.', 's', 'L', '='];
      let j = cyc.indexOf(c); for (let n = 0; n < 4; n++) { j = (j + 1) % 4; const p = cyc[j]; if (p === '.' || left(p) > 0) break; }
      rows[y] = rows[y].slice(0, x) + cyc[j] + rows[y].slice(x + 1); res = ''; },
    clear() { rows = C.g.slice(); res = ''; },
    go() { st.tries++; res = qgEval(rows, C.want, C.inv); passTime(2, {}); if (res === 'ok') { log('齒輪咬上了，斷橋那一頭的機括反著轉起來，一節節銅板翻上來接成了橋。', 'good'); hwxSolve(3); } }
  } });
}
Object.assign(ODEF[O.HWX_CONSOLE], { use() { hwxGearPanel(); }, hint() { return hwxHint('轉齒輪台', hwxTSt(3).done ? '橋接上了' : ''); } });
ODEF[O.HWX_CHASM].hint = () => hwxHint('看斷橋', '用齒輪台把橋接上', true);

/* ---------- 四層：銅鏡 ---------- */
Object.assign(ODEF[O.HWX_MIRROR], {
  use(x, y, k) {
    const st = hwxTSt(4); if (st.done) return UI.info('銅鏡', '光已經落在受光座上了。');
    const i = HWX_MIRS[4].findIndex(m => m[0] === x && m[1] === y); st.mir[i] ^= 1; st.flips++; mapSet(k, O.HWX_MIRROR, st.mir[i]); passTime(1, {});
    log(`你把銅鏡扳成「${st.mir[i] ? '╲' : '╱'}」。`);
    if (hwxBeam(4).hit) { mapSet(K(...hwxAt(4, 'R')[0]), O.HWX_RECV, 1); log('光落在受光座上，座子裡的青玉一下子亮了。', 'good'); hwxSolve(4); }
  },
  hint() { return hwxHint('扳銅鏡', hwxTSt(4).done ? '解開了' : '', hwxTSt(4).done); }
});
Object.assign(ODEF[O.HWX_EMIT], { hint() { return hwxHint('看光源'); } });
Object.assign(ODEF[O.HWX_RECV], { use() { UI.info('受光座', '一座銅座，正中嵌著一塊青玉。' + (hwxTSt(4).done ? '玉亮著。' : '光還沒照到。')); }, hint() { return hwxHint('看受光座'); } });

/* ---------- 五層：千機鎖 ---------- */
const hwxLockPh = (st) => { const p = st.ph % HWX_TC.lock.cyc; return p < HWX_TC.lock.gap ? 'gap' : p < HWX_TC.lock.gap + HWX_TC.lock.warn ? 'warn' : 'fire'; };
const hwxLockPat = (st) => Math.floor(st.ph / HWX_TC.lock.cyc) % 4;
const hwxStruck = (st, x, y) => { const k = hwxLockPat(st), [ox, oy] = HWX_TO, rx = x - ox, ry = y - oy; if (ry < 3 || ry > 7 || rx < 7 || rx > 24) return false; return k === 0 ? rx % 2 === 0 : k === 1 ? ry % 2 === 1 : k === 2 ? rx % 2 === 1 : ry % 2 === 0; };
function hwxLockSync() {
  if (mapId() !== 'hwx_t5') return; const st = hwxTSt(5), V = hwxAt(5, 'V'), ph = hwxLockPh(st);
  V.forEach(([x, y], i) => { const k = K(x, y); if (OB[k] !== O.HWX_LEVER) return; const pulled = st.done || st.order.indexOf(i) < st.pulled; OVAR[k] = pulled ? 1 : (ph === 'gap' && st.order[st.pulled] === i ? 2 : 0); });
  const W = hwxAt(5, 'W')[0], wk = K(W[0], W[1]); if (OB[wk] === O.HWX_LOCK) OVAR[wk] = st.done ? 2 : ph === 'gap' ? 0 : 1;
}
function hwxLockTick() {
  if (P._away || S.over) return; const st = hwxTSt(5); if (st.done) return;
  const [ox] = HWX_TO; if (P.x - ox < 7) { hwxLockSync(); return; }   // 還在門廳：鎖不動
  st.ph++; const ph = hwxLockPh(st);
  if (ph === 'warn' && st.ph % HWX_TC.lock.cyc === HWX_TC.lock.gap) { log('千機鎖的大齒輪轉快了，地上紅了一片——要出手了！', 'bad'); UI.stopAuto(); }
  if (ph === 'fire') { log('千機鎖出手了：牆裡射出一排銅杵。', 'sys'); if (hwxStruck(st, P.x, P.y)) { log(`你被銅杵打中（生命 −${HWX_TC.lock.hit}）。`, 'bad'); hwxHurt(HWX_TC.lock.hit, '千機鎖'); } }
  hwxLockSync();
}
Object.assign(ODEF[O.HWX_LEVER], {
  use(x, y) {
    const st = hwxTSt(5), i = hwxAt(5, 'V').findIndex(v => v[0] === x && v[1] === y); if (st.done) return UI.info('扳手', '四個扳手都扳下來了。千機鎖不動了。');
    if (st.order.indexOf(i) < st.pulled) return log('這個扳手已經扳下來了。');
    if (hwxLockPh(st) === 'gap' && st.order[st.pulled] === i) {
      st.pulled++; log(`喀啦——你扳下第 ${st.pulled} 個扳手。千機鎖裡一個鎖眼合上了。`, 'good'); UI.float(x, y, st.pulled + '／4', '#7cc4b0');
      if (st.pulled >= 4) hwxLockDone();
    } else {
      log(`扳錯了！${hwxLockPh(st) === 'gap' ? '不是這一個。' : '它正要出手，扳手卡死了。'}千機鎖一甩，打得你倒退一步（生命 −${HWX_TC.lock.bad}）${st.pulled ? '，一個扳好的扳手又彈了回去' : ''}。`, 'bad');
      st.pulled = Math.max(0, st.pulled - 1); hwxHurt(HWX_TC.lock.bad, '千機鎖');
    }
    passTime(1, {}); hwxLockSync();
  },
  hint(k) { const st = hwxTSt(5); return hwxHint('扳扳手', st.done ? '鎖停了' : OVAR[k] === 2 ? '亮著・現在扳' : OVAR[k] === 1 ? '扳下了' : '等它亮', st.done || OVAR[k] === 1); }
});
Object.assign(ODEF[O.HWX_LOCK], { use() { UI.info('千機鎖', hwxTSt(5).done ? '一整面牆的齒輪停了，四個鎖眼都合上。中間那顆芯輪鬆了下來。' : '一整面牆的機關，齒輪一層疊一層，中間一個大鎖眼。它沒有血可以流——只能讓它停。'); }, hint() { return hwxHint('看千機鎖'); } });
function hwxLockDone() {
  const st = hwxTSt(5), s = hwxS(); st.done = 1; st.grade = 2; hwxBoard();
  const C = hwxAt(5, 'C')[0], k = K(C[0], C[1]), items = [{ id: 'gold', n: 40 }, { id: 'hwx_cog', n: 1 }];
  if (!s.blueGot) { s.blueGot = 1; items.push({ id: 'hwx_blue', n: 1 }); }
  mapSet(k, O.CHEST); S.cont[k] = { items, lock: 0, lock0: 0, z: -1, free: 0, holy: 0, evid: 0 };
  log('四個鎖眼全合上了。千機鎖的大齒輪慢慢停下來，牆邊彈開一口銅箱。', 'good');
  for (const q of S.quests) if (q.status === 'active' && q.hwx === 'tower') { q.prog = 1; q.status = 'done'; log(`委託「${q.title}」達成，回去找${DEF[q.giver] ? DEF[q.giver].n : '交代的人'}。`, 'good'); }
  hwxLockSync(); UI.refresh();
}

/* ---------- 每步：計步、地磚、樓梯 ---------- */
function hwxTStepped() {
  const f = hwxTF(), st = hwxTSt(f), o = OB[K(P.x, P.y)];
  if (!st.done) st.steps++;
  if (f === 2) hwxTileStep();
  if (S.over) return;
  if (o === O.HWX_TUP) {
    if (hwxGuardsUp()) return log('守關的機關還站著，梯口被它們擋著。', 'bad');
    if (!st.done) return log('這一層的機關還沒解開。');
    return UI.choice('往上的銅梯', `上到第${'一二三四五'[f]}層（${HWX_TN[f + 1]}）。`, [['上去', () => hwxTGo(f + 1, 'D')], ['留下']]);
  }
  if (o === O.HWX_TDN) return UI.choice('往下的銅梯', `回到第${'一二三四五'[f - 2]}層。`, [['下去', () => hwxTGo(f - 1, 'U')], ['留下']]);
}

/* ---------- 學徒（四層門廳）：上一個上去的學徒還沒下來 ---------- */
DEF.hwx_appr = { id: 'hwx_appr', n: '肱小六', role: '千機閣的學徒', job: 'smith', temper: 'quiet', lvl: 3, per: 4, map: 'hwx_t4', mute: 1,   // mute：困在塔裡，只說自己那幾句（不說城裡的天氣、官道）
  look: { head: 'short', hair: '#3a2e26', skin: 2, body: 'tunic', cloth: '#2e6a5e', pants: '#3a2e26' }, pos: hwxAt(4, 'A')[0], sched: [[0, ...hwxAt(4, 'A')[0], 0]],
  lines: ['「銅鏡……我扳了四十幾次，光就是不肯落下來。」', '「閣主會罵死我。」', '「下去的路被守關的木人堵了，我不敢走。」'] };
AFF_GIFT.hwx_appr = GIFT_JOB.smith || GIFT_JOB.drifter;

/* ==================== 廢料井 ==================== */
const HWW_SZ = SHL_DATA.DUN_SIZE.m, HWW_CNT = SHL_DATA.DUN_COUNT.m, HWW_FN = ['淺井', '瓷磚廊', '井底'];
const HWW_POOL = { 1: [['hwx_hand', 'hwx_hand'], ['hwx_crawl'], ['hwx_hand']], 2: [['hwx_arms'], ['hwx_crawl', 'hwx_hand'], ['hwx_hand', 'hwx_hand', 'hwx_hand']], 3: [['hwx_arms', 'hwx_hand'], ['hwx_crawl', 'hwx_crawl'], ['hwx_arms']] };
const HWW_ASM = new Set(['hwx_arms', 'hwx_crawl', 'hwx_hand', 'hwx_heap']);
const HWW_N = { max: 30, walk: 0.5, run: 2, shard: 5, hit: 4, kill: 3, chest: 8, wrapChest: 2, decay: 1, after: 15 };
const HWW_AT = [24, 30];
const hwxInW = () => !!S && /^hwx_w\d$/.test(mapId());
const hwwF = () => +String(mapId()).slice(5);
const hwwCycle = () => Math.floor((S.t - 360) / 1440 / HWW_SZ.reset);
function hwwSt() { const s = hwxS(); if (!s.well) s.well = { s: (rnd() * 1e9) | 0, c: -1, n: 0, end: '', name: 0, said: {}, boss: 0, wake: 0 }; return s.well; }
const HWWF = {};
function hwwLayout(f) {
  const t = hwwSt(), key = t.s + ':' + t.c + ':' + f; if (HWWF[f] && HWWF[f].key === key) return HWWF[f];
  const t1 = DLOOT[DLOOT.size.m[f - 1]], t2 = DLOOT[DLOOT.cap.m];
  const F = SHL_DUNGEN.gen({ w: HWW_SZ.grid[0], h: HWW_SZ.grid[1], open: HWW_SZ.open, loop: HWW_SZ.loop, minMain: HWW_SZ.minMain, pool: HWW_POOL[f], nMon: HWW_CNT.mon, minFromUp: DMON.minFromUp,
    boss: f === 3 ? ['hwx_first'] : null, next: false, modeOf,
    content: { chest: 2, elite: 0, event: 1, gather: 0, trap: 1, rest: 0, lockP: 0, upP: DCH.upP, eqP: DCH.eqP, loot: t1.eq, lootUp: t2.eq,
      silver: t1.silver, mats: [], rare: t1.rare, rareUp: t2.rare, events: xsEvs('hai', f, t.s + t.c), traps: [XS_TRAP.hai], gatherList: [], fixed: [] } },
  (i) => h2(i, f * 6521 + t.c, t.s));
  // 還會說話的：一、二層各一個，放在離入口最遠、沒箱子的房
  const rooms = []; for (let c = 0; c < F.w * F.h; c++) if (F.cell[c] === '2') rooms.push(c);
  const xy = (c) => [c % F.w, (c / F.w) | 0], same = (a, b) => a && b && a[0] === b[0] && a[1] === b[1];
  const free = rooms.map(xy).filter(c => !same(c, F.up) && !same(c, F.down) && !F.rooms.some(r => r.x === c[0] && r.y === c[1]) && !F.mons.some(m => m.boss && same(m.home, c)));
  free.sort((a, b) => (Math.abs(b[0] - F.up[0]) + Math.abs(b[1] - F.up[1])) - (Math.abs(a[0] - F.up[0]) + Math.abs(a[1] - F.up[1])));
  F.voice = f < 3 && free.length ? free[0] : null;
  F.bossAt = f === 3 ? (F.mons.find(m => m.boss) || {}).home || F.down || free[0] : null;
  F.key = key; F.t1 = t1; return (HWWF[f] = F);
}
function hwwBuild(f) {
  const t = hwwSt(), F = hwwLayout(f), N = MW * MH, hs = (x, y, s) => h2(x, y, t.s + f * 37 + s);
  GR = new Uint16Array(N).fill(G.HWX_WDARK); OB = new Uint16Array(N).fill(O.HWX_WWALL); ZN = new Int16Array(N).fill(-1); BIN = new Int16Array(N).fill(-1); ROAD = new Uint8Array(N);
  LIGHTS.length = 0;
  const dig = (x, y, room) => { const k = K(x, y); if (OB[k] === 0 && GR[k] === G.HWX_TILEW) return; OB[k] = 0; GR[k] = room ? G.HWX_TILEW : G.HWX_WDARK; };
  for (let c = 0; c < F.w * F.h; c++) {
    const bx = DOX + (c % F.w) * DCW, by = DOY + ((c / F.w) | 0) * DCH_;
    if (F.cell[c] === '2') for (let y = 1; y <= 5; y++) for (let x = 1; x <= 6; x++) { if ((x === 1 || x === 6) && (y === 1 || y === 5) && hs(bx + x, by + y, 2) < .4) continue; dig(bx + x, by + y, 1); }
    if (F.cell[c] !== '0') dig(bx + 4, by + 3, 0);
    if (F.link[c] & 1) for (let x = 4; x <= DCW + 4; x++) dig(bx + x, by + 3, 0);
    if (F.link[c] & 2) for (let y = 3; y <= DCH_ + 3; y++) dig(bx + 4, by + y, 0);
  }
  // 地：蓋布（走上去沒聲音）、碎瓷（嘩啦響）；房裡靠牆一堆堆蓋著布的東西
  for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) {
    const k = K(x, y); if (OB[k]) continue; const r = hs(x, y, 5);
    if (r < .16) GR[k] = G.HWX_CLOTHF; else if (r > .9 && GR[k] === G.HWX_WDARK) GR[k] = G.HWX_SHARD;
  }
  for (let c = 0; c < F.w * F.h; c++) {
    if (F.cell[c] !== '2') continue; const bx = DOX + (c % F.w) * DCW, by = DOY + ((c / F.w) | 0) * DCH_;
    for (let y = 1; y <= 5; y++) for (let x = 1; x <= 6; x++) {
      const k = K(bx + x, by + y); if (OB[k] || x === 4 || y === 3 || !(y === 1 || y === 5)) continue;
      const r = hs(bx + x, by + y, 3); if (r < .2) { OB[k] = O.HWX_PILE; OVAR[k] = r < .08 ? 1 : 0; }
    }
  }
  const at = (c, o, dx, dy, v) => { const [x, y] = cellXY(c), k = K(x + (dx || 0), y + (dy || 0)); OB[k] = o; if (v !== undefined) OVAR[k] = v; };
  at(F.up, O.HWX_WUP); if (f < 3 && F.down) at(F.down, O.HWX_WDN);
  for (const rm of F.rooms) if (rm.k === 'chest') OB[chestK(rm)] = O.CHEST;
  if (F.voice && !t.said[f + ':' + t.c]) at(F.voice, O.HWX_VOICE, 1, -1, f - 1);
  else if (F.voice) at(F.voice, O.HWX_PILE, 1, -1, 1);
  if (f === 3 && !t.boss) at(F.bossAt, O.HWX_FIRSTO, 0, -1);
  else if (f === 3 && t.end === 'rest') at(F.bossAt, O.HWX_PILE, 0, -1, 1);
}
function hwwInit(f) {
  const F = hwwLayout(f);
  for (const m of F.mons) {
    if (m.boss) continue;
    const [hx, hy] = cellXY(m.home), route = m.mode === 'patrol' && m.route ? m.route.map(cellXY) : null;
    m.foes.forEach((id, i) => {
      const p = i ? freeNear(hx, hy) : [hx, hy]; if (!p) return;
      const e = spawnFoe(id, p[0], p[1]); Object.assign(e, { dun: 1, grp: 'w' + m.g, hx: p[0], hy: p[1], ri: 1, boss: 0, gold: 0 }); if (route) e.route = route;
    });
  }
  for (const rm of F.rooms) {
    if (rm.k !== 'chest') continue; const items = [{ id: 'gold', n: rm.d.silver || 12 }];
    items.push(rnd() < .5 ? { id: 'hwx_oldpart', n: 1 } : { id: 'hwx_wrap', n: 1 });
    S.cont[chestK(rm)] = { items, lock: 0, lock0: 0, z: -1, free: 0, holy: 0, evid: 0 };
  }
}
for (const f of [1, 2, 3]) MAPS['hwx_w' + f] = { name: '廢料井・' + HWW_FN[f - 1], build: () => hwwBuild(f), init: () => hwwInit(f), ground: hwxWellGround, key: () => 'hwx_w:' + hwwSt().s + ':' + hwwSt().c + ':' + f,
  tick: () => { const t = hwwSt(); t.n = Math.max(0, t.n - HWW_N.decay); } };

/* ---------- 動靜 ---------- */
function hwwNoise(n, why) {
  if (!hwxInW() || P._away) return; const t = hwwSt(), f = hwxForce('noise'); if (f !== undefined) t.n = f;
  t.n = Math.min(HWW_N.max, t.n + n);
  if (t.n >= HWW_N.max) {
    t.n = HWW_N.after; t.wake = (t.wake || 0) + 1;
    log(`太吵了——${why || '你的動靜'}在瓷磚牆之間來回撞。整層的東西一起醒了。`, 'bad');
    const seen = new Set(); for (const e of S.ents) if (!e.dead && e.dun && e.k === 'mon' && !seen.has(e.grp)) { seen.add(e.grp); dunAlert(e); }
    if (hwwF() === 3 && !hwwSt().boss) hwwBossWake('他被你吵醒了');
    UI.stopAuto();
  }
}
const hwwRun = () => !!(typeof auto !== 'undefined' && auto) || !!(typeof held !== 'undefined' && held && performance.now() - heldT0 > 350);
function hwwStepped() {
  const g = GR[K(P.x, P.y)], t = hwwSt();
  const n = g === G.HWX_CLOTHF ? 0 : g === G.HWX_SHARD ? HWW_N.shard : hwwRun() ? HWW_N.run : HWW_N.walk;
  if (n) hwwNoise(n, g === G.HWX_SHARD ? '碎瓷嘩啦一聲' : '你跑起來的腳步');
  void t;
  const o = OB[K(P.x, P.y)], f = hwwF();
  if (o === O.HWX_WUP) return UI.choice(f === 1 ? '往上的繩梯' : '往上', f === 1 ? '繩梯通到井口，上去就是工坊的廢料場。' : '回到' + HWW_FN[f - 2] + '。', [[f === 1 ? '爬上去' : '上去', f === 1 ? hwwOut : () => hwwGo(f - 1, 'down')], ['留下']]);
  if (o === O.HWX_WDN) return UI.choice('往下的井道', '再往下，更暗、更靜。', [['下到' + HWW_FN[f], () => hwwGo(f + 1, 'up')], ['留下']]);
}
{ const ST0 = strike; strike = function (e, o) { const d = ST0(e, o); if (hwxInW()) hwwNoise(HWW_N.hit, '打起來的聲音'); return d; }; }
{ const IO0 = interactObj; interactObj = function (x, y) {
  if (hwxInW() && OB[K(x, y)] === O.CHEST && S.cont[K(x, y)] && S.cont[K(x, y)].items.length) { const w = countItem('hwx_wrap') > 0; hwwNoise(w ? HWW_N.wrapChest : HWW_N.chest, w ? '' : '箱蓋嘎吱一聲'); if (w) log('你拿裹布包著箱蓋，慢慢掀開。'); }
  return IO0(x, y);
}; }
// 狀態列：動靜條（顯眼）
{ const ST0 = stirTags; stirTags = function () {
  const r = ST0(); if (!hwxInW()) return r; const n = hwwSt().n, p = Math.round(n / HWW_N.max * 100), c = p >= 70 ? '#ff6a4a' : p >= 40 ? '#f2b441' : '#9bd0c0';
  return r + `<span class="stirl hwxnoise" style="color:${c};font-weight:bold" data-tip="跑、打、開箱都有聲音；滿了整層的東西一起醒。蓋布上走沒聲音、碎瓷上最響；帶著裹布開箱小聲。">動靜 <span style="display:inline-block;width:90px;height:9px;border:1px solid ${c};vertical-align:middle;background:linear-gradient(90deg,${c} ${p}%,rgba(0,0,0,.4) ${p}%)"></span> ${Math.floor(n)}／${HWW_N.max}</span>`;
}; }

/* ---------- 拼起來的：打散一隻，散件去找別的拼 ---------- */
KILL_HOOKS.push((e) => {
  if (!hwxInW() || e.k !== 'mon') return;
  hwwNoise(HWW_N.kill, '倒下的聲音');
  if (HWW_ASM.has(e.mon) && S.ents.some(o => !o.dead && o !== e && HWW_ASM.has(o.mon))) {
    const b = spawnFoe('hwx_bits', e.x, e.y); Object.assign(b, { dun: 1, grp: 'wbits' + S.t, hx: e.x, hy: e.y, ri: 1, gold: 0, hwxBits: 1, aw: 0 });
    log(`${FOE[e.mon].name}散了。地上的散件喀啦喀啦，往別的東西那邊爬過去。`, 'bad');
  }
  if (e.mon === 'hwx_first') hwwEnd('kill');
});
{ const DM0 = dunMonTurn; dunMonTurn = function (e) {
  if (!e.hwxBits) return DM0(e);
  const t = S.ents.filter(o => !o.dead && o !== e && HWW_ASM.has(o.mon)).sort((a, b) => mdist(a, e) - mdist(b, e))[0]; if (!t) return;
  if (mdist(t, e) <= 1) {   // 拼上去：變成一團
    e.dead = 1; e.hp = 0; S.ents.splice(S.ents.indexOf(e), 1);
    const was = FOE[t.mon].name; t.mon = 'hwx_heap'; t.mhp = FOE.hwx_heap.hp; t.hp = Math.min(t.mhp, t.hp + 40); t.pi = 0;
    if (VIS[K(t.x, t.y)]) { log(`散件爬上${was}，喀啦喀啦拼成了一大團。`, 'bad'); UI.emote(t, '!'); }
    return;
  }
  if (e.mv = !e.mv) stepTo(e, t.x, t.y);
}; }

/* ---------- 還會說話的（不是敵人） ---------- */
const HWW_VOICE = [
  { say: '「……你走路很輕。很好。這裡的東西，一吵就醒。」\n「我上不去了。外村有個老鍾，這顆扣子是他當年給我縫上的。替我還給他，說我還記得。」', give: 'hwx_button' },
  { say: '「別怕，我不動。」\n「井底那個，是樓主的頭一個客人。他叫季鳴。換到後來，大家都只叫他編號。你下去，要是他還醒著——叫他的名字。」\n「這封信，給外村的啞姑。她看得懂。」', give: 'hwx_letter', name: 1 }
];
Object.assign(ODEF[O.HWX_VOICE], {
  use(x, y, k) {
    const f = hwwF(), V = HWW_VOICE[f - 1], t = hwwSt(); if (!V) return;
    UI.choice('還會說話的', '布底下的聲音很輕，像怕吵醒誰。\n\n' + V.say, [['收下，答應他', () => {
      t.said[f + ':' + t.c] = 1; addItem(V.give, 1); if (V.name) { t.name = 1; }
      mapSet(k, O.HWX_PILE, 1); log(`你收下了${ITEMS[V.give].n}。布底下的東西不再出聲了。`, 'good'); UI.refresh();
    }], ['離開']]);
  },
  hint() { return hwxHint('聽他說'); }
});
Object.assign(ODEF[O.HWX_PILE], { use() { UI.info('換下來的東西', ODEF[O.HWX_PILE].t + '\n你沒有掀開。'); }, hint() { return hwxHint('看一眼'); } });

/* ---------- 第一個換的人：打，或替他做最後一件事 ---------- */
O.HWX_FIRSTO = 6522;
ODEF[O.HWX_FIRSTO] = { n: '第一個換的人', b: true, s: false, l: 0, t: '' };
{ const BR0 = buildRoadSprites; buildRoadSprites = function () { BR0(); defObj(O.HWX_FIRSTO, 16, 20, 2, 2, (g, v, f) => { R(g, 'rgba(20,20,20,.22)', 2, 18, 12, 2); PX(g, HWX_SPR.first.map(r => r.slice(0, 16)), HWX_PAL.first, 0, 2 + (f ? 1 : 0)); }); }; }
function hwwBossWake(why) {
  const t = hwwSt(), F = hwwLayout(3), [bx, by0] = cellXY(F.bossAt), by = by0 - 1, k = K(bx, by); if (t.boss) return;
  t.boss = 1; if (OB[k] === O.HWX_FIRSTO) mapSet(k, 0);
  const e = spawnFoe('hwx_first', bx, by); Object.assign(e, { dun: 1, grp: 'wboss', hx: bx, hy: by, ri: 1, boss: 1, gold: 30, clear: 'hwx_well', aw: 1, deep: 1 });   // deep：不算破曉的清窟（fac.js 只認 data.js 的地城）
  e.inv.push({ id: 'hwx_oldpart', n: 2 }, { id: 'hwx_notes', n: 1 });
  log(`${why}。第一個換的人站了起來，三隻不一樣的手一起抬起。`, 'bad'); UI.stopAuto();
}
function hwwEnd(how) {
  const t = hwwSt(); if (t.end) return; t.end = how;
  for (const q of S.quests) if (q.status === 'active' && q.hwx === (how === 'kill' ? 'wkill' : 'wrest')) { q.prog = 1; q.status = 'done'; log(`委託「${q.title}」達成，回去找${DEF[q.giver].n}。`, 'good'); }
  if (how === 'kill') log('第一個換的人倒下了。井底一下子靜得什麼也聽不見。', 'good');
}
Object.assign(ODEF[O.HWX_FIRSTO], {
  use(x, y, k) {
    const t = hwwSt();
    UI.choice('第一個換的人', '他靠著白瓷磚牆坐著，個子很高，全身都是接縫。三隻手，三種顏色。\n「……你也是來換的嗎。」他的聲音很慢。「我換到後來，不知道哪一塊是我。」'
      + (t.name ? '\n\n你記得上面那個說的：他叫季鳴。' : '\n\n（他好像在等一個名字。上一層有個還會說話的，也許知道。）'), [
      ['動手', () => hwwBossWake('你先動了手')],
      [t.name ? '叫他「季鳴」，替他做最後一件事' : '（你不知道他叫什麼）', t.name ? () => hwwRest(k) : null],
      ['離開']]);
  },
  hint() { return hwxHint('看他'); }
});
function hwwRest(k) {
  const t = hwwSt(); passTime(20, { safe: 1 }); t.boss = 1; hwwEnd('rest');
  mapSet(k, O.HWX_PILE, 1); addItem('hwx_oldpart', 1); addItem('hwx_notes', 1);
  log('「季鳴。」你叫了一聲。他停了很久，點點頭。最後只要你拆掉布角上的編號、替他把布蓋好。他把一本泡過水的小冊子和一塊舊部件推到你手邊，就不再動了。', 'good');
  UI.refresh();
}

/* ---------- 進出 ---------- */
function hwwEnter() {
  if (S.over || S.arrest) return; passTime(8, { safe: 1 }); if (S.over) return;
  const t = hwwSt(), c = hwwCycle();
  if (t.c !== c) { t.c = c; t.said = {}; if (!t.end) t.boss = 0; if (S.maps) for (const g of [1, 2, 3]) delete S.maps['hwx_w' + g]; }
  t.n = 0; gotoMap('hwx_w1', ...cellXY(hwwLayout(1).up)); loreAdd('c_hwx_well', '下了廢料井');
  log('你順著繩梯下到廢料井。白瓷磚，蓋布，很靜。一點聲音都會傳得很遠。', 'sys');
  if (!lightVal()) log('井裡很暗，只看得見身邊兩格。', 'bad');
}
function hwwGo(f, end) { passTime(5, { safe: 1 }); const F = hwwLayout(f); gotoMap('hwx_w' + f, ...cellXY(end === 'down' ? F.down : F.up)); log(`你到了${HWW_FN[f - 1]}。`, 'sys'); }
function hwwOut() { passTime(6, { safe: 1 }); hwwSt().n = 0; gotoMap('sanshen', HWW_AT[0], HWW_AT[1] + 1); log('你爬出井口。廢料場的白布在風裡一鼓一鼓。', 'sys'); save(); UI.refresh(); }
Object.assign(ODEF[O.HWX_WELL], {
  use() { UI.choice('廢料井', '工坊廢料場角落的一口井，蓋板掀開一半，一條繩梯垂下去。換骨樓換下來的東西，幾十年都倒在下面。\n\n下面很靜——跑、打、開箱都有聲音，聲音大了，整層的東西會一起醒。', [...xsIn('下井', hwwEnter), ['離開']]); },
  hint() { return hwxHint('下井'); }
});
{ const DR0 = dunRecall; dunRecall = function () { if (hwxInW()) { hwwOut(); return true; } if (hwxInT()) { hwxTOut(); return true; } return DR0(); }; }
{ const MS0 = mapStepped; mapStepped = function () {
  if (!S || !(hwxInT() || hwxInW())) return MS0();
  if (S.over || S.arrest || PANEL) return;
  if (hwxInT()) return hwxTStepped();
  return hwwStepped();
}; }
// 小地圖：井 9×5 格，照整塊畫
{ const BM0 = buildMini; buildMini = function () {
  if (!(typeof CUR_MAP === 'string' && /^hwx_w\d$/.test(CUR_MAP))) return BM0();
  const w = DOX + HWW_SZ.grid[0] * DCW + 2, h = DOY + HWW_SZ.grid[1] * DCH_ + 2, [c, g] = mkc(w, h);
  g.fillStyle = '#0a0b0b'; g.fillRect(0, 0, w, h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const k = K(x, y); if (!SEEN[k]) continue; g.fillStyle = OB[k] === O.HWX_WWALL ? '#3a3c3a' : OB[k] === O.HWX_VOICE ? '#e8e6de' : miniCol(k); g.fillRect(x, y, 1, 1); }
  MINI_BASE = c; MINI_G = g; if (mini.width !== w || mini.height !== h) { mini.width = w; mini.height = h; }
  if (S && P) drawMini();
  if (typeof drawMiniLab === 'function') drawMiniLab();   // 清掉上一張圖的建築字（see.js 的字層）
}; }

/* ---------- 視野：塔裡點著燈，看得遠；井裡照舊黑 ---------- */
let HWX_LF = null;
function hwxLightMap() {
  HWX_LF = new Float32Array(MW * MH);
  for (const L of LIGHTS) { const R0 = L.r + 1.5; for (let y = Math.max(0, L.y - 6); y <= Math.min(MH - 1, L.y + 6); y++) for (let x = Math.max(0, L.x - 6); x <= Math.min(MW - 1, L.x + 6); x++) { const v = 1 - Math.hypot(x - L.x, y - L.y) / R0; if (v > HWX_LF[K(x, y)]) HWX_LF[K(x, y)] = v; } }
}
{ const DS0 = dunSee; dunSee = function () {
  if (!hwxInT()) return DS0();
  const r = 12, key = mapId() + ',' + P.x + ',' + P.y + ',t'; if (key === VIS_KEY) return;
  VIS_KEY = key; VIS.fill(0); let fresh = 0;
  for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
    const x = P.x + dx, y = P.y + dy; if (!inb(x, y) || dx * dx + dy * dy > r * r + r || !los(P.x, P.y, x, y)) continue;
    const k = K(x, y); VIS[k] = 1; if (!SEEN[k]) { SEEN[k] = 1; fresh = 1; if (typeof miniPaint === 'function') miniPaint(k); }
  }
  if (fresh) S.seen = seenPack();
}; }
{ const DD0 = dunDark; dunDark = function (now, pp, x0, y0, x1, y1) {
  if (hwxInW()) { DD0(now, pp, x0, y0, x1, y1); return hwwBar(now, pp); }
  if (!hwxInT() || !HWX_LF) return DD0(now, pp, x0, y0, x1, y1);
  const f = hwxTF();
  if (f === 4) hwxBeamFx(now);
  if (f === 5) hwxLockFx(now);
  const w = x1 - x0 + 1, h = y1 - y0 + 1, r = 12.5;
  if (!DKC || DKC.width !== w || DKC.height !== h) [DKC, DKG] = mkc(w, h);
  const img = DKG.createImageData(w, h), d = img.data;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const k = K(x0 + x, y0 + y), i = (y * w + x) * 4, dd = Math.hypot(x0 + x - P.x, y0 + y - P.y) / r;
    d[i] = 20; d[i + 1] = 12; d[i + 2] = 4; d[i + 3] = VIS[k] ? Math.min(170, (40 + dd * dd * 110) * (1 - HWX_LF[k] * .8)) : SEEN[k] ? 205 : 255;
  }
  DKG.putImageData(img, 0, 0);
  vg.imageSmoothingEnabled = true; vg.drawImage(DKC, x0 * 16 - camx, y0 * 16 - camy, w * 16, h * 16); vg.imageSmoothingEnabled = false;
  vg.globalCompositeOperation = 'lighter';
  for (const Lt of LIGHTS) {
    if (Lt.x < x0 - 4 || Lt.x > x1 + 4 || Lt.y < y0 - 4 || Lt.y > y1 + 4 || !SEEN[K(Lt.x, Lt.y)]) continue;
    const cx = Lt.x * 16 + 8 - camx, cy = Lt.y * 16 + 2 - camy, rr = Lt.r * 13 * (1 + Math.sin(now / 170 + Lt.x * 3) * .04), gr = vg.createRadialGradient(cx, cy, 0, cx, cy, rr);
    gr.addColorStop(0, 'rgba(255,190,90,.3)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); vg.fillStyle = gr; vg.fillRect(cx - rr, cy - rr, rr * 2, rr * 2);
  }
  if (f === 4) hwxBeamFx(now, 1);
  vg.globalCompositeOperation = 'source-over';
}; }
// 四層：光束（暗之前畫一次，暗之後疊一層亮的）
function hwxBeamFx(now, glow) {
  const b = hwxBeam(4), [ex, ey] = hwxAt(4, 'E')[0], pts = [[ex, ey], ...b.path]; if (b.hit) pts.push(hwxAt(4, 'R')[0]);
  vg.strokeStyle = glow ? `rgba(255,240,170,${.35 + Math.sin(now / 120) * .1})` : 'rgba(255,244,192,.85)'; vg.lineWidth = glow ? 5 : 2; vg.beginPath();
  pts.forEach(([x, y], i) => { const sx = x * 16 + 8 - camx, sy = y * 16 + 6 - camy; if (i) vg.lineTo(sx, sy); else vg.moveTo(sx + 6, sy); }); vg.stroke(); vg.lineWidth = 1;
}
// 五層：要出手的地方紅一片
function hwxLockFx(now) {
  const st = hwxTSt(5); if (st.done) return; const ph = hwxLockPh(st); if (ph === 'gap') return;
  const [ox, oy] = HWX_TO, a = ph === 'fire' ? .55 : .22 + Math.sin(now / 90) * .1;
  for (let y = oy + 3; y <= oy + 7; y++) for (let x = ox + 7; x <= ox + 24; x++) if (hwxStruck(st, x, y)) R(vg, `rgba(255,70,40,${a})`, x * 16 - camx + 1, y * 16 - camy + 1, 14, 14);
}
// 井：頭上一條小動靜條（狀態列另有大的）
function hwwBar(now, pp) {
  const n = hwwSt().n / HWW_N.max, x = Math.round(pp[0] * 16 - camx) - 2, y = Math.round(pp[1] * 16 - camy) - 12;
  R(vg, '#0d141a', x, y, 20, 4); R(vg, n >= .7 ? '#ff6a4a' : n >= .4 ? '#f2b441' : '#9bd0c0', x + 1, y + 1, Math.round(18 * n), 2);
}

/* ---------- 委託、交東西、做東西（頭上的按鈕） ---------- */
Object.assign(HB, { hwx_tq: ['hwx_badge', '試煉塔'], hwx_appr: ['hwx_badge', '帶他下去'], hwx_wq: ['hwx_wrap', '井底的事'], hwx_give: ['hwx_button', '交託付的東西'], hwx_brace: ['hwx_brace', '打護手'], hwx_lamp: ['hwx_mirror', '照圖紙做燈'] });
const hwxQ = (tag) => S.quests.find(q => q.hwx === tag && q.status !== 'claimed');
function hwxTQ(e) {
  const s = hwxS(), q = hwxQ('tower');
  if (q && q.status === 'done') {
    q.status = 'claimed'; P.gold += q.reward; s.badge = 1; addItem('hwx_badge', 1); facRep('tiangong', 5, '過了千機試煉塔'); S.stats.bounties = (S.stats.bounties || 0) + 1;
    if (s.appr) { P.gold += 10; log('閣主多塞了你 10 兩：「小六那孩子也是你帶下來的吧。」', 'good'); }
    log(`你交了試煉塔的委託：${q.reward} 兩、一塊試塔銅牌。`, 'good'); UI.refresh();
    return '「千機鎖停了？好，好。這塊牌子你收著——奇肱國的人看見它，就知道你上過塔。」';
  }
  if (q) return '「頂層的千機鎖，不流血的。看清楚它什麼時候喘氣。」' + (s.appr ? '' : '「……還有，上一個上去的學徒還沒下來。」');
  if (s.badge) return '「塔每旬重擺。銅榜上你的名字別給人擠下去。」';
  s.key = 1; S.quests.push({ id: 'hwx' + (++S.uid), town: 'huiyao', giver: e.def, kind: 'kill', enemy: 'hwx_lock', need: 1, prog: 0, status: 'active', taken: day(), reward: 60, fm: 1, hwx: 'tower', dun: 'hwx_tower',
    title: '讓千機鎖停下來', where: '奇肱國・千機試煉塔頂層' });
  log('你接下委託「讓千機鎖停下來」，拿到了試煉塔的鑰匙。', 'good'); UI.refresh();
  return '「試煉塔的鑰匙給你。五層，一層一道題、一場打。上一個上去的學徒還沒下來——順路的話，看一眼。」';
}
function hwxWQ(e) {
  const t = hwwSt(), kill = e.def === 'ss3_smith', tag = kill ? 'wkill' : 'wrest', q = hwxQ(tag);
  if (q && q.status === 'done') {
    q.status = 'claimed'; P.gold += q.reward; S.stats.bounties = (S.stats.bounties || 0) + 1;
    if (kill) { facRep('huangu', 3, '收拾了井底'); log(`老鉤付了 ${q.reward} 兩。`, 'good'); } else { hwxS().wc++; addItem('ss3_shell', 1); log(`老鍾給了你 ${q.reward} 兩，還有一塊三足龜甲：「外村沒什麼好東西，這個你拿著。」`, 'good'); }
    UI.refresh(); return kill ? '「好。那口井以後清得動了。」' : '「季鳴……他小時候跟我一起放過牛。謝謝你。」';
  }
  if (q && t.end) { q.status = 'claimed'; UI.refresh(); return kill ? '「你讓他歇著了？……井底那堆東西還在，我還得找人清。算了。」' : '「你把他打倒了。……我知道。總得有人做。」他沒再說話。'; }
  if (q) return kill ? '「井底那個大的，三隻手的。打倒他，帶點能用的上來。」' : '「別吵醒他。要是他還醒著，替他做最後一件事。」';
  if (t.end) return kill ? '「井底清過了。」' : '「井底靜了。」';
  S.quests.push({ id: 'hwx' + (++S.uid), town: 'huiyao', giver: e.def, kind: 'kill', enemy: 'hwx_first', need: 1, prog: 0, status: 'active', taken: day(), reward: kill ? 45 : 30, fm: 1, hwx: tag, dun: kill ? 'hwx_well' : 'hwx_rest',
    title: kill ? '收拾井底那個' : '讓井底那個歇著', where: '三身國・廢料井井底' });
  if (!kill) addItem('hwx_wrap', 2);
  log(`你接下委託「${kill ? '收拾井底那個' : '讓井底那個歇著'}」。`, 'good'); UI.refresh();
  return kill ? '「廢料井底下有個東西，樓主的頭一個客人。換到最後不像人了，擋著我們倒廢料。打倒他。」' : '「井底那個，是我小時候的朋友。換骨樓的人要清井，要把他當廢料打散。你先下去——別吵醒他，替他做最後一件事。這兩塊布你帶著，開箱的時候裹著，聲音小。」';
}
function hwxGive(e) {
  const id = e.def === 'ss3_old' ? 'hwx_button' : 'hwx_letter'; if (!countItem(id)) return '「……」';
  takeItems(id, 1); hwxS().wc++; P.gold += 12; lawDeed('alms', true);
  if (id === 'hwx_button') { addItem('ss3_bath', 2); log('老鍾把骨扣握在手心，很久沒說話。他塞給你 12 兩和兩包藥浴包。', 'good'); return '「……這是我縫的。他還記得。」'; }
  addItem('qg_jade', 1); log('啞姑拆開信看了很久，摺好收進懷裡。她塞給你 12 兩和一塊文玉。', 'good'); return '（啞姑看著你，點了點頭，又點了點頭。）';
}
function hwxBraceMake() {
  if (countItem('hwx_oldpart') < 2) return '「井底的舊部件，兩件。拿來我就打。」';
  if (P.gold < 20) return '「工錢 20 兩。」';
  takeItems('hwx_oldpart', 2); P.gold -= 20; addItem('hwx_brace', 1); passTime(60, {}); log('肢娘拿兩件舊部件打了一副舊件護手（20 兩）。', 'good'); UI.refresh();
  return '「舊的東西關節順。戴上就是，不動刀。」';
}
function hwxLampMake() {
  const need = [['hwx_blue', 1], ['qg_gear', 3], ['qg_spring', 2], ['hwx_cog', 1]], miss = need.filter(([id, n]) => countItem(id) < n);
  if (miss.length) return `「圖紙我看得懂。還差：${miss.map(([id, n]) => ITEMS[id].n + ' ×' + n).join('、')}。」`;
  for (const [id, n] of need) takeItems(id, n); addItem('hwx_mirror', 1); passTime(120, {}); log('阿雙照圖紙做了一盞銅鏡燈。', 'good'); UI.refresh();
  return '「這燈我做了一輩子也想不到。拿去。」';
}
WK_TALK.push((e) => {
  const d = e.def, s = hwxS(), out = [];
  if (d === 'qg_boss' || d === 'qg_scribe') { const q = hwxQ('tower'); out.push({ act: 'hwx_tq', label: '試煉塔', extra: q ? (q.status === 'done' ? '交委託' : '頂層的千機鎖') : s.badge ? '你上過塔了' : '接委託・拿鑰匙' }); }
  if (d === 'hwx_appr') out.push({ act: 'hwx_appr', label: '帶他下去', extra: '一層層走下去' });
  if (d === 'ss3_old' || d === 'ss3_smith') { const q = hwxQ(d === 'ss3_smith' ? 'wkill' : 'wrest'); out.push({ act: 'hwx_wq', label: '井底的事', extra: q ? (q.status === 'done' ? '交委託' : '廢料井井底') : '接委託' }); }
  if ((d === 'ss3_old' && countItem('hwx_button')) || (d === 'ss3_mute' && countItem('hwx_letter'))) out.push({ act: 'hwx_give', label: '交託付的東西', extra: d === 'ss3_old' ? '骨扣' : '信' });
  if (d === 'ss3_limb') out.push({ act: 'hwx_brace', label: '打舊件護手', extra: `舊部件 ${countItem('hwx_oldpart')}／2・20 兩`, dis: countItem('hwx_oldpart') < 2 });
  if (d === 'qg_shuang' && countItem('hwx_blue')) out.push({ act: 'hwx_lamp', label: '照圖紙做燈', extra: '齒輪 3・發條 2・千機芯輪 1' });
  return out;
});
Object.assign(WK_ON, {
  hwx_tq(e) { this.line = hwxTQ(e); },
  hwx_appr(e) { hwxS().appr = 1; const i = S.ents.indexOf(e); if (i >= 0) S.ents.splice(i, 1); headClose(); log('肱小六跟在你後頭，貼著牆一層層走了下去，出了塔門一溜煙跑回總閣。', 'good'); UI.refresh(); },
  hwx_wq(e) { this.line = hwxWQ(e); }, hwx_give(e) { this.line = hwxGive(e); }, hwx_brace() { this.line = hwxBraceMake(); }, hwx_lamp() { this.line = hwxLampMake(); }
});
// 樓主：井底的結局之後，他說的話不同
// 交談插話用自己的骰子（時間加次數的雜湊），不抽規則那條亂數：tests/lines.js 規定交談這一路抽規則亂數的次數不能因為多了情境話而變
const hwxTR = () => h2(S.t, (hwxTR.n = (hwxTR.n | 0) + 1), 6599), hwxTP = (a) => a[Math.floor(hwxTR() * a.length)];
{ const TL0 = talkLine; talkLine = function (e) {
  const end = S && S.hwx && S.hwx.well && S.hwx.well.end;
  if (end && e && e.def === 'ss3_lord' && !P.wanted && hwxTR() < .6) return end === 'rest' ? hwxTP(['「你叫了他的名字？……我自己都忘了他叫什麼。」', '「季鳴的手，是我換的第一雙。謝謝你讓他歇著。」']) : hwxTP(['「井底那個，你替我收拾了。……也好，他早就不認得我了。」', '「第一個換的人倒下了。我以為我會難過。」']);
  return TL0(e);
}; }
// 東西的用法：讀筆記、點銅鏡燈
LIGHT_NAME.hwx_mirror = '銅鏡燈';
{ const U0 = useItem; useItem = function (idx) {
  const it = P.inv[idx];
  if (it && it.id === 'hwx_notes') { loreAdd('c_hwx_lord', '讀了樓主的舊筆記'); log('你讀完樓主的舊筆記，闔上了。'); return; }
  if (it && it.id === 'hwx_mirror') { lightAdd('hwx_mirror', 3, 360); log('你上緊發條，銅鏡燈亮了，一束光照出去老遠。', 'good'); passTime(2, {}); return; }
  if (it && it.id === 'hwx_wrap') return log('裹布帶在身上就好：開箱的時候拿它裹著蓋子。');
  return U0(idx);
}; }
// 試過塔的人：修機關多給工錢
{ const PD0 = qgPzDone; qgPzDone = function (i) { const r = PD0(i); if (hwxS().badge) { P.gold += 2; log('（你有試塔銅牌，管試機的多給你 2 兩。）', 'good'); } return r; }; }

/* ---------- 外景：奇肱國的銅塔與銅榜、三身國的井 ---------- */
{ const B0 = MAPS.qigong.build; MAPS.qigong.build = function () { B0(); const [x, y] = HWX_TOWER_AT; OB[K(x, y)] = O.HWX_TOWER; OB[K(x + 1, y)] = O.WIDE; OB[K(...HWX_BOARD_AT)] = O.HWX_BOARD; }; }
MAPS.qigong.marks.push(['試煉塔', 66, 20]);
{ const B0 = MAPS.sanshen.build; MAPS.sanshen.build = function () { B0(); OB[K(...HWW_AT)] = O.HWX_WELL; }; }
if (MAPS.sanshen.marks) MAPS.sanshen.marks.push(['廢料井', 24, 29]);

/* ---------- 說明 ---------- */
hwxHelp('奇肱國', [
  ['千機試煉塔', `總閣東北的銅塔。找閣主或左書記接委託拿鑰匙（天工盟 ${HWX_TC.enterRep} 也行）。五層各一道題再一場打；解得漂亮守關的不動。頂層千機鎖：別站紅格，趁空檔扳亮著的扳手。每旬重擺，銅榜排名`]]);
hwxHelp('三身國', [
  ['廢料井', '廢料場的井，三層。上方「動靜」條：跑、碎瓷、打、開箱都響，滿了整層醒；蓋布上沒聲。打散的會爬去拼。井底那個：老鉤要打倒，老鍾要讓他歇著（問出名字），只成一個']]);
// 狀態列：塔裡燈火通明，不寫「漆黑」
{ const LT0 = lightTags, HWX_LT = new RegExp('<span class=.tag.[^>]*>(?:照明 \\d+・視野 \\d+|漆黑・視野 \\d+)</span>');
  lightTags = function () { if (!hwxInT()) return LT0(); return LT0().replace(HWX_LT, '<span class="tag" style="color:#f2c46a" data-tip="試煉塔每層牆上都點著銅燈，看得清整層。">銅燈通明・視野 12</span>'); }; }
