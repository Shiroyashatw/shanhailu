/* 《山海錄》新制地城（SPEC-DUN v0.2；DEV-DUN-a 網格與探索框架）
 * 只管 D.DUNGEONS 裡有 size 欄的地城（目前只有亂葬古窯）；其他的照舊走 game.js dungeonDelve。
 * 存檔 S.dun[地城] = { cycle, deepest, cleared, at: {f,x,y} | null, prev, floors: [一層…], run, kills, carry, light, channel }
 *   一層的格式見 js/dun_gen.js 檔頭。floors 只存走過的層；換輪時整筆清掉（人在裡面時不換，出來才換）。
 * DEV-DUN-a 做：輪次、每層第一次走下去才生成、迷霧（視野固定 2）、走一步與自動走、每步 5 分鐘、上下樓、只在樓梯撤出、
 *   熟路、怪群只守點（走進牠的格才開戰，牠沒發現你＝你先手）、王房與深層樓梯的開法、勝利掉落（照舊表）、死亡地點。
 * 留給 DEV-DUN-b：每一步之後的怪物回合（step() 裡標了位置）、view() 換成 1＋照明值、light／channel 欄位。
 * 留給 DEV-DUN-c：rooms／traps／marks、菁英；DEV-DUN-d：掉落層級、深層倍率、其他三座。
 */
'use strict';
(function () {
  const G = window.SHL, D = window.SHL_DATA, GEN = window.SHL_DUNGEN;
  if (!G || !G._k || !GEN) return;
  const K = G._k, TM = G.Time, STP = D.DUN_STEP, STR = D.DUN_STR;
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
    return (S.dun[id] = { cycle: cycleOf(id), deepest: 0, cleared: false, at: null, prev: null, floors: [], run: null, kills: old ? old.kills : 0, carry: null, light: null, channel: null });
  }
  const cur = () => { const S = K.S, r = S && S.dun && on(S.loc) && S.dun[S.loc]; return r && r.at ? r : null; };
  function floorOf(id, f) {
    const r = rec(id);
    if (!r.floors[f]) {
      const g = DG(id), z = SZ(id), grid = g.grid || z.grid, n = total(id), cnt = Object.assign({}, D.DUN_COUNT[g.size], g.count);
      const bossFloor = f === z.core - 1 || f === n - 1;
      const tag = 'dun:' + id + ':' + (f + 1), d0 = cycleStart(id, r.cycle);
      r.floors[f] = GEN.gen({ w: grid[0], h: grid[1], open: z.open, loop: z.loop, minMain: z.minMain, pool: poolOf(g, f), nMon: cnt.mon, minFromUp: D.DUN_MON.minFromUp,
        boss: bossFloor ? g.boss.foes : null, next: bossFloor && f < n - 1 }, (i) => K.wrnd(tag, d0, i));
    }
    return r.floors[f];
  }
  // pool 的鍵是 1 起的層；沒寫的層用前一層的
  function poolOf(g, f) { for (let k = f + 1; k > 0; k--) if (g.pool[k]) return g.pool[k]; return g.pool[Object.keys(g.pool)[0]]; }

  // ================= 視野 =================
  const idx = (F, x, y) => y * F.w + x;
  const view = () => D.DUN_LIGHT.view0; // DEV-DUN-b：1＋照明值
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
    for (const k of path) {
      const seen0 = visibleMons(F, r.at);
      step(r, F, k);
      if (S.combat || S.dead || !r.at) break;
      const nw = visibleMons(F, r.at).filter((m) => !seen0.includes(m));
      if (nw.length) { K.log(tx(STR.log.stop, { what: monName(nw[0]) })); break; }
    }
    K.commit(); return true;
  }
  function step(r, F, k) {
    const S = K.S;
    r.prev = [r.at.x, r.at.y];
    r.at.x = k % F.w; r.at.y = (k / F.w) | 0;
    look(F, r.at);
    tick(r, 1); if (S.dead) return;
    // DEV-DUN-b：這裡接怪物回合（每群照編號各動一次）
    const m = monAt(F, k); if (m) fight(r, F, m);
  }
  const monName = (m) => m.foes.map((e) => D.ENEMIES[e].name).join('＋');

  // ================= 戰鬥（4.5；DEV-DUN-a 的怪只守點，還沒發現你＝你先手；王一直醒著） =================
  function fight(r, F, m) {
    const id = K.S.loc;
    const ctx = { type: 'dun', ext: 'dun', node: id, floor: r.at.f, label: floorName(id, r.at.f), g: m.g, boss: !!m.boss };
    K.startCombat(m.foes, ctx, m.boss || m.st === 'chase' ? {} : { stun: 1 });
  }
  const ctxRec = (ctx) => { const r = K.S.dun && K.S.dun[ctx.node]; const F = r && r.floors[ctx.floor]; return { r, F, m: F && F.mons.find((x) => x.g === ctx.g) }; };
  // 撤退過的怪群：開場生命照上次結束時
  TM.on('combat.start', (e) => {
    if (!e.ctx || e.ctx.type !== 'dun') return;
    const { m } = ctxRec(e.ctx); if (!m || !m.hp) return;
    e.enemies.forEach((en, i) => { if (m.hp[i] !== undefined) en.hp = Math.max(1, Math.min(en.max, m.hp[i])); });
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
        // 撤退：回前一格；這一群留在原地，記下還活著的幾隻與生命
        const alive = c.enemies.filter((e) => e.hp > 0);
        if (alive.length) { m.foes = alive.map((e) => e.id); m.hp = alive.map((e) => e.hp); }
        if (r.prev && r.at) { r.at.x = r.prev[0]; r.at.y = r.prev[1]; }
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

  window.SHL_DUN = { on, enter, rec, cur, floorOf, total, cycleOf, cycleStart, daysLeft, floorName, sight, visibleMons, monAt, monName, pathTo, atStair, canDown, canUp, start, shortcut, go, down, up, out, where, idx };
})();
