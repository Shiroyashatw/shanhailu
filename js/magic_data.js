/* 《山海錄》DEV-MAGIC-a 氣與祝：資料（依據 docs/specs/SPEC-MAGIC.md v0.2 第 4、5.2–5.4、6.1、8.1、8.4、12 節）
 * 載入順序：atb.js 之後、game.js 之前（熟練度要在 game.js 建 PROF 表前推進去；每個戰鬥用的術併進 D.ATB.ACT）。
 * 加一個術＝D.SPELLS 填一筆（欄位見 5.2）；能在戰鬥用的（when.combat）自動併進行動條，W、C、耗用只寫在這裡一份。
 * DEV-MAGIC-a 做祝（zhu）；DEV-MAGIC-b 做咒（zhou）：反噬 back、反噬值 CURSE、咒法、裂骨咒、借命咒、老沼民、凝神丸。
 * DEV-MAGIC-c 做符（fu）：paper＝符紙物品；符不進 S.spells、不併進行動條（走道具）；製符的技能表在 js/craft_fu.js。
 * 霧（wu，d）、會唸咒的敵人（e）要填的欄位已留：price／perFight／only（禁術）、side.forbidden、req.corruptMin；magic.js 目前不讀它們。
 * lv＝學習門檻（師承、殘頁都要該派熟練到 lv；師承另寫 req.prof 時以它為準），也是戰外放的經驗難度；施放不看 lv（見 DEV-MAGIC-b 回報）。
 */
(function () {
  'use strict';
  const D = window.SHL_DATA;

  D.MAGIC = {
    // 4.1 氣上限 = base + 心志 + 悟性 + floor(max(祝法, 咒法) ÷ profDiv) + 裝備（基底 qi、詞綴 qi）
    QI: { base: 10, attrs: ['xin', 'wu'], profs: ['zhufa', 'zhoufa'], profDiv: 5, schools: ['zhu', 'zhou'] },
    // 4.2 回復：rest＝passTime 的 opts.rest（整段的比例按切片攤）；awakeH＝醒著每小時；wait＝戰鬥中待機
    REGEN: { bed: 1, camp: 0.5, cold: 0.3, sit: 0.25, sitXi: 1.25, sitHungry: 0.5, hungry: 20, awakeH: 0.5, wait: 2 },
    SIT: { h: 1, fat: -3, steps: 12 },                                        // 打坐 1 小時（地城 12 步）
    // 5.4 第 5 步：重擊必斷；其他 clamp(base + 傷害÷生命上限×dmgK − (心志−10)×xinK − 祝法×profK, min, max)；被斷退一半氣
    INTERRUPT: { base: 0.25, dmgK: 1.5, xinK: 0.03, profK: 0.002, min: 0.05, max: 0.9, refund: 0.5 },
    PERK: { zhufa: { cut: [15, 0.1], qi: [25, 0.8], cast: [50, 0.75] },     // 6.1：15 打斷率 −0.1；25 氣耗 ×0.8；50 吟唱與戰外步數 ×0.75
      zhoufa: { bk: [15, 0.8], back: [25, 0.5], burst: [50, 120] } },         // 6.1：15 反噬值 ×0.8；25 立刻的反噬減半；50 發作門檻 100→120
    // 5.6 咒的反噬值 S.curse.bk（0–發作門檻）：30 輕、60 重、到門檻發作（扣上限 20% 生命、留 1、回 60、得咒傷）
    //   退：醒著每小時 −5（睡著的時間照算）、睡床一夜另 −30、露宿另 −15、安神（中以上）的藥一份 −20
    //   輕：命中 −5%、疲累累積 ×1.15；重：再加生命上限 ×0.85、打坐回氣減半
    CURSE: { light: 30, heavy: 60, burst: 100, after: 60, burstHp: 0.2, decayH: 5, bed: 30, camp: 15, med: 20, medTier: 1,
      hit: -0.05, fat: 1.15, hpMul: 0.85, sit: 0.5, sick: 'zhoushang' },
    XP: { combat: 3, kill: 4, field: 2 },                                     // 6.1 經驗
    STEP: 5,                                                                  // 戰外一步＝5 分鐘（SPEC-DUN）
    GROUP: { id: 'shu', name: '術' },                                         // 熟練度第五頁（Q3 甲；學會第一個祝或咒才出現）
    LIGHT: { mul: 0.75, phases: ['dusk', 'night'] },                          // 掌燈祝：野外黃昏、夜裡趕路遇險 ×0.75
  };

  // 5.2 一筆術的欄位；fx 是 5.3 的效果積木
  D.SPELLS = {
    zhuhuo: {
      name: '祝火', g: '火', ic: 'ui_fire', school: 'zhu', lv: 0, fire: true,
      use: { qi: 8 }, cast: 60, W: 100, cd: 1, target: 'foe', act: 'spell_fire',
      // kp：規格 8.1 寫 1.2；sim_atb magic 量到祝法 50（吟唱 ×0.75）時每手 1.14–1.24 倍武人，超過 1.1 → 1.0（見 DEV-MAGIC-a 回報）
      fx: [{ k: 'dmg', base: 9, kp: 1, sure: true }, { k: 'stagger', p: 0.25, only: 'beast', bossRes: 0.5 }],
      when: { combat: true, field: { as: 'kindle', use: { qi: 3 }, steps: 1 }, notIn: ['shrine'] },
      src: [{ teach: 'np_miner', cost: 20, rank: ['yaobang', 1] }, { page: 'page_zhuhuo' }],
      side: { loud: true }, desc: '傷害 9＋術力，必中。要唸一會兒，挨打會斷。戰外：不用火折子生火（氣 3）。',
    },
    zhixue: {
      name: '止血祝', g: '血', ic: 'cf_wan_zhixue', school: 'zhu', lv: 10,
      use: { qi: 10 }, cast: 60, W: 100, cd: 2, target: 'self', act: 'spell_heal',
      fx: [{ k: 'heal', base: 12, kp: 1.2, unbleed: true }],
      when: { combat: true, field: { steps: 2 } },
      src: [{ teach: 'xuanhu', at: ['hy_apoth', 'dy_apoth', 'px_medic'], cost: 20, rank: ['xuanhu', 1] }],
      desc: '生命 12＋術力×1.2，止住流血。要唸一會兒。不算看過診。',
    },
    zhangdeng: {
      name: '掌燈祝', g: '燈', ic: 'veg_oil', school: 'zhu', lv: 0, fire: true,
      use: { qi: 6 }, target: 'self', act: 'spell_light',
      fx: [{ k: 'light', add: 2, steps: 24, steps50: 36 }],
      when: { field: { steps: 1 }, notIn: ['shrine'] },
      src: [{ teach: 'yizhuang', cost: 15 }],
      desc: '掌心一團光，照 2 小時（祝法 50 起 3 小時）。黃昏、夜裡趕路遇險 ×0.75；地城的照明 +2。',
    },
    yingui: {
      name: '引歸咒', g: '歸', ic: 'scroll', school: 'zhu', lv: 20,
      use: { qi: 25 }, target: 'self', act: 'spell_recall',
      fx: [{ k: 'recall' }],
      when: { field: { steps: 12, dungeonOnly: true } },
      src: [{ teach: 'yizhuang', cost: 60, req: { prof: 15, grudge: 0, karma: ['yi', 'good', 'normal'] } }],
      desc: '在地城裡唸一個小時，回到地面。被打斷退一半氣。',
    },
  };

  // ---------- DEV-MAGIC-b 咒（8.1、8.4、12.2）：立刻出手；付氣時扣立刻的反噬（back）、加反噬值 bk ----------
  Object.assign(D.SPELLS, {
    liegu: {
      name: '裂骨咒', g: '裂', ic: 'st_break', school: 'zhou', lv: 0,
      use: { qi: 4 }, cast: 0, W: 100, cd: 2, target: 'foe', act: 'spell_curse',
      fx: [{ k: 'dmg', base: 7, kp: 1.1, sure: true, noArmor: true }],
      back: { hp: 3, fat: 4, bk: 15 }, hitTxt: '〈{name}〉鑽進{foe}的骨頭，造成 {d} 傷害',
      when: { combat: true },
      src: [{ teach: 'fz06_1', cost: 30 }],
      desc: '傷害 7＋術力×1.1，必中、不看護甲；自傷：命 −3、疲 +4。',
    },
    jieming: {
      name: '借命咒', g: '借', ic: 'cf_wan_bu', school: 'zhou', lv: 10,
      use: { qi: 4 }, cast: 0, W: 70, cd: 4, target: 'self', act: 'spell_lend',
      fx: [{ k: 'heal', base: 25, kp: 1 }],
      back: { maxhp: -12, mins: 480, bk: 20 },
      when: { combat: true, field: { steps: 1 } },
      src: [{ teach: 'fz06_1', cost: 40 }],
      desc: '生命 25＋術力；之後 8 小時生命上限 −12。',
    },
  });

  // ---------- DEV-MAGIC-c 符（8.1、9.1）：一張符紙（paper）用一次；戰鬥中走道具（kind 'item'，W＝行動條的 item 70），不耗氣、不必會術、不給熟練 ----------
  // 符不進 S.spells、不併進 D.ATB.ACT；用法在 js/magic.js useFu；製符的技能表在 js/craft_fu.js
  Object.assign(D.SPELLS, {
    dingpo: { name: '定魄符', g: '定', ic: 'st_stagger', school: 'fu', W: 70, target: 'foe', act: 'fu_dingpo', paper: 'fu_dingpo',
      fx: [{ k: 'stagger', bossRes: 0.5 }, { k: 'break' }], when: { combat: true }, desc: '敵人失衡（首領五成穩住），打斷蓄力與吟唱。' },
    hushen: { name: '護身符', g: '護', ic: 'st_guard', school: 'fu', W: 70, target: 'self', act: 'fu_hushen', paper: 'fu_hushen',
      fx: [{ k: 'shield', beats: 3 }], when: { combat: true }, desc: '擋下 弱 10／中 16／強 24／極 32 點傷害，3 息後散掉。' },
    // 歸途符＝地城的回程卷軸 scroll_back（不另做物品；讀法在 js/dun.js，2 步）
    guitu: { name: '歸途符', g: '歸', ic: 'scroll', school: 'fu', target: 'self', act: 'fu_guitu', paper: 'scroll_back',
      fx: [{ k: 'recall' }], when: { field: { steps: 2, dungeonOnly: true } }, desc: '在地城裡念 2 步，回到地面；被碰上就斷、不消耗。' },
  });
  D.MAGIC.PAPER = { 弱: 10, 中: 16, 強: 24, 極: 32 }; // 護身符的擋量（12.2）
  if (D.ITEMS.scroll_back) Object.assign(D.ITEMS.scroll_back, { name: '歸途符', g: '歸', desc: '在地城裡念完（2 步），立刻回到外頭，這一趟拿到的都留著。念到一半被碰上就斷了，符還在。' }); // 只改顯示的字
  if (D.DUN_STR) {
    if (D.DUN_STR.btn) D.DUN_STR.btn.scroll = '讀歸途符（2 步）';
    if (D.DUN_STR.tip) D.DUN_STR.tip.scroll = '念完就回到外頭，這一趟拿到的都留著。念到一半被碰上就斷，符還在。';
    if (D.DUN_STR.log) Object.assign(D.DUN_STR.log, { scroll: '符上的字一亮，你回到了{name}外頭。', scrollBreak: '念到一半被打斷了，符還在。' });
  }

  // 行動條：戰鬥用的術併進 D.ATB.ACT（W＝後搖、use＝耗用、cast＝吟唱）；符走道具，不併
  Object.keys(D.SPELLS).forEach((id) => { const s = D.SPELLS[id]; if (s.when.combat && !s.paper) D.ATB.ACT[id] = { w: s.W, use: s.use, cast: s.cast || 0 }; });

  // 6.1 熟練度：祝法放第五頁「術」（咒法由 b 包照同樣格式推進來）
  if (!D.PROFS.find((p) => p.id === 'zhufa')) D.PROFS.push({ id: 'zhufa', grp: 'shu', attr: 'xin', name: '祝法', how: '放祝', perks: { 15: '被打斷率 −0.1', 25: '祝的氣耗 −20%', 50: '吟唱與戰外步數 ×0.75' } });
  if (!D.PROFS.find((p) => p.id === 'zhoufa')) D.PROFS.push({ id: 'zhoufa', grp: 'shu', attr: 'ling', name: '咒法', how: '放咒', perks: { 15: '反噬值 ×0.8', 25: '立刻的反噬減半', 50: '發作門檻 100→120' } });

  // SPEC-CHILD 3.5：對人的術先過 canTarget；治療類登記 care，其餘照預設 normal（不能對孩童）
  if (D.NPC && D.NPC.ACT) Object.assign(D.NPC.ACT, { spell_heal: 'care', spell_fire: 'normal', spell_light: 'normal', spell_recall: 'normal', spell_curse: 'normal', spell_lend: 'normal' }); // 咒的代價落在施術者身上，借命咒也不對孩童
  if (D.NPC && D.NPC.ACT) Object.assign(D.NPC.ACT, { fu_dingpo: 'normal', fu_hushen: 'normal', fu_guitu: 'normal' }); // DEV-MAGIC-c：第一批的符都不對人（定魄只對戰鬥中的敵人，護身、歸途對自己）

  // 9.4：骨符基底 +4 氣上限（沒有氣條的人沒差）
  if (D.BASES.amulet) D.BASES.amulet.qi = 4;

  // 8.4 殘頁（研讀＝學會；type scroll 帶 spell）
  D.ITEMS.page_zhuhuo = { name: '祝火殘頁', g: '祝', ic: 'scroll', wt: 0, stack: 1, type: 'scroll', spell: 'zhuhuo', val: 10, desc: '點擊研讀：學會祝〈祝火〉。窯工代代口傳的幾句，有人抄了下來。' };
  D.MAGIC.PAGE_DROP = { page: 'page_zhuhuo', node: 'guyao', boss: 'corpse_king', p: 0.3 };  // 亂葬古窯首領 30%

  // 9.5 凝神丸（良方；藥性安神）：一顆氣 +15，主性安神中以上＝反噬值 −20、對症咒傷。圖譜不能自己悟出，只有懸壺社社徒在藥鋪學（會祝或咒才出鈕）
  //   規格的配方「夜交藤 2、獸膽 1、副性補」湊不出補，改成夜交藤 2、石菇 1（安神 5×文火 1.25、補 2）；藥鋪不上架、也不進行情表（不動既有店的貨架與各鎮價格表），回報有列
  D.ITEMS.pill_ning = { name: '凝神丸', g: '凝', ic: 'cf_wan_anshen', wt: 1, stack: 5, type: 'use', use: { qi: 15 }, desc: '氣 +15；安神，反噬值 −20，對症咒傷。' };
  D.MAGIC.RX = { id: 'r_ning', at: ['hy_apoth', 'dy_apoth'], cost: 20, rank: ['xuanhu', 1] };
  const CD = window.SHL_CRAFT_DATA, yao = CD && CD.SKILLS && CD.SKILLS.yao;
  if (yao && !yao.recipes.find((r) => r.id === 'r_ning')) yao.recipes.push({ id: 'r_ning', grade: 'liang', name: '凝神丸', g: '凝', out: 'pill_ning', main: 'anshen', min: 5, subs: ['bu'], lead: 'honey', method: 'wen', mats: { ye_vine: 2, mush_stone: 1 }, use: { qi: 15 }, keep: true, eff: '氣 +15・反噬 −20', src: { learn: false } });

  // 學術的地方：義莊窯邊廬＝D.GRAVE.NODE（窯外墳場）的 D.GRAVE.YZ_HOURS、守墓人在（S.yard.yk02.keeper 不是 dead）

  D.MAGIC_STR = {
    qi: '氣', qiTip: '生命 {hp}/{mh}｜氣 {qi}/{qm}', noQi: '氣不足',
    learnBtn: '學{name}', learnNote: '{cost} 兩', learned: '學會了〈{name}〉。', already: '你已經會〈{name}〉了。',
    learnLack: { rank: '要{f}正式身分', prof: '要{p} {n}', grudge: '義莊對你有嫌隙', karma: '善惡要常人以上', silver: '銀兩不夠', shut: '這時候沒人' },
    pageRead: '研讀殘頁，學會了〈{name}〉。',
    chant: '你唸起〈{name}〉……', broke: '〈{name}〉被打斷了，散掉一半的氣。', wasted: '沒有對象了，〈{name}〉散掉一半的氣。',
    hit: '〈{name}〉燒中{foe}，造成 {d} 傷害', heal: '〈{name}〉：生命 +{d}', unbleed: '血止住了。', stag: '{foe}被火燎得失了平衡。', stagNo: '{foe}穩住了。',
    shrine: '火湊上去就滅了。', notHere: '這裡放不了〈{name}〉。', busy: '現在騰不出手。', dunOnly: '只能在地城裡唸。',
    kindle: '你對著柴唸了幾句，火苗竄了起來。', kindleNo: '生不了火：{why}', light: '掌心亮起一團光，能照 {h} 小時。', recall: '你唸完最後一句，眼前一花，人已經在地面上了。',
    sit: '打坐一小時，氣 +{n}。', sitNo: '這裡靜不下來。', wait: '、氣 +{n}', blocked: '護身的氣擋下了{foe}的攻擊。',
    tabNone: '（還沒學會任何術）', tabSit: '打坐', tabSitNote: '1 小時・氣 +25%', cast: '施', charTitle: '術',
    school: { zhu: '祝', fu: '符', zhou: '咒', wu: '霧' },
    // DEV-MAGIC-b 咒與反噬
    back: '〈{name}〉的反噬：{list}', backHp: '生命 −{n}', backFat: '疲累 +{n}', backMax: '{h} 小時內生命上限 {n}', bkAdd: '反噬 +{n}（{v}/{m}）',
    bkTip: '咒的反噬 {v}/{m}：{st}。醒著每小時 −5、睡床一夜另 −30、露宿另 −15、安神的藥 −20', bkNone: '還沒影響', bkLight: '咒噬・輕：命中 −5%、疲累累積 +15%', bkHeavy: '咒噬・重：命中 −5%、疲累累積 +15%、生命上限 −15%、打坐回氣減半',
    bkPeek: '反噬 +{n}（{v}→{to}，{m} 發作）', bkBurstNow: '反噬 +{n}（{v}→{m}：這一下會發作）',
    burst: '反噬發作了！生命 −{n}，反噬值回到 {after}。', medBk: '心神安定下來，反噬值 −{n}。', qiItem: '氣 +{n}。',
    // DEV-MAGIC-c 符與製符
    fuStag: '你把{name}拍在{foe}身上，{foe}一個踉蹌。', fuStagNo: '{foe}晃了一下，穩住了（{name}）。', fuShield: '{name}貼上身，一層光罩住了你（擋 {v} 點，{b} 息）。',
    fuCombat: '{name}要在戰鬥中用。', fuCopy: '你照著{name}臨摹了一張，記下符譜「{rec}」。', fuCopyLv: '{name}要在戰鬥中用；製符 {n} 起才能照著臨摹符譜。',
    fuOpen: '製符', fuOpenTip: '{st}：{n} 格・照符譜畫符', fuLearn: '學{name}符譜', fuLearnNote: '{cost} 兩・窯邊廬的守墓人教', fuLearned: '學會了符譜「{name}」。',
    fuDex: '符譜', fuDexSum: '會的符譜 {k}/{all}・認出的符性 {f}/{fa}・製符 {lv}', fuDexMats: '材料：',
    tabBk: '反噬 {v}/{m}', rxBtn: '學凝神丸', rxNote: '{cost} 兩・懸壺社的方子：氣 +15、反噬 −20', rxDone: '學會了良方「凝神丸」。',
  };
})();
