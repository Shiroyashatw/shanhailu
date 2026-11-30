/* 《山海錄》新制地城（SPEC-DUN v0.2；DEV-DUN-a 網格與探索框架）
 * 管 D.DUNGEONS 裡有 size 欄的地城（DEV-DUN-d 起四座全部是；舊制的 dungeonDelve 已刪）。
 * 存檔 S.dun[地城] = { cycle, deepest, cleared, at: {f,x,y} | null, prev, floors: [一層…], run, kills, carry, light, channel }
 *   一層的格式見 js/dun_gen.js 檔頭。floors 只存走過的層；換輪時整筆清掉（人在裡面時不換，出來才換）。
 * DEV-DUN-a 做：輪次、每層第一次走下去才生成、迷霧（視野固定 2）、走一步與自動走、每步 5 分鐘、上下樓、只在樓梯撤出、
 *   熟路、怪群只守點（走進牠的格才開戰，牠沒發現你＝你先手）、王房與深層樓梯的開法、勝利掉落（照舊表）、死亡地點。
 * DEV-DUN-b 做：每一步之後的怪物回合（巡邏、守點、感知、追擊、追丟回家、吃餌、受困、愣住）、先手判定（4.5 全表）、
 *   等、熄燈、點燈與火把、丟生肉、下夾子、側耳細聽、休息房的門（F.rest，房間由 c 放）、照明值與視野、自動走被追就停。
 *   r.light = { lit, lantern: 這份油剩幾步, torch: 火把剩幾步, spell: 照明術剩幾步 }；一層另記 F.t（這層走了幾步）、F.heard（偵察聽到的）。
 * DEV-DUN-c 做：房間內容（陷阱的察覺／觸發／拆、寶箱的開與撬、事件（處理器在 js/dun_events.js）、休息房的歇腳／生火／睡、採集點）、菁英（生命 ×1.5、
 *   傷害 ×1.2、銀 ×2＋必掉一件）、回程卷軸、channel（吟唱 n 步）與回程術接口（SHL_MAGIC.dunRecall）。房間內容的擲骰一律世界擲骰（roll：這一輪、這一層固定）。
 *   一趟另記 r.escort（帶著撿骨人）、r.blessed（供桌上過香）；一層另記 F.restFire（休息房的火燒到幾時）。
 * DEV-DUN-d 做：掉落層級（D.DUN_LOOT 甲1–甲6；箱子在生成時存好、怪群與王在 combat.win 用世界擲骰）、傳奇只在大型深層（核心層抽到傳奇改稀有）、
 *   深層倍率（生命、傷害、名字「深・」、深層王再乘菁英倍率）、裂口的侵蝕（每進一層）、固定房（古塚的古物槽、盜洞口 F.hole）、
 *   新地城沒填的欄位照規模補預設（fill）。祭窟、古塚、裂口搬成新制。
 */
'use strict';
(function () {
  const G = window.SHL, D = window.SHL_DATA, GEN = window.SHL_DUNGEN;
  if (!G || !G._k || !GEN) return;
  const K = G._k, TM = G.Time, STP = D.DUN_STEP, STR = D.DUN_STR, MON = D.DUN_MON, LT = D.DUN_LIGHT;
  const tx = (s, v) => String(s).replace(/\{(\w+)\}/g, (m, k) => (v && v[k] !== undefined ? v[k] : m));
  // DEV-FIX-PLAY（SPEC-DUN 8.4）：動態地城（遺跡、廢墟）不是地圖點：人站在近點（S.loc），S.dunAt 記在哪一座；資料由 js/dyn.js 的 dunDef 臨時補進 D.DUNGEONS
  const DG = (id) => D.DUNGEONS[id] || (window.SHL_DYN && window.SHL_DYN.dunDef ? window.SHL_DYN.dunDef(id) : undefined);
  const dunId = () => K.S.dunAt || K.S.loc;
  const nm = (id) => DG(id).name || D.NODES[id].name;
  const LO = D.DUN_LOOT, DEEP = D.DUN_DEEP;
  // 新地城沒填的欄位照規模補（9.1：只填 size、theme、pool、boss 也能開）
  function fill(g) { if (g.risk === undefined) g.risk = D.DUN_DEF.risk[g.size]; if (g.drops === undefined) g.drops = D.DUN_DEF.drops[g.size]; if (g.scene === undefined) g.scene = ''; }
  const on = (id) => { const g = DG(id); if (!g || !g.size) return false; if (g.risk === undefined || g.drops === undefined || g.scene === undefined) fill(g); return true; };
  const SZ = (id) => D.DUN_SIZE[DG(id).size];
  const coreOf = (id) => DG(id).core || SZ(id).core; // 動態地城可以只有 1 層
  const total = (id) => coreOf(id) + (DG(id).deep !== undefined ? DG(id).deep : SZ(id).deep);
  const day = () => K.dayOf(K.S.t);
  // 輪＝floor((日 − 1) ÷ 重置天數)（3.5）
  const cycleOf = (id, d) => Math.floor(((d === undefined ? day() : d) - 1) / (DG(id).reset || SZ(id).reset));
  const cycleStart = (id, c) => c * (DG(id).reset || SZ(id).reset) + 1;
  const daysLeft = (id) => (DG(id).left ? DG(id).left() : cycleStart(id, cycleOf(id) + 1) - day());
  const floorName = (id, f) => (DG(id).floorNames && DG(id).floorNames[f]) || '第 ' + (f + 1) + ' 層';
  const deepOf = (id, f) => Math.max(0, f - coreOf(id) + 1); // 第幾層深層（核心層＝0）
  // 掉落層級（7.1）：該層的表、高一級的表（最高到該規模的上限）；核心層抽到傳奇改稀有（傳奇只在深層）
  function tierKey(id, f) { const g = DG(id), d = LO.size[g.size]; return (Array.isArray(g.loot) && g.loot[f]) || d[Math.min(f, d.length - 1)]; }
  function upKey(id, k) { const o = LO.order, i = o.indexOf(k); return o[Math.max(i, Math.min(i + 1, o.indexOf(LO.cap[DG(id).size])))]; }
  function eqW(w, deep) { if (deep || !w.legend) return w; const o = Object.assign({}, w); o.rare = (o.rare || 0) + o.legend; delete o.legend; return o; }
  const tierOf = (id, f) => { const L = LO[tierKey(id, f)]; return { silver: L.silver, eq: eqW(L.eq, deepOf(id, f)), mats: L.mats }; };

  function rec(id) {
    const S = K.S; if (!S.dun) S.dun = {};
    const old = S.dun[id];
    if (old && (old.cycle === cycleOf(id) || old.at)) return old;
    // kills 跨輪累計（mil.js 的「清窟」差事看它有沒有變）
    return (S.dun[id] = { cycle: cycleOf(id), deepest: 0, cleared: false, at: null, prev: null, floors: [], run: null, kills: old ? old.kills : 0, carry: null, light: { lit: false, lantern: 0, torch: 0, spell: 0 }, channel: null });
  }
  const cur = () => { const S = K.S, r = S && S.dun && on(dunId()) && S.dun[dunId()]; return r && r.at ? r : null; };
  function floorOf(id, f) {
    const r = rec(id);
    if (!r.floors[f]) { const tag = 'dun:' + id + ':' + (f + 1), d0 = cycleStart(id, r.cycle); r.floors[f] = GEN.gen(genOpts(id, f), (i) => K.wrnd(tag, d0, i)); }
    return r.floors[f];
  }
  // 生成一層的參數（測試與模擬也用：拿掉 content 就是 DEV-DUN-b 的那一層，格局、怪群、巡邏路線完全一樣）
  function genOpts(id, f) {
    const g = DG(id), z = SZ(id), grid = g.grid || z.grid, n = total(id), cnt = Object.assign({}, D.DUN_COUNT[g.size], g.count);
    const bossFloor = f === coreOf(id) - 1 || f === n - 1;
    const content = contentOf(id, g, f, cnt);
    content.fixed = (g.fixed || []).filter((x) => x.floor === f + 1); // 固定房（古物槽、盜洞口）：放完其他內容才放，不擲骰
    return { w: grid[0], h: grid[1], open: z.open, loop: z.loop, minMain: z.minMain, pool: poolOf(g, f), nMon: cnt.mon, minFromUp: D.DUN_MON.minFromUp,
      boss: bossFloor ? g.boss.foes : null, next: bossFloor && f < n - 1, modeOf, content };
  }
  // 房間內容的數量與表（3.3、4b、9.2）：數量照 DUN_COUNT（地城可用 count 覆寫），菁英第 2 層起；小型的休息房是每層的機率
  function contentOf(id, g, f, cnt) {
    const T = theme(id), C = D.DUN_CHEST, deep = deepOf(id, f), rest = Array.isArray(cnt.rest) ? cnt.rest[Math.min(f, cnt.rest.length - 1)] : cnt.rest;
    const k = tierKey(id, f), L = LO[k], U = LO[upKey(id, k)];
    return { chest: cnt.chest, event: cnt.event, gather: cnt.gather, trap: cnt.trap, elite: f >= 1 ? cnt.elite : 0, rest,
      traps: g.traps || T.traps, events: g.events || T.events, gatherList: g.gather || T.gather, mats: L.mats, rare: L.rare, rareUp: U.rare,
      lockP: C.lockP + deep * DEEP.lockAdd, upP: C.upP, eqP: C.eqP, loot: eqW(L.eq, deep), lootUp: eqW(U.eq, deep), silver: L.silver };
  }
  const theme = (id) => D.DUN_THEMES[DG(id).theme] || D.DUN_THEMES.kiln;
  // pool 的鍵是 1 起的層；沒寫的層用前一層的
  function poolOf(g, f) { for (let k = f + 1; k > 0; k--) if (g.pool[k]) return g.pool[k]; return g.pool[Object.keys(g.pool)[0]]; }

  // ================= 視野 =================
  const idx = (F, x, y) => y * F.w + x;
  // 照明值 0–3（5.1）：提燈與照明術取一個（都是 +2），火把再 +1；熄燈＝0
  function lightOf(r) {
    const L = r && r.light; if (!L || !L.lit) return 0;
    return Math.min(LT.max, Math.max(L.lantern > 0 ? LT.lantern.add : 0, L.spell > 0 ? LT.spell.add : 0) + (L.torch > 0 ? LT.torch.add : 0));
  }
  const view = () => 1 + lightOf(cur());
  // 視野內的格：沿接通的路走 view() 步內（牆擋得住）
  function sight(F, at) { return GEN.bfs(F, idx(F, at.x, at.y), null, view()); }
  function look(F, at) {
    const d = sight(F, at); let s = F.seen.split('');
    d.forEach((v, k) => { if (v >= 0) s[k] = '1'; });
    F.seen = s.join('');
    spot(F, d);
  }
  const monAt = (F, k) => F.mons.find((m) => idx(F, m.x, m.y) === k);
  const visibleMons = (F, at) => { const d = sight(F, at); return F.mons.filter((m) => d[idx(F, m.x, m.y)] >= 0); };

  // ================= 時間：每步 5 分鐘、疲累 +0.25、飽食 −0.33 =================
  // passTime 結束會把飽食、疲累、寒意、生命取整，5 分鐘的零頭會被吃掉；小數零頭記在 r.carry，下一步再加回去
  const CARRY = ['food', 'fat', 'cold', 'hp'];
  function tick(r, n) {
    const S = K.S, c = r.carry || (r.carry = {}), h = (n * STP.min) / 60, opts = { fat: STP.fat * n };
    CARRY.forEach((k) => { if (c[k]) S[k] += c[k]; });
    const sim = G._debug.simulate([h], opts); // 同一段在副本上不取整（純函式）
    K.passTime(h, opts);
    CARRY.forEach((k) => { c[k] = Math.round(sim[k]) === S[k] ? sim[k] - S[k] : 0; });
  }

  // ================= 進出 =================
  // game.js enterNode 的地城分支呼叫（S.scene 已經是 'dungeon'）
  function enter(id) {
    const S = K.S; if (!S.dun) S.dun = {};
    Object.keys(S.dun).forEach((k) => { if (k !== id && S.dun[k].at) S.dun[k].at = null; }); // 從別的路離開過（例如測試直接搬人）：算已經出來了
    rec(id);
  }
  function start() { return enterAt(0, 'up'); }
  // 從門口直接到第 f 層的某個樓梯（which：'up' 入口樓梯；'hole' 盜洞口，js/grave.js 用）
  function enterAt(f, which) {
    const S = K.S, id = dunId(); if (!on(id) || S.dead || S.combat || cur()) return false;
    const r = rec(id); r.run = { t0: S.t, silver: 0, eq: 0, kills: 0 };
    toFloor(r, id, f, which);
    K.log(tx(STR.log.enter, { name: nm(id), floor: floorName(id, f) }));
    K.commit(); return true;
  }
  // 熟路：從入口直接到這一輪到過的最深層入口，每層 15 分鐘，路上不碰怪（3.5）
  function shortcut() {
    const S = K.S, id = dunId(); if (!on(id) || S.dead || S.combat || cur()) return false;
    const r = rec(id); if (r.deepest < 2) return false;
    r.run = { t0: S.t, silver: 0, eq: 0, kills: 0 };
    K.passTime(STP.shortcut * (r.deepest - 1));
    if (S.dead) return K.commit();
    for (let f = 0; f < r.deepest - 1; f++) mistIn(id, f); // 熟路也是一層一層走下去
    toFloor(r, id, r.deepest - 1, 'up');
    K.log(tx(STR.log.shortcut, { floor: floorName(id, r.deepest - 1) }));
    K.commit(); return true;
  }
  function toFloor(r, id, f, which) {
    const F = floorOf(id, f), p = F[which];
    r.at = { f, x: p[0], y: p[1] }; r.prev = null;
    r.deepest = Math.max(r.deepest, f + 1);
    if (which !== 'down') mistIn(id, f); // 往下走進一層（上樓回去不算）
    // 活著的怪群回到原位、忘了你（3.5）；偵察聽到的也作廢
    F.mons.forEach((m) => { m.x = m.home[0]; m.y = m.home[1]; m.st = 'home'; m.tgt = null; m.lost = 0; m.wait = 0; m.ri = m.route ? 1 : 0; });
    F.heard = null;
    look(F, r.at);
  }
  // 裂口的侵蝕（5.3、8.3）：每進一層 +mist，深層 +DUN_DEEP.mist；紅霧潮來襲時再 +1（同舊制）
  function mistIn(id, f) {
    const g = DG(id); if (!g.mist) return;
    const ev = G.wxEventAt && G.wxEventAt(), red = D.WX.REDMIST.WEST.includes(id) && ev && ev.phase === 'strike' && ev.kind === 'redmist' ? D.WX.REDMIST.DELVE_EXTRA : 0;
    G._debug.addCorrupt((deepOf(id, f) ? DEEP.mist : g.mist) + red);
  }
  // 站在哪種樓梯上（盜洞口 hole 也算樓梯，可以撤出；8.2）
  const atStair = (r) => { const F = r.floors[r.at.f]; return ['up', 'down', 'hole'].filter((k) => F[k] && F[k][0] === r.at.x && F[k][1] === r.at.y); };
  const canDown = (r, id) => atStair(r).includes('down') && r.at.f + 1 < total(id);
  const canUp = (r) => atStair(r).includes('up') && r.at.f > 0;
  function down() {
    const r = cur(), S = K.S, id = dunId(); if (!r || S.combat || S.dead || !canDown(r, id)) return false;
    tick(r, STP.stairs); if (S.dead) return K.commit();
    toFloor(r, id, r.at.f + 1, 'up');
    K.log(tx(STR.log.down, { floor: floorName(id, r.at.f) }));
    K.commit(); return true;
  }
  function up() {
    const r = cur(), S = K.S, id = dunId(); if (!r || S.combat || S.dead || !canUp(r)) return false;
    tick(r, STP.stairs); if (S.dead) return K.commit();
    toFloor(r, id, r.at.f - 1, 'down');
    K.log(tx(STR.log.up, { floor: floorName(id, r.at.f) }));
    K.commit(); return true;
  }
  // 撤出：只能站在樓梯格；0.5 小時 × 第幾層，路上不碰怪（5.5）
  function out() {
    const r = cur(), S = K.S, id = dunId(); if (!r || S.combat || S.dead) return false;
    if (!atStair(r).length) { K.log(STR.log.notStair, 'bad'); K.emit(); return false; }
    const h = STP.outH * (r.at.f + 1);
    leave(r);
    K.passTime(h);
    K.log(tx(STR.log.out, { name: nm(id), m: Math.round(h * 60) }));
    K.commit(); return true;
  }

  // 出到地城外（樓梯撤出、回程卷軸、回程術共用）：帶出來的撿骨人在這時才算救出（4b.3）
  function leave(r) {
    r.at = null; r.prev = null; r.carry = null;
    if (r.escort) {
      r.escort = false;
      if (window.SHL_FAVOR) window.SHL_FAVOR.add('shigu', 2, 'dun_bone');
      if (window.SHL_DYN) window.SHL_DYN.law('alms', { seen: true });
      K.log(STR.log.escortOut, 'good');
    }
    const g = DG(dunId()); if (g && g.exit) g.exit(); // 動態地城：出來就回到那個點上
  }

  // ================= 走 =================
  // 沿見過的格找最短路；路上不經過看得見（或見過）的怪群，終點可以是怪群那格
  function pathTo(r, k) {
    const F = r.floors[r.at.f], s = idx(F, r.at.x, r.at.y);
    if (F.seen[k] !== '1') return null;
    const d = GEN.bfs(F, s, (j) => F.seen[j] === '1' && (j === k || (!monAt(F, j) && !trapKnown(F, j))));
    if (d[k] < 0) return null;
    const path = [k];
    while (d[path[0]] > 1) { const c = path[0]; path.unshift(GEN.adj(F, c).find((j) => d[j] === d[c] - 1)); }
    return d[k] === 0 ? [] : path;
  }
  // 點一格：相鄰就走一步；遠處就沿已知的路一步一步走，新的怪群進視野、開戰或死了就停
  function go(x, y) {
    const r = cur(), S = K.S; if (!r || S.combat || S.dead) return false;
    const F = r.floors[r.at.f], path = pathTo(r, idx(F, x, y));
    if (!path) { K.log(STR.log.noPath, 'bad'); K.emit(); return false; }
    for (let i = 0; i < path.length; i++) {
      const k = path[i], seen0 = visibleMons(F, r.at), ch0 = F.mons.filter((m) => m.st === 'chase'), tr0 = F.traps.filter((t) => t.found).length;
      const bm = i > 0 && i < path.length - 1 && monAt(F, k); // 自動走的路上被怪擋住（終點以外）：停
      if (bm) { K.log(tx(STR.log.blocked, { what: monName(bm) })); break; }
      step(r, F, k);
      if (S.combat || S.dead || !r.at || S.event) break;
      if (i < path.length - 1 && F.traps.filter((t) => t.found).length > tr0) { K.log(STR.log.stopTrap); break; } // 察覺陷阱就停（AC-DUN-12）
      const nw = visibleMons(F, r.at).filter((m) => !seen0.includes(m));
      if (nw.length) { K.log(tx(STR.log.stop, { what: monName(nw[0]) })); break; }
      const cw = F.mons.filter((m) => m.st === 'chase' && !ch0.includes(m));
      if (cw.length) { const v = visibleMons(F, r.at).find((m) => cw.includes(m)); K.log(v ? tx(STR.log.chased, { what: monName(v) }) : STR.log.chasedDark, 'bad'); break; }
    }
    K.commit(); return true;
  }
  const visG = (F, at) => new Set(visibleMons(F, at).map((m) => m.g));
  function step(r, F, k) {
    const S = K.S, vis = visG(F, r.at); // 先手看的是「這一步之前」你看不看得到牠
    r.prev = [r.at.x, r.at.y];
    r.at.x = k % F.w; r.at.y = (k / F.w) | 0;
    look(F, r.at);
    tick(r, 1); burn(r); if (S.dead) return;
    const m = monAt(F, k);
    if (m) return fight(r, F, m, m.boss || aware(m) ? 'normal' : 'stun'); // 你走進牠的格（4.5 第 1、2、5 列）
    const t = trapAt(F, k);
    if (t) { t.done = true; spring(r, t.k); if (S.dead) return; } // 沒察覺、或察覺了硬走（4b.1）
    monTurn(r, F, vis);
    if (S.combat || S.dead || !r.at) return;
    const rm = roomAt(F, k);
    if (rm && rm.k === 'event' && !rm.done && !rm.met) openEvent(r, F, rm); // 事件房：走進去才知道是哪一件
  }
  // 原地過一步（等、點燈、丟肉…）：時間照走、怪物照動。被碰上回 false
  function pass(r, F) {
    const S = K.S, vis = visG(F, r.at);
    tick(r, 1); burn(r); if (S.dead) return false;
    monTurn(r, F, vis);
    return !S.combat && !S.dead && !!r.at;
  }
  // 花 n 步做一件事：做到一半被碰上就中斷、不算（4.1）；做完才呼叫 done
  function spend(n, done) {
    const r = cur(), S = K.S; if (!r || S.combat || S.dead) return false;
    const F = r.floors[r.at.f];
    for (let i = 0; i < n; i++) if (!pass(r, F)) { if (S.combat && n > 1) K.log(STR.log.broke, 'bad'); K.commit(); return false; }
    if (done) done(r, F);
    K.commit(); return true;
  }

  // ================= 照明（5.1、5.2） =================
  // 每一步燒：提燈的油燒乾就自動添下一份（行囊裡有油的話），火把燒完就沒了
  function burn(r) {
    const L = r.light; if (!L || !L.lit) return;
    if (L.lantern > 0 && --L.lantern === 0) {
      if (K.countItem('lantern') && K.countItem(LT.lantern.oil)) { K.removeItem(LT.lantern.oil, 1); L.lantern = LT.lantern.steps; K.log(STR.log.oil); }
      else K.log(STR.log.lampOut, 'bad');
    }
    if (L.torch > 0 && --L.torch === 0) K.log(STR.log.torchOut, 'bad');
    if (L.spell > 0) L.spell--;
  }
  const lampOk = (r) => K.countItem('lantern') > 0 && (r.light.lantern > 0 || K.countItem(LT.lantern.oil) > 0);
  const torchOk = () => LT.torch.cost.every(([k, n]) => K.countItem(k) >= n);
  // 點燈：點起提燈（沒油了就先添一份）與剩下的火把；1 步
  function canLight(r) { return !lightOf(r) && (lampOk(r) || r.light.torch > 0 || r.light.spell > 0); }
  function light() {
    const r = cur(); if (!r || K.S.combat) return false;
    if (!canLight(r)) { K.log(STR.log.noLight, 'bad'); K.emit(); return false; }
    return spend(STP.light, (r) => {
      const L = r.light;
      if (K.countItem('lantern') && L.lantern <= 0 && K.countItem(LT.lantern.oil)) { K.removeItem(LT.lantern.oil, 1); L.lantern = LT.lantern.steps; }
      L.lit = true; look(r.floors[r.at.f], r.at); K.log(STR.log.light);
    });
  }
  // 點一支新火把：柴 1＋火折子 1，+1、12 步；1 步
  function torch() {
    const r = cur(); if (!r || K.S.combat || r.light.torch > 0 || !torchOk()) return false;
    return spend(STP.light, (r) => {
      LT.torch.cost.forEach(([k, n]) => K.removeItem(k, n));
      r.light.torch = LT.torch.steps; r.light.lit = true; look(r.floors[r.at.f], r.at); K.log(STR.log.torch);
    });
  }
  // 熄燈：不花步數；剩下的油與火把留著，再點要 1 步
  function dark() {
    const r = cur(); if (!r || K.S.combat || !r.light.lit) return false;
    r.light.lit = false; K.log(STR.log.dark); K.commit(); return true;
  }
  // 照明術的接口（5.6；DEV-MAGIC 呼叫）：照明 +2、持續 n 步，跟提燈取一個
  function lightSpell(n) { const r = cur(); if (!r) return false; r.light.spell = n; r.light.lit = true; look(r.floors[r.at.f], r.at); K.emit(); return true; }

  // ================= 你能做的事（4.6） =================
  const wait = () => spend(STP.wait, () => K.log(STR.log.wait));
  // 丟生肉（meat）、下捕獸夾（trap）在你的格；做完才放、才扣
  function drop(kind) {
    if (!cur() || !K.countItem(kind)) return false;
    return spend(STP[kind], (r, F) => {
      K.removeItem(kind, 1); F.marks.push({ x: r.at.x, y: r.at.y, k: kind });
      K.log(STR.log[kind]);
    });
  }
  // 側耳細聽：1 步，3＋floor(探幽÷25) 步內（直線格數，牆擋不住聲音）所有怪群的位置；給探幽熟練
  const hearOf = () => MON.hear0 + Math.floor(K.profLv('tanyou') / MON.hearPer);
  function listen() {
    return spend(STP.listen, (r, F) => {
      const n = hearOf(), list = F.mons.filter((m) => Math.abs(m.x - r.at.x) + Math.abs(m.y - r.at.y) <= n).map((m) => ({ x: m.x, y: m.y, e: m.foes[0], g: m.g }));
      F.heard = { t: F.t || 0, list };
      K.gainProf('tanyou', 1);
      K.log(list.length ? tx(STR.log.listen, { what: tx(STR.log.listenHit, { n: list.length }) }) : STR.log.listenNone);
    });
  }

  // ================= 怪物回合（4.1–4.4） =================
  const EN = (e) => D.ENEMIES[e], OV = (e) => (MON.over && MON.over[e]) || {};
  const RANK = { slow: 0, norm: 1, fast: 2 };
  const mvCls = (e) => OV(e).mv || (EN(e).spd >= MON.fast ? 'fast' : EN(e).spd <= MON.slow ? 'slow' : 'norm');
  // 一群的移動用比較慢的那隻
  const mvOf = (m) => m.foes.map(mvCls).sort((a, b) => RANK[a] - RANK[b])[0];
  const baseSense = (e) => (OV(e).sense !== undefined ? OV(e).sense : MON.sense + (EN(e).beast ? MON.beastAdd : 0) + (mvCls(e) === 'slow' ? MON.slowAdd : 0));
  // 預設行為（4.2 的表）：慢的、走路常速的野獸守點；其他巡邏
  function modeOf(foes) { const e = foes[0], o = OV(e); if (o.mode) return o.mode; const c = mvCls(e); return c === 'slow' || (EN(e).beast && c === 'norm') ? 'guard' : 'patrol'; }
  // 怪物對你的感知（4.3）＝該怪物的感知＋亮著＋沉重以上−探幽 50，最少 1；兩隻一群取高的；菁英 +1、深層每深一層 +1
  function senseOf(r, m) {
    const id = dunId(), core = coreOf(id), band = K.loadBand().id;
    let s = Math.max.apply(null, m.foes.map(baseSense)) + (m.elite ? 1 : 0) + Math.max(0, r.at.f - core + 1) * MON.deepSense;
    if (lightOf(r) >= 1) s += LT.litSense;
    if (band === 'heavy' || band === 'over') s += MON.loadAdd;
    if (K.profLv('tanyou') >= MON.quietLv) s -= 1;
    if (r.escort) s += 1; // 帶著撿骨人走（4b.3）
    // 熄燈（照明 0）時，還沒盯上你的怪再 −darkSub，下限 darkMin（可以到 0：走到牠隔壁也不一定發現）；已經在追的不受影響（4.3，2026-11-30 依製作人決定調整）
    if (!lightOf(r) && !aware(m)) return Math.max(MON.darkMin, s - (m.foes.some((e) => EN(e).beast) ? MON.darkBeast : MON.darkSub)); // 野獸靠鼻子，減得少
    return Math.max(1, s);
  }
  const aware = (m) => m.st === 'chase' || m.st === 'dazed';
  // 這一步牠走幾格：快的每步 1 格、每 2 步多 1 格；常的 1 格；慢的每 2 步 1 格
  const movesOf = (m, t) => { const c = mvOf(m); return c === 'fast' ? 1 + (t % 2 === 0 ? 1 : 0) : c === 'slow' ? (t % 2 === 0 ? 1 : 0) : 1; };
  // 你躲在休息房裡（門閂上）：怪物進不來、感知不到你（4.6；休息房由 DEV-DUN-c 放進 F.rest）
  const hidden = (r, F) => !!(F.rest && F.rest[0] === r.at.x && F.rest[1] === r.at.y);
  // vis：這一步之前你看得到的怪群（決定牠撲上來時是不是伏擊）
  function monTurn(r, F, vis) {
    const me = idx(F, r.at.x, r.at.y), hide = hidden(r, F), seeNow = sight(F, r.at);
    const t = (F.t = (F.t || 0) + 1);
    for (const m of F.mons.slice()) {
      if (m.boss) continue; // 首領不動，守在王房
      if (m.react > 0) { m.react--; continue; } // 剛發現你：還在愣著（react 大於 1 步時）
      // 吃餌、受困、愣住：等完才動
      if (m.wait > 0) {
        if (--m.wait > 0) continue;
        if (m.st === 'bait') { m.st = 'back'; continue; }
        m.st = 'chase'; m.tgt = [r.at.x, r.at.y]; m.lost = 0; continue; // 受困、愣住之後追擊（4.4、4.5）
      }
      const sense = senseOf(r, m), beast = m.foes.some((e) => EN(e).beast);
      let felt = false;
      for (let n = movesOf(m, t); n > 0; n--) {
        const here = idx(F, m.x, m.y), dMe = GEN.bfs(F, here);
        felt = !hide && dMe[me] >= 0 && dMe[me] <= sense;
        // 餌：野獸只要肉在感知 +2 以內就先去吃（4.6）
        const meat = beast && F.marks.find((k) => k.k === 'meat' && dMe[idx(F, k.x, k.y)] >= 0 && dMe[idx(F, k.x, k.y)] <= sense + MON.baitAdd);
        if (meat) { m.st = 'lure'; m.tgt = [meat.x, meat.y]; }
        else if (felt) {
          const fresh = m.st !== 'chase';
          m.st = 'chase'; m.tgt = [r.at.x, r.at.y]; m.lost = 0;
          // 剛發現你：看得見的怪這一步先不動，下一步才靠近，讓你來得及退開或繞路（4.5，2026-11-30 依製作人決定調整）；
          //   你看不見的照舊直接撲過來（不然摸黑就沒有伏擊）。m.spot 記下是第幾步發現的（畫面標「剛發現你」）
          if (fresh && MON.react > 0 && seeNow[here] >= 0) { m.spot = t; m.react = MON.react - 1; break; }
        }
        else if (m.st === 'lure') m.st = 'back'; // 肉被別群吃掉了
        const goal = target(m);
        if (!goal) break;
        const g = idx(F, goal[0], goal[1]);
        if (g === here) { arrive(F, m); break; }
        const nx = nextStep(F, m, here, g, me, hide);
        if (nx < 0) break; // 路被擋住：這一步不動
        m.x = nx % F.w; m.y = (nx / F.w) | 0;
        if (nx === me) return fight(r, F, m, vis.has(m.g) ? 'seen' : 'ambush'); // 牠走進你的格（4.5 第 3、4 列）
        const trap = F.marks.find((k) => k.k === 'trap' && k.x === m.x && k.y === m.y);
        if (trap) { F.marks = F.marks.filter((k) => k !== trap); m.st = 'stuck'; m.wait = MON.trapSteps; m.trapped = true; if (sight(F, r.at)[nx] >= 0) K.log(tx(STR.log.trapHit, { what: monName(m) }), 'good'); break; }
        if (nx === g) { arrive(F, m); if (m.st === 'bait') break; }
      }
      // 追到最後感知到你的那格還感知不到你：再找 lostSteps 步，都沒感知到就回家（4.4）
      if (m.st === 'chase' && !felt && m.tgt && m.tgt[0] === m.x && m.tgt[1] === m.y && ++m.lost >= MON.lostSteps) { m.st = 'back'; m.lost = 0; }
    }
  }
  // 現在要往哪走：追擊、聞肉→目標格；回家→原位；巡邏→路線上的下一點；守點→不動
  function target(m) {
    if (m.st === 'chase' || m.st === 'lure') return m.tgt;
    if (m.st === 'back') return m.home;
    if (m.mode === 'patrol' && m.route) return m.route[m.ri || 0];
    return null;
  }
  function arrive(F, m) {
    if (m.st === 'lure') { const k = F.marks.find((x) => x.k === 'meat' && x.x === m.x && x.y === m.y); F.marks = F.marks.filter((x) => x !== k); m.st = 'bait'; m.wait = MON.baitSteps; return; }
    if (m.st === 'back') { m.st = 'home'; m.tgt = null; m.ri = m.route ? 1 : 0; return; }
    if (m.st === 'home' && m.route) m.ri = ((m.ri || 0) + 1) % m.route.length;
  }
  // 往 g 走的下一格：沿接通的最短路，不走進別群的格（你的格可以，碰上就開戰）；你躲在休息房時不走進你的格
  function nextStep(F, m, here, g, me, hide) {
    const ok = (j) => (j === me ? !hide : !F.mons.some((o) => o !== m && idx(F, o.x, o.y) === j));
    const d = GEN.bfs(F, g, ok);
    if (d[here] < 0) return -1;
    const nx = GEN.adj(F, here).find((j) => d[j] === d[here] - 1 && ok(j));
    return nx === undefined ? -1 : nx;
  }
  const monName = (m) => m.foes.map((e) => D.ENEMIES[e].name).join('＋');

  // ================= 戰鬥（4.5：不擲骰，看「看不看得到」） =================
  // open：'stun' 你摸到沒發現你的怪＝你先手；'normal' 你走進正在追你的怪或王房；'seen' 牠走進你的格、前一步你看得到牠；'ambush' 前一步看不到＝被伏擊
  const OPEN = { stun: { stun: 1 }, ambush: { ambush: true }, normal: {}, seen: {} };
  function fight(r, F, m, open) {
    const id = dunId();
    const ctx = { type: 'dun', ext: 'dun', node: DG(id).near || id, dun: id, floor: r.at.f, label: floorName(id, r.at.f), g: m.g, boss: !!m.boss, elite: !!m.elite, open, at: [r.at.x, r.at.y] };
    if (open === 'ambush') K.log(tx(STR.log.ambush, { what: monName(m) }), 'bad');
    else if (open === 'seen') K.log(tx(STR.log.seen, { what: monName(m) }));
    K.startCombat(m.foes, ctx, OPEN[open]);
  }
  const ctxRec = (ctx) => { const r = K.S.dun && K.S.dun[ctx.dun || ctx.node]; const F = r && r.floors[ctx.floor]; return { r, F, m: F && F.mons.find((x) => x.g === ctx.g) }; };
  // 撤退過的怪群：開場生命照上次結束時
  TM.on('combat.start', (e) => {
    if (!e.ctx || e.ctx.type !== 'dun') return;
    const { r, m } = ctxRec(e.ctx); if (!m) return;
    const mul = (en, hp, dmg) => { en.hp = en.max = Math.round(en.max * hp); en.dmgMul = (en.dmgMul || 1) * dmg; if (en.intent && en.intent.range) en.intent.range = en.intent.range.map((x) => Math.round(x * dmg)); };
    // 深層（6.2）：生命 ×(1＋0.2d)、傷害 ×(1＋0.1d)，名字前加「深・」；最深一層的王另取名、再乘菁英倍率
    const did = e.ctx.dun || e.ctx.node, dp = deepOf(did, e.ctx.floor), g = DG(did);
    if (dp) e.enemies.forEach((en) => { mul(en, 1 + DEEP.hp * dp, 1 + DEEP.dmg * dp); en.name = m.boss && g.deepBoss && g.deepBoss.name ? g.deepBoss.name : STR.deep + en.name; });
    // 菁英：生命 ×1.5、傷害 ×1.2（同墓主不安的掛法，rollIntent 讀 dmgMul）
    if (m.elite || (m.boss && dp)) e.enemies.forEach((en) => mul(en, D.DUN_ELITE.hp, D.DUN_ELITE.dmg));
    // 供桌上過香：下一場對方開場站不穩（4b.3；規格寫會心 +10%，戰鬥段不歸這一包改，先用失衡代替）
    if (r && r.blessed) { r.blessed = false; e.enemies.forEach((en) => { en.stag = Math.max(en.stag || 0, 1); en.charged = false; }); K.log(STR.log.blessed, 'good'); }
    if (m.hp) e.enemies.forEach((en, i) => { if (m.hp[i] !== undefined) en.hp = Math.max(1, Math.min(en.max, m.hp[i])); });
    // 踩過捕獸夾：開場失衡（同山獵盟的設陷），少 15% 生命（4.6）
    if (m.trapped) {
      m.trapped = false;
      e.enemies.forEach((en) => { en.stag = Math.max(en.stag || 0, 1); en.charged = false; en.hp = Math.max(1, Math.round(en.hp * (1 - MON.trapHp))); });
      K.log(STR.log.trapOpen, 'good');
    }
  });
  // 掉落（7.1；DEV-DUN-d）：一般怪群＝該層的銀＋25% 一件；菁英＝銀 ×2＋必掉一件（高一級的表）＋極稀有材料；
  //   王＝王的表（核心王照規模、最深一層的王用深王的表）＋殘卷（第一次）、地城的額外材料、見聞。擲骰一律世界擲骰（這一輪、這一群固定）
  const pickU = (w, u) => { const ks = Object.keys(w); let t = 0; ks.forEach((k) => (t += w[k])); let x = u * t; for (const k of ks) { x -= w[k]; if (x < 0) return k; } return ks[ks.length - 1]; };
  TM.on('combat.win', (e) => {
    const ctx = e.ctx; if (!ctx || ctx.type !== 'dun') return;
    const S = K.S, id = ctx.dun || ctx.node, g = DG(id), gains = e.gains, dp = deepOf(id, ctx.floor), { r } = ctxRec(ctx);
    const u = (i) => K.wrnd('dunx:' + id + ':' + (ctx.floor + 1) + ':drop:' + ctx.g, cycleStart(id, r ? r.cycle : cycleOf(id)), i);
    const ri = (a, i) => a[0] + Math.floor(u(i) * (a[1] - a[0] + 1));
    let silver = 0;
    if (ctx.boss) {
      const B = LO.boss[(dp && LO.deepOf[g.size]) || (typeof g.boss.loot === 'string' && g.boss.loot) || LO.bossOf[g.size]];
      silver += ri(B.silver, 0);
      gains.push(K.lootEq(pickU(B.eq, u(1))));
      (B.extra || []).forEach(([k, n]) => gains.push({ k, n }));
      if (!dp) { // 殘卷、地城的額外材料、見聞只在核心王
        const X = g.boss;
        if (X.scroll && !S.skills.includes(D.ITEMS[X.scroll].skill) && K.countItem(X.scroll) === 0) gains.push({ k: X.scroll, n: 1 });
        if (X.extra) gains.push({ k: X.extra[0], n: X.extra[1] });
        if (X.codex) G._debug.addCodex(X.codex, nm(id));
      }
    } else {
      const k = tierKey(id, ctx.floor), L = LO[k];
      if (ctx.elite) {
        const U = LO[upKey(id, k)];
        silver += 2 * ri(L.silver, 0);
        gains.push(K.lootEq(pickU(eqW(U.eq, dp), u(1))));
        U.rare.forEach(([it, n, p], i) => { if (u(10 + i) < p) gains.push({ k: it, n }); });
      } else {
        silver += ri(L.silver, 0);
        if (u(2) < LO.monEq) gains.push(K.lootEq(pickU(eqW(L.eq, dp), u(1))));
      }
    }
    ctx.bonusSilver = (ctx.bonusSilver || 0) + silver;
    if (r && r.run) { r.run.silver += silver; r.run.eq += gains.filter((x) => x.k === 'eq').length; }
  });
  // game.js endCombat／lootDone 交回來（ctx.ext === 'dun'）
  function combatEnd(ctx, how, c) {
    const { r, F, m } = ctxRec(ctx);
    if (r && F && m) {
      if (how === 'win') {
        F.mons = F.mons.filter((x) => x !== m); r.kills++; if (r.run) r.run.kills++;
        if (m.boss) bossDown(r, F, ctx.dun || ctx.node, ctx.floor);
      } else if (c) {
        // 撤退：回前一格；這一群留在原地，記下還活著的幾隻與生命，愣住 1 步再追（4.5）
        const alive = c.enemies.filter((e) => e.hp > 0);
        if (alive.length) { m.foes = alive.map((e) => e.id); m.hp = alive.map((e) => e.hp); }
        if (!m.boss) { m.st = 'dazed'; m.wait = 1; }
        if (r.prev && r.at) { r.at.x = r.prev[0]; r.at.y = r.prev[1]; }
      }
      // 戰鬥的聲音：3 步內的怪群都往那一格過來看（4.3）
      if (ctx.at) {
        const d = GEN.bfs(F, idx(F, ctx.at[0], ctx.at[1]));
        F.mons.forEach((x) => { const v = d[idx(F, x.x, x.y)]; if (x !== m && !x.boss && !x.wait && v >= 0 && v <= MON.alertRange) { x.st = 'chase'; x.tgt = ctx.at.slice(); x.lost = 0; } });
      }
    }
    back();
  }
  // 回到地城畫面：地圖點照舊 enterNode；動態地城人還在近點上，只換畫面
  function back() { const S = K.S; if (!S.dunAt) return K.enterNode(S.loc); S.event = null; S.loot = null; S.combat = null; S.scene = 'dungeon'; }
  // 王倒下：這一輪清空；要開深層的話王房旁邊的石壁打通成下樓梯，不然王房本身變成樓梯（3.2 第 7.1 步、6.2）
  function bossDown(r, F, id, f) {
    if (!deepOf(id, f)) { r.cleared = true; K.questProgress('clear', id); if (DG(id).clear) DG(id).clear(); } // 打倒核心首領＝清空（3.5）；深層王不再算一次
    K.log(STR.log.boss, 'good');
    if (F.next) {
      const k = idx(F, F.next[0], F.next[1]), b = idx(F, F.boss[0], F.boss[1]), lo = Math.min(k, b), hi = Math.max(k, b);
      F.cell = F.cell.slice(0, k) + '2' + F.cell.slice(k + 1);
      F.link[lo] |= hi === lo + 1 ? 1 : 2;
      F.down = F.next.slice();
      if (r.at) look(F, r.at);
      K.log(STR.log.deep, 'good');
    } else F.down = F.boss.slice();
  }
  K.ext('dun', { choose: (k, ev) => evChoose(k, ev), done: back, combatEnd });

  // ================= 房間內容（4b；DEV-DUN-c） =================
  const TR = D.DUN_TRAP, CH = D.DUN_CHEST, RS = D.DUN_REST, SICK = () => window.SHL_SICK;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  // 這一輪、這一層的世界擲骰（同一輪結果固定，讀檔重來也一樣；不吃 S.rng）
  const roll = (r, tag, i) => K.wrnd('dunx:' + dunId() + ':' + (r.at.f + 1) + ':' + tag, cycleStart(dunId(), r.cycle), i || 0);
  const trapAt = (F, k) => F.traps.find((t) => !t.done && idx(F, t.x, t.y) === k);
  const trapKnown = (F, k) => { const t = trapAt(F, k); return !!(t && t.found); };
  const roomAt = (F, k) => F.rooms.find((x) => idx(F, x.x, x.y) === k);
  const here = (r) => { const F = r.floors[r.at.f], k = idx(F, r.at.x, r.at.y); return { F, k, rm: roomAt(F, k) }; };
  // 摸黑（照明 0）時察覺率 ×darkDet、觸發 ×darkHurt（2026-11-30 依製作人決定調整：摸黑的風險在陷阱）
  const detP = (r) => clamp((TR.det0 + (K.attrVal('ling') - 10) * TR.detLing + K.profLv('tanyou') * TR.detTan + lightOf(r) * TR.detLight) * (lightOf(r) ? 1 : TR.darkDet), TR.detMin, TR.detMax);
  const trapMul = (r) => (lightOf(r) ? 1 : TR.darkHurt);
  const disP = () => clamp(TR.dis0 + K.profLv('tanyou') * TR.disTan, TR.dis0, TR.disMax);
  const pickP = () => Math.min(CH.pickMax, (K.countItem('pickaxe') ? CH.pickAxe : CH.pick0) + (K.attrVal('li') - 10) * CH.pickLi);
  // 察覺：陷阱第一次進到視野 range 步內判一次（4b.1）；察覺了給探幽熟練
  function spot(F, d) {
    const r = cur(); if (!r) return;
    F.traps.forEach((t, i) => {
      const v = d[idx(F, t.x, t.y)]; if (t.done || t.found || t.rolled || v < 0 || v > TR.range) return;
      t.rolled = true;
      if (roll(r, 'det', i) < detP(r)) { t.found = true; K.gainProf('tanyou', 2); K.log(tx(STR.log.spot, { name: D.DUN_TRAPS[t.k].name }), 'good'); }
    });
  }
  // 觸發一個陷阱（踩到、拆失敗、撬箱失敗）：照 D.DUN_TRAPS
  function spring(r, kind) {
    const T = D.DUN_TRAPS[kind], S = K.S, out = [], hm = trapMul(r);
    const hp = Math.round(((T.hpPct ? Math.round(K.maxHp() * T.hpPct) : 0) + (T.hp || 0)) * hm), fat = Math.round((T.fat || 0) * hm);
    if (hp) { S.hp -= hp; out.push(tx(STR.fx.hp, { n: hp })); }
    if (fat) { S.fat = clamp(S.fat + fat, 0, 100); out.push(tx(STR.fx.fat, { n: fat })); }
    if (T.dark && r.light.lit) { r.light.lit = false; out.push(STR.fx.dark); }
    K.log(tx(STR.log.sprung, { name: T.name, fx: out.join('，') || STR.fx.none }), 'bad');
    if (K.checkDeath(T.name)) return;
    if (T.cor) G._debug.addCorrupt(T.cor);
    if (T.wound && SICK() && SICK().woundCheck) SICK().woundCheck();
    if (T.sick && SICK()) SICK().trigger(T.sick[0], 'dun', T.sick[1]);
  }
  // 相鄰、有接通、察覺了還沒拆的陷阱
  function trapNear(r) { const { F, k } = here(r); return F.traps.find((t) => t.found && !t.done && GEN.adj(F, k).includes(idx(F, t.x, t.y))) || null; }
  // 拆（3 步）：失敗照觸發；成敗都給探幽熟練
  function disarm() {
    const r = cur(); if (!r || K.S.combat || !trapNear(r)) return false;
    return spend(STP.disarm, (r, F) => {
      const t = trapNear(r); if (!t) return;
      t.done = true; K.gainProf('tanyou', 3);
      if (roll(r, 'dis', F.traps.indexOf(t)) < disP()) K.log(tx(STR.log.disarm, { name: D.DUN_TRAPS[t.k].name }), 'good');
      else { K.log(STR.log.disarmFail, 'bad'); spring(r, t.k); }
    });
  }
  // 寶箱：無鎖開 3 步；上鎖撬 6 步，失敗觸發箱上的機關（主題陷阱表抽、不判察覺），可以再撬（4b.2）
  function chest() {
    const r = cur(); if (!r || K.S.combat) return false;
    const c = here(r).rm; if (!c || c.k !== 'chest' || c.done) return false;
    if (!c.d.lock) return spend(STP.open, (r) => takeChest(r, c));
    return spend(STP.pick, (r, F) => {
      const ci = F.rooms.indexOf(c); c.tries = (c.tries || 0) + 1;
      if (roll(r, 'pick:' + ci, c.tries) < pickP()) { K.log(STR.log.picked, 'good'); takeChest(r, c); return; }
      const T = theme(dunId()).traps; K.log(STR.log.pickFail, 'bad');
      spring(r, T[Math.floor(roll(r, 'pickTrap:' + ci, c.tries) * T.length)]);
    });
  }
  function takeChest(r, c) {
    const S = K.S, d = c.d, got = [];
    c.done = true;
    if (d.silver) { S.silver += d.silver; got.push(tx(STR.fx.silver, { n: d.silver })); if (r.run) r.run.silver += d.silver; }
    const add = (it) => { const lost = K.addItem(it); got.push(K.itemName(it) + (it.n > 1 ? ' ×' + it.n : '') + (lost ? STR.fx.lost : '')); };
    if (d.eq) { add(K.lootEq(d.eq)); if (r.run) r.run.eq++; }
    if (d.mat) add({ k: d.mat[0], n: d.mat[1] });
    (d.rare || []).forEach((x) => add({ k: x[0], n: x[1] })); // 極稀有材料（DEV-DUN-d，生成時擲好）
    K.log(tx(STR.log.chest, { what: got.join('、') }), 'good');
  }
  // 採集點（4b.5）：時間、疲累、收成照野外（採藥 12 步、挖礦 24 步；每步已給 0.25 疲累，差的做完補上）
  function gather() {
    const r = cur(); if (!r || K.S.combat) return false;
    const c = here(r).rm; if (!c || c.k !== 'gather' || c.d.left <= 0) return false;
    const n = STP[c.d.kind], extra = K.gatherFat(c.d.kind) * ((n * STP.min) / 60) - n * STP.fat;
    return spend(n, () => {
      c.d.left--; if (c.d.left <= 0) c.done = true;
      K.S.fat = clamp(K.S.fat + extra, 0, 100);
      K.gatherYield({ id: 'dun', kind: c.d.kind, item: c.d.item });
    });
  }
  // 休息房（4b.4、5.5）：歇腳、生火、睡；門閂上時怪物進不來（hidden）
  const inRest = (r) => hidden(r, r.floors[r.at.f]);
  const fireOn = (F) => (F.restFire || 0) > K.S.t;
  const fireOk = () => K.countItem('wood') >= 2 && K.countItem('tinder') >= 1;
  function restAct(kind) {
    const r = cur(); if (!r || K.S.combat || !inRest(r)) return false;
    if (kind === 'rest') return spend(STP.rest, () => { K.S.fat = clamp(K.S.fat - RS.restFat, 0, 100); K.log(tx(STR.log.rest, { n: RS.restFat })); });
    if (kind === 'fire') {
      if (fireOn(r.floors[r.at.f]) || !fireOk()) return false;
      return spend(STP.fire, (r, F) => { K.removeItem('wood', 2); K.removeItem('tinder', 1); F.restFire = K.S.t + RS.fireH * 60; K.gainProf('ying', 4); K.log(tx(STR.log.fire, { h: RS.fireH })); });
    }
    if (kind === 'sleep') {
      // 睡 8 小時：時間一次過完（飽食照露宿每小時 2），之後怪物照走 96 步——你在閂上的門後，牠們進不來，醒來門外可能有怪
      const S = K.S, F = r.floors[r.at.f], lit = fireOn(F), rec = RS.sleepRec * (lit ? 1 : D.CAMP.NOFIRE_REC) * (K.countItem('bedroll') ? D.WX.CAMP.BEDROLL_REC : 1);
      const vis = visG(F, r.at);
      if (SICK()) SICK().beginSleep('camp');
      K.passTime(RS.sleepH, { food: 2 * RS.sleepH, fat: -rec });
      if (SICK()) SICK().endSleep();
      if (S.dead) return K.commit();
      for (let i = 0; i < STP.sleep && !S.combat; i++) monTurn(r, F, vis);
      K.gainProf('ying', 8);
      K.log(tx(STR.log.sleep, { h: RS.sleepH, n: Math.round(rec) }) + (lit ? '' : STR.log.sleepCold));
      K.commit(); return true;
    }
    return false;
  }

  // ================= 吟唱與回程（5.6） =================
  // channel(n, onDone, onBreak)：吟唱 n 步（spend），每步怪物照動；被碰上就打斷、呼叫 onBreak（SPEC-MAGIC 的法術也走這裡）
  function channel(n, onDone, onBreak) {
    const ok = spend(n, onDone);
    if (!ok && onBreak) onBreak();
    return ok;
  }
  // 回程卷軸：讀 2 步，讀完才扣、立刻到地城外；被碰上就斷、不消耗
  function scroll() {
    const r = cur(); if (!r || K.S.combat || !K.countItem('scroll_back')) return false;
    const id = dunId();
    return channel(STP.scroll, (r) => { K.removeItem('scroll_back', 1); leave(r); K.log(tx(STR.log.scroll, { name: nm(id) })); }, () => K.log(STR.log.scrollBreak, 'bad'));
  }
  // 回程術（接口，術本身在 DEV-MAGIC）：魔法包提供 SHL_MAGIC.dunRecall()——付 MP 等代價、能唸就回 true；之後吟唱 recall 步
  //   （SHL_MAGIC.dunRecallSteps 可覆寫）；被打斷時呼叫 SHL_MAGIC.dunRecallBreak（有的話）。SHL_MAGIC 沒有 dunRecall 時這個選項不出現
  const hasHook = () => !!(window.SHL_MAGIC && typeof window.SHL_MAGIC.dunRecall === 'function');
  const recallOk = () => hasHook() || !!(window.SHL_MAGIC && (K.S.spells || []).includes('yingui')); // DEV-FIX-PLAY：會引歸咒就有鈕（鈕走 SHL_MAGIC.fieldCast，唸完再叫 recall）
  function recall() {
    const r = cur(), M = window.SHL_MAGIC; if (!r || K.S.combat) return false;
    if (!hasHook()) { const id0 = dunId(); leave(r); K.log(tx(STR.log.recall, { name: nm(id0) })); return true; } // 引歸咒（js/magic.js）自己付氣、自己用 channel 吟唱，唸完叫這裡撤出
    if (!M.dunRecall()) return false;
    const id = dunId();
    return channel(M.dunRecallSteps || STP.recall, (r) => { leave(r); K.log(tx(STR.log.recall, { name: nm(id) })); }, () => { if (M.dunRecallBreak) M.dunRecallBreak(); K.log(STR.log.recallBreak, 'bad'); });
  }

  // ================= 事件（4b.3；SPEC-EVT 小事件的格式，處理器在 js/dun_events.js 登記進 SHL_DUN.EVENTS） =================
  const EVENTS = {};
  const EVS = () => D.DUN_EV_STR;
  // 處理器拿到的 x：r、F、room、ev、id、theme、themeId、deep；roll(tag, i) 這一件的世界擲骰；spend(n, fn) 花 n 步再做（被碰上就斷、事件留著）；
  //   res(text, cls, keep) 寫結果（keep＝還沒了結，之後站在這格還能再開）；reopen(text) 換說明重開選項
  function evCtx(r, F, room, ev) {
    const id = dunId(), ri = F.rooms.indexOf(room);
    const show = () => { K.S.event = ev; K.S.scene = 'event'; };
    return {
      r, F, room, ev, id, theme: theme(id), themeId: DG(id).theme, deep: deepOf(id, r.at.f),
      tier: tierOf(id, r.at.f), // 這一層的掉落層級（牆後的小寶箱、行囊；DEV-DUN-d）
      roll: (tag, i) => roll(r, 'ev:' + ri + ':' + tag, i),
      spend: (n, fn) => { K.S.event = null; K.S.scene = 'dungeon'; return spend(n, () => { show(); fn(); }); },
      res: (text, cls, keep) => { show(); ev.result = text; ev.dyn.opts = []; if (!keep) room.done = true; K.log(text, cls); },
      reopen: (text) => { show(); ev.dyn.text = text; ev.dyn.opts = optsOf(ev, r, F, room); },
    };
  }
  function optsOf(ev, r, F, room) {
    const E = EVENTS[ev.h], T = EVS()[ev.h], x = evCtx(r, F, room, ev);
    return E.opts(x).map((k) => ({ k, label: T.opts[k][0], note: T.opts[k][1], off: E.off ? !!E.off(x, k) : false }));
  }
  function openEvent(r, F, room) {
    const h = room.d.id; if (!EVENTS[h]) return false;
    room.met = true;
    const ev = { id: 'dun', ext: 'dun', dest: dunId(), h, ri: F.rooms.indexOf(room), result: null, dyn: { title: EVS()[h].title, text: EVS()[h].text, opts: [] } };
    ev.dyn.opts = optsOf(ev, r, F, room);
    K.S.event = ev; K.S.scene = 'event';
    return true;
  }
  // 站在還沒了結的事件房：重開（目前格的鈕）
  function eventHere() { const r = cur(); if (!r || K.S.combat) return false; const { F, rm } = here(r); if (!rm || rm.k !== 'event' || rm.done) return false; openEvent(r, F, rm); K.commit(); return true; }
  function evChoose(k, ev) {
    const r = cur(); if (!r) return;
    const F = r.floors[r.at.f], room = F.rooms[ev.ri], E = EVENTS[ev.h]; if (!room || !E) return;
    const x = evCtx(r, F, room, ev);
    if (!E.opts(x).includes(k) || (E.off && E.off(x, k))) return;
    E.choose(x, k);
  }
  // 事件用的小工具：在你旁邊冒出一群正在追你的怪（屍變）；把一面實牆打通（牆後的動靜）；這一層所有怪群都追你
  function spawnNear(r, F, foes) {
    const me = idx(F, r.at.x, r.at.y), k = GEN.adj(F, me).find((j) => !monAt(F, j)); if (k === undefined) return null;
    const g = F.mons.reduce((a, m) => Math.max(a, m.g), 0) + 1, x = k % F.w, y = (k / F.w) | 0;
    const m = { g, foes: foes.slice(), hp: null, x, y, home: [x, y], mode: 'guard', route: null, ri: 0, st: 'chase', tgt: [r.at.x, r.at.y], lost: 0, wait: 0, elite: false, boss: false };
    F.mons.push(m); return m;
  }
  function openWall(r, F, p) {
    const k = idx(F, p[0], p[1]), me = idx(F, r.at.x, r.at.y), lo = Math.min(k, me), hi = Math.max(k, me);
    F.cell = F.cell.slice(0, k) + '2' + F.cell.slice(k + 1);
    F.link[lo] |= hi === lo + 1 ? 1 : 2;
    look(F, r.at);
    return k;
  }
  const allChase = (r, F) => F.mons.forEach((m) => { if (!m.boss && !m.wait) { m.st = 'chase'; m.tgt = [r.at.x, r.at.y]; m.lost = 0; } });

  // 死亡地點「地城名・第 N 層」（5.7；game.js die 讀）
  function where() { const S = K.S, r = S && S.dun && on(dunId()) && S.dun[dunId()]; return r && r.at ? nm(dunId()) + '・第 ' + (r.at.f + 1) + ' 層' : null; }

  window.SHL_DUN = { on, enter, dunId, nm, rec, cur, floorOf, total, cycleOf, cycleStart, daysLeft, floorName, sight, visibleMons, monAt, monName, pathTo, atStair, canDown, canUp, start, shortcut, go, down, up, out, where, idx,
    // DEV-DUN-d
    enterAt, deepOf, tierKey, upKey, eqW, tierOf, mistIn, roomHere: () => { const r = cur(); return r ? here(r).rm : null; },
    // DEV-DUN-b
    view, lightOf, light, torch, dark, lightSpell, canLight, lampOk, torchOk, wait, drop, listen, hearOf, spend, senseOf, modeOf, mvOf, aware, combatEnd,
    // DEV-DUN-c
    genOpts, roomAt, trapAt, trapNear, detP, trapMul, disP, pickP, disarm, chest, gather, restAct, inRest, fireOn, fireOk, channel, scroll, recall, recallOk, eventHere, openEvent,
    EVENTS, spawnNear, openWall, allChase, leave, spring, theme };
})();
