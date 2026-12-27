'use strict';
/* V2-UD 東山的兩座地城（前綴 dsx_；存檔 S.dsx）。
 * 十二神道（廢廟群・空桑古廟供桌旁的石板底下；照 dun_tomb.js，中型 9×5 三層、七天換一輪）：
 *   只有這裡才有：前兩層各有一尊守關的神像坐在下樓的石門前。門是「供開的」：供台上放對了那位神愛的東西，門開、神賜一尊小像；
 *   放錯了，神像下座（一場硬仗），打贏門也開，但沒有小像。線索：入口房的壁畫（這尊神管什麼）、門邊的神碑（愛什麼、忌什麼）；
 *   愛的東西那一層的箱子裡有一份，偷供品的山魈身上也有一份，外面也買得到。
 *   第三層是無名神（臉被鑿掉的像）：可以打；也可以三層各找一片殘碑，在第三層入口的碑座拼起來念出祂的名字，祂就坐回去（算清了，另有獎）。
 *   怪：香灰人、山魈、被棄的神像（廢廟群的 ds_idol）；下座的守關神；首領無名神（唸咒、吸、重擊）。
 *   委託：十二祀社的社正當面給（清十二神道）。
 * 水府（鎮東城外無皋村海邊的岩縫；手繪的一層，十天換一輪）：
 *   只有這裡才有：水位跟著鎮東的天走。下雨水高：水道要游（慢、不能打、會冷），但游得到高台（北邊的箱子、往大鯢窩的近路）；
 *   晴天水低：水道是泥，走得快，摸得到水底的蚌，但高台搆不著。水閘扳一下，北邊那一區（蚌床與北高台）的水位跟外面反過來。
 *   怪：水蛭群、洞螺、水匪的殘黨；首領大鯢。獎：水匪的贓物（還給天星商號掌櫃）、避水蓑（游水不冷，蓑衣的上位）、府珠。
 *   委託：屯田校尉當面給（清水府）。
 * S.dsx = { sd { s, c, g {層: 0 封著／1 供開／'f' 下座中／2 打開}, frag {層: 1}, named, boss, q }, sf { c, gate, clam {k: 輪} } }。
 * 測試鉤：window.DSX_FORCE = { sdGod: [層一的神, 層二的神] }。 */
function dsxS() {
  const s = S.dsx || (S.dsx = {});
  if (!s.sd) s.sd = { s: (rnd() * 1e9) | 0, c: -1, g: {}, frag: {}, named: 0, boss: 0 };
  if (!s.sf) s.sf = { c: -1, gate: 0, clam: {} };
  return s;
}
const dsxF = (k) => (window.DSX_FORCE || {})[k];

/* ---------- 物品、敵人 ---------- */
Object.assign(ITEMS, {
  dsx_vessel: { n: '古供器', t: 'valuable', v: 40, w: 2, ic: 'dsx_vessel', desc: '神道裡供桌上的青銅豆，綠鏽底下還看得到雲紋。值錢，賣給識貨的。' },
  dsx_loot: { n: '水匪的贓物', t: 'goods', v: 18, w: 2, ic: 'dsx_loot', desc: '油布包著的一包：銀鐲、印章、一本帳。帳上蓋著鎮東天星商號的印——是被劫的那船貨。' },
  dsx_shuiyi: { n: '避水蓑', t: 'armor', v: 45, w: 2, slot: 'head', armor: 2, ac: 'light', ic: 'dsx_shuiyi', desc: '水府高台上一只箱子裡的蓑衣，棕絲裡編著魚鱗。雨天不淋濕；下水游也不冷。' },
  dsx_pearl: { n: '府珠', t: 'valuable', v: 26, w: 0, gift: 8, ic: 'dsx_pearl', desc: '水府蚌床裡摸出來的珠，帶一點青光。晴天水退了才摸得到。' }
});
for (let i = 0; i < 12; i++) {
  const br = DS_BR[i], Gd = DS_GOD[br], id = 'dsx_fig_' + br;
  ITEMS[id] = { n: Gd[0] + '神小像', t: 'goods', v: 20, w: 1, ic: id, desc: `十二神道裡${dsxGodN(br)}賜的小陶像。帶在身上：${Gd[4]}。一次只帶一尊才靈，帶兩尊就都不靈了。` };
  ICON_FIX[id] = dsxFigIcon(i);
}
function dsxGodN(br) { return DS_GOD[br][0] + '位' + DS_GOD[br][1] + '神'; }
// 小像的加成：身上只有一種小像才算（接在 affixSum）
const dsxFig = () => { if (!P || !P.inv) return null; const f = [...new Set(P.inv.filter(it => /^dsx_fig_/.test(it.id)).map(it => it.id.slice(8)))]; return f.length === 1 ? f[0] : null; };
{ const AS0 = affixSum; affixSum = function (k) { const b = S && dsxFig(); return AS0(k) + (b && DS_GOD[b][2] === k ? DS_GOD[b][3] : 0); }; }
Object.assign(SHL_DATA.ENEMIES, {
  dsx_ash: { name: '香灰人', g: '灰', lv: 34, hp: 50, dmg: [6, 10], spd: 8, armor: 2, pat: ['atk', 'atk', 'poison'], verbs: { poison: '撲了你一臉香灰' }, skin: [0, 0], meat: [0, 0] },
  dsx_xiao: { name: '山魈', g: '魈', lv: 36, hp: 56, dmg: [7, 11], heavy: [15, 20], spd: 13, armor: 2, beast: true, pat: ['atk', 'bleed', 'charge', 'atk'], skin: [1, 1], meat: [1, 1] },
  dsx_sdgod: { name: '下座的守關神', g: '神', lv: 42, hp: 150, dmg: [10, 15], heavy: [24, 32], spd: 5, armor: 10, pat: ['guard', 'atk', 'charge', 'atk'], skin: [0, 0], meat: [0, 0] },
  dsx_wuming: { name: '無名神', g: '無', lv: 48, hp: 230, dmg: [11, 16], heavy: [26, 34], spd: 7, armor: 8, boss: true, pat: ['atk', 'chant', 'guard', 'heavy', 'drain', 'atk'],
    spell: { name: '無名之問', dmg: [16, 22] }, verbs: { drain: '把你的名字吸走了一點' }, silver: [30, 50], skin: [0, 0], meat: [0, 0] },
  dsx_leech: { name: '水蛭群', g: '蛭', lv: 30, hp: 30, dmg: [4, 7], spd: 9, armor: 0, beast: true, pat: ['drain', 'atk', 'drain'], skin: [0, 0], meat: [0, 0] },
  dsx_snail: { name: '洞螺', g: '螺', lv: 32, hp: 44, dmg: [5, 8], spd: 4, armor: 12, beast: true, pat: ['guard', 'atk', 'guard', 'heavy'], heavy: [12, 16], skin: [0, 0], meat: [1, 1] },
  dsx_ni: { name: '大鯢', g: '鯢', lv: 46, hp: 200, dmg: [10, 15], heavy: [24, 30], spd: 9, armor: 5, beast: true, boss: true, pat: ['atk', 'bleed', 'charge', 'guard', 'atk'], silver: [20, 40], skin: [2, 3], meat: [3, 4] }
});
// 打倒首領：fac.js 照 DUNGEONS[e.clear].risk 給武名、破曉記「清了古窯」——登記兩座的風險，名目換成這裡的
SHL_DATA.DUNGEONS.dsxsd = { name: '十二神道', size: 'm', risk: '中', boss: { foes: ['dsx_wuming'] } };
SHL_DATA.DUNGEONS.dsxsf = { name: '無皋水府', size: 's', risk: '中', boss: { foes: ['dsx_ni'] } };
{ const FR0 = facRep; facRep = function (f, n, why) { if (why === '清了古窯' && S && /^dsxs[df]/.test(mapId())) why = mapId().startsWith('dsxsd') ? '清了十二神道' : '清了水府'; return FR0.apply(this, [f, n, why].concat([].slice.call(arguments, 3))); }; }
Object.assign(FOE_SPR, { dsx_ash: { dsx: 'ash' }, dsx_xiao: { dsx: 'xiao' }, dsx_sdgod: { dsx: 'god' }, dsx_wuming: { dsx: 'wuming' }, dsx_leech: { dsx: 'leech' }, dsx_snail: { dsx: 'snail' }, dsx_ni: { dsx: 'ni' } });
Object.assign(THREAT, { dsx_xiao: ['（抱著供果咯咯笑）', '（齜牙）'], dsx_wuming: ['……你叫什麼名字？', '我也有過名字。'] });
Object.assign(SHL_LORE.CODEX, {
  c_dsx_shier: { cat: '地理', title: '十二神道', text: '廢廟群底下連著一條神道，十二位神的像一尊一尊守著石門。門不是推開的，是供開的：每位神愛一樣東西、忌一樣東西。最底下坐著一尊臉被鑿掉的像。' },
  c_dsx_sui: { cat: '地理', title: '司歲', text: '十二神原本是十三位。第十三位管一年的頭和尾，叫「司歲」。後來人只按月上香，年頭年尾沒人拜，祂的臉就被鑿了，名字刻在三塊碑上，碑也斷了。' },
  c_dsx_shuifu: { cat: '地理', title: '水府', text: '無皋村海邊的岩縫底下是一座水府：雨天水漲、晴天水退，裡頭的路跟著天換。大鯢住在最裡面，水匪把這裡當窩。' }
});

/* ===================== 十二神道 ===================== */
const DSX_SD = { reset: 7, fn: ['前殿神道', '中殿神道', '無名殿'], in: [38, 26], out: [38, 27],
  pool: { 1: [['dsx_ash'], ['ds_idol'], ['dsx_ash', 'dsx_ash']], 2: [['dsx_ash', 'dsx_xiao'], ['ds_idol', 'dsx_ash'], ['dsx_xiao']], 3: [['dsx_ash', 'dsx_ash'], ['ds_idol', 'dsx_xiao']] } };
// 每位神愛的、忌的（愛的放對了門開；碑上兩樣都刻）、管的事（壁畫）
const DSX_LIKE = {
  yin: ['meat', 'berry', '山裡的力氣，獵人出門前拜祂'], mao: ['ds_herb', 'meat', '腳程，趕路的人拜祂'], chen: ['wine', 'salt', '雨水與命數，旱年整村來拜'],
  si: ['egg', 'ds_xiang', '傷口與毒，郎中拜祂'], wu: ['zd_mi', 'wine', '馱運，挑夫與馬夫拜祂'], wei: ['fsg_leaf', 'meat', '歇息，夜裡睡不著的人拜祂'],
  shen: ['berry', 'salt', '眼力，弓手與賊都拜祂'], you: ['bread', 'egg', '收成，採藥的拜祂'], xu: ['ration', 'ds_herb', '守門，看家的拜祂'],
  hai: ['zd_tuan', 'meat', '肉身，病好的人來還願'], zi: ['ds_cake', 'ds_xiang', '靈覺，夜裡趕路的拜祂'], chou: ['zd_cha', 'meat', '心志，讀書人拜祂']
};
const sdCycle = () => Math.floor((S.t - 360) / 1440 / DSX_SD.reset);
const sdSt = () => dsxS().sd;
const sdF = () => +mapId().slice(5);
// 這一輪兩扇門的神（同一輪固定）
function sdGod(f) { return sdGodC(sdSt().c, f); }
function sdGodC(c, f) { const fo = dsxF('sdGod'); if (fo && fo[f - 1]) return fo[f - 1]; return DS_BR[Math.floor(h2(c, f, sdSt().s % 99991) * 12)]; }
const SDF = {};
function sdLayout(f) {
  const t = sdSt(), key = t.s + ':' + t.c + ':' + f; if (SDF[f] && SDF[f].key === key) return SDF[f];
  const Z = SHL_DATA.DUN_SIZE.m, t1 = DLOOT[DLOOT.size.m[f - 1]], t2 = DLOOT[DLOOT.cap.m];
  const F = SHL_DUNGEN.gen({ w: Z.grid[0], h: Z.grid[1], open: Z.open, loop: Z.loop, minMain: Z.minMain, pool: DSX_SD.pool[f], nMon: 5, minFromUp: DMON.minFromUp,
    boss: f === 3 ? ['dsx_wuming'] : null, next: false, modeOf,
    content: { chest: 1, elite: 0, event: 1, gather: 0, trap: 1, rest: 0, lockP: 0, upP: DCH.upP, eqP: DCH.eqP, loot: t1.eq, lootUp: t2.eq,
      silver: t1.silver, mats: t1.mats.filter(([id]) => ITEMS[id]), rare: t1.rare, rareUp: t2.rare, events: xsEvs('dong', f, t.s + t.c), traps: [XS_TRAP.dong], gatherList: [], fixed: [{ floor: f, kind: 'slot', slot: 'frag' }] } },
  (i) => h2(i, f * 7919 + t.c, t.s));
  F.key = key; F.t1 = t1; F.t2 = t2; return (SDF[f] = F);
}
const cellBase = (c) => [DOX + c[0] * DCW, DOY + c[1] * DCH_];
// 守門房的擺設：門在房中間（下樓梯的位置），神像、供台在右上，碑在左上
const sdGateAt = (f) => { const [bx, by] = cellBase(sdLayout(f).down); return { door: [bx + 4, by + 3], god: [bx + 5, by + 1], offer: [bx + 5, by + 2], stele: [bx + 2, by + 1] }; };
const sdUpAt = (f) => { const [bx, by] = cellBase(sdLayout(f).up); return { mural: [bx + 5, by + 1], name: [bx + 2, by + 1] }; };
const sdFragK = (f) => { const rm = sdLayout(f).rooms.find(r => r.k === 'slot'); return rm ? chestK(rm) : -1; };
function sdBuild(f) {
  const t = sdSt(), F = sdLayout(f), N = MW * MH, hs = (x, y, s) => h2(x, y, t.s + f * 31 + s);
  GR = new Uint16Array(N).fill(G.DROCK); OB = new Uint16Array(N).fill(O.DWALL); ZN = new Int16Array(N).fill(-1); BIN = new Int16Array(N).fill(-1); ROAD = new Uint8Array(N);
  LIGHTS.length = 0;
  const dig = (x, y, room) => { const k = K(x, y); if (OB[k] === 0 && GR[k] === G.KBRICK) return; OB[k] = 0; GR[k] = room ? G.KBRICK : G.ASH; };
  for (let c = 0; c < F.w * F.h; c++) {
    const bx = DOX + (c % F.w) * DCW, by = DOY + ((c / F.w) | 0) * DCH_;
    if (F.cell[c] === '2') for (let y = 1; y <= 5; y++) for (let x = 1; x <= 6; x++) { if ((x === 1 || x === 6) && (y === 1 || y === 5) && hs(bx + x, by + y, 2) < .4) continue; dig(bx + x, by + y, 1); }
    if (F.cell[c] !== '0') dig(bx + 4, by + 3, 0);
    if (F.link[c] & 1) for (let x = 4; x <= DCW + 4; x++) dig(bx + x, by + 3, 0);
    if (F.link[c] & 2) for (let y = 3; y <= DCH_ + 3; y++) dig(bx + 4, by + y, 0);
  }
  const put = (p, o, v) => { const k = K(p[0], p[1]); OB[k] = o; if (v !== undefined) OVAR[k] = v; else delete OVAR[k]; if (GR[k] === G.DROCK) GR[k] = G.KBRICK; };
  put(cellXY(F.up), O.DYUP);
  const U = sdUpAt(f);
  if (f < 3) {
    const A = sdGateAt(f), br = sdGod(f), gi = DS_BR.indexOf(br), st = t.g[f] || 0;
    put(U.mural, O.DSX_MURAL, gi);
    put(A.door, st === 1 || st === 2 ? O.DYDN : O.DSX_SDDOOR); put(A.god, O.DSX_GOD, st === 0 || st === 1 ? gi : 12); put(A.offer, O.DSX_OFFER, st === 1 ? 1 : st ? 2 : 0); put(A.stele, O.DSX_SDSTELE);
  } else put(U.name, O.DSX_SDSTELE);
  const fk = sdFragK(f); if (fk >= 0) { OB[fk] = O.DSX_FRAG; OVAR[fk] = t.frag[f] ? 1 : 0; }
  for (const rm of F.rooms) if (rm.k === 'chest') OB[chestK(rm)] = O.CHEST;
  // 擺設：房裡靠牆的蒲團與倒了的香爐
  for (let c = 0; c < F.w * F.h; c++) {
    if (F.cell[c] !== '2') continue; const bx = DOX + (c % F.w) * DCW, by = DOY + ((c / F.w) | 0) * DCH_;
    for (const [x, y] of [[1, 5], [6, 5], [3, 5]]) { const k = K(bx + x, by + y); if (!OB[k] && GR[k] === G.KBRICK && hs(bx + x, by + y, 3) < .22) { OB[k] = hs(bx, by, 4) < .5 ? O.DS_MAT : O.DS_CENSER; OVAR[k] = OB[k] === O.DS_CENSER ? 2 : 1; } }
  }
}
function sdInit(f) {
  const F = sdLayout(f), t = sdSt();
  for (const m of F.mons) {
    const [hx, hy] = cellXY(m.home), route = m.mode === 'patrol' && m.route ? m.route.map(cellXY) : null;
    m.foes.forEach((id, i) => {
      const p = i ? freeNear(hx, hy) : [hx, hy]; if (!p) return;
      if (m.boss && t.named) return;   // 名字念出來了：無名神坐回去，不再起來
      const e = spawnFoe(id, p[0], p[1]); Object.assign(e, { dun: 1, grp: m.g, hx: p[0], hy: p[1], ri: 1, boss: m.boss ? 1 : 0, gold: e.gold || 0 });
      if (route) e.route = route;
      if (id === 'dsx_xiao' && f < 3) e.inv.push({ id: DSX_LIKE[sdGod(f)][0], n: 1 });   // 山魈偷的供品
      if (!i && m.boss) { const B = DLOOT.boss.mid; e.inv.push(lootEq(B.eq), { id: 'dsx_vessel', n: 1 }); e.gold += ri(B.silver[0], B.silver[1]); e.clear = 'dsxsd'; }
    });
  }
  for (const rm of F.rooms) {
    if (rm.k !== 'chest') continue; const d = rm.d, items = [{ id: 'gold', n: d.silver }];
    if (d.eq) items.push(lootEq(d.top ? F.t2.eq : F.t1.eq)); else if (d.mat) items.push(chestMat(d.mat));
    if (f < 3) items.push({ id: DSX_LIKE[sdGod(f)][0], n: 1 });   // 這一層的神愛的東西，多半這一層找得到
    if (f === 3) items.push({ id: 'dsx_vessel', n: 1 });
    S.cont[chestK(rm)] = { items, lock: 0, lock0: 0, z: -1, free: 0, holy: 0, evid: 0 };
  }
  if ((t.g[f] === 'f') && !S.ents.some(e => e.dsxGate === f && !e.dead)) sdRise(f, 1);
}
for (const f of [1, 2, 3]) MAPS['dsxsd' + f] = { name: '十二神道・' + DSX_SD.fn[f - 1], build: () => sdBuild(f), init: () => sdInit(f), key: () => 'dsxsd:' + sdSt().s + ':' + sdSt().c + ':' + f };

/* ---------- 進出 ---------- */
function sdEnter() {
  passTime(10, { safe: 1 }); if (S.over || S.arrest) return;
  const t = sdSt(), c = sdCycle();
  if (t.c !== c) { t.c = c; t.g = {}; t.frag = {}; t.named = 0; t.boss = 0; if (S.maps) for (const g of [1, 2, 3]) delete S.maps['dsxsd' + g]; }
  gotoMap('dsxsd1', ...cellXY(sdLayout(1).up));
  log('你順著石階下到十二神道。青石牆上一條褪色的壁畫，一路往黑裡去。', 'sys');
  if (!lightVal()) log('四下漆黑，只看得見身邊兩格。', 'bad');
}
function sdOut() { gotoMap('miaoqun', ...DSX_SD.out); log('你爬回空桑古廟。殿裡的神像還是半閉著眼。', 'sys'); save(); UI.refresh(); }

/* ---------- 供台、神像、壁畫、碑、殘碑 ---------- */
function sdOfferMenu(f) {
  const t = sdSt(), st = t.g[f] || 0, br = sdGod(f), n = dsxGodN(br);
  if (st === 1 || st === 2) return UI.info('供台', st === 1 ? `${n}收了供品，石門開了。` : '供台翻倒在地上，石門開著。');
  if (st === 'f') return UI.info('供台', `${n}下了座，正朝你走來！`);
  const can = P.inv.filter(it => ITEMS[it.id] && ['food', 'material', 'goods', 'valuable'].includes(ITEMS[it.id].t) && !/^dsx_fig_/.test(it.id));
  const ids = [...new Set(can.map(it => it.id))].slice(0, 9);
  UI.choice('供台', `${n}坐在石門前，眼睛半閉。供台上一只空的青銅豆。\n放對了東西，門就開；放錯了，神像會下座。`,
    ids.map(id => [`供上${ITEMS[id].n}`, () => sdOffer(f, id)]).concat([['先不供（去看看壁畫與碑）']]));
}
function sdOffer(f, id) {
  const t = sdSt(), br = sdGod(f), A = sdGateAt(f); if (t.g[f]) return;
  takeItems(id, 1); passTime(5, { safe: 1 });
  if (id === DSX_LIKE[br][0]) {
    t.g[f] = 1; mapSet(K(...A.door), O.DYDN); mapSet(K(...A.offer), O.DSX_OFFER, 1);
    addItem('dsx_fig_' + br, 1); UI.float(A.god[0], A.god[1], '門開了', '#e8d890');
    log(`你把${ITEMS[id].n}供在豆裡。${dsxGodN(br)}的眼睛睜開了一線——石門往兩邊滑開。供台上多了一尊小陶像。（${ITEMS['dsx_fig_' + br].n}）`, 'good');
    if (f === 1) loreAdd('c_dsx_shier', '十二神道');
  } else { log(`你把${ITEMS[id].n}供在豆裡。石頭磨著石頭的聲音——${dsxGodN(br)}從座上站了起來！`, 'bad'); sdRise(f); }
  UI.refresh();
}
function sdRise(f, quiet) {
  const t = sdSt(), A = sdGateAt(f); t.g[f] = 'f';
  if (CUR_MAP === 'dsxsd' + f) { mapSet(K(...A.god), O.DSX_GOD, 12); mapSet(K(...A.offer), O.DSX_OFFER, 2); }
  const p = freeNear(A.god[0] - 1, A.god[1] + 1) || [A.god[0] - 2, A.god[1]];
  const e = spawnFoe('dsx_sdgod', p[0], p[1]); Object.assign(e, { dun: 1, grp: 'g' + f, hx: p[0], hy: p[1], dsxGate: f, aw: quiet ? 0 : 1 });
  if (!quiet) { UI.emote(e, '!'); UI.stopAuto(); }
}
KILL_HOOKS.push((e) => {
  if (e.dsxGate && S.dsx) { const f = e.dsxGate; sdSt().g[f] = 2; if (CUR_MAP === 'dsxsd' + f) mapSet(K(...sdGateAt(f).door), O.DYDN); log('守關的神像碎在地上。石門沒了神守著，推得開了。', 'good'); }
  if (e.mon === 'dsx_wuming' && S.dsx) { sdSt().boss = 1; loreAdd('c_dsx_shier', '十二神道'); log('無名神倒下了。那張鑿平的臉朝著你，像在等你說一句什麼。', 'good'); }
  if (e.mon === 'dsx_ni' && S.dsx) { loreAdd('c_dsx_shuifu', '水府'); log('大鯢翻了個身沉進水裡，再沒起來。水府靜了。', 'good'); }
});
Object.assign(ODEF[O.DSX_OFFER], { use() { sdOfferMenu(sdF()); }, hint() { const s = S.dsx && sdSt().g[sdF()]; return { how: '撞上去', act: '上供', t: '', st: s ? '門開了' : '放對了門開、放錯了神像下座', off: !!s }; } });
Object.assign(ODEF[O.DSX_GOD], {
  use(x, y, k) { const v = OVAR[k] | 0; if (v === 12) return UI.info('空了的石座', '石座上一圈印子，神像下座了。'); UI.info('守關的神像', `${dsxGodN(DS_BR[v])}。石刻的眼睛半閉著，像在等什麼。\n前面的供台上一只空的青銅豆。`); },
  hint() { return { how: '撞上去', act: '看神像', t: '', st: '', off: false }; }
});
Object.assign(ODEF[O.DSX_MURAL], {
  use(x, y, k) { const br = DS_BR[OVAR[k] | 0]; UI.info('壁畫', `褪了色的一面畫：一位${DS_GOD[br][1]}頭的神，底下跪著一群人。\n畫旁的字還認得：「${DS_GOD[br][0]}神，管${DSX_LIKE[br][2]}。」\n（這一層守門的就是祂。愛什麼、忌什麼，門邊的碑上刻著。）`); },
  hint() { return { how: '撞上去', act: '看壁畫', t: '', st: '這一層守門的神', off: false }; }
});
Object.assign(ODEF[O.DSX_SDSTELE], {
  use() {
    const f = sdF(); if (f === 3) return sdNameStele();
    const br = sdGod(f), L = DSX_LIKE[br];
    UI.info('神碑', `「${dsxGodN(br)}・供例」\n愛${ITEMS[L[0]].n}。忌${ITEMS[L[1]].n}。\n供錯了，神不受，起身送客。`);
  },
  hint() { const f = S && mapId().startsWith('dsxsd') ? sdF() : 0; return { how: '撞上去', act: f === 3 ? '拼碑・念名字' : '讀碑', t: '', st: f === 3 ? '三片殘碑' : '愛什麼、忌什麼', off: false }; }
});
Object.assign(ODEF[O.DSX_SDDOOR], { use() { UI.info('石門', '兩扇青石門關得嚴嚴的，推不動。門前的神像不點頭，門是不會開的。'); }, hint() { return { how: '撞上去', act: '看石門', t: '', st: '上供或打倒神像', off: true }; } });
Object.assign(ODEF[O.DSX_FRAG], {
  use(x, y, k) {
    const t = sdSt(), f = sdF(); if (t.frag[f]) return UI.info('碑座', '殘碑已經被你拿走了。');
    t.frag[f] = 1; mapSet(k, O.DSX_FRAG, 1); const n = Object.keys(t.frag).length;
    log(`你把半截殘碑抱起來。斷口上刻著一個字的${['頭', '身', '尾'][f - 1]}，描過金。（殘碑 ${n}／3）${n === 3 ? '三片都齊了：拿到無名殿入口的碑座去拼。' : ''}`, 'good'); UI.refresh();
  },
  hint(k) { return { how: '撞上去', act: '拿殘碑', t: '', st: OVAR[k] ? '拿過了' : '無名神的名字', off: !!OVAR[k] }; }
});
function sdNameStele() {
  const t = sdSt(), n = Object.keys(t.frag).length;
  if (t.named) return UI.info('碑座', '三片殘碑拼在座上：「司歲」。殿裡很靜。');
  if (t.boss) return UI.info('碑座', '一座空的碑座。無名神已經倒下了。');
  if (n < 3) return UI.info('碑座', `一座空的碑座，上頭三道斷口。三層裡各有一片殘碑（你有 ${n}／3）。\n拼齊了，念出祂的名字。`);
  UI.choice('碑座', '三片殘碑拼起來，是兩個字。殿裡那尊沒有臉的像轉過頭來。', [['念出名字：「司歲」', () => {
    t.named = 1; const b = S.ents.find(e => e.mon === 'dsx_wuming' && !e.dead);
    if (b) { b.dead = 1; b.hp = 0; S.ents.splice(S.ents.indexOf(b), 1); }
    for (const q of S.quests) if (q.dun === 'dsxsd' && q.status === 'active') { q.prog = q.need; q.status = 'done'; log('委託「' + q.title + '」已達成，回去找給你委託的人。', 'good'); }
    addItem('dsx_vessel', 1); P.gold += 30; loreAdd('c_dsx_sui', '念出無名神的名字');
    log('「司歲。」你念出來的時候，殿裡的燭火一齊亮了一下。那尊像坐回座上，臉上像多了一點什麼。供桌下滾出一只青銅豆、一包銀子。（古供器、30 兩）', 'good'); UI.refresh();
  }], ['先不念']]);
}

/* ---------- 樓梯、回程、地名 ---------- */
{ const MS0 = mapStepped; mapStepped = function () {
  if (!S || S.over || S.arrest || PANEL) return MS0();
  const m = mapId(), o = OB[K(P.x, P.y)];
  if (m === 'miaoqun' && o === O.DSX_SDGATE) return UI.choice('十二神道', '供桌旁的石板被人掀開了，一道石階往下，底下飄上來一股香灰味。\n社正說過：「下面的神像，供錯了東西是會起身的。」', [...xsIn('下去', sdEnter), ['不下去']]);
  if (m.startsWith('dsxsd')) {
    const f = sdF(), go = (g, at) => () => { passTime(6, { safe: 1 }); gotoMap('dsxsd' + g, ...cellXY(at)); log(`你到了${DSX_SD.fn[g - 1]}。`, 'sys'); };
    if (o === O.DYUP) return UI.choice(f === 1 ? '出口' : '上樓梯', f === 1 ? '石階通回空桑古廟。' : '往上一層。', [[f === 1 ? '回地面' : '上到' + DSX_SD.fn[f - 2], f === 1 ? () => { passTime(6, { safe: 1 }); sdOut(); } : go(f - 1, sdLayout(f - 1).down)]]);
    if (o === O.DYDN) return UI.choice('下樓梯', '石門後面一道往下的石階，香灰越來越厚。', [['下到' + DSX_SD.fn[f], go(f + 1, sdLayout(f + 1).up)]]);
    return;
  }
  if (m === 'dsxsf1') return sfStepped();
  if (m === 'zhendong' && o === O.DSX_SFMOUTH) return UI.choice('水府洞口', `海邊岩縫底下黑黑的，海水一下一下往裡灌。\n村裡的老漁夫說：「雨天下去，水會漲到脖子；晴天下去，水退了，路就不一樣。」\n今天${zdRain() ? '下著雨，裡頭水高' : '沒下雨，裡頭水低'}。`, [...xsIn('下去', sfEnter), ['不下去']]);
  return MS0();
}; }
{ const DR0 = dunRecall; dunRecall = function () { if (S && mapId().startsWith('dsxsd')) { sdOut(); return true; } if (S && mapId() === 'dsxsf1') { sfOut(); return true; } return DR0(); }; }
{ const BM0 = buildMini; buildMini = function () {
  if (!(typeof CUR_MAP === 'string' && (CUR_MAP.startsWith('dsxsd') || CUR_MAP === 'dsxsf1'))) return BM0();
  const w = DOX + 9 * DCW + 2, h = DOY + 5 * DCH_ + 2, [c, g] = mkc(w, h);
  g.fillStyle = '#0d0a0c'; g.fillRect(0, 0, w, h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const k = K(x, y); if (!SEEN[k]) continue; g.fillStyle = OB[k] === O.DWALL ? '#2c323a' : miniCol(k); g.fillRect(x, y, 1, 1); }
  MINI_BASE = c; MINI_G = g; if (mini.width !== w || mini.height !== h) { mini.width = w; mini.height = h; }
  if (S && P) drawMini();
  if (typeof drawMiniLab === 'function') drawMiniLab();   // 清掉上一張圖的建築字（see.js 的字層）
}; }
// 入口：空桑古廟供桌旁（包一層廢廟群的生成）
{ const B0 = MAPS.miaoqun.build; MAPS.miaoqun.build = function () { const r = B0.apply(this, arguments); OB[K(...DSX_SD.in)] = O.DSX_SDGATE; return r; }; }
ODEF[O.DSX_SDGATE].hint = () => ({ how: '走上去', act: '下十二神道', t: '', st: '供錯了神像會起身', off: false });

/* ===================== 水府 ===================== */
const DSX_SF = { reset: 10, ox: 4, oy: 4, mouth: [105, 41], back: [104, 41], swim: 4, cold: 45 };
const sfCycle = () => Math.floor((S.t - 360) / 1440 / DSX_SF.reset);
const sfSt = () => dsxS().sf;
// 水位：1 區（主水道、往大鯢窩的高台）跟著天；2 區（北邊的蚌床與高台）再被水閘反過來
const sfHigh = (z) => { const r = zdRain(); return z === 2 ? r !== !!sfSt().gate : r; };
const sfAt = (x, y) => [DSX_SF.ox + x, DSX_SF.oy + y];
const SF_ZN = new Uint8Array(MW * MH);   // 水道、高台屬哪一區（0 不是）
// [種類, x0, y0, x1, y1, 區]：rock 岩地、ch 水道、hi 高台
const SF_PLAN = [['rock', 2, 6, 12, 16], ['rock', 35, 6, 45, 15], ['rock', 39, 16, 40, 16], ['rock', 34, 17, 46, 23],
  ['ch', 13, 10, 34, 12, 1], ['ch', 14, 13, 15, 14, 1], ['ch', 22, 6, 24, 9, 2], ['ch', 17, 2, 27, 5, 2],
  ['hi', 16, 13, 31, 14, 1], ['hi', 30, 15, 33, 20, 1], ['hi', 28, 1, 33, 4, 2]];
const SF_THING = { up: [2, 11], gate: [11, 7], chestA: [3, 7], loot: [44, 7], boss: [40, 21], chestB: [45, 22], hiChest: [32, 2],   clams: [[18, 3], [21, 2], [25, 4]], rocks: [[6, 9], [8, 14], [37, 13], [44, 19], [36, 22], [20, 3]],
  foes: [['dsx_leech', 20, 11], ['dsx_leech', 29, 11], ['dsx_snail', 23, 4], ['zd_pirate', 38, 9], ['zd_pirate', 42, 12], ['dsx_snail', 36, 18]] };
function sfBuild() {
  const N = MW * MH; GR = new Uint16Array(N).fill(G.DROCK); OB = new Uint16Array(N).fill(O.DWALL); ZN = new Int16Array(N).fill(-1); BIN = new Int16Array(N).fill(-1); ROAD = new Uint8Array(N); SF_ZN.fill(0);
  LIGHTS.length = 0;
  for (const [kind, x0, y0, x1, y1, z] of SF_PLAN) for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    const k = K(...sfAt(x, y)); OB[k] = 0; GR[k] = kind === 'rock' ? G.DSX_SFR : kind === 'ch' ? G.DSX_SFC : G.DSX_SFH; SF_ZN[k] = z || 0;
  }
  const put = (p, o, v) => { const k = K(...sfAt(...p)); OB[k] = o; if (v !== undefined) OVAR[k] = v; else delete OVAR[k]; };
  put(SF_THING.up, O.DSX_SFUP); put(SF_THING.gate, O.DSX_SFGATE, sfSt().gate ? 1 : 0);
  for (const p of [SF_THING.chestA, SF_THING.loot, SF_THING.chestB, SF_THING.hiChest]) put(p, O.CHEST);
  for (const p of SF_THING.clams) put(p, O.DSX_CLAM, sfSt().clam[K(...sfAt(...p))] === sfSt().c ? 1 : 0);
  SF_THING.rocks.forEach((p, i) => put(p, O.DSX_SFROCKS, i % 2));
  SF_KEY = sfKey();
}
function sfInit() {
  const mk = (p, items) => { S.cont[K(...sfAt(...p))] = { items, lock: 0, lock0: 0, z: -1, free: 0, holy: 0, evid: 0 }; };
  mk(SF_THING.chestA, [{ id: 'gold', n: ri(8, 16) }, { id: 'pot_hp', n: 1 }, { id: 'tinder', n: 1 }]);
  mk(SF_THING.loot, [{ id: 'dsx_loot', n: 1 }, { id: 'gold', n: ri(15, 30) }]);
  mk(SF_THING.chestB, [lootEq(DLOOT.boss.mid.eq), { id: 'dsx_pearl', n: 1 }, { id: 'gold', n: ri(20, 40) }]);
  mk(SF_THING.hiChest, [{ id: 'dsx_shuiyi', n: 1 }]);
  for (const [id, x, y] of SF_THING.foes) { const p = sfAt(x, y), e = spawnFoe(id, p[0], p[1]); Object.assign(e, { dun: 1, grp: id + x, hx: p[0], hy: p[1] }); }
  const b = sfAt(...SF_THING.boss), e = spawnFoe('dsx_ni', b[0], b[1]); Object.assign(e, { dun: 1, grp: 'ni', hx: b[0], hy: b[1], boss: 1, clear: 'dsxsf' }); e.inv.push({ id: 'dsx_pearl', n: 2 });
}
let SF_KEY = '';
const sfKey = () => (sfHigh(1) ? 'H' : 'L') + (sfHigh(2) ? 'H' : 'L');
MAPS.dsxsf1 = { name: '無皋水府', build: sfBuild, init: sfInit, ground: dsxSfGround, key: () => 'dsxsf:' + sfSt().c + ':' + sfKey() };
function sfEnter() {
  passTime(10, { safe: 1 }); if (S.over || S.arrest) return;
  const t = sfSt(), c = sfCycle(); if (t.c !== c) { t.c = c; t.clam = {}; if (S.maps) delete S.maps.dsxsf1; }
  gotoMap('dsxsf1', ...sfAt(SF_THING.up[0] + 1, SF_THING.up[1]));
  log(`你順著岩縫爬下水府。${sfHigh(1) ? '水漲著，水道裡黑水直晃，岩台的邊淹到一半。' : '水退了，水道底下是一層爛泥，岩台高高地掛在頭上。'}`, 'sys');
  if (!lightVal()) log('四下漆黑，只看得見身邊兩格。', 'bad');
}
function sfOut() { gotoMap('zhendong', ...DSX_SF.back); log('你從岩縫爬出來，海風一吹，身上的水冷得刺骨。', 'sys'); save(); UI.refresh(); }
function sfStepped() {
  const o = OB[K(P.x, P.y)];
  if (o === O.DSX_SFUP) return UI.choice('出洞的石階', '石階往上通到無皋村海邊的岩縫。', [['爬出去', () => { passTime(6, { safe: 1 }); sfOut(); }], ['留下']]);
}
const sfZ = (x, y) => SF_ZN[K(x, y)];
const sfWet = (x, y) => GR[K(x, y)] === G.DSX_SFC && sfHigh(sfZ(x, y));
const sfSwim = () => mapId() === 'dsxsf1' && sfWet(P.x, P.y);
// 走：高台只有水漲了才攀得上（從別處上來）；在水裡游慢、不能打
{ const tm0 = tryMove; tryMove = function (dx, dy, atk) {
  if (!S || mapId() !== 'dsxsf1' || S.over) return tm0(dx, dy, atk);
  const x = P.x + dx, y = P.y + dy, k = K(x, y);
  if (GR[k] === G.DSX_SFH && GR[K(P.x, P.y)] !== G.DSX_SFH && !sfHigh(sfZ(x, y)) && !entAt(x, y)) { log('岩台比頭還高，濕滑的石壁攀不上去。水漲起來才游得上去。', 'bad'); UI.stopAuto(); return false; }
  const foe = entAt(x, y); if (sfSwim() && foe && isHostile(foe)) { log('人泡在水裡，腳搆不著底，使不上力，打不了。先游到岸上。', 'bad'); UI.stopAuto(); return false; }
  const r = tm0(dx, dy, atk);
  if (r && sfSwim()) { passTime(DSX_SF.swim, { safe: 1 }); if (!(P.dsxSw > S.t - 60)) log(P.eq.head === 'dsx_shuiyi' ? '你游進水裡。避水蓑把水擋在外頭，身上是乾的。' : '你游進水裡。水冰冷，游得很慢。', 'sys'); P.dsxSw = S.t; }
  return r;
}; }
// 泡在水裡會冷（避水蓑不冷）；避水蓑在雨裡也算蓑衣
{ const C0 = coldRate; coldRate = function () { const r = C0(); if (S && P && sfSwim() && !(P.eq && P.eq.head === 'dsx_shuiyi')) return Math.max(r, DSX_SF.cold); return r; }; }
{ const C0 = coldRate; coldRate = function () { const r = C0(); if (!(P && P.eq && P.eq.head === 'dsx_shuiyi') || exposure() !== 'outdoor' || campCold() !== null || !zdWet()) return r; return Math.max(COLD.OUT_FLOOR, r - Math.max(0, COLD.WX[SHL_TIME.weatherHere(S.t)] || 0)); }; }
{ const A0 = sickAcc; sickAcc = function (key, id, lim, base, how) { if (key === 'wet' && P && P.eq && P.eq.head === 'dsx_shuiyi') { P.sick.acc.wet = 0; return false; } return A0(key, id, lim, base, how); }; }
// 換水位（天變了、扳了水閘）：重畫地、說一句
function sfSync() {
  if (!S || CUR_MAP !== 'dsxsf1') return; const k = sfKey(); if (k === SF_KEY) return;
  const was = SF_KEY; SF_KEY = k; renderGround();
  if (was && !P._away) log(k[0] !== was[0] ? (k[0] === 'H' ? '外頭下雨了。水府的水一寸一寸漲上來，水道成了黑水。' : '外頭雨停了。水府的水退下去，水道露出了爛泥。') : (k[1] === 'H' ? '北邊的水漲上來了，蚌床沒進水裡，北高台的邊淹到一半。' : '北邊的水退了，蚌床露了出來。'), 'sys');
}
WK_SYNC.push(sfSync);
Object.assign(ODEF[O.DSX_SFGATE], {
  use(x, y, k) {
    const t = sfSt();
    UI.choice('水閘', `木輪連著一塊閘板，管北邊那一區的水。\n現在閘板${t.gate ? '提著' : '放著'}：北邊的水${sfHigh(2) ? '高' : '低'}（外頭${zdRain() ? '下雨' : '沒下雨'}）。\n扳過去，北邊的水位就跟外頭反過來。`, [[t.gate ? '把閘板放下（20 分）' : '把閘板提起來（20 分）', () => {
      actRing(20, '扳水閘', () => { passTime(20, { safe: 1, fat: 3 }); if (S.over) return; t.gate = t.gate ? 0 : 1; mapSet(k, O.DSX_SFGATE, t.gate); log('木輪吱吱嘎嘎轉了半圈，閘板' + (t.gate ? '提了起來。' : '落了下去。'), 'good'); sfSync(); UI.refresh(); });
    }], ['不動']]);
  },
  hint() { return { how: '撞上去', act: '扳水閘', t: '', st: '北邊的水位反過來', off: false }; }
});
Object.assign(ODEF[O.DSX_CLAM] || (ODEF[O.DSX_CLAM] = { n: '蚌床', b: true, s: false, l: 0, t: '', mini: '#c8c8d8' }), {
  use(x, y, k) {
    const t = sfSt();
    if (t.clam[k] === t.c) return UI.info('蚌床', '這一片的蚌你摸過了，剩下的都是空殼。');
    if (sfHigh(2)) return UI.info('蚌床', '蚌床沉在黑水底下，潛下去也摸不到底。等水退了再來（晴天，或扳水閘）。');
    t.clam[k] = t.c; mapSet(k, O.DSX_CLAM, 1); addItem('dsx_pearl', 1); passTime(10, { safe: 1 });
    log('你在爛泥裡撬開幾個蚌，摸出一顆帶青光的珠。（府珠 +1）', 'good'); UI.refresh();
  },
  hint(k) { const t = S.dsx && sfSt(), done = t && t.clam[k] === t.c; return { how: '撞上去', act: '摸蚌', t: '', st: done ? '摸過了' : S && sfHigh(2) ? '水太深，摸不到' : '水退了，摸得到', off: !!done || !!(S && sfHigh(2)) }; }
});
// 高台上的箱子要人在台上才開得了（站在水道裡搆不著）
{ const I0 = interactObj; interactObj = function (x, y) { const k = K(x, y); if (S && mapId() === 'dsxsf1' && OB[k] === O.CHEST && GR[k] === G.DSX_SFH && GR[K(P.x, P.y)] !== G.DSX_SFH) return log('箱子在岩台上，從底下搆不著。', 'bad'); return I0(x, y); }; }
// 畫：高水位時水道上的漣漪（地已經畫成水了；地城的光影最後畫，這裡疊在暗處下面一點點）
{ const DD0 = dunDark; dunDark = function (now, pp, x0, y0, x1, y1) {
  if (CUR_MAP === 'dsxsf1') for (let ty = Math.max(0, y0); ty <= Math.min(MH - 1, y1); ty++) for (let tx = Math.max(0, x0); tx <= Math.min(MW - 1, x1); tx++) {
    if (!sfWet(tx, ty) || OB[K(tx, ty)] || !VIS[K(tx, ty)]) continue; const t = ((now / 1100) + h2(tx, ty, 6390)) % 1, sx = tx * 16 - camx + 4 + (h2(tx, ty, 6391) * 8 | 0), sy = ty * 16 - camy + 5 + (h2(tx, ty, 6392) * 6 | 0);
    vg.strokeStyle = `rgba(190,225,235,${(.45 * (1 - t)).toFixed(2)})`; vg.beginPath(); vg.ellipse(sx, sy, 1 + t * 4, (1 + t * 4) * .45, 0, 0, 7); vg.stroke();
  }
  return DD0(now, pp, x0, y0, x1, y1);
}; }
// 地：水位高時水道畫成黑綠的水、高台邊一圈水線
{ const G0 = dsxSfGround; dsxSfGround = function (g) {
  G0(g);
  for (let ty = 0; ty < MH; ty++) for (let tx = 0; tx < MW; tx++) {
    const k = K(tx, ty), px = tx * 16, py = ty * 16;
    if (GR[k] === G.DSX_SFC && sfHigh(SF_ZN[k])) { R(g, '#17343c', px, py, 16, 16); for (let i = 0; i < 3; i++) R(g, '#2a5560', px + (h2(tx, ty, 6393 + i) * 12 | 0), py + 2 + i * 5, 4, 1); R(g, '#3a7080', px + (h2(tx, ty, 6396) * 12 | 0), py + 8, 2, 1); }
    if (GR[k] === G.DSX_SFH && sfHigh(SF_ZN[k])) R(g, 'rgba(40,90,110,.5)', px, py + 12, 16, 4);
  }
}; MAPS.dsxsf1.ground = dsxSfGround; }
// 入口：無皋村東邊的海岸岩縫（包一層鎮東城的生成）
{ const B0 = MAPS.zhendong.build; MAPS.zhendong.build = function () { const r = B0.apply(this, arguments); const k = K(...DSX_SF.mouth); OB[k] = O.DSX_SFMOUTH; ROAD[k] = 1; const k2 = K(...DSX_SF.back); if (OB[k2]) OB[k2] = 0; return r; }; }
ODEF[O.DSX_SFMOUTH].hint = () => ({ how: '走上去', act: '下水府', t: '', st: S && zdRain() ? '下雨：水高' : '沒雨：水低', off: false });
ODEF[O.DSX_SFUP].hint = () => ({ how: '走上去', act: '爬出水府', t: '', st: '', off: false });

/* ===================== 委託（當面給）：社正給「清十二神道」、屯田校尉給「清水府」；水匪的贓物還給天星商號掌櫃 ===================== */
const DSX_Q = { sd: { id: 'dsx_q_sd', giver: 'ds_head', enemy: 'dsx_wuming', dun: 'dsxsd', title: '清十二神道', where: '廢廟群・空桑古廟底下', reward: 60,
    ask: '「空桑古廟底下有條神道，神像一尊尊守著門。底下那尊沒臉的……去看看吧。打倒也好，替祂找回名字更好。」', done: '「你念出了祂的名字？……祀社記著你。」' },
  sf: { id: 'dsx_q_sf', giver: 'zd_tunwei', enemy: 'dsx_ni', dun: 'dsxsf', title: '清水府', where: '鎮東城外・無皋村海邊的岩縫', reward: 55,
    ask: '「無皋村海邊那個洞，裡頭住著一頭大鯢，水匪也窩在那。屯田的水閘就怕牠鑽。去清了。」', done: '「乾淨了？好。今年的水閘睡得著覺了。」' } };
const dsxQ = (k) => S.quests.find(q => q.id === DSX_Q[k].id);
function dsxQOpt(e) {
  const o = [];
  for (const k in DSX_Q) { const D = DSX_Q[k]; if (e.def !== D.giver) continue; const q = dsxQ(k);
    if (!q) o.push({ act: 'dsx_qtake', arg: k, label: '問' + D.title.slice(1), extra: `委託・${D.reward} 兩` });
    else if (q.status === 'active') o.push({ act: 'dsx_qtake', arg: k, label: D.title, extra: '還沒清', dis: true });
    else if (q.status === 'done') o.push({ act: 'dsx_qgive', arg: k, label: '交差：' + D.title, extra: `${D.reward} 兩` }); }
  if (e.def === 'zd_star' && countItem('dsx_loot')) o.push({ act: 'dsx_loot', label: '還被劫的貨', extra: '水匪的贓物' });
  return o;
}
WK_TALK.push(dsxQOpt);
Object.assign(HB, { dsx_qtake: ['ui_quest', '接委託'], dsx_qgive: ['ui_coin', '交差'], dsx_loot: ['ui_coin', '還貨'] });
Object.assign(WK_ON, {
  dsx_qtake(e, k) { const D = DSX_Q[k]; if (dsxQ(k)) return;
    const q = { id: D.id, kind: 'clear', g: '窟', town: hereTown(), giver: D.giver, enemy: D.enemy, dun: D.dun, need: 1, prog: 0, reward: D.reward, title: D.title, where: D.where, fixed: false, status: 'open', due: null };
    S.quests.push(q); questTake(q, true); this.line = D.ask; },
  dsx_qgive(e, k) { const q = dsxQ(k); if (!q || q.status !== 'done') return; questClaim(q, true); this.line = DSX_Q[k].done; if (k === 'sd' && S.ds) S.ds.rep += 2; },
  dsx_loot() { if (!countItem('dsx_loot')) return; takeItems('dsx_loot', 1); P.gold += 25; facRep('star', 2, '還了被劫的貨'); lawDeed('alms', true); this.line = '「這是……那船貨！帳本也在。」掌櫃把帳本抱在懷裡：「這二十五兩你收著，天星欠你一份情。」'; UI.refresh(); }
});

/* ---------- 說明（東山的地城） ---------- */
DSX_HELP.東山的地城與節.push(['十二神道', `廢廟群空桑古廟供桌旁的石板底下，三層，${DSX_SD.reset} 天換一輪。前兩層守門的神像要上供：放對了那位神愛的東西門開、還賜一尊小像（帶一尊才靈）；放錯了神像下座，打倒了門也開。入口的壁畫說是哪位神、門邊的碑寫愛什麼忌什麼；愛的東西那層多半找得到。最底下是無名神：打，或三層各撿一片殘碑、在第三層入口的碑座念出祂的名字。祀社社正給委託`],
  ['水府', `鎮東城外無皋村東邊海邊的岩縫底下，${DSX_SF.reset} 天換一輪。水位跟著天：下雨水高，水道要游（慢、不能打、會冷），但游得上高台；晴天水低，走得快、摸得到蚌，高台搆不著。水閘把北邊的水位反過來。高台箱子裡有避水蓑（游水不冷）。大鯢在最裡面；水匪的贓物還給天星商號掌櫃。屯田校尉給委託`]);
