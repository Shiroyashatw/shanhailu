'use strict';
/* V2-ZE 看情況說話（docs/specs/SPEC-V2-LOOK.md 第 8 節）：鎮民的話隨對你的態度、大事、節慶賽事、天氣、季節農時、時辰改變，而且照職業、性子、這個人說。
 * 情境分七層（越前面越優先）：you 對你 → evt 大事 → fest 節慶賽事 → wx 天氣 → ssn 季節農時 → time 時辰 → 平常的固定句（DEF.lines／warm）。
 *   挑句時取「第一個有話的那層」為主（至少佔三分之二）、後面兩層為輔；平常話留三四成：先照 lnWant 定這次說情境話還是平常話（同一類不連三次）。
 * 句子從哪來（同一格都收進來，權重：要角 3、行當 2、性子 1、通用 1）：LN_NP 要角的招牌話、LN_JOB 十八種行當、LN_TEMPER 八種性子、LN_GEN 通用，
 *   另把舊有的句庫接進來用：CHAT（天氣、時辰、時疫、鎮上的動靜、對你）、STR.talk（節、獸潮）、FL_STR.talk（各地的節）、M2_STR.talk（射柳、賽廚）、MIST_TALK（紅霧）。
 *   小孩（isKid 或畫成小孩）只說 LN_KID。性子的語氣：通用句與行當句照「人＋句子」的雜湊套開頭或收尾（寡言的只留前半句），不吃亂數。
 * 鍵：情境用「a.b.c」，查的時候一格一條鏈（例如 ['wx.downpour', 'wx.rain']、['plague.on', 'plague', 'evt.on']），每個來源取鏈上第一個有話的鍵。
 * 不重複：同一個人不連說同一句（記在記憶體）；同一句情境話一天全鎮最多 LN.SAID 次；對你的事（換行頭、名次、幫過害過、被認出、久別）每件最多提 LN.TOLD 次。
 * 存檔 S.ln = { d 哪天, said { 句: 今天說過幾次 }, told { 事: [提過幾次, 哪天] }, eq { s 頭身主手的組合, d 換的那天 } }；沒有就補（舊存檔照讀，存檔鍵不變）。
 * 亂數：說哪一類、替換搶話都用 chatter.js 的 chR；交談（talkLine）把那一類的句子暫時換進 DEF.lines／warm，由 game.js 原本那一次 pick 挑，規則的亂數次數不變。
 * 測試鉤：window.LN_OFF＝交談不套情境話（比對亂數次數用）。 */
const LN = { CTX: 0.8, SAID: 2, TOLD: 2, BACK: 10, HURT: 0.4, MAX: 30, POST: 5, KEEP: 30 };
const LN_SSN = ['spring', 'summer', 'autumn', 'winter'], LN_SSN_N = ['春', '夏', '秋', '冬'];
const lnBook = (o) => { for (const k in o) o[k] = typeof o[k] === 'string' ? o[k].split('|') : lnBook(o[k]); return o; };

/* ---------- 通用句（誰都能說；行當、要角沒寫的落回這裡） ---------- */
const LN_GEN = lnBook({
  // 季節與農時（初 1–10、盛 11–20、末 21–30；特別的日子另有鍵）
  'spring.early': '河邊的冰化了，水聲大起來了。|開春了，屋頂的雪水滴了一夜。|地還凍著半截，犁不下去。',
  'spring.mid': '田裡在翻土了，一股泥腥味。|燕子回來了，在窯口底下做窩。|開春藥草長得多，採藥的又上山了。',
  'spring.late': '春天快過完了，雨一天比一天多。|柳絮飛得滿街都是，眼睛都睜不開。',
  'spring.mud': '化雪的路全是泥，鞋都拔不出來。|這幾天官道泥得很，乘黃車準誤點。|路邊又陷了一輛車，輪子吃到軸了。',
  'spring.zhe': '剛出蟄的野獸餓了一冬，兇得很。|這幾天獸徑上的東西特別兇，繞著走。|出蟄的獸皮子厚，賣得上價。',
  'summer.early': '天一天比一天長，太陽落得晚。|蚊子出來了，夜裡睡不安穩。',
  'summer.mid': '熱得連狗都趴著不動。|夏天林子裡蟲多，走草叢要當心。|井水湃過的瓜，最解暑。',
  'summer.late': '雷雨一陣一陣的，說來就來。|夏天快完了，夜裡開始有點涼。',
  'summer.night': '廣場上的夜市開了，涼的熱的都有。|晚上涼快，都去廣場乘涼了。|河邊的螢火蟲出來了，孩子們在抓。',
  'autumn.early': '早晚涼了，被子該換厚的了。|秋老虎，中午還是熱。',
  'autumn.mid': '樹葉一夜黃了半邊。|秋天的天高，看得見遠山。',
  'autumn.late': '霜下來了，菜葉子一夜就蔫了。|天一冷，窯口邊上又擠滿了人。',
  'autumn.harvest': '南郊在割稻，缺人手，去了給工錢。|穀子收完，糧價就要落了。|今年穀穗沉，是個好年。',
  'autumn.birds': '雁陣往南飛了，一排一排的。|水邊落了一大群鳥，帶弓的都去了。',
  'autumn.hoard': '柴跟糧一天一個價，趁早囤。|家家都在囤冬，柴垛堆到屋簷。|乾貨又漲了，再不買冬天要吃土。',
  'autumn.cotton': '櫃上進了棉襖，天冷前去買一件。',
  'winter.early': '頭一場霜下來了，早上一地白。|冬天店都晚開，辰時才卸門板。',
  'winter.mid': '柴比秋天貴了一半。|冬天吃得多，肚子餓得特別快。|冬天皮貨值錢，獵戶都捨不得早賣。',
  'winter.late': '再熬半個月，就開春了。|屋簷的冰溜子，一根比一根長。',
  'winter.ice': '河面凍上了，有人在鑿冰洞釣魚。|鑿下來的冰存進客棧冰窖，夏天賣。',
  'winter.wolf': '狼下山了，村外夜裡全是綠眼睛。|村裡湊錢找人守羊圈，狼太多了。',
  'winter.nian': '年關到了，欠的帳都得還。|快過年了，臘肉掛滿了屋簷。',
  // 天氣
  'wx.rain': '雨天魚肯咬，河邊坐滿了人。|下雨天，刀上抹的毒油都給沖淡了。|雨落在瓦上，聽著倒好睡。|街上的泥都踩成漿了。',
  'wx.downpour': '這雨大得，屋簷水跟瀑布似的。|雷雨天野外生火，沒遮著一下就澆滅。|溪水漲上來了，別靠近岸邊。',
  'wx.rainStop': '雨停了，去翻翻土，雨後蚯蚓好挖。|雨後林子裡藥草冒得多。|雨後兩天山裡長菌子，認不得的別吃。|屋頂又漏了，得找人補。',
  'wx.snow': '雪積到腳踝了。|雪天路滑，挑擔的走得慢。|雪一下，城外就安靜了。',
  'wx.blizzard': '暴風雪別出門，露宿會凍掉手腳。|風雪這麼大，對面屋子都看不見。|這雪下完，河上的冰更厚了。',
  'wx.snowClear': '雪停了，太陽一照，滿街晃眼。|雪後放晴最冷，別看日頭大。|趁雪停，趕緊把門口鏟出來。',
  'wx.fog': '霧裡走路，跟著車轍別走散。|霧把房頂都吞了。',
  'wx.heavyfog': '大霧天射箭沒準頭，別去打獵。|大霧裡容易迷路，野外別亂走。',
  'wx.wind': '風這麼大，浮漂都看不見，釣不了魚。|風大箭就飄，射不準。|風大，野外的火堆燒不久。',
  'wx.gale': '狂風天沒遮擋，生不起火。|風颳得窗紙嘩嘩響。',
  'wx.hot': '日頭毒，中午別在外頭幹活。|熱得知了叫個不停。',
  'wx.drought': '熱旱天在外頭，人餓得快也累得快。|旱成這樣，山上的藥叢都枯了。',
  'wx.dry': '好多天沒下雨了，地都裂了口子。|天乾成這樣，一點火星就燒一片。',
  'wx.cold': '被窩裡塞個湯婆子才睡得著。|冷得鼻涕都要結冰。',
  'wx.coldwave': '寒流來了，穿單衣出門準得風寒。|寒流天手伸出來一會兒就紫了。',
  'wx.thunder': '雷雨過後，聽說赤鱗會露面。|打雷了，別在野地裡亂跑。',
  'wx.typhoonPost': '颶風過了，林子裡倒木多，撿柴撿到手軟。|颶風颳過，藥叢都爛了，採不到幾棵。',
  // 時辰
  'dawn': '天剛亮，霧還沒散。|早起的魚最肯咬鉤。',
  'open': '一早開門，先燒炷香求財。',
  'noon': '正午了，日頭正毒。|正午魚都沉底了，不咬鉤。|晌午了，回去吃飯。',
  'dusk': '黃昏魚咬得勤，河邊又有人了。|炊煙起來了，誰家在燉肉。',
  'night': '這麼晚了，客棧還亮著燈。|夜裡涼，多披一件。',
  'late': '半夜了，你還不睡？|打更的剛過去，三更了。',
  // 節慶與賽事（{fest} 換成節名）
  'fest.pre': '再過幾天就是{fest}，得備點東西。|{fest}快到了，鎮上的人心都野了。|聽說今年{fest}要熱鬧。',
  'fest.on': '{fest}了，今天誰還幹活。|過{fest}，街上全是人。',
  'fest.post': '昨天{fest}吃撐了，今天還脹著。|{fest}一過，又得回去幹活了。|昨晚鬧到半夜，頭還疼。',
  'fest.off': '今年{fest}停辦了，可惜。|{fest}不辦了，攤子都白備了。',
  'fest.fest_12.pre': '祭前兩天線香就漲，趁早買。',
  'fest.fest_newyear.on': '今晚守歲，孩子們都不肯睡。',
  'fest.fest_xinzheng.on': '新正三天，見面先拱手。|新正頭三天，不動刀剪。',
  'fest.fest_shenzhui.on': '今天家家關窗，不見紅。',
  'fest.fest_shenzhui.post': '神墜日過了，總算能大聲說話了。',
  'fest.fest_fangdeng.on': '放燈的人多，河面都是亮的。',
  'fest.yuhui.pre': '魚會坐深水，咬得慢，上來的多半大。|魚會報名五兩，找周秤頭。|魚會比的是最大的一尾，不是多。',
  'fest.yuhui.on': '魚會辰時開竿，巳時末收竿。|淺灘咬得勤，可都是小魚。',
  'fest.yuhui.post': '昨天魚會我也下竿了，混了碗魚湯。',
  'fest.binghui.pre': '冰釣會冷，坐久了腳要凍麻。|冬天冰下的魚咬得慢，得沉住氣。',
  'fest.binghui.on': '冰釣會碰上暴風雪就停辦，今年還好。',
  'fest.sl.pre': '射柳站越遠分越多，遠線一箭六分。|射柳是射斷白的那段才算全中。',
  'fest.sl.on': '校場那邊鼓響了，一輪開射敲三下。',
  'fest.sc.pre': '賽廚午時二刻交菜，晚了不收。|賽廚三位評判，一人給一到五顆星。',
  'fest.sc.on': '水井廣場擺了五口灶，香得人走不動。',
  'fest.sc.post': '昨天賽廚交過的菜，分給看熱鬧的了。',
  'fest.kaiyao.pre': '開窯日打造的東西品級好，想打刀等那天。',
  'fest.kaiyao.on': '開窯日申時一到，雜貨鋪皮鋪就收攤。',
  'fest.weilie.pre': '圍獵比斤兩，獵物越沉越好。',
  'fest.weilie.on': '岔口那邊吊滿了獵物，一塊塊貼著名字。',
  'fest.guishi.on': '後巷的席子多了一倍，燈也多了。',
  'fest.baihu.on': '白虎校閱，城裡的鋪子上午都關了。',
  'fest.quzhang.pre': '驅瘴那天瘴氣減半，要進澤等那天。',
  // 大事（pre 來之前／on 正在／post 剛過去）
  'evt.pre': '這兩天怕是要出事，心裡不踏實。|老人說要變天了，不是說天氣。',
  'evt.on': '這陣子不太平，晚上門閂插緊。|出了這種事，誰還有心思做生意。',
  'evt.post': '總算過去了，喘口氣。|事情過了，可人心還沒定。',
  'beast.pre': '狗叫了一夜，山裡怕是有東西要下來。|南門外的柵欄得趕緊補一補。|秋天獸潮來得勤，柵欄別等壞了才修。',
  'beast.on': '獸潮的時候每個獸窩都多一隻，別落單。|窗板釘上了，夜裡聽見爪子刮牆。',
  'beast.post': '獸潮退了，南門外一地的爪印。|前兩天獸潮，城牆根的血還沒沖乾淨。',
  'plague.pre': '井邊有人吐了，怕不是吃壞了。|這兩天咳的人多了，別去人多的地方。',
  'plague.on': '街上蒙著口鼻的人越來越多。|疫棚又添了草蓆。|卡子設上了，出城要驗身。',
  'plague.post': '門上掛艾草的人家，都是熬過來的。|疫棚拆了一半，總算熬過去了。',
  'flood.pre': '溪水漲了，南門外在堆沙包。|鎮衙出錢叫人扛沙包，一趟記一趟。',
  'flood.on': '堤要是守不住，鎮南那排全要泡水。|淹過的地走一步陷一步。',
  'flood.post': '水退了，鎮南一地淤泥，得一鏟鏟清。|淤泥沒清完，那幾家店還開不了。',
  'drought.pre': '井水一天比一天淺，打上來都是泥。|小溪縮得露出河床了。',
  'drought.on': '南邊空地在挖新井，挖成了往後都有水。|窯神廟前搭了祈雨壇。|藥鋪門口躺著中暑的。',
  'drought.post': '總算下雨了，我在雨裡站了半天。|雨一來，井水又冒上來了。',
  'king.pre': '南門外的腳印比臉盆還大。|山裡有東西下來了，狗都不敢叫。',
  'king.on': '一波一波的，木柵上站滿了兵。|合獸門的人在追腳印，說要找巢。',
  'king.post': '山君真死了？我還是不敢往獸徑去。',
  'seal.on': '雪封了，糧車進不來。|斷糧這幾天，糧價翻了一倍。|粥棚前排得老長。',
  'seal.post': '雪牆挖開一道口子，驛站的糧快到了。',
  'bliz.pre': '天邊壓著黃雲，怕是要下暴風雪。|老寒腿疼了一夜，要變天。',
  'bliz.on': '這場暴風雪下完，山怕是要封。|門口的雪一夜堆到窗台。',
  'bliz.post': '暴風雪過了，屋頂的雪得趕緊鏟。|冰厚了，這時候鑿冰最費勁。',
  'typhoon.pre': '雲跑得飛快，燕子貼地飛，颶風要來。',
  'typhoon.on': '颶風來了，屋頂壓石頭，門窗釘死。|颶風天別出鎮，路上的樹都颳倒了。',
  'mist.pre': '西風吹了好幾天，怕是要起紅霧。',
  'mist.on': '西邊的天紅得跟血一樣。',
  'mist.post': '紅霧剛退，西邊的路上還一股腥味。',
  'redtide.pre': '渡陰關把封死的西門打開了，在收人。',
  'redtide.on': '霧過了關，關市都休市了。|乘黃車停了，霧裡走不了。',
  'redtide.post': '霧退了，關牆上的火盆還冒著煙。',
  'feud.pre': '斷路幫兩個頭目在放話，要搶當家。|屠三老了，底下的人坐不住了。',
  'feud.on': '紅旗黃旗打了一天，地上又多一具草蓆。',
  'feud.post': '岔口立了新木牌，掛的是贏家的旗。',
  'rotate.pre': '白虎舊軍在整裝，守了一年要回去了。',
  'rotate.on': '新軍進城了，東門裡擺了酒食桌。|行軍的隊伍走了一上午還沒走完。',
  'rotate.post': '新將軍來了，不知道好不好說話。',
  // 對你（{why} 換成鎮上記得的那件事、{who} 換成遭賊的人家、{meet} 換成賽事）
  'you.hurt': '你這一身血，快去藥鋪看看。|傷成這樣還在街上走？|（盯著你的傷口直皺眉）|廟祝那兒四十兩就給你上藥。',
  'you.sick': '你臉色發青，是病了吧？|病著就別亂跑，回去躺著。|咳成這樣，去藥鋪讓大夫瞧瞧。',
  'you.gear': '喲，換了一身新行頭。|這身穿上，像個樣子了。|新傢伙？亮得晃眼。',
  'you.rank': '聽說你在{meet}拿了名次，了不得。|{meet}上那個外鄉人，就是你吧？',
  'you.rank.forge': '{meet}上那把劍是你鍛的？了不得。',
  'you.rank.duel': '{meet}圈裡那個是你吧？好身手。',
  'you.help': '你就是那個{why}的？謝了。|（朝你點頭）{why}的事，鎮上都記著。',
  'you.harm': '（往後退了半步）就是你，{why}的那個。|鎮上都在說你{why}，我可看著你呢。',
  'you.thief': '那天{who}遭了賊，有人說看見個外鄉人。|（捂緊了錢袋，上下打量你）',
  'you.back': '好久沒見你了，上哪兒去了？|喲，還以為你走了呢。|十來天沒見，瘦了。',
  'you.armed': '在鎮上亮傢伙，不怕差役問？',
  'you.sack': '背那麼大一袋，也不嫌沉。'
});

/* ---------- 行當：十八種（lnTrade 照職位、職業判） ---------- */
const LN_JOB = lnBook({
  farm: {   // 農：種田、種菜、菜販、村婦、放牲、洗衣
    spring: '開春了，田得趕緊翻，晚了誤一季。|秧苗下了田，天天得去看水。',
    summer: '夏天的草長得比苗快，拔都拔不完。|蚊子咬了一腿包，還得下田。',
    autumn: '穀子割下來，得趁晴天曬。|收成好，糧價一落，又賣不上錢。',
    winter: '地凍了，田裡沒活，就修修犁。|冬天就指望窖裡那幾袋番薯。',
    'wx.rain': '這場雨下得好，田裡省了三天的水。|雨後翻土，一鋤頭能挖出一串蚯蚓。',
    'wx.downpour': '雨再這麼下，穀子要倒伏了。',
    'wx.snow': '瑞雪蓋著麥苗，來年不愁。',
    'wx.hot': '日頭毒，田裡的水都曬燙了。',
    'wx.dry': '天不下雨，天天挑水澆田，肩都腫了。',
    'wx.cold': '霜打過的菜葉子，炒起來反倒甜。',
    'wx.wind': '風把籬笆都颳倒了，雞又要跑。',
    'fest.pre': '過節前多摘點菜，鎮上的人要擺席。',
    'fest.on': '過節了，田裡的活也歇一天。',
    'fest.post': '節過完了，地裡的草又竄高了。',
    'beast.pre': '夜裡狗叫得兇，雞都不下蛋了。',
    'beast.on': '獸潮這兩天，田邊不敢去，菜都給拱了。',
    flood: '水淹過的田，熟了的穀子只剩一半。',
    drought: '田裂得能塞進手指頭。',
    plague: '收成再好，也得有人活著割。',
    dawn: '天沒亮就下田，露水打濕半條褲子。',
    'you.hurt': '你這傷，我們拿草灰按一按……你還是去藥鋪吧。'
  },
  fish: {   // 漁：魚販、撐篙、渡口、補網
    spring: '冰一化，網就能下了。|開春水渾，撒網撈上來一半是泥。',
    summer: '夏天正午，魚都躲到樹蔭底下。|魚會就在月底，網都補好了。',
    autumn: '秋冬銀梭往鎮西那邊游，那兒好釣。|秋水清，魚的影子都看得見。',
    winter: '冬天魚懶，等半天不咬一口。|鑿冰洞，凍得手都伸不直。',
    'wx.rain': '落雨了，河面全是小水泡，魚都浮上來了。|雨天沼裡的鱔出來了，帶簍子去。',
    'wx.wind': '這風，浮漂看都看不見，收竿吧。',
    'wx.snow': '雪落在河面上，一點聲都沒有。',
    'wx.hot': '熱天，河邊的蘆葦都曬蔫了。',
    'wx.thunder': '雷雨過後一天，赤鱗會露面，得釣得好才拉得起。',
    'fest.pre': '過節要吃魚，這兩天網得勤點。',
    'fest.on': '過節了，魚一上岸就讓人拎走了。',
    'fest.post': '節過了，剩下的魚只好醃了。',
    'beast.on': '獸潮的時候，河邊也有狼來喝水。',
    flood: '水漲成這樣，撐篙都撐不到底。',
    dawn: '天剛亮的時候，魚最饞。',
    night: '夜裡下的網，天亮收。',
    'you.rank.yuhui': '魚會那個外鄉人是你？手真穩。'
  },
  hunt: {   // 獵：獵戶、皮匠、屠戶、合獸門
    spring: '出蟄的獸剛醒，又餓又兇，別落單。|開春的皮子厚，能多賣幾個錢。',
    summer: '夏天林子裡蟲多，比狼還煩。|夏天的肉放不住，打了就得賣。',
    autumn: '秋天地上的蹤跡多，好追。|雁過的時候，帶弓去水邊。',
    winter: '冬天山豬都躲起來了，只剩狼。|冬天皮子值錢，凍死也得上山。',
    'wx.rain': '雨把腳印都沖沒了，白跑一趟。',
    'wx.wind': '風這麼大，箭射出去不知飄哪兒。',
    'wx.heavyfog': '大霧天射不準，乾脆不上山了。',
    'wx.snow': '雪地上的腳印，一看就知道是什麼。',
    'wx.hot': '熱天獸都躲在林蔭裡，不出來。',
    'fest.pre': '過節要肉，這兩天多下幾個套子。',
    'fest.on': '過節了，攤上的肉都賣光了。',
    'fest.post': '節一過，又得上山了。',
    'fest.weilie.pre': '圍獵快到了，弓弦得換一根新的。',
    'beast.pre': '獸徑上的腳印亂了，獸潮要來。',
    'beast.on': '獸潮正好，皮子多，就是命得夠硬。|獸潮時窩裡多一隻，下手前數清楚。',
    'beast.post': '獸潮剛過，山裡反倒乾淨了幾天。',
    'king.pre': '打了二十年獵，沒見過這麼大的腳印。',
    'king.on': '獸王一天不死，我一天不上山。',
    plague: '時疫的時候，獸肉沒人敢買。',
    dawn: '天亮前收套子，晚了讓狐狸叼走。',
    'you.gear': '那張弓不錯，弦得常上油。'
  },
  kiln: {   // 窯工、礦工、鹽工
    spring: '化凍了，坑道滴水滴得厲害。',
    summer: '夏天窯口邊上熱得站不住人。|坑裡涼快，夏天倒是下坑舒服。',
    autumn: '囤冬了，窯上的柴先得備足。',
    winter: '冬天窯口最暖，一下工就擠在那兒烤。|冬天柴貴，窯上燒的都是錢。',
    'wx.rain': '雨天柴潮，這一窯火怕起不來。|下雨坑道滲水，鞋裡全是泥湯。',
    'wx.snow': '雪天出窯，熱氣一冒，白茫茫一片。',
    'wx.hot': '這天氣守窯，跟坐蒸籠一樣。',
    'wx.cold': '手凍裂了，搬磚一碰就疼。',
    'fest.pre': '過節前窯上趕工，一天燒兩窯。',
    'fest.on': '過節了，窯幫的人都去喝酒了。',
    'fest.post': '昨天喝多了，今天搬磚手都抖。',
    'fest.kaiyao.on': '開窯日搬煤添柴，窯幫記你一份情。',
    'fest.rit_kiln.on': '窯神祭，窯火燒得最旺的一天。',
    'beast.on': '獸潮來了，窯場的人都拿起鐵鍬。',
    flood: '水要是漫進坑道，裡頭的人就出不來了。',
    night: '下工了，一身灰，先洗把臉。',
    'you.gear': '這身甲好看，可扛不了磚。'
  },
  wood: {   // 樵：賣柴、砍柴
    spring: '開春的柴濕，燒起來一股煙。',
    summer: '夏天柴賣不動，都堆著。',
    autumn: '囤冬了，柴一天一個價，砍都砍不贏。',
    winter: '冬天柴貴五成，可山上的路也難走。',
    'wx.rain': '柴淋濕了，得攤開曬三天。',
    'wx.snow': '雪天上山砍柴，一腳一個坑。',
    'wx.typhoonPost': '颶風颳倒那麼多樹，三天裡撿柴不用砍。',
    'wx.hot': '熱天砍柴，汗流進眼睛裡。',
    'fest.pre': '過節要燒火做席，柴好賣。',
    'fest.on': '過節，斧頭也歇一天。',
    'fest.post': '節過完了，柴又賣不動了。',
    'beast.on': '獸潮的時候林子不能進，柴斷了貨。',
    seal: '雪封了山，柴砍不下來，燒一根少一根。',
    dawn: '天一亮就得上山，晌午前挑下來。',
    'you.gear': '斧頭不錯，拿去砍柴可惜了。'
  },
  shop: {   // 掌櫃、攤販、夥計、鹽頭
    spring: '開春了，貨要換一批，冬衣收起來。',
    summer: '夏天鹽便宜一成，進貨正好。|熱天客人少，都躲在家裡。',
    autumn: '秋天鹽價高兩成，有鹽趁現在賣。|囤冬的人多，乾貨架子都空了。',
    winter: '冬天辰時才開門，太早了沒人。|冬天皮貨好賣，收價也高些。',
    'wx.rain': '雨天客人少，貨倒是怕潮。',
    'wx.snow': '雪天路不通，貨進不來。',
    'wx.hot': '熱天，涼東西比什麼都好賣。',
    'fest.pre': '過節前進的貨，三天就能賣光。|線香、紅紙、糖，過節前樣樣好賣。',
    'fest.on': '過節生意好，手都數錢數酸了。',
    'fest.post': '節一過，街上又冷清了。',
    'beast.on': '獸潮的時候藥水最好賣，漲一半還搶。',
    plague: '時疫的時候沒人上街，鋪子跟關了一樣。',
    seal: '雪封了路，貨架一天比一天空。',
    flood: '水要是進了鋪子，貨就全完了。',
    rotate: '新軍進城，鋪子裡的酒肉都賣光了。',
    'you.gear': '這身料子好，在哪兒做的？',
    'you.rank': '拿了名次？來，買點東西沾沾喜氣。'
  },
  ped: {   // 貨郎、行商、行腳商
    spring: '化雪的泥路，擔子挑得腿抽筋。',
    summer: '夏天走官道，一天喝三壺水。',
    autumn: '秋天走一趟，賣的全是囤冬的東西。',
    winter: '冬天山路封，這擔子就歇了。',
    'wx.rain': '雨一下，貨都要發霉了。|油布蓋了三層，還是滲水。',
    'wx.snow': '雪天挑擔，一步一滑。',
    'wx.fog': '霧裡走路，聽見鈴鐺聲就知道是同行。',
    'wx.hot': '日頭毒，擔子上的糖都化了。',
    'fest.pre': '過節了，村裡人等著我的針線紅繩。',
    'fest.on': '過節的集最好擺，一天賣三天的貨。',
    'fest.post': '節過完，該往下一個村子走了。',
    'beast.on': '獸潮的時候不出門，命比貨值錢。',
    feud: '岔口在打，我繞了二十里路。',
    flood: '石橋斷了，貨過不去。',
    night: '天黑前得趕到下一個驛站。',
    'you.back': '又碰上了，我們倒是有緣。'
  },
  med: {   // 郎中、藥師、藥農、醫官
    spring: '開春採藥，一叢能多挖一棵。',
    summer: '夏天蟲咬蛇咬的多，蛇膽我也收。',
    autumn: '秋天挖根，根裡的藥性足。',
    winter: '冬天山上採不到幾棵，存貨得省著。|冬天藥價貴一成，買藥的都嫌。',
    'wx.rain': '雨後林子裡藥草冒得多，明天上山。',
    'wx.drought': '熱旱天，藥叢一叢叢枯，心疼。',
    'wx.coldwave': '寒流一來，風寒的病人多一倍。',
    'wx.hot': '日頭底下待久了要中暑，多喝水。',
    'fest.pre': '過節吃喝多，肚子疼的藥先備著。',
    'fest.on': '過節了，藥鋪照開，病不過節。',
    'fest.post': '昨天吃撐的，今天全來了。',
    'beast.on': '獸潮這兩天，止血草一捆一捆地賣。',
    'plague.pre': '這兩天咳的人多了，像是要起疫。',
    'plague.on': '清瘟散的方子，我抄了一夜。',
    'plague.post': '疫過了，艾草還是掛著，再防一陣。',
    'drought.on': '中暑的抬進來，先灌薄荷水。',
    'mist.post': '霧後去西邊採藥的，回來都讓我看看。',
    'you.hurt': '這傷口再拖就要爛了，進來。',
    'you.sick': '病著還在外頭跑？藥抓了沒有？'
  },
  smith: {   // 鐵匠、匠人、軍械匠
    'you.rank.forge': '鍛劍拿了名次？哪天讓我看看那把劍。',
    spring: '開春了，犁頭鋤頭排著隊等修。',
    summer: '夏天打鐵，汗滴在鐵上滋滋響。',
    autumn: '秋收前鐮刀全拿來磨，一天磨五十把。',
    winter: '冬天打鐵最舒服，爐邊暖和。',
    'wx.rain': '雨天刀容易鏽，用完記得擦乾。',
    'wx.hot': '這天守著爐子，跟坐在火裡一樣。',
    'wx.cold': '天冷，淬火的水結了一層冰。',
    'fest.pre': '節前來打刀的多，排到後天了。',
    'fest.on': '過節也不歇，爐子一熄再點費炭。',
    'fest.post': '節後頭一爐，火要燒旺些。',
    'fest.rit_kiln.on': '窯神祭封爐一天，我也去上香。',
    'fest.kaiyao.on': '開窯日打的東西品級好，今天的活全接。',
    'beast.pre': '獸潮要來，刀槍都拿來磨，排隊。',
    'beast.on': '柵欄的鐵釘不夠，一夜打了三百根。',
    'mist.on': '霧裡回來的刀，刃上一層紅鏽。',
    rotate: '新軍進城，要修的盔甲堆成山。',
    'you.gear': '新兵器？手柄纏得不對，拿來重纏。'
  },
  cook: {   // 廚子、客棧夥計、酒保、茶攤、賣餅
    spring: '春筍下來了，炒一盤最鮮。|春茶來了，客棧收得比雜貨鋪高。',
    summer: '夏天客棧冰窖的冰，比肉還金貴。',
    autumn: '秋收完了，新米煮粥最香。|秋天要賽廚，天天練刀工。',
    winter: '冬夜圍爐，客人講見聞，炭添到半夜。|冬天吃得多，鍋都要大一號。',
    'wx.rain': '雨天客人都不走，一壺茶坐一天。',
    'wx.snow': '下雪天，熱湯賣得最好。',
    'wx.hot': '熱天，灶前站不住人。',
    'wx.cold': '冷天燙壺酒，什麼都好說。',
    'fest.pre': '過節前要殺豬，灶上忙不過來。',
    'fest.on': '過節的席面，從中午擺到半夜。',
    'fest.post': '剩菜熱了三回，今天總算吃完。',
    'beast.on': '獸潮的時候客棧住滿，打地鋪的都有。',
    'seal.on': '斷糧了，鍋裡的粥一天比一天稀。',
    'plague.on': '碗筷都用滾水燙過了，放心吃。',
    dawn: '天沒亮就生火，蒸籠先上。',
    night: '灶火封了，只剩冷饅頭。',
    'you.hurt': '掛彩了？先喝碗熱湯。'
  },
  sol: {   // 兵、守關、哨、教頭、嘍囉
    'you.rank.duel': '比武拿了名次的就是你？哪天跟我過兩招。',
    spring: '開春了，營裡要祭旗。|化凍的泥路，行軍走不快。',
    summer: '夏天穿甲站哨，跟蒸籠一樣。',
    autumn: '秋天要換防，聽說新來的將軍兇。|秋天獸潮來得勤，弓弦別鬆。',
    winter: '冬天守夜，火盆比刀要緊。',
    'wx.rain': '下雨也得巡，盔甲裡灌滿了水。',
    'wx.wind': '風大，弓手射不準，刀盾往前站。',
    'wx.heavyfog': '大霧，弓沒用了，靠耳朵。',
    'wx.snow': '雪地巡邏，腳印一串一串，好認。',
    'wx.hot': '熱得甲都燙手。',
    'fest.pre': '過節前要加哨，人多手雜。',
    'fest.on': '過節了，別人喝酒，我們站哨。',
    'fest.post': '節過了，換我們歇一天。',
    'fest.sl.pre': '射柳遠線一箭六分，我站中線就好。',
    'beast.pre': '柵欄補好了，弓弦也換了。',
    'beast.on': '獸潮一來，木柵上站滿了人。|獸潮時在原上打倒四頭，有賞。',
    plague: '設卡驗身，誰也不許偷出城。',
    feud: '剿匪？帶上三個兵，去撞營前的旗。',
    'rotate.on': '新軍進城，舊軍回家，我還在這兒。',
    'mist.on': '紅霧天守夜，一人看一人。',
    night: '夜裡巡街，打更的我也要問一聲。',
    'you.armed': '刀收起來，在鎮上別讓我說第二遍。',
    'you.gear': '這甲不錯，穿上就得站得住。'
  },
  yamen: {   // 差役、里正、書吏、牢頭、稅卒
    spring: '化雪的泥路，告示又得重貼。',
    summer: '夏天夜市人多，扒手也多。',
    autumn: '秋收了，收糧的書吏又要下鄉。',
    winter: '冬天街上要鏟雪，鎮衙發工錢。',
    'wx.rain': '下雨天，告示都淋花了。',
    'wx.snow': '雪再下，鎮衙又要招人鏟街。',
    'wx.hot': '熱天脾氣大，打架的多。',
    'fest.pre': '過節要加派巡邏，又沒得歇。',
    'fest.on': '過節人多，錢袋捂好，扒手最愛這種日子。',
    'fest.post': '昨天過節，今天牢裡關滿了醉鬼。',
    'beast.on': '獸潮了，巡夜改成兩班。',
    plague: '設了卡，一天要摸幾百個人的額頭。',
    flood: '扛沙包的錢鎮衙出，扛一趟記一趟。',
    drought: '一戶兩桶，多打的我得攔。',
    seal: '粥棚要人看著，別讓人插隊。',
    night: '這麼晚了，在街上晃什麼？',
    'you.thief': '前兩天{who}遭賊，你那天在附近吧？'
  },
  monk: {   // 廟祝、祠婆、香工、守墓人
    spring: '開春了，上香的人多了。',
    summer: '夏天的香燒得快，一炷撐不了多久。',
    autumn: '秋收完，來還願的一撥一撥。',
    winter: '冬天廟裡冷，香爐是最暖的地方。',
    'wx.rain': '雨天沒人上香，供品先收了。',
    'wx.snow': '雪天，廟前的台階要先掃。',
    'fest.pre': '過節前，供桌得擦三遍。',
    'fest.fest_12.pre': '祭前兩天線香就漲，香客都早來買。',
    'fest.on': '今天的香火，夠燒一個月。',
    'fest.post': '祭完了，供品分給窮人。',
    beast: '獸潮的時候，來求平安的擠破門。',
    'plague.on': '疫裡走的人多，經念不過來。',
    'plague.post': '疫過了，該給走了的人點盞燈。',
    mist: '紅霧一來，拜裂教的人就多了。',
    night: '夜裡廟門不關，誰都能進來歇。',
    'you.hurt': '傷成這樣，先在蒲團上坐一坐。'
  },
  beggar: {   // 乞丐、難民、流民、閒漢、病人
    spring: '開春了，總算不用怕凍死。',
    summer: '夏天睡在外頭還行，就是蚊子多。',
    autumn: '秋收的田裡能撿穗子，一天撿一把。',
    winter: '冬天施粥的鍋前，排得比哪兒都長。|冬天最難熬，窯口邊搶不到位子。',
    'wx.rain': '下雨了，屋簷底下也擠滿了。',
    'wx.snow': '雪天沒人施捨，手伸出去就凍僵。',
    'wx.hot': '熱天好，睡哪兒都行。',
    'fest.pre': '過節了，好心人多，碗裡能多幾個錢。',
    'fest.on': '過節的剩菜，客棧後門會倒出來。',
    'fest.post': '節過了，又沒人理我們了。',
    beast: '獸潮來了，睡外頭的最怕。',
    plague: '疫一來，先倒的都是我們。',
    'seal.on': '雪封了，排一早上只領到半碗粥。',
    night: '夜裡冷，蜷著睡，天亮才敢動。',
    'you.back': '好心人，你又回來了。'
  },
  scholar: {   // 說書、書攤、帳房、書辦
    spring: '春雨細，正好讀書。',
    summer: '夏夜夜市說書，一場兩文，坐滿了人。',
    autumn: '秋夜長，抄書抄到燈油都乾了。',
    winter: '冬天手凍了，字都寫歪。',
    'wx.rain': '雨天書攤得收，書最怕潮。',
    'wx.snow': '下雪天，正好圍爐說一段。',
    'fest.pre': '過節前，替人寫帖子寫到手酸。',
    'fest.on': '過節了，說一段神墜的故事吧。',
    'fest.post': '節過了，書攤又沒人翻了。',
    evt: '這事要記下來，後人才知道。',
    plague: '疫年的事，我一筆一筆記著。',
    mist: '紅霧的來歷，書上說法不一。',
    night: '燈下看書，看著看著就天亮了。',
    'you.rank': '你的名字，該記進今年的見聞裡。'
  },
  porter: {   // 挑夫、腳夫、車夫、驛丞、趕驢的
    spring: '化雪的路，乘黃車準誤點，別催我。',
    summer: '夏天挑擔，肩上的皮曬脫了一層。',
    autumn: '秋收挑擔，一擔穀子壓得腰都直不起。',
    winter: '冬天路滑，騾子都不肯走。',
    'wx.rain': '雨天路滑，車輪老打滑。',
    'wx.snow': '雪大，車走不了，今天停一天。',
    'wx.wind': '大風天，車篷都要掀了。',
    'typhoon.on': '颶風天官道上走得慢，誤點別怪我。',
    'wx.hot': '熱天腳底板燙，草鞋一天磨穿一雙。',
    'fest.pre': '過節前趕集的人多，車坐不下。',
    'fest.on': '過節了，車也歇一天。',
    'fest.post': '節後回鄉的，車又滿了。',
    flood: '石橋斷了，乘黃車得停好幾天。',
    redtide: '紅霧過關，乘黃車停駛了。',
    beast: '獸潮的時候，車上得帶個帶刀的。',
    'seal.post': '路一通，我頭一個去驛站扛糧。',
    dawn: '天亮就發車，誤了就等明天。'
  },
  wu: {   // 巫、祝師、老巫
    spring: '出蟄的時候，山裡的東西都醒了。',
    summer: '驅瘴那天，藥堆的煙要燒一整天。',
    autumn: '秋天收骨的日子近了。',
    winter: '冬天山裡靜，鬼神也睡了。',
    'wx.rain': '雨是求來的，也是天給的。',
    'wx.dry': '久旱，該設壇了。',
    'fest.pre': '祭前要齋三天。',
    'fest.on': '今天天地都在看。',
    'fest.post': '祭完了，該燒的都燒了。',
    'drought.on': '壇上念一個時辰，成不成看天意。',
    mist: '霧在叫，聽見了別答。',
    night: '夜裡香不能斷。'
  },
  folk: {   // 一般鎮民（路人、說不上行當的）
    spring: '開春了，屋頂要補一補。',
    summer: '夏天夜裡涼，出來走走。',
    autumn: '秋天了，家裡要醃菜了。',
    winter: '冬天能在屋裡就不出門。',
    'wx.rain': '出門沒帶傘，淋成落湯雞。',
    'wx.snow': '雪地裡摔了一跤，屁股都青了。',
    'fest.pre': '過節要給孩子做件新衣。',
    'fest.on': '過節了，出來湊湊熱鬧。',
    'fest.post': '節過完了，又是平常日子。',
    'beast.on': '獸潮這兩天，門都不敢開。',
    plague: '這陣子能不出門就不出門。'
  }
});
// 職位比職業準：照順序比對，第一個對上的算（窯神廟祝算廟祝、不算窯工）
const LN_TRADE_RE = [['wu', /巫|祝師|拜裂|蠱/], ['monk', /廟祝|祠|香工|神龕|守墓|義莊|撿骨/], ['med', /藥|郎中|醫|懸壺|寄魂|大夫/],
  ['smith', /鐵|(?<!皮)匠|軍械|爐頭|爐丁|洪爐/], ['cook', /客棧|廚|伙頭|伙房|酒肆|酒保|客店|餅|茶攤|茶棚|小吃|九尾樓/],
  ['yamen', /差役|里正|書吏|衙|巡檢|牢頭|獄卒|稅|保正/], ['ped', /貨郎|流浪商人|行腳|行商|遊方貨/], ['fish', /魚|漁|撐篙|渡|船|採蘆|補網/],
  ['hunt', /獵|皮匠|屠戶|合獸|秤手/], ['kiln', /窯|礦|鹽工|鹽戶/], ['wood', /柴|樵/], ['porter', /挑夫|腳夫|車|驛|趕驢|水客|挑擔|馱|鏢/],
  ['scholar', /書|說書|帳房|主簿/], ['sol', /兵|營|伍長|百夫|教頭|軍|卒|哨|校尉|守關|護衛|嘍囉|頭目|當家|同袍|斷路幫/],
  ['farm', /種田|種菜|農|村婦|老漢|莊頭|割稻|放牲|牛羊|洗衣|買菜|住戶|村長|村漢|菜/],
  ['shop', /掌櫃|分號|商號|夥計|攤|販|老闆|鹽頭|牙|雜貨|收注/], ['beggar', /乞|難民|流民|逃|閒漢|路倒|病人/]];
const LN_TRADE_JOB = { hunter: 'hunt', herb: 'farm', miner: 'kiln', soldier: 'sol', trader: 'shop', smith: 'smith', priest: 'monk', guard_jail: 'yamen', drifter: 'folk' };
const LN_WALK = ['farm', 'porter', 'kiln', 'folk', 'shop', 'folk'];   // 路人：照代號雜湊一個過日子的行當
const LN_TRADE_C = new Map();
function lnTrade(d) {
  if (!d) return 'folk'; if (LN_TRADE_C.has(d.id)) return LN_TRADE_C.get(d.id);
  const r = (d.role || '') + (d.role === '路人' ? '' : d.n || ''), hit = LN_TRADE_RE.find(([, re]) => re.test(r));
  const t = d.role === '路人' ? LN_WALK[strH(d.id) % LN_WALK.length] : hit ? hit[0] : LN_TRADE_JOB[d.job] || 'folk';
  LN_TRADE_C.set(d.id, t); return t;
}

/* ---------- 性子：一小批自己的話（{ssn} 換成季名），加上套在句子頭尾的語氣 ---------- */
const LN_TEMPER = {
  alert: { pre: ['小心點，'], post: ['留點神。'], lines: lnBook({ wx: '這天氣，誰知道會冒出什麼來。', evt: '這陣子生面孔多，門戶看緊。', fest: '過節人多手雜，錢袋捂好。', ssn: '換季的時候，最容易出事。' }) },
  muddle: { pre: ['哎，'], post: ['……我剛說到哪了？'], lines: lnBook({ wx: '今天是晴是雨來著？我剛曬了被子。', evt: '出事了？出什麼事？我怎麼沒聽說。', fest: '過節？今兒是過什麼節來著？', ssn: '這都{ssn}天了？我還當是上一季。' }) },
  timid: { pre: ['那、那個……'], post: ['……我是聽人說的。'], lines: lnBook({ wx: '這、這天陰得嚇人……', evt: '我、我不出門，等過了再說。', fest: '人、人太多了，我在邊上看看就好。', ssn: '天一黑就關門，這時節不太平。' }) },
  hot: { pre: ['嘖！'], post: ['煩死了。'], lines: lnBook({ wx: '這鬼天氣，煩死人了！', evt: '怕什麼！來一個打一個！', fest: '吵吵吵，過個節吵成這樣！', ssn: '熱也罵冷也罵，這天就沒順過！' }) },
  frank: { pre: ['嘿，'], post: ['哈哈！'], lines: lnBook({ wx: '下雨好啊，正好歇一天喝兩口！', evt: '要幫忙說一聲，我第一個去！', fest: '過節了，今天的酒錢算我的！', ssn: '這時節好，幹活都不累！' }) },
  stingy: { pre: ['唉，'], post: ['這可都是錢哪。', '又要花錢。'], lines: lnBook({ wx: '下雨又得買油紙，又是一筆錢。', evt: '一出事東西就漲，最苦的是荷包。', fest: '過節最費錢，香燭哪樣不要錢？', ssn: '換季又要添衣裳，錢從哪來。' }) },
  mild: { pre: ['你看，'], post: ['多保重。'], lines: lnBook({ wx: '下雨了，進來躲躲吧。', evt: '會過去的，日子總會過去的。', fest: '過節了，給家裡捎點東西回去吧。', ssn: '這時節的菜最嫩，多吃點。' }) },
  quiet: { pre: [], post: [], lines: lnBook({ wx: '……變天了。', evt: '……不太平。', fest: '嗯。過節。', ssn: '……{ssn}了。' }) }
};
function lnTone(tp, raw, salt) {
  const T = LN_TEMPER[tp]; if (!T || /^[（「]/.test(raw)) return raw;
  if (tp === 'quiet') { const i = raw.indexOf('，'); return i >= 4 ? raw.slice(0, i) + '。' : raw; }   // 寡言的只說前半句
  const h = strH(salt + raw) % 3;
  if (h === 1 && T.pre.length) return T.pre[strH(raw) % T.pre.length] + raw;
  if (h === 2 && T.post.length) return raw + T.post[strH(raw) % T.post.length];
  return raw;
}

/* ---------- 要角的招牌話 ---------- */
const LN_NP = lnBook({
  np_qian: { spring: '開春鐵價高一成，有礦石趁這時候拿來。', 'autumn.hoard': '囤冬了，乾糧一天一個價，早買早省。', winter: '柴價漲了五成，我這柴也只好跟著漲。',
    'wx.rain': '下雨天客人少，油紙傘倒賣了一打。', 'beast.on': '獸潮一來藥水也得漲，不是我心黑。', 'fest.pre': '過節前線香好賣，我多進了兩捆。',
    'fest.post': '節一過，香燭就賣不動了。', 'seal.on': '斷糧的時候賣吃的要挨罵，我不賣。', 'you.gear': '這身行頭哪兒買的？下回來我這兒。' },
  np_liu: { night: '這麼晚還不睡，酒錢可照收。', winter: '冬夜圍爐，客人一人講一段，我都捨不得關門。', 'fest.on': '過節的晚上坐滿了，你自己找地方站。',
    'wx.rain': '雨天生意好，躲雨的都要喝一碗。', 'beast.on': '獸潮的時候客房住滿，地鋪也要錢。', summer: '夏天冰窖的冰最值錢，冬天鑿的。',
    spring: '春茶拿來我這兒，比雜貨鋪多給六成。', 'you.hurt': '喲，掛彩了。血別滴在我地板上。', 'you.back': '好久不見，還以為你死在外頭了。' },
  np_baizhu: { spring: '開春藥草多長一棵，正好採，正好採。', winter: '冬天山上藥少，少一棵是一棵，省著用。', 'wx.rainStop': '雨後藥草冒得多，快去，快去。',
    'plague.on': '疫棚的草蓆又滿了，我、我得先去熬藥。', 'plague.pre': '井邊有人吐，你別喝生水，別喝生水。', 'you.sick': '你這臉色不對，手伸過來我把把脈。',
    'you.hurt': '這傷口得先洗乾淨，洗乾淨，再上藥。', 'wx.drought': '旱成這樣，藥叢一叢叢枯，心疼，心疼。', 'wx.coldwave': '寒流天得風寒的人多一倍，你多穿點。' },
  np_shigan: { winter: '雪大。爐子不能停。', 'fest.rit_kiln.on': '封爐。明天來。', spring: '春天鐵貴。礦拿來。', 'beast.pre': '刀拿來，磨。獸潮要來。',
    'you.gear': '甲不錯。扣子鬆了。', 'wx.rain': '雨天刀容易鏽。擦乾。', 'fest.kaiyao.on': '開窯日。今天打的好。', 'wx.hot': '熱。爐邊更熱。' },
  np_zhou: { 'autumn.harvest': '秋收缺人手，南郊割稻給工錢，去吧。', 'autumn.hoard': '囤冬的時候，板上多兩張代送單。', 'flood.pre': '沙包，沙包要人扛，鎮衙出錢。',
    'beast.on': '獸潮這兩天，遠路的活等退了再接。', winter: '冬天冷，我這把老骨頭不想動。', 'fest.on': '過節了，我這眼睛總算能睜開了。',
    'drought.on': '南邊挖新井，鎮衙出錢，挖三回就成。', 'seal.on': '粥棚的糧撐不了幾天，誰有吃的捐一份。', 'you.help': '你做的事，我都記在帳上了。' },
  np_yabo: { winter: '（他往冷香爐裡添了把炭，搓了搓手。）', 'wx.rain': '（他把掃帚靠在廊下，看著雨。）', 'fest.rit_kiln.on': '（他把廟門開到最大，點了一整把香。）',
    'fest.pre': '（他在擦供桌，擦得發亮。）', 'plague.on': '（他在門口掛了一把艾草，朝你搖搖頭。）', night: '（他提著燈，在廟前繞了一圈。）',
    'you.hurt': '（他看見你的傷，指了指廟裡的蒲團。）', mist: '（他望著西邊的紅天，嘴唇動了動。）' },
  np_pijiang: { winter: '冬天皮子貴兩成，這鋪子就靠冬天。', 'spring.zhe': '出蟄的獸皮厚，賣價多五成。', 'wx.rain': '雨天皮子不能曬，鋪裡一股味。',
    flood: '水要是進了鎮南，我這皮鋪先泡。', summer: '夏天生皮放不住，生蟲。', 'fest.kaiyao.on': '開窯日下午我就收了。' },
  np_miner: { winter: '咳……冬天坑裡反倒暖和。', 'wx.rain': '下雨坑道滲水，木樑更爛了。', spring: '開春礦價好，可我這腿下不去了。',
    'beast.on': '咳……獸潮那年，坑口也爬進來過狼。', mist: '紅霧……那一夜，天就是這個顏色。', night: '咳，夜裡咳得睡不著，出來坐坐。' },
  np_keeper: { 'plague.on': '這幾天墳場添新墳，鏟都鏟不過來。', winter: '冬天地凍，挖坑費勁。', 'fest.fest_fangdeng.on': '放燈夜，墳上也該點一盞。',
    night: '夜裡別來義莊，不是嚇你。', 'fest.fest_shenzhui.on': '神墜日，來燒紙的人最多。', 'mist.on': '霧起的夜裡，別在墳地裡回頭。' },
  np_zhang: { 'wx.rain': '下雨了，歇腳的都擠到棚子底下。', 'redtide.on': '霧過了關，路上沒人，茶涼了一壺又一壺。', summer: '夏天往關上走的，鞋底都燙穿了。',
    winter: '冬天官道上人少，我也就燒壺熱水。', 'spring.mud': '化雪的時候人人鞋上是泥，看不出從哪來。', flood: '石橋斷了，乘黃車都停了。', 'you.back': '是你啊，鞋又換了一雙。' },
  np_ma: { 'fest.pre': '這位爺，過節送禮，我這兒有好貨。', 'wx.rain': '哎喲，雨天路爛，貨都晚到。', 'autumn.hoard': '囤冬啦，乾貨我還有，價錢好說。',
    'spring.mud': '化雪的爛路，您瞧我這鞋，還是乾淨的。', 'beast.on': '獸潮？我車上的貨可一件沒少。', rotate: '新軍進城，吃的穿的都好賣。' },
  np_jia: { 'redtide.on': '霧過關，關市休市，敝號也只好關門。', autumn: '秋天鹽價高兩成，客人有鹽，敝號照收。', summer: '夏天鹽賤，敝號暫不多收。',
    winter: '冬天皮貨好賣，敝號收價也高。', 'fest.guishi.on': '鬼市大開這三夜，敝號早早打烊。', 'you.rank': '貴客拿了名次，可喜可賀。' },
  np_ge: { winter: '冬天的酒燙一燙。只有一種，別挑。', 'fest.rit_guanqian.on': '關前祭，我多蒸了一籠饅頭，給沒回來的。', 'redtide.on': '霧過關那幾天，酒肆擠滿了不敢走的。',
    night: '打烊了。最後一碗，喝完走人。', 'wx.rain': '下雨天，喝酒的比喝茶的多。', 'fest.on': '過節。給你多打半碗。' },
  np_kushen: { 'redtide.on': '霧裡抬進來的，第二十三個……也沒有傷口。', 'redtide.post': '霧退了，我得把這幾天的都記下來。', plague: '時疫……不對，這跟霧不一樣。先記下。',
    summer: '夏天蟲多，被咬的都來我這兒。', 'wx.rain': '下雨了，藥攤得收進棚裡。等等，這行還沒寫完。', 'you.sick': '病了？坐，我先寫完這一行。' },
  np_ding: { 'fest.rit_guanqian.on': '關前祭，軍牌拿來，我一塊塊擺好。', 'redtide.pre': '西門要開了。三十年，頭一回。', winter: '冬天城樓上的風，刀子一樣。',
    night: '夜裡城樓上，聽得見關外的東西叫。', 'mist.on': '霧起來了，跟那一夜一樣，沒聲音。', 'you.back': '又是你。沒死在外頭就好。' },
  np_yan: { 'wx.rain': '雨天刃口返潮，買了自己擦！', 'beast.pre': '獸潮要來，修傢伙的排到門外，等著！', 'redtide.on': '霧過關，城牆上要刀要槍，別煩我。',
    'you.gear': '那身甲誰給你配的？扣子歪了。', winter: '冬天鐵脆，砍骨頭別硬砍。', 'fest.on': '過節也打鐵，兵器不過節。' },
  np_han: { 'fest.jiqi.on': '祭旗了，站直！今天誰歪誰挨板子。', 'redtide.on': '霧過關，能拿刀的都上牆！', winter: '冷？破曉軍團不收怕冷的。',
    'feud.on': '斷路幫火併？報官剿匪找我，給你三個兵。', 'you.rank.sl': '射柳拿了名次？明年站遠線。', 'wx.rain': '下雨也操練。打仗不挑天。' },
  np_refugee: { winter: '冬天了……他走的時候只穿了單衣。', 'redtide.pre': '西門開了，我、我去門口看看有沒有他。', 'wx.rain': '下雨了，不知道他有沒有地方躲。',
    'fest.fest_fangdeng.on': '放燈……我不放，他還活著。', 'you.back': '你回來了……有他的消息嗎？', 'fest.on': '過節人多，我多問幾個。' },
  np_recruit: { winter: '冬天站哨，腳趾頭都沒知覺了。', night: '夜哨輪到我了……誰、誰在那兒？', 'redtide.on': '霧、霧過來了，我要上牆了嗎？',
    'wx.rain': '雨天站哨，盔甲裡全是水。', 'fest.sl.pre': '射柳我也想去，就怕手抖。', 'beast.on': '獸潮來了，我、我刀磨好了。' },
  np_huo: { 'fest.sl.pre': '射柳報名找我，沒弓的別來。', 'wx.wind': '風大才練得出準頭，進校場！', 'wx.rain': '下雨也練，雨天才知道手滑不滑。',
    winter: '冬天手僵，練到熱了再說。', 'you.gear': '新兵器？拿來，看你握得對不對。', 'redtide.on': '霧過關，還練什麼，上牆！' },
  np_suanpan: { winter: '冬天柴貴五成，營裡的帳又要超了。', 'autumn.hoard': '囤冬，營裡的糧我一粒一粒數過。', 'redtide.on': '霧過關，箭一天用掉三百支，心都在滴血。',
    'fest.jiqi.on': '祭旗酒一年一次，喝的都是軍需的錢。', 'beast.on': '獸潮這幾天，獸皮多得營裡堆不下。', 'you.hurt': '傷了？營裡的藥要寫條子，你去藥攤。' },
  np_wen: { 'you.hurt': '傷口別沾水，三天後再來換藥。', 'redtide.on': '霧裡回來的人，排好隊，一個一個看。', winter: '冬天傷口好得慢，多吃點熱的。',
    plague: '時疫的時候，手要洗，碗要燙。', 'wx.coldwave': '寒流天，別讓傷兵睡地上。', 'you.sick': '你在發熱，今晚別出關。' },
  np_xiaoman: { 'fest.jiqi.on': '祭旗了！我爹以前也扛過旗！', 'redtide.on': '霧過關了，我一天跑了八趟！', 'fest.sl.on': '射柳鼓響了！一輪三下，我數著呢！',
    'wx.rain': '下雨也得跑，信不能濕。', winter: '冬天跑腿最好，跑著跑著就熱了。', spring: '開春營裡祭旗，我能扛小旗！' },
  np_wounded: { winter: '冬天這條腿，疼到骨頭裡。', 'wx.rain': '要下雨了，腿先知道。', 'redtide.on': '霧又來了。我拿不動刀了。',
    night: '睡不著。一閉眼就是那天。', 'fest.on': '過節。營裡發了一塊肉。', 'you.hurt': '你也傷了。坐，先喝口水。' },
  np_bone: { 'mist.on': '霧起來了。今天會多三具，你走吧。', 'mist.post': '霧退了，底下又浮上來一批。四千一百十二。', 'fest.shougu.on': '收骨祭。木牌寫好了，一塊一具。',
    winter: '冬天骨頭凍在土裡，撬不出來。', 'wx.rain': '雨把土沖開了，骨頭露得多。', night: '夜裡別數。數著數著就少一個。' },
  yu_host: { 'fest.yuhui.on': '報名五兩，號牌拿好，別弄丟。|收竿後半個時辰沒來過秤，我就唱名。', 'fest.binghui.on': '冰洞先到先坐，坐下就別換。',
    'wx.rain': '下雨好，魚咬得勤，秤台要忙。', summer: '比最大的那一尾，總斤兩另外有賞。', winter: '冰釣會碰上暴風雪就停，老天說了算。' },
  yu_f0: { 'fest.yuhui.on': '深水。咬得慢，上來的大。', 'wx.rain': '雨天魚肯咬。今天坐久點。', winter: '冬天魚懶，得等。', dawn: '天剛亮最好。',
    noon: '正午，魚都沉了。', 'fest.binghui.on': '冰下的魚，比人有耐性。' },
  m2_sch: { 'fest.sc.on': '午時二刻交菜，晚一刻都不收。|五口灶，一人一口，別搶。', 'autumn.harvest': '秋收完就賽廚，今年的新米最香。', 'fest.sc.pre': '賽廚報名找我，空手來的不收。',
    autumn: '秋天菜擱一會兒就涼，手要快。', 'fest.sc.post': '頭名拿了庖丁刀，切什麼都順。' },
  zz_chief: { 'fest.quzhang.on': '驅瘴這天家家掛蠱草，你也拿一把。', summer: '夏天瘴氣重，祛瘴丸別省。', 'wx.rain': '下雨天，通鋪裡擠滿了躲雨的。',
    winter: '冬天澤裡的螞蟥少一半。', night: '夜裡別往深沼走，燈照不到底。', 'you.sick': '瘴毒上身了？去懸壺總社買丸子。' },
  xk_chief: { autumn: '秋收了……今年的穀子，沉。', spring: '開春了，先翻地，再下種，急不得。', winter: '冬天村裡沒事，就是柴得多備。',
    'wx.rain': '雨來得好……田裡正渴。', 'wx.snow': '雪蓋著麥苗……來年就好。', summer: '夏天的溪水，孩子們泡一整天。' },
  zx_monk: { winter: '冬天施粥的鍋前，排隊的人多了。', 'fest.fest_12.on': '上炷香吧。神不在了，香還是要燒。', 'fest.fest_fangdeng.on': '放燈夜，神龕前的燈點到天亮。',
    plague: '疫裡的人，我替他們念過名字了。', 'wx.snow': '雪天神龕前沒人，我掃掃雪。', rotate: '換防了，白虎營的人也來上香求平安。' },
  ks_cipo: { 'fest.rit_shanshen.on': '山神爺今天吃得好，你也拜一拜。', 'wx.rain': '下雨了，小祠漏，香別淋濕了。', winter: '冬天山神爺也冷，多燒一炷。',
    'beast.pre': '山裡的東西要下來了，拜拜山神爺吧。', night: '夜裡岔口有東西走動，別回頭看。', 'fest.weilie.on': '圍獵的人都來拜過，求個好運。' },
  yb_head: { 'fest.kaiyao.on': '開窯日，窯幫全員到，誰缺席扣工錢！', winter: '冬天柴貴，窯火也不能斷！', 'wx.rain': '雨天柴潮，看火的給我盯緊！',
    autumn: '囤冬了，柴先給窯上，剩的才賣。', flood: '水要是漫到窯場，窯就廢了！', 'you.gear': '穿成這樣來窯場？會燒著。' },
  zx_innk: { winter: '冬夜圍爐，客人輪流講見聞，你也來一段。', rotate: '換防這幾天，客房全讓軍爺佔了。', 'fest.baihu.on': '校閱的日子，人都看去了，店裡冷清。',
    'wx.snow': '下雪天，客人都不走了，多住一晚。', night: '夜深了，房錢先付。', summer: '夏天冰窖的冰，是冬天客人鑿來賣的。' }
});

/* ---------- 小孩 ---------- */
const LN_KID = lnBook({
  spring: '河邊有蝌蚪，我撈了一罐。|柳條能做哨子，你會吹嗎？|燕子在窯口做窩了！',
  summer: '我抓了三隻螢火蟲，放在罐子裡。|夜市的冰粉，我能吃兩碗。|河裡好涼快，娘不讓我去。',
  autumn: '割稻的時候，我在田裡撿穗子。|天上的雁排成一個人字。|囤冬的柴垛，我能爬到頂上。',
  winter: '下雪了，我要堆個大雪人！|冰上能滑，可娘說會裂。|過年有新衣裳穿。',
  'wx.rain': '下雨了，我要踩水坑。|蚯蚓都爬出來了！',
  'wx.snow': '雪球給你，接著！|我的手凍紅了，可是好好玩。',
  'wx.hot': '熱得想跳進井裡。',
  'wx.wind': '風好大，我的風箏飛走了！',
  'wx.fog': '霧裡看不見人，我們在玩捉迷藏。',
  'fest.pre': '再過幾天就過節，有糖吃！|娘說過節要穿新鞋。',
  'fest.on': '我要糖人！你買一個給我嘛。|過節真好，天天過節就好了。',
  'fest.post': '昨天的糖，我還留了半塊。',
  'fest.yuhui.pre': '我想看江老七釣大魚！',
  'fest.fest_fangdeng.on': '我的燈漂得最遠！',
  'evt.pre': '大人們都不說話了，我也不說。',
  'evt.on': '娘說不能出南門，外頭有狼。|爹說等事情過了，帶我去看魚會。',
  'evt.post': '我又能出去玩了！',
  'mist.on': '西邊天紅紅的，好怕。',
  'plague.on': '娘把我的嘴蒙起來了，好悶。',
  dawn: '雞叫了，我先起來的！',
  dusk: '我該回家了，娘要喊了。',
  'you.hurt': '你流血了……疼不疼？',
  'you.gear': '你的帽子好威風。',
  'you.back': '你回來啦！'
});

/* ---------- 一搭一唱（接在 chatter.js 的 CHAT_DUO 後面）：[情境, A 說, B 回, 行當（A 的；不填誰都行）] ---------- */
CHAT_DUO.push(
  ['rain', '雨天魚肯咬，下午去不去？', '去！順便挖點蚯蚓。', 'fish'], ['rain', '柴潮了，這一窯怎麼燒？', '乾的墊底，濕的擺上頭烘。', 'kiln'],
  ['rain', '雨這麼大，貨怎麼辦？', '油布再蓋一層，等雨小了走。', 'ped'], ['rain', '你的秧苗怎樣了？', '喝飽了，這雨下得值。', 'farm'],
  ['snow', '雪這麼大，山路還走得了嗎？', '走不了，等開路吧。', 'porter'], ['snow', '屋頂的雪鏟了沒？', '鏟了一半，手凍得握不住鏟子。'],
  ['snow', '明天去鑿冰嗎？', '剛下過大雪，冰厚，鑿起來費勁。'],
  ['cold', '柴還剩多少？', '撐不過十天，又得買，貴五成。'], ['cold', '你這手怎麼紫了？', '寒流，出門忘了揣手爐。'],
  ['hot', '這天還打鐵？', '爐子一熄，再點更費炭。', 'smith'], ['hot', '井水湃過的瓜，吃一塊？', '吃！熱得嗓子冒煙。'],
  ['wind', '今天還射箭嗎？', '風這麼大，射出去都飄，不練了。', 'sol'], ['wind', '魚還釣嗎？', '浮漂都看不見，回家睡覺。', 'fish'],
  ['wind', '窗紙又破了。', '拿漿糊補，補完再壓塊石頭。'],
  ['fog', '霧這麼大，還出城？', '跟著車轍走，丟不了。', 'porter'], ['fog', '對面是誰？', '是我，賣餅的。'],
  ['night', '還不睡？', '帳沒算完，睡不著。', 'shop'], ['night', '打更的怎麼還沒來？', '怕是又喝醉了。'],
  ['dawn', '這麼早下田？', '露水沒乾，草好拔。', 'farm'], ['dawn', '今天出攤嗎？', '出，趁早市。', 'shop'],
  ['spring', '你家的地翻了沒？', '翻了一半，牛累趴了。', 'farm'], ['spring', '出蟄的獸兇得很，還上山？', '不上，等過了這十天。', 'hunt'],
  ['spring', '化雪的路你走過沒？', '鞋都陷掉一隻。'],
  ['summer', '晚上夜市去不去？', '去，冰粉吃兩碗。'], ['summer', '魚會報名了沒？', '報了，五兩，就想坐個好位子。', 'fish'],
  ['summer', '蚊子咬死人了。', '燻點艾草，管用。'],
  ['autumn', '穀子收完了？', '收完了，就怕糧價落太狠。', 'farm'], ['autumn', '柴囤夠了沒？', '還差兩擔，價一天一個樣。'],
  ['autumn', '雁過去了沒？', '過了一大群，水邊全是羽毛。', 'hunt'],
  ['winter', '冰釣會你去不去？', '去，站火盆邊上看。'], ['winter', '狼下山了，羊圈誰守？', '村裡湊錢，找人守一夜。'],
  ['winter', '年關的帳還清了沒？', '還差一半，躲兩天再說。'],
  ['fest', '今天的席面你坐哪？', '坐最後一桌，菜最多。'], ['fest', '上香了沒？', '上了，求今年別再出事。'],
  ['fest', '{fest}你看了沒？', '看了，人擠得腳都沒地放。'],
  ['yuhui', '你看好誰拿頭名？', '江老七，年年都是他。'], ['yuhui', '江老七上魚了沒？', '還沒，他那竿半天不動。'],
  ['yuhui', '魚會比多還是比大？', '比最大的一尾，總斤兩另有賞。'], ['binghui', '冰洞鑿好了沒？', '鑿好了，先到先坐。'],
  ['festPre', '{fest}你備了什麼？', '兩炷香，一塊臘肉。'], ['festPre', '{fest}那天鋪子開不開？', '開半天，下午關門。', 'shop'],
  ['festPre', '線香又漲了。', '祭前兩天都這樣，忍著吧。'],
  ['festPost', '昨天喝了多少？', '不記得了，醒來在窯口邊。'], ['festPost', '{fest}剩的糖還有沒有？', '早讓孩子搶光了。'],
  ['festPost', '過完節，腰都直不起來。', '席上坐了一天，能直得起來嗎。'],
  ['tide', '藥水又漲了？', '漲一半，獸潮哪回不是這樣。'], ['tide', '南門外打倒幾頭了？', '三頭，再一頭就有賞。', 'sol'],
  ['tide', '窩裡是不是多了一隻？', '多了，去之前先數清楚。', 'hunt'],
  ['tidePre', '狗叫了一夜。', '我家的也是，怕是獸潮要來。'], ['tidePre', '柵欄補了沒？', '補了兩處，還差東邊。', 'sol'],
  ['tidePre', '山上的鳥怎麼都飛下來了？', '別問了，回家把門閂好。'],
  ['plague', '又抬出去一個？', '別說了，把門關上。'], ['plague', '清瘟散還有沒有？', '藥鋪排到街口了。'],
  ['ev_flood', '沙包扛了幾趟？', '三趟，鎮衙一趟記一趟。'], ['ev_flood', '堤守得住嗎？', '沙包夠就守得住。'],
  ['ev_drought', '今天打到水沒？', '兩桶，一戶就這麼多。'], ['ev_drought', '新井挖成了沒？', '挖了兩回，再一回就見水。'],
  ['ev_seal', '粥棚還有粥嗎？', '有，稀得照得見人影。'], ['ev_seal', '雪牆挖到哪了？', '再三趟就通。'],
  ['ev_king', '那腳印你看見了？', '看見了，比臉盆還大。'], ['ev_king', '合獸門的人找到巢了沒？', '還在追，往枯骨獸徑去了。'],
  ['mist', '西邊又紅了。', '關門，今晚誰也別出去。'], ['mist', '霧退了沒？', '退了，西邊冒了一地血苔。'],
  ['ev_feud', '岔口哪邊贏了？', '還在打，紅旗的狠，黃旗的有錢。'], ['ev_rotate', '新將軍什麼來頭？', '誰知道，看他頭一個月脾氣。'],
  ['hurt', '那人一身血……', '別看，八成是跟誰拼了命。'], ['hurt', '要不要叫郎中？', '人家自己有腿。'],
  ['sick', '他臉色好差。', '離遠點，別過了病氣。'], ['gear', '那人那身是新的吧？', '亮得晃眼，怕是剛買的。'],
  ['rank', '就是那個拿名次的？', '嗯，手真穩。'], ['wanted', '告示上的賞錢多少？', '夠你吃一年，別想了。']
);

/* ---------- 存檔 ---------- */
function lnS() {
  const x = S.ln || (S.ln = {}), d = day();
  if (x.d !== d) { x.d = d; x.said = {}; if (x.told) for (const k in x.told) if (d - x.told[k][1] > LN.KEEP) delete x.told[k]; }
  if (!x.said) x.said = {}; if (!x.told) x.told = {};
  return x;
}
const lnTold = (k) => (lnS().told[k] || [0])[0];

/* ---------- 現在是什麼情境（併進 chatter.js 的 chatCtx；全是讀現有狀態，只有換行頭記在 S.ln.eq） ---------- */
const LN_EVT_KEY = { tide: 'redtide', snow: 'seal' }, LN_EVT_UP = { redtide: 'mist', seal: 'bliz' };
// 各大事每一階段算「來之前／正在／剛過去」哪一段（evt.js 的 stages 順序）
const LN_EVT_PH = { plague: ['pre', 'on', 'on', 'on', 'post', 'post'], flood: ['pre', 'on', 'post'], drought: ['pre', 'on', 'on', 'post'], king: ['pre', 'on', 'on', 'on'],
  snow: ['on', 'on', 'post'], tide: ['pre', 'on', 'post'], feud: ['pre', 'on', 'post'], rotate: ['pre', 'on', 'post'] };
const LN_WXE = { omen: 'pre', strike: 'on', after: 'post' };
function lnRel(start, days) {   // 跟今天差幾天：'pre'（前三天）、'on'、'post'（隔天）或 ''
  const Y = SHL_DATA.TIME.YEAR_DAYS, d = (flDoy(S.t) - start + Y) % Y;
  return d < days ? 'on' : d === days ? 'post' : Y - d <= 3 ? 'pre' : '';
}
function lnFests() {
  const out = [], D = day(), add = (id, n, st) => { if (st && !out.some(o => o.id === id && o.st === st)) out.push({ id, n, st }); };
  if (typeof festsOf === 'function' && mapId() !== 'xikou') for (let k = -1; k <= 3; k++) for (const f of festsOf(S.t + k * 1440)) {
    const d0 = SHL_TIME.dayOf(f.s), d1 = SHL_TIME.dayOf(f.e - 1);
    add(f.F.id.startsWith('fest_12_') ? 'fest_12' : f.F.id, f.name, D >= d0 && D <= d1 ? 'on' : D < d0 && d0 - D <= 3 ? 'pre' : D === d1 + 1 ? 'post' : '');
  }
  if (typeof FLX !== 'undefined') for (const id in FLX) {
    const F = FLX[id]; if (F.map !== mapId()) continue; let st = lnRel(flStart(F), F.days);
    if (st === 'on' && S.yu && S.yu.off && S.yu.off[id + ':' + flYear(S.t)]) st = 'off';   // 魚會、冰釣會停辦（當天定下來的才算，不替它擲）
    add(id, F.n, st);
  }
  if (typeof M2 !== 'undefined') for (const k of M2_KEYS) {
    const F = M2[k]; if (F.map !== mapId()) continue; let st = lnRel(flStart(F), F.days);
    if (st === 'on' && S.m2 && S.m2.off && S.m2.off[k] === flYear(S.t)) st = 'off';
    add(k, F.n, st);
  }
  return out;
}
function lnRank() {   // 你剛在賽事拿了名次（前三名、六天內）：魚會冰釣會、射柳賽廚、鍛劍比武；挑還沒提夠的那一件
  const y = flYear(S.t), Y = SHL_DATA.TIME.YEAR_DAYS, near = (F) => (flDoy(S.t) - flStart(F) + Y) % Y <= 6, out = [];
  const h = S.yu && S.yu.hist && S.yu.hist[S.yu.hist.length - 1];
  if (h && h.y === y && h.rank <= 3) { const id = h.key.split(':')[0]; if (FLX[id] && near(FLX[id])) out.push({ k: 'rk:' + h.key, n: h.n, t: id }); }
  const m = S.m2 && S.m2.hist && S.m2.hist[S.m2.hist.length - 1];
  if (m && m[0] === y && m[2] <= 3 && M2[m[1]] && near(M2[m[1]])) out.push({ k: 'rk:' + m[1] + y, n: M2[m[1]].n, t: m[1] });
  const t = S.tourn && S.tourn.mh && S.tourn.mh[S.tourn.mh.length - 1];   // evt_fest.js tnAward：[哪天, 哪一級, forge／duel, 名次（比武記 1、2、4…）]
  if (t && day() - t[0] <= 6 && t[3] <= (t[2] === 'forge' ? 3 : 4)) out.push({ k: 'rk:' + t.join(':'), n: (t[1] === 'local' ? '' : TN_TIERS[t[1]].name) + (t[2] === 'forge' ? '鍛劍大會' : '比武大會'), t: t[2] });
  return out.find(r => lnTold(r.k) < LN.TOLD) || null;
}
function lnGear() {   // 你剛換了一身行頭（頭、身、主手換了，一天內）；舊存檔第一次讀不算換
  const x = lnS(), s = [P.eq.head, P.eq.chest, P.eq.main].join('|');
  if (!x.eq) x.eq = { s, d: -99 }; else if (x.eq.s !== s) x.eq = { s, d: day() };
  return day() - x.eq.d <= 1 ? 'gear:' + x.eq.d : '';
}
const LN_SKIP_WHY = /綁|勒贖|販人|牙行|救人/;   // 人口買賣那條線的事，不讓鎮民順口提
function lnDeed() {   // 鎮上記得你做過的事（season3.js 的名聲、案子；這個鎮、十天內）
  const x = S.se && S.se.s3, tw = fvTown(), d = day(); if (!x) return {};
  const f = (x.fame || []).filter(f => f.town === tw && d - f.d <= 10 && !LN_SKIP_WHY.test(f.why)).pop();
  const c = (x.cases || []).filter(c => c.town === tw && c.seen && d - c.d <= 7).pop();
  return { fame: f && { k: 'fm:' + f.d + f.why, why: f.why, good: f.n > 0 }, theft: c && { k: 'cs:' + c.d + c.who, who: c.who } };
}
function lnRainedWithin(mins) { for (let m = 60; m <= mins && m <= S.t; m += 60) if (SHL_DATA.WX.RAIN_KINDS.includes(SHL_TIME.weatherHere(S.t - m))) return true; return false; }
function lnCtx() {
  const c = {}, T = SHL_TIME, t = S.t, h = hour(), out = outdoors();
  c.ssn = T.seasonOf(t); c.sd = T.dayOfSeason(t); c.hr = h; c[LN_SSN[c.ssn]] = 1;
  if (h >= 11 && h < 13) c.noon = 1; if (h < 4) c.late = 1;
  // 天氣：現在、大風、天象（wx.js）、前後
  const e = typeof wxEv === 'function' ? wxEv() : null, wx = out ? T.weatherHere(t) : 'clear', wl = out && typeof wxWind === 'function' ? wxWind().level : 0;
  c.wx = wx; if (wl >= 2) c.wind = wl; if (e) c.wxe = e.kind + '.' + e.phase; if (e && e.kind === 'cold' && e.phase === 'strike') c.coldwave = 1;
  if (out && !SHL_DATA.WX.RAIN_KINDS.includes(wx)) {
    if (lnRainedWithin(180)) c.wxAfter = 'rainStop';
    else if ((wx === 'clear' || wx === 'overcast') && ['snow', 'blizzard'].includes(T.weatherHere(t - 1440))) c.wxAfter = 'snowClear';
    else if (c.ssn !== 3 && S.t >= 8 * 1440 && ![1, 2, 3, 4, 5, 6, 7].some(k => SHL_DATA.WX.RAIN_KINDS.includes(T.weatherHere(t - k * 1440 + 360)) || SHL_DATA.WX.RAIN_KINDS.includes(T.weatherHere(t - k * 1440 + 1080)))) c.wxAfter = 'dry';
  }
  // 大事：這個鎮的（進行中或五天內落幕）、獸潮的前後
  const tw = fvTown(), ev = typeof evtNow === 'function' ? evtNow() : null;
  if (ev && EVT_DEFS[ev.key] && EVT_DEFS[ev.key].towns(ev).includes(tw) && LN_EVT_PH[ev.key]) c.evt = [ev.key, LN_EVT_PH[ev.key][ev.st] || 'on'];
  else { const H = S.evt && S.evt.hist && S.evt.hist[0]; if (H && H.town === tw && day() - H.d1 <= LN.POST && LN_EVT_PH[H.key]) c.evt = [H.key, 'post']; }
  if (c.evt) c['ev_' + c.evt[0]] = 1;
  const w = S.tide;
  if (w && !tideOn()) { if (!w.end && w.next - day() >= 1 && w.next - day() <= 2) c.tidePre = 1; else if (w.start && day() - (w.start + SHL_DATA.TIDE.days - 1) >= 1 && day() - (w.start + SHL_DATA.TIDE.days - 1) <= 4) c.tidePost = 1; }
  // 這一區的事（revt.js）：兩天內要來、正在、過去三天內
  if (typeof revtAt === 'function') { const rg = lnRg(), D = day(), at = (k) => revtAt(rg, D + k), on = at(0), pre = !on && (at(1) || at(2)), post = !on && !pre && (at(-1) || at(-2) || at(-3));
    if (on || pre || post) c.rv = [(on || pre || post).id, on ? 'on' : pre ? 'pre' : 'post']; }
  // 節慶與賽事
  c.fz = lnFests(); const fp = c.fz.find(f => f.st === 'pre'), fq = c.fz.find(f => f.st === 'post');
  if (fp) c.festPre = fp.n; if (fq) c.festPost = fq.n;
  // 你（全鎮一樣的；久別重逢、握兵器看人看地方，在 lnLayers）
  if (P.hp < maxHp() * LN.HURT) c.hurt = 1; if (typeof sickList === 'function' && sickList().length) c.sick = 1;
  const g = lnGear(); if (g) c.gear = g; const r = lnRank(); if (r) c.rank = r;
  return c;
}

/* ---------- 一層一層排出來：[{ cat, slots: [{ ch 鍵鏈, f 要填的字, k 對你那件事的鍵 }] }]，越前面越優先 ---------- */
const lnSlot = (ch, f, k, m) => ({ ch, f: f || {}, k, m: m || 1 });   // m：這一格的權重倍數
function lnEvtSlot(k, ph) { const up = LN_EVT_UP[k]; return lnSlot([`${k}.${ph}`, k].concat(up ? [`${up}.${ph}`, up] : [], [`evt.${ph}`, 'evt'])); }
function lnLayers(e, c) {
  const d = DEF[e.def], you = [], evt = [], fest = [], wx = [], ssn = [], time = [];
  // 1 對你
  if (P.stance && inTown(P.x, P.y)) you.push(lnSlot(['you.armed']));
  if (typeof sackBack === 'function' && sackBack()) you.push(lnSlot(['you.sack']));
  if (c.hurt) you.push(lnSlot(['you.hurt'])); if (c.sick) you.push(lnSlot(['you.sick']));
  if (c.gear && lnTold(c.gear) < LN.TOLD) you.push(lnSlot(['you.gear'], null, c.gear));
  if (c.rank && lnTold(c.rank.k) < LN.TOLD) you.push(lnSlot(['you.rank.' + c.rank.t, 'you.rank'], { meet: c.rank.n }, c.rank.k));
  if (c.ssn !== undefined) {   // 測試手寫的情境沒有這些
    const D = lnDeed();
    if (D.fame && lnTold(D.fame.k) < LN.TOLD) you.push(lnSlot([D.fame.good ? 'you.help' : 'you.harm'], { why: D.fame.why }, D.fame.k));
    if (D.theft && lnTold(D.theft.k) < LN.TOLD) you.push(lnSlot(['you.thief'], { who: D.theft.who }, D.theft.k));
    const td = e._lnTalkDay !== undefined ? e._lnTalkDay : e.talkDay, bk = 'bk:' + e.def + ':' + td;
    if (td && day() - td >= LN.BACK && (e.aff || 0) >= 10 && lnTold(bk) < 1) you.push(lnSlot(['you.back'], null, bk));
  }
  // 2 大事
  if (c.evt) evt.push(lnEvtSlot(LN_EVT_KEY[c.evt[0]] || c.evt[0], c.evt[1]));
  if (c.tide) evt.push(lnEvtSlot('beast', 'on')); else if (c.tidePre) evt.push(lnEvtSlot('beast', 'pre')); else if (c.tidePost) evt.push(lnEvtSlot('beast', 'post'));
  if (c.mist && !(c.evt && c.evt[0] === 'tide')) evt.push(lnEvtSlot('mist', LN_WXE[c.mist] || 'on'));
  if (c.plague && !(c.evt && c.evt[0] === 'plague')) evt.push(lnEvtSlot('plague', 'on'));
  if (c.wxe) { const [k, ph] = c.wxe.split('.'); if (k === 'blizzard') evt.push(lnEvtSlot('bliz', LN_WXE[ph])); if (k === 'typhoon') evt.push(ph === 'after' ? lnSlot(['typhoon.post', 'wx.typhoonPost']) : lnEvtSlot('typhoon', LN_WXE[ph])); }
  for (const id of c.stir || []) evt.push(lnSlot(['stir.' + id]));
  if (c.rv) evt.push(Object.assign(lnSlot([`revt.${c.rv[0]}.${c.rv[1]}`, 'revt.' + c.rv[1]]), { own: 1 }));
  // 3 節慶與賽事
  const fzOn = c.fz && c.fz.some(f => f.st === 'on' || f.st === 'off');   // 當天有節，就不提別的節的前後
  if (c.fz) for (const f of c.fz) if (!fzOn || f.st === 'on' || f.st === 'off') fest.push(lnSlot([`fest.${f.id}.${f.st}`, `fest.${f.st}`], { fest: f.n, fid: f.id, name: f.n }));
  else if (c.fest) fest.push(lnSlot([`fest.${c.fest.F.id}.on`, 'fest.on'], { fest: c.fest.name, fid: c.fest.F.id, name: c.fest.name }));
  // 4 天氣
  if (c.rain) wx.push(lnSlot(c.wx === 'downpour' ? ['wx.downpour', 'wx.rain'] : ['wx.rain']));
  if (c.snow) wx.push(lnSlot(c.wx === 'blizzard' ? ['wx.blizzard', 'wx.snow'] : ['wx.snow']));
  if (c.fog) wx.push(lnSlot(c.wx === 'heavyfog' ? ['wx.heavyfog', 'wx.fog'] : ['wx.fog']));
  if (c.wind) wx.push(lnSlot(c.wind >= 3 ? ['wx.gale', 'wx.wind'] : ['wx.wind']));
  if (c.coldwave) wx.push(lnSlot(['wx.coldwave', 'wx.cold'])); else if (c.cold && c.ssn === undefined) wx.push(lnSlot(['wx.cold']));   // 冬天平常的冷歸季節那層
  if (c.wxe === 'drought.strike') wx.push(lnSlot(['wx.drought', 'wx.hot'])); else if (c.hot) wx.push(lnSlot(['wx.hot']));
  if (c.wxe === 'thunder.strike') wx.push(lnSlot(['wx.thunder']));
  if (c.wxAfter) wx.push(lnSlot(['wx.' + c.wxAfter]));
  // 5 季節與農時
  if (c.ssn !== undefined) {
    const s = LN_SSN[c.ssn], sd = c.sd, tags = [];
    if (mapId() !== 'xikou') {
      if (c.ssn === 0) { if (sd <= S3.MUD.days) tags.push('mud'); if (sd <= SE.ZHE.days) tags.push('zhe'); }
      if (c.ssn === 1 && c.hr >= SE.NM.from && c.hr < SE.NM.to) tags.push('night');
      if (c.ssn === 2) { if (sd <= SE.HV.days) tags.push('harvest'); if (sd >= S3.BIRD.from && sd <= S3.BIRD.to) tags.push('birds'); if (sd >= S3.HOARD.from) tags.push('hoard'); if (sd >= SHL_DATA.SEASON.STOCK[0].from[1]) tags.push('cotton'); }
      if (c.ssn === 3) { if (sd >= SE.ICE.from && sd <= SE.ICE.to) tags.push('ice'); if (sd >= S3.WOLF.from) tags.push('wolf'); if (sd >= 26) tags.push('nian'); }
    }
    for (const g of tags) ssn.push(lnSlot([`${s}.${g}`]));
    ssn.push(lnSlot([`${s}.${sd <= 10 ? 'early' : sd <= 20 ? 'mid' : 'late'}`, s], { ssn: LN_SSN_N[c.ssn] }));
  }
  // 6 時辰
  if (c.dawn) time.push(lnSlot(d.shop ? ['open', 'dawn'] : ['dawn']));
  if (c.noon) time.push(lnSlot(['noon']));
  if (c.dusk) time.push(lnSlot(d.shop ? ['close', 'dusk'] : ['dusk']));
  if (c.night) time.push(lnSlot(c.late ? ['late', 'night'] : ['night']));
  const hs = typeof heartSt === 'function' ? heartSt(e.def) : ''; if (hs === 'wait' || hs === 'done') time.push(Object.assign(lnSlot(['heart.' + hs], null, null, 2), { own: 1 }));   // 心事（heart.js）：放著、了結之後多出來的話
  const far = typeof regionOf === 'function' && (lnRg() !== FAR.HUB || !!(typeof sflHere === 'function' && sflHere()));   // 據點是室內，也不講西山的季節   // 別的大區（終年雪、終年紅葉…）不講西山這套季節話（化雪泥路、乘黃車誤點），各區自己的話在各自的檔
  return [['you', you], ['evt', evt], ['fest', fest], ['wx', MAPS[mapId()] && MAPS[mapId()].noWxTalk ? wx.map(x => Object.assign(x, { own: 1 })) : wx], ['ssn', far ? ssn.slice(-1).map(x => Object.assign(x, { own: 1 })) : ssn], ['time', time]].map(([cat, slots]) => ({ cat, slots }));
}

/* ---------- 句子從哪裡來 ---------- */
// 舊有的句庫（照原樣接進來，不套性子）
function lnOld(key, f) {
  const T = typeof STR !== 'undefined' ? STR.talk : {}, ms = { 'mist.pre': 'omen', 'mist.on': 'strike', 'mist.post': 'after' };
  switch (key) {
    case 'wx.rain': case 'wx.snow': case 'wx.fog': case 'wx.cold': case 'wx.hot': return CHAT[key.slice(3)];
    case 'dawn': case 'open': case 'dusk': case 'close': case 'night': return CHAT[key];
    case 'plague.on': return CHAT.plague;
    case 'beast.on': return T.tide; case 'beast.pre': return T.tideEve;
    case 'you.armed': return CHAT.armed; case 'you.sack': return CHAT.sack;
    case 'fest.on': return [].concat(T[f.fid] || (/^fest_12/.test(f.fid) ? T.fest_12 : []), typeof FL_STR !== 'undefined' && FL_STR.talk[f.fid] || [], typeof M2_STR !== 'undefined' && M2_STR.talk[f.fid] || []);
    case 'fest.pre': return [].concat(f.fid in (typeof M2 !== 'undefined' ? M2 : {}) ? M2_STR.talk[f.fid] : T.eve || [], T['eve_' + f.fid] || []);
  }
  if (ms[key] && typeof MIST_TALK !== 'undefined') return MIST_TALK[ms[key]];
  if (key.startsWith('stir.')) return CHAT.stir[key.slice(5)];
  return null;
}
// {name}：節的那一格是節名（舊的 STR.talk 這樣用），其餘是你的名字
const lnFill = (s, f) => String(s).replace(/\{(\w+)\}/g, (m, k) => (f[k] !== undefined ? f[k] : k === 'name' ? P.name : m));
/* 各大區、各張圖自己的話（第 36 批）：LN_REG.<大區 id 或圖 id> = lnBook({ 情境: 'a|b' })，那一區（那張圖）的住戶都可能說，份量 2。
   外區的季節話只看這裡和 LN_NP（西山那套化雪泥路、秋收不適用）；各區的事（revt.js）的鍵是 revt.<id>.pre／on／post，沒寫的退到 revt.pre／on／post。 */
const LN_REG = {};
// 說話算哪個大區：圖自己的大區；各家據點（室內、沒有大區）跟門外那張圖
const lnRg = () => { const sf = typeof sflHere === 'function' && sflHere(); return regionOf(sf && SFL[sf].out ? SFL[sf].out[0] : mapId()); };
const lnReg = (ch) => lnFirst(LN_REG[mapId()], ch) || lnFirst(LN_REG[lnRg()], ch);
const lnFirst = (book, ch) => { if (!book) return null; for (const k of ch) if (book[k]) return book[k]; return null; };
const lnKid = (e) => isKid(e) || !!(DEF[e.def].look && DEF[e.def].look.kid);
// 臨時的人（事件、節、賽事、上門、行醫的病人…）有自己的固定話，不套情境話；有招牌話的照樣說
const LN_TEMP = /^(fl_|sn_|td_|dr_|fe_|ro_|s3_|se_|yi_|wk_pt_|stir_|yu_|m2_|tn_|eb_|sk_|bz_|cult_|fj_|ka_|jy_|rd_|yh_|ty_|je_|wj_|bk_|ud_|fr_|qq_|hs_|cas_|dv_|gs_|dy_raid|px_cart|ks_nan|gv_kin|sk_)/;
// 不會說話的（啞巴、屍傀、獸）：有 mute，或平常話全是括號裡的動作。只做自己的動作，不借行當話、通用話，不跟人一搭一唱（指名的對子除外）
const lnMute = (e) => { const d = DEF[e.def], L = d && d.lines; return !!d && (!!d.mute || (Array.isArray(L) && L.length > 0 && L.every(s => /^（/.test(s)))); };
const lnResident = (e) => e.k === 'npc' && !!DEF[e.def] && (!!LN_NP[e.def] || !LN_TEMP.test(e.def)) && !lnMute(e);

// 這個人此刻的情境話：[{ s 說出口的, raw 原句, w 權重, k 對你那件事, ctx 1 }]（同一句重複出現＝權重）
function lnLines(e, c) {
  const d = DEF[e.def]; if (!d || lnMute(e)) return [];
  const kid = lnKid(e);
  if (!kid && P.wanted && !d.guard && !d.fence) return CHAT.wanted.map(s => ({ s, raw: s, w: 1, ctx: 1 }));
  if (!kid && P.karma <= -30 && !d.fence) return CHAT.bad.map(s => ({ s, raw: s, w: 1, ctx: 1 }));
  if (kid && (P.wanted || P.karma <= -30)) return [];
  const res = lnResident(e), tr = lnTrade(d), tp = temperKey(d), np = LN_NP[e.def], S0 = lnS(), last = LN_LAST.get(e);
  const lay = lnLayers(e, c), out = [], picked = [];
  for (const L of lay) {
    const got = [];
    for (const sl of L.slots) {
      const put = (arr, w, tone) => { if (arr) for (const raw of arr) { const f = lnFill(raw, sl.f), s = tone ? lnTone(tp, f, e.def) : f; got.push({ s: s.length > LN.MAX && f.length <= LN.MAX ? f : s, raw, w: w * sl.m, k: sl.k, ctx: 1 }); } };
      if (kid) { put(lnFirst(LN_KID, sl.ch), 2); continue; }
      if (res) { put(lnFirst(np, sl.ch), 3); put(lnReg(sl.ch), 2); }
      if (sl.own) continue;   // 外區的季節、各區的事：只說自己和當地的，不借西山的行當話、通用話
      if (res) put(lnFirst(LN_JOB[tr], sl.ch), 2, !np);
      put(lnFirst(LN_GEN, sl.ch), 1, res && !np);
      for (const k of sl.ch) put(lnOld(k, sl.f), 1);
      if (res && LN_TEMPER[tp] && L.cat !== 'you' && L.cat !== 'time' && !np) put(LN_TEMPER[tp].lines[L.cat === 'fest' ? 'fest' : L.cat], 1);
    }
    const ok = got.filter(x => !x.s.includes('{') && x.raw !== last && (S0.said[x.raw] || 0) < LN.SAID);
    if (!ok.length) continue;
    picked.push(ok); if (picked.length >= 3) break;   // 為主的一層，再帶後面兩層（過節前三天也還聽得到秋收、天氣）
  }
  // 為主的那層至少佔三分之二
  const sum = (A) => A.reduce((s, x) => s + x.w, 0), rest = picked.slice(1).reduce((s, A) => s + sum(A), 0), m = picked.length ? Math.max(1, Math.ceil(2 * rest / sum(picked[0]))) : 1;
  picked.forEach((A, i) => { for (const x of A) out.push(Object.assign(x, { w: x.w * (i ? 1 : m) })); });
  // 熟人照樣打招呼（舊的 warm／nod）
  const a = e.aff || 0;
  if (!kid && a >= 30) for (const s of CHAT.warm) { const f = lnFill(s, {}); out.push({ s: f, raw: s, w: 1, ctx: 1 }); }
  else if (!kid && a >= 15) for (const s of CHAT.nod) out.push({ s, raw: s, w: 1, ctx: 1 });
  return out;
}
const lnExpand = (L) => L.flatMap(x => Array(x.w).fill(x));
function lnPickW(L, r) { const A = lnExpand(L); return A[Math.floor(r() * A.length)]; }
// 平常話：這個人原本的固定句（不連說同一句）
function lnIdle(e) {
  const d = DEF[e.def], L = (e.aff >= 30 && d.warm ? d.warm : []).concat(d.lines || []), last = LN_LAST.get(e);
  const f = L.filter(s => s !== last); return f.length ? f : L;
}
const LN_LAST = new WeakMap();   // 這個人上一句說了什麼（不存檔）
function lnSaid(e, x) {
  if (!x) return; LN_LAST.set(e, x.raw);
  if (!x.ctx) return; const S0 = lnS(); S0.said[x.raw] = (S0.said[x.raw] || 0) + 1;
  if (x.k) { const t = S0.told[x.k] || (S0.told[x.k] = [0, day()]); t[0]++; t[1] = day(); }
}

/* ---------- 這次說情境話還是平常話 ---------- */
// h：最近兩次各是哪一類。同一類不連三次；其餘照 LN.CTX 抽——連兩次就換，(1+p)/3 ≈ 六成是情境話
function lnWant(h, nc, ni, r) {
  if (!nc || !ni) return nc ? 'ctx' : ni ? 'idle' : '';
  if (h[0] && h[0] === h[1] && (h[0] === 'ctx' || h[0] === 'idle')) return h[0] === 'ctx' ? 'idle' : 'ctx';
  return r() < LN.CTX ? 'ctx' : 'idle';
}

/* ---------- 撞人交談：這次該說的那一類換進 DEF.lines／warm，讓 game.js 原本那一次 pick 去挑 ---------- */
// 名人還有見聞沒講過時先講自己的（jianwen.js：講到那句才記進見聞錄）；但不連著講，講過一句見聞，下一次換別的
const lnLoreS = (s) => typeof JW_TALK !== 'undefined' && JW_TALK.some(([line, c]) => s.includes(line) && !(S.codex || []).includes(c));
const lnLore = (d) => (d.lines || []).some(lnLoreS);
const LN_TK = new WeakMap();   // 這個人最近兩次交談各是哪一類：lore 見聞、fest 節慶霧話這類搶話、ctx 情境話、idle 平常話（不存檔）
{ const T0 = talkLine; talkLine = function (e) {
  const d = e && e.k === 'npc' && DEF[e.def];
  if (window.LN_OFF || !d || !(lnResident(e) || lnKid(e)) || wgfHush() || P.karma <= -30) return T0(e);
  const H = LN_TK.get(e) || [], L0 = d.lines, W0 = d.warm, F = d.yu === 'foe' && YU_FOES[d.yuI], F0 = F && F.lines, n0 = (S.codex || []).length;
  e._lnTalkDay = e.talkDay;   // game.js 會把 talkDay 改成今天；久別重逢要看改之前的
  const ctx = lnLines(e, chatCtx()); delete e._lnTalkDay;
  const idle = lnIdle(e).filter(s => (L0 || []).includes(s) && !(H[0] === 'lore' && lnLoreS(s)));
  const lore = lnLore(d) && H[0] !== 'lore', want = lnWant(H, ctx.length, idle.length, chR), cs = lnExpand(ctx).map(x => x.s), by = new Map(ctx.map(x => [x.s, x]));
  if (!lore && want) {
    d.lines = want === 'ctx' ? cs : idle; if (W0) d.warm = want === 'ctx' ? cs : W0.filter(s => s !== LN_LAST.get(e));
    if (F) F.lines = d.lines;   // 魚會的對手開賽後照 YU_FOES 的話挑（fishmeet.js yuTalk），一併換
  }
  let s; try { s = T0(e); } finally { d.lines = L0; d.warm = W0; if (F) F.lines = F0; }
  if (typeof s !== 'string') return s;
  let cat = (S.codex || []).length > n0 ? 'lore' : by.has(s) ? 'ctx' : (L0 || []).concat(W0 || []).includes(s) ? 'idle' : 'fest';
  // 節慶、霧話、傳聞這類搶話不連著說，情境話、平常話不連三次：換成這次該說的那一類（見聞、魚會對手報斤兩不換）
  if (want && !d.yu && ((cat === 'fest' && H[0] === 'fest') || (cat !== 'lore' && cat === H[0] && cat === H[1]))) { cat = want; s = want === 'ctx' ? lnPickW(ctx, chR).s : chPick(idle); }
  LN_TK.set(e, [cat, H[0]]);
  lnSaid(e, by.get(s) || { raw: s });
  return s;
}; }
