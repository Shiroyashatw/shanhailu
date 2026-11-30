/* 《山海錄》DEV-MIL 從軍驗算（SPEC-MIL 第 10 節 L-1～L-5）
 * 用法：node tools/sim_mil.js [次數=400]
 * 不開瀏覽器：照 index.html 的順序載入遊戲邏輯（同 tools/audit_lib.js，另加 mil_data.js、mil.js），用的是遊戲裡同一份規則與數字。
 *   L-1 軍餉＋軍糧＋住宿的每日價值 vs. 自由人做委託的每小時收入（委託板的賞金照 data.js QUEST_GEN 算期望值）
 *   L-2 當值佔一季時間的比例（各軍令的實際耗時：路程照 data.js EDGES、動作照 mil_data.js）
 *   L-3 守線三波的勝率（真的跑戰鬥引擎；打法照 tools/audit_agent.js：生命 < 45% 喝藥、重擊時防禦）；擊退率加成
 *   L-4 查貨定額：四種打法各跑 N 班（真的用 mil.js 的過關人產生器）；收錢放行扣掉檢舉風險的期望收益
 *   L-5 逃兵：從不當值到成為逃兵要幾天；通緝檔掛多久
 */
'use strict';
const path = require('path');
const JS = path.join(__dirname, '../js');
const FILES = ['data.js', 'law_data.js', 'route_data.js', 'mil_data.js', 'world_data.js', 'world.js', 'lore.js', 'time.js', 'craft_data.js', 'craft_cook.js', 'craft_forge.js', 'craft.js', 'sick_data.js', 'season_data.js', 'season.js', 'atb.js', 'game.js', 'law.js', 'sick.js', 'route.js', 'route_kiln.js', 'route_heal.js', 'mil.js'];
const N = +(process.argv[2] || 400);
function fresh(seed, origin) {
  global.window = {}; global.location = { search: '' };
  FILES.forEach((f) => { const p = path.join(JS, f); delete require.cache[require.resolve(p)]; require(p); });
  const W = global.window, G = W.SHL; const e = console.error; console.error = () => {};
  G.init({ seed, fresh: true, origin: origin || 'drifter' }); console.error = e;
  return { W, G, K: G._k, S: G._k.S, R: W.SHL_ROUTE, D: W.SHL_DATA };
}
const r1 = (x) => Math.round(x * 10) / 10, pct = (a, b) => (b ? Math.round((a / b) * 1000) / 10 : 0);
const mean = (a) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0);
const { D } = fresh(1);
const M = D.MIL;

// ---------------- L-1 ----------------
{
  console.log('## L-1 軍餉＋軍糧＋住宿 vs. 做委託');
  const Q = D.QUEST_GEN, P = D.PRICES.duyin;
  const collect = mean(Q.collect.pool.map(([k, n]) => Math.round(P[k] * n * 1.8) + 6));
  const kill = mean(Q.kill.pool.map((x) => x[2]));
  const deliver = Q.deliver.reward;
  // 假設的耗時：收集 3 小時（採或挖再回城）、獵殺 4 小時（去野地找、打、回城）、送貨 4 小時（官道一段 2 小時，來回）
  const perH = { collect: collect / 3, kill: kill / 4, deliver: deliver / 4 };
  const boardH = (perH.collect * 45 + perH.kill * 35 + perH.deliver * 20) / 100;
  const ration = Math.round(P.ration * 1.8); // 店裡賣價約收購價的 1.8 倍（同 route_data.js HEAL.reserve.mark）
  const mealV = (M.MEAL.food / 35) * ration * M.MEAL.hours.length, lodge = 4; // 一餐 35 飽食＝一份乾糧；營房＝破曉營通鋪 4 兩
  console.log('委託板：收集平均 ' + r1(collect) + ' 兩、獵殺 ' + r1(kill) + ' 兩、送貨 ' + deliver + ' 兩 → 每小時約 ' + r1(boardH) + ' 兩（假設耗時 3／4／4 小時）');
  [1, 2, 3].forEach((rk) => {
    const cash = M.PAY[rk] / M.PAY_EVERY, kind = mealV + lodge + (rk >= 3 ? (M.MEAL.meat / 35) * ration * 2 : 0);
    const dutyH = 4 / M.DUTY_EVERY;
    console.log('  ' + ['', '兵', '伍長', '什長'][rk] + '：現銀 ' + r1(cash) + ' 兩／日＋軍糧住宿折 ' + r1(kind) + ' 兩／日 = ' + r1(cash + kind) + ' 兩／日；當值 ' + r1(dutyH) + ' 小時／日 → 每當值小時 ' + r1((cash + kind) / dutyH) + ' 兩（只算現銀 ' + r1(cash / dutyH) + '）');
  });
  console.log('  退伍銀：兵一期 ' + M.DISCHARGE[1] + ' 兩＝每日 ' + r1(M.DISCHARGE[1] / M.TERM) + ' 兩');
}

// ---------------- L-2 ----------------
{
  console.log('\n## L-2 當值佔一季的時間');
  const edgeH = (a, b) => { const e = D.EDGES.find((x) => (x.a === a && x.b === b) || (x.a === b && x.b === a)); return e ? e.h : null; };
  // 軍令耗時（小時）：路程照 EDGES（從營地出發、回營），動作照 mil_data
  const ops = {
    patrol: 2 * 2, night: M.NIGHT.hours, convoy: 2 + 2, tag: 2 * (edgeH('huiyao', 'chakou') + 2) / 2 + M.TAG.hours,
    clear: 2 * edgeH('poxiao', 'guyao') + 2, tax: M.CHECK.hours + 1, smuggle: 2 * (edgeH('yizhan', 'chakou') + 2) + 1, catch: 2 * edgeH('huiyao', 'fuzhao') + 2 + 1,
  };
  Object.keys(ops).forEach((k) => console.log('  ' + k + '：約 ' + r1(ops[k]) + ' 小時'));
  ['dawn', 'warlord'].forEach((f) => {
    const js = D.ROUTES[f].jobs, tot = js.reduce((a, j) => a + j.w, 0), avg = js.reduce((a, j) => a + j.w * ops[j.op], 0) / tot;
    const perSeason = (M.TERM / M.DUTY_EVERY) * avg, waking = M.TERM * 16;
    console.log('  ' + f + '：每次當值平均 ' + r1(avg) + ' 小時；一季 ' + M.TERM / M.DUTY_EVERY + ' 次 → ' + r1(perSeason) + ' 小時＝全季 ' + pct(perSeason, M.TERM * 24) + '%、醒著的時間 ' + pct(perSeason, waking) + '%');
  });
}

// ---------------- L-3 ----------------
function fight(G, S) {
  let n = 0;
  while (S.combat && !S.dead && n++ < 80) {
    const c = S.combat, fr = S.hp / G.maxHp(), pot = G.countItem('pot_hp') > 0;
    if (fr < 0.45 && pot) { G.combatAction('potion'); continue; }
    const heavy = c.enemies.some((e) => e.hp > 0 && e.intent && e.intent.k === 'heavy');
    G.combatAction(heavy ? 'defend' : 'attack');
  }
  if (S.scene === 'loot') G.lootDone();
  return !S.dead;
}
{
  console.log('\n## L-3 守線三波勝率（' + N + ' 局／組；每波前生命回滿，藥水跨波不補）');
  const kits = {
    '平民起手（自己的裝備）': [],
    '制式（短刃、木盾、皮甲）': ['blade_short', 'buckler', 'leather'],
    '精良（長刀、鐵盾、鐵甲、鐵盔）': ['saber', 'ironshield', 'mail', 'helm'],
  };
  Object.keys(kits).forEach((name) => {
    let w3 = 0; const reach = [0, 0, 0, 0];
    for (let i = 0; i < N; i++) {
      const { G, K, S } = fresh(1000 + i);
      kits[name].forEach((b) => { const eq = K.newEq(b).eq; S.equip[K.eqBase(eq).slot] = eq; });
      let waves = 0;
      for (let w = 0; w < M.LINE.waves.length; w++) {
        S.hp = G.maxHp(); S.fat = 0;
        K.startCombat(M.LINE.waves[w], { type: 'event', node: 'huiyao', then: 'huiyao', noRetreat: true });
        if (!fight(G, S)) break; waves++;
      }
      reach[waves]++; if (waves === 3) w3++;
    }
    console.log('  ' + name + '：三波全守 ' + pct(w3, N) + '%；死在第 1／2／3 波：' + [0, 1, 2].map((k) => pct(reach[k], N) + '%').join('／'));
  });
  const P = D.WORLD.P_DEF;
  console.log('  擊退率（守軍自衛 P_DEF[Geff]＋守線加成）：' + [1, 2].map((g) => 'Geff ' + g + '：' + Math.round(P[g] * 100) + '% → 上評 ' + Math.round(Math.min(0.95, P[g] + M.LINE.reward[3].def) * 100) + '%、中評 ' + Math.round(Math.min(0.95, P[g] + M.LINE.reward[2].def) * 100) + '%、下評 ' + Math.round(Math.min(0.95, P[g] + M.LINE.reward[1].def) * 100) + '%').join('；'));
  console.log('  （三波共殺 6 頭野獸 ≥ 獸潮擊退所需 ' + D.TIDE.need + ' 頭：守滿兩波以上本身就會擊退，加成主要給只守一波、或請退的人）');
}

// ---------------- L-4 ----------------
{
  console.log('\n## L-4 查貨定額 ' + M.CHECK.quota + ' 兩（每打法 ' + N + ' 班）');
  const { K, R } = fresh(77);
  const C = M.CHECK;
  const plans = {
    '照章（全部抽稅、不搜）': () => 'tax',
    '照章＋搜緊張的': (p) => (p.nervous ? 'search' : 'tax'),
    '全搜': () => 'search',
    '全收錢放行': () => 'bribe',
  };
  Object.keys(plans).forEach((name) => {
    const tax = [], grades = [0, 0, 0, 0], bribes = []; let hours = 0;
    for (let i = 0; i < N; i++) {
      const n = K.ri(C.n[0], C.n[1]); let t = 0, b = 0, h = C.hours;
      for (let k = 0; k < n; k++) {
        const p = R.mil.rollTraveller(), how = plans[name](p);
        if (how === 'tax') t += Math.round(p.val * C.rate);
        if (how === 'search') { h += C.searchH; t += p.hide && !p.fugitive ? Math.round((p.val + p.hide) * C.rate + p.hide * C.fine) : Math.round(p.val * C.rate); }
        if (how === 'bribe') b += p.bribe;
      }
      tax.push(t); bribes.push(b); hours += h; grades[R.mil.gradeOf(t)]++;
    }
    console.log('  ' + name + '：稅銀平均 ' + r1(mean(tax)) + ' 兩；上／中／下評 ' + [3, 2, 1].map((g) => pct(grades[g], N) + '%').join('／') + '；每班 ' + r1(hours / N) + ' 小時' + (mean(bribes) ? '；收錢 ' + r1(mean(bribes)) + ' 兩／班' : ''));
  });
  const perBribe = mean(Object.keys(C.who).map((k) => (C.bribe[0] + C.bribe[1]) / 2 + (C.who[k].salt ? 10 : 0)));
  const cost = C.pReport * (M.PAY[1] + 24 * 2); // 罰餉一旬（兵 20 兩）＋禁閉一日（約 24 小時 × 委託每小時 2 兩的機會成本，取保守）
  console.log('  收錢放行一次：平均 ' + r1(perBribe) + ' 兩；檢舉 ' + Math.round(C.pReport * 100) + '% × （罰餉 ' + M.PAY[1] + ' 兩＋禁閉一日）≈ −' + r1(cost) + ' 兩 → 期望 ' + r1(perBribe - cost) + ' 兩／次，另加輕惡');
  console.log('  剋扣：吞 ' + Math.round(C.skim * 100) + '% 稅銀；期滿對帳查出率 每次 +' + Math.round(M.AUDIT.skim * 100) + '%（上限 ' + Math.round(M.AUDIT.max * 100) + '%），查出降一階、罰餉、加倍吐回');
}

// ---------------- L-5 ----------------
{
  console.log('\n## L-5 逃兵與通緝');
  const { G, K, S, R } = fresh(5);
  const keep = () => { S.food = 100; S.fat = 0; S.cold = 0; S.hp = G.maxHp(); };
  K.enterNode('poxiao'); G.setTab('px_drill'); R.join('dawn'); S.rep.dawn = 12; R.tally('mil:order:dawn'); R.rankUp('dawn');
  S.world.next = 999; // 不讓獸潮打亂（守線缺勤也算一次沒當值，會更早擅離）
  K.enterNode('huiyao');
  const tl = [];
  for (let d = 1; d <= 40; d++) {
    for (let h = 0; h < 4; h++) { keep(); G._debug.passTime(6); }
    const w = S.wanted.jun; tl.push({ d: G.dayOf(S.t), awol: R.mil.X().awol, f: R.mil.X().f, w: w ? w.w : 0, tier: w ? w.tier : 0 });
  }
  const awol = tl.find((x) => x.awol !== null), des = tl.find((x) => x.f === null);
  const t2 = tl.filter((x) => x.tier >= 2).length, t1 = tl.filter((x) => x.tier === 1).length;
  console.log('  入伍第 1 日起完全不當值：第 ' + (awol ? awol.d : '—') + ' 日記擅離（當值日第 4、7 日都沒到），第 ' + (des ? des.d : '—') + ' 日成為逃兵');
  console.log('  逃兵 W ' + M.DESERT_W + '（軍規，人在管轄外每日 −2）：「通緝」檔 ' + t2 + ' 日、「嫌疑」檔 ' + t1 + ' 日（40 日內），之後清掉');
  console.log('  緩衝：一次沒當值不會怎樣；要連續兩次（≥ 6 日沒回營）才擅離，擅離後還有 3 日回營只罰餉一旬、禁閉 1 日');
}
