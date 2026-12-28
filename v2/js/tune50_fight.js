'use strict';
/* V2-B6 戰鬥數值（第 50 批；說明 docs/specs/batch50/b50_B6.md，改前改後的數字 num_B6.md）。
 * 舊資料與別的檔的數字都在這裡覆寫；放在 weapon2.js、gear2.js、foe_affix.js 之後、child.js 之前。沒有新的存檔欄位。 */
const VF = {
  BITE: .25, BITE_D: .5,                               // 轉身走開：補一下的機會、傷害是平常的幾成
  NEAR_H: -.25, NEAR_D: .7, MOVE_H: -.15,              // 弓弩：貼身的命中、傷害；剛走完一步那一箭的命中
  RING: [1, 1, 1, 1.65, 2.9], RING3: [1, 1, 1, 1.4, 2.9],                           // 普通怪的傷害，照圈（foe_affix.js ypRing：0 灰窯、1 西山、2–4 第一到第三圈）；RING3 是霸主的，目標約平常的兩到三倍重
  GUARD: 1.7, GUARD_B: 15, GUARD_SH: 1.9, GUARD_SHB: 35,            // 防住重擊：下一擊的倍率（空手拿兵器／拿盾）；拿盾時對方的行動條退多少（失衡是 50）
  ICE_B: 25                                            // 霜紋發動：對方的行動條退多少
};

/* ---------- 一、表 ---------- */
// 怪的傷害（血不動）
const VF_FOE = { wolf: .85, boar: .75, deserter: .75, bandit: .75, kl_chimera: .5, kl_tulou: .6, kl_qinyuan: .62, dh_zhuhuai: .7, zb_yayu: .8, zd_fei: .8, sw3_bao: .8, hyn_yuan: .85 };
for (const id in VF_FOE) { const E = FOE[id], sc = (r) => r && r.map(x => Math.max(1, Math.round(x * VF_FOE[id]))); E.dmg = sc(E.dmg); if (E.heavy) E.heavy = sc(E.heavy); }
FOE.kl_chimera.hp = Math.round(FOE.kl_chimera.hp * .8);   // 合獸只降傷害要降到比灰髯狼還輕才夠，血也降兩成
// 往枯骨獸徑那條路邊的山豬窩（離路 3 格）挪到獸徑東南角，離每條路都超過 12 格
{ const l = LAIRS.find(l => l.src && l.src[0] === 'kugu' && l.src[1] === 't2'); l.x = 26; l.y = 75; l.tr = [27, 74]; }
// 兵器傷害 [下, 上]、護具護甲
const VF_IT = {
  axe2h: [9, 14], xx_yaofu: [13, 18], xx_lunfu: [13, 18], yq_xuanbing: [13, 17],
  yq_chaifu: [6, 9], yq_shichui: [6, 9], yq_hezui: [6, 9], yq_cutie: [6, 9], yq_jian1: [6, 9], yq_munu: [7, 10],
  xx_heidao: [10, 13], xx_tongdao: [9, 14], xx_wudao: [10, 13], xx_binfu: [9, 12], xx_xiangchui: [9, 12], xx_linqiang: [8, 13], xx_chaocha: [8, 13], xx_jinu: [10, 12],
  xx_langchang: 15, xx_huanjia: 15, xx_linjia: 18, xx_guiyi: 21, xx_guidun: 13,
  xx_l_shuang: [10, 13], xx_l_cha: [8, 13], xx_l_dun: 13,   // 傳奇跟著同一種的打造件走，不能反而比較差
  zd_jia: 17, zn_jia: 13
};
for (const id in VF_IT) {
  const v = VF_IT[id], k = Array.isArray(v) ? 'dmg' : 'armor', R = CK.duan.recipes.find(r => r.outItem === id);
  ITEMS[id][k] = v; if (SHL_DATA.BASES[id]) SHL_DATA.BASES[id][k] = v;
  if (R && R.eff) R.eff = R.eff.replace(/傷害 \d+–\d+/, `傷害 ${[].concat(v).join('–')}`).replace(/護甲 \+\d+/, `護甲 +${v}`);
}
// 空手：剛開始 1–3 → 2–4，練上去之後跟原本一樣
{ const F0 = weaponDmg; weaponDmg = function () {
  const r = F0.apply(this, arguments); if (P.eq.main) return r;
  const lv = profLv(weaponType()); return [r[0] + (lv < 8 ? 1 : 0), r[1] + (lv < 6 ? 1 : 0)];
}; }
// 淬紋放核 28% → 35%（雷紋另有自己的數，不動）；已經淬好的照原本存的數
YQ.vCore = 35; for (const k of ['fire', 'ice', 'water']) AFX['yq_w_' + k].r[1] = YQ.vCore;
AFX.yq_w_ice.t += '，出手慢一拍';
{ const F0 = yqPut; yqPut = function (e, k) {
  if (k === 'ice' && yqEl() === 'ice' && e.k === 'mon' && !e.dead && e.hp > 0 && !elImm(e, 'ice')) e.bar = Math.max(ATB.STAG_B, (e.bar || 0) - VF.ICE_B);
  return F0.apply(this, arguments);
}; }

/* ---------- 二、怪出手：照圈的傷害、防住重擊有回報 ---------- */
// 只有野外的怪；首領、懸賞對象、地城、鬥坑、獵物、披蓑獸（本來就最重）照舊
function vfRingM(e) {
  if (e.k !== 'mon' || e.dun || !outdoors() || ypLeader(e) || e.pitB !== undefined || ypBase(e).prey || e.mon === 'sw3_ao') return 1;
  return (e.yp && e.yp.length > 2 ? VF.RING3 : VF.RING)[ypRing(mapId())];
}
let VF_M = 1;                    // 正在出手的那隻的倍率
const VF_ACT = new Set();        // 這一步裡出過手的（走開時不再補）
{ const F0 = hurtMult; hurtMult = function () { return F0.apply(this, arguments) * VF_M; }; }
{ const F0 = foeAct; foeAct = function (e) {
  const m = VF_M, guard = P.defend && !P._away && mdist(e, P) === 1 && foeIntent(e) === 'heavy'; let r;
  VF_M = vfRingM(e); try { r = F0.apply(this, arguments); } finally { VF_M = m; }
  if (r) VF_ACT.add(e);
  if (r && guard && !S.over) {
    const sh = hasShield(); P.next = Math.max(P.next || 1, sh ? VF.GUARD_SH : VF.GUARD);
    if (!e.dead) e.bar = Math.max(ATB.STAG_B, (e.bar || 0) - (sh ? VF.GUARD_SHB : VF.GUARD_B));
    log(sh ? `你用盾頂開${eName(e)}的重擊，${WD_HUMAN(e) ? '他' : '牠'}晃了一下：你下一擊更重。` : `你架住了${eName(e)}的重擊：下一擊更重。`, 'good'); UI.float(P.x, P.y, '架住', '#9fc3e8');
  }
  return r;
}; }

/* ---------- 三、走開：貼身的怪可能補一下 ---------- */
// 灰窯、西山（含那裡的地城）不補；正在蓄力、唸咒的騰不出手（走開本來就是對付重擊的辦法）；失衡、被困的也不補
const vfBiteOn = () => ypRing(mapId()) >= 2;
const vfCanBite = (e) => e.k === 'mon' && !e.dead && e.aw && isHostile(e) && !e.follow && !e.sb && !e.charged && !ypStuck(e);
let VF_MV = -1;                  // 剛走完一步：那時的 S.turn（弓弩用）
{ const F0 = tryMove; tryMove = function () {
  if (!S || S.over) return F0.apply(this, arguments);
  const x = P.x, y = P.y, m = mapId(), L = vfBiteOn() && !(P.evade > 0) ? S.ents.filter(e => mdist(e, P) === 1 && vfCanBite(e)) : [];
  VF_ACT.clear(); const r = F0.apply(this, arguments);
  if (!r || (P.x === x && P.y === y)) return r;
  VF_MV = S.turn;
  if (mapId() === m) for (const e of L) if (!S.over && !VF_ACT.has(e) && vfCanBite(e) && rnd() < VF.BITE) vfBite(e, x, y);
  return r;
}; }
// 借原本的出手去算（閃躲、護甲、護身、受傷都照舊）：FOE 暫時換成一份只會打這一下的；牠還沒跟上來時，當作站在你剛離開的那一格打
function vfBite(e, x, y) {
  const id = e.mon, F = FOE[id], B = ypBase(e), k = VF.BITE_D * (e.yp ? ypDm(e) : 1), pi = e.pi, at = mdist(e, P) === 1 ? null : [e.x, e.y];
  FOE[id] = Object.assign(Object.create(B), { ypE: e, ypB: B, name: eName(e), pat: ['atk'], dmg: B.dmg.map(v => v * k), verbs: { atk: B.beast ? '趁你轉身追著補了一口' : '趁你轉身補了一下' } });
  if (at) { e.x = x; e.y = y; }
  try { foeAct(e); } finally { FOE[id] = F; e.pi = pi; if (at && e.x === x && e.y === y) [e.x, e.y] = at; }
  UI.refresh();
}

/* ---------- 四、弓弩：貼身、剛走完一步 ---------- */
{ const F0 = strike; strike = function (e, o) {
  if (!o || o.elDmg || !isBow()) return F0.apply(this, arguments);
  const near = mdist(e, P) <= 1, mv = VF_MV === S.turn && o.label !== '先射的一箭'; if (!near && !mv) return F0.apply(this, arguments);
  return F0.call(this, e, Object.assign({}, o, { hit: (o.hit || 0) + (near ? VF.NEAR_H : 0) + (mv ? VF.MOVE_H : 0) }, near && { mult: (o.mult || 1) * VF.NEAR_D }));
}; }

/* ---------- 五、提示列 ---------- */
{ const F0 = fightHint; fightHint = function () {
  const t = F0.apply(this, arguments); if (!t) return t;
  const L = S.ents.filter(e => mdist(e, P) === 1 && e.k === 'mon' && !e.dead && e.aw); if (!L.length) return t;
  const s = vfBiteOn() && L.some(vfCanBite) ? t.replace('走遠甩掉', '走遠甩掉（轉身可能被補一下）') : t;
  return isBow() ? '貼太近，箭射不準也沒勁　' + s : s;
}; }
{ const F0 = hintText; hintText = function () { return F0.apply(this, arguments).replace('下一手是重擊：防禦、走開', '下一手是重擊：防禦（架住後你下一擊更重）、走開'); }; }
{ const T0 = TIPS.defend; TIPS.defend = function () { const t = T0.apply(this, arguments); t.now += '架住重擊的話，你下一擊更重，拿盾的又更重一些。'; return t; }; }
