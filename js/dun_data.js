/* 《山海錄》地城改版的資料（SPEC-DUN v0.2 第 11.1 節；DEV-DUN-a 網格與探索框架）
 * 一座地城有 size 欄＝走新制（js/dun.js）；沒有的照舊（game.js dungeonDelve）。DEV-DUN-a 只把亂葬古窯改過來，
 * 其他三座等 DEV-DUN-d 搬。
 * DEV-DUN-a 用到的：DUN_SIZE、DUN_COUNT.mon、DUN_STEP 的 min／fat／stairs／shortcut／outH、DUN_LIGHT.view0、DUN_STR。
 * 其餘欄位照規格先寫好，給 DEV-DUN-b（明雷、照明）、c（房間內容）、d（掉落層級、深層倍率）接手。
 */
'use strict';
(function () {
  const D = window.SHL_DATA;
  // 規模（3.1、3.5）：core 核心層、deep 深層、grid 網格、open 打通比例、loop 迴圈機率、minMain 主線最短步數、reset 幾日換一輪
  D.DUN_SIZE = {
    s: { core: 2, deep: 0, grid: [7, 4], open: 0.6, loop: 0.08, minMain: 6, reset: 1 },
    m: { core: 3, deep: 1, grid: [9, 5], open: 0.6, loop: 0.12, minMain: 8, reset: 7 },
    l: { core: 4, deep: 2, grid: [11, 6], open: 0.6, loop: 0.12, minMain: 10, reset: 30 },
  };
  // 一層放多少（3.3）；DEV-DUN-a 只放 mon（全部當一般怪群，菁英由 DEV-DUN-c 從裡面挑）
  D.DUN_COUNT = {
    s: { mon: 2, elite: 1, chest: 1, event: 1, gather: 1, trap: 2, rest: [0, 0.5] },
    m: { mon: 5, elite: 1, chest: 2, event: 2, gather: 1, trap: 3, rest: 1 },
    l: { mon: 7, elite: 2, chest: 3, event: 2, gather: 2, trap: 4, rest: 1 },
  };
  D.DUN_MON = { sense: 3, beastAdd: 1, slowAdd: -1, fast: 12, slow: 6, lostSteps: 4, alertRange: 3, baitSteps: 6, trapSteps: 3, deepSense: 1, minFromUp: 3 };
  // view0：DEV-DUN-a 的固定視野（沿路 2 步）；DEV-DUN-b 改成 1＋照明值
  D.DUN_LIGHT = { view0: 2, max: 3, lantern: { add: 2, oil: 'veg_oil', steps: 48 }, torch: { add: 1, cost: [['wood', 1], ['tinder', 1]], steps: 12 }, litSense: 1 };
  // 步（4.1、5.3、5.5）：min 一步幾分鐘、fat 一步疲累；stairs 上下樓幾步；shortcut 熟路每層幾小時；outH 撤出每層幾小時
  D.DUN_STEP = { min: 5, fat: 0.25, open: 3, pick: 6, disarm: 3, event: 6, herb: 12, ore: 24, rest: 12, listen: 1, stairs: 3, shortcut: 0.25, outH: 0.5 };
  D.DUN_DEEP = { hp: 0.2, dmg: 0.1, lockAdd: 0.1, mist: 3 };
  D.DUN_ELITE = { hp: 1.5, dmg: 1.2 };

  // ---------- 亂葬古窯：第一座改新制（8.1：小型、2 層、每日換輪）----------
  // floors 留著：localBeast（夜裡在地城外遇到的野獸）還讀第一層的敵人
  const GY = D.DUNGEONS.guyao;
  GY.size = 's'; GY.theme = 'kiln';
  GY.floorNames = ['窯口', '窯底'];
  GY.pool = { 1: [['corpse'], ['wolf', 'wolf'], ['corpse', 'bug']], 2: [['corpse', 'corpse'], ['corpse', 'wolf']] };
  GY.boss.foes = ['corpse_king'];
  // 掉落：DEV-DUN-d 換成甲1–甲6 之前，每打掉一群照舊用 loot／silver，王照舊用 boss

  D.DUN_STR = {
    size: { s: '小型', m: '中型', l: '大型' },
    kind: { up: '入口樓梯', down: '下樓梯', boss: '王房', room: '房', road: '道' },
    desc: {
      up: '來時的樓梯。站在這裡可以撤出，回到地城外頭。',
      upDeep: '往上一層的樓梯。站在這裡可以上樓，也可以撤出。',
      down: '往下的樓梯。站在這裡可以下樓，也可以撤出。',
      downEnd: '最底下了。站在這裡可以撤出。',
      boss: '王守在這裡。',
      room: '一間石室。',
      road: '窄窄的一段路。',
    },
    head: { floor: '{size}・第 {f} 層／{n}', view: '視野 {v}', left: '這一輪還有 {d} 日', risk: '風險 {r}' },
    door: {
      title: '地城外頭', floors: '共 {n} 層・這一輪到過第 {d} 層', floors0: '共 {n} 層・這一輪還沒進去過',
      enter: '進去', shortcut: '走熟路到第 {f} 層（{m} 分鐘）', leave: '離開・地圖', drops: '聽說裡頭有：{d}',
      note: '每次進去，裡面的路都是新的；同一輪再進來，路不變。',
    },
    side: { see: '看得到的', none: '附近沒看到什麼', away: '{n} 步', idle: '沒發現你', boss: '守著王房', run: '本趟', runLine: '銀 {s}・裝 {e}・打掉 {k} 群' },
    btn: { down: '下樓（3 步）', up: '上樓（3 步）', out: '撤出（{m} 分鐘）', outNo: '撤出（在樓梯才有）' },
    hint: {
      def: '點相鄰的格走一步；點遠處見過的格，沿已知的路自動走。',
      here: '你在這裡。', far: '走過去 {n} 步（{m} 分鐘）・疲累 +{f}・沿已知的路', no: '現在走不到：路上有擋著的怪，或還沒走通。', mon: '　碰上就開戰。',
    },
    log: {
      enter: '你走進{name}・{floor}。', down: '你走下樓梯，來到{floor}。', up: '你走上樓梯，回到{floor}。',
      out: '你沿來時的熟路退出{name}，花了 {m} 分鐘。', shortcut: '你沿熟路直接走到{floor}的入口。',
      stop: '你停下腳步：{what}出現在視野裡。', boss: '王倒下了。', deep: '王房旁邊的石壁塌開，露出往下的樓梯。',
      noPath: '沒有見過的路可以走到那裡。', notStair: '只有站在樓梯上才能撤出。',
    },
  };
})();
