/* 《山海錄》城內、天象、勢力糾葛事件（DEV-DYN-b；依據 docs/specs/SPEC-DYN.md 10.1–10.3、10.6–10.9）
 * 只用 js/dyn.js、js/dyn_events.js 的公開接口登記；不新開平面圖格：城內事件掛在既有建築（熱區）上，
 * 玩家在那棟建築按「動靜」開事件面板；街上出一行告示。
 * 共用格式（10.1）：每件都有 src、觸發（check → 每日機率）、地點（where 建築）、持續（days）、介入（opts）、結局（win／lose／expire）、
 *   影響（pulse、偏移、修正器）、串連、告知。擲骰：觸發與無人介入的結局用 wrnd（ev-<id>-<town>、ev-pick-<town>…），玩家的檢定與戰鬥用 S.rng。
 * 節流（10.2）：每鎮每日新生 ≤ 1（機率合計封頂 0.30）、每鎮同時 ≤ 2、同一建築 ≤ 1、勢力同時 ≤ 1 且結束後 3 日內不生、
 *   城內＋勢力同時 ≤ 4、同事件同地點冷卻 10 日；天象與曆法不受總數限制。
 *   DEV-EVT（SPEC-EVT 3.2、4.4）：每件加 tier（s 小／m 中）；中事件另有分級節流（見 C），總數改成小＋中 ≤ 5；大事件在 js/evt.js。
 * 存檔：S.dyn.ev[{ id, key, src, town, bld, born, until, state: 'open', d: {…} }]、S.dyn.evCd{ 'key@town': 日 }、S.dyn.lastFac。
 * 本檔所有事件都不掛九尾樓或任何青樓設施；選項裡沒有迷藥、綁人、販人（AC-DYN-48）。
 */
'use strict';

(function () {
  const DYN = window.SHL_DYN, G = window.SHL, D = window.SHL_DATA, TM = window.SHL_TIME;
  if (!DYN || !G || !DYN.EV) return;
  const K = G._k, Y = D.DYN, EV = DYN.EV;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const r2 = (x) => Math.round(x * 100) / 100;
  const S = () => K.S;
  const today = () => K.dayOf(S().t);
  const X = () => DYN.X();
  const tOfDay = (d) => (d - 1) * 1440;
  const town = (tid) => K.townOf(tid);
  const nm = (id) => (D.NODES[id] ? D.NODES[id].name : id);
  const talkP = () => clamp(0.25 + K.profLv('shuo') * 0.007 + (K.attrVal('kou') - 10) * 0.05, 0.05, 0.92); // 沿用 r_talk 公式
  const TOWNS = ['huiyao', 'duyin'];
  const C = { // 節流（10.2；初值）。DEV-EVT（SPEC-EVT 4.4）：分級節流——小照舊；中：灰窯原同時 2、每鎮 1、每日 ≤ 1 件、機率合計封頂 0.15、同事件同鎮冷卻 15 日；小＋中 ≤ 5
    townDayCap: 0.30, perTown: 2, perBld: 1, facMax: 1, facGap: 3, totalMax: 5, cd: 10,
    mMax: 2, mPerTown: 1, mDayCap: 0.15, mCd: 15, bigSmall: 0.5,
  };
  const bigIn = (tid) => !!(window.SHL_EVT && window.SHL_EVT.affects(tid)); // 大事件期間：該鎮小事件機率 ×0.5、不生新的中事件
  const pass = (h, o) => { K.passTime(h, Object.assign({ exposure: 'town' }, o || {})); return !S().dead; };
  function evStart(key, tid) { K.gameEvent('dyn.ev.start', { key, town: tid || null }); }
  function evEnd(key, result) { K.gameEvent('dyn.ev.end', { key, result }); }
  function priceMod(bid, item, v, days) { DYN.addMod({ k: 'price', bid, item: item || null, v, until: today() + days - 1 }); }
  function hurtStart(tid, d) { return (X().x.hurtDay || {})[tid] === d; }

  // ================= 事件定義 =================
  // 每件：src、name、where{town: bld}、days、check(tid, d) → p、forced(tid, d)（條件成立就生）、opts(e) → [[k, label, note, off?]]、
  //       choose(e, k) → 結果文字（回 null＝去打仗，結果在 win／lose）、expire(e)＝無人介入的結局、start(e)
  const DEF = {};
  // ---- T1 難民湧入 ----
  DEF.ev_refugee_surge = {
    tier: 'm', src: 'town', name: '難民湧入', where: { duyin: 'dy_board' }, days: 3,
    // 假設：SPEC-01 §5.10 沒有 refugee.arrive，改用「有鎮受創的那天」或難民棚 ≥ 75（DEV-DYN 取值，見回報）
    forced: (tid, d) => tid === 'duyin' && (TOWNS.some((t) => hurtStart(t, d)) || ((S().world.refugee || {}).camp || 0) >= 75),
    text: '關下擠滿了逃難的人，破曉募兵處的人手不夠，正在找人幫忙安置。',
    opts: () => [['soup', '施粥', '20 兩或乾糧 ×5'], ['settle', '幫忙安置', '外勤 4 小時・破曉聲望 +1']],
    choose(e, k) {
      const st = S(), R = st.world.refugee || {};
      if (k === 'soup') { if (K.countItem('ration') >= 5) K.removeItem('ration', 5); else if (st.silver >= 20) st.silver -= 20; else return { fail: '銀兩與乾糧都不夠。' }; }
      else if (k === 'settle') { if (!pass(4, { fat: 12 })) return null; K.addRep('dawn', 1); }
      R.camp = Math.max(0, (R.camp || 0) - 3); R.settledTotal = (R.settledTotal || 0) + 3; R.inTotal = R.inTotal || 0;
      DYN.addPulse('duyin', { O: 0.5 }); DYN.law('alms', { seen: true });
      return '今天多安頓了 3 個人。';
    },
    expire(e) { DYN.addPulse('duyin', { O: -1 }); DYN.addMod({ k: 'theftMult', town: 'duyin', v: 2, until: today() + 4 }); return 'neglect'; },
  };
  // ---- T2 失竊 ----
  DEF.ev_theft = {
    tier: 's', src: 'town', name: '失竊', where: { huiyao: 'hy_market', duyin: 'dy_market' }, days: 2,
    check(tid, d) {
      const t = town(tid); if (!t || t.O >= 60) return 0;
      let p = clamp(0.05 * (1 + (55 - t.O) / 15), 0, 0.15);
      p *= DYN.modMul('theftMult', (m) => m.town === tid);
      const ss = X().x.stock; if (ss && t.P < 40 && TM.seasonOf(tOfDay(d)) === 2 && TM.dayOfSeason(tOfDay(d)) >= D.TIME.EVE_DAY) p *= 1.5; // C6：入冬囤糧期間 P < 40 時 ×1.5
      return p;
    },
    text: '店裡昨夜遭了賊，掌櫃急得團團轉，丟的是一箱貨。',
    opts: (e) => (e.d.clue ? [['chase', '照線索去追', '入戰・逃兵 ×1']] : [['investigate', '查案', '0.5 小時・追蹤與探聞檢定', !!e.d.tried]]),
    choose(e, k) {
      if (k === 'investigate') {
        if (!pass(0.5, { food: 0 })) return null; e.d.tried = true;
        const p = 0.40 + 0.006 * K.profLv('zong') + 0.004 * K.profLv('tan');
        if (K.rnd() >= p) return { fail: '問了一圈，什麼也沒問出來。' };
        // 該鎮所屬區塊有流寇營時，50% 改指向那座營（known → 1）
        const camp = DYN.sites().find((s) => s.kind === 'camp' && s.state === 'active' && s.town === e.town);
        if (camp && K.wrnd('ev-ev_theft-camp-' + e.id, today(), 0) < 0.5) { DYN.markKnown(camp, 1, 'theft'); e.d.camp = camp.id; return { keep: true, text: '腳印一路往' + nm(camp.near) + '那邊的營地去了。' }; }
        e.d.clue = true; return { keep: true, text: '有人看見一個穿破號衣的往' + nm(e.town === 'huiyao' ? 'chakou' : 'poxiao') + '那邊走了。' };
      }
      if (k === 'chase') { if (!pass(1, { exposure: 'outdoor' })) return null; fight(e, ['deserter']); return null; }
    },
    win(e) { S().silver += 15; K.addRep('star', 2); DYN.law('return_item', { seen: true }); DYN.addPulse(e.town, { P: 0.5 }); return '追回了貨。掌櫃給了 15 兩，天星聲望 +2。'; },
    expire(e) { DYN.addMod({ k: 'shelf', bid: e.bld, v: 1, until: today() + 1 }); DYN.addPulse(e.town, { P: -0.5 }); return 'lost'; },
  };
  // ---- T3 藥鋪缺藥 ----
  DEF.ev_med_short = {
    tier: 'm', src: 'town', name: '藥鋪缺藥', where: { huiyao: 'hy_apoth', duyin: 'dy_apoth' }, days: 3,
    forced: (tid, d) => (hurtStart(tid, d) && K.wrnd('ev-ev_med_short-hurt-' + tid, d, 0) < 0.6) || ((X().x.medShort || {})[tid] === d),
    check(tid, d) {
      let p = TM.seasonOf(tOfDay(d)) === 3 ? 0.04 : 0;
      if (DYN.since('cold', tOfDay(d) + 720) === 1) p = Math.max(p, 0.5); // 寒流過後
      return p;
    },
    text: '藥櫃空了一半，掌櫃說止血草和金創藥水都斷了貨，收價好商量。',
    opts: () => [['herb', '交止血草 ×6', '收購價 ×1.6', K.countItem('herb_zx') < 6], ['pot', '交金創藥水 ×3', '收購價 ×1.6', K.countItem('pot_hp') < 3]],
    choose(e, k) {
      const P = D.PRICES[D.PLACES[e.town].price], [item, n] = k === 'herb' ? ['herb_zx', 6] : ['pot_hp', 3];
      if (K.countItem(item) < n) return { fail: '數量不夠。' };
      K.removeItem(item, n); const sv = Math.round(P[item] * n * 1.6); S().silver += sv;
      DYN.law('give_potion', { seen: true }); xuanhuRep(2);
      const W = S().world; if ((W.hurt[e.town] || 0) >= today()) W.hurt[e.town] -= 1; else DYN.addPulse(e.town, { P: 0.5 });
      return '掌櫃鬆了一口氣，付了 ' + sv + ' 兩。';
    },
    expire(e) { priceMod(e.bld, null, 1.3, 3); X().x.medicX2 = today() + 2; return 'short'; },
  };
  // ---- T4 稅卡加徵 ----
  DEF.ev_levy = {
    tier: 'm', src: 'town', name: '稅卡加徵', where: { huiyao: 'hy_board', duyin: 'dy_tower' }, days: 5,
    forced: (tid, d) => TM.dayOfYear(tOfDay(d)) === 116 && !(X().x.levyYear || {})[tid + ':' + TM.yearOf(tOfDay(d))],
    check(tid) { const t = town(tid); return t && (t.debt >= 1 || t.T < 3 * D.WORLD.UPKEEP[t.Gnom]) ? 0.3 : 0; },
    start(e) { (X().x.levyYear = X().x.levyYear || {})[e.town + ':' + TM.yearOf(S().t)] = true; },
    text: '城門口的稅卡多收一成，說是補欠餉。',
    opts: (e) => [['plead', '說情', '說服檢定・成則縮成 2 日', !!e.d.pleaded], ['pay', '代繳 40 兩', '立即結束・財庫 +40', S().silver < 40]],
    choose(e, k) {
      if (k === 'plead') { e.d.pleaded = true; K.gainProf('shuo', 6, 20); if (K.rnd() < talkP()) { e.until = Math.min(e.until, e.born + 1); return { keep: true, text: '說動了，加徵只收到後天。' }; } return { keep: true, text: '對方不買帳。' }; }
      if (k === 'pay') { if (S().silver < 40) return { fail: '銀兩不足。' }; S().silver -= 40; const t = town(e.town); t.T = r2(t.T + 40); DYN.law('alms', { seen: true }); return '你替街坊繳了 40 兩，稅卡撤了。'; }
    },
    expire() { return 'done'; },
  };
  // ---- T5 鬥毆 ----
  DEF.ev_brawl = {
    tier: 's', src: 'town', name: '鬥毆', where: { huiyao: 'hy_inn', duyin: 'dy_inn' }, days: 1, from: 17 * 60,
    check(tid) { const t = town(tid); return t && t.O < 65 ? clamp(0.04 * (1 + (60 - t.O) / 20), 0, 0.10) : 0; },
    text: '酒過三巡，兩桌人掀了桌子，眼看要動刀。',
    usable: () => { const m = TM.minOfDay(S().t); return m >= 17 * 60 || m < 5 * 60; }, // 17:00 起到隔日 05:00
    opts: () => [['calm', '勸架', '說服檢定'], ['split', '拉開', '入戰・逃兵 ×1']],
    choose(e, k) {
      if (k === 'calm') { K.gainProf('shuo', 6, 20); if (K.rnd() < talkP()) return DEF.ev_brawl.win(e); return { fail: '沒人聽你的。' }; }
      if (k === 'split') { fight(e, ['deserter']); return null; }
    },
    // 假設：「不致死」沿用一般戰鬥（打輸照常結算）；沒有另寫倒地規則
    win(e, ctx) { DYN.addPulse(e.town, { O: 0.5 }); S().freeRumor[e.town] = -1; if (ctx) S().silver += 8; return '架勸住了。' + (ctx ? '鎮衙賞了 8 兩。' : '') + '老闆說今晚的傳聞算你的。'; },
    expire(e) { if (K.wrnd('ev-ev_brawl-' + e.town, today(), 0) < 0.5) DYN.addPulse(e.town, { O: -0.5 }); return 'none'; },
  };
  // ---- W1 颶風前搶修（天象：沒有連日天象時不觸發） ----
  DEF.wx_typhoon_prep = {
    tier: 's', src: 'wx', name: '颶風前搶修', where: { huiyao: 'hy_board', duyin: 'dy_board' },
    text: '烏雲壓得很低。委託板上貼了急單：找人加固屋頂和柵欄。',
    opts: (e) => [['fix', '加固', '粗鐵 ×2・3 小時・15 兩', K.countItem('ore_fe') < 2 || !!e.d.fixed]],
    choose(e, k) {
      if (K.countItem('ore_fe') < 2) return { fail: '要粗鐵 ×2。' };
      K.removeItem('ore_fe', 2); if (!pass(3, { fat: 10 })) return null; S().silver += 15; e.d.fixed = true; (X().x.typhoonFix = X().x.typhoonFix || {})[e.town] = e.d.strike;
      return '柵欄和屋頂釘牢了，得 15 兩。';
    },
    expire() { return 'done'; },
  };
  // ---- W2 寒流後凍傷 ----
  DEF.wx_frostbite = {
    tier: 'm', src: 'wx', name: '寒流後凍傷', where: { poxiao: 'px_medic' }, days: 3,
    text: '傷兵帳裡擠滿凍傷的人，渡陰關外的難民棚更糟。',
    opts: () => [['soup', '送驅寒湯 ×3', '輕善', K.countItem('soup_qh') < 3], ['coin', '捐 15 兩熱湯', '輕善', S().silver < 15]],
    choose(e, k) {
      if (k === 'soup') { if (K.countItem('soup_qh') < 3) return { fail: '驅寒湯不夠。' }; K.removeItem('soup_qh', 3); }
      else { if (S().silver < 15) return { fail: '銀兩不足。' }; S().silver -= 15; }
      DYN.law('give_potion', { seen: true }); const R = S().world.refugee || {}; R.camp = Math.max(0, (R.camp || 0) - 2); R.settledTotal = (R.settledTotal || 0) + 2;
      return '熱湯送到了，渡陰多安頓了兩個人。';
    },
    expire(e) { DYN.addPulse('duyin', { O: -1 }); if (K.wrnd('ev-wx_frostbite-t3', today(), 0) < 0.5) (X().x.medShort = X().x.medShort || {}).duyin = today() + 1; return 'neglect'; },
  };
  // ---- W3 紅霧潮戒嚴 ----
  DEF.wx_redfog_lockdown = {
    tier: 'm', src: 'wx', name: '紅霧潮戒嚴', where: { duyin: 'dy_tower', poxiao: 'px_drill' },
    text: '紅霧壓到關外。獸徑那一帶封了，破曉營在找人守夜。',
    opts: (e) => [['guard', '協防', '守夜 4 小時・破曉聲望 +2・12 兩', e.d.guard === today()]],
    choose(e) {
      if (!pass(4, { fat: 14, exposure: 'outdoor' })) return null; e.d.guard = today(); K.addRep('dawn', 2); S().silver += 12;
      return '你在營牆上守了半夜，紅霧沒有越過來。';
    },
    expire() { return 'done'; },
  };
  // ---- W4 颶風後斷路（斷的那條邊沿用 SPEC-WX 3.1 的 blockedEdge；這裡接清路的報酬與廢墟、倒木） ----
  DEF.wx_road_block = {
    tier: 's', src: 'wx', name: '颶風後斷路', where: {}, text: '颶風過後一條野徑被倒木堵死了。', opts: () => [], choose: () => null, expire: () => 'done',
  };
  // ---- F1 窯稅之爭 ----
  DEF.fac_kiln_tax = {
    tier: 'm', src: 'fac', name: '窯稅之爭', where: { huiyao: 'hy_board' }, days: 5,
    check(tid, d) { if (tid !== 'huiyao' || TM.dayOfSeason(tOfDay(d)) !== 1) return 0; return openEv('ev_levy', 'huiyao') ? 0.6 : 0.4; },
    text: '鎮衙說窯幫私開礦坑、瞞了稅；窯幫說鎮衙收得比礦出得還多。兩邊在鎮衙門口吵起來了。',
    opts: () => [['audit', '幫鎮衙查私礦', '赤石廢礦 2 小時・窯幫翻臉'], ['hide', '替窯幫瞞報', '輕惡・可能被查到'], ['mediate', '調停', '說服檢定']],
    choose(e, k) {
      if (k === 'audit') { if (!pass(2, { exposure: 'outdoor', fat: 6 })) return null; town('huiyao').T = r2(town('huiyao').T + 30); yaobangRep(-3); X().x.yaobangStop = today() + 4; return '你在赤石廢礦找到兩口私坑。鎮衙多收了 30 兩稅；窯幫的人不再跟你說話。'; }
      if (k === 'hide') { const caught = K.wrnd('ev-fac_kiln_tax-caught', today(), 0) < 0.3; DYN.law('evade_tax', { caught }); yaobangRep(2); return caught ? '帳對不上，被鎮衙查到了。' : '帳做得乾淨，鎮衙沒看出來。'; }
      if (k === 'mediate') { K.gainProf('shuo', 8, 25); if (K.rnd() < talkP()) { yaobangRep(1); return '兩邊各退一步：稅延到下一季再收。'; } return { fail: '兩邊都不聽，吵得更兇了。' }; }
    },
    expire(e) {
      if (K.wrnd('ev-fac_kiln_tax', today(), 0) < 0.5) { town('huiyao').T = r2(town('huiyao').T + 20); DYN.addPulse('huiyao', { P: -1 }); return 'forced'; }
      DYN.addPulse('huiyao', { O: -1 }); DYN.addMod({ k: 'campMult', block: 'yk', v: 1.5, until: today() + 9 }); return 'resist';
    },
  };
  // ---- F2 斷路幫與巡邏衝突 ----
  DEF.fac_patrol_clash = {
    tier: 'm', src: 'fac', name: '斷路幫與巡邏衝突', where: { huiyao: 'hy_board' }, days: 2,
    check(tid) {
      if (tid !== 'huiyao') return 0; const t = town('huiyao'), R = S().world.region;
      if ((t.Geff > t.Gnom || t.Lpat >= 1) && R.crew >= 3) return 0.15;
      const q = S().quests.find((x) => x.kind === 'raid' && x.status === 'open' && x.town === 'huiyao' && x.posted && today() - x.posted >= 3);
      return q ? 0.15 : 0;
    },
    text: '鎮衙的巡邏要去野徑岔口掃斷路幫，人手不夠，問你肯不肯一起去。',
    opts: () => [['help', '助巡邏', '入戰・劫匪 ×3'], ['tip', '通風報信', '輕惡・資助軍費 −25'], ['watch', '旁觀', '']],
    choose(e, k) {
      if (k === 'help') { fight(e, ['bandit', 'bandit', 'bandit']); return null; }
      if (k === 'tip') { DYN.addPulse('huiyao', { O: -1 }); const t = town('huiyao'); t.F = Math.max(0, r2(t.F - 25)); X().x.duanluRep = (X().x.duanluRep || 0) + 1; return '你把巡邏的路線賣給了斷路幫的眼線。'; }
      if (k === 'watch') return { keep: true, text: '你沒插手，讓他們自己打。' };
    },
    win(e) { DYN.addPulse('huiyao', { O: 1 }); return '巡邏把斷路幫打散了。'; },
    expire(e) { return patrolOutcome(today()); },
  };
  function patrolOutcome(d) {
    const t = town('huiyao'), p = 0.5 + 0.15 * ((t ? t.Geff : 1) - 1);
    if (K.wrnd('ev-fac_patrol_clash', d, 0) < p) { const R = S().world.region; R.crew = Math.max(0, R.crew - 1); DYN.addPulseB(-2); return 'patrolWin'; }
    DYN.addPulse('huiyao', { O: -1 });
    if (K.wrnd('ev-fac_patrol_clash-camp', d, 0) < 0.5) DYN.queue({ kind: 'camp', blocks: ['yj', 'gd'], why: 'clash' });
    if (K.wrnd('ev-fac_patrol_clash-ruin', d, 0) < Y.KINDS.ruin.from.clash) DYN.queue({ kind: 'ruin', blocks: ['yj', 'gd'], why: 'clash', town: 'huiyao' });
    return 'patrolLose';
  }
  // ---- F3 獸潮前軍械急單 ----
  DEF.fac_arms_rush = {
    tier: 's', src: 'fac', name: '獸潮前軍械急單', where: { huiyao: 'hy_smith', duyin: 'dy_smith' }, days: 2,
    check(tid, d) { const W = S().world; return !W.tide && W.next - 2 === d ? 0.5 : 0; },
    text: '山裡的獸群躁動不安。鐵鋪接了破曉的急單，兵器和粗鐵都高價收。',
    opts: () => [['iron', '交粗鐵 ×6', '收購價 ×1.4', K.countItem('ore_fe') < 6], ['arms', '交兵器 ×2', '行囊裡的兩件兵器・收購價 ×1.4', armsInPack().length < 2]],
    choose(e, k) {
      let sv = 0;
      if (k === 'iron') { if (K.countItem('ore_fe') < 6) return { fail: '粗鐵不夠。' }; K.removeItem('ore_fe', 6); sv = Math.round(D.PRICES[D.PLACES[e.town].price].ore_fe * 6 * 1.4); }
      else { const L = armsInPack(); if (L.length < 2) return { fail: '兵器不夠。' }; L.slice(0, 2).forEach((i) => { sv += Math.round(K.eqBase(S().pack[i].eq).val * 0.6 * 1.4); S().pack[i] = null; }); }
      S().silver += sv; (X().x.armsDef = X().x.armsDef || {})[e.town] = true; X().x.hongluRep = (X().x.hongluRep || 0) + 2;
      return '貨交了，得 ' + sv + ' 兩。這一次獸潮要是打到這裡，守軍會好過些。';
    },
    expire() { return 'done'; },
  };
  function armsInPack() { const out = []; S().pack.forEach((it, i) => { if (it && it.k === 'eq' && K.eqBase(it.eq).slot === 'main') out.push(i); }); return out; }
  // ---- F4 合獸門搶獵場（掛在獸巢） ----
  DEF.fac_beast_claim = {
    tier: 's', src: 'fac', name: '合獸門搶獵場', where: {}, days: 3, site: true,
    check(tid, d) {
      if (tid !== 'site') return 0;
      return DYN.sites().some((s) => s.kind === 'den' && s.state === 'active' && !s.source && (s.block === 'sj' || s.block === 'yj') && (TM.seasonOf(tOfDay(d)) === 2 || d - s.born >= 3)) ? 0.2 : 0;
    },
    start(e) { const s = DYN.sites().find((x) => x.kind === 'den' && x.state === 'active' && !x.source && (x.block === 'sj' || x.block === 'yj')); e.d.site = s && s.id; if (s) { e.town = s.town; DYN.markKnown(s, 1, 'fac'); } },
    text: '山獵盟的獵戶和合獸門的人在獸巢外對峙：一邊要清巢，一邊要活捉。',
    expire(e) {
      const s = DYN.find(e.d.site); if (s && s.state === 'active') { s.state = 'held'; s.owner = 'hes'; s.until = today() + Y.KINDS.den.heldDays - 1; K.gameEvent('dyn.gone', { id: s.id, why: 'held' }); }
      X().x.shanlieStop = today() + 4; return 'held';
    },
  };
  // ---- F5 拜裂教擾祭 ----
  DEF.fac_rite_disrupt = {
    tier: 'm', src: 'fac', name: '拜裂教擾祭', where: { huiyao: 'hy_shrine' },
    check(tid, d) {
      if (tid !== 'huiyao') return 0; const F = DYN.festState(d); if (!F.on || F.cancel) return 0;
      let p = 0.15; if (DYN.sites().some((s) => s.kind === 'relic' && DYN.live(s) && (s.block === 'sj' || s.block === 'fz'))) p += 0.15; if (F.season === 2) p += 0.1; return p;
    },
    start(e) { const F = DYN.festOf(today()); e.until = F.d15 + Y.KINDS.altar.after; e.d.gidx = F.gidx; },
    text: '夜裡有人在祭場外頭轉，香爐被人倒過一次。廟祝說是拜裂教的人。',
    opts: (e) => [['guard', '守壇', '夜裡 4 小時・五成遇上擾祭的人'], ['report', '報鴉衛或鎮衙', '鴉衛聲望 +1']],
    choose(e, k) {
      if (k === 'guard') { if (!pass(4, { fat: 12, exposure: 'outdoor' })) return null; if (K.rnd() < 0.5) { fight(e, ['bandit', 'bandit'], '拜裂教徒'); return null; } return DEF.fac_rite_disrupt.win(e); }
      if (k === 'report') { K.addRep('crow', 1); return '鴉衛的人來轉了一圈，擾祭的人散了。'; }
    },
    win() { DYN.law('alms', { seen: true }); X().x.shisi = (X().x.shisi || 0) + 2; return '祭場守住了。'; },
    expire(e) {
      if (K.wrnd('ev-fac_rite_disrupt', today(), 0) < 0.5) {
        const f = X().fest[e.d.gidx]; if (f) f.cancel = true; DYN.addPulse('huiyao', { O: -1 });
        if (K.wrnd('ev-fac_rite_disrupt-relic', today(), 0) < 0.5) DYN.queue({ kind: 'relic', blocks: ['sj', 'fz'], why: 'cult' });
        return 'disrupted';
      }
      return 'calm';
    },
  };
  function yaobangRep(n) { const R = window.SHL_ROUTE; if (R && R.rankOf && R.rankOf('yaobang') >= 0) R.gainRep('yaobang', n); else X().x.yaobangHook = (X().x.yaobangHook || 0) + n; } // 窯幫：沒入會時記在鉤子（空轉）
  function xuanhuRep(n) { const R = window.SHL_ROUTE; if (R && R.rankOf && D.ROUTES && D.ROUTES.xuanhu && R.rankOf('xuanhu') >= 0) R.gainRep('xuanhu', n); else X().x.xuanhuHook = (X().x.xuanhuHook || 0) + n; } // 懸壺社：上線前空轉
  // 行會差事的事件修正（SPEC-ROUTE 3.8）：窯幫差事停 5 日（F1）、山獵盟差事 −1（F4；行會還沒有，空轉）
  TM.mod('route.jobCount', (c) => (c && c.f === 'yaobang' && (X().x.yaobangStop || 0) >= (c.day || today()) ? 0 : 1));

  // ================= 進行中事件的共用流程 =================
  function evList() { return X().ev; }
  function openEv(key, tid) { return evList().find((e) => e.key === key && e.state === 'open' && (!tid || e.town === tid)) || null; }
  function startEv(key, tid, d, extra) {
    const Dd = DEF[key], x = X(), e = Object.assign({ id: 'e' + (++x.seq), key, src: Dd.src, town: tid, place: tid, bld: (Dd.where || {})[tid] || null, born: d, until: d + (Dd.days || 1) - 1, state: 'open', d: {} }, extra || {});
    if (Dd.start) Dd.start(e);
    x.ev.push(e); x.evCd[key + '@' + tid] = d + (Dd.tier === 'm' ? C.mCd : C.cd); // 冷卻記在觸發的地點（F4 是「獸巢」這個地點）
    evStart(key, e.town);
    if (DYN.inTownNow() && S().loc === e.town && Dd.text) K.log('【' + Dd.name + '】' + Dd.text);
    return e;
  }
  function endEv(e, result) {
    e.state = 'done'; X().ev = evList().filter((y) => y !== e);
    if (e.src === 'fac') X().lastFac = today();
    evEnd(e.key, result);
  }
  function busy() { return evList().filter((e) => e.state === 'open' && (e.src === 'town' || e.src === 'fac')); }
  function cdOk(key, tid, d) { return (X().evCd[key + '@' + tid] || 0) <= d; }
  function canTown(key, tid, d, mDone) {
    const Dd = DEF[key], b = (Dd.where || {})[tid]; if (!b && Dd.src === 'town') return false;
    if (!cdOk(key, tid, d) || openEv(key, tid)) return false;
    const B = busy(); if (B.length >= C.totalMax) return false;
    if (Dd.tier === 'm') { const M = B.filter((e) => DEF[e.key].tier === 'm'); if (mDone || M.length >= C.mMax || M.some((e) => e.town === tid) || bigIn(tid)) return false; }
    if (Dd.src === 'town') { if (B.filter((e) => e.src === 'town' && e.town === tid).length >= C.perTown) return false; if (B.some((e) => e.bld === b)) return false; }
    if (Dd.src === 'fac') { if (B.some((e) => e.src === 'fac') || d - X().lastFac < C.facGap) return false; }
    return true;
  }
  // 每日：到期結局 → 強制觸發 → 每鎮擲一次 → 勢力擲一次 → 天象
  function evTick(d) {
    // ① 到期：無人介入的結局
    evList().slice().forEach((e) => { if (e.state === 'open' && e.until < d) endEv(e, (DEF[e.key].expire ? DEF[e.key].expire(e) : null) || 'expire'); });
    // ② 城內：每鎮每日最多 1 件；強制（p = 1）的先，其餘合計封頂 0.30，擲一次再依累加區間選
    let mDone = false; // 中事件：灰窯原每日 ≤ 1 件
    const go = (k, tid) => { startEv(k, tid, d); if (DEF[k].tier === 'm') mDone = true; };
    TOWNS.forEach((tid) => {
      const keys = Object.keys(DEF).filter((k) => DEF[k].src === 'town');
      const f = keys.find((k) => DEF[k].forced && DEF[k].forced(tid, d) && canTown(k, tid, d, mDone));
      if (f) { go(f, tid); return; }
      const cand = keys.map((k) => [k, DEF[k].check && canTown(k, tid, d, mDone) ? DEF[k].check(tid, d) * (DEF[k].tier === 's' && bigIn(tid) ? C.bigSmall : 1) : 0]).filter((x) => x[1] > 0);
      const mSum = cand.reduce((a, x) => a + (DEF[x[0]].tier === 'm' ? x[1] : 0), 0);
      if (mSum > C.mDayCap) cand.forEach((x) => { if (DEF[x[0]].tier === 'm') x[1] *= C.mDayCap / mSum; });
      let sum = cand.reduce((a, x) => a + x[1], 0); if (!sum) return;
      const sc = sum > C.townDayCap ? C.townDayCap / sum : 1; sum = Math.min(sum, C.townDayCap);
      const u = K.wrnd('ev-pick-' + tid, d, 0); if (u >= sum) return;
      let acc = 0; for (const [k, p] of cand) { acc += p * sc; if (u < acc) { go(k, tid); return; } }
    });
    // ③ 勢力：灰窯原同時 1 件、結束後 3 日內不生
    const fk = Object.keys(DEF).filter((k) => DEF[k].src === 'fac');
    const fc = []; fk.forEach((k) => { ['huiyao', 'site'].forEach((tid) => { const p = DEF[k].check(tid, d) * (DEF[k].tier === 's' && bigIn(tid) ? C.bigSmall : 1); if (p > 0 && canTown(k, tid, d, mDone)) fc.push([k, tid, p]); }); });
    if (fc.length) {
      const sum = Math.min(1, fc.reduce((a, x) => a + x[2], 0)), sc = sum / fc.reduce((a, x) => a + x[2], 0), u = K.wrnd('ev-fac', d, 0);
      if (u < sum) { let acc = 0; for (const [k, tid, p] of fc) { acc += p * sc; if (u < acc) { startEv(k, tid, d); break; } } }
    }
    // F3 另外按獸潮預警日（不擲在上面的累加裡就看不到它的 0.5）：已在 check 裡；F2「剿匪單貼出 3 日沒人接」要記貼單日
    S().quests.forEach((q) => { if (q.kind === 'raid' && !q.posted) q.posted = d; });
    // ④ 天象（10.6）：照連日天象的日程；沒有連日天象時一律不觸發；不受總數限制
    wxTick(d);
  }
  DYN.tickHooks.post.push(evTick);
  // 受創日（獸潮）：T1、T3 的觸發條件
  DYN.tideHooks.push((kind, d, tid) => { if (kind === 'hurt') (X().x.hurtDay = X().x.hurtDay || {})[tid] = d; });
  // 偏移（持續效果）：T4 期間 taxMult ×1.2、ΔP* −1
  DYN.offHooks.push((d, add) => { evList().forEach((e) => { if (e.state === 'open' && e.key === 'ev_levy') add({ town: e.town, P: -1, tax: 1.2 }); }); });
  // 少上架（T2 沒追回：該店少上架 1 列 2 日）
  DYN.EV.shelfFns.push(() => { const d = today(); X().mods.forEach((m) => { if (m.k === 'shelf' && m.until >= d && S().shops[m.bid] && S().shops[m.bid].length > 1) S().shops[m.bid].pop(); }); });
  // 收購加價（W3：破曉軍需帳收血苔、傷藥 ×1.3）
  EV.sellMult = (bid, k) => (bid === 'px_quarter' && (k === 'blood_moss' || k === 'pot_hp') && openEv('wx_redfog_lockdown') ? 1.3 : 1);
  // F3：獸潮打到交過貨的鎮，自衛擊退 +0.15（一次有效）
  EV.defBonus = (tid) => { const a = X().x.armsDef; if (!a || !a[tid]) return 0; a[tid] = false; return 0.15; };

  // ================= 天象連動（10.6；接 SPEC-WX：wx.phase 事件＋日結時照日程補判，兩條路都冪等） =================
  function wxAt(d) { try { return TM.wxEventAt(tOfDay(d) + 720); } catch (e) { return null; } }
  function wxOnce(key, ev, fn) { const k = key + ':' + ev.strikeStart; const x = X(); x.x.wxDone = x.x.wxDone || {}; if (x.x.wxDone[k]) return; x.x.wxDone[k] = true; fn(); }
  function wxTick(d) {
    const ev = wxAt(d); if (!ev) return;
    if (ev.kind === 'typhoon' && ev.phase === 'omen') wxOnce('wx_typhoon_prep', ev, () => TOWNS.forEach((tid) => startEv('wx_typhoon_prep', tid, d, { until: ev.strikeStart, d: { strike: ev.strikeStart } })));
    if (ev.kind === 'typhoon' && ev.phase === 'strike' && ev.day === 1) wxOnce('typhoon_hit', ev, () => TOWNS.forEach((tid) => { const f = (X().x.typhoonFix || {})[tid] === ev.strikeStart; if (f) DYN.addPulse(tid, { P: 1, O: 0.5 }); })); // 加固過的鎮：衝擊減半（見回報）
    if (ev.kind === 'cold' && ev.phase === 'after' && ev.day === 1) wxOnce('wx_frostbite', ev, () => startEv('wx_frostbite', 'poxiao', d));
    if (ev.kind === 'redmist' && ev.phase === 'strike') wxOnce('wx_redfog_lockdown', ev, () => { startEv('wx_redfog_lockdown', 'duyin', d, { until: ev.strikeEnd }); });
    if (ev.kind === 'typhoon' && ev.phase === 'after' && ev.day === 1) wxOnce('wx_road_block', ev, () => {
      startEv('wx_road_block', 'huiyao', d, { until: d + 1 });
      // 颱風過後：災後廢墟 0.6（區塊依官道帶 1、窯礦坡 1、腐沼 0.5 抽）
      if (K.wrnd('dyn-ruin-typhoon', d, 0) < Y.KINDS.ruin.from.typhoon) { const w = Y.KINDS.ruin.typhoonW, ks = Object.keys(w), tot = ks.reduce((a, k) => a + w[k], 0); let u = K.wrnd('dyn-ruin-typhoon', d, 1) * tot, b = ks[0]; for (const k of ks) { u -= w[k]; if (u < 0) { b = k; break; } } DYN.queue({ kind: 'ruin', block: b, why: 'typhoon' }); }
    });
  }
  TM.on('wx.phase', (e) => { if (!DYN.on || !S() || !S().dyn) return; if (e && e.to && e.to !== 'end') wxTick(today()); });
  // W3：紅霧潮期間獸徑裂口的邊（獸徑、撿骨師營地、裂口）只開給破曉聲望 ≥ 10
  const inSJ = (n) => Y.NODE_BLOCK[n] === 'sj'; // DEV-NODE：依分區（原本的 kugu、shigu、liekou＋地點模板開的獸徑裂口新地點）
  EV.edgeRule = (t) => {
    const s = S(); if (!s || !s.dyn || !s.dyn.ev.some((e) => e.key === 'wx_redfog_lockdown' && e.state === 'open')) return null;
    if (K.repOf('dawn') >= 10) return null;
    return (e) => !(inSJ(e.a) || inSJ(e.b));
  };
  // W4：清路（SPEC-WX 的清路動作）→ 所屬鎮財庫付 15 兩、pulse O +0.5
  EV.roadCleared = (b) => { const tid = DYN.nearTown(b.a); const t = town(tid); if (t) t.T = r2(Math.max(0, t.T - 15)); S().silver += 15; DYN.addPulse(tid, { O: 0.5 }); K.log(nm(tid) + '的財庫為清路付了 15 兩。', 'good'); const e = openEv('wx_road_block'); if (e) endEv(e, 'cleared'); };

  // ================= 面板：建築的「動靜」與獸巢現場 =================
  function optsFor(e) { const Dd = DEF[e.key]; return Dd.opts ? Dd.opts(e) : []; }
  DYN.bldActs.push((bid) => {
    const st = S(), out = [];
    evList().forEach((e) => {
      if (e.state !== 'open' || e.bld !== bid || D.BUILDINGS[bid].place !== st.loc) return;
      const Dd = DEF[e.key], usable = !Dd.usable || Dd.usable();
      optsFor(e).forEach(([k, label, note, off]) => out.push({ k: e.id + ':' + k, label: '〔' + Dd.name + '〕' + label, note: usable ? note : '17:00 以後', off: !!off || !usable, run: () => runOpt(e, k) }));
    });
    return out;
  });
  DYN.bldTexts.unshift((bid) => { const e = evList().find((x) => x.state === 'open' && x.bld === bid && D.BUILDINGS[bid].place === S().loc); return e ? '【' + DEF[e.key].name + '】' + DEF[e.key].text : ''; });
  function runOpt(e, k) {
    const st = S(), Dd = DEF[e.key];
    const r = Dd.choose(e, k);
    if (st.dead) return '';
    if (r === null) return null; // 去打仗了（或時間裡出事）
    if (typeof r === 'object') { if (r.fail) return r.fail; if (r.keep) return r.text; }
    endEv(e, 'player');
    return typeof r === 'string' ? r : r.text;
  }
  // 打仗：結果在 win（或輸了就算了）
  function fight(e, foes, label) {
    const st = S(); st.event = null;
    K.startCombat(foes, { type: 'event', node: st.loc, dyn: true, ev: e.key, evId: e.id, town: !!D.PLACES[st.loc], label: label || DEF[e.key].name, then: null });
  }
  Object.keys(DEF).forEach((key) => {
    EV.TOWNEV[key] = {
      win(_, ctx) {
        const e = evList().find((x) => x.id === ctx.evId); const Dd = DEF[key];
        const t = e && Dd.win ? Dd.win(e, ctx) : '打贏了。';
        if (e) endEv(e, 'win');
        const st = S(); st.event = { id: 'dyn', h: 'bld', bid: st.townTab || (e && e.bld), town: e && e.town, dest: st.loc, result: t, dyn: { title: Dd.name, text: Dd.text || '', opts: [] } };
        K.log(t, 'good');
      },
    };
  });
  // 打完回城（DYN.EV.combatEnd 的城內分支沒有 S.event 時直接回街上）
  // F4 掛在獸巢現場：在 dynsite 的行動列多兩個選項（UI 走 DYN.acts）
  const baseActs = DYN.acts;
  DYN.siteEvActs = (s) => {
    const e = evList().find((x) => x.key === 'fac_beast_claim' && x.state === 'open' && x.d.site === s.id); if (!e) return [];
    return [{ k: 'f4hunt', label: '助山獵盟', note: '入戰・縫過的獸 ×2' }, { k: 'f4catch', label: '助合獸門活捉', note: '中惡・獸巢歸合獸門' }];
  };
  DYN.siteEvAct = (s, k) => {
    const e = evList().find((x) => x.key === 'fac_beast_claim' && x.state === 'open' && x.d.site === s.id); if (!e) return false;
    if (k === 'f4hunt') { K.startCombat(['redboar', 'redboar'], { type: 'dynsite', dyn: true, site: s.id, node: s.near, act: 'den', label: '縫過的獸' }); X().x.shanlieRep = (X().x.shanlieRep || 0) + 2; endEv(e, 'hunt'); return true; } // Q9 甲：借赤鬃異豬的數值
    if (k === 'f4catch') { s.state = 'held'; s.owner = 'hes'; s.until = today() + Y.KINDS.den.heldDays - 1; X().x.hesRep = (X().x.hesRep || 0) + 1; endEv(e, 'catch'); K.log('你幫合獸門把巢裡的東西套住了。獵場歸了合獸門。', 'bad'); return true; } // 中惡：善惡表沒有對應事件 ID，等 SPEC-FAC 4.1c 登錄（見回報）
    return false;
  };
  void baseActs;

  // 街上的告示：這個鎮進行中的事件（10.1 告知）
  DYN.townEvents = (tid) => evList().filter((e) => e.state === 'open' && (e.town === tid || (e.src === 'wx' && D.BUILDINGS[e.bld] && D.BUILDINGS[e.bld].place === tid))).map((e) => ({ key: e.key, name: DEF[e.key].name, bld: e.bld ? D.BUILDINGS[e.bld].name : '', src: e.src }));
  DYN.EVDEF = DEF; DYN.EVC = C; DYN.evTick = evTick; DYN.startEv = startEv; DYN.patrolOutcome = patrolOutcome;
})();
