'use strict';
/* V2-TE 海外・三身國（圖代號 sanshen，大區 haiwai）：碼頭上立著一首三身的石巨像；這裡的人相信「身體只是器物，壞了就換」。換骨樓的總壇「換骨工坊」在城中央，掛著醫館的牌子。
 * 從奇肱碼頭搭海船約十個時辰、四十兩到三身國碼頭（ferry.js 的渡口 ss）。
 * 地點：三身國碼頭（巨像、驗身台）、三身城（白石板、門牌只有編號：義肢鋪、當鋪、客棧、浴場、藥局、封死的十三號）、換骨工坊（前面醫館：候診、問診、帳房；
 *   後間工坊：蓋布的台子、玻璃缸、器械牆；最裡面樓主的靜室）、外村（換過太多的人住的矮屋與長屋）、工坊廢料場（骨機關看著）、海外荒灘（夜裡有逃出來的失敗品、白殼海蟹、海鳥、三足龜）。
 * 招牌：換骨（換一樣、丟一樣；問診才在清單上看得到代價，動手前一定再說一次；換回來兩倍價、留疤）、外用機關（義肢鋪：不動刀、沒有代價）。
 * 換骨樓（huangu）：生人進得了醫館；熟客（10）進後間、找料；自己人（20，找樓主掛名）進靜室、換骨八折；30 樓主傳授「接骨」。
 * 後果：每換一樣天工盟、萬神教聲望 −2；掛名再各 −3；換過兩樣以上，外地的醫者、萬神教的人見了你會多看一眼。放走失敗品：換骨樓 −3，外村的啞姑會謝你。
 * 存檔 S.ss3 { mods { 代號: 1 }, scars, asked, member, learn, reg, seen, matDay, send 領貨那天, sendDay, stray { d, at, led }, strayDay, thank, freed }。
 * 測試鉤：無（都是直接呼叫的函式）。 */

const SS3C = { lodge: 12, ask: 10, soak: 8, scar: 4, undo: 2, mem: 0.8, matPay: 15, sendPay: 10, strayPay: 12 };
const SS3_ENTRY = [56, 8];
const SS3_STRAY_AT = [[44, 68], [70, 64], [28, 60]];
const ss3S = () => { const d = { mods: {}, scars: 0, asked: 0, member: 0, learn: 0, reg: 0, seen: 0, matDay: -1, send: -1, sendDay: -1, stray: null, strayDay: -1, thank: 0, freed: 0 }; if (!S.ss3) S.ss3 = d; for (const k in d) if (S.ss3[k] === undefined) S.ss3[k] = d[k]; return S.ss3; };
const ss3Rep = () => repOf('huangu');
const ss3Member = () => !!(S && S.ss3 && S.ss3.member);
const ss3Has = (k) => !!(S && S.ss3 && S.ss3.mods[k]);
const ss3ModN = () => (S && S.ss3 ? Object.keys(S.ss3.mods).filter(k => S.ss3.mods[k]).length : 0);

/* ---------- 物品 ---------- */
const SS3_ITEMS = {
  ss3_glue: { n: '骨膠', t: 'material', v: 14, w: 0, desc: '熬了七天的骨膠，白得發亮，聞起來什麼味都沒有。換骨要用，別處買不到。' },
  ss3_numb: { n: '鎮痛散', t: 'drug', v: 12, w: 0, heal: 18, fat: -8, desc: '換骨樓的鎮痛藥，白紙包著，一包一個編號。吃下去不痛了，也有點不像自己。生命 +18、疲累 −8。' },
  ss3_brace: { n: '外用護腕', t: 'armor', v: 40, w: 1, slot: 'gloves', armor: 3, ac: 'light', desc: '白漆鐵片打的護腕，用皮帶扣在手上。不動刀，戴上就是，拿下也還是你。' },
  ss3_legbrace: { n: '腿架', t: 'armor', v: 60, w: 2, slot: 'boots', armor: 1, ac: 'light', desc: '綁在小腿外的鐵架，膝蓋那裡一個小軸。走起路來省一點力（腳程 +5%）。熟客才賣。' },
  ss3_stone: { n: '白石', t: 'material', v: 6, w: 1, desc: '三身國的白石，細、硬、冷。整座城都是拿它砌的。帶到遠處能賣個價錢。' },
  ss3_bath: { n: '藥浴包', t: 'drug', v: 8, w: 0, fat: -20, cold: -25, desc: '一包青綠的藥渣，泡在熱水裡，筋骨都鬆了。疲累 −20、寒意 −25。' },
  ss3_shell: { n: '三足龜甲', t: 'valuable', v: 48, w: 1, gift: 8, desc: '三足龜的背甲，紋路像一圈圈的年輪。經上說：三足龜，食之無大疾。甲比肉值錢。' },
  ss3_congee: { n: '白粥', t: 'food', v: 2, w: 0, sat: 16, desc: '一碗白粥，沒有鹽，沒有菜。三身國的人說：吃得越淡，身子越聽話。' },
  ss3_parcel: { n: '白布包', t: 'quest', v: 0, w: 1, desc: '帳房交給你的布包，四角折得整整齊齊，裡面是一件做好的東西。送到外村的老鍾手上。' },
  ss3_tag: { n: '換骨樓牌', t: 'quest', v: 0, w: 0, desc: '一塊白木牌，一面刻著一節骨與一枚螺絲，一面刻著你的編號。換骨工坊的靜室認這塊牌。' }
};
for (const id in SS3_ITEMS) {
  const I = SS3_ITEMS[id]; ITEMS[id] = Object.assign({ ic: id }, I);
  SHL_DATA.ITEMS[id] = { name: I.n, g: I.n[0], wt: I.w, type: 'mat', desc: I.desc };
  if (I.slot) Object.defineProperty(SHL_DATA.BASES, id, { value: { name: I.n, slot: I.slot, g: I.n[0], ic: id, ac: I.ac, wt: I.w, armor: I.armor, val: I.v, plain: true, noLoot: true }, enumerable: false, writable: true, configurable: true });
}
Object.assign(SHL_DATA.ENEMIES, {
  ss3_arms: { name: '多手的失敗品', g: '手', lv: 36, hp: 46, dmg: [7, 10], heavy: [14, 18], spd: 9, armor: 3, pat: ['atk', 'atk', 'bleed', 'charge'], drop: ['ss3_glue', 0.4] },
  ss3_limp: { name: '走不直的失敗品', g: '跛', lv: 34, hp: 54, dmg: [6, 9], heavy: [16, 20], spd: 5, armor: 4, pat: ['atk', 'guard', 'charge', 'atk'], drop: ['bone_dust', 0.3] },
  ss3_guard: { name: '骨機關', g: '骨', lv: 40, hp: 62, dmg: [8, 12], heavy: [18, 23], spd: 8, armor: 6, pat: ['atk', 'guard', 'atk', 'charge'], drop: ['bone_dust', 0.6] },
  ss3_crab: { name: '白殼海蟹', g: '蟹', lv: 30, hp: 32, dmg: [5, 8], spd: 7, armor: 6, beast: true, pat: ['atk', 'guard', 'atk'], skin: [0, 0], meat: [1, 1] },
  ss3_gull: { name: '海鳥群', g: '鷗', lv: 28, hp: 22, dmg: [4, 6], spd: 14, armor: 0, beast: true, pat: ['atk', 'atk', 'bleed'], skin: [0, 0], meat: [1, 1] },
  ss3_turtle: { name: '三足龜', g: '龜', lv: 38, hp: 72, dmg: [7, 10], heavy: [15, 19], spd: 4, armor: 8, beast: true, rare: true, pat: ['guard', 'atk', 'guard', 'charge'], skin: [0, 0], meat: [1, 2], extra: 'ss3_shell' }
});
Object.assign(THREAT, {
  ss3_arms: ['（布底下伸出好幾隻手，一起朝你張開。）', '（嗚……）'], ss3_limp: ['（它一高一低地朝你挪過來。）', '（鐵棍在沙上拖出一道。）'],
  ss3_guard: ['（鏡眼喀地對準了你。）', '（骨頭與鐵的關節一節一節伸直。）']
});

/* ---------- 地點、天候、窩、採集 ---------- */
const SS3_AREAS = [
  ['換骨工坊', 56, 46, 10, 10, { nocamp: '醫館裡不能紮營。去客棧住。' }],
  ['三身國碼頭', 56, 11, 11, 9, { nocamp: '碼頭上不能紮營。城裡有客棧。' }],
  ['三身城', 56, 34, 26, 22, { nocamp: '街上乾淨得不能躺。客棧在北街。' }],
  ['外村', 95, 37, 12, 13, { wood: '少' }],
  ['工坊廢料場', 20, 37, 9, 10, { wood: '少' }],
  ['海外荒灘', 56, 68, 54, 10, { wood: '少' }],
  ['三身島', 10, 52, 110, 90, { wood: '少' }]
];
Object.assign(AREA_ID, { 換骨工坊: 'ss3_lou', 三身國碼頭: 'ss3_dock', 三身城: 'sanshen', 外村: 'ss3_vil', 工坊廢料場: 'ss3_dump', 海外荒灘: 'ss3_beach', 三身島: 'ss3_isle' });
Object.assign(SHL_DATA.WILDS, {
  sanshen: { risk: '低', wood: '少', scene: '白石的城，街上沒有人聲。', points: [], wxOverride: { from: ['snow', 'blizzard', 'overcast'], to: 'fog', p: 1 } },
  ss3_dump: { risk: '高', wood: '少', points: [{ id: 't1', kind: 'track', enemy: 'ss3_guard', max: 2, label: '骨與鐵的腳印' }] },
  ss3_beach: { risk: '中', wood: '少', points: [{ id: 't1', kind: 'track', enemy: 'ss3_crab', max: 3, label: '蟹爬過的細痕' }] },
  ss3_lou: { risk: '低', wood: '少', points: [] }, ss3_dock: { risk: '低', wood: '少', points: [] }, ss3_vil: { risk: '低', wood: '少', points: [] }, ss3_isle: { risk: '中', wood: '少', points: [] }
});
const SS3_LAIRS = [
  { x: 20, y: 38, m: 'ss3_guard', max: 2, label: '骨與鐵的腳印', rad: 5, tr: [24, 40] },
  { x: 34, y: 66, m: 'ss3_arms', max: 2, label: '拖過的布痕', rad: 6, tr: [36, 64], night: 1 },
  { x: 78, y: 67, m: 'ss3_limp', max: 2, label: '一深一淺的腳印', rad: 6, tr: [76, 65], night: 1 },
  { x: 58, y: 71, m: 'ss3_crab', max: 3, label: '蟹爬過的細痕', rad: 7, tr: [56, 69] },
  { x: 90, y: 62, m: 'ss3_gull', max: 1, label: '白羽毛', rad: 6, tr: [88, 60] },
  { x: 21, y: 61, m: 'ss3_turtle', max: 1, label: '三個腳印', rad: 4, tr: [23, 59] }
];
GN[O.GN_SS3_STONE] = { item: 'ss3_stone', kind: 'ore' };
GN[O.GN_SS3_BONE] = { item: 'bone_dust', kind: 'herb' };
const SS3_LAYOUT = { 換骨工坊: [], 三身國碼頭: [], 三身城: [], 外村: [], 工坊廢料場: [[O.GN_SS3_BONE, 3]], 海外荒灘: [[O.GN_SS3_STONE, 3]], 三身島: [[O.GN_SS3_STONE, 2]] };

/* ---------- 屋子（白石牆；換骨工坊裡兩道隔牆、兩道有規矩的門） ---------- */
const SS3_BLD = [
  { id: 'ss3_lou', n: '換骨工坊', x: 46, y: 36, w: 21, h: 21, doors: [[56, 36, {}]], wins: [[50, 36], [62, 36], [46, 44], [66, 44]], floor: G.SS3_TILE },
  { id: 'ss3_limbb', n: '義肢鋪', x: 36, y: 21, w: 9, h: 7, doors: [[40, 27, {}]], wins: [[38, 27], [43, 27]], floor: G.SS3_TILE },
  { id: 'ss3_pawnb', n: '當鋪', x: 46, y: 21, w: 7, h: 7, doors: [[49, 27, {}]], wins: [[47, 27]], floor: G.SS3_STONE },
  { id: 'ss3_innb', n: '客棧', x: 60, y: 21, w: 7, h: 7, doors: [[63, 27, {}]], wins: [[65, 27]], floor: G.WOOD },
  { id: 'ss3_bathb', n: '浴場', x: 68, y: 21, w: 9, h: 7, doors: [[72, 27, {}]], wins: [[69, 27], [75, 27]], floor: G.SS3_TILE },
  { id: 'ss3_herbb', n: '藥局', x: 36, y: 37, w: 9, h: 7, doors: [[40, 37, {}]], wins: [[38, 37], [43, 37]], floor: G.SS3_TILE },
  { id: 'ss3_vh', n: '外村長屋', x: 90, y: 40, w: 11, h: 6, doors: [[95, 40, {}]], wins: [[92, 40], [98, 40]], floor: G.SS3_DIRT }
];
for (const b of SS3_BLD) { Object.assign(b, { map: 'sanshen', wall: O.WALL_H }); BIDX[b.id] = BLD.length; BLD.push(b); }
const SS3_GATE = { shu: [56, 42], mem: [56, 50] };   // 後間的門（熟客）、靜室的門（自己人）
const SS3_NUMS = ['三號', '五號', '七號', '九號', '十一號', '十三號'];

/* ---------- 人：本地人穿素白長衣、戴白手套；每個人有一處不對稱（ss3x） ---------- */
const SS3_NPCS = (function () {
  const p = (id, n, role, job, temper, o) => Object.assign({ id, n, role, job, temper, lvl: 4, per: 5, map: 'sanshen', lookAsIs: 1 }, o);
  const loc = (o) => Object.assign({ hair: '#3a3632', skin: 0, body: 'robe', cloth: '#eeeeea', trim: '#9cc8c0', pants: '#d8dad6' }, o);
  return [
    p('ss3_lord', '三身子', '換骨樓主', 'scholar', 'mild', { ss3x: 'eye', lvl: 9, look: loc({ head: 'topknot', hair: '#e0e0d8', build: 'tall', cloth: '#f6f6f2', trim: '#c8a878', hand: 'book' }), pos: [56, 53], bed: [64, 54], sleep: [23, 6], sched: [[6, 56, 53, 1]],
      lines: ['身子是器物。壞了修；修不了，換。', '第一條：代價說清楚。第二條：不後悔。', '我救過的人，比天工盟三家加起來都多。', '有人說我有三具身子輪流上場。你看呢？', '肱七巧做手，我做人。他不服，條文上寫著。', '第三條：換下來的，歸樓裡。', '今天哪裡不順？說出來，樓裡有條文。'],
      warm: ['你來往這麼久，沒換過一樣。我記得。', '有事找白大夫，說是我交代的。', '條文之外，我只對你說一句：保重原裝的。'] }),
    p('ss3_doc', '白大夫', '問診的大夫', 'scholar', 'quiet', { ss3x: 'arm', look: loc({ head: 'cap', hat: '#e8f0ee', build: 'thin', back: 'box' }), pos: [48, 38], bed: [65, 49], sleep: [22, 6], sched: [[7, 48, 38, 0]],
      lines: ['坐。哪裡不順？不順也沒關係，想換也行。', '動手之前，樓裡的規矩：代價要說清楚。', '問診十兩。問過了，換哪一樣都心裡有數。', '乖，手伸出來，不痛的，我輕輕看。', '肢娘說不動刀也行。行，可她修不了根。', '別怕，換過的人都說，第二天就習慣了。'],
      warm: ['你今天氣色好。原裝的就是耐用。', '乖，別逞強。痛了就來。', '你不用掛號，進來直接坐。'] }),
    p('ss3_acct', '算娘', '帳房', 'trader', 'stingy', { ss3x: 'eye', shop: 'ss3_acct', look: loc({ head: 'bun', fem: 1, hand: 'abacus', hair: '#2a2622' }), pos: [64, 38], bed: [65, 43], sleep: [22, 6], sched: [[7, 64, 38, 0]],
      lines: ['骨膠、鎮痛散，都在這裡結帳。', '外村有一件貨要送，你腳程快嗎？', '這裡的帳，一個字都不會錯。', '一節指骨三錢，一塊膝蓋八兩。照價。', '老鉤又多領了兩罐膠，我記上了。', '奇肱那個肱老秤，差半釐也找我吵。'],
      warm: ['你的帳乾淨。我喜歡乾淨的帳。', '這張單我替你抹了零。只這一次。', '跑腿的錢我先結給你，不壓帳。'] }),
    p('ss3_smith', '老鉤', '工坊匠首', 'smith', 'frank', { ss3x: 'arm', look: loc({ head: 'band', hat: '#8e96a0', body: 'apron', cloth: '#d8dcd8', hand: 'hammer', build: 'stout' }), pos: [56, 46], bed: [47, 49], sleep: [22, 5], sched: [[6, 56, 46, 1]],
      lines: ['料不夠。骨、筋、甲，什麼都缺。', '別掀布。', '料的來路？我只管料好不好。', '三足龜的甲熬膠，龜肉燉湯。不浪費。', '算娘扣我的膠，我拿什麼接？', '奇肱的發條硬，接關節剛好。'],
      warm: ['你帶的料，好。下回還要。', '坐。這裡沒人敢坐。你可以。', '布底下是一隻手。不是誰的，新做的。'] }),
    p('ss3_check', '數伯', '碼頭驗身官', 'guard', 'alert', { ss3x: 'brace', look: loc({ head: 'futou', hair: '#222', hand: 'book' }), pos: [61, 17], bed: [61, 25], sleep: [22, 6], sched: [[6, 61, 17, 0], [20, 61, 24, 1]],
      lines: ['上岸的，登記一下：帶了幾條命？', '規矩是規矩。笑一笑也是規矩。', '巨像比城老。沒人記得誰立的。', '一條命，記一筆；兩條命，記兩筆。', '韓不留每回都不答。我替他記一條。', '出島的也要登記。少一條，我得知道。'],
      warm: ['你還是一條。很好，原裝的。', '你上岸，我不翻你的包了。', '今天的簿子乾淨。謝謝你沒添麻煩。'] }),
    p('ss3_limb', '肢娘', '義肢鋪老闆', 'trader', 'mild', { ss3x: 'arm', shop: 'ss3_limb', look: loc({ head: 'pony', fem: 1, hand: 'basket', hair: '#4a3a30' }), pos: [40, 24], bed: [43, 22], sleep: [22, 6], sched: [[7, 40, 24, 1]],
      lines: ['不想動刀的，來我這裡。戴上就好，拿下也還是你。', '腿架只賣熟客。走路的事，先看過你怎麼走。', '白大夫說我修不了根。我又不修根。', '扣帶鬆一格，走路省一分力。', '戴上去哪裡不順，拿回來我調。'],
      warm: ['你走路正，不用我的東西。', '扣帶我給你換了新皮，不收錢。'] }),
    p('ss3_pawn', '收朝奉', '當鋪朝奉', 'trader', 'stingy', { ss3x: 'eye', shop: 'ss3_pawn', look: loc({ head: 'turban', hat: '#c8ccc8', hand: 'fan', build: 'stout' }), pos: [49, 24], bed: [51, 22], sleep: [22, 6], sched: [[7, 49, 24, 1]],
      lines: ['什麼都收。什麼都。', '有人拿手來當過。我收了。', '價錢是低了點，可這島上只有我收。', '舊發條、舊軸、舊漆，都收。', '算娘說我壓價。我是給價。'],
      warm: ['你當的東西，我替你多留十天。', '櫃底有一條老發條，奇肱的。不賣生人。'] }),
    p('ss3_inn', '白嫂', '客棧掌櫃', 'trader', 'mild', { ss3x: 'brace', lodge: SS3C.lodge, shop: 'ss3_inn', look: loc({ head: 'kerchief', hat: '#e8eae6', fem: 1, hand: 'ladle', hair: '#3a3028' }), pos: [63, 24], bed: [65, 22], sleep: [23, 6], sched: [[6, 63, 24, 1]],
      lines: [`住一晚 ${SS3C.lodge} 兩。夜裡別往灘上走。`, '白粥是淡了點。習慣就好。', '這裡很安靜，你會睡得很好。', '昨夜睡得好嗎？枕頭是新換的。', '蟹醬是我自己醃的，配粥最好。', '阿湯是我妹妹。她換了一隻眼，我沒換。'],
      warm: ['你的房間我留著，窗朝海。', '灶借你。別燒焦了鍋，鍋是原裝的。', '今晚的粥我多放了一撮鹽。別說出去。'] }),
    p('ss3_bath', '阿湯', '浴場的', 'drifter', 'quiet', { ss3x: 'eye', look: loc({ head: 'twin', fem: 1, hand: 'broom', hair: '#2a2420' }), pos: [74, 24], bed: [75, 22], sleep: [22, 6], sched: [[6, 74, 24, 1]],
      lines: [`泡一回藥浴，${SS3C.soak} 兩。換過的地方泡了就不痠。`, '水是青的，別怕。', '今天水溫剛好，比人熱兩分。', '姐姐說我那隻眼換得不好。我看得很清楚。', '苦浴草的芽，掐尖可以吃，很苦。'],
      warm: ['你泡過三回了，水溫我替你調。', '我這隻換的眼，看你看得比較亮。'] }),
    p('ss3_herb', '苦叔', '藥局掌櫃', 'trader', 'quiet', { ss3x: 'brace', shop: 'ss3_herb', look: loc({ head: 'bald', build: 'stoop', hand: 'bowl' }), pos: [40, 40], bed: [43, 42], sleep: [21, 6], sched: [[7, 40, 40, 1]],
      lines: ['藥浴包、鎮痛散。別的不賣。', '痛是好事。痛表示還是你的。', '苦的東西，留得住人。', '龜苓膏苦，可吃了腦子清楚。', '白大夫開鎮痛散，我開痛。'],
      warm: ['你今天哪裡痛？說得出來，就好。', '給你一包。苦，別吐。'] }),
    p('ss3_boat', '韓不留', '船老大', 'trader', 'frank', { ferry: 'ss', look: { head: 'douli', hair: '#3a3028', skin: 3, body: 'vest', cloth: '#3a4a52', pants: '#2e2a2c', hand: 'rod' }, pos: [58, 4], bed: [61, 22], sleep: [21, 5], sched: [[5, 58, 4, 0]],
      lines: ['回奇肱碼頭，十個時辰，四十兩。', '我不上岸過夜。這島太乾淨了。', '數伯問我帶了幾條命，我不答。', '這片海平，風一起就不平。'],
      warm: ['你要走，我晚一個時辰開船等你。', '在海上別睡，跟我說話，時辰過得快。'] }),
    p('ss3_old', '老鍾', '外村的老人', 'drifter', 'quiet', { ss3x: 'arm', look: loc({ head: 'wild', hair: '#c8c8c0', cloth: '#d0d0c8', trim: '#a8a8a0', hand: 'cane', build: 'thin', skin: 1 }), pos: [94, 35], bed: [91, 44], sleep: [20, 7], sched: [[7, 94, 35, 1], [12, 93, 38, 0], [17, 94, 35, 1]],
      lines: ['換了七回。哪一樣是我自己的，記不清了。', '外村的人不太出門。出門做什麼呢？', '我年輕時候……年輕時候怎麼了？', '這條腿是第三回換的。還是第四回？', '啞姑天天來看我。她不說話，我也不說。', '我想……不換了。換到第八回，就不是我了。'],
      warm: ['你又來了。我記得你。今天記得。', '我以前會吹一支曲子，手指忘了。', '哪天我不認得你，你別怪這副身子。'] }),
    p('ss3_mute', '啞姑', '外村的女人', 'drifter', 'mild', { ss3x: 'brace', look: loc({ head: 'braid', fem: 1, body: 'dress', cloth: '#d0d0c8', hand: 'hoe', hair: '#3a3632', skin: 1 }), pos: [98, 37], bed: [99, 44], sleep: [21, 6], sched: [[6, 98, 37, 1], [18, 96, 42, 0]],
      lines: ['（她看著你，點點頭。）', '（她指了指南邊的灘，又搖搖頭。）', '（她把老鍾的衣領翻好，拍了兩下。）', '（她蹲下，在沙上畫了一個圈，又抹掉。）', '（她把手按在自己胸口，閉了一下眼。）', '（她從籃子裡掏出一顆灘蛤，放在你手心。）'],
      warm: ['（她看見你，把手裡的鋤頭放下了。）', '（她伸出兩根指頭，勾了勾你的袖口。）', '（她笑了一下，很快，又收回去。）'] })
  ];
})();
for (const d of SS3_NPCS) { DEF[d.id] = d; AFF_GIFT[d.id] = GIFT_JOB[d.job] || GIFT_JOB.drifter; }
LW_REG.sanshen = { c: ['#eeeeea', '#d8dcd8', '#f6f6f2', '#d0d0c8'], p: ['#d8dad6', '#c8ccc8'], y: ['#e8eae6', '#9cc8c0'], h: ['cap'], b: ['robe'] };

const SS3_SHOPS = {
  ss3_acct: { n: '帳房', buys: [], stock: [['ss3_numb', 6, 12], ['ss3_glue', 6, 14]] },
  ss3_limb: { n: '義肢鋪', buys: [], stock: [['ss3_brace', 2, 40], ['ss3_legbrace', 2, 60]] },
  ss3_herb: { n: '藥局', buys: [], stock: [['ss3_bath', 6, 8], ['ss3_numb', 3, 13]] },
  ss3_inn: { n: '客棧', buys: [], stock: [['ss3_congee', 10, 2], ['tea', 6, 1]] },
  ss3_pawn: { n: '當鋪', buys: 'all', buyMul: 0.6, stock: [['ss3_stone', 4, 7], ['bone_dust', 2, 9]] }
};
for (const id in SS3_SHOPS) { const s = SS3_SHOPS[id]; s.stock = s.stock.filter(r => ITEMS[r[0]]); SHOPS[id] = s; SHOP_CASH[id] = 150; }
// 腿架只賣熟客（換骨樓聲望 10）
{ const B0 = buy; buy = function (e, i, n) {
  const sh = shopOf(e), s = sh === 'ss3_limb' && S.shops[sh] && S.shops[sh][i];
  if (s && s.id === 'ss3_legbrace' && ss3Rep() < 10 && !ss3Member()) return '肢娘把腿架收回櫃裡：「腿架只賣熟客。」（換骨樓聲望 10）';
  return B0(e, i, n);
}; }
{ const L0 = fzLodge; fzLodge = function (e) {
  if (e.def !== 'ss3_inn') return L0(e);
  const c = lodgeCost(SS3C.lodge); if (P.gold < c) { log('銀兩不夠。', 'bad'); return false; }
  P.gold -= c; log(`你付了 ${c} 兩。被褥白得刺眼，一點聲音都沒有。你睡得出奇地沉。`, 'sys'); sleepUntilMorning(); return true;
}; }

/* ---------- 換骨：換一樣、丟一樣 ---------- */
const SS3_MODS = {
  iron: { n: '鐵骨手', ic: 'ss3m_iron', pay: 120, glue: 2, good: '負重 +15、出手傷害 +2', bad: '手指不靈了：扒竊、開鎖的得手率 −20%', how: '把前臂的骨換成鐵骨。' },
  leg: { n: '換腿', ic: 'ss3m_leg', pay: 100, glue: 1, good: '走路快兩成', bad: '怕冷加倍：在外頭變冷的速度兩倍', how: '小腿換成骨與鐵的腿。' },
  eye: { n: '夜眼', ic: 'ss3m_eye', pay: 90, glue: 1, good: '夜裡在外頭看得遠（照明 +3）', bad: '白天晴天在外頭，強光刺眼：命中 −10%', how: '換一隻看得見暗處的眼。' },
  hide: { n: '厚皮', ic: 'ss3m_hide', pay: 110, glue: 2, good: '護甲 +3', bad: '吃東西只回一半的飽食', how: '背上、胸口換成一層厚皮。' }
};
const ss3Price = (id) => Math.round(SS3_MODS[id].pay * (ss3Member() ? SS3C.mem : 1));
const ss3UndoPrice = (id) => ss3Price(id) * SS3C.undo;
// 好處（接在現成的數值函式上）
{ const AS0 = affixSum; affixSum = function (k) {
  let v = AS0(k); if (!S || !S.ss3) return v;
  if (k === 'cap' && ss3Has('iron')) v += 15;
  if (k === 'dmg' && ss3Has('iron')) v += 2;
  if (k === 'armor' && ss3Has('hide')) v += 3;
  if (k === 'hp' && S.ss3.scars) v -= S.ss3.scars * SS3C.scar;   // 疤：換回來一次，生命上限少 4
  return v;
}; }
{ const L0 = loadMult; loadMult = function (t) { return L0(t) * (ss3Has('leg') ? 1.2 : 1) * (P && P.eq && P.eq.boots === 'ss3_legbrace' ? 1.05 : 1); }; }
{ const LV0 = lightVal; lightVal = function () { const v = LV0(); return ss3Has('eye') && outdoors() && nightAlpha() > 0.3 ? v + 3 : v; }; }
// 代價
{ const SP0 = stealP; stealP = function (sl) { const p = SP0(sl); return ss3Has('iron') ? Math.max(0.02, p - 0.2) : p; }; }
{ const C0 = coldRate; coldRate = function () { const r = C0(); return r > 0 && ss3Has('leg') ? r * 2 : r; }; }
const ss3Glare = () => ss3Has('eye') && outdoors() && nightAlpha() < 0.05 && wxNow() === 'clear';
{ const H0 = hitChance; hitChance = function () { const h = H0(); return ss3Glare() ? clamp(h - 0.1, 0.3, 0.98) : h; }; }
{ const SF0 = sickFx; sickFx = function () { const f = SF0(); if (ss3Has('hide')) f.eat = Math.min(f.eat, 0.5); return f; }; }
// 角色面板：病況底下多一列「換過的」
{ const SC0 = sickCharHTML; sickCharHTML = function () {
  const h = SC0(); if (!S || !S.ss3 || (!ss3ModN() && !S.ss3.scars)) return h;
  const chips = Object.keys(SS3_MODS).filter(ss3Has).map(id => { const M = SS3_MODS[id]; return `<span class="schip"${chTip(`<b>${M.n}</b>\n好處：${M.good}\n代價：${M.bad}`)}><img src="${icoURL(M.ic)}" alt=""><em>${M.n}</em></span>`; });
  if (S.ss3.scars) chips.push(`<span class="schip"${chTip(`<b>疤</b>\n換回來留下的疤，${S.ss3.scars} 道：生命上限 −${S.ss3.scars * SS3C.scar}`)}><img src="${icoURL('ss3m_hide')}" alt=""><em>疤 ×${S.ss3.scars}</em></span>`);
  return h + `<div class="sec">換過的</div><div class="schips">${chips.join('')}</div>`;
}; }
// 外地的醫者、萬神教、射日宗的人：換過兩樣以上，見了你會多看一眼
const SS3_SEE = /懸壺|萬神|義莊|射日|大夫|郎中|廟祝|藥師/;
{ const G0 = greetLine; greetLine = function (e) {
  const s = G0(e), d = e && DEF[e.def];
  return d && d.map !== 'sanshen' && ss3ModN() >= 2 && SS3_SEE.test((d.n || '') + (d.role || '')) ? s + '（他的目光落在你換過的地方，停了一下，往後退了半步。）' : s;
}; }
function ss3Ask() {
  const s = ss3S(); if (s.asked) return '「問過了。代價都寫在單子上。」';
  if (P.gold < SS3C.ask) return '「問診十兩。」';
  P.gold -= SS3C.ask; s.asked = 1; passTime(20, {});
  log(`你付了 ${SS3C.ask} 兩。白大夫按了按你的手腕、腿、眼皮，在單子上一樣一樣寫下：換了會怎樣、會丟掉什麼。`, 'sys'); UI.refresh();
  return '「都寫上了。換不換，你自己看。」';
}
const ss3DoWhy = (id) => { const s = ss3S(); return s.mods[id] ? '已經換過了' : P.gold < ss3Price(id) ? '銀兩不夠' : countItem('ss3_glue') < SS3_MODS[id].glue ? `要骨膠 ${SS3_MODS[id].glue}` : ''; };
function ss3Do(id) {
  const w = ss3DoWhy(id); if (w) { log(w + '。', 'bad'); return false; }
  const M = SS3_MODS[id]; closePanel();
  actRing(240, '換骨', () => {
    if (ss3DoWhy(id) || !passTime(240, { fat: 12 })) return;
    const s = ss3S(); P.gold -= ss3Price(id); takeItems('ss3_glue', M.glue); s.mods[id] = 1;
    log(`你在白布簾後面躺了 2 小時。醒來的時候，${M.how}一點都不痛。白大夫說：「好了。」`, 'good');
    log(`換了「${M.n}」：${M.good}。代價：${M.bad}。`, 'sys');
    facRep('huangu', 3, '換了' + M.n); facRep('tiangong', -2, '換了骨（射日宗看不起）'); facRep('wanshen', -2, '換了骨（萬神教說你丟了人味）');
    ferryCodex('c_ss3_bone'); UI.refresh();
  });
  return true;
}
function ss3Undo(id) {
  const M = SS3_MODS[id], c = ss3UndoPrice(id);
  if (!ss3Has(id)) return false;
  if (P.gold < c) { log('銀兩不夠。', 'bad'); return false; }
  closePanel();
  actRing(240, '換回來', () => {
    if (!ss3Has(id) || P.gold < c || !passTime(240, { fat: 16 })) return;
    const s = ss3S(); P.gold -= c; s.mods[id] = 0; s.scars++; P.hp = Math.min(P.hp, maxHp());
    log(`「${M.n}」換回來了。接口那裡留下一道白白的疤，再也平不了（生命上限 −${SS3C.scar}）。`, 'bad'); UI.refresh();
  });
  return true;
}
function ss3BonePanel() {
  openPanel({ sel: null, render() {
    const s = ss3S(), img = (ic) => `<img src="${icoURL(ic)}" alt="" style="width:32px;vertical-align:middle;image-rendering:pixelated">`;
    if (this.sel) {   // 動手前：代價一定再說一次
      const M = SS3_MODS[this.sel], w = ss3DoWhy(this.sel);
      return { title: '換骨・動手之前', body: `<p class="say">${hl('白大夫：「樓裡的規矩，動手之前要說清楚。」')}</p>`
        + `<p>${img(M.ic)} <b>${M.n}</b>・${ss3Price(this.sel)} 兩・骨膠 ${M.glue}・4 小時</p><p>好處：${M.good}</p><p style="color:var(--danger)">代價：${M.bad}</p>`
        + `<p class="note">換了就是你的。要換回來：${ss3UndoPrice(this.sel)} 兩，而且會留疤（生命上限 −${SS3C.scar}）。</p>`
        + `<div class="row"><button class="opt" type="button" data-act="go"${w ? ' disabled' : ''}>動手${w ? '・' + w : ''}</button> <button class="opt" type="button" data-act="back">再想想</button></div>` };
    }
    const rows = Object.keys(SS3_MODS).map(id => { const M = SS3_MODS[id], on = !!s.mods[id];
      return `<div class="row" style="align-items:center;gap:8px;margin:4px 0">${img(M.ic)}<div style="flex:1"><b>${M.n}</b>${on ? '（已換）' : ''}<br>好處：${M.good}<br>代價：${s.asked || on ? `<span style="color:var(--danger)">${M.bad}</span>` : '<em>沒問診，大夫沒說</em>'}</div>`
        + (on ? `<button class="opt" type="button" data-act="undo" data-arg="${id}"${P.gold < ss3UndoPrice(id) ? ' disabled' : ''}>換回來・${ss3UndoPrice(id)} 兩・留疤</button>`
          : `<button class="opt" type="button" data-act="pick" data-arg="${id}">換・${ss3Price(id)} 兩・骨膠 ${M.glue}</button>`) + '</div>'; }).join('');
    return { title: '換骨', cls: 'wide', body: `<p class="say">${hl('白大夫：「換一樣，就丟一樣。哪一樣都是。」')}</p>`
      + (s.asked ? '' : `<div class="row"><button class="opt" type="button" data-act="ask"${P.gold < SS3C.ask ? ' disabled' : ''}>先問診・${SS3C.ask} 兩（單子上寫出每一樣的代價）</button></div>`)
      + `<div class="list">${rows}</div><p class="note">每一樣都有代價。沒問診，代價在動手前也會說一次。${ss3Member() ? '自己人八折。' : '找樓主掛名的自己人八折。'}骨膠在帳房買。</p>` };
  }, on: {
    ask() { ss3Ask(); }, pick(id) { this.sel = id; }, back() { this.sel = null; },
    go() { const id = this.sel; this.sel = null; ss3Do(id); }, undo(id) { ss3Undo(id); }
  } });
}

/* ---------- 換骨樓：聲望卡、門的規矩、掛名、傳授 ---------- */
facOpen('huangu', {
  perks: [[10, 'ss3_glue', '熟客', '工坊後間的門為你開：找匠首「找料」；義肢鋪肯賣腿架。'],
    [20, 'ss3_tag', '掛名・自己人', '找樓主掛名，拿一塊換骨樓牌：靜室的門為你開、換骨八折。天工盟、萬神教聲望各 −3。'],
    [30, 'ss3_glue', '樓主傳授「接骨」', '自己人才教：背包裡的骨膠可以「接骨」，生命 +30。']],
  how: [['ss3m_iron', '換一樣 +3'], ['ss3_parcel', '送貨 +2'], ['ss3_ic_stray', '找回失敗品 +3'], ['ss3_glue', '找料 +2']],
  col: '#d8dcd8', emblem: SS3_EMBLEM
});
const ss3DoorOk = (kind) => kind === 'shu' ? ss3Rep() >= 10 || ss3Member() : ss3Member();
const SS3_DOOR_SAY = { shu: '後間的門\n門上一塊白牌：「熟客請進。」\n\n（換骨樓聲望 10 才進得去：在醫館換一樣、替帳房送貨、替大夫找回失敗品都算。）', mem: '靜室的門\n門上沒有字，只有一個刻出來的凹槽，形狀像一塊木牌。\n\n（自己人才進得去：換骨樓聲望 20，找樓主掛名。樓主早上在靜室，晚上也在。）' };
{ const LF0 = lockFor; lockFor = function (k) {
  const d = DOORS[k]; if (d && d.ss3 && !ss3DoorOk(d.ss3) && P.y < ((k / MW) | 0)) return 9;
  return LF0(k);
}; }
{ const LP0 = UI.lockPrompt; UI.lockPrompt = function (kind, k, L) {
  const d = kind === 'door' && DOORS[k]; if (d && d.ss3) return UI.info(d.ss3 === 'shu' ? '後間的門' : '靜室的門', SS3_DOOR_SAY[d.ss3]);
  return LP0(kind, k, L);
}; }
const ss3JoinWhy = () => ss3Member() ? '你已經是自己人了' : ss3Rep() < 20 ? '換骨樓聲望要 20' : '';
function ss3Join() {
  const w = ss3JoinWhy(); if (w) return `「${w}。」`;
  const s = ss3S(); s.member = 1; addItem('ss3_tag', 1);
  log('樓主在一塊白木牌上刻了一個編號，交到你手上：「從今天起，你的名字寫在樓裡。」', 'good');
  facRep('huangu', 1, '掛了名'); facRep('tiangong', -3, '掛名換骨樓'); facRep('wanshen', -3, '掛名換骨樓'); UI.refresh();
  return '「靜室的門認這塊牌。換骨，八折。」';
}
const ss3LearnWhy = () => ss3S().learn ? '能教的都教了' : !ss3Member() ? '先掛名' : ss3Rep() < 30 ? '換骨樓聲望要 30' : '';
function ss3Learn() {
  const w = ss3LearnWhy(); if (w) return `「${w}。」`;
  actRing(120, '學接骨', () => {
    if (!passTime(120, { fat: 6 })) return;
    ss3S().learn = 1; addItem('ss3_glue', 2);
    log('樓主拿一根斷了的雞骨，抹上骨膠，對齊，握了一會兒。鬆手的時候，骨頭接上了。「人的也一樣。」他把兩罐骨膠推給你。', 'good');
    log('學會了「接骨」：背包裡的骨膠可以「接骨」，生命 +30。', 'sys'); UI.refresh();
  });
  return '「看清楚。骨頭比人老實。」';
}
{ const LU0 = lightUse; lightUse = function (id) {
  if (id === 'ss3_glue' && S.ss3 && S.ss3.learn) { takeItems('ss3_glue', 1); P.hp = Math.min(maxHp(), P.hp + 30); log('你把骨膠抹在傷處，對齊、按住。痛一下就過去了。生命 +30。', 'good'); passTime(10, { w: actW('item') }); UI.refresh(); return true; }
  return LU0(id);
}; }
{ const LL0 = lightLabel; lightLabel = function (id) { if (id === 'ss3_glue' && S && S.ss3 && S.ss3.learn) return '接骨'; return LL0(id); }; }

/* ---------- 差事：找料（匠首）、送貨（帳房）、找回失敗品（大夫） ---------- */
const SS3_WANT = [['sinew', 2], ['bone_dust', 2], ['ss3_shell', 1], ['hide', 3]];   // 骨、筋、甲、皮：天天換
const ss3Want = () => SS3_WANT[day() % SS3_WANT.length];
const ss3MatWhy = () => { const s = ss3S(), [id, n] = ss3Want(); return s.matDay === day() ? '今天的料收過了' : countItem(id) < n ? `今天要${ITEMS[id].n} ${n}` : ''; };
function ss3Mat() {
  const w = ss3MatWhy(); if (w) return `「${w}。」`;
  const s = ss3S(), [id, n] = ss3Want(); takeItems(id, n); s.matDay = day(); P.gold += SS3C.matPay;
  log(`老鉤把${ITEMS[id].n}翻過來看了看，丟進一個白瓷盆。他數了 ${SS3C.matPay} 兩給你。`, 'good'); facRep('huangu', 2, '替工坊找料'); UI.refresh();
  return '「好料。明天要的不一樣，再來問。」';
}
const ss3SendWhy = () => { const s = ss3S(); return countItem('ss3_parcel') ? '布包還在你身上，先送到' : s.sendDay === day() ? '今天的貨送過了' : ''; };
function ss3Send() {
  const w = ss3SendWhy(); if (w) return `「${w}。」`;
  ss3S().send = day(); addItem('ss3_parcel', 1); UI.refresh();
  return '「送到外村的老鍾手上。錢他會給你。路上別打開。」';
}
function ss3Give() {
  if (!countItem('ss3_parcel')) return '「……」（他看了看你空空的手。）';
  const s = ss3S(); takeItems('ss3_parcel', 1); s.sendDay = day(); P.gold += SS3C.sendPay;
  log(`老鍾接過布包，沒有打開，抱在懷裡。他從枕頭底下摸出 ${SS3C.sendPay} 兩給你。`, 'good'); facRep('huangu', 2, '替帳房送貨'); UI.refresh();
  return '「第八回了。這一回的，比上一回的好用。」';
}
const ss3StrayWhy = () => { const s = ss3S(); return s.stray ? (s.stray.led ? '' : '它還在灘上') : s.strayDay === day() ? '今天找回來過了' : ''; };
function ss3Hunt() {
  const s = ss3S();
  if (s.stray && s.stray.led) {
    s.stray = null; s.strayDay = day(); P.gold += SS3C.strayPay;
    log(`白大夫掀開布看了一眼，又蓋上。後間的門開了一下又關上。他給了你 ${SS3C.strayPay} 兩。`, 'good'); facRep('huangu', 3, '找回失敗品'); ss3StrayShow(); UI.refresh();
    return '「謝謝。它會好好的。」';
  }
  const w = ss3StrayWhy(); if (w) return `「${w}。」`;
  const at = SS3_STRAY_AT[day() % SS3_STRAY_AT.length]; s.stray = { d: day(), at, led: 0 }; ss3StrayShow(); UI.refresh();
  return `「後間有一個……跑出去了。往南邊的灘上去了。夜裡灘上還有別的，小心。找到了，蓋上布帶回來。」`;
}
function ss3StrayFind() {
  const s = ss3S(); if (!s.stray || s.stray.led) return;
  openPanel({ render() { return { title: '縮在灘上的東西', body: `<p class="say">${hl('白布底下的東西動了一下。它沒有逃，也沒有撲上來。布角露出一隻手——一隻，然後是另一隻。')}</p>`
    + '<div class="row"><button class="opt" type="button" data-act="lead">蓋好布，帶回工坊（換骨樓 +3）</button> <button class="opt" type="button" data-act="free">掀開布，讓它走（換骨樓 −3）</button></div>' }; },
  on: {
    lead() { s.stray.led = 1; ss3StrayShow(); closePanel(); log('你把布蓋好，牽著布角。它一步一步跟在你後頭，很輕。回去找白大夫。', 'sys'); UI.refresh(); },
    free() { s.stray = null; s.strayDay = day(); s.thank = 1; s.freed++; ss3StrayShow(); closePanel(); facRep('huangu', -3, '放走了失敗品');
      log('你把布掀開。它看了你很久，然後一瘸一拐地往東走了——往外村的方向。', 'sys'); UI.refresh(); }
  } });
}
function ss3StrayShow() {
  if (CUR_MAP !== 'sanshen' || !S) return;
  for (let k = 0; k < MW * MH; k++) if (OB[k] === O.SS3_STRAY) OB[k] = 0;
  const s = S.ss3; if (!s || !s.stray || s.stray.led) return;
  const k = K(s.stray.at[0], s.stray.at[1]); OB[k] = O.SS3_STRAY;
}
function ss3Thank() {
  const s = ss3S(); if (!s.thank) return '（她點點頭。）';
  s.thank = 0; addItem('ss3_shell', 1); addKarma(3);
  log('啞姑把一片三足龜甲塞進你手裡，指了指東邊的長屋。那裡多了一個人影，坐在門口曬太陽。', 'good'); UI.refresh();
  return '（她笑了。你第一次看見這島上有人笑。）';
}
function ss3Soak() {
  if (P.gold < SS3C.soak) return '「八兩。」';
  P.gold -= SS3C.soak; passTime(60, {}); P.fat = Math.max(0, P.fat - 40); P.cold = 0;
  log(`你付了 ${SS3C.soak} 兩，泡進青綠的藥水裡。水溫溫的，1 小時後出來，筋骨都鬆了。（疲累 −40、寒意歸零）`, 'good'); UI.refresh();
  return '「換過的地方，泡了就不痠。」';
}
function ss3Reg() {
  const s = ss3S();
  if (s.reg) return '「登記過了。一條命，好好帶回去。」';
  s.reg = 1; ferryCodex('c_ss3_city'); UI.refresh();
  return '「帶了幾條命？……一條？」他在冊子上畫了一道：「那就好好帶回去。」';
}

/* ---------- 頭上按鈕 ---------- */
Object.assign(HB, { ss3_bone: ['ss3_ic_bone', '換骨'], ss3_ask: ['ss3_ic_ask', '問診'], ss3_hunt: ['ss3_ic_stray', '失敗品'], ss3_send: ['ss3_ic_parcel', '送貨'], ss3_give: ['ss3_ic_parcel', '交貨'],
  ss3_mat: ['ss3_ic_glue', '找料'], ss3_join: ['ss3_ic_tag', '掛名'], ss3_learn: ['ss3_ic_glue', '學接骨'], ss3_thank: ['ss3_ic_stray', '謝禮'], ss3_soak: ['ss3_ic_ask', '藥浴'], ss3_reg: ['ss3_ic_reg', '登記'] });
function ss3Opts(e, d, add) {
  const s = ss3S();
  if (d.id === 'ss3_doc') { add('ss3_bone', '換骨', ss3ModN() ? `換過 ${ss3ModN()} 樣` : '換一樣，丟一樣'); add('ss3_ask', '問診', s.asked ? '問過了' : `${SS3C.ask} 兩・看得到代價`, !!s.asked);
    const w = ss3StrayWhy(); add('ss3_hunt', s.stray && s.stray.led ? '交回失敗品' : '找回失敗品', s.stray && s.stray.led ? `${SS3C.strayPay} 兩` : w || '南邊的灘上', !(s.stray && s.stray.led) && !!w); }
  if (d.id === 'ss3_acct') { const w = ss3SendWhy(); add('ss3_send', '送貨', w || '到外村・老鍾', !!w); }
  if (d.id === 'ss3_smith') { const w = ss3MatWhy(), [id, n] = ss3Want(); add('ss3_mat', '找料', w || `${ITEMS[id].n} ×${n}・${SS3C.matPay} 兩`, !!w); }
  if (d.id === 'ss3_lord') { const w = ss3JoinWhy(); add('ss3_join', '掛名', w || '入換骨樓', !!w); if (ss3Member()) { const w2 = ss3LearnWhy(); add('ss3_learn', '學「接骨」', w2 || '2 小時', !!w2); } }
  if (d.id === 'ss3_old') add('ss3_give', '交貨', countItem('ss3_parcel') ? `${SS3C.sendPay} 兩` : '沒帶', !countItem('ss3_parcel'));
  if (d.id === 'ss3_mute' && s.thank) add('ss3_thank', '她在等你', '');
  if (d.id === 'ss3_bath') add('ss3_soak', '泡藥浴', `${SS3C.soak} 兩・1 小時`, P.gold < SS3C.soak);
  if (d.id === 'ss3_check') add('ss3_reg', '登記', s.reg ? '登記過了' : '帶了幾條命？', !!s.reg);
}
{ const to0 = talkOpts; talkOpts = function (e, sub, atk) {
  const o = to0(e, sub, atk), d = e.k === 'npc' && DEF[e.def]; if (sub || !d || e.st === 's' || d.map !== 'sanshen') return o;
  const at = (() => { const i = o.findIndex(x => x.act === 'gift' || x.act === 'crime'); return i < 0 ? o.length : i; })(), add = [];
  ss3Opts(e, d, (act, label, extra, dis) => add.push({ act, label, extra, dis: !!dis }));
  o.splice(at, 0, ...add); return o;
}; }
{ const ip0 = interactPanel; interactPanel = function (e, line) {
  ip0(e, line); const d = DEF[e.def]; if (!HEAD || HEAD.e !== e || !HEAD.on || !d || d.map !== 'sanshen') return;
  Object.assign(HEAD.on, {
    ss3_bone() { headClose(); ss3BonePanel(); }, ss3_ask() { this.line = ss3Ask(); }, ss3_hunt() { this.line = ss3Hunt(); },
    ss3_send() { this.line = ss3Send(); }, ss3_give() { this.line = ss3Give(); }, ss3_mat() { this.line = ss3Mat(); },
    ss3_join() { this.line = ss3Join(); }, ss3_learn() { this.line = ss3Learn(); }, ss3_thank() { this.line = ss3Thank(); },
    ss3_soak() { this.line = ss3Soak(); }, ss3_reg() { this.line = ss3Reg(); }
  });
}; }

/* ---------- 物件的用法 ---------- */
const ss3Hint = (act, st, off) => ({ how: '撞上去', act, t: '', st: st || '', off: !!off });
const ss3Talk = (who, t) => (x, y) => { const e = S.ents.find(q => q.def === who && !q.dead && q.st !== 's' && mdist(q, { x, y }) <= 4); if (e) UI.interact(e); else UI.info(ODEF[OB[K(x, y)]].n, t); };
Object.assign(ODEF[O.SS3_FERRY], { use() { ferryUse('ss'); }, hint() { return ferryHint('ss'); } });
Object.assign(ODEF[O.SS3_COLOSSUS], { use() { ferryCodex('c_ss3_colossus'); UI.info('三身巨像', '一個頭，三副身子，六隻手。石頭是暖的顏色，風把三張背磨得一樣圓。\n頭低著，眼睛閉著。底座上的字早就磨平了。\n這是整座島上唯一看得出年紀的東西。'); }, hint() { return ss3Hint('看巨像'); } });
Object.assign(ODEF[O.SS3_CHECK], { use(x, y) { ss3Talk('ss3_check', '台上一本冊子，每一頁都畫滿了一道一道的杠。')(x, y); }, hint() { return ss3Hint('登記'); } });
Object.assign(ODEF[O.SS3_NUM], { use(x, y) { UI.info('門牌', `「${SS3_NUMS[OVAR[K(x, y)] || 0]}」\n${['義肢鋪。', '藥局。', '當鋪。', '客棧。', '浴場。', '門窗都封死了。沒有人說裡面是什麼。'][OVAR[K(x, y)] || 0]}`); }, hint() { return ss3Hint('看門牌'); } });
Object.assign(ODEF[O.SS3_TANK], { use() { UI.info('玻璃缸', '青綠的藥水裡泡著一團東西，看不清是什麼。它好像動了一下，又好像沒有。\n缸上貼著一張紙條，只有一個編號。'); }, hint() { return ss3Hint('看缸'); } });
Object.assign(ODEF[O.SS3_TABLE], { use() { UI.info('蓋著布的台子', ODEF[O.SS3_TABLE].t); }, hint() { return ss3Hint('看台子'); } });
Object.assign(ODEF[O.SS3_STRAY], { use() { ss3StrayFind(); }, hint() { return ss3Hint('看看'); } });
Object.assign(ODEF[O.SS3_FLAG], { use() { UI.info('換骨樓旗', '白旗上繡著一節骨、一枚螺絲。\n醫館的牌子掛在門口，旗插在門兩邊。'); }, hint() { return ss3Hint('看旗'); } });
Object.assign(ODEF[O.SS3_WRECK], { use(x, y) { UI.info('沖上岸的東西', ['半截船板，上頭刻著奇肱的齒輪記號。', '一口泡爛的木箱，空的。箱底有一個白瓷盆的印子。', '一捆白布，纏著海草。布上有一個編號。', '一隻木頭做的手，手指是用細鐵絲串的。'][OVAR[K(x, y)] || 0]); }, hint() { return ss3Hint('看看'); } });
Object.assign(ODEF[O.SS3_STALL], { use(x, y) { ss3Talk(['ss3_limb', 'ss3_herb', 'ss3_pawn'][OVAR[K(x, y)] || 0], '老闆不在。')(x, y); }, hint() { return ss3Hint('找老闆'); } });
Object.assign(ODEF[O.SS3_DESK], { use(x, y) { const v = OVAR[K(x, y)] || 0; if (v === 2) return UI.info('矮几', '一杯清水，放了很久，一點灰都沒有。'); ss3Talk(v ? 'ss3_acct' : 'ss3_doc', v ? '帳冊攤著，一個字都沒錯。' : '脈枕擺得端端正正。大夫不在。')(x, y); }, hint() { return ss3Hint('找人'); } });
Object.assign(ODEF[O.SS3_POOL], { use(x, y) { ss3Talk('ss3_bath', '青綠的藥水冒著熱氣。管池子的人不在。')(x, y); }, hint() { return ss3Hint('找阿湯'); } });

/* ---------- 每步：店、失敗品、第一次來 ---------- */
function sanshenTick(o) {
  if (!S || S.over) return;
  const s = ss3S();
  for (const id in SS3_SHOPS) if (!S.shops[id]) { S.shops[id] = SS3_SHOPS[id].stock.map(([i, n]) => ({ id: i, n })); shopCash(id); }
  if (CUR_MAP === 'sanshen' && s.stray && !s.stray.led && OB[K(s.stray.at[0], s.stray.at[1])] !== O.SS3_STRAY) ss3StrayShow();
  if (P._away || (o && o.sleep)) return;
  if (!s.seen) { s.seen = 1; log('驗身台後面的人抬起頭：「上岸的，過來登記一下。」', 'sys'); }
}
KILL_HOOKS.push((e) => { if (e.mon === 'ss3_turtle') ferryCodex('c_ss3_turtle'); if (e.mon === 'ss3_arms' || e.mon === 'ss3_limp') ferryCodex('c_ss3_fail'); });
SHL_LORE.CODEX.c_ss3_city = { cat: '地理', title: '三身國', text: '海外南邊的島國。三身國，一首而三身。島上的人說，身子只是器物，壞了就換；城裡的房子沒有招牌，只有編號，街上乾淨得聽得見自己的腳步聲。' };
SHL_LORE.CODEX.c_ss3_colossus = { cat: '地理', title: '三身巨像', text: '碼頭上的石像，一個頭、三副身子。比城老，沒人記得誰立的。換骨樓的人說，那是第一個「換過」的人。' };
SHL_LORE.CODEX.c_ss3_bone = { cat: '地理', title: '換骨工坊', text: '換骨樓的總壇，掛著醫館的牌子。前面問診，後面是蓋著布的台子與一排玻璃缸。天工盟議事廳裡那把轉過去的椅子，就是他們的。' };
SHL_LORE.CODEX.c_ss3_fail = { cat: '異獸', title: '失敗品', text: '從換骨工坊後間跑出來的東西，夜裡在南灘上走。有的多了手，有的走不直。沒人說它們原來是什麼。' };
SHL_LORE.CODEX.c_ss3_turtle = { cat: '異獸', title: '三足龜', text: '中山經：「從山……其中多三足鱉，枝尾，食之無蠱疫。」三身國的人叫牠三足龜，說吃了無大疾。牠只在西南的灘上，一年見不到幾回。' };

/* ---------- 生成 ---------- */
function buildSanshen() {
  GR = new Uint16Array(MW * MH).fill(G.DEEP); OB = new Uint16Array(MW * MH); ROAD = new Uint8Array(MW * MH); ZN = new Int16Array(MW * MH).fill(-1); BIN = new Int16Array(MW * MH).fill(-1);
  const put = (x, y, o, v) => { if (!inb(x, y)) return; const k = K(x, y); OB[k] = o; if (v !== undefined) OVAR[k] = v; };
  const wide = (x, y, o, v, n) => { put(x, y, o, v); for (let i = 1; i < (n || 2); i++) put(x + i, y, O.WIDE); };
  const rect = (x0, y0, x1, y1, fn) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (inb(x, y)) fn(x, y); };
  const gset = (x, y, g) => { if (inb(x, y)) GR[K(x, y)] = g; };
  const road = (x0, y0, x1, y1, g) => rect(x0, y0, x1, y1, (x, y) => { gset(x, y, g || G.SS3_STONE); ROAD[K(x, y)] = 1; });
  const sign = (x, y, t) => { put(x, y, O.SIGN); SIGNS[K(x, y)] = t; };
  const free = (x, y) => inb(x, y) && !OB[K(x, y)];
  // 島：一個橢圓，北邊多一塊碼頭；離海兩格內是沙，南半邊整片是灘；海離岸兩格內是淺水
  const land = new Uint8Array(MW * MH);
  rect(2, 2, MW - 3, MH - 3, (x, y) => { const n = (vnoise(x / 5, y / 5, 4050) - .5) * .3, e = ((x - 56) / 52) ** 2 + ((y - 42) / 34) ** 2 + n; if (e < 1 || (x >= 46 && x <= 66 && y >= 7 && y <= 14)) land[K(x, y)] = 1; });
  const near = (x, y, r, want) => { for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) { const a = x + dx, b = y + dy; if (inb(a, b) && land[K(a, b)] === want) return true; } return false; };
  rect(0, 0, MW - 1, MH - 1, (x, y) => { const k = K(x, y); if (land[k]) GR[k] = near(x, y, 2, 0) || y >= 59 ? G.SS3_SAND : G.SS3_GRASS; else GR[k] = near(x, y, 2, 1) ? G.SHALLOW : G.DEEP; });
  // 城：一大片白石地，乾淨、空曠
  rect(32, 19, 80, 58, (x, y) => { if (land[K(x, y)]) gset(x, y, G.SS3_STONE); });
  // 碼頭：灰木棧板、伸進海裡的棧橋、海船；巨像腳下一圈暖色老石
  rect(56 - 5, 10, 56 + 5, 20, (x, y) => { if (Math.hypot(x - 56, y - 15) < 5.2) gset(x, y, G.SS3_WARM); });
  rect(47, 7, 65, 9, (x, y) => gset(x, y, G.SS3_PLANK)); road(54, 3, 58, 6, G.SS3_PLANK);
  rect(50, 0, 62, 2, (x, y) => gset(x, y, G.DEEP));
  // 大街：南北一條、東西一條；往外村、往廢料場的土路
  road(55, 21, 57, 35); road(32, 32, 80, 33); road(81, 32, 95, 33, G.SS3_DIRT); road(95, 34, 95, 39, G.SS3_DIRT); road(26, 32, 31, 33, G.SS3_DIRT);
  for (const [x, y0, y1] of [[40, 28, 31], [49, 28, 31], [63, 28, 31], [72, 28, 31], [40, 34, 36], [56, 34, 35]]) road(x, y0, x, y1);
  // 外村、廢料場：灰土
  rect(84, 26, 106, 50, (x, y) => { const k = K(x, y); if (land[k] && GR[k] === G.SS3_GRASS) GR[k] = G.SS3_DIRT; });
  rect(12, 28, 28, 46, (x, y) => { const k = K(x, y); if (land[k] && GR[k] !== G.SHALLOW && GR[k] !== G.DEEP) GR[k] = G.SS3_DIRT; });
  // 屋子
  for (const b of SS3_BLD) {
    const bi = BIDX[b.id], x1 = b.x + b.w - 1, y1 = b.y + b.h - 1;
    rect(b.x, b.y, x1, y1, (x, y) => { ZN[K(x, y)] = bi; BIN[K(x, y)] = bi; gset(x, y, b.floor); ROAD[K(x, y)] = 0; put(x, y, x === b.x || x === x1 || y === b.y || y === y1 ? b.wall : 0); });
    for (const [x, y, d] of b.doors) { put(x, y, O.DOOR); DOORS[K(x, y)] = Object.assign({ b: bi }, d); }
    for (const [x, y] of b.wins) put(x, y, O.WIN_H);
  }
  // 換骨工坊：前面醫館（白磁磚）、隔牆、後間工坊（冷灰地）、隔牆、靜室（木地板）
  { const bi = BIDX.ss3_lou;
    rect(47, 43, 65, 49, (x, y) => gset(x, y, G.SS3_WORK)); rect(47, 51, 65, 55, (x, y) => gset(x, y, G.WOOD));
    for (const yy of [42, 50]) rect(47, yy, 65, yy, (x, y) => put(x, y, O.WALL_H));
    for (const kind in SS3_GATE) { const [x, y] = SS3_GATE[kind]; put(x, y, O.DOOR); DOORS[K(x, y)] = { b: bi, ss3: kind }; }
    put(47, 37, O.SS3_SHELF); put(65, 37, O.SS3_SHELF); wide(48, 39, O.SS3_DESK, 0); wide(63, 39, O.SS3_DESK, 1);
    for (const [x, y] of [[52, 38], [52, 40], [59, 38], [59, 40]]) wide(x, y, O.SS3_PEW);
    put(47, 41, O.SS3_LAMP); put(65, 41, O.SS3_LAMP);
    for (const [x, y, v] of [[49, 44, 0], [49, 47, 1], [62, 44, 1], [62, 47, 0]]) wide(x, y, O.SS3_TABLE, v);
    for (const [x, y] of [[52, 43], [60, 43], [53, 48], [59, 48], [50, 52], [62, 52]]) put(x, y, O.SS3_TANK);
    for (const [x, y] of [[47, 45], [47, 46], [65, 45], [65, 46]]) put(x, y, O.SS3_RACK);
    put(47, 49, O.BED); put(65, 49, O.BED); put(65, 43, O.BED); put(64, 54, O.BED); wide(53, 52, O.SS3_DESK, 2);
    sign(54, 35, '「醫館」\n生人：候診、問診、帳房。\n熟客（換骨樓聲望 10）：後間工坊。\n自己人（找樓主掛名）：靜室。');
    put(52, 35, O.SS3_FLAG); put(60, 35, O.SS3_FLAG); }
  // 封死的十三號：一整塊白石，沒有門
  rect(68, 37, 76, 43, (x, y) => put(x, y, O.WALL_H));
  // 各家屋裡
  wide(37, 23, O.SS3_STALL, 0); put(43, 22, O.BED); put(37, 26, O.SS3_SHELF);
  wide(47, 23, O.SS3_STALL, 2); put(51, 22, O.BED);
  put(61, 22, O.BED); put(65, 22, O.BED); put(61, 25, O.BED); put(64, 26, O.TABLE); put(65, 26, O.CHAIR);
  wide(69, 23, O.SS3_POOL, 0, 3); put(75, 22, O.BED);
  put(37, 38, O.SS3_SHELF); put(38, 38, O.SS3_SHELF); wide(37, 41, O.SS3_STALL, 1); put(43, 42, O.BED);
  put(91, 44, O.BED); put(99, 44, O.BED); put(95, 43, O.TABLE);
  // 門牌（只有編號）
  for (const [x, y, v] of [[42, 28, 0], [42, 36, 1], [51, 28, 2], [61, 28, 3], [70, 28, 4], [72, 36, 5]]) put(x, y, O.SS3_NUM, v);
  // 巨像、驗身台、海船、碼頭的牌子
  put(55, 16, O.SS3_COLOSSUS); for (const [x, y] of [[56, 16], [57, 16], [55, 15], [56, 15], [57, 15]]) put(x, y, O.WIDE);
  put(60, 17, O.SS3_CHECK);
  wide(55, 2, O.SS3_FERRY, 0, 3);
  sign(53, 6, `「三身國碼頭」\n海船：往奇肱碼頭，約 10 小時，四十兩。06:00–16:00 開船。\n上岸的人到巨像腳下登記。\n往南：大街、醫館、客棧。`);
  // 外村：低低的矮屋，門窗都關著
  for (const [x, y, v] of [[86, 28, 0], [90, 28, 1], [99, 28, 0], [103, 30, 1], [86, 36, 1], [102, 36, 0], [88, 46, 0]]) if (free(x, y) && free(x + 1, y)) wide(x, y, O.SS3_HUT, v);
  sign(83, 31, '「外村」\n（木牌上沒有別的字。）');
  // 廢料場：一圈柵欄，東邊開口；骨渣堆、沖來的木手
  rect(12, 28, 28, 46, (x, y) => { if ((x === 12 || x === 28 || y === 28 || y === 46) && !(x === 28 && (y === 32 || y === 33)) && land[K(x, y)] && GR[K(x, y)] !== G.SHALLOW) put(x, y, O.FENCE); });
  for (const [x, y] of [[16, 31], [25, 43], [14, 42]]) if (free(x, y)) put(x, y, O.SS3_WRECK, 3);
  sign(30, 31, '「工坊廢料場」\n骨機關看著。生人勿入。');
  // 灘上：沖上岸的東西、白礁
  rect(4, 58, MW - 5, MH - 4, (x, y) => { const k = K(x, y); if (GR[k] === G.SS3_SAND && !OB[k]) { const h = h2(x, y, 4051); if (h < .018) put(x, y, O.SS3_WRECK, (h2(x, y, 4052) * 3) | 0); else if (h < .04) put(x, y, O.SS3_ROCK, (h2(x, y, 4053) * 2) | 0); } });
  // 冷白燈、白皮樹（左右對稱）、旗
  for (const [x, y] of [[54, 21], [58, 21], [54, 29], [58, 29], [44, 31], [68, 31], [34, 34], [78, 34], [52, 12], [60, 12], [86, 34], [30, 34]]) if (free(x, y)) put(x, y, O.SS3_LAMP);
  for (const [x, y] of [[45, 30], [67, 30], [33, 22], [79, 22], [33, 46], [79, 46], [45, 58], [67, 58]]) if (free(x, y)) put(x, y, O.SS3_TREE);
  sign(52, 31, '「三身城」\n北：碼頭、巨像。東：外村。西：工坊廢料場。南：海外荒灘（夜裡別去）。\n—— 城裡的房子沒有招牌，只有編號。');
  // 窩、獸跡；人站的格子清空
  for (const l of SS3_LAIRS) { rect(l.x - 1, l.y - 1, l.x + 1, l.y + 1, (x, y) => { const k = K(x, y); if (OB[k] && !isWallObj(OB[k]) && OB[k] !== O.WIDE && OB[k] !== O.FENCE) OB[k] = 0; }); if (l.tr && free(l.tr[0], l.tr[1])) put(l.tr[0], l.tr[1], O.TRACK); }
  for (const d of SS3_NPCS) for (const p of [d.pos].concat(d.sched.map(s => [s[1], s[2]]))) { const k = K(p[0], p[1]); if (OB[k] && OB[k] !== O.BED && !isWallObj(OB[k])) OB[k] = 0; }
  for (const [x, y] of SS3_STRAY_AT) { const k = K(x, y); if (OB[k] !== O.WIDE) OB[k] = 0; }
  CUR_MAP = 'sanshen';
  placeNodes(SS3_ENTRY);
  if (S) ss3StrayShow();
  LIGHTS.length = 0;
  for (let k = 0; k < MW * MH; k++) { const o = OB[k]; if (o && ODEF[o].l) LIGHTS.push({ x: k % MW, y: (k / MW) | 0, r: ODEF[o].l, o }); }
}

/* ---------- 渡口：奇肱碼頭開往三身國 ---------- */
FERRY_STOPS.ss = { map: 'sanshen', n: '三身國碼頭', place: '三身國', boat: [55, 2], arr: [56, 3], who: 'ss3_boat' };
FERRY_LEGS['qg-ss'] = [40, 10];
if (DEF.qg_boat) DEF.qg_boat.lines = DEF.qg_boat.lines.concat(['往南到三身國，十個時辰、四十兩。帶夠乾糧。', '三身國的人很客氣。客氣得……你去了就知道。']);
if (MAPS.qigong) { const B0 = MAPS.qigong.build; MAPS.qigong.build = function () {
  B0(); const k = K(101, 39); if (SIGNS[k] && !/三身/.test(SIGNS[k])) SIGNS[k] = SIGNS[k].replace('\n外人住', '\n海船：往三身國，約 10 小時，四十兩。\n外人住');
}; }

MAPS.sanshen = {
  out: 1, name: '三身國', region: 'haiwai', entry: SS3_ENTRY, wx: 'sanshen', fog: 1.3,
  desc: '海外的島國。碼頭上立著一首三身的石巨像；城裡白石的房子只有編號，換骨樓的醫館在正中央。',
  dawn: '天亮了。白霧貼著白石街慢慢散開，街上還是沒有人聲。',
  areas: SS3_AREAS, lairs: SS3_LAIRS, layout: SS3_LAYOUT, exits: [],
  marks: [['巨像', 56, 9], ['義肢鋪', 40, 19], ['當鋪', 49, 19], ['客棧', 63, 19], ['浴場', 72, 19], ['藥局', 40, 45], ['十三號', 72, 45], ['醫館', 56, 58]],
  spec: ['ss3_glue', 'ss3_numb', 'ss3_brace', 'ss3_bath', 'ss3_stone', 'ss3_shell'],
  ground: sanshenGround, fx: sanshenFx, tick: sanshenTick, build: buildSanshen,
  init() { ss3S(); for (const d of SS3_NPCS) { const e = mkNpc(d); S.ents.push(e); refreshBag(e); } sanshenTick({ sleep: 1 }); beastInit(); }
};

/* ---------- 說明頁「三身國」 ---------- */
HELP_LEAD['三身國'] = '海外的白石之島：從奇肱碼頭搭海船來。換骨樓的總壇在這裡——換一樣、丟一樣；不想動刀，就去義肢鋪。';
{ const HP0 = helpPages; helpPages = function () {
  const p = HP0(); p.push(['三身國', kv([
    ['怎麼去', `奇肱碼頭搭海船，約 ${FERRY_LEGS['qg-ss'][1]} 小時、${FERRY_LEGS['qg-ss'][0]} 兩，到三身國碼頭；${FERRY_CFG.hours[0]}–${FERRY_CFG.hours[1]} 點開船`],
    ['換骨', `醫館的白大夫：鐵骨手、換腿、夜眼、厚皮。每一樣一個好處、一個真的代價；付錢與骨膠（帳房買）。問診 ${SS3C.ask} 兩，清單上就看得到每一樣的代價；沒問診，動手前也會說一次。換回來兩倍價，而且留疤（生命上限 −${SS3C.scar}）`],
    ['外用機關', '義肢鋪：外用護腕（護甲）、腿架（腳程 +5%，熟客才賣）。不動刀，沒有代價'],
    ['規矩', `生人進得了醫館；換骨樓聲望 10 是熟客，後間工坊的門才開；20 找樓主掛名是自己人，靜室的門才開、換骨八折；30 樓主傳授「接骨」`],
    ['差事', `帳房：送貨到外村（+2）。白大夫：找回逃到南灘的失敗品（+3；也可以放走它，換骨樓 −3）。匠首（後間）：找料，骨、筋、甲、皮天天換（+2）`],
    ['後果', '每換一樣，天工盟、萬神教聲望各 −2；掛名再各 −3。換過兩樣以上，外地的醫者見了你會往後退半步'],
    ['敵人', '工坊廢料場的骨機關；夜裡南灘的失敗品（多手的、走不直的）；白殼海蟹、海鳥群；西南灘上偶爾有三足龜'],
    ['住', `客棧一晚 ${SS3C.lodge} 兩；浴場泡藥浴 ${SS3C.soak} 兩（疲累 −40、寒意歸零）`],
    ['特產', '骨膠、鎮痛散、外用護腕、藥浴包、白石、三足龜甲']])]);
  return p;
}; }
