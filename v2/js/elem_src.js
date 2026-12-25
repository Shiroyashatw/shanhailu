'use strict';
/* V2-4D 元素的來源與各區（docs/specs/batch44/b44_4D.md）。狀態、地面效果、反應與數字都在 4A 的 elem.js（EL 表）；這裡只加「來源」與「登記」，一律走 elHit／elOn。
 * 一、四張符（火、冰、水、雷）：窯神廟的香案上請（FU_SHOP），符案畫（CK.fu 多四條符譜）。戰鬥中對最近的敵人用；戰鬥外選方向（最遠 3 格），落在第一個起反應的格子。
 * 二、四樣道具：油罐（市集賣、藥爐「陶罐＋油」做；丟出去鋪一片油）、水囊（現成的，水裝在 farm.js 的 S.farm.skin；潑面前、著火時潑自己）、
 *     火矢（拿弓、身上有油罐：技能列 U；一個油罐蘸 3 枝）、冰魄（北山不怕冰的怪掉、單狐天星貨攤賣；丟出去一片結冰）。
 * 三、怪的強弱：EX_FOE_TABLE（elFoeAdd），提示框多兩排小圖示（怕、不吃）。
 * 四、三種地形：單狐冰湖登記成天生的冰，火打上去化出冰窟窿（併進 map_danhu.js 的裂口：天亮凍回去，化開的能冰釣）；
 *     炎州基山村南邊的地火口（天生的火，裡面一處火山玻璃）：冰、水壓熄 2 小時，畢方留下的地火（S.yzu.fl）直接熄；熔岩壓不熄；
 *     瘴澤五處沼氣（O.EX_GAS）：火碰到炸開半徑 2，炸過的那片瘴氣淡一天、三天後再冒出來。
 * 五、鎮上起火：附近的大人提水來潑（不派孩子）；官差問話走 4A 記的「放火」（law.js 現成的盤查）。
 * 存檔：P.exArrow 這個油罐還能蘸幾枝火矢；S.yzu.exOff { 格: 壓熄到幾時 }（固定兩格）；S.zz.exGas [各處沼氣炸開的時刻]（固定五格）；S.flags.exTip 第一次的提示。
 *   冰窟窿用 S.dh.brk（map_danhu.js 現成的裂口清單，天亮清掉）。 */
const EX = { RNG: 3, SKIN: 2, ARROWS: 3, VENT_OFF: 120, GAS_R: 2, GAS_DMG: 8, GAS_BACK: 3 * 1440, GAS_THIN: 1440, GAS_MZR: 3, PO_DROP: 0.15, DOUSE_R: 10 };

/* ---------- 物品 ---------- */
const EX_ITEMS = {
  ex_fu_fire: { n: '火符', t: 'fu', v: 6, w: 0, fu: 'ex', ex: 'fire', desc: '戰鬥中敵人著火；平時點著面前的草。' },
  ex_fu_ice: { n: '冰符', t: 'fu', v: 6, w: 0, fu: 'ex', ex: 'ice', desc: '戰鬥中敵人發冷；平時凍住面前的水。' },
  ex_fu_water: { n: '水符', t: 'fu', v: 6, w: 0, fu: 'ex', ex: 'water', desc: '戰鬥中澆濕敵人；平時澆熄面前的火。' },
  ex_fu_thunder: { n: '雷符', t: 'fu', v: 6, w: 0, fu: 'ex', ex: 'thunder', desc: '戰鬥中敵人感電，濕的更痛。' },
  ex_oil: { n: '油罐', t: 'tool', v: 8, w: 1, fu: 'ex', ex: 'oil', r: 1, verb: '丟', desc: '丟出去鋪一片油，碰火燒得久。' },
  ex_po: { n: '冰魄', t: 'tool', v: 20, w: 1, fu: 'ex', ex: 'ice', r: 1, verb: '丟', desc: '北山的寒晶。丟出去一片結冰。' }
};
for (const id in EX_ITEMS) {
  const I = EX_ITEMS[id]; ITEMS[id] = Object.assign({ ic: id }, I);
  SHL_DATA.ITEMS[id] = { name: I.n, g: I.n[0], wt: I.w, type: I.t === 'tool' ? 'tool' : 'mat', desc: I.desc };
}
// 水囊：現成的物品（舊版 craft_data.js），多一個用法
Object.assign(ITEMS.waterskin, { fu: 'ex', ex: 'water', verb: '潑水', desc: '裝水。潑面前滅火；著火時潑自己。' });
const EX_NAME = { fire: '火', ice: '冰', water: '水', thunder: '雷', oil: '油' };
// 窯神廟請符（價錢、每天幾張照現成的符）；市集賣油罐；單狐天星貨攤賣冰魄（少）
for (const id of ['ex_fu_fire', 'ex_fu_ice', 'ex_fu_water', 'ex_fu_thunder']) FU_SHOP.push([id, 12, 2]);
SHOPS.hy_market.stock.push(['ex_oil', 5, 8]);
if (SHOPS.dh_star) SHOPS.dh_star.stock.push(['ex_po', 1, 24]);
// 畫符：照現成的符譜，各一條（黃紙、朱砂兩份，再加一樣帶那個元素的料）；符案的料多四樣
Object.assign(CK.fu.mats, { veg_oil: [['ming', 1]], snow_water: [['gui', 1]], fish_weed: [['hu', 1]], pig_iron: [['zhen', 1]] });
for (const [id, m, g] of [['ex_fu_fire', 'veg_oil', '火'], ['ex_fu_ice', 'snow_water', '冰'], ['ex_fu_water', 'fish_weed', '水'], ['ex_fu_thunder', 'pig_iron', '雷']])
  CK.fu.recipes.push({ id: 'r_' + id, grade: 'fan', name: ITEMS[id].n, g, out: id, spell: id, n: 2, main: 'zhen', min: 4, subs: [], lead: ['mo', 'xuemo'], method: null,
    mats: { huangzhi: 1, zhusha: 2, [m]: 1 }, items: { [m]: 1 }, use: {}, eff: '一爐 2 張・' + ITEMS[id].desc, src: { learn: true, teach: { at: ['hy_shrine'], cost: 15 } } });
// 油罐：藥爐（藥鋪的桌子、營火邊的行腳藥爐），空陶罐一個、油當引子；一開始就會
CK.yao.mats.se_jar = [];
CK.yao.recipes.push({ id: 'r_ex_oil', grade: 'fan', name: '油罐', g: '油', out: 'ex_oil', lead: 'veg_oil', method: null, mats: { se_jar: 1 }, items: { se_jar: 1 }, use: {}, eff: '丟出去鋪一片油', src: { start: true } });
// 連符（skx_wi.js）只認定魄、護身：這幾樣不算
{ const W0 = wiFus; wiFus = function () { return W0().filter(it => ITEMS[it.id].fu !== 'ex'); }; }

/* ---------- 三、怪的強弱（elFoeAdd；每次載入登記，不存檔） ---------- */
// [代號, 怕, 不吃, 出手帶]：照牠的樣子登記；沒有明顯屬性的不登記
const EX_FOE_TABLE = [
  // 屍、骨、木頭人、蟲：怕火
  ...['corpse', 'corpse_king', 'corpse_e', 'soldier_dead', 'soldier_dead_e', 'kl_dead', 'zz_puppet', 'yzh_servant', 'yzh_steward', 'ss3_guard',
    'bug', 'bug_e', 'wjbig_bug', 'wjbig_bug_e', 'zz_gu', 'wjbig_zz_gu', 'gc_swarm', 'zy_bees', 'kl_qinyuan', 'hwx_bee',
    'qg_patrol', 'qg_blade', 'qg_boom', 'qg_spar', 'hwx_tpatrol', 'hwx_xbow'].map(m => [m, ['火'], [], '']),
  // 泡在沼裡的屍：怕火也怕雷，不吃濕
  ...['bogcorpse', 'bogcorpse_e'].map(m => [m, ['火', '雷'], ['水'], '']),
  // 水族、魚、蛙、蛭、龜蟹、泡在水裡的：怕雷，不吃濕
  ...['leech', 'leech_e', 'wjbig_leech', 'wjbig_leech_e', 'serpent', 'serpent_e', 'zz_toad', 'wjbig_zz_toad', 'hs2_ling', 'hs2_crab', 'hs2_leech', 'qq2_ru', 'qg_yi',
    'zy_turtle', 'ss3_crab', 'ss3_turtle', 'nsb_snake', 'nsb_barn', 'nsb_drown', 'nsb_turtle', 'nsb_turtle_t', 'dsx_leech', 'dsx_snail', 'dsx_ni', 'gy2_jiao', 'gc_thing'].map(m => [m, ['雷'], ['水'], '']),
  // 北山冰原的獸、冰裡的東西：不吃冰，怕火；凍將、冰中影出手帶冰
  ...['dh_wolf', 'dh_zhuhuai', 'dh_frozen', 'hyn_shuhu', 'hyn_yao', 'hyn_frozen', 'bsx_dongbing', 'bsx_shi'].map(m => [m, ['火'], ['冰'], '']),
  ['hyn_lord', ['火'], ['冰'], '冰'], ['bsx_dongjiang', ['火'], ['冰'], '冰'],
  // 炎州火裡的東西：不吃火，怕水與冰；畢方、火蜥、熔渣人、禍斗出手帶火
  ['yzu_rat', ['水', '冰'], ['火'], ''], ['yzu_bifang', ['水', '冰'], ['火'], '火'], ['nsa_lizard', ['水', '冰'], ['火'], '火'], ['nsa_slag', ['水', '冰'], ['火'], '火'], ['nsa_huodou', ['水', '冰'], ['火'], '火']
];
for (const [m, weak, immune, atk] of EX_FOE_TABLE) if (FOE[m]) elFoeAdd(m, { weak, immune, atk });
// 提示框：怪的名字下面兩排小圖示（怕、不吃）；沒登記的不顯示
const exIcoImg = (url, t) => `<img src="${url}" alt="${t}" title="${t}" style="width:16px;height:16px;vertical-align:-3px;image-rendering:pixelated">`;
function exFoeTip(e) {
  const F = e && e.k === 'mon' && EL_FOE[e.mon]; if (!F) return '';
  const row = (k, L, w) => L.length ? `\n<small style="color:${k === 'weak' ? '#ff9a8a' : '#cfd8dc'}">${exIcoImg(exMarkURL(k), w)}${w} ${L.map(x => exIcoImg(elIcoURL(EX_ELICO[x]), EX_NAME[x])).join('')}</small>` : '';
  return row('weak', F.weak, '怕') + row('imm', F.immune, '不吃');
}
document.addEventListener('DOMContentLoaded', () => { const T0 = tipText; tipText = function (x, y) { const t = T0(x, y); if (!t || !S || (x === P.x && y === P.y)) return t; const e = entAt(x, y); if (!e) return t; return t + exFoeTip(e); }; });   // tipText 在 input.js（排在最後）
// 北山不怕冰的怪：偶爾掉一塊冰魄
KILL_HOOKS.push((e) => { if (e.k === 'mon' && elImm(e, 'ice') && rnd() < EX.PO_DROP) (e.inv || (e.inv = [])).push({ id: 'ex_po', n: 1 }); });

/* ---------- 第一次的提示（每樣一句，共三句） ---------- */
const EX_TIP = { ex_fu_fire: 'fu', ex_fu_ice: 'fu', ex_fu_water: 'fu', ex_fu_thunder: 'fu', ex_oil: 'oil', ex_po: 'po' };
const EX_TIP_T = {
  fu: '元素符：戰鬥中對最近的敵人用；平時用了按方向鍵，往那邊丟（最遠 3 格）。',
  oil: '油罐：丟出去鋪一片油，碰火燒得久。拿著弓時按 U 射火矢（一罐蘸 3 枝）。',
  po: '冰魄：丟出去一片結冰——水面走得過去，敵人發冷。'
};
{ const A0 = addItem; addItem = function (id) {
  const r = A0.apply(this, arguments), g = EX_TIP[id];
  if (g && S && P && !S.over) { const f = S.flags || (S.flags = {}), t = f.exTip || (f.exTip = {}); if (!t[g]) { t[g] = 1; log(EX_TIP_T[g], 'sys'); } }
  return r;
}; }

/* ---------- 選方向（戰鬥外丟東西、射火矢）：按方向鍵或點同一直線上的格子；Esc 取消 ---------- */
let EX_PICK = null;
const EX_PICK_T = (p) => `${p.n}：按方向鍵選往哪邊${p.verb}（最遠 ${p.r} 格），Esc 取消`;
function exPick(n, verb, r, fn) { if (PANEL) closePanel(); EX_PICK = { n, verb, r, fn }; UI.stopAuto(); log(EX_PICK_T(EX_PICK) + '。', 'sys'); }
function exPickGo(d) { const p = EX_PICK; EX_PICK = null; if (p && d && canAct()) p.fn(d); }
addEventListener('keydown', (ev) => {
  if (!EX_PICK || ev.ctrlKey || ev.metaKey || ev.altKey) return;
  if (!S || PANEL || S.over) { EX_PICK = null; return; }
  const d = KEYDIR[ev.code];
  if (d || ev.code === 'Escape') { ev.preventDefault(); ev.stopImmediatePropagation(); if (ev.repeat) return; if (d) exPickGo(d); else { EX_PICK = null; log('收起來了。'); } return; }
  if (!/^(Shift|Alt|Control|Meta)/.test(ev.code)) EX_PICK = null;   // 按了別的鍵：當作不丟了
}, true);
document.addEventListener('pointerdown', (ev) => {
  if (!EX_PICK || ev.target.id !== 'cv' || ev.button > 0 || typeof tileAt !== 'function') return;
  ev.stopImmediatePropagation(); ev.preventDefault();
  const t = tileAt(ev); if (!t) return; const dx = t[0] - P.x, dy = t[1] - P.y;
  if ((dx && dy) || (!dx && !dy)) { log('點同一直排或同一橫排的格子，或按方向鍵。'); return; }
  exPickGo([Math.sign(dx), Math.sign(dy)]);
}, true);
{ const H0 = hintText; hintText = function () { return EX_PICK ? EX_PICK_T(EX_PICK) : H0(); }; }

/* ---------- 打哪一格 ---------- */
const exSt = () => (S.flags || (S.flags = {}));
const exGasAt = (k) => OB[k] === O.EX_GAS;
const exLava = (k) => typeof O.YZU_LAVA !== 'undefined' && OB[k] === O.YZU_LAVA;
const exGroundFire = (k) => { const c = elCell(k); return (c && c.f === 'fire') || (typeof O.YZU_FLAME !== 'undefined' && OB[k] === O.YZU_FLAME); };
// 這一格對這個元素起不起反應（有人、或地面會變）
function exReact(kind, k) {
  const c = elCell(k);
  if (kind === 'fire') return (!c && elBurnable(k)) || (c && (c.f === 'ice' || c.f === 'oil')) || exGasAt(k) || !!xnAt(k);
  if (kind === 'ice') return (elWater(k) && !(c && c.f === 'ice')) || exGroundFire(k) || exLava(k) || xnHot(k);
  if (kind === 'water') return exGroundFire(k) || exLava(k) || xnHot(k);
  if (kind === 'thunder') return elWater(k) && !(c && c.f === 'ice');
  return false;
}
// 從你這裡往 d 走 n 格：撞到人停（算進去）、撞到牆停（不算）。水、熔岩、冰窟窿丟得過去
function exRay(d, n) {
  const out = []; let wall = '';
  for (let i = 1; i <= n; i++) {
    const x = P.x + d[0] * i, y = P.y + d[1] * i; if (!inb(x, y)) break; const k = K(x, y), e = entAt(x, y);
    if (e) { out.push({ x, y, k, e }); break; }
    if ((xnAt(k) || (elCell(k) || {}).f === 'wall') && !passable(x, y)) { out.push({ x, y, k, e: null }); break; }   // 桶、火盆、冰門：打得到、擋住後面
    if (!passable(x, y) && !elWater(k) && !exLava(k) && !(typeof dhBroken === 'function' && dhBroken(k))) { const o = OB[k]; wall = o && ODEF[o] && ODEF[o].n || '牆'; break; }
    out.push({ x, y, k, e: null });
  }
  return { cells: out, wall };
}
const EX_FX = [];   // { x0, y0, x, y, k, c, t0 }
function exFx(x, y, k, c) { if (EX_FX.length > 30) EX_FX.shift(); EX_FX.push({ x0: P.x, y0: P.y, x, y, k: k || 'fly', c, t0: performance.now() }); }
const EX_COL = { fire: '#ff8a3a', ice: '#bfe6ff', water: '#7ab8f0', thunder: '#ffe23a', oil: '#c8a870' };
// 打最近的、看得到的敵人
function exFoe(r) { return S.ents.filter(e => !e.dead && isHostile(e) && !e.follow && mdist(e, P) <= r && los(P.x, P.y, e.x, e.y)).sort((a, b) => mdist(a, P) - mdist(b, P))[0] || null; }
const exSkin = () => (S.farm ? S.farm.skin : EX.SKIN);
function exSpend(id) { if (id === 'waterskin') { fmS().skin = Math.max(0, exSkin() - 1); return; } const i = invPick(id); if (i >= 0) removeItem(i, 1); }
const EX_MISS = { fire: '能燒的東西（草、田、木板地、油、冰）', ice: '水或火', water: '火', thunder: '水面', oil: '落腳的地方' };

/* ---------- 一、二：符、油罐、冰魄、水囊 ---------- */
{ const F0 = useFu; useFu = function (idx, tgt) { const it = P.inv[idx]; if (it && ITEMS[it.id].fu === 'ex') return exUse(it.id, tgt); return F0(idx, tgt); }; }
function exUse(id, tgt) {
  const I = ITEMS[id], kind = I.ex;
  if (id === 'waterskin') {
    if (exSkin() <= 0) return log('水囊空了：走到水邊會自己裝滿。', 'bad');
    if (elHas(P, 'fire')) { exSpend(id); elOn(P, 'wet', P); elFx(P.x, P.y, 'splash'); log('你把水囊往頭上一澆，身上的火滅了。', 'good'); return passTime(2, { w: actW('item') }); }
  }
  const e = tgt && !tgt.dead && isHostile(tgt) ? tgt : exFoe(id === 'waterskin' ? EX.SKIN : EX.RNG);
  if (e) {   // 戰鬥中：對著那個敵人
    UI.bump(P, Math.sign(e.x - P.x), Math.sign(e.y - P.y)); exFx(e.x, e.y, 'fly', EX_COL[kind]); exSpend(id);
    log(`你把${I.n}${I.verb || '甩'}向${eName(e)}。`);
    elHit(e.x, e.y, kind, { by: P, r: I.r || 0, skipP: 1 });
    if (!isHostile(e) && !e.dead) provoke(e);
    return passTime(2, { w: actW('item') });
  }
  exPick(I.n, I.verb || '丟', id === 'waterskin' ? EX.SKIN : EX.RNG, (d) => exThrow(id, d));
}
// 火：碰到人、冰、油、沼氣就落；不然落在最遠那格能燒的草（別點著自己腳邊）
const exFireLand = (cells) => cells.find(c => c.e || (exReact('fire', c.k) && (elCell(c.k) || xnAt(c.k)))) || cells.find(c => c.e || exGasAt(c.k)) || cells.filter(c => exReact('fire', c.k)).pop();
// 戰鬥外：往 d 丟。落在第一個起反應的格子（冰符一路凍過去，搭一道冰橋）；油罐落在最遠那一格
function exThrow(id, d) {
  const I = ITEMS[id], kind = I.ex, n = id === 'waterskin' ? EX.SKIN : EX.RNG;
  if (!countItem(id)) return log(`身上沒有${I.n}了。`);
  if (id === 'waterskin' && exSkin() <= 0) return log('水囊空了：走到水邊會自己裝滿。', 'bad');
  UI.bump(P, d[0], d[1]);
  const { cells, wall } = exRay(d, n);
  if (!cells.length) return log(`${I.n}丟不過去：面前是${wall || '牆'}。`, 'bad');
  let hits;
  if (kind === 'oil') hits = [cells.find(c => c.e) || cells[cells.length - 1]];
  else if (kind === 'ice' && !I.r) { hits = []; for (const c of cells) { if (c.e || exReact('ice', c.k)) { hits.push(c); if (c.e || !elWater(c.k)) break; } else if (hits.length) break; } }   // 冰符：連著的水一路凍過去，碰到人或火停
  else if (kind === 'fire') { const c = exFireLand(cells); hits = c ? [c] : []; }
  else { const c = cells.find(c => c.e || exReact(kind, c.k)); hits = c ? [c] : []; }
  if (!hits.length) return log(`往那邊 ${n} 格內沒有${EX_MISS[kind]}。`);
  if (hits.every(c => !c.e && exLava(c.k))) return log('熔岩壓不熄。', 'bad');
  exSpend(id);
  for (const c of hits) { exFx(c.x, c.y, 'fly', EX_COL[kind]); elHit(c.x, c.y, kind, { by: P, r: I.r || 0, skipP: 1 }); }
  passTime(2, { w: actW('item') });
}

/* ---------- 火矢：拿弓、身上有油罐。技能列 U；有敵人射最近的，沒有就選方向 ---------- */
function exArrows() { return (P.exArrow || 0) + countItem('ex_oil') * EX.ARROWS; }
function exArrowOn() { return !!(S && P && isBow() && exArrows() > 0); }   // weapon2.js 加冰矢、雷矢時換掉
function exArrowTake() { if (!(P.exArrow > 0)) { takeItems('ex_oil', 1); P.exArrow = EX.ARROWS; } P.exArrow--; if (!P.exArrow) delete P.exArrow; }
function exArrowUse() {
  if (!isBow()) return log('要拿著弓才射得了火矢。');
  if (!exArrows()) return log('沒有油罐：箭頭蘸不到油。');
  const e = nearestFoe();
  if (e) { exArrowTake(); UI.bump(P, Math.sign(e.x - P.x), Math.sign(e.y - P.y)); exFx(e.x, e.y, 'fly', EX_COL.fire); hitOn(e, { mult: 1, label: '火矢' }); if (!e.dead) elHit(e.x, e.y, 'fire', { by: P, skipP: 1 }); P.next = 1; return passTime(2, { w: actW('attack') }); }
  exPick('火矢', '射', BOW_RANGE, (d) => {
    const { cells, wall } = exRay(d, BOW_RANGE), c = exFireLand(cells);
    UI.bump(P, d[0], d[1]);
    if (!cells.length) return log(`射不過去：面前是${wall || '牆'}。`, 'bad');
    if (!c) return log(`往那邊 ${BOW_RANGE} 格內沒有${EX_MISS.fire}。`);
    exArrowTake(); exFx(c.x, c.y, 'fly', EX_COL.fire);
    if (c.e) { hitOn(c.e, { mult: 1, label: '火矢' }); if (c.e.dead) return passTime(2, { w: actW('attack') }); }
    else log('火矢釘進地裡，燒了起來。');
    elHit(c.x, c.y, 'fire', { by: P, skipP: 1 }); P.next = 1; passTime(2, { w: actW('attack') });
  });
}
function exArrowView() {
  if (!exArrowOn()) return null;
  return { url: itemIconURL('ex_oil'), name: '火矢', n: exArrows(), on: !!EX_PICK && EX_PICK.n === '火矢', tip: `<b>火矢</b>　<small>還能射 ${exArrows()} 枝</small>\n蘸了油的箭：射中的敵人或那一格著火。\n<small>一個油罐蘸 ${EX.ARROWS} 枝；沒有敵人時選方向射（最遠 ${BOW_RANGE} 格）。</small>` };
}
function exArrowPress() { if (!exArrowOn() || !canAct()) return; lastAct = performance.now(); auto = null; exArrowUse(); }
{ const RB0 = renderSkillBar; renderSkillBar = function () {
  RB0.apply(this, arguments); if (!S) return;
  const el = $('skills'), old = el.querySelector('.sk[data-i="exa"]'), v = exArrowView();
  if (old) old.remove(); if (!v) return;
  el.insertAdjacentHTML('beforeend', cellHTML(v, 'U', 'exa')); shPlace();
}; }
{ const TF0 = tipFor; tipFor = function (i) { if (i === 'exa') { const v = exArrowView(); return v ? v.tip : ''; } return TF0(i); }; }
$('skills').addEventListener('click', (ev) => { const b = ev.target.closest('.sk[data-i="exa"]'); if (!b) return; ev.stopImmediatePropagation(); b.blur(); exArrowPress(); }, true);
addEventListener('keydown', (ev) => { if (ev.code !== 'KeyU' || ev.repeat || ev.ctrlKey || ev.metaKey || ev.altKey || PANEL || HEAD || AIM || PICKDIR || EX_PICK || /INPUT|TEXTAREA/.test((ev.target || {}).tagName || '')) return; if (exArrowOn()) { ev.preventDefault(); exArrowPress(); } });

/* ---------- 四、三種地形 ---------- */
// 單狐：冰湖（DH_ICE、上面沒東西的格子）登記成天生的冰；火打上去化出冰窟窿（S.dh.brk，天亮凍回去），化開的能冰釣（公洞的魚）
{ const B0 = MAPS.danhu.build; MAPS.danhu.build = function () {
  B0.apply(this, arguments);
  if (!EL_TERR.danhu) { const L = []; for (let k = 0; k < MW * MH; k++) if (GR[k] === G.DH_ICE && !OB[k]) L.push([k % MW, (k / MW) | 0]); elTerrainAdd('danhu', L, '冰'); }
}; }
const exDhHole = (k) => CUR_MAP === 'danhu' && GR[k] === G.DH_ICE && dhBroken(k);
function exDhMelt(x, y, r) {
  let n = 0; if (mapId() !== 'danhu' || CUR_MAP !== 'danhu') return 0;
  for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
    if (Math.abs(dx) + Math.abs(dy) > r || !inb(x + dx, y + dy)) continue; const k = K(x + dx, y + dy), c = EL_NAT.get(k);
    if (!c || c.f !== 'ice' || dhBroken(k) || entAt(x + dx, y + dy) || (P.x === x + dx && P.y === y + dy)) continue;   // 站著人的那格不化（不會把人丟下去）
    dhBrkList().push(k); DH_HOLEZ[k] = 'pub'; elFx(x + dx, y + dy, 'steam'); elFx(x + dx, y + dy, 'splash'); n++;
  }
  if (n && elNear(x, y)) { const f = exSt(); if (!f.exHole) { f.exHole = 1; log('冰面化出一個窟窿，黑水冒著白氣。帶著釣竿撞上去可以下竿；天亮就凍回去。', 'sys'); } }
  return n;
}
{ const T0 = tryMove; tryMove = function (dx, dy, atk) {
  const x = P.x + dx, y = P.y + dy, k = inb(x, y) ? K(x, y) : -1;
  if (S && !S.over && k >= 0 && exDhHole(k) && !entAt(x, y)) {
    if (!fishRod()) { log('冰窟窿，黑水冒著白氣。帶著釣竿可以在這裡下竿。'); return false; }
    DH_HOLEZ[k] = 'pub'; dhFish(k); return true;
  }
  return T0(dx, dy, atk);
}; }
// 炎州：基山村南邊、岩漿河北岸一處地火口（兩格天生的火，裡面一處火山玻璃）。冰、水壓熄 2 小時
const EX_VENT = [[49, 62], [49, 63]], EX_VENTK = EX_VENT.map(([x, y]) => K(x, y));
elTerrainAdd('yanzhou', EX_VENT, '火');
{ const B0 = MAPS.yanzhou.build; MAPS.yanzhou.build = function () {
  B0.apply(this, arguments);
  const put = (x, y, o, v) => { const k = K(x, y); OB[k] = o; OVAR[k] = v || 0; delete NODE_AT[k]; };
  for (let y = 62; y <= 65; y++) { put(48, y, O.YZU_CLIFF, (48 + y) % 3); put(50, y, O.YZU_CLIFF, (50 + y) % 3); }
  put(49, 65, O.YZU_CLIFF, 1); put(49, 62, 0); put(49, 63, 0);
  put(49, 64, O.GN_YZU_OBS); NODE_AT[K(49, 64)] = { o: O.GN_YZU_OBS, i: 0, n: 1, a: '岩漿河', cliff: false };
  put(51, 61, O.SIGN); SIGNS[K(51, 61)] = '「地火口」\n火底下壓著一窩火山玻璃。\n冰、水澆得熄一陣，兩小時後又燒起來。';
}; }
const exVentOff = () => (S.yzu && S.yzu.exOff) || {};
// 照存檔把壓熄的地火口從天生的火裡拿掉；到時候燒回來。有變才重建索引
function exVentSync() {
  if (!S || !S.yzu) return; const off = S.yzu.exOff || {}, L = EL_TERR.yanzhou || (EL_TERR.yanzhou = []);
  for (const k in off) if (S.t >= off[k]) { delete off[k]; if (+k === K(P.x, P.y) && mapId() === 'yanzhou') log('腳下的地火又竄了起來！', 'bad'); }
  const want = EX_VENTK.filter(k => !off[k]), have = L.filter(c => EX_VENTK.includes(c.k)).map(c => c.k);
  if (want.length === have.length && want.every(k => have.includes(k))) return;
  EL_TERR.yanzhou = L.filter(c => !EX_VENTK.includes(c.k)).concat(want.map(k => ({ k, f: 'fire', n: 1 })));
  if (mapId() === 'yanzhou') elIndex();
}
function exVentPress(x, y, r) {
  if (mapId() !== 'yanzhou') return 0; let n = 0; const s = yzuS(); s.exOff = s.exOff || {};
  for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
    if (Math.abs(dx) + Math.abs(dy) > r || !inb(x + dx, y + dy)) continue; const k = K(x + dx, y + dy);
    if (EX_VENTK.includes(k)) { if (!s.exOff[k]) n++; s.exOff[k] = S.t + EX.VENT_OFF; elFx(x + dx, y + dy, 'steam'); }
    else if (OB[k] === O.YZU_FLAME) { delete s.fl[k]; OB[k] = 0; elFx(x + dx, y + dy, 'steam'); n++; yzuLights(); }   // 畢方留下的地火：現成的熄火時刻，直接熄
  }
  if (n) { exVentSync(); const f = exSt(); if (!f.exVent && elNear(x, y)) { f.exVent = 1; log('地火被壓熄了，冒著白煙。趁它燒回來之前走過去。', 'sys'); } }
  return n;
}
// 瘴澤：五處沼氣（瘴氣最濃、靠著蟾窩與蠱蟲窩的爛泥上）。火碰到炸開，炸過的那片瘴氣淡一天，三天後再冒出來
const EX_GAS_NEAR = [[30, 33], [42, 47], [70, 52], [66, 30], [24, 58]];
let EX_GAS_AT = null;   // 每處的 [x, y]（地圖固定，第一次蓋圖時找好）
function exGasFind() {
  const lair = (x, y) => MAPS.zhangze.lairs.some(l => Math.abs(l.x - x) <= 1 && Math.abs(l.y - y) <= 1 || (l.tr && l.tr[0] === x && l.tr[1] === y));
  return EX_GAS_NEAR.map(([ax, ay]) => {
    for (let r = 2; r <= 6; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
      if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue; const x = ax + dx, y = ay + dy, k = K(x, y);
      if (inb(x, y) && GR[k] === G.MUD && !OB[k] && !ROAD[k] && !NODE_AT[k] && passable(x, y) && !elWater(k) && zzMiasma(x, y) === 2 && !lair(x, y)) return [x, y];
    }
    return null;
  }).filter(Boolean);
}
const exGasT = () => { const z = mzSt(); if (!Array.isArray(z.exGas)) z.exGas = []; return z.exGas; };
const exGasLive = (i) => { const t = exGasT()[i]; return !(t >= 0) || S.t - t >= EX.GAS_BACK; };
function exGasSync() {
  if (!EX_GAS_AT || mapId() !== 'zhangze' || CUR_MAP !== 'zhangze') return;
  EX_GAS_AT.forEach(([x, y], i) => { const k = K(x, y), on = exGasLive(i); if (on && !OB[k]) OB[k] = O.EX_GAS; else if (!on && OB[k] === O.EX_GAS) OB[k] = 0; });
}
{ const B0 = MAPS.zhangze.build; MAPS.zhangze.build = function () { B0.apply(this, arguments); if (!EX_GAS_AT) EX_GAS_AT = exGasFind(); }; }
function exGasBlow(i, by) {
  const [x, y] = EX_GAS_AT[i], k = K(x, y), bp = by === P, byN = elByName(by), T = exGasT();
  T[i] = S.t; if (OB[k] === O.EX_GAS) OB[k] = 0;
  EX_FX.push({ x, y, k: 'boom', t0: performance.now() });
  if (elNear(x, y)) { log('沼氣「轟」地一聲炸開，一團火從泥上翻起來！', 'bad'); UI.float(x, y, '轟！', '#ffb040'); edgeFlash('rgba(255,170,60,.45)'); }
  elHit(x, y, 'fire', { by, r: EX.GAS_R });
  for (let dy = -EX.GAS_R; dy <= EX.GAS_R; dy++) for (let dx = -EX.GAS_R; dx <= EX.GAS_R; dx++) {   // 站在裡面的吃一次傷害（4A 的路：elDmg）
    if (Math.abs(dx) + Math.abs(dy) > EX.GAS_R) continue; const e = P.x === x + dx && P.y === y + dy ? P : entAt(x + dx, y + dy);
    if (e && !e.dead && !(e === P && P._away)) elDmg(e, EX.GAS_DMG, 'fire', byN, bp);
  }
  EX_GAS_AT.forEach(([gx, gy], j) => { if (j !== i && exGasLive(j) && Math.abs(gx - x) + Math.abs(gy - y) <= EX.GAS_R) exGasBlow(j, by); });   // 連著炸
}
function exGasHit(x, y, r, by) {
  if (!EX_GAS_AT || mapId() !== 'zhangze') return;
  EX_GAS_AT.forEach(([gx, gy], i) => { if (exGasLive(i) && Math.abs(gx - x) + Math.abs(gy - y) <= r) exGasBlow(i, by); });
}
// 燒著的格子、著火的人碰到沼氣也會炸（每步看五處，不掃整張圖）
function exGasTick() {
  if (!EX_GAS_AT || mapId() !== 'zhangze') return;
  EX_GAS_AT.forEach(([x, y], i) => {
    if (!exGasLive(i)) return;
    for (const [dx, dy] of [[0, 0]].concat(DIRS)) {
      const nx = x + dx, ny = y + dy; if (!inb(nx, ny)) continue; const c = elCell(K(nx, ny)), e = P.x === nx && P.y === ny ? P : entAt(nx, ny);
      if (c && c.f === 'fire') return exGasBlow(i, c.bp ? P : c.by);
      if (!dx && !dy && e && elHas(e, 'fire')) return exGasBlow(i, e.el.bp ? P : e.el.by);
    }
  });
}
{ const M0 = MAPS.zhangze.miasma; MAPS.zhangze.miasma = function (x, y) {
  const lv = M0(x, y); if (!lv || !EX_GAS_AT || !S) return lv;
  const T = exGasT(); for (let i = 0; i < EX_GAS_AT.length; i++) if (T[i] >= 0 && S.t - T[i] < EX.GAS_THIN && Math.abs(EX_GAS_AT[i][0] - x) + Math.abs(EX_GAS_AT[i][1] - y) <= EX.GAS_MZR) return lv - 1;
  return lv;
}; }
Object.assign(ODEF[O.EX_GAS], { use() { UI.info('沼氣', '爛泥上一串一串冒著泡，一股臭蛋味直衝腦門。\n\n（碰到火會炸開一片：站在旁邊的都著火。炸過的那片瘴氣會淡一天。拿火符、火矢、火把從遠處點。）'); }, hint() { return zzHint('看', '碰到火會炸'); } });

// 打一格的時候順便：冰湖化洞、地火口壓熄、沼氣炸開
{ const H0 = elHit; elHit = function (x, y, kind, o) {
  const k0 = elKind(kind), r = (o && o.r) || 0, by = o && o.by;
  let press = 0; if ((k0 === 'ice' || k0 === 'water') && S && !S.over) press = exVentPress(x, y, r);
  const res = H0.apply(this, arguments);
  if (k0 === 'fire' && S && !S.over) { res.melt += exDhMelt(x, y, r); exGasHit(x, y, r, by); }
  res.douse += press; return res;
}; }
{ const MT0 = mapTick; mapTick = function (o) { MT0(o); if (!S || S.over) return; if (mapId() === 'yanzhou') exVentSync(); else if (mapId() === 'zhangze') { exGasSync(); exGasTick(); } exTownDouse(); }; }
{ const G0 = gotoMap; gotoMap = function () { const r = G0.apply(this, arguments); if (mapId() === 'yanzhou') exVentSync(); exGasSync(); return r; }; }
{ const ML0 = mapLoad; mapLoad = function () { ML0(); if (mapId() === 'yanzhou') exVentSync(); exGasSync(); }; }

/* ---------- 五、鎮上起火：附近的大人提水來潑 ---------- */
const EX_DOUSE_SAY = {
  '': ['水！快拿水來！', '別讓它燒到屋子！', '再潑一桶！'], nanshan: ['灰底下還有火星，潑透！', '又起火了，快潑！'], beishan: ['雪水，快！', '別燒到帳子那邊！'],
  dongshan: ['井裡打水，快！', '誰家的火？先潑熄再說！'], kunlun: ['山上風大，快滅了！', '別燒到經幡！'], haine: ['水桶呢？先潑！', '快，別燒過街！'], haiwai: ['海水多的是，潑！', '船板別讓它燒著！']
};
const EX_DOUSER = new Map();   // 著火的格 → 誰去潑（不存檔）
const exAdult = (e) => !e.dead && e.k === 'npc' && childOk(e) && !DEF[e.def].guard && e.st === 'n' && !e.follow && !e.down && !(e.ko > S.t) && !e.el && !isHostile(e) && !e._law;
function exTownDouse() {
  if (!EL_NF || P._away) { if (EX_DOUSER.size) EX_DOUSER.clear(); return; }
  const fires = []; for (const c of EL_AT.values()) if (c.f === 'fire' && c.t) fires.push(c);
  for (const [k] of EX_DOUSER) if (!fires.some(c => c.k === k)) EX_DOUSER.delete(k);
  for (const c of fires) {
    if (EX_DOUSER.has(c.k)) continue;
    const x = c.k % MW, y = (c.k / MW) | 0, busy = new Set(EX_DOUSER.values());
    const e = S.ents.filter(e => !busy.has(e.id) && exAdult(e) && Math.abs(e.x - x) + Math.abs(e.y - y) <= EX.DOUSE_R).sort((a, b) => mdist(a, { x, y }) - mdist(b, { x, y }))[0];
    if (e) EX_DOUSER.set(c.k, e.id);
  }
}
// 被派去潑水的人：走到火旁邊、潑、說一句
{ const N0 = npcTurn; npcTurn = function (e) {
  if (EX_DOUSER.size && e.k === 'npc') for (const [k, id] of EX_DOUSER) {
    if (id !== e.id) continue; const x = k % MW, y = (k / MW) | 0, c = EL_AT.get(k);
    if (!c || c.f !== 'fire' || !exAdult(e)) { EX_DOUSER.delete(k); break; }
    if (Math.abs(e.x - x) + Math.abs(e.y - y) <= 1) {
      EX_DOUSER.delete(k); UI.bump(e, Math.sign(x - e.x), Math.sign(y - e.y)); elHit(x, y, 'water', { by: e });
      if (elNear(x, y)) { const L = EX_DOUSE_SAY[(MAPS[mapId()] || {}).region || ''] || EX_DOUSE_SAY['']; say(e, pick(L)); }
      return;
    }
    const nb = DIRS.map(([dx, dy]) => [x + dx, y + dy]).filter(([nx, ny]) => passable(nx, ny, e) && !entAt(nx, ny) && !(P.x === nx && P.y === ny)).sort((a, b) => Math.abs(a[0] - e.x) + Math.abs(a[1] - e.y) - Math.abs(b[0] - e.x) - Math.abs(b[1] - e.y))[0];
    if (nb && stepTo(e, nb[0], nb[1], 400)) return;
    break;
  }
  return N0(e);
}; }

/* ---------- 畫：飛過去的東西、落點閃一下、沼氣炸開；壓熄的地火口 ---------- */
{ const DS0 = drawSparks; drawSparks = function (now, dn) {
  DS0(now, dn); if (!EX_FX.length) return;
  for (let i = EX_FX.length - 1; i >= 0; i--) { const f = EX_FX[i], t = (now - f.t0) / (f.k === 'boom' ? 900 : 650); if (t >= 1) { EX_FX.splice(i, 1); continue; } if (t >= 0) exDrawFx(vg, f, t); }
}; }
{ const A0 = amGround; amGround = function (now) {
  A0(now); if (!S || mapId() !== 'yanzhou' || !S.yzu || !S.yzu.exOff) return;
  const [x0, y0, x1, y1] = elView();
  for (const k in S.yzu.exOff) { const x = k % MW, y = (k / MW) | 0; if (x < x0 || x > x1 || y < y0 || y > y1) continue; exDrawVentOff(vg, x * 16 - camx, y * 16 - camy, +k, now, S.yzu.exOff[k] - S.t <= 10); }
}; }
