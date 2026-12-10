'use strict';
/* V2-TB 大事件・白虎軍換防（SPEC-V2-CAL 第 2 節「白虎軍換防」）。共用工具 ev2*（evt_flood.js）；圖在 art_evt3.js（物件 1320–1323）。
 * 每年固定：秋第 3 日清晨起事，四天：舊軍整裝 1 日 → 新軍進城 2 日 → 交接 1 日。地點鎮西城（城門、校場、軍城）與官道。
 *   秋第 3 日已經有別的大事件在進行：這一年不辦（記一句進大事紀錄與世間誌）。ACT_FAST 底下照 evt.js 的規矩不自己起（要 EVT_RAND）。
 *   它佔大事件的位子（進行中別的大事不起），但結束時不排 20 日的間隔（包 evtEnd：換防落幕後把 gap 還原成開始前的值）。
 * 看得到的：官道與鎮西城東邊一列行軍的兵與輜重車（一格一格往前走，走到頭重來）、東門內夾道看熱鬧的人與酒食桌、
 *   校場上兩隊對列（整裝只有舊軍一排；交接兩排、兩面旗）、軍城空地多出一排營帳、軍需帳旁一堆軍需箱。
 * 正路：迎新軍（進城那兩天撞東門內的酒食桌獻一份吃食：白虎 +1.5，最多 3 份）；在役白虎軍交接那天撞校場的名冊桌跟著點驗（2 小時，白虎 +3、15 兩）；
 *   替軍需官清點軍需箱（1 小時，鎮西財庫付 6 兩，最多 3 箱）。
 * 暗路：進城、交接那幾天東口關不翻擔子（帶贓、帶違禁進出：一成五被新來的軍官盯上，照常盤查）；撬軍需箱倒一箱出去（偷竊，貨帶官物記號，黑市收）；
 *   整裝那天找軍需官冒領舊軍的餉（一次，成了 25 兩，被識破當場喊人）。
 * 不管：沒有壞結局，只是錯過；新將領的脾氣擲出來：接下來一年東口關查贓鬆（×0.6）或嚴（×1.5），記在世間誌。
 * 結局：迎新送舊（做過正路）、渾水摸魚（做過暗路）、各取所需（都做過）、照例換防（沒插手）。
 * 存檔：S.evt.cur.d（col：行軍隊伍在各圖走到第幾格）；S.evt.x.rt = { yr 辦過（或不辦）的那一年, lax −1 鬆／1 嚴, until 到哪天 }。 */
const ROTA = {
  ST: [['pack', '舊軍整裝', 1], ['march', '新軍進城', 2], ['hand', '交接', 1]], SEASON: 2, DAY: 3,
  TOAST: 3, COUNT: 3, PAY: { count: 6, check: 15, fraud: 25 }, SEEN: 0.15, LAX: [0.6, 1.5], YEAR: 120
};
const ROTA_AT = { crowd: [[75, 38], [77, 38], [79, 38], [82, 38], [84, 38], [75, 42], [77, 42], [79, 42], [82, 42], [84, 42]], table: [85, 44],
  old: [[19, 23], [20, 23], [21, 23], [22, 23], [24, 23], [25, 23], [26, 23], [27, 23]], neu: [[19, 25], [20, 25], [21, 25], [22, 25], [24, 25], [25, 25], [26, 25], [27, 25]],   // 兩排往北一格：新軍那排別壓在草靶上
  flag: [[23, 23], [23, 25]], roll: [29, 25], tent: [[36, 20], [39, 20], [42, 20], [45, 20]], crate: [[32, 28], [32, 30], [33, 29]],
  col: { guandao: [[108, 39], [47, 2]], zhenxi: [[110, 40], [33, 25]] } };
const rotaEv = () => ev2Ev('rotate');
const rotaSt = (e) => ROTA.ST[e.st][0];
const rotaX = () => ev2X('rt', { yr: -1, lax: 0, until: 0 });
Object.assign(DEED, { ev2_fraud: { cls: 'evil', base: 2 } }); DEED_N.ev2_fraud = '冒領軍餉';

let ROTA_POS = null;
function rotaPos() {
  if (ROTA_POS || mapId() !== 'zhenxi') return ROTA_POS;
  const used = new Set(), f = (p, r) => {
    for (let n = 0; n <= (r === undefined ? 2 : r); n++) for (let dy = -n; dy <= n; dy++) for (let dx = -n; dx <= n; dx++) {
      if (Math.max(Math.abs(dx), Math.abs(dy)) !== n) continue; const a = p[0] + dx, b = p[1] + dy, k = K(a, b);
      if (inb(a, b) && !used.has(k) && !OB[k] && passable(a, b) && BIN[k] < 0) { used.add(k); return [a, b]; }   // 不看當下站著的人（鎮民會走開），免得列隊歪掉
    }
    return p;
  };
  const L = (a, r) => a.map(p => f(p, r));
  return (ROTA_POS = { crowd: L(ROTA_AT.crowd), table: f(ROTA_AT.table), old: L(ROTA_AT.old, 1), neu: L(ROTA_AT.neu, 1), flag: L(ROTA_AT.flag, 1), roll: f(ROTA_AT.roll), tent: L(ROTA_AT.tent), crate: L(ROTA_AT.crate) });
}

/* ---------- 起事（每天清晨 dawn 看日子）、結局 ---------- */
const rotaDate = (d) => { const T = SHL_DATA.TIME; return { s: Math.floor((d - 1) / T.SEASON_DAYS) % 4, td: ((d - 1) % T.SEASON_DAYS) + 1, yr: Math.floor((d - 1) / T.YEAR_DAYS) }; };
// 回 'start'（該起事）、'skip'（今年碰上別的大事，不辦）、null（不是日子／辦過了）
function rotaTry(d) { const t = rotaDate(d); if (t.s !== ROTA.SEASON || t.td !== ROTA.DAY || rotaX().yr === t.yr) return null; return evtNow() ? 'skip' : 'start'; }
function rotaDawn(d) {
  const r = rotaTry(d); if (!r || evtRandOff()) return; rotaX().yr = rotaDate(d).yr;
  if (r === 'skip') { const e = evtNow(); evtLog(`今年秋天白虎軍該換防，碰上${TW_NAME[e.town] || ''}${evtDef(e).n}，將軍府行文：換防延到明年。`); ev2Chron('白虎軍今年碰上大事，沒有換防。'); return; }
  evtStart('rotate', 'zhenxi', d);
}
function rotaEnter(ev, i) {
  const k = ROTA.ST[i][0];
  if (k === 'pack') evtLog('【換防】白虎軍一年一換防。鎮西城的舊軍在校場整裝，軍需帳旁堆滿了要交接的軍需箱。');
  if (k === 'march') evtLog('【換防】新來的白虎軍從官道開進鎮西城，城門口擠滿了看熱鬧的人。');
  if (k === 'hand') evtLog('【換防】校場上兩隊對列，舊軍把軍旗交到新軍手上。');
}
function rotaEnd(ev, d) {
  const x = ev.d, X = rotaX(), good = x.toast + x.check + x.count > 0, bad = x.smug + x.crate + x.fraud > 0;
  X.lax = ev2R('rtlax', d) < 0.5 ? -1 : 1; X.until = d + ROTA.YEAR - 1;
  const name = good && bad ? '各取所需' : good ? '迎新送舊' : bad ? '渾水摸魚' : '照例換防';
  const temper = X.lax < 0 ? '性子寬，東口關查得鬆了' : '是個狠角色，東口關查得嚴了';
  ev2Chron(`白虎軍換防，新來的將領${temper}。`);
  const me = [x.toast && `獻酒食 ${x.toast} 份`, x.check && '跟著點驗', x.count && `清點軍需 ${x.count} 箱`, x.smug && `趁亂帶貨過關 ${x.smug} 回`, x.crate && `倒賣軍需 ${x.crate} 箱`, x.fraud && '冒領了一份餉'].filter(Boolean);
  return { res: bad && !good ? 'hard' : 'held', name, line: `鎮西城白虎軍換防（${name}）。新將領${temper}（一年）。${me.length ? '你' + me.join('、') + '。' : '你沒有插手。'}` };
}
EVT_DEFS.rotate = {
  n: '白虎軍換防', stages: ROTA.ST.map(([k, n, days]) => ({ k, n, days })),
  roll: () => null,   // 固定日子，在 dawn 起
  start(ev) { Object.assign(ev.d, { toast: 0, check: 0, count: 0, smug: 0, smugD: -1, crate: 0, got: [], fraud: 0, fraudTry: 0 }); },
  enter: rotaEnter, day() {}, end: rotaEnd,
  dawn: rotaDawn,
  towns: () => ['zhenxi'],
  tag: (ev) => `鎮西換防・${ROTA.ST[ev.st][1]}`,
  what: (ev) => ({ pack: '舊軍在校場整裝。可以替軍需官清點軍需箱；也有人趁機冒領舊軍的餉。', march: '新軍進城：東門內擺了酒食桌，獻一份吃食迎新軍。這兩天東口關亂哄哄，不翻擔子。', hand: '校場交接：在役的白虎軍撞名冊桌跟著點驗。庫房交接的空檔，軍需箱沒人看著。' })[rotaSt(ev)],
  rumor: (ev) => ({ pack: '鎮西城的白虎軍要換防了，舊軍在收拾行李。', march: '官道上一長列白虎軍往鎮西開，說是新來的。', hand: '鎮西城校場今天交旗，新將領上任。' })[rotaSt(ev)],
  notice: (ev) => ['白虎軍換防', ({ pack: `舊軍整裝：軍需官找人清點軍需箱，一箱 ${ROTA.PAY.count} 兩。`, march: '新軍進城：城門口夾道相迎，有酒食的請擺上東門內的長桌。', hand: '校場交接：在役白虎軍到名冊桌前點驗。' })[rotaSt(ev)]],
  view(ev) {
    const x = ev.d;
    return ev2Num([['bread', '獻酒食', `${x.toast}／${ROTA.TOAST}`], ['dogtag', '點驗', x.check ? '點過了' : '—'], ['parcel', '清點', `${x.count}／${ROTA.COUNT}`],
      x.smug && ['salt', '帶貨過關', x.smug], x.crate && ['bag', '倒賣軍需', x.crate], x.fraud && ['ui_coin', '冒領', '一份']])
      + '<p class="note">沒有壞結局，不管就只是錯過。交接完新將領上任，他的脾氣擲出來：接下來一年東口關查贓鬆一點或嚴一點（世間誌記一筆）。換防結束不擋下一件大事。</p>';
  }
};
// 例行的換防不排 20 日間隔
{ const E0 = evtEnd; evtEnd = function (ev, d) { const g = evtS().gap; E0(ev, d); if (ev.key === 'rotate') evtS().gap = g; }; }

/* ---------- 看得到的：校場兩隊、旗、營帳、軍需箱、酒食桌、名冊桌；夾道的人 ---------- */
EV2_OBJ.push(() => {
  const ev = rotaEv(); if (!ev || mapId() !== 'zhenxi') return [];
  const A = rotaPos(), k = rotaSt(ev), x = ev.d, out = [];
  out.push([A.flag[0][0], A.flag[0][1], O.ROTA_FLAG, 0]);
  if (k === 'hand') { out.push([A.flag[1][0], A.flag[1][1], O.ROTA_FLAG, 1]); out.push([A.roll[0], A.roll[1], O.ROTA_TABLE, 1]); }
  if (k !== 'pack') A.tent.forEach(([a, b], i) => out.push([a, b, O.ROTA_TENT, i % 2]));
  if (k !== 'march') A.crate.forEach(([a, b], i) => { if (!x.got.includes(i)) out.push([a, b, O.ROTA_CRATE]); });
  if (k === 'march') out.push([A.table[0], A.table[1], O.ROTA_TABLE, 0]);
  return out;
});
const ROTA_OLD = { head: 'helmet', hair: '#333', body: 'armor', cloth: '#2a2a34', pants: '#22222a' }, ROTA_NEU = { head: 'helmet', hair: '#333', body: 'armor', cloth: '#4a2a2a', pants: '#22222a' };
ev2Def('ro_old', '舊軍的白虎兵', '換防回去的', ROTA_OLD, ['「守了一年，總算能回去了。」', '「新來的那位將軍，聽說不好伺候。」'], { lvl: 9, brave: 1 });
ev2Def('ro_neu', '新軍的白虎兵', '換防來的', ROTA_NEU, ['「這就是鎮西城？」', '「立正！別東張西望。」'], { lvl: 9, brave: 1 });
['a', 'b'].forEach((s, i) => ev2Def('ro_crowd' + s, '看熱鬧的人', '鎮西城的人', i ? { head: 'bun', hair: '#2a2420', skin: 1, body: 'dress', cloth: '#6a5a4a' } : { head: 'short', hair: '#3a3028', skin: 2, body: 'tunic', cloth: '#5a5a48', pants: '#3a3430' },
  ['「來了來了！」', '「瞧那旗！」', '「新將軍騎的是白馬嗎？」'], { lvl: 1 }));
// 列隊的、夾道的人一多，頭上冒的話疊成一片：站定了就少說話（ev2 的人原本每步 3%）
{ const NT0 = npcTurn; npcTurn = function (e) {
  if (!e.ev2 || !/^rt[onc]\d/.test(e.ev2) || e.dead || e.down || e.st === 'h' || e.st === 'f' || e.x !== e.at[0] || e.y !== e.at[1]) return NT0(e);
  if (rnd() < .004) UI.emote(e, pick(DEF[e.def].lines));
}; }
EV2_ENT.push(() => {
  const ev = rotaEv(), w = {}; if (!ev || mapId() !== 'zhenxi') return w;
  const A = rotaPos(), k = rotaSt(ev);
  A.old.forEach((at, i) => (w['rto' + i] = { def: 'ro_old', at }));
  if (k === 'hand') A.neu.forEach((at, i) => (w['rtn' + i] = { def: 'ro_neu', at }));
  if (k === 'march') A.crowd.forEach((at, i) => (w['rtc' + i] = { def: 'ro_crowd' + (i % 2 ? 'b' : 'a'), at }));
  return w;
});

/* ---------- 行軍的隊伍：一列兵加一輛輜重車，沿著事先找好的路一格一格往前走。走到哪一格記在 ev.d.col[圖]（存檔），讀檔、回到這張圖接著走 ---------- */
DEF.ro_col = Object.assign({}, DEF.ro_neu, { id: 'ro_col', n: '行軍的白虎兵', role: '換防來的', lines: ['「讓開！行軍！」', '「腳下別停！」'] });
DEF.ro_cart = Object.assign({}, DEF.ro_neu, { id: 'ro_cart', n: '輜重車', role: '換防的軍需', lines: ['（騾子打了個響鼻。）'] });
const ROTA_N = 6, ROTA_CART = 3;
let ROTA_COL = null;
const rotaColWant = () => { const ev = rotaEv(); return !!ev && rotaSt(ev) === 'march' && !!ROTA_AT.col[mapId()]; };
const rotaColT = () => { const d = rotaEv().d; return d.col || (d.col = {}); };   // 舊檔沒有 col：從頭排
function rotaColSync() {
  if (!S || !S.ents) return;
  const want = rotaColWant();
  if (ROTA_COL && (!want || ROTA_COL.map !== mapId() || ROTA_COL.ob !== OB || (!ROTA_COL.path && S.t >= ROTA_COL.retry))) ROTA_COL = null;
  if (!ROTA_COL && S.ents.some(e => e.rtCol !== undefined)) S.ents = S.ents.filter(e => e.rtCol === undefined);
  if (!want || ROTA_COL) return;
  const [s, t] = ROTA_AT.col[mapId()], m0 = mkNpc(DEF.ro_col), p = findPath(m0, s[0], s[1], t[0], t[1], 20000);
  ROTA_COL = { map: mapId(), ob: OB, path: null, retry: S.t + 60, t: ROTA_N - 1, ents: [] };
  if (!p || p.length < ROTA_N + 2) return;   // 城門關著之類走不通：一個時辰後再找
  ROTA_COL.path = [K(s[0], s[1])].concat(p.slice().reverse());
  const t0 = rotaColT()[mapId()]; if (t0 >= ROTA_N - 1 && t0 < ROTA_COL.path.length) ROTA_COL.t = t0;
  for (let i = 0; i < ROTA_N; i++) {
    const m = i === ROTA_CART ? mkNpc(DEF.ro_cart) : mkNpc(DEF.ro_col), k = ROTA_COL.path[ROTA_COL.t - i];
    Object.assign(m, { id: 'rtcol' + i, rtCol: i, rtCart: i === ROTA_CART ? 1 : 0, x: k % MW, y: (k / MW) | 0 }); ROTA_COL.ents.push(m); S.ents.push(m);
  }
}
function rotaColStep() {
  const C = ROTA_COL; if (!C || !C.path) return; const L = C.path;
  if (C.t + 1 >= L.length) { ROTA_COL = null; delete rotaColT()[C.map]; return; }   // 走到頭：進城（或出了圖），下一列從頭來
  const nk = L[C.t + 1], nx = nk % MW, ny = (nk / MW) | 0, o = entAt(nx, ny);
  if ((P.x === nx && P.y === ny) || (o && o.rtCol === undefined)) return;   // 有人擋路就等
  C.t++; rotaColT()[C.map] = C.t;
  C.ents.forEach((e, i) => { const k = L[Math.max(0, C.t - i)], x = k % MW, y = (k / MW) | 0; if (x !== e.x || y !== e.y) { e.fx = x < e.x ? -1 : x > e.x ? 1 : e.fx; moveEnt(e, x, y); } });
}
{ const NS0 = npcSync; npcSync = function () { NS0(); rotaColSync(); }; }
{ const L0 = loadState; loadState = function (o) { ROTA_COL = null; return L0(o); }; }   // 讀檔：存檔裡的那列收掉，照 ev.d.col 重排
{ const NT0 = npcTurn; npcTurn = function (e) { if (e.rtCol === undefined) return NT0(e); if (e.rtCol === 0) rotaColStep(); }; }
{ const UI0 = UI.interact; UI.interact = (e) => { if (e.rtCol === undefined) return UI0(e); say(e, pick(DEF[e.def].lines)); }; }
{ const de0 = drawEnt; drawEnt = function (e, p, now) {
  if (!e.rtCart) return de0(e, p, now);
  const s = OBJSPR[O.MCART]; if (!s) return; const im = s.v[0][((now / 300) | 0) % 2], sx = Math.round(p[0] * 16 - camx), sy = Math.round(p[1] * 16 - camy);
  vg.save(); if (e.fx > 0) { vg.translate(sx + 16, 0); vg.scale(-1, 1); vg.drawImage(im, -8, sy - 10); } else vg.drawImage(im, sx - 8, sy - 10); vg.restore();
}; }

/* ---------- 撞上去：獻酒食、點驗、清點或倒賣軍需箱 ---------- */
const rotaIdx = (L, a, b) => L.findIndex(([p, q]) => p === a && q === b);
ODEF[O.ROTA_TABLE].hint = (k, a, b) => {
  const ev = rotaEv(), A = rotaPos(); if (!ev || !A) return { how: '撞上去', act: '看', t: '', st: '一張長桌', off: true, need: '' };
  if (a === A.roll[0] && b === A.roll[1]) {
    if (ev.d.check) return { how: '撞上去', act: '點驗', t: '', st: '你點過了', off: true, need: '' };
    return wlIn() ? ev2H('跟著點驗', '2 小時', `白虎 +3・${ROTA.PAY.check} 兩`) : { how: '撞上去', act: '點驗', t: '', st: '舊軍新軍對著名冊點人頭', off: true, need: '要在役的白虎軍（營兵以上）・渡陰關守關老卒那裡從軍' };
  }
  if (ev.d.toast >= ROTA.TOAST) return { how: '撞上去', act: '獻酒食', t: '', st: '桌上擺滿了', off: true, need: '' };
  return foodIds().length ? ev2H('獻酒食', '', `一份吃食・白虎 +1.5・還能擺 ${ROTA.TOAST - ev.d.toast} 份`) : { how: '撞上去', act: '獻酒食', t: '', st: '迎新軍的酒食桌', off: true, need: needItem('bread', '吃食都算') };
};
ODEF[O.ROTA_TABLE].go = (a, b) => {
  const ev = rotaEv(), A = rotaPos(); if (!ev || !A) return; const x = ev.d;
  if (a === A.roll[0] && b === A.roll[1]) {
    if (x.check || !wlIn()) return;
    return ev2Work(120, '點驗', () => { x.check = 1; facRep('warlord', 3, '換防點驗'); P.gold += ROTA.PAY.check; log(`你跟著把舊軍的名冊、兵器一樣一樣點給新軍，新將領記了你一筆功，賞 ${ROTA.PAY.check} 兩。`, 'good'); });
  }
  const f = foodIds()[0]; if (!f || x.toast >= ROTA.TOAST) return;
  takeItems(f, 1); x.toast++; facRep('warlord', 1.5, '迎新軍'); favorAdd(0.5, 'rotate', 'zhenxi');
  UI.float(a, b, '迎新軍', '#dfe6ee'); log(`你把${ITEMS[f].n}擺上酒食桌，走過的白虎兵朝你點了點頭。`, 'good'); UI.refresh();
};
ODEF[O.ROTA_CRATE].hint = (k, a, b) => {
  const ev = rotaEv(); if (!ev) return { how: '撞上去', act: '看', t: '', st: '軍需箱', off: true, need: '' };
  return ev2H('清點或倒賣', '1 小時／半小時', `清點 ${ev.d.count}／${ROTA.COUNT}・${ROTA.PAY.count} 兩；倒一箱出去算偷`);
};
ODEF[O.ROTA_CRATE].go = (a, b) => {
  const ev = rotaEv(), A = rotaPos(); if (!ev || !A) return; const x = ev.d, i = rotaIdx(A.crate, a, b); if (i < 0 || x.got.includes(i)) return;
  UI.choice('軍需箱', '貼著白虎軍封條的木箱，舊軍點給新軍之前都得清點一遍。', [
    [x.count < ROTA.COUNT ? `替軍需官清點（1 小時・${ROTA.PAY.count} 兩）` : '（清點的活兒做完了）', x.count < ROTA.COUNT ? () => ev2Work(60, '清點', () => { x.count++; const p = ev2Pay('zhenxi', ROTA.PAY.count); facRep('warlord', 0.5, '清點軍需'); log(`你一箱一箱對著單子點清了（${x.count}／${ROTA.COUNT}），軍需官付了 ${p} 兩。`, 'good'); }) : null],
    ['趁交接的空檔倒一箱出去（犯罪）', () => ev2Steal('倒軍需', 30, 30, (seen) => {
      x.got.push(i); x.crate++; addItem('pot_hp', 2, 'guan'); addItem('ration', 3, 'guan'); if (seen) facRep('warlord', -4, '倒賣軍需');
      log(`你撬開封條，把傷藥、乾糧裝進包袱${seen ? '——有人看見了' : '。封條上是官物的記號，黑攤收'}。`, 'crime');
    })]]);
};
for (const o of ['ROTA_TENT', 'ROTA_FLAG']) ODEF[O[o]].hint = () => ({ how: '撞上去', act: '看', t: '', st: ODEF[O[o]].t, off: true, need: '' });
// 冒領舊軍的餉：整裝那天，軍需官頭上
Object.assign(HB, { ro_fraud: ['ui_coin', '冒領餉銀'] });
const rotaFraudP = () => clamp(0.4 + 0.01 * profLv('tou'), 0.4, 0.75);
WK_TALK.push((e) => { const ev = rotaEv(); return ev && e.def === 'zx_qm' && rotaSt(ev) === 'pack' && !ev.d.fraudTry ? [{ act: 'ro_fraud', label: '冒領舊軍的餉', extra: `冒名頂替・${Math.round(rotaFraudP() * 100)}%`, cls: 'crime' }] : []; });
WK_ON.ro_fraud = function (e) {
  const ev = rotaEv(); if (!ev || ev.d.fraudTry) return; ev.d.fraudTry = 1;
  if (ev2U() < rotaFraudP()) { ev.d.fraud = 1; P.gold += ROTA.PAY.fraud; lawDeed('ev2_fraud', false); this.line = `「……張二狗，餉銀 ${ROTA.PAY.fraud} 兩，畫個押。下一個！」`; log(`你報了一個舊軍的名字，軍需官忙得頭也沒抬，數了 ${ROTA.PAY.fraud} 兩給你。`, 'crime'); }
  else { this.line = '「名冊上的張二狗我認得，不是你這張臉！來人！」'; log('軍需官認得那個名字的主人，當場喊人。', 'bad'); crime('steal', { seenBy: [e], value: ROTA.PAY.fraud }); }
  headRender(); UI.refresh();
};
// 東口關：進城、交接那幾天亂哄哄，帶贓帶違禁的不翻（一成五被新來的軍官盯上，照常盤查）
{ const G0 = zxLawGate; zxLawGate = function () {
  const ev = rotaEv(), c = cargo();
  if (!ev || rotaSt(ev) === 'pack' || P.wanted || !(c.q || c.n) || ev2U() < ROTA.SEEN) return G0();
  if (ev.d.smugD !== day()) { ev.d.smugD = day(); ev.d.smug++; log('換防的隊伍堵在門洞，守卒忙著吆喝，你的擔子看都沒看就過了。', 'crime'); }
  return false;
}; }
// 新將領的脾氣：一年內東口關查贓的機率
{ const P0 = zxStolenP; zxStolenP = function () { const X = S.evt && S.evt.x && S.evt.x.rt; return P0() * (X && X.until >= day() && X.lax ? ROTA.LAX[X.lax < 0 ? 0 : 1] : 1); }; }
FV_STR.why.rotate = '換防時迎新軍';

/* ---------- 說明頁：「大事件」那頁已滿（再加會要捲），兩件另開一頁「火併與換防」（照 evt_snow.js 雪封另開一頁的做法），排在「勢力與城況」後面 ---------- */
{ const HP0 = helpPages; helpPages = function () {
  const p = HP0(); p.push(['火併與換防', kv([
    ['斷路幫火併', `不定：匪勢 ${FEUD.B} 以上、流寇營多時容易起（一次後 ${FEUD.CD} 日內不再起）。放話 2 日 → 火併 3 日 → 立威 1 日。雷豹（紅旗，岔口西北）與魏九（黃旗，岔口東北）搶當家`],
    ['剿匪與護送', `找灰窯鎮衙的里正或破曉營百夫長「報官剿匪」，三個兵跟著你，撞營前的旗攻營（端一處 ${FEUD.PAY.raid} 兩、破曉 +3）。南門外不敢上路的行商：護送一程 2 小時，打退攔路的 ${FEUD.PAY.esc} 兩`],
    ['幫一邊', `頭目頭上投靠；替他撞對面的旗攻營、撞對面的營棚放火（被看見就打起來）。他贏了你是功臣：分贓 ${FEUD.PAY.loot} 兩、以後過岔口不收買路錢。押錯邊，新當家記仇。兩邊都賣兵器賣價 ×${FEUD.ARMS}，賣過對面的每回 ${Math.round(FEUD.CAUGHT * 100)}% 被認出來翻臉`],
    ['端了一邊', '剩下那邊掃場到立威（岔口多設卡、劫道多）：再報官一網打盡，或找他談收手。魏九殘血會求和，收錢放他走是「收錢放人」'],
    ['火併不管', `岔口一帶路險加倍 ${FEUD.RISK} 天。雷豹當家：買路錢漲、劫道更多；魏九當家：買路錢一律 4 兩、黑攤多擺貨`],
    ['白虎軍換防', '每年秋第 3–6 日在鎮西城：舊軍整裝 1 日 → 新軍進城 2 日 → 交接 1 日。那天已有別的大事就不辦。佔大事的位子，但不擋下一件'],
    ['換防能做的', `進城時東門內酒食桌獻吃食（白虎 +1.5）；交接時在役白虎軍撞校場名冊桌點驗（白虎 +3、${ROTA.PAY.check} 兩）；替軍需官清點軍需箱（${ROTA.PAY.count} 兩）。暗路：進城、交接時東口關不翻擔子；撬軍需箱倒賣（官物記號）；整裝那天找軍需官冒領舊軍的餉`],
    ['換防不管', '沒有壞結局。新將領的脾氣擲出來：一年內東口關查贓鬆一點或嚴一點，記在世間誌']])]);
  return p;
}; }
HELP_CAT['火併與換防'] = 1;   // 「生活」那類的分頁已滿一排（再加一頁會換行、別頁要捲），排到「勢力與城況」後面
{ const G = HELP_GROUP.find(g => g.includes('勢力與城況')); G.splice(G.indexOf('勢力與城況') + 1, 0, '火併與換防'); }
HELP_LEAD['火併與換防'] = '「大事件」那頁之外的兩件大事：斷路幫兩個頭目在岔口火併、白虎軍每年秋天在鎮西城換防。正路暗路怎麼插手、不管會怎樣。進行中的按 J 的「大事」頁看。';
