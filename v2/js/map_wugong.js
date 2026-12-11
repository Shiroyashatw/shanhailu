'use strict';
/* 第 34 批 TG 霧宮（飲霧宗總壇，室內圖 wugong）：崑崙丘最西的血霧裡。霧邊一處入口，霧裡隱約的樓閣輪廓、飛簷如刀；入口外是霧客營（無燈無火，只有靜靜站著的人）。
 * 進霧宮要過血霧：沒有霧客給的霧引，霧把你推回來（熟客、門人免）；帶著霧引，血霧也不再逼退你。
 * 裡頭：霧門廳、白紗長廊、空蕩的大殿、紗門後的宗主座、西廂釀霧房、東廂霧池。靜、慢、冷；室內也有紅霧在流，看得近（4–6 格，一陣一陣變）。
 * 待在宮裡侵蝕慢慢累積（每 3 小時 +1；門人、喝了霧釀不算）。框架在 lair_sf.js，畫在 art_wugong.js。
 * 談：收霧晶、賣霧釀（6 小時紅霧不侵蝕，喝下去侵蝕 +1）、霧丹、霧紗；入宗（飲一盞霧：侵蝕 +2）；學釀霧釀；髒活（採血、往破曉的火盆撒霧灰）。
 * 招牌「坐霧」：門人找宗主，坐六個時辰，選一門霧系的本事（霧息、霧身、霧刃），代價是侵蝕 +3，而且侵蝕的底永久墊高 3（怎麼清都清不到底以下）。
 * 存檔 S.wg3 = { sit {xi, shen, ren}, floor 墊高的底, wine 霧釀到幾時, cor 宮裡累積 }；交情、翻臉、端掉照 S.sfl.wugong。
 * 打：霧客（打著打著化進霧裡，換個地方冒出來）、紗衛、宗主絳雲。測試鉤：window.WG3_FADE（數字＝化霧那一擲）。 */
const WG3 = { join: 2, teach: 25, sit: 3, sitH: 6, wineH: 6, inRate: 180, veil: 0.5 };
const wg3S = () => { const d = { sit: {}, floor: 0, wine: 0, cor: 0 }; if (!S.wg3) S.wg3 = d; for (const k in d) if (S.wg3[k] === undefined) S.wg3[k] = d[k]; return S.wg3; };
const wg3Has = (k) => !!(S && S.wg3 && S.wg3.sit[k]);
const wg3Mist = () => S && (mapId() === 'wugong' || (mapId() === 'kunlun' && klMistLv(P.x, P.y) >= 1));

/* ---------- 東西 ---------- */
SHL_DATA.BASES.wg3_veil = { name: '霧紗', slot: 'head', g: '紗', ic: 'wg3_veil', ac: 'light', wt: 0, armor: 0, val: 60, plain: true, reg: 'kl', desc: '垂到肩的白紗帷帽。戴著時紅霧的侵蝕累積減半。' };
Object.assign(ITEMS, {
  wg3_wine: { n: '霧釀', t: 'drug', v: 26, w: 0, ic: 'wg3_wine', desc: '細頸白瓷瓶，裡頭是霧晶泡出來的紅。喝了 6 小時內紅霧不侵蝕你；可喝下去那一口，侵蝕先記一筆（+1）。' },
  wg3_lead: { n: '霧引', t: 'goods', v: 10, w: 0, ic: 'wg3_lead', desc: '一顆紅線拴著的霧晶丸，含在舌下。帶著它，血霧不逼退你；進霧宮的門要交出去。' },
  wg3_veil: { n: '霧紗', t: 'gear', v: 60, w: 0, ic: 'wg3_veil', slot: 'head', armor: 0, ac: 'light', desc: '垂到肩的白紗帷帽。戴著時紅霧的侵蝕累積減半。' },
  wg3_ash: { n: '霧灰', t: 'quest', v: 0, w: 0, ic: 'wg3_ash', desc: '一小包暗紅的灰。撒進火裡，火就驅不了霧。' },
  wg3_dan: { n: '霧丹', t: 'potion', v: 20, w: 0, ic: 'wg3_dan', heal: 45, corrupt: 1, desc: '霧凝成的丹。生命 +45，可吞下去，侵蝕 +1。' }
});
Object.assign(SHL_DATA.ENEMIES, {
  wg3_ghost: { name: '霧客', g: '霧', lv: 60, hp: 66, dmg: [10, 14], spd: 12, armor: 2, pat: ['atk', 'corrupt', 'atk', 'guard'] },
  wg3_guard: { name: '紗衛', g: '紗', lv: 62, hp: 80, dmg: [11, 15], heavy: [24, 30], spd: 13, armor: 3, pat: ['atk', 'bleed', 'charge', 'atk'], silver: [12, 22] },
  wg3_lord: { name: '絳雲', g: '絳', lv: 72, hp: 150, dmg: [10, 14], spd: 12, armor: 3, pat: ['chant', 'atk', 'corrupt', 'atk', 'guard'], spell: { name: '霧吞', dmg: [20, 26], corrupt: 2 }, silver: [50, 80], boss: true }
});
Object.assign(FOE_SPR, {
  wg3_ghost: { zz: 'wg3_ghost' },
  wg3_guard: { head: 'veil', hat: '#e8dce0', hair: '#1a1012', skin: 0, body: 'gown', cloth: '#e8dce0', trim: '#a01a2a', hand: 'sword', build: 'thin' },
  wg3_lord: { head: 'veil', hat: '#a01a2a', hair: '#1a1012', skin: 0, body: 'silk', cloth: '#a01a2a', trim: '#e8dce0', build: 'thin' }
});
Object.assign(THREAT, { wg3_ghost: ['「……你也……渴嗎……」', '（他笑了，嘴裡吐出一口紅霧）'], wg3_guard: ['「宗主在睡。別吵。」', '「紗後頭，不許看。」'], wg3_lord: ['「你喝過霧嗎？……喝一口吧。」', '「這張臉……很久沒人見過了。」'] });
// 霧客打著打著化進霧裡，換個地方冒出來：那一下砍不到
{ const FA0 = foeAct; foeAct = function (e) {
  if (e.mon === 'wg3_ghost' && !e.dead && (typeof window.WG3_FADE === 'number' ? window.WG3_FADE : rnd()) < .3) {
    const c = []; for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) { const x = e.x + dx, y = e.y + dy; if ((dx || dy) && passable(x, y, e) && !entAt(x, y) && !(P.x === x && P.y === y)) c.push([x, y]); }
    if (c.length) { const [x, y] = pick(c); e.x = x; e.y = y; e.wg3F = S.t + 2; UI.float(x, y, '化霧', '#e8a0a8'); log('霧客化進霧裡，又從另一頭冒了出來。', 'bad'); return true; }
  }
  return FA0(e);
}; }
{ const ST0 = strike; strike = function (e, o) { if (e && e.wg3F > S.t) { UI.float(e.x, e.y, '落空', '#e8a0a8'); log('你一下砍進霧裡，什麼也沒碰到。'); return 0; } return ST0(e, o); }; }

/* ---------- 霧的事：霧釀、霧紗、坐霧的三門本事、侵蝕墊底 ---------- */
{ const KM0 = klMistMul; klMistMul = function () { const s = S.wg3; return KM0() * (s && s.wine > S.t ? 0 : 1) * (P.eq && P.eq.head === 'wg3_veil' ? WG3.veil : 1) * (wg3Has('xi') ? 0.5 : 1); }; }
{ const DC0 = dodgeChance; dodgeChance = function () { return DC0() + (wg3Has('shen') ? (wg3Mist() ? 0.2 : 0.12) : 0); }; }
{ const W0 = weaponDmg; weaponDmg = function () { const r = W0(); if (!wg3Has('ren')) return r; const b = Math.floor((P.corrupt || 0) / 3); return [r[0] + b, r[1] + b]; }; }
{ const CA0 = corruptAdd; corruptAdd = function (n, why) {
  const fl = (S && S.wg3 && S.wg3.floor) || 0;
  if (n < 0 && fl && (P.corrupt || 0) + n < fl) { n = Math.min(0, fl - (P.corrupt || 0)); if (!n) { log('侵蝕清到一處就不動了：那是坐霧墊下去的底。', 'bad'); return 0; } }
  return CA0(n, why);
}; }
{ const U0 = useItem; useItem = function (idx) {
  const it = P.inv[idx]; if (!it || it.id !== 'wg3_wine') return U0(idx);
  removeItem(idx, 1); wg3S().wine = S.t + WG3.wineH * 60; passTime(2, { w: actW('item') });
  log(`你喝下一瓶霧釀。冷的，甜的，一路涼到肚子裡。${WG3.wineH} 小時內紅霧不侵蝕你。`, 'good'); corruptAdd(1, '霧釀喝下去'); UI.refresh();
}; }
{ const CT0 = campTags; campTags = function () {
  let t = CT0(); if (!S || !S.wg3) return t; const s = S.wg3;
  if (s.wine > S.t) t += `<span class="tag" style="color:#e8a0a8"${tipAt('wg3wine')}>霧釀・${tDur(s.wine - S.t)}</span>`;
  if (s.floor) t += `<span class="tag" style="color:#c84a5a"${tipAt('wg3floor')}>霧底 ${s.floor}</span>`;
  return t;
}; }
{ const KT0 = TIPS.klmist; TIPS.klmist = () => { const r = KT0(); if (S.wg3 && S.wg3.wine > S.t) r.now = `喝了霧釀：紅霧不侵蝕你（還有 ${tDur(S.wg3.wine - S.t)}）。`; return r; }; }
TIPS.wg3wine = () => ({ t: '霧釀', what: '喝了霧釀：紅霧不侵蝕你。', now: `還有 ${tDur(S.wg3.wine - S.t)}。`, fix: '' });
TIPS.wg3floor = () => ({ t: '坐霧墊下的底', what: `在霧宮坐過霧：侵蝕清不到 ${S.wg3.floor} 以下。`, now: ['xi', 'shen', 'ren'].filter(wg3Has).map(k => WG3_SIT[k].n + '：' + WG3_SIT[k].d).join('\n'), fix: '' });
const WG3_SIT = {
  xi: { n: '霧息', d: '紅霧的侵蝕累積減半（崑崙丘、霧宮裡）。' },
  shen: { n: '霧身', d: '閃避 +12%；在紅霧裡 +20%。' },
  ren: { n: '霧刃', d: '出手的傷害加上侵蝕的三分之一。' }
};
function wg3Sit(k) {
  const s = wg3S(); if (s.sit[k]) return '「這一門，你已經喝過了。」';
  if (!passTime(WG3.sitH * 60, { safe: 1 })) return '「你醒了。下回再坐。」';
  s.sit[k] = 1; s.floor += WG3.sit; corruptAdd(WG3.sit, '坐了 6 小時的霧');
  facRep('yinwu', 2, '坐霧'); log(`你學會了〈${WG3_SIT[k].n}〉：${WG3_SIT[k].d}侵蝕的底永久墊高到 ${s.floor}。`, 'good'); UI.float(P.x, P.y, WG3_SIT[k].n, '#e8a0a8'); UI.refresh();
  return '「……醒啦？霧在你身子裡了。它不會走的。」';
}

/* ---------- 人：宗主、知客、釀霧師、收晶的、坐霧的師姊；兩個喝霧的霧客。外面霧客營四個 ---------- */
const WG3_SAY = {
  lord: ['……外面……還是那一年嗎？', '霧是酒。喝醉了，就不老。', '別掀紗。掀了，你就看見你自己。', '你來晚了。……晚多少，我也記不得了。', '無夢坐得最久。她最乖。', '外頭的火盆……還點著嗎？點著，就有人怕。', '我不催。霧宮裡，等是最輕的事。', '你身上帶著時辰。放下吧。'],
  host: ['……客人……來了啊。', '喝一盞……就是自己人了。', '慢慢走。霧宮裡，沒有人趕路。', '上回你來……也是穿這雙鞋啊。', '門口那四位……站了多久了呢。', '霧釀要等醉不醒醒著……很難得啊。', '你的位子……一直空著啊。'],
  brew: ['霧晶兩顆、酒一壺……泡三天……三天是多久呢……', '霧釀只給熟客。生人喝了……會哭。', '……醉……不醒……', '沙棠果泡的酒……人喝了會浮起來……浮起來好嗎……', '霜葉嫌我泡得慢。晶在罈裡……也在睡。', '一罈……兩罈……第三罈是誰喝的……'],
  gem: ['霧晶……有多少，收多少。', '破曉的人點火盆……火，好吵。', '你身上……有霧的味道。好聞。', '一顆二十二兩。成色好的……我多聞一下。', '醉不醒泡一罈要三天。我等得起，晶等不起。', '你走過血霧牆了？……讓我聞聞你的袖子。'],
  sister: ['我坐了……三十年？還是三天？', '坐霧，要先把自己倒空。', '拜裂教的人……只會跪……不會喝。', '我以前也點過火盆。……在哪裡點的呢。', '有個姓謝的……縫旗縫得很歪。', '你坐下來……不用說話。霧會替你說。'],
  out: []
};
const WG3_LOOK = {
  lord: { head: 'veil', hat: '#a01a2a', hair: '#1a1012', skin: 0, body: 'silk', cloth: '#a01a2a', trim: '#e8dce0', build: 'thin' },
  host: { head: 'bun', hair: '#1a1012', skin: 0, body: 'gown', cloth: '#e8dce0', trim: '#c84a5a', hairpin: '#c84a5a', hand: 'lantern' },
  brew: { head: 'topknot', hair: '#8a7a7a', skin: 1, body: 'robe', cloth: '#a89094', trim: '#6a2a30', hand: 'bowl', build: 'stout', beardStyle: 'long', wrinkle: 1 },
  gem: { head: 'long', hair: '#e8dce0', skin: 0, body: 'dress', cloth: '#b8a0a4', trim: '#8a2a34', hand: 'fan' },
  sister: { head: 'twin', hair: '#2a1a20', skin: 0, body: 'robe', cloth: '#e8dce0', trim: '#a01a2a', build: 'tall' },
  ghost: { zz: 'wg3_ghost' }
};
LW_REG.wugong = { c: ['#e8dce0', '#b8a0a4', '#a89094', '#a01a2a'], p: ['#4a2a30', '#2a1a20'], y: ['#e8dce0', '#a01a2a'], h: [], b: [], neat: 1 };
const WG3_NPCS = [
  { id: 'wg3_lord', n: '宗主・絳雲', role: '飲霧宗宗主', job: 'priest', temper: 'proud', lvl: 10, look: WG3_LOOK.lord, pos: [28, 5], sched: [[0, 28, 5, 0]], lines: WG3_SAY.lord, foe: 'wg3_lord', boss: 1 },
  { id: 'wg3_host', n: '知客・素帷', role: '霧宮知客', job: 'trader', temper: 'mild', lvl: 6, look: WG3_LOOK.host, pos: [26, 35], sched: [[0, 26, 35, 1]], lines: WG3_SAY.host, foe: 'wg3_guard' },
  { id: 'wg3_brew', n: '釀霧師・醉不醒', role: '飲霧宗釀霧師', job: 'craft', temper: 'quiet', lvl: 6, look: WG3_LOOK.brew, pos: [8, 26], shop: 'wg3_sell', sched: [[0, 8, 26, 1]], lines: WG3_SAY.brew, foe: 'wg3_guard' },
  { id: 'wg3_gem', n: '收晶的・霜葉', role: '霧宮收霧晶的', job: 'trader', temper: 'stingy', lvl: 6, look: WG3_LOOK.gem, pos: [40, 23], shop: 'wg3_shou', jobs: ['blood'], sched: [[0, 40, 23, 0]], lines: WG3_SAY.gem, foe: 'wg3_guard' },
  { id: 'wg3_sister', n: '師姊・無夢', role: '飲霧宗坐霧的師姊', job: 'priest', temper: 'quiet', lvl: 8, look: WG3_LOOK.sister, pos: [46, 24], jobs: ['ash'], sched: [[0, 46, 24, 1]], lines: WG3_SAY.sister, foe: 'wg3_guard' }
].concat([[1, 16, 14, ['……甜的。', '……再一盞。', '（他捧著盞。盞是空的，他還在喝。）']], [2, 40, 14, ['（他哼一支很舊的軍歌，只哼前兩句。）', '……那一年的雪，是白的。', '……我叫什麼來著。']]].map(([i, x, y, L]) => ({ id: 'wg3_g' + i, n: '霧客', role: '霧宮裡喝霧的人', job: 'none', temper: 'quiet', lvl: 6, look: WG3_LOOK.ghost, pos: [x, y], sched: [[0, x, y, 2]], lively: 1,
  lines: L, mute: '霧客沒看你。他捧著一盞紅霧，慢慢地喝。', foe: 'wg3_ghost' })));
for (const d of WG3_NPCS) { DEF[d.id] = Object.assign({ map: 'wugong', sfl: 'wugong', brave: 1, fence: 1, lookAsIs: 1 }, d); AFF_GIFT[d.id] = GIFT_JOB.drifter; }
// 熟了之後：一樣溫柔，只是更近一點
const WG3_WARM = { wg3_lord: ['孩子，坐近一點。', '你每回來，霧都溫一點。', '別走那麼快。外頭的你，會老。'],
  wg3_host: ['熟客啊……你的盞，我替你溫著。', '你不在的時候……我也替你擺了一雙筷子。', '你喝過的那一盞……我記得是第七盞啊。'],
  wg3_brew: ['你醒著的時候來……我也醒著。', '這罈……是替你泡的。三天……還是三年……', '你喝了不會哭。……你已經不是生人了。'],
  wg3_gem: ['你的晶，我給你多算一兩。別說出去。', '你身上的霧……跟我的一樣了。好聞。', '下回帶濃一點的來。……我想聞那邊。'],
  wg3_sister: ['你坐的樣子……像我剛來的時候。', '我想起來了……我點火盆的地方，叫崑崙營。', '你走了，我會記得你嗎……會的吧。'] };
for (const id in WG3_WARM) DEF[id].warm = WG3_WARM[id];
// 霧客營（崑崙丘上）：引路的霧客給霧引，其他三個只站著
const WG3_GY = 64, WG3_GX = Math.ceil(klWallX(WG3_GY)), WG3_OUT = [WG3_GX + 1, WG3_GY];
const WG3_CAMP = [[WG3_GX + 4, 61, 'thin', 'fan'], [WG3_GX + 6, 66, 'tall', ''], [WG3_GX + 8, 62, 'stout', ''], [WG3_GX + 5, 68, '', 'bowl']];
// 霧客營四個人各一種不對勁：引路的像早就認識你、一個學你剛說的話、一個只在你走開以後開口（撞他只會讓開）、一個在數數
const WG3_KL = [['……要進去？……拿一顆霧晶來換霧引。', '沒有霧引……霧會把你推回來的。', '……你上回也站在這裡。站得一樣。'],
  ['……交談。', '……交談？……交談。', '（他動了動嘴，慢半拍，學你剛才的口型。）', '……只是路過。……只是路過。'],
  ['……鞋帶鬆了。', '……左肩上有東西。別回頭。', '……你的影子，比你慢。'],
  ['……三百九十九。', '……四百。', '……四百零一。', '……少了一個。三百九十八。']];
WG3_CAMP.forEach(([x, y, build, hand], i) => {
  const look = { head: 'veil', hat: '#e8dce0', hair: '#1a1012', skin: 0, body: 'robe', cloth: ['#b8a0a4', '#e8dce0', '#a89094', '#c8b0b4'][i], trim: '#a01a2a' };
  if (build) look.build = build; if (hand) look.hand = hand;
  DEF['wg3_k' + i] = { id: 'wg3_k' + i, n: i ? '霧客' : '引路的霧客', role: '霧客營的霧客', job: 'drifter', temper: 'quiet', lvl: 8, per: 3, map: 'kunlun', lookAsIs: 1, brave: 1, look, pos: [x, y], sched: [[0, x, y, 0]],
    lines: WG3_KL[i], mute: i === 2 ? '霧客側身讓開，一個字也沒說。你走過去幾步，才聽見背後有聲音。' : undefined };
});
const wg3Pass = () => { const s = S && S.sfl && S.sfl.wugong; return !!(countItem('wg3_lead') || (s && !s.war && (s.join || repOf('yinwu') >= SFLC.regular))); };
{ const to0 = talkOpts; talkOpts = function (e, sub, atk) {
  const o = to0(e, sub, atk); if (sub || e.def !== 'wg3_k0') return o;
  const tr = sflTier('wugong'), war = tr < 0;
  o.splice(Math.max(0, o.length - 1), 0, { act: 'wg3_lead', label: '要一顆霧引', extra: war ? '他不理你' : tr >= 1 ? '熟客白給' : countItem('kl_mistgem') ? '霧晶 1 顆換' : '要一顆霧晶', dis: war || (tr < 1 && !countItem('kl_mistgem')) });
  return o;
}; }
{ const ip0 = interactPanel; interactPanel = function (e, line) {
  ip0(e, line); if (!HEAD || HEAD.e !== e || e.def !== 'wg3_k0') return;
  HEAD.on.wg3_lead = function () {
    const tr = sflTier('wugong'); if (tr < 0) return;
    if (tr < 1) { if (!countItem('kl_mistgem')) return; takeItems('kl_mistgem', 1); facRep('yinwu', 0.5, '換霧引', 1); }
    addItem('wg3_lead', 1); UI.refresh(); this.line = '他從袖子裡摸出一顆拴紅線的丸子，放進你手心：「……含著。霧就認得你。」';
  };
}; }
Object.assign(HB, { wg3_lead: ['wg3_lead', '霧引'], wg3_join: ['wg3_cup', '入宗'], wg3_sit: ['wg3_dan', '坐霧'], wg3_teach: ['wg3_wine', '學手藝'], wg3_ask: ['ui_rumor', '問'], sflj_blood: ['beast_blood', '採血'], sflj_ash: ['wg3_ash', '撒霧灰'] });
HB.wg3_join = ['wg3_wine', '入宗'];

/* ---------- 店：釀霧房（醉不醒）、收晶的（霜葉） ---------- */
SHOPS.wg3_sell = { n: '霧宮釀霧房', buys: [], stock: [['wg3_wine', 3, 30], ['wg3_dan', 4, 24], ['wg3_veil', 1, 60]], sflNeed: { wg3_wine: 1, wg3_veil: 1 } };
SHOPS.wg3_shou = { n: '霧宮收晶處', buys: [], only: ['kl_mistgem'], prices: { kl_mistgem: 22 }, stock: [] };
SHOP_CASH.wg3_sell = 60; SHOP_CASH.wg3_shou = 240;

/* ---------- 勢力卡與見聞 ---------- */
facOpen('yinwu', { col: '#c84a5a', emblem: WG3_EMB,
  perks: [[SFLC.regular, 'ui_coin', '熟客', '霧客白給霧引；紗門讓你過、見得到宗主；醉不醒肯賣霧釀與霧紗；知客肯讓你入宗。']],
  how: [['ui_coin', '在霧宮買賣'], ['ui_quest', '辦活 +2'], ['ui_coin', '霧晶換霧引']] });
SHL_LORE.CODEX.c_sfl_wg3 = { cat: '地理', title: '霧宮', text: '崑崙丘最西的血霧裡，霧淡的時候看得見一層層的飛簷，薄得像刀。飲霧宗的總壇：門外的霧客不點燈、不生火，只是站著。宮裡的人把紅霧當酒喝，說話像夢話。宗主絳雲很久沒人見過正臉。' };

/* ---------- 登記進三巢的框架 ---------- */
SFL.wugong = {
  n: '霧宮', fac: 'yinwu', map: 'wugong', out: ['kunlun', WG3_OUT[0], WG3_OUT[1]], inside: [28, 37], lore: 'c_sfl_wg3',
  t: {
    near: '血霧裡站著幾個人，一動不動，不點燈也不生火。他們身後的霧裡，隱約是一層層的飛簷。這是飲霧宗的地盤。',
    war: '霧客營空了。霧門開著一道縫，裡頭一點聲音也沒有。', razed: '霧門倒在地上。霧從門洞裡一直往外流，流不完似的。',
    enter: '門在你身後無聲地合上。白紗一層一層，紅霧從紗後頭流過來。很靜，很冷。', inWar: '紗簾後頭，一個個人影慢慢轉過來。', inRazed: '霧宮空了。紗簾還在飄，可是紗後頭沒有人。',
    leave: '你從霧門出來。外面的血霧竟像是淡了些。',
    raze: '絳雲倒下了。紗帷落下來，底下是一張十五歲的臉，一下子老了五十年。霧宮端掉了。', noLearn: '案上一排細頸瓶。你不會釀，得先入宗，再找醉不醒學。'
  },
  rule: {
    text: (tr) => tr >= 1 ? '霧在你面前自己讓開一條路。' : '門前的霧牆上，一塊白玉牌：「飲霧宗・霧宮。無霧引者，霧不納。」\n（向霧客營引路的霧客拿霧引：一顆霧晶換一顆。進門交出去。）',
    shut: (tr) => tr === 0 && !countItem('wg3_lead') ? '你身上沒有霧引。霧不讓你過。' : '',
    label: (tr) => tr >= 1 ? '走進霧裡' : '交出霧引，走進霧裡',
    pay(tr) { if (tr === 0) { takeItems('wg3_lead', 1); log('你把霧引含在舌下。霧在你面前分開了一道縫。', 'sys'); } return true; }
  },
  war: [['wg3_ghost', 20, 12], ['wg3_ghost', 36, 12], ['wg3_ghost', 28, 18], ['wg3_guard', 24, 4], ['wg3_guard', 33, 4]],
  jobs: {
    blood: { n: '採血', kind: 'bring', need: ['beast_blood', 3], pay: 22, rep: 2, how: '帶三份獸血來', tier: 0,
      give: '「……血……三份。霧要喝一點紅的……才不會淡。」', wait: '「……三份……」', paid: '她把血一滴一滴倒進霧甕。甕口冒出來的霧，紅得更深了。' },
    ash: { n: '撒霧灰', kind: 'plant', item: 'wg3_ash', at: ['kunlun', 69, 30], pay: 55, rep: 3, deed: 'sfl_dirty', how: '撒進破曉最前線西門內的火盆', tier: 1,
      give: '「……火盆……好吵。把這包灰……撒進去。破曉營西門裡頭那一盆。」', wait: '「……灰還在你身上……」', paid: '「……安靜了。」她閉上眼睛，好像真的聽見了。',
      done: '你趁沒人看，把霧灰撒進火盆。火苗矮了一截，冒出一股紅煙。',
      after() { facRep('dawn', -3, '營裡的火盆被人撒了霧灰'); facRep('crow', -1, '替飲霧宗辦事'); } }
  },
  acts: ['wg3_join', 'wg3_sit', 'wg3_teach', 'wg3_ask'],
  opts(e, s, tr) {
    const o = [], id = e.def;
    if (id === 'wg3_host') o.push(s.join ? { act: 'wg3_join', label: '入宗', extra: '已經是宗裡的人', dis: true } : { act: 'wg3_join', label: '入宗', extra: tr < 1 ? '熟客才收' : `飲一盞霧・侵蝕 +${WG3.join}`, dis: tr < 1, cls: 'crime' });
    if (id === 'wg3_lord') {
      const n = ['xi', 'shen', 'ren'].filter(wg3Has).length;
      o.push({ act: 'wg3_sit', label: '坐霧', extra: tr < 2 ? '宗裡的人才坐' : n >= 3 ? '三門都坐過了' : `${WG3.sitH} 小時・侵蝕 +${WG3.sit}、底墊高 ${WG3.sit}`, dis: tr < 2 || n >= 3, cls: 'crime' });
      o.push({ act: 'wg3_ask', label: '問', extra: '宗主的夢話' });
    }
    if (id === 'wg3_brew') o.push({ act: 'wg3_teach', label: '學釀霧釀', extra: s.learn ? '學過了' : tr < 2 ? '宗裡的人才教' : `${WG3.teach} 兩`, dis: !!s.learn || tr < 2 });
    return o;
  },
  act(e, a, s) {
    if (a === 'wg3_ask') return pick(['「破曉的火……燒了三年了。霧沒有少一分。」', '「拜裂教的人跪在裂口邊……跪了一輩子，一口也沒喝到。」', '「鴉衛的人……來過。他們的眼睛，現在在我的甕裡。」']);
    if (a === 'wg3_join') {
      if (s.join) return '「……你已經喝過了。」';
      s.join = 1; corruptAdd(WG3.join, '飲了一盞紅霧'); facRep('yinwu', 3, '入宗'); UI.refresh(); log('你入了飲霧宗：霧門認得你了，不用再拿霧引。', 'crime');
      return '她捧來一盞紅霧。你喝下去，冷得牙關打顫。「……歡迎……回家。」';
    }
    if (a === 'wg3_sit') {
      UI.choice('坐霧', '宗主隔著紗：「……挑一門。坐下去，就起不來了……起來的，不是原來那個你。」\n（6 小時；侵蝕 +3，而且侵蝕的底永久墊高 3）\n\n' + Object.values(WG3_SIT).map(x => `${x.n}：${x.d}`).join('\n'),
        Object.keys(WG3_SIT).filter(k => !wg3Has(k)).map(k => [WG3_SIT[k].n, () => { const r = wg3Sit(k); say([e.x, e.y], r); }]));
      return '「……挑吧。」';
    }
    if (a === 'wg3_teach') {
      if (s.learn) return '「……學過了……吧？」';
      if (P.gold < WG3.teach) return `「……${WG3.teach} 兩……」`;
      P.gold -= WG3.teach; s.learn = 1; UI.refresh(); log('學會了釀霧釀：在釀霧房的案上做（霧晶 2、酒 1）。', 'good');
      return '「霧晶兩顆……酒一壺……泡到……你忘了為什麼泡。」';
    }
  },
  onWar() { if (S.maps && S.maps.kunlun) S.maps.kunlun.ents = S.maps.kunlun.ents.filter(e => !/^wg3_k/.test(e.def)); },
  raze(e) {
    facRep('dawn', 4, '端了霧宮'); facRep('crow', 3, '端了霧宮');
    if (e) { e.inv.push({ id: 'wg3_dan', n: 3 }, { id: 'wg3_wine', n: 2 }); e.gold += 70; }
  },
  dark: { amb: 95, tint: [42, 10, 18], glow: 'rgba(255,120,140,.14)' },
  fx(now, x0, y0, x1, y1) {   // 室內的紅霧：一條條淡紅的霧帶慢慢往東流，牆與人時隱時現
    for (let y = Math.max(0, y0); y <= Math.min(45, y1); y++) {
      const off = (now / 60 + y * 37) % 160, a = .1 + .08 * Math.sin(now / 1300 + y * .7);
      R(vg, `rgba(220,110,130,${a.toFixed(3)})`, Math.round(x0 * 16 - camx + off - 160), y * 16 - camy + 4, (x1 - x0 + 12) * 16, 7);
    }
  }
};
SFL_RX.wg3_wine = { lair: 'wugong', n: '釀霧釀', need: [['kl_mistgem', 2], ['wine', 1]], out: ['wg3_wine', 2], mins: 90, note: '霧晶兩顆、酒一壺，封在瓶裡讓霧慢慢化開。' };
// 撒霧灰：走到火盆邊就撒
SFL_TICKS.push(() => {
  const s = S.sfl && S.sfl.wugong, j = s && s.job; if (!j || j.k !== 'ash' || j.ok || P._away) return;
  const J = SFL.wugong.jobs.ash; if (mapId() !== J.at[0] || mdist(P, { x: J.at[1], y: J.at[2] }) > 1 || !countItem(J.item)) return;
  takeItems(J.item, 1); j.ok = 1; log(J.done, 'crime'); UI.refresh();
});
// 宮裡：侵蝕慢慢累積（門人、霧釀不算）；霧客營的人補上（翻臉後不補）
SFL_TICKS.push(() => {
  if (!S || P._away) return;
  if (mapId() === 'wugong') {
    const s = wg3S(), st = sflSt('wugong'); if (st.join && !st.war) return; if (s.wine > S.t) return;
    s.cor += 2 / WG3.inRate * (wg3Has('xi') ? .5 : 1) * (P.eq && P.eq.head === 'wg3_veil' ? WG3.veil : 1);
    if (s.cor >= 1) { s.cor -= 1; corruptAdd(1, '霧宮裡的紅霧滲進身子'); }
  } else if (mapId() === 'kunlun' && !(S.sfl && S.sfl.wugong && S.sfl.wugong.war) && !S.ents.some(e => e.def === 'wg3_k0')) {
    for (let i = 0; i < WG3_CAMP.length; i++) { const e = mkNpc(DEF['wg3_k' + i]); S.ents.push(e); }
  } else if (mapId() === 'kunlun' && S.sfl && S.sfl.wugong && S.sfl.wugong.war) S.ents = S.ents.filter(e => !/^wg3_k/.test(e.def) || e.dead);
});
// 帶著霧引（或熟客、門人）：血霧不逼退你
{ const T0 = MAPS.kunlun.tick; MAPS.kunlun.tick = function (o) {
  if (!S || !wg3Pass()) return T0(o);
  const had = 'KL_SHOVE' in window, s = window.KL_SHOVE; window.KL_SHOVE = 1;
  try { return T0(o); } finally { if (had) window.KL_SHOVE = s; else delete window.KL_SHOVE; }
}; }
// 室內看得近：4–6 格，一陣一陣地變
const wg3Sight = () => 4 + ((S.t / 10) | 0) % 3;
{ const DS0 = dunSee; dunSee = function () {
  if (sflHere() !== 'wugong') return DS0();
  const s = SFLC.sight, r = wg3Sight(); if (r !== WG3._ls) { WG3._ls = r; VIS_KEY = ''; } SFLC.sight = r; try { return DS0(); } finally { SFLC.sight = s; }
}; }
{ const DD0 = dunDark; dunDark = function () {
  if (sflHere() !== 'wugong') return DD0.apply(this, arguments);
  const s = SFLC.sight; SFLC.sight = wg3Sight(); try { return DD0.apply(this, arguments); } finally { SFLC.sight = s; }
}; }

/* ---------- 圖 ---------- */
function wg3Open() { if (CUR_MAP !== 'wugong') return; for (const x of [28, 29]) if (OB[K(x, 7)] === O.WG3_INNER) mapSet(K(x, 7), 0); }
function buildWugong() {
  const FL = G.WG3_FLOOR, MT = G.WG3_MAT;
  sflBlank(O.WG3_WALL, FL);
  sflRect(23, 33, 34, 38, FL);   // 霧門廳
  sflRect(27, 21, 30, 32, MT);   // 白紗長廊
  sflRect(12, 8, 45, 20, FL); sflRect(27, 8, 30, 20, MT);   // 大殿
  sflRect(22, 2, 35, 6, MT);   // 紗門後
  sflRect(13, 25, 26, 26, MT); sflRect(3, 22, 12, 31, FL);   // 西廂釀霧房
  sflRect(31, 25, 44, 26, MT); sflRect(38, 23, 41, 24, FL); sflRect(45, 22, 55, 31, FL);   // 東廂霧池
  for (let y = 24; y <= 29; y++) for (let x = 49; x <= 54; x++) { GR[K(x, y)] = G.WG3_POOL; OB[K(x, y)] = O.WG3_POOLB; }
  sflWide(28, 39, O.WG3_EXIT, 2); sflPut(28, 7, O.WG3_INNER, 0); sflPut(29, 7, O.WG3_INNER, 1);
  // 長廊：兩排細柱，三道紗簾
  for (let y = 22; y <= 31; y += 2) { sflPut(27, y, O.WG3_PILLAR); sflPut(30, y, O.WG3_PILLAR); }
  for (const y of [24, 28, 32]) { sflPut(28, y, O.WG3_GAUZE, 0); sflPut(29, y, O.WG3_GAUZE, 1); }
  // 大殿：兩排細柱、紗簾、霧盞、紅紗燈
  for (let x = 15; x <= 42; x += 3) if (x < 26 || x > 31) { sflPut(x, 11, O.WG3_PILLAR); sflPut(x, 17, O.WG3_PILLAR); }
  for (const [x, v] of [[18, 0], [24, 1], [33, 0], [39, 1]]) { sflPut(x, 14, O.WG3_GAUZE, v); sflPut(x, 9, O.WG3_GAUZE, 1 - v); }
  sflPut(21, 19, O.WG3_CUP); sflPut(36, 19, O.WG3_CUP); sflPut(13, 9, O.WG3_LAMP); sflPut(44, 9, O.WG3_LAMP); sflPut(13, 19, O.WG3_URN); sflPut(44, 19, O.WG3_URN);
  // 紗門後：宗主座、燈、霧甕
  sflWide(27, 3, O.WG3_SEAT, 2); sflPut(23, 3, O.WG3_LAMP); sflPut(34, 3, O.WG3_LAMP); sflPut(23, 6, O.WG3_URN); sflPut(34, 6, O.WG3_URN);
  // 霧門廳：燈、紗簾、牌子
  sflPut(23, 34, O.WG3_LAMP); sflPut(34, 34, O.WG3_LAMP); sflPut(24, 33, O.WG3_GAUZE, 0); sflPut(33, 33, O.WG3_GAUZE, 1); sflPut(31, 37, O.WG3_CUP);
  sflPut(32, 35, O.SIGN); SIGNS[K(32, 35)] = '白玉牌上幾行細字：\n「霧宮」\n一、慢行，莫語。\n二、紗門以裡，熟客才進。\n三、宗主之紗，不可掀。';
  // 釀霧房、收晶處、霧池
  sflWide(5, 23, O.WG3_BENCH, 2); for (const [x, y] of [[3, 29], [3, 31], [11, 30], [12, 22]]) sflPut(x, y, O.WG3_URN); sflPut(10, 23, O.WG3_LAMP);
  sflPut(38, 23, O.WG3_CUP); sflPut(41, 24, O.WG3_LAMP);
  sflPut(48, 27, O.WG3_SIT); sflPut(48, 25, O.WG3_SIT); sflPut(55, 22, O.WG3_LAMP); sflPut(45, 31, O.WG3_URN);
  sflPut(55, 31, O.CHEST); CONT_INIT[K(55, 31)] = { items: [{ id: 'kl_mistgem', n: 3 }, { id: 'wg3_dan', n: 1 }, { id: 'gold', n: 40 }], lock: 2, z: -1 };
  if (S && S.sfl && S.sfl.wugong && (S.sfl.wugong.war || sflTier('wugong') >= 1)) for (const x of [28, 29]) OB[K(x, 7)] = 0;
  sflLights();
}
MAPS.wugong = { name: '霧宮', build: buildWugong, key: () => 'wugong', ground: wg3Ground,
  spec: ['wg3_wine', 'wg3_veil', 'wg3_dan'],
  init() { wg3S(); for (const d of WG3_NPCS) { const e = mkNpc(DEF[d.id]); S.ents.push(e); refreshBag(e); } for (const id of ['wg3_sell', 'wg3_shou']) { if (!S.shops[id]) S.shops[id] = SHOPS[id].stock.map(([i, n]) => ({ id: i, n })); shopCash(id); } } };

/* ---------- 物件 ---------- */
Object.assign(ODEF[O.WG3_EXIT], { use() { sflLeave('wugong'); }, hint() { return { how: '走上去', act: '出霧宮', t: '回血霧', st: '', off: false }; } });
const wg3InOk = () => { const s = S && S.sfl && S.sfl.wugong; return !!(s && (s.war || sflTier('wugong') >= 1)); };
Object.assign(ODEF[O.WG3_INNER], {
  use() { if (wg3InOk()) { wg3Open(); return log('紗門無聲地往兩邊滑開。', 'sys'); } UI.info('紗門', '一道白紗屏風門，紗後頭有一個坐著的影子。你伸手，紗冷得像霜。\n（熟客才進：在這裡買賣、辦活。）'); },
  hint() { return sflHint('推紗門', wg3InOk() ? '' : '熟客才進', '往宗主座', !wg3InOk()); }
});
Object.assign(ODEF[O.WG3_BENCH], { use() { sflBench('wugong', '釀霧案'); }, hint() { return sflHint('釀霧', S.sfl && S.sfl.wugong && S.sfl.wugong.learn ? '' : '還沒學'); } });
Object.assign(ODEF[O.WG3_SEAT], { use() { const e = S.ents.find(x => x.def === 'wg3_lord' && !x.dead); if (e) UI.interact(e); else UI.info('宗主座', '紗帷垂著。座上空了，只剩一個人坐出來的印。'); }, hint() { return sflHint('隔著紗說話'); } });
Object.assign(ODEF[O.WG3_SIT], {
  use() { UI.choice('坐霧石', '池邊一塊磨平的白石。坐下來，吸一口池上的霧：傷會好，侵蝕 +1。', [['吸一口霧', () => { passTime(30, { safe: 1 }); P.hp = maxHp(); corruptAdd(1, '吸了一口霧池上的霧'); log('一口冷霧灌進肺裡。傷口不疼了。', 'good'); UI.refresh(); }]]); },
  hint() { return sflHint('吸一口霧', '生命補滿・侵蝕 +1'); }
});
for (const o of [O.WG3_PILLAR, O.WG3_URN, O.WG3_LAMP, O.WG3_CUP, O.WG3_SIL]) Object.assign(ODEF[o], { use() { UI.info(ODEF[o].n, ODEF[o].t); }, hint() { return sflHint('看'); } });
// 洞外的霧門：沒有霧引的生人，霧把你推回來
Object.assign(ODEF[O.WG3_GATE], {
  use() {
    const s = sflSt('wugong');
    if (!s.war && !s.razed && sflTier('wugong') === 0 && !countItem('wg3_lead')) {
      if (!s.met) { s.met = 1; loreAdd(SFL.wugong.lore, '霧宮'); }
      for (let i = 0; i < 3 && passable(P.x + 1, P.y) && !entAt(P.x + 1, P.y); i++) P.x++;
      P._path = null; UI.stopAuto(); log('你往霧裡走了兩步，霧忽然一濃，像一隻冰冷的手按在胸口，把你推了回來。（要霧引：霧客營引路的霧客，一顆霧晶換一顆）', 'bad'); UI.refresh(); return;
    }
    sflDoor('wugong');
  },
  hint() { const s = S && S.sfl && S.sfl.wugong; return sflHint(s && s.razed ? '進去看看' : s && s.war ? '闖進去' : '走進霧裡', s && s.razed ? '端掉了' : s && s.war ? '翻臉了' : wg3Pass() ? '飲霧宗的宮' : '沒有霧引・霧會推你回來', '霧宮'); }
});

/* ---------- 外面：崑崙丘最西的血霧邊（map_baishou.js 包的崑崙丘 build 叫這裡） ---------- */
function wg3Kunlun() {
  const put = (x, y, o, v) => { const k = K(x, y); delete NODE_AT[k]; OB[k] = o; if (v === undefined) delete OVAR[k]; else OVAR[k] = v; };
  for (let y = WG3_GY - 6; y <= WG3_GY + 6; y++) for (let x = WG3_GX; x <= WG3_GX + 10; x++) { const k = K(x, y); if (OB[k] && OB[k] !== O.KL_MIST && OB[k] !== O.CLIFF) put(x, y, 0); }
  put(WG3_GX - 1, WG3_GY, O.WG3_GATE); put(WG3_GX, WG3_GY, O.WIDE);
  for (const [dx, dy, v] of [[-2, -4, 0], [-3, 3, 1], [-1, -7, 1], [-2, 6, 0]]) { const x = WG3_GX + dx, y = WG3_GY + dy; if (OB[K(x, y)] === O.KL_MIST) put(x, y, O.WG3_SIL, v); }
  put(WG3_OUT[0] + 2, WG3_GY + 2, O.SIGN); SIGNS[K(WG3_OUT[0] + 2, WG3_GY + 2)] = '一塊白玉牌，插在血霧裡，字是細細刻上去的：\n「飲霧宗・霧宮」\n無霧引者，霧不納。\n（霧客營：一顆霧晶換一顆霧引）';
}
MAPS.kunlun.marks.push(['霧宮', WG3_GX + 2, WG3_GY - 3]);

/* ---------- 說明頁 ---------- */
HELP_GROUP[6].push('霧宮'); HELP_LEAD['霧宮'] = '崑崙丘最西的血霧裡，飲霧宗的老巢。拿霧引進門，喝霧、坐霧，或者打進去。';
{ const HP0 = helpPages; helpPages = function () {
  const p = HP0(); p.push(['霧宮', kv([
    ['在哪', '崑崙丘最西邊，血霧最濃那一帶的南段，霧牆上一處門。門外站著幾個霧客（霧客營）'],
    ['進門', `沒有霧引，霧把你推回來。霧客營引路的霧客：一顆霧晶換一顆霧引（熟客白給）。帶著霧引，血霧也不逼退你。熟客（飲霧宗聲望 ${SFLC.regular}）、入了宗不用霧引`],
    ['宮裡', `看得近（4–6 格），侵蝕每 3 小時 +1（入宗、喝了霧釀不算）。霧池邊的坐霧石：生命補滿、侵蝕 +1`],
    ['談', `收霧晶（${SHOPS.wg3_shou.prices.kl_mistgem} 兩一顆，比破曉軍需帳好）。賣霧丹、霧釀（${WG3.wineH} 小時紅霧不侵蝕，喝下去侵蝕 +1）、霧紗（戴著侵蝕減半）；霧釀與霧紗熟客才賣。入宗：飲一盞霧（侵蝕 +${WG3.join}）。入宗後學釀霧釀`],
    ['坐霧', `入了宗找宗主，坐 ${WG3.sitH} 小時，三門挑一：霧息（侵蝕累積減半）、霧身（閃避 +12%，霧裡 +20%）、霧刃（傷害加上侵蝕的三分之一）。每坐一門侵蝕 +${WG3.sit}，而且侵蝕的底永久墊高 ${WG3.sit}`],
    ['髒活', '採血（三份獸血）；把霧灰撒進破曉最前線西門內的火盆（破曉、鴉衛聲望跌，記一筆惡）'],
    ['打', '闖進去或談時動手：全宮翻臉。霧客打著打著化進霧裡；紗衛；宗主絳雲（會唸〈霧吞〉）。宗主倒下就端了，破曉、鴉衛記你的好']])]);
  return p;
}; }
