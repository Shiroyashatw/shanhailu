'use strict';
/* V2-UB 南山北半的兩座地城（畫在 art_nsa.js）。
 * 一、塗山狐塚（青丘西南林子深處；圖 nsatz1–3）：照 dun_tomb.js 用 dun_gen 生成（中型 9×5、三層、七天換一輪）。主題是「幻」：
 *   房裡的寶箱、紙門、敵人有一部分是幻的——幻箱一摸就散（可能什麼都沒有，也可能被狐火燙一下）、幻門推開是一條繞回原房的假走廊、
 *   狐影身邊總跟著一個幻身（打到幻身它就散）。身上帶灌灌羽（青丘現成的「佩之不惑」），或這一天在塚門的石狐前上過供（桂酒或棪木果），
 *   幻的東西邊上會發顫，看得出來。怪：狐影、守塚石狐（不動，貼身才活）；首領九尾塚主（八個幻身＋真身，散掉三個幻身換一次位、放一次狐火）。
 *   主室有供台：帶齊供品（桂酒、兩顆棪木果、一塊水玉）可以不打，請塚主安靜下來。
 *   委託：守石的老嫗「請塚主安靜下來」（打贏或上供，兩種結局；q.site＝'nsatz'，自己判完成）。
 * 二、熔道（炎州赤銅礦場的礦道口往下；圖 nsald，手繪一層）：岩漿每 40 分鐘漲一次（24 分退、8 分預兆：低處發亮、轟一聲、8 分漲），
 *   漲的時候低處的通道進不去、站在裡面每步燙一下；熱（S.yzu.heat，跟炎州共用）一直往上，喝水、站到風口會降；
 *   東邊的岩漿溝永遠是熔的，只能把舊礦車沿軌道推進去當橋。怪：火蜥、熔渣人（打碎了濺火）、灰蝠；首領禍斗（礦裡養大的黑犬，噴火）。
 *   獎：赤銅精、火浣手套（熔道與地火的燙減半）、地火種（交給司火換炎祝部聲望）。委託：礦工頭（q.site＝'nsald'）。
 * 狀態 S.nsa.tz = { s 種子, c 輪次, op {層: [開過的門]}, fk {層: [散掉的幻箱]}, ph 塚主散掉幾個幻身, bless 上供的日子, calm 上供平息的輪次, kill 打倒的輪次 }；
 *   S.nsa.ld = { c 輪次, br [成了橋的格], kill 打倒的輪次, warn 上一次預兆的時刻 }；S.nsa.q { tz, ld } 委託給過沒（存委託的 id）。
 * 測試鉤：window.NSA_FORCE = { ill: true/false 幻箱散了燙不燙, tide: 0|1|2 岩漿 }。 */
const NSA = { tzReset: 7, ldReset: 7, tide: [24, 32, 40], burn: 5, heat: { base: 14, lava: 18, vent: -40 }, tzFire: [6, 10], offer: { qq2_wine: 1, qq2_fruit: 2, qq2_jade: 1 } };
const nsaF = (k) => (window.NSA_FORCE || {})[k];
function nsaS() {
  if (!S.nsa) S.nsa = {};
  const s = S.nsa, d = { tz: null, ld: null, q: {}, fx: {}, zh: {}, sr: {}, ms: {}, ev: {}, ro: {} };
  for (const k in d) if (s[k] === undefined) s[k] = d[k];
  if (!s.tz) s.tz = { s: (rnd() * 1e9) | 0, c: -1, op: {}, fk: {}, ph: 0, bless: -1, calm: -1, kill: -1 };
  if (!s.ld) s.ld = { c: -1, br: [], kill: -1, warn: -1 };
  return s;
}
const nsaHere = (p) => typeof S !== 'undefined' && S && typeof mapId === 'function' && mapId().startsWith(p);
const nsaCyc = (n) => Math.floor((S.t - 360) / 1440 / n);

/* ---------- 物品 ---------- */
Object.assign(SHL_DATA.ITEMS, {
  nsa_fur: { name: '狐裘料', g: '裘', reg: 'qq', wt: 1, stack: 5, type: 'mat', desc: '塚裡幾百年的狐毛，雪白，摸上去是溫的。做衣裳的好料。' },
  nsa_pearl: { name: '幻珠', g: '珠', reg: 'qq', wt: 0, stack: 5, type: 'tool', desc: '塚主尾尖上的一顆白珠。捏碎了，身邊多一個你的幻影：這一回合敵人都打向它。' },
  nsa_cujing: { name: '赤銅精', g: '精', reg: 'yzu', wt: 1, stack: 10, type: 'valuable', desc: '熔道深處岩漿烤了幾百年的赤銅，紅得透亮。赤銅坊見了眼睛發直。' },
  nsa_dihuo: { name: '地火種', g: '火', reg: 'yzu', wt: 1, stack: 5, type: 'mat', desc: '禍斗窩裡一塊不熄的炭，捧在手裡也不燙。炎祝部的司火一直想要。' }
});
SHL_DATA.BASES.nsa_glove = { name: '火浣手套', slot: 'gloves', g: '手', ic: 'nsa_glove', ac: 'light', wt: 1, armor: 2, val: 70, plain: true, reg: 'yzu', desc: '禍斗皮裡襯火浣布。戴著，熔道的岩漿、炎州的地火燙不太到你（減半）。' };
Object.assign(ITEMS, {
  nsa_fur: { n: '狐裘料', t: 'material', v: 40, w: 1, ic: 'nsa_fur', desc: SHL_DATA.ITEMS.nsa_fur.desc },
  nsa_pearl: { n: '幻珠', t: 'tool', v: 30, w: 0, ic: 'nsa_pearl', desc: SHL_DATA.ITEMS.nsa_pearl.desc },
  nsa_cujing: { n: '赤銅精', t: 'valuable', v: 60, w: 1, ic: 'nsa_cujing', desc: SHL_DATA.ITEMS.nsa_cujing.desc },
  nsa_dihuo: { n: '地火種', t: 'material', v: 20, w: 1, ic: 'nsa_dihuo', desc: SHL_DATA.ITEMS.nsa_dihuo.desc },
  nsa_glove: { n: '火浣手套', t: 'gear', v: 70, w: 1, ic: 'nsa_glove', slot: 'gloves', armor: 2, ac: 'light', desc: SHL_DATA.BASES.nsa_glove.desc }
});
// 幻珠：捏碎了這一回合（兩分鐘）敵人都打向幻影
{ const U0 = useItem; useItem = function (idx) {
  const it = P.inv[idx];
  if (it && it.id === 'nsa_pearl') { removeItem(idx, 1); P.nsaDecoy = S.t + 2; log('你捏碎幻珠，白霧一散，身邊站著另一個你。', 'good'); UI.float(P.x, P.y, '幻影', '#e8f0ff'); UI.refresh(); return; }
  return U0(idx);
}; }
{ const FA0 = foeAct; foeAct = function (e) {
  if (P.nsaDecoy && P.nsaDecoy >= S.t && !P._away && mdist(e, P) === 1 && !['guard', 'charge', 'chant'].includes(foeIntent(e))) {
    nextIntent(e); e.charged = 0; log(`${eName(e)}撲向你的幻影，撲了個空。`, 'good'); UI.float(P.x, P.y, '撲空', '#e8f0ff'); return true;
  }
  return FA0(e);
}; }

/* ---------- 敵人 ---------- */
Object.assign(SHL_DATA.ENEMIES, {
  nsa_foxsh: { name: '狐影', g: '狐', lv: 28, hp: 30, dmg: [4, 8], spd: 14, armor: 0, beast: true, pat: ['atk', 'bleed', 'atk', 'guard'], skin: [0, 0], meat: [0, 0], verbs: { bleed: '咬' } },
  nsa_foxill: { name: '狐影', g: '狐', lv: 28, hp: 1, dmg: [1, 2], spd: 14, armor: 0, beast: true, pat: ['atk', 'atk', 'guard'], skin: [0, 0], meat: [0, 0], nsaIll: 1 },
  nsa_sfox: { name: '守塚石狐', g: '石', lv: 30, hp: 44, dmg: [6, 10], heavy: [12, 16], spd: 7, armor: 4, pat: ['charge', 'atk', 'atk', 'guard'], verbs: { heavy: '石爪拍下' }, nsaStone: 1 },
  nsa_tzlord: { name: '九尾塚主', g: '尾', lv: 40, hp: 120, dmg: [7, 12], heavy: [14, 20], spd: 12, armor: 2, beast: true, boss: true, pat: ['atk', 'bleed', 'charge', 'atk', 'guard'], skin: [0, 0], meat: [0, 0], verbs: { heavy: '九尾一齊掃過來', bleed: '咬' } },
  nsa_tzill: { name: '九尾塚主', g: '尾', lv: 40, hp: 1, dmg: [1, 3], spd: 12, armor: 0, beast: true, pat: ['atk', 'guard', 'atk'], skin: [0, 0], meat: [0, 0], nsaIll: 1 },
  nsa_lizard: { name: '火蜥', g: '蜥', lv: 26, hp: 30, dmg: [4, 8], spd: 12, armor: 2, beast: true, pat: ['atk', 'bleed', 'atk'], skin: [0, 0], meat: [0, 0], verbs: { bleed: '燙咬' } },
  nsa_slag: { name: '熔渣人', g: '渣', lv: 30, hp: 44, dmg: [6, 10], heavy: [12, 16], spd: 6, armor: 4, pat: ['atk', 'charge', 'atk'], verbs: { heavy: '燒紅的拳頭砸下' }, drop: ['yzu_ore', 1] },
  nsa_bat: { name: '灰蝠', g: '蝠', lv: 18, hp: 16, dmg: [3, 5], spd: 16, armor: 0, beast: true, pat: ['atk', 'atk', 'bleed'], skin: [0, 0], meat: [0, 0] },
  nsa_huodou: { name: '禍斗', g: '斗', lv: 42, hp: 130, dmg: [8, 13], heavy: [16, 22], spd: 11, armor: 3, beast: true, boss: true, pat: ['atk', 'charge', 'bleed', 'guard', 'atk'], skin: [0, 0], meat: [0, 0], verbs: { heavy: '張口噴出一道火', bleed: '咬' } }
});
Object.assign(FOE_SPR, { nsa_foxsh: { nsa: 'foxsh' }, nsa_foxill: { nsa: 'foxsh' }, nsa_sfox: { nsa: 'sfox' }, nsa_tzlord: { nsa: 'tzlord' }, nsa_tzill: { nsa: 'tzlord' },
  nsa_lizard: { nsa: 'lizard' }, nsa_slag: { nsa: 'slag' }, nsa_bat: { nsa: 'bat' }, nsa_huodou: { nsa: 'huodou' } });
Object.assign(THREAT, { nsa_tzlord: ['（九條尾巴在暗處一條一條亮起來）', '「誰吵我睡覺？」'], nsa_huodou: ['（低低的一聲吼，嘴角滴下火星）'], nsa_slag: ['（身上的殼裂開，透出紅光）'] });
Object.assign(SHL_LORE.CODEX, {
  c_nsa_tz: { cat: '地理', title: '塗山狐塚', text: '青丘林子深處的塚，埋的是歷代的狐仙。塚裡的東西一半是真的，一半是狐的念頭。守石的老嫗說：「進去別信眼睛，信腳底下。」' },
  c_nsa_tzlord: { cat: '異獸', title: '九尾塚主', text: '南山經：「青丘之山……有獸焉，其狀如狐而九尾，其音如嬰兒，能食人。」塚主是最老的那一隻，九條尾巴一條一個身子，只有一個是真的。' },
  c_nsa_ld: { cat: '地理', title: '熔道', text: '祝融山腹裡的舊礦道。炎州人說山會呼吸：吸一口，岩漿退下去；吐一口，低處的道全是火。礦工聽見「轟」的一聲就往高處跑。' },
  c_nsa_huodou: { cat: '異獸', title: '禍斗', text: '南方的書上說，厭火國的獸「食火，火出其口」，形似犬而黑。熔道裡那一頭，是礦工丟炭渣餵大的。' }
});

/* ---------- 一、塗山狐塚 ---------- */
const NSA_TZ_FN = ['狐道', '幻廊', '塚主室'];
const NSA_TZ_SZ = SHL_DATA.DUN_SIZE.m;
const NSA_TZ_POOL = { 1: [['nsa_foxsh'], ['nsa_sfox']], 2: [['nsa_foxsh', 'nsa_sfox'], ['nsa_foxsh'], ['nsa_sfox']], 3: [['nsa_sfox', 'nsa_sfox'], ['nsa_foxsh']] };
const NSA_TZ_MOUTH = [9, 44], NSA_TZ_FOX = [11, 44];   // 青丘西南林子裡的塚門、門邊的石狐
const nsaTz = () => nsaS().tz;
const nsaTzF = () => +mapId().slice(5);
// 看得出幻：帶灌灌羽、鑑定熟練夠（qq2See），或今天在塚門的石狐前上過供
const nsaSee = () => qq2See() || (S.nsa && S.nsa.tz && S.nsa.tz.bless === day());
const NSA_TZL = {};
function nsaTzLayout(f) {
  const t = nsaTz(), key = t.s + ':' + t.c + ':' + f; if (NSA_TZL[f] && NSA_TZL[f].key === key) return NSA_TZL[f];
  const t1 = DLOOT[DLOOT.size.m[f - 1]], t2 = DLOOT[DLOOT.cap.m];
  const F = SHL_DUNGEN.gen({ w: NSA_TZ_SZ.grid[0], h: NSA_TZ_SZ.grid[1], open: NSA_TZ_SZ.open, loop: NSA_TZ_SZ.loop, minMain: NSA_TZ_SZ.minMain, pool: NSA_TZ_POOL[f], nMon: 4, minFromUp: DMON.minFromUp,
    boss: f === 3 ? ['nsa_tzlord'] : null, next: false, modeOf,
    content: { chest: 3, elite: 0, event: 1, gather: 0, trap: 1, rest: 0, lockP: 0, upP: DCH.upP, eqP: DCH.eqP, loot: t1.eq, lootUp: t2.eq,
      silver: t1.silver, mats: [['qq2_jade_raw', 1], ['qq2_leaf', 3], ['qq2_feather', 1]], rare: [], rareUp: [], events: xsEvs('nan', f, t.s + t.c), traps: [XS_TRAP.nan], gatherList: [], fixed: [] } },
  (i) => h2(i, f * 7919 + t.c, t.s + 61));
  F.key = key; F.t1 = t1; F.t2 = t2;
  // 幻箱：每個箱子照雜湊四成是幻的；紙門：真的擺在通道上，幻的擺在往實心格的死路口（推開是假走廊）
  const hs = (a, b, s) => h2(a, b, t.s + f * 131 + s);
  F.fake = F.rooms.filter(r => r.k === 'chest' && hs(r.x, r.y, 1) < .4).map(r => chestK(r));
  F.doors = []; F.stubs = [];
  const N = F.w * F.h, cellAt = (cx, cy) => (cx < 0 || cy < 0 || cx >= F.w || cy >= F.h ? '0' : F.cell[cy * F.w + cx]);
  for (let c = 0; c < N; c++) {
    const cx = c % F.w, cy = (c / F.w) | 0, bx = DOX + cx * DCW, by = DOY + cy * DCH_;
    if (F.cell[c] !== '0' && (F.link[c] & 1) && hs(cx, cy, 2) < .3) F.doors.push(K(bx + 8, by + 3));
    if (F.cell[c] !== '0' && (F.link[c] & 2) && hs(cx, cy, 3) < .3) F.doors.push(K(bx + 4, by + 7));
    if (F.cell[c] === '2' && F.stubs.length < 3) for (const [dx, dy, a, b] of [[1, 0, [bx + 7, by + 3], [bx + 8, by + 3]], [0, 1, [bx + 4, by + 6], [bx + 4, by + 7]], [-1, 0, [bx + 1, by + 3], [bx, by + 3]], [0, -1, [bx + 4, by + 1], [bx + 4, by]]]) {
      if (cellAt(cx + dx, cy + dy) !== '0' || hs(cx * 4 + dx + 2, cy * 4 + dy + 2, 4) > .22 || F.stubs.length >= 3) continue;
      F.stubs.push({ dig: a, door: b, back: [cx, cy] }); break;
    }
  }
  return (NSA_TZL[f] = F);
}
function nsaTzBuild(f) {
  const t = nsaTz(), F = nsaTzLayout(f), N = MW * MH, hs = (x, y, s) => h2(x, y, t.s + f * 37 + s);
  GR = new Uint16Array(N).fill(G.NSA_TZC); OB = new Uint16Array(N).fill(O.NSA_TZW); ZN = new Int16Array(N).fill(-1); BIN = new Int16Array(N).fill(-1); ROAD = new Uint8Array(N);
  LIGHTS.length = 0;
  const dig = (x, y, room) => { const k = K(x, y); if (OB[k] === 0 && GR[k] === G.NSA_TZF) return; OB[k] = 0; GR[k] = room ? G.NSA_TZF : G.NSA_TZC; };
  for (let c = 0; c < F.w * F.h; c++) {
    const bx = DOX + (c % F.w) * DCW, by = DOY + ((c / F.w) | 0) * DCH_;
    if (F.cell[c] === '2') for (let y = 1; y <= 5; y++) for (let x = 1; x <= 6; x++) { if ((x === 1 || x === 6) && (y === 1 || y === 5) && hs(bx + x, by + y, 2) < .5) continue; dig(bx + x, by + y, 1); }
    if (F.cell[c] !== '0') dig(bx + 4, by + 3, 0);
    if (F.link[c] & 1) for (let x = 4; x <= DCW + 4; x++) dig(bx + x, by + 3, 0);
    if (F.link[c] & 2) for (let y = 3; y <= DCH_ + 3; y++) dig(bx + 4, by + y, 0);
  }
  for (const s of F.stubs) { dig(...s.dig, 0); dig(...s.door, 0); }
  // 擺設：房裡靠牆的朱紅柱、白紙燈、倒了的石狐
  for (let c = 0; c < F.w * F.h; c++) {
    if (F.cell[c] !== '2') continue; const bx = DOX + (c % F.w) * DCW, by = DOY + ((c / F.w) | 0) * DCH_;
    for (const [x, y] of [[1, 1], [6, 1], [1, 5], [6, 5]]) { const k = K(bx + x, by + y); if (OB[k] === 0 && hs(bx + x, by + y, 5) < .55) OB[k] = O.NSA_TZPIL; }
    for (const [x, y] of [[2, 1], [5, 1]]) { const k = K(bx + x, by + y); if (OB[k] === 0 && hs(bx + x, by + y, 6) < .35) { OB[k] = O.NSA_TZLAMP; LIGHTS.push({ x: bx + x, y: by + y, r: 2, o: O.NSA_TZLAMP }); } }
    { const k = K(bx + 2, by + 5); if (OB[k] === 0 && hs(bx, by, 7) < .3) { OB[k] = O.NSA_SFOXD; OVAR[k] = hs(bx, by, 8) < .5 ? 0 : 1; } }
  }
  const at = (c, o) => { const [x, y] = cellXY(c); OB[K(x, y)] = o; };
  at(F.up, O.DYUP); if (f < 3 && F.down) at(F.down, O.DYDN);
  for (const rm of F.rooms) if (rm.k === 'chest') { const k = chestK(rm); OB[k] = F.fake.includes(k) && !(t.fk[f] || []).includes(k) ? O.NSA_FCHEST : F.fake.includes(k) ? 0 : O.CHEST; }
  const op = t.op[f] || [];
  for (const k of F.doors) if (!op.includes(k) && OB[k] === 0) OB[k] = O.NSA_PDOOR;
  for (const s of F.stubs) OB[K(...s.door)] = O.NSA_FDOOR;
  if (f === 3 && F.boss) { const [bx, by] = cellXY(F.boss); OB[K(bx, by - 2)] = O.NSA_TZALTAR; }
}
// 塚主與八個幻身：真身擺在九個位子裡照雜湊挑一個
function nsaTzInit(f) {
  const F = nsaTzLayout(f), t = nsaTz();
  for (const m of F.mons) {
    const [hx, hy] = cellXY(m.home), route = m.mode === 'patrol' && m.route ? m.route.map(cellXY) : null;
    if (m.boss) {
      if (t.kill === t.c || t.calm === t.c) continue;
      const spots = [[0, 0], [-2, -1], [2, -1], [-2, 1], [2, 1], [0, 2], [-1, -2], [1, -2], [0, -1]].map(([dx, dy]) => [hx + dx, hy + dy]).filter(([x, y]) => passable(x, y));
      const real = Math.floor(h2(t.c, f, t.s + 9) * spots.length);
      spots.forEach(([x, y], i) => { const e = spawnFoe(i === real ? 'nsa_tzlord' : 'nsa_tzill', x, y); Object.assign(e, { dun: 1, grp: m.g, hx: x, hy: y, ri: 1, boss: i === real ? 1 : 0, gold: 0, nsaTz: 1 });
        if (i === real) { const B = DLOOT.boss.mid; e.inv.push(lootEq(B.eq), { id: 'nsa_fur', n: 2 }, { id: 'nsa_pearl', n: 1 }); e.gold = ri(B.silver[0], B.silver[1]); e.deep = 1; } });
      t.ph = 0; continue;
    }
    m.foes.forEach((id, i) => {
      const p = i ? freeNear(hx, hy) : [hx, hy]; if (!p) return;
      const e = spawnFoe(id, p[0], p[1]); Object.assign(e, { dun: 1, grp: m.g, hx: p[0], hy: p[1], ri: 1, gold: 0 });
      if (route) e.route = route;
      if (id === 'nsa_foxsh') { const q = freeNear(p[0], p[1]); if (q) { const s = spawnFoe('nsa_foxill', q[0], q[1]); Object.assign(s, { dun: 1, grp: m.g, hx: q[0], hy: q[1], ri: 1, gold: 0 }); if (route) s.route = route; } }
    });
  }
  for (const rm of F.rooms) {
    if (rm.k !== 'chest' || F.fake.includes(chestK(rm))) continue; const d = rm.d, items = [{ id: 'gold', n: d.silver }];
    if (d.eq) items.push(lootEq(d.top ? F.t2.eq : F.t1.eq)); else if (d.mat) items.push(chestMat(d.mat));
    if (f === 3 || h2(rm.x, rm.y, t.s + f) < .3) items.push({ id: 'nsa_fur', n: 1 });
    S.cont[chestK(rm)] = { items, lock: 0, lock0: 0, z: -1, free: 0, holy: 0, evid: 0 };
  }
}
for (const f of [1, 2, 3]) MAPS['nsatz' + f] = { name: '塗山狐塚・' + NSA_TZ_FN[f - 1], build: () => nsaTzBuild(f), init: () => nsaTzInit(f), key: () => 'nsatz:' + nsaTz().s + ':' + nsaTz().c + ':' + f, ground: (g) => nsaTzGround(g), region: 'nanshan' };

function nsaTzEnter(f) {
  passTime(10, { safe: 1 }); if (S.over || S.arrest) return;
  const t = nsaTz(), c = nsaCyc(NSA.tzReset);
  if (t.c !== c) { t.c = c; t.op = {}; t.fk = {}; t.ph = 0; if (S.maps) for (const g of [1, 2, 3]) delete S.maps['nsatz' + g]; }
  const F = nsaTzLayout(f); gotoMap('nsatz' + f, ...cellXY(F.up));
  log(`你下到了塗山狐塚的${NSA_TZ_FN[f - 1]}。紙燈是白的，柱子是紅的，靜得聽得見自己的心跳。` + (nsaSee() ? '（你看得出哪些東西邊上在發顫。）' : ''), 'sys');
  if (!lightVal()) log('四下漆黑，只看得見身邊兩格。', 'bad');
}
function nsaTzOut() { gotoMap('qingqiu', NSA_TZ_MOUTH[0], NSA_TZ_MOUTH[1] + 1); log('你從塚門鑽了出來。外頭的紅葉被風吹得沙沙響。', 'sys'); save(); UI.refresh(); }
// 紙門、幻門、幻箱
const nsaTzHint = (act, st) => ({ how: '撞上去', act, t: '', st: st || '', off: false });
Object.assign(ODEF[O.NSA_PDOOR], {
  use(x, y, k) { const t = nsaTz(), f = nsaTzF(); (t.op[f] || (t.op[f] = [])).push(k); mapSet(k, 0); passTime(2, {}); log('你推開紙門。門後是一條真的走廊。', 'sys'); },
  hint() { return nsaTzHint('推開紙門', nsaSee() ? '是真的' : '真假難分'); }
});
Object.assign(ODEF[O.NSA_FDOOR], {
  use(x, y, k) {
    const F = nsaTzLayout(nsaTzF()), s = F.stubs.find(q => K(...q.door) === k); if (!s) return;
    passTime(10, { safe: 1 }); const [cx, cy] = cellXY(s.back); P.x = cx; P.y = cy; P._path = null; unstick();
    log('你推開紙門，門後一條長廊，走了好一陣——又回到剛才那間房。紙門還在原處，關得好好的。', 'bad'); UI.float(P.x, P.y, '繞回來了', '#e8f0ff'); UI.refresh();
  },
  hint() { return nsaTzHint('推開紙門', nsaSee() ? '邊上在發顫：是幻的' : '真假難分'); }
});
Object.assign(ODEF[O.NSA_FCHEST], {
  use(x, y, k) {
    const t = nsaTz(), f = nsaTzF(); (t.fk[f] || (t.fk[f] = [])).push(k); mapSet(k, 0);
    const burn = nsaF('ill') !== undefined ? nsaF('ill') : rnd() < .5;
    if (burn) { const d = ri(3, 6); P.hp = Math.max(1, P.hp - d); UI.float(x, y, '-' + d, '#9ad8ff'); log(`你掀開箱蓋，裡頭竄出一團青白的狐火，燙了你一下（−${d}）。箱子化成一陣白煙散了。`, 'bad'); }
    else log('你的手一碰到箱蓋，箱子就化成一陣白煙散了。地上什麼也沒有。', 'bad');
    UI.refresh();
  },
  hint() { return nsaTzHint('開箱', nsaSee() ? '邊上在發顫：是幻的' : ''); }
});
// 塚門、門邊的石狐（上供）、主室的供台
Object.assign(ODEF[O.NSA_TZMOUTH], {
  use() {
    UI.choice('塗山狐塚', '一座朱紅的塚門半埋在紅葉裡，兩盞白紙燈一左一右。門楣上一行小字：\n「入者勿信其目。」\n\n（裡頭的寶箱、門、甚至敵人都有幻的。帶著灌灌羽、或先在門邊的石狐前上供，幻的東西邊上會發顫。）',
      [...xsIn('下去', () => nsaTzEnter(1)), ['不下去']]);
  },
  hint() { return nsaTzHint('進狐塚', nsaSee() ? '看得出幻' : '真假難分'); }
});
Object.assign(ODEF[O.NSA_TZFOX], {
  use() {
    const t = nsaTz(), id = ['qq2_wine', 'qq2_fruit'].find(i => countItem(i));
    if (t.bless === day()) return UI.info('塚門的石狐', '石狐腳邊的供品還在。今天塚裡的幻騙不了你。');
    if (!id) return UI.info('塚門的石狐', '一尊半人高的石狐，脖子上繫著褪色的紅繩，腳邊一只空碗。\n\n（擺一盞桂酒或一顆棪木果上供，今天塚裡幻的東西你看得出來。）');
    takeItems(id, 1); t.bless = day(); log(`你在石狐腳邊擺了一份${ITEMS[id].n}。石狐的眼睛好像眨了一下。`, 'good'); UI.refresh();
  },
  hint() { return nsaTzHint('上供', '今天看得出幻'); }
});
const nsaOfferHave = () => Object.entries(NSA.offer).every(([id, n]) => countItem(id) >= n);
const nsaOfferTxt = () => Object.entries(NSA.offer).map(([id, n]) => `${ITEMS[id].n}${n > 1 ? '×' + n : ''}（${Math.min(countItem(id), n)}／${n}）`).join('、');
Object.assign(ODEF[O.NSA_TZALTAR], {
  use() {
    const t = nsaTz(), lord = S.ents.find(e => e.mon === 'nsa_tzlord' && !e.dead);
    if (!lord) return UI.info('塚主的供台', t.calm === t.c ? '供品還擺在台上，塚裡很靜。' : '一張朱漆的矮台，台上一只空碗、一盞冷了的燈。');
    if (!nsaOfferHave()) return UI.info('塚主的供台', `一張朱漆的矮台。台後九條尾巴的影子在牆上晃。\n\n（擺齊供品，可以不打，請塚主安靜下來：${nsaOfferTxt()}。）`);
    UI.choice('塚主的供台', '你把供品一樣一樣擺上台。九條尾巴的影子停了下來，暗處有個聲音：「……多少年沒人記得給我上供了。」', [['請牠安靜下來', nsaTzCalm], ['還是打吧']]);
  },
  hint() { return nsaTzHint('上供', nsaOfferHave() ? '供品齊了' : '供品不齊'); }
});
function nsaTzCalm() {
  const t = nsaTz(); for (const [id, n] of Object.entries(NSA.offer)) takeItems(id, n);
  for (let i = S.ents.length - 1; i >= 0; i--) { const e = S.ents[i]; if (e.nsaTz) S.ents.splice(i, 1); }
  t.calm = t.c; addItem('nsa_pearl', 1); addItem('qq2_feather', 1); loreAdd('c_nsa_tzlord', '上供');
  log('燈一盞一盞暗下去，塚主化成一陣暖風，從你身邊過去了。台上多了一顆白珠、一根灌灌羽。', 'good');
  nsaQuestDone('tz', 'calm'); UI.refresh();
}
// 階段：散掉三個幻身換一次位，放一次狐火
function nsaTzPhase() {
  const t = nsaTz(); t.ph = (t.ph || 0) + 1; if (t.ph % 3) return;
  const lord = S.ents.find(e => e.mon === 'nsa_tzlord' && !e.dead), ills = S.ents.filter(e => e.mon === 'nsa_tzill' && !e.dead);
  if (!lord) return;
  if (ills.length) { const o = pick(ills); [lord.x, lord.y, o.x, o.y] = [o.x, o.y, lord.x, lord.y]; }
  const d = ri(NSA.tzFire[0], NSA.tzFire[1]); P.hp = Math.max(1, P.hp - d);
  log(`剩下的尾巴一齊亮起青白的狐火，燒了過來（−${d}）。火一滅，牠們換了位子——哪一個是真的？`, 'bad'); UI.float(P.x, P.y, '-' + d, '#9ad8ff'); UI.stopAuto();
}
// 幻的東西挨一下就散（不走 killEnt 的掉落與「倒下了」）
{ const KE0 = killEnt; killEnt = function (e, by) {
  if (!(e && e.k === 'mon' && FOE[e.mon] && FOE[e.mon].nsaIll)) return KE0(e, by);
  e.dead = 1; e.hp = 0; e.deadT = S.t; e.inv = []; e.gold = 0; const i = S.ents.indexOf(e); if (i >= 0) S.ents.splice(i, 1);
  UI.float(e.x, e.y, '散', '#e8f0ff'); log(`${FOE[e.mon].name}化成一陣白煙散了——是幻的。`, 'sys');
  if (e.mon === 'nsa_tzill') nsaTzPhase();
}; }
// 守塚石狐：不動，貼身或挨打才活
{ const DM0 = dunMonTurn; dunMonTurn = function (e) {
  if (FOE[e.mon] && FOE[e.mon].nsaStone && !e.nsaWake) {
    if (mdist(e, P) > 1 && e.hp >= e.mhp) return;
    e.nsaWake = 1; log('石狐的眼睛亮了——它活了！', 'bad'); UI.emote(e, '!'); dunAlert(e); return;
  }
  return DM0(e);
}; }
{ const DA0 = dunAlert; dunAlert = function (e) {
  if (!nsaHere('nsa') || !e.boss) return DA0(e);
  for (const o of S.ents) if (!o.dead && o.dun && o.grp === e.grp && !o.aw) { o.aw = 1; o.ret = 0; o.lost = 0; o._path = null; UI.emote(o, '!'); }
  log(e.mon === 'nsa_huodou' ? '禍斗從炭渣堆裡站了起來，嘴裡滴下火星。' : '九條尾巴在暗處一條一條亮起來。', 'bad'); UI.stopAuto();
}; }

/* ---------- 二、熔道 ---------- */
const NSA_LD_IN = [28, 39], NSA_LD_EXIT = [28, 40];
const NSA_LD_CARTS = [[37, 19], [39, 19]];
// 岩漿的漲落：0 退、1 預兆、2 漲
const nsaTide = () => { const f = nsaF('tide'); if (f !== undefined) return f; const m = S.t % NSA.tide[2]; return m < NSA.tide[0] ? 0 : m < NSA.tide[1] ? 1 : 2; };
const nsaLd = () => nsaS().ld;
function nsaLdBuild() {
  const LO = G.NSA_LLOW, B = G.NSA_LBAS, H = G.NSA_LHI, RL = G.NSA_LRAIL;
  sflBlank(O.NSA_LDW, B);
  sflRect(27, 37, 29, 40, B); sflPut(NSA_LD_EXIT[0], NSA_LD_EXIT[1], O.NSA_LDEXIT);
  sflBlob(28, 34, 7, 3, B, 6101);   // 入口的洞廳
  sflDig([[28, 31], [28, 24]], LO, 2);   // 低處的直道（漲的時候淹）
  sflDig([[21, 34], [10, 34], [10, 20], [20, 20]], H, 2);   // 西邊的高處繞路
  sflBlob(28, 19, 8, 4, B, 6102);   // 中間的大洞
  sflDig([[10, 20], [10, 11]], H, 2); sflBlob(10, 8, 5, 3, B, 6103);   // 西北的小洞
  sflDig([[35, 34], [41, 34]], LO, 2); sflDig([[43, 34], [46, 30]], B, 2); sflBlob(48, 29, 4, 3, B, 6104);   // 東南：低處一段、再上去一間
  sflRect(41, 34, 42, 35, LO);
  for (let x = 33; x <= 43; x++) { OB[K(x, 19)] = 0; GR[K(x, 19)] = RL; }   // 軌道
  for (let y = 18; y <= 20; y++) for (const x of [44, 45]) { OB[K(x, y)] = 0; GR[K(x, y)] = LO; }   // 岩漿溝（永遠是熔的，只能推礦車進去當橋）
  for (let x = 46; x <= 48; x++) { OB[K(x, 19)] = 0; GR[K(x, 19)] = RL; }
  sflBlob(52, 17, 4.5, 5.5, B, 6105);   // 禍斗的窩
  for (let x = 46; x <= 48; x++) GR[K(x, 19)] = RL;
  // 擺設
  const L = nsaLd(), br = L.c === nsaCyc(NSA.ldReset) ? L.br : [];
  for (let y = 18; y <= 20; y++) for (const x of [44, 45]) sflPut(x, y, br.includes(K(x, y)) ? O.NSA_CARTB : O.NSA_LPOOL);
  for (const [x, y] of NSA_LD_CARTS.slice(br.length)) sflPut(x, y, O.NSA_CART);   // 沉成橋的車不回來；推了沒沉的回原位
  for (const [x, y] of [[33, 36], [13, 6], [49, 13], [55, 21], [21, 17], [51, 27]]) sflPut(x, y, O.NSA_LPOOL);
  for (const [x, y] of [[24, 34], [8, 9], [27, 17]]) sflPut(x, y, O.NSA_VENT);
  for (const [x, y, v] of [[22, 33, 0], [34, 33, 1], [21, 21, 0], [35, 17, 1], [6, 6, 0], [45, 27, 1], [56, 15, 0]]) if (!OB[K(x, y)] && GR[K(x, y)] === B) sflPut(x, y, O.NSA_SCAF, v);
  for (const [x, y] of [[7, 6], [34, 16], [51, 28], [55, 13]]) sflPut(x, y, O.CHEST);
  nsaTideSync(1);
}
function nsaLdInit() {
  const L = nsaLd();
  if (L.kill !== nsaCyc(NSA.ldReset)) {
    const B = DLOOT.boss.mid, e = spawnFoe('nsa_huodou', 52, 16); Object.assign(e, { dun: 1, grp: 9, hx: 52, hy: 16, ri: 1, boss: 1, gold: ri(B.silver[0], B.silver[1]), deep: 1 });
    e.inv.push(lootEq(B.eq), { id: 'nsa_dihuo', n: 1 }, { id: 'nsa_cujing', n: 1 });
  }
  const grp = [[['nsa_slag', 54, 20]], [['nsa_lizard', 25, 18], ['nsa_lizard', 31, 20]], [['nsa_bat', 10, 28], ['nsa_bat', 11, 26]], [['nsa_slag', 12, 8]], [['nsa_lizard', 48, 30], ['nsa_slag', 50, 28]]];
  grp.forEach((g, gi) => g.forEach(([m, x, y]) => { const e = spawnFoe(m, x, y); placeNear(e, x, y); Object.assign(e, { dun: 1, grp: gi + 1, hx: e.x, hy: e.y, ri: 1, gold: 0 }); }));
  const box = (k, items) => { S.cont[k] = { items, lock: 0, lock0: 0, z: -1, free: 0, holy: 0, evid: 0 }; };
  box(K(7, 6), [{ id: 'gold', n: ri(8, 14) }, { id: 'yzu_ore', n: 3 }, { id: 'yzu_obsid', n: 1 }]);
  box(K(34, 16), [{ id: 'gold', n: ri(8, 14) }, { id: 'nsa_cujing', n: 1 }]);
  box(K(51, 28), [{ id: 'gold', n: ri(10, 16) }, { id: 'yzu_sulfur', n: 2 }, lootEq(DLOOT.t3.eq)]);
  box(K(55, 13), [{ id: 'gold', n: ri(20, 30) }, { id: 'nsa_glove', n: 1 }, { id: 'nsa_cujing', n: 2 }]);
}
MAPS.nsald = { name: '熔道', build: nsaLdBuild, init: nsaLdInit, key: () => 'nsald:' + nsaLd().c, ground: (g) => nsaLdGround(g), region: 'nanshan', tick: nsaLdTick };
function nsaLdEnter() {
  passTime(10, { safe: 1 }); if (S.over || S.arrest) return;
  const L = nsaLd(), c = nsaCyc(NSA.ldReset);
  if (L.c !== c) { L.c = c; L.br = []; if (S.maps) delete S.maps.nsald; }
  gotoMap('nsald', NSA_LD_IN[0], NSA_LD_IN[1]); loreAdd('c_nsa_ld', '下熔道');
  log('你順著礦道往下走，熱氣一陣一陣撲上來。前頭的地上一道一道發紅的縫——聽見「轟」一聲，就往高處跑。', 'sys');
}
function nsaLdOut() { gotoMap('yanzhou', 8, 42); log('你爬出礦道口，外頭的灰落在臉上，竟覺得涼。', 'sys'); save(); UI.refresh(); }
// 低處的格：漲的時候擺上岩漿（走得進、每步燙），退了收掉；成了橋的格不淹
function nsaTideSync(force) {
  if (!force && mapId() !== 'nsald') return;
  const hi = nsaTide() === 2; let ch = false;
  for (let y = 1; y < 41; y++) for (let x = 1; x < 57; x++) {
    const k = K(x, y); if (GR[k] !== G.NSA_LLOW || OB[k] === O.NSA_LPOOL || OB[k] === O.NSA_CARTB || OB[k] === O.NSA_CART) continue;
    const want = hi ? O.NSA_MAGMA : 0; if (OB[k] !== want && (OB[k] === 0 || OB[k] === O.NSA_MAGMA)) { OB[k] = want; ch = true; }
  }
  if (ch || force) sflLights();
}
const nsaLow = (x, y) => GR[K(x, y)] === G.NSA_LLOW && OB[K(x, y)] !== O.NSA_CARTB;
{ const TM0 = tryMove; tryMove = function (dx, dy, atk) {
  if (mapId() === 'nsald' && nsaTide() === 2 && nsaLow(P.x + dx, P.y + dy) && !nsaLow(P.x, P.y) && !entAt(P.x + dx, P.y + dy)) { log('岩漿漲上來了，低處的道過不去。等它退，或走高處。', 'bad'); UI.float(P.x, P.y, '過不去', '#ff8a4a'); return false; }
  return TM0(dx, dy, atk);
}; }
function nsaLdTick(o) {
  const L = nsaLd(), tide = nsaTide(); nsaTideSync();
  if (P._away) return;
  if (tide === 1 && S.t - L.warn > 20) { L.warn = S.t; log('腳底下「轟」地一聲，低處的地縫亮了起來——岩漿要漲了！', 'bad'); UI.float(P.x, P.y, '轟——', '#ff8a4a'); UI.stopAuto(); }
  // 熱：一直往上；近熔岩更快、風口降；喝水（炎州的水囊）照樣退
  const y = yzuS(), near = (r, ...os) => { for (let b = -r; b <= r; b++) for (let a = -r; a <= r; a++) if (inb(P.x + a, P.y + b) && os.includes(OB[K(P.x + a, P.y + b)])) return true; return false; };
  let r = NSA.heat.base; if (near(2, O.NSA_LPOOL, O.NSA_MAGMA)) r += NSA.heat.lava; if (near(1, O.NSA_VENT)) r += NSA.heat.vent;
  if (r > 0 && P.eq.chest === 'yzu_robe') r *= .5; if (r > 0 && P.eq.gloves === 'nsa_glove') r *= .75;
  y.heat = clamp(y.heat + r * STEP_H, 0, 100);
  const st = yzuHeatSt(y.heat);
  if (st !== y.st) { if (st < y.st && YZU_HEAT_ST[st][1]) { log(YZU_HEAT_ST[st][2], 'bad'); UI.float(P.x, P.y, YZU_HEAT_ST[st][1], '#ff8a4a'); } else if (st === 3) log('風口的風一吹，身上的熱退下去了。', 'good'); y.st = st; }
  if (st <= 2) P.fat = clamp(P.fat + (st === 2 ? 1.5 : 3) * STEP_H, 0, 100);
  if (st <= 1) { y.hacc += (st === 0 ? 6 : 2) * STEP_H; if (y.hacc >= 1) { const d = Math.floor(y.hacc); y.hacc -= d; P.hp = Math.max(1, P.hp - d); } }
  // 站在岩漿裡
  if (OB[K(P.x, P.y)] === O.NSA_MAGMA) { const d = P.eq.gloves === 'nsa_glove' ? Math.ceil(NSA.burn / 2) : NSA.burn; P.hp = Math.max(1, P.hp - d); y.heat = Math.min(100, y.heat + 6); UI.float(P.x, P.y, '-' + d, '#ff7a2a'); log('岩漿漫過腳面，燙得你直跳！快往高處走。', 'bad'); UI.stopAuto(); }
}
// 熔渣人碎了濺火
KILL_HOOKS.push((e) => {
  if (!e || e.k !== 'mon') return;
  if ((e.mon === 'nsa_huodou' || e.mon === 'nsa_tzlord') && typeof fameSrc === 'function') fameSrc(SHL_DATA.FAME.BOSS['中'] || 'boss_s');   // 武名照中等風險的地城王（不走古窯的「清窟」那條）
  if (e.mon === 'nsa_slag' && mdist(e, P) <= 1) { const d = P.eq.gloves === 'nsa_glove' ? 2 : 4; P.hp = Math.max(1, P.hp - d); UI.float(P.x, P.y, '-' + d, '#ff7a2a'); log(`熔渣人碎成一地紅渣，火星濺了你一身（−${d}）。`, 'bad'); }
  if (e.mon === 'nsa_huodou') { nsaLd().kill = nsaCyc(NSA.ldReset); loreAdd('c_nsa_huodou', '獵殺'); log('禍斗倒在炭渣堆裡，嘴裡的火慢慢滅了。窩裡那塊炭還亮著。', 'good'); nsaQuestDone('ld', 'kill'); }
  if (e.mon === 'nsa_tzlord') { const t = nsaTz(); t.kill = t.c; for (let i = S.ents.length - 1; i >= 0; i--) if (S.ents[i].mon === 'nsa_tzill') S.ents.splice(i, 1);
    loreAdd('c_nsa_tzlord', '獵殺'); loreAdd('c_nsa_tz'); log('真身倒下，剩下的尾巴一條一條散成白煙。塚裡靜了。', 'good'); nsaQuestDone('tz', 'kill'); }
});
// 礦車：從哪邊撞就往另一邊推；沿軌道一路滾，滾進岩漿溝就沉成橋，碰到已經是橋的格就滾過去
function nsaCartPush(x, y) {
  const dx = Math.sign(x - P.x), dy = Math.sign(y - P.y); if (Math.abs(dx) + Math.abs(dy) !== 1) return;
  const r = nsaCartRoll(x, y, dx, dy);
  if (!r) return log('礦車推不動：前頭不是軌道。', 'bad');
  passTime(r === 2 ? 4 : 2, {}); sflLights(); UI.refresh();
  log(r === 2 ? '礦車咣噹咣噹滾下去，一頭栽進岩漿溝，車斗朝上沉住了——上面走得過人。' : '你使勁一推，礦車沿著軌道滾了一段。', r === 2 ? 'good' : 'sys');
}
// 一輛車沿軌道滾：回 0 沒動、1 滾了一段、2 沉成橋；撞上別的車就把力道傳過去
function nsaCartRoll(x, y, dx, dy) {
  let cx = x, cy = y, sunk = 0; const L = nsaLd();
  for (let i = 0; i < 30; i++) {
    const nx = cx + dx, ny = cy + dy, k = K(nx, ny);
    if (OB[k] === O.NSA_CARTB) { cx = nx; cy = ny; continue; }
    if (OB[k] === O.NSA_LPOOL && GR[k] === G.NSA_LLOW) { mapSet(K(x, y), 0); mapSet(k, O.NSA_CARTB); L.br.push(k); return 2; }
    if (OB[k] === O.NSA_CART) { sunk = nsaCartRoll(nx, ny, dx, dy); break; }
    if (GR[k] !== G.NSA_LRAIL || OB[k] || entAt(nx, ny) || (P.x === nx && P.y === ny)) break;
    cx = nx; cy = ny;
  }
  if (cx === x && cy === y) return sunk;
  mapSet(K(x, y), 0); mapSet(K(cx, cy), O.NSA_CART); return Math.max(1, sunk);
}
Object.assign(ODEF[O.NSA_CART], { use(x, y) { nsaCartPush(x, y); }, hint() { return { how: '撞上去', act: '推礦車', t: '', st: '沿軌道滾', off: false }; } });
Object.assign(ODEF[O.NSA_LPOOL], { use() { yzuS().heat = Math.min(100, yzuS().heat + 8); UI.info('岩漿', '一窪橘紅的岩漿，表面浮著黑殼，熱得睜不開眼。\n\n（過不去。軌道通到的溝，可以把礦車推進去當橋。）'); }, hint() { return { how: '撞上去', act: '看', t: '', st: '過不去，很燙', off: true }; } });
Object.assign(ODEF[O.NSA_VENT], { hint() { return { how: '走上去', act: '吹風', t: '', st: '熱退得快', off: false }; } });
Object.assign(ODEF[O.NSA_LDEXIT], { use() { UI.choice('礦道口', '往上爬就回到赤銅礦場。', [['爬出去', () => { passTime(6, { safe: 1 }); nsaLdOut(); }], ['留下']]); }, hint() { return { how: '撞上去', act: '出礦道', t: '', st: '', off: false }; } });
// 炎州的礦道口：原本進不去，現在可以下熔道
{ const U0 = ODEF[O.YZU_ADIT].use, H0 = ODEF[O.YZU_ADIT].hint;
  ODEF[O.YZU_ADIT].use = function (x, y, k) {
    if (mapId() !== 'yanzhou') return U0.call(this, x, y, k);
    UI.choice('礦道口', '木框撐著的黑洞，熱氣一陣一陣往外噴。往下走是熔道——祝融山腹裡的舊礦道。\n礦工頭在旁邊喊：「裡頭岩漿一陣一陣地漲，聽見轟一聲就往高處跑！熱上頭了喝水、找風口。」',
      [...xsIn('下熔道', nsaLdEnter), ['不下去']]);
  };
  ODEF[O.YZU_ADIT].hint = function (k, x, y) { return mapId() === 'yanzhou' ? { how: '撞上去', act: '下熔道', t: '', st: '岩漿會漲', off: false } : H0.call(this, k, x, y); };
}

/* ---------- 兩座共用：樓梯、回程、小地圖、黑暗裡的光與發顫 ---------- */
{ const MS0 = mapStepped; mapStepped = function () {
  if (!S || !nsaHere('nsa')) return MS0();
  if (S.over || S.arrest || PANEL) return;
  if (!nsaHere('nsatz')) return;
  const o = OB[K(P.x, P.y)], f = nsaTzF(), go = (g, at) => () => { passTime(6, { safe: 1 }); gotoMap('nsatz' + g, ...cellXY(at)); log(`你到了${NSA_TZ_FN[g - 1]}。`, 'sys'); };
  if (o === O.DYUP) return UI.choice(f === 1 ? '出口' : '上樓梯', f === 1 ? '石階通到塚門。' : '往上一層，回到' + NSA_TZ_FN[f - 2] + '。', [[f === 1 ? '出狐塚' : '上到' + NSA_TZ_FN[f - 2], f === 1 ? () => { passTime(6, { safe: 1 }); nsaTzOut(); } : go(f - 1, nsaTzLayout(f - 1).down)], ['留下']]);
  if (o === O.DYDN) return UI.choice('下樓梯', '石階往下，紙燈越來越少。', [['下到' + NSA_TZ_FN[f], go(f + 1, nsaTzLayout(f + 1).up)], ['留下']]);
}; }
{ const DR0 = dunRecall; dunRecall = function () { if (S && nsaHere('nsatz')) { nsaTzOut(); return true; } if (S && nsaHere('nsald')) { nsaLdOut(); return true; } return DR0(); }; }
{ const BM0 = buildMini; buildMini = function () {
  if (!(typeof CUR_MAP === 'string' && CUR_MAP.startsWith('nsatz'))) return BM0();
  const w = DOX + NSA_TZ_SZ.grid[0] * DCW + 2, h = DOY + NSA_TZ_SZ.grid[1] * DCH_ + 2, [c, g] = mkc(w, h);
  g.fillStyle = '#0d0a0c'; g.fillRect(0, 0, w, h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const k = K(x, y); if (!SEEN[k]) continue; g.fillStyle = OB[k] === O.NSA_TZW ? '#3a2228' : miniCol(k); g.fillRect(x, y, 1, 1); }
  MINI_BASE = c; MINI_G = g; if (mini.width !== w || mini.height !== h) { mini.width = w; mini.height = h; }
  if (S && P) drawMini(); if (typeof drawMiniLab === 'function') drawMiniLab();
}; }
{ const SB0 = sightBlock; sightBlock = function (k) { const o = OB[k]; return o === O.NSA_TZW || o === O.NSA_LDW || o === O.NSA_PDOOR || o === O.NSA_FDOOR || SB0(k); }; }
// 熱的標籤（熔道裡沒有炎州那條熱度列）
{ const ST0 = stirTags; stirTags = function () {
  const r = ST0(); if (!nsaHere('nsald') || !S.yzu) return r;
  const h = Math.round(S.yzu.heat), t = nsaTide();
  return r + `<span class="stirl" style="color:${h >= 70 ? '#ff6a3a' : h >= 40 ? '#ffb04a' : '#e8c880'}" data-tip="熔道裡越待越熱，熱過頭會傷身（跟炎州的熱一樣算）。站在風口、喝水囊降熱；穿火浣袍、戴火浣手套漲得慢。">熱 ${h}</span><span class="stirl" style="color:${t === 2 ? '#ff6a3a' : t === 1 ? '#ffb04a' : '#9ab0a0'}" data-tip="岩漿一陣一陣漲：「轟」一聲是預兆；漲的時候低處（暗紅的道）淹了，每步燙傷。走高處。">岩漿：${['退', '要漲了', '漲'][t]}</span>`;
}; }
// 狐塚的守石老嫗、炎州的礦工頭當面給委託；司火收地火種
const NSA_Q = {
  tz: { giver: 'qq2_oldw', enemy: 'nsa_tzlord', site: 'nsatz', title: '請塚主安靜下來', where: '青丘西南・塗山狐塚', reward: 80,
    ask: '「林子西南那座狐塚，最近夜裡吵得很，九尾石的供品都翻了。去請塚主安靜下來——打也行，上供也行。供品是桂酒、兩顆棪木果、一塊磨好的水玉。」',
    done: { kill: '「打下去了？……也好。牠老了，脾氣壞。」', calm: '「你給牠上了供？好孩子。牠會記得你的。」' } },
  ld: { giver: 'yzu_minehead', enemy: 'nsa_huodou', site: 'nsald', title: '熔道裡的黑狗', where: '炎州赤銅礦場・熔道', reward: 90,
    ask: '「礦道底下那條黑狗，礦工丟炭渣餵大的，現在吃人了。替我把牠收拾掉，礦才開得了。」', done: { kill: '「收拾掉了？好！這是說好的錢。」' } }
};
const nsaQ = (k) => { const id = (S.nsa && S.nsa.q[k]) || ''; return id ? S.quests.find(q => q.id === id) : null; };
function nsaQuestDone(k, how) {
  const q = nsaQ(k); if (!q || q.status !== 'active') return;
  q.status = 'done'; q.prog = 1; q.how = how; log(`委託「${q.title}」已達成，回去找${DEF[q.giver].n}。`, 'good');
}
Object.assign(HB, { nsa_qtake: ['ui_quest', '委託'], nsa_qdone: ['ui_quest', '交委託'], nsa_dihuo: ['nsa_dihuo', '地火種'] });
WK_TALK.push((e) => {
  const o = [];
  for (const k in NSA_Q) {
    const Q = NSA_Q[k]; if (e.def !== Q.giver) continue; const q = nsaQ(k);
    if (!q || q.status === 'claimed') o.push({ act: 'nsa_qtake', label: Q.title, extra: q && q.status === 'claimed' ? '下一輪再說' : `委託・${Q.reward} 兩`, dis: !!q });
    else if (q.status === 'done') o.push({ act: 'nsa_qdone', label: '回報：' + Q.title, extra: `${Q.reward} 兩` });
  }
  if (e.def === 'yzu_sihuo') o.push({ act: 'nsa_dihuo', label: '交地火種', extra: countItem('nsa_dihuo') ? '炎祝部 +4・有賞' : '身上沒有', dis: !countItem('nsa_dihuo') });
  return o;
});
Object.assign(WK_ON, {
  nsa_qtake(e) {
    const k = Object.keys(NSA_Q).find(x => NSA_Q[x].giver === e.def), Q = NSA_Q[k], s = nsaS();
    const q = { id: 'nsa_' + k + '_' + (++S.uid), kind: 'clear', site: Q.site, enemy: Q.enemy, need: 1, prog: 0, fixed: false, status: 'open', due: null, reward: Q.reward, where: Q.where, title: Q.title, giver: e.def };
    S.quests.push(q); s.q[k] = q.id; questTake(q, true); this.line = Q.ask;
  },
  nsa_qdone(e) {
    const k = Object.keys(NSA_Q).find(x => NSA_Q[x].giver === e.def), q = nsaQ(k); if (!q || q.status !== 'done') return;
    questClaim(q, true); if (k === 'tz' && q.how === 'calm') addItem('qq2_jade', 1);
    this.line = NSA_Q[k].done[q.how] || NSA_Q[k].done.kill;
  },
  nsa_dihuo() {
    if (!countItem('nsa_dihuo')) return; takeItems('nsa_dihuo', 1); facRep('yanzhu', 4, '交地火種'); P.gold += 15; UI.refresh();
    this.line = '「地火種！」司火捧著它看了半天：「熔道底下還有這個……大殿的火要謝你。」（15 兩）';
  }
});
// 委託換一輪：交過的委託在新的一輪可以再接
WK_SYNC.push(() => { const s = S.nsa; if (!s) return; for (const k in NSA_Q) { const q = nsaQ(k); if (q && q.status === 'claimed' && (k === 'tz' ? s.tz.c !== nsaCyc(NSA.tzReset) && s.tz.kill !== s.tz.c && s.tz.calm !== s.tz.c : s.ld.kill !== nsaCyc(NSA.ldReset))) delete s.q[k]; } });

/* ---------- 青丘：林子裡的塚門（包 build，不動 map_qingqiu.js） ---------- */
{ const B0 = MAPS.qingqiu.build; MAPS.qingqiu.build = function () {
  B0();
  for (let y = NSA_TZ_MOUTH[1] - 2; y <= NSA_TZ_MOUTH[1] + 2; y++) for (let x = NSA_TZ_MOUTH[0] - 2; x <= NSA_TZ_MOUTH[0] + 3; x++) { const k = K(x, y); if (OB[k] === O.QK_MAPLE || OB[k] === O.QK_MAPLES || OB[k] === O.ROCK) OB[k] = 0; if (GR[k] === G.QK_LEAF) GR[k] = G.QK_MOSS; }
  OB[K(...NSA_TZ_MOUTH)] = O.NSA_TZMOUTH; OB[K(...NSA_TZ_FOX)] = O.NSA_TZFOX;
}; }
MAPS.qingqiu.marks.push(['狐塚', NSA_TZ_MOUTH[0], NSA_TZ_MOUTH[1] - 1]);
MAPS.yanzhou.marks.push(['熔道', 8, 40]);
