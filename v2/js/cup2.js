'use strict';
/* V2-8Y 大賽生涯（docs/specs/batch48/b48_8Y.md）。接在 cup.js 的十三場上面：
 *   對手升階：你奪冠一次，下一屆整體強一階（最多四階），名單換掉兩三個；輸了不降。改的是對手的能力值（XY_UP），判定與賠率照舊。
 *   宿敵：一場一個，平日在鎮上（走到的才建），撞他提上一屆的輸贏，下一屆一定來。
 *   衛冕：上屆冠軍再下場，開場一行介紹、觀眾換話、守住了獎金多兩成；連冠的稱號前面加二連、三連、五連。
 *   年度積分榜：十三場的名次給分（XY_N.pts），冬末貼在委託榜，你進前三有獎。沒跑到的屆照 cup.js 的規矩補跑，不寫死。
 *   生涯：勢力面板「大賽錄」一頁。選手照各地分族。
 * 存檔 S.cup.xy = { res: { 年: { 大賽: [[誰, 名次]…] } } 還沒公布的, riv: { 大賽: { r 上一屆 w|l|d|n, w, l, d } }, st: { 大賽: 連冠幾屆 }, hit 飛車會押中幾次,
 *   py 公布到哪一年, top 最近一張榜 { y, t, L: [[誰, 分]…] }, yrs [[年, 名次, 分]…], yt { n 稱號, y } }；進行中的那一屆多記 tk 對手幾階、df 你連冠幾屆、nw 新人。 */
const XY_N = { tier: 4, defend: 0.2, pts: { 1: 10, 2: 6, 3: 4, 4: 3 }, rest: 1, pubDay: 117, pin: 12, gold: [200, 100, 50], title: ['天下魁首', '天下榜眼', '天下探花'] };

/* ---------- 名單：候補 [名字, 照第幾位的底子, '頭 衣色 膚 髮色 身 女', 一句話, 另外的欄位] ---------- */
const XY_SUB = {
  jw: [['窯工大炳', 4, 'band #7a4a32 3 #2a2420 vest', '「窯口烤了一天，這點酒當水喝。」'], ['酒坊秋嫂', 6, 'kerchief #8a4a5a 1 #2a2622 apron 1', '「酒是我釀的，後勁多大我知道。」'], ['馬幫老九', 8, 'turban #5a6a4a 2 #3a3028 short', '「走一趟馬幫，十八家酒館都認得我。」'],
    ['說書的賈先', 5, 'cap #4a5a7a 1 #6a6458 gown', '「划拳跟說書一樣，要會賣關子。」'], ['獵戶孟熊', 6, 'beard #6a5a3a 2 #2a2018 furcoat', '「手指粗，可是出得快。」'], ['鏢師白五', 4, 'topknot #3a4a5a 2 #1a1a1a short', '「交了鏢才敢喝，今天敞開喝。」']],
  dw: [['算盤老費', 4, 'cap #3a4a3a 1 #8a8478 gown', '「大小各半，算來算去算的是人。」'], ['花臉崔九', 3, 'band #8a3a5a 2 #1a1a1a vest', '「臉上這一塊，是賭輸了畫的。」'], ['綢緞莊沈姐', 0, 'bun #6a4a8a 0 #2a2622 dress 1', '「一匹綢子一匹綢子地賺，籌碼也一樣。」'],
    ['渡口老柴', 5, 'straw #5a6a5a 2 #6a6458 short', '「看風向，看水色，看誰手氣旺。」'], ['夜貓子田七', 1, 'hood #2a2a3a 1 #1a1a1a robe', '「天越黑我越清醒。」'], ['退隱的老千', 6, 'bald #4a3a3a 2 #777777 robe', '「洗手十年了，規規矩矩坐一桌。」']],
  yz: [['快嘴阿飛', 7, 'band #c05a3a 2 #2a2420 vest', '「嘴快腿也快，回頭跟你說我怎麼贏的。」'], ['郵差老莫', 5, 'cap #3a6a5a 2 #6a6458 short', '「一封信送了三百里，鞋底換了兩雙。」'], ['挑茶的柱子', 1, 'straw #6a7a3a 3 #2a2622 vest', '「肩上沒擔子，腳都不會走路了。」'],
    ['羊倌阿禾', 0, 'kerchief #c8b890 2 #3a2a1a short', '「追羊練出來的，羊可不走直路。」'], ['女驛卒燕子', 4, 'pony #3a5a8a 1 #2a2018 short 1', '「文書我送得最快，今天空手更快。」'], ['山路老彭', 5, 'beard #5a4a3a 2 #8a8478 short', '「平路算什麼，我跑的是山路。」']],
  cb_jd: [['石墩子', 3, 'bald #5a5a62 3 #222222 armor', '「推得動我，算你贏。」'], ['雪橇老霍', 7, 'furcap #6a5a4a 2 #8a8478 furcoat', '「拉了一輩子雪橇，拉人也一樣。」'], ['女兵祝英', 6, 'pony #3a4a6a 1 #2a2018 armor 1', '「個子小，絆人剛好。」'],
    ['伙房大杓', 1, 'band #8a7a5a 2 #2a2420 apron', '「一鍋飯端得穩，人也站得穩。」'], ['火部阿烈', 6, 'short #a04a2a 3 #5a2a1a vest', '「南邊來的，一出手就要見分曉。」'], ['獨臂馬校', 2, 'helmet #2a2a32 2 #6a6458 armor', '「一條胳膊，夠用。」']],
  cb_cu: [['冰匠老敖', 5, 'beard #5a7a8a 2 #c8c8c8 furcoat', '「這條冰道是我澆的，哪裡快我知道。」'], ['北帳朵蘭', 2, 'braid #8a5a6a 2 #2a2018 furcoat 1', '「擲出去就別喊，喊了它也不聽。」'], ['漁洞老海', 6, 'furcap #4a5a6a 2 #8a8478 furcoat', '「盯冰窟窿盯了三十年，眼力在。」'],
    ['雪橇手塔吉', 8, 'hood #6a4a3a 3 #2a2420 furcoat', '「慢慢來，石頭自己會走。」'], ['守燈的阿燈', 2, 'kerchief #7a6a3a 1 #4a3a2a robe', '「看得清圈心，因為燈是我點的。」'], ['西帳鐵木', 5, 'band #4a4a3a 3 #1a1a1a furcoat', '「西帳三年沒贏了，我來。」']],
  cb_cy: [['阿鷂・墨點', 1, 'hood #2a2630 2 #2a2420 robe', '「墨點頭上一撮白，飛起來好認。」', { cr: '墨點' }], ['桑婆・夜啼', 8, 'kerchief #3a3442 1 #c8c2b8 robe 1', '「夜啼白天也飛，就是愛叫。」', { cr: '夜啼' }], ['羅二・翻山', 6, 'band #1e1e26 3 #2a2420 robe', '「牠叫翻山，三座針峰算什麼。」', { cr: '翻山' }],
    ['小雁・銅爪', 7, 'braid #26262e 1 #3a3a3a robe 1', '「銅爪抓得牢，飛得也貼。」', { cr: '銅爪' }], ['崔伯・老煙', 4, 'beard #3a3442 2 #c8c2b8 robe', '「老煙不快，風裡來煙裡去。」', { cr: '老煙' }], ['南霜・逐雪', 0, 'pony #2a2630 1 #2a2420 robe 1', '「逐雪頭一年出賽，別嚇著牠。」', { cr: '逐雪' }]],
  cxbh: [['斥候許風', 2, 'band #6a5a3a 2 #2a2018 armor', '「追風送過八百里急報，沒誤過時辰。」', { hn: '追風' }], ['馬場朱娘', 3, 'pony #8a4a3a 1 #2a2420 short 1', '「棗兒是我接生的，牠認得我的口哨。」', { hn: '棗兒' }], ['鏢頭雷震', 4, 'beard #4a3a4a 3 #2a2420 short', '「滾雷脾氣大，跑起來你就知道。」', { hn: '滾雷' }],
    ['草原蘇合', 6, 'furcap #7a6a4a 3 #3a2a1a furcoat', '「踏雪吃的是帶露水的草，腿長。」', { hn: '踏雪' }], ['釘掌的老柯', 1, 'cap #5a5a5a 2 #8a8478 apron', '「四隻掌都是我親手釘的，不打滑。」', { hn: '鐵掌' }], ['少將軍霍青', 0, 'helmet #8a3a3a 1 #1a1a1a armor', '「青霜跟我一樣，不愛走在別人後頭。」', { hn: '青霜' }]],
  cxck: [['磨坊老丁', 7, 'cap #c8b890 2 #8a8478 apron', '「石磨吃的是頭道麥麩，結實。」', { ck: '石磨' }], ['唱戲的筱紅', 3, 'bun #a83a5a 0 #1a1a1a dress 1', '「小霸王一上台，滿堂彩。」', { ck: '小霸王' }], ['更夫老梆', 0, 'hood #3a3a4a 2 #6a6458 robe', '「五更天準時叫，打架也準時贏。」', { ck: '五更' }],
    ['皮匠魏三', 2, 'bald #6a4a2a 3 #333333 apron', '「老皮皮厚，啄不穿。」', { ck: '老皮' }], ['糧商鄭胖', 8, 'hat #8a6a3a 1 #2a2622 gown', '「吃我家的米長大，不贏說不過去。」', { ck: '米缸' }], ['驛丞老裴', 7, 'cap #3a5a6a 1 #6a6458 gown', '「來往的客人都誇牠凶，我就報了名。」', { ck: '過路虎' }]],
  cdsj: [['抄經的慧娘', 6, 'bun #6a7a5a 0 #2a2622 dress 1', '「抄經抄得手穩，投壺也是一筆一筆。」'], ['琴師嵇安', 0, 'topknot #4a4a6a 1 #1a1a1a gown', '「聽壺聲，像聽弦。」'], ['道觀清岩', 6, 'topknot #5a6a7a 1 #8a8478 robe', '「心不在壺，矢自己就進去了。」'],
    ['弩手高遠', 7, 'helmet #3a5a4a 2 #2a2018 armor', '「弩要瞄，矢要送。我兩樣都練。」'], ['教書的方正', 3, 'cap #6a5a4a 1 #6a6458 gown', '「學生都來看了，不能丟臉。」'], ['採桑的素素', 5, 'kerchief #5a8a5a 1 #2a2420 skirt 1', '「採桑要挑葉，投壺要挑時候。」']],
  cdfc: [['肱十七', 1, 'band #3a6a6a 2 #2a2420 vest', '「流星沒別的好處，就是快。」', { cart: '流星', col: '#3a8a8a' }], ['巧匠墨珠', 0, 'bun #6a5a8a 1 #1a1a1a apron 1', '「齒輪是我一齒一齒銼的。」', { cart: '紫燕', col: '#7a5ac0' }], ['風箱老韋', 5, 'bald #7a5a3a 3 #777777 apron', '「大肚裝得下兩口風，飛得久。」', { cart: '大肚', col: '#a8742a' }],
    ['獨輪阿沖', 3, 'short #8a4a2a 2 #3a2a1a vest', '「少一個輪子，輕！」', { cart: '獨輪', col: '#d8683e' }], ['補翼的秀姑', 2, 'kerchief #8a8a5a 1 #2a2622 apron 1', '「哪一塊布吃風，我摸得出來。」', { cart: '青布', col: '#4a7a4a' }], ['老機師肱原', 7, 'beard #4a5a6a 2 #c8c8c8 robe', '「退下來三年，手癢。」', { cart: '舊夢', col: '#5a6a8a' }]],
  cnft: [['米行二爺', 0, 'hat #8a7a4a 1 #6a6458 gown', '「單單雙雙，跟量米一樣。」'], ['撐傘的青姨', 3, 'bun #3a6a6a 0 #2a2622 dress 1', '「前面看，後面押。」'], ['海客老辛', 4, 'turban #2a5a7a 3 #3a3028 vest', '「浪裡撿回來的命，籌碼算什麼。」'],
    ['燈籠匠阿朱', 2, 'band #c8503a 2 #2a2420 apron', '「上一攤亮哪盞，我就跟哪盞。」'], ['當鋪朝奉', 0, 'cap #3a3a3a 1 #8a8478 gown', '「看貨看一輩子，看攤也看得準。」'], ['跑船的六姑', 5, 'kerchief #8a5a3a 2 #2a2018 short 1', '「一號船、一號碼頭，押一番。」']],
  cnsr: [['宗門的秦箏', 3, 'pony #b5482c 1 #1a1a1a short 1', '「師姐讓出的位子，我替她射回來。」'], ['熱泉的焦大', 4, 'short #8a4a2a 3 #5a2a1a vest', '「靶子冒不冒煙，我都看得見。」'], ['邊軍的耿直', 7, 'helmet #4a4a52 2 #2a2420 armor', '「牆上射了七年，靶子不會躲。」'],
    ['採珠的阿洄', 6, 'braid #3a7a8a 2 #2a2420 short 1', '「水裡看東西要折一折，岸上簡單多了。」'], ['打雁的老范', 5, 'straw #6a6a3a 2 #8a8478 short', '「雁會飛，靶不會，手下留情了。」'], ['做弓的呂叔', 2, 'beard #7a5a3a 2 #6a6458 apron', '「自己做的弓，自己來試。」']],
  cnqx: [['藥圃的老葛', 5, 'straw #5a7a4a 2 #8a8478 short', '「餵過人參渣，叫聲都不一樣。」', { cn: '參鬚' }], ['戲班的大鑼', 7, 'band #a83a3a 2 #1a1a1a vest', '「一敲鑼牠就來勁。」', { cn: '鑼心' }], ['繡坊的銀線', 5, 'bun #8a5a8a 0 #2a2622 dress 1', '「盒子是我繡的，蟲是我爹傳的。」', { cn: '金線' }],
    ['碼頭的黑炭', 6, 'bald #2a3a4a 3 #222222 vest', '「石縫裡翻出來的，跟我一樣硬。」', { cn: '石敢當' }], ['看墳的老邱', 2, 'hood #4a4a4a 1 #c8c8c8 robe', '「夜裡沒人說話，就聽牠叫。」', { cn: '守更' }], ['茶山的阿翠', 7, 'kerchief #4a8a5a 1 #2a2420 skirt 1', '「茶樹底下的蟲，牙是青的。」', { cn: '青牙' }]]
};
// 跑場的：六個大人一年到頭跟著大賽走，一人四場，年度榜上常見 { 大賽: [照第幾位的底子, 一句話, 另外的欄位] }
const XY_TOUR = [
  ['商無咎', 'hat #5a3a6a 1 #2a2622 gown', 'human', { cnft: [0, '「賭坊的茶哪家好，我都喝過。」'], dw: [4, '「春天押番攤，夏天押骰子，一年就這麼過。」'], cnqx: [5, '「蟲是路上買的，緣分。」', { cn: '過路錢' }], jw: [4, '「跑了一年場，最後這一場只管喝。」'] }],
  ['燕十一', 'pony #3a6a8a 2 #1a1a1a short', 'yumin', { cxbh: [4, '「馬是借的，跑得贏就買。」', { hn: '借風' }], yz: [4, '「剛下馬，腿還熱著。」'], cnsr: [6, '「跑得動，也射得動。」'], cb_jd: [7, '「摔人我最不行，練練。」'] }],
  ['柳七娘', 'bun #a84a6a 0 #2a2622 dress 1', 'fox', { cnft: [3, '「十三場大賽，我最愛有燈的這一場。」'], cdsj: [6, '「手要輕，心要狠。」'], cxck: [8, '「牠叫胭脂，可別小看。」', { ck: '胭脂' }], cb_cu: [2, '「冷死了，擲完我就回南邊。」'] }],
  ['鐵笛老宋', 'beard #4a6a5a 2 #c8c8c8 robe', 'human', { cb_cy: [4, '「我吹笛，牠就飛。」', { n: '老宋・笛聲', cr: '笛聲' }], dw: [0, '「老了，坐得住。」'], cnqx: [5, '「蟲叫也是曲子，我帶笛子來和。」', { cn: '小調' }], jw: [8, '「喝完這一場，今年就算過完了。」'] }],
  ['胡旋', 'braid #c8803a 2 #3a2a1a vest 1', 'yanhuo', { cxbh: [3, '「我跟馬一起跳舞，牠懂拍子。」', { hn: '胭脂雪' }], yz: [5, '「轉圈轉慣了，直著跑反倒輕鬆。」'], cdsj: [7, '「轉三圈再投，照樣進。」'], cb_cu: [6, '「冰上轉圈，全場只有我會。」'] }],
  ['陶大石', 'band #7a6a4a 3 #2a2420 vest', 'kuafu', { cb_cy: [1, '「鴉站我肩上，看得最遠。」', { n: '大石・山眼', cr: '山眼' }], cnsr: [4, '「弓太小，我怕拉斷。」'], cxck: [0, '「雞比我凶。」', { ck: '小石頭' }], cb_jd: [6, '「可算輪到我拿手的了。」'] }]
];
// 宿敵：i 是 foes 的序號，at 平日站的地方（沒寫的本來就在鎮上）；w 你上一屆名次比他好、l 他比你好、n 你沒來
const XY_RIV = {
  jw: { i: 1, w: ['「上回那幾碗，我認。今年換大碗。」', '「輸給你，酒都比較香。」', '「我把腿都賭上了還是輸你，服。」'], l: ['「上回你差一碗。就一碗。」', '「練過沒有？手指別抖。」', '「別急，酒量是一年一年養的。」'], n: ['「上一屆等你等到酒涼。」', '「你不來，贏了也沒人說嘴。」', '「冬天那場，記得來。我留個碗給你。」'] },
  dw: { i: 0, at: ['guandao', 25, 31], w: ['「最後那一手，你押得漂亮。」', '「我回去把十二手重算了一遍，你沒押錯。」', '「金骰盅先寄你那裡，擦乾淨點。」'], l: ['「你就是急。骰子不急。」', '「上回你籌碼散得太早，可惜。」', '「再來，熬得住你就贏我了。」'], n: ['「上一屆的椅子，我替你留了半場。」', '「沒你在桌上，悶。」', '「夏天那桌你得來，我想再看你押一次。」'] },
  yz: { i: 2, at: ['guandao', 63, 38], w: ['「你最後那一段怎麼還有力？教教我。」', '「我起步明明比你快！算你行。」', '「回去我多跑了十里，等著。」'], l: ['「看到我的腳底了吧？」', '「你跟得比去年緊了，我有聽見。」', '「前半段別省，來追我。」'], n: ['「上一屆你沒來，我跑得好無聊。」', '「回頭一看，沒人追，差點停下來。」', '「春天那場你來，我讓你先聽我喘。」'] },
  cb_jd: { i: 2, w: ['「躺過沙了。沙是熱的。」', '「上回那一下，我想了一整年。」', '「營裡都在學你那一手，我也是。」'], l: ['「腳步比上回穩了。再練。」', '「你倒下去的時候沒閉眼，好。」', '「秋天再來，我還在這裡。」'], n: ['「上一屆的沙坑，少了一個人。」', '「贏了別人，不算贏。」', '「你不來，新兵都不肯看。」'] },
  cb_cu: { i: 4, at: ['hanyuan', 24, 42], w: ['「你的石頭停得比我近。冰選了你。」', '「我去量過，差一指。」', '「好石頭。好手。」'], l: ['「太用力。冰不喜歡。」', '「你看的是石頭，要看圈心。」', '「冬天還長，慢慢擲。」'], n: ['「上一屆，圈心空了一塊。」', '「等你的那顆石頭，我收著。」', '「長夜裡，來個對手也好。」'] },
  cb_cy: { i: 0, at: ['sanwei', 40, 60], w: ['「老墨回來盯著你的鴉看了三天。」', '「你那隻，餵得好。」', '「輸給你，老墨沒生氣，牠只是餓。」'], l: ['「你的鴉翅膀還會再硬。」', '「多放幾回，牠會認得風。」', '「老墨說牠記得你那隻。」'], n: ['「上一屆天上少了一隻。」', '「老墨繞了兩圈，像在找誰。」', '「春天帶你的鴉來，我備肉。」'] },
  cxbh: { i: 0, at: ['zhenxi', 92, 26], w: ['「烏騅頭一回看見別人的馬尾巴。」', '「好馬，好騎手。我敬你一碗。」', '「上回輸得痛快，今年別想。」'], l: ['「你最後一圈抽鞭太早。」', '「你那匹馬，再給牠一年。」', '「能跟到第二圈的沒幾個，你算一個。」'], n: ['「上一屆閘口空著，烏騅都懶得跑。」', '「馬病了？人病了？春天記得來。」', '「頭名拿得沒滋味，等你呢。」'] },
  cxck: { i: 5, at: ['zhenxi', 70, 54], w: ['「黑煞蔫了三天，你得賠牠一頓好的。」', '「你那隻什麼來路？借我瞧瞧。」', '「雞王讓給你，雞頭我還當著。」'], l: ['「黑煞沒使全力，你別灰心。」', '「你那隻膽子有，差點斤兩。」', '「回去多餵點小米，明年再會。」'], n: ['「上一屆你沒來，黑煞打得直打呵欠。」', '「雞不肯出籠？下回早點哄。」', '「秋天的場子我給你留個籠位。」'] },
  cdsj: { i: 1, w: ['「描金壺在你家，看看就好，別拿來裝酒。」', '「上回那一矢，我回營講了半年。」', '「禮多了一分，我就輸了那一分。」'], l: ['「你手腕硬了。放鬆。」', '「第三矢你猶豫了，我看得見。」', '「好對手。今年再請。」'], n: ['「上一屆的雅集，席上空一位。」', '「你不在，都沒人敢跟我比遠壺。」', '「夏天曬經，你也來曬曬手。」'] },
  cdfc: { i: 0, at: ['qigong', 33, 20], w: ['「上回你押得準，眼力好。」', '「你怎麼看出來的？我看了二十年都看走眼。」', '「押中了請我喝酒，不過分吧。」'], l: ['「押錯了？風的事，誰說得準。」', '「上回你押的那架，弦鬆了半分，可惜。」', '「下回先來看風袋，再去押。」'], n: ['「上一屆你沒押，少了一個喊的。」', '「光看不押？也好，省錢。」', '「夏天來押一注，看我飛。」'] },
  cnft: { i: 3, at: ['zhennan', 70, 48], w: ['「最後三手我沒追上你，難得。」', '「你坐得住，我喜歡。」', '「輸給你那晚，我多點了一爐香。」'], l: ['「前頭贏的不算，最後三手才算。」', '「你押得太早，我都替你捏把汗。」', '「再坐一回，姐姐教你等。」'], n: ['「上一屆的燈真好看，你沒來。」', '「我等到散攤，也沒見你。」', '「開春燈會，留了位子給你。」'] },
  cnsr: { i: 1, at: ['ganyuan', 60, 54], w: ['「在自己的箭場輸給外人，師父罰我拔草。」', '「我每天多射一百支，為了你。」', '「你那一箭，繩子晃的時候放的。我學起來了。」'], l: ['「風起來的時候，你急著放了。」', '「你的箭路正，再遠一點就看得出來。」', '「你跟我只差一口氣。真的，就一口氣。」'], n: ['「上一屆我射完，回頭找了你一圈。」', '「宗裡都問：那個人今年怎麼沒來？」', '「大比那天，別再讓我等。」'] },
  cnqx: { i: 4, at: ['zhaoyao', 48, 46], w: ['「紫金翅輸了，我三天沒睡，在想你那隻。」', '「你那隻蟲賣不賣？不賣也好，不賣也好。」', '「輸得高興！蟲還是要跟好蟲打。」'], l: ['「你那隻牙夠，膽還小。多聽牠叫。」', '「別灰心，蟲跟人一樣，要處。」', '「紫金翅還記得你那隻，今早叫得特別響。」'], n: ['「上一屆我一年就等那一天，你卻沒來。」', '「盆擺好了，對面沒有你的蟲。」', '「秋天桂花開了就來，蟲不等人。」'] }
};
const XY_DRAW = ['「上一屆我們倆誰也沒壓過誰。今年見分曉。」', '「都在同一輪倒下的，算平手，不算完。」', '「上回平手。我記著呢。」'];
const XY_RG = { jw: 'fox', dw: 'yumin', yz: 'baimin', cb_jd: 'kuafu', cb_cu: 'kuafu', cb_cy: 'yumin', cxbh: 'baimin', cxck: 'baimin', cdsj: 'maomin', cdfc: 'qigong', cnft: 'fox', cnsr: 'yanhuo', cnqx: 'fox' };
// 話裡說了從哪裡來的，族照那裡
const XY_RF = { cup_cxbh_f5: 'yumin', cup_cnsr_f5: 'yanhuo', cup_cb_jd_f6: 'baimin' };
// 每一階加多少 { 欄位: [加, 到頂, 取整] }；欄位帶點的是裡面那一層
const XY_UP = {
  jw: {}, dw: {}, cnft: {}, cnsr: {}, cb_cu: { s: [1, 9] }, yz: { spd: [0.5, 11] }, cxbh: { spd: [0.5, 11] }, cxck: { pw: [0.5, 11, Math.round], gt: [0.5, 10, Math.floor] },
  cb_jd: { 'jd.spd': [0.008, 0.2], 'jd.tell': [-1, 3] }, cdsj: { m: [0.03, 0.7] }, cdfc: { sk: [0.3, 11] }, cb_cy: { 'up.spd': [0.4, 11] }, cnqx: { 'cr.ya': [1, 10], 'cr.li': [1, 10], 'cr.dan': [1, 10] }
};

/* ---------- 存檔、階 ---------- */
function xyS() {
  const C = cupS(); if (C.xy) return C.xy;
  const X = C.xy = { res: {}, riv: {}, st: {}, hit: 0, py: flYear(S.t) - 1, top: null, yrs: [], yt: null };
  // 舊存檔：連冠從歷屆紀錄數回來；上一屆奪冠的，宿敵當然記得
  for (const id of CUP_IDS) { const H = C.hist.filter(h => h.id === id); let n = 0; while (n < H.length && H[H.length - 1 - n].place === 1) n++; if (n) { X.st[id] = n; X.riv[id] = { r: 'w', w: n, l: 0, d: 0 }; } }
  return X;
}
const xyWins = (id) => (id === 'cdfc' ? xyS().hit : cupS().won[id] || 0);
const xyTier = (id) => Math.min(XY_N.tier, xyWins(id));
// 進行中的那一屆照開榜時的階；舊存檔正在比的那一屆補上
function xyMark(D, c) { if (c.tk === undefined) { c.tk = xyTier(D.id); c.df = xyS().st[D.id] || 0; } return c; }
const xyTk = (id) => { if (typeof S === 'undefined' || !S || !S.cup) return 0; const c = S.cup.cur && S.cup.cur[id]; return c ? xyMark(CUP[id], c).tk : xyTier(id); };
const xyRiv = (D) => D.foes[XY_RIV[D.id].i];

/* ---------- 登記：候補、跑場的接在 foes 後面（原本的序號不動，舊存檔還對得上），分族，能力值跟著階走 ---------- */
const XY_HATC = ['#8a7a4a', '#5a6a7a', '#a05a3a', '#6a5a7a'];
function xyLook(t, k) { const [head, cloth, skin, hair, body, fem] = t.split(' '); return cupLk(Object.assign({ head, cloth, skin: +skin, hair, body, hat: XY_HATC[k % 4], trim: '#d8c090' }, fem ? { fem: 1 } : {})); }
function xyFoe(D, k, o, more) {
  const f = JSON.parse(JSON.stringify(D.foes[k])); delete f.id; delete f.site;
  Object.assign(f, o, more); if (f.cn) { f.cr.n = f.cn; delete f.cn; }
  D.foes.push(f); cupFoeAdd(D, f, D.foes.length - 1); return f;
}
function xyUp(D, f) {
  if (D.id === 'cb_cy') f.up = { n: f.cr, spd: CR_B[f.ci].spd };
  const U = Object.assign({ s: [1, 10] }, XY_UP[D.id]);
  for (const k in U) {
    const [a, b] = k.split('.'), o = b ? f[a] : f, p = b || a, v0 = o[p], [st, cap, rd] = U[k];
    Object.defineProperty(o, p, { enumerable: true, configurable: true, get() { const t = xyTk(D.id); if (!t) return v0; const v = v0 + (rd ? rd(st * t) : st * t); return st > 0 ? Math.max(v0, Math.min(cap, v)) : Math.min(v0, Math.max(cap, v)); } });
  }
}
XY_TOUR.forEach(([n, lk, race], j) => { const id = 'cup_xy_t' + j; DEF[id] = { id, n, role: '跑大賽的', job: 'drifter', temper: 'frank', lvl: 4, map: 'guandao', look: xyLook(lk, j), pos: [0, 0], sched: [[0, 0, 0, 0]], lines: ['「哪裡有大賽，我就在哪裡。」'] }; AFF_GIFT[id] = GIFT_JOB.drifter; xoSet(id, race); });
const XY_SUBS = {}, XY_GST = {};
for (const id of CUP_IDS) {
  const D = CUP[id], n0 = D.foes.length, own = XY_RG[id];
  XY_SUBS[id] = XY_SUB[id].map(([n, k, lk, say, more], j) => xyFoe(D, k, { n, say, look: xyLook(lk, j) }, more).i);
  XY_GST[id] = XY_TOUR.map(([n, , , at], j) => at[id] && xyFoe(D, at[id][0], { id: 'cup_xy_t' + j, n, say: at[id][1], look: DEF['cup_xy_t' + j].look }, at[id][2]).i).filter(i => i);
  // 分族：五個裡三個當地的、一個外族、一個尋常人；鎮上本來就有的人不改
  const far = XI_IDS.filter(r => r !== 'human' && r !== own);
  D.foes.forEach((f, i) => { const d = DEF[f.id]; if (!d.race && /^(cup_|hwx_fc)/.test(f.id)) { const r = XY_RF[f.id] || (id === 'cdfc' ? own : [own, '', own, own, far[(i + strH(id)) % far.length]][(i < n0 ? i : i - n0) % 5]); if (r) xoSet(f.id, r); } f.look = d.race ? DEF[f.id].look : f.look; });
  D.foes.forEach(f => xyUp(D, f));
  const R = XY_RIV[id], rf = D.foes[R.i]; if (R.at) Object.assign(DEF[rf.id], { map: R.at[0], pos: [R.at[1], R.at[2]], sched: [[0, R.at[1], R.at[2], 0]] });
}

/* ---------- 名單：奪冠幾次就換過幾回（照世界種子，同一個檔怎麼讀都一樣） ---------- */
function xyRoster(D, wins) {
  const id = D.id, keep = new Set([D.host, XY_RIV[id].i, ...XY_GST[id]]);
  let L = D.foes.map(f => f.i).filter(i => !keep.has(i) && !XY_SUBS[id].includes(i)), B = XY_SUBS[id].slice(), nw = [];
  for (let w = 1; w <= wins; w++) {
    const k = D.fmt === 'chip' ? 2 : 2 + Math.floor(wr('xyr:' + id, w, 9) * 2), out = [];
    for (let j = 0; j < k; j++) out.push(...L.splice(Math.floor(wr('xyr:' + id, w, j) * L.length), 1));
    nw = B.splice(0, k); L.push(...nw); B.push(...out);
  }
  return { L, nw };
}
cupNew = function (D, y) {
  const id = D.id, { L, nw } = xyRoster(D, xyWins(id)), must = [XY_RIV[id].i, ...XY_GST[id], ...nw], rest = L.filter(i => !nw.includes(i));
  for (let i = rest.length - 1; i > 0; i--) { const j = Math.floor(wr('cup:' + id, y, i) * (i + 1)); [rest[i], rest[j]] = [rest[j], rest[i]]; }
  const F = must.concat(rest).slice(0, D.size - (D.host >= 0 ? 1 : 0)).concat(D.host >= 0 ? [D.host] : []), c = { y, F, sign: 0, bet: null, off: '', said: 0, nw: nw.map(i => D.foes[i].n) };
  xyMark(D, c); F.sort((a, b) => D.foes[a].s - D.foes[b].s || (a === must[0]) - (b === must[0])); return c;
};
{ const P0 = cupPost; cupPost = function (D, c) { const was = c.said; P0.apply(this, arguments); if (!was && c.nw && c.nw.length && regionOf(mapId()) === regionOf(D.map)) log(`【大賽】今年名單換了人，添了${c.nw.join('、')}${c.tk ? `。去年的人也都練過，強了一截（${c.tk} 階）` : ''}。`, 'sys'); }; }

/* ---------- 籌碼賽的對手：幾階就有最強的幾家會算，最後 1＋階 手開始——領先的少押，落後的押到剛好追過 ---------- */
function xyChip(D, c, i, safe) {
  const ch = c.ch, n = ch.n[i], top = Math.max(...ch.n.filter((_, k) => k !== i));
  if (!c.tk || !n || i < c.E.length - c.tk || CUP_N.hands - ch.h > c.tk + 1) return null;
  return [safe[Math.floor(rnd() * safe.length)], n > top ? 1 : clamp(top - n + 5, 1, n)];
}
{ const B0 = cupChipBet; cupChipBet = function (D, c, i, ids) { return (D.id === 'dw' && xyChip(D, c, i, ['big', 'small'])) || B0.apply(this, arguments); }; }
{ const B0 = cnFtBet; cnFtBet = function (D, c, i) { return xyChip(D, c, i, ['odd', 'even']) || B0.apply(this, arguments); }; }

/* ---------- 一屆比完：名次、宿敵、連冠、衛冕 ---------- */
let XY_BF = 0;   // 補跑沒跑到的屆：不動你的東西
{ const A0 = cupAward; cupAward = function (D, c, champ) {
  const X = xyS(), id = D.id; xyMark(D, c); A0.apply(this, arguments);
  (X.res[c.y] || (X.res[c.y] = {}))[id] = c.E.map((e, k) => (e === 'me' ? ['me', c.place] : [D.foes[e].id, cupPlaceOf(D, c, k)]));
  if (XY_BF) return;
  const R = X.riv[id] || (X.riv[id] = { r: '', w: 0, l: 0, d: 0 }), me = c.E.indexOf('me');
  if (id === 'cdfc') { R.r = !c.bet ? 'n' : c.bet.ret ? 'w' : 'l'; if (c.bet) R[R.r]++; if (R.r === 'w') X.hit++; }
  else if (me < 0 || !c.place) R.r = 'n';
  else { const a = c.place, b = cupPlaceOf(D, c, c.E.indexOf(XY_RIV[id].i)); R.r = a < b ? 'w' : a > b ? 'l' : 'd'; R[R.r]++; }
  const n = X.st[id] = me >= 0 && champ === me ? c.df + 1 : 0;
  if (n > 1) {
    const g = Math.round((D.prize.gold[0] || 0) * XY_N.defend); if (g) P.gold = bxR2(P.gold + g);
    const it = id === 'cb_cu' ? CB_CU_PRIZE[0].map(([k, v]) => { const m = Math.ceil(v * XY_N.defend); addItem(k, m); return `${ITEMS[k].n} ×${m}`; }) : [];
    log(`衛冕成功，連 ${n} 屆${D.n}冠軍！多領兩成${g ? `：${g} 兩` : it.length ? `：${it.join('、')}` : ''}。`, 'good');
  }
  save();
}; }
{ const C0 = cupCancel; cupCancel = function (D, c) { const X = xyS(); (X.res[c.y] || (X.res[c.y] = {}))[D.id] = []; return C0.apply(this, arguments); }; }
const xyStreak = (n) => (n >= 5 ? '五連' : n >= 3 ? '三連' : n === 2 ? '二連' : '');
{ const T0 = cupTitleOf; cupTitleOf = function (D) { const t = T0(D); return t && xyStreak(xyS().st[D.id]) + t; }; }
const XY_CHEER = ['「守住了！」', '「又是你！」', '「這人誰攔得住！」'], XY_WAIT = ['「上屆冠軍來了，讓一讓。」', '「就是那個人，去年拿的頭名。」', '「今年大家都衝著冠軍來。」', '「守得住嗎？我押守得住。」'];
const xyCrowd = (D) => S.ents.filter(e => e.cupC === D.id && /_c\d+$/.test(e.def));
{ const C0 = cupCheer; cupCheer = function (D) {
  const c = cupS().cur[D.id]; if (!c || !c.df || !cupHere(D)) return C0.apply(this, arguments);
  const L = xyCrowd(D); (L.length ? L : S.ents.filter(e => e.cupC === D.id)).slice(0, 3).forEach((e, i) => { UI.emote(e, '！'); say(e, XY_CHEER[i], { ms: 1800 }); });
}; }
// 開場那一行，之後一小時一句
function xyDefend(D, c) {
  if (!c || c.off || c.done || !c.df || !c.sign || !cupHere(D) || !cupLive(D, c)) return;
  if (!c.di) {
    c.di = 1; log(`【${D.n}】上屆冠軍${P.name || '你'}到場，今年來衛冕${c.df > 1 ? `，已經連拿 ${c.df} 屆` : ''}！`, 'good');
    const h = lcHost(D, S.ents.filter(e => e.cupC === D.id)); if (h) say(h, `「上屆冠軍${P.name || ''}到了！誰能從這一位手上把頭名拿走？」`);
  }
  const k = Math.floor(cupMin() / 60), L = xyCrowd(D), e = L[k % (L.length || 1)];
  if (e && c.dh !== k) { c.dh = k; UI.emote(e, '！'); chSay(e, XY_WAIT[k % XY_WAIT.length]); }
}

/* ---------- 宿敵平日在鎮上；撞他提上一屆 ---------- */
function xyRivals() {
  const h = hour();
  for (const id of CUP_IDS) {
    const R = XY_RIV[id]; if (!R.at || R.at[0] !== mapId()) continue;
    const f = xyRiv(CUP[id]), on = h >= 8 && h < 20 && !cupAway(f.id), e = S.ents.find(q => q.def === f.id && !q.cupC);
    if (on && !S.ents.some(q => q.def === f.id)) { const n = mkNpc(DEF[f.id]); if (entAt(n.x, n.y) || !passable(n.x, n.y) || (P.x === n.x && P.y === n.y)) placeNear(n, n.x, n.y); n.xyR = id; S.ents.push(n); }
    else if (!on && e && e.xyR && !(PANEL && PANEL.e === e) && !(HEAD && HEAD.e === e)) S.ents.splice(S.ents.indexOf(e), 1);
  }
}
{ const g0 = gotoMap; gotoMap = function () { S.ents = S.ents.filter(e => !e.xyR); return g0.apply(this, arguments); }; }
function xyRivSay(def) {
  const id = CUP_IDS.find(k => xyRiv(CUP[k]).id === def), r = id && xyS().riv[id];
  return r && r.r ? pick(r.r === 'd' ? XY_DRAW : XY_RIV[id][r.r]) : '';
}
{ const I0 = interactPanel; interactPanel = function (e, line) {
  const busy = xqbTh(e.def); I0.apply(this, arguments);
  // 委託的後續、新手要教的那一段先講（照 quest3.js）
  if (line || busy || !HEAD || HEAD.e !== e || HEAD.kind !== 'ent' || e.k !== 'npc' || e.st === 's' || P.wanted || (typeof TEACH !== 'undefined' && Object.values(TEACH).some(T => T.say === HEAD.line))) return;
  const t = xyRivSay(e.def); if (t) { HEAD.line = t; headRender(); }
}; }

/* ---------- 年度積分榜 ---------- */
cupTrophyDef('xy_year', 'xy_t_year', { n: '年度金杯', o: O.XY_T_YEAR, comfort: 4, t: '年度大賽積分榜前三名的金杯，杯身鑲一顆紅寶' });
const xyPts = (p) => (p > 0 ? XY_N.pts[p] || XY_N.rest : 0);
// 一年的總分，高到低；同分看冠軍多的
function xyTally(y) {
  const T = {}, R = xyS().res[y] || {};
  for (const id in R) for (const [w, p] of R[id]) { const t = T[w] || (T[w] = [w, 0, 0]); t[1] += xyPts(p); t[2] += p === 1; }
  return Object.values(T).filter(t => t[1]).sort((a, b) => b[1] - a[1] || b[2] - a[2] || strH(a[0]) - strH(b[0]));
}
// 沒跑到的屆（睡過去、舊存檔）：照 cup.js 的規矩真的跑一遍；你那一屆的名次從歷屆紀錄拿
function xyFill(y) {
  const X = xyS(), C = cupS(), R = X.res[y] || (X.res[y] = {}), L0 = log, V0 = save, H0 = S.npc && S.npc.heard.slice();
  XY_BF = 1; log = save = () => {};
  try {
    for (const id of CUP_IDS) {
      if (R[id]) continue; const D = CUP[id], was = C.cur[id], c = cupNew(D, y); c.chk = 1; C.cur[id] = c;
      try { cupE(D, c); cupStep(D, c, 1440 * 2); } finally { if (was) C.cur[id] = was; else delete C.cur[id]; }
      const h = C.hist.find(q => q.id === id && q.y === y); if (h) R[id].push(['me', h.place]);
    }
  } finally { XY_BF = 0; log = L0; save = V0; if (H0) S.npc.heard = H0; }
}
const xyName = (w) => (w === 'me' ? P.name || '你' : DEF[w] ? DEF[w].n : '？');
const xyFace = (w) => (w === 'me' ? cupMeFace() : cupFace('xy' + w, DEF[w].look));
function xyPublish(y) {
  const X = xyS(); xyFill(y); const T = xyTally(y), k = T.findIndex(t => t[0] === 'me') + 1, pt = k ? T[k - 1][1] : 0;
  X.py = y; X.top = { y, t: S.t, L: T.slice(0, 10).map(t => [t[0], t[1]]) }; X.yt = null; X.yrs.push([y, k, pt]);
  for (const q in X.res) if (+q <= y) delete X.res[q];
  log(`【年度榜】今年十三場大賽的積分榜貼上告示牌了：頭名${xyName(T[0][0])} ${T[0][1]} 分${k ? `；你第 ${k} 名，${pt} 分` : ''}。`, k && k <= 3 ? 'good' : 'sys');
  if (k && k <= 3) {
    P.gold = bxR2(P.gold + XY_N.gold[k - 1]); X.yt = { n: XY_N.title[k - 1], y };
    log(`年度第 ${k} 名：領 ${XY_N.gold[k - 1]} 兩，這一年各地的人叫你「${X.yt.n}」。`, 'good'); cupGiveTrophy('xy_year'); facBanner(`年度榜・第 ${k} 名・${X.yt.n}`);
  }
  save();
}
cupCallAdd(() => { const t = S && S.cup && xyS().yt; return t ? t.n : ''; });
{ const R0 = chRepHTML; chRepHTML = function () { const t = S && S.cup && xyS().yt; return R0() + (t ? `<span class="rchip"${chTip(`<b>${t.n}</b>\n年度大賽積分榜前三名，到下一張榜貼出來為止。`)}><img src="${bxTokURL(t.n[2])}" alt=""><span>${t.n}</span></span>` : ''); }; }
const xyCells = (L) => cellsHTML(L.map(([w, p], i) => ({ ic: xyFace(w), n: `第 ${i + 1} 名・${esc(xyName(w))}`, tip: `${p} 分`, br: i + 1 })), 0);
{ const B0 = boardPanel; boardPanel = function () {
  B0.apply(this, arguments); const t = xyS().top; if (!PANEL || !t || S.t - t.t > XY_N.pin * 1440) return;
  const r0 = PANEL.render; PANEL.render = function () { const r = r0.call(this); r.body = `<div class="evnote xynote"><img src="${icoURL('xy_t_year')}" alt=""><div><b>告示・年度大賽積分榜</b><br>${xyCells(t.L)}</div></div>` + r.body; return r; };
  renderPanel();
}; }

/* ---------- 每一步 ---------- */
function xyTick() {
  if (!S || !P || S.over) return;
  const X = xyS(), y = flYear(S.t), to = flDoy(S.t) >= XY_N.pubDay ? y : y - 1;
  if (X.py < to) xyPublish(to);
  xyRivals();
  for (const id of CUP_IDS) if (CUP[id].map === mapId()) xyDefend(CUP[id], cupS().cur[id]);
}
{ const T0 = mapTick; mapTick = function () { const r = T0.apply(this, arguments); xyTick(); return r; }; }

/* ---------- 大賽榜上那塊畫：宿敵、對手幾階、衛冕 ---------- */
{ const B0 = cupBoardDraw; cupBoardDraw = function (g, W, H, D) {
  B0.apply(this, arguments); const c = cupS().cur[D.id]; if (!c) return;
  ctext(g, `宿敵 ${xyRiv(D).n}${c.tk ? `・對手強 ${c.tk} 階` : ''}${c.df ? `・你${xyStreak(c.df) || '上屆'}冠軍` : ''}`, 300, 197, { al: 'center', sz: 13, c: c.df ? '#ffd0a0' : '#c8b898' });
}; }

/* ---------- 大賽錄（J 面板，照懸賞錄那一頁） ---------- */
document.head.insertAdjacentHTML('beforeend', '<style>.xynote .cellrow, .xybk .tx .cellrow { margin-top: 6px; } .xybk .tx img.pt { width: 72px; height: 72px; }</style>');
FAC_TABS.splice(FAC_TABS.indexOf('見聞錄'), 0, '大賽錄');
const xyCupIc = (id) => icoURL(HOME_FURN[CUP[id].prize.cup || 'cup_' + id].item);
const xyPl = (p) => (p ? `第 ${p}` : '棄權');
function xyBookHTML(sel) {
  const X = xyS(), H = cupS().hist, W = cupS().won, of = (id) => H.filter(h => h.id === id), best = (id) => Math.min(...of(id).filter(h => h.place).map(h => h.place));
  const n = CUP_IDS.reduce((a, id) => a + (W[id] || 0), 0), y = flYear(S.t), my = xyTally(y).find(t => t[0] === 'me');
  const list = `<h4>年度榜</h4>${cellsHTML([{ ic: icoURL('xy_t_year'), n: '年度積分榜', tip: '歷年名次', act: 'xyb', arg: 'year', sel: sel === 'year' }], 0)}<h4>大賽<span>${CUP_IDS.filter(id => of(id).length).length}/${CUP_IDS.length - 1}</span></h4>`
    + cellsHTML(CUP_IDS.map(id => { const b = best(id), hit = id === 'cdfc' && X.hit; return { ic: xyCupIc(id), n: CUP[id].n, tip: `${cupDate(CUP[id])}・${CUP[id].where}`, act: 'xyb', arg: id, sel: sel === id, br: hit || (Number.isFinite(b) ? b : ''), dim: !of(id).length && !hit }; }), 0);
  let tx;
  if (sel === 'year') {
    tx = `<img class="pt" src="${icoURL('xy_t_year')}" alt=""><h3>年度積分榜</h3><p>第一名 10 分、第二 6、第三 4、第四 3，其餘 1 分；冬末貼在告示牌。</p><dl><dt>今年</dt><dd>${X.py >= y ? '已經公布' : `${my ? my[1] : 0} 分`}</dd><dt>歷年</dt><dd>${X.yrs.map(([q, k, p]) => `第 ${q + 1} 年 ${k ? `第 ${k} 名（${p} 分）` : '沒上榜'}`).join('、') || '還沒公布過'}</dd></dl>${X.top ? xyCells(X.top.L) : ''}`;
  } else {
    const D = CUP[sel], f = xyRiv(D), r = X.riv[sel] || { w: 0, l: 0, d: 0 }, L = of(sel), b = best(sel), fc = sel === 'cdfc';
    tx = `<img class="pt" src="${cupFace(sel + f.i, f.look)}" alt=""><h3>${esc(D.n)}</h3><p>宿敵：${esc(f.n)}。${esc(f.say)}</p><dl>`
      + (fc ? `<dt>押冠軍</dt><dd>中 ${r.w} 次、沒中 ${r.l} 次</dd>` : `<dt>參加</dt><dd>${L.length} 屆</dd><dt>最好</dt><dd>${Number.isFinite(b) ? `第 ${b} 名` : '還沒有名次'}</dd><dt>冠軍</dt><dd>${W[sel] || 0} 次${X.st[sel] > 1 ? `，正連冠 ${X.st[sel]} 屆` : ''}</dd><dt>對宿敵</dt><dd>${r.w} 勝 ${r.l} 敗${r.d ? ` ${r.d} 平` : ''}</dd>`)
      + `<dt>對手</dt><dd>${xyTk(sel) ? `強 ${xyTk(sel)} 階` : '原本的本事'}</dd>${L.length ? `<dt>近幾屆</dt><dd>${L.slice(-6).map(h => xyPl(h.place)).join('、')}</dd>` : ''}</dl>`;
  }
  return `<div class="jwhd"><b>奪冠 ${n} 次</b><span>參加 ${H.length} 屆</span></div><div class="jwcx xlbk xybk"><div class="cl">${list}</div><div class="tx">${tx}</div></div>`;
}
{ const FP0 = facPanel; facPanel = function (tab, at) {
  FP0(tab === 'cup' ? null : tab, at); if (!PANEL || !PANEL.fac) return;
  const r0 = PANEL.render, me = FAC_TABS.indexOf('大賽錄'), h = cupS().hist.slice(-1)[0]; if (tab === 'cup') PANEL.pg = me;
  PANEL.xySel = h ? h.id : 'year';
  PANEL.render = function () { return this.pg !== me ? r0.call(this) : { title: '勢力', cls: 'wide fac', body: facTabsHTML(this.pg) + xyBookHTML(this.xySel) }; };
  PANEL.on.xyb = function (k) { this.xySel = k; };
  renderPanel();
}; }
// 說明頁「大賽」多三行
{ const HP0 = helpPages; helpPages = function () { const p = HP0(), i = p.findIndex(q => q[0] === '大賽');
  if (i >= 0) p[i][1] += kv([['對手與宿敵', `你奪冠一次，下一屆的對手強一階（最多 ${XY_N.tier} 階）、換兩三個新人；輸了不會降。每場有一個宿敵，平日在鎮上碰得到`],
    ['衛冕', '上屆冠軍再下場守住了，獎金多兩成；連冠的稱號前面加二連、三連、五連'], ['年度積分榜', `十三場照名次給分（10、6、4、3，其餘 1），冬末貼在告示牌；前三名 ${XY_N.gold.join('／')} 兩、一座金杯、叫一年的稱號。生涯成績在 J 的「大賽錄」`]]);
  return p; }; }
