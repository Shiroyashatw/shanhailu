'use strict';
/* V2-UA 北山的事（revt.js 登記，大區 beishan）與路上碰到的事：
 *   冰牆告急（3 天；單狐、鎮北城）：夜裡烽燧一路點起來，兩邊擺徵人上牆的桌子。插手：上牆守夜（20–02 時單狐西關牆下爬上來三隻東西，打光有賞）、
 *     或從鎮北城領一擔箭油送到單狐西關。不管：第三天天亮冰牆塌一段，往後五天單狐牆下多東西出沒、冰部營帳的人往南挪到邊春村。
 *   斷糧（4 天；鎮北城）：配給減半、城裡的吃食貴五成、澡堂不開、配給所門口排隊。插手：押西口雪道上的糧隊（會被劫）、捐糧（玄武聲望）或賣糧（兩倍價）、
 *     找軍法處查囤糧的人。插了手第二天起就恢復。不管：最後一天鬧事，之後兩天城裡的店不開門。
 *   海獸上冰（3 天，冬春；寒淵、單狐）：冰上一群一群海獸。插手：跟獵頭朔圍獵、你守一個方向（對了獸皮鯨脂多、冰部聲望），或勸他放過帶崽的母獸（獸皮少一半，冰部老人記得）。
 *     不管：這三天北山的獸皮鯨脂賣不出價（七成），之後四天反而漲（一成三）。
 *   路上碰到的（單狐、鎮北城、寒淵，白天）：雪盲的斥候、凍僵的貨郎、偷糧的小兵、冰下跟著你的影子、兩個打賭摸牆的冰部少年、走失的雪橇狗。一天一處最多一件。
 * 存檔 S.bsx.ev[事件:開始日] = { help 插了手（字串）, def 報名守夜的日, spawn/won 守夜, brk 塌了, convoy, hoard, riot, hunt, spare }；S.bsx.meet[圖:日] = 1 碰過了。
 * 測試鉤：REVT_FORCE（revt.js）；BSX_FORCE.meet＝路遇樣子（0–5，當天必出）、BSX_FORCE.dir＝圍獵對的方向（0–3）。 */

Object.assign(ITEMS, {
  bsx_supply: { n: '一擔箭油', t: 'quest', v: 0, w: 6, ic: 'bsx_supply', desc: '一捆牆弩矢、一罈火油，用麻繩捆成一擔。鎮北城徵人上牆時發的，要送到單狐西關的守兵手上。' }
});

/* ---------- 登記 ---------- */
Object.assign(REVT, {
  bsx_wall: { n: '冰牆告急', region: 'beishan', maps: ['danhu', 'zhenbei'], len: 3, what: '冰牆告急：夜裡烽燧一路點到鎮北城，兩邊都在徵人上牆。', rumor: '冰牆告急，烽燧點了一整夜。',
    tag: (ev) => (bsxEv(ev).help ? '冰牆告急（牆守住了）' : '冰牆告急') },
  bsx_grain: { n: '斷糧', region: 'beishan', maps: ['zhenbei'], len: 4, what: '鎮北城斷糧了：糧隊沒到，配給減半，吃的都漲價。', rumor: '鎮北城斷了糧，配給減半。',
    tag: (ev) => (bsxEv(ev).help ? '斷糧（糧到了）' : '斷糧') },
  bsx_seal: { n: '海獸上冰', region: 'beishan', maps: ['hanyuan', 'danhu'], len: 3, season: [3, 0], what: '海獸上冰了：冰上一群一群的，冰部的獵頭在召人。', rumor: '北海的海獸成群上了冰。' }
});
const bsxEv = (ev) => { const s = bsxS().ev, k = ev.id + ':' + ev.start; return s[k] || (s[k] = {}); };
const bsxEvOn = (id) => { const ev = revtOn(id); return ev ? Object.assign({ s: bsxEv(ev) }, ev) : null; };
// 事過了以後的那幾天（看最近一次）：回 { ev, s, after 過了幾天 } 或 null
function bsxEvAfter(id, days) {
  if (revtOn(id)) return null; const R = REVT[id].region;
  for (let a = 1; a <= days + 9; a++) { const ev = revtAt(R, day() - a); if (ev && ev.id === id) { const after = day() - ev.end + 1; return after >= 1 && after <= days ? { ev, s: bsxEv(ev), after } : null; } }
  return null;
}
const bsxNight = () => { const h = hour(); return h >= 19 || h < 5; };

/* ========== 冰牆告急 ========== */
const BSX_WALL = { defAt: [[20, 7], [24, 7], [28, 6]], foes: ['dh_frozen', 'dh_wolf', 'dh_wolf'], defFrom: 20, defTo: 2, defRep: 3, defPay: 20, supRep: 2, supPay: 12, brkDays: 5, brkAt: [40, 6], brkFoes: ['dh_wolf', 'dh_frozen', 'dh_wolf'], bbAt: [95, 58] };
function bsxRecruit() {
  const e = bsxEvOn('bsx_wall'); if (!e) return UI.info('徵人的桌子', '桌子收了。');
  const s = e.s, zb = mapId() === 'zhenbei';
  UI.choice('徵人上牆', '一張桌子、一本名冊，桌邊插著一面玄武小旗。「牆上缺人。能拿刀的上牆守夜；腿腳快的，送一擔箭油去單狐西關。」',
    [[s.def === day() ? '守夜（今晚已經報了名）' : `報名今晚上牆守夜（${BSX_WALL.defFrom}:00 起，單狐西關牆下）`, () => { if (s.def === day()) return; s.def = day(); s.spawn = 0; s.won = 0; log(`你在名冊上按了手印。今晚 ${BSX_WALL.defFrom}:00 起到單狐西關的牆下守著，有東西爬上來就打。`, 'good'); }],
      ...(zb ? [[countItem('bsx_supply') ? '箭油（身上已經有一擔了）' : '領一擔箭油送去單狐西關', () => { if (countItem('bsx_supply')) return; addItem('bsx_supply', 1); log('軍需官把一擔箭油綁到你背上：「單狐西關，交給守兵。路上別歇太久。」', 'good'); UI.refresh(); }]] : []),
      ['走開']]);
}
Object.assign(ODEF[O.BSX_RECRUIT], { use() { bsxRecruit(); }, hint() { const e = bsxEvOn('bsx_wall'); return { how: '撞上去', act: '看徵人', t: '', st: e ? (e.s.help ? '牆守住了' : '守夜・送箭油') : '', off: !e }; } });
Object.assign(ODEF[O.BSX_SUPPLY], { use() { UI.info('箭油', '一捆一捆的牆弩矢、一罈一罈的火油，等人來挑。'); }, hint() { return { how: '撞上去', act: '看', t: '', st: '', off: false }; } });
// 守夜：單狐，報了名的那一夜
function bsxWallTick() {
  if (mapId() !== 'danhu') return; const e = bsxEvOn('bsx_wall'); const h = hour();
  const tonight = e && (e.s.def === day() ? h >= BSX_WALL.defFrom : e.s.def === day() - 1 && h < BSX_WALL.defTo);
  if (e && tonight && !e.s.spawn && !P._away) {
    e.s.spawn = 1; BSX_WALL.foes.forEach((m, i) => { const [x, y] = BSX_WALL.defAt[i], f = spawnFoe(m, x, y); placeNear(f, x, y); f.bsxWall = 1; f.hx = 22; f.hy = 9; if (mdist(f, P) <= 30) alertFoe(f, false); });
    log('牆頭的鑼響了：西關的冰壁上有東西往下爬！', 'bad'); UI.stopAuto(); const g = S.ents.find(x => x.def === 'dh_wallg' && !x.dead); if (g) say(g, '「上來了！頂住！」');
    if (typeof facBanner === 'function') facBanner('冰牆告急：守住西關');
  }
  if (e && e.s.spawn && !e.s.won) {
    const left = S.ents.filter(f => f.bsxWall && !f.dead);
    if (!left.length) { e.s.won = 1; e.s.help = e.s.help || 'def'; P.gold += BSX_WALL.defPay; facRep('xuanwu', BSX_WALL.defRep, '冰牆守夜'); log(`爬上來的東西全倒了。守兵把 ${BSX_WALL.defPay} 兩塞給你：「今晚的牆，有你一塊。」`, 'good'); save(); }
    else if (!tonight) { S.ents = S.ents.filter(f => !(f.bsxWall && !f.dead)); e.s.spawn = 2; log('天快亮了，牆下的東西退回冰縫裡去了。守兵抬下去兩個人。', 'sys'); }
  }
}
// 送箭油：交給單狐西關守兵
function bsxSupplyGive() {
  const e = bsxEvOn('bsx_wall'); if (!countItem('bsx_supply')) return '「箭油呢？」';
  takeItems('bsx_supply', 1); UI.refresh();
  if (!e) return '「現在才送到？……牆已經用不上了，放下吧。」';
  e.s.help = e.s.help || 'sup'; e.s.sup = 1; P.gold += BSX_WALL.supPay; facRep('xuanwu', BSX_WALL.supRep, '送箭油上牆'); save();
  return `他扛起那一擔就往牆上的階梯跑，回頭丟下一句：「${BSX_WALL.supPay} 兩，找軍需官要——算了，我這兒先給你。」`;
}
// 不管：第三天天亮塌一段
const bsxBreach = () => {
  const e = bsxEvOn('bsx_wall'); if (e && e.day >= 3 && !e.s.help) return e.s;
  const a = bsxEvAfter('bsx_wall', BSX_WALL.brkDays); return a && !a.s.help ? a.s : null;
};
function bsxBreachTick() {
  if (mapId() !== 'danhu' || !bsxBreach() || P._away || S.t % 60) return;
  const n = S.ents.filter(f => f.bsxBrk && !f.dead).length; if (n >= 3) return;
  const [x, y] = BSX_WALL.brkAt, f = spawnFoe(BSX_WALL.brkFoes[n], x + ri(-3, 3), y + ri(1, 4)); placeNear(f, f.x, f.y); f.bsxBrk = 1;
}
// 冰部的人往南挪
{ const A0 = anchorOf; anchorOf = function (d, h) { if (S && d.dhSide === 'bb' && mapId() === 'danhu' && bsxBreach()) return [0, BSX_WALL.bbAt[0] + (strH(d.id) % 5) - 2, BSX_WALL.bbAt[1] + (strH(d.id) % 3), 1]; return A0(d, h); }; }
// 鎮北城的烽燧夜裡點起來
{ const F0 = zbFires; zbFires = function (n) { if (S && revtOn('bsx_wall') && bsxNight()) n = Math.max(n, 3); return F0(n); }; }

/* ========== 斷糧 ========== */
const BSX_GRAIN = { food: 1.5, convoy: [9, 37], ambush: ['bandit', 'bandit', 'dh_wolf'], escRep: 3, escPay: 15, donate: 5, donRep: 2, sell: 2, hoard: [70, 43], hoardRep: 3, riotDays: 2 };
const bsxGrain = () => { const e = bsxEvOn('bsx_grain'); return e && !(e.s.help && e.s.helpD < day()) ? e : null; };   // 插了手，隔天起恢復
const bsxRiot = () => { const e = bsxEvOn('bsx_grain'); if (e && e.left === 1 && !e.s.help) return e.s; const a = bsxEvAfter('bsx_grain', BSX_GRAIN.riotDays); return a && !a.s.help ? a.s : null; };
function bsxGrainHelp(s, how) { if (!s.help) { s.help = how; s.helpD = day(); } }
// 配給減半
{ const R0 = zbRation; zbRation = function () {
  const st = zbS(), had = st.ration === day(), r = R0();
  if (!had && st.ration === day() && bsxGrain() && countItem('zb_zhuan')) { takeItems('zb_zhuan', 1); log('斷糧，配給只發一半：一塊軍糧磚。', 'bad'); UI.refresh(); }
  return r;
}; }
// 吃的貴五成（鎮北城的店）
PRICE_MULTS.push((e, id) => (S && mapId() === 'zhenbei' && bsxGrain() && ITEMS[id] && ITEMS[id].t === 'food' ? BSX_GRAIN.food : 1));
// 澡堂不開
{ const B0 = zbBath; zbBath = function (e) { if (bsxGrain()) return '「斷糧這幾天，燒水的柴先給伙房。澡堂不開。」'; return B0(e); }; }
// 鬧事：最後一天起店不開門
{ const F0 = festShut; festShut = function (sh, t) { const r = F0(sh, t); if (r) return r; return S && ZB_SHOPS.includes(sh) && bsxRiot() ? '斷糧鬧事' : ''; }; }
// 糧隊：西口雪道上陷住，有人劫
function bsxConvoy() {
  const e = bsxGrain(); if (!e) return UI.info('糧隊', '幾道車轍，雪已經把它填平了。');
  const s = e.s;
  if (s.convoy === 2) return UI.info('糧隊', '車夫們正把車從雪裡推出來。');
  if (s.convoy === 1) { const left = S.ents.filter(f => f.bsxAmb && !f.dead); if (left.length) return log('劫糧的人還在！', 'bad');
    s.convoy = 2; bsxGrainHelp(s, 'esc'); P.gold += BSX_GRAIN.escPay; facRep('xuanwu', BSX_GRAIN.escRep, '押回斷糧的糧隊'); log(`你和車夫把糧車推出雪窩，一路押進鎮北城。軍需官數給你 ${BSX_GRAIN.escPay} 兩：「明天起配給照舊。」`, 'good'); save(); UI.refresh(); return; }
  UI.choice('陷住的糧隊', '三輛糧車陷在雪窩裡，車夫凍得直跺腳。「推得出來，就怕路上那幫人——前天就是他們把頭車劫了。」',
    [['幫著推車、押車進城', () => {
      s.convoy = 1; const [x, y] = BSX_GRAIN.convoy;
      BSX_GRAIN.ambush.forEach((m, i) => { const id = FOE[m] ? m : 'dh_wolf', f = spawnFoe(id, x - 4 + i * 3, y - 4); placeNear(f, f.x, f.y); f.bsxAmb = 1; alertFoe(f, false); });
      log('車剛動，路邊的雪堆後頭跳出幾個人來：「糧留下！」', 'bad'); UI.stopAuto();
    }], ['走開']]);
}
Object.assign(ODEF[O.BSX_CONVOY], { use() { bsxConvoy(); }, hint() { const e = bsxGrain(); return { how: '撞上去', act: '押糧車', t: '', st: !e ? '' : e.s.convoy === 1 ? '打退劫糧的再推' : '會被劫', off: !e || e.s.convoy === 2 }; } });
// 捐糧、賣糧（配給所）
const BSX_FOOD = ['zb_zhuan', 'ration', 'meat', 'dh_zun', 'dh_huang', 'river_fish', 'fish_small', 'bread', 'jerky', 'dried_meat', 'zb_li'];
const bsxFoodHave = () => BSX_FOOD.filter(id => ITEMS[id]).reduce((a, id) => a + countItem(id), 0);
function bsxFoodTake(n) { const got = []; for (const id of BSX_FOOD) { if (!ITEMS[id]) continue; while (n > 0 && countItem(id)) { takeItems(id, 1); n--; got.push(id); } } return got; }
function bsxDonate(sell) {
  const e = bsxGrain(); if (!e) return '「糧到了，不缺了。」';
  if (bsxFoodHave() < BSX_GRAIN.donate) return `「${BSX_GRAIN.donate} 份起收。」（身上能吃的 ${bsxFoodHave()} 份）`;
  const got = bsxFoodTake(BSX_GRAIN.donate);
  if (sell) { const pay = got.reduce((a, id) => a + Math.max(1, ITEMS[id].v || 2), 0) * BSX_GRAIN.sell; P.gold += pay; UI.refresh(); return `他咬著牙數了 ${pay} 兩給你。「兩倍。這筆帳軍法處會看見的。」`; }
  e.s.don = (e.s.don || 0) + 1; facRep('xuanwu', BSX_GRAIN.donRep, '斷糧時捐糧'); if (e.s.don >= 2) bsxGrainHelp(e.s, 'don'); UI.refresh(); save();
  return e.s.don >= 2 ? '「夠撐到糧隊來了。」他朝你拱拱手。' : '「記下了。再有一份，就撐得過去。」';
}
// 囤糧：軍法處給線索，民居裡找到
function bsxHoardAsk() {
  const e = bsxGrain(); if (!e) return '「糧到了。囤的那個，慢慢查。」';
  if (e.s.hoard === 2) return '「人抓了。」';
  if (e.s.hoard) return '「東邊第二排民居。去看看他屋裡有什麼。」';
  e.s.hoard = 1; return '「城裡有人囤糧。有人看見東邊第二排民居半夜往裡扛袋子。去看看，看見了回來說。」';
}
function bsxHoardSee() {
  const e = bsxGrain(); if (!e || e.s.hoard !== 1) return UI.info('一堆糧袋', '牆角堆著一堆糧袋，上頭蓋著破氈子。');
  e.s.hoard = 2; bsxGrainHelp(e.s, 'hoard'); facRep('xuanwu', BSX_GRAIN.hoardRep, '查出囤糧'); save(); UI.refresh();
  log('氈子底下是十幾袋糧，袋口還縫著配給所的印。你回軍法處一說，執法的兵當下就來扛走了。明天起配給照舊。', 'good');
}
Object.assign(ODEF[O.BSX_HOARD], { use() { bsxHoardSee(); }, hint() { const e = bsxGrain(); return { how: '撞上去', act: '翻開氈子', t: '', st: e && e.s.hoard === 1 ? '軍法處要找的' : '', off: false }; } });
Object.assign(ODEF[O.BSX_QUEUE], { use() { UI.info('排隊領糧的人', ODEF[O.BSX_QUEUE].t + (bsxGrain() ? '前頭有人小聲說：「一半，就一半。」' : '')); }, hint() { return { how: '撞上去', act: '看', t: '', st: '', off: false }; } });
Object.assign(ODEF[O.BSX_BOARD], { use() { UI.info('釘上的門板', ODEF[O.BSX_BOARD].t); }, hint() { return { how: '撞上去', act: '看', t: '', st: '', off: false }; } });

/* ========== 海獸上冰 ========== */
const BSX_SEAL = { hunt: 90, dirs: ['北', '東', '南', '西'], win: { hyn_hide: 3, hyn_fat: 3, bsx_shourou: 3 }, rep: 2, spareRep: 3, down: 0.7, up: 1.3, upDays: 4, goods: ['hyn_hide', 'hyn_fat', 'hyn_seal', 'hide', 'dh_pelt', 'bsx_shourou'] };
const bsxSealDir = (ev) => (bsxF('dir') !== undefined ? bsxF('dir') : Math.floor(wr('bsx:seal', ev.start, 0) * 4));
function bsxSealHunt(dir) {
  const e = bsxEvOn('bsx_seal'); if (!e) return '「獸下水了。明年吧。」';
  if (e.s.hunt) return '「圍過了。」';
  if (!passTime(BSX_SEAL.hunt, { fat: 8 })) return '「先顧眼前的。弄完了再過來。」';
  e.s.hunt = 1; e.s.help = e.s.help || 'hunt';
  const right = dir === bsxSealDir(e), half = e.s.spare ? 0.5 : 1;
  if (!right) { addItem('hyn_hide', 1); UI.refresh(); save(); return `你守${BSX_SEAL.dirs[dir]}邊。獸群偏偏從${BSX_SEAL.dirs[bsxSealDir(e)]}邊衝進了冰洞，只留下一頭。朔沒罵你，只說：「下回看風。」`; }
  for (const id in BSX_SEAL.win) if (ITEMS[id]) addItem(id, Math.max(1, Math.round(BSX_SEAL.win[id] * half)));
  facRep('beihai', BSX_SEAL.rep, '跟冰部圍獵海獸'); UI.refresh(); save();
  return `你守${BSX_SEAL.dirs[dir]}邊，獸群掉頭撞進冰部的網裡。朔把${e.s.spare ? '一半' : ''}獸皮、鯨脂分給你：「這邊是你守住的。」`;
}
function bsxSealSpare() {
  const e = bsxEvOn('bsx_seal'); if (!e) return '「獸下水了。」';
  if (e.s.spare) return '「說好了。帶崽的不打。」';
  e.s.spare = 1; e.s.help = e.s.help || 'spare'; facRep('beihai', BSX_SEAL.spareRep, '勸冰部放過帶崽的母獸'); save();
  return '朔看了你很久。「帶崽的不打，獸皮少一半。」他把矛頭朝下插進雪裡。「……老人們會記得是誰說的。」';
}
// 不管：這幾天北山的獸皮鯨脂賤，過後貴
function bsxSealMult(id) {
  if (!S || !BSX_SEAL.goods.includes(id) || regionOf(mapId()) !== 'beishan') return 1;
  const e = bsxEvOn('bsx_seal'); if (e) return e.s.help ? 1 : BSX_SEAL.down;
  const a = bsxEvAfter('bsx_seal', BSX_SEAL.upDays); return a && !a.s.help ? BSX_SEAL.up : 1;
}
SELL_MULTS.push((e, it) => bsxSealMult(it.id));
PRICE_MULTS.push((e, id) => bsxSealMult(id));
Object.assign(ODEF[O.BSX_SEAL], { use() { UI.info('海獸', '灰皮、圓滾滾的一大群，趴在冰上曬太陽。' + (bsxEvOn('bsx_seal') ? '冰部的獵頭在遠處看著牠們。' : '')); }, hint() { return { how: '撞上去', act: '看', t: '', st: '', off: false }; } });

/* ---------- 對話 ---------- */
Object.assign(HB, { bsx_sup: ['bsx_supply', '交箭油'], bsx_don: ['ui_coin', '捐糧'], bsx_sell: ['ui_coin', '賣糧'], bsx_hoard: ['ui_rumor', '查囤糧'],
  bsx_hunt0: ['w_spear', '守北'], bsx_hunt1: ['w_spear', '守東'], bsx_hunt2: ['w_spear', '守南'], bsx_hunt3: ['w_spear', '守西'], bsx_spare: ['ui_rumor', '勸放母獸'] });
WK_TALK.push((e) => {
  const o = [];
  if (e.def === 'dh_wallg' && countItem('bsx_supply')) o.push({ act: 'bsx_sup', label: '交箭油', extra: bsxEvOn('bsx_wall') ? `${BSX_WALL.supPay} 兩・玄武聲望` : '牆已經用不上了' });
  const g = bsxGrain();
  if (g && e.def === 'zb_rationer') { const n = bsxFoodHave(); o.push({ act: 'bsx_don', label: '捐糧', extra: `${BSX_GRAIN.donate} 份・玄武聲望（身上 ${n}）`, dis: n < BSX_GRAIN.donate }, { act: 'bsx_sell', label: '賣糧給配給所', extra: `${BSX_GRAIN.donate} 份・兩倍價`, dis: n < BSX_GRAIN.donate }); }
  if (g && e.def === 'zb_judge') o.push({ act: 'bsx_hoard', label: '斷糧・查囤糧', extra: g.s.hoard === 2 ? '查到了' : g.s.hoard ? '東邊第二排民居' : '有人囤糧', dis: g.s.hoard === 2 });
  const sl = bsxEvOn('bsx_seal');
  if (sl && e.def === 'hyn_hunter' && !sl.s.hunt) { for (let i = 0; i < 4; i++) o.push({ act: 'bsx_hunt' + i, label: `圍獵・你守${BSX_SEAL.dirs[i]}邊`, extra: '1.5 小時・看風' }); }
  if (sl && (e.def === 'hyn_hunter' || e.def === 'dh_bbchief') && !sl.s.spare) o.push({ act: 'bsx_spare', label: '勸他放過帶崽的母獸', extra: '獸皮少一半・冰部老人記得' });
  return o;
});
Object.assign(WK_ON, {
  bsx_sup() { this.line = bsxSupplyGive(); }, bsx_don() { this.line = bsxDonate(0); }, bsx_sell() { this.line = bsxDonate(1); }, bsx_hoard() { this.line = bsxHoardAsk(); },
  bsx_hunt0() { this.line = bsxSealHunt(0); }, bsx_hunt1() { this.line = bsxSealHunt(1); }, bsx_hunt2() { this.line = bsxSealHunt(2); }, bsx_hunt3() { this.line = bsxSealHunt(3); },
  bsx_spare() { this.line = bsxSealSpare(); }
});
// 勸過的，大母那邊多一句
{ const W = WK_TALK; W.push((e) => (e.def === 'hyn_mother' && Object.values(bsxS().ev).some(s => s.spare) ? [{ act: 'bsx_mremember', label: '說起海獸', extra: '' }] : [])); }
WK_ON.bsx_mremember = function () { this.line = '「放過帶崽的那個外人。」大母點點頭。「冰下的人也看見了。」'; };
HB.bsx_mremember = ['ui_rumor', '說起海獸'];

/* ========== 路上碰到的 ========== */
// [標題, 說法, 哪些圖, 選項 [字, 做（回一句）]]
const BSX_MEETS = [
  ['雪盲的斥候', '一個玄武斥候蹲在路邊雪裡，兩眼通紅，什麼都看不見了。他摸到你的靴子，抓住不放。', ['danhu', 'zhenbei'],
    [['扶他回營（半小時）', () => { if (!passTime(30)) return false; facRep('xuanwu', 1, '扶雪盲的斥候回營'); addItem('zb_zhuan', 1); return '他一路沒說話，到了營門口塞給你一塊軍糧磚。'; }],
      ['撕塊布給他蒙眼，指個方向', () => { P.gold += 3; return '「黑布蒙著，眼睛就不疼了。」他摸出三兩給你，自己摸著路走了。'; }]]],
  ['凍僵的貨郎', '路邊一個貨郎抱著貨擔縮成一團，眉毛上結了霜，嘴唇發紫。', ['danhu', 'zhenbei', 'hanyuan'],
    [['生堆火給他烤（一捆柴）', () => { if (!countItem('wood')) return null; if (!passTime(20)) return false; takeItems('wood', 1); P.gold += 10; return '火一起，他的手指慢慢能動了。他從擔子裡摸出十兩：「命比貨值錢。」'; }],
      ['給他一口燒酒', () => { if (!countItem('dh_jiu')) return null; takeItems('dh_jiu', 1); addItem('dh_bone', 1); return '他灌了一口，咳得眼淚直流，然後把一隻骨雕塞進你手裡。'; }]]],
  ['偷糧的小兵', '一個年輕的玄武兵把兩塊軍糧磚往懷裡塞，看見你，手停住了。他看起來不比你大幾歲。', ['zhenbei'],
    [['叫他放回去', () => { facRep('xuanwu', 1, '攔下偷糧的小兵'); return '他把糧磚放回車上，低著頭跑了。押車的什長遠遠朝你點了點頭。'; }],
      ['當沒看見', () => { addItem('zb_zhuan', 1); return '他愣了一下，分了一塊給你：「家裡……還有個妹妹。」'; }]]],
  ['冰下的影子', '腳下的冰裡有個黑影，跟著你走了好一段。你停，它也停。', ['danhu', 'hanyuan'],
    [['用力跺冰', () => { addItem('dh_zun', 1); return '影子一閃就沒了。冰縫裡被震出一尾凍昏的冰鱒。'; }],
      ['快步走開', () => '你走了很遠才回頭。冰面上什麼也沒有。']]],
  ['打賭的冰部少年', '兩個冰部少年在冰牆下推來推去：誰敢去摸牆，誰就是大人了。', ['danhu'],
    [['勸他們回營帳', () => { facRep('beihai', 1, '勸回打賭的冰部少年'); return '大的那個瞪了你一眼，還是拉著小的走了。'; }],
      ['陪著看他們摸', () => { addItem('dh_bone', 1); return '小的摸了一下就跑回來，大的把一隻骨雕丟給你：「你看見了，你作證。」'; }]]],
  ['走失的雪橇狗', '一條拖著斷繩的雪橇狗在雪地裡打轉，皮項圈上刻著冰部的記號。', ['danhu', 'hanyuan'],
    [['牽回冰部營帳（半小時）', () => { if (!passTime(30)) return false; facRep('beihai', 1, '牽回走失的雪橇狗'); if (ITEMS.hyn_fat) addItem('hyn_fat', 1); return '營帳裡的孩子撲上來抱住狗脖子。狗的主人塞給你一塊鯨脂。'; }],
      ['餵牠一塊肉', () => { if (!countItem('meat')) return null; takeItems('meat', 1); return '牠吃完舔了舔你的手，自己朝北跑了。'; }]]]
];
const BSX_MEET_P = 0.35;
function bsxMeetToday() {
  const m = mapId(), mi = ['danhu', 'zhenbei', 'hanyuan'].indexOf(m); if (mi < 0) return -1;
  const f = bsxF('meet'); if (f !== undefined) return BSX_MEETS[f][2].includes(m) ? f : -1;
  if (wr('bsx:meet', day(), mi) >= BSX_MEET_P) return -1;
  const ok = BSX_MEETS.map((x, i) => i).filter(i => BSX_MEETS[i][2].includes(m));
  return ok[Math.floor(wr('bsx:meet', day(), mi + 3) * ok.length)];
}
// 位置：路邊一格（每天換，照世界種子）
function bsxMeetAt() {
  const m = mapId(), rs = []; for (let k = 0; k < MW * MH; k++) if (ROAD[k] && ZN[k] < 0) rs.push(k);
  if (!rs.length) return null;
  for (let t = 0; t < 30; t++) {
    const k = rs[Math.floor(wr('bsx:meetat:' + m, day(), t) * rs.length)], x = k % MW, y = (k / MW) | 0;
    for (const [dx, dy] of DIRS) { const a = x + dx, b = y + dy; if (inb(a, b) && !OB[K(a, b)] && !ROAD[K(a, b)] && ZN[K(a, b)] < 0 && passable(a, b)) return [a, b]; }
  }
  return null;
}
let BSX_MEET_C = { key: '', at: null };
function bsxMeetSync() {
  const v = bsxMeetToday(), key = mapId() + ':' + day(), h = hour(), on = v >= 0 && h >= 6 && h < 18 && !bsxS().meet[key];
  if (!on) return bsxDeco('meet', null);
  if (BSX_MEET_C.key !== key + v) BSX_MEET_C = { key: key + v, at: bsxMeetAt() };
  if (BSX_MEET_C.at) bsxDeco('meet', [[BSX_MEET_C.at[0], BSX_MEET_C.at[1], O.BSX_MEET, v]]);
}
function bsxMeet(k) {
  const v = OVAR[k] | 0, M = BSX_MEETS[v], key = mapId() + ':' + day();
  UI.choice(M[0], M[1], M[3].map(([t, fn]) => [t, () => { const r = fn(); if (r === false) return; if (r === null) return log('身上沒有那樣東西。', 'bad'); bsxS().meet[key] = 1; bsxDeco('meet', null); log(`【${M[0]}】${r}`, 'good'); UI.refresh(); }]).concat([['走開', () => { bsxS().meet[key] = 1; bsxDeco('meet', null); }]]));
}
Object.assign(ODEF[O.BSX_MEET], { use(x, y, k) { bsxMeet(k); }, hint(k) { return { how: '撞上去', act: BSX_MEETS[OVAR[k] | 0][0], t: '', st: '', off: false }; } });

/* ---------- 擺設與每步 ---------- */
function bsxEvSync() {
  const m = mapId(), w = revtOn('bsx_wall'), g = bsxGrain(), gr = revtOn('bsx_grain'), sl = revtOn('bsx_seal'), riot = bsxRiot(), brk = bsxBreach();
  bsxDeco('wall', w && m === 'zhenbei' ? [[62, 31, O.BSX_RECRUIT], [63, 32, O.BSX_SUPPLY]] : w && m === 'danhu' ? [[25, 8, O.BSX_RECRUIT], [26, 6, O.BSX_SUPPLY]] : null);
  bsxDeco('brk', brk && m === 'danhu' ? [[40, 5, O.BSX_BREACH, 0], [42, 5, O.BSX_BREACH, 1], [38, 6, O.BSX_BREACH, 1]] : null);
  bsxDeco('grain', m === 'zhenbei' && gr ? [...(g ? [[65, 21, O.BSX_QUEUE, 0], [66, 21, O.BSX_QUEUE, 1], [67, 21, O.BSX_QUEUE, 0]] : []),
    ...(g && g.s.convoy !== 2 ? [[BSX_GRAIN.convoy[0], BSX_GRAIN.convoy[1], O.BSX_CONVOY]] : []), ...(g && g.s.hoard === 1 ? [[BSX_GRAIN.hoard[0], BSX_GRAIN.hoard[1], O.BSX_HOARD]] : [])] : null);
  bsxDeco('riot', m === 'zhenbei' && riot ? [[65, 22, O.BSX_BOARD], [49, 39, O.BSX_BOARD], [77, 30, O.BSX_BOARD]] : null);
  bsxDeco('seal', sl && m === 'hanyuan' ? [[72, 33, O.BSX_SEAL, 0], [76, 31, O.BSX_SEAL, 1], [80, 34, O.BSX_SEAL, 0], [84, 32, O.BSX_SEAL, 1], [78, 37, O.BSX_SEAL, 0]]
    : sl && m === 'danhu' ? [[48, 33, O.BSX_SEAL, 0], [66, 31, O.BSX_SEAL, 1], [72, 33, O.BSX_SEAL, 0]] : null);
  bsxMeetSync();
}
{ const fs0 = festSync; festSync = function () { fs0(); if (!S || !P || S.over) return; bsxEvSync(); }; }
{ const MT0 = mapTick; mapTick = function (o) { MT0(o); if (!S || S.over) return; bsxWallTick(); bsxBreachTick(); }; }
// 換日的一句（這三張圖沒有鎮）
{ const D0 = dawn; dawn = function () {
  D0(); if (!S || P._away) return; const m = mapId(); if (!['danhu', 'zhenbei', 'hanyuan'].includes(m)) return;
  const w = bsxEvOn('bsx_wall');
  if (w && w.day === 1) log('夜裡冰牆上的烽燧一座接一座點起來，一路點到了鎮北城。牆上缺人。', 'bad');
  if (w && w.day === 3 && !w.s.help) { w.s.brk = 1; log('天亮前一聲悶響：單狐西段的冰牆塌了一段。牆外的東西順著碎冰坡爬了進來，冰部的營帳連夜往南挪。', 'bad'); }
  const g = bsxEvOn('bsx_grain');
  if (g && g.day === 1 && m === 'zhenbei') log('糧隊沒到。配給所門口貼了告示：配給減半，澡堂停燒。', 'bad');
  if (g && g.left === 1 && !g.s.help && m === 'zhenbei') { g.s.riot = 1; log('配給所門口鬧起來了：有人砸了糧車，城裡的店都上了門板。', 'bad'); }
  const s = bsxEvOn('bsx_seal');
  if (s && s.day === 1 && (m === 'hanyuan' || m === 'danhu')) log('冰上黑壓壓一片：海獸上冰了。冰部的獵頭朔在召人。', 'sys');
}; }

/* ---------- 說明：單狐、鎮北城的說明頁後面加幾列（寒淵頁已滿，寫在鎮北城頁）（那幾頁本來就快滿了，1280×800 不能捲：細節看撞上去的提示、歲時頁、對話） ---------- */
{ const HP0 = helpPages; helpPages = function () {
  const p = HP0(), add = (name, rows) => { const pg = p.find(x => x[0] === name); if (pg) pg[1] += kv(rows); };
  add('單狐與冰牆', [['凍兵道', '冰牆牆腳的裂隙，三層：滑冰地、冰裡封的東西、冰蝨怕火、凍將推人。鎮北將軍的委託'],
    ['北山的事', '冰釣會（每季初五，冰部漁場）、長夜火（冬 15 夜，邊春村）、冰牆告急、海獸上冰、路上碰到的人']]);
  add('鎮北城', [['北山的事', '大閱（秋 20 日南門外：演武三場、舉石鎖）；冰牆告急（十字口徵人：守夜、送箭油）；斷糧（押糧車、捐糧、查囤糧）'],
    ['寒淵那邊', '子神裂口（大母點頭才開、要燈）；冬 15 夜冰燈陣；海獸上冰找獵頭朔']]);   // 寒淵頁本來就滿了
  return p;
}; }
