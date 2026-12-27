'use strict';
/* V2-UE 崑崙丘的兩座地城（畫在 art_klx.js）。
 * 一、帝之下都（崑崙丘口石門後、血霧邊的青銅門；klxd1–klxd5）：照 dun_tomb.js 用 dun_gen 生成（大型 11×6，十天換一輪）。
 *   只有這裡：每下一層紅霧重一級（侵蝕照崑崙丘的算法 klMistMul，驅霧香、面罩、霧紗、霧釀都算數）、看得越近；第四、五層沒帶霧引會被霧推偏一格；
 *   第三層起霧裡的怪多一手〈霧噬〉（侵蝕）。每層一處清明台（dun_gen 的休息房）：霧退、侵蝕不漲、怪看不見你、能歇能睡。
 *   第三層開明獸守門（倒下才開往下的路）；第五層陸吾守著：不先動手。撞他：拔刀打，或答他三問／把拿走的下都的玉放回玉台——兩種結局。
 *   獎：下都的玉（箱子、開明獸、陸吾）、不死樹葉（一次保命）、陸吾的認可（崑崙丘的紅霧對你淡一級）。
 *   進門：破曉聲望 8，或鴉衛自己人（腰牌）。委託：守丘口的校尉——「上一隊的木牌」五塊，一層一塊。
 * 二、鴟巢穴（三危東峰山腹；klxnest，手蓋的一層）：直上直下的洞，木平台、繩梯、橫過深井的木板；風從洞底往上灌，每六步換向：
 *   在繩梯上逆風走不動、順風一步兩格。鴟從上面俯衝（先一聲尖嘯、地上一團影子，下一步撲下來；躲進岩凹就撲不到）。
 *   怪：鴟、幼鴟、偷蛋的雪貂；頂上是三身鴟王（〈三身俯衝〉）。亮東西堆：別處的特產、銀子；一堆裡有鴉樁被叼走的卷筒。七天換一輪。
 *   委託：守樁的烏七（打倒鴟王；卷筒交回另有謝禮）。
 * 存檔 S.klx = { dun { s, c, st { 層: { open, tag } }, luwu 這一輪 0 沒見 1 動了手 2 認可 3 打倒, jade 放回過 }, luwu 認可過（永久）, nest { c, shiny [], n 步數, dive 撲下來的時刻 }, q 委託 }。
 * 測試鉤：window.KLX_FORCE = { wind: 'up'|'down', dive: 0|1, shove: 數 }。 */
const KLX = { gateRep: 8, reset: 10, nreset: 7, lv: [1, 2, 3, 4, 4], sight: [2, 2, 1, 0, 0], shove: 0.12, door: [27, 19], nestAt: [84, 24], diveEvery: 7, dmg: [7, 11], windN: 6 };
const KLXD_FN = ['玉階', '雲廊', '開明門', '帝庭', '玉台'];
function klxS() {
  const s = S.klx || (S.klx = {});
  // 只在第一次建的時候抽：這裡每一格畫面都會叫到，每次都抽會讓遊戲的亂數跟著畫面快慢走
  const D = { dun: { s: s.dun ? 0 : (rnd() * 1e9) | 0, c: -1, st: {}, luwu: 0 }, nest: { c: -1, shiny: [], n: 0, dive: 0 }, luwu: 0, q: {}, fest: {}, race: {}, ev: {}, enc: {} };
  for (const k in D) if (s[k] === undefined) s[k] = D[k];
  return s;
}
const klxF = () => +mapId().slice(4);
const inKlxDun = () => S && /^klxd\d$/.test(mapId());
const inKlxNest = () => S && mapId() === 'klxnest';

/* ---------- 物品 ---------- */
Object.assign(ITEMS, {
  klx_jade: { n: '下都的玉', t: 'goods', v: 220, w: 1, ic: 'klx_jade', desc: '帝之下都裡的白玉，嵌著一道金線，溫的。玉匠說這是好料，也有人說它不該離開那裡。' },
  klx_leaf: { n: '不死樹葉', t: 'tool', v: 300, w: 0, ic: 'klx_leaf', desc: '崑崙不死樹的一片葉，青裡透金。帶在身上，倒下的那一刻它會替你枯掉一次。' },
  klx_tag: { n: '上一隊的木牌', t: 'quest', v: 0, w: 0, ic: 'klx_tag', desc: '破曉上一隊進下都的人的木牌，背面刻著番號。守丘口的校尉要這個。' },
  klx_plume: { n: '鴟王的翎', t: 'material', v: 90, w: 0, ic: 'klx_plume', desc: '三身鴟王尾上的長翎，黑裡泛紫。做箭羽一支抵十支，做飾也體面。' },
  klx_scroll: { n: '鴉樁的卷筒', t: 'quest', v: 0, w: 0, ic: 'klx_scroll', desc: '封著黑蠟的竹筒，鴟從鴉樁叼走的。鴉衛要這個。' }
});
SHL_DATA.ITEM_CLASS.klx_plume = 'hide';

/* ---------- 敵人 ---------- */
Object.assign(SHL_DATA.ENEMIES, {
  klx_tai: { name: '守台石人', g: '石', lv: 66, hp: 120, dmg: [11, 15], heavy: [26, 32], spd: 7, armor: 10, pat: ['guard', 'atk', 'charge', 'atk'], verbs: { heavy: '石拳砸下來' } },
  klx_kaiming: { name: '開明獸', g: '開', lv: 74, hp: 200, dmg: [12, 16], heavy: [26, 34], spd: 11, armor: 6, beast: true, boss: true, pat: ['chant', 'atk', 'charge', 'bleed', 'atk'], spell: { name: '九首齊嘯', dmg: [20, 28] }, silver: [40, 70], skin: [0, 0], meat: [0, 0] },
  klx_luwu: { name: '陸吾', g: '陸', lv: 82, hp: 260, dmg: [13, 18], heavy: [30, 38], spd: 12, armor: 7, beast: true, boss: true, pat: ['atk', 'chant', 'charge', 'atk', 'guard'], spell: { name: '九尾掃', dmg: [24, 32] }, silver: [80, 120], skin: [0, 0], meat: [0, 0] },
  klx_chick: { name: '幼鴟', g: '鴟', lv: 50, hp: 40, dmg: [7, 10], spd: 14, armor: 1, beast: true, pat: ['atk', 'atk', 'bleed'], skin: [0, 0], meat: [0, 1] },
  klx_marten: { name: '偷蛋的雪貂', g: '貂', lv: 52, hp: 46, dmg: [8, 11], spd: 17, armor: 1, beast: true, pat: ['atk', 'bleed', 'atk', 'guard'], skin: [1, 1], meat: [0, 1] },
  klx_chiwang: { name: '三身鴟王', g: '王', lv: 76, hp: 210, dmg: [12, 16], heavy: [26, 32], spd: 15, armor: 4, beast: true, boss: true, pat: ['chant', 'atk', 'charge', 'atk', 'bleed'], spell: { name: '三身俯衝', dmg: [22, 28] }, silver: [30, 60], skin: [0, 0], meat: [1, 2] }
});
Object.assign(FOE_SPR, { klx_tai: { zz: 'klx_tai' }, klx_kaiming: { zz: 'klx_kaiming' }, klx_luwu: { zz: 'klx_luwu' }, klx_chick: { zz: 'klx_chick' }, klx_marten: { zz: 'klx_marten' }, klx_chiwang: { zz: 'klx_chiwang' } });
Object.assign(THREAT, { klx_tai: ['（石人的眼窩裡亮起兩點紅）'], klx_kaiming: ['（九顆頭一齊轉過來，九雙眼睛）'], klx_luwu: ['人。你來拿什麼？'], klx_chiwang: ['（三個身子張開翅膀，把洞頂遮暗了）'] });
// 霧裡的東西會變：第三層起同一種怪多一手〈霧噬〉（侵蝕），名字加「霧・」
function klxMist(id) {
  const nid = id + '_klm'; if (FOE[nid]) return nid;
  const b = FOE[id]; FOE[nid] = Object.assign({}, b, { name: '霧・' + b.name, pat: b.pat.concat(['corrupt']), base: b.base || id, hp: Math.round(b.hp * 1.1) }); FOE_SPR[nid] = FOE_SPR[id]; return nid;
}
Object.assign(SHL_LORE.CODEX, {
  c_klx_xiadu: { cat: '地理', title: '帝之下都', text: '「崑崙之丘，是實惟帝之下都。」丘口石門後、血霧邊上一道青銅門，往下五層：白玉階、雲廊、開明門、帝庭，最底是下都本身。越往下，霧越濃，建築越完整，越不像人蓋的。' },
  c_klx_luwu: { cat: '異獸', title: '陸吾', text: '「其神狀虎身而九尾，人面而虎爪；是神也，司天之九部及帝之囿時。」守在下都最底的玉台前，不先動手。牠只問一件事：你來拿什麼。' },
  c_klx_kaiming: { cat: '異獸', title: '開明獸', text: '「身大類虎而九首，皆人面，東向立崑崙上。」九顆頭輪流睡，所以門從來沒有沒人守的時候。' },
  c_klx_chiwang: { cat: '異獸', title: '三身鴟王', text: '鴟是一首三身；巢穴頂上那一隻，三個身子各有人那麼大。牠愛撿亮東西，整座巢墊的都是。' }
});

/* ---------- 帝之下都：格局 ---------- */
const KLXD_SZ = SHL_DATA.DUN_SIZE.l, KLXD_CNT = SHL_DATA.DUN_COUNT.l;
const KLXD_POOL = {
  1: [['kl_tulou'], ['kl_tulou', 'kl_tulou'], ['kl_dead', 'kl_dead'], ['klx_tai']],
  2: [['kl_tulou', 'kl_tulou'], ['kl_qinyuan'], ['klx_tai'], ['kl_dead', 'kl_dead', 'kl_dead']],
  3: [['klx_tai', 'klx_tai'], ['kl_qinyuan', 'kl_qinyuan'], ['kl_dead', 'kl_dead'], ['kl_tulou', 'kl_tulou']],
  4: [['klx_tai', 'kl_dead'], ['kl_tulou', 'kl_tulou'], ['kl_qinyuan', 'kl_qinyuan'], ['kl_dead', 'kl_dead', 'kl_dead']],
  5: [['klx_tai', 'klx_tai'], ['kl_tulou', 'kl_qinyuan'], ['kl_dead', 'kl_dead', 'kl_dead']]
};
const klxdCycle = () => Math.floor((S.t - 360) / 1440 / KLX.reset);
const klxdFS = (f) => { const st = klxS().dun.st; return st[f] || (st[f] = { open: 0, tag: 0 }); };
const KLXDF = {};
function klxdLayout(f) {
  const t = klxS().dun, key = t.s + ':' + t.c + ':' + f; if (KLXDF[f] && KLXDF[f].key === key) return KLXDF[f];
  const t1 = DLOOT[DLOOT.size.l[f - 1]], t2 = DLOOT[DLOOT.size.l[f]];
  const F = SHL_DUNGEN.gen({ w: KLXD_SZ.grid[0], h: KLXD_SZ.grid[1], open: KLXD_SZ.open, loop: KLXD_SZ.loop, minMain: KLXD_SZ.minMain, pool: KLXD_POOL[f], nMon: 6, minFromUp: DMON.minFromUp,
    boss: f === 3 ? ['klx_kaiming'] : f === 5 ? ['klx_luwu'] : null, next: f === 3, modeOf,
    content: { chest: 2, elite: f >= 2 ? 1 : 0, event: 1, gather: 0, trap: 1, rest: 1, lockP: DCH.lockP, upP: DCH.upP, eqP: DCH.eqP, loot: t1.eq, lootUp: t2.eq,
      silver: t1.silver, mats: t1.mats.filter(([id]) => ITEMS[id]), rare: t1.rare, rareUp: t2.rare, events: xsEvs('kun', f, t.s + t.c), traps: [XS_TRAP.kun], gatherList: [], fixed: [] } },
  (i) => h2(i, f * 7919 + t.c, t.s + 64));
  // 上一隊的木牌：一層一塊，擺在離入口最遠的一間房（不是王房、清明台）
  const cells = []; for (let c = 0; c < F.w * F.h; c++) { if (F.cell[c] !== '2') continue; const xy = [c % F.w, (c / F.w) | 0];
    if (F.boss && F.boss[0] === xy[0] && F.boss[1] === xy[1]) continue; if (F.rest && F.rest[0] === xy[0] && F.rest[1] === xy[1]) continue; if (F.up[0] === xy[0] && F.up[1] === xy[1]) continue; cells.push(xy); }
  cells.sort((a, b) => (Math.abs(b[0] - F.up[0]) + Math.abs(b[1] - F.up[1])) - (Math.abs(a[0] - F.up[0]) + Math.abs(a[1] - F.up[1])));
  F.tag = cells[0] || null;
  F.key = key; F.t1 = t1; F.t2 = t2; return (KLXDF[f] = F);
}
const klxdTagK = (F) => K(DOX + F.tag[0] * DCW + 5, DOY + F.tag[1] * DCH_ + 4);
const klxdRestIn = (F, x, y) => { if (!F.rest) return false; const bx = DOX + F.rest[0] * DCW, by = DOY + F.rest[1] * DCH_; return x > bx && x <= bx + 6 && y > by && y <= by + 5; };
function klxdBuild(f) {
  const t = klxS().dun, F = klxdLayout(f), st = klxdFS(f), N = MW * MH, hs = (x, y, s) => h2(x, y, t.s + f * 41 + s);
  GR = new Uint16Array(N).fill(G.DROCK); OB = new Uint16Array(N).fill(O.DWALL); ZN = new Int16Array(N).fill(-1); BIN = new Int16Array(N).fill(-1); ROAD = new Uint8Array(N);
  LIGHTS.length = 0;
  const cell = F.cell.split(''), link = F.link.slice();
  if (f === 3 && st.open && F.next) { const b = F.next[1] * F.w + F.next[0], a = F.boss[1] * F.w + F.boss[0], lo = Math.min(a, b), hi = Math.max(a, b); cell[b] = '2'; link[lo] |= hi === lo + 1 ? 1 : 2; }
  const fl = f <= 2 ? G.KLXD_JADE : G.KLXD_BRONZE;
  const dig = (x, y) => { const k = K(x, y); if (OB[k] === 0) return; OB[k] = 0; GR[k] = klxdRestIn(F, x, y) ? G.KLXD_TAI : fl; };
  for (let c = 0; c < F.w * F.h; c++) {
    const bx = DOX + (c % F.w) * DCW, by = DOY + ((c / F.w) | 0) * DCH_;
    if (cell[c] === '2') for (let y = 1; y <= 5; y++) for (let x = 1; x <= 6; x++) { if ((x === 1 || x === 6) && (y === 1 || y === 5) && hs(bx + x, by + y, 2) < .3) continue; dig(bx + x, by + y); }
    if (cell[c] !== '0') dig(bx + 4, by + 3);
    if (link[c] & 1) for (let x = 4; x <= DCW + 4; x++) dig(bx + x, by + 3);
    if (link[c] & 2) for (let y = 3; y <= DCH_ + 3; y++) dig(bx + 4, by + y);
  }
  // 擺設：房裡靠邊的玉柱（往下越多、越完整）、青銅鼎
  for (let c = 0; c < F.w * F.h; c++) {
    if (cell[c] !== '2') continue; const bx = DOX + (c % F.w) * DCW, by = DOY + ((c / F.w) | 0) * DCH_;
    if (F.rest && c === F.rest[1] * F.w + F.rest[0]) continue;
    for (const [x, y] of [[1, 1], [6, 1], [1, 5], [6, 5]]) { const k = K(bx + x, by + y); if (OB[k] || hs(bx + x, by + y, 3) > .25 + f * .08) continue; OB[k] = O.KLX_PILLAR; OVAR[k] = f <= 2 ? 1 : 0; }
    const k = K(bx + 2, by + 4); if (!OB[k] && hs(bx, by, 4) < .25 && f >= 2) OB[k] = O.KLX_DING;
  }
  const at = (c, o) => { const [x, y] = cellXY(c); OB[K(x, y)] = o; };
  at(F.up, O.KLX_UP);
  if (f !== 3 && f < 5 && F.down) at(F.down, O.KLX_DN);
  if (f === 3 && st.open) at(F.next || F.boss, O.KLX_DN);
  for (const rm of F.rooms) if (rm.k === 'chest') OB[chestK(rm)] = O.CHEST;
  if (F.rest) OB[roomK({ x: F.rest[0], y: F.rest[1] })] = O.KLX_TAI;
  if (F.tag && !st.tag) OB[klxdTagK(F)] = O.KLX_TAG;
  if (f === 5 && F.boss) { const [x, y] = cellXY(F.boss), k = K(x + 1, y - 2); OB[k] = O.KLX_ALTAR; OVAR[k] = klxS().dun.jade ? 1 : 0; }
}
function klxdInit(f) {
  const F = klxdLayout(f), d = klxS().dun;
  for (const m of F.mons) {
    const [hx, hy] = cellXY(m.home), route = m.mode === 'patrol' && m.route ? m.route.map(cellXY) : null;
    if (m.boss && f === 5 && d.luwu >= 2) continue;   // 這一輪陸吾已經認了你，或倒下了
    m.foes.forEach((id, i) => {
      const p = i ? freeNear(hx, hy) : [hx, hy]; if (!p) return;
      const e = spawnFoe(!m.boss && f >= 3 ? klxMist(id) : id, p[0], p[1]); Object.assign(e, { dun: 1, grp: m.g, hx: p[0], hy: p[1], ri: 1, boss: m.boss ? 1 : 0, elite: m.elite ? 1 : 0, gold: 0 });
      if (route) e.route = route;
      if (i) return;
      if (m.boss) { const B = DLOOT.boss[f === 5 ? 'bigDeep' : 'big']; e.inv.push(lootEq(B.eq)); e.gold = ri(B.silver[0], B.silver[1]); e.deep = 1; e.inv.push({ id: 'klx_jade', n: f === 5 ? 2 : 1 }); if (f === 5) { e.inv.push({ id: 'klx_leaf', n: 1 }); e.klxCalm = d.luwu ? 0 : 1; } }
      else if (m.elite) { e.gold = 2 * ri(F.t1.silver[0], F.t1.silver[1]); e.inv.push(lootEq(F.t2.eq)); }
      else if (rnd() < DLOOT.monEq) e.inv.push(lootEq(F.t1.eq));
    });
  }
  let jade = f === 2 || f === 4;
  for (const rm of F.rooms) {
    if (rm.k !== 'chest') continue; const dd = rm.d, items = [{ id: 'gold', n: dd.silver }];
    if (dd.eq) items.push(lootEq(dd.top ? F.t2.eq : F.t1.eq)); else if (dd.mat) items.push(chestMat(dd.mat));
    if (jade) { items.push({ id: 'klx_jade', n: 1 }); jade = false; }
    S.cont[chestK(rm)] = { items, lock: dd.lock ? 1 : 0, lock0: 0, z: -1, free: 0, holy: 0, evid: 0 };
  }
}
for (let f = 1; f <= 5; f++) MAPS['klxd' + f] = { name: '帝之下都・' + KLXD_FN[f - 1], build: () => klxdBuild(f), init: () => klxdInit(f), key: () => 'klxd:' + klxS().dun.s + ':' + klxS().dun.c + ':' + f, ground: (g) => klxGround(g), tick: (o) => klxdTick(o) };

/* ---------- 帝之下都：進出、上下 ---------- */
const klxGateOk = () => repOf('dawn') >= KLX.gateRep || (typeof sw3Mine === 'function' && sw3Mine());
function klxdEnter() {
  passTime(10, { safe: 1 }); if (S.over || S.arrest) return;
  const d = klxS().dun, c = klxdCycle();
  const fresh = d.c !== c, wipe = (g0) => { if (S.maps) for (let g = g0; g <= 5; g++) delete S.maps['klxd' + g]; };
  if (fresh) { d.c = c; d.st = {}; d.luwu = 0; d.jade = 0; wipe(1); }
  gotoMap('klxd1', ...cellXY(klxdLayout(1).up)); if (fresh) wipe(2);   // 從下都裡頭換輪（測試）：剛離開的那層會被存回去，再清一次
  log('青銅門在身後合上。白玉階一級一級往下，紅霧從頭頂的縫裡滲下來。', 'sys'); loreAdd('c_klx_xiadu', '下都');
}
function klxdOut() { gotoMap('kunlun', KLX.door[0], KLX.door[1] + 1); log('你推開青銅門，回到丘口後頭的霧裡。', 'sys'); save(); UI.refresh(); }
function klxdGo(g) {
  passTime(6, { safe: 1 }); if (S.over) return; const f = klxF();
  const at = g > f ? klxdLayout(g).up : (f === 4 ? klxdLayout(3).next || klxdLayout(3).boss : klxdLayout(g).down);
  gotoMap('klxd' + g, ...cellXY(at));
  log(`你到了${KLXD_FN[g - 1]}。` + (g > f ? ['', '', '霧又濃了一層，十步外就是一片紅。', '霧裡的東西，好像也跟著變了。', '霧紅得發黑。沒有霧引，腳下會亂。', '最底了。霧在這裡是靜的，像水。'][g] : ''), g > f ? 'bad' : 'sys');
}
Object.assign(ODEF[O.KLX_DOOR], {
  use() {
    if (!klxGateOk()) return UI.info('下都青銅門', '兩扇青銅門，門縫裡滲著紅霧。門上掛一面木牌：「破曉軍團守。無令不入。」\n\n（要守丘口的校尉點頭——破曉聲望 ' + KLX.gateRep + '——或鴉衛的腰牌。）');
    UI.choice('下都青銅門', '門上的木牌：「五層，帶夠東西。」\n底下用刀刻了一行小字：「香、面罩、乾糧、霧引。上一隊沒回來。」\n\n往下一層霧重一級；每層有一處清明台可以歇。十天換一輪。', [...xsIn('推門進去', klxdEnter), ['離開']]);
  },
  hint() { return { how: '撞上去', act: '進帝之下都', t: '', st: klxGateOk() ? '五層，帶夠東西' : '要破曉聲望 ' + KLX.gateRep + ' 或鴉衛腰牌', off: !klxGateOk() }; }
});
Object.assign(ODEF[O.KLX_UP], { hint() { return { how: '走上去', act: inKlxDun() && klxF() === 1 ? '回到丘口' : '往上一層', t: '', st: '', off: false }; } });
Object.assign(ODEF[O.KLX_DN], { hint() { return { how: '走上去', act: '往下一層', t: '', st: inKlxDun() ? `霧重一級（${['淡', '中', '濃', '血霧', '血霧'][Math.min(4, klxF())]}）` : '', off: false }; } });
// 清明台：歇腳、睡
Object.assign(ODEF[O.KLX_TAI], {
  use() {
    const R2 = SHL_DATA.DUN_REST;
    UI.choice('清明台', '一圈白玉圓盤，盤心一點白光，不知道燒了多少年。霧走到這圈光的邊上就停了。\n這裡侵蝕不漲，霧裡的東西也看不見你。', [
      [`歇腳（${DSTP.rest * DSTEP} 分鐘・疲累 −${R2.restFat}）`, () => { if (!dunChannel(DSTP.rest)) { if (!S.over) log(DS.log.broke, 'bad'); return; } P.fat = clamp(P.fat - R2.restFat, 0, 100); log('你靠著玉盤坐了一會兒，喘勻了氣。', 'good'); UI.refresh(); }],
      ['睡', () => campSleep()], ['離開']]);
  },
  hint() { return { how: '撞上去', act: '在清明台歇', t: '', st: '霧進不來', off: false }; }
});
// 上一隊的木牌
Object.assign(ODEF[O.KLX_TAG], {
  use(x, y, k) { const f = klxF(), st = klxdFS(f); if (st.tag) return; st.tag = 1; mapSet(k, 0); addItem('klx_tag', 1); UI.float(x, y, '木牌', '#e8c890');
    log(`地上半埋著一塊木牌，背面刻著番號。上一隊的人到過${KLXD_FN[f - 1]}。（${countItem('klx_tag')} 塊）`, 'good'); UI.refresh(); },
  hint() { return { how: '撞上去', act: '撿木牌', t: '', st: '上一隊的', off: false }; }
});
{ const DR0 = dunRecall; dunRecall = function () { if (inKlxDun()) { klxdOut(); return true; } if (inKlxNest()) { klxnOut(); return true; } return DR0(); }; }
{ const SC0 = dunScroll; dunScroll = function () {
  if (!inKlxDun() && !inKlxNest()) return SC0(); if (!countItem('scroll_back')) return;
  log('你展開回程卷軸，低聲念起上頭的字……');
  if (!dunChannel(DSTP.scroll)) { if (!S.over) log(DS.log.scrollBreak, 'bad'); return; }
  takeItems('scroll_back', 1); dunRecall(); log('卷軸上的字一亮，你已經站在外頭了。', 'good');
}; }
{ const IR0 = dunInRest; dunInRest = function () { if (!inKlxDun()) return IR0(); return klxdRestIn(klxdLayout(klxF()), P.x, P.y); }; }
// 看得多遠：第一層白玉亮，往下越來越近；清明台上亮一圈；巢穴裡有上頭的天光
{ const LV0 = lightVal; lightVal = function () { const v = LV0(); if (!S || !P) return v; if (inKlxNest()) return v + 2; if (!inKlxDun()) return v; return Math.max(-1, v + KLX.sight[klxF() - 1] + (dunInRest() ? 2 : 0)); }; }
{ const MS0 = mapStepped; mapStepped = function () {
  if (!inKlxDun() && !inKlxNest()) return MS0();
  if (S.over || S.arrest || PANEL) return;
  const o = OB[K(P.x, P.y)];
  if (inKlxNest()) { if (o === O.KLX_OUT) return UI.choice('洞口', '天光從洞口灌進來，外頭是東峰的雪。', [['出去', () => { passTime(6, { safe: 1 }); klxnOut(); }], ['不出去']]); return; }
  const f = klxF();
  if (o === O.KLX_UP) return UI.choice(f === 1 ? '出口' : '往上的玉階', f === 1 ? '玉階通到青銅門。' : '往上一層，回到' + KLXD_FN[f - 2] + '。', [[f === 1 ? '回到丘口' : '上到' + KLXD_FN[f - 2], f === 1 ? () => { passTime(6, { safe: 1 }); klxdOut(); } : () => klxdGo(f - 1)], ['不走']]);
  if (o === O.KLX_DN) return UI.choice('往下的玉階', `往下是${KLXD_FN[f]}。霧從底下湧上來，${f + 1 >= 4 ? '紅得發黑——沒有霧引，腳下會亂' : '又濃了一層'}。`, [['下到' + KLXD_FN[f], () => klxdGo(f + 1)], ['不走']]);
}; }
// 每刻：紅霧侵蝕（清明台不漲）、第四五層沒霧引會被推偏
function klxdTick(o) {
  if (S.over || S.arrest || P._away || (o && o.sleep)) return;
  if (dunInRest()) return;
  const f = klxF(), lv = KLX.lv[f - 1], st = klSt();
  st.cor += 2 * klMistMul() / KL.rate[lv];
  if (st.cor >= 1) { st.cor -= 1; corruptAdd(1, `${KLXD_FN[f - 1]}的紅霧滲進身子`); }
  if (lv >= 4 && !countItem('wg3_lead')) {
    const F = window.KLX_FORCE, r = F && typeof F.shove === 'number' ? F.shove : rnd();
    if (r < KLX.shove) { const d = DIRS.filter(([dx, dy]) => passable(P.x + dx, P.y + dy) && !entAt(P.x + dx, P.y + dy)); if (d.length) { const [dx, dy] = d[Math.floor(rnd() * d.length)]; P.x += dx; P.y += dy; P._path = null; UI.stopAuto(); log('霧一濃，你分不清前後，腳下一歪走偏了一步。（霧引含在舌下就不會）', 'bad'); } }
  }
}
// 狀態列：這一層的霧
{ const ST0 = stirTags; stirTags = function () {
  const s = ST0(); if (!S || !P) return s;
  if (inKlxDun()) { const f = klxF(), r = dunInRest(); return s + `<span class="tag" data-tip="${r ? '清明台：紅霧進不來，侵蝕不漲，霧裡的東西看不見你。' : '帝之下都往下一層紅霧重一級：侵蝕更快、看得更近；第四五層沒含霧引會被霧推偏。百分比是下一點侵蝕的進度。'}" style="color:${r ? '#f0ecd0' : ['#e8b0a0', '#f0907a', '#ff6a5a', '#ff3a3a', '#ff3a3a'][f - 1]}">${r ? '清明台・霧不進來' : '紅霧・' + ['淡', '中', '濃', '血霧', '血霧'][f - 1] + '・' + Math.floor(klSt().cor * 100) + '%'}</span>`; }
  if (inKlxNest()) return s + `<span class="tag" data-tip="鴟巢穴的風每六步換一次向：在繩梯上逆風走不動、順風一步兩格。" style="color:#e8ecf4">風・${klxWind() === 'up' ? '往上吹' : '往下壓'}</span>`;
  return s;
}; }
// 小地圖：下都整塊、巢穴那一條
{ const BM0 = buildMini; buildMini = function () {
  if (!(typeof CUR_MAP === 'string' && CUR_MAP.startsWith('klx'))) return BM0();
  const nest = CUR_MAP === 'klxnest', w = nest ? 80 : DOX + KLXD_SZ.grid[0] * DCW + 2, h = nest ? MH : DOY + KLXD_SZ.grid[1] * DCH_ + 2, [c, g] = mkc(w, h);
  g.fillStyle = '#0a0808'; g.fillRect(0, 0, w, h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const k = K(x, y); if (!SEEN[k]) continue; g.fillStyle = OB[k] === O.DWALL ? (nest ? '#3a3e48' : '#4a5a50') : OB[k] === O.KLX_TAI ? '#fff8d0' : OB[k] === O.KLX_TAG ? '#e8c070' : miniCol(k); g.fillRect(x, y, 1, 1); }
  MINI_BASE = c; MINI_G = g; if (mini.width !== w || mini.height !== h) { mini.width = w; mini.height = h; }
  if (S && P) drawMini();
  if (typeof drawMiniLab === 'function') drawMiniLab();   // 清掉上一張圖的建築字（see.js 的字層）
}; }

/* ---------- 陸吾：不先動手；撞他三條路 ---------- */
const klxLuwu = () => S.ents.find(e => e.mon === 'klx_luwu' && !e.dead);
{ const MT0 = monTurn; monTurn = function (e) {
  if (e.mon === 'klx_luwu' && e.klxCalm) { if (e.hp < e.mhp) { e.klxCalm = 0; klxS().dun.luwu = 1; } else { if (!e.klxSaid && mdist(e, P) <= 4) { e.klxSaid = 1; say(e, '人。你來拿什麼？'); UI.stopAuto(); } return; } }
  return MT0(e);
}; }
{ const TM0 = tryMove; tryMove = function (dx, dy, atk) {
  if (inKlxDun() && !S.over) { const L = klxLuwu(); if (L && L.klxCalm && L.x === P.x + dx && L.y === P.y + dy) { stopHold(); klxLuwuTalk(L); return false; } }
  if (inKlxNest() && !S.over && !S.arrest && dy && GR[K(P.x, P.y)] === G.KLXN_ROPE || inKlxNest() && dy && inb(P.x, P.y + dy) && GR[K(P.x, P.y + dy)] === G.KLXN_ROPE) {
    const w = klxWind(), up = dy < 0;
    if ((w === 'up') !== up && !entAt(P.x, P.y + dy)) { stopHold(); say(P, w === 'up' ? '風從底下往上灌，往下踩不住。' : '風往下壓，爬不上去。'); passTime(1, {}); return false; }
    const r = TM0(dx, dy, atk);
    if (r !== false && GR[K(P.x, P.y)] === G.KLXN_ROPE && passable(P.x, P.y + dy) && !entAt(P.x, P.y + dy) && GR[K(P.x, P.y + dy)] === G.KLXN_ROPE) { P.y += dy; UI.float(P.x, P.y, '順風', '#e8ecf4'); }
    return r;
  }
  return TM0(dx, dy, atk);
}; }
const KLX_QUIZ = [
  ['「這是誰的地方？」', ['破曉軍團的', '帝的', '西王母的'], 1],
  ['「門那邊的霧，是敵人嗎？」', ['是', '不是，是牆', '是神'], 1],
  ['「你身上有這裡的東西嗎？」', ['沒有', '有'], -1]
];
function klxLuwuTalk(L) {
  loreAdd('c_klx_luwu', '下都'); const d = klxS().dun, has = countItem('klx_jade') > 0;
  UI.choice('陸吾', '虎身九尾，人的臉。牠沒有起身，九條尾巴在玉台前慢慢地掃。\n「人。你來拿什麼？」', [
    ['拔刀', () => klxLuwuFight(L, '你拔出了兵器。九條尾巴一齊豎了起來。')],
    ['「我不是來拿東西的。」（答牠三問）', () => klxQuiz(L, 0)],
    [has ? '把下都的玉放回玉台' : '把下都的玉放回玉台（身上沒有）', has ? () => { takeItems('klx_jade', 1); d.jade = 1; const k = OB.findIndex(o => o === O.KLX_ALTAR); if (k >= 0) mapSet(k, O.KLX_ALTAR, 1); log('你把一塊下都的玉放在玉台的凹裡，剛好。', 'good'); klxLuwuOk(L, '「……原樣。」陸吾看了那塊玉很久。「你可以走了。走到哪裡，霧都會讓你一步。」'); } : null],
    ['退開']]);
}
function klxQuiz(L, i) {
  const [q, opts, ok] = KLX_QUIZ[i], right = ok >= 0 ? ok : (countItem('klx_jade') ? 1 : 0);
  UI.choice('陸吾', q, opts.map((a, j) => [a, () => {
    if (j !== right) return klxLuwuFight(L, ok < 0 ? '「說謊。」陸吾的鼻子動了動，聞得到你懷裡那塊玉。九條尾巴一齊豎了起來。' : '陸吾搖了搖頭。九條尾巴一齊豎了起來。');
    if (i < 2) return klxQuiz(L, i + 1);
    if (right === 1) return UI.info('陸吾', '「那就放回去。」牠朝玉台抬了抬下巴。');
    klxLuwuOk(L, '「不拿東西的人，很少走到這裡。」陸吾站起來，讓開了玉台前的路。「去吧。霧會讓你一步。」');
  }]));
}
function klxLuwuFight(L, t) { L.klxCalm = 0; klxS().dun.luwu = 1; log(t, 'bad'); dunAlert(L); L.aw = 1; UI.refresh(); }
function klxLuwuOk(L, t) {
  const s = klxS(); s.dun.luwu = 2; s.luwu = 1; S.ents = S.ents.filter(e => e !== L);
  addItem('klx_leaf', 1); log('陸吾走進霧裡，九條尾巴一條一條隱沒了。玉台上留著一片葉子：不死樹的葉。', 'good');
  log('【陸吾的認可】往後崑崙丘的紅霧對你淡一級。', 'good'); UI.float(P.x, P.y, '陸吾的認可', '#f0e0a0'); loreAdd('c_klx_luwu', '陸吾');
  UI.info('陸吾', t); UI.refresh();
}
KILL_HOOKS.push((e) => {
  if (!e || e.k !== 'mon') return;
  if (e.boss && e.deep && /^klx_/.test(e.mon)) { facRep(e.mon === 'klx_chiwang' ? 'crow' : 'dawn', 3, { klx_kaiming: '過了開明門', klx_luwu: '打倒了陸吾', klx_chiwang: '打下了三身鴟王' }[e.mon]); fameSrc(e.mon === 'klx_chiwang' ? 'boss_m' : 'boss_l'); }
  if (e.mon === 'klx_kaiming' && inKlxDun()) { klxdFS(3).open = 1; loreAdd('c_klx_kaiming', '開明門'); log('開明獸九顆頭一顆一顆垂下去。牠身後的青銅牆裂開，一道玉階往下。', 'good'); dunRebuild(); }
  if (e.mon === 'klx_luwu' && inKlxDun()) { klxS().dun.luwu = 3; loreAdd('c_klx_luwu', '打倒'); log('陸吾倒在玉台前。九條尾巴慢慢不動了。下都很靜。', 'good'); }
  if (e.mon === 'klx_chiwang' && e.clear === 'klxnest') for (const q of S.quests) if (q.klx === 'nest' && q.status === 'active') { q.prog = q.need; q.status = 'done'; log('委託「' + q.title + '」已達成，回三危鴉樁找守樁的烏七交付。', 'good'); }   // 自己記：quest.js 的「clear」會叫你回灰窯鎮
  if (e.mon === 'klx_chiwang' && inKlxNest()) { loreAdd('c_klx_chiwang', '鴟巢穴'); log('三身鴟王的三個身子一齊垂下去，巢頂的風也小了。', 'good'); }
});
// 陸吾的認可：崑崙丘的紅霧對你淡一級（最西那堵照舊）
{ const MF0 = klMistF; klMistF = function (x, y) { const f = MF0(x, y); return f < 5 && S && S.klx && S.klx.luwu ? Math.max(0, f - 1) : f; }; }
// 不死樹葉：倒下的那一刻替你枯一次
{ const PD0 = playerDie; playerDie = function (cause) {
  if (countItem('klx_leaf') && !(typeof tnFight === 'function' && tnFight() && tnFight().on)) { takeItems('klx_leaf', 1); P.hp = Math.max(1, Math.round(maxHp() * .3)); UI.float(P.x, P.y, '不死樹葉', '#a8e0a0'); log(`你眼前一黑——懷裡的不死樹葉一下子枯了，你又站了起來（被${cause}擊倒，生命回到三成）。`, 'good'); UI.refresh(); return; }
  return PD0(cause);
}; }

/* ---------- 鴟巢穴：手蓋一層 ---------- */
const KLXN = { x0: 40, x1: 72, sx0: 52, sx1: 60,
  plats: [[42, 68, 70, 74, G.KLXN_ROCK], [42, 56, 51, 58], [42, 44, 51, 46], [61, 44, 70, 46], [61, 32, 70, 34], [61, 20, 70, 22], [42, 20, 51, 22], [42, 5, 70, 10, G.KLXN_ROCK]],
  ladders: [[46, 59, 67], [44, 47, 55], [68, 35, 43], [63, 23, 31], [46, 11, 19]],
  bridges: [[52, 60, 45], [52, 60, 21]],
  niches: [[42, 57], [42, 45], [70, 45], [70, 33], [61, 33], [70, 21], [42, 21], [42, 7], [70, 7]],
  shiny: [[64, 33], [48, 7], [66, 7]], eggs: [[56, 6], [60, 6]], out: [56, 74],
  mons: [['sw3_chi', 64, 45], ['klx_marten', 48, 57], ['klx_chick', 67, 33], ['klx_chick', 62, 32], ['sw3_chi', 46, 21], ['klx_marten', 58, 7], ['klx_chick', 52, 8], ['klx_chiwang', 56, 8]] };
const klxnCycle = () => Math.floor((S.t - 360) / 1440 / KLX.nreset);
function klxnBuild() {
  const N = MW * MH, n = klxS().nest;
  GR = new Uint16Array(N).fill(G.DROCK); OB = new Uint16Array(N).fill(O.DWALL); ZN = new Int16Array(N).fill(-1); BIN = new Int16Array(N).fill(-1); ROAD = new Uint8Array(N);
  LIGHTS.length = 0;
  const set = (x, y, g, o) => { const k = K(x, y); GR[k] = g; OB[k] = o || 0; };
  for (let y = 4; y <= 75; y++) for (let x = KLXN.sx0; x <= KLXN.sx1; x++) set(x, y, G.KLXN_SHAFT, O.KLX_VOID);   // 深井
  for (const [x0, y0, x1, y1, g] of KLXN.plats) for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) set(x, y, g || G.KLXN_PLANK);
  for (const [x, y0, y1] of KLXN.ladders) for (let y = y0; y <= y1; y++) set(x, y, G.KLXN_ROPE, O.KLX_LADDER);
  for (const [x0, x1, y] of KLXN.bridges) for (let x = x0; x <= x1; x++) set(x, y, G.KLXN_PLANK);
  for (const [x, y] of KLXN.niches) { OB[K(x, y)] = O.KLX_NICHE; }
  for (let y = 5; y < 75; y++) for (let x = KLXN.x0 + 2; x <= KLXN.x1 - 2; x++) { const k = K(x, y); if (GR[k] === G.KLXN_PLANK && !OB[k] && h2(x, y, 6450) < .08) { OB[k] = O.KLX_FEATHERS; OVAR[k] = (h2(x, y, 6451) * 3) | 0; } }
  KLXN.shiny.forEach(([x, y], i) => { OB[K(x, y)] = O.KLX_SHINY; OVAR[K(x, y)] = n.shiny.includes(i) ? 1 : 0; });
  for (const [x, y] of KLXN.eggs) OB[K(x, y)] = O.KLX_EGGS;
  OB[K(...KLXN.out)] = O.KLX_OUT;
}
function klxnInit() {
  for (const [m, x, y] of KLXN.mons) { const e = spawnFoe(m, x, y); Object.assign(e, { dun: 1, grp: 'n' + y, hx: x, hy: y, ri: 1, boss: m === 'klx_chiwang' ? 1 : 0, gold: 0 });
    if (m === 'klx_chiwang') { e.clear = 'klxnest'; e.deep = 1; e.inv.push({ id: 'klx_plume', n: 2 }, lootEq(DLOOT.boss.mid.eq)); e.gold = ri(40, 70); } }
}
MAPS.klxnest = { name: '鴟巢穴', build: klxnBuild, init: klxnInit, key: () => 'klxnest:' + klxS().nest.c, ground: (g) => klxGround(g), tick: (o) => klxnTick(o) };
function klxnEnter() {
  passTime(10, { safe: 1 }); if (S.over || S.arrest) return;
  const n = klxS().nest, c = klxnCycle(); if (n.c !== c) { n.c = c; n.shiny = []; if (S.maps) delete S.maps.klxnest; }
  n.dive = 0; gotoMap('klxnest', KLXN.out[0], KLXN.out[1] - 1);
  log('你從岩縫鑽進東峰的山腹。洞是直上直下的，風從底下往上灌，頭頂一片翅膀的聲音。', 'sys');
}
function klxnOut() { gotoMap('sanwei', KLX.nestAt[0], KLX.nestAt[1] + 1); log('你從鴟巢穴鑽出來，東峰的雪亮得睜不開眼。', 'sys'); save(); UI.refresh(); }
// 風：每六步換一次向；測試鉤 KLX_FORCE.wind
const klxWind = () => { const F = window.KLX_FORCE; if (F && F.wind) return F.wind; const n = S && S.klx ? S.klx.nest.n : 0; return Math.floor(n / KLX.windN) % 2 ? 'down' : 'up'; };
const klxDiveWarn = () => { const n = S && S.klx && S.klx.nest; return !!(n && n.dive && n.dive > S.t - 1); };
const klxHidden = () => OB[K(P.x, P.y)] === O.KLX_NICHE;
// 每刻：數步、鴟俯衝（先嘯一聲，下一步撲；在岩凹裡撲不到）
function klxnTick(o) {
  if (S.over || S.arrest || P._away || (o && o.sleep)) return;
  const n = klxS().nest; n.n++;
  if (!S.ents.some(e => !e.dead && (e.mon === 'sw3_chi' || e.mon === 'klx_chiwang'))) { n.dive = 0; return; }
  const F = window.KLX_FORCE;
  if (n.dive) {
    n.dive = 0;
    if (klxHidden()) { log('一團黑影擦著岩凹撲過去，撲了個空。', 'good'); return; }
    const d = ri(KLX.dmg[0], KLX.dmg[1]); P.hp -= d; UI.float(P.x, P.y, '-' + d, '#ff7a6b'); edgeFlash('rgba(30,20,40,.6)'); log(`鴟從頭頂俯衝下來，爪子抓過你的肩（生命 −${d}）。`, 'bad'); UI.stopAuto();
    if (P.hp <= 0) playerDie('俯衝的鴟');
    return;
  }
  if ((F && F.dive) || n.n % KLX.diveEvery === 0) { n.dive = S.t; log('頭頂一聲尖嘯——地上一團黑影越來越大！（躲進岩凹）', 'bad'); UI.stopAuto(); }
}
Object.assign(ODEF[O.KLX_NEST], {
  use() { UI.choice('鴟巢穴', '東峰腳下一道黑洞，洞口掛著羽毛，一地白糞。往裡看是直上直下的一口井，風從裡頭往外吹。\n\n（洞裡有繩梯：逆風爬不動、順風一步兩格。鴟會從上面撲下來，躲進岩凹。七天換一輪。）', [...xsIn('鑽進去', klxnEnter), ['離開']]); },
  hint() { return { how: '撞上去', act: '進鴟巢穴', t: '', st: '風大、鴟多', off: false }; }
});
Object.assign(ODEF[O.KLX_LADDER], { hint() { return { how: '走上去', act: '爬繩梯', t: '', st: klxWind() === 'up' ? '風往上：上快、下不去' : '風往下：下快、上不去', off: false }; } });
// 亮東西堆：別處的特產、銀子；第一堆裡有鴉樁的卷筒
Object.assign(ODEF[O.KLX_SHINY], {
  use(x, y, k) {
    const n = klxS().nest, i = KLXN.shiny.findIndex(([a, b]) => a === x && b === y); if (i < 0 || n.shiny.includes(i)) return UI.info('亮東西堆', '翻過了，剩些碎瓷片。');
    if (dangerNear()) return log('鴟還在附近，翻不了。', 'bad');
    n.shiny.push(i); mapSet(k, O.KLX_SHINY, 1);
    const pool = []; for (const id in MAPS) { const M = MAPS[id]; if (M.spec && M.region && M.region !== 'kunlun') for (const it of M.spec) if (ITEMS[it] && ITEMS[it].t !== 'weapon') pool.push(it); }
    const got = [pick(pool), pick(pool)].filter(Boolean); got.forEach(id => addItem(id, 1)); const g = ri(8, 20); P.gold += g;
    if (i === 0 && !(klxS().q.nestScroll)) { addItem('klx_scroll', 1); klxS().q.nestScroll = 1; }
    log(`你翻開鴟撿回來的亮東西：${got.map(id => ITEMS[id].n).join('、')}，還有 ${g} 兩散錢${i === 0 ? '，和一只封著黑蠟的竹筒——鴉樁的卷筒' : ''}。`, 'good'); UI.refresh();
  },
  hint(k) { return { how: '撞上去', act: '翻亮東西', t: '', st: OVAR[k] ? '翻過了' : '鴟愛撿亮的', off: !!OVAR[k] }; }
});
Object.assign(ODEF[O.KLX_NICHE], { hint() { return { how: '走上去', act: '躲進岩凹', t: '', st: '鴟撲不到', off: false }; } });

/* ---------- 外面：崑崙丘口後的青銅門、三危東峰腳的洞口 ---------- */
{ const B0 = MAPS.kunlun.build; MAPS.kunlun.build = function () {
  const r = B0.apply(this, arguments), [dx, dy] = KLX.door;
  for (let y = dy - 1; y <= dy + 2; y++) for (let x = dx - 1; x <= dx + 2; x++) { const k = K(x, y); if (OB[k] && OB[k] !== O.KL_MIST && !NODE_AT[k]) OB[k] = 0; }
  OB[K(dx, dy)] = O.KLX_DOOR; OB[K(dx + 1, dy)] = O.WIDE;
  return r;
}; }
MAPS.kunlun.marks.push(['帝之下都', KLX.door[0], KLX.door[1] - 3]);
{ const B0 = MAPS.sanwei.build; MAPS.sanwei.build = function () {
  const r = B0.apply(this, arguments), [nx, ny] = KLX.nestAt;
  for (let y = ny; y <= ny + 2; y++) for (let x = nx - 1; x <= nx + 1; x++) { const k = K(x, y); if (OB[k] === O.SW3_PINE || OB[k] === O.ROCK) OB[k] = 0; }
  OB[K(nx, ny)] = O.KLX_NEST;
  return r;
}; }
MAPS.sanwei.marks.push(['鴟巢穴', KLX.nestAt[0], KLX.nestAt[1] - 2]);

/* ---------- 委託：校尉要上一隊的木牌；烏七要鴟王倒下（卷筒另謝） ---------- */
const KLX_Q = {
  tags: { giver: 'kl_capt', kind: 'collect', item: 'klx_tag', need: 5, reward: 150, title: '上一隊的木牌', where: '崑崙丘口・帝之下都', ask: '「上一隊五個人進了下都，一個也沒出來。他們一層留一塊牌子。帶回來，我好寫進名冊。」' },
  nest: { giver: 'sw3_post', kind: 'klxclear', enemy: 'klx_chiwang', dun: 'klxnest', need: 1, reward: 120, title: '清鴟巢穴', where: '三危東峰・鴟巢穴', ask: '「東峰山腹那窩鴟，王是三個身子的。牠從樁上叼走了一只卷筒。打下牠，卷筒找回來另有謝。」' }
};
const klxQ = (id) => S.quests.find(q => q.klx === id && q.status !== 'claimed');
const klxQReady = (q) => q.status === 'done' || (q.status === 'active' && q.kind === 'collect' && countItem(q.item) >= q.need);
function klxQTake(id) {
  const D = KLX_Q[id]; if (klxQ(id)) return;
  const q = { id: 'klxq' + (++S.uid), klx: id, town: 'huiyao', giver: D.giver, kind: D.kind, enemy: D.enemy, item: D.item, dun: D.dun, need: D.need, prog: 0, fixed: false, status: 'active', taken: day(), reward: D.reward, fm: 1, title: D.title, where: D.where };
  S.quests.push(q); log(`接下委託：${D.title}。`, 'sys'); UI.refresh(); return D.ask;
}
function klxQClaim(id) {
  const q = klxQ(id); if (!q || !klxQReady(q)) return '「還沒好。」';
  if (q.kind === 'collect') takeItems(q.item, q.need);
  q.status = 'claimed'; P.gold += q.reward; S.stats.bounties = (S.stats.bounties || 0) + 1; gainProf('yi', 4);
  let t = '';
  if (id === 'tags') { facRep('dawn', 3, '帶回上一隊的木牌'); klxS().q.tags = (klxS().q.tags || 0) + 1; t = '校尉把五塊木牌一塊塊排在石上，念了番號。「……寫進名冊。歸期那一欄，寫今天。」'; }
  else { facRep('crow', 3, '清了鴟巢穴'); t = '「好。」烏七朝東峰看了一眼。'; }
  log(`交付委託「${q.title}」，得銀 ${q.reward} 兩。`, 'good'); UI.refresh(); return t;
}
Object.assign(HB, { klx_q: ['ui_quest', '委託'], klx_scroll: ['scroll', '交卷筒'] });
WK_TALK.push((e) => {
  const o = [];
  for (const id in KLX_Q) { if (e.def !== KLX_Q[id].giver) continue; const q = klxQ(id);
    o.push({ act: 'klx_q', arg: id, label: q ? '交：' + q.title : '委託：' + KLX_Q[id].title, extra: q ? (klxQReady(q) ? '好了' : q.kind === 'collect' ? `木牌 ${countItem(q.item)}／${q.need}` : '鴟王還在') : `${KLX_Q[id].reward} 兩`, dis: !!q && !klxQReady(q) }); }
  if (e.def === 'sw3_post' && countItem('klx_scroll')) o.push({ act: 'klx_scroll', label: '交還卷筒', extra: '鴉樁被叼走的', dis: false });
  return o;
});
Object.assign(WK_ON, {
  klx_q(e) { const id = Object.keys(KLX_Q).find(i => KLX_Q[i].giver === e.def); if (!id) return; this.line = klxQ(id) ? klxQClaim(id) : klxQTake(id); },
  klx_scroll() { takeItems('klx_scroll', countItem('klx_scroll')); facRep('crow', 2, '找回鴉樁的卷筒'); addItem('sw3_ink', 1); this.line = '烏七摸了摸筒口的黑蠟，蠟沒破。「……沒拆過。」他遞給你一瓶密寫藥水。'; UI.refresh(); }
});
// 達成的橫幅：遠方沒有鎮，寫「回灰窯鎮」會騙人；寫給委託的人在哪
{ const FH0 = feelHandIn; feelHandIn = function (q) { if (!q || !q.klx) return FH0(q); const g = DEF[q.giver]; return `委託達成：回${q.klx === 'nest' ? '三危鴉樁' : '崑崙丘口'}・找${g ? g.n : '委託的人'}交付`; }; }
