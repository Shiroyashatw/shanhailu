/* 《山海錄》新制地城（SPEC-DUN v0.2；DEV-DUN-a 網格與探索框架）
 * 只管 D.DUNGEONS 裡有 size 欄的地城（目前只有亂葬古窯）；其他的照舊走 game.js dungeonDelve。
 * 存檔 S.dun[地城] = { cycle, deepest, cleared, at: {f,x,y} | null, prev, floors: [一層…], run, kills, carry, light, channel }
 *   一層的格式見 js/dun_gen.js 檔頭。floors 只存走過的層；換輪時整筆清掉（人在裡面時不換，出來才換）。
 * DEV-DUN-a 做：輪次、每層第一次走下去才生成、迷霧（視野固定 2）、走一步與自動走、每步 5 分鐘、上下樓、只在樓梯撤出、
 *   熟路、怪群只守點（走進牠的格才開戰，牠沒發現你＝你先手）、王房與深層樓梯的開法、勝利掉落（照舊表）、死亡地點。
 * DEV-DUN-b 做：每一步之後的怪物回合（巡邏、守點、感知、追擊、追丟回家、吃餌、受困、愣住）、先手判定（4.5 全表）、
 *   等、熄燈、點燈與火把、丟生肉、下夾子、側耳細聽、休息房的門（F.rest，房間由 c 放）、照明值與視野、自動走被追就停。
 *   r.light = { lit, lantern: 這份油剩幾步, torch: 火把剩幾步, spell: 照明術剩幾步 }；一層另記 F.t（這層走了幾步）、F.heard（偵察聽到的）。
 * 留給 DEV-DUN-c：rooms／traps、菁英、channel（可以用 spend() 一步一步過）；DEV-DUN-d：掉落層級、深層倍率、其他三座。
 */
'use strict';
(function () {
  const G = window.SHL, D = window.SHL_DATA, GEN = window.SHL_DUNGEN;
  if (!G || !G._k || !GEN) return;
  const K = G._k, TM = G.Time, STP = D.DUN_STEP, STR = D.DUN_STR, MON = D.DUN_MON, LT = D.DUN_LIGHT;
  const tx = (s, v) => String(s).replace(/\{(\w+)\}/g, (m, k) => (v && v[k] !== undefined ? v[k] : m));
  const DG = (id) => D.DUNGEONS[id];
  const on = (id) => !!(DG(id) && DG(id).size);
  const SZ = (id) => D.DUN_SIZE[DG(id).size];
  const total = (id) => SZ(id).core + (DG(id).deep !== undefined ? DG(id).deep : SZ(id).deep);
  const day = () => K.dayOf(K.S.t);
  // 輪＝floor((日 − 1) ÷ 重置天數)（3.5）
  const cycleOf = (id, d) => Math.floor(((d === undefined ? day() : d) - 1) / SZ(id).reset);
  const cycleStart = (id, c) => c * SZ(id).reset + 1;
  const daysLeft = (id) => cycleStart(id, cycleOf(id) + 1) - day();
  const floorName = (id, f) => (DG(id).floorNames && DG(id).floorNames[f]) || '第 ' + (f + 1) + ' 層';

  function rec(id) {
    const S = K.S; if (!S.dun) S.dun = {};
    const old = S.dun[id];
    if (old && (old.cycle === cycleOf(id) || old.at)) return old;
    // kills 跨輪累計（mil.js 的「清窟」差事看它有沒有變）
    return (S.dun[id] = { cycle: cycleOf(id), deepest: 0, cleared: false, at: null, prev: null, floors: [], run: null, kills: old ? old.kills : 0, carry: null, light: { lit: false, lantern: 0, torch: 0, spell: 0 }, channel: null });
  }
  const cur = () => { const S = K.S, r = S && S.dun && on(S.loc) && S.dun[S.loc]; return r && r.at ? r : null; };
  function floorOf(id, f) {
    const r = rec(id);
    if (!r.floors[f]) {
      const g = DG(id), z = SZ(id), grid = g.grid || z.grid, n = total(id), cnt = Object.assign({}, D.DUN_COUNT[g.size], g.count);
      const bossFloor = f === z.core - 1 || f === n - 1;
      const tag = 'dun:' + id + ':' + (f + 1), d0 = cycleStart(id, r.cycle);
      r.floors[f] = GEN.gen({ w: grid[0], h: grid[1], open: z.open, loop: z.loop, minMain: z.minMain, pool: poolOf(g, f), nMon: cnt.mon, minFromUp: D.DUN_MON.minFromUp,
        boss: bossFloor ? g.boss.foes : null, next: bossFloor && f < n - 1, modeOf }, (i) => K.wrnd(tag, d0, i));
    }
    return r.floors[f];
  }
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
  function start() {
    const S = K.S, id = S.loc; if (!on(id) || S.dead || S.combat || cur()) return false;
    const r = rec(id); r.run = { t0: S.t, silver: 0, eq: 0, kills: 0 };
    toFloor(r, id, 0, 'up');
    K.log(tx(STR.log.enter, { name: D.NODES[id].name, floor: floorName(id, 0) }));
    K.commit(); return true;
  }
  // 熟路：從入口直接到這一輪到過的最深層入口，每層 15 分鐘，路上不碰怪（3.5）
  function shortcut() {
    const S = K.S, id = S.loc; if (!on(id) || S.dead || S.combat || cur()) return false;
    const r = rec(id); if (r.deepest < 2) return false;
    r.run = { t0: S.t, silver: 0, eq: 0, kills: 0 };
    K.passTime(STP.shortcut * (r.deepest - 1));
    if (S.dead) return K.commit();
    toFloor(r, id, r.deepest - 1, 'up');
    K.log(tx(STR.log.shortcut, { floor: floorName(id, r.deepest - 1) }));
    K.commit(); return true;
  }
  function toFloor(r, id, f, which) {
    const F = floorOf(id, f), p = F[which];
    r.at = { f, x: p[0], y: p[1] }; r.prev = null;
    r.deepest = Math.max(r.deepest, f + 1);
    // 活著的怪群回到原位、忘了你（3.5）；偵察聽到的也作廢
    F.mons.forEach((m) => { m.x = m.home[0]; m.y = m.home[1]; m.st = 'home'; m.tgt = null; m.lost = 0; m.wait = 0; m.ri = m.route ? 1 : 0; });
    F.heard = null;
    look(F, r.at);
  }
  const atStair = (r) => { const F = r.floors[r.at.f]; return ['up', 'down'].filter((k) => F[k] && F[k][0] === r.at.x && F[k][1] === r.at.y); };
  const canDown = (r, id) => atStair(r).includes('down') && r.at.f + 1 < total(id);
  const canUp = (r) => atStair(r).includes('up') && r.at.f > 0;
  function down() {
    const r = cur(), S = K.S, id = S.loc; if (!r || S.combat || S.dead || !canDown(r, id)) return false;
    tick(r, STP.stairs); if (S.dead) return K.commit();
    toFloor(r, id, r.at.f + 1, 'up');
    K.log(tx(STR.log.down, { floor: floorName(id, r.at.f) }));
    K.commit(); return true;
  }
  function up() {
    const r = cur(), S = K.S, id = S.loc; if (!r || S.combat || S.dead || !canUp(r)) return false;
    tick(r, STP.stairs); if (S.dead) return K.commit();
    toFloor(r, id, r.at.f - 1, 'down');
    K.log(tx(STR.log.up, { floor: floorName(id, r.at.f) }));
    K.commit(); return true;
  }
  // 撤出：只能站在樓梯格；0.5 小時 × 第幾層，路上不碰怪（5.5）
  function out() {
    const r = cur(), S = K.S, id = S.loc; if (!r || S.combat || S.dead) return false;
    if (!atStair(r).length) { K.log(STR.log.notStair, 'bad'); K.emit(); return false; }
    const h = STP.outH * (r.at.f + 1);
    r.at = null; r.prev = null; r.carry = null;
    K.passTime(h);
    K.log(tx(STR.log.out, { name: D.NODES[id].name, m: Math.round(h * 60) }));
    K.commit(); return true;
  }

  // ================= 走 =================
  // 沿見過的格找最短路；路上不經過看得見（或見過）的怪群，終點可以是怪群那格
  function pathTo(r, k) {
    const F = r.floors[r.at.f], s = idx(F, r.at.x, r.at.y);
    if (F.seen[k] !== '1') return null;
    const d = GEN.bfs(F, s, (j) => F.seen[j] === '1' && (j === k || !monAt(F, j)));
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
      const k = path[i], seen0 = visibleMons(F, r.at), ch0 = F.mons.filter((m) => m.st === 'chase');
      const bm = i > 0 && i < path.length - 1 && monAt(F, k); // 自動走的路上被怪擋住（終點以外）：停
      if (bm) { K.log(tx(STR.log.blocked, { what: monName(bm) })); break; }
      step(r, F, k);
      if (S.combat || S.dead || !r.at) break;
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
    monTurn(r, F, vis);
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
    const id = K.S.loc, core = SZ(id).core, band = K.loadBand().id;
    let s = Math.max.apply(null, m.foes.map(baseSense)) + (m.elite ? 1 : 0) + Math.max(0, r.at.f - core + 1) * MON.deepSense;
    if (lightOf(r) >= 1) s += LT.litSense;
    if (band === 'heavy' || band === 'over') s += MON.loadAdd;
    if (K.profLv('tanyou') >= MON.quietLv) s -= 1;
    return Math.max(1, s);
  }
  const aware = (m) => m.st === 'chase' || m.st === 'dazed';
  // 這一步牠走幾格：快的每步 1 格、每 2 步多 1 格；常的 1 格；慢的每 2 步 1 格
  const movesOf = (m, t) => { const c = mvOf(m); return c === 'fast' ? 1 + (t % 2 === 0 ? 1 : 0) : c === 'slow' ? (t % 2 === 0 ? 1 : 0) : 1; };
  // 你躲在休息房裡（門閂上）：怪物進不來、感知不到你（4.6；休息房由 DEV-DUN-c 放進 F.rest）
  const hidden = (r, F) => !!(F.rest && F.rest[0] === r.at.x && F.rest[1] === r.at.y);
  // vis：這一步之前你看得到的怪群（決定牠撲上來時是不是伏擊）
  function monTurn(r, F, vis) {
    const me = idx(F, r.at.x, r.at.y), hide = hidden(r, F);
    const t = (F.t = (F.t || 0) + 1);
    for (const m of F.mons.slice()) {
      if (m.boss) continue; // 首領不動，守在王房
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
        else if (felt) { m.st = 'chase'; m.tgt = [r.at.x, r.at.y]; m.lost = 0; }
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
    const id = K.S.loc;
    const ctx = { type: 'dun', ext: 'dun', node: id, floor: r.at.f, label: floorName(id, r.at.f), g: m.g, boss: !!m.boss, open, at: [r.at.x, r.at.y] };
    if (open === 'ambush') K.log(tx(STR.log.ambush, { what: monName(m) }), 'bad');
    else if (open === 'seen') K.log(tx(STR.log.seen, { what: monName(m) }));
    K.startCombat(m.foes, ctx, OPEN[open]);
  }
  const ctxRec = (ctx) => { const r = K.S.dun && K.S.dun[ctx.node]; const F = r && r.floors[ctx.floor]; return { r, F, m: F && F.mons.find((x) => x.g === ctx.g) }; };
  // 撤退過的怪群：開場生命照上次結束時
  TM.on('combat.start', (e) => {
    if (!e.ctx || e.ctx.type !== 'dun') return;
    const { m } = ctxRec(e.ctx); if (!m) return;
    if (m.hp) e.enemies.forEach((en, i) => { if (m.hp[i] !== undefined) en.hp = Math.max(1, Math.min(en.max, m.hp[i])); });
    // 踩過捕獸夾：開場失衡（同山獵盟的設陷），少 15% 生命（4.6）
    if (m.trapped) {
      m.trapped = false;
      e.enemies.forEach((en) => { en.stag = Math.max(en.stag || 0, 1); en.charged = false; en.hp = Math.max(1, Math.round(en.hp * (1 - MON.trapHp))); });
      K.log(STR.log.trapOpen, 'good');
    }
  });
  // 掉落：DEV-DUN-d 換成甲1–甲6 之前照舊表（每群：銀＋六成一件；王：王的銀、殘卷、一件、額外材料、見聞）
  TM.on('combat.win', (e) => {
    const ctx = e.ctx; if (!ctx || ctx.type !== 'dun') return;
    const S = K.S, g = DG(ctx.node), gains = e.gains; let silver = 0;
    if (ctx.boss) {
      const B = g.boss;
      silver += K.ri(B.silver[0], B.silver[1]);
      if (B.scroll && !S.skills.includes(D.ITEMS[B.scroll].skill) && K.countItem(B.scroll) === 0) gains.push({ k: B.scroll, n: 1 });
      gains.push(K.lootEq(K.pickW(B.loot)));
      if (B.extra) gains.push({ k: B.extra[0], n: B.extra[1] });
      if (B.codex) G._debug.addCodex(B.codex, D.NODES[ctx.node].name);
    } else {
      silver += K.ri(g.silver[0], g.silver[1]);
      if (K.rnd() < 0.6) gains.push(K.lootEq(K.pickW(g.loot)));
    }
    ctx.bonusSilver = (ctx.bonusSilver || 0) + silver;
    const { r } = ctxRec(ctx);
    if (r && r.run) { r.run.silver += silver; r.run.eq += gains.filter((x) => x.k === 'eq').length; }
  });
  // game.js endCombat／lootDone 交回來（ctx.ext === 'dun'）
  function combatEnd(ctx, how, c) {
    const { r, F, m } = ctxRec(ctx);
    if (r && F && m) {
      if (how === 'win') {
        F.mons = F.mons.filter((x) => x !== m); r.kills++; if (r.run) r.run.kills++;
        if (m.boss) bossDown(r, F, ctx.node);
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
    K.enterNode(ctx.node);
  }
  // 王倒下：這一輪清空；要開深層的話王房旁邊的石壁打通成下樓梯，不然王房本身變成樓梯（3.2 第 7.1 步、6.2）
  function bossDown(r, F, id) {
    r.cleared = true;
    K.questProgress('clear', id);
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
  K.ext('dun', { choose: () => {}, done: () => K.enterNode(K.S.loc), combatEnd });

  // 死亡地點「地城名・第 N 層」（5.7；game.js die 讀）
  function where() { const S = K.S, r = S && S.dun && on(S.loc) && S.dun[S.loc]; return r && r.at ? D.NODES[S.loc].name + '・第 ' + (r.at.f + 1) + ' 層' : null; }

  window.SHL_DUN = { on, enter, rec, cur, floorOf, total, cycleOf, cycleStart, daysLeft, floorName, sight, visibleMons, monAt, monName, pathTo, atStair, canDown, canUp, start, shortcut, go, down, up, out, where, idx,
    // DEV-DUN-b
    view, lightOf, light, torch, dark, lightSpell, canLight, lampOk, torchOk, wait, drop, listen, hearOf, spend, senseOf, modeOf, mvOf, aware, combatEnd };
})();
