'use strict';
/* V2-9H 外區三座鎮城（鎮北、鎮東、鎮南）的人事更替：各十個職位，坐在上面的人會老、會告老交棒，接的人是徒弟、自家的大人或外地調來的。
 * 職位照 npcs.js 的做法掛在代號上（seatAdd、seatApply、seatLeave、seatFill），店、榜、分會、驛站照代號找人，換了人照常。
 * 不擲每天的生老病死：每個位子排好交棒的日子 st.ret（到了就換），同一座城前後隔 YHO_N.GAP 天以上。孩子不在表裡。
 * 交接看得見：前 YHO_N.TELL 天他自己會說；前 YHO_N.LEARN 天接的人站在他旁邊學；當天在城裡會看到一句消息；告老的人留在城裡（每城最多兩位，白天坐著喝茶）或回鄉。
 * 壽終、出事的人在各城義莊旁立碑。人情與仇的交接、玩家能坐的位子在 ties_out.js。
 * 存檔：S.npc.seats[id] 多記 { y 排過日子, ret 交棒日, g 換過幾任, nx 已經說好要接的人 }；
 *   S.yho = { d 上次換日, ex [告老留在城裡的人], tomb {城: [碑]}, nw {城: 最近一次換人} }。舊存檔讀進來那天才開始算，不補算以前的歲數。 */
const YHO_N = { TELL: 10, LEARN: 5, GAP: 8, WAIT: 10, EVERY: 110, FIRST: 30, TERM: [1200, 1800], AFF: [0.4, 14], NEWS: 12, STAY: 0.35 };
const YHO_TOWNS = ['zhenbei', 'zhendong', 'zhennan'];
const YHO_REL = { t: '徒弟', k: '自家的晚輩', o: '外地調來的' };
/* 每城照交棒的先後排：代號 → { t 層, a 歲數, stay 留在城裡, go 告老後做什麼, s 兩位接班人 }
 * 接班人：[名字, 性別, 種族, 跟前任的關係 t 徒弟／k 自家的大人／o 外地調來, 歲數, 性情, 長相, 平常話, 平常話, 熟了才說的話]
 * 有心事的人（heart.js）排在後面，玩家才來得及聽 */
const YHO = (function () {
  const B = ZB_LOOK, D = ZD_LOOK, N = ZN2_LOOK;
  return {
    /* 鎮北 */
    zb_rationer: { t: 'street', a: 61, go: '回鎮西跟女兒住', s: [
      ['蒲大勺', 'm', 'kuafu', 't', 36, 'frank', B.felt({ head: 'furcap', build: 'tall', hand: 'ladle', cloth: '#3a4650' }), '一份就是一份。我自己的也是一份，唉。', '鍋底刮得乾淨，明年才有得吃。', '來，這塊邊上焦的，香。'],
      ['顧平升', 'f', '', 'o', 40, 'alert', B.felt({ head: 'kerchief', build: 'thin', hand: 'ladle', cloth: '#6a4a4e', fem: 1 }), '排好，一個一個來，都有。', '糧袋我每天秤兩回，早一回，晚一回。', '你臉色不好，先坐著吃。']] },
    zb_star: { t: 'street', a: 48, go: '調回灰窯總號', s: [
      ['康來運', 'm', '', 't', 29, 'frank', B.folk({ head: 'topknot', hand: 'abacus', cloth: '#2f4a7a' }), '掌櫃走前把鑰匙交給我，我夜裡還醒來摸兩回。', '北邊要的是厚的、暖的、放得久的。', '有新貨到，我先叫人告訴你。'],
      ['岑算珠', 'f', 'yanhuo', 'o', 34, 'hot', B.folk({ head: 'bun', build: 'thin', hand: 'abacus', cloth: '#35568a', fem: 1 }), '火山底下的分號我都待過，這裡是真冷。', '墨凍住了？拿來，我焐一焐就化。', '手伸過來，暖一暖再看貨。']] },
    coach_bei: { t: 'street', a: 63, go: '回北海邊養小馬', s: [
      ['賀春草', 'f', '', 'k', 29, 'frank', B.felt({ head: 'furcap', hat: '#c8a050', build: 'thin', cloth: '#a87a2a', trim: '#e8dcc0', skin: 1, fem: 1 }), '我三歲就睡在馬槽邊，牠們都認得我。', '爺爺說馬比人老實，我看也是。', '這匹脾氣好，給你留著。'],
      ['白野川', 'm', 'baimin', 'o', 40, 'quiet', B.felt({ head: 'turban', build: 'tall', cloth: '#8a6a3a', trim: '#d8ccb0', skin: 0 }), '先讓馬喝水，再說你的事。', '雪厚到膝蓋就別走，馬會怕。', '你的馬跟我說，牠喜歡你。']] },
    zb_smith: { t: 'street', a: 62, stay: 1, go: '搬到武庫後頭養老', s: [
      ['佟千錘', 'm', 'yanhuo', 't', 33, 'quiet', B.folk({ head: 'bald', build: 'stout', hand: 'hammer', body: 'apron', cloth: '#4a3a38' }), '火候看顏色。橘的不行，要黃的。', '師父的錘柄磨出了指印，我握著剛好。', '甲扣我多打了兩顆，帶著備用。'],
      ['祁霜刃', 'f', '', 'o', 37, 'alert', B.folk({ head: 'bun', build: 'tall', hand: 'hammer', body: 'apron', cloth: '#3a4a5a', fem: 1 }), '我打甲，先問穿的人怕冷還是怕重。', '淬火要用雪水，別的不行。', '你這件肩膀緊了，脫下來我改。']] },
    zb_innkeep: { t: 'street', a: 60, stay: 1, go: '在城裡租了間小屋，天天去泡澡', give: { lodge: 'bunk' }, s: [
      ['賴有餘', 'm', '', 'k', 31, 'mild', B.folk({ head: 'cap', build: 'thin', hand: 'ladle', cloth: '#7a6248' }), '叔叔的粥我學了七年，還差一口鹹。', '炕燒得太燙就喊一聲，別忍著。', '給你留了靠灶的那一鋪。'],
      ['駱半盞', 'f', '', 'o', 39, 'frank', B.folk({ head: 'kerchief', build: 'thin', hand: 'ladle', cloth: '#8a5048', fem: 1 }), '我賣過十年熱湯，什麼客人都見過。', '鞋脫在外頭，雪別帶進來。', '湯裡多給你兩塊肉，別說出去。']] },
    zb_quarter: { t: 'mid', a: 57, go: '回單狐老家養羊', s: [
      ['朱滿倉', 'f', '', 'k', 33, 'stingy', B.felt({ head: 'bun', hand: 'abacus', cloth: '#30303c', fem: 1, skin: 1 }), '叔父的帳本我抄過三遍，一個字沒改。', '一捆就是一捆，別拿兩根來跟我算。', '這批襪子厚，先給你留一雙。'],
      ['白不欠', 'm', 'baimin', 'o', 45, 'mild', B.felt({ head: 'furcap', build: 'thin', hand: 'abacus', skin: 0 }), '我不會講價。牌子上寫多少就多少。', '馬料也歸我管，牠們排隊比人守規矩。', '你的馬瘦了，拿把豆子去。']] },
    zb_bathlady: { t: 'street', a: 58, go: '回老家帶孫子', s: [
      ['湯小滿', 'f', '', 't', 30, 'frank', B.folk({ head: 'kerchief', build: 'stout', cloth: '#5a7a8a', fem: 1 }), '水溫拿手肘試，師父也是這樣教的。', '泡完別急著出門，頭髮會結冰。', '今天水剛換的，你是頭一個。'],
      ['解南枝', 'f', '', 'k', 28, 'mild', B.folk({ head: 'braid', hand: 'basket', cloth: '#8a5a6a', fem: 1 }), '姑姑的脾氣我沒學到，瓢倒是接過來了。', '左邊男池，右邊女池，牌子我寫得很大。', '毛巾烘過了，拿這條。']] },
    zb_captain: { t: 'mid', a: 60, stay: 1, go: '搬到南門邊，說要好好睡一覺', s: [
      ['岳長烽', 'm', '', 't', 38, 'frank', B.xw({ build: 'tall', hand: 'flag', back: 'spear' }), '師父教我的頭一件事：火把擺在順手邊。', '西段的磚我一塊一塊敲過，哪塊鬆了聽得出來。', '上牆記得扶著繩。你摔了，我難交代。'],
      ['古北望', 'f', 'kuafu', 'o', 41, 'quiet', B.xw({ build: 'tall', hand: 'lantern', back: 'bow', cloth: '#26303a', fem: 1 }), '從冰窟哨調來的。這裡的風算小。', '垛口太矮，我得蹲著看。', '站我後頭，擋風。']] },
    zb_dawnsgt: { t: 'mid', a: 49, go: '調去渡陰關帶新人', fac: 'dawn', s: [
      ['聞曉亮', 'm', '', 't', 31, 'hot', B.xw({ head: 'band', build: 'stout', hand: 'spear', back: 'shield', cloth: '#6a4a2a', pants: '#3a2e24' }), '天亮前點名，天亮後再點一次！', '嗓門大是練出來的，你也試試！', '巡完回來有熱的，算你一份！'],
      ['沙暮雪', 'f', 'baimin', 'o', 35, 'quiet', B.xw({ head: 'pony', hand: 'spear', back: 'bow', cloth: '#7a5a3a', pants: '#3a2e24', skin: 0, fem: 1 }), '夜裡別點燈。雪會亮，夠看。', '我說話慢，命令不慢。', '你走前面，我看後面。']] },
    zb_mortician: { t: 'street', a: 66, stay: 1, go: '把鑰匙交了，搬進城裡住', s: [
      ['尤念安', 'f', '', 't', 34, 'mild', B.folk({ head: 'hood', hand: 'basket', cloth: '#5a5560', fem: 1 }), '名冊我接著寫。字醜，可是一個都沒漏。', '進來輕一點，門軸我剛上過油。', '天冷，喝口熱的再走。'],
      ['石無言', 'm', '', 'o', 46, 'quiet', B.folk({ head: 'hood', build: 'stout', hand: 'lantern', cloth: '#4a4650' }), '沒人認的，我也記著日子。', '燈我每晚點一盞，讓他們認得路。', '你常來。好。']] },
    /* 鎮東 */
    zd_tea: { t: 'street', a: 59, stay: 1, go: '搬進城裡，換她坐著喝茶', s: [
      ['甄露白', 'f', '', 'k', 25, 'mild', D.vil({ head: 'bun', build: 'thin', hand: 'ladle', cloth: '#6a8a5a', skin: 1, fem: 1 }), '嬸嬸說頭一泡洗灰，第二泡才是茶。', '水要聽聲音，像下小雨就好了。', '後頭剛蒸好青團，拿一個走。'],
      ['竇三沸', 'f', '', 'o', 41, 'frank', D.vil({ head: 'kerchief', build: 'thin', hand: 'ladle', cloth: '#a8704a', fem: 1 }), '我一把壺走過三座山，這裡的水最好。', '坐多久都行，杯子記得還我。', '路遠，這壺你帶著。']] },
    zd_quarter: { t: 'mid', a: 56, go: '回老家開雜貨鋪', s: [
      ['呂半升', 'm', '', 'k', 28, 'stingy', D.ql({ head: 'cap', build: 'thin', hand: 'abacus', body: 'tunic', cloth: '#3a5a58' }), '伯父摳一文，我摳半文。真的省下來了。', '蓑衣破了先補，補不了再來買。', '這頂斗笠沒記帳，快拿走。'],
      ['錢阿潮', 'f', '', 'o', 36, 'frank', D.ql({ head: 'kerchief', hand: 'abacus', body: 'tunic', cloth: '#2e6a7a', fem: 1 }), '海邊調來的，鹹的淡的我都會算。', '兵要吃飽，帳要寫清楚，就這兩樣。', '今天剛到的，先讓你挑。']] },
    coach_dong: { t: 'street', a: 45, go: '回東山驛幫家裡帶小馬', s: [
      ['馮小鬃', 'm', '', 't', 26, 'frank', D.folk({ head: 'band', hand: 'basket', cloth: '#7a6a3a' }), '師姐一天梳九匹，我才六匹。', '別從後面摸馬尾巴，會挨踢。', '我先給你的馬加把豆子。'],
      ['蘇輕蹄', 'f', 'yumin', 'o', 34, 'quiet', D.folk({ head: 'braid', build: 'thin', cloth: '#5a8a8a', fem: 1 }), '馬跑。我看。這樣就好。', '韁繩鬆一點。牠知道路。', '今天順風，快。']] },
    zd_innkeep: { t: 'street', a: 61, stay: 1, go: '把客店交了，就住在巷子口', give: { lodge: 'bunk' }, s: [
      ['姜小馱', 'm', '', 'k', 27, 'frank', D.folk({ head: 'band', build: 'thin', hand: 'ladle', cloth: '#6a7a4a' }), '叔公那副馬鞍掛在牆上，誰都不准坐。', '鞋烘灶邊，襪子別混一起。', '燉肉剩一碗，我給你扣著。'],
      ['佘雨棠', 'f', 'maomin', 'o', 38, 'mild', D.folk({ head: 'kerchief', hand: 'ladle', cloth: '#8a6a5a', fem: 1 }), '下雨天來的客人，先給薑湯再問名字。', '被子我曬過了，有太陽的味道。', '二樓靠裡那間安靜，給你。']] },
    zd_star: { t: 'street', a: 44, go: '調去海那頭開新分號', s: [
      ['丁小貫', 'm', '', 't', 27, 'frank', D.folk({ head: 'topknot', hand: 'abacus', cloth: '#2f4a7a' }), '掌櫃出門前叮嚀三件事，我只記得兩件。', '青瓷我拿棉花裹了三層，摔不破。', '老客人的茶，我記得是濃的。'],
      ['胡知秋', 'f', 'fox', 'o', 35, 'mild', D.folk({ head: 'long', build: 'thin', hand: 'abacus', cloth: '#3a5a8a', fem: 1 }), '價錢好說。說好了就不改。', '尾巴掃到瓷器？不會，我量過距離。', '你來，我就把好的拿出來。']] },
    zd_zhou: { t: 'street', a: 62, go: '回扶桑坡陪師父一起熬粥', s: [
      ['溫阿禾', 'f', '', 't', 36, 'mild', D.folk({ head: 'bun', hand: 'ladle', cloth: '#d8d0b8', pants: '#5a5040', fem: 1 }), '師父交代：米可以少，水不能不乾淨。', '一人一碗，喝完還想喝就再排。', '碗底我給你藏了一顆紅棗。'],
      ['麥秋娘', 'f', 'maomin', 'o', 47, 'quiet', D.folk({ head: 'kerchief', build: 'thin', hand: 'ladle', cloth: '#c8b898', pants: '#5a5040', fem: 1 }), '鍋沒熄過。我接手那天也沒熄。', '燙。吹一吹。', '你瘦了。再一碗。']] },
    zd_dawnsgt: { t: 'mid', a: 34, go: '調去鎮北城守牆', fac: 'dawn', s: [
      ['邵啟明', 'm', '', 't', 29, 'frank', D.ql({ head: 'topknot', hand: 'spear', back: 'bow', cloth: '#6a4a2a', pants: '#3a2e24' }), '旗交到我手上，我天天拿出來抖一抖。', '天沒亮就起來跑，跑完天就亮了。', '夜裡有事就喊，我睡得淺。'],
      ['苗飛鳶', 'f', 'maomin', 'o', 33, 'hot', D.ql({ head: 'braid', build: 'thin', hand: 'saber', back: 'shield', cloth: '#7a5a34', pants: '#3a2e24', fem: 1 }), '林子裡的路我熟，水邊的我還在學！', '誰把我的弓弦拿去綁粽子了？', '受傷別硬撐，退到我後面！']] },
    zd_tunwei: { t: 'mid', a: 56, go: '回壠上種自己的三畝田', s: [
      ['秦阿穗', 'f', '', 't', 33, 'frank', D.ql({ head: 'douli', hat: '#a8905a', build: 'thin', hand: 'hoe', cloth: '#4a7a5a', fem: 1 }), '秧要插直，人可以歪一點。', '先看水，再看天，最後看人。這是教我的。', '今年頭一把新米，你拿去。'],
      ['霍耘山', 'm', 'maomin', 'o', 42, 'mild', D.ql({ head: 'kerchief', build: 'stout', hand: 'basket', cloth: '#5a6a3a' }), '山上種果，山下種稻，道理差不多。', '泥是好泥，就是黏腳毛。', '田埂滑，我拉你一把。']] },
    zd_doctor: { t: 'street', a: 55, go: '搬去扶桑坡，專心採藥', s: [
      ['杏小圃', 'f', '', 't', 30, 'mild', D.folk({ head: 'bun', hand: 'basket', cloth: '#7a8a6a', fem: 1 }), '師父說先看舌頭，再看錢袋。', '藥我包三份，早中晚，別一口氣喝完。', '這包甘草不收錢，你咳得我心慌。'],
      ['葛回春', 'm', '', 'o', 48, 'quiet', D.folk({ head: 'cap', hand: 'book', cloth: '#5a6a5a', beardStyle: 'long' }), '把手放上來。別說話。', '藥方我寫大字，看得懂就好。', '晚上別吹風，記著。']] },
    zd_dianji: { t: 'mid', a: 67, stay: 1, go: '搬到經閣外頭，天天曬太陽', role: '經閣典籍', s: [
      ['陸曉簡', 'f', '', 't', 31, 'quiet', D.folk({ head: 'bun', hand: 'book', cloth: '#5a6a78', fem: 1 }), '老師抄漏的那一行，我替他補上了。', '書怕潮，人也怕潮。進來先擦鞋。', '你要找的那卷，我先替你拿下來。'],
      ['風聽竹', 'm', 'yumin', 'o', 44, 'alert', D.folk({ head: 'futou', build: 'tall', hand: 'book', cloth: '#4a6a6a' }), '書輕，拿得動。別的，你拿。', '哪一架哪一層，問我。別自己翻。', '窗邊有光，你坐那裡看。']] },
    /* 鎮南 */
    coach_nan: { t: 'street', a: 52, go: '回成山村養騾子', s: [
      ['韋小橋', 'm', '', 't', 27, 'mild', N.folk({ head: 'hat', build: 'thin', cloth: '#c89040' }), '師父腿長，上馬不用凳。我要。', '熱天中午不放馬，牠們會中暑。', '水桶那邊涼，先歇。'],
      ['孟歸鞍', 'f', '', 'o', 39, 'frank', N.folk({ head: 'kerchief', cloth: '#b86a4a', fem: 1 }), '我走過四條官道，就這條最熱。', '馬比我會認路，迷了路就放手。', '鞍子給你加了軟墊。']] },
    zn_tong: { t: 'street', a: 58, go: '跟船出海看世面去', s: [
      ['鄔小鏡', 'f', '', 't', 31, 'stingy', N.folk({ head: 'bun', build: 'stout', hand: 'abacus', cloth: '#b8602a', fem: 1 }), '師父擦鏡子不留指紋，我連影子都擦。', '成色差一分，價錢差三分。', '這面照人最好看，留給你。'],
      ['許歸帆', 'm', '', 'k', 29, 'frank', N.folk({ head: 'futou', hand: 'abacus', cloth: '#a87a3a' }), '我叔壓價壓得狠，我壓得客氣一點。', '白天別來，銅燙手。', '你拿來的，我先秤。']] },
    zn_innkeep: { t: 'street', a: 57, stay: 1, go: '就在街口租了間屋，說要夜夜逛夜市', give: { lodge: 'bunk' }, s: [
      ['裴小盞', 'f', '', 'k', 25, 'mild', N.folk({ head: 'bun', build: 'thin', hand: 'ladle', cloth: '#d88050', fem: 1 }), '姨母看碗底，我看客人的鞋底。', '白天的房間掛了兩層簾子，睡得著。', '你的茶渣往上翹，好兆頭。'],
      ['常夜歌', 'm', 'fox', 'o', 40, 'frank', N.folk({ head: 'topknot', hand: 'ladle', cloth: '#9a4a5a' }), '我唱歌難聽，煮飯好吃。', '夜裡回來晚沒關係，門不鎖。', '鍋裡給你留了一碗，還熱著。']] },
    zn_wanshen: { t: 'street', a: 63, go: '回萬神堂幫忙管米倉', s: [
      ['安阿糯', 'f', '', 't', 35, 'mild', N.folk({ head: 'veil', build: 'thin', hand: 'ladle', body: 'robe', cloth: '#d0a860', fem: 1 }), '師父把勺子交給我，說手別抖。', '夜市收攤的人最餓，我留一鍋晚的。', '紅糖我多放了一匙。'],
      ['祝有米', 'f', 'yanhuo', 'o', 44, 'frank', N.folk({ head: 'veil', build: 'stout', hand: 'ladle', body: 'robe', cloth: '#c87a50', fem: 1 }), '火大一點，粥才香！', '沒帶碗也行，我這裡有。', '排到你這裡剛好最稠的。']] },
    zn_v_tang: { t: 'street', a: 66, go: '回老家種桂花', s: [
      ['薛小桂', 'f', 'fox', 'k', 24, 'mild', N.folk({ head: 'bun', hand: 'ladle', cloth: '#e8b040', fem: 1 }), '爺爺賣了四十年，我才頭一年。', '桂花要晾三天，急不得。', '這塊拉得最長，給你。'],
      ['甘如蜜', 'm', '', 't', 33, 'frank', N.folk({ head: 'cap', hand: 'ladle', cloth: '#d89a40' }), '糖會黏牙，黏住了就別說話。', '大人小孩都一塊，不偏心。', '今天的糖色最好，先給你。']] },
    zn_star: { t: 'street', a: 47, go: '調去招搖那邊的分號', s: [
      ['方小算', 'm', '', 't', 26, 'frank', N.folk({ head: 'cap', hand: 'abacus', cloth: '#2f4a7a' }), '掌櫃數燈籠，我數客人。今天多兩個。', '銅鏡往北，藥材往南，記住就會賺。', '這件有瑕疵，我指給你看，便宜算。'],
      ['余望帆', 'f', 'yumin', 'o', 38, 'mild', N.folk({ head: 'bun', hand: 'abacus', cloth: '#3a6a8a', fem: 1 }), '貨重。叫人搬。帳，我來。', '誰的船還沒回來，我都記著。', '你回來就好。']] },
    zn_farmer: { t: 'street', a: 64, go: '跟兒子搬去村尾住', role: '成山村農戶', s: [
      ['杜春犁', 'm', '', 'k', 34, 'mild', N.folk({ head: 'douli', hand: 'hoe', cloth: '#8a7a4a' }), '叔公說種田看三樣：水、土、臉色。', '今年的稻子彎腰彎得早。', '剛摘的菜，泥都還沒乾。'],
      ['藍阿壠', 'f', '', 'o', 37, 'frank', N.folk({ head: 'kerchief', hand: 'hoe', cloth: '#9a6a4a', fem: 1 }), '我從炎州搬來的，這裡的土會冒水，真好。', '蟲子也要吃，我多種一行給牠們。', '來，坐田埂上吃瓜。']] },
    zn_drum: { t: 'street', a: 54, stay: 1, go: '耳朵背了，留在城裡喝茶', s: [
      ['雷小槌', 'm', '', 't', 28, 'hot', N.folk({ head: 'topknot', build: 'stout', hand: 'club', body: 'bare', cloth: '#a8302a', pants: '#2a1a14' }), '師父說鼓要打在心跳中間！', '台上歸台上，下了台都是朋友！', '你上台那天，我打重一點！'],
      ['樊三通', 'f', 'yanhuo', 'o', 36, 'frank', N.folk({ head: 'bun', build: 'stout', hand: 'club', body: 'short', cloth: '#b84a2a', pants: '#2a1a14', fem: 1 }), '頭一通叫人，第二通叫膽，第三通開打！', '鼓皮怕潮，雨天我抱著睡。', '聽見沒？剛那段是給你的！']] },
    zn_shiling: { t: 'mid', a: 53, stay: 1, go: '說往後白天要好好睡覺', s: [
      ['花時雨', 'f', 'fox', 't', 30, 'frank', N.silk({ head: 'bun', hand: 'lantern', cloth: '#9a3a5a', fem: 1, hairpin: 1 }), '冊子上三百攤，我背了兩百九。', '燈沒掛好的攤子，不准開張。', '靠橋那邊今晚熱鬧，先去。'],
      ['許更深', 'm', '', 'k', 35, 'alert', N.silk({ head: 'futou', build: 'thin', hand: 'book', cloth: '#5a3a6a' }), '姑母睡得少，我也是。家裡傳的。', '攤位過線一寸，我就拿尺來。', '有人坑你，報攤號給我。']] },
    zn_huoqi: { t: 'mid', a: 60, stay: 1, go: '搬到營外，替街坊磨剪刀', s: [
      ['焦小錘', 'f', 'yanhuo', 't', 32, 'hot', N.zq({ head: 'band', body: 'apron', hand: 'hammer', cloth: '#6a2e24', fem: 1 }), '師父說試炮要退十步，我退十二步！', '火藥別靠近我的頭髮。笑什麼，真的！', '這把我磨過三遍，你拿著順手！'],
      ['季冷鋒', 'm', 'qigong', 'o', 43, 'quiet', N.zq({ head: 'cap', body: 'apron', build: 'thin', hand: 'hammer', cloth: '#4a3a34' }), '榫口差一分，炮就歪一丈。', '三隻眼輪流歇，這樣不累。', '你那把，我順手校正了。']] }
  };
})();
// 後來的人告老去哪（開局那三十位各有各的，寫在表裡）
const YHO_GO = ['回鄉下種田', '跟家人搬去海邊', '調去別的鎮', '回老家開小店', '去跑商隊看看天下'];
// 告老留在城裡的人坐的地方（街邊的空地，四周走得過去）、碑立的地方（各城義莊旁的空地）
const YHO_SIT = { zhenbei: [[47, 47], [50, 47]], zhendong: [[51, 53], [54, 53]], zhennan: [[37, 45], [41, 45]] };
const YHO_TOMB = {
  zhenbei: [[84, 43], [86, 43], [84, 45], [86, 45], [84, 47], [86, 47]],
  zhendong: [[44, 67], [46, 67], [48, 67], [44, 65], [46, 65], [48, 65]],
  zhennan: [[10, 49], [12, 49], [14, 49], [16, 49], [10, 51], [14, 51]]
};
const YHO_EXSAY = [
  ['閒下來才知道，這條街有多少聲音。', '年輕人做得比我好。別告訴他。', '茶要慢慢喝。以前哪有這個命。'],
  ['手還會癢，路過都忍不住看兩眼。', '今天太陽好，坐一會再走吧。', '不用趕時辰的日子，頭幾天還真睡不著。']
];

/* ---------- 掛上職位 ---------- */
const YHO_ORD = Object.fromEntries(YHO_TOWNS.map(t => [t, Object.keys(YHO).filter(id => DEF[id].map === t)]));
const YHO_FACE = {};
// 薛陸程是狐民：換人的職位不進 XO_FOLK（race_folk.js 的規矩），種族在這裡給
xoSet('zn_v_tang', 'fox');
for (const id in YHO) {
  const Y = YHO[id], d = DEF[id];
  // fixed：這些人不算進後巷那一線挑人的名單
  SHL_DATA.SEATS['seat_' + id] = { fixed: true, title: d.role, tier: Y.t, succession: 'out', ageBand: [Y.a, Y.a], faction: Y.fac || null, relGive: Y.give || null };
  seatAdd(d, d.map); YHO_FACE[id] = d.n;
}
Object.assign(NPC_STR.ev, { retire: '交棒離任' });
const yhoSt = (id) => S.npc && S.npc.seats[id];
// 這個位子是不是已經換過人
const yhoNew = (id) => { const st = YHO[id] && yhoSt(id), p = st && (st.p || st.last); return !!(p && p.n); };
const yhoS = () => { const X = S.yho || (S.yho = {}); for (const k of ['tomb', 'nw']) if (!X[k]) X[k] = {}; if (!X.ex) X.ex = []; return X; };
// 人事頁列哪幾座城：去過的才列
const yhoSeen = () => YHO_TOWNS.filter(t => mapId() === t || (S.maps && S.maps[t]));
const yhoLeft = (id) => { const st = yhoSt(id); return st && st.p && st.ret ? st.ret - day() : 1e9; };
const yhoTag = (id) => (YHO[id] && yhoLeft(id) <= YHO_N.TELL ? '・快交棒了' : '');

/* ---------- 學徒與告老的人：每城一個學徒、兩個座位，樣子照存檔換 ---------- */
const YHO_SLOT = { ap: ['我先看著學。', '你是師父的熟人，我記住了。'], ex0: ['坐著看人來人往，也好。', '你來啦。坐，茶我請。'], ex1: ['腿腳還行，就是愛坐。', '這邊曬得到太陽，你也來坐。'] };
for (const t of YHO_TOWNS) for (const k of ['ap', 'ex0', 'ex1']) {
  const id = `yho_${t}_${k}`, at = k === 'ap' ? DEF[YHO_ORD[t][0]].pos : YHO_SIT[t][+k[2]];
  DEF[id] = { id, n: k === 'ap' ? '學徒' : '老街坊', role: k === 'ap' ? '學徒' : '退下來的・茶客', job: 'drifter', temper: 'mild', lvl: 3, per: 4, map: t, lookAsIs: 1,
    look: { head: k === 'ap' ? 'short' : 'beard', hair: '#8a8278', skin: 1, body: 'tunic', cloth: '#6a6a5a', pants: '#3a3a3a', build: k === 'ex1' ? 'stoop' : 'thin', hand: k === 'ap' ? 'broom' : 'fan' },
    pos: at.slice(), sched: [[0, at[0], at[1], 0]], lines: [YHO_SLOT[k][0]], warm: [YHO_SLOT[k][1]] };
}
// 正在學的那一位接哪個位子（一座城一次一個）
const yhoLearn = (t) => YHO_ORD[t].find(id => yhoLeft(id) <= YHO_N.LEARN) || null;
const YHO_BASE = {};
for (const id in DEF) if (YHO_TOWNS.includes(DEF[id].map) && !/^yho_/.test(id)) YHO_BASE[id] = { l: DEF[id].lines, w: DEF[id].warm };
const YHO_DUO = CHAT_DUO.slice();
let YHO_GONE = [];
const yhoOld = (s) => YHO_GONE.some(n => String(s).includes(n));
// DEF 換好人之後：族別、職稱、學徒與告老的人；別人的閒話裡提到已經離任的人名的那幾句先收起來
// shortcut: 只收提到全名的；心事、差事的固定文字還會提到開局那一位，要改成讀 DEF[id].n 時再換
function yhoApply() {
  YHO_GONE = Object.keys(YHO).filter(yhoNew).map(id => YHO_FACE[id]);
  for (const id in YHO_BASE) {
    const d = DEF[id], b = YHO_BASE[id]; if (!d || yhoNew(id)) continue;
    const L = b.l && b.l.filter(s => !yhoOld(s)); d.lines = L && L.length ? L : b.l;
    const W = b.w && b.w.filter(s => !yhoOld(s)); if (b.w) d.warm = W.length ? W : b.w;
  }
  CHAT_DUO.length = 0; CHAT_DUO.push(...YHO_DUO.filter(([, a, b, w]) => !yhoOld(a) && !yhoOld(b) && !(w && String(w).split('>').some(yhoNew))));
  for (const id in YHO) {
    const p = yhoNew(id) && yhoSt(id).p; if (!p) continue; const d = DEF[id];
    d.warm = p.warm || p.lines; if (p.look.race) d.race = p.look.race; else delete d.race; if (YHO[id].role) d.role = YHO[id].role;
  }
  for (const t of YHO_TOWNS) {
    const id = yhoLearn(t);
    if (id) {
      const p = yhoNext(id), d = DEF[id], R = p.rel === 'o' ? ['剛到，先跟著看幾天。', '這裡的規矩跟我們那邊不一樣，我都記下來。'] : ['我在學。看著簡單，做起來不簡單。', '過幾天就換我了，手心都是汗。'];
      Object.assign(DEF[`yho_${t}_ap`], { n: p.n, role: '學著接' + NPC_BASE[id].role, job: d.job, look: p.look, race: p.look.race || '', temper: p.temper, lines: R, warm: [p.warm[0]], sched: d.sched.map(([h, x, y, r]) => [h, x, y, r + 2]), pos: d.pos, bed: d.bed, sleep: d.sleep });
    }
  }
  for (const o of (S.yho && S.yho.ex) || []) {
    const d = DEF[`yho_${o.t}_ex${o.i}`]; Object.assign(d, { n: o.n, role: `退下來的${o.role}・茶客`, look: o.look, race: o.look.race || '', temper: o.temper, lines: YHO_EXSAY[o.i], warm: [YHO_SLOT['ex' + o.i][1]] });
  }
}
{ const F0 = seatApply; seatApply = function () { F0(); yhoApply(); }; }

/* ---------- 接班的人 ---------- */
const yhoR = (id, g, i) => wr('yho:' + id, g, i);
// 表上兩位之後的：照這個位子原本的穿著，換頭、身形、顏色，同城同行裡輪廓不重複；大人，成年才接
function yhoGen(id, g) {
  const b = NPC_BASE[id], t = b.map, r = (i) => yhoR(id, g, i), f = /[娘婆]/.test(b.role) || r(1) < .5, sex = f ? 'f' : 'm';
  const heads = f ? ['bun', 'braid', 'kerchief', 'pony', 'long'] : ['band', 'cap', 'topknot', 'hat', 'short'], builds = ['', 'thin', 'stout', 'tall'], sil = (l) => [l.head, l.build || '', l.hand || '', l.back || ''].join('/');
  const role = YHO[id].role || b.role, L0 = b.look, used = new Set(Object.values(DEF).filter(d => d.look && !d.look.spr && lwRegion(d) === t && lwOcc(d) === lwOcc(b)).map(d => sil(d.look)));
  const race = r(2) < .25 ? XO_MIX[t][Math.floor(r(3) * XO_MIX[t].length)] : '', rel = ['t', 't', 'k', 'o'][Math.floor(r(4) * 4)];
  const look = { hair: pickAt(NPC_HAIRS, r(5)), skin: Math.floor(r(6) * 3), body: L0.body, cloth: shade(L0.cloth, .8 + r(7) * .5), pants: L0.pants, hand: L0.hand, back: L0.back };
  if (L0.trim) look.trim = L0.trim; if (L0.hat) look.hat = L0.hat; if (f) look.fem = 1; if (race) look.race = race; if (t === 'zhenbei') look.blush = 1;
  for (let i = 0, j = Math.floor(r(8) * 20); i < 20; i++) { const k = (j + i * 7) % 20; look.head = heads[k % 5]; look.build = builds[k / 5 | 0]; if (!used.has(sil(look))) break; }
  let n = ''; for (let i = 0; i < 40; i++) { n = NPC_GEN.nameOf(`${id}#yho${g}#${i}#${wseed()}`, b.job, sex, 0, rel === 'k' ? surOf(DEF[id].n) : null); if (n.length <= 5 && lwOcc(Object.assign({}, b, { n, role })) === lwOcc(b)) break; }
  const temper = pickAt(SHL_DATA.FOLK.TEMPERS, r(9)), L = NPC_GEN.folkLines(b.job, temper);
  return [n, sex, race, rel, 28 + Math.floor(r(10) * 16), temper, look, L[0], L[1 % L.length], L[2 % L.length]];
}
const pickAt = (A, u) => A[Math.min(A.length - 1, Math.floor(u * A.length))];
// 說好要接的那個人（先定下來，學徒站在旁邊時就是他）
function yhoNext(id) {
  const st = yhoSt(id); if (st.nx) return st.nx;
  const g = st.g || 0, r = YHO[id].s[g] || yhoGen(id, g), [n, sex, race, rel, age, temper, look, a, b, w] = r;
  return (st.nx = { pid: S.npc.next++, n, sex, look: Object.assign({}, look, race && { race }), temper, lines: [a, b], warm: [w], rel, born: day() - age * YEAR - Math.floor(yhoR(id, g, 0) * YEAR) });
}
{ const F0 = newPerson; newPerson = function (id, sur) {
  if (!YHO[id] || !yhoSt(id)) return F0(id, sur);
  const st = yhoSt(id), p = yhoNext(id); delete st.nx; st.g = (st.g || 0) + 1; return p;
}; }

/* ---------- 日子 ---------- */
// 同一座城的交棒隔開
function yhoRetDay(id, d) {
  const o = YHO_ORD[NPC_BASE[id].map].filter(k => k !== id).map(k => (yhoSt(k) || {}).ret).filter(Boolean);
  while (o.some(x => Math.abs(x - d) < YHO_N.GAP)) d++;
  return d;
}
// 新局、舊存檔第一次讀到：從今天起算
{ const F0 = npcFix; npcFix = function () {
  F0(); YHO_TOWNS.forEach((t, ti) => YHO_ORD[t].forEach((id, i) => {
    const st = yhoSt(id); if (st.y) return; st.y = 1;
    if (st.p && !st.p.n) st.p.born = day() - YHO[id].a * YEAR - Math.floor(wr('age:' + id, 0, 1) * YEAR);
    st.ret = yhoRetDay(id, day() + YHO_N.FIRST + ti * 12 + i * YHO_N.EVERY);
  }));
  YHO_K = ''; yhoApply();
}; }
// 前任的心事跟著他走了，接的人不接著說
{ const F0 = htCur; htCur = function (def) { return yhoNew(def) ? null : F0(def); }; }
{ const F0 = seatFill; seatFill = function (id) {
  F0(id); if (!YHO[id]) return;
  const T = YHO_N.TERM, st = yhoSt(id); st.ret = yhoRetDay(id, day() + T[0] + Math.floor(yhoR(id, st.g || 0, 11) * (T[1] - T[0])));
  if (S.heart) delete S.heart[id];
  yhoApply();
}; }
// 還走不開：你聽了他的心事還沒了結、別人的心事要你帶話給他、他正跟著你、正在跟你動手
function yhoHold(id) {
  const e = seatEnt(id); if (e && !e.dead && (e.follow || e.down || e.st === 'h')) return true;
  return heartSt(id) === 'wait' || Object.keys(htS()).some(k => { const c = htCur(k); return c && c.s && c.H.want.tell === id; });
}
function yhoTomb(t, g) { const T = yhoS().tomb, L = T[t] || (T[t] = []); L.push(g); if (L.length > YHO_TOMB[t].length) L.shift(); }
function yhoRetire(id) {
  const b = NPC_BASE[id], t = b.map, st = yhoSt(id), X = yhoS(), e = seatEnt(id), aff = e ? e.aff || 0 : 0, g = st.g || 0, d = DEF[id];
  const o = { n: d.n, role: b.role, look: d.look, temper: temperKey(d), born: st.p.born }, first = !st.p.n;
  const slot = [0, 1].find(i => !X.ex.some(x => x.t === t && x.i === i)), stay = slot !== undefined && (first ? !!YHO[id].stay : yhoR(id, g, 12) < YHO_N.STAY);
  const go = first ? YHO[id].go : stay ? '還住在城裡' : pickAt(YHO_GO, yhoR(id, g, 13));
  // 留下來的人至少再過兩年，活到七十上下
  if (stay) X.ex.push(Object.assign(o, { t, i: slot, aff, end: Math.max(day() + 2 * YEAR, o.born + (68 + Math.floor(yhoR(id, g, 14) * 10)) * YEAR) }));
  seatLeave(id, 'retire');
  const p = yhoSt(id).p, ne = seatEnt(id); if (ne) ne.aff = Math.min(YHO_N.AFF[1], Math.trunc(aff * YHO_N.AFF[0]));
  X.nw[t] = { d: day(), id, o: o.n, n: p.n, role: b.role, stay: stay ? 1 : 0, go };
  if (mapId() === t && !P._away) { log(`【${townName(t)}】${b.role}${o.n}交了棒，${go}。接手的是${YHO_REL[p.rel]}${p.n}。`, 'sys'); if (typeof facBanner === 'function') facBanner(`${b.role}換人`, 'town'); }
}
// 每天一次，三座城一起算（人在哪張圖都算；同一天叫幾次都只做一次）
function yhoDawn() {
  if (!S.npc) return; const X = yhoS(), d = day(); if (X.d === d) return; X.d = d;
  for (const t of YHO_TOWNS) {
    let did = false;
    for (const id of YHO_ORD[t]) {
      const st = yhoSt(id);
      if (!st.p) { if (!(st.until > d)) seatFill(id); continue; }
      if (st.ret > d) continue;
      // 一座城一天只換一位；走不開的延後
      if (did || yhoHold(id)) { st.ret = yhoRetDay(id, d + YHO_N.WAIT); continue; }
      yhoRetire(id); did = true;
    }
  }
  for (const o of X.ex.filter(o => o.end <= d)) {
    X.ex.splice(X.ex.indexOf(o), 1); const seat = '前任' + o.role;
    S.npc.chron.push({ d, n: o.n, seat, ev: 'death', cause: 'long', town: o.t }); if (S.npc.chron.length > NPCD.CHRON_KEEP) S.npc.chron.shift();
    yhoTomb(o.t, { n: o.n, seat, born: o.born, died: d, cause: 'long' });
    if (mapId() === o.t && !P._away) log(`【${townName(o.t)}】${seat}${o.n}壽終了，碑立在義莊旁。`, 'sys');
  }
  yhoApply(); YHO_K = '';
}
NPC_STR.cause.long = '壽終';
{ const F0 = dawn; dawn = function () { const r = F0.apply(this, arguments); yhoDawn(); return r; }; }
// 三座城不擲每天的生老病死
{ const F0 = npcDawn; npcDawn = function (town) { if (!YHO_TOWNS.includes(town)) return F0(town); }; }
// 出了事的人也在當地立碑
{ const F0 = seatLeave; seatLeave = function (id, why, cause) {
  const had = YHO[id] && yhoSt(id).p; F0(id, why, cause); if (!had || why !== 'death') return;
  const G = S.npc.graves; yhoTomb(NPC_BASE[id].map, G[G.length - 1]);
}; }
// 學徒、告老的人死在你手上：學徒換下一位、交棒延後；告老的人立碑
KILL_HOOKS.push((e) => {
  const m = /^yho_(\w+)_(ap|ex(\d))$/.exec(e.def || ''); if (!m) return; const t = m[1], d = DEF[e.def];
  if (m[2] === 'ap') { const id = yhoLearn(t); if (!id) return; const st = yhoSt(id); delete st.nx; st.g = (st.g || 0) + 1; st.ret = yhoRetDay(id, day() + YHO_N.WAIT * 2); return; }
  const X = yhoS(), i = X.ex.findIndex(o => o.t === t && o.i === +m[3]); if (i < 0) return; const o = X.ex.splice(i, 1)[0];
  yhoTomb(t, { n: o.n, seat: '前任' + o.role, born: o.born, died: day(), cause: 'player' });
});

/* ---------- 擺上地圖：碑、學徒、告老的人（render.js 每格叫 npcSync） ---------- */
Object.assign(O, { YHO_STELE: 9450 });
ODEF[O.YHO_STELE] = { n: '石碑', b: true, s: false, l: 0, t: '', mini: '#b8b4a4',
  use(x, y) { const g = yhoStele(x, y); UI.info('石碑', g ? graveText(g) : '碑上的字看不清了。'); }, hint() { return { how: '撞上去', act: '讀碑', t: '', st: '', off: false }; } };
const yhoStele = (x, y) => { const t = mapId(), i = (YHO_TOMB[t] || []).findIndex(c => c[0] === x && c[1] === y); return i < 0 ? null : ((yhoS().tomb[t] || [])[i] || null); };
// 小石碑：圓頭青石、碑面兩行字，腳邊一叢草、兩朵小花
ddDef('YHO_STELE', (g, v) => {
  const T = ramp('#a4a89c'), G = ramp('#6a9a52'); ccSh(g, 1, 21, 14);
  ccL(g, (q) => { ddBall(q, 8, 7, 5, 4.4, T); ddBox(q, 3, 6, 10, 13, T, 0); ddBox(q, 2, 18, 12, 4, CCT.st, 1); });
  for (const x of [6, 9]) for (let y = 7; y < 16; y += 2) R(g, T[0], x, y, y % 4 === 3 ? 2 : 1, 1);
  ccL(g, (q) => { ddBall(q, 2.6, 21, 2.2, 1.5, G); ddBall(q, 13.4, 21.2, 2, 1.3, G); });
  ddFlower(g, v ? 11 : 1, 17, v ? '#f4a8b8' : '#f4f0e6'); ddFlower(g, v ? 2 : 12, 18, v ? '#f4f0e6' : '#f4c8e0');
});
let YHO_K = '';
function yhoSync() {
  const t = S && S.npc && P ? mapId() : ''; if (!YHO_TOWNS.includes(t)) return;
  if (!OBJSPR[O.YHO_STELE]) defObj(O.YHO_STELE, 16, 24, 2, 1, DDD.YHO_STELE);
  const n = ((S.yho && S.yho.tomb[t]) || []).length;
  YHO_TOMB[t].forEach(([x, y], i) => {
    const k = K(x, y);
    if (i >= n) { if (OB[k] === O.YHO_STELE) OB[k] = 0; } else if (!OB[k] && !entAt(x, y) && !(P.x === x && P.y === y)) { OB[k] = O.YHO_STELE; OVAR[k] = i & 1; }
  });
  const key = t + '|' + S.t + '|' + S.ents.length; if (key === YHO_K) return; YHO_K = key;
  const h = hour(), ap = yhoLearn(t), want = { ap: ap && seatEnt(ap) && !seatEnt(ap).dead ? seatEnt(ap) : null };
  for (const i of [0, 1]) { const o = h >= 8 && h < 19 && S.yho && S.yho.ex.find(o => o.t === t && o.i === i); want['ex' + i] = o ? { x: YHO_SIT[t][i][0], y: YHO_SIT[t][i][1], aff: o.aff } : null; }
  for (const k in want) {
    const id = `yho_${t}_${k}`, i = S.ents.findIndex(e => e.def === id), e = S.ents[i], w = want[k];
    // 名字對不上（換了一位）也重來；收攤的在你眼前先不收
    if (e && (!w || e.yhn !== DEF[id].n) && !(k !== 'ap' && w === null && !e.dead && !P._away && S.yho.ex.some(o => `yho_${o.t}_ex${o.i}` === id) && mdist(e, P) <= 12)) S.ents.splice(i, 1);
    else if (e) continue;
    if (!w) continue;
    const m = mkNpc(DEF[id]); m.yhn = DEF[id].n; if (w.aff > 0 && k !== 'ap') m.aff = w.aff; refreshBag(m); placeNear(m, w.x, w.y); S.ents.push(m);
  }
}
{ const F0 = npcSync; npcSync = function () { F0(); yhoSync(); }; }

/* ---------- 說的話 ---------- */
// 街坊提起這座城最近的換人、快交棒的人
function yhoTalk(t, e) {
  const L = [], w = S.yho && S.yho.nw[t], id = YHO_ORD[t].find(k => yhoLeft(k) <= YHO_N.TELL);
  if (w && day() - w.d <= YHO_N.NEWS && e.def !== w.id && yhoSt(w.id).p) {
    L.push(`${w.role}換人了，接手的叫${w.n}。`, `新來的${w.n}？看著挺踏實。`, w.stay ? `${w.o}現在天天坐著喝茶，可享福了。` : `${w.o}走的那天，好些人去送。`);
  }
  if (id && e.def !== id) { const n = DEF[id].n; L.push(`聽說${n}做完這一季就不做了。`); if (yhoLeft(id) <= YHO_N.LEARN) L.push(`${n}身邊那位，就是要接手的人。`); }
  return L;
}
const yhoBye = (id) => ['做完這一季，我就不做了。', `往後的事，我都教給${yhoNext(id).n}了。`];
{ const F0 = lnLines; lnLines = function (e, c) {
  const id = e.def, t = DEF[id] && DEF[id].map, nw = yhoNew(id), np = LN_NP[id];
  // 換了人：前任自己的情境話收起來，說行當、性情、地方的話
  let L; if (nw && np) { delete LN_NP[id]; try { L = F0.apply(this, arguments); } finally { LN_NP[id] = np; } } else L = F0.apply(this, arguments);
  if (!YHO_TOWNS.includes(t)) return L;
  if (YHO_GONE.length) L = L.filter(x => !yhoOld(x.raw));
  if (P.wanted || P.karma <= -30 || lnKid(e) || lnMute(e)) return L;
  const X = YHO[id] && yhoLeft(id) <= YHO_N.TELL ? yhoBye(id) : /^yho_/.test(id) ? [] : yhoTalk(t, e), last = LN_LAST.get(e);
  const w = Math.max(1, Math.round(L.reduce((n, x) => n + x.w, 0) * .3 / Math.max(1, X.length)));
  return L.concat(X.filter(s => s !== last).map(s => ({ s, raw: s, w, ctx: 1 })));
}; }
// 開口第一句：快交棒的先說一聲；新任的先報名字（前任交代過的事在 ties_out.js）
{ const F0 = greetLine; greetLine = function (e) {
  const l = F0(e), id = e.def; if (!YHO[id] || P.wanted || P.karma <= -30 || !yhoSt(id) || !yhoSt(id).p) return l;
  const st = yhoSt(id), p = st.p;
  if (p.n && !p.hi) { p.hi = 1; return (typeof yhoHello === 'function' && yhoHello(id)) || `我是新接手的${NPC_BASE[id].role}，${p.n}。往後多關照。`; }
  if (st.ret - day() <= YHO_N.TELL && st.told !== st.ret) { st.told = st.ret; return `做完這一季，我就不做了。${yhoNew(id) ? '' : YHO[id].stay ? '往後就在城裡歇著，看得到我的。' : `之後要${YHO[id].go}。`}`; }
  return l;
}; }
