'use strict';
/* 本事登記：百工（SPEC-V2-SKILL 7.3）。格式見 skill.js 檔頭；id 規則見規格附錄 A。
   每項熟練一個區塊，新本事加在自己那一塊的最後。 */

// ── 煉藥 yao ──
skHow('yao', '在藥爐煉藥（悟出新方子給得多）'); skHow('yao', '嚐藥材'); skHow('yao', '替人看病、給藥');
skPk('yao', 25, 'yao_save', '省料', '煉藥 30% 省一份材料。');
skPk('yao', 50, 'yao_dbl', '一爐雙產', '煉藥 25% 一爐雙產。');

// ── 烹食 peng ──
skHow('peng', '烤乾糧、煮食'); skHow('peng', '晾曬、醃製');
skPk('peng', 25, 'peng_25', '一肉兩糧', '烹食 30% 一肉兩糧。');

// ── 鑑物 jian ──
skHow('jian', '自己鑑定裝備');
skPk('jian', 25, 'jian_25', '識貨', '鑑定得了稀有的東西。');
skPk('jian', 50, 'jian_50', '識寶', '鑑定得了傳奇的東西。');

// ── 打造 duan ──
skHow('duan', '在鐵砧打造兵甲');

// ── 製符 zhifu ──
skHow('zhifu', '在符案畫符'); skHow('zhifu', '照著符臨摹符譜');
skPk('zhifu', 10, 'zhifu_10', '臨摹', '戰外點一張不會的符，照著臨摹，學會那張符譜。');
skPk('zhifu', 25, 'zhifu_25', '一筆多張', '畫符一爐多一張。');
skPk('zhifu', 50, 'zhifu_50', '筆力', '自己畫的符強度 +1 檔。');   // 第二版還沒接上效果（舊版資料有字）

// ── 製皮 zhipi ──
skHow('zhipi', '硝皮、做皮件');
