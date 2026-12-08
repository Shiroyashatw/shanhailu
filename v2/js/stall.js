'use strict';
/* V2-O 野徑岔口的黑攤：攤子、攤主（people.js 的 stall_heitan）、收贓、本地貨的每日上限、打開無主包袱。
 * 規則照舊版 js/black.js 的 buysHere（stall 那一格）、afterSell，js/wild.js 的 buyMult、capQty、afterSell、open；
 * 數字照 black_data.js（D.BLACK 沒載入，照抄）與 wild_data.js（SHL_DATA.WILD，已載入）。交易本體在 trade.js，店在 items.js 的 SHOPS.heitan_0。 */
Object.assign(O, { BSTALL: 88, BSTALL_R: 89, BEDROLL: 90 });
ODEF[O.BSTALL] = { n: '岔口黑攤', b: true, s: false, l: 0, t: '岔口邊上鋪一塊布，什麼貨都有。攤主不問你是誰，只問你帶了什麼。' };   // 舊版 YJ-03 的 visit
ODEF[O.BSTALL_R] = Object.assign({}, ODEF[O.BSTALL]);   // 攤子右半格（沒有圖，同 O.WIDE）
ODEF[O.BEDROLL] = { n: '鋪蓋', b: false, s: false, l: 0, t: '攤子後面的地上捲著一床鋪蓋，用石頭壓著。' };
const STALL = [80, 55], STALL_BED = [79, 53], STALL_NPC = 'stall_heitan';   // 攤子左半格（右半在 x+1）；離逃兵的破棚 (88,57) 十格

// 舊版 black_data.js：渠道倍率 CH.stall 0.50；暗買主 DRUG：藥鋪收價 ×1.15 再 ×1.3，收金創藥水、解毒散（資匪）
const BLACK = { stall: 0.5, drug: 1.15 * 1.3, drugItems: ['pot_hp', 'antidote'] };
// 舊版 wild_data.js LOCS.chakou.shops.heitan_0：本地貨（無主包袱、軍牌）×1.3，每天最多收 60 兩
const LOCAL = SHL_DATA.WILD.LOCS.chakou.shops.heitan_0, LOCAL_M = SHL_DATA.WILD.N.local;
// 舊版 black_data.js 補進善惡表的「資匪」（中惡）；第二版沒載入那支檔，照抄
DEED.aid_bandit = { cls: 'evil', base: 8 }; DEED_N.aid_bandit = '資匪';

function stallPlace() { OB[K(STALL[0], STALL[1])] = O.BSTALL; OB[K(STALL[0] + 1, STALL[1])] = O.BSTALL_R; OB[K(STALL_BED[0], STALL_BED[1])] = O.BEDROLL; }
// 撞到攤子：攤主在攤邊就跟他說話（睡著也一樣，面板會給「叫醒」）
const stallKeeper = () => S.ents.find(x => x.def === STALL_NPC && !x.dead && Math.abs(x.x - STALL[0] - .5) + Math.abs(x.y - STALL[1]) <= 3);   // 攤主在攤子邊上（hint.js 也用）
function stallBump() {
  const e = stallKeeper();
  if (e) return UI.interact(e);
  log(ODEF[O.BSTALL].t + '攤主不在。');
}

/* ---------- 收購（trade.js buysMult、sell 呼叫） ---------- */
// 舊版 buysHere 的 stall：有記號（第二版的贓物）0.50；超量的違禁品 0.50；金創藥水、解毒散 ×1.495；本地貨 ×1.3（wild.js buyMult）；其餘不收
// 後巷的暗買主、貨郎也是收贓的（SHOPS 的 dark、ped），各照各的（black.js）
// shortcut: 熟面以上的本地貨加價、行會的黑買主（軍需、自煉藥、兵器、獸跡）都沒有，等那些系統搬過來再加
function stallBuys(it, sh) {
  if (SHOPS[sh].ped) return pedBuys(it);
  if (SHOPS[sh].dark) return darkBuys(it);
  if (it.st) return BLACK.stall;
  if (CONTRA.includes(it.id)) return cargo().qx ? BLACK.stall : 0;
  if (BLACK.drugItems.includes(it.id)) return BLACK.drug;
  return LOCAL.local.includes(it.id) ? LOCAL_M : 0;
}
const stallLocal = (it) => !it.st && LOCAL.local.includes(it.id);
// 本地貨今天還能賣幾件（其他東西不限，回 Infinity）
function stallLeft(sh, it, p) {
  if (SHOPS[sh].ped) return Math.floor(pedLeft() / p);   // 貨郎一天最多收 60 兩
  if (SHOPS[sh].fence && !it.st && CONTRA.includes(it.id)) return cargo().qx;   // 違禁品只收超量的那幾件
  if (!SHOPS[sh].fence || !stallLocal(it)) return Infinity;
  const c = S.stall && S.stall.d === day() ? S.stall.n : 0;
  return Math.floor(Math.max(0, LOCAL.cap - c) / p);
}
// 成交之後（舊版 afterSell）：贓物記「收贓成交」、兩樣藥記「資匪」，一次交易記一次；本地貨記今天收了多少
function stallSold(sh, it, k, p) {
  if (!SHOPS[sh].fence) return;
  if (SHOPS[sh].ped) { pedPaid(p * k); if (it.st) lawDeed('fence_sell', false); return; }   // 貨郎不報官，賣贓照樣是收贓成交
  if (it.st || CONTRA.includes(it.id)) { lawDeed(it.st ? 'fence_sell' : 'contra_sell', false); if (!SHOPS[sh].dark) fenceDeal(); }   // 黑攤熟了會引薦暗買主（black.js）
  else if (SHOPS[sh].dark) lawDeed('fence_sell', false);   // 暗藥（暗買主只收這三樣以外的贓與違禁）
  else if (BLACK.drugItems.includes(it.id)) lawDeed('aid_bandit', false);
  else if (stallLocal(it)) { if (!S.stall || S.stall.d !== day()) S.stall = { d: day(), n: 0 }; S.stall.n += p * k; }
}
const stallNote = (sh) => SHOPS[sh].ped ? `；貨郎什麼都收七成（贓物、暗藥五成），今天還收 ${pedLeft()} 兩` : SHOPS[sh].dark ? '；收贓六成四、超量的鹽鐵七成七、蒙汗藥與兩樣散照收價' : `；收贓五成，${LOCAL.local.map(id => ITEMS[id].n).join('、')} ×${LOCAL_M}（今天還收 ${Math.max(0, LOCAL.cap - (S.stall && S.stall.d === day() ? S.stall.n : 0))} 兩）`;

/* ---------- 無主包袱（舊版 wild.js open：照打開那天＋第幾個打開的，世界擲骰） ---------- */
// shortcut: 第二版只撿得到凡品包袱（暗記要追蹤 50 的採集點，還沒做），良品表 PACK.blue 用不到
function openPack(idx) {
  const it = P.inv[idx]; if (!it || it.id !== 'road_pack') return;
  const T = SHL_DATA.WILD.PACK.white, tot = T.reduce((a, r) => a + r[2], 0);
  S.opened = S.opened || 0;
  let u = wr('wild:pack', day(), S.opened++) * tot, row = T[T.length - 1];
  for (const r of T) { u -= r[2]; if (u < 0) { row = r; break; } }
  const st = it.st; removeItem(idx, 1);
  let got;
  if (row[0] === '$') { P.gold += row[1]; got = `銀兩 ${row[1]} 兩`; }
  else { addItem(row[0], row[1], st); got = `${ITEMS[row[0]].n} ×${row[1]}`; }   // 偷來的包袱，裡面的東西也算贓物
  log(fill(SHL_DATA.WILD.STR.open, { name: ITEMS.road_pack.n, got }), 'good'); UI.refresh();
}

/* ---------- 畫（art_town.js buildTownSprites 呼叫） ---------- */
function buildStallSprites() {
  const shadow = (g, x, y, w) => { R(g, 'rgba(20,16,30,.2)', x + 1, y - 1, w - 2, 1); R(g, 'rgba(20,16,30,.24)', x, y, w, 2); R(g, 'rgba(20,16,30,.2)', x + 1, y + 2, w - 2, 1); };
  // 包袱：一塊布兜起來、頂上打結
  const bundle = (g, x, y, w, h, c) => {
    R(g, OUT, x, y + 1, w, h - 1); R(g, OUT, x + 1, y, w - 2, h + 1);
    R(g, c, x + 1, y + 1, w - 2, h - 1); R(g, shade(c, 1.2), x + 1, y + 1, w - 3, 1); R(g, shade(c, .75), x + 1, y + h - 1, w - 2, 1);
    const kx = x + (w >> 1) - 1; R(g, OUT, kx - 1, y - 2, 4, 3); R(g, shade(c, .85), kx, y - 1, 2, 2); R(g, shade(c, 1.25), kx - 1, y - 1, 1, 1);
  };
  // 黑攤：兩根歪柱子高高撐一片補丁破布（攤主站在棚下、板後），一張板擱在兩個木架上，板上、地上幾個包袱和一只陶罐；寬兩格、高出上面一格半
  defObj(O.BSTALL, 32, 46, 1, 1, (g) => {
    for (const [x, t] of [[1, 3], [28, 6]]) { R(g, OUT, x, t, 3, 44 - t); R(g, '#6b4a2c', x + 1, t + 1, 1, 42 - t); R(g, '#86603a', x + 1, t + 1, 1, 2); }   // 柱子（左高右低）
    for (let x = 0; x < 32; x++) {   // 破布棚：深色粗布，幾塊補丁，下緣撕成一條條
      const y0 = 1 + Math.round(x * .1), y1 = y0 + 5 + (h2(x, 3, 88) * 3 | 0);
      R(g, OUT, x, y0 - 1, 1, 1);
      for (let y = y0; y < y1; y++) {
        const patch = (x > 6 && x < 12 && y < y0 + 4) ? '#7a5a3a' : (x > 19 && x < 24 && y > y0 + 1) ? '#6a3a34' : null;
        R(g, patch || (y === y0 ? '#6e6a78' : (x * 3 + y) % 5 ? '#4e4a5a' : '#3e3a4a'), x, y, 1, 1);
      }
      R(g, OUT, x, y1, 1, 1); if (x % 4 === 1) R(g, '#3a3644', x, y1 + 1, 1, 2);
      if (SEASON === 3) { R(g, '#eef3f6', x, y0 - 1, 1, 2); if (h2(x, 5, 88) > .6) R(g, '#c4d0da', x, y0 + 1, 1, 1); }   // 冬：棚頂積雪
    }
    for (const x of [7, 11, 19, 24]) R(g, '#2a2633', x, 3, 1, 4);   // 補丁的縫線
    g.translate(0, 4); shadow(g, 1, 39, 30);   // 棚下的東西往下挪，攤主的頭露在棚下
    // 木架與板
    for (const x of [5, 25]) { R(g, OUT, x - 1, 27, 4, 13); R(g, '#5a3e26', x, 28, 2, 11); R(g, '#7a5634', x, 28, 1, 11); }
    R(g, OUT, 2, 24, 28, 5); R(g, '#9a7448', 3, 25, 26, 3); R(g, '#b88e5c', 3, 25, 26, 1); R(g, '#6e4e2e', 3, 27, 26, 1);
    // 板上：三個包袱、一只陶罐；板下地上再一個
    bundle(g, 4, 20, 7, 5, '#9a8a66'); bundle(g, 12, 21, 6, 4, '#5a6a7a'); bundle(g, 23, 20, 6, 5, '#8a5a4a');
    R(g, OUT, 18, 19, 5, 6); R(g, '#a86a44', 19, 20, 3, 5); R(g, '#c98a5a', 19, 20, 1, 4); R(g, OUT, 19, 18, 3, 1);
    bundle(g, 13, 35, 8, 5, '#6a5a44');
  });
  OBJSPR[O.BSTALL].ox = 0;
  // 鋪蓋：草蓆上一床捲起來的舊被，頭那邊壓一塊石頭
  defObj(O.BEDROLL, 16, 10, 1, 1, (g) => {
    shadow(g, 1, 8, 14);
    R(g, '#6a5a3a', 1, 4, 14, 5); R(g, '#7e6c48', 1, 4, 14, 1); for (let x = 2; x < 15; x += 3) R(g, '#5a4a30', x, 5, 1, 4);   // 草蓆
    R(g, OUT, 4, 2, 10, 6); R(g, '#5a4e6a', 5, 3, 8, 4); R(g, '#71668a', 5, 3, 8, 1); R(g, '#433a52', 8, 3, 1, 4); R(g, '#7a4a44', 10, 4, 2, 2);   // 舊被、補丁
    R(g, OUT, 0, 3, 4, 4); R(g, '#8a8a92', 1, 4, 2, 2); R(g, '#b0b0b8', 1, 4, 1, 1);   // 壓的石頭
  });
  if (SEASON === 3) for (const id of [O.BSTALL, O.BEDROLL]) for (const fs of OBJSPR[id].v) for (const c of fs) snowCap(c, id);
}
