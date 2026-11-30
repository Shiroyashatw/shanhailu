/* 《山海錄》DEV-DUN-d 地城驗算（SPEC-DUN 第 15 節第 1、2、3、5 項）：戰鬥真的打、算死亡與藥錢
 * 由 tools/sim_dun.js 呼叫：node tools/sim_dun.js d [每組趟數=200]
 *   環境變數 DUN＝只跑哪幾座（例 DUN=guyao,liekou）；KIT＝只跑哪幾套裝備（civ,vet,fine）；
 *   KING＝窯屍王速度、CORPSE＝窯屍速度、SOLDIER＝遠征亡卒速度（試算用，不設就照 data.js）
 * 打法照 tools/sim_atb.js 的 fight()（決策器 B：生命 <45% 喝藥、對方有重擊或侵蝕意圖就防禦、否則普攻；沒藥且兩成五以下撤退、第 40 手撤退）。
 * 走法：
 *   全清＝每一格都看過、看得到的怪群都去打、箱子都開、事件都碰（選第一個能選的）、打王，中大型往深層一路打到最底（同時記下打完核心王那一刻＝「核心」）
 *   七成＝走到七成的格、碰上的都打、看得到的箱子與事件都拿，最後打王；只走核心層
 *   照明 2（提燈），生命 <50% 在戰鬥外喝藥、飽食 <35 吃乾糧、疲累 ≥75 走到休息房生火睡覺（有休息房的話）；
 *   沒藥又生命 <50%＝放棄：走回最近的樓梯撤出（拿到的照算）；沒藥又不到七成就不下樓、不打王、全清時不主動找怪。死在裡面＝這一趟的東西全沒了（永久死亡）。
 * 收入＝銀＋帶出來的東西（裝備照 SPEC-GRAVE 13.1 的淨值：凡 15.47、良 20.76、稀 28.23、傳 52.56；材料照灰窯收價，隕鐵 60、古方殘頁 10）
 *   −藥錢（金創藥水每瓶 5 兩）−乾糧、燈油、柴與火折子（3／2／1／2 兩）。死的那一趟收入算 0。
 * 一輪打不完：沒藥又傷重就撤出，出去休息一晚（路程來回＋客棧 8 小時、8 兩）、補藥，同一輪再進來（熟路），最多 MAXS 趟（預設 6；小型隔天就換輪，等於一趟）。
 * 時間＝裡面的時間（含睡）＋中間出去休息＋路程（古窯：灰窯來回 8 小時；祭窟、古塚：6 小時；裂口：撿骨師營地 2 小時，照規格 7.2）。
 * 三種玩家〔暫，本包自訂〕：平民起手（鏽刃、布衣、熟練 0、素質全 10）；清理級＝古窯清理級（制式：短刃、木盾、皮甲；刀劍 25、盾 25、閃避 15、輕甲 15，同 sim_atb）；
 *   精良＝祭窟清理級（長刀、鐵盾、鐵甲、鐵盔；刀劍 50、盾 50、閃避 30、輕甲 30、重甲 30；體魄 16、膂力 14、身法 14）。藥水 平民 4、清理級 6、精良 8；乾糧 小 2、中 4、大 8。
 */
'use strict';
module.exports = function runD(ctx) {
  const { G, D, GEN, path, JS, A } = ctx;
  require(path.join(JS, 'dun.js')); require(path.join(JS, 'dun_events.js'));
  const K = G._k, DUN = window.SHL_DUN, STP = D.DUN_STEP, S = () => K.S;
  const RUNS = +(process.argv[3] || 200), MAXS = +(process.env.MAXS || 6); // 一輪裡最多進幾趟
  if (process.env.KING) D.ENEMIES.corpse_king.spd = +process.env.KING;
  if (process.env.CORPSE) D.ENEMIES.corpse.spd = +process.env.CORPSE;
  if (process.env.SOLDIER) D.ENEMIES.soldier_dead.spd = +process.env.SOLDIER;
  if (process.env.POOL) D.DUNGEONS[(process.env.DUN || 'liekou').split(',')[0]].pool = JSON.parse(process.env.POOL); // 試算：換怪群池
  if (process.env.ELITE_S) D.DUN_COUNT.s.elite = +process.env.ELITE_S; // 試算：小型每層幾隻菁英
  G._debug.calmWx(true); G._debug.forceWeather('clear');
  const EQV = { white: 15.47, blue: 20.76, rare: 28.23, legend: 52.56 }, H = 18;
  const SUPPLY = { pot_hp: 5, ration: 3, veg_oil: 2, wood: 1, tinder: 2, lantern: 0, bedroll: 0 };
  const MATV = { meteor: 60, gu_page: 10 };
  const valOf = (it) => (it.k === 'eq' ? EQV[it.eq.rarity] || 0 : SUPPLY[it.k] !== undefined ? 0 : ((D.PRICES.huiyao[it.k] || MATV[it.k] || 0) * (it.n || 1)));
  const TRAVEL = { guyao: 8, jiku: 6, guzhong: 6, liekou: 2 };
  const KITS = {
    civ: { name: '平民起手', gear: [], prof: {}, pot: 4 },
    vet: { name: '清理級', gear: ['blade_short', 'buckler', 'leather'], prof: { dao: 25, dun: 25, shan: 15, qing: 15 }, pot: 6 },
    fine: { name: '精良（祭窟清理級）', gear: ['saber', 'ironshield', 'mail', 'helm'], prof: { dao: 50, dun: 50, shan: 30, qing: 30, zhong: 30 }, attr: { ti: 16, li: 14, shen: 14 }, pot: 8 },
  };
  if (process.env.POTS) Object.keys(KITS).forEach((k) => (KITS[k].pot = +process.env.POTS)); // 試算：每套帶幾瓶藥
  const SNAP = JSON.stringify(K.S);
  function setup(id, kit, day, seed) {
    const s = K.S, f = JSON.parse(SNAP);
    Object.keys(s).forEach((k) => delete s[k]); Object.assign(s, f);
    s.rng = seed >>> 0; s.t = day * 1440 + 8 * 60; s.loc = id; s.scene = 'dungeon'; s.dun = {}; s.known[id] = true;
    s.pack = s.pack.map(() => null); s.ground = { items: [] };
    const K2 = KITS[kit];
    K2.gear.forEach((b) => { const eq = K.newEq(b).eq; s.equip[K.eqBase(eq).slot] = eq; });
    Object.keys(K2.prof).forEach((k) => (s.prof[k].lv = K2.prof[k]));
    Object.keys(K2.attr || {}).forEach((k) => (s.attr[k] = K2.attr[k]));
    const sz = D.DUNGEONS[id].size;
    [['pot_hp', K2.pot], ['ration', { s: 2, m: 4, l: 8 }[sz]], ['lantern', 1], ['veg_oil', { s: 2, m: 4, l: 8 }[sz]], ['wood', 6], ['tinder', 3], ['bedroll', sz === 's' ? 0 : 1]].forEach(([k, n]) => n && K.addItem({ k, n }));
    s.hp = G.maxHp(); s.food = 90; s.fat = 0; s.cold = 0; s.corrupt = 0;
  }
  const cnt = (k) => K.countItem(k);
  const packIdx = (k) => S().pack.findIndex((x) => x && x.k === k);
  function fight() {
    let n = 0; const s = S();
    while (s.combat && !s.dead && n++ < 80) {
      const c = s.combat, fr = s.hp / G.maxHp(), pot = cnt('pot_hp') > 0;
      if (n > 40) { G.combatAction('retreat'); continue; }
      if (fr < 0.45 && pot) { G.combatAction('potion'); continue; }
      if (fr < 0.25 && !pot) { G.combatAction('retreat'); continue; }
      const heavy = c.enemies.some((e) => e.hp > 0 && e.intent && (e.intent.k === 'heavy' || e.intent.k === 'corrupt' || e.intent.k === 'spell')); // DEV-MAGIC-e：敵人施術也防 // 紅霧的侵蝕也防（防禦時侵蝕 +1、不防 +3）
      G.combatAction(heavy ? 'defend' : 'attack');
    }
    if (s.combat && !s.dead) { s.combat = null; s.scene = 'dungeon'; } // 80 手還沒分勝負：當作脫身（極少見）
    if (s.scene === 'loot') G.lootDone();
  }
  function settle(o) {
    const s = S();
    for (let i = 0; i < 6; i++) {
      if (s.dead) return;
      if (s.combat) { o.fights++; fight(); continue; }
      if (s.scene === 'loot') { G.lootDone(); continue; }
      if (s.event && s.event.ext === 'dun') {
        const ops = s.event.dyn.opts.filter((x) => !x.off); if (ops.length && !s.event.result) G.eventChoose(ops[0].k);
        if (s.event && s.event.result) G.eventDone(); else if (s.event && !s.combat) { s.event = null; s.scene = 'dungeon'; }
        continue;
      }
      return;
    }
  }
  // 戰鬥外的照顧：喝藥、吃糧、燈
  function care(o) {
    const s = S(), r = DUN.cur(); if (!r || s.combat) return;
    if (s.hp < G.maxHp() * 0.5 && cnt('pot_hp')) { G.clickPack(packIdx('pot_hp')); o.potOut++; }
    if (s.food < 35 && cnt('ration')) G.clickPack(packIdx('ration'));
    if (!DUN.lightOf(r) && DUN.canLight(r)) DUN.light();
  }
  const visMon = (F, r) => DUN.visibleMons(F, r.at).filter((m) => !m.boss);
  function nextTo(F, r, t) {
    const here = DUN.idx(F, r.at.x, r.at.y);
    const trapped = (j) => { const x = DUN.trapAt(F, j); return x && x.found; };
    let d = GEN.bfs(F, t, (j) => F.seen[j] === '1' && (j === here || j === t || (!trapped(j) && !DUN.monAt(F, j))));
    if (d[here] <= 0) d = GEN.bfs(F, t, (j) => F.seen[j] === '1' && (j === here || j === t || !trapped(j)));
    if (d[here] <= 0) d = GEN.bfs(F, t, (j) => F.seen[j] === '1');
    if (d[here] <= 0) return -1;
    return GEN.adj(F, here).find((j) => d[j] === d[here] - 1);
  }
  function stepTo(F, r, t) {
    const nx = nextTo(F, r, t); if (nx < 0 || nx === undefined) { DUN.wait(); return; }
    const tr = DUN.trapAt(F, nx); if (tr && tr.found && DUN.trapNear(r)) { DUN.disarm(); return; }
    DUN.go(nx % F.w, (nx / F.w) | 0);
  }
  function trip(id, kit, pol, day, seed) {
    setup(id, kit, day, seed);
    const s = S(), t0 = s.t, silver0 = s.silver, sup0 = {}; Object.keys(SUPPLY).forEach((k) => (sup0[k] = cnt(k)));
    DUN.enter(id); DUN.start();
    const g = D.DUNGEONS[id], z = D.DUN_SIZE[g.size], n = DUN.total(id), last = pol === 'all' ? n : z.core;
    const o = { fights: 0, potOut: 0, core: null, abort: false, slept: 0, deepest: 1, done: false, sorties: 0 }, bought = {};
    let inn = 0;
    for (;;) {
    o.sorties++;
    let guard = 0;
    while (guard++ < 4000) {
      settle(o); if (s.dead) break;
      const r = DUN.cur(); if (!r) break;
      care(o); settle(o); if (s.dead || !DUN.cur()) break;
      if (r.cleared && !o.core) o.core = { t: s.t + STP.outH * z.core * 60, val: net() };
      const F = r.floors[r.at.f], here = DUN.idx(F, r.at.x, r.at.y);
      o.deepest = Math.max(o.deepest, r.at.f + 1);
      // 放棄：生命低又沒藥
      const pots = cnt('pot_hp'), hpF = s.hp / G.maxHp(), weak = !pots && hpF < 0.7;
      if (!o.abort && !pots && hpF < 0.5) o.abort = true;
      const stairs = ['up', 'down', 'hole'].filter((k) => F[k]).map((k) => DUN.idx(F, F[k][0], F[k][1]));
      if (o.abort) { if (stairs.includes(here)) { DUN.out(); break; } const d = GEN.bfs(F, here, (j) => F.seen[j] === '1'); const st = stairs.filter((k) => d[k] >= 0).sort((a, b) => d[a] - d[b])[0]; if (st === undefined) { DUN.wait(); continue; } stepTo(F, r, st); continue; }
      // 累了：去休息房睡
      if (s.fat >= 75 && F.rest && F.seen[DUN.idx(F, F.rest[0], F.rest[1])] === '1') {
        const rk = DUN.idx(F, F.rest[0], F.rest[1]);
        if (here === rk) { if (!DUN.fireOn(F) && DUN.fireOk()) DUN.restAct('fire'); DUN.restAct('sleep'); o.slept++; continue; }
        stepTo(F, r, rk); continue;
      }
      // 站在箱子上：開（撬）
      const rm = DUN.roomAt(F, here);
      if (rm && rm.k === 'chest' && !rm.done) { rm.tries = rm.tries || 0; if (rm.tries++ < 6) { DUN.chest(); continue; } }
      const open = F.cell.split('').filter((c) => c !== '0').length, seenN = F.seen.split('').filter((c, k) => c === '1' && F.cell[k] !== '0').length;
      const dSeen = GEN.bfs(F, here, (j) => F.seen[j] === '1');
      let t = -1;
      // 看得到的箱子、還沒碰的事件
      F.rooms.forEach((q) => { const k = DUN.idx(F, q.x, q.y); if (!q.done && (q.k === 'chest' && (q.tries || 0) < 6 || (q.k === 'event' && !q.met)) && dSeen[k] > 0 && (t < 0 || dSeen[k] < dSeen[t])) t = k; });
      // 全清：看得到的怪群去打
      if (t < 0 && pol === 'all' && !weak) visMon(F, r).forEach((m) => { const k = DUN.idx(F, m.x, m.y); if (dSeen[k] > 0 && (t < 0 || dSeen[k] < dSeen[t])) t = k; });
      const goal = F.down || F.boss, gk = goal && DUN.idx(F, goal[0], goal[1]);
      const enough = pol === 'all' ? seenN >= open : seenN >= open * 0.7;
      if (t < 0 && (!enough || !goal || F.seen[gk] !== '1')) {
        let best = -1; dSeen.forEach((v, j) => { if (v >= 0 && GEN.adj(F, j).some((x) => F.seen[x] !== '1') && (best < 0 || v < dSeen[best])) best = j; });
        if (best === here) { const nx = GEN.adj(F, here).find((x) => F.seen[x] !== '1'); DUN.go(nx % F.w, (nx / F.w) | 0); continue; }
        if (best >= 0) t = best;
      }
      if (t < 0 && goal) {
        if (here === gk && F.down) { if (r.at.f + 1 < last && DUN.canDown(r, id) && !weak) DUN.down(); else { if (r.at.f + 1 >= last) o.done = true; DUN.out(); break; } continue; }
        if (F.boss && !F.down && weak) { o.abort = true; continue; } // 沒藥又不到七成：不打王，先撤
        t = gk;
      }
      if (t < 0) { DUN.wait(); continue; }
      stepTo(F, r, t);
    }
    if (DUN.cur() && !s.dead) { const r = DUN.cur(); r.at = null; } // 走不完（極少）：當作原地撤出
    // 這一輪還沒打完：出去休息一晚（路程來回＋客棧 8 小時、8 兩）、補藥與乾糧，同一輪再進來（熟路直達到過的最深層）
    if (s.dead || o.done || o.sorties >= MAXS) break;
    const rc = DUN.rec(id), c0 = rc.cycle;
    if (DUN.cycleOf(id, K.dayOf(s.t + (TRAVEL[id] + 8) * 60)) !== c0) break; // 回來時已經換輪（小型隔天就換）：不再進
    K.passTime(TRAVEL[id] + 8); if (s.dead) break;
    s.hp = G.maxHp(); s.fat = 0; s.food = 90; s.cold = 0; inn += 8;
    [['pot_hp', KITS[kit].pot], ['ration', 2]].forEach(([k, n]) => { const b = Math.max(0, n - cnt(k)); if (b) { K.addItem({ k, n: b }); bought[k] = (bought[k] || 0) + b; } });
    o.abort = false;
    DUN.enter(id); if (DUN.rec(id).deepest >= 2) DUN.shortcut(); else DUN.start();
    }
    const dead = !!s.dead, h = (s.t - t0) / 60;
    if (process.env.DBG && dead) console.log('    [死] ' + JSON.stringify(s.dead).slice(0, 160) + '・最深 ' + o.deepest + '・戰 ' + o.fights + '・藥剩 ' + cnt('pot_hp') + '・放棄中 ' + o.abort + '・maxHp ' + G.maxHp());
    const used = usedOf(), cost = costOf(used);
    const val = dead ? 0 : net();
    const legends = dead ? 0 : items().filter((x) => x.k === 'eq' && x.eq.rarity === 'legend').length;
    const core = o.core ? { h: (o.core.t - t0) / 60, val: o.core.val } : null;
    return { dead, h, val, cost, pots: used.pot_hp, fights: o.fights, done: o.done, sorties: o.sorties, legends, deepest: o.deepest, abort: o.abort, core, slept: o.slept, coreDone: !!o.core, cor: s.corrupt };
    function items() { return S().pack.filter(Boolean).concat(S().ground.items || []); }
    function value() { return items().reduce((a, x) => a + valOf(x), 0); }
    function usedOf() { const u = {}; Object.keys(SUPPLY).forEach((k) => (u[k] = Math.max(0, sup0[k] + (bought[k] || 0) - cnt(k)))); return u; }
    function costOf(u) { return Object.keys(u).reduce((a, k) => a + u[k] * SUPPLY[k], 0) + inn; }
    function net() { return value() + S().silver - silver0 - costOf(usedOf()); }
  }
  const r2 = (x) => Math.round(x * 100) / 100, r1 = (x) => Math.round(x * 10) / 10, pct = (a, b) => (b ? r1((a / b) * 100) : 0) + '%';
  const mean = (a) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0);
  const IDS = (process.env.DUN || 'guyao,jiku,guzhong,liekou').split(','), KS = (process.env.KIT || 'civ,vet,fine').split(',');
  console.log('SPEC-DUN 驗算（DEV-DUN-d）：戰鬥真的打；每組 ' + RUNS + ' 趟；窯屍王速度 ' + D.ENEMIES.corpse_king.spd + '、窯屍 ' + D.ENEMIES.corpse.spd + '、遠征亡卒 ' + D.ENEMIES.soldier_dead.spd);
  const legendRounds = [];
  IDS.forEach((id) => {
    const g = D.DUNGEONS[id], z = D.DUN_SIZE[g.size], hasDeep = DUN.total(id) > z.core;
    console.log('\n== ' + D.NODES[id].name + '（' + D.DUN_STR.size[g.size] + '、' + DUN.total(id) + ' 層、路程 ' + TRAVEL[id] + ' 小時）==');
    KS.forEach((kit) => {
      ['all', 'seven'].forEach((pol) => {
        const out = [];
        for (let i = 0; i < RUNS; i++) out.push(trip(id, kit, pol, 100 + i * z.reset, A.seeds(1, i + 77)[0]));
        const alive = out.filter((x) => !x.dead), val = mean(out.map((x) => x.val)), h = mean(out.map((x) => x.h)) + TRAVEL[id];
        const label = KITS[kit].name + '・' + (pol === 'all' ? '全清' + (hasDeep ? '（滿深）' : '') : '七成');
        console.log('  ' + label + '：死 ' + pct(out.length - alive.length, out.length) + '、打完 ' + pct(out.filter((x) => x.done).length, out.length) + '（平均進 ' + r1(mean(out.map((x) => x.sorties))) + ' 趟）、打完核心王 ' + pct(out.filter((x) => x.coreDone).length, out.length)
          + (hasDeep && pol === 'all' ? '、到最底層 ' + pct(out.filter((x) => x.deepest === DUN.total(id)).length, out.length) : '')
          + '；收入 ' + r1(val) + ' 兩（活著的 ' + r1(mean(alive.map((x) => x.val))) + '）、裡面 ' + r1(h - TRAVEL[id]) + ' 小時＋路程 → ' + r1(val / h) + ' 兩/時（' + r2(val / h / H) + 'H）'
          + '；藥 ' + r1(mean(out.map((x) => x.pots))) + ' 瓶、補給與客棧共 ' + r1(mean(out.map((x) => x.cost))) + ' 兩；戰鬥 ' + r1(mean(out.map((x) => x.fights))) + ' 場、睡 ' + r1(mean(out.map((x) => x.slept))) + ' 次' + (g.mist ? '、侵蝕 ' + r1(mean(out.map((x) => x.cor))) : ''));
        if (hasDeep && pol === 'all') {
          const c = out.filter((x) => x.core);
          if (c.length) console.log('    其中打完核心王那一刻（＋撤出時間）：收入 ' + r1(mean(c.map((x) => x.core.val))) + ' 兩、' + r1(mean(c.map((x) => x.core.h))) + ' 小時');
          if (g.size === 'l') {
            const L = out.map((x) => x.legends), got = L.filter((x) => x > 0).length;
            console.log('    傳奇：每輪平均 ' + r2(mean(L)) + ' 件、至少一件 ' + pct(got, out.length) + '（到最底層的那幾趟 ' + pct(out.filter((x) => x.legends > 0 && x.deepest === DUN.total(id)).length, out.filter((x) => x.deepest === DUN.total(id)).length) + '）→ 一年 4 輪約 ' + r1(mean(L) * 4) + ' 件');
            legendRounds.push([kit, L]);
          }
        }
      });
    });
  });
  // 第一件傳奇要幾輪（只用大型滿深的結果；每 30 日一輪）
  legendRounds.forEach(([kit, L]) => {
    let sum = 0, n = 0; for (let i = 0; i < L.length; i++) { let j = i, k = 0; while (j < L.length && !L[j]) { j++; k++; } if (j < L.length) { sum += k + 1; n++; } }
    console.log('大型滿深・' + KITS[kit].name + '：第一件傳奇平均第 ' + r1(sum / Math.max(1, n)) + ' 輪（約 ' + r1((sum / Math.max(1, n)) * 30) + ' 日）');
  });
  // 大型深層的傳奇「打得完的話」（第 15 節第 3 項）：上面真打幾乎沒人活著到深層，這裡改用真生成的深層（第 5、6 層）算期望：
  //   箱子照生成時存好的品級（真的擲過），一般怪群 25%×該層表、菁英照高一級的表（深層＝甲6）、深層王 20%；七成清法＝群、菁英、箱子各拿七成
  {
    const id = 'liekou', LO = D.DUN_LOOT, n = DUN.total(id), core = D.DUN_SIZE[D.DUNGEONS[id].size].core, M = 2000, lg = (w) => (w.legend || 0) / Object.values(w).reduce((a, x) => a + x, 0);
    let E = 0, P1 = 0, E7 = 0, P7 = 0;
    for (let c = 0; c < M; c++) {
      let e = 0, miss = 1, e7 = 0, miss7 = 1;
      for (let f = core; f < n; f++) {
        const F = GEN.gen(DUN.genOpts(id, f), (i) => K.wrnd('dun:' + id + ':' + (f + 1), c * 30 + 1, i)), k = DUN.tierKey(id, f), T = LO[k], U = LO[DUN.upKey(id, k)];
        const ps = [];
        F.mons.forEach((m) => { if (m.boss) return; ps.push(m.elite ? lg(U.eq) : LO.monEq * lg(T.eq)); });
        F.rooms.forEach((q) => { if (q.k === 'chest') ps.push(q.d.eq === 'legend' ? 1 : 0); });
        ps.forEach((p) => { e += p; miss *= 1 - p; e7 += 0.7 * p; miss7 *= 1 - 0.7 * p; });
      }
      const b = lg(LO.boss.bigDeep.eq); e += b; miss *= 1 - b; e7 += b; miss7 *= 1 - b;
      E += e; P1 += 1 - miss; E7 += e7; P7 += 1 - miss7;
    }
    console.log('\n大型深層的傳奇（打得完的話；真生成 ' + M + ' 輪的第 5、6 層）：全清每輪 ' + r2(E / M) + ' 件、至少一件 ' + r1(P1 / M * 100) + '%、一年 4 輪 ' + r1(E / M * 4) + ' 件、第一件平均第 ' + r1(M / P1) + ' 輪；'
      + '七成清法每輪 ' + r2(E7 / M) + ' 件、至少一件 ' + r1(P7 / M * 100) + '%（手算 0.715 件／51%、七成 0.56 件／43%）');
  }
  // 撿骨師賭貨：每件 0.5%，標價 val×0.9＋12；其他轉賣淨值
  {
    const w = { blue: 64.5, rare: 35, legend: 0.5 }, tot = 100; let price = 0, M = 4000;
    for (let i = 0; i < M; i++) { const it = K.lootEq('blue'); price += Math.round(K.eqBase(it.eq).val * 0.9 + 12); }
    price /= M; const per = tot / w.legend, resale = (w.blue * EQV.blue + w.rare * EQV.rare) / (w.blue + w.rare);
    // 蒙地卡羅：每天全買 3 件，到第一件傳奇
    let days = 0, buys = 0; const T = 2000;
    for (let i = 0; i < T; i++) { let d = 0, b = 0, got = false; while (!got) { d++; for (let k = 0; k < 3 && !got; k++) { b++; if (Math.random() * tot < w.legend) got = true; } } days += d; buys += b; }
    console.log('\n撿骨師賭貨（每件傳奇 0.5%）：平均每件標價 ' + r1(price) + ' 兩；平均要買 ' + r1(buys / T) + ' 件（期望 ' + per + '）、約 ' + r1(days / T) + ' 日（每天全買 3 件）；共花 ' + r1((buys / T) * price) + ' 兩，其餘轉賣每件淨約 ' + r1(resale) + ' 兩 → 淨花約 ' + r1((buys / T) * (price - resale)) + ' 兩');
    console.log('秘寶傳聞「強敵鎮守」（傳奇 5%）：平均打 20 場山魈出一件；照規格 7.4 每天聽 1 則約 400 日、多買 2 則約 134 日（傳聞的出現率沒改，不另模擬）');
  }
};
