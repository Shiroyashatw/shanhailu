/* 《山海錄》第二區：西山・瘴澤與鎮西城（DEV-REGION2-A；依據 docs/specs/SPEC-REGION2.md 第 4–10 節，待定題 Q1–Q8 全取甲）
 * 一個大區＝這一檔：D.REGIONS.zz（由 D.addRegion 併進 NODES／EDGES／PLACES／BUILDINGS／WILDS、城鎮循環、管轄、瘴氣、懸賞）
 *   ＋本區的 D.SITES 與 D.SITE_ALIAS（js/sites.js 照地點模板產生）＋新敵人、新物品、各系統名單的幾行資料。
 * A 包：鎮西城（三坊、10 棟建築）、瘴澤、東口關（ZZ-13）、瘴口村（ZZ-16）、9 個城內別名。B 包與其他包的點不在這裡。
 * 須在 js/regions.js、js/sites_data.js、js/favor_data.js 之後、js/sites.js 之前載入。名稱、台詞都是暫名。 */
'use strict';

(function () {
  const D = window.SHL_DATA;
  if (!D || !D.addRegion || !D.SITES) return;

  // ================= 新物品（8.3）＋新敵人（8.1，換皮改數值、借既有圖示） =================
  Object.assign(D.ITEMS, {
    zhang_ai: { name: '瘴艾', g: '艾', reg: 'zz', wt: 1, stack: 10, type: 'mat', desc: '瘴澤邊長的艾草，藥性化毒、帶涼。只有鎮西一帶收。' },
    chan_su: { name: '蟾酥', g: '酥', reg: 'zz', wt: 1, stack: 5, type: 'mat', desc: '瘴蟾背上刮下的毒漿，可做淬毒油。只有鎮西一帶收。' },
  });
  // 蒙面巾：頭部、護甲 0；戴著時瘴氣累積 ×0.5（js/sick.js）。佔頭部，不能同時戴鐵盔或蓑衣
  D.BASES.mask = { name: '蒙面巾', slot: 'head', g: '巾', ic: 'h_cap', ac: 'light', wt: 1, armor: 0, val: 8, zhangMask: 0.5, plain: true, reg: 'zz' }; // reg：不進掉寶池（不改灰窯原的掉寶擲骰，game.js lootEq）
  Object.assign(D.ITEM_CLASS, { zhang_ai: 'herb', chan_su: 'herb' });
  const CD = window.SHL_CRAFT_DATA, YAO = CD && CD.SKILLS && CD.SKILLS.yao;
  if (YAO) Object.assign(YAO.mats, { zhang_ai: [['huadu', 3], ['liang', 1]], chan_su: [['du', 4], ['ma', 1]] });
  Object.assign(D.ENEMIES, {
    zz_toad: { name: '瘴蟾', g: '蟾', ic: 'leech', lv: 25, hp: 28, dmg: [3, 6], spd: 8, armor: 1, beast: true, pat: ['poison', 'atk', 'guard'], skin: [0, 0], meat: [0, 0], extra: 'chan_su' },
    zz_gu: { name: '蠱蟲群', g: '蠱', ic: 'bug', tl: '蠱跡', lv: 30, hp: 20, dmg: [3, 5], spd: 14, armor: 0, beast: true, pat: ['poison', 'bleed', 'atk'], skin: [0, 0], meat: [0, 0], extra: 'vine_du' },
    zz_bandit: { name: '窮奇嘍囉', g: '囉', ic: 'bandit', lv: 30, hp: 34, dmg: [6, 9], heavy: [14, 18], spd: 10, armor: 4, pat: ['atk', 'charge', 'guard', 'atk'], silver: [5, 10] },
  });

  // ================= 城內 10 棟建築（5.2） =================
  const B = {
    // 東市
    zx_market: { type: 'market', name: '鎮西天星商號', faction: 'star', buys: 'all', identify: true, npc: { name: '天星商號掌櫃', title: '鎮西天星商號' },
      stock: [['bag_travel', 48], ['bag_trade', 96], ['bag_fine', 180, null, { star: 25 }], ['cap', 9], ['hat', 7], ['gloves', 8], ['boots', 14], ['belt', 12], ['mask', 8], ['bread', 3, 10], ['tea', 2, 6], ['incense', 1, 5], ['wood', 1, 10], ['tinder', 2, 5], ['straw', 10], ['tarp', 18, 2], ['bedroll', 12, 2]] },
    zx_inn: { type: 'inn', name: '西城客棧', rest: 10, npc: { name: '客棧掌櫃', title: '西城客棧' } }, // 住一晚 10 兩：灰窯 8 兩 ×1.25
    zx_apoth: { type: 'apoth', name: '懸壺總社', buys: ['herb', 'potion'], npc: { name: '總社藥師', title: '懸壺總社' },
      stock: [['pot_hp', 9, 6], ['antidote', 8, 4], ['pill_zhang', 12, 4], ['rx_r_zhang', 30, 1], ['stove', 45, 1]] },
    zx_post: { type: 'tea', name: '鎮西驛', npc: { name: '驛丞', title: '鎮西驛' } }, // 第一版沒有驛車（Q6）
    // 軍城
    zx_fu: { type: 'board', name: '鎮西將軍府', faction: 'warlord', npc: { name: '府衙書辦', title: '鎮西將軍府' } },
    zx_camp: { type: 'smith', name: '白虎營', faction: 'warlord', npc: { name: '白虎營軍需官', title: '白虎營' },
      stock: [['helm', 30], ['mail', 64], ['saber', 48], ['spear', 42]] }, // 白虎軍軍需；營兵九折（mil_data 的 buy 好處）
    zx_granary: { type: 'market', name: '鎮西糧倉', faction: 'warlord', buys: ['beast'], buyOnly: ['meat'], npc: { name: '倉官', title: '鎮西糧倉' },
      stock: [['bread', 2, 12], ['ration', 4, 8], ['yam', 7, 8], ['salt', 6, 8]] }, // 平價糧；售價都高於鎮西收價（不能城內轉手）
    zx_dawn: { type: 'medic', name: '鎮西破曉分營', faction: 'dawn', npc: { name: '分營醫官', title: '鎮西破曉分營' } },
    // 南城
    zx_forge: { type: 'smith', name: '洪爐會總坊', guild: 'honglu', buys: ['ore', 'eq'], npc: { name: '總坊爐頭', title: '洪爐會總坊' },
      stock: [['blade_short', 30], ['hammer', 34], ['spear', 40], ['axe2h', 60], ['buckler', 18], ['leather', 34]] },
    zx_shrine: { type: 'shrine', name: '鎮西神龕', npc: { name: '施粥的廟祝', title: '鎮西神龕' } },
  };
  // NPC 職位（每棟一位；[職位名, 短稱, 氣味, 建築, 勢力]）
  const SEATS = {
    seat_zx_star: ['天星商號掌櫃', '掌櫃', 'trader', 'zx_market', 'star'], seat_zx_inn: ['西城客棧掌櫃', '掌櫃', 'trader', 'zx_inn', null],
    seat_zx_apoth: ['懸壺總社藥師', '藥師', 'herb', 'zx_apoth', null], seat_zx_post: ['鎮西驛驛丞', '驛丞', 'trader', 'zx_post', null],
    seat_zx_fu: ['將軍府書辦', '書辦', 'soldier', 'zx_fu', null], seat_zx_camp: ['白虎營軍需官', '軍需官', 'soldier', 'zx_camp', null],
    seat_zx_granary: ['鎮西糧倉倉官', '倉官', 'soldier', 'zx_granary', null], seat_zx_dawn: ['破曉分營醫官', '醫官', 'soldier', 'zx_dawn', 'dawn'],
    seat_zx_forge: ['洪爐會總坊爐頭', '爐頭', 'miner', 'zx_forge', null], seat_zx_shrine: ['鎮西神龕廟祝', '廟祝', 'drifter', 'zx_shrine', null],
  };

  D.addRegion('zz', {
    name: '瘴澤與鎮西城', mtn: '西山', chip: '鎮西', open: true,
    blocks: { 'Z2-A5': 'zb', 'Z2-A6': 'zx', 'Z2-A7': 'zn' },
    blockNames: { zb: '瘴澤北', zx: '鎮西城郊', zn: '瘴澤南' },
    base: { zb: 'zz', zx: 'gd', zn: 'zz' },          // 'zz' 是美術包的瘴沼底圖，還沒畫時退回 'fz'
    jur: { zx: 'wang' }, jurByFaction: { 白虎軍: 'wang' },
    zhang: { zb: 2, zn: 1 },                         // 瘴氣（第 7 節）；D.SITES 的 zhang 可覆寫
    towns: ['zhenxi'], jail: 'zhenxi', riskB: 35,
    foes: { bandit: 'zz_bandit', beast: 'zz_toad' },  // 路上事件換表（F10）
    dyn: false,                                      // 動態地點與事件不開（Q8）
    // 鎮西價＝灰窯、渡陰平均 × 類別係數，夾在兩鎮之間（8.4）；只有本區收的貨另給
    price: { id: 'zhenxi', from: ['huiyao', 'duyin'], cls: { ore: 1.1, herb: 1.1, potion: 0.9 }, items: { bread: 0.9, ration: 0.9, yam: 0.9, smoked: 0.9, salt: 0.8 }, own: { zhang_ai: 4, chan_su: 9 } },
    nodes: {
      zhenxi: {
        node: { name: '鎮西城', g: '城', ic: 'n_town', kind: 'town', pt: 'ZZ-01', x: 124, y: 131 },
        place: { price: 'zhenxi', desc: '高牆圍著糧倉與兵營。城門口排著稅隊。', gate: '城門',
          wards: [
            { id: 'dongshi', name: '東市', plan: 'plan_zx_dongshi', buildings: ['zx_market', 'zx_inn', 'zx_apoth', 'zx_post'], street: [] },
            { id: 'juncheng', name: '軍城', plan: 'plan_zx_juncheng', buildings: ['zx_fu', 'zx_camp', 'zx_granary', 'zx_dawn'], street: [] },
            { id: 'nancheng', name: '南城', plan: 'plan_zx_nancheng', buildings: ['zx_forge', 'zx_shrine'], street: [] },
          ] },
        buildings: B,
        town: { START: { P: 60, T: 600, O: 65, Gnom: 3 }, BASE: { P_base: 60, O_base: 65, G0: 3 }, K_TAX: 1.94 },
        npc: { CAP: 400, SMELL: [5, 15, 10, 30, 30, 10], KID: 48 },   // 獵、藥、礦、兵、商、流；KID：SPEC-CHILD 孩童上限（12%，比照渡陰關；瘴口村不是人口鎮，孩童算在 other 的 4 人裡）
        seats: SEATS,
        explore: [{ id: 'e_zx1', kind: 'lore', codex: 'c_warlord' }, { id: 'e_zx2', kind: 'cache', items: [['bread', 2]], silver: 10 }],
      },
      zhangze: {
        node: { name: '瘴澤', g: '瘴', ic: 'n_swamp', kind: 'wild', pt: 'ZZ-20', x: 106, y: 121 },
        wild: { risk: '高', wood: '少', look: 'water', zhang: 2, scene: '低窪毒沼，瘴氣貼地。',
          wxOverride: { from: ['clear', 'overcast'], to: 'fog', p: 0.4 },
          points: [['herb', 'zhang_ai', 2], ['herb', 'vine_du', 1], ['track', 'zz_toad', 2], ['track', 'zz_gu', 1]],
          ambush: { on: 'herb', enemy: 'zz_gu', p: 0.2 } },
      },
    },
    // 主幹邊：時數＝路長 ÷ 7.5 向上取半小時（3.3）。破曉營－鎮西城官道 20.5 → 3；鎮西城－瘴澤直線 20.6 → 3
    edges: [{ a: 'poxiao', b: 'zhenxi', h: 3, road: true, jur: 'wang' }, { a: 'zhenxi', b: 'zhangze', h: 3 }],
    // 固定懸賞（F12：讀檔時補；鎮西城的委託板不進每日生成，Q5）
    bounties: [{ id: 'b_zz_toad', town: 'zhenxi', g: '蟾', title: '瘴蟾 ×3', kind: 'kill', enemy: 'zz_toad', need: 3, reward: 45 },
      { id: 'b_zz_bandit', town: 'zhenxi', g: '囉', title: '窮奇嘍囉 ×2', kind: 'kill', enemy: 'zz_bandit', need: 2, reward: 40 }], // DEV-REGION2-B：嘍囉比瘴蟾強約兩成、自帶銀 5–10，2×15×1.2≈36 → 40
  });

  // ================= 小地點（6.1） =================
  D.SITES['ZZ-13'] = { look: 'gate', pack: 'REGION2', attach: { via: ['poxiao', 'zhenxi'] },
    toll: { owner: '白虎軍', fee: 2, check: true, free: { warlord: 10 }, mil: 'warlord',
      say: '東口關的守兵把橫木一抬：「往西去瘴澤的，帶上蒙面巾跟祛瘴丸；沒有的，進城買。」' },
    visit: '來到鎮西東口關。關門塞滿了貨車，稅兵一車一車翻。守兵說：「往西去瘴澤的，帶上蒙面巾跟祛瘴丸；沒有的，進城買。」' };
  D.SITES['ZZ-16'] = { look: 'hut', pack: 'REGION2', zhang: 1, svc: [
    { type: 'market', name: '村口雜貨', npc: { name: '掛艾的老婦', title: '瘴口村' }, buys: ['herb'], stock: [['mask', 8], ['zhang_ai', 5, 4]] },
    { type: 'bone', name: '村屋通鋪', npc: { name: '村長', title: '瘴口村' }, lodge: 5, asInn: true }],
    visit: '來到瘴口村。房舍低矮，家家門口掛著艾草，風一吹滿村都是苦味。' };
  // ================= B 包（6.2）：其餘 10 點、屍傀、夜閉城門 =================
  D.ENEMIES.zz_puppet = { name: '屍傀', g: '傀', ic: 'bogcorpse', tl: '屍跡', lv: 40, hp: 50, dmg: [6, 9], heavy: [15, 19], spd: 5, armor: 4, pat: ['atk', 'charge', 'poison', 'atk'], drop: 'bone_dust' };
  D.ENEMIES.zz_bandit.tl = '囉跡';
  const TMs = window.SHL_TIME; // 非野獸的固定掉落（屍傀 → 骨粉）；野獸的 extra 照舊在 game.js
  if (TMs) TMs.on('combat.win', (e) => e.enemies.forEach((x) => { const E = D.ENEMIES[x.id]; if (E && E.drop && !E.beast) e.gains.push({ k: E.drop, n: 1 }); }));
  const lodge = (name, who, fee) => ({ type: 'bone', name, npc: { name: who[0], title: who[1] }, lodge: fee, asInn: true });
  Object.assign(D.SITES, {
    'ZZ-17': { look: 'hut', pack: 'REGION2', zhang: 0, svc: [
      { type: 'market', name: '柳下小攤', npc: { name: '賣柴的老漢', title: '枯柳村' }, stock: [['bread', 3, 6], ['wood', 1, 8], ['tinder', 2, 3]] },
      lodge('村屋通鋪', ['村婦', '枯柳村'], 5)],
      visit: '來到枯柳村。路邊一排柳樹，枝子全禿了，像一排插在地上的掃帚。' },
    'ZZ-18': { look: 'hut', pack: 'REGION2', zhang: 0, svc: [
      { type: 'market', name: '井邊鹽攤', npc: { name: '蒙口的鹽戶', title: '鹽井村' }, stock: [['salt', 3, 6], ['mask', 8]] },
      lodge('鹽戶通鋪', ['老鹽戶', '鹽井村'], 5)],
      visit: '來到鹽井村。井口蓋著石板，村民個個用麻布蒙著口鼻，說話悶悶的。' },
    'ZZ-19': { look: 'hut', pack: 'REGION2', zhang: 0, attach: { to: 'zz13' }, svc: [
      { type: 'tea', name: '巷口茶棚', npc: { name: '外地來的茶婆', title: '東郊雜居巷' }, tea: 1 },
      lodge('雜居大屋', ['巷口房東', '東郊雜居巷'], 4)], // 城外最便宜；夜閉城門的去處
      visit: '來到東郊雜居巷。巷子一邊是土著的矮屋，一邊是外地人搭的棚，中間一條水溝誰也不跨。' },
    'ZZ-21': { look: 'water', pack: 'REGION2', risk: '極高', wood: '少', zhang: 2,
      points: [['herb', 'vine_du', 1], ['herb', 'chan_su', 1], ['track', 'zz_gu', 2]], ambush: { on: 'herb', enemy: 'zz_gu', p: 0.3 },
      visit: '來到瘴澤毒沼。綠水一直冒泡，蟲聲一刻不停，靠近水邊鞋底就黏。' },
    'ZZ-22': { look: 'water', pack: 'REGION2', zhang: 0, svc: [{ type: 'tea', name: '渡口茶棚', npc: { name: '撐篙的老船工', title: '瘴澤渡' }, tea: 1 }], // 渡船等黑水渡開放
      visit: '來到瘴澤渡。岸邊泊著平底船，竹篙插在泥裡。守渡的一半穿白虎軍的號衣，一半腰上纏黑布。' },
    'ZZ-24': { look: 'bone', pack: 'REGION2', risk: '高', wood: '少', attach: { to: 'zz22' },
      points: [['ore', 'bone_dust', 1], ['track', 'zz_puppet', 1]],
      visit: '來到殃宅外的亂葬崗。墳頭新舊混著，土是鬆的，像有東西剛從底下爬出來。' },
    'ZZ-28': { look: 'stone', pack: 'REGION2', risk: '高', wood: '少', zhang: 1,
      points: [['ore', 'ore_fe', 1], ['track', 'zz_bandit', 1]], raid: { enemy: 'zz_bandit', p: 0.3, text: '亂石後面一聲呼哨，窮奇嘍囉撲了出來！' },
      visit: '來到北坡劫道口。兩邊都是亂石，路從中間擠過去，抬頭就看得到崖上有人影。' },
    'ZZ-31': { look: 'pole', pack: 'REGION2', zhang: 0, attach: { to: 'zz16' },
      acts: [{ k: 'look', label: '看營柱', note: '半小時', codex: 'c_zz_camp', text: '營柱早拔了，地上只剩一排洞。洞邊的土裡埋著半截木牌，刻著「西征」兩個字。' }],
      explore: [{ id: 'e_zz31a', kind: 'cache', items: [['wood', 2]] }, { id: 'e_zz31b', kind: 'cache', items: [['dogtag', 1]] }],
      visit: '來到遠征軍舊營。空地上一排排營柱留下的洞，草長得比別處矮。' },
    'ZZ-14': { look: 'gate', pack: 'REGION2', zhang: 0, attach: { to: 'zz17' },
      acts: [{ k: 'look', label: '看關', note: '北邊還沒開放', text: '白虎旗跟玄武旗插在同一道關上，兩邊的兵各守半邊門洞，誰也不讓誰過。' }] },
    'ZZ-15': { look: 'gate', pack: 'REGION2', zhang: 0, attach: { to: 'zz22' },
      acts: [{ k: 'look', label: '看關', note: '南邊還沒開放', text: '關下的流民排成長龍，朱雀軍的兵在城頭點人頭，白虎軍的兵在關下收錢。' }] },
  });
  // 夜閉城門（5.4，Q4 甲）：22:00–05:00 往城裡走，到東口關就停下
  D.SITES['ZZ-13'].night = { into: 'zhenxi', from: 22, to: 5, bribe: 5, lodge: 'zz19',
    text: '關門已經上了閂，城頭的燈籠一盞一盞熄了。守門的兵隔著門縫說：「天亮再來。」' };

  // 城內 9 點的別名（SPEC-NODE 3.7）；ZZ-09 義莊、ZZ-11 鬼市沒有建築，等別的包
  Object.assign(D.SITE_ALIAS, {
    'ZZ-02': ['zhenxi', 'zx_fu'], 'ZZ-03': ['zhenxi', 'zx_camp'], 'ZZ-04': ['zhenxi', 'zx_granary'], 'ZZ-05': ['zhenxi', 'zx_market'],
    'ZZ-06': ['zhenxi', 'zx_dawn'], 'ZZ-07': ['zhenxi', 'zx_forge'], 'ZZ-08': ['zhenxi', 'zx_apoth'], 'ZZ-10': ['zhenxi', 'zx_shrine'], 'ZZ-12': ['zhenxi', 'zx_post'],
  });

  // ================= 各系統名單（資料；第 9 節） =================
  const L = D.LAW;
  if (L) {
    L.JUR_BLD.zx_dawn = 'jun';                     // 破曉分營算軍規
    L.SURRENDER_BLD.zx_fu = 'wang'; L.FINE_BLD.push('zx_fu');
    L.FIX_BLD.dawn.push('zx_dawn'); L.FIX_BLD.star.push('zx_market'); L.SHRINE_BLD.push('zx_shrine');
  }
  const M = D.MIL, WR = D.ROUTES && D.ROUTES.warlord;
  if (M) { M.CAMP.warlord.push('zhenxi'); M.CONSCRIPT.places.push('zhenxi'); }
  if (WR) { WR.entries.push('zx_fu'); WR.perks.forEach((tier) => tier.forEach((p) => { if (p.kind === 'buy' && p.key === 'mil') p.at.push('zx_camp'); })); }
  if (D.ROUTES && D.ROUTES.xuanhu) D.ROUTES.xuanhu.entries.push('zx_apoth');
  const DUAN = CD && CD.SKILLS && CD.SKILLS.duan, FG = DUAN && DUAN.stations.find((x) => x.id === 'forge');
  if (FG) FG.bids.push('zx_forge');               // 洪爐會總坊的鍛爐（入口與好處由 js/route_forge.js 讀建築的 guild）
  // 地方好感（SPEC-FAVOR：有人住的地方）：鎮西城一個、瘴口村一個（三分之一傳給鎮西城）
  if (D.FAVOR) Object.assign(D.FAVOR.PLACES, { zhenxi: {}, zz16: { site: 'ZZ-16', parent: 'zhenxi' } });
  const LO = window.SHL_LORE;
  if (LO) {
    LO.VISIT.zhenxi = '你走進鎮西城。高牆一圈圍著糧倉與兵營，城門口的稅隊排到護城河邊。白虎旗插滿城頭，街上走的兵比人多。';
    if (LO.CODEX) LO.CODEX.c_zz_camp = { cat: '地理', title: '遠征軍舊營', text: '瘴口村西的空地，當年西征的大軍在這裡紮過營。營柱拔了，洞還在。村裡老人說那一年出去的人很多，回來的只夠坐滿一張桌。沒回來的，軍牌有的還埋在營地的土裡。' };
    if (LO.EXPLORE) Object.assign(LO.EXPLORE, { e_zz31a: { title: '斷營柱', text: '草裡橫著兩截爛了一半的營柱，還能當柴燒。' }, e_zz31b: { title: '土裡的軍牌', text: '營柱洞底下壓著一塊生鏽的軍牌，上面的名字磨掉了一半。' } });
    LO.VISIT.zhangze = '來到瘴澤。地勢一路往下陷，綠水上浮著一層白氣，貼著地面不散。吸一口，頭就昏了。';
  }
  D.REGION_STR = {
    zhangIn: ['', '瘴氣貼著地面，吸一口就頭昏。（瘴氣：沼邊，6 小時擲一次瘴病）', '瘴氣濃得化不開，吸一口就頭昏。（瘴氣：深處，3 小時擲一次瘴病）'],
    zhangPill: ['', '瘴氣・沼邊', '瘴氣・深處'],
    zhangTip: '蒙面巾累積減半；祛瘴丸藥力內不累積；霧天 ×1.5',
  };
})();
