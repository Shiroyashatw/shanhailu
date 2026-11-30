/* 《山海錄》世界資料（手寫）：65 個勢力，以及世界地圖三層（大陸 Z0／區域 Z1／地方 Z2）的查詢工具。
 * 勢力內容照《世界藍圖 v0.3》第 3、4、5、7、8 節與附錄 A.1 濃縮，不另發明設定。
 * 藍圖裡的人名都是「設計代號」，遊戲內不出現（藍圖檔頭、11.7.2），所以這裡不放代表人物。
 * 既有 5 個勢力（dawn／star／crow／warlord／cult）沿用 js/data.js FACTIONS 的 id；聲望、門檻好處與所有行為都還在 FACTIONS，
 * 這張表只是給「勢力總覽」與地圖資訊卡看的資料，game: true 表示「遊戲裡有聲望」。
 * 地圖點位與分頁來自產生檔 js/world_data.js（window.SHL_WORLD_DATA）。 */
'use strict';

(function () {
  // rel：[對方 id, 關係字, 類別]；類別 + 同盟友好、- 敵對提防、~ 暗中往來、= 合作或競爭、> 附庸（小→大）
  // scope：領土型／據點型／網絡型／無地域（藍圖第 3 節三層定義、第 6 節）
  const F = [
    // ===== 大勢力（9） =====
    { id: 'sixiang', name: '四象軍', tier: '大', stance: '中立', scope: '領土型', seat: '四山各一軍、各一座鎮城（鎮西城、鎮南城、鎮北城、鎮東城）；灰窯原官道帶屬白虎軍', trade: '收稅、養兵、屯田、守關', desc: '四座軍、四種脾氣，名義上同盟，實際各據一山。', player: '領軍帖過關、接軍中差事、投軍；犯法時被該軍通緝。',
      rel: [['dawn', '互相提防（稅對護民）', '-'], ['star', '暗中勾結（貨過關不查）', '~'], ['heishui', '暗收保護費', '~'], ['tiangong', '買砲台與弩', '='], ['wanshen', '青龍軍友好', '+']] },
    { id: 'dawn', game: true, name: '破曉軍團', tier: '大', stance: '正派', scope: '網絡型', seat: '灰窯原破曉營；崑崙丘最前線；各山據點，渡陰關有募兵處', trade: '護民、清窟、接賞金；軍牌換糧', desc: '亡國殘兵、傭兵、冒險者拼成的護民軍，旗是三面舊旗縫成。', player: '校場操練、募兵處接賞金、軍牌換糧、依聲望得好處；惡名者不收。',
      rel: [['warlord', '互相提防（稅對護民）', '-'], ['zhuque', '友好', '+'], ['qinglong', '友好', '+'], ['crow', '鬆散同盟', '+'], ['xuanhu', '同盟', '+'], ['yizhuang', '同盟', '+'], ['sheri', '友好', '+'], ['tiangong', '買弩', '='], ['cult', '敵對', '-'], ['jiuyou', '敵對', '-'], ['yinwu', '敵對', '-'], ['heishui', '睜一隻眼閉一隻眼，不收贓', '=']] },
    { id: 'star', game: true, name: '天星商會', tier: '大', stance: '中立', scope: '無地域', seat: '灰窯鎮天星分號、渡陰關天星關市、官道驛站行商；各城分號', trade: '壟斷流通、放貸、貨運；承包鏢局押貨', desc: '天裂前就壟斷經濟，一張貨單走遍天下，沒寫經過哪一道關。', player: '買賣、貨單委託、依聲望得好處；只收洗過的貨。',
      rel: [['warlord', '暗中勾結', '~'], ['heishui', '競爭又借道', '='], ['tiangong', '合作供料', '='], ['crow', '被追查神秘管道', '-'], ['chenghuang', '承包貨運', '+']] },
    { id: 'crow', game: true, name: '鴉衛', tier: '大', stance: '偏正', scope: '無地域', seat: '灰窯原鴉巢（野徑藥林，隱）；各地暗樁', trade: '買賣情報、查異象、辨別傳聞', desc: '賣情報、查異象的暗樁網，自稱三青鳥使者之後。', player: '鴉巢回報見聞換錢與聲望、辨別傳聞、學〈鴉影〉。',
      rel: [['dawn', '鬆散同盟', '+'], ['star', '追查神秘管道', '='], ['cult', '監視', '-'], ['jiuyou', '監視', '-'], ['baina', '買消息', '='], ['shuoshu', '往來', '=']] },
    { id: 'cult', game: true, name: '拜裂教', tier: '大', stance: '邪', scope: '網絡型', seat: '灰窯原沉淵祭窟（腐沼塚地）；崑崙丘與各裂口是聖地', trade: '供奉、血祭、賣「裂口賜福」；買祭品', desc: '不拜十二神，拜裂口；沉淵祭窟的火盆一直有炭。', player: '可對抗祭窟（地城），也可加入；沼民夾在中間。',
      rel: [['jiuyou', '合作（祭品與殺手）', '='], ['heishui', '暗中往來（供祭品）', '~'], ['dawn', '敵對', '-'], ['crow', '被監視', '-'], ['sisi', '敵對', '-'], ['wanshen', '死敵', '-'], ['yanzhu', '敵對', '-']] },
    { id: 'heishui', name: '黑水盟', tier: '大', stance: '偏邪', scope: '網絡型', seat: '總壇在海內黑水渡；各地鬼市（灰窯原：渡陰關鬼市）', trade: '銷贓、黑市、地下錢莊、走私道；不碰人口、不碰邪物', desc: '守規矩的黑市：一單一認，錢貨兩清。', player: '銷贓、買違禁品、接黑單；壞規矩會被追殺；也可加入。',
      rel: [['warlord', '暗中勾結（保護費）', '~'], ['star', '競爭又借道', '='], ['cult', '供祭品', '~'], ['jiuyou', '看不起也提防', '-'], ['dawn', '敵對', '-'], ['huangu', '收機骨銷貨', '=']] },
    { id: 'tiangong', name: '天工盟', tier: '大', stance: '中立', scope: '網絡型', seat: '不佔領土；射日宗在南山甘淵、千機總閣在海外奇肱國、換骨樓在海外三身國；灰窯原有射圃、赤石廢礦分閣、換骨暗診', trade: '賣軍械與機關、承包城防、修遺跡機關', desc: '射日宗、千機閣、換骨樓三個機關門派的聯盟：弓、機、身各出一技。', player: '買弩、機關、修遺跡機關；可在盟內站隊。',
      rel: [['sixiang', '賣砲台與弩', '='], ['dawn', '賣弩', '='], ['star', '合作供料', '='], ['faqiu', '賣工具', '=']] },
    { id: 'wanshen', name: '萬神教', tier: '大', stance: '正派', scope: '網絡型', seat: '總壇萬神堂在東山扶桑坡；各地神龕與施粥棚（灰窯原：灰窯救苦棚）；救苦隊四處巡迴', trade: '施粥、義診、收留孤兒與難民、宣講；靠信眾願金', desc: '天裂後的新教，信奉各路神明，講「立格」：人扶人，就替神明立一分格。', player: '領救助、幫施粥或護送救苦隊、捐願金、到神龕祈願（結果不保證）。',
      rel: [['sisi', '競合', '='], ['qinglong', '友好', '+'], ['dawn', '友好', '+'], ['xuanhu', '友好', '+'], ['yizhuang', '友好', '+'], ['cult', '死敵', '-'], ['jiuyou', '死敵', '-'], ['star', '偶爾捐糧', '=']] },
    { id: 'jiuyou', name: '九幽殿', tier: '大', stance: '邪', scope: '據點型＋網絡', seat: '總壇焚獄在南山火山腹地；灰窯原渡陰關後巷有牙行、寄魂鋪', trade: '人口買賣、邪物、融合手術、殺手與刑求外包', desc: '從南山火山底下冒出的邪門，沒有規矩，只有「契」，代價由對方付。', player: '對抗、偵察、救人；也可加入，往來即重惡。',
      rel: [['cult', '合作', '='], ['huangu', '私下交易邪材', '~'], ['heishui', '互相看不起又提防', '-'], ['zhuque', '死敵（焚獄在其境）', '-'], ['yanzhu', '死敵', '-'], ['dawn', '敵對', '-'], ['wanshen', '死敵', '-'], ['xuanhu', '敵對', '-'], ['yizhuang', '敵對', '-']] },

    // ===== 中勢力（21） =====
    { id: 'warlord', game: true, name: '白虎軍', alias: '鎮西將軍府', tier: '中', stance: '偏邪', scope: '領土型', parent: 'sixiang', seat: '西山；治所鎮西城；灰窯原的灰窯鎮、官道驛站、渡陰關與官道（官道帶）', trade: '過路稅（十抽其二）、關稅、屯田、緝私、抓丁', desc: '重甲、重稅、抓丁；當年開倉放糧，如今把糧倉改成稅卡。鎮西將軍府是它的官署名。', player: '過關繳稅、賄賂守關、領軍中差事、投軍；被通緝時走王法。',
      rel: [['dawn', '互相提防', '-'], ['star', '暗中勾結', '~'], ['heishui', '暗收保護費', '~'], ['yahang', '暗通（兵源）', '~'], ['zhuque', '爭山口關稅', '-'], ['xuanwu', '爭山口關稅', '-'], ['qinglong', '因抓丁互看不順眼', '-'], ['wuqi', '敵對（收逃兵）', '-'], ['honglu', '買軍械', '='], ['tiangong', '買砲台', '=']] },
    { id: 'zhuque', name: '朱雀軍', tier: '中', stance: '偏正', scope: '領土型', parent: 'sixiang', seat: '南山；治所鎮南城；火山口外圍關卡；與炎祝部分治', trade: '守火山口與焚獄出口、輕稅收赤銅、護商、屯田', desc: '講規矩，立過「不抓丁」的軍令，守著火山口，缺糧缺錢。', player: '護送商隊、討伐九幽殿手下、補給差事、投軍。',
      rel: [['yanzhu', '分治，為礦互讓又互防', '='], ['sheri', '交好', '+'], ['jiuyou', '死敵', '-'], ['dawn', '友好', '+'], ['warlord', '爭山口', '-']] },
    { id: 'xuanwu', name: '玄武軍', tier: '中', stance: '中立', scope: '領土型', parent: 'sixiang', seat: '北山；治所鎮北城；冰牆沿線；與北海冰部分治', trade: '築冰牆、守冰線、收漁稅', desc: '只守不攻，守著冰牆，誰的事都不管。', player: '守城差事、租糧、通關；對善惡不敏感。',
      rel: [['beihai', '爭漁場，長期僵持', '-'], ['star', '買糧', '='], ['warlord', '爭山口', '-']] },
    { id: 'qinglong', name: '青龍軍', tier: '中', stance: '正派', scope: '領土型', parent: 'sixiang', seat: '東山；治所鎮東城；廢廟群外圍', trade: '護廟、護祭祀、修路、屯田；軍費靠募', desc: '軍紀嚴到被叫「和尚軍」，把每座廢寺當城守。', player: '護廟差事、護送救苦隊、投軍；惡名者不收。',
      rel: [['sisi', '友好（護廟）', '+'], ['wanshen', '友好（軍費靠募）', '+'], ['dawn', '友好', '+'], ['cult', '敵對', '-'], ['warlord', '因抓丁互看不順眼', '-']] },
    { id: 'yanzhu', name: '炎祝部', tier: '中', stance: '中立', scope: '領土型', seat: '南山火山與赤銅礦；火山祝壇；與朱雀軍分治', trade: '守火山、煉赤銅、冶火器', desc: '自稱祝融後裔的山域遺族，守火與赤銅。', player: '買火器、守火山口委託；可在炎祝部與射日宗之間站隊。',
      rel: [['sheri', '舊怨（十日之事）', '-'], ['jiuyou', '死敵', '-'], ['zhuque', '分治', '='], ['cult', '敵對', '-']] },
    { id: 'beihai', name: '北海冰部', tier: '中', stance: '中立', scope: '領土型', seat: '北山冰窟與漁場；與玄武軍分治', trade: '捕凍魚、採冰、守冰窟', desc: '自稱禺彊後裔的山域遺族，在冰窟裡用「冰語」傳話。', player: '買凍魚、冰窟探險委託。',
      rel: [['xuanwu', '爭漁場', '-'], ['star', '賣凍魚', '=']] },
    { id: 'sisi', name: '十二祀社', tier: '中', stance: '偏正', scope: '網絡型', seat: '總壇在東山廢廟群；各山有祠（灰窯原：窯神廟、岔口小祠）', trade: '主持祭祀、修廟、記功過簿、賣祭品', desc: '守舊的祭祀傳統，天天供奉，即使點不著；按季舉行十二神祭。', player: '祭祀處對簿、銷過、買祭品、修廟差事；祭祀仍點不著。',
      rel: [['wanshen', '競合', '='], ['qinglong', '友好', '+'], ['cult', '死敵', '-'], ['sixiang', '偶爾來要廟地', '-']] },
    { id: 'chenghuang', name: '乘黃鏢局', tier: '中', stance: '偏正', scope: '無地域', seat: '官道與各山驛路；灰窯原驛站有站', trade: '押送貨物、護送行人', desc: '插了乘黃旗就不劫，是江湖規矩。', player: '雇鏢、當趟子手。',
      rel: [['star', '承包貨運', '+'], ['duanlu', '結過樑子', '-'], ['qiongqi', '結過樑子', '-'], ['dawn', '友好', '+']] },
    { id: 'baina', name: '百衲會', tier: '中', stance: '中立', scope: '無地域', seat: '各城街頭', trade: '討飯、跑腿、賣消息', desc: '乞兒的行會，一個晚上能把消息傳遍全城。', player: '買便宜消息；施捨結善緣。',
      rel: [['crow', '賣消息', '='], ['heishui', '賣消息', '='], ['jiusi', '常客', '+']] },
    { id: 'wuqi', name: '無旗營', tier: '中', stance: '中立', scope: '無地域', seat: '流動，據點在野徑', trade: '傭兵、接賞金榜、收留逃兵', desc: '收留逃兵的傭兵營，不掛任何一面旗。', player: '接榜、僱傭、被通緝時求庇護（有條件）。',
      rel: [['warlord', '敵對（收逃兵）', '-'], ['dawn', '井水不犯河水', '='], ['duanlu', '劫過道', '-']] },
    { id: 'xuanhu', name: '懸壺社', tier: '中', stance: '正派', scope: '網絡型', seat: '西山為主；灰窯鎮藥鋪、渡陰關藥攤、破曉營傷兵帳', trade: '採藥、煉藥、行醫、解毒', desc: '醫者的行會，解沼毒、止血草、藥方。', player: '買藥、診療、採藥差事。',
      rel: [['dawn', '同盟', '+'], ['gumu', '對立', '-'], ['star', '供藥', '='], ['wanshen', '義診合作', '+'], ['huangu', '反對', '-']] },
    { id: 'honglu', name: '洪爐會', tier: '中', stance: '中立', scope: '網絡型', seat: '西山為主；灰窯鎮鐵鋪、渡陰關軍械坊', trade: '打鐵、鍛造、修裝', desc: '鐵匠的行會，只認火候不認人。', player: '打造、修裝。',
      rel: [['warlord', '軍械坊為其官營', '='], ['yaobang', '買礦', '='], ['qianji', '搶玄石', '-']] },
    { id: 'yizhuang', name: '義莊', tier: '中', stance: '正派', scope: '網絡型', seat: '各山各城邊；灰窯原窯外墳場一帶', trade: '收屍、殮葬、送屍還鄉、防屍變', desc: '殮葬師的行會，不信鬼，只信規矩。', player: '送屍還鄉、收屍、驗屍。',
      rel: [['dawn', '同盟', '+'], ['shikui', '死敵', '-'], ['faqiu', '死敵', '-'], ['wanshen', '友好', '+'], ['huangu', '反對', '-']] },
    { id: 'sheri', name: '射日宗', tier: '中', stance: '正派', scope: '據點型', parent: 'tiangong', seat: '南山甘淵崖「射日崖」；灰窯原有射圃', trade: '授箭、收徒、獵大獸、護邊、造弓', desc: '自稱后羿之後的弓手門派，守「一箭一獸」的規矩。', player: '拜師學箭、試射、獵怪委託。',
      rel: [['yanzhu', '舊怨', '-'], ['zhuque', '友好', '+'], ['dawn', '友好', '+'], ['huangu', '看不起（盟主壓著）', '-'], ['qianji', '合作造弓弩', '=']] },
    { id: 'qianji', name: '千機閣', tier: '中', stance: '中立', scope: '據點型', parent: 'tiangong', seat: '總閣在海外奇肱國；灰窯原赤石廢礦旁分閣', trade: '賣弩與機關、承包城防、修遺跡機關、造飛車', desc: '機關師的門派，誰付錢替誰做。', player: '買弩與機關、修機關、零件委託。',
      rel: [['sixiang', '賣軍械', '='], ['dawn', '賣弩', '='], ['faqiu', '賣工具', '='], ['yaobang', '爭玄石', '-'], ['star', '合作', '=']] },
    { id: 'huangu', name: '換骨樓', tier: '中', stance: '邪', scope: '據點型', parent: 'tiangong', seat: '總壇在海外三身國「換骨工坊」；灰窯原渡陰關後巷有換骨暗診', trade: '替人換骨裝機關（機骨）、接私活', desc: '把機關裝進活人的門派，是天工盟裡最大的雷。', player: '偵察、阻止；也可加入，重代價、惡名。',
      rel: [['sheri', '被看不起', '-'], ['jiuyou', '私下交易邪材', '~'], ['heishui', '銷機骨', '='], ['yizhuang', '被反對', '-'], ['xuanhu', '被反對', '-'], ['wanshen', '被反對', '-']] },
    { id: 'shikui', name: '屍傀門', tier: '中', stance: '邪', scope: '據點型', seat: '西山中段「殃宅」；灰窯原無名古塚一帶', trade: '盜屍煉傀、賣屍傀當打手、趕屍運貨', desc: '死靈師的門派，把死人煉成聽話的怪。', player: '對抗屍傀、阻止盜屍、護送義莊；也可加入。',
      rel: [['yizhuang', '死敵', '-'], ['faqiu', '買屍', '='], ['cult', '合作', '='], ['dawn', '敵對', '-']] },
    { id: 'gumu', name: '蠱母堂', tier: '中', stance: '邪', scope: '據點型', seat: '西山中段毒沼「蠱巢」；灰窯原腐骨沼深處', trade: '養蠱、賣毒、替人種蠱', desc: '養蠱的門派，人與蟲共生，漸漸變成半個蟲。', player: '幫沼民解蠱、討伐蠱巢；也可加入。',
      rel: [['zhaomin', '欺壓', '-'], ['xuanhu', '對立', '-'], ['cult', '合作', '=']] },
    { id: 'heshou', name: '合獸門', tier: '中', stance: '邪', scope: '據點型', seat: '西山深處「百獸窟」；灰窯原獸徑邊緣有馴獸棚', trade: '馴養、買賣與融合異獸、當打手', desc: '馴獸師的門派，把獸魂縫進人或獸身。', player: '獵殺融合獸、救被縫的人；也可加入。',
      rel: [['shanlie', '死敵', '-'], ['qiongqi', '為盟', '+'], ['dawn', '敵對（清窟）', '-']] },
    { id: 'yinwu', name: '飲霧宗', tier: '中', stance: '邪', scope: '據點型', seat: '崑崙丘紅霧最濃處「霧宮」；酉神裂口邊緣有霧客出沒', trade: '吸紅霧修煉、賣霧丹、採血', desc: '在紅霧裡修煉的門派，能化霧遁走。', player: '對抗；也可加入。',
      rel: [['cult', '又競爭又同流', '='], ['dawn', '最前線的對手', '-'], ['crow', '被追查', '-']] },
    { id: 'qiongqi', name: '窮奇寨', tier: '中', stance: '偏邪', scope: '據點型', seat: '西山中段瘴澤北「窮奇洞」；灰窯原的斷路幫是其下線', trade: '劫道、收買路錢、綁票', desc: '山賊寨，與一頭像窮奇的怪物結盟。', player: '剿寨、繳買路錢；也可加入。',
      rel: [['heshou', '為盟', '+'], ['chenghuang', '結樑子', '-'], ['heishui', '銷贓', '='], ['warlord', '買路錢分成的默契', '~']] },

    // ===== 小勢力：灰窯原・官道帶（16） =====
    { id: 'zhenya', name: '灰窯鎮衙', tier: '小', stance: '中立', scope: '領土型', parent: 'warlord', seat: '灰窯鎮衙', trade: '地方行政、委託板', desc: '白虎軍在灰窯鎮的地方行政，凡事先問上頭。', player: '接委託、聽鎮上事。', rel: [['warlord', '屬於', '>']] },
    { id: 'shouguan', name: '渡陰守關營', tier: '小', stance: '偏邪', scope: '領土型', parent: 'warlord', seat: '渡陰關關樓', trade: '盤查、關稅', desc: '白虎軍的關卡，守關的認錢不認人。', player: '過關繳稅、賄賂、揭發走私。', rel: [['warlord', '屬於', '>'], ['heishui', '與鬼市互相默許', '~'], ['siyan', '貓捉老鼠', '-']] },
    { id: 'yizu', name: '官道驛卒', tier: '小', stance: '中立', scope: '領土型', parent: 'warlord', seat: '官道驛站', trade: '傳公文、管驛馬', desc: '白虎軍管的驛站，茶攤上什麼人都見過。', player: '喝茶打聽、托送信。', rel: [['warlord', '屬於', '>'], ['star', '與天星行商同站', '=']] },
    { id: 'jiusi', name: '酒肆行', tier: '小', stance: '中立', scope: '領土型', seat: '老窯客棧、關下酒肆', trade: '住店、酒食、傳聞', desc: '客棧與酒肆，酒後的消息最多。', player: '住店、打聽傳聞。', rel: [['baina', '消息賣百衲會', '=']] },
    { id: 'shuoshu', name: '說書行', tier: '小', stance: '偏正', scope: '領土型', seat: '灰窯鎮街頭', trade: '說書、傳天下大勢', desc: '說書人嘴比腿快，講的是天下大勢。', player: '聽書得見聞。', rel: [['crow', '往來', '=']] },
    { id: 'pijiang', name: '皮匠行', tier: '小', stance: '中立', scope: '領土型', seat: '灰窯鎮', trade: '硝皮、做皮具', desc: '硝皮的匠人，認皮不認人。', player: '賣皮、訂皮甲。', rel: [['shanlie', '收皮', '=']] },
    { id: 'yishu', name: '遺屬會', tier: '小', stance: '正派', scope: '領土型', parent: 'dawn', seat: '關內難民棚', trade: '找遠征軍親人與軍牌', desc: '遠征軍遺屬互助，守著一本軍牌名冊。', player: '送還軍牌（善行）。', rel: [['dawn', '屬於', '>']] },
    { id: 'yaoshen', name: '窯神廟祝', tier: '小', stance: '偏正', scope: '領土型', parent: 'sisi', seat: '灰窯鎮窯神廟', trade: '守廟、祭祀', desc: '守窯神廟的人，不說話，主持窯神祭。', player: '祭祀、對簿。', rel: [['sisi', '屬於', '>'], ['jiuku', '和睦', '+']] },
    { id: 'yahang', name: '牙行', tier: '小', stance: '邪', scope: '領土型', parent: 'jiuyou', seat: '渡陰關後巷', trade: '買賣難民', desc: '賬本上寫的全是人名。', player: '揭發、阻止、救人；也可加入（重惡）。', rel: [['jiuyou', '屬於', '>'], ['warlord', '暗通（兵源）', '~'], ['cult', '暗通（祭品）', '~'], ['jiuwei', '供貨', '~']] },
    { id: 'touzi', name: '鬼市骰坊', tier: '小', stance: '偏邪', scope: '領土型', parent: 'heishui', seat: '渡陰關後巷', trade: '賭坊、高利貸', desc: '灌鉛骰與驢打滾的地方。', player: '賭錢、借錢（還不起有代價）。', rel: [['heishui', '屬於', '>']] },
    { id: 'jiuku', name: '灰窯救苦棚', tier: '小', stance: '正派', scope: '領土型', parent: 'wanshen', seat: '窯神廟旁空屋', trade: '施粥、義診、收留孤兒', desc: '萬神教在灰窯鎮的施粥棚。', player: '領粥、幫忙（善行）。', rel: [['wanshen', '屬於', '>'], ['warlord', '被嫌礙事', '-'], ['yaoshen', '並肩', '+']] },
    { id: 'shepu', name: '射圃', tier: '小', stance: '正派', scope: '領土型', parent: 'sheri', seat: '破曉營旁空地', trade: '教箭、收徒、獵獸', desc: '射日宗在灰窯原的箭場。', player: '學射、獵怪委託。', rel: [['sheri', '屬於', '>'], ['dawn', '交情', '+'], ['anzhen', '天工盟內正邪同鎮', '-']] },
    { id: 'anzhen', name: '換骨暗診', tier: '小', stance: '邪', scope: '領土型', parent: 'huangu', seat: '渡陰關後巷地下室', trade: '換骨裝機關', desc: '換骨樓在渡陰關的地下診所。', player: '偵察、阻止；換骨樓的入口。', rel: [['huangu', '屬於', '>'], ['jihun', '鄰居', '=']] },
    { id: 'jihun', name: '寄魂鋪', tier: '小', stance: '邪', scope: '領土型', parent: 'jiuyou', seat: '渡陰關後巷', trade: '賣魔血、寄魂瓶、結怪契', desc: '九幽殿在渡陰關賣邪物的鋪子。', player: '偵察、查封；九幽殿的入口。', rel: [['jiuyou', '屬於', '>'], ['yahang', '同夥', '+']] },
    { id: 'jiuwei', name: '九尾樓', tier: '小', stance: '偏邪', scope: '領土型', seat: '渡陰關後巷（青樓）', trade: '交際場、消息市', desc: '渡陰關後巷的交際場；與南山青丘狐市同脈但分地，不是同一家。', player: '打聽、交際、委託、救助。', rel: [['lanling', '被撐腰', '+'], ['qingqiu', '同脈分地', '='], ['warlord', '繳保護、被揭發則切割', '~']] },
    { id: 'lanling', name: '蘭陵邸', tier: '小', stance: '偏邪', scope: '領土型', seat: '渡陰關', trade: '給眼開眼閉與稅卡方便', desc: '權貴官家門第，替九尾樓撐腰；暗通白虎軍，但不是白虎軍。', player: '辦宴拉攏、求關照、揭發。', rel: [['jiuwei', '撐腰', '+'], ['warlord', '暗通', '~']] },
    // ===== 小勢力：野徑藥林（4） =====
    { id: 'yaonong', name: '青霧藥農', tier: '小', stance: '偏正', scope: '領土型', parent: 'xuanhu', seat: '青霧藥林', trade: '採藥、種藥', desc: '披著蓑衣在霧裡識草的藥農。', player: '買藥材、護送藥農。', rel: [['xuanhu', '屬於', '>'], ['duanlu', '被勒索', '-']] },
    { id: 'duanlu', name: '斷路幫', tier: '小', stance: '偏邪', scope: '領土型', parent: 'qiongqi', seat: '野徑岔口', trade: '劫道、收買路錢', desc: '在岔口設路障的劫匪，出手快、嘴上客氣。', player: '繳錢、剿匪；窮奇寨的入口。', rel: [['qiongqi', '下線', '>'], ['heishui', '銷贓', '='], ['yaonong', '勒索', '-']] },
    { id: 'siyan', name: '私鹽幫', tier: '小', stance: '偏邪', scope: '領土型', parent: 'heishui', seat: '野徑、官道旁', trade: '販私鹽', desc: '趕著鹽驢隊走野徑的私販。', player: '買私鹽、護鹽、緝私；黑水盟的入口。', rel: [['heishui', '屬於', '>'], ['shouguan', '貓捉老鼠', '-'], ['warlord', '被緝私', '-']] },
    { id: 'xiaoci', name: '岔口小祠', tier: '小', stance: '偏正', scope: '領土型', parent: 'sisi', seat: '野徑岔口', trade: '小廟祭祀', desc: '守在岔口的山神小廟。', player: '祭祀。', rel: [['sisi', '屬於', '>']] },
    // ===== 小勢力：窯礦坡（1）、腐沼塚地（5）、獸徑裂口（2） =====
    { id: 'yaobang', name: '窯幫', tier: '小', stance: '中立', scope: '領土型', parent: 'warlord', seat: '窯礦坡', trade: '採礦、燒窯、私礦', desc: '窯下討生活的礦工，土法探礦，什麼坑都熟。', player: '接礦坑委託、買礦料。', rel: [['warlord', '繳窯稅', '>'], ['heishui', '暗通（私礦）', '~'], ['qianji', '搶玄石', '-'], ['honglu', '供礦', '=']] },
    { id: 'wuzhu', name: '沉淵巫祝', tier: '小', stance: '邪', scope: '領土型', parent: 'cult', seat: '沉淵祭窟', trade: '巫術、血祭', desc: '給祭窟火盆添炭的巫祝。', player: '對抗祭窟（地城）；拜裂教的入口。', rel: [['cult', '屬於', '>'], ['jiuyou', '與接引人往來', '~']] },
    { id: 'faqiu', name: '發丘門', tier: '小', stance: '偏邪', scope: '領土型', seat: '無名古塚、腐骨沼', trade: '盜墓、拆機關', desc: '貼著地聽聲音的盜墓人。', player: '買古物、僱其拆機關、阻止盜墓。', rel: [['heishui', '銷贓', '='], ['qianji', '買工具', '='], ['shikui', '賣屍', '='], ['yizhuang', '敵對', '-']] },
    { id: 'zhaomin', name: '沼民', tier: '小', stance: '中立', scope: '領土型', seat: '腐骨沼', trade: '向導、撐船、捕沼蛭、採毒藤', desc: '沼裡的路全在腦子裡的人。', player: '雇向導、幫解蠱。', rel: [['cult', '夾在中間', '='], ['gumu', '被欺壓', '-']] },
    { id: 'shishi', name: '殃宅拾屍人', tier: '小', stance: '邪', scope: '領土型', parent: 'shikui', seat: '無名古塚', trade: '替屍傀門拾屍', desc: '夜裡出沒、替屍傀門拾屍的人。', player: '阻止、偵察；屍傀門的入口。', rel: [['shikui', '屬於', '>'], ['yizhuang', '對頭', '-']] },
    { id: 'gupo', name: '沼蠱婆', tier: '小', stance: '邪', scope: '領土型', parent: 'gumu', seat: '腐骨沼深處', trade: '養蠱、賣毒', desc: '腐骨沼深處養蠱的人，不說話，只笑。', player: '對抗；蠱母堂的入口。', rel: [['gumu', '屬於', '>']] },
    { id: 'shanlie', name: '山獵盟', tier: '小', stance: '偏正', scope: '領土型', seat: '枯骨獸徑', trade: '獵異獸、賣皮丹', desc: '獵異獸的獵戶，背上全是爪痕。', player: '接獵獸委託、賣皮丹。', rel: [['dawn', '供皮肉軍需', '='], ['pijiang', '供皮', '='], ['heshou', '死敵', '-']] },
    { id: 'xunshou', name: '馴獸棚', tier: '小', stance: '邪', scope: '領土型', parent: 'heshou', seat: '獸徑邊緣', trade: '馴獸、縫獸魂', desc: '與獸一起吃一起睡的獸倌。', player: '阻止、救被縫的人；合獸門的入口。', rel: [['heshou', '屬於', '>']] },
    // ===== 小勢力：其他區（7，暫定） =====
    { id: 'qingqiu', name: '青丘狐市', tier: '小', stance: '中立', scope: '領土型', seat: '南山青丘', trade: '買賣奇物', desc: '化形的狐商做買賣的市集。', player: '買奇物。', rel: [['jiuwei', '同脈分地，不是同一家', '=']] },
    { id: 'chitong', name: '赤銅坊', tier: '小', stance: '中立', scope: '領土型', parent: 'yanzhu', seat: '南山', trade: '冶煉赤銅', desc: '炎祝部的赤銅冶坊。', player: '買赤銅。', rel: [['yanzhu', '屬於', '>']] },
    { id: 'dongyu', name: '凍魚行', tier: '小', stance: '中立', scope: '領土型', parent: 'beihai', seat: '北山', trade: '捕魚、醃凍魚', desc: '天星貨單上「北山凍魚」的出處。', player: '買凍魚。', rel: [['beihai', '屬於', '>'], ['star', '供貨', '=']] },
    { id: 'hanyuan', name: '寒淵祀者', tier: '小', stance: '偏正', scope: '領土型', parent: 'sisi', seat: '北山寒淵', trade: '祭北海神', desc: '穿著薄衣、不覺得冷的祀者，主持寒淵祭。', player: '祭祀。', rel: [['sisi', '屬於', '>'], ['beihai', '附庸', '=']] },
    { id: 'jipin', name: '東山祭品坊', tier: '小', stance: '偏正', scope: '領土型', parent: 'sisi', seat: '東山', trade: '製祭品（舊稱線香）', desc: '天星貨單上「東山線香」的出處。', player: '買祭品。', rel: [['sisi', '屬於', '>']] },
    { id: 'shizhou', name: '扶桑施粥棚', tier: '小', stance: '正派', scope: '領土型', parent: 'wanshen', seat: '東山扶桑坡', trade: '施粥、收留難民', desc: '一鍋粥煮了三年沒停。', player: '領粥、幫忙。', rel: [['wanshen', '屬於', '>']] },
    { id: 'qigong', name: '奇肱工坊', tier: '小', stance: '中立', scope: '領土型', parent: 'qianji', seat: '海外奇肱國', trade: '造飛車與機關', desc: '千機閣在奇肱國的工坊，造飛車。', player: '買機關。', rel: [['qianji', '屬於', '>']] },
  ];
  // 附錄 A.1 的順序（勢力清單照這個順序排）
  const ORDER = ['sixiang', 'dawn', 'star', 'crow', 'cult', 'heishui', 'tiangong', 'wanshen', 'jiuyou',
    'warlord', 'zhuque', 'xuanwu', 'qinglong', 'yanzhu', 'beihai', 'sisi', 'chenghuang', 'baina', 'wuqi', 'xuanhu', 'honglu', 'yizhuang', 'sheri', 'qianji', 'huangu', 'shikui', 'gumu', 'heshou', 'yinwu', 'qiongqi',
    'zhenya', 'shouguan', 'yizu', 'jiusi', 'shuoshu', 'pijiang', 'yishu', 'yaoshen', 'yahang', 'touzi', 'jiuku', 'shepu', 'anzhen', 'jihun', 'yaonong', 'duanlu', 'siyan', 'xiaoci', 'yaobang', 'wuzhu', 'faqiu', 'zhaomin', 'shishi', 'gupo', 'shanlie', 'xunshou',
    'qingqiu', 'chitong', 'dongyu', 'hanyuan', 'jipin', 'shizhou', 'qigong', 'jiuwei', 'lanling'];
  const FACTIONS = {};
  ORDER.forEach((id) => { FACTIONS[id] = F.find((f) => f.id === id); });
  const BY_NAME = {};
  F.forEach((f) => { BY_NAME[f.name] = f.id; if (f.alias) BY_NAME[f.alias] = f.id; });
  // Z0 地盤虛線（6 個領土型）與總壇印：顏色照美術 overlay_v1.json／WORLD-MAP-SPEC §7
  const TERRITORY = { warlord: '#d8cfbd', zhuque: '#b5382c', xuanwu: '#587888', qinglong: '#5f9a7a', yanzhu: '#e07a2a', beihai: '#8fb0bc' };

  // ======================= 地圖資料（產生檔） =======================
  const WD = window.SHL_WORLD_DATA || null;
  const W = 398, H = 280;
  function unrle(s) {
    const out = new Uint8Array(W * H); let i = 0;
    s.split(',').forEach((run) => { const v = parseInt(run[0], 36), n = parseInt(run.slice(1), 36); out.fill(v, i, i + n); i += n; });
    return out;
  }
  let grids = null;
  // 第一次用到才解開（RLE → 398×280 Uint8Array）
  function grid(name) {
    if (!WD) return null;
    if (!grids) grids = {};
    if (!grids[name]) grids[name] = unrle(name.startsWith('m_') ? WD.masks[name.slice(2)] : WD[name]);
    return grids[name];
  }
  const POINTS = {}; const PLIST = [];
  if (WD) WD.points.forEach((a) => { const p = {}; WD.pointFields.forEach((k, i) => (p[k] = a[i])); p.fid = factionOf(p.faction); POINTS[p.id] = p; PLIST.push(p); });
  function factionOf(txt) {
    if (!txt || txt === '無') return null;
    const t = txt.replace(/^爭：/, '').split('/')[0];
    return BY_NAME[t] || null;
  }
  // 頁：Z0 一頁、Z1 9 頁、Z2 27 頁。frame＝Z0 原生座標框 [x0,y0,x1,y1]；s＝倍率
  const PAGES = { Z0: { id: 'Z0', lv: 0, name: '大陸', short: '大陸', s: 1, b: [0, 0, W, H] } };
  const Z1_SHORT = { 'Z1-1': '崑崙丘', 'Z1-2': '瘴澤・灰窯原', 'Z1-3': '北山', 'Z1-4': '中山・黑水渡', 'Z1-5': '東山', 'Z1-6': '南山東・海內南', 'Z1-7': '南山西', 'Z1-8a': '海外・奇肱國', 'Z1-8b': '海外・三身國' };
  if (WD) {
    WD.z1.forEach((s) => (PAGES[s.id] = { id: s.id, lv: 1, name: s.name, short: Z1_SHORT[s.id] || s.name, s: s.s, b: s.b, c: s.c }));
    WD.z2.forEach((s) => (PAGES[s.id] = { id: s.id, lv: 2, name: s.name, short: s.name.replace(/（.*）$/, ''), s: s.s, b: s.b, c: s.c, up: s.z1 }));
    // DEV-10b：灰窯原全圖（趕路預設頁）＝地方頁 A1–A4 的聯集，介於區域與地方之間（lv 1.5）。
    // 範圍等於舊版遊戲那張灰窯原圖；倍率取能塞進 398×280 的最大值（7.5×）。A1–A4 改掛在這頁底下。
    const A = ['Z2-A1', 'Z2-A2', 'Z2-A3', 'Z2-A4'].filter((k) => PAGES[k]);
    if (A.length === 4) {
      const bx = [Math.min(...A.map((k) => PAGES[k].b[0])), Math.min(...A.map((k) => PAGES[k].b[1])), Math.max(...A.map((k) => PAGES[k].b[2])), Math.max(...A.map((k) => PAGES[k].b[3]))];
      const c = [(bx[0] + bx[2]) / 2, (bx[1] + bx[3]) / 2], s = 7.5;
      PAGES.HY = { id: 'HY', lv: 1.5, name: '灰窯原全圖', short: '灰窯原', s, c, b: [c[0] - 199 / s, c[1] - 140 / s, c[0] + 199 / s, c[1] + 140 / s], up: 'Z1-2' };
      A.forEach((k) => (PAGES[k].up = 'HY'));
    }
  }
  // 頁的上層鏈（麵包屑）：Z2-A2 → HY → Z1-2 → Z0
  function chain(pid) { const out = []; let k = pid; while (k && PAGES[k]) { out.unshift(k); k = PAGES[k].lv === 0 ? null : (PAGES[k].up || 'Z0'); } return out; }
  // 頁框：中心＋倍率決定（WORLD-MAP-SPEC §9：x0＝cx − 199/s）；Z1/Z2 換算與美術一致
  function frame(pid) {
    const P = PAGES[pid]; if (!P) return null;
    if (P.lv === 0) return { x0: 0, y0: 0, s: 1 };
    return { x0: P.c[0] - 199 / P.s, y0: P.c[1] - 140 / P.s, s: P.s };
  }
  // Z0 原生座標 → 該頁顯示座標（796×560）
  function toView(pid, X, Y) { const f = frame(pid); return [(X - f.x0) * f.s * 2, (Y - f.y0) * f.s * 2]; }
  function inPage(pid, X, Y, pad) { const f = frame(pid); pad = pad || 0; const u = (X - f.x0) * f.s, v = (Y - f.y0) * f.s; return u >= -pad && v >= -pad && u < 398 + pad && v < 280 + pad; }

  // ======================= 開放與遠望（第 4 期待定題 5、9：製作人取值） =======================
  // 可旅行的仍只有 data.js 的 15 個地點；其他點只能看（點了出資訊卡）。中山只能遠望（不進 Z2）；裂縫外不出現；暗路點預設不顯示。
  const GAME_NODE_OF = {}; // 清單編號 → 程式 id
  if (WD) Object.keys(WD.gameNodes).forEach((g) => (GAME_NODE_OF[WD.gameNodes[g]] = g));
  function pageOpen(pid) { return pid !== 'Z2-C1'; }       // 中山・冥門：只能遠望
  function regionLabel(p) { return p.region === '中山' ? '只能遠望' : '尚未開放'; }
  function visiblePoint(p) { return p.zoom !== 'dark' && p.zoom !== 'town' && p.region !== '裂縫外'; }

  // ======================= DEV-MAP2：一張連續縮放的地圖 =======================
  // 上面的「頁」（PAGES、frame、toView…）只剩兩個用途：讀舊存檔的 S.mapView（頁 id → 位置與倍率），以及舊的場景登錄表。
  // 可前往的範圍＝灰窯原這一個大區（15 個可前往的地點都在裡面）；地圖上它以外的地方壓暗。
  const OPEN_REGION = WD ? WD.regionNames.indexOf('灰窯原') + 1 : 4;
  // DEV-REGION2（F2）：可前往的大區改成清單，照 D.REGIONS 的 open 算（region_<代號>.js 在本檔之後載入，所以第一次用到才算）
  let OPEN = null;
  function openRegions() {
    if (OPEN) return OPEN;
    const R = window.SHL_DATA && window.SHL_DATA.REGIONS;
    OPEN = R ? Object.keys(R).filter((c) => R[c].open).map((c) => (WD ? WD.regionNames.indexOf(R[c].name) + 1 : 0)).filter((k) => k > 0) : [OPEN_REGION];
    return OPEN;
  }
  function isOpen(x, y) {
    const g = grid('regions'), xi = Math.floor(x), yi = Math.floor(y);
    return !!g && xi >= 0 && yi >= 0 && xi < W && yi < H && openRegions().includes(g[yi * W + xi]);
  }
  // 大區、灰窯原分區的重心（地圖上標大區名用；第一次用到才算）
  let CENT = null;
  function centroids() {
    if (CENT || !WD) return CENT;
    const one = (g, names) => { const acc = {}; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const k = g[y * W + x]; if (!k) continue; const a = acc[k] || (acc[k] = [0, 0, 0]); a[0] += x + 0.5; a[1] += y + 0.5; a[2]++; } return Object.keys(acc).map((k) => ({ name: names[k - 1], x: acc[k][0] / acc[k][2], y: acc[k][1] / acc[k][2], n: acc[k][2] })).filter((o) => o.name); };
    CENT = { regions: one(grid('regions'), WD.regionNames), zones: one(grid('huiyao'), WD.huiyaoNames), factions: one(grid('territory'), WD.territoryFactions) };
    return CENT;
  }
  // 舊存檔的 S.mapView → 位置與倍率（z＝螢幕像素／原生像素）。'region'（與舊的行旅頁 HY）＝null：用「打開地圖的預設視野」
  function legacyView(v) {
    if (!v || v === 'region' || v === 'HY') return null;
    if (v === 'continent' || v === 'Z0') return { cx: W / 2, cy: H / 2, z: 2 };
    if (typeof v === 'string' && v[0] === '@') { const a = v.slice(1).split(',').map(Number); if (a.length === 3 && a.every((n) => isFinite(n))) return { cx: a[0], cy: a[1], z: a[2] }; return null; }
    const P = PAGES[v]; if (!P || !P.c) return null;
    return { cx: P.c[0], cy: P.c[1], z: P.s * 2 };
  }

  window.SHL_WORLD = {
    FACTIONS, ORDER, BY_NAME, TERRITORY, factionOf,
    data: WD, W, H, grid, POINTS, PLIST, PAGES, chain, frame, toView, inPage,
    GAME_NODE_OF, pageOpen, regionLabel, visiblePoint,
    OPEN_REGION, openRegions, isOpen, centroids, legacyView,
  };
})();
