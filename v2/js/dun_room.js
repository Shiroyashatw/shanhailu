'use strict';
/* V2-T 地城內容：陷阱、事件房、休息房（舊火塘）、採集點、回程卷軸、引歸咒的回地面接口 dunRecall()。
 * 規則照舊版 js/dun.js（detP、spring、disarm、gather、restAct、scroll）與 js/dun_events.js（窯的六件），數字讀 js/dun_data.js
 * （DUN_TRAPS、DUN_TRAP、DUN_REST、DUN_STEP）。位置由 dun_gen 的 content 決定（同一輪固定）；陷阱、採集點、舊火塘、事件物件畫在 art_dun.js。
 * 狀態存在 S.dun.st[層]：tr 每個陷阱 0 沒判過／1 判過沒察覺／2 察覺了／3 拆了或觸發過；ev 事件做完、met 打開過；g 採集點還能挖幾次；wall 敲開的牆。
 * 舊版的一「步」在這裡是 DUN_STEP.min（5）分鐘。 */
const TR = SHL_DATA.DUN_TRAP, TRAPS = SHL_DATA.DUN_TRAPS, DSTP = SHL_DATA.DUN_STEP;
const TRAP_O = { rock: O.TRAP_ROCK, spike: O.TRAP_SPIKE, trip: O.TRAP_TRIP };
const EV_IDS = ['bones', 'picker', 'seep', 'oldfire', 'wall', 'pack'];   // 窯的六件，順序對 art_dun.js 的 O.EV_BONES…
const TRAP_DESC = { rock: '頭頂的窯磚鬆了，磚縫裡卡著碎石，一碰就會塌下來。', spike: '磚縫裡插著一排發黑的骨刺，沾著屍水。', trip: '一條細索橫在腳踝高的地方，連著頭頂的破罐。' };
// shortcut: 事件的字照抄舊版 js/dun_events.js 的 DUN_EV_STR（那支檔綁著舊介面 SHL_DUN，沒載入）；之後舊檔把字拆出來就改成直接讀
const EVS = {
  bones: { title: '遺骸', text: '牆角蜷著一具乾癟的遺骸，衣服爛得只剩布條，腰間還鼓著一塊。',
    opts: { search: ['搜身（30 分鐘）', '翻一翻他身上還剩什麼'], leave: ['不碰', '讓他安靜躺著'] },
    found: '你從遺骸身上摸出：{what}。', rise: '遺骸的手指動了一下——旁邊的黑暗裡站起一具窯屍！', left: '你沒去碰它。' },
  picker: { title: '困在裡面的撿骨人', text: '一個撿骨人縮在磚縫裡，腿上纏著破布，說他摸進來就找不到路出去了。',
    opts: { take: ['帶他走', '他跟著你，腳步聲大，怪物更早發現你，直到出去'], leave: ['不管', '各憑造化'] },
    took: '撿骨人一瘸一拐地跟在你後頭。出去之前，你們的腳步聲都藏不住。', left: '你沒有停下。身後傳來低低的求救聲。' },
  seep: { title: '滲水', text: '窯壁上滲出一道細水，聞起來有點土腥。',
    opts: { drink: ['喝', '解渴提神，但不知道乾不乾淨'], leave: ['不喝', '繼續走'] },
    drank: '你捧著水喝了幾口，精神好了一點（疲累 −5）。', left: '你沒有喝。' },
  oldfire: { title: '舊營火', text: '一圈燒黑的石頭，灰還有點溫。不久前有人在這裡歇過。',
    opts: { rest: ['歇一下（30 分鐘）', '疲累 −6'], dig: ['翻灰燼', '找找還能燒的柴'] },
    rested: '你靠著石頭歇了一會兒（疲累 −6）。', dug: '你從灰燼裡翻出：{what}。' },
  wall: { title: '牆後的動靜', text: '有一面窯壁敲起來是空的，後面隱約有東西在響。',
    opts: { knock: ['敲牆（5 分鐘）', '把它敲開看看'], leave: ['不理', '有些牆還是別敲的好'] },
    opened: '窯壁塌開，後面是一間小室，角落擺著一個箱子。', mon: '箱子旁邊還守著{what}！', left: '你沒去動那面牆。' },
  pack: { title: '遺落的行囊', text: '路邊丟著一個行囊，帶子斷了，裡面還有東西。',
    opts: { open: ['打開', '看看裡面有什麼'], leave: ['不碰', '說不定是誰的誘餌'] },
    opened: '行囊裡有：{what}。', left: '你沒去碰那個行囊。' }
};
const PICKER_PAY = [8, 15];   // 撿骨人帶出窯口的謝禮（銀兩）；舊版是撿骨師好感 +2，這張地圖沒有撿骨師的棚子
const dtx = (s, v) => String(s).replace(/\{(\w+)\}/g, (m, k) => (v[k] !== undefined ? v[k] : m));

/* ---------- 狀態與位置 ---------- */
const curF = () => +mapId().slice(5);   // guyao1 → 1
function dst(f) { const st = S.dun.st || (S.dun.st = {}); return st[f] || (st[f] = { tr: [], ev: 0, met: 0, g: null, wall: 0 }); }
const roomK = (rm) => K(DOX + rm.x * DCW + 2, DOY + rm.y * DCH_ + 2);   // 房裡放東西的那一格（同箱子；不在通道十字、不在靠牆的擺設上）
const trapK = (t) => K(...cellXY([t.x, t.y]));
const evRoom = (F) => F.rooms.find(r => r.k === 'event');
const gRoom = (F) => F.rooms.find(r => r.k === 'gather');
const evKnown = (f) => dst(f).met || profLv('tanyou') >= TR.eventLv;   // 探幽到了才看得出是哪一件，不到只是「異樣」
function dunInRest() {
  if (!S || outdoors() || !S.dun || !mapId().startsWith('guyao')) return false; const F = dunLayout(curF()); if (!F.rest) return false;
  const bx = DOX + F.rest[0] * DCW, by = DOY + F.rest[1] * DCH_;
  return P.x > bx && P.x <= bx + 6 && P.y > by && P.y <= by + 5;
}

/* ---------- 蓋地圖時把狀態放回去（dun.js dunBuild 叫） ---------- */
function roomOpen(f, F, cell, link) {
  const w = (S.dun.st && S.dun.st[f] || {}).wall; if (!w) return;
  const rm = evRoom(F), a = rm.y * F.w + rm.x, b = w[1] * F.w + w[0], lo = Math.min(a, b), hi = Math.max(a, b);
  cell[b] = '2'; link[lo] |= hi === lo + 1 ? 1 : 2;
}
function roomBuild(f, F) {
  const st = dst(f);
  F.traps.forEach((t, i) => { if (st.tr[i] === 2) OB[trapK(t)] = TRAP_O[t.k]; });
  const er = evRoom(F);
  if (er && !(st.ev && (er.d.id === 'picker' || er.d.id === 'pack'))) {   // 帶走的撿骨人、拿走的行囊不留在地上
    const k = roomK(er); OB[k] = evKnown(f) ? O.EV_BONES + EV_IDS.indexOf(er.d.id) : O.DEVENT; if (st.ev) OVAR[k] = 1;
  }
  const gr = gRoom(F);
  if (gr) { if (st.g === null) st.g = gr.d.left; const k = roomK(gr); OB[k] = gr.d.item === 'bone_dust' ? O.BONEDUST : O.VEIN_FE; OVAR[k] = st.g > 0 ? 0 : 1; }
  if (F.rest) OB[roomK({ x: F.rest[0], y: F.rest[1] })] = O.HEARTH;
  if (st.wall) OB[chestK({ x: st.wall[0], y: st.wall[1] })] = O.CHEST;
}
// 小地圖的記號（render.js miniCol）：事件房、休息房見過之後各有一點顏色；察覺的陷阱是紅點
function dunMini(o) { return o === O.HEARTH ? '#f08a3a' : o === O.DEVENT || (o >= O.EV_BONES && o <= O.EV_PACK) ? '#c88ae0' : o >= O.TRAP_ROCK && o <= O.TRAP_TRIP ? '#e0503a' : ''; }
const mapSet = (k, o, v) => { OB[k] = o; if (v === undefined) delete OVAR[k]; else OVAR[k] = v; if (SEEN[k] && typeof miniPaint === 'function') miniPaint(k); };

/* ---------- 花時間做事：每 2 分鐘一刻，被碰上（有敵人貼身）就斷，回 false ---------- */
function dunChannel(steps) {
  for (let m = 0; m < steps * DSTEP; m += 2) {
    passTime(2, {});
    if (S.over || S.ents.some(e => !e.dead && isHostile(e) && mdist(e, P) <= 1)) return false;
  }
  return true;
}

/* ---------- 陷阱 ---------- */
// 察覺率＝clamp((0.25＋(靈覺−10)×0.03＋探幽×0.006＋照明×0.1)×(摸黑 0.5), 0.1, 0.95)
function trapDetP() { const L = lightVal(); return clamp((TR.det0 + (attrVal('ling') - 10) * TR.detLing + profLv('tanyou') * TR.detTan + L * TR.detLight) * (L ? 1 : TR.darkDet), TR.detMin, TR.detMax); }
// 第二版有點地面自動走（render.js 的 auto）：自己一步一步走的察覺率再 ×1.5（上限照 detMax）；舊版沒有自動走，算式照舊
const CAREFUL = 1.5;
const trapDisP = () => clamp(TR.dis0 + profLv('tanyou') * TR.disTan, TR.dis0, TR.disMax);
// 每走一步（dun.js mapStepped）：腳下有沒察覺的陷阱就中；看得到、2 格內的陷阱各判一次察覺
function roomStepped() {
  const f = curF(), F = dunLayout(f), st = dst(f); let hit = false;
  F.traps.forEach((t, i) => {
    const k = trapK(t), s = st.tr[i] || 0; if (s >= 2) return;
    if (k === K(P.x, P.y)) { st.tr[i] = 3; trapSpring(t.k); hit = true; return; }
    if (s || !VIS[k] || Math.abs(k % MW - P.x) + Math.abs(((k / MW) | 0) - P.y) > TR.range) return;
    st.tr[i] = 1;
    if (rnd() < Math.min(TR.detMax, trapDetP() * (auto ? 1 : CAREFUL))) { st.tr[i] = 2; mapSet(k, TRAP_O[t.k]); gainProf('tanyou', 2); log(dtx(DS.log.spot, { name: TRAPS[t.k].name }), 'good'); UI.stopAuto(); }
  });
  return hit;
}
// 觸發（踩到、拆失敗、硬闖）：照 DUN_TRAPS；摸黑（照明 0）傷害與疲累 ×2
function trapSpring(kind) {
  const T = TRAPS[kind], mul = lightVal() ? 1 : TR.darkHurt, out = [];
  const hp = Math.round(((T.hpPct ? Math.round(maxHp() * T.hpPct) : 0) + (T.hp || 0)) * mul), fat = Math.round((T.fat || 0) * mul);
  if (hp) { P.hp -= hp; UI.float(P.x, P.y, '-' + hp, '#ff7a6b'); UI.flash(P); out.push(dtx(DS.fx.hp, { n: hp })); }
  if (fat) { P.fat = clamp(P.fat + fat, 0, 100); out.push(dtx(DS.fx.fat, { n: fat })); }
  if (T.dark && P.lights && (P.lights.lantern || P.lights.torch)) {   // 絆索：提燈打翻（油還在）、火把掉地上熄了
    const L = P.lights.lantern; if (L && L.until > S.t) P.lamp = L.until - S.t;
    lightAdd('lantern', 0); lightAdd('torch', 0); out.push(DS.fx.dark);
  }
  log(dtx(DS.log.sprung, { name: T.name, fx: out.join('，') || DS.fx.none }), 'bad'); UI.stopAuto();
  if (P.hp <= 0) return playerDie(T.name);
  if (T.wound && typeof woundMark === 'function') woundMark();   // 傷口（V2-U）
  if (T.sick) {
    if (typeof sickCatch === 'function') sickCatch(T.sick[0], T.sick[1], 'trap');   // 屍毒刺得膿瘡（V2-U）
    else if (rnd() < T.sick[1]) { P.poison = Math.max(P.poison || 0, 3); P.poisonBy = T.name; log('傷口發黑，你中毒了（3 息）。', 'bad'); }
  }
}
function trapAt(k) { const f = curF(), F = dunLayout(f); const i = F.traps.findIndex(t => trapK(t) === k); return i < 0 ? null : { f, i, t: F.traps[i] }; }
function trapPrompt(k) {
  const r = trapAt(k); if (!r) return; const T = TRAPS[r.t.k], st = dst(r.f), x = k % MW, y = (k / MW) | 0;
  const done = () => { st.tr[r.i] = 3; mapSet(k, 0); };
  UI.choice(T.name, `地上有${T.name}：${TRAP_DESC[r.t.k]}\n拆的時候手一滑就會觸發。不想冒險，就繞開走別條路。`, [
    [`拆（${DSTP.disarm * DSTEP} 分鐘・成功率 ${Math.round(trapDisP() * 100)}%）`, () => actRing(DSTP.disarm * DSTEP, '拆陷阱', () => {
      if (!dunChannel(DSTP.disarm)) { if (!S.over) log(DS.log.broke, 'bad'); return; }
      done(); gainProf('tanyou', 3);
      if (rnd() < trapDisP()) log(dtx(DS.log.disarm, { name: T.name }), 'good'); else { log(DS.log.disarmFail, 'bad'); trapSpring(r.t.k); }
    })],
    ['硬闖過去（照樣觸發）', () => { done(); trapSpring(r.t.k); if (!S.over) tryMove(x - P.x, y - P.y); }],
    ['先不動（繞開走）']]);
}

/* ---------- 事件 ---------- */
// 每件：opts 選項；do(k) 回 { t 結果, c 顏色, keep 還能再來 }；花時間的選項被打斷回 null
const EV = {
  bones: { opts: ['search', 'leave'], do(k, f, rm) {
    if (k === 'leave') return { t: EVS.bones.left, keep: 1 };
    if (!dunChannel(DSTP.event)) return null;
    const s = ri(3, 10), got = [`銀 ${s} 兩`]; P.gold += s;
    if (ITEMS.gu_page && rnd() < 0.1) { addItem('gu_page', 1); got.push(ITEMS.gu_page.n); }
    let t = dtx(EVS.bones.found, { what: got.join('、') });
    if (DTHEME.rise && rnd() < 0.25) { const k0 = roomK(rm), p = freeNear(k0 % MW, (k0 / MW) | 0); if (p) { dunFoe('corpse', p, f).aw = 1; t += EVS.bones.rise; } }
    return { t, c: 'good' };
  } },
  picker: { opts: ['take', 'leave'], do(k) {
    if (k === 'leave') return { t: EVS.picker.left };
    S.dun.esc = 1; return { t: EVS.picker.took, c: 'good' };
  } },
  seep: { opts: ['drink', 'leave'], do(k) {
    if (k === 'leave') return { t: EVS.seep.left, keep: 1 };
    P.fat = clamp(P.fat - 5, 0, 100);
    if (typeof sickCatch === 'function') sickCatch('fuji', 0.2, 'seep');   // 腹疾（V2-U）；沒有傷病就只是解渴
    return { t: EVS.seep.drank, c: 'good' };
  } },
  oldfire: { opts: ['rest', 'dig'], do(k) {
    if (k === 'dig') { addItem('wood', 2); return { t: dtx(EVS.oldfire.dug, { what: ITEMS.wood.n + ' ×2' }), c: 'good' }; }
    if (!dunChannel(DSTP.event)) return null;
    P.fat = clamp(P.fat - 6, 0, 100); return { t: EVS.oldfire.rested, c: 'good' };
  } },
  // 敲牆：旁邊的實格挖成小室接過來，裡面一口沒上鎖的箱子（同層的表）；生成時擲好的一半機率還守著一群怪
  wall: { opts: ['knock', 'leave'], do(k, f, rm, F) {
    if (k === 'leave') return { t: EVS.wall.left, keep: 1 };
    if (!dunChannel(1)) return null;
    const st = dst(f), w = rm.d.wall; st.wall = w.slice();
    const t1 = F.t1, items = [{ id: 'gold', n: ri(t1.silver[0], t1.silver[1]) }];
    if (rnd() < SHL_DATA.DUN_CHEST.eqP) items.push(lootEq(t1.eq)); else items.push(chestMat(pick(t1.mats.filter(([id]) => ITEMS[id]))));
    S.cont[chestK({ x: w[0], y: w[1] })] = { items, lock: 0, lock0: 0, z: -1, free: 0, holy: 0, evid: 0 };
    dunRebuild();
    let t = EVS.wall.opened;
    if (rm.d.mon) {
      const c = cellXY(w), names = [];
      rm.d.mon.forEach((id, i) => { const p = i ? freeNear(c[0], c[1]) : c; if (p) { dunFoe(id, p, f); names.push(FOE[id].name); } });
      t += dtx(EVS.wall.mon, { what: names.join('、') });
    }
    return { t, c: rm.d.mon ? 'bad' : 'good' };
  } },
  pack: { opts: ['open', 'leave'], do(k) {
    if (k === 'leave') return { t: EVS.pack.left, keep: 1 };
    let got;
    if (rnd() < 0.5) { const m = pick(DTHEME.mats.filter(([id]) => ITEMS[id])), n = m[1] * (rnd() < 0.5 ? 1 : 2); addItem(m[0], n); got = ITEMS[m[0]].n + (n > 1 ? ' ×' + n : ''); }
    else { addItem('bread', 2); got = ITEMS.bread.n + ' ×2'; }
    return { t: dtx(EVS.pack.opened, { what: got }), c: 'good' };
  } }
};
// 地城裡事件放出來的怪：守在原地的一群（同 dun.js dunInit 的欄位）
function dunFoe(id, p, f) { const e = spawnFoe(id, p[0], p[1]); Object.assign(e, { dun: 1, grp: 90 + f, hx: p[0], hy: p[1], ri: 1, elite: 0, boss: 0, gold: 0 }); return e; }
// 地圖陣列照現在的狀態重蓋（敲開牆之後）；地面的預繪要清掉
function dunRebuild() { if (typeof GCACHE !== 'undefined') GCACHE.clear(); CUR_MAP = null; mapArrays(mapId()); fireSync(); dunArrive(); }
function evPanel(k) {
  const f = curF(), F = dunLayout(f), rm = evRoom(F), id = rm.d.id, T = EVS[id], st = dst(f);
  if (st.ev) return log(DS.desc.eventDone);
  if (!st.met) { st.met = 1; mapSet(k, O.EV_BONES + EV_IDS.indexOf(id)); }
  openPanel({ msg: '', cls: '',
    render() {
      const opts = this.msg ? optHTML({ act: 'close', label: '離開' }) : EV[id].opts.map(o => optHTML({ act: 'c', arg: o, label: esc(T.opts[o][0]), extra: esc(T.opts[o][1]) })).join('');
      return { title: T.title, body: `<p class="say me">${esc(this.msg || T.text)}</p><div class="opts">${opts}</div>` };
    },
    on: { c(o) {
      const r = EV[id].do(o, f, rm, F);
      if (PANEL !== this) return;
      if (!r) { if (S.over) return; this.msg = DS.log.broke; log(DS.log.broke, 'bad'); return; }
      this.msg = r.t; log(r.t, r.c || '');
      if (r.keep) return;
      st.ev = 1; const kk = roomK(rm);
      if (id === 'picker' || id === 'pack') mapSet(kk, 0); else if (OB[kk]) mapSet(kk, OB[kk], 1);
    } } });
}

/* ---------- 休息房：舊火塘。歇腳 1 小時疲累 −10；生火、睡照露宿（camp.js 的 campLight、campSleep） ---------- */
function hearthMenu() {
  const R = SHL_DATA.DUN_REST, f = fireNear(P.x, P.y), li = lightInfo();
  UI.choice('舊火塘', '一圈燒黑的窯磚圍著一個火塘，旁邊的牆被煙燻得發亮。這間窯室只有一個口，外頭的東西不容易摸進來。'
    + (f ? '\n' + DS.desc.restFire : '\n生火要柴 2、火折子 1；睡覺時有火，回復才足。'), [
    [`歇腳（${DSTP.rest * DSTEP} 分鐘・疲累 −${R.restFat}）`, () => {
      if (!dunChannel(DSTP.rest)) { if (!S.over) log(DS.log.broke, 'bad'); return; }
      P.fat = clamp(P.fat - R.restFat, 0, 100); log(dtx(DS.log.rest, { n: R.restFat }).replace('閂上門', '靠著火塘'), 'good'); UI.refresh();
    }],
    f ? ['添一根柴', () => addWood(f, 1)] : ['生火' + (li.lack.length ? '（缺' + li.lack.join('、') + '）' : ''), () => campLight()],
    ['睡', () => campSleep()],
    ['離開']]);
}

/* ---------- 採集點：粗鐵礦脈、骨粉堆。一次 2 小時，照 gather.js 的疲累與收成；這一輪挖完就沒了 ---------- */
// 撞上去直接挖（跑條，act.js）
function veinPrompt(k, go) {
  const f = curF(), rm = gRoom(dunLayout(f)), st = dst(f), id = rm.d.item, nm = ODEF[OB[k]].n;
  if (st.g <= 0) return log(`${nm}已經挖空了。`);
  if (dangerNear()) return log('附近有敵人，沒辦法專心挖。', 'bad');
  const h = gatherHours('ore'), fat = gatherFat('ore');
  if (!go) return actRing(h * 60, '挖礦', () => veinPrompt(k, 1));
  if (!passTime(h * 60, { fat: fat / h })) { if (!S.over) log('你被打斷了，什麼也沒挖到。', 'bad'); return; }
  st.g--; gatherYield({ kind: 'ore', item: id }); if (st.g <= 0) mapSet(k, OB[k], 1);
  UI.refresh();
}

/* ---------- 撞上地城物件（game.js interactObj 叫）：回 true＝接手了 ---------- */
function dunObj(k, o) {
  if (outdoors() || !o) return false;
  if (o >= O.TRAP_ROCK && o <= O.TRAP_TRIP) { trapPrompt(k); return true; }
  if (o === O.DEVENT || (o >= O.EV_BONES && o <= O.EV_PACK)) { evPanel(k); return true; }
  if (o === O.HEARTH) { hearthMenu(); return true; }
  if (o === O.VEIN_FE || o === O.BONEDUST) { veinPrompt(k); return true; }
  return false;
}

/* ---------- 回程卷軸與回地面 ---------- */
// 回程卷軸：地城裡讀 2 步（10 分鐘），被碰上就斷、卷軸還在；讀完才扣，回到窯口外
function dunScroll() {
  if (outdoors() || !S.dun) return log('回程卷軸只能在地城裡讀。');
  if (!countItem('scroll_back')) return;
  log('你展開回程卷軸，低聲念起上頭的字……');
  if (!dunChannel(DSTP.scroll)) { if (!S.over) log(DS.log.scrollBreak, 'bad'); return; }
  takeItems('scroll_back', 1); dunRecall(); log(dtx(DS.log.scroll, { name: '亂葬古窯' }), 'good');
}
// 立刻回到窯口外（撤出、回程卷軸、引歸咒共用）。帶著撿骨人的話這時才算救出。回 false＝不在地城裡
function dunRecall() {
  if (!S || outdoors()) return false;
  gotoMap('wild', GY_MOUTH[0], GY_MOUTH[1] + 1);
  if (S.dun.esc) {
    S.dun.esc = 0; const n = ri(PICKER_PAY[0], PICKER_PAY[1]); P.gold += n; lawDeed('alms', true);   // 輕善
    log(`撿骨人出了窯口，連聲道謝，硬塞給你 ${n} 兩銀子，說回去一定跟撿骨師提你。`, 'good');
  }
  save(); UI.refresh(); return true;
}
