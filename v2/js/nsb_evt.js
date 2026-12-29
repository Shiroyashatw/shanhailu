'use strict';
/* V2-UC 南山南半的動態事件（revt.js 的 REVT，大區 nanshan）與路上的小事。
 *   大船隊進港（招搖，3 天）：外海停兩條遠洋大船，碼頭上多了外地水手和船隊主事。牌樓的價亂了：兩個大區的特產收價七折、另兩個一倍四。
 *     插手：替主事卸貨（一天一次，20 兩）、看船上的貨（舶來品）、找跑掉的賬房——找到了勸他回去（主事謝你）或放他走（賬房塞錢給你）。
 *     不管：賬房沒找回來，船隊走後三天牌樓貼著尋人告示，天星貨棧的貨貴一成（賬亂了）。
 *   海盜封港（招搖、鎮南，4 天）：外海一條黑帆船。招搖的渡船停開、阿漲不出網；吃的東西招搖貴五成、鎮南貴兩成。
 *     插手 A：稅關的水師校尉要夜襲（20:00–04:00 跟他說，後碼頭冒出四個海盜和海盜頭目），打倒頭目就解封（朱雀 +4、40 兩）。
 *     插手 B：付鬼市牙人 80 兩去說和，海盜收錢走人；之後十天鬼市收你的貨多抽一成。
 *     不管：海盜自己走了，走前燒了碼頭的貨：之後四天碼頭有燒焦的貨堆，在路上的天星託運都晚三天到。
 *   城裡大搜（鎮南，3 天）：城門擺了查驗的柵欄、多了巡兵；夜市一半的攤不開；過城門搜身，私銅、贓物、託帶的包袱都扣下。
 *     插手 A：幫夜市市令認人（三個嫌犯挑一個，看線索）。插手 B：替銅件攤主把一個包袱帶出城，送到西門外的枯井（走城門會被搜，地道清過了可以走地道）。
 *     兩邊都插手會穿幫（朱雀 −3、罰 20 兩）。不管：大搜過後補一夜大夜市，夜市攤八五折。
 *   路上的小事（兩張圖，每張每天至多一件）：塞包裹的人、醉兵比腕力、賣假海圖、海鳥叼帽、賭哪條船先到、收攤的老人。
 * 存檔 S.nsb.ev = { [id]: { s 這一次的起日, ... } }、S.nsb.rb = { [圖]: 那天 }。測試鉤 window.NSB_FORCE.rb = 0–5（下一步就碰上那一件）。 */

/* ---------- 共用 ---------- */
const nsbEvS = (id, ev) => { const s = nsbS().ev; if (!s[id] || s[id].s !== ev.start) s[id] = { s: ev.start }; return s[id]; };
// 往回找最近一次結束了的那件事（不在進行中）：中途進來、隔幾天才回來都算得到
function nsbLast(id, back) { const E = REVT[id]; for (let d = day() - 1; d >= day() - (back || 16); d--) { const ev = revtAt(E.region, d); if (ev && ev.id === id && ev.end <= day()) return ev; } return null; }
// 事件期間才在的人
function nsbTmpDef(id, n, role, job, pos, look, lines, o) { DEF[id] = Object.assign({ id, n, role, job, temper: 'frank', lvl: job === 'soldier' ? 10 : 3, per: 4, pos, sched: [[0, pos[0], pos[1], 1]], look: flL(look), lines }, o); AFF_GIFT[id] = GIFT_JOB[job] || GIFT_JOB.drifter; }
function nsbTmpSync(id, want) {
  const e = S.ents.find(x => x.def === id);
  if (want && !e) { const m = mkNpc(DEF[id]); placeNear(m, DEF[id].pos[0], DEF[id].pos[1]); S.ents.push(m); }
  else if (!want && e && !(PANEL && PANEL.e === e) && !(HEAD && HEAD.e === e)) S.ents.splice(S.ents.indexOf(e), 1);
}
// 事件期間的擺設：寫回地圖、過了還原
const NSB_PUT = {};
function nsbPut(key, on, list) {
  const was = NSB_PUT[key];
  if (on && !was) { NSB_PUT[key] = list.map(([x, y, o, v]) => { const k = K(x, y), r = [k, o, OB[k], OVAR[k]]; if (!OB[k] || OB[k] === O.BUSH || OB[k] === O.FLOWER || OB[k] === O.ROCK) { OB[k] = o; OVAR[k] = v || 0; } else r[1] = -1; return r; }); }
  else if (!on && was) { for (const [k, o, p, pv] of was) if (o >= 0 && OB[k] === o) { OB[k] = p; OVAR[k] = pv; } delete NSB_PUT[key]; }
}
for (const m of ['zhaoyao', 'zhennan']) { const B0 = MAPS[m].build; MAPS[m].build = function () { for (const k in NSB_PUT) if (k.startsWith(m)) delete NSB_PUT[k]; B0(); }; }

/* ---------- 大船隊進港 ---------- */
REVT.nsb_fleet = { n: '大船隊進港', region: 'nanshan', maps: ['zhaoyao'], len: 3, tag: (e) => (e.day === 1 ? '大船隊剛進港' : '大船隊在卸貨'),
  what: '外海來了一支大船隊，碼頭上全是外地水手，牌樓的價一天三變。', rumor: '招搖港進了一支大船隊，牌樓的價亂了' };
nsbTmpDef('nsb_fboss', '船隊主事', '大船隊', 'trader', [88, 45], { head: 'hat', hat: '#2a2a30', hair: '#3a3028', skin: 1, body: 'robe', cloth: '#5a3a6a', trim: '#e0b040' }, ['「貨卸完就走，三天。」', '「我那賬房跑了，賬本也帶走了。」']);
nsbTmpDef('nsb_fs1', '外地水手', '大船隊', 'drifter', [86, 43], { head: 'kerchief', hat: '#3a6a9a', skin: 3, body: 'bare', cloth: '#3a6a9a' }, ['「海上走了四十天，總算見到岸。」']);
nsbTmpDef('nsb_fs2', '外地水手', '大船隊', 'drifter', [90, 47], { head: 'short', skin: 0, body: 'tunic', cloth: '#8a6a3a' }, ['「這裡的桂酒好喝。」']);
nsbTmpDef('nsb_fs3', '外地水手', '大船隊', 'drifter', [84, 48], { head: 'band', hat: '#c8402e', skin: 2, body: 'short', cloth: '#f2eee2' }, ['「喂，有人看見我們賬房沒？瘦瘦的，戴頂黑帽。」']);
nsbTmpDef('nsb_clerk', '躲著的賬房', '大船隊的賬房', 'trader', [36, 24], { head: 'hat', hat: '#1a1a20', hair: '#2a2420', skin: 0, body: 'robe', cloth: '#4a4a5a', hand: 'book' }, ['「別、別叫人……」']);
const NSB_FLEET_PUT = [[92, 29, O.NSB_BIGSHIP, 0], [99, 29, O.NSB_BIGSHIP, 1], [87, 50, O.NSB_CARGO, 0], [89, 50, O.NSB_CARGO, 1], [86, 49, O.NSB_CARGO, 1]];
// 牌樓的價：這一次兩區七折、兩區一倍四
function nsbFleetMult(id) { const ev = revtOn('nsb_fleet'); if (!ev) return 1; const r = specHome(id), regs = zyRegs(), i = regs.indexOf(r); if (i < 0) return 1;
  const o = regs.map((x, j) => [h2(ev.start, j, 6280), x]).sort((a, b) => a[0] - b[0]).map(q => q[1]); return o.slice(0, 2).includes(r) ? 0.7 : o.slice(2, 4).includes(r) ? 1.4 : 1; }
SELL_MULTS.push((e, it) => (e && shopOf(e) === 'zy_board' && it ? nsbFleetMult(it.id) : 1));
PRICE_MULTS.push((e) => { if (!e || shopOf(e) !== 'zy_starshop') return 1; const L = nsbLast('nsb_fleet', 8); return L && day() < L.end + 3 && !(nsbS().ev.nsb_fleet && nsbS().ev.nsb_fleet.s === L.start && nsbS().ev.nsb_fleet.clerk) ? 1.1 : 1; });
WK_SYNC.push(() => {
  if (mapId() !== 'zhaoyao') return; const ev = revtOn('nsb_fleet'), st = ev && nsbEvS('nsb_fleet', ev);
  nsbPut('zhaoyao:fleet', !!ev, NSB_FLEET_PUT);
  for (const id of ['nsb_fboss', 'nsb_fs1', 'nsb_fs2', 'nsb_fs3']) nsbTmpSync(id, !!ev && SHL_TIME.minOfDay(S.t) >= 360 && SHL_TIME.minOfDay(S.t) < 1260);
  nsbTmpSync('nsb_clerk', !!ev && !st.clerk);
  // 不管：船隊走了、賬房沒找回來，牌樓貼尋人告示三天
  const L = !ev && nsbLast('nsb_fleet', 8), lost = L && day() < L.end + 3 && !(nsbS().ev.nsb_fleet && nsbS().ev.nsb_fleet.s === L.start && nsbS().ev.nsb_fleet.clerk);
  nsbPut('zhaoyao:fleetsign', !!lost, [[58, 39, O.SIGN]]); if (lost) SIGNS[K(58, 39)] = '「尋人」\n大船隊的賬房，瘦，戴黑帽，帶著一本賬走了。\n有消息的，到天星貨棧說一聲。——天星貨棧（賬對不上，這幾天貨貴一成）';
});
Object.assign(HB, { nsb_unload: ['bag', '幫卸貨'], nsb_fgoods: ['ui_coin', '看船上的貨'], nsb_clerkb: ['ui_quest', '勸他回去'], nsb_clerkf: ['a_retreat', '放他走'] });
WK_TALK.push((e) => {
  const d = e.def, ev = revtOn('nsb_fleet'); if (!ev) return [];
  const st = nsbEvS('nsb_fleet', ev);
  if (d === 'nsb_fboss') return [{ act: 'nsb_unload', label: '幫忙卸貨', extra: st.un === day() ? '今天卸過了' : '1 小時・20 兩', dis: st.un === day() }, { act: 'nsb_fgoods', label: '看船上的貨', extra: '外地舶來品・行情兩成上' }];
  if (d === 'nsb_clerk') return [{ act: 'nsb_clerkb', label: '勸他回船上', extra: '主事會謝你' }, { act: 'nsb_clerkf', label: '放他走', extra: '他給你一點錢' }];
  return [];
});
Object.assign(WK_ON, {
  nsb_unload() { const st = nsbEvS('nsb_fleet', revtOn('nsb_fleet')); if (st.un === day()) return; actRing(60, '卸貨', () => { if (!passTime(60, { fat: 8 })) return; st.un = day(); P.gold += 20; log('你跟外地水手把一箱箱貨扛下跳板。主事數了 20 兩給你。', 'good'); UI.refresh(); }); this.line = '「扛穩了，箱子裡是瓷器。」'; },
  nsb_fgoods() { const ev = revtOn('nsb_fleet'), list = nsbImports(ev.start + 50).slice(0, 4);
    UI.choice('船上的貨', '主事打開兩口箱子：都是外地的東西。', list.map(id => { const p = Math.round(nsbVal(id) * 1.2); return [`${ITEMS[id].n}（${p} 兩）`, () => { if (P.gold < p) return log('銀兩不夠。', 'bad'); P.gold -= p; addItem(id, 1); log(`你跟船隊主事買了${ITEMS[id].n}（${p} 兩）。`); UI.refresh(); }]; }).concat([['不買']])); this.line = '「挑吧。」'; },
  nsb_clerkb() { const st = nsbEvS('nsb_fleet', revtOn('nsb_fleet')); st.clerk = 'back'; P.gold += 30; facRep('star', 1, '找回大船隊的賬房'); this.line = '他嘆了口氣：「……好，我回去。賬是我算錯的，不是我偷的。」主事後來託人送了 30 兩來。'; UI.refresh(); },
  nsb_clerkf() { const st = nsbEvS('nsb_fleet', revtOn('nsb_fleet')); st.clerk = 'free'; P.gold += 15; this.line = '他把一個錢袋塞給你：「主事打人的。我在這裡有親戚，不回去了。」他壓低帽子走進了林子。'; UI.refresh(); }
});

/* ---------- 海盜封港 ---------- */
REVT.nsb_pirate = { n: '海盜封港', region: 'nanshan', maps: ['zhaoyao', 'zhennan'], len: 4, tag: () => (nsbPirOn() ? '海盜封港' : '海盜退了'),
  what: '外海來了一條黑帆船，招搖的渡船停了，魚也打不了，吃的東西都在漲。', rumor: '招搖港外來了海盜，渡船停開' };
const nsbPirOn = () => { const ev = revtOn('nsb_pirate'); return !!ev && !nsbEvS('nsb_pirate', ev).ok; };
nsbTmpDef('nsb_navy', '水師校尉', '朱雀水師', 'soldier', [83, 41], { head: 'helmet', hair: '#222', skin: 2, body: 'armor', cloth: '#c8402e', hand: 'spear' }, ['「海盜船就停在外海，晚上才敢摸過來。」', '「人手不夠，要有人幫忙。」'], { brave: 1 });
{ const FN0 = ferryNo; ferryNo = function (from, to) { return nsbPirOn() && [from, to].some(s => FERRY_STOPS[s] && FERRY_STOPS[s].map === 'zhaoyao') ? '海盜封港，渡船停開' : FN0(from, to); }; }
{ const ZN0 = zyNet; zyNet = function () { return nsbPirOn() ? '「海盜船就在外頭，誰敢出網？」' : ZN0(); }; }
PRICE_MULTS.push((e, id) => { if (!nsbPirOn() || !id || !ITEMS[id] || ITEMS[id].t !== 'food') return 1; return mapId() === 'zhaoyao' ? 1.5 : mapId() === 'zhennan' ? 1.2 : 1; });
// 說和過：之後十天鬼市多抽一成
SELL_MULTS.push((e) => { if (!e || shopOf(e) !== 'zy_ghost') return 1; const g = S.nsb && S.nsb.pirGhost; return g && day() < g ? 0.9 : 1; });
WK_SYNC.push(() => {
  if (mapId() !== 'zhaoyao') return; const ev = revtOn('nsb_pirate');
  nsbPut('zhaoyao:pirate', nsbPirOn(), [[100, 36, O.NSB_PSHIP, 0]]);
  nsbTmpSync('nsb_navy', !!ev && !nsbEvS('nsb_pirate', ev).ok);
  if (!nsbPirOn()) for (const e of S.ents.slice()) if (e.nsbRaid && !e.dead && !(PANEL && PANEL.e === e)) S.ents.splice(S.ents.indexOf(e), 1);   // 解封了、事件過了：沒打完的海盜回船上
  // 不管：燒焦的貨堆四天
  const L = !nsbPirOn() && nsbLast('nsb_pirate', 10), burn = L && day() < L.end + 4 && !(nsbS().ev.nsb_pirate && nsbS().ev.nsb_pirate.s === L.start && nsbS().ev.nsb_pirate.ok);
  nsbPut('zhaoyao:burnt', !!burn, [[86, 52, O.NSB_BURNT, 0], [88, 52, O.NSB_BURNT, 1], [87, 53, O.NSB_BURNT, 0]]);
});
// 不管的後果：天星託運晚三天（每次只算一回；不管人在不在招搖）
{ const D0 = dawn; dawn = function () {
  D0(); if (!S) return; const L = nsbLast('nsb_pirate', 10), s = nsbS();
  if (L && !(s.ev.nsb_pirate && s.ev.nsb_pirate.s === L.start && s.ev.nsb_pirate.ok) && s.pirLate !== L.start) {
    s.pirLate = L.start; if (S.zy && S.zy.ship) for (const x of S.zy.ship) if (x.ready > day() - 1) x.ready += 3;
    if (!P._away && mapId() === 'zhaoyao') log('海盜船走了。走前一把火燒了碼頭的貨堆，天星在路上的託運都要晚三天。', 'bad');
  }
}; }
Object.assign(HB, { nsb_raid: ['a_attack', '夜襲海盜'], nsb_bribe: ['ui_coin', '說和'] });
WK_TALK.push((e) => {
  const d = e.def; if (!nsbPirOn()) return [];
  const st = nsbEvS('nsb_pirate', revtOn('nsb_pirate')), m = SHL_TIME.minOfDay(S.t), night = m >= 1200 || m < 240;
  if (d === 'nsb_navy') return [{ act: 'nsb_raid', label: '一起夜襲', extra: st.raid ? '人在後碼頭，去打！' : night ? '後碼頭・打倒海盜頭目' : '20:00–04:00 才動手', dis: !!st.raid || !night }];
  if (d === 'zy_ghost') return [{ act: 'nsb_bribe', label: '託他去說和', extra: '80 兩・之後十天鬼市多抽一成', cls: 'crime', dis: P.gold < 80 }];
  return [];
});
const NSB_RAID_AT = [80, 61];
Object.assign(WK_ON, {
  nsb_raid() {
    const st = nsbEvS('nsb_pirate', revtOn('nsb_pirate')); if (st.raid) return; st.raid = 1;
    for (const [i, id] of ['nsb_pcap', 'zy_pirate', 'zy_pirate', 'zy_pirate', 'zy_pirate'].entries()) { const p = freeNear(NSB_RAID_AT[0] + (i % 3) * 2, NSB_RAID_AT[1] + (i >> 1)); if (!p) continue; const e = spawnFoe(id, p[0], p[1]); e.aw = 1; e.nsbRaid = 1; }
    this.line = '「好！海盜摸上了後碼頭，頭目也在。你從倉房那邊包過去，我的人堵碼頭。」'; log('水師的人散開了。後碼頭倉房那邊傳來刀聲。', 'bad'); UI.refresh();
  },
  nsb_bribe() { if (!nsbPirOn() || P.gold < 80) return; const st = nsbEvS('nsb_pirate', revtOn('nsb_pirate')); P.gold -= 80; st.ok = 'ghost'; nsbS().pirGhost = day() + 10;
    this.line = '牙人把錢收進袖子：「我認得他們的頭兒。明天一早，船就走。」他頓了頓：「這十天，你的貨我多抽一成。」'; log('你託鬼市牙人跟海盜說和，海盜船收了錢掉頭走了。', 'crime'); UI.refresh(); }
});
KILL_HOOKS.push((e) => {
  if (e.k !== 'mon' || e.mon !== 'nsb_pcap' || !nsbPirOn()) return; const st = nsbEvS('nsb_pirate', revtOn('nsb_pirate'));
  st.ok = 'navy'; P.gold += 40; facRep('zhuque', 4, '夜襲海盜'); log('海盜頭目倒下了，剩下的海盜跳海逃回黑帆船。天亮前，那條船就不見了。水師校尉給了你 40 兩。', 'good');
});

/* ---------- 城裡大搜 ---------- */
REVT.nsb_search = { n: '城裡大搜', region: 'nanshan', maps: ['zhennan'], len: 3, tag: (e) => `巡城司大搜（第 ${e.day} 天）`,
  what: '巡城司在城門搜身，夜市一半的攤子不敢開。說是在抓私銅的人。', rumor: '鎮南城在大搜，城門搜身' };
const NSB_SEARCH_PUT = [[32, 32, O.NSB_CHECK], [32, 36, O.NSB_CHECK], [54, 56, O.NSB_CHECK], [58, 56, O.NSB_CHECK], [82, 32, O.NSB_CHECK], [82, 36, O.NSB_CHECK]];
nsbTmpDef('nsb_sg1', '搜身的巡兵', '巡城司', 'soldier', [32, 34], { head: 'helmet', hair: '#222', skin: 1, body: 'armor', cloth: '#c8402e', hand: 'spear' }, ['「站住，搜身！」'], { brave: 1, guard: 0 });
nsbTmpDef('nsb_sg2', '搜身的巡兵', '巡城司', 'soldier', [56, 56], { head: 'helmet', hair: '#222', skin: 3, body: 'armor', cloth: '#c8402e', hand: 'spear' }, ['「包袱打開！」'], { brave: 1, guard: 0 });
nsbTmpDef('nsb_sg3', '搜身的巡兵', '巡城司', 'soldier', [82, 34], { head: 'helmet', hair: '#222', skin: 2, body: 'armor', cloth: '#c8402e', hand: 'spear' }, ['「一個一個過！」'], { brave: 1, guard: 0 });
const NSB_SHUT = ['zn_s_vtong', 'zn_s_pao', 'zn_s_huo', 'zn_s_chuan'];   // 大搜時不開的攤（一半）
{ const F0 = festShut; festShut = function (sh, t) { const r = F0(sh, t); if (r) return r; return NSB_SHUT.includes(sh) && S && revtAt('nanshan', SHL_TIME.dayOf(t)) && revtAt('nanshan', SHL_TIME.dayOf(t)).id === 'nsb_search' ? '巡城司大搜' : ''; }; }
WK_SYNC.push(() => {
  if (mapId() !== 'zhennan') return; const ev = revtOn('nsb_search');
  nsbPut('zhennan:search', !!ev, NSB_SEARCH_PUT); for (const id of ['nsb_sg1', 'nsb_sg2', 'nsb_sg3']) nsbTmpSync(id, !!ev);
});
// 城門搜身：一天一次（城門附近四格）
const NSB_BAD = (it) => ['nsb_cbox', 'nsb_hidebox', 'nsb_ledger'].includes(it.id) || !!it.st;
{ const MT0 = mapTick; mapTick = function (o) {
  MT0(o); if (!S || S.over || P._away || mapId() !== 'zhennan') return; const ev = revtOn('nsb_search'); if (!ev) return;
  const st = nsbEvS('nsb_search', ev), g = ZN2_GATES.n.concat(ZN2_GATES.s, ZN2_GATES.w, ZN2_GATES.e); if (!g.some(([x, y]) => Math.abs(P.x - x) + Math.abs(P.y - y) <= 2) || st.frisk === day()) return;
  st.frisk = day(); const bad = P.inv.filter(NSB_BAD);
  if (!bad.length) { log('城門的巡兵把你從頭摸到腳，揮揮手：「過。」', 'sys'); return; }
  for (const it of bad) takeItems(it.id, it.n); P.gold = Math.max(0, P.gold - 10);
  log(`城門的巡兵搜出了${[...new Set(bad.map(it => ITEMS[it.id].n))].join('、')}，全扣了，還罰你 10 兩。`, 'bad');
  if (bad.some(it => it.id === 'nsb_hidebox')) { st.boxLost = 1; facRep('zhuque', -2, '替人夾帶出城'); }
  UI.stopAuto(); UI.refresh();
}; }
// 插手 A：幫市令認人
const NSB_SUSP = [
  ['左手缺一根指頭、身上有硝味的挑夫', '「那人搬銅搬到手指都磨沒了。」'], ['穿綢衣、說話帶北山口音的客商', '「那人一開口就是北山話。」'], ['腳上沾著赤土、指甲縫是黑的貨郎', '「地道裡的土是紅的。」']];
Object.assign(HB, { nsb_ident: ['ui_rumor', '幫忙認人'], nsb_box: ['nsb_hidebox', '帶包袱出城'] });
WK_TALK.push((e) => {
  const d = e.def, ev = revtOn('nsb_search'); if (!ev) return []; const st = nsbEvS('nsb_search', ev);
  if (d === 'zn_shiling') return [{ act: 'nsb_ident', label: '幫巡城司認人', extra: st.a ? '認過了' : '三個嫌犯挑一個', dis: !!st.a }];
  if (d === 'zn_v_tong') return [{ act: 'nsb_box', label: '替他帶包袱出城', extra: st.b ? (st.b === 2 ? '送到了' : '送到西門外的枯井') : '送到西門外的枯井・40 兩', dis: !!st.b || countItem('nsb_hidebox') > 0 }];
  return [];
});
function nsbBoth(st) { if (st.a && st.b === 2 && !st.caught) { st.caught = 1; facRep('zhuque', -3, '兩頭討好'); P.gold = Math.max(0, P.gold - 20); log('市令把你叫過去：「一邊幫我認人，一邊替攤販夾帶？」她罰了你 20 兩。', 'bad'); } }
Object.assign(WK_ON, {
  nsb_ident() {
    const ev = revtOn('nsb_search'), st = nsbEvS('nsb_search', ev); if (st.a) return; const ans = Math.floor(h2(ev.start, 1, 6285) * 3), clue = NSB_SUSP[ans][1];
    this.line = `她把三張畫像攤開：「線報說——${clue.slice(1, -1)}」`;
    UI.choice('幫忙認人', `線報：${clue}\n是哪一個？`, NSB_SUSP.map(([n], i) => [n, () => { st.a = i === ans ? 1 : 2;
      if (i === ans) { facRep('zhuque', 2, '幫巡城司認人'); P.gold += 15; log('巡城司照你指的人抓了，一搜，果然是私銅販子。市令給了你 15 兩。', 'good'); } else log('抓錯了人，巡城司白忙一場。市令皺著眉：「下次看準了再說。」', 'bad');
      nsbBoth(st); UI.refresh(); }]).concat([['再看看']]));
  },
  nsb_box() { const st = nsbEvS('nsb_search', revtOn('nsb_search')); if (st.b) return; st.b = 1; addItem('nsb_hidebox', 1);
    this.line = '「城門在搜，我出不去。這包東西送到西門外那口枯井邊，有人接。別走城門……你懂的。」'; UI.refresh(); }
});
// 送到枯井
{ const U0 = ODEF[O.NSB_WELL].use; ODEF[O.NSB_WELL].use = function (x, y, k) {
  if (countItem('nsb_hidebox')) { const ev = revtOn('nsb_search'), st = ev && nsbEvS('nsb_search', ev); takeItems('nsb_hidebox', 1);
    if (st) { st.b = 2; P.gold += 40; nsbS().vtong = day() + 10; log('井邊蹲著一個戴斗笠的人，接過包袱掂了掂，塞給你 40 兩：「攤主說了，這十天夜市的人算你九折。」', 'good'); nsbBoth(st); }
    else log('井邊沒人等了。你把包袱放在井沿上走了。', 'sys');
    UI.refresh(); return; }
  return U0.call(this, x, y, k);
}; }
PRICE_MULTS.push((e) => (e && /^zn_v_/.test(e.def) && S.nsb && S.nsb.vtong && day() < S.nsb.vtong ? 0.9 : 1));
// 不管：大搜過後補一夜大夜市
PRICE_MULTS.push((e) => { if (!e || !/^zn_v_/.test(e.def)) return 1; const L = nsbLast('nsb_search', 3), s = nsbS().ev.nsb_search; if (!L || day() !== L.end || (s && s.s === L.start && (s.a || s.b))) return 1; return 0.85; });
{ const D0 = dawn; dawn = function () { D0(); if (!S || P._away || mapId() !== 'zhennan') return; const L = nsbLast('nsb_search', 3), s = nsbS().ev.nsb_search;
  if (L && day() === L.end && !(s && s.s === L.start && (s.a || s.b))) log('大搜過了。夜市的攤主說好了：今晚補一夜大夜市，全街八五折。', 'good'); }; }

/* ---------- 路上的小事 ---------- */
const NSB_RB = [
  { map: 'zhennan', who: '慌張的人', look: { head: 'short', skin: 2, body: 'tunic', cloth: '#6a5a4a' }, t: '一個人慌慌張張跑過來，把一個布包往你懷裡一塞：「幫我拿一下，馬上回來！」\n他鑽進人群不見了。布包很沉。',
    o: [['打開看看', () => { addItem('nsb_cbox', 1); log('裡頭是一箱私銅。他沒再回來。', 'crime'); }], ['交給巡兵', () => { facRep('zhuque', 1, '交出來路不明的包'); log('巡兵打開一看是私銅，記下了你的名字：「好樣的。」', 'good'); }], ['放在路邊走開', () => log('你把布包放在牆角，走了。')]] },
  { map: 'zhennan', who: '喝醉的兵', look: { head: 'helmet', skin: 3, body: 'armor', cloth: '#c8402e' }, t: '一個喝醉的朱雀兵攔住你，把手肘往桌上一擱：「來！比腕力！輸的給五兩！」',
    o: [['跟他比', () => { if (rnd() < 0.35 + attrVal('li') * 0.02) { P.gold += 5; log('你一使勁把他的手壓了下去。他哈哈大笑，丟了五兩給你。', 'good'); } else { P.gold = Math.max(0, P.gold - 5); log('他的手跟鐵鉗一樣。你輸了五兩。', 'bad'); } }], ['請他喝碗醒酒湯（2 兩）', () => { if (P.gold < 2) return log('身上錢不夠。', 'bad'); P.gold -= 2; facRep('zhuque', 1, '照顧喝醉的兵'); log('他喝了湯，紅著眼拍你的肩：「好兄弟！」', 'good'); }], ['繞過去', () => log('你繞開了他。')]] },
  { map: 'zhaoyao', who: '賣海圖的', look: { head: 'hood', skin: 1, body: 'robe', cloth: '#5a4a3a' }, t: '一個人拉住你，把一張發黃的紙抖開：「藏寶海圖！沉船的寶貝全在這！五兩！」\n紙是新的，做舊的。',
    o: [['買（5 兩）', () => { if (P.gold < 5) return log('身上錢不夠。', 'bad'); P.gold -= 5; addItem('nsb_fakemap', 1); log('你買下了那張「海圖」。'); }], ['拆穿他', () => { log('「這紙上的墨還沒乾透。」他臉一紅，捲起紙就跑。旁邊看熱鬧的人都笑了。', 'good'); }], ['不理他', () => log('你沒理他。')]] },
  { map: 'zhaoyao', who: '哭著的孩子', look: { head: 'bun', skin: 2, body: 'tunic', cloth: '#c8a040' }, t: '一隻海鳥俯衝下來，叼走了一個孩子的草帽，往碼頭飛去。孩子哇地哭了。',
    o: [['追！（10 分）', () => { if (!passTime(10, {})) return; addItem('zy_scallop', 1); log('海鳥飛累了，把帽子丟在船桅上。你爬上去取了回來。孩子的娘塞給你一把乾貝。', 'good'); }], ['丟塊石頭', () => log(rnd() < 0.4 ? '石頭擦過海鳥，帽子掉進了水裡。孩子哭得更大聲了。' : '沒打中。海鳥越飛越遠。', 'bad')], ['安慰他兩句', () => log('你摸摸他的頭：「帽子會再有的。」')]] },
  { map: 'zhaoyao', who: '賭船的閒漢', look: { head: 'band', hat: '#3a6a9a', skin: 3, body: 'short', cloth: '#f2eee2' }, t: '碼頭邊幾個閒漢在賭：遠處兩條船，紅帆和藍帆，哪條先靠岸？「押五兩，贏了翻倍！」',
    o: [['押紅帆（5 兩）', () => nsbRbBet(0)], ['押藍帆（5 兩）', () => nsbRbBet(1)], ['看看就好', () => log('紅帆先到了。你沒押。')]] },
  { map: 'zhennan', who: '收攤的老人', look: { head: 'bald', hair: '#d8d4cc', skin: 2, body: 'apron', cloth: '#8a6a4a' }, t: '收攤的老人把最後一串辣串遞給你：「賣不掉了，請你吃。」',
    o: [['吃了', () => { P.sat = Math.min(100, (P.sat || 0) + 15); P.fat = Math.max(0, (P.fat || 0) - 5); log('辣得你直吸氣。老人笑得眼睛瞇成一條線。', 'good'); }], ['幫他收攤（10 分）', () => { if (!passTime(10, {})) return; P.gold += 2; log('你幫他把炭爐、竹籤收好。他硬塞了兩個銅板給你。', 'good'); }], ['謝謝，不用了', () => log('老人點點頭，挑起擔子走了。')]] }
];
function nsbRbBet(i) { if (P.gold < 5) return log('身上錢不夠。', 'bad'); const win = h2(day(), S.t, 6290) < 0.5 ? 0 : 1; if (win === i) { P.gold += 5; log(`${['紅', '藍'][win]}帆先靠岸！你贏了五兩。`, 'good'); } else { P.gold -= 5; log(`${['紅', '藍'][win]}帆先靠岸。你輸了五兩。`, 'bad'); } }
DEF.nsb_rbnpc = { id: 'nsb_rbnpc', n: '路人', role: '路上碰到的', job: 'drifter', temper: 'mild', lvl: 2, per: 3, pos: [0, 0], sched: [[0, 0, 0, 1]], look: flL({ head: 'short' }), lines: ['……'] };
AFF_GIFT.nsb_rbnpc = GIFT_JOB.drifter;
function nsbRbGo(i) {
  const R = NSB_RB[i], s = nsbS(); s.rb[mapId()] = day();
  const old = S.ents.find(e => e.def === 'nsb_rbnpc'); if (old) S.ents.splice(S.ents.indexOf(old), 1);
  DEF.nsb_rbnpc.n = R.who; DEF.nsb_rbnpc.look = flL(R.look); const p = freeNear(P.x - 1, P.y) || [P.x, P.y + 1]; DEF.nsb_rbnpc.pos = p; DEF.nsb_rbnpc.sched = [[0, p[0], p[1], 1]];
  const e = mkNpc(DEF.nsb_rbnpc); e.x = p[0]; e.y = p[1]; e._gone = S.t + 30; S.ents.push(e); UI.stopAuto();
  UI.choice(R.who, R.t, R.o.map(([l, f]) => [l, () => { f(); UI.refresh(); }]));
}
{ const MT0 = mapTick; mapTick = function (o) {
  MT0(o); if (!S || S.over || P._away || PANEL || HEAD) return; const m = mapId(), f = nsbF('rb');
  // 路人過一會兒就走
  const e = S.ents.find(x => x.def === 'nsb_rbnpc'); if (e && S.t >= e._gone) S.ents.splice(S.ents.indexOf(e), 1);
  if (f !== undefined && f !== null) { window.NSB_FORCE.rb = null; if (NSB_RB[f]) return nsbRbGo(f); }
  // NSA_BUSY（nsa_evt.js）：做長工作（巡牆、清淤、睡覺……）的中途不跳，會把那件事自己的選項蓋掉或被它蓋掉
  if (NSA_BUSY || (m !== 'zhennan' && m !== 'zhaoyao')) return; const s = nsbS(); if (s.rb[m] === day() || rnd() > 1 / 240) return;
  const list = NSB_RB.map((R, i) => i).filter(i => NSB_RB[i].map === m); nsbRbGo(list[Math.floor(rnd() * list.length)]);
}; }

/* ---------- 說明頁 ---------- */
{ const H0 = helpPages; helpPages = function () {
  const pg = H0(), add = (n, rows) => { const g = pg.find(x => x[0] === n); if (g) g[1] += kv(rows); };
  add('鎮南城', [['私銅地道', '夜市雜貨攤後的木板下。絆線、火藥桶、粉筆記號的暗門；清完通枯井、後巷'], ['朱雀燈會', '春 15 日起三夜：燈謎、天燈、火龍']]);
  add('招搖鎮', [['沉船灣', '南灘外，退潮才進得去，潮回來低處先淹'], ['開洋祭', '春 3 日：頭香、龍舟、送船'], ['海市拍賣', '每旬第 5 天 16–18 點，天星貨棧前']]);
  return pg;
}; }

/* ---------- 開洋祭：搶頭香的三個人真的在路上跑 ----------
   照 nsb_fest.js 的 nsbRaceT 時間表：第 i 個人每 2×快慢 分走一格，沿大路（findPath）從祭海台跑到望海石下；到了站在香爐前，鑼響後兩個時辰散。 */
const NSB_RUN_LOOK = [{ head: 'band', hat: '#c8402e', hair: '#1e1a16', skin: 3, body: 'bare', cloth: '#c8402e', pants: '#3a6a9a' },
  { head: 'kerchief', hat: '#3a6a9a', hair: '#2a2420', skin: 2, body: 'short', cloth: '#f2eee2', pants: '#3a3028' },
  { head: 'short', hair: '#2a2420', skin: 3, body: 'short', cloth: '#e0b040', pants: '#5a4a3a' }];
const NSB_RUN_LINES = [['「讓讓！頭香是我爹的，今年是我的！」', '「別拉我，我在跑！」'], ['「船行的面子，我扛著呢！」', '「何老大說輸了扣工錢……」'], ['「奶奶說跑贏了給我乾貝吃！」', '「我腿短，可我不累！」']];
NSB_RACE.runners.forEach(([n, , role], i) => { nsbTmpDef('nsb_run' + i, n, role, 'drifter', NSB_RACE.from, NSB_RUN_LOOK[i], NSB_RUN_LINES[i], { nsbRun: i }); });
let NSB_RUNP = null;   // 這一趟的大路（反向的格子 key），換圖就重算
function nsbRunPos(i, p) {
  const F = nsbFS(), k = NSB_RACE.runners[i][1], L = p.length, step = Math.min(L - 1 - i, Math.floor((S.t - F.race.t0) / (2 * k)));
  if (step <= 0) return NSB_RACE.from; const c = p[L - step]; return [c % MW, (c / MW) | 0];
}
function nsbRunSync() {
  const F = S.nsb && S.nsb.fl, R = F && F.race, on = mapId() === 'zhaoyao' && !!R && R.y === nsbYear() && flIs('nsb_kaiy') && S.t < nsbRaceT(2) + 120;
  if (!on) { NSB_RUNP = null; for (let i = 0; i < 3; i++) nsbTmpSync('nsb_run' + i, false); return; }
  if (!NSB_RUNP || NSB_RUNP.t0 !== R.t0) { NSB_RUNP = findPath(null, NSB_RACE.from[0], NSB_RACE.from[1], NSB_RACE.to[0], NSB_RACE.to[1], 40000) || []; NSB_RUNP.t0 = R.t0; }
  if (NSB_RUNP.length < 4) return;
  for (let i = 0; i < 3; i++) {
    nsbTmpSync('nsb_run' + i, true); const e = S.ents.find(x => x.def === 'nsb_run' + i); if (!e || (HEAD && HEAD.e === e)) continue;
    const [x, y] = nsbRunPos(i, NSB_RUNP); if (x !== e.x || y !== e.y) { if (x !== e.x) e.fx = x > e.x ? 1 : -1; e.x = x; e.y = y; }
  }
}
{ const MT0 = mapTick; mapTick = function (o) { MT0(o); if (S && !S.over) nsbRunSync(); }; }
{ const NT0 = npcTurn; npcTurn = function (e) { const d = DEF[e.def]; if (d && d.nsbRun !== undefined) return; return NT0(e); }; }
