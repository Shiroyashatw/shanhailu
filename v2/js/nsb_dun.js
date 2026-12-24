'use strict';
/* V2-UC 南山南半的兩座地城（照 dun_tomb.js 的做法用 dun_gen 生成，7×4 格、兩層）：
 *   沉船灣（招搖鎮南灘外；圖 nsbwb1、nsbwb2；三天換一輪）：兩三條沉船的船艙串成，只有退潮（潮照黑水渡的 hs2Tide：每天 00–06、12–18 點水是退的）才走得進去。
 *     只有這裡才有的「潮」：漲潮（06–08、18–20）水一格一格漲上來，離出口越遠、越深的艙越先淹（每一格有高度，潮位過了它就淹）；
 *     站的那一格淹了就被沖回灘上，這一趟撿的東西每樣丟一半。旋龜王在潮水回來時更兇（換成「潮」的那一筆）。
 *     怪：海蛇、藤壺人（貼在牆上，貼身才動）、淹死的水手；首領旋龜王。獎：每輪換一批的各地舶來品、海圖殘片（四片跟何老大換船主的羅盤）、黑珍珠。
 *   私銅地道（鎮南城夜市雜貨攤後的木板底下；圖 nsbcu1、nsbcu2；四天換一輪）：走私赤銅的人挖的網。只有這裡才有的「火藥與暗門」：
 *     絆線連著火藥桶，看得見，撞上去可以拆或跨過去；怪踩到就炸（引怪去踩）；火箭、火藥罐打在桶邊、貼著桶打架都可能點著桶（雙面刃）；
 *     牆上的粉筆記號是暗門：認得記號（夜市銅件攤主賣認法，或打倒販子時逼問出來）撞上去就推開，是近路。
 *     第一層兩道梯子通城裡的枯井（西門外）與後巷鐵格；首領倒下過一次之後打開，從外面也下得來（捷徑）。
 *     怪：私銅販子（鎮南城現成的）、打手、惡犬；首領銅老鼠（血少了點著引線往深處跑，要追）。獎：成箱私銅（交市令換朱雀聲望，或自己賣）、
 *     火藥方子殘頁（三頁交火器監）、頭子的賬冊（交將軍，或拿去找赤銅器行老闆說話）。
 * 委託：船行的何老大（沉船灣）、鎮南將軍（私銅地道）當面給，打倒首領（e.clear）回去交。
 * 存檔 S.nsb.wb = { s, c, inv0 進來時身上的東西, tl 這輪潮強化說過 }、S.nsb.cu = { s, c, know 認得記號, open { 層: [暗門] }, boom { 層: [炸了的桶] }, cut { 層: [拆了的線] }, cleared 清過幾次, ledger 拿過賬冊, led 賬冊怎麼處置, tongEnd 器行封到哪天 }。
 * 測試鉤：window.NSB_FORCE = { tide: 0–1 潮位, spark: true/false 打架點不點著桶 }。 */

const nsbF = (k) => (window.NSB_FORCE || {})[k];
function nsbS() {
  const d = { wb: null, cu: null, q: {}, charts: 0, rb: {}, ev: {}, fl: {}, au: {} };
  if (!S.nsb) S.nsb = {}; for (const k in d) if (S.nsb[k] === undefined) S.nsb[k] = d[k]; return S.nsb;
}

/* ---------- 物品、敵人 ---------- */
const NSB_ITEMS = {
  nsb_chart: { n: '海圖殘片', t: 'valuable', v: 18, w: 0, desc: '泡過水的羊皮，畫著一段海岸線和幾個紅點。沉船的船主一張大圖撕成了好幾片。集四片給船行的何老大看。' },
  nsb_compass: { n: '船主的羅盤', t: 'valuable', v: 180, w: 1, gift: 20, desc: '銅殼、玉盤的羅盤，指針是一根磁石磨的細針。何老大照著拼起來的海圖找回來的，說是那條船的船主一輩子的寶貝。' },
  nsb_cbox: { n: '成箱私銅', t: 'valuable', v: 30, w: 4, desc: '一口木箱，塞滿沒有官印的赤銅錠。交給鎮南城的夜市市令換朱雀軍聲望；自己賣也行——那是黑的。' },
  nsb_recipe: { n: '火藥方子殘頁', t: 'valuable', v: 12, w: 0, desc: '私銅販子自己配火藥的方子，硝、硫、炭的分量寫得亂七八糟。朱雀營的火器監要這個（三頁一起交）。' },
  nsb_ledger: { n: '頭子的賬冊', t: 'quest', v: 0, w: 0, desc: '銅老鼠的賬：哪天、幾箱、賣給誰。翻到最後幾頁，收貨的寫著「赤銅器行」。交給將軍，或拿去找器行老闆說話。' },
  nsb_hidebox: { n: '攤主的包袱', t: 'quest', v: 0, w: 3, desc: '銅件攤主託你帶出城的一個藍布包袱，沉甸甸的。城門正在搜身——走別的路。' },
  nsb_fakemap: { n: '假海圖', t: 'goods', v: 1, w: 0, desc: '新紙做舊的「藏寶海圖」，紅點畫在一塊根本沒有的島上。' }
};
for (const id in NSB_ITEMS) { const I = NSB_ITEMS[id]; ITEMS[id] = Object.assign({ ic: id }, I); SHL_DATA.ITEMS[id] = { name: I.n, g: I.n[0], wt: I.w, type: I.t, desc: I.desc }; }
Object.assign(SHL_DATA.ENEMIES, {
  nsb_snake: { name: '海蛇', g: '蛇', lv: 24, hp: 26, dmg: [4, 7], spd: 14, armor: 1, beast: true, pat: ['atk', 'poison', 'atk'], skin: [0, 0], meat: [0, 1] },
  nsb_barn: { name: '藤壺人', g: '壺', lv: 28, hp: 40, dmg: [5, 8], heavy: [11, 15], spd: 6, armor: 6, pat: ['guard', 'atk', 'charge', 'guard'] },
  nsb_drown: { name: '淹死的水手', g: '溺', lv: 30, hp: 44, dmg: [6, 9], heavy: [13, 17], spd: 7, armor: 2, pat: ['atk', 'atk', 'charge', 'bleed'], silver: [3, 8] },
  nsb_turtle: { name: '旋龜王', g: '龜', lv: 38, hp: 120, dmg: [8, 12], heavy: [16, 22], spd: 6, armor: 9, beast: true, pat: ['guard', 'atk', 'charge', 'spell', 'atk'], spell: { name: '判木之聲', dmg: [6, 9] }, verbs: { spell: '張開鳥嘴，一聲像劈木頭的長嘯' }, skin: [0, 0], meat: [0, 0], extra: 'zy_shell' },
  nsb_dog: { name: '惡犬', g: '犬', lv: 22, hp: 24, dmg: [4, 7], spd: 15, armor: 0, beast: true, pat: ['atk', 'atk', 'bleed'], skin: [0, 1], meat: [0, 1] },
  nsb_thug: { name: '打手', g: '打', lv: 28, hp: 46, dmg: [6, 9], heavy: [14, 18], spd: 9, armor: 3, pat: ['atk', 'charge', 'guard', 'atk'], silver: [4, 10] },
  nsb_rat: { name: '銅老鼠', g: '鼠', lv: 36, hp: 96, dmg: [7, 11], heavy: [15, 20], spd: 11, armor: 4, pat: ['atk', 'bleed', 'charge', 'atk', 'guard'], silver: [20, 40] },
  nsb_pcap: { name: '海盜頭目', g: '盜', lv: 34, hp: 80, dmg: [8, 12], heavy: [17, 22], spd: 10, armor: 4, pat: ['atk', 'charge', 'bleed', 'atk'], silver: [20, 35] }
});
{ const B = FOE.nsb_turtle, m = (r) => r.map(v => Math.round(v * 1.35)); FOE.nsb_turtle_t = Object.assign({}, B, { name: '旋龜王（潮）', dmg: m(B.dmg), heavy: m(B.heavy), spd: 9, base: 'nsb_turtle' }); }
Object.assign(THREAT, { nsb_drown: ['（咕嚕……咕嚕……）', '（濕透的衣服往下滴水。）'], nsb_thug: ['哪來的？埋了！', '頭兒說了，見生人就打。'], nsb_rat: ['銅是我挖的路運的，你算老幾？', '火藥我多的是。'],
  nsb_pcap: ['船上的貨，一箱都別想留！', '朱雀的水師？來幾個死幾個。'], nsb_barn: ['（喀啦——牆上的殼張開了。）'], nsb_turtle: ['（喀、喀——像劈木頭的聲音。）'], nsb_snake: ['（嘶——）'], nsb_dog: ['（低吼）'] });
// 藤壺人貼在牆上：沒驚動時只聽得到貼身的
{ const DS0 = dunSense; dunSense = function (e) { return e.mon === 'nsb_barn' && !e.aw ? 1 : DS0(e); }; }

/* ---------- 兩座的設定 ---------- */
const NSB_D = {
  wb: { pre: 'nsbwb', n: '沉船灣', fn: ['外艙', '船主艙'], reset: 3, loop: 0.22, boss: 'nsb_turtle', seed: 11,
    pool: { 1: [['nsb_snake', 'nsb_snake'], ['nsb_barn'], ['nsb_drown']], 2: [['nsb_drown', 'nsb_snake'], ['nsb_barn', 'nsb_drown'], ['nsb_snake', 'nsb_barn']] } },
  cu: { pre: 'nsbcu', n: '私銅地道', fn: ['上層地道', '銅窖'], reset: 4, loop: 0.12, boss: 'nsb_rat', seed: 23,
    pool: { 1: [['zn_smug'], ['nsb_dog', 'nsb_dog'], ['nsb_thug']], 2: [['nsb_thug', 'zn_smug'], ['nsb_dog', 'nsb_thug'], ['zn_smug', 'nsb_dog']] } }
};
const NSB_WB_OUT = [47, 71], NSB_WB_AT = [46, 72], NSB_CU_HATCH = [71, 45], NSB_CU_OUT = [71, 44];
const NSB_CU_EXITS = [{ n: '西門外的枯井', at: [24, 27], out: [24, 28] }, { n: '貧民區的後巷鐵格', at: [78, 54], out: [78, 53] }];
const nsbCyc = (kd) => Math.floor((S.t - 360) / 1440 / NSB_D[kd].reset);
function nsbDS(kd) { const s = nsbS(); if (!s[kd]) s[kd] = kd === 'wb' ? { s: (rnd() * 1e9) | 0, c: -1, inv0: null } : { s: (rnd() * 1e9) | 0, c: -1, know: 0, open: {}, boom: {}, cut: {}, cleared: 0 }; return s[kd]; }
const nsbKd = (m) => (m && m.startsWith('nsbwb') ? 'wb' : m && m.startsWith('nsbcu') ? 'cu' : '');
const nsbFl = () => +mapId().slice(5);
const nsbCellOf = (x, y) => [Math.floor((x - DOX) / DCW), Math.floor((y - DOY) / DCH_)];

/* ---------- 格局（同一輪固定）：dun_gen ＋ 每格的高度（沉船灣）、火藥桶與絆線、暗門、通城裡的梯子（私銅地道） ---------- */
const NSB_LAY = {};
function nsbLayout(kd, f) {
  const D = NSB_D[kd], st = nsbDS(kd), key = kd + ':' + st.s + ':' + st.c + ':' + f;
  if (NSB_LAY[kd + f] && NSB_LAY[kd + f].key === key) return NSB_LAY[kd + f];
  const t1 = DLOOT[f === 1 ? 't2' : 't3'], t2 = DLOOT.t4, R = (i) => h2(i, f * 7919 + st.c, st.s + D.seed);
  const F = SHL_DUNGEN.gen({ w: 7, h: 4, open: 0.6, loop: D.loop, minMain: 6, pool: D.pool[f], nMon: 3, minFromUp: DMON.minFromUp, boss: f === 2 ? [D.boss] : null, next: false, modeOf,
    content: { chest: 2, elite: 0, event: 1, gather: 0, trap: 1, rest: 0, lockP: 0.3, upP: DCH.upP, eqP: 0.35, loot: t1.eq, lootUp: t2.eq,
      silver: t1.silver, mats: t1.mats.filter(([id]) => ITEMS[id]), rare: t1.rare, rareUp: t2.rare, events: xsEvs('nan2', f, st.s + st.c), traps: [XS_TRAP.nan2], gatherList: [], fixed: [] } }, R);
  F.key = key; F.t1 = t1; F.t2 = t2;
  // 每格離入口幾步（照接通走）
  const N = F.w * F.h, dist = new Array(N).fill(-1), at = F.up[1] * F.w + F.up[0]; dist[at] = 0; const q = [at];
  while (q.length) { const c = q.shift(), x = c % F.w, y = (c / F.w) | 0;
    for (const [n, ok] of [[c + 1, x < F.w - 1 && F.link[c] & 1], [c - 1, x > 0 && F.link[c - 1] & 1], [c + F.w, y < F.h - 1 && F.link[c] & 2], [c - F.w, y > 0 && F.link[c - F.w] & 2]]) if (ok && dist[n] < 0) { dist[n] = dist[c] + 1; q.push(n); } }
  F.dist = dist; const mx = Math.max(...dist) + 1;
  if (kd === 'wb') F.elev = dist.map(d => d < 0 ? 0 : f === 1 ? 0.4 + 0.55 * (1 - d / mx) : 0.08 + 0.4 * (1 - d / mx));   // 外艙高、船主艙低；離出口越遠越低
  if (kd === 'cu') {
    const cx = (c) => DOX + (c % F.w) * DCW, cy = (c) => DOY + ((c / F.w) | 0) * DCH_, busy = (c) => c === at || (F.down && c === F.down[1] * F.w + F.down[0]);
    F.kegs = []; F.marks = []; F.ladders = [];
    for (let c = 0; c < N && F.kegs.length < 4; c++) if (F.link[c] & 1 && !busy(c) && !busy(c + 1) && R(500 + c) < 0.45) F.kegs.push({ w: [cx(c) + 8, cy(c) + 3], k: [cx(c) + 7, cy(c) + (R(600 + c) < 0.5 ? 2 : 4)] });
    for (let c = 0; c < N && F.marks.length < 2; c++) {
      const x = c % F.w; if (F.cell[c] === '0') continue;
      if (x < F.w - 1 && F.cell[c + 1] !== '0' && !(F.link[c] & 1) && R(700 + c) < 0.6) F.marks.push({ dir: 1, c, m: [cx(c) + 8, cy(c) + 3] });
      else if (c + F.w < N && F.cell[c + F.w] !== '0' && !(F.link[c] & 2) && R(800 + c) < 0.6) F.marks.push({ dir: 2, c, m: [cx(c) + 4, cy(c) + 7] });
    }
    if (f === 1) { const rooms = [...Array(N).keys()].filter(c => F.cell[c] === '2' && !busy(c) && !F.rooms.some(r => r.y * F.w + r.x === c)).sort((a, b) => dist[b] - dist[a]);
      rooms.slice(0, 2).forEach((c, i) => F.ladders.push({ i, at: [cx(c) + 5, cy(c) + 1], c })); }
  }
  return (NSB_LAY[kd + f] = F);
}
const nsbChestK = (rm) => K(DOX + rm.x * DCW + 2, DOY + rm.y * DCH_ + 2);
// 潮位：0 退、1 滿（照黑水渡的潮，十二個時辰一回：06–08、18–20 漲；08–12、20–24 滿）
function nsbTideL(t) { const f = nsbF('tide'); if (f !== undefined) return f; t = t === undefined ? S.t : t; const h = Math.floor(t / 60) % 12, m = t % 60; return h >= 8 ? 1 : h >= 6 ? ((h - 6) * 60 + m) / 120 : 0; }
const nsbWbOpen = () => nsbTideL() === 0;
let NSB_WB_Q = -1;   // 這一層現在畫的潮位（量化成 1/20）
function nsbFlood(redraw) {
  if (nsbKd(CUR_MAP) !== 'wb') return;
  const f = +CUR_MAP.slice(5), F = nsbLayout('wb', f), q = Math.floor(nsbTideL() * 20) / 20; if (q === NSB_WB_Q) return; NSB_WB_Q = q;
  for (let k = 0; k < MW * MH; k++) { const g = GR[k]; if (g !== G.NSB_DECK && g !== G.NSB_FLOOD && g !== G.NSB_WET) continue;
    const [cx, cy] = nsbCellOf(k % MW, (k / MW) | 0), e = F.elev[cy * F.w + cx] || 0; GR[k] = e < q ? G.NSB_FLOOD : e < q + 0.12 ? G.NSB_WET : G.NSB_DECK; }
  if (redraw && GSEASON >= 0) { renderGround(); if (typeof buildMini === 'function' && MINI_BASE) buildMini(); }
}
function nsbBuild(kd, f) {
  const D = NSB_D[kd], st = nsbDS(kd), F = nsbLayout(kd, f), N = MW * MH, hs = (x, y, s) => h2(x, y, st.s + f * 31 + s);
  GR = new Uint16Array(N).fill(G.DROCK); OB = new Uint16Array(N).fill(O.DWALL); ZN = new Int16Array(N).fill(-1); BIN = new Int16Array(N).fill(-1); ROAD = new Uint8Array(N);
  const fl = kd === 'wb' ? G.NSB_DECK : G.NSB_TUN, rm = kd === 'wb' ? G.NSB_DECK : G.NSB_TUNR;
  const dig = (x, y, room) => { const k = K(x, y); if (OB[k] === 0 && GR[k] === rm && room) return; OB[k] = 0; GR[k] = room ? rm : fl; };
  for (let c = 0; c < F.w * F.h; c++) {
    const bx = DOX + (c % F.w) * DCW, by = DOY + ((c / F.w) | 0) * DCH_;
    if (F.cell[c] === '2') for (let y = 1; y <= 5; y++) for (let x = 1; x <= 6; x++) { if (kd === 'wb' && (y === 1 || y === 5) && (x === 1 || x === 6)) continue; if ((x === 1 || x === 6) && (y === 1 || y === 5) && hs(bx + x, by + y, 2) < .4) continue; dig(bx + x, by + y, 1); }
    if (F.cell[c] !== '0') dig(bx + 4, by + 3, 0);
    if (F.link[c] & 1) for (let x = 4; x <= DCW + 4; x++) dig(bx + x, by + 3, 0);
    if (F.link[c] & 2) for (let y = 3; y <= DCH_ + 3; y++) dig(bx + 4, by + y, 0);
  }
  // 擺設：沉船灣的藤壺、沉貨、破口的光；地道的木撐、私銅
  for (let c = 0; c < F.w * F.h; c++) {
    if (F.cell[c] !== '2') continue; const bx = DOX + (c % F.w) * DCW, by = DOY + ((c / F.w) | 0) * DCH_;
    for (let y = 1; y <= 5; y++) for (let x = 1; x <= 6; x++) {
      const k = K(bx + x, by + y); if (OB[k] || x === 4 || y === 3 || !(y === 1 || y === 5) || (x === 2 && y === 2)) continue; const r = hs(bx + x, by + y, 3);
      if (kd === 'wb') { if (r < .12) OB[k] = O.NSB_BARN; else if (r < .2) OB[k] = O.NSB_CARGO; else if (r < .24 && y === 1) OB[k] = O.NSB_SHAFT; }
      else { if (r < .12 && y === 1) OB[k] = O.NSB_PROP; else if (r < .18) OB[k] = O.NSB_COPPER; }
    }
  }
  const at = (c, o) => { const [x, y] = cellXY(c); OB[K(x, y)] = o; };
  at(F.up, O.NSB_UP); if (f === 1 && F.down) at(F.down, O.NSB_DN);
  for (const r of F.rooms) if (r.k === 'chest') OB[nsbChestK(r)] = O.CHEST;
  if (kd === 'cu') {
    const boom = st.boom[f] || [], cut = st.cut[f] || [], open = st.open[f] || [];
    F.kegs.forEach((p, i) => { const kk = K(...p.k), kw = K(...p.w); if (!boom.includes(i)) { OB[kk] = O.NSB_KEG; GR[kk] = fl; } if (!boom.includes(i) && !cut.includes(i)) OB[kw] = O.NSB_WIRE; });
    F.marks.forEach((m, i) => {
      const bx = DOX + (m.c % F.w) * DCW, by = DOY + ((m.c / F.w) | 0) * DCH_;
      if (m.dir === 1) for (let x = 4; x <= DCW + 4; x++) dig(bx + x, by + 3, 0); else for (let y = 3; y <= DCH_ + 3; y++) dig(bx + 4, by + y, 0);
      const k = K(...m.m); OB[k] = open.includes(i) ? 0 : O.NSB_MARK;
    });
    for (const L of F.ladders) { const k = K(...L.at); OB[k] = O.NSB_LADDER; OVAR[k] = st.cleared ? 1 : 0; }
    if (st.fuse && st.fuse.m === CUR_MAP_NEXT) OB[st.fuse.k] = O.NSB_FUSE;
  }
  LIGHTS.length = 0;
  for (let k = 0; k < N; k++) { const o = OB[k]; if (o && ODEF[o] && ODEF[o].l) LIGHTS.push({ x: k % MW, y: (k / MW) | 0, r: ODEF[o].l, o }); }
  if (kd === 'wb') { NSB_WB_Q = -1; const save0 = CUR_MAP; CUR_MAP = D.pre + f; nsbFlood(false); CUR_MAP = save0; }
}
let CUR_MAP_NEXT = '';   // 蓋圖時 CUR_MAP 還是上一張（maps.js mapArrays 蓋完才換）
function nsbInit(kd, f) {
  const D = NSB_D[kd], F = nsbLayout(kd, f), st = nsbDS(kd);
  for (const m of F.mons) {
    const [hx, hy] = cellXY(m.home), route = m.mode === 'patrol' && m.route ? m.route.map(cellXY) : null;
    m.foes.forEach((id, i) => {
      const p = i ? freeNear(hx, hy) : [hx, hy]; if (!p) return;
      const e = spawnFoe(id, p[0], p[1]); Object.assign(e, { dun: 1, grp: m.g, hx: p[0], hy: p[1], ri: 1, boss: m.boss ? 1 : 0, gold: 0 });
      if (route) e.route = route;
      if (!i && m.boss) {
        const B = DLOOT.boss.mid || DLOOT.boss[Object.keys(DLOOT.boss)[0]]; e.clear = D.pre; e.deep = 1;   // deep：不走 fac.js 那條「清了古窯、破曉聲望」，名聲在下面自己給
        e.gold = ri(B.silver[0], B.silver[1]); e.inv.push(lootEq(B.eq));
        if (kd === 'wb') e.inv.push({ id: 'nsb_chart', n: 1 }, { id: 'hs2_pearl', n: 2 });
        else { e.inv.push({ id: 'nsb_cbox', n: 2 }, { id: 'nsb_recipe', n: 1 }); if (!st.ledger) e.inv.push({ id: 'nsb_ledger', n: 1 }); }
      } else if (!i) e.gold = ri(F.t1.silver[0], F.t1.silver[1]);
    });
  }
  const imp = nsbImports(st.c);
  for (const rm of F.rooms) {
    if (rm.k !== 'chest') continue; const d = rm.d, items = [{ id: 'gold', n: d.silver }];
    if (kd === 'wb') { for (let i = 0; i < 2; i++) items.push({ id: pick(imp), n: 1 }); if (rnd() < 0.3) items.push({ id: 'nsb_chart', n: 1 }); if (rnd() < 0.2) items.push({ id: 'hs2_pearl', n: 1 }); }
    else { items.push({ id: 'nsb_cbox', n: 1 }); if (rnd() < 0.35) items.push({ id: 'nsb_recipe', n: 1 }); if (rnd() < 0.3) items.push({ id: 'zn_bomb', n: 1 }); }
    if (d.eq) items.push(lootEq(d.top ? F.t2.eq : F.t1.eq));
    S.cont[nsbChestK(rm)] = { items, lock: d.lock ? 1 : 0, lock0: 0, z: -1, free: 0, holy: 0, evid: 0 };
  }
}
// 這一輪的舶來品：三個外地大區的特產（每輪換）
function nsbImports(c) {
  const regs = zyRegs().filter(r => Object.keys(MAPS).some(m => regionOf(m) === r && (MAPS[m].spec || []).length));
  const pickR = [0, 1, 2].map(i => regs[Math.floor(h2(c, i, 6290) * regs.length)]);
  const ids = [...new Set(pickR.flatMap(r => Object.keys(MAPS).filter(m => regionOf(m) === r).flatMap(m => MAPS[m].spec || []).filter(id => ITEMS[id] && specHome(id) === r && !SHL_DATA.BASES[id])))];
  return ids.length ? ids : ['hs2_pearl'];
}
for (const kd of ['wb', 'cu']) for (const f of [1, 2]) {
  const D = NSB_D[kd];
  MAPS[D.pre + f] = { name: D.n + '・' + D.fn[f - 1], build: () => { CUR_MAP_NEXT = D.pre + f; nsbBuild(kd, f); }, init: () => nsbInit(kd, f), ground: nsbGround,
    key: () => kd + ':' + nsbDS(kd).s + ':' + nsbDS(kd).c + ':' + f + (kd === 'wb' ? ':' + Math.floor(nsbTideL() * 20) : '') };
}

/* ---------- 進出 ---------- */
function nsbEnter(kd, at) {
  passTime(10, { safe: 1 }); if (S.over || S.arrest) return;
  const D = NSB_D[kd], st = nsbDS(kd), c = nsbCyc(kd);
  if (st.c !== c) { st.c = c; if (kd === 'cu') { st.open = {}; st.boom = {}; st.cut = {}; st.fuse = null; } if (S.maps) for (const g of [1, 2]) delete S.maps[D.pre + g]; }
  if (kd === 'wb') { st.inv0 = {}; for (const it of P.inv) st.inv0[it.id] = (st.inv0[it.id] || 0) + it.n; st.tl = 0; }
  const F = nsbLayout(kd, 1), p = at || cellXY(F.up);
  gotoMap(D.pre + 1, p[0], p[1]); if (at) { const q = freeNear(p[0], p[1]); if (q) { P.x = q[0]; P.y = q[1]; } }
  log(kd === 'wb' ? '你從船肚的破口鑽了進去。艙裡斜著，腳下的板子又濕又滑，到處是滴水聲。' : '你掀開木板，順著土階往下走。底下是一條赤土挖的地道，木撐一根接一根，空氣裡有硝的味道。', 'sys');
  if (!lightVal()) log('裡頭很暗，只看得見身邊兩格。', 'bad');
}
function nsbOut(kd, ex) {
  if (kd === 'wb') { gotoMap('zhaoyao', ...NSB_WB_OUT); log('你從船肚的破口鑽了出來，灘上的海風一吹，渾身發冷。', 'sys'); }
  else { const p = ex ? ex.out : NSB_CU_OUT; gotoMap('zhennan', p[0], p[1]); log(ex ? `你推開頭頂的蓋子，爬了出去——是${ex.n}。` : '你從木板底下鑽了出來，夜市的人聲一下子湧上來。', 'sys'); }
  save(); UI.refresh();
}
// 淹到腳下：被沖回灘上，這一趟撿的東西每樣丟一半
function nsbWash() {
  const st = nsbDS('wb'), inv0 = st.inv0 || {}, lost = [];
  const now = {}; for (const it of P.inv) now[it.id] = (now[it.id] || 0) + it.n;
  for (const id in now) { const gain = now[id] - (inv0[id] || 0); if (gain <= 0 || id === 'gold' || (ITEMS[id] && ITEMS[id].t === 'quest')) continue; const n = Math.ceil(gain / 2); takeItems(id, n); lost.push(ITEMS[id].n + '×' + n); }
  gotoMap('zhaoyao', ...NSB_WB_OUT); P.hp = Math.max(1, P.hp - 6); P.fat = Math.min(100, (P.fat || 0) + 10);
  log('海水從破口灌進來，一下子淹過了腰。你被浪捲著撞出船肚，摔在灘上嗆了好幾口水。' + (lost.length ? `這一趟撿的東西沖走了一半：${lost.join('、')}。` : ''), 'bad');
  save(); UI.refresh();
}
{ const DR0 = dunRecall; dunRecall = function () { const kd = S && nsbKd(mapId()); if (kd) { nsbOut(kd); return true; } return DR0(); }; }
{ const SC0 = dunScroll; dunScroll = function () {
  const kd = nsbKd(mapId()); if (!kd) return SC0(); if (!countItem('scroll_back')) return;
  log('你展開回程卷軸，低聲念起上頭的字……'); if (!dunChannel(DSTP.scroll)) { if (!S.over) log(DS.log.scrollBreak, 'bad'); return; }
  takeItems('scroll_back', 1); nsbOut(kd);
}; }
// 走上出口、往下的洞
{ const MS0 = mapStepped; mapStepped = function () {
  const kd = S && nsbKd(mapId()); if (!kd) return MS0();
  if (S.over || S.arrest || PANEL) return;
  const D = NSB_D[kd], f = nsbFl(), o = OB[K(P.x, P.y)];
  if (kd === 'wb' && nsbWetHere()) return nsbWash();
  if (o === O.NSB_WIRE) return nsbWireSpring(f, K(P.x, P.y));
  const go = (g, at) => () => { passTime(6, { safe: 1 }); gotoMap(D.pre + g, ...cellXY(at)); log(`你到了${D.fn[g - 1]}。`, 'sys'); if (kd === 'wb') { nsbFlood(true); if (nsbWetHere()) nsbWash(); } };
  if (o === O.NSB_UP) return UI.choice(f === 1 ? '出口' : '往上', f === 1 ? (kd === 'wb' ? '破口外是南灘的沙。' : '土階上去就是夜市攤子後面。') : '往上一層，回到' + D.fn[0] + '。',
    [[f === 1 ? '出去' : '上到' + D.fn[0], f === 1 ? () => { passTime(6, { safe: 1 }); nsbOut(kd); } : go(1, nsbLayout(kd, 1).down)], ['留下']]);
  if (o === O.NSB_DN) return UI.choice('往下', kd === 'wb' ? '一道斜梯通進另一條船的底艙，水聲更大。' : '一口豎井，繩梯往下，底下有燈光和說話聲。', [['下到' + D.fn[1], go(2, nsbLayout(kd, 2).up)], ['留下']]);
}; }
const nsbWetHere = () => GR[K(P.x, P.y)] === G.NSB_FLOOD;

/* ---------- 沉船灣：潮 ---------- */
// 每步：潮位變了就重畫；旋龜王潮來了更兇
{ const MT0 = mapTick; mapTick = function (o) {
  MT0(o); if (!S || S.over) return; const kd = nsbKd(mapId()); if (!kd || P._away) return;
  if (kd === 'wb') {
    nsbFlood(true); if (nsbWetHere()) return nsbWash();
    const L = nsbTideL(), st = nsbDS('wb');
    for (const e of S.ents) if (!e.dead && e.boss && (e.mon === 'nsb_turtle' || e.mon === 'nsb_turtle_t')) { const want = L > 0 ? 'nsb_turtle_t' : 'nsb_turtle'; if (e.mon !== want) { e.mon = want; if (want === 'nsb_turtle_t' && !st.tl) { st.tl = 1; log('海水從艙底湧進來，旋龜王的殼一下子亮了——牠在水裡比在岸上兇多了。', 'bad'); } } }
    if (L > 0 && !st.warn) { st.warn = 1; log('腳下的板子開始冒水：潮回來了。離出口遠的、低的艙先淹，趕快往外走。', 'bad'); UI.stopAuto(); }
    if (L === 0) st.warn = 0;
  } else nsbCuTick();
}; }
// 狀態列：潮位、這一格還有多久淹
{ const LT0 = lightTags; lightTags = function () {
  const t = LT0(); if (!S || nsbKd(mapId()) !== 'wb') return t;
  const L = nsbTideL(), F = nsbLayout('wb', nsbFl()), [cx, cy] = nsbCellOf(P.x, P.y), e = F.elev[cy * F.w + cx] || 0, n = Math.round(L * 10);
  const h = Math.floor(S.t / 60) % 12, toRise = h < 6 ? (6 - h) * 60 - S.t % 60 : 0, mins = L >= e ? 0 : toRise + Math.max(0, Math.round((e - L) * 120));
  return t + `<span class="tag" style="color:${L > 0 ? '#e07a6a' : '#8ac0d8'}"${tipAt('nsbtide')}>潮位 <i style="display:inline-block;vertical-align:middle;width:40px;height:7px;border:1px solid #8ac0d8;background:linear-gradient(90deg,#4a8ab0 ${n * 10}%,transparent ${n * 10}%)"></i>・這裡約 ${mins} 分後淹</span>`;
}; }
TIPS.nsbtide = () => ({ t: '沉船灣的潮', what: '退潮（每天 00–06、12–18 點）才進得來；06–08、18–20 點漲潮，水一格一格漲上來。', now: '離出口越遠、越深的艙越先淹。站的地方淹了，會被沖回灘上，這一趟撿的東西丟一半。', left: '', fix: '看潮位，往出口走。' });

/* ---------- 私銅地道：火藥桶、絆線、暗門、梯子、銅老鼠 ---------- */
function nsbBoom(x, y, why) {
  const f = nsbFl(), F = nsbLayout('cu', f), st = nsbDS('cu'), boom = st.boom[f] || (st.boom[f] = []);
  const i = F.kegs.findIndex(p => p.k[0] === x && p.k[1] === y); if (i >= 0) { if (boom.includes(i)) return; boom.push(i); const kw = K(...F.kegs[i].w); if (OB[kw] === O.NSB_WIRE) OB[kw] = 0; }
  if (OB[K(x, y)] === O.NSB_KEG || OB[K(x, y)] === O.NSB_FUSE) OB[K(x, y)] = 0;
  ZN2_SHOTS.push({ x0: x, y0: y, x1: x, y1: y, t0: performance.now() - 350, big: 1 }); edgeFlash('rgba(255,150,60,.45)');
  log(`${why || ''}轟——火藥桶炸開了！`, 'bad');
  for (const e of S.ents.slice()) if (!e.dead && e.k === 'mon' && Math.abs(e.x - x) <= 1 && Math.abs(e.y - y) <= 1) { const d = ri(14, 20); e.hp -= d; UI.float(e.x, e.y, '-' + d, '#ffb060'); if (e.hp <= 0) foeDown(e); else stagger(e); }
  if (Math.abs(P.x - x) <= 1 && Math.abs(P.y - y) <= 1) { const d = ri(10, 14); P.hp -= d; UI.float(P.x, P.y, '-' + d, '#ff7a6b'); log(`你被炸到了，生命 −${d}。`, 'bad'); if (P.hp <= 0) return playerDie('火藥桶'); }
  // 旁邊的桶一起炸
  for (const p of F.kegs) if (OB[K(...p.k)] === O.NSB_KEG && Math.abs(p.k[0] - x) <= 2 && Math.abs(p.k[1] - y) <= 2) nsbBoom(p.k[0], p.k[1], '火星濺到旁邊的桶上——');
  UI.refresh();
}
function nsbWireSpring(f, k, why) {
  const F = nsbLayout('cu', f), i = F.kegs.findIndex(p => K(...p.w) === k); if (i < 0) return;
  OB[k] = 0; const p = F.kegs[i]; if (OB[K(...p.k)] === O.NSB_KEG) nsbBoom(p.k[0], p.k[1], why || '腳下一緊，絆線一扯，');
}
function nsbCuTick() {
  const f = nsbFl(), F = nsbLayout('cu', f), st = nsbDS('cu');
  // 怪踩到絆線
  for (const e of S.ents) if (!e.dead && e.k === 'mon') { const k = K(e.x, e.y); if (OB[k] === O.NSB_WIRE) { nsbWireSpring(f, k, `${eName(e)}一腳踩上了絆線——`); } }
  // 點著的引線
  if (st.fuse && st.fuse.m === mapId() && S.t >= st.fuse.t) { const k = st.fuse.k; st.fuse = null; if (OB[k] === O.NSB_FUSE) OB[k] = 0; const x = k % MW, y = (k / MW) | 0, keg = F.kegs.find(p => Math.abs(p.k[0] - x) <= 1 && Math.abs(p.k[1] - y) <= 1 && OB[K(...p.k)] === O.NSB_KEG); nsbBoom(keg ? keg.k[0] : x, keg ? keg.k[1] : y, '引線燒到了頭，'); }
  // 銅老鼠：血少了點著引線往深處跑
  for (const e of S.ents) if (!e.dead && e.boss && e.mon === 'nsb_rat' && !e.fled && e.hp < e.mhp * 0.45) {
    e.fled = 1; nsbFuse(e.x, e.y, 4);
    const far = F.rooms.concat([{ x: F.up[0], y: F.up[1] }]).map(r => cellXY([r.x, r.y])).concat(F.mons.map(m => cellXY(m.home))).filter(p => mdist({ x: p[0], y: p[1] }, P) >= 8).sort((a, b) => mdist({ x: b[0], y: b[1] }, P) - mdist({ x: a[0], y: a[1] }, P))[0];
    const p = far && freeNear(far[0], far[1]); if (p) { UI.anim(e, p[0], p[1]); e.x = e.hx = p[0]; e.y = e.hy = p[1]; e._path = null; e.aw = 0; e.ret = 0; }
    log('銅老鼠往地上一蹲，點著一根引線，抱著賬匣子鑽進了旁邊的岔道——「追得上再說！」', 'bad'); UI.stopAuto();
  }
}
function nsbFuse(x, y, steps) { const st = nsbDS('cu'), k = K(x, y); if (!OB[k]) OB[k] = O.NSB_FUSE; st.fuse = { m: mapId(), k, t: S.t + steps * 2 }; }
// 撞絆線：拆、跨過去（不讓人一腳踩上）
{ const TM0 = tryMove; tryMove = function (dx, dy, atk) {
  if (S && nsbKd(mapId()) === 'cu' && !PANEL) { const x = P.x + dx, y = P.y + dy, k = inb(x, y) && K(x, y);
    if (k !== false && OB[k] === O.NSB_WIRE && !entAt(x, y)) return nsbWireAsk(x, y, k); }
  return TM0(dx, dy, atk);
}; }
function nsbWireAsk(x, y, k) {
  const f = nsbFl(), st = nsbDS('cu'), F = nsbLayout('cu', f), i = F.kegs.findIndex(p => K(...p.w) === k), pk = Math.min(0.92, 0.55 + profLv('tanyou') / 200);
  UI.choice('絆線', '一條細麻繩貼著地拉過去，一頭連進牆邊那個畫了紅圈的火藥桶。踩上去就炸。\n拆了它，或者跨過去。也可以讓追你的東西自己踩。', [
    [`拆（8 分・成功 ${Math.round(pk * 100)}%）`, () => { if (!passTime(8, {})) return; if (rnd() < pk) { OB[k] = 0; (st.cut[f] || (st.cut[f] = [])).push(i); gainProf('tanyou', 2); log('你順著繩子摸到桶邊，把引信拔了出來。', 'good'); } else nsbWireSpring(f, k); UI.refresh(); }],
    ['小心跨過去（4 分）', () => { if (!passTime(4, { safe: 1 })) return; P.x = x; P.y = y; P._path = null; log('你屏住氣，一腳跨過了絆線。'); UI.refresh(); }],
    ['退開']]);
}
// 火星：火箭、火藥罐點到的地方、貼著桶打架
{ const ZI0 = znIgnite; znIgnite = function (x, y) {
  if (S && nsbKd(mapId()) === 'cu') { const F = nsbLayout('cu', nsbFl()), p = F.kegs.find(q => OB[K(...q.k)] === O.NSB_KEG && Math.abs(q.k[0] - x) <= 1 && Math.abs(q.k[1] - y) <= 1); if (p) return nsbBoom(p.k[0], p.k[1], '火星落在火藥桶上——'); }
  return ZI0(x, y);
}; }
{ const AT0 = attack; attack = function (a, d) {
  const r = AT0(a, d);
  if (S && !S.over && nsbKd(mapId()) === 'cu' && (a === P || d === P)) {
    const F = nsbLayout('cu', nsbFl()), e = a === P ? d : a, p = F.kegs.find(q => OB[K(...q.k)] === O.NSB_KEG && (mdist({ x: q.k[0], y: q.k[1] }, e) <= 1 || mdist({ x: q.k[0], y: q.k[1] }, P) <= 1));
    const f = nsbF('spark'); if (p && (f !== undefined ? f : rnd() < 0.12)) nsbBoom(p.k[0], p.k[1], '刀子一碰，迸出一串火星，落進了桶縫——');
  }
  return r;
}; }
Object.assign(ODEF[O.NSB_KEG], {
  use(x, y) { UI.choice('火藥桶', '箍鐵的木桶，桶身畫了一個紅圈：私銅販子拿來防人、也拿來炸新的岔道。\n點著它的引線躲開，等追你的東西靠過來。', [['點著引線（約六分鐘後炸）', () => { const p = DIRS.map(([dx, dy]) => [x + dx, y + dy]).find(([a, b]) => passable(a, b) && !OB[K(a, b)]); nsbFuse(p ? p[0] : x, p ? p[1] : y, 3); log('你點著了引線，嘶嘶冒著火星。快走開！', 'sys'); UI.refresh(); }], ['別碰']]); },
  hint() { return { how: '撞上去', act: '點引線', t: '', st: '踩到連著的絆線、火星都會炸', off: false }; }
});
Object.assign(ODEF[O.NSB_WIRE], { hint() { return { how: '撞上去', act: '拆絆線', t: '', st: '連著火藥桶', off: false }; } });
Object.assign(ODEF[O.NSB_FUSE], { hint() { return { how: '', act: '引線', t: '', st: '快炸了', off: true }; } });
// 暗門
Object.assign(ODEF[O.NSB_MARK], {
  use(x, y, k) {
    const st = nsbDS('cu'), f = nsbFl(), F = nsbLayout('cu', f), i = F.marks.findIndex(m => K(...m.m) === k);
    if (!st.know) return UI.info('牆上的記號', '赤土牆上用白粉筆畫著一個圈、三道斜槓。牆角的土被踩得很實。\n（看不懂。夜市裡有人認得這種記號——賣銅件的那個；或者逼問一個販子。）');
    passTime(4, { safe: 1 }); OB[k] = 0; (st.open[f] || (st.open[f] = [])).push(i); log('一個圈、三道槓：往右推。你照著一推，那面土牆是木板糊的，吱呀一聲轉開——後面是一條近路。', 'good'); UI.refresh();
  },
  hint() { return { how: '撞上去', act: S.nsb && S.nsb.cu && S.nsb.cu.know ? '推暗門' : '看記號', t: '', st: '', off: false }; }
});
KILL_HOOKS.push((e) => {
  if (e.k !== 'mon' || nsbKd(mapId()) !== 'cu') return; const st = nsbDS('cu');
  // 販子倒下不一定招：照威嚇的成功率（hand.js threatP）擲一次；不招的話袖口的粉筆灰指到夜市賣銅件的那裡
  if (e.mon === 'zn_smug' && !st.know) {
    if (rnd() < threatP()) { st.know = 1; log('販子倒在地上，喘著求饒：「牆上畫圈的地方……一個圈、三道槓，往右推……別殺我。」你記住了暗門的認法。', 'good'); }
    else if (!st.chalk) { st.chalk = 1; log('販子咬緊了牙，一個字都不吐。他袖口沾著白粉筆灰——夜市賣銅件的那個攤上，也擺著一盒這種粉筆。', 'sys'); }
    else log('販子把臉埋進土裡，不吭聲。', 'sys');
  }
  if (e.mon === 'nsb_rat') { st.cleared = (st.cleared || 0) + 1; log('銅老鼠倒下了。賬匣子摔開，銅錢撒了一地。通城裡的兩道梯子，頂上的蓋子從此推得開了。', 'good'); for (const p of nsbLayout('cu', 1).ladders) if (mapId() === 'nsbcu1') OVAR[K(...p.at)] = 1; loreAdd('c_nsb_cu', '清了私銅地道'); }
});
KILL_HOOKS.push((e) => { if (e.k === 'mon' && e.boss && nsbKd(e.clear)) fameSrc('boss_m'); });
KILL_HOOKS.push((e) => { if (e.k === 'mon' && (e.mon === 'nsb_turtle' || e.mon === 'nsb_turtle_t') && e.boss) { log('旋龜王翻倒在積水裡，殼上的漩渦紋一圈圈暗了下去。', 'good'); loreAdd('c_nsb_wb', '打倒旋龜王'); } });
// 通城裡的梯子；城裡的出口
Object.assign(ODEF[O.NSB_LADDER], {
  use(x, y, k) {
    const L = nsbLayout('cu', 1).ladders.find(p => K(...p.at) === k); if (!L) return; const ex = NSB_CU_EXITS[L.i];
    if (!nsbDS('cu').cleared) return UI.info('往上的梯子', `梯子頂上壓著一塊鐵蓋，從外面閂死了。聽得見上面的人聲——是${ex.n}。\n（打倒銅老鼠，他的人才會把這些出口打開。）`);
    UI.choice('往上的梯子', `爬上去是${ex.n}。`, [['爬上去', () => { passTime(4, { safe: 1 }); nsbOut('cu', ex); }], ['留下']]);
  },
  hint() { return { how: '撞上去', act: '爬上去', t: '', st: S.nsb && S.nsb.cu && S.nsb.cu.cleared ? '通城裡' : '頂上閂著', off: false }; }
});
function nsbCuSide(i) {
  const ex = NSB_CU_EXITS[i];
  if (!nsbDS('cu').cleared) return UI.info(ex.n, i ? '一塊生鏽的鐵格蓋，底下黑黑的，透上來一股硝的味道。蓋子從底下閂著。' : '一口乾了的井，井口的石頭磨得發亮，像常有人上下。繩子收在底下，夠不著。');
  UI.choice(ex.n, '底下是私銅地道的上層。銅老鼠倒了之後，這裡成了一條近路。', [['下去', () => { const L = nsbLayout('cu', 1).ladders.find(p => p.i === i); nsbEnter('cu', L ? L.at : null); }], ['算了']]);
}
Object.assign(ODEF[O.NSB_WELL], { use() { nsbCuSide(0); }, hint() { return { how: '撞上去', act: '看井', t: '', st: S.nsb && S.nsb.cu && S.nsb.cu.cleared ? '通私銅地道' : '', off: false }; } });
Object.assign(ODEF[O.NSB_GRATE], { use() { nsbCuSide(1); }, hint() { return { how: '撞上去', act: '看鐵格', t: '', st: S.nsb && S.nsb.cu && S.nsb.cu.cleared ? '通私銅地道' : '', off: false }; } });
// 入口：攤後的木板、擱淺的沉船
Object.assign(ODEF[O.NSB_HATCH], {
  use() { UI.choice('攤後的木板', '雜貨攤後面一塊油布蓋著的木板，縫裡透上一股涼氣和硝的味道。\n夜裡有人從這裡進進出出，抱著沉甸甸的箱子。\n——下面是私銅販子的地道。裡頭有絆線和火藥桶，打鬥時小心火星。', [...xsIn('掀開木板下去', () => nsbEnter('cu')), ['算了']]); },
  hint() { return { how: '撞上去', act: '掀木板', t: '', st: '私銅地道', off: false }; }
});
Object.assign(ODEF[O.NSB_WRECK], {
  use() {
    if (!nsbWbOpen()) return UI.info('擱淺的沉船', '潮水漫著，破口泡在水裡，進不去。\n退潮（每天 00–06、12–18 點）才走得進去。');
    UI.choice('沉船灣', '兩三條沉船疊在一起擱在灘外，船肚破了個大口。\n退潮才進得去；潮一回來（06、18 點起），離出口遠的艙先淹。來不及出來會被沖回灘上，撿的東西丟一半。', [...xsIn('鑽進破口', () => nsbEnter('wb')), ['算了']]);
  },
  hint() { return { how: '撞上去', act: '進沉船', t: '', st: nsbWbOpen() ? '退潮，進得去' : '潮漫著', off: !nsbWbOpen() }; }
});
Object.assign(ODEF[O.NSB_TIDEP], {
  use() { const L = nsbTideL(), h = Math.floor(S.t / 60) % 12; UI.info('潮牌', `木樁上一塊刻度板。浮標的指針停在「${L >= 1 ? '滿' : L > 0 ? '漲' : '退'}」。\n${L > 0 ? '潮在漲，沉船進不去。' : `還有約 ${Math.max(0, (6 - h) * 60 - S.t % 60)} 分起潮。`}\n退潮 00–06、12–18 點；漲 06–08、18–20 點。`); },
  hint() { return { how: '撞上去', act: '看潮', t: '', st: '', off: false }; }
});

/* ---------- 外景：招搖南灘的沉船、鎮南城的木板／枯井／鐵格 ---------- */
{ const B0 = MAPS.zhaoyao.build; MAPS.zhaoyao.build = function () {
  B0();
  OB[K(...NSB_WB_AT)] = O.NSB_WRECK; OB[K(NSB_WB_AT[0] + 1, NSB_WB_AT[1])] = O.WIDE; OB[K(49, 71)] = O.NSB_TIDEP;
  for (const [x, y, v] of [[51, 75, 0], [58, 74, 1], [43, 76, 1]]) { OB[K(x, y)] = O.NSB_MAST; OVAR[K(x, y)] = v; }
  const s = K(44, 71); OB[s] = O.SIGN; SIGNS[s] = '「沉船灣」\n灘外擱著幾條沉船。退潮才進得去，潮一回來就淹。\n—— 船行何老大：「沉了的貨誰撈到算誰的，命自己顧。」';
}; }
{ const B0 = MAPS.zhennan.build; MAPS.zhennan.build = function () {
  B0();
  OB[K(...NSB_CU_HATCH)] = O.NSB_HATCH; OVAR[K(...NSB_CU_HATCH)] = 0;
  for (const [i, ex] of NSB_CU_EXITS.entries()) { const k = K(...ex.at); OB[k] = i ? O.NSB_GRATE : O.NSB_WELL; OVAR[k] = 0; }
}; }
WK_SYNC.push(() => {
  if (mapId() === 'zhaoyao') { const k = K(...NSB_WB_AT); if (OB[k] === O.NSB_WRECK) OVAR[k] = nsbWbOpen() ? 0 : 1; const t = K(49, 71); if (OB[t] === O.NSB_TIDEP) { const L = nsbTideL(); OVAR[t] = L >= 1 ? 2 : L > 0 ? 1 : 0; } }
  if (mapId() === 'zhennan') { const c = !!(S.nsb && S.nsb.cu && S.nsb.cu.cleared); for (const ex of NSB_CU_EXITS) { const k = K(...ex.at); if (OB[k] === O.NSB_WELL || OB[k] === O.NSB_GRATE) OVAR[k] = c ? 1 : 0; } const h = K(...NSB_CU_HATCH); if (OB[h] === O.NSB_HATCH) OVAR[h] = znMkt() ? 1 : 0; }
});

/* ---------- 委託與收尾：何老大（沉船灣）、將軍（私銅地道）；交私銅、方子、賬冊、海圖 ---------- */
const NSB_Q = {
  wb: { giver: 'zy_shipman', enemy: 'nsb_turtle', title: '沉船灣的貨', where: '招搖南灘外・沉船灣（退潮才進得去）', reward: 60 },
  cu: { giver: 'zn_general', enemy: 'nsb_rat', title: '清私銅地道', where: '鎮南城夜市雜貨攤後的木板底下', reward: 70 }
};
const nsbQ = (kd) => S.quests.find(q => q.id === 'nsbq_' + kd && q.status !== 'claimed');
function nsbQTake(kd) {
  const Q = NSB_Q[kd]; if (nsbQ(kd)) return;
  S.quests.push({ id: 'nsbq_' + kd, town: 'zhennan', giver: Q.giver, kind: 'clear', enemy: Q.enemy, dun: NSB_D[kd].pre, need: 1, prog: 0, fixed: false, status: 'active', taken: day(), reward: Q.reward, fm: 1, title: Q.title, where: Q.where, g: '窟' });
  log(`接下委託：${Q.title}。`, 'sys'); UI.refresh();
}
function nsbQClaim(kd) {
  const q = nsbQ(kd); if (!q || q.status !== 'done') return '';
  q.status = 'claimed'; P.gold += q.reward; S.stats.bounties = (S.stats.bounties || 0) + 1; gainProf('yi', 4); nsbS().q[kd] = (nsbS().q[kd] || 0) + 1;
  if (kd === 'wb') { facRep('star', 1, '撈回沉船的貨'); log(`何老大數了 ${q.reward} 兩給你。`, 'good'); return '「旋龜王都讓你翻了？那條船的貨，總算有人撈。海圖殘片拿來給我看，拼得起來有你的好處。」'; }
  facRep('zhuque', 4, '清了私銅地道'); log(`將軍給了你 ${q.reward} 兩。`, 'good'); return '「地道裡清乾淨了？銅老鼠背後還有人。賬冊找到了，送來給我。」';
}
const nsbQLine = (kd) => { const q = nsbQ(kd); return !q ? '' : q.status === 'done' ? 'done' : 'on'; };
Object.assign(HB, { nsb_qwb: ['ui_quest', '沉船灣'], nsb_qcu: ['ui_quest', '私銅地道'], nsb_chart: ['nsb_chart', '海圖'], nsb_cbox: ['nsb_cbox', '交私銅'], nsb_recipe: ['nsb_recipe', '交方子'],
  nsb_ledg: ['nsb_ledger', '交賬冊'], nsb_black: ['nsb_ledger', '拿賬冊說話'], nsb_mark: ['ui_rumor', '問記號'] });
WK_TALK.push((e) => {
  const d = e.def, o = []; if (!S.nsb && !/^(zy_shipman|zn_general|zn_shiling|zn_huoqi|zn_tong|zn_v_tong)$/.test(d)) return o;
  const s = nsbS();
  if (d === 'zy_shipman') {
    const L = nsbQLine('wb'); o.push({ act: 'nsb_qwb', label: L === 'done' ? '回報：沉船灣' : '沉船灣的貨', extra: L === 'done' ? `${NSB_Q.wb.reward} 兩` : L ? '打倒船主艙的旋龜王' : `退潮進沉船・${NSB_Q.wb.reward} 兩` });
    const n = countItem('nsb_chart'); o.push({ act: 'nsb_chart', label: '拼海圖', extra: n >= 4 ? '四片換船主的羅盤' : `海圖殘片 ${n}／4`, dis: n < 4 });
  }
  if (d === 'zn_general') {
    const L = nsbQLine('cu'); o.push({ act: 'nsb_qcu', label: L === 'done' ? '回報：私銅地道' : '清私銅地道', extra: L === 'done' ? `${NSB_Q.cu.reward} 兩・朱雀 +4` : L ? '打倒銅老鼠' : `夜市木板底下・${NSB_Q.cu.reward} 兩` });
    if (countItem('nsb_ledger')) o.push({ act: 'nsb_ledg', label: '交出賬冊', extra: '朱雀 +5・器行要被查' });
  }
  if (d === 'zn_shiling' && countItem('nsb_cbox')) o.push({ act: 'nsb_cbox', label: '交私銅', extra: `${countItem('nsb_cbox')} 箱・一箱 5 兩、朱雀 +1` });
  if (d === 'zn_huoqi' && countItem('nsb_recipe')) o.push({ act: 'nsb_recipe', label: '交火藥方子', extra: countItem('nsb_recipe') >= 3 ? '三頁換三個火藥罐' : `殘頁 ${countItem('nsb_recipe')}／3`, dis: countItem('nsb_recipe') < 3 });
  if (d === 'zn_tong' && countItem('nsb_ledger')) o.push({ act: 'nsb_black', label: '拿賬冊說話', extra: '他給錢封口・以後對你便宜', cls: 'crime' });
  if (d === 'zn_v_tong') { const k = nsbDS('cu').know; o.push({ act: 'nsb_mark', label: '問牆上的記號', extra: k ? '已經認得' : '15 兩・地道裡的暗門', dis: k || P.gold < 15 || !znMkt() }); }
  return o;
});
Object.assign(WK_ON, {
  nsb_qwb() { const L = nsbQLine('wb'); if (L === 'done') { this.line = nsbQClaim('wb'); return; } if (L) { this.line = '「船主艙在最裡頭、最底下。退潮進，漲潮前出來，別貪。」'; return; } nsbQTake('wb'); this.line = '「南灘外那幾條沉船，有一條是我的老主顧，貨全在底艙。旋龜王占了船主艙。退潮了進去，打倒牠，我給你六十兩。」'; },
  nsb_qcu() { const L = nsbQLine('cu'); if (L === 'done') { this.line = nsbQClaim('cu'); return; } if (L) { this.line = '「夜市雜貨攤後頭那塊木板。銅老鼠在最底下的銅窖。」'; return; } nsbQTake('cu'); this.line = '「城底下有人挖了地道運私銅。夜市雜貨攤後面那塊木板就是口子。頭子叫銅老鼠，抓不到活的，打倒也行。」'; },
  nsb_chart() { if (countItem('nsb_chart') < 4) return; takeItems('nsb_chart', 4); addItem('nsb_compass', 1); nsbS().charts++; loreAdd('c_nsb_chart', '拼起海圖'); this.line = '「拼起來了！紅點是那條船船主藏東西的礁石。」他第二天就划船去撈，回來把一面羅盤塞給你：「這是你的份。」'; UI.refresh(); },
  nsb_cbox() { const n = countItem('nsb_cbox'); if (!n) return; takeItems('nsb_cbox', n); P.gold += n * 5; facRep('zhuque', n, '交出私銅'); this.line = `「${n} 箱，記下了。」市令叫兩個巡街兵把箱子抬去巡城司，數了 ${n * 5} 兩給你。`; UI.refresh(); },
  nsb_recipe() { if (countItem('nsb_recipe') < 3) return; takeItems('nsb_recipe', 3); addItem('zn_bomb', 3); facRep('zhuque', 2, '交出火藥方子'); this.line = '「硝放這麼多？難怪他們的桶一碰就炸。」火器監把方子收進懷裡，給了你三個火藥罐。'; UI.refresh(); },
  nsb_ledg() { if (!countItem('nsb_ledger')) return; takeItems('nsb_ledger', 1); const c = nsbDS('cu'); c.led = 'gen'; c.tongEnd = day() + 7; facRep('zhuque', 5, '交出私銅賬冊'); P.gold += 50; loreAdd('c_nsb_ledger', '交給將軍');
    this.line = '將軍一頁頁翻到最後，臉沉了下來：「赤銅器行。」她叫來巡城司：「封了，查七天。」又塞給你 50 兩。'; UI.refresh(); },
  nsb_black(e) { if (!countItem('nsb_ledger')) return; takeItems('nsb_ledger', 1); const c = nsbDS('cu'); c.led = 'black'; P.gold += 100; lawDeed('extort', true, e); loreAdd('c_nsb_ledger', '拿去勒索');
    this.line = '器行老闆的臉白了。他把門關上，數了一百兩塞進你手裡，又把賬冊丟進爐子：「以後來，你買什麼都打八折。這事爛在肚子裡。」'; log('你把賬冊賣給了器行老闆。', 'crime'); UI.refresh(); },
  nsb_mark() { const c = nsbDS('cu'); if (c.know || P.gold < 15) return; P.gold -= 15; c.know = 1; this.line = '他左右看了看，壓低聲音：「牆上一個圈、三道槓，就是往右推的門。圈裡點一點的，是有桶。別說是我講的。」'; UI.refresh(); }
});
// 器行：交了賬冊被封七天；勒索過的對你八折
{ const C0 = canTrade; canTrade = function (e) { const c = S.nsb && S.nsb.cu; if (shopOf(e) === 'zn_s_tong' && c && c.led === 'gen' && day() < c.tongEnd) return '「巡城司封了，查賬。過幾天再來。」'; return C0(e); }; }
PRICE_MULTS.push((e) => (e && shopOf(e) === 'zn_s_tong' && S.nsb && S.nsb.cu && S.nsb.cu.led === 'black' ? 0.8 : 1));
Object.assign(SHL_LORE.CODEX, {
  c_nsb_wb: { cat: '地理', title: '沉船灣', text: '招搖南灘外疊著幾條沉船，退潮露出船肚，漲潮整個泡進海裡。旋龜王把最底下的船主艙當成了窩。' },
  c_nsb_cu: { cat: '地理', title: '私銅地道', text: '鎮南城底下私銅販子挖的地道，木撐一根接一根，牆上的粉筆記號是暗門。出口通到夜市、西門外的枯井、貧民區的後巷。' },
  c_nsb_chart: { cat: '人物', title: '船主的海圖', text: '沉船的船主把海圖撕成幾片分藏，怕手下人搶他的寶。拼起來，紅點落在招搖外海一塊沒名字的礁石上。' },
  c_nsb_ledger: { cat: '人物', title: '銅老鼠的賬', text: '私銅的賬，一筆筆寫著幾箱、哪天、賣給誰。收貨最多的，是城裡最大的赤銅器行。' }
});
