/* 《山海錄》數值抽查 1129：問題 2（柴火負擔）與問題 3（最冷的組合）
 * 用法：node tools/audit_cold.js [種子數=200]
 * 第 1、2 部分是「固定條件」量測：用 _debug.forceWeather／forceWind／forceWxEvent 固定天候（測試用強制、不存檔），
 *   把時鐘撥到冬季（直接改 S.t，只用來決定季節與時段；不影響寒意公式），再用遊戲本身的 passTime 一小時一小時推進。
 * 第 3 部分用 200 個種子的真實天候（純函式 weatherAt／windAt／wxEventAt）統計「一晚要幾根柴」的分布。
 */
'use strict';
const A = require('./audit_lib');
const NSEED = +(process.argv[2] || 200);
const f1 = (x) => (x === null || x === undefined || !isFinite(x) ? '—' : Math.round(x * 10) / 10);

function setup(o) {
  const { G } = A.fresh(1129); const S = G.state, D = window.SHL_DATA;
  // 到枯骨獸徑（高處、空曠）或野徑岔口；冬季第 10 天（第 100 日）
  S.loc = o.loc || 'kugu'; S.scene = 'wild'; S.ground = { node: S.loc, items: [] };
  S.t = (o.day - 1) * 1440 + o.hour * 60;
  G._debug.forceWeather(o.wx); G._debug.forceWind(o.wind, 'N'); G._debug.forceWxEvent(o.ev === undefined ? null : o.ev);
  S.cold = o.cold || 0; S.hp = o.hp || G.maxHp(); S.food = 80; S.fat = 10;
  if (o.coat) { const eq = G._debug.newEq('straw').eq; S.equip.head = eq; }
  if (o.tarp) S.tarpAt = S.loc;
  return { G, S, D };
}
// 一小時一小時推進；keepFed：每小時補到飽食 80、疲累壓在 30（只量寒意）；回傳軌跡
function trace(o, hours) {
  const { G, S } = setup(o); const out = [];
  let first30 = null, first60 = null, first90 = null, first100 = null;
  for (let h = 0; h < hours && !S.dead; h++) {
    if (o.keepFed) { S.food = 80; S.fat = Math.min(S.fat, 30); }
    if (o.fire) { S.fire = true; S.fireUntil = S.t + 600; }
    if (o.soupEvery && h > 0 && h % o.soupEvery === 0) S.cold = Math.max(0, S.cold - 25);
    const c0 = S.cold;
    G._debug.passTime(1, { exposure: o.fire ? 'camp' : 'outdoor', fat: o.fat });
    out.push({ h: h + 1, cold: S.cold, hp: S.hp, d: S.cold - c0 });
    if (first30 === null && S.cold >= 30) first30 = h + 1;
    if (first60 === null && S.cold >= 60) first60 = h + 1;
    if (first90 === null && S.cold >= 90) first90 = h + 1;
    if (first100 === null && S.cold >= 100) first100 = h + 1;
  }
  return { out, dead: !!S.dead, deadAt: S.dead ? out.length : null, cause: S.dead ? S.dead.cause : null, first30, first60, first90, first100 };
}

// ---------- 第 1 部分：每小時寒意（各組合，冬季黑夜 22:00 起的第一小時；枯骨獸徑＝高處） ----------
console.log('# 問題 3：最冷的組合\n');
console.log('## 3-1 冬季黑夜一小時加多少寒意（實測 passTime 1 小時，無禦寒裝備）\n');
console.log('| 地點 | 天況 | 風 | 寒流 | 每小時 |'); console.log('| --- | --- | --- | --- | --- |');
const combos = [['chakou', 'clear', 0, null], ['chakou', 'snow', 1, null], ['chakou', 'blizzard', 2, null], ['chakou', 'blizzard', 3, null], ['chakou', 'blizzard', 3, 'cold'], ['kugu', 'blizzard', 3, 'cold'], ['chakou', 'downpour', 3, null]];
combos.forEach(([loc, wx, w, ev]) => {
  const r = trace({ loc, day: 100, hour: 22, wx, wind: w, ev: ev ? { kind: ev, phase: 'strike' } : null, keepFed: true }, 1);
  console.log('| ' + (loc === 'kugu' ? '枯骨獸徑（高處）' : '野徑岔口') + ' | ' + wx + ' | ' + w + ' | ' + (ev ? '來襲' : '—') + ' | ' + r.out[0].d + ' |');
});

// ---------- 第 2 部分：從第一個警示到凍死（寒意 0、滿血、冬季 20:00 起；大雪＋狂風＋寒流；天況固定不變） ----------
console.log('\n## 3-2 大雪＋狂風＋寒流，冬季 20:00 從寒意 0、滿血出發（天況一直固定），到凍死幾小時\n');
console.log('| 條件 | 地點 | 到發冷(30) | 到寒顫(60) | 到凍僵(90) | 到凍斃(100) | 死亡 | 第一個警示→死亡 | 死因 |');
console.log('| --- | --- | --- | --- | --- | --- | --- | --- | --- |');
const worst = { day: 100, hour: 20, wx: 'blizzard', wind: 3, ev: { kind: 'cold', phase: 'strike' } };
const cases = [
  ['什麼都沒有（照常吃喝，只算寒意）', { keepFed: true }],
  ['什麼都沒有（不吃，餓與寒一起扣）', {}],
  ['蓑衣斗笠', { keepFed: true, coat: true }],
  ['油布棚（搭在原地，沒火）', { keepFed: true, tarp: true }],
  ['驅寒湯每 4 小時一碗（−25）', { keepFed: true, soupEvery: 4 }],
  ['驅寒湯每 2 小時一碗（−25）', { keepFed: true, soupEvery: 2 }],
  ['營火一直燒著（有遮蔽、柴燒不完）', { keepFed: true, fire: true }],
];
[['chakou', '野徑岔口'], ['kugu', '枯骨獸徑']].forEach(([loc, ln]) => cases.forEach(([nm, o]) => {
  const r = trace(Object.assign({ loc }, worst, o), 120);
  const warn = r.first30;
  console.log('| ' + nm + ' | ' + ln + ' | ' + (r.first30 || '—') + ' | ' + (r.first60 || '—') + ' | ' + (r.first90 || '—') + ' | ' + (r.first100 || '—') + ' | ' + (r.dead ? r.deadAt : '>120') + ' | ' + (r.dead && warn ? r.deadAt - warn : '—') + ' | ' + (r.cause || '—') + ' |');
}));
// 對照：SPEC-TIME 6.6 的 E7（冬雪夜行，無風、無天象）
console.log('\n對照（SPEC-TIME 6.6 E7 的條件：冬・雪、無風、無天象、照常吃）：');
[['snow', 0, null, 'chakou'], ['snow', 1, null, 'chakou'], ['blizzard', 0, null, 'chakou'], ['blizzard', 2, null, 'chakou'], ['blizzard', 3, null, 'chakou'], ['blizzard', 3, 'cold', 'kugu']].forEach(([wx, w, ev, loc]) => {
  const r = trace({ loc, day: 100, hour: 20, wx, wind: w, ev: ev ? { kind: ev, phase: 'strike' } : null, keepFed: true }, 160);
  console.log('- ' + wx + '／風 ' + w + (ev ? '／寒流' : '') + '／' + loc + '：發冷 ' + r.first30 + ' 小時、寒顫 ' + r.first60 + '、凍斃 ' + r.first100 + '、死亡 ' + (r.dead ? r.deadAt : '>160') + '；第一個警示（發冷）→死亡 ' + (r.dead ? r.deadAt - r.first30 : '—') + ' 小時，寒顫→死亡 ' + (r.dead ? r.deadAt - r.first60 : '—') + ' 小時');
});

// ---------- 第 3 部分：柴（問題 2） ----------
console.log('\n# 問題 2：柴火的負擔\n');
console.log('## 2-1 每根柴燒多久、過一夜（20:00 睡到 05:00，9 小時；FIX-SURV 起露宿睡到天亮）要幾根（含生火的 2 根；乾柴／濕柴）\n');
{
  const { G, D } = setup({ day: 100, hour: 20, wx: 'clear', wind: 0 });
  const WX = ['clear', 'overcast', 'fog', 'heavyfog', 'rain', 'downpour', 'snow', 'blizzard'];
  console.log('| 天況 | 風 0 | 風 1 | 風 2（大風） | 風 3（狂風） |'); console.log('| --- | --- | --- | --- | --- |');
  WX.forEach((wx) => {
    const cells = [0, 1, 2, 3].map((w) => {
      const per = D.CAMP.BURN[wx] * D.WX.WIND.BURN[w], dry = Math.ceil(9 / per), wet = Math.ceil(9 / (per * D.WX.WET_WOOD.BURN));
      const block = (wx === 'downpour' || w >= 3) ? '（沒遮蔽生不起火）' : '';
      return per + ' 小時／根，乾 ' + dry + '、濕 ' + wet + block;
    });
    console.log('| ' + wx + ' | ' + cells.join(' | ') + ' |');
  });
  console.log('\n寒意緩解：有火時每小時 晴陰霧 −4、雨雪 −2（不看風）；沒火照野外累積（不會自己退）。');
  // 負重：平民開局行囊重量與負重上限
  // FIX-SURV：格數與堆疊照資料表讀（起手粗布小包 10 格；柴一格 20 根，DEV-BAL1）
  const S = G.state, SLOTS = G.bagCap(), ST = D.ITEMS.wood.stack; S.pack = [{ k: 'pot_hp', n: 2 }, { k: 'bread', n: 2 }].concat(new Array(SLOTS - 2).fill(null));
  const base = G.totalWt(), cap = G.carryCap();
  const band = (n) => { for (let i = 0; i < 3; i++) S.pack[2 + i] = n > i * ST ? { k: 'wood', n: Math.min(ST, n - i * ST) } : null; return G.loadBand().name + '（×' + G.paceMult() + '）'; };
  console.log('\n## 2-2 柴的重量與負重（平民開局：鏽刃、布衣、粗布小包 ' + SLOTS + ' 格、金創藥水 ×2、乾餅 ×2）\n');
  console.log('負重上限 ' + cap + '，開局身上 ' + base + '。輕裝上限 = 40%＝' + Math.floor(cap * 0.4) + '。\n');
  console.log('| 帶柴 | 0 | 4 | 8 | 10 | 16 | 20 | 26 | 30 |'); console.log('| --- | --- | --- | --- | --- | --- | --- | --- | --- |');
  console.log('| 腳程 | ' + [0, 4, 8, 10, 16, 20, 26, 30].map(band).join(' | ') + ' |');
  console.log('| 佔行囊格（共 ' + SLOTS + ' 格，藥水與乾餅已佔 2） | ' + [0, 4, 8, 10, 16, 20, 26, 30].map((n) => Math.ceil(n / ST)).join(' | ') + ' |');
}

// ---------- 2-3：真實天候下，一晚（20:00–05:00）要幾根柴（乾柴；生不起火的夜另計） ----------
{
  const W = A.load(); const D = W.SHL_DATA, TM = W.SHL_TIME;
  const per = [0, 1, 2, 3].map(() => ({ need: [], wet: 0, block: 0, n: 0 }));
  A.seeds(NSEED).forEach((sd) => {
    for (let d = 2; d <= 120; d++) {
      const s = Math.floor((d - 1) / 30) % 4; let mins = 0, sticks = 0, block = false, wet = false;
      // 20:00 生火，之後每根柴照放進去當下的天候與風算；燒到 05:00（9 小時）要幾根
      let t = (d - 1) * 1440 + 20 * 60; const end = t + 540;
      const w0 = TM.weatherAt(sd, t), wd0 = TM.windAt(sd, t), e0 = TM.wxEventAt(sd, t);
      if (w0 === 'downpour' || wd0.level >= 3 || (e0 && e0.kind === 'typhoon' && e0.phase === 'strike')) block = true;
      if (D.WX.PRECIP.includes(TM.weatherAt(sd, t - 180))) wet = true; // 傍晚 17:00 撿的柴是濕的
      while (t < end) { const wx = TM.weatherAt(sd, t), w = TM.windAt(sd, t); const b = D.CAMP.BURN[wx] * D.WX.WIND.BURN[w.level]; sticks++; t += b * 60; mins += b * 60; }
      const P = per[s]; P.n++; if (block) P.block++; else { P.need.push(sticks); if (wet) P.wet++; }
    }
  });
  console.log('\n## 2-3 真實天候下一晚（20:00 燒到 05:00，9 小時）要幾根乾柴（' + NSEED + ' 種子 × 119 夜）\n');
  console.log('| 季 | 平均 | 中位 | p90 | 最多 | 生不起火的夜（沒遮蔽） | 傍晚撿到的是濕柴的夜 |'); console.log('| --- | --- | --- | --- | --- | --- | --- |');
  ['春', '夏', '秋', '冬'].forEach((nm, s) => { const P = per[s]; console.log('| ' + nm + ' | ' + f1(A.mean(P.need)) + ' | ' + A.quant(P.need, 0.5) + ' | ' + A.quant(P.need, 0.9) + ' | ' + Math.max(...P.need) + ' | ' + A.pct(P.block, P.n) + '% | ' + A.pct(P.wet, P.n - P.block) + '% |'); });
}

// ---------- 2-4：撿柴一小時夠燒多久 ----------
{
  const D = window.SHL_DATA;
  console.log('\n## 2-4 撿柴 1 小時（疲累 +3）撿到的柴能燒幾小時（期望值；乾柴）\n');
  console.log('| 地點柴量 | 一小時撿到 | 晴風 0–1 | 晴大風 | 雪風 0–1 | 雪大風 | 雪狂風（有遮蔽） | 雨雪天撿＝濕柴，再 ×0.5 |');
  console.log('| --- | --- | --- | --- | --- | --- | --- | --- |');
  Object.entries(D.CAMP.GATHER.yield).forEach(([k, [a, b]]) => { const m = (a + b) / 2; console.log('| ' + k + ' | ' + a + '–' + b + '（平均 ' + m + '） | ' + m * 2 + ' 小時 | ' + m * 1.5 + ' | ' + m * 1 + ' | ' + m * 0.75 + ' | ' + m * 0.5 + ' | 雪天 ' + m * 0.5 + ' 小時 |'); });
}

// ---------- 2-5：冬季沒帶夠柴的一晚（C-2）：21:00 露宿到 05:00（8 小時），火在半夜熄或沒火 ----------
{
  console.log('\n## 2-5 冬季一晚沒火或柴不夠（C-2）：21:00 起露宿到 05:00（8 小時），previewSurvival 預測天亮時的寒意與生命\n');
  console.log('| 天況／風 | 入睡寒意 | 沒火：天亮寒意／生命 | 火燒 4 小時就熄：天亮寒意／生命 | 一晚就死？ | 天亮再走 2 小時回鎮：寒意／生命 |');
  console.log('| --- | --- | --- | --- | --- | --- |');
  [['clear', 1], ['snow', 1], ['snow', 2], ['blizzard', 2], ['blizzard', 3]].forEach(([wx, w]) => [0, 40, 70].forEach((c0) => {
    const run = (fireH) => { const { G, S } = setup({ loc: 'chakou', day: 100, hour: 21, wx, wind: w, cold: c0 }); S.hp = 80; if (fireH) { S.fire = true; S.fireUntil = S.t + fireH * 60; } G._debug.passTime(8, { food: 16, fat: -25 }); const a = { c: S.cold, hp: S.hp, dead: !!S.dead }; if (!S.dead) { S.fire = false; G._debug.passTime(2, { exposure: 'outdoor' }); } return Object.assign(a, { c2: S.cold, hp2: S.hp, dead2: !!S.dead }); };
    const a = run(0), b = run(4);
    console.log('| ' + wx + '／' + w + ' | ' + c0 + ' | ' + a.c + '／' + a.hp + ' | ' + b.c + '／' + b.hp + ' | ' + (a.dead ? '沒火會死' : '不會') + ' | ' + (a.dead ? '—' : a.c2 + '／' + a.hp2 + (a.dead2 ? '（路上死）' : '')) + ' |');
  }));
}
