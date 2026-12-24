'use strict';
/* V2-9G 外區的大事（六件）、區事件補到每區八件、西山大事在外區的餘波。畫在 art_evt_out.js；區事件走 revt.js 的框架，擺設與臨時的人走 evt_flood.js 的 EV2_*。
 * 大事 YG_EV：每件一年最多一次、固定在一季裡；哪年有、哪天開始只看世界種子與年份（跟 revt.js 一樣不存檔），所以舊檔讀進來不會卡在事裡，過了自然還原。
 *   階段 st：第一段一定是預兆（2 天）、最後一段是餘波（3 天），中間才是正事。地圖一格不改：天候包 weatherHere／windAt，地面是畫上去的一層，擺設記在 EV2_KS、過了就收；
 *   只有大退潮真的換地表（ygSea，照 hwx_evt.js 大潮的做法換 GR，過了換回來）。
 * 玩家做的事：acts＝在圖上的幾處（修、搬、採、撿），每處一次；救急棚＝捐、照價讓、抬價賣；火盆＝守一夜。出力分 pts 決定餘波：夠 YG.GOOD 分價錢回落、有人記得；不夠價錢多撐三天。
 * 存檔 S.yg（用到才建）= { r: { 大事: { st 哪一次, pts, n: {事: 次數}, dn: {處: 1}, foe: {圖: 日}, seen: {圖＋段: 1}, end } }, v: { 區事件: { st, dn: {第幾處: 選了哪個} } }, mem: { 人: { id, d, m } }, hist: [] }。
 * 測試鉤：window.YG_FORCE = { id, day }（那件大事現在是第 day 天）或 { id, start }（從第 start 天起）；ACT_FAST 底下沒開鉤就當作沒有大事，區事件的擺設也要 REVT_FORCE 才出來。
 * 對外：ygOf(圖) → 進行中的大事 { id, E, start, day, p 第幾段, k 段名, left, main 正事中, aft 餘波 }；ygAt(id, 第幾天)；ygGood(e) 出力夠不夠。 */
const YG = { P: .8, OMEN: 2, AFT: 3, GOOD: 5, FAIR: 1.3, GOUGE: 2.6, DON: 2, WATCH: 2, LATE: 1.15, HIST: 12, MEM: 60 };
Object.assign(ITEMS, {
  yg_bing: { n: '雪膽', t: 'material', v: 14, w: 0, ic: 'yg_bing', desc: '白災時雪堆底下凍出來的一粒藍冰，握著不化。藥鋪拿它退高燒，只有連著下幾天大雪才結得成。' },
  yg_gu: { n: '雨花菇', t: 'food', v: 4, w: 0, sat: 9, fat: -4, ic: 'yg_gu', desc: '霉雨下到第三天才冒頭的紅菇，帽上帶白點，洗一洗就能吃，鮮得很。飽足 +9、疲累 −4。' },
  yg_li: { n: '灰琉璃', t: 'goods', v: 16, w: 1, ic: 'yg_li', desc: '山口噴出來的砂燒化了，落在灰裡冷成一塊青綠的琉璃，對著光看有小氣泡。' },
  yg_lan: { n: '瘴夜蘭', t: 'material', v: 15, w: 0, ic: 'yg_lan', desc: '瘴氣最濃的幾夜才開的紫蘭。花曬乾了入藥，專解瘴。' },
  yg_mian: { n: '艾布面巾', t: 'gear', v: 6, w: 0, slot: 'head', armor: 0, ac: 'light', ic: 'yg_mian', desc: '浸過艾草水的布巾，蒙住口鼻。戴著走進瘴潮、落灰裡，不會越走越累。' },
  yg_bei: { n: '潮底螺', t: 'goods', v: 13, w: 1, ic: 'yg_bei', desc: '平常沉在深水底的大螺，大退潮那幾天才撿得到。貼在耳邊，聽見的是很遠的浪。' }
});

/* ===================== 一、六件大事 ===================== */
// 每件：se 季、from 季裡最早哪天、st [段名, 天數]…、wx(正事第幾天, 時) → 天候（空的＝照平常）、px 價錢 [哪些貨, 倍數]、who 每張圖記得你的人、hub 擺設圍著哪裡、
// acts 圖上的事：o 物件、n 每張圖幾處、r 離 hub 多遠、t 分鐘、p 第幾段到第幾段做得到、pts 分、say 做完那句、get 給什麼、ev 畫完成的樣子
const YG_EV = {
  bai: { n: '白災', region: 'beishan', maps: ['danhu', 'zhenbei', 'hanyuan'], se: 3, from: 6, st: [['預兆', 2], ['封路', 3], ['缺草', 3], ['開路', 2], ['餘波', 3]], b: 0,
    hub: { danhu: [30, 60], zhenbei: [36, 36], hanyuan: [31, 55] }, who: { danhu: 'dh_yicheng', zhenbei: 'zb_rationer', hanyuan: 'hyn_hunter' }, town: 'zhenbei',
    wx: (p, d, h) => (p === 1 ? (h >= 3 && h < 17 ? 'blizzard' : 'snow') : p === 2 ? (h < 9 ? 'blizzard' : 'snow') : p === 3 ? (h < 12 ? 'snow' : 'overcast') : 'overcast'),
    px: [[['food', 1.4], ['wood', 2.5], ['wood_hard', 2], ['tinder', 1.6], ['soup_qh', 1.5]]], foe: { danhu: 'dh_wolf', zhenbei: 'zb_shanhui', hanyuan: 'hyn_shuhu' }, foeN: 3, tile: 'snow', mk: -1,
    need: ['wood', 4, '木柴'], race: ['kuafu', 'drift', '夸父'],
    tag: ['天邊壓著一道白', '大雪封路', '牲口缺草、鎮上省柴', '鏟雪開路', '雪停了'],
    omen: ['「耳朵貼著牆聽，風裡有沙沙聲。這是要連著下的雪。」', '「羊今天不肯出圈，擠成一團。老人說這是白災的前頭。」', '「多劈兩擔柴吧，我娘那年就是柴先沒的。」'],
    talk: ['「門推不開，是雪堵的。先鏟門，再鏟路。」', '「草捆都壓在雪底下，牲口餓得啃柱子。」', '「一家一天三塊柴，衙門定的。大家擠一間屋，暖和。」'],
    good: ['「路是大家一鏟一鏟開的，我記得有你。」', '「牲口都熬過來了，今天還下了奶。」'], bad: ['「路是開了，柴價還沒下來。」', '「草不夠，好幾家把羊先賣了。」'],
    acts: { drift: { n: '鏟雪開路', o: 'YG_DRIFT', c: 4, r: [3, 13], t: 60, p: [1, 3], pts: 1, fat: 9, luck: ['yg_bing', .4], say: '你一鏟一鏟把路清出來，後頭的人跟著往前走。' },
      hay: { n: '替牲口扒草', o: 'YG_HAY', c: 3, r: [5, 16], t: 40, p: [2, 3], pts: 1, fat: 6, say: '你把草捆從雪裡刨出來，拍掉冰碴，送到圈邊。羊擠過來，嚼得沙沙響。' } },
    watch: '你守著火盆，添了一夜的柴。天亮時盆還紅著，屋裡睡著的人一個個出來烤手。', what: '連日大雪：路封、牲口缺草、木柴貴兩倍半。鎮北驛站的坐騎要等雪開了才運得動。', help: '鏟雪、替牲口扒草、送柴、守火盆' },
  mei: { n: '霉雨', region: 'dongshan', maps: ['zhendong', 'miaoqun', 'fusang'], se: 1, from: 2, st: [['預兆', 2], ['連雨', 4], ['生霉', 3], ['餘波', 3]], b: 1,
    hub: { zhendong: [46, 42], miaoqun: [36, 50], fusang: [54, 44] }, who: { zhendong: 'zd_tunwei', miaoqun: 'ds_tea', fusang: 'fsg_elder' }, town: 'zhendong',
    wx: (p, d, h) => (p === 1 ? ((h >= 5 && h < 9) || (h >= 15 && h < 18) ? 'downpour' : 'rain') : p === 2 ? (h < 10 ? 'heavyfog' : h < 18 ? 'rain' : 'fog') : 'overcast'),
    px: [[['zd_cha', 1.7], ['fsg_tea', 1.6], ['tea', 1.5], ['tinder', 1.8], ['wood', 1.8], ['dsx_xun', .6], ['yg_gu', .7]]], tile: 'wet', mk: -1,
    need: ['wood', 4, '乾柴'], race: ['yanhuo', 'tea', '厭火'],
    tag: ['螞蟻搬家', '連日大雨', '茶生霉、菇滿坡', '天開了'],
    omen: ['「螞蟻往樑上搬，一搬就是一整排。這雨要下上十天半個月。」', '「柱子在冒汗，你摸摸。霉雨快來了。」', '「被子今天不曬，往後十天都沒得曬。」'],
    talk: ['「茶葉一潮就完了，得一直烘。」', '「石階滑，扶著走。昨天我連人帶簍坐到底。」', '「雨是煩，菇倒是一夜一坡。撿幾朵煮湯去。」'],
    good: ['「這幾天的茶是你幫著烘的，泡一杯給你嚐。」', '「路墊得真好，今天挑擔子上來一步都沒滑。」'], bad: ['「今年的茶一股霉味，賣不起價。」', '「路還是爛的，鞋都丟了一只。」'],
    acts: { pud: { n: '鋪石墊路', o: 'YG_PUD', c: 4, r: [3, 13], t: 50, p: [1, 2], pts: 1, fat: 8, say: '你搬來石板一塊塊壓進泥裡，踩了踩，不晃了。' },
      tea: { n: '翻茶烘焙', o: 'YG_TEA', v: 1, c: 3, r: [2, 10], t: 40, p: [1, 2], pts: 1, fat: 4, get: ['tea', 1], say: '你把焙籠裡的茶翻了三遍，潮氣散了，香氣慢慢出來。人家包了一小包給你。' },
      mush: { n: '採菇', o: 'YG_MUSH', v2: 2, c: 6, r: [10, 26], t: 5, p: [1, 3], pts: 0, fat: 1, get: ['yg_gu', 1], say: '你掐下一朵雨花菇，帽上的水珠滾了你一手。' } },
    watch: '你守著焙火過了一夜，火不能大也不能滅。天亮時茶葉捲得緊緊的。', what: '連旬不晴：茶生霉、路爛、乾柴缺，山上的菇倒是一夜一坡。早上雨大，趕集往後順延。', help: '墊路、烘茶、送乾柴、守焙火，順便採菇' },
  hui: { n: '落灰', region: 'nanshan', maps: ['yanzhou', 'qingqiu', 'ganyuan'], se: 2, from: 6, st: [['預兆', 2], ['噴灰', 3], ['掃灰', 3], ['餘波', 3]], b: 2,
    hub: { yanzhou: [46, 30], qingqiu: [54, 26], ganyuan: [44, 38] }, who: { yanzhou: 'yzu_elder', qingqiu: 'qq2_farmer', ganyuan: 'gy2_tea' }, town: null,
    wx: (p, d, h) => (p === 1 ? (h >= 6 && h < 18 ? 'heavyfog' : 'fog') : p === 2 ? (h < 9 ? 'fog' : 'overcast') : 'overcast'),
    px: [[['yzu_water', 2], ['ev2_water', 2], ['wn_strip', 1.8], ['ye_cai', 1.6], ['cabbage', 1.6], ['qq2_fruit', 1.5], ['berry', 1.5]]], foe: { yanzhou: 'yzu_rat', qingqiu: 'qq2_guan', ganyuan: 'gy2_quru' }, foeN: 3, tile: 'ash', sky: 'ash', veil: 1,
    need: ['wn_strip', 2, '乾淨布條'], race: ['yanhuo', 'ash', '厭火'],
    tag: ['山口冒白氣', '灰落個不停', '掃田、清井', '天藍回來了'],
    omen: ['「井水早上是溫的。你摸摸井沿，也是溫的。」', '「狗對著南邊的山叫了一夜。」', '「山口那股白氣直直往上，風都吹不歪。要落灰了。」'],
    talk: ['「菜葉上一層灰，拍一拍還能吃。」', '「井先蓋起來，灰進了井，三天喝不得。」', '「灰裡有東西會發亮，掃的時候留個神。」'],
    good: ['「田掃得早，菜都活了。這一季該謝你。」', '「井水又是甜的，你蓋的那塊板我收著呢。」'], bad: ['「灰吃進土裡，這一季的菜都瘦。」', '「水還是澀的，得再淘一回井。」'],
    acts: { ash: { n: '掃灰運走', o: 'YG_ASH', c: 4, r: [3, 13], t: 60, p: [1, 2], pts: 1, fat: 9, say: '你把灰一筐筐鏟走，底下的菜苗又綠了。' },
      well: { n: '蓋井口', o: 'YG_WELL', v: 1, c: 2, r: [2, 9], t: 30, p: [1, 2], pts: 1, fat: 3, say: '你撈掉浮灰，拿木板蓋好井口，壓上石頭。' },
      glass: { n: '撿起來', o: 'YG_GLASS', v2: 2, c: 5, r: [9, 26], t: 5, p: [1, 3], pts: 0, fat: 1, get: ['yg_li', 1], say: '你從灰裡挑出一塊青綠的琉璃，吹一吹，亮晶晶的。' } },
    watch: '你守了一夜，看見火星飄過來就拿濕布拍掉。天亮時屋頂的草一根都沒焦。', what: '山口噴灰，日頭像蒙了紗。田要掃、井要蓋，喝的水和青菜都貴；沒遮口鼻在外頭走容易累。', help: '掃灰、蓋井、送布條、守一夜火星，灰裡還撿得到東西' },
  zhang: { n: '瘴潮', region: 'nanshan', maps: ['zhaoyao', 'zhennan'], se: 1, from: 8, st: [['預兆', 2], ['漫瘴', 4], ['瘴濃', 2], ['餘波', 3]], b: 3,
    hub: { zhaoyao: [60, 42], zhennan: [78, 34] }, who: { zhaoyao: 'zy_herb', zhennan: 'zn_farmer' }, town: 'zhennan',
    wx: (p, d, h) => (p === 1 ? (h < 9 || h >= 19 ? 'fog' : 'overcast') : p === 2 ? (h < 11 || h >= 17 ? 'heavyfog' : 'fog') : 'overcast'),
    px: [[['zhang_ai', 1.8], ['leaf_qx', 1.7], ['mint', 1.6], ['mint_water', 1.6], ['pot_hp', 1.4], ['gc_dan', 1.6], ['herb_zx', 1.5]]], foe: { zhaoyao: 'nsb_snake', zhennan: 'zn_snake' }, foeN: 4, sky: 'mist', veil: 1, mk: -1,
    need: ['leaf_qx', 3, '清心葉'], race: ['baimin', 'mug', '白民'],
    tag: ['霧帶甜味', '瘴氣漫出來', '瘴最濃的兩天', '瘴退了'],
    omen: ['「聞到沒有？林子那邊的霧是甜的。甜的霧別吸。」', '「青蛙昨晚一隻都沒叫。」', '「艾草先掛起來。我阿嬤說，蛇往路上爬，瘴就跟在後頭。」'],
    talk: ['「面巾蒙好再出城，艾草水浸過的那種。」', '「藥一天一個價，清心葉都搶光了。」', '「夜裡林邊開紫花，瘴越濃開得越旺，採藥的都等這幾天。」'],
    good: ['「那鍋藥湯我家喝了三碗，沒人倒下。」', '「艾煙熏過的街，到今天還香。」'], bad: ['「藥價還沒下來，咳嗽的人倒不少。」', '「蛇還賴在路邊，走路看著點。」'],
    acts: { mug: { n: '點艾草盆', o: 'YG_MUG', v: 1, c: 4, r: [2, 10], t: 15, p: [1, 2], pts: 1, fat: 2, say: '艾草燒起來，白煙一縷縷往街上漫，苦香苦香的。' },
      pot: { n: '熬一鍋藥湯', o: 'YG_POT', c: 1, r: [2, 6], t: 60, p: [1, 2], pts: 2, fat: 5, need: ['leaf_qx', 2], say: '你把清心葉撕碎下鍋，慢慢攪了一小時，一碗一碗盛給排隊的人。' },
      orch: { n: '採瘴夜蘭', o: 'YG_ORCH', v2: 2, c: 5, r: [11, 28], t: 10, p: [1, 2], pts: 0, fat: 2, night: 1, get: ['yg_lan', 1], say: '你屏著氣掐下一枝紫蘭，花瓣還在發著微光。' } },
    watch: '你守著艾煙過了一夜，煙一淡就添一把。天亮時街上聞不到那股甜味。', what: '瘴氣從林子裡漫出來。藥貴、蛇多；沒蒙面巾在鎮外走容易累。', help: '點艾盆、熬藥湯、送清心葉、守一夜艾煙，夜裡能採瘴夜蘭' },
  gang: { n: '罡風季', region: 'kunlun', maps: ['kunlun', 'sanwei'], se: 0, from: 10, st: [['預兆', 2], ['起風', 3], ['狂風', 3], ['餘波', 3]], b: 4,
    hub: { kunlun: [76, 32], sanwei: [16, 18] }, who: { kunlun: 'kl_cook', sanwei: 'sw3_keeper' }, town: null, wind: [0, 2, 3, 1],
    wx: (p) => (p === 0 ? 'clear' : p === 2 ? 'overcast' : ''),
    px: [[['kl_jade', .75], ['kl_jadebit', .7], ['kl_ration', 1.4], ['food', 1.3], ['hs2_rope', 1.8]]], foe: { kunlun: 'kl_tulou', sanwei: 'sw3_ao' }, foeN: 2, sky: 'wind',
    need: ['ration', 3, '烤肉乾糧'], race: ['yumin', 'flag', '羽民'],
    tag: ['雲跑得比馬快', '風大，騎不得', '罡風', '風歇了'],
    omen: ['「山頂那朵雲被扯成一條線。後天起別騎馬。」', '「烏鴉都貼著地飛，不肯上去。」', '「把帽帶繫緊，罡風季要來了。」'],
    talk: ['「採玉的都回來了，風裡站不住腳。玉倒是便宜了。」', '「風馬旗掛起來，看旗就知道哪條路背風，馬也敢走。」', '「棚子綁兩道繩，還不夠就壓石頭。」'],
    good: ['「旗陣是你幫著立的，這幾天走山路都看它。」', '「棚子一頂都沒掀，真稀罕。」'], bad: ['「掀了三頂棚，布都不曉得飛到哪座山去了。」', '「旗倒了沒人扶，馬到現在還怕。」'],
    acts: { flag: { n: '重掛風馬旗', o: 'YG_FLAG', v: 1, c: 3, r: [4, 13], t: 45, p: [0, 2], pts: 1, fat: 7, say: '你把旗繩重新拉緊，一排彩旗嘩地展開，全都指著同一邊。' },
      stall: { n: '綁棚壓石', o: 'YG_STALL', v: 1, c: 3, r: [2, 10], t: 30, p: [1, 2], pts: 1, fat: 5, say: '你把棚布拉平綁牢，四角各壓一塊石頭。風再來，只是抖了抖。' },
      jade: { n: '撿石頭', o: 'YG_JADE', v2: 2, c: 5, r: [10, 26], t: 5, p: [2, 3], pts: 0, fat: 1, get: ['kl_jadebit', 1], say: '風把沙土吹開，你撿起一塊潤潤的玉屑。' } },
    watch: '你攥著繩頭守了一夜，哪邊鬆了就跑去哪邊。天亮時棚子都還在。', what: '風大得騎不了馬，採玉人都回來了：玉便宜、吃的貴。重掛三處風馬旗，那張圖就能騎了。', help: '重掛風馬旗、綁棚、送乾糧、守一夜繩頭，風還會把玉屑吹出來' },
  chao: { n: '大退潮', region: 'haiwai', maps: ['qigong', 'sanshen', 'heishui'], se: 2, from: 12, st: [['預兆', 2], ['退潮', 3], ['回潮', 2], ['餘波', 3]], b: 5,
    hub: { qigong: [90, 42], sanshen: [58, 18], heishui: [44, 36] }, who: { qigong: 'qg_boat', sanshen: 'ss3_old', heishui: 'hs2_fish' }, town: null, sea: [0, 5, 2, 0],
    wx: (p, d, h) => (p === 1 ? 'clear' : p === 2 ? (h < 10 ? 'fog' : 'overcast') : ''),
    px: [[['hs2_clam', .6], ['hwx_crab', .6], ['hwx_kelp', .6], ['nsb_oyster', .6], ['hs2_rope', 1.7], ['river_fish', 1.6], ['hwx_flyfish', 1.6], ['hwx_eel', 1.5]]], foe: { qigong: null, sanshen: 'ss3_crab', heishui: 'hs2_crab' }, foeN: 2,
    need: ['hs2_rope', 2, '船繩'], race: ['qigong', 'boat', '奇肱'],
    tag: ['海鳥往岸上飛', '海退出好遠', '潮水回頭', '海回來了'],
    omen: ['「水鳥今天全站在屋脊上，沒有一隻下海。」', '「井裡的水低了半尺。海要退了，退得很遠那種。」', '「船先拖上來，不然過兩天就擱在那兒了。」'],
    talk: ['「平常走不到的灘都露出來了，撿螺去！聽見鑼就回來。」', '「船擱著開不了，只有趁早上那一口水。」', '「我爺爺說，退多遠，就回來多高。潮標先插好。」'],
    good: ['「潮標插得準，水漲到第三格就停，跟你說的一樣。」', '「那條船下水了，頭一網給你留了條魚。」'], bad: ['「水回來得急，岸邊的東西漂走不少。」', '「船底曬裂了，還在補。」'],
    acts: { boat: { n: '推船下滾木', o: 'YG_BOAT', v: 1, c: 2, r: [3, 14], t: 60, p: [1, 2], pts: 1, fat: 9, say: '你跟船家墊好滾木，喊著號子，把船一寸一寸推正了。' },
      pole: { n: '立潮標', o: 'YG_POLE', v: 1, c: 3, r: [3, 14], t: 30, p: [1, 2], pts: 1, fat: 4, say: '你把紅白木桿插進沙裡，用石頭圍緊。水到哪一格，遠遠就看得見。' },
      shell: { n: '撿螺', o: 'YG_SHELL', v2: 2, c: 8, sea: 1, r: [0, 90], t: 5, p: [1, 1], pts: 0, fat: 1, get: ['yg_bei', 1], say: '你從濕沙裡拔出一只大螺，水嘩啦啦流了一地。' } },
    watch: '你提著鑼守了一夜潮。水一動你就敲，灘上的人都收拾好回來了。', what: '海退得很遠，露出平常到不了的灘，螺和貝撿不完；船只有早上開。兩三天後潮水就回頭。', help: '推船、立潮標、送船繩、守一夜潮，灘上撿螺' }
};
const YG_IDS = Object.keys(YG_EV);
for (const id of YG_IDS) { const E = YG_EV[id]; E.id = id; E.px = E.px[0]; E.len = E.st.reduce((n, s) => n + s[1], 0); }

const ygS = () => { const X = S.yg || (S.yg = {}); for (const k of ['r', 'v', 'mem']) if (!X[k]) X[k] = {}; if (!X.hist) X.hist = []; return X; };
const ygLive = () => !window.ACT_FAST || !!window.YG_FORCE || !!window.REVT_FORCE;
const _ygC = new Map();
// 那一年那件大事從哪天開始；沒有回 0
function ygStart(id, y) {
  const key = wseed() + id + y; if (_ygC.has(key)) return _ygC.get(key);
  const E = YG_EV[id], SD0 = SHL_DATA.TIME.SEASON_DAYS, r = y < 0 || wr('yg:' + id, y, 0) >= YG.P ? 0 : y * SD0 * 4 + E.se * SD0 + E.from + Math.floor(wr('yg:' + id, y, 1) * (SD0 - E.from - E.len + 2));
  _ygC.set(key, r); return r;
}
function ygAt(id, d) {
  const E = YG_EV[id], F = window.YG_FORCE; let s;
  if (F) { if (F.id !== id) return null; s = F.start || day() - (F.day || 1) + 1; } else if (window.ACT_FAST) return null; else s = ygStart(id, Math.floor((d - 1) / (SHL_DATA.TIME.SEASON_DAYS * 4)));
  let n = d - s; if (!s || n < 0 || n >= E.len) return null;
  let p = 0; while (n >= E.st[p][1]) n -= E.st[p++][1];
  return { id, E, start: s, day: d - s + 1, p, k: E.st[p][0], left: E.st[p][1] - n, main: p > 0 && p < E.st.length - 1, aft: p === E.st.length - 1 };
}
const YG_BYMAP = {}; for (const id of YG_IDS) for (const m of YG_EV[id].maps) YG_BYMAP[m] = id;
const ygOf = (m, d = day()) => { const id = YG_BYMAP[m]; return id && S ? ygAt(id, d) : null; };
const ygNow = () => YG_IDS.map(id => ygAt(id, day())).filter(Boolean);
function ygRec(e) {
  const R = ygS().r; let r = R[e.id];
  if (!r || r.st !== e.start) { if (r && !r.end) ygClose(e.id, r); r = R[e.id] = { st: e.start, pts: 0, n: {}, dn: {}, foe: {}, seen: {} }; }
  return r;
}
const ygGood = (e) => { const r = S.yg && S.yg.r && S.yg.r[e.id]; return !!r && r.st === e.start && r.pts >= YG.GOOD; };
// 過去的一次記進大事頁
function ygClose(id, r) {
  if (r.end) return; r.end = 1; const E = YG_EV[id], did = Object.keys(r.n).map(k => (k === 'don' ? `捐了 ${r.n[k]} 回` : k === 'watch' ? `守了 ${r.n[k]} 夜` : k === 'sell' ? `照價讓貨 ${r.n[k]} 回` : k === 'gouge' ? `抬價賣 ${r.n[k]} 回` : `${E.acts[k].n} ${r.n[k]} 處`));
  ygS().hist.unshift({ id, d0: r.st, line: `${FAR.NAME[E.region]}${E.n}過去了。${did.length ? `你${did.join('、')}。` : '你沒有插手。'}${r.pts >= YG.GOOD ? '大家熬得還算順。' : ''}` }); ygS().hist.length = Math.min(ygS().hist.length, YG.HIST);
}

/* ---------- 天候、風、價錢、市集、田、坐騎、船 ---------- */
const ygWxMap = (loc) => loc || (S && MAPS[mapId()] ? MAPS[mapId()].wx || mapId() : '');
{ const W0 = SHL_TIME.weatherHere; SHL_TIME.weatherHere = function (t, loc) {
  const w = W0.apply(this, arguments), m = S && ygLive() ? ygWxMap(loc) : ''; if (!m || !MAPS[m] || SHL_TIME._forced().wx) return w;
  const d = Math.floor(t / 1440) + 1, h = (t % 1440) / 60, e = YG_BYMAP[m] && ygOf(m, d); if (e) return (!e.aft && e.E.wx(e.p, e.day, h)) || w;
  const R = MAPS[m].region, v = R && (!window.ACT_FAST || window.REVT_FORCE) ? revtAt(R, d) : null, Q = v && YR[v.id]; return Q && Q.wx && REVT[v.id].maps.includes(m) ? Q.wx(h) || w : w;
}; }
{ const N0 = SHL_TIME.windAt; SHL_TIME.windAt = function (a, b) {
  const w = N0.apply(this, arguments); if (b !== undefined || !S || !ygLive() || 'wind' in SHL_TIME._forced()) return w;
  const e = ygOf(mapId(), Math.floor(a / 1440) + 1); return e && e.E.wind ? Object.assign({}, w, { level: Math.max(w.level, e.E.wind[e.p]) }) : w;
}; }
// 西山的大事傳到外區：哪幾區、哪些貨、倍數、當地人的一句
const YG_ECHO = {
  plague: { rg: 0, px: [['pot_hp', 1.3], ['herb_zx', 1.3], ['leaf_qx', 1.3], ['pot_zx', 1.3], ['mint', 1.3]], t: '「西山鬧時疫，藥都往那邊送。這裡的藥也跟著貴了。」' },
  drought: { rg: ['beishan', 'dongshan', 'nanshan'], px: [['food', 1.25], ['millet', 1.3], ['corn', 1.3], ['zd_mi', 1.3]], t: '「西山大旱，糧商一車車往那邊運，這裡的米也漲了。」' },
  flood: { rg: ['nanshan', 'dongshan'], px: [['wood', 1.4], ['wood_hard', 1.4], ['hs2_rope', 1.3]], t: '「西山淹水，搭橋修屋要木頭，連我們這裡都來收。」' },
  king: { rg: ['beishan', 'kunlun'], px: [['hide', 1.3], ['hide_fine', 1.3], ['leather_t', 1.3], ['pot_hp', 1.2]], t: '「西山出了獸王，獵戶都不敢進山，皮子貴了。」' },
  snow: { rg: ['beishan', 'kunlun'], px: [['ration', 1.3], ['bread', 1.3], ['soup_qh', 1.3], ['wood', 1.3]], t: '「灰窯被雪封了，路過的糧車都往那邊繞。」' },
  tide: { rg: ['kunlun', 'haine'], px: [['td_ward', 1.5], ['zhang_ai', 1.3], ['huangzhi', 1.3], ['zhusha', 1.3]], t: '「西山起紅霧，符紙朱砂都被買走了。」' },
  feud: { rg: ['haine', 'nanshan'], px: [['ore_fe', 1.3], ['pig_iron', 1.3], ['pot_hp', 1.2]], t: '「西山兩邊在打，鐵料一船船往那邊去。」' },
  rotate: { rg: ['kunlun', 'beishan'], px: [['ration', 1.2], ['tea', 1.2]], t: '「白虎軍換防，路上多了一隊兵，吃的也貴一點。」', men: 1 }
};
const ygEcho = (m = mapId()) => { const e = evtNow(), X = e && YG_ECHO[e.key], r = regionOf(m); return X && r !== 'xishan' && (!X.rg || X.rg.includes(r)) ? X : null; };
const ygPx = (L, id) => { let v = 1; for (const [k, m] of L) if (k === id) return m; else if (k === 'food' && ITEMS[id] && ITEMS[id].t === 'food') v = m; return v; };
// 這裡現在這樣貨是平常的幾倍：大事正事中照表；餘波裡沒人出力的還貴一成半；區事件沒人管的那幾天、西山的餘波
function ygPrice(id) {
  if (!S || !ITEMS[id]) return 1; const m = mapId(), e = ygOf(m); let v = 1;
  if (e && e.main) v = ygPx(e.E.px, id); else if (e && e.aft && !ygGood(e) && ygPx(e.E.px, id) > 1) v = YG.LATE;
  const a = ygrAft(m), X = ygEcho(m); if (a && !a.ok && a.Q.px) v *= ygPx(a.Q.px, id); if (X) v *= ygPx(X.px, id);
  return v;
}
PRICE_MULTS.push((e, id) => ygPrice(id)); SELL_MULTS.push((e, it) => ygPrice(it.id));
{ const T0 = xamDayTier; xamDayTier = function (town, tier) { const v = T0(town, tier), e = ygOf(xamMap(town)); return e && e.main && e.E.mk ? Math.max(1, v + e.E.mk) : v; }; }
{ const X0 = xamStep; xamStep = function (id, L, d) { const r = X0(id, L, d), e = ygOf(xamMap(id), d); if (e && e.main && e.E.mk) L.v = r2(clamp(L.v - 2, 15, 85)); return r; }; }   // 大事那幾天繁榮每天多掉 2
// 田（farm2.js 三處）：雪蓋著不長、霉雨泡熟的作物、瘴潮生蟲；當地出力分有 3 分（草蓆蓋了、溝挖了）就沒事
const YG_FARM = { bei: 'bai', dong: 'mei', nanx: 'zhang' };
{ const E0 = farmEndDay; farmEndDay = function (d) {
  const F = fmS(), hit = F.plots.map(p => { const id = YG_FARM[p.site], e = id && p.crop && ygAt(id, d); return e && e.main && !(S.yg && S.yg.r && S.yg.r[id] && S.yg.r[id].st === e.start && S.yg.r[id].pts >= 3) ? [p, id, p.grow, p.st] : null; }).filter(Boolean);
  E0(d);
  for (const [p, id, g0, s0] of hit) {
    if (id === 'bai' && p.st === 'grow' && s0 === 'grow') p.grow = g0;
    if (id === 'mei' && p.st === 'ripe' && !p.flood && wr('yg:mei' + p.x, d, p.y) < .3) { p.flood = 1; fmLog(p, `雨泡久了，${fmCropName(p)}發霉，收成要減半。`, 'bad'); }
    if (id === 'zhang' && p.st === 'grow' && !p.bug && wr('yg:zh' + p.x, d, p.y) < .3) { p.bug = d + 1; fmLog(p, `瘴氣裡生了蟲，${fmCropName(p)}的葉子上都是洞。兩天內灑薄荷水就沒事。`, 'bad'); }
  }
}; }
// 罡風：騎不得；那張圖的風馬旗掛好三處就能騎
const ygNoRide = () => { const e = S && ygOf(mapId()); return !!(e && e.id === 'gang' && e.main && outdoors() && ygDone(e, 'flag') < 3); };
const ygDone = (e, a, m = mapId()) => { const r = S.yg && S.yg.r && S.yg.r[e.id]; return r && r.st === e.start ? Object.keys(r.dn).filter(k => k.startsWith(m + ':' + a + ':')).length : 0; };
{ const M0 = mountOn; mountOn = function () { if (ygNoRide()) { log('罡風颳得馬直打轉，騎不上去。把這一帶的風馬旗重新掛好三處，馬認得背風的路，就敢走了。', 'bad'); return false; } return M0.apply(this, arguments); }; }
// 白災：雪沒開（鎮北城沒鏟夠三處、也還沒到開路那段）時，別站的坐騎運不進出鎮北驛站
{ const H0 = xrHaul; xrHaul = function (i, s) { const e = ygAt('bai', day()), h = zqS().herd[i]; if (e && (e.p === 1 || e.p === 2) && h && h.at !== s && (h.at === 'bei' || s === 'bei') && ygDone(e, 'drift', 'zhenbei') < 3) return '大雪封路，鎮北驛站的車馬出不去也進不來。等路鏟開吧。'; return H0(i, s); }; }
// 大退潮：船只有早上那一口水開
{ const F0 = ferryNo; ferryNo = function (from, to) { const w = [from, to].map(s => FERRY_STOPS[s] && ygOf(FERRY_STOPS[s].map)).find(e => e && e.id === 'chao' && e.k === '退潮'); return w && hour() >= 10 ? '海退遠了，船擱著，明早十點前才開' : F0(from, to); }; }
// 瘴潮、落灰：在鎮外沒蒙口鼻，每半小時多累一點
const YG_VEIL = ['yg_mian', 'kl_mask', 'wg3_veil', 'qq2_mask'];
let YG_VT = 0;
{ const TP0 = tickPlayer; tickPlayer = function (o) {
  TP0(o); if (!S || !ygLive() || S.t - YG_VT < 30 && S.t >= YG_VT) return; YG_VT = S.t;
  const e = ygOf(mapId()); if (!e || !e.main || !e.E.veil || !outdoors() || inTown(P.x, P.y) || BIN[K(P.x, P.y)] >= 0 || YG_VEIL.includes(P.eq && P.eq.head)) return;
  P.fat = Math.min(100, (P.fat || 0) + 2); if (!ygRec(e).seen.veil) { ygRec(e).seen.veil = 1; log(e.id === 'zhang' ? '甜膩的瘴氣往鼻子裡鑽，走幾步就喘。救急棚有浸過艾水的面巾。' : '灰嗆得你直咳，走幾步就喘。救急棚有蒙口鼻的面巾。', 'bad'); }
}; }

/* ---------- 擺在哪裡：從這張圖的入口走得到、四周都空、不在屋裡、盡量不占路 ---------- */
let YG_MAP = null;   // 這張圖算一次：reach 走得到、ok 可以擺（2＝在路上，沒別處才用）
function ygMap() {
  if (YG_MAP && YG_MAP.m === CUR_MAP && YG_MAP.g === GR) return YG_MAP;
  const N = MW * MH, reach = new Uint8Array(N), mine = new Set(EV2_KS.map(q => q[0])), M = MAPS[CUR_MAP], at = (x, y) => passable(x, y) || mine.has(K(x, y)), q = [];
  const s = [M.entry, [P.x, P.y]].find(([x, y]) => at(x, y)) || [P.x, P.y]; reach[K(...s)] = 1; q.push(K(...s));
  for (let i = 0; i < q.length; i++) { const x = q[i] % MW, y = (q[i] / MW) | 0; for (const [a, b] of DIRS) { const u = x + a, v = y + b, k = K(u, v); if (inb(u, v) && !reach[k] && at(u, v)) { reach[k] = 1; q.push(k); } } }
  // 人固定要站的地方、進圖的那一格不擺；木地板是沒分間的船屋裡頭，也不擺
  const no = new Set([K(...M.entry)]); for (const e of S.ents) for (const c of (DEF[e.def] && DEF[e.def].sched) || []) no.add(K(c[1], c[2]));
  const ok = new Uint8Array(N); for (let y = 2; y < MH - 2; y++) for (let x = 2; x < MW - 2; x++) { const k = K(x, y); if (!reach[k] || no.has(k) || BIN[k] >= 0 || GR[k] === G.WOOD || GR[k] === G.SHALLOW || GR[k] === G.DEEP) continue; let n = 1; for (let b = -1; b <= 1 && n; b++) for (let a = -1; a <= 1; a++) { const j = K(x + a, y + b); if (!reach[j] || (OB[j] && !mine.has(j))) { n = 0; break; } } ok[k] = n ? (ROAD[k] ? 2 : 1) : 0; }
  return YG_MAP = { m: CUR_MAP, g: GR, reach, ok, sp: {} };
}
// 圍著 hub、離 r[0]–r[1] 格，挑 n 處；彼此隔開三格。tag 決定花樣，同一次事件每回算都一樣
// near：只要三格內有這幾種地面的（水邊、田邊、冰邊）
function ygSpots(tag, hub, r, n, used, sea, near) {
  const C = ygMap(), key = tag; if (C.sp[key]) { for (const q of C.sp[key]) used.push(q); return C.sp[key]; }
  const N = near && new Set(near.map(g => G[g])), by = (x, y) => { for (let b = -3; b <= 3; b++) for (let a = -3; a <= 3; a++) if (N.has(GR[K(x + a, y + b)])) return 1; return 0; };
  const L = []; for (let y = 3; y < MH - 3; y++) for (let x = 3; x < MW - 3; x++) { const k = K(x, y), d = Math.hypot(x - hub[0], y - hub[1]); if (sea ? YG_SEA && YG_SEA.dry.has(k) && !OB[k] : C.ok[k] && d >= r[0] && d <= r[1] * 2) L.push([x, y, h2(x, y, tag.split('').reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 99991, 7)) + (d > r[1] ? 9 : 0) + (C.ok[k] === 2 ? 3 : 0) + (N && C.ok[k] && !by(x, y) ? 20 : 0)]); }
  L.sort((a, b) => a[2] - b[2]); const out = [];
  for (const gap of [4, 3, 2]) for (const q of L) { if (out.length >= n) break; if (used.every(u => Math.max(Math.abs(u[0] - q[0]), Math.abs(u[1] - q[1])) >= gap)) { out.push(q); used.push(q); } }
  return C.sp[key] = out;
}
const YG_HIT = new Map();   // 這張圖現在擺著的：格 → { a 事, i 第幾處 } | { board } | { fire } | { v 區事件, i }
function ygWant() {
  YG_HIT.clear(); if (!S || !P || CUR_MAP !== mapId() || !outdoors() || !ygLive()) return [];
  const m = mapId(), e = ygOf(m), out = [], used = [], put = (q, o, v, hit) => { const k = K(q[0], q[1]); YG_HIT.set(k, hit); out.push([q[0], q[1], o, v]); };
  if (e && !e.aft) {
    const E = e.E, r = ygRec(e), hub = E.hub[m], T = e.id + e.start;
    const b = ygSpots(T + 'b', hub, [2, 12], 1, used)[0], f = ygSpots(T + 'f', hub, [3, 12], 1, used)[0];
    if (b) put(b, O.YG_BOARD, E.b, { board: 1 }); if (f && e.p > 0) put(f, O.YG_FIRE, S.t % 1440 >= 1080 || S.t % 1440 < 360 ? 1 : 0, { fire: 1 });
    for (const a in E.acts) { const A = E.acts[a]; if (A.sea && e.p !== 1) continue;
      ygSpots(T + a, hub, A.r, A.c, used, A.sea).forEach((q, i) => { const done = r.dn[m + ':' + a + ':' + i]; if (e.p < A.p[0] || e.p > A.p[1]) { if (done && A.v) put(q, O[A.o], A.v, { a, i, done: 1 }); return; } if (done && !A.v) return; put(q, O[A.o], A.v2 ? i % A.v2 : done ? 1 : 0, { a, i, done: done ? 1 : 0 }); }); }
  }
  const v = revtOfMap(m), Q = v && (!window.ACT_FAST || window.REVT_FORCE) && YR[v.id];
  if (Q) { const r = ygrRec(v); ygSpots(v.id + v.start, Q.hub && Q.hub[m] || ygHub(m), Q.r || [3, Q.at ? 22 : 13], Q.c || 1, used, 0, Q.at).forEach((q, i) => { if (r.dn[i] === undefined) put(q, O[Q.o], i % OBJSPR[O[Q.o]].v.length, { v: v.id, i }); }); }
  if (out.some(([x, y, o]) => OB[K(x, y)] !== o)) EV2_KEY = '';   // 剛才有人站著沒擺成的，這次再試
  return out;
}
const YG_HUB = { heishui: [44, 36] }; const ygHub = (m) => { for (const id of YG_IDS) if (YG_EV[id].hub[m]) return YG_EV[id].hub[m]; return YG_HUB[m] || MAPS[m].entry; };
let YG_WK = '', YG_WL = [];
EV2_OBJ.push(() => {   // 每格都會叫：同一刻鐘、沒做事就用上回算好的
  if (!S || !P) return []; const F = window.YG_FORCE, V = window.REVT_FORCE, k = [mapId(), CUR_MAP, S.t / 15 | 0, S.seed, S.yg && S.yg.c, F && F.id + F.day, V && V.id + V.day, YG_SEA && YG_SEA.n].join();
  if (k !== YG_WK || (YG_MAP && YG_MAP.g !== GR)) { YG_WL = ygWant(); YG_WK = k; } return YG_WL;
});
const ygTouch = () => { const X = ygS(); X.c = ((X.c || 0) + 1) % 1e6; };

/* ---------- 大退潮的灘面：岸邊往外幾格的水換成沙，再外一圈淺水；過了換回來 ---------- */
// shortcut: 換潮時整張地表重畫一次（跟頭一回進那張圖一樣久），一次大退潮最多三回；嫌頓再改成只補岸邊那一帶
const YG_DRY = {};   // 每張圖地表快取畫的是退幾格（人不在時過去了，回來要重畫）
let YG_SEA = null;   // { g: GR, m, n 退幾格, was: [[格, 原來]], dry: Set }
function ygSeaSync() {
  if (!S || !P || CUR_MAP !== mapId()) return; const e = ygOf(mapId()), n = e && e.E.sea ? e.E.sea[e.p] : 0;
  if (YG_SEA && YG_SEA.g !== GR) YG_SEA = null; if ((YG_SEA ? YG_SEA.n : 0) === n && (YG_DRY[CUR_MAP] || 0) === n) return;
  const first = !YG_SEA; if (YG_SEA) for (const [k, g] of YG_SEA.was) if (GR[k] !== g) GR[k] = g;
  YG_SEA = null;
  if (n) {
    const sand = { qigong: G.QG_SAND, sanshen: G.SS3_SAND, heishui: G.MUD }[CUR_MAP], skip = CUR_MAP === 'heishui' ? new Set([...HS2_FLOOD, ...HS2_SHOAL, ...HWX_TIDE.piers.map(([x, y]) => K(x, y))]) : new Set(), D = new Int8Array(MW * MH).fill(-1), q = [], was = [], dry = new Set();
    for (let k = 0; k < MW * MH; k++) if (GR[k] !== G.DEEP && GR[k] !== G.SHALLOW && BIN[k] < 0 && passable(k % MW, (k / MW) | 0)) { D[k] = 0; q.push(k); }
    for (let i = 0; i < q.length; i++) { const k = q[i], x = k % MW, y = (k / MW) | 0; if (D[k] >= n + 2) continue; for (const [a, b] of DIRS) { const u = x + a, v = y + b, j = K(u, v); if (u < 1 || v < 1 || u >= MW - 1 || v >= MH - 1 || D[j] >= 0 || (GR[j] !== G.DEEP && GR[j] !== G.SHALLOW)) continue; D[j] = D[k] + 1; q.push(j); } }
    for (let k = 0; k < MW * MH; k++) if (D[k] > 0 && !skip.has(k)) { const g = D[k] <= n ? sand : G.SHALLOW; if (g !== GR[k]) { if (g === sand && GR[k] === G.DEEP) dry.add(k); was.push([k, GR[k]]); GR[k] = g; } }
    YG_SEA = { g: GR, m: CUR_MAP, n, was, dry };
  }
  YG_DRY[CUR_MAP] = n; YG_MAP = null; for (const c of [...GCACHE.keys()]) if (c.startsWith(CUR_MAP + ':')) GCACHE.delete(c); if (GSEASON >= 0) mapRedraw();
  if (!passable(P.x, P.y)) { const q = ygShore(); if (q) { P.x = q[0]; P.y = q[1]; P._path = null; log('潮水回來了，你踩著水退回岸上。', 'warn'); } } else if (!P._away && n && first) log('海退出去好遠，濕亮的灘面一直鋪到看不清的地方。', 'sys');
  for (const g of S.gitems) if (!passable(g.x, g.y)) { g.x = P.x; g.y = P.y; }   // 掉在灘上的東西跟著人回岸
}
function ygShore() { for (let r = 1; r < 60; r++) for (let b = -r; b <= r; b++) for (let a = -r; a <= r; a++) if (Math.max(Math.abs(a), Math.abs(b)) === r && inb(P.x + a, P.y + b) && passable(P.x + a, P.y + b) && !entAt(P.x + a, P.y + b)) return [P.x + a, P.y + b]; return null; }
// 某些獸變多：當天第一次到那張圖補幾頭在鎮外遠處；正事過了就散
function ygFoes() {
  if (CUR_MAP !== mapId() || !outdoors()) return; const e = ygOf(mapId()), on = e && e.main && e.E.foe && e.E.foe[mapId()];
  if (!on) { if (S.ents.some(x => x.yg)) S.ents = S.ents.filter(x => !x.yg); return; }
  const r = ygRec(e), m = mapId(); if (r.foe[m] === day()) return; r.foe[m] = day(); S.ents = S.ents.filter(x => !(x.yg && !x.dead));
  const C = ygMap(), L = []; for (let k = 0; k < MW * MH; k++) if (C.ok[k]) { const x = k % MW, y = (k / MW) | 0; if (!inTown(x, y) && Math.hypot(x - P.x, y - P.y) > 18 && Math.hypot(x - e.E.hub[m][0], y - e.E.hub[m][1]) > 20) L.push([x, y]); }
  for (let i = 0; i < e.E.foeN && L.length; i++) { const [x, y] = L[Math.floor(wr('yg:foe' + m, day(), i) * L.length)]; if (!entAt(x, y)) spawnFoe(on, x, y).yg = 1; }
}
let YG_IN = '';
function ygTick() {
  if (!S || !P || !S.ents || CUR_MAP !== mapId()) return; const X = S.yg, m = mapId();
  if (X && X.r) for (const id in X.r) { const r = X.r[id]; if (!r.end && YG_EV[id] && day() >= r.st + YG_EV[id].len) { ygClose(id, r); if (r.pts >= YG.GOOD) yeRepAdd(YG_EV[id].region, 2, YG_EV[id].n + '裡出了力'); ygTouch(); } }
  if (!ygLive()) return;
  const e = ygOf(m); if (ygNoRide() && mountRiding()) { mountOff(1); log('風把馬吹得站不住，你只好下來牽著走。', 'bad'); }
  const key = e ? m + e.id + e.start + e.p : m; if (YG_IN === key) return; YG_IN = key; if (!e) return;
  const r = ygRec(e); if (r.seen[m + e.p]) return; r.seen[m + e.p] = 1;
  facBanner(`【大事】${FAR.NAME[e.E.region]}・${e.E.n}・${e.k}`);
  log(e.p === 0 ? `${MAPS[m].name}的天色不對：${e.E.tag[0]}。${pick(e.E.omen)}` : e.aft ? `${e.E.n}過去了。${pick(ygGood(e) ? e.E.good : e.E.bad)}` : `【${e.E.n}・${e.k}】${e.E.what}能做的事：${e.E.help}。`, e.main ? 'bad' : 'sys');
}
{ const NS0 = npcSync; npcSync = function () { if (S && P && S.ents) { ygSeaSync(); ygFoes(); } NS0(); ygTick(); }; }

/* ---------- 玩家做的事 ---------- */
// 記一分：聲望、這張圖那位記得你、出力分
function ygDeed(e, key, pts) {
  const r = ygRec(e), X = ygS(), m = mapId(), w = e.E.who[m]; r.n[key] = (r.n[key] || 0) + 1; r.pts += pts; ygTouch();
  if (pts > 0) { yeRepAdd(e.E.region, pts, e.E.n); lawDeed('alms', true); const n = S.ents.find(x => x.def === w && !x.dead); if (n) n.aff = Math.min(100, (n.aff || 0) + 2 * pts); if (!X.mem[w] || X.mem[w].id !== e.id || X.mem[w].st !== e.start) X.mem[w] = { id: e.id, st: e.start, d: day(), a: key }; }
}
const ygRace = (e, a) => e.E.race && e.E.race[1] === a && xiIs(e.E.race[0]);   // 那一族做這件事快一半、多一分
function ygAct(e, a, i) {
  const A = e.E.acts[a], r = ygRec(e), key = mapId() + ':' + a + ':' + i; if (r.dn[key]) return false;
  if (A.night && hour() >= 5 && hour() < 19) return log('花苞合得緊緊的。天黑以後才開。', 'sys');
  if (A.need && countItem(A.need[0]) < A.need[1]) return log(`要 ${A.need[1]} 份${ITEMS[A.need[0]].n}才熬得成。`, 'bad');
  const q = ygRace(e, a), t = q ? Math.ceil(A.t / 2) : A.t;
  actRing(t, A.n, () => {
    if (!passTime(t, { fat: q ? A.fat >> 1 : A.fat })) return; if (A.need) takeItems(...A.need); r.dn[key] = 1;
    log(A.say + (q ? `${e.E.race[2]}做這個最在行，花的工夫只有別人一半。` : ''), 'good');
    if (A.get) addItem(...A.get); if (A.luck && wr('yg:' + key, e.start, 0) < A.luck[1]) { addItem(A.luck[0], 1); log(`底下還凍著一粒${ITEMS[A.luck[0]].n}。`, 'good'); }
    ygDeed(e, a, A.pts + (q && A.pts ? 1 : 0));
    if (a === 'flag' && ygDone(e, 'flag') === 3) log('三處旗都展開了，看旗就知道哪邊背風。這一帶又能騎馬了。', 'good');
    npcSync(); UI.refresh();
  });
  return true;
}
const ygWants = (e) => e.E.px.filter(q => q[1] > 1 && q[0] !== 'food').map(q => q[0]);
function ygBoard(e) {
  const E = e.E, r = ygRec(e), [id, n, nm] = E.need, today = r.dn['don' + day()] || 0, o = [], L = ygWants(e).filter(k => countItem(k)), k = L[0];
  if (e.p === 0) return UI.info('救急棚', `${E.tag[0]}。${pick(E.omen).replace(/[「」]/g, '')}過兩天就要用上這個棚子。`);
  o.push([`捐 ${n} 份${nm}（有 ${countItem(id)}）${today ? '・今天捐過了' : ''}`, () => { if (today) return log('今天捐過了，明天再來。', 'sys'); if (countItem(id) < n) return log(`身上的${nm}不夠 ${n} 份。`, 'bad'); takeItems(id, n); r.dn['don' + day()] = 1; log(`你把 ${n} 份${nm}放進棚裡，記帳的人在你名字後面畫了個圈。`, 'good'); ygDeed(e, 'don', YG.DON); UI.refresh(); }]);
  if (k) { const v = ITEMS[k].v, f = Math.max(1, Math.round(v * YG.FAIR)), g = Math.max(2, Math.round(v * YG.GOUGE)), c = Math.min(5, countItem(k));
    o.push([`照價讓出 ${c} 份${ITEMS[k].n}・${f * c} 兩`, () => { takeItems(k, c); P.gold += f * c; log(`你照公道價讓出 ${c} 份${ITEMS[k].n}，收了 ${f * c} 兩。`, 'good'); ygDeed(e, 'sell', 0); UI.refresh(); }]);
    o.push([`抬價賣 ${c} 份${ITEMS[k].n}・${g * c} 兩（壞名聲）`, () => { takeItems(k, c); P.gold += g * c; ygDeed(e, 'gouge', 0); r.pts -= 1; yeRepAdd(E.region, -2, '趁災抬價'); const w = S.ents.find(x => x.def === E.who[mapId()] && !x.dead); if (w) w.aff = (w.aff || 0) - 4; log(`你開了高價，買的人咬咬牙付了 ${g * c} 兩，走的時候一句話都沒說。`, 'bad'); UI.refresh(); }]); }
  if (E.veil) o.push(['拿布換一條艾布面巾（乾淨布條 1 或 4 兩）', () => { if (countItem('wn_strip')) takeItems('wn_strip', 1); else if (P.gold >= 4) P.gold -= 4; else return log('沒有布條，銀兩也不夠。', 'bad'); addItem('yg_mian', 1); log('你領了一條浸過艾水的面巾，蒙上就能擋。', 'good'); UI.refresh(); }]);
  UI.choice('救急棚', `${E.n}・${e.k}，還有 ${e.left} 天。缺${nm}。你出了 ${Math.max(0, r.pts)} 分力。`, o);
}
function ygWatch(e) {
  const r = ygRec(e), h = hour(); if (h >= 5 && h < 19) return UI.info('守夜的火盆', '天黑（19 點）以後才輪守夜。');
  if (dangerNear()) return log('附近有危險，坐不住。', 'bad'); const key = 'w' + Math.floor((S.t + 300) / 1440); if (r.dn[key]) return UI.info('守夜的火盆', '這一夜你守過了。');
  UI.choice('守夜的火盆', '大家輪著守，一守就是到天亮。', [['守到天亮（6 點）', () => { const t = ((1800 - S.t % 1440) % 1440) || 1440;
    actRing(t, '守夜', () => { if (!passTime(t, {})) return; P.fat = Math.min(100, (P.fat || 0) + 14); r.dn[key] = 1; log(e.E.watch, 'good'); ygDeed(e, 'watch', YG.WATCH); npcSync(); UI.refresh(); }, { still: 1 }); }], ['走開']]);
}
function ygHint(k) {
  const h = YG_HIT.get(k), e = ygOf(mapId()); if (!h) return ev2H('看一看');
  if (h.v) { const Q = YR[h.v]; return ev2H(Q.act || '看一看', REVT[h.v].n, `還有 ${(revtOn(h.v) || { left: 1 }).left} 天`); }
  if (!e) return ev2H('看一看'); if (h.board) return ev2H('捐東西・讓貨', e.E.n, `還有 ${e.left} 天`); if (h.fire) return ev2H('守一夜', '', '19 點以後');
  const A = e.E.acts[h.a]; return h.done ? ev2H('看一看', '', '弄好了') : ev2H(A.n, `${ygRace(e, h.a) ? Math.ceil(A.t / 2) : A.t} 分`, A.need ? `要 ${A.need[1]} 份${ITEMS[A.need[0]].n}` : A.night ? '天黑才開' : '');
}
for (const k in O) if (/^YG_/.test(k)) Object.assign(ODEF[O[k]], { hint: ygHint, go(x, y) {
  const h = YG_HIT.get(K(x, y)), e = ygOf(mapId()); if (!h) return; ACT_AT = [x, y];
  if (h.v) return ygrGo(h.v, h.i); if (!e) return; if (h.board) return ygBoard(e); if (h.fire) return ygWatch(e);
  if (h.done) return UI.info(ODEF[OB[K(x, y)]].n, { flag: '旗都展開了，全指著同一邊。', stall: '棚子綁得牢牢的，四角壓著石頭。', well: '井口蓋好了，木板上壓著石頭。', mug: '艾煙還在飄，苦香苦香的。', tea: '焙籠冒著熱氣，茶快乾了。', boat: '船架在滾木上，等水來。', pole: '潮標立得筆直。' }[h.a] || '弄好了。');
  return ygAct(e, h.a, h.i);
} });

/* ===================== 二、區事件（29 件，接 revt.js） ===================== */
/* 一列一件：[區, 圖, 名字, 天數, 季（空＝不限）, 物件, 幾處, 當地一句, 別區聽說, 頭一眼的說明, 選項, { wx 這幾天的天候, px 沒人管時之後四天的價錢, ok 有人管過後的一句, no 沒人管過後的一句, act 撞上去的說法、at 要靠著哪種地面 }]
   選項：[字, { t 分, f 累, need [貨, 份], pay 兩, get [[貨, 份]…], g 兩, r 名聲, p 成數, bad 沒成的一句, race 哪幾族才有, say 做完那句 }] */
const YR = {};
function ygr(id, region, maps, n, len, season, o, c, what, rumor, text, opt, x) {
  REVT[id] = { n, region, maps, len, what, rumor }; if (season) REVT[id].season = season;
  YR[id] = Object.assign({ o: 'YG_' + o, c, text, opt }, x);
}
const wxDay = (w) => (h) => (h >= 5 && h < 20 ? w : '');
// 北山
ygr('yg_ice', 'beishan', ['zhenbei'], '拖冰進城', 3, [3], 'ICE', 3, '湖上鋸冰的回來了，一方一方拖去冰窖，夏天全靠它。', '在搶著存冰，雪橇排到城門口。', '拖冰的人喘著白氣，雪橇陷在轍裡。冰窖還差三方。',
  [['幫他們推到冰窖（40 分）', { t: 40, f: 7, g: 7, r: 1, say: '你在後頭推，前頭的人拉。冰方滑進窖裡，咚的一聲。' }], ['一個人扛起來走（15 分）', { t: 15, f: 6, g: 7, r: 2, race: ['kuafu'], say: '你彎腰把整方冰扛上肩，大步走進冰窖。拖橇的人張著嘴忘了關。' }], ['花 3 兩買一塊碎冰', { pay: 3, get: [['se_ice', 2]], say: '他拿鋸子切下兩塊方方正正的給你。' }]],
  { act: '幫忙拖冰', px: [['dh_zun', 1.2], ['river_fish', 1.2]], ok: '「冰窖滿了，夏天有冰碗吃了。」', no: '「冰窖沒裝滿，化得早，魚不好放。」' });
ygr('yg_auro', 'beishan', ['hanyuan', 'danhu'], '綠光夜', 3, [3], 'AURO', 1, '這幾夜天上掛著綠光，像簾子一樣飄。看天的人在畫它。', '夜裡天是綠的，像掛了一道簾子。', '畫架上是昨夜的天光，右下角空著。看天的人冷得握不住筆。',
  [['接過筆補完那一角（30 分）', { t: 30, f: 2, r: 1, get: [['ink', 1]], say: '你照著記得的樣子，補上最後一道綠。他吹了吹，捲起來收好。' }], ['說出它飄往哪邊（10 分）', { t: 10, r: 2, get: [['dh_jiu', 1]], race: ['yumin', 'baimin'], say: '你抬頭看了一會兒，指出光腳移動的方向。他趕緊記下來：「明天有雪。」' }], ['生一堆火陪他坐著（木柴 2）', { t: 60, need: ['wood', 2], r: 2, say: '火烤暖了手，他一邊畫一邊講每種顏色的名字。' }]],
  { act: '看那幅畫', wx: (h) => (h >= 18 || h < 6 ? 'clear' : ''), ok: '「那幅天光掛在屋裡，晚上看也是亮的。」', no: '「天光走了，那幅畫到底沒畫完。」' });
ygr('yg_antl', 'beishan', ['danhu', 'hanyuan'], '鹿換角', 4, [0], 'ANTL', 4, '開春了，鹿把舊角蹭下來，雪地裡一對一對的。', '開春撿鹿角，有人一早撿了兩對。', '一對角落在雪上，斷口乾淨，是自己換下來的。',
  [['撿起來（5 分）', { t: 5, f: 1, get: [['gy2_horn', 1]], say: '你撿起那對角，沉甸甸的，還帶著樹皮的味道。' }], ['留一支給林子裡的（5 分）', { t: 5, r: 1, get: [['bone_dust', 1]], say: '你只拿了掉下來的碎角，整支的留在原地。鼠兔會來啃，獵戶說這是規矩。' }]],
  { act: '撿鹿角', r: [8, 26], ok: '「今年的角撿得差不多了，做刀柄剛好。」', no: '「鹿角都讓雪埋了，可惜。」' });
ygr('yg_fur', 'beishan', ['zhenbei'], '皮貨分等', 3, [2], 'FUR', 1, '秋天的皮子下來了，幾家為了哪張是頭等吵了一早上。', '秋皮上市，為了分等吵翻天。', '三張皮並排掛著，三個人各說各的。「你是外人，你來說！」',
  [['一張張摸過去再說（40 分）', { t: 40, f: 3, g: 8, r: 1, say: '你順著毛、逆著毛各摸一遍，指出底絨最密的那張。三個人想了想，都點頭。' }], ['閉眼用鼻子聞（10 分）', { t: 10, g: 8, r: 2, race: ['fox', 'maomin'], say: '你湊近一聞：這張泡過水，這張藏了一年，這張是新的。三個人面面相覷。' }], ['挑一張買下（12 兩）', { pay: 12, get: [['leather_t', 1]], say: '你掏錢買走中間那張，剩兩張沒得吵了。' }]],
  { act: '看皮子', px: [['hide', 1.15], ['leather_t', 1.15]], ok: '「等次定了，皮子賣得順。」', no: '「還沒吵完，皮貨都壓著不賣。」' });
ygr('yg_crack', 'beishan', ['danhu'], '湖冰開裂', 3, [0], 'CRACK', 3, '湖冰開始裂了，走冰的路得重新探。', '湖冰裂了，抄近路的都改走岸上。', '冰面裂開幾道紋，底下有水聲。牌子歪了，快倒了。',
  [['把牌子插牢、拉上草繩（30 分）', { t: 30, f: 4, r: 1, say: '你把牌子砸進冰裡，兩頭拉了草繩。遠遠就看得見。' }], ['鋪木板搭條便道（木柴 3）', { t: 45, f: 6, need: ['wood', 3], g: 6, r: 2, say: '木板一塊塊鋪過去，你先走了一趟，穩的。後面的人這才敢上。' }]],
  { at: ['DH_ICE'], act: '看冰面', wx: (h) => (h >= 10 && h < 16 ? 'clear' : ''), px: [['dh_dongyu', 1.25], ['dh_zun', 1.25]], ok: '「冰上的路標清清楚楚，走著放心。」', no: '「有人掉了一只靴子進去，魚都沒人敢去撈。」' });
// 東山
ygr('yg_crane', 'dongshan', ['zhendong'], '白鶴落田', 3, [2], 'CRANE', 2, '南飛的白鶴落在田裡歇腳，種田的又喜歡又心疼穀子。', '白鶴停在鎮東的田裡，一群一群的。', '牠啄兩下穀子，抬頭看看你，一點也不怕。',
  [['撒一把粟引到田埂外（粟 1）', { t: 20, need: ['millet', 1], r: 2, say: '你一路撒過去，牠一步一啄跟著走出了田。' }], ['張開手慢慢趕（30 分）', { t: 30, f: 3, r: 1, p: .7, bad: '你一急牠就飛起來，繞了一圈，落回原來那塊田。', say: '你張著手慢慢走，牠們拍拍翅膀，換到河灘上去了。' }], ['學牠的叫聲說兩句（5 分）', { t: 5, r: 2, get: [['s3_feather', 1]], race: ['yumin'], say: '你低低叫了兩聲，牠歪頭聽完，帶著一群飛去河灘，還留了一根羽毛。' }]],
  { at: ['ZD_PADDY'], act: '看白鶴', px: [['zd_mi', 1.15]], ok: '「鶴在河灘上過了夜，天亮才走。真好看。」', no: '「穀子少了兩成，不過鶴是真好看。」' });
ygr('yg_silk', 'dongshan', ['fusang'], '蠶要上山', 3, [0], 'SILK', 2, '蠶這幾天吃得兇，桑葉一筐一筐往裡倒，夜裡沙沙像下雨。', '扶桑坡的蠶要結繭了，採桑葉的跑斷腿。', '一匾白胖的蠶抬著頭找葉子，匾裡只剩葉梗。',
  [['採一筐桑葉來（40 分）', { t: 40, f: 5, r: 1, get: [['fsg_leaf', 2]], say: '你採滿一筐鋪上去，沙沙聲又響起來了。剩的兩把塞給了你。' }], ['把身上的桑葉都給牠（桑葉 2）', { t: 5, need: ['fsg_leaf', 2], g: 6, r: 2, say: '葉子剛放下就被啃出一圈洞。養蠶的直說來得及時。' }]],
  { act: '看蠶', px: [['fsg_silk', 1.3]], ok: '「繭結得又白又緊，今年的絲好。」', no: '「蠶餓了兩頓，繭薄，絲要漲了。」' });
ygr('yg_dye', 'dongshan', ['zhendong'], '染坊開缸', 3, null, 'DYE', 1, '染坊開了一缸新紅，整條巷子都是蘇木味。', '染坊開了缸新紅，嫁衣都等著染。', '染布的師傅兩手通紅：「顏色對不對，光我看不準。你來看看？」',
  [['幫忙攪缸（45 分）', { t: 45, f: 6, g: 9, r: 1, say: '你拿長棍一圈圈攪，布提起來，紅得均勻。你的手也紅了三天。' }], ['說出差在哪一點（5 分）', { t: 5, r: 2, g: 6, race: ['baimin', 'maomin'], say: '你對著光瞇眼一看：「黃了一點。」他加了半勺，果然正了。' }], ['拿自己的布條去染（布條 2）', { t: 20, need: ['wn_strip', 2], get: [['xam_hebao', 1]], say: '師傅把布染紅，順手縫成一個小荷包還你。' }]],
  { act: '看染缸', ok: '「新紅出缸了，掛起來像一排晚霞。」', no: '「那缸紅染花了，便宜賣都沒人要。」' });
ygr('yg_moss', 'dongshan', ['miaoqun'], '石階長苔', 3, [0, 1], 'MOSS', 3, '連著下雨，上山的石階全是青苔，挑水的摔了兩桶水。', '廢廟群那邊下雨，石階滑得站不住。', '青苔又厚又軟，踩上去像踩著一塊油。',
  [['拿石片刮乾淨（40 分）', { t: 40, f: 6, r: 1, get: [['blood_moss', 1]], say: '你一階一階刮過去，石頭露出來了，手裡還留了一把好苔。' }], ['撒一層草木灰（木柴 1）', { t: 20, need: ['wood', 1], f: 2, r: 1, say: '你燒了把灰撒上去，踩了踩，不滑了。' }]],
  { act: '看石階', wx: wxDay('rain'), ok: '「石階乾淨了，上香的老人家也走得動。」', no: '「石階還滑，今天又有人坐著下來的。」' });
ygr('yg_shoot', 'dongshan', ['miaoqun', 'fusang'], '筍破土', 3, [0], 'SHOOT', 4, '一場雨，筍從石縫裡都頂出來了，老了可就咬不動。', '東山出筍，晚一天就老一分。', '三支筍挨在一起，尖上還頂著土。',
  [['挖出來（15 分）', { t: 15, f: 3, get: [['dsx_sun', 2]], say: '你順著根一撬，喀的一聲，兩支胖筍到手。' }], ['挖一支、留兩支長竹（10 分）', { t: 10, f: 1, r: 1, get: [['dsx_sun', 1]], say: '你挑了擠在中間的那支，旁邊兩支培上土。明年這裡就是一叢竹。' }]],
  { act: '挖筍', r: [6, 24], wx: (h) => (h < 9 ? 'rain' : ''), px: [['dsx_sun', 1.3]], ok: '「筍都趁嫩挖了，曬了好幾簸箕。」', no: '「筍一夜竄得比人高，只好當竹子了。」' });
// 南山
ygr('yg_honey', 'nanshan', ['qingqiu', 'yanzhou'], '野蜂搬家', 3, [0, 1], 'HONEY', 1, '一窩野蜂搬進了空罈子，蜜都從口上淌下來了。', '野蜂占了人家的酒罈，誰也不敢去搬。', '蜂在罈口進進出出，蜜順著罈身往下流。罈主人站得老遠。',
  [['點把草煙慢慢移（木柴 1）', { t: 30, need: ['wood', 1], f: 3, r: 1, get: [['honey', 2]], say: '煙一薰，蜂懶洋洋的。你抱著罈子送到林邊，刮了兩勺蜜。' }], ['呼一口熱氣送牠們走（5 分）', { t: 5, r: 2, get: [['honey', 3]], race: ['yanhuo'], say: '你輕輕哈了口熱氣，蜂群整團浮起來，往暖和的林子去了。' }], ['直接伸手撈（10 分）', { t: 10, p: .4, get: [['honey', 3]], bad: '手才伸進去就被叮了兩口，你甩著手跑出老遠。', hp: 3, say: '你屏住氣一撈，滿手的蜜，蜂還沒回過神。' }]],
  { act: '看蜜罈', px: [['honey', 1.3], ['qq2_wine', 1.15]], ok: '「蜂在林邊安了家，過路聽得到嗡嗡聲。」', no: '「罈子還是蜂的，酒只好換個缸釀。」' });
ygr('yg_bell', 'nanshan', ['zhennan', 'zhaoyao'], '霧鐘', 2, [0, 2], 'BELL', 1, '海上起大霧，船看不見岸，得有人一直敲鐘。', '南邊起了大霧，船都聽著鐘聲靠岸。', '敲鐘的人嗓子啞了，手也抬不起來。霧裡傳來一聲船哨。',
  [['替他敲鐘（60 分）', { t: 60, f: 7, g: 6, r: 2, say: '你三長一短敲下去，霧裡的船哨越來越近，最後看見了桅杆。' }], ['聽哨聲喊方向（20 分）', { t: 20, f: 2, g: 6, r: 2, race: ['fox', 'maomin', 'yumin'], say: '你豎起耳朵，喊了聲「再偏左！」船擦著礁石進了港。' }], ['送他一碗熱湯（驅寒湯 1）', { t: 5, need: ['soup_qh', 1], r: 1, say: '他捧著碗喝完，搓搓手，又把鐘敲響了。' }]],
  { at: ['DEEP', 'SHALLOW', 'WATER'], act: '看霧鐘', wx: wxDay('heavyfog'), px: [['nsb_oyster', 1.3], ['nsb_banyu', 1.3]], ok: '「霧裡的船一條都沒撞上，多虧那口鐘。」', no: '「兩條船擱在外頭等霧散，魚貨都不新鮮了。」' });
// 崑崙
ygr('yg_canal', 'kunlun', ['sanwei'], '雪水分渠', 3, [0], 'CANAL', 3, '雪水下來了，渠裡都是石子，下頭的茶園等著水。', '三危在淘渠，等雪水進茶園。', '渠底的石子堆成一道小壩，水在這裡打轉。',
  [['下去淘石子（45 分）', { t: 45, f: 8, r: 1, get: [['snow_water', 2]], say: '你一鏟鏟把石子甩上岸，水嘩地衝了過去。順手裝了兩壺雪水。' }], ['搬開底下那塊大的（15 分）', { t: 15, f: 5, r: 2, race: ['kuafu'], say: '你伸手一摸，把堵在底下的大石整塊提起來，水一下子就通了。' }]],
  { at: ['WATER'], act: '看水渠', px: [['sw3_tea', 1.25]], ok: '「水到茶園了，頭一批芽都冒了。」', no: '「渠還堵著，茶樹渴得捲葉子。」' });
ygr('yg_rock', 'kunlun', ['kunlun'], '落石擋路', 3, [1], 'ROCK', 2, '一場急雨，坡上滾下來兩塊大石，路窄了一半。', '崑崙丘下急雨，滾石擋了路。', '石頭比人高，旁邊壓扁了一只空籮筐。推了推，紋絲不動。',
  [['用木棍一點點撬開（60 分）', { t: 60, f: 10, g: 8, r: 1, say: '你墊石頭、壓木棍，來回十幾次，大石咕嚕嚕滾到路邊。' }], ['一把推開（10 分）', { t: 10, f: 5, g: 8, r: 2, race: ['kuafu'], say: '你紮好馬步一推，大石滾出去三丈。過路的挑夫拍起手來。' }], ['先在前後插上樹枝示警（15 分）', { t: 15, f: 1, r: 1, say: '你折了樹枝插在兩頭，夜裡走路的也看得見。' }]],
  { act: '看落石', wx: (h) => (h >= 13 && h < 17 ? 'downpour' : ''), px: [['kl_ration', 1.2]], ok: '「路又寬了，車過得去。」', no: '「擔子還是得側著身過，糧運得慢。」' });
ygr('yg_targ', 'kunlun', ['kunlun'], '秋日比箭', 2, [2], 'TARGET', 1, '校場擺了靶，誰都能射三箭，中紅心的有酒。', '崑崙丘校場比箭，外人也能下場。', '靶心插著一支歪箭。管靶的把弓遞過來：「三箭，試試？」',
  [['拉弓試三箭（20 分）', { t: 20, f: 4, p: .5, r: 2, g: 10, bad: '兩箭擦邊，一箭飛過靶頭。旁邊的人笑著喊：「風大，不怪你！」', say: '頭兩箭偏了一點，第三箭正中紅心，滿場都喊好。' }], ['看準風再放箭（20 分）', { t: 20, f: 2, r: 2, g: 10, race: ['yumin', 'human'], say: '你舔濕手指試了試風，等它一停就放。三箭挨在一起。' }], ['幫忙撿箭（30 分）', { t: 30, f: 3, r: 1, get: [['ds_arrow', 3]], say: '你跑來跑去撿了一下午箭，管靶的抽了三支送你。' }]],
  { act: '比箭', ok: '「那天比箭真熱鬧，靶子都換了兩面。」', no: '「今年比箭沒幾個人下場，冷清。」' });
ygr('yg_book', 'kunlun', ['sanwei'], '曬書', 3, [1], 'BOOK', 3, '難得連晴，鴉使把潮了的舊書都搬出來曬。', '三危連著放晴，滿院子都在曬書。', '書頁給風掀得嘩嘩響，曬的人兩隻手壓不住三本書。',
  [['幫忙一頁頁翻（45 分）', { t: 45, f: 3, r: 1, get: [['huangzhi', 2]], say: '你壓著鎮紙，一頁頁翻過去，潮味散了。他送你兩張裁剩的黃紙。' }], ['邊翻邊念給他聽（30 分）', { t: 30, r: 2, get: [['ink', 1], ['huangzhi', 1]], race: ['baimin'], say: '那是一本老字的書，你念得一字不差。他一邊聽一邊補上缺的字。' }]],
  { act: '看書', wx: wxDay('clear'), px: [['huangzhi', 1.3], ['ink', 1.3]], ok: '「書都曬乾了，翻起來脆脆的。」', no: '「有三本長了霉，揭都揭不開。」' });
ygr('yg_crow', 'kunlun', ['sanwei', 'kunlun'], '寒鴉占籠', 3, [3], 'CROW', 1, '天冷，一隻野烏鴉鑽進信籠不走，信都送不出去。', '三危的信籠讓野鴉占了，信晚了三天。', '牠蹲在籠蓋上，縮著脖子，瞪著每一個走近的人。',
  [['拿肉屑換位子（生肉 1）', { t: 10, need: ['meat', 1], r: 2, say: '牠叼了肉，跳到旁邊的木架上，慢條斯理地吃。籠子空出來了。' }], ['給牠另做一個窩（木柴 1）', { t: 40, need: ['wood', 1], f: 3, r: 2, get: [['sw3_feather', 1]], say: '你用乾草和木片搭了個小窩。牠進去轉了兩圈，掉了根羽毛給你。' }], ['跟牠說清楚（5 分）', { t: 5, r: 2, get: [['sw3_feather', 1]], race: ['yumin'], say: '你啞啞說了幾句。牠嘟囔著挪開，臨走還理了理你的領子。' }]],
  { act: '看烏鴉', ok: '「那隻野鴉住下來了，還會幫忙送信。」', no: '「信籠修了新蓋，可是信都遲了。」' });
// 黑水渡
ygr('yg_squid', 'haine', ['heishui'], '墨魚群', 3, [1], 'SQUID', 3, '墨魚靠岸了，一簍一簍往上搬，手都是黑的。', '黑水渡墨魚大汛，燈一照海面全是眼睛。', '簍子滿得蓋不上，最上面那隻噴了一地墨。',
  [['幫忙搬上棧橋（30 分）', { t: 30, f: 6, g: 5, r: 1, get: [['hwx_squid', 1]], say: '你抱著簍子來回兩趟，衣襟黑了一塊，船家塞給你一隻。' }], ['收集地上的墨（10 分）', { t: 10, r: 0, get: [['ink', 2]], say: '你拿竹筒把墨舀起來。寫字的人肯出錢買。' }]],
  { at: ['DEEP', 'SHALLOW'], act: '看墨魚', px: [['ink', .8], ['hwx_squid', .8]], ok: '「墨魚曬了一整排，晚上燉湯。」', no: '「搬不及，臭了兩簍。」' });
ygr('yg_net', 'haine', ['heishui'], '補網天', 3, [3], 'NET', 3, '天冷下不了海，家家把網攤開來補。', '黑水渡歇海，滿碼頭都在補網。', '網上破了臉盆大一個洞，補網的老手眼睛花了，線穿不進針。',
  [['坐下來一起補（45 分）', { t: 45, f: 3, r: 1, g: 6, say: '他教你打結，你補了大半個洞，歪歪扭扭，可是牢。' }], ['四隻手一起補（15 分）', { t: 15, r: 2, g: 6, race: ['qigong'], say: '你掏出隨身的小鉤子，三兩下就打完一排結。他湊近看：「這鉤子哪買的？」' }], ['送一捆船繩（船繩 1）', { need: ['hs2_rope', 1], t: 5, r: 2, get: [['hs2_dried', 2]], say: '他拆開繩子搓成細線，回頭拎了兩條魚乾給你。' }]],
  { act: '看漁網', px: [['river_fish', 1.2], ['hwx_eel', 1.2]], ok: '「網都補好了，開春就等著下海。」', no: '「網還破著，魚都從洞裡走了。」' });
ygr('yg_cat', 'haine', ['heishui'], '船貓挑船', 3, null, 'CAT', 1, '那隻船貓坐在碼頭上三天了，牠上哪條船，哪條船就順。', '黑水渡的船貓在挑船，船家都捧著魚等。', '牠一條條船看過去，尾巴一甩一甩。船家們屏著氣。',
  [['給牠一條魚（小雜魚或河魚 1）', { t: 10, need: ['river_fish', 1], r: 1, say: '牠吃完魚，舔舔爪子，跳上了最近的那條船。船家高興得直作揖。' }], ['蹲下來跟牠商量（10 分）', { t: 10, r: 2, g: 5, race: ['maomin'], say: '你跟牠頭碰頭說了幾句。牠伸個懶腰，挑了最小最舊的那條船。' }], ['陪牠坐一會兒（30 分）', { t: 30, f: -6, r: 0, say: '你坐在箱子旁邊看海。牠把下巴擱在你膝上，睡著了。' }]],
  { act: '看船貓', ok: '「船貓上了船，這幾天網網有魚。」', no: '「船貓誰也沒挑，自己回屋頂上睡了。」' });
ygr('yg_clap', 'haine', ['heishui'], '霧裡敲梆', 2, [0, 2], 'CLAP', 2, '霧大得看不見手，棧橋頭得一直敲梆子。', '黑水渡大霧，回航的船全靠梆子聲。', '梆子聲斷斷續續，敲的人已經換了三輪。',
  [['接過來敲（45 分）', { t: 45, f: 5, r: 1, g: 5, say: '梆、梆梆。霧裡有人回了一聲吆喝，接著是船靠上棧橋的悶響。' }], ['點火把站到橋頭（木柴 1）', { t: 30, need: ['wood', 1], f: 3, r: 2, say: '火光在霧裡暈成一團，船家老遠就喊：「看見了！」' }], ['照著回聲報遠近（15 分）', { t: 15, r: 2, g: 5, race: ['fox', 'maomin'], say: '你側耳聽回聲，喊出還有幾丈。船一條條穩穩靠了岸。' }]],
  { at: ['DEEP', 'SHALLOW'], act: '敲梆子', wx: wxDay('heavyfog'), px: [['hs2_inkfish', 1.25], ['hs2_clam', 1.25]], ok: '「霧那兩天，船都平平安安靠了岸。」', no: '「有條船在霧裡轉了一夜才摸回來。」' });
ygr('yg_crate', 'haine', ['heishui'], '漂來的箱子', 3, [1, 2], 'CRATE', 2, '風浪過後，樁子中間卡了好些箱子，封條都還在。', '大浪過後，箱子一口一口漂到岸邊。', '封條上有天星的印，角上寫著收貨人的名字。',
  [['撈起來送還貨主（40 分）', { t: 40, f: 7, r: 2, g: 9, say: '你把箱子拖上岸，照名字送過去。貨主打開一看，綢子只濕了邊。' }], ['撬開拿走（20 分）', { t: 20, f: 3, r: -3, get: [['fsg_silk', 1], ['salt', 2]], say: '你撕了封條，把裡面的東西揣進包袱。遠處有人停下來看了你一眼。' }]],
  { at: ['DEEP', 'SHALLOW'], act: '看箱子', wx: (h) => (h < 8 ? 'downpour' : ''), ok: '「漂來的箱子都找到主人了，難得。」', no: '「箱子又讓潮水帶走了，誰也沒撈著。」' });
ygr('yg_lant', 'haine', ['heishui'], '一船小燈', 2, [2], 'LANT', 1, '入夜要放一船小燈，給今年跑遠船的人指路。', '黑水渡晚上放燈船，海面亮了一片。', '燈都紮好了，還差點燭火。幾個人蹲著，一盞一盞來。',
  [['幫忙點燈（30 分）', { t: 30, f: 2, r: 1, get: [['hwx_lantern', 1]], say: '你一盞盞點過去，小船亮成一團暖光。留了一盞給你。' }], ['一口氣全點著（5 分）', { t: 5, r: 2, get: [['hwx_lantern', 2]], race: ['yanhuo'], say: '你沿著船舷輕輕一吹，燈一排全亮了。大家「哇」了一聲。' }], ['寫個名字放上去（2 兩）', { pay: 2, r: 1, say: '你寫了一個名字，折好塞進燈裡。燈船推出去，慢慢變成一點。' }]],
  { at: ['DEEP', 'SHALLOW'], act: '看燈船', wx: (h) => (h >= 17 || h < 5 ? 'clear' : ''), ok: '「燈漂了一夜，天亮時還有一盞亮著。」', no: '「燈沒點完，燈船只放了半船。」' });
// 海外
ygr('yg_kite', 'haiwai', ['qigong'], '紙鳶試風', 3, [0], 'KITE', 1, '開春風穩，造飛車的先放紙鳶，看哪一層的風好。', '奇肱國滿天紙鳶，說是在試風。', '紙鳶飄得老高，看線的人一手拉線一手記數，忙不過來。',
  [['替他拉線（30 分）', { t: 30, f: 3, r: 1, g: 6, say: '你照他說的一收一放，他記了滿滿一頁數字。' }], ['直接說哪層風穩（5 分）', { t: 5, r: 2, g: 6, race: ['yumin'], say: '你看了眼尾巴的抖法：「第二層。」他改了線長，紙鳶立刻不晃了。' }], ['加一塊齒輪壓尾（齒輪 1）', { t: 10, need: ['qg_gear', 1], r: 2, g: 8, say: '尾巴一沉，紙鳶穩穩停在天上。他拍著大腿說早該想到。' }]],
  { act: '拉線', px: [['qg_spring', 1.2]], ok: '「風都記下來了，新飛車照著改翅膀。」', no: '「紙鳶斷線飛走了，風也沒記成。」' });
ygr('yg_crab', 'haiwai', ['sanshen'], '藥桶裡的蟹', 3, null, 'CRAB', 2, '寄居蟹換殼，鑽進藥房的桶就不出來了。', '三身國的寄居蟹把藥桶當殼穿。', '牠連桶一起往前拖了兩步，又縮回去，露出兩隻眼睛。',
  [['擺一只大螺跟牠換（潮底螺 1）', { t: 15, need: ['yg_bei', 1], r: 2, g: 12, say: '牠量了量螺口，三兩下搬了過去，走得神氣極了。桶還給藥房。' }], ['蹲著等牠自己出來（60 分）', { t: 60, f: -4, r: 1, g: 4, say: '你靜靜等，牠終於探出頭，把桶一丟，跑去撿別的了。' }], ['三個人輪流逗牠（15 分）', { t: 15, r: 2, g: 4, race: ['qigong', 'kuafu'], say: '你前後左右各伸一下手，牠轉昏了，自己爬了出來。' }]],
  { at: ['DEEP', 'SHALLOW'], act: '看蟹', px: [['ss3_numb', 1.2], ['ss3_glue', 1.2]], ok: '「桶拿回來了，裡頭還有海水味。」', no: '「藥只好用碗裝，桶還在灘上走。」' });
ygr('yg_wbird', 'haiwai', ['qigong'], '木鳥怕冷', 3, [3], 'WBIRD', 2, '天一冷，發條就澀，木鳥一隻隻停在路上不肯飛。', '奇肱國的木鳥凍住了，信都用走的。', '木鳥的翅膀舉到一半，肚子裡咔咔響。',
  [['拆開擦一擦、上點油（油 1）', { t: 30, need: ['veg_oil', 1], r: 2, g: 8, say: '你把齒輪一個個擦亮，滴上油。牠抖抖翅膀，撲啦啦飛走了。' }], ['抱在懷裡焐熱（30 分）', { t: 30, f: 2, r: 1, g: 4, say: '你抱著牠坐了一會兒，咔咔聲慢慢順了，牠從你懷裡飛了出去。' }], ['聽聲音就知道哪一齒（10 分）', { t: 10, r: 2, g: 8, race: ['qigong'], say: '你貼耳一聽，撥了一下第三齒。牠立刻飛起來，還繞你轉了一圈。' }]],
  { act: '看木鳥', px: [['qg_gear', 1.2], ['qg_spring', 1.2]], ok: '「木鳥都飛回來了，天上又有咔咔聲。」', no: '「送信改用人跑，腿都跑細了。」' });
ygr('yg_bath', 'haiwai', ['sanshen'], '藥浴開湯', 3, [3], 'BATH', 1, '入冬頭一桶藥浴，誰都能進去泡，出來渾身熱。', '三身國開了藥浴，冬天就盼這一桶。', '水面浮著小花，熱氣撲臉。燒水的人說還差一味草。',
  [['添一把苦浴草（苦浴草 1）', { t: 10, need: ['hwx_bitter', 1], r: 2, f: -20, say: '草一下鍋，香味就出來了。他讓你頭一個泡。' }], ['付 3 兩泡一回（40 分）', { t: 40, pay: 3, f: -25, say: '你泡到手指起皺，骨頭縫裡的寒氣都出來了。' }], ['幫忙挑水（40 分）', { t: 40, f: 5, r: 1, g: 5, say: '你挑了六擔水，桶滿到沿口。他說晚上給你留個位子。' }]],
  { act: '看藥浴', ok: '「泡過藥浴，這個冬天手腳都是熱的。」', no: '「水沒燒夠，後頭來的只泡到溫的。」' });
ygr('yg_turt', 'haiwai', ['sanshen'], '老龜上灘', 3, [1], 'TURTLE', 1, '那隻背殼長青苔的老龜又上灘來了，老人說牠每年都認得路。', '三身國的老龜上灘，大家都去看。', '牠走三步歇一會兒，前面堆著幾根漂木擋了路。',
  [['把漂木搬開（20 分）', { t: 20, f: 5, r: 2, get: [['wood', 2]], say: '你搬開漂木，牠看你一眼，慢吞吞地過去了。' }], ['給牠一把海藻（海藻 1）', { t: 10, need: ['hwx_kelp', 1], r: 2, say: '牠嚼得很慢，嚼完把頭擱在你鞋上，擱了好一會兒。' }], ['用沙子幫牠鋪平坡（40 分）', { t: 40, f: 6, r: 2, g: 6, say: '你把陡的地方鋪成緩坡。看的人湊了幾兩謝你。' }]],
  { at: ['DEEP', 'SHALLOW'], act: '看老龜', wx: (h) => (h >= 9 && h < 18 ? 'clear' : ''), ok: '「老龜回海裡去了，走之前還回頭看了一眼。」', no: '「老龜繞了好大一圈才上去，歇了兩天。」' });
ygr('yg_logs', 'haiwai', ['qigong', 'sanshen'], '木料上岸', 3, [2], 'LOGS', 3, '秋風把遠處的木頭吹上岸，都是做船骨的好料。', '海外秋天漂來好木料，家家去搬。', '一排木頭泡得發亮，敲一敲，聲音很實。',
  [['扛去船匠那裡（40 分）', { t: 40, f: 8, r: 1, g: 9, say: '你跟船匠一人一頭扛回去，他敲了敲，直說撿到寶。' }], ['鋸一段自己用（30 分）', { t: 30, f: 6, get: [['wood_hard', 2]], say: '你鋸下兩截好的背上。剩下的留給別人。' }], ['一肩扛兩根（15 分）', { t: 15, f: 6, r: 2, g: 9, race: ['kuafu'], say: '你一邊肩膀一根，走得比空手的還快。' }]],
  { at: ['DEEP', 'SHALLOW'], act: '看木料', px: [['wood', 1.2], ['wood_hard', 1.2]], ok: '「船骨換了新的，聽說能再跑二十年。」', no: '「木料讓下一次潮水捲走了。」' });

const ygrRec = (v) => { const X = ygS().v; let r = X[v.id]; if (!r || r.st !== v.start) r = X[v.id] = { st: v.start, dn: {} }; return r; };
// 剛過去四天內、看得到它的圖：{ Q, ok 有人管過 }
function ygrAft(m) {
  const R = MAPS[m] && MAPS[m].region; if (!R || (window.ACT_FAST && !window.YG_AFT)) return null;
  for (let k = 1; k <= 4; k++) { const v = revtAt(R, day() - k); if (!v) continue; if (!YR[v.id] || day() < v.end || !REVT[v.id].maps.includes(m)) return null; const r = S.yg && S.yg.v && S.yg.v[v.id]; return { id: v.id, Q: YR[v.id], ok: !!(r && r.st === v.start && Object.keys(r.dn).length) }; }
  return null;
}
function ygrGo(id, i) {
  const v = revtOn(id), Q = YR[id]; if (!v) return; const r = ygrRec(v); if (r.dn[i] !== undefined) return;
  const L = Q.opt.map((o, j) => [o, j]).filter(([o]) => !o[1].race || o[1].race.some(xiIs)).sort((a, b) => (b[0][1].race ? 1 : 0) - (a[0][1].race ? 1 : 0));
  UI.choice(REVT[id].n, Q.text, L.map(([[label, A], j]) => [label, () => ygrDo(v, i, j, A)]).concat([['走開']]));
}
function ygrDo(v, i, j, A) {
  const Q = YR[v.id]; if (A.need && countItem(A.need[0]) < A.need[1]) return log(`身上的${ITEMS[A.need[0]].n}不夠 ${A.need[1]} 份。`, 'bad'); if (A.pay && P.gold < A.pay) return log('銀兩不夠。', 'bad');
  const run = () => {
    if (A.t && !passTime(A.t, { fat: Math.max(0, A.f || 0) })) return; if (A.need) takeItems(...A.need); if (A.pay) P.gold -= A.pay; if (A.f < 0) P.fat = Math.max(0, P.fat + A.f);
    ygrRec(v).dn[i] = j; ygTouch();
    if (A.p && rnd() >= A.p) { if (A.hp) P.hp = Math.max(1, P.hp - A.hp); log(A.bad, 'bad'); }
    else { log(A.say + (A.g ? `（+${A.g} 兩）` : ''), A.r < 0 ? 'bad' : 'good'); if (A.g) P.gold += A.g; for (const g of A.get || []) addItem(...g); if (A.r) yeRepAdd(REVT[v.id].region, A.r, REVT[v.id].n); }
    npcSync(); UI.refresh();
  };
  return A.t ? actRing(A.t, REVT[v.id].n, run) : run();
}

/* ===================== 三、話、告示、大事頁 ===================== */
// 住在這張圖的人：大事三成五的機會說它；過後說結果；區事件過後、西山的餘波也各有一句
let YG_SN = 0;   // 閒話不抽規則的亂數（同 lines.js）：照日子與第幾句算
const ygRoll = () => wr('yg:say', S.t | 0, YG_SN++), ygSay = (L) => L[Math.floor(ygRoll() * L.length)];
{ const T0 = talkLine; talkLine = function (e) {
  const s = T0(e); if (!S || !e || e.k !== 'npc' || !ygLive() && !ygEcho() || P.wanted || regionOf(mapId()) === 'xishan' || DEF[e.def].job === 'kid') return s;
  const u = ygRoll(), g = ygOf(mapId()); if (g && u < .35) return ygSay(g.p === 0 ? g.E.omen : g.aft ? (ygGood(g) ? g.E.good : g.E.bad) : g.E.talk);
  const a = ygrAft(mapId()); if (a && u < .5 && u >= .35) return a.ok ? a.Q.ok : a.Q.no;
  const X = ygEcho(); return X && u >= .5 && u < .62 ? X.t : s;
}; }
// 出過力的那張圖，那位記得你：兩個月內頭上多一顆，第一次說還有謝禮
const YG_THX = { bai: ['zb_jiu', 2], mei: ['zd_cha', 2], hui: ['yzu_cake', 3], zhang: ['zhang_ai', 3], gang: ['sw3_honey', 1], chao: ['hs2_dried', 3] };
HB.yg_mem = ['ui_rumor', '說起'];
WK_TALK.push((e) => { const q = S.yg && S.yg.mem && S.yg.mem[e.def]; return q && YG_EV[q.id] && day() >= q.st + YG_EV[q.id].len - YG.AFT && day() - q.d <= YG.MEM ? [{ act: 'yg_mem', label: `說起那場${YG_EV[q.id].n}`, extra: q.t ? '' : '他記得你' }] : []; });
WK_ON.yg_mem = function (e) {
  const q = S.yg.mem[e.def], E = YG_EV[q.id]; if (q.t) { this.line = pick(E.good); return; }
  q.t = 1; e.aff = Math.min(100, (e.aff || 0) + 5); addItem(...YG_THX[q.id]); this.line = `「${E.n}那幾天，${{ don: '你送來的東西救了急', watch: '你守的那一夜，我們才睡得著' }[q.a] || '你幫著' + E.acts[q.a].n}。拿著，別推。」`; log(`${DEF[e.def].n}塞給你${ITEMS[YG_THX[q.id][0]].n} ×${YG_THX[q.id][1]}。`, 'good'); UI.refresh();
};
// 狀態牌、時鐘旁的小字、打聽、天下圖
const ygTagT = (e) => `${e.E.n}・${e.E.tag[e.p]}`;
{ const ST0 = stirTags; stirTags = function () { const r = ST0(), e = ygOf(mapId()); return e ? r + `<span class="stirl" style="color:#e8a090"${tipAt('yg')}>大事：${esc(ygTagT(e))}，${e.left > 1 ? `這階段還有 ${e.left} 天` : '這階段今天過去'}</span>` : r; }; }
TIPS.yg = () => { const e = ygOf(mapId()); return e ? { t: `大事：${FAR.NAME[e.E.region]}${e.E.n}・${e.k}`, what: e.p === 0 ? '天色和牲口都不對勁，過兩天就要來了。' : e.aft ? '事情過去了，大家在收拾。' : e.E.what, now: e.aft ? '' : `能做的事：${e.E.help}。`, left: e.left > 1 ? `這階段還有 ${e.left} 天。` : '這階段今天過去。', fix: '按 J 看「大事」頁。' } : { t: '大事', what: '這件事已經過去了。' }; };
{ const L0 = festLabel; festLabel = function () { const s = L0(), e = ygOf(mapId()); return e && !e.aft ? s + `<b class="fest wxe"${tipAt('yg')}>・${e.E.n}</b>` : s; }; }
{ const N0 = tcNews; tcNews = function (e) {
  const L = [], m = mapId(), g = ygOf(m), X = ygEcho(m), far = ygNow().find(q => q !== g && !q.E.maps.includes(m)); if (g) L.push({ t: g.p === 0 ? pick(g.E.omen) : `「${ygTagT(g)}。${g.aft ? '總算過去了。' : g.E.what}」` }); if (X) L.push({ t: X.t });
  if (far && !far.aft && far.p > 0) L.push({ t: `「聽說${FAR.NAME[far.E.region]}在鬧${far.E.n}：${far.E.tag[far.p]}。」` }); const r = N0(e); return L.length ? L.concat(r.filter(x => !/太平得很/.test(x.t))).slice(0, Math.max(4, r.length)) : r;
}; }
WM.MARKS.push((m) => { const e = S && ygOf(m); return e && !e.aft ? [{ c: '#e8806a', t: '災', n: `${MAPS[m].name}：${ygTagT(e)}` }] : []; });
// 外區的榜：置頂一張告示（榜在哪張圖就貼哪張圖的事）
const ygNote = () => { const e = ygOf(mapId()); return e && !e.aft ? [`${FAR.NAME[e.E.region]}${e.E.n}・${e.k}`, e.p === 0 ? `${e.E.tag[0]}。各家先備${e.E.need[2]}，救急棚已經搭好。` : `${e.E.what}救急棚收${e.E.need[2]}；要人手：${e.E.help}。`] : null; };
{ const BP0 = boardPanel; boardPanel = function () {
  const r = BP0.apply(this, arguments); if (!PANEL || !ygNote()) return r; const r0 = PANEL.render;
  PANEL.render = function () { const q = r0.call(this), n = ygNote(); if (n) q.body = `<div class="evnote"><img src="${icoURL('ui_rumor')}" alt=""><div><b>告示・${esc(n[0])}</b><br><span>${hl(n[1])}</span></div></div>` + q.body; return q; }; renderPanel(); return r;
}; }
// 勢力面板「大事」頁：外區進行中的在上，西山那件接著，最下面是外區過去的
{ const E0 = evtPanelHTML; evtPanelHTML = function () {
  let h = ''; const h0 = E0(), L = ygNow(), X = S.yg;
  for (const e of L) { const r = X && X.r && X.r[e.id] && X.r[e.id].st === e.start ? X.r[e.id] : { pts: 0, n: {} }, n = (k) => r.n[k] || 0;
    h += `<h3 style="margin:10px 0 0;font:700 16px var(--f-story)">${FAR.NAME[e.E.region]}・${e.E.n}<small style="color:var(--muted);font:12px var(--f-ui);margin-left:8px">第 ${e.start} 日起・${e.k}・還有 ${e.left} 天・${e.E.maps.map(m => MAPS[m].name).join('、')}</small></h3>`
      + `<div class="evst">${e.E.st.map((s, i) => `<div class="${i === e.p ? 'on' : i < e.p ? 'past' : ''}">${s[0]}<br><small>${s[1]} 日</small></div>`).join('')}</div><p style="margin:4px 0;font-size:13px">${e.p === 0 ? e.E.tag[0] + '，過兩天就要來了。' : e.E.what}</p>`
      + ev2Num([['ui_rep', '出力', `${Math.max(0, r.pts)}／${YG.GOOD}`], ...Object.keys(e.E.acts).filter(a => e.E.acts[a].pts).map(a => ['ui_quest', e.E.acts[a].n, n(a)]), ['parcel', '捐', n('don')], ['ui_fat', '守夜', n('watch')]]) + `<p class="note">出力夠 ${YG.GOOD} 分，過後價錢馬上回落、當地人會記得你；不夠，東西還要再貴 ${YG.AFT} 天。</p>`; }
  h += L.length ? h0.replace('<p class="note">近來沒有大事。</p>', '') : h0;
  if (X && X.hist && X.hist.length) h += `<div class="sec" style="margin-top:8px">外區過去的大事</div><ul class="evhist">${X.hist.slice(0, 6).map(q => `<li>第 ${q.d0} 日起：${esc(q.line)}</li>`).join('')}</ul>`;
  return h;
}; }
// 白虎軍換防：外區路上多一隊兵
const YG_LK = (c, h) => ({ head: h || 'helmet', skin: 2, body: 'armor', cloth: c, trim: '#e8e0d0', hand: 'spear' });
ev2Def('yg_bh1', '換防的白虎兵', '路過的隊伍', YG_LK('#c8ccd4'), ['「換防，走到哪歇到哪。」', '「前頭還有兩天路，借個火。」']);
ev2Def('yg_bh2', '白虎軍伍長', '帶隊的', YG_LK('#a8b0bc', 'futou'), ['「鎮西那邊換人，我們繞這條路走。」', '「路上有事喊一聲，我們在。」']);
EV2_ENT.push(() => { const X = ygEcho(), m = mapId(); if (!X || !X.men || !outdoors() || !['kunlun', 'zhenbei'].includes(m) || CUR_MAP !== m) return {}; const L = ygSpots('bh' + m, ygHub(m), [4, 12], 3, []); return Object.fromEntries(L.map((q, i) => ['yg_bh' + i, { def: i ? 'yg_bh1' : 'yg_bh2', at: [q[0], q[1]] }])); });

/* ---------- 畫：地上一層（在物件與人底下）、天上的 ---------- */
let YG_G = null, YG_GF = 0;
function ygGround() {
  const e = ygOf(mapId()), k = e && !(e.p === 0) && e.E.tile; if (!k || !outdoors()) return;
  const f = e.main ? 1 : .35, key = CUR_MAP + e.id + e.p; if (!YG_G || YG_G.key !== key || YG_G.g !== GR) { const A = new Uint8Array(MW * MH), n = { snow: .34, ash: .3, wet: .13 }[k] * f; for (let i = 0; i < A.length; i++) { const x = i % MW, y = (i / MW) | 0; if (BIN[i] < 0 && GR[i] !== G.WATER && GR[i] !== G.DEEP && GR[i] !== G.SHALLOW && h2(x, y, 9402) < n) A[i] = 1 + (h2(x, y, 9403) * 4 | 0); } YG_G = { key, g: GR, A }; }
  const x0 = Math.max(0, camx >> 4), x1 = Math.min(MW - 1, (camx + VW) >> 4), y0 = Math.max(0, camy >> 4), y1 = Math.min(MH - 1, (camy + VH) >> 4);
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const v = YG_G.A[y * MW + x]; if (v) vg.drawImage(ygTile(k, v - 1), x * 16 - camx, y * 16 - camy); }
}
{ const F0 = wxFrame; wxFrame = function (now) { F0(now); YG_GF = S && ygLive() ? 1 : 0; }; }
{ const D0 = drawObj; drawObj = function (o, x, y, k, fr) { if (YG_GF) { YG_GF = 0; ygGround(); } return D0(o, x, y, k, fr); }; }   // 這一格的頭一件物件之前鋪（做法同 bliz.js BZR）
EV2_FX.push((now, x0, y0, x1, y1) => { const e = ygOf(mapId()); if (!e || !outdoors()) return; if (e.p === 0 && now % 24000 < 14000) ygSky('bird', now % 24000 + 3000, x0, y0, x1, y1); else if (e.main && e.E.sky) ygSky(e.E.sky, now, x0, y0, x1, y1); });

/* ---------- 說明 ---------- */
{ const HP0 = helpPages; helpPages = function () {
  const p = HP0();
  p.push(['外區的大事', kv(YG_IDS.map(id => { const E = YG_EV[id]; return [`${FAR.NAME[E.region]}・${E.n}`, `${'春夏秋冬'[E.se]}天，一年最多一次，先有兩天預兆。${E.help}`]; }).concat([['救急棚', `捐缺的東西（一天一次）、照價讓貨，也能抬價賣（壞名聲）。出力滿 ${YG.GOOD} 分，過後價錢馬上回落，當地人記得你`], ['守夜', '火盆旁守到天亮，算兩分'], ['一帶的小事', '每一區另有八件小事輪著來，多半挑季節；有些族有自己的做法。看左上「這一帶」']]))]);
  return p;
}; }
HELP_CAT['外區的大事'] = 1; HELP_LEAD['外區的大事'] = '北山白災、東山霉雨、南山落灰與瘴潮、崑崙罡風、海外大退潮：什麼時候來、能幫什麼。進行中的按 J 看「大事」頁。';
