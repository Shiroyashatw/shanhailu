/* 《山海錄》地點模板的資料（DEV-NODE；依據 docs/specs/SPEC-NODE.md）
 * D.SITES[點位編號] 一筆就開一個地點；名稱、座標、分區、描述從地圖點讀，路網、場景、圖示由 js/sites.js 自動推得。
 * 欄位（全部可省略）：id、look、ic、risk、wood、water、shelter、exposed、points [[種類, 物品或敵人, 每日上限, 每幾日補一次?]]、
 *   ambush、svc [{type, name, npc, ...建築欄位}]、attach（{to}／{via}）、toll {owner, fee, check, free}、acts（看碑、歇腳…）、
 *   hidden、explore、visit、jur。
 * D.SITE_ALIAS[點位編號] = [地點, 建築或 null]：鎮內點，點了就前往那個鎮並打開那棟建築。
 * 須在 js/data.js 之後、js/sites.js 之前載入。 */
'use strict';

(function () {
  const D = window.SHL_DATA;
  if (!D) return;

  D.SITES = {
    // ---------- 4.1 採集點（11）；產量比既有野外低（Q6 甲） ----------
    'YJ-11': { look: 'herb', risk: '低', points: [['herb', 'herb_zx', 2]], attach: { to: 'qingwu' } }, // 投影剛好落在 85% 邊界上，照規格寫死成末端
    // 下面 FZ-07、YJ-02 也照第 4 節的表寫死成末端（自動規則會分別插進 fuzhao–jiku 23%、yizhan–chakou 84%）
    'YJ-12': { look: 'herb', points: [['herb', 'leaf_qx', 2]] },
    'YJ-13': { look: 'ore', wood: '中', points: [['ore', 'ore_fe', 2]] },
    'YK-06': { look: 'ore', wood: '少', points: [['ore', 'ore_xs', 1], ['ore', 'ore_fe', 1]] }, // 勢力欄「爭：窯幫／千機閣」只顯示
    'YK-11': { look: 'ore', wood: '少', shelter: '坑道', points: [['ore', 'ore_fe', 2]] },
    'YK-12': { look: 'ore', wood: '少', shelter: '坑道', points: [['ore', 'ore_fe', 1], ['ore', 'ore_cu', 1]] },
    'FZ-03': { look: 'herb', risk: '高', wood: '少', points: [['herb', 'vine_du', 1, 0, { s: [0, 1, 0, -1] }]] }, // 第 8 節第 2 項驗算後由 2 調成 1（腐骨沼一帶連採的一日行程每小時不超過 +20%）
    'FZ-04': { look: 'water', risk: '高', wood: '少', water: true, points: [['herb', 'leech_gland', 1, 0, { s: [0, 0, 0, -1] }], ['track', 'leech', 1]] },
    'GD-41': { look: 'stone', wood: '少', points: [['ore', 'ore_fe', 1]] },
    'SJ-10': { look: 'bone', risk: '極高', wood: '少', points: [['ore', 'bone_relic', 1, 15]] }, // 規格是每日 1；第 8 節第 2 項驗算後改成每 15 日補一次（神骨碎片一件 34–48 兩，是收入超標的主因）
    'SJ-05': { look: 'trail', points: [['track', 'wolf', 1]] }, // 獸潮期間蹤跡上限 +1：沿用 nodeState 的「獸潮獸跡多」

    // ---------- 4.2 聚落（5）：借宿 5–6 兩，睡法同通鋪、不清侵蝕 ----------
    // asInn：借宿照客棧的規矩，兇名與通緝不收（第 8 節第 1 項驗算：兇名改睡灰窯鎮旁的棚戶，120 天存活從 0% 跳到九成，抵掉 FIX-SURV 的難度）
    'GD-12': { look: 'hut', svc: [{ type: 'market', name: '棚戶小攤', npc: { name: '窯工婆子', title: '棚戶小攤' }, stock: [['salt', 4, 4], ['bread', 3, 6], ['wood', 1, 8]] },
      { type: 'bone', name: '棚戶通鋪', npc: { name: '老窯工', title: '棚戶' }, lodge: 5, asInn: true }] },
    'GD-49': { look: 'hut', svc: [{ type: 'tea', name: '施粥棚', npc: { name: '施粥的老漢', title: '關外難民營' }, tea: 1 }] }, // 茶水與打聽；施捨一碗 1 兩；沒有借宿
    'YJ-15': { look: 'hut', svc: [{ type: 'market', name: '藥農收草', npc: { name: '藥農', title: '藥農棚' }, buys: ['herb'], buyMult: 0.9, stock: [] },
      { type: 'bone', name: '藥農草棚', npc: { name: '藥農的老娘', title: '藥農棚' }, lodge: 5, asInn: true }] },
    'YK-08': { look: 'hut', svc: [{ type: 'market', name: '礦戶收料', npc: { name: '礦工媳婦', title: '赤石礦戶' }, buys: ['ore'], stock: [] },
      { type: 'bone', name: '礦戶矮屋', npc: { name: '老礦戶', title: '赤石礦戶' }, lodge: 5, asInn: true }] },
    'FZ-06': { look: 'hut', water: 'boiled', wood: '少', svc: [{ type: 'market', name: '水寨貨棚', npc: { name: '沼民寨主', title: '沼民水寨' }, buys: ['ore'], buyOnly: ['bog_iron'], stock: [['antidote', 8, 3], ['leech_gland', 12, 2]] }, // 蛭腺 12 兩：議價 1.15 以下買來轉賣不賺（tools/audit_econ.js 8-2）
      { type: 'bone', name: '水寨竹樓', npc: { name: '寨主的女兒', title: '沼民水寨' }, lodge: 6, asInn: true }] }, // 不必喝生水：水寨有煮過的水

    // ---------- 4.3 地標（9） ----------
    'GD-19': { look: 'stone', acts: [{ k: 'read', label: '看碑', note: '半小時', codex: 'c_warlord', text: '碑面被人刮過，里數看不清。碑腳壓著一張發黃的告示。' }] },
    'GD-20': { look: 'pavilion', shelter: '涼亭', acts: [{ k: 'nap', label: '歇腳', note: '2 小時・疲累 −20・不收錢' }] },
    'GD-21': { look: 'stone', acts: [{ k: 'ways', label: '看石', note: '附近 3 個地點的方向與時數' }] },
    'GD-22': { look: 'bridge', water: true },
    'GD-23': { look: 'beacon', svc: [{ type: 'tower', name: '廢烽台', npc: { name: '烽台', title: '沒人再點火' } }] },
    'FZ-02': { look: 'bone', points: [['ore', 'bone_relic', 1, 15]] }, // 規格是每 3 日補一次；第 8 節第 2 項驗算後改成每 15 日（同神骨堆）
    'FZ-07': { look: 'pole', attach: { to: 'fuzhao' }, acts: [{ k: 'pole', label: '看標竿', note: '今天腐骨沼一帶的路險 ×0.9', at: 'fuzhao', mul: 0.9 }] },
    'SJ-02': { look: 'trail', acts: [{ k: 'tracks', label: '看蹄痕', note: '下一次獸潮往哪裡' }] },
    'SJ-15': { look: 'mistwall', acts: [{ k: 'mist', label: '看霧牆', note: '侵蝕 +2', corrupt: 2, codex: 'c_mist', text: '霧牆就在一步之外，紅得發暗。看久了，耳朵裡有細細的雞啼。' }] },

    // ---------- 4.4 廟壇（1） ----------
    'YJ-02': { look: 'shrine', attach: { to: 'chakou' }, svc: [{ type: 'shrine', name: '岔口小祠', npc: { name: '小祠', title: '山神小廟' } }] },

    // ---------- 4.5 關口：YJ-04 岔口路障第一批不開（Q3 甲） ----------
    'GD-40': { look: 'gate', toll: { owner: '白虎軍', fee: 2, check: true, free: { dawn: 10 } },
      acts: [{ k: 'look', label: '看稅卡', note: '半小時', text: '稅兵坐在橫木這頭，破曉軍團的護民哨站在對面。兩邊隔著一條路對看，誰也不先開口。' }] },
    'YK-09': { look: 'gate', wood: '少', jur: 'wang', toll: { owner: '白虎軍', fee: 2, check: true }, // 稅兵查的是王法的案（窯礦坡本身不在管轄內）
      acts: [{ k: 'look', label: '看稅卡', note: '半小時', text: '稅兵坐在礦車旁數錢，數一枚咬一枚。' }] },
    'GD-11': { look: 'gate', acts: [{ k: 'look', label: '看稅卡', note: '第一批不收（Q4 甲）', text: '一根橫木、兩個兵，攔在城外官道上。過了卡就上大路，稅兵也懶得起身' }] },
  };

  // 3.7 鎮內點別名（21）
  // layout80 A6（loc-gd11-v0.1）：穿過灰礦坡稅卡進灰窯時，風味與系統字並列顯示（不拼成一句；js/stage3d_e3_outside.js）
  D.STR_A6 = { 'gd11.enter_flavor': '穿過灰礦坡稅卡，灰窯的窯煙從官道那頭浮上來', 'sys.autosave': '已存檔', 'sys.travel_time': '自{from}出發，經{via}，{t} 小時後抵達{to}' };
  D.SITE_ALIAS = {
    'GD-02': ['huiyao', 'hy_market'], 'GD-03': ['huiyao', 'hy_inn'], 'GD-04': ['huiyao', 'hy_apoth'], 'GD-05': ['huiyao', 'hy_smith'],
    'GD-06': ['huiyao', 'hy_board'], 'GD-07': ['huiyao', 'hy_shrine'], 'GD-09': ['huiyao', null],
    'GD-14': ['yizhan', 'yz_tea'], 'GD-15': ['yizhan', 'yz_peddler'],
    'GD-25': ['duyin', 'dy_market'], 'GD-26': ['duyin', 'dy_inn'], 'GD-27': ['duyin', 'dy_smith'], 'GD-28': ['duyin', 'dy_apoth'],
    'GD-29': ['duyin', 'dy_board'], 'GD-30': ['duyin', 'dy_tower'], 'GD-32': ['duyin', null],
    'GD-43': ['poxiao', 'px_drill'], 'GD-44': ['poxiao', 'px_quarter'], 'GD-45': ['poxiao', 'px_medic'], 'GD-46': ['poxiao', 'px_board'],
    'SJ-09': ['shigu', 'sg_tent'],
    'GD-39': ['duyin', 'hx_dice'], // DEV-CASINO：鬼市骰坊在後巷（hx_dice.via＝duyin，到了渡陰關再進後巷、打開骰坊）
  };

  // DEV-ART2-a（SPEC-ART2 第 13 節追加「點的位置要修正」）：輿圖上的顯示位置 [x, y]（原生座標）。可省略；只改畫在哪與路線怎麼畫，
  // 路網、距離、時數照地圖點的座標算，不動。挪的時候守住相對方位（誰在誰的哪一邊、在路的哪一側）。
  D.NODE_AT = {
    luzhang: [170.2, 144],  // 岔口路障：原本離野徑岔口 7%（1.4 格），中倍率就跟岔口併成一群；沿往赤石廢礦的野徑往西南挪到下一個折點
    jiku: [183.6, 144],
    // DEV-ART2-c：立牌上場後還擠在一起的幾對（只改畫在哪；關卡仍在原本那條路的折線上）
    gd40: [147.4, 136.5],   // 關前稅卡：離破曉營只有 3 格，沿官道往渡陰關挪 2.4 格（仍在關外亂石灘與破曉營之間的路上）
    liekou: [137.3, 159.2], // 酉神裂口：離撿骨師營地 4.1 格，往南挪到 4.9 格（再遠會出預設視野；遠看照舊跟營地併成一群）
    zz18: [128.2, 135.2],   // 鹽井村：離鎮西城 4 格，順著兩地之間的路往東南挪
    yachao: [176.8, 144.4], // 鴉巢：離野徑岔口 2 格（聽說之後兩張立牌疊在一起），往東南挪到岔口與腐骨沼之間
    qingwu: [162, 144],     // 青霧藥林：原本圖示正壓在河上；往東挪 2 格到河東的林子裡（仍在岔口之西、古窯之東）     // 沉淵祭窟：原本壓在灰窯鎮—腐骨沼那條野徑上；往東挪 1.6 格離開路（仍在路的東側）
  };
})();
