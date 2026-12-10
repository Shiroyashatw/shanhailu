'use strict';
/* 本事登記：武藝（SPEC-V2-SKILL 7.1）。格式見 skill.js 檔頭；id 規則見規格附錄 A。
   每項熟練一個區塊，新本事加在自己那一塊的最後。第一段只搬既有的：學法一律照現狀（熟練到了自己會＝悟）。 */

// ── 刀劍 dao ──
skHow('dao', '持刀劍命中、了結敵人'); skHow('dao', '破曉營木人樁操練（練到 40）');
skTc('t_slash');
skPk('dao', 25, 'dao_bleed', '流血刀法', '持刀劍命中有兩成讓敵人流血（3 息）。');
skTc('t_execute', { way: 'teach', teach: [{ who: 'np_huo', fee: 30, hrs: 4, why: () => (repOf('dawn') < 10 ? '要破曉聲望 10' : '') }, { who: 'road_guard', fee: 20, hrs: 4, why: () => (repOf('star') < 10 ? '要天星聲望 10' : '') }] });   // 第二段改成師；舊檔會的 skFix 照給

// ── 長兵 qiang ──
skHow('qiang', '持長兵命中、了結敵人'); skHow('qiang', '破曉營木人樁操練（練到 40）');
skTc('t_thrust');
skPk('qiang', 25, 'qiang_first', '先制', '持長兵時，打起來的第一手後搖少三成：你的行動條等於多跑 30%。');
skTc('t_sweep', { way: 'teach', teach: [{ who: 'bh_wu', fee: 30, hrs: 4, why: () => (wlIn() || repOf('warlord') >= 10 ? '' : '要在白虎軍役，或白虎軍聲望 10') }] });   // 白虎軍的槍棒教習（伍長代）
// 破陣：破曉營教頭教（mil.js 原條件：30 兩、疲累 +15、四個時辰；MIL 比本檔晚載入，數字照抄）。掛長兵 35，拿什麼兵器都能用
skDef({ id: 'pozhen', prof: 'qiang', lv: 35, kind: 'act', way: 'teach', n: SHL_DATA.SKILLS.pozhen.name, d: SHL_DATA.SKILLS.pozhen.desc, ic: SHL_DATA.SKILLS.pozhen.ic, skill: 'pozhen',
  teach: [{ who: 'np_huo', fee: 30, hrs: 4, fat: 15, why: () => (repOf('dawn') < MIL.POZHEN.rep ? `要破曉聲望 ${MIL.POZHEN.rep}` : '') }] });

// ── 斧錘 fu ──
skHow('fu', '持斧錘命中、了結敵人'); skHow('fu', '破曉營木人樁操練（練到 40）');
skTc('t_cleave');
skPk('fu', 25, 'fu_break', '破甲', '持斧錘時無視敵人的護甲。');
skTc('t_quake', { way: 'teach', teach: [{ who: 'np_shigan', fee: 0, hrs: 4, why: () => ((seatEnt('np_shigan') || {}).aff || 0) < 15 ? '要跟石敢熟（好感 15）' : profLv('duan') < 10 ? '要先幫他打過東西（打造 10）' : '' }, { who: 'np_miner', fee: 20, hrs: 4, why: () => (guildRank('yaobang') < 1 ? '要窯幫把頭以上' : '') }] });   // 鐵匠石師傅或窯幫把頭
skDef({ id: 'beng', prof: 'fu', lv: 0, kind: 'act', way: 'book', n: SHL_DATA.SKILLS.beng.name, d: SHL_DATA.SKILLS.beng.desc, ic: SHL_DATA.SKILLS.beng.ic, skill: 'beng', book: 'scroll_beng' });   // 殘卷照舊（magic.js readScroll）

// ── 弓弩 gong ──
skHow('gong', '持弓弩射中、了結敵人'); skHow('gong', '破曉營木人樁操練（練到 40）');
skTc('t_aim');
skPk('gong', 25, 'gong_first', '先射', '持弓弩時，敵人發覺你、還沒貼上來以前，先白射一箭（不花你的手）。');
skTc('t_volley', { way: 'teach', teach: [{ who: 'ks_lietou', fee: 0, hrs: 4, take: { hide_fine: 2 }, why: () => (guildRank('shanlie') < 1 && ((seatEnt('ks_lietou') || {}).aff || 0) < 15 ? '要山獵盟獵手，或跟獵頭熟（好感 15）' : countItem('hide_fine') < 2 ? '要帶兩張完整獸皮' : '') }] });   // 山獵盟的老獵

// ── 拳腳 quan ──
skHow('quan', '空手命中、了結敵人'); skHow('quan', '破曉營木人樁操練（練到 40）');
skTc('t_grapple');
skPk('quan', 25, 'quan_soft', '卸力', '空手時受傷 −15%。');
skTc('t_inner', { way: 'teach', teach: [{ who: 'role:laoquan', whoN: '鬥坑的老拳師', at: '灰窯鎮骰坊鬥坑', fee: 20, hrs: 4, why: () => { const w = (S.eb && S.eb.pit && S.eb.pit.me && S.eb.pit.me.w) || 0; return w < 3 ? `要在鬥坑贏過三場（${w}／3）` : ''; } }] });   // 鬥坑的老拳師（還沒有這個人）
skDef({ id: 'xi', prof: 'quan', lv: 0, way: 'book', n: SHL_DATA.SKILLS.xi.name, d: SHL_DATA.SKILLS.xi.desc, ic: SHL_DATA.SKILLS.xi.ic, skill: 'xi', book: 'scroll_xi' });   // 殘卷照舊

// ── 盾防 dun ──
skHow('dun', '持盾防禦、挨打'); skHow('dun', '盾擊');
skTc('t_bash');
skPk('dun', 25, 'dun_back', '反震', '持盾防禦時被打，回敬 2–4 傷害。');

// ── 閃躲 shan ──
skHow('shan', '被攻擊（不論閃沒閃開）'); skHow('shan', '遊身');
skTc('t_evade');
skPk('shan', 25, 'shan_flee', '走為上', '撤退率 +8%：野獸看不到你之後放棄得早 8%；逃離差役的機會 +8%。');
// 鴉影：鴉衛線人教（fac.js 原條件：鴉衛聲望 14），門檻閃躲 30（規格 7.1）
skDef({ id: 'yaying', prof: 'shan', lv: 30, kind: 'act', way: 'teach', n: SHL_DATA.SKILLS.yaying.name, d: SHL_DATA.SKILLS.yaying.desc, ic: SHL_DATA.SKILLS.yaying.ic, skill: 'yaying',
  teach: [{ who: 'yc_crow', why: () => (repOf('crow') < 14 ? '要鴉衛聲望 14' : '') }] });

// ── 輕甲 qing ──
skHow('qing', '穿輕甲挨打');
skPk('qing', 25, 'qing_light', '輕裝', '輕甲的重量減半。');

// ── 重甲 zhong ──
skHow('zhong', '穿重甲挨打');
skPk('zhong', 25, 'zhong_hard', '硬扛', '穿重甲受重擊再減 15%。');
