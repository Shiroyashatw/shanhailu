/* 《山海錄》黑市與壞事（DEV-BLACK；依據 docs/specs/SPEC-BLACK.md，規則本體在 SPEC-03、SPEC-02、SPEC-FAC 2.6）— 資料
 * 常數 D.BLACK、字串 D.BLACK_STR；另外在載入時補進：
 *   D.SITES：7 個新地點（黑攤、後巷與鬼市、私鹽道兩點、軍牌路兩點）＋岔口路障（YJ-04，斷路幫的買路錢）
 *   D.LAW：MARK_TYPES、CONTRA、Q_FREE、JUR_BLACK 名單、新的行為 aid_bandit、drug_spiked
 *   D.ENEMIES.escort_guard（行商護衛）、偷竊熟練度解鎖、懸壺社社規接上行為
 * 須在 js/sites_data.js 之後、js/sites.js 之前載入（sites.js 讀 D.SITES 產生地點）。暗路的邊在 js/black.js 載入時加。 */
'use strict';

(function () {
  const D = window.SHL_DATA;
  if (!D || !D.LAW) return;
  const L = D.LAW;

  // ================= 常數（數字照 SPEC-03 3.1–3.5、SPEC-02 5.2、SPEC-BLACK 第 6–9 節） =================
  D.BLACK = {
    // 渠道倍率 m（SPEC-03 3.2）：黑攤 0.50；鬼市 a×(1−c)，a 有記號 0.75、超量違禁 0.90；鹽驢棚照鬼市違禁 0.765；家屬軍牌 0.80
    CH: { stall: 0.5, guishiA: 0.75, guishiContraA: 0.9, yanlu: 0.765, family: 0.8, peddler: 0.5 },
    // 3.3 黑水聲望檔：抽成 c、洗貨費率 w、突查率
    TIERS: [{ min: 0, c: 0.15, w: 0.3, raid: 0.1 }, { min: 10, c: 0.12, w: 0.28, raid: 0.08 }, { min: 20, c: 0.1, w: 0.25, raid: 0.06 }],
    REP_DIV: 12, REP_MAX_DAY: 3,
    WASH_DAYS: 2, WASH_EXPIRE: 8, WASH_SLOTS: 6,
    CHECK: { a: 0.1, kq: 0.02, kn: 0.05, cap: 0.5 },   // 3.4 稅卡：P = min(0.5, (0.10 + 0.02·q + 0.05·n) × S_pub)
    ANLU_TOLL: 0.5, TOLL_AT: ['yanlupeng', 'shoupai'],  // 暗路過路費：每件違禁品或記號物 0.5 兩，合計向上取整
    INFORMER: 0.25,
    STEAL: { a: 0.3, kShen: 0.03, kTou: 0.006, lo: 0.05, hi: 0.85, drug: 0.35, drugDetect: 0.5, maxPrice: 100, hours: 0.5, street: [10, 24], streetP: [50, 0.6, 1.4], towns: ['duyin', 'huiyao', 'yizhan'], types: ['market', 'apoth', 'smith'], guan: ['dy_smith', 'px_quarter'] },
    // 7.1 埋伏【手算】：官道 行人 50%、行商 30%、巡邏 20%；野徑 行人 70%、行商 30%
    // SPEC-DARK 4.6（DEV-DARK-b）：埋伏 1 小時（Q2 甲）；行人 8–20、行商貨 2–3 件＋15–35 兩；扒錢袋 10–24 兩 ×（繁榮 P ÷ 50，夾 0.6–1.4）；店鋪偷上限 40 兩
    AMBUSH: { hours: 1, road: [['walker', 0.5], ['trader', 0.3], ['patrol', 0.2]], trail: [['walker', 0.7], ['trader', 0.3]], walker: [8, 20], goods: [2, 3], silver: [15, 35], guan: ['blade_short', 'ration'] },
    STAR_GOODS: ['salt', 'hide_fine', 'ore_cu', 'pot_hp'], // SPEC-DARK 4.6：鹽、完整獸皮、赤銅、金創藥水（渡陰關行情平均約 10.5 兩）
    // SPEC-DARK 4.6 世界後果（DEV-DARK-b）：偷成功該鎮治安 O 脈衝 −0.2；同鎮 7 日內被發現 3 次→鎮衙加派 7 日；劫天星行商灰窯繁榮 P −0.2；劫巡邏該處加派 5 日
    //   野徑劫道在斷路幫地盤（at，與 YJ- 模板地點）累計 3 次→搶地盤 10 日：路障買路錢 ×3、進地盤 0.3 遇劫匪 ×2；據點被端歸 0；黑攤「孝敬」劫來的貨 −1
    AFTER: { stealO: -0.2, watchN: 3, watchDays: 7, patrolDays: 5, starP: -0.2 },
    GANG: { n: 3, days: 10, toll: 3, ambushP: 0.3, at: ['chakou', 'luzhang', 'heitan'], pt: 'YJ-' },
    // 8.2 暗買主：對藥鋪收購價（藥鋪 ×1.15）再乘
    DRUG: { apoth: 1.15, guishi: 1.5, stall: 1.3, stallItems: ['pot_hp', 'antidote'] },
    RECIPES: ['r_mh', 'r_ruanjin', 'r_dc'], RECIPE_PRICE: 40, RECIPE_REP: 10, // Q9：40 兩，黑水聲望 10 以上
    RULE_P: 0.1, BAN_DAYS: 30, BAN_AT: ['hy_apoth', 'dy_apoth', 'px_medic'], // 8.3 懸壺社：眼線 0.10【手算】、除名後三處入口 30 日不賣
    JAIL_DRUG_P: 0.5,
    EXPOSE: { days: 3, mult: 2 },                      // 9 揭發鬼市：之後 3 個黑市日突查率 ×2【手算】
    JOB_H: 3,                                          // 接髒活花的時數（規格沒寫，取值）
    DARK: { yanlu: [['chakou', 'cangyan', 0.5], ['cangyan', 'yanlupeng', 1.5], ['yanlupeng', 'houxiang', 1]], junpai: [['shigu', 'junpaizhan', 1], ['junpaizhan', 'shoupai', 1], ['shoupai', 'houxiang', 2]] },
    DARK_NODES: { yanlu: ['cangyan', 'yanlupeng', 'houxiang'], junpai: ['junpaizhan', 'shoupai', 'houxiang'] },
    AMBUSH_EXTRA: ['cangyan', 'junpaizhan'],
    // 本包開的地點（點位、遊戲內編號）；DEV-NODE 的第一批驗收用來排除
    SITES: ['YJ-03', 'GD-35', 'YJ-17', 'YJ-18', 'SJ-17', 'SJ-18', 'YJ-04'], SITE_IDS: ['heitan', 'houxiang', 'yanlupeng', 'cangyan', 'shoupai', 'junpaizhan', 'luzhang'],           // 暗路上的兩個「只是經過」的點也能埋伏（野徑、黑水管轄）
  };

  // ================= 記號與違禁（SPEC-03 2.2、2.3） =================
  L.MARK_TYPES = {
    guan: { name: '白虎軍官物', by: ['checkpoint', 'dy_smith'], evil: 'light' },
    star: { name: '天星貨', by: ['checkpoint', 'star'], evil: 'light' },
    escort: { name: '鏢貨', by: ['checkpoint'], evil: 'light' },
    family: { name: '遺屬軍牌', by: ['px_quarter', 'sg_tent'], evil: 'mid' },
    tomb: { name: '古塚陪葬', by: [], evil: 'light', off: true },   // 第 3 期不出，欄位保留
  };
  L.CONTRA = ['salt', 'pig_iron'];
  L.Q_FREE = 16;
  // 10 黑水管轄：地點與兩條暗路的 6 條邊（邊以「排序後 a-b」記）
  L.JUR_BLACK.push('houxiang', 'heitan', 'yanlupeng', 'cangyan', 'shoupai', 'junpaizhan');
  Object.keys(D.BLACK.DARK).forEach((k) => D.BLACK.DARK[k].forEach(([a, b]) => L.JUR_BLACK.push([a, b].sort().join('-'))));
  // 新行為：資匪（中惡）；下藥被發現時善惡加一級（輕惡 −2 → 中惡 −8，差 6）
  L.DEEDS.aid_bandit = { cls: 'evil', base: 8, play: '黑攤賣藥給斷路幫（DEV-BLACK）' };
  L.DEEDS.drug_spiked = { cls: 'evil', base: 6, play: '下藥被發現（DEV-BLACK）' };
  ['steal', 'rob', 'fence_sell', 'contra_sell', 'wash', 'return_dogtag', 'expose_hs', 'smuggle', 'evade_tax'].forEach((k) => { if (L.DEEDS[k]) L.DEEDS[k].play = '已接（DEV-BLACK）'; });
  Object.assign(D.LAW_STR.deed, { aid_bandit: '資匪', drug_spiked: '下藥' });

  // ================= 敵人：行商護衛（bandit 的數值，名稱另取） =================
  if (D.ENEMIES.bandit) D.ENEMIES.escort_guard = Object.assign({}, D.ENEMIES.bandit, { name: '行商護衛', g: '護', silver: undefined, drop: undefined });

  // ================= 偷竊熟練度解鎖（SPEC-02 Q6 甲） =================
  const tou = (D.PROFS || []).find((p) => p.id === 'tou');
  if (tou) { tou.locked = false; tou.how = '偷東西'; }

  // ================= 懸壺社三條社規接上行為（SPEC-BLACK 8.3；假藥不在本包） =================
  const XH = D.ROUTES && D.ROUTES.xuanhu;
  if (XH && XH.rules) XH.rules.forEach((r) => {
    if (r.id === 'xh_poison') { r.deed = 'drug_spiked'; delete r.pending; }
    if (r.id === 'xh_evil') { r.deed = 'fence_sell'; delete r.pending; }
  });

  // ================= 新地點（DEV-NODE 模板） =================
  if (D.SITES) {
    const box = (x, y, w, h) => [x, y, w, h];
    Object.assign(D.SITES, {
      // DEV-BLACK 區塊（資料放在本檔，不改 js/sites_data.js）
      'YJ-03': { id: 'heitan', look: 'hut', ic: 'n_site_hut', jur: 'black', attach: { to: 'chakou' }, visit: '岔口邊上鋪一塊布，什麼貨都有。攤主不問你是誰，只問你帶了什麼。',
        svc: [{ type: 'market', black: 'stall', name: '岔口黑攤', npc: { name: '攤主', title: '斷路幫的人' }, buys: 'all', stock: [], hours: [0, 1440] }] },
      'GD-35': { id: 'houxiang', look: 'alley', ic: 'n_site_hut', jur: 'black', hidden: true, attach: { none: true }, risk: '低', wood: '少', visit: '窄巷、暗燈，沒人問名字。巷底有一扇不掛招牌的門。',
        svc: [
          { type: 'market', black: 'guishi', name: '鬼市', npc: { name: '黑水牙郎', title: '黑水盟' }, buys: 'all', stock: [], hours: [1200, 300], box: box(330, 92, 150, 112) },
          // SPEC-DARK 第 6 節（DEV-DARK-b）：三棟改成只收貨的黑買主（收什麼在各行會的 buyers，帶 at）；need 沒到時照舊只看一句 scout
          // 牙行另有別的服務（收散人，SPEC-EVIL 6.4.5）不看 need：用 DYN.bldActs 掛在 houxiang_1 上，進門不擋
          { type: 'market', black: 'yahang', name: '牙行', npc: { name: '牙行門房', title: '九幽殿' }, buys: 'all', stock: [], hours: [0, 1440], need: { blackRep: 10 }, scout: '門面乾淨，帳本上全是人名。門房看了你一眼：「今天不做生客。」', box: box(130, 92, 120, 100) },
          { type: 'market', black: 'jihun', name: '寄魂鋪', npc: { name: '寄魂鋪的老婦', title: '九幽殿' }, buys: 'all', stock: [], hours: [0, 1440], need: { carry: ['r_dc', 'beast_core'] }, scout: '貨架上擺著發紅的瓶子。老婦搖頭：「你身上沒有我要的東西。」', box: box(510, 92, 120, 100) },
          { type: 'market', black: 'huangu', name: '換骨暗診', npc: { name: '換骨樓的夥計', title: '換骨樓' }, buys: 'all', stock: [], hours: [0, 1440], need: { any: [{ carry: ['jigu'] }, { rank: ['honglu', 2] }] }, scout: '地下室傳出金屬聲。夥計擋在樓梯口：「樓下沒空。」', box: box(640, 120, 120, 90) },
          // DEV-14（SPEC-EVIL 8.2、題 7 甲）：九尾樓開棟，沿用建築框、黑夜營業；打聽、留宿、贖身、交接在 js/evil_jy.js
          { type: 'qinglou', name: '九尾樓', npc: { name: '樓裡的管事', title: '九尾樓' }, hours: [1200, 300], box: box(500, 236, 150, 96) },
        ] },
      'YJ-17': { id: 'yanlupeng', look: 'hut', ic: 'n_site_hut', jur: 'black', hidden: true, attach: { none: true }, risk: '中', visit: '一排鹽驢拴在棚下。鹽頭坐在鹽袋上數過路的人。',
        svc: [{ type: 'market', black: 'yanlu', name: '鹽驢棚', npc: { name: '鹽頭', title: '私鹽幫' }, buys: 'all', stock: [], hours: [0, 1440] }] },
      'YJ-18': { id: 'cangyan', look: 'trail', ic: 'n_site_mark', jur: 'black', hidden: true, attach: { none: true }, risk: '中' },
      'SJ-17': { id: 'shoupai', look: 'hut', ic: 'n_site_hut', jur: 'black', hidden: true, attach: { none: true }, risk: '中', visit: '一個蓋著帆布的小攤。帆布底下的軍牌一串一串。',
        svc: [{ type: 'market', black: 'shoupai', name: '收牌攤', npc: { name: '收牌的', title: '黑水盟' }, buys: 'all', stock: [], hours: [0, 1440] }] },
      'SJ-18': { id: 'junpaizhan', look: 'stone', ic: 'n_site_mark', jur: 'black', hidden: true, attach: { none: true }, risk: '中' },
      // SPEC-NODE Q3：岔口路障等劫道與買路錢一起開。照 Q3 乙的寫法收 3 兩買路錢；硬闖＝跟斷路幫打；據點被端（人手歸 0）後不收
      'YJ-04': { id: 'luzhang', look: 'gate', attach: { via: ['chakou', 'chishi'] },
        toll: { owner: '斷路幫', fee: 3, gang: true, ask: '橫木加蒺藜擋著路，旁邊坐著客氣的人：「過路的，買路錢 {fee} 兩。」你身上只有 {have} 兩。' },
        acts: [{ k: 'look', label: '看路障', note: '半小時', text: '橫木上綁著蒺藜，守路的人笑嘻嘻的，刀就擱在膝上。' }],
        svc: [{ type: 'den', name: '守路棚', npc: { name: '守路頭目', title: '斷路幫' }, hours: [0, 1440] }] }, // DEV-EVIL-QQ：窮奇寨的入口（守卡、拆路障、護送藥農在 js/evil_qq.js）
    });
  }

  // ================= 字串 =================
  D.BLACK_STR = {
    mark: '贓', washed: '洗過',
    refuse: '{name}把東西推回來：「這來路不乾淨，不收。」',
    noDark: '這東西不能在這裡賣。',
    informer: '店裡有個人多看了你兩眼，轉身出去了。（有人報了官）',
    recognized: '{name}一眼認出了封記：「這是我們的貨！」',
    famBack: '{name}認出這是遺屬的軍牌：「要還，就交到帳上來。」',
    hostile: '黑水的人把門擋住：「你壞了規矩，先把帳清了再說。」',
    guishiLocked: '巷底一扇沒有招牌的門，敲了沒人應。',
    guishiShut: '鬼市要等天黑才開。',
    checkpoint: '渡陰關關稅', checkText: '關稅的兵把你的擔子翻開。',
    tollCheck: '{name}・查驗',
    raid: '鬼市突查', raidText: '守關營的人衝進巷子，燈籠一盞盞亮起來！',
    toll: '私鹽幫收了買路錢 {n} 兩（{at}）。', tollShort: '私鹽幫的人搜不到幾個錢，罵了兩句放你過去。',
    unlockYanlu: '攤主壓低聲音：「要往關裡送貨，走鹽驢的路，不過關稅。」（地圖上出現私鹽道與軍牌路）',
    unlockGuishi: '有人塞給你一句口信：「天黑以後，渡陰關後巷，敲沒有招牌的門。」（鬼市開了門）',
    yanluRumor: '酒客喝多了：「私鹽幫有條驢道，從野徑岔口繞過關稅，直通關裡的後巷。」',
    houxiang: '後巷', houxiangNote: '進後巷・不花時間', street: '回到街上', streetNote: '回渡陰關街上・不查驗', streetNo: '巷口有守衛盯著，你不敢露臉。',
    pick: '扒錢袋', pickNote: '偷路人錢袋・一天一次', pickDrug: '下藥再扒', pickDrugNote: '用掉一份蒙汗藥・成功率 +35%',
    stole: '你順手摸走了{what}。', stoleFail: '手伸出去，被人一把抓住！', stoleDone: '今天在這裡已經下過手了。',
    stealBtn: '偷東西', stealTitle: '偷・{name}', stealNote: '被發現會盤查，這家今天收架', dis: { closed: '店已打烊，{t} 開', shelf: '店主收了貨架', cheap: '沒有 {max} 兩以下的貨', full: '行囊滿，缺 {n} 格' }, drugOn: '先下藥（蒙汗藥 ×{n}）', drugOff: '不下藥', drugNone: '沒有蒙汗藥',   // UIC-T1：stealNote＝B19f、dis＝B17a–d
    seen: '被看見了。', seenNoLaw: '被看見了，但這裡沒人管這種事。', caughtTitle: '偷竊被發現',
    ambush: '埋伏', ambushNote: '1 小時・白天才有人經過', ambushNight: '天黑了，路上沒有人經過。', ambushNone: '等了一個小時，路上一個人也沒有。',
    amb: {
      title: '埋伏', walker: '一個趕路的人走近了，背著一個小包袱。', trader: '一輛行商的騾車慢慢過來，車邊一個護衛。', patrol: '兩個巡邏兵沿著路走過來。',
      demand: '喝令交錢', demandNote: '不用打・8–20 兩・劫道', let: '放他過去', letNote: '什麼也不做',
      fight: '動手', fightTrader: '打護衛・劫道', fightPatrol: '打巡邏・劫道・傷官（重罪）', drug: '先下藥', drugNote: '蒙汗藥 ×1・護衛昏睡、不用打',
      gave: '那人嚇得把錢袋丟下就跑：{n} 兩。', drugged: '護衛喝下摻了藥的水，倒在車邊打呼。行商丟下車子跑了。', let2: '你縮回草叢，讓他過去了。', robbed: '劫到手了。',
    },
    gang: { force: '硬闖', forceNote: '不給錢衝過去：跟斷路幫的人打一場',
      turf: '你在斷路幫的地盤上劫了第 {n} 次。岔口那邊傳話過來：這條路是誰的，你心裡有數。（之後 {d} 日路障買路錢 ×3，進岔口一帶可能被埋伏）',
      ambush: '草叢裡竄出兩個斷路幫的人：「就是你在搶我們的路？」', tribute: '孝敬', tributeNote: '把劫來的貨交給斷路幫・不給錢・地盤帳 −1',
      tributeDone: '你把{what}放在攤上。攤主點點頭：「懂規矩。」（斷路幫的帳 −1）', tributeNone: '身上沒有劫來的貨可以孝敬。' },
    watch: '鎮衙在{town}加派了人手，這幾天下手更容易被看見。',
    scout: '偵察', scoutNote: '看一眼・服務還沒開',
    wash: '洗貨', washIn: '交件', washOut: '取件', washFee: '費用 {fee} 兩・{d} 日後黑夜取', washFull: '洗貨最多 {n} 筆。', washReady: '可以取了', washWait: '還要 {d} 天', washGot: '取回洗過的{what}。', washGive: '交給黑水洗{what}，付了 {fee} 兩。', washLost: '洗貨逾期，黑水把{what}收走了。',
    recipe: '買暗方', recipeNote: '{n} 兩・黑水聲望 {rep}', recipeGot: '學會了〈{name}〉。', recipeRep: '黑水聲望不到 {rep}，牙郎不賣。', recipeHave: '已會',
    payH: '賠罪', payHNote: '{n} 兩・追殺值歸 0', job: '接髒活', jobNote: '{h} 小時・追殺值 −10', jobDone: '替黑水跑了一趟腿。', fix: '找黑水疏通', fixNote: '黑水聲望 10・王法通緝 −60',
    paid: '賠了 {n} 兩，黑水的人把帳劃掉了。',
    expose: '告發鬼市', exposeNote: '中善・黑水會記仇', exposed: '你把鬼市的位置說了出去。接下來幾天，守關營會常去後巷。',
    ret: '歸還軍牌', retNote: '遺屬軍牌 ×{n}・不收錢', retDone: '軍需官把軍牌收下，記上遺屬的名字。破曉軍團聲望 +{n}。',
    ask: '打聽〈鹽驢〉', askNote: '請酒 {n} 兩',
    jail: '脫身', jailNote: '把蒙汗藥下在押解兵的水裡・成功率 {p}%', jailOk: '押解兵喝了水，一個個靠著牆睡了。你掙開繩子跑了。', jailFail: '藥下得太少，押解兵醒了過來。（拒捕）',
    ban: '{name}：「社裡交代過，不賣東西給你。」', expel: '懸壺社把你除了名：{why}。三處藥鋪 30 天內不賣東西給你。', why: { xh_poison: '製毒害人', xh_evil: '供藥給邪派' },
    panel: '黑水帳', rep: '黑水聲望 {rep}（第 {tier} 檔：抽成 {c}%、洗貨 {w}%、突查 {raid}%）', hTxt: '追殺值 {h}', hTier: ['', '警告', '追殺', '沉江令'],
  };
})();
