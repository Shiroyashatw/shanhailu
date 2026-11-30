/* 《山海錄》DEV-GUIDE-a 引導與門路的資料（規格 docs/specs/SPEC-GUIDE.md 第 4 節）
 * D.GUIDE.WAYS：一條門路一筆（格式見 4.1）。之後各包在自己的資料檔登記：Object.assign(D.GUIDE.WAYS, {...}) 或 SHL_GUIDE.add({...})（4.6）。
 *   本檔要在 data.js 之後、各系統資料檔之前載入，讓它們載入時就找得到 D.GUIDE（例：casino_data.js 的 D.CASINO_WAYS）。
 * 本包只放 5 條測試用條目（醫術線的前段、匠作線的前段、一條暗路）；第一批 56 條由 DEV-GUIDE-c 補。
 */
'use strict';

(function () {
  const D = window.SHL_DATA;
  if (!D) return;

  D.GUIDE = {
    // 3.4 的 8 組（順序固定；玩家碰過的組排前面）
    LIFE: { live: '過日子', roam: '闖蕩', yi: '行醫', jiang: '匠作', lie: '山獵', jun: '從軍', shang: '跑商', an: '暗路' },
    // 3.2 上門的節流【手算】
    VISIT: { perDay: 1, perDayEarly: 2, earlyDays: 3, gapMin: 480, darkEvery: 7, darkFrom: 7, quiet: [22, 5], town: [5, 20], again: 15, maxNo: 2, knownMult: 2, pastMult: 0.3, goodHalf: ['yi', 'good'], roadW: 2 },
    // 3.3 傳聞帶路的權重
    RUMOR: { early: 70, late: 35, earlyDays: 10, darkMult: 0.5, darkFrom: 7 },
    // 3.7 選單三檔：0 全開、1 安靜、2 只留頁；跨局鑰匙
    OPT: ['全開', '安靜', '只留頁'],
    KEY: 'shanhailu.guide',
    // 4.5 載入時檢查的字表
    NEVER_KID: ['孩', '童', '娃', '幼', '稚', '少年', '少女'],
    PREACH: ['不該', '良心', '造孽', '報應', '罪過', '天理', '回頭是岸'],
    NO_NAME: ['九尾樓', '青樓'],
    SYS: ['熟練度', '聲望', '好感', '門路', '里程碑', '善惡', '+', '−', '%'],
    STR: {
      tab: '門路',
      empty: '還沒聽說什麼門路。多跟人閒談、上客棧聽傳聞、到處走走。',
      hint: ['好像還有些門路沒聽人說起。', '這一行還有不少門道。'],
      from: { self: '自己摸到的', see: '自己看見的', wake: '醒來時想到的', said: '{who}說的' },
      day: '第 {d} 日', no: '回絕過',
      yes: '說來聽聽', nope: '沒興趣',
      yesRes: '你記下了。', noRes: '你搖搖頭，那人也不多說。',
      gift: '{who}塞給你{item} ×{n}。',
      go: '目的地設在{where}。',
      menu: '引導', menuNote: { 0: '上門、傳聞帶路、門路頁全開', 1: '少說話（開局提示不出）；上門與傳聞照舊', 2: '只留門路頁：沒人上門、傳聞不帶路' },
    },
    WAYS: {},
  };

  // 傳聞多一類「門路」（3.3）：不佔 3 格、不會過期、沒有真假；nodes 空＝不會被其他題材的抽法抽到
  D.RUMOR.kinds.way = { name: '門路', nodes: [], text: [] };

  // ---- 5 條測試用條目（內容照 5.1、5.2；DEV-GUIDE-c 可直接沿用或改寫） ----
  Object.assign(D.GUIDE.WAYS, {
    yi_cai: {
      life: 'yi', sys: 'gather', pack: 'DEV-GUIDE-a',
      text: '青霧藥林的止血草、清心葉，回春藥鋪收。', go: { node: 'qingwu', bld: 'hy_apoth' },
      how: { talk: { npc: 'np_baizhu', i: 0 }, see: { bld: 'hy_apoth' } },
      done: { ev: 'gather.done', where: { item: ['herb_zx', 'leaf_qx'] } },
    },
    yi_lu: {
      life: 'yi', sys: 'craft', pack: 'DEV-GUIDE-a',
      text: '藥鋪的藥爐借人用，兩株止血草熬一瓶金創藥水。', go: { node: 'huiyao', bld: 'hy_apoth' },
      need: { have: ['herb_zx', 2] },
      how: {
        visit: { who: 'seat_hy_apoth', at: 'bld', line: '草帶回來了？爐子空著，自己熬一瓶看看。火別太大。', line2: '爐子還空著。' },
        talk: { npc: 'np_baizhu', i: 2 },
      },
      done: { stat: ['crafts', 1] }, // shortcut: 還沒有 craft.done 事件（DEV-GUIDE-c 補），先看合成次數
    },
    yi_hei: {
      life: 'yi', sys: 'black', pack: 'DEV-GUIDE-a', dark: true,
      text: '岔口黑攤收金創藥水，比藥鋪多給三成，不問來路。', go: { node: 'heitan' },
      need: { did: ['yi_lu'], have: ['pot_hp', 3], day: 7 },
      how: {
        visit: { who: '一個攤主的夥計', at: 'road', line: '路邊一個人攔住你，眼睛看著你腰上的藥瓶：「這種的還有嗎？藥鋪給多少，岔口那邊多給三成。」', line2: '「岔口那邊還在收藥。話我帶到了。」' },
        rumor: ['岔口黑攤那個攤主，最近專收金創藥水，給的價藥鋪眼紅。'],
      },
      done: { deed: 'fence_sell' },
    },
    jiang_ore: {
      life: 'jiang', sys: 'gather', pack: 'DEV-GUIDE-a',
      text: '赤石廢礦挖粗鐵、赤銅；石記鐵鋪收得比商號高。', go: { node: 'chishi', bld: 'hy_smith' },
      how: { talk: { npc: 'np_shigan', i: 0 } },
      done: { ev: 'gather.done', where: { kind: 'ore' } },
    },
    jiang_kiln: {
      life: 'jiang', sys: 'route', pack: 'DEV-GUIDE-a',
      text: '老礦工那邊收人入窯幫，礦料差事不斷。', go: { node: 'huiyao' },
      need: { did: ['jiang_ore'], notIn: 'yaobang' },
      how: { visit: { who: 'seat_hy_miner', at: 'town', line: '手上的繭是新的。窯幫缺人，想跟就說一聲。', line2: '窯幫還缺人。' } },
      done: { rank: ['yaobang', 0] },
    },
  });
})();
