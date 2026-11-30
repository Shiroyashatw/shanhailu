#!/usr/bin/env node
/* 《山海錄》DEV-ATB-1 行動條驗算（SPEC-ATB 重啟對照 R.4）
 * 用法：node tools/sim_atb.js [項目=all] [每組場數=400]
 *   項目：enc 一般遭遇｜line 守線三波｜front 前線三波（K2）｜hunt 狩獵四種開場｜storm 強攻匪窩（遇伏）｜deg 退化檢查
 *         kill 剿匪（kill 委託的敵人與劫匪 ×2／×4）｜rob 埋伏劫道｜all（以上全部）｜sweep 敏感度掃描（§13.3，只跑行動條，不含在 all）
 *         region2 第二區新敵人（SPEC-REGION2 待驗算第 4 項；只跑行動條：ATB=1）
 *         magicfu 帶符的武人（DEV-MAGIC-c；也接在 magic 最後）
 *         magicwu 禁術的翻盤值（DEV-MAGIC-d；SPEC-MAGIC 第 16 節第 5 項；只跑行動條，不含在 all、magic）
 *         chant 兩個會唸咒的敵人（DEV-MAGIC-e；SPEC-MAGIC 第 16 節第 8 項；只跑行動條，不含在 all）
 *         magic 會祝、會咒的術者（SPEC-MAGIC 第 16 節 1–4：每手輸出對武人、一場與一趟的續航、吟唱被打斷的比例、咒的反噬與發作；只跑行動條，不含在 all）
 *   環境變數 ATB=0 只跑回合制、ATB=1 只跑行動條；沒給兩邊都跑（同一批種子，tools/audit_lib.js 的 seeds()）。
 *   環境變數 P＝行動條參數覆寫（只作用在行動條那欄），例 P='K=0.4,l=0.5,START_MAX=60'：
 *     K、START_MAX、STAG_B、FOE_W 直接改 D.ATB；h＝重招 W 超過 100 的部分倍率、l＝輕行動 W 少於 100 的部分倍率（§13.3）；RET＝撤退失敗 W；
 *     spd_<敵人碼>＝該敵人的速度（只在 data.js 的敵人上有效；載在 atb.js 之後的檔不吃）。
 * 回合制＝把 BASE（預設 4adea0a，行動條上線前最後一版）的 js/game.js 用 git show 取出來載入，其餘檔照 audit_lib 的清單；
 * 行動條＝現在的 js/game.js＋js/atb.js。打法照 tools/sim_mil.js 的 fight()（§13.2 決策器 B）：生命 <45% 喝藥、有重擊意圖就防禦，否則普攻。
 * 一場最多 80 手；沒分勝負算「未完」。天候固定晴、無風（不擲大霧先手）。
 */
'use strict';
const path = require('path'), fs = require('fs'), os = require('os'), cp = require('child_process');
const AL = require('./audit_lib');
const JS = path.join(__dirname, '../js');
const BASE = process.env.BASE || '4adea0a';
const ITEM = process.argv[2] || 'all', N = +(process.argv[3] || 400);
const SIDES = process.env.ATB === '0' ? [0] : process.env.ATB === '1' ? [1] : [0, 1];

let OLD = null;
function oldGame() {
  if (OLD) return OLD;
  OLD = path.join(os.tmpdir(), 'sim_atb_game_' + BASE + '.js');
  if (!fs.existsSync(OLD)) fs.writeFileSync(OLD, cp.execSync('git show ' + BASE + ':js/game.js', { cwd: path.join(__dirname, '..'), maxBuffer: 1 << 26 }));
  return OLD;
}
// §13.3 的參數覆寫：h、l 照 ACT 表現值縮放（retreat 另由 RET 管）
function setP(A, p) {
  Object.keys(p).forEach((k) => {
    const x = p[k];
    if (k === 'h' || k === 'l') Object.keys(A.ACT).forEach((id) => { if (id === 'retreat') return; const w = A.ACT[id].w; if (k === 'h' && w > 100) A.ACT[id].w = 100 + (w - 100) * x; if (k === 'l' && w < 100) A.ACT[id].w = 100 - (100 - w) * x; });
    else if (k === 'RET') A.ACT.retreat.w = x;
    else if (k.startsWith('spd_')) global.window.SHL_DATA.ENEMIES[k.slice(4)].spd = x; // 敵人速度（§13.4 第 1 步不夠時才動）
    else A[k] = x;
  });
}
const parseP = (str) => { const p = {}; (str || '').split(',').filter(Boolean).forEach((kv) => { const [k, v] = kv.split('='); p[k.trim()] = +v; }); return p; };
let PENV = parseP(process.env.P);
function fresh(seed, atb, tweak) {
  global.window = {}; global.location = { search: '' };
  const files = AL.FILES.slice(); files.splice(files.indexOf('route_data.js') + 1, 0, 'mil_data.js');
  if (atb) { files.splice(files.indexOf('atb.js') + 1, 0, 'magic_data.js'); files.splice(files.indexOf('game.js') + 1, 0, 'magic.js'); } // DEV-MAGIC-a（沒學術＝跟沒載一樣）
  files.forEach((f) => {
    const p = f === 'game.js' && !atb ? oldGame() : path.join(JS, f);
    delete require.cache[require.resolve(p)]; require(p);
    if (f === 'atb.js') { if (atb) setP(global.window.SHL_DATA.ATB, PENV); if (tweak) tweak(global.window.SHL_DATA.ATB); }
  });
  const W = global.window, G = W.SHL, e = console.error; console.error = () => {};
  G.init({ seed, fresh: true, origin: 'drifter' }); console.error = e;
  G._debug.calmWx(true); G._debug.forceWeather('clear');
  if (atb && tweak && tweak.full) G.Time.on('combat.start', (e) => e.enemies.forEach((en) => (en.b = 100))); // 退化檢查：敵人也從 100 起（同刻你先），才等於「你先、敵人接著」的一輪
  return { G, K: G._k, S: G.state, D: W.SHL_DATA };
}
function pots(G, K, S, n) { S.pack = S.pack.map((x) => (x && x.k === 'pot_hp' ? null : x)); if (n) K.addItem({ k: 'pot_hp', n }); }
function gear(K, S, list) { list.forEach((b) => { const eq = K.newEq(b).eq; S.equip[K.eqBase(eq).slot] = eq; }); }
// 古窯清理級・平民〔暫，本包自訂；SPEC-02 沒寫熟練度〕：素質全 10、刀劍 25（流血刀法）、盾 25、閃避 15、輕甲 15。前線換成制式裝備，所以只差熟練度
const CLEAR = { dao: 25, dun: 25, shan: 15, qing: 15 };
function vet(S) { Object.keys(CLEAR).forEach((k) => (S.prof[k].lv = CLEAR[k])); }
// 一場：回傳 { r: win|dead|open|fled, lost: 扣掉的生命, pot: 喝了幾瓶, hands }
// run＝可以撤退（照 tools/audit_agent.js 的 fightRound：沒藥且兩成五以下撤退、第 40 手以後撤退）
function fight(G, S, run) {
  const hp0 = S.hp, p0 = G.countItem('pot_hp'); let n = 0;
  while (S.combat && !S.dead && n++ < 80) {
    const c = S.combat, fr = S.hp / G.maxHp(), pot = G.countItem('pot_hp') > 0;
    if (run && n > 40) { G.combatAction('retreat'); continue; }
    if (fr < 0.45 && pot) { G.combatAction('potion'); continue; }
    if (run && fr < 0.25 && !pot) { G.combatAction('retreat'); continue; }
    const heavy = c.enemies.some((e) => e.hp > 0 && e.intent && (e.intent.k === 'heavy' || e.intent.k === 'spell')); // DEV-MAGIC-e：敵人施術也防
    G.combatAction(heavy ? 'defend' : 'attack');
  }
  const r = S.dead ? 'dead' : S.combat ? 'open' : S.scene === 'loot' ? 'win' : 'fled';
  if (S.scene === 'loot') G.lootDone();
  return { r, lost: hp0 - Math.max(0, S.hp), pot: p0 - G.countItem('pot_hp'), hands: n };
}
const r1 = (x) => (x === null ? '—' : Math.round(x * 10) / 10);
function agg(rs) {
  const w = rs.filter((x) => x.r === 'win');
  return { win: AL.pct(w.length, rs.length), dead: AL.pct(rs.filter((x) => x.r === 'dead').length, rs.length), lost: r1(AL.mean(w.map((x) => x.lost))), pot: r1(AL.mean(w.map((x) => x.pot))), hands: r1(AL.mean(w.map((x) => x.hands))) };
}
function row(name, per) { // per[side] = agg
  const f = (a) => '勝 ' + a.win + '%・死 ' + a.dead + '%・勝場受傷 ' + a.lost + '・藥 ' + a.pot + '・手數 ' + a.hands;
  const s = SIDES.map((k) => (k ? '行動條 ' : '回合制 ') + f(per[k])).join('｜');
  const d = per[0] && per[1] ? '｜Δ勝 ' + r1(per[1].win - per[0].win) + ' 點' + (Math.abs(per[1].win - per[0].win) > 10 ? ' ★差太多' : '') : '';
  console.log('  ' + name + '：' + s + d);
  return per;
}
const SEEDS = AL.seeds(N, 0);
function many(fn) { const per = {}; SIDES.forEach((atb) => { per[atb] = agg(SEEDS.map((sd) => fn(sd, atb))); }); return per; }

// ---------- 一般遭遇：平民起手裝備、生命全滿、金創藥水 ×2 ----------
function enc(tweak, tag, only) {
  console.log('\n## 一般遭遇' + (tag || '') + '（平民、藥水 ×2、' + N + ' 場／組）');
  const groups = only || [['wolf'], ['boar'], ['bug'], ['leech'], ['deserter'], ['bogcorpse'], ['corpse', 'corpse'], ['bandit', 'bandit'], ['bandit', 'bandit', 'bandit', 'bandit'], ['patrol', 'patrol'], ['escort_guard']];
  groups.forEach((ids) => row(ids.join('＋'), many((sd, atb) => {
    const { G, K, S } = fresh(sd, atb, tweak); pots(G, K, S, 2); S.hp = G.maxHp(); S.fat = 0;
    K.startCombat(ids.slice(), { type: 'wild', node: 'qingwu' }); return fight(G, S);
  })));
}
// ---------- 多波：每波前回滿、不可撤退、藥水跨波不補 ----------
function waves(name, kit, wl, potN, tweak, pre) {
  const per = {};
  SIDES.forEach((atb) => {
    let all = 0; const die = [0, 0, 0];
    SEEDS.forEach((sd) => {
      const { G, K, S } = fresh(sd, atb, tweak); gear(K, S, kit); if (potN !== null) pots(G, K, S, potN); if (pre) pre(S);
      let w = 0;
      for (; w < wl.length; w++) { S.hp = G.maxHp(); S.fat = 0; K.startCombat(wl[w].slice(), { type: 'event', node: 'huiyao', then: 'huiyao', noRetreat: true }); if (fight(G, S).r !== 'win') break; }
      if (w === wl.length) all++; else die[w]++;
    });
    per[atb] = { all: AL.pct(all, N), die: die.map((x) => AL.pct(x, N)) };
  });
  const s = SIDES.map((k) => (k ? '行動條 ' : '回合制 ') + '全過 ' + per[k].all + '%（倒在第 1／2／3 波 ' + per[k].die.join('／') + '%）').join('｜');
  const d = per[0] && per[1] ? '｜Δ ' + r1(per[1].all - per[0].all) + ' 點' + (Math.abs(per[1].all - per[0].all) > 10 ? ' ★差太多' : '') : '';
  console.log('  ' + name + '：' + s + d);
  return per;
}
function line(tweak, tag) {
  const D = fresh(1, 1).D, W = D.MIL.LINE.waves;
  console.log('\n## 守線三波' + (tag || '') + '（' + W.map((x) => x.join('＋')).join('／') + '；' + N + ' 局／組）');
  waves('平民起手（自己的裝備）', [], W, null, tweak);
  waves('制式（短刃、木盾、皮甲）', ['blade_short', 'buckler', 'leather'], W, null, tweak);
  waves('精良（長刀、鐵盾、鐵甲、鐵盔）', ['saber', 'ironshield', 'mail', 'helm'], W, null, tweak);
}
function front() {
  const D = fresh(1, 1).D, F = D.LAW.FRONT;
  console.log('\n## 前線三波 K2（制式裝備、金創藥水 ×' + F.potions + '；' + F.wave.map((x) => x.join('＋')).join('／') + '；' + N + ' 局；判準平民 20–40%、清理級 ≥70%）');
  waves('平民', F.gear, F.wave, F.potions);
  waves('古窯清理級', F.gear, F.wave, F.potions, null, vet);
}
// ---------- 狩獵四種開場：一般、設陷（開場失衡）、追獵（stun 1）、兩者都有 ----------
function hunt() {
  console.log('\n## 狩獵四種開場（平民、藥水 ×2；' + N + ' 場／組）');
  ['wolf', 'boar', 'redboar'].forEach((id) => {
    [['一般', 0, 0], ['設陷', 1, 0], ['追獵', 0, 1], ['設陷＋追獵', 1, 1]].forEach(([nm, trap, stun]) => row(id + '・' + nm, many((sd, atb) => {
      const { G, K, S } = fresh(sd, atb); pots(G, K, S, 2); S.hp = G.maxHp(); S.fat = 0;
      // 設陷：照 route_hunt.js 的 combat.start 處理器（不經身分與陷阱狀態）
      if (trap) G.Time.on('combat.start', (e) => e.enemies.forEach((en) => { en.stag = Math.max(en.stag || 0, 1); en.charged = false; }));
      K.startCombat([id], { type: 'hunt', node: 'qingwu' }, { stun }); return fight(G, S);
    })));
  });
}
function storm() {
  console.log('\n## 強攻匪窩（遇伏 ambush；平民、藥水 ×2；' + N + ' 場／組；只報數字給 SPEC-DYN D-3）');
  [2, 3, 4].forEach((n) => row('劫匪 ×' + n, many((sd, atb) => {
    const { G, K, S } = fresh(sd, atb); pots(G, K, S, 2); S.hp = G.maxHp(); S.fat = 0;
    K.startCombat(Array(n).fill('bandit'), { type: 'wild', node: 'qingwu' }, { ambush: true }); return fight(G, S);
  })));
}
// ---------- 剿匪（R.4 S4）：kill 委託的對手與劫匪 ×2／×4；平民與清理級、藥水 ×2、可以撤退 ----------
// S4 的報酬比值（AC-E8）第一批不驗（SPEC-01 v0.5 18:19），這裡只比兩邊的勝率、死亡率與勝場受傷
function kill() {
  const D = fresh(1, 1).D, P = D.QUEST_GEN.kill.pool.map(([id, n]) => Array(n).fill(id));
  P.push(['bandit', 'bandit'], ['bandit', 'bandit', 'bandit', 'bandit']);
  [['平民', null], ['清理級', vet]].forEach(([nm, pre]) => {
    console.log('\n## 剿匪・' + nm + '（藥水 ×2、可撤退；' + N + ' 場／組）');
    P.forEach((ids) => row(ids.join('＋'), many((sd, atb) => {
      const { G, K, S } = fresh(sd, atb); pots(G, K, S, 2); if (pre) pre(S); S.hp = G.maxHp(); S.fat = 0;
      K.startCombat(ids.slice(), { type: 'wild', node: 'qingwu' }); return fight(G, S, true);
    })));
  });
}
// ---------- 埋伏劫道（R.4；sim_black.js 第 5 項的兩種對手）：一般開場、藥水 ×2、可撤退；判準死亡率差 ≤5 點 ----------
function rob() {
  console.log('\n## 埋伏劫道（平民、藥水 ×2、可撤退；' + N + ' 場／組；判準死亡率差 ≤5 點）');
  [['patrol', 'patrol'], ['escort_guard']].forEach((ids) => {
    const per = row(ids.join('＋'), many((sd, atb) => {
      const { G, K, S } = fresh(sd, atb); pots(G, K, S, 2); S.hp = G.maxHp(); S.fat = 0;
      K.startCombat(ids.slice(), { type: 'event', node: 'qingwu', then: 'qingwu' }); return fight(G, S, true);
    }));
    if (per[0] && per[1]) console.log('    Δ死 ' + r1(per[1].dead - per[0].dead) + ' 點' + (Math.abs(per[1].dead - per[0].dead) > 5 ? ' ★超過 5 點' : ''));
  });
}
// ---------- 敏感度掃描（§13.3）：K2 前線平民與清理級，只跑行動條；先一維（其他取目前值），再 K×h×l 全格 ----------
// 用法：node tools/sim_atb.js sweep [每格場數=600] [full＝加跑三維全格]
function sweep() {
  const base = Object.assign({}, PENV), D = fresh(1, 1).D, F = D.LAW.FRONT;
  const one = (p) => {
    PENV = Object.assign({}, base, p); const r = {};
    [['civ', null], ['vet', vet]].forEach(([k, pre]) => {
      let all = 0;
      SEEDS.forEach((sd) => {
        const { G, K, S } = fresh(sd, 1); gear(K, S, F.gear); pots(G, K, S, F.potions); if (pre) pre(S);
        let w = 0; for (; w < F.wave.length; w++) { S.hp = G.maxHp(); S.fat = 0; K.startCombat(F.wave[w].slice(), { type: 'law', kind: 'wave', idx: w, node: 'duyin', noRetreat: true }); if (fight(G, S).r !== 'win') break; }
        if (w === F.wave.length) all++;
      });
      r[k] = AL.pct(all, N);
    });
    r.ok = r.civ >= 20 && r.civ <= 40 && r.vet >= 70;
    return r;
  };
  const tag = (p, r) => '  ' + Object.keys(p).map((k) => k + '=' + p[k]).join(' ') + '：平民 ' + r.civ + '%・清理級 ' + r.vet + '%' + (r.ok ? '' : ' ★不在目標內');
  console.log('\n## 敏感度掃描（K2 前線；' + N + ' 局／格；中心＝' + (JSON.stringify(base) === '{}' ? '目前的 D.ATB' : JSON.stringify(base)) + '；判準平民 20–40%、清理級 ≥70%）');
  console.log(tag({ 中心: '' }, one({})));
  const G1 = { K: [0.25, 0.35, 0.5, 0.65, 0.75], h: [0.5, 0.75, 1, 1.25], l: [0, 0.5, 1, 1.5], STAG_B: [-25, -50, -100], START_MAX: [20, 40, 60] };
  Object.keys(G1).forEach((k) => G1[k].forEach((x) => { const p = {}; p[k] = x; console.log(tag(p, one(p))); }));
  console.log('  （撤退失敗 W 不掃：K2 前線不能撤退）');
  if (process.argv[4] === 'full') G1.K.forEach((K) => G1.h.forEach((h) => G1.l.forEach((l) => console.log(tag({ K, h, l }, one({ K, h, l }))))));
}
// 退化檢查（R.4）：K=0、所有 W=100、失衡＝整整一手（−100）→ 應近似回合制（差 ≤2 個百分點）。
// 規格寫「你 100／敵人 0 起始」，但那樣敵人第一輪會整個晚一手（同刻你先），所以這裡敵人也從 100 起。
// 注意：回合制裡比你快的敵人（狼 12、紅霧妖 13）每輪都排在你前面，K=0 時大家同速、你先，所以有快敵的組本來就不會退化成回合制；
// 只拿「不比你快」的敵人（速度 ≤10）比才有意義，守線（全是狼）照跑當參考。
function deg() {
  const tw = (A) => { A.K = 0; A.START_MAX = 0; A.STAG_B = -100; A.FIRST_CUT = 0; Object.keys(A.ACT).forEach((k) => (A.ACT[k].w = 100)); }; tw.full = true;
  const T = '・退化檢查（行動條那欄用 K=0、W 全 100、雙方起始 100、失衡 −100）';
  enc(tw, T, [['boar'], ['deserter'], ['bogcorpse'], ['corpse', 'corpse'], ['bandit', 'bandit'], ['patrol', 'patrol']]);
  line(tw, T + '・參考（狼比你快）');
}
// ---------- DEV-MAGIC-a 會祝的術者（SPEC-MAGIC 6.4、第 16 節 1–3） ----------
// 同等投入（6.4）：武人＝刀劍 50、膂力 13、良品長刀；祝者＝祝法 50、心志 13、悟性 11（P=13）、鏽刃；剛起步＝全 0、鏽刃
// 每手輸出＝某種行動造成的傷害 ÷ 它佔掉你的條（後搖＋吟唱；被打斷的只算吟唱那段）×100，跟武人普攻比（判準祝 ≤1.1）
const MTRIP = [['corpse', 'corpse'], ['corpse', 'wolf'], ['bandit', 'bandit'], ['corpse'], ['wolf', 'wolf'], ['bandit'], ['corpse', 'corpse'], ['boar'], ['corpse', 'wolf'], ['bandit', 'bandit'], ['wolf'], ['corpse', 'corpse'], ['boar', 'wolf'], ['bandit'], ['corpse', 'corpse'], ['corpse_king']]; // 一趟中型地城核心級的怪群（SPEC-DUN 5.4）
function magic() {
  const prof = (S, o) => Object.keys(o).forEach((k) => { if (S.prof[k]) S.prof[k].lv = o[k]; else S.attr[k] = o[k]; });
  const P = {
    civ: { name: '剛起步（全 0、鏽刃）', set: {}, gear: [] },
    war: { name: '武人（刀劍 50、膂力 13、良品長刀）', set: { dao: 50, li: 13 }, gear: [['saber', 'blue']] },
    zhu: { name: '祝者（祝法 50、心志 13、悟性 11）', set: { zhufa: 50, xin: 13, wu: 11 }, gear: [] },
    mix: { name: '兼修（刀劍 30、祝法 30、膂力 12、心志 12、悟性 11、良品長刀）', set: { dao: 30, zhufa: 30, li: 12, xin: 12, wu: 11 }, gear: [['saber', 'blue']] },
    zhou: { name: '咒者（咒法 50、靈覺 13）', set: { zhoufa: 50, ling: 13 }, gear: [] }, // DEV-MAGIC-b：P=13、氣上限 40
  };
  const ZHOU = ['liegu', 'jieming'];
  const setup = (sd, who, spells) => {
    const { G, K, S } = fresh(sd, 1); prof(S, P[who].set); P[who].gear.forEach(([b, r]) => { const eq = K.newEq(b, r).eq; S.equip[K.eqBase(eq).slot] = eq; });
    if (spells) (spells === 'zhou' || ZHOU.includes(spells) ? ZHOU : ['zhuhuo', 'zhixue']).forEach((id) => window.SHL_MAGIC.learn(id)); return { G, K, S, MG: window.SHL_MAGIC };
  };
  // 一場：記每種行動的傷害與條時間；spell＝'zhuhuo'｜null；refill＝每手補滿氣（量每手上限用）；quiet＝敵人不動（量純輸出）
  function one(sd, who, ids, o) {
    const { G, K, S, MG } = setup(sd, who, o.spell); pots(G, K, S, 2); S.hp = G.maxHp(); S.fat = 0;
    K.startCombat(ids.slice(), { type: 'wild', node: 'qingwu' });
    const st = { atk: [0, 0], sp: [0, 0], cast: 0, broke: 0, hands: 0, hits: 0, hitsL: 0, brkL: 0, brk: 0 }; let n = 0;
    // 每次挨打的打斷率（5.4 手算的口徑）：吟唱中每一次真的扣到生命算一次（重擊另記）
    const h0 = MG.hurt; MG.hurt = (d, heavy) => { const had = S.combat && S.combat.chant; h0(d, heavy); if (!had) return; const b = !S.combat.chant; st.hits++; st.brk += b; if (!heavy) { st.hitsL++; st.brkL += b; } };
    while (S.combat && !S.dead && n++ < 200) {
      const c = S.combat; if (o.quiet) c.enemies.forEach((e) => { e.b = -9999; e.hp = e.max = 99999; });
      if (o.refill) { S.qi = MG.maxQi(); if (S.curse) S.curse.bk = 0; } // 量每手上限：氣補滿、反噬歸零（咒不會中途發作）
      const fr = S.hp / G.maxHp(); if (fr < 0.45 && G.countItem('pot_hp') > 0 && !o.quiet) { G.combatAction('potion'); continue; }
      const sp = o.spell && MG.ready(o.spell);
      const hp0 = c.enemies.reduce((a, e) => a + Math.max(0, e.hp), 0), T0 = c.atb.T, L0 = S.log.length;
      if (sp) G.combatAction('do', o.spell); else G.combatAction(c.enemies.some((e) => e.hp > 0 && e.intent && e.intent.k === 'heavy') && !o.quiet ? 'defend' : 'attack');
      // 打完最後一手戰鬥就結束、條不再推進：那一手照表上的後搖（＋吟唱）算
      const c2 = S.combat || c, d = hp0 - c2.enemies.reduce((a, e) => a + Math.max(0, e.hp), 0), dT = S.combat ? (c2.atb.T - T0) * AT_V(G) : window.SHL_ATB.act(sp ? o.spell : 'attack').w + (sp ? MG.castOf(o.spell) : 0);
      const k = sp ? 'sp' : 'atk'; st[k][0] += d; st[k][1] += dT; st.hands++;
      if (sp) {
        st.cast++; const L = S.log.slice(L0).map((x) => x.text), end = L.findIndex((x) => /燒中|散掉|生命 \+/.test(x)), broke = L.some((x) => /被打斷/.test(x));
        if (broke || L.slice(0, end < 0 ? L.length : end).some((x) => /你受到/.test(x))) st.hit = (st.hit || 0) + 1; // 吟唱中真的挨到打（被斷的那一下日誌在「你受到」之前）
        if (broke) st.broke++;
      }
      if (o.quiet && n >= 40) break;
    }
    st.r = S.dead ? 'dead' : S.combat ? 'open' : 'win'; return st;
  }
  const AT_V = (G) => window.SHL_ATB.vOf(G.playerSpeed()); // 刻 × 有效速度＝條值
  const per100 = (x) => (x[1] ? (x[0] / x[1]) * 100 : 0);
  const sum = (rs, k) => rs.reduce((a, r) => [a[0] + r[k][0], a[1] + r[k][1]], [0, 0]);
  console.log('\n## 每手輸出（第 16 節第 1 項；' + N + ' 場／組；每 100 條值的期望傷害；判準祝火 ≤1.1、裂骨咒 ≤1.5 倍武人普攻）');
  [['wolf'], ['bandit'], ['golem'], ['shaman']].forEach((ids) => {
    const qZ = sum(SEEDS.map((sd) => one(sd, 'zhou', ids, { quiet: true, spell: 'liegu', refill: true })), 'sp'), qW = sum(SEEDS.map((sd) => one(sd, 'war', ids, { quiet: true })), 'atk'), qF = sum(SEEDS.map((sd) => one(sd, 'zhu', ids, { quiet: true, spell: 'zhuhuo', refill: true })), 'sp');
    const cZ = sum(SEEDS.map((sd) => one(sd, 'civ', ids, { quiet: true, spell: 'liegu', refill: true })), 'sp'), cA = sum(SEEDS.map((sd) => one(sd, 'civ', ids, { quiet: true })), 'atk');
    console.log('  ' + ids.join('＋') + '（咒）：同等投入 武人 ' + r1(per100(qW)) + '・祝火 ' + r1(per100(qF)) + '・裂骨咒 ' + r1(per100(qZ)) + '（×' + (Math.round((per100(qZ) / per100(qW)) * 100) / 100) + ' 武人、×' + (Math.round((per100(qZ) / per100(qF)) * 100) / 100) + ' 祝火）'
      + '｜剛起步 鏽刃 ' + r1(per100(cA)) + '・裂骨咒 ' + r1(per100(cZ)) + '（×' + (Math.round((per100(cZ) / per100(cA)) * 100) / 100) + '）');
  });
  [['wolf'], ['bandit'], ['golem'], ['shaman']].forEach((ids) => {
    const quietW = sum(SEEDS.map((sd) => one(sd, 'war', ids, { quiet: true })), 'atk'), quietZ = sum(SEEDS.map((sd) => one(sd, 'zhu', ids, { quiet: true, spell: 'zhuhuo', refill: true })), 'sp');
    const civA = sum(SEEDS.map((sd) => one(sd, 'civ', ids, { quiet: true })), 'atk'), civZ = sum(SEEDS.map((sd) => one(sd, 'civ', ids, { quiet: true, spell: 'zhuhuo', refill: true })), 'sp');
    const liveZ = SEEDS.map((sd) => one(sd, 'zhu', ids, { spell: 'zhuhuo', refill: true })), lz = sum(liveZ, 'sp'), lw = sum(SEEDS.map((sd) => one(sd, 'war', ids, {})), 'atk');
    console.log('  ' + ids.join('＋') + '：同等投入 武人 ' + r1(per100(quietW)) + '・祝火 ' + r1(per100(quietZ)) + '（×' + (Math.round((per100(quietZ) / per100(quietW)) * 100) / 100) + '）'
      + '｜剛起步 鏽刃 ' + r1(per100(civA)) + '・祝火 ' + r1(per100(civZ)) + '（×' + (Math.round((per100(civZ) / per100(civA)) * 100) / 100) + '）'
      + '｜敵人照打（含打斷）武人 ' + r1(per100(lw)) + '・祝火 ' + r1(per100(lz)) + '（×' + (Math.round((per100(lz) / per100(lw)) * 100) / 100) + '）');
  });
  console.log('\n## 吟唱被打斷的比例（第 16 節第 3 項；祝火每次都放、氣補滿；判準平民 30–45%、祝法 50 為 10–20%）');
  console.log('  口徑（DEV-MAGIC-b 定）：判準講的是「每次挨打」——5.4 的手算 0.36／0.16 是一刀的機率。所以主數字是「每次挨打被斷」；另列不含重擊（只走公式）與「每次吟唱被斷」當參考');
  [['bandit'], ['bandit', 'bandit'], ['wolf'], ['corpse', 'corpse']].forEach((ids) => {
    const f = (who) => {
      const rs = SEEDS.map((sd) => one(sd, who, ids, { spell: 'zhuhuo', refill: true })), t = (k) => rs.reduce((a, r) => a + r[k], 0);
      return '每次挨打 ' + AL.pct(t('brk'), t('hits')) + '%（' + t('brk') + '/' + t('hits') + '）・不含重擊 ' + AL.pct(t('brkL'), t('hitsL')) + '%・每次吟唱 ' + AL.pct(t('broke'), t('cast')) + '%';
    };
    console.log('  ' + ids.join('＋') + '：平民 ' + f('civ') + '｜祝法 50 ' + f('zhu'));
  });
  // 一場：從滿氣開始、不補；一趟：16 場中型地城核心級的怪群（SPEC-DUN 5.4），氣跨場帶著走、每場前生命回滿、中間不睡
  console.log('\n## 續航（第 16 節第 2 項的粗估；不睡、不打坐、每場前生命回滿，比的是清完要幾手）');
  const TRIP = MTRIP;
  const trip = (who, spell) => {
    let hands = 0, win = 0, casts = 0, qiLeft = 0, firstOut = null;
    SEEDS.forEach((sd) => {
      const { G, K, S, MG } = setup(sd, who, !!spell); let w = 0;
      for (let i = 0; i < TRIP.length; i++) {
        S.hp = G.maxHp(); S.fat = 0; pots(G, K, S, 1); K.startCombat(TRIP[i].slice(), { type: 'wild', node: 'qingwu' }); let n = 0;
        while (S.combat && !S.dead && n++ < 200) {
          const c = S.combat, fr = S.hp / G.maxHp();
          if (fr < 0.45 && G.countItem('pot_hp') > 0) { G.combatAction('potion'); continue; }
          if (spell && MG.ready('zhixue') && fr < 0.5) { G.combatAction('do', 'zhixue'); casts++; continue; }
          if (spell && MG.ready(spell)) { G.combatAction('do', spell); casts++; continue; }
          G.combatAction(c.enemies.some((e) => e.hp > 0 && e.intent && e.intent.k === 'heavy') ? 'defend' : 'attack');
        }
        hands += n; if (S.scene === 'loot') { G.lootDone(); w++; } else break;
        if (spell && firstOut === null && MG.qi() < MG.cost(spell)) firstOut = i + 1;
      }
      if (w === TRIP.length) win++; qiLeft += spell ? MG.qi() : 0;
    });
    return { win: AL.pct(win, N), hands: r1(hands / N), casts: r1(casts / N), qiOut: firstOut };
  };
  [['war', null], ['zhu', 'zhuhuo'], ['mix', 'zhuhuo'], ['mix', null]].forEach(([who, sp]) => {
    const r = trip(who, sp);
    console.log('  ' + P[who].name + (sp ? '＋祝火、止血祝' : (who === 'mix' ? '（不放術）' : '')) + '：16 場全過 ' + r.win + '%・平均手數 ' + r.hands + (sp ? '・放術 ' + r.casts + ' 次・第一次氣見底在第 ' + r.qiOut + ' 場（第一個種子）' : ''));
  });
  // ---------- DEV-MAGIC-b 咒的反噬（第 16 節第 4 項的一部分） ----------
  // 決策器：greedy＝冷卻好就放裂骨咒；calm＝反噬值 <60 才放（規格第 16 節第 1 項）；兩者生命 <50% 且借命咒好了就放借命咒
  const zfight = (G, S, MG, ids, mode) => {
    K0(G).startCombat(ids.slice(), { type: 'wild', node: 'qingwu' }); let n = 0, casts = 0;
    while (S.combat && !S.dead && n++ < 200) {
      const c = S.combat, fr = S.hp / G.maxHp(), ok = mode === 'greedy' || MG.bk() + MG.bkOf('liegu') < 60;
      if (fr < 0.45 && G.countItem('pot_hp') > 0) { G.combatAction('potion'); continue; }
      if (fr < 0.5 && MG.ready('jieming') && (mode === 'greedy' || MG.bk() + MG.bkOf('jieming') < 60)) { G.combatAction('do', 'jieming'); casts++; continue; }
      if (ok && MG.ready('liegu')) { G.combatAction('do', 'liegu'); casts++; continue; }
      G.combatAction(c.enemies.some((e) => e.hp > 0 && e.intent && e.intent.k === 'heavy') ? 'defend' : 'attack');
    }
    const win = S.scene === 'loot'; if (win) G.lootDone(); return { win, n, casts };
  };
  const K0 = (G) => G._k;
  console.log('\n## 咒的反噬（咒者：咒法 50、靈覺 13；反噬值 ×0.8＝裂骨 +12、借命 +16；咒法 50 發作門檻 120；平民咒者：咒法 0、門檻 100）');
  const ROUND = [['bandit', 'bandit'], ['corpse', 'wolf'], ['bandit'], ['corpse', 'corpse'], ['wolf', 'wolf'], ['boar']];
  [['zhou', 'greedy'], ['zhou', 'calm'], ['civ', 'greedy'], ['civ', 'calm']].forEach(([who, mode]) => {
    let first = [], casts = 0, fights = 0, bursts = 0, burstRuns = 0;
    SEEDS.forEach((sd) => {
      const { G, K, S, MG } = setup(sd, who, 'zhou'); let fb = null;
      for (let i = 0; i < 12; i++) {
        S.hp = G.maxHp(); S.fat = 0; S.qi = MG.maxQi(); pots(G, K, S, 1); const sick0 = window.SHL_SICK.has('zhoushang');
        const r = zfight(G, S, MG, ROUND[i % ROUND.length], mode); casts += r.casts; fights++;
        if (!sick0 && window.SHL_SICK.has('zhoushang') && fb === null) fb = i + 1;
        if (!r.win) break;
      }
      const h = (S.sick && S.sick.hist || []).filter((x) => x.id === 'zhoushang').length; bursts += h; if (h) burstRuns++;
      first.push(fb === null ? 99 : fb);
    });
    const got = first.filter((x) => x < 99);
    console.log('  ' + P[who].name.replace('（全 0、鏽刃）', '咒者（咒法 0）') + '・' + (mode === 'greedy' ? '好了就放' : '反噬 <60 才放') + '：連打 12 場（不休息、每場前回滿命與氣、藥 1 瓶）平均每場放咒 ' + r1(casts / fights) + ' 次；'
      + (got.length ? '有 ' + AL.pct(got.length, N) + '% 的人發作，第一次發作平均在第 ' + r1(AL.mean(got)) + ' 場；平均發作 ' + r1(bursts / N) + ' 次' : '沒有人發作'));
  });
  // 發作後要休養多久：反噬值 60＋咒傷（輕）起，每晚睡客棧（醒著 16 小時、睡 8 小時），算幾天反噬歸零、咒傷自己好；另列吃一顆凝神丸
  {
    const days = [], bk0 = [];
    SEEDS.forEach((sd) => {
      const { G, K, S, MG } = setup(sd, 'zhou', 'zhou'); G._debug.noSick(true); MG.addBk(0); S.curse.bk = 60; window.SHL_SICK.give('zhoushang', 'curse');
      let d = 0, zero = null;
      while (window.SHL_SICK.has('zhoushang') && d < 30) {
        S.loc = 'huiyao'; S.scene = 'town'; S.townTab = 'hy_inn'; S.silver = 999; S.food = 90; G.service('rest'); d++;
        if (zero === null && S.curse.bk <= 0) zero = d;
        K.passTime(14, { fat: 0 }); S.food = 90; S.fat = 0;
      }
      days.push(d); bk0.push(zero === null ? d : zero);
    });
    console.log('  發作之後（反噬 60＋咒傷輕症）每晚睡客棧：反噬值歸零平均 ' + r1(AL.mean(bk0)) + ' 晚；咒傷自己好平均 ' + r1(AL.mean(days)) + ' 晚（最多 ' + Math.max(...days) + '）；吃一顆凝神丸（安神中）：反噬 −20、咒傷當場好');
  }
  // 一趟地城（同上面 16 場）：咒者（反噬 <60 才放）與好了就放
  [['zhou', 'calm'], ['zhou', 'greedy']].forEach(([who, mode]) => {
    let hands = 0, win = 0, casts = 0, bursts = 0, bkEnd = 0;
    SEEDS.forEach((sd) => {
      const { G, K, S, MG } = setup(sd, who, 'zhou'); let w = 0;
      for (let i = 0; i < TRIP.length; i++) {
        S.hp = G.maxHp(); S.fat = 0; pots(G, K, S, 1); const r = zfight(G, S, MG, TRIP[i], mode); hands += r.n; casts += r.casts;
        if (r.win) w++; else break;
      }
      if (w === TRIP.length) win++; bursts += ((S.sick && S.sick.hist) || []).filter((x) => x.id === 'zhoushang').length; bkEnd += MG.bk();
    });
    console.log('  ' + P[who].name + '・' + (mode === 'greedy' ? '好了就放' : '反噬 <60 才放') + '：一趟 16 場（氣不補、不睡）全過 ' + AL.pct(win, N) + '%・平均手數 ' + r1(hands / N) + '・放咒 ' + r1(casts / N) + ' 次・發作 ' + r1(bursts / N) + ' 次・出來時反噬 ' + r1(bkEnd / N));
  });
  magicFu(TRIP);
  const fightOne = (who, spell, ids) => { const rs = SEEDS.map((sd) => one(sd, who, ids, { spell })); return { win: AL.pct(rs.filter((x) => x.r === 'win').length, N), hands: r1(AL.mean(rs.filter((x) => x.r === 'win').map((x) => x.hands))), casts: r1(AL.mean(rs.map((x) => x.cast))) }; };
  console.log('  一場（滿氣 44 起、劫匪 ×2）：武人 ' + JSON.stringify(fightOne('war', null, ['bandit', 'bandit'])) + '｜祝者 ' + JSON.stringify(fightOne('zhu', 'zhuhuo', ['bandit', 'bandit'])) + '｜兼修 ' + JSON.stringify(fightOne('mix', 'zhuhuo', ['bandit', 'bandit'])));
}
// DEV-MAGIC-c：magic 的最後一段（也能單跑：node tools/sim_atb.js magicfu）
function magicFu(TRIP) {
  // ---------- DEV-MAGIC-c 帶符的武人（SPEC-MAGIC 6.4 的「符誰都能用」、9.3 歸途符的價） ----------
  // 決策器：有敵人在蓄力（意圖 charge）且有定魄符→對它貼定魄；有敵人下一手是重擊、身上沒盾且有護身符→貼護身；生命 <45% 喝藥；其餘照 fight()（重擊防禦、否則普攻）
  const fuFight = (G, K, S, ids, kit) => {
    S.pack = S.pack.map((x) => (x && /^fu_/.test(x.k) ? null : x));
    if (kit.dingpo) K.addItem({ k: 'fu_dingpo', n: kit.dingpo }); if (kit.hushen) K.addItem({ k: 'fu_hushen', n: kit.hushen });
    K.startCombat(ids.slice(), { type: 'wild', node: 'qingwu' }); let n = 0, used = 0;
    const act = (k) => { const a = G.combatActions().find((x) => x.item === k && !x.disabled); if (!a) return false; G.combatAction('do', a.id); used++; return true; };
    while (S.combat && !S.dead && n++ < 200) {
      const c = S.combat, fr = S.hp / G.maxHp(), live = c.enemies.filter((e) => e.hp > 0);
      if (fr < 0.45 && G.countItem('pot_hp') > 0) { G.combatAction('potion'); continue; }
      const ch = live.find((e) => e.intent && (e.intent.k === 'charge' || e.intent.k === 'chant'));
      if (ch && G.countItem('fu_dingpo')) { c.target = ch.idx; if (act('fu_dingpo')) continue; }
      const heavy = live.some((e) => e.intent && e.intent.k === 'heavy');
      if (heavy && !c.shield && G.countItem('fu_hushen') && act('fu_hushen')) continue;
      G.combatAction(heavy ? 'defend' : 'attack');
    }
    const r = S.dead ? 'dead' : S.combat ? 'open' : 'win'; if (S.scene === 'loot') G.lootDone(); return { r, used };
  };
  const PAPER = 12; // 窯神廟的價（定魄、護身都 12 兩）
  console.log('\n## 帶符的武人（DEV-MAGIC-c；平民起手、藥水 ×2、' + N + ' 場／組；定魄符打斷蓄力、護身符擋重擊；一張 ' + PAPER + ' 兩）');
  const KITS = [['不帶', {}], ['定魄 1＋護身 1', { dingpo: 1, hushen: 1 }], ['定魄 2＋護身 2', { dingpo: 2, hushen: 2 }], ['定魄 3＋護身 3', { dingpo: 3, hushen: 3 }], ['護身 4', { hushen: 4 }], ['定魄 4', { dingpo: 4 }]];
  // 平民＝開局素質、鏽刃；老手＝古窯清理級（刀劍 25、盾 25、閃避 15、輕甲 15，同 line()）
  [['平民', ['bandit', 'bandit']], ['平民', ['corpse_king']], ['老手', ['bandit', 'bandit', 'bandit', 'bandit']], ['老手', ['shaman']]].forEach(([who, ids]) => {
    const cells = KITS.map(([nm, kit]) => {
      const rs = SEEDS.map((sd) => { const { G, K, S } = fresh(sd, 1); if (who === '老手') vet(S); pots(G, K, S, 2); S.hp = G.maxHp(); S.fat = 0; return fuFight(G, K, S, ids, kit); });
      return nm + ' 死 ' + AL.pct(rs.filter((x) => x.r === 'dead').length, N) + '%（用 ' + r1(AL.mean(rs.map((x) => x.used))) + ' 張）';
    });
    console.log('  ' + who + '・' + ids.join('＋') + '：' + cells.join('｜'));
  });
  // 一趟（同上面 16 場的中型核心級怪群）：每場前回滿、每場帶 1 瓶藥；一趟帶 N 張（不補），量用掉幾張、符錢對收入（SPEC-DUN v0.2：小型一輪 149、中型核心 515）
  [[0, 0], [2, 2], [4, 4]].forEach(([dp, hs]) => {
    let win = 0, used = 0;
    SEEDS.forEach((sd) => {
      const { G, K, S } = fresh(sd, 1); let w = 0, left = { dingpo: dp, hushen: hs };
      for (let i = 0; i < TRIP.length; i++) {
        S.hp = G.maxHp(); S.fat = 0; pots(G, K, S, 1); const r = fuFight(G, K, S, TRIP[i], left); used += r.used;
        left = { dingpo: G.countItem('fu_dingpo'), hushen: G.countItem('fu_hushen') }; if (r.r === 'win') w++; else break;
      }
      if (w === TRIP.length) win++;
    });
    const cost = (used / N) * PAPER;
    console.log('  一趟 16 場・帶定魄 ' + dp + '＋護身 ' + hs + '：全過 ' + AL.pct(win, N) + '%・平均用 ' + r1(used / N) + ' 張＝' + r1(cost) + ' 兩（中型核心 515 兩的 ' + r1((cost / 515) * 100) + '%、小型一輪 149 兩的 ' + r1((cost / 149) * 100) + '%）');
  });
  console.log('  歸途符 60 兩（照 SPEC-DUN）：中型核心 515 兩的 11.7%、小型一輪 149 兩的 40.3%；自己畫材料約 41 兩，收購 30（不會變成刷錢的路）');
}
// ---------- 第二區新敵人（SPEC-REGION2 待驗算第 4 項；DEV-REGION2-B）：皮甲、短刃、刀劍 20、藥水 ×2 ----------
function region2() {
  console.log('\n## 第二區新敵人（皮甲、短刃、刀劍 20、藥水 ×2；目標：單隻 70–90%、窮奇嘍囉兩隻 50–70%；' + N + ' 場／組）');
  [['zz_toad'], ['zz_gu'], ['zz_bandit'], ['zz_puppet'], ['zz_bandit', 'zz_bandit']].forEach((ids) => row(ids.join('＋'), many((sd, atb) => {
    const { G, K, S } = fresh(sd, atb); gear(K, S, ['blade_short', 'leather']); S.prof.dao.lv = 20; pots(G, K, S, 2); S.hp = G.maxHp(); S.fat = 0;
    K.startCombat(ids.slice(), { type: 'wild', node: 'zhangze' }); return fight(G, S);
  })));
  console.log('  ── 單隻改用平民起手（開局的裝備與熟練、藥水 ×2；十 2 定案）──');
  [['zz_toad'], ['zz_gu'], ['zz_bandit'], ['zz_puppet']].forEach((ids) => row('平民・' + ids.join('＋'), many((sd, atb) => {
    const { G, K, S } = fresh(sd, atb); pots(G, K, S, 2); S.hp = G.maxHp(); S.fat = 0;
    K.startCombat(ids.slice(), { type: 'wild', node: 'zhangze' }); return fight(G, S);
  })));
}
// DEV-MAGIC-d：禁術的翻盤值（SPEC-MAGIC 第 16 節第 5 項；單跑：node tools/sim_atb.js magicwu）
// 每組照 fight() 的決策器（生命 <45% 喝藥、重擊意圖防禦、否則普攻），另加一個禁術：
//   霧焚＝第一手、活著的敵人 ≥3 時放；斷霧掌＝第一手對首領放；還魂霧＝生命 ≤25% 時先放（比喝藥優先）。開場侵蝕 6（規格 7.2 的手算），一場最多 80 手
function magicWu() {
  const KIT = { 平民: { set: () => {}, gear: [] }, 中等: { set: vet, gear: [['saber', 'blue'], ['mail'], ['helm']] } };
  const wfight = (G, S, MG, wu) => {
    let n = 0, used = 0;
    while (S.combat && !S.dead && n++ < 80) {
      const c = S.combat, fr = S.hp / G.maxHp(), live = c.enemies.filter((e) => e.hp > 0);
      if (wu === 'huanhun' && MG.ready('huanhun')) { MG.castNow('huanhun'); used++; continue; }
      if (fr < 0.45 && G.countItem('pot_hp') > 0) { G.combatAction('potion'); continue; }
      if (wu === 'wufen' && live.length >= 3 && MG.ready('wufen')) { MG.castNow('wufen'); used++; continue; }
      if (wu === 'duanwu' && MG.ready('duanwu')) { const b = live.find((e) => window.SHL_DATA.ENEMIES[e.id].boss); if (b) { c.target = b.idx; MG.castNow('duanwu'); used++; continue; } }
      G.combatAction(live.some((e) => e.intent && e.intent.k === 'heavy') ? 'defend' : 'attack');
    }
    const r = S.dead ? 'dead' : S.combat ? 'open' : 'win'; if (S.scene === 'loot') G.lootDone(); return { r, used };
  };
  console.log('\n## 禁術的翻盤值（DEV-MAGIC-d；藥水 ×2、開場侵蝕 6、' + N + ' 場／組；判準：用了以後死亡率至少降一半）');
  [['平民', ['bandit', 'bandit', 'bandit', 'bandit'], 'wufen', true], ['中等', ['bandit', 'bandit', 'bandit', 'bandit'], 'wufen', true], ['平民', ['shaman'], 'duanwu'], ['中等', ['shaman'], 'duanwu'], ['中等', ['xiao'], 'duanwu'],
    ['平民', ['shaman'], 'huanhun'], ['中等', ['shaman'], 'huanhun'], ['中等', ['xiao'], 'huanhun'], ['中等', ['bandit', 'bandit', 'bandit', 'bandit'], 'huanhun', true]].forEach(([who, ids, wu, amb]) => {
    const cell = (use) => {
      const rs = SEEDS.map((sd) => {
        const { G, K, S } = fresh(sd, 1), MG = window.SHL_MAGIC; KIT[who].set(S); KIT[who].gear.forEach(([b, r]) => { const eq = K.newEq(b, r).eq; S.equip[K.eqBase(eq).slot] = eq; });
        S.corrupt = 6; if (use) MG.learn(wu, 'page'); pots(G, K, S, 2); S.hp = G.maxHp(); S.fat = 0;
        K.startCombat(ids.slice(), { type: 'wild', node: 'qingwu' }, amb ? { ambush: true } : undefined); return wfight(G, S, MG, use ? wu : null);
      });
      return { dead: AL.pct(rs.filter((x) => x.r === 'dead').length, N), win: AL.pct(rs.filter((x) => x.r === 'win').length, N), used: r1(AL.mean(rs.map((x) => x.used))) };
    };
    const a = cell(false), b = cell(true), ok = a.dead === 0 ? '—' : b.dead <= a.dead / 2 ? '✓' : '★沒降一半';
    console.log('  ' + who + '・' + ids.join('＋') + (amb ? '（遇伏）' : '') + '・' + window.SHL_DATA.SPELLS[wu].name + '：不用 死 ' + a.dead + '%／勝 ' + a.win + '%｜用 死 ' + b.dead + '%／勝 ' + b.win + '%（平均用 ' + b.used + ' 次）' + ok);
  });
}
// DEV-MAGIC-e：兩個會唸咒的敵人（SPEC-MAGIC 第 16 節第 8 項；只跑行動條；單跑：node tools/sim_atb.js chant 2000）
// 打法照 fight()（重擊或施術意圖就防禦）；藥水 ×4。改前改後各跑一次比死亡率（判準 ±3 個百分點）
function chant() {
  const KIT = { 平民: { set: () => {}, gear: [] }, 中等: { set: vet, gear: [['saber', 'blue'], ['mail'], ['helm']] }, 精良: { set: (S) => { Object.assign(S.attr, { ti: 16, li: 14, shen: 14 }); [['dao', 50], ['dun', 50], ['shan', 30], ['qing', 30], ['zhong', 30]].forEach(([k, v]) => (S.prof[k].lv = v)); }, gear: [['saber'], ['ironshield'], ['mail'], ['helm']] } };
  console.log('\n## 會唸咒的敵人（DEV-MAGIC-e；藥水 ×4、' + N + ' 場／組）');
  [['平民', 'shaman'], ['中等', 'shaman'], ['中等', 'rooster'], ['精良', 'shaman'], ['精良', 'rooster']].forEach(([who, id]) => {
    const rs = SEEDS.map((sd) => {
      const { G, K, S } = fresh(sd, 1); KIT[who].set(S); KIT[who].gear.forEach(([b, r]) => { const eq = K.newEq(b, r).eq; S.equip[K.eqBase(eq).slot] = eq; });
      pots(G, K, S, 4); S.hp = G.maxHp(); S.fat = 0; const c0 = S.corrupt || 0;
      K.startCombat([id], { type: 'wild', node: 'qingwu' }); const r = fight(G, S); r.cor = (S.corrupt || 0) - c0; return r;
    });
    const a = agg(rs);
    console.log('  ' + who + '・' + window.SHL_DATA.ENEMIES[id].name + '：勝 ' + a.win + '%・死 ' + a.dead + '%・勝場受傷 ' + a.lost + '・藥 ' + a.pot + '・手數 ' + a.hands + '・侵蝕 +' + r1(AL.mean(rs.map((x) => x.cor))));
  });
}
const T0 = Date.now();
console.log('# sim_atb：回合制＝' + BASE + ' 的 game.js；行動條＝目前的 js/');
({ enc, line: () => line(), front, hunt, storm, deg, kill, rob, sweep, magic, magicfu: () => magicFu(MTRIP), magicwu: magicWu, chant, region2, all: () => { enc(); line(); front(); hunt(); storm(); kill(); rob(); deg(); } })[ITEM]();
console.log('\n（' + Math.round((Date.now() - T0) / 1000) + ' 秒）');
