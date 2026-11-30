#!/usr/bin/env node
/* 《山海錄》DEV-NPC 人事模擬：多種子跑 10 年，對照 SPEC-NPC 第 9.4 節第二輪驗算（issue #27）的關鍵數字
 * 用法：node tools/sim_npc.js [種子數=50] [天數=1200]
 * 不開瀏覽器：照 index.html 的順序載入遊戲邏輯（同 tools/audit_lib.js，另加 npc_names.js、npc_data.js、npc.js），
 * 開新局後直接逐日呼叫 js/npc.js 的日結（玩家待在灰窯鎮：灰窯每日結、其他鎮每 30 日結），用的是遊戲裡同一份規則與數字。
 * 每 30 日進一次灰窯鎮放路人（實體化），並讓第一個路人跟玩家見面，量撞名與同場景同姓。
 * 對不上的數字照實列出，不為了對上而改規則。
 * DEV-NPC-B2（SPEC-NPC-B 第 14 節待驗算 2、3、4）：每日照遊戲的順序跑考績與窯首推舉（js/npcb2.js 的 calDay；遊戲裡由 12:00 的 cal.event 呼叫）。
 *   NPCB2_EVENTS=0：關掉換人事件的對照組（N1 回歸）；NPCB2_REC=1：玩家 (a)「每次外派位出缺都舉薦一位居民」；
 *   另印首領位性情對兩鎮城況目標的平均偏移（offHooks 加的 P*、O*、稅，含出缺 O* −1；沒有跑城況日結，只量目標偏移）。
 */
'use strict';
const path = require('path');
const JS = path.join(__dirname, '../js');
const FILES = ['data.js', 'law_data.js', 'route_data.js', 'world_data.js', 'world.js', 'lore.js', 'time.js', 'craft_data.js', 'craft_cook.js', 'craft_forge.js', 'craft.js', 'sick_data.js', 'sites_data.js', 'sites.js', 'season_data.js', 'season.js', 'npc_names.js', 'npc_data.js', 'npcb_data.js', 'child_data.js', 'atb.js', 'game.js', 'law.js', 'sick.js', 'route.js', 'npc.js', 'npcb.js', 'child.js', 'npcb2.js']; // npcb：DEV-NPC-B1 個人關係（驗「關係不影響世界自己跑的人事」）；child：DEV-CHILD 孩童（SPEC-CHILD 第 10 節第 1–3 項）
const NS = +(process.argv[2] || 50), DAYS = +(process.argv[3] || 1200);
const B2_EV = process.env.NPCB2_EVENTS !== '0', B2_REC = process.env.NPCB2_REC === '1';
const lead = { days: 0, off: { huiyao: { P: 0, O: 0, tax: 0 }, duyin: { P: 0, O: 0, tax: 0 } }, offMax: { huiyao: [0, 0], duyin: [0, 0] }, temper: { seat_hy_lizheng: {}, seat_dy_recruit: {} }, exam: 0, examTurn: 0, rec: { n: 0, res: 0 } };
function fresh(seed) {
  global.window = {}; global.location = { search: '' };
  FILES.forEach((f) => { const p = path.join(JS, f); delete require.cache[require.resolve(p)]; require(p); });
  const W = global.window, G = W.SHL; const e = console.error; console.error = () => {};
  if (process.env.AUDIT_SEASON === '0') W.SHL_SEASON.set(false); // DEV-SEASON-2：對照組（沒有冬季老人死亡倍率）
  G.init({ seed, fresh: true, origin: 'drifter' }); console.error = e;
  return { W, G, N: W.SHL_NPC, D: W.SHL_DATA, K: G._k, CH: W.SHL_CHILD, B2: W.SHL_NPCB2 };
}
const mean = (a) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0);
const quant = (a, q) => { const s = a.slice().sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(q * (s.length - 1) + 0.5))]; };
const f4 = (x) => Math.round(x * 10000) / 10000, pc = (x) => Math.round(x * 1000) / 10 + '%';

const acc = { y1d: [], y1g: [], y1r: [], allD: [], allG: [], allR: [], y10d: [], pop: {}, p50: [], bands: [0, 0, 0, 0, 0], bandN: 0,
  kid: {}, kidGrown: 0, kidIn: 0, kidOut: 0, kidStay: 0, kidMin: {},
  vac: [], vacW: [], // DEV-SEASON-2（SPEC-SEASON 12 第 6 項）：職位一年空缺總日數（全部、只算冬天）
  turn: { field: 0, mid: 0, street: 0 }, seatYears: { field: 0, mid: 0, street: 0 }, deathShare: { field: [0, 0], mid: [0, 0], street: [0, 0] }, per30: [],
  dup: 0, sameSur: 0, renamed: 0, nickFix: 0, nickGiveUp: 0, nickN: 0, smell10: [0, 0], smell10H: [0, 0], nick: { seat: [0, 0], res: [0, 0], street: [0, 0] }, tickMs: [] };
let D0;
for (let si = 0; si < NS; si++) {
  const seed = si;
  const { N, D, K, W, CH, B2 } = fresh(seed); D0 = D;
  if (B2) W.SHL_TIME.on('npc.recWin', () => lead.rec.res++);
  if (B2) W.SHL.onEvent((id, e) => { if (id === 'npc.exam') { lead.exam += e.result.length; lead.examTurn += e.result.filter((r) => r[1] !== r[2]).length; } });
  const C = D.NPC, T = N._t, S = K.S;
  // 死亡依事件日記帳（其他鎮每 30 日才結一次，所以多跑 30 日把最後一季補進來；只數第 1–DAYS 日）
  const byDay = new Array(DAYS + 1).fill(0), gDay = new Array(DAYS + 1).fill(0), rDay = new Array(DAYS + 1).fill(0);
  W.SHL_TIME.on('npc.death', (e) => { if (e.day > DAYS) return; byDay[e.day]++; if (!e.seat) rDay[e.day]++; if (C.GRAVE_TOWNS.includes(e.town) && N.hasGrave({ status: 'dead' }, e.cause)) gDay[e.day]++; });
  const fieldSeats = Object.keys(D.SEATS).filter((id) => !D.SEATS[id].fixed && !D.SEATS[id].hidden);
  let vac = 0, vacW = 0;
  for (let d = 2; d <= DAYS + 30; d++) {
    const t0 = process.hrtime.bigint();
    S.t = (d - 1) * 1440; // 遊戲裡日結時 S.t 就是當天（孩童的年齡用當下算）
    N.tick(d); if (CH) CH.daily(d); // 遊戲裡兩個都掛在 time.newDay
    if (B2 && B2_REC) Object.keys(D.SEATS).forEach((id) => { // (a) 外派位出缺就舉薦一位居民（不看熟識，量的是規則本身）
      const s = D.SEATS[id], st = T.np().seats[id]; if (!st || st.p || s.succession !== 'appoint' || s.hidden || s.fixed || !st.why) return;
      const P0 = T.people(); if (Object.keys(P0).some((k) => P0[k].rec && P0[k].status === 'res' && P0[k].town === s.town)) return;
      const q = T.materialize(s.town); if (q) { q.met = 3; N.recommend(q.pid, 0); lead.rec.n++; }
    });
    if (B2 && B2_EV) B2.calDay(d);
    if (B2 && d <= DAYS) { // 首領位性情 → 城況目標（照 offHooks 的算法；OFF_CAP 另外夾，這裡量原始平均）
      lead.days++; const o = { huiyao: { P: 0, O: 0, tax: 1 }, duyin: { P: 0, O: 0, tax: 1 } };
      D.LEAD.LEADS.forEach((id) => { const L = B2.leadOf(id), s = D.SEATS[id], t = o[s.town]; if (!L || !t) return; if (!L.p) { t.O += D.LEAD.VACANT.O; return; }
        const fx = D.LEAD.FX[id], f = fx && fx.town && fx[L.temper]; if (!f) return; const u = o[fx.town]; u.P += f.P || 0; u.O += f.O || 0; u.tax *= f.tax || 1;
        if (lead.temper[id]) lead.temper[id][L.temper] = (lead.temper[id][L.temper] || 0) + 1; });
      ['huiyao', 'duyin'].forEach((t) => { const A = lead.off[t]; A.P += o[t].P; A.O += o[t].O; A.tax += o[t].tax; lead.offMax[t][0] = Math.min(lead.offMax[t][0], o[t].P, o[t].O); lead.offMax[t][1] = Math.max(lead.offMax[t][1], o[t].P, o[t].O); });
    }
    acc.tickMs.push(Number(process.hrtime.bigint() - t0) / 1e6);
    if (d <= DAYS && d % 30 === 0) { const v = fieldSeats.filter((id) => !T.np().seats[id].p).length * 30; vac += v; if (W.SHL_TIME.seasonOf(S.t) === 3) vacW += v; } // 其他鎮每 30 日才結，所以每 30 日取樣一次（×30 日）
    if (CH && d % 30 === 0 && d <= DAYS) Object.keys(C.KID_CAP).forEach((t) => { if (!T.np().pop[t]) return; const r = CH.count(t) / C.KID_CAP[t]; (acc.kid[t] = acc.kid[t] || []).push(r); acc.kidMin[t] = Math.min(acc.kidMin[t] === undefined ? 9 : acc.kidMin[t], r); });
    if (d % 30 === 0 && d <= DAYS) {
      S.t = (d - 1) * 1440 + 480; N.enter('huiyao');
      const sc = T.np().scene, P = T.people();
      const surs = sc.pids.map((id) => P[id].sur).concat((D.PLACES.huiyao.street).map((npc) => N.holderOf(npc)).filter(Boolean).map((p) => p.sur));
      if (new Set(surs).size !== surs.length) acc.sameSur++;
      const first = sc.pids.find((id) => P[id] && !P[id].met); if (first) T.meetP(P[first]); // 路人首次見面：見面前檢查嚴格唯一
    }
  }
  acc.vac.push(vac / (DAYS / 120)); acc.vacW.push(vacW / (DAYS / 120));
  const sum = (a, i, j) => a.slice(i, j).reduce((x, y) => x + y, 0);
  acc.y1d.push(sum(byDay, 1, 121) / 120); acc.allD.push(sum(byDay, 1, DAYS + 1) / DAYS); acc.y10d.push(sum(byDay, DAYS - 119, DAYS + 1) / 120);
  acc.y1g.push(sum(gDay, 1, 121) / 120); acc.allG.push(sum(gDay, 1, DAYS + 1) / DAYS);
  acc.y1r.push(sum(rDay, 1, 121) / 120); acc.allR.push(sum(rDay, 1, DAYS + 1) / DAYS);
  // 人口與年齡（第 10 年末＋補算的 30 日；latent 用出生年估年齡）
  const day = DAYS + 30; let n50 = 0, nAll = 0;
  const band = (a) => (a <= 25 ? 0 : a <= 49 ? 1 : a <= 59 ? 2 : a <= 70 ? 3 : 4);
  C.TOWNS.forEach((t) => {
    (acc.pop[t] = acc.pop[t] || []).push(T.popCount(t) / C.CAP[t]);
    const L = T.np().pop[t].lat;
    Object.keys(L).forEach((c) => { const coh = +(c[0] === 'r' ? c.slice(1) : c), a = Math.floor((day - (coh * 120 + 60)) / 120); acc.bands[band(a)] += L[c]; nAll += L[c]; if (a >= 50) n50 += L[c]; });
  });
  const P = T.people();
  Object.keys(P).forEach((k) => { const p = P[k]; if (!['on', 'acting', 'res'].includes(p.status)) return; const a = N.ageOf(p, day); acc.bands[band(a)]++; nAll++; if (a >= 50) n50++; });
  acc.bandN += nAll; acc.p50.push(n50 / nAll);
  // N1：換人率（不含隱藏副手位）
  const st = T.np().stat;
  acc.kidGrown += st.grown || 0; acc.kidIn += st.grownIn || 0; acc.kidOut += st.grownOut || 0; acc.kidStay += st.grownStay || 0;
  fieldSeats.forEach((id) => { const tr = D.SEATS[id].tier; acc.turn[tr] += st.turnover[id] || 0; acc.seatYears[tr] += (DAYS + 30) / 120; });
  // 死亡占換人：從世間誌數（近 480 日逐行 + 每季統計只有接任數，所以只看逐行的部分）
  S.world.chron.forEach((r) => { const s = r.seat && D.SEATS[r.seat]; if (!s || s.hidden || s.fixed) return; const tr = s.tier; if (['death', 'killed', 'migrate', 'promote', 'replace', 'merge'].includes(r.ev) && r.ev !== 'acting') { acc.deathShare[tr][1]++; if (r.ev === 'death') acc.deathShare[tr][0]++; } });
  acc.per30.push(fieldSeats.filter((id) => D.SEATS[id].tier === 'field').reduce((a, id) => a + (st.turnover[id] || 0), 0) / ((DAYS + 30) / 30));
  // N4：嚴格唯一（在世的有職位者＋見過面的人）
  const names = Object.keys(P).map((k) => P[k]).filter((p) => ['on', 'acting', 'res'].includes(p.status) && (p.seat || p.met > 0)).map((p) => p.sur + p.given);
  acc.dup += names.length - new Set(names).size;
  acc.renamed += st.renamed; acc.nickFix += st.nickFix; acc.nickGiveUp += st.nickGiveUp;
  // N5：第 10 年在任者名字是職位味
  Object.keys(P).forEach((k) => { const p = P[k]; if (p.status !== 'on' || !p.seat) return; const s = D.SEATS[p.seat]; const her = s.succession === 'hereditary'; acc.smell10[1]++; if (p.smell === s.smell) acc.smell10[0]++; if (her) { acc.smell10H[1]++; if (p.smell === s.smell) acc.smell10H[0]++; } });
  if (si % 10 === 9) process.stderr.write('seed ' + (si + 1) + '/' + NS + '\n');
}

// N5／N6 開局：天星分號掌櫃名字為行商味、綽號比例、放棄率（另跑 2,000 個種子的開局）
let star = [0, 0], nickSeat = [0, 0], nickRes = [0, 0], give = 0, fixN = 0, nickAll = 0, minPool = Infinity;
{
  const { N, D, K, W } = fresh(100000); const T = N._t, C = D.NPC;
  for (let s = 100000; s < 102000; s++) {
    K.S.seed = s; T.np().nickDead = {};
    const sd = D.SEATS.seat_hy_star;
    const p = T.genPerson(T.stream('p', 1), { town: 'huiyao', kind: 'seat', seat: sd, faction: 'star', age: sd.ageBand });
    star[1]++; if (p.smell === 'trader') star[0]++;
    nickSeat[1]++; if (p.nick) nickSeat[0]++;
    const r = T.genRaw('huiyao', s); nickRes[1]++; if (r.nick) nickRes[0]++;
  }
  Object.keys(window.SHL_NPC_NAMES.GIVEN).forEach((sm) => { const g = window.SHL_NPC_NAMES.GIVEN[sm]; minPool = Math.min(minPool, g.f.length + g.n.length, g.m.length + g.n.length); });
}
// N6：一鎮 300 人全部實體化時的綽號放棄率（量最壞的情況：灰窯鎮所有人都被看見）
{
  const rates = [];
  for (let s = 0; s < 20; s++) {
    const { N, K } = fresh(200000 + s); const T = N._t;
    const st = T.np().stat; let n = 0, withNick = 0;
    for (let i = 0; i < 300; i++) { const p = T.materialize('huiyao'); if (!p) break; n++; }
    rates.push([st.nickGiveUp, st.nickFix, n]);
  }
  give = rates.reduce((a, r) => a + r[0], 0); fixN = rates.reduce((a, r) => a + r[1], 0); nickAll = rates.reduce((a, r) => a + r[2], 0);
}
// N7：8,000 人半輕半完整的存檔字元數（3.1 編碼）
let n7 = 0, n7full = 0;
{
  const { N, D } = fresh(300000); const T = N._t, P = T.people();
  const towns = D.NPC.TOWNS; let k = 0;
  while (Object.keys(P).length < 8000) {
    const t = towns[k % towns.length]; k++;
    const p = T.materialize(t); if (!p) { const np = T.np(); np.pop[t].lat['0'] = (np.pop[t].lat['0'] || 0) + 200; continue; }
    if (Object.keys(P).length % 2) { p.met = 3; p.tie = true; for (let i = 0; i < 5; i++) p.bio.push([100 + i, 'appoint', t]); }
  }
  const e = T.encodeAll({ np: T.np(), people: P, chron: [] }); n7 = e.p.length;
  const P2 = {}; Object.keys(P).slice(0, 800).forEach((id) => { P2[id] = Object.assign({}, P[id], { met: 3, tie: true }); });
  n7full = T.encodeAll({ np: T.np(), people: P2, chron: [] }).p.length;
  // 編碼往返不失真
  const back = JSON.parse(e.p).list.map(T.decP);
  const same = back.every((q) => { const p = P[q.pid]; return p.sur === q.sur && p.given === q.given && p.face === q.face && p.born === q.born && JSON.stringify(p.traits) === JSON.stringify(q.traits) && JSON.stringify(p.nick && [p.nick.word, p.nick.form]) === JSON.stringify(q.nick && [q.nick.word, q.nick.form]) && p.pres === q.pres && p.smell === q.smell; });
  if (!same) { const bad = back.find((q) => { const p = P[q.pid]; return !(p.sur === q.sur && p.given === q.given && p.face === q.face && p.born === q.born && p.pres === q.pres && p.smell === q.smell && JSON.stringify(p.traits) === JSON.stringify(q.traits) && JSON.stringify(p.nick && [p.nick.word, p.nick.form]) === JSON.stringify(q.nick && [q.nick.word, q.nick.form])); }); console.error("N7 編碼往返失真", JSON.stringify(P[bad.pid]), JSON.stringify(bad)); }
  if (!same) process.exitCode = 1;
}
// SPEC-CHILD 第 10 節第 3 項：上面那份 8,000 成人＋1,200 個孩童全完整記錄
let n7kid = 0;
{
  const { N, D, CH } = fresh(300000); const T = N._t, P = T.people();
  const towns = D.NPC.TOWNS; let k = 0;
  while (Object.keys(P).length < 8000) {
    const t = towns[k % towns.length]; k++;
    const p = T.materialize(t); if (!p) { const np = T.np(); np.pop[t].lat['0'] = (np.pop[t].lat['0'] || 0) + 200; continue; }
    if (Object.keys(P).length % 2) { p.met = 3; p.tie = true; for (let i = 0; i < 5; i++) p.bio.push([100 + i, 'appoint', t]); }
  }
  let kids = 0;
  while (CH && kids < 1200) {
    const t = Object.keys(D.NPC.KID_CAP)[kids % 5], L = CH.KL(t); if (!Object.keys(L).length) L['-10'] = 50;
    const p = CH.materialize(t); if (!p) break; p.met = 3; p.tie = true; for (let i = 0; i < 5; i++) p.bio.push([100 + i, 'sheltered', t]); kids++;
  }
  n7kid = T.encodeAll({ np: T.np(), people: P, chron: [] }).p.length;
}

const D = D0, C = D.NPC;
console.log('# DEV-NPC 模擬（' + NS + ' 個種子 × ' + DAYS + ' 日；對照 SPEC-NPC 9.4 第二輪）\n');
console.log('| 項 | 本模擬 | 第二輪（issue #27） |');
console.log('| --- | --- | --- |');
const yr = (t) => acc.turn[t] / acc.seatYears[t];
console.log('| N1 field 年換人率 | ' + pc(yr('field')) + ' | 17.82% |');
console.log('| N1 mid 年換人率（只有鴉首 1 位） | ' + pc(yr('mid')) + ' | 8.88% |');
console.log('| N1 street 年換人率 | ' + pc(yr('street')) + ' | 9.90% |');
if (lead.days) {
  console.log('| B2 換人事件（' + (B2_EV ? '開' : '關') + (B2_REC ? '、(a) 每次出缺都舉薦' : '') + '）：揭曉的位子次數／其中換人 | ' + lead.exam + '／' + lead.examTurn + '（單次 ' + pc(lead.examTurn / (lead.exam || 1)) + '） | 現場 24.5%、中層 18%（5.3 手算） |');
  if (B2_REC) console.log('| B2 (a) 舉薦次數／被舉薦的人接任 | ' + lead.rec.n + '／' + lead.rec.res + ' | 外派比例下降、總換人率不變 |');
  ['huiyao', 'duyin'].forEach((t) => { const A = lead.off[t], n = lead.days; console.log('| B2 首領位 → ' + t + ' 目標偏移平均（P*、O*、稅；含出缺 O* −1） | ' + [A.P / n, A.O / n, A.tax / n].map((x) => x.toFixed(3)).join('、') + '（日內合計最小 ' + lead.offMax[t][0] + '、最大 ' + lead.offMax[t][1] + '） | 性情平均 0（6.3）；|ΔP|、|ΔO| ≤ 0.5 |'); });
  Object.keys(lead.temper).forEach((id) => { const c = lead.temper[id], n = Object.values(c).reduce((a, b) => a + b, 0) || 1; console.log('| B2 ' + id + ' 在任日的性情（嚴／寬／貪／廉） | ' + ['yan', 'kuan', 'tan', 'lian'].map((k) => pc((c[k] || 0) / n)).join('／') + ' | 破曉職位 33／22／11／33% |'); });
}
console.log('| N1 現場位每 30 日變動（本表 field 共 ' + Object.keys(D.SEATS).filter((id) => D.SEATS[id].tier === 'field' && !D.SEATS[id].hidden).length + ' 位） | ' + f4(mean(acc.per30)) + ' 人 | 0.977（20 位） |');
console.log('| N1 死亡占換人 field／mid／street（近 480 日） | ' + ['field', 'mid', 'street'].map((t) => pc(acc.deathShare[t][0] / (acc.deathShare[t][1] || 1))).join('／') + ' | 40.0%／34.6%／40.5% |');
console.log('| N2 第 10 年各鎮人口／上限（平均、最小） | ' + C.TOWNS.map((t) => t + ' ' + pc(mean(acc.pop[t])) + '（' + pc(Math.min(...acc.pop[t])) + '）').join('、') + ' | 99.9／99.3／99.1／99.0／98.8% |');
console.log('| N2 第 10 年 50 歲以上（平均，P5–P95） | ' + pc(mean(acc.p50)) + '（' + pc(quant(acc.p50, 0.05)) + '–' + pc(quant(acc.p50, 0.95)) + '） | 25.2%（22.2–28.0%） |');
console.log('| N2 第 10 年年齡段 16–25／26–49／50–59／60–70／71+ | ' + acc.bands.map((b) => pc(b / acc.bandN)).join('／') + ' | 13.1／61.7／17.7／6.4／1.0% |');
console.log('| N3 第 1 年每日死亡（全域、含在任者） | ' + f4(mean(acc.y1d)) + ' | 0.1766 |');
console.log('| N3 第 1 年每日進窯外墳場 | ' + f4(mean(acc.y1g)) + ' | 0.1223 |');
console.log('| N3 10 年平均每日死亡 | ' + f4(mean(acc.allD)) + ' | 0.1817 |');
console.log('| N3 10 年平均每日進窯外墳場 | ' + f4(mean(acc.allG)) + ' | 0.1250 |');
console.log('| N3 第 10 年每日死亡 | ' + f4(mean(acc.y10d)) + ' | 0.1731 |');
console.log('| N3 只算居民：第 1 年／10 年 | ' + f4(mean(acc.y1r)) + '／' + f4(mean(acc.allR)) + ' | 0.1614／0.1663 |');
console.log('| N4 嚴格唯一撞名（第 10 年末在世） | ' + acc.dup + ' | 0 |');
console.log('| N4 同場景同姓（每 30 日進鎮一次） | ' + acc.sameSur + ' | 0 |');
console.log('| N4 改名（撞名重抽，全部種子合計） | ' + acc.renamed + ' | 396（200 seeds，路人見面前改名） |');
console.log('| N5 天星分號掌櫃名字為行商味（開局 2,000 種子） | ' + f4(star[0] / star[1]) + ' | 0.8285 |');
console.log('| N5 第 10 年在任者職位味（世襲） | ' + pc(acc.smell10[0] / acc.smell10[1]) + '（' + pc(acc.smell10H[0] / (acc.smell10H[1] || 1)) + '） | 43.6%（98.0%） |');
console.log('| N5 pres 過濾後最少可用名 | ' + minPool + ' | 49 |');
console.log('| N6 綽號：有職位者／居民 | ' + pc(nickSeat[0] / nickSeat[1]) + '／' + pc(nickRes[0] / nickRes[1]) + ' | 61.0%／29.9% |');
console.log('| N6 灰窯鎮 300 人全實體化：放棄率／改字形或改詞 | ' + pc(give / nickAll) + '／' + pc(fixN / nickAll) + ' | 0.32%／9.8%（占全部人） |');
console.log('| N7 8,000 人半輕半完整（字元） | ' + n7.toLocaleString() + ' | 854,170（判準 ≤1,500,000） |');
console.log('| N7 800 人全完整（字元） | ' + n7full.toLocaleString() + ' | 130,058 |');
const kidAll = Object.keys(acc.kid);
console.log('| CHILD-2 孩童人數／上限（每 30 日取樣，平均、最低） | ' + kidAll.map((t) => t + ' ' + pc(mean(acc.kid[t])) + '（' + pc(acc.kidMin[t]) + '）').join('、') + ' | 90–100% |');
console.log('| CHILD-2 每年長大（全域）、留下（頂外來名額＋認識的）比例 | ' + f4(acc.kidGrown / NS / ((DAYS + 30) / 120)) + ' 人／年、' + pc((acc.kidIn + acc.kidStay) / (acc.kidGrown || 1)) + ' | 10.8 人（只算灰窯原 108） |');
console.log('| CHILD-3 8,000 成人半輕半完整＋1,200 孩童全完整（字元） | ' + n7kid.toLocaleString() + ' | 手算 1,211,068（判準 ≤1,500,000） |');
console.log('| SEASON-6 職位一年空缺總日數（每種子平均；其中冬天） | ' + mean(acc.vac).toFixed(1) + '（' + mean(acc.vacW).toFixed(1) + '） | 對照組 AUDIT_SEASON=0；門檻：多 ≤ 10% |');
console.log('| 日結耗時（每日 tick，ms：平均／P99／最大） | ' + [mean(acc.tickMs), quant(acc.tickMs, 0.99), acc.tickMs.reduce((a, b) => Math.max(a, b), 0)].map((x) => x.toFixed(3)).join('／') + ' | — |');
