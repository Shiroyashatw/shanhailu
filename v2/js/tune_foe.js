'use strict';
/* 第 37 批 7E 戰鬥打磨：各區怪的強弱表（執行時改舊版與各區的數值）、戰鬥飄字放大、倒下醒來講過了多久、招式說明補「什麼時候用」。
 * 強弱表怎麼來的：docs/specs/batch37/audit_7E.md 的模擬（鎮上買得到的那一檔裝備，各打 200 場的平均掉命）。
 * 目標：灰窯原 < 西山其他圖 < 第一圈 < 第二圈 < 第三圈；同一圈裡太弱的（掉命不到目標一半）血與傷害一起 ×1.6，太強的（超過兩倍多）×0.8。
 * 一種怪出現在好幾圈，照最前面那一圈算；首領、事件裡生的怪不動。 */
const TUNE_FOE = {
  zz_puppet: 0.8,   // 西山・瘴澤
  dh_zhuhuai: 0.8, qq2_ape: 1.6, kl_tulou: 0.8, kl_chimera: 0.8,   // 第一圈
  yzu_rat: 1.6, yzu_gudiao: 0.8, gy2_diao: 1.6, fsg_longzhi: 0.8, fsg_bibi: 1.6, zb_yayu: 0.8, zb_shanhui: 1.6, zb_desert: 1.6, qg_birds: 1.6,   // 第二圈
  zn_changyou: 1.6, zn_snake: 1.6, zn_smug: 1.6, zy_turtle: 1.6, nsb_snake: 1.6, zd_you: 1.6, zd_pirate: 1.6, zd_fei: 0.8, ss3_gull: 1.6, sw3_ao: 0.8   // 第三圈
};
// 被動的獵物（第 37 批 7P）：人去獵、去抓的東西（肉、羽、殼、偷了糧就跑的），看見人不撲上來，挨了打才還手（beast.js monTurn）；
// 數字照原本的（7E 一起 ×1.6 過的灌灌、赤鱬、犰狳、野蜂群、蟹群、白殼海蟹、偷糧賊退回），不算進各圈難度的中位數。身邊只有沒驚動的獵物不算「附近有敵人」（dangerNear）
const FOE_PREY = ['qq2_guan', 'qq2_ru', 'fsg_qiuyu', 'zy_bees', 'hs2_crab', 'ss3_crab', 'zd_thief'];
for (const id of FOE_PREY) if (FOE[id]) FOE[id].prey = 1;
{ const f0 = dangerNear; dangerNear = function () { const E = S.ents; S.ents = E.filter(e => !(e.k === 'mon' && !e.aw && FOE[e.mon].prey)); try { return f0(); } finally { S.ents = E; } }; }
for (const id in TUNE_FOE) {
  const E = FOE[id], s = TUNE_FOE[id], sc = (r) => r && [Math.max(1, Math.round(r[0] * s)), Math.max(1, Math.round(r[1] * s))];
  if (!E) continue;
  E.hp = Math.round(E.hp * s); E.dmg = sc(E.dmg); if (E.heavy) E.heavy = sc(E.heavy); if (E.spell && E.spell.dmg) E.spell = Object.assign({}, E.spell, { dmg: sc(E.spell.dmg) });
}

// 預兆（第 37 批 7P）：重擊前一律有一手蓄力、施術前一律有一手唸咒（打到失衡可以打斷）。招式表裡直接寫重擊、施術的換成蓄力、唸咒；
// 蓄力、唸咒的下一手本來就是重擊、施術，緊跟在後面的那一格是多出來的，拿掉。弩手、射手這類的「唸咒」說成瞄準（combat.js foeAct 讀 verbs.chant）
const FOE_TELL = { heavy: 'charge', spell: 'chant' };
for (const id in FOE) {
  const E = FOE[id]; if (!E.pat) continue;
  const p = []; for (const k of E.pat) { const t = FOE_TELL[k]; if (!t || (k === 'heavy' && !E.heavy)) p.push(k); else if (p[p.length - 1] !== t) p.push(t); }
  if (p.join() !== E.pat.join()) E.pat = p;
}
const FOE_CHANT = { fd_nu: '舉弩瞄準', qq3_archer: '搭箭瞄準', hwx_xbow: '弩臂嘎嘎上弦', zb_shanhui: '彎腰抓起一塊石頭', zn_changyou: '仰頭吸了一口長氣', nsb_turtle: '縮頸鼓氣', nsb_turtle_t: '縮頸鼓氣' };
for (const id in FOE_CHANT) if (FOE[id]) FOE[id].verbs = Object.assign({}, FOE[id].verbs, { chant: FOE_CHANT[id] });

// 弓（第 37 批 7P）：鐵鋪的獵弓要身法 11，新角色身法 10 穿不上；降到 10。其他弓（柳葉弓、甘淵弓）是 Object.assign 抄的，照舊 11
ITEMS.bow.req = { shen: 10 };

// 戰鬥的飄字（傷害數字、閃開、落空、蓄力…）比撿東西的大一號、留久一點（render.js drawFloats 讀 f.big）；要在 panels.js 定好 UI.float 之後包
const FIGHT_WORDS = /^([-+]\d+|閃開|落空|被擋|擋下|防禦|蓄力|唸咒|瞄準|狂怒|破甲|打斷！|遊身|護身|定魄|失衡)$/;
{ const F0 = UI.float; UI.float = (x, y, text, color) => { F0(x, y, text, color); const f = FLOATS[FLOATS.length - 1]; if (f && f.text === text && FIGHT_WORDS.test(text)) { f.big = 1; f.dur = 1400; } }; }

// 倒下醒來：說昏了多久（銀兩、地點 game.js revive 已經說了；東西還在不在、行囊留在哪 daoxia.js 說）
{ const RV0 = revive; revive = function () { const t0 = S.t, w = S.over && S.over.wanted; RV0(); if (!w && S.t > t0) log(`你昏了 ${Math.round((S.t - t0) / 60)} 小時。`, 'sys'); }; }
