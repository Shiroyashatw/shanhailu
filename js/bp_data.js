/* 《山海錄》DEV-UI2-a 建築面板的入口登記表（SPEC-UI2 5.3）
 * D.BP.BY_TYPE／BY_ID：每種建築類型（或單一建築）首頁的入口卡，照順序；'bench:yao' 的冒號後是參數。
 * 沒登記的類型照舊畫（ui.js sceneBuilding）。入口的畫法與「有東西才出現」在 js/ui_bp.js 的 ENTRY 表；
 * 新的入口在那裡加一個 { has, card, html }，再在這裡登記名稱與圖示字。UI2-d 照 SPEC-UI2 5.2 填其餘類型。
 */
'use strict';
(function () {
  const D = window.SHL_DATA;
  D.BP = {
    MAX: 6, // Q1 甲：最多兩列三張
    ENTRY: {
      shop: { name: '買賣', g: '秤', desc: '看貨、買、賣；行囊的東西可以拖到交易欄賣掉' },
      diag: { name: '看診', g: '治', desc: '大夫把脈開藥，當場治好' },
      bench: { name: '工作台', g: '爐', sk: { yao: { name: '藥爐', g: '爐' } } },
      learn: { name: '學藝', g: '學', desc: '這裡有人肯教' },
      dark: { name: '暗處', g: '暗', desc: '見不得光的事' },
      rel: { name: '人情', g: '情', desc: '跟掌櫃的交情換來的好處、打點' }, // SPEC-UI2 10.1：對話面板（UI2-c）做好前，打點與借宿先放這張卡
      // 狀態列點進去的子頁（不佔卡）
      place: { name: '地方', g: '鄉' },
      dyn: { name: '動靜', g: '⚑' },
    },
    BY_TYPE: {
      apoth: ['shop', 'diag', 'bench:yao', 'learn', 'dark', 'rel'], // 回春藥鋪、藥攤、懸壺總社
    },
    BY_ID: {}, // 特例蓋過類型，例：hy_shrine: ['pray', 'shop', 'bench:fu']
    STR: {
      home: '首頁', back: '‹ 首頁', street: '回街上', out: '出來', talk: '說話', esc: 'Esc',
      open: '營業到 {t}', allDay: '日夜都開', vacant: '掌櫃出缺',
      fac: '（無勢力）', guild: '（無行會）', place: '地方：{call}', noPlace: '（無地方）', dyn: '動靜 {n}', dynCan: '可做 {n}', law: '官府', lawWanted: '官府・你被通緝',
      unjoined: '未入會', shut: '打烊', none: '這裡眼下沒有能做的事。', dynNone: '這裡眼下沒什麼動靜。',
      keys: '1–{n} 開卡・Tab 移動・Esc 回街上・T 說話',
    },
  };
})();
