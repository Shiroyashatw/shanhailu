'use strict';
/* 第 33 批 SF 殃宅（屍傀門總壇）：瘴澤東邊亂葬崗後那座大宅。外面那道封死的大門（O.ZZ_YGATE）其實會開：天黑叩門，執事來應。
 * 裡頭：門廳、天井、正堂（門主與家人的牌位）、兩條迴廊、藥房、紙紮房、收屍房、家人房；內門後是後院的停屍房，石階往下是縫屍間。
 * 安靜、整齊、冷：僕役全是屍傀，不說話，撞了只會讓開。框架在 lair_sf.js，畫在 art_yangzhai.js。
 * 談：收軍牌與骨粉（義莊記仇、破曉聲望跌）、賣鎮屍丸與替身紙人、租一具屍傀跟三天、掛名、學紮替身紙人、兩件髒活。
 * 打：屍傀成群但慢；首領是門主與他最好的三具「家人」。 */

/* ---------- 東西 ---------- */
Object.assign(ITEMS, {
  yzh_pill: { n: '鎮屍丸', t: 'potion', v: 18, w: 0, ic: 'yzh_pill', heal: 30, desc: '屍傀門給家人吃的藥丸，苦得發麻。活人吃了也止血定神。生命 +30。' },
  yzh_paper: { n: '替身紙人', t: 'goods', v: 70, w: 0, ic: 'yzh_paper', desc: '巴掌大的白紙人，胸口一條紅線。帶在身上，要命的那一下由它替你挨，紙人燒成灰。' },
  yzh_white: { n: '白紙', t: 'material', v: 3, w: 0, ic: 'yzh_white', desc: '殃宅裁好的白紙，紙紮用。紙邊有一股藥水味。' },
  yzh_thread: { n: '牽魂線', t: 'valuable', v: 80, w: 0, ic: 'yzh_thread', desc: '門主手上那束黑線，繞在一截骨軸上。據說一頭繫著死人，一頭繫著他自己。' }
});
Object.assign(SHL_DATA.ENEMIES, {
  yzh_servant: { name: '屍傀僕', g: '僕', lv: 30, hp: 46, dmg: [6, 9], heavy: [14, 18], spd: 5, armor: 3, pat: ['atk', 'charge', 'atk', 'guard'] },
  yzh_kin: { name: '門主的家人', g: '家', lv: 45, hp: 78, dmg: [9, 13], heavy: [20, 26], spd: 6, armor: 5, pat: ['charge', 'atk', 'poison', 'atk'] },
  yzh_steward: { name: '屍傀門人', g: '門', lv: 35, hp: 48, dmg: [7, 11], spd: 10, armor: 2, pat: ['atk', 'guard', 'bleed', 'atk'], silver: [8, 15] },
  yzh_lord: { name: '殃宅門主', g: '主', lv: 50, hp: 140, dmg: [8, 12], spd: 9, armor: 3, pat: ['chant', 'atk', 'guard', 'atk'], spell: { name: '牽魂線', dmg: [16, 22] }, silver: [40, 60], boss: true }
});
Object.assign(FOE_SPR, {
  yzh_servant: { zz: 'yzh_servant' }, yzh_kin: { zz: 'yzh_kin' },
  yzh_steward: { head: 'bald', hair: '#2a2a30', skin: 1, body: 'robe', cloth: '#e8e4da', trim: '#1e1e24', pants: '#1e1e24' },
  yzh_lord: { head: 'beard', hair: '#e8e4da', skin: 1, body: 'robe', cloth: '#1e1e24', trim: '#b5382c', hand: 'cane' }
});
Object.assign(THREAT, { yzh_servant: ['……', '（關節喀啦一聲）', '……咯……'], yzh_kin: ['……', '（額上的符紙一動）'], yzh_steward: ['「驚擾了家人，就留下來陪他們。」', '「門主說了，不留活口。」'], yzh_lord: ['「孩子們，有客人。」', '「你也想進這個家？」'] });

/* ---------- 人：門主、執事、藥師、紙紮匠、傀師、縫屍匠；四具屍傀僕 ---------- */
const YZH_SAY = {
  lord: ['家人吃得少，睡得久，從不頂嘴。比活人好。', '外面的人叫這裡殃宅。我們叫它家。', '想入這個家，先學會安靜。', '進門先脫帽，家規第一條。客人也一樣。',
    '古人云，事死如事生。外頭的人只做到一半。', '他們是歇了，不是走了。走了的才不回來。', '牌位每日擦一遍。灰落在名字上，不敬。'],
  steward: ['天黑才開門。規矩是門主定的，價是我定的。', '軍牌十四兩一塊。來路不問，成色要看。', '骨粉八兩一份。潮了的，七折。', '家人不可碰，不可問。碰了，照價賠。',
    '白紙五兩一刀，藥房那邊也是五兩。不二價。', '門主說錢是俗物。這宅子的燈油可不是。', '一盞白燈籠一夜三文油。我算過。'],
  apoth: ['鎮屍丸苦，苦才鎮得住。忌酒，忌辛辣。', '替身紙人只賣熟客。生人用了，招不來魂。', '別碰那一格抽屜。', '伸舌頭。白苔，你睡得少。',
    '鎮屍丸二十二兩。活人吃了也止血，就是苦。', '三紙，又沒吃飯？過來，喝了這碗。', '撤下來的供糕，配藥正好。藥苦，糕甜。'],
  paper: ['紙人的眼睛不畫吧。畫了，它就會看。', '白紙兩張、骨粉一撮，紮出來才擋得住。', '外頭的紙紮鋪，紮的都是給過去的人用的。', '竹篾要泡三天，不然紮歪……歪了不好看吧。',
    '柳姊叫我吃飯，我、我紮完這個就去。', '魯師傅話好多，我插不上嘴。', '你、你別站在紙人後頭。我會嚇到。'],
  pupp: ['家人借你三天，背東西、擋刀子都行。六十兩。', '別叫它的名字。它沒有名字了。', '三天一到，它自己會走回來。你問怎麼走？認門。', '我叫不言？我爹取的。取錯了，你說是不是？',
    '線是我的功夫。葛七那幾針？那是補丁。', '你左肩比右肩低，背東西背的吧？我看人先看肩。', '傀走路要一頓一頓。你問為什麼？我也不知道。'],
  stitch: ['線要黑的，針要細的。', '門主的家人，每一個都是我縫的。', '上面的人不下來。你下來做什麼？', '你手肘的節不錯。轉一圈我看看。',
    '魯不言說是他的線？沒我的針，他牽個鬼。', '下面冷。冷才放得住。', '十年沒見太陽了。不想。']
};
// 熟了以後：門主當你是活著的家人、白鶴年給熟客價、柳針說抽屜、何三紙說他娘、魯不言說挑夫、葛七說師父
const YZH_WARM = {
  lord: ['你來得勤，坐吧。家裡難得有說話的。', '最邊上那塊空牌子，是留給我自己的。', '我歇了以後，誰替我縫？葛七手也老了。'],
  steward: ['熟客的軍牌，我多給一兩。帳上記損耗。', '門主不看帳。這宅子是我撐的，你知道就好。', '柳針的藥價又抬了。她以為我看不出來。'],
  apoth: ['給你多包一顆。白鶴年那邊，不用記。', '那格抽屜裡是我師父的針。他歇了十年了。', '你氣色好些了。照我說的睡，比吃什麼都強。'],
  paper: ['你想學嗎？紅線從胸口過，手要輕。', '我娘以前也紮紙。她紮的燕子，像會飛。', '灰窯原義莊後頭，有我娘的墳。好久沒去了。'],
  pupp: ['租你的那具，以前是個挑夫。肩上有扁擔的繭。', '它有一回晚了半天才回來。我在門口等到天亮。', '你問我怕不怕？我跟你說，我話多，就是怕。'],
  stitch: ['我師父歇在亂葬崗。碑還是我刻的。', '你常下來，石階都讓你踩亮了。', '跟你說，我歇了以後，誰都別縫我。']
};
// 屍傀僕：不說話，一個慢半拍、一個學人點頭、一個擦早就乾淨的桌子、一個攥著紅繩站在棺前
const YZH_SV = [
  ['（它慢了半拍才抬頭，又慢了半拍低下去。）', '（你走過去了，它才轉身，對著空處讓路。）', '（它把燈籠捧在胸前，燈芯早滅了，還捧著。）'],
  ['（你點頭，它也點頭。你停下，它還在點。）', '（它跟在執事後頭，學他攏袖子。）', '（它對著盆裡的水低頭，看了很久。）'],
  ['（它在擦一張早就乾淨的桌子，一遍，又一遍。）', '（它把碗擺正，退一步，又擺正一次。）', '（抹布擰乾了，它還在擰。）'],
  ['（它站在一口棺木前，手裡攥著一截紅繩。）', '（它的頭偏向一邊，像在聽牆外的什麼聲音。）', '（前頭有人笑，它轉過頭去，等了一會兒。）']
];
const YZH_LOOK = {
  lord: { head: 'beard', hair: '#e8e4da', skin: 1, body: 'robe', cloth: '#1e1e24', trim: '#e8e4da', hand: 'cane' },
  steward: { head: 'bald', hair: '#2a2a30', skin: 1, body: 'robe', cloth: '#e8e4da', trim: '#1e1e24', pants: '#1e1e24', hand: 'lantern' },
  apoth: { head: 'bun', hair: '#2a2a30', skin: 1, body: 'robe', cloth: '#c8ccc0', trim: '#b5382c' },
  paper: { head: 'kerchief', hair: '#4a4a50', skin: 2, body: 'apron', cloth: '#e8e4da', pants: '#34343c' },
  pupp: { head: 'hood', hair: '#1e1e24', skin: 1, body: 'cloak', cloth: '#34343c', trim: '#b5382c' },
  stitch: { head: 'short', hair: '#3a3a40', skin: 2, body: 'apron', cloth: '#6a6a72', pants: '#1e1e24' },
  servant: { zz: 'yzh_servant' }
};
LW_REG.yangzhai = { c: ['#e8e4da', '#1e1e24', '#c8ccc0', '#34343c'], p: ['#1e1e24', '#2a2a30'], y: ['#1e1e24', '#e8e4da'], h: [], b: [], neat: 1 };
const YZH_NPCS = [
  { id: 'yzh_lord', n: '門主・殷守拙', role: '屍傀門門主', job: 'priest', temper: 'proud', lvl: 9, look: YZH_LOOK.lord, pos: [22, 12], sched: [[0, 22, 12, 1], [2, 22, 4, 3], [5, 22, 12, 1]], lines: YZH_SAY.lord, warm: YZH_WARM.lord, foe: 'yzh_lord', boss: 1 },
  { id: 'yzh_steward', n: '執事・白鶴年', role: '殃宅執事', job: 'trader', temper: 'alert', lvl: 6, look: YZH_LOOK.steward, pos: [24, 31], shop: 'yzh_shou', jobs: ['bone'], sched: [[0, 24, 31, 1], [12, 38, 12, 1], [15, 24, 31, 1], [17, 22, 14, 0], [18, 24, 31, 1]], lines: YZH_SAY.steward, warm: YZH_WARM.steward, foe: 'yzh_steward' },
  { id: 'yzh_apoth', n: '藥師・柳針', role: '殃宅藥師', job: 'herb', temper: 'stingy', lvl: 5, look: YZH_LOOK.apoth, pos: [6, 12], shop: 'yzh_yao', sched: [[0, 6, 12, 1], [18, 6, 21, 0], [20, 6, 12, 1]], lines: YZH_SAY.apoth, warm: YZH_WARM.apoth, foe: 'yzh_steward' },
  { id: 'yzh_paper', n: '紙紮匠・何三紙', role: '殃宅紙紮匠', job: 'craft', temper: 'timid', lvl: 4, look: YZH_LOOK.paper, pos: [6, 23], sched: [[0, 6, 23, 1], [20, 22, 24, 2], [22, 6, 23, 1]], lines: YZH_SAY.paper, warm: YZH_WARM.paper, foe: 'yzh_steward' },
  { id: 'yzh_pupp', n: '傀師・魯不言', role: '殃宅傀師', job: 'craft', temper: 'frank', lvl: 6, look: YZH_LOOK.pupp, pos: [39, 24], sched: [[0, 39, 24, 1], [3, 38, 13, 1], [6, 39, 24, 1], [11, 39, 13, 1], [14, 39, 24, 1], [20, 24, 24, 1], [22, 39, 24, 1]], lines: YZH_SAY.pupp, warm: YZH_WARM.pupp, foe: 'yzh_steward' },
  { id: 'yzh_stitch', n: '縫屍匠・葛七', role: '殃宅縫屍匠', job: 'craft', temper: 'frank', lvl: 6, look: YZH_LOOK.stitch, pos: [52, 8], jobs: ['tag'], sched: [[0, 52, 8, 1]], lines: YZH_SAY.stitch, warm: YZH_WARM.stitch, foe: 'yzh_steward' }
].concat([[1, 22, 31, 4], [2, 22, 24, 3], [3, 39, 14, 2], [4, 14, 4, 6]].map(([i, x, y, r]) => (
  { id: 'yzh_sv' + i, n: '屍傀僕', role: '殃宅的僕役', job: 'none', temper: 'timid', lvl: 4, look: YZH_LOOK.servant, pos: [x, y], sched: [[0, x, y, r]], lively: 1, lines: YZH_SV[i - 1],
    mute: '屍傀僕一聲不吭，同手同腳地讓到一邊。', foe: 'yzh_servant' })));
for (const d of YZH_NPCS) { DEF[d.id] = Object.assign({ map: 'yangzhai', sfl: 'yangzhai', brave: 1, fence: 1 }, d); AFF_GIFT[d.id] = GIFT_JOB.drifter; }
// 租來的屍傀：跟著你三天，替你背東西（負重 +20）、擋刀子
DEF.yzh_hire = { id: 'yzh_hire', n: '租來的屍傀', role: '屍傀', job: 'none', temper: 'timid', lvl: 7, look: YZH_LOOK.servant, pos: [0, 0], sched: [[0, 0, 0, 0]],
  lines: ['（它站著，等你走。）', '（走在日頭底下，它停下來，抬頭看了看天。）', '（它把包袱挪到右肩。那邊肩上有一道繭。）'], map: 'yangzhai' };
const YZHC = { rent: 60, rentDays: 3, carry: 20, join: 30, teach: 20 };

/* ---------- 店：收屍房（執事）、藥房（藥師） ---------- */
SHOPS.yzh_shou = { n: '收屍房', buys: [], only: ['dogtag', 'bone_dust', 'bone_relic'], prices: { dogtag: 14, bone_dust: 8, bone_relic: 40 }, stock: [['yzh_white', 6, 5]],
  sflSell(id, k) {
    lawDeed('sfl_corpse', false);
    if (id === 'dogtag') facRep('dawn', -k, '軍牌賣給了屍傀門');
    else if (typeof gv === 'function') { const g = gv(); g.grudge = Math.min(GV.GRUDGE_MAX, g.grudge + 1); log(`義莊那邊記下了你：屍骨賣給了殃宅（嫌隙 ${g.grudge}）。`, 'bad'); }
  } };
SHOPS.yzh_yao = { n: '殃宅藥房', buys: [], stock: [['yzh_pill', 5, 22], ['yzh_paper', 2, 90], ['yzh_white', 8, 5]], sflNeed: { yzh_paper: 1 } };
SHOP_CASH.yzh_shou = 160; SHOP_CASH.yzh_yao = 60;

/* ---------- 勢力卡與見聞 ---------- */
facOpen('shikui', { col: '#e8e4da', emblem: SFL_EMB.shikui,
  perks: [[SFLC.regular, 'ui_coin', '熟客', '殃宅隨時應門；藥師肯賣替身紙人，傀師肯租屍傀，門主肯收你掛名。']],
  how: [['ui_coin', '在殃宅買賣'], ['ui_quest', '辦髒活 +2']] });
SHL_LORE.CODEX.c_sfl_yzh = { cat: '地理', title: '殃宅', text: '瘴澤東邊亂葬崗後的大宅，大門看起來封死了，天黑叩門卻有人應。屍傀門的總壇：僕役全是屍傀，門主把它們叫「家人」。收屍骨、賣鎮屍丸與替身紙人。義莊的人提起這裡就變臉。' };

/* ---------- 登記進三巢的框架 ---------- */
SFL.yangzhai = {
  n: '殃宅', fac: 'shikui', map: 'yangzhai', out: ['zhangze', 96, 30], inside: [22, 34], lore: 'c_sfl_yzh',
  t: {
    near: '亂葬崗盡頭那座大宅，門前兩盞白燈籠。這是屍傀門的地盤。',
    war: '大門虛掩著。門後的白燈籠一盞一盞亮起來，像是在等你。', razed: '大門敞著，白燈籠全滅了。裡頭什麼聲音也沒有。',
    enter: '門在你身後關上。門廳裡很安靜，連腳步聲都被吃掉了。', inWar: '燈籠底下，一個個白臉轉過來看著你。', inRazed: '殃宅空了。紙錢灰落了一地。', leave: '你從殃宅的大門出來，亂葬崗的風一下子灌進領口。',
    raze: '門主倒下了。他手上那束黑線一鬆，家人們一個接一個倒了下去。殃宅端掉了。', noLearn: '案上的竹篾與白紙整整齊齊。你不會紮，得先掛名，再找紙紮匠學。'
  },
  rule: {
    text: (tr) => tr >= 1 ? '門上的銅環擦得發亮。熟客叩門，什麼時辰都有人應。' : '門縫裡塞著一張白紙：「天黑叩門，天亮送客。家人不可碰。」（18:00 到 06:00 才應門）',
    shut: (tr) => tr >= 1 || hour() >= 18 || hour() < 6 ? '' : '白天沒人應門。天黑再來。',
    label: () => '叩門三下', pay: () => true
  },
  war: [['yzh_kin', 20, 13], ['yzh_kin', 25, 13], ['yzh_kin', 22, 15], ['yzh_servant', 10, 4], ['yzh_servant', 34, 4], ['yzh_servant', 39, 11]],
  jobs: {
    bone: { n: '起骨', kind: 'bring', need: ['bone_dust', 3], pay: 25, rep: 2, deed: 'sfl_dirty', how: '去亂葬崗挖三份骨粉', tier: 0,
      give: '「亂葬崗的土鬆，夜裡去。三份骨粉。」', wait: '「三份。少一份都不收。」', paid: '「好骨頭。」執事數也不數就收進櫃裡。',
      after() { if (typeof gv === 'function') { const g = gv(); g.grudge = Math.min(GV.GRUDGE_MAX, g.grudge + 1); log(`義莊那邊記下了你：替殃宅起墳（嫌隙 ${g.grudge}）。`, 'bad'); } } },
    tag: { n: '收軍牌', kind: 'bring', need: ['dogtag', 2], pay: 40, rep: 3, deed: 'sfl_dirty', how: '帶兩塊軍牌下來', tier: 1,
      give: '「兩塊軍牌。牌子在哪，人就在哪。」', wait: '「牌子呢？」', paid: '「軍牌上的名字，我會縫在他們領子裡。」',
      after() { facRep('dawn', -2, '軍牌沒送回營'); } }
  },
  acts: ['yzh_join', 'yzh_rent', 'yzh_teach', 'yzh_kin'],
  opts(e, s, tr) {
    const o = [], id = e.def;
    if (id === 'yzh_lord') {
      o.push({ act: 'yzh_kin', label: '問家人', extra: '門主的話' });
      o.push(s.join ? { act: 'yzh_join', label: '掛名', extra: '已經是自家人', dis: true } : { act: 'yzh_join', label: '掛名', extra: tr < 1 ? '熟客才收' : `${YZHC.join} 兩・成為自家人`, dis: tr < 1, cls: 'crime' });
    }
    if (id === 'yzh_pupp') { const has = S.ents.some(x => x.def === 'yzh_hire' && !x.dead); o.push({ act: 'yzh_rent', label: '租一具屍傀', extra: has ? '已經租了一具' : tr < 1 ? '熟客才租' : `${YZHC.rent} 兩・${YZHC.rentDays} 天`, dis: has || tr < 1 }); }
    if (id === 'yzh_paper') o.push({ act: 'yzh_teach', label: '學紮替身紙人', extra: s.learn ? '學過了' : tr < 2 ? '自家人才教' : `${YZHC.teach} 兩`, dis: !!s.learn || tr < 2 });
    return o;
  },
  act(e, a, s) {
    if (a === 'yzh_kin') return pick(['「他們生前各有各的名字。現在都姓殷。」', '「活人會走，家人不會。」', '「這宅子裡，只有我老。」']);
    if (a === 'yzh_join') {
      if (s.join) return '「你已經是這個家的人了。」';
      if (['yi', 'good'].includes(kTier(P.karma))) return '「你身上太乾淨了。這個家不收乾淨的人。」';
      if (P.gold < YZHC.join) return `「香油錢 ${YZHC.join} 兩。」`;
      P.gold -= YZHC.join; s.join = 1; facRep('shikui', 3, '掛名'); yzhOpen(); UI.refresh(); log('你在殃宅掛了名：內門以裡、後院與縫屍間都進得去了。', 'crime');
      return '「從今天起，你也是家人了。活著的那一種。」門主在牌位旁添了一塊空白的牌子。';
    }
    if (a === 'yzh_rent') {
      if (S.ents.some(x => x.def === 'yzh_hire' && !x.dead)) return '「一個人只借一具。」';
      if (P.gold < YZHC.rent) return `「${YZHC.rent} 兩，三天。」`;
      P.gold -= YZHC.rent; const h = mkNpc(DEF.yzh_hire); h.mhp = h.hp = 70; placeNear(h, P.x, P.y); h.follow = 1; h.sflUntil = S.t + YZHC.rentDays * 1440; S.ents.push(h);
      log(`租了一具屍傀，跟你 ${YZHC.rentDays} 天：替你多背 ${YZHC.carry} 斤、擋刀子。`, 'crime'); UI.refresh();
      return '「它會跟著你。別讓它曬太久太陽。」';
    }
    if (a === 'yzh_teach') {
      if (s.learn) return '「學過了。」';
      if (P.gold < YZHC.teach) return `「${YZHC.teach} 兩。」`;
      P.gold -= YZHC.teach; s.learn = 1; UI.refresh(); log('學會了紮替身紙人：在紙紮房的案上做（白紙 2、骨粉 1）。', 'good');
      return '「白紙兩張、骨粉一撮。紅線從胸口過，眼睛不畫。」';
    }
  },
  onWar() { for (const e of S.ents) if (e.def === 'yzh_hire' && !e.dead) { e.follow = 0; e.sflUntil = S.t; } },
  open: () => yzhOpen(),
  raze(e) {
    facRep('dawn', 4, '端了殃宅'); if (typeof gv === 'function') { const g = gv(); g.grudge = Math.max(0, g.grudge - 2); log('義莊的人聽說殃宅被端了，對你的嫌隙淡了些。', 'good'); }
    if (e) { e.inv.push({ id: 'yzh_thread', n: 1 }, { id: 'yzh_pill', n: 2 }); e.gold += 60; }
  },
  dark: { amb: 46, tint: [8, 8, 14], glow: 'rgba(255,236,200,.16)' }
};
SFL_RX.yzh_paper = { lair: 'yangzhai', n: '紮替身紙人', need: [['yzh_white', 2], ['bone_dust', 1]], out: ['yzh_paper', 1], mins: 60, note: '竹篾紮骨、白紙糊面，紅線從胸口過。' };

/* ---------- 圖：58×42 以內 ---------- */
// 內門（正堂北邊，往後院）：自家人、翻臉、端掉之後開著
function yzhOpen() { if (CUR_MAP !== 'yangzhai') return; for (const x of [22, 23]) if (OB[K(x, 8)] === O.YZH_INNER) mapSet(K(x, 8), 0); }
function buildYangzhai() {
  sflBlank(O.YZH_WALL, G.YZH_SLAB);
  const SL = G.YZH_SLAB, YD = G.YZH_YARD, BD = G.YZH_BOARD;
  sflRect(16, 29, 29, 34, SL); sflRect(14, 19, 31, 27, YD); sflRect(20, 28, 25, 28, SL); sflRect(14, 9, 31, 17, SL); sflRect(20, 18, 25, 18, SL);   // 門廳、天井、正堂
  sflRect(11, 9, 12, 33, BD); sflRect(33, 9, 34, 33, BD);   // 兩條迴廊
  for (const y of [12, 13, 22, 23, 31, 32]) { sflRect(13, y, 13, y, BD); sflRect(32, y, 32, y, BD); }
  for (const y of [31, 32]) { sflRect(14, y, 15, y, SL); sflRect(30, y, 31, y, SL); }
  sflRect(3, 9, 9, 16, SL); sflRect(3, 19, 9, 27, SL); sflRect(36, 9, 42, 16, SL); sflRect(36, 19, 42, 27, SL);   // 藥房、紙紮房、收屍房、家人房
  for (const [x, y] of [[10, 12], [10, 13], [10, 23], [10, 24], [35, 12], [35, 13], [35, 23], [35, 24]]) sflRect(x, y, x, y, BD);
  sflRect(3, 2, 42, 6, YD); sflRect(22, 7, 23, 7, SL);   // 後院（停屍房）
  sflRect(47, 2, 56, 12, G.YZH_CELLAR);   // 縫屍間
  // 大門、內門、石階
  sflWide(22, 35, O.YZH_EXIT, 2); sflPut(22, 8, O.YZH_INNER, 0); sflPut(23, 8, O.YZH_INNER, 1);
  sflPut(41, 3, O.YZH_STAIRD); sflPut(48, 2, O.YZH_STAIRU);
  // 門廳：白燈籠、紙錢盆、一對紙人、家規
  sflPut(17, 30, O.YZH_LAMP); sflPut(28, 30, O.YZH_LAMP); sflPut(17, 33, O.YZH_BASIN); sflPut(20, 29, O.YZH_PAPERMAN, 0); sflPut(25, 29, O.YZH_PAPERMAN, 1);
  sflPut(28, 33, O.SIGN); SIGNS[K(28, 33)] = '「殃宅家規」\n一、天黑叩門，天亮送客。\n二、家人不可碰，不可問。\n三、內門以裡，自家人才進。';
  // 天井、正堂
  sflPut(22, 23, O.YZH_BASIN); sflPut(15, 20, O.YZH_LAMP); sflPut(30, 20, O.YZH_LAMP); sflPut(15, 26, O.YZH_PAPERMAN, 0); sflPut(30, 26, O.YZH_PAPERMAN, 1);
  sflWide(22, 9, O.YZH_ALTAR, 2); sflWide(22, 11, O.YZH_SEAT, 2); sflPut(15, 10, O.YZH_LAMP); sflPut(30, 10, O.YZH_LAMP); sflPut(19, 9, O.YZH_PAPERMAN, 0); sflPut(26, 9, O.YZH_PAPERMAN, 1);
  sflPut(15, 16, O.YZH_BASIN); sflPut(30, 16, O.YZH_BASIN);
  // 藥房、紙紮房
  for (const x of [3, 4, 5, 7, 8]) sflPut(x, 9, O.YZH_SHELF); sflPut(3, 15, O.YZH_LAMP);
  sflWide(4, 20, O.YZH_CRAFT, 2); sflPut(8, 20, O.YZH_THREAD); sflPut(3, 23, O.YZH_PAPERMAN, 1); sflPut(3, 25, O.YZH_PAPERMAN, 0); sflPut(9, 27, O.YZH_PAPERMAN, 1); sflPut(9, 19, O.YZH_LAMP);
  // 收屍房、家人房
  sflWide(37, 10, O.YZH_BIER, 2); sflWide(40, 10, O.YZH_BIER, 2); sflWide(37, 15, O.YZH_BIER, 2); sflPut(42, 15, O.YZH_BASIN);
  for (const [x, v] of [[37, 0], [39, 1], [41, 0]]) sflPut(x, 19, O.YZH_COFFIN, v); sflPut(42, 26, O.YZH_LAMP); sflPut(36, 26, O.YZH_THREAD);
  // 後院：一排排棺木
  for (let x = 4; x <= 39; x += 3) if (x < 20 || x > 25) { sflPut(x, 2, O.YZH_COFFIN, (x >> 1) % 2); sflPut(x, 5, O.YZH_COFFIN, ((x >> 1) + 1) % 2); }
  sflPut(21, 3, O.YZH_LAMP); sflPut(24, 3, O.YZH_LAMP);
  // 縫屍間
  sflWide(51, 5, O.YZH_STITCH, 2); sflWide(49, 10, O.YZH_BIER, 2); sflPut(55, 2, O.YZH_THREAD); sflPut(56, 2, O.YZH_THREAD); sflPut(54, 11, O.YZH_BASIN); sflPut(47, 7, O.YZH_LAMP); sflPut(56, 7, O.YZH_LAMP);
  sflPut(56, 11, O.CHEST); CONT_INIT[K(56, 11)] = { items: [{ id: 'yzh_white', n: 4 }, { id: 'bone_dust', n: 2 }, { id: 'gold', n: 30 }], lock: 2, z: -1 };
  if (S && S.sfl && S.sfl.yangzhai && (S.sfl.yangzhai.join || S.sfl.yangzhai.war)) for (const x of [22, 23]) OB[K(x, 8)] = 0;
  sflLights();
}
MAPS.yangzhai = { name: '殃宅', build: buildYangzhai, key: () => 'yangzhai', ground: yzhGround,
  spec: ['yzh_pill', 'yzh_paper', 'yzh_white', 'yzh_thread'],
  init() { for (const d of YZH_NPCS) { const e = mkNpc(DEF[d.id]); S.ents.push(e); refreshBag(e); } for (const id of ['yzh_shou', 'yzh_yao']) { if (!S.shops[id]) S.shops[id] = SHOPS[id].stock.map(([i, n]) => ({ id: i, n })); shopCash(id); } } };

/* ---------- 物件 ---------- */
Object.assign(ODEF[O.YZH_EXIT], { use() { sflLeave('yangzhai'); }, hint() { return { how: '走上去', act: '出殃宅', t: '回亂葬崗', st: '', off: false }; } });
Object.assign(ODEF[O.YZH_INNER], {
  use() {
    const s = sflSt('yangzhai'); if (s.join || s.war) { yzhOpen(); return log('內門無聲地開了。', 'sys'); }
    UI.info('內門', '黑格扇門，門縫交叉貼著硃砂封條。門後有一股藥水味。\n（自家人才進得去：熟客可以找門主掛名。）');
  },
  hint() { const s = S.sfl && S.sfl.yangzhai; return sflHint('推門', s && (s.join || s.war) ? '' : '自家人才進', '往後院', !(s && (s.join || s.war))); }
});
Object.assign(ODEF[O.YZH_STAIRD], { use() { sflHop(48, 3); log('石階很陡，越往下越冷。', 'sys'); }, hint() { return { how: '走上去', act: '下縫屍間', t: '', st: '', off: false }; } });
Object.assign(ODEF[O.YZH_STAIRU], { use() { sflHop(41, 4); }, hint() { return { how: '走上去', act: '回後院', t: '', st: '', off: false }; } });
Object.assign(ODEF[O.YZH_CRAFT], { use() { sflBench('yangzhai', '紙紮案'); }, hint() { return sflHint('紮紙人', S.sfl && S.sfl.yangzhai && S.sfl.yangzhai.learn ? '' : '還沒學'); } });
Object.assign(ODEF[O.YZH_ALTAR], { use() { UI.info('家人牌位', '一排白牌位，名字都寫成「殷」。最邊上一塊，還是空白的。'); }, hint() { return sflHint('看牌位'); } });
for (const o of [O.YZH_SEAT, O.YZH_COFFIN, O.YZH_STITCH, O.YZH_SHELF, O.YZH_PAPERMAN, O.YZH_BIER, O.YZH_BASIN, O.YZH_THREAD, O.YZH_LAMP]) if (!ODEF[o].hint) Object.assign(ODEF[o], { use() { UI.info(ODEF[o].n, ODEF[o].t); }, hint() { return sflHint('看'); } });

/* ---------- 租來的屍傀：跟三天、多背東西；說話只會「……」 ---------- */
{ const CC0 = carryCap; carryCap = function () { return CC0() + (S && S.ents.some(e => e.def === 'yzh_hire' && e.follow && !e.dead) ? YZHC.carry : 0); }; }
{ const to0 = talkOpts; talkOpts = function (e, sub, atk) { if (e.def !== 'yzh_hire' || sub) return to0(e, sub, atk); return [{ act: 'yzh_free', label: '叫它回去', extra: `還有 ${tDur(Math.max(0, e.sflUntil - S.t))}` }]; }; }
{ const ip0 = interactPanel; interactPanel = function (e, line) { ip0(e, e.def === 'yzh_hire' ? '……（它站著，等你走）' : line); if (HEAD && HEAD.e === e && e.def === 'yzh_hire') HEAD.on.yzh_free = function () { e.sflUntil = S.t; yzhHireTick(); headClose(); }; }; }
Object.assign(HB, { yzh_join: ['yzh_paper', '掛名'], yzh_rent: ['yzh_servant', '租屍傀'], yzh_teach: ['yzh_white', '學手藝'], yzh_kin: ['ui_rumor', '問家人'], yzh_free: ['a_retreat', '叫回去'], sflj_bone: ['bone_dust', '起骨'], sflj_tag: ['dogtag', '收軍牌'], sfl_drop: ['a_retreat', '不做了'] });
function yzhHireTick() {
  for (let i = S.ents.length - 1; i >= 0; i--) { const e = S.ents[i]; if (e.def !== 'yzh_hire' || e.dead || (e.follow && S.t < e.sflUntil)) continue; S.ents.splice(i, 1); log('租來的屍傀轉過身，同手同腳地自己走回殃宅去了。', 'sys'); }
}
SFL_TICKS.push(yzhHireTick);
{ const NK0 = npcKilled; npcKilled = function (e, mine) { if (e.def !== 'yzh_hire') NK0(e, mine); }; }
// 替身紙人：要命的那一下，紙人替你挨
{ const PD0 = playerDie; playerDie = function (cause) {
  const i = P.inv.findIndex(it => it.id === 'yzh_paper');
  if (i < 0 || S.over) return PD0(cause);
  removeItem(i, 1); P.hp = Math.max(1, Math.round(maxHp() * .3)); log(`懷裡的替身紙人「嗤」地燒成了灰——${cause}那一下，它替你挨了。`, 'good');
  UI.float(P.x, P.y, '替身', '#e8e4da'); UI.refresh();
}; }

/* ---------- 外面：瘴澤殃宅的大門會開了；門前兩盞白燈籠、一塊牌子 ---------- */
Object.assign(ODEF[O.ZZ_YGATE], {
  use() { sflDoor('yangzhai'); },
  hint() {
    const s = S && S.sfl && S.sfl.yangzhai;
    return sflHint(s && s.razed ? '進去看看' : s && s.war ? '闖進去' : '叩門', s && s.razed ? '端掉了' : s && s.war ? '翻臉了' : '屍傀門的宅子・天黑才應門', '殃宅');
  }
});
{ const B0 = MAPS.zhangze.build; MAPS.zhangze.build = function () {
  B0(); for (const x of [95, 98]) OB[K(x, 30)] = O.YZH_LAMP;
  OB[K(99, 31)] = O.SIGN; SIGNS[K(99, 31)] = '白紙黑字，貼在一根竹竿上：\n「殃宅・屍傀門」\n天黑叩門。家人不可碰。\n生人莫闖。';
  if (typeof sflZhangzeGc === 'function') sflZhangzeGc();   // 蠱巢的洞口（map_guchao.js）
  LIGHTS.length = 0; for (let k = 0; k < MW * MH; k++) { const o = OB[k]; if (o && ODEF[o].l) LIGHTS.push({ x: k % MW, y: (k / MW) | 0, r: ODEF[o].l, o }); }
}; }
