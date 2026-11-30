/* 《山海錄》灰盒 v0.3 — 靜態資料表
 * 依據：docs/design/GDD-v0.3.md
 * 所有數值皆為「15 分鐘可玩灰盒初版平衡」，待數值設計定案。
 */
'use strict';

window.SHL_DATA = (function () {
  // ---------- 堆疊物品（素材／消耗品／貨物／殘卷） ----------
  // ic＝像素 ICON id（js/icons.js）；dl＝採集難度（熟練度高出太多就不再成長）
  const ITEMS = {
    herb_zx: { name: '止血草', g: '草', wt: 1, stack: 10, type: 'mat', dl: 0, desc: '藥林常見，調配金創藥水。' },
    leaf_qx: { name: '清心葉', g: '葉', wt: 1, stack: 10, type: 'mat', dl: 8, desc: '提神醒腦，調配提神湯藥。' },
    vine_du: { name: '毒藤', g: '藤', wt: 1, stack: 10, type: 'mat', dl: 20, desc: '帶毒的藤蔓，渡陰關藥鋪高價收購。' },
    ore_fe: { name: '粗鐵', g: '鐵', wt: 4, stack: 3, type: 'mat', dl: 0, desc: '粗礦，重而便宜，渡陰關收價較高。' },
    ore_cu: { name: '赤銅', g: '銅', wt: 4, stack: 3, type: 'mat', dl: 15, desc: '赤石廢礦所產，價錢不錯。' },
    ore_xs: { name: '玄石', g: '玄', wt: 5, stack: 3, type: 'mat', dl: 35, desc: '罕見黑石，極重亦極貴。' },
    hide: { name: '獸皮', g: '皮', wt: 3, stack: 5, type: 'mat', desc: '剝自野獸，灰窯鎮收價較高。' },
    hide_fine: { name: '完整獸皮', g: '裘', wt: 3, stack: 5, type: 'mat', desc: '剝皮 50 才剝得出的整張好皮，價錢是散皮的兩倍多。' },
    beast_core: { name: '異獸內丹', g: '丹', wt: 1, stack: 5, type: 'mat', desc: '異獸體內凝成的丹核，渡陰關重金收購。' },
    meat: { name: '生肉', g: '肉', wt: 2, stack: 5, type: 'mat', desc: '營火烤成乾糧。' },
    pot_hp: { name: '金創藥水', g: '創', wt: 1, stack: 5, type: 'use', use: { hp: 30 }, desc: '回復 30 生命（煉藥熟練度加成）。' },
    pot_ft: { name: '提神湯藥', g: '神', wt: 1, stack: 5, type: 'use', use: { fat: -25 }, desc: '疲累 −25。' },
    ration: { name: '烤肉乾糧', g: '乾', wt: 1, stack: 5, type: 'use', use: { food: 35 }, desc: '飽食 +35（烹食熟練度加成）。' },
    bread: { name: '乾餅', g: '糧', wt: 1, stack: 5, type: 'use', use: { food: 20 }, desc: '飽食 +20。' },
    salt: { name: '粗鹽', g: '鹽', wt: 2, stack: 5, type: 'goods', desc: '灰窯鎮特產，渡陰關缺貨（跑商可選）。' },
    pig_iron: { name: '生鐵', g: '錠', wt: 3, stack: 5, type: 'goods', desc: '灰窯鎮特產，渡陰關收價高（跑商可選）。' },
    yam: { name: '山藥', g: '薯', wt: 2, stack: 5, type: 'goods', desc: '渡陰關特產，灰窯鎮收價高（跑商可選）。' },
    smoked: { name: '燻皮', g: '燻', wt: 2, stack: 5, type: 'goods', desc: '渡陰關特產，灰窯鎮收價高（跑商可選）。' },
    poison_oil: { name: '淬毒油', g: '毒', wt: 1, stack: 5, type: 'use', use: { oil: 1 }, combatOnly: true, desc: '戰鬥中塗在武器上：本場命中有五成機會使敵中毒。' },
    antidote: { name: '解毒丸', g: '解', wt: 1, stack: 5, type: 'use', use: { cure: 1 }, desc: '解除中毒。' },
    tea: { name: '粗茶', g: '茶', wt: 1, stack: 5, type: 'use', use: { fat: -10, food: 5 }, desc: '疲累 −10、飽食 +5。' },
    bog_iron: { name: '沼鐵', g: '沼', wt: 4, stack: 3, type: 'mat', dl: 25, desc: '腐骨沼泥裡的鏽鐵，鐵匠肯出好價。' },
    leech_gland: { name: '蛭腺', g: '腺', wt: 1, stack: 5, type: 'mat', desc: '沼蛭的毒腺，可製解毒丸。' },
    dogtag: { name: '軍牌', g: '牌', wt: 1, stack: 5, type: 'mat', desc: '遠征軍的軍牌。破曉營軍需帳與撿骨師都收。' },
    bone_relic: { name: '神骨碎片', g: '骨', wt: 2, stack: 3, type: 'mat', desc: '嵌在裂口岩壁裡、微微發光的骨頭。撿骨師重金收。' },
    blood_moss: { name: '血苔', g: '苔', wt: 1, stack: 10, type: 'mat', desc: '長在紅霧裡的苔，藥鋪收。' },
    incense: { name: '線香', g: '香', wt: 0, stack: 5, type: 'quest', desc: '三炷線香。可以拿去窯神廟。' },
    parcel: { name: '委託包裹', g: '包', wt: 3, stack: 1, type: 'quest', desc: '送貨委託的包裹。送到指定城鎮的委託板交付。' },
    scroll_beng: { name: '崩岩擊殘卷', g: '卷', ic: 'scroll', wt: 1, stack: 1, type: 'scroll', skill: 'beng', desc: '點擊研讀：習得主動技「崩岩擊」。' },
    // ===== DEV-CAMP（SPEC-CAMP 2–4 節；名稱都是暫名，數值照規格初值） =====
    stove: { name: '行腳藥爐', g: '爐', wt: 5, stack: 1, type: 'tool', desc: '隨身的小藥爐，不會壞。在野外要有一堆燒著的營火才能煉藥。' },
    wood: { name: '柴', g: '柴', wt: 1, stack: 20, type: 'mat', desc: '生火要 2 根。晴、霧一根燒 2 小時，雨、雪 1 小時。' }, // DEV-BAL1：堆疊 10 → 20（數值抽查 1129 問題 2；重量不動）
    tinder: { name: '火折子', g: '折', wt: 0, stack: 5, type: 'mat', desc: '生火用，一次用掉 1 個。野營 10 以上沒有也能鑽木取火。' },
    dregs: { name: '藥渣', g: '渣', wt: 0, stack: 10, type: 'mat', desc: '試方失敗剩下的廢渣，賣不了錢。' },
    pot_zx: { name: '止血散', g: '散', wt: 1, stack: 5, type: 'use', use: { hp: 10, unbleed: 1 }, desc: '解除流血，生命 +10。戰鬥中可用。' },
    pill_zhang: { name: '祛瘴丸', g: '瘴', wt: 1, stack: 5, type: 'use', use: { cure: 1, ward: 240 }, desc: '解毒；之後 4 小時不中沼毒。' },
    dan_hc: { name: '回春丹', g: '春', wt: 1, stack: 5, type: 'use', use: { hp: 60 }, desc: '回復 60 生命。' },
    soup_qh: { name: '驅寒湯', g: '寒', wt: 1, stack: 5, type: 'use', use: { cold: -25, food: 10 }, desc: '寒意 −25、飽食 +10。' },
    scroll_xi: { name: '調息殘卷', g: '卷', ic: 'scroll', wt: 1, stack: 1, type: 'scroll', skill: 'xi', desc: '點擊研讀：習得被動技「調息」。' },
    // ===== DEV-WX（SPEC-WX 第 5、6 節；名稱都是暫名） =====
    wood_wet: { name: '濕柴', g: '濕', wt: 1, stack: 20, type: 'mat', desc: '雨雪天撿的柴。生火要多花半小時；添進火裡只燒四分之三的時間。在燒著的營火邊待著會慢慢烤乾。' }, // DEV-BAL1：堆疊 10 → 20
    tarp: { name: '油布棚', g: '棚', wt: 3, stack: 1, type: 'tool', desc: '露營時搭起來就算「有遮蔽」：大雨、狂風下也生得起火，露宿不受雨雪的額外懲罰。颶風來襲時撐不住。' },
    bedroll: { name: '鋪蓋', g: '鋪', wt: 3, stack: 1, type: 'tool', desc: '帶在行囊裡，露宿的疲累回復提高兩成五。' },
  };

  // ---------- 技能（殘卷與勢力傳授；不靠熟練度） ----------
  // active：出現在戰鬥行動列；cost＝增加的疲累；cd＝冷卻回合
  const SKILLS = {
    beng: { name: '崩岩擊', g: '崩', ic: 's_beng', kind: '主', active: true, cost: 5, cd: 3, src: '亂葬古窯首領的殘卷', desc: '170% 傷害，無視防禦。' },
    xi: { name: '調息', g: '息', ic: 's_xi', kind: '被', src: '沉淵祭窟首領的殘卷', desc: '戰鬥中每息回復 2 生命；露宿疲累回復 +25%。' },
    jixing: { name: '疾行', g: '疾', ic: 's_jixing', kind: '被', src: '路旁古碑', desc: '撤退率 +10%，趕路疲累 −10%。' },
    pozhen: { name: '破陣', g: '陣', ic: 's_pozhen', kind: '主', active: true, cost: 6, cd: 5, src: '破曉軍團（聲望 10）', desc: '攻擊全體 90%，打斷所有蓄力。' },
    yaying: { name: '鴉影', g: '鴉', ic: 's_yaying', kind: '主', active: true, cost: 4, cd: 5, src: '鴉衛（聲望 14）', desc: '敵人的攻擊必定落空（到你下次出手前），本場撤退率 +30%。' },
  };

  // ---------- 招式：靠熟練度解鎖，跟著手上的武器走 ----------
  // prof＝對應熟練度；lv＝門檻；mult＝傷害倍率；其餘旗標見 game.js useTech()
  const TECHS = [
    { id: 't_slash', prof: 'dao', lv: 10, name: '橫斬', g: '斬', cost: 4, cd: 3, mult: 0.7, all: true, desc: '攻擊全體，70% 傷害。' },
    { id: 't_execute', prof: 'dao', lv: 30, name: '奪命', g: '奪', cost: 6, cd: 4, mult: 1.5, vsBleed: 2, desc: '150% 傷害；對流血的敵人 200%。' },
    { id: 't_thrust', prof: 'qiang', lv: 10, name: '突刺', g: '刺', cost: 3, cd: 2, mult: 1.2, pierce: true, desc: '120% 傷害，無視防禦。' },
    { id: 't_sweep', prof: 'qiang', lv: 30, name: '掃腿', g: '掃', cost: 5, cd: 4, mult: 0.8, stagger: true, desc: '80% 傷害，使敵失衡（首領五成抵抗）。' },
    { id: 't_cleave', prof: 'fu', lv: 10, name: '重劈', g: '劈', cost: 5, cd: 3, mult: 1.6, hit: -0.15, desc: '160% 傷害，命中 −15%。' },
    { id: 't_quake', prof: 'fu', lv: 30, name: '震地', g: '震', cost: 6, cd: 4, mult: 0.6, all: true, brk: 3, desc: '攻擊全體 60%，並破甲，持續 3 息。' },
    { id: 't_aim', prof: 'gong', lv: 10, name: '瞄準', g: '瞄', cost: 3, cd: 2, mult: 1.3, sure: true, crit: 0.2, desc: '130% 傷害，必中，會心 +20%。' },
    { id: 't_volley', prof: 'gong', lv: 30, name: '連珠', g: '連', cost: 5, cd: 3, mult: 0.75, times: 2, desc: '連射兩箭，各 75%。' },
    { id: 't_grapple', prof: 'quan', lv: 10, name: '擒拿', g: '擒', cost: 3, cd: 3, mult: 0.6, stagger: true, sureStagger: true, desc: '60% 傷害，打斷：取消蓄力，使對方失衡。' },
    { id: 't_inner', prof: 'quan', lv: 30, name: '內勁', g: '勁', cost: 6, cd: 4, mult: 1.4, noArmor: true, desc: '140% 傷害，無視護甲。' },
    { id: 't_bash', prof: 'dun', lv: 15, name: '盾擊', g: '盾', cost: 4, cd: 3, shield: true, desc: '以盾的護甲值造成傷害，打斷蓄力。' },
    { id: 't_evade', prof: 'shan', lv: 15, name: '遊身', g: '遊', cost: 3, cd: 4, evade: true, desc: '閃避 +60%（到你下次出手前），下一擊 +30%。' },
  ];

  // ---------- 裝備基底（10 部位全開，每部位至少 2 種＋4 種背包，共 30） ----------
  // slot: main/off/head/chest/gloves/boots/amulet/ring/belt/bag
  // wtype: 武器類別＝對應熟練度（dao 刀劍／qiang 長兵／fu 斧錘／gong 弓弩）
  // ac: 防具類別（light 輕甲／heavy 重甲）；req: 素質門檻；shield: 可練盾防
  const BASES = {
    blade_rust: { name: '鏽刃', slot: 'main', g: '刃', ic: 'w_blade', wtype: 'dao', wt: 3, dmg: [4, 7], val: 8 },
    blade_short: { name: '短刃', slot: 'main', g: '刃', ic: 'w_blade', wtype: 'dao', wt: 3, dmg: [5, 8], val: 22 },
    saber: { name: '長刀', slot: 'main', g: '刀', ic: 'w_saber', wtype: 'dao', wt: 5, dmg: [7, 11], val: 40 },
    spear: { name: '長槍', slot: 'main', g: '槍', ic: 'w_spear', wtype: 'qiang', wt: 5, dmg: [6, 10], val: 36 },
    hammer: { name: '鐵鎚', slot: 'main', g: '鎚', ic: 'w_hammer', wtype: 'fu', wt: 6, dmg: [6, 10], req: { li: 11 }, val: 30 },
    axe2h: { name: '開山斧', slot: 'main', g: '斧', ic: 'w_axe', wtype: 'fu', wt: 8, dmg: [10, 16], twoHanded: true, req: { li: 12 }, val: 55 },
    bow: { name: '獵弓', slot: 'main', g: '弓', ic: 'w_bow', wtype: 'gong', wt: 2, dmg: [5, 9], twoHanded: true, req: { shen: 11 }, val: 28 },
    buckler: { name: '木盾', slot: 'off', g: '盾', ic: 'o_shield', shield: true, wt: 4, armor: 5, val: 16 },
    ironshield: { name: '鐵盾', slot: 'off', g: '盾', ic: 'o_ironshield', shield: true, wt: 7, armor: 9, req: { ti: 11 }, val: 34 },
    offblade: { name: '副刃', slot: 'off', g: '匕', ic: 'o_dagger', wt: 2, dmg: [1, 3], val: 20 },
    cap: { name: '布帽', slot: 'head', g: '冠', ic: 'h_cap', ac: 'light', wt: 1, armor: 2, val: 8 },
    hat: { name: '斗笠', slot: 'head', g: '笠', ic: 'h_cap', ac: 'light', wt: 1, armor: 1, val: 6 },
    // DEV-WX（SPEC-WX 第 6 節）：蓑衣斗笠，雨與大雨的寒意加成減半（rainCoat）。plain＝店裡上架不擲詞綴（不吃 S.rng）
    straw: { name: '蓑衣斗笠', slot: 'head', g: '蓑', ic: 'h_straw', ac: 'light', wt: 2, armor: 1, val: 10, rainCoat: 0.5, plain: true },
    helm: { name: '鐵盔', slot: 'head', g: '盔', ic: 'h_helm', ac: 'heavy', wt: 4, armor: 6, req: { ti: 11 }, val: 28 },
    robe: { name: '布衣', slot: 'chest', g: '衣', ic: 'c_robe', ac: 'light', wt: 2, armor: 4, val: 6 },
    leather: { name: '皮甲', slot: 'chest', g: '甲', ic: 'c_leather', ac: 'light', wt: 6, armor: 10, val: 30 },
    mail: { name: '鐵甲', slot: 'chest', g: '鎧', ic: 'c_mail', ac: 'heavy', wt: 12, armor: 16, req: { ti: 12 }, val: 60 },
    gloves: { name: '布手套', slot: 'gloves', g: '手', ic: 'g_cloth', ac: 'light', wt: 1, armor: 2, val: 6 },
    gauntlet: { name: '鐵護手', slot: 'gloves', g: '腕', ic: 'g_iron', ac: 'heavy', wt: 3, armor: 4, req: { ti: 11 }, val: 24 },
    boots: { name: '行旅靴', slot: 'boots', g: '靴', ic: 'b_boots', ac: 'light', wt: 2, armor: 3, val: 12 },
    ironboots: { name: '鐵靴', slot: 'boots', g: '靴', ic: 'b_ironboots', ac: 'heavy', wt: 4, armor: 5, req: { ti: 11 }, val: 26 },
    amulet: { name: '骨符', slot: 'amulet', g: '符', ic: 'a_bone', wt: 0, val: 20 },
    jade: { name: '玉珮', slot: 'amulet', g: '珮', ic: 'a_jade', wt: 0, val: 36 },
    ring: { name: '銅戒', slot: 'ring', g: '戒', ic: 'r_copper', wt: 0, val: 18 },
    ring_jade: { name: '玉戒', slot: 'ring', g: '戒', ic: 'r_jade', wt: 0, val: 30 },
    belt: { name: '皮腰帶', slot: 'belt', g: '帶', ic: 'belt', wt: 1, cap: 5, val: 10 },
    belt_wide: { name: '寬腰帶', slot: 'belt', g: '帶', ic: 'belt_wide', wt: 2, cap: 10, val: 24 },
    // FIX-SURV（製作人 11-29 決定）：起手的粗布小包 6 → 10 格；行旅皮囊跟著 10 → 14，買大包仍然多 4 格
    bag_cloth: { name: '粗布小包', slot: 'bag', g: '囊', ic: 'bag', wt: 1, bag: 10, val: 10 },
    bag_travel: { name: '行旅皮囊', slot: 'bag', g: '囊', ic: 'bag', wt: 2, bag: 14, val: 48 },
    bag_trade: { name: '商旅背簍', slot: 'bag', g: '簍', ic: 'basket', wt: 3, bag: 16, val: 96 },
    bag_fine: { name: '精工大囊', slot: 'bag', g: '囊', ic: 'bag', wt: 3, bag: 24, val: 180 },
  };

  // ---------- 詞綴：不分前後綴、無 T 階，直接區間直骰；最多 3 條 ----------
  const AFFIXES = {
    hp: { t: '+{v} 最大生命', r: [5, 12] },
    dmg: { t: '+{v} 傷害', r: [1, 4] },
    dmgp: { t: '+{v}% 傷害', r: [6, 16] },
    acc: { t: '+{v} 命中', r: [3, 8] },
    armor: { t: '+{v} 護甲', r: [2, 6] },
    bleedres: { t: '+{v}% 流血抗性', r: [8, 20] },
    fatred: { t: '疲累累積 −{v}%', r: [4, 8] },
    spd: { t: '+{v}% 腳程', r: [3, 8] },
    cap: { t: '+{v} 負重上限', r: [4, 10] },
    gather: { t: '+{v}% 採集收成', r: [10, 25] },
    skin: { t: '+{v}% 剝皮收成', r: [10, 25] },
    a_ti: { t: '+{v} 體魄', r: [1, 2] },
    a_li: { t: '+{v} 膂力', r: [1, 2] },
    a_shen: { t: '+{v} 身法', r: [1, 2] },
    a_ling: { t: '+{v} 靈覺', r: [1, 2] },
  };
  // 傳奇專屬機制詞條
  const UNIQUES = {
    crit_heavy: '對重擊意圖敵人首擊必暴',
    kill_heal: '擊殺敵人回復 8 生命',
    sure_retreat: '撤退率 +25%',
  };
  const LEGENDS = {
    main: { name: '鎮淵古刃', unique: 'crit_heavy' },
    chest: { name: '沉淵鱗甲', unique: 'kill_heal' },
    amulet: { name: '山海骨符', unique: 'sure_retreat' },
  };
  const RARITY = {
    white: { name: '凡品', affix: [0, 0], mult: 1 },
    blue: { name: '良品', affix: [1, 2], mult: 1.6 },
    rare: { name: '稀有', affix: [2, 3], mult: 2.6 },
    legend: { name: '傳奇', affix: [2, 3], mult: 4 },
  };

  // ---------- 敵人與意圖 ----------
  // 意圖：atk 攻擊、heavy 重擊、bleed 流血、charge 蓄力（下回合必重擊）、guard 防禦
  // lv＝難度（決定武藝／追蹤熟練度能不能再成長）
  const ENEMIES = {
    wolf: { name: '灰髯狼', g: '狼', lv: 5, hp: 22, dmg: [4, 6], spd: 12, armor: 0, beast: true, pat: ['atk', 'bleed', 'atk', 'guard'], skin: [1, 2], meat: [1, 1] },
    boar: { name: '山豬', g: '豬', lv: 15, hp: 30, dmg: [5, 7], heavy: [12, 16], spd: 8, armor: 2, beast: true, pat: ['atk', 'charge', 'guard', 'atk'], skin: [1, 2], meat: [1, 2] },
    bug: { name: '毒蟲', g: '蟲', lv: 0, hp: 12, dmg: [2, 4], spd: 14, armor: 0, beast: true, pat: ['atk', 'bleed'], skin: [0, 0], meat: [0, 0], extra: 'vine_du' },
    redboar: { name: '赤鬃異豬', g: '異', ic: 'boar', lv: 40, hp: 58, dmg: [7, 10], heavy: [16, 21], spd: 10, armor: 3, beast: true, rare: true, pat: ['atk', 'charge', 'bleed', 'atk', 'guard'], skin: [2, 3], meat: [2, 2] },
    bandit: { name: '劫匪', g: '匪', lv: 15, hp: 26, dmg: [5, 8], heavy: [12, 15], spd: 10, armor: 3, pat: ['atk', 'charge', 'guard', 'atk'], silver: [3, 7] }, // DEV-04：掉落 8–20→3–7（SPEC-01 v0.4 §4.9、S4c）
    corpse: { name: '窯屍', g: '屍', lv: 15, hp: 26, dmg: [4, 7], heavy: [12, 16], spd: 8, armor: 2, pat: ['atk', 'charge', 'atk', 'guard'] }, // DEV-ATB-3：速度 6→8（行動條下押前線太容易，SPEC-ATB DEV-ATB-3 調整紀錄）
    corpse_king: { name: '窯屍王', g: '王', lv: 35, hp: 60, dmg: [6, 9], heavy: [16, 22], spd: 8, armor: 4, boss: true, pat: ['atk', 'charge', 'bleed', 'atk', 'guard'] }, // DEV-DUN-d：速度 7→8，首領不比自己的手下（窯屍 8）慢（SPEC-ATB 首領 ≤12）
    serpent: { name: '沉淵祭蛇', g: '蛇', lv: 35, hp: 40, dmg: [7, 10], spd: 13, armor: 2, pat: ['atk', 'bleed', 'atk', 'guard'] },
    shaman: { name: '祭窟巫祝', g: '巫', lv: 55, hp: 95, dmg: [9, 12], heavy: [22, 28], spd: 9, armor: 5, boss: true, pat: ['atk', 'chant', 'bleed', 'guard', 'atk'], spell: { name: '血霧咒', dmg: [18, 24], corrupt: 2 } }, // DEV-MAGIC-e：蓄力換成吟唱（SPEC-MAGIC 10.2）
    leech: { name: '沼蛭', g: '蛭', lv: 20, hp: 24, dmg: [3, 5], spd: 9, armor: 0, beast: true, pat: ['drain', 'poison', 'atk'], skin: [0, 0], meat: [0, 0], extra: 'leech_gland' },
    bogcorpse: { name: '沼屍', g: '沼', lv: 30, hp: 42, dmg: [6, 9], heavy: [14, 18], spd: 5, armor: 3, pat: ['atk', 'poison', 'charge', 'atk'] },
    deserter: { name: '逃兵', g: '逃', lv: 20, hp: 30, dmg: [5, 8], heavy: [12, 16], spd: 10, armor: 4, pat: ['atk', 'guard', 'charge', 'atk'], silver: [6, 16], drop: ['dogtag', 0.4] },
    wraith: { name: '紅霧妖', g: '霧', lv: 45, hp: 34, dmg: [7, 10], spd: 13, armor: 0, pat: ['corrupt', 'atk', 'bleed'] },
    soldier_dead: { name: '遠征亡卒', g: '卒', lv: 50, hp: 50, dmg: [8, 11], heavy: [18, 24], spd: 9, armor: 6, pat: ['atk', 'guard', 'charge', 'atk'], drop: ['dogtag', 0.6] }, // DEV-ATB-3：速度 8→9（同上）
    rooster: { name: '酉神殘影', g: '酉', lv: 80, hp: 160, dmg: [11, 15], heavy: [26, 34], spd: 12, armor: 5, boss: true, pat: ['atk', 'chant', 'charge', 'bleed', 'atk', 'guard'], spell: { name: '啼霧', dmg: [11, 15], corrupt: 4 } }, // DEV-MAGIC-e：紅霧換成吟唱（SPEC-MAGIC 10.2）
    golem: { name: '守墓俑', g: '俑', lv: 40, hp: 55, dmg: [6, 9], heavy: [16, 20], spd: 5, armor: 9, pat: ['guard', 'atk', 'charge', 'atk'] },
    tomblord: { name: '墓主', g: '墓', lv: 60, hp: 100, dmg: [9, 12], heavy: [20, 26], spd: 8, armor: 6, boss: true, pat: ['atk', 'drain', 'charge', 'bleed', 'guard'] },
    xiao: { name: '山魈', g: '魈', lv: 70, hp: 120, dmg: [10, 14], heavy: [24, 30], spd: 11, armor: 6, boss: true, pat: ['atk', 'charge', 'atk', 'bleed', 'guard'] },
  };

  // ---------- 世界節點：西山東麓・灰窯原 ----------
  // kind: town 城鎮／驛站（平面圖＋建築）、wild 荒野、dungeon 地城；hidden＝要探查才會出現
  // pt＝世界地圖點位清單編號（別名，見 js/world_data.js）；x、y＝points_v1 的 Z0 原生座標（398×280），
  // 顯示時換算到所在頁再 ×2（js/ui_world.js）。第 4 期取消區域圖的水平鏡像，座標直接對美術點位。
  const NODES = {
    huiyao: { name: '灰窯鎮', g: '鎮', ic: 'n_town', kind: 'town', pt: 'GD-01', x: 181, y: 136 },
    yizhan: { name: '官道驛站', g: '驛', ic: 'n_station', kind: 'town', pt: 'GD-13', x: 166, y: 137 },
    duyin: { name: '渡陰關', g: '關', ic: 'n_gate', kind: 'town', pt: 'GD-24', x: 152, y: 136 },
    poxiao: { name: '破曉營', g: '營', ic: 'n_camp', kind: 'town', pt: 'GD-42', x: 142, y: 137 },
    chakou: { name: '野徑岔口', g: '岔', ic: 'n_cross', kind: 'wild', pt: 'YJ-01', x: 173, y: 142 },
    qingwu: { name: '青霧藥林', g: '林', ic: 'n_forest', kind: 'wild', pt: 'YJ-10', x: 160, y: 144 },
    guyao: { name: '亂葬古窯', g: '窯', ic: 'n_kiln', kind: 'dungeon', pt: 'YK-01', x: 144, y: 146 },
    kugu: { name: '枯骨獸徑', g: '獸', ic: 'n_bones', kind: 'wild', pt: 'SJ-01', x: 146, y: 153 },
    chishi: { name: '赤石廢礦', g: '礦', ic: 'n_mine', kind: 'wild', pt: 'YK-04', x: 157, y: 151 },
    fuzhao: { name: '腐骨沼', g: '沼', ic: 'n_swamp', kind: 'wild', pt: 'FZ-01', x: 181, y: 149 },
    jiku: { name: '沉淵祭窟', g: '窟', ic: 'n_cave', kind: 'dungeon', pt: 'FZ-13', x: 182, y: 144 },
    shigu: { name: '撿骨師營地', g: '骨', ic: 'n_bonecamp', kind: 'town', pt: 'SJ-08', x: 141, y: 156 },
    liekou: { name: '酉神裂口', g: '裂', ic: 'n_rift', kind: 'dungeon', pt: 'SJ-11', x: 137, y: 157 },
    yachao: { name: '鴉巢', g: '鴉', ic: 'n_crow', kind: 'town', pt: 'YJ-08', x: 175, y: 142, hidden: true },
    guzhong: { name: '無名古塚', g: '塚', ic: 'n_tomb', kind: 'dungeon', pt: 'FZ-09', x: 178, y: 154, hidden: true },
  };
  // h＝基礎時數；road＝官道（低遇險）
  const EDGES = [
    { a: 'huiyao', b: 'yizhan', h: 2, road: true },
    { a: 'yizhan', b: 'duyin', h: 2, road: true },
    { a: 'duyin', b: 'poxiao', h: 2, road: true },
    { a: 'huiyao', b: 'chakou', h: 1 },
    { a: 'yizhan', b: 'chakou', h: 1 },
    { a: 'chakou', b: 'qingwu', h: 1 },
    { a: 'chakou', b: 'chishi', h: 2 },
    { a: 'qingwu', b: 'guyao', h: 2 },
    { a: 'qingwu', b: 'kugu', h: 1 },
    { a: 'poxiao', b: 'guyao', h: 2 },
    { a: 'chishi', b: 'kugu', h: 2 },
    { a: 'chishi', b: 'fuzhao', h: 2 },
    { a: 'huiyao', b: 'fuzhao', h: 2 },
    { a: 'fuzhao', b: 'jiku', h: 1 },
    { a: 'kugu', b: 'shigu', h: 1 },
    { a: 'shigu', b: 'liekou', h: 1 },
    { a: 'chakou', b: 'yachao', h: 1 },
    { a: 'fuzhao', b: 'guzhong', h: 1 },
  ];

  // ---------- 3 類荒野採集區 ----------
  const WILDS = {
    qingwu: {
      risk: '低', wood: '多', water: true, scene: '青霧瀰漫的藥林，藥叢遍地。',
      points: [
        { id: 'h1', kind: 'herb', item: 'herb_zx', max: 3, x: 120, y: 250, label: '藥叢' },
        { id: 'h2', kind: 'herb', item: 'leaf_qx', max: 3, x: 270, y: 290, label: '清心叢' },
        { id: 'm1', kind: 'ore', item: 'ore_fe', max: 1, x: 495, y: 180, label: '礦脈' },
        { id: 't1', kind: 'track', enemy: 'wolf', max: 1, x: 625, y: 290, label: '獸跡' },
      ],
      fire: { x: 366, y: 320 }, ambush: { on: 'herb', enemy: 'bug', p: 0.12 },
    },
    chishi: {
      risk: '中', wood: '少', scene: '赤紅岩壁的廢棄礦坑，坑道隨時可能崩塌。',
      points: [
        { id: 'm1', kind: 'ore', item: 'ore_fe', max: 3, x: 130, y: 200, label: '鐵脈' },
        { id: 'm2', kind: 'ore', item: 'ore_cu', max: 2, x: 330, y: 150, label: '銅脈' },
        { id: 'm3', kind: 'ore', item: 'ore_xs', max: 1, x: 560, y: 170, label: '玄石' },
        { id: 'h1', kind: 'herb', item: 'herb_zx', max: 1, x: 650, y: 300, label: '藥叢' },
      ],
      fire: { x: 366, y: 320 }, ambush: { on: 'ore', enemy: null, p: 0.10 },
    },
    kugu: {
      risk: '中', wood: '多', scene: '白骨散落的獸徑，獸跡新鮮。',
      points: [
        { id: 't1', kind: 'track', enemy: 'wolf', max: 2, x: 150, y: 200, label: '狼跡' },
        { id: 't2', kind: 'track', enemy: 'boar', max: 1, x: 420, y: 160, label: '豬跡' },
        { id: 't3', kind: 'track', enemy: 'wolf', max: 1, x: 640, y: 230, label: '狼跡' },
        { id: 'h1', kind: 'herb', item: 'leaf_qx', max: 2, x: 250, y: 300, label: '清心叢' },
      ],
      fire: { x: 366, y: 320 }, ambush: { on: 'track', enemy: null, p: 0 },
    },
  };

  WILDS.fuzhao = {
    risk: '高', wood: '少', scene: '退水的沼地，黑水底下全是骨頭。',
    points: [
      { id: 'h1', kind: 'herb', item: 'vine_du', max: 2, x: 150, y: 230, label: '毒藤' },
      { id: 'm1', kind: 'ore', item: 'bog_iron', max: 2, x: 330, y: 270, label: '沼鐵' },
      { id: 't1', kind: 'track', enemy: 'leech', max: 2, x: 520, y: 210, label: '蛭跡' },
      { id: 't2', kind: 'track', enemy: 'bogcorpse', max: 1, x: 640, y: 290, label: '屍跡' },
    ],
    fire: { x: 366, y: 320 }, ambush: { on: 'herb', enemy: 'leech', p: 0.2 },
  };
  WILDS.chakou = {
    risk: '低', wood: '多', water: true, scene: '野徑在這裡分成三條，路牌上的字早就磨平了。',
    points: [
      { id: 'h1', kind: 'herb', item: 'herb_zx', max: 2, x: 160, y: 260, label: '藥叢' },
      { id: 't1', kind: 'track', enemy: 'deserter', max: 1, x: 600, y: 240, label: '人跡' },
    ],
    fire: { x: 366, y: 320 }, ambush: { on: 'herb', enemy: null, p: 0 },
  };

  // DEV-WX（SPEC-WX 第 2、3.4、6 節）：shelter＝天然遮蔽（礦坑口、古窯、祭窟外）；high＝高處（大風以上更冷）；
  // exposed＝空曠處（雷雨時有被雷擊的小機率）。初值：赤石廢礦有礦坑口；枯骨獸徑走在山脊上；野徑岔口四面空曠
  WILDS.chishi.shelter = '礦坑口';
  WILDS.kugu.high = true; WILDS.kugu.exposed = true;
  WILDS.chakou.exposed = true;
  // SPEC-WX 7.5（SPEC-TIME 預留欄位 wxOverride）：腐骨沼多霧、窯礦坡（赤石廢礦）少雨。初值：
  //   from 列的天況以機率 p 改成 to（以種子＋天候日決定，純函式）。只影響人在該地點時的「當地天況」
  WILDS.fuzhao.wxOverride = { from: ['clear', 'overcast'], to: 'fog', p: 0.3 };
  WILDS.chishi.wxOverride = { from: ['rain', 'downpour'], to: 'overcast', p: 0.4 };

  // ---------- 地城（SPEC-DUN v0.2；新制，規則在 js/dun*.js，一筆欄位說明見 js/dun_data.js 檔頭） ----------
  // floors 只剩一個用途：地城外夜裡遇到的野獸讀第一層的第一隻（game.js localBeast），地城裡不再用
  const DUNGEONS = {
    guyao: {
      size: 's', theme: 'kiln', risk: '低', scene: '燒窯廢墟改作亂葬崗，窯口飄出屍氣。',
      floors: [['corpse']],
      floorNames: ['窯口', '窯底'],
      pool: { 1: [['corpse'], ['wolf', 'wolf'], ['corpse', 'bug']], 2: [['corpse', 'corpse'], ['corpse', 'wolf']] },
      boss: { foes: ['corpse_king'], scroll: 'scroll_beng' },
      drops: '凡品／良品裝備、基礎殘卷',
    },
    jiku: {
      size: 'm', theme: 'abyss', risk: '高', scene: '沉在淵底的古祭窟，潮氣與血腥味混雜。',
      floors: [['serpent']],
      floorNames: ['淵口', '祭道', '祭壇', '淵底'],
      pool: { 1: [['leech', 'leech'], ['serpent']], 2: [['serpent', 'serpent'], ['serpent', 'corpse'], ['bogcorpse']] },
      boss: { foes: ['shaman'], scroll: 'scroll_xi', extra: ['ore_xs', 2] },
      deepBoss: { name: '淵底巫祝' },
      drops: '良品／稀有裝備、玄石、殘卷；越深越好',
    },
  };

  DUNGEONS.guzhong = {
    size: 'm', deep: 0, theme: 'tomb', risk: '中', scene: '沼邊的古塚，墓道兩側站滿了陶俑。',
    floors: [['golem']],
    floorNames: ['墓道', '俑坑', '主室'],
    pool: { 1: [['golem']], 2: [['golem', 'golem'], ['golem', 'bogcorpse']], 3: [['golem', 'golem']] },
    boss: { foes: ['tomblord'] },
    // 古物槽與盜洞口（SPEC-DUN 8.2；js/grave.js 管取用）：龕、坑放在離主線最遠的死路，槨在王房；盜洞口放在第 2 層離入口最遠的死路
    fixed: [{ floor: 1, kind: 'slot', slot: 'niche' }, { floor: 2, kind: 'hole' }, { floor: 2, kind: 'slot', slot: 'pit' }, { floor: 3, kind: 'slot', slot: 'main', at: 'boss' }],
    drops: '良品／稀有裝備、陪葬銀器',
  };
  DUNGEONS.liekou = {
    size: 'l', theme: 'rift', risk: '極高', scene: '神墜之處。地層一層一層露在外面，紅霧從底下往上湧。', mist: 2,
    floors: [['wraith']],
    floorNames: ['裂口', '霧層', '亡卒道', '神墜處', '霧底', '神骨坑'],
    pool: { 1: [['wraith']], 2: [['soldier_dead', 'wraith'], ['wraith', 'wraith']], 3: [['soldier_dead', 'soldier_dead'], ['soldier_dead', 'wraith']] },
    boss: { foes: ['rooster'], extra: ['bone_relic', 2], codex: 'c_mingmen' },
    deepBoss: { name: '墜神殘軀' },
    drops: '稀有裝備、軍牌、神骨碎片；最深處聽說有傳奇',
  };
  DUNGEONS.guyao.shelter = '古窯'; DUNGEONS.jiku.shelter = '祭窟外'; // DEV-WX 6：天然遮蔽（地城本身不看天候，欄位留給之後的地點）

  // ---------- 行情：兩套基準價（灰窯鎮、渡陰關）；其他地點引用其中一套 ----------
  const PRICES = {
    huiyao: { herb_zx: 3, leaf_qx: 3, vine_du: 4, hide: 8, hide_fine: 20, beast_core: 38, meat: 2, ore_fe: 4, ore_cu: 6, ore_xs: 14, bog_iron: 6, leech_gland: 5, dogtag: 10, bone_relic: 34, blood_moss: 10, salt: 3, pig_iron: 4, yam: 10, smoked: 11, pot_hp: 5, pot_ft: 5, poison_oil: 7, antidote: 5, ration: 3, bread: 1, tea: 1 },
    duyin: { herb_zx: 5, leaf_qx: 4, vine_du: 7, hide: 5, hide_fine: 15, beast_core: 55, meat: 3, ore_fe: 8, ore_cu: 12, ore_xs: 26, bog_iron: 11, leech_gland: 7, dogtag: 13, bone_relic: 48, blood_moss: 15, salt: 9, pig_iron: 10, yam: 4, smoked: 5, pot_hp: 6, pot_ft: 6, poison_oil: 8, antidote: 6, ration: 3, bread: 1, tea: 1 },
  };

  // ---------- 城鎮與驛站：平面圖上的建築與路人 ----------
  // plan＝平面圖場景 id（js/scenes_town.js）；price＝引用哪套行情；board＝有委託板；tide＝會被獸潮襲擊
  const PLACES = {
    huiyao: { plan: 'plan_huiyao', price: 'huiyao', desc: '礦窯小鎮。煤灰落在每一片屋瓦上。', buildings: ['hy_market', 'hy_inn', 'hy_apoth', 'hy_smith', 'hy_board', 'hy_shrine', 'hy_leather'], street: ['np_aman', 'np_story', 'np_miner'], board: 'hy_board', tide: true },
    duyin: { plan: 'plan_duyin', price: 'duyin', desc: '邊關。牆外就是紅霧起的方向。', buildings: ['dy_market', 'dy_inn', 'dy_smith', 'dy_apoth', 'dy_board', 'dy_tower'], street: ['np_refugee'], board: 'dy_board', tide: true },
    poxiao: { plan: 'plan_poxiao', price: 'duyin', desc: '破曉軍團的營地。旗上繡著半個日頭。', buildings: ['px_drill', 'px_quarter', 'px_medic', 'px_board'], street: ['np_wounded', 'np_recruit'], board: 'px_board' },
    yizhan: { plan: 'plan_yizhan', price: 'huiyao', desc: '官道上的驛站。來往的人在這裡喝一碗茶。', buildings: ['yz_tea', 'yz_peddler'], street: [] },
    shigu: { plan: 'plan_shigu', price: 'duyin', desc: '裂口出口旁的營地。骨頭排得很整齊。', buildings: ['sg_tent'], street: [] },
    yachao: { plan: 'plan_yachao', price: 'duyin', desc: '枯樹下的暗樁。樹上全是烏鴉。', buildings: ['yc_nest'], street: [] },
  };
  // type 決定服務；buys＝收購哪幾類（all＝全收；其餘為 ITEM_CLASS 的類別，專門店加價 15%）
  // stock 每列：[基底或物品, 價格, 稀有度或庫存量]；rep＝需要的聲望才上架
  const BUILDINGS = {
    hy_market: { place: 'huiyao', type: 'market', name: '天星分號', npc: 'np_qian', faction: 'star', buys: 'all', identify: true,
      stock: [['bag_travel', 48], ['bag_trade', 96], ['cap', 9], ['hat', 7], ['gloves', 8], ['boots', 14], ['belt', 12], ['ring', 26, 'blue'], ['bread', 3, 10], ['salt', 4, 8], ['pig_iron', 5, 6], ['incense', 1, 5], ['wood', 1, 10], ['tinder', 2, 5], ['straw', 10], ['tarp', 18, 2], ['bedroll', 12, 2]] },
    hy_inn: { place: 'huiyao', type: 'inn', name: '老窯客棧', npc: 'np_liu' },
    hy_apoth: { place: 'huiyao', type: 'apoth', name: '回春藥鋪', npc: 'np_baizhu', buys: ['herb', 'potion'],
      stock: [['pot_hp', 9, 6], ['antidote', 8, 4], ['herb_zx', 5, 6], ['stove', 45, 1]] },
    hy_smith: { place: 'huiyao', type: 'smith', name: '石記鐵鋪', npc: 'np_shigan', buys: ['ore', 'eq'],
      stock: [['blade_short', 30], ['hammer', 34], ['spear', 40], ['buckler', 18], ['leather', 34]] },
    hy_board: { place: 'huiyao', type: 'board', name: '鎮衙', npc: 'np_zhou', faction: 'dawn' },
    hy_shrine: { place: 'huiyao', type: 'shrine', name: '窯神廟', npc: 'np_yabo' },
    // DEV-HUNT：皮匠鋪（SPEC-FAC 4.2；皮匠行的入口、皮架）。只上架物品（不擺裝備，不動開局的擲骰序列）
    hy_leather: { place: 'huiyao', type: 'leather', name: '皮匠鋪', npc: 'np_pijiang', buys: ['beast'], hours: [420, 1200], stock: [['salt', 4, 8]] }, // 樹皮在 js/craft_leather.js 補上架
    dy_market: { place: 'duyin', type: 'market', name: '天星關市', npc: 'np_jia', faction: 'star', buys: 'all', identify: true,
      stock: [['bag_travel', 48], ['bag_trade', 96], ['bag_fine', 180, null, { star: 25 }], ['belt_wide', 28], ['amulet', 44, 'blue'], ['ring_jade', 40, 'blue'], ['jade', 46], ['bread', 3, 10], ['yam', 5, 8], ['smoked', 6, 6], ['tea', 2, 6], ['wood', 1, 10], ['tinder', 2, 5], ['straw', 10], ['tarp', 18, 2], ['bedroll', 12, 2]] },
    dy_inn: { place: 'duyin', type: 'inn', name: '關下酒肆', npc: 'np_ge' },
    dy_smith: { place: 'duyin', type: 'smith', name: '軍械坊', npc: 'np_yan', buys: ['ore', 'eq'],
      stock: [['saber', 48], ['spear', 42], ['bow', 32], ['axe2h', 60], ['helm', 30], ['mail', 64], ['ironshield', 38], ['gauntlet', 26], ['ironboots', 28]] },
    dy_apoth: { place: 'duyin', type: 'apoth', name: '藥攤', npc: 'np_kushen', buys: ['herb', 'potion'],
      stock: [['pot_hp', 10, 6], ['pot_ft', 12, 4], ['antidote', 8, 4], ['poison_oil', 12, 3], ['stove', 45, 1]] },
    dy_board: { place: 'duyin', type: 'board', name: '破曉募兵處', npc: 'np_han', faction: 'dawn' },
    dy_tower: { place: 'duyin', type: 'tower', name: '關樓', npc: 'np_ding' },
    px_drill: { place: 'poxiao', type: 'drill', name: '校場', npc: 'np_huo', faction: 'dawn' },
    px_quarter: { place: 'poxiao', type: 'smith', name: '軍需帳', npc: 'np_suanpan', faction: 'dawn', buys: ['beast', 'tag'],
      stock: [['blade_short', 28], ['buckler', 17], ['helm', 29], ['leather', 32], ['pot_hp', 9, 4], ['ration', 5, 6]] },
    px_medic: { place: 'poxiao', type: 'medic', name: '傷兵帳', npc: 'np_wen', faction: 'dawn' },
    px_board: { place: 'poxiao', type: 'board', name: '軍令牌', npc: 'np_xiaoman', faction: 'dawn' },
    yz_tea: { place: 'yizhan', type: 'tea', name: '茶攤', npc: 'np_zhang' },
    yz_peddler: { place: 'yizhan', type: 'market', name: '天星行商', npc: 'np_ma', faction: 'star', buys: 'all', buyMult: 0.9, rotate: 5,
      pool: [['pot_ft', 13, 2], ['antidote', 9, 2], ['poison_oil', 13, 2], ['tea', 2, 4], ['bread', 3, 6], ['salt', 5, 4], ['yam', 7, 4], ['incense', 1, 3], ['bag_travel', 52], ['boots', 15], ['offblade', 24], ['ring', 30, 'blue'], ['amulet', 50, 'blue'], ['belt_wide', 30]],
      // DEV-CAMP：柴與火折子是行商的常備貨，不進輪換池（不吃 S.rng，不改輪換抽籤）
      // FIX-SURV：金創藥水從輪換池改成常備（11 兩、每天 3 瓶）；兇名唯一買得到藥水的店（數值抽查 1129 問題 4 的建議）
      fixed: [['wood', 1, 10], ['tinder', 2, 5], ['pot_hp', 11, 3]] },
    // DEV-BAL2（數值抽查 1129 問題 4）：借宿 6 兩一夜，睡法照破曉營通鋪；不看善惡段、不看通緝（LAW.refuse 不擋 bone）
    sg_tent: { place: 'shigu', type: 'bone', name: '撿骨師的棚子', npc: 'np_bone', buys: ['tag', 'relic'], gamble: 3, lodge: 6 },
    yc_nest: { place: 'yachao', type: 'crow', name: '鴉巢', npc: 'np_chiya', faction: 'crow' },
  };
  // 物品類別（給專門店的收購規則用）
  const ITEM_CLASS = {
    herb_zx: 'herb', leaf_qx: 'herb', vine_du: 'herb', blood_moss: 'herb', leech_gland: 'herb',
    pot_hp: 'potion', pot_ft: 'potion', poison_oil: 'potion', antidote: 'potion',
    ore_fe: 'ore', ore_cu: 'ore', ore_xs: 'ore', bog_iron: 'ore', pig_iron: 'ore',
    hide: 'beast', hide_fine: 'beast', meat: 'beast', beast_core: 'beast', smoked: 'beast',
    dogtag: 'tag', bone_relic: 'relic',
  };
  // NPC：頭像 ic＝npc id；fig＝站在平面圖上的小人；codex＝閒談會給的見聞錄條目（依序）
  const NPCS = {
    np_qian: { name: '錢四海', title: '天星分號掌櫃' }, np_liu: { name: '柳三娘', title: '老窯客棧老闆' },
    np_baizhu: { name: '白朮', title: '回春藥鋪藥師', codex: ['c_bloodrain'] }, np_shigan: { name: '石敢', title: '鐵匠' },
    np_zhou: { name: '周里正', title: '里正', codex: ['c_warlord'] }, np_yabo: { name: '啞伯', title: '窯神廟祝' },
    np_jia: { name: '賈掌櫃', title: '天星商會大掌櫃', codex: ['c_star'] }, np_ge: { name: '老葛', title: '酒保', codex: ['c_army'] },
    np_yan: { name: '嚴鐵娘', title: '軍械匠' }, np_kushen: { name: '苦參', title: '遊方郎中', codex: ['c_qiqing'] },
    np_han: { name: '韓厲', title: '破曉軍團百夫長', codex: ['c_dawn'] }, np_ding: { name: '丁老七', title: '守關老卒', codex: ['c_night'] },
    np_huo: { name: '霍青', title: '破曉營教頭' }, np_suanpan: { name: '算盤', title: '軍需官' },
    np_wen: { name: '溫姑', title: '破曉醫官', codex: ['c_mist'] }, np_xiaoman: { name: '小滿', title: '傳令兵' },
    np_zhang: { name: '駝背張', title: '茶攤老闆' }, np_ma: { name: '馬六', title: '天星行商' },
    np_bone: { name: '撿骨師', title: '', codex: ['c_bonepicker'] }, np_chiya: { name: '赤鴉', title: '鴉首', codex: ['c_crow', 'c_chiya'] },
    np_pijiang: { name: '皮匠', title: '皮匠鋪' }, np_lietou: { name: '獵頭', title: '山獵盟獵棚' }, // DEV-HUNT
    np_aman: { name: '阿滿', title: '賣傳聞的乞兒', fig: 'fig_child', act: 'rumor' },
    np_story: { name: '灰窯說書人', title: '', fig: 'fig_elder', codex: ['c_geo', 'c_gods'] },
    np_miner: { name: '老礦工', title: '', fig: 'fig_man', codex: ['c_fall'] },
    np_refugee: { name: '難民婦人', title: '尋人難民', fig: 'fig_woman', quest: 'b_refugee', codex: ['c_kiln'] },
    np_wounded: { name: '傷兵', title: '破曉軍團', fig: 'fig_soldier', codex: ['c_army'] },
    np_recruit: { name: '新兵', title: '破曉軍團', fig: 'fig_soldier' },
  };

  // ---------- 三大勢力與聲望門檻 ----------
  // ---------- 勢力與聲望門檻 ----------
  // 勢力會越來越多：reveal＝讀到這條見聞才知道有這個勢力；how＝怎麼漲聲望（介面說明用）
  const FACTIONS = {
    dawn: { name: '破曉軍團', g: '曉', ic: 'f_dawn', desc: '冒險者、傭兵與亡國殘兵的聯合武裝，在各地建據點護民。', how: '完成委託、擊退獸潮、清空地城、上繳軍牌、資助巡邏', perks: [[10, '校場肯教〈破陣〉'], [20, '委託報酬 +15%']] },
    star: { name: '天星商會', g: '星', ic: 'f_star', desc: '天裂前就幾乎壟斷大陸經濟的金融帝國，災變後仍有辦法把貨運到。', how: '在天星商號與行商買賣、完成送貨、付費鑑定', perks: [[10, '商號九五折'], [25, '可買精工大囊、鑑定半價']] },
    crow: { name: '鴉衛', g: '鴉', ic: 'f_crow', desc: '人數極少的情報組織，專門調查天裂之後的異象。', how: '向鴉首回報見聞、查證傳聞', perks: [[6, '鴉首肯替你辨傳聞'], [14, '傳授〈鴉影〉']] },
    warlord: { name: '鎮西將軍府', g: '將', reveal: 'c_warlord', desc: '當年護民的人，三年後在官道上收稅。灰窯原名義上歸他們管。', how: '（下一版開放）', perks: [] },
    cult: { name: '拜裂教', g: '裂', reveal: 'c_cult', desc: '他們拜的不是神，是裂口。沉淵祭窟的供桌是新的。', how: '（下一版開放）', perks: [] },
  };

  // ---------- 探查：每個地點固定幾樣發現，依序找到 ----------
  // kind: lore 見聞（codex）／cache 藏物（items、silver、eq）／point 新採集點／node 新地點／fight 遭遇
  const EXPLORE = {
    huiyao: [{ id: 'e_hy1', kind: 'lore', codex: 'c_night' }, { id: 'e_hy2', kind: 'cache', items: [['ore_cu', 1], ['bread', 1]], silver: 8 }, { id: 'e_hy3', kind: 'lore', codex: 'c_army' }],
    yizhan: [{ id: 'e_yz1', kind: 'lore', codex: 'c_star' }, { id: 'e_yz2', kind: 'cache', items: [['salt', 2]] }, { id: 'e_yz3', kind: 'fight', enemy: ['deserter'], items: [['dogtag', 1]] }],
    duyin: [{ id: 'e_dy1', kind: 'lore', codex: 'c_duyin' }, { id: 'e_dy2', kind: 'lore', codex: 'c_mist' }, { id: 'e_dy3', kind: 'cache', items: [['pot_hp', 1]], silver: 15 }],
    poxiao: [{ id: 'e_px1', kind: 'lore', codex: 'c_dawn' }, { id: 'e_px2', kind: 'lore', codex: 'c_warlord' }, { id: 'e_px3', kind: 'cache', items: [['ration', 2], ['pot_hp', 1]] }],
    chakou: [{ id: 'e_ck1', kind: 'lore', codex: 'c_gods' }, { id: 'e_ck2', kind: 'node', node: 'yachao' }, { id: 'e_ck3', kind: 'cache', items: [['bread', 2]], silver: 12 }],
    qingwu: [{ id: 'e_qw1', kind: 'point', point: { id: 'x1', kind: 'herb', item: 'vine_du', max: 2, x: 390, y: 210, label: '毒藤' } }, { id: 'e_qw2', kind: 'lore', codex: 'c_bloodrain' }, { id: 'e_qw3', kind: 'cache', items: [['herb_zx', 3], ['leaf_qx', 2]] }],
    guyao: [{ id: 'e_gy1', kind: 'lore', codex: 'c_kiln' }, { id: 'e_gy2', kind: 'cache', silver: 18, eq: 'blue' }, { id: 'e_gy3', kind: 'lore', codex: 'c_sanshi' }],
    kugu: [{ id: 'e_kg1', kind: 'point', point: { id: 'x1', kind: 'track', enemy: 'boar', max: 1, x: 540, y: 300, label: '鹿徑' } }, { id: 'e_kg2', kind: 'lore', codex: 'c_beasts' }, { id: 'e_kg3', kind: 'cache', items: [['hide_fine', 1], ['ration', 1]] }],
    chishi: [{ id: 'e_cs1', kind: 'point', point: { id: 'x1', kind: 'ore', item: 'ore_cu', max: 2, x: 450, y: 270, label: '支坑' } }, { id: 'e_cs2', kind: 'lore', codex: 'c_fall' }, { id: 'e_cs3', kind: 'cache', items: [['ore_xs', 1]] }],
    fuzhao: [{ id: 'e_fz1', kind: 'lore', codex: 'c_swamp' }, { id: 'e_fz2', kind: 'node', node: 'guzhong' }, { id: 'e_fz3', kind: 'point', point: { id: 'x1', kind: 'ore', item: 'bog_iron', max: 2, x: 430, y: 180, label: '鏽脈' } }],
    jiku: [{ id: 'e_jk1', kind: 'lore', codex: 'c_sacrifice' }, { id: 'e_jk2', kind: 'cache', items: [['pot_ft', 1]], silver: 22 }, { id: 'e_jk3', kind: 'lore', codex: 'c_cult' }],
    shigu: [{ id: 'e_sg1', kind: 'lore', codex: 'c_bonepicker' }, { id: 'e_sg2', kind: 'cache', items: [['dogtag', 2]] }],
    liekou: [{ id: 'e_lk1', kind: 'lore', codex: 'c_rift' }, { id: 'e_lk2', kind: 'lore', codex: 'c_mingmen' }, { id: 'e_lk3', kind: 'cache', items: [['bone_relic', 1], ['blood_moss', 2]] }],
    yachao: [{ id: 'e_yc1', kind: 'lore', codex: 'c_crow' }],
    guzhong: [{ id: 'e_gz1', kind: 'lore', codex: 'c_tomb' }, { id: 'e_gz2', kind: 'cache', silver: 30, eq: 'rare' }],
  };
  const CODEX_CATS = ['天裂', '勢力', '地理', '人物', '異象'];

  // ---------- 委託（城鎮任務板）：固定懸賞＋每日生成 ----------
  // 固定懸賞：開局即接灰髯狼；清窟為長期懸賞（無期限）；giver＝由路人給、不上板
  const BOUNTIES = [
    { id: 'b_wolf', town: 'huiyao', g: '狼', title: '灰髯狼 ×3', kind: 'kill', enemy: 'wolf', need: 3, reward: 40, start: true },
    { id: 'b_guyao', town: 'huiyao', g: '窯', title: '古窯清理', kind: 'clear', dungeon: 'guyao', need: 1, reward: 60 },
    { id: 'b_jiku', town: 'duyin', g: '巫', title: '祭窟巫祝', kind: 'clear', dungeon: 'jiku', need: 1, reward: 150 },
    { id: 'b_liekou', town: 'poxiao', g: '裂', title: '裂口殘影', kind: 'clear', dungeon: 'liekou', need: 1, reward: 320 },
    { id: 'b_refugee', town: 'duyin', g: '牌', title: '丈夫的軍牌', kind: 'collect', item: 'dogtag', need: 1, reward: 20, giver: 'np_refugee' },
  ];
  // 每日生成的委託模板：有委託板的地點每天補到 3 張
  const QUEST_GEN = {
    perTown: 3,
    kinds: { huiyao: { collect: 45, kill: 35, deliver: 20 }, duyin: { collect: 45, kill: 35, deliver: 20 }, poxiao: { kill: 100 } },
    collect: { days: 3, pool: [['herb_zx', 4], ['leaf_qx', 3], ['vine_du', 2], ['hide', 3], ['meat', 3], ['ore_fe', 2], ['ore_cu', 2], ['bog_iron', 2], ['leech_gland', 2]] },
    kill: { days: 4, pool: [['wolf', 2, 26], ['wolf', 3, 38], ['boar', 1, 22], ['boar', 2, 40], ['bug', 2, 16], ['leech', 2, 34], ['deserter', 1, 30], ['bogcorpse', 1, 44]] },
    where: { wolf: '枯骨獸徑・青霧藥林', boar: '枯骨獸徑', bug: '青霧藥林', leech: '腐骨沼', deserter: '野徑岔口', bogcorpse: '腐骨沼' },
    // 剿匪委託（SPEC-01 §4.9）延後到第 4 期匪窩（v0.5 18:19）；第一批不出剿匪單
    deliver: { days: 2, reward: 24, deposit: 10 },
  };

  // ---------- 傳聞：3 題材 × 5 真相 ----------
  // 真相：true 屬實易取／guard 有人盤踞／strong 強敵鎮守／gone 已被取走／bait 根本是餌
  const RUMOR = {
    cost: 5, max: 3, days: 4, decay: 0.2,
    truth: { true: 30, guard: 25, strong: 15, gone: 15, bait: 15 },
    kinds: {
      cache: { name: '秘寶', nodes: ['guyao', 'jiku', 'chishi', 'kugu', 'chakou', 'fuzhao'], text: ['聽說{n}一帶有人埋了一口箱子，還沒人去挖。', '有個老卒說，{n}的石縫裡藏著前人的行囊。'] },
      vein: { name: '富脈', nodes: ['chishi', 'qingwu', 'fuzhao'], text: ['{n}崩出一段新脈，成色極好。', '採藥人說{n}深處長了一片沒人動過的好東西。'] },
      beast: { name: '異獸', nodes: ['kugu', 'qingwu', 'fuzhao'], text: ['{n}出了一頭赤鬃的異獸，皮毛值大錢。', '獵戶們在傳，{n}有東西把狼群都趕跑了。'] },
    },
    // 探聞 25：聽傳聞時多一句判斷
    hint: {
      true: '說的人神色篤定，細節對得上。',
      guard: '說的人壓低了聲音：「不只我一個知道。」',
      strong: '說的人自己不敢去，講到一半就打住了。',
      gone: '這消息在客棧裡已經傳了好一陣子。',
      bait: '說這話的人眼神閃爍，還一直打量你的行囊。',
    },
    // 追蹤 25：到現場先看痕跡
    trace: {
      true: '四下沒有新的足跡，草葉上的露水還在。',
      guard: '地上有好幾個人的腳印，還有熄掉不久的火堆。',
      strong: '樹幹上有巨大的爪痕，地上的腳印只有一行。',
      gone: '土被翻過，腳印已經乾硬，有人早來過了。',
      bait: '草叢被刻意踩平，兩側有人蹲伏過的痕跡。',
    },
  };

  // ---------- 世界事件：獸潮 ----------
  const TIDE = { towns: ['huiyao', 'duyin'], first: [3, 4], gap: [5, 7], days: 2, need: 4, reward: 50, potMult: 1.5, hurtDays: 2 };
  // 歇息起床（SPEC-TIME v0.4 §11 B1）：起床＝min(max(現在+minH, 下一個 wakeMin), 現在+maxH)；maxH 13 為建議值、未經模擬（Q-T7 乙）
  // SPEC-TIME 7.1b 險級分檔：路程險級門檻（半開區間；比較前 risk 先封頂 0.85、再 half-up 取三位）→ 低／中／高／極高
  const TIME = {
    RISK_CUTS: [0.15, 0.35, 0.60], RISK_TIERS: ['低', '中', '高', '極高'],
    // SPEC-TIME 2.2 夜暗度 w（清晨 05–08 0.25／白天 08–17 0／黃昏 17–20 0.5／黑夜 1.0）與 3.1 天候遇險倍率 wxRisk
    DARK: { dawn: 0.25, day: 0, dusk: 0.5, night: 1 },
    // DEV-WX（SPEC-WX 第 1 節）：新四種天況（陰、大雨、大霧、大雪）的遇險倍率；原四種不動
    WX_RISK: { clear: 1, rain: 1.1, fog: 1.2, snow: 1.15, overcast: 1, downpour: 1.25, heavyfog: 1.35, blizzard: 1.3 },
    // SPEC-TIME 7.2 腳程檔：M 取兩位小數後 ≥1.00 輕快、≥0.67 平常、≥0.50 沉重、其餘蹣跚
    PACE_CUTS: [1.00, 0.67, 0.50], PACE_NAMES: ['輕快', '平常', '沉重', '蹣跚'],
    // SPEC-01 4.9 長期委託軟期限：報酬 <100 兩 30 日、≥100 兩 60 日；聲望門檻（不跌破）
    LONGQUEST: { cut: 100, short: 30, long: 60, repFloors: [20, 10, 0] },
    // ===== DEV-TIME（SPEC-TIME v0.5 第 2–8 節）：以下常數全部照規格初值，本包不調 =====
    // 2.1 曆法：S.t 為自開局起算的整數分鐘
    DAY_MIN: 1440, DAY_START: 480, SEASON_DAYS: 30, YEAR_DAYS: 120,
    // 2.2 四時段（半開區間、寫死、四季不變）
    PHASES: [{ id: 'dawn', from: 300, to: 480 }, { id: 'day', from: 480, to: 1020 }, { id: 'dusk', from: 1020, to: 1200 }, { id: 'night', from: 1200, to: 300 }],
    // 3.2 天候：天候日 05:00 起算；權重依 晴→雨→霧→雪 累加（每列和 100）；霧只到 10:00
    // DEV-WX（SPEC-WX 第 1 節）：天況 8 種，權重依 晴→陰→雨→大雨→霧→大霧→雪→大雪 累加（每列和 100）。
    // 新四種各從原本四種分出一部分（陰←晴、大雨←雨、大霧←霧、大雪←雪），所以一季下雨、下雪的總天數不變。
    // SPEC-TIME 原值（晴／雨／霧／雪）：春 50／35／15／0、夏 65／30／5／0、秋 55／20／25／0、冬 45／0／15／40
    WX_ORDER: ['clear', 'overcast', 'rain', 'downpour', 'fog', 'heavyfog', 'snow', 'blizzard'],
    WX_WEIGHT: [[35, 15, 28, 7, 11, 4, 0, 0], [50, 15, 21, 9, 4, 1, 0, 0], [40, 15, 16, 4, 17, 8, 0, 0], [30, 15, 0, 0, 11, 4, 30, 10]],
    WX_DAY_START: 300, FOG_END: 600,
    // 3.1 雪的速度倍率（進入腳程 M；官道懲罰為野外的一半）
    // DEV-WX：大雨 ×0.85／×0.925、大霧 ×0.85／×1.0、大雪 ×0.7／×0.85（SPEC-WX 第 1 節）
    WX_SPEED: { snow: { wild: 0.85, road: 0.925 }, downpour: { wild: 0.85, road: 0.925 }, heavyfog: { wild: 0.85, road: 1 }, blizzard: { wild: 0.7, road: 0.85 } },
    // 4 季節：寒意基準 S、糧耗倍率；換季過渡為每季第 26–30 日
    SEASON_COLD: [0, -2, 1, 3], EVE_DAY: 26, // FOOD_MULT 搬到 js/season_data.js（D.SEASON.FOOD_MULT，載入時引用回這裡）
    // 6.4 寒意：時段 P、天候 W、緩解（每小時）；禦寒點數上限 4（裝備數值歸 SPEC-SEASON）
    COLD: { PHASE: { dawn: 1, day: -1, dusk: 0, night: 2 }, WX: { clear: 0, rain: 1, fog: 0, snow: 2, overcast: 0, downpour: 2, heavyfog: 0, blizzard: 4 },
      // DEV-WX：新天況的營火緩解比照所分出的原天況（陰、大霧同晴霧 −4；大雨、大雪同雨雪 −2）
      RELIEF: { town: -3, indoor: -6, camp: { clear: -4, fog: -4, rain: -2, snow: -2, overcast: -4, heavyfog: -4, downpour: -2, blizzard: -2 } }, WARM_MAX: 4,
      // DEV-BAL2（2026-11-29，數值抽查 1129 問題 3）：野外速率下限 0 → −2（白天在外面能慢慢退寒，每小時最多退 2）
      OUT_FLOOR: -2 },
    // 6.4 營火燃燒時數：DEV-CAMP 起改由柴數計算（SPEC-CAMP 4.2，見 CAMP.BURN），原固定 8／4 小時的 FIRE_DUR 已移除
    // 6.5 生命結算：自然回復、三項扣血（每小時）與合計上限
    REGEN: 1, DRAIN: { food: 3, fat: 2, cold90: 1, cold100: 3, cap: 6 },
    // 7.1 露宿遇險：0.12 + (0.25 − 0.12) × mean(w)
    CAMP_RISK: { lo: 0.12, hi: 0.25 },
    // 7.2 等待（waitUntil）：最短 30 分、最長 12 小時
    WAIT: { min: 30, max: 720 },
    // 8.1 營業時間（分鐘，[開, 關)）；表上沒有的 type 視為 24 小時（inn／medic／shrine／tower 等）；建築 hours 欄位可覆寫
    HOURS: { market: [420, 1200], apoth: [420, 1200], smith: [420, 1200], tea: [300, 1200], board: [480, 1020], drill: [300, 1200] },
    SHOP_WARN: 30,
    // 6.2／Q3：熱湯 +30 → +35（價格不變）；10.2：熱湯寒意 −15
    SOUP: { food: 35, cold: -15 },
  };
  // SPEC-TIME 6.1：三條生存條的警示階段（UI 與日誌共用同一份）。
  // food 由好到壞：值 ≥ from（open:true 為 > from）即落在該階；fat／cold 由好到壞：值 < to 即落在該階。
  // fx 只列寒意的新效果（speed 速度倍率、hit 命中加減、noRegen 停止自然回復、drain 每小時扣血、fatMult 疲累累積倍率）；
  // 飽食與疲累的效果沿用 game.js 現況寫法（數值相同），這裡只列出供對照。
  // 假設：凍斃（100）沿用凍僵的速度與命中懲罰（規格表只寫扣血；取較保守者，見 DEV-TIME 回報）。
  const SURVIVAL_STAGES = {
    food: [
      { id: 'full', name: '充足', from: 30, color: '' },
      { id: 'hungry', name: '餓了', from: 20, color: 'yellow', fx: { noRegen: true } },
      { id: 'starving', name: '飢餓', from: 0, open: true, color: 'orange', fx: { noRegen: true, hit: -0.05 } },
      { id: 'out', name: '斷糧', from: -Infinity, color: 'red', fx: { noRegen: true, hit: -0.05, drain: 3 } },
    ],
    fat: [
      { id: 'awake', name: '清醒', to: 60, color: '' },
      { id: 'tired', name: '累了', to: 80, color: 'yellow', fx: {} },
      { id: 'weary', name: '疲憊', to: 100, color: 'orange', fx: { speed: 0.85, hit: -0.15 } },
      { id: 'spent', name: '力竭', to: Infinity, color: 'red', fx: { speed: 0.85, hit: -0.15, drain: 2 } },
    ],
    cold: [
      { id: 'warm', name: '暖和', to: 30, color: '', fx: {} },
      { id: 'chilly', name: '發冷', to: 60, color: 'yellow', fx: { fatMult: 1.2 } },
      { id: 'shiver', name: '寒顫', to: 90, color: 'orange', fx: { fatMult: 1.2, speed: 0.9, hit: -0.10, noRegen: true } },
      { id: 'numb', name: '凍僵', to: 100, color: 'red', fx: { fatMult: 1.2, speed: 0.8, hit: -0.15, noRegen: true, drain: 1 } },
      { id: 'frozen', name: '凍斃', to: Infinity, color: 'red', blink: true, fx: { fatMult: 1.2, speed: 0.8, hit: -0.15, noRegen: true, drain: 3 } },
    ],
  };
  // SPEC-TIME 9.3：曆法事件資料格式（十二神祭、地方祭、獸潮共用）。十二神祭只留 4 筆空殼：
  // 神位已填；dayOfSeason／startMin／durationH 為 null（場次歸 SPEC-SEASON），所以目前不會觸發。
  const CAL_EVENTS = [
    { id: 'fest_12_spring', kind: 'festival', season: 0, dayOfSeason: null, startMin: null, durationH: null, name: '十二神祭・春', gods: ['yin', 'mao', 'chen'], hooks: [] },
    { id: 'fest_12_summer', kind: 'festival', season: 1, dayOfSeason: null, startMin: null, durationH: null, name: '十二神祭・夏', gods: ['si', 'wu', 'wei'], hooks: [] },
    { id: 'fest_12_autumn', kind: 'festival', season: 2, dayOfSeason: null, startMin: null, durationH: null, name: '十二神祭・秋', gods: ['shen', 'you', 'xu'], hooks: [] },
    { id: 'fest_12_winter', kind: 'festival', season: 3, dayOfSeason: null, startMin: null, durationH: null, name: '十二神祭・冬', gods: ['hai', 'zi', 'chou'], hooks: [] },
  ];
  // SPEC-TIME 第 13 節：時間骨幹的顯示字串全部集中在這裡（暫定名，待 LOC）。全程不用「時辰」。
  const TIME_STR = {
    phase: { dawn: '清晨', day: '白天', dusk: '黃昏', night: '黑夜' },
    weather: { clear: '晴', rain: '雨', fog: '霧', snow: '雪', overcast: '陰', downpour: '大雨', heavyfog: '大霧', blizzard: '大雪' },
    stat: { food: '飽食', fat: '疲累', cold: '寒意' },
    cause: { cold: '凍死荒野', food: '餓死荒野', fat: '力竭倒地' },
    stamp: '{date}・第 {day} 日・{phase} {clock}',
    clockTip: '{stamp}・天候 {weather}',
    stageUp: '{stat}到了「{stage}」。', stageDown: '{stat}回到「{stage}」。',
    closed: '打烊', open: '開門', closedTag: '打烊・{time} 開門', closedLine: '{name}打烊了，{time} 開門。', soon: '{names}快打烊了。',
    fireOut: '營火熄了。',
    seasonEve: '再過五天就入{next}了。', winterEve: '再過五天就入冬了，該囤些乾糧、想想怎麼禦寒。',
    wildCap: '{phase}・{weather}', dangerUp: '，遇險上升。',
    enRoute: '{from}往{to}的途中',
    deathWarn: '照這樣下去，約 {h} 小時內會死。再按一次才動身。',
    coldHint: '寒意：野外天冷、夜裡更冷；進城、進屋、守著營火會退',
    soupSub: '{cost} 兩・飽食 +{food}・寒意 {cold}',
  };
  // ===== DEV-WX 天候加深（SPEC-WX v0.1：風、連日天象、預先知道、遮蔽） =====
  // 標記：〔規格〕＝SPEC-WX 給的初值；〔初值〕＝規格沒給、本包自取的保守值（未驗算，見 tools/wx_stats.js 的統計）。
  // 所有隨機都由存檔種子＋天候日決定（js/time.js 的純函式），不吃 S.rng、不存檔；只有「會不會出事」（迷路、雷擊、野火…）
  // 這種結果才在發生的當下擲 S.rng，而且只在那種天候裡擲，平常天氣不多吃亂數。
  const WX = {
    // 第 1 節：陰天隔天下雨的機率較高〔初值〕：前一天（抽到的）是陰 → 今天降水四種的權重 ×1.5；
    // 其餘日子降水權重 ×k、多出或少掉的給晴，k＝(1 − 0.15×1.5)／0.85，使一季的降水期望天數與權重表完全相同（陰在四季都是 15）
    OVERCAST_RAIN: 1.5, PRECIP: ['rain', 'downpour', 'snow', 'blizzard'],
    OVERCAST_SUMMER_DAY: -1, // 〔規格〕陰：夏季白天寒意 −1
    SNOWPACK: { wild: 0.85, road: 0.925 }, // 〔規格〕大雪隔天積雪、行走仍慢一日；倍率比照雪〔初值〕
    // 第 2 節 風
    WIND: {
      NAMES: ['無風', '有風', '大風', '狂風'],
      LEVEL_W: [[40, 35, 20, 5], [55, 30, 12, 3], [35, 35, 22, 8], [30, 35, 25, 10]], // 〔規格〕春夏秋冬
      DIRS: ['E', 'S', 'W', 'N'], DIR_NAMES: { E: '東', S: '南', W: '西', N: '北' },
      // 〔初值〕風向權重（東、南、西、北）：夏季多南風、冬季多北風、秋冬西風較多。紅霧潮的次數由這張表決定（見 EVENTS.redmist）
      DIR_W: [[24, 22, 36, 18], [25, 45, 18, 12], [22, 15, 30, 33], [14, 8, 22, 56]],
      COLD: [0, 1, 2, 3], // 〔規格〕寒意加成
      BURN: [1, 1, 0.75, 0.5], // 〔規格〕每根柴燒多久的倍率
      BOW: [0, -0.05, -0.15, -0.30], // 〔規格〕弓弩命中
      LIGHT_H: [0, 0, 0.5, 0.5], // 〔規格〕大風生火多 0.5 小時；狂風（有遮蔽才生得起來）同 0.5〔初值〕
      NO_FIRE: 3, // 〔規格〕狂風沒有遮蔽生不起火
      HIGH_FROM: 2, HIGH_COLD: 1, // 〔初值〕高處（WILDS.high）大風以上寒意再 +1
      GALE_WILD_RISK: 1.15, // 〔初值〕狂風：野徑有落枝、落石，含野徑的路線遇險 ×1.15
    },
    // 大霧：弓弩難中、野徑可能迷路（多花 1–2 小時）
    HEAVYFOG: { BOW: -0.15, LOST_P: 0.3, LOST_H: [1, 2] }, // 〔初值〕
    // 戰鬥：雨天（雨、大雨）淬毒油與火攻類效果打折〔初值 ×0.5〕；火攻目前沒有招式，倍率先留給之後的包（G.wxFxMult('fire')）
    RAIN_FX: { oil: 0.5, fire: 0.5 }, RAIN_KINDS: ['rain', 'downpour'],
    // 露宿：大雨、大雪、狂風且沒有遮蔽 → 回復 ×0.5、風險 ×1.5；颶風來襲沒有天然遮蔽 → 風險 ×3（白天約 0.36、黑夜 0.75，「很可能出事」）；鋪蓋回復 ×1.25〔初值〕
    // DEV-BAL1：TYPHOON_RISK 5 → 3（數值抽查 1129 問題 5：×5 早已封頂 0.85，困在野外的兩晚幾乎必遇夜警）
    CAMP: { HARSH_REC: 0.5, HARSH_RISK: 1.5, TYPHOON_RISK: 3, BEDROLL_REC: 1.25, TARP_H: 0.5 },
    // 濕柴〔初值〕：拿濕柴生火多 0.5 小時；添進火裡只燒四分之三；在燒著的營火邊每待 1 小時烤乾 2 根
    // DEV-BAL1：BURN 0.5 → 0.75（數值抽查 1129 問題 2：雪夜濕柴 16 根 → 11 根，仍比乾柴難）
    WET_WOOD: { LIGHT_H: 0.5, BURN: 0.75, DRY_PER_H: 2 },
    // 店鋪：颶風來襲 14:00、大雪 17:00 提早關門〔初值〕；24 小時的客棧、傷兵帳、神廟、關樓不受影響
    EARLY_CLOSE: { typhoon: 840, blizzard: 1020 },
    // 路人變少〔初值〕：街上的無名路人 ×倍率（颶風來襲全躲起來）
    CROWD: { typhoon: 0, downpour: 0.5, blizzard: 0.5, heavyfog: 0.6, rain: 0.8, snow: 0.8 },
    // 城況（走 SPEC-01 既有的 P* 目標修正與稅收倍率；K_REG 0.1，所以 P* −10 ≈ 當日繁榮 −1）〔初值，保守〕
    TOWN: { BAD: ['downpour', 'blizzard'], BAD_P: -3, TYPHOON_P: -10, TYPHOON_TAX: 0.85 },
    // 潛行與被看見〔初值〕：只提供倍率查詢（G.stealthMult／SHL_TIME.stealthMult），不改任何現有判定
    STEALTH: { heavyfog: 0.6, downpour: 0.75, night: 0.7 },
    // 第 4 節 預先知道：看天色依野營熟練；鴉巢問未來 3 日〔初值：鴉衛聲望 8、3 兩〕；老人的話偶爾不準〔初值〕
    SKY: { TOMORROW: 25, OMEN: 50, DUSK: 1020, XP: 1 },
    CROW: { rep: 8, cost: 3, days: 3 },
    OMEN_TALK: { npcs: ['np_zhang', 'np_liu', 'np_ge', 'np_miner'], miss: 0.15, falseAlarm: 0.04 },
    // 第 3 節 連日天象〔初值〕：from／to＝一年第幾個天候日（0 起算；夏＝30–59、秋＝60–89、冬＝90–119），
    // count＝一年出現 0、1、2 次的機率；omen／strike／after＝前兆、來襲、過後各幾天（strike 為 [最少, 最多]）
    EVENTS: {
      typhoon: { from: 45, to: 75, count: [0.3, 0.5, 0.2], omen: 1, strike: [1, 2], after: 2 }, // 夏季後半到秋季前半，一年 0–2 次〔規格〕
      cold: { from: 90, to: 120, count: [0.2, 0.6, 0.2], omen: 1, strike: [3, 3], after: 2 }, // 冬，3 日〔規格〕
      thunder: { from: 30, to: 60, count: [0.4, 0.6], omen: 1, strike: [5, 5], after: 1 }, // 夏，5 日〔規格〕
      drought: { from: 30, to: 60, count: [0.45, 0.55], omen: 1, strike: [4, 6], after: 2 }, // 夏，4–6 日〔規格〕
      // 灰窯原連續 2 日以上西風（有風以上）：第 1 個西風日是前兆、之後每個西風日來襲，風一轉向就結束〔規格〕
      // DEV-BAL1（數值抽查 1129 問題 6）：一年最多 4 次（以來襲第 1 天所在的年算，超過的那幾段西風不起紅霧）、
      // 每次來襲最多 3 天（第 4 個西風日起改算過後，過後 2 日從封頂的最後一天算起）
      redmist: { omen: 1, after: 2, maxPerYear: 4, maxStrike: 3 },
    },
    ORDER: ['typhoon', 'cold', 'thunder', 'drought'], // 排程先後（先排的優先，後排的不得重疊；兩件之間至少隔 1 日）
    NO_EVENT_BEFORE: 5, // 〔初值〕開局前 5 個天候日不起連日天象
    // 颶風：來襲時官道很慢很險、野徑可以冒險走（更慢）；過後斷路、倒木、藥叢打壞、城況、傷患、動態地點〔初值〕
    // DEV-BAL1（數值抽查 1129 問題 5）：來襲時野徑由封死改成可走，腳程再 ×WILD_SPEED 0.6、遇險同官道 ×WALK_RISK 1.6
    TYPHOON: { ROAD_SPEED: 0.7, WILD_SPEED: 0.6, WALK_RISK: 1.6, HERB: -1, WOOD_MULT: 2, WOOD_DAYS: 3, BLOCK_DAYS: 2, CLEAR_H: 3, CLEAR_FAT: 12, RUIN_P: 0.35, VEIN_P: 0.4, BRIDGE_P: 0.3, PATIENTS: [2, 4] },
    // 可能被颶風擋住的野徑（兩端都還有別的路可繞；不含通往隱藏地點與死路的邊）。清路要站在路段的「荒野」那一端
    BLOCK_EDGES: [['chakou', 'qingwu'], ['qingwu', 'kugu'], ['chishi', 'kugu'], ['chakou', 'chishi'], ['chishi', 'fuzhao']],
    // 寒流：寒意全面 +2、夜裡再 +1〔規格〕；風向北、至少有風〔初值〕
    COLDWAVE: { ADD: 2, NIGHT: 1, WIND_MIN: 1 },
    // 熱旱：疲累累積 ×1.15、飽食消耗 ×1.15（白天）、藥叢 −1；林地生火 6% 燒起來（逃：生命 −4～8、火滅）；過後第一場雨隔日藥叢加倍〔初值〕
    DROUGHT: { FAT: 1.15, FOOD: 1.15, HERB: -1, FIRE_P: 0.06, FIRE_DMG: [4, 8], RAIN_WITHIN: 15 },
    // 雷雨季：午後 14:00 起 2–3 小時雷陣雨（天況算大雨）；空曠處（WILDS.exposed）每小時 3% 被雷打到、生命 −8～16〔初值〕
    THUNDER: { FROM: 840, HOURS: [2, 3], STRIKE_P: 0.03, DMG: [8, 16] },
    // 紅霧潮：西側地點每待 4 小時侵蝕 +1、紅霧妖出沒（夜警與遇險有 40% 換成紅霧妖）、裂口每層侵蝕再 +1；
    // 過後 2 日枯骨獸徑多出血苔叢（2 份）；有機率露出「遺跡／裂隙」〔初值〕
    REDMIST: { WEST: ['kugu', 'shigu', 'liekou'], CORRUPT_H: 4, WRAITH_P: 0.4, DELVE_EXTRA: 1, MOSS: { at: 'kugu', max: 2, x: 540, y: 230 }, RIFT_P: 0.25 },
    // 雨後隔日藥叢 +1〔初值〕
    RAIN_HERB: 1,
  };
  // DEV-WX 顯示字串（暫名，待本地化）。颱風在畫面上先叫「颶風」（SPEC-WX 第 8 節題 3 乙）：名稱只寫在 kinds.typhoon 這一處，
  // 其他句子用 {kind} 代入，本地化要改名只改這一格。
  const WX_STR = {
    kinds: { typhoon: '颶風', cold: '寒流', drought: '熱旱', thunder: '雷雨季', redmist: '紅霧潮' },
    phase: { omen: '前兆', strike: '來襲', after: '過後' },
    evTag: '{kind}{phase}', storm: '雷陣雨',
    windTip: '風：{name}{dir}（寒意 +{cold}、每根柴燒 ×{burn}、弓弩命中 {bow}）',
    windShort: '{name}', windDir: '{dir}風',
    sky: '看天色', skyTip: '不花時間。野營 25 起傍晚看得出明天的天況，50 起再看得出風級與連日天象的前兆',
    skyNow: '抬頭看天：現在{weather}，{wind}。',
    skyLow: '你看不出明天會怎樣。（野營 {lv}／25）',
    skyEarly: '天色還早，要到傍晚才看得準明天。',
    skyTomorrow: '看雲腳：明天{cat}。', skyCat: { dry: '不會下', rain: '會下雨', snow: '會下雪' },
    skyWind: '風勢：明天{wind}。',
    skyOmen: { typhoon: '悶熱無風，雲走得怪，鳥獸亂竄——{kind}要來了。', cold: '風向轉北，天色發青——{kind}要來了。', drought: '一絲雲也沒有，地氣發燙——{kind}要來了。', thunder: '雲堆得又高又黑——{kind}要來了，這幾天午後會打雷。', redmist: '西邊天色發紅——{kind}要往這邊漫。' },
    skyStrike: '{kind}正在頭上。', skyNone: '看不出有什麼大變天。',
    omenTalk: {
      typhoon: '我這膝蓋一痛就要變天。悶成這樣，鳥都往山裡飛——明天怕是有{kind}，別往野地去。',
      cold: '風轉北了，天色發青。明天起要冷上好幾天，柴跟乾糧多備些。',
      drought: '好些天沒見一片雲。明天起怕是要乾上一陣，水要帶足，林子裡別亂生火。',
      thunder: '午後的雲堆得老高。這幾天下午要打雷，別往空曠處站。',
      redmist: '西邊天色發紅了，破曉營加了哨。紅霧要往東漫，西邊少去。',
    },
    crowSvc: '問天候', crowSub: '{cost} 兩・未來 {days} 日・鴉衛聲望 {rep}', crowNeed: '鴉首：「天上的事，不說給生人聽。」（鴉衛聲望 {rep}）',
    crowHead: '鴉首攤開一張被翻爛的皇曆：', crowDay: '{d}：{weather}，{wind}{ev}。',
    noFireWind: '狂風颳得火苗立不住，沒有遮蔽生不起火。', noFireRain: '大雨澆得柴都濕透，沒有遮蔽生不起火。', noFireTyphoon: '{kind}當頭，只有天然的遮蔽處才生得起火。',
    noFireShort: { wind: '狂風生不起火', rain: '大雨生不起火', typhoon: '{kind}生不起火' },
    doused: '雨把營火澆熄了。', tarpUp: '搭起油布棚（{h} 小時）。', wetWood: '雨雪天撿的柴是濕的。', dried: '火邊烤乾了 {n} 根濕柴。',
    lost: '大霧裡走岔了路，多繞了 {h} 小時。', lightning: '一道雷劈在附近，你被震倒在地，生命 −{d}。', wildfire: '火星引燃了乾透的林子！你連滾帶爬逃出來，生命 −{d}，營火也沒了。',
    blocked: '{a}到{b}的野徑被倒木與土石擋住了（{n} 日）。', clear: '清路', clearSub: '{h} 小時・疲 +{fat}', cleared: '花了 {h} 小時，把通往{b}的路清開了。',
    shopsEarly: '{kind}來了，店家提早收攤。', blizzardEarly: '大雪封門，店家提早收攤。',
    townWarn: { typhoon: '{kind}來襲：店家 14:00 收攤，路人都躲起來了；野徑走得動也是拿命在賭。', blizzard: '大雪：店家 17:00 收攤。', cold: '寒流：出城格外冷，柴與驅寒湯搶手。', redmist: '紅霧潮：西邊的地點侵蝕加快，紅霧妖出沒。' },
    wildWarn: { typhoon: '{kind}來襲：沒有天然遮蔽生不起火，露宿很可能出事；野徑能走，但又慢又險。', redmist: '紅霧潮：在這裡每待 4 小時侵蝕 +1，夜裡紅霧妖出沒。' },
    phaseLog: { omen: '天色有變：{kind}的前兆。', strike: '{kind}來了。', after: '{kind}過去了。' },
    stormWild: '{kind}正在頭上，野徑又慢又險（腳程 ×{spd}、遇險 ×{risk}）。這是在冒險，再按一次才動身。', // DEV-BAL1
    corrupt: '紅霧漫過來，侵蝕 +{n}。', snowpack: '昨夜大雪，積雪未化',
  };
  const SLEEP = { wakeMin: 8 * 60, minH: 6, maxH: 13 };
  // ===== 兩鎮循環（SPEC-01 v0.4 §3、§4；單一來源，DEV-02） =====
  // 標記沿用規格：〔LW〕living-world、〔新〕規格補值、〔既有〕現況。數字全部照 SPEC-01 v0.4，未經本包調整。
  const WORLD = {
    TOWNS: ['huiyao', 'duyin'],
    // §3.1 起手／§4.5 基準（P_base、O_base、G0＝Gnom）
    START: { huiyao: { P: 50, T: 200, O: 55, Gnom: 1 }, duyin: { P: 45, T: 300, O: 60, Gnom: 2 } },
    BASE: { huiyao: { P_base: 50, O_base: 55, G0: 1 }, duyin: { P_base: 45, O_base: 60, G0: 2 } },
    // §4.1 驅動與回歸
    K_REG: 0.10, DAY_CAP: 3, P_MIN: 15, P_CAP: 80, P_HIGH: 70, P_HIGH_MULT: 0.5, PNOISE: 1,
    // §4.2 目標值係數
    P_OF_O: 0.40, O_OF_P: 0.20, O_OF_B: 0.20, O_PER_G: 10, B_REF: 30, O_MEAN: 57.5, P_MEAN: 47.5,
    // §4.3 軍費、稅、財庫（K_TAX v0.3 值）
    UPKEEP: [0, 15, 40, 90], K_TAX: { huiyao: 0.56, duyin: 1.45 }, TAX_O0: 0.6, TAX_O1: 0.004, TAX_CUT_MULT: 0.8,
    TRADE_TAX: 0.05, T_CAP_DAYS: 90, REMIT_LOG_GAP: 10,
    // §4.4 欠餉與求援
    RESCUE_DEBT: 3, RESCUE_UPKEEP_DAYS: 6, RESCUE_TAX_CUT: 10, RESCUE_CD: 20,
    // §4.6（只留資料，資助與巡邏所的玩家行動屬 DEV-04）
    PATROL: [0, 5, 9, 12], F_CAP: 500,
    // §4.6 資助巡邏（DEV-04；玩家行動見 game.js aidPatrol）：單位 50／100／200 兩；破曉聲望 +N/100，每日合計 ≤ 3。巡邏所購買不在第一批（16:46 裁決第 5 項）
    AID_UNITS: [50, 100, 200], AID_REP_PER: 0.01, AID_REP_DAY: 3,
    // §4.7 獸潮連動（DEV-04）：自衛擊退機率、獸潮日／受創日／擊退日的 P、O 變動、受創天數、目標鎮權重
    P_DEF: [0, 0.30, 0.55, 0.80], TIDE_DAY: { p: -2, o: -1 }, HURT_DAY: { p: -2, o: -1 }, REPEL: { p: 3, o: 2 },
    HURT_DAYS_G2: 1, TIDE_W_O: 80, TIDE_W_SPAN: 20,
    // §4.8 斷路幫（DEV-04）：擊殺劫匪、人手回補、crewCap、據點被端；§5.6 B* 係數
    KILL_B: 2.5, KILL_CREW: 0.5, CREW_MAX: 6, CREW_PERIOD: 5, CREW_CAP_O: 40, CREW_CAP: [6, 4], WIPE_REP: 2,
    B_OF_O: 0.5, B_OF_P: 0.2, B_HIGH_O: 80, B_HIGH_K: 0.5, B_PER_CREW: 5, CREW_REF: 4,
    // §4.9 傳聞「有人盤踞」權重 ×min(crew, 4)/4；查探時 crew < 1 視為「已被取走」
    GUARD_CREW_FULL: 4,
    // §3.2 區域起手
    REGION0: { B: 30, crew: 4, crewCtr: 0, crewWiped: false },
    // §4.8 遇險率的治安／匪勢修正 R 與封頂（封頂在所有乘項之後做一次）
    R_ROAD: { kO: 0.015, lo: 0.5, hi: 1.5 }, R_WILD: { kB: 0.012, kO: 0.010, lo: 0.5, hi: 1.8 }, RISK_CAP: 0.85,
    // §4.10 S_pub＝P_DETECT(O, Geff)/0.57
    S_PUB: { a: 0.25, kO: 0.004, kG: 0.10, lo: 0.15, hi: 0.95, norm: 0.57 },
    // §7.1 簡報換算門檻（只給 brief 用，畫面屬 DEV-05）
    TREND_EPS: 0.5, TIGHT_DAYS: 3, WHY_BANDIT_B: 35,
    // §7.1／§7.6／§11 駐軍四檔顯示名（列名仍「駐軍」）：0 無、1 自衛隊、2 巡邏隊、3 守備（v0.4，mumi 16:10）
    GARRISON_NAMES: ['無', '自衛隊', '巡邏隊', '守備'],
    // §3.2／§5.10 難民棚起手（只存欄位；§5.10 規則無人認領，本包不結算）
    REFUGEE0: { camp: 60, inTotal: 0, settledTotal: 0, soldTotal: 0, soldToday: 0, soldYday: 0 },
  };

  // ===== 題材文字表（DEV-05；可替換資料檔） =====
  // 假設：分檔檔名與切點待 mumi（製作人 16:46 裁決第 1 項）；本包先集中放在這一處，ui.js 只讀這張表，不寫死句子。
  // 來源：city.* ＝ docs/loc/city-status-copy-v0.1.csv（字串 key 照 CSV）；map.* ＝ UI-02/wording-map-commission.md §1；
  //       quest.* ＝ wording-map §2；腳程懸浮＝mumi 原句（16:29 拍板、16:46 裁決第 1 項）。駐軍四檔名在 WORLD.GARRISON_NAMES（DEV-02），不在此重複。
  // {名稱} 為代入欄位，名稱對齊 brief 欄位（SPEC-01 §7.6）。
  const TEXT = {
    // 荒野、地城標頭的地點險級標籤：單獨當標籤用的「險」改寫成「風險」（製作人 11-29；檔位字不變）
    siteRisk: '風險 {tier}',
    city: {
      title: '城況', collapse: '收合',
      label: { prosperity: '繁榮', order: '治安', treasury: '財庫', garrison: '駐軍', bandit: '匪勢' },
      // §7.1 換算：值 < 上界即落在該檔（最後一檔上界 Infinity）
      prosperity: [[25, '荒涼'], [40, '冷清'], [60, '平常'], [75, '熱鬧'], [Infinity, '繁華']],
      order: [[25, '混亂'], [45, '不安'], [65, '尚可'], [85, '安穩'], [Infinity, '太平']],
      bandit: [[15, '絕跡'], [35, '零星'], [60, '猖獗'], [Infinity, '橫行']],
      trend: { up: '較昨日升', down: '較昨日降', flat: '與昨日持平' },
      delta: { up: '較昨日+{N}', down: '較昨日−{N}', flat: '與昨日持平' },
      arrow: { up: '↑', down: '↓', flat: '' },
      treasury: { debt: '欠餉', full: '滿庫', tight: '吃緊', ok: '足餉' },
      treasuryIn: '今日收入{treasuryIn}兩', treasuryOut: '今日支出{treasuryOut}兩', treasuryNet: '今日淨額{treasuryNet}兩',
      treasuryAmount: '現額{T}兩', taxcut: '稅收抽成，餘{taxCutDays}天',
      rescue: '已求援，得銀{rescueAmt}兩',
      garrisonAid: '資助加派中，餘{aidDaysLeft}天', garrisonDebt: '欠餉，降一檔',
      why: {
        WHY_TIDE: '繁榮{trend}，因獸潮壓境', WHY_HURT: '繁榮{trend}，因獸潮過後鎮上受創', WHY_REPEL: '繁榮{trend}，因擊退獸潮',
        WHY_DEBT: '繁榮{trend}，因欠餉，駐軍降一檔', WHY_BANDIT: '繁榮{trend}，因匪勢{bandit}', WHY_RENLU: '繁榮{trend}，因難民被販走',
        WHY_AID: '繁榮{trend}，因資助巡邏加派駐軍', WHY_ORDER_UP: '繁榮{trend}，因治安轉好', WHY_ORDER_DOWN: '繁榮{trend}，因治安轉差',
        WHY_REVERT: '繁榮{trend}，因市面回穩', WHY_NONE: '繁榮{trend}，因市面小起落',
      },
      // 交易稅率顯示（SPEC-01 §4.3 5%；草稿 UI-02-02 展開末行）。數字由 WORLD.TRADE_TAX 代入
      tradeTax: '交易稅 {pct}%',
      // 假設：第一次日結（00:00）之前 brief 還是空的；SPEC 未定這時要顯示什麼，本包不自行補算，只顯示這兩句
      // dev05-strings 1a／1b（本地化 17:50）：第一次日結（00:00）前的狀態字與說明
      pendingTier: '尚無消息', pending: '過了午夜才有各鎮消息',
      // 出城路險（SPEC-TIME 7.1b briefDanger；dev05-strings 3a／3b）
      danger: '出城路險', dangerHint: '出城最險那條路的險級，隨時段和天候變',
      // 原本放在鎮上說明列的兩句（沿用原文，只搬位置到平面圖頂端警示條，對照 UI-02-03）
      hurt: '獸潮過後一片狼藉：貨架剩一半、客棧漲價。', tide: '獸潮期間，藥水漲價五成。',
      toggleHint: '點開看收支、駐軍與匪勢',
    },
    // 地圖趕路（底列與圖上氣泡同一套詞；wording-map §1）
    map: {
      hours: '路程', food: '飽食', fat: '疲累', risk: '風險', speed: '腳程',
      hoursVal: '{hours} 小時', foodVal: '−{food}', fatVal: '+{fat}', speedVal: '{pace} ×{mult}',
      bubble1: '路程 {hours} 小時・飽食 −{food}', bubble2: '疲累 +{fat}・風險 {riskName}',
      // 懸浮說明：腳程為 mumi 原句；其餘四句為 wording-map §1 擬案（路程一句把「時辰」改「時數」，見 PR 說明）
      hint: {
        hours: '這次出發會耗掉的時間，依路線與目前腳程算出',
        food: '趕路會消耗飽食，過低時生命不再回復',
        fat: '趕路會累積疲累，過高時命中與腳程都會變慢',
        risk: '這條路遇襲機會的高低，夜間、負重過高或走野徑時較易遇險',
        speed: '趕路速度受負重、裝備與疲累影響',
      },
    },
    // 鎮衙委託單（wording-map §2）
    quest: {
      target: '目標', reward: '報酬', whereHere: '送到此地交付', whereBring: '帶回此地交付', due: '時限', risk: '風險',
      rewardVal: '{reward} 兩', depositVal: '・押金 {deposit} 兩',
      dueLong: '長期', dueToday: '今日截止', dueLeft: '剩 {n} 天',
      riskVal: '{level}', riskNone: '未定',
      failDeadline: '逾期則撕榜', failDeposit: '逾期押金沒收', failNone: '失敗罰則未定',
      take: '揭榜', deliver: '交付', claimed: '已交付', delivering: '送達', progress: '進度 {a}/{b}',
      dueLongLeft: '長期・剩 {n} 天', failLong: '逾期撕榜，破曉聲望 −1',
      // 1727 第 3 項腳註原文（數字與「張」之間不留空白，句尾不加句號）
      foot: '每天補滿3張，過期撕榜，完成提高破曉聲望',
    },
    // 客棧／通鋪（dev05-strings 2a／2b）：{wake} 由 G.wakeLabel() 代入（與實際起床同一個 wakeTime）
    inn: {
      sleep: '睡到 {wake}', sleepNext: '睡到明日 {wake}', sleepHint: '睡到早上 08:00，至少 6 小時、最多 13 小時',
    },
  };

  // ---------- 方子 ----------
  // 只剩烹食（只要營火，SPEC-CAMP 4.4）。藥方（圖譜）自 DEV-CRAFT 起改成條件式，搬到 js/craft_data.js 的 SKILLS.yao.recipes
  // mat／n 只留給舊介面相容（單一材料的方子）；新程式一律讀 mats
  const RECIPES = [
    { id: 'r_ra', kind: 'cook', out: 'ration', g: '乾', name: '烤肉乾糧', eff: '食 +35', mats: { meat: 1 }, mat: 'meat', n: 1, fireOnly: true, h: 1 },
  ];
  // SPEC-CAMP 第 2–4 節數值（全部是規格初值，本包不調）
  const CAMP = {
    // 2.1 設施藥爐：這幾種建築（回春藥鋪、渡陰關藥攤＝apoth；破曉營傷兵帳＝medic），營業中可用、不收錢
    STOVE_BLD: ['apoth', 'medic'],
    // 2.2 投料格數與 2.4 試方：DEV-CRAFT 起由藥爐品級決定（js/craft_data.js 的 stations），試方改成藥性合成
    // 3 撿柴：1 小時、疲累 +3；數量依地點 wood 欄（多＝林地 3–5、中＝一般野地 2–3、少＝礦坑沼地 0–1，均勻抽）
    GATHER: { h: 1, fat: 3, yield: { 多: [3, 5], 中: [2, 3], 少: [0, 1] } },
    // 4.1 生火：柴 ×2＋火折子 ×1、1 小時；野營 10 以上可鑽木取火（不耗火折子、多 0.5 小時）
    LIGHT: { wood: 2, tinder: 1, h: 1, drillLv: 10, drillH: 0.5 },
    // 4.2 每根柴燒多久（以放進去當下的天候算）、一堆火最多蓄 12 小時
    // DEV-WX：新天況比照所分出的原天況（陰、大霧 2；大雨、大雪 1）；風另乘 D.WX.WIND.BURN
    BURN: { clear: 2, fog: 2, rain: 1, snow: 1, overcast: 2, heavyfog: 2, downpour: 1, blizzard: 1 }, CAP_H: 12,
    // 4.3 露宿：沒火疲累回復減半。
    // FIX-SURV：露宿睡到天亮——起床在下一個 05:00（清晨），最少睡 6 小時；05:00 還在 12 小時以後（白天打盹）就照舊睡 8 小時。
    // 原本固定 8 小時：傍晚 17:00 紮營會在 01:00、20:00 紮營會在 04:00 醒來，摸黑受凍（數值抽查 1129 問題 9 第 2 點）
    SLEEP_H: 8, NOFIRE_REC: 0.5, WAKE: 300, SLEEP_MIN: 6, SLEEP_MAX: 12,
    // 3 城鎮的客棧賣柴（1 兩 1 根；貨架店另見 BUILDINGS stock）
    INN_WOOD: 1,
  };
  // SPEC-CAMP 的顯示字串（暫名，待 LOC）
  const CAMP_STR = {
    needStove: '煉藥要藥爐', needFire: '行腳藥爐要有燒著的營火才能用', stoveShut: '藥爐跟著店打烊了',
    noStoveHint: '沒帶行腳藥爐就回城鎮用藥鋪、藥攤或傷兵帳的藥爐',
    fireLeft: '營火・還能燒 {h} 小時', fireLow: '營火・快熄了', fireNone: '營火位',
    shortWood: '火撐不到天亮（還差 {n} 根柴）', shortAgain: '再按一次照睡。',
    // FIX-SURV：露宿睡到天亮，按鈕與懸浮寫起床時刻
    sleepTo: '睡到 {wake}', sleepTip: '睡到 {wake}（{h} 小時），疲累回復，有夜警', sleepTipDark: '沒有火也能睡到 {wake}：疲累回復減半，寒意整晚照野外算',
  };

  // ---------- 旅途事件（野徑） ----------
  const EVENTS = [
    { id: 'herbs', title: '稀有藥叢', text: '崖邊長著一片罕見藥叢，崖下碎石鬆動。',
      opts: [{ k: 'pick', label: '攀崖採摘', note: '採集檢定' }, { k: 'leave', label: '繞過', note: '無代價' }] },
    { id: 'bandit', title: '劫匪攔路', text: '兩旁林中竄出一名劫匪，刀口指著你的行囊。',
      opts: [{ k: 'pay', label: '交出買路錢', note: '銀兩 −15' }, { k: 'talk', label: '開口周旋', note: '說服檢定' }, { k: 'fight', label: '迎戰', note: '入戰' }, { k: 'drop', label: '丟下最重的貨逃跑', note: '失去 1 格' }] },
    { id: 'tracks', title: '異獸蹤跡', text: '泥地上有新鮮的大型獸跡，往林子深處去。',
      opts: [{ k: 'hunt', label: '追蹤', note: '狩獵・入戰' }, { k: 'detour', label: '繞路', note: '耗時 +1 小時' }] },
    { id: 'stele', title: '路旁古碑', text: '半埋土中的古碑，刻著行路人的口訣。',
      opts: [{ k: 'study', label: '參悟', note: '耗時 1 小時・腳力' }, { k: 'leave', label: '離開', note: '無代價' }] },
    { id: 'mine', title: '崩塌古礦', text: '山壁崩開一道舊礦口，隱約可見礦脈。',
      opts: [{ k: 'dig', label: '冒險搜刮', note: '採集檢定' }, { k: 'leave', label: '離開', note: '無代價' }] },
  ];

  // ---------- 素質（7 項，基準 10） ----------
  const ATTRS = [
    { id: 'ti', g: '體', name: '體魄', desc: '生命上限、負重基礎。帶動：負重、重甲、野營。' },
    { id: 'li', g: '膂', name: '膂力', desc: '近戰傷害、重武器門檻。帶動：刀劍、長兵、斧錘、挖礦。' },
    { id: 'shen', g: '身', name: '身法', desc: '出手速度、閃避。帶動：閃躲、輕甲、弓弩、腳力。' },
    { id: 'ling', g: '靈', name: '靈覺', desc: '察覺埋伏、採集時的額外發現。帶動：採藥、追蹤、剝皮。' },
    { id: 'xin', g: '心', name: '心志', desc: '疲累耐受、流血抗性。帶動：盾防、拳腳。' },
    { id: 'wu', g: '悟', name: '悟性', desc: '全體熟練度成長速度。帶動：煉藥、烹食、鑑物。' },
    { id: 'kou', g: '口', name: '口才', desc: '買賣價格。帶動：議價、探聞、說服。' },
  ];

  // ---------- 熟練度（四大類 24 項；0–100；perks 的鍵＝門檻） ----------
  const PROF_GROUPS = [
    { id: 'wu', name: '武藝' }, { id: 'ye', name: '山野' }, { id: 'gong', name: '百工' }, { id: 'xing', name: '行走' },
  ];
  const PROFS = [
    { id: 'dao', grp: 'wu', attr: 'li', name: '刀劍', how: '持刀劍命中', perks: { 10: '招式〈橫斬〉', 25: '流血刀法：命中 20% 使敵流血', 30: '招式〈奪命〉' } },
    { id: 'qiang', grp: 'wu', attr: 'li', name: '長兵', how: '持槍命中', perks: { 10: '招式〈突刺〉', 25: '先制：開戰後你先出手，第一擊之後也比較快再動', 30: '招式〈掃腿〉' } },
    { id: 'fu', grp: 'wu', attr: 'li', name: '斧錘', how: '持斧錘命中', perks: { 10: '招式〈重劈〉', 25: '破甲：無視敵方護甲', 30: '招式〈震地〉' } },
    { id: 'gong', grp: 'wu', attr: 'shen', name: '弓弩', how: '持弓命中', perks: { 10: '招式〈瞄準〉', 25: '先射：開戰前免費射一箭', 30: '招式〈連珠〉' } },
    { id: 'quan', grp: 'wu', attr: 'xin', name: '拳腳', how: '空手命中', perks: { 10: '招式〈擒拿〉', 25: '卸力：空手時受傷 −15%', 30: '招式〈內勁〉' } },
    { id: 'dun', grp: 'wu', attr: 'xin', name: '盾防', how: '持盾防禦', perks: { 15: '招式〈盾擊〉', 25: '反震：防禦時回敬 2–4 傷害' } },
    { id: 'shan', grp: 'wu', attr: 'shen', name: '閃躲', how: '被攻擊', perks: { 15: '招式〈遊身〉', 25: '撤退率 +8%' } },
    { id: 'qing', grp: 'wu', attr: 'shen', name: '輕甲', how: '穿輕甲受擊', perks: { 25: '輕甲重量減半' } },
    { id: 'zhong', grp: 'wu', attr: 'ti', name: '重甲', how: '穿重甲受擊', perks: { 25: '受重擊再減 15%' } },
    { id: 'cai', grp: 'ye', attr: 'ling', name: '採藥', how: '採藥草', perks: { 25: '辨異草：25% 多得一株毒藤', 50: '40% 一次採雙份', 75: '毒蟲不侵' } },
    { id: 'kuang', grp: 'ye', attr: 'li', name: '挖礦', how: '挖礦', perks: { 25: '落石傷害減半', 50: '35% 多挖一塊' } },
    { id: 'zong', grp: 'ye', attr: 'ling', name: '追蹤', how: '追蹤獸跡', perks: { 25: '辨痕：傳聞現場可先看痕跡', 50: '伏擊：開戰時敵人還要多等一會才能出手' } },
    { id: 'bo', grp: 'ye', attr: 'ling', name: '剝皮', how: '剝皮取肉', perks: { 25: '50% 多剝一張皮', 50: '可剝出完整獸皮', 75: '可取異獸內丹' } },
    { id: 'ying', grp: 'ye', attr: 'ti', name: '野營', how: '生火、露宿', perks: { 25: '夜警機率 −40%', 50: '露宿回復 +25%' } },
    { id: 'tanyou', grp: 'ye', attr: 'ling', name: '探幽', how: '探查地點', perks: { 25: '探查落空時不會驚動野獸', 50: '探查只花半小時' } },
    { id: 'yao', grp: 'gong', attr: 'wu', name: '煉藥', how: '製藥', perks: { 25: '30% 省一份材料', 50: '25% 一爐雙產' } },
    { id: 'peng', grp: 'gong', attr: 'wu', name: '烹食', how: '烤乾糧', perks: { 25: '30% 一肉兩糧' } },
    { id: 'jian', grp: 'gong', attr: 'wu', name: '鑑物', how: '鑑定裝備', perks: { 25: '可鑑稀有', 50: '可鑑傳奇' } },
    { id: 'jiao', grp: 'xing', attr: 'shen', name: '腳力', how: '趕路', perks: { 25: '野徑遇險 −20%' } },
    { id: 'fuz', grp: 'xing', attr: 'ti', name: '負重', how: '背重趕路', perks: { 25: '常態重負的腳程懲罰減半', 50: '超載懲罰減輕' } },
    { id: 'yi', grp: 'xing', attr: 'kou', name: '議價', how: '買賣', perks: { 25: '委託報酬 +10%' } },
    { id: 'tan', grp: 'xing', attr: 'kou', name: '探聞', how: '打聽傳聞', perks: { 25: '聽傳聞時多一句判斷', 50: '打聽半價' } },
    { id: 'shuo', grp: 'xing', attr: 'kou', name: '說服', how: '事件中開口', perks: { 25: '劫匪買路錢減半' } },
    { id: 'tou', grp: 'xing', attr: 'shen', name: '偷竊', how: '下一版開放', locked: true, perks: {} },
  ];
  const WTYPE_NAMES = { dao: '刀劍', qiang: '長兵', fu: '斧錘', gong: '弓弩' };

  // ---------- 身分（DEV-01 開局平民化：出身只剩「平民」一張卡，沿用舊「流民」數值） ----------
  // 假設：內部 id 保留 'drifter'（存檔欄位 S.origin、頭像 pl_drifter 都沿用），畫面顯示「平民」。
  // 假設：卡片說明沿用舊流民說明（UI-01 草稿只畫「身分／平民」，沒有給卡片說明文字）。
  const ORIGINS = [
    { id: 'drifter', name: '平民', desc: '什麼都不會，什麼都能學。', attr: {}, prof: {}, gear: ['blade_rust', 'robe'], silver: 60 },
  ];
  // 開局取名：預設名（不在池內）與整池 60 組（姓、名），原樣取自 docs/loc/name-pool-v0.1.csv，順序與用字不改
  const NAME_DEFAULT = { sur: '沈', given: '衡' };
  // 自訂名「已有人用」清單：整名完全相同才攔（取名禁字規則定稿 v1.0 §3、§5 起始表）。
  // 固定角色全名＋稱謂詞＋遊戲名詞＋九大勢力全名（共 42 項）。正式版可由 names-final 新名欄與勢力名產出後整批替換本常數。
  const NAME_TAKEN = [
    '虞九淵', '明夷',
    '撿骨師', '傀母', '蠱母', '里正', '鴉首', '路人', '兇煞', '良民', '平民', '掌櫃', '先生', '客官',
    '守備', '紅霧', '腳程', '輕快', '平常', '沉重', '蹣跚', '鎮衙', '祭祀', '侵蝕', '破曉', '天星', '鴉衛', '拜裂', '九幽', '飲霧', '四象', '黑水', '天工', '萬神',
    // 九大勢力全名（定稿第 5 節末段；本地化 2026-11-28 18:09 裁定收入；鴉衛已在上列）
    '四象軍', '破曉軍團', '天星商會', '拜裂教', '黑水盟', '天工盟', '萬神教', '九幽殿',
  ];
  const NAME_POOL = [
    ['郝', '朔'], ['柏', '戎'], ['巢', '岩'], ['岳', '樵'], ['滕', '莽'], ['莘', '月'], ['茅', '葦'], ['紀', '谷'], ['卜', '雁'], ['芮', '秋'],
    ['祁', '禾'], ['韋', '溪'], ['岑', '苗'], ['舒', '苓'], ['管', '沐'], ['譚', '荷'], ['尹', '若'], ['宓', '芹'], ['蒲', '穗'], ['杭', '柔'],
    ['柯', '磐'], ['盧', '炭'], ['卓', '錘'], ['鈕', '魁'], ['裴', '厚'], ['井', '秀'], ['鄒', '桂'], ['竇', '香'], ['池', '蘭'], ['萬', '菊'],
    ['賀', '固'], ['常', '垣'], ['靳', '北'], ['尚', '嶺'], ['解', '戈'], ['藺', '棠'], ['尤', '晴'], ['涂', '素'], ['步', '南'], ['成', '映'],
    ['汪', '季航'], ['駱', '載行'], ['傅', '津渡'], ['盛', '車馬'], ['奚', '瀾舟'], ['鮑', '綺羅'], ['練', '晚泊'], ['邢', '繡織'], ['俞', '市南'], ['梅', '書柬'],
    ['包', '拴'], ['黎', '河'], ['史', '陌'], ['安', '麥'], ['喬', '路'], ['倪', '桃兒'], ['甘', '菜頭'], ['戴', '盼兒'], ['宋', '芋頭'], ['翁', '阿彩'],
  ];

  const SEASONS = ['春', '夏', '秋', '冬'];
  const YEAR_NAMES = ['元', '二', '三', '四', '五', '六', '七', '八', '九', '十'];

  const EQ_SLOTS = ['main', 'off', 'head', 'chest', 'gloves', 'boots', 'amulet', 'ring1', 'ring2', 'belt'];
  const SLOT_NAMES = { main: '主手', off: '副手', head: '頭盔', chest: '胸甲', gloves: '手套', boots: '靴子', amulet: '護身符', ring1: '左戒', ring2: '右戒', belt: '腰帶', bag: '背包', cart: '馬車' };
  const SLOT_GLYPH = { main: '刃', off: '盾', head: '冠', chest: '甲', gloves: '手', boots: '靴', amulet: '符', ring1: '戒', ring2: '戒', belt: '帶', bag: '囊', cart: '車' };

  return { ITEMS, SKILLS, TECHS, BASES, AFFIXES, UNIQUES, LEGENDS, RARITY, ENEMIES, NODES, EDGES, WILDS, DUNGEONS, PRICES, PLACES, BUILDINGS, ITEM_CLASS, NPCS, FACTIONS, EXPLORE, CODEX_CATS, BOUNTIES, QUEST_GEN, RUMOR, TIDE, SLEEP, TIME, WORLD, TEXT, RECIPES, CAMP, CAMP_STR, EVENTS, ATTRS, PROFS, PROF_GROUPS, WTYPE_NAMES, ORIGINS, NAME_DEFAULT, NAME_TAKEN, NAME_POOL, SEASONS, YEAR_NAMES, EQ_SLOTS, SLOT_NAMES, SLOT_GLYPH,
    SURVIVAL_STAGES, CAL_EVENTS, TIME_STR, WX, WX_STR };
})();
