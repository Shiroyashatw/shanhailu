'use strict';
/* V2-UE 崑崙丘的節與活動（畫在 art_klx.js；接 fest_local.js 的 FLX）。
 * 一、霧散日（崑崙丘・破曉最前線，秋 15 日 05–19 時）：一年就這一天，紅霧退得一乾二淨（霧級 0、天是藍的、不下雪）；
 *   營裡曬甲、修柵欄，營南立一排陣亡木牌：拿上一隊的遺物（家書、名牌、下都的木牌）認那塊沒名字的牌；在牌前點河燈（名火，節攤買），一年紅霧對你淡一成五。
 *   平常被血霧牆封著的西邊古碑，這天露出一條路（只到 19 時；霧回來的時候人還在裡面，會被推出來、侵蝕 +3）：古碑一條見聞、古鏡台一面古鏡（一次）。
 * 二、放鴉日（三危・鴉衛祖地岩縫口，春 20 日 06–19 時）：外人可以在岩縫口看；挑鴉的老鴉衛讓你「選鴉」（三輪、每輪三隻挑最好的：羽有光、眼亮、站得穩）；
 *   這天也是一年一次的大賽鴉（獎加倍）；傍晚到望霧崖看鴉群歸巢（見聞）；帶著自己的馴鴉去看過，牠往後能多飛一張圖（去過的圖相鄰的圖）。
 * 三、賽鴉（三危鴉樁，每季 20 日 10–19 時）：五隻鴉飛到崑崙丘營再飛回來；16 時前押注（看近三場名次與今天的風），17 時唱名。
 *   自己的馴鴉餵過、放過合起來三回以上就能報名（餵鴉食、放鴉看一眼都算），跑進前三有獎。
 * 存檔 S.klx.fest { plaque 認牌那年, lit [年, 第幾塊], lampY 名火那年, mirror 拿過古鏡, pick 選過鴉那年, pickN 選對幾隻, far 馴鴉飛得遠, flock 看過鴉群那年 }、
 *   S.klx.race { fed 餵過, fly 放過, bet { d, i, n }, me 報名那天, done 結算過的日, last 上一場 { d, order, me, won } }。
 * 測試鉤：window.KLX_FORCE = { win: 0–5（5＝你的鴉）, pick: [每輪對的那一隻] }。 */
const KLXF = { lampMul: 0.85, ruinY: 44, ruin: [3, 44], reliq: [5, 43], betClose: 960, raceAt: 1020, bet: [10, 30], fenceH: 60, armorM: 30, raceNeed: 3 };
const klxFS = () => klxS().fest;
const klxRS = () => { const r = klxS().race; if (r.fed === undefined) Object.assign(r, { fed: 0, fly: 0 }); return r; };

/* ---------- 物品 ---------- */
Object.assign(ITEMS, {
  klx_lamp: { n: '河燈', t: 'tool', v: 6, w: 0, ic: 'klx_lamp', desc: '霧散日營裡紮的紙燈，燈芯上寫一個名字。點在陣亡木牌前，叫名火；點過的那一年，紅霧對你淡一點。' },
  klx_food: { n: '鴉食', t: 'goods', v: 3, w: 0, ic: 'klx_food', desc: '炒過的麥粒拌肉乾末，鴉衛餵鴉用的。拿給自己的馴鴉吃，牠跟你親，賽鴉也跑得動。' },
  klx_mirror: { n: '霧裡的古鏡', t: 'valuable', v: 160, w: 1, ic: 'klx_mirror', desc: '霧散日從血霧牆後的古鏡台上取下的青銅鏡。鏡面磨得很亮，照出來的天是藍的。' }
});
Object.assign(SHL_LORE.CODEX, {
  c_klx_wusan: { cat: '地理', title: '霧散日', text: '一年有一天，崑崙丘的紅霧退得一乾二淨，天是藍的。破曉的兵這天曬甲、修柵欄，在營南的木牌前點名火。沒有人說得清霧為什麼退，只知道明天它會回來。' },
  c_klx_stele: { cat: '地理', title: '霧裡的古碑', text: '血霧牆後頭一塊白玉碑，字是往下刻的，一行一行像階梯：「上一層，霧輕一分；下一層，人輕一分。」碑底刻著一扇門的形狀——就是丘口後頭那道青銅門。' },
  c_klx_flock: { cat: '地理', title: '鴉群歸巢', text: '放鴉日的傍晚，三危所有的鴉一齊從崑崙丘那邊飛回來，黑壓壓一片從望霧崖底下翻上來。老鴉衛說，鴉群記得每一條路，年輕的鴉跟著飛一次就記住了。' },
  c_klx_race: { cat: '地理', title: '賽鴉', text: '鴉衛每季二十日在鴉樁賽鴉：五隻鴉飛到崑崙丘營、繞旗桿一圈再飛回來。押注的人看近三場的名次，也看風——有的鴉逆風穩，有的順風快。' }
});

/* ---------- 三個節（FLX） ---------- */
const KLX_PLQ = [[68, 38], [70, 38], [72, 38], [74, 38]], KLX_NONAME = 2;   // 第三塊沒有名字
const klxYear = () => flYear(S.t);
const klxPlqV = (i) => { const s = klxFS(), y = klxYear(); return s.lit && s.lit[0] === y && s.lit[1] === i ? 3 : i === KLX_NONAME ? (s.plaque !== undefined ? 2 : 1) : 0; };
FLX.klx_wusan = { n: '霧散日', where: '崑崙丘・破曉最前線', map: 'kunlun', at: [2, 15], days: 1, hours: [300, 1140], crowd: [71, 35, 3, 360, 1080],
  who: (d) => d.map === 'kunlun' && !d.capt && !d.tower && !d.medic && !d.qm && !/^kl_pil/.test(d.id),
  get deco() { return KLX_PLQ.map(([x, y], i) => [x, y, O.KLX_PLAQUE, S ? klxPlqV(i) : i === KLX_NONAME ? 1 : 0]).concat([[69, 28, O.KLX_ARMOR, 0], [72, 28, O.KLX_ARMOR, 1], [78, 37, O.FL_STALL, 30]]); } };
FLX.klx_fangya = { n: '放鴉日', where: '三危・鴉衛祖地岩縫口', map: 'sanwei', at: [0, 20], days: 1, hours: [360, 1140], crowd: [31, 21, 2, 420, 1080], who: (d) => d.map === 'sanwei' && !/^sw3_(post|keeper)$/.test(d.id),
  deco: [[30, 18, O.KLX_CAGE, 0], [32, 18, O.KLX_CAGE, 1], [33, 22, O.FL_STALL, 31], [30, 44, O.KLX_RACEBD, 0]] };
// 賽鴉：每季 20 日（春季那一場就是放鴉日的大賽鴉）
// 春季那一天兩個節同一張圖：flHere 取先登記的賽鴉，所以賽鴉的擺設、聚人在放鴉日改成放鴉日的（加上鴉樁的榜）；日期卡取後登記的放鴉日
const klxFyDay = () => S && flIs('klx_fangya');
FLX.klx_saiya = { n: '賽鴉', where: '三危鴉樁', map: 'sanwei', get at() { return [S ? SHL_TIME.seasonOf(S.t) : 0, 20]; }, days: 1, hours: [600, 1140],
  get crowd() { return klxFyDay() ? FLX.klx_fangya.crowd : [30, 45, 2, 840, 1080]; },
  who: (d) => (klxFyDay() ? FLX.klx_fangya.who(d) : d.map === 'sanwei' && !/^sw3_(keeper|head)$/.test(d.id)),
  get deco() { return klxFyDay() ? FLX.klx_fangya.deco : [[30, 44, O.KLX_RACEBD, 0], [31, 47, O.FL_STALL, 32]]; } };
for (const id of ['klx_wusan', 'klx_saiya', 'klx_fangya']) { FL_IDS.push(id); flExtra(id); }
Object.assign(UD_AT, { klx_wusan: '崑崙丘營', klx_fangya: '三危岩縫口', klx_saiya: '三危鴉樁' });
Object.assign(UD_DO, { klx_wusan: '紅霧退盡：曬甲、修柵欄、拿遺物認無名木牌、牌前點名火（一年霧淡一成五）；血霧牆後的古碑只今天走得到。',
  klx_fangya: '選鴉（挑最好的鴉）、大賽鴉獎加倍、傍晚望霧崖看鴉群歸巢；帶著馴鴉去看，牠能多飛一張圖。',
  klx_saiya: '五隻鴉飛崑崙丘營來回：16 時前押注，17 時唱名；自己的馴鴉餵過放過三回能報名。' });
Object.assign(FL_STR.today, { klx_wusan: '今天霧散日：崑崙丘的紅霧退得一乾二淨，天是藍的。營裡在曬甲，營南的木牌前有人點燈。西邊的血霧牆後露出了一條路——日落前要回來。',
  klx_fangya: '今天放鴉日：岩縫口擺滿了鴉籠，外人可以在口子上看。今天也是一年一次的大賽鴉。', klx_saiya: '今天鴉樁賽鴉：16 時前押注，17 時唱名。' });
Object.assign(FL_STR.eve, { klx_wusan: '霧好像淡了一點。營裡的人說，明天是霧散日。', klx_fangya: '明天放鴉日，岩縫口在搬鴉籠。', klx_saiya: '明天鴉樁賽鴉。' });
Object.assign(FL_STR.talk, { klx_wusan: ['一年就今天看得見藍天。', '沒名字的那塊牌，誰拿得出東西來認？', '西邊那塊碑，霧回來之前要出來。'],
  klx_fangya: ['挑鴉看三樣：羽、眼、站相。', '傍晚去望霧崖，鴉群全回來。'], klx_saiya: ['黑旋逆風穩，今天風大押牠。', '雪尾順風快，可惜今天頂風。', '押注到四點，五點唱名。'] });
// 沒有鎮的圖：換日自己說那一句（game.js 的 dawn 只在有鎮的圖叫 festDawn）
{ const D0 = dawn; dawn = function () {
  D0(); if (!S || P._away || !outdoors() || townHere()) return;
  for (const id of ['klx_wusan', 'klx_fangya', 'klx_saiya']) { const F = FLX[id]; if (F.map !== mapId()) continue;
    if (id === 'klx_saiya' && SHL_TIME.seasonOf(S.t) === 0) continue;   // 春季那場併在放鴉日裡說
    const d0 = flDoy(S.t) - flStart(F); if (d0 === 0) log(FL_STR.today[id], 'good'); else if (d0 === -1) log(FL_STR.eve[id], 'sys'); }
}; }

/* ---------- 節攤 ---------- */
FL_GOODS[30] = [['klx_lamp', 6, 6]]; FL_GOODS[31] = [['klx_food', 8, 3]]; FL_GOODS[32] = [['klx_food', 6, 3]];
FL_STALL_FOR[30] = 'klx_wusan'; FL_STALL_FOR[31] = 'klx_fangya'; FL_STALL_FOR[32] = 'klx_saiya';
FL_STALL_N[30] = '河燈攤'; FL_STALL_N[31] = '鴉食攤'; FL_STALL_N[32] = '鴉樁邊的鴉食攤';
FL_STALL_T[30] = '伙房老兵紮的紙燈，燈芯上替你寫一個名字。點在木牌前，叫名火。'; FL_STALL_T[31] = '鴉衛的孩子在賣鴉食，一小包一小包。'; FL_STALL_T[32] = '賽鴉的日子，樁邊有人賣鴉食。';

/* ---------- 節裡才來的人 ---------- */
Object.assign(FL_NPC, {
  klx_wfence: ['klx_wusan', '修柵欄的老兵', '霧散日', 'soldier', 'frank', [82, 31], flL({ head: 'band', hat: '#8a3a2a', hair: '#8a847a', skin: 2, body: 'armor', cloth: '#6a5a44', pants: '#3a3430', beardStyle: 'full' }),
    ['「一年就今天看得清柵欄爛在哪。」', '「搭把手？一個時辰就好。」'], { lookAsIs: 1 }],
  klx_wname: ['klx_wusan', '刻牌的老兵', '霧散日', 'soldier', 'quiet', [71, 36], flL({ head: 'bald', hair: '#5a5048', skin: 3, body: 'tunic', cloth: '#4a5a4a', pants: '#2a2622', hand: 'hammer' }),
    ['「第三塊沒名字。誰拿得出他的東西，我就刻上去。」', '「牌前點一盞燈，霧認得那個名字。」'], { lookAsIs: 1 }],
  klx_fyold: ['klx_fangya', '挑鴉的老鴉衛', '放鴉日', 'drifter', 'quiet', [33, 20], flL({ head: 'hood', hat: '#1e1c24', hair: '#c8c2b8', skin: 1, body: 'robe', cloth: '#2a2630', trim: '#6a5a7a', pants: '#1e1c24', mask: 1 }),
    ['「好鴉看三樣：羽有光、眼亮、站得穩。」', '「外人在口子上看就好，別往裡走。」'], { lookAsIs: 1 }],
  klx_bookie: ['klx_saiya', '收注的鴉衛', '賽鴉', 'trader', 'stingy', [29, 45], flL({ head: 'hat', hat: '#3a2a2a', hair: '#2a2420', skin: 2, body: 'tunic', cloth: '#3a3442', pants: '#1e1c24', hand: 'abacus' }),
    ['「押哪隻？四點前收注。」', '「近三場的名次寫在榜上，自己看。」'], { lookAsIs: 1 }],
  klx_bet1: ['klx_saiya', '押注的鴉衛', '賽鴉', 'drifter', 'hot', [31, 46], flL({ head: 'short', hair: '#1a1a1a', skin: 3, body: 'tunic', cloth: '#4a3a5e', pants: '#2a2622' }),
    ['「黑旋逆風穩！今天頂風，押牠準沒錯。」', '「上回押雪尾輸了半個月的餉。」'], { lookAsIs: 1 }],
  klx_bet2: ['klx_saiya', '看熱鬧的石屋坪人', '賽鴉', 'herb', 'mild', [31, 43], flL({ head: 'bun', hair: '#4a3a2a', skin: 1, body: 'dress', cloth: '#7a6a4a', pants: '#4a4034' }),
    ['「我不押，我看鴉飛回來那一下。」', '「斷翎那隻老是第三，你說怪不怪。」'], { lookAsIs: 1 }]
});
for (const id of Object.keys(FL_NPC)) if (/^klx_/.test(id)) flDefNpc(id);

/* ---------- 霧散日：紅霧退盡、天藍、牆後一條路 ---------- */
const klxWusan = () => S && mapId() === 'kunlun' && flOn('klx_wusan');
const KLXR = { on: false, ks: [] };   // 牆後那條路：挖開的格子 [k, OB, GR]
const klxRuinIn = (x, y) => y >= KLXF.ruinY - 1 && y <= KLXF.ruinY + 1 && x <= klWallX(y) + 1;
{ const MF0 = klMistF; klMistF = function (x, y) { const f = MF0(x, y); if (!klxWusan()) return f; return f >= 5 && !klxRuinIn(x, y) ? f : 0; }; }
{ const W0 = SHL_TIME.weatherHere; SHL_TIME.weatherHere = function (t, loc) { const w = W0(t, loc), L = loc || (S && MAPS[mapId()] && MAPS[mapId()].wx); return L === 'kunlun' && S && flOn('klx_wusan', t) ? 'clear' : w; }; }
{ const FX0 = MAPS.kunlun.fx; MAPS.kunlun.fx = function (now, x0, y0, x1, y1, na, post) {
  if (post && klxWusan()) { R(vg, `rgba(120,170,230,${.08 - na * .04})`, 0, 0, VW, VH); if (typeof klxEvFx === 'function') klxEvFx(now, post); return; }
  FX0(now, x0, y0, x1, y1, na, post); if (typeof klxEvFx === 'function') klxEvFx(now, post);
}; }
// 每格畫面：路開、路關（冪等）；霧回來時人還在裡面就被推出來
function klxRuinSync() {
  const want = klxWusan();
  if (want !== KLXR.on || (want && KLXR.ks.some(([k]) => OB[k] === O.KL_MIST))) {
    if (want) {
      KLXR.ks = [];
      for (let y = KLXF.ruinY - 1; y <= KLXF.ruinY + 1; y++) for (let x = 2; x <= klWallX(y) + 1; x++) { const k = K(x, y); if (OB[k] !== O.KL_MIST && !(x === KLXF.ruin[0] && y === KLXF.ruin[1])) continue; KLXR.ks.push([k, OB[k], GR[k]]); OB[k] = 0; GR[k] = G.KLJADE; }
      const [rx, ry] = KLXF.ruin, [qx, qy] = KLXF.reliq; OB[K(rx, ry)] = O.KLX_RUIN; OB[K(qx, qy)] = O.KLX_RELIQ; OVAR[K(qx, qy)] = klxFS().mirror ? 1 : 0;
    } else if (mapId() === 'kunlun') {
      for (const [k, o, g] of KLXR.ks) { OB[k] = o; GR[k] = g; }
      if (P.x <= klWallX(P.y) && klxRuinIn(P.x, P.y)) { P.x = Math.ceil(klWallX(P.y)) + 2; P._path = null; corruptAdd(3, '霧散日過了，紅霧回來'); log('天邊一暗，紅霧從四面合回來。你摸著牆根退出來，喉嚨發甜。', 'bad'); }
      KLXR.ks = [];
    }
    KLXR.on = want; if (typeof GCACHE !== 'undefined') GCACHE.clear();
  }
}
WK_SYNC.push(() => { if (S && P && mapId() === 'kunlun') klxRuinSync(); else KLXR.on = false; });
Object.assign(ODEF[O.KLX_RUIN], {
  use() { loreAdd('c_klx_stele', '霧散日'); passTime(10, {}); UI.info('霧裡的古碑', '一塊白玉碑，字是往下刻的，一行一行像階梯：\n「上一層，霧輕一分；下一層，人輕一分。」\n碑底刻著一扇門——就是丘口後頭那道青銅門。\n\n（日落前要出去。）'); },
  hint() { return { how: '撞上去', act: '讀碑', t: '', st: '只有霧散日走得到', off: false }; }
});
Object.assign(ODEF[O.KLX_RELIQ], {
  use(x, y, k) { const s = klxFS(); if (s.mirror) return UI.info('古鏡台', '台上空了，留著一圈鏡子壓出來的印。');
    s.mirror = 1; mapSet(k, O.KLX_RELIQ, 1); addItem('klx_mirror', 1); log('你從古鏡台上取下一面青銅鏡。鏡面照出來的天，是藍的。', 'good'); UI.refresh(); },
  hint(k) { return { how: '撞上去', act: '取古鏡', t: '', st: OVAR[k] ? '空了' : '一次', off: !!OVAR[k] }; }
});
// 陣亡木牌：認無名牌、點名火
Object.assign(ODEF[O.KLX_PLAQUE], {
  use(x, y, k) {
    const i = KLX_PLQ.findIndex(([a, b]) => a === x && b === y), s = klxFS(), v = OVAR[k] | 0, y0 = klxYear();
    const relic = ['kl_letter', 'kl_tag', 'klx_tag'].find(id => ITEMS[id] && countItem(id));
    const opts = [];
    if (i === KLX_NONAME && s.plaque === undefined) opts.push([relic ? `拿${ITEMS[relic].n}來認` : '拿遺物來認（身上沒有家書、名牌或下都的木牌）', relic ? () => {
      takeItems(relic, 1); s.plaque = y0; mapSet(k, O.KLX_PLAQUE, klxPlqV(i)); facRep('dawn', 2, '認了無名木牌'); loreAdd('c_klx_wusan', '認牌');
      const nm = NPC_GEN.nameOf('klx_plq' + wseed(), 'soldier', 'm'); log(`刻牌的老兵對著${ITEMS[relic].n}看了很久，在牌上刻下「${nm}」。`, 'good'); UI.refresh();
    } : null]);
    if (s.lampY !== y0) opts.push([countItem('klx_lamp') ? '點一盞河燈（名火）' : '點一盞河燈（身上沒有，營南的攤子買）', countItem('klx_lamp') ? () => {
      takeItems('klx_lamp', 1); s.lampY = y0; s.lit = [y0, i]; mapSet(k, O.KLX_PLAQUE, 3); loreAdd('c_klx_wusan', '名火');
      log('你在牌前點起河燈。燈芯上的名字燒得很慢。（這一年，紅霧對你淡一成五）', 'good'); UI.float(x, y, '名火', '#f0c060'); UI.refresh();
    } : null]);
    UI.choice('陣亡木牌', (i === KLX_NONAME && s.plaque === undefined ? '一塊沒有名字的木牌。底下壓著一雙破草鞋。' : v === 3 ? '牌前一盞河燈，燈芯上的名字燒得很慢。' : '木牌上刻著名字、番號，和「未歸」兩個字。') + (i === KLX_NONAME && s.plaque === undefined && !relic ? '\n\n（認這塊牌要上一隊的遺物：沒寄出的家書、亡卒名牌或下都的木牌。）' : '')
      + (s.lampY !== y0 && !countItem('klx_lamp') ? '\n（牌前點名火要一盞河燈，營南的攤子賣。）' : '') + (flOn('klx_wusan') ? '' : '\n\n（只有霧散日擺出來。）'), opts.concat([['離開']]));
  },
  hint(k) { const v = OVAR[k] | 0; return { how: '撞上去', act: v === 1 ? '認無名木牌' : '看木牌', t: '', st: v === 3 ? '名火點著' : klxFS().lampY === klxYear() ? '' : '可點名火', off: false }; }
});
Object.assign(ODEF[O.KLX_ARMOR], {
  use() { if (!flOn('klx_wusan')) return UI.info('曬甲架', ODEF[O.KLX_ARMOR].t);
    if (flDid('klx_armor')) return log('甲你今天幫著翻過了。');
    actRing(KLXF.armorM, '翻甲', () => { passTime(KLXF.armorM, { safe: 1 }); if (S.over) return; flMark('klx_armor'); facRep('dawn', 1, '霧散日幫著曬甲'); log('你幫著把甲片一片片翻過來曬。甲片背面刻著各國的番號，三國的舊甲拼在一起。', 'good'); UI.refresh(); }); },
  hint() { const on = flOn('klx_wusan'), did = on && flDid('klx_armor'); return { how: '撞上去', act: '幫著翻甲', t: '半小時', st: did ? '今天翻過了' : on ? '破曉聲望' : '', off: !on || did }; }
});
// 名火：一年紅霧淡一成五（崑崙丘、三危、下都都算）
{ const MM0 = klMistMul; klMistMul = function () { const m = MM0(); return S && S.klx && S.klx.fest && S.klx.fest.lampY === flYear(S.t) ? m * KLXF.lampMul : m; }; }

/* ---------- 放鴉日：選鴉、鴉群歸巢、馴鴉多飛一張圖 ---------- */
// 一隻鴉的樣子：羽 0 有光／1 暗／2 亂，眼 0 亮／1 濁，站 0 穩／1 縮／2 單腳；好鴉＝0,0,0
const KLX_CROWI = new Map();
function klxCrowImg(f, e, s) {
  const key = f + ',' + e + ',' + s; if (KLX_CROWI.has(key)) return KLX_CROWI.get(key);
  const [c, g] = mkc(48, 48), OUT = '#120e14';
  R(g, '#d8d0c0', 0, 0, 48, 48); R(g, '#8a6a44', 4, 40, 40, 3);   // 棲木
  const dy = s === 1 ? 4 : 0, body = f === 1 ? '#2a2830' : '#1a1820';
  R(g, OUT, 13, 18 + dy, 22, 18 - dy); R(g, body, 14, 19 + dy, 20, 16 - dy);   // 身
  R(g, OUT, 30, 12 + dy, 12, 11); R(g, body, 31, 13 + dy, 10, 9);   // 頭
  R(g, OUT, 41, 16 + dy, 6, 3); R(g, '#3a3640', 41, 17 + dy, 5, 1);   // 喙
  R(g, OUT, 4, 24 + dy, 11, 5); R(g, body, 5, 25 + dy, 10, 3);   // 尾
  if (f === 0) { R(g, '#4a5a8a', 16, 21 + dy, 14, 2); R(g, '#6a7ab0', 18, 21 + dy, 6, 1); R(g, '#4a5a8a', 32, 14 + dy, 5, 1); }   // 羽光
  if (f === 2) for (const [x, y] of [[15, 17], [20, 16], [26, 17], [12, 22], [33, 19]]) R(g, OUT, x, y + dy, 2, 3);   // 亂羽
  R(g, e === 0 ? '#f0e0a0' : '#8a8478', 36, 15 + dy, 3, 3); R(g, OUT, 37, 16 + dy, 1, 1);   // 眼
  if (e === 1) R(g, '#b8b0a0', 36, 15 + dy, 2, 1);
  const leg = '#3a3030'; R(g, leg, 20, 36, 2, 4); if (s !== 2) R(g, leg, 27, 36, 2, 4); else R(g, leg, 26, 33, 3, 2);
  const u = c.toDataURL(); KLX_CROWI.set(key, u); return u;
}
function klxPickRounds() {
  const y = klxYear(), F = window.KLX_FORCE, out = [];
  for (let r = 0; r < 3; r++) {
    const good = F && F.pick ? F.pick[r] : Math.floor(wr('klx:pick', y * 3 + r, 0) * 3), crows = [];
    for (let i = 0; i < 3; i++) {
      if (i === good) { crows.push([0, 0, 0]); continue; }
      const a = wr('klx:pick', y * 3 + r, i + 1), b = wr('klx:pick', y * 3 + r, i + 4);
      const t = [a < .45 ? 1 + (b < .5 ? 0 : 1) : 0, a >= .45 && a < .75 ? 1 : 0, a >= .75 ? 1 + (b < .5 ? 0 : 1) : 0];   // 只差一樣，眼力要好
      crows.push(t);
    }
    out.push({ good, crows });
  }
  return out;
}
function klxPickPanel() {
  const R0 = klxPickRounds(), st = { r: 0, ok: 0 };
  openPanel({ locked: 0,
    render() {
      if (st.r >= 3) return { title: '選鴉', body: `<p>三輪挑對 ${st.ok} 隻。</p><p class="note">${st.ok >= 2 ? '老鴉衛點了點頭：「眼力不錯。」' : '老鴉衛搖頭：「羽、眼、站相，回去再看看。」'}</p><div class="acts"><button class="opt" data-act="close">好</button></div>` };
      const Rr = R0[st.r];
      return { title: `選鴉（第 ${st.r + 1} 輪／3）`, body: `<p>籠裡抓出三隻，挑最好的那隻。好鴉：<b>羽有光、眼亮、站得穩</b>。</p><div class="acts" style="display:flex;gap:12px">${Rr.crows.map((c, i) =>
        `<button class="opt" data-act="pick" data-arg="${i}" style="display:flex;flex-direction:column;align-items:center"><img src="${klxCrowImg(...c)}" width="96" height="96" style="image-rendering:pixelated" alt="第 ${i + 1} 隻"><span>第 ${i + 1} 隻</span></button>`).join('')}</div>` };
    },
    on: { pick(i) { if (st.r >= 3) return; if (+i === R0[st.r].good) st.ok++; st.r++; if (st.r >= 3) klxPickDone(st.ok); } }
  });
}
function klxPickDone(ok) {
  const s = klxFS(); s.pick = klxYear(); s.pickN = ok;
  if (ok >= 2) { facRep('crow', 2, '放鴉日選鴉'); addItem('klx_food', 2); log(`你三輪挑對了 ${ok} 隻。老鴉衛塞給你兩包鴉食。`, 'good'); }
  else log(`你三輪只挑對了 ${ok} 隻。`, 'sys');
  if (ok === 3 && ITEMS.sw3_feather) { addItem('sw3_feather', 1); log('「三輪全對。」老鴉衛從籠裡拔了一根尾羽給你。', 'good'); }
  UI.refresh();
}
// 傍晚望霧崖：鴉群歸巢（見聞）；帶著馴鴉，牠學會多飛一張圖
{ const U0 = ODEF[O.SW3_LOOKOUT].use; ODEF[O.SW3_LOOKOUT].use = function (...a) {
  const m = SHL_TIME.minOfDay(S.t);
  if (!(flIs('klx_fangya') && m >= 1020 && m < 1140)) return U0.apply(this, a);
  const s = klxFS(); loreAdd('c_klx_flock', '放鴉日'); s.flock = klxYear(); passTime(20, {});
  let t = '夕陽底下，三危所有的鴉一齊從崑崙丘那邊飛回來，黑壓壓一片從崖底翻上來，翅膀的風颳得人睜不開眼。';
  if (countItem('sw3_raven')) { if (!s.far) { s.far = 1; t += '\n\n你的馴鴉在你肩上叫了一聲，跟著鴉群飛了一圈才回來。往後牠能多飛一張圖（去過的地方相鄰的那幾張）。'; log('你的馴鴉跟著鴉群飛了一圈。往後牠能飛得更遠。', 'good'); } else t += '\n\n你的馴鴉跟著叫了幾聲。'; }
  UI.info('望霧崖・鴉群歸巢', t);
}; }
const klxFarMaps = () => { const been = Object.keys(MAPS).filter(id => MAPS[id].out && wmBeen(id)); const out = new Set();
  for (const m of been) for (const e of MAPS[m].exits || []) if (MAPS[e.to] && MAPS[e.to].out && MAPS[e.to].name && !wmBeen(e.to) && e.to !== 'kunlun') out.add(e.to); return [...out]; };
{ const RU0 = sw3RavenUse; sw3RavenUse = function () {
  const s = klxFS(), far = s.far ? klxFarMaps() : [];
  if (!far.length || sw3S().rvBack > S.t) return RU0();
  UI.choice('放鴉', '鴉跟著鴉群飛過一回，認得更遠的路了。', [['近處（去過的地方）', () => RU0()]].concat(far.map(id => [`飛遠一點：${MAPS[id].name}`, () => UI.info('放鴉', sw3RavenLook(id))])).concat([['不放']]));
}; }
// 放過、餵過都算進賽鴉的報名條件
{ const RL0 = sw3RavenLook; sw3RavenLook = function (id) { const r = RL0(id); if (r) klxRS().fly++; return r; }; }
{ const U0 = useItem; useItem = function (idx) {
  const it = P.inv[idx];
  if (it && it.id === 'klx_food') { if (!countItem('sw3_raven')) return log('你沒有馴鴉可以餵。鴉食是給鴉吃的。'); removeItem(idx, 1); klxRS().fed++; passTime(5, {});
    log(`你把鴉食攤在手心，馴鴉一粒一粒啄乾淨了。（餵過、放過共 ${klxRS().fed + klxRS().fly} 回）`, 'good'); UI.refresh(); return; }
  return U0(idx);
}; }
{ const ia0 = itemActs; itemActs = function (it) { const a = ia0(it); if (it.id === 'klx_food') a.unshift(['use', '餵鴉']); return a; }; }

/* ---------- 賽鴉 ---------- */
// 五隻鴉：名字、底子、愛什麼風（head 逆風穩、tail 順風快）
const KLX_CROWS = [['黑旋', .62, 'head'], ['雪尾', .66, 'tail'], ['斷翎', .55, 'head'], ['阿九', .58, 'tail'], ['老墨', .52, 'head']];
const klxRaceWind = (d) => (wr('klx:race', d, 0) < .5 ? 'head' : 'tail');   // 那天往崑崙丘是頂風還是順風
const klxRaceDay = (d) => (d - 1) % SHL_DATA.TIME.SEASON_DAYS === 19;
const klxCanEnter = () => !!countItem('sw3_raven') && klxRS().fed + klxRS().fly >= KLXF.raceNeed;
const klxMeRate = () => .4 + .03 * Math.min(10, klxRS().fed + klxRS().fly);
// 名次：分數＝底子＋風＋這一天的運氣；me：自己的鴉有沒有報名（第 5 號）
function klxRaceOrder(d, me) {
  const w = klxRaceWind(d), F = window.KLX_FORCE;
  const sc = KLX_CROWS.map(([, b, pref], i) => b + (pref === w ? .12 : -.04) + wr('klx:race', d, i + 1) * .45);
  if (me) sc.push(klxMeRate() + wr('klx:race', d, 9) * .45);
  const o = sc.map((v, i) => i).sort((a, b) => sc[b] - sc[a]);
  if (F && F.win !== undefined && o.includes(F.win)) { o.splice(o.indexOf(F.win), 1); o.unshift(F.win); }
  return o;
}
const klxForm = (i, d) => { const r = []; for (let k = 1; k <= 3; k++) { const dd = d - k * SHL_DATA.TIME.SEASON_DAYS; if (dd < 1) break; r.push(klxRaceOrder(dd, false).indexOf(i) + 1); } return r; };
// 賠率：照今天的風與底子排，熱門 1.8 倍到冷門 7 倍
function klxOdds(d) { const w = klxRaceWind(d), r = KLX_CROWS.map(([, b, pref], i) => [i, b + (pref === w ? .12 : -.04)]).sort((a, b) => b[1] - a[1]), o = []; r.forEach(([i], k) => (o[i] = [1.8, 2.5, 3.5, 5, 7][k])); return o; }
const klxBetWhy = () => { const r = klxRS(); return !flOn('klx_saiya') ? '今天不賽鴉' : SHL_TIME.minOfDay(S.t) >= KLXF.betClose ? '16:00 以後不收注' : r.bet && r.bet.d === day() ? '已經押了' : P.gold < KLXF.bet[0] ? '銀兩不夠' : ''; };
function klxBet() {
  const why = klxBetWhy(); if (why) { this.line = `「${why}。」`; return; }
  const d = day(), od = klxOdds(d), w = klxRaceWind(d);
  UI.choice('押賽鴉', `今天往崑崙丘是${w === 'head' ? '頂風' : '順風'}。\n` + KLX_CROWS.map(([n, , p], i) => `${n}：${p === 'head' ? '逆風穩' : '順風快'}・近三場 ${klxForm(i, d).join('、') || '沒跑過'}・${od[i]} 倍`).join('\n'),
    KLX_CROWS.flatMap(([n], i) => KLXF.bet.filter(v => v <= P.gold).map(v => [`押${n} ${v} 兩（中了拿 ${Math.round(v * od[i])}）`, () => { P.gold -= v; klxRS().bet = { d, i, n: v, x: od[i] }; log(`你押了${n} ${v} 兩。17 時唱名。`, 'sys'); UI.refresh(); }])).concat([['不押']]));
  this.line = '「看準了再押。」';
}
function klxEnter() {
  const r = klxRS(); if (!flOn('klx_saiya') || SHL_TIME.minOfDay(S.t) >= KLXF.betClose) { this.line = '「今天報不了名了。」'; return; }
  if (!klxCanEnter()) { this.line = `「你的鴉？${countItem('sw3_raven') ? `餵過放過才三回不到（${r.fed + r.fly}），飛不動的。` : '你沒有鴉。'}」`; return; }
  r.me = day(); this.line = '「好，第六隻。腿上綁根紅繩，別跟別人的弄混。」'; log('你的馴鴉報名了今天的賽鴉。', 'sys'); UI.refresh();
}
// 結算（每格畫面）：唱名時刻一過、這一場押了或報了名就結
function klxRaceSettle() {
  const r = klxRS(), d = r.bet ? r.bet.d : r.me; if (!d || r.done === d) return;
  if (day() === d && SHL_TIME.minOfDay(S.t) < KLXF.raceAt) return;
  r.done = d; const me = r.me === d, o = klxRaceOrder(d, me), big = SHL_TIME.seasonOf((d - 1) * 1440) === 0;   // 春季那場是放鴉日的大賽鴉
  const name = (i) => (i === 5 ? '你的鴉' : KLX_CROWS[i][0]), lines = o.map((i, k) => `${k + 1}. ${name(i)}`);
  let won = 0, t = '';
  if (r.bet && r.bet.d === d) { if (o[0] === r.bet.i) { won = Math.round(r.bet.n * r.bet.x); P.gold += won; t += `你押的${name(r.bet.i)}拿了頭名，收注的數給你 ${won} 兩。`; } else t += `你押的${name(r.bet.i)}跑了第 ${o.indexOf(r.bet.i) + 1}。`; r.bet = null; }
  if (me) { const k = o.indexOf(5); if (k < 3) { const pay = [60, 30, 15][k] * (big ? 2 : 1); P.gold += pay; facRep('crow', k === 0 ? 2 : 1, '賽鴉跑進前三'); t += `你的鴉跑了第 ${k + 1}，得 ${pay} 兩${big ? '（大賽鴉，加倍）' : ''}。`; won += pay; } else t += `你的鴉跑了第 ${k + 1}。`; }
  r.last = { d, order: o, me, won }; loreAdd('c_klx_race', '賽鴉');
  log(`【賽鴉唱名】${lines.join('　')}。${t}`, won ? 'good' : 'sys');
  if (mapId() === 'sanwei' && !P._away) UI.info('賽鴉唱名', lines.join('\n') + '\n\n' + t);
  UI.refresh();
}
WK_SYNC.push(() => { if (S && P && !S.over && S.klx && S.klx.race) klxRaceSettle(); });
function klxRaceBoard() {
  const r = klxRS(), d = day(), next = klxRaceDay(d) && SHL_TIME.minOfDay(S.t) < KLXF.raceAt ? '今天' : `每季 20 日（再 ${((19 - (d - 1) % 30) + 30) % 30 || 30} 天）`;
  const L = r.last ? `上一場（第 ${r.last.d} 天）：${r.last.order.map((i, k) => `${k + 1}. ${i === 5 ? '你的鴉' : KLX_CROWS[i][0]}`).join('　')}` : '還沒看過唱名。';
  return `賽鴉：五隻鴉飛到崑崙丘營再回來。下一場：${next}。16 時前押注，17 時唱名。\n\n` + KLX_CROWS.map(([n, , p], i) => `${n}（${p === 'head' ? '逆風穩' : '順風快'}）近三場：${klxForm(i, d).join('、') || '—'}`).join('\n') + '\n\n' + L
    + `\n\n你的馴鴉：${countItem('sw3_raven') ? `餵過、放過 ${r.fed + r.fly} 回${klxCanEnter() ? '，能報名' : `，要 ${KLXF.raceNeed} 回才能報名`}` : '沒有'}。`;
}
Object.assign(ODEF[O.KLX_RACEBD], { use() { UI.info('賽鴉榜', klxRaceBoard()); }, hint() { return { how: '撞上去', act: '看賽鴉榜', t: '', st: '每季 20 日', off: false }; } });

/* ---------- 輪盤上的動作 ---------- */
Object.assign(HB, { klx_fence: ['hammer', '修柵欄'], klx_pick: ['ui_quest', '選鴉'], klx_bet: ['ui_coin', '押賽鴉'], klx_enter: ['scroll', '馴鴉報名'], klx_board: ['scroll', '看榜'] });
WK_TALK.push((e) => {
  const d = e.def;
  if (d === 'klx_wfence') { const did = flDid('klx_fence'); return [{ act: 'klx_fence', label: '幫忙修柵欄', extra: did ? '今天修過了' : '1 小時・破曉聲望', dis: did }]; }
  if (d === 'klx_fyold') { const did = klxFS().pick === klxYear(); return [{ act: 'klx_pick', label: '選鴉', extra: did ? `今年選過了（對 ${klxFS().pickN}）` : '三輪、每輪挑最好的一隻', dis: did }]; }
  if (d === 'klx_bookie') { const w = klxBetWhy(), r = klxRS(); return [{ act: 'klx_bet', label: '押注', extra: w || `${KLXF.bet.join('／')} 兩`, dis: !!w },
    { act: 'klx_enter', label: '讓我的鴉報名', extra: r.me === day() ? '報了' : klxCanEnter() ? '前三有獎' : `餵過放過 ${r.fed + r.fly}／${KLXF.raceNeed}`, dis: r.me === day() || !klxCanEnter() }, { act: 'klx_board', label: '看榜', extra: '近三場、今天的風' }]; }
  return [];
});
Object.assign(WK_ON, {
  klx_fence() { if (flDid('klx_fence')) return; this.line = '「好，扶著這根。」';
    actRing(KLXF.fenceH, '修柵欄', () => { passTime(KLXF.fenceH, { safe: 1, fat: 4 }); if (S.over) return; flMark('klx_fence'); facRep('dawn', 1, '霧散日修柵欄'); addItem('kl_ration', 1); log('你跟著老兵把西邊爛掉的柵欄換了三根。他塞給你一份軍糧。', 'good'); UI.refresh(); }); },
  klx_pick() { this.line = '「看仔細。」'; setTimeout(klxPickPanel, 0); },
  klx_bet() { klxBet.call(this); }, klx_enter() { klxEnter.call(this); }, klx_board() { this.line = '「榜在那兒。」'; UI.info('賽鴉榜', klxRaceBoard()); }
});

/* ---------- 說明：各地的節 ---------- */
// 「各地的節」那一頁已經滿到要捲（tests/hint.js 不准捲），所以節的說明寫在崑崙丘、三危兩頁的頁尾
{ const HP0 = helpPages; helpPages = function () {
  const p = HP0(), add = (t, rows) => { const pg = p.find(x => x[0] === t); if (pg) pg[1] += kv(rows); };
  add('三危', [['放鴉日・賽鴉', '放鴉日春 20 日在岩縫口：選鴉（羽有光、眼亮、站得穩），傍晚望霧崖看鴉群，帶著馴鴉牠往後多飛一張圖。賽鴉每季 20 日在鴉樁：16 時前押注、17 時唱名；馴鴉餵過放過三回能報名，前三有獎（放鴉日加倍）']]);
  return p;
}; }
