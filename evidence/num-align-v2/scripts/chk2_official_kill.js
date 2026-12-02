#!/usr/bin/env node
/* 小檢查②：官方擊殺走不走 kill_innocent。用真的遊戲碼（載入清單＝tools/sim_npc.js 的 FILES，含 law.js、npc.js、npcb2.js），
 * 走真的戰鬥結算：_debug.startCombat → _k.cb.kill（game.js killEnemy）→ _k.cb.end('win')（game.js endCombat → 各模組 combatEnd）。
 * 路徑 A：盤查／拒捕打 E.patrol（law:'guard'）→ law.js killed()。
 * 路徑 B：夜裡殺具名守衛（灰窯里正 seat_hy_lizheng，faction dawn → npc_guard）→ npcb2.js combatEnd → killDone。
 * 量：K 變化、本次記下的善惡事件（karma.log）、通緝罪名（law.wanted 各轄區 charges）、屠殺計數 law.kills。種子 0..199。 */
'use strict';
const path = require('path'), fs = require('fs');
const JS = path.join(__dirname, '../../../js');
const FILES = ['data.js', 'law_data.js', 'route_data.js', 'world_data.js', 'world.js', 'lore.js', 'time.js', 'craft_data.js', 'craft_cook.js', 'craft_forge.js', 'craft.js', 'sick_data.js', 'sites_data.js', 'sites.js', 'season_data.js', 'season.js', 'npc_names.js', 'npc_data.js', 'npcb_data.js', 'child_data.js', 'atb.js', 'game.js', 'law.js', 'sick.js', 'route.js', 'npc.js', 'npcb.js', 'child.js', 'npcb2.js'];
function fresh(seed) {
  global.window = {}; global.location = { search: '' };
  FILES.forEach((f) => { const p = path.join(JS, f); delete require.cache[require.resolve(p)]; require(p); });
  const W = global.window, G = W.SHL, e = console.error; console.error = () => {}; G.init({ seed, fresh: true, origin: 'drifter' }); console.error = e;
  return { W, G, K: G._k, S: G.state };
}
const snap = (S) => ({ k: S.karma.k, log: S.karma.log.length, kills: S.law.kills.length, w: wsum(S) });
const wsum = (S) => Object.entries(S.wanted || {}).map(([j, w]) => j + ':W' + w.w + '[' + w.charges.map((c) => c.id).join('+') + ']').join(' ');
function diff(S, a) { return { dK: +(S.karma.k - a.k).toFixed(2), deeds: S.karma.log.slice(a.log).map((x) => x.id + '(' + x.dk + (x.seen ? ',seen' : '') + ')').join(' '), killsAdded: S.law.kills.length - a.kills }; }
const rows = ['seed,path,enemy,dK,deeds,massacre_kills_added,wanted_after'];
const agg = {};
for (let seed = 0; seed < 200; seed++) {
  // A：E.patrol
  { const { G, K, S } = fresh(seed); const a = snap(S);
    G._debug.startCombat(['patrol'], { type: 'law', kind: 'resist', jur: 'wang', node: S.loc });
    K.cb.kill(S.combat.enemies[0]); const d = diff(S, a);
    rows.push([seed, 'A', 'patrol', d.dK, d.deeds, d.killsAdded, wsum(S)].join(','));
    const key = 'A|' + d.dK + '|' + d.deeds.replace(/\(.*?\)/g, '') + '|kills+' + d.killsAdded + '|' + wsum(S); agg[key] = (agg[key] || 0) + 1; }
  // B：夜殺灰窯里正
  { const { W, G, K, S } = fresh(seed); W.SHL_NPC.ensure && W.SHL_NPC.ensure();
    const P = S.world.people || {}, p = Object.values(P).find((x) => x.seat === 'seat_hy_lizheng' && ['on', 'acting', 'res'].includes(x.status));
    if (!p) { rows.push([seed, 'B', 'npc_guard', '', 'NO_HOLDER', '', ''].join(',')); agg['B|no holder'] = (agg['B|no holder'] || 0) + 1; continue; }
    const a = snap(S);
    G._debug.startCombat(['npc_guard'], { type: 'event', ext: 'npcb2', pid: p.pid, bid: 'hy_board', node: S.loc });
    const lawField = S.combat.enemies[0] && W.SHL_DATA.ENEMIES.npc_guard.law;
    K.cb.kill(S.combat.enemies[0]); K.cb.end('win'); const d = diff(S, a);
    rows.push([seed, 'B', 'npc_guard(law=' + lawField + ')', d.dK, d.deeds, d.killsAdded, wsum(S)].join(','));
    const key = 'B|' + d.dK + '|' + d.deeds.replace(/\(.*?\)/g, '') + '|kills+' + d.killsAdded + '|' + wsum(S); agg[key] = (agg[key] || 0) + 1; }
}
fs.writeFileSync(path.join(__dirname, '../csv/CHK2-official-kill.csv'), rows.join('\n') + '\n');
console.log(JSON.stringify(agg, null, 1));
console.log(rows.slice(1, 5).join('\n'));
