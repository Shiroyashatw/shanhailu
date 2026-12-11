'use strict';
/* V2-UA 北山的節與活動（第 35 批 UA）：
 *   大閱（鎮北城南門外，秋第 20 日 07–18 時）：玄武兵列陣、插大旗、擂閱兵鼓，城裡半數的人出城看；配給所多發一塊軍糧磚；宵禁延到 23 時；
 *     找點將的校尉下場演武（連打三場，用 evt_fest.js 的白灰圈 tnFightStart，三場全勝將軍賞牆弩或玄武軍衣＋玄武聲望）；舉石鎖（小遊戲，一天一次）；閱兵餅攤。
 *   長夜火（冬第 15 日 18:00 到天亮）：單狐・邊春村南邊空地一堆大火；寒淵・蔓聯村南邊的冰燈陣，各過各的。
 *     單狐：守火（添柴；暴風雪夜用身子和毛氈擋風），三個老人各講一段（三條見聞），守火人給一碗熱湯；守到天亮、火沒滅過 → 「長夜不寒」。
 *     寒淵：冰燈陣，嵌一塊鯨脂點上你自己的一盞；三個冰部老人各講一段；守到天亮、燈點過 → 「長夜不寒」。
 *     「長夜不寒」：今年冬天在北山的野外禦寒 +1（兩處一樣，不疊）。
 *   冰釣會（單狐・冰部漁場，每季第 5 日，06–14 時佈場）：09 時前找秤手報名、選替冰部或替玄武；09–11 時（一個時辰）只算你那個冰洞釣起的，
 *     秤最重的一尾；冰部的漁人、玄武的伙夫、邊春村的漁戶、貨郎也各佔一洞；11 時唱名，前三名有獎，第一名的獎每季不同；替的那一邊聲望加。
 * 節照 fest_local.js 的 FLX 登記（日曆提示、歲時頁、擺設、節裡才來的人、節攤）；這三張圖沒有鎮，換日的那一句自己說（dawn 包一層）。
 * 存檔 S.bsx.fest = { dy: { y, r 贏了幾場, lost, fight, prize, lift 舉過的日 }, ln: { 'danhu'|'hanyuan': { y, fire, out, wind, h: {小時: 1}, story: {}, bowl, lamp, done } } }、
 *   S.bsx.ice = { d 那一天, side, best, sign, aw 唱過名, ranks }、S.bsx.buff.ln = 年。測試鉤 BSX_FORCE.blizzard（true 暴風雪）、BSX_FORCE.iceW（下一尾的斤兩，兩）。 */

/* ---------- 東西 ---------- */
Object.assign(ITEMS, {
  bsx_bing: { n: '閱兵餅', t: 'food', v: 2, w: 0, ic: 'bsx_bing', sat: 30, desc: '大閱那天南門外賣的硬麵餅，壓著一個「玄」字。兵吃的那種，耐放。' },
  bsx_tang: { n: '熱湯', t: 'food', v: 1, w: 1, ic: 'bsx_tang', sat: 12, cold: -12, desc: '一碗冒白氣的羊骨湯。北山的長夜，有人守著火給過路的人舀一碗。喝下去兩個時辰禦寒 +2。' }
});
{ const ui0 = useItem; useItem = function (idx) { const it = P.inv[idx]; if (it && it.id === 'bsx_tang') P.bsxTang = S.t + 120; return ui0(idx); }; }
// 長夜不寒：今年冬天、北山、野外 +1；熱湯 +2
const bsxLnBuff = () => !!S && bsxS().buff.ln === flYear(S.t) && SHL_TIME.seasonOf(S.t) === 3;
{ const wp0 = warmPts; warmPts = function () {
  let w = wp0(); if (!S || !P) return w;
  if (P.bsxTang > S.t) w += 2;
  if (bsxLnBuff() && MAPS[mapId()] && MAPS[mapId()].region === 'beishan' && outdoors() && exposure() === 'outdoor') w += 1;
  return w;
}; }
Object.assign(SHL_LORE.CODEX, {
  c_bsx_ln0: { cat: '地理', title: '長夜火・牆是怎麼來的', text: '邊春村的老人說：冰牆起初只是一道雪堆。頭一個冬天，守在這裡的人每夜往雪堆上潑水，潑一層凍一層，到開春就高過人頭了。後來的人接著潑，潑了幾百年。' },
  c_bsx_ln1: { cat: '人物', title: '長夜火・沒回來的那隊兵', text: '有一年長夜，一隊玄武兵出牆追獸，火堆邊給他們留了位子。天亮了位子還空著。從那年起，長夜火邊總有一截木頭沒人坐。' },
  c_bsx_ln2: { cat: '異象', title: '長夜火・火為什麼不能滅', text: '「長夜裡火一滅，牆外的東西就知道這裡沒人醒著。」老婆婆說得很平常，像是在說明天要下雪。' },
  c_bsx_ln3: { cat: '勢力', title: '冰燈陣・一人一盞', text: '冰部的長夜不點大火，點冰燈。一人一盞，排成一圈。誰的燈先滅，那一年就要多小心。誰的燈亮到天明，冰下的祖先就看得見他。' },
  c_bsx_ln4: { cat: '人物', title: '冰燈陣・大母的第一盞', text: '老人說，大母還小的時候，長夜裡迷在冰原上。她把最後一塊鯨脂點在冰塊裡，冰塊亮了一整夜，營帳的人循著光找到她。從那以後，冰部的燈都是冰做的。' },
  c_bsx_ln5: { cat: '異象', title: '冰燈陣・淵裡的回聲', text: '「長夜這一晚，寒淵裡會有人應你的話。」老頭把手攏在燈上，「別回答。淵裡沒有我們的人。」' }
});

/* ---------- 擺設：不是節的那幾樣（冰釣會、之後的事件）寫回地圖；換圖、節過了還原 ---------- */
// key → { m 圖, sig, ks: [[k, 物件, 原物件, 原樣子]] }
const BSX_DK = {};
const BSX_OVER = new Set([0, O.BUSH, O.FLOWER, O.ROCK].filter(o => o !== undefined));
function bsxDeco(key, list) {
  const cur = BSX_DK[key], sig = list ? mapId() + ':' + JSON.stringify(list) : '';
  if (cur && cur.m !== mapId()) delete BSX_DK[key];
  else if (cur) {
    if (cur.sig === sig && cur.ks.every(([k, o]) => OB[k] === o) && cur.full) return;
    for (const [k, o, p, pv] of cur.ks) if (OB[k] === o) { OB[k] = p; if (pv === undefined) delete OVAR[k]; else OVAR[k] = pv; }
    for (let i = LIGHTS.length - 1; i >= 0; i--) if (LIGHTS[i].bsx === key) LIGHTS.splice(i, 1);
    delete BSX_DK[key];
  }
  if (!list) return;
  const ks = [], free = (x, y) => { const k = K(x, y); return inb(x, y) && BSX_OVER.has(OB[k]) && !NODE_AT[k] && !entAt(x, y) && !(P.x === x && P.y === y); };
  for (const [x0, y0, o, v] of list) {
    const at = [[x0, y0], [x0, y0 + 1], [x0 - 1, y0], [x0 + 1, y0], [x0, y0 - 1]].find(([x, y]) => free(x, y)); if (!at) continue;
    const k = K(at[0], at[1]); ks.push([k, o, OB[k], OVAR[k]]); OB[k] = o; OVAR[k] = v || 0;
    if (ODEF[o].l) LIGHTS.push({ x: at[0], y: at[1], r: ODEF[o].l, o, bsx: key });
  }
  BSX_DK[key] = { m: mapId(), sig, ks, full: ks.length === list.length };
}
const bsxDecoAt = (key, o) => { const d = BSX_DK[key]; const r = d && d.ks.find(z => z[1] === o && OB[z[0]] === o); return r ? [r[0] % MW, (r[0] / MW) | 0] : null; };
// 節外的人：DEF 定義一次，要的時候放上、不要的時候收掉
const BSX_NPC = {};
function bsxNpcDef(id, n, role, job, temper, pos, look, lines) {
  BSX_NPC[id] = 1; DEF[id] = { id, n, role, job, temper, lvl: job === 'soldier' ? 8 : 3, per: 4, look: flL(look), pos, sched: [[0, pos[0], pos[1], 0]], lines, bsxN: 1, brave: job === 'soldier' ? 1 : 0 };
  AFF_GIFT[id] = GIFT_JOB[job] || GIFT_JOB.drifter;
}
function bsxNpcWant(id, want) {
  const e = S.ents.find(x => x.def === id);
  if (want && !e) { const m = mkNpc(DEF[id]); placeNear(m, DEF[id].pos[0], DEF[id].pos[1]); S.ents.push(m); return m; }
  if (e && !want && !(PANEL && PANEL.e === e) && !(HEAD && HEAD.e === e)) S.ents.splice(S.ents.indexOf(e), 1);
  return e;
}
// 節外的人別被鎮民的作息拉走
{ const A0 = anchorOf; anchorOf = function (d, h) { if (d.bsxN) return [0, d.pos[0], d.pos[1], 0]; return A0(d, h); }; }

/* ---------- 三個節：登記 ---------- */
Object.assign(FLX, {
  bsx_dayue: { n: '大閱', where: '鎮北城南門外', map: 'zhenbei', at: [2, 20], days: 1, hours: [420, 1080], crowd: [64, 61, 3, 480, 1020], who: (d) => /^zb_/.test(d.id) && d.id !== 'zb_general' && strH(d.id) % 2 === 0,
    deco: [[66, 59, O.BSX_DRUM], [61, 59, O.BSX_FLAG], [77, 59, O.BSX_FLAG], [61, 66, O.BSX_FLAG], [77, 66, O.BSX_FLAG],
      [63, 65, O.BSX_RANK, 0], [65, 65, O.BSX_RANK, 1], [67, 65, O.BSX_RANK, 0], [73, 65, O.BSX_RANK, 1], [75, 65, O.BSX_RANK, 0], [77, 63, O.BSX_RANK, 1],
      [74, 60, O.BSX_STONE], [60, 62, O.FL_STALL, 10]] },
  bsx_lnf: { n: '長夜火', where: '單狐・邊春村', map: 'danhu', at: [3, 15], days: 1, night: 1, hours: [1080, 360],
    deco: [[101, 69, O.BSX_FIRE, 0], [99, 69, O.BSX_LOG, 0], [103, 69, O.BSX_LOG, 1], [101, 71, O.BSX_LOG, 0], [101, 67, O.BSX_LOG, 1], [104, 72, O.FL_STALL, 11]] },
  bsx_lnl: { n: '長夜火・冰燈陣', where: '寒淵・蔓聯村', map: 'hanyuan', at: [3, 15], days: 1, night: 1, hours: [1080, 360],
    deco: [[34, 66, O.BSX_LAMPS, 0], [27, 66, O.BSX_LAMPS, 0], [41, 66, O.BSX_LAMPS, 0], [31, 65, O.BSX_LOG, 0], [37, 65, O.BSX_LOG, 1], [24, 64, O.FL_STALL, 12]] }
});
for (const id of ['bsx_dayue', 'bsx_lnf', 'bsx_lnl']) { FL_IDS.push(id); flExtra(id); }
FL_LIT.set(O.BSX_FIRE, 5); FL_LIT.set(O.BSX_LAMPS, 3.4);   // 節的擺設寫回地圖時一起掛上光
UD_AT.bsx_dayue = '鎮北城南門外'; UD_AT.bsx_lnf = '單狐・邊春村'; UD_AT.bsx_lnl = '寒淵・蔓聯村';
Object.assign(UD_DO, {
  bsx_dayue: '看玄武兵列陣（見聞）；找點將的校尉下場演武三場，全勝將軍有賞；舉石鎖；配給所多發一塊糧；宵禁延到 23 時。',
  bsx_lnf: '守火到天亮（添柴、暴風雪夜擋風）；聽三個老人講古；一碗熱湯；守到天亮得「長夜不寒」。',
  bsx_lnl: '嵌一塊鯨脂點上你自己的冰燈；聽冰部老人講古；守到天亮得「長夜不寒」。'
});
Object.assign(FL_STR.today, {
  bsx_dayue: '今天大閱：玄武兵在南門外列陣，閱兵鼓從天亮擂到天黑。配給所多發一塊糧，宵禁延到亥時。',
  bsx_lnf: '今晚是長夜。邊春村南邊堆起了柴，天一黑就點火，要守到天亮。',
  bsx_lnl: '今晚是長夜。蔓聯村南邊的雪地上擺了一圈冰燈，天黑就點。'
});
Object.assign(FL_STR.eve, { bsx_dayue: '明天大閱，南門外在立旗杆。', bsx_lnf: '明晚長夜，村裡的人在劈柴。', bsx_lnl: '明晚長夜，冰部的人在鑿冰燈。' });
Object.assign(FL_STR.talk, {
  bsx_dayue: ['看見沒，那排兵站了兩個時辰沒動過。', '將軍今天親自下台看演武。', '舉得起石鎖的，玄武軍記你一筆。'],
  bsx_lnf: ['長夜的火不能滅，滅了牆外的東西就知道沒人醒著。', '那截木頭別坐，是留給沒回來的人的。', '湯管夠，守火的人先喝。'],
  bsx_lnl: ['點一盞自己的燈吧，祖先看得見。', '燈別讓風吹倒了。', '淵裡有聲音別應。']
});
// 節攤（樣子 10–12；冰釣會的攤是 13）
FL_GOODS[10] = [['bsx_bing', 8, 2]]; FL_GOODS[11] = [['bsx_tang', 10, 1]]; FL_GOODS[12] = [['bsx_tang', 6, 1], ['hyn_fat', 3, 8]].filter(g => ITEMS[g[0]]); FL_GOODS[13] = [['bsx_tang', 8, 1], ['worm', 6, 1]].filter(g => ITEMS[g[0]]);
Object.assign(FL_STALL_FOR, { 10: 'bsx_dayue', 11: 'bsx_lnf', 12: 'bsx_lnl', 13: 'bsx_ice' });
Object.assign(FL_STALL_N, { 10: '閱兵餅攤', 11: '熱湯鍋', 12: '冰部的湯鍋', 13: '冰釣會的湯攤' });
Object.assign(FL_STALL_T, { 10: '軍需處的伙夫推出一車硬餅，一年就今天在城外賣。', 11: '一口大鍋架在火邊，羊骨熬了一整天。', 12: '冰部的女人守著一鍋魚湯，也換鯨脂給要點燈的外人。', 13: '漁場邊一口湯鍋，給看熱鬧的人暖手。' });
// 冰釣會不是節（FLX 沒有它）：那個攤自己開
{ const U0 = ODEF[O.FL_STALL].use; ODEF[O.FL_STALL].use = function (x, y, k) { if ((OVAR[k] | 0) === 13) return bsxIceOn() ? flStallBuy(13) : UI.info('節攤', '攤子收了。'); return U0.call(this, x, y, k); }; }

/* ---------- 節裡才來的人 ---------- */
Object.assign(FL_NPC, {
  bsx_dyoff: ['bsx_dayue', '點將的校尉', '大閱・演武', 'soldier', 'alert', [69, 59], flL({ head: 'helmet', hair: '#222', skin: 2, body: 'armor', cloth: '#2a2a32', trim: '#6a7a8a' }), ['「要下場的，報名！三場，全勝的將軍親自賞。」', '「出了白灰圈算輸。」']],
  bsx_dydrum: ['bsx_dayue', '擂鼓的兵', '大閱', 'soldier', 'quiet', [67, 59], flL({ head: 'band', hair: '#222', skin: 3, body: 'armor', cloth: '#3a2a2a' }), ['「（咚——咚——咚）」']],
  bsx_ln0: ['bsx_lnf', '守火人', '長夜・守火', 'hunter', 'mild', [100, 70], flL({ head: 'furcap', hat: '#6a5a4a', skin: 2, body: 'robe', cloth: '#5a4a3a', trim: '#8a7a5a' }), ['「火別讓它小下去。」', '「湯在鍋裡，自己舀。」']],
  bsx_ln1: ['bsx_lnf', '邊春村的老人', '長夜・講古', 'hunter', 'quiet', [99, 68], flL({ head: 'hood', hair: '#c8c2b8', skin: 2, body: 'robe', cloth: '#4a4a52', trim: '#7a7a82', beardStyle: 'full' }), ['「坐近點，說個牆的事給你聽。」']],
  bsx_ln2: ['bsx_lnf', '玄武的老兵', '長夜・講古', 'soldier', 'quiet', [103, 68], flL({ head: 'furcap', hat: '#3a3a40', hair: '#aaa', skin: 3, body: 'robe', cloth: '#2a2a32', trim: '#5a5a62', scar: 1 }), ['「那截木頭，別坐。」']],
  bsx_ln3: ['bsx_lnf', '老婆婆', '長夜・講古', 'herb', 'mild', [102, 71], flL({ head: 'bun', hair: '#d8d4cc', skin: 1, body: 'robe', cloth: '#6a4a4a', trim: '#a88a7a' }), ['「火要旺，長夜才過得去。」']],
  bsx_ll1: ['bsx_lnl', '冰部的老人', '長夜・講古', 'hunter', 'quiet', [32, 67], flL({ head: 'furcap', hat: '#d8d0c0', hair: '#c8c2b8', skin: 2, body: 'furcoat', cloth: '#8a7a6a', beardStyle: 'full' }), ['「一人一盞。你的呢？」']],
  bsx_ll2: ['bsx_lnl', '冰部的老婦人', '長夜・講古', 'herb', 'mild', [36, 67], flL({ head: 'braid', hair: '#c8c2b8', skin: 2, body: 'furcoat', cloth: '#7a6a5a', fem: 1 }), ['「大母的第一盞燈，就是在這種夜裡點的。」']],
  bsx_ll3: ['bsx_lnl', '冰部的老漁人', '長夜・講古', 'hunter', 'quiet', [38, 64], flL({ head: 'hood', hair: '#8a847a', skin: 3, body: 'furcoat', cloth: '#5a5a4a' }), ['「淵裡有聲音。別應。」']]
});
for (const id of Object.keys(FL_NPC)) if (!DEF[id]) flDefNpc(id);

/* ---------- 換日的一句：這三張圖沒有鎮，game.js 的 dawn 不叫 festDawn ---------- */
{ const D0 = dawn; dawn = function () {
  D0(); if (!S || P._away || townHere()) return;
  for (const id of ['bsx_dayue', 'bsx_lnf', 'bsx_lnl']) { const F = FLX[id]; if (F.map !== mapId()) continue;
    const d0 = flDoy(S.t) - flStart(F); if (d0 === 0) log(FL_STR.today[id], 'good'); else if (d0 === -1) log(FL_STR.eve[id], 'sys'); }
  if (mapId() === 'danhu') { const d = flDoy(S.t) % SHL_DATA.TIME.SEASON_DAYS; if (d === BSX_ICE.day) log('今天冰部漁場辦冰釣會：九點前找秤手報名，替冰部或替玄武，比一個時辰誰的魚最重。', 'good'); else if (d === BSX_ICE.day - 1) log('明天冰部漁場辦冰釣會。', 'sys'); }
}; }

/* ========== 大閱 ========== */
const BSX_DY = { ring: [70, 62], foeAt: [72, 62], purse: [8, 12, 20], rep: [1, 1, 2], prizeRep: 4, liftRep: 1, liftPay: 6,
  foes: [
    { n: '玄武兵・石三', s: 3, how: '盾牌壓著打', look: { head: 'helmet', hair: '#222', skin: 2, body: 'armor', cloth: '#2a2a32', pants: '#1a1a20', hand: 'shield' } },
    { n: '玄武什長・韓角', s: 5, how: '槍長，別讓他拉開', look: { head: 'helmet', hair: '#222', skin: 3, body: 'armor', cloth: '#2a2a32', pants: '#1a1a20', hand: 'spear', scar: 1 } },
    { n: '牆頭校尉・霍北', s: 7, how: '刀快，守得也死', look: { head: 'helmet', hair: '#1a1a1a', skin: 1, body: 'armor', cloth: '#1e1e26', trim: '#8a9aaa', pants: '#1a1a20', hand: 'saber', beardStyle: 'full' } }
  ] };
function bsxDyS() { const f = bsxS().fest, y = flYear(S.t); if (!f.dy || f.dy.y !== y) f.dy = { y, r: 0, lost: 0, fight: 0, prize: 0, lift: -1 }; return f.dy; }
function bsxDyWhy() {
  const s = bsxDyS();
  if (!flOn('bsx_dayue')) return '大閱的時辰過了';
  if (s.lost) return '你今天輸過了';
  if (s.r >= 3) return '三場都贏了';
  if (tnFight()) return '場上正打著';
  return '';
}
function bsxDyGo() {
  const why = bsxDyWhy(); if (why) return `「${why}。」`;
  const s = bsxDyS(), F = BSX_DY.foes[s.r]; s.fight = 1;
  tnFightStart('chal', F.s, F.n, F.look, BSX_DY.ring, BSX_DY.foeAt);
  log(`閱兵鼓一停，校尉喊：「第 ${s.r + 1} 場——${F.n}！」進白灰圈就開打；生命到兩成判輸，出圈算認輸。`, 'sys'); UI.refresh();
  return `「${F.n}，${F.how}。進圈！」`;
}
{ const d0 = tnChalDone; tnChalDone = function (won) {
  const s = S.bsx && S.bsx.fest && S.bsx.fest.dy; if (!s || !s.fight) return d0(won);
  s.fight = 0; const i = s.r, off = S.ents.find(e => e.def === 'bsx_dyoff' && !e.dead);
  if (!won) { s.lost = 1; log('你輸了。列陣的兵沒人笑，鼓又擂了起來。', 'bad'); if (off) say(off, '「下去歇著。明年再來。」', { ms: 1800 }); save(); return; }
  s.r++; P.gold += BSX_DY.purse[i]; facRep('xuanwu', BSX_DY.rep[i], '大閱演武'); P.hp = Math.min(maxHp(), Math.round(P.hp + (maxHp() - P.hp) * 0.3));
  log(`圍觀的人一陣吼。校尉丟過來 ${BSX_DY.purse[i]} 兩。`, 'good');
  if (s.r >= 3) {
    s.prize = 1; const it = countItem('zb_nu') ? 'zb_coat' : 'zb_nu'; addItem(it, 1); facRep('xuanwu', BSX_DY.prizeRep, '大閱三場全勝');
    log(`三場全勝。鎮北將軍從閱兵台上走下來，親手把一${it === 'zb_nu' ? '張牆弩' : '件玄武軍衣'}交給你：「北山記住你了。」`, 'good');
    if (off) say(off, '「三場全勝——！」', { ms: 2400 });
  } else if (off) say(off, `「贏了！下一場，${BSX_DY.foes[s.r].n}！」`, { ms: 2200 });
  save();
}; }
// 配給多一塊糧
{ const R0 = zbRation; zbRation = function () {
  const st = zbS(), had = st.ration === day(), r = R0();
  if (!had && st.ration === day() && flIs('bsx_dayue')) { addItem('zb_zhuan', 1); log('今天大閱，配給所多塞給你一塊軍糧磚。', 'good'); }
  return r;
}; }
// 宵禁延到 23 時（大閱那一整天）
const bsxDyDay = () => !!S && flDayOf(FLX.bsx_dayue, S.t) >= 0;
function bsxCurfew() { if (typeof ZB !== 'undefined' && ZB.shut) ZB.shut[0] = bsxDyDay() ? 23 : 21; }
// 南門外的校場：雪原上的幾棵樹讓開（只那一塊）
{ const B0 = buildZhenbei; buildZhenbei = function () {
  B0(); for (let y = 58; y <= 67; y++) for (let x = 59; x <= 80; x++) { const o = OB[K(x, y)]; if (o === O.DH_SPRUCE || o === O.DH_BARE || o === O.DH_BROCK) OB[K(x, y)] = 0; }
}; }
// 舉石鎖：白圈縮到綠圈按空白鍵，三下
MGAME_KIND.bsx_lift = 'bsx_lift'; MGAME_TITLE.bsx_lift = '舉石鎖'; MGAME_HINT.bsx_lift = '白圈縮到綠圈時按空白鍵：起、翻、舉，三下';
MGK.bsx_lift = Object.assign({}, MGK.hammer, {
  draw(x, g, t) {
    const cx = 74, cy = 20, R = 17, K0 = MGK.bsx_lift, n = (g.sc || []).length, up = n === 0 ? 0 : n === 1 ? 6 : 12;
    x.fillStyle = '#e8eef2'; x.fillRect(0, 34, 160, 6);
    x.fillStyle = '#2a2a32'; x.fillRect(cx - 4, cy + 2 - up, 8, 12); x.fillStyle = '#d8b494'; x.fillRect(cx - 3, cy - 3 - up, 6, 5);
    x.fillStyle = '#5a5a62'; x.fillRect(cx - 7, cy + 4 - up * 1.4, 14, 8); x.fillStyle = '#8a8a92'; x.fillRect(cx - 7, cy + 4 - up * 1.4, 14, 2);
    mgRing(x, cx, cy, R * K0.T, 0, 1, '#5fc04a');
    if (!g.idle && !g.res) mgRing(x, cx, cy, Math.max(0, K0.r(g, t)) * R, 0, 1, '#f4f0e6');
    for (let i = 0; i < 3; i++) { const s = (g.sc || [])[i]; x.fillStyle = s === undefined ? '#4a5560' : ['#e2463c', '#d8b440', '#5fc04a'][s]; x.fillRect(6 + i * 12, 12, 8, 4); }
  }
});
let BSX_LIFT = null;
function bsxLiftWhy() { if (!flOn('bsx_dayue')) return '大閱的時辰過了'; if (bsxDyS().lift === day()) return '今天舉過了'; return ''; }
function bsxLiftRes(res) {
  const s = bsxDyS(); s.lift = day(); passTime(10, { safe: 1, fat: 3 });
  const good = res === '好', ok = res === '普';
  if (good) { P.gold += BSX_DY.liftPay; facRep('xuanwu', BSX_DY.liftRep, '大閱舉石鎖'); BSX_LIFT.msg = `石鎖舉過了頭頂。列陣的兵裡有人低聲叫了一聲好，校尉記下你的名字，賞 ${BSX_DY.liftPay} 兩。`; }
  else if (ok) BSX_LIFT.msg = '石鎖起到胸口，晃了兩晃，放下了。圍觀的人拍了拍手。';
  else BSX_LIFT.msg = '石鎖紋風不動。後面有人笑出了聲。';
  log('【舉石鎖】' + BSX_LIFT.msg, good ? 'good' : ''); UI.refresh();
}
function bsxLift() {
  const why = bsxLiftWhy(); if (why) return UI.info('石鎖', `一隻三百斤的石鎖。（${why}）`);
  BSX_LIFT = { msg: '' };
  if (window.MG_TEST) return void bsxLiftRes(window.MG_TEST);
  openPanel({ bsxLift: 1,
    render() {
      const g = MGAME && MGAME.panel === this ? MGAME : null, done = bsxDyS().lift === day();
      const body = '<p class="note">三百斤的石鎖。起、翻、舉，三下都要對上勁。舉過頭頂的，玄武軍記一筆、賞錢。一天一次。</p>'
        + `<div class="mg" style="width:480px"><canvas class="mgc" width="${MGW}" height="${MGH}" style="width:480px;height:160px"></canvas><p class="mg-tip">${esc(g ? (g.res ? '' : MGAME_HINT.bsx_lift) : done ? '' : '按空白鍵開始')}</p>`
        + (g && g.res ? `<b class="mg-res r${'好普差'.indexOf(g.res)}">${g.res}</b>` : '') + '</div>'
        + (BSX_LIFT.msg ? `<p class="say me">${esc(BSX_LIFT.msg)}</p>` : '')
        + `<div class="acts">${done ? '' : `<button class="btn" type="button" data-act="go"${g ? ' disabled' : ''}>抓住石鎖（空白鍵）</button>`}<button class="btn ghost" type="button" data-act="close">走開</button></div>`;
      requestAnimationFrame(() => { if (PANEL === this && !MGAME) mgameDraw({ k: 'bsx_lift', idle: 1, sc: [] }, 0); });
      return { title: '舉石鎖<small>大閱・南門外</small>', cls: 'wide', body };
    },
    key(code) {
      if (MGAME && MGAME.panel === this) { if (code === 'Escape') { mgameStop(); renderPanel(); return true; } return mgameKey(code); }
      if (code === 'Space' || code === 'Enter') { this.on.go.call(this); renderPanel(); return true; }
      return false;
    },
    on: { go() { if (MGAME || bsxDyS().lift === day()) return; mgameStart('bsx_lift', 0, (res) => { if (PANEL !== this) return; bsxLiftRes(res); renderPanel(); }); } } });
}
Object.assign(ODEF[O.BSX_STONE], {
  use() { bsxLift(); },
  hint() { const w = bsxLiftWhy(); return { how: '撞上去', act: '舉石鎖', t: '10 分', st: w || '玄武聲望・賞錢', off: !!w }; }
});
Object.assign(ODEF[O.BSX_RANK], {
  use() { if (flOn('bsx_dayue') && !flDid('bsx_dywatch')) { flMark('bsx_dywatch'); passTime(30, { safe: 1 }); loreAdd('c_bsx_dayue', '大閱'); log('你在陣前看了半個時辰。鼓一響，整排兵同時往前一步，雪被踩得一齊塌下去。', 'good'); UI.refresh(); return; } UI.info(ODEF[O.BSX_RANK].n, ODEF[O.BSX_RANK].t); },
  hint() { const on = flOn('bsx_dayue'), did = flDid('bsx_dywatch'); return { how: '撞上去', act: '看列陣', t: '半小時', st: did ? '今天看過了' : '見聞', off: !on || did }; }
});
Object.assign(ODEF[O.BSX_DRUM], { use() { UI.info('閱兵鼓', ODEF[O.BSX_DRUM].t); }, hint() { return { how: '撞上去', act: '看鼓', t: '', st: '', off: false }; } });
Object.assign(ODEF[O.BSX_FLAG], { use() { UI.info('玄武大旗', ODEF[O.BSX_FLAG].t); }, hint() { return { how: '撞上去', act: '看旗', t: '', st: '', off: false }; } });
SHL_LORE.CODEX.c_bsx_dayue = { cat: '勢力', title: '大閱', text: '秋末，鎮北城南門外的雪原上，玄武軍一年一次列陣給城裡的人看。不是給敵人看的——敵人在牆外，看不見。是給城裡的人看：牆還有人守。' };

/* ========== 長夜火（單狐的大火、寒淵的冰燈陣） ========== */
const BSX_LN = { start: 4, max: 8, wood: 3, shieldH: 2, need: 9 };
const bsxLnMap = () => (mapId() === 'danhu' ? 'bsx_lnf' : mapId() === 'hanyuan' ? 'bsx_lnl' : null);
function bsxLnS(m) {
  const f = bsxS().fest, ln = f.ln || (f.ln = {}), id = m === 'hanyuan' ? 'bsx_lnl' : 'bsx_lnf', y = flYear(S.t - (SHL_TIME.minOfDay(S.t) < 360 ? 1440 : 0));
  if (!ln[m] || ln[m].y !== y) ln[m] = { y, id, fire: BSX_LN.start, out: 0, wind: 0, h: {}, story: {}, bowl: 0, lamp: 0, done: 0 };
  return ln[m];
}
const bsxBlizzard = () => (bsxF('blizzard') !== undefined ? !!bsxF('blizzard') : SHL_TIME.weatherHere(S.t) === 'blizzard');
// 每個整點：人在火（燈陣）邊記一筆；火掉一格（暴風雪兩格，擋著風不掉）；天亮結算
function bsxLnHour() {
  const id = bsxLnMap(); if (!id) return;
  const m = mapId(), F = FLX[id], s = bsxLnS(m), h = Math.floor(SHL_TIME.minOfDay(S.t) / 60);
  if (flOn(id)) {
    const c = BSX_DK_LN(id), near = c && Math.hypot(P.x - c[0], P.y - c[1]) <= 8;
    if (near && !P._away) s.h[h] = 1;
    if (id === 'bsx_lnf' && h !== 18) {
      const drop = s.wind > S.t ? 0 : bsxBlizzard() ? 2 : 1; s.fire = Math.max(0, s.fire - drop);
      if (!s.fire && !s.out) { s.out = 1; if (!P._away) log('長夜的火塌成一堆紅炭，冒了一陣白煙——滅了。火邊的老人們一聲都沒出。', 'bad'); }
      else if (s.fire === 1 && !P._away && near) log('火小下去了，再不添柴就要滅了。', 'bad');
    }
  }
  // 天亮：06:00（節的那一夜剛過）
  if (h === 6 && flDayOf(F, S.t - 60) >= 0 && !s.done) {
    s.done = 1; const n = Object.keys(s.h).length, ok = n >= BSX_LN.need && (id === 'bsx_lnf' ? !s.out : s.lamp);
    if (!ok) { if (n && !P._away) log(id === 'bsx_lnf' ? (s.out ? '天亮了。火夜裡滅過一回，老人們搖搖頭散了。' : '天亮了。你沒守滿一夜。') : (s.lamp ? '天亮了。你沒守滿一夜。' : '天亮了。冰燈陣裡沒有你的燈。'), 'sys'); return; }
    const was = bsxLnBuff(); bsxS().buff.ln = flYear(S.t);
    log(id === 'bsx_lnf' ? '天亮了。火還旺著，守火人往火裡丟了最後一根柴，拍了拍你的肩。「長夜過去了。」你身上有了「長夜不寒」：今年冬天在北山的野外禦寒 +1。'
      : '天亮了。你的那盞冰燈亮到了最後。冰部的老人看了一眼，點點頭。你身上有了「長夜不寒」：今年冬天在北山的野外禦寒 +1。', 'good');
    if (was) log('（兩處的長夜都守過了，「長夜不寒」不疊加。）', 'sys');
    save();
  }
}
const BSX_DK_LN = (id) => { const o = id === 'bsx_lnf' ? O.BSX_FIRE : O.BSX_LAMPS; for (const [k, ob] of FL_KS) if (ob === o && OB[k] === o) return [k % MW, (k / MW) | 0]; return null; };
{ const MT0 = mapTick; mapTick = function (o) { MT0(o); if (!S || S.over) return; if (S.t % 60 === 0) bsxLnHour(); }; }
// 火的樣子：旺（0）、小（1）
function bsxLnSync() {
  const id = bsxLnMap(); if (!id || !flIs(id)) return; const s = bsxLnS(mapId());
  for (const [k, o] of FL_KS) {
    if (o === O.BSX_FIRE && OB[k] === o) OVAR[k] = s.fire >= 3 ? 0 : 1;
    if (o === O.BSX_LAMPS && OB[k] === o && s.lamp && k === FL_KS.find(z => z[1] === O.BSX_LAMPS)[0]) OVAR[k] = 1;
  }
}
function bsxAddWood() {
  const s = bsxLnS('danhu');
  if (s.out) return UI.info('長夜的火', '火滅過了。老人們沒說話，各自把手縮進袖子裡。');
  if (s.fire >= BSX_LN.max) return UI.info('長夜的火', '火正旺，再添就燒到人了。');
  if (!countItem('wood')) return log(needLine('添柴', needItem('wood', '玄武軍需處、邊春村獵戶有')), 'bad');
  takeItems('wood', 1); s.fire = Math.min(BSX_LN.max, s.fire + BSX_LN.wood); passTime(5, { safe: 1 });
  log('你往火裡架了一捆柴。火舌一下子竄高，火邊的人往後挪了挪。', 'good'); bsxLnSync(); UI.refresh();
}
function bsxShield() {
  const s = bsxLnS('danhu');
  if (!bsxBlizzard()) return UI.info('擋風', '今晚沒起大風，用不著擋。');
  if (s.wind > S.t) return UI.info('擋風', '你已經站在上風處擋著了。');
  actRing(30, '擋風', () => { if (!passTime(30, { safe: 1, fat: 4 })) return; s.wind = S.t + BSX_LN.shieldH * 60; P.cold = Math.min(100, (P.cold || 0) + 8);
    log('你和幾個漢子把毛氈撐開，背對著風站成一排。雪打在背上，火在身後穩住了。（兩個時辰內火不掉）', 'good'); UI.refresh(); });
}
Object.assign(ODEF[O.BSX_FIRE], {
  use() {
    if (!flOn('bsx_lnf')) return UI.info('長夜的大火', '一堆燒過的炭。');
    const s = bsxLnS('danhu'), bz = bsxBlizzard();
    UI.choice('長夜的火', `火${s.out ? '滅過了' : s.fire >= 6 ? '燒得正旺' : s.fire >= 3 ? '還穩' : '小下去了'}。${bz ? '外頭起了暴風雪，風一陣一陣往火上壓。' : ''}\n守到天亮，火不能滅。`,
      [['添柴（一捆柴）', bsxAddWood], ...(bz ? [['擋風（半個時辰）', bsxShield]] : []), ['走開']]);
  },
  hint() { const on = flOn('bsx_lnf'), s = on && bsxLnS('danhu'); return { how: '撞上去', act: '守火', t: '', st: !on ? '' : s.out ? '滅過了' : `火 ${s.fire}／${BSX_LN.max}${bsxBlizzard() ? '・暴風雪' : ''}`, off: !on }; }
});
Object.assign(ODEF[O.BSX_LAMPS], {
  use(x, y, k) {
    if (!flOn('bsx_lnl')) return UI.info('冰燈陣', '一圈燒完的冰燈。');
    const s = bsxLnS('hanyuan'), mine = FL_KS.find(z => z[1] === O.BSX_LAMPS)[0] === k;
    if (!mine) return UI.info('冰燈陣', '一圈冰燈，每一盞都是一個冰部人點的。正中那一圈還空著一個位子。');
    if (s.lamp) return UI.info('冰燈陣', '你的那盞在圈子正中，冷白的光從冰裡透出來。');
    if (!countItem('hyn_fat')) return log(needLine('點冰燈', needItem('hyn_fat', '冰部的湯鍋、蔓聯村的換貨婆子有')), 'bad');
    actRing(15, '鑿冰燈', () => { passTime(15, { safe: 1 }); takeItems('hyn_fat', 1); s.lamp = 1; bsxLnSync(); log('你鑿空一塊冰，嵌進一塊鯨脂點上，擺進圈子正中。冰部的老人看了一眼，沒說話，把自己的燈往你那邊挪了挪。', 'good'); UI.refresh(); });
  },
  hint(k) { const on = flOn('bsx_lnl'), s = on && bsxLnS('hanyuan'), mine = on && FL_KS.find(z => z[1] === O.BSX_LAMPS)[0] === k; return { how: '撞上去', act: mine ? '點自己的燈' : '看冰燈', t: mine ? '15 分' : '', st: !on ? '' : mine ? (s.lamp ? '點上了' : '一塊鯨脂') : '', off: !on || (mine && !!s.lamp) }; }
});
Object.assign(ODEF[O.BSX_LOG], { use() { UI.info('圍火的木頭', ODEF[O.BSX_LOG].t + (flOn('bsx_lnf') ? '有一截一直空著，沒人坐。' : '')); }, hint() { return { how: '撞上去', act: '看', t: '', st: '', off: false }; } });
// 講古、熱湯
const BSX_STORY = { bsx_ln1: 0, bsx_ln2: 1, bsx_ln3: 2, bsx_ll1: 3, bsx_ll2: 4, bsx_ll3: 5 };
const BSX_STORY_T = [
  '「冰牆起初只是一道雪堆。頭一個冬天，守在這裡的人每夜往上潑水，潑一層凍一層……潑了幾百年，就成了牆。」',
  '「有一年長夜，一隊兄弟出牆追獸，我們給他們留了位子。天亮了位子還空著。」他看著那截沒人坐的木頭。',
  '「長夜裡火一滅，牆外的東西就知道這裡沒人醒著。」她說得很平常，像在說明天要下雪。',
  '「一人一盞。誰的燈亮到天明，冰下的祖先就看得見他。」',
  '「大母還小的時候，長夜裡迷在冰原上。她把最後一塊鯨脂點在冰塊裡，亮了一整夜，營帳的人循著光找到她。」',
  '「長夜這一晚，淵裡會有人應你的話。」他把手攏在燈上。「別回答。淵裡沒有我們的人。」'
];
Object.assign(HB, { bsx_story: ['ui_rumor', '聽講古'], bsx_bowl: ['bsx_tang', '討碗熱湯'], bsx_dy: ['w_blade', '下場演武'], bsx_ice_bb: ['ui_quest', '替冰部'], bsx_ice_xw: ['ui_quest', '替玄武'], bsx_ice_res: ['scroll', '看名次'] });
WK_TALK.push((e) => {
  const o = [], m = mapId();
  if (BSX_STORY[e.def] !== undefined) { const i = BSX_STORY[e.def], heard = bsxLnS(m).story[i]; o.push({ act: 'bsx_story', label: '聽講古', extra: heard ? '聽過了' : '見聞', dis: !!heard }); }
  if (e.def === 'bsx_ln0') o.push({ act: 'bsx_bowl', label: '討碗熱湯', extra: bsxLnS('danhu').bowl ? '喝過了' : '一碗・禦寒', dis: !!bsxLnS('danhu').bowl });
  if (e.def === 'bsx_dyoff') { const w = bsxDyWhy(), s = bsxDyS(); o.push({ act: 'bsx_dy', label: '下場演武', extra: w || `第 ${s.r + 1} 場・${BSX_DY.foes[s.r].n}`, dis: !!w }); }
  if (e.def === 'bsx_ice_j') { const ic = bsxIceS(), on = bsxIceDay(S.t);
    if (on && !ic.sign) for (const side of ['bb', 'xw']) o.push({ act: 'bsx_ice_' + side, label: side === 'bb' ? '報名・替冰部' : '報名・替玄武', extra: SHL_TIME.minOfDay(S.t) >= BSX_ICE.s ? '過了九點不收' : '你的冰洞在西邊', dis: SHL_TIME.minOfDay(S.t) >= BSX_ICE.s });
    if (on) o.push({ act: 'bsx_ice_res', label: '看名次', extra: ic.aw ? '唱過名了' : SHL_TIME.minOfDay(S.t) < BSX_ICE.e ? '還在比' : '唱名' });
  }
  return o;
});
Object.assign(WK_ON, {
  bsx_story(e) {
    const i = BSX_STORY[e.def], s = bsxLnS(mapId()); if (s.story[i]) { this.line = '「說過了。」'; return; }
    passTime(20, { safe: 1 }); s.story[i] = 1; loreAdd('c_bsx_ln' + i, '長夜講古'); this.line = BSX_STORY_T[i]; UI.refresh();
  },
  bsx_bowl() { const s = bsxLnS('danhu'); if (s.bowl) { this.line = '「一人一碗。」'; return; } s.bowl = 1; addItem('bsx_tang', 1); UI.refresh(); this.line = '他舀了一碗遞過來，湯面上浮著一層油花。「守火的人先喝。」'; },
  bsx_dy() { this.line = bsxDyGo(); },
  bsx_ice_bb() { this.line = bsxIceSign('bb'); }, bsx_ice_xw() { this.line = bsxIceSign('xw'); },
  bsx_ice_res() { this.line = bsxIceBoard(); }
});

/* ========== 冰釣會（單狐・冰部漁場，每季第 5 日） ========== */
const BSX_ICE = { day: 4, s: 540, e: 660, open: 360, close: 840, hole: [50, 26],
  // 每個對手：名字、哪一邊、冰洞旁站的位置、最輕、最重的斤兩（兩）
  foes: [{ n: '冰部的漁人', side: 'bb', at: null, lo: 24, hi: 120 }, { n: '玄武的伙夫老秦', side: 'xw', at: [56, 29], id: 'bsx_ice_cook', lo: 12, hi: 90 },
    { n: '邊春村的漁戶', side: '', at: [68, 29], id: 'bsx_ice_o1', lo: 16, hi: 100 }, { n: '路過的貨郎', side: '', at: [44, 29], id: 'bsx_ice_o2', lo: 6, hi: 60 }],
  W: { fish_small: [2, 6], dh_zun: [10, 40], dh_huang: [32, 120], fish_silver: [6, 19], dh_heluo: [64, 200] },
  // 第一名的獎每季不同：[東西, 份數, 說法]；二名 15 兩、三名兩碗熱湯 5 兩
  prize1: [['dh_pick', 1, '一把冰鑹，柄上刻著「頭名」'], ['dh_pelt', 2, '兩張雪狼皮'], ['zb_coat', 1, '一件玄武軍衣'], ['dh_bone', 2, '兩隻冰部的骨雕']], prize2: 15, prize3: 5, rep: [3, 1, 1] };
const bsxIceDay = (t) => flDoy(t) % SHL_DATA.TIME.SEASON_DAYS === BSX_ICE.day;
function bsxIceS() { const s = bsxS(); if (!s.ice || s.ice.d !== day()) s.ice = { d: day(), side: '', best: 0, bestId: '', sign: 0, aw: 0, ranks: null }; return s.ice; }
const bsxIceOn = () => bsxIceDay(S.t) && SHL_TIME.minOfDay(S.t) >= BSX_ICE.open && SHL_TIME.minOfDay(S.t) < BSX_ICE.close;
const bsxIceBout = () => bsxIceDay(S.t) && SHL_TIME.minOfDay(S.t) >= BSX_ICE.s && SHL_TIME.minOfDay(S.t) < BSX_ICE.e;
const bsxJin = (w) => (w >= 16 ? `${Math.floor(w / 16)} 斤${w % 16 ? ` ${w % 16} 兩` : ''}` : `${w} 兩`);
bsxNpcDef('bsx_ice_j', '冰釣會的秤手', '冰釣會・秤手', 'hunter', 'frank', [59, 32], { head: 'furcap', hat: '#6a5a4a', hair: '#8a847a', skin: 2, body: 'robe', cloth: '#5a4a3a', trim: '#8a7a5a', beardStyle: 'full' },
  ['「九點前報名，九點開竿，十一點收竿上秤。」', '「比的是最重的一尾，不比多。」']);
bsxNpcDef('bsx_ice_cook', '玄武的伙夫老秦', '冰釣會・替玄武', 'soldier', 'frank', [56, 29], { head: 'furcap', hat: '#2a2a32', hair: '#333', skin: 3, body: 'apron', cloth: '#3a3a40', build: 'stout' }, ['「今天這鍋魚湯，就看我了。」']);
bsxNpcDef('bsx_ice_o1', '邊春村的漁戶', '冰釣會', 'hunter', 'quiet', [68, 29], { head: 'hood', hair: '#4a4038', skin: 2, body: 'robe', cloth: '#4a5a5a', trim: '#7a8a8a' }, ['「噓。」']);
bsxNpcDef('bsx_ice_o2', '路過的貨郎', '冰釣會', 'trader', 'hot', [44, 29], { head: 'hat', hat: '#5a4a3a', skin: 2, body: 'robe', cloth: '#7a4a2a', trim: '#c8a060' }, ['「我在南邊可是釣過三尺的鯉魚！」']);
const bsxFoeW = (i) => { const F = BSX_ICE.foes[i], u = wr('bsx:ice', day(), i); return Math.round(F.lo + (F.hi - F.lo) * u * u); };
function bsxIceSign(side) {
  const ic = bsxIceS();
  if (!bsxIceDay(S.t)) return '「今天不比。每季初五再來。」';
  if (ic.sign) return '「你報過了。」';
  if (SHL_TIME.minOfDay(S.t) >= BSX_ICE.s) return '「開竿了，不收了。」';
  ic.sign = 1; ic.side = side === 'xw' ? 'xw' : 'bb';
  const k = K(...BSX_ICE.hole); dhSt().open[k] = gday(); if (mapId() === 'danhu') OVAR[k] = 1;
  log(`你報了名，替${ic.side === 'xw' ? '玄武軍' : '北海冰部'}出竿。秤手指了指漁場西頭的冰洞（${BSX_ICE.hole.join(',')}）：已經替你鑿開了。九點開竿，十一點收竿。`, 'good'); UI.refresh();
  return ic.side === 'xw' ? '「替玄武？老秦今天可有伴了。」' : '「替冰部？那邊的人不太說話，可記得住。」';
}
// 冰洞：報了名的那一洞，冰部漁場也讓你下竿
{ const W0 = dhPermitWhy; dhPermitWhy = function (z) {
  if (S && z === 'bb' && bsxIceDay(S.t) && bsxIceS().sign && Math.abs(P.x - BSX_ICE.hole[0]) + Math.abs(P.y - BSX_ICE.hole[1]) <= 2) return '';
  return W0(z);
}; }
// 釣起來：比賽時辰、在你的洞邊，就上秤
{ const FL0 = fishLand; fishLand = function (id, sp) {
  FL0(id, sp); if (!S || mapId() !== 'danhu' || !bsxIceBout()) return;
  const ic = bsxIceS(); if (!ic.sign || Math.abs(P.x - BSX_ICE.hole[0]) + Math.abs(P.y - BSX_ICE.hole[1]) > 2) return;
  const [lo, hi] = BSX_ICE.W[id] || [2, 8], f = bsxF('iceW'), w = f !== undefined ? f : Math.round(lo + (hi - lo) * rnd());
  if (window.BSX_FORCE) delete window.BSX_FORCE.iceW;
  const j = S.ents.find(e => e.def === 'bsx_ice_j' && !e.dead);
  if (w > ic.best) { ic.best = w; ic.bestId = id; log(`秤手把你的${ITEMS[id] ? ITEMS[id].n : '魚'}吊上秤：「${bsxJin(w)}！」${ic.best >= Math.max(...BSX_ICE.foes.map((_, i) => bsxFoeW(i))) ? '圍觀的人一陣吼。' : ''}`, 'good'); if (j) say(j, `「${bsxJin(w)}！」`, { ms: 1800 }); }
  else log(`上秤：${bsxJin(w)}。比你最重的那尾輕。`);
}; }
function bsxIceRank() {
  const ic = bsxIceS(), r = BSX_ICE.foes.map((F, i) => ({ n: F.n, w: bsxFoeW(i), me: 0 }));
  if (ic.sign) r.push({ n: '你', w: ic.best, me: 1 });
  return r.sort((a, b) => b.w - a.w || a.me - b.me);
}
function bsxIceBoard() {
  const m = SHL_TIME.minOfDay(S.t), ic = bsxIceS();
  if (!bsxIceDay(S.t)) return '「今天不比。」';
  if (m < BSX_ICE.s) return `「九點開竿。${ic.sign ? '你的洞在西頭，坐好。' : '要比就先報名。'}」`;
  if (m < BSX_ICE.e) return `「還在比。${ic.sign ? `你最重的一尾 ${ic.best ? bsxJin(ic.best) : '還沒有'}。` : ''}」`;
  bsxIceSettle();
  return '「名次：\n' + bsxIceRank().map((r, i) => `${i + 1}. ${r.n}　${r.w ? bsxJin(r.w) : '空手'}`).join('\n') + '」';
}
// 十一點收竿唱名（人在單狐就當場唱；不在，下次回來找秤手補）
function bsxIceSettle() {
  const ic = bsxIceS(); if (ic.aw || !ic.sign || !bsxIceDay(S.t) || SHL_TIME.minOfDay(S.t) < BSX_ICE.e) return;
  ic.aw = 1; const r = bsxIceRank(), i = r.findIndex(x => x.me), side = ic.side, fac = side === 'xw' ? 'xuanwu' : 'beihai', sn = side === 'xw' ? '玄武軍' : '北海冰部';
  ic.ranks = r.map(x => [x.n, x.w]);
  log('秤手敲了三下冰：「收竿——唱名！」' + r.slice(0, 3).map((x, j) => `${j + 1}. ${x.n} ${x.w ? bsxJin(x.w) : '空手'}`).join('；'), 'sys');
  if (!ic.best || i > 2) { log(`你${ic.best ? `最重的一尾 ${bsxJin(ic.best)}，第 ${i + 1} 名` : '一尾也沒上秤'}。${side === 'xw' ? '老秦' : '冰部的人'}拍拍你的肩：「下季再來。」`); save(); return; }
  if (i === 0) {
    const [it, n, say0] = BSX_ICE.prize1[SHL_TIME.seasonOf(S.t)];
    if (ITEMS[it]) addItem(it, n); else P.gold += 20;
    log(`頭名！秤手把獎遞給你：${say0}。`, 'good');
  } else if (i === 1) { P.gold += BSX_ICE.prize2; log(`第二名，秤手數給你 ${BSX_ICE.prize2} 兩。`, 'good'); }
  else { P.gold += BSX_ICE.prize3; addItem('bsx_tang', 2); log(`第三名：${BSX_ICE.prize3} 兩、兩碗熱湯。`, 'good'); }
  facRep(fac, BSX_ICE.rep[i], '替' + sn + '冰釣'); if (typeof dhStand === 'function') dhStand(side, BSX_ICE.rep[i], '冰釣會替他們爭了臉');
  UI.refresh(); save();
}
// 佈場：秤、圍觀的人、湯攤；人上場
function bsxIceSync() {
  const on = mapId() === 'danhu' && bsxIceOn();
  bsxDeco('ice', on ? [[58, 31, O.BSX_SCALE], [55, 33, O.BSX_CROWD, 0], [61, 33, O.BSX_CROWD, 1], [64, 32, O.BSX_CROWD, 2], [66, 33, O.FL_STALL, 13]] : null);
  if (mapId() !== 'danhu') return;
  bsxNpcWant('bsx_ice_j', on);
  for (const F of BSX_ICE.foes) if (F.id) bsxNpcWant(F.id, on);
  if (on && SHL_TIME.minOfDay(S.t) >= BSX_ICE.e && SHL_TIME.minOfDay(S.t) < BSX_ICE.e + 60) bsxIceSettle();
}
Object.assign(ODEF[O.BSX_SCALE], {
  use() { UI.info('冰釣會的秤', bsxIceBoard().replace(/^「|」$/g, '')); },
  hint() { return { how: '撞上去', act: '看名次', t: '', st: bsxIceBout() ? '比到 11:00' : '', off: false }; }
});
Object.assign(ODEF[O.BSX_CROWD], { use() { UI.info('圍觀的人', ODEF[O.BSX_CROWD].t); }, hint() { return { how: '撞上去', act: '看', t: '', st: '', off: false }; } });

/* ---------- 每格畫面 ---------- */
{ const fs0 = festSync; festSync = function () { fs0(); if (!S || !P) return; bsxCurfew(); bsxLnSync(); bsxIceSync(); }; }
