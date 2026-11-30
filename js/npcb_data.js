/* 《山海錄》個人關係的資料（DEV-NPC-B1；依據 docs/specs/SPEC-NPC-B.md 第 3、10.1、10.2 節；Q1–Q8 取甲）
 * D.REL：常數（只放 B1 用到的；B2、B3 的 D.LEAD 不在這一包）。D.SEATS[*].relGive：3.8 表「誰能給什麼」（不改 npc_data.js 的既有欄）。
 * 須在 js/npc_data.js 之後載入。 */
'use strict';

(function () {
  const D = window.SHL_DATA;
  if (!D || !D.SEATS) return;

  D.REL = {
    CAP: 300, FAM_MAX: 50, QING: [-5, 9], CHOU_MAX: 9, TIE_AT: 3, DAY_CAP: 3,
    TIERS: { nod: 5, known: 15, old: 30 },
    CHOU_TIER: { rift: 1, feud: 3, blood: 6 },
    SRC: { meet: [1, 10], trade: [1, 25], quest: [2, 40], comrade: [1, 30], heal: 5, save: 10, master: 5 }, // [每次, 這個來源最多累到]
    QING_SRC: { quest: 1, questSeason: 2, heal: 1, healSevere: 2, save: 3 },
    BAD: { stealSeen: [2, -10], stealCaught: [3, -15], kinKill: 6, graveSeen: [3, -10], rob: [3, -10], kidnap: 6, creditLate: [2, -10] }, // [仇, 熟識]
    DECAY: { famIdle: 30, famEvery: 20, famFloorOld: 15, chouEvery: 40, chouKeep: 6 },
    PRICE: { known: 0.97, old: 0.95, rift: 1.10, feud: 1.20, blood: 1.25 }, PRICE_FLOOR: 0.90, // 下限同 SPEC-FAVOR 4.2（不含行會）
    CREDIT: { n: 10, days: 10 }, LODGE_GAP: 3, VOUCH: 0.25, VOUCH_CAP: 0.9, JAIL_CUT: 2,
    SPEND: { lodge: 1, intro: 1, teach: 2, vouch: 1 },
    VOUCH_OWE: 1,                                  // 作保之後你欠他：花掉 1 份之外再記 −1（驗收 6：熟人＋人情 1 → −1）
    INHERIT: { fam: 0.5, qing: 0.5, chou: 1 }, INHERIT_DAYS: 60,
    INFORM: { feud: 0.30, blood: 0.50 }, INFORM_GAP: 5, REVENGE: { p: 0.25, every: 30 },
    HEAL_REAL: 0.25,
    FLAG: { dirt: 1, master: 2, saved: 4, comrade: 8, taught: 16, intro: 32, wasOld: 64 }, // 64：到過老交情（熟識淡不破 15）
    LOG_MAX: 100,
    DAWN: ['seat_dy_recruit', 'seat_px_drill', 'seat_px_quarter', 'seat_px_medic', 'seat_px_runner'],
  };

  // 3.8 灰窯原第一批：intro 引薦哪個行會、teach 教哪個行會正式階的方子、inform 通風報信的內容、vouch 作保、lodge 借宿的睡法
  const GIVE = {
    seat_hy_apoth: { intro: 'xuanhu', teach: 'xuanhu' },
    seat_dy_apoth: { intro: 'xuanhu', teach: 'xuanhu' },
    seat_px_medic: { intro: 'xuanhu', teach: 'xuanhu', lodge: 'bunk' },
    seat_hy_smith: { intro: 'honglu', teach: 'honglu' },
    seat_dy_smith: { intro: 'honglu' },
    seat_hy_miner: { intro: 'yaobang' },
    seat_hy_lizheng: { inform: 'hunter', vouch: true },
    seat_hy_clerk: { vouch: true },
    seat_dy_gate: { vouch: true, lodge: 'bunk' },
    seat_dy_recruit: { inform: 'tide', vouch: true },
    seat_dy_inn: { inform: 'crew', lodge: 'bunk' },
    seat_hy_inn: { lodge: 'bunk' },
    seat_yz_tea: { inform: 'rumor', lodge: 'nap' },
    seat_hy_shrine: { lodge: 'bunk' },
    seat_hy_story: { inform: 'rumor' },
    seat_hy_beggar: { inform: 'rumor' },
  };
  Object.keys(GIVE).forEach((id) => { if (D.SEATS[id]) D.SEATS[id].relGive = GIVE[id]; });

  D.REL_STR = {
    tab: '人情簿',
    head: '認得你的人：熟識看他跟你多熟，人情是他欠你幾份（負的是你欠他），仇是他恨你多深。只在「他本人」那裡有效。',
    tier: { none: '生人', nod: '點頭', known: '熟人', old: '老交情' },
    chou: { rift: '嫌隙', feud: '結怨', blood: '血仇' },
    mark: { known: '熟', old: '老', rift: '嫌', feud: '怨', blood: '仇' },
    k: { fam: '熟識', qing: '人情', chou: '仇' },
    why: { meet: '見面', trade: '交易', quest: '交委託', heal: '治好他的病', save: '救了他的命', comrade: '同袍點卯', master: '在他門下升階',
      steal: '偷他的店被看見', stealCaught: '偷東西被他當場抓到', kinKill: '你害了他的親人', grave: '盜他家的墳', rob: '你搶了他', kidnap: '你綁了他',
      creditLate: '賒帳沒還', decay: '久沒往來', inherit: '前人的交情', lodge: '借宿', intro: '替你引薦', teach: '教你方子', vouch: '替你作保' },
    vacant: '空缺',
    debt: '欠帳 {n} 兩（第 {due} 日前還）',
    btn: { lodge: '借宿', intro: '請他引薦', teach: '請他傳方子', repay: '還帳 {n} 兩' },
    sub: { lodge: '不收錢', lodgeSpend: '花 1 份人情', intro: '花 1 份人情・入門考驗減半', teach: '花 2 份人情' },
    log: {
      met: '{who}記得你了。',
      tier: '{who}跟你成了{tier}。',
      chou: '{who}跟你{tier}了。',
      heal: '這位病患是鎮上的{who}。他記下了這份情。',
      save: '你救下的是{who}。他說這條命欠你的。',
      credit: '{who}說：「先記帳上，十日內還。」（賒 {n} 兩，第 {due} 日前還）',
      repay: '還了{who}的帳 {n} 兩。',
      late: '{who}的帳過了期限沒還。他把帳勾了，臉色也變了。',
      lodge: '{who}讓你在他那裡睡了一夜，沒收錢。疲累清零、寒意退盡、生命 +30。',
      nap: '{who}讓你在長凳上歇了兩個小時，沒收錢。疲累 −20。',
      lodgeNo: '{who}看了你一眼：「今晚不方便。」',
      intro: '{who}答應替你在{guild}說句話：入門考驗減半。',
      teach: '{who}把「{name}」的方子傳給了你。',
      teachNone: '{who}會的方子，你都會了。',
      vouch: '{who}出面替你作保。這份情你欠下了。',
      jail: '{who}替你說了情，刑期少 {n} 日。這份情你欠下了。',
      inform: '（{who}悄悄跟你說）{text}',
      informOn: '{who}朝門外使了個眼色。巡邏的人進來了。',
      revenge: '路上有人攔住你。是{who}找來的人。',
      revengeSelf: '{who}親自帶著刀在路上等你。',
      dead: '{who}過世了。他還欠你一份情。',
      gone: '{who}搬走了。',
    },
    inform: {
      hunter: '最近有賞金獵人在打聽你。',
      tide: '明天山裡要出事，守線要徵人。',
      crew: '這兩天官道不太平。',
    },
    informTitle: '有人告發',
    revengeTitle: '仇家攔路',
    rumorNo: '{who}不肯跟你多說一句。',
  };
})();
