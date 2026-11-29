/* 《山海錄》數值抽查 1129：問題 1、4、5、7、8 的生存模擬
 * 用法：node tools/audit_survive.js [策略=town,wild,naive,xiong,xiongNaive] [種子數=200] [天數=120] [輸出 JSON 路徑]
 *   例：node tools/audit_survive.js town,wild,naive 200 120 /tmp/surv.json
 * 種子清單固定（tools/audit_lib.js 的 seeds()）；策略見 tools/audit_agent.js 檔頭。
 * 印出 Markdown 表格（存活率、死因、第一次死亡的日數、銀兩曲線、花費、扒手與通緝、侵蝕）。
 */
'use strict';
const A = require('./audit_lib');
const P = require('./audit_agent');
const strategies = (process.argv[2] || 'town,wild,naive,xiong,xiongNaive').split(',');
const N = +(process.argv[3] || 200), DAYS = +(process.argv[4] || 120), OUT = process.argv[5];
const extra = process.argv[6] ? JSON.parse(process.argv[6]) : {};
const SEEDS = A.seeds(N);
const res = {};
const t0 = Date.now();
strategies.forEach((st) => {
  res[st] = SEEDS.map((sd) => {
    const p = new P.Player(sd, Object.assign({ xiong: st.indexOf('xiong') === 0 }, extra));
    const r = p.run(st, DAYS);
    // 這個種子的颶風、寒流排程（同一份純函式）
    const TM = p.TM; const sch = [0, 1].map((y) => TM.yearSchedule(sd, y)).flat().filter((e) => e.strikeStart < DAYS);
    r.typhoons = sch.filter((e) => e.kind === 'typhoon').map((e) => [e.omenStart, e.strikeStart, e.strikeEnd]);
    r.colds = sch.filter((e) => e.kind === 'cold').map((e) => [e.omenStart, e.strikeStart, e.strikeEnd]);
    delete r.events; return r;
  });
  console.error(st + ' done ' + ((Date.now() - t0) / 1000).toFixed(1) + 's');
});
if (OUT) require('fs').writeFileSync(OUT, JSON.stringify(res));

const f1 = (x) => (x === null || x === undefined ? '—' : Math.round(x * 10) / 10);
console.log('# 生存模擬（' + N + ' 種子 × ' + DAYS + ' 天）\n');
console.log('| 策略 | 存活到第 30 天 | 60 天 | 90 天 | ' + DAYS + ' 天 | 死亡日 p10／中位／p90 | 冬季（91–120）死亡佔死亡 |');
console.log('| --- | --- | --- | --- | --- | --- | --- |');
strategies.forEach((st) => {
  const R = res[st], alive = (d) => R.filter((r) => !r.dead || r.deathDay > d).length;
  const dd = R.filter((r) => r.dead).map((r) => r.deathDay);
  const win = R.filter((r) => r.dead && r.deathDay >= 91).length;
  console.log('| ' + st + ' | ' + A.pct(alive(30), N) + '% | ' + A.pct(alive(60), N) + '% | ' + A.pct(alive(90), N) + '% | ' + A.pct(alive(DAYS), N) + '% | ' + (dd.length ? A.quant(dd, 0.1) + '／' + A.quant(dd, 0.5) + '／' + A.quant(dd, 0.9) : '—') + ' | ' + (dd.length ? A.pct(win, dd.length) + '%' : '—') + ' |');
});
console.log('\n## 死因分布（佔全部種子）\n');
const groups = {};
strategies.forEach((st) => res[st].forEach((r) => { if (r.dead) groups[P.causeGroup(r.cause)] = 1; }));
const G = Object.keys(groups);
console.log('| 策略 | ' + G.join(' | ') + ' |'); console.log('| --- |' + G.map(() => ' --- |').join(''));
strategies.forEach((st) => { const R = res[st]; console.log('| ' + st + ' | ' + G.map((g) => { const n = R.filter((r) => r.dead && P.causeGroup(r.cause) === g).length; return n ? n + '（' + A.pct(n, N) + '%）' : '0'; }).join(' | ') + ' |'); });
console.log('\n## 死在什麼天象裡（死亡當下的連日天象；佔死亡數）\n');
const EV = {};
strategies.forEach((st) => res[st].forEach((r) => { if (r.dead) EV[r.deathEv || '無'] = 1; }));
const E = Object.keys(EV);
console.log('| 策略 | ' + E.join(' | ') + ' |'); console.log('| --- |' + E.map(() => ' --- |').join(''));
strategies.forEach((st) => { const R = res[st].filter((r) => r.dead); console.log('| ' + st + ' | ' + E.map((e) => R.filter((r) => (r.deathEv || '無') === e).length).join(' | ') + ' |'); });
console.log('\n## 銀兩曲線（活著的種子；p10／中位／p90）\n');
const DS = [1, 10, 20, 30, 45, 60, 90, 120].filter((d) => d <= DAYS);
console.log('| 策略 | ' + DS.map((d) => '第 ' + d + ' 天').join(' | ') + ' |'); console.log('| --- |' + DS.map(() => ' --- |').join(''));
strategies.forEach((st) => {
  const R = res[st];
  console.log('| ' + st + ' | ' + DS.map((d) => { const v = R.filter((r) => r.silverByDay.length >= d).map((r) => r.silverByDay[d - 1]); return v.length ? A.quant(v, 0.1) + '／' + A.quant(v, 0.5) + '／' + A.quant(v, 0.9) : '—'; }).join(' | ') + ' |');
});
console.log('\n## 前 30 天的花費與收入（活過 30 天的種子平均，兩）\n');
const keys = {};
strategies.forEach((st) => res[st].forEach((r) => { if (r.spend30) Object.keys(r.spend30).forEach((k) => (keys['花:' + k] = 1)); if (r.income30) Object.keys(r.income30).forEach((k) => (keys['收:' + (k.indexOf('sell_') === 0 ? 'sell' : k)] = 1)); }));
const K = Object.keys(keys).sort();
console.log('| 策略 | ' + K.join(' | ') + ' |'); console.log('| --- |' + K.map(() => ' --- |').join(''));
strategies.forEach((st) => {
  const R = res[st].filter((r) => r.spend30);
  console.log('| ' + st + ' | ' + K.map((k) => { const [t, n] = k.split(':'); return f1(A.mean(R.map((r) => { const o = t === '花' ? r.spend30 : r.income30; return n === 'sell' ? Object.keys(o).filter((x) => x.indexOf('sell_') === 0).reduce((a, x) => a + o[x], 0) : o[n] || 0; }))); }).join(' | ') + ' |');
});
console.log('\n## 夜裡睡哪、柴與火、寒意（每個種子平均）\n');
console.log('| 策略 | 客棧夜 | 有火露宿 | 沒火露宿 | 睡街上 | 住不起 | 用掉的柴 | 生不起火（天候擋） | 寒意 ≥90 的天數 | 最高寒意 100 的種子 | 丟東西騰格 |');
console.log('| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |');
strategies.forEach((st) => {
  const R = res[st], m = (f) => f1(A.mean(R.map(f)));
  console.log('| ' + st + ' | ' + m((r) => r.nights.inn) + ' | ' + m((r) => r.nights.campFire) + ' | ' + m((r) => r.nights.campNoFire) + ' | ' + m((r) => r.nights.street) + ' | ' + m((r) => r.broke) + ' | ' + m((r) => r.woodUsed) + ' | ' + m((r) => r.fireBlocked) + ' | ' + m((r) => (r.c90 || []).length) + ' | ' + A.pct(R.filter((r) => r.maxCold >= 100).length, N) + '% | ' + m((r) => r.dropped || 0) + ' |');
});
console.log('\n## 善惡與通緝（問題 7；每個種子）\n');
console.log('| 策略 | 被扒的種子 | 平均被扒次數 | 平均被扒銀兩 | 通緝值 > 0 的種子 | 盤查／城門事件 | 進了牢或前線 | 善惡最低 |');
console.log('| --- | --- | --- | --- | --- | --- | --- | --- |');
strategies.forEach((st) => {
  const R = res[st];
  console.log('| ' + st + ' | ' + A.pct(R.filter((r) => r.law.pick > 0).length, N) + '% | ' + f1(A.mean(R.map((r) => r.law.pick))) + ' | ' + f1(A.mean(R.map((r) => r.law.pickN))) + ' | ' + R.filter((r) => r.law.maxW > 0).length + ' | ' + R.reduce((a, r) => a + r.law.checks, 0) + ' | ' + R.filter((r) => r.lawScene).length + ' | ' + Math.min(...R.map((r) => r.law.karmaMin)) + ' |');
});
console.log('\n## 颶風（問題 5）\n');
console.log('| 策略 | 有颶風來襲的種子 | 其中死於颶風來襲或過後 | 死於颶風來襲／過後佔死亡 |');
console.log('| --- | --- | --- | --- |');
strategies.forEach((st) => {
  const R = res[st], has = R.filter((r) => r.typhoons.length && (!r.dead || r.deathDay >= r.typhoons[0][1] + 1));
  const ty = R.filter((r) => r.dead && /typhoon:(strike|after)/.test(r.deathEv || ''));
  console.log('| ' + st + ' | ' + has.length + ' | ' + ty.length + '（' + A.pct(ty.length, has.length) + '%）| ' + A.pct(ty.length, R.filter((r) => r.dead).length) + '% |');
});
console.log('\n## 其他\n');
console.log('| 策略 | 戰鬥次數 | 撤退 | 最低生命 中位 | 侵蝕最高 中位／最大 | 買得起行腳藥爐（銀 ≥65）的日子 中位 | 從沒買得起 |');
console.log('| --- | --- | --- | --- | --- | --- | --- |');
strategies.forEach((st) => {
  const R = res[st], sd = R.filter((r) => r.stoveDay).map((r) => r.stoveDay);
  console.log('| ' + st + ' | ' + f1(A.mean(R.map((r) => r.fights))) + ' | ' + f1(A.mean(R.map((r) => r.retreats))) + ' | ' + A.quant(R.map((r) => r.minHp), 0.5) + ' | ' + A.quant(R.map((r) => r.maxCorrupt || 0), 0.5) + '／' + Math.max(...R.map((r) => r.maxCorrupt || 0)) + ' | ' + (sd.length ? A.quant(sd, 0.5) : '—') + ' | ' + (N - sd.length) + ' |');
});
const errs = strategies.map((st) => res[st].filter((r) => r.error).length);
console.log('\n（腳本例外：' + strategies.map((st, i) => st + ' ' + errs[i]).join('、') + '；耗時 ' + ((Date.now() - t0) / 1000).toFixed(0) + ' 秒）');
