'use strict';
/* V2-EC 地城事件（三座共用）：亂葬古窯的六件（遺骸、困住的撿骨人、滲水、舊營火、牆後的動靜、遺落的背包），
 * 加上壁上刻痕、供桌、回聲、斷橋，一共十件。規則照舊版 js/dun_events.js（數字一樣；舊版的一步＝5 分鐘）。
 * 哪一層出哪幾件由 dun_gen 的 content 決定（古窯、祭窟），無名古塚生成時沒放事件，這裡在格局出來之後挑兩間空房補上（同一輪固定）。
 * 每件結果用世界擲骰（devRoll：這座地城的種子、這一輪、這一層、這一間），存讀檔一樣、做過就不能再做。
 * 每座地城給一份 ctx（devCtx）：{ f 層, F 格局, th 主題, thId, deep 深層, seed, c 輪, rs(rm) 這間的狀態 { ev 做完, met 打開過, v 做完的樣子, wall 敲開的牆, tries 跳了幾次 } }。
 * 古窯的狀態照舊存在 dst(f)（一層一件）；祭窟存在 S.jk.st[f].ev（dun_abyss.js）；古塚存在 tombSt().ev。 */
// shortcut: 事件的字照抄舊版 js/dun_events.js 的 DUN_EV_STR（那支檔綁著舊介面 SHL_DUN，沒載入）；之後舊檔把字拆出來就改成直接讀
const EVS = {
  bones: { title: '遺骸', text: '牆角蜷著一具乾癟的遺骸，衣服爛得只剩布條，腰間還鼓著一塊。',
    opts: { search: ['搜身（30 分鐘）', '翻一翻他身上還剩什麼'], leave: ['不碰', '讓他安靜躺著'] },
    found: '你從遺骸身上摸出：{what}。', rise: '遺骸的手指動了一下——旁邊的黑暗裡站起一具窯屍！', left: '你沒去碰它。' },
  picker: { title: '困在裡面的撿骨人', text: '一個撿骨人縮在磚縫裡，腿上纏著破布，說他摸進來就找不到路出去了。',
    opts: { take: ['帶他走', '他跟著你，腳步聲大，怪物更早發現你，直到出去'], leave: ['不管', '各憑造化'] },
    took: '撿骨人一瘸一拐地跟在你後頭。出去之前，你們的腳步聲都藏不住。', left: '你沒有停下。身後傳來低低的求救聲。' },
  seep: { title: '滲水', text: '窯壁上滲出一道細水，聞起來有點土腥。', textBy: { abyss: '石壁上滲出一道細水，冷得冰牙，聞起來有點腥。' },
    opts: { drink: ['喝', '解渴提神，但不知道乾不乾淨'], leave: ['不喝', '繼續走'] },
    drank: '你捧著水喝了幾口，精神好了一點（疲累 −5）。', left: '你沒有喝。' },
  oldfire: { title: '舊營火', text: '一圈燒黑的石頭，灰還有點溫。不久前有人在這裡歇過。',
    opts: { rest: ['歇一下（30 分鐘）', '疲累 −6'], dig: ['翻灰燼', '找找還能燒的柴'] },
    rested: '你靠著石頭歇了一會兒（疲累 −6）。', dug: '你從灰燼裡翻出：{what}。' },
  wall: { title: '牆後的動靜', text: '有一面窯壁敲起來是空的，後面隱約有東西在響。',
    opts: { knock: ['敲牆（5 分鐘）', '把它敲開看看'], leave: ['不理', '有些牆還是別敲的好'] },
    opened: '窯壁塌開，後面是一間小室，角落擺著一個箱子。', mon: '箱子旁邊還守著{what}！', left: '你沒去動那面牆。' },
  pack: { title: '遺落的背包', text: '路邊丟著一個背包，帶子斷了，裡面還有東西。',
    opts: { open: ['打開', '看看裡面有什麼'], leave: ['不碰', '說不定是誰的誘餌'] },
    opened: '背包裡有：{what}。', left: '你沒去碰那個背包。' },
  marks: { title: '壁上刻痕', text: '石壁上刻滿了字和圖，有些已經被水泡糊了。',
    opts: { look: ['細看（30 分鐘）', '把看得懂的記下來'], leave: ['走過', '不多停留'] },
    read: '你湊近細看，記下了一段。', known: '刻的東西你都看過了。', left: '你沒有停下來看。' },
  altar: { title: '供桌', text: '一張石供桌，上面擺著發黑的供品和幾枚銅錢。',
    opts: { incense: ['上一炷香', '用線香 1 支；下一場戰鬥對方開場站不穩'], take: ['拿走供品', '銀子到手，但這一層的東西都會被驚動'], leave: ['走過', '不去碰'] },
    prayed: '你點了一炷香，插在供桌前。煙直直地往上走。', took: '你把供品和銅錢掃進懷裡（銀 {n} 兩）。四面八方都響起了動靜。', left: '你從供桌前走過。' },
  echo: { title: '回聲', text: '遠處傳來一聲悶響，在石道裡來回撞，聽得出這一層有多大。',
    opts: { follow: ['循聲（15 分鐘）', '摸清這一層的路，但你自己的動靜也會傳出去'], leave: ['不理', '別出聲'] },
    done: '你循著回聲把這一層的路都摸清楚了。黑暗裡，有東西朝你這邊來了。', left: '你屏住呼吸，等回聲散去。' },
  bridge: { title: '斷橋', text: '石道在這裡斷開，底下黑得看不見底，對面還有半截橋。',
    opts: { jump: ['跳過去', '看身法'], back: ['不過', '退回去'] },
    made: '你一躍而過，穩穩落在對面。', fell: '你腳下一滑，摔回來撞在石頭上（生命 −{n}）。', backed: '你退了回去。' }
};
const EV_ALL = Object.keys(EVS);   // 前六件是窯的，順序對 art_dun.js 的 O.EV_BONES…；後四件對 art_abyss.js 的 O.EV_MARKS…
const EV_IDS = EV_ALL.slice(0, 6);
const EV_OBJ = {}, EV_OBJS = new Set();   // 外區的事件：代號 → 物件（dun_ev2.js 填）
const evGone = (id) => id === 'picker' || id === 'pack' || !!EVS[id].gone;   // 做完就不在原地的（人走了、東西拿走了）
const evObjOf = (id, th) => EV_OBJ[id] || (id === 'seep' && th === 'abyss' ? O.JK_SEEP : EV_ALL.indexOf(id) < 6 ? O.EV_BONES + EV_ALL.indexOf(id) : O.EV_MARKS + EV_ALL.indexOf(id) - 6);
const isEvObj = (o) => o === O.DEVENT || EV_OBJS.has(o) || (o >= O.EV_BONES && o <= O.EV_PACK) || (o >= O.EV_MARKS && o <= O.JK_SEEP);
const evRooms = (F) => F.rooms.filter(r => r.k === 'event');
const PICKER_PAY = [8, 15];   // 撿骨人帶出地城的謝禮（銀兩）；舊版是撿骨師好感 +2，這幾張地圖沒有撿骨師的棚子
const CODEX_ORDER = ['c_tomb', 'c_sacrifice', 'c_rift', 'c_kiln'];   // 刻痕給的見聞（舊版順序），字讀 SHL_LORE.CODEX

/* ---------- 每座地城的 ctx ---------- */
function devCtx() {
  const id = mapId();
  if (id.startsWith('guyao') && S.dun) { const f = curF(); return { f, F: dunLayout(f), th: DTHEME, thId: GY.theme || 'kiln', deep: false, seed: S.dun.s, c: S.dun.c, rs: () => dst(f) }; }
  if (id.startsWith('jiku') && typeof jkCtx === 'function') return jkCtx();
  if (id.startsWith('tomb')) {
    const f = tombF(), t = tombSt(); if (!t.ev || t.ev.c !== t.c) t.ev = { c: t.c };
    const F = tombLayout(f), a = t.ev[f] || (t.ev[f] = []);
    return { f, F, th: SHL_DATA.DUN_THEMES.tomb, thId: 'tomb', deep: false, seed: t.s, c: t.c, rs: (rm) => { const i = evRooms(F).indexOf(rm); return a[i] || (a[i] = {}); } };
  }
  return typeof xsCtx === 'function' ? xsCtx() : null;   // 外區的地城（dun_ev2.js）
}
// 世界擲骰：同一輪、同一層、同一間、同一件事固定
const devRoll = (x, rm, tag, i) => { let h = 0; for (const ch of tag) h = (h * 31 + ch.charCodeAt(0)) | 0; return h2(h + (i || 0) * 977, x.f * 131 + rm.y * 17 + rm.x, (x.seed | 0) + x.c * 7919); };
const devKnown = (rs) => rs.met || perk('tanyou', TR.eventLv);   // 探幽到了才看得出是哪一件，不到只是「異樣」
// 蓋地圖時把事件物件放上去（帶走的撿骨人、拿走的背包不留在地上）
function devPlace(x) {
  if (!x) return;
  for (const rm of evRooms(x.F)) {
    const rs = x.rs(rm), id = rm.d.id; if (rs.ev && evGone(id)) continue;
    const k = roomK(rm); if (k < 0) continue; OB[k] = devKnown(rs) ? evObjOf(id, x.thId) : O.DEVENT; OVAR[k] = rs.ev ? rs.v || 1 : 0;   // 沒寫樣子的話 render.js 會照格子亂挑一種（把沒做的畫成做完的）
  }
}

/* ---------- 十件的規則：opts 選項；off(o) 現在做不了；do(o, x, rm, rs) 回 { t 結果, c 顏色, keep 還能再來, v 做完的樣子 }；花時間的被打斷回 null ---------- */
const devAdd = (id, n) => { addItem(id, n); return ITEMS[id].n + (n > 1 ? ' ×' + n : ''); };
const EV = {
  bones: { opts: ['search', 'leave'], do(o, x, rm) {
    if (o === 'leave') return { t: EVS.bones.left, keep: 1 };
    if (!dunChannel(DSTP.event)) return null;
    const s = 3 + Math.floor(devRoll(x, rm, 's') * 8), got = [`銀 ${s} 兩`]; P.gold += s;
    if (ITEMS.gu_page && devRoll(x, rm, 'page') < 0.1) got.push(devAdd('gu_page', 1));
    let t = dtx(EVS.bones.found, { what: got.join('、') });
    if (x.th.rise && devRoll(x, rm, 'rise') < 0.25) { const k0 = roomK(rm), p = freeNear(k0 % MW, (k0 / MW) | 0); if (p) { dunFoe('corpse', p, x.f).aw = 1; t += EVS.bones.rise; } }
    return { t, c: 'good' };
  } },
  picker: { opts: ['take', 'leave'], do(o, x, rm) {
    if (o === 'leave') return { t: EVS.picker.left };
    if (S.dun && mapId().startsWith('guyao')) S.dun.esc = 1;
    const k = roomK(rm), m = mkNpc(DEF.dv_picker), p = freeNear(k % MW, (k / MW) | 0) || [k % MW, (k / MW) | 0];
    Object.assign(m, { id: 'dpk' + S.t, x: p[0], y: p[1], follow: 1, dpk: 1, gold: 0, inv: [] }); S.ents.push(m);   // 跟著你走（maps.js 換圖帶著同伴）
    return { t: EVS.picker.took, c: 'good' };
  } },
  seep: { opts: ['drink', 'leave'], do(o) {
    if (o === 'leave') return { t: EVS.seep.left, keep: 1 };
    P.fat = clamp(P.fat - 5, 0, 100);
    if (typeof sickCatch === 'function') sickCatch('fuji', 0.2, 'seep');   // 腹疾（V2-U）
    return { t: EVS.seep.drank, c: 'good' };
  } },
  oldfire: { opts: ['rest', 'dig'], do(o) {
    if (o === 'dig') return { t: dtx(EVS.oldfire.dug, { what: devAdd('wood', 2) }), c: 'good' };
    if (!dunChannel(DSTP.event)) return null;
    P.fat = clamp(P.fat - 6, 0, 100); return { t: EVS.oldfire.rested, c: 'good' };
  } },
  // 敲牆：旁邊的實格挖成小室接過來，裡面一口沒上鎖的箱子（同層的表）；生成時擲好的一半機率還守著一群怪
  wall: { opts: ['knock', 'leave'], do(o, x, rm, rs) {
    if (o === 'leave') return { t: EVS.wall.left, keep: 1 };
    if (!dunChannel(1)) return null;
    const w = rm.d.wall, t1 = x.F.t1, sv = t1.silver, items = [{ id: 'gold', n: sv[0] + Math.floor(devRoll(x, rm, 's') * (sv[1] - sv[0] + 1)) }], mats = t1.mats.filter(([id]) => ITEMS[id]);
    items.push(devRoll(x, rm, 'eq') < SHL_DATA.DUN_CHEST.eqP ? lootEq(t1.eq) : chestMat(mats[Math.floor(devRoll(x, rm, 'm') * mats.length)]));
    rs.wall = w.slice();
    S.cont[chestK({ x: w[0], y: w[1] })] = { items, lock: 0, lock0: 0, z: -1, free: 0, holy: 0, evid: 0 };
    dunRebuild();
    let t = EVS.wall.opened;
    if (rm.d.mon) {
      const c = cellXY(w), names = [];
      rm.d.mon.forEach((id, i) => { const p = i ? freeNear(c[0], c[1]) : c; if (p) { const e = dunFoe(x.foe ? x.foe(id) : id, p, x.f); names.push(FOE[e.mon].name); } });
      t += dtx(EVS.wall.mon, { what: names.join('、') });
    }
    return { t, c: rm.d.mon ? 'bad' : 'good' };
  } },
  pack: { opts: ['open', 'leave'], do(o, x, rm) {
    if (o === 'leave') return { t: EVS.pack.left, keep: 1 };
    let got;
    if (x.deep && devRoll(x, rm, 'eq') < 0.1) { const it = lootEq(x.F.t1.eq); addItem(it.id, 1, undefined, it.q, 0, ixOf(it)); got = itemName(it); }
    else if (devRoll(x, rm, 'k') < 0.5) { const ms = x.th.mats.filter(([id]) => ITEMS[id]), m = ms[Math.floor(devRoll(x, rm, 'm') * ms.length)]; got = devAdd(m[0], m[1] * (devRoll(x, rm, 'n') < 0.5 ? 1 : 2)); }
    else got = devAdd('bread', 2);
    return { t: dtx(EVS.pack.opened, { what: got }), c: 'good' };
  } },
  // 壁上刻痕：細看 6 步，第一次給一條見聞（S.codex，字讀 SHL_LORE.CODEX）；裂口主題侵蝕 +1
  marks: { opts: ['look', 'leave'], do(o, x) {
    if (o === 'leave') return { t: EVS.marks.left, keep: 1 };
    if (!dunChannel(DSTP.event)) return null;
    const cx = S.codex || (S.codex = []), c = CODEX_ORDER.find(id => !cx.includes(id) && SHL_LORE.CODEX[id]);
    if (x.thId === 'rift') corruptAdd(1, '刻痕');
    if (!c) return { t: EVS.marks.known };
    cx.push(c); const C = SHL_LORE.CODEX[c];
    return { t: `${EVS.marks.read}\n\n【見聞・${C.title}】${C.text}`, c: 'good' };
  } },
  // 供桌：上一炷香（下一場對方開場站不穩）／拿走供品（銀 8–15，這一層所有怪群立刻追你）
  altar: { opts: ['incense', 'take', 'leave'], off: (o) => o === 'incense' && !countItem('incense'), do(o, x, rm) {
    if (o === 'leave') return { t: EVS.altar.left, keep: 1 };
    if (o === 'incense') { takeItems('incense', 1); S.flags.devBless = 1; return { t: EVS.altar.prayed, c: 'good', v: 1 }; }
    const s = 8 + Math.floor(devRoll(x, rm, 's') * 8); P.gold += s; devChase();
    return { t: dtx(EVS.altar.took, { n: s }), c: 'bad', v: 2 };
  } },
  // 回聲：循聲 3 步，這一層全部見過（小地圖亮起來）；所有怪群往你這邊來
  echo: { opts: ['follow', 'leave'], do(o) {
    if (o === 'leave') return { t: EVS.echo.left, keep: 1 };
    if (!dunChannel(3)) return null;
    devMap(); devChase(); return { t: EVS.echo.done, c: 'bad' };
  } },
  // 斷橋：跳過去（身法 0.5＋(身法−10)×0.05，5%–95%）跑條；過了落在對面，沒過生命 −10% 上限、退回一格，可以再跳
  bridge: { opts: ['jump', 'back'], do(o, x, rm, rs) {
    if (o === 'back') { devBack(roomK(rm)); return { t: EVS.bridge.backed, keep: 1 }; }
    const k = roomK(rm);
    actRing(2, '跳過斷橋', () => {
      rs.tries = (rs.tries || 0) + 1;
      const bx = k % MW, by = (k / MW) | 0, dx = Math.sign(bx - P.x), dy = dx ? 0 : Math.sign(by - P.y);
      if (devRoll(x, rm, 'jump', rs.tries) < clamp(0.5 + (attrVal('shen') - 10) * 0.05, 0.05, 0.95)) {
        const tx = bx + dx, ty = by + dy; if (passable(tx, ty) && !entAt(tx, ty)) moveEnt(P, tx, ty);
        rs.ev = 1; mapSet(k, OB[k], 1); log(EVS.bridge.made, 'good'); UI.float(P.x, P.y, '過了！', '#8fd07f'); dunSee(); return;
      }
      if (xiLight('你一腳踩空，翅膀一拍，輕輕落回原處。')) return void devBack(k);
      const n = Math.round(maxHp() * 0.1); P.hp -= n; UI.float(P.x, P.y, '-' + n, '#ff7a6b'); UI.flash(P); devBack(k);
      log(dtx(EVS.bridge.fell, { n }), 'bad'); if (P.hp <= 0) playerDie('墜橋');
    });
    return 'ring';
  } }
};
// 這一層全部見過（小地圖亮起來）；外區的牆底下不一定是 DROCK，改看走不走得過去
function devMap() {
  const open = outdoors() || GR[0] === G.DROCK ? (k) => GR[k] !== undefined && GR[k] !== G.DROCK : (k) => OB[k] !== undefined && OB[k] !== OB[0];
  for (let k = 0; k < MW * MH; k++) if (open(k) || DIRS.some(([dx, dy]) => open(k + dx + dy * MW))) SEEN[k] = 1;
  S.seen = seenPack(); if (typeof buildMini === 'function') buildMini();
}
// 退一格（背對著那一格）
function devBack(k) { const dx = Math.sign(P.x - k % MW), dy = Math.sign(P.y - ((k / MW) | 0)); if (passable(P.x + dx, P.y + dy) && !entAt(P.x + dx, P.y + dy)) moveEnt(P, P.x + dx, P.y + dy); dunSee(); }
// 整層驚動：這一層（王以外）的怪都盯上你、頭上「！」，追很久才放棄
function devChase(r) {   // r：只驚動這麼近的（格），沒給＝整層
  for (const e of S.ents) if (!e.dead && e.dun && !e.boss && (!r || mdist(e, P) <= r)) { e.aw = 1; e.ret = 0; e.lost = r ? -6 : -30; e._path = null; UI.emote(e, '!'); }
  UI.stopAuto();
}
// 地城裡事件放出來的怪：守在原地的一群（同 dun.js dunInit 的欄位）
function dunFoe(id, p, f) { const e = spawnFoe(id, p[0], p[1]); Object.assign(e, { dun: 1, grp: 90 + f, hx: p[0], hy: p[1], ri: 1, elite: 0, boss: 0, gold: 0 }); return e; }
// 地圖陣列照現在的狀態重蓋（敲開牆、王倒下之後）；地面的預繪要清掉
function dunRebuild() { if (typeof GCACHE !== 'undefined') GCACHE.clear(); CUR_MAP = null; mapArrays(mapId()); fireSync(); dunArrive(); }
function evPanel(k) {
  const x = devCtx(); if (!x) return; const rm = evRooms(x.F).find(r => roomK(r) === k); if (!rm) return;
  const id = rm.d.id, T = EVS[id], E = EV[id], rs = x.rs(rm);
  if (rs.ev) return log(DS.desc.eventDone);
  if (!rs.met) { rs.met = 1; mapSet(k, evObjOf(id, x.thId), 0); }
  openPanel({ msg: '', cls: '',
    render() {
      const opts = this.msg ? optHTML({ act: 'close', label: '離開' }) : E.opts.map(o => optHTML({ act: 'c', arg: o, label: esc(T.opts[o][0]), extra: esc(T.opts[o][1] + (E.off && E.off(o) ? `（${E.lack ? E.lack(o) : '沒有線香'}）` : '')), dis: E.off && E.off(o) })).join('');
      return { title: T.title, body: `<p class="say me">${esc(this.msg || (T.textBy && T.textBy[x.thId]) || T.text).replace(/\n/g, '<br>')}</p><div class="opts">${opts}</div>` };
    },
    on: { c(o) {
      if (E.off && E.off(o)) return;
      const r = E.do(o, x, rm, rs);
      if (r === 'ring') return;   // 斷橋：跑條跑完才出結果
      if (PANEL !== this) return;
      if (!r) { if (S.over) return; this.msg = DS.log.broke; log(DS.log.broke, 'bad'); return; }
      this.msg = r.t; log(r.t.split('\n')[0], r.c || '');
      if (r.keep) return;
      rs.ev = 1; if (r.v) rs.v = r.v; const kk = roomK(rm);
      if (evGone(id)) mapSet(kk, 0); else if (OB[kk]) mapSet(kk, OB[kk], r.v || 1);
    } } });
}
{ const DO0 = dunObj; dunObj = function (k, o) { if (!outdoors() && isEvObj(o) && devCtx()) { evPanel(k); return true; } return DO0(k, o); }; }
const evHint = (k) => { const x = devCtx(), rm = x && evRooms(x.F).find(r => roomK(r) === k), done = !rm || x.rs(rm).ev; return { how: '撞上去', act: '察看', t: '', st: done ? '已經處理過了' : '', off: !!done }; };
for (const o of [O.DEVENT, O.EV_BONES, O.EV_PICKER, O.EV_SEEP, O.EV_OLDFIRE, O.EV_WALL, O.EV_PACK, O.EV_MARKS, O.EV_ALTAR, O.EV_ECHO, O.EV_BRIDGE, O.JK_SEEP])
  ODEF[o].hint = evHint;

/* ---------- 供桌的香：下一群發現你的怪開場站不穩 ---------- */
{ const DA0 = dunAlert; dunAlert = function (e) {
  DA0(e);
  if (!S.flags.devBless) return; S.flags.devBless = 0;
  for (const o of S.ents) if (!o.dead && o.dun && o.grp === e.grp) stagger(o);
  log(DS.log.blessed, 'good');
}; }

/* ---------- 困住的撿骨人：跟著你、不打架；怪聞得到你們（感知 +1）；帶出地城給謝禮與輕善；死在裡面就沒了 ---------- */
{ const FT0 = followTurn; followTurn = function (e) { if (!e.dpk) return FT0(e); if (!P._away && mdist(e, P) > 1) stepTo(e, P.x, P.y); }; }
{ const DS0 = dunSense; dunSense = function (e) { return DS0(e) + (!mapId().startsWith('guyao') && S.ents.some(o => o.dpk && !o.dead) ? 1 : 0); }; }   // 古窯照舊看 S.dun.esc
KILL_HOOKS.push((e) => { if (!e.dpk) return; if (S.dun) S.dun.esc = 0; log('撿骨人倒在黑暗裡，再也沒起來。', 'bad'); });
{ const DR0 = dunRecall; dunRecall = function () {
  const had = S && !outdoors() && S.ents.some(e => e.dpk && !e.dead), kiln = !!(S && S.dun && S.dun.esc && mapId().startsWith('guyao'));
  const r = DR0(); if (!r) return r;
  S.ents = S.ents.filter(e => !e.dpk);
  if (had && !kiln) { const n = ri(PICKER_PAY[0], PICKER_PAY[1]); P.gold += n; lawDeed('alms', true); log(`撿骨人爬出了洞口，連聲道謝，硬塞給你 ${n} 兩銀子。`, 'good'); }
  return r;
}; }

/* ---------- 遠遠看得到：視野外、看得到那個方向的事件一閃一閃（小地圖也記上）；牆後的動靜冒「…」、回聲井冒聲波 ---------- */
{ const DD0 = dunDark; dunDark = function (now, pp, x0, y0, x1, y1) {
  DD0(now, pp, x0, y0, x1, y1);
  const x = devCtx(); if (!x) return; let fresh = 0;
  for (const rm of evRooms(x.F)) {
    const rs = x.rs(rm), k = roomK(rm), ex = k % MW, ey = (k / MW) | 0; if (rs.ev || !isEvObj(OB[k])) continue;
    if (ex < x0 || ex > x1 || ey < y0 || ey > y1 || mdist({ x: ex, y: ey }, P) > 9 || !(VIS[k] || los(P.x, P.y, ex, ey))) continue;
    if (!SEEN[k]) { SEEN[k] = 1; fresh = 1; if (typeof miniPaint === 'function') miniPaint(k); }
    const sx = ex * 16 + 8 - camx, sy = ey * 16 - camy, id = devKnown(rs) ? rm.d.id : '';
    if (id === 'wall' || (rm.d.id === 'wall' && mdist({ x: ex, y: ey }, P) <= 4)) {   // 「…」：三個點輪流亮
      R(vg, 'rgba(9,14,18,.85)', sx - 8, sy - 14, 17, 8);
      for (let i = 0; i < 3; i++) R(vg, ((now / 300) | 0) % 3 === i ? '#fff4c8' : '#8a8478', sx - 5 + i * 5, sy - 11, 2, 2);
    } else if (rm.d.id === 'echo') {   // 聲波：一圈圈往外擴的弧，還有兩個小音符
      for (let i = 0; i < 3; i++) { const t = ((now / 900 + i / 3) % 1), r = 4 + t * 18; vg.strokeStyle = `rgba(200,190,240,${(1 - t) * .7})`; vg.lineWidth = 1; vg.beginPath(); vg.ellipse(sx, sy + 8, r, r * .5, 0, Math.PI * 1.05, Math.PI * 1.95); vg.stroke(); }
      const ny = sy - 6 - ((now / 60) % 12); R(vg, 'rgba(220,210,250,.8)', sx + 5, ny, 1, 5); R(vg, 'rgba(220,210,250,.8)', sx + 3, ny + 4, 2, 2); R(vg, 'rgba(220,210,250,.8)', sx + 6, ny, 2, 1);
    } else if (!VIS[k]) {   // 遠處的一點微光
      const a = .35 + Math.sin(now / 260 + ex) * .25; R(vg, `rgba(220,180,255,${a})`, sx - 1, sy + 6, 3, 1); R(vg, `rgba(220,180,255,${a})`, sx, sy + 5, 1, 3);
    }
  }
  if (fresh) S.seen = seenPack();
}; }

/* ---------- 無名古塚：生成時沒放事件，格局出來之後挑兩間空房補上古塚主題的四件之二（同一輪固定） ---------- */
{ const TL0 = tombLayout; tombLayout = function (f) {
  const F = TL0(f); if (F.evd) return F; F.evd = 1;
  const t = tombSt(), r = (i) => h2(i, f * 613 + t.c, t.s + 77), at = (c) => c[1] * F.w + c[0];
  const used = new Set([...F.rooms.map(q => q.y * F.w + q.x), ...F.traps.map(q => q.y * F.w + q.x), ...F.mons.map(m => at(m.home)), ...[F.up, F.down, F.boss, F.hole, F.rest, F.next].filter(Boolean).map(at)]);
  const free = []; for (let c = 0; c < F.w * F.h; c++) if (F.cell[c] === '2' && !used.has(c)) free.push(c);
  const ids = SHL_DATA.DUN_THEMES.tomb.events.slice();
  for (let n = 0; n < SHL_DATA.DUN_COUNT[GZD.size].event && free.length; n++) {
    const c = free.splice(Math.floor(r(n) * free.length), 1)[0], id = ids.splice(Math.floor(r(n + 9) * ids.length), 1)[0];
    F.rooms.push({ x: c % F.w, y: (c / F.w) | 0, k: 'event', d: { id } });
  }
  return F;
}; }
for (const f of [1, 2, 3]) { const M = MAPS['tomb' + f], b0 = M.build; M.build = () => { b0(); devPlace(devCtx()); }; }
