'use strict';
/* V2-UA 北山的兩座地城（第 35 批）。
 * 一、凍兵道（單狐，冰牆牆腳 (70,4) 的裂隙；圖 bsxd1–3，照 dun_tomb.js 用 dun_gen 生成、中型三層、七天換一輪）：牆裡埋著的舊兵道。
 *   只有這裡才有：滑冰地（踩上去一路滑到撞牆、撞東西才停；有的房整間是滑冰謎題，箱子要靠撞停才搆得到，生成時用滑行的走法驗過拿得到、出得來）；
 *   冰裡封著的東西（敲開 30 分、會出聲：附近的怪全醒；裡頭可能是兵屍（冰髓、銀子）、箱子、也可能是還活著的凍兵）。
 *   怪：凍兵（慢、硬、成排）、冰蝨（成群；身上有火把就怕，六成會退開）；首領凍將（〈凍地〉把你身邊結成冰、重擊把你推著滑）。
 *   獎：舊玄武甲（首領）、冰髓（兵屍、箱子）、凍將令旗（首領；交給鎮北將軍換玄武聲望）。委託：鎮北將軍當面給（「牆腳有聲音」）。
 * 二、子神裂口（寒淵 (83,37) 的封樁裂口；圖 bsxz，手繪大室）：十二神墜之一「子」落下的地方。大母點頭（過了冰試或北海冰部聲望 15）才開封；祀者勸你別去。
 *   只有這裡才有：幾乎全黑（火把、提燈合起來最多照明 1，冰部的冰燈照常 +2）；啃糧的（被兩群以上子鼠貼著，每一回合背包裡的吃的少一份）；
 *   牆上密密的鼠洞，子鼠一直從離你近的洞裡出來（撞洞可以堵，十分鐘；洞太多堵不完，出去再進來又通了）。
 *   怪：子鼠群、盲鼬；首領子神殘影：本體在暗處——點著的燈台三格內、或你提著冰燈貼身時才打得到，否則兵器穿過影子。燈台要鯨脂或柴點。
 *   獎：子神骨片、鼠目石（護身，照明 +1）、見聞〈子神〉。委託：大母當面給。
 * 存檔 S.bsx.dun = { s 種子, c 輪次, fz {層:序:1 敲過}, boss 打過的輪次 }；S.bsx.rift = { open 開封, boss 打倒過, lit {格:1} }；委託在 S.quests。
 * 測試鉤：window.BSX_FORCE = { froze: 0 兵屍／1 箱子／2 活的 }。 */
function bsxS() {
  // 地城的種子缺了才抽：這支每次畫資訊列都會被叫到，每叫一次就抽一次的話，介面重畫幾次會影響玩法的亂數
  const s = S.bsx || (S.bsx = {}), D = { rift: { open: 0, boss: 0, lit: {} }, ev: {}, fest: {}, ice: {}, meet: {}, buff: {} };
  if (s.dun === undefined) s.dun = { s: (rnd() * 1e9) | 0, c: -1, fz: {}, boss: -1 };
  for (const k in D) if (s[k] === undefined) s[k] = D[k];
  return s;
}
const bsxF = (k) => (window.BSX_FORCE || {})[k];
const bsxHas = (id) => countItem(id) > 0;

/* ---------- 物品 ---------- */
const BSX_ITEMS = {
  bsx_jia: { n: '舊玄武甲', t: 'armor', v: 70, w: 5, slot: 'chest', armor: 6, ac: 'heavy', warm: 2, desc: '舊朝玄武軍的制式甲，黑漆鐵片一片壓一片，裡襯一層氈。凍在兵道裡幾百年，拿出來還是好甲。禦寒 2。' },
  bsx_sui: { n: '冰髓', t: 'material', v: 22, w: 0, desc: '冰牆最深處凍出來的藍白結晶，摸著不冰手，反而溫的。皮貨鋪、冰匠拿它縫進衣裡禦寒。' },
  bsx_qi: { n: '凍將令旗', t: 'quest', v: 0, w: 1, desc: '凍將手裡那面黑旗，龜蛇還看得出來。舊朝玄武軍的令旗——鎮北將軍會想要它。' },
  bsx_zigu: { n: '子神骨片', t: 'material', v: 45, w: 0, desc: '子神殘影散了之後留下的一片骨，又輕又硬，摸著有一點一點的溫度，像有心跳。' },
  bsx_shumu: { n: '鼠目石', t: 'valuable', v: 40, w: 0, slot: 'amulet', gift: 8, desc: '一粒暗紅的石頭，裡頭像有一隻眼睛在轉。戴在身上，黑地裡看得遠一點（照明 +1）。' }
};
for (const id in BSX_ITEMS) {
  const I = BSX_ITEMS[id]; ITEMS[id] = Object.assign({ ic: id }, I);
  SHL_DATA.ITEMS[id] = { name: I.n, g: I.n[0], wt: I.w, type: 'mat', desc: I.desc };
  if (I.slot) Object.defineProperty(SHL_DATA.BASES, id, { value: { name: I.n, slot: I.slot, g: I.n[0], ic: id, ac: I.ac, wt: I.w, armor: I.armor, warm: I.warm, val: I.v, plain: true, noLoot: true, desc: I.desc }, enumerable: false, writable: true, configurable: true });
}
MAPS.danhu.spec.push('bsx_sui');
Object.assign(SHL_LORE.CODEX, {
  c_bsx_dbd: { cat: '地理', title: '凍兵道', text: '冰牆裡埋著一條舊朝的兵道。牆是後來一層一層澆上去的冰，兵道就這麼封在裡頭，連同守道的兵。玄武軍說那是「前人的牆」。' },
  c_bsx_zishen: { cat: '天裂', title: '子神', text: '十二神墜，子居其首。寒淵的冰部說，子神落下的那一夜，北山所有的鼠都往淵邊跑，跑進冰裂就再沒出來。子神不吃人，吃的是人過冬的糧——所以冰部封了那道裂口。' }
});

/* ---------- 敵人 ---------- */
Object.assign(SHL_DATA.ENEMIES, {
  bsx_dongbing: { name: '凍兵', g: '凍', lv: 34, hp: 58, dmg: [7, 11], heavy: [16, 20], spd: 6, armor: 6, pat: ['atk', 'guard', 'atk', 'charge'], silver: [2, 6] },
  bsx_shi: { name: '冰蝨', g: '蝨', lv: 18, hp: 14, dmg: [3, 5], spd: 14, armor: 0, beast: true, pat: ['atk', 'atk', 'bleed'] },
  bsx_dongjiang: { name: '凍將', g: '將', lv: 55, hp: 230, dmg: [11, 15], heavy: [26, 32], spd: 8, armor: 6, boss: true, pat: ['atk', 'spell', 'charge', 'atk', 'guard'],
    spell: { name: '凍地', dmg: [5, 8] }, verbs: { spell: '把令旗往地上一頓', heavy: '一掌推過來' } },
  bsx_rats: { name: '子鼠群', g: '鼠', lv: 16, hp: 10, dmg: [2, 4], spd: 15, armor: 0, beast: true, pat: ['atk', 'atk', 'bleed'] },
  bsx_mangyou: { name: '盲鼬', g: '鼬', lv: 30, hp: 40, dmg: [6, 10], spd: 14, armor: 1, beast: true, pat: ['atk', 'bleed', 'atk', 'guard'] },
  bsx_zishen: { name: '子神殘影', g: '子', lv: 58, hp: 190, dmg: [10, 14], heavy: [22, 28], spd: 10, armor: 3, boss: true, pat: ['atk', 'drain', 'charge', 'atk', 'drain'] }
});
Object.assign(FOE_SPR, {
  bsx_dongbing: { head: 'helmet', hair: '#c8d4dc', skin: 3, pale: 1, body: 'armor', cloth: '#2e3a46', pants: '#1e262e', snowy: 1, hand: 'spear' },
  bsx_dongjiang: { head: 'helmet', plume: 1, hair: '#e8f2f6', skin: 3, pale: 1, body: 'armor', cloth: '#5a1e22', pants: '#10141a', snowy: 1, hand: 'flag', build: 'tall', beardStyle: 'full', scar: 1 },   // 第 36 批：盔上一撮紅纓、暗紅甲，跟青黑的凍兵一眼分得出
  bsx_shi: { bsx: 'louse' }, bsx_rats: { bsx: 'rats' }, bsx_mangyou: { bsx: 'weasel' }, bsx_zishen: { bsx: 'zishen' }
});
Object.assign(THREAT, { bsx_dongbing: ['……換……防……', '（冰殼喀喀地響）', '……口令……'], bsx_dongjiang: ['……誰准你……下牆……', '（令旗一頓，地上結了一層冰）'], bsx_zishen: ['（成千的爪子刮著冰）', '……糧……'] });

/* ======================= 凍兵道 ======================= */
SHL_DATA.DUNGEONS.bsx_dbd = { size: 'm', theme: 'tomb', floorNames: ['舊兵道', '凍營', '將台'],
  pool: { 1: [['bsx_dongbing', 'bsx_dongbing'], ['bsx_shi', 'bsx_shi', 'bsx_shi']], 2: [['bsx_dongbing', 'bsx_dongbing', 'bsx_dongbing'], ['bsx_shi', 'bsx_shi', 'bsx_shi', 'bsx_shi'], ['bsx_dongbing', 'bsx_shi']], 3: [['bsx_dongbing', 'bsx_dongbing', 'bsx_dongbing']] },
  boss: { foes: ['bsx_dongjiang'] }, fixed: [] };
const BSXD = SHL_DATA.DUNGEONS.bsx_dbd, BSXD_SZ = SHL_DATA.DUN_SIZE.m, BSXD_CNT = SHL_DATA.DUN_COUNT.m, BSXD_AT = [70, 4];
const bsxdCycle = () => Math.floor((S.t - 360) / 1440 / BSXD_SZ.reset);
const bsxdF = () => +mapId().slice(4);
const bsxInD = () => typeof CUR_MAP === 'string' && /^bsxd\d$/.test(CUR_MAP);
let BSX_ICED = new Set();   // 凍將結的冰（這一層、這一趟）
const bsxSlick = (k) => GR[k] === G.BSX_SLICK || BSX_ICED.has(k);
const BSXDF = {};
function bsxdLayout(f) {
  const d = bsxS().dun, key = d.s + ':' + d.c + ':' + f; if (BSXDF[f] && BSXDF[f].key === key) return BSXDF[f];
  const t1 = DLOOT[DLOOT.size.m[f - 1]], t2 = DLOOT[DLOOT.cap.m];
  const F = SHL_DUNGEN.gen({ w: BSXD_SZ.grid[0], h: BSXD_SZ.grid[1], open: BSXD_SZ.open, loop: BSXD_SZ.loop, minMain: BSXD_SZ.minMain, pool: BSXD.pool[f], nMon: BSXD_CNT.mon, minFromUp: DMON.minFromUp,
    boss: f === 3 ? BSXD.boss.foes : null, next: false, modeOf,
    content: { chest: 2, elite: 0, event: 1, gather: 0, trap: 1, rest: 0, lockP: DCH.lockP, upP: DCH.upP, eqP: DCH.eqP, loot: t1.eq, lootUp: t2.eq,
      silver: t1.silver, mats: t1.mats.filter(([id]) => ITEMS[id]), rare: t1.rare, rareUp: t2.rare, events: xsEvs('bei', f, d.s + d.c), traps: [XS_TRAP.bei], gatherList: [], fixed: [] } },
  (i) => h2(i, f * 7919 + d.c, d.s + 61));
  F.key = key; F.t1 = t1; F.t2 = t2; return (BSXDF[f] = F);
}
const bsxRoomOf = (c, F) => [DOX + (c % F.w) * DCW, DOY + ((c / F.w) | 0) * DCH_];
// 滑行：從 (x,y) 往 (dx,dy) 一路滑，回停下的格與停因（'out' 滑出冰面、'hit' 撞到 blk(k)）
function bsxSlideSim(x, y, dx, dy, blk) {
  for (let n = 0; n < 60; n++) {
    if (!bsxSlick(K(x, y))) return [x, y, 'out'];
    const nx = x + dx, ny = y + dy, nk = K(nx, ny);
    if (!inb(nx, ny) || blk(nk)) return [x, y, 'hit', nk];
    x = nx; y = ny;
  }
  return [x, y, 'hit', -1];
}
// 一間滑冰房（房裡的格）：從入口滑進來，能不能撞停在 goal 旁邊（goal 是箱子）；每個停得下來的地方都要出得去
function bsxPuzzleOk(cells, goal) {
  const inR = new Set(cells), blk = (k) => OB[k] !== 0, starts = [], seen = new Map(), exitOk = new Map();
  for (const k of cells) for (const [dx, dy] of DIRS) { const x = k % MW, y = (k / MW) | 0, bk = K(x - dx, y - dy); if (!inR.has(bk) && !OB[bk]) starts.push(bsxSlideSim(x, y, dx, dy, blk)); }
  const q = []; let got = 0, deep = 0;
  for (const s of starts) { if (s[2] === 'out') continue; const k = K(s[0], s[1]); if (s[3] === goal) got = 1; if (!seen.has(k)) { seen.set(k, 1); q.push(k); } }
  if (!starts.length) return false;
  while (q.length) {
    const k = q.shift(), x = k % MW, y = (k / MW) | 0, lv = seen.get(k);
    for (const [dx, dy] of DIRS) { const nk = K(x + dx, y + dy); if (blk(nk)) { if (nk === goal && lv > 1) { got = 1; deep = 1; } continue; }
      const r = bsxSlideSim(x + dx, y + dy, dx, dy, blk); if (r[2] === 'out') continue; const rk = K(r[0], r[1]); if (r[3] === goal) { got = 1; deep = deep || lv >= 1; } if (!seen.has(rk)) { seen.set(rk, lv + 1); q.push(rk); } }
  }
  // 每個停點都要能滑出冰面
  for (const k of seen.keys()) {
    const vis = new Set([k]), qq = [k]; let ok = false;
    while (qq.length && !ok) { const c = qq.shift(), x = c % MW, y = (c / MW) | 0; for (const [dx, dy] of DIRS) { const nk = K(x + dx, y + dy); if (blk(nk)) continue; if (!bsxSlick(nk)) { ok = true; break; } const r = bsxSlideSim(x + dx, y + dy, dx, dy, blk); if (r[2] === 'out') { ok = true; break; } const rk = K(r[0], r[1]); if (!vis.has(rk)) { vis.add(rk); qq.push(rk); } } }
    if (!ok) return false;
  }
  return goal < 0 ? true : !!(got && deep);
}
function bsxdBuild(f) {
  const d = bsxS().dun, F = bsxdLayout(f), N = MW * MH, hs = (x, y, s) => h2(x, y, d.s + f * 31 + s);
  GR = new Uint16Array(N).fill(G.BSX_DPATH); OB = new Uint16Array(N).fill(O.BSX_WALL); ZN = new Int16Array(N).fill(-1); BIN = new Int16Array(N).fill(-1); ROAD = new Uint8Array(N);
  LIGHTS.length = 0; BSX_ICED = new Set();
  const dig = (x, y, room) => { const k = K(x, y); if (OB[k] === 0 && GR[k] !== G.BSX_DPATH) return; OB[k] = 0; GR[k] = room ? G.BSX_DFLOOR : G.BSX_DPATH; };
  for (let c = 0; c < F.w * F.h; c++) {
    const [bx, by] = bsxRoomOf(c, F);
    if (F.cell[c] === '2') for (let y = 1; y <= 5; y++) for (let x = 1; x <= 6; x++) { if ((x === 1 || x === 6) && (y === 1 || y === 5) && hs(bx + x, by + y, 2) < .4) continue; dig(bx + x, by + y, 1); }
    if (F.cell[c] !== '0') dig(bx + 4, by + 3, 0);
    if (F.link[c] & 1) for (let x = 4; x <= DCW + 4; x++) dig(bx + x, by + 3, 0);
    if (F.link[c] & 2) for (let y = 3; y <= DCH_ + 3; y++) dig(bx + 4, by + y, 0);
  }
  const at = (c, o) => { const [x, y] = cellXY(c); OB[K(x, y)] = o; };
  at(F.up, O.BSX_UP); if (f < 3 && F.down) at(F.down, O.BSX_DN);
  const chests = new Map(); for (const rm of F.rooms) if (rm.k === 'chest') { OB[chestK(rm)] = O.CHEST; chests.set(rm.x + ',' + rm.y, chestK(rm)); }
  // 滑冰房（首領房不算，凍將自己會結冰）：三成多變成滑冰謎題（冰柱擋路，箱子要撞停才搆得到）
  const keep = [F.up, F.down, F.boss].filter(Boolean).map(c => c.join());
  for (let c = 0; c < F.w * F.h; c++) {
    if (F.cell[c] !== '2') continue; const cx = c % F.w, cy = (c / F.w) | 0, [bx, by] = bsxRoomOf(c, F), id = cx + ',' + cy;
    if (keep.includes(id) || hs(cx, cy, 7) > .38) continue;
    const cells = []; for (let y = 1; y <= 5; y++) for (let x = 1; x <= 6; x++) { const k = K(bx + x, by + y); if (GR[k] === G.BSX_DFLOOR && !OB[k]) cells.push(k); }
    const g0 = cells.map(k => GR[k]); for (const k of cells) GR[k] = G.BSX_SLICK;
    const goal = chests.get(id) !== undefined ? chests.get(id) : -1; let done = false;
    for (let tr = 0; tr < 14 && !done; tr++) {
      const pil = []; for (let i = 0; i < 3 + (tr % 2); i++) { const x = 1 + ((hs(cx + i, cy + tr, 8) * 6) | 0), y = 1 + ((hs(cx + tr, cy + i, 9) * 5) | 0), k = K(bx + x, by + y); if (x !== 4 && y !== 3 && k !== goal && GR[k] === G.BSX_SLICK && !OB[k]) pil.push(k); }
      for (const k of pil) OB[k] = O.BSX_PILLAR;
      if (bsxPuzzleOk(cells.filter(k => !pil.includes(k)), goal)) done = true; else for (const k of pil) OB[k] = 0;
    }
    if (!done && !bsxPuzzleOk(cells, goal)) cells.forEach((k, i) => { GR[k] = g0[i]; });   // 驗不過：這間不結冰
  }
  // 冰裡封著的東西：靠北牆，每層三處（不在箱子房、不在首領房）
  bsxdFroze(F, f).forEach(([k, v], i) => { if (!d.fz[f + ':' + i]) { OB[k] = O.BSX_FROZE; OVAR[k] = v === 1 ? 1 : 0; } });
  for (const k of BSX_PILLARS(F)) OVAR[k] = (k % 3) ? 0 : 1;
}
const BSX_PILLARS = () => { const r = []; for (let k = 0; k < MW * MH; k++) if (OB[k] === O.BSX_PILLAR) r.push(k); return r; };
// 每層三處冰封：[格, 裡頭是什麼（0 兵屍、1 箱子、2 活的）]
function bsxdFroze(F, f) {
  const d = bsxS().dun, out = [];
  for (let c = 0; c < F.w * F.h && out.length < 3; c++) {
    const cx = c % F.w, cy = (c / F.w) | 0, id = cx + ',' + cy; if (F.cell[c] !== '2' || [F.up, F.boss].filter(Boolean).some(p => p.join() === id) || F.rooms.some(r => r.k === 'chest' && r.x === cx && r.y === cy)) continue;
    if (h2(cx, cy, d.s + f * 13 + 5) > .55) continue;
    const [bx, by] = bsxRoomOf(c, F), x = bx + (h2(cx, cy, d.s + 6) < .5 ? 2 : 6), k = K(x, by + 1); if (GR[k] !== G.BSX_DFLOOR) continue;
    const r = h2(cx, cy, d.s + f + 7); out.push([k, r < .4 ? 0 : r < .75 ? 1 : 2]);
  }
  return out;
}
function bsxdInit(f) {
  const F = bsxdLayout(f), d = bsxS().dun;
  for (const m of F.mons) {
    if (m.boss && d.boss === d.c) continue;   // 這一輪首領打過了
    const [hx, hy] = cellXY(m.home), route = m.mode === 'patrol' && m.route ? m.route.map(cellXY) : null;
    m.foes.forEach((id, i) => {
      const p = i ? freeNear(hx, hy) : [hx, hy]; if (!p) return;
      const e = spawnFoe(id, p[0], p[1]); Object.assign(e, { dun: 1, grp: m.g, hx: p[0], hy: p[1], ri: 1, boss: m.boss ? 1 : 0, gold: 0 });
      if (route) e.route = route;
      if (!i && m.boss) { const B = DLOOT.boss[DLOOT.bossOf.m]; e.inv.push(lootEq(B.eq)); e.gold = ri(B.silver[0], B.silver[1]); e.clear = 'bsx_dbd'; }
    });
  }
  for (const rm of F.rooms) {
    if (rm.k !== 'chest') continue; const r = rm.d, items = [{ id: 'gold', n: r.silver }, { id: 'bsx_sui', n: 1 }];
    if (r.eq) items.push(lootEq(r.top ? F.t2.eq : F.t1.eq)); else if (r.mat) items.push(chestMat(r.mat));
    S.cont[chestK(rm)] = { items, lock: r.lock ? 1 : 0, lock0: 0, z: -1, free: 0, holy: 0, evid: 0 };
  }
}
for (const f of [1, 2, 3]) MAPS['bsxd' + f] = { name: '凍兵道・' + BSXD.floorNames[f - 1], build: () => bsxdBuild(f), init: () => bsxdInit(f), ground: bsxDunGround,
  key: () => 'bsxd:' + bsxS().dun.s + ':' + bsxS().dun.c + ':' + f };

/* ---------- 進出 ---------- */
function bsxdEnter(f) {
  passTime(10, { safe: 1 }); if (S.over || S.arrest) return;
  const d = bsxS().dun, c = bsxdCycle();
  if (d.c !== c) { d.c = c; d.fz = {}; if (S.maps) for (const g of [1, 2, 3]) delete S.maps['bsxd' + g]; }
  gotoMap('bsxd' + f, ...cellXY(bsxdLayout(f).up)); loreAdd('c_bsx_dbd', '下了凍兵道');
  log('你側著身子擠進冰縫。裡頭是一條磚砌的舊兵道，牆上的冰裡封著人影。亮的那種冰別亂踩——一踩就滑到底。', 'sys');
}
function bsxdOut() { gotoMap('danhu', BSXD_AT[0], BSXD_AT[1] + 1); log('你從冰縫裡擠出來，牆下的風颳在臉上。', 'sys'); save(); UI.refresh(); }
Object.assign(ODEF[O.BSX_CRACK], {
  use() {
    UI.choice('冰牆裂隙', '牆腳裂開一道縫，縫裡吹出一股比外頭還冷的風，隱約有鐵片碰撞的聲音。\n縫邊有人用炭寫了一行字：「下去的人，沒幾個上來。」\n\n凍兵道：中型三層，七天換一輪。亮的冰面一踩就滑到底。',
      [...xsIn('擠進去', () => bsxdEnter(1)), ['不下去']]);
  },
  hint() { return { how: '撞上去', act: '進凍兵道', t: '', st: '冰牆裡的舊兵道・很危險', off: false }; }
});
Object.assign(ODEF[O.BSX_UP], {
  use() {
    if (mapId() === 'bsxz') return UI.choice('繩梯', '冰部的繩梯，往上就回到寒淵岸上。', [['爬上去', () => { passTime(6, { safe: 1 }); bsxzOut(); }]]);
    const f = bsxdF(); UI.choice(f === 1 ? '出口' : '往上', f === 1 ? '冰階通到牆腳的裂隙。' : '往上一層，回到' + BSXD.floorNames[f - 2] + '。',
      [[f === 1 ? '爬出去' : '上到' + BSXD.floorNames[f - 2], () => { passTime(6, { safe: 1 }); if (f === 1) bsxdOut(); else gotoMap('bsxd' + (f - 1), ...cellXY(bsxdLayout(f - 1).down)); }]]);
  },
  hint() { return { how: '撞上去', act: mapId() === 'bsxz' || bsxdF() === 1 ? '出去' : '上樓', t: '', st: '', off: false }; }
});
Object.assign(ODEF[O.BSX_DN], {
  use() { const f = bsxdF(); UI.choice('往下', '兵道往下走，越往下冰越厚。', [['下到' + BSXD.floorNames[f], () => { passTime(6, { safe: 1 }); gotoMap('bsxd' + (f + 1), ...cellXY(bsxdLayout(f + 1).up)); log(`你到了${BSXD.floorNames[f]}。`, 'sys'); }]]); },
  hint() { return { how: '撞上去', act: '下樓', t: '', st: '', off: false }; }
});
{ const DR0 = dunRecall; dunRecall = function () { if (S && bsxInD()) { bsxdOut(); return true; } if (S && mapId() === 'bsxz') { bsxzOut(); return true; } return DR0(); }; }

/* ---------- 滑冰：走上亮的冰面，一路滑到撞上東西 ---------- */
function bsxSlide(dx, dy) {
  if (!dx && !dy) return 0; let n = 0;
  while (n < 40 && bsxSlick(K(P.x, P.y))) { const x = P.x + dx, y = P.y + dy; if (!inb(x, y) || !passable(x, y) || entAt(x, y)) break; moveEnt(P, x, y); n++; }
  if (n) { P._path = null; UI.stopAuto(); UI.float(P.x, P.y, '滑——', '#cfeaf4'); dunSee(); }
  return n;
}
{ const MS0 = mapStepped; mapStepped = function () {
  // 自己的圖不走 dun.js 的（它會拿 S.dun 去算亂葬窯的陷阱）
  if (!S || !(bsxInD() || mapId() === 'bsxz')) return MS0();
  if (S.over || S.arrest || PANEL || P._away || !bsxInD()) return;
  const [dx, dy] = P.face || [0, 0]; if (bsxSlick(K(P.x, P.y))) bsxSlide(dx, dy);
}; }

/* ---------- 冰裡封著的東西：敲開 30 分、會出聲 ---------- */
Object.assign(ODEF[O.BSX_FROZE], {
  use(x, y, k) {
    const f = bsxdF(), list = bsxdFroze(bsxdLayout(f), f), i = list.findIndex(z => z[0] === k); if (i < 0) return;
    UI.choice('冰裡封著的東西', '冰裡一團暗影，看不清是什麼。敲開要半小時，聲音整條兵道都聽得見。', [['敲開（30 分・會引來附近的東西）', () => actRing(30, '敲冰', () => {
      if (!passTime(30, { fat: 3 })) return;
      const kind = bsxF('froze') !== undefined ? bsxF('froze') : list[i][1]; bsxS().dun.fz[f + ':' + i] = 1; mapSet(k, 0);
      let n = 0; for (const e of S.ents) if (e.k === 'mon' && !e.dead && mdist(e, P) <= 12) { alertFoe(e, false); n++; }
      log(`冰塊「喀啦」一聲裂開，碎冰落了一地。${n ? '兵道深處有東西被吵醒了。' : ''}`, 'bad');
      if (kind === 0) { addItem('bsx_sui', 1); P.gold += 6; log('是一具舊朝兵的屍首，甲都凍成一塊。懷裡揣著一塊冰髓、幾兩碎銀。', 'good'); }
      else if (kind === 1) { addItem('bsx_sui', 2); addItem('zb_bolt', 6); log('是一口兵箱。裡頭兩塊冰髓，一捆還能用的弩矢。', 'good'); }
      else { const e = spawnFoe('bsx_dongbing', x, y); Object.assign(e, { dun: 1, hx: x, hy: y }); alertFoe(e, false); log('冰裡那個人——睜開了眼睛。', 'bad'); UI.emote(e, '!'); }
      UI.refresh();
    })], ['不碰']]);
  },
  hint() { return { how: '撞上去', act: '敲開冰', t: '30 分', st: '會出聲', off: false }; }
});
Object.assign(ODEF[O.BSX_PILLAR], { use() { UI.info('冰柱', ODEF[O.BSX_PILLAR].t); }, hint() { return { how: '撞上去', act: '看冰柱', t: '', st: '滑過來會撞停在這裡', off: false }; } });

/* ---------- 怪：冰蝨怕火；凍將結冰、推你滑 ---------- */
const bsxTorch = () => ['torch', 'lantern'].some(k => P.lights && P.lights[k] && P.lights[k].until > S.t);
{ const mt0 = monTurn; monTurn = function (e) {
  if (e.mon === 'bsx_shi' && !e.dead && bsxTorch() && mdist(e, P) <= 2 && (e.bsxScare > S.t || rnd() < .6)) { if (!(e.bsxScare > S.t)) { e.bsxScare = S.t + 6; UI.emote(e, '!'); } e.aw = 0; e.ret = 1; }
  return mt0(e);
}; }
function bsxFreeze(e) {
  let n = 0; for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) { const x = P.x + dx, y = P.y + dy, k = K(x, y); if (inb(x, y) && !OB[k] && !bsxSlick(k)) { BSX_ICED.add(k); n++; } }
  log('凍將把令旗往地上一頓，你腳下一圈地「嘶」地結成了冰。', 'bad'); UI.float(P.x, P.y, '結冰', '#cfeaf4'); return n;
}
function bsxPush(e) {
  const dx = Math.sign(P.x - e.x), dy = dx ? 0 : Math.sign(P.y - e.y), x = P.x + dx, y = P.y + dy;
  if (!inb(x, y) || !passable(x, y) || entAt(x, y)) return 0;
  P.face = [dx, dy]; moveEnt(P, x, y); const n = 1 + bsxSlide(dx, dy); log(`凍將一掌把你推了出去，${n > 1 ? '你在冰上一路滑開' : '你踉蹌退了一步'}。`, 'bad'); return n;
}
{ const FA0 = foeAct; foeAct = function (e) {
  const k = foeIntent(e), adj = mdist(e, P) <= 1, r = FA0(e);
  if (r && e.mon === 'bsx_dongjiang' && !e.dead && !S.over && P.hp > 0) { if (k === 'spell') bsxFreeze(e); else if ((k === 'charge' || k === 'heavy') && adj) bsxPush(e); }
  return r;
}; }
// 首領倒下：令旗、舊玄武甲；委託自己結（不走灰窯的「回某鎮交付」那句）
KILL_HOOKS.unshift((e) => {
  if (e.k !== 'mon') return;
  if (e.mon === 'bsx_dongjiang') { e.inv.push({ id: 'bsx_qi', n: 1 }, { id: 'bsx_jia', n: 1 }); bsxS().dun.boss = bsxS().dun.c; log('凍將跪倒在冰上，冰殼一片片剝落。令旗還攥在牠手裡。', 'good'); }
  if (e.mon === 'bsx_zishen') { e.inv.push({ id: 'bsx_zigu', n: 2 }, { id: 'bsx_shumu', n: 1 }); bsxS().rift.boss = 1; loreAdd('c_bsx_zishen', '子神裂口'); log('影子一下子散了，滿地的子鼠一齊縮回洞裡。台上只剩幾片骨。', 'good'); }
  const tag = e.clear || (e.mon === 'bsx_zishen' ? 'bsx_zrift' : '');
  for (const q of S.quests) if (q.bsx && q.status === 'active' && q.dun === tag) { q.prog = 1; q.status = 'done'; log(`委託「${q.title}」達成了，回去找${DEF[q.giver].n}。`, 'good'); }
});
// 凍將結的冰、子神殘影的大黑影（暗處的地城沒有 fx，畫在火花那一層）
{ const DS0 = drawSparks; drawSparks = function (now, dn) {
  DS0(now, dn); if (!S || !dn) return;
  if (bsxInD()) for (const k of BSX_ICED) { if (!VIS[k]) continue; const sx = (k % MW) * 16 - camx, sy = ((k / MW) | 0) * 16 - camy; R(vg, 'rgba(200,236,248,.45)', sx, sy, 16, 16); for (let i = 0; i < 16; i += 2) R(vg, 'rgba(255,255,255,.6)', sx + i, sy + ((i + k) % 16), 1, 1); }
  if (mapId() === 'bsxz') for (const e of S.ents) if (e.mon === 'bsx_zishen' && !e.dead && VIS[K(e.x, e.y)]) {
    const sx = e.x * 16 + 8 - camx, sy = e.y * 16 + 8 - camy, ex = bsxzExposed(e), r = ex ? 18 : 30 + Math.sin(now / 300) * 4;
    vg.fillStyle = ex ? 'rgba(20,10,14,.35)' : 'rgba(4,2,4,.78)'; vg.beginPath(); vg.ellipse(sx, sy, r * 1.3, r, 0, 0, 7); vg.fill();
    for (let i = 0; i < 9; i++) { const a = i * 0.7 + now / 900, x = sx + Math.cos(a) * r * .9, y = sy + Math.sin(a * 1.3) * r * .6; R(vg, '#ff4a32', Math.round(x), Math.round(y), 1, 1); R(vg, '#ff4a32', Math.round(x) + 2, Math.round(y), 1, 1); }
  }
}; }

/* ---------- 小地圖 ---------- */
{ const BM0 = buildMini; buildMini = function () {
  if (!(bsxInD() || CUR_MAP === 'bsxz')) return BM0();
  const w = CUR_MAP === 'bsxz' ? 60 : DOX + BSXD_SZ.grid[0] * DCW + 2, h = CUR_MAP === 'bsxz' ? 46 : DOY + BSXD_SZ.grid[1] * DCH_ + 2, [c, g] = mkc(w, h);
  g.fillStyle = '#06080a'; g.fillRect(0, 0, w, h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const k = K(x, y); if (!SEEN[k]) continue; g.fillStyle = OB[k] === O.BSX_WALL ? '#2c323a' : OB[k] === O.CHEST ? '#c8a050' : GR[k] === G.BSX_SLICK ? '#bce4f2' : miniCol(k); g.fillRect(x, y, 1, 1); }
  MINI_BASE = c; MINI_G = g; if (mini.width !== w || mini.height !== h) { mini.width = w; mini.height = h; }
  if (S && P) drawMini();
  if (typeof drawMiniLab === 'function') drawMiniLab();   // 清掉上一張圖的建築字（see.js 的字層）
}; }

/* ---------- 入口：單狐冰牆牆腳的裂隙（包單狐的生成） ---------- */
{ const B0 = MAPS.danhu.build; MAPS.danhu.build = function () {
  B0(); const [x, y] = BSXD_AT; OB[K(x, y)] = O.BSX_CRACK;
  for (let yy = 5; yy <= 6; yy++) for (let xx = x - 1; xx <= x + 1; xx++) { const k = K(xx, yy); if (OB[k] === O.DH_SPRUCE || OB[k] === O.DH_BARE || OB[k] === O.DH_BROCK) OB[k] = 0; }
}; }
MAPS.danhu.marks.push(['冰牆裂隙', BSXD_AT[0], BSXD_AT[1] + 2]);

/* ======================= 子神裂口 ======================= */
const BSXZ_IN = [30, 41], BSXZ_ALTAR = [29, 5], BSXZ_STANDS = [[24, 7], [35, 7], [24, 12], [35, 12]], BSXZ_OUT = [84, 39];
const BSXZ_RAT = { every: 6, max: 9, near: 10 };
let BSXZ_HOLES = [], BSXZ_PLUG = new Set(), BSXZ_NEXT = 0, BSXZ_GNAW = -1;
function buildBsxz() {
  const F = G.BSX_RFLOOR; ZN = new Int16Array(MW * MH).fill(-1); BIN = new Int16Array(MW * MH).fill(-1); ROAD = new Uint8Array(MW * MH);
  sflBlank(O.BSX_WALL, F);
  sflRect(29, 36, 31, 42, F); sflPut(BSXZ_IN[0], BSXZ_IN[1] + 1, O.BSX_UP);   // 繩梯下來的豎井
  sflBlob(30, 31, 9, 5, F, 6101);   // 下來的第一個洞廳
  sflDig([[22, 30], [12, 28]], F, 2); sflBlob(9, 24, 6, 5, F, 6102);   // 西邊的鼠窩
  sflDig([[38, 30], [48, 27]], F, 2); sflBlob(50, 22, 6, 6, F, 6103);   // 東邊的骨堆洞
  sflDig([[30, 26], [30, 16]], F, 2); sflDig([[10, 19], [18, 12]], F, 2); sflDig([[50, 16], [40, 10]], F, 2);
  sflBlob(29, 9, 9, 5, F, 6104);   // 子神台
  for (const [x, y] of [[8, 22], [52, 20], [46, 24]]) sflPut(x, y, O.BSX_BONES, (x + y) % 2);
  sflWide(BSXZ_ALTAR[0], BSXZ_ALTAR[1], O.BSX_ZALTAR, 2);
  const lit = bsxS().rift.lit; for (const [x, y] of BSXZ_STANDS) sflPut(x, y, O.BSX_LAMPST, lit[K(x, y)] ? 1 : 0);
  sflPut(6, 26, O.CHEST); sflPut(53, 24, O.CHEST);
  // 牆上密密的鼠洞：貼著地的牆，照雜湊挑
  BSXZ_HOLES = [];
  for (let y = 1; y < 45; y++) for (let x = 1; x < 59; x++) {
    const k = K(x, y); if (OB[k] !== O.BSX_WALL || h2(x, y, 6105) > .2) continue;
    if (!DIRS.some(([dx, dy]) => !OB[K(x + dx, y + dy)] && GR[K(x + dx, y + dy)] === F)) continue;
    OB[k] = O.BSX_RHOLE; OVAR[k] = BSXZ_PLUG.has(k) ? 1 : 0; BSXZ_HOLES.push(k);
  }
  LIGHTS.length = 0;
}
MAPS.bsxz = { name: '子神裂口', build: buildBsxz, key: () => 'bsxz', ground: bsxDunGround,
  init() {
    for (const [m, x, y] of [['bsx_mangyou', 10, 24], ['bsx_mangyou', 50, 22], ['bsx_rats', 30, 30], ['bsx_rats', 33, 31]]) { const e = spawnFoe(m, x, y); placeNear(e, x, y); e.hx = e.x; e.hy = e.y; }
    if (!bsxS().rift.boss) { const e = spawnFoe('bsx_zishen', 29, 8); placeNear(e, 29, 8); e.hx = e.x; e.hy = e.y; e.clear = 'bsx_zrift'; }
    S.cont[K(6, 26)] = { items: [{ id: 'gold', n: 24 }, { id: 'bsx_zigu', n: 1 }], lock: 0, lock0: 0, z: -1, free: 0, holy: 0, evid: 0 };
    S.cont[K(53, 24)] = { items: [{ id: 'gold', n: 30 }, { id: 'hyn_stone', n: 2 }], lock: 0, lock0: 0, z: -1, free: 0, holy: 0, evid: 0 };
  },
  tick: bsxzTick };
function bsxzEnter() {
  passTime(10, { safe: 1 }); if (S.over) return;
  BSXZ_PLUG = new Set(); BSXZ_NEXT = S.t + BSXZ_RAT.every; bsxS().rift.lit = {};
  gotoMap('bsxz', BSXZ_IN[0], BSXZ_IN[1]);
  log('你順著繩梯下到裂口底。黑得連手都看不見，四面八方都是爪子刮冰的聲音。冰部的冰燈在這裡最亮。', 'sys');
  if (!bsxHas('hyn_lamp')) log('身上沒有冰燈。火把在這裡照不遠。', 'bad');
}
function bsxzOut() { gotoMap('hanyuan', ...BSXZ_OUT); log('你爬回寒淵岸上。白氣裡的光，亮得刺眼。', 'sys'); save(); UI.refresh(); }
// 黑：火把、提燈合起來最多 1，冰燈 +2；點著的燈台三格內 +1；鼠目石 +1（到處）
{ const LV0 = lightVal; lightVal = function () {
  let v = LV0();
  if (S && mapId() === 'bsxz') { const L = P.lights || {}, ice = L.hyn_lamp && L.hyn_lamp.until > S.t ? L.hyn_lamp.add : 0; v = Math.min(1, v - ice) + ice; if (bsxzNearLit(P, 3)) v += 1; }
  if (S && P && P.eq && P.eq.amulet === 'bsx_shumu') v += 1;
  return v;
}; }
const bsxzNearLit = (p, r) => BSXZ_STANDS.some(([x, y]) => bsxS().rift.lit[K(x, y)] && Math.abs(p.x - x) <= r && Math.abs(p.y - y) <= r);
const bsxzExposed = (e) => bsxzNearLit(e, 3) || (!!(P.lights && P.lights.hyn_lamp && P.lights.hyn_lamp.until > S.t) && mdist(e, P) <= 1);
{ const ST0 = strike; strike = function (e, o) {
  if (e && e.mon === 'bsx_zishen' && !bsxzExposed(e)) { UI.float(e.x, e.y, '穿過影子', '#9aa4b0'); log('你的兵器穿過一片黑影，什麼也沒碰到。牠的本體在暗處——點起燈台把牠照出來，或提著冰燈貼身。', 'bad'); return 0; }
  return ST0(e, o);
}; }
function bsxzTick() {
  if (!S || mapId() !== 'bsxz' || P._away) return;
  // 子鼠從近處的洞裡出來
  if (S.t >= BSXZ_NEXT) {
    BSXZ_NEXT = S.t + BSXZ_RAT.every;
    const n = S.ents.filter(e => e.mon === 'bsx_rats' && !e.dead).length;
    const open = BSXZ_HOLES.filter(k => !BSXZ_PLUG.has(k) && mdist({ x: k % MW, y: (k / MW) | 0 }, P) <= BSXZ_RAT.near);
    if (n < BSXZ_RAT.max && open.length) {
      const k = open[(S.t / 7 | 0) % open.length], x = k % MW, y = (k / MW) | 0, sp = DIRS.map(([dx, dy]) => [x + dx, y + dy]).find(([a, b]) => passable(a, b) && !entAt(a, b) && !(a === P.x && b === P.y));
      if (sp) { const e = spawnFoe('bsx_rats', sp[0], sp[1]); e.hx = sp[0]; e.hy = sp[1]; alertFoe(e, false); }
    }
  }
  // 啃糧：被兩群以上貼著，每一回合少一份吃的
  if (BSXZ_GNAW !== S.t && S.ents.filter(e => e.mon === 'bsx_rats' && !e.dead && mdist(e, P) === 1).length >= 2) {
    BSXZ_GNAW = S.t; const i = P.inv.findIndex(it => ITEMS[it.id] && ITEMS[it.id].t === 'food');
    if (i >= 0) { const n = itemName(P.inv[i]); removeItem(i, 1); UI.float(P.x, P.y, '-' + n, '#e8a070'); log(`子鼠鑽進你的包，叼走了一份${n}。`, 'bad'); UI.refresh(); }
  }
}
Object.assign(ODEF[O.BSX_RHOLE], {
  use(x, y, k) {
    if (BSXZ_PLUG.has(k)) return UI.info('鼠洞', '你用碎冰塞住了這個洞。旁邊還有一百個。');
    actRing(10, '堵鼠洞', () => { if (!passTime(10, { safe: 1 })) return; BSXZ_PLUG.add(k); mapSet(k, O.BSX_RHOLE, 1); log('你搬碎冰把洞口塞死。隔壁的洞裡，紅眼睛一雙一雙亮起來。', 'sys'); UI.refresh(); });
  },
  hint(k) { return { how: '撞上去', act: BSXZ_PLUG.has(k) ? '看鼠洞' : '堵鼠洞', t: BSXZ_PLUG.has(k) ? '' : '10 分', st: '堵不完', off: false }; }
});
Object.assign(ODEF[O.BSX_LAMPST], {
  use(x, y, k) {
    const lit = bsxS().rift.lit; if (lit[k]) return UI.info('燈台', '鯨脂燒著，冷白的光照出一圈。光裡的影子會縮。');
    const fuel = ['hyn_fat', 'wood'].find(bsxHas); if (!fuel) return log('燈台是空的。要一塊鯨脂或一捆柴才點得著。', 'bad');
    takeItems(fuel, 1); lit[k] = 1; mapSet(k, O.BSX_LAMPST, 1); log(`你把${ITEMS[fuel].n}塞進燈台點上。光一亮，周圍的黑往後縮了一大圈。`, 'good'); dunSee(); UI.refresh();
  },
  hint(k) { const on = bsxS().rift.lit[k]; return { how: '撞上去', act: on ? '看燈台' : '點燈台', t: '', st: on ? '亮著' : '要鯨脂或柴', off: false }; }
});
Object.assign(ODEF[O.BSX_ZALTAR], { use() { loreAdd('c_bsx_zishen', '子神台'); UI.info('子神台', '黑石台上擺著一枚鼠頭骨，大得像人頭。骨頭的眼窩裡，有兩點紅光在轉。'); }, hint() { return { how: '撞上去', act: '看子神台', t: '', st: '', off: false }; } });
Object.assign(ODEF[O.BSX_BONES], { use() { UI.info('啃過的骨頭', ODEF[O.BSX_BONES].t); }, hint() { return { how: '撞上去', act: '看', t: '', st: '', off: false }; } });

// 寒淵的封樁裂口：大母點頭才開；之後撞上去就下去
{ const U0 = ODEF[O.HYN_RIFT].use, H0 = ODEF[O.HYN_RIFT].hint; Object.assign(ODEF[O.HYN_RIFT], {
  use(x, y, k) {
    if (!bsxS().rift.open) return U0.call(this, x, y, k);
    UI.choice('子神裂口', '封樁的草繩解開了，冰部垂了一道繩梯下去。底下黑得照不見，只聽得到爪子刮冰的聲音。\n寒衣說過：「帶夠燈，少帶糧。」', [...xsIn('順著繩梯下去', bsxzEnter), ['不下去']]);
  },
  hint(k, x, y) { return bsxS && S && bsxS().rift.open ? { how: '撞上去', act: '下子神裂口', t: '', st: '很黑・帶冰燈', off: false } : H0.call(this, k, x, y); }
}); }

/* ---------- 委託：鎮北將軍（凍兵道）、大母（子神裂口）；祀者勸你別去 ---------- */
const bsxQ = (tag) => S.quests.find(q => q.bsx && q.dun === tag && q.status !== 'claimed') || null;
const bsxQDone = (tag) => S.quests.some(q => q.bsx && q.dun === tag && q.status === 'claimed');
function bsxQGive(tag, giver, title, where, reward) {
  const q = { id: 'q' + (++S.uid), bsx: 1, kind: 'clear', enemy: tag === 'bsx_dbd' ? 'bsx_dongjiang' : 'bsx_zishen', dun: tag, where, title, reward, giver, need: 1, prog: 0, status: 'open', fixed: false, town: giver === 'zb_general' ? 'zhenbei' : undefined };
  S.quests.push(q); questTake(q, true); return q;
}
Object.assign(HB, { bsx_q1: ['ui_quest', '牆腳有聲音'], bsx_q1d: ['ui_quest', '交差'], bsx_qi: ['bsx_qi', '交令旗'], bsx_q2: ['ui_quest', '子神裂口'], bsx_q2d: ['ui_quest', '交差'], bsx_warn: ['ui_rumor', '問裂口'] });
WK_TALK.push((e) => {
  const o = [];
  if (e.def === 'zb_general') {
    const q = bsxQ('bsx_dbd');
    if (!q && !bsxQDone('bsx_dbd')) o.push({ act: 'bsx_q1', label: '牆腳有聲音', extra: '單狐冰牆的裂隙・清凍兵道' });
    else if (q && q.status === 'done') o.push({ act: 'bsx_q1d', label: '回報：凍將倒了', extra: `${q.reward} 兩` });
    if (bsxHas('bsx_qi')) o.push({ act: 'bsx_qi', label: '交上凍將令旗', extra: '玄武軍聲望 +5' });
  }
  if (e.def === 'hyn_mother') {
    const q = bsxQ('bsx_zrift');
    if (!bsxS().rift.open) o.push({ act: 'bsx_q2', label: '問子神裂口', extra: hynS().member || repOf('beihai') >= 15 ? '請大母開封' : '要過了冰試或聲望 15' });
    else if (q && q.status === 'done') o.push({ act: 'bsx_q2d', label: '回報：子神散了', extra: '北海冰部 +5' });
  }
  if (e.def === 'hyn_priest' || e.def === 'hyn_priest2') o.push({ act: 'bsx_warn', label: '問子神裂口', extra: '祀者的話' });
  return o;
});
Object.assign(WK_ON, {
  bsx_q1() { bsxQGive('bsx_dbd', 'zb_general', '清凍兵道', '單狐・冰牆牆腳的裂隙', 60); this.line = '「單狐那邊牆腳裂了，夜裡有鐵片響。是前人的兵——下去看看，誰在那裡頭還站著崗。」'; },
  bsx_q1d() { const q = bsxQ('bsx_dbd'); if (!q) return; q.status = 'claimed'; P.gold += q.reward; facRep('xuanwu', 3, '清了凍兵道'); UI.refresh(); this.line = `他把 ${q.reward} 兩推過來。「前人的牆，前人守完了。」`; },
  bsx_qi() { takeItems('bsx_qi', 1); facRep('xuanwu', 5, '交上凍將令旗'); UI.refresh(); this.line = '他接過令旗，看了很久，叫人掛進將軍府。「這面旗，該回家了。」'; },
  bsx_q2() {
    if (!(hynS().member || repOf('beihai') >= 15)) { this.line = '「外人不知道那底下是什麼。過了冰試再來問。」'; return; }
    bsxS().rift.open = 1; bsxQGive('bsx_zrift', 'hyn_mother', '子神裂口', '寒淵・封樁的裂口', 0); loreAdd('c_hyn_rift', '大母');
    this.line = '「子神吃糧。少帶吃的，多帶燈。牠怕光——點起台上的燈，牠就躲不了。」她讓人去解開封樁的草繩。';
  },
  bsx_q2d() { const q = bsxQ('bsx_zrift'); if (!q) return; q.status = 'claimed'; facRep('beihai', 5, '散了子神殘影'); addItem('hyn_fat', 3); UI.refresh(); this.line = '「冰下不響了。」她給你三塊鯨脂。「北海記得。」'; },
  bsx_warn() { this.line = bsxS().rift.open ? '「你真要下去？……帶燈。別讓牠們圍住你，牠們先吃的是包。」' : '「那道裂口封著是有道理的。別去問大母。」'; }
});
