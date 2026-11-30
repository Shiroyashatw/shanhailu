/* 《山海錄》鎮上的孩童：字串（DEV-CHILD；依據 docs/specs/SPEC-CHILD.md v0.1 第 3.3、3.5 節；Q1–Q6 取建議）
 * 常數與動作分類在 js/npc_data.js 的 D.NPC（AGE_KID、KID_CAP、ACT、NEVER_CARE…）；規則在 js/child.js。
 * 不寫任何傷害孩童的過程；孩童不會死，沒人救是全家搬走。須在 js/npc_data.js 之後載入。 */
'use strict';

(function () {
  const D = window.SHL_DATA;
  if (!D) return;
  D.CHILD_STR = {
    deny: '他還小。',
    foot: '他還小，只是來看看你。',
    who: '孩子',
    talk: {
      huiyao: ['窯口那邊又冒煙了，娘說別過去。', '我會數到一百。你要不要聽？', '井邊那隻黃狗是我的。牠不知道。', '廟祝爺爺說窯神會看著我們。', '我長大要去挖礦，像我爹那樣。'],
      duyin: ['關樓上的旗子是破曉的。我認得。', '關外有很多人在排隊，他們從哪裡來？', '我看過兵在練刀，好快。', '酒肆的叔叔給過我一塊糖。'],
      other: ['你是外地來的吧？', '你的鞋子好髒。', '我在等人。'],
    },
    season: ['春天河邊有蝌蚪。', '夏天的窯口好熱，我們都不去。', '秋天山上的果子可以吃，有些不行。', '冬天手好冷。'],
    hungry: ['今天沒吃東西。', '鋪子裡的餅好香。'],
    tide: ['大人說山裡的獸會下來，叫我們別出城。', '昨天晚上的聲音好可怕。'],
    plague: ['娘說最近不准出門，我偷跑出來的。', '隔壁的阿伯咳了好幾天。'],
    btn: { talk: '閒談', give_food: '給吃的', give_coin: '給一文錢', escort_home: '送回家', to_shelter: '帶去收留者', quest_letter: '接下：托信' },
    sub: { give_food: '乾餅或乾糧 1 件', give_coin: '1 兩', escort_home: '0.5 小時', to_shelter: '0.5 小時', quest_letter: '送到{to}' },
    log: {
      food: '你給了{who}一點吃的。他捧著跑開了。', coin: '你給了{who}一文錢。', noFood: '身上沒有乾餅或乾糧。', noCoin: '銀兩不夠。', done: '今天已經給過了。',
      home: '你把{who}送回家。{parent}在門口道了謝。', shelter: '你把{who}帶到{shelter}，有人接了過去。',
      letter: '{who}托你帶一封信到{to}，說是給家裡的親戚。', letterDone: '信送到了。{who}家裡託人捎來 {n} 兩謝禮。', letterLate: '托信過了時候，對方已經不在了。',
      healKid: '治好的是{who}家的孩子。', orphan: '{who}的孩子由{shelter}收下。', grown: '{who}長大了。',
    },
    shelter: { jiuku: '灰窯救苦棚', yishu: '渡陰遺屬會' },
    shelterAct: { talk: '閒談', food: '給吃的', coin: '捐錢', donate: '捐 5 兩' },
    shelterEmpty: '棚裡現在沒有孩子。',
    shelterText: '{shelter}收著 {n} 個孩子。',
    // 小事件 K1–K5（SPEC-CHILD 3.3；級＝小，掛在 js/dyn_town.js 的 DEF 格式上）
    ev: {
      kid_lost: { name: '走失的孩子', text: '有個孩子在街口哭，說找不到家了。', home: '送回家', homeN: '0.5 小時', shelter: '帶去收留者', shelterN: '0.5 小時', leave: '不管', leaveN: '傍晚他自己會回家',
        rHome: '你牽著他找到了家。{parent}連聲道謝。', rShelter: '你把他交給了{shelter}。', rLeave: '你沒有管。傍晚他自己摸回家了。' },
      kid_herb: { name: '小學徒認錯藥', text: '藥鋪的小學徒把兩味藥混在一起，急得快哭了。', teach: '教他認', teachN: '採藥 ≥ 10・0.5 小時', leave: '不管', leaveN: '',
        rTeach: '你教他分辨葉脈和氣味。他認真地記下來了。', rLeave: '你沒有管。', low: '你自己也分不太清楚。' },
      kid_fish: { name: '偷魚的孩子', text: '關市的魚攤少了一條魚，一個瘦小的孩子抱著魚縮在牆角。', let: '放了', letN: '', coin: '替他付錢', coinN: '2 兩', shelter: '帶去遺屬會', shelterN: '0.5 小時',
        rLet: '你讓他走了。', rCoin: '你替他付了魚錢。攤主嘟囔了兩句。', rShelter: '你把他帶到了遺屬會。' },
      kid_beg: { name: '討吃的', text: '窯神廟前有個孩子挨家討吃的。', food: '給乾糧', foodN: '乾餅或乾糧 1 件', shelter: '帶去救苦棚', shelterN: '0.5 小時',
        rFood: '你給了他一點吃的。', rShelter: '你把他帶到了救苦棚。', noFood: '身上沒有乾餅或乾糧。' },
    },
  };
})();
