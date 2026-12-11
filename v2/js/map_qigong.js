'use strict';
/* V2-SE 海外・奇肱國（圖代號 qigong，大區 haiwai）：一隻手臂的人住的島，什麼都做成會動的機關。從黑水渡的東渡搭海船約十八個時辰到奇肱碼頭（ferry.js 的渡口），再搭回去。
 * 地點：奇肱碼頭（吊貨的機關臂、驗貨的木人、外人客棧——外人只住這裡）、奇肱國（城：石板街、每戶門口一架風車；奇肱工坊、零件鋪、機關鳥鋪、食肆、匠舍）、
 *   千機總閣（同心圓的銅地：前廳陳列、內圈閣主工房、上鎖的圖紙庫）、天工盟議事廳（三張椅子：射日宗、千機閣、換骨樓那張空著、轉向牆）、
 *   試機場、飛車場（飛車、風袋、跑道）、機關林（轉刀樁、會換位置的踏板、倒下的大木人＝迷宮）、奇肱南灘（礁石、文玉、鮨魚）。
 * 招牌：修機關（齒輪盤面，四關）、天工盟（領一枚齒入盟；聲望 20 有交情、40 閣主傳授「機關」）、本地話聽不懂（詞本、通譯）、升空看一圈（整座島的圖、從此看得見踏板）、
 *   機關鳥（放出去兩個時辰：一圈之內的踏板與敵人都看得見）、訂做（押一半、等幾天、帶料便宜）。
 * 存檔 S.qg { member, learn, pz { 關: 1 }, pzDay, core 找回樞輪的日子, coreHave, plan { d, copied, wet }, planDay, spar 贏的日子, sky, guide 通譯陪到幾時,
 *   bird { m, x, y, until, cd }, pseen { 格: 日 }, orders [{ id, ready, rest }], seen }。
 * 測試鉤：window.QG_FORCE = { plate: 'dart'|'push'|'alarm', blade: true/false }。 */

const QGC = { lodge: 10, sky: 30, guide: 15, birdR: 9, birdH: 2, birdCd: 240, blade: 7, plateDart: 6, boom: 16, core: { mins: 30, pay: 15 }, plan: { pay: 12 }, star: { pay: 25 } };
const QG_BIRD_R = QGC.birdR;
const QG_ENTRY = [102, 40], QG_SPAR_AT = [60, 58], QG_HULK_AT = [14, 61];
const qgS = () => { const d = { member: 0, learn: 0, pz: {}, pzDay: -1, core: -1, coreHave: 0, plan: null, planDay: -1, spar: -1, sky: 0, guide: 0, bird: null, pseen: {}, orders: [], seen: 0, pday: -1 }; if (!S.qg) S.qg = d; for (const k in d) if (S.qg[k] === undefined) S.qg[k] = d[k]; return S.qg; };
const qgForce = (k) => window.QG_FORCE && k in window.QG_FORCE ? window.QG_FORCE[k] : undefined;
const qgHere = () => !!(S && mapId() === 'qigong');
const qgRep = () => repOf('tiangong');
const qgMember = () => !!(S && S.qg && S.qg.member);

/* ---------- 物品 ---------- */
Object.assign(ITEMS, {
  qg_gear: { n: '齒輪', t: 'material', v: 5, w: 0, ic: 'qg_gear', desc: '巴掌大的銅齒輪，齒磨得很齊。奇肱人說：一個齒不對，整座樓都停。' },
  qg_spring: { n: '發條', t: 'material', v: 6, w: 0, ic: 'qg_spring', desc: '捲得緊緊的鋼片。上一次弦，能讓機關自己走上 2 小時。' },
  qg_bird: { n: '機關鳥', t: 'tool', v: 60, w: 1, ic: 'qg_bird', verb: '放鳥', desc: `銅骨木羽的小鳥，上了弦會自己飛出去繞圈。放出去 ${QGC.birdH} 小時：一圈之內的敵人、藏著的踏板都看得見。飛回來要歇 4 小時才能再放。` },
  qg_xbow: { n: '折疊弩', t: 'weapon', v: 90, w: 2, ic: 'qg_xbow', slot: 'main', dmg: [7, 11], wtype: 'gong', desc: '奇肱人一隻手就拉得開的弩：弩臂折起來掛在腰上，一甩就張開。單手用，另一手還能拿盾。只在奇肱工坊訂做。' },
  qg_lamp: { n: '發條燈', t: 'tool', v: 30, w: 1, ic: 'qg_lamp', verb: '上弦', desc: '不燒油的燈：上一次弦，燈芯裡的小輪轉著發光，亮 4 小時（照明 +2）。' },
  qg_dict: { n: '奇肱詞本', t: 'tool', v: 25, w: 0, ic: 'qg_dict', desc: '一本畫滿手勢與齒輪記號的小冊子。帶在身上，奇肱人說的話大半聽得懂。' },
  qg_cake: { n: '海藻餅', t: 'food', v: 4, w: 0, ic: 'qg_cake', sat: 24, desc: '海藻和魚漿壓成的餅，烤得焦香，鹹鹹的。奇肱人的乾糧。' },
  qg_jade: { n: '文玉', t: 'valuable', v: 45, w: 0, ic: 'qg_jade', gift: 9, desc: '南灘礁石縫裡長的青玉，玉面上有天生的紋，像字又不是字。帶到遠處更值錢。' },
  qg_core: { n: '樞輪', t: 'quest', v: 0, w: 1, ic: 'qg_core', desc: '大木人胸口的那顆主輪。管圖紙的要拿回去看它為什麼停了。' },
  qg_plan: { n: '圖紙筒', t: 'quest', v: 0, w: 0, ic: 'qg_plan', desc: '一卷飛車的新圖紙，封著千機閣的蠟。要送到飛車場的車師手上。淋了雨就毀了。' },
  qg_planw: { n: '泡爛的圖紙', t: 'quest', v: 0, w: 0, ic: 'qg_planw', desc: '淋了雨的圖紙，墨線全糊了。拿回去給管圖紙的吧。' },
  qg_cog: { n: '天工齒', t: 'quest', v: 0, w: 0, ic: 'qg_cog', desc: '天工盟的齒：一枚缺了一個齒的小銅齒輪。千機總閣的人看見它，就當你是自己人。' },
  qg_snare: { n: '機關夾', t: 'tool', v: 20, w: 1, ic: 'qg_snare', verb: '下夾子', desc: '閣主教的機關：兩片帶齒的銅夾、一根發條。放在腳下或面前一格，什麼東西踩到都夾住 5 手、少兩成生命，用一次就壞。' }
});
Object.assign(SHL_DATA.ITEMS, {
  qg_gear: { name: '齒輪', g: '輪', wt: 0, stack: 20, type: 'mat', desc: ITEMS.qg_gear.desc }, qg_spring: { name: '發條', g: '條', wt: 0, stack: 20, type: 'mat', desc: ITEMS.qg_spring.desc }
});
SHL_DATA.BASES.qg_xbow = { name: '折疊弩', slot: 'main', g: '弩', ic: 'qg_xbow', wtype: 'gong', wt: 2, dmg: [7, 11], val: 90, desc: ITEMS.qg_xbow.desc };
Object.assign(SHL_DATA.ENEMIES, {
  qg_patrol: { name: '巡林木人', g: '木', lv: 34, hp: 48, dmg: [7, 10], heavy: [15, 19], spd: 8, armor: 5, pat: ['atk', 'guard', 'charge', 'atk'], drop: ['qg_gear', 0.6] },
  qg_blade: { name: '轉刀木人', g: '刀', lv: 38, hp: 52, dmg: [8, 12], heavy: [17, 22], spd: 9, armor: 4, pat: ['atk', 'bleed', 'atk', 'charge'], drop: ['qg_spring', 0.5] },
  qg_boom: { name: '冒煙木人', g: '煙', lv: 36, hp: 40, dmg: [6, 9], heavy: [13, 16], spd: 7, armor: 3, pat: ['atk', 'charge', 'atk'], drop: ['qg_gear', 0.8] },
  qg_birds: { name: '野機關鳥群', g: '鳥', lv: 32, hp: 26, dmg: [4, 7], spd: 14, armor: 1, pat: ['atk', 'atk', 'bleed'], drop: ['qg_spring', 0.4] },
  qg_spar: { name: '試機木人', g: '試', lv: 30, hp: 60, dmg: [3, 5], heavy: [8, 10], spd: 8, armor: 4, pat: ['atk', 'guard', 'charge', 'atk', 'guard'] },
  qg_yi: { name: '鮨魚', g: '鮨', lv: 33, hp: 40, dmg: [6, 9], heavy: [13, 17], spd: 11, armor: 2, beast: true, pat: ['atk', 'bleed', 'atk', 'charge'], skin: [0, 0], meat: [0, 0] },
  qg_bing: { name: '並封', g: '封', lv: 40, hp: 70, dmg: [8, 12], heavy: [18, 24], spd: 8, armor: 5, beast: true, pat: ['atk', 'charge', 'atk', 'guard'], skin: [0, 0], meat: [0, 0], extra: 'meat' }
});
Object.assign(THREAT, {
  qg_patrol: ['（木頭的眼睛喀一聲轉了過來。）', '（胸口的齒輪越轉越快。）'], qg_blade: ['（兩把長刀呼呼地轉起來。）', '（嘎——嘎——）'],
  qg_boom: ['（爐膛裡紅光一閃，冒出黑煙。）', '（咔、咔、咔……）'], qg_birds: ['（一群銅鳥嘩地散開又聚攏。）', '（啾啾啾啾！）'], qg_spar: ['（試機木人擺出架勢。）', '（喀。）']
});

/* ---------- 地點、天候、窩、採集 ---------- */
const QG_AREAS = [
  ['天工盟議事廳', 60, 17, 7, 6, { nocamp: '議事廳的銅地上不能紮營。' }],
  ['千機總閣', 60, 40, 10, 10, { nocamp: '總閣裡不能紮營。去碼頭的外人客棧住。' }],
  ['奇肱工坊', 78, 30, 7, 5, { nocamp: '工坊門口全是零件，沒地方躺。' }],
  ['飛車場', 27, 13, 15, 8, { wood: '少' }],
  ['奇肱碼頭', 96, 40, 9, 8, { nocamp: '碼頭上不能紮營。去外人客棧住一晚。' }],
  ['奇肱國', 72, 40, 30, 17, { nocamp: '城裡不能紮營。外人只能住碼頭的客棧。' }],
  ['機關林', 23, 48, 16, 23, { wood: '少' }],
  ['奇肱南灘', 66, 68, 26, 8, { wood: '少' }],
  ['奇肱島', 84, 18, 110, 90, { wood: '少' }]
];
Object.assign(AREA_ID, { 天工盟議事廳: 'qg_hall', 千機總閣: 'qg_ge', 奇肱工坊: 'qg_shop', 飛車場: 'qg_fly', 奇肱碼頭: 'qg_dock', 奇肱國: 'qigong', 機關林: 'qg_wood', 奇肱南灘: 'qg_beach', 奇肱島: 'qg_isle' });
Object.assign(SHL_DATA.WILDS, {
  qigong: { risk: '低', wood: '少', scene: '一隻手臂的人住的島，什麼都在轉。', points: [], wxOverride: { from: ['snow', 'blizzard'], to: 'clear', p: 1 } },
  qg_wood: { risk: '高', wood: '少', points: [{ id: 't1', kind: 'track', enemy: 'qg_patrol', max: 2, label: '木人腳印' }] },
  qg_beach: { risk: '中', wood: '少', points: [{ id: 't1', kind: 'track', enemy: 'qg_yi', max: 2, label: '鮨魚' }] },
  qg_isle: { risk: '中', wood: '少', points: [] }, qg_hall: { risk: '低', wood: '少', points: [] }, qg_ge: { risk: '低', wood: '少', points: [] },
  qg_shop: { risk: '低', wood: '少', points: [] }, qg_fly: { risk: '低', wood: '少', points: [] }, qg_dock: { risk: '低', wood: '少', points: [] }
});
const QG_LAIRS = [
  { x: 15, y: 40, m: 'qg_patrol', max: 2, label: '木人腳印', rad: 6, tr: [17, 41] },
  { x: 29, y: 57, m: 'qg_blade', max: 1, label: '刀痕', rad: 4, tr: [30, 59] },
  { x: 19, y: 66, m: 'qg_boom', max: 1, label: '焦黑的地', rad: 4, tr: [21, 67] },
  { x: 36, y: 27, m: 'qg_birds', max: 1, label: '銅羽', rad: 5, tr: [35, 29] },
  { x: 66, y: 70, m: 'qg_yi', max: 2, label: '鮨魚', rad: 5, tr: [64, 68] },
  { x: 80, y: 14, m: 'qg_bing', max: 1, label: '兩頭的蹄印', rad: 5, tr: [78, 16] }
];
GN[O.GN_QG_JADE] = { item: 'qg_jade', kind: 'ore' };
GN[O.GN_QG_SCRAP] = { item: 'qg_gear', kind: 'herb' };
const QG_LAYOUT = { 天工盟議事廳: [], 千機總閣: [], 奇肱工坊: [], 飛車場: [], 奇肱碼頭: [], 奇肱國: [], 機關林: [[O.GN_QG_SCRAP, 4]], 奇肱南灘: [[O.GN_QG_JADE, 3]], 奇肱島: [[O.GN_QG_SCRAP, 1]] };

/* ---------- 屋子（門洞照 BLD 的門，不上鎖） ---------- */
const QG_BLD = [
  { id: 'qg_inn', n: '外人客棧', x: 88, y: 29, w: 9, h: 7, doors: [[92, 35, {}]], wins: [[90, 35], [94, 35]] },
  { id: 'qg_work', n: '奇肱工坊', x: 72, y: 26, w: 13, h: 9, doors: [[78, 34, {}]], wins: [[73, 34], [83, 34]] },
  { id: 'qg_partsb', n: '零件鋪', x: 70, y: 45, w: 8, h: 6, doors: [[73, 45, {}]], wins: [[76, 45]] },
  { id: 'qg_birdb', n: '機關鳥鋪', x: 80, y: 45, w: 8, h: 6, doors: [[83, 45, {}]], wins: [[86, 45]] },
  { id: 'qg_food', n: '奇肱食肆', x: 42, y: 44, w: 8, h: 6, doors: [[45, 44, {}]], wins: [[48, 44]] },
  { id: 'qg_dorm', n: '匠舍', x: 42, y: 29, w: 8, h: 7, doors: [[45, 35, {}]], wins: [[43, 35], [48, 35]] }
];
for (const b of QG_BLD) { Object.assign(b, { map: 'qigong', wall: O.WALL_H, floor: G.WOOD }); BIDX[b.id] = BLD.length; BLD.push(b); }

/* ---------- 人 ---------- */
// 本地人（qgx）：一邊袖子打結、一隻銅機關臂，皮圍裙、護目鏡；閣主兩隻都是機關臂。外人照自己的穿著
const QG_NPCS = (function () {
  const p = (id, n, role, job, sex, temper, o) => Object.assign({ id, n, role, job, temper, lvl: 4, per: 5, map: 'qigong', lookAsIs: 1 }, o);
  const loc = (o) => Object.assign({ hair: '#3a3028', skin: 1, body: 'apron', cloth: '#6a4a32', pants: '#3a3430' }, o);
  return [
    p('qg_boss', '肱七巧', '千機閣主', 'smith', 'm', 'alert', { qgx: 'arm2', qgLocal: 1, lvl: 8, look: loc({ head: 'topknot', hair: '#5a5048', body: 'robe', cloth: '#2e6a5e', trim: '#e0a868', skin: 2 }), pos: [62, 41], bed: [57, 41], sleep: [23, 6], sched: [[6, 62, 41, 1], [15, 63, 56, 1], [17, 62, 41, 1]],
      lines: ['兩隻手都是我做的，比生下來那隻好使。', '想進圖紙庫？先領一枚齒。本來就是。', '換骨樓那張椅子，轉過去了就別轉回來。', '三身子拿人當料，我拿料當料。差在這。', '千機閣的東西，公差不過一分。', '（他兩隻銅手一合，咔一聲。）合榫。', '外行看熱鬧，內行看軸。你是哪個？'],
      warm: ['你的手穩。差半分，再練三年。', '肱文說你沒碰過圖紙。好，算你懂規矩。', '哪天換骨樓找你，先來問我。'] }),
    p('qg_plan', '肱文', '管圖紙的', 'scholar', 'm', 'quiet', { qgx: 'arm', qgLocal: 1, look: loc({ head: 'cap', hat: '#5a3418', hand: 'book' }), pos: [65, 36], bed: [43, 31], sleep: [22, 6], sched: [[7, 65, 36, 1], [19, 46, 32, 1]],
      lines: ['圖紙不出總閣，送飛車場的除外。', '第三十七號圖，翼長差兩寸，重畫。', '林子裡那個大木人倒了三年，樞輪還在。', '下雨天別拿圖紙在外頭走。墨會跑。', '別靠桌子。你的袖子會掃到墨線。', '肱燕又來催。圖紙不是風袋，催不快。'],
      warm: ['（他把一張圖翻過來給你看一角，又蓋上。）', '你送的那卷沒濕。以後的也交給你。', '第四十號圖畫完了。你是第一個知道的。'] }),
    p('qg_test', '肱鐵', '管試機的', 'smith', 'm', 'frank', { qgx: 'arm', qgLocal: 1, look: loc({ head: 'band', hat: '#b87a44', hand: 'hammer', build: 'stout' }), pos: [58, 55], bed: [48, 31], sleep: [21, 5], sched: [[6, 58, 55, 1], [19, 47, 33, 1]],
      lines: ['壞了的機關擺一排，修得好就算你的。', '試機木人出手有套路，看三招就懂了。', '卡死的齒輪比沒裝還糟。拆開就知道。', '新的誰都會造，舊的才看得出手藝。', '阿雙又造了個新玩意兒，三天就鬆動。', '這根軸磨了四釐，還能用十年。'],
      warm: ['你拆過的東西，裝回去一個零件都沒多。', '那隻舊機關鳥，我修了十一年了。', '東西壞了拿來，我不收你錢。'] }),
    p('qg_scribe', '左書記', '議事廳書記', 'scholar', 'm', 'mild', { look: { head: 'futou', hair: '#222', skin: 0, body: 'robe', cloth: '#efe6cf', trim: '#2e6a5e', hand: 'book' }, pos: [62, 19], bed: [43, 34], sleep: [22, 6], sched: [[8, 62, 19, 1], [18, 47, 41, 1], [20, 45, 33, 1]],
      lines: ['天工盟三家，如今只剩兩家來開會。', '據閣主說，換骨樓不配叫匠人。我照記。', '據樓裡說，千機閣只會造玩具。也照記。', '天星的人來過三回，閣主沒點頭。', '入盟的規矩寫在總閣門口，是我抄的。', '我也是外人。在這兒記事，記多錯多。'],
      warm: ['你也不是這裡人。坐，說說外頭的事。', '這頁別看。是兩家吵架的原話。', '鄒滿倉要是纏你，就說找我有事。'] }),
    p('qg_shuang', '阿雙', '奇肱工坊匠頭', 'smith', 'f', 'frank', { qgx: 'arm', qgLocal: 1, look: loc({ head: 'kerchief', hat: '#b87a44', hair: '#2a2420', hand: 'saber', fem: 1 }), pos: [78, 30], bed: [83, 27], sleep: [22, 6], sched: [[6, 78, 30, 1]],
      lines: ['一隻手拿鉗子，一隻手拿銼刀，一起來。', '要訂做，先押一半。', '帶料來，我算你便宜。', '肱鐵只會修，修到老也是舊的。', '新圖紙一到，我三天就造出來。'],
      warm: ['你的折疊弩，我多上了一道油。', '下回訂做，你先挑料。'] }),
    p('qg_parts', '肱老秤', '零件鋪老闆', 'trader', 'm', 'stingy', { qgx: 'arm', qgLocal: 1, shop: 'qg_parts', look: loc({ head: 'bald', hand: 'abacus', skin: 2 }), pos: [73, 48], bed: [76, 49], sleep: [21, 6], sched: [[6, 73, 48, 1]],
      lines: ['齒輪論個賣，發條論條賣。', '外人也賣，零件又不認人。', '這個齒差半釐，便宜你一兩。', '秤是我自己做的，比換骨樓的準。', '三身國那個算娘，帳算得比我還細。哼。'],
      warm: ['你買的那幾個，我挑過，一釐不差。', '熟客。零頭抹掉。'] }),
    p('qg_birdshop', '巧娘', '機關鳥鋪老闆', 'trader', 'f', 'mild', { qgx: 'arm', qgLocal: 1, shop: 'qg_birds', look: loc({ head: 'bun', hand: 'fan', cloth: '#4a9a8a', fem: 1, skin: 0 }), pos: [83, 48], bed: [86, 49], sleep: [22, 6], sched: [[7, 83, 48, 1]],
      lines: ['機關鳥不賣生人。', '上一次弦，飛兩個時辰。小青，別啄。', '鳥飛回來要歇著，別逼牠。', '阿灰，那是客人，不是蟲。', '林子裡那群野的，從前也是我的。', '肱鐵修鳥比我還細，可他不肯造。'],
      warm: ['小青認得你了，你看牠不躲。', '你可以摸牠。摸背，別摸翅。', '哪天你要鳥，我挑最乖的給你。'] }),
    p('qg_cook', '肱阿鹹', '食肆老闆', 'trader', 'f', 'frank', { qgx: 'arm', qgLocal: 1, shop: 'qg_food', look: loc({ head: 'pony', hand: 'ladle', cloth: '#7a6a52', fem: 1 }), pos: [46, 46], bed: [43, 48], sleep: [22, 5], sched: [[5, 46, 46, 1]],
      lines: ['今天的魚，昨天還在海裡。', '海藻餅一個頂半天。鹽三分，不能多。', '飛魚要烤，鐵架子轉七圈，皮脆肉嫩。', '小肱又來偷吃，筷子都夾不住還偷。', '湯薇那個草，我拿來燉湯，她拿去做藥。', '火大了就苦，火小了就腥，差一指頭。'],
      warm: ['這條是給你留的。鐵架子剛上油。', '你吃東西不挑。好，我做的都給你嚐。', '外地有什麼魚？說給我聽，我想做做看。'] }),
    p('qg_yi', '譯人老卜', '通譯', 'scholar', 'm', 'mild', { qgx: 'arm', qgGog: 0, shop: 'qg_yi', look: loc({ head: 'short', hand: 'fan', cloth: '#5e4630', skin: 2 }), pos: [93, 40], bed: [95, 30], sleep: [22, 6], sched: [[7, 93, 40, 1], [20, 94, 31, 1]],
      lines: ['這裡的人說話，一半是嘴，一半是手。', '詞本帶著，聽懂一大半。', `請我陪一天，${QGC.guide} 兩。`, '（他兩指一扣。）這是「合榫」，誇你。', '（他手掌一晃。）這是「鬆動」，別學。', '石嫂替人翻話不收錢，壞我行情。'],
      warm: ['有個手勢我翻了二十年，還翻不出來。', '你學得快，再一個月就不用請我了。', '跟你說話不用比手，嘴都閒得慌。'] }),
    p('qg_inn', '石嫂', '外人客棧掌櫃', 'trader', 'f', 'mild', { lodge: QGC.lodge, qgGog: 0, look: { head: 'bun', hair: '#2a2420', skin: 1, body: 'dress', cloth: '#8a6a4a', hand: 'bowl', fem: 1 }, pos: [91, 32], bed: [89, 30], sleep: [23, 6], sched: [[6, 91, 32, 1]],
      lines: [`外人只能住這兒，一晚 ${QGC.lodge} 兩。`, '我是黑水嫁過來的，你的話我聽得懂。', '進城別亂摸，什麼東西都會動。', '他們嫌我話多，我嫌他們話少。', '黑水嫌我嫁了木頭人，這邊嫌我手笨。', '老卜翻一句收一兩，我翻的不收錢。', '這裡的菜鹹，黑水的菜腥，我兩樣都吃。'],
      warm: ['你回來啦？鋪給你曬過了。', '單姐那間船屋，我在那兒洗了三年碗。', '想吃什麼跟我說，灶借你，柴自己添。'] }),
    p('qg_boat', '蔣順風', '船老大', 'trader', 'm', 'frank', { ferry: 'qg', look: { head: 'douli', hair: '#3a3028', skin: 3, body: 'vest', cloth: '#3a4a52', pants: '#2e2a2c', hand: 'rod' }, pos: [100, 41], bed: [95, 33], sleep: [21, 5], sched: [[5, 100, 41, 0]],
      lines: ['回黑水東渡，十八個時辰。', '海上的浪比黑水大，吐了別吐在船裡。', '鮑大浪那條船晃得凶，我這條穩。'],
      warm: ['你不暈船。下回站船頭，看飛魚。', '天要變，我先跟你說，你晚一天走。'] }),
    p('qg_pilot', '肱燕', '飛車場車師', 'drifter', 'f', 'frank', { qgx: 'arm', qgLocal: 1, look: loc({ head: 'wild', hair: '#8a3a2a', hand: 'flag', cloth: '#5a3418', fem: 1 }), pos: [24, 14], bed: [47, 31], sleep: [21, 5], sched: [[6, 24, 14, 1], [19, 46, 33, 1]],
      lines: [`升空看一圈，${QGC.sky} 兩。整座島都在底下。`, '風袋垂下來的天不飛。', '新圖紙還沒到？肱文又在磨。', '飛到三十丈，風往東偏兩分。', '我第一台飛車栽在南灘，翅膀還卡在石縫裡。'],
      warm: ['你不怕高。下回讓你握一下桿。', '天晴風穩，今天飛最好。'] }),
    p('qg_star', '鄒滿倉', '天星管事', 'trader', 'm', 'alert', { look: { head: 'futou', hair: '#222', skin: 0, body: 'robe', cloth: '#3a5a9a', trim: '#f2d040', hand: 'abacus' }, pos: [95, 44], bed: [93, 30], sleep: [22, 6], sched: [[6, 95, 44, 1], [19, 93, 33, 1]],
      lines: ['奇肱的貨，天下獨一份。天星想全包。', '千機閣不肯，盟裡的規矩多。', '圖紙這種東西，抄一份又不會少。', '我說三句，他們比一個手勢，就談完了。', '左書記人好，可他只記，不辦。'],
      warm: ['你在這兒吃得開，替我說兩句好話？', '又碰釘子了。今天第三回。'] }),
    p('qg_kid', '小肱', '工坊學徒', 'drifter', 'm', 'hot', { qgx: 'arm', qgLocal: 1, look: loc({ head: 'topknot', hand: 'broom', cloth: '#86684a', skin: 0 }), pos: [76, 39], bed: [48, 34], sleep: [21, 6], sched: [[6, 76, 39, 2], [12, 47, 40, 2], [17, 80, 37, 2]],
      lines: ['我的機關臂是師父給的，還不太會用。', '機關林裡的踏板天天換地方！', '筷子夾不住，我拿手抓。師父會罵。', '阿鹹姨的飛魚好吃，可我夾不起來。', '等我手臂練好了，我要造一隻鳥。'],
      warm: ['你看，我今天夾起一顆豆子了！', '你別跟師父說我偷吃。'] })
  ];
})();
for (const d of QG_NPCS) { DEF[d.id] = d; AFF_GIFT[d.id] = GIFT_JOB[d.job] || GIFT_JOB.drifter; }
LW_REG.qigong = { c: ['#6a4a32', '#5e4630', '#2e6a5e', '#86684a', '#efe6cf'], p: ['#3a3430', '#2e2a2c'], y: ['#b87a44', '#2e6a5e', '#efe6cf'], h: ['band'], b: ['apron'] };

const QG_SHOPS = {
  qg_parts: { n: '零件鋪', buys: ['x'], only: ['qg_gear', 'qg_spring', 'pig_iron'], stock: [['qg_gear', 10, 6], ['qg_spring', 6, 8], ['qg_lamp', 2, 36]] },
  qg_birds: { n: '機關鳥鋪', buys: [], stock: [['qg_bird', 2, 75], ['qg_lamp', 2, 36]] },
  qg_food: { n: '奇肱食肆', stock: [['qg_cake', 10, 4], ['tea', 6, 1], ['fish_small', 4, 3]] },
  qg_yi: { n: '譯人的書箱', buys: [], stock: [['qg_dict', 2, 28]] }
};
for (const id in QG_SHOPS) { const s = QG_SHOPS[id]; s.stock = s.stock.filter(r => ITEMS[r[0]]); SHOPS[id] = s; SHOP_CASH[id] = 120; }
// 機關鳥不賣生人：天工盟聲望 20（有交情）才買得到
{ const B0 = buy; buy = function (e, i, n) {
  const sh = shopOf(e), s = sh === 'qg_birds' && S.shops[sh] && S.shops[sh][i];
  if (s && s.id === 'qg_bird' && qgRep() < 20) return '巧娘把鳥籠往後一拉：「機關鳥不賣生人。替總閣出點力再來。」（天工盟聲望 20）';
  return B0(e, i, n);
}; }
// 外人客棧
{ const L0 = fzLodge; fzLodge = function (e) {
  if (e.def !== 'qg_inn') return L0(e);
  const c = lodgeCost(QGC.lodge); if (P.gold < c) { log('銀兩不夠。', 'bad'); return false; }
  P.gold -= c; log(`你付了 ${c} 兩。客棧的窗外一架小風車轉了一整夜，咿咿呀呀的，你還是睡著了。`, 'sys'); sleepUntilMorning(); return true;
}; }

/* ---------- 本地話：沒有詞本、沒請通譯，奇肱人的話只聽得懂幾個字 ---------- */
const QG_KEEP = /齒輪|發條|機關|木人|圖紙|飛車|風車|樞輪|閣主|總閣|千機|天工|換骨|射日|天星|兩|船|魚|鳥|餅|雨|林|齒|海/g;
const QG_SND = '咔嗒喀啷嘰呼噠吱嘎啾';
const qgFluent = () => !!(S && (countItem('qg_dict') > 0 || (S.qg && S.qg.guide > S.t)));
function qgGarble(s) {
  if (!s) return s;
  const keep = []; s.replace(QG_KEEP, (m, i) => { keep.push([i, m.length]); return m; });
  let out = '', i = 0;
  while (i < s.length) {
    const k = keep.find(r => r[0] === i); if (k) { out += s.substr(i, k[1]); i += k[1]; continue; }
    const c = s[i]; out += /[一-鿿]/.test(c) ? QG_SND[(c.charCodeAt(0) * 7 + i) % QG_SND.length] : c; i++;
  }
  return out;
}
const qgGarbled = (e) => qgHere() && e && e.k === 'npc' && DEF[e.def] && DEF[e.def].qgLocal && !qgFluent();
{ const T0 = talkLine; talkLine = function (e) { const s = T0(e); return qgGarbled(e) ? qgGarble(s) + '（他比了比手勢，你只聽懂幾個字。）' : s; }; }
{ const G0 = greetLine; greetLine = function (e) { const s = G0(e); return qgGarbled(e) && !/聽懂幾個字/.test(s) ? qgGarble(s) + '（聽不懂。碼頭的通譯有賣詞本。）' : s; }; }
{ const C0 = chatLine; chatLine = function (e, c) { const s = C0(e, c); return s && qgGarbled(e) ? qgGarble(s) : s; }; }

/* ---------- 天工盟：聲望卡、入盟、傳授 ---------- */
facOpen('tiangong', {
  perks: [[20, 'qg_cog', '有交情・領一枚齒', '機關鳥鋪肯賣機關鳥；找千機閣主「領一枚齒」入盟：圖紙庫的齒輪門為你轉開、奇肱工坊肯訂做折疊弩、匠舍借宿不收錢。天星不高興（聲望 −3）。'],
    [40, 'qg_snare', '閣主傳授「機關」', '入了盟的，閣主親手教你做機關夾（齒輪 2、發條 1，背包裡的發條上「裝夾子」）：什麼東西踩到都夾住 5 手。工坊訂做九折。']],
  how: [['qg_gear', '修機關 +2～5'], ['qg_core', '找回樞輪 +3'], ['qg_plan', '送圖紙 +2'], ['qg_xbow', '當試機木人的對手 +3']],
  col: '#c8843e', emblem: QG_EMBLEM
});
const qgJoinWhy = () => qgMember() ? '你已經是自己人了' : qgRep() < 20 ? '天工盟聲望要 20' : '';
function qgJoin() {
  const w = qgJoinWhy(); if (w) return `「${w}。」`;
  const s = qgS(); s.member = 1; addItem('qg_cog', 1);
  log('閣主用兩隻銅手指捏起一枚缺齒的小齒輪，放在你掌心：「齒缺了一個，是給換骨樓留的位置。從今天起你是天工盟的人。」', 'good');
  facRep('tiangong', 1, '領了一枚齒'); facRep('star', -3, '入了天工盟'); UI.refresh();
  return '「圖紙庫的門會為你轉開。工坊那邊，阿雙也肯替你做弩了。」';
}
const qgLearnWhy = () => qgS().learn ? '能教的都教了' : !qgMember() ? '先領一枚齒' : qgRep() < 40 ? '天工盟聲望要 40' : '';
function qgLearn() {
  const w = qgLearnWhy(); if (w) return `「${w}。」`;
  actRing(120, '學做機關', () => {
    if (!passTime(120, { fat: 6 })) return;
    qgS().learn = 1; addItem('qg_snare', 2);
    log('閣主拆了一個機關夾給你看，又看著你自己裝了一個：兩片齒夾、一根發條，扣住就是一道機關。他把兩個成品塞給你。', 'good');
    log('學會了「機關」：背包裡的發條可以「裝夾子」（齒輪 2、發條 1 → 機關夾）。', 'sys'); UI.refresh();
  });
  return '「看好了，我只做一遍。」';
}
// 背包裡的發條：學過機關就能裝夾子；發條燈上弦；機關鳥放出去（dun.js 的 lightUse／lightLabel 排在 useItem 最前面）
const QG_LAMP_MINS = 240;
{ const LU0 = lightUse; lightUse = function (id) {
  if (id === 'qg_lamp') { lightAdd('qg_lamp', 2, QG_LAMP_MINS); log('你擰了幾圈發條，燈芯裡的小輪轉起來，亮了。', 'good'); passTime(2, { w: actW('item') }); return true; }
  if (id === 'qg_spring' && qgS().learn) { qgSnareMake(); return true; }
  if (id === 'qg_bird') { qgBirdFly(); return true; }
  return LU0(id);
}; }
{ const LL0 = lightLabel; lightLabel = function (id) { if (id === 'qg_lamp') return '上弦'; if (id === 'qg_spring' && S && S.qg && S.qg.learn) return '裝夾子'; if (id === 'qg_bird') return '放鳥'; return LL0(id); }; }
LIGHT_NAME.qg_lamp = '發條燈';
function qgSnareMake() {
  if (countItem('qg_gear') < 2 || countItem('qg_spring') < 1) return log('機關夾要齒輪 2、發條 1。零件鋪有賣。', 'bad');
  takeItems('qg_gear', 2); takeItems('qg_spring', 1); addItem('qg_snare', 1); passTime(20, { w: actW('item') });
  log('你照閣主教的，把兩片齒夾扣上發條：一個機關夾。', 'good'); UI.refresh();
}
// 機關夾：照捕獸夾下（tools.js），種類 'qg'；什麼敵人踩到都夾（地城的首領例外）
{ const TU0 = toolUse; toolUse = function (idx) {
  if (P.inv[idx].id !== 'qg_snare') return TU0(idx);
  const it = P.inv[idx], c = [[P.x + (P.fx || 1), P.y], [P.x, P.y]], p = c.find(([x, y]) => trapSpotOk(x, y));
  if (!p) { log('這裡下不了機關夾（鎮裡、別人的地方、水邊、路不通的地方都不行）。'); return true; }
  traps().push({ x: p[0], y: p[1], m: mapId(), k: 'qg' }); removeItem(P.inv.indexOf(it), 1); trapSync();
  log('你把機關夾張開，扣上發條，放在地上。', 'good'); UI.float(P.x, P.y, '下夾子', '#e0a868'); passTime(2, { w: actW('item') }); return true;
}; }
{ const TS0 = trapStep; trapStep = function (e) {
  TS0(e);
  if (e.dead || e.trapW > 0 || e.k !== 'mon' || (e.dun && e.boss)) return;
  const t = traps().find(t => t.k === 'qg' && !t.shut && t.m === mapId() && t.x === e.x && t.y === e.y); if (!t) return;
  t.shut = e.id; OVAR[K(t.x, t.y)] = 1; e.trapW = 5;
  const d = Math.max(1, Math.round(e.mhp * 0.2)); e.hp = Math.max(1, e.hp - d); e._hp = e.hp; UI.float(e.x, e.y, '-' + d, '#fff1b0');
  if (mdist(e, P) <= 12) { log(`${eName(e)}踩中機關夾，喀嚓一聲被夾住了！`, 'good'); UI.float(e.x, e.y, '夾住', '#e0a868'); }
}; }

/* ---------- 機關鳥：放出去兩個時辰，一圈之內的敵人與踏板都看得見 ---------- */
const qgBirdOut = () => { const b = S && S.qg && S.qg.bird; return b && b.m === mapId() && b.until > S.t ? b : null; };
function qgBirdFly() {
  const s = qgS(), b = s.bird;
  if (!outdoors()) return log('屋裡、地底下放不了機關鳥。', 'bad');
  if (b && b.cd > S.t) return log(`機關鳥還在歇著，${Math.ceil((b.cd - S.t) / 60)} 小時後才能再放。`, 'bad');
  s.bird = { m: mapId(), x: P.x, y: P.y, until: S.t + QGC.birdH * 60, cd: S.t + QGC.birdCd };
  log(`你擰緊發條往上一拋，機關鳥撲撲飛起，繞著這一帶打圈。${QGC.birdH} 小時內，${QGC.birdR} 格之內的敵人看得見${mapId() === 'qigong' ? '，藏著的踏板也看得見' : ''}。`, 'good');
  UI.float(P.x, P.y, '放鳥', '#e0a868'); qgPlateShow(); passTime(2, { w: actW('item') }); UI.refresh();
}
{ const MM0 = miniMon; miniMon = function (e) { const b = qgBirdOut(); if (b && Math.abs(e.x - b.x) + Math.abs(e.y - b.y) <= QG_BIRD_R) return ['#e0a868', 2]; return MM0(e); }; }

/* ---------- 機關林：轉刀樁、會換位置的踏板 ---------- */
const QG_BLADES = [], QG_PCAND = [];   // 刀樁的格、踏板可能在的格（林中小徑）
const qgBladeOn = (k) => { const f = qgForce('blade'); if (f !== undefined) return !!f; return (Math.floor(S.t / 4) + (k % 7)) % 2 === 0; };
const qgPlateOn = (k, d) => h2(k % MW, ((k / MW) | 0) * 31 + (d || day()), 3650) < .22;
const qgPlateSeen = (k) => { const s = S.qg, b = qgBirdOut(); return !!(s && (s.sky || s.pseen[k] === day())) || !!(b && Math.abs(k % MW - b.x) + Math.abs(((k / MW) | 0) - b.y) <= QG_BIRD_R); };
// 換日：踏板照今天的樣子擺
function qgPlates() {
  if (CUR_MAP !== 'qigong' || !S) return;
  const s = qgS(), d = day(); if (s.pday === d && QG_PCAND.some(k => OB[k] === O.QG_PLATE)) return qgPlateShow();
  s.pday = d; for (const k in s.pseen) if (s.pseen[k] !== d) delete s.pseen[k];
  for (const k of QG_PCAND) { if (OB[k] === O.QG_PLATE) { OB[k] = 0; delete OVAR[k]; } if (!OB[k] && qgPlateOn(k, d)) OB[k] = O.QG_PLATE; }
  qgPlateShow();
}
function qgPlateShow() { if (CUR_MAP !== 'qigong') return; for (const k of QG_PCAND) if (OB[k] === O.QG_PLATE) OVAR[k] = qgPlateSeen(k) ? 1 : 0; }
function qgBladeSync() { if (CUR_MAP !== 'qigong') return; for (const k of QG_BLADES) if (OB[k] === O.QG_BLADE) OVAR[k] = qgBladeOn(k) ? 1 : 0; }
const qgHurt = (d, why) => { P.hp -= d; UI.float(P.x, P.y, '-' + d, '#ff7a6b'); UI.flash(P); UI.stopAuto(); if (P.hp <= 0) playerDie(why); };
function qgStep() {
  const k = K(P.x, P.y), s = qgS();
  if (OB[k] === O.QG_PLATE) {
    const was = OVAR[k]; s.pseen[k] = day(); OVAR[k] = 1;
    const kind = qgForce('plate') || ['dart', 'push', 'alarm'][(h2(P.x, P.y, 3651 + day()) * 3) | 0];
    if (kind === 'dart') { log(`${was ? '你踩上看得見的踏板——還是' : '腳下喀一聲，'}一根短箭從樹幹裡射出來！生命 −${QGC.plateDart}。`, 'bad'); qgHurt(QGC.plateDart, '機關林的踏板箭'); }
    else if (kind === 'push') {
      const [fx, fy] = P.face || [0, 1], nx = P.x - fx * 2, ny = P.y - fy * 2;
      log('腳下的板子猛地一彈，把你掀回去兩步。', 'bad');
      if (inb(nx, ny) && passable(nx, ny) && !entAt(nx, ny)) { UI.anim(P, P.x, P.y); P.x = nx; P.y = ny; P._path = null; }
    } else {
      log('踏板一沉，林子深處響起一串銅鈴——木人聽見了。', 'bad');
      for (const e of S.ents) if (e.k === 'mon' && !e.dead && !e.aw && mdist(e, P) <= 14 && /^qg_(patrol|blade|boom)$/.test(e.mon)) alertFoe(e, true);
    }
    stopHold();
  }
  // 轉刀樁：轉著的時候站在旁邊（八格）會挨一刀
  for (const [dx, dy] of [[0, 1], [0, -1], [1, 0], [-1, 0], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
    const n = K(P.x + dx, P.y + dy); if (!inb(P.x + dx, P.y + dy) || OB[n] !== O.QG_BLADE || !qgBladeOn(n)) continue;
    log(`轉著的刀樁刮過你身邊，生命 −${QGC.blade}。（刀樁一陣轉、一陣停，看準了再過。）`, 'bad'); qgHurt(QGC.blade, '機關林的轉刀樁'); stopHold(); break;
  }
}
{ const MS0 = mapStepped; mapStepped = function () { MS0(); if (qgHere() && !S.over && !PANEL) qgStep(); }; }
// 冒煙木人：剩四成血、貼著你就炸
{ const MT0 = monTurn; monTurn = function (e) {
  if (e.mon === 'qg_boom' && !e.dead && e.aw && e.hp <= e.mhp * 0.4 && mdist(e, P) <= 1 && !P._away) {
    log('冒煙木人的爐膛裂開，轟的一聲炸成碎片！', 'bad'); UI.float(e.x, e.y, '轟', '#ff8a40');
    killEnt(e); const d = Math.max(1, Math.round(QGC.boom * hurtMult())); qgHurt(d, '冒煙木人的爆炸');
    if (!S.over) log(`碎木片打在你身上，生命 −${d}。`, 'bad'); return;
  }
  return MT0(e);
}; }

/* ---------- 修機關：齒輪盤面（M 動力、T 要轉的、# 擋住、. 空格；小齒輪 s、大齒輪 L、連桿 =） ---------- */
// 齒輪咬齒輪：方向相反，速度照大小（大帶小快一倍、小帶大慢一半）；連桿：方向、速度照傳。給的零件要全部用上
const QG_PZ = [
  { n: '風車的磨', g: ['M..T'], inv: { s: 2 }, want: [-1, 0], rep: 2, pay: 6, t: '磨盤要反著轉、跟風車一樣快。' },
  { n: '吊臂的絞盤', g: ['M..T'], inv: { L: 1, '=': 1 }, want: [-1, 1], rep: 3, pay: 8, t: '絞盤要反著轉、比動力快一倍。' },
  { n: '飛車的捲揚', g: ['M...', '#.#.', '...T'], inv: { L: 2, '=': 2 }, want: [1, 1], rep: 4, pay: 10, t: '捲揚要順著轉、快一倍。' },
  { n: '總閣的報時鐘', g: ['M..#.', '.#...', '...#T'], inv: { s: 2, L: 1, '=': 2 }, want: [-1, -1], rep: 5, pay: 14, t: '鐘擺輪要反著轉、慢一半。' }
];
const QG_SZ = { M: 0, T: 0, s: 0, L: 1 };
const QG_PN = { s: '小齒輪', L: '大齒輪', '=': '連桿' };
function qgEval(rows, want, inv) {
  const H = rows.length, W = rows[0].length, at = (x, y) => (y >= 0 && y < H && x >= 0 && x < W ? rows[y][x] : '#');
  const live = (c) => c === 'M' || c === 'T' || c === 's' || c === 'L' || c === '=';
  if (inv) { const used = {}; for (const r of rows) for (const c of r) if (QG_PN[c]) used[c] = (used[c] || 0) + 1; if (Object.keys(inv).some(p => (used[p] || 0) !== inv[p])) return 'left'; }
  let mx = 0, my = 0, tx = 0, ty = 0; rows.forEach((r, y) => [...r].forEach((c, x) => { if (c === 'M') { mx = x; my = y; } if (c === 'T') { tx = x; ty = y; } }));
  const st = {}, q = [[mx, my]]; st[mx + ',' + my] = [1, 0]; let jam = 0;
  for (let h = 0; h < q.length; h++) {
    const [x, y] = q[h], a = at(x, y), [d, e] = st[x + ',' + y];
    for (const [dx, dy] of DIRS) {
      const nx = x + dx, ny = y + dy, b = at(nx, ny); if (!live(b)) continue;
      const ns = a === '=' || b === '=' ? [d, e] : [-d, e + QG_SZ[a] - QG_SZ[b]], k = nx + ',' + ny;
      if (st[k]) { if (st[k][0] !== ns[0] || st[k][1] !== ns[1]) jam = 1; continue; }
      st[k] = ns; q.push([nx, ny]);
    }
  }
  const t = st[tx + ',' + ty];
  if (jam) return 'jam'; if (!t) return 'none'; if (t[0] !== want[0]) return 'dir';
  if (t[1] !== want[1]) return t[1] > want[1] ? 'fast' : 'slow';
  return 'ok';
}
const QG_PZR = { ok: '轉起來了！', jam: '齒輪互相咬死，卡住了。', none: '動力傳不到那一頭。', dir: '轉了，可是方向反了。', fast: '轉了，太快了。', slow: '轉了，太慢了。', left: '零件要全部用上。' };
const qgPzWhy = () => { const s = qgS(); return s.pzDay === day() ? '今天修過了，明天再來' : ''; };
const qgPzNext = () => { const s = qgS(); const i = QG_PZ.findIndex((_, i) => !s.pz[i]); return i < 0 ? -1 : i; };
function qgPuzzle(i0) {
  const s = qgS(); let i = i0 === undefined ? Math.max(0, qgPzNext()) : i0, rows = QG_PZ[i].g.slice(), res = '';
  const left = (p) => QG_PZ[i].inv[p] - rows.join('').split(p).length + 1;
  const pic = (c) => c === 'M' ? `<img src="${icoURL('qg_spring')}" alt="" style="width:30px;image-rendering:pixelated">` : c === 'T' ? `<img src="${icoURL('qg_core')}" alt="" style="width:30px;image-rendering:pixelated">`
    : c === 's' ? `<img class="qgspin" src="${icoURL('qg_gear')}" alt="" style="width:22px;image-rendering:pixelated">` : c === 'L' ? `<img class="qgspin" src="${icoURL('qg_gear')}" alt="" style="width:38px;image-rendering:pixelated">`
    : c === '=' ? '<span style="display:inline-block;width:38px;height:8px;background:#b87a44;border:2px solid #2a2233;border-radius:3px"></span>' : '';
  openPanel({ render() {
    const P0 = QG_PZ[i], ok = res === 'ok', spin = ok ? '<style>.qgspin{animation:qgsp 1s linear infinite}@keyframes qgsp{to{transform:rotate(360deg)}}</style>' : '';
    const grid = rows.map((r, y) => `<div style="display:flex;gap:4px;margin:2px 0">${[...r].map((c, x) => {
      const fix = c === 'M' || c === 'T' || c === '#', bg = c === '#' ? 'repeating-linear-gradient(45deg,#1a1620 0 6px,#2a2233 6px 12px)' : c === 'M' || c === 'T' ? '#4a3a2a' : '#3a4448';
      return `<button type="button" data-act="cell" data-arg="${x},${y}"${fix || ok ? ' disabled' : ''} style="width:52px;height:52px;background:${bg};border:1px solid #6a5a4a;display:flex;align-items:center;justify-content:center">${pic(c)}</button>`;
    }).join('')}</div>`).join('');
    const parts = Object.keys(P0.inv).map(p => `<b style="display:inline-block;margin:2px 4px;padding:1px 6px;border:1px solid #b87a44;border-radius:3px">${QG_PN[p]} 剩 ${left(p)}</b>`).join(' ');
    const lv = QG_PZ.map((q, j) => `<button class="tab${j === i ? ' on' : ''}" type="button" data-act="lv" data-arg="${j}"${j > 0 && !s.pz[j - 1] ? ' disabled' : ''}>${s.pz[j] ? '✓ ' : ''}${q.n}</button>`).join('');
    return { title: '修機關', cls: 'wide', body: `${spin}<div class="tabs">${lv}</div><p class="say">${hl(P0.t)}</p><p class="note">點空格換零件：空 → 小齒輪 → 大齒輪 → 連桿。齒輪咬齒輪反著轉，大帶小快一倍、小帶大慢一半；連桿照傳。</p>`
      + `<div style="display:flex;gap:18px;align-items:center"><div>${grid}</div><div>${parts}<p>${res ? (ok ? '✓ ' : '✗ ') + QG_PZR[res] : '左上是動力，右下是要轉的。'}</p></div></div>`
      + `<div class="row"><button class="opt" type="button" data-act="go"${ok ? ' disabled' : ''}>試轉</button> <button class="opt" type="button" data-act="clear"${ok ? ' disabled' : ''}>拆光重來</button></div>` };
  }, on: {
    cell(a) { const [x, y] = a.split(',').map(Number), c = rows[y][x], cyc = ['.', 's', 'L', '='];
      let j = cyc.indexOf(c); for (let n = 0; n < 4; n++) { j = (j + 1) % 4; const p = cyc[j]; if (p === '.' || left(p) > 0) break; }
      rows[y] = rows[y].slice(0, x) + cyc[j] + rows[y].slice(x + 1); res = ''; },
    clear() { rows = QG_PZ[i].g.slice(); res = ''; },
    lv(a) { i = +a; rows = QG_PZ[i].g.slice(); res = ''; },
    go() { res = qgEval(rows, QG_PZ[i].want, QG_PZ[i].inv); if (res === 'ok') qgPzDone(i); }
  } });
}
function qgPzDone(i) {
  const s = qgS(), P0 = QG_PZ[i], first = !s.pz[i];
  passTime(30, { fat: 2 });
  if (first) { s.pz[i] = 1; P.gold += P0.pay; log(`「${P0.n}」轉起來了。管試機的點點頭，數了 ${P0.pay} 兩給你。`, 'good'); facRep('tiangong', P0.rep, '修好' + P0.n); }
  else if (s.pzDay !== day()) { s.pzDay = day(); P.gold += 3; log(`你又修好一架「${P0.n}」。管試機的丟給你 3 兩。`, 'good'); facRep('tiangong', 1, '修機關'); }
  else log(`「${P0.n}」轉起來了。今天的工錢已經給過了。`);
  if (first) s.pzDay = day(); UI.refresh();
}

/* ---------- 找回樞輪、送圖紙、當對手 ---------- */
const qgCoreWhy = () => { const s = qgS(); return s.coreHave ? '樞輪拿到了就送回來' : s.core === day() ? '今天找回來過了' : ''; };
function qgHulk() {
  const s = qgS();
  if (s.coreHave || countItem('qg_core')) return UI.info('倒下的大木人', '胸口的蓋板已經撬開，裡頭空了。');
  if (s.core === day()) return UI.info('倒下的大木人', '胸口空了。明天管圖紙的會再派活。');
  if (dangerNear()) return log('附近有敵人，沒辦法專心。', 'bad');
  actRing(QGC.core.mins, '撬樞輪', () => {
    if (!passTime(QGC.core.mins, { fat: 3 })) return;
    s.coreHave = 1; addItem('qg_core', 1); OVAR[K(QG_HULK_AT[0], QG_HULK_AT[1])] = 1;
    log('你撬開大木人胸口的蓋板，把那顆生了鏽的樞輪拆了下來。它在你手裡還慢慢轉了半圈。', 'good');
    if (rnd() < 0.5) { const e = spawnFoe('qg_patrol', QG_HULK_AT[0] + 2, QG_HULK_AT[1]); placeNear(e, QG_HULK_AT[0] + 2, QG_HULK_AT[1]); e.hx = e.x; e.hy = e.y; alertFoe(e, false); log('林子裡的巡林木人聽見撬東西的聲音，朝這邊走過來了！', 'bad'); UI.stopAuto(); }
    UI.refresh();
  });
}
function qgCoreBack() {
  const s = qgS(); if (!countItem('qg_core')) return '「樞輪呢？林子西南角那個倒下的大木人，胸口裡。」';
  takeItems('qg_core', 1); s.coreHave = 0; s.core = day(); P.gold += QGC.core.pay;
  log(`管圖紙的把樞輪放在燈下轉了一圈：「齒崩了兩個。」他給了你 ${QGC.core.pay} 兩。`, 'good'); facRep('tiangong', 3, '找回樞輪'); UI.refresh();
  return '「明天要是還有空，再去一趟。林子裡的大木人不只一個。」';
}
const qgPlanWhy = () => { const s = qgS(); return s.plan ? '手上那卷圖紙先送到' : s.planDay === day() ? '今天的圖紙送過了' : ''; };
function qgPlanTake() {
  const w = qgPlanWhy(); if (w) return `「${w}。」`;
  qgS().plan = { d: day(), copied: 0 }; addItem('qg_plan', 1); UI.refresh();
  return '「送到飛車場，車師手上。別淋雨，下雨就找屋簷躲著。」';
}
function qgPlanGive() {
  const s = qgS();
  if (countItem('qg_planw')) { takeItems('qg_planw', 1); s.plan = null; s.planDay = day(); facLose('tiangong', 1, '圖紙淋濕了'); UI.refresh(); return '「……墨全糊了。下回躲雨。」'; }
  if (!countItem('qg_plan')) return '「新圖紙呢？總閣管圖紙的會給你。」';
  takeItems('qg_plan', 1); const copied = s.plan && s.plan.copied; s.plan = null; s.planDay = day();
  if (copied) { log('車師把蠟封翻過來看了很久：「封被人掀過。」她沒給錢，把圖紙收進懷裡。', 'bad'); facRep('tiangong', -2, '圖紙被人抄過'); UI.refresh(); return '「下回別讓天星的人碰。」'; }
  P.gold += QGC.plan.pay; log(`車師拆開蠟封，攤開圖紙看了一眼，眼睛一亮。她給了你 ${QGC.plan.pay} 兩。`, 'good'); facRep('tiangong', 2, '送圖紙'); UI.refresh();
  return '「這一版的翼，飛得更高！」';
}
// 天星的管事：抄一份圖紙
function qgStarCopy() {
  const s = qgS(); if (!countItem('qg_plan') || !s.plan) return '「有圖紙再來找我。」';
  if (s.plan.copied) return '「抄過了。」';
  s.plan.copied = 1; P.gold += QGC.star.pay; log(`你把圖紙筒遞過去。天星的管事掀開蠟封，用透紙描了一份，又照原樣封好，塞給你 ${QGC.star.pay} 兩。`, 'crime');
  facRep('star', 3, '給天星抄了圖紙'); facRep('tiangong', -6, '圖紙被天星抄走'); UI.refresh();
  return '「奇肱的東西，遲早是天下的。」';
}
// 圖紙在雨裡淋濕
function qgRain() {
  if (!countItem('qg_plan') || exposure() === 'indoor' || !/rain|downpour|storm|typhoon/.test(wxNow())) return;
  takeItems('qg_plan', 1); addItem('qg_planw', 1); log('雨滴打在圖紙筒上，滲了進去——圖紙泡爛了。', 'bad'); UI.refresh();
}
const qgSparWhy = () => { const s = qgS(); return S.ents.some(e => e.mon === 'qg_spar' && !e.dead) ? '木人已經擺好了' : s.spar === day() ? '今天打過了' : ''; };
function qgSpar() {
  const w = qgSparWhy(); if (w) return `「${w}。」`;
  const e = spawnFoe('qg_spar', QG_SPAR_AT[0], QG_SPAR_AT[1]); placeNear(e, QG_SPAR_AT[0], QG_SPAR_AT[1]); e.hx = e.x; e.hy = e.y; e.qgSpar = 1;
  return '「試機木人出手有套路：打、擋、蓄力、打、擋。看清楚了再上。」';
}
KILL_HOOKS.push((e) => {
  if (e.mon === 'qg_spar') { const s = qgS(); if (s.spar !== day()) { s.spar = day(); P.gold += 8; log('試機木人散了架。管試機的哈哈一笑，給了你 8 兩。', 'good'); facRep('tiangong', 3, '打倒試機木人'); } }
  if (e.mon === 'qg_yi') ferryCodex('c_qg_yi');
  if (e.mon === 'qg_bing') ferryCodex('c_qg_bing');
});

/* ---------- 訂做（奇肱工坊的阿雙）：押一半，隔幾天來拿；帶齒輪 3 個來少兩成 ---------- */
const QG_ORDER = [['qg_xbow', 96, 3, 1], ['qg_bird', 70, 2, 0], ['qg_lamp', 36, 1, 0]];   // [物品, 價, 幾天, 要不要入盟]
const qgOrderCost = (o) => Math.round(o[1] * (qgRep() >= 40 && qgMember() ? 0.9 : 1) * (countItem('qg_gear') >= 3 ? 0.8 : 1));
function qgOrderPanel() {
  openPanel({ render() {
    const s = qgS(), ready = s.orders.filter(o => o.ready <= day());
    const rows = QG_ORDER.map(o => { const I = ITEMS[o[0]], c = qgOrderCost(o), no = o[3] && !qgMember() ? '要先入天工盟' : P.gold < Math.ceil(c / 2) ? '銀兩不夠' : s.orders.length >= 2 ? '先拿走做好的' : '';
      return `<button class="opt" type="button" data-act="order" data-arg="${o[0]}"${no ? ' disabled' : ''}><img src="${icoURL(o[0])}" alt="" style="width:24px;vertical-align:middle;image-rendering:pixelated"> ${I.n}・${c} 兩（先押 ${Math.ceil(c / 2)}）・${o[2]} 天${no ? '・' + no : ''}</button>`; }).join('');
    const mine = s.orders.map(o => `<li><img src="${icoURL(o.id)}" alt="" style="width:20px;vertical-align:middle;image-rendering:pixelated"> ${ITEMS[o.id].n}・${o.ready <= day() ? '做好了，再付 ' + o.rest + ' 兩' : '第 ' + o.ready + ' 天做好'}</li>`).join('');
    return { title: '奇肱工坊・訂做', body: `<p class="say">${hl('阿雙：「要什麼？押一半，做好了再付一半。帶齒輪 3 個來，我少算兩成。」')}</p><div class="list">${rows}</div>`
      + (mine ? `<ul>${mine}</ul>` : '') + (ready.length ? '<button class="opt" type="button" data-act="take">付清、拿走做好的</button>' : '') };
  }, on: {
    order(id) { const o = QG_ORDER.find(x => x[0] === id), c = qgOrderCost(o), dep = Math.ceil(c / 2); if (P.gold < dep) return;
      if (countItem('qg_gear') >= 3) takeItems('qg_gear', 3); P.gold -= dep; qgS().orders.push({ id, ready: day() + o[2], rest: c - dep }); log(`你押了 ${dep} 兩，訂了一把${ITEMS[id].n}。第 ${day() + o[2]} 天來拿。`, 'good'); UI.refresh(); },
    take() { const s = qgS(); for (const o of s.orders.filter(o => o.ready <= day())) { if (P.gold < o.rest) { log(`${ITEMS[o.id].n}還差 ${o.rest} 兩。`, 'bad'); continue; } P.gold -= o.rest; addItem(o.id, 1); s.orders.splice(s.orders.indexOf(o), 1); log(`阿雙把做好的${ITEMS[o.id].n}交給你。`, 'good'); } UI.refresh(); }
  } });
}

/* ---------- 升空看一圈（飛車場的車師） ---------- */
const qgSkyWhy = () => /rain|downpour|storm|typhoon|snow|blizzard|heavyfog/.test(wxNow()) ? '風袋垂下來了，今天不飛' : hour() < 7 || hour() >= 18 ? '天黑了不飛' : P.gold < QGC.sky ? '銀兩不夠' : '';
function qgSky() {
  const w = qgSkyWhy(); if (w) return `「${w}。」`;
  P.gold -= QGC.sky;
  actRing(60, '升空', () => {
    if (!passTime(60, { fat: 2 })) return;
    const s = qgS(), first = !s.sky; s.sky = 1; qgPlateShow();
    log('飛車沿著跑道越跑越快，猛地一抬頭，地面一下子掉下去。整座島在底下：同心圓的總閣、轉個不停的風車、林子裡一塊塊會換位置的踏板。', 'good');
    if (first) { log('從此你認得出機關林的踏板了：它們在地上一閃一閃。', 'sys'); ferryCodex('c_qg_sky'); }
    openPanel({ render() { return { title: '升空看一圈', cls: 'wide map', body: `<img class="bigmap" src="${bigMapURL()}" alt="奇肱國全圖"><p class="note">車師：「看清楚了嗎？林子裡那些亮點就是踏板。」</p>` }; } });
    UI.refresh();
  });
  return '「抓緊。別往下看——好吧，往下看。」';
}

/* ---------- 頭上按鈕 ---------- */
Object.assign(HB, { qg_fix: ['qg_ic_fix', '修機關'], qg_spar: ['qg_ic_spar', '當對手'], qg_core: ['qg_ic_core', '樞輪'], qg_plan: ['qg_ic_plan', '圖紙'], qg_join: ['qg_ic_cog', '領一枚齒'],
  qg_learn: ['qg_ic_learn', '學機關'], qg_order: ['qg_ic_order', '訂做'], qg_guide: ['qg_ic_tongue', '請通譯'], qg_sky: ['qg_ic_sky', '升空'], qg_copy: ['qg_ic_plan', '抄圖紙'], qg_bunk: ['bedroll', '借宿'] });
function qgOpts(e, d, add) {
  const s = qgS();
  if (d.id === 'qg_test') { const w = qgPzWhy(); add('qg_fix', '修機關', qgPzNext() < 0 ? (w || '四關都過了・每天 +1') : `第 ${qgPzNext() + 1} 關`, qgPzNext() < 0 && !!w); const w2 = qgSparWhy(); add('qg_spar', '當試機木人的對手', w2 || '贏了 +3', !!w2); }
  if (d.id === 'qg_plan') {
    const cw = qgCoreWhy(); add('qg_core', countItem('qg_core') ? '交回樞輪' : '找回樞輪', countItem('qg_core') ? `${QGC.core.pay} 兩` : cw || '機關林西南的大木人', !countItem('qg_core') && !!cw);
    const pw = qgPlanWhy(); add('qg_plan', '送圖紙', pw || '到飛車場・別淋雨', !!pw);
  }
  if (d.id === 'qg_pilot') { add('qg_plan', '交圖紙', countItem('qg_plan') || countItem('qg_planw') ? '' : '沒帶', !(countItem('qg_plan') || countItem('qg_planw'))); const w = qgSkyWhy(); add('qg_sky', '升空看一圈', w || `${QGC.sky} 兩・1 小時`, !!w); }
  if (d.id === 'qg_boss') { const w = qgJoinWhy(); add('qg_join', '領一枚齒', w || '入天工盟', !!w); if (qgMember()) { const w2 = qgLearnWhy(); add('qg_learn', '學「機關」', w2 || '2 小時', !!w2); } }
  if (d.id === 'qg_shuang') { add('qg_order', '訂做', s.orders.some(o => o.ready <= day()) ? '有做好的' : '折疊弩、機關鳥、發條燈'); if (qgMember()) add('qg_bunk', '匠舍借宿', '自己人・不收錢'); }
  if (d.id === 'qg_yi') add('qg_guide', '請他陪一天', s.guide > S.t ? '陪著你' : `${QGC.guide} 兩・聽得懂奇肱話`, s.guide > S.t || P.gold < QGC.guide);
  if (d.id === 'qg_star') add('qg_copy', '讓他抄圖紙', countItem('qg_plan') ? `${QGC.star.pay} 兩・天工盟 −6` : '沒帶圖紙', !countItem('qg_plan') || !!(s.plan && s.plan.copied));
}
{ const to0 = talkOpts; talkOpts = function (e, sub, atk) {
  const o = to0(e, sub, atk), d = e.k === 'npc' && DEF[e.def]; if (sub || !d || e.st === 's' || d.map !== 'qigong') return o;
  const at = (() => { const i = o.findIndex(x => x.act === 'gift' || x.act === 'crime'); return i < 0 ? o.length : i; })(), add = [];
  qgOpts(e, d, (act, label, extra, dis) => add.push({ act, label, extra, dis: !!dis }));
  o.splice(at, 0, ...add); return o;
}; }
{ const ip0 = interactPanel; interactPanel = function (e, line) {
  ip0(e, line); const d = DEF[e.def]; if (!HEAD || HEAD.e !== e || !HEAD.on || !d || d.map !== 'qigong') return;
  Object.assign(HEAD.on, {
    qg_fix() { const w = qgPzWhy(); if (w && qgPzNext() < 0) { this.line = `「${w}。」`; return; } headClose(); qgPuzzle(); },
    qg_spar() { this.line = qgSpar(); },
    qg_core() { this.line = countItem('qg_core') ? qgCoreBack() : (qgCoreWhy() ? `「${qgCoreWhy()}。」` : '「機關林西南角，倒下的大木人。撬開胸口，把樞輪拿回來。小心巡林的木人。」'); },
    qg_plan() { this.line = d.id === 'qg_pilot' ? qgPlanGive() : qgPlanTake(); },
    qg_join() { this.line = qgJoin(); }, qg_learn() { this.line = qgLearn(); },
    qg_order() { headClose(); qgOrderPanel(); },
    qg_bunk() { headClose(); log('阿雙帶你到匠舍，指了一張空鋪：「自己人，不收錢。」', 'sys'); sleepUntilMorning({ bunk: 1 }); },
    qg_guide() { if (P.gold < QGC.guide) { this.line = '銀兩不夠。'; return; } P.gold -= QGC.guide; qgS().guide = S.t + 1440; log(`你付了 ${QGC.guide} 兩。譯人老卜跟在你後頭，誰說了什麼他都小聲譯給你聽（一天）。`, 'good'); UI.refresh(); this.line = '「走吧。他們說得快，我譯得也快。」'; },
    qg_sky() { const r = qgSky(); this.line = r; },
    qg_copy() { this.line = qgStarCopy(); }
  });
}; }

/* ---------- 物件的用法 ---------- */
const qgHint = (act, st, off) => ({ how: '撞上去', act, t: '', st: st || '', off: !!off });
const QG_LOCK_AT = [60, 47];
Object.assign(ODEF[O.QG_FERRY], { use() { ferryUse('qg'); }, hint() { return ferryHint('qg'); } });
Object.assign(ODEF[O.QG_HULK], { use() { qgHulk(); }, hint() { const s = S.qg; const done = s && (s.coreHave || s.core === day()); return qgHint('撬樞輪', done ? '胸口空了' : '', done); } });
Object.assign(ODEF[O.QG_LOCK], { b: true,
  use(x, y) {
    if (!qgMember()) return UI.info('圖紙庫的齒輪門', '一面門上嵌著十幾個齒輪，中間一個齒輪形的凹槽，缺了一個齒。\n\n（自己人才進得去：找千機閣主「領一枚齒」。）');
    const nx = 2 * x - P.x, ny = 2 * y - P.y; if (!passable(nx, ny) || entAt(nx, ny)) return;
    OVAR[K(x, y)] = 1; log('你把天工齒按進門上的凹槽，齒輪一個帶一個轉開了。', 'good'); UI.anim(P, P.x, P.y); P.x = nx; P.y = ny; P._path = null; passTime(2, {}); UI.refresh();
  }, hint() { return qgHint('開門', qgMember() ? '' : '自己人才進得去', !qgMember()); } });
Object.assign(ODEF[O.QG_PLATE], { hint(k) { return OVAR[k] ? qgHint('踏板', '踩上去會觸動機關', true) : null; } });
Object.assign(ODEF[O.QG_BLADE], { use(x, y) { UI.info('刀樁', '木樁上裝著兩把長刀，' + (qgBladeOn(K(x, y)) ? '正呼呼地轉著。' : '現在停著。') + '\n一陣轉、一陣停。轉著的時候別站在旁邊。'); }, hint(k) { return qgHint('看刀樁', qgBladeOn(k) ? '轉著・別靠近' : '停著', true); } });
Object.assign(ODEF[O.QG_INSPECT], { use() { UI.info('驗貨的木人', '木人把你從頭到腳看了一遍，眼睛裡的鏡片喀喀對焦，然後一擺手讓你過去。\n碼頭上的告示寫著：外人住外人客棧；城裡的東西不許亂摸。'); }, hint() { return qgHint('看木人'); } });
Object.assign(ODEF[O.QG_FLYER], { use() { const e = S.ents.find(q => q.def === 'qg_pilot' && !q.dead && q.st !== 's' && mdist(q, P) <= 6); if (e) UI.interact(e); else UI.info('飛車', '木骨布翼的大飛車，機腹下一個大發條鼓。車師不在，車拴著。'); }, hint() { return qgHint('找車師'); } });
Object.assign(ODEF[O.QG_CHAIR], { use(x, y) { UI.info('議事廳的椅子', ['朱紅漆的椅背上刻著一張弓：射日宗的位子。', '銅打的椅子，扶手是兩個齒輪：千機閣的位子。', '鐵灰的椅子轉過去對著牆，椅面積了一層灰：換骨樓的位子。\n書記說：「他們拿活人換骨頭那年，就再沒來過。」'][OVAR[K(x, y)] || 0]); }, hint() { return qgHint('看椅子'); } });
Object.assign(ODEF[O.QG_DISPLAY], { use(x, y) { UI.info('陳列台', ['一隻能自己走十步的木牛。', '一架會報時的小鐘，每到整點跳出一隻銅鳥。', '一副機關臂的骨架，關節是七個小齒輪。', '一隻能在水上划的木鴨。'][OVAR[K(x, y)] || 0] + '\n牌子上寫：千機閣歷年所作，請勿動手。'); }, hint() { return qgHint('看陳列'); } });
Object.assign(ODEF[O.QG_SHELF], { use() { if (!qgMember()) return; ferryCodex('c_qg_plans'); UI.info('圖紙架', '一格一格的圖紙筒，筒上畫著記號：飛車、木牛、報時鐘、機關鳥……\n最底下一格貼著封條，寫著「換骨」，沒有人拆過。'); }, hint() { return qgHint('翻圖紙'); } });
Object.assign(ODEF[O.QG_TOWER], { use() { UI.info('大齒輪柱', ODEF[O.QG_TOWER].t + '\n閣主說，柱子停了，整個奇肱國都會停。'); }, hint() { return qgHint('看柱子'); } });
Object.assign(ODEF[O.QG_FLAG], { use() { UI.info('千機旗', '銅色的旗上繡著天工盟的徽記：三個互咬的齒輪，鐵灰那個缺了一個齒。'); }, hint() { return qgHint('看旗'); } });
const qgStallUse = (who, t) => (x, y) => { const e = S.ents.find(q => q.def === who && !q.dead && q.st !== 's' && mdist(q, { x, y }) <= 4); if (e) UI.interact(e); else UI.info(ODEF[OB[K(x, y)]].n, t); };
Object.assign(ODEF[O.QG_STALL], { use(x, y) { const v = OVAR[K(x, y)] || 0; qgStallUse(['qg_parts', 'qg_birdshop', 'qg_cook'][v], '老闆不在。')(x, y); }, hint() { return qgHint('找老闆'); } });
Object.assign(ODEF[O.QG_BENCH], { use() { const e = S.ents.find(q => q.def === 'qg_shuang' && !q.dead && q.st !== 's' && mdist(q, P) <= 5); if (e) UI.interact(e); else UI.info('工作台', ODEF[O.QG_BENCH].t); }, hint() { return qgHint('看工作台'); } });

/* ---------- 每步：店、踏板、刀樁、圖紙淋雨、第一次來 ---------- */
function qigongTick(o) {
  if (!S || S.over) return;
  const s = qgS();
  for (const id in QG_SHOPS) if (!S.shops[id]) { S.shops[id] = QG_SHOPS[id].stock.map(([i, n]) => ({ id: i, n })); shopCash(id); }
  qgPlates(); qgBladeSync();
  if (s.plan && s.plan.d !== day() && countItem('qg_plan') === 0 && countItem('qg_planw') === 0) s.plan = null;
  if (P._away || (o && o.sleep)) return;
  if (!s.seen) { s.seen = 1; ferryCodex('c_qg_city'); }
  qgRain();
}
SHL_LORE.CODEX.c_qg_city = { cat: '地理', title: '奇肱國', text: '海外西邊的島國。奇肱之人，一臂三目，善為機巧，作飛車，從風遠行。島上的人一生下來就少一條手臂，空的那邊多半裝著自己做的銅臂。' };
SHL_LORE.CODEX.c_qg_sky = { cat: '地理', title: '奇肱的飛車', text: '從天上看，總閣是一圈套一圈的銅；城裡每戶門口的風車像一地的小白花；機關林裡藏著會換位置的踏板。' };
SHL_LORE.CODEX.c_qg_plans = { cat: '地理', title: '千機閣的圖紙庫', text: '天工盟三家的圖紙都收在這裡。最底一格寫著「換骨」，封條沒人拆過——換骨樓拿活人換骨頭那年起，天工盟就不再跟他們來往。' };
SHL_LORE.CODEX.c_qg_yi = { cat: '異獸', title: '鮨魚', text: '其狀如魚而犬首，其音如嬰兒，食之已狂。南灘的漁人夜裡聽見嬰兒哭，都不往礁石那頭走。' };
SHL_LORE.CODEX.c_qg_bing = { cat: '異獸', title: '並封', text: '其狀如彘，前後皆有首，黑。兩個頭都想往前走，常常原地打轉；真撞上了人，兩頭一起咬。' };

/* ---------- 生成 ---------- */
function buildQigong() {
  GR = new Uint16Array(MW * MH).fill(G.DEEP); OB = new Uint16Array(MW * MH); ROAD = new Uint8Array(MW * MH); ZN = new Int16Array(MW * MH).fill(-1); BIN = new Int16Array(MW * MH).fill(-1);
  const put = (x, y, o, v) => { if (!inb(x, y)) return; const k = K(x, y); OB[k] = o; if (v !== undefined) OVAR[k] = v; };
  const wide = (x, y, o, v, n) => { put(x, y, o, v); for (let i = 1; i < (n || 2); i++) put(x + i, y, O.WIDE); };
  const rect = (x0, y0, x1, y1, fn) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (inb(x, y)) fn(x, y); };
  const gset = (x, y, g) => { if (inb(x, y)) GR[K(x, y)] = g; };
  const road = (x0, y0, x1, y1, g) => rect(x0, y0, x1, y1, (x, y) => { gset(x, y, g || G.QG_SLATE); ROAD[K(x, y)] = 1; });
  const sign = (x, y, t) => { put(x, y, O.SIGN); SIGNS[K(x, y)] = t; };
  const free = (x, y) => inb(x, y) && !OB[K(x, y)];
  QG_BLADES.length = 0; QG_PCAND.length = 0;
  // 島：一個橢圓加幾塊方地（飛車場、機關林、碼頭），邊緣照雜訊抖；離海兩格內是白沙，海離岸兩格內是淺水
  const land = new Uint8Array(MW * MH);
  rect(2, 2, MW - 3, MH - 3, (x, y) => {
    const n = (vnoise(x / 5, y / 5, 3660) - .5) * .35, e = ((x - 58) / 47) ** 2 + ((y - 40) / 35) ** 2 + n;
    const box = (x0, y0, x1, y1) => x >= x0 + n * 6 && x <= x1 - n * 6 && y >= y0 + n * 6 && y <= y1 - n * 6;
    if (e < 1 || box(11, 4, 45, 22) || box(7, 25, 39, 71) || box(84, 30, 101, 48)) land[K(x, y)] = 1;
  });
  const near = (x, y, r, want) => { for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) { const a = x + dx, b = y + dy; if (inb(a, b) && land[K(a, b)] === want) return true; } return false; };
  rect(0, 0, MW - 1, MH - 1, (x, y) => {
    const k = K(x, y);
    if (land[k]) GR[k] = near(x, y, 2, 0) ? G.QG_SAND : G.QG_GRASS;
    else GR[k] = near(x, y, 2, 1) ? G.SHALLOW : G.DEEP;
  });
  // 礁石：西岸、南岸的沙上一塊塊青黑
  rect(2, 2, MW - 3, MH - 3, (x, y) => { const k = K(x, y); if (GR[k] === G.QG_SAND && (y > 58 || x < 14) && vnoise(x / 3, y / 3, 3661) > .6) GR[k] = G.QG_REEF; });
  // 機關林：黑褐的土
  rect(7, 25, 39, 71, (x, y) => { const k = K(x, y); if (GR[k] === G.QG_GRASS) GR[k] = G.QG_FOREST; });
  // 銅地：總閣、議事廳
  for (const [cx, cy, r] of QG_CENTER) rect(cx - r, cy - r, cx + r, cy + r, (x, y) => { if (Math.hypot(x - cx, y - cy) < r - .3) gset(x, y, G.QG_COPPER); });
  // 街：碼頭往西的大街、總閣外的環路、往議事廳、往飛車場、往林子、往試機場、往南灘
  road(70, 39, 99, 41);
  rect(46, 26, 74, 54, (x, y) => { const d = Math.hypot(x - 60, y - 40); if (d >= 9.6 && d < 11.7) road(x, y, x, y); });
  road(59, 23, 61, 30); road(38, 39, 50, 41); road(40, 17, 41, 40); road(20, 16, 41, 17); road(59, 50, 61, 53); road(79, 41, 80, 62);
  road(78, 35, 78, 38); road(73, 42, 74, 44); road(83, 42, 84, 44); road(45, 42, 45, 43); road(45, 36, 45, 38); road(92, 36, 92, 38);
  // 碼頭：木板的泊岸、伸進海裡的棧橋
  rect(86, 36, 101, 46, (x, y) => { gset(x, y, G.QG_PLANK); }); road(100, 40, 103, 41, G.QG_PLANK);
  rect(99, 42, 108, 44, (x, y) => { if (GR[K(x, y)] !== G.QG_PLANK) gset(x, y, G.DEEP); }); rect(104, 38, 110, 39, (x, y) => gset(x, y, G.DEEP));
  // 飛車場：跑道
  rect(16, 10, 38, 14, (x, y) => gset(x, y, G.QG_RUNWAY));
  // 屋子
  for (const b of QG_BLD) {
    const bi = BIDX[b.id], x1 = b.x + b.w - 1, y1 = b.y + b.h - 1;
    rect(b.x, b.y, x1, y1, (x, y) => { ZN[K(x, y)] = bi; BIN[K(x, y)] = bi; gset(x, y, b.floor); ROAD[K(x, y)] = 0; put(x, y, x === b.x || x === x1 || y === b.y || y === y1 ? b.wall : 0); });
    for (const [x, y, d] of b.doors) { put(x, y, O.DOOR); DOORS[K(x, y)] = Object.assign({ b: bi }, d); }
    for (const [x, y] of b.wins) put(x, y, O.WIN_H);
  }
  // 千機總閣：外牆一圈（東門）、內牆一圈（東門）、中間的大齒輪柱；西半邊是圖紙庫（隔牆上一道齒輪門）
  const ring = (cx, cy, r, gate) => rect(cx - r - 1, cy - r - 1, cx + r + 1, cy + r + 1, (x, y) => { const d = Math.hypot(x - cx, y - cy); if (d >= r - .5 && d < r + .7 && !gate(x, y)) put(x, y, O.WALL_S); });
  ring(60, 40, 9, (x, y) => x > 66 && Math.abs(y - 40) <= 0);
  ring(60, 40, 4, (x, y) => x > 62 && Math.abs(y - 40) <= 0);
  for (let y = 30; y <= 50; y++) { const d = Math.abs(y - 40); if (d >= 4 && d <= 9 && free(60, y)) put(60, y, O.WALL_S); }
  put(QG_LOCK_AT[0], QG_LOCK_AT[1], O.QG_LOCK, 0);
  wide(60, 38, O.QG_TOWER); put(57, 41, O.BED); wide(58, 42, O.QG_BENCH);
  for (const [x, y, v] of [[64, 34, 0], [66, 36, 1], [64, 46, 2], [66, 44, 3]]) put(x, y, O.QG_DISPLAY, v);
  for (const [x, y] of [[53, 36], [55, 34], [53, 44], [55, 46], [52, 40]]) put(x, y, O.QG_SHELF);
  put(69, 37, O.QG_FLAG); put(69, 43, O.QG_FLAG);
  sign(70, 38, '「千機總閣」\n生人：前廳、試機場、零件鋪、碼頭客棧。\n有交情（天工盟聲望 20）：機關鳥鋪的貨、找閣主領一枚齒。\n自己人（領了齒）：圖紙庫、訂做折疊弩、匠舍借宿。\n聲望 40 的自己人：閣主傳授「機關」。');
  // 天工盟議事廳：一圈牆、南門；三張椅子
  ring(60, 17, 6, (x, y) => y > 21 && x === 60);
  put(57, 14, O.QG_CHAIR, 0); put(60, 13, O.QG_CHAIR, 1); put(63, 14, O.QG_CHAIR, 2); wide(59, 16, O.QG_BENCH);
  put(56, 19, O.QG_FLAG); put(64, 19, O.QG_FLAG);
  sign(62, 24, '「天工盟議事廳」\n射日宗、千機閣、換骨樓三家共議之所。\n—— 換骨樓之位，自某年起空置。');
  // 試機場：柵欄圍起來，北面開口
  rect(52, 53, 68, 61, (x, y) => { gset(x, y, G.QG_SLATE); if ((x === 52 || x === 68 || y === 53 || y === 61) && !(y === 53 && x === 60)) put(x, y, O.FENCE); });
  for (const [x, y, v] of [[54, 56, 0], [55, 59, 1], [66, 59, 2]]) put(x, y, O.QG_JUNK, v); put(65, 55, O.QG_INSPECT);
  // 奇肱工坊：牆上的大齒輪、門口的風車、工作台
  put(75, 34, O.QG_WHEEL); put(81, 34, O.QG_WHEEL); put(77, 35, O.QG_MILL); put(79, 35, O.QG_MILL);
  wide(74, 28, O.QG_BENCH); wide(80, 28, O.QG_BENCH); put(83, 27, O.BED); put(73, 32, O.QG_JUNK, 1); put(83, 32, O.CRATE);
  // 各家門口的風車；屋裡的床、櫃台
  for (const [x, y] of [[91, 36], [72, 44], [82, 44], [44, 43], [44, 36], [46, 36]]) if (free(x, y)) put(x, y, O.QG_MILL);
  put(89, 30, O.BED); put(93, 30, O.BED); put(95, 30, O.BED); put(95, 33, O.BED); put(90, 33, O.TABLE); put(89, 33, O.CHAIR);
  put(76, 49, O.BED); wide(71, 47, O.QG_STALL, 0); put(76, 46, O.QG_SHELF);
  put(86, 49, O.BED); wide(81, 47, O.QG_STALL, 1);
  put(43, 48, O.BED); wide(47, 48, O.QG_STALL, 2); put(48, 45, O.BARREL);
  for (const [x, y] of [[43, 31], [48, 31], [43, 34], [48, 34], [47, 31]]) put(x, y, O.BED);
  // 碼頭：吊貨的機關臂、驗貨的木人、貨箱、海船；外人客棧的招牌
  put(88, 45, O.QG_CRANE); put(97, 37, O.QG_CRANE); put(97, 42, O.QG_INSPECT); put(89, 39, O.CRATE); put(90, 38, O.CRATE); put(96, 45, O.CRATE); put(98, 45, O.BARREL);
  wide(104, 42, O.QG_FERRY, 0, 3);
  sign(101, 39, '「奇肱碼頭」\n海船：往黑水東渡，約 18 小時，六十兩。06:00–16:00 開船。\n外人住外人客棧（北邊）。往西：大街、千機總閣。');
  // 飛車場：飛車、風袋、路牌
  wide(21, 12, O.QG_FLYER, 0, 2); put(35, 8, O.QG_SOCK); put(30, 8, O.QG_SOCK); put(17, 19, O.QG_JUNK, 2);
  sign(39, 18, '「飛車場」\n升空看一圈：找車師，三十兩。\n風袋垂下來的天不飛。');
  // 機關林：先撒滿廢機關、矮灌木、海棕（迷宮的牆），再挖出彎彎曲曲的小徑
  rect(8, 26, 38, 70, (x, y) => { const k = K(x, y); if (GR[k] !== G.QG_FOREST || OB[k]) return; const h = h2(x, y, 3662); if (h < .2) put(x, y, O.QG_JUNK, (h2(x, y, 3663) * 3) | 0); else if (h < .32) put(x, y, O.QG_SHRUB, (h2(x, y, 3664) * 2) | 0); else if (h < .37) put(x, y, O.QG_PALM, (h2(x, y, 3665) * 2) | 0); });
  const path = (pts) => { for (let i = 1; i < pts.length; i++) { let [x, y] = pts[i - 1]; const [tx, ty] = pts[i]; while (x !== tx || y !== ty) { if (x !== tx && (y === ty || h2(x, y, 3666) < .5)) x += Math.sign(tx - x); else y += Math.sign(ty - y); const k = K(x, y); if (OB[k] !== O.QG_HULK && OB[k] !== O.WIDE) OB[k] = 0; if (GR[k] === G.QG_FOREST) { QG_PCAND.push(k); GR[k] = G.QG_SAND; } } } };
  path([[38, 40], [30, 38], [24, 33], [15, 31], [12, 38], [15, 40]]); path([[30, 38], [28, 47], [33, 52], [29, 57]]); path([[28, 47], [19, 50], [12, 55], [14, 59]]);
  path([[33, 52], [31, 63], [21, 66]]); path([[19, 50], [20, 60], [16, 61]]); path([[24, 33], [33, 28], [36, 27]]);
  wide(QG_HULK_AT[0], QG_HULK_AT[1], O.QG_HULK, S && S.qg && (S.qg.coreHave || S.qg.core === day()) ? 1 : 0);
  // 刀樁：小徑旁邊
  { const on = new Set(QG_PCAND); let n = 0;
    for (let i = 6; i < QG_PCAND.length && n < 12; i += 9) { const k = QG_PCAND[i], x = k % MW, y = (k / MW) | 0;
      const side = DIRS.map(([dx, dy]) => [x + dx, y + dy]).find(([a, b]) => inb(a, b) && !on.has(K(a, b)) && GR[K(a, b)] === G.QG_FOREST && !QG_LAIRS.some(l => Math.abs(a - l.x) <= 2 && Math.abs(b - l.y) <= 2) && OB[K(a, b)] !== O.QG_HULK && OB[K(a, b)] !== O.WIDE);
      if (side && !QG_BLADES.some(q => Math.abs(q % MW - side[0]) + Math.abs(((q / MW) | 0) - side[1]) < 5)) { put(side[0], side[1], O.QG_BLADE, 0); QG_BLADES.push(K(side[0], side[1])); n++; } } }
  // 南灘：礁石；東北的草坡：海棕
  rect(40, 60, 96, 76, (x, y) => { const k = K(x, y); if ((GR[k] === G.QG_REEF || GR[k] === G.QG_SAND) && !OB[k] && h2(x, y, 3667) < .07) put(x, y, O.QG_ROCK, (h2(x, y, 3668) * 2) | 0); });
  rect(4, 4, MW - 5, MH - 5, (x, y) => { const k = K(x, y); if (GR[k] === G.QG_GRASS && !OB[k] && !ROAD[k] && ZN[k] < 0 && h2(x, y, 3669) < .035) put(x, y, h2(x, y, 3670) < .5 ? O.QG_PALM : O.QG_SHRUB, (h2(x, y, 3671) * 2) | 0); });
  // 發條路燈
  for (const [x, y] of [[72, 38], [80, 38], [88, 38], [96, 38], [86, 42], [50, 38], [58, 24], [62, 25], [70, 51], [50, 51], [40, 30], [40, 22], [76, 42], [62, 52]]) if (free(x, y)) put(x, y, O.QG_LAMP);
  sign(42, 38, '「奇肱國」\n東：千機總閣、工坊、零件鋪、機關鳥鋪、碼頭\n北：天工盟議事廳；西北：飛車場\n西：機關林（刀樁、踏板，別一個人去）\n南：試機場；東南：南灘');
  // 窩、獸跡；人站的格子清空；踏板的候選格（小徑上、空著的）
  for (const l of QG_LAIRS) { rect(l.x - 1, l.y - 1, l.x + 1, l.y + 1, (x, y) => { const k = K(x, y); if (OB[k] && !isWallObj(OB[k]) && OB[k] !== O.QG_HULK && OB[k] !== O.WIDE) OB[k] = 0; }); if (l.tr) put(l.tr[0], l.tr[1], O.TRACK); }
  for (const d of QG_NPCS) for (const p of [d.pos].concat(d.sched.map(s => [s[1], s[2]]))) { const k = K(p[0], p[1]); if (OB[k] && OB[k] !== O.BED && !isWallObj(OB[k])) OB[k] = 0; }
  { const u = [...new Set(QG_PCAND)].filter(k => !OB[k] && !QG_LAIRS.some(l => Math.abs(k % MW - l.x) <= 2 && Math.abs(((k / MW) | 0) - l.y) <= 2)); QG_PCAND.length = 0; QG_PCAND.push(...u); }
  CUR_MAP = 'qigong';
  placeNodes(QG_ENTRY);
  for (let i = QG_PCAND.length - 1; i >= 0; i--) if (NODE_AT[QG_PCAND[i]]) QG_PCAND.splice(i, 1);
  if (S && S.qg) S.qg.pday = -1;
  if (S) { qgPlates(); qgBladeSync(); }
  LIGHTS.length = 0;
  for (let k = 0; k < MW * MH; k++) { const o = OB[k]; if (o && ODEF[o].l) LIGHTS.push({ x: k % MW, y: (k / MW) | 0, r: ODEF[o].l, o }); }
}

/* ---------- 渡口：黑水東渡開船，奇肱碼頭來回 ---------- */
delete FERRY_STOPS.he.shut;
FERRY_STOPS.he.who = 'qg_hsboat';
FERRY_STOPS.qg = { map: 'qigong', n: '奇肱碼頭', place: '奇肱國', boat: [104, 42], arr: [103, 41], who: 'qg_boat' };
FERRY_LEGS['he-qg'] = [60, 18];
// 海上的過場：不是黑水的窄河，是海
let QG_SEA = 0;
{ const FG0 = ferryGo; ferryGo = function (from, to) { QG_SEA = from === 'qg' || to === 'qg' ? 1 : 0; try { return FG0(from, to); } finally { QG_SEA = 0; } }; }
{ const FS0 = ferryScene; ferryScene = function (r) {
  if (!QG_SEA) return FS0(r);
  const el = document.createElement('div');
  el.style.cssText = 'position:fixed;inset:0;background:#06202a;color:#dff4f0;display:flex;align-items:center;justify-content:center;font-size:22px;letter-spacing:.3em;z-index:9999;opacity:0;transition:opacity .4s;pointer-events:none';
  el.textContent = '嘩……嘩……'; document.body.appendChild(el);
  const ms = window.ACT_FAST ? 0 : 1;
  requestAnimationFrame(() => { el.style.opacity = '1'; });
  setTimeout(() => { el.textContent = r === 'fog' ? '海霧把桅頂都吃掉了。' : r === 'bump' ? '船底下有東西擦了過去。' : '出了黑水口，海一下子寬了，浪是亮的藍綠色。'; }, 600 * ms);
  setTimeout(() => { el.style.opacity = '0'; }, 1600 * ms);
  setTimeout(() => el.remove(), 2100 * ms + 50);
}; }
// 黑水東渡：船解開了，多一個海船的船老大（包 map_heishui.js 的蓋圖與每步，不改那支檔）
DEF.qg_hsboat = { id: 'qg_hsboat', n: '鮑大浪', role: '海船的船老大', job: 'trader', temper: 'frank', lvl: 4, per: 5, map: 'heishui', lookAsIs: 1, ferry: 'he',
  look: { head: 'band', hair: '#3a3028', skin: 3, body: 'vest', cloth: '#2e6a5e', pants: '#2e2a2c', build: 'stout', hand: 'rod' }, pos: [106, 40], sched: [[0, 106, 40, 0]],
  lines: ['往海外奇肱國，六十兩，十八個時辰。', '那邊的人一條手臂，另一條是銅的。', '海船不比河船，晃得厲害。吐在桶裡。', '往南的紅水路？晦氣，誰走誰倒楣。', '海上看天吃飯，看錯一回就沒下回。'],
  warm: ['你坐船不吐。好，下回船頭讓你坐。', '帶兩個海藻餅上船，比什麼藥都管用。'] };
AFF_GIFT.qg_hsboat = GIFT_JOB.trader || GIFT_JOB.drifter;
if (MAPS.heishui) {
  const B0 = MAPS.heishui.build; MAPS.heishui.build = function () {
    B0(); OVAR[K(105, 42)] = 0;
    SIGNS[K(109, 40)] = '「黑水東渡」\n海船：往海外奇肱國，約 18 小時，六十兩。06:00–16:00 開船。';
  };
  const qgHsBoat = () => { if (S && mapId() === 'heishui' && !S.ents.some(e => e.def === 'qg_hsboat')) { const e = mkNpc(DEF.qg_hsboat); S.ents.push(e); refreshBag(e); } };
  const I0 = MAPS.heishui.init; MAPS.heishui.init = function () { I0(); qgHsBoat(); };
  const T0 = MAPS.heishui.tick; MAPS.heishui.tick = function (o) { T0(o); qgHsBoat(); };
}

MAPS.qigong = {
  out: 1, name: '奇肱國', region: 'haiwai', entry: QG_ENTRY, wx: 'qigong', fog: 1,
  desc: '海外的島國，住著一條手臂的人。風車、齒輪、會走路的木人——島上什麼都在轉。',
  dawn: '天亮了。家家門口的風車又轉起來，總閣的大齒輪柱咔噠咔噠報了時。',
  areas: QG_AREAS, lairs: QG_LAIRS, layout: QG_LAYOUT, exits: [],
  marks: [['試機場', 60, 63], ['外人客棧', 92, 27], ['零件鋪', 73, 52], ['機關鳥鋪', 84, 52], ['食肆', 45, 51], ['匠舍', 45, 27], ['大木人', 14, 63]],
  spec: ['qg_gear', 'qg_spring', 'qg_bird', 'qg_xbow', 'qg_lamp', 'qg_dict', 'qg_cake', 'qg_jade'],
  ground: qigongGround, fx: qigongFx, tick: qigongTick, build: buildQigong,
  init() { qgS(); for (const d of QG_NPCS) { const e = mkNpc(d); S.ents.push(e); refreshBag(e); } qigongTick({ sleep: 1 }); beastInit(); }
};

/* ---------- 說明頁「奇肱國」 ---------- */
HELP_CAT['奇肱國'] = 2;
HELP_LEAD['奇肱國'] = '海外的機關之島：從黑水東渡搭海船來。修機關、進天工盟、升空看全島、闖機關林；本地話要詞本或通譯才聽得懂。';
{ const HP0 = helpPages; helpPages = function () {
  const p = HP0(); p.push(['奇肱國', kv([
    ['怎麼去', `黑水渡東邊的黑水東渡搭海船，約 ${FERRY_LEGS['he-qg'][1]} 小時、${FERRY_LEGS['he-qg'][0]} 兩，到奇肱碼頭；${FERRY_CFG.hours[0]}–${FERRY_CFG.hours[1]} 點開船`],
    ['規矩', `外人住碼頭的外人客棧（${QGC.lodge} 兩）。生人進得了總閣前廳、試機場、零件鋪；天工盟聲望 20 有交情（機關鳥鋪肯賣鳥、可以找閣主領一枚齒）；領了齒是自己人（圖紙庫、訂做折疊弩、匠舍借宿）；40 閣主傳授「機關」`],
    ['聽不懂', `奇肱人說話一半是手勢。帶著奇肱詞本（碼頭的通譯有賣），或請通譯陪一天（${QGC.guide} 兩）才聽得懂`],
    ['天工盟的活', `管試機的：修機關（四關齒輪盤面，第一次 +2～5，之後每天 +1）、當試機木人的對手（+3）。管圖紙的：找回機關林大木人的樞輪（+3）、送圖紙到飛車場（+2，淋了雨就毀；天星的管事出 ${QGC.star.pay} 兩要抄一份）`],
    ['機關林', `島的西半邊。轉刀樁一陣轉一陣停，轉著時站在旁邊挨 ${QGC.blade} 點；小徑上藏著踏板（箭、彈、銅鈴），每天換位置。機關鳥、升空看一圈都看得見踏板`],
    ['飛車場', `找車師升空看一圈（${QGC.sky} 兩、1 小時；雨天、夜裡不飛）：看得到全島的圖，從此機關林的踏板一閃一閃`],
    ['訂做', '奇肱工坊的阿雙：折疊弩（自己人才做）、機關鳥、發條燈。押一半，隔幾天拿；帶齒輪 3 個來少兩成'],
    ['敵人', '巡林木人、轉刀木人、冒煙木人（剩四成血貼身就炸）、野機關鳥群、鮨魚（魚身狗頭，哭聲像嬰兒）、並封（豬身，前後兩個頭）'],
    ['特產', '齒輪、發條、機關鳥、折疊弩、發條燈、奇肱詞本、海藻餅、文玉']])]);
  return p;
}; }
