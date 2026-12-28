// 共用：固定種子、24×7 空地、四檔裝備、一場架 bout()。每場滿血、清傷、清冷卻；圈的倍率照 map 算（S.map 換成那張圖的代號，地形還是空地）
// 亂數由 seed.js 在遊戲載入前換掉（game.js 的 rnd 載入時就抓走 Math.random，之後才換沒用）；每一組重設種子
let SDN = A.seed || 7; window.SD = SDN;
newGame(); closePanel(); headClose(); window.CHAT_OFF = 1; SHL_TIME._force({ wx: 'clear', wind: 0 });
if (A.vf) Object.assign(VF, A.vf);
const REAL_LOG = log, LOG = []; log = (t) => { if (A.log) LOG.push(t); }; UI.death = () => {}; gainProf = () => 0; for (const k of ['float', 'flash', 'bump', 'emote', 'refresh']) UI[k] = () => {};
// 長迴圈不讓一下，用過的陣列收不掉（量到吃光 11 GB）：每一組前 await tick()
const tick = () => new Promise(r => setTimeout(() => { window.SD = ++SDN; r(); }, 0));
const AX = 94, AY = 45, NEARF = 2;
const arena = () => { for (let y = AY - 3; y <= AY + 3; y++) for (let x = 2; x < MW - 2; x++) { const k = K(x, y); OB[k] = 0; GR[k] = G.GRASS; ZN[k] = -1; } };
arena(); S.ents = []; if (S.pw) S.pw.list = [];
const HV = ['mail', 'helm', 'ironboots', 'gauntlet'], LT = ['leather', 'cap', 'boots', 'gloves_lt'];
// 兵器五系 × 三檔（T1 第一圈、T2 第二圈、T3 第三圈）
const WPN = { dao: ['saber', 'yq_tonghuan', 'xx_heidao'], qiang: ['spear', 'yq_yueya', 'xx_linqiang'], fu: ['hammer', 'axe2h', 'xx_yaofu'], gong: ['bow', 'gy2_bow', 'xx_yugong'], quan: [null, null, null] };
const PFLV = [20, 40, 60];
function kit(t, w) {   // t 0..3；w 兵器系
  w = w || 'dao'; if (t === 0) return [['blade_rust', 'robe'], {}, 10];
  const id = WPN[w][t - 1], one = id && !ITEMS[id].two && w !== 'gong';
  const eq = [id, ...(t === 1 ? LT : HV), t === 3 && one ? 'ironshield' : ''].filter(Boolean);
  return [eq, [{ shan: 15, qing: 15 }, { shan: 20, zhong: 30 }, { shan: 35, zhong: 50, dun: 30 }].map((p, i) => Object.assign({ [w]: PFLV[i] }, p))[t - 1], [11, 13, 14][t - 1]];
}
const BASE = JSON.stringify(P), KEYS = Object.keys(P); let KJ = '', KEEP = {};
function wear([eq, pf, at]) {
  for (const k in P) if (!KEYS.includes(k)) delete P[k]; Object.assign(P, JSON.parse(BASE)); P.wounds = []; P.sk = {};
  for (const k in P.prof) P.prof[k].lv = pf[k] || 0; for (const k in P.attr) P.attr[k] = at; for (const s in P.eq) P.eq[s] = null; P.eqa = {}; P.eqq = {}; P.inv = [];
  for (const id of eq) { addItem(id, 1); equip(id); } const miss = eq.filter(q => !Object.values(P.eq).includes(q)); if (miss.length) throw new Error('沒穿上 ' + miss);
  KJ = JSON.stringify(P); KEEP = JSON.parse(KJ);
}
function fresh(map, at) {
  for (const k in P) if (!(k in KEEP)) delete P[k]; Object.assign(P, JSON.parse(KJ)); P.x = at ? at[0] : AX; P.y = at ? at[1] : AY; S.t = 30 * 1440 + 600; if (map) S.map = map; S.over = null; S.tk = 0; if (elList().length) { S.elg = []; elIndex(); }
  P.hp = maxHp(); P.bleed = P.poison = P.corrupt = 0; P.shield = null; P.defend = P.evade = 0; P.next = 1; P.fat = 10; P.sat = 80; P.cds = {}; P.el = undefined; P.wfHeld = 0; P._first = 0; S.gitems.length = 0;
}
const live = (e) => !e.dead && e.hp > 0, heavyNext = (e) => e.charged ? 1 : foeIntent(e) === 'heavy';
const can = (id) => { const T = TECH[id]; return T ? profLv(T.prof) >= T.lv && !techArmWhy(T) && !(P.cds && P.cds[id] > 0) : hasSk(id) && !skWhy(id); };
// 自己會領悟的主動招式（要人教、要奇遇的不算）
const ACTS = [...Object.keys(TECH), 'dun_tui', 'shan_dian', 'dao_liao', 'qiang_dian', 'fu_za', 'gong_su', 'quan_lian'], techName = (id) => (TECH[id] ? TECH[id].name : SKT[id].n);
const useAny = (id, tgt) => (TECH[id] ? useTech(TECH[id], tgt || P) : skUse(id, tgt));
const hit1 = (e) => { if (isBow()) return playerShoot(e); playerAttack(e); endTurn(); };
const EVA = ['t_evade', 'shan_dian'], BRK = ['t_bash', 't_sweep', 't_grapple', 'qiang_dian'], ALL2 = ['t_quake', 't_slash'], PRC = ['t_thrust', 'fu_za'], FILL = ['t_execute', 't_cleave', 't_thrust', 't_inner', 't_volley', 't_aim', 'gong_su', 'quan_lian', 'dao_liao'];
// 會用招式的人：蓄力就打斷，下一手重擊就遊身、墊步，兩隻以上用打全體的，對方快要出手用推盾，舉著防禦用破防的，其餘照說明上寫的時機。only：只准用這一招（專門打斷的也照冷卻一直用）
function techPick(L, only) {
  const e = L[0], ok = (id) => (!only || only === id) && can(id), hv = L.find(o => heavyNext(o) && mdist(o, P) === 1), n = L.filter(o => mdist(o, P) === 1).length, pick1 = (A) => A.find(ok);
  if (hv) { let id = hv.charged && pick1(BRK); if (id) return [id, hv]; id = pick1(EVA); if (id) return [id, P]; }
  if (EVA.includes(only)) return null;
  if (n >= 2 && !isBow()) { const id = pick1(ALL2); if (id) return [id, e]; }
  if (only) return ok(only) ? [only, e] : null;
  if (mdist(e, P) === 1 && e.bar >= 45 && ok('dun_tui')) return ['dun_tui', e];
  const id = pick1(e.guard ? PRC : FILL); return id ? [id, e] : null;
}
// 一場架。o：{ map, ms:[怪], pol:'hit'|'tech'|'one:招式', med 藥水數, d 起始距離, aff 詞綴數, pre(E) 開打前, act(L) 自己的出手（回 true 就不再出手）, cap 手數上限 }
function bout(o) {
  fresh(o.map); const d = o.d || 1; const E = o.ms.map((m, j) => { const p = [[AX + d, AY], [AX, AY + d > AY + 3 ? AY + 3 : AY + d], [AX, AY - (d > 3 ? 3 : d)], [AX - d, AY], [AX + d, AY + 1]][j]; const e = mkMon(m, p[0], p[1], 'q' + S.uid++); e.aw = 1; e.seen = S.t; if (o.aff) ypSet(e, ypRoll({ mon: m }, o.aff)); return e; });
  S.ents = E.slice(); const h0 = P.hp; let n = 0, med = o.med || 0, used = 0; if (o.pre) o.pre(E);
  while (n < (o.cap || 200) && !S.over && E.some(live)) {
    n++; for (const e of E) if (live(e)) { e.hx = e.x; e.hy = e.y; e.seen = S.t; e.aw = 1; } P.sat = 80; P.corrupt = 0;
    const L = E.filter(live).sort((a, b) => mdist(a, P) - mdist(b, P)), e = L[0];
    if (med && P.hp < maxHp() * .4) { med--; used++; P.hp = Math.min(maxHp(), P.hp + 30); passTime(2, { w: actW('item') }); continue; }
    if (o.act && o.act(L, E)) continue;
    if (mdist(e, P) > (isBow() ? 6 : 1)) { waitTurn(); continue; }
    const t = o.pol === 'tech' ? techPick(L) : /^one:/.test(o.pol || '') ? techPick(L, o.pol.slice(4)) : null;
    if (t) useAny(t[0], t[1]); else hit1(e);
  }
  const win = !S.over && !E.some(live), left = S.over ? 0 : Math.max(0, P.hp); S.over = null; S.map = 'wild'; return { win: win ? 1 : 0, lost: (h0 - left) / h0, n, used, fat: P.fat };
}
function many(o, N) { let w = 0, l = 0, n = 0, u = 0; for (let i = 0; i < N; i++) { const r = bout(o); w += r.win; l += r.lost; n += r.n; u += r.used; } return { w: w / N, l: l / N, n: n / N, u: u / N }; }
const pct = (v) => Math.round(v * 100) + '%', med = (a) => { a = a.slice().sort((x, y) => x - y); const h = a.length >> 1; return a.length % 2 ? a[h] : (a[h - 1] + a[h]) / 2; };
// 各圈平常的怪、首領（圖只用來算圈）
const RINGM = ['wild', 'qingqiu', 'fusang', 'zhaoyao'];
const MOB = [['wolf', 'boar', 'deserter'], ['ds_cong', 'ds_thief', 'hs2_ling', 'dh_frozen', 'hs2_pirate', 'qq2_fox', 'zz_puppet'], ['yzu_ash', 'gy2_jiao', 'qg_patrol', 'zb_shanhui', 'qg_birds', 'zb_desert', 'gy2_diao'], ['ss3_arms', 'zy_turtle', 'zd_pirate', 'zd_you', 'zn_smug', 'nsb_snake', 'sw3_chi']];
const BOSS = [[], ['corpse_king', 'tomblord', 'nsa_tzlord'], ['xiao', 'nsa_huodou', 'bsx_zishen'], ['rooster', 'klx_kaiming', 'klx_luwu']];
