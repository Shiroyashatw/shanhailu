'use strict';
/* V2-9B 外區路上的人：六區各五種（走法、天氣、鐘點都照 road_folk.js）。race 是哪一族，good 是他身上可以讓給你的一樣當地貨（一個人只讓一次）。 */
const YB_FOLK = {
  // 北山
  rf_yb_hunt: { m: ['danhu', 'hanyuan'], n: '夸父獵手', race: 'kuafu', good: 'bsx_langrou', look: { head: 'furcap', hat: '#7a5a3a', body: 'leather', cloth: '#8a5a3a', hand: 'spear', back: 'bow' }, lines: ['祖上追太陽，我追狼。', '腳印是新的，牠走不遠。', '一頓吃三斤，才走得動雪地。'] },
  rf_yb_lamp: { m: ['danhu', 'hanyuan'], n: '點冰燈的', good: 'fs_candle', look: { head: 'hood', hat: '#8a4a3a', body: 'cloak', cloth: '#9a5a4a', hand: 'lantern' }, lines: ['水桶放一夜，燈殼就有了。', '天黑前得點完這一路。', '冰燈亮著，走夜路的就不慌。'] },
  rf_yb_ice: { m: ['danhu', 'hanyuan'], n: '背冰匠', good: 'dh_dongyu', look: { head: 'band', hat: '#4a7a9a', body: 'furcoat', cloth: '#5a7a8a', back: 'box' }, lines: ['湖心的冰最清，沒有氣泡。', '這塊要拿去雕一條龍。', '冰塊裡凍著魚的，另外算錢。'] },
  rf_yb_wine: { m: ['danhu', 'hanyuan'], n: '挑燒酒的', good: 'dh_jiu', look: { head: 'cap', hat: '#6a3a2a', body: 'vest', cloth: '#7a4a3a', back: 'pole' }, lines: ['擔子越挑越香，忍著不喝。', '北邊的酒，點得著火。', '到了營裡，罈底都不剩。'] },
  rf_yb_haul: { m: ['danhu', 'hanyuan'], n: '夸父腳夫', race: 'kuafu', prop: 'sled', good: 'salt', look: { head: 'topknot', body: 'furcoat', cloth: '#6a5a6a' }, lines: ['別人拉一橇，我拉兩橇。', '這一橇是鹽，村裡等著醃肉。', '坐上來？不行，我會走太快。'] },
  // 東山
  rf_yb_tea: { m: ['miaoqun', 'fusang'], n: '採茶姑娘', good: 'zd_cha', look: { head: 'douli', hat: '#c8b070', body: 'dress', cloth: '#5a8a6a', back: 'basket' }, lines: ['霧沒散的時候，茶葉最嫩。', '這一簍要趕在中午前下鍋。', '山歌？走上坡就唱不動了。'] },
  rf_yb_temple: { m: ['miaoqun', 'fusang'], n: '挑供品的', good: 'incense', look: { head: 'futou', hat: '#3a3a4a', body: 'gown', cloth: '#a8683a', back: 'pole' }, lines: ['一座廟一份，挑到最後一座天就黑了。', '老廟沒人了，香還是要上。', '供過的餅，分你也不要緊。'] },
  rf_yb_paper: { m: ['miaoqun', 'fusang'], n: '紙坊夥計', good: 'fsg_paper', look: { head: 'kerchief', hat: '#c8b890', body: 'apron', cloth: '#7a7a5a', back: 'pack' }, lines: ['紙怕濕，看到雲我就跑。', '書院一個月要用我們三百張。', '桑皮要在水裡睡七天。'] },
  rf_yb_mao: { m: ['miaoqun', 'fusang'], n: '毛民樵夫', race: 'maomin', good: 'wood_hard', look: { head: 'long', hair: '#6a4a30', body: 'vest', cloth: '#5a6a4a', back: 'bundle', hand: 'axe' }, lines: ['毛多，不怕山裡的露水。', '只砍倒下的，站著的有主人。', '毛民說話慢，樹聽得懂。'] },
  rf_yb_kelp: { m: ['miaoqun', 'fusang'], n: '曬海帶的', good: 'hwx_kelp', look: { head: 'band', hat: '#3a7a7a', skin: 3, body: 'short', cloth: '#3a6a6a', back: 'basket' }, lines: ['海帶曬乾了輕，走得快。', '東邊日頭早，一天能曬兩輪。', '燉湯放一片就鮮。'] },
  // 南山・北
  rf_yb_fox: { m: ['qingqiu', 'yanzhou', 'ganyuan'], n: '狐民貨郎', race: 'fox', good: 'nsa_guizhi', look: { head: 'pony', hair: '#b8622a', body: 'silk', cloth: '#8a4a6a', back: 'pole' }, lines: ['客官好眼光，光站著就貴氣。', '桂枝插瓶，香到後天。', '狐狸不騙人，只是話說得好聽。'] },
  rf_yb_coal: { m: ['yanzhou', 'ganyuan', 'qingqiu'], n: '推炭的', race: 'yanhuo', prop: 'cart', good: 'yzu_coal', look: { head: 'short', hair: '#c8482a', body: 'bare', dirty: 1 }, lines: ['厭火人推炭，不怕路上起火。', '黑的是炭，紅的是我。', '這車炭要送去打鐵的那家。'] },
  rf_yb_powder: { m: ['yanzhou', 'ganyuan'], n: '背火藥的', race: 'yanhuo', spd: .5, good: 'yzu_powder', look: { head: 'cap', hat: '#e0b040', hair: '#b8482a', body: 'leather', cloth: '#5a4a5a', back: 'box' }, lines: ['離我遠點抽煙，謝謝。', '走一步看一步，這行就是這樣。', '炸山用的，不是炸人的。'] },
  rf_yb_fletch: { m: ['qingqiu', 'yanzhou', 'ganyuan'], n: '白羽箭匠', good: 'gy2_arrow', look: { head: 'topknot', body: 'leather', cloth: '#8a8a9a', back: 'bow', hand: 'bundle' }, lines: ['左翅的羽和右翅的，不能混。', '箭桿要陰乾，急不得。', '一斤鵝羽做不到二十支。'] },
  rf_yb_osma: { m: ['qingqiu', 'ganyuan'], n: '賣桂酒的', good: 'qq2_wine', look: { head: 'bun', hair: '#4a3a3a', body: 'dress', cloth: '#c88a3a', hand: 'bundle' }, lines: ['去年的桂花，今年的酒。', '月亮圓的時候賣得最好。', '小口喝，後勁在路上等你。'] },
  // 南山・南
  rf_yb_cane: { m: ['zhaoyao', 'zhennan'], n: '扛蔗的', good: 'zn_candy', look: { head: 'turban', hat: '#7a9a4a', skin: 3, body: 'bare', back: 'bundle' }, lines: ['啃一節就不渴了。', '紅皮的甜，青皮的榨汁。', '蔗田裡藏過一窩小野豬。'] },
  rf_yb_fruit: { m: ['zhaoyao', 'zhennan'], n: '賣蕉的', good: 'nsb_jiao', look: { head: 'douli', hat: '#d8b860', skin: 3, body: 'short', cloth: '#6a8a3a', back: 'pole', hand: 'basket' }, lines: ['樹上熟的，一根頂三根。', '猴子跟了我半座山。', '剩下這幾根便宜賣。'] },
  rf_yb_herb: { m: ['zhaoyao', 'zhennan'], n: '走方藥婆', good: 'antidote', look: { head: 'turban', hat: '#5a3a6a', hair: '#a8a0a0', skin: 3, body: 'dress', cloth: '#4a3a5a', hand: 'cane', waist: 'gourd' }, lines: ['臉色發青，是吸了瘴。', '一顆含著，別吞。', '我走的路，比草藥認得的還多。'] },
  rf_yb_boat: { m: ['zhaoyao', 'zhennan'], n: '補船匠', good: 'hs2_rope', look: { head: 'band', hat: '#8a5a3a', skin: 3, body: 'vest', cloth: '#6a7a7a', hand: 'hammer' }, lines: ['船底三道漆，少一道都漏。', '繩子我自己搓的，拉得住一條船。', '木頭會說話，敲一敲就知道。'] },
  rf_yb_weave: { m: ['zhaoyao', 'zhennan'], n: '竹編匠', good: 'sack', look: { head: 'short', hair: '#3a3028', skin: 3, body: 'apron', cloth: '#8a7a4a', back: 'basket' }, lines: ['簍子、斗笠、蓆子，都是這雙手。', '篾削薄了才服貼。', '裝得下你的行囊，裝不下心事。'] },
  // 崑崙
  rf_yb_white: { m: ['kunlun', 'sanwei'], n: '白民茶客', race: 'baimin', prop: 'yak', good: 'sw3_tea', look: { head: 'long', body: 'cloak', cloth: '#5a6a9a', trim: '#e8e0d0' }, lines: ['牛認得茶路，我跟著牠走。', '雪線上的茶，一年只長一寸。', '頭髮是生來就白，不是愁的。'] },
  rf_yb_gem: { m: ['kunlun', 'sanwei'], n: '背玉石的', good: 'kl_jadebit', look: { head: 'braid', skin: 3, body: 'furcoat', cloth: '#4a7a5a', back: 'box' }, lines: ['好玉摸著像油。', '一背石頭，回去才知道有沒有玉。', '山給的，拿一塊要留一塊。'] },
  rf_yb_flag: { m: ['kunlun', 'sanwei'], n: '掛旗人', good: 'incense', look: { head: 'furcap', hat: '#4a86c8', skin: 3, body: 'cloak', cloth: '#a83a3a', hand: 'flag' }, lines: ['風每翻一次旗，就念一遍經。', '舊的旗不扯，讓它自己散。', '山口風大，正好。'] },
  rf_yb_goat: { m: ['kunlun', 'sanwei'], n: '白民牧人', race: 'baimin', prop: 'sheep', good: 'xam_chuan', look: { head: 'hood', hat: '#e0d8c8', body: 'leather', cloth: '#7a6a8a', hand: 'staff' }, lines: ['領頭的那隻叫小雪。', '羊說今晚有風，早點下山。', '白民跟羊說話，不用出聲。'] },
  rf_yb_soup: { m: ['kunlun', 'sanwei'], n: '挑熱湯的', good: 'soup_qh', look: { head: 'cap', hat: '#8a5a3a', body: 'apron', cloth: '#a86a4a', back: 'pole', hand: 'ladle' }, lines: ['罈子裹了三層氈，還燙著。', '上山的喝一碗，下山的也喝一碗。', '薑放得多，別嫌辣。'] },
  // 海外
  rf_yb_wing: { m: ['heishui', 'qigong', 'sanshen'], n: '羽民信差', race: 'yumin', spd: 2, good: 'gy2_goose', look: { head: 'band', hat: '#e8e0d0', body: 'vest', cloth: '#4a7ab8', waist: 'pouch' }, lines: ['飛不起來，跑得快也行。', '海那邊的信，今天要到。', '起風的日子，我一步頂兩步。'] },
  rf_yb_cog: { m: ['qigong', 'sanshen', 'heishui'], n: '修輪匠', race: 'qigong', prop: 'parts', good: 'qg_gear', look: { head: 'cap', hat: '#a87a3a', body: 'apron', cloth: '#5a5a6a', waist: 'keys' }, lines: ['齒輪差一齒，整車都鬧脾氣。', '別的不敢說，圓的我都會修。', '這一車零件，拼起來會走。'] },
  rf_yb_shell: { m: ['heishui', 'qigong', 'sanshen'], n: '挑貝的', good: 'hs2_clam', look: { head: 'kerchief', hat: '#d8a06a', skin: 3, body: 'dress', cloth: '#3a7a8a', back: 'pole' }, lines: ['貝殼響，是裡頭還有水。', '挑到市上，挑一擔回鹽。', '退潮一個時辰，手要快。'] },
  rf_yb_tea2: { m: ['heishui', 'qigong', 'sanshen'], n: '黑水茶商', good: 'hst_tea', look: { head: 'futou', hat: '#2a3a4a', body: 'gown', cloth: '#3a4a5a', back: 'pack' }, lines: ['黑水泡的茶，看著嚇人，喝著回甘。', '一餅茶換過三座島。', '船上顛一顛，茶更香。'] },
  rf_yb_net: { m: ['heishui', 'qigong', 'sanshen'], n: '背網的', good: 'hs2_rope', look: { head: 'band', hat: '#4a6a9a', skin: 3, body: 'bare', back: 'bundle', hand: 'pole' }, lines: ['網眼大，小魚放回去長大。', '風向變了，今晚不出海。', '這張網，我爺爺也補過。'] }
};
for (const id in YB_FOLK) {
  const k = YB_FOLK[id]; k.look = RF_LK(k.look); RF_KINDS[id] = k;
  DEF[id] = { id, n: k.n, role: '過路的人', job: 'drifter', temper: 'frank', lvl: 2, look: k.look, lookAsIs: 1, pos: [0, 0], sched: [[0, 0, 0, 0]], lines: k.lines, rf: 1 };
  AFF_GIFT[id] = GIFT_JOB.drifter; if (k.race) xoSet(id, k.race);
}
// 跟他買一樣：價錢是東西的本價加三成
const ybGoodP = (id) => Math.max(1, Math.ceil(ITEMS[YB_FOLK[id].good].v * 1.3));
HB.yb_buy = ['ui_coin', '買一樣'];
WK_TALK.push((e) => { const k = e.rf && YB_FOLK[e.def]; if (!k) return []; const p = ybGoodP(e.def); return [{ act: 'yb_buy', label: `買${ITEMS[k.good].n}`, extra: e.rf.sold ? '只讓這一份' : P.gold < p ? '銀兩不夠' : `${p} 兩`, dis: !!e.rf.sold || P.gold < p }]; });
WK_ON.yb_buy = function (e) {
  const k = YB_FOLK[e.def], p = ybGoodP(e.def); if (e.rf.sold || P.gold < p) return;
  P.gold -= p; e.rf.sold = 1; addItem(k.good, 1); this.line = '拿好，趁新鮮。'; log(`你跟${k.n}買了一份${ITEMS[k.good].n}，${p} 兩。`, 'good'); endTurn();
};
