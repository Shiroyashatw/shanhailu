'use strict';
/* V2-KB 前線哨：判押前線才會來的圖（沒有出口；每次押來都是新的一營人）。由北往南：
 * 紅霧牆（北緣，走不進去）、無人地（殘骸）、兩排拒馬與尖木樁（各留缺口）、一道橫貫全圖的壕溝（走得過去）、
 * 營柵（營門在正中）、營地（四頂灰帆布帳、掛紅十字布的傷兵帳、兩堆營火、槍架、破曉軍旗）、營後一排新舊的墳。
 * 規則在 law.js（frontStart／frontTick／frontRelease／frontDesert／frontWait），面板在 panel_law.js；這裡是圖、人、波次的怪、
 * 同袍的死與新墳、期滿後的去留。
 * 存檔：lawSt().front.mates（還活著的同袍代號）、graves（[{x, n, d}] 這一營挖的新墳）、dying（抬進傷兵帳的那一個）。
 * 測試鉤：window.FRONT_DIE（數字＝「這一波有沒有人倒下」那一擲的骰值，< FR.die 就有）。 */
const FR = { die: 0.7, mates: 6 };   // 自訂：每一波後七成有一個同袍挺不過去
const FR_ARRIVE = [55, 35], FR_POST = [55, 20], FR_GRAVE_Y = 43, FR_GRAVE_X0 = 49;
const FR_TENTS = [[36, 27, 41, 32], [44, 27, 49, 32], [36, 35, 41, 40], [44, 35, 49, 40]], FR_MED = [64, 27, 71, 33];
const FR_FIRES = [[55, 31], [58, 39]];
const FR_GAPS = { 13: [20, 21, 55, 56, 88, 89], 16: [31, 32, 55, 56, 77, 78] };   // 拒馬（y13）、尖木樁（y16）的缺口
const FR_AREAS = [
  ['紅霧牆', 56, 3, 56, 4, { nocamp: '紅霧就在眼前，躺下去就起不來了。' }],
  ['無人地', 56, 12, 56, 5, { nocamp: '無人地上不能睡。' }],
  ['壕溝', 56, 20, 56, 2, { nocamp: '壕溝裡全是爛泥，睡不了。' }],
  ['前線哨', 56, 35, 26, 11]
];

/* ---------- 人：伍長、醫官、六個同袍 ---------- */
const FR_LOOK = (cloth, skin, o) => Object.assign({ head: 'helmet', hair: '#333', body: 'armor', cloth, skin, pants: '#3a3430' }, o);
const FR_NPCS = (function () {
  const nm = NPC_GEN.nameOf, mk = (id, role, sex, o) => Object.assign({ id, n: nm(id, 'soldier', sex), role, job: 'soldier', temper: 'quiet', map: 'front', lvl: 6, per: 4, brave: 1 }, o);
  const mate = (i, temper, pos, bed, cloth, skin, lines, warm) => mk('fr_m' + i, '同袍', 'm', { temper, look: FR_LOOK(cloth, skin), pos, bed, sleep: [21, 5], sched: [[0, ...pos, 1]], frm: 1, lines, warm });
  return [
    mk('fr_wu', '伍長', 'm', { temper: 'hot', look: FR_LOOK('#8a2a22', 2, { head: 'beard' }), pos: [56, 30], bed: [38, 28], sleep: [23, 4], sched: [[0, 56, 30, 1]], wu: 1, lvl: 10,
      lines: ['在這裡，罪名不重要，能不能活到期滿才重要。', '霧一翻紅，就是要來了。都給我回壕溝。', '家書我收，一旬送一回。字寫大點。', '顏醫官說什麼，就是什麼。我也聽。', '尤克己守左邊，你守右邊。', '押來的沒有餉。活著回去，就是餉。'],
      warm: ['你還活著，好。今晚多一碗。', '期滿那天，我送你到崖口。', '想留下入伍，我替你說話。'] }),
    mk('fr_med', '醫官', 'f', { temper: 'mild', look: { head: 'bun', hair: '#2a2420', skin: 1, body: 'dress', cloth: '#d8d4c8' }, pos: [67, 30], bed: [70, 28], sleep: [23, 5], sched: [[0, 67, 30, 1]], med: 1,
      lines: ['打起來之前來我這兒，包紮好了再上。', '傷兵帳的布是白的，十字是血染的。不是開玩笑。', '荀伍長又要人上前。我說等我包完。', '溫姑是我師姐。她在營裡，我在這。', '白布還剩十二捲。省著用。', '家書我幫你寫。字醜的都來找我。'],
      warm: ['你的傷我記得。長得不錯。', '這碗湯是給傷兵的。你喝。', '出去了，替我給溫姑捎句話。'] }),
    // 六個同袍（人設在 xsb_talk.js）：偷馬的凌守、數日子的傅矩、聽霧的廖持盈、刻墳的周平川、賭飯的莘規、第三回押來的尤克己
    mate(1, 'timid', [53, 31], [37, 28], '#6a3a30', 0, ['我是偷了一匹馬。一匹。', '偷馬是為了犁地。北郊的地，人拉不動。', '傅矩又在數日子，數得我睡不著。', '家裡來信，說麥子出苗了。', '下一仗打完，就剩六天。', '馬是白虎的。早知道我就不偷了。'],
      ['你人不壞。回去了，來北郊找我。', '我家麥子熟了，給你留一斗。', '別告訴伍長，我怕他。']),
    mate(2, 'stingy', [57, 32], [40, 28], '#5a4a3a', 2, ['十天。熬過十天就回家。', '今天第四天。還六天。', '凌守偷馬，我偷糧。都是吃的事。', '我娘在鎮西東郊，等我。', '一天兩頓，一頓半碗。我算過。', '下一波在第三天黃昏。我記著。'],
      ['你也數吧。數著好過。', '出去了，我在東郊等你。', '你還剩幾天？我幫你記。']),
    mate(3, 'quiet', [54, 30], [45, 28], '#6a3a30', 1, ['昨晚霧裡有人叫我的名字。我沒答應。', '叫我的，是我哥的聲音。我哥……在裡頭。', '周平川叫我別看墳。他自己天天看。', '家書？我沒人可寫。', '你聽……算了。', '我欠的錢，是替我哥還的。'],
      ['你在，我晚上睡得著一點。', '霧裡有人叫你，別回頭。我說的。', '你有點像我哥。不太像。']),
    mate(4, 'alert', [57, 39], [48, 28], '#5a4a3a', 3, ['別看那排墳。看了就睡不著。', '每一塊木牌，都是我刻的。', '廖持盈愛聽霧，我愛看墳。都不正常。', '我家在灰窯，窯神廟後頭第三家。', '伍長挖坑，我刻字。分工。', '這一營走了四個。我刻了四塊。'],
      ['你的名字，我不會刻。你會出去。', '回灰窯了，替我看看我家。', '坐。這兒背風。']),
    mate(5, 'frank', [59, 40], [37, 36], '#6a3a30', 2, ['我欠了賭債，打了收債的。就這樣。', '賭你一碗飯，下一波我砍得比你多。', '尤克己贏了我三碗飯。我記著。', '出去了不賭了。這話我說過七回。', '家裡婆娘寫信罵我。罵得好。', '沒錢就賭飯，沒飯就賭鞋帶。'],
      ['你不賭？好，你比我強。', '我那碗飯，分你一半。', '出去了我請你喝酒。不賭。']),
    mate(6, 'hot', [56, 40], [40, 36], '#5a4a3a', 0, ['刀別磨太亮，霧裡會反光。', '第三回押來了。前兩回都活著出去。', '莘規欠我三碗飯。他不會還。', '伍長是好人。好人在這活不久。', '靴子塞乾草，腳不爛。', '下一仗守左邊。跟著我。'],
      ['你學得快。出得去。', '這把乾草給你，塞靴子。', '出去以後，別再來了。'])
  ];
})();
for (const d of FR_NPCS) { DEF[d.id] = d; AFF_GIFT[d.id] = GIFT_JOB.soldier || GIFT_JOB.drifter; }
const frF = () => (S && P && P.law ? P.law.front : null);
const frMate = (e) => e.k === 'npc' && !e.dead && DEF[e.def] && DEF[e.def].frm;
const frName = (id) => (DEF[id] ? DEF[id].n : '同袍');

/* ---------- 生成 ---------- */
function buildFront() {
  GR = new Uint16Array(MW * MH).fill(G.FRMUD); OB = new Uint16Array(MW * MH); ROAD = new Uint8Array(MW * MH); ZN = new Int16Array(MW * MH).fill(-1); BIN = new Int16Array(MW * MH).fill(-1);
  const put = (x, y, o, v) => { if (!inb(x, y)) return; const k = K(x, y); OB[k] = o; if (v !== undefined) OVAR[k] = v; };
  const rect = (x0, y0, x1, y1, fn) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (inb(x, y)) fn(x, y); };
  // 圖邊、營後：山崖
  rect(0, 0, MW - 1, MH - 1, (x, y) => { if (x < 3 || x > MW - 4 || y > 46) { GR[K(x, y)] = G.SCREE; put(x, y, O.CLIFF); } });
  // 紅霧牆
  for (let x = 0; x < MW; x++) for (let y = 0; y < Math.ceil(frMistY(x)); y++) put(x, y, O.FR_MIST);
  // 壕溝
  rect(3, FR_TRENCH[0], MW - 4, FR_TRENCH[1], (x, y) => { GR[K(x, y)] = G.FRTRENCH; });
  // 拒馬、尖木樁：一排一排，留缺口
  for (const y of [13, 16]) for (let x = 3; x < MW - 3; x++) if (!FR_GAPS[y].includes(x)) put(x, y, y === 13 ? O.FR_CHEVAL : O.FR_STAKE, (x * 7 + y) % 2);
  // 營柵：前面一道（營門 55–56），兩側圍到營後的山崖
  for (let x = 30; x <= 81; x++) if (x !== 55 && x !== 56) put(x, 24, O.FR_PALI, x === 54 || x === 57 ? 1 : 0);
  for (let y = 25; y <= 46; y++) { put(30, y, O.FR_PALI, 0); put(81, y, O.FR_PALI, 0); }
  // 帳篷：只畫帳壁（不畫頂），南邊中間留兩格門
  const tent = (b, red) => {
    const [x0, y0, x1, y1] = b, mx = (x0 + x1) >> 1;
    rect(x0, y0, x1, y1, (x, y) => {
      const edgeX = x === x0 || x === x1, edgeY = y === y0 || y === y1;
      if (!edgeX && !edgeY) return;
      if (y === y1 && (x === mx || x === mx + 1)) return;
      put(x, y, O.FR_CANVAS, edgeX && edgeY ? (y === y0 ? (x === x0 ? 2 : 5) : (x === x0 ? 6 : 7)) : edgeY ? (y === y0 ? 0 : 3) : x === x0 ? 1 : 4);   // 帳壁的畫朝哪（art_front.js）
    });
    if (red) { put(mx, y0, O.FR_REDCROSS, 0); put(x0, y0 + 2, O.FR_REDCROSS, 1); put(mx, y1 - 0, O.FR_CANVAS, 3); }
  };
  for (const b of FR_TENTS) { tent(b); for (let x = b[0] + 1; x < b[2]; x++) if (x !== ((b[0] + b[2]) >> 1) && x !== ((b[0] + b[2]) >> 1) + 1) put(x, b[1] + 1, O.FR_MAT, x % 2); }
  tent(FR_MED, 1);
  for (let x = FR_MED[0] + 1; x < FR_MED[2]; x += 2) put(x, FR_MED[1] + 1, O.FR_MAT, 1);
  // 營火、槍架、軍旗
  for (const [x, y] of FR_FIRES) put(x, y, O.FR_FIRE);
  for (const x of [60, 61, 62]) put(x, 26, O.FR_RACK);
  put(53, 26, O.FR_FLAG); put(58, 26, O.FR_FLAG);
  // 墳：舊的一排（這一營來之前的），再加上這一營挖的新墳
  for (let x = 33; x < FR_GRAVE_X0; x += 1) if (x % 2 && h2(x, 1, 808) > .15) put(x, FR_GRAVE_Y, O.FR_GRAVE, h2(x, 2, 808) > .7 ? 1 : 0);
  const F = frF(); if (F) for (const g of F.graves) put(g.x, FR_GRAVE_Y, O.FR_GRAVE, 2);
  // 無人地的殘骸
  for (let y = 7; y < 18; y++) for (let x = 4; x < MW - 4; x++) if (!OB[K(x, y)] && h2(x, y, 809) < .03) put(x, y, O.FR_BONES, (x + y) % 2);
  LIGHTS.length = 0;
  for (let k = 0; k < MW * MH; k++) { const o = OB[k]; if (o && ODEF[o].l) LIGHTS.push({ x: k % MW, y: (k / MW) | 0, r: ODEF[o].l, o }); }
}

/* ---------- 波次：怪從霧裡出來，穿過缺口，直撲壕溝；打起來不能退 ---------- */
function frontSpawn(list) {
  if (mapId() !== 'front') return;
  P.x = FR_POST[0]; P.y = FR_POST[1]; P._path = null; unstick();
  log('伍長吼了一聲，所有人跳進壕溝。紅霧翻了兩下，裡頭的東西出來了。', 'bad'); UI.stopAuto();
  list.forEach((m, i) => { const e = spawnFoe(m, 55 + i, 9); placeNear(e, 55 + i, 9); e.fw = 1; e.aw = 1; e.seen = S.t; e.hx = P.x; e.hy = P.y; UI.emote(e, '!'); });
  for (const e of S.ents) if (frMate(e) && !e.down) say(e, pick(['來了！', '守住壕溝！', '別讓它們過拒馬！']));
  if (typeof facBanner === 'function') facBanner(fill(LAWS.front.wave, { n: frF().next + 1 }));
}
{ const mt0 = monTurn; monTurn = function (e) { if (e.fw && !e.dead) { e.aw = 1; e.seen = S.t; e.hx = e.x; e.hy = e.y; } return mt0(e); }; }   // 前線的怪不回窩

/* ---------- 同袍：每一波後可能有一個被抬進傷兵帳，隔天清晨就是一座新墳 ---------- */
function frontAfterWave() {
  const F = frF(); if (!F) return;
  for (const e of S.ents) if (e.fw && e.dead) e.gone = 1;
  const alive = S.ents.filter(e => frMate(e) && !e.down);
  const r = typeof window.FRONT_DIE === 'number' ? window.FRONT_DIE : rnd();
  if (F.dying || !alive.length || r >= FR.die) return;
  const e = pick(alive), bed = [FR_MED[0] + 1 + 2 * (F.graves.length % 3), FR_MED[1] + 1];
  e.down = { how: 'wound' }; e.ko = 1e9; e.x = bed[0]; e.y = bed[1]; e._path = null; F.dying = e.def;
  log(`${frName(e.def)}被抬進了傷兵帳。醫官按著他的傷口，血一直止不住。`, 'bad');
  UI.float(e.x, e.y, '重傷', '#e0605a');
}
function frontBury() {
  const F = frF(); if (!F || !F.dying) return;
  const id = F.dying, x = FR_GRAVE_X0 + 2 * F.graves.length;
  F.dying = null; F.mates = (F.mates || []).filter(m => m !== id);
  S.ents = S.ents.filter(e => e.def !== id);
  F.graves.push({ x, n: frName(id), d: day() });
  if (mapId() === 'front') mapSet(K(x, FR_GRAVE_Y), O.FR_GRAVE, 2);
  log(`天亮前，${frName(id)}沒挺過去。同袍在營後那排墳的最後挖了一個新坑，插上一塊白木牌。`, 'bad');
  if (typeof facBanner === 'function') facBanner(`${frName(id)}沒挺過去`);
}
Object.assign(ODEF[O.FR_GRAVE], {
  use(x, y) {
    const g = (frF() && frF().graves.find(q => q.x === x && y === FR_GRAVE_Y));
    UI.info('墳', g ? `白木牌上用炭寫著：\n「${g.n}　卒於${dateName(g.d)}」\n土還是濕的。` : '木牌上的字被雨沖得認不出來了。不知道是哪一營的人。');
  },
  hint(k, x, y) { const g = frF() && frF().graves.find(q => q.x === x && y === FR_GRAVE_Y); return { how: '撞上去', act: '看墓牌', t: '', st: g ? g.n : '', off: false }; }
});
function frontMeal() {
  const w = S.ents.find(e => e.def === 'fr_wu' && !e.dead); if (w) say(w, '開飯！一人一碗，別搶。');
  UI.float(P.x, P.y, `+${LAW.FRONT.meal} 飽食`, '#8fd07f');
}

/* ---------- 期滿：放人；伍長問留不留下 ---------- */
function frontDone() {
  const w = S.ents.find(e => e.def === 'fr_wu' && !e.dead); if (w) say(w, '期滿了。要走要留，自己說。');
  if (mapId() === 'front') UI.jail();
}
function frontLeave(kind) {
  const s = lawSt(); s.front = null;
  for (const it of P.inv) delete it.fr;
  if (kind === 'enlist' && typeof milS === 'function') {
    const X = milS(); X.orders = Math.max(X.orders || 0, 1);   // 自訂：撐完前線算做過一件軍令
    const why = gateWhy(1);
    if (!why) milEnlist(); else { milJoin(); log(`伍長搖頭：「${why}。先在名冊上畫個押，當協勇。」`); }
    gotoMap('guandao', 74, 24); log('你跟著換防的隊伍回到了破曉營。', 'sys');
  } else if (kind === 'desert') { gotoMap('guandao', 50, 40); log('你趁著霧濃翻出營柵，往東跑了一整夜，回到了官道上。', 'bad'); }
  else { gotoMap('guandao', 38, 38); log('押解的兵把你送到渡陰關外，轉身就走了。', 'sys'); }
  frontRejoin(); save(); UI.refresh();
}
// 押來前留下等的同伴（frWait）：合約還沒到期的到身邊來會合；到期了的就不等了
function frontRejoin() {
  const back = [], gone = [];
  for (const L of [S.ents, ...Object.values(S.maps || {}).map(m => m.ents || [])]) for (const e of L.slice()) {
    if (!e.frWait || e.dead) continue; e.frWait = 0;
    if (e.mercUntil && S.t >= e.mercUntil) { e.mercUntil = 0; gone.push(eName(e)); continue; }
    L.splice(L.indexOf(e), 1); placeNear(e, P.x, P.y); e.follow = 1; e.st = 'n'; e._path = null; S.ents.push(e); back.push(eName(e));
  }
  if (back.length) log(`${back.join('、')}一直等著你，這時候迎了上來，跟在你身後。`, 'good');
  if (gone.length) log(`${gone.join('、')}的合約早就到期了，沒再等你。`, 'sys');
}
// 等著的同伴站著不動
{ const nt0 = npcTurn; npcTurn = function (e) { if (e.frWait) return; return nt0(e); }; }

/* ---------- 頭上按鈕：伍長「軍務」打開前線面板 ---------- */
Object.assign(HB, { fr_duty: ['ui_rumor', '軍務'] });
{ const to0 = talkOpts;
  talkOpts = function (e, sub, atk) {
    const o = to0(e, sub, atk); if (sub || e.k !== 'npc' || !DEF[e.def].wu || !frF()) return o;
    o.unshift({ act: 'fr_duty', label: '軍務', extra: frF().done ? '去留' : '等、逃' }); return o;
  };
}
{ const ip0 = interactPanel; interactPanel = function (e, line) {
  ip0(e, line); if (!HEAD || HEAD.e !== e || !HEAD.on || !DEF[e.def].wu) return;
  HEAD.on.fr_duty = function () { headClose(); UI.jail(); };
}; }
// 制式裝備丟不掉（舊版 noDrop）
{ const di0 = dropItem; dropItem = function (idx) { const it = P.inv[idx]; if (it && it.fr && frF()) return log(LAWS.front.noDrop, 'bad'); return di0(idx); }; }

MAPS.front = {
  out: 1, name: '前線哨', desc: '關外最西的一道壕溝。北邊是紅霧，南邊是山崖，中間這一條就是破曉軍團的前線。', entry: FR_ARRIVE,
  dawn: '天亮了。霧牆退了一點，壕溝裡的水結了一層薄冰。',
  areas: FR_AREAS, lairs: [], layout: {}, exits: [],
  marks: [['營門', 55, 24], ['傷兵帳', 67, 30], ['墳', 45, 43]],
  ground: frGround, fx: (...a) => frFx(...a), build: buildFront,
  tick() { if (typeof frontTick === 'function') frontTick(); },
  init() {
    const F = frF(); if (F && !F.mates) F.mates = FR_NPCS.filter(d => d.frm).map(d => d.id);
    for (const d of FR_NPCS) if (!d.frm || !F || F.mates.includes(d.id)) S.ents.push(mkNpc(d));
  }
};

/* ---------- 說明 ---------- */
{ const HP0 = helpPages; helpPages = function () {
  const p = HP0(), J = LAW.JAIL, Fr = LAW.FRONT;
  p.push(['判決與前線', kv([
    ['坐牢', `輕罪坐牢（通緝值每 10 一天）。人在牢裡照常走動，左上的小框寫罪名、判決、還剩多久；撞床睡到下一件事或出獄，R 睡 1 小時。刑滿牢門自己開，案子了結、通緝歸零`],
    ['判決', `重罪被拿下就算判決分數 J（善惡、罪行、苦主、有沒有人保、自首、會武）。J ≥ ${LAW.JUDGE_J_DEATH} 判斬，否則押前線；軍規管的（殺破曉的人、逃兵）更重`],
    ['待決', `王法：斬 ${LAW.PEND_H.wang.death} 小時、前線 ${LAW.PEND_H.wang.front} 小時後執行。牢飯一天兩頓（${J.meals.join('、')} 點），執行前 ${J.notice.join('／')} 小時預告`],
    ['撈人', `每天 ${J.visitHour}:00 會客：破曉（改押前線）、天星（買命）、鴉衛（欠一件事）、祭祀處（請命減一等）、黑水（劫囚，成逃犯）。站在柵外，撞牢門跟他說話`],
    ['自己出去', '撞牢門：黑夜撬鎖逃獄（看神、身手）、買通獄卒、近 30 天有善行的可以贖罪改判坐牢 7 天'],
    ['伏法', '時候到了就是結局。義莊嫌隙 3 以上的，沒人收屍'],
    ['押前線', `${Fr.days} 天三波（破曉撈的 ${Fr.daysDawn} 天），每波第 ${Fr.waves.join('、')} 天黃昏。背包封存，發制式裝備；每波前醫官補滿，打起來不能退；死在前線就是結局`],
    ['前線的日子', `一次等 1 小時，一天兩餐，白天疲累 ×${Fr.fatMult}。逃離前線成逃犯、再被捕判斬。期滿放人、通緝歸零，可以留下入伍`]])]);
  return p;
}; }
HELP_CAT['判決與前線'] = 2;
// 營柵裡有帳篷、營火，寒意照鎮上算（壕溝外、無人地照野外）
{ const ex0 = exposure; exposure = function () { if (mapId() === 'front' && P.y >= 25) return 'town'; return ex0(); }; }
