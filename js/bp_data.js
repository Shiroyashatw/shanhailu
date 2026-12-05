/* 《山海錄》DEV-UI2-a 建築面板的入口登記表（SPEC-UI2 5.3）
 * D.BP.BY_TYPE／BY_ID：每種建築類型（或單一建築）首頁的入口卡，照順序；'bench:yao' 的冒號後是參數。
 * 沒登記的類型首頁寫「這裡眼下沒有能做的事」（UI2-f 拿掉舊面板）。入口的畫法與「有東西才出現」在 js/ui_bp.js 的 ENTRY 表；
 * 新的入口在那裡加一個 { has, html, av… }，再在這裡登記名稱與圖示字。UI2-d 照 SPEC-UI2 5.2 填了全部類型。
 */
'use strict';
(function () {
  const D = window.SHL_DATA;
  D.BP = {
    MAX: 6, // Q1 甲：最多兩列三張
    ENTRY: {
      shop: { name: '買賣', g: '秤', desc: '看貨、買、賣；行囊的東西可以拖到交易欄賣掉' },
      diag: { name: '看診', g: '治', desc: '大夫把脈開藥，當場治好' },
      heal: { name: '治傷', g: '治' },
      stay: { name: '住宿', g: '宿' },
      hear: { name: '打聽', g: '聞' },
      bench: { name: '工作台', g: '爐', sk: { yao: { name: '藥爐', g: '爐' }, duan: { name: '鍛爐', g: '砧' }, fu: { name: '符案', g: '案' }, peng: { name: '灶', g: '灶' }, pi: { name: '皮架', g: '架' } } },
      quest: { name: '委託', g: '榜', desc: '委託單：目標、地點、報酬、時限、風險' },
      learn: { name: '學藝', g: '學', desc: '這裡有人肯教' },
      drill: { name: '學藝', g: '學', desc: '武藝操練、軍團傳授' },
      pray: { name: '祭祀', g: '香', desc: '上一炷香' },
      look: { name: '遠望', g: '望', desc: '登樓遠望，看得出獸潮還有幾天' },
      game: { name: '牌桌', g: '骰', sk: { bj: { name: '牌桌', g: '牌' }, slot: { name: '搖錢匣', g: '匣' }, pit: { name: '鬥坑', g: '坑' } } },
      dark: { name: '暗處', g: '暗', desc: '見不得光的事' },
      ql: { name: '樓裡', g: '樓', desc: '打聽、留宿、贖身、交接' },
      guild: { name: '行會', g: '◇' },
      // 狀態列點進去的子頁（不佔卡；den 的動靜做成卡）
      place: { name: '地方', g: '鄉' },
      dyn: { name: '動靜', g: '⚑' },
      law: { name: '官府', g: '⚖' },
    },
    // SPEC-UI2 5.2：照順序；學藝、暗處、看診有東西才出現，所以每一類都掛在後面（外掛吐的鈕都有地方去）
    BY_TYPE: {
      apoth: ['shop', 'diag', 'bench:yao', 'learn', 'dark'], // 人情（借宿、打點）在對話面板（DEV-UI2-c） // 回春藥鋪、藥攤、懸壺總社
      market: ['shop', 'dark', 'learn'], // 天星系、小攤、黑市（後巷三棟沒到門檻只有暗處的偵察）
      bone: ['shop', 'stay', 'learn', 'dark'], // 撿骨師的棚子、小地點的通鋪（水寨竹樓有學藝）
      medic: ['heal', 'bench:yao', 'stay', 'learn', 'dark'], // 傷兵帳、鎮西破曉分營（快煉列拿掉，藥爐卡開工作台）
      smith: ['shop', 'bench:duan', 'learn', 'dark'], // 鍛爐只有石記鐵鋪、軍械坊、洪爐會總坊有
      leather: ['shop', 'bench:pi', 'learn', 'dark'],
      inn: ['stay', 'hear', 'bench:peng', 'learn', 'dark'],
      tea: ['stay', 'hear', 'learn', 'dark'],
      board: ['quest', 'learn', 'dark'], // 平常只有委託一個 → 不出首頁
      shrine: ['pray', 'shop', 'bench:fu', 'learn', 'dark'], // 窯神廟有貨架與符案
      tower: ['look', 'learn', 'dark'],
      drill: ['drill', 'learn', 'dark'],
      crow: ['hear', 'learn', 'dark'], // 學〈鴉影〉在學藝；問動靜、回報遺跡在動靜
      dice: ['game:bj', 'game:slot', 'game:pit', 'dark'],
      den: ['guild', 'dyn', 'dark'], // 守路棚、幫主屋：沒有自己的入口 → 行會與動靜做成卡（4.2）
      qinglou: ['ql', 'dark'], // 九尾樓（DEV-14，規格之後才加的建築）
    },
    BY_ID: { duanluwo_0: ['shop', 'guild', 'dyn', 'dark'] }, // 特例蓋過類型；DEV-WILD-a：幫主屋沒引薦也能買賣
    STR: {
      home: '首頁', back: '‹ 首頁', street: '回街上', out: '出來', talk: '說話', esc: 'Esc',
      open: '營業到 {t}', allDay: '日夜都開', vacant: '掌櫃出缺',
      fac: '（無勢力）', guild: '（無行會）', place: '地方：{call}', noPlace: '（無地方）', dyn: '動靜 {n}', dynCan: '可做 {n}', law: '官府', lawWanted: '官府・你被通緝',
      unjoined: '未入會', shut: '打烊', none: '這裡眼下沒有能做的事。', dynNone: '這裡眼下沒什麼動靜。',
      keys: '1–{n} 開卡・Tab 移動・Esc {out}・T 說話',
      // DEV-UI2-f：首頁卡片底下的「這裡」、通鋪的借宿說明（照所在地）、沒寫說明的鈕補一行
      infoCan: '這裡能做的事', infoHeard: '你聽說過的', infoNear: '這一帶還有：{list}', peekShop: '貨架上：', peekRec: '會的圖譜：', peekBuy: '收購：', peekRumor: '記著的傳聞：', peekNoRumor: '還沒聽到什麼', infoDyn: '這裡的動靜（點狀態列的「動靜」）', infoWho: '陣營與身分（點狀態列）', infoGuild: '{f}・{rk}：入會、差事、升階、好處都在那一格', infoHere: '這一帶', infoFac: '這裡是{f}的地方：你的聲望 {n}',
      lodge: { tent: '睡一夜：疲累清零、寒意歸 0、生命 +30。帳子角落有幾張草蓆，撿骨師不問你是誰，也不問你從哪來。', bunk: '睡一夜：疲累清零、寒意歸 0、生命 +30。屋裡有幾張空鋪，{who}收了錢就讓你睡。' },
      noteOf: { 'black-scout': '還沒到能進門的時候：在門口看一眼（半小時）' },
    },
  };
})();
