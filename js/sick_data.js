/* 《山海錄》生病、生吃與流浪商人的資料表（DEV-SICK；依據 docs/specs/SPEC-SICK.md v0.1 第 1–3 節；第 7 節待定題一律取 ★）
 * 標「初值」的數字照規格的手算初值；標「取值」的是規格沒寫、工程師取的值（集中在這裡，回報有列）。
 * 名稱都是暫名，待本地化。
 * 本檔在 js/data.js、js/craft_data.js 之後載入；把新物品（方子抄本）、行情、死因字串併進 SHL_DATA。
 * 規則在 js/sick.js（生病、生吃、看診）與 js/peddler.js（流浪商人）。
 */
'use strict';

window.SHL_SICK_DATA = (function () {
  // ================= 1.1 五種病 =================
  // base：達到條件時擲一次的基礎機率（初值，1.2）；腹疾的機率看 1.5 生吃表（RAW）與 DRINK、BAD_SOUP
  // cure：對症的藥性（main＝要有的性，all＝這幾種性都要在主性或副性裡；min＝最低強度，1.4）
  // fx：照圖譜的名藥裡主性不對、但規格 1.4 對照表寫明有效的，看成品的實際效果（fx 欄全部達到就算，強度用 tier）
  // light／severe：輕症、重症的影響（重症＝輕症的全部，再加 severe 的）；都經過 Time.mod 或 game.js 的掛點
  const LIST = {
    fenghan: {
      name: '風寒', g: '嚏', base: 0.30, camp: true, cure: { main: 'nuan' },
      fx: [{ fx: { cold: -25 }, tier: '中' }],
      light: { fatMult: 1.25, coldAdd: 1 }, severe: { maxHp: -0.20, pace: 0.75 },
      lightTxt: '疲累累積 +25%、寒意累積 +1／小時', severeTxt: '生命上限 −20%、腳程降一檔',
      omen: '你打了個寒顫，鼻子有點塞。', cureTxt: '暖：驅寒湯、薑做的暖藥',
    },
    fuji: {
      name: '腹疾', g: '瀉', base: 0, cure: { main: 'huadu' },
      fx: [{ fx: { cure: 1 }, tier: '弱' }, { fx: { ward: 240 }, tier: '中' }],
      light: { foodMult: 1.5, eat: 0.7 }, severe: { drain: 1, travelMax: 4 },
      lightTxt: '飽食消耗 +50%、吃東西只補七成', severeTxt: '每小時掉 1 點生命、不能趕路超過 4 小時',
      omen: '肚子咕嚕了一聲，有點不對勁。', cureTxt: '化毒：解毒丸、祛瘴丸',
    },
    zhang: {
      name: '瘴病', g: '瘴', base: 0.35, camp: true, cure: { main: 'huadu', all: ['huadu', 'liang'] },
      fx: [{ fx: { ward: 240 }, tier: '中' }],
      light: { fatCap: 15, hit: -0.05 }, severe: { corruptDay: 1, maxHp: -0.20 },
      lightTxt: '疲累上限 −15、命中 −5%', severeTxt: '每日侵蝕 +1、生命上限 −20%',
      omen: '沼氣悶在胸口，頭有點昏。', cureTxt: '化毒為主、帶涼：祛瘴丸',
    },
    nong: {
      name: '創口化膿', short: '化膿', g: '膿', base: 0.40, cure: { main: 'shengji', min: '中' },
      fx: [{ fx: { hp: 30 }, tier: '中' }, { fx: { hp: 45 }, tier: '強' }],
      // 重症掉血：規格初值每小時 1；S-3 驗算（tools/sim_sick.js s3）滿血 80 → 上限 60、不回血，1／小時只撐 2.5 日，
      // 不到「至少 3 日」的目標，調成 0.75（約 3.3 日）。不足 1 點的部分在 sick.js 逐片累積、滿 1 點才扣（生命以整數存，直接放進修正器會被四捨五入吃掉）
      light: { noRegen: true }, severe: { drain: 0.75, maxHp: -0.25 },
      lightTxt: '生命不會自然回復', severeTxt: '每小時掉 0.75 點生命、生命上限 −25%',
      omen: '傷口發燙，邊上紅了一圈。', cureTxt: '生肌（中以上）：金創藥水、回春丹',
    },
    re: {
      name: '熱症', g: '熱', base: 0.30, cure: { main: 'liang' },
      fx: [],
      light: { fatMult: 1.25, foodMult: 1.25 }, severe: { faint: 0.08 },
      lightTxt: '疲累累積 +25%、飽食消耗 +25%', severeTxt: '有時會昏倒（時間過去 2 小時）',
      omen: '日頭底下一陣眼花，汗出不來。', cureTxt: '涼：薄荷做的涼藥',
    },
    // DEV-EVT-b 第六種病（SPEC-EVT 5.1.4）：只在時疫的疫區染上（js/evt_plague.js 經 Time.mod('sick.yiZone') 回答 base；sick.js 逐片累積）
    yi: {
      name: '時疫', g: '疫', base: 0, cure: { main: 'liang', all: ['liang', 'huadu'], min: '中' }, fx: [],
      light: { fatMult: 1.25, maxHp: -0.10 }, severe: { maxHp: -0.25, drain: 0.5, travelMax: 6 },
      lightTxt: '疲累累積 +25%、生命上限 −10%', severeTxt: '生命上限 −25%、每小時掉 0.5 點生命、不能趕路超過 6 小時',
      omen: '喉嚨乾得發燙，身上起了幾點紅疹。', cureTxt: '涼為主、帶化毒（中以上）：清瘟散',
    },
    // DEV-MAGIC-b 咒傷（SPEC-MAGIC 5.6、Q2 甲）：咒的反噬值到發作門檻時直接得（js/magic.js 呼叫 SICK.give，不擲骰）；不傳染、不進時疫
    zhoushang: {
      name: '咒傷', g: '噬', base: 0, cure: { main: 'anshen', min: '中' }, fx: [],
      light: { fatMult: 1.25, coldAdd: 1 }, severe: { maxHp: -0.20 },
      lightTxt: '疲累累積 +25%、寒意累積 +1／小時', severeTxt: '生命上限 −20%',
      omen: '', cureTxt: '安神（中以上）：自己配的安神藥、凝神丸',
    },
  };
  const ORDER = ['fenghan', 'fuji', 'zhang', 'nong', 're', 'zhoushang', 'yi'];

  // ================= 1.1 得病條件（初值；規格沒寫的標取值） =================
  const COND = {
    coldStage: 30, coldH: 4,          // 寒意在「發冷」（30）以上持續 4 小時
    wetH: 3,                          // 沒有蓑衣淋雨、淋雪 3 小時
    // 淋雨的機率與次數（調整）：規格只寫風寒 30%。S-1 驗算（tools/sim_sick.js s1）住鎮的人一季平均得病 2.4 次（春），九成是淋雨；
    // 白天在外面 7 小時、下雨天就擲兩次。改成：淋雨這條每個天候日最多擲一次、機率 10%（凍那條照 30%）
    wetP: 0.10, wetOncePerDay: true,
    wetWx: ['rain', 'downpour', 'snow', 'blizzard'],
    coldWaveMul: 2,                   // 寒流期間（前兆到過後都算？取值：只算來襲）機率加倍
    swampLocs: ['fuzhao'],            // 沼地（腐骨沼）；瘴澤一帶之後加進來
    swampH: 6,                        // 停留超過 6 小時或過夜
    zhangH: [0, 6, 3], zhangFog: 1.5, // DEV-REGION2（SPEC-REGION2 第 7 節）：瘴氣濃度 1 沼邊 6 小時、2 深處 3 小時擲一次；霧天累積 ×1.5。濃度表 zhangLv 由 js/regions.js、js/sites.js 填
    woundHp: 0.4, woundH: 12,         // 戰鬥後生命低於四成，12 小時內沒用生肌／止血的藥、沒看診
    woundProps: ['shengji', 'zhixue'],
    heatH: 6,                         // 熱旱期間白天在野外活動超過 6 小時
    armorHeatH: 4,                    // 取值：夏季穿重甲趕路，累計 4 小時擲一次（規格沒寫時數）
    omenAt: 0.5,                      // 條件累積到一半時給預兆
    yiH: 8, yiWard: 0.5,              // DEV-EVT-b：在疫區每待滿 8 小時擲一次時疫（每日最多一次）；當天吃過帶「防」（use.ward）的藥 ×0.5
  };

  // ================= 1.2 抵抗（初值） =================
  const RESIST = { tiPer: 0.03, fedOk: -0.10, fedAt: 70, tiredAt: 60, hungry: 0.15, hungryAt: 30, exhaustAt: 80, campLv: 25, camp: -0.10, other: 0.10, guild: -0.10, guildRank: 1, min: 0, max: 0.95 };

  // ================= 1.3 病程（初值） =================
  const COURSE = {
    healBed: 0.40, healCamp: 0.15, healFed: 0.10, fedAt: 70, // 每天早上：客棧或營房 40%、露宿 15%；吃飽（取值：飽食 ≥70）再 +10%
    // FIX-SURV（下修不治的致死率）：轉重 30% → 20%。重症原本不會自己好，風寒的對症藥（驅寒湯）又要懸壺社藥師才學得到，等於一拖到死；
    // 改成每天早上也會減輕成輕症：客棧或營房 35%、露宿 20%，吃飽同樣 +10%；減輕後重新起算 3 日才會再轉重（tools/audit_surv.js 掃過）
    worsenDay: 3, worsen: 0.20,      // 得病 3 日還沒好，每天早上 20% 轉重
    easeBed: 0.35, easeCamp: 0.20,
    immune: 3,                       // 病好之後 3 日內不會再得同一種
    sleepWithin: 720,                // 取值：「睡過一晚」＝早上之前 12 小時內睡過（醒來時判定）
  };

  // ================= 1.4 治法（初值） =================
  const TIERS = ['弱', '中', '強', '極'];
  const DIAG = { light: 8, severe: 25, h: 0.5, at: ['apoth', 'medic'], guildMul: 0.5, guildRank: 1, seeRank: 2 }; // 看診：輕 8 兩、重 25 兩；社徒以上半價；藥師看得出「快要得病」

  // ================= 1.5 生吃（初值） =================
  // food：生吃的飽食；p：得腹疾的機率；camp：野營 25 以上減的機率；severe：直接是重症的機率（異獸肉；取值 40%）
  const RAW = {
    meat: { food: 15, p: 0.35, camp: 0.10 },
    river_fish: { food: 12, p: 0.25, camp: 0.10 },
    beast_meat: { food: 20, p: 0.50, severe: 0.40 },
    yam: { food: 12, p: 0.05 },
    ye_cai: { food: 8, p: 0.05 },
    mush_stone: { food: 10, p: 0.05 },
    ghost_mush: { food: 5, p: 0, taste: true }, // 來路不明的蕈：照它的藥性發作（等於嚐一口）
  };
  const RAW_H = 0.25;                // 取值：生吃一口花 15 分鐘（規格沒寫；吃乾糧不花時間，生吃要嚼）
  const DRINK = { p: 0.10, fat: -3, h: 0.25 }; // 喝野外沒煮過的水（取值：10%、疲累 −3、15 分鐘；只在有水的野地）
  const BAD_SOUP = 0.20;             // 吃到壞掉的湯（湯劑最後一天＝「明天就壞」；取值 20%）

  // ================= 熱症重：昏倒 =================
  const FAINT = { h: 2, phases: ['day', 'dusk'] }; // 每小時 SICK.re.severe.faint 的機率；昏倒 2 小時

  // ================= 2 流浪商人（初值） =================
  const PEDDLER = {
    pRoad: 0.15, pOther: 0.08,        // 有路通官道的地點 15%，其餘 8%
    roadLocs: ['chakou', 'fuzhao'],   // 取值：「有路通官道」＝和官道上的鎮、驛站直接相連的野外地點（岔口連灰窯與驛站、腐骨沼連灰窯）
    from: 300, to: 1200,              // 清晨到黃昏（05:00–20:00）；黑夜不在
    noWx: ['blizzard'],               // 大雪不出門
    noEv: ['typhoon', 'redmist'],     // 颶風、紅霧潮來襲時不出門
    fixed: [['wood', 10], ['tinder', 4], ['bread', 10], ['salt', 4]], // 一定有（取值：數量；乾餅 10 個＝兩天多的飯，驗收 8 的模擬看到 6 個時野外撐不到下一次遇到他）
    often: { p: 0.60, rows: [['waterskin', 1], ['pot_hp', 2], ['ginger', 4], ['tarp', 1]] }, // 多半有，各 60%；「繩與雜貨」先用油布棚代替（沒有繩這樣物品）
    rare: { p: 0.15, rows: [ // 偶爾有，各 15%、一次最多一樣
      { kind: 'herb', pool: ['snow_herb', 'red_zhi', 'mist_orchid'], n: 1 },
      { kind: 'lead', pool: ['wine', 'honey', 'veg_oil'], n: 2 },
      { kind: 'rx', pool: ['rx_r_zx', 'rx_r_zhang', 'rx_r_qh'], n: 1 },
      { kind: 'page', pool: ['gu_page'], n: 1 },
    ] },
    mark: 1.4,                         // 價錢：店價的 1.4 倍
    shopMark: 1.8,                     // 取值：店裡不賣的東西，「店價」＝灰窯行情 × 1.8（同 DEV-HEAL 藥師留貨的店裡買賣差）
    karma: { normal: 1.4, good: 1.4, yi: 1.4, bad: 1.4, xiong: 1.8, zhongrong: 2.0 }, // 2.4：善惡段的倍率（終融之後才有）
    buyMul: 0.7, buyCap: 60,           // 收購：店裡收購價的七成（取兩鎮較低的行情）；一天最多收 60 兩的貨
    rumor: { p: 0.25, at: ['inn', 'tea'] }, // 取值：茶攤、客棧每天第一次進門 25% 會提一句今天哪裡有挑擔的
  };

  // ================= 字串 =================
  const STR = {
    onset: '你病了：{name}（{sev}）。{fx}',
    worse: '{name}拖重了，轉成重症。{fx}',
    healed: '{name}好了。',
    selfHeal: '睡了一覺，{name}自己好了。',
    lighter: '{name}減輕成輕症。',
    medOk: '{med}對症：{name}{res}。',
    medHalf: '{med}對症，但藥力不夠，{name}只減輕成輕症。',
    medWeak: '{med}對症，可是藥力太弱（{name}要{need}以上）。',
    medNo: '{med}對你的病沒有用。',
    omenSee: '（你看得出來：再拖下去會得{name}。先吃對症的藥可以擋掉。）',
    blocked: '你先吃了{med}，{name}沒發作。',
    immune: '（剛好過{name}，這幾天不會再得。）',
    faint: '日頭太毒，你眼前一黑，昏倒在路邊，過了 {h} 小時才醒。',
    noTravel: '肚子絞得厲害，走不了 {h} 小時以上的路（腹疾重症）。先找地方歇著或吃藥。',
    rawEat: '你生吃了{name}，飽食 +{food}。',
    rawHint: '餓了：{list}能生吃（點行囊）', rawTip: '沒有火也能吃：生的飽得少，可能吃壞肚子（腹疾）。野營 25 以上生肉、河魚比較不會出事。',
    drink: '你掬了幾口生水喝，疲累 {fat}。',
    diagBtn: '看診', diagNone: '大夫把了把脈：「你沒病。」', diagLog: '大夫看過，開了藥：{list}當場好了（{fee} 兩）。',
    diagGuild: '（懸壺社社徒半價）', diagShut: '要在藥鋪、藥攤、傷兵帳才能看診。',
    tabName: '病', tabNone: '你還沒生過病。', tabCur: '現在的病', tabHist: '得過的病',
    sev: { light: '輕症', severe: '重症' }, sevShort: { light: '輕', severe: '重' },
    how: { plague: '在疫區染上', cold: '凍太久', wet: '淋雨淋雪', raw: '生吃{item}', drink: '喝了生水', soup: '吃到壞掉的湯', swamp: '在沼地待太久', swampNight: '在沼地過夜', wound: '傷口沒處理', heat: '熱旱天在野外曬太久', armor: '夏天穿重甲趕路', curse: '咒的反噬發作' },
    cure: { med: '吃{med}', diag: '看診', self: '自己好了', block: '先吃藥擋掉' },
    causeSick: '病重不起',
  };
  // 方子抄本（流浪商人偶爾有）：用了就學會那張圖譜。價錢（初值）：良方 30 兩
  const RX = { r_zx: 30, r_zhang: 30, r_qh: 30, r_wen: 30 }; // r_wen：清瘟散（DEV-EVT-b；疫期藥鋪賣，SPEC-EVT 5.1.5）

  return { LIST, ORDER, COND, RESIST, COURSE, TIERS, DIAG, RAW, RAW_H, DRINK, BAD_SOUP, FAINT, PEDDLER, STR, RX };
})();

// 併進 SHL_DATA：方子抄本（rx_<圖譜id>）、行情、死因
(function () {
  const D = window.SHL_DATA, K = window.SHL_SICK_DATA, CD = window.SHL_CRAFT_DATA;
  const recs = CD && CD.SKILLS && CD.SKILLS.yao ? CD.SKILLS.yao.recipes : [];
  Object.keys(K.RX).forEach((rid) => {
    const R = recs.find((r) => r.id === rid); if (!R) return;
    const id = 'rx_' + rid;
    if (!D.ITEMS[id]) D.ITEMS[id] = { name: R.name + '抄本', g: '方', ic: 'scroll', wt: 0, stack: 1, type: 'rx', rx: rid, desc: '一張抄得工整的方子：「' + R.name + '」（' + R.eff + '）。點一下讀，學會這張圖譜。' };
    ['huiyao', 'duyin'].forEach((t) => { if (D.PRICES[t] && D.PRICES[t][id] === undefined) D.PRICES[t][id] = Math.round(K.RX[rid] / 1.8); });
  });
  if (D.TIME_STR && D.TIME_STR.cause && !D.TIME_STR.cause.sick) D.TIME_STR.cause.sick = K.STR.causeSick;
})();
