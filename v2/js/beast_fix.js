'use strict';
/* 第 44 批 4E 連起來：野外的寵物（貂、猴、鷹）、「夥伴」頁列坐騎、寵物與坐騎對元素的反應、說明頁「夥伴」「元素」。畫在 art_beast_fix.js。
 * 只接縫：寵物照 4B（pwKindAdd、pwAfAdd、pwAdd、pwTabAdd、PW_AVOID），捕捉照 4C（zqCatchAdd、ZQ_STEP、zqHeadURL、ZQ_WSPR），元素照 4A（elCell、elWater、elOn、elMelt）。
 * 存檔只多 S.pw.syBark（狗為你身上的火叫過的那一天）。數字全在 SY_N。 */
const SY_N = {
  NJ: 0.85, XX: 1, ZD: 0.25, ZG: 0.25, XY: 1.1, WF: 0.7, FB: [3, 8], YY: 14, FC: 1.3,   // 詞綴（audit_4E.md 有帳）
  SHOP: [7, 19]
};

/* ---------- 一、野外的寵物：貂、猴、鷹 ---------- */
const SY_AF = {
  sy_nj: { n: '暖頸', d: '寒意長得慢一點' }, sy_xx: { n: '雪行', d: '下雪天走路不慢' }, sy_tun: { n: '囤食', d: '曬架上的不被叼走', w: 'b' }, sy_zd: { n: '鑽洞', d: '挖礦偶爾多一塊' },
  sy_zg: { n: '摘果', d: '採藥偶爾多一份' }, sy_xy: { n: '學樣', d: '熟練長得快一點' }, sy_wf: { n: '望風', d: '露宿被偷襲少三成' }, sy_fb: { n: '翻包', d: '打倒的人多搜到錢' },
  sy_yy: { n: '鷹眼', d: '小地圖看得到遠處的怪' }, sy_fc: { n: '俯衝', d: '第一箭多三成傷害' }, sy_bx: { n: '報信', d: '懸賞對象的方位更準' }, sy_xt: { n: '巡天', d: '野外的獸出沒先報信' }
};
for (const k in SY_AF) pwAfAdd(k, SY_AF[k]);
const SY_KIND = {
  diao: { n: '貂', eat: 'meat', pool: ['sy_nj', 'sy_xx', 'sy_tun', 'sy_zd'], names: ['小雪', '墨點', '阿貂', '團絨'], ph: ['dusk', '黃昏、夜裡'],
    c: { maps: ['danhu', 'hanyuan'], ph: ['dusk', 'night'], wx: null, bait: 'river_fish', rare: 1, rounds: 3 } },
  hou: { n: '猴', eat: 'any', pool: ['sy_zg', 'sy_xy', 'sy_wf', 'sy_fb'], names: ['阿猴', '毛毛', '跳跳', '小石'], ph: ['day', '天亮著'],
    c: { maps: ['qingqiu', 'ganyuan'], ph: ['dawn', 'day', 'dusk'], wx: null, bait: 'berry', rare: 1, rounds: 4 } },
  ying: { n: '鷹', eat: 'meat', pool: ['sy_yy', 'sy_fc', 'sy_bx', 'sy_xt'], names: ['疾風', '金眼', '雲翅', '鐵爪'], ph: ['day', '清晨、白天'],
    c: { maps: ['kunlun'], ph: ['dawn', 'day'], wx: ['clear'], bait: 'meat', rare: 2, rounds: 5 } }
};
// 收得下嗎（跟 pwAdd 同一套規矩）：回原因，收得下回 ''
function syPetWhy() {
  const mine = pwAll();
  if (mine.length && !pwHouse()) return '沒有自己的房子，只能養一隻';
  if (mine.length >= PW_N.ALL_MAX || (pwCur() && (!pwHomeSite() || pwHomeList().length >= PW_N.HOME_MAX))) return '家裡住滿了';
  return '';
}
// 登記一種野外的寵物（第 48 批 8M 的本地四種也走這裡）
function syKindAdd(id) {
  const K = SY_KIND[id];
  pwKindAdd(id, { n: K.n, eat: K.eat, pool: K.pool, names: K.names, fur: SY_FUR[id] || PW_FUR[id], draw: SY_DRAW[id] || PW_DRAW[id], pat: K.pat, line: K.line });
  ZQ_NAMES[id] = K.names;
  zqCatchAdd(Object.assign({ id, n: K.n, card: 0, foe: { hp: 10, lv: 3 },
    done(k, e, name) {
      e.dead = e.hid = 1; const p = pwAdd(k, { n: name, xp: PW_N.HEART[0] });
      if (!p) return log(`${syPetWhy() || '養不下了'}，${K.n}溜回了野地。`, 'bad');
      log(p.ps === 'home' ? `「${name}」認你了，先送回家裡。` : `「${name}」認你了，跟在你腳邊。`, 'good'); pwHeart(p);
    } }, K.c));
  syWildSpr(id);
}
for (const id in SY_KIND) syKindAdd(id);
// 到了那張圖說一句往哪：寵物不是蹄印（tame.js 那一句寫的是蹄印）
{ const T0 = zqTurn; zqTurn = function (e) {
  if (SY_KIND[e.zq] && !e.told && !e.fl && playerOut()) { e.told = 1; log(`地上有${e.zq === 'ying' ? '幾根鷹的羽毛' : `${ZQ_CATCH[e.zq].n}的爪印`}，往${zqDirTo(e)}邊去了（約 ${mdist(e, P)} 步）。`, 'good'); }
  return T0.apply(this, arguments);
}; }
// 馴服面板的頭像、說明：寵物用自己的臉
{ const H0 = zqHeadURL; zqHeadURL = function (k, sil) { return SY_KIND[k] ? syFaceURL(k, sil) : H0.apply(this, arguments); }; }
// 套之前先問養不養得下（養不下不丟套索、不花時間）
{ const L0 = zqLasso; zqLasso = function (idx) { const e = zqTarget(3), w = e && SY_KIND[e.zq] && syPetWhy(); if (w) return log(`${w}，套了也帶不走。`, 'bad'); return L0.apply(this, arguments); }; }
// 貓狗攤最下面一排「野外的」：地點、時段、餌（沒見過的是剪影）
function syWildRow() {
  const z = zqS(), cell = (img, t) => `<span class="sywc"><img src="${img}" alt="">${esc(t)}</span>`;
  return `<div class="sec">野外的</div><div class="pwcards sywild">` + Object.keys(SY_KIND).map(id => {
    const c = ZQ_CATCH[id], seen = z.seen[id] || z.got[id], ph = SY_KIND[id].ph;
    return `<div class="sywcard"><img class="pwface" src="${syFaceURL(id, !seen)}" alt=""><b>${esc(c.n)}${z.got[id] ? '<small>・抓過</small>' : ''}</b>`
      + cell(qbIco('pin'), c.maps.map(m => MAPS[m].name.replace(/^.*・|與冰牆$/g, '')).join('・')) + cell(zqIcoURL(ph[0]), ph[1] + (c.wx ? '・晴天' : '')) + cell(itemIconURL(c.bait), itemName({ id: c.bait }) + '當餌') + '</div>';
  }).join('') + '</div>';
}
{ const S0 = pwShop; pwShop = function () {
  const r = S0.apply(this, arguments); if (!PANEL || PANEL.m === undefined || PANEL.syW) return r;
  const pn = PANEL, r0 = pn.render; pn.syW = 1; pn.render = function () { const o = r0.call(this); o.body = o.body.replace('<div class="acts">', syWildRow() + '<div class="acts">'); return o; };
  renderPanel(); return r;
}; }

/* ---------- 詞綴接上去（都是包一層） ---------- */
{ const C0 = coldRate; coldRate = function () { const v = C0.apply(this, arguments); return v > 0 && pwHas('sy_nj') ? v * pwMul('sy_nj', SY_N.NJ) : v; }; }
{ const W0 = wxPace; wxPace = function () { const v = W0.apply(this, arguments); return v < SY_N.XX && pwHas('sy_xx') && /snow|blizzard/.test(SHL_TIME.weatherHere(S.t)) ? SY_N.XX + 0.04 * pwLv('sy_xx') : v; }; }
{ const D0 = dryNight; dryNight = function () { if (!pwHas('sy_tun')) return D0.apply(this, arguments); const s0 = DRYC.steal; DRYC.steal = { wild: 0, farm: 0 }; try { return D0.apply(this, arguments); } finally { DRYC.steal = s0; } }; }
{ const G0 = gatherYield; gatherYield = function (d) {
  const n = G0.apply(this, arguments), herb = d.kind === 'herb', code = herb ? 'sy_zg' : 'sy_zd', f = pwCur();
  if (pwHas(code) && rnd() < pwAmt(code, herb ? SY_N.ZG : SY_N.ZD)) { addItem(d.item, 1); log(`${f ? f.n : '牠'}${herb ? '又摘來一份' : '從石縫裡扒出一塊'}${ITEMS[d.item].n}。`, 'good'); return n + 1; }
  return n;
}; }
{ const P0 = gainProf; gainProf = function (id, base, dl) { return P0.call(this, id, pwHas('sy_xy') ? base * pwMul('sy_xy', SY_N.XY) : base, dl); }; }
{ const C0 = campRisk; campRisk = function () { const v = C0.apply(this, arguments); return pwHas('sy_wf') ? v * pwMul('sy_wf', SY_N.WF) : v; }; }
{ const K0 = killEnt; killEnt = function (e, by) {
  const f = by === P && e && e.k === 'mon' && WD_HUMAN(e) && pwHas('sy_fb') && pwCur(), x = e && e.x, y = e && e.y, r = K0.apply(this, arguments);
  if (f) { const n = Math.round(pwAmt('sy_fb', ri(SY_N.FB[0], SY_N.FB[1]))); S.gitems.push({ x, y, id: 'gold', n, z: -1 }); log(`${f.n}在倒下的人身上翻出 ${n} 兩。`, 'good'); }
  return r;
}; }
{ const M0 = miniMon; miniMon = function (e) { const r = M0.apply(this, arguments); return !r && pwHas('sy_yy') && mdist(e, P) <= pwAmt('sy_yy', SY_N.YY) ? ['#ff5a4a', 1] : r; }; }
{ const S0 = playerShoot; playerShoot = function (e) {
  if (!pwHas('sy_fc') || !e || e.hp < e.mhp) return S0.apply(this, arguments);
  const H0 = hitOn; hitOn = function (t, o) { return H0.call(this, t, Object.assign({}, o, { mult: ((o && o.mult) || 1) * pwMul('sy_fc', SY_N.FC) })); };
  try { return S0.apply(this, arguments); } finally { hitOn = H0; }
}; }
if (typeof TRK_LEAD !== 'undefined') for (let i = 0; i < TRK_LEAD.length; i++) if (String(TRK_LEAD[i]).includes("'lbt'")) {   // 報信：跟狗的「尋蹤」同一條（pet.js），懸賞的線索偏得少一半
  const L0 = TRK_LEAD[i]; TRK_LEAD[i] = function () {
    const r = L0.apply(this, arguments); if (!pwHas('sy_bx') || pwHas('zong')) return r;
    for (const l of r) { const b = (S.bt || []).find(x => 'lbt' + x.id === l.k); if (b && l.go) { const q = pwMul('sy_bx', 0.5); l.go.x = clamp(b.x + Math.round(b.ox * q), 2, MW - 3); l.go.y = clamp(b.y + Math.round(b.oy * q), 2, MH - 3); } }
    return r;
  };
}
{ const Z0 = zqSpawn; zqSpawn = function (c) {
  const e = Z0.apply(this, arguments), f = pwCur();
  if (e && f && pwHas('sy_xt') && f.m === mapId()) { e.told = 1; say(f, '（長鳴一聲）'); log(`${f.n}在天上盤旋，朝${zqDirTo(e)}邊叫：那邊有${c.n}（約 ${mdist(e, P)} 步）。`, 'good'); }   // 說過了，tame.js 的「地上有蹄印」那一句就不再說
  return e;
}; }

/* ---------- 二、「夥伴」頁列坐騎 ---------- */
function syMountCard(o) {
  const K = ZQ_KIND[o.k] || ZQ_KIND.horse, ic = ZQ_TR_IC[K.ic], M = S.mount;
  const stn = o.cur && !M.ride && !M.lost && Object.keys(STN).find(s => COACH_STOPS[s].map === M.map && Math.abs(M.x - COACH_STOPS[s].cart[0]) + Math.abs(M.y - COACH_STOPS[s].cart[1]) <= MOUNT.near);
  const where = o.cur ? (M.ride ? '騎著' : M.lost ? `在${COACH_STOPS[M.lost].n}` : stn ? `拴在${COACH_STOPS[stn].n}` : mtWhere(M)) : `寄在${COACH_STOPS[o.at].n}`;
  const tip = GTIP.push([null, `<b>${esc(K.n)}</b>${K.r >= 0 ? `（${ZQ_RARE[K.r]}）` : ''}\n${esc(K.tr)}${o.xr ? '\n' + esc(xrTip(o.xr)) : ''}`]) - 1;
  return `<div class="symc"><img class="pwface syzq" src="${zqHeadURL(o.k)}" alt=""><div class="pwci"><div class="pwch"><b>${esc(o.n)}</b><small>${esc(K.n)}・${esc(where)}</small></div>`
    + `<div class="pwafs syzqt" data-g="${tip}">${ic ? `<img src="${zqIcoURL(ic)}" alt="">` : ''}<span>${esc(K.tr)}</span></div>${xrMini(o.xr)}</div></div>`;
}
pwTabAdd(() => { const L = zqAll(); return L.length ? `<div class="sec">坐騎</div><div class="pwcs">${L.map(syMountCard).join('')}</div>` : ''; });

/* ---------- 三、互相的反應 ---------- */
const syFire = (x, y) => inb(x, y) && (elCell(K(x, y)) || {}).f === 'fire';
const syIce = (x, y) => inb(x, y) && (elCell(K(x, y)) || {}).f === 'ice';
const syWater = (x, y) => inb(x, y) && elWater(K(x, y)) && !syIce(x, y);
const syStorm = () => !!S && outdoors() && SHL_TIME.weatherHere(S.t) === 'downpour';
// 寵物：火格不踩、繞著走；貓不下水
PW_AVOID.push((x, y) => syFire(x, y));
PW_AVOID.push((x, y, e) => !!e && e.kind === 'cat' && syWater(x, y));
// 貓：你涉水時牠在岸上等（找不到岸邊的空格就留在原地），你上岸了再跟上；狗：你身上著火時叫一聲（一天一次）；膽小的雷雨天貼在腳邊
{ const S0 = pwStep; pwStep = function () {
  const f = S && S.pw && pwCur(), o = f && [f.m, f.x, f.y]; S0.apply(this, arguments); if (!f || S.over || f.ps !== 'follow' || f.wait) return;
  if (f.m === mapId() && pwAvoid(f.x, f.y, f)) { const q = pwNear(P.x, P.y, f); pwMove(f, q[0], q[1]); }   // 你走了一步、牠就在一格內不動的時候（pet.js 不讓開）：腳下著火也讓開
  if (f.kind === 'cat' && f.m === mapId() && (syWater(f.x, f.y) || (f.x === P.x && f.y === P.y)) && o[0] === mapId() && !syWater(o[1], o[2])) { f.x = o[1]; f.y = o[2]; ANIM.delete(f.id); }
  if (f.kind === 'dog' && elHas(P, 'fire') && S.pw.syBark !== day()) { S.pw.syBark = day(); say(f, '汪汪汪！'); log(`${f.n}衝著你身上的火汪汪直叫。`, 'bad'); }
  if (f.bad === 'dan' && syStorm() && f.m === mapId() && mdist(f, P) > 1) { const p = pwNear(P.x, P.y, f); if (mdist({ x: p[0], y: p[1] }, P) === 1) pwMove(f, p[0], p[1]); }
}; }
{ const D0 = pwDraw; pwDraw = function (e, p, now) { if (e.bad === 'dan' && e.ps === 'follow' && syStorm()) p = [p[0] + (((now / 70) | 0) % 2 ? 1 / 16 : 0), p[1], p[2]]; return D0.call(this, e, p, now); }; }   // 發抖
// 從水裡上岸：抖一抖
{ const M0 = pwMove; pwMove = function (e, x, y) { const w = e.m === mapId() && syWater(e.x, e.y); M0.apply(this, arguments); if (w && !syWater(x, y) && !P._away) { UI.float(x, y, '抖一抖', '#9fc3e8'); elFx(x, y, 'splash'); } }; }

// 坐騎：不肯踩火格（rideBlock 的字會把「馬」換成這一種）
ZQ_STEP.push((x, y) => (syFire(x, y) ? '馬怕火，不肯踩' : ''));
// 火燒到腳邊：騎著的人有機會被甩下來（摔馬照現成的 mountFall；不摔的種類、騎術高的不摔。測試裡照 window.MT_FALL）
function syRideFire() {
  if (!mountRiding() || !EL_NF || !mtStat('fall') || !(syFire(P.x, P.y) || DIRS.some(([dx, dy]) => syFire(P.x + dx, P.y + dy)))) return;
  if (rnd() >= (window.ACT_FAST ? window.MT_FALL || 0 : mtFall())) return;
  const L0 = log, n = S.mount.n; log = function (t, c) { return L0.call(this, String(t).replace('你被打得', `火燒到腳邊，${n}一驚，你`), c); };
  try { mountFall(); } finally { log = L0; }
}
// 冰面：騎著上去會滑（多走一格；旄牛不滑）
let SY_SLIDE = 0;
{ const T0 = tryMove; tryMove = function (dx, dy, atk) {
  const x0 = P.x, y0 = P.y, r = T0.apply(this, arguments);
  if (r && !SY_SLIDE && (P.x !== x0 || P.y !== y0) && mountRiding() && zqCur() !== 'maoniu' && syIce(P.x, P.y) && !S.over) {
    const nx = P.x + dx, ny = P.y + dy;
    if (inb(nx, ny) && passable(nx, ny) && !entAt(nx, ny) && !syFire(nx, ny) && !(typeof pwAt === 'function' && pwAt(nx, ny))) { SY_SLIDE = 1; UI.float(P.x, P.y, '滑', '#bfe6f4'); try { T0.call(this, dx, dy); } finally { SY_SLIDE = 0; } }
  }
  return r;
}; }
// 冰化了，騎著的連人帶馬落水：人濕（elMelt 自己弄濕、推上岸），坐騎自己游上岸、站在一旁；沒騎、站在冰上的也自己游上岸
function syShore(x, y) {
  for (let r = 1; r <= 4; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
    if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue; const a = x + dx, b = y + dy;
    if (inb(a, b) && !OB[K(a, b)] && passable(a, b) && !elWater(K(a, b)) && !rideBlock(a, b) && !entAt(a, b) && !(P.x === a && P.y === b)) return [a, b];
  }
  return null;
}
{ const M0 = elMelt; elMelt = function (c) {
  const M = S.mount, on = mountRiding() && K(P.x, P.y) === c.k, left = !on && M && M.own && !M.ride && !M.lost && M.map === mapId() && K(M.x, M.y) === c.k;
  M0.apply(this, arguments); if (!on && !left) return;
  const sp = syShore(on ? P.x : M.x, on ? P.y : M.y); if (!sp || (on && !mountRiding())) return;
  M.ride = 0; M.map = mapId(); M.x = sp[0]; M.y = sp[1]; M.tie = 0; M.since = S.t; mountSync();
  log(on ? `你和${M.n}一起掉進水裡；${M.n}自己游上了岸。` : `${M.n}腳下的冰化了，牠自己游上了岸。`, 'bad'); UI.refresh();
}; }
// 旄牛背上不發冷；精精涉水時人不濕（淋雨照濕）
{ const O0 = elOn; elOn = function (e, st, by, o) {
  if (e === P && mountRiding()) {
    if (zqStat('cold') && (st === 'chill' || (st === 'ice' && !(P.el && (P.el.wet || P.el.chill || P.el.fire))))) return '';
    if (st === 'wet' && zqStat('wade') && o && o.quiet && !o.rain && !elHas(P, 'fire') && elWater(K(P.x, P.y))) return '';
  }
  return O0.apply(this, arguments);
}; }
// 沒騎著的坐騎旁邊起火：掙開跑回最近的驛站（照現成的走失：去那一站付草料錢牽回）
function syMountFlee() {
  const M = S.mount; if (!EL_NF || !M || !M.own || M.ride || M.lost || M.map !== mapId()) return;
  if (!(syFire(M.x, M.y) || DIRS.concat([[1, 1], [1, -1], [-1, 1], [-1, -1]]).some(([dx, dy]) => syFire(M.x + dx, M.y + dy)))) return;
  const s = mtHome(M.map, M.x), c = COACH_STOPS[s], p = STN[s].park[0];
  if (!P._away) UI.float(M.x, M.y, '驚', '#ff8a3a');
  M.map = c.map; M.x = p[0]; M.y = p[1]; M.d = 3; M.tie = 1; M.lost = s; mountSync();
  log(`${M.n}被火驚著，掙開韁繩跑回了${c.n}。去那裡付 ${MOUNT.feed} 兩草料錢牽回來。`, 'bad');
}
{ const P0 = passTime; passTime = function () { const r = P0.apply(this, arguments); try { if (S && P && !S.over) { syRideFire(); syMountFlee(); } } catch (er) { console.error('syFire', er); } return r; }; }

/* ---------- 四、說明頁「夥伴」「元素」 ---------- */
const syRow = (ics, t) => `<div class="syhr"><span class="syhi">${ics.map(u => u ? `<img src="${u}" alt="">` : '').join('')}</span><span>${t}</span></div>`;
function syHelpPet() {
  return `<div class="syhp">${[
    [[pwFaceURL('dog', 0, 1), pwFaceURL('cat', 0, 1)], '五座鎮的貓狗攤買，或餵街上流浪的三天。'],
    [[icoURL('pwa_xiu'), icoURL('pwa_cai')], '每隻 1–3 個本事；一顆心開一個，處久了能升級。'],
    [[icoURL('pwi_heart')], '帶著走、每天摸、每天餵，心就會長；也能吩咐牠做事。'],
    [[icoURL('pwi_cloud')], '兩天沒餵就悶悶不樂，本事都不管用。'],
    [[syFaceURL('diao'), syFaceURL('xmtu'), syFaceURL('xmli')], '野外的在荒地：用餌引來、套索套住。攤子上寫著去處。'],
    [[zqHeadURL('horse'), zqHeadURL('maoniu')], '馬驢騾在驛站買；稀有的坐騎要進荒地抓。'],
    [[zqIcoURL('shake'), zqIcoURL('grip')], '馴服：甩→抓緊、衝→順著、停→安撫。'],
    [[elIcoURL('fire'), elIcoURL('wet')], '牠們都怕火；貓不下水；冰面騎上去會滑。']].map(([a, t]) => syRow(a, t)).join('')}</div>`;
}
function syHelpElem() {
  const g = syHpIco, p = g('plus');
  return `<div class="syhp">${[
    [[elIcoURL('fire'), p, g('grass')], '草、田、木板地燒起來，往旁邊延燒。'],
    [[elIcoURL('fire'), p, elIcoURL('wet')], '濕的人點不著，只會被烘乾。'],
    [[elIcoURL('chill'), p, g('water')], '水面結冰，走得過去；過一陣會化。'],
    [[elIcoURL('chill'), p, elIcoURL('wet')], '濕的人直接凍住，兩拍動不了。'],
    [[elIcoURL('shock'), p, elIcoURL('wet')], '濕的人挨雷多五成，還傳給旁邊濕的。'],
    [[elIcoURL('wet'), p, elIcoURL('fire')], '水澆得熄火；跳進水裡身上的火就滅。'],
    [[elIcoURL('oil'), p, elIcoURL('fire')], '沾油的人燒得久、燒得痛。'],
    [[g('rain')], '下雨：戶外點不著火，燒著的很快就滅。']].map(([a, t]) => syRow(a, t)).join('')}</div>`;
}
HELP_GROUP[2].push('夥伴'); HELP_GROUP[3].splice(1, 0, '元素');
HELP_LEAD['夥伴'] = '貓狗、野外的寵物與坐騎；角色面板的「夥伴」頁看牠們。'; HELP_LEAD['元素'] = '火、冰、水、雷碰在一起會怎樣。Y：火把點火、著火時打滾；窯神廟請得到四種符，拿弓帶油罐按 U 射火矢。';
{ const H0 = helpPages; helpPages = function () { const p = H0.apply(this, arguments); p.push(['夥伴', syHelpPet()], ['元素', syHelpElem()]); return p; }; }

document.head.insertAdjacentHTML('beforeend', `<style>
.pwface.syzq { height: 42px; }
.syzqt { gap: 6px; font-size: 13px; color: var(--paper); } .syzqt img { width: 18px; height: 18px; }
.sywcard { flex: 1; display: flex; flex-direction: column; align-items: center; gap: 3px; padding: 8px 6px; background: rgba(255,255,255,.04); border: 2px solid #3b4d57; border-radius: 6px; }
.sywcard b { font: 700 15px var(--f-story); }
.symc { display: flex; gap: 10px; align-items: center; padding: 6px 8px; background: rgba(255,255,255,.04); border-radius: 6px; }
.sywc { display: flex; align-items: center; gap: 4px; font-size: 12px; color: var(--paper); white-space: nowrap; } .sywc img { width: 18px; height: 18px; image-rendering: pixelated; }
.syhp { display: grid; gap: 6px; margin: 6px 0; }
.syhr { display: flex; align-items: center; gap: 12px; font-size: 15px; } .syhi { display: flex; gap: 4px; min-width: 112px; }
.syhi img { width: 32px; height: 32px; image-rendering: pixelated; }
</style>`);
