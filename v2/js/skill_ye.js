'use strict';
/* 本事登記：山野（SPEC-V2-SKILL 7.2）。格式見 skill.js 檔頭；id 規則見規格附錄 A。
   每項熟練一個區塊，新本事加在自己那一塊的最後。剝皮、釣魚、農事原本在 skin.js、fish.js、farm.js 各寫各的 perks，併到這裡。 */

// ── 採藥 cai ──
skHow('cai', '採藥草'); skHow('cai', '摘野莓、採蕈');
skPk('cai', 25, 'cai_eye', '辨異草', '採藥 25% 多辨出一株毒藤；採自己種得起來的藥草，一成半多收一包種子。');
skPk('cai', 30, 'cai_mush', '認菇', '採蕈時分得出能吃的、能入藥的、有毒的。');   // 原本藏在 season2.js（SE.MUSH.know）
skPk('cai', 50, 'cai_double', '一手雙株', '採藥 40% 一次採雙份。');
skPk('cai', 75, 'cai_bug', '毒蟲不侵', '採藥不會驚動毒蟲。', { way: 'teach' });   // 師：老藥農或瘴口村燻艾的（教的人、蛇咬減半在 skx_wg.js）

// ── 挖礦 kuang ──
skHow('kuang', '挖礦'); skHow('kuang', '探礦脈'); skHow('kuang', '挖墳');
skPk('kuang', 25, 'kuang_rock', '落石有數', '挖礦遇上落石，傷害減半。');
skPk('kuang', 50, 'kuang_more', '多挖一塊', '挖礦 35% 多挖一塊。');

// ── 追蹤 zong ──
skHow('zong', '循著獸跡追蹤'); skHow('zong', '追獵、找蹄印'); skHow('zong', '打聽、追查人的去向');
skPk('zong', 25, 'zong_trace', '辨痕', '看獸跡就知道往哪個方向、留下多久了；替人指路一定說得清楚。');
skPk('zong', 50, 'zong_ambush', '伏擊', '由你先動手（牠還沒發覺你）時，被驚動的同一群其他野獸行動條從 −40 起算。');

// ── 剝皮 bo ──
skHow('bo', '剝皮取肉（不到 10 常剝壞皮）');
skPk('bo', 25, 'bo_25', '熟手', '剝得快一成半；五成多剝一張皮。');
skPk('bo', 50, 'bo_50', '整張皮', '快三成；剝得出完整獸皮（異獸必出），大型以上肉多一份。');
skPk('bo', 75, 'bo_75', '取內丹', '快四成半；取得出內丹（異獸必出，其他一成半）。');

// ── 野營 ying ──
skHow('ying', '生火'); skHow('ying', '露宿'); skHow('ying', '看天色');
skPk('ying', 10, 'ying_drill', '鑽木', '沒有火折子也能鑽木取火（多花半個時辰）。');   // 原本藏在 camp.js（CAMP.LIGHT.drillLv）
skPk('ying', 25, 'ying_watch', '警醒', '露宿夜警機率 −40%；露宿不容易生病；傍晚看得出明天的天。');
skPk('ying', 50, 'ying_sleep', '睡得踏實', '露宿回復 +25%；看得出風級與大變天的前兆。');

// ── 探幽 tanyou ──
skHow('tanyou', '探查地點'); skHow('tanyou', '地城裡找陷阱、拆陷阱');
skPk('tanyou', 25, 'tanyou_quiet', '輕手輕腳', '探查落空時不會驚動野獸；地城裡的異樣看得出是哪一件事。');
skPk('tanyou', 50, 'tanyou_fast', '探得快', '探查只花半小時。');

// ── 釣魚 diao ──
skHow('diao', '下竿、拉竿');
skPk('diao', 25, 'diao_25', '看魚影', '分得出大魚的水紋，拉竿時看得出魚下一步。');
skPk('diao', 50, 'diao_50', '一竿兩尾', '小魚三成雙份，線多撐一格。');
skPk('diao', 75, 'diao_75', '釣得起赤鱗', '赤鱗出水的日子釣得起赤鱗。');

// ── 農事 nong ──
skHow('nong', '翻土、播種、澆水、收成');
skPk('nong', 25, 'nong_25', '多收一份', '三成多收一份；翻土疲累減半。');
skPk('nong', 50, 'nong_50', '看得出田缺什麼', '地圖上標出缺水、長蟲的田；留種五成。');
skPk('nong', 75, 'nong_75', '出良品', '收成有機會出良品以上。');
