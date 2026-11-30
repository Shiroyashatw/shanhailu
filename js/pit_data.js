/* 《山海錄》鬥坑（DEV-ARENA-b；依據 docs/specs/SPEC-ARENA.md 6.1–6.6、6.10、第 7 節的觀戰與收屍、9.2）— 資料
 * D.PITS 鬥坑表（9.2；押注欄位留給 DEV-ARENA-c）、D.PIT_STR 字串；載入時補進：
 *   D.ENEMIES.pit_s1–pit_s8（鬥士，照 SPEC-EVT 5.3.3 與 SPEC-ARENA 3.4 的強度表，複製既有敵人改數值）、pit_wolf 等野獸（不掉皮肉）
 *   D.LAW_STR 的行為名「鬥殺」與死因「死於鬥坑」、D.NPC_STR 的死因「死在鬥坑」、後巷 indoor（outdoorWx 回 false，6.5）
 * 坑主職位 seat_hx_pit 在 js/npc_data.js；行為 pit_kill 在 js/law_data.js。
 * 須在 js/sites.js、js/npc_data.js、js/law_data.js 之後、js/game.js 之前載入。 */
'use strict';

(function () {
  const D = window.SHL_DATA;
  if (!D || !D.ENEMIES) return;

  D.PITS = {
    dy: { site: 'GD-35', node: 'houxiang', alias: 'GD-39', bld: 'hx_pit', name: '骰坊鬥坑', seat: 'seat_hx_pit', host: 'heishui', jur: 'black',
      hours: [1200, 300], nightly: { at: 1320, kind: 'beast' }, big: { days: [10, 20, 30], at: 1380, bouts: ['man', 'beast', 'bigbeast'] },
      finals: { season: 3, day: 25, top: 4 }, roster: 10, sStart: [1, 1, 2, 2, 3, 3, 4, 5, 6, 7], sMax: 8, sNew: [1, 2],
      grow: { man: 0.5, beast: 0.25 }, beastLose: 0.08, // 獸場鬥士輸（死）的機率：6.4 手算的 0.08（6.3 的強度公式在新人對灰髯狼時是五成，渡陰一年死七十多人）
      retire: { wins: 15, age: 45 }, minAge: 20, smell: ['soldier', 'drifter'],
      beasts: [['wolf', 1], ['boar', 2], ['redboar', 5], ['xiao', 9, 'big']],
      fee: { base: 12, k: 1.5, beast: 0.6, streak: 0.1, streakCap: 5, king: 1.2 },
      karma: 'pit_kill', kin: { grudge: 2 }, streakTitle: 10,
      eq: { bases: ['blade_short', 'saber', 'spear', 'hammer', 'axe2h'], blue: [4, 0.5], rare: [7, 0.2], author: [['smith', 0.5], ['ancient', 0.3], ['none', 0.2]] }, // 7.6 的 5%「玩家」第一批不抽（併入無名）
      watchH: 0.5, bury: { h: 1, pay: 2 },
      // self.margin 0.15 → 0.45：DEV-ARENA-c 的 tools/sim_pit.js bets（中等裝對 s8 真勝率 100%、p模型 0.45，至少要 0.432 才全部 ≤ 0）
      bet: { vig: 0.12, sigma: 0.04, sigmaCap: 0.08, qCap: 0.97, cap: { night: 20, big: 60 }, perNight: 3, self: { margin: 0.45, perTier: 0.04, cap: 'fee' } } },
    // zx: { … }  鎮西鬥場：等 DEV-REGION2 與 DEV-BLACK 第二批，填同一組欄位
  };

  // ================= 對手：鬥士（強度 1–8）與野獸 =================
  const E = D.ENEMIES;
  // [強度, 借誰的招式, 圖, lv, 生命, 傷害, 護甲, 重擊, 速度]（s1–6：SPEC-EVT 5.3.3；s7–8：SPEC-ARENA 3.4）
  [[1, 'bandit', 'bandit', 20, 32, [5, 8], 3], [2, 'bandit', 'bandit', 22, 30, [6, 9], 2, null, 11], [3, 'deserter', 'deserter', 28, 36, [6, 9], 4],
    [4, 'deserter', 'deserter', 34, 42, [7, 10], 5], [5, 'deserter', 'deserter', 40, 46, [7, 11], 4, [16, 20]], [6, 'soldier_dead', 'deserter', 48, 52, [8, 11], 6],
    [7, 'soldier_dead', 'deserter', 56, 61, [9, 12], 7, [18, 24]], [8, 'soldier_dead', 'deserter', 62, 66, [10, 13], 8, [20, 26]]].forEach(([s, from, ic, lv, hp, dmg, armor, heavy, spd]) => {
    if (!E[from]) return;
    E['pit_s' + s] = Object.assign({}, E[from], { name: '鬥士', g: '鬥', ic, lv, hp, dmg, armor, silver: undefined, drop: undefined }, heavy ? { heavy } : {}, spd ? { spd } : {});
  });
  D.PITS.dy.beasts.forEach(([id]) => { if (E[id]) E['pit_' + id] = Object.assign({}, E[id], { ic: E[id].ic || id, skin: [0, 0], meat: [0, 0], extra: undefined, rare: undefined, silver: undefined, drop: undefined }); });

  // ================= 字串（暫名，待 LOC） =================
  D.PIT_STR = {
    title: '骰坊鬥坑',
    boss: '坑主',
    notHere: '鬥坑在渡陰關後巷，骰坊的樓下。',
    shut: '鬥坑要等天黑才開（20:00 到隔天 05:00）。',
    hostile: '黑水的人把樓梯口擋住：「你壞了規矩，先把帳清了再說。」',
    vacant: '坑主的位子空著，今晚沒人排場。',
    // 生死狀（6.5）
    oathTitle: '生死狀',
    oathLines: ['上了坑，就打到一方死。', '沒有認輸，不能撤退。', '你死在坑裡，這個角色就死了，存檔會刪除，不能重來。'],
    oathNote: '坑裡打死人，官府不管，但你自己知道（善惡 −4）。',
    oathBtn: '按手印', oathConfirm: '再按一次，按下去就算數', oathNo: '不簽',
    oathDone: '你在生死狀上按了手印。坑主把紙收進匣子：「名冊上添你一個。」',
    goTitle: '下場之前',
    goWarn: '死了就是死了。',
    hurt: '你身上帶著傷。',
    goBtn: '下場', goConfirm: '再按一次就下去', goNo: '今晚不打',
    fought: '今晚打過了。',
    offerHead: '坑主給你三個對手',
    finalsHead: '鬥王夜',
    rosterHead: '名冊',
    boutsHead: '今晚',
    you: '你',
    king: '坑王',
    noBout: '今晚沒有場了。',
    watch: '觀戰', watchNote: '半小時；看清楚他的路數',
    watched: '你看了一場。{name}的路數記下了：{pat}。',
    seenPat: '你看過{name}打：{pat}。',
    bury: '收屍', buryNote: '一小時・坑主給 {n} 兩',
    buried: '你幫著把{name}抬出去。坑主丟給你 {n} 兩。',
    // 結果（1.3：只寫結果）
    winMan: '{name}倒下，沒再起來。出場費 {fee} 兩；他的{eq}歸你。',
    winBeast: '{name}不動了。出場費 {fee} 兩。',
    kin: '坑主讓人給{name}的家人送了撫卹。',
    kinGrudge: '{name}的{kin}不會忘了這件事。',
    streak: '你在鬥坑連贏了 {n} 場。',
    rankUp: '你在名冊上排到了第 {n}。',
    // 世界的場次（日誌一行）
    nightBout: '鬥坑夜場：{a}對{b}，{w}贏了。',
    nightDie: '鬥坑夜場：{a}對{b}，{a}沒能走出來。',
    bigBout: '鬥坑大場：{a}對{b}，{w}活著下來。',
    finalsWin: '鬥王夜：{name}成了坑王。',
    youKing: '鬥王夜：你成了坑王。',
    lostKing: '大場那晚你沒下場，坑王讓了出去。',
    retire: '{name}退下名冊，留在渡陰關過日子。',
    recruit: '鬥坑名冊添了新人：{name}。',
    why: { want: '想出名', army: '在軍裡待不下去', home: '替家裡掙一筆', fight: '只會打架', debt: '想攢一筆錢離開渡陰' }, // 1.3 第 5 條：不寫「欠了骰坊的錢」
    pat: { atk: '攻', heavy: '重擊', bleed: '放血', poison: '下毒', guard: '守', charge: '蓄力', drain: '吸血', corrupt: '侵蝕' },
    tag: { man: '人', beast: '獸', bigbeast: '大獸', semi: '鬥王夜・四強', final: '鬥王夜・決賽' },
  };

  // ================= 押注（DEV-ARENA-c；SPEC-ARENA 6.7–6.8、6.2 大場挑戰、第 7 節鬼市暗盤）=================
  D.PITS.dy.bet.dark = { amt: 20, max: 3 };   // 暗盤：每注 20 兩（夜場的上限），一屆最多 3 注
  D.PIT_STR.tag.big = '大場・人對人';
  Object.assign(D.PIT_STR, {
    betHead: '押注', betNote: '今晚押了 {n}／{max} 注・每注最多 {cap} 兩・押了不能退',
    betNone: '下一場的對手還沒排出來。', betFull: '今晚押滿了。', betStake: '押 {amt} 兩',
    betBtn: '押{name}', betSub: '押 {amt} 兩、贏了拿回 {back} 兩',
    betDone: '你押了{name} {amt} 兩（{a}對{b}）。',
    betWin: '押注：{a}對{b}，{w}贏了。你拿回 {back} 兩。',
    betLose: '押注：{a}對{b}，{w}贏了。你押的 {amt} 兩沒了。',
    betVoid: '押注：{a}對{b}這一場沒打成，{amt} 兩退回。',
    myBets: '押著的', selfNo: '不押自己', selfBtn: '押自己 {amt} 兩', selfSub: '贏了拿回 {back} 兩',
    selfDone: '你押了自己 {amt} 兩。',
    bigNote: '大場的人對人：你替下{name}，這就是你今晚的那一場', kingMust: '你是坑王：大場那晚要打人對人那一場，不來就讓出坑王。',
    darkTag: '〔{tier}・暗盤〕', darkBtn: '押{a}（對{b}，第 {r} 輪）', darkSub: '押 {amt} 兩、贏了拿回 {back} 兩・這一屆押了 {n}／{max} 注',
    darkDone: '黑水牙郎收了你 {amt} 兩：押{a}。',
    darkWin: '鬼市暗盤：{w}贏了{l}。你拿回 {back} 兩。', darkLose: '鬼市暗盤：{w}贏了{l}。你押的 {amt} 兩沒了。',
  });

  // 其他系統的字串
  if (D.LAW_STR) { Object.assign(D.LAW_STR.deed, { pit_kill: '鬥殺' }); Object.assign(D.LAW_STR.death, { pit: '死於鬥坑' }); }
  if (D.NPC_STR) D.NPC_STR.cause.pit = '死在鬥坑';
  if (D.NODES.houxiang) D.NODES.houxiang.indoor = true; // 6.5：鬥坑在屋裡，不吃大霧先手

})();
