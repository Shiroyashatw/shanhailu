#!/usr/bin/env node
/* 《山海錄》DEV-ATB-1 行動條驗算（SPEC-ATB 重啟對照 R.4）
 * 用法：node tools/sim_atb.js [項目=all] [每組場數=400]
 *   項目：enc 一般遭遇｜line 守線三波｜front 前線三波（K2）｜hunt 狩獵四種開場｜storm 強攻匪窩（遇伏）｜deg 退化檢查｜all
 *   環境變數 ATB=0 只跑回合制、ATB=1 只跑行動條；沒給兩邊都跑（同一批種子，tools/audit_lib.js 的 seeds()）。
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
function fresh(seed, atb, tweak) {
  global.window = {}; global.location = { search: '' };
  const files = AL.FILES.slice(); files.splice(files.indexOf('route_data.js') + 1, 0, 'mil_data.js');
  files.forEach((f) => {
    const p = f === 'game.js' && !atb ? oldGame() : path.join(JS, f);
    delete require.cache[require.resolve(p)]; require(p);
    if (f === 'atb.js' && tweak) tweak(global.window.SHL_DATA.ATB);
  });
  const W = global.window, G = W.SHL, e = console.error; console.error = () => {};
  G.init({ seed, fresh: true, origin: 'drifter' }); console.error = e;
  G._debug.calmWx(true); G._debug.forceWeather('clear');
  if (atb && tweak && tweak.full) G.Time.on('combat.start', (e) => e.enemies.forEach((en) => (en.b = 100))); // 退化檢查：敵人也從 100 起（同刻你先），才等於「你先、敵人接著」的一輪
  return { G, K: G._k, S: G.state, D: W.SHL_DATA };
}
function pots(G, K, S, n) { S.pack = S.pack.map((x) => (x && x.k === 'pot_hp' ? null : x)); if (n) K.addItem({ k: 'pot_hp', n }); }
function gear(K, S, list) { list.forEach((b) => { const eq = K.newEq(b).eq; S.equip[K.eqBase(eq).slot] = eq; }); }
// 一場：回傳 { r: win|dead|open, lost: 扣掉的生命, pot: 喝了幾瓶, hands }
function fight(G, S) {
  const hp0 = S.hp, p0 = G.countItem('pot_hp'); let n = 0;
  while (S.combat && !S.dead && n++ < 80) {
    const c = S.combat, fr = S.hp / G.maxHp(), pot = G.countItem('pot_hp') > 0;
    if (fr < 0.45 && pot) { G.combatAction('potion'); continue; }
    const heavy = c.enemies.some((e) => e.hp > 0 && e.intent && e.intent.k === 'heavy');
    G.combatAction(heavy ? 'defend' : 'attack');
  }
  const r = S.dead ? 'dead' : S.combat ? 'open' : 'win';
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
function waves(name, kit, wl, potN, tweak) {
  const per = {};
  SIDES.forEach((atb) => {
    let all = 0; const die = [0, 0, 0];
    SEEDS.forEach((sd) => {
      const { G, K, S } = fresh(sd, atb, tweak); gear(K, S, kit); if (potN !== null) pots(G, K, S, potN);
      let w = 0;
      for (; w < wl.length; w++) { S.hp = G.maxHp(); S.fat = 0; K.startCombat(wl[w].slice(), { type: 'event', node: 'huiyao', then: 'huiyao', noRetreat: true }); if (fight(G, S).r !== 'win') break; }
      if (w === wl.length) all++; else die[w]++;
    });
    per[atb] = { all: AL.pct(all, N), die: die.map((x) => AL.pct(x, N)) };
  });
  const s = SIDES.map((k) => (k ? '行動條 ' : '回合制 ') + '全過 ' + per[k].all + '%（倒在第 1／2／3 波 ' + per[k].die.join('／') + '%）').join('｜');
  const d = per[0] && per[1] ? '｜Δ ' + r1(per[1].all - per[0].all) + ' 點' + (Math.abs(per[1].all - per[0].all) > 10 ? ' ★差太多' : '') : '';
  console.log('  ' + name + '：' + s + d);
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
  console.log('\n## 前線三波 K2（制式裝備、金創藥水 ×' + F.potions + '；' + F.wave.map((x) => x.join('＋')).join('／') + '；' + N + ' 局；判準平民 20–40%）');
  waves('平民', F.gear, F.wave, F.potions);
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
const T0 = Date.now();
console.log('# sim_atb：回合制＝' + BASE + ' 的 game.js；行動條＝目前的 js/');
({ enc, line: () => line(), front, hunt, storm, deg, all: () => { enc(); line(); front(); hunt(); storm(); deg(); } })[ITEM]();
console.log('\n（' + Math.round((Date.now() - T0) / 1000) + ' 秒）');
