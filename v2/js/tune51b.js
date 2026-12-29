'use strict';
/* V2-D9 戰鬥數值重調（第 51 批；說明 docs/specs/batch51/b51_D9.md，改前改後的數字 num_D9.md，量法 meas_D9/）。
 * 放在 foe_ai.js、tune51.js、ally_ai.js 之後、child.js 之前：D1 敵人的打法、D2 同伴、C3 數值第二輪合在一起之後，互相踩到的在這裡蓋掉。沒有新的存檔欄位。 */
const WMF = {
  // 火符打中另外燒幾點：普通的、怕火的（不吃的不扣）
  FIRE: [6, 6],
  // 雷符：傷害（原本 6）；身上不濕的麻得短，行動條先還牠多少；濕的多痛幾倍（原本 1.5）、多麻幾拍
  ZAP: 5, NUMB: 60, WET: 2, WET_N: 1,
  // 同時貼著你的上限，照圈（ypRing）
  CAP: [2, 3, 3, 3, 3],
  // 被圍著轉身，每隻補的那一下是平常的幾成，照圈（第三圈的怪本來就打得重）；同一隻幾手內補過就照平常的機會
  PACK_D: [1.3, 1.3, 1.3, 1.3, .3], AGAIN: 4, BITE: VF.BITE,
  // 怪想打你的同伴時，幾成真的打他（其餘照樣找你）：你也貼著牠、牠只貼著同伴、首領；繞過他的時候幾成機會一手走兩格
  PAL: [.15, .15, .05], SLIP: 1,
  // 前排最多迎到離你幾格的怪那裡，更遠的、還沒人打過的等牠過來；怪繞過他時、已經貼上你時，他幾成的機會慢一手才跟過去
  LEAD: 2, HOLD: [1, .8],
  // 挨了箭：幾成的機會那一手竄兩格，照圈
  RUSH: [.25, .25, .4, 1, 1],
  // 剛射完一箭就從貼身的怪旁邊退開：[補一下的機會, 傷害是平常的幾成]，照圈（原本不分，都照 VF.BITE、BITE_D；一路退不射的照舊）
  BOW: [[.25, .5], [.25, .5], [.25, .5], [.8, .8], [.8, .8]],
  // 「不沾水」講過之後幾分鐘內不再擋（一步 2 分；還在潑就往後延，算同一場）
  DRY: 60,
  // 詹雲帆替你擋半下的機會（buddy.js YF_N.GUARD，原本 .25）
  GUARD: .15,
  // 本事的倍率（buddy.js YF_WHO）：前排開場那一下原本 2 倍，常常直接少一隻；後排三位原本 1.6、1.5、1.6，對首領幫得太少
  SK: { np_shigan: 1.4, kl_cook: 1.4, qq2_inn: 1.8, hs2_yu: 1.8, qg_pilot: 1.8 },
  // 同伴：後排本事隔幾手、治傷隔幾手、你掉到幾成就治（ally_ai.js WE_PAL）
  WE: { CD: 3, HCD: 7, HEAL: .75 },
  // 第三圈平常的怪、霸主的傷害倍率（tune50_fight.js VF.RING、RING3，原本 2.9）
  R4: 3.2,
  // 第二圈平常的怪（原本 1.65）：射手放慢之後那一圈偏輕
  R3: 1.8,
  // 射手兩次出手之間隔幾手、被貼近時幾手才退一步（foe_ai.js WDF，原本 3、3）；剛盯上你先等幾手才出第一下（原本馬上）
  GAP: 5, BACK: 6, GAP0: 4,
  // 走得慢的首領：你在幾格內、連著幾手沒被碰到就撲
  LEAP: [2, 4], LEAP_N: 2
};

VF.RING[4] = VF.RING3[4] = WMF.R4; VF.RING[3] = WMF.R3;

/* ---------- 一、符 ---------- */
// 只管你丟的符（WCN_FU 是 tune51.js 記的）；兵器的雷紋、雷矢、怪的雷、水裡的雷都照舊
{ const F0 = elHit; elHit = function (x, y, kind, o) {
  const k = elKind(kind); if (!WCN_FU || !o || o.by !== P || (k !== 'fire' && k !== 'thunder')) return F0.apply(this, arguments);
  const wet = new Set(S.ents.filter(e => elHas(e, 'wet')));
  if (k === 'thunder') { const e = entAt(x, y); o = Object.assign({}, o, { pow: WMF.ZAP * (wet.has(e) ? WMF.WET / EL.WET_ZAP : 1) }); }
  const r = F0.call(this, x, y, kind, o);
  for (const e of r.ents) {
    if (e === P || e.dead) continue;
    if (k === 'fire') hitOn(e, { elDmg: WMF.FIRE[elWeak(e, k) > 1 ? 1 : 0], label: '火' });
    else if (wet.has(e)) { if (elHas(e, 'shock')) e.el.shock += WMF.WET_N; }
    else if (e.k === 'mon') e.bar = (e.bar || 0) + WMF.NUMB;
  }
  return r;
}; }

// 不吃水的（水族、泡在水裡的）潑了不會濕，先水後雷是白花一手：第一次潑先講，不花符也不花一手；再丟一次就照丟（第 52 批）
let WMF_DRY = -1;
const wmfSaid = () => S.t < WMF_DRY && WMF_DRY - S.t <= WMF.DRY;
const wmfDry = (e) => !!e && e.k === 'mon' && !e.dead && elImm(e, 'water');
{ const F0 = exUse; exUse = function (id, tgt) {
  if (ITEMS[id].ex !== 'water' || (id === 'waterskin' && (exSkin() <= 0 || elHas(P, 'fire')))) return F0.apply(this, arguments);
  const e = tgt && !tgt.dead && isHostile(tgt) ? tgt : exFoe(id === 'waterskin' ? EX.SKIN : EX.RNG), said = wmfSaid();
  if (!wmfDry(e)) return F0.apply(this, arguments);
  WMF_DRY = S.t + WMF.DRY; if (said) return F0.apply(this, arguments);
  UI.float(e.x, e.y, '不沾水', '#cfd8dc');
  log(`${eName(e)}不沾水，潑了也不會濕${elWeak(e, 'thunder') > 1 ? '；牠怕雷，直接丟雷符' : ''}。真要潑就再丟一次。`, 'sys');
}; }
// 講過之後，那幾種頭上（意圖記號左邊）多一個劃掉的水滴；帶著水符時提示列也先講
let WMF_DI = null;
function wmfDryIcon() {
  if (!WMF_DI) { const [c, g] = mkc(9, 9); PX(g, ['....o....', 'ro.oao...', 'rroabao..', '.orrbbao.', '.oarrbbo.', '.obbrrbo.', '.obbbrro.', '..obbbrro', '...ooo.ro'], { o: '#1c1622', a: '#a8dcff', b: '#4aa0f0', r: '#ff5a48' }, 0, 0); WMF_DI = c; }
  return WMF_DI;
}
{ const F0 = foeMarks; foeMarks = function (e, sx, dy) { F0.apply(this, arguments); if (wmfDry(e) && wmfSaid()) vg.drawImage(wmfDryIcon(), sx - 5, (e.hp < e.mhp ? dy - 3 : dy) - 9); }; }
{ const F0 = fightHint; fightHint = function () {
  let t = F0.apply(this, arguments); if (t && isBow() && WMF.BOW[ypRing(mapId())][0] > .5) t = t.replace('貼太近，箭射不準也沒勁', '貼太近，射不準也沒勁，射完就退多半挨一下').replace('（轉身可能被補一下）', '');
  if (!t || /^(〔|貼)/.test(t) || !countItem('ex_fu_water')) return t;
  const e = S.ents.filter(o => !o.dead && o.k === 'mon' && o.aw && mdist(o, P) <= BOW_RANGE).sort((a, b) => mdist(a, P) - mdist(b, P))[0];
  return wmfDry(e) ? `〔不沾水〕水符對牠沒用${elWeak(e, 'thunder') > 1 ? '，直接丟雷符' : ''}　${t.split('　')[0]}` : t;
}; }

/* ---------- 二、被圍著走開 ---------- */
// 四面都站滿時最後貼上來的那隻退開一格（foe_ai.js wdfOver），你才有口子走：第一圈以外同時貼身的上限 4 → 3
WDF.CAP = WMF.CAP; WDF.GAP = WMF.GAP; WDF.BACK = WMF.BACK;
// 你在走的那一手，牠們只在後面追，不繞到前面去占位（不然快的一群每一步都把你重新圍住，一步都走不開）；站住打就照樣各占一面
// 轉身那一下補得重；同一隻 AGAIN 手內補過了，只剩平常的機會（速度快的一群原本每一步都補滿，補到死）
{ const F0 = vfBite; vfBite = function (e) {
  if (S.turn - e.wmBt <= WMF.AGAIN && rnd() * VF.BITE > WMF.BITE) return;
  e.wmBt = S.turn; return F0.apply(this, arguments);
}; }
let WMF_AT = -1, WMF_SH = -9;
// 上一手射了箭：弓還沒收好，這一步退開怪趕得上
const wmfShot = () => isBow() && S.turn - WMF_SH === 1;
{ const F0 = strike; strike = function (e, o) { if (isBow() && o && !o.elDmg) WMF_SH = S.turn; return F0.apply(this, arguments); }; }
{ const F0 = tryMove; tryMove = function () { const a = WMF_AT; WMF_AT = P ? K(P.x, P.y) : -1; const b = VF.BITE, d = VF.BITE_D; if (S) { const r = ypRing(mapId()); WCN.PACK_D = WMF.PACK_D[r]; if (wmfShot()) [VF.BITE, VF.BITE_D] = WMF.BOW[r]; } try { return F0.apply(this, arguments); } finally { WMF_AT = a; VF.BITE = b; VF.BITE_D = d; } }; }
{ const F0 = wdfSide; wdfSide = function (e) { return WMF_AT >= 0 && WMF_AT !== K(P.x, P.y) ? false : F0.apply(this, arguments); }; }

/* ---------- 三、同伴：怪不會一直咬著他不放 ---------- */
{ const F0 = wdfPick; wdfPick = function (e, L, adj) { const t = F0.apply(this, arguments); return t.yf && wdfSt(e) !== 'slow' && rnd() >= WMF.PAL[wdfBoss(e) ? 2 : adj ? 0 : 1] ? P : t; }; }
Object.assign(WE_PAL, WMF.WE); YF_N.GUARD = WMF.GUARD; for (const d in WMF.SK) YF_WHO[d].sk[3] = WMF.SK[d];
// 詹雲帆本來就會替你擋半下，再黏著打你的那隻不放就太多了：改成先上。溫守田站定了才動，剛好堵住你身邊的空位：改成先打正在打你的
WE_ROLE.kl_cook[1] = 'bold'; WE_ROLE.xk_chief[1] = 'guard';
// 前排：跑太前面的話，你站著時怪全被他拖在外面咬不到你，你走上去時又剛好走進一群裡
{ const F0 = wePalGo; wePalGo = function (e, x, y) {
  const o = e.yf && WE_ROLE[e.def] && WE_ROLE[e.def][0] === 'front' && S.yf.cur.ord === 'fight' && !(x === P.x && y === P.y) && entAt(x, y);
  return o && o.k === 'mon' && wdfSt(o) !== 'shoot' && mdist(e, P) < WMF.LEAD && (mdist(o, P) > WMF.LEAD ? o.hp === o.mhp && !(o.trapW > 0) && mdist(e, P) === WMF.LEAD - 1 : rnd() < WMF.HOLD[mdist(o, P) > 1 ? 0 : 1]) ? true : F0.apply(this, arguments);
}; }

/* ---------- 四、弓弩：退著射不是白射 ---------- */
// 遠程的：射手、會念咒的、隔空放氣候的（冰是貼身的）
const wmfFar = (e) => wdfSt(e) === 'shoot' || (FOE[e.mon] && FOE[e.mon].pat || []).includes('chant') || !!(XN_FOE[e.mon] && XN_FOE[e.mon].el !== 'ice');
const wmfBig = (e) => wdfBoss(e) && isSlow(e);
{ const F0 = foeChase; foeChase = function (e) {
  if (window.WD_OFF || P._away) return F0.apply(this, arguments);
  if (wmfBig(e)) return wmfLeap(e) || F0.apply(this, arguments);
  if (e.wdGap === undefined && wdfSt(e) === 'shoot') e.wdGap = WMF.GAP0;
  // 遠程的被你從外面貼上來的那一手來不及換手，不出手（走過去已經挨過箭了，不再多吃一下）
  if (wmfFar(e) && !wdfBoss(e) && !e.charged) { const f = e.wmFar; e.wmFar = mdist(e, P) > 1; if (f && !e.wmFar) return; }
  const hit = e.hp < (e.wdHp === undefined ? e.mhp : e.wdHp), x = e.x, y = e.y, by = mdist(e, P) > 1 && !e.charged && wdfPals(e).length;
  F0.apply(this, arguments);
  // 繞過同伴來找你的多搶一步：不然他跟著擋，牠繞一整場誰也沒咬到
  if (by && !e.dead && !S.over && !e.charged && !e.wdRun && (e.x !== x || e.y !== y) && mdist(e, P) > 1 && rnd() < WMF.SLIP) { wdfSide(e); return; }
  // 挨了箭的那一手多竄一格：不然從 5 格外射到牠貼上來就死了，一下都挨不到
  if (hit && isBow() && !e.dead && !S.over && !e.charged && !wdfBoss(e) && !e.wdRun && !(e.wdNo > 0) && !/slow|shoot/.test(wdfSt(e)) && (e.x !== x || e.y !== y) && mdist(e, P) > 1 && rnd() < WMF.RUSH[ypRing(mapId())]) wdfSide(e) || wdfGo(e);
}; }

/* ---------- 五、走得慢的首領（窯屍王）：退著射射不完，牠會往前撲 ---------- */
// 用現成的蓄力：這一手弓起身子、標出要撲過去的格子，下一手撲到那裡重擊。往旁邊或往後走開一格就落空，打到失衡照樣打斷
function wmfLeap(e) {
  if (e.wmL && !e.charged) delete e.wmL;
  const d = mdist(e, P), [a, b] = WMF.LEAP;
  if (e.charged) {
    if (!e.wmL) return false;
    const L = e.wmL; delete e.wmL;
    for (let i = L.length - 1; i >= 1 && mdist(e, P) > 1 && wdfFree(L[i] % MW, (L[i] / MW) | 0, e); i--) wdfMove(e, L[i]);
    return false;
  }
  e.wmN = d >= a && d <= b && los(e.x, e.y, P.x, P.y) ? (e.wmN || 0) + 1 : 0;
  if (e.wmN <= WMF.LEAP_N) return false;
  const p = wdfWay(e, (x, y) => mdist({ x, y }, P) === 1, b); if (!p) return false;
  e.wmN = 0; e.wmL = [K(P.x, P.y), ...p]; e.charged = 1; e._rt = 0;
  log(`${eName(e)}弓起身子要撲過來：下一手是重擊，走開一格就撲空！`, 'bad'); UI.stopAuto(); return true;
}
// 紅底紅框（不用 xnTile：那個中間有元素小圖，會看成地上著火）
const wmfMark = (x, y, now) => { x = Math.round(x); y = Math.round(y); R(vg, 'rgba(255,60,40,.3)', x + 1, y + 1, 14, 14); const c = ((now / 220) | 0) % 2 ? '#ff5a48' : '#ffd0c0'; for (const q of [[1, 1, 14, 1], [1, 14, 14, 1], [1, 1, 1, 14], [14, 1, 1, 14]]) R(vg, c, x + q[0], y + q[1], q[2], q[3]); };
{ const F0 = amGround; amGround = function (now) {
  F0.apply(this, arguments); if (!S) return;
  for (const e of S.ents) if (e.wmL && e.charged && !e.dead) for (const k of e.wmL) if (outdoors() || VIS[k]) wmfMark((k % MW) * 16 - camx, ((k / MW) | 0) * 16 - camy, now);
}; }

/* ---------- 六、寵物「去嚇」：你花一手，牠要真的慢一手 ---------- */
// 原本嚇住只退一步、行動條退到 −50：你這一手過完就長回來了，牠走回來剛好先咬你一口，等於你白花一手。現在牠回到你身邊的第一手還在怕，不出手
{ const F0 = xmScare; xmScare = function (e) {
  const m = !xmWont(e) && e.bad !== 'dan' && (e.sc || 0) <= S.t && xmScareAt(e); if (m) m.wmSc = 1;
  return F0.apply(this, arguments);
}; }
{ const F0 = foeChase; foeChase = function (e) {
  if (e.wmSc && !P._away && mdist(e, P) === 1) { delete e.wmSc; UI.float(e.x, e.y, '不敢上前', '#cfd8dc'); return; }
  return F0.apply(this, arguments);
}; }

/* ---------- 七、花費：你走一步，追你的不必整張重找路 ---------- */
// 舊路接上你剛走的那一格就好；接起來比直線多繞兩步以上才重找（foe_ai.js wdfPath 原本你每走一步每隻都重找，是打架時最花的）
{ const F0 = wdfPath; wdfPath = function (e) {
  const p = e._path, a = e._pt, tk = K(P.x, P.y);
  if (p && p.length && a !== tk && mdist(P, { x: a % MW, y: (a / MW) | 0 }) === 1) {
    if (p[1] === tk) p.shift(); else p.unshift(tk);
    if (p.length <= mdist(e, P) + 1) { e._pt = tk; return true; }
    e._path = null;
  }
  return F0.apply(this, arguments);
}; }
