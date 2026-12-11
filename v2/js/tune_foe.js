'use strict';
/* 第 37 批 7E 戰鬥打磨：各區怪的強弱表（執行時改舊版與各區的數值）、戰鬥飄字放大、倒下醒來講過了多久、招式說明補「什麼時候用」。
 * 強弱表怎麼來的：docs/specs/batch37/audit_7E.md 的模擬（鎮上買得到的那一檔裝備，各打 200 場的平均掉命）。
 * 目標：灰窯原 < 西山其他圖 < 第一圈 < 第二圈 < 第三圈；同一圈裡太弱的（掉命不到目標一半）血與傷害一起 ×1.6，太強的（超過兩倍多）×0.8。
 * 一種怪出現在好幾圈，照最前面那一圈算；首領、事件裡生的怪不動。 */
const TUNE_FOE = {
  zz_puppet: 0.8,   // 西山・瘴澤
  dh_zhuhuai: 0.8, qq2_ape: 1.6, qq2_guan: 1.6, qq2_ru: 1.6, kl_tulou: 0.8, kl_chimera: 0.8, hs2_crab: 1.6,   // 第一圈
  yzu_rat: 1.6, yzu_gudiao: 0.8, gy2_diao: 1.6, fsg_qiuyu: 1.6, fsg_longzhi: 0.8, fsg_bibi: 1.6, zb_yayu: 0.8, zb_shanhui: 1.6, zb_desert: 1.6, qg_birds: 1.6,   // 第二圈
  zn_changyou: 1.6, zn_snake: 1.6, zn_smug: 1.6, zy_turtle: 1.6, zy_bees: 1.6, nsb_snake: 1.6, zd_you: 1.6, zd_pirate: 1.6, zd_thief: 1.6, zd_fei: 0.8, ss3_crab: 1.6, ss3_gull: 1.6, sw3_ao: 0.8   // 第三圈
};
for (const id in TUNE_FOE) {
  const E = FOE[id], s = TUNE_FOE[id], sc = (r) => r && [Math.max(1, Math.round(r[0] * s)), Math.max(1, Math.round(r[1] * s))];
  if (!E) continue;
  E.hp = Math.round(E.hp * s); E.dmg = sc(E.dmg); if (E.heavy) E.heavy = sc(E.heavy); if (E.spell && E.spell.dmg) E.spell = Object.assign({}, E.spell, { dmg: sc(E.spell.dmg) });
}

// 戰鬥的飄字（傷害數字、閃開、落空、蓄力…）比撿東西的大一號、留久一點（render.js drawFloats 讀 f.big）；要在 panels.js 定好 UI.float 之後包
const FIGHT_WORDS = /^([-+]\d+|閃開|落空|被擋|擋下|防禦|蓄力|唸咒|狂怒|破甲|打斷！|遊身|護身|定魄|失衡)$/;
{ const F0 = UI.float; UI.float = (x, y, text, color) => { F0(x, y, text, color); const f = FLOATS[FLOATS.length - 1]; if (f && f.text === text && FIGHT_WORDS.test(text)) { f.big = 1; f.dur = 1400; } }; }

// 倒下醒來：說昏了多久（銀兩、地點 game.js revive 已經說了）
{ const RV0 = revive; revive = function () { const t0 = S.t, w = S.over && S.over.wanted; RV0(); if (!w && S.t > t0) log(`你昏了 ${Math.round((S.t - t0) / 60)} 小時，身上的東西都還在。`, 'sys'); }; }
