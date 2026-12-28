'use strict';
/* V2-D1 敵人的打法（第 51 批；說明 docs/specs/batch51/b51_D1.md，數字 num_D1.md）。
 * 走法與選招的決定都在這裡：beast.js 的 foeChase／foeSee／foeLeash／foeIdle／foeBack／foeHome 是接點（原樣），這裡換掉。
 * 所有怪的底線：走不到就還手、躲開或回窩；會選目標；不擠；同時咬你的隻數有上限。再照 WD_STYLE 分八種打法。
 * 怪身上的記號都用到才寫（wd 開頭）。window.WD_OFF = 1 回到「直線追到貼身」。 */
const WDF = {
  CAP: [2, 3, 4, 4, 4],            // 同時貼著你出手的上限，照圈（foe_affix.js ypRing）
  SHY: .7,                         // 過不去又挨箭：血在這之上的有遠程招就還手，以下先躲
  NEAR: 5, SIDE: 8,                // 幾格內開始各占一面；為了占位最多多繞幾格
  NO: 8, WAIT: 10, FAR: 8, REST: 3, // 走不到：幾手不重找；乾等幾手就走；躲到幾格外；躲好等幾手回窩
  GAP: 3, GAP_B: 5, BACK: 3,       // 射手兩次出手之間隔幾手（首領的）；被貼近時幾手才退一步
  FLEE: 9, RUN: 20, HALF: .5,      // 逃到幾格外算跑掉；最多跑幾手；跑掉的回窩養到幾成
  CALL: 6, HOP: 2                  // 喊人叫得到幾格；纏鬥的每咬幾口退一步
};
// 打法的四個數字：[白天看幾格, 夜裡看幾格, 離窩追幾格, 殘血幾成]
const WD_NUM = { pack: [6, 4, 14, .4], shoot: [6, 4, 14, 0], coward: [6, 4, 14, .25], call: [6, 5, 14, 0], guard: [4, 3, 6, 0], ambush: [2, 2, 14, 0], slow: [5, 4, 14, 0], skirm: [6, 4, 14, 0] };
// 夜行的：夜裡看得遠、白天看得近（沼屍、紅霧妖、霧影、淵影白天趴著等，夜裡自己找上來）
const WD_NIGHT = { deserter: [4, 6], bogcorpse: [2, 6], wraith: [2, 6], zb_shadow: [2, 6], hyn_yuan: [2, 6], dh_wolf: [5, 6], qq2_fox: [4, 6], ds_thief: [4, 6], hs2_pirate: [4, 6], zy_pirate: [4, 6], zn_smug: [4, 6], fsg_longzhi: [4, 6] };
const WD_LIST = {
  // 群獵：各占一面；死了一隻，剩下殘血的就散
  pack: 'wolf dh_wolf ds_cong bs3_hound bs3_maw nsb_dog bsx_rats dsx_leech',
  // 射手：3–5 格站住出遠程招
  shoot: 'fd_nu qq3_archer hwx_xbow zb_shanhui gc_crone zn_changyou',
  // 膽小：殘血就跑
  coward: 'bandit deserter zz_bandit ds_thief gy2_bandit zd_pirate hs2_pirate zy_pirate zn_smug zb_desert zd_thief nsb_thug hst_thug hst_hook fsg_hungry fsg_qiuyu qq2_ape zn_huahuai',
  // 呼叫：掉到半血喊一次
  call: 'patrol hunter hunter_elite assassin assassin_elite gk_hunter qq_hunter qq_biao cult_hunter cult_smash je_cultist sw3_pil hs_hunter hs_hunter2 fd_dao fd_knife qg_patrol hwx_tpatrol qq3_head qq3_bh qq3_star nsb_pcap hyn_warrior wg3_guard soldier_dead kl_dead',
  // 守地：看得近、追幾格就回
  guard: 'boar redboar dh_zhuhuai kl_tulou zd_fei zd_ling zy_turtle ss3_turtle ss3_crab hs2_crab hs2_ling gy2_jiao qg_bing qg_spar dsx_snail golem serpent ds_idol ss3_guard klx_tai nsa_sfox kl_chimera qg_blade sw3_ao yug_b1 yug_d1 yug_n1 yug_h1',
  // 伏擊：不動，你走近才撲，第一下是重擊
  ambush: 'bogcorpse wraith zb_shadow hyn_yuan leech hs2_leech zz_toad zn_snake nsb_snake nsb_barn nsa_lizard qg_yi sw3_bao dsx_ash klx_shade zb_yayu',
  // 慢重型：兩手一步，不退、不避火
  slow: 'corpse zz_puppet dh_frozen yzu_ash nsb_drown yzh_servant yzh_kin hyn_frozen bsx_dongbing nsa_slag ss3_limp ss3_arms qg_boom hwx_crawl hwx_heap hwx_arms',
  // 纏鬥：咬兩口退一步
  skirm: 'bug zz_gu gc_swarm yzu_rat yzu_bifang yzu_gudiao kl_qinyuan gy2_quru gy2_diao ss3_gull qg_birds hwx_bee hwx_hand zy_bees nsa_bat nsa_foxsh nsa_corfox bsx_shi bsx_mangyou klx_marten klx_chick zd_you hyn_yao hyn_shuhu sw3_chi qq2_fox qq2_guan qq2_ru fsg_bibi fsg_longzhi ds_zhuru dsx_xiao'
};
const WD_STYLE = {}; for (const s in WD_LIST) for (const m of WD_LIST[s].split(' ')) WD_STYLE[m] = s;
// 屍類（不避火）、石頭木頭做的（著火不亂跑）
const WDF_DEAD = new Set('corpse corpse_king bogcorpse tomblord soldier_dead kl_dead zz_puppet dh_frozen yzu_ash nsb_drown yzh_servant yzh_kin hyn_frozen bsx_dongbing bsx_dongjiang'.split(' '));
const WDF_STONE = new Set('golem ds_idol ss3_guard klx_tai nsa_sfox nsa_slag qg_patrol qg_blade qg_boom qg_spar hwx_tpatrol hwx_xbow hwx_bee yug_b1 yug_d1 yug_n1 yug_h1 yug_b2 yug_d2 yug_n2 yug_h2'.split(' '));
Object.assign(THREAT, { bogcorpse: ['（喉嚨裡咕嚕一聲，泥水從牠身上往下淌）'], wraith: ['（紅霧往兩邊散開，露出一張沒有五官的臉）'], zb_shadow: ['（霧裡的影子晃了一下，朝你拉長過來）'] });

/* ---------- 查 ---------- */
const wdfId = (e) => (WD_STYLE[e.mon] || WDF_DEAD.has(e.mon) || WDF_STONE.has(e.mon) ? e.mon : FOE[e.mon].base || e.mon);
const wdfBoss = (e) => !!(e.boss || FOE[e.mon].boss);
// 首領不照八種打法走（自己有節奏），只守底線
const wdfSt = (e) => (window.WD_OFF || wdfBoss(e) ? '' : WD_STYLE[wdfId(e)] || '');
const wdfNum = (e) => WD_NUM[wdfSt(e)];
// 有窩、有崗位的才會逃走、放棄；事件擺出來的（劫車、守線、前線、懸賞）照舊打到底
const wdfHome = (e) => (e.dun || e.lair !== undefined) && !e.bt && !e._lf && !e.fw && !wdfBoss(e);
const wdfFire = (e) => !WDF_DEAD.has(wdfId(e)) && !WDF_STONE.has(wdfId(e)) && !elImm(e, 'fire');
const wdfStill = (e) => e.k === 'mon' && (WDF_DEAD.has(wdfId(e)) || WDF_STONE.has(wdfId(e)));
const wdfSee = (e, r) => mdist(e, P) <= r && los(e.x, e.y, P.x, P.y);
const wdfCap = () => WDF.CAP[ypRing(mapId())];
{ const F0 = foeSee; foeSee = function (e) {
  const N = wdfNum(e); if (!N) return F0(e);
  const T = WD_NIGHT[wdfId(e)] || N;   // 黑夜的 ×0.7 已經算在表的第二個數裡，除回去
  return SHL_TIME.phaseOf(S.t) === 'night' ? T[1] / SHL_DATA.WX.STEALTH.night : T[0];
}; }
{ const F0 = foeLeash; foeLeash = function (e) {
  if (e.wdRun) return 99;
  const N = wdfNum(e); return N && wdfHome(e) && wdfSt(e) === 'guard' ? N[2] : F0(e);
}; }
{ const F0 = dunSense; dunSense = function (e) { return !e.aw && wdfSt(e) === 'ambush' ? 2 : F0(e); }; }

/* ---------- 找路：把別人與你都當牆，走到第一個合意的格 ---------- */
// 回傳跟 findPath 一樣的反向路；max 最多走幾步
function wdfWay(e, ok, max) {
  const st = ++_stamp, k0 = K(e.x, e.y);
  for (const o of S.ents) if (!o.dead && o !== e && mdist(o, e) <= max) _vis[K(o.x, o.y)] = st;
  _vis[K(P.x, P.y)] = _vis[k0] = st; _prev[k0] = -1; _q[0] = k0;
  let qh = 0, qt = 1, end = 1, n = 0;
  while (qh < qt) {
    if (qh === end) { end = qt; if (++n >= max) return null; }
    const c = _q[qh++], cx = c % MW, cy = (c / MW) | 0;
    for (const [dx, dy] of DIRS) {
      const x = cx + dx, y = cy + dy; if (!inb(x, y)) continue; const k = K(x, y);
      if (_vis[k] === st || !passMon(x, y, e)) continue; _vis[k] = st; _prev[k] = c; _q[qt++] = k;
      if (ok(x, y, k)) { const p = []; for (let q = k; q !== k0; q = _prev[q]) p.push(q); return p; }
    }
  }
  return null;
}
function wdfMove(e, k) { moveEnt(e, k % MW, (k / MW) | 0); e._path = null; }
const wdfFree = (x, y, e) => inb(x, y) && passMon(x, y, e) && !entAt(x, y) && !(P.x === x && P.y === y);
// 往離你更遠的一格走一步
function wdfOff(e) {
  let b = null, bd = mdist(e, P);
  for (const [dx, dy] of DIRS) { const x = e.x + dx, y = e.y + dy; if (!wdfFree(x, y, e)) continue; const d = mdist({ x, y }, P) + rnd() * .5; if (d > bd) { bd = d; b = K(x, y); } }
  if (b === null) return false; wdfMove(e, b); return true;
}

/* ---------- 走不到你：還手、躲開、或回窩 ---------- */
const wdfRest = (e) => { e.wdNo = WDF.NO; e.wdNoP = K(P.x, P.y); };
// 走不走得到你（繞太遠的算走不到）；走不到就連同一塊地上的別隻一起記幾手，不用各找一次
function wdfPath(e) {
  const tk = K(P.x, P.y); if (e._path && e._pt === tk && e._path.length) return true;
  const p = findPath(e, e.x, e.y, P.x, P.y, 3000);
  if (p && (e.dun || p.length <= mdist(e, P) + LEASH)) { e._path = p; e._pt = tk; return true; }
  if (!p) for (const o of S.ents) if (o.k === 'mon' && !o.dead && o.aw && _vis[K(o.x, o.y)] === _stamp) wdfRest(o);
  e._path = null; wdfRest(e); return false;
}
function wdfGo(e) {
  if (e.wdNo > 0) { e.wdNo--; return wdfStuck(e); }
  if (!wdfPath(e)) return wdfStuck(e);
  e.wdStk = 0; e.wdHd = 0; stepTo(e, P.x, P.y);
}
function wdfStuck(e) {
  e._path = null; const st = wdfSt(e), z = ZN[K(P.x, P.y)];
  if (z >= 0 && BLD[z] && BLD[z].doors && GR[K(P.x, P.y)] !== G.FIELD && wdfDoor(e, st, z)) return;
  e.wdStk = (e.wdStk || 0) + 1;
  if (e.wdHit) { if (st === 'slow') return wdfQuit(e); e.wdHd = 1; }
  if (!e.wdHd) { if (e.wdStk > WDF.WAIT) return wdfQuit(e); if (rnd() < .3) wander(e, e.x, e.y, 2); return; }
  if (!wdfSee(e, WDF.FAR - 1)) { if ((e.wdRest = (e.wdRest || 0) + 1) > WDF.REST) wdfQuit(e); return; }
  e.wdRest = 0; if (!wdfHideStep(e)) return wdfQuit(e);
  wdfHideStep(e);   // 挨著箭跑：一手竄兩格
}
// 還沒發覺你就挨了一箭、又過不去：不愣在原地，馬上躲（回 true＝這一手用掉了）
{ const F0 = foeShot; foeShot = function (e) {
  if (window.WD_OFF || P._away || wdfBoss(e) || mdist(e, P) <= 1 || !wdfHome(e) || wdfPath(e)) return F0(e);
  e.wdHp = e.hp; e.wdHit = true;
  const i = e.hp > e.mhp * WDF.SHY ? wdfFar(e) : -1; if (i >= 0) { e.pi = i; if (foeAct(e)) return true; }
  wdfStuck(e); return true;
}; }
// 往看不見你、或射不到的地方走一步（倒著查：走到的格離你夠遠或隔著牆）
function wdfHideStep(e) {
  if (!wdfSee(e, WDF.FAR - 1)) return false;
  const p = wdfWay(e, (x, y) => !wdfSee({ x, y }, WDF.FAR - 1), 14); if (!p) return false;
  wdfMove(e, p[p.length - 1]); return true;
}
function wdfQuit(e) {
  const far = e.wdHd; e.wdStk = e.wdHd = e.wdRest = 0;
  if (!e.dun && !wdfHome(e)) return;   // 沒有窩的（事件擺出來的）不放棄，在原地等
  e.aw = 0; e.ret = 1; e._path = null; e.wdGn = K(P.x, P.y);
  if (mdist(e, P) <= 10) log(`${eName(e)}過不來${far ? '，躲開了' : '，掉頭走了'}。`);
}
// 回窩路上：窩就在你眼前、你還站在那裡射，就先在外頭待著
{ const F0 = foeBack; foeBack = function (e) {
  if (e.wdGn === undefined || window.WD_OFF) return F0(e);
  if (P._away || mdist(P, { x: e.wdGn % MW, y: (e.wdGn / MW) | 0 }) > 3) { delete e.wdGn; return false; }
  if (!wdfSee({ x: e.hx, y: e.hy }, WDF.FAR - 1)) return false;
  return !wdfSee(e, WDF.FAR - 1) || wdfHideStep(e);
}; }
// 你躲進屋裡：劫匪、兵守在門邊（多久放棄照舊），獸在門前轉一圈就走
function wdfDoor(e, st, z) {
  const D = BLD[z].doors.filter(d => !d[2].inner).map(([x, y]) => DIRS.map(([a, b]) => [x + a, y + b]).find(([a, b]) => inb(a, b) && ZN[K(a, b)] !== z && passMon(a, b, e))).filter(Boolean);
  if (!D.length) return false;
  const [x, y] = D.sort((a, b) => mdist({ x: a[0], y: a[1] }, e) - mdist({ x: b[0], y: b[1] }, e))[0], at = { x, y }, d = mdist(e, at);
  if (!FOE[e.mon].beast) {
    if (d === 1) return true;
    const p = wdfWay(e, (a, b) => mdist({ x: a, y: b }, at) === 1, 24); if (p) wdfMove(e, p[p.length - 1]); return !!p;
  }
  if (!e.wdLp && d > 1) { const p = wdfWay(e, (a, b) => mdist({ x: a, y: b }, at) <= 1, 24); if (p) wdfMove(e, p[p.length - 1]); return !!p; }
  e.wdLp = (e.wdLp || 0) + 1;
  if (e.wdLp > 6) { e.wdLp = 0; wdfQuit(e); return true; }
  // 兩手走到門前的下一邊
  const C = DIRS.map(([a, b]) => [x + a, y + b]).filter(([a, b]) => passMon(a, b, e)), c = C[(e.wdLp >> 1) % C.length], p = c && wdfWay(e, (a, b) => a === c[0] && b === c[1], 4); if (p) wdfMove(e, p[p.length - 1]);
  return true;
}

/* ---------- 選目標：你，還是貼著牠的同伴 ---------- */
const wdfPals = (e) => S.ents.filter(o => o.follow && !o.dead && mdist(o, e) === 1 && (typeof childOk !== 'function' || childOk(o)));
// adj：你也貼著牠。回傳 P 或那個同伴
function wdfPick(e, L, adj) {
  if (adj) L = L.filter(o => o.k === 'npc');   // 牽著的牲口：你在旁邊就不打牠們
  if (!L.length) return P;
  if (wdfSt(e) === 'slow') return adj && (e.wdT = !e.wdT) ? P : L[0];
  if (FOE[e.mon].beast) return L.find(o => o.id === e.wdBy) || P;
  const f = L.slice().sort((a, b) => a.hp / a.mhp - b.hp / b.mhp)[0]; return f.hp / f.mhp < P.hp / maxHp() ? f : P;
}
// 最近是誰打牠的
{ const F0 = strike; strike = function (e) { const d = F0.apply(this, arguments); if (d > 0 && e.k === 'mon') e.wdBy = 'P'; return d; }; }
{ const F0 = attack; attack = function (a, d) { const r = F0.apply(this, arguments); if (r > 0 && a !== P && d.k === 'mon' && a.follow) d.wdBy = a.id; return r; }; }

/* ---------- 占位：各占一面，滿了在 2 格外等補位 ---------- */
let WDF_SEQ = 0;   // 誰先貼上來的
const wdfOthers = (e) => S.ents.filter(o => o !== e && o.k === 'mon' && !o.dead && o.aw && !o.wdRun);
// 有位子：走一步過去（回 true）；要等：在外圈轉（回 2）。回 false＝這裡管不到，照直線走
function wdfSide(e) {
  const pk = K(P.x, P.y), L = wdfOthers(e), at = new Set();
  let n = 0; for (const o of L) { if (mdist(o, P) === 1) n++; else if (o.wdSlP === pk && S.t - o.wdSlT <= 4) { n++; at.add(o.wdSl); } }
  const F = DIRS.map(([a, b]) => [P.x + a, P.y + b]).filter(([x, y]) => wdfFree(x, y, e)).map(([x, y]) => K(x, y)), d = mdist(e, P);
  const go = F.filter(k => !at.has(k));
  if (go.length && (n < wdfCap() || wdfBoss(e))) {
    const p = wdfWay(e, (x, y, k) => go.includes(k), d + WDF.SIDE);
    if (p) { e.wdSl = p[0]; e.wdSlP = pk; e.wdSlT = S.t; e.wdStk = e.wdHd = 0; wdfMove(e, p[p.length - 1]); return true; }
    e.wdSlP = -1; return false;
  }
  if (d > 3) return false;
  e.wdSlP = -1;
  if (d === 3 || rnd() < .4) { const p = wdfWay(e, (x, y) => mdist({ x, y }, P) === 2, 4); if (p && !p.some(k => mdist({ x: k % MW, y: (k / MW) | 0 }, P) < 2)) wdfMove(e, p[p.length - 1]); }
  return 2;
}
// 比我早貼上來的已經滿了：退到 2 格外
function wdfOver(e) {
  if (!e.wdIn) e.wdIn = ++WDF_SEQ;
  return !wdfBoss(e) && wdfOthers(e).filter(o => mdist(o, P) === 1 && o.wdIn && o.wdIn < e.wdIn).length >= wdfCap();
}

/* ---------- 遠程招 ---------- */
// 現在放得出來的遠程招在招式表第幾手；沒有回 -1
function wdfFar(e) {
  const E = FOE[e.mon]; if (!wdfSee(e, BOW_RANGE)) return -1;
  const M = XN_FOE[e.mon];
  for (let i = 0; i < E.pat.length; i++) { const j = (e.pi + i) % E.pat.length, k = E.pat[j]; if (k === 'chant' || (k === 'xn' && M && M.el !== 'ice' && xnCells(e, M))) return j; }
  return -1;
}

/* ---------- 殘血跑、喊人 ---------- */
const WDF_RUN = ['點子太硬，撤！', '風緊，走！', '算我倒楣！'];   // 只是跑，不是求饒（沒有放不放這回事）
const wdfMates = (e) => S.ents.filter(o => o !== e && o.k === 'mon' && (e.dun ? o.dun && o.grp === e.grp : o.lair === e.lair));
function wdfFlee(e, st) {
  if (!e.wdRun) {
    if ((st !== 'coward' && st !== 'pack') || !wdfHome(e) || e.charged || e.hp > e.mhp * WD_NUM[st][3]) return false;
    const L = wdfMates(e);
    if (st === 'pack' && !L.some(o => o.dead)) return false;                          // 群獵：先死了一隻才散
    if (wdfId(e) === 'deserter' && L.some(o => !o.dead && o.aw)) return false;         // 逃兵：有伴就不退
    e.wdRun = 1; e.wdHalf = 1; e._path = null;
    const man = !FOE[e.mon].beast && !!THREAT[e.mon];
    if (man) UI.emote(e, pick(WDF_RUN)); else UI.float(e.x, e.y, '想跑', '#f2b441');
    log(`${eName(e)}撐不住了，轉身就跑${man && wdfDrop(e) ? '，丟下一地東西' : ''}。`, 'good'); return true;
  }
  const d = mdist(e, P);
  if (d >= WDF.FLEE || (e.wdRun >= WDF.RUN && d > 2)) { e.wdRun = 0; e.aw = 0; e.ret = 1; e._path = null; log(`${eName(e)}跑掉了。`); return true; }
  if (++e.wdRun % 3 === 0) { UI.float(e.x, e.y, '喘', '#cfd8dc'); return true; }
  return wdfOff(e) || d > 1;   // 被堵在牆角：照打
}
// 劫匪逃的那一刻丟下一半：銀子、身上的東西；搜得到的那一樣也先擲一半（beast.js 打死時只擲另一半）
function wdfDrop(e) {
  if (e.wdDrop) return false; e.wdDrop = 1;
  const D = (FOE[e.mon].drop || []), put = (o) => S.gitems.push(Object.assign({ x: e.x, y: e.y, z: -1, st: 0 }, o)); let n = 0;
  const g = Math.ceil((e.gold || 0) / 2); if (g) { e.gold -= g; put({ id: 'gold', n: g }); n++; }
  for (const it of e.inv.slice()) { const m = Math.floor(it.n / 2); if (m) { it.n -= m; put(Object.assign({}, it, { n: m })); n++; } }
  if (D.length && rnd() < D[1] * .5) { put({ id: D[0], n: 1, q: gradeOf({ id: D[0] }) }); n++; }
  return n > 0;
}
// 掉到半血喊一次：先吸氣一手（打到失衡就喊不成），下一手 6 格內還沒醒的同類都醒
function wdfCall(e) {
  if (e.wdC > 1 || e.hp > e.mhp / 2) return false;
  const L = S.ents.filter(o => o !== e && o.k === 'mon' && !o.dead && !o.aw && !o.ret && !o.bt && !!o.dun === !!e.dun && wdfSt(o) === 'call' && mdist(o, e) <= WDF.CALL);
  if (!e.wdC) { if (!L.length) return false; e.wdC = 1; log(`${eName(e)}吸了一口氣要喊人：打到失衡就喊不成。`, 'bad'); UI.stopAuto(); return true; }
  e.wdC = 2; UI.emote(e, '來人！'); for (const o of L) { if (o.dun) dunAlert(o); else alertFoe(o, false); }
  log(L.length ? `${eName(e)}這一喊，旁邊的都醒了。` : `${eName(e)}喊了一聲，沒有人應。`, L.length ? 'bad' : ''); return true;
}
{ const F0 = stagger; stagger = function (e) { if (e && e.wdC === 1) { e.wdC = 2; UI.float(e.x, e.y, '喊不出來', '#ffe27a'); } return F0.apply(this, arguments); }; }
// 頭上的小圖示：要喊人（黃喇叭）、在逃（白汗滴）
const WDF_MK = { call: [['...#.', '.##.#', '###.#', '.##.#', '...#.'], '#f2c94d'], run: [['..#..', '..#..', '.###.', '.###.', '..#..'], '#bfe4ff'] };
{ const F0 = foeMarks; foeMarks = function (e, sx, dy, now) {
  const M = e.wdC === 1 ? WDF_MK.call : e.wdRun ? WDF_MK.run : 0; if (!M || e.sb || e.dead) return F0.apply(this, arguments);
  const I = MARK[foeIntent(e)], k = foeIntent(e); MARK[k] = M; try { return F0.apply(this, arguments); } finally { MARK[k] = I; }
}; }
{ const F0 = fightHint; fightHint = function () {
  const t = F0.apply(this, arguments); if (!t) return t;
  const e = S.ents.filter(o => !o.dead && o.k === 'mon' && o.aw && mdist(o, P) <= BOW_RANGE).sort((a, b) => mdist(a, P) - mdist(b, P))[0];
  return !e || e.sb ? t : e.wdC === 1 ? `${eName(e)}要喊人：打到失衡就喊不成` : e.wdRun ? `${eName(e)}想跑：跑兩步喘一步，追不追隨你` : t;
}; }

/* ---------- 伏擊 ---------- */
// 趴著不動；你走近到 5 格，牠那裡冒一下（細心的人看得出來）
{ const F0 = foeIdle; foeIdle = function (e) {
  if (wdfSt(e) !== 'ambush' || foeSee(e) > 2) return F0(e);
  if (!P._away && !(e.wdOm > S.t) && wdfSee(e, 5)) { e.wdOm = S.t + 30; elFx(e.x, e.y, 'steam'); UI.emote(e, '…'); }
  return true;
}; }
function wdfPounce(e, hurt) {
  if (hurt || !e.aw || e.dead || P._away || wdfSt(e) !== 'ambush' || e.trapW > 0 || mdist(e, P) > 2) return;
  if (mdist(e, P) === 2) { const p = wdfWay(e, (x, y) => mdist({ x, y }, P) === 1, 2); if (!p) return; wdfMove(e, p[0]); }
  e.charged = 1; e._rt = 0; UI.float(e.x, e.y, '撲', '#ff7a6b'); UI.stopAuto(); log(`${eName(e)}從暗處撲了出來！下一手是重擊：防禦或走開。`, 'bad');
}
{ const F0 = alertFoe; alertFoe = function (e) { const h = e.hp < e.mhp || e.ret, r = F0.apply(this, arguments); wdfPounce(e, h); return r; }; }
{ const F0 = dunAlert; dunAlert = function (e) { const h = e.hp < e.mhp || e.ret, r = F0.apply(this, arguments); wdfPounce(e, h); return r; }; }

/* ---------- 回到窩：首領只養到五成；跑掉的五成；守地的不補 ---------- */
{ const F0 = foeHome; foeHome = function (e) {
  if (window.WD_OFF) return F0(e);
  if (wdfBoss(e)) { e.hp = Math.max(e.hp, Math.floor(e.mhp / 2) + 1); e.rage = 0; }
  else if (e.wdHalf) e.hp = Math.max(e.hp, Math.ceil(e.mhp * WDF.HALF));
  else if (wdfSt(e) !== 'guard') F0(e);
  for (const k of ['wdHalf', 'wdBy', 'wdGn', 'wdNo', 'wdLp', 'wdIn', 'wdRun']) delete e[k];
}; }

/* ---------- 盯上你之後的一手 ---------- */
{ const F0 = foeChase; foeChase = function (e) {
  if (window.WD_OFF || P._away) return F0(e);
  const st = wdfSt(e), d = mdist(e, P), adj = d === 1;
  // 你換了地方：重找
  if (e.wdNo > 0 && e.wdNoP !== K(P.x, P.y)) e.wdNo = 0;
  e.wdHit = e.hp < (e.wdHp === undefined ? e.mhp : e.wdHp); e.wdHp = e.hp;
  if (!adj) e.wdIn = 0;
  if (e.wdGap > 0) e.wdGap--;
  if (e.wdBk > 0) e.wdBk--;
  if (e.charged) { const sp = e.charged === 'spell'; foeAct(e); if (sp) e.wdGap = wdfBoss(e) ? WDF.GAP_B : WDF.GAP; return; }
  if (wdfFlee(e, st) || (st === 'call' && wdfCall(e))) return;
  if (adj) {
    if (wdfOver(e)) { wdfOff(e); return; }
    const t = wdfPick(e, wdfPals(e), 1); if (t !== P) { attack(e, t); return; }
    if (st === 'shoot' && !(e.wdBk > 0) && wdfOff(e)) { e.wdBk = WDF.BACK; return; }
    const k = foeIntent(e); if (!foeAct(e)) return;
    if (st === 'skirm' && !S.over && !e.dead && !['guard', 'charge', 'chant', 'xn'].includes(k) && (e.wdN = (e.wdN || 0) + 1) % WDF.HOP === 0) wdfOff(e);
    return;
  }
  // 過不去、又被射掉三成的血：有遠程招的也先躲
  if (e.wdNo > 0 && !wdfBoss(e) && (e.wdHd || (e.wdHit && e.hp <= e.mhp * WDF.SHY)) && wdfHome(e)) { e.wdNo--; return wdfStuck(e); }
  // 隔著幾步：有遠程招的（射手、首領、走不到你的）輪到就出；別的照招式表
  const far = !e.bt && (st === 'shoot' || e.wdNo > 0 || wdfBoss(e) && FOE[e.mon].pat.includes('chant')), i = far && !(e.wdGap > 0) ? wdfFar(e) : -1;
  if (i >= 0) { e.pi = i; if (foeAct(e)) return; }
  if (!far && foeAct(e)) return;
  if (st === 'shoot' && d <= WDF.NEAR && los(e.x, e.y, P.x, P.y)) {
    if (d > 2 || e.wdBk > 0) return;
    if (wdfOff(e)) { e.wdBk = WDF.BACK; return; }
  }
  const L = wdfPals(e), t = wdfPick(e, L, 0);
  // 貼著同伴：想打的是你，旁邊又有空位就繞過去；繞不過去照打
  if (L.length && (t !== P || !(d <= WDF.NEAR && wdfSide(e) === true))) { attack(e, t === P ? L[0] : t); return; }
  if (L.length) return;
  if ((st === 'slow' || (e.dun && isSlow(e))) && (e.mv = !e.mv)) return;
  // 已經認了一面的，繞路時離遠一點也照樣繞過去
  if ((d <= WDF.NEAR || (e.wdSlP === K(P.x, P.y) && S.t - e.wdSlT <= 4)) && !(e.wdNo > 0) && wdfSide(e)) return;
  wdfGo(e);
}; }
