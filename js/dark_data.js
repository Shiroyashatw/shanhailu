/* 《山海錄》暗路的共用引擎（DEV-DARK-a；依據 docs/specs/SPEC-DARK.md 第 3、7、9、10 節）— 資料
 * D.DARK：黑買主登記表 BUY（不屬於任何行會的黑買主；行會的 buyers 帶 at 欄的，js/dark.js 第一次用時併進來）、流向帳的衰減 FLOW、落款追查率 TRACE。
 *   本包 BUY 是空的：各條暗路的買主（鬼市暗藥、牙行、寄魂鋪、黑攤收兵器與藥、換骨暗診、馴獸棚…）由 DEV-DARK-b–e 在自己的檔補上。
 * 另外補進：D.LAW 的新記號 jun、si，新的善惡事件與罪（10.3），兩個新點 SJ-06 馴獸棚、FZ-17 沼蠱草棚（DEV-WILD-a 起不再隱藏；引薦只開收活獸、蠱母堂的價）。
 * 須在 js/black_data.js 之後（它會重寫 MARK_TYPES）、js/sites.js 之前載入。
 *
 * 一筆黑買主（3.1）：{ at 建築 id, items [物品 id]｜take 'ownArms'|'ownBrew'|'marked:o'|'any', byRid（items 比對 it.m.rid）, unsignedOnly,
 *   price 固定兩數｜{ 物品: 兩 }｜mult＋base 'apoth'|'smith'|'duyin', cap 每黑市日件數, deed 善惡事件, rule [行會, 規則 id], eye 同行檢舉率,
 *   flow 流向帳｜{ 物品: 帳 }, flowW 每件記幾件, need { blackRep, carry: [id], rank: [行會, 階], any: [need…] }, demand { B: [門檻, 倍率] } }
 */
'use strict';

(function () {
  const D = window.SHL_DATA;
  if (!D || !D.LAW) return;
  const L = D.LAW;

  D.DARK = {
    BUY: [],
    // 7.2：decay＝每幾日去掉一件（list 帳去掉最舊的一筆）；reset＝每幾日歸 0，或 'tideEnd' 獸潮結束歸 0；days＝記到期日
    // list：要留每一筆（落款追查用）的帳
    FLOW: {
      arms: { decay: 5, list: true }, heal: { decay: 3, list: true }, mh: { decay: 5 }, rj: { decay: 5 }, dc: { decay: 10 }, yh: { decay: 10 }, gu: { decay: 10 },
      core: { reset: 'tideEnd' }, jigu: { decay: 10 }, live: { decay: 10 }, si: { reset: 30 }, jun: { reset: 'tideEnd' }, tip: { days: 3 },
    },
    TRACE: 0.4,                                 // 3.3【手算】：據點被端、鎮衙清營、巡邏打贏時，每件有落款的貨各擲一次
    TRACE_W: 15,                                // 王法通緝 +15（罪 aid_bandit）
    OFF: { armsPer: 0.5, armsCap: 3, healN: 3, healB: 1, tipB: 1 },  // 7.2 匪勢目標偏移；總和照 OFF_CAP.B 封頂
    CORE_DEF: { per: 0.05, cap: 0.15 },         // 7.2 內丹：下一次獸潮守方判定 −0.05／顆，上限 −0.15
    PICK: { towns: ['duyin', 'yizhan', 'huiyao'], per: 0.15, cap: 2 },  // 7.2 蒙汗藥：扒手機率 ×(1 + 0.15 × 份數)，上限 ×2
    WATCH: 0.1,                                 // 4.6 鎮衙加派：發現率 +0.1（S.dark.watch[鎮] 由 DEV-DARK-b 寫）
    PEND_CAP: 6,                                // Q8：入會時補 min(pend, 6)
    REJOIN_DAYS: 30, REJOIN_MULT: 2,            // Q7：除名 30 日後才能回來，入門考驗量加倍；第二次除名永久不收
    GRUDGE: { days: 30, p: 0.2, killAdd: 15 },  // 5.3 記仇：30 日（遇獵手的機率、殺了延長由 DEV-DARK-d 接）
    HES_EYE: 0.5,                               // 4.3：獸巢事件選「助合獸門活捉」，山獵盟成員 0.5 被發現（公開的事）
  };

  // ================= 新記號（3.5） =================
  L.MARK_TYPES = Object.assign(L.MARK_TYPES || {}, {
    jun: { name: '破曉軍物', by: ['checkpoint', 'px_quarter', 'dy_board'], evil: 'light' },
    si: { name: '私礦料', by: ['checkpoint', 'hy_board', 'dy_tower'], evil: null, caughtOnly: true },
  });

  // ================= 新的善惡事件與罪（10.3）；值照規格，用法由各包接 =================
  Object.assign(L.DEEDS, {
    supply_renlu: { cls: 'fixed', dk: -6, heavy: true, play: '供藥給牙行（DEV-DARK）' },
    supply_kill: { cls: 'fixed', dk: -6, heavy: true, play: '供毒給寄魂鋪（DEV-DARK）' },
    aid_huangu: { cls: 'evil', base: 8, play: '賣機骨胚給換骨樓（DEV-DARK）' },
    aid_jiuyou: { cls: 'evil', base: 8, play: '賣內丹給寄魂鋪（DEV-DARK）' },
    aid_gumu: { cls: 'evil', base: 8, play: '賣毒材給沼蠱師（DEV-DARK）' },
    sell_live: { cls: 'evil', base: 8, play: '賣活獸給合獸門（DEV-DARK）' },
    sell_track: { cls: 'evil', base: 2, play: '賣獸跡給斷路幫（DEV-DARK）' },
    sell_fake: { cls: 'evil', base: 2, play: '賣假藥（DEV-DARK）' },
    embezzle: { cls: 'evil', base: 8, play: '倒賣軍需（DEV-DARK）' },
  });
  Object.assign(L.CHARGES, { aid_bandit: { wang: 15, jun: 15 }, embezzle: { wang: 50, jun: 50 } });
  Object.assign(D.LAW_STR.deed, { supply_renlu: '供藥給牙行', supply_kill: '供毒給寄魂鋪', aid_huangu: '通邪', aid_jiuyou: '通邪', aid_gumu: '通邪', sell_live: '賣活獸', sell_track: '賣獸跡', sell_fake: '賣假藥', embezzle: '倒賣軍需' });
  Object.assign(D.LAW_STR.charge, { aid_bandit: '資匪', embezzle: '倒賣軍需' });

  // ================= 兩個新點（第 6 節；SPEC-NODE 模板；DEV-WILD-a：地圖上一直看得到，S.known.xunshou／gucao 改成「被引薦過」）=================
  // 服務（svc）由 DEV-DARK-d 補；收什麼、怎麼解開在 js/dark_hunt.js（沼蠱草棚的買主在 js/route_heal.js）
  if (D.SITES) Object.assign(D.SITES, {
    'SJ-06': { id: 'xunshou', look: 'hut', ic: 'n_site_hut', pack: 'DEV-DARK', attach: { to: 'kugu' }, risk: '中',
      visit: '一圈木柵，柵裡的獸身上都有粗線縫過的疤。看棚的人不問你從哪來，只看你籠子裡裝了什麼。',
      svc: [{ type: 'market', black: 'xunshou', name: '馴獸棚', npc: { name: '看棚的', title: '合獸門' }, buys: 'all', stock: [['trap', 10, 4]], hours: [0, 1440] }] }, // DEV-DARK-d：收籠中獸（js/dark_hunt.js）；捕獸夾 10 兩（比獵棚貴）
    'FZ-17': { id: 'gucao', look: 'hut', ic: 'n_site_hut', pack: 'DEV-DARK', attach: { to: 'fuzhao' }, risk: '高',
      visit: '沼邊一座低矮的草棚，棚頂晾著一串串發黑的藤。棚裡的人戴著手套，不跟人握手。',
      svc: [{ type: 'market', black: 'gumu', name: '沼蠱草棚', npc: { name: '沼蠱師', title: '蠱母堂' }, buys: 'all', stock: [], hours: [0, 1440] }] }, // DEV-DARK-d：gucao_0，收毒藤、蛭腺（買主在 js/route_heal.js）
  });

  // ================= 字串 =================
  D.DARK_STR = {
    capFull: '{name}擺擺手：「今天收夠了，明天再來。」',
    traced: '鎮衙在匪窩裡搜出刻著你{mark}的{what}。',
    traceTitle: '落款追查',
    expel: '{name}把你除了名：{why}。{days} 天內{at}不賣東西給你。',
    ban: '{name}：「會裡交代過，不賣東西給你。」',
    rejoinWait: '{name}除名的事還沒過去，第 {d} 日以後再來。',
    rejoinNever: '{name}除過你兩次名，不會再收你。',
    grudge: '{name}的人還記著仇，不收你。',
    trialAgain: '（再入：量加倍）',
  };
})();
