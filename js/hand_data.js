/* 《山海錄》對人下手（DEV-HAND；依據 docs/specs/SPEC-EVIL.md v0.2 第 3、6 節）— 常數 D.HAND、字串 D.HAND_STR
 * 載入時掛上去（不改別人的檔）：動作類別登記到 D.NPC.ACT、「鎮民」敵人、麻布袋兩件物品與上架、好感的 kidnap、牙行的「收散人」註冊。
 * 新行為 kidnap、新罪名 abduct 在 js/law_data.js（規格第 13 節指定的檔）；世間誌事件 taken、returned 在 js/npc_data.js 的 EVS。
 */
'use strict';

(function () {
  const D = window.SHL_DATA;

  D.HAND = {
    // SPEC-CHILD：每個動作先過 SHL_NPC.canTarget。搶、打、殺 normal（16 歲以上）；迷昏、綁、勒贖、賣牙行 adult（18 歲以上，SPEC-EVIL 3 節第 6 條）
    ACTS: { rob: 'normal', assault: 'normal', kill: 'normal', knockout: 'adult', kidnap: 'adult', extort: 'adult', traffic: 'adult' },
    V: { street: [1.0, 0.6], road: 0.3, trail: 0.1, camp: 0.3 },   // 在場機率：街上 [白天, 黑夜]、官道、野徑、聚落（黑夜）
    PATROL: { k: 0.3, nightMult: 0.5, max: 2 },                     // 城裡動手：0.3 × Geff 引來 min(2, Geff + 1) 名巡邏兵
    THREAT: { a: 0.35, kKou: 0.05, kShuo: 0.008, lo: 0.05, hi: 0.95 }, // 威嚇成功率（lo、hi 取值：規格沒寫上下限，照盤查說服的界）
    ROB: { resident: [2, 10], street: [1, 5], till: [10, 30], itemP: 0.3, items: ['bread', 'tea', 'salt', 'herb_zx'] },
    DRUG: { a: 0.45, kShen: 0.03, kTou: 0.004, known: 0.25, knownFam: 5, asleep: 0.20, lo: 0.10, hi: 0.90, seeYou: 0.5 },
    SACK: { price: 3, wt: 1, stack: 3, person: 50 },
    WAKE: { drug: 4, knock: 2, redoseMax: 3, breakP: 0.2, tiedP: 0.1 },
    HOLD: { camp: 24 },
    HURT_DAYS: 3,
    RANSOM: { resident: [20, 30, 40], post: [60, 100, 150], report: { kin: 0.3, boss: 0.6, perStep: 0.1 }, at: 'chakou', guards: 2, favor: -10 },
    // 賣給牙行（收散人）：契價 × 0.5，買主由牙行挑（兵源、換骨、祭品、九尾樓）
    LOOSE: { bing: 15, huangu: 19, jipin: 22, qinglou: 20 },
    WORLD_SNATCH: { b: 40, every: 10, p: 0.3, town: 'huiyao', at: ['chakou', 'luzhang'], foes: ['bandit', 'bandit'], reward: 15, days: 10 },
    CAMPS: ['GD-12', 'GD-49', 'YJ-15', 'YK-08', 'FZ-06'],           // 野外聚落與關外難民營（SPEC-NODE 4.2）：黑夜才有下手鈕
    ROAD_P: 0.3,                                                    // 埋伏抽到行人時，30% 換成具名路人
    FAVOR_KIDNAP: -10,
  };

  // ================= 動作類別（SPEC-CHILD 3.5：其他系統登記自己的動作） =================
  if (D.NPC && D.NPC.ACT) Object.assign(D.NPC.ACT, D.HAND.ACTS);

  // ================= 「鎮民」敵人模板：劫匪數值 ×0.6（不掉錢、不掉東西；圖用鎮民的路人圖） =================
  const B = D.ENEMIES.bandit, m = 0.6;
  D.ENEMIES.townsman = Object.assign({}, B, { name: '鎮民', g: '民', ic: 'fig_man', hp: Math.round(B.hp * m), dmg: B.dmg.map((x) => Math.round(x * m)), heavy: B.heavy.map((x) => Math.round(x * m)), silver: undefined, drop: undefined });

  // ================= 物品：麻布袋、麻布袋（有人） =================
  D.ITEMS.sack = { name: '麻布袋', g: '袋', ic: 'parcel', wt: D.HAND.SACK.wt, stack: D.HAND.SACK.stack, type: 'tool', desc: '粗麻縫的大袋子，裝得下一個人。' };
  // 不能賣（quest 類）；從行囊拖出去＝放走
  D.ITEMS.sack_person = { name: '麻布袋（有人）', g: '袋', ic: 'parcel', wt: D.HAND.SACK.person, stack: 1, type: 'quest', desc: '袋裡是你扛著的人。拖出行囊就是放他走。' };
  Object.keys(D.PRICES).forEach((t) => { D.PRICES[t].sack = D.HAND.SACK.price; });
  // 上架：岔口黑攤、鬼市、驛站行商（常備貨，排在最前面；不吃 S.rng）
  const shelf = (bid, key) => { const X = D.BUILDINGS[bid]; if (X) X[key] = [['sack', D.HAND.SACK.price, 3]].concat(X[key] || []); };
  shelf('heitan_0', 'stock'); shelf('houxiang_0', 'stock'); shelf('yz_peddler', 'fixed');

  // ================= 牙行：收散人（規格 6.4.5；SPEC-DARK 的後巷三棟由 DEV-DARK-b 改，這裡只補一個旗標） =================
  const YH = Object.keys(D.BUILDINGS).find((b) => D.BUILDINGS[b].place === 'houxiang' && D.BUILDINGS[b].name === '牙行');
  if (YH) D.BUILDINGS[YH].handLoose = true;

  // ================= 地方好感：被看見綁人 −10（SPEC-FAVOR 讀 law.deed） =================
  if (D.FAVOR && D.FAVOR.DEED) D.FAVOR.DEED.kidnap = D.HAND.FAVOR_KIDNAP;
  if (D.FAVOR_STR && D.FAVOR_STR.why) Object.assign(D.FAVOR_STR.why, { kidnap: '被看見綁人', ransom: '勒贖' });
  if (D.NPC_STR) { Object.assign(D.NPC_STR.ev, { taken: '不見了', returned: '回家了' }); D.NPC_STR.cause.missing = '下落不明'; }

  D.HAND_STR = {
    act: '下手', actNote: '搶、打、殺、迷昏帶走',
    till: '搶櫃', tillSub: '拿當日的營收・一晚一次', tillGot: '你撬開櫃子，拿走 {n} 兩。', tillFace: '{who}就在屋裡。你當著他的面把櫃裡的 {n} 兩拿走了。', tillEmpty: '櫃子今晚已經被翻過，空的。', // 夜裡上門（DEV-NPC-B2 的入口）
    doorDrug: '迷昏帶走', doorDrugSub: '要蒙汗藥與麻布袋', doorNo: '屋裡沒有{who}的動靜，你白跑了一趟。', doorCant: '下不了手。',
    passers: '對路人下手', passersNote: '挑一個街上的人', passersTitle: '街上的人', passersText: '你看著來往的人，挑一個。', none: '沒有可以下手的人。',
    camp: '夜裡下手', campNote: '聚落・黑夜',
    title: '下手・{name}',
    textStreet: '{name}走在街上，沒注意到你。', textRoad: '一個趕路的人走近了：{name}，背著一個小包袱。', textCamp: '夜深了，{name}一個人在棚子外頭。', textDoor: '{name}睡著了。',
    threat: '威嚇', threatNote: '交出錢來・成功率 {p}%', fight: '動手', fightNote: '打一場・鎮民', drug: '下藥', drugNote: '蒙汗藥 ×1・成功率 {p}%', drugNone: '沒有蒙汗藥', leave: '算了', leaveNote: '什麼也不做',
    patrol: '巡邏聽到動靜趕來了：巡邏兵 ×{n}。',
    gave: '{name}把錢交了出來：{n} 兩{item}。', item: '、{what}',
    threatFail: '{name}不吃這一套，拔腿要喊。', drugFail: '{name}察覺水裡不對，大喊起來！',
    drugOk: '{name}喝下了水，晃了兩下，倒了。', knocked: '{name}倒在地上，不省人事。',
    downTitle: '打倒了・{name}', downText: '{name}躺在地上，起不來了。',
    search: '搜身', searchNote: '拿走錢財，放他走', knock: '打昏', knockNote: '昏 2 小時', kill: '殺', killNote: '殺良・重罪',
    bag: '裝進麻布袋', bagNote: '用掉一個麻布袋・擄人', bagNone: '沒有麻布袋', walk: '走開', walkNote: '讓他躺著',
    searched: '你從{name}身上搜出 {n} 兩{item}。', killed: '你殺了{name}。', walked: '你走開了。', bagged: '你把{name}裝進麻布袋，扛上了肩。',
    let: '你收手了。', fled: '{name}跑了。',
    carry: '扛著：{name}', carryAwake: '醒著', carrySleep: '昏睡・約 {h} 小時後醒', held: '關在這裡：{name}',
    dose: '補藥', doseNote: '蒙汗藥 ×1・+4 小時', doseMax: '一天最多 3 份', put: '放下', putNote: '關在這裡・最多 24 小時，你一走他就跑', pick: '扛起來', pickNote: '帶著走',
    free: '放走', freeNote: '解開袋子讓他走', killC: '殺', killCNote: '被縛的人・−100',
    ransom: '勒贖', ransomNote: '送口信給{payer}', ransomNone: '沒有人會付錢', ransomTitle: '勒贖・{name}', ransomText: '口信送給{payer}。開多少？明天黑夜在{at}交錢。', ask: '開價 {n} 兩', askNote: '對方報官的機會 {p}%',
    payer: { kin: '他的家人', boss: '他的東家' },
    ransomSent: '口信送出去了：{n} 兩，明天黑夜在{at}。', wait: '等交錢', waitNote: '{name}・{n} 兩', ransomLate: '交錢的時候過了，沒有人來。',
    paidOff: '對方把 {n} 兩放下就走。你放了{name}。', trap: '來的不是家人，是埋伏的巡邏兵！',
    freed: '你放了{name}。他跌跌撞撞地走了。', woke: '{name}醒了。', escaped: '{name}掙脫了，跑回家去。', heldEscaped: '你一離開，{name}就掙脫跑了。', heldLate: '關太久了，{name}趁你不注意跑了。',
    found: '守衛打開麻布袋：裡面是{name}。', gateTitle: '城門搜出擄來的人', houxiang: '後巷的人看見你扛著一個麻布袋。黑水盟記下了。',
    loose: '交人（收散人）', looseNote: '{name}・牙行付 {n} 兩', looseNo: '牙行不收這個人。', sold: '牙行收下了人，付了 {n} 兩。帳上記了一筆。',
    rescueQ: '救回{name}', rescueWhere: '{at}：綁匪 ×2', rescueGo: '救人', rescueGoNote: '綁匪 ×2', rescued: '你救下了{name}，帶他回家。',
    snatch: '{town}有人被綁走了：{name}。委託板貼出了救人的告示。', snatchBack: '{name}的家人湊了錢，把人贖回來了。',
  };
})();
