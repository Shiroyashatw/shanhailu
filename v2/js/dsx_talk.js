'use strict';
/* 第 36 批 VD 東山的人：情境話（LN_NP）、當地的話（LN_REG）、一搭一唱（CHAT_DUO）、各區的事的結局怎麼被人說起。
 * 東山的口氣：人人嘴上掛著神，掛的不是同一位。廟群的人說是哪位神管的、萬神堂的人說哪位都行、青龍的兵說上頭有令、讀書人去翻經。
 * 每個人想好的四樣（在乎什麼／怎麼說話／怎麼看你，熟了之後／跟誰有關係）：
 * —— 廢廟群（老規矩：月份、供品、忌口）
 *   練繡月 ds_tea   驛路通不通、往來簿／見怪不怪，愛拿「上個月還有…」比／當客人；熟了留鋪、講別的客人的閒話／牛馳（嫌他只跟馬說話）、姜馬幫（她爹的馬鞍）
 *   潘駝鈴 ds_bamboo 全東山最便宜的名號／每句報價比價／巴結買主；熟了偷留好箭／楊汀洲（嫌竹子歪，楊罵他摳）
 *   楊汀洲 ds_cutter 竹子開花那年的饑荒／粗、短、吼／嫌外人踩筍；熟了教你挖筍／潘駝鈴、小杏林
 *   曹松 ds_master   祖傳的香方不改／講分寸、幾錢幾分／當學生考你；熟了抱怨徒弟、說出他改過方子的事／夏侯梅溪（嫌她手重）
 *   夏侯梅溪 ds_appr  想試新配方／結巴、「師父說」後面小聲加自己的意見／怕生又好奇外地的香；熟了偷給你聞她的香／曹松（嫌方子不改）
 *   東方小河 ds_head  月份不能錯、三座沒人管的廟／四平八穩、兩面都說／客氣；熟了託你照看廟、說出不能說的話／魏誠（廟門）、東方萱（堂嬸）
 *   解阿麥 ds_sweeper 每天掃了幾座／只報數字與做了什麼／不理人；熟了告訴你哪塊磚鬆／東方小河（話長）、東方萱（送餅）
 *   東方萱 ds_oldwife 寅月生的兒子在鎮東屯田／把神當親戚數落、忘事／當能託事的後生；熟了叫你孩子、塞餅／程戈（兒子）、東方小河、曾硯月
 *   一般：曾硯月（嘴上敬神、心裡算餅）、牛馳（只跟馬說真話）、吳肅（上頭有令，心裡想開廟）、岳甲（問路記人）；守卡的孔勝（搬石頭搬到腰痠）；小杏林（孩子）
 * —— 扶桑坡（口音最雜：每個難民說回不去的家鄉；萬神堂的人溫和、忙、話被打斷）
 *   石延年 fsg_elder 誰都收，粥夠不夠到月底／「先…再說」、話被打斷／當搭把手的人；熟了說撐不住／盧四娘（她算他收）、顏福兒（借的書）
 *   盧四娘 fsg_grain 一袋米四十碗／全是數字、碗、袋／你是一張嘴；熟了把你記在「進」那欄／石延年、阿嬤（舀太滿）、老盧頭（她叔）
 *   葉蘅 fsg_doc     十一個人六張床／醫者的命令句／當病人或幫手；熟了叫你按腿、說真話／韓直（背得太多）、梅河（捎藥）
 *   韓直 fsg_team    坡下還沒背回來的人／吼、用「趟」算／當人手；熟了叫兄弟／葉蘅、小滿
 *   阿嬤 fsg_porridge 那鍋三年沒停火的粥／叫人吃、拿粥的稠稀比人／當餓著的孩子；熟了留鍋巴／柴老漢、盧四娘、尤柔（徒弟）
 *   阿竹 fsg_scribe  偷偷替沒名字的神取名／小聲、「如果」、講字／怕你看見牌子；熟了給你看名字／石延年（怕他知道）、石頭
 *   溫先生 fsg_mole  在等一個人／風涼話，句句帶刺偏偏在理／打量你；熟了刺少一點、說出在等人／石延年（笑他收人）、石頭
 *   柴老漢 fsg_old   北邊的路通了沒／「俺們單狐」、雪、松明，話少／問你北邊；熟了教你辨雪／阿嬤、練繡月
 *   一般：善兒（規矩，短句）、紅姑（青丘的紅葉、丈夫在救苦隊）、石頭（杜父廟的石頭）、桑嫂（同情難民又心疼桑葉）、老盧頭（繅絲、四丫頭）、小滿（跑擔架）；
 *         祁小山（站崗想喝粥）；排隊的喬二（灰窯原的一窯碗）、穆三嫂（炎州稻種）、梁婆（鎮西的孫子）、雷大柱（招搖的海）、豆子（孩子）
 * —— 鎮東城（比鎮北鬆、比鎮南靜；兵像讀書人，屯田的兵懂稻子）
 *   葉蒼梧 zd_general 牆上的字／引經、短、停頓／看你讀不讀碑；熟了說出他的疑／顏福兒（老師）、魏誠
 *   連定北 zd_tunwei  今年新稻的味／拿稻子比一切／當人手；熟了請你嚐新米、說寧可種田／呂東市（壓價）、程戈
 *   顏福兒 zd_dianji  借出去三年的書／把人當書看：缺頁、批註、錯字／考你；熟了替你批一句／石延年、葉蒼梧
 *   魏誠 zd_duwei     拜裂教混進廟／公文腔、條列、上頭有令／防著；熟了說私話、託你說軟話／東方小河、吳肅
 *   呂東市 zd_quarter 軍費一文掰兩半／「不在冊上」／當要錢的；熟了偷偷不記帳／連定北、姜馬幫（青團錢）
 *   姜馬幫 zd_innkeep 客人的腳與鞋／馬幫行話、一站一站、嘮叨／當客人；熟了補鞋、灶隨你用／呂東市（房錢）、練繡月（馬鞍）
 *   歐陽財 zd_fisher  水位與水府口咬網的東西／自嘲名字、看樁子報水位／懶得理；熟了告訴你魚情／簡月兒（井水換魚頭）
 *   甄貨通 zd_tea     雲霧茶的成色、鬥茶／嘴利、搶話、評人／拉你喝茶；熟了說竅門／宮衡（評茶的，沒誇過她）
 *   一般：駱珠玉、譚菲、梅河（葉蘅）、尤柔（阿嬤）、莘阿福、簡月兒（歐陽財）、夏儉、姚序、程戈（東方萱的兒子）、賴恪勤；守門巡街的各帶一個小毛病；小粿仔（孩子）；
 *         鬥茶四張嘴：蔡五斗（鹽商）、閔硯（書生）、杭守一（萬神教老茶頭）、宮衡（評茶）
 * 存檔：沒有新的；各事的結局讀 dsx_evt.js 記下的（S.dsx.ev、xqMem）。 */

/* ---------- 各事過後怎麼說：照結局分（getter，掛在 LN_NP／LN_REG 的 revt.<id>.post） ---------- */
// 最近一回的那件事、那一回記下的作為
const dsxPostOf = (id) => { const e = typeof dsxLast === 'function' && S && dsxLast(id); return e ? { e, r: dsxEv(e) } : null; };
const DSX_POST = {
  dsx_idolgo: () => { const x = dsxPostOf('dsx_idolgo'); return !x ? '' : x.r.res === 'ds' ? 'ds' : x.r.res === 'ws' ? 'ws' : 'go'; },
  dsx_flood: () => { const x = dsxPostOf('dsx_flood'); return !x ? '' : fldBroke(x.e) ? 'broke' : 'held'; },
  dsx_xiangqi: () => (S && S.dsx && S.dsx.xqMem === 'bad' ? 'bad' : 'good')
};
// book[key] 變成照結局挑的話：o = { 結局: 'a|b' }
// key：另給挑法（例：扶桑坡的人看你大水時有沒有來幫忙）
function dsxPost(book, id, o, key) {
  const B = lnBook(Object.assign({}, o));
  Object.defineProperty(book, `revt.${id}.post`, { get: () => B[(key || DSX_POST[id])()] || B.go || B.held || B.good || null, enumerable: true, configurable: true });
}
// 大水時你在扶桑坡幫過哪樣（搬棚 shed、醫棚 doc、下溝 ditch）
const dsxFldHelp = (k) => () => { const x = dsxPostOf('dsx_flood'); return !x ? '' : (x.r.fsg || {})[k] ? 'helped' : fldBroke(x.e) ? 'broke' : 'held'; };

/* ---------- 各圖、全區的話（份量比個人的低一級） ---------- */
Object.assign(LN_REG, {
  dongshan: lnBook({
    'revt.pre': '這兩天東山要出事，霧裡的鳥都不叫了。', 'revt.post': '事過去了。廟裡的香，又照常點了。',
    'wx.rain': '東山的雨，一下就是三天。|雨天，廟簷底下都是躲雨的。', 'wx.fog': '霧貼著山腰，三步外就看不見人。',
    'wx.thunder': '打雷了。不知道是哪位神在發脾氣。', 'wx.downpour': '雨大得像有人往下倒，溝都滿了。'
  }),
  miaoqun: lnBook({
    spring: '寅卯辰，春天這三位神輪著上香。|春筍冒頭了，竹山村家家在挖筍。', summer: '巳午未，夏天這三位脾氣都燥。|夏天香草長得快，祭品坊忙不過來。',
    autumn: '秋天輪到申酉戌，供果要多備幾樣。|秋天的霧最濃，廟群一片白。', winter: '冬天亥子丑，供品要熱的。|下雪了，沒人管的廟塌得更快。',
    'revt.dsx_idolgo.pre': '這兩夜，沒人管的廟裡有石頭磨地的聲音。', 'revt.dsx_idolgo.on': '聽說了嗎？有一尊神像自己走了。|那座廟的座空了，誰也不敢去看。',
    'revt.dsx_flood.on': '鎮東那邊淹水了，往東的人都折回驛上。', 'revt.dsx_xiangqi.on': '香期，往扶桑坡的香客從驛上排過去。',
    'fest.dsx_lunzhi.pre': '輪值神祭快到了，祭餅要先訂。', 'fest.dsx_lunzhi.on': '輪值神祭，今天那座廟掛紅燈籠。|今天上香，月份對的神都在。',
    'wx.rainStop': '雨停了，廟牆根冒出一圈香蕈。', dawn: '天剛亮，總壇的鐘響了三下。'
  }),
  fusang: lnBook({
    spring: '春天桑芽冒了，盧其村的蠶要出來了。|開春了，北邊來的人說路還凍著。', summer: '夏天桑葚熟了，坡上的孩子嘴都是紫的。|熱天粥棚邊蒼蠅多，阿嬤拿蒲扇趕。',
    autumn: '秋天香客多，坡道上擠得走不動。|秋天了，難民棚要補，冬天快到。', winter: '冬天棚子漏風，粥要多煮兩鍋。|冬天北山來的人最多，是雪把他們趕下來的。',
    'revt.dsx_flood.pre': '連下幾天雨了，坡下的溝要滿了。', 'revt.dsx_flood.on': '坡下的溝滿了水，救苦隊一天出五趟。|大水沖下來的人，醫棚擠到門外了。',
    'revt.dsx_xiangqi.pre': '香期要到了，通鋪的蓆子先曬好。', 'revt.dsx_xiangqi.on': '人好多……粥夠嗎？|香客跟難民擠在一條隊裡。',
    'revt.dsx_idolgo.on': '聽說廢廟群的神像往坡上走來了。', 'fest.dsx_wanshen.on': '萬神大會，坡上點滿了長明燈。', 'wx.rain': '下雨了，難民棚又漏。'
  }),
  zhendong: lnBook({
    spring: '春末梅雨要來了，蓑衣先備好。|春天屯田插秧，兵都下田了。', summer: '梅雨天，衣服晾三天不乾。|夏天渠水滿，矮橋常常淹。',
    autumn: '秋收了，屯田的稻子金黃一片。|秋天雨少，經閣趁晴曬書。', winter: '冬天海風冷，無皋村的船都拉上岸。|冬天城裡安靜，只聽得見鐘。',
    'revt.dsx_flood.pre': '河漲了兩尺，屯田在堆沙包。', 'revt.dsx_flood.on': '河堤要守不住了，能扛的都去扛沙包！|矮橋淹了，走石拱橋。',
    'revt.dsx_idolgo.on': '廢廟群的神像走了，護廟都尉發了一道令。', 'revt.dsx_xiangqi.on': '扶桑坡香期，營裡撥了米送過去。',
    'fest.dsx_shaijing.on': '曬經，經閣前攤滿了書，別踩。', 'wx.rain': '雨天渠水漲，矮橋過不去。', dusk: '昏鐘響了，城門要關了。'
  })
});
dsxPost(LN_REG.miaoqun, 'dsx_idolgo', { ds: '神像抬回座上了，祀社點了一夜的香。', ws: '神像送去萬神堂了，祀社的人臉色難看。', go: '那座廟的座空了，香爐裡還插著舊香。' });
dsxPost(LN_REG.fusang, 'dsx_idolgo', { ds: '廢廟群那尊神像，聽說抬回去了。', ws: '殿裡多了一尊廢廟群來的神像。', go: '廢廟群那尊神像，再也沒人見過。' });
dsxPost(LN_REG.zhendong, 'dsx_flood', { broke: '堤決了一個口，低處的田全泡了。|今年米要貴，堤沒守住。', held: '堤守住了，屯田的兵睡了一整天。' });
dsxPost(LN_REG.fusang, 'dsx_flood', { broke: '鎮東決了堤，坡上又多了一批人。', held: '大水退了，溝裡的泥還沒乾。' });
dsxPost(LN_REG.fusang, 'dsx_xiangqi', { good: '香期那幾天，有人捐了米，粥沒斷。', bad: '香期第三天粥斷了，有人餓暈在坡上。' });

/* ---------- 每個人自己的話 ---------- */
Object.assign(LN_NP, lnBook({
  // ===== 廢廟群 =====
  ds_tea: { 'revt.dsx_flood.on': '鎮東淹了，今天驛上歇了九個躲水的。', 'revt.dsx_idolgo.on': '神像走路？我這驛上什麼都見過，就沒見過這個。',
    'revt.dsx_xiangqi.on': '香期，往扶桑坡的香客全在我這兒打尖。', 'fest.dsx_lunzhi.on': '輪值神祭，驛上的人都上山了，留我看店。',
    'wx.rain': '雨天客人走不了，通鋪又多賺一晚。', 'wx.fog': '霧大，馬不走。牛馳又要跟馬吵了。', dusk: '天黑前不進驛的，多半是睡廟裡了。',
    'you.hurt': '傷成這樣還趕路？我見過比你倔的，都埋了。', 'you.back': '你回來啦，往來簿上隔了好幾頁。',
    spring: '開春路一通，頭一撥來的都是賣鹽的。', winter: '冬天驛上冷清，一天來不到兩個人。',
    'heart.wait': '姜馬幫那邊有回音沒？', 'heart.done': '馬鞍的事了了，往來簿上我劃掉一筆。|姜馬幫那老滑頭，總算認了。' },
  ds_bamboo: { 'revt.dsx_flood.on': '大水沖了鎮東的箭庫，我這箭要漲半兩。', 'revt.dsx_idolgo.on': '神像跑了？廟裡少一尊，香錢也少一份。',
    'revt.dsx_xiangqi.on': '香客不買箭，倒買竹杖，一根一兩。', 'fest.dsx_lunzhi.on': '祭神那天我不收攤，神也要人買東西。',
    'wx.rain': '雨天竹子潮，箭桿要晾三天。', 'wx.wind': '風大箭飄，射不準別怪我的箭。', open: '一早開攤，頭一個買的打九折。',
    'you.armed': '刀收起來，我這攤子禁不起你一揮。', 'you.gear': '這身行頭不便宜吧？箭總捨得買一捆了。',
    spring: '春筍出來了，一斤兩兩，別處買不到這價。', autumn: '秋天竹子最硬，這時候削的箭最耐用。' },
  ds_cutter: { autumn: '從從肉燜筍，一年就等這一鍋。', 'revt.dsx_flood.on': '水淹到鎮東了？竹子吸飽水，今年要爛根。', 'revt.dsx_idolgo.on': '神像愛走就走，又不吃我家的筍。',
    'revt.dsx_xiangqi.on': '香客砍我的竹子做杖，抓到一個罵一個！', 'fest.dsx_lunzhi.on': '祭神？祭完把竹子也供上，求它別開花。',
    'wx.rain': '下雨好，筍子一夜竄一尺。', 'wx.wind': '風大竹子響，聽著像有人在林子裡走。', dawn: '天沒亮就上山，露水裡的筍最嫩。',
    'you.hurt': '流血了還站著？竹葉嚼爛了敷上。', 'you.armed': '那刀砍得了竹子嗎？砍不了別拿出來晃。',
    spring: '春天別進林子亂走，滿地都是筍尖。', summer: '夏天竹子瘋長，一天要砍兩趟。', winter: '冬筍埋在土裡，找不到的就別找了。',
    'heart.wait': '東頭那片竹子……你去看了沒？', 'heart.done': '沒開花。那就還有好幾年太平日子。|筍尖都冒出來了，今年不會餓。' },
  ds_master: { 'revt.dsx_flood.on': '大水一來，香受了潮，一捆燒不到半捆。', 'revt.dsx_idolgo.on': '神像走了，那座廟的香是點還是不點？難辦。',
    'revt.dsx_xiangqi.on': '香期要香三千束，我這坊做不到一半。', 'fest.dsx_lunzhi.on': '輪值神祭用的香，我前一旬就搓好了。',
    'wx.rain': '雨天不曬香。曬了也是白曬。', 'wx.fog': '霧天香煙不散，廟裡嗆，神也嗆。', noon: '正午日頭好，香架子都搬出去曬。',
    'you.gear': '一身新衣裳進坊，沾了香粉可洗不掉。', 'you.sick': '病了就別聞香粉，回去躺著。',
    summer: '夏天香草長得旺，一天採兩回。', autumn: '秋天的香最好，乾、透、不潮。', winter: '冬天香粉結塊，得先放灶邊烘。' },
  ds_appr: { 'revt.dsx_flood.on': '大、大水的話，田裡的香草要泡壞了……', 'revt.dsx_idolgo.on': '神像自己走……是不是嫌我們的香不好？',
    'revt.dsx_xiangqi.on': '香期要的香太多了，我搓到手都脫皮。', 'fest.dsx_lunzhi.on': '祭神那天我捧香盤，手、手不能抖。',
    'wx.rain': '下雨了，我得去收曬香架……又要挨罵。', 'wx.wind': '風大，香灰吹了一屋，師父要罵了。', dusk: '天黑前得把田澆完，不然師父看得出來。',
    'you.hurt': '你、你流血了……香灰能止血，師父說的。', 'you.back': '你回來了……我新試的香，你、你要不要聞？',
    spring: '春天的香草最嫩，搓出來有點甜。', summer: '夏天坊裡悶，香粉黏在臉上。',
    'heart.wait': '薄、薄荷你找到了沒？不急……不急。', 'heart.done': '燒起來是涼的！師父聞了半天沒說話。|師父昨天……偷偷問我加了什麼。' },
  ds_head: { 'revt.dsx_flood.on': '鎮東大水，是辰位龍神的事。祀社替他們多燒一炷。', 'revt.dsx_idolgo.on': '神像離座，說是神的意思，也說是人的意思。',
    'revt.dsx_xiangqi.on': '香客都往萬神堂擠，我們這兒倒清淨。清淨也好。', 'fest.dsx_lunzhi.pre': '輪值神祭快到了，供品三樣先備齊。',
    'fest.dsx_lunzhi.on': '今天輪值的那位，香要先上，話後說。', 'wx.rain': '雨天上香，香頭朝下，別讓雨打熄了。',
    'wx.fog': '霧天神看不清路，廟裡的燈籠要點著。', dawn: '天亮頭一炷香，總壇敲三下鐘。',
    'you.help': '你做的事，祀社記了一筆：{why}。', 'you.armed': '廟前帶兵器，神不怪，祀社的老人家會怪。' },
  ds_sweeper: { 'revt.dsx_flood.on': '水大。曹夕廟的院子積了兩寸水。', 'revt.dsx_idolgo.on': '座空了。灰上有印子。我沒掃。',
    'revt.dsx_xiangqi.on': '香客走過。掃了一地的紙錢。', 'fest.dsx_lunzhi.on': '輪值的廟，昨天掃過三遍。',
    'wx.rain': '下雨。不掃。等雨停。', 'wx.wind': '風大。葉子又回來了。', dawn: '卯時出門。先掃空桑。',
    'you.hurt': '流血了。廟裡有布。', 'you.back': '你回來了。廟還在。', autumn: '秋天葉子多。一天八簍。', winter: '下雪。掃雪比掃葉輕。',
    'heart.wait': '葛山廟。還有人。', 'heart.done': '葛山廟乾淨了。我明天去掃。|掃了葛山廟。落葉六簍。' },
  ds_oldwife: { 'revt.dsx_flood.on': '鎮東淹水了？戈兒的田……龍神，你可別鬧。', 'revt.dsx_idolgo.on': '走了一尊？準是午位馬神，他坐不住。',
    'revt.dsx_xiangqi.on': '香期我不去，萬神堂的神太多，認不全。', 'fest.dsx_lunzhi.on': '今天輪到哪位？我帶了餅，誰都能吃。',
    'wx.rain': '又下雨，辰位那位又在鬧脾氣。', 'wx.thunder': '打雷了，是龍神在罵兔神偷懶。', dusk: '天黑了，我得回去給戈兒的神牌點燈。',
    'you.sick': '病了？去求亥位豬神，他管吃睡。', 'you.hurt': '哎喲，流血了，孩子，坐下我看看。',
    spring: '寅月到了，我得去空桑古廟。', winter: '丑月牛神管冬天，他慢，冬天也慢。',
    'heart.wait': '戈兒那邊……你去過沒有？', 'heart.done': '戈兒說他插得最直，你聽聽，跟他爹一樣愛吹。|虎神記得你了，孩子。' },
  ds_cakewife: { 'you.back': '回來了？餅還熱著，先拿一個。', 'revt.dsx_idolgo.on': '神像走了，那座廟的供餅誰吃？我先收回來。', 'revt.dsx_xiangqi.on': '香期一來，祭餅一天賣光兩籠。',
    'fest.dsx_lunzhi.on': '祭神那天餅賣得最好，我天沒亮就蒸。', 'wx.rain': '雨天餅容易潮，供桌上得墊荷葉。', open: '蒸籠剛掀，頭一個給神，第二個給你。' },
  ds_groom: { summer: '（對著馬）喝慢點，別嚇跑溪裡的竹溪小魚。', 'wx.rain': '（對著馬）雨大。蹄子別泡著。', 'wx.fog': '（對著馬）霧大。今天不走。', 'revt.dsx_flood.on': '鎮東淹了。驛上的馬不往東。', dawn: '（餵馬）先吃，吃飽了再說。',
    'you.hurt': '你的腿……（看了看）比我的馬還糟。', winter: '冬天馬毛長，刷起來一身灰。' },
  ds_sgt: { 'you.armed': '廟前拔刀？我記你一筆。', 'revt.dsx_flood.on': '鎮東調人守堤，哨上剩我跟岳甲。', 'revt.dsx_idolgo.on': '神像丟了？上頭要我寫報告。神怎麼寫報告？',
    'revt.dsx_xiangqi.on': '香期，路上人多，盜廟的也多。', 'wx.rain': '雨天巡廟，甲裡全是水。', night: '夜裡巡廟，點燈別點香，香招東西。' },
  ds_guard: { 'wx.rain': '雨天站崗，甲縫裡長青苔。', night: '夜裡誰在廟前晃，我都要問一聲。', 'wx.fog': '霧裡看不清臉，報上名來。', 'revt.dsx_idolgo.on': '神像丟了，哨長叫我守著那幾行腳印。',
    'you.armed': '刀出鞘了？在廟前？收起來。', dusk: '天黑前再巡一趟，杜父廟最後。' },

  // ===== 扶桑坡 =====（香期：萬神堂的人話更短、更累）
  fsg_elder: { 'revt.dsx_flood.on': '大水沖下來的人，先收，帳讓四娘明天算。', 'revt.dsx_idolgo.on': '神像要是走到坡上，我們也收。誰都收。',
    'revt.dsx_xiangqi.on': '香期。你等一下——善兒，坡道口！', 'fest.dsx_wanshen.on': '萬神大會，一年就這三天，人比神還多。',
    'wx.rain': '下雨，難民棚漏了三處，先補老人那邊。', 'wx.cold': '冷了，粥要煮稠一點。四娘會罵，讓她罵。',
    dawn: '五點鐘響，先站一刻，再說今天的事。', 'you.hurt': '坐下，坐下。葉蘅那邊有床……沒有也擠一張。',
    'you.help': '你做的事我聽說了：{why}。堂裡記著。', 'you.back': '你回來了。這陣子又收了好些人。' },
  fsg_grain: { 'revt.dsx_flood.on': '大水一來米漲五成。一袋米只剩二十八碗的錢。', 'revt.dsx_idolgo.on': '神像不吃粥。這事跟我的帳沒關係。',
    'revt.dsx_xiangqi.on': '香期。一天七袋。別問，算不過來。', 'fest.dsx_wanshen.on': '萬神大會的粥，三天十八袋，我睡不著。',
    'wx.rain': '雨天米倉要墊高，潮了一袋，少四十碗。', 'wx.cold': '天冷，每碗多舀一勺。一天多算半袋。',
    autumn: '秋收了，米價落一成，我得趁這時候囤。', close: '今天出了三袋半，記好了。',
    'you.gear': '穿這麼好，捐一袋米不為過吧？', 'you.help': '你的事我記帳上了：{why}。' },
  fsg_doc: { 'revt.dsx_flood.on': '大水泡過的傷口都會爛。燒水，快。', 'revt.dsx_idolgo.on': '神像走了跟我沒關係，傷口爛了才有。',
    'revt.dsx_xiangqi.on': '中暑三個，擠傷兩個。下一個。', 'fest.dsx_wanshen.on': '大會三天，醫棚加兩張蓆子，還是不夠。',
    'wx.rain': '雨天棚頂滴水，床往裡挪。', 'wx.hot': '熱天傷口招蒼蠅，紗布一天換兩回。', noon: '正午了，藥粥熬好了，排隊。',
    'you.hurt': '過來。別說話，讓我看。', 'you.sick': '你在發熱。去，躺第六張，跟人擠。', spring: '春天咳嗽的多，十個裡有四個。',
    'heart.wait': '止血草，三把。你那邊有沒有？', 'heart.done': '你上回帶來的草，救了兩條腿。|梳子送到了？……那張床又換了人。' },
  fsg_team: { 'revt.dsx_flood.on': '大水！溝裡全是人，今天出五趟！', 'revt.dsx_idolgo.on': '神像自己會走，就讓它自己走回去！',
    'revt.dsx_xiangqi.on': '香客擠倒一個，又一個！擔架呢！', 'fest.dsx_wanshen.on': '大會三天，坡道上背老人，一趟一個。',
    'wx.rain': '下雨坡滑，擔架摔過一回，這回綁繩子！', 'wx.fog': '霧天找人靠喊。喊啞了也得喊！', dawn: '天亮出頭一趟，趁坡上還沒人擠。',
    'you.hurt': '傷了？自己走得回來就是好樣的。', 'you.armed': '刀收起來，這裡揹的是人，不是獵物。', summer: '夏天背人一身汗，水囊多帶一個。',
    'heart.wait': '東南林子那東西還在叫。', 'heart.done': '東南林子安靜了，晚上我也睡得著。|小滿問是誰打的。我說是個有手的。' },
  fsg_porridge: { 'revt.dsx_flood.on': '水大，柴濕了也得燒，粥不能停。', 'revt.dsx_idolgo.on': '神像走了？神不喝粥，人喝。',
    'revt.dsx_xiangqi.on': '人太多了……來，一碗，下一個。', 'fest.dsx_wanshen.on': '大會三天，我這鍋添了兩回水，稀了。',
    'wx.cold': '冷天的粥要燙嘴才好，慢點喝。', 'wx.rain': '雨天粥棚漏，鍋蓋上搭塊布。', dawn: '天沒亮火就旺了。第一碗給神，第二碗給你。',
    'you.sick': '病了喝白粥，什麼都別加。', 'you.hurt': '流血了也得吃，不吃好不了。', summer: '夏天桑葚熟了，丟幾顆進粥裡，孩子愛喝。',
    'heart.wait': '桑葚，夏天盧其村那邊的樹上有。', 'heart.done': '柴老漢昨天自己來要了第二碗，頭一回。|那小鍋桑葚粥，我記住怎麼熬了。' },
  fsg_scribe: { 'revt.dsx_flood.on': '大水泡了三十塊牌子，墨都暈了……', 'revt.dsx_idolgo.on': '走掉的那尊有名字的。我記下來了，萬一呢。',
    'revt.dsx_xiangqi.on': '香、香客要牌子。一天寫了八十塊。', 'fest.dsx_wanshen.on': '大會那天要掛新牌，我、我寫了一夜。',
    'wx.rain': '雨天墨乾得慢，牌子不能疊。', 'wx.fog': '霧天看不清字……我就不寫了。', night: '夜裡抄經房沒人，我才敢寫那些牌子。',
    'you.gear': '你衣裳上繡的字，是、是什麼字？', 'you.back': '你回來了……我又取了兩個名字。', winter: '冬天手凍，字寫得抖，神看了要笑。',
    'heart.wait': '廟額上的字……你看到了嗎？', 'heart.done': '那塊牌子寫好了，掛在最邊上。|司行旅的神，我每天給它換一碗水。' },
  fsg_mole: { 'revt.dsx_flood.on': '大水一沖，神都泡了。你看哪位出來管？', 'revt.dsx_idolgo.on': '神像自己走了？聰明，這地方留不住。',
    'revt.dsx_xiangqi.on': '香客燒的香，夠難民吃一個月的粥。', 'fest.dsx_wanshen.on': '萬神大會，一萬個神，一個也沒來。',
    'wx.rain': '雨天神木下站滿了人。神木不收房錢，倒公道。', 'wx.fog': '霧好。霧裡誰也看不見誰的臉。', dusk: '天黑了，坡下有人往西走。我不攔。',
    'you.gear': '這身不錯。在這坡上，招人眼紅。', 'you.armed': '拿刀的人在萬神堂前？堂主會說，神也收你。', 'you.help': '{why}。好事。明天他們照樣餓。',
    'heart.wait': '那棵樹……你看了沒有。', 'heart.done': '他先走了。我也不用再等了。|你知道嗎，我本來也想往西走的。' },
  fsg_old: { 'revt.dsx_flood.on': '水這麼大。俺們那兒只有雪，沒有水。', 'revt.dsx_idolgo.on': '神走了。俺們單狐的神，早就走光了。',
    'revt.dsx_xiangqi.on': '香客多。俺讓位子，站著也行。', 'fest.dsx_wanshen.on': '大會。俺給單狐的神點了一盞燈。',
    'wx.rain': '又下。俺的骨頭疼。', 'wx.snow': '下雪了。……不一樣，這是濕的。', dawn: '天亮了。單狐這時候，天還黑著。',
    'you.back': '回來了。北邊……有消息沒？', 'you.sick': '病了喝熱的。俺們那兒喝松針水。', winter: '冬天了。這兒的冬天，俺們叫秋天。',
    'heart.wait': '驛上……你去過沒。', 'heart.done': '路開了半邊。俺天天往北看。|俺孫子要是走得過來，就快了。' },
  fsg_guest: { 'revt.dsx_flood.on': '大水來的，先登名字，再領蓆子。', 'revt.dsx_xiangqi.on': '通鋪滿了。地上也滿了。', 'fest.dsx_wanshen.on': '掛單的往左，領粥的往右。', 'wx.rain': '雨天鞋放簷下，別踩進殿。',
    'you.armed': '兵器放門口。誰都一樣。', dawn: '鐘響了。站好。' },
  fsg_wife: { 'you.hurt': '傷了？我男人在救苦隊，我叫他。', 'revt.dsx_flood.on': '大水，我家那口子三天沒回棚了。', 'revt.dsx_idolgo.on': '神像跑了？青丘的神也跑過，跑進山裡去了。',
    'revt.dsx_xiangqi.on': '香客問我哪裡人，我說青丘，他們都不信。', autumn: '秋天了，青丘的楓這時候紅透半邊天。', 'wx.rain': '下雨了，紅葉淋了雨，掉得更快。' },
  fsg_boy: { dusk: '溫先生烤過犰狳肉，殼燒得劈啪響。', 'you.gear': '你那把刀……是鎮東打的嗎？', 'revt.dsx_idolgo.on': '神像走了？那、那我這塊石頭要不要還回去？', 'revt.dsx_xiangqi.on': '香客給了我一個餅！還是兩個？',
    'revt.dsx_flood.on': '大水沖到廢廟群沒有？我家的竹子……', night: '晚上溫先生不在棚裡，他去哪了？', 'wx.fog': '霧天我會迷路，我就待在棚裡。' },
  fsg_silkwife: { 'revt.dsx_idolgo.on': '神像會走？那蠶也會跑嗎？', 'revt.dsx_flood.on': '雨再下，蠶房就潮了，蠶要病。', 'revt.dsx_xiangqi.on': '香客踩壞了我兩畦桑苗！', summer: '桑葚熟了，孩子們嘴都是紫的。',
    'wx.rain': '雨天的桑葉不能餵蠶，要晾乾。', spring: '春蠶出來了，夜裡聽得見牠們吃葉子。' },
  fsg_reeler: { 'wx.fog': '霧天絲潮，四丫頭又要挨罵。', 'revt.dsx_flood.on': '水大。繅絲的水倒是不缺。', 'wx.rain': '下雨，絲晾不乾。', dawn: '天亮繅頭一鍋，手最穩。', summer: '夏繭薄，絲少一成。',
    'revt.dsx_idolgo.on': '神像走了。我們村的神牌，自己留著好。' },
  fsg_rescuer: { 'dawn': '天亮了！韓頭說頭一趟我扛前頭。', 'revt.dsx_flood.on': '大水！坡下溝裡，我看見一隻手在揮！', 'revt.dsx_xiangqi.on': '香客擠成一團，擔架都抬不過去！',
    'wx.fog': '霧裡聽聲音找人。聽錯過一次，是鳥。', night: '夜裡有人哭，韓頭說別去，可是……', 'you.hurt': '你傷了！要不要上擔架？我扛得動。' },

  // ===== 鎮東城 =====
  zd_general: { 'revt.dsx_flood.on': '水來了。……「行水則竭」，那是蜚。這回是天。', 'revt.dsx_idolgo.on': '廢廟的神像走了。……牆上記一筆，日子寫清楚。',
    'revt.dsx_xiangqi.on': '扶桑坡香期。……撥一隊兵去，不帶刀。', 'fest.dsx_shaijing.on': '曬經。……書也要見見太陽。',
    'wx.rain': '雨。……牆上的字，雨洗一次，深一分。', 'wx.fog': '霧裡看不清牆。字還在。', dawn: '一百零八下。……鐘響完了，再說話。',
    'you.armed': '城裡……刀收起來。規矩如此。', 'you.help': '{why}。……我讓人刻在東牆末一塊。', 'you.back': '你回來了。……牆又多刻了三行。',
    'heart.wait': '空桑古廟……虎神還在座上嗎。', 'heart.done': '……還在。那我的誓也還算數。|我每天聽鐘，就想起那座廟。' },
  zd_tunwei: { 'revt.dsx_flood.on': '水漫田埂了！能割的先割，泡爛的認了！', 'revt.dsx_idolgo.on': '神像走了？我管不著。田裡的稗走了才好。',
    'revt.dsx_xiangqi.on': '扶桑坡香期要米？撥五袋，記軍需的帳。', 'fest.dsx_shaijing.on': '曬經？我曬穀子。太陽是一樣的。',
    'wx.rain': '下雨好！今天不用車水，兵都去拔稗。', 'wx.dry': '好幾天沒雨，田裂了口，車水車到半夜。', dawn: '天亮下田，露水裡的稗草好拔。',
    'you.gear': '穿這麼好下田？泥可不認衣裳。', 'you.help': '{why}？好！跟拔稗一樣，拔一棵少一棵。',
    summer: '夏天稻子抽穗，一天一個樣。', autumn: '秋收了！新米下來，先給營裡嚐。',
    'heart.wait': '新米那碗……你做了沒？', 'heart.done': '呂東市那邊鬆口了，屯田的兵多一兩餉。|新米那碗茶泡飯，我跟兵們說了三遍。' },
  zd_dianji: { 'revt.dsx_flood.on': '大水……經閣底層的書，全搬上樓。', 'revt.dsx_idolgo.on': '神像離座，志書上有前例。卷七，第十二頁。',
    'revt.dsx_xiangqi.on': '香期的人不讀書。燒的紙比我的書多。', 'fest.dsx_shaijing.pre': '曬經要好天，這幾天別下雨。',
    'fest.dsx_shaijing.on': '曬經。每一頁都要翻，蟲在頁縫裡。', 'wx.rain': '雨天，書潮。別碰。', 'wx.fog': '霧天，字看不清。人也看不清。',
    night: '夜裡讀書，燈油記在我帳上。', 'you.gear': '換了封面，內頁還是那幾頁。', 'you.hurt': '書上說，流血要先按住。……你按了沒？',
    'heart.wait': '那本書……三年了。', 'heart.done': '墊床腳的書也是書。我不追了。|下回萬神堂借書，我讓他們先抄一本。' },
  zd_duwei: { 'revt.dsx_flood.on': '上頭有令：護廟兵一半調去守堤。', 'revt.dsx_idolgo.on': '神像失竊：一查腳印，二問祀社，三報將軍。',
    'revt.dsx_xiangqi.on': '香期人雜。扶桑坡那邊加派兩個崗。', 'fest.dsx_shaijing.on': '曬經這天經閣門開，進出的人都記名。',
    'wx.fog': '霧天，崗哨加倍。拜裂教專挑霧天。', 'wx.rain': '雨天，護送神像一律延後。', night: '夜裡城門閉。有事明早報。',
    'you.armed': '城中禁刀。收起來，或者跟我去軍法所。', 'you.thief': '{who}報了失竊。你最好跟這事沒關係。', 'you.help': '{why}。記功一次。' },
  zd_quarter: { 'revt.dsx_flood.on': '沙包一個八文，大水一天用掉六百個。', 'revt.dsx_idolgo.on': '神像丟了，護廟的開支要不要減？我問問。',
    'revt.dsx_xiangqi.on': '扶桑坡要米，五袋。記帳，記清楚。', 'fest.dsx_shaijing.on': '曬經要買防蟲的芸草，又是一筆。',
    'wx.rain': '雨天蓑衣好賣。這是唯一的好事。', 'wx.cold': '冷了，營裡要添炭。炭價又漲了兩成。', close: '帳對完了。今天少了三文，明天再找。',
    'you.gear': '這身甲，冊上值四十兩。你那身多少？', 'you.hurt': '傷了？營裡的藥要寫條子。你去藥局。', autumn: '秋天收米，價最低。今年我壓得住。' },
  zd_innkeep: { 'revt.dsx_flood.on': '大水了，房裡全是過不了渠的人。地鋪少收點。', 'revt.dsx_idolgo.on': '石頭走路？跑了一輩子馬幫，沒見過。',
    'revt.dsx_xiangqi.on': '香期的客往西走，我這兒倒空了一半。', 'fest.dsx_shaijing.on': '曬經那天，經閣的人來我這兒借長凳。',
    'wx.rain': '雨天客多。鞋子排了一灶台。', 'wx.cold': '冷了，被子多加一床，不加錢。', night: '晚了，熱水還有，洗了腳再睡。',
    'you.hurt': '一身傷。住下吧，走不動就別走了。', 'you.back': '又一站回來了。房間還是那間。', spring: '梅雨前，趕路的都急著走。' },
  zd_fisher: { 'wx.thunder': '打雷天，珠蟞魚會浮上來。四隻眼，別怕。', 'revt.dsx_flood.on': '水漲了。網收了。人比魚要緊。', 'revt.dsx_idolgo.on': '神像走路？水裡的東西才會走。',
    'revt.dsx_xiangqi.on': '香期？我不燒香。海不收香。', 'fest.dsx_shaijing.on': '曬經？我曬網。', 'wx.rain': '下雨好。箴魚咬鉤。',
    'wx.fog': '起霧了。今天不下水。', dawn: '天亮。鱅鱅魚要上來了。', dusk: '黃昏了，再下一竿。',
    'you.hurt': '傷口泡了海水，疼，可是好得快。', 'you.back': '回來了。水位比你走那天低了兩寸。', winter: '冬天魚沉底。我也沉底。',
    'heart.wait': '水府口那東西還在。', 'heart.done': '網補好了。今天上來兩條鱅鱅。|我這輩子頭一回覺得，名字取得也不錯。' },
  zd_tea: { 'revt.dsx_flood.on': '大水了，往西的人都堵在我棚下，茶喝了三缸。', 'revt.dsx_idolgo.on': '神像會走？那叫它來喝碗茶，我請。',
    'revt.dsx_xiangqi.on': '香客路過，喝茶不給錢，說神會還。', 'fest.dsx_shaijing.on': '曬經的書生都跑來喝茶，說是曬累了。',
    'wx.rain': '雨天棚下坐滿了，茶比平日多賣一半。', 'wx.fog': '霧天北坡的茶最好，可採茶的不敢上山。', open: '一早頭壺茶，誰先到誰喝。',
    'you.gear': '穿成這樣來喝粗茶？行，粗茶也有講究。', 'you.back': '又走回來了？坐，老位子。', spring: '頭春茶下來了，一兩一兩搶著要。' },
  zd_star: { 'wx.fog': '霧天天星的船靠不了岸，貨又晚了。', 'revt.dsx_flood.on': '大水了，青瓷不怕水，怕的是運貨的船。', 'revt.dsx_xiangqi.on': '香期，祭香一天賣光十捆。', 'wx.rain': '雨天貨進不來，架上的都漲。',
    'fest.dsx_shaijing.on': '曬經那天，書生都來買紙。', 'you.gear': '好行頭！賣不賣？我出價。' },
  zd_dawnsgt: { 'wx.rain': '雨天水匪也躲雨。我也想躲。', 'revt.dsx_flood.on': '大水，水匪也淹了。這是好事。', 'revt.dsx_xiangqi.on': '香期往西的米船多，水匪也多。', night: '天黑了，我上崗。',
    'wx.fog': '霧裡最容易被劫，船都別開。', 'you.armed': '帶刀進城？別讓魏都尉看見。' },
  zd_doctor: { 'revt.dsx_flood.on': '大水過後必有疫。箴魚湯，多熬幾鍋。', 'revt.dsx_xiangqi.on': '扶桑坡香期，又要送藥過去。', 'wx.rain': '又下雨，明天藥局門口要排隊。',
    'you.sick': '咳？坐下，我看看舌苔。', summer: '梅雨季，風寒的藥一天賣二十帖。',
    'heart.wait': '箴魚，兩條。下雨天好釣。', 'heart.done': '貧民坊這陣子咳的少了。|那鍋箴魚湯的方子，我抄了一份給葉蘅。' },
  zd_zhou: { 'wx.rain': '雨天坊裡的人都擠到神龕底下喝粥。', 'revt.dsx_flood.on': '大水，貧民坊的人全來了，鍋要加大。', 'revt.dsx_xiangqi.on': '香期，萬神堂的米都送上坡，我這邊少了。', 'wx.cold': '冷天，粥要燙。',
    dawn: '天亮第一鍋，先給青龍的兵。', 'you.hurt': '先喝粥，傷等會兒再看。' },
  zd_yizhuang: { 'revt.dsx_xiangqi.on': '香期那幾天，倒有人來這兒燒紙。', 'revt.dsx_flood.on': '大水過後，白布要多掛幾條。', 'revt.dsx_idolgo.on': '神像走了？這裡的人，也是一個個走的。', night: '夜裡我點一盞燈，給來認的人看路。',
    'wx.rain': '雨天，白布濕了，貼在棺上。', winter: '冬天沒人來。白布也凍硬了。' },
  zd_wife: { 'dawn': '天亮打水，井邊就我一個。', 'revt.dsx_flood.on': '水漲到井邊了！井水要渾三天。', 'revt.dsx_xiangqi.on': '香期，村裡的人都去燒香了，我看家。', 'wx.rain': '下雨，田裡的水滿了，鴨子高興。',
    'wx.fog': '霧大，老歐陽又不見人影。', summer: '茭白熟了，溝邊一片綠。' },
  zd_bearer: { 'night': '夜裡不背神像。神也要睡。', 'revt.dsx_idolgo.on': '神像自己走了？……那我省了一趟。', 'revt.dsx_flood.on': '水大，神像背不過溪。等。', 'wx.rain': '雨天背神像，要蓋油布。',
    dawn: '天亮念一遍，才背得動。', 'revt.dsx_xiangqi.on': '香期，扶桑坡的神像又要搬。' },
  zd_bellman: { 'wx.rain': '雨天繩子濕，敲起來悶。', dawn: '一百零八。', dusk: '一百零八。數完了。', 'revt.dsx_flood.on': '大水那幾天，鐘敲得急。', 'wx.fog': '霧天鐘聲傳得遠。',
    'fest.dsx_shaijing.on': '曬經那天不敲鐘。怕驚了書。' },
  zd_farm1: { 'you.hurt': '你傷了？我娘說要敷艾草。', 'revt.dsx_flood.on': '水漫到田埂了，我插的那一行還立著！', 'revt.dsx_idolgo.on': '廢廟群的神像走了？我娘一定嚇壞了。', 'wx.rain': '下雨了。我娘會說，又是辰位龍神。',
    dawn: '天亮下田，露水冷。', autumn: '秋收了，新米我想捎一袋給娘。' },
  zd_farm2: { autumn: '田邊的軨軨肥了，打一隻燉肉，扛沙包有力。', 'dawn': '天亮了，我先去看昨夜的田。', 'revt.dsx_flood.on': '大水！米倉的米先搬！', 'wx.rain': '雨天田裡不缺水，我倒想念西山的旱。', night: '夜裡守田，偷米的又來了。',
    summer: '夏天田裡熱，水是溫的。', 'revt.dsx_xiangqi.on': '扶桑坡香期，校尉撥了五袋米，我扛的。' }
}));
// 照結局分的過後話（神像走了：三種去處；大水：決了沒；香期：粥斷了沒）
dsxPost(LN_NP.ds_head, 'dsx_idolgo', { ds: '神像回座了。這一回，祀社欠你一份情。', ws: '送去萬神堂……也好，總有人供著。只是不在它的月份裡了。', go: '座空著。每個月輪到它，我還是上一炷。' });
dsxPost(LN_NP.ds_oldwife, 'dsx_idolgo', { ds: '回來啦？（拍拍神像）跑什麼跑，害我擔心。', ws: '去萬神堂了？那邊神多，它別跟人吵架。', go: '（對著空座）你去哪了？餅我還是替你留著。' });
dsxPost(LN_NP.ds_sweeper, 'dsx_idolgo', { ds: '神像回來了。座上的灰，我擦了。', ws: '座空了。灰照掃。', go: '座空了。灰照掃。不擦了。' });
dsxPost(LN_NP.fsg_scribe, 'dsx_idolgo', { ds: '那尊回去了……我寫的牌子用不上了。也好。', ws: '那尊神像來了！我、我替它寫了一塊牌。', go: '走掉的那尊，我替它寫了牌，掛在最邊上。' });
dsxPost(LN_NP.zd_tunwei, 'dsx_flood', { broke: '堤沒守住。泡了的田，今年白種了。', held: '堤守住了！沙包別拆，明年還用。' });
dsxPost(LN_NP.zd_quarter, 'dsx_flood', { broke: '決了堤，米價漲五成，冊上又多一筆赤字。', held: '堤守住了，沙包錢花得值。這話別傳出去。' });
dsxPost(LN_NP.fsg_elder, 'dsx_flood', { helped: '大水那幾天，你幫著把棚子搬上坡。老人們都記得。', broke: '鎮東決了堤，坡上多了四十張嘴。先收，再說。', held: '大水退了。棚子還在低處，下回得先搬。' }, dsxFldHelp('shed'));
dsxPost(LN_NP.fsg_doc, 'dsx_flood', { helped: '大水那回你燒的水，救了不少傷口。', broke: '決堤之後，爛腳的多了一倍。', held: '大水那回，醫棚地上躺滿了人。' }, dsxFldHelp('doc'));
dsxPost(LN_NP.fsg_team, 'dsx_flood', { helped: '大水那回你跟我下過溝！兄弟，坐。', broke: '決堤那回，溝裡撈上來的，不全是活的。', held: '大水那回出了五趟，腿到今天還酸！' }, dsxFldHelp('ditch'));
dsxPost(LN_NP.fsg_elder, 'dsx_xiangqi', { good: '那回香期，粥沒斷。有人捐了米，我記著。', bad: '那回香期粥斷了。是我收得太多。' });
dsxPost(LN_NP.fsg_grain, 'dsx_xiangqi', { good: '香期那筆捐，帳上記得清清楚楚。', bad: '香期第三天斷了糧。帳上那一頁，我不想翻。' });
dsxPost(LN_NP.fsg_porridge, 'dsx_xiangqi', { good: '香期那幾天鍋沒停，多虧有人送米。', bad: '那回鍋見了底……三年頭一回。' });

/* ---------- 一搭一唱：每句 18 字內 ---------- */
CHAT_DUO.push(
  // 廢廟群：指名的
  ['any', '牛馳，馬又啃簾子了！', '（對著馬）她在說你。', 'ds_tea>ds_groom', 'miaoqun'],
  ['any', '霧大，今天不走。', '你哪天走過霧路？', 'ds_groom>ds_tea', 'miaoqun'],
  ['any', '這捆又是歪的，半文。', '歪你個頭，砍給你看！', 'ds_bamboo>ds_cutter', 'miaoqun'],
  ['any', '一根一文，少一文不砍。', '一文？你去鎮東賣啊。', 'ds_cutter>ds_bamboo', 'miaoqun'],
  ['any', '手輕點，香不是麵。', '是、是，師父……', 'ds_master>ds_appr', 'miaoqun'],
  ['any', '師父，加一點薄荷呢？', '三錢二分，不改。', 'ds_appr>ds_master', 'miaoqun'],
  ['any', '阿麥，今天掃了幾座？', '三座。', 'ds_head>ds_sweeper', 'miaoqun'],
  ['any', '小河，兔神又偷懶了。', '嬸子，神的事，慢慢說。', 'ds_oldwife>ds_head', 'miaoqun'],
  ['any', '餅給我留十個。', '嬸子，上個月也是十個。', 'ds_oldwife>ds_cakewife', 'miaoqun'],
  ['any', '杜父廟巡了沒？', '巡了，牆上又多一道。', 'ds_sgt>ds_guard', 'miaoqun'],
  // 廢廟群：家常
  ['any', '這個月輪到哪位？', '看總壇的燈籠。', null, 'miaoqun'], ['any', '供果又少了一個。', '準是猴神嘴饞。', null, 'miaoqun'],
  ['any', '高氏廟的瓦又塌了。', '社正說沒錢修。', null, 'miaoqun'], ['any', '今天上香了沒？', '上了，月份對的。', null, 'miaoqun'],
  ['any', '竹林裡從從又叫了。', '叫自己的名字，煩。', null, 'miaoqun'], ['any', '驛上來了生面孔。', '路通了，生面孔多。', null, 'miaoqun'],
  ['spring', '筍挖了沒？', '挖了一簍，嫩得很。', null, 'miaoqun'], ['rain', '雨停了去撿香蕈？', '廟牆根那圈最多。', null, 'miaoqun'],
  ['rv_dsx_idolgo', '座上真的空了？', '空了，灰上有印子。', null, 'miaoqun'], ['rv_dsx_idolgo', '神自己走的？', '誰知道，別亂說。', null, 'miaoqun'],
  ['dsx_lunzhi', '今天輪到哪位？', '紅燈籠掛哪，就是哪位。', null, 'miaoqun'],
  // 扶桑坡：指名的
  ['any', '長老，今天又收了幾個？', '七個。你等一下——', 'fsg_grain>fsg_elder', 'fusang'],
  ['any', '四娘，粥再稠一點。', '稠一點就少撐三天。', 'fsg_elder>fsg_grain', 'fusang'],
  ['any', '又背回來兩個？床呢！', '鋪蓆子，我去借。', 'fsg_doc>fsg_team', 'fusang'],
  ['any', '小滿，擔架綁好沒？', '綁好了，韓頭！', 'fsg_team>fsg_rescuer', 'fusang'],
  ['any', '老漢，再來一碗。', '……嗯。', 'fsg_porridge>fsg_old', 'fusang'],
  ['any', '石頭，裂口那邊有飯。', '真、真的有？', 'fsg_mole>fsg_boy', 'fusang'],
  ['any', '公公，絲晾好了。', '收進來，要下雨。', 'fsg_silkwife>fsg_reeler', 'fusang'],
  ['any', '這碗給稠的。', '記帳。一碗半。', 'fsg_porridge>fsg_grain', 'fusang'],
  // 扶桑坡：家常
  ['any', '你是哪裡來的？', '北邊。你呢？', null, 'fusang'], ['any', '今天的粥稠不稠？', '比昨天稠一點。', null, 'fusang'],
  ['any', '晨禮站了沒？', '站了，腿都麻了。', null, 'fusang'], ['any', '神木上又多了布條。', '誰的願都掛在上頭。', null, 'fusang'],
  ['any', '救苦隊又出去了。', '坡下又有人倒了。', null, 'fusang'], ['summer', '桑葚紫了沒？', '紫了，別折枝。', null, 'fusang'],
  ['rv_dsx_flood', '溝裡又有人！', '擔架！快！', null, 'fusang'], ['rv_dsx_flood', '醫棚還有床嗎？', '地上都躺滿了。', null, 'fusang'],
  ['rv_dsx_idolgo', '神像往坡上來了？', '來就來，萬神堂收。', null, 'fusang'], ['rv_dsx_idolgo', '腳印到哪了？', '往東，往我們這兒。', null, 'fusang'],
  ['rv_dsx_xiangqi', '粥還有嗎？', '見底了，再下一鍋。', null, 'fusang'], ['rv_dsx_xiangqi', '錢袋捂好。', '早捂著了，擠死人。', null, 'fusang'],
  ['dsx_wanshen', '長明燈你點了沒？', '點了，給家裡的。', null, 'fusang'],
  // 鎮東城：指名的
  ['any', '新米，照新米的價！', '不在冊上。', 'zd_tunwei>zd_quarter', 'zhendong'],
  ['any', '青團錢，三個月了。', '兵的房錢呢？一起算。', 'zd_quarter>zd_innkeep', 'zhendong'],
  ['any', '顏先生，這句怎麼刻？', '少刻一字，多讀一遍。', 'zd_general>zd_dianji', 'zhendong'],
  ['any', '將軍，書又讀一半？', '……另一半在牆上。', 'zd_dianji>zd_general', 'zhendong'],
  ['any', '報：廟門酉時已關。', '……好。歇著吧。', 'zd_duwei>zd_general', 'zhendong'],
  ['any', '宮衡，今天誇一句？', '及格。', 'zd_tea>dsx_tj', 'zhendong'],
  ['any', '井水借一桶。', '魚頭拿來換。', 'zd_fisher>zd_wife', 'zhendong'],
  ['any', '老歐陽，起霧別出去！', '……知道了。', 'zd_wife>zd_fisher', 'zhendong'],
  ['any', '程戈，這行插得直！', '我娘教的。', 'zd_tunwei>zd_farm1', 'zhendong'],
  ['any', '書生，水沒滾就沖？', '銅臭的茶也敢評？', 'dsx_tg1>dsx_tg2', 'zhendong'],
  // 鎮東城：家常
  ['any', '牆上那句你讀過沒？', '讀了，沒讀懂。', null, 'zhendong'], ['any', '渠水又漲了。', '矮橋又過不去。', null, 'zhendong'],
  ['any', '鐘響了，站好。', '站著呢。', null, 'zhendong'], ['any', '經閣今天開不開？', '下雨不開，怕潮。', null, 'zhendong'],
  ['any', '無皋村的魚來了沒？', '來了，箴魚兩條。', null, 'zhendong'], ['any', '蓑衣補好了沒？', '補了，還是漏。', null, 'zhendong'],
  ['rv_dsx_flood', '沙包扛了幾包？', '四包，腿都軟了。', null, 'zhendong'], ['rv_dsx_flood', '堤守得住嗎？', '看天，也看人。', null, 'zhendong'],
  ['rv_dsx_xiangqi', '扶桑坡又要米？', '五袋，軍需在記帳。', null, 'zhendong'],
  ['dsx_shaijing', '這頁有蟲眼。', '翻過來曬，別撕。', null, 'zhendong'],
  // 全東山
  ['rain', '又下了，三天了。', '東山的雨，哪回不是三天。', null, 'dongshan'], ['fog', '霧裡那是誰？', '別喊，等他走近。', null, 'dongshan']
);

/* ---------- 事件裡有名有姓的人在做事：大水時連定北守堤、小滿守溝；神像走了，東方萱對著空座說話 ---------- */
{ const A0 = anchorOf; anchorOf = function (d, h) {
  if (d && S && h >= 7 && h < 18) {
    if (d.id === 'zd_tunwei' && mapId() === 'zhendong' && revtOn('dsx_flood')) return [7, FLD.pile[0] - 1, FLD.pile[1] - 1, 1];
    if (d.id === 'fsg_rescuer' && mapId() === 'fusang' && revtOn('dsx_flood')) return [7, 28, 72, 1];
    if (d.id === 'ds_oldwife' && mapId() === 'miaoqun') { const e = dsxLast('dsx_idolgo'); if (e && day() <= e.end + 3) { const T = DS_TP[igTemple(e)]; return [7, T.x0 + 4, T.y0 + 3, 0]; } }
  }
  return A0(d, h);
}; }
