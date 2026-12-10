'use strict';
/* 本事登記：術（SPEC-V2-SKILL 7.5）。格式見 skill.js 檔頭；id 規則見規格附錄 A。
   每項熟練一個區塊，新本事加在自己那一塊的最後。術的 id 沿用 SP 的代號；禁術（霧焚等，forbid.js）不在表上，照舊只記在 P.spells。
   三個祝由啞伯、老礦工、白朮在「請教」裡教（skill_teach.js；師承表 magic.js ZHU_TEACH），學費照舊、why 只管行會階級；裂骨咒、借命咒、引歸咒的師承條件與新本事在 skx_wk.js（why 執行時才叫）。 */
const skSpell = (id, way, o) => skDef(Object.assign({ id, prof: SCHOOL_PROF[SP[id].school], lv: SP[id].lv || 0, kind: 'act', way, n: SP[id].name, d: SP[id].desc, ic: SP[id].ic, spell: id }, o));

// ── 祝法 zhufa ──
skHow('zhufa', '放祝（打鬥中、戰外都算）'); skHow('zhufa', '祈雨時幫忙唸');
skSpell('zhangdeng', 'teach', { teach: [{ who: 'np_yabo', fee: 15, why: () => zhuRankWhy('zhangdeng') }] });
skSpell('zhuhuo', 'teach', { teach: [{ who: 'np_miner', fee: 20, why: () => zhuRankWhy('zhuhuo') }], book: 'page_zhuhuo' });   // 書、師二擇一：祝火殘頁（magic.js readScroll）
skSpell('zhixue', 'teach', { teach: [{ who: 'np_baizhu', fee: 20, why: () => zhuRankWhy('zhixue') }] });
skPk('zhufa', 15, 'zhufa_15', '定心', '吟唱被打斷的機率 −0.1。');
skPk('zhufa', 25, 'zhufa_25', '省氣', '祝的氣耗 −20%。');
skPk('zhufa', 50, 'zhufa_50', '快吟', '吟唱與戰外唸的步數 ×0.75。');
skSpell('yingui', 'teach', { teach: [{ who: 'np_bone', fee: 60, why: () => wksBuryWhy(3) }] });   // 撿骨師：幫他安葬三具無名骨（skx_wk.js）

// ── 咒法 zhoufa ──
skHow('zhoufa', '放咒');
skSpell('liegu', 'teach', { teach: [{ who: 'fz_keeper', fee: 30, why: () => wksFzWhy() }], bk: { n: '咒書殘頁・裂骨', price: 60, at: ['bailie'], drop: '紅霧大潮退後塌開的遺跡' } });   // 師：沼民寨主（好感、替他辦一件事），或書
skSpell('jieming', 'teach', { teach: [{ who: 'fz_keeper', fee: 40, why: () => wksFzWhy('jieming') }], bk: { n: '咒書殘頁・借命', price: 80, at: ['bailie'], drop: '紅霧大潮退後塌開的遺跡' } });   // 同上，另要先會裂骨咒
skPk('zhoufa', 15, 'zhoufa_15', '壓得住', '反噬值 ×0.8。');
skPk('zhoufa', 25, 'zhoufa_25', '扛得住', '咒立刻的反噬減半。');
skPk('zhoufa', 50, 'zhoufa_50', '門檻高', '反噬發作的門檻 100 → 120。');
