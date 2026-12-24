'use strict';
/* 第 42 批 2A 一趟：在鎮裡／在外、這一趟的狀態與收穫、回來結一句、「行程」頁（角色面板）、資訊列「這一趟」、地城名冊 TP_DUN、險度 tpRisk。
 * 給別項的介面寫在 docs/specs/batch42/api_2A.md。存檔兩個欄位（舊存檔沒有＝在鎮裡、沒有紀錄；人其實在外面就當場開一趟）：
 *   S.trip  在外才有：{ t0 出門的時刻, from 從哪個鎮出來（不知道＝''）, maps [到過的圖], dun { 地城代號: 到過最深第幾層 }, kills 打倒幾個,
 *           boss [打倒的首領（怪代號）], haul [{ id, q, st, lk, n }] 這一趟到手的, got 撿到過東西, low 最低生命比例, fell 倒下了 }
 *   S.trips 最近 TP_N.KEEP 趟，新的在前：{ t0, t1, from, to, maps, dun, kills, boss, val 帶回值幾兩, top [[代號, 份數]], wn 身上幾處傷, low, fell } */

/* ---------- 數字（第三波 2J 實走再調） ---------- */
const TP_N = {
  MIN_MIN: 120,        // 不到 2 小時、沒打架、沒撿東西的一趟不算（總設計）
  KEEP: 12,            // 行程頁留最近 12 趟（總設計）
  TOP: 3,              // 一趟記收穫的前幾樣（行程頁、提示框）
  EQ_SELL: 0.6,        // 裝備照店裡的收法六成（trade.js sellPrice）
  RISK: [0.35, 1.0],   // 一場平均掉的命 ÷ 現在的生命：不到 0.35 穩、不到 1 吃力、再多凶險（2J：上限 0.8→1，鎮上那一檔去裂口、古塚整趟模擬九成回得來，不該是凶險）
  BOSS_W: 0.7          // 首領那一場打個七折（打不打首領可以選；一般的怪躲不掉）。2J 實走：0.5 時鴟巢穴、無皋水府標「吃力」，帶鎮上那一檔進去回不來，改 0.7 才標「凶險」
};
const TP_RISK_N = ['穩', '吃力', '凶險'];

/* ---------- 在鎮裡／在外 ---------- */
// 有 MAPS[圖].town 的七張照律法的鎮範圍（world.js inTown）；其他有鎮的圖在這裡：圖 → { n 鎮名, r [[x0, y0, x1, y1] 含邊] }
// 範圍照各圖 areas 那一處的框（[名, 中心 x, 中心 y, 半寬, 半高]）；只收鎮、城、國，路邊的小村落不算（回來是為了看診、脫手、歇宿）。
// 溪口村不收：只在教學裡來（教學中不算出門），整張圖能走的都是村子
const TP_TOWN = {
  qingqiu: { n: '青丘鎮', r: [[38, 19, 76, 43]] },
  yanzhou: { n: '炎州鎮', r: [[26, 17, 78, 39]] },
  zhaoyao: { n: '招搖鎮', r: [[39, 29, 81, 53], [82, 33, 94, 55]] },   // 鎮與招搖港
  heishui: { n: '黑水渡', r: [[32, 18, 84, 54], [32, 58, 84, 70]] },   // 水上的城、碼頭（異國人的角落在城框裡）
  qigong: { n: '奇肱國', r: [[42, 23, 102, 57], [87, 32, 105, 48]] },  // 城與碼頭（外人客棧在碼頭）
  sanshen: { n: '三身國', r: [[30, 12, 82, 56], [45, 2, 67, 20]] }     // 三身城與碼頭
};
function tpTownName() { const M = MAPS[mapId()]; return M.town ? M.town.name : TP_TOWN[mapId()] ? TP_TOWN[mapId()].n : ''; }
function tpHome() {
  if (!S || !P) return true;
  if (typeof homeHere === 'function' && homeHere()) return true;   // 自己的家（home.js）
  const M = MAPS[mapId()]; if (!M.out) return false;   // 地城與各處室內圖都算在外
  if (M.town && inTown(P.x, P.y)) return true;
  return !!TP_TOWN[mapId()] && TP_TOWN[mapId()].r.some(r => inR4(r, P.x, P.y));
}
let TP_FROM = '';   // 最近一次站在哪個鎮（出門時記進 S.trip.from）

/* ---------- 地城名冊 ---------- */
// 每一座：n 名字, map 洞口在哪張圖, at 洞口 [x, y], maps 每一層的圖（第 1 層起）, floors 幾層, f() 現在在第幾層（不在裡面＝0）,
// boss() 這一輪首領倒了沒（讀那座地城自己的狀態）, bossAt 那個首領在第幾層（沒寫＝最底層）, groups 裡頭一群一群的怪 [[怪代號…]…], lords 首領, dark 暗, cold 冷（去那裡要禦寒）,
// poison 有毒, fog 有霧（紅霧、瘴氣、侵蝕）, only 只有這裡才有的東西, reset 幾天一輪（0＝不換輪）, mons 怪（groups 攤平、去重）
const tpPool = (p) => Object.values(p || {}).flat();
const tpEnts = (m) => (mapId() === m ? S.ents : (S.maps && S.maps[m] && S.maps[m].ents) || []);
const tpKilled = (m) => tpEnts(m).some(e => e.boss && e.dead && e.k === 'mon');
const tpCyc = (n) => Math.floor((S.t - 360) / 1440 / n);
const TP_DUN = {};
function tpDunAdd(id, d) {
  const D = Object.assign({ floors: d.maps.length, bossAt: d.maps.length, groups: [], lords: [], dark: true, cold: false, poison: false, fog: false, only: [], reset: 0 }, d);
  if (!D.f) D.f = () => D.maps.indexOf(mapId()) + 1;
  D.only = D.only.filter(i => ITEMS[i]);
  D.mons = [...new Set(D.groups.flat().concat(D.lords))].filter(m => FOE[m]);
  D.poison = D.poison || D.mons.some(m => (FOE[m].pat || []).includes('poison'));
  TP_DUN[id] = D; return D;
}
tpDunAdd('guyao', { n: '亂葬古窯', map: 'wild', at: GY_MOUTH, maps: ['guyao1', 'guyao2'], groups: tpPool(GY.pool), lords: GY.boss.foes, only: [GY.boss.scroll], reset: 1,
  boss: () => !!S.dun && S.dun.c === dunCycle() && tpKilled('guyao2') });
tpDunAdd('tomb', { n: '無名古塚', map: 'fuzhao', at: GZ.door, maps: ['tomb1', 'tomb2', 'tomb3'], groups: tpPool(GZD.pool), lords: GZD.boss.foes, poison: true, fog: true, only: ['relic_lo', 'relic_mid', 'relic_hi'], reset: GZ_SZ.reset,
  boss: () => { const t = S.grave && S.grave.tomb; return !!t && t.c === tombCycle() && tpKilled('tomb3'); } });   // 瘴氣、屍毒刺（DUN_TRAPS）
tpDunAdd('jiku', { n: '沉淵祭窟', map: 'fuzhao', at: JK_MOUTH, maps: ['jiku1', 'jiku2', 'jiku3', 'jiku4'], bossAt: 3, groups: tpPool(JKD.pool), lords: JKD.boss.foes, poison: true, fog: true, only: [JKD.boss.scroll, JKD.boss.extra[0]], reset: JK_SZ.reset,
  boss: () => !!S.jk && S.jk.c === jkCycle() && !!(S.jk.st[3] && S.jk.st[3].open) });   // 瘴氣陷阱、毒藤
tpDunAdd('rift', { n: '酉神裂口', map: 'nanhuang', at: NH_GATE_AT, maps: ['rift1', 'rift2', 'rift3', 'rift4', 'rift5', 'rift6'], bossAt: RK_CORE, groups: tpPool(RKD.pool), lords: RKD.boss.foes, fog: true, only: [RKD.boss.extra[0]], reset: RK_SZ.reset,
  boss: () => !!S.rk && S.rk.c === rkCycle() && !!(S.rk.st[RK_CORE] && S.rk.st[RK_CORE].open) });   // 紅霧（侵蝕）
tpDunAdd('bsxd', { n: '凍兵道', map: 'danhu', at: BSXD_AT, maps: ['bsxd1', 'bsxd2', 'bsxd3'], groups: tpPool(BSXD.pool), lords: BSXD.boss.foes, cold: true, only: ['bsx_jia', 'bsx_qi', 'bsx_sui'], reset: BSXD_SZ.reset,
  boss: () => !!S.bsx && !!S.bsx.dun && S.bsx.dun.boss === bsxdCycle() });
tpDunAdd('bsxz', { n: '子神裂口', map: 'hanyuan', at: HYN_RIFT, maps: ['bsxz'], groups: [['bsx_rats', 'bsx_rats'], ['bsx_mangyou']], lords: ['bsx_zishen'], cold: true, only: ['bsx_zigu', 'bsx_shumu'],
  boss: () => !!(S.bsx && S.bsx.rift && S.bsx.rift.boss) });   // 打倒一次就不再起來
tpDunAdd('dsxsd', { n: '十二神道', map: 'miaoqun', at: DSX_SD.in, maps: ['dsxsd1', 'dsxsd2', 'dsxsd3'], groups: tpPool(DSX_SD.pool), lords: ['dsx_wuming'], only: ['dsx_vessel'], reset: DSX_SD.reset,
  boss: () => { const t = S.dsx && S.dsx.sd; return !!t && t.c === sdCycle() && !!(t.boss || t.named); } });   // 念出名字讓祂坐回去也算清了
tpDunAdd('dsxsf', { n: '無皋水府', map: 'zhendong', at: DSX_SF.mouth, maps: ['dsxsf1'], groups: [['dsx_leech'], ['dsx_snail'], ['dsx_leech', 'dsx_snail']], lords: ['dsx_ni'], cold: true, only: ['dsx_shuiyi', 'dsx_pearl', 'dsx_loot'], reset: DSX_SF.reset,
  boss: () => { const t = S.dsx && S.dsx.sf; return !!t && t.c === sfCycle() && tpKilled('dsxsf1'); } });   // 下雨要游水，會冷
tpDunAdd('nsatz', { n: '塗山狐塚', map: 'qingqiu', at: NSA_TZ_MOUTH, maps: ['nsatz1', 'nsatz2', 'nsatz3'], groups: tpPool(NSA_TZ_POOL), lords: ['nsa_tzlord'], only: ['nsa_fur', 'nsa_pearl'], reset: NSA.tzReset,
  boss: () => { const t = S.nsa && S.nsa.tz, c = tpCyc(NSA.tzReset); return !!t && (t.kill === c || t.calm === c); } });   // 上供請塚主安靜也算
tpDunAdd('nsald', { n: '熔道', map: 'yanzhou', at: [8, 41], maps: ['nsald'], groups: [['nsa_lizard', 'nsa_lizard'], ['nsa_slag'], ['nsa_bat', 'nsa_bat']], lords: ['nsa_huodou'], dark: false, only: ['nsa_cujing', 'nsa_dihuo', 'nsa_glove'], reset: NSA.ldReset,
  boss: () => { const t = S.nsa && S.nsa.ld; return !!t && t.kill === tpCyc(NSA.ldReset); } });   // 岩漿照得亮（map_yanzhou.js 的礦道口 8,41）
tpDunAdd('nsbwb', { n: '沉船灣', map: 'zhaoyao', at: NSB_WB_AT, maps: ['nsbwb1', 'nsbwb2'], groups: tpPool(NSB_D.wb.pool), lords: [NSB_D.wb.boss], only: ['nsb_chart', 'hs2_pearl'], reset: NSB_D.wb.reset,
  boss: () => { const t = S.nsb && S.nsb.wb; return !!t && t.c === nsbCyc('wb') && tpKilled('nsbwb2'); } });
tpDunAdd('nsbcu', { n: '私銅地道', map: 'zhennan', at: NSB_CU_HATCH, maps: ['nsbcu1', 'nsbcu2'], groups: tpPool(NSB_D.cu.pool), lords: [NSB_D.cu.boss], only: ['nsb_cbox', 'nsb_recipe', 'nsb_ledger'], reset: NSB_D.cu.reset,
  boss: () => { const t = S.nsb && S.nsb.cu; return !!t && t.c === nsbCyc('cu') && tpKilled('nsbcu2'); } });
tpDunAdd('klxd', { n: '帝之下都', map: 'kunlun', at: KLX.door, maps: ['klxd1', 'klxd2', 'klxd3', 'klxd4', 'klxd5'], groups: tpPool(KLXD_POOL), lords: ['klx_kaiming', 'klx_luwu'], cold: true, fog: true, only: ['klx_jade', 'klx_leaf'], reset: KLX.reset,
  boss: () => { const d = S.klx && S.klx.dun; return !!d && d.c === klxdCycle() && d.luwu >= 2; } });   // 陸吾認了你（2）或倒下（3）
tpDunAdd('klxnest', { n: '鴟巢穴', map: 'sanwei', at: KLX.nestAt, maps: ['klxnest'], groups: KLXN.mons.filter(m => m[0] !== 'klx_chiwang').map(m => [m[0]]), lords: ['klx_chiwang'], dark: false, cold: true, only: ['klx_plume', 'klx_scroll'], reset: KLX.nreset,
  boss: () => { const n = S.klx && S.klx.nest; return !!n && n.c === klxnCycle() && tpKilled('klxnest'); } });   // 洞口透光
tpDunAdd('hwxt', { n: '千機試煉塔', map: 'qigong', at: HWX_TOWER_AT, maps: ['hwx_t1', 'hwx_t2', 'hwx_t3', 'hwx_t4', 'hwx_t5'], groups: Object.values(HWX_TG), lords: ['hwx_lock'], dark: false, only: ['hwx_cog', 'hwx_badge'], reset: HWX_TC.cycle,
  boss: () => { const t = S.hwx && S.hwx.tw; return !!t && t.c === hwxTCycle() && !!(t.f[5] && t.f[5].done); } });   // 塔裡點著燈（hwx_dun.js dunSee）；頂層的千機鎖解開＝清了
tpDunAdd('hwxw', { n: '廢料井', map: 'sanshen', at: HWW_AT, maps: ['hwx_w1', 'hwx_w2', 'hwx_w3'], groups: tpPool(HWW_POOL), lords: ['hwx_first'], only: ['hwx_oldpart', 'hwx_notes'], reset: HWW_SZ.reset,
  boss: () => !!(S.hwx && S.hwx.well && S.hwx.well.end) });   // 打倒或讓他歇著，之後都不再起來（hwx_dun.js hwwEnd）
// 灰窯原的動態小地城（dyn.js）：兩種共用 dynd1、dynd2；洞口跟著那一處動態地點走（沒有＝null）
const tpDy = (kind) => { const x = S.dyn && S.dyn.dd; return x && x.kind === kind ? x : null; };
const tpDySite = (kind) => (S.dyn && S.dyn.sites || []).find(s => s.kind === kind) || null;
for (const [id, kind, n] of [['dyrelic', 'relic', '遺跡'], ['dyruin', 'ruin', '災後廢墟']]) {
  const maps = kind === 'relic' ? ['dynd1', 'dynd2'] : ['dynd1'];
  tpDunAdd(id, { n, map: 'wild', maps, groups: kind === 'relic' ? tpPool(DYK.relic.pool.gd) : tpPool(DYK.ruin.pool), lords: kind === 'relic' ? ['corpse_king'] : DYK.ruin.boss,
    only: kind === 'relic' ? ['bone_relic', 'blood_moss'] : [],
    f: () => (tpDy(kind) ? maps.indexOf(mapId()) + 1 : 0),
    boss: () => { const x = tpDy(kind); return !!x && (S.dyn.sites || []).some(s => s.id === x.id) && tpKilled(maps[maps.length - 1]); } });
  Object.defineProperty(TP_DUN[id], 'at', { get: () => { const s = S && tpDySite(kind), L = s && DY_SLOTS[s.slot]; return L ? [L.x, L.y] : null; }, enumerable: true });
}
// 玩家現在在哪一座的第幾層
function tpDun() { if (!S) return null; for (const id in TP_DUN) { const D = TP_DUN[id], f = D.f(); if (f > 0) return { id, f, def: D }; } return null; }

/* ---------- 險度：照 docs/specs/batch37/audit_7E.md 的量法（站著對砍）做一個不用模擬的估算 ---------- */
// 怪每一手平均打多少：照招式表輪一圈（普攻、流血、中毒算普攻；重擊算重擊；施術算術；蓄力、唸咒、防禦這一手不打）
function tpFoeHit(E) {
  const avg = (r) => (r ? (r[0] + r[1]) / 2 : 0), pat = E.pat && E.pat.length ? E.pat : ['atk'];
  const v = pat.map(k => (k === 'heavy' ? avg(E.heavy || E.dmg) : k === 'spell' ? avg((E.spell && E.spell.dmg) || E.dmg) : /^(charge|chant|guard)$/.test(k) ? 0 : k === 'xl' ? avg(E.xlAdd) / 2 : avg(E.dmg)));
  return v.reduce((a, b) => a + b, 0) / v.length * hurtMult() * (1 - dodgeChance());
}
// 一群怪打完平均掉多少命：一隻一隻打倒，還站著的每一手都在打你
function tpFight(ids) {
  const [a, b] = weaponDmg(); let t = 0, loss = 0;
  const L = ids.map(id => FOE[id]).filter(Boolean).map(E => ({ k: Math.ceil(E.hp / (Math.max(1, (a + b) / 2 - (E.armor || 0) / 2) * hitChance())), h: tpFoeHit(E) }));
  for (const f of L) t += f.k, loss += t * f.h;
  return loss;
}
function tpRisk(id) {
  const D = TP_DUN[id]; if (!D || !P) return 0;
  const g = D.groups.length ? D.groups.reduce((s, x) => s + tpFight(x), 0) / D.groups.length : 0;
  const b = D.lords.length ? Math.max(...D.lords.map(l => tpFight([l]))) * TP_N.BOSS_W : 0;
  const r = Math.max(g, b) / Math.max(1, P.hp);
  return r < TP_N.RISK[0] ? 0 : r < TP_N.RISK[1] ? 1 : 2;
}

/* ---------- 一趟 ---------- */
const TP_END = [], TP_FALL = [];
const tpEndAdd = (f) => TP_END.push(f);     // 走回鎮裡（或倒下醒來）、一趟結束時叫 f(trip)：trip 是剛結束的 S.trip，多了 t1、to、val
const tpFallAdd = (f) => TP_FALL.push(f);   // 倒下、revive 把人搬走之前叫 f(trip)：那時 S.trip、倒下的位置與這張圖都還在
const tpOn = () => !!(S && S.trip);
const tpCur = () => (S && S.trip) || null;
function tpStart() {
  S.trip = { t0: S.t, from: TP_FROM, maps: [mapId()], dun: {}, kills: 0, boss: [], haul: [], got: 0, low: P.hp / maxHp(), fell: 0 };
}
const tpKey = (o) => o.id + '|' + gradeOf(o) + '|' + (o.st || 0) + '|' + (o.lk || 0);
const tpHave = (r) => { let n = 0; for (const it of P.inv) if (tpKey(it) === r.k) n += it.n; return n; };
// 收穫照背包裡現在還剩的算：記的份數比背包裡多，就算背包裡那麼多
function tpHaul(T) {
  T = T || tpCur(); if (!T) return [];
  const out = [];
  for (const r of T.haul) { let left = Math.min(r.n, tpHave(r)); for (const it of P.inv) { if (left <= 0) break; if (tpKey(it) !== r.k) continue; const n = Math.min(left, it.n); out.push({ it, n }); left -= n; } }
  return out;
}
// 當地收購價（不看哪家店收不收）：價值 × 品級 × 裝備六成 × 跨區行情（farprice.js）× 季節 × 議價
function tpPrice(it) {
  const I = ITEMS[it.id]; if (!I || I.t === 'quest') return 0;
  return Math.floor((I.v || 0) * gradeMult(it) * (SHL_DATA.BASES[it.id] ? TP_N.EQ_SELL : 1) * farMult(it.id) * seasonMult(it.id) * priceBonus());
}
const tpHaulVal = () => tpHaul().reduce((s, h) => s + tpPrice(h.it) * h.n, 0);
// 用掉、賣掉、丟掉到一份不剩的那幾筆拿掉，記的份數壓到背包裡剩的（之後在外面買回來的才不會算進去）
function tpTidy() { const T = tpCur(); if (!T) return; T.haul = T.haul.filter(r => { r.n = Math.min(r.n, tpHave(r)); return r.n > 0; }); }
// 買來的不算：買賣面板的 buy 立旗；其他「先付錢、再拿東西」的路（這一步銀子比上一步少）也當買的
let TP_BUY = 0, TP_G = null;
{ const B0 = buy; buy = function () { TP_BUY++; try { return B0.apply(this, arguments); } finally { TP_BUY--; } }; }
{ const A0 = addItem; addItem = function (id, n, st, q, lk, x) {
  if (id !== 'gold' && S && P && !S.tut && !S.over && n > 0) {
    if (!S.trip && !tpHome()) tpStart();
    const T = S.trip;
    if (T) {
      // shortcut: 「這一步銀子變少就是買的」看的是上一次畫面更新時的銀兩；付錢跟拿東西分在兩個跑條裡的會漏，遇到再在那條路立 TP_BUY
      if (TP_BUY || (TP_G !== null && P.gold < TP_G)) tpTidy();
      else {
        const o = { id, q: gradeOf({ id, q }), st: st || 0, lk: lk || 0 }, k = tpKey(o), r = T.haul.find(h => h.k === k);
        if (r) r.n += n; else T.haul.push({ k, id, q: o.q, st: o.st, lk: o.lk, n });
        T.got = 1;
      }
    }
  }
  return A0.apply(this, arguments);
}; }
KILL_HOOKS.push(function tpKill(e) {
  const T = tpCur(); if (!T || e.k === 'npc') return;
  T.kills++; if (e.boss && e.mon && !T.boss.includes(e.mon)) T.boss.push(e.mon);
});
// 每次畫面更新：出門、回來、到過哪、最深第幾層、最低生命
function tpCheck() {
  if (!S || !P || S.over) return;
  if (S.tut) { delete S.trip; return; }   // 教學走的那一段不算
  const home = tpHome();
  if (home) TP_FROM = tpTownName() || (typeof homeHere === 'function' && homeHere() ? '家' : TP_FROM);
  if (!S.trip) { if (!home) tpStart(); return; }
  if (home) return tpEnd();
  const T = S.trip, m = mapId();
  if (!T.maps.includes(m)) T.maps.push(m);
  const d = tpDun(); if (d && (T.dun[d.id] || 0) < d.f) T.dun[d.id] = d.f;
  T.low = Math.min(T.low, Math.max(0, P.hp) / maxHp());
  if (S.t % 60 === 0) tpTidy();
}
// 時間：「1 天 6 小時」
function tpDur(m) { const d = Math.floor(m / 1440), h = Math.floor((m % 1440) / 60); return d ? `${d} 天${h ? ` ${h} 小時` : ''}` : h ? `${h} 小時` : '不到 1 小時'; }
const tpOut = (m) => { const d = tpDur(m); return '出門' + (/^\d/.test(d) ? ' ' : '') + d; };
const tpMapName = (m) => (MAPS[m] ? MAPS[m].name.split('・')[0] : m);
// 到過哪：下過地城的寫地城與最深那層；沒下過寫走過的圖（出門那張不寫）
function tpWhere(T) {
  const ds = Object.keys(T.dun).filter(id => TP_DUN[id]);
  if (ds.length) return '到過' + ds.slice(0, 2).map(id => `${TP_DUN[id].n}第 ${T.dun[id]} 層`).join('、');
  const ms = T.maps.slice(1).filter(m => MAPS[m] && MAPS[m].out);
  return ms.length ? '到過' + ms.slice(0, 3).map(tpMapName).join('、') : `在${tpMapName(T.maps[0])}一帶`;
}
const tpWn = () => (typeof wnList === 'function' ? (wnList() || []).length : 0);
function tpEnd() {
  const T = S.trip; delete S.trip; if (!T) return;
  if (!T.fell && S.t - T.t0 < TP_N.MIN_MIN && !T.kills && !T.got) return;   // 不算的一趟：不記、不說
  const H = tpHaul(T);   // 收穫照回到這裡的收購價算
  const top = []; for (const h of H) { const f = top.find(x => x[0] === h.it.id); if (f) f[1] += h.n; else top.push([h.it.id, h.n]); }
  T.val = H.reduce((s, h) => s + tpPrice(h.it) * h.n, 0); T.t1 = S.t; T.to = tpTownName();
  const rec = { t0: T.t0, t1: T.t1, from: T.from, to: T.to, maps: T.maps.slice(0, 8), dun: T.dun, kills: T.kills, boss: T.boss, val: T.val, top: top.sort((a, b) => b[1] - a[1]).slice(0, TP_N.TOP), wn: tpWn(), low: Math.round(T.low * 100) / 100, fell: T.fell };
  if (T.xs) rec.xs = T.xs;   // 這一輪不一樣、加難（dun_ev2.js）
  const L = S.trips || (S.trips = []); L.unshift(rec); if (L.length > TP_N.KEEP) L.length = TP_N.KEEP;
  const bits = [tpWhere(T)]; if (T.kills) bits.push(`打倒 ${T.kills} 個`);
  const bag = T.fell && S.dxbag && S.dxbag.t >= T.t0 ? S.dxbag : null;   // 倒下那一趟：收穫留在遺落的行囊裡（daoxia.js）
  if (bag) rec.left = [bag.n, bag.v];
  bits.push(T.val ? `帶回值 ${T.val} 兩的東西` : bag ? `收穫留在${bag.n}的行囊裡` : '空手回來'); if (rec.wn) bits.push(`身上 ${rec.wn} 處傷`);
  const tell = !S.flags.tpTold && (S.flags.tpTold = 1);   // 第一次才說紀錄在哪
  log(`這一趟${tpOut(T.t1 - T.t0)}：${bits.join('，')}${T.fell ? '，最後倒下了' : ''}。${tell ? '（角色面板「行程」頁有紀錄）' : ''}`, T.fell ? 'bad' : 'sys');
  for (const f of TP_END) hookRun(f, T);
}
// 倒下：先叫 tpFallAdd 登記的（人還在倒下的地方），這一趟記成「倒下」；醒來的地方如果不在鎮裡也當場結束
{ const RV0 = revive; revive = function () {
  const T = tpCur(); if (T) { T.fell = 1; T.low = 0; for (const f of TP_FALL) hookRun(f, T); }
  const r = RV0.apply(this, arguments);
  if (T && S.trip === T) tpEnd();
  return r;
}; }

/* ---------- 資訊列「這一趟」（在外才有）：小圖示＋「第 2 天・86 兩」，提示框寫到過哪、打倒幾個、收穫的前幾樣 ---------- */
HU_ART.trip = ['....oooo....', '...oKKKKo...', '..oKkkkkKo..', '.oooooooooo.', '.okkkkkkkko.', '.okKKhhKKko.', '.okKKhhKKko.', '.okkkkkkkko.', '.okKKKKKKko.', '.okkkkkkkko.', '..oooooooo..', '............'];   // 一個行囊
const tpEl = document.createElement('span');
tpEl.id = 'tpseg'; tpEl.className = 'seg tp'; tpEl.dataset.tip = 'tp';
function tpBadge() {
  const T = tpCur(), inf = $('info');
  if (!T) { if (tpEl.isConnected) tpEl.remove(); return; }
  const t = `${huImg('trip')}<span class="tx">第 ${Math.floor((S.t - T.t0) / 1440) + 1} 天・${tpHaulVal()} 兩</span>`;
  if (tpEl.innerHTML !== t) tpEl.innerHTML = t;
  if (!tpEl.isConnected) inf.insertBefore(tpEl, $('c-date'));
}
TIPS.tp = () => {
  const T = tpCur(); if (!T) return null;
  const H = tpHaul(), top = H.slice().sort((a, b) => tpPrice(b.it) * b.n - tpPrice(a.it) * a.n).slice(0, TP_N.TOP).map(h => `${itemName(h.it)}×${h.n}`);
  return { t: `這一趟：${tpOut(S.t - T.t0)}`, what: `從${T.from || '鎮上'}出來；${tpWhere(T)}${T.kills ? `，打倒 ${T.kills} 個` : ''}。`,
    rows: [['收穫', H.length ? `值 ${tpHaulVal()} 兩（照這裡的收購價）：${top.join('、')}${H.length > TP_N.TOP ? '…' : ''}` : '還沒有']],
    now: '到手的東西都背在身上，回鎮上才能脫手、看診、好好歇一夜。', fix: '走回任何一個鎮（或自己的家），這一趟就結束，記進角色面板的「行程」頁。' };
};
{ const rh0 = refreshHUD; refreshHUD = function () {
  const r = rh0.apply(this, arguments); tpCheck(); tpBadge();
  queueMicrotask(() => { if (P) TP_G = P.gold; });   // 這一步做完時的銀兩（判斷「買的」）
  return r;
}; }

/* ---------- 角色面板「行程」頁：每趟一格，點了下面寫細節 ---------- */
NPC_TABS.push({ id: 'trip', name: '行程' });
const tpDay = (t) => `第 ${Math.floor(t / 1440) + 1} 天 ${String(Math.floor(t / 60) % 24).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`;
function tpIcon(r) {
  const d = Object.keys(r.dun || {})[0];
  return r.fell ? statIcon('hp') : d ? itemIconURL('lantern') : r.top && r.top[0] ? itemIconURL(r.top[0][0]) : icoURL('ui_explore');
}
function tpTabHTML(pn) {
  const L = S.trips || [], T = tpCur();
  const now = T ? `<p class="note">現在在外：${tpOut(S.t - T.t0)}，${tpWhere(T)}，收穫值 ${tpHaulVal()} 兩。</p>` : '';
  if (!L.length) return now + emptyHTML('還沒有出過門。<br>走出鎮子就算出門一趟：打怪、撿東西、下地城；走回任何一個鎮（或自己的家）時，這裡記一筆。');
  const sel = Math.min(pn.tpSel || 0, L.length - 1), r = L[sel];
  const cells = L.map((x, i) => ({ ic: tpIcon(x), n: `${tpDur(x.t1 - x.t0)}・${x.val} 兩`, br: `${x.val}兩`, act: 'tpSel', arg: i, sel: i === sel, dim: !!x.fell,
    tip: esc(tpWhere(x) + (x.fell ? '，倒下了' : '')) }));
  const dun = Object.keys(r.dun || {}).filter(id => TP_DUN[id]).map(id => `${TP_DUN[id].n}第 ${r.dun[id]} 層`).join('、');
  const rows = [['出門', `${tpDay(r.t0)}・從${r.from || '鎮上'}`], [r.fell ? '倒下' : '回到', `${tpDay(r.t1)}・${r.fell ? '昏過去被人救回' : r.to || '鎮上'}（共 ${tpDur(r.t1 - r.t0)}）`],
    ['走過', r.maps.map(tpMapName).join('、')], ['地城', dun || '沒下'], ...(typeof xsTripRows === 'function' ? xsTripRows(r) : []), ['打倒', `${r.kills} 個${r.boss.length ? '（首領：' + r.boss.map(b => FOE[b] ? FOE[b].name : b).join('、') + '）' : ''}`],
    ['帶回', r.val ? `值 ${r.val} 兩：${r.top.map(([id, n]) => `${ITEMS[id] ? ITEMS[id].n : id}×${n}`).join('、')}` : r.left ? `收穫（值 ${r.left[1]} 兩）留在${r.left[0]}` : '空手'],
    ['傷', r.wn ? `${r.wn} 處` : '沒有'], ['最低生命', `${Math.round(r.low * 100)}%`]];
  return now + cellsHTML(cells, Math.ceil(TP_N.KEEP / GRID_COLS)) + `<div class="stats qst">${rows.map(([a, b]) => `<div><span>${a}</span><b>${esc(b)}</b></div>`).join('')}</div>`;
}
{ const CP0 = charPanel; charPanel = function () {
  CP0(); if (!PANEL) return; const pn = PANEL, r0 = pn.render;
  pn.render = function () { const o = r0.call(this); if (this.tab === 'trip' && !this.sp) o.body = o.body.replace('<div class="empty">這一類的本事還沒練過。</div>', tpTabHTML(this)); return o; };
  pn.on.tpSel = function (i) { this.tpSel = +i; };
  renderPanel();
}; }
