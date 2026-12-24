'use strict';
/* V2-9B 外區野外：會變的地點、路上的事、主打地點（docs/specs/batch48/b48_9B.md）。擺設的圖在 art_dyn2.js，過路的人在 road_folk2.js。
 * 六區各四種地點、三件事、一處主打。地圖一格不改：每張圖預先挑好空位（YB_SLOT，五格寬三格高都是空地、不在路上），擺設走 dyn.js 的 dynSync 放上、收掉。
 * 地點分兩種：平常的照天擲（一天三成，擺三到六天），走進圖時把沒來的那幾天補算；now 的只在那個時辰、天氣、季節才有，過了就收。
 * 擲骰都用 wr（圖＋日子的雜湊），讀檔重來一樣。存檔在 S.yb，用到才建；舊存檔沒有這一格，照樣讀。
 * 自動測試（ACT_FAST）不自己生，window.DYN2_TEST 打開；ybPut(種類, 圖, 第幾個空位)、ybEvPut(事) 直接放一個。 */

const ybLive = () => !window.ACT_FAST || !!window.DYN2_TEST;
const YB_REG = { danhu: 'bei', hanyuan: 'bei', miaoqun: 'dong', fusang: 'dong', qingqiu: 'nan', yanzhou: 'nan', ganyuan: 'nan', zhaoyao: 'nan2', zhennan: 'nan2', kunlun: 'kun', sanwei: 'kun', heishui: 'hai', qigong: 'hai', sanshen: 'hai' };
const YB_TOWN = { bei: 'zhenbei', dong: 'zhendong', nan: 'zhennan', nan2: 'zhennan' };   // 崑崙、海外沒有自己的鎮：好事算在破曉的聲望
// 空位：[x, y, 標記]；w 水邊、b 海邊
const YB_SLOT = {
  danhu: [[80, 61], [26, 28], [62, 39], [49, 74]], hanyuan: [[48, 70], [62, 50], [85, 43], [102, 62]],
  miaoqun: [[75, 27], [74, 46], [88, 71], [25, 46, 'w']], fusang: [[95, 29], [33, 35], [55, 61], [91, 49]],
  qingqiu: [[89, 33], [50, 48], [61, 68], [17, 40]], yanzhou: [[72, 39], [5, 34], [100, 9]], ganyuan: [[58, 29], [46, 57], [68, 63], [48, 75]],
  zhaoyao: [[15, 46], [56, 19], [74, 26], [46, 28]], zhennan: [[9, 24], [89, 62], [26, 44]],
  kunlun: [[53, 70], [64, 44], [93, 51], [69, 59]], sanwei: [[102, 36], [22, 46], [78, 62], [93, 22]],
  heishui: [[10, 65, 'b'], [25, 74, 'b']], qigong: [[102, 34, 'b'], [85, 56], [47, 55], [56, 66]], sanshen: [[82, 27], [29, 25], [18, 24, 'b'], [30, 56]]
};
const YBN = { p: .3, cap: 3, back: 6, life: [3, 6], cool: 5, nowP: .6, evP: .45, evHrs: [8, 16], evEnd: 18, evGap: 3, rest: 12, see: 8, show: 180 };
const YB_LK = (o) => Object.assign({ hair: '#2e2620', skin: 2, pants: '#3a3430' }, o);

/* ---------- 選項（地點、事、主打共用） ----------
 * l 名字、s 圓鈕上兩個字、ic 圖示、mins 花多久、gold 付多少、give [東西, 幾個]、p 成數（屬性＋本事，'talk' 是說服）、get [[東西, 幾個]…]、maybe [機會, 東西]
 * fat／sat／cold 疲累、飽食、寒意的增減，rep 名聲、xp [本事, 幾點]、f 另外的事（回一句話）、t 做完那一句、miss 沒成那一句、say 他說的、max 幾次（預設一次）、who 要人在才有、end 做了事情就了結 */
const YB_KIND = {
  /* 北山 */
  ice: { r: 'bei', n: '冰釣洞', ssn: [3], o: [[-1, 0, 'YB_ICEHOLE'], [2, 0, 'YB_BUCKET']], t: '冰面鑿開一個圓洞，釣線垂進黑水裡。',
    npc: { n: '冰釣客', role: '湖上的', race: 'kuafu', at: [1, 1], look: { head: 'furcap', hat: '#6a5a4a', body: 'furcoat', cloth: '#5a6a7a', hand: 'rod' }, lines: ['「噓，魚在底下。」', '「冰厚三尺才敢坐。」', '「線一沉就提，別猶豫。」'] },
    opts: [{ l: '釣一會', s: '冰釣', ic: 'dh_zun', mins: 60, p: { b: .55, a: 'xin' }, get: [['dh_zun', 2]], cold: 6, max: 2, t: '線一沉，你提上來兩條冰鱒。', miss: '坐了半天，只釣到一身寒氣。' },
      { l: '買凍魚', s: '買魚', ic: 'dh_dongyu', gold: 13, get: [['dh_dongyu', 1]], who: 1, max: 2, say: '拿好，凍得跟石頭一樣。', t: '你買了一條凍魚。' }] },
  igloo: { r: 'bei', n: '雪屋', ssn: [2, 3], o: [[-1, 0, 'YB_IGLOO']], t: '雪磚一圈一圈疊上去，裡頭留著火，誰路過都能進去歇。',
    opts: [{ l: '進去歇一歇', mins: 60, fat: -22, cold: -40, max: 2, t: '你在火邊坐了一會兒，手腳都暖了。' }, { l: '補幾塊雪磚', mins: 30, rep: 1, xp: ['fuz', 3], t: '你把漏風的那一邊補好了，下一個人會暖和些。' }] },
  rack: { r: 'bei', n: '獵人的肉架', o: [[-1, 0, 'YB_RACK']], t: '一條一條的肉掛在風口，底下燻著細煙。',
    npc: { n: '守架獵戶', role: '燻肉的', at: [2, 0], look: { head: 'furcap', hat: '#7a5a3a', body: 'leather', cloth: '#7a4a32', waist: 'knife' }, lines: ['「煙要細，火不能大。」', '「夜裡得守著，狼鼻子靈。」', '「抹過鹽的，放一冬都不壞。」'] },
    opts: [{ l: '幫忙翻肉', s: '翻肉', ic: 'meat', mins: 30, get: [['bsx_langrou', 2]], xp: ['peng', 4], who: 1, say: '手腳俐落，這兩塊拿去。', t: '你把肉條一一翻面，分到兩塊狼肉。' },
      { l: '拿鹽換肉', s: '換肉', ic: 'salt', give: ['salt', 2], get: [['bsx_langrou', 4]], who: 1, say: '正缺鹽，多給你一塊。', t: '兩包鹽換了四塊狼肉。' }] },
  lamp: { r: 'bei', n: '冰燈', now: 1, hrs: [18, 5], o: [[-2, 0, 'YB_ICELAMP', 0], [0, 0, 'YB_ICELAMP', 1], [2, 0, 'YB_ICELAMP', 2]], t: '水桶凍出來的冰殼，裡頭點一截燭，一路亮過去。',
    opts: [{ l: '點上一盞', give: ['fs_candle', 1], rep: 1, fat: -6, t: '你添了一截燭，冰殼一下子亮了，路過的人都放慢腳步。' }, { l: '坐著看一會', mins: 30, fat: -12, t: '燈影在雪上晃，你看著看著，肩膀鬆了下來。' }] },
  /* 東山 */
  tea: { r: 'dong', n: '採茶棚', ssn: [0, 1], o: [[-1, 0, 'YB_TEASHED'], [2, 1, 'YB_TRAY']], t: '竹棚底下攤著剛採的嫩葉，滿棚清香。',
    npc: { n: '採茶婦', role: '茶山的', race: 'maomin', at: [1, 1], look: { head: 'kerchief', hat: '#5a8a5a', hair: '#5a4030', body: 'apron', cloth: '#5a7a6a', hand: 'basket' }, lines: ['「只採兩葉一心。」', '「日頭一高，葉子就老了。」', '「茶青不能壓，要攤開。」'] },
    opts: [{ l: '幫忙採茶', s: '採茶', ic: 'se_tea', mins: 60, get: [['zd_cha', 2]], xp: ['cai', 4], who: 1, say: '手挺輕的，這兩包拿去喝。', t: '你採了一小簍嫩葉，換到兩包雲霧茶。' },
      { l: '買一包茶', s: '買茶', ic: 'zd_cha', gold: 6, get: [['zd_cha', 1]], max: 3, who: 1, say: '今早才焙的。', t: '你買了一包雲霧茶。' }] },
  raft: { r: 'dong', n: '竹筏渡', m: ['miaoqun'], tag: 'w', o: [[-1, 0, 'YB_RAFT']], t: '十來根毛竹綁成的筏子，有兩道篾已經鬆了。',
    npc: { n: '撐筏人', role: '渡口的', at: [1, 1], look: { head: 'douli', hat: '#a8885a', skin: 3, body: 'short', cloth: '#4a6a7a', hand: 'pole' }, lines: ['「水急的日子不開渡。」', '「竹子浮，人心就定。」', '「對岸的廟，香火還沒斷。」'] },
    opts: [{ l: '幫忙綁竹篾', s: '綁篾', ic: 'hs2_rope', mins: 30, get: [['ds_bamboo', 4]], xp: ['fuz', 4], who: 1, say: '綁得比我緊！剩的竹子你拿去。', t: '你把鬆掉的篾重新綁好，拿到四根箭竹。' },
      { l: '搭筏玩一趟', s: '搭筏', ic: 'ui_explore', gold: 2, mins: 30, fat: -15, who: 1, say: '坐穩囉。', t: '筏子在水上轉了一圈，風裡都是竹子的味道。' }] },
  lion: { r: 'dong', n: '霧裡的石敢當', now: 1, sky: /fog/, o: [[0, 0, 'YB_GANDANG']], t: '石頭刻的獅臉，起霧才看得出它睜著眼。',
    opts: [{ l: '擦石讀字', mins: 30, xp: ['tan', 5], f: () => ybTell('石背刻著一張小小的路圖。'), t: '你擦掉青苔。' }, { l: '上一炷香', give: ['incense', 1], cold: -10, fat: -10, t: '香煙沒有散，繞著石頭轉了一圈，你心裡踏實了些。' }] },
  paper: { r: 'dong', n: '曬紙坪', now: 1, hrs: [8, 17], sky: /clear|overcast/, o: [[-1, 0, 'YB_PAPER']], t: '剛抄好的桑皮紙一張一張晾著，風一吹像一排浪。',
    npc: { n: '抄紙匠', role: '紙坊的', at: [2, 0], look: { head: 'band', hat: '#8a7a5a', body: 'apron', cloth: '#8a8a6a' }, lines: ['「紙最怕一場急雨。」', '「揭紙要一口氣。」', '「桑皮打爛了，才肯聽話。」'] },
    opts: [{ l: '幫忙收紙', s: '收紙', ic: 'fsg_paper', mins: 30, get: [['fsg_paper', 2]], xp: ['fuz', 3], who: 1, say: '一張都沒破，這兩張給你。', t: '你順著風把紙一張張揭下來，分到兩張。' },
      { l: '買桑皮紙', s: '買紙', ic: 'fsg_paper', gold: 7, get: [['fsg_paper', 1]], max: 3, who: 1, say: '寫符寫信都好用。', t: '你買了一張桑皮紙。' }] },
  /* 南山北 */
  char: { r: 'nan', n: '燒炭窯', o: [[-1, 0, 'YB_CHAR'], [2, 1, 'YB_LOGS']], t: '土窯封得只剩一個火口，煙從頂上慢慢冒。',
    npc: { n: '燒炭漢', role: '窯上的', race: 'yanhuo', at: [1, 1], look: { head: 'short', hair: '#b8482a', body: 'vest', cloth: '#5a4a42', dirty: 1 }, lines: ['「煙白了封口，煙青了開窯。」', '「厭火人燒炭，不用扇子。」', '「好炭敲起來有鐵聲。」'] },
    opts: [{ l: '幫忙看火', s: '看火', ic: 'flame', mins: 60, p: { b: .6, a: 'xin', f: 'jian' }, get: [['yzu_coal', 4]], who: 1, say: '火候剛好！這幾塊給你。', t: '你守到煙色轉青才封口，分到四塊黑炭。', miss: '開窯一看，燒過頭了，全成了灰。' },
      { l: '買一簍炭', s: '買炭', ic: 'yzu_coal', gold: 7, get: [['yzu_coal', 3]], max: 2, who: 1, say: '耐燒，煙少。', t: '你買了三塊黑炭。' }] },
  spring: { r: 'nan', n: '溫泉眼', ssn: [2, 3], o: [[-1, 0, 'YB_SPRING']], t: '石頭圍出來的一池熱水，白煙直往上冒。',
    opts: [{ l: '泡一泡腳', mins: 30, fat: -25, cold: -50, max: 2, t: '熱氣從腳底一路竄上來，走了一天的酸全化開了。' }, { l: '清掉落葉', mins: 30, rep: .5, get: [['herb_zx', 2]], t: '你把池邊理乾淨，順手摘了兩株長在熱氣裡的止血草。' }] },
  fox: { r: 'nan', n: '石狐小龕', now: 1, hrs: [19, 5], o: [[0, 0, 'YB_FOX']], t: '小小的石龕裡蹲著一隻白狐，脖子上圍著紅布。',
    opts: [{ l: '供一壺酒', give: ['wine', 1], get: [['nsa_guizhi', 3]], t: '你一轉身，酒壺空了，龕前多了三枝桂花。' }, { l: '供一塊餅', give: ['bread', 1], f: () => ybTell('草裡有誰輕輕笑了一聲，往前頭跑了幾步。'), t: '' }] },
  boar: { r: 'nan', n: '野靶場', o: [[-1, 0, 'YB_BOAR']], t: '稻草紮的野豬，肚子上畫著紅圈，插著半支箭。',
    npc: { n: '看靶的', role: '白羽箭坊', at: [2, 1], look: { head: 'band', hat: '#c2402e', body: 'leather', cloth: '#6a5a4a', hand: 'bow' }, lines: ['「三箭，中紅圈算你贏。」', '「風從左邊來，記著。」', '「豬不會跑，可是人會手抖。」'] },
    opts: [{ l: '比三箭', s: '比箭', ic: 'w_bow', gold: 3, mins: 10, p: { b: .4, a: 'shen', f: 'gong' }, get: [['gy2_arrow', 4]], max: 3, xp: ['gong', 4], who: 1, say: '三箭都進紅圈！', t: '你贏了四支白羽箭。', miss: '最後一箭扎在豬屁股上，看靶的笑彎了腰。' },
      { l: '撿場邊的箭', s: '撿箭', ic: 'gy2_arrow', mins: 30, get: [['gy2_arrow', 1]], who: 1, say: '草裡那支歸你。', t: '你在草裡翻出一支還能用的白羽箭。' }] },
  /* 南山南 */
  sugar: { r: 'nan2', n: '熬糖棚', ssn: [2, 3], o: [[-1, 0, 'YB_SUGAR'], [2, 0, 'YB_CANE']], t: '大鍋裡的蔗汁熬成了琥珀色，咕嘟咕嘟冒泡。',
    npc: { n: '熬糖匠', role: '蔗農', at: [1, 1], look: { head: 'turban', hat: '#d8a848', skin: 3, body: 'apron', cloth: '#a8603a', hand: 'ladle' }, lines: ['「一停手，底就焦了。」', '「拉得出絲，才叫糖。」', '「甜味會引熊，夜裡要熄火。」'] },
    opts: [{ l: '幫忙絞蔗', s: '絞蔗', ic: 'se_candy', mins: 60, get: [['zn_candy', 4]], xp: ['peng', 4], who: 1, say: '力氣真大！剛起鍋的，小心燙。', t: '你推了一個小時的石絞，分到四塊桂花糖。' },
      { l: '買熱糖', s: '買糖', ic: 'zn_candy', gold: 3, get: [['zn_candy', 1]], sat: 5, max: 3, who: 1, say: '趁軟吃。', t: '你買了一塊桂花糖。' }] },
  hut: { r: 'nan2', n: '瘴邊藥寮', o: [[-1, 0, 'YB_MEDHUT']], t: '四根短腳撐起的小寮，簷下掛滿草藥，過瘴的人都來這裡歇。',
    npc: { n: '藥婆', role: '寮裡的', at: [2, 0], look: { head: 'bun', hair: '#b8b0a8', skin: 3, body: 'dress', cloth: '#5a4a7a', hand: 'pipe' }, lines: ['「霧色發綠，就別走。」', '「苦的才管用。」', '「葫蘆裡那種，不賣外人。」'] },
    opts: [{ l: '幫忙切藥', s: '切藥', ic: 'herb_zx', mins: 60, get: [['zy_zhuyu', 1]], xp: ['yao', 5], who: 1, say: '切得勻。這株祝餘你收著，吃了不餓。', t: '你切了一個小時的藥，得到一株祝餘草。' },
      { l: '買解毒丸', s: '買藥', ic: 'antidote', gold: 14, get: [['antidote', 1]], max: 2, who: 1, say: '進瘴地前先含著。', t: '你買了一顆解毒丸。' }] },
  banyan: { r: 'nan2', n: '歇腳榕', o: [[0, 0, 'YB_BANYAN'], [2, 1, 'YB_BENCH']], t: '老榕樹垂著一地的鬚根，樹蔭蓋得住半隊人。',
    npc: { n: '歇腳行商', role: '過路的', at: [-1, 1], look: { head: 'cap', hat: '#5a5a7a', body: 'vest', cloth: '#7a6a4a', back: 'pack' }, lines: ['「這樹比鎮還老。」', '「坐著坐著就不想走了。」', '「紅布是許願的，別扯。」'] },
    opts: [{ l: '樹下歇一歇', s: '歇腳', ic: 'bedroll', mins: 30, fat: -18, max: 2, t: '風穿過氣根，你靠著樹幹打了個盹。' }, { l: '聽他說路上的事', s: '打聽', ic: 'ui_rumor', mins: 10, who: 1, f: (s, e) => { const r = rumorNew(); const t = r ? r.text : ybTell('他往前頭指了指。'); if (e) say(e, t); return t; }, t: '' }] },
  fly: { r: 'nan2', n: '螢火坡', now: 1, ssn: [1], hrs: [19, 4], o: [[-1, 0, 'YB_FIREFLY']], t: '草叢裡一閃一閃，像掉了一地的星。',
    opts: [{ l: '撲螢火蟲', mins: 30, p: { b: .6, a: 'shen' }, get: [['se_firefly', 3]], max: 2, t: '你攏住了三隻，指縫裡透著光。', miss: '牠們一哄而散，飛到樹梢去了。' }, { l: '躺下來看', mins: 30, fat: -18, t: '你躺在草坡上，分不清哪些是星星。' }] },
  /* 崑崙 */
  jade: { r: 'kun', n: '採玉人的營', o: [[-1, 0, 'YB_JADE'], [2, 0, 'YB_SIEVE']], t: '氈帳前堆著河裡撈上來的石頭，有幾塊透著綠。',
    npc: { n: '採玉人', role: '河床上的', at: [1, 1], look: { head: 'furcap', hat: '#8a6a4a', skin: 3, body: 'furcoat', cloth: '#5a7a6a', waist: 'pouch' }, lines: ['「赤腳踩，比眼睛準。」', '「玉是涼的，石頭是冰的。」', '「水退那幾天最忙。」'] },
    opts: [{ l: '幫忙篩石', s: '篩石', ic: 'kl_jadebit', mins: 60, get: [['kl_jadebit', 1]], maybe: [.35, 'kl_jadebit'], xp: ['kuang', 5], who: 1, say: '眼力不錯，碎的歸你。', t: '你從沙裡挑出一點玉屑。' },
      { l: '買玉屑', s: '買玉', ic: 'kl_jadebit', gold: 12, get: [['kl_jadebit', 1]], max: 2, who: 1, say: '鑲刀柄正好。', t: '你買了一包玉屑。' }] },
  wind: { r: 'kun', n: '風馬旗陣', o: [[-1, 0, 'YB_WIND']], t: '五色的旗一串一串拉在風口，響個不停。',
    opts: [{ l: '掛上一串旗', mins: 10, gold: 2, rep: .5, fat: -5, t: '你把自己那一串繫上去，風立刻接了過去。' }, { l: '看旗聽風', mins: 10, xp: ['tan', 3], max: 9, f: () => `看這風向，明天${ybTomorrow()}。`, t: '' }] },
  star: { r: 'kun', n: '觀星台', now: 1, hrs: [20, 4], sky: /clear/, o: [[-1, 0, 'YB_STAR']], t: '圓石台上架著一座銅環儀，環環相套，轉一圈就對上一顆星。',
    opts: [{ l: '對星認路', mins: 30, p: { b: .55, a: 'wu', f: 'tan' }, max: 2, xp: ['tan', 8], f: () => ybTell('星位和山頭對上了。', 1), t: '', miss: '你把環轉到底，北斗還是歪的。' }, { l: '靜靜看天', mins: 30, fat: -15, t: '天河從這頭流到那頭，你忘了冷。' }] },
  stove: { r: 'kun', n: '雪線茶灶', now: 1, sky: /snow|blizzard/, o: [[-1, 0, 'YB_STOVE']], t: '石頭擋著風，銅壺蹲在火上，雪落到半空就化了。',
    npc: { n: '煮茶人', role: '雪線上的', race: 'baimin', at: [1, 1], look: { head: 'long', body: 'cloak', cloth: '#7a8aa8', trim: '#e8e0d0', hand: 'ladle' }, lines: ['「雪大，先喝一碗。」', '「山裡的規矩，火邊不問來路。」', '「壺底那一口最暖。」'] },
    opts: [{ l: '喝一碗雪茶', s: '喝茶', ic: 'tea', mins: 10, cold: -45, fat: -12, sat: 5, max: 2, who: 1, say: '慢點喝，燙。', t: '一碗下去，指尖都熱了。' }, { l: '添柴', s: '添柴', ic: 'wood', give: ['wood', 3], get: [['sw3_tea', 1]], rep: .5, who: 1, say: '難得。這包帶著上路。', t: '你添了三根柴，得到一包三危雪茶。' }] },
  /* 海外 */
  shell: { r: 'hai', n: '曬貝場', now: 1, hrs: [8, 17], sky: /clear/, o: [[-1, 0, 'YB_SHELL']], t: '竹蓆上排滿撬開的貝，海風一吹又鹹又甜。',
    npc: { n: '曬貝婦', role: '海邊的', at: [2, 0], look: { head: 'kerchief', hat: '#d88a5a', skin: 3, body: 'dress', cloth: '#4a8a8a', hand: 'basket' }, lines: ['「翻一面，喝口水，再翻一面。」', '「海鳥來了，替我趕一下！」', '「珠子？十年遇過兩顆。」'] },
    opts: [{ l: '幫忙翻貝', s: '翻貝', ic: 'hs2_clam', mins: 30, get: [['hs2_clam', 2]], maybe: [.06, 'hs2_pearl'], xp: ['cai', 3], who: 1, say: '這兩個大的給你。', t: '你把整蓆的貝翻了一遍，得到兩個黑水蚌。' },
      { l: '買海藻', s: '買藻', ic: 'hwx_kelp', gold: 3, get: [['hwx_kelp', 1]], max: 3, who: 1, say: '煮湯鮮得很。', t: '你買了一把海藻。' }] },
  wreck: { r: 'hai', n: '擱淺的船板', tag: 'b', o: [[-1, 0, 'YB_WRECK']], t: '不知哪條船的半邊肚子，一隻螃蟹從縫裡往外看。',
    opts: [{ l: '拆下好木頭', mins: 60, get: [['wood_hard', 3]], xp: ['fuz', 3], t: '你拆下三塊泡過鹽水的硬木。' }, { l: '翻船板底下', mins: 30, get: [['hs2_rope', 2]], maybe: [.4, 'rust_box'], t: '船板底下壓著兩捲船繩，螃蟹氣呼呼地走了。' }] },
  mech: { r: 'hai', n: '機括試驗場', m: ['qigong', 'sanshen'], o: [[-1, 0, 'YB_MECH']], t: '木軌上架著一隻機關鳥，齒輪喀喀地轉。',
    npc: { n: '機括匠', role: '試機的', race: 'qigong', at: [2, 0], look: { head: 'band', hat: '#8a6a3a', body: 'leather', cloth: '#6a5a4a', hand: 'hammer' }, lines: ['「這次一定飛得起來。」', '「別站在軌道前面！」', '「第十七隻了，前十六隻在海裡。」'] },
    opts: [{ l: '幫忙上油', s: '上油', ic: 'veg_oil', give: ['veg_oil', 1], get: [['qg_gear', 2]], who: 1, say: '順了！多的齒輪拿去。', t: '齒輪一下子安靜了，你得到兩個齒輪。' },
      { l: '拉弦試飛', s: '試飛', ic: 'qg_ic_cog', mins: 10, p: { b: .5, a: 'ling' }, get: [['qg_gear', 1]], max: 2, xp: ['fuz', 4], who: 1, say: '飛了！飛了！', t: '機關鳥拍了七下翅膀，停在匠人頭上。', miss: '機關鳥衝出軌道，一頭栽進沙裡。' }] },
  tide: { r: 'hai', n: '藍潮灘', now: 1, tag: 'b', hrs: [19, 5], o: [[-1, 0, 'YB_TIDE']], t: '退潮留下的一窪水，手一攪就亮起藍光。',
    opts: [{ l: '攪亮潮水', mins: 10, fat: -10, t: '藍光從指尖散開，一圈一圈，像把星星攪碎了。' }, { l: '摸墨鱗魚', mins: 30, p: { b: .55, a: 'shen' }, get: [['hs2_inkfish', 2]], max: 2, t: '你順著光摸到兩條墨鱗魚。', miss: '魚尾一甩，潑了你一臉光。' }] }
};
// 路上的事：o 擺設（[物件, 樣子]）、npc 沒有的是沒人的；opts 裡 end 做了就了結
const YB_EV = {
  sled: { r: 'bei', n: '雪橇陷雪', ssn: [2, 3, 0], o: ['YB_SLED'], t: '一邊的滑木整條埋進雪裡。', npc: { n: '拉橇的', role: '送貨的', look: { head: 'hood', hat: '#7a4a3a', body: 'furcoat', cloth: '#7a5a4a' }, lines: ['「搭把手？一個人推不動。」'] },
    opts: [{ l: '一起推', s: '推橇', ic: 'hst_crate', mins: 10, p: { b: .5, a: 'li' }, fat: 6, rep: 1, get: [['dh_dongyu', 1]], end: 1, say: '出來了！這條魚你拿著。', t: '雪橇一下子滑了出來，他塞給你一條凍魚。', miss: '滑木動了動，又陷了回去。', max: 9 }, { l: '墊兩根柴', s: '墊柴', ic: 'wood', give: ['wood', 2], rep: 1, get: [['dh_dongyu', 1]], end: 1, say: '聰明！', t: '柴一墊，雪橇自己就出來了，他謝了你一條凍魚。' }] },
  deer: { r: 'bei', n: '獵戶分肉', o: ['YB_DEER'], t: '樹枝架上掛著一條鹿腿，旁邊是葉子包好的肉。', npc: { n: '分肉獵戶', role: '村裡的', race: 'kuafu', look: { head: 'band', hat: '#8a3a2a', body: 'leather', cloth: '#6a4a3a', back: 'bow' }, lines: ['「村裡一戶一份，還差幾包沒綁。」'] },
    opts: [{ l: '幫忙包肉', s: '包肉', ic: 'meat', mins: 30, rep: 1, get: [['bsx_langrou', 2]], end: 1, say: '見者有份！', t: '你幫著把肉包好，也分到兩塊。' }, { l: '買一份', s: '買肉', ic: 'ui_coin', gold: 8, get: [['bsx_langrou', 2]], end: 1, say: '好，算你便宜。', t: '你買了兩塊狼肉。' }] },
  snow: { r: 'bei', n: '大雪共棚', sky: /snow|blizzard/, o: ['YB_SHELTER', 1], t: '油布棚裡擠著火和人，雪從三面飄。', npc: { n: '避雪腳夫', role: '過路的', look: { head: 'hood', hat: '#4a5a6a', body: 'cloak', cloth: '#5a6a7a' }, lines: ['「進來進來，擠一擠就暖了。」'] },
    opts: [{ l: '擠一擠取暖', s: '取暖', ic: 'flame', mins: 30, cold: -45, fat: -10, end: 1, say: '雪小了再走。', t: '你們肩挨著肩烤火，手腳都暖了。' }, { l: '分他一碗燒酒', s: '分酒', ic: 'dh_jiu', give: ['dh_jiu', 1], cold: -60, rep: 1.5, get: [['soup_qh', 1]], end: 1, say: '好酒！這包驅寒的你帶著。', t: '一碗酒分著喝，他回了你一包驅寒湯。' }] },
  bam: { r: 'dong', n: '倒竹擋路', o: ['YB_FALL'], t: '一大叢竹子連根翻倒，枝葉伸到路上。', npc: { n: '挑擔貨郎', role: '過不去的', look: { head: 'douli', hat: '#a8885a', body: 'short', cloth: '#6a7a5a', back: 'pole', hand: 'cane' }, lines: ['「我這擔子寬，擠不過去。」'] },
    opts: [{ l: '劈開竹子', s: '劈竹', ic: 'ds_bamboo', mins: 30, fat: 6, rep: 1, get: [['ds_bamboo', 5]], end: 1, say: '好刀法！竹子你都拿去。', t: '路清出來了，你收了五根箭竹。' }, { l: '幫他抬擔子', s: '抬擔', ic: 'bag', mins: 10, p: { b: .6, a: 'li' }, rep: 1, end: 1, max: 9, say: '過來了過來了，多謝！', t: '你們一前一後，把擔子抬了過去。', miss: '擔子卡在竹枝中間，又退了回來。' }] },
  rain: { r: 'dong', n: '遇雨共棚', sky: /rain|downpour/, o: ['YB_SHELTER', 0], t: '兩根竿子撐起一塊油布，底下是乾的。', npc: { n: '避雨書生', role: '趕路的', look: { head: 'topknot', body: 'gown', cloth: '#6a7aa8', hand: 'book', back: 'pack' }, lines: ['「雨聲正好，坐一會兒？」'] },
    opts: [{ l: '聽他念一段', s: '聽書', ic: 'ui_codex', mins: 30, fat: -14, cold: -10, xp: ['shuo', 5], end: 1, say: '這一段寫的就是雨。', t: '他念書，雨打著拍子，你歇夠了腳。' }, { l: '分他一塊餅', s: '分餅', ic: 'bread', give: ['bread', 1], rep: 1, get: [['fsg_paper', 2]], end: 1, say: '無以為報，這兩張紙請收下。', t: '你們分了一塊餅，他送你兩張桑皮紙。' }] },
  box: { r: 'dong', n: '掉了的供盒', o: ['YB_LOST'], t: '包袱裡是一只漆供盒，寫著「廟裡用」。', opts: [{ l: '送回附近的廟', mins: 60, rep: 2, get: [['incense', 3]], end: 1, t: '廟祝翻來覆去道謝，包了三炷香給你。' }, { l: '自己收著', get: [['se_tea', 2]], rep: -1, end: 1, t: '盒裡是兩包春茶，你收進了行囊。' }] },
  rock: { r: 'nan', n: '落石擋路', o: ['YB_ROCKS'], t: '坡上滾下來的石頭堆到了路邊。', npc: { n: '修路漢', role: '鏟石的', race: 'yanhuo', look: { head: 'band', hat: '#5a4a3a', hair: '#b8482a', body: 'vest', cloth: '#8a5a42', hand: 'hoe' }, lines: ['「搬到天黑也搬不完。」'] },
    opts: [{ l: '一起搬', s: '搬石', ic: 'hyn_stone', mins: 60, fat: 10, rep: 1.5, get: [['yzu_coal', 3]], end: 1, say: '總算能走車了。', t: '石頭搬開了，他分你三塊黑炭。' }, { l: '用火藥炸開', s: '炸開', ic: 'yzu_powder', give: ['yzu_powder', 1], rep: 2, get: [['yzu_coal', 3], ['kl_jadebit', 1]], end: 1, say: '痛快！石頭裡還有東西。', t: '轟的一聲，石頭碎了一地，裡頭竟夾著玉屑。' }] },
  fire: { r: 'nan', n: '商隊烤火', o: ['YB_STOVE'], t: '商隊停在路邊歇腳，壺裡煮著肉湯。', npc: { n: '商隊領頭', role: '跑商的', race: 'fox', look: { head: 'pony', hair: '#a8582a', body: 'silk', cloth: '#a8483a' }, lines: ['「坐，湯快好了。」'] },
    opts: [{ l: '坐下喝湯', s: '喝湯', ic: 'soup_qh', mins: 30, sat: 20, fat: -12, cold: -20, end: 1, say: '出門在外，添雙筷子而已。', t: '你喝了一大碗肉湯。' }, { l: '拿酒來喝', s: '喝酒', ic: 'wine', give: ['wine', 1], sat: 20, fat: -15, rep: 1, end: 1, f: () => ybTell('領頭的喝開了，把這一帶的好去處全說了。', 1), t: '' }] },
  goose: { r: 'nan', n: '鵝群佔路', o: ['YB_GEESE'], t: '幾隻大白鵝伸長了脖子，誰來都不讓。', npc: { n: '趕鵝的', role: '追得直喘', look: { head: 'douli', hat: '#c8a868', body: 'short', cloth: '#7a8a5a', hand: 'cane' }, lines: ['「牠們不聽我的……」'] },
    opts: [{ l: '張開手慢慢趕', s: '趕鵝', ic: 'xmi_scare', mins: 10, p: { b: .55, a: 'ling' }, rep: 1, get: [['gy2_goose', 4]], end: 1, max: 9, say: '回家了回家了！', t: '鵝排成一列走了，他謝了你四根鵝羽。', miss: '領頭的鵝追著你跑了半圈。' }, { l: '撒餅屑引開', s: '引開', ic: 'bread', give: ['bread', 1], rep: 1, get: [['gy2_goose', 4]], end: 1, say: '還是你有辦法。', t: '鵝跟著餅屑走了，他謝了你四根鵝羽。' }] },
  cart: { r: 'nan2', n: '果車翻了', o: ['XP_CART', 1], t: '果子滾了一地，有的已經滾進草裡。', npc: { n: '賣果的', role: '蹲著撿果', look: { head: 'turban', hat: '#5a7a4a', skin: 3, body: 'apron', cloth: '#a8783a' }, lines: ['「別踩、別踩！還能賣的！」'] },
    opts: [{ l: '幫忙撿', s: '撿果', ic: 'nsb_jiao', mins: 30, rep: 1, get: [['nsb_jiao', 3]], end: 1, say: '這幾根給你吃！', t: '你把果子一顆顆撿回車上，分到三根芭蕉。' }, { l: '買下磕傷的', s: '買果', ic: 'ui_coin', gold: 5, rep: 1, get: [['nsb_jiao', 5]], end: 1, say: '你真是好人。', t: '你買下五根磕傷的芭蕉。' }] },
  flood: { r: 'nan2', n: '水漫了路', sky: /rain|downpour/, o: ['YB_FLOOD'], t: '山上下來的水漫到路邊，不深，可是急。', npc: { n: '挑擔阿嬸', role: '不敢踩水', look: { head: 'bun', skin: 3, body: 'dress', cloth: '#6a4a7a', back: 'pole' }, lines: ['「一擔都是新米，濕不得。」'] },
    opts: [{ l: '幫她挑過去', s: '挑擔', ic: 'bag', mins: 10, p: { b: .6, a: 'li' }, cold: 8, rep: 1.5, get: [['zn_candy', 3]], end: 1, max: 9, say: '一滴都沒沾到！', t: '你涉水把擔子挑過去，她塞給你三塊桂花糖。', miss: '水一沖，你退了兩步，擔子還好沒濕。' }, { l: '搬石頭墊腳', s: '墊石', ic: 'hyn_stone', mins: 30, rep: 2, end: 1, say: '後頭的人也好走了。', t: '你排了一行踏腳石，誰都過得去了。' }] },
  ape: { r: 'nan2', n: '猴子搶包袱', o: ['YB_APE'], t: '猴子抱著一個包袱，對你齜牙。', npc: { n: '空手客商', role: '被搶的', look: { head: 'cap', hat: '#4a4a6a', body: 'gown', cloth: '#7a5a6a' }, lines: ['「我的帳本在裡頭！」'] },
    opts: [{ l: '拿芭蕉跟牠換', s: '交換', ic: 'nsb_jiao', give: ['nsb_jiao', 1], rep: 1, goldget: 8, end: 1, say: '帳本還在！一點心意。', t: '猴子放下包袱，抱著芭蕉上樹了。客商謝你 8 兩。' }, { l: '跟牠比鬼臉', s: '鬼臉', ic: 'xmi_scare', p: { b: .45, a: 'kou' }, rep: 1, goldget: 8, end: 1, max: 9, say: '……這也行？', t: '猴子看呆了，包袱掉在地上。客商謝你 8 兩。', miss: '猴子做了一個更醜的。' }] },
  yak: { r: 'kun', n: '犛牛不肯走', o: ['YB_YAK'], t: '犛牛坐在地上，嚼著草，不打算走。', npc: { n: '趕牛人', role: '牛的主人', race: 'baimin', look: { head: 'braid', body: 'furcoat', cloth: '#6a5a7a', hand: 'cane' }, lines: ['「牠說牠累了，我信。」'] },
    opts: [{ l: '餵一點鹽', s: '餵鹽', ic: 'salt', give: ['salt', 1], rep: 1, get: [['sw3_tea', 1]], end: 1, say: '牠喜歡你！', t: '犛牛舔乾淨你的手心，站起來就走。他送你一包雪茶。' }, { l: '陪牠坐一會', s: '陪坐', ic: 'bedroll', mins: 30, fat: -15, rep: .5, end: 1, say: '好了，牠歇夠了。', t: '你靠著暖烘烘的牛肚子坐了半小時。' }] },
  cairn: { r: 'kun', n: '石堆塌了', o: ['YB_CAIRN', 0], t: '轉山人疊的祈福石，塌了半邊。', npc: { n: '轉山老人', role: '疊石的', look: { head: 'kerchief', hat: '#8a3a2a', hair: '#c8c0b8', skin: 3, body: 'cloak', cloth: '#7a3a2a' }, lines: ['「一人一塊，慢慢就高了。」'] },
    opts: [{ l: '幫忙疊回去', s: '疊石', ic: 'hyn_stone', mins: 30, p: { b: .6, a: 'xin' }, rep: 1, fat: -8, get: [['kl_jadebit', 1]], end: 1, max: 9, say: '穩了。山神看著呢。', t: '最後一塊放上去，風都停了一下。他送你一點玉屑。', miss: '疊到第四塊，又滑了下來。' }, { l: '放一炷香', s: '放香', ic: 'incense', give: ['incense', 1], rep: 1, fat: -8, end: 1, say: '有心就好。', t: '香插在石縫裡，煙直直地上去。' }] },
  camp: { r: 'kun', n: '雪裡的火堆', sky: /snow|blizzard/, o: ['YB_SHELTER', 1], t: '雪地裡搭著一頂油布棚，火燒得正旺。', npc: { n: '守火人', role: '等雪停的', look: { head: 'furcap', hat: '#7a6a5a', skin: 3, body: 'furcoat', cloth: '#5a4a5a', hand: 'torch' }, lines: ['「雪停之前，火不能熄。」'] },
    opts: [{ l: '坐下烤火', s: '烤火', ic: 'flame', mins: 30, cold: -50, fat: -12, end: 1, say: '坐近點。', t: '火光映著雪，你暖過來了。' }, { l: '添三根柴', s: '添柴', ic: 'wood', give: ['wood', 3], cold: -50, rep: 1, get: [['xam_chuan', 2]], end: 1, say: '正愁不夠燒！', t: '火旺了起來，他烤了兩串羊肉給你。' }] },
  chest: { r: 'hai', n: '潮水帶來的箱子', o: ['YB_SEABOX', 0], t: '箱子長了一層藤壺，鎖頭鏽死了，角上烙著船號。', opts: [{ l: '撬開看看', mins: 10, p: { b: .5, a: 'ling', f: 'fuz' }, get: [['hs2_rope', 2], ['hst_tea', 2]], rep: -.5, end: 1, max: 9, t: '箱裡是兩捲船繩和兩包黑水茶。', miss: '鎖頭紋絲不動，藤壺刮了你的手。' }, { l: '交給船號的主人', mins: 60, rep: 2, goldget: 10, end: 1, t: '船家認出了自己的箱子，謝你 10 兩。' }] },
  mule: { r: 'hai', n: '機關騾卡住', o: ['YB_MMULE', 0], t: '木頭騾子抬著一隻腳，停在半路。', npc: { n: '騾主', role: '等著的', race: 'qigong', look: { head: 'cap', hat: '#6a5a3a', body: 'vest', cloth: '#a87a4a', waist: 'keys' }, lines: ['「早上還好好的……」'] },
    opts: [{ l: '上一點油', s: '上油', ic: 'veg_oil', give: ['veg_oil', 1], rep: 1, get: [['qg_gear', 2]], end: 1, say: '走了走了！', t: '騾子放下那隻腳，喀喀地走了兩步。他送你兩個齒輪。' }, { l: '倒轉發條', s: '發條', ic: 'qg_ic_cog', mins: 10, p: { b: .45, a: 'wu' }, rep: 1, get: [['qg_gear', 2]], end: 1, max: 9, say: '你是學過的吧？', t: '你把發條倒轉三圈，卡住的齒彈開了。他送你兩個齒輪。', miss: '發條彈了回來，騾子換一隻腳抬著。' }] },
  net: { r: 'hai', n: '曬網擋路', o: ['YB_NET'], t: '漁網纏成一團，掛到了路上。', npc: { n: '補網人', role: '海邊的', look: { head: 'band', hat: '#4a7a9a', skin: 3, body: 'bare' }, lines: ['「越解越緊，煩死了。」'] },
    opts: [{ l: '幫忙解網', s: '解網', ic: 'zy_ic_net', mins: 30, rep: 1, get: [['hs2_inkfish', 2]], end: 1, say: '手真巧！網裡的魚歸你。', t: '你找到線頭，一抽就開了，得到兩條墨鱗魚。' }, { l: '買網裡的魚', s: '買魚', ic: 'hs2_inkfish', gold: 7, get: [['hs2_inkfish', 1]], end: 1, say: '行，新鮮的。', t: '你買了一條墨鱗魚。' }] }
};
// 主打地點：steps 一步一步；when { hrs, sky } 等得到才做得了、wait 還沒到時的說明；get 走完給的、first 頭一回多給的、lore 見聞
const YB_MAIN = {
  bei: { m: 'danhu', at: [50, 38], n: '冰下的十身魚', o: 'YB_M_FISH', t: ['冰面透得像一扇窗，底下有好大一團影子慢慢轉。', '冰上開了個口子，影子停住了，像在聞什麼。', '餌沉下去了。老人說牠怕光，天黑才肯上來。'],
    steps: [{ l: '鑿開冰口', mins: 30, fat: 5, t: '冰屑一層層刮開，黑水湧了上來。' }, { l: '撒餌', give: ['worm', 3], t: '蚯蚓打著轉沉下去，影子跟著轉了半圈。' }, { l: '趴在冰上等', mins: 60, cold: 10, when: { hrs: [19, 5] }, wait: '夜裡才等得到', t: '一個頭，十條身子，在你臉底下慢慢開成一把扇。牠看了你一眼，吐出一串泡。' }],
    get: [['dh_zun', 3]], first: [['dh_heluo', 1]], lore: ['yb_heluo', '異獸', '十身魚', '一首而十身，叫聲像狗吠。澹湖的老人說那是何羅魚，冬夜冰面透的地方看得見。看到的人不許說出位置，說了，牠就換地方。'] },
  dong: { m: 'fusang', at: [85, 19], n: '日烏石臺', o: 'YB_M_CROW', t: ['石臺上刻著一隻三隻腳的烏鴉，落葉埋到了腳背。', '石臺掃乾淨了，臺前有一只空香爐。', '香灰是溫的。石烏的臉朝著東邊，像在等天亮。'],
    steps: [{ l: '掃乾淨石臺', mins: 30, t: '葉子底下露出一圈日紋。' }, { l: '上一炷香', give: ['incense', 1], t: '煙直直往神木頂上去。' }, { l: '等日出', mins: 30, when: { hrs: [4, 8] }, wait: '清晨四點到八點', fat: -30, t: '第一道光照到石臺，石烏抖了抖翅膀，背後亮起一輪日。牠叫了一聲，天就亮了。' }],
    get: [['fsg_twig', 2]], first: [['fsg_tea', 2]], lore: ['yb_riwu', '異獸', '三足烏', '湯谷上有扶桑，一日方至，一日方出，皆載於烏。石臺上的那一隻是石頭刻的，只有頭一道日光照著的時候不是。'] },
  nan: { m: 'yanzhou', at: [16, 18], n: '畢方巢岩', o: 'YB_M_NEST', t: ['紅岩頂上一個大巢，巢邊的石頭都燻黑了。巢是空的。', '你留下的炭火還紅著，牠該聞到了。', '岩上有翅膀的影子。'],
    steps: [{ l: '在岩下生炭火', give: ['yzu_coal', 2], t: '牠愛火，老人是這麼說的。你退到石頭後面。' }, { l: '躲著等', mins: 60, p: { b: .6, a: 'xin' }, t: '一團藍影落下來，牠只有一隻腳。', miss: '你打了個噴嚏，影子繞一圈又飛走了。' }, { l: '看牠跳火', mins: 30, t: '牠單腳在火上跳，一邊叫自己的名字：「畢方，畢方。」跳完抖下一根羽。' }],
    get: [['yzu_feather', 1]], first: [['yzu_feather', 1]], lore: ['yb_bifang', '異獸', '畢方跳火', '其狀如鶴，一足，赤文青質而白喙，其鳴自叫。炎州的人說牠一來就有火，其實是有火牠才來。'] },
  nan2: { m: 'zhaoyao', at: [92, 59], n: '育沛灘', o: 'YB_M_PEI', t: ['潮水退下去，礁石縫裡有一點一點的蜜色。', '石頭翻開了，底下壓著一塊裹著泥的東西。', '泥洗掉一半，透出光來。'],
    steps: [{ l: '翻礁石', mins: 30, when: { hrs: [10, 16] }, wait: '退潮時，十點到十六點', fat: 5, t: '你翻開一塊又一塊，摸到一個溫溫的東西。' }, { l: '用海水洗淨', mins: 10, t: '泥一散，蜜色的光漫了出來。' }, { l: '對著日頭看', when: { hrs: [6, 18] }, wait: '有日頭才看得見', fat: -20, t: '裡頭裹著一片不知多老的葉子。你挑了幾塊小的帶走，大的放回了石縫。' }],
    get: [['zy_zhuyu', 2]], first: [['ring_jade', 1]], lore: ['yb_yupei', '地理', '育沛', '招搖之山，麗水出焉，西流注於海，其中多育沛，佩之無瘕疾。海邊的人撿到大塊的都放回去，說那是山的眼淚。'] },
  kun: { m: 'sanwei', at: [35, 30], n: '渾沌石', o: 'YB_M_DI', t: ['一塊圓滾滾的石頭，紅得像丹砂，摸起來是溫的。', '石頭四周清出來了，地上有好多小腳印。', '石頭輕輕晃著，像在跟著你剛才的拍子。'],
    steps: [{ l: '清開碎石', mins: 30, fat: 5, t: '石頭底下露出一圈踩實的地，像個舞場。' }, { l: '敲石打拍子', mins: 10, p: { b: .55, a: 'ling' }, t: '咚、咚咚。石頭跟著震了三下。', miss: '拍子亂了，石頭一動也不動。' }, { l: '等牠起舞', mins: 30, when: { hrs: [19, 5], sky: /clear/ }, wait: '晴朗的夜裡', fat: -30, t: '石頭伸出六隻腳、四片翅，沒有臉，卻跳得比誰都高興。你也跟著跳了一段。' }],
    get: [['kl_mistgem', 1]], first: [['kl_mistgem', 2]], lore: ['yb_dijiang', '異獸', '帝江起舞', '其狀如黃囊，赤如丹火，六足四翼，渾敦無面目，是識歌舞。白天看是一塊石頭；晴夜有人打拍子，牠就起來。'] },
  hai: { m: 'qigong', at: [102, 48], n: '聽潮鐘', o: 'YB_M_BELL', t: ['斷掉的桅杆插在礁石裡，上頭還掛著船鐘，鐘繩爛光了。', '新繩繫好了，鐘裡的錘卻掉了。', '鐘修好了。海邊的人說，要起霧或夜裡敲，船才聽得見。'],
    steps: [{ l: '換一條鐘繩', give: ['hs2_rope', 1], mins: 10, t: '你爬上桅杆，把繩子繫牢。' }, { l: '削一個鐘錘', give: ['wood_hard', 1], mins: 30, xp: ['fuz', 4], t: '硬木削圓了，大小剛好。' }, { l: '敲三下', mins: 10, when: { any: { hrs: [19, 5], sky: /fog/ } }, wait: '夜裡或起霧時', rep: 1, t: '鐘聲貼著水面出去。過了很久，遠處有一盞燈，也晃了三下。' }],
    get: [['hs2_clam', 3]], first: [['hs2_pearl', 1]], lore: ['yb_bell', '地理', '聽潮鐘', '不知哪一年的船，只剩一根桅杆和一口鐘。夜裡敲三下，海上的船會晃三下燈回你。沒有人說得出那是哪一條船。'] }
};
for (const r in YB_MAIN) { const [id, cat, title, text] = YB_MAIN[r].lore; SHL_LORE.CODEX[id] = { cat, title, text }; }

/* ---------- 臨時的人（e.yb：存檔不留、換圖收掉，road_folk.js rfIs 一起管） ---------- */
function ybDef(id, D) {
  DEF[id] = { id, n: D.n, role: D.role, job: 'drifter', temper: 'frank', lvl: 2, look: YB_LK(D.look), lookAsIs: 1, pos: [0, 0], sched: [[0, 0, 0, 0]], lines: D.lines, ybn: 1 };
  AFF_GIFT[id] = GIFT_JOB.drifter; if (D.race) xoSet(id, D.race);
}
for (const k in YB_KIND) if (YB_KIND[k].npc) ybDef('yb_' + k, YB_KIND[k].npc);
for (const k in YB_EV) if (YB_EV[k].npc) ybDef('ybe_' + k, YB_EV[k].npc);

/* ---------- 狀態 ---------- */
const ybS = () => S.yb || (S.yb = { n: 0, s: [], cd: {}, day: {}, now: {}, seen: {}, ev: null, evd: {}, evr: {}, mn: {} });
const ybSlot = (s) => { const [x, y] = YB_SLOT[s.m][s.i]; return { x, y }; };
const ybHere = () => !!S && outdoors() && !P._away && !!YB_REG[CUR_MAP];
const ybIn = (h, r) => (r[0] <= r[1] ? h >= r[0] && h < r[1] : h >= r[0] || h < r[1]);
// 條件：季節、時辰、天氣（when.any 是兩樣有一樣就行）
function ybOk(D, t) {
  const h = Math.floor(t / 60) % 24; if (D.any) return ybIn(h, D.any.hrs) || D.any.sky.test(SHL_TIME.weatherHere(t));
  return (!D.ssn || D.ssn.includes(SHL_TIME.seasonOf(t))) && (!D.hrs || ybIn(h, D.hrs)) && (!D.sky || D.sky.test(SHL_TIME.weatherHere(t)));
}
const ybDayT = (d) => (d - 1) * 1440 + 720;
const ybWideCells = ([dx, dy, o]) => { const w = YB_WID[O[o]] || (o === 'XP_CART' ? 2 : 1), a = []; for (let i = 0; i < w; i++) a.push([dx + i, dy]); return a; };
// 這種地點在這張圖擺得下的空位（沒別人、不在休息、標記合、現在是空地；at 是你的位置，別冒在眼前）
function ybFree(m, k, d, at) {
  const X = ybS(), D = YB_KIND[k];
  return YB_SLOT[m].map((s, i) => i).filter((i) => { const [x, y, tag] = YB_SLOT[m][i];
    if ((D.tag && D.tag !== tag) || X.s.some((s) => s.m === m && s.i === i) || X.cd[m + i] > d) return false;
    if (at && mdist(at, { x, y }) < 14) return false;
    return m !== CUR_MAP || D.o.every((c) => ybWideCells(c).every(([dx, dy]) => !OB[K(x + dx, y + dy)])); });
}
const ybKinds = (m, now) => Object.keys(YB_KIND).filter((k) => { const D = YB_KIND[k]; return D.r === YB_REG[m] && !D.now === !now && (!D.m || D.m.includes(m)); });
function ybPut(k, m, i, until) {
  const X = ybS(), s = { id: ++X.n, k, m, i, d: day(), until: until || day() + 3, known: 0, u: {} };
  X.s.push(s); dySyncNow(); return s;
}
function ybDrop(s, d) { const X = ybS(); X.s.splice(X.s.indexOf(s), 1); X.cd[s.m + s.i] = d + YBN.cool; dySyncNow(); }
function ybRoll(m, d) {
  const X = ybS(); for (const s of X.s.filter((s) => s.m === m && !YB_KIND[s.k].now && s.until < d && !(m === CUR_MAP && d === day() && mdist(ybSlot(s), P) <= YBN.see))) ybDrop(s, s.until);
  const on = X.s.filter((s) => s.m === m && !YB_KIND[s.k].now); if (on.length >= Math.min(YBN.cap, YB_SLOT[m].length - 1) || wr('yb:' + m, d, 0) >= YBN.p) return;
  const ks = ybKinds(m).filter((k) => ybOk({ ssn: YB_KIND[k].ssn }, ybDayT(d)) && !on.some((s) => s.k === k) && ybFree(m, k, d).length); if (!ks.length) return;
  const k = ks[Math.floor(wr('yb:' + m, d, 1) * ks.length)], f = ybFree(m, k, d), s = ybPut(k, m, f[Math.floor(wr('yb:' + m, d, 2) * f.length)], d + YBN.life[0] - 1 + Math.floor(wr('yb:' + m, d, 3) * (YBN.life[1] - YBN.life[0] + 1))); s.d = d;
}
// 看時辰、天氣的那幾種：條件到了一天擲一次；過了、你走遠了就收
function ybNow(m, first) {
  const X = ybS();
  for (const s of X.s.filter((s) => s.m === m && YB_KIND[s.k].now)) if (!ybOk(YB_KIND[s.k], S.t) && (first || mdist(ybSlot(s), P) > 12)) ybDrop(s, day() - YBN.cool);
  for (const k of ybKinds(m, 1)) {
    const D = YB_KIND[k], key = m + k, d = D.hrs && D.hrs[0] > D.hrs[1] ? Math.floor((S.t - 720) / 1440) + 1 : day(); if (X.now[key] === d || !ybOk(D, S.t)) continue;
    const f = ybFree(m, k, day(), first ? null : P).filter((i) => mdist({ x: YB_SLOT[m][i][0], y: YB_SLOT[m][i][1] }, P) > 3); if (!f.length) continue;
    X.now[key] = d; if (wr('ybn:' + key, d, 0) < YBN.nowP) ybPut(k, m, f[Math.floor(wr('ybn:' + key, d, 1) * f.length)]);
  }
}

/* ---------- 每一步 ---------- */
let YB_AT = '', YB_OBJS = null;
function ybTick() {
  if (!ybHere()) { YB_AT = ''; return; }
  const m = CUR_MAP, d = day(), X = ybS(), first = YB_AT !== m; YB_AT = m;
  if (ybLive()) {
    if (X.day[m] !== d) { for (let i = X.day[m] === undefined ? d - YBN.back : Math.max(X.day[m] + 1, d - 10); i <= d; i++) if (i > 0) ybRoll(m, i); X.day[m] = d; }
    if (first || S.t % 10 === 0) { ybNow(m, first); ybEvRoll(m, d); }
  }
  const ev = X.ev; if (ev && (ev.d !== d || hour() >= YBN.evEnd || ev.done) && (ev.m !== m || mdist(ev, P) > 9 || ev.d !== d)) { X.ev = null; dySyncNow(); }
  ybFolk(); ybSee();
}
{ const MT0 = mapTick; mapTick = function (o) { MT0(o); hookRun(ybTick); }; }
{ const MS0 = mapStepped; mapStepped = function () { if (ybHere()) hookRun(ybSee); return MS0(); }; }
// 人在不在：白天的攤子六點到二十點，夜裡的整段都在；被打倒的不補
function ybFolk() {
  const X = ybS(), want = [];
  for (const s of X.s) { const D = YB_KIND[s.k]; if (s.m === CUR_MAP && D.npc && !s.dead && (D.now || ybIn(hour(), [6, 20]))) { const L = ybSlot(s); want.push([s, 'yb_' + s.k, 'yb' + s.id, L.x + D.npc.at[0], L.y + D.npc.at[1]]); } }
  const ev = X.ev; if (ev && ev.m === CUR_MAP && YB_EV[ev.k].npc && !ev.dead) want.push([ev, 'ybe_' + ev.k, 'ybe' + ev.d, ev.nx, ev.ny]);
  for (let i = S.ents.length - 1; i >= 0; i--) { const e = S.ents[i]; if (!e.yb) continue; const w = want.find((w) => w[2] === e.id);
    if (e.dead) { if (w) w[0].dead = 1; if (S.t - e.deadT > 120) S.ents.splice(i, 1); } else if (!w && !(HEAD && HEAD.e === e) && !(PANEL && PANEL.e === e)) S.ents.splice(i, 1); }
  for (const [o, def, id, x, y] of want) { if (o.dead || S.ents.some((e) => e.id === id)) continue; const e = mkNpc(DEF[def]); e.id = id; e.yb = 1; placeNear(e, x, y); S.ents.push(e); }
}
{ const NT0 = npcTurn; npcTurn = function (e) { if (e.yb && !e.follow && e.st !== 'h' && e.st !== 'f') return; return NT0(e); }; }
const ybBang = (e) => { const ev = ybS().ev; return !!ev && !ev.done && 'ybe' + ev.d === e.id; };   // 頭上的「！」（dyn.js drawEnt）
// 走近看見：記下來、報一聲
function ybSee() {
  const X = ybS(); if (!X.s.length && !X.ev && !YB_MAIN[YB_REG[CUR_MAP]]) return;
  const near = (L) => mdist(L, P) <= YBN.see && los(P.x, P.y, L.x, L.y);
  for (const s of X.s) if (s.m === CUR_MAP && s.known < 2 && near(ybSlot(s))) { const L = ybSlot(s), D = YB_KIND[s.k]; s.known = 2; X.seen[s.k] = (X.seen[s.k] || 0) + 1; log(`你看見了：${D.n}。`, 'sys'); say([L.x, L.y - 1], D.n); if (typeof drawMiniLab === 'function') drawMiniLab(); }
  const ev = X.ev; if (ev && ev.m === CUR_MAP && !ev.known && near(ev)) { ev.known = 1; log(`路邊有事：${YB_EV[ev.k].n}。`, 'sys'); if (!YB_EV[ev.k].npc) say([ev.x, ev.y], YB_EV[ev.k].n); }
  const r = YB_REG[CUR_MAP], M = YB_MAIN[r]; if (M.m === CUR_MAP && !(X.mn[r] && X.mn[r].known)) { const L = { x: M.at[0], y: M.at[1] }; if (near(L)) { (X.mn[r] || (X.mn[r] = { n: 0 })).known = 1; log(`你看見了：${M.n}。`, 'good'); say([L.x, L.y - 2], M.n); } }
}

/* ---------- 路上的事：一張圖一天最多一件，擺在路邊的空地 ---------- */
function ybEvRoll(m, d) {
  const X = ybS(), h = hour(); if (X.ev || X.evd[m] === d || h < YBN.evHrs[0] || h >= YBN.evHrs[1]) return;
  if (wr('ybe:' + m, d, 0) >= YBN.evP) { X.evd[m] = d; return; }
  const ks = Object.keys(YB_EV).filter((k) => YB_EV[k].r === YB_REG[m] && ybOk(YB_EV[k], S.t) && !(d - X.evr[k] < YBN.evGap)); if (!ks.length || ybEvPut(ks[Math.floor(wr('ybe:' + m, d, 1) * ks.length)])) X.evd[m] = d;   // 附近沒有路邊的空位：走到別處再試
}
// 路邊的空地：擺設四周一圈都走得過去，擺了也不會堵住誰
function ybRoadSpot(w, seed) {
  const L = [], ok = (x, y) => inb(x, y) && !OB[K(x, y)] && BIN[K(x, y)] < 0 && GR[K(x, y)] !== G.FIELD && !NODE_AT[K(x, y)] && !inTown(x, y) && passable(x, y, { k: 'npc' });
  const far = (x, y) => (MAPS[CUR_MAP].exits || []).every((e) => { const [a, b] = exitIn(e); return Math.abs(a - x) + Math.abs(b - y) > 7; }) && YB_SLOT[CUR_MAP].every(([a, b]) => Math.abs(a - x) + Math.abs(b - y) > 7) && !S.ents.some((e) => !e.dead && Math.abs(e.x - x) + Math.abs(e.y - y) < 5);
  // 擺設在 (x, y)，四周一圈的格子都是空的，上下緊挨著路
  for (let y = 4; y < MH - 4; y++) for (let x = 4; x < MW - 6; x++) {
    if (!ROAD[K(x, y - 1)] && !ROAD[K(x, y + 1)] && !ROAD[K(x, y - 2)] && !ROAD[K(x, y + 2)]) continue; const q = Math.abs(x - P.x) + Math.abs(y - P.y); if (q < 10 || q > 60) continue;
    let bad = 0; for (let j = -3; j <= 3 && !bad; j++) for (let i = -2; i <= w + 1 && !bad; i++) if (inb(x + i, y + j) && OB[K(x + i, y + j)] === O.DOOR) bad = 1;   // 別擺在人家門口
    for (let j = -1; j <= 1 && !bad; j++) for (let i = -1; i <= w && !bad; i++) if (!ok(x + i, y + j) || (!j && i >= 0 && ROAD[K(x + i, y)])) bad = 1;
    if (!bad && far(x, y)) L.push([x, y]);
  }
  return L.length ? L[Math.floor(wr('ybs:' + CUR_MAP, seed, day()) * L.length)] : null;
}
function ybEvPut(k) {
  const D = YB_EV[k], w = ybWideCells([0, 0, D.o[0]]).length, at = ybRoadSpot(w, strH(k) & 1023); if (!at) return null;
  const X = ybS(); X.ev = { k, m: CUR_MAP, d: day(), x: at[0], y: at[1], nx: at[0] + w, ny: at[1], u: {} }; X.evr[k] = day(); dySyncNow(); return X.ev;
}

/* ---------- 擺上地圖（dyn.js dynSync 叫） ---------- */
function ybWant() {
  const w = {}, X = ybS(), r = YB_REG[CUR_MAP]; YB_OBJS = {};
  const put = (x, y, o, v, what) => ybWideCells([0, 0, o]).forEach(([i], n) => { w[K(x + i, y)] = n ? [O.WIDE] : [O[o], v || 0]; YB_OBJS[K(x + i, y)] = what; });
  for (const s of X.s) if (s.m === CUR_MAP) { const L = ybSlot(s); for (const [dx, dy, o, v] of YB_KIND[s.k].o) put(L.x + dx, L.y + dy, o, v, s); }
  if (X.ev && X.ev.m === CUR_MAP) put(X.ev.x, X.ev.y, YB_EV[X.ev.k].o[0], X.ev.v !== undefined ? X.ev.v : YB_EV[X.ev.k].o[1], X.ev);
  const M = YB_MAIN[r]; if (M.m === CUR_MAP) put(M.at[0] - 1, M.at[1], M.o, X.mn[r] && X.mn[r].end !== undefined && S.t - X.mn[r].end < YBN.show ? 1 : 0, r);
  return w;
}
// 夜裡的光：擺設換了才重排
let YB_LIT = '';
function ybLights() {
  const k = CUR_MAP + Object.keys(YB_OBJS).join(); if (k === YB_LIT && LIGHTS.some((l) => l.yb)) return; YB_LIT = k;
  for (let i = LIGHTS.length - 1; i >= 0; i--) if (LIGHTS[i].yb) LIGHTS.splice(i, 1);
  for (const c in YB_OBJS) { const o = OB[c], D = ODEF[o]; if (o && o !== O.WIDE && D && D.l && o >= 9100 && o < 9200) LIGHTS.push({ x: c % MW + ((YB_WID[o] || 1) >> 1), y: (c / MW) | 0, r: D.l, o, yb: 1 }); }
}

/* ---------- 做事 ---------- */
// 說出一個還沒去過的地方（all 這張圖的全說）
function ybTell(pre, all) {
  const L = ybS().s.filter((s) => s.m === CUR_MAP && s.known < 1); if (!L.length) return pre + '附近的地方你都知道了。';
  const T = all ? L : L.slice(0, 1); for (const s of T) s.known = 1;
  return pre + `${T.map((s) => { const a = ybSlot(s); return `${ybDir(a)}有${YB_KIND[s.k].n}`; }).join('、')}（記在地圖上）。`;
}
const ybDir = (a) => { const dx = a.x - P.x, dy = a.y - P.y; return (Math.abs(dy) > Math.abs(dx) / 2 ? (dy > 0 ? '南' : '北') : '') && Math.abs(dx) > Math.abs(dy) / 2 ? (dx > 0 ? '東' : '西') + (dy > 0 ? '南' : '北') + '邊' : (Math.abs(dy) > Math.abs(dx) ? (dy > 0 ? '南' : '北') : dx > 0 ? '東' : '西') + '邊'; };
const YB_WXN = { clear: '是晴天', overcast: '是陰天', rain: '會下雨', downpour: '有大雨', fog: '會起霧', heavyfog: '有濃霧', snow: '會下雪', blizzard: '有暴雪' };
const ybTomorrow = () => YB_WXN[SHL_TIME.weatherHere(ybDayT(day() + 1))] || '天氣難說';
const ybGoldN = (n) => { P.gold += n; UI.float(P.x, P.y, '+' + n + ' 兩', '#ffd97a'); };
function ybRep(r, n, why) { const t = YB_TOWN[r]; return t ? favorAdd(n, why, t) : facRep('dawn', n / 2, why); }
// 選項現在的樣子：[說明, 能不能選]
function ybOpt(o, i, u, e) {
  const n = u[i] || 0, max = o.max || 1, p = o.p && xpP(o.p), done = n >= max, poor = o.gold && P.gold < o.gold, lack = o.give && countItem(o.give[0]) < o.give[1], off = o.when && !ybOk(o.when, S.t);
  const ex = done ? '做過了' : [o.mins && xpMins(o.mins), o.gold && (poor ? '銀兩不夠' : o.gold + ' 兩'), o.give && `${lack ? '缺' : ''}${ITEMS[o.give[0]].n} ×${o.give[1]}`, off ? o.wait : p && stPc(p)].filter(Boolean).join('・');
  return { ex, dis: !!(done || poor || lack || off || (o.who && !e)) };
}
function ybDo(o, i, u, why, e, at, r, done) {
  xpGo(o.mins, o.l, () => {
    u[i] = (u[i] || 0) + 1;
    if (o.gold) P.gold -= o.gold;
    if (o.cold > 0 || o.fat > 0) ybBody(o);
    if (o.p && !roll(xpP(o.p))) { UI.float(at.x, at.y, '沒成', '#ee6a5c'); return log(o.miss, 'bad'); }
    if (o.give) takeItems(o.give[0], o.give[1]);
    for (const [id, n] of o.get || []) addItem(id, n);
    let t = (o.t || '') + (o.f ? o.f(why, e) : ''); if (o.maybe && roll(o.maybe[0])) { addItem(o.maybe[1], 1); t += `還多了一樣${ITEMS[o.maybe[1]].n}！`; }
    if (!(o.cold > 0 || o.fat > 0)) ybBody(o);
    if (o.goldget) ybGoldN(o.goldget); if (o.rep) ybRep(r, o.rep, why.n); if (o.xp) gainProf(o.xp[0], o.xp[1], 20);
    if (o.say && e) say(e, o.say); UI.float(at.x, at.y, '成了', '#8fd07f'); log(t, 'good'); if (done) done();
  });
}
function ybBody(o) { for (const k of ['fat', 'sat', 'cold']) if (o[k]) P[k] = clamp((P[k] || 0) + o[k], 0, 100); }
// 一處地方、一件事的選項：撞擺設是小選單，撞人是頭上的按鈕
function ybCtx(w) {
  const ev = !!w.nx, D = ev ? YB_EV[w.k] : YB_KIND[w.k], id = ev ? 'ybe' + w.d : 'yb' + w.id, e = S.ents.find((x) => x.id === id && !x.dead && x.st === 'n') || null, L = ev ? w : ybSlot(w);
  const end = () => { if (!ev) return; w.done = 1; const o = D.o[0]; if (o === 'YB_CAIRN' || o === 'YB_SEABOX' || o === 'YB_MMULE') { w.v = 1; dySyncNow(); } };
  return { D, e, L, list: ev && w.done ? [] : D.opts.map((o, i) => [o, i]), run: (o, i) => ybDo(o, i, w.u, D, e, e || L, D.r, o.end ? end : null), u: w.u, w };
}
function ybOpen(w, at) {
  const C = ybCtx(w); if (!C.list.length) return UI.info(C.D.n, '這裡的事已經辦妥了。');
  headOpen({ kind: 'obj', at, title: C.D.n, text: C.D.t, opts: C.list.map(([o, i]) => { const s = ybOpt(o, i, C.u, C.e); return { label: o.l + (s.ex ? '・' + (o.who && !C.e ? '沒人在' : s.ex) : ''), dis: s.dis, fn: () => C.run(o, i) }; }) });
}
function ybTalk(e) {
  const X = ybS(), w = X.ev && 'ybe' + X.ev.d === e.id ? X.ev : X.s.find((s) => 'yb' + s.id === e.id); if (!w) return UI.info(DEF[e.def].n, DEF[e.def].role);
  const C = ybCtx(w), on = {}; for (const [o, i] of C.list) { HB['yb' + i] = [o.ic || 'ui_talk', o.s || o.l.slice(0, 2)]; on['yb' + i] = () => { const s = ybOpt(o, i, C.u, e); if (!s.dis) { headClose(); C.run(o, i); } }; }
  headOpen({ kind: 'ent', e, line: w.done ? '「多謝你啊！」' : pick(DEF[e.def].lines), rows() { return [C.list.map(([o, i]) => { const s = ybOpt(o, i, C.u, e); return { act: 'yb' + i, label: o.l, extra: s.ex, dis: s.dis }; }).concat({ act: 'yb_ec', label: '動手、送禮…', extra: '一般的打交道' })]; },
    on: Object.assign(on, { yb_ec() { headClose(); YB_UI(e); } }) });
}
HB.yb_ec = ['ui_talk', '其他'];
const YB_UI = UI.interact;
UI.interact = (e) => (e.yb && e.k === 'npc' && !e.dead && e.st === 'n' && !isHostile(e) ? ybTalk(e) : YB_UI(e));
// 主打：一步一步；走完亮一會兒，歇十二天再來
function ybMainSt(r) { const X = ybS(), q = X.mn[r] || (X.mn[r] = { n: 0 }); if (q.end !== undefined && day() - q.dd >= YBN.rest) { q.n = 0; q.end = undefined; q.u = {}; } if (!q.u) q.u = {}; return q; }
function ybMain(r) {
  const M = YB_MAIN[r], q = ybMainSt(r), at = M.at; if (q.end !== undefined) return UI.info(M.n, S.t - q.end < YBN.show ? M.steps[2].t : `這裡靜下來了，${YBN.rest - (day() - q.dd)} 天後再來。`);
  const o = M.steps[q.n], s = ybOpt(Object.assign({}, o, { max: 99 }), q.n, q.u);
  headOpen({ kind: 'obj', at, title: `${M.n}（${q.n + 1}／3）`, text: M.t[q.n], opts: [{ label: o.l + (s.ex ? '・' + s.ex : ''), dis: s.dis, fn: () => ybDo(o, q.n, q.u, M, null, { x: at[0], y: at[1] }, r, () => ybMainNext(r)) }] });
}
function ybMainNext(r) {
  const M = YB_MAIN[r], q = ybMainSt(r); if (++q.n < 3) return;
  q.end = S.t; q.dd = day(); q.k = (q.k || 0) + 1; dySyncNow();
  for (const [id, n] of M.get.concat(q.k === 1 ? M.first : [])) addItem(id, n);
  if (q.k === 1) { loreAdd(M.lore[0], M.n); ybRep(r, 2, M.n); }
}
function ybUse(x, y) { const w = YB_OBJS && YB_OBJS[wideRoot(K(x, y))]; if (!w) return UI.info(ODEF[OB[K(x, y)]].n, ODEF[OB[K(x, y)]].t); return typeof w === 'string' ? ybMain(w) : ybOpen(w, [x, y]); }
function ybHint(k) {
  const w = YB_OBJS && YB_OBJS[k]; if (!w) return null; const H = (act, st, off) => ({ how: '撞上去', act, t: '', st: st || '', off: !!off, need: '' });
  if (typeof w === 'string') { const q = ybMainSt(w), o = YB_MAIN[w].steps[q.n]; return q.end !== undefined ? H('看看', '過些日子再來', 1) : H(o.l, ybOpt(Object.assign({}, o, { max: 99 }), 0, {}).ex); }
  const C = ybCtx(w), L = C.list.filter(([o, i]) => (w.u[i] || 0) < (o.max || 1)); return L.length ? H(L.map(([o]) => o.l).join('、')) : H('看看', '做過了', 1);
}
for (const o of YB_OBJ) { ODEF[o].use = ybUse; ODEF[o].hint = ybHint; }
// 翻倒的果車借 stir3 的圖：在外區野外的那一輛是這裡的
{ const D = ODEF[O.XP_CART], u0 = D.use, h0 = D.hint, mine = (k) => YB_OBJS && ybHere() && YB_OBJS[k] && YB_OBJS[k].nx; D.use = function (x, y) { return mine(wideRoot(K(x, y))) ? ybUse(x, y) : u0 ? u0.apply(this, arguments) : UI.info(D.n, D.t); }; D.hint = function (k) { return mine(k) ? ybHint(k) : h0 ? h0.apply(this, arguments) : null; }; }

/* ---------- 地圖上的記號、過路人提起、風物頁 ---------- */
const YB_COL = { site: '#8fe0c0', main: '#ffd76a' };
const ybMarks = () => { if (!ybHere() || !S.yb) return []; const r = YB_REG[CUR_MAP], M = YB_MAIN[r], q = S.yb.mn[r];
  return S.yb.s.filter((s) => s.m === CUR_MAP && s.known).map((s) => [ybSlot(s), YB_KIND[s.k].n, s.known, YB_COL.site]).concat(M.m === CUR_MAP && q && q.known ? [[{ x: M.at[0], y: M.at[1] }, M.n, 2, YB_COL.main]] : []); };
{ const DM0 = drawMini; drawMini = function () { DM0(); for (const [L, , , c] of ybMarks()) { mctx.fillStyle = '#0d141a'; mctx.fillRect(L.x - 2, L.y - 2, 5, 5); mctx.fillStyle = c; mctx.fillRect(L.x - 1, L.y - 1, 3, 3); } }; }
{ const DB0 = dynBigMap; dynBigMap = function (g, at, sc, label) {
  DB0(g, at, sc, label);
  for (const [L, n, k, c] of ybMarks()) { const [x, y] = at(L.x, L.y); g.fillStyle = '#0d141a'; g.beginPath(); g.arc(x, y, sc * 1.6, 0, 7); g.fill(); g.fillStyle = c; g.beginPath(); g.arc(x, y, sc * 1.1, 0, 7); g.fill(); label(k < 2 ? n + '？' : n, x, y - sc * 3, 12, c); }
}; }
{ const RN0 = rfNews; rfNews = function (e) {
  if (ybHere() && e.rf.i % 2) { const s = ybS().s.find((s) => s.m === CUR_MAP && !s.known); if (s) { s.known = 1; return `${ybDir(ybSlot(s))}有${YB_KIND[s.k].n}，順路去看看。`; } }
  return RN0(e);
}; }
const YB_RN = { bei: '北山', dong: '東山', nan: '南山・北', nan2: '南山・南', kun: '崑崙', hai: '海外' };
const ybWhen = (D) => [D.ssn && D.ssn.map((s) => '春夏秋冬'[s]).join(''), D.hrs && (D.hrs[0] > D.hrs[1] ? '夜裡' : '白天'), D.sky && (/snow/.test(D.sky.source) ? '下雪' : /fog/.test(D.sky.source) ? '起霧' : /rain/.test(D.sky.source) ? '下雨' : '晴天')].filter(Boolean).join('・') || '常有';
const ybPic = (id) => { const s = OBJSPR[id], [c, g] = mkc(40, 40), im = s.v[0][0], z = Math.min(1, 40 / im.width, 40 / im.height); g.imageSmoothingEnabled = false; g.drawImage(im, (40 - im.width * z) / 2, 40 - im.height * z, im.width * z, im.height * z); return c.toDataURL(); };
const YB_PIC = {};
{ const W0 = wjPageHTML; wjPageHTML = function () {
  const h = W0.apply(this, arguments), X = S.yb; if (!X || (!Object.keys(X.seen).length && !Object.values(X.mn).some((q) => q.known))) return h;
  const pic = (o) => YB_PIC[o] || (YB_PIC[o] = ybPic(O[o])), unk = icoURL('n_unknown'); let b = '';
  for (const r in YB_RN) {
    const ks = Object.keys(YB_KIND).filter((k) => YB_KIND[k].r === r), q = X.mn[r]; if (!ks.some((k) => X.seen[k]) && !(q && q.known)) continue;
    const c = ks.map((k) => X.seen[k] ? { ic: pic(YB_KIND[k].o[0][2]), n: YB_KIND[k].n, tip: `${ybWhen(YB_KIND[k])}・見過 ${X.seen[k]} 回` } : { ic: unk, n: '還沒看過', tip: ybWhen(YB_KIND[k]), dim: 1 });
    c.push(q && q.known ? { ic: pic(YB_MAIN[r].o), n: YB_MAIN[r].n, tip: `主打・${q.k ? `看過 ${q.k} 回` : `做到第 ${q.n + 1} 步`}`, br: q.k ? '✓' : '' } : { ic: unk, n: '主打・還沒找到', tip: MAPS[YB_MAIN[r].m].name, dim: 1 });
    b += `<div class="wjrow" data-yb="${r}"><h3>${YB_RN[r]}<small>路上遇得到的</small></h3>${cellsHTML(c, 0)}</div>`;
  }
  return h.endsWith('</div></div>') || /class="wjrows"/.test(h) ? h.replace(/<\/div>$/, '') + b + '</div>' : h + `<div class="wjrows">${b}</div>`;
}; }
{ const HP0 = helpPages; helpPages = function () { const L = HP0(), i = L.findIndex((p) => p[0] === '風物'); if (i >= 0) L[i] = [L[i][0], L[i][1] + kv([['會變的地點', '外區野外的空地上，過幾天換一批；有的只在某個季節、天氣或夜裡才有。撞上去就能做事'], ['路上的事', '白天路邊有人頭上冒「！」，幫不幫隨你，傍晚就散了'], ['主打地點', '六區各一處，三步走完看得到只有那裡才有的景；十二天後可以再來']])].concat(L[i].slice(2)); return L; }; }
