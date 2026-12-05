/* 《山海錄》NPC 人事的資料（DEV-NPC；依據 docs/specs/SPEC-NPC.md v0.1 第 2、4、5、7 節；第 12 節 Q-N1～Q-N5 照★甲）
 * D.SEATS[職位 id]：職位表（靜態）。既有 NPC 不改 js/data.js 的 NPCS 表，改由每個職位的 npc 欄指回既有 np_* 編號；
 *   D.SEAT_OF[np_*] = 職位 id 是反查表（SPEC-NPC 2.1「現有 np_* id 保留為別名」）。沒綁職位的 NPC（地點模板、別包新增的）照舊顯示。
 * D.NPC：人口上限、換人率、空缺日數、氣味分布、年齡分布、綽號比例等常數；D.NPC_STR：世間誌與畫面字串。
 * 名庫是產生檔 js/npc_names.js（node tools/build_npc_names.js）。須在 js/data.js 之後、js/npc.js 之前載入。 */
'use strict';

(function () {
  const D = window.SHL_DATA;
  if (!D) return;

  // 職位：title 職位名、short 短稱、sur 可接姓（takesSurname）、smell 預設氣味、town 人口所屬鎮、bld 建築、faction、tier、succ 繼任、
  // deputy 副手職位、anon 匿名、fixed 劇情固定、hidden 隱藏副手位（只在代理期出現於日誌）、pres0 開局那一位的外貌傾向（對上既有頭像）、
  // ref 身分屬難民／乞兒（阿＋名末字可用）、age 年紀區間（蓋過 tier 的）、kinSeat 開局那一位跟哪個職位的人同姓、byJob 開局那一位的氣味就是職位的氣味（DEV-FOLK2）。funcs、lore、script、cand、ageBand 由 npc.js 依建築與 tier 補齊。
  const S = (npc, title, short, sur, smell, town, bld, faction, tier, succ, more) => Object.assign({ npc, title, short, takesSurname: sur, smell, town, bld, faction, tier, succession: succ, deputy: null, anon: false, fixed: false }, more || {});
  D.SEATS = {
    seat_hy_star: S('np_qian', '天星分號掌櫃', '掌櫃', true, 'trader', 'huiyao', 'hy_market', 'star', 'field', 'appoint', { deputy: 'seat_hy_star_dep' }),
    seat_dy_star: S('np_jia', '天星關市大掌櫃', '掌櫃', true, 'trader', 'duyin', 'dy_market', 'star', 'field', 'appoint', { deputy: 'seat_dy_star_dep' }),
    seat_yz_peddler: S('np_ma', '天星行商', '行商', false, 'trader', 'yizhan', 'yz_peddler', 'star', 'field', 'appoint'),
    seat_hy_inn: S('np_liu', '老窯客棧老闆', '老闆', true, 'trader', 'huiyao', 'hy_inn', null, 'field', 'hereditary', { deputy: 'seat_hy_inn_dep', pres0: 'f' }),
    seat_dy_inn: S('np_ge', '關下酒肆酒保', '酒保', true, 'trader', 'duyin', 'dy_inn', null, 'field', 'internal'),
    seat_yz_tea: S('np_zhang', '驛站茶攤主', '茶攤主', true, 'trader', 'yizhan', 'yz_tea', null, 'field', 'hereditary'),
    seat_hy_apoth: S('np_baizhu', '回春藥鋪藥師', '藥師', true, 'herb', 'huiyao', 'hy_apoth', null, 'field', 'master', { deputy: 'seat_hy_apoth_dep' }),
    seat_dy_apoth: S('np_kushen', '渡陰關藥攤郎中', '郎中', true, 'herb', 'duyin', 'dy_apoth', null, 'field', 'master'),
    seat_hy_smith: S('np_shigan', '石記鐵鋪鐵匠', '師傅', true, 'miner', 'huiyao', 'hy_smith', null, 'field', 'hereditary', { deputy: 'seat_hy_smith_dep' }),
    seat_dy_smith: S('np_yan', '渡陰關軍械匠', '師傅', true, 'soldier', 'duyin', 'dy_smith', null, 'field', 'appoint', { pres0: 'f' }),
    seat_hy_lizheng: S('np_zhou', '里正', '里正', true, 'soldier', 'huiyao', 'hy_board', 'dawn', 'field', 'appoint', { deputy: 'seat_hy_clerk' }),
    seat_hy_shrine: S('np_yabo', '窯神廟祝', '廟祝', true, 'drifter', 'huiyao', 'hy_shrine', null, 'field', 'master'),
    seat_dy_recruit: S('np_han', '破曉募兵處百夫長', '百夫長', true, 'soldier', 'duyin', 'dy_board', 'dawn', 'field', 'appoint'),
    seat_dy_gate: S('np_ding', '渡陰守關老卒', '老卒', true, 'soldier', 'duyin', 'dy_tower', null, 'field', 'internal'),
    seat_px_drill: S('np_huo', '破曉營教頭', '教頭', true, 'soldier', 'poxiao', 'px_drill', 'dawn', 'field', 'appoint'),
    seat_px_quarter: S('np_suanpan', '破曉軍需官', '軍需官', true, 'soldier', 'poxiao', 'px_quarter', 'dawn', 'field', 'appoint'),
    seat_px_medic: S('np_wen', '破曉醫官', '醫官', true, 'soldier', 'poxiao', 'px_medic', 'dawn', 'field', 'appoint', { pres0: 'f' }),
    seat_px_runner: S('np_xiaoman', '傳令兵', '傳令兵', true, 'soldier', 'poxiao', 'px_board', 'dawn', 'field', 'appoint'),
    // Q-N5 甲：鴉首算灰窯鎮的人口（建築仍在鴉巢）
    seat_crow_head: S('np_chiya', '鴉首', '鴉首', false, 'drifter', 'huiyao', 'yc_nest', 'crow', 'mid', 'appoint'),
    // 街頭：按所在地；不算「有職位者」（綽號 0%），空缺日數沿用 field（Q-N5 甲）。succession「—」的照居民池補
    seat_hy_miner: S('np_miner', '老礦工', '老礦工', false, 'miner', 'huiyao', null, null, 'street', 'pool', { anon: true }),
    seat_dy_refugee: S('np_refugee', '尋人難民', '難民', false, 'drifter', 'duyin', null, null, 'street', 'pool', { anon: true, ref: true, pres0: 'f' }),
    seat_px_wounded: S('np_wounded', '傷兵', '傷兵', false, 'soldier', 'poxiao', null, null, 'street', 'pool', { anon: true }),
    seat_px_recruit: S('np_recruit', '新兵', '新兵', false, 'soldier', 'poxiao', null, null, 'street', 'pool', { anon: true }),
    seat_sg_bone: S('np_bone', '撿骨師', '撿骨師', false, null, 'other', 'sg_tent', null, null, null, { fixed: true }),
    // 新增：義莊守墓人（SPEC-GRAVE 7.2；墳場還沒有建築，只有人）
    seat_hy_keeper: S('np_keeper', '義莊守墓人', '守墓人', true, 'drifter', 'huiyao', null, null, 'field', 'appoint'),
    // 隱藏副手位（LOC v0.2 第 6.2 節定名）
    seat_hy_star_dep: S(null, '分號夥計', '夥計', true, 'trader', 'huiyao', 'hy_market', 'star', 'field', 'appoint', { hidden: true }),
    seat_dy_star_dep: S(null, '關市夥計', '夥計', true, 'trader', 'duyin', 'dy_market', 'star', 'field', 'appoint', { hidden: true }),
    seat_hy_inn_dep: S(null, '客棧夥計', '夥計', true, 'trader', 'huiyao', 'hy_inn', null, 'field', 'internal', { hidden: true }),
    seat_hy_apoth_dep: S(null, '藥鋪學徒', '學徒', true, 'herb', 'huiyao', 'hy_apoth', null, 'field', 'internal', { hidden: true }),
    seat_hy_smith_dep: S(null, '鐵鋪學徒', '學徒', true, 'miner', 'huiyao', 'hy_smith', null, 'field', 'internal', { hidden: true }),
    seat_hy_clerk: S(null, '鎮衙書吏', '書吏', true, 'soldier', 'huiyao', 'hy_board', 'dawn', 'field', 'appoint', { hidden: true }),
  };
  // DEV-FAME-b（SPEC-FAME 7.3）：皮匠補一個職位（有名字、會換人）。排在灰窯原既有職位之後、其他大區之前：
  // 灰窯原既有職位的開局人選與編號不變，皮匠也不隨其他大區載不載而變（DEV-REGION2 的規矩）
  D.SEATS.seat_hy_leather = S('np_pijiang', '皮匠', '師傅', true, 'hunter', 'huiyao', 'hy_leather', null, 'field', 'master');
  // DEV-CASINO（SPEC-CASINO 9.1）：骰爺。同皮匠的規矩排在其他大區之前（灰窯原的職位不隨其他大區載不載而變）
  if (D.BUILDINGS.hx_dice) D.SEATS.seat_hx_dice = S('np_diye', '骰爺', '骰爺', false, 'drifter', 'duyin', 'hx_dice', 'heishui', 'field', 'appoint');
  // DEV-NPC-B2（SPEC-NPC-B 6.1）：窯幫窯首（中層、推舉、沒有建築）。同皮匠的規矩：排在灰窯原職位之後、其他大區之前
  D.SEATS.seat_yb_head = S(null, '窯首', '窯首', true, 'miner', 'huiyao', null, 'yaobang', 'mid', 'elect');
  // DEV-REGION2：各大區城鎮的職位（region_<代號>.js 的 seats：[職位名, 短稱, 氣味, 建築, 勢力]；每棟一位、任命制）
  Object.values(D.REGIONS || {}).forEach((R) => Object.keys(R.nodes || {}).forEach((town) => Object.keys(R.nodes[town].seats || {}).forEach((id) => {
    const [title, short, smell, bld, fac] = R.nodes[town].seats[id];
    D.SEATS[id] = S(D.BUILDINGS[bld].npc, title, short, true, smell, town, bld, fac, 'field', 'appoint');
  })));
  // DEV-ARENA-b（SPEC-ARENA 6.1）：鬥坑坑主（黑水盟外派、渡陰關人口）；排在最後，既有職位的開局人選與編號不變
  D.SEATS.seat_hx_pit = S('np_pitboss', '坑主', '坑主', true, 'trader', 'duyin', null, null, 'field', 'appoint');
  if (!D.NPCS.np_pitboss) D.NPCS.np_pitboss = { name: '坑主', title: '黑水盟' };
  // DEV-FOLK2：原本沒有職位的人（地點模板、各大區小地點的店主）各給一個職位，頭銜＝原本的稱呼（D.NPCS 那一筆留著：頭像、台詞、建築的 npc 欄照用）。
  //   照街頭位（老礦工那四個）的建法：tier street、出缺從那個鎮的居民池補（pool）；親屬稱呼（女兒、老娘、媳婦）'none'＝不接任，空著就是那個人不在了。
  //   [npc, 氣味, 人口所屬鎮, 補充]：age 開局那一位的年紀（稱呼有「老」的 55 歲以上、女兒年輕）、pres0 女性、kinSeat 開局那一位跟那個職位的人同姓。
  //   排在最後：既有職位的開局人選與編號不變。烽台、小祠是地方不是人，不建職位
  const OLD = { age: [55, 70] }, FEM = { pres0: 'f' }, KIN = { succession: 'none' }, M = (...a) => Object.assign({}, ...a);
  [['np_lietou', 'hunter', 'other'], ['np_fz06_0', 'hunter', 'other'], ['np_fz06_1', 'hunter', 'other', M(FEM, KIN, { age: [16, 22], kinSeat: 'seat_fz06_0' })],
    ['np_dukou_0', 'drifter', 'other'], ['np_gucao_0', 'herb', 'other'], ['np_gd12_0', 'miner', 'huiyao', FEM], ['np_gd12_1', 'miner', 'huiyao', OLD],
    ['np_houxiang_0', 'trader', 'duyin'], ['np_houxiang_1', 'drifter', 'duyin'], ['np_houxiang_2', 'drifter', 'duyin', M(OLD, FEM)], ['np_houxiang_3', 'drifter', 'duyin'], ['np_houxiang_4', 'trader', 'duyin'],
    ['np_gd49_0', 'drifter', 'duyin', OLD], ['np_xunshou_0', 'hunter', 'other'], ['np_shoupai_0', 'drifter', 'other'], ['np_heitan_0', 'trader', 'other'],
    ['np_luzhang_0', 'soldier', 'other'], ['np_duanluwo_0', 'soldier', 'other'], ['np_yj15_0', 'herb', 'other'], ['np_yj15_1', 'herb', 'other', M(OLD, FEM, KIN)],
    ['np_yanlupeng_0', 'miner', 'other'], ['np_yk08_0', 'miner', 'other', M(FEM, KIN)], ['np_yk08_1', 'miner', 'other', OLD],
    ['np_zz16_0', 'herb', 'zhenxi', M(OLD, FEM)], ['np_zz16_1', 'drifter', 'zhenxi'], ['np_zz17_0', 'hunter', 'zhenxi', OLD], ['np_zz17_1', 'drifter', 'zhenxi', FEM],
    ['np_zz18_0', 'miner', 'zhenxi'], ['np_zz18_1', 'miner', 'zhenxi', OLD], ['np_zz22_0', 'drifter', 'zhenxi', OLD], ['np_zz19_0', 'trader', 'zhenxi', FEM], ['np_zz19_1', 'trader', 'zhenxi'],
  ].forEach(([npc, smell, town, more]) => {
    const N = D.NPCS[npc]; if (!N || D.SEATS['seat_' + npc.slice(3)]) return;
    const bld = Object.keys(D.BUILDINGS).find((b) => D.BUILDINGS[b].npc === npc) || null;
    D.SEATS['seat_' + npc.slice(3)] = S(npc, N.name, N.name, false, smell, town, bld, null, 'street', (more && more.succession) || 'pool', M({ byJob: true }, more));
  });
  D.SEAT_OF = {};
  const AGE = { field: [25, 60], mid: [30, 60], head: [35, 70] };
  Object.keys(D.SEATS).forEach((id) => {
    const s = D.SEATS[id]; s.id = id;
    const B = s.bld && D.BUILDINGS[s.bld];
    s.place = B ? B.place : s.town;
    s.funcs = B ? [B.type].concat(B.identify ? ['identify'] : [], B.type === 'board' ? ['quest'] : []) : s.tier === 'street' ? ['street'] : [];
    s.lore = s.npc && D.NPCS[s.npc] ? D.NPCS[s.npc].codex || [] : [];
    s.script = null; s.cand = null;
    s.ageBand = s.age || (s.kid ? [10, 15] : AGE[s.tier] || null);
    if (s.npc) D.SEAT_OF[s.npc] = id;
  });
  // 守墓人：既有 NPC 表沒有，補一筆（不改 data.js）
  if (!D.NPCS.np_keeper) D.NPCS.np_keeper = { name: '義莊守墓人', title: '' };

  const yearH = (r) => 1 - Math.pow(1 - r, 1 / 120);
  D.NPC = {
    TOWNS: ['huiyao', 'duyin', 'poxiao', 'yizhan', 'other'],
    CAP: { huiyao: 300, duyin: 250, poxiao: 150, yizhan: 60, other: 40 }, // 5.1，合計 800
    POP_CAP: 8000,
    GRAVE_TOWNS: ['huiyao', 'yizhan', 'poxiao', 'other'], // 窯外墳場只收這些鎮（渡陰關另有去處，第二批）
    GRAVE_CAP: 40,
    PLAGUE_PICK: { lat: 0.70, res: 0.25, old: 60, oldW: 2 }, // DEV-EVT-b 時疫的死者怎麼挑（SPEC-EVT 5.1.6）：70% latent、25% 居民（60 歲以上 ×2）、其餘有職位的人
    SMELLS: ['hunter', 'herb', 'miner', 'soldier', 'trader', 'drifter'],
    // 4.3 鎮分布（獵戶／藥童／礦工／逃兵／行商／流民，%）
    TOWN_SMELL: { huiyao: [5, 10, 35, 10, 15, 25], duyin: [5, 10, 5, 30, 30, 20], poxiao: [10, 5, 5, 60, 0, 20], yizhan: [10, 5, 5, 20, 40, 20], other: [15, 10, 15, 20, 10, 30] },
    FACTION_SMELL: { yaobang: 'miner', kiln: 'miner', dawn: 'soldier', baihu: 'soldier', wuqi: 'soldier', star: 'trader', chenghuang: 'trader', bainai: 'drifter', refugee: 'drifter', hunt: 'hunter', xuanhu: 'herb' },
    PRIMARY: 0.8,
    // 5.2 年率 → 每日機率
    RATE: { field: yearH(0.18), mid: yearH(0.09), head: yearH(0.04), street: yearH(0.10) },
    CAUSE: { death: 0.40, migrate: 0.35, replace: 0.10, promote: 0.15 },
    AGE_MULT: (age) => (age < 40 ? 0.5 : age < 60 ? 1 : 2),
    TIDE_DEATH: 1.5, DEBT_MIGRATE: 1.3,
    REPLACE_TO: [['wanted', 0.4], ['jail', 0.4], ['merged', 0.2]],
    // 5.3 空缺日數 [lo, hi]
    VAC: { death: { field: [3, 10], mid: [5, 15], head: [10, 30] }, migrate: { field: [1, 5], mid: [3, 10], head: [5, 15] } },
    FRESH_DAYS: 3, // 新任前 3 日聲望折扣不生效
    NAME_REUSE: 240, NICK_REUSE: 240, ARCHIVE_UNSEEN: 240, CHRON_KEEP: 480,
    // 5.4 居民
    RES_DEATH: (age) => (age < 50 ? 0.01 : age < 60 ? 0.04 : age <= 70 ? 0.10 : 0.25),
    RES_MIGRATE: 0.05,
    AGE_START: [[16, 25, 0.20], [26, 49, 0.55], [50, 59, 0.15], [60, 70, 0.10]],
    AGE_IN: [[16, 25, 0.40], [26, 49, 0.50], [50, 59, 0.08], [60, 70, 0.02]],
    IN_RATE: 0.05, // 外來 Poisson(0.05 × 上限 / 120) 每日
    // 4.4 特徵與綽號
    TRAIT3: 0.4, NICK_P: { seat: 0.6, res: 0.3, street: 0 },
    NICK_FORM: [['bare', 0.4], ['word+sur', 0.4], ['sur+rank', 0.2]],
    RANKS: ['老大', '老二', '老三', '老四', '老五', '老六', '老七', '老八', '老九', '老十', '老么'],
    RANK_W: [25, 22, 18, 12, 8, 2, 2, 2, 2, 2, 5],
    KIN_ALIVE: 0.6,
    STATUS: ['on', 'acting', 'res', 'comp', 'jail', 'wanted', 'missing', 'dead', 'merged', 'gone'],
    EVS: ['appoint', 'acting', 'death', 'killed', 'migrate', 'promote', 'replace', 'merge', 'archive', 'born', 'sheltered', 'grownup', 'taken', 'returned', // taken、returned：DEV-HAND（SPEC-EVIL 6.4.6）
      // 存檔用這個陣列的序號：只能往尾端加，順序不能動。別的檔載入時的 push 都有 includes 檢查，這裡先列好就不會因為載入順序插到前面
      'casino_big', 'casino_pot',                          // DEV-CASINO（已上線，序號 14、15）
      'rescued', 'sent', 'vanish', 'noreturn', 'renqi',     // DEV-RENLU-W
      'resign',                                             // DEV-NPC-B3
      'debt', 'debtfree'],                                  // DEV-EVIL-HS（欠了黑水的帳、借據燒了）
    // SPEC-CHILD（DEV-CHILD）：孩童另外記帳（不占 POP_CAP、不進成人的人口帳）；canTarget 的動作分類
    AGE_KID: [6, 15], AGE_TIER: { youth: 16, adult: 18 },
    KID_CAP: { huiyao: 60, duyin: 30, poxiao: 5, yizhan: 9, other: 4 }, KID_CAP_ALL: 1200,
    KID_IN_RATE: 0.20, KID_MIGRATE: 0.05, KID_FAMILY: 0.85, KID_PATIENT: 0.2,
    SHELTER: { huiyao: 'jiuku', yizhan: 'jiuku', poxiao: 'jiuku', other: 'jiuku', duyin: 'yishu' },
    SHELTER_AT: { jiuku: ['huiyao', 'hy_shrine'], yishu: ['duyin', 'dy_board'] },
    ACT: { // 沒列的＝'normal'（新動作不登記也安全：預設不能對孩童用）。其他系統登記：D.NPC.ACT.xxx = 'care'|'adult'
      talk: 'care', give_food: 'care', give_coin: 'care', heal: 'care', escort_home: 'care', to_shelter: 'care',
      quest_find: 'care', quest_letter: 'care', teach: 'care', rescue: 'care',
      kidnap: 'adult', traffic: 'adult', sacrifice: 'adult', reshape: 'adult', press_gang: 'adult', wager_person: 'adult', qiuwei: 'adult', hit_order: 'adult', extort: 'adult', arena: 'adult',
    },
    NEVER_CARE: ['assault', 'rob', 'steal', 'pickpocket', 'drug', 'knockout', 'kill', 'kidnap', 'traffic', 'hit_order', 'extort', 'loan', 'enforce',
      'press_gang', 'sacrifice', 'reshape', 'arena', 'fest_entry', 'wager_person', 'qiuwei', 'recruit', 'bribe', 'expose', 'rel_spend', 'world_death', 'world_raid', 'plague_death'],
  };
  // DEV-REGION2：各大區的鎮加在 TOWNS 最後（存檔用位置編碼，other 仍在第 5 位）
  Object.values(D.REGIONS || {}).forEach((R) => Object.keys(R.nodes || {}).forEach((town) => { const n = R.nodes[town].npc; if (!n) return; D.NPC.TOWNS.push(town); D.NPC.CAP[town] = n.CAP; D.NPC.TOWN_SMELL[town] = n.SMELL; if (n.KID) { D.NPC.KID_CAP[town] = n.KID; D.NPC.SHELTER[town] = n.SHELTER || 'jiuku'; } }));

  D.NPC_STR = {
    tab: '世間誌',
    empty: '還沒有記下任何人事。',
    seatsHead: '灰窯原的職位',
    chronHead: '近事',
    vacant: '出缺',
    acting: '代理',
    nick: '人稱{nick}',
    ev: { appoint: '接任{seat}', acting: '代理{seat}', death: '過世', killed: '被殺', migrate: '遷走', promote: '升遷離任', replace: '被撤換', merge: '終融', archive: '久未見', born: '', sheltered: '由收留者收下', grownup: '長大了' },
    cause: { old: '病故', plague: '死於時疫', tide: '死於獸潮', player: '死在你手上', world: '死於非命', wanted: '遭通緝', jail: '入獄', merged: '終融', taken_by_corpse_sect: '被屍傀門拾走' },
    noSign: '{who}正在代理，不簽新委託。',
    saveWarn: '存檔失敗：瀏覽器的儲存空間不足，這次的進度沒有存下來。',
    quarter: '第 {y} 年{s}：{seat} 換了 {n} 任',
  };
})();
