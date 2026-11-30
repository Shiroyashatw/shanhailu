/* 《山海錄》DEV-HAND 對人下手粗算（SPEC-EVIL 第 17 節 E-7、E-4 的綁票那一半）
 * 用法：node tools/sim_hand.js [次數=20000]
 * 不開瀏覽器：讀 js/hand_data.js 的真常數；玩法是假設的（見各段註解），擲骰用種子亂數。
 *   E-7 綁人的期望收益：灰窯街上白天下藥綁一個居民 → (a) 走私鹽道扛到後巷賣牙行；(b) 扛到岔口綁著等當天黑夜勒贖（DEV-FIX9 九 3；原本隔日黑夜）。
 *       每小時收益對照委託 9 兩/小時；蒙汗藥一份算原料 18 兩（SPEC-DARK 8.1）。
 *   E-4（綁票那一半）：匪勢 ≥ 40 時世界綁票的頻率。
 */
'use strict';
const path = require('path');
const JS = path.join(__dirname, '../js');
const RUNS = +(process.argv[2] || 20000);
global.window = { SHL_DATA: {} };
require(path.join(JS, 'data.js'));
require(path.join(JS, 'hand_data.js'));
const C = global.window.SHL_DATA.HAND;
const DOSE = 18, QUEST = 9;
function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const r = rng(20261130);
const r1 = (x) => Math.round(x * 10) / 10;

// 下藥：身法 10、偷竊 0、陌生人 → 0.45；失敗就換一個人再試（每次一份藥、0.5 小時）
function knock() { let doses = 0, h = 0; for (;;) { doses++; h += 0.5; if (r() < C.DRUG.a) return { doses, h }; } }
// 扛著走 hours 小時（醒了每小時 C.WAKE.breakP 掙脫），一醒就補藥（24 小時內最多 3 份）；回 { ok, doses }
function carry(hours, wake0, p0, doseLog) {
  let wake = wake0, doses = 0;
  for (let t = 1; t <= hours; t++) {
    if (t > wake) {
      const recent = doseLog.filter((x) => t - x < 24).length;
      if (recent < C.WAKE.redoseMax) { doses++; doseLog.push(t); wake = t + C.WAKE.drug; }
      else if (r() < p0) return { ok: false, doses, t };
    }
  }
  return { ok: true, doses };
}
const BAND = { normal: 0.82, heavy: 0.6 };
const LOOSE = Object.values(C.LOOSE), LOOSE_AVG = LOOSE.reduce((a, b) => a + b, 0) / LOOSE.length;

// (a) 賣牙行：灰窯 → 岔口 1 → 藏鹽谷 0.5 → 鹽驢棚 1.5 → 後巷 1 ＝ 4 小時（私鹽道；不進城門）
function sell(band) {
  const k = knock(), walk = Math.ceil(4 / BAND[band]), log = [0];
  const c = carry(walk, C.WAKE.drug, C.WAKE.breakP, log);
  const money = c.ok ? LOOSE_AVG : 0, cost = (k.doses + c.doses) * DOSE, hours = k.h + walk;
  return { ok: c.ok, net: money - cost, hours };
}
// (b) 勒贖：灰窯 → 岔口 1 小時；12:00 綁、當天 22:00 交錢：中間約 10 小時綁在露宿點（每小時掙脫 0.1、昏著不掙脫）
const WAIT = 10; // 九 3 以前是隔日 22:00＝33
function ransom(band, i) {
  const k = knock(), walk = Math.ceil(1 / BAND[band]), log = [0];
  const c1 = carry(walk, C.WAKE.drug, C.WAKE.breakP, log); if (!c1.ok) return { ok: false, net: -(k.doses + c1.doses) * DOSE, hours: k.h + walk };
  const wait = WAIT - walk;
  const shifted = log.map((x) => x - walk);
  const c2 = carry(wait, Math.max(0, C.WAKE.drug - walk), C.WAKE.tiedP, shifted);
  const doses = k.doses + c1.doses + c2.doses, n = C.RANSOM.resident[i], rep = C.RANSOM.report.kin + C.RANSOM.report.perStep * i;
  const paid = c2.ok && r() >= rep;
  return { ok: paid, net: (paid ? n : 0) - doses * DOSE, hours: k.h + WAIT, escaped: !c2.ok, rep: c2.ok && !paid };
}
function run(fn) { let net = 0, h = 0, ok = 0, esc = 0, rep = 0; for (let i = 0; i < RUNS; i++) { const x = fn(); net += x.net; h += x.hours; ok += x.ok ? 1 : 0; esc += x.escaped ? 1 : 0; rep += x.rep ? 1 : 0; } return { ok: r1(100 * ok / RUNS) + '%', net: r1(net / RUNS), perHour: r1(net / h), hours: r1(h / RUNS), escaped: r1(100 * esc / RUNS) + '%', reported: r1(100 * rep / RUNS) + '%' }; }

console.log('E-7 綁人的期望（每次；蒙汗藥一份 ' + DOSE + ' 兩；委託 ' + QUEST + ' 兩/小時）');
['normal', 'heavy'].forEach((b) => console.log('  賣牙行（' + (b === 'normal' ? '常態重負 ×0.82' : '超載 ×0.6') + '）', JSON.stringify(run(() => sell(b)))));
[0, 1, 2].forEach((i) => console.log('  勒贖 ' + C.RANSOM.resident[i] + ' 兩（常態重負）', JSON.stringify(run(() => ransom('normal', i)))));
const W = C.WORLD_SNATCH;
console.log('E-4 世界綁票：匪勢 ≥ ' + W.b + ' 時每 ' + W.every + ' 日 ' + W.p + ' → 每日 ' + r1(1000 * W.p / W.every) / 1000 + '、一年（120 日）約 ' + r1(120 / W.every * W.p) + ' 人；匪勢 < ' + W.b + ' 時 0');
