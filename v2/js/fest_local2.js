'use strict';
/* V2-TD 各地的節其餘四個（docs/specs/SPEC-V2-CAL.md 3.2）：開秤、祈雨、收骨祭、祭旗。接在 fest_local.js 的那一套上（FLX、擺設、節裡才來的人、休市、聚人、節攤、輪盤動作）。
 *   開秤（鎮西北郊・鹽井村，春 12 日 06–18 時）：鹽井邊搭秤台、鹽商排隊；秤台邊的攤子一年一次賣便宜粗鹽（限量）；撞鹽擔幫忙挑鹽（工錢）；
 *     暗路：村西屋後的私鹽販收鹽（價高，記一筆販私鹽）。井邊鹽攤這天不開。
 *   祈雨（鎮西北郊・枯柳村，夏 18 日 07–18 時；旱年提前到旱年「限水」那天、多四個跪著的村民、好感加倍）：村口搭壇、村民跪一片；
 *     撞壇獻水（淨水）或獻牲（祭雞）得村民好感；會祝的人可以真的求（祝術熟練定成敗，一年一次）：成了這張圖下三天雨、全村好感大加、世間誌一句；
 *     旱年裡求成了，運水的帳加兩車、祈雨那一段提早一天落雨。暗路：偷壇上的供品。雜糧攤這天不開。
 *   收骨祭（南荒・撿骨師營地，秋 28 日 16–24 時）：營地南邊骨塔點火、撿骨師圍坐；把身上沒記號的軍牌交給老撿骨師安葬（一塊一點善名）；
 *     香攤賣引魂香（燒一支侵蝕 −1）；暗路：聽老撿骨師講墳的來歷，一年一條，指向窯外墳場一座陪葬不薄的墳（接 grave.js）。撿骨師的棚子 16 時收。
 *   祭旗（官道・破曉營校場，春 12 日 06–12 時）：校場立旗、祭桌、全營列隊；在役的破曉兵撞祭桌到場祭旗（破曉聲望＝軍功、記一筆帳），
 *     平民捐錢或捐乾糧（破曉聲望）；酒攤賣祭旗酒（喝了，接下來那一波獸潮裡命中 +5%）；暗路：偷祭桌上的一罈酒。軍需帳這段時間不開。
 *     獸潮（fest.js）是到了才排下一次的隨機日子，不在灰窯原時也不往前走，排不進年曆，所以祭旗定在春第 12 日。
 * 物件 1350–1354（畫在 art_festloc.js）；FL_FLAG 多兩種樣子（2 祈雨黃幡、3 破曉旭日大旗）；節攤 4–7。
 * 存檔照舊在 S.fl：ss 今天賣給私鹽販幾份 { d, n }、rainY 求過雨的年、rain { until } 求來的雨、clueY 聽過墳的年、clue [x, y]、jiu 喝祭旗酒的日、jiuT 那一波獸潮的起日。
 * 求來的雨：wx.js 只有測試用的 WX_FORCE，沒有正規的「讓某張圖下雨」；這裡包 SHL_TIME.weatherHere／weatherAt（照 map_xikou.js 的做法），存在 S.fl.rain。
 * 測試鉤：window.FL_RAIN（true 必成、false 必不成）。 */

Object.assign(O, { FL_SSCALE: 1350, FL_SALTLOAD: 1351, FL_RALTAR: 1352, FL_BTOWER: 1353, FL_QTABLE: 1354 });
(function () {
  const d = (id, n, t) => { ODEF[id] = { n, b: true, s: false, l: 0, t: t || '' }; };
  d(O.FL_SSCALE, '秤台', '木板搭的秤台，吊著一桿大秤。'); d(O.FL_SALTLOAD, '鹽擔', '兩只竹筐裝滿粗鹽，一根扁擔橫在上面。');
  d(O.FL_RALTAR, '祈雨壇', '土台上擺著一碗清水、一束柳枝、三炷香。'); d(O.FL_BTOWER, '骨塔', '枯枝與骨頭一層一層疊成的塔。'); d(O.FL_QTABLE, '祭桌', '一張長桌，擺著酒罈與豬頭。');
  for (const [id, c] of [[O.FL_SSCALE, '#8a6145'], [O.FL_SALTLOAD, '#e6e2d6'], [O.FL_RALTAR, '#a8884a'], [O.FL_BTOWER, '#e8672e'], [O.FL_QTABLE, '#8f2a26']]) ODEF[id].mini = c;
})();
FL_LIT.set(O.FL_BTOWER, 4);

/* ---------- 四個節 ---------- */
const FL_KULIU = ['xb_grain', 'xb_wife', 'xb_f1', 'xb_f2', 'xb_f3', 'xb_old', 'xb_kid1', 'xb_kid2'];   // 枯柳村的人（map_xibei.js）
FLX.kaicheng = { n: '開秤', where: '鎮西北郊・鹽井村', map: 'xibei', at: [0, 12], days: 1, hours: [360, 1080], crowd: [33, 40, 3, 420, 1020], who: (d) => d.map === 'xibei' && d.pos[0] < 54 && !d.patrol,
  shut: { ids: ['xb_salt'], from: 0 },
  deco: [[35, 38, O.FL_SSCALE], [39, 39, O.FL_SALTLOAD], [40, 37, O.FL_SALTLOAD], [33, 37, O.FL_FLAG, 1], [37, 37, O.FL_FLAG, 1], [25, 39, O.FL_STALL, 4]] };
FLX.qiyu = { n: '祈雨', where: '鎮西北郊・枯柳村', map: 'xibei', get at() { return flQyAt(); }, days: 1, hours: [420, 1080], crowd: [66, 64, 2, 480, 1020], who: (d) => FL_KULIU.includes(d.id),
  shut: { ids: ['xb_grain'], from: 420 },
  deco: [[66, 59, O.FL_RALTAR], [64, 58, O.FL_FLAG, 2], [68, 58, O.FL_FLAG, 2], [62, 63, O.FL_STALL, 5]] };
FLX.shougu = { n: '收骨祭', where: '南荒・撿骨師營地', map: 'nanhuang', at: [2, 28], days: 1, hours: [960, 1440], crowd: [78, 41, 2, 1020, 1440], who: (d) => d.id === 'np_bone',
  shut: { ids: ['sg_tent'], from: 960 },
  deco: [[78, 40, O.FL_BTOWER], [84, 37, O.FL_STALL, 6]] };
FLX.jiqi = { n: '祭旗', where: '官道・破曉營校場', map: 'guandao', at: [0, 12], days: 1, hours: [360, 720], crowd: [74, 15, 3, 360, 720],
  who: (d) => (!d.camp || d.tower || d.id === 'np_suanpan' ? false : d.drill ? [0, d.pos[0], d.pos[1], 0] : true),   // 營裡的兵站回隊列，其他人圍到點將台前；軍需官的帳子櫃台隔著、出不來，留在帳裡
  shut: { ids: ['px_quarter'], from: 360, to: 720 },
  deco: [[74, 10, O.FL_QTABLE], [70, 9, O.FL_FLAG, 3], [79, 9, O.FL_FLAG, 3], [80, 15, O.FL_STALL, 7]] };
for (const id of ['kaicheng', 'qiyu', 'shougu', 'jiqi']) { FL_IDS.push(id); flExtra(id); }

// 祈雨的日子：平常夏 18 日；旱年（evt_drought.js）提前到「限水」那天（旱年起的第五天），不晚於 18 日
function flQyAt() {
  const D = [1, 18], T = SHL_DATA.TIME; if (!S || !S.evt || typeof droEv !== 'function') return D;
  const y = flYear(S.t), cur = droEv(), h = (S.evt.hist || []).find(r => r.key === 'drought' && Math.floor((r.d0 - 1) / T.YEAR_DAYS) === y);
  const b = cur ? cur.born : h ? h.d0 : 0; if (!b || Math.floor((b - 1) / T.YEAR_DAYS) !== y) return D;
  const doy = (b + DRO.ST[0][2] - 1) % T.YEAR_DAYS;   // 限水那天（0 起）
  return doy - T.SEASON_DAYS + 1 < 18 && doy >= T.SEASON_DAYS ? [1, doy - T.SEASON_DAYS + 1] : D;
}
const flQyBig = () => !!(S && S.evt && typeof droDry === 'function' && (droDry() || droX().yr === SHL_TIME.yearOf(S.t)));   // 旱年：加大

/* ---------- 人 ---------- */
const flSalt = (cloth, o) => flL(Object.assign({ head: 'short', skin: 2, cloth, pants: '#4a4440', mask: 1 }, o));
const flPkLook = (cloth, o) => flL(Object.assign({ head: 'hood', hair: '#8a847a', skin: 1, body: 'robe', cloth, trim: '#8a7860', pants: '#3a3630' }, o));
const flFarm = (cloth, o) => flL(Object.assign({ head: 'hat', hat: '#b89a5c', skin: 2, cloth, pants: '#4a4034' }, o));
Object.assign(FL_NPC, {
  fl_sweigh: ['kaicheng', '過秤的', '開秤・秤手', 'trader', 'frank', [33, 39], flSalt('#6a6a5a', { head: 'beard' }), ['「一擔一擔來，別擠。」', '「今年的鹽白，秤頭也足。」']],
  fl_sm0: ['kaicheng', '鹽商', '來進貨的', 'trader', 'stingy', [36, 40], flL({ head: 'hat', hat: '#3a3a44', cloth: '#5a4a6a' }), ['「一年就等這一天。」', '「過了今天，鹽頭又要漲價了。」']],
  fl_sm1: ['kaicheng', '鹽商', '來進貨的', 'trader', 'quiet', [37, 40], flL({ head: 'short', skin: 1, cloth: '#4a5a6a' }), ['「排著呢，別插隊。」']],
  fl_sm2: ['kaicheng', '鹽商', '來進貨的', 'trader', 'hot', [38, 40], flL({ head: 'beard', hair: '#4a3a2a', skin: 3, cloth: '#6a4a3a' }), ['「快點秤！天黑前要趕回城。」']],
  fl_ssm: ['kaicheng', '蹲在屋後的人', '收鹽的', 'trader', 'stingy', [13, 44], flL({ head: 'hood', hair: '#1a1a1a', skin: 3, cloth: '#3a3a34', mask: 1 }), ['「（壓低聲音）有鹽嗎？不過秤的。」', '「比鹽頭給得多，別聲張。」']],
  fl_bpold: ['shougu', '老撿骨師', '收骨祭', 'drifter', 'quiet', [78, 42], flPkLook('#5a4a3a', { hair: '#d8d4c8' }), ['「帶回來的骨，今晚一起燒。」', '「每一座墳都有來歷。」', '「火不能熄，熄了他們找不到路。」'], { flKneel: 1 }],
  fl_bp0: ['shougu', '撿骨師', '收骨祭', 'drifter', 'quiet', [76, 40], flPkLook('#6e5a44'), ['「……」'], { flKneel: 1 }],
  fl_bp1: ['shougu', '撿骨師', '收骨祭', 'drifter', 'mild', [80, 40], flPkLook('#5a5040', { skin: 2 }), ['「從北邊的骨原走過來的，走了九天。」'], { flKneel: 1 }],
  fl_bp2: ['shougu', '撿骨師', '收骨祭', 'drifter', 'quiet', [77, 42], flPkLook('#6a6050', { skin: 3 }), ['「一年一次，大家都回來。」'], { flKneel: 1 }],
  fl_bp3: ['shougu', '賣香的撿骨師', '收骨祭', 'drifter', 'mild', [83, 38], flPkLook('#5a4a44', { skin: 0 }), ['「引魂香，燒一支，身上的髒東西散一點。」']]
});
for (let i = 0; i < 8; i++) FL_NPC['fl_rk' + i] = ['qiyu', '祈雨的村民', '跪在壇前的', 'herb', 'quiet', [63 + (i % 4) * 2, 61 + (i >> 2) * 2],
  flFarm(['#6a5a3a', '#5a6a4a', '#7a6a4a', '#6a6252'][i % 4], { skin: i % 4, head: i % 3 ? 'hat' : 'bun', body: i % 2 ? 'dress' : 'tunic' }), ['「老天爺，給口水吧……」', '「（磕頭）」'], { flKneel: 1, flBig: i >= 4 ? 1 : 0 }];
for (const id of Object.keys(FL_NPC)) if (!DEF[id]) flDefNpc(id);
// 旱年才來的那四個
{ const W0 = flWant; flWant = function (id) { return DEF[id].flBig && !flQyBig() ? false : W0(id); }; }
// 跪著、圍坐：照摸金頭（grave.js）的做法，畫低三成、腿收在畫面外
{ const DE0 = drawEnt; drawEnt = function (e, p, now) {
  if (!(DEF[e.def] && DEF[e.def].flKneel) || e._path || e.st === 'f' || e.dead) return DE0(e, p, now);
  const sx = Math.round(p[0] * 16 - camx), sy = Math.round(p[1] * 16 - camy);
  vg.save(); vg.beginPath(); vg.rect(sx - 8, sy - 24, 32, 37); vg.clip(); DE0(e, [p[0], p[1] + .3, p[2]], now); vg.restore();
}; }

/* ---------- 日誌、閒話、東西 ---------- */
Object.assign(FL_STR.today, {
  kaicheng: '今天鹽井村開秤：井邊搭了秤台，城裡來的鹽商排成一列。秤台邊一年一次賣便宜的粗鹽，井邊鹽攤今天不開。',
  qiyu: '今天枯柳村祈雨：村口搭了壇，全村的人跪在壇前。柳下雜糧攤今天不開。',
  shougu: '今天收骨祭：傍晚撿骨師營地的骨塔點火，各地的撿骨師都回來了。',
  jiqi: '今天破曉營祭旗：校場立旗、全營列隊。在役的兵要到場，軍需帳午前不開。' });
Object.assign(FL_STR.eve, { kaicheng: '明天鹽井村開秤，鹽商陸續到了。', qiyu: '明天枯柳村祈雨，村口在搭壇。', shougu: '明天收骨祭，撿骨師們往營地走。', jiqi: '明天破曉營祭旗，營裡在擦旗杆。' });
Object.assign(FL_STR.talk, { kaicheng: ['今天鹽便宜，一年就這一天。', '私鹽販也在，就蹲在村西屋後頭。'], qiyu: ['壇前跪一天，老天爺總該聽見了吧。', '聽說會祝的人求得來雨。'],
  shougu: ['骨塔燒一整夜。', '老撿骨師什麼墳都知道。'], jiqi: ['祭旗酒一年就今天有。', '全營都在校場上，軍需帳沒人看。'] });
Object.assign(ITEMS, {
  fl_hen: { n: '祭雞', t: 'goods', v: 8, w: 1, ic: 'fl_hen', desc: '祈雨那天壇邊賣的公雞，腳綁著紅繩，獻牲用。' },
  fl_water: { n: '淨水', t: 'goods', v: 1, w: 1, ic: 'fl_water', desc: '一碗從鹽井村挑來的淨水，祈雨那天獻在壇上。' },
  fl_hunxiang: { n: '引魂香', t: 'tool', v: 6, w: 0, ic: 'fl_hunxiang', desc: '撿骨師收骨祭那天才做的香，骨灰拌柏木。點一支，身上的侵蝕散一點（−1）。' },
  fl_qijiu: { n: '祭旗酒', t: 'food', v: 5, w: 1, ic: 'fl_qijiu', sat: 5, desc: '破曉營祭旗那天開的烈酒。喝了，接下來那一波獸潮裡出手準一點（命中 +5%）。' }
});
FL_GOODS[4] = [['salt', 10, 1]]; FL_GOODS[5] = [['fl_hen', 3, 8], ['fl_water', 6, 1]]; FL_GOODS[6] = [['fl_hunxiang', 3, 6]]; FL_GOODS[7] = [['fl_qijiu', 3, 5]];
FL_STALL_FOR.push('kaicheng', 'qiyu', 'shougu', 'jiqi');
FL_STALL_N.push('開秤的鹽攤', '祭品攤', '香攤', '酒攤');
FL_STALL_T.push('秤台邊一筐一筐的粗鹽，一年一次的進貨價。每人限量。', '賣祭雞、淨水的攤子，獻在壇上用。', '撿骨師賣自己做的引魂香。', '伙頭開了幾罈祭旗酒，一年就今天。');
{ const U0 = useItem; useItem = function (idx) {
  const it = P.inv[idx];
  if (it && it.id === 'fl_hunxiang') { removeItem(idx, 1); log('你點了一支引魂香。煙是白的，一直往南邊飄。'); if (!corruptAdd(-1, '引魂香的煙')) log('身上沒有侵蝕，煙散了。'); UI.refresh(); return; }
  if (it && it.id === 'fl_qijiu') { const s = flS(); s.jiu = day(); s.jiuT = 0; }   // 吃的照舊，記下喝過
  return U0(idx);
}; }

/* ---------- 開秤 ---------- */
const FLC = { carry: 120, pay: 10, fat: 6, ss: 5, ssMax: 10 };
Object.assign(ODEF[O.FL_SSCALE], {
  use() { UI.info('秤台', `木板搭的秤台，吊著一桿大秤。鹽商一擔一擔上秤，過秤的唱著斤兩。${flOn('kaicheng') ? '\n便宜的粗鹽在秤台邊的攤子買；想賺工錢，撞鹽擔幫忙挑鹽。' : ''}`); },
  hint() { return { how: '撞上去', act: '看秤', t: '', st: '便宜粗鹽在秤台邊的攤子', off: false }; }
});
Object.assign(ODEF[O.FL_SALTLOAD], {
  use() {
    if (!flOn('kaicheng')) return UI.info('鹽擔', ODEF[O.FL_SALTLOAD].t);
    if (flDid('fl_carry')) return log('鹽你今天已經幫著挑過了。');
    actRing(FLC.carry, '挑鹽', () => { passTime(FLC.carry, { safe: 1, fat: FLC.fat }); if (S.over) return; flMark('fl_carry'); P.gold += FLC.pay; log(`你挑著鹽擔在鹽堆與秤台之間來回了 2 小時，肩膀磨紅了。過秤的數了 ${FLC.pay} 兩給你。`, 'good'); UI.refresh(); });
  },
  hint() { const on = flOn('kaicheng'), did = on && flDid('fl_carry'); return { how: '撞上去', act: '挑鹽', t: '2 小時', st: did ? '今天挑過了' : on ? `工錢 ${FLC.pay} 兩` : '', off: !on || did }; }
});
Object.assign(DEED, { fl_ssalt: { cls: 'evil', base: 1.5, charge: 'evade_tax' } }); DEED_N.fl_ssalt = '販私鹽';
const flSsLeft = () => { const s = flS(); return FLC.ssMax - (s.ss && s.ss.d === day() ? s.ss.n : 0); };
function flSsell() {
  const n = Math.min(countItem('salt'), flSsLeft());
  if (!flOn('kaicheng')) { this.line = '「收攤了。」'; return; }
  if (!n) { this.line = flSsLeft() ? '「沒鹽來湊什麼熱鬧。」' : '「今天收夠了。」'; return; }
  const s = flS(); if (!s.ss || s.ss.d !== day()) s.ss = { d: day(), n: 0 };
  takeItems('salt', n); s.ss.n += n; P.gold += n * FLC.ss; crime('fl_ssalt', { seenBy: spotted() });
  this.line = `「${n} 份，${n * FLC.ss} 兩。走吧，就當沒見過。」`; log(`你把 ${n} 份粗鹽倒給了私鹽販，拿了 ${n * FLC.ss} 兩。`, 'crime'); UI.refresh();
}

/* ---------- 祈雨 ---------- */
const FLQ = { aff: 3, rain: 25, qi: 10, days: 3, mins: 60 };
const flQyMul = () => (flQyBig() ? 2 : 1);
function flKuliuAff(n) { for (const e of S.ents) if (!e.dead && FL_KULIU.includes(e.def)) e.aff = Math.min(100, (e.aff || 0) + n); }
const flRainOdds = () => clamp(0.15 + profLv('zhufa') * 0.01, 0.15, 0.8);
const flZhu = () => (P.spells || []).some(id => SP[id] && SP[id].school === 'zhu');
const flRainWhy = () => (!flZhu() ? '要會祝術' : flS().rainY === flYear(S.t) ? '今年求過了' : (P.qi || 0) < FLQ.qi ? `氣不夠（要 ${FLQ.qi}）` : '');
function flOffer(kind) {
  const [id, k, what] = kind === 'w' ? ['fl_water', 'fl_qw', '一碗淨水'] : ['fl_hen', 'fl_qh', '一隻祭雞'];
  if (flDid(k)) return log('這個你今天已經獻過了。');
  if (!countItem(id)) return log(needItem(id, '壇邊的祭品攤賣') + '。', 'bad');
  takeItems(id, 1); flMark(k); const n = FLQ.aff * (kind === 'w' ? 1 : 2) * flQyMul(); flKuliuAff(n);
  log(`你把${what}獻在壇上，跟著村民磕了三個頭。枯柳村的人都看在眼裡（好感 +${n}）。`, 'good'); UI.refresh();
}
function flPray() {
  const w = flRainWhy(); if (w) return log(w + '。', 'bad');
  actRing(FLQ.mins, '求雨', () => {
    passTime(FLQ.mins, { safe: 1, fat: 4 }); if (S.over) return;
    const s = flS(); s.rainY = flYear(S.t); addQi(-FLQ.qi);
    const ok = window.FL_RAIN !== undefined ? !!window.FL_RAIN : rnd() < flRainOdds();
    gainProf('zhufa', ok ? 3 : 1);
    if (!ok) return log('你站上壇念了 1 小時的祝，氣都耗盡了。天上一絲雲也沒有，跪著的人一個一個散了。', 'bad');
    s.rain = { until: S.t + FLQ.days * 1440 }; WXT = -1; flKuliuAff(FLQ.rain);
    log('祝念到一半，西邊起了雲。先是一滴，然後整片落下來——跪著的人抬起頭，張著嘴接雨。枯柳村的人會記你一輩子。', 'good');
    if (typeof ev2Chron === 'function') ev2Chron(`枯柳村祈雨那天，${P.name || '一個外地人'}站上壇念祝，求來了三天雨。`);
    const ev = typeof droEv === 'function' && droEv();
    if (ev && ev.st < 3) {   // 旱年：算兩車水；祈雨那一段提早一天落雨
      ev.d.water += 2; ev.d.prayed++; if (droSt(ev) === 'pray') ev.sd = Math.min(ev.sd, day() - DRO.ST[2][2] + 1);
      evtLog('【旱年】鎮西北郊求來了雨，旱情鬆了一些。', 'good');
    }
    UI.refresh();
  });
}
// 偷壇上的供品（暗路）：一天一次
function flSteal() {
  if (flDid('fl_qsteal')) return log('壇上剩的都是空碗了。');
  flMark('fl_qsteal'); addItem('bread', 2, 1); addItem('meat', 1, 1);
  log('你趁大家磕頭，把壇上的饅頭與一塊供肉塞進了背包。', 'crime'); crime('steal', { seenBy: spotted(), value: 4 }); UI.refresh();
}
Object.assign(ODEF[O.FL_RALTAR], {
  use() {
    if (!flOn('qiyu')) return UI.info('祈雨壇', '土台上一碗清水，柳枝已經乾了。');
    const w = flRainWhy();
    UI.choice('祈雨壇', `土台上一碗清水、一束柳枝、三炷香。全村的人跪在壇前。${flQyBig() ? '\n旱了這些天，跪的人比往年多一倍。' : ''}`, [
      [`獻水（淨水一碗・好感 +${FLQ.aff * flQyMul()}）${flDid('fl_qw') ? '・今天獻過了' : ''}`, () => flOffer('w')],
      [`獻牲（祭雞一隻・好感 +${FLQ.aff * 2 * flQyMul()}）${flDid('fl_qh') ? '・今天獻過了' : ''}`, () => flOffer('h')],
      [`站上壇求雨（1 小時・氣 ${FLQ.qi}・成數 ${Math.round(flRainOdds() * 100)}%）${w ? '・' + w : ''}`, flPray],
      [`偷壇上的供品${flDid('fl_qsteal') ? '・拿過了' : ''}`, flSteal], ['離開']]);
  },
  hint() { const on = flOn('qiyu'); return { how: '撞上去', act: '獻水・獻牲・求雨', t: '', st: on ? '枯柳村的人記你的好' : '', off: !on, need: on && !countItem('fl_water') && !countItem('fl_hen') ? needItem('fl_water', '壇邊的祭品攤賣') : '' }; }
});
// 求來的雨：這張圖（鎮西北郊；r.m 有寫就是那張圖，旱年在灰窯原求的）接下來幾天下雨
const flRainHere = (t) => { const r = S && S.fl && S.fl.rain; return !!(r && mapId() === (r.m || 'xibei') && (t === undefined ? S.t : t) < r.until && (t === undefined ? S.t : t) >= r.until - FLQ.days * 1440); };
{ const W0 = SHL_TIME.weatherHere; SHL_TIME.weatherHere = function (t, loc) { return !loc && flRainHere(t) ? 'rain' : W0.apply(this, arguments); }; }
{ const A0 = SHL_TIME.weatherAt; SHL_TIME.weatherAt = function (a, b) { return b === undefined && flRainHere(a) ? 'rain' : A0.apply(this, arguments); }; }

/* ---------- 收骨祭 ---------- */
Object.assign(DEED, { fl_bury: { cls: 'good_light', base: 0.5 } }); DEED_N.fl_bury = '安葬無名骨';
Object.assign(ODEF[O.FL_BTOWER], {
  use() { UI.info('骨塔', `枯枝與骨頭一層一層疊成的塔，${flOn('shougu') ? '從底下燒起來了，火舌舔著一塊塊白骨。撿骨師們圍坐在火邊，誰也不說話。\n身上沒記號的軍牌交給老撿骨師，他會找到對得上的骨一起燒。' : '還沒點火。'}`); },
  hint() { return { how: '撞上去', act: '看骨塔', t: '', st: '軍牌交給老撿骨師', off: false }; }
});
const flTags = () => P.inv.filter(it => it.id === 'dogtag' && !it.st).reduce((n, it) => n + it.n, 0);
function flBgive() {
  const n = flTags(); if (!flOn('shougu')) { this.line = '「火熄了，明年再來。」'; return; }
  if (!n) { this.line = '「帶回來的軍牌呢？沒記號的才算無主的骨。」'; return; }
  for (let i = P.inv.length - 1; i >= 0; i--) { const it = P.inv[i]; if (it.id === 'dogtag' && !it.st) removeItem(i, it.n); }
  DEED.fl_bury.base = 0.5 * n; lawDeed('fl_bury', true);   // 一具一點（每天的善上限照 law.js）
  if (typeof nhSt === 'function') { nhSt().tags += n; if (typeof nhPlaqueSprite === 'function') nhPlaqueSprite(); }   // 木牌上的編號跟著加
  this.line = `「${n} 個。」他把軍牌一塊一塊掛在骨塔上，火一下子竄高了。`; log(`你把 ${n} 塊軍牌交給老撿骨師，跟著對得上的骨一起燒了。`, 'good'); UI.refresh();
}
// 墳的來歷：一年一條，指向窯外墳場一座還沒動過、陪葬不薄的墳（grave.js 的墳與陪葬）
function flTale() {
  const s = flS(), y = flYear(S.t);
  if (s.clueY === y) { this.line = '「今年說過了。明年再來聽。」'; return; }
  const L = graveRecs().filter(r => !r.rec.dug);
  if (!L.length) { this.line = '「窯外那片墳，都叫人挖空了。」'; return; }
  for (const r of L) if (!r.rec.loot) r.rec.loot = rollLoot(r);
  const r = L.reduce((a, b) => (lootVal(b.rec.loot) > lootVal(a.rec.loot) ? b : a));
  if (lootVal(r.rec.loot) < GV.TIER[0]) r.rec.loot.push({ id: 'relic_mid', n: 1, st: r.kin ? 'family' : 'tomb' });
  r.rec.probed = 1; s.clueY = y; s.clue = [r.x, r.y];
  const where = r.kind === 'nameless' ? `籬笆西邊${r.x === 48 ? '第一' : '第二'}排木牌墳，從北數來第 ${graveRecs().filter(q => q.kind === 'nameless' && q.x === r.x && q.y <= r.y).length} 座`
    : r.kind === 'bb' ? `新墳裡${r.g.n}那一座` : `南邊那排，${(r.text || '').split('\n')[0] || '沒有碑的那座小墳'}`;
  this.line = `（火光照著他的臉）「灰窯鎮窯外的墳場，${where}。下葬那年，家裡往棺裡塞了不少東西。」`;
  log(`老撿骨師講了一座墳的來歷：窯外墳場${where}，陪葬${gvTier(r)}。`, 'crime'); UI.refresh();
}

/* ---------- 祭旗 ---------- */
const FLJ = { rep: 3, gold: 20, food: 3, hit: 0.05 };
function flJiqi(kind) {
  if (flDid('fl_jq')) return log('你今天已經到過祭桌前了。');
  if (kind === 'roll') return actRing(60, '祭旗', () => {
    passTime(60, { safe: 1 }); if (S.over) return; flMark('fl_jq'); facRep('dawn', FLJ.rep, '祭旗到場'); milLed('祭旗到場');
    log('百夫長把酒灑在旗杆下，全營齊喊三聲。你站在隊列裡，跟著舉刀。', 'good'); UI.refresh();
  });
  if (kind === 'gold') { if (P.gold < FLJ.gold) return log('銀兩不夠。', 'bad'); P.gold -= FLJ.gold; }
  else { if (countItem('ration') < FLJ.food) return log(needItem('ration') + `（要 ${FLJ.food} 份）。`, 'bad'); takeItems('ration', FLJ.food); }
  flMark('fl_jq'); facRep('dawn', kind === 'gold' ? 2 : 1, '祭旗捐'); log(`你把${kind === 'gold' ? ` ${FLJ.gold} 兩` : ` ${FLJ.food} 份乾糧`}放上祭桌，軍需官在冊子上記了你的名字。`, 'good'); UI.refresh();
}
function flJiuSteal() {
  if (flDid('fl_jsteal')) return log('剩下的酒罈都在百夫長眼皮底下。');
  flMark('fl_jsteal'); addItem('fl_qijiu', 1, 1); log('你趁全營喊號，從祭桌底下摸走了一罈祭旗酒。', 'crime'); crime('steal', { seenBy: spotted(), value: 5 }); UI.refresh();
}
Object.assign(ODEF[O.FL_QTABLE], {
  use() {
    if (!flOn('jiqi')) return UI.info('祭桌', '祭桌收了，桌腳下還有一灘酒漬。');
    const did = flDid('fl_jq') ? '・今天到過了' : '';
    UI.choice('祭桌', '長桌上擺著酒罈、豬頭與一碗血。百夫長站在點將台上，全營列在校場上。', [
      [`到場祭旗（1 小時・破曉聲望 +${FLJ.rep}）${dawnIn() ? did : '・在役的破曉兵才能列隊'}`, () => (dawnIn() ? flJiqi('roll') : log('在役的破曉兵才能列隊。', 'bad'))],
      [`捐 ${FLJ.gold} 兩（破曉聲望 +2）${did}`, () => flJiqi('gold')],
      [`捐 ${FLJ.food} 份乾糧（破曉聲望 +1）${did}`, () => flJiqi('food')],
      [`從桌底摸一罈酒${flDid('fl_jsteal') ? '・拿過了' : ''}`, flJiuSteal], ['離開']]);
  },
  hint() { const on = flOn('jiqi'); return { how: '撞上去', act: dawnIn() ? '到場祭旗' : '捐錢糧', t: '', st: on ? '破曉聲望' : '', off: !on }; }
});
// 祭旗酒：喝過之後的第一波獸潮，命中 +5%
function flJiuOn() { const s = S && S.fl; return !!(s && s.jiu && s.jiuT && typeof tideOn === 'function' && tideOn() && S.tide.start === s.jiuT); }
{ const H0 = hitChance; hitChance = function () { return Math.min(0.98, H0() + (flJiuOn() ? FLJ.hit : 0)); }; }
{ const S0 = flSettle; flSettle = function () {
  S0(); const s = flS();
  if (s.jiu && !s.jiuT && typeof tideOn === 'function' && tideOn() && S.tide.start >= s.jiu) { s.jiuT = S.tide.start; log('獸潮來了。你想起那碗祭旗酒，手心一熱。', 'good'); }
}; }

/* ---------- 輪盤 ---------- */
Object.assign(HB, { fl_ssell: ['salt', '賣私鹽'], fl_bgive: ['dogtag', '交骨'], fl_btale: ['scroll', '墳的來歷'] });
WK_TALK.push((e) => {
  const d = e.def;
  if (d === 'fl_ssm') return [{ act: 'fl_ssell', label: '把鹽倒給他', extra: `${FLC.ss} 兩一份・今天還收 ${flSsLeft()} 份・販私鹽`, cls: 'crime', dis: !countItem('salt') || !flSsLeft() }];
  if (d === 'fl_bpold') { const n = flTags(), told = flS().clueY === flYear(S.t);
    return [{ act: 'fl_bgive', label: '交軍牌安葬', extra: n ? `沒記號的 ${n} 塊・一塊一點善名` : '身上沒有無主的軍牌', dis: !n },
      { act: 'fl_btale', label: '聽墳的來歷', extra: told ? '今年聽過了' : '一年一條・窯外墳場', cls: 'crime', dis: told }]; }
  return [];
});
Object.assign(WK_ON, { fl_ssell() { flSsell.call(this); }, fl_bgive() { flBgive.call(this); }, fl_btale() { flTale.call(this); } });

/* ---------- 說明頁「各地的節」 ---------- */
const FL_HELP2 = [
  ['開秤', `鹽井村，春 12 日。秤台邊粗鹽 1 兩（限 10 份）；撞鹽擔挑鹽，工錢 ${FLC.pay} 兩。井邊鹽攤休市。暗路：村西屋後的私鹽販 ${FLC.ss} 兩收鹽`],
  ['祈雨', `枯柳村，夏 18 日（旱年提前）。撞壇獻水、獻牲得好感；會祝術的可求雨（看熟練）：成了下三天雨、全村好感大加。暗路：偷供品`],
  ['收骨祭', '撿骨師營地，秋 28 日 16 時起。軍牌交老撿骨師安葬（一塊一點善名）；引魂香侵蝕 −1。暗路：聽墳的來歷（盜墓線索）'],
  ['祭旗', `破曉營校場，春 12 日 06–12 時。在役的到祭桌祭旗（聲望 +${FLJ.rep}），平民捐錢糧；祭旗酒：下一波獸潮命中 +5%。暗路：摸祭桌的酒`]
];
