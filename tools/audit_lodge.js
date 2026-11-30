/* 《山海錄》DEV-BAL2：兇名玩家去撿骨師營地借宿（數值抽查 1129 問題 4 的補充策略）
 * 用法：node tools/audit_lodge.js [種子數=200] [天數=120] [輸出 JSON 路徑]
 * audit_agent.js 的兇名策略（xiong＝盡力版）不會去撿骨師營地，所以另寫一支；Player 的動作層照用，不改 audit_agent.js。
 * 策略 xiongLodge（兩天一輪，每兩晚有一晚睡在撿骨師的棚子）：
 *   回灰窯的那天：照盡力版在天星分號賣貨、補火折子 5、柴 10（冬天 16）、乾餅 6，街上待到 19:00 退寒，再到野徑岔口生火露宿。
 *   隔天：岔口、青霧藥林採到 13:30，往西經枯骨獸徑走到撿骨師營地，借宿（6 兩）。
 *   再隔天：從營地往回走，獸徑、藥林、岔口一路採，回灰窯。颶風來襲照盡力版留在城裡；人在營地就續住。
 * 種子清單同 audit_survive.js（tools/audit_lib.js 的 seeds()）。
 */
'use strict';
const A = require('./audit_lib');
const P = require('./audit_agent');
const HERB_SELL = ['herb_zx', 'leaf_qx', 'vine_du', 'blood_moss', 'leech_gland'];
const OTHER_SELL = ['hide', 'hide_fine', 'meat', 'ore_fe', 'ore_cu', 'ore_xs', 'bog_iron', 'dogtag', 'beast_core', 'wood_wet', 'ye_cai'];

class Lodger extends P.Player {
  // 跟盡力版唯一不同的動作層：行囊滿時先丟最不值錢的一格再採（DEV-CRAFT2 之後藥叢會採到野菜、獸徑會撿到皮肉，
  // 6 格很快塞滿；盡力版遇到滿格就收工，收入掉到一天十來兩、最後餓死，量不到睡處的差別）。對照組 xiongCtl 也用這一層
  gatherHere(kinds, untilHour) {
    const G = this.G, pts = this.S.scene === 'wild' ? G.wildPoints(this.S.loc) : [];
    pts.filter((x) => kinds.includes(x.kind) && x.item).forEach((x) => { if (!G._k.canAdd({ k: x.item, n: 2 })) this.freeSlotFor(x.item); });
    return super.gatherHere(kinds, untilHour);
  }
  lodge(node = 'shigu', bid = 'sg_tent') { // DEV-FAVOR-b：audit_surv.js 的 w2Grace 借宿在窯工棚戶（gd12）
    const G = this.G; if (this.S.loc !== node || (this.S.scene !== 'town' && this.S.scene !== 'wild')) return false; // 聚落是野外畫面進建築
    if (!this.enter(bid)) return false;
    const c = G.innCost().lodge; if (this.S.silver < c) { G.setTab(null); return false; }
    this.eat(50);
    const s0 = this.S.silver, t0 = this.S.t; G.service('lodge'); this.tag('spend', 'lodge', s0 - this.S.silver);
    G.setTab(null); this.settle();
    if (this.S.t === t0) return false; // 沒有這項服務（修正前的程式）：沒睡成
    this.rec.nights.lodge = (this.rec.nights.lodge || 0) + 1;
    return true;
  }
  dayXiongLodge() {
    const G = this.G;
    if (this.S.scene === 'wild') this.dayMark();
    if (this.inTown()) { this.settle(); if (this.S.loc === 'huiyao') this.dawnWait(); this.dayMark(); }
    if (this.dead()) return;
    // 人在撿骨師營地（早上醒來）：颶風來襲就續住；否則往回走，一路採到灰窯
    if (this.S.loc === 'shigu') {
      if (this.stormDay()) { for (let i = 0; i < 6 && this.stormDay() && this.hour() < 18 && !this.dead(); i++) this.waitPhase(); if (!this.lodge()) this.makeCampOrWait(); return; }
      if (this.go('kugu')) this.gatherHere(['herb'], 9);
      if (this.go('qingwu')) this.gatherHere(['herb'], 12);
      if (this.go('chakou')) this.gatherHere(['herb'], 14);
      if (this.dead()) return;
      if (!this.go('huiyao')) { if (this.S.scene === 'wild') this.makeCamp({ fire: true }); return; }
      return this.townEveningX();
    }
    if (this.inTown() && this.stormDay()) { this.eat(60); this.buy('market', 'bread', 3, 'bread'); for (let i = 0; i < 8 && this.stormDay() && !this.dead(); i++) this.waitPhase(); return; }
    // 人在岔口（露宿醒來）：採到 13:30，往西走到營地借宿
    if (this.S.scene === 'wild') {
      if (this.S.loc !== 'chakou') this.go('chakou');
      this.gatherHere(['herb'], 11); if (this.go('qingwu')) this.gatherHere(['herb'], 13.5);
      if (this.dead()) return;
      if (!this.o.lodge) { if (this.go('huiyao')) return this.townEveningX(); if (this.S.scene === 'wild') this.makeCamp({ fire: true }); return; } // 對照組：不借宿，照盡力版回鎮
    if (this.go('kugu') && this.go('shigu') && this.lodge()) return;
      if (this.dead()) return;
      if (this.S.scene === 'wild') { this.makeCamp({ fire: true }); return; }
      if (this.inTown() && this.S.loc === 'shigu') { this.makeCampOrWait(); return; }
    }
    if (this.inTown() && this.S.loc === 'huiyao') { this.go('chakou'); if (this.S.scene === 'wild') this.gatherHere(['herb'], 14); if (this.go('huiyao')) this.townEveningX(); }
  }
  makeCampOrWait() { if (this.go('kugu')) this.makeCamp({ fire: true }); }
  // 回灰窯的晚上：賣貨、補貨、街上待到 19:00、到岔口露宿（同盡力版）
  townEveningX() {
    const G = this.G;
    this.sellAll('market', HERB_SELL.concat(OTHER_SELL));
    if (G.countItem('tinder') < 5) this.buy('market', 'tinder', 5 - G.countItem('tinder'), 'tinder');
    const ww = this.season() === 3 ? 16 : 10;
    if (G.countItem('wood') < ww) this.buy('market', 'wood', ww - G.countItem('wood'), 'wood');
    if (G.countItem('bread') < 6) this.buy('market', 'bread', 6 - G.countItem('bread'), 'bread');
    for (let i = 0; i < 4 && this.hour() < 19 && !this.dead(); i++) this.waitPhase();
    this.eat(60);
    if (this.stormDay()) return;
    if (this.go('chakou')) this.makeCamp({ fire: true });
  }
}

module.exports = { Lodger };
if (require.main === module) main();
function main() {
const N = +(process.argv[2] || 200), DAYS = +(process.argv[3] || 120), OUT = process.argv[4];
const t0 = Date.now();
const ALL = {};
['xiongCtl', 'xiongLodge'].forEach((st) => {
  ALL[st] = A.seeds(N).map((sd) => {
    const p = new Lodger(sd, { xiong: true, lodge: st === 'xiongLodge' });
    p.dayXiongCare = p.dayXiongLodge; // run() 的 'xiong' 走這支
    const r = p.run('xiong', DAYS); delete r.events; return r;
  });
});
if (OUT) require('fs').writeFileSync(OUT, JSON.stringify(ALL));
console.log('# 兇名：對照組（不借宿）與撿骨師營地借宿（' + N + ' 種子 × ' + DAYS + ' 天）\n');
console.log('| 策略 | 30 天 | 60 天 | 90 天 | ' + DAYS + ' 天 | 死亡日 p10／中位／p90 | 死因 | 借宿／有火露宿／沒火露宿（每局平均夜） | 最低生命中位 | 寒意 ≥30 的天數 | 腳本例外 |');
console.log('| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |');
Object.keys(ALL).forEach((st) => report(st, ALL[st]));
console.log('\n（耗時 ' + Math.round((Date.now() - t0) / 1000) + ' 秒）');
}
function report(st, R) {
  const alive = (d) => R.filter((r) => !r.dead || r.deathDay > d).length;
  const dd = R.filter((r) => r.dead).map((r) => r.deathDay);
  const cause = {}; R.filter((r) => r.dead).forEach((r) => { const c = P.causeGroup(r.cause); cause[c] = (cause[c] || 0) + 1; });
  const avg = (f) => Math.round(A.mean(R.map(f)) * 10) / 10;
  console.log('| ' + st + ' | ' + [30, 60, 90, DAYS].map((d) => A.pct(alive(d), N) + '%').join(' | ') + ' | ' + (dd.length ? A.quant(dd, 0.1) + '／' + A.quant(dd, 0.5) + '／' + A.quant(dd, 0.9) : '—') + ' | '
    + (Object.keys(cause).map((c) => c + ' ' + A.pct(cause[c], N) + '%').join('、') || '無') + ' | ' + avg((r) => r.nights.lodge || 0) + '／' + avg((r) => r.nights.campFire) + '／' + avg((r) => r.nights.campNoFire)
    + ' | ' + A.quant(R.map((r) => r.minHp), 0.5) + ' | ' + avg((r) => r.coldDays) + ' | ' + R.filter((r) => r.error).length + ' |');
}
