'use strict';
/* V2-E 鎮民的性情與背包、箱櫃、地上物。表讀舊版 SHL_DATA.FOLK（js/folk_data.js），背包規則照舊版 js/folk.js rawBag。
 * 背包是「人 × 天候日 × 時段」用世界種子算出來的；換時段時重算，再扣掉今天（05:00 起算）被拿走的（e.took），所以偷走的當天不會補回來。 */
const FK = SHL_DATA.FOLK;
// 舊版 js/hand_data.js ROB（第二版沒載入那個檔，數字照抄）：店裡的零錢、民宅的銀兩、民宅的家用品
const TILL = [10, 30], HOME_GOLD = [2, 10], HOME_ITEMS = ['bread', 'tea', 'salt', 'herb_zx'];

const strH = (s) => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.codePointAt(0), 16777619); return h >>> 0; };
// 世界種子：跟 render.js 的天候同一顆（還沒有就補一個，之後跟著存檔走）
const wseed = () => { if (S.seed == null) S.seed = (Math.random() * 4294967296) >>> 0; return S.seed >>> 0; };
const wr = (key, a, i) => SHL_TIME.hashK(wseed() ^ strH(key), a, i);
const folkSlot = (t) => SHL_TIME.wdayOf(t) * 4 + FK.PHASES.indexOf(SHL_TIME.phaseOf(t));

/* ---------- 性情 ---------- */
// 固定角色舊版沒有固定的外貌特徵（特徵是開新世界時抽的），所以沒寫性情的都照世界種子抽
const temperKey = (d) => d.temper || FK.TEMPERS[Math.floor(wr('temper:' + d.id, 0, 0) * FK.TEMPERS.length)];
function temperOf(e) { return e && e.k === 'npc' ? FK.TEMPER[temperKey(DEF[e.def])] : ''; }   // 給面板：例如「和氣」
// 性情係數：p 對他下手的成功率、d 被他發現的機率、s 身上的銀兩
const folkMul = (e, k) => (e.k === 'npc' && (FK.MUL[temperKey(DEF[e.def])] || {})[k]) || 1;
const purseText = (n) => FK.STR.purse.replace('{w}', FK.PURSE.find(x => n <= x[0])[1]);

/* ---------- 背包 ---------- */
// 第 sl 個時段身上本來有什麼：{ gold, inv }
function folkBag(d, sl) {
  const T = FK.BAG[d.job] || FK.BAG.drifter, ix = ((sl % 4) + 4) % 4;
  let e = T[FK.PHASES[ix]], s0 = sl; if (e.same) { s0 = sl - ix + FK.PHASES.indexOf(e.same); e = T[e.same]; }
  const u = (i) => wr('bag:' + d.id + (d.pid ? '#' + d.pid : ''), s0, i), M = FK.MUL[temperKey(d)] || {}, inv = [], cap = d.job === 'kid' ? FK.KID_ITEMS : FK.MAX_ITEMS;
  let gold = Math.round((e.s[0] + Math.floor(u(0) * (e.s[1] - e.s[0] + 1))) * (M.s || 1));
  if (d.shop) gold += TILL[0] + Math.floor(u(99) * (TILL[1] - TILL[0] + 1));   // 店主另外帶店裡的零錢
  e.it.forEach((x, j) => {
    if (inv.length >= cap || u(1 + 3 * j) >= x[1]) return;
    const id = x[0] === '$season' ? FK.SEASON_HERB[Math.floor(u(3 + 3 * j) * FK.SEASON_HERB.length)] : x[0];
    // shortcut: 舊表有 11 樣物品在 craft_data.js（第二版沒載入，ITEMS 裡沒有）就跳過，背包比舊版薄；載入那個檔後自動補上
    if (!ITEMS[id] || inv.some(r => r.id === id)) return;
    inv.push({ id, n: x[2] + Math.floor(u(2 + 3 * j) * (x[3] - x[2] + 1)) });
  });
  return { gold, inv };
}
// 重算這個人身上的東西（扣掉今天被拿走的）。送給他的東西、他賺到的錢換時段就不算了
function refreshBag(e) {
  if (DEF[e.def].road) return;   // 路上的行商帶的是天星的貨，不照職業換（black.js）
  const sl = folkSlot(S.t), wd = Math.floor(sl / 4), b = folkBag(DEF[e.def], sl);
  if (!e.took || e.took.d !== wd) e.took = { d: wd, it: {}, g: 0 };
  e.gold = Math.max(0, b.gold - e.took.g);
  e.inv = b.inv.map(r => ({ id: r.id, n: r.n - (e.took.it[r.id] || 0) })).filter(r => r.n > 0);
}
function noteTake(e, id, n) { const t = e.took; if (e.k !== 'npc' || !t) return; if (id === 'gold') t.g += n; else t.it[id] = (t.it[id] || 0) + n; }
function folkTick() { const sl = folkSlot(S.t); if (S.folkSl === sl) return; S.folkSl = sl; for (const e of S.ents) if (e.k === 'npc' && !e.dead) refreshBag(e); }

/* ---------- 回禮（好感夠高時送的）：照職業；有店的送自己店裡的東西 ---------- */
const AFF_GIFT = {};
const GIFT_JOB = { hunter: ['ration', 2], herb: ['herb_zx', 3], miner: ['ore_cu', 1], soldier: ['pot_hp', 1], trader: ['salt', 2], drifter: ['bread', 2], kid: ['yam', 1] };
NPCS.forEach(d => { AFF_GIFT[d.id] = GIFT_JOB[d.job] || GIFT_JOB.drifter; });
Object.assign(AFF_GIFT, { np_qian: ['bag_travel', 1], np_liu: ['ration', 3], np_baizhu: ['pot_hp', 2], np_shigan: ['blade_short', 1], np_pijiang: ['belt', 1], np_yabo: ['pot_zx', 2] });

/* ---------- 箱櫃與地上物（buildWorld 時呼叫，還沒有存檔、沒有種子：用位置算的固定雜湊挑） ---------- */
const ownerOf = (z) => NPCS.find(d => d.bed && BIN[K(d.bed[0], d.bed[1])] === z);
const jobItems = (job) => { const out = []; for (const p of Object.values(FK.BAG[job] || {})) for (const r of p.it || []) if (ITEMS[r[0]] && !out.includes(r[0])) out.push(r[0]); return out; };
const pickN = (pool, n, salt) => pool.filter((r, i) => pool.findIndex(q => q[0] === r[0]) === i).sort((a, b) => strH(salt + a[0]) - strH(salt + b[0])).slice(0, n);
// 這棟建築的東西可以從哪裡挑：[物品, 數量或 [下, 上]]
function goodsOf(z) {
  const b = BLD[z], d = ownerOf(z), sh = SHOPS[b.id], job = jobItems(d ? d.job : 'drifter').map(id => [id, [1, 2]]);
  return sh ? sh.stock.map(([id, n]) => [id, [1, Math.min(3, n)]]).concat(job) : HOME_ITEMS.map(id => [id, [1, 2]]).concat(job.filter(r => !HOME_ITEMS.includes(r[0])));
}
function contItems(z, x) {
  x = x || {};
  if (x.evid || x.free) return [];                 // 證物箱留給第 2 批；客房的櫃子是玩家的
  if (x.holy) return [['gold', [5, 30]]];          // 香油錢
  const salt = 'cont' + z, g = goodsOf(z);
  if (SHOPS[BLD[z].id]) return pickN(g, 4, salt); // 店裡的箱櫃：貨表上的東西（加上屋主職業的）
  return pickN(g.slice(0, HOME_ITEMS.length), 2, salt).concat(pickN(g.slice(HOME_ITEMS.length), 1, salt), [['gold', HOME_GOLD]]);
}
const ownerName = (z) => { const d = ownerOf(z); return SHOPS[BLD[z].id] && d ? d.n : BLD[z].n; };

function groundItems() {
  GITEM_INIT.length = 0;
  const near = (x, y, os) => DIRS.some(([dx, dy]) => os.includes(OB[K(x + dx, y + dy)]));
  const fix = (n) => Array.isArray(n) ? n[0] : n;
  // 有主的：店裡櫃台（鐵鋪沒有櫃台，用鐵砧）、桌子附近；棚戶裡床邊、盆栽邊
  BLD.forEach((b, z) => {
    if (b.map) return;   // 別張圖的鎮不擺（渡陰關只有箱櫃）
    const home = b.id.startsWith('hut'); if (!home && !SHOPS[b.id]) return;   // 鎮衙、廟不擺
    const by = home ? [O.BED, O.POT] : [O.COUNTER, O.TABLE, O.ANVIL], spots = [];
    for (let y = b.y + 1; y < b.y + b.h - 1; y++) for (let x = b.x + 1; x < b.x + b.w - 1; x++) if (!OB[K(x, y)] && BIN[K(x, y)] === z && near(x, y, by)) spots.push([x, y]);
    spots.sort((p, q) => strH(b.id + p) - strH(b.id + q));
    const its = home ? pickN(goodsOf(z), 1, 'g' + z).concat([['gold', [1, 3]]]) : pickN(goodsOf(z), b.id === 'hy_inn' ? 3 : 2, 'g' + z);
    its.forEach(([id, n], i) => { if (spots[i]) GITEM_INIT.push({ x: spots[i][0], y: spots[i][1], id, n: fix(n), z }); });
  });
  // 野外：無主的，丟在地點附近最近的空地
  for (const [id, n, x0, y0] of [['blade_rust', 1, 12, 70], ['hide', 1, 17, 73], ['ore_fe', 2, 62, 65], ['pig_iron', 1, 70, 64], ['wood', 2, 21, 55], ['tinder', 1, 86, 58]]) {
    for (let r = 0, done = false; r < 6 && !done; r++) for (let y = y0 - r; y <= y0 + r && !done; y++) for (let x = x0 - r; x <= x0 + r && !done; x++) {
      if (!inb(x, y) || OB[K(x, y)] || GR[K(x, y)] === G.WATER || ZN[K(x, y)] >= 0) continue;
      GITEM_INIT.push({ x, y, id, n, z: -1 }); done = true;
    }
  }
}
