'use strict';
/* 第 36 批 VE 崑崙丘的人：各人的情境話（LN_NP）、當地的話（LN_REG）、一搭一唱（CHAT_DUO）。平常話與熟了的話寫在各自的 map_*.js。
 * 口氣：世界的盡頭，紅霧就在門外，這裡的人不談以後，只談今天、這一班、這一鍋。
 *
 * 人設（在乎什麼｜怎麼說話｜怎麼看你→熟了｜跟誰有關係）
 * 崑崙丘（破曉的前營：兵的黑色幽默；諢名照報到那天吃的；不說霧裡，說「那邊」）
 *   侯窩頭 書記官｜名冊第四百一十二行「鄭守義」三年沒人應｜報行數、照帳念，「記下了」｜當一個還沒寫進名冊的名字→把你記進「客」那一頁｜詹雲帆給他起的諢名；瞞著戴安兒名冊上有她男人
 *   滕驛路 軍需官｜帳上的數，香一支少一支｜先說不給，停一下再小聲給｜外人是來分東西的→偷偷多塞，帳上寫「霧吃了」｜嫌詹雲帆用米兇；孔地瓜的藥從他帳上出
 *   阮毛豆 鐵匠｜從渡陰關扛上來的砧、手上的活｜什麼都拿火候比｜當生意→自己人的刃順手磨｜想看歐旗腿裡那片鐵；跟伙房搶炭
 *   詹雲帆 伙房｜一天兩鍋，這是他對霧的回答｜先問吃了沒，人和事都說成吃的｜當客人先餵→要給你起諢名｜營裡的諢名是他起的；天天替姚戈留一碗
 *   孔地瓜 醫官｜缺藥，缺到拿笑話當藥｜笑話一句接一句，「恭喜」｜當人手→熟了才說實話、笑不出來｜歐旗腿裡的鐵她不敢取；說滕驛路是最摳的病人
 *   謝恪守 校尉｜丘口的門與營規｜營裡唯一不說笑的，命令句｜看著不攔→替你看門｜最信姚戈；擋嚴小路；旗是他縫歪的（霧宮的無夢還記得）
 *   姚戈 守門兵｜門後整齊的腳步聲｜說一半就停下來聽｜不太看你→把他聽見的數告訴你｜詹雲帆的那碗飯他從不下來吃；校尉問他，他說沒什麼
 *   戴安兒 朝聖者｜三年前跟遠征軍走的男人鄭守義｜每句繞回他、他的鞋、他的單衣｜討一口吃的→說起她自己｜跟著嚴小路來；侯窩頭說名冊上沒有
 *   祁儀 哨兵｜鑼和西邊的霧色｜報方位、報數，像在報軍情｜你擋著她看西邊→讓你上塔｜敲鑼叫醒睡崗的牛承業；鑼槌裂了，想要三危的硬木
 *   牛承業 巡營｜自己還活著，一天一天算「賺」｜什麼都算賺賠｜拉著你聊→分你乾糧｜把歐旗背回來的人
 *   歐旗 傷兵｜腿裡那片鐵、沒回來的那一隊｜拿腿疼報天氣，平板短句｜懶得理→說那一隊｜牛承業背他回來；孔地瓜不敢取鐵
 *   嚴小路 朝聖者｜進門，見神｜傳道的反問「不是嗎？」｜想拉你一起→承認他怕｜帶著戴安兒；被謝恪守擋
 *   鄒饅頭 站西門｜他娘寄來的信，他不識字｜急躁，「嘖」｜嫌你擋路→要你念信｜同鄉符鍋巴，嫌他膽小
 *   符鍋巴 新兵｜不想守夜｜結巴｜怕你→跟在你後頭｜鄒饅頭罩著他，也嚇他
 *   霧客營四個：引路的像早就認識你；一個學你剛說的話；一個只在你走開以後開口；一個在數數。
 * 三危（鴉衛的山寨：消息販子，說一半留一半當價錢，愛拿鳥比；山下的石家與阿岱是老百姓，說話前先看樁上有沒有鴉）
 *   闕羽 鴉首｜從天裂那天記到今天的卷宗，不能斷｜輕聲，話留一半當價錢｜當一則還沒查清的消息→肯把一句說全｜護著多嘴的小鴉；最信青蕪的記性
 *   青蕪 司簡｜遠征軍那一卷缺一頁｜把你說過的話原樣還你，報卷號｜防著，一字一字記→告訴你她忘不掉的苦｜跟侯窩頭同行對頭：她記日子，他記名字
 *   老鷂 養鴉人｜他的鴉，老黑三天沒回來｜只誇鴉不誇人，記鴉名不記人名｜你是餵鴉的人→讓你摸鴉｜罵小鴉笨
 *   星婆 觀霧台｜三十年的霧冊｜一句真一句假，自己說哪句是真的｜逗你→告訴你哪一半是真的｜說老岑的茶是三危唯一不說謊的
 *   老岑 寮房｜一壺茶沒人陪他喝完｜寨裡唯一說大白話的｜當客人→當茶伴｜跟星婆互損；買石老漢的蜜
 *   石老漢 採蜜人｜爹傳的繩子、自己老了的腿｜先看鴉樁才開口｜當買主→小聲說鴉衛的閒話｜怕女兒二妹下山
 *   阿岱 獵戶｜鴟叼走他的獵物｜只說獸，拿腳印打比方｜懶得理→告訴你哪裡有獸｜住石家隔壁；破曉的祁儀想要他的硬木
 *   小鴉 跑腿的｜想當正式鴉衛｜搶話、多嘴、說別人的事｜打聽你→要替你送信｜被老鷂罵
 *   烏七 守樁｜樁上的鴉數｜數數、盤問｜盤問你→報數給你聽｜小鴉來偷懶他都數著
 *   石二妹 採茶｜想下山看看｜拿泡茶打比方｜問你山下的事→塞你頭採的茶｜石老漢的女兒
 * 霧宮（溫柔得讓人發毛：不威脅、不解釋，只邀請；每個人都像早就認識你）
 *   絳雲 宗主｜「那一年」，時辰停住｜問外面是不是還是那一年｜當遲到的客人→叫你孩子｜誇無夢最乖
 *   素帷 知客｜每個客人喝過幾盞｜拖長，「…啊」收尾，說你上回來過（你沒來過）｜當久別的客人→熟客｜惦記門口那四個霧客
 *   醉不醒 釀霧師｜罈裡的時辰｜報方子報到一半忘了數｜不太醒→替你泡一罈｜霜葉嫌他慢
 *   霜葉 收晶的｜霧晶的成色｜稱斤論兩，又湊過來聞｜當貨源→多算你一兩｜等醉不醒的罈
 *   無夢 師姊｜坐霧，忘了的那些年｜不確定時間（三十年？三天？）｜像看以前的自己→想起她在崑崙營點過火盆｜記得一個縫旗縫歪的謝什麼（謝恪守）
 */

/* ---------- 分級（tests/klx_talk.js 照這張表查數量）：main 要角、folk 一般住戶、temp 站崗與營外的霧客 ---------- */
const KLX_TIER = {
  kl_clerk: 'main', kl_qm: 'main', kl_smith: 'main', kl_cook: 'main', kl_medic: 'main', kl_capt: 'main', kl_gsol: 'main', kl_pil1: 'main',
  kl_tower: 'folk', kl_sol1: 'folk', kl_sol2: 'folk', kl_pil2: 'folk', kl_sol3: 'folk', kl_sol4: 'folk',
  wg3_k0: 'temp', wg3_k1: 'temp', wg3_k2: 'temp', wg3_k3: 'temp',
  sw3_head: 'main', sw3_clerk: 'main', sw3_keeper: 'main', sw3_seer: 'main', sw3_cook: 'main', sw3_honey: 'main', sw3_hunter: 'main',
  sw3_young: 'folk', sw3_post: 'folk', sw3_teag: 'folk',
  wg3_lord: 'main', wg3_host: 'main', wg3_brew: 'main', wg3_gem: 'main', wg3_sister: 'main', wg3_g1: 'temp', wg3_g2: 'temp'
};

/* ---------- 各人的情境話 ---------- */
Object.assign(LN_NP, lnBook({
  // 崑崙丘
  kl_clerk: { 'revt.klx_redmoon.pre': '要紅月了。墨我先磨夠。', 'revt.klx_redmoon.on': '血月。今晚不點名。', 'revt.klx_redmoon.post': '血月那三夜的名字，我一頁一頁對過。',
    'revt.klx_bluebird.on': '三危撿到東西？刻了字的話，拿來我看。', 'revt.klx_pilgrim.on': '朝聖隊的人我不記。他們不是兵。……我記在背面。',
    'fest.klx_wusan.on': '霧散日。木牌前的名字，今天念給太陽聽。', 'wx.heavyfog': '霧大，墨乾得慢。今天的字都是糊的。', 'wx.snow': '雪天名牌凍在地上，撬起來字就裂。',
    dawn: '點名。第一個，侯窩頭。到。', night: '夜裡我把今天的名字再念一遍。', 'you.hurt': '你這傷再重一點，我就得問你籍貫了。', 'you.back': '你回來了。我在你那行畫了個圈。' },
  kl_qm: { 'revt.klx_redmoon.on': '血月。香先發守夜的。', 'revt.klx_redmoon.post': '血月三夜，香用掉四十一支。帳上紅了。',
    'revt.klx_bluebird.on': '青鳥掉的東西值錢？營裡缺的是箭。', 'revt.klx_pilgrim.on': '朝聖的來討水，一瓢一文。……算了，喝吧。',
    'fest.klx_wusan.on': '霧散日不用點香。帳上省一天。', 'wx.heavyfog': '霧大，香燒得快。又是錢。', 'wx.wind': '風大，帳篷繩斷了兩根。記帳上。',
    open: '開帳了。要什麼先說，別亂摸。', close: '收帳。今天的數又對不上。', 'you.gear': '這身甲抵三個月軍餉。賣不賣？', 'you.armed': '刀收起來。帳裡的東西砍不出折扣。' },
  kl_smith: { 'revt.klx_redmoon.on': '血月。爐子不熄，槍頭排隊。', 'revt.klx_redmoon.post': '血月過了，捲了口的刃堆了半棚。',
    'revt.klx_pilgrim.on': '朝聖的杖是木頭的。我修得了杖，修不了信。', 'revt.klx_bluebird.on': '玉勝？玉不能打。沒意思。',
    'fest.klx_wusan.on': '霧散日曬甲，我挨件看扣子。', 'wx.snow': '雪天鐵脆，淬火要慢一口氣。', 'wx.cold': '冷天爐邊最搶手。我這兒不收房錢。',
    noon: '晌午爐子最旺，有活趁現在。', 'you.gear': '這甲誰打的？火候差一口。', 'you.armed': '刀握那麼緊，手會比刃先鈍。', 'you.hurt': '傷口跟裂刃一樣，別硬撐。' },
  kl_cook: { 'revt.klx_redmoon.on': '血月。鍋照開，早點吃。', 'revt.klx_redmoon.post': '血月過了。這鍋多放了鹽，大家都流了汗。',
    'revt.klx_pilgrim.on': '朝聖的也是嘴。粥稀了點，一人一碗。', 'revt.klx_bluebird.on': '三危的青鳥吃蜜糕？比我們吃得好。',
    'fest.klx_wusan.on': '霧散日鍋裡下肉。一年就這一鍋。', 'wx.heavyfog': '霧再濃，炊煙也要冒。讓那邊看看。', 'wx.snow': '下雪了。雪水煮湯最清。',
    dawn: '頭一鍋開了。先喝湯，再說話。', dusk: '第二鍋。今天也撐過來了。', 'you.hurt': '先喝碗湯，血才補得回來。', 'you.sick': '病了別吃硬的。粥給你熬稀點。' },
  kl_medic: { 'revt.klx_redmoon.on': '血月。擔架排好了。', 'revt.klx_redmoon.post': '血月過了。傷的比去年少兩個。恭喜我。',
    'revt.klx_pilgrim.on': '朝聖的腳全是泡。挑破，不收錢。', 'revt.klx_bluebird.on': '青鳥掉東西？掉包藥下來就好了。',
    'fest.klx_wusan.on': '霧散日，傷兵抬出去曬太陽。', 'wx.cold': '冷天傷口好得慢，蓋兩條毯子。', 'wx.heavyfog': '霧大的夜，抬進來的都不流血。這才難治。',
    night: '夜裡別吵。睡著的就讓他睡。', 'you.hurt': '這口子不深。恭喜，你還得幹活。', 'you.sick': '發熱了？我只剩笑話，你先躺下。' },
  kl_capt: { 'revt.klx_redmoon.pre': '兩天後血月。箭清點，人點齊。', 'revt.klx_redmoon.on': '血月。拒馬架上，西門雙崗。',
    'revt.klx_pilgrim.on': '朝聖隊不准過丘口。拒馬架上。', 'revt.klx_pilgrim.post': '朝聖隊走了。門前的腳印，叫人掃了。',
    'revt.klx_bluebird.on': '三危的事歸鴉衛管。我們守門。', 'fest.klx_wusan.on': '霧散日照常換崗。霧會回來。',
    'wx.heavyfog': '大霧。巡營縮到火盆圈內。', 'wx.wind': '起風了。霧往東壓，西崗退兩步。', night: '夜裡誰出營，報給我。',
    'you.armed': '營裡收起兵器。這裡不是那邊。', 'you.hurt': '傷成這樣，今天不准出營。' },
  kl_gsol: { 'revt.klx_redmoon.on': '……今晚的腳步，亂了。', 'revt.klx_pilgrim.on': '他們想進門。……門裡的，也想出來。',
    'revt.klx_bluebird.on': '……鳥聲。這邊很少聽見。', 'fest.klx_wusan.on': '霧散了。……門後還是有聲音。',
    'wx.heavyfog': '霧大的時候……腳步近。', 'wx.wind': '風聲……蓋住了。我不喜歡。', late: '三更了。……他們在換崗。', dawn: '天亮。……停了。',
    'you.hurt': '你流血了。……門那邊聞得到。', 'you.back': '……你回來了。我聽出是你的腳步。' },
  kl_pil1: { 'revt.klx_redmoon.on': '月亮是紅的。他那邊看得見嗎？', 'revt.klx_pilgrim.on': '大隊來了。嚴小路說，跟著走就看得見他。',
    'revt.klx_pilgrim.post': '我跟了兩天。腳不肯再往前了。', 'revt.klx_bluebird.on': '青鳥能銜東西回來。也能銜人回來嗎？',
    'fest.klx_wusan.on': '霧散了，我看得見那道門了。他在門後嗎？', 'wx.cold': '好冷。他走的時候只帶了單衣。', 'wx.heavyfog': '霧裡有人影。每一個都像他。',
    night: '夜裡我在火邊坐著。等。', 'you.back': '你回來了。路上有他的消息嗎？', 'you.hurt': '你流血了……他走那天，我也看見人流血。' },
  kl_tower: { 'revt.klx_redmoon.on': '血月。我不下塔。', 'revt.klx_pilgrim.on': '東邊，幡，三十來人。往西。', 'wx.heavyfog': '霧大，看不過三十步。耳朵頂上。',
    'wx.wind': '風往東，霧也往東。西邊清了一塊。', night: '夜哨。別往西邊點燈。' },
  kl_sol1: { 'revt.klx_redmoon.on': '血月。今晚要是活過去，算賺兩天。', 'revt.klx_pilgrim.on': '朝聖的往霧裡走，我往回拉。拉不動。',
    'fest.klx_wusan.on': '霧散了！今天不算，今天是白送的。', 'wx.cold': '冷死了。沒凍死，又賺一天。', dusk: '巡完這一圈，今天就賺到了。', 'you.hurt': '傷了？命還在，你也賺了。' },
  kl_sol2: { 'revt.klx_redmoon.on': '腿疼得厲害。血月。', 'revt.klx_pilgrim.on': '往霧裡走。我那一隊也是這樣走進去的。', 'wx.heavyfog': '霧大。腿先知道。',
    'wx.cold': '冷天，鐵在肉裡像冰。', night: '夜裡別往霧原走。我說過了。' },
  kl_pil2: { 'revt.klx_pilgrim.on': '大隊來了。你不跟嗎？門要開了。', 'revt.klx_pilgrim.post': '……門沒開。下回會開的，不是嗎？',
    'revt.klx_redmoon.on': '紅月亮！神在睜眼，你不覺得嗎？', 'wx.heavyfog': '霧濃了，離門又近一步，不是嗎？', dawn: '早上門前的霧最薄。我每天去看。', 'you.back': '你又回來了。外頭沒有門，對吧？' },
  kl_sol3: { 'revt.klx_redmoon.on': '嘖，血月還要我站西門。', 'revt.klx_pilgrim.on': '幡往西走？收錢放行，校尉不在。……說笑的。',
    'wx.cold': '嘖，凍得握不住槍。', 'wx.heavyfog': '霧大到看不見自己的腳。', dusk: '換崗了沒？我腿站直了。', 'you.armed': '刀收好。嘖，西門口不准亮刃。' },
  kl_sol4: { 'revt.klx_redmoon.on': '血、血月……今晚不是我守吧？', 'revt.klx_pilgrim.on': '我、我什麼都沒看見。幡？哪有幡。', 'wx.heavyfog': '霧、霧裡是不是有人？',
    night: '夜裡我睡、睡不著。', dawn: '天亮了。又、又活一晚。', 'you.hurt': '你、你流血了。我去叫孔醫官？' },
  wg3_k0: { night: '……夜裡的霧，比較溫。', dawn: '……你今天也來得早。', 'you.hurt': '……你流血了。霧會替你舔乾淨。',
    'you.back': '……又是你。這邊走，你記得的。', 'wx.heavyfog': '……霧濃了。路反而好認。', 'revt.klx_pilgrim.on': '……他們都往這邊來。你也是。' },
  // 三危
  sw3_head: { 'revt.klx_redmoon.on': '血月夜，鴉不出巢。我們也不出。', 'revt.klx_bluebird.on': '青鳥掉了東西。撿到的人，會先來找我們。',
    'revt.klx_pilgrim.on': '拜裂教的大隊往霧牆走。有幾個名字，我們記了。', 'fest.klx_fangya.on': '放鴉日。看牠們怎麼飛，就知道今年太不太平。',
    'fest.klx_saiya.on': '賽鴉？誰快誰慢，是風說了算。', 'wx.wind': '起風了。鴉頂風飛，消息晚半天。', 'wx.snow': '雪天鴉不出門。這幾天三危沒有新鮮事。',
    night: '夜裡卷宗洞不點燈。鴉看得見，人不必。', 'you.back': '你回來了。你那一筒還開著。', 'you.gear': '換了衣裳？鴉不認衣裳，認臉。' },
  sw3_clerk: { 'revt.klx_redmoon.on': '血月第幾夜我都記。今夜第一筆：安靜。', 'revt.klx_bluebird.on': '玉勝問到兩條來歷再拿來。來路不明的不收。',
    'revt.klx_pilgrim.on': '大朝聖，這是第七回。前六回的人數我都記得。', 'fest.klx_fangya.on': '放鴉日要曬竹筒。一年就曬這一回。',
    'wx.snow': '雪天卷宗洞最乾。好日子。', 'wx.wind': '風大，竹筒的蠟封要壓緊。', noon: '午時。卷宗洞開著，要查快說。',
    'you.back': '「我再來看看。」你上回走的時候這麼說。', 'you.gear': '你換了腰帶。上回是麻的。', 'you.hurt': '傷了。我記下：某月某日，帶傷上山。' },
  sw3_keeper: { 'revt.klx_redmoon.on': '血月，鴉都縮著。別吵牠們。', 'revt.klx_bluebird.on': '青鳥？大鳥罷了。我的鴉比牠聰明。',
    'revt.klx_pilgrim.on': '拜裂教的人拿石頭丟鴉。鴉記住臉了。', 'fest.klx_fangya.on': '放鴉日！看看我的鴉，羽有光吧？',
    'fest.klx_saiya.on': '押黑旋。人的話別聽，聽鴉的。', 'wx.wind': '大風。鴉不飛，我也不飛。我本來就不飛。', 'wx.snow': '雪天鴉食多拌一把。',
    dawn: '鴉醒了。人還在睡。人就是懶。', 'you.gear': '你換了衣裳？斷翎認不出你了。……騙你的，牠認得。', 'you.hurt': '流血了？離鴉遠點，牠們聞得到。' },
  sw3_seer: { 'revt.klx_redmoon.on': '血月。這三夜，霧冊寫紅字。', 'revt.klx_bluebird.on': '青鳥替西邊那位取食。這句我敢擔保。',
    'revt.klx_pilgrim.on': '拜裂教往霧牆走。霧不歡迎他們。這句是真的。', 'fest.klx_fangya.on': '放鴉日的風向來從西邊來。今年說不定從東邊。',
    'wx.fog': '起霧了。霧冊上今天寫「中」。', 'wx.wind': '風大，霧往東跑。明天崑崙營霧淡。大概。', dusk: '黃昏的霧最好看，也最會騙人。', 'fest.klx_saiya.on': '今天黑旋贏。這句可能是真的。',
    'you.hurt': '你這傷三天就好。也許五天。', 'you.back': '你回來了。我昨天就算到了。……昨天沒算。' },
  sw3_cook: { 'revt.klx_redmoon.on': '血月，早點睡。茶我先溫著。', 'revt.klx_bluebird.on': '青鳥掉東西？砸到人沒有？',
    'revt.klx_pilgrim.on': '拜裂教的人上山討茶，我給了。茶又不認教。', 'fest.klx_fangya.on': '放鴉日人多，茶燒三壺。',
    'fest.klx_saiya.on': '賽鴉我不押。押的錢夠我買一年的茶。', 'wx.snow': '下雪好。雪水煮茶，三沸。', 'wx.cold': '冷？進來，灶邊坐。',
    open: '灶生起來了。要吃的說。', night: '鋪在裡頭。靠牆那張不漏風。', 'you.hurt': '傷了？先喝碗熱的再說。', 'you.back': '回來了？鋪還給你留著，靠牆那張。' },
  sw3_honey: { 'revt.klx_redmoon.on': '血月夜，門閂上。', 'revt.klx_bluebird.on': '青鳥掉東西了？別撿，鴉衛會來問。',
    'revt.klx_pilgrim.on': '紅布的人下山了。（看樁）……沒鴉，我才說。', 'fest.klx_fangya.on': '放鴉日鴉衛的人都在笑。一年就這一天。',
    'wx.wind': '風大不割蜜。崖上一晃，人就沒了。', 'wx.snow': '雪天蜂不出，蜜也不割。', dawn: '天亮了，去看繩。', 'fest.klx_saiya.on': '賽鴉？鴉衛的鴉，我不押。押了也是他們贏。',
    'you.gear': '這身好衣裳，掛繩下崖可惜了。', 'you.hurt': '傷了？抹點蜜，三危的人都這樣。' },
  sw3_hunter: { 'revt.klx_redmoon.on': '血月。獸不動。我也不動。', 'revt.klx_bluebird.on': '……青鳥。打不得。',
    'revt.klx_pilgrim.on': '紅布的人走鳥道。雪豹都躲了。', 'fest.klx_fangya.on': '放鴉日，鴟都躲起來。好打。',
    'wx.snow': '新雪。腳印清楚。', 'wx.wind': '風大。氣味亂。今天不打。', dawn: '天亮，上崖。', 'wx.cold': '冷。雪豹下來了。', 'you.armed': '刀拿反了。獸會笑。', 'you.hurt': '血味重。今天別上崖。' },
  sw3_young: { 'revt.klx_redmoon.on': '血月！老鷂說鴉不能出巢，我也不能！', 'revt.klx_bluebird.on': '青鳥掉了東西！我第一個知道的！',
    'fest.klx_fangya.on': '放鴉日！今年說不定讓我放一隻！', 'fest.klx_saiya.on': '我押雪尾！老鷂說押黑旋，他老了！', 'wx.snow': '下雪，又不能跑信了。', 'you.back': '你回來了！山下有什麼新消息？' },
  sw3_post: { 'revt.klx_redmoon.on': '血月。樁上的窗不點燈。', 'revt.klx_pilgrim.on': '紅布的人往崑崙走。今天十二個。',
    'fest.klx_saiya.on': '賽鴉在樁下。押注找我，十六點收。', 'wx.wind': '風大。樁晃。鴉全落了。', night: '夜裡上山的，一個不放。', 'you.back': '又上來了。第三回。我記著。' },
  sw3_teag: { 'revt.klx_redmoon.on': '血月，爹叫我早睡。', 'fest.klx_fangya.on': '放鴉日茶寮人多，我泡到手軟。', 'wx.snow': '雪壓著茶，開春的芽會甜。',
    'wx.cold': '冷天喝雪茶，從肚子暖起來。', dawn: '早上去坡上看茶。' },
  // 霧宮（室內：沒有天氣；各區的事傳不進來）
  wg3_lord: { 'revt.klx_redmoon.on': '紅月啊……那一年，也是這個顏色。', 'revt.klx_bluebird.on': '青鳥……替她取東西的鳥。她還在等。', 'revt.klx_pilgrim.on': '有人走過來了。……門開著，不用敲。', 'fest.klx_wusan.on': '霧散日……外頭的人，看得見我們嗎。',
    dawn: '……天亮了？外頭的人，又老了一天。', noon: '正午……那一年的正午，也是這麼靜。', night: '夜了。霧在這時候最甜。',
    late: '睡不著？……我也很久沒睡了。', spring: '外面開花了嗎？……開了，又會謝。', summer: '外頭熱嗎？……熱，是會老的意思。',
    autumn: '外頭的葉子落了吧。我這裡，什麼都不落。', winter: '下雪了嗎……雪是白的。我記得。',
    'you.hurt': '流血了……血跟霧，是同一個顏色。', 'you.armed': '刀放下吧。這裡沒有東西要你砍。', 'you.back': '……你回來了。我說過，你會回來的。' },
  wg3_host: { 'revt.klx_redmoon.on': '紅月啊……盞要多擺幾個……', 'revt.klx_bluebird.on': '青鳥掉了東西啊……會有人送來的。', 'revt.klx_pilgrim.on': '好多客人啊……盞夠不夠呢……', 'fest.klx_wusan.on': '霧散了啊……客人會少……一天而已。',
    dawn: '早……客人睡得好嗎……', noon: '午時了啊……這裡的午時，跟子時一樣。', night: '夜了啊……燈不用點。', late: '這麼晚……客人還醒著啊。',
    spring: '外頭是春天了啊……門口的客人，袖子上有花。', winter: '外頭冷啊……進來，這裡不冷，也不暖。', 'you.hurt': '傷了啊……坐，喝一盞就不疼了。',
    'you.gear': '換了新衣裳啊……上回那件，也好看。', 'you.back': '回來了啊……你的盞，還溫著。', 'you.sick': '病了啊……霧會照顧你的。' },
  wg3_brew: { 'revt.klx_redmoon.on': '紅月……泡出來的……特別甜……', 'revt.klx_bluebird.on': '青鳥……銜過沙棠嗎……', 'revt.klx_pilgrim.on': '來了好多人……罈子……不夠……', 'fest.klx_wusan.on': '霧散……罈子……空了一天……',
    dawn: '天亮……罈子要翻一翻……翻過了嗎……', noon: '午時……泡了幾個時辰了……', night: '夜裡的霧……最好泡……',
    late: '三更……醉……不醒……', spring: '春天……沙棠開黃花……泡酒最香……', autumn: '秋天……沙棠結紅果……沒有核……',
    winter: '冬天……罈子不冷……霧不怕冷……', 'you.hurt': '傷了……喝一口……就不記得疼了……', 'you.armed': '刀……別碰罈子……', 'you.back': '你回來了……罈子還沒好……三天是多久……' },
  wg3_gem: { 'revt.klx_redmoon.on': '血月的晶紅得透。……多給你一兩。', 'revt.klx_bluebird.on': '玉勝？玉我不收。……拿來我聞聞。', 'revt.klx_pilgrim.on': '朝聖的身上沒晶。……只有人。', 'fest.klx_wusan.on': '霧散日沒晶。……我歇一天。',
    dawn: '一早……晶最亮。拿來我看。', noon: '午時晶會軟。……別捏。', night: '夜裡的晶，聞起來像鐵。', late: '這麼晚還來賣晶？……我收。',
    spring: '春天的晶淡。……壓價兩成。', winter: '冬天的晶硬，成色好。……多給一兩。', 'you.hurt': '你的血……也有霧的味道了。',
    'you.gear': '這身衣裳沾了霧……別洗。', 'you.armed': '刀上有晶屑。……刮下來給我。', 'you.back': '回來了。……你身上的霧，比上回濃。' },
  wg3_sister: { 'revt.klx_redmoon.on': '紅月……營裡今晚會點很多火盆。', 'revt.klx_bluebird.on': '青鳥……我小時候也見過一次……吧。', 'revt.klx_pilgrim.on': '有人往這邊走……我也是這樣來的。', 'fest.klx_wusan.on': '霧散日……營裡會曬甲。我記得。',
    dawn: '天亮了嗎……我已經不數了。', noon: '午時……我好像在哪裡吃過午飯。', night: '夜裡……坐霧最好。你也坐。', late: '睡不著的人……最適合坐霧。',
    spring: '春天……營裡的人會曬甲……我怎麼知道的。', winter: '冬天……火盆旁邊最擠。……我在說哪裡？',
    'you.hurt': '疼嗎……坐下來，疼就遠了。', 'you.armed': '刀……我以前也有一把。', 'you.back': '你回來了……我記得你。……記得嗎？', 'you.sick': '病了……霧不會病。坐吧。' }
}));

/* ---------- 當地的話：崑崙丘（大區，崑崙營也用這本）、三危、霧宮 ---------- */
LN_REG.kunlun = lnBook({
  'revt.klx_redmoon.pre': '這兩夜月亮邊上發紅。|營裡在數箭。要紅月了。',
  'revt.klx_redmoon.on': '血月。少說話。|今晚別看月亮。|西門架拒馬了。',
  'revt.klx_redmoon.post': '血月過了。點名點了三遍。|那三夜的霧晶，堆了半帳。',
  'revt.klx_bluebird.on': '聽說青鳥在三危掉了東西。|青鳥往西飛，沒落地。',
  'revt.klx_bluebird.post': '三危那件東西，有人撿了沒？',
  'revt.klx_pilgrim.pre': '朝聖路上的杖插多了。大隊要來。|東邊的人說，有幡往這邊走。',
  'revt.klx_pilgrim.on': '朝聖隊插著幡往西走。|校尉說擋。誰擋得住信的人。|幡上寫「見神」。神在那邊？',
  'revt.klx_pilgrim.post': '朝聖隊過去了。路上剩一地杖。|朝聖的走了，營裡的水缸空了一半。',
  'fest.klx_wusan.pre': '霧好像淡了。明天霧散日？',
  'fest.klx_wusan.on': '霧散日，天是藍的。|一年就今天看得見遠處。',
  'fest.klx_wusan.post': '霧回來了。昨天跟做夢一樣。',
  spring: '開春了，霧裡有股土腥味。|春天霧原上冒綠芽，薲草也出來了。',
  summer: '夏天霧也不散，悶得慌。|夏天遺址那邊沙棠開黃花。',
  autumn: '秋天了，沙棠結紅果，沒有核。|秋風一起，霧往東翻。',
  winter: '冬天霧裡夾雪，紅的雪。|冬天火盆的炭一天多一筐。',
  'wx.fog': '今天的霧，比昨天紅。', 'wx.heavyfog': '霧濃得看不見旗桿。|這種霧，那邊的東西會走近。',
  'wx.snow': '雪落進霧裡，變成粉的。', 'wx.wind': '起風了，霧往東壓。', 'wx.cold': '冷，火盆圈擠滿了人。',
  dawn: '天亮了，霧還是紅的。', night: '夜裡別出火盆圈。'
});
LN_REG.sanwei = lnBook({
  'revt.klx_redmoon.pre': '崑崙那邊的月亮，邊上紅了。',
  'revt.klx_redmoon.on': '血月。鴉不出巢。|紅月底下，紅雲海翻得厲害。',
  'revt.klx_redmoon.post': '血月過了。鴉又出巢了。',
  'revt.klx_bluebird.on': '中峰的巢底下掉了東西。|三青鳥今天叫得兇。',
  'revt.klx_bluebird.post': '巢下那件東西，誰撿了？鴉知道。',
  'revt.klx_pilgrim.pre': '鳥道上有紅布的人往下走。',
  'revt.klx_pilgrim.on': '拜裂教的大隊在崑崙那邊走。|鴉從崑崙回來，說幡很多。',
  'revt.klx_pilgrim.post': '大朝聖過了。卷宗多了一筒。',
  'fest.klx_fangya.on': '放鴉日，岩縫口全是籠子。', 'fest.klx_saiya.on': '賽鴉，樁下圍了人。',
  spring: '開春了，雪茶要冒芽了。|春天崖蜂醒了，石家要掛繩了。',
  summer: '夏天雪線往上退，茶坡露出來了。|夏天崖壁上冒崖耳，雨後最多。',
  autumn: '秋天割第二回蜜。|秋天的風大，吊橋常過不去。',
  winter: '冬天鳥道結冰，上下山的人少。|冬天雪豹往低處走。',
  'wx.fog': '霧在腳下，峰頂是晴的。', 'wx.heavyfog': '霧漫上來了，連樁都看不清。', 'wx.snow': '下雪了，鴉縮著脖子。',
  'wx.wind': '風大，吊橋甩起來了。', 'wx.cold': '冷，茶寮的灶邊擠滿了。', dawn: '鴉出巢了。', night: '夜裡別上鳥道。'
});
LN_REG.wugong = lnBook({
  dawn: '……天亮了？這裡分不出來。', noon: '……正午。霧也睡午覺。', night: '……夜了。霧最濃。', late: '……三更。有人在數盞。',
  spring: '……外頭春天了嗎。', summer: '……外頭熱嗎。這裡不熱。', autumn: '……外頭的葉子，落了嗎。', winter: '……外頭下雪了嗎。'
});

/* ---------- 一搭一唱（每句 18 字內）：[情境, 甲, 乙, 誰, 在哪] ---------- */
CHAT_DUO.push(
  // 崑崙丘：有名有姓的
  ['any', '這袋米再撐十天。', '七天。我算過了。', 'kl_cook>kl_qm', 'kunlun'],
  ['any', '鍋裡少放點米。', '少放米，就多放人命。', 'kl_qm>kl_cook', 'kunlun'],
  ['any', '炭又少半筐，誰搬的？', '我。鍋比槍急。', 'kl_smith>kl_cook', 'kunlun'],
  ['any', '腿疼不疼？', '疼。要起霧了。', 'kl_medic>kl_sol2', 'kunlun'],
  ['any', '今天賺了幾天？', '你數。我不數。', 'kl_sol1>kl_sol2', 'kunlun'],
  ['night', '別敲鑼，我醒著。', '醒著也敲。', 'kl_sol1>kl_tower', 'kunlun'],
  ['any', '聽見什麼？', '……沒什麼。', 'kl_capt>kl_gsol', 'kunlun'],
  ['any', '戴姐，門要開了。', '他會在門口嗎？', 'kl_pil2>kl_pil1', 'kunlun'],
  ['dawn', '點名。詹雲帆。', '到。窩頭，吃了沒？', 'kl_clerk>kl_cook', 'kunlun'],
  ['any', '鍋巴，又輪你守夜。', '我、我跟你換？', 'kl_sol3>kl_sol4', 'kunlun'],
  ['any', '藥呢？', '櫃底那包。別說是我。', 'kl_medic>kl_qm', 'kunlun'],
  // 崑崙丘：家常
  ['any', '今天誰沒回來？', '還沒點名，別問。', null, 'kunlun'],
  ['any', '霧淡了點？', '淡了也是紅的。', null, 'kunlun'],
  ['any', '那邊有動靜嗎？', '有。一直都有。', null, 'kunlun'],
  ['any', '你報到那天吃啥？', '乾糧。所以叫乾糧。', null, 'kunlun'],
  ['fog', '火盆添炭了沒？', '添了。霧還是往裡擠。', null, 'kunlun'],
  ['night', '聽，腳步聲。', '數什麼，睡你的。', null, 'kunlun'],
  ['cold', '手凍得握不住槍。', '握不住就夾著。', null, 'kunlun'],
  ['rv_klx_redmoon', '今晚月亮是紅的。', '別看。看了睡不著。', null, 'kunlun'],
  ['rv_klx_redmoon', '拒馬架好沒？', '架好了，西門雙崗。', null, 'kunlun'],
  ['rv_klx_pilgrim', '朝聖隊到哪了？', '過營東了，明天丘口。', null, 'kunlun'],
  ['rv_klx_pilgrim', '擋還是不擋？', '校尉說擋。我說隨他。', null, 'kunlun'],
  ['rv_klx_bluebird', '三危掉了什麼？', '玉做的，聽說。', null, 'kunlun'],
  ['rv_klx_bluebird', '青鳥飛過去了？', '飛過去了，沒落地。', null, 'kunlun'],
  // 三危：有名有姓的
  ['any', '鴉食拌了沒？', '拌了！拌了兩回！', 'sw3_keeper>sw3_young', 'sanwei'],
  ['any', '我認得兩百個字了。', '斷翎認得三百張臉。', 'sw3_young>sw3_keeper', 'sanwei'],
  ['any', '明天晴。', '上回你也這麼說。', 'sw3_seer>sw3_cook', 'sanwei'],
  ['any', '茶好了，喝不喝？', '喝。這句是真的。', 'sw3_cook>sw3_seer', 'sanwei'],
  ['any', '山下沒蜜，別想了。', '山下有糖。', 'sw3_honey>sw3_teag', 'sanwei'],
  ['any', '昨天上山幾個？', '三個。一個說謊。', 'sw3_head>sw3_clerk', 'sanwei'],
  ['any', '又來偷懶？', '我、我來送信的！', 'sw3_post>sw3_young', 'sanwei'],
  ['any', '（看樁）……有鴉。', '那就別說了。', 'sw3_hunter>sw3_honey', 'sanwei'],
  // 三危：家常
  ['any', '樁上幾隻鴉？', '十七。說話小聲點。', null, 'sanwei'],
  ['any', '山下有消息嗎？', '有。你拿什麼換？', null, 'sanwei'],
  ['any', '那件事你聽說沒？', '聽說一半。', null, 'sanwei'],
  ['wind', '吊橋過得去嗎？', '過不去，走石樑。', null, 'sanwei'],
  ['snow', '雪茶壓壞沒？', '壓不壞，開春更甜。', null, 'sanwei'],
  ['dawn', '鴉出巢了。', '消息也該出門了。', null, 'sanwei'],
  ['cold', '進來喝口茶。', '老岑那兒？好。', null, 'sanwei'],
  ['rv_klx_redmoon', '紅月亮出來了。', '鴉全縮回巢了。', null, 'sanwei'],
  ['rv_klx_redmoon', '霧海翻得好兇。', '血月嘛。別往下看。', null, 'sanwei'],
  ['rv_klx_bluebird', '巢下掉了什麼？', '白的，亮的。別碰。', null, 'sanwei'],
  ['rv_klx_bluebird', '青鳥叫了一早上。', '牠找東西呢。', null, 'sanwei'],
  ['rv_klx_pilgrim', '崑崙那邊的幡多嗎？', '鴉說數不清。', null, 'sanwei'],
  ['rv_klx_pilgrim', '紅布的下山了？', '下了。樁上記著。', null, 'sanwei'],
  // 霧宮
  ['any', '無夢，坐多久了？', '……三天？', 'wg3_lord>wg3_sister', 'wugong'],
  ['any', '宗主……那一年。', '……還是那一年。', 'wg3_sister>wg3_lord', 'wugong'],
  ['any', '醒著嗎……', '……醒……著……', 'wg3_host>wg3_brew', 'wugong'],
  ['any', '晶呢？', '等你泡完，晶都老了。', 'wg3_brew>wg3_gem', 'wugong'],
  ['any', '罈子好了沒？', '……三天是多久……', 'wg3_gem>wg3_brew', 'wugong'],
  ['any', '客人的晶……收了嗎。', '收了。聞過了。', 'wg3_host>wg3_gem', 'wugong'],
  ['any', '……甜的。', '……那一年的雪。', 'wg3_g1>wg3_g2', 'wugong'],
  ['any', '……客人來了。', '……來了啊。', null, 'wugong'],
  ['any', '……幾時了？', '……不急。', null, 'wugong'],
  ['any', '再一盞？', '……再一盞。', null, 'wugong'],
  ['any', '外頭的火盆……', '……好吵。', null, 'wugong'],
  ['night', '……天黑了嗎？', '……這裡沒有天。', null, 'wugong'],
  ['dawn', '……天亮了？', '……亮了也一樣。', null, 'wugong']
);
// 圖代號 kunlun 跟大區代號一樣：主線（chatter.js）認「在哪」是圖代號時只算那張圖，所以寫給崑崙營的家常不會跑到三危
