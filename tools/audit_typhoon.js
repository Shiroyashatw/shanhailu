/* 《山海錄》數值抽查 1129：問題 5（颶風）
 * 用法：node tools/audit_typhoon.js [種子數=200]
 * 取固定種子清單裡「第一年有颶風」的種子。每個種子先用「住鎮」策略正常過到颶風前兆日的早上 08:00，再分四種做法各跑到來襲結束後 3 天：
 *   A 沒準備・在野外：前兆日照常往外走到枯骨獸徑，當晚就地生火露宿（帶 10 根柴、2 個火折子），之後照「露宿派」過日子
 *   B 有準備：前兆日起留在灰窯鎮（存 3 個乾餅、住客棧），來襲過了才出門
 *   C 躲遮蔽：前兆日帶 16 根柴走到赤石廢礦（礦坑口＝天然遮蔽），在那裡露宿到來襲結束
 *   D 照常（住鎮）：不看前兆，前兆日照常出門、傍晚回鎮；來襲那天出不了城就待著
 * 另量：颶風過後的斷路，各野外地點回灰窯要多走幾小時、有沒有地點被困住。
 */
'use strict';
const A = require('./audit_lib');
const P = require('./audit_agent');
const N = +(process.argv[2] || 200);
const f1 = (x) => (x === null || x === undefined || !isFinite(x) ? '—' : Math.round(x * 10) / 10);
const W0 = A.load();
const list = A.seeds(N).map((sd) => ({ sd, e: W0.SHL_TIME.yearSchedule(sd, 0).find((x) => x.kind === 'typhoon') })).filter((x) => x.e);
const rows = { A: [], B: [], C: [], D: [] };
list.forEach(({ sd, e }) => {
  const omenDay = e.omenStart + 1, endDay = e.strikeEnd + 1 + 3; // 天候日 w ＝ 第 w+1 日 05:00 起
  ['A', 'B', 'C', 'D'].forEach((k) => {
    const p = new P.Player(sd, { prepTyphoon: k === 'B' });
    p.run('town', Math.max(1, omenDay - 3));
    for (let g = 0; g < 10 && !p.dead() && p.day() < omenDay; g++) p.dayTown(); // 一天一天推到前兆日的早上
    if (p.dead() || p.day() !== omenDay) { rows[k].push({ sd, pre: true }); return; }
    p.rec.maxCold = p.S.cold || 0; p.rec.minHp = p.S.hp; p.rec.fights = 0;
    const t0 = p.S.t, strikeT = e.strikeStart * 1440 + 300, endT = (endDay - 1) * 1440 + 480;
    let wildH = 0, stuckH = 0, lastLoc = null;
    const step = (fn) => { const a = p.S.t; fn(); const b = p.S.t; const inWild = p.S.scene !== 'town'; if (inWild) wildH += (b - a) / 60; if (inWild && b > strikeT && a < (e.strikeEnd + 1) * 1440 + 300) stuckH += (Math.min(b, (e.strikeEnd + 1) * 1440 + 300) - Math.max(a, strikeT)) / 60; };
    const G = p.G;
    if (k === 'A') {
      p.townMorning(true); G.countItem('tinder') < 2 && p.buy('market', 'tinder', 2, 'tinder'); p.buy('market', 'wood', 10 - G.countItem('wood'), 'wood');
      step(() => { ['chakou', 'qingwu', 'kugu'].forEach((n) => { if (!p.dead() && p.hour() < 16 && p.go(n)) p.gatherHere(['herb', 'track'], 17); }); if (!p.dead() && p.S.scene === 'wild') p.makeCamp({ fire: true }); });
      for (let g = 0; g < 20 && !p.dead() && p.S.t < endT; g++) step(() => p.dayWild());
    } else if (k === 'C') {
      p.townMorning(true); G.countItem('tinder') < 3 && p.buy('market', 'tinder', 3, 'tinder'); p.buy('market', 'wood', 20 - G.countItem('wood'), 'wood'); p.buy('market', 'bread', 4, 'bread');
      step(() => { if (p.go('chishi')) { p.gatherHere(['herb'], 17); p.makeCamp({ fire: true }); } });
      for (let g = 0; g < 20 && !p.dead() && p.S.t < (e.strikeEnd + 1) * 1440 + 360; g++) step(() => { p.dayMark(); p.eat(50); if (p.S.scene === 'wild') { if (p.S.loc !== 'chishi') p.go('chishi'); for (let i = 0; i < 3 && p.hour() < 18 && p.hour() >= 6 && !p.dead(); i++) p.waitPhase(); p.makeCamp({ fire: true }); } else p.dayTown(); });
      for (let g = 0; g < 20 && !p.dead() && p.S.t < endT; g++) step(() => (p.S.scene === 'wild' ? p.dayWild() : p.dayTown()));
    } else {
      for (let g = 0; g < 20 && !p.dead() && p.S.t < endT; g++) step(() => p.dayTown());
    }
    const S = p.S;
    rows[k].push({ sd, dead: !!S.dead, cause: S.dead ? S.dead.cause : null, deathDay: S.dead ? S.dead.days : null, maxCold: p.rec.maxCold, minHp: p.rec.minHp, wildH, stuckH, fights: p.rec.fights, blocked: p.rec.fireBlocked, strikeLen: e.strikeEnd - e.strikeStart + 1, phaseDeath: S.dead ? (S.dead.days - 1 <= e.strikeEnd ? (S.dead.days - 1 < e.strikeStart ? '前兆' : '來襲') : '過後') : null });
  });
});
const NM = { A: 'A 沒準備・前兆夜在野外露宿', B: 'B 有準備（前兆起留在鎮上、存糧）', C: 'C 躲到天然遮蔽（赤石廢礦礦坑口）', D: 'D 照常住鎮（不看前兆）' };
console.log('# 颶風（' + list.length + ' 個第一年有颶風的種子；種子清單前 ' + N + ' 個）\n');
console.log('| 做法 | 樣本 | 死亡率 | 死在前兆／來襲／過後 | 死因 | 最高寒意 中位 | 最低生命 中位 | 來襲期間人在野外（小時，平均） |');
console.log('| --- | --- | --- | --- | --- | --- | --- | --- |');
Object.keys(rows).forEach((k) => {
  const R = rows[k].filter((r) => !r.pre), d = R.filter((r) => r.dead);
  const cz = {}; d.forEach((r) => { const c = P.causeGroup(r.cause); cz[c] = (cz[c] || 0) + 1; });
  const ph = ['前兆', '來襲', '過後'].map((x) => d.filter((r) => r.phaseDeath === x).length).join('／');
  console.log('| ' + NM[k] + ' | ' + R.length + ' | ' + A.pct(d.length, R.length) + '% | ' + ph + ' | ' + (Object.entries(cz).map(([a, b]) => a + ' ' + b).join('、') || '—') + ' | ' + A.quant(R.map((r) => r.maxCold), 0.5) + ' | ' + A.quant(R.map((r) => r.minHp), 0.5) + ' | ' + f1(A.mean(R.map((r) => r.stuckH))) + ' |');
});
// 來襲 1 日與 2 日分開
console.log('\n| 做法 | 來襲 1 日：死亡率 | 來襲 2 日：死亡率 |'); console.log('| --- | --- | --- |');
Object.keys(rows).forEach((k) => { const R = rows[k].filter((r) => !r.pre); const s = (n) => { const x = R.filter((r) => r.strikeLen === n); return A.pct(x.filter((r) => r.dead).length, x.length) + '%（' + x.length + '）'; }; console.log('| ' + NM[k] + ' | ' + s(1) + ' | ' + s(2) + ' |'); });

// ---------- 斷路：過後第 1 日，各野外地點回灰窯（含繞路）幾小時 ----------
const { G } = A.fresh(list[0] ? list[0].sd : 1129); const S = G.state, D = window.SHL_DATA;
// DEV-NODE：只算原本的 15 個地點（新地點都是這些地點旁邊的小點；被拆開的野徑照原本一條擋，見 game.js edgeOpenFn）
const nodes = ['chakou', 'qingwu', 'kugu', 'chishi', 'fuzhao', 'shigu'];
console.log('\n## 過後的斷路：每條可能被擋的野徑，被擋時各地點回灰窯的時數（白天、晴、輕裝）\n');
console.log('| 被擋的路 | ' + nodes.map((n) => D.NODES[n].name).join(' | ') + ' |'); console.log('| --- |' + nodes.map(() => ' --- |').join(''));
const base = {}; S.t = 20 * 1440 + 600; G._debug.forceWeather('clear'); G._debug.forceWind(0); G._debug.forceWxEvent(null);
nodes.forEach((n) => { S.loc = n; base[n] = G.walkHours(G.route(n, 'huiyao')); });
console.log('| （沒擋） | ' + nodes.map((n) => base[n]).join(' | ') + ' |');
D.WX.BLOCK_EDGES.forEach((pair) => {
  const key = pair.slice().sort().join('-');
  const cells = nodes.map((n) => { S.loc = n; const ed = G.route(n, 'huiyao').length ? null : null; return null; });
  // 用 edgeOpen 的同一規則：把這條邊從圖上拿掉再找路
  const E0 = D.EDGES.slice(); const idx = D.EDGES.findIndex((e) => [e.a, e.b].sort().join('-') === key); const rm = D.EDGES.splice(idx, 1);
  const out = nodes.map((n) => { S.loc = n; const r = G.route(n, 'huiyao'); const h = r.length ? G.walkHours(r) : Infinity; return isFinite(h) ? h + (h > base[n] ? '（+' + (h - base[n]) + '）' : '') : '困住'; });
  D.EDGES.splice(idx, 0, rm[0]);
  console.log('| ' + D.NODES[pair[0]].name + '—' + D.NODES[pair[1]].name + ' | ' + out.join(' | ') + ' |');
});
console.log('\n（來襲期間所有野徑都不能走：人在野外的地點一律困到來襲結束；官道可走但 ×0.7 腳程、遇險 ×1.6。）');
