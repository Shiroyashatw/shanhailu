'use strict';
/* V2-Q 亂葬古窯：外景（地表）、地城兩層（窯口、窯底）、照明與視野、地城裡的怪、樓梯與窯口。
 * 格局照舊版 js/dun_gen.js（SHL_DUNGEN.gen，7×4 格、打通六成、主線至少 6 步），一格放大成 8×7 個地磚：房是 6×5 的不規則磚室、道是一格寬的窯道。
 * 數字讀舊版 js/dun_data.js（DUN_SIZE、DUN_COUNT、DUN_MON、DUN_LIGHT、DUN_LOOT、DUN_CHEST、DUN_ELITE、DUN_STR）與 data.js DUNGEONS.guyao。
 * 一天一輪（06:00 換）：同一輪進去是同一座、打過的不回來；人在裡面時不換。陷阱、事件房、休息房、採集點、回程卷軸在 dun_room.js（V2-T）；盜墓還沒做。 */
const GY = SHL_DATA.DUNGEONS.guyao, DZ = SHL_DATA.DUN_SIZE[GY.size], DCNT = SHL_DATA.DUN_COUNT[GY.size], DMON = SHL_DATA.DUN_MON, DLT = SHL_DATA.DUN_LIGHT;
const DTHEME = SHL_DATA.DUN_THEMES[GY.theme || 'kiln'], DLOOT = SHL_DATA.DUN_LOOT, DCH = SHL_DATA.DUN_CHEST, DS = SHL_DATA.DUN_STR, DSTEP = SHL_DATA.DUN_STEP.min;
const GY_MOUTH = [41, 15];          // 外景：大窯的窯口（站上去問要不要進去）
const DOX = 1, DOY = 7, DCW = 8, DCH_ = 7;   // 地城在地圖上的位置（左上）與一格的大小
const DMW = 58, DMH = 42;           // 地城的小地圖只畫左上這一塊
// 提燈的圖示（舊版 SHL_ICONS 沒有）
ICONS.lantern = [['...oo...', '..o..o..', '.oooooo.', '.oyYYyo.', '.oYwwYo.', '.oyYYyo.', '.oooooo.', '..oooo..'], { y: '#e8a23a', Y: '#f6d06a', w: '#fff4c8' }];
if (ITEMS.lantern) ITEMS.lantern.ic = 'lantern';
if (ITEMS.scroll_back) ITEMS.scroll_back.ic = 'scroll';   // 回程卷軸（dun_data.js 上架天星分號每日 1 份 60 兩）：借舊版殘卷的圖示

// 菁英：生命 ×1.5、傷害 ×1.2（舊版 DUN_ELITE）。戰鬥讀 FOE[e.mon]，所以另立一筆，base 記原本是誰（委託記數用）
for (const id of ['corpse', 'wolf', 'bug']) {
  const b = FOE[id], E = SHL_DATA.DUN_ELITE, m = (r) => r && r.map(v => Math.round(v * E.dmg));
  FOE[id + '_e'] = Object.assign({}, b, { name: '精・' + b.name, hp: Math.round(b.hp * E.hp), dmg: m(b.dmg), heavy: m(b.heavy), base: id });
  FOE_SPR[id + '_e'] = FOE_SPR[id];
}
// DUN_LOOT 的凡／良／稀／傳權重擲出品級（V2-AA）；裝備照舊版不因品級改數值，所以還是照價錢分三堆挑款式（約 26 兩以下、24–40、更貴的），品級高的款式也比較好
const EQ_TIER = { white: ['blade_short', 'buckler', 'offblade', 'cap', 'hat', 'gloves', 'boots', 'belt', 'ring', 'amulet'],
  blue: ['saber', 'spear', 'hammer', 'bow', 'ironshield', 'helm', 'leather', 'gauntlet', 'ironboots', 'belt_wide', 'jade', 'ring_jade'], rare: ['mail', 'axe2h'] };
EQ_TIER.legend = ['blade_short', 'saber', 'leather', 'mail', 'amulet'];   // 舊版 lootEq：傳奇只出這五款（V2-HD）
for (const k in EQ_TIER) EQ_TIER[k] = EQ_TIER[k].filter(id => ITEMS[id]);
function pickWeight(w) { let r = rnd() * Object.values(w).reduce((a, b) => a + b, 0); for (const k in w) if ((r -= w[k]) < 0) return k; return Object.keys(w)[0]; }
const lootEq = (w) => { const q = pickWeight(w), id = pick(EQ_TIER[q]); return eqRoll(q === 'white' ? { id, n: 1 } : { id, n: 1, q }, 1); };   // 擲詞綴、良品以上未鑑定（affix.js）
// 箱子裡的材料：舊版 dun_data.js 沒寫品級，第二版定 15% 良品（基本品級更高的照基本品級）
const CHEST_BLUE = 0.15;
const chestMat = (m) => (rnd() < CHEST_BLUE ? { id: m[0], n: m[1], q: 'blue' } : { id: m[0], n: m[1] });

/* ---------- 外景（buildWorld 呼叫，植被之後） ---------- */
function guyaoPlace() {
  const put = (x, y, o) => { OB[K(x, y)] = o; };
  const natural = (o) => o === O.TREE || o === O.PINE || o === O.BUSH || o === O.ROCK || o === O.BERRY || o === O.FLOWER || o === O.HERB || o === O.MUSHROOM;
  for (let y = 9; y <= 28; y++) for (let x = 30; x <= 53; x++) {
    const k = K(x, y); if (natural(OB[k])) OB[k] = 0;
    if ((x - 41) ** 2 / 64 + (y - 19) ** 2 / 14 + (vnoise(x / 3, y / 3, 170) - .5) * .8 < 1 && !ROAD[k]) GR[k] = G.ASH;   // 窯前一片灰土
  }
  // 北邊一道土坡；坡下一排五座舊窯，窯口朝南。正中最大的是入口，兩座的封磚從裡面被推開
  for (let x = 30; x <= 53; x++) { const yb = 12 + Math.round(vnoise(x / 4, 1, 171) * 2); for (let y = 9; y <= yb; y++) put(x, y, O.SLOPE); }
  for (const [x, v] of [[32, 0], [36, 1], [45, 1], [49, 0]]) { put(x, 15, O.OLDKILN); put(x + 1, 15, O.WIDE); OVAR[K(x, 15)] = v; for (const yy of [13, 14]) { put(x, yy, 0); put(x + 1, yy, 0); } }
  put(40, 15, O.BIGKILN); put(GY_MOUTH[0], GY_MOUTH[1], O.KMOUTH); put(42, 15, O.WIDE);
  for (let x = 39; x <= 43; x++) for (const yy of [13, 14]) put(x, yy, 0);
  for (let x = 30; x <= 53; x++) if (OB[K(x, 14)] === 0 && OB[K(x, 13)] === O.SLOPE) put(x, 14, O.SLOPE);   // 窯與窯之間補回坡腳
  put(43, 16, O.SIGN); SIGNS[K(43, 16)] = '「亂葬古窯」\n' + SHL_LORE.VISIT.guyao;
  // 窯前空地亂插木牌、碎磚；東南角一片墳堆（擺設，盜墓之後做）
  for (let y = 17; y <= 27; y++) for (let x = 31; x <= 52; x++) {
    const k = K(x, y), r = h2(x, y, 172); if (OB[k] || ROAD[k] || Math.abs(x - GY_MOUTH[0]) + Math.abs(y - GY_MOUTH[1]) < 3) continue;
    const se = x >= 47 && y >= 21;
    if (se && r < .28) put(x, y, r < .2 ? O.MOUND : O.GRAVEPOST);
    else if (GR[k] === G.ASH && r < .1) put(x, y, O.GRAVEPOST);
    else if (GR[k] === G.ASH && r < .2) put(x, y, O.SHARDS);
  }
}

/* ---------- 地城：格局、地圖陣列、放怪與箱子 ---------- */
const cellXY = (c) => [DOX + c[0] * DCW + 4, DOY + c[1] * DCH_ + 3];   // 一格的中心（房的中心、窯道的交叉）
const dunCycle = () => Math.floor((S.t - 360) / 1440);
const modeOf = (foes) => foes[0] !== 'corpse' && FOE[foes[0]].spd >= DMON.fast ? 'patrol' : 'guard';   // 舊版：慢的、常速的守點，快的巡邏
const DUNF = {};
function dunLayout(f) {
  const key = S.dun.s + ':' + S.dun.c + ':' + f; if (DUNF[f] && DUNF[f].key === key) return DUNF[f];
  const t1 = DLOOT[DLOOT.size[GY.size][f - 1]], t2 = DLOOT[DLOOT.cap[GY.size]];
  const F = SHL_DUNGEN.gen({ w: DZ.grid[0], h: DZ.grid[1], open: DZ.open, loop: DZ.loop, minMain: DZ.minMain, pool: GY.pool[f], nMon: DCNT.mon, minFromUp: DMON.minFromUp,
    boss: f === 2 ? GY.boss.foes : null, next: false, modeOf,
    content: { chest: DCNT.chest, elite: DCNT.elite, event: DCNT.event, gather: DCNT.gather, trap: DCNT.trap, rest: [].concat(DCNT.rest)[f - 1] || 0, lockP: DCH.lockP, upP: DCH.upP, eqP: DCH.eqP, loot: t1.eq, lootUp: t2.eq,
      silver: t1.silver, mats: t1.mats.filter(([id]) => ITEMS[id]), rare: t1.rare, rareUp: t2.rare, events: DTHEME.events, traps: DTHEME.traps, gatherList: DTHEME.gather } },
  (i) => h2(i, f * 7919 + S.dun.c, S.dun.s));
  if (f < SAFE.DUN_ELITE_FROM) for (const m of F.mons) m.elite = false;   // V2-RE：窯口那層不出菁英（格局照擲，只是不升菁英）
  F.key = key; F.t1 = t1; F.t2 = t2; return (DUNF[f] = F);
}
function dunBuild(f) {
  const F = dunLayout(f), N = MW * MH, hs = (x, y, s) => h2(x, y, S.dun.s + f * 31 + s);
  GR = new Uint16Array(N).fill(G.DROCK); OB = new Uint16Array(N).fill(O.DWALL); ZN = new Int16Array(N).fill(-1); BIN = new Int16Array(N).fill(-1); ROAD = new Uint8Array(N);
  LIGHTS.length = 0;
  const cell = F.cell.split(''), link = F.link.slice(); roomOpen(f, F, cell, link);   // 事件「牆後的動靜」敲開的小室（dun_room.js）
  const dig = (x, y, room) => { const k = K(x, y); if (OB[k] === 0 && GR[k] === G.KBRICK) return; OB[k] = 0; GR[k] = room && hs(x, y, 1) > (f === 2 ? .4 : .12) ? G.KBRICK : G.ASH; };
  for (let c = 0; c < F.w * F.h; c++) {
    const cx = c % F.w, cy = (c / F.w) | 0, bx = DOX + cx * DCW, by = DOY + cy * DCH_;
    if (cell[c] === '2') for (let y = 1; y <= 5; y++) for (let x = 1; x <= 6; x++) {
      if ((x === 1 || x === 6) && (y === 1 || y === 5) && hs(bx + x, by + y, 2) < .5) continue;   // 磚室的角塌掉一些，不要方方正正
      dig(bx + x, by + y, 1);
    }
    if (cell[c] !== '0') dig(bx + 4, by + 3, 0);
    if (link[c] & 1) for (let x = 4; x <= DCW + 4; x++) dig(bx + x, by + 3, 0);
    if (link[c] & 2) for (let y = 3; y <= DCH_ + 3; y++) dig(bx + 4, by + y, 0);
  }
  // 擺設：房裡靠牆、不在十字（通道）上的格子
  const DECO = [O.SAGGAR, O.JARS, O.BONEPILE, O.SEALB, O.STUB, O.BONEPILE];
  for (let c = 0; c < F.w * F.h; c++) {
    if (cell[c] !== '2') continue; const bx = DOX + (c % F.w) * DCW, by = DOY + ((c / F.w) | 0) * DCH_;
    for (let y = 1; y <= 5; y++) for (let x = 1; x <= 6; x++) {
      const k = K(bx + x, by + y); if (OB[k] || x === 4 || y === 3 || !(x === 1 || x === 6 || y === 1 || y === 5)) continue;
      const r = hs(bx + x, by + y, 3); if (r < (f === 2 ? .28 : .22)) { OB[k] = DECO[(r * 97 | 0) % DECO.length]; if (OB[k] === O.STUB && f === 2) OB[k] = O.BONEPILE; }
    }
  }
  const at = (c, o) => { const [x, y] = cellXY(c); OB[K(x, y)] = o; };
  if (f === 1) { at(F.up, O.DSTAIR_OUT); at(F.down, O.DSTAIR_DN); } else at(F.up, O.DSTAIR_UP);
  for (const rm of F.rooms) if (rm.k === 'chest') OB[chestK(rm)] = O.CHEST;
  roomBuild(f, F);   // 陷阱、事件、採集點、舊火塘（dun_room.js）
}
const chestK = (rm) => K(DOX + rm.x * DCW + 2, DOY + rm.y * DCH_ + 2);
// 第一次進這一層（這一輪）：放怪群與箱子。怪群的銀與裝備放在帶頭那隻身上，倒下時照舊掉在地上
function dunInit(f) {
  const F = dunLayout(f);
  for (const m of F.mons) {
    const [hx, hy] = cellXY(m.home), route = m.mode === 'patrol' && m.route ? m.route.map(cellXY) : null;
    m.foes.forEach((id, i) => {
      const p = i ? freeNear(hx, hy) : [hx, hy]; if (!p) return;
      const e = spawnFoe(m.elite ? id + '_e' : id, p[0], p[1]);
      Object.assign(e, { dun: 1, grp: m.g, hx: p[0], hy: p[1], ri: 1, elite: m.elite ? 1 : 0, boss: m.boss ? 1 : 0, gold: 0 });
      if (route) e.route = route;
      if (i) return;
      const B = DLOOT.boss[DLOOT.bossOf[GY.size]], sil = m.boss ? B.silver : F.t1.silver;
      e.gold = ri(sil[0], sil[1]) * (m.elite ? 2 : 1);
      if (m.boss) {
        e.inv.push(lootEq(B.eq));   // 王：DUN_LOOT.boss 的權重沒有凡品，必出一件良品以上
        if (!S.flags.guyaoKing && ITEMS[GY.boss.scroll]) e.inv.push({ id: GY.boss.scroll, n: 1 });   // 崩岩擊殘卷：第一次打倒才掉
        if (ITEMS.page_zhuhuo && rnd() < 0.3) e.inv.push({ id: 'page_zhuhuo', n: 1 });   // 燭火頁（V2-S 載入 magic_data.js 才有）
      } else if (m.elite) e.inv.push(lootEq(F.t2.eq));
      else if (rnd() < DLOOT.monEq) e.inv.push(lootEq(F.t1.eq));
    });
  }
  for (const rm of F.rooms) {
    if (rm.k !== 'chest') continue; const d = rm.d, items = [{ id: 'gold', n: d.silver }];
    if (d.eq) items.push(lootEq(d.top ? F.t2.eq : F.t1.eq)); else if (d.mat) items.push(chestMat(d.mat));
    S.cont[chestK(rm)] = { items, lock: d.lock ? 1 : 0, lock0: 0, z: -1, free: 0, holy: 0, evid: 0 };
  }
}
function freeNear(x, y) {
  for (let r = 1; r <= 3; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
    const nx = x + dx, ny = y + dy; if (Math.abs(dx) + Math.abs(dy) !== r || !passable(nx, ny) || OB[K(nx, ny)] || entAt(nx, ny)) continue;
    return [nx, ny];
  }
  return null;
}
for (const f of [1, 2]) MAPS['guyao' + f] = { name: '亂葬古窯・' + GY.floorNames[f - 1], build: () => dunBuild(f), init: () => dunInit(f) };

/* ---------- 照明（舊版 DUN_LIGHT：提燈 +2 一份油 4 個時辰、火把 +1；火把 V2-RE 改燒 3 小時（safe.js）；上限 3） ---------- */
// lightAdd(名字, 加多少, 幾分鐘)：加或換掉一個光源；加 0 或 0 分鐘＝熄掉。照明術（V2-S）也叫這支
const LIGHT_NAME = { lantern: '提燈', torch: '火把' };
function lightAdd(name, add, mins) {
  const L = P.lights || (P.lights = {});
  if (add > 0 && mins > 0) L[name] = { add, until: S.t + mins }; else delete L[name];
  dunSee(); UI.refresh();
}
function lightVal() { let v = 0; for (const k in P.lights || {}) if (P.lights[k].until > S.t) v += P.lights[k].add; return Math.min(DLT.max, v); }
// 每步（tickPlayer）：燒完的熄掉；地城裡更新視野
function lightTick() {
  const L = P.lights;
  if (L) for (const k in L) if (L[k].until <= S.t) { delete L[k]; if (k === 'lantern') P.lamp = 0; if (!P._away) log(k === 'lantern' ? DS.log.lampOut : k === 'torch' ? DS.log.torchOut : (LIGHT_NAME[k] || k) + '熄了。'); }
  dunSee();
}
// 背包裡的「點燈」「點火把」（game.js useItem 轉過來）。回傳有沒有接手
function lightUse(id) {
  if (id === 'scroll_back') { dunScroll(); return true; }   // 回程卷軸（dun_room.js）
  if (id === 'lantern') {
    const L = P.lights && P.lights.lantern;
    if (L && L.until > S.t) { P.lamp = L.until - S.t; lightAdd('lantern', 0); log(DS.log.dark); return true; }
    if (!(P.lamp > 0)) {
      if (!countItem(DLT.lantern.oil)) { log('提燈裡沒有油。天星分號有賣油。', 'bad'); return true; }
      takeItems(DLT.lantern.oil, 1); P.lamp = DLT.lantern.steps * DSTEP; log(DS.log.oil);
    }
    lightAdd('lantern', DLT.lantern.add, P.lamp); log(DS.log.light); passTime(2, { w: actW('item') }); return true;
  }
  if ((id === 'wood' || id === 'tinder') && countItem('wood') && countItem('tinder')) {
    takeItems('wood', 1); takeItems('tinder', 1); lightAdd('torch', DLT.torch.add, DLT.torch.steps * DSTEP); log(DS.log.torch); passTime(2, { w: actW('item') }); return true;
  }
  return false;
}
// 睡覺時提燈自動熄掉、不耗油；醒來自己再點（game.js sleepUntilMorning、camp.js campSleep）
// 提燈剩的油記在 P.lamp（分鐘）；原本跟淬毒油共用 P.oil（tools.js 的 {w, n}），淬了毒油再點燈會白白再扣一份油
function lampSleep() { const L = P.lights && P.lights.lantern; if (!L || L.until <= S.t) return false; P.lamp = L.until - S.t; delete P.lights.lantern; return true; }
function lampWake(lit) { if (lit && P.lamp > 0 && !S.over) { lightAdd('lantern', DLT.lantern.add, P.lamp); log('你醒來，重新點上提燈。'); } }
// 背包的按鈕字（panel_char.js）
function lightLabel(id) {
  if (id === 'lantern') return P.lights && P.lights.lantern ? '熄燈' : '點燈';
  if (id === 'wood' && countItem('tinder')) return '點火把';
  if (id === 'scroll_back') return '讀';
  return '';
}
function lightTags() {
  if (!S) return ''; let t = '';
  if (!outdoors()) { const v = lightVal(); t += `<span class="tag" style="color:${v ? '#f2b441' : '#9bb0ab'}"${tipAt('dark')}>${v ? `照明 ${v}・視野 ${SAFE.DARK_SIGHT + v}` : `漆黑・視野 ${SAFE.DARK_SIGHT}`}</span>`; }
  for (const k in P.lights || {}) { const m = P.lights[k].until - S.t; if (m > 0 && LIGHT_NAME[k]) t += `<span class="tag" style="color:#f2b441"${tipAt('light:' + k)}>${LIGHT_NAME[k]} 剩 ${(m / 60) | 0}:${String(m % 60).padStart(2, '0')}</span>`; }
  return t;
}

/* ---------- 視野：地城全黑，看得到 2（SAFE.DARK_SIGHT，舊版 1）＋照明值 格，看不穿牆（los）；見過的格子記在 S.seen（小地圖） ---------- */
const VIS = new Uint8Array(MW * MH), SEEN = new Uint8Array(MW * MH); let VIS_KEY = '';
function dunSee() {
  if (!S || outdoors()) return;
  const r = SAFE.DARK_SIGHT + lightVal(), key = mapId() + ',' + P.x + ',' + P.y + ',' + r; if (key === VIS_KEY) return;
  VIS_KEY = key; VIS.fill(0); let fresh = 0;
  for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
    const x = P.x + dx, y = P.y + dy; if (!inb(x, y) || dx * dx + dy * dy > r * r + r || !los(P.x, P.y, x, y)) continue;
    const k = K(x, y); VIS[k] = 1; if (!SEEN[k]) { SEEN[k] = 1; fresh = 1; if (typeof miniPaint === 'function') miniPaint(k); }
  }
  if (fresh) S.seen = seenPack();
}
// S.seen：見過的格子存成 0／1 交替的段長（36 進位、逗號隔開，前面一個 r），一層從九千字縮到幾百字；舊存檔是一長串 0／1，照讀
function seenPack() { const out = []; let v = 0, n = 0; for (let i = 0; i < SEEN.length; i++) { if (SEEN[i] === v) n++; else { out.push(n.toString(36)); v = SEEN[i]; n = 1; } } out.push(n.toString(36)); return 'r' + out.join(','); }
function seenRead(s) { if (s[0] !== 'r') { for (let i = 0; i < s.length; i++) SEEN[i] = s.charCodeAt(i) === 49; return; } let i = 0, v = 0; for (const r of s.slice(1).split(',')) { const n = parseInt(r, 36); if (v) SEEN.fill(1, i, i + n); i += n; v ^= 1; } }
// 到了一張圖（gotoMap、讀檔）：地城的話把見過的格子讀回來
function dunArrive() {
  VIS_KEY = ''; SEEN.fill(0);
  if (!outdoors() && S.seen) seenRead(S.seen);
  dunSee(); if (typeof buildMini === 'function' && MINI_BASE) buildMini();
}

/* ---------- 地城裡的怪（beast.js monTurn 轉過來）：守點或巡邏；離得夠近、看得到才發現你；追丟四步回原位 ---------- */
// 感知（格）：窯屍 2（慢的 −1）、其餘 3、野獸 +1；菁英 +1；亮著燈 +1（舊版 DUN_MON 的步數，這裡一步＝一格）
function dunSense(e) {
  const E = FOE[e.mon], b = E.base || e.mon;
  return (b === 'corpse' ? DMON.sense + DMON.slowAdd : DMON.sense + (E.beast ? DMON.beastAdd : 0)) + (e.elite ? 1 : 0) + (lightVal() > 0 ? DLT.litSense : 0) + (S.dun && S.dun.esc ? 1 : 0);   // 帶著撿骨人：腳步聲藏不住
}
const dunSees = (e, extra) => !P._away && !S.over && !dunInRest() && (mdist(e, P) <= 1 || (mdist(e, P) <= dunSense(e) + (extra || 0) && los(e.x, e.y, P.x, P.y)));
const isSlow = (e) => (FOE[e.mon].base || e.mon).startsWith('corpse');   // 窯屍、窯屍王：兩手走一格
function dunAlert(e) {
  for (const o of S.ents) if (!o.dead && o.dun && o.grp === e.grp && !o.aw) { o.aw = 1; o.ret = 0; o.lost = 0; o._path = null; UI.emote(o, '!'); }
  if (e.boss) log(`${eName(e)}從灰裡站了起來。`, 'bad');
  UI.stopAuto();
}
function dunMonTurn(e) {
  const hit = e.hp < (e._hp === undefined ? e.mhp : e._hp); e._hp = e.hp;
  if (hit && !e.aw) { const back = e.ret; dunAlert(e); if (!back && foeShot(e)) return; if (!back) { stagger(e); log(`${eName(e)}被打了個措手不及！`, 'good'); } return; }
  const slow = isSlow(e);
  if (e.aw) {
    // 守地的（foe_ai.js）追出幾格就回
    if (mdist(e, P) > 1 && Math.abs(e.x - e.hx) + Math.abs(e.y - e.hy) > foeLeash(e)) { e.aw = 0; e.ret = 1; e._path = null; return; }
    e.lost = dunSees(e, 2) ? 0 : (e.lost || 0) + 1;
    if (e.lost > DMON.lostSteps) { e.aw = 0; e.ret = 1; e._path = null; return; }
    foeChase(e); return;
  }
  if (e.ret) {
    if (e.x === e.hx && e.y === e.hy) { e.ret = 0; foeHome(e); e._hp = e.hp; }
    else if (!foeBack(e) && !(slow && (e.mv = !e.mv))) stepTo(e, e.hx, e.hy);
    return;
  }
  if (dunSees(e)) { dunAlert(e); return; }
  if (foeIdle(e) || !e.route) return;   // 守點
  const t = e.route[e.ri % e.route.length];
  if (Math.abs(e.x - t[0]) + Math.abs(e.y - t[1]) <= 1) e.ri++; else if (!stepTo(e, t[0], t[1])) e._wait2 = (e._wait2 || 0) + 1;
  if (e._wait2 > 4) { e.ri++; e._wait2 = 0; }
}
KILL_HOOKS.push((e) => { if (e.mon === 'corpse_king') { S.flags.guyaoKing = (S.flags.guyaoKing || 0) + 1; } });   // 不另記「王倒下了」：killEnt 已經記了「窯屍王倒下了」

/* ---------- 窯口與樓梯：走上去就問（game.js tryMove 每步叫） ---------- */
function mapStepped() {
  if (S.over || S.arrest || PANEL) return;
  if (!outdoors() && roomStepped()) return;   // 踩到陷阱、察覺陷阱（dun_room.js）
  const o = OB[K(P.x, P.y)];
  if (o === O.EXIT) return exitAsk(P.x, P.y);   // 圖邊的出口（maps.js）
  if (o === O.KMOUTH) {
    const same = S.dun && S.dun.c === dunCycle(), dark = !countItem('lantern') && !(countItem('wood') && countItem('tinder'));
    return UI.choice('亂葬古窯', SHL_LORE.VISIT.guyao + '\n\n' + (same ? '今天進去過，裡面的路還記得。' : '每一天進去，裡面的路都不一樣。')
      + (dark ? '\n裡頭漆黑一片，沒有光只看得見身邊兩格。提燈（天星分號有賣）或柴＋火折子點的火把可以照路。' : ''), [['走進窯口', dunEnter], ['離開']]);
  }
  if (o === O.DSTAIR_OUT) return UI.choice(DS.kind.up, DS.desc.up, [['撤出，回到地表', dunOut], ['留下']]);
  if (o === O.DSTAIR_DN) return UI.choice(DS.kind.down, '窯道往下走，更深、更暗，灰也更厚。', [['下到' + GY.floorNames[1], () => dunStairs(2)], ['留下']]);
  if (o === O.DSTAIR_UP) return UI.choice('上樓梯', '往上一層的樓梯，回到' + GY.floorNames[0] + '。', [['上到' + GY.floorNames[0], () => dunStairs(1)], ['留下']]);
}
function dunEnter() {
  passTime(10, { safe: 1 }); if (S.over || S.arrest) return;   // 進出與上下樓是一件事，不會被「有危險靠近」打斷在半路
  const c = dunCycle();
  if (!S.dun || S.dun.c !== c) { S.dun = { c, s: (rnd() * 1e9) | 0 }; if (S.maps) { delete S.maps.guyao1; delete S.maps.guyao2; } }   // 新的一輪：重新生成
  gotoMap('guyao1', ...cellXY(dunLayout(1).up));
  log(DS.log.enter.replace('{name}', '亂葬古窯').replace('{floor}', GY.floorNames[0]), 'sys');
  if (!lightVal()) log('四下漆黑，只看得見身邊兩格。', 'bad');
}
function dunStairs(f) {
  passTime(6, { safe: 1 }); if (S.over) return;
  const F = dunLayout(f); gotoMap('guyao' + f, ...cellXY(f === 2 ? F.up : F.down));
  log((f === 2 ? DS.log.down : DS.log.up).replace('{floor}', GY.floorNames[f - 1]), 'sys');
}
function dunOut() {
  passTime(10, { safe: 1 }); if (S.over) return;
  dunRecall(); log('你從窯口鑽了出來，外頭的風是冷的。', 'sys');
}
