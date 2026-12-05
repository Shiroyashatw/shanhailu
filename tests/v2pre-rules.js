/* 《山海錄》v2 前置：D12 飽食疲累被四捨五入吃掉、連偷共用擲骰（numbers.md 3）的重現與修正（Node，不開瀏覽器；照 tools/audit_lib.js 載入遊戲邏輯）。
 * 用法：node tests/v2pre-rules.js
 * 每一項都跑兩次：不帶 ?art=3e（＝main 的規則，改前）與帶 ?art=3e（改後）。
 *  1. D12：每 5 遊戲分鐘呼叫一次 passTime，連續 24 遊戲小時；改前飽食、疲累不動，改後照 4／小時、2／小時（對照一次 passTime(24) 的結果）。
 *  2. 連偷：同一分鐘對同一目標連偷 4 次——改前鍵 (標籤, S.t, 目擊者) 四次同一個 u；改後 K.crimeU（罪名＋目標＋第幾次）四個 u 不同。
 *     統計：固定種子 7、目標 id 換 N＝20000 個（每個目標同一天同一分鐘連偷 4 次），A＝0.063：任一次 u<A 算被發現。改前應≈6.3%，改後應≈1−0.937⁴＝22.9%。
 *  3. js/black.js 偷店：改後照樣抽掉一個 S.rng（偷完下一個 K.rnd() 跟改前一樣）；S.crimeK 記次數；舊存檔沒有 crimeK＝從 0 起。 */
'use strict';
const A = require('../tools/audit_lib');
const results = [];
const check = (name, ok, detail) => { results.push(!!ok); console.log((ok ? 'PASS' : 'FAIL') + '  ' + name + (detail !== undefined ? '  — ' + JSON.stringify(detail) : '')); };
function fresh(v2, seed) {
  Object.defineProperty(global, 'location', { configurable: true, get: () => ({ search: v2 ? '?art=3e' : '' }), set() {} });
  return A.fresh(seed || 7);
}

// ===== 1. D12 =====
const d12 = (v2) => {
  const { G } = fresh(v2), K = G._k, S = G.state; G._debug.calmWx(true); G._debug.forceWeather('clear');
  S.food = 100; S.fat = 0; const hourly = [[0, S.food, S.fat]];
  for (let m = 1; m <= 288; m++) { K.passTime(5 / 60); if (m % 12 === 0) hourly.push([m / 12, S.food, S.fat]); }
  return { food: S.food, fat: S.fat, hourly };
};
const once = (v2) => { const { G } = fresh(v2), K = G._k, S = G.state; G._debug.calmWx(true); G._debug.forceWeather('clear'); S.food = 100; S.fat = 0; K.passTime(24); return { food: S.food, fat: S.fat }; };
const b = d12(false), a = d12(true), o = once(true);
console.log('D12 每 5 分鐘 passTime 一次，24 遊戲小時（起點 飽食 100、疲累 0）：');
console.log('  時 | 改前 飽食/疲累 | 改後 飽食/疲累');
b.hourly.forEach((r, i) => { if (i % 3 === 0) console.log('  ' + String(r[0]).padStart(2) + ' | ' + r[1] + ' / ' + r[2] + ' | ' + a.hourly[i][1] + ' / ' + a.hourly[i][2]); });
console.log('  對照：一次 passTime(24)（改後）→ 飽食 ' + o.food + '、疲累 ' + o.fat);
check('D12 改前（重現）：每 5 分鐘一步，24 小時後飽食仍 100、疲累仍 0（0.333、0.167 每次被四捨五入吃掉）', b.food === 100 && b.fat === 0, { food: b.food, fat: b.fat });
check('D12 改後：飽食隨時間下降，24 小時降 96（4／小時，±1）', Math.abs(100 - a.food - 96) <= 1 && a.hourly.every((r, i) => !i || r[1] < a.hourly[i - 1][1] || r[1] === 0), { food: a.food, drop: 100 - a.food });
check('D12 改後：疲累照 2／小時累積（與一次 passTime(24) 的結果差 ≤1）', Math.abs(a.fat - o.fat) <= 1 && Math.abs(a.food - o.food) <= 1 && a.fat >= 40, { stepped: a.fat, once: o.fat });

// ===== 2. 連偷共用擲骰 =====
{
  const { G } = fresh(true), K = G._k, S = G.state, day = Math.floor(S.t / 1440);
  const oldU = [0, 1, 2, 3].map(() => K.wrnd('steal', S.t, 0));
  const newU = [0, 1, 2, 3].map(() => K.crimeU('steal', 'hy_smith', 1)[0]);
  console.log('同一分鐘（S.t＝' + S.t + '）對 hy_smith 連偷 4 次的 u：改前 ' + oldU.map((u) => u.toFixed(4)).join(', ') + '；改後 ' + newU.map((u) => u.toFixed(4)).join(', '));
  check('連偷 改前（重現）：舊鍵 (標籤, S.t, 目擊者) 四次是同一個 u', new Set(oldU).size === 1, oldU);
  check('連偷 改後：四個 u 都不同、記了 S.crimeK.hy_smith.steal＝4', new Set(newU).size === 4 && S.crimeK.hy_smith.steal === 4, { u: newU, k: S.crimeK.hy_smith });
  const N = 20000, P = 0.063; let ob = 0, nb = 0;
  for (let j = 0; j < N; j++) {
    const tid = 'shop' + j, u0 = (i) => K.wrnd('steal:' + tid, S.t, 0);   // 改前：同一分鐘同一目擊者＝同一個 u
    if ([0, 1, 2, 3].some((i) => u0(i) < P)) ob++;
    if ([0, 1, 2, 3].some(() => K.crimeU('steal', tid, 1)[0] < P)) nb++;
  }
  const pb = ob / N, pa = nb / N, ex = 1 - Math.pow(1 - P, 4), se = Math.sqrt(ex * (1 - ex) / N);
  console.log('統計（種子 7、第 ' + day + ' 天同一分鐘、' + N + ' 個目標 × 連偷 4 次、A＝' + P + '）：改前被發現率 ' + (pb * 100).toFixed(2) + '%（理論 6.30%）；改後 ' + (pa * 100).toFixed(2) + '%（理論 ' + (ex * 100).toFixed(2) + '%，標準誤 ' + (se * 100).toFixed(2) + '%）');
  check('連偷統計 改前≈6.3%（±0.6）', Math.abs(pb - P) < 0.006, pb);
  check('連偷統計 改後≈22.9%（±3 標準誤）', Math.abs(pa - ex) < 3 * se, pa);
}

// ===== 3. js/black.js 偷店：S.rng 消耗順序不變、存檔相容 =====
{
  const run = (v2, seed) => {
    const { W, G } = fresh(v2, seed), K = G._k, S = G.state, D = W.SHL_DATA, BK = W.SHL_BLACK, C = D.BLACK.STEAL;
    G._debug.calmWx(true); G._debug.forceWeather('clear');
    S.t = Math.floor(S.t / 1440) * 1440 + 10 * 60; S.loc = 'huiyao'; S.scene = 'town';
    const bid = Object.keys(D.BUILDINGS).find((id) => { const B = D.BUILDINGS[id]; S.townTab = id; return B.place === 'huiyao' && !B.black && C.types.includes(B.type) && G.isOpen(id, S.t) && G.shopRows().length > 0; });
    S.townTab = bid; delete S.crimeK;   // 舊存檔：沒有 crimeK
    const i = G.shopRows().findIndex((row) => row.stock > 0 && G.buyPrice(row) <= C.maxPrice && !G.rowLocked(row));
    const r = BK.uiAct('steal:' + i);
    return { bid, next: K.rnd(), k: S.crimeK, ok: r && r.ok };
  };
  const rows = []; for (let seed = 1; seed <= 12; seed++) rows.push([seed, run(false, seed), run(true, seed)]);
  const okRuns = rows.filter((q) => q[2].ok);
  check('black.js 偷店（種子 1–12）：改後偷完的下一個 K.rnd() 跟改前一樣（S.rng 序列沒有被打亂）', rows.every((q) => q[1].next === q[2].next && q[1].ok === q[2].ok) && okRuns.length > 0, rows.map((q) => [q[0], q[1].ok, q[1].next === q[2].next]));
  check('black.js 偷店：偷成的那幾局改後 S.crimeK[店].steal＝1（舊存檔沒有 crimeK 從 0 起）；改前不寫', okRuns.every((q) => q[2].k && q[2].k[q[2].bid].steal === 1 && !q[1].k), okRuns.map((q) => [q[0], q[2].bid, q[2].k]));
}
const fail = results.filter((r) => !r).length;
console.log((results.length - fail) + '/' + results.length + ' 通過');
process.exit(fail ? 1 : 0);
