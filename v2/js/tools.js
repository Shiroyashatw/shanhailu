'use strict';
/* V2-V 戰鬥裡的道具：淬毒油塗刃、捕獸夾、撒敵的藥（軟筋散、斷腸散），還有行囊裡「使用」符筆匣＝畫符。
 * 舊版位置：淬毒油 js/game.js useItem 的 coat 與 oilHit；捕獸夾 js/game.js track、js/dun.js（DUN_MON.trapSteps、trapHp）；
 * 撒敵 js/game.js useItem 的 throw 與 medHit（craft_data.js USE.throwHit、r_ruanjin、r_dc 的 hit）。 */

/* ---------- 物品：行囊按鈕的字（verb）、說明；兩種撒敵的藥（舊版只有圖譜，成品是無名的「散」，這裡收成固定物品，同 hand.js 的 r_mh） ---------- */
Object.assign(ITEMS.poison_oil, { verb: '塗刃', desc: '抹在主手的兵刃上：接下來 3 次命中都讓敵人中毒（3 息）。' });
Object.assign(ITEMS.trap, { verb: '下夾子', desc: '放在腳下或面前一格。野獸踩到會被夾住 3 手、少一成半生命，夾子用一次就壞。也能在獸跡旁先下。' });
Object.assign(ITEMS.fubi, { verb: '畫符', desc: '帶在身上，野外也能畫符（3 格）。' });
const THROW_HIT = SHL_CRAFT_DATA.USE.throwHit;   // 撒中的機會 0.75（舊版）
const rec = (id) => CK.yao.recipes.find(R => R.id === id);
// 價值取後巷黑水盟的收價（舊版 route_heal.js：軟筋散 20、斷腸散 60）
ITEMS.r_ruanjin = { n: '軟筋散', t: 'drug', v: 20, w: 0, ic: 'cf_san_ma', throw: rec('r_ruanjin').hit, desc: '撒向身邊的敵人：腿一軟，失衡 2 手。撒中的機會七成半。' };
ITEMS.r_dc = { n: '斷腸散', t: 'drug', v: 60, w: 0, ic: 'cf_san_du', throw: rec('r_dc').hit, desc: '撒向身邊的敵人：劇毒 5 息。撒中的機會七成半。' };
// 獸腦舊版在獵棚賣（sites_hunt.js 獵頭帳 3 兩、4 件），第二版沒有獵棚，改由皮匠鋪賣；樹皮 craft_leather.js 已經加進皮匠鋪
SHOPS.hy_leather.stock.push(['beast_brain', 4, 3]);

function toolUse(idx) {
  const id = P.inv[idx].id;
  if (id === 'poison_oil') oilCoat(idx);
  else if (id === 'trap') trapLay(idx);
  else if (id === 'fubi') craftPanel('fu', 'pack');
  else if (ITEMS[id].throw) throwDrug(idx);
  else return false;
  return true;
}

/* ---------- 淬毒油：塗在主手兵器上，接下來 OIL_HITS 次命中必中毒 ---------- */
// shortcut: 舊版是「本場戰鬥命中五成中毒 3 回合」；第二版沒有一場一場的戰鬥，改成固定 3 次命中、每次必中毒（期望值約等於舊版一場 6 下）
const OIL_HITS = 3, OIL_BEATS = 3;
const oilOn = () => !!(P.oil && P.oil.n > 0 && P.oil.w === P.eq.main);
function oilCoat(idx) {
  if (!P.eq.main) return log('手上沒有兵器，毒油沒地方抹。');
  if (oilOn()) return log('刃上已經有毒了。');
  P.oil = { w: P.eq.main, n: OIL_HITS }; removeItem(idx, 1);
  log(`你把淬毒油抹上${ITEMS[P.eq.main].n}，接下來 ${OIL_HITS} 次命中都帶毒。`, 'good'); UI.float(P.x, P.y, '淬毒', '#9be070');
  passTime(2, { w: actW('item') });
}
// strike 命中後叫（combat.js）
function oilHit(e) {
  if (!oilOn() || e.dead || e.hp <= 0) return;
  e.poison = Math.max(e.poison || 0, OIL_BEATS); log(`${eName(e)}中毒了。`, 'good'); UI.float(e.x, e.y, '中毒', '#9be070');
  if (--P.oil.n <= 0) { P.oil = null; log('刃上的毒油用完了。'); }
}

/* ---------- 撒敵：對貼身的敵人撒出去（舊版 throw ＋ medHit，撒中算必定發作） ---------- */
const throwFoes = () => S.ents.filter(e => !e.dead && isHostile(e) && mdist(e, P) === 1);
function throwDrug(idx, tgt) {
  const it = P.inv[idx], I = ITEMS[it.id], h = I.throw;
  tgt = tgt || throwFoes()[0]; if (!tgt) return log(`${I.n}要對著身邊的敵人撒。`);
  UI.bump(P, Math.sign(tgt.x - P.x), Math.sign(tgt.y - P.y)); removeItem(idx, 1);
  if (!(tgt.st === 's' || rnd() < THROW_HIT)) { log(`你撒出${I.n}，${eName(tgt)}躲開了。`); UI.float(tgt.x, tgt.y, '落空', '#cfd8dc'); }
  else {
    log(`你把${I.n}撒向${eName(tgt)}。`);
    if (h.poison) { tgt.poison = Math.max(tgt.poison || 0, h.poisonTurns || 3); log(`${eName(tgt)}中毒了。`, 'good'); UI.float(tgt.x, tgt.y, '中毒', '#9be070'); }
    if (h.stag && tgt.k === 'mon') {   // 失衡 stagTurns 手：條退到 −50 再多退一整條
      stagger(tgt); tgt.bar -= ATB.FULL * ((h.stagTurns || 1) - 1);
      log(`${eName(tgt)}腿一軟，失去平衡。`, 'good'); UI.float(tgt.x, tgt.y, '失衡', '#f2b441');
    }
    if (!isHostile(tgt)) provoke(tgt);
  }
  passTime(2, { w: actW('item') });
}

/* ---------- 捕獸夾：地上的物件（S.traps = [{ x, y, m 哪張圖, shut 夾住的野獸 id }]，地圖每次重蓋都由 trapSync 寫回 OB） ---------- */
Object.assign(O, { TRAP: 126 });
ODEF[O.TRAP] = { n: '捕獸夾', b: false, s: false, l: 0, t: '' };
const TRAP_STEPS = SHL_DATA.DUN_MON.trapSteps, TRAP_HP = SHL_DATA.DUN_MON.trapHp;   // 夾住 3 手、少 15% 生命（舊版地城）
const traps = () => S.traps || (S.traps = []);
let TRAP_KS = [];
// 每步與讀檔時：拿掉舊的，放走或死了的那隻的夾子收掉（用一次就壞），把這張圖的夾子寫回地圖
function trapSync() {
  if (!TRAP_KS.length && !(S && S.traps && S.traps.length)) return;   // 沒有夾子（多數時候）：不用每步拆了重寫
  for (const k of TRAP_KS) if (OB[k] === O.TRAP || OB[k] === O.WU_MEAT) { OB[k] = 0; delete OVAR[k]; }
  TRAP_KS = [];
  if (!S || !S.traps) return;
  S.traps = S.traps.filter(t => (t.m === mapId() || (MAPS[t.m] && MAPS[t.m].out)) && (t.m !== mapId() || !t.shut || S.ents.some(e => e.id === t.shut && !e.dead && e.trapW > 0)));   // 地城每天換一輪：離開就收掉
  for (const t of S.traps) if (t.m === mapId()) { const k = K(t.x, t.y); OB[k] = t.k === 'meat' ? O.WU_MEAT : O.TRAP; OVAR[k] = t.shut ? 1 : 0; TRAP_KS.push(k); }
}
// 野外（鎮裡、別人的地方、水邊不行，所以不會夾到鎮民）與地城（V2-KD）
function trapSpotOk(x, y) {
  const k = K(x, y);
  return (!outdoors() || !campBan(x, y)) && passMon(x, y) && !OB[k] && !NODE_AT[k] && !traps().some(t => t.m === mapId() && t.x === x && t.y === y) && !(entAt(x, y));
}
// 下在面前一格，不行就腳下；at：獸跡（下在牠旁邊）
function trapLay(idx, at) {
  const c = at ? DIRS.map(([dx, dy]) => [at[0] + dx, at[1] + dy]).sort((a, b) => mdist({ x: a[0], y: a[1] }, P) - mdist({ x: b[0], y: b[1] }, P)) : [[P.x + (P.fx || 1), P.y], [P.x, P.y]];
  const p = c.find(([x, y]) => trapSpotOk(x, y));
  if (!p) return log('這裡下不了夾子（鎮裡、別人的地方、水邊、路不通的地方都不行）。');
  traps().push({ x: p[0], y: p[1], m: mapId() }); removeItem(idx, 1); trapSync();
  if (!outdoors()) { log(SHL_DATA.DUN_STR.log.trap + '第一群走進來的會被困住。', 'good'); UI.float(P.x, P.y, '下夾子', '#c3c7d4'); passTime(WU_TRAP_STEP, {}); return; }   // 地城：3 步（舊版 DUN_STEP.trap）
  log(at ? '你在獸跡旁下了捕獸夾，用落葉蓋好。' : '你把捕獸夾張開，放在地上。', 'good');
  passTime(2, { w: actW('item') });
}
// 野獸走完一手（combat.js foeTicks）：踩到張開的夾子就被夾住
// 地城裡（舊版 dun.js）：什麼怪都會踩（首領守在王房不算），整群困住 3 步、站不穩、各少 15% 生命
function trapStep(e) {
  if (e.dead || e.trapW > 0 || e.k !== 'mon' || (e.dun ? e.boss : !FOE[e.mon].beast)) return;
  const t = traps().find(t => !t.k && !t.shut && t.m === mapId() && t.x === e.x && t.y === e.y); if (!t) return;
  t.shut = e.id; OVAR[K(t.x, t.y)] = 1;
  for (const o of e.dun ? S.ents.filter(o => !o.dead && o.dun && o.grp === e.grp) : [e]) {
    o.trapW = TRAP_STEPS;
    const d = Math.max(1, Math.round(o.mhp * TRAP_HP)); o.hp = Math.max(1, o.hp - d); o._hp = o.hp;   // 不算挨打（不叫同伴、不算伏擊）
    UI.float(o.x, o.y, '-' + d, '#fff1b0');
    if (e.dun) stagger(o);
  }
  const vis = e.dun ? VIS[K(e.x, e.y)] : mdist(e, P) <= 12 && los(e.x, e.y, P.x, P.y);
  if (vis) { log(e.dun ? mtx(SHL_DATA.DUN_STR.log.trapHit, { what: eName(e) }) + (S.ents.some(o => o !== e && o.trapW === TRAP_STEPS && o.grp === e.grp && o.dun) ? '同行的也被絆住了。' : '') : `${eName(e)}踩中捕獸夾，被夾住了！`, 'good'); UI.float(e.x, e.y, '夾住', '#f2b441'); }
}
/* ---------- 地城裡丟生肉（V2-KD；舊版 dun.js drop）：放在腳下，附近的野獸先去吃（吃的規則在 forbid.js 包的 dunMonTurn） ---------- */
Object.assign(O, { WU_MEAT: 850 });
ODEF[O.WU_MEAT] = { n: '生肉', b: false, s: false, l: 0, t: '' };
function meatDrop() {
  const i = P.inv.findIndex(it => it.id === 'meat'); if (i < 0) return;
  if (traps().some(t => t.m === mapId() && t.x === P.x && t.y === P.y)) return log('腳下已經放了東西。');
  removeItem(i, 1); traps().push({ x: P.x, y: P.y, m: mapId(), k: 'meat' }); trapSync();
  log(SHL_DATA.DUN_STR.log.meat + '附近的野獸會先去吃。', 'good'); UI.float(P.x, P.y, '丟生肉', '#e8a0a0');
  passTime(WU_MEAT_STEP, {});
}
defObj(O.WU_MEAT, 16, 8, 1, 1, (g) => {   // 一塊帶骨的生肉，地上一灘血
  R(g, 'rgba(110,20,24,.45)', 2, 6, 12, 2);
  R(g, OUT, 3, 1, 9, 6); R(g, '#b8393a', 4, 2, 7, 4); R(g, '#d9584a', 4, 2, 5, 1); R(g, '#e8a0a0', 6, 3, 2, 1); R(g, '#8a2428', 5, 5, 6, 1);
  R(g, OUT, 11, 2, 4, 3); R(g, '#efe6cf', 12, 3, 2, 1); R(g, '#efe6cf', 14, 2, 1, 1); R(g, '#efe6cf', 14, 4, 1, 1);   // 骨頭
});
// 夾子的樣子：張開（兩片帶齒的鐵顎、中間踏板、一截鍊子）／夾住（鐵顎合起）
defObj(O.TRAP, 16, 9, 2, 1, (g, v) => {
  const M = '#8e92a3', H = '#c3c7d4', D = '#5c6070';
  R(g, 'rgba(20,16,30,.25)', 2, 7, 12, 2);
  R(g, D, 12, 6, 1, 1); R(g, D, 13, 7, 2, 1); R(g, D, 15, 6, 1, 1);   // 鍊子
  if (!v) {
    R(g, OUT, 2, 1, 12, 7); R(g, M, 3, 2, 10, 5); R(g, '#3b3442', 4, 3, 8, 3);   // 外圈與中空
    for (const x of [4, 6, 8, 10]) { R(g, H, x, 3, 1, 1); R(g, H, x + 1, 5, 1, 1); }   // 上下的齒
    R(g, '#a08a5a', 7, 4, 2, 1); R(g, H, 3, 2, 10, 1);   // 踏板、上緣的光
  } else {
    R(g, OUT, 3, 3, 10, 5); R(g, M, 4, 4, 8, 3); R(g, H, 4, 4, 8, 1);
    for (const x of [5, 7, 9]) R(g, OUT, x, 5, 1, 1);   // 合起來的齒縫
    R(g, '#7a2a24', 6, 6, 3, 1);   // 血
  }
});
