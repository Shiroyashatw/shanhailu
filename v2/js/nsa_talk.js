/* 南山北半（青丘、炎州、甘淵）的人怎麼說話：要角的招牌話（LN_NP）、各圖的話（LN_REG）、一搭一唱（CHAT_DUO）。
 * 人物的固定句、熟了以後的話（lines／warm）寫在各自的 map_*.js；這裡只寫跟情境走的。
 * 炎州的「霧」終年是落灰：天氣那層只說自己寫的（wx.heavyfog 灰雨、wx.hot、wx.wind），不借通用的霧話。
 */

/* ---------- 每個人：在乎什麼／怎麼說話／怎麼看外人／跟誰有關係 ----------
 * 青丘
 * qq2_inn 蘇晚棠：在乎每個住過的客人，替人收著東西不丟；說話軟，尾巴帶「呢」；對外人不問來歷，熟了把灶讓給你；蘭姥嫌她心軟，月明的燈她出錢點到天亮。
 * qq2_scholar 溫硯秋：在乎書上有沒有寫；開口「書上說」；外人是他的新材料，熟了把你寫進書頁邊；跟桂守成喝酒，纏著江浦帶他看赤鱬。
 * qq2_winer 桂守成：在乎酒，假裝天黑就睡（夜裡是青布攤的狐面人）；「先喝一杯」；外人得先喝過三杯；笑硯秋兩杯半就倒。
 * qq2_lamp 程月明：在乎鎮上每一盞燈都亮，自己怕黑；數燈；外人走夜路他替你多點一盞；晚棠是他唯一的大主顧，空場那盞燈是他娘的。
 * qq2_jader 連水生：在乎玉、在乎贏杜蘅；「我跟你講」，話多；外人都是聽眾；跟杜蘅一個壓價一個罵，夜裡是燈下攤的狐面人。
 * qq2_pawner 杜蘅：在乎每件東西是誰拿來的；冷、短、報價；外人先七折，熟了才說實話；看不起水生的玉太薄。
 * qq2_oldw 蘭姥：在乎老規矩（供果、別回頭）；話短像告誡；外人要守規矩才護著；晚棠是她看著長大的。
 * qq2_fisher 江浦：在乎水色和魚；幾個字一句；外人別擋網，熟了把竿子給你；煩硯秋天天問赤鱬。
 * qq2_farmer 李棗生／qq2_fwife 杏娘：夫妻，丈夫跟白猿結仇，媳婦偷偷分果子給牠們。
 * 炎州
 * yzu_inn 石嫂：在乎有人成家；發誓「騙你我讓火不認」；外人一律問成家沒；替涂一滴說媒說了八回。
 * yzu_waterman 涂一滴：在乎每一滴水；數得準、不還價，心軟只露一口；外人先算錢，熟了多灌一口、九折；青丘那口井是他的念想。
 * yzu_jiaomei 焦眉：在乎火候和手藝被認；嗆、自誇；外人不懂火；等甘淵韓三年一句話；嫌程烈給的價。
 * yzu_minehead 銅墩：在乎礦上弟兄的命；粗、直；外人下過礦道口才算弟兄；替石頭操心。
 * yzu_cap 程烈：在乎關和手下二十七人，被調令卡在這裡；軍人口氣、偶爾洩氣；外人要守規矩，守過關算半個營裡的人；跟焦眉為鏃價吵。
 * yzu_elder 灰老九：在乎村子剩下的九戶；慢、短、認命；外人清過井才留飯；紅葉嬸是他兒媳。
 * yzu_dazhu 赤嬰：在乎火、記恨射日的那家；輕、傲，說火像說親人；外人手是涼的，她好奇；燭陽守規矩守得比她熟。
 * yzu_sihuo 燭陽：在乎火不滅、規矩不亂；對稱的念詞；外人護過火才記得；替大祝看著殿。
 * 一般：炭姑（烙灰餅，兩邊的人都在她這兒吃飯）、石頭（年輕礦工，小時候在射日宗拉過弓）、燼生（守火台，門祝石默的哥哥）、紅葉嬸、玄燼（卜祝，看不起銅叟）、銅叟（守窟，愛錢）、石默（門祝，一兩個字）。
 * 甘淵
 * gy2_master 羿清和：在乎宗門守住、遠兒的心；句句「聽到」開頭；外人聽腳步認；晏婆看著他長大。
 * gy2_gate 風眼：在乎誰真會射箭；看肩膀、看繭；外人一眼分出看熱鬧的；替宗主盯著羿遠。
 * gy2_coach 羿弦：在乎箭中不中；「再一箭」，不誇人；外人先射十箭再說話；催韓三年的弓。
 * gy2_bowyer 韓三年：在乎慢工；不急、三年；外人不催他就喜歡；欠焦眉一句話。
 * gy2_disc 羿遠：在乎山下的世界；嘆氣、問東問西；外人是他問山下事的人；怕師父聽見。
 * gy2_keeper 晏婆：在乎每張弓的主人；記得每個人；外人要是自己人才進閣；惦著跑去炎州挖礦的石頭。
 * gy2_bowman 石滿月：在乎生意和面子；吹；外人都是客；跟柳直誰第二吵不完。
 * gy2_inn 曦娘：在乎客人看到日出；說不算錢又記著；外人當自家客；晷翁一碗茶坐一晚。
 * 一般：柳直（箭匠）、魯嬸（熬膠，鵝兒的娘）、晷翁（講羲和每回不一樣）、浴陽（守祠，掃地）、火九（炎祝部商人，嘴碎）。
 */

Object.assign(LN_NP, lnBook({
  /* ===== 青丘 ===== */
  qq2_inn: { 'revt.nsa_fox.on': '狐火那幾夜，客人一律別出門呢。|門我不鎖，回不來的人總得進得來。', 'revt.nsa_volc.on': '炎州在響？石嫂那邊的客人怕要往我這兒來了。',
    'revt.nsa_ecl.on': '聽說甘淵白天裡天黑了。月明又要多點燈了。', 'fest.nsa_huj.on': '狐嫁女的晚上，我在門外替新娘留一碗桂酒。',
    'wx.rain': '下雨天，燈籠紙軟，月明又得補一夜。', 'wx.fog': '霧天迷路的客人，總會走到我這兒來的呢。', night: '夜深了，灶上還溫著桂酒，自己舀。',
    'you.hurt': '傷成這樣還在外頭晃？上樓躺著，錢回頭算。', 'you.back': '你那間房，我一直空著呢。', summer: '夏夜空場人多，我這兒倒清閒了。',
    'heart.wait': '那包袱的事，你替我問過蘭姥了沒有？', 'heart.done': '玉放回去了。心裡空了一塊，也輕了。|二樓那間，今天起能租出去了呢。' },
  qq2_scholar: { 'revt.nsa_fox.on': '狐火引路，書上說是狐在嫁女。不對，那是另一回。', 'revt.nsa_volc.on': '經上說祝融山其下多火。我沒去過，不記。',
    'revt.nsa_ecl.on': '天狗食日，書上有的！甘淵正在吃，我想去看。', 'fest.nsa_huj.on': '狐嫁女！書上的，今晚是書上的！我的筆呢？',
    'wx.rain': '雨天書頁會捲，我把書全塞進被子裡了。', 'wx.hot': '熱得墨都乾在硯裡了。', night: '夜裡我不出門。不是怕，書上說不宜。',
    'you.gear': '你這身行頭書上沒寫過。我畫下來，別動。', 'you.help': '{why}？我記下了，寫在書頁邊上。', spring: '春天的青丘，經上只四個字：其陽多玉。',
    'heart.wait': '赤鱬呢？我只要看一眼，看完放回去也行。', 'heart.done': '人面，音如鴛鴦。書上是對的，我哭了。|赤鱬我畫了三張，這張最像，送你。' },
  qq2_winer: { 'revt.nsa_fox.on': '狐火引路？我天黑就睡，睡著了就不怕。', 'revt.nsa_volc.on': '炎州在響，酒罈運不過去了。他們本來也喝不起。',
    'revt.nsa_ecl.on': '天黑了？那我睡了。什麼，是白天？', 'fest.nsa_huj.on': '狐嫁女的喜酒用的是我的桂酒。誰買的，別問。',
    'wx.rain': '雨天喝酒最好。喝到雨停，再喝一杯。', 'wx.cold': '冷？喝一杯。還冷？再一杯。', dusk: '天要黑了，我收鋪子了。明天請早。',
    'you.hurt': '傷了？桂酒擦一擦，再喝一口，兩頭都好。', 'you.gear': '這身衣裳，配我地窖那罈十年的。', autumn: '九月打桂花，整條街都是甜的。' },
  qq2_lamp: { 'revt.nsa_fox.on': '狐火是粉紅的，我的燈是黃的。別跟錯了。', 'revt.nsa_volc.on': '炎州的灰會飄過來嗎？燈紙最怕灰。',
    'revt.nsa_ecl.on': '白天黑了？那得點燈啊！誰去點？', 'fest.nsa_huj.on': '狐嫁女那條路上的燈，不是我糊的。我不去看。',
    'wx.wind': '起風了，三盞燈要滅，我得去守著。', 'wx.rain': '雨夜的燈最難點，紙一濕就塌。', dusk: '天黑前一百零三盞，一盞都不能少。',
    night: '燈都點上了。你看，亮的地方就不用怕。', 'you.back': '你回來了。你走的那條路，我多點了一盞。', 'you.hurt': '你流血了？到亮處來，我看看。',
    'heart.wait': '空場角上那盞燈，你夜裡去看了沒？要站近了看。', 'heart.done': '那盞燈是我娘糊的。我認得那個結。|我現在敢在空場站一會兒了。一會兒。' },
  qq2_jader: { 'revt.nsa_fox.on': '我跟你講，狐火那幾夜，河灘的青石會發光。', 'revt.nsa_volc.on': '我跟你講，赤銅要漲，杜蘅一定囤了。',
    'revt.nsa_ecl.on': '天狗吃太陽？我跟你講，吃了也會吐出來。', 'fest.nsa_huj.on': '狐嫁女新娘戴的玉，我跟你講，是我磨的。',
    'wx.rain': '下雨好，河灘的石頭洗乾淨，綠的一眼就看見。', 'wx.hot': '熱天手心出汗，玉會滑。我不停，我說話。', noon: '晌午了，我磨了一上午，嘴也說了一上午。',
    'you.gear': '我跟你講，你腰上該掛塊玉，我替你磨。', 'you.thief': '{who}丟了東西？我跟你講，去杜蘅那兒看看。', summer: '夏天英水淺，河灘的青石都露出來了。' },
  qq2_pawner: { 'revt.nsa_fox.on': '狐火那幾夜，來當東西的人眼神都不對。', 'revt.nsa_volc.on': '炎州在響。赤銅收七折，不，六折。',
    'revt.nsa_ecl.on': '甘淵天黑那天，有人當了一把弓。我記著。', 'fest.nsa_huj.on': '狐嫁女隔天，總有人拿紅葉來當。照收，一文。',
    'wx.rain': '雨天沒人來當，我把帳再對一遍。', 'wx.fog': '霧天來當東西的看不清臉。我記聲音。', open: '開門了。當什麼，先擱櫃上。',
    'you.gear': '這件衣裳哪天要當，先來我這兒。', 'you.harm': '{why}的事我聽說了。你當的東西，我得多看兩眼。', winter: '冬天來當棉襖的，春天都會回來贖。大多會。' },
  qq2_oldw: { 'revt.nsa_fox.on': '林口掛桂枝。狐怕那個味，也是給牠們留面子。', 'revt.nsa_volc.on': '南邊的山在生氣。氣總有消的時候。',
    'revt.nsa_ecl.on': '日頭被咬了，別指著天說話。', 'fest.nsa_huj.on': '狐嫁女，別擋路，別出聲，別問新娘是誰。',
    'wx.fog': '霧天，石頭前那位最愛出來走走。', 'wx.wind': '風往林子裡吹，就別往林子裡去。', night: '入夜了。回頭的路，別看第二眼。',
    'you.back': '回來了就好。是林子放你回來的。', 'you.armed': '刀收起來。石頭前不拿刀。', autumn: '紅葉落第一片，就該換供果了。' },
  qq2_fisher: { 'revt.nsa_fox.on': '狐火照到水上，魚不咬。歇三夜。', 'revt.nsa_volc.on': '南邊在響，水底的魚往北游了。',
    'revt.nsa_ecl.on': '聽說甘淵天黑那時，這邊赤鱬全叫了。我沒應。', 'fest.nsa_huj.on': '狐嫁女那晚，英水上漂著燈。不是我放的。',
    'wx.rain': '雨後水渾，鯥上來了。', 'wx.thunder': '打雷收竿。竿子招雷。', dawn: '清早水涼，魚咬得勤。',
    'you.gear': '這身下水會沉。', 'you.hurt': '傷口泡英水，好得快。別泡太久。', summer: '夏天了，鯥醒了。', winter: '冬天灌灌肥，烤了吃眼睛亮。別多吃。',
    'heart.wait': '灌灌還在叼我的網。兩隻，一公一母。', 'heart.done': '網保住了。這尾鯥，你拿去。|竿子你留著，我再削一根。' },
  qq2_farmer: { 'revt.nsa_fox.on': '狐火引路，羊夜裡都不睡。桂枝找我討。', 'revt.nsa_volc.on': '炎州在響？那邊的人會來買果子，價錢抬一抬。',
    'fest.nsa_huj.on': '狐嫁女那晚果子落一地。我不撿，誰撿誰倒楣。', 'wx.rain': '下雨，猴子不來。我能睡個整覺。', autumn: '棪木果熟了，猴子比我還知道。',
    night: '夜裡我守園子。你別在籬笆邊晃。' },
  qq2_fwife: { 'revt.nsa_fox.on': '老白猿這幾夜也不來了，牠也怕狐火。', 'wx.rain': '下雨天，猴子都縮在樹上，看著挺可憐。', summer: '夏天果子還青，猴子先嘗了。',
    dusk: '天黑前，我在籬笆外放兩顆果子。', 'you.hurt': '你傷著了？吃顆果子，甜的。',
    'heart.wait': '果子要三顆最紅的，老白猿只吃紅的。', 'heart.done': '老白猿把籬笆的洞自己堵上了。|棗生說牠們是猴，我說牠們是鄰居。' },
  qq2_fox1: { night: '天亮前什麼都便宜，就是不還價。', late: '要收攤了。最後一口價。', 'revt.nsa_fox.on': '粉紅那團火別跟。我們不是那一家的。',
    'wx.rain': '下雨了，貨蓋好。你也是。', 'fest.nsa_huj.on': '今晚不談價。有喜事。' },
  qq2_fox2: { night: '你晚上出來，家裡知道嗎？', late: '這麼晚了，你在等誰？', 'revt.nsa_fox.on': '林子裡那位很老了。你去看過牠嗎？',
    'wx.rain': '雨聲裡，你聽見什麼？', 'fest.nsa_huj.on': '今晚誰家嫁女兒，你知道嗎？' },
  qq2_fox3: { night: '嘻嘻，月亮出來了喲。', late: '嘻，雞快叫了。', 'revt.nsa_fox.on': '嘻嘻，有人在林口掛桂枝，好香。',
    'wx.rain': '嘻，淋濕了。', 'fest.nsa_huj.on': '嘻嘻嘻，今晚好熱鬧。' },

  /* ===== 炎州 ===== */
  yzu_inn: { 'revt.nsa_volc.on': '山在響。騙你我讓火不認，這屋是石頭的，塌不了。', 'revt.nsa_fox.on': '青丘鬧狐火？那邊姑娘夜裡不出門，正好說媒。',
    'revt.nsa_ecl.on': '射日的那家天黑了？大祝聽了，笑了一整天。', 'fest.nsa_zhuhuo.on': '祝火節傳火把，傳著傳著就成對了。',
    'wx.heavyfog': '灰雨天，濕布捂嘴，進屋先抖灰。', 'wx.hot': '熱成這樣，炕上的石頭我一天換兩回。', night: '夜裡的炕最涼，躺下就睡著了。',
    'you.hurt': '傷了？炕上躺一夜就好，騙你我讓火不認。', 'you.back': '回來了！一滴問過你兩回，他嘴上不說。', winter: '冬天這裡也不冷，就是灰多。' },
  yzu_waterman: { 'revt.nsa_volc.on': '山響一天，水漲一兩。不是我黑，是路斷了。', 'revt.nsa_fox.on': '青丘鬧狐火，挑水的不敢夜裡走。水又少三囊。',
    'revt.nsa_ecl.on': '甘淵天黑？那邊水多，黑了也渴不死。', 'fest.nsa_zhuhuo.on': '祝火節一人一囊，祝部出錢。一滴不多。',
    'wx.heavyfog': '灰雨天水囊口紮緊。灰進去就是泥漿。', 'wx.hot': '熱天水好賣。好賣也不漲，漲了要出人命。', dawn: '天沒亮挑水的就到了。我數過，一囊不少。',
    'you.sick': '病了喝水。喝我的，四兩，算你三兩八。', 'you.hurt': '血要洗，水要錢。拿去，這囊不算。', summer: '夏天青丘的井也淺，挑上來一半是泥。',
    'heart.wait': '青丘鎮那口井，你去看了沒？井沿上有個記號。', 'heart.done': '井還在，記號也還在。我就放心了。|往後在我這兒買水九折。別聲張。' },
  yzu_jiaomei: { 'revt.nsa_volc.on': '山在響，爐子不封。封了火就死了，再點要三天。', 'revt.nsa_fox.on': '青丘的狐？跟我有什麼關係。爐子要緊。',
    'revt.nsa_ecl.on': '日頭被吃了？我爐子裡有一個，不怕。', 'fest.nsa_zhuhuo.on': '祝火節的火盆是我坊裡打的。九個，一個沒裂。',
    'wx.heavyfog': '灰雨天爐口加蓋，灰進去銅就髒了。', 'wx.hot': '熱？你站到爐口來，就知道外頭是涼的。', noon: '晌午火最旺，別跟我說話。',
    'you.gear': '這刀誰打的？刃口軟了，拿來回火。', 'you.armed': '刀拔出來給我看鋼口。不是給你砍人的。', autumn: '秋天礦乾炭也乾，出的銅最亮。',
    'heart.wait': '那個姓韓的，說了什麼沒有？一個字也行。', 'heart.done': '他說「是好的」。三個字夠了。|弦蠟？他送我弦蠟幹什麼。留著。' },
  yzu_minehead: { 'revt.nsa_volc.on': '山在響，礦上封了。弟兄先保命，礦跑不了。', 'revt.nsa_fox.on': '青丘鬧狐？我們這邊只有火鼠，倒是實在。',
    'revt.nsa_ecl.on': '甘淵天黑了？礦底下天天是黑的。', 'fest.nsa_zhuhuo.on': '祝火節礦上歇一天。弟兄們喝個痛快。',
    'wx.heavyfog': '灰雨天，礦道口掛濕布，誰也不准摘。', 'wx.hot': '這天下礦，出來能擰出一碗汗。', dusk: '收工了。人點齊了，一個不少。',
    'you.hurt': '傷了？礦上有藥，先拿去用。', 'you.help': '{why}，是條漢子。礦上缺你這種人。', winter: '冬天礦底下比上頭暖，弟兄們都不肯上來。',
    'heart.wait': '礦道口那窩火鼠還在。三隻，三個弟兄。', 'heart.done': '火鼠打了。大牛今天下礦了，腿還瘸。|你是我弟兄。礦上的人都這麼說。' },
  yzu_cap: { 'revt.nsa_volc.on': '山在響，關照守。朱雀軍不跑。', 'revt.nsa_fox.on': '青丘鬧狐，不歸我管。我這邊夠亂了。',
    'revt.nsa_ecl.on': '射日的天黑了，祝部樂了半天。我加了一班崗。', 'fest.nsa_zhuhuo.on': '祝火節營裡出一隊護火盆。祝部不讓，我也去。',
    'wx.heavyfog': '灰雨天，關上的人一個時辰一換。', 'wx.hot': '甲燙手。脫了犯軍法，不脫要命。', night: '夜裡私銅最多。睡不著，乾脆巡關。',
    'you.armed': '刀收起來。在我的關前，只有我的人能拔刀。', 'you.gear': '這身甲比營裡的好。哪兒買的？', autumn: '秋天了，調令還壓在鎮南城。' },
  yzu_elder: { 'revt.nsa_volc.on': '山響了。上回響，村裡埋了三戶。', 'revt.nsa_fox.on': '青丘的狐？我們這兒的狐，早熱死了。',
    'revt.nsa_ecl.on': '天黑了好，地上能涼一會兒。', 'fest.nsa_zhuhuo.on': '祝火節，村裡的火塘重新點一回。',
    'wx.heavyfog': '灰雨天，井又要堵了。', 'wx.hot': '熱天火塘也不熄。熄了就點不回來了。', dusk: '天黑了，火塘邊坐坐。',
    'you.help': '{why}，村裡記著。', 'you.back': '回來了？飯還熱著。', spring: '春天了。這裡的春天，就是灰少一點。',
    'heart.wait': '甘淵的水，你帶回來沒有？一口就好。', 'heart.done': '甜的。真是甜的，我這輩子喝到了。|剩下的倒進井裡了。井也該嘗一口。' },
  yzu_dazhu: { 'revt.nsa_volc.on': '山只是在說話。你們聽不懂，就怕。', 'revt.nsa_fox.on': '青丘的狐點粉紅的火？那不叫火。',
    'revt.nsa_ecl.on': '射日的那家，今天看不見日頭了。我笑了。', 'fest.nsa_zhuhuo.on': '九盆火是我點的。一盆一個太陽。',
    'wx.heavyfog': '灰是火睡著了。下灰雨，是火在做夢。', 'wx.hot': '熱？你們說的熱，我也不懂。', night: '夜裡的火最好看。你看，它不怕黑。',
    'you.hurt': '血是熱的。你看，你身上也有火。', 'you.sick': '你在發冷。過來，靠火近一點。', summer: '夏天的山最吵。它在長大。',
    'heart.wait': '那碗涼的東西，你帶來了沒有？', 'heart.done': '涼。原來這就是涼。|再拿一碗來。不，不要了。記得就好。' },
  yzu_sihuo: { 'revt.nsa_volc.on': '山響火旺，人靜心定。殿裡的火我一刻不離。', 'revt.nsa_fox.on': '他山之火，他山之事。',
    'revt.nsa_ecl.on': '日失其光，火守其位。今夜多添三塊炭。', 'fest.nsa_zhuhuo.on': '一盆傳一盆，九盆成一圈，一盆不能斷。',
    'wx.heavyfog': '灰落燈上，火悶；灰落人上，心悶。', 'wx.wind': '風大罩火種。手護著，身擋著。', late: '三更添炭。炭三塊，不多不少。',
    'you.armed': '殿前收刃。刃在鞘中，火在鼎中。', 'you.gear': '衣衫整齊，入殿可也。', winter: '冬天也一樣。火在人在。' },
  yzu_cakewife: { 'revt.nsa_volc.on': '山在響，灰餅照烙。人怕的時候更要吃。', 'fest.nsa_zhuhuo.on': '祝火節灰餅一人一個，祝部的錢。',
    'wx.heavyfog': '灰雨天，餅上的灰是天上撒的，不收錢。', 'wx.hot': '熱天烙餅，我先熟了。', dawn: '頭一爐餅出來了，趁熱。' },
  yzu_miner: { 'revt.nsa_volc.on': '山響了，礦封了。我是不是該趁這個走？', 'revt.nsa_ecl.on': '甘淵天黑了？那邊的人，還好嗎？',
    'fest.nsa_zhuhuo.on': '祝火節我不傳火把。手會抖。', 'wx.heavyfog': '灰雨天不下礦。我坐這兒數錢。', night: '夜裡河那邊又在哭。我捂著耳朵睡。' },
  yzu_taihuo: { 'revt.nsa_volc.on': '山響了，台上的火也跟著跳。我一夜沒睡。', 'fest.nsa_zhuhuo.on': '祝火節，第一盆火從我這台上點。',
    'wx.heavyfog': '灰雨一來火就矮。我把罩子扣上。', 'wx.wind': '風大，我拿身子替火擋著。', dusk: '天黑了，來供灰餅的人多了。' },
  yzu_villw: { 'revt.nsa_volc.on': '山一響，我先把根挖出來。埋了就白種了。', 'fest.nsa_zhuhuo.on': '祝火節村裡也分一盆火，老九去接。',
    'wx.heavyfog': '灰雨天，根床要蓋草蓆。', 'wx.hot': '熱天挖根，根是燙的。', dusk: '天黑了，回家煮根。' },
  yzu_buzhu: { 'revt.nsa_volc.on': '骨頭裂得亂，山也亂。拿骨頭來，我再卜。', 'revt.nsa_fox.on': '紋往東北走。青丘那邊有事。',
    'fest.nsa_zhuhuo.on': '祝火節卜一年的火。今年的紋，不說。', 'wx.heavyfog': '灰雨天骨頭不乾，不卜。', night: '夜裡卜的最準，也最不想說。' },
  yzu_kuzhu: { 'revt.nsa_volc.on': '山響的時候硫磺漲價。山說的算，不是我。', 'fest.nsa_zhuhuo.on': '祝火節窟裡的東西不賣。過了再說。',
    'wx.heavyfog': '灰雨天沒人來。我數錢。', 'you.gear': '這身好。自己人？', open: '開窟了。自己人進來。' },
  yzu_menzhu: { 'revt.nsa_volc.on': '嗯。山響。', 'fest.nsa_zhuhuo.on': '今天，可以進。', 'wx.heavyfog': '進來躲。', night: '關門了。', 'you.armed': '刀。收。' },

  /* ===== 甘淵 ===== */
  gy2_master: { 'revt.nsa_ecl.on': '聽到天黑了。眼睛看不見，耳朵聽得見牠在崖上。', 'revt.nsa_volc.on': '聽到南邊山響。炎祝部又要說是我們的錯。',
    'revt.nsa_fox.on': '聽到青丘有狐火。那不歸弓管，歸心管。', 'fest.nsa_sheri.on': '聽到射日祭的弦聲了。今年比去年齊。',
    'wx.wind': '聽到風轉了。遠靶的人，等一等。', 'wx.rain': '聽到雨打弓房的瓦。弦要收起來。', dawn: '聽到日頭出來了。潭水的聲音不一樣。',
    'you.gear': '聽到你換了弓。弦聲緊了一點。', 'you.back': '聽到你的腳步。回來了。', summer: '聽到蟬了。射日的季節到了。',
    'heart.wait': '聽到遠靶那邊的風了嗎？去那兒站一會兒。', 'heart.done': '聽到你替我說了。遠兒他，嗯。|聽到了。他要下山一季，讓他去。' },
  gy2_gate: { 'revt.nsa_ecl.on': '天黑了，山門不關。上山的人更要看清楚。', 'revt.nsa_volc.on': '炎州響了，那邊上山的人會多。有繭的才放。',
    'revt.nsa_fox.on': '青丘來的人衣角沾桂花。我聞得出。', 'fest.nsa_sheri.on': '射日祭上山的多了十倍，拉弓的少了十倍。',
    'wx.fog': '霧天看不見臉，我看手。', 'wx.wind': '風大，上山的人走路歪。射箭的不歪。', open: '山門開了。報名字，說來做什麼。',
    'you.armed': '弓收著。在山門拔弓是挑釁。', 'you.gear': '新弓？肩膀還沒跟上。', autumn: '秋天上山拜師的多，留下的少。' },
  gy2_coach: { 'revt.nsa_ecl.on': '天黑了也練。黑裡射得中，白天才算中。', 'revt.nsa_volc.on': '南邊響了，跟箭有什麼關係。再一箭。',
    'revt.nsa_fox.on': '狐火會晃。晃的靶子才好練。', 'fest.nsa_sheri.on': '射日祭三箭全中的，今年還沒有。',
    'wx.wind': '風大，去中靶。看風旗。', 'wx.rain': '下雨不練遠靶。弦濕了會斷。', dawn: '天亮就開弓。晚了日頭刺眼。',
    'you.gear': '弓換了？先射十箭再說話。', 'you.hurt': '傷著手了？那就練眼睛。看。', spring: '春天手軟，多拉空弦。' },
  gy2_bowyer: { 'revt.nsa_ecl.on': '天黑一天，膠就晚乾一天。不急。', 'revt.nsa_volc.on': '炎州在響，赤銅鏃會漲。我的弓不用鏃。',
    'revt.nsa_fox.on': '做弓三十年，沒見過狐射箭。', 'fest.nsa_sheri.on': '射日祭那張巨弓，是我師父的師父做的。',
    'wx.rain': '雨天膠不乾，什麼都不做。喝茶。', 'wx.hot': '熱天角會翹，弓胎都收進陰房了。', noon: '晌午要攪膠。別跟我說話。',
    'you.gear': '這弓是山下買的吧。能射，不耐用。', 'you.help': '{why}，好。手穩的人心也穩。', winter: '冬天取筋。筋要冬天的，夏天的軟。',
    'heart.wait': '虎蛟還在潭下游。牠一天不走，膠就差一味。', 'heart.done': '鰾到手了。這張弓胎明年能成。|膠熬好了，一聞就知道是好的。' },
  gy2_disc: { 'revt.nsa_ecl.on': '天狗在崖上！我巡崖六年，頭一回看見。', 'revt.nsa_volc.on': '炎州在響？那邊很遠吧。我沒去過。',
    'revt.nsa_fox.on': '青丘的狐火是什麼顏色？你見過嗎？', 'fest.nsa_sheri.on': '射日祭我年年第二。第一是師父，他看不見。',
    'wx.wind': '大風天，鵰飛不穩，鵝雛安全一點。', 'wx.fog': '霧天巡崖，每塊石頭都要用腳認。', dusk: '日頭落了。山下的燈一盞一盞亮了。',
    'you.back': '你又下山去了？下次跟我說說。', 'you.gear': '這衣裳是山下的樣式吧？', summer: '夏天崖上鵰最多，我一天巡三回。',
    'heart.wait': '那碗醉赤鱬……青丘的吃食，我想嘗一口。', 'heart.done': '桂酒的味道，原來是這樣。|我一定要去一回青丘。一定。' },
  gy2_keeper: { 'revt.nsa_ecl.on': '天黑了，閣裡的弓都在響。牠們記得上回。', 'revt.nsa_volc.on': '炎州響了。那個跑去挖礦的孩子不知怎樣。',
    'revt.nsa_fox.on': '青丘鬧狐火。閣裡有張桂木弓，是青丘的。', 'fest.nsa_sheri.on': '射日祭那天，閣裡每張弓都擦一遍。',
    'wx.rain': '雨天弓要換地方擱，離牆一尺。', 'wx.hot': '熱天弦鬆，一張一張緊回來。', night: '夜裡我數弓。數完了才睡。',
    'you.gear': '這弓擦得不好。拿來，我教你。', 'you.back': '你的弓，我也替你擦了。', winter: '冬天弓脆，別拉滿。',
    'heart.wait': '石頭那孩子，你在炎州見著他了沒？', 'heart.done': '他說他記得那張弓。記得就好。|弦我還會換。他哪天回來，弓是好的。' },
  gy2_bowman: { 'revt.nsa_ecl.on': '天黑那天我賣了五張弓！天狗也要射嘛。', 'revt.nsa_volc.on': '炎州在響，赤銅鏃要漲，快買。我這兒還有。',
    'revt.nsa_fox.on': '青丘鬧狐，獵弓好賣。射狐用我的弓最好。', 'fest.nsa_sheri.on': '射日祭！宗門都說我的弓甘淵第二。',
    'wx.rain': '雨天抹蠟，弦不吃水。蠟在這兒。', 'wx.hot': '熱天弓好拉，正是試弓的時候！', open: '開張了！甘淵第二的弓，看看？',
    'you.gear': '這弓哪兒買的？比我的差一點點。', 'you.rank': '拿了{meet}的名次？是在我這兒練的吧！', spring: '春天新弓上架。柳直的箭也上架，順便。' },
  gy2_inn: { 'revt.nsa_ecl.on': '天黑了，客人說是夜裡。我照收一晚。半晚。', 'revt.nsa_volc.on': '炎州在響，那邊的客人多了。我備了涼茶。',
    'revt.nsa_fox.on': '青丘鬧狐火？晚棠姐那兒的客人怕睡不安穩。', 'fest.nsa_sheri.on': '射日祭，鋪子住滿了，地鋪也滿了。',
    'wx.rain': '下雨了，明早看不到日出。房錢少算一點。', 'wx.fog': '霧天的日出像蛋黃。也好看。', dawn: '日頭要出來了。快，到窗邊來。',
    'you.hurt': '傷了？去浴日潭泡一泡，比藥好。', 'you.back': '你回來了。窗邊的鋪位還給你留著。', summer: '夏天日出早，客人都起不來。' },
  gy2_fletcher: { 'revt.nsa_ecl.on': '天黑那天滿月賣了五張弓。箭是我的。', 'fest.nsa_sheri.on': '射日祭的箭，一支一支是我削的。',
    'wx.rain': '雨天削桿，桿會彎。我不削。', 'wx.wind': '風大，箭羽要黏緊。', noon: '晌午了，箭台借你，自己削。' },
  gy2_gluew: { 'revt.nsa_ecl.on': '天黑了，鵝都回窩了，鵝兒也躲進來了。', 'fest.nsa_sheri.on': '射日祭膠鍋熬三天，全山的箭羽都靠它。',
    'wx.rain': '雨天膠熬不稠，我也歇一天。', 'wx.wind': '風往這邊吹？站遠點，沖鼻子。', dusk: '天黑了，鵝兒該回來了。' },
  gy2_tea: { 'revt.nsa_ecl.on': '天狗食日！書上說，羲和那天哭了。', 'fest.nsa_sheri.on': '射日祭我講羿射九日，每年講一遍。',
    'wx.fog': '霧天看不見日出。我照坐。', dawn: '日頭出來了。看，潭是金的。', night: '夜裡我不走。日出前得先佔個位子。' },
  gy2_priest: { 'revt.nsa_ecl.on': '日頭被咬了，我在潭邊敲了一天的鑼。', 'fest.nsa_sheri.on': '射日祭，祠裡的香從清早燒到正午。',
    'wx.rain': '雨落潭裡，也是在洗太陽。', dawn: '破曉了。下水吧，水是金的。', noon: '正午一炷香。' },
  gy2_yz: { 'revt.nsa_ecl.on': '天狗食日？射日的，這回射得著嗎？', 'revt.nsa_volc.on': '家裡在響，我這趟貨得早點回去。',
    'fest.nsa_sheri.on': '射日祭？我不去。我祖宗是被射的那邊。', 'wx.rain': '這裡雨水多得，我都要長青苔了。', 'wx.hot': '這也叫熱？在炎州這是涼快天。' }
}));


/* 一般住戶的季節話（各補一句） */
for (const [id, k, v] of [
  ['qq2_fox1', 'summer', '夏夜短，貨要賣得快。'], ['qq2_fox2', 'autumn', '紅葉這麼紅，你看得出哪片是真的嗎？'], ['qq2_fox3', 'winter', '嘻，冷呀，攤子收早一點。'],
  ['yzu_cakewife', 'winter', '冬天的灰餅放得久，一次多買幾個。'], ['yzu_miner', 'spring', '開春了。青丘的桃花，是不是開了？'], ['yzu_taihuo', 'night', '夜裡台上的火最亮，鎮上的人睡得著。'],
  ['yzu_villw', 'autumn', '秋天的根最粗，挖一筐能吃半個月。'], ['yzu_buzhu', 'spring', '春天的骨頭潮，裂紋看不清。'], ['yzu_kuzhu', 'winter', '冬天硫磺好賣，北邊的人買去取暖。'],
  ['yzu_menzhu', 'dawn', '開門。'], ['gy2_fletcher', 'spring', '春天的鵝羽最齊，一年的箭都靠這時候。'], ['gy2_gluew', 'summer', '夏天熬膠，人比膠先化。'],
  ['gy2_tea', 'summer', '夏天日出最早，我也來得最早。'], ['gy2_priest', 'winter', '冬天潭水也是溫的。羲和不歇。'], ['gy2_yz', 'night', '夜裡這麼安靜，睡不著。炎州的夜是吵的。']
]) LN_NP[id][k] = [v];

/* ---------- 各圖的話（份量 2，誰都可能說）：季節、天氣、三件事的前後 ---------- */
LN_REG.qingqiu = lnBook({
  'spring.early': '紅葉落了一冬，林子底下踩著是軟的。', 'spring.mid': '英水漲了，河灘的青石又沖下來一批。|九尾石邊的白䓘冒頭了，嚼一根是甜的。', 'spring.late': '桂樹抽新葉了，鎮上一股青味。',
  'summer.early': '夏天了，夜裡空場的燈多了幾盞。', 'summer.mid': '鯥從泥裡醒了，江浦又天天蹲在河邊。', 'summer.late': '熱得紅葉都捲邊了。',
  'autumn.early': '桂花開了，整條街都是甜的。', 'autumn.mid': '紅葉最紅的時候，外地人最多。', 'autumn.late': '紅葉要落了，供果該換了。',
  'winter.early': '冬天狐市收得早，天冷，狐也怕冷。', 'winter.mid': '雪落在紅葉上，紅的白的，好看。', 'winter.late': '快過年了，月明的燈籠賣得最好。',
  'wx.rain': '下雨了，燈籠罩上油紙。', 'wx.fog': '霧裡的燈看著像兩盞，別跟錯。', 'wx.wind': '風一大，紅葉滿街飛。', 'wx.hot': '熱天，英水邊最涼快。',
  'revt.nsa_fox.pre': '這兩夜林邊有粉紅的火在晃。|堂庭村的羊不肯進圈了。', 'revt.nsa_fox.on': '狐火引路，天黑了別往堂庭村那頭走。|林口要掛桂枝，果農那兒討得到。',
  'revt.nsa_volc.on': '聽說炎州的山在響，挑水的都繞路了。', 'revt.nsa_ecl.on': '聽說甘淵那邊大白天黑了。',
  'revt.nsa_volc.pre': '南邊天上紅了一角。', 'revt.nsa_ecl.pre': '甘淵的人說，這兩天日頭不對勁。',
  'fest.nsa_huj.pre': '再過兩天就是狐嫁女了。|狐嫁女快到了，狐面賣得好。', 'fest.nsa_huj.on': '今晚狐嫁女，跟在隊尾別超前。|今晚林子裡有喜事，別出聲。', 'fest.nsa_huj.post': '昨晚喜宴的桂酒，今天還有人醉著。'
});
LN_REG.yanzhou = lnBook({
  spring: '春天了，灰少一點。也就少一點。', summer: '夏天的黑石地，鞋底一踩就軟。|熱天吃涼石粉，炭姑那兒有。', autumn: '秋天風往南吹，灰也往南走，好過些。', winter: '冬天不冷，就是天黑得早。',
  'wx.heavyfog': '灰雨天，出門捂濕布。|灰雨下得像泥漿，屋頂要掃。', 'wx.hot': '熱得石頭都燙腳。喝水。', 'wx.wind': '起風了，灰往臉上撲。',
  'revt.nsa_volc.pre': '祝融山這兩天咕嚕咕嚕的。|井裡的水有股硫磺味。', 'revt.nsa_volc.on': '山在響。礦上封了，背貨的往基山村去。|祈福壇上香的人排到街口了。',
  'revt.nsa_fox.on': '青丘在鬧狐火。這邊只鬧火。', 'revt.nsa_ecl.on': '射日宗的天被吃了？祝部的人都在笑。',
  'revt.nsa_fox.pre': '挑水的說青丘林子裡有怪火。', 'revt.nsa_ecl.pre': '火九說甘淵那邊日頭發暗。',
  'fest.nsa_zhuhuo.pre': '再兩天就是祝火節，火盆在搬了。', 'fest.nsa_zhuhuo.on': '祝火節！火把傳到第九盆就成了。|今天祝部請灰餅。', 'fest.nsa_zhuhuo.post': '祝火節的火盆還熱著。'
});
LN_REG.ganyuan = lnBook({
  'spring.early': '春天潭水還冰，浴日的人少。', 'spring.late': '鵝雛出殼了，崖上的鵰又來了。', summer: '夏天日頭最長，箭場從早射到晚。',
  autumn: '秋天風穩，遠靶最好射。|秋天山鵝肥，大鵰也抓得勤。', winter: '冬天日出晚，曦娘的客人都睡過頭。',
  'wx.rain': '下雨，箭場收靶。', 'wx.wind': '風大，看風旗再放箭。', 'wx.fog': '霧天，觀日台上什麼都看不見。', 'wx.hot': '熱天，浴日潭邊坐滿了人。',
  'revt.nsa_ecl.pre': '這兩天日頭邊上有一圈黑。|宗主說，聽到天上有狗喘氣。', 'revt.nsa_ecl.on': '天狗食日！宗主在找人射牠。|大白天的，雞都進窩了。',
  'revt.nsa_volc.on': '炎州的山在響，火九坐不住了。', 'revt.nsa_fox.on': '聽說青丘鬧狐火，桂酒運不出來。',
  'revt.nsa_volc.pre': '南邊天上紅了一角。', 'revt.nsa_fox.pre': '從青丘來的說，林子裡有粉紅的火。',
  'fest.nsa_sheri.pre': '再兩天射日祭，弓房在趕弦。', 'fest.nsa_sheri.on': '射日祭！三箭全中能摸巨弓。|今天山上的人比箭多。', 'fest.nsa_sheri.post': '射日祭的靶子還插著箭。'
});

/* ---------- 事情過了，各人照結果說（擲過的結果：nsa_evt.js） ---------- */
const nsaPost = (book, key, fn) => Object.defineProperty(book, key, { get: () => [].concat(fn() || []), enumerable: true, configurable: true });
const nsaVoPost = (erupt, calm) => () => { const r = nsaVoRes(); return r ? (r.res === 'erupt' ? erupt : calm) : null; };
const nsaFxPost = (lost, kept) => () => { const r = nsaFxRes(); return r ? (r.res === 'lost' ? lost : kept) : null; };
function nsaEcShot() { const L = nsaEvLast('nsa_ecl', 5); if (!L) return null; const r = nsaS().ev['nsa_ecl:' + L.start]; return r && r.shot ? 1 : 0; }
const nsaEcPost = (shot, wait) => () => { const s = nsaEcShot(); return s === null ? null : s ? shot : wait; };
const NSA_POST = [
  [LN_REG.yanzhou, 'revt.nsa_volc.post', nsaVoPost('山噴了一回。基山村的田埋了一半。', '山又靜了。有人去上了香，說是靈的。')],
  [LN_REG.qingqiu, 'revt.nsa_volc.post', nsaVoPost('炎州噴了，灰飄到這邊，燈紙都黃了。', '炎州的山靜下來了。')],
  [LN_REG.ganyuan, 'revt.nsa_volc.post', nsaVoPost('炎州噴了，火九趕回去了。', '炎州的山靜下來了，火九又坐回茶棚。')],
  [LN_REG.qingqiu, 'revt.nsa_fox.post', nsaFxPost('堂庭村少了兩頭羊，棪木果也貴了。', '林口的狐火散了。桂枝還掛著。')],
  [LN_REG.ganyuan, 'revt.nsa_ecl.post', nsaEcPost('那天有人一箭射退了天狗。', '天狗咬了一天自己走了。宗主沒說話。')],
  [LN_NP.yzu_elder, 'revt.nsa_volc.post', nsaVoPost('田埋了一半。根床也埋了。再挖吧。', '山靜了。田還在，根還在。')],
  [LN_NP.yzu_villw, 'revt.nsa_volc.post', nsaVoPost('根床埋了。我挖了兩天，挖出三根。', '山沒噴，根床保住了。今年有得吃。')],
  [LN_NP.yzu_dazhu, 'revt.nsa_volc.post', nsaVoPost('山說完了。你們聽懂了嗎？', '山只是說說。我說過的。')],
  [LN_NP.yzu_minehead, 'revt.nsa_volc.post', nsaVoPost('礦道口塌了一截，弟兄都在外頭，沒事。', '礦上開了。山靜了，弟兄們下去了。')],
  [LN_NP.qq2_farmer, 'revt.nsa_fox.post', nsaFxPost('少了兩頭羊。羊圈我加了一道門。', '羊一頭沒少。桂枝我掛到明年。')],
  [LN_NP.qq2_fwife, 'revt.nsa_fox.post', nsaFxPost('那兩頭羊，是我餵大的。', '老白猿昨晚又來了。羊也都在。')],
  [LN_NP.qq2_oldw, 'revt.nsa_fox.post', nsaFxPost('林子收了兩頭羊。規矩沒守住。', '林口守住了。老規矩還管用。')],
  [LN_NP.gy2_master, 'revt.nsa_ecl.post', nsaEcPost('聽到那一箭了。弦聲很好。', '聽到牠自己走了。宗門沒人射中。')],
  [LN_NP.gy2_disc, 'revt.nsa_ecl.post', nsaEcPost('那一箭，我在崖上看見了。', '天狗走了。我拉了弓，沒敢放。')]
];
for (const [b, k, f] of NSA_POST) nsaPost(b, k, f);

/* 炎州的天氣那層只說自己寫的（不借通用的霧話）：MAPS.yanzhou.noWxTalk 由 lines.js 處理 */

/* ---------- 一搭一唱 ---------- */
CHAT_DUO.push(
  // 青丘：指名
  ['any', '我跟你講，你這玉收三成太黑。', '嫌黑，你去別家當。', 'qq2_jader>qq2_pawner', 'qingqiu'],
  ['any', '你那塊玉又薄了，一摔兩塊。', '我跟你講，薄才透！', 'qq2_pawner>qq2_jader', 'qingqiu'],
  ['any', '桂掌櫃，昨晚明明是三杯。', '兩杯半。我數的。', 'qq2_scholar>qq2_winer', 'qingqiu'],
  ['any', '江大哥，赤鱬到底長什麼樣？', '人臉。自己看。', 'qq2_scholar>qq2_fisher', 'qingqiu'],
  ['any', '月明，今晚的燈點到天亮。', '錢你出，我點。', 'qq2_inn>qq2_lamp', 'qingqiu'],
  ['any', '姥姥，那包袱我還收著呢。', '收著就收著。別打開。', 'qq2_inn>qq2_oldw', 'qingqiu'],
  ['any', '你又往籬笆外扔果子了？', '幾顆而已，牠們也餓。', 'qq2_farmer>qq2_fwife', 'qingqiu'],
  ['night', '你夜裡不是睡了嗎？', '睡了。你看錯了。', 'qq2_scholar>qq2_winer', 'qingqiu'],
  // 青丘：家常
  ['any', '今年紅葉比去年紅。', '去年你也這麼說。', null, 'qingqiu'],
  ['any', '狐市今晚擺不擺？', '問狐去。', null, 'qingqiu'],
  ['any', '九尾石前的果子又沒了。', '收下了就好。', null, 'qingqiu'],
  ['night', '空場那盞燈又是青白的。', '別看，走你的。', null, 'qingqiu'],
  ['rain', '雨打燈籠，噼噼啪啪的。', '月明今晚又要忙了。', null, 'qingqiu'],
  ['autumn', '桂花香到客店去了。', '桂家的酒要開罈了。', null, 'qingqiu'],
  ['dawn', '昨晚買的玉，變紅葉了。', '早跟你說過。', null, 'qingqiu'],
  ['rv_nsa_fox', '林口掛桂枝了沒？', '掛了兩處，還差一處。', null, 'qingqiu'],
  ['rv_nsa_fox', '昨晚我家的羊叫了一夜。', '別出去看，天亮再說。', null, 'qingqiu'],
  ['nsa_huj', '今晚的新娘，是誰家的？', '噓，別問。', null, 'qingqiu'],
  ['nsa_huj', '你的狐面呢？', '戴上了，你認不出我？', null, 'qingqiu'],
  // 炎州：指名
  ['any', '一滴，紅葉嬸的妹子你見見。', '她喝水多不多？', 'yzu_inn>yzu_waterman', 'yanzhou'],
  ['any', '石嫂，這囊水你又沒給錢。', '給你說媒，還要錢？', 'yzu_waterman>yzu_inn', 'yanzhou'],
  ['any', '你給營裡的鏃價，夠買炭嗎？', '朱雀軍只給這麼多。', 'yzu_jiaomei>yzu_cap', 'yanzhou'],
  ['any', '石頭，下礦了。', '銅頭兒，我、我就來。', 'yzu_minehead>yzu_miner', 'yanzhou'],
  ['any', '大祝，入殿要脫鞋。', '火又不穿鞋。', 'yzu_sihuo>yzu_dazhu', 'yanzhou'],
  ['any', '骨頭說，你今天會虧。', '骨頭又不付錢。', 'yzu_buzhu>yzu_kuzhu', 'yanzhou'],
  ['any', '弟弟，今天說幾句了？', '三句。', 'yzu_taihuo>yzu_menzhu', 'yanzhou'],
  ['any', '爹，井又堵了。', '堵了就清。我去。', 'yzu_villw>yzu_elder', 'yanzhou'],
  // 炎州：家常
  ['any', '今天灰少，看得見山頂。', '看得見也別上去。', null, 'yanzhou'],
  ['any', '水又漲了？', '一滴說沒漲。', null, 'yanzhou'],
  ['any', '餅上這灰是撒的還是落的？', '有分別嗎？', null, 'yanzhou'],
  ['fog', '濕布換了沒？', '換了，又黑了。', null, 'yanzhou'],
  ['hot', '熱死了，喝口水。', '喝的是錢啊。', null, 'yanzhou'],
  ['night', '河那邊又在哭。', '是赤嬰。別去。', null, 'yanzhou'],
  ['rv_nsa_volc', '山又響了，你聽。', '聽見了，腿軟。', null, 'yanzhou'],
  ['rv_nsa_volc', '祈福壇的香排到街口了。', '我也去插一炷。', null, 'yanzhou'],
  ['nsa_zhuhuo', '火把傳到第幾盆了？', '第七，快了！', null, 'yanzhou'],
  ['nsa_zhuhuo', '今天祝部請吃灰餅！', '一人只能拿一個。', null, 'yanzhou'],
  // 甘淵：指名
  ['any', '我這弓甘淵第二。', '第二是我的箭。', 'gy2_bowman>gy2_fletcher', 'ganyuan'],
  ['any', '你的箭還不是靠我的弓賣。', '你的弓靠我的箭中。', 'gy2_fletcher>gy2_bowman', 'ganyuan'],
  ['any', '韓師傅，我的三張弓呢？', '三年。', 'gy2_coach>gy2_bowyer', 'ganyuan'],
  ['any', '遠兒，又往山下看了。', '師父，我在看鵰。', 'gy2_master>gy2_disc', 'ganyuan'],
  ['any', '清和，弓又少擦了一張。', '聽到了，晏婆。', 'gy2_keeper>gy2_master', 'ganyuan'],
  ['any', '晷翁，茶涼了，還坐？', '日頭還沒出呢。', 'gy2_inn>gy2_tea', 'ganyuan'],
  ['any', '守祠的，掃給太陽看？', '太陽看得見。', 'gy2_yz>gy2_priest', 'ganyuan'],
  ['any', '鵝兒又跑哪兒去了？', '在鵝群裡，跟大白吵。', 'gy2_gluew>gy2_fletcher', 'ganyuan'],
  // 甘淵：家常
  ['any', '今天遠靶有人中嗎？', '中了一個，風停的時候。', null, 'ganyuan'],
  ['any', '崖上的鵰又叼了一隻鵝。', '遠兒說要射牠。', null, 'ganyuan'],
  ['any', '你的弓弦抹蠟了沒？', '抹了，滿月那兒買的。', null, 'ganyuan'],
  ['dawn', '日頭出來了，潭是金的。', '下水吧，水暖的。', null, 'ganyuan'],
  ['wind', '風旗往東了。', '那就往西偏一指。', null, 'ganyuan'],
  ['rain', '下雨，箭場收了。', '那去弓房看韓師傅攪膠。', null, 'ganyuan'],
  ['rv_nsa_ecl', '天怎麼黑了？大白天的。', '天狗！快去找宗主！', null, 'ganyuan'],
  ['rv_nsa_ecl', '雞都進窩了。', '人也進屋吧。', null, 'ganyuan'],
  ['nsa_sheri', '三箭全中，能摸巨弓。', '你上去試試？', null, 'ganyuan'],
  ['nsa_sheri', '今年誰射第一？', '還是宗主吧。', null, 'ganyuan'],
  // 別的圖說起這三件事
  ['rv_nsa_volc', '炎州的山在響。', '挑水的都繞路了。', null, 'qingqiu'],
  ['rv_nsa_volc', '炎州又在響。', '火九坐不住了。', null, 'ganyuan'],
  ['rv_nsa_fox', '青丘在鬧狐火。', '我們這兒只鬧火。', null, 'yanzhou'],
  ['rv_nsa_ecl', '射日的那家天黑了？', '祝部的人笑了一天。', null, 'yanzhou']
);
