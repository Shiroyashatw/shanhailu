'use strict';
/* V2-GA 黑水盟：用 evil.js 的框架登記第二個派（EVIL.hs）。黑水聲望（鬼市成交記帳，入盟後就是門功）、門路與投名狀（水封包，不能拆）、
 * 鹽驢棚（私鹽道出口的崖腳：白天餵驢的老人，入夜鹽頭秤鹽、驢隊沿小徑走進後巷）、三階三規矩、差事五種（押暗貨、盯稅卡、洗貨、疏通、收帳）、
 * 水票（借給鎮上真的某個人，到期沒還他躲你）、水頭的暗路分成與散夥錢、跟破曉（聲望上限）與天星（借騾車進關）的關係。
 * 數字照舊版 js/evil_data.js 的 D.EVIL_HS、heishui，js/black_data.js 的 REP_DIV、REP_MAX_DAY；框架在 evil.js，畫在 art_hs.js。
 * 存檔 S.hs（讀檔補預設）：rep 黑水聲望、fv 今天在鬼市成交的原價、seen 鬼市去過、run 押暗貨連幾趟沒失手、did 疏通／收帳辦過、watch 盯過稅卡到哪天、
 *   rk／rskip 這一夜的突查擲過了沒、pn 哪一夜在私鹽道擲過緝私、loans 放出去的水票、off 今天來借錢的、road 暗路過路費那一檔、broke 壞過規矩。
 * 測試鉤：window.HS_FORCE = { patrol, look, spot, star, nice, scare, repay: true/false }（有給就照給的，不擲骰）。 */

const HSC = {
  CONTACT: 5, SEAL_H: 30, REP_DIV: 12, REP_DAY: 3,
  RUN: { n: 8, silver: 30, fail: 30, failH: 10, streak: 3, patrol: 0.2 },
  WATCH: { mins: 180, silver: 15, days: 2, raid: 0.5, look: 0.35, spot: 0.4, duck: 20 },
  WASH: { silver: 8 }, FIX: { silver: 15, eyes: 4 }, COL: { cut: 0.2, amts: [20, 30, 50], rate: 0.2 },
  LOAN: { amts: [20, 30, 50], rate: 0.2, days: 10, cut: 0.3, cap: 6, per: 2, fail: 0.15 },
  ROAD: { fees: [0.3, 0.5, 0.7, 1.0], flow: 20, share: 0.5 },
  PART: 100, DAWN_CAP: 9, STAR: { spot: 0.25, rep: -3 },
  CAR: { dep: 1230, step: 4 }   // 驢隊 20:30 出發，一格四分鐘
};
const hsS = () => {
  const d = { rep: 0, fv: 0, seen: 0, run: 0, did: {}, watch: -1, rk: -1, rskip: 0, pn: -1, loans: [], off: null, road: 1, broke: 0 };
  if (!S.hs) S.hs = d; else for (const k in d) if (S.hs[k] === undefined) S.hs[k] = d[k];
  return S.hs;
};
const hsRoll = (k, p) => (window.HS_FORCE && k in window.HS_FORCE ? !!window.HS_FORCE[k] : rnd() < p);
const hsRep = () => (S ? hsS().rep : 0);
const hsIn = () => evIn() === 'hs';
const hsNight = () => SHL_TIME.inHours(DARK.hours, S.t);

/* ---------- 地圖上的位置（官道西段，渡陰關東牆外、私鹽道出口南邊的崖腳） ---------- */
const HSB = { shed: [45, 62], sacks: [[47, 62], [47, 63]], scale: [46, 63], trough: [41, 63], post: [40, 63], yt: [45, 63], old: [42, 62],
  tether: [[41, 64], [42, 64], [43, 64], [44, 64]], stage: [[44, 65], [43, 62]], peek: [42, 35], aside: [[13, 38], [8, 38], [15, 37]],
  route: [[43, 62], [39, 62], [38, 61], [33, 61], [33, 59], [26, 59], [26, 58]] };
const HS_ROUTE = (() => { const R = []; for (let i = 1; i < HSB.route.length; i++) { let [x, y] = HSB.route[i - 1]; const [bx, by] = HSB.route[i]; while (x !== bx || y !== by) { R.push([x, y]); x += Math.sign(bx - x); y += Math.sign(by - y); } } R.push(HSB.route[HSB.route.length - 1]); return R; })();
const HS_CAR = ['hs_sk1', 'hs_dk1', 'hs_dk2', 'hs_dk3', 'hs_sk2'];

/* ---------- 東西與人 ---------- */
Object.assign(ITEMS, {
  hs_seal: { n: '水封包', t: 'quest', v: 0, w: 1, ic: 'hs_seal', desc: '黑水封好的一包東西，封口貼著一道水紋封條。規矩是不拆、不賣、不報官。封條完整。' },
  hs_seal_x: { n: '拆開的水封包', t: 'quest', v: 0, w: 1, ic: 'hs_seal_x', desc: '封條斷了，翹起來的一角露出裡面的油紙。誰看都知道被拆過。' },
  hs_goods: { n: '封貨', t: 'quest', v: 0, w: 1, ic: 'hs_goods', desc: '鹽驢棚發出來的封貨，袋口一道水紋封條。算違禁：過稅卡、碰上緝私的兵都會被扣。' },
  hs_letter: { n: '打點的封包', t: 'quest', v: 0, w: 0, ic: 'hs_letter', desc: '一封信夾著銀票，封口蓋著水紋。送到關樓守關老卒的手上，別讓旁人看見。' },
  hs_bundle: { n: '洗好的貨', t: 'quest', v: 0, w: 2, ic: 'hs_bundle', desc: '記號已經洗掉的一包貨。送到官道驛站的天星騾車，交給馬六。' }
});
MARKS.hs = { n: '黑水封貨', by: [], c: 'smuggle' };
for (const k of Object.keys(ICONS).filter(k => /^hs_/.test(k))) { const [rows, pal] = ICONS[k], [c, g] = mkc(48, 48), [s, sg] = mkc(8, 8); PX(sg, rows, Object.assign({ o: OUT }, pal), 0, 0); g.imageSmoothingEnabled = false; g.drawImage(s, 0, 0, 48, 48); ICOURL.set(k, c.toDataURL()); }
FOE.hs_hunter = Object.assign({}, FOE.assassin, { law: undefined }); FOE.hs_hunter2 = Object.assign({}, FOE.assassin_elite, { law: undefined });
FOE_SPR.hs_hunter = FOE_SPR.bandit; FOE_SPR.hs_hunter2 = FOE_SPR.deserter || FOE_SPR.bandit;
Object.assign(DEED, { hs_bribe: { cls: 'evil', base: 1 }, loan_forgive: { cls: 'good_light', base: 0.5 }, loan_payoff: { cls: 'good_mid', base: 1.5 } });
Object.assign(DEED_N, { hs_bribe: '行賄', loan_forgive: '銷帳', loan_payoff: '替人還帳' });
const HS_LOOK = { yt: { head: 'beard', hair: '#3a3028', skin: 2, body: 'apron', cloth: '#5a5a4a' }, old: { head: 'bald', hair: '#bbb', skin: 1, body: 'tunic', cloth: '#6a5a44', pants: '#3a3540' },
  sk: { head: 'hood', hair: '#222', skin: 2, body: 'tunic', cloth: '#24343c', pants: '#2a2622' } };
Object.assign(DEF, {
  hs_yt: { id: 'hs_yt', n: NPC_GEN.nameOf('hs_yt', 'trader', 'm'), role: '鹽驢棚的鹽頭', job: 'trader', temper: 'stingy', lvl: 5, per: 5, fence: 1, map: 'guandao', brave: 1, look: HS_LOOK.yt, pos: HSB.yt, sched: [[0, ...HSB.yt, 0]],
    lines: ['「一斤是一斤，黑水的秤不缺兩。」', '「天亮以前，驢子得回來。」', '「看什麼？沒見過鹽？」'] },
  hs_old: { id: 'hs_old', n: NPC_GEN.nameOf('hs_old', 'drifter', 'm'), role: '餵驢的老人', job: 'drifter', temper: 'mild', lvl: 1, per: 3, map: 'guandao', look: HS_LOOK.old, pos: HSB.old, sched: [[0, ...HSB.old, 1]],
    lines: ['「驢比人老實。」', '「白天沒人，鹽頭夜裡才來。」', '「草料又漲了。」'] },
  hs_sk1: { id: 'hs_sk1', n: '水客', role: '趕驢的水客', job: 'trader', temper: 'quiet', lvl: 4, per: 4, fence: 1, map: 'guandao', look: HS_LOOK.sk, pos: HSB.stage[0], sched: [[0, ...HSB.stage[0], 0]], lines: ['「借過。」', '「別擋道。」'] },
  hs_sk2: { id: 'hs_sk2', n: '水客', role: '趕驢的水客', job: 'trader', temper: 'quiet', lvl: 4, per: 4, fence: 1, map: 'guandao', look: Object.assign({}, HS_LOOK.sk, { skin: 1 }), pos: HSB.stage[1], sched: [[0, ...HSB.stage[1], 0]], lines: ['「……」'] },
  hs_dk: { id: 'hs_dk', n: '鹽驢', role: '馱鹽的驢', job: 'drifter', temper: 'quiet', lvl: 2, per: 1, fence: 1, map: 'guandao', look: HS_LOOK.old, pos: HSB.tether[0], sched: [[0, ...HSB.tether[0], 0]], lines: ['（驢子甩了甩耳朵。）'] },
  hs_px1: { id: 'hs_px1', n: '白虎營兵', role: '緝私的兵', job: 'soldier', temper: 'alert', lvl: 8, per: 6, map: 'guandao', guard: 1, brave: 1, look: (DEF.bh_m1 || DEF.dy_raid1).look, pos: [39, 61], sched: [[0, 39, 61, 2], [12, 39, 61, 2]], lines: ['「私鹽道上的，站住！」'] },
  hs_px2: { id: 'hs_px2', n: '白虎營兵', role: '緝私的兵', job: 'soldier', temper: 'hot', lvl: 8, per: 6, map: 'guandao', guard: 1, brave: 1, look: (DEF.bh_m2 || DEF.dy_raid2).look, pos: [40, 62], sched: [[0, 40, 62, 2], [12, 40, 62, 2]], lines: ['「封貨卸下來！」'] }
});
for (const id of ['hs_yt', 'hs_old', 'hs_sk1', 'hs_sk2', 'hs_dk', 'hs_px1', 'hs_px2']) AFF_GIFT[id] = GIFT_JOB[DEF[id].job];

/* ---------- 擺上地圖 ---------- */
{ const b0 = MAPS.guandao.build;
  MAPS.guandao.build = function () {
    b0();
    for (let y = 60; y <= 65; y++) for (let x = 38; x <= 48; x++) { const k = K(x, y); if (OB[k] === O.CLIFF) continue; OB[k] = 0; delete OVAR[k]; if ((x - 44) ** 2 / 16 + (y - 63) ** 2 / 4 <= 1.2 || (y === 61 && x <= 43) || (y === 62 && x <= 40)) GR[k] = G.TAMP; }
    const put = (x, y, o, v) => { OB[K(x, y)] = o; if (v === undefined) delete OVAR[K(x, y)]; else OVAR[K(x, y)] = v; };
    put(...HSB.shed, O.HS_SHED); put(HSB.shed[0] + 1, HSB.shed[1], O.WIDE); put(...HSB.trough, O.HS_TROUGH); put(HSB.trough[0] + 1, HSB.trough[1], O.WIDE);
    HSB.sacks.forEach(([x, y], i) => put(x, y, O.HS_SACKS, i)); put(...HSB.scale, O.HS_SCALE); put(...HSB.post, O.HS_POST);
    put(...HSB.peek, O.HS_PEEK);
    LIGHTS.push({ x: HSB.shed[0] + 1, y: HSB.shed[1], r: ODEF[O.HS_SHED].l, o: O.HS_SHED });   // 樁上的油燈（build 收燈光時還沒擺上）
  };
}
Object.assign(ODEF[O.HS_PEEK], { hint() { return evJob('hs_watch') ? { how: '走上去', act: '蹲著盯稅卡', t: '3 小時', st: '', off: false } : null; } });

/* ---------- 黑水聲望：鬼市成交原價每 12 兩記 1 點，一天最多 3 點（每天清晨結）；入盟後就是門功 ---------- */
function hsRepAdd(n, why) {
  const s = hsS(); s.rep = Math.max(0, Math.round((s.rep + n) * 10) / 10);
  if (hsIn()) evS().merit = s.rep;
  if (n) log(`黑水聲望 ${n > 0 ? '+' : '−'}${Math.abs(n)}（${s.rep}）${why ? '・' + why : ''}。`, n > 0 ? 'good' : 'bad');
}
{ const SS0 = stallSold; stallSold = function (sh, it, k, p) { SS0(sh, it, k, p); if (sh === 'gui_dy' && S) hsS().fv += p * k; }; }
if (typeof gkDeal === 'function') { const GK0 = gkDeal; gkDeal = function (e, k, idx) { const g0 = P.gold, r = GK0(e, k, idx); if (r && GKL[k] && GKL[k].who === 'gs_ya') hsS().fv += P.gold - g0; return r; }; }
// 入盟：門功就是黑水聲望；在盟裡加減門功＝加減黑水聲望
{ const EM0 = evMerit; evMerit = function (n, why) { if (hsIn()) return hsRepAdd(n, why); return EM0(n, why); }; }
// 一個人只能在一個派：已在別派的不能再立投名狀；拿著黑水的投名狀去別派交不算
{ const EO0 = evOath; evOath = function (id) { if (evIn() && evIn() !== id) return log(`你已經是${EVIL[evIn()].n}的人了。`, 'bad'); return EO0(id); }; }
{ const EG0 = evOathGive; evOathGive = function (how) { const o = evS().oath; return o && o.id === 'hs' ? '「你懷裡揣的是黑水的投名狀，找錯門了。」' : EG0(how); }; }
{ const EJ0 = evJoin; evJoin = function (id) { EJ0(id); if (id === 'hs') { evS().merit = hsRep(); UI.refresh(); } }; }
// 鬼市去過：開市時人在後巷
{ const t0 = MAPS.guandao.tick; MAPS.guandao.tick = function (o) { t0(o); if (!S || mapId() !== 'guandao') return; if (inAlley(P.x, P.y) && gmOpen()) hsS().seen = 1; hsSync(); }; }
const hsContact = () => { const E = evS(); return !E.in && !E.left.hs && !(E.host.hs > 0) && hsS().seen && hsRep() >= HSC.CONTACT; };

/* ---------- 盟的登記（evil.js 的框架讀這個） ---------- */
EVIL.hs = {
  n: '黑水盟', short: '黑水', ranks: ['跑腿', '水客', '水頭'], merit: [0, 12, 36], days: [0, 0, 30], karma: [KT_G, KT_G, KT_N],
  feat: [null, { key: 'hs:run3', label: `押暗貨連 ${HSC.RUN.streak} 趟沒失手` }, { key: 'hs:bond', label: '疏通、收帳各辦成一趟（鬼市與鹽頭都點頭）' }],
  oath: { label: '到鹽驢棚領一個水封包，兩天內原封不動送回後巷', give: {}, days: 2 },
  mark: null,   // 舊版的記號是水票（帳上的），身上沒有掛出來的東西：不會被城門認出、正派的門照進
  hunt: { start: 30, noFlag: 0, p: [0.35, 0.55], foes: [['hs_hunter'], ['hs_hunter', 'hs_hunter2']], pay: 8, title: '黑水的殺手', text: '路邊的蘆葦裡站起一個人，袖口沾著鹽漬。黑水的人來沉江了。' },
  boss: 'gs_ya', stance: '偏邪',
  rules: ['不拆封', '不報官', '不碰人口'],
  jobs: {
    hs_run: { n: '押暗貨', ic: 'salt', min: 0, w: 3, how: `入夜到鹽驢棚找鹽頭領 ${HSC.RUN.n} 件封貨，背到後巷交給我。走東門要過稅卡；走私鹽道，夜裡可能撞上緝私的兵。`,
      pay: () => { P.gold += HSC.RUN.silver; const s = hsS(); if (++s.run >= HSC.RUN.streak && !evS().feat['hs:run3']) evFeat('hs:run3'); return `「貨齊了。${HSC.RUN.silver} 兩。」`; } },
    hs_watch: { n: '盯稅卡', ic: 'ui_explore', min: 0, w: 2, how: '東門外北邊有一堆塌下來的土，蹲在後面盯稅卡 3 小時，記下換哨的時刻。兵看過來就縮回去。',
      pay: () => { P.gold += HSC.WATCH.silver; return `「好。這兩天鬼市睡得安穩些。${HSC.WATCH.silver} 兩。」`; } },
    hs_wash: { n: '洗貨', ic: 'dregs', min: 0, w: 2, how: '這包貨的記號洗掉了，送到官道驛站的天星騾車，交給馬六。', take: () => hsGive('hs_bundle'),
      pay: () => { P.gold += HSC.WASH.silver; return `「馬六收了？${HSC.WASH.silver} 兩跑腿錢。」`; } },
    hs_fix: { n: '疏通', ic: 'scroll', min: 1, w: 2, how: '把這封打點的封包送到關樓，親手交給守關的老卒。旁邊有別的兵看著就別給。', take: () => hsGive('hs_letter'),
      pay: () => { P.gold += HSC.FIX.silver; hsS().did.fix = 1; hsBond(); return `「關上那邊鬆了口。${HSC.FIX.silver} 兩。」`; } },
    hs_col: { n: '收帳', ic: 'hs_ticket', min: 1, w: 2, how: '有人欠了盟裡的水票，去找他把帳收回來，你抽兩成。', take: (j) => hsColTake(j),
      pay: (j) => { const n = Math.round(j.got * HSC.COL.cut); P.gold += n; hsS().did.col = 1; hsBond(); return `「${j.got} 兩收回來了。你的兩成：${n} 兩。」`; } }
  }
};
const hsBond = () => { const d = hsS().did; if (d.fix && d.col && !evS().feat['hs:bond']) evFeat('hs:bond'); };
function hsGive(id) { addItem(id, 1); log(`${DEF.gs_ya.n}把${ITEMS[id].n}塞進你手裡。`, 'crime'); return true; }

/* ---------- 名單：鎮上真的某個人（渡陰關與驛站）。孩童、窮到沒飯吃的（流浪、逃難、乞討的）、官兵、關樓的人不在名單裡 ---------- */
const hsPoor = (d) => d.job === 'drifter' || !!d.beggar || /逃難|難民|乞/.test(d.role || '');
function hsOk(e) {
  const d = DEF[e.def]; if (!d || isKid(e) || hsPoor(d) || d.guard || d.job === 'soldier' || d.tower || /^(hs_|gs_|bh_|px_|dy_)/.test(d.id) && !/^dy_v/.test(d.id)) return false;
  if (typeof childOk === 'function') { const r = childOk(e, 'hs_loan'); if (r === false || (r && r.ok === false)) return false; }
  return true;
}
const hsEnts = () => (mapId() === 'guandao' ? S.ents : (S.maps && S.maps.guandao && S.maps.guandao.ents) || []);
const hsEnt = (def) => hsEnts().find(e => e.def === def && !e.dead) || null;
const hsPool = () => (typeof GD_NPCS !== 'undefined' ? GD_NPCS : []).map(d => hsEnt(d.id) || { k: 'npc', def: d.id }).filter(e => !e.dead && hsOk(e)).map(e => e.def);
const hsWho = (def) => DEF[def] ? DEF[def].n : '某人';

/* ---------- 投名狀：水封包（鹽驢棚領、後巷交；拆了封條就斷了） ---------- */
const hsOath = () => { const o = evS().oath; return o && o.id === 'hs' ? o : null; };
function hsSealTake(e) {
  const o = hsOath(); if (!o || o.got) return false;
  o.got = 1; addItem('hs_seal', 1); say(e, '「牙郎要的。封口別碰，碰了我們都知道。」');
  log(`${eName(e)}從棚下摸出一個水封包交給你。封條是一道水紋，兩天內送回後巷。`, 'crime'); return true;
}
function hsSealGive(e) {
  if (countItem('hs_seal_x')) { takeItems('hs_seal_x', countItem('hs_seal_x')); hsBreak('拆了水封包'); return '「封條斷了。」牙郎把封包丟回桌上，連看都沒看你一眼。'; }
  if (!countItem('hs_seal')) return '「封包呢？」';
  takeItems('hs_seal', 1); evJoin('hs'); if (typeof facBanner === 'function') facBanner('入盟：黑水盟・跑腿');
  return '牙郎對著燈看了看封條，點點頭：「一單一認。以後你就是黑水的跑腿。」';
}
// 拆封、拆貨、拆信：在物品格上點（useItem）。先問一次
const HS_OPEN = { hs_seal: '拆開水封包', hs_goods: '拆開封貨', hs_letter: '拆開打點的封包' };
{ const U0 = useItem; useItem = function (idx) {
  const it = P.inv[idx]; if (!it || !HS_OPEN[it.id]) return U0(idx);
  closePanel(); UI.choice(HS_OPEN[it.id], '封條上一道水紋。黑水的規矩：不拆封。拆了就是壞規矩。', [[HS_OPEN[it.id] + '（壞規矩）', () => hsOpen(it.id)]]);
}; }
function hsOpen(id) {
  if (!countItem(id)) return;
  takeItems(id, 1); if (id === 'hs_seal') addItem('hs_seal_x', 1);
  log(id === 'hs_seal' ? '你撕開封條。裡面是幾包粗鹽、一疊對不上的帳頁——不重要了，封條已經斷了。' : `你拆開了${ITEMS[id].n}。`, 'bad');
  if (id !== 'hs_seal' || hsIn()) hsBreak(HS_OPEN[id]);   // 水封包拆了，牙郎驗封才知道
  UI.refresh();
}

/* ---------- 三條規矩：不拆封、不報官、不碰人口。犯了除名加追殺；還沒入盟的投名狀作廢、照樣記仇 ---------- */
function hsBreak(why) {
  const E = evS(), s = hsS(); s.broke = 1;
  if (hsIn()) { evLeave(false); E.host.hs = Math.max(E.host.hs || 0, HSC.SEAL_H); log(`黑水的人傳話：「${why}。盟裡不留你。」你被除名了。`, 'bad'); if (typeof facBanner === 'function') facBanner('黑水盟・除名'); }
  else { if (hsOath()) E.oath = null; E.host.hs = Math.max(E.host.hs || 0, HSC.SEAL_H); log(`黑水記下了這筆：${why}（敵意 ${E.host.hs}）。`, 'bad'); }
  UI.refresh();
}
DEED_HOOKS.push((kind) => { if (hsIn() && /^(kidnap|renlu_)/.test(kind)) hsBreak('碰了人口'); });
// 報官：盟裡的人、叛出的人去鴉巢或募兵處交帳，對黑水就是報官
{ const ip0 = interactPanel;
  interactPanel = function (e, line) {
    ip0(e, line); if (!HEAD || HEAD.e !== e || !HEAD.on || !HEAD.on.evconf) return;
    const f0 = HEAD.on.evconf; HEAD.on.evconf = function () { const was = !!(evS().left.hs || hsS().rep >= HSC.CONTACT); f0.call(this); if (was && !evIn()) { const E = evS(); E.host.hs = (E.host.hs || 0) + HSC.SEAL_H; hsS().broke = 1; log('黑水知道你去報了官。', 'bad'); } };
  };
}

/* ---------- 鹽驢棚的人與驢、驢隊、緝私的兵（每一步：MAPS.guandao.tick） ---------- */
function hsCarWant() {
  const m = ((S.t - HSC.CAR.dep) % 1440 + 1440) % 1440, out = {}, load = m < 510 || m >= 1410;   // 20:00 起裝鹽，20:30 出發，05:00 驢回棚
  HSB.tether.forEach((p, i) => { out['hs_dk' + (i + 1)] = { def: 'hs_dk', at: p, load: load && i < 3 }; });
  if (m >= 1410) { out.hs_sk1 = { def: 'hs_sk1', at: HSB.stage[0] }; out.hs_sk2 = { def: 'hs_sk2', at: HSB.stage[1] }; }
  else if (m < 510) {
    const head = Math.floor(m / HSC.CAR.step);
    HS_CAR.forEach((id, k) => {
      const i = head - k, def = /dk/.test(id) ? 'hs_dk' : id;
      if (i >= HS_ROUTE.length) { out[id] = null; return; }   // 進了黑水的門
      const at = i < 0 ? (def === 'hs_dk' ? HSB.tether[k - 1] : HSB.stage[0]) : HS_ROUTE[i];   // 1J：還沒出發的水客等在 stage[0]（stage[1] 就是 HS_ROUTE[0]，前面的人走到那裡會疊在一起）
      out[id] = OB[K(...at)] === O.CLIFF ? null : { def, at, load: def === 'hs_dk' };   // 鑽進亂石堆（沒打聽到私鹽道的人看不到那段路）
    });
  }
  return out;
}
function hsSync() {
  const h = hour(), want = hsCarWant();
  want.hs_old = h >= 5 && h < 20 ? { def: 'hs_old', npc: 1 } : null;
  want.hs_yt = hsNight() ? { def: 'hs_yt', npc: 1 } : null;
  for (const id in want) {
    const w = want[id], e = S.ents.find(x => x.id === id);
    if (w && !e) { const m = mkNpc(DEF[w.def]); m.id = id; if (w.npc) placeNear(m, ...DEF[w.def].pos); else { m.x = w.at[0]; m.y = w.at[1]; } m.hsLoad = w.load; if (!w.npc) m.hsCar = 1; S.ents.push(m); }
    else if (!w && e && !(HEAD && HEAD.e === e)) S.ents.splice(S.ents.indexOf(e), 1);
    else if (w && e && !w.npc && !e.dead && (e.x !== w.at[0] || e.y !== w.at[1]) && !(P.x === w.at[0] && P.y === w.at[1])) {
      const fx = e.x, fy = e.y; if (Math.abs(fx - w.at[0]) + Math.abs(fy - w.at[1]) === 1) UI.anim(e, fx, fy);
      if (w.at[0] !== fx) e.fx = w.at[0] > fx ? 1 : -1; e.x = w.at[0]; e.y = w.at[1]; e.hsLoad = w.load;
    } else if (w && e) e.hsLoad = w.load;
  }
  for (const e of S.ents.slice()) if (/^hs_px/.test(e.def) && S.t > e._until && !e._law && !(HEAD && HEAD.e === e)) S.ents.splice(S.ents.indexOf(e), 1);
}
// 驢、水客自己不走（hsSync 擺）；借一步說話的老卒站著等；水票到期沒還的人見了你就躲
{ const NT0 = npcTurn; npcTurn = function (e) {
  if (e.hsCar) return;
  if (e._aside > S.t) return;
  if (e.k === 'npc' && e.st === 'n' && !P._away && S.hs && mdist(e, P) <= 5 && hsS().loans.some(l => l.st === 'late' && l.def === e.def)) {
    if (rnd() < .2) UI.emote(e, '…'); stepTo(e, e.x + Math.sign(e.x - P.x) * 4, e.y + Math.sign(e.y - P.y) * 4); return;
  }
  return NT0(e);
}; }
{ const UI0 = UI.interact; UI.interact = (e) => {
  if (e.def === 'hs_dk') { say(e, pick(['（驢子打了個響鼻。）', '（驢子甩了甩耳朵，低頭嚼草。）', '（驢子不理你。）'])); return; }
  if (e.hsCar && !e.dead) { say(e, pick(DEF[e.def].lines)); return; }
  return UI0(e);
}; }
// 私鹽道上背著封貨：夜裡一夜擲一次，撞上白虎軍緝私的兵（他們上前搜身，照盤查的規矩）
function hsPatrol() {
  const s = hsS(), n = nightOf(S.t);
  if (!hsNight() || !countItem('hs_goods') || s.pn === n || !SALT_PATH.some(([x, y]) => x === P.x && y === P.y)) return;
  s.pn = n; if (!hsRoll('patrol', HSC.RUN.patrol)) return;
  for (const id of ['hs_px1', 'hs_px2']) { const g = mkNpc(DEF[id]); g.id = id; placeNear(g, ...DEF[id].pos); g._until = S.t + 90; g._law = 1; g._call = [P.x, P.y]; g._callT = S.t + 60; S.ents.push(g); UI.emote(g, DEF[id].lines[0].slice(1, -1)); }
  lawSt().insp = S.t; UI.stopAuto(); log('坡下亮起兩支火把——白虎軍緝私的兵堵在私鹽道口！被搜到，封貨就沒了。', 'bad');
}

/* ---------- 盯稅卡：東門外的土堆後面蹲三個時辰；兵看過來要縮回去 ---------- */
function hsWatch(k) {
  k = k || 0; if (!evJob('hs_watch')) return;
  if (k >= 3) { hsS().watch = day() + HSC.WATCH.days; evJobDone('hs_watch'); log('你記下了換哨的時刻：辰時一換、午時一換、申時一換。', 'good'); return; }
  actRing(HSC.WATCH.mins / 3, '盯稅卡', () => {
    passTime(HSC.WATCH.mins / 3, { safe: 1 }); if (S.over || !evJob('hs_watch')) return;
    if (!hsRoll('look', HSC.WATCH.look)) return hsWatch(k + 1);
    const g = S.ents.filter(e => !e.dead && e.k === 'npc' && DEF[e.def].guard && e.st !== 's' && mdist(e, P) <= 10).sort((a, b) => mdist(a, P) - mdist(b, P))[0];
    if (g) { markOn(g, 'sus', 3000); g.fx = P.x < g.x ? -1 : 1; }
    ACT_AT = [...HSB.peek];
    UI.choice('兵看過來了', `${g ? eName(g) : '稅卡的兵'}往土堆這邊張望。`, [
      [`縮回去・${HSC.WATCH.duck} 分`, () => { passTime(HSC.WATCH.duck, { safe: 1 }); log('你把頭埋進枯草裡，等他轉回去。', 'crime'); hsWatch(k + 1); }],
      ['不動', () => { if (hsRoll('spot', HSC.WATCH.spot)) { if (g) { markOn(g, 'warn', 3000); say(g, '「土堆後頭那個，幹什麼的？」'); } evS().job = null; log('被看見了。你只好裝作解手，拍拍土走開。這趟差事砸了。', 'bad'); } else hsWatch(k + 1); }]]);
    ACT_AT = null;
  }, { crime: true });
}
{ const MS0 = mapStepped; mapStepped = function () {
  const r = MS0(); if (!S || S.over || S.arrest || P._away || mapId() !== 'guandao') return r;
  hsPatrol();
  if (P.x === HSB.peek[0] && P.y === HSB.peek[1] && evJob('hs_watch') && !HEAD && !ACT) UI.choice('土堆', '蹲在土堆後頭，看得見東門外的稅卡。', [['盯稅卡・3 小時', () => hsWatch(0)]]);
  return r;
}; }
// 盯過稅卡的兩天：鬼市突查減半（突查那一夜擲一次）
{ const RS0 = raidStart; raidStart = function (n, live) {
  const s = hsS(); if (s.watch >= day()) { if (s.rk !== n) { s.rk = n; s.rskip = wr('hs:raid', n, 0) < HSC.WATCH.raid ? 1 : 0; } if (s.rskip) return; }
  return RS0(n, live);
}; }

/* ---------- 疏通：老卒身邊有別的兵就不能給；可以請他借一步 ---------- */
const hsEyes = (e) => S.ents.filter(x => x !== e && !x.dead && x.k === 'npc' && x.st !== 's' && (DEF[x.def].guard || DEF[x.def].job === 'soldier') && mdist(x, e) <= HSC.FIX.eyes && los(x.x, x.y, e.x, e.y));
function hsAside(e) {
  actRing(10, '借一步說話', () => {
    passTime(10, { safe: 1 });
    const sp = HSB.aside.find(([x, y]) => passable(x, y, e) && !entAt(x, y) && !hsEyes({ x, y, def: e.def }).length);
    if (!sp) { say(e, '「到處都是人，改天。」'); return; }
    e.x = sp[0]; e.y = sp[1]; e._path = null; e._aside = S.t + 30; placeNear(P, sp[0] + 1, sp[1]);
    log(`${eName(e)}跟著你走到一邊。`, 'crime'); UI.refresh(); interactPanel(e, '「說吧。」');
  });
}
function hsFixGive(e) {
  if (hsEyes(e).length) { this.line = '「……」他朝旁邊的兵努了努嘴。'; return; }
  actRing(5, '遞封包', () => {
    passTime(5, { safe: 1 }); takeItems('hs_letter', 1); lawDeed('hs_bribe', false); evJobDone('hs_fix');
    say(e, '「……關上的事，我心裡有數。」'); log(`${eName(e)}把封包揣進懷裡，什麼也沒說。`, 'crime');
  }, { crime: true });
}

/* ---------- 收帳、水票到期：去找那個人。好言相勸／恐嚇／動手／替他墊（收帳）或銷帳（水票） ---------- */
function hsColTake(j) {
  const pool = hsPool().filter(d => !hsS().loans.some(l => l.def === d)); if (!pool.length) return false;
  const who = pool[Math.floor(wr('hs:col', day(), 0) * pool.length)], n = HSC.COL.amts[Math.floor(wr('hs:col', day(), 1) * HSC.COL.amts.length)];
  Object.assign(j, { who, owe: Math.round(n * (1 + HSC.COL.rate)) });
  log(`牙郎翻開帳本：「${hsWho(who)}（${DEF[who].role}），欠盟裡 ${j.owe} 兩。」`, 'crime'); return true;
}
const hsLate = (def) => hsS().loans.find(l => l.st === 'late' && l.def === def);
function hsCollect(e, how, kind) {
  const j = kind === 'col' ? evJob('hs_col') : null, l = kind === 'debt' ? hsLate(e.def) : null; if (!j && !l) return '';
  const owe = j ? j.owe : Math.round(l.n * (1 + HSC.LOAN.rate)), got = (txt) => {
    if (j) evJobDone('hs_col', { got: owe });
    else { const n = Math.round(l.n + l.n * HSC.LOAN.rate * (1 - HSC.LOAN.cut)); P.gold += n; hsS().loans.splice(hsS().loans.indexOf(l), 1); log(`${eName(e)}還了水票：本利 ${owe} 兩，盟裡抽走利息的三成，你拿 ${n} 兩。`, 'good'); }
    UI.float(e.x, e.y, `${owe} 兩`, '#ffe27a'); return txt;
  };
  if (how === 'nice') return hsRoll('nice', talkP(0)) ? got('「……我湊，我湊。」他翻遍了箱底。') : '「再寬限幾天，真的沒有……」';
  if (how === 'scare') { lawDeed('extort', true, e); markOn(e, 'warn', 2000); if (hsRoll('scare', threatP())) return got('他臉都白了，把錢一把塞給你。'); e.st = 'f'; e.anger = 30; headClose(); say(e, '「救、救命——」'); return ''; }
  if (how === 'hit') { UI.bump(P, e.x - P.x, e.y - P.y); crime('assault', { victim: e }); e.anger = 20; return got('他捂著臉，把錢掏了出來。'); }
  if (how === 'cover') { if (P.gold < owe) return '「你替我墊？……你身上也沒這麼多。」'; P.gold -= owe; lawDeed('loan_payoff', true); e.aff = Math.min(100, (e.aff || 0) + 10); UI.emote(e, '♥'); return got('你替他把帳墊上了。他愣了半天，一直作揖。'); }
  if (how === 'forgive') { hsS().loans.splice(hsS().loans.indexOf(l), 1); lawDeed('loan_forgive', true); e.aff = Math.min(100, (e.aff || 0) + 10); UI.emote(e, '♥'); return '你把他的水票撕了。他愣了半天，說會記著這份情。'; }
  return '';
}

/* ---------- 水票：水客以上在牙郎這裡放帳；借錢的是鎮上真的某個人，每天 0–2 個 ---------- */
function hsOffers() {
  const s = hsS(), d = day(); if (s.off && s.off.d === d) return s.off.list.filter(o => !o.took && hsEnt(o.def));
  const pool = hsPool().filter(def => !s.loans.some(l => l.def === def)), n = Math.floor(wr('hs:off', d, 0) * (HSC.LOAN.per + 1)), list = [];
  for (let i = 0; i < n && pool.length; i++) { const def = pool.splice(Math.floor(wr('hs:off', d, i + 1) * pool.length), 1)[0]; list.push({ def, why: ['欠了藥鋪的錢', '在骰坊輸了一晚', '交不出這季的稅', '鋪子周轉不過來', '家裡辦喪事'][Math.floor(wr('hs:why', d, i) * 5)] }); }
  s.off = { d, list }; return list;
}
function hsLend(def, n) {
  const s = hsS(), o = hsOffers().find(x => x.def === def);
  if (!o || evS().rank < 1 || s.loans.length >= HSC.LOAN.cap || P.gold < n) return false;
  P.gold -= n; o.took = 1; s.loans.push({ def, n, due: day() + HSC.LOAN.days, st: 'open' });
  log(`你借給${hsWho(def)} ${n} 兩，水票十日到期（${o.why}）。`, 'crime'); return true;
}
function hsLoanPanel(e) {
  openPanel({ live: 1, e,
    render() {
      const s = hsS(), off = hsOffers(), cell = (img, b, t, acts, cls) => `<div class="hsc${cls ? ' ' + cls : ''}"><img src="${img}" alt=""><div><b>${b}</b><span>${t}</span>${acts || ''}</div></div>`;
      const offH = off.length ? off.map(o => cell(portraitURL({ k: 'npc', def: o.def }, 'calm'), hsWho(o.def), `${DEF[o.def].role}・${o.why}`,
        `<p>${HSC.LOAN.amts.map(n => `<button class="opt" type="button" data-act="lend" data-arg="${o.def}|${n}"${P.gold < n || s.loans.length >= HSC.LOAN.cap ? ' disabled' : ''}><span>${n} 兩</span></button>`).join('')}</p>`)).join('') : '<p class="note">今天沒有人來借。</p>';
      const mine = s.loans.length ? s.loans.map(l => cell(portraitURL({ k: 'npc', def: l.def }, 'calm'), `${hsWho(l.def)}・${l.n} 兩`, l.st === 'late' ? '到期沒還，見了你就躲・去找他' : `第 ${l.due} 天到期・本利 ${Math.round(l.n * (1 + HSC.LOAN.rate))} 兩`, '', l.st === 'late' ? 'bad' : '')).join('') : '<p class="note">還沒放出水票。</p>';
      return { title: `水票<small>${esc(eName(e))}</small>`, cls: 'wide hsp',
        body: `<h3>今天來借錢的</h3><div class="hsg">${offH}</div><h3>放出去的 ${s.loans.length}／${HSC.LOAN.cap}</h3><div class="hsg">${mine}</div>`
          + `<p class="note">十日兩成利，盟裡抽利息的三成。到期還不出來的人會躲你，去找他當面要。銀兩 <b>${P.gold}</b></p><div class="opts">${optHTML({ act: 'back', label: '返回' })}</div>` };
    },
    on: { lend(a) { const [d, n] = String(a).split('|'); hsLend(d, +n); }, back() { interactPanel(e, '……'); } } });
}
document.head.insertAdjacentHTML('beforeend', `<style>
.hsp .hsg { display: grid; grid-template-columns: repeat(3, 1fr); gap: 6px; margin: 6px 0 10px; }
.hsp .hsc, .fac .hsc { border: 1px solid var(--line); padding: 6px 8px; display: grid; grid-template-columns: 36px 1fr; gap: 8px; align-items: center; font-size: 12px; }
.hsp .hsc img { width: 32px; height: 32px; image-rendering: pixelated; } .hsp .hsc.bad { border-color: #b8463a; }
.hsp .hsc b { display: block; font: 700 13px var(--f-story); color: var(--paper); } .hsp .hsc span { color: var(--muted); }
.hsp .hsc p { display: flex; gap: 4px; margin: 4px 0 0; } .hsp .hsc .opt { min-height: 26px; padding: 2px 8px; font-size: 13px; }
</style>`);

/* ---------- 每天清晨：記黑水聲望、水票到期、暗路分成、押暗貨逾期、投名狀作廢收回封包 ---------- */
function hsRunFail(why) {
  const s = hsS(); s.run = 0; const n = countItem('hs_goods'); if (n) takeItems('hs_goods', n);
  if (P.gold >= HSC.RUN.fail) { P.gold -= HSC.RUN.fail; log(`押暗貨失了手（${why}），黑水要你賠貨款 ${HSC.RUN.fail} 兩。`, 'bad'); }
  else { const E = evS(); E.host.hs = (E.host.hs || 0) + HSC.RUN.failH; log(`押暗貨失了手（${why}）又賠不出錢，黑水記下了這筆（敵意 +${HSC.RUN.failH}）。`, 'bad'); }
}
{ const DW0 = dawn; dawn = function () {
  const E = S.evil, j = E && E.job;
  if (j && E.in === 'hs' && j.st === 'on' && day() > j.due) { if (j.id === 'hs_run' && j.got) hsRunFail('過了期'); for (const id of ['hs_bundle', 'hs_letter']) if (countItem(id)) takeItems(id, countItem(id)); }
  DW0(); if (!S.hs) return; const s = hsS(), d = day();
  const add = Math.min(HSC.REP_DAY, Math.floor(s.fv / HSC.REP_DIV)); s.fv = 0; if (add > 0) hsRepAdd(add, '鬼市記帳');
  for (const l of s.loans.slice()) {
    if (l.st !== 'open' || d < l.due) continue;
    if (!hsEnt(l.def) && hsEnts().length) { s.loans.splice(s.loans.indexOf(l), 1); log(`${hsWho(l.def)}不在了，水票 ${l.n} 兩收不回來。`, 'bad'); continue; }
    if (window.HS_FORCE && 'repay' in window.HS_FORCE ? !window.HS_FORCE.repay : wr('hs:repay:' + l.def, d, 0) < HSC.LOAN.fail) { l.st = 'late'; log(`${hsWho(l.def)}的水票到期，還不出來。`, 'bad'); continue; }
    const n = Math.round(l.n + l.n * HSC.LOAN.rate * (1 - HSC.LOAN.cut)); P.gold += n; s.loans.splice(s.loans.indexOf(l), 1);
    log(`${hsWho(l.def)}還了水票：本利 ${Math.round(l.n * (1 + HSC.LOAN.rate))} 兩，盟裡抽走利息的三成，你拿 ${n} 兩。`, 'good');
  }
  if (S.evil && S.evil.in === 'hs' && S.evil.rank >= 2) { const n = Math.round(HSC.ROAD.flow * HSC.ROAD.fees[s.road] * HSC.ROAD.share); P.gold += n; log(`管的那截暗路分成：${n} 兩。`, 'good'); }
  if (!hsOath() && !hsIn()) for (const id of ['hs_seal', 'hs_seal_x']) if (countItem(id)) { takeItems(id, countItem(id)); log('投名狀作廢，水封包被黑水的人收了回去。', 'bad'); }
}; }

/* ---------- 破曉敵對：盟裡的人破曉聲望到不了第一道門檻 ---------- */
{ const FR0 = facRep; facRep = function (f, n, why) {
  if (f === 'dawn' && n > 0 && S && S.evil && S.evil.in === 'hs') { const room = HSC.DAWN_CAP - repOf('dawn'); if (room <= 0) { log('破曉的人不會看重黑水的人。', 'bad'); return 0; } n = Math.min(n, room); }
  return FR0(f, n, why);
}; }

/* ---------- 頭上的按鈕：牙郎（黑水…）、鹽頭與老人、馬六（洗貨、搭騾車）、老卒（疏通）、欠帳的人 ---------- */
Object.assign(HB, { hsm: ['hs_mark', '黑水'], hsjoin: ['scroll', '入盟'], hsseal: ['hs_seal', '交封包'], hsjob: ['ui_quest', '差事'], hshand: ['hs_goods', '交貨'], hslost: ['a_retreat', '認賠'],
  hsdone: ['ui_quest', '交差'], hsrank: ['ui_rep', '升階'], hsloan: ['hs_ticket', '水票'], hspart: ['ui_coin', '散夥'], hspay: ['ui_coin', '了結'],
  hstake: ['hs_seal', '領封包'], hsgoods: ['hs_goods', '領封貨'], hsroad: ['salt', '過路費'], hswash: ['hs_bundle', '交貨'], hsride: ['n_station', '搭車'],
  hsfix: ['hs_letter', '遞封包'], hsaside: ['ui_talk', '借一步'], hscol: ['hs_ticket', '收帳'], hsdebt: ['hs_ticket', '討帳'],
  hs_nice: ['ui_talk', '好言'], hs_scare: ['w_axe', '恐嚇'], hs_hit: ['a_attack', '動手'], hs_cover: ['ui_coin', '墊上'], hs_forgive: ['scroll', '銷帳'], hs_back: ['a_retreat', '算了'] });
function hsYaRow() {
  const E = evS(), Q = EVIL.hs, r = [];
  if (E.left.hs || (!E.in && E.host.hs > 0)) { if (E.host.hs > 0) r.push({ act: 'hspay', label: '賠錢了結', extra: `${evPayCost('hs')} 兩・黑水不再追你`, dis: P.gold < evPayCost('hs') }); else r.push({ act: 'hsjoin', label: '入盟', extra: '走了的人，黑水不再收', dis: true }); return r; }
  if (E.in === 'hs') {
    const j = E.job, id = evOffer();
    if (!j && id && !E.offer.took) r.push({ act: 'hsjob', label: `接差事：${Q.jobs[id].n}`, extra: Q.jobs[id].how });
    if (j && j.st === 'on' && j.id === 'hs_run' && j.got) { const c = countItem('hs_goods'); r.push({ act: 'hshand', label: `交 ${HSC.RUN.n} 件封貨`, extra: `身上 ${c} 件`, dis: c < HSC.RUN.n }); if (c < HSC.RUN.n) r.push({ act: 'hslost', label: '貨丟了', extra: `認賠 ${HSC.RUN.fail} 兩`, cls: 'danger' }); }
    if (j && j.st === 'done') r.push({ act: 'hsdone', label: '交差', extra: `黑水聲望 +${EVD.JOB.rep[E.rank]}` });
    const n = evNext(); if (n) r.push({ act: 'hsrank', label: `升為${Q.ranks[E.rank + 1]}`, extra: n.map(c => (c.ok ? '✓' : '✗') + c.t).join('・'), dis: !n.every(c => c.ok) });
    r.push({ act: 'hsloan', label: '水票', extra: E.rank >= 1 ? `放帳・${hsS().loans.length}／${HSC.LOAN.cap} 張` : '水客才能放', dis: E.rank < 1 });
    r.push({ act: 'hspart', label: '散夥', extra: hsS().broke ? '壞過規矩的人不行' : `${HSC.PART} 兩・好聚好散，不追殺`, dis: !!hsS().broke || P.gold < HSC.PART });
    return r;
  }
  if (hsOath()) { const ok = countItem('hs_seal') + countItem('hs_seal_x'); r.push({ act: 'hsseal', label: '交水封包', extra: ok ? '牙郎要驗封條' : '先去鹽驢棚領', dis: !ok }); return r; }
  r.push({ act: 'hsjoin', label: '入盟', extra: hsContact() ? `投名狀：${Q.oath.label}` : `黑水聲望 ${hsRep()}／${HSC.CONTACT}（在鬼市多做幾筆）`, dis: !hsContact() });
  return r;
}
function hsSubRow(e, k) {
  if (k === 'ya') return hsYaRow();
  const col = k === 'col';
  return [{ act: 'hs_nice', label: '好言相勸', extra: `成功率 ${Math.round(talkP(0) * 100)}%` }, { act: 'hs_scare', label: '恐嚇', extra: `勒索・成功率 ${Math.round(threatP() * 100)}%`, cls: 'crime' },
    { act: 'hs_hit', label: '動手', extra: '傷人・一定拿得到', cls: 'danger' },
    col ? { act: 'hs_cover', label: '替他墊上', extra: `${evJob('hs_col') ? evJob('hs_col').owe : 0} 兩・善`, dis: P.gold < (evJob('hs_col') || {}).owe } : { act: 'hs_forgive', label: '銷帳', extra: '認賠・善' },
    { act: 'hs_back', label: '算了' }];
}
{ const to0 = talkOpts;
  talkOpts = function (e, sub, atk) {
    const o = to0(e, sub, atk); if (sub || e.k !== 'npc' || e.st === 's' || !S) return o;
    const d = e.def, j = evS().job, add = [], E = evS();
    if (d === 'gs_ya' && (E.in === 'hs' || hsOath() || E.left.hs || E.host.hs > 0 || hsS().seen)) add.push({ act: 'hsm', label: '黑水…', extra: E.in === 'hs' ? `${EVIL.hs.ranks[E.rank]}・黑水聲望 ${hsRep()}` : `黑水聲望 ${hsRep()}`, cls: 'crime' });
    if (d === 'hs_yt' || d === 'hs_old') {
      const o2 = hsOath(); if (o2 && !o2.got) add.push({ act: 'hstake', label: '領水封包', extra: '投名狀', cls: 'crime' });
      if (j && j.id === 'hs_run' && j.st === 'on' && !j.got) add.push(d === 'hs_yt' ? { act: 'hsgoods', label: `領 ${HSC.RUN.n} 件封貨`, extra: '押暗貨', cls: 'crime' } : { act: 'hsgoods', label: '領封貨', extra: '鹽頭入夜才來', dis: true });
      if (d === 'hs_yt' && E.in === 'hs' && E.rank >= 2) add.push({ act: 'hsroad', label: `暗路過路費：每件 ${HSC.ROAD.fees[hsS().road]} 兩`, extra: `點一下換一檔・每日分成約 ${Math.round(HSC.ROAD.flow * HSC.ROAD.fees[hsS().road] * HSC.ROAD.share)} 兩` });
    }
    if (d === 'np_ma') {
      if (j && j.id === 'hs_wash' && j.st === 'on' && countItem('hs_bundle')) add.push({ act: 'hswash', label: '交洗好的貨', extra: '黑水的', cls: 'crime' });
      if (countItem('hs_goods')) add.push({ act: 'hsride', label: '搭騾車進關', extra: `封貨藏在麻包底下・不經稅卡・被看穿 ${Math.round(HSC.STAR.spot * 100)}% 天星聲望 ${HSC.STAR.rep}`, cls: 'crime' });
    }
    if (d === 'np_ding' && j && j.id === 'hs_fix' && j.st === 'on' && countItem('hs_letter')) { const eyes = hsEyes(e).length; add.push({ act: 'hsfix', label: '遞封包', extra: eyes ? '旁邊有兵看著' : '四下無人', cls: 'crime', dis: !!eyes }); if (eyes) add.push({ act: 'hsaside', label: '借一步說話', extra: '10 分' }); }
    if (j && j.id === 'hs_col' && j.st === 'on' && j.who === d) add.push({ act: 'hscol', label: '收帳', extra: `欠盟裡 ${j.owe} 兩`, cls: 'crime' });
    if (hsLate(d)) add.push({ act: 'hsdebt', label: '討水票', extra: `欠你 ${Math.round(hsLate(d).n * (1 + HSC.LOAN.rate))} 兩`, cls: 'crime' });
    const i = o.findIndex(x => x.act === 'gift' || x.act === 'crime'); o.splice(i < 0 ? o.length : i, 0, ...add); return o;
  };
}
{ const ip0 = interactPanel;
  interactPanel = function (e, line) {
    ip0(e, line); if (!HEAD || HEAD.e !== e || !HEAD.on) return;
    const r0 = HEAD.rows; HEAD.rows = function () { const r = r0.call(this); if (this.hsub) { r.length = 1; r.push(hsSubRow(e, this.hsub)); } return r; };
    const sub = (k) => function () { this.hsub = this.hsub === k ? 0 : k; this.sub = 0; };
    const say1 = function (t) { if (t) this.line = t; };
    Object.assign(HEAD.on, {
      hsm: sub('ya'), hscol: sub('col'), hsdebt: sub('debt'), hs_back() { this.hsub = 0; },
      hsjoin() { if (!hsContact()) return; evOath('hs'); this.hsub = 0; this.line = '「想吃黑水的飯？先跑一趟：鹽驢棚有個水封包，兩天內原封不動拿回來。封條斷了，就別回來了。」'; },
      hsseal() { this.line = hsSealGive(e); this.hsub = 0; },
      hsjob() { if (!evJobTake()) return; const j = evS().job, J = EVIL.hs.jobs[j.id]; if (J.take && !J.take(j)) { evS().job = null; this.line = '「今天沒人好收。明天再來。」'; return; } this.line = `「${J.how}」`; },
      hshand() { if (countItem('hs_goods') < HSC.RUN.n) return; takeItems('hs_goods', HSC.RUN.n); evJobDone('hs_run'); this.line = '牙郎拆了一袋看看成色，揮手叫人把貨搬進門裡。'; },
      hslost() { const j = evS().job; if (!j) return; hsRunFail('貨不齊'); evS().job = null; this.line = '「貨丟了？下回眼睛放亮點。」'; },
      hsdone() { const t = evJobTurnIn(); this.line = t || '「好。」'; UI.refresh(); },
      hsrank() { if (evPromote()) this.line = `「從今天起，你是黑水的${EVIL.hs.ranks[evS().rank]}。」`; },
      hsloan() { if (evS().rank >= 1) hsLoanPanel(e); },
      hspart() { if (hsS().broke || P.gold < HSC.PART || !hsIn()) return; P.gold -= HSC.PART; const E = evS(); Object.assign(E, { in: null, rank: 0, merit: 0, job: null }); E.left.hs = 1; this.hsub = 0; this.line = '牙郎收起銀子：「以後見面，就當不認得。」'; log(`你付了 ${HSC.PART} 兩散夥錢，離開了黑水盟。黑水不追你。`, 'good'); UI.refresh(); },
      hspay() { if (evPayOff('hs')) this.line = '「錢收了，帳清了。」'; },
      hstake() { hsSealTake(e); },
      hsgoods() { const j = evS().job; if (e.def !== 'hs_yt' || !j || j.got) return; j.got = 1; addItem('hs_goods', HSC.RUN.n, 'hs'); say(e, '「八袋，一袋不能少。」'); this.line = '鹽頭把八袋封貨一袋一袋過了秤，綁上你的背。'; },
      hsroad() { const s = hsS(); s.road = (s.road + 1) % HSC.ROAD.fees.length; log(`私鹽道的過路費定在每件 ${HSC.ROAD.fees[s.road]} 兩。`); },
      hswash() { actRing(10, '驗貨', () => { passTime(10, { safe: 1 }); takeItems('hs_bundle', 1); evJobDone('hs_wash'); say(e, '「黑水的貨……行，乾淨。」'); log(`${eName(e)}翻來覆去看了半天，把貨收進騾車。`, 'crime'); }, { crime: true }); },
      hsride() { hsRide(e); },
      hsfix() { hsFixGive.call(this, e); }, hsaside() { hsAside(e); },
      hs_nice() { say1.call(this, hsCollect(e, 'nice', this.hsub)); this.hsub = 0; },
      hs_scare() { say1.call(this, hsCollect(e, 'scare', this.hsub)); this.hsub = 0; },
      hs_hit() { say1.call(this, hsCollect(e, 'hit', this.hsub)); this.hsub = 0; },
      hs_cover() { say1.call(this, hsCollect(e, 'cover', 'col')); this.hsub = 0; },
      hs_forgive() { say1.call(this, hsCollect(e, 'forgive', 'debt')); this.hsub = 0; }
    });
  };
}
// 天星騾車借道：封貨藏在麻包底下進關（不經稅卡）；被馬六的夥計看穿就翻臉
function hsRide(e) {
  actRing(60, '搭騾車進關', () => {
    passTime(60, { safe: 1 }); if (S.over) return;
    if (hsRoll('star', HSC.STAR.spot)) { if (typeof facRep === 'function') facRep('star', HSC.STAR.rep, '藏黑水的貨'); say(e, '「麻包底下是什麼？黑水的東西也敢往我車上塞？下去！」'); markOn(e, 'warn', 3000); return; }
    placeNear(P, 20, 38); P._path = null; WAS_OUT = false; log('騾車搖搖晃晃進了關，在天星關市門口停下。稅卡的兵連看都沒看。', 'crime'); UI.refresh();
  }, { crime: true });
}

/* ---------- 門派頁（panel_evil.js 的 evPanelHTML）：黑水盟有自己的卡 ---------- */
const hsShown = () => { const E = evS(); return E.in ? E.in === 'hs' : (E.oath ? E.oath.id === 'hs' : !!(E.left.hs || E.host.hs > 0 || (!E.known.qq && !E.left.qq && hsS().seen))); };
{ const P0 = evPanelHTML; evPanelHTML = function () { return hsShown() ? hsPanelHTML() : P0(); }; }
function hsPanelHTML() {
  const E = evS(), Q = EVIL.hs, s = hsS(), rep = hsRep();
  const cell = (ic, b, t, cls) => `<div class="evc${cls ? ' ' + cls : ''}"><img src="${icoURL(ic)}" alt=""><div><b>${b}</b><span>${t}</span></div></div>`;
  const top = Q.merit[2] * 1.15, pc = (x) => Math.min(100, x / top * 100).toFixed(1);
  const ticks = [HSC.CONTACT, ...Q.merit.slice(1)].map((v, i) => `<span class="tick${rep >= v ? ' on' : ''}" style="left:${pc(v)}%"><img src="${icoURL(i ? 'ui_rep' : 'ui_talk')}" alt=""><em>${v}</em></span>`).join('');
  const pips = Q.ranks.map((r, i) => `<i class="${E.in && i <= E.rank ? 'on' : ''}"></i>`).join('');
  const st = E.in === 'hs' ? Q.ranks[E.rank] : E.left.hs ? (s.broke ? '除名' : '散夥') : hsOath() ? '投名狀' : E.host.hs > 0 ? '記仇' : hsContact() ? '有門路' : '外人';
  let h = `<div class="fcard" style="--fc:#4a8a98"><img class="fem" src="${icoURL('hs_mark')}" alt=""><div><div class="fnm"><b>${Q.n}</b><span>${st}・黑水聲望 ${rep}</span><span class="pips">${pips}</span></div><div class="fbar"><i style="width:${pc(rep)}%"></i>${ticks}</div></div>
<div class="fhow"><span><img src="${icoURL('ui_coin')}" alt="">鬼市成交 ÷12</span><span><img src="${icoURL('ui_quest')}" alt="">交差</span><span><img src="${icoURL('hs_seal')}" alt="">不拆封</span></div></div><div class="evg">`;
  const j = E.in === 'hs' && E.job, off = E.in === 'hs' && evOffer();
  h += j ? cell(Q.jobs[j.id].ic, Q.jobs[j.id].n, j.st === 'done' ? '辦好了，回去找牙郎交差' : `第 ${j.due} 天前・${j.id === 'hs_col' && j.who ? `向${hsWho(j.who)}收 ${j.owe} 兩` : Q.jobs[j.id].how}`)
    : off && !E.offer.took ? cell(Q.jobs[off].ic, '今天的差事', `${Q.jobs[off].n}（找牙郎接）`) : cell('ui_quest', '差事', E.in === 'hs' ? '今天沒有了' : '入盟才有', 'off');
  const o = hsOath(); if (o) h += cell(countItem('hs_seal_x') ? 'hs_seal_x' : 'hs_seal', '投名狀', `水封包${countItem('hs_seal_x') ? '封條斷了' : countItem('hs_seal') ? '在身上・別拆' : o.got ? '不見了' : '還沒去鹽驢棚領'}・第 ${o.until} 天前交`, countItem('hs_seal_x') ? 'bad' : '');
  else if (!E.in && !E.left.hs) h += cell('ui_talk', '門路', `鬼市${s.seen ? '去過' : '還沒去過'}・黑水聲望 ${rep}／${HSC.CONTACT}`, hsContact() ? '' : 'off');
  const n = E.in === 'hs' && evNext(); if (n) h += cell('ui_rep', `升${Q.ranks[E.rank + 1]}`, n.map(c => (c.ok ? '✓' : '✗') + c.t).join('・'), n.every(c => c.ok) ? '' : 'off');
  const late = s.loans.filter(l => l.st === 'late').length;
  h += cell('hs_ticket', `水票 ${s.loans.length}／${HSC.LOAN.cap}`, s.loans.length ? `${late ? `${late} 張到期沒還・` : ''}十日兩成利` : E.in === 'hs' && E.rank >= 1 ? '在牙郎那裡放帳' : '水客才能放', late ? 'bad' : s.loans.length ? '' : 'off');
  if (E.in === 'hs' && E.rank >= 2) h += cell('salt', '暗路', `過路費每件 ${HSC.ROAD.fees[s.road]} 兩・每日分成約 ${Math.round(HSC.ROAD.flow * HSC.ROAD.fees[s.road] * HSC.ROAD.share)} 兩`);
  h += cell('scroll', '規矩', Q.rules.join('・') + (s.broke ? '・你壞過' : ''), s.broke ? 'bad' : '');
  const host = E.host.hs || 0; h += cell('a_attack', '敵意', host ? `${host}・出城可能遇上${Q.hunt.title}・了結要 ${evPayCost('hs')} 兩` : '沒有', host ? 'bad' : 'off');
  const w = E.wit.length; h += cell('ui_explore', `目擊者 ${w}`, w ? `每天 ${EVD.WITNESS.p * 100}% 去告發` : '沒人看見過', w ? '' : 'off');
  if (E.in === 'hs') h += cell('w_spear', '破曉', `敵對・聲望到 ${HSC.DAWN_CAP} 為止`, 'off');
  return h + '</div>';
}
{ const T0 = TIPS.evil; TIPS.evil = () => {
  const E = evS(); if (E.in !== 'hs') return T0();
  return { t: `黑水盟・${EVIL.hs.ranks[E.rank]}`, what: `黑水聲望 ${hsRep()}。按 J 看「門派」頁。`, now: E.job ? `差事：${EVIL.hs.jobs[E.job.id].n}` : '', fix: `規矩：${EVIL.hs.rules.join('、')}。` };
}; }

/* ---------- 說明頁：「門派」後面加一頁「黑水盟」（加在門派頁裡 1280×800 放不下） ---------- */
{ const HP0 = helpPages; helpPages = function () {
  const p = HP0(), i = p.findIndex(x => x[0] === '門派'), Q = EVIL.hs;
  p.splice(i < 0 ? p.length : i + 1, 0, ['黑水盟', kv([['門路', `渡陰關後巷的鬼市（入夜才開）是黑水的地盤。在鬼市賣貨，成交原價每 ${HSC.REP_DIV} 兩記 1 點黑水聲望（一天最多 ${HSC.REP_DAY} 點，隔天清晨記）。去過鬼市、聲望 ${HSC.CONTACT} 以上，黑水牙郎頭上的「黑水…」就能入盟`],
    ['投名狀', `到鹽驢棚（東門外南邊、私鹽道出口的崖腳）領一個水封包，${Q.oath.days} 天內送回牙郎手上。封條斷了（在背包裡點它就能拆）牙郎一眼看出：投名狀作廢、黑水記仇`],
    ['三階', `${Q.ranks.join(' → ')}，門功就是黑水聲望：${Q.merit[1]} 點加押暗貨連 ${HSC.RUN.streak} 趟沒失手升${Q.ranks[1]}；${Q.merit[2]} 點、入盟滿 ${Q.days[2]} 天、疏通與收帳各辦成一趟升${Q.ranks[2]}`],
    ['差事', `牙郎每天一件：押暗貨（鹽驢棚的 ${HSC.RUN.n} 件封貨背到後巷，${HSC.RUN.silver} 兩；失手賠 ${HSC.RUN.fail} 兩）、盯稅卡（東門外土堆後蹲 3 小時，之後兩天鬼市突查減半）、洗貨（送到驛站的天星騾車）；${Q.ranks[1]}多疏通（封包親手交給關樓的老卒，旁邊不能有兵）、收帳（找欠帳的人，你抽兩成）`],
    ['水票', `${Q.ranks[1]}以上在牙郎那裡放帳：借 ${HSC.LOAN.amts.join('／')} 兩給鎮上的人，十日兩成利，盟裡抽利息三成，最多 ${HSC.LOAN.cap} 張。到期還不出的人見了你就躲。孩童、流浪討飯的人不借`],
    ['規矩', `${Q.rules.join('、')}。犯了除名，黑水的殺手入夜出城時找上門（敵意 ${HSC.SEAL_H}）。${Q.ranks[2]}管一截暗路，每日分成；付 ${HSC.PART} 兩散夥錢可以好聚好散。入盟之後破曉聲望到 ${HSC.DAWN_CAP} 為止；帶著封貨可以搭天星的騾車進關，被看穿天星聲望 ${HSC.STAR.rep}`]])]);
  return p;
}; }
