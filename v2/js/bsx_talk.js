'use strict';
/* 第 36 批 VA 北山的人：情境話（LN_NP、LN_REG）與一搭一唱（CHAT_DUO）。平常話（lines／warm）與名字寫在各圖原本定義的地方。
 * 北山的口氣：冷、省，句子短，先說要緊的；愛數東西（柴幾捆、糧幾天、冰幾寸）；不說「怕」，說「牆還在」。
 *
 * 每個人：在乎什麼／怎麼說話／怎麼看你（熟了怎麼變）／跟誰有關係
 * ── 單狐（漢人漁戶嘮叨天氣魚價；冰部一句幾個字、不說「我」說「冰部」）
 * 廖利往（凍魚行）：秤與欠帳／開口就報斤兩價錢、「算你」／當客人盯著秤→熟了肯少算、記在心裡／跟靳石生老搭檔老冤家（嫌鹽重），漁牌十七號老魯欠他四條凍魚
 * 靳石生（醃工）：一缸用了二十年的鹽鹵／粗聲，拿鹹淡比人，句尾「懂不懂」／當人手→熟了給你看老鹵／嫌廖利往收隔夜魚；田錨（寒淵）是他出走的徒弟
 * 滕繡屏（客店）：上牆三年沒回來的丈夫郁大川／熱絡、問句多，問著問著繞到牆上／當打聽牆上消息的人→熟了說實話（炕多燒一鋪）／荀路平替她捎信
 * 衛壑（老漁人）：冰色／愛考人、反問「你說呢」／當學生→熟了出難題、帶你去好洞／跟封守成敬而遠之（他懂規矩不懂冰）
 * 端木網（冰部頭人）：湖是北海的、被扣的三張網／一句三四個字，「冰部」不說「我」／外人→認了話多一倍（還是很少）／嫌吳綺羅心軟；跟封守成對頭但互相知道守信
 * 吳綺羅（冰部換貨）：牆外來的孩子童阿平／以物易物、嘴上不饒人「不夠」「再加」／買賣對象→熟了偷偷多給／暗地照顧童阿平，跟薛茶路換皮子
 * 范桃（採雪蓮）：石縫裡每一朵雪蓮（小七、大丫頭）／慢、嘮叨，把花當孫子說／當孫輩→熟了告訴你哪條縫有花／罵姪子連豹吹牛
 * 連豹（獵戶）：被雪狼咬過的腿和面子／吹牛，「我跟你說」，數字誇大一半／想讓你佩服→熟了承認怕／范桃是他姨
 * 薛茶路（皮貨）：針腳／只說尺寸／看你衣裳夠不夠／跟吳綺羅換皮子　荀路平（驛丞）：信與矮馬墩子／報路程時辰／過客／替滕繡屏捎信
 * 孔行遠（天星）：想調回南邊／比價／生意／不敢看廖利往的秤　封守成（什長）：旗與漁牌／條令腔「照例」／按規矩／跟衛壑、端木網
 * 洪熊（冰部漁人）：洞／幾乎不說話／不理→讓出半個洞　童阿平（牆外來的）：回不去的家／話說一半回頭看／怕→託你看牆外／吳綺羅偷偷給他吃的
 * ── 鎮北城（條令味：照例、有數、憑條；百姓嘴上順從背後嘀咕）
 * 冉玄策（將軍）：牆，當活的東西說／極短，牆會咳嗽會累／看你能不能上牆→熟了給你看牆的傷／服奚懷正的手，知道鄧邊來得快
 * 朱行遠（軍需）：發出去的每一樣都心疼／報數，嘆「有數的」／當伸手要東西的→熟了偷塞一塊糧磚／跟崔車馬為三捆柴帳冷戰
 * 崔車馬（帳房）：帳平／結巴，數字精確到錢／怕你擋路→熟了請你幫忙對帳／跟朱行遠冷戰；柴帳的根子在鍾青藤
 * 郎塞（軍法）：講理，規矩要人聽懂／慢、一二三條理，不兇／可教之人→熟了承認愛吃凍梨／記鄧邊不罰；盯著尹樹等他出錯
 * 賴利涉（客店）：炕燙不燙、客人往哪去／殷勤，順口損對面澡堂／客人→熟了替你留靠窗的鋪／跟解通匯搶客，晚上偷偷去泡澡
 * 解通匯（澡堂）：水溫，下牆的兵／大嗓門直腸子，動不動「潑你」／當客人→熟了多加一瓢熱水／跟賴利涉互損；靠鍾青藤挑水
 * 鄧邊（破曉）：嫌玄武死板，搶先到牆根／城裡唯一嗓門大的，句句驚嘆／當自家人／跟郎塞不對盤但服氣
 * 尹樹（黑市）：生意、不被抓／壓低聲音，話說一半／熟客才少一兩／跟郎塞貓抓老鼠
 * 奚懷正（烽火）：三把火，夜裡不睡／講火的規矩／熟了請你上烽燧坐　閔疆（發糧）：一份就是一塊／排隊口令／熟了挑塊沒碎的
 * 杭季航（天星）：帳好收／比價／收本地貨　繆貨通（甲坊）：冬天鐵脆／慢／換銅扣　尤阿壽（義莊）：躺著的人／把死人當鄰居聊／熟了說他給每個人起的名字
 * 譚粿仔（挑夫）：活計與閒話／順口傳話／給你算半價　鍾青藤（挑水）：全城閒話從她水桶過／「我跟你說，你別跟別人說」／三擔熱水沒報
 * 守門巡夜：穆克勤背條令背錯、潘征想家、尚守正嫌你靴子有雪、羅儉數出關的人、羅端偷打盹、喬盔數單狐的煙、穆恪誠怕東邊的霧、荀秉正數步子、趙義筆凍住、鄭正言愛講燈籠、韋規餓
 * ── 寒淵（比單狐更少話；海、冰下、子神用代稱：底下那位、大母）
 * 朔（獵頭）：冰下的動靜／只講看到的，不講自己／不理→熟了約你天亮去漁場／石牙信他的話
 * 石牙（守窟）：冰試三件事／命令式短句／試你→熟了放你進／信朔
 * 寒衣（祀者）：底下那位／慢、代稱、提醒／告誡→熟了叫你赤腳站一會兒／管著卓渭
 * 馬利行（火塘屋）：南邊的家，十年沒走／抱怨冷、「明年就走」／當客人→熟了說娘家的桂樹／跟田錨鄰居，嫌他的味兒
 * 牛墨雲（換貨婆子）：數量／只說東西和數目／買賣→熟了多一顆／知道大母愛吃寒莓凍
 * 田錨（熬脂）：脂熬幾遍／嗓門大、樂天、聞不到自己的味兒／當朋友／師父是單狐的靳石生
 * 賴駝鈴（天星）：算盤凍住／生意腔　舒通匯（營帳）：火塘不滅／照顧人　卓渭（小祀者）：腳怕冰／結巴　葉立功（營門）：交情與見面禮
 * ── 冰窟：大母禺姜（北海的氣、冰語）、骨老（骨頭比鐵聽話）、阿洄（天天數冰室的肉）
 * 小孩（小毛豆、小陌、小雀兒）只說孩子話。 */

// 這件事過去三天內，玩家插過手沒有（bsx_evt.js 記在 S.bsx.ev）
const bsxHelped = (id) => { const a = typeof bsxEvAfter === 'function' && S ? bsxEvAfter(id, 3) : null; return !!(a && a.s.help); };
// 照結果換話：book[key] 讀的時候才看你幫了沒有
function bsxByHelp(book, key, yes, no) { const Y = yes.split('|'), N = no.split('|'); Object.defineProperty(book, key, { get: () => (bsxHelped(key.split('.')[1]) ? Y : N), enumerable: true, configurable: true }); }

/* ========== 要角與住戶的情境話 ========== */
Object.assign(LN_NP, lnBook({
  // ---- 單狐 ----
  dh_fishboss: { 'revt.bsx_wall.on': '牆上點火，凍魚照收。少一條不行。', 'revt.bsx_wall.post': '牆那幾天，魚少了三成。我記著。', 'revt.bsx_grain.on': '鎮北城斷糧？凍魚漲一兩。不是我心黑。',
    'revt.bsx_seal.on': '海獸上冰，冰部都去圍獵，洞空了。', 'fest.bsx_lnf.on': '長夜火，我帶十條凍魚去烤。不收錢。', 'wx.blizzard': '這風雪，凍魚凍得更硬。好。',
    'wx.snowClear': '雪停了，鑿洞的又來了。冰鑹備好。', open: '卸板子！冰鱒五兩，今天不讓價。', close: '收秤。今天進了四十條。', 'you.gear': '這身好皮子，賒你兩條凍魚也放心。', 'you.hurt': '血滴到魚上，就賣不出去了。站遠點。' },
  dh_salter: { 'revt.bsx_wall.on': '牆上缺人？我這把老骨頭，醃魚還行。', 'revt.bsx_grain.on': '鎮北城沒糧，凍魚成了寶。鹽下足！', 'revt.bsx_seal.on': '海獸脂拿來醃？醃不了，太膩。懂不懂？',
    'fest.bsx_lnf.on': '長夜火邊，我講醃魚的故事。沒人聽。', 'wx.coldwave': '寒流好，鹵水不會臭。', 'wx.wind': '風大，掛的魚乾得快。翻一面。', dawn: '缸面又結冰了，敲開。',
    'you.gear': '穿這麼好來醃魚？髒了別怪我。', 'you.armed': '刀收起來。這裡只殺魚。', 'revt.bsx_grain.post': '那幾天凍魚全賣光了。缸都見底了。' },
  dh_innwife: { 'revt.bsx_wall.pre': '烽台的火亮得不對。你看見沒？', 'revt.bsx_wall.on': '牆上要人？……你上去，替我看看西段。', 'revt.bsx_grain.on': '鎮北城斷糧，牆上的人吃什麼？',
    'revt.bsx_seal.on': '冰部都去打海獸了，炕空了兩鋪。', 'fest.bsx_lnf.on': '長夜火邊留一截木頭。給沒回來的。', 'wx.blizzard': '這種天，牆上一個人站一個時辰就換。', 'wx.snow': '雪下了。他上牆那天也下雪。',
    night: '炕我燒著，門別閂死。', 'you.back': '回來啦。回來就好，回來就好。', 'you.hurt': '傷著了？炕上躺，錢明天再說。' },
  dh_oldfish: { noon: '中午的冰最軟。你說，走哪條道？', 'revt.bsx_wall.on': '牆上的事，冰下的魚不管。你管不管？', 'revt.bsx_grain.on': '糧斷了？冰下有魚。會釣的餓不死。', 'revt.bsx_seal.on': '海獸一上冰，魚都沉底。今天別釣。',
    'fest.bsx_lnf.on': '長夜裡冰最厚。你說，幾寸？', 'wx.blizzard': '這天鑿洞？你說呢。', 'wx.snowClear': '雪停的冰最亮，深淺看得最清。', dawn: '天剛亮，滑魚咬得最勤。',
    'you.gear': '衣裳好有什麼用，冰認的是腳。', 'you.help': '{why}？嗯。冰上的人都聽說了。' },
  dh_bbchief: { 'revt.bsx_wall.on': '玄武的牆。冰部不上。', 'revt.bsx_wall.post': '牆塌那段，冰部搬了帳。記著。', 'revt.bsx_grain.on': '玄武沒糧。冰部有魚。換，不給。', 'revt.bsx_seal.on': '海獸上冰。冰部去寒淵。',
    'fest.bsx_lnf.on': '漢人點大火。冰部點冰燈。都一樣。', 'wx.blizzard': '風雪。帳裡。', 'wx.coldwave': '冷。好。冰厚。', dusk: '收網。', 'you.armed': '矛放下。冰部看著。', 'you.harm': '你做的事。冰部聽說了。' },
  dh_bbtrade: { 'you.armed': '刀收起。換東西不用刀。', 'revt.bsx_wall.on': '牆上點火。玄武的事。換東西照舊。', 'revt.bsx_grain.on': '鎮北城沒糧？乾糧兩包，換一張皮。', 'revt.bsx_seal.on': '海獸脂多了，你拿冰鱒來，多換一塊。',
    'fest.bsx_lnf.on': '火邊那孩子，吃了三碗湯。數著呢。', 'wx.snow': '雪大，路斷。東西少，價高。', 'wx.wind': '風。別站帳口。', noon: '中午了。帶東西來沒有？',
    'you.gear': '這皮子哪換的？換虧了。', 'you.hurt': '傷了？雪蓮一朵，換兩條魚。' },
  dh_granny: { 'revt.bsx_wall.on': '牆一響，石縫裡的花都抖。', 'revt.bsx_wall.post': '牆根塌那段，有三朵沒了。我數過。', 'revt.bsx_grain.on': '鎮北城沒糧？我多熬一鍋湯。',
    'revt.bsx_seal.on': '冰部的孩子都跑去看海獸了。', 'fest.bsx_lnf.on': '今晚我講牆是怎麼來的。坐近點。', 'wx.snow': '下雪好，雪蓮蓋著被子。', 'wx.snowClear': '雪停了，去看看小七凍著沒。',
    dusk: '煙囪冒煙了，湯快好了。', 'you.sick': '臉色不好。來，喝口熱的。', 'you.hurt': '傷著了？嚼朵雪蓮，別心疼。' },
  dh_hunter: { 'wx.snow': '下雪好，雪上的爪印一看就知道幾頭。', 'revt.bsx_wall.on': '牆上那些東西？我一箭一個。……真的。', 'revt.bsx_grain.on': '鎮北城沒肉吃了吧？狼肉漲價！', 'revt.bsx_seal.on': '海獸？那是冰部的活。我打狼。',
    'fest.bsx_lnf.on': '長夜火我守一整夜。去年守了。睡著了。', 'wx.blizzard': '這天狼不出來。我也不出去。', 'wx.snowClear': '雪停，狼跡最清楚。走！', night: '狼叫了。四聲。我不怕。',
    'you.armed': '好弓。借我看看？不借也行。', 'you.gear': '你那頂帽子，是我賣給薛家的皮。' },
  dh_furrier: { dusk: '天黑了，燈下縫不準。收針。', 'revt.bsx_wall.on': '上牆的都來買氈靴。賣光了。', 'revt.bsx_seal.on': '海獸皮厚，可惜縫不軟。', 'wx.coldwave': '寒流。帽子再加一圈毛。', 'you.gear': '這針腳……不是我縫的。', 'fest.bsx_lnf.on': '長夜，針不停。' },
  dh_yicheng: { 'wx.snowClear': '雪停了，墩子能走六十里。', 'revt.bsx_wall.on': '公文說牆上缺人，十天內補齊。', 'revt.bsx_grain.on': '往鎮北城的路，糧車陷了兩天。', 'wx.blizzard': '這天墩子不出驛。', dawn: '墩子餵了，信袋封了。', 'you.back': '回來了？信我替你留著——沒有你的。' },
  dh_star: { 'wx.coldwave': '寒流一來，火折子賣得最好。', 'revt.bsx_grain.on': '乾糧天星照價賣。說好的一個價。', 'revt.bsx_seal.on': '鯨脂這幾天賤，囤不囤？', 'wx.snow': '雪天沒人買柴，奇怪了。', open: '開了開了，今天有新到的火折。', 'you.gear': '這身行頭，南邊得三十兩起。' },
  dh_xwchief: { dawn: '照例，天亮點漁牌。', 'revt.bsx_wall.on': '牆上告急。漁場照例巡，人少一半。', 'revt.bsx_seal.on': '冰部都走了，漁場今天安靜。', 'revt.bsx_grain.on': '鎮北城斷糧，漁場的魚先送那邊。', 'wx.blizzard': '照例：風雪天，冰上不留人。', 'you.armed': '漁場不許動刀。照例。' },
  dh_bbfish: { 'you.armed': '……矛。收。', 'revt.bsx_seal.on': '……海獸。', 'wx.blizzard': '（他把帽子壓到眼睛）', dawn: '洞。開。', 'you.gear': '……皮好。', 'fest.bsx_lnf.on': '冰燈。冰部的。' },
  dh_refugee: { 'you.hurt': '你也流血了……牆外的人也是。', 'revt.bsx_wall.on': '牆在響……牆外的人也在響。', 'revt.bsx_wall.post': '塌的那段……我看見牆外了。', 'wx.blizzard': '這種天，牆外那邊……算了。', night: '（他盯著牆，一直沒閉眼）', 'fest.bsx_lnf.on': '火很大。牆外看得見吧？' },
  // ---- 鎮北城 ----
  zb_general: { 'revt.bsx_wall.pre': '牆這兩天叫得勤。準備。', 'revt.bsx_wall.on': '牆在流血。上去。', 'revt.bsx_grain.on': '糧沒到。牆上的人先吃。', 'revt.bsx_seal.on': '冰部打海獸。不關牆的事。',
    'fest.bsx_dayue.on': '今天大閱。牆看著我們。', 'wx.blizzard': '風雪天，牆最難熬。', 'wx.coldwave': '寒流。冰硬，牆脆。', dawn: '天亮了，數人頭。',
    'you.armed': '刀收著。城裡不缺刀。', 'you.help': '{why}。牆記得。' },
  zb_quarter: { 'revt.bsx_wall.on': '箭油發出去二十擔。二十擔！', 'revt.bsx_grain.pre': '糧車晚了兩天。我心裡沒數了。', 'revt.bsx_grain.on': '配給減半。這一刀是我砍的。我心疼。',
    'revt.bsx_grain.post': '糧到了。帳上還差四十份，誰吃的？', 'revt.bsx_seal.on': '寒淵的鯨脂？換來點燈，省柴。', 'fest.bsx_dayue.on': '大閱多發一塊糧。多發的，記損耗。',
    'wx.blizzard': '這天糧車不動。柴又要多燒三捆。', 'wx.snowClear': '雪停了，叫人去西口挖車。', open: '開倉。一樣一樣點。', 'you.gear': '這件軍衣，是我發的吧？', 'you.back': '回來了？你欠的那份，我沒記。' },
  zb_clerk: { 'revt.bsx_wall.on': '箭、箭油二十擔，弩矢四百支。記、記上了。', 'revt.bsx_grain.on': '一份減半，一百零八份半。半份怎麼記？', 'revt.bsx_grain.post': '帳、帳上少了四十份。不是我！',
    'revt.bsx_seal.on': '寒淵的帳不歸我。謝天謝地。', 'fest.bsx_dayue.on': '大、大閱多發二百一十七塊。', 'wx.coldwave': '墨凍成冰了。我用炭寫。', 'wx.snow': '雪天糧車晚，帳就亂。',
    noon: '中午了，我還、還沒對完上午的。', 'you.armed': '別、別拿刀對著帳本！', 'you.help': '{why}……我、我記在帳角了。' },
  zb_judge: { 'revt.bsx_wall.on': '牆上告急，犯夜的一律先放。人要上牆。', 'revt.bsx_grain.on': '斷糧時偷糧，一、先問餓了幾天。', 'revt.bsx_grain.post': '囤糧的那個，我判了。一條一條念給他聽。',
    'revt.bsx_seal.on': '冰部的事，不歸軍法。', 'fest.bsx_dayue.on': '大閱這天，宵禁延到亥時。照律。', 'wx.blizzard': '風雪夜，犯夜的多是找柴的。', 'wx.snow': '雪天，告示上的字要描一遍。',
    night: '這麼晚還在外頭？說個理由，我聽。', 'you.armed': '刀。一、收起來。二、沒有二。', 'you.thief': '{who}那案子，我在查。你也聽說了？' },
  zb_innkeep: { 'wx.snow': '下雪了，門口的雪我掃了三遍。', 'revt.bsx_wall.on': '牆上的人輪下來，炕不夠。打地鋪！', 'revt.bsx_grain.on': '斷糧了，粥只能稀一點。照樣燙嘴。', 'revt.bsx_seal.on': '寒淵來的人說，海獸肉今年便宜。',
    'fest.bsx_dayue.on': '大閱完了，兵都往我這兒擠。不去澡堂。', 'wx.blizzard': '風雪天，客人都不走。好！', 'wx.coldwave': '寒流！炕多燒一把柴，不加錢。', close: '火盆封好，憑條收好。',
    'you.hurt': '傷著了？靠火盆坐，我給你煮碗粥。', 'you.back': '回來了！你那鋪我一直留著。' },
  zb_bathlady: { 'you.armed': '刀別帶進池子！生鏽了別怪我！', 'revt.bsx_wall.on': '牆上下來的，一身血一身冰。水燒滾！', 'revt.bsx_grain.on': '斷糧，柴先給伙房。澡堂不開。我閒得慌。', 'revt.bsx_seal.on': '寒淵的海獸脂？點燈還行，別往我池裡倒。',
    'fest.bsx_dayue.on': '大閱完了，全營都要泡。排隊！', 'wx.blizzard': '這天誰還出門？都來泡！', 'wx.coldwave': '寒流，水溫多加一成。鍾青藤多挑兩擔。', dusk: '天黑前最後一池，泡完回家。',
    'you.hurt': '傷口別泡熱水。坐邊上，我給你擦。', 'you.gear': '這身好衣裳，脫了掛高點，別沾水。' },
  zb_dawnsgt: { 'you.hurt': '傷了？破曉的不哼哼！包上！', 'revt.bsx_wall.on': '牆告急！破曉的先上！玄武的慢慢排！', 'revt.bsx_grain.on': '斷糧？破曉的去西口挖車！不等令！', 'revt.bsx_seal.on': '海獸上冰？跟我們無關！跟肉有關！',
    'fest.bsx_dayue.on': '大閱！玄武列陣，破曉在旁邊看！', 'wx.blizzard': '風雪天，牆根最容易出事！', 'wx.snowClear': '雪停了！跑一圈！', dawn: '天還沒亮！起來！跑！',
    'you.armed': '好傢伙！來分營比劃比劃！', 'you.help': '{why}！好樣的！' },
  zb_black: { 'revt.bsx_wall.on': '箭油？……我這兒有，比軍需處快。', 'revt.bsx_grain.pre': '糧車晚了……我這兒的糧磚，明天漲。', 'revt.bsx_grain.on': '糧磚十二兩。嫌貴？……外頭沒有。',
    'revt.bsx_grain.post': '糧到了。我這兒……清靜了。', 'revt.bsx_seal.on': '寒淵的鯨脂……我也收。', 'fest.bsx_dayue.on': '大閱，巡夜的全出城看……今晚好做事。',
    'wx.blizzard': '風雪夜……生意最好。', 'wx.fog': '霧天……燈籠照不遠。', late: '這時辰……你也睡不著？', 'you.armed': '刀別亮……我膽小。', 'you.rank': '名氣大了……少來我這兒。' },
  zb_captain: { 'revt.bsx_wall.on': '三把。點了三把。我點的。', 'revt.bsx_wall.pre': '西邊的霧裡有東西。我看了一夜。', 'fest.bsx_dayue.on': '大閱？烽燧上照常守。', 'wx.fog': '霧天點火也看不見。我就站著看。', late: '三更了。我還醒著。' },
  zb_rationer: { 'wx.blizzard': '風雪天，隊排到屋裡來。', 'revt.bsx_grain.on': '一份一半。半塊。別問我。', 'revt.bsx_grain.post': '糧到了，一份照舊一塊。', 'fest.bsx_dayue.on': '大閱多一塊。今天排隊的笑。', 'wx.coldwave': '寒流，腿又記起它在哪兒了。', open: '排隊。糧牌拿出來。' },
  zb_star: { 'wx.coldwave': '寒流，凍梨更硬，價不變。', 'revt.bsx_grain.on': '天星照價。斷糧也照價。', 'revt.bsx_seal.on': '鯨脂收價壓一成，過幾天再說。', 'wx.snow': '雪天沒貨進。', open: '開門。凍梨到了。', 'you.gear': '這身行頭，該配個黑石硯。' },
  zb_smith: { 'you.armed': '刀口鈍了。放下，我看看。', 'revt.bsx_wall.on': '牆上壞的甲都送來。一夜補十件。', 'wx.coldwave': '寒流。今天不打甲，會裂。', 'fest.bsx_dayue.on': '大閱的甲，我擦了三天。', 'you.gear': '甲扣鬆了。過來。', dawn: '爐子生了，等鐵熱。' },
  zb_mortician: { 'revt.bsx_wall.on': '牆上下來的，又要多放幾個。我騰地方。', 'revt.bsx_wall.post': '這回送來五個。都有名字。', 'revt.bsx_grain.post': '斷糧那幾天，送來兩個老的。', 'wx.coldwave': '寒流。他們不怕冷了。', night: '晚上我陪他們說話。' },
  zb_porter: { dawn: '天亮了，頭一擔最值錢。', 'revt.bsx_grain.on': '糧車陷了，沒活。餓著。', 'revt.bsx_grain.post': '糧車到了，扛了一整天。', 'revt.bsx_wall.on': '箭油一擔一擔往牆上扛。我扛了九擔。', 'wx.snow': '雪天一擔多算一錢。', 'you.gear': '這身好，給我扛的話算你貴點。' },
  zb_water: { 'wx.blizzard': '風雪天挑水，一擔回來剩半擔。', 'revt.bsx_grain.on': '澡堂不開，我也不挑了。閒話倒多了。', 'revt.bsx_wall.on': '牆上下來的兵說，西段看見牆外有火。', 'wx.coldwave': '冰窟窿凍得砸不開。今天少四擔。', dawn: '頭一擔水最乾淨。', 'you.sick': '病了？喝熱水，別喝冰窟窿的。' },
  // ---- 寒淵 ----
  hyn_hunter: { 'revt.bsx_seal.pre': '冰下的影子多了。快了。', 'revt.bsx_seal.on': '海獸上冰。圍。看風。', 'revt.bsx_wall.on': '西邊的火。看見了。冰部不動。', 'revt.bsx_grain.on': '玄武沒糧。會來換肉。給。',
    'fest.bsx_lnl.on': '冰燈。我的那盞，去年亮到天明。', 'wx.blizzard': '風雪。冰下的不怕。', 'wx.snowClear': '雪停。腳印。三隻狼。往東。', dawn: '天亮。漁場。',
    'you.hurt': '血。冰會聞到。包起來。', 'you.gear': '皮衣。骨老縫的。' },
  hyn_keeper: { 'you.hurt': '血。進窟前，先包。', 'revt.bsx_seal.on': '海獸上冰。冰窟裡空了一半。', 'revt.bsx_wall.on': '牆上的火。不進窟。', 'revt.bsx_grain.on': '玄武的人來。不進窟。', 'fest.bsx_lnl.on': '冰燈。點完，回來守。',
    'wx.blizzard': '風雪。進窟的少。好。', 'wx.coldwave': '寒流。看你的手。', night: '夜裡。窟口不熄火。', 'you.armed': '矛放下。這是窟口。', 'you.back': '回來了。冰記得你。' },
  hyn_priest: { 'revt.bsx_seal.on': '底下那位放牠們上來的。帶崽的別碰。', 'revt.bsx_seal.post': '海獸下去了。淵裡安靜三天。', 'revt.bsx_wall.on': '牆那邊的火，照不到淵。', 'revt.bsx_grain.on': '玄武餓了。淵不餓。',
    'fest.bsx_lnl.on': '長夜裡，淵會應你的話。別回答。', 'wx.fog': '霧裡的聲音，一半是淵的。', 'wx.blizzard': '風雪夜，供品送不過去。明天。', late: '這時辰，底下那位最近。',
    'you.sick': '病了？去冰窟找阿洄要碗湯。', 'you.harm': '你做的事，淵也聽見了。' },
  hyn_host: { 'revt.bsx_seal.on': '海獸上冰，冰部的人連火塘屋都不來。', 'revt.bsx_wall.on': '西邊點火了？我就說北山待不得。', 'revt.bsx_grain.on': '鎮北城斷糧？我這兒柴也斷。冷死。',
    'revt.bsx_grain.post': '糧到了，柴還沒到。我照樣冷。', 'fest.bsx_lnl.on': '冰燈好看。我隔著窗看，外頭冷。', 'wx.blizzard': '這風，門縫裡吹得我牙疼。', 'wx.coldwave': '寒流！我又多穿了一層。四層。',
    dusk: '天黑了，火塘我添了兩塊脂。', 'you.hurt': '傷了？坐火邊。我坐門口，習慣了。', 'you.gear': '你這身暖和。哪兒做的？我也要。' },
  hyn_barter: { 'revt.bsx_seal.on': '海獸。脂多。冰鱒少。', 'revt.bsx_seal.post': '脂賤三天。皮貴。', 'revt.bsx_grain.on': '玄武拿糧磚來。換脂。', 'revt.bsx_wall.on': '牆的事。不換。',
    'fest.bsx_lnl.on': '冰燈一盞，脂一塊。', 'wx.blizzard': '風雪。不換。明天。', 'wx.snowClear': '雪停。換。', open: '換。', 'you.gear': '皮衣。換不換？', 'you.harm': '你。不換。' },
  hyn_oiler: { 'revt.bsx_seal.on': '海獸上冰！脂多得熬不完！', 'revt.bsx_seal.post': '這三天熬了四十桶！手都腫了！', 'revt.bsx_grain.on': '鎮北城沒糧，玄武的來換脂點燈。', 'revt.bsx_wall.on': '牆上的火，用的油還是我熬的！',
    'fest.bsx_lnl.on': '冰燈的脂，一半是我熬的！', 'wx.blizzard': '風雪天熬脂最好，味兒吹得遠。', 'wx.wind': '風往村裡吹？那今天別熬。', dawn: '天亮先添火，火停了脂就結塊。',
    'you.gear': '好衣裳，離我遠點，沾上味兒洗不掉。', 'you.hurt': '傷了？鯨脂抹上，好得快。' },
  hyn_star: { 'revt.bsx_seal.post': '鯨脂收了三十桶，南邊等著呢。', 'revt.bsx_seal.on': '鯨脂收價只能七成，你多擔待。', 'revt.bsx_grain.on': '鎮北城斷糧，糧磚在這兒也漲。', 'wx.coldwave': '算盤又凍了。', open: '開了，黑石收，鯨脂收。', 'you.gear': '好皮衣，南邊能賣一百兩。' },
  hyn_campw: { 'you.hurt': '傷了？進帳，火邊坐。', 'revt.bsx_seal.on': '營裡的人都上冰了，我看火。', 'revt.bsx_seal.post': '海獸肉吃了三天，孩子都胖了。', 'fest.bsx_lnl.on': '我的冰燈擺在大母那盞旁邊。', 'wx.blizzard': '風雪。帳釘再打深一點。', night: '火塘別讓它滅。' },
  hyn_priest2: { night: '夜、夜裡我不敢看淵。', 'revt.bsx_seal.on': '海、海獸好多。寒衣說別數。', 'fest.bsx_lnl.on': '我第一次點冰燈。手、手在抖。', 'wx.coldwave': '寒流……腳好痛。我沒說。', dawn: '供品送去了。冰、冰沒咬我。', 'you.sick': '病、病了？我去叫寒衣。' },
  // ---- 冰窟 ----
  hyn_mother: { 'revt.bsx_seal.on': '北海送肉來。帶崽的，放回去。', 'revt.bsx_wall.on': '玄武的牆叫了。淵沒叫。', 'revt.bsx_grain.on': '玄武餓了，就會來敲冰窟。給他們脂。',
    'fest.on': '長夜裡，一人一盞燈。', 'wx.blizzard': '外頭的風，進不了窟。', 'wx.coldwave': '冷氣是北海在吸氣。', night: '睡吧。冰替你守著。',
    'you.sick': '病了。去冰室，阿洄給你湯。', 'you.help': '{why}。冰部聽見了。', 'revt.bsx_seal.post': '海獸回去了。底下那位吃飽了。' },
  hyn_smith: { 'revt.bsx_seal.on': '海獸皮多了。衣裳做得快。', 'wx.coldwave': '冷。骨頭更硬。', 'you.gear': '這件衣，誰縫的？針腳歪。', night: '骨頭夜裡會響。', 'revt.bsx_seal.post': '皮三十張，夠一冬。' },
  hyn_store: { 'revt.bsx_seal.on': '海獸肉要來了。我騰地方。', 'revt.bsx_seal.post': '海獸肉多了四十塊。一百六十。', 'revt.bsx_grain.on': '玄武來換肉。大母說給。', 'wx.coldwave': '冷了好，肉不壞。', dawn: '數了。一塊沒少。' }
}));

/* ========== 各圖、北山的話（住戶誰都可能說） ========== */
LN_REG.beishan = lnBook({
  'revt.pre': '烽台的火色不對。有事要來。|牆這兩天叫得勤。',
  'revt.on': '牆那邊有事，你聽說了吧。',
  'revt.bsx_wall.pre': '夜裡烽台多了一把火。不是好兆頭。',
  'revt.bsx_grain.pre': '鎮北城的糧車晚了兩天。',
  'revt.bsx_seal.pre': '冰下影子多了，海獸要上來了。',
  winter: '長夜快到了，柴要囤到屋簷。|冬天的冰厚，車都走得了。', spring: '開春也下雪，只是軟些。', summer: '夏天雪薄，凍土都露出來了。', autumn: '秋天天黑得快，一天短一截。',
  'wx.blizzard': '這種天別出門，出門就回不來。', 'wx.snowClear': '雪停了，趕緊鏟門口。', 'wx.coldwave': '寒流來了，鼻子一吸就黏住。'
});
LN_REG.danhu = lnBook({
  'revt.bsx_wall.on': '西段的烽台點了三把，紅的。|牆上在徵人，桌子擺在西關下。',
  'revt.bsx_grain.on': '鎮北城斷糧了，凍魚一天一個價。',
  'revt.bsx_seal.on': '湖上也爬上來幾頭海獸。冰部都去了。',
  'fest.bsx_lnf.pre': '長夜快到了，邊春村在堆柴。',
  'fest.bsx_lnf.on': '今晚長夜，火不能滅。', dawn: '天亮了，冰洞又凍上了。', night: '牆頭的火一夜都亮著。'
});
bsxByHelp(LN_REG.danhu, 'revt.bsx_wall.post', '牆守住了。有外人上去守了一夜。|那一夜西關沒丟。聽說有個外人在。', '西段塌了一截，牆根夜裡有東西。|冰部的帳都挪到邊春村了。');
bsxByHelp(LN_REG.danhu, 'revt.bsx_seal.post', '冰部圍獵那天，有個外人守了一邊。', '海獸皮這幾天賣不上價，過兩天就漲。');
LN_REG.zhenbei = lnBook({
  'revt.bsx_wall.on': '十字口擺了徵人的桌子。|烽燧一路點過來了，三把。',
  'revt.bsx_grain.on': '配給減半，澡堂停燒。|配給所門口排到街口了。',
  'revt.bsx_seal.on': '寒淵那邊海獸上冰了，鯨脂要賤。',
  'fest.bsx_dayue.pre': '大閱快到了，校場天天在練。', 'fest.bsx_dayue.on': '大閱！南門外擂鼓了。', 'fest.bsx_dayue.post': '大閱完了，兵都去澡堂了。',
  dawn: '晨鼓響了，城門開了。', night: '暮鼓響過了，街上別待。'
});
bsxByHelp(LN_REG.zhenbei, 'revt.bsx_grain.post', '糧到了。聽說有外人幫著押車、捐糧。|配給照舊了，有人說要謝一個外人。', '鬧過事，店才剛開門。|糧到了，可誰也沒忘那幾天。');
bsxByHelp(LN_REG.zhenbei, 'revt.bsx_wall.post', '牆守住了，將軍說有外人一塊守的。', '單狐那邊塌了一段，牆上又抬下來幾個。');
LN_REG.hanyuan = lnBook({
  'revt.bsx_seal.on': '冰上黑了一片。海獸。|朔在召人圍獵。',
  'revt.bsx_wall.on': '西邊的烽燧亮了一夜。玄武的事。',
  'revt.bsx_grain.on': '玄武的人來換脂，拿糧磚。',
  'fest.bsx_lnl.pre': '長夜快到了，冰部在鑿冰燈。', 'fest.bsx_lnl.on': '今晚點冰燈，一人一盞。',
  dawn: '淵上的白氣，天亮最濃。', night: '夜裡別一個人去岸邊。'
});
bsxByHelp(LN_REG.hanyuan, 'revt.bsx_seal.post', '那個外人守對了風口。冰部記得。|海獸肉這幾天便宜，冰室都滿了。', '這回沒圍好，脂賤了，過兩天又貴。');
LN_REG.hyn_cave = lnBook({ dawn: '冰燈換了新脂。', night: '冰窟裡只有滴水聲。', 'revt.bsx_seal.on': '窟裡的人都上冰了。' });

/* ========== 一搭一唱（每句 18 字內） ========== */
CHAT_DUO.push(
  // ---- 單狐：指名的 ----
  ['any', '今天的鹽又下重了吧？', '你的魚又隔夜了吧？', 'dh_fishboss>dh_salter', 'danhu'],
  ['any', '這批凍魚，你秤少了二兩。', '你鹽多了二兩，扯平。', 'dh_salter>dh_fishboss', 'danhu'],
  ['any', '東邊那排冰薄了。', '照例插旗，不許人去。', 'dh_oldfish>dh_xwchief', 'danhu'],
  ['any', '老衛，官洞你也能下。', '我下公洞，公洞的魚老實。', 'dh_xwchief>dh_oldfish', 'danhu'],
  ['any', '吃。別讓人看見。', '……謝、謝謝姐姐。', 'dh_bbtrade>dh_refugee', 'danhu'],
  ['any', '又跟人說你打了七隻？', '姨，是六隻半。', 'dh_granny>dh_hunter', 'danhu'],
  ['any', '姨，今晚的湯有肉嗎？', '有狼肉。你打的那隻？', 'dh_hunter>dh_granny', 'danhu'],
  ['any', '荀驛丞，有信沒有？', '沒有。下趟我再問。', 'dh_innwife>dh_yicheng', 'danhu'],
  ['any', '旗。退。', '軍令沒下，旗不動。', 'dh_bbchief>dh_xwchief', 'danhu'],
  // ---- 單狐：家常 ----
  ['any', '今天冰幾寸？', '兩拃。能走車了。', null, 'danhu'],
  ['any', '凍魚又漲了？', '往南漲，這兒不漲。', null, 'danhu'],
  ['any', '你家炕燒了沒？', '燒了，柴就剩三捆。', null, 'danhu'],
  ['any', '牆頭今晚幾把火？', '一把。一把就好。', null, 'danhu'],
  ['any', '冰部又挪旗了。', '挪就挪，魚又不認旗。', null, 'danhu'],
  ['any', '滑魚上來沒？', '早上兩尾，背都是紅的。', null, 'danhu'],
  ['snow', '雪又厚了一層。', '鏟吧，不鏟門推不開。', null, 'danhu'],
  ['night', '狼叫了。', '數著呢，四聲。', null, 'danhu'],
  ['rv_bsx_wall', '西段點了三把。', '三把……那是破牆。', null, 'danhu'],
  ['rv_bsx_wall', '徵人的桌子擺出來了。', '我家那口子去了。', null, 'danhu'],
  ['rv_bsx_grain', '鎮北城斷糧了？', '凍魚又要漲。', null, 'danhu'],
  ['rv_bsx_grain', '糧車過不來。', '咱們有魚，餓不死。', null, 'danhu'],
  ['rv_bsx_seal', '湖上也爬來兩頭海獸。', '冰部的人眼睛都亮了。', null, 'danhu'],
  ['rv_bsx_seal', '海獸脂賤了。', '過幾天就貴，囤著。', null, 'danhu'],
  ['bsx_lnf', '柴夠不夠一夜？', '夠。不夠就拆門板。', null, 'danhu'],
  // ---- 鎮北城：指名的 ----
  ['any', '柴帳，你再對一遍。', '對、對了七遍了。', 'zb_quarter>zb_clerk', 'zhenbei'],
  ['any', '三捆柴，您、您簽個字。', '我沒拿，我不簽。', 'zb_clerk>zb_quarter', 'zhenbei'],
  ['any', '你家水今天溫的吧？', '你家炕今天涼的吧？', 'zb_innkeep>zb_bathlady', 'zhenbei'],
  ['any', '老賴，粥給我留一碗。', '留了，你給我留一池。', 'zb_bathlady>zb_innkeep', 'zhenbei'],
  ['any', '郎大人，又記我一筆？', '第四筆。坐下，慢慢說。', 'zb_dawnsgt>zb_judge', 'zhenbei'],
  ['any', '你的人昨晚犯夜。', '牆根有狼！犯得對！', 'zb_judge>zb_dawnsgt', 'zhenbei'],
  ['any', '今晚牆怎樣？', '安靜。安靜得不對。', 'zb_general>zb_captain', 'zhenbei'],
  ['any', '第十八擔，到了。', '十七。我數著呢。', 'zb_water>zb_bathlady', 'zhenbei'],
  ['any', '鍾大姐，今天有啥新鮮的？', '書吏的新襖子，你看見沒？', 'zb_porter>zb_water', 'zhenbei'],
  ['any', '今晚那批……', '我沒聽見，什麼都沒聽見。', 'zb_black>zb_porter', 'zhenbei'],
  // ---- 鎮北城：家常 ----
  ['any', '今天發了幾份？', '二百一十七。崔書吏說的。', null, 'zhenbei'],
  ['any', '鼓還有多久？', '一炷香。走快點。', null, 'zhenbei'],
  ['any', '牆頭換防了。', '換上去的是西營的。', null, 'zhenbei'],
  ['any', '凍梨漲了一兩。', '照例，冬天都漲。', null, 'zhenbei'],
  ['any', '你的糧牌呢？', '揣著呢，捂熱了。', null, 'zhenbei'],
  ['any', '烽燧那邊有煙。', '一股。一股沒事。', null, 'zhenbei'],
  ['night', '鼓響了。', '照例，回吧。', null, 'zhenbei'],
  ['rv_bsx_wall', '牆上缺人。', '我去報名了，你呢？', null, 'zhenbei'],
  ['rv_bsx_wall', '烽燧一路點過來了。', '數了，三把。', null, 'zhenbei'],
  ['rv_bsx_grain', '配給只發一半。', '一半也是一塊。', null, 'zhenbei'],
  ['rv_bsx_grain', '黑市的糧磚十二兩了。', '小聲點。', null, 'zhenbei'],
  ['rv_bsx_seal', '寒淵那邊海獸上冰了。', '冰部又有得吃了。', null, 'zhenbei'],
  ['rv_bsx_seal', '鯨脂要賤了。', '賤了也買不起。', null, 'zhenbei'],
  ['bsx_dayue', '你看見將軍沒？', '看見了，鬍子上全是霜。', null, 'zhenbei'],
  // ---- 寒淵：指名的 ----
  ['any', '東邊冰裂了。', '記下了。', 'hyn_hunter>hyn_keeper', 'hanyuan'],
  ['any', '那外人，拉得穩？', '穩。', 'hyn_keeper>hyn_hunter', 'hanyuan'],
  ['any', '腳。', '……我、我站著呢。', 'hyn_priest>hyn_priest2', 'hanyuan'],
  ['any', '淵裡有聲音嗎？', '有。別聽。', 'hyn_priest2>hyn_priest', 'hanyuan'],
  ['any', '你那味兒，飄到我屋裡了。', '什麼味兒？', 'hyn_host>hyn_oiler', 'hanyuan'],
  ['any', '馬老哥，今年走不走？', '走。明年。', 'hyn_oiler>hyn_host', 'hanyuan'],
  ['any', '柴。四捆。', '我自己都不夠燒！', 'hyn_barter>hyn_host', 'hanyuan'],
  ['any', '算盤又凍住了。', '揣懷裡，襖子借你一層。', 'hyn_star>hyn_host', 'hanyuan'],
  // ---- 寒淵：家常 ----
  ['any', '火塘。', '添了。', null, 'hanyuan'],
  ['any', '淵今天冒的氣大。', '底下那位醒著。', null, 'hanyuan'],
  ['any', '鯨脂熬好了？', '三遍。點燈不冒煙。', null, 'hanyuan'],
  ['any', '冰燈還亮著？', '亮。一夜沒滅。', null, 'hanyuan'],
  ['any', '朔回來了？', '回了。拖著一頭。', null, 'hanyuan'],
  ['any', '外人又來了。', '帶東西沒有？', null, 'hanyuan'],
  ['rv_bsx_seal', '冰上黑了一片。', '海獸。數不清。', null, 'hanyuan'],
  ['rv_bsx_seal', '帶崽的別打。', '大母說的。', null, 'hanyuan'],
  ['rv_bsx_wall', '西邊烽燧亮了。', '玄武的牆。不關淵的事。', null, 'hanyuan'],
  ['rv_bsx_wall', '牆那邊在徵人。', '冰部不去。', null, 'hanyuan'],
  ['rv_bsx_grain', '鎮北城沒糧了。', '來換肉的人會多。', null, 'hanyuan'],
  ['rv_bsx_grain', '玄武的人來換脂。', '脂換糧磚。不換銀子。', null, 'hanyuan'],
  ['bsx_lnl', '你的燈點了？', '點了。亮到天明。', null, 'hanyuan'],
  // ---- 冰窟 ----
  ['any', '肉還有幾塊？', '一百二十。天天數。', 'hyn_mother>hyn_store', 'hyn_cave'],
  ['any', '大母，衣裳縫好了。', '放著。等他回來。', 'hyn_smith>hyn_mother', 'hyn_cave'],
  ['any', '冰燈換脂了？', '換了。', null, 'hyn_cave'],
  ['any', '外頭風大？', '窟裡聽不見。', null, 'hyn_cave']
);

/* ========== 事件中，要角在做事（站到事情旁邊；白天才去，夜裡照常回家） ========== */
const BSX_BUSY = {
  bsx_wall: { danhu: { dh_innwife: [30, 9], dh_hunter: [24, 9], dh_xwchief: [38, 7] }, zhenbei: { zb_quarter: [63, 21], zb_clerk: [65, 21], zb_dawnsgt: [70, 24] } },
  bsx_grain: { zhenbei: { zb_rationer: [63, 21], zb_quarter: [66, 22], zb_porter: [61, 24], zb_water: [62, 24] } },
  bsx_seal: { hanyuan: { hyn_hunter: [70, 36], hyn_campw: [74, 39], hyn_oiler: [66, 38], hyn_priest: [80, 39] }, danhu: { dh_bbchief: [60, 34], dh_bbfish: [64, 35] } }
};
{ const A0 = anchorOf; anchorOf = function (d, h) {
  const r = A0(d, h); if (!S || h < 7 || h >= 19 || typeof bsxEvOn !== 'function') return r;
  for (const id in BSX_BUSY) { const at = BSX_BUSY[id][mapId()] && BSX_BUSY[id][mapId()][d.id]; if (at && bsxEvOn(id)) return [0, at[0], at[1], 1]; }
  return r;
}; }
