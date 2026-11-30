/* 《山海錄》地城改版的資料（SPEC-DUN v0.2 第 11.1 節；DEV-DUN-a 網格與探索框架）
 * 一座地城有 size 欄＝走新制（js/dun.js）；沒有的照舊（game.js dungeonDelve）。DEV-DUN-a 只把亂葬古窯改過來，
 * 其他三座等 DEV-DUN-d 搬。
 * DEV-DUN-a 用到的：DUN_SIZE、DUN_COUNT.mon、DUN_STEP 的 min／fat／stairs／shortcut／outH、DUN_STR。
 * DEV-DUN-b 用到的：DUN_MON（感知、移動、狀態的步數）、DUN_LIGHT（照明值、提燈、火把、照明術接口）、DUN_STEP.listen／trap／meat、提燈 lantern。
 * 其餘欄位照規格先寫好，給 c（房間內容）、d（掉落層級、深層倍率）接手。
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
  // 怪物（4.2–4.7）：sense 基本感知、beastAdd 野獸 +1、slowAdd 慢的 −1；spd ≥fast 快、≤slow 慢；lostSteps 追丟幾步回家；alertRange 打完一場幾步內的怪群過來看；
  //   baitSteps 吃餌幾步、baitAdd 餌在感知 +幾格內會被聞到；trapSteps 夾住幾步、trapHp 夾過的開場少幾成生命；deepSense 深層每深一層 +1；
  //   loadAdd 沉重以上 +1；quietLv 探幽幾級起 −1；hear0／hearPer 側耳細聽聽得到 hear0＋floor(探幽÷hearPer) 步；minFromUp 離入口幾步起放怪
  //   over：個別敵人覆寫 { sense, mv: 'fast'|'norm'|'slow', mode: 'guard'|'patrol' }，沒寫就照 spd、beast 推（4.2 的表）
  D.DUN_MON = { sense: 3, beastAdd: 1, slowAdd: -1, fast: 12, slow: 6, lostSteps: 4, alertRange: 3, baitSteps: 6, baitAdd: 2, trapSteps: 3, trapHp: 0.15, deepSense: 1,
    loadAdd: 1, quietLv: 50, hear0: 3, hearPer: 25, minFromUp: 3,
    // 2026-11-30 依製作人決定調整：darkSub 熄燈時還沒盯上你的怪感知再減幾格、darkMin 這時的下限（一般怪 3−3＝0、慢的 0、野獸 4−3＝1，嗅覺型仍比較難摸）；
    //   react 怪剛發現你之後幾步不動（這一步看得出牠剛發現你，下一步才靠近）
    darkSub: 3, darkBeast: 3, darkMin: 0, react: 1,
    over: { corpse: { mv: 'slow' } } }; // DEV-ATB-3 把窯屍的戰鬥速度 6 → 8，地城裡仍當慢的（每 2 步走 1 格、感知 2、守點），照規格 4.2 的表
  // 照明（5.1–5.2）：照明值 0–max，視野＝1＋照明值；提燈 +2 一份油 48 步；火把 +1 柴＋火折子 12 步；照明術 +2（接口，DEV-MAGIC 呼叫 SHL_DUN.lightSpell）；亮著感知 +litSense
  D.DUN_LIGHT = { max: 3, lantern: { add: 2, oil: 'veg_oil', steps: 48 }, torch: { add: 1, cost: [['wood', 1], ['tinder', 1]], steps: 12 }, spell: { add: 2 }, litSense: 1 };
  // 步（4.1、5.3、5.5）：min 一步幾分鐘、fat 一步疲累；stairs 上下樓幾步；shortcut 熟路每層幾小時；outH 撤出每層幾小時
  D.DUN_STEP = { min: 5, fat: 0.25, open: 3, pick: 6, disarm: 3, event: 6, herb: 12, ore: 24, rest: 12, listen: 1, stairs: 3, shortcut: 0.25, outH: 0.5, wait: 1, light: 1, meat: 1, trap: 3 };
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

  // 提燈（5.2；E2 甲：工具，放行囊就能點，不佔裝備格）。天星分號、天星關市常備 24 兩（DEV-DUN-c 跟回程卷軸一起上架）
  D.ITEMS.lantern = { name: '提燈', g: '燈', wt: 2, stack: 1, type: 'tool', desc: '地城裡照亮三步內的路，一份油燒四個時辰。亮著的燈也會讓怪物早一步發現你。' };
  // 回程卷軸（5.6；E5 甲）：60 兩，撿骨師的棚子、天星分號每日各 1 份；在地城裡讀 2 步，被碰上就打斷、不消耗
  D.ITEMS.scroll_back = { name: '回程卷軸', g: '回', wt: 0, stack: 3, type: 'tool', desc: '在地城裡念完（2 步），立刻回到外頭，這一趟拿到的都留著。念到一半被碰上就斷了，卷軸還在。' };
  ['huiyao', 'duyin'].forEach((t) => { if (D.PRICES[t]) { D.PRICES[t].lantern = 12; D.PRICES[t].scroll_back = 30; } });
  D.BUILDINGS.hy_market.stock.push(['lantern', 24, 2], ['scroll_back', 60, 1]);
  D.BUILDINGS.dy_market.stock.push(['lantern', 24, 2]);
  D.BUILDINGS.sg_tent.fixed = (D.BUILDINGS.sg_tent.fixed || []).concat([['scroll_back', 60, 1]]);

  // ================= DEV-DUN-c 房間內容（4b） =================
  // 主題（9.2）：陷阱、事件、採集點、箱子與行囊裡的材料。現在只有古窯（kiln）在用，其他給 DEV-DUN-d 搬遷
  D.DUN_THEMES = {
    kiln: { traps: ['rock', 'spike', 'trip'], events: ['bones', 'picker', 'seep', 'oldfire', 'wall', 'pack'], gather: [{ kind: 'ore', item: 'ore_fe', max: 2 }, { kind: 'ore', item: 'bone_dust', max: 1 }], mats: [['ore_fe', 1], ['herb_zx', 2], ['wood', 3], ['bone_dust', 1]], rise: true },
    abyss: { traps: ['gas', 'trip', 'rock'], events: ['altar', 'seep', 'bridge', 'echo', 'marks'], gather: [{ kind: 'ore', item: 'ore_xs', max: 1 }, { kind: 'herb', item: 'vine_du', max: 2 }], mats: [['ore_xs', 1], ['leech_gland', 1], ['bog_iron', 1]] },
    tomb: { traps: ['bolt', 'gas', 'spike'], events: ['bones', 'marks', 'altar', 'echo'], gather: [{ kind: 'herb', item: 'vine_du', max: 2 }], mats: [['ore_xs', 1], ['dogtag', 1], ['gu_page', 1]], rise: true },
    rift: { traps: ['mist', 'rock', 'trip'], events: ['picker', 'marks', 'bridge', 'wall'], gather: [{ kind: 'ore', item: 'bone_relic', max: 1 }, { kind: 'herb', item: 'blood_moss', max: 2 }], mats: [['bone_relic', 1], ['blood_moss', 1], ['dogtag', 1]], mist: true },
    lair: { traps: ['trip', 'rock'], events: ['bones', 'wall', 'pack', 'echo'], gather: [{ kind: 'herb', item: 'herb_zx', max: 2 }], mats: [['hide', 1], ['meat', 2]] },
    ruin: { traps: ['rock', 'trip'], events: ['bones', 'pack', 'oldfire'], gather: [{ kind: 'herb', item: 'herb_zx', max: 2 }], mats: [['wood', 3], ['pig_iron', 1]] },
  };
  // 陷阱（4b.1）：hpPct 扣生命上限幾成、hp 扣幾點、wound 照戰後傷口判（SHL_SICK.woundCheck）、sick [病, 基礎機率]、fat 疲累、dark 照明歸 0、cor 侵蝕
  D.DUN_TRAPS = {
    rock: { name: '落石', hpPct: 0.12, wound: true },
    gas: { name: '瘴氣', sick: ['zhang', 0.35] },
    spike: { name: '屍毒刺', hp: 6, sick: ['nong', 0.4] },
    trip: { name: '絆索', fat: 10, dark: true },
    mist: { name: '紅霧縫', cor: 2 },
    bolt: { name: '機關弩', hpPct: 0.15, wound: true },
  };
  // 察覺率＝clamp(det0＋(靈覺−10)×detLing＋探幽×detTan＋照明×detLight, detMin, detMax)，陷阱第一次進到視野 range 步內判一次；
  // 拆除成功率＝clamp(dis0＋探幽×disTan, dis0, disMax)；探幽 eventLv 起，視野裡的事件看得出是哪一件（不到只看得出「異樣」）
  D.DUN_TRAP = { det0: 0.25, detLing: 0.03, detTan: 0.006, detLight: 0.1, detMin: 0.1, detMax: 0.95, range: 2, dis0: 0.5, disTan: 0.01, disMax: 0.9, eventLv: 25 };
  // 寶箱（4b.2）：lockP 上鎖、upP 最遠死路的箱子用高一級的表、eqP 一件裝備（其餘一份材料）；撬鎖 pick0 徒手、pickAxe 帶礦鎬、每點膂力 pickLi、上限 pickMax
  // 掉落先照現行表（銀＝地城 silver、裝備＝地城 loot；高一級＝王的 loot），DEV-DUN-d 換成甲1–甲6
  D.DUN_CHEST = { lockP: 0.4, upP: 0.3, eqP: 0.5, pick0: 0.55, pickAxe: 0.85, pickLi: 0.02, pickMax: 0.95 };
  // 休息房（4b.4、5.5）：歇腳 12 步疲累 −10；生火照野外（柴 2、火折子 1、1 小時，一堆燒 4 小時）；睡 8 小時，沒火回復減半、有鋪蓋 ×1.25
  D.DUN_REST = { restFat: 10, fireSteps: 12, fireH: 4, sleepH: 8, sleepRec: 50 };
  // 菁英（3.3、7.1）：生命 ×1.5、傷害 ×1.2（D.DUN_ELITE）；掉落：銀 ×2＋必掉一件（照王的表）
  D.DUN_STEP.scroll = 2; D.DUN_STEP.recall = 12; D.DUN_STEP.fire = 12; D.DUN_STEP.sleep = 96;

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
    head: { floor: '{size}・第 {f} 層／{n}', view: '照明 {l}・視野 {v}', left: '這一輪還有 {d} 日', risk: '風險 {r}' },
    door: {
      title: '地城外頭', floors: '共 {n} 層・這一輪到過第 {d} 層', floors0: '共 {n} 層・這一輪還沒進去過',
      enter: '進去', shortcut: '走熟路到第 {f} 層（{m} 分鐘）', leave: '離開・地圖', drops: '聽說裡頭有：{d}',
      note: '每次進去，裡面的路都是新的；同一輪再進來，路不變。',
    },
    side: { see: '看得到的', none: '附近沒看到什麼', away: '{n} 步', boss: '守著王房', run: '本趟', runLine: '銀 {s}・裝 {e}・打掉 {k} 群',
      heard: '剛才聽到', heardLine: '{n} 處動靜（{t} 步前）', heardNone: '什麼也沒聽到（{t} 步前）' },
    // 怪群的狀態（4.4）：畫面上的字與格子角標
    st: { fresh: '剛發現你', home: '沒發現你', chase: '盯上你', back: '回去了', lure: '聞到肉味', bait: '在吃肉', stuck: '被夾住', dazed: '愣住' },
    badge: { fresh: '?!', chase: '!', back: '…', lure: '?', bait: '肉', stuck: '夾', dazed: '!' },
    btn: { down: '下樓（3 步）', up: '上樓（3 步）', out: '撤出（{m} 分鐘）', outNo: '撤出（在樓梯才有）',
      wait: '等（1 步）', listen: '側耳細聽（1 步）', dark: '熄燈', light: '點燈（1 步）', torch: '點火把（1 步）', meat: '丟生肉（1 步）', trap: '下夾子（3 步）' },
    tip: {
      wait: '原地等 5 分鐘，讓巡邏的走過去。', listen: '屏息聽 {n} 步內的動靜，牆擋不住聲音。', dark: '熄了燈只看得見相鄰格，但怪物也比較難發現你。',
      light: '點起提燈或剩下的火把（燈油剩 {l} 步、火把剩 {t} 步）。', torch: '用柴 1、火折子 1 點一支火把，照明 +1、燒 12 步。',
      meat: '在腳下丟一塊生肉：附近的野獸會先去吃，吃 6 步。', trap: '在腳下下一個捕獸夾：第一群走進來的怪被夾住 3 步，開戰時站不穩、少一成半生命。',
    },
    hint: {
      def: '點相鄰的格走一步；點遠處見過的格，沿已知的路自動走。',
      here: '你在這裡。', far: '走過去 {n} 步（{m} 分鐘）・疲累 +{f}・沿已知的路', no: '現在走不到：路上有擋著的怪，或還沒走通。', mon: '　碰上就開戰。',
    },
    log: {
      enter: '你走進{name}・{floor}。', down: '你走下樓梯，來到{floor}。', up: '你走上樓梯，回到{floor}。',
      out: '你沿來時的熟路退出{name}，花了 {m} 分鐘。', shortcut: '你沿熟路直接走到{floor}的入口。',
      stop: '你停下腳步：{what}出現在視野裡。', boss: '王倒下了。', deep: '王房旁邊的石壁塌開，露出往下的樓梯。',
      noPath: '沒有見過的路可以走到那裡。', notStair: '只有站在樓梯上才能撤出。',
      chased: '你停下腳步：{what}朝你追來了。', chasedDark: '你停下腳步：黑暗裡有東西朝你追來。', blocked: '你停下腳步：{what}擋在路上。',
      ambush: '{what}從暗處撲了上來！', seen: '{what}衝了過來。',
      wait: '你屏住氣等了一會兒。', listen: '你貼著石壁細聽：{what}。', listenNone: '你貼著石壁細聽：四下沒有動靜。', listenHit: '{n} 處有東西在動',
      dark: '你熄了燈，四周一下子黑了下來。', light: '你點起了燈。', oil: '你給提燈添了一份油。', lampOut: '提燈的油燒乾了。', torch: '你點起一支火把。', torchOut: '火把燒完了。',
      meat: '你在腳下丟了一塊生肉。', trap: '你在腳下布好一個捕獸夾。', trapHit: '{what}一腳踩進你的捕獸夾！', trapOpen: '對方腿上還夾著捕獸夾，站不穩。',
      broke: '做到一半被打斷了。', noLight: '身上沒有能點的燈（提燈要有油，火把要柴與火折子）。',
    },
  };
  // DEV-DUN-c 的字（房間內容、陷阱、回程）
  const X = D.DUN_STR;
  Object.assign(X.kind, { chest: '寶箱', chestOpen: '開過的箱子', gather: '採集點', gatherDone: '採盡的採集點', event: '異樣', rest: '休息房' });
  Object.assign(X.desc, {
    chest: '一口箱子{lock}。', lock: '，扣著一把生鏽的銅鎖', noLock: '，沒上鎖', chestOpen: '箱子已經空了。',
    gather: '{item}，還能{verb} {n} 次。', gatherDone: '已經採盡了。', herb: '採', ore: '挖',
    event: '這裡有點不對勁。', eventDone: '這裡沒什麼了。',
    rest: '一間有門的小室，門閂得上。閂上門，外頭的東西進不來。', restFire: '火還燒著。',
    trapNear: '旁邊有{name}。', elite: '精',
  });
  Object.assign(X.btn, {
    open: '開箱（3 步）', pick: '撬鎖（6 步）', disarm: '拆{name}（3 步）', herb: '採藥（12 步）', ore: '挖礦（24 步）', event: '{name}',
    rest: '歇腳（12 步）', fire: '生火（12 步）', sleep: '睡（8 小時）', scroll: '讀回程卷軸（2 步）', recall: '回程術（12 步）',
  });
  Object.assign(X.tip, {
    pick: '成功率 {p}%；失敗會觸發箱上的機關，可以再撬。', disarm: '成功率 {p}%；失敗就照觸發。', fire: '柴 2、火折子 1；一堆火燒 4 小時，睡覺時有火回復才足。',
    sleep: '睡 8 小時。門閂上了，怪物進不來；醒來門外可能有東西。', scroll: '念完就回到外頭，這一趟拿到的都留著。念到一半被碰上就斷，卷軸還在。',
    recall: '吟唱 12 步，被碰上就斷。',
  });
  Object.assign(X.log, {
    spot: '你察覺前面有{name}。', stopTrap: '你停下腳步：前面有陷阱。', sprung: '{name}！{fx}。',
    disarm: '你小心拆掉了{name}。', disarmFail: '手一滑，機關彈了出來。', picked: '鎖「喀」地一聲開了。', pickFail: '鎖沒撬開，箱上的機關彈了出來。',
    chest: '箱子裡有：{what}。', rest: '你閂上門歇了一會兒（疲累 −{n}）。', fire: '你在休息房裡生起火，能燒 {h} 小時。',
    sleep: '你閂上門睡了 {h} 小時，疲累 −{n}。', sleepCold: '沒有火，睡得不安穩。',
    scroll: '卷軸上的字一亮，你回到了{name}外頭。', scrollBreak: '念到一半被打斷了，卷軸還在。',
    recall: '咒文念完，你回到了{name}外頭。', recallBreak: '吟唱被打斷了。',
    escortOut: '撿骨人出了地城，連聲道謝，說回去一定跟撿骨師提你。', blessed: '供桌前那炷香的煙還在你身上，對方腳下一亂。',
  });
  X.fx = { hp: '生命 −{n}', fat: '疲累 +{n}', dark: '燈被打翻了', none: '沒傷著', silver: '銀 {n} 兩', lost: '（行囊滿，落在地上）' };
})();
