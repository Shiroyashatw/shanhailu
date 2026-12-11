'use strict';
/* V2-UE 崑崙丘的事（REVT，region 'kunlun'）與路遇。畫在 art_klx.js。
 * 血月（三夜；崑崙丘、三危）：夜裡天是紅的、月亮是紅的；霧原的亡卒多一倍、霧晶採一份得兩份、夜裡打散亡卒掉霧晶；每夜霧裡走出一隻血月影（掉血月石）；
 *   營西門入夜架起拒馬。插手：夜裡出去打（險、有賺），或找校尉／哨兵守夜（那一夜衝營提早、多兩個霧裡的亡卒，守下來破曉聲望）。
 *   不管：第三夜沒守，天亮營裡少一個認得的人（照世界擲骰挑）。
 * 青鳥銜物（兩天；三危）：三青鳥巢下掉了一件東西（玉勝）。撿起來，問營裡的書記官、觀霧的星婆、引路的霧客、百獸窟的獸欄看守它的來歷（問到兩條）；
 *   交給鴉衛卷宗（鴉衛聲望 +3、見聞）、放回青鳥供台（見聞、一根青羽）、或自己留著（值錢）。不管：兩天過了東西被雪貂叼走，那條見聞就沒了。
 * 大朝聖（四天；崑崙丘）：拜裂教的朝聖隊插著幡從朝聖路往西走，一天走一段，第四天到霧牆。插手：幫校尉在丘口前架拒馬擋住（破曉聲望）、
 *   勸隊裡三個能勸的人回頭（各有各的理由，說對了才走）、或跟著走到底（看見霧裡的東西：見聞、侵蝕 +6）。不管：之後五天營裡有兩個走散的朝聖客，霧宮那邊多了一批人。
 * 路遇（崑崙丘、三危的野外，每天最多一件）：霧裡有人喊你的名字、還以為仗在打的亡卒來報告、鴉衛新人弄丟卷筒、背傷兵下山的人、跟著你的小鴉、賣「不侵蝕」護符的人。
 * 存檔 S.klx.ev { rm { 起日: { g [守過的夜], out 夜裡打散幾個, seen 你那幾天進過這一區, done } }, lost [少了的人], bb { 起日: { got, clue [], done } }, pg { 起日: { talk [], block, join, done } }, pgLost 到哪天 }、S.klx.enc { d 上回的日, seen {} }。
 * 測試鉤：window.KLX_FORCE = { enc: 路遇代號, bbAns: 0–2 }。 */
const KLXE = { shadeAt: [42, 30], gate: [[65, 28], [65, 33]], bbAt: [62, 26], pgPath: [[100, 42], [84, 44], [62, 42], [40, 30]], pgBar: [[44, 29], [44, 30], [44, 31]], encP: 0.06 };
const klxEv = () => { const e = klxS().ev; for (const k of ['rm', 'bb', 'pg']) if (!e[k]) e[k] = {}; if (!e.lost) e.lost = []; return e; };
const klxNight = () => { const h = hour(); return h >= 19 || h < 5; };
const klxNightN = (ev) => (hour() < 5 ? day() - 1 : day()) - ev.start + 1;   // 這是第幾夜

/* ---------- 物品、敵人、見聞 ---------- */
Object.assign(ITEMS, {
  klx_moongem: { n: '血月石', t: 'valuable', v: 90, w: 0, ic: 'klx_moongem', desc: '血月夜裡從血月影身上掉下來的紅石頭，對著光看，裡頭有一圈月亮。' },
  klx_sheng: { n: '玉勝', t: 'valuable', v: 120, w: 0, ic: 'klx_sheng', desc: '一枚白玉的髮飾，兩頭翹起，中間一道橫樑。青鳥從西邊銜來，掉在三危的巢下。' },
  klx_charm: { n: '「不侵蝕」護符', t: 'goods', v: 1, w: 0, ic: 'klx_charm', desc: '黃紙上畫著紅符，墨還沒乾透。賣的人說戴著霧就侵不進身——其實一點用也沒有。' },
  klx_pin: { n: '小鴉叼來的針', t: 'goods', v: 8, w: 0, ic: 'klx_pin', desc: '一根舊銅針，針頭是一隻小鳥。跟著你的那隻小鴉叼來的，不知道從誰身上拔的。' }
});
Object.assign(SHL_DATA.ENEMIES, {
  klx_shade: { name: '血月影', g: '影', lv: 64, hp: 90, dmg: [11, 15], heavy: [22, 28], spd: 13, armor: 2, pat: ['atk', 'corrupt', 'atk', 'charge', 'bleed'], silver: [10, 20] }
});
FOE_SPR.klx_shade = { zz: 'klx_shade' }; THREAT.klx_shade = ['（紅的影子，沒有臉）'];
Object.assign(SHL_LORE.CODEX, {
  c_klx_redmoon: { cat: '異象', title: '血月', text: '崑崙丘一年有幾回血月，一連三夜。月亮紅得像要滴下來，霧裡的亡卒多一倍，還會走出一種沒有臉的紅影子。破曉的兵說，那是霧把人的影子留下來了。' },
  c_klx_sheng: { cat: '異象', title: '玉勝', text: '「西王母其狀如人，豹尾虎齒而善嘯，蓬髮戴勝。」青鳥替她取食，偶爾從崑崙那頭銜東西飛過三危。掉下來的那一枚，是她戴的那一種。' },
  c_klx_vision: { cat: '異象', title: '霧裡的東西', text: '跟著朝聖隊走到霧牆前，霧忽然往兩邊分開一條縫。縫裡有一級一級往上的白玉階，階頂坐著一個很大的影子，背對著人。只有一眼，縫就合上了。' },
  c_klx_pilgrim: { cat: '地理', title: '大朝聖', text: '拜裂教每隔一陣子結一大隊人，插著「見神」的幡從朝聖路往西走，一天一段，第四天走到霧牆。破曉的兵攔過，也有人跟著走過。' },
  c_klx_call: { cat: '異象', title: '霧裡喊名字', text: '崑崙丘的老兵都說：霧裡有人喊你的名字，別應。應了，就有東西知道你在哪。' }
});

/* ---------- 三件事 ---------- */
REVT.klx_redmoon = { n: '血月', region: 'kunlun', maps: ['kunlun', 'sanwei'], len: 3, tag: (ev) => `血月・第 ${ev.day} 夜`, what: '這幾夜月亮是紅的，霧裡的亡卒多了一倍，營門入夜就架拒馬。', rumor: '出了血月，連著三夜' };
REVT.klx_bluebird = { n: '青鳥銜物', region: 'kunlun', maps: ['sanwei', 'kunlun'], len: 2, what: '三青鳥從西邊銜了東西回來，掉了一件在巢下。', rumor: '有青鳥掉了東西在三危' };
REVT.klx_pilgrim = { n: '大朝聖', region: 'kunlun', maps: ['kunlun'], len: 4, tag: (ev) => `大朝聖・第 ${ev.day} 天`, what: '拜裂教的大隊從朝聖路往西走，四天走到霧牆。破曉想攔。', rumor: '拜裂教結了大隊往霧牆走' };
const klxRm = () => revtOn('klx_redmoon'), klxBb = () => revtOn('klx_bluebird'), klxPg = () => revtOn('klx_pilgrim');
const klxRec = (k, ev) => { const r = klxEv()[k]; return r[ev.start] || (r[ev.start] = k === 'rm' ? { g: [], out: 0 } : k === 'bb' ? { got: 0, clue: [] } : { talk: [], block: 0, join: 0 }); };

/* ---------- 擺設與事件裡的人：該在就擺、不該在就收（冪等） ---------- */
let KLXE_KS = [], KLXE_KEY = '';
const KLXE_OVER = new Set([0, O.BUSH, O.FLOWER, O.ROCK].filter(o => o !== undefined));
function klxEvDecoWant() {
  const m = mapId(), out = [];
  if (m === 'kunlun') {
    if (klxRm() && klxNight()) for (const [x, y] of KLXE.gate) out.push([x, y, O.KLX_BAR]);
    const pg = klxPg(); if (pg) { const r = klxRec('pg', pg), d = Math.min(pg.day, r.block ? 2 : 4), [cx, cy] = KLXE.pgPath[d - 1]; out.push([cx + 2, cy - 1, O.KLX_PGFLAG], [cx - 2, cy + 1, O.KLX_PGFLAG]);
      if (r.block) for (const [x, y] of KLXE.pgBar) out.push([x, y, O.KLX_BAR]); }
  }
  if (m === 'sanwei') { const bb = klxBb(); if (bb && !klxRec('bb', bb).got) out.push([KLXE.bbAt[0], KLXE.bbAt[1], O.KLX_BBTHING]); }
  return out;
}
function klxEvDeco() {
  const want = klxEvDecoWant(), key = mapId() + JSON.stringify(want);
  if (key === KLXE_KEY && KLXE_KS.every(([k, o]) => OB[k] === o)) return;
  for (const [k, o, p] of KLXE_KS) if (OB[k] === o) OB[k] = p;
  KLXE_KS = []; KLXE_KEY = key;
  for (const [x0, y0, o] of want) {
    const at = [[x0, y0], [x0, y0 + 1], [x0 + 1, y0], [x0 - 1, y0], [x0, y0 - 1]].find(([x, y]) => inb(x, y) && KLXE_OVER.has(OB[K(x, y)]) && !NODE_AT[K(x, y)] && !entAt(x, y) && !(P.x === x && P.y === y));
    if (!at) { KLXE_KEY = ''; continue; }
    const k = K(at[0], at[1]); KLXE_KS.push([k, o, OB[k]]); OB[k] = o;
  }
}
// 事件裡的人：朝聖隊六個、事後走散的兩個
const KLX_PGW = ['病', '債', '找人'];
const klxPgLook = (cloth, o) => Object.assign({ head: 'hood', hat: '#6a2a2a', hair: '#2a2420', skin: 2, body: 'robe', cloth, trim: '#c8282e', pants: '#3a2a24', hand: 'staff', back: 'bundle' }, o);
const KLX_EVNPC = {
  klx_pg0: ['朝聖的老婦', 'timid', klxPgLook('#7a5a4a', { hair: '#c8c2b8', skin: 1 }), ['「我咳了三年，郎中都說沒救。神會救我的。」', '「到了霧牆，病就好了。」'], 0],
  klx_pg1: ['朝聖的漢子', 'hot', klxPgLook('#5a4a3a', { head: 'band', skin: 3 }), ['「家裡欠的錢，這輩子還不完了。見了神，就不用還了。」', '「別擋路。」'], 1],
  klx_pg2: ['朝聖的少年', 'mild', klxPgLook('#6a5a6a', { head: 'short', skin: 0 }), ['「我哥去年跟隊走的，沒回來。我去找他。」', '「他說霧那邊有路。」'], 2],
  klx_pg3: ['朝聖客', 'quiet', klxPgLook('#5a2424', { head: 'hat', skin: 2, paint: '#c8282e' }), ['「見神。」'], -1],
  klx_pg4: ['朝聖客', 'quiet', klxPgLook('#4a2a2a', { head: 'bun', hair: '#3a2a22', skin: 1, paint: '#c8282e' }), ['「裂開的地方，神在等。」'], -1],
  klx_pg5: ['舉幡的領隊', 'alert', klxPgLook('#8a2a2a', { head: 'beard', hair: '#1a1a1a', skin: 2, paint: '#c8282e', build: 'tall' }), ['「跟著走，就看得見。」', '「霧牆會為我們開一條縫。」'], -1],
  klx_lost0: ['走散的朝聖客', 'timid', klxPgLook('#6a4a3a', { head: 'short', skin: 2, hand: null }), ['「隊伍進了霧就沒出來……我腿軟，落在後頭。」', '「營裡給了我一碗粥。」'], -1],
  klx_lost1: ['走散的朝聖客', 'quiet', klxPgLook('#5a4a4a', { hair: '#5a5048', skin: 1, hand: null }), ['「……我不知道該往哪裡走了。」'], -1]
};
for (const id in KLX_EVNPC) { const [n, temper, look, lines] = KLX_EVNPC[id];
  DEF[id] = { id, n, role: /lost/.test(id) ? '走散的' : '大朝聖', job: 'drifter', temper, lvl: 3, per: 4, look, lookAsIs: 1, pos: [0, 0], sched: [[0, 0, 0, 2]], lines, klxEv: 1 }; AFF_GIFT[id] = GIFT_JOB.drifter; }
function klxPgSpot(pg) { const r = klxRec('pg', pg), d = Math.min(pg.day, r.block ? 2 : 4); return KLXE.pgPath[d - 1]; }
function klxEvWant(id) {
  if (mapId() !== 'kunlun') return null;
  if (/^klx_lost/.test(id)) { const e = klxEv(); return e.pgLost && day() <= e.pgLost ? [73, 32] : null; }
  const pg = klxPg(); if (!pg) return null; const r = klxRec('pg', pg);
  if (r.join && day() > r.join) return null;
  if (r.talk.includes(id)) return null;
  return klxPgSpot(pg);
}
const KLX_PIL_WALK = [['kl_pil2', 1, 1, 4], ['kl_pil1', -1, 2, 2]];   // [誰, 離幡的位置, 跟到第幾天]
const KLX_PIL_HOME = {}; for (const [id] of KLX_PIL_WALK) if (DEF[id]) KLX_PIL_HOME[id] = { pos: DEF[id].pos.slice(), sched: DEF[id].sched.map(r => r.slice()) };
function klxEvEnts() {
  for (const id in KLX_EVNPC) {
    const e = S.ents.find(x => x.def === id), w = klxEvWant(id);
    if (w && !e) { DEF[id].pos = w; DEF[id].sched = [[0, w[0], w[1], 2]]; const m = mkNpc(DEF[id]); placeNear(m, w[0], w[1]); S.ents.push(m); }
    else if (e && w && (DEF[id].pos[0] !== w[0] || DEF[id].pos[1] !== w[1])) { DEF[id].pos = w; DEF[id].sched = [[0, w[0], w[1], 2]]; }
    else if (e && !w && !(PANEL && PANEL.e === e) && !(HEAD && HEAD.e === e)) S.ents.splice(S.ents.indexOf(e), 1);
  }
  // 營裡那兩個朝聖的：嚴小路跟著隊伍走到底；戴安兒只跟頭兩天，之後回營邊等（見不到人，她不肯往霧裡去）
  const pg = mapId() === 'kunlun' && klxPg(), pr = pg && klxRec('pg', pg);
  for (const [id, dx, dy, last] of KLX_PIL_WALK) {
    const D = DEF[id], H = KLX_PIL_HOME[id]; if (!D || !H) continue;
    const w = pg && !(pr.join && day() > pr.join) && pg.day <= last ? klxPgSpot(pg) : null, at = w ? [w[0] + dx, w[1] + dy] : H.pos;
    if (D.pos[0] !== at[0] || D.pos[1] !== at[1]) { D.pos = at; D.sched = w ? [[0, at[0], at[1], 2]] : H.sched; }
  }
  // 血月少了的人
  const lost = klxEv().lost; if (lost.length) for (let i = S.ents.length - 1; i >= 0; i--) if (lost.includes(S.ents[i].def) && !(PANEL && PANEL.e === S.ents[i])) S.ents.splice(i, 1);
}
WK_SYNC.push(() => { if (!S || !P || !outdoors()) return; if (mapId() === 'kunlun' || mapId() === 'sanwei') { klxEvDeco(); klxEvEnts(); } klxEvSettle(); });

/* ---------- 血月 ---------- */
function klxEvFx(now, post) {
  if (!post || !klxRm() || !klxNight()) return;
  R(vg, 'rgba(150,12,10,.2)', 0, 0, VW, VH);
  const mx = VW - 120, my = 70, g = vg.createRadialGradient(mx, my, 10, mx, my, 70); g.addColorStop(0, 'rgba(220,40,30,.45)'); g.addColorStop(1, 'rgba(220,40,30,0)'); vg.fillStyle = g; vg.fillRect(mx - 70, my - 70, 140, 140);
  vg.fillStyle = '#c8281e'; vg.beginPath(); vg.arc(mx, my, 16, 0, Math.PI * 2); vg.fill(); vg.fillStyle = 'rgba(255,120,90,.5)'; vg.beginPath(); vg.arc(mx - 4, my - 4, 7, 0, Math.PI * 2); vg.fill();
}
{ const FX0 = MAPS.sanwei.fx; MAPS.sanwei.fx = function (now, x0, y0, x1, y1, na, post) { FX0(now, x0, y0, x1, y1, na, post); klxEvFx(now, post); }; }
{ const MS0 = klMarchSpawn; klMarchSpawn = function () { MS0(); if (klxRm()) MS0(); }; }   // 亡卒多一倍
{ const GY0 = gatherYield; gatherYield = function (d) { const n = GY0(d); if (d && d.item === 'kl_mistgem' && klxRm()) { addItem('kl_mistgem', n); log(`血月底下的霧晶結得密，多採了 ${n} 顆。`, 'good'); } return n; }; }
{ const BH0 = beastHour; beastHour = function () {
  BH0(); if (!S || !P || P._away) return;
  const rm = klxRm(); klxRmSeen();
  if (rm && CUR_MAP === 'kunlun' && klxNight()) { const r = klxRec('rm', rm), n = klxNightN(rm);
    if (r.shade !== n && !S.ents.some(e => e.mon === 'klx_shade' && !e.dead)) { r.shade = n; const e = spawnFoe('klx_shade', ...KLXE.shadeAt); placeNear(e, ...KLXE.shadeAt); e.hx = e.x; e.hy = e.y; e.inv.push({ id: 'klx_moongem', n: 1 }); log('霧原那頭，一個紅的影子站了起來。', 'bad'); } }
  if (rm && CUR_MAP === 'kunlun' && hour() === 19) { log(`血月第 ${klxNightN(rm)} 夜。營西門架起了拒馬。`, 'bad'); loreAdd('c_klx_redmoon', '血月'); }
  if (!rm && CUR_MAP === 'kunlun' && hour() === 5) S.ents = S.ents.filter(e => !(e.mon === 'klx_shade' && !e.aw));
  klxEncHour();
}; }
KILL_HOOKS.push((e) => {
  if (!e || e.k !== 'mon' || mapId() !== 'kunlun') return; const rm = klxRm(); if (!rm || !klxNight()) return;
  const base = (FOE[e.mon] && FOE[e.mon].base) || e.mon;
  if (base === 'kl_dead') { klxRec('rm', rm).out++; addItem('kl_mistgem', 1); log('亡卒散成一團紅霧，地上留下一顆霧晶。', 'good'); }
  if (e.mon === 'klx_shade') { loreAdd('c_klx_redmoon', '血月影'); facRep('dawn', 1, '血月夜打散血月影'); }
});
// 守夜：那一夜衝營提早來，多兩個霧裡的亡卒
const klxGuardWhy = () => { const rm = klxRm(); if (!rm) return '沒有血月'; if (!klxNight()) return '入夜才守'; return klxRec('rm', rm).g.includes(klxNightN(rm)) ? '今夜守過了' : ''; };
function klxGuard() {
  const w = klxGuardWhy(); if (w) { this.line = `「${w}。」`; return; }
  const rm = klxRm(), r = klxRec('rm', rm), n = klxNightN(rm); r.g.push(n); r.seen = 1; facRep('dawn', 2, '血月夜守營');
  if (!S.ents.some(e => e.klRaid && !e.dead)) { klRaidStart(); for (let i = 0; i < 2; i++) { const e = spawnFoe(klxMist('kl_dead'), 57, 31 + i); placeNear(e, e.x, e.y); e.klRaid = 1; e.hx = 64; e.hy = 30; e.camp = 1; alertFoe(e, false); } }
  this.line = '「西門交給你。今夜的比平常兇。」'; log(`你站上了西門。血月第 ${n} 夜，霧裡的東西提早來了。`, 'bad'); UI.refresh();
}
// 事件過了：血月第三夜沒守，營裡少一個人；青鳥的東西沒撿，被叼走；朝聖沒插手，走散的人留在營裡
// 少的人只會是一般的兵（沒有心事、不是要角）；而且要你在血月那幾天進過崑崙或三危、知道這件事（r.seen）才算
const KLX_RM_WHO = ['kl_sol1', 'kl_sol3', 'kl_sol4'];
const klxRmPool = () => KLX_RM_WHO.filter(id => DEF[id] && !HEART[id] && !(typeof KLX_TIER !== 'undefined' && KLX_TIER[id] === 'main'));
const klxRmSeen = () => { const rm = klxRm(); if (rm && (mapId() === 'kunlun' || mapId() === 'sanwei')) klxRec('rm', rm).seen = 1; };
WK_SYNC.push(() => { if (S && P && !P._away) klxRmSeen(); });
function klxEvSettle() {
  const E = klxEv(), d = day();
  for (const s in E.rm) { const r = E.rm[s]; if (r.done || d < +s + 3) continue; r.done = 1;
    if (!r.g.includes(3) && !r.seen) { /* 那幾天你沒進過崑崙、三危：不知道這件事，營裡也不少人 */ }
    else if (!r.g.includes(3)) { const left = klxRmPool().filter(id => !E.lost.includes(id)); if (left.length) { const id = left[Math.floor(wr('klx:rm', +s, 0) * left.length)]; E.lost.push(id); r.lost = id;
      log(`血月過了。營裡少了一個人：${DEF[id] ? DEF[id].n : '一個兵'}，第三夜沒守住，再也沒回來。`, 'bad'); } }
    else log('血月過了。第三夜你守住了西門，營裡一個人都沒少。', 'good'); }
  for (const s in E.bb) { const r = E.bb[s]; if (r.done || d < +s + 2) continue; if (!r.got) { r.done = 'lost'; if (regionOf(mapId()) === 'kunlun') log('三危的人說，青鳥掉在巢下的那件東西，被雪貂叼走了。', 'sys'); } else if (!countItem('klx_sheng')) r.done = r.done || 'keep'; }
  for (const s in E.pg) { const r = E.pg[s]; if (r.done || d < +s + 4) continue; r.done = 1;
    if (!r.block && !r.join && r.talk.length < 3) { E.pgLost = d + 5; if (regionOf(mapId()) === 'kunlun') log('大朝聖過了。有兩個走散的朝聖客留在破曉營裡；霧宮那邊聽說多了一批人。', 'sys'); } }
}
// 沒進過那一區也要算：開始時人不在，就補一筆紀錄（只看已經開始的）
{ const D0 = dawn; dawn = function () {
  D0(); if (!S || window.REVT_FORCE) return;
  for (let d = day() - 14; d < day(); d++) { const ev = revtAt('kunlun', d); if (ev && ev.id in { klx_redmoon: 1, klx_bluebird: 1, klx_pilgrim: 1 }) klxRec({ klx_redmoon: 'rm', klx_bluebird: 'bb', klx_pilgrim: 'pg' }[ev.id], ev); }
}; }

/* ---------- 青鳥銜物 ---------- */
Object.assign(ODEF[O.KLX_BBTHING], {
  use(x, y, k) { const bb = klxBb(); if (!bb) return; const r = klxRec('bb', bb); if (r.got) return;
    r.got = 1; mapSet(k, 0); addItem('klx_sheng', 1); loreAdd('c_klx_sheng', '青鳥'); KLXE_KEY = '';
    log('雪地上一枚白玉的髮飾，兩頭翹起。青鳥銜來的。問問人，這是誰的東西。', 'good'); UI.refresh(); },
  hint() { return { how: '撞上去', act: '撿起來', t: '', st: '青鳥掉的', off: false }; }
});
const KLX_CLUE = {   // 四個人照各自的口氣答：侯窩頭翻名冊、星婆一句真一句假、霧客像早就認識你、老鷂只誇鳥
  kl_clerk: '「勝，戴在頭上的。名冊三千多行，沒有一個戴這個。……老兵說，西邊那位戴勝。」',
  sw3_seer: '「三青鳥替西邊那位取食，這句是真的。下一句是假的：她在等你。」',
  wg3_k0: '「你又拿著它來了。上回也是。霧宮最老的那幅畫裡，就是一個戴勝的影子。」',
  sw3_keeper: '「青鳥飛得比我的鴉高。高到那裡的，只給西邊那座山的主人銜東西。好鳥。」'
};
const klxBbRec = () => { const s = klxEv().bb; let best = null; for (const k in s) if (s[k].got && !['arch', 'ret'].includes(s[k].done) && (!best || +k > +best)) best = k; return best ? s[best] : null; };
function klxBbArch() {
  const r = klxBbRec(); if (!r || !countItem('klx_sheng')) return;
  if (r.clue.length < 2) { this.line = `「來歷不清的東西，卷宗不收。」（問到 ${r.clue.length}／2 條）`; return; }
  takeItems('klx_sheng', 1); r.done = 'arch'; facRep('crow', 3, '玉勝交給卷宗'); loreAdd('c_klx_sheng', '卷宗');
  this.line = '司簡把玉勝包進油紙，寫上日子和你問來的話。「青鳥的東西，鴉衛記下來了。」'; UI.refresh();
}
{ const A0 = ODEF[O.SW3_ALTAR].use; ODEF[O.SW3_ALTAR].use = function (...a) {
  const r = klxBbRec(); if (!r || !countItem('klx_sheng')) return A0.apply(this, a);
  UI.choice('青鳥供台', '供台上空著。你懷裡的玉勝，是青鳥從這裡飛過時掉的。', [['把玉勝放回供台', () => {
    takeItems('klx_sheng', 1); r.done = 'ret'; loreAdd('c_klx_sheng', '放回'); if (ITEMS.sw3_feather) addItem('sw3_feather', 1);
    log('你把玉勝放在供台上。第二天一早，玉勝不見了，台上多了一根青羽。', 'good'); UI.refresh(); }], ['供食', () => A0.apply(this, a)], ['離開']]);
}; }

/* ---------- 大朝聖 ---------- */
const KLX_PGA = [['「這病霧治不了，營裡的醫官治得了。」', 0], ['「欠的錢不會跟著你進霧，可你家裡人會一直等。」', 1], ['「去年那一隊，我在名冊上看過，沒有一個回來。」', 2]];
function klxPersuade(e) {
  const pg = klxPg(); if (!pg) return; const r = klxRec('pg', pg), want = KLX_EVNPC[e.def][4];
  if (flDid('klx_pgtry_' + e.def)) { this.line = '「說過了，別再說了。」'; return; }
  this.line = '「……你要說什麼？」';
  UI.choice('勸他回頭', `${KLX_EVNPC[e.def][0]}看著你。`, KLX_PGA.map(([t, k]) => [t, () => {
    flMark('klx_pgtry_' + e.def);
    if (k !== want) { say(e, '「你不懂。」'); log('他搖了搖頭，跟上了隊伍。（今天勸不動了）', 'sys'); return; }
    r.talk.push(e.def); facRep('dawn', 1, '勸朝聖客回頭'); say(e, '「……我回去。」'); log(`${KLX_EVNPC[e.def][0]}站了很久，轉身往東走了。（勸回 ${r.talk.length}／3）`, 'good');
    if (r.talk.length >= 3) { loreAdd('c_klx_pilgrim', '勸回'); log('隊伍裡能勸的人都勸回去了。', 'good'); } UI.refresh();
  }]).concat([['算了']]));
}
const klxBlockWhy = () => { const pg = klxPg(); if (!pg) return '沒有朝聖隊'; const r = klxRec('pg', pg); return r.block ? '拒馬架好了' : r.join ? '你跟過隊了' : pg.day > 3 ? '隊伍已經到霧牆了' : ''; };
function klxBlock() {
  const w = klxBlockWhy(); if (w) { this.line = `「${w}。」`; return; }
  this.line = '「好。拒馬在營西堆著，扛到丘口前那段窄路。」';
  actRing(60, '架拒馬', () => { passTime(60, { safe: 1, fat: 6 }); if (S.over) return; const pg = klxPg(); if (!pg) return; klxRec('pg', pg).block = 1; KLXE_KEY = '';
    facRep('dawn', 2, '幫破曉擋朝聖隊'); loreAdd('c_klx_pilgrim', '架拒馬'); log('你和兩個兵把拒馬橫在丘口前的窄路上。朝聖隊走到這裡停下了，舉幡的領隊盯著拒馬看了很久。', 'good'); UI.refresh(); });
}
function klxJoin() {
  const pg = klxPg(); if (!pg) return; const r = klxRec('pg', pg);
  if (r.block || r.join) { this.line = '「……」'; return; }
  this.line = '「跟著走，就看得見。」';
  UI.choice('跟著走到底', '舉幡的領隊要你跟在隊尾，一直走到霧牆。霧會很濃。', [['跟著走', () => {
    passTime(240, { safe: 1, fat: 12 }); if (S.over) return; r.join = day(); corruptAdd(6, '跟著朝聖隊走進霧牆'); loreAdd('c_klx_vision', '大朝聖'); loreAdd('c_klx_pilgrim', '跟隊');
    addItem('kl_mistgem', 2);
    UI.info('霧裡的東西', '你跟著隊伍走了四個時辰。到了霧牆前，所有人都跪下了。\n霧忽然往兩邊分開一條縫——縫裡一級一級的白玉階往上，階頂坐著一個很大的影子，背對著人。\n只有一眼。縫合上了，有人哭，有人笑。你的喉嚨發甜。\n\n（侵蝕 +6；地上撿了兩顆霧晶）');
    UI.refresh(); }], ['不了']]);
}

/* ---------- 輪盤上的動作 ---------- */
Object.assign(HB, { klx_guard: ['dogtag', '守夜'], klx_clue: ['ui_rumor', '問玉勝'], klx_arch: ['scroll', '交卷宗'], klx_talk: ['ui_rumor', '勸回頭'], klx_block: ['dogtag', '架拒馬'], klx_join: ['ui_quest', '跟隊'] });
WK_TALK.push((e) => {
  const d = e.def, o = [];
  if ((d === 'kl_capt' || d === 'kl_tower') && klxRm()) { const w = klxGuardWhy(); o.push({ act: 'klx_guard', label: '血月守夜', extra: w || '今夜衝營提早、更兇・破曉聲望', dis: !!w }); }
  if (d === 'kl_capt' && klxPg()) { const w = klxBlockWhy(); o.push({ act: 'klx_block', label: '幫忙架拒馬擋朝聖隊', extra: w || '1 小時・破曉聲望', dis: !!w }); }
  const r = klxBbRec();
  if (KLX_CLUE[d] && r && countItem('klx_sheng')) o.push({ act: 'klx_clue', label: '問玉勝的來歷', extra: r.clue.includes(d) ? '問過了' : `問到 ${r.clue.length} 條`, dis: r.clue.includes(d) });
  if (d === 'sw3_clerk' && r && countItem('klx_sheng')) o.push({ act: 'klx_arch', label: '把玉勝交給卷宗', extra: r.clue.length >= 2 ? '鴉衛聲望 +3' : `要問到兩條來歷（${r.clue.length}）`, dis: r.clue.length < 2 });
  if (KLX_EVNPC[d] && KLX_EVNPC[d][4] >= 0 && klxPg()) o.push({ act: 'klx_talk', label: '勸他回頭', extra: flDid('klx_pgtry_' + d) ? '今天勸過了' : '說對了才走', dis: flDid('klx_pgtry_' + d) });
  if (d === 'klx_pg5' && klxPg()) { const pr = klxRec('pg', klxPg()); o.push({ act: 'klx_join', label: '跟著走到底', extra: pr.join ? '跟過了' : pr.block ? '路擋住了' : '4 小時・侵蝕 +6・見聞', dis: !!(pr.join || pr.block) }); }
  return o;
});
Object.assign(WK_ON, {
  klx_guard() { klxGuard.call(this); },
  klx_clue(e) { const r = klxBbRec(); if (!r || r.clue.includes(e.def)) return; r.clue.push(e.def); this.line = KLX_CLUE[e.def]; log(`問到玉勝的一條來歷（${r.clue.length} 條）。`, 'sys'); UI.refresh(); },
  klx_arch() { klxBbArch.call(this); }, klx_talk(e) { klxPersuade.call(this, e); }, klx_block() { klxBlock.call(this); }, klx_join() { klxJoin.call(this); }
});

/* ---------- 路遇：崑崙丘、三危的野外，每天最多一件 ---------- */
const KLX_ENC = {
  name: { t: '霧裡有人喊你的名字', w: ['kunlun'], text: () => `霧裡有人喊：「${P.name || '喂'}——」聲音很熟，就在左手邊，十步外。`, o: () => [
    ['別應，往前走', () => { loreAdd('c_klx_call', '路遇'); log('你沒應。那個聲音又喊了兩聲，越來越遠。', 'good'); }],
    ['應一聲', () => { corruptAdd(3, '應了霧裡的聲音'); addItem('kl_letter', 1); log('你應了。霧一下子貼到臉上，冷得發疼。散開的時候，腳邊多了一封沒寄出的家書。', 'bad'); }]] },
  dead: { t: '亡卒來報告', w: ['kunlun'], text: () => '一個亡卒從霧裡走出來，在你面前站定，行了個軍禮：「報——西邊三里，敵軍紮營！」盔下沒有臉。', o: () => [
    ['回禮：「知道了，退下。」', () => { facRep('dawn', 1, '替亡卒收了軍情'); loreAdd('c_kl_dead' in SHL_LORE.CODEX ? 'c_kl_dead' : 'c_klx_call', '路遇'); log('亡卒轉身走回霧裡，腳步很整齊。', 'good'); }],
    ['拔刀', () => { const e = spawnFoe('kl_dead', P.x + 1, P.y); placeNear(e, P.x + 1, P.y); alertFoe(e, false); log('亡卒愣了一下，舉起了矛。', 'bad'); }]] },
  scroll: { t: '鴉衛新人弄丟卷筒', w: ['sanwei', 'kunlun'], text: () => '一個年輕的鴉衛蹲在路邊翻雪：「卷筒……掉了。烏七知道了要剝我的皮。」', o: () => [
    ['幫他找（半小時）', () => { passTime(30, {}); if (S.over) return; P.gold += 5; facRep('crow', 1, '幫鴉衛新人找卷筒'); log('卷筒卡在兩塊石頭中間。新人抱著它鬆了口氣，塞給你五兩。', 'good'); }],
    ['走開', () => log('你沒停下。')]] },
  carry: { t: '背傷兵下山的人', w: ['kunlun'], text: () => '一個兵背著另一個兵往營裡走，背上那個的腿綁著木板。「搭把手，換個肩就好。」', o: () => [
    ['幫著背一段（1 小時）', () => { passTime(60, { fat: 10 }); if (S.over) return; facRep('dawn', 1, '幫著背傷兵'); addItem('kl_ration', 1); log('你們換著背到了營門口。他塞給你一份軍糧。', 'good'); }],
    [countItem('pot_hp') ? '給一瓶藥' : '給一瓶藥（沒有）', countItem('pot_hp') ? () => { takeItems('pot_hp', 1); facRep('dawn', 2, '給傷兵藥'); log('傷兵灌下藥，臉色好了一點。「記住你了。」', 'good'); } : null],
    ['走開', () => log('你繞了過去。')]] },
  crow: { t: '跟著你的小鴉', w: ['sanwei', 'kunlun'], text: () => '一隻羽毛還沒長齊的小鴉落在你前面三步，跳一跳，歪頭看你。你走，牠也跟著跳。', o: () => [
    ['餵牠一點吃的', () => { const f = ['klx_food', 'kl_ration', 'bread'].find(id => countItem(id)); if (!f) return log('你身上沒有吃的。小鴉等了一會兒，飛走了。'); takeItems(f, 1); addItem('klx_pin', 1); log('小鴉吃完，飛走了一會兒，叼回來一根銅針丟在你腳邊。', 'good'); }],
    ['揮手趕走', () => log('小鴉拍拍翅膀，飛進霧裡了。')]] },
  charm: { t: '賣護符的人', w: ['kunlun', 'sanwei'], text: () => '路邊一個人攤著一疊黃紙：「不侵蝕的護符！戴上霧就侵不進身，二十兩一張！」', o: () => [
    [P.gold >= 20 ? '買一張（20 兩）' : '買一張（銀兩不足）', P.gold >= 20 ? () => { P.gold -= 20; addItem('klx_charm', 1); log('你買了一張。墨還沒乾，蹭了你一手紅。', 'sys'); } : null],
    ['揭穿他', () => { facRep('dawn', 1, '揭穿賣假護符的'); log('「霧裡的兵天天在霧裡，誰戴過這個？」那人捲起黃紙就跑了。', 'good'); }],
    ['走開', () => log('你沒理他。')]] }
};
function klxEncRun(id) {
  const E = KLX_ENC[id]; if (!E) return; const s = klxS().enc; s.d = day(); (s.seen || (s.seen = {}))[id] = (s.seen[id] || 0) + 1;
  UI.stopAuto(); UI.choice(E.t, E.text(), E.o().map(([l, f]) => [l, f ? () => { f(); UI.refresh(); } : null]));
}
function klxEncHour() {
  const F = window.KLX_FORCE, m = CUR_MAP; if (S.over || S.arrest || PANEL || !outdoors()) return;
  if (F && F.enc) { const id = F.enc; F.enc = null; return klxEncRun(id); }
  if (!(m === 'kunlun' || m === 'sanwei') || klxS().enc.d === day() || hour() < 6 || hour() > 20) return;
  if (m === 'kunlun' && klInR(KL_CAMP, P.x, P.y, 0)) return;
  if (wr('klx:enc', day(), hour()) >= KLXE.encP) return;
  const ok = Object.keys(KLX_ENC).filter(id => KLX_ENC[id].w.includes(m)); klxEncRun(ok[Math.floor(wr('klx:enc', day(), 50) * ok.length)]);
}

/* ---------- 說明：崑崙丘、三危兩頁的頁尾 ---------- */
{ const HP0 = helpPages; helpPages = function () {
  const p = HP0(), add = (t, rows) => { const pg = p.find(x => x[0] === t); if (pg) pg[1] += kv(rows); };
  add('崑崙丘', [['帝之下都', `丘口後的青銅門（破曉聲望 ${KLX.gateRep}／鴉衛腰牌）：五層，往下紅霧重一級，各層有清明台；最底的陸吾打倒，或答三問／放回玉得認可（紅霧淡一級）。霧散日秋 15；事：血月、大朝聖`]]);
  add('三危', [
    ['鴟巢穴', '東峰腳下的洞：繩梯上風每六步換向，逆風走不動、順風一步兩格；鴟俯衝前會尖嘯、地上有影子，躲進岩凹。頂上三身鴟王。亮東西堆有別處的特產，還有鴉樁的卷筒。七天換一輪；守樁的烏七發委託'],
    ['三危的事', '青鳥銜物（兩天）：巢下撿到玉勝，問兩條來歷後交卷宗、放回供台或留著；不撿就被雪貂叼走。放鴉日、賽鴉見「各地的節」']]);
  return p;
}; }
