/* 《山海錄》地方好感的常數與字串（DEV-FAVOR-a；依據 docs/specs/SPEC-FAVOR.md 第 7.1 節＋第 10 節末製作人追加的委託賞金倍率）
 * 須在 js/data.js 之後載入；規則在 js/favor.js。檔名、稱呼都是暫名。 */
'use strict';

(function () {
  const D = window.SHL_DATA;
  if (!D) return;
  D.FAVOR = {
    PLACES: { huiyao: {}, duyin: {}, poxiao: { noPrice: true }, yizhan: {}, shigu: {},
              gd12: { site: 'GD-12', parent: 'huiyao' }, gd49: { site: 'GD-49', parent: 'poxiao' },
              yj15: { site: 'YJ-15', parent: 'huiyao' }, yk08: { site: 'YK-08', parent: 'huiyao' }, fz06: { site: 'FZ-06', parent: 'huiyao' },
              // DEV-WILD-c：野外分店一間一條（wild＝這一包加的）；馴獸棚、沼蠱草棚、黑攤不寫 parent＝不傳給上層鎮
              liepeng: { site: 'SJ-03', parent: 'duyin', wild: 1 }, xunshou: { site: 'SJ-06', wild: 1 }, gucao: { site: 'FZ-17', wild: 1 }, heitan: { site: 'YJ-03', wild: 1 }, yj02: { site: 'YJ-02', parent: 'huiyao', wild: 1 } },
    PARENT_SHARE: 1 / 3,
    MIN: -100, MAX: 100,
    TIERS: [['hate', -Infinity], ['cold', -49.9], ['plain', -14.9], ['known', 15], ['kin', 40], ['grace', 70]],   // 下界
    DAY_CAP: 3, DAY_CAP_PLAGUE: 4,
    DECAY: { idle: 10, every: 3, floorIfKin: 15, negEvery: 6 },
    DEED: { hold_tide: 4, clear_camp: 3, escort_done: 2, bury_corpse: 1, return_tag_kin: 3, return_item: 1, return_dogtag: 1,
            alms: 0.5, give_potion: 0.5, rescue_sold: 4, rescue_captive: 4, expose_trader: 3, expose_hs: 3,
            steal: -5, rob: -8, grave_rob: -8, assault: -8, kill_innocent: -30, evade_tax: -2, smuggle: -2,
            break_quarantine: -3, profiteer: -3 },
    SET: { massacre: -60 },
    QUEST: 1, HEAL: 1, HEAL_SEVERE: 2, EV: { s: 1, m: 2 }, NEGLECT: -1, NEGLECT_SEEN: 0.5,
    EV_OK: ['player', 'win', 'cleared', 'hunt'],   // dyn.ev.end 的 result 算「介入成功」的
    DONATE: { per: 10, gain: 1, dayCap: 2, at: { hy_board: 'huiyao', dy_tower: 'duyin' } },   // DEV-FAVOR-b：鎮衙、關樓收捐輸（錢進該鎮財庫）
    PRICE: { hate: 1.25, cold: 1.10, kin: 0.95, grace: 0.90 }, PRICE_FLOOR: 0.90,
    LODGE: { hate: 1.5, known: -1, kin: -1 }, RUMOR_COST: { known: 3 }, QUEST_ADD: { known: 1 }, QUEST_MAX: 4, QUEST_HATE: 1,
    // 製作人追加（第 10 節末）：當地委託板的賞金，承接當下定價。初值 熟面 1.05／自己人 1.10／恩人 1.15；
    // tools/sim_favor.js 第 2 項：恩人（4 張 ×1.15）每日多賺 44 兩、自己人 39 兩，超過 35 兩門檻 → 照規格「先降賞金倍率，不動張數」改成 1.02／1.04／1.06（恩人多 34 兩）
    QUEST_PAY: { hate: 0.80, cold: 0.90, known: 1.02, kin: 1.04, grace: 1.06 },
    CREDIT: { kin: 20, grace: 50, days: 10, penalty: -10 },   // DEV-FAVOR-b
    INFORM: { cold: 0.10, hate: 0.30 }, COVER: { grace: 0.5 }, INFORMER_MULT: { known: 0.5, cold: 1.5 },
    GIFT: { grace: { every: 7, item: ['bread', 2] } }, FREE_LODGE: { grace: 3 },   // DEV-FAVOR-b
    TIP: { tier: 3, gap: 3 },   // DEV-FAVOR-b 4.4：通緝到第 3 檔（賞金獵人會來）才報信；同一地方 3 日報一次
    LOG_MAX: 8,
  };
  D.FAVOR_STR = {
    tier: { hate: '仇視', cold: '冷淡', plain: '生面', known: '熟面', kin: '自己人', grace: '恩人' },
    call: { hate: '那個人', cold: '外人', plain: '客官', known: '熟客', kin: '自己人', grace: '恩公' },
    why: { quest: '交付委託', heal: '治好病人', heal_severe: '治好重症病人', ev: '幫忙平了事', decay: '久沒回來',
      hold_tide: '守住獸潮', clear_camp: '剿匪', escort_done: '護送到了', bury_corpse: '收屍', return_tag_kin: '替遺屬找回軍牌', return_item: '歸還遺物', return_dogtag: '歸還軍牌',
      alms: '施捨', give_potion: '送藥', rescue_sold: '救人', rescue_captive: '救人', expose_trader: '揭發牙行', expose_hs: '揭發黑市',
      steal: '被看見偷東西', rob: '被看見劫道', grave_rob: '被看見盜墓', assault: '被看見傷人', kill_innocent: '被看見殺人', massacre: '屠殺',
      evade_tax: '逃稅被抓', smuggle: '走私被抓', break_quarantine: '偷出疫城', profiteer: '發疫財', donate: '捐輸', creditLate: '賒帳沒還' },
    log: '{place}好感 {n}（{why}）',
    tierUp: '{place}的人現在當你是{call}。',
    note: '{place}的人當你是：{call}',
    card: '好感：{call}',
    noRumor: '{name}瞥了你一眼：「沒什麼好說的。」這裡的人不跟你說閒話。',
    inform: '有人認出你，跑去叫了巡兵。',
    informTitle: '{place}・有人告發',
    pay: '好感 ×{m}',
    tab: '地方',
    head: '每個有人住的地方各記得你多少。只算被人看見的事；正的久沒回來會慢慢淡，惡事記得久。',
    none: '還沒有變動。',
    // DEV-FAVOR-b
    credit: '掌櫃擺擺手：「先記在{place}的帳上，第 {due} 日前還就行。」（賒 {n} 兩）',
    repay: '還清了{place}的帳 {n} 兩。',
    late: '欠{place}的帳沒還，好感下降', lateTier: '欠{place}的帳沒還，好感降為{tier}',   // UIC-T1：B25d／B25c（STRINGS-UI-C）
    debt: '{place}欠帳 {n} 兩，第 {due} 日前在這裡任何一家店還清',
    donate: '捐了 {n} 兩給{place}，記進鎮上的公帳。',
    donateSub: '一次 {n} 兩，錢進鎮上的財庫；每 10 兩好感 +1（每日從捐輸來的最多 +2）',
    btn: { donate: '捐輸 {n} 兩', repay: '還帳 {n} 兩' },
    poor: '銀兩不足。',
    tip: '有人悄悄跟你說，明天有人要來找你。',
    gift: '{place}有人塞給你一包吃的：{item} ×{n}。',
    freeLodge: '主人家擺擺手：「恩公住下，不收錢。」',
  };
})();
