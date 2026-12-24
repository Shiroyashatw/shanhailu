'use strict';
/* 第 43 批 3B 各區的討伐、收購、送貨（說明 docs/specs/batch43/b43_3B.md）。
 * 十一塊榜每塊一張表 QR[榜]（灰窯、渡陰另有 quest.js 自己生成的，空位才照表貼），每天清晨用 3A 的 qbGenAdd 貼。
 * 表：k 討伐 [怪, 幾隻, 哪張圖, 由來]（怪是那張圖的窩真的生得出來的獸）、c 收購 [東西, 幾份, 哪張圖, 由來]（那張圖的採集點或窩裡獸的掉落；討伐、收購最後可再寫委託人的代號，沒寫的照行當挑，quest3.js XQB_WHO）、d 送貨的由來（送到最近的兩塊榜）。
 * 測試 tests/qregion.js 把每一筆都驗過（生得出、走得到、採得到）。酬勞、險度、路程照下面的算法，不寫死在表裡。 */
const QR_X = {
  hard: [45, 70],    // 強弱分數（等級＋血÷2）：不到 45 穩、不到 70 吃力、其餘凶險
  kill: [12, 0.4],   // 討伐：12 兩＋隻數×分數×0.4（灰髯狼 ×3 約 34 兩，接得上灰窯的 38–40）
  perH: 1.5,         // 來回每小時加幾兩（照 yuanxing.js YX.perH）
  col: [1.8, 6],     // 收購：價值×份數×1.8＋6（quest.js genQuests 的算法；外區沒有 PRICES，用物品的價值）
  dlv: [20, 1.5, 0.4],   // 送貨：20 兩＋單程每小時 1.5 兩；押金是酬勞的四成
  days: { kill: 4, collect: 3, deliver: 2 }   // 期限（QUEST_GEN 的天數），路遠的再加
};
const QR = {
  // 灰窯、渡陰（第 48 批 8Q）：quest.js 每天自己生成的之外，空位照這裡貼
  yx_hy: {
    k: [['redboar', 1, 'nanhuang', '赤鬃異豬下山了，獵戶不敢獨自去。'], ['bogcorpse', 1, 'fuzhao', '沼屍爬到採藥的小路上。'], ['zz_gu', 2, 'zhangze', '蠱蟲群又往東邊飛來了。']],
    c: [['ore_fe', 3, 'wild', '鐵鋪的粗鐵燒完了。'], ['ye_cai', 3, 'wild', '客棧的灶上缺青菜。'], ['mint', 3, 'wild', '茶棚的涼茶要放薄荷。', 'xbk_cha'], ['leaf_qx', 3, 'wild', '藥鋪收清心葉，越嫩越好。', 'np_baizhu']],
    d: ['陶坊的碗，那邊的鋪子訂的。', '藥鋪的方子，要送到那頭。'] },
  yx_dy: {
    k: [['wolf', 3, 'wild', '灰髯狼跟著商隊走，車夫發毛。'], ['boar', 2, 'wild', '山豬拱翻了車馬店的草料。', 'xbk_che'], ['redboar', 1, 'nanhuang', '赤鬃異豬堵在出關的路上。'], ['zz_toad', 2, 'xibei', '瘴蟾爬進北郊的水溝。'],
      ['zz_gu', 2, 'zhangze', '蠱蟲群咬壞了貨棧的布匹。', 'xbk_cang'], ['leech', 2, 'fuzhao', '沼蛭太多，淺灘過不去。'], ['bogcorpse', 1, 'fuzhao', '沼屍在棧道邊晃，沒人敢過。']],
    c: [['herb_zx', 4, 'guandao', '藥攤的止血草又見底了。', 'np_kushen'], ['xsb_xuncao', 2, 'guandao', '貨棧要薰草，防蟲蛀。', 'xbk_cang'], ['ye_cai', 3, 'wild', '酒肆想給客人添一盤野菜。', 'np_ge'], ['mint', 3, 'wild', '茶攤煮涼茶，缺薄荷。', 'np_zhang'],
      ['leaf_qx', 3, 'nanhuang', '守夜的兵嚼清心葉提神。', 'np_ding'], ['ore_fe', 3, 'wild', '軍械坊打箭頭，粗鐵不夠。', 'np_yan'], ['blood_moss', 1, 'nanhuang', '藥攤收血苔，配化瘀的藥。', 'np_kushen'],
      ['zhang_ai', 2, 'zhangze', '車馬店要瘴艾熏馬棚。', 'xbk_che'], ['bog_iron', 2, 'fuzhao', '聽說沼鐵韌，軍械坊想試試。', 'np_yan']],
    d: ['過關的商隊託帶一包東西。', '貨棧的提單，那邊等著對。', '守關兵的家書，捎一程就好。', '車馬店的馬具，那頭的人訂的。'] },
  yx_zx: {
    k: [['zz_gu', 2, 'zhangze', '瘴澤的蠱蟲群又往官道這邊爬了。'], ['zz_puppet', 1, 'zhangze', '屍傀在澤邊晃，採艾的不敢下去。'], ['redboar', 1, 'nanhuang', '南荒那頭赤鬃異豬拱翻了兩輛車。']],
    c: [['xsb_mai', 3, 'xibei', '城裡磨坊缺旱麥，北郊地裡就有。'], ['zhang_ai', 3, 'zhangze', '藥鋪要瘴艾熏屋子，越新越好。'], ['xsb_gua', 2, 'xibei', '沙瓜解渴，守城的兵要帶上牆。']],
    d: ['守城兵的家書，託人捎過去。', '城裡的藥材，那邊等著用。'] },
  yx_zb: {
    k: [['dh_wolf', 1, 'danhu', '雪狼下山叼羊，牧戶進城求人。'], ['zb_shanhui', 2, 'zhenbei', '山揮在牆外丟石頭，哨兵頭疼。'], ['hyn_yao', 2, 'hanyuan', '寒淵的狕咬斷了冰部的網繩。'],
      ['dh_zhuhuai', 1, 'danhu', '冰牆下那頭諸懷，連軍馬都敢撞。'], ['zb_yayu', 1, 'zhenbei', '窫窳在凍河邊出沒，沒人敢去打水。'], ['hyn_shuhu', 1, 'hanyuan', '孰湖把冰上的雪橇掀進水裡。']],
    c: [['dh_pelt', 2, 'danhu', '軍衣坊要雪狼皮縫領子。'], ['bsx_rong', 3, 'zhenbei', '伙房想燉樺樹茸湯給守夜的人。'], ['dh_lian', 2, 'zhenbei', '藥鋪的雪蓮用完了，凍傷的人多。'],
      ['bsx_langrou', 1, 'danhu', '湯鋪的大鍋等著狼肉下湯。', 'xc_tangk'], ['bsx_zhurou', 1, 'danhu', '客店有大客，點名要諸懷肉。', 'zb_innkeep'], ['bsx_mei', 3, 'zhenbei', '裘衣鋪拿寒莓染紅內裡。', 'xc_qiuk'],
      ['bsx_jiucai', 3, 'danhu', '配給所想給守兵添一口綠的。', 'zb_rationer'], ['hyn_stone', 1, 'hanyuan', '甲坊想拿寒淵黑石磨刀。', 'zb_smith']],
    d: ['牆上換防的軍書，要送過去。', '北地的皮貨，那頭的鋪子訂了。', '炭行的帳，要跟那邊對一對。', '湯鋪的老湯引子，分一罐過去。'] },
  yx_zd: {
    k: [['zd_you', 2, 'zhendong', '峳峳闖進稻田，踩倒一大片。'], ['zd_ling', 1, 'zhendong', '軨軨在河灘頂翻了漁船。'],
      ['zd_fei', 1, 'zhendong', '蜚走過的地方草都枯了。'], ['ds_cong', 3, 'miaoqun', '從從成群，翻廟裡的供桌。']],
    c: [['zd_cha', 3, 'zhendong', '茶棧要新採的雲霧茶，趁早。'], ['dsx_jiao', 3, 'zhendong', '酒樓要茭白下鍋，市上缺貨。'], ['herb_zx', 4, 'zhendong', '醫館的止血草不夠用了。'],
      ['dsx_lingrou', 1, 'zhendong', '乾貨行想試試風乾的軨軨肉。', 'xd_gan'], ['fsg_twig', 2, 'fusang', '書肆要神木落枝做書匣。', 'xd_shu'], ['fsg_leaf', 5, 'fusang', '紙墨鋪養蠶，等著桑葉。', 'xd_zhi'],
      ['ds_bamboo', 4, 'miaoqun', '紙墨鋪要箭竹打紙漿。', 'xd_zhi'], ['dsx_xun', 3, 'miaoqun', '乾貨行收香蕈，曬乾了賣。', 'xd_gan'], ['dsx_sun', 2, 'miaoqun', '客店的竹筍湯斷了貨。', 'zd_innkeep'], ['dsx_shen', 3, 'fusang', '茶棚要桑葚煮甜水。', 'zd_tea']],
    d: ['東海的乾貨，那邊的鋪子訂的。', '祀社的經文拓本，要交到那頭。', '書肆的舊書，那邊有人等著看。', '紙墨鋪的一刀好紙，要平著送。'] },
  yx_zn: {
    k: [['zn_snake', 3, 'zhennan', '赤蛇鑽進城外的蔗田，咬了人。'], ['zn_changyou', 2, 'zhennan', '長右一叫就下大雨，田都淹了。'], ['zn_huahuai', 1, 'zhennan', '猾褢在城外出沒，夜裡偷雞。'],
      ['zy_turtle', 2, 'zhaoyao', '旋龜堵在招搖港口，船出不去。'], ['zy_bees', 1, 'zhaoyao', '野蜂佔了採蜜人的崖壁。'], ['nsb_snake', 2, 'zhaoyao', '海蛇鑽進蝦籠，沒人敢伸手。'], ['yzu_rat', 2, 'yanzhou', '火鼠燒了炎州路邊的草棚。']],
    c: [['nsb_cane', 3, 'zhennan', '糖坊要甘蔗熬桂花糖。'], ['zn_fish', 2, 'zhennan', '鏡坊收魚石，磨鏡面用。'], ['nsb_cymeat', 2, 'zhennan', '酒樓要長右肉做招牌菜。'],
      ['zy_salt', 3, 'zhaoyao', '醃魚的作坊缺招搖海鹽。'], ['nsb_jiang', 3, 'zhaoyao', '香料鋪的南薑見底了。', 'xd_xiang'], ['nsb_jiao', 2, 'zhaoyao', '果行要芭蕉，生的熟的都收。', 'xd_guo'],
      ['nsb_oyster', 3, 'zhaoyao', '客店要海蠣，煎給客人嚐鮮。', 'zn_innkeep'], ['nsa_huojiao', 2, 'yanzhou', '辣串攤要火椒，越辣越好。', 'zn_v_chuan'], ['yzu_ore', 3, 'yanzhou', '銅鋪要赤銅礦，打新的銅盆。', 'xd_tong']],
    d: ['市令的公文，要送過去。', '南邊的燈籠，那頭的人訂了。', '銅鋪的銅器，那頭的人訂的。', '香料鋪配的香包，別壓扁了。'] },
  yx_qq: {
    k: [['qq2_guan', 2, 'qingqiu', '灌灌啄了酒坊曬的桂花。'], ['qq2_ru', 2, 'qingqiu', '赤鱬在溪口搶漁人的魚。'], ['qq2_ape', 2, 'qingqiu', '白猿偷走了狐市的果籃。']],
    c: [['qq2_fruit', 3, 'qingqiu', '狐市的果子鋪要棪木果。'], ['nsa_baigao', 3, 'qingqiu', '守石的老嫗要白蒿煎藥。'], ['qq2_jade_raw', 2, 'qingqiu', '玉匠要生水玉，磨成墜子。'],
      ['qq2_feather', 1, 'qingqiu', '狐面鋪缺灌灌羽做飾邊。']],
    d: ['狐市的桂酒，那邊有人訂。', '一副狐面，要送去給買主。'] },
  yx_kl: {
    k: [['kl_tulou', 2, 'kunlun', '土螻衝散了運糧的騾隊。'], ['kl_qinyuan', 2, 'kunlun', '欽原螫了哨兵，營裡要除掉。'], ['kl_chimera', 1, 'kunlun', '合獸守在山道上，信使過不去。']],
    c: [['kl_mistgem', 2, 'kunlun', '軍需官收霧晶，做驅霧香。'], ['klx_shatang', 3, 'kunlun', '伙房要沙棠果，說吃了不怕水。'], ['klx_pincao', 3, 'kunlun', '薲草能解乏，守夜的都想要。'],
      ['kl_jadebit', 2, 'kunlun', '營裡的醫官要玉屑入藥。']],
    d: ['前線的軍書，送去後方。', '換防的名冊，要送到那頭。'] },
  yx_hs: {
    k: [['hs2_crab', 1, 'heishui', '蟹群把渡口的纜繩剪斷了。'], ['hs2_leech', 1, 'heishui', '船蛭吸在船底，船走不動。'], ['hs2_ling', 2, 'heishui', '陵魚夜裡攀船，船家不敢出。']],
    c: [['hs2_clam', 3, 'heishui', '蚌鋪收黑水蚌，裡頭偶有珠子。'], ['hwx_caltrop', 3, 'heishui', '船家要水菱煮粥。'], ['hs2_inkfish', 2, 'heishui', '乾貨鋪要墨鱗魚做魚乾。']],
    d: ['船行的帳本，要送去那邊。', '一包藥材，那頭的人急著用。'] },
  yx_qg: {
    k: [['qg_yi', 2, 'qigong', '鮨魚在淺灘咬傷了拾貝人。'], ['qg_bing', 1, 'qigong', '並封闖進果園，撞倒一排橘樹。'], ['qg_birds', 1, 'qigong', '野機關鳥群啄壞了曬架。'],
      ['qg_patrol', 2, 'qigong', '失控的巡林木人見人就追。'], ['ss3_crab', 3, 'sanshen', '白殼海蟹爬上三身國的曬場。']],
    c: [['qg_gear', 3, 'qigong', '工坊缺齒輪，舊的也收。'], ['hwx_kelp', 3, 'qigong', '餅鋪要海藻做海藻餅。'], ['hwx_orange', 2, 'qigong', '匠人愛吃酸橘提神。']],
    d: ['千機閣的零件，送去那邊。', '一盒發條，那頭的匠人訂的。'] },
  yx_ss: {
    k: [['ss3_crab', 2, 'sanshen', '白殼海蟹爬進碼頭的纜繩堆。'], ['ss3_gull', 1, 'sanshen', '海鳥群叼走了曬的魚乾。'], ['ss3_turtle', 1, 'sanshen', '三足龜擋在荒灘的船道上。'], ['ss3_guard', 1, 'sanshen', '廢料場的骨機關又自己動了。']],
    c: [['ss3_stone', 3, 'sanshen', '門口的白石板裂了，要補。'], ['hwx_bitter', 3, 'sanshen', '浴場的藥湯缺苦浴草。', 'ss3_herb'], ['bone_dust', 2, 'sanshen', '藥局要骨粉熬膏藥。', 'ss3_herb'], ['hwx_crab', 2, 'sanshen', '客棧想在白粥裡加點蟹肉。', 'ss3_inn']],
    d: ['義肢鋪的圖樣，那頭的人要看。', '當鋪的帳本，要送去那邊。'] }
};
const QR_MN = { danhu: '冰牆' };   // 去哪那格放不下的圖名
const QR_DIR = ['東', '東南', '南', '西南', '西', '西北', '北', '東北'];

/* ---------- 算 ---------- */
const qrScore = (id) => FOE[id].lv + FOE[id].hp / 2;
const qrRisk = (id) => (qrScore(id) < QR_X.hard[0] ? 0 : qrScore(id) < QR_X.hard[1] ? 1 : 2);
const qrLairs = (m, id) => (MAPS[m].lairs || []).filter(l => l.m === id && !l.night);
// 來回幾小時：同一張圖算 2 小時（kitbag.js KB.mapH）
const qrHrs = (bid, m) => { const a = QB_BOARD[bid].m; if (a === m) return KB.mapH; const r = wmRoute(a, m); return r ? r.hours * 2 : null; };
// 去哪：圖名＋窩在圖的哪一邊（7 字內）
function qrWhere(m, id) {
  const n = QR_MN[m] || MAPS[m].name, L = qrLairs(m, id); if (!L.length) return n;
  const x = L.reduce((s, l) => s + l.x, 0) / L.length - MW / 2, y = L.reduce((s, l) => s + l.y, 0) / L.length - MH / 2;
  return Math.abs(x) < 20 && Math.abs(y) < 14 ? n : n + '・' + QR_DIR[(Math.round(Math.atan2(y, x) / (Math.PI / 4)) + 8) % 8];
}
// 東西從哪來：採集點（gather.js GN）或那張圖窩裡的獸（肉、附帶的、掉落）
const qrNode = (it) => Object.values(GN).filter(d => d.item === it);
const qrFoeOf = (m, it) => (MAPS[m].lairs || []).filter(l => !l.night).map(l => l.m).find(f => { const E = FOE[f]; return E.meatId === it || E.extra === it || (E.drop && E.drop[0] === it); }) || null;
const qrSeasonOk = (it) => { const N = qrNode(it); return !N.length || N.some(d => !d.when || !d.when.season || d.when.season.includes(SHL_TIME.seasonOf(S.t))); };
const qrColRisk = (m, it) => (qrNode(it).length ? 0 : qrRisk(qrFoeOf(m, it)));
// 送貨：最近的兩塊榜
const qrTo = (bid) => Object.keys(QB_BOARD).filter(b => b !== bid).map(b => [b, (wmRoute(QB_BOARD[bid].m, QB_BOARD[b].m) || { hours: 999 }).hours]).sort((a, b) => a[1] - b[1]).slice(0, 2);

/* ---------- 一筆變成一張委託（qbGenAdd 要的欄） ---------- */
function qrKill([id, n, m, why, who], bid, d) {
  const hrs = qrHrs(bid, m);
  return { kind: 'kill', enemy: id, need: n, title: `獵殺${FOE[id].name} ×${n}`, reward: Math.round(QR_X.kill[0] + n * qrScore(id) * QR_X.kill[1] + hrs * QR_X.perH),
    due: d + QR_X.days.kill + Math.floor(hrs / 24), why, who, where: qrWhere(m, id), hrs, risk: qrRisk(id), gm: m };
}
function qrCol([it, n, m, why, who], bid, d) {
  const hrs = qrHrs(bid, m), far = m === QB_BOARD[bid].m ? 0 : hrs;
  return { kind: 'collect', item: it, need: n, title: `收購${ITEMS[it].n} ×${n}`, reward: Math.round((ITEMS[it].v || 1) * n * QR_X.col[0] + QR_X.col[1] + far * QR_X.perH),
    due: d + QR_X.days.collect + Math.floor(hrs / 24), why, who, where: QR_MN[m] || MAPS[m].name, hrs: far || undefined, risk: qrColRisk(m, it), gm: m };
}
function qrDlv(to, h, why, d) {
  const r = Math.round(QR_X.dlv[0] + h * QR_X.dlv[1]);
  return { kind: 'deliver', to, need: 1, title: '送到' + QB_BOARD[to].n, reward: r, deposit: Math.round(r * QR_X.dlv[2]), due: d + QR_X.days.deliver + Math.ceil(h / 12), why, risk: 0 };
}

/* ---------- 每天貼什麼：討伐、收購、送貨、討伐、收購，市況鼎盛再一張收購（3A 照順序貼到這塊榜滿為止）；前兩張至少一張穩的 ---------- */
// 已經在這塊榜上或手上的（同一種怪、同一樣東西、同一條送貨線）不再貼
function qrBusy(bid, q) {
  return S.quests.some(x => (x.status === 'open' || x.status === 'active') && !x.giver && (q.kind === 'kill' ? (x.kind === 'kill' && x.enemy === q.enemy)
    : qbBoardOfQ(x) === bid && x.kind === q.kind && (q.kind === 'collect' ? x.item === q.item : qbTo(x) === q.to)));
}
function qrGen(bid, d) {
  const T = QR[bid]; if (!T) return [];
  const sh = (a) => a.slice().sort(() => rnd() - 0.5);
  const K = sh(T.k).filter(e => qrLairs(e[2], e[0]).some(l => lairCap(l) > 0)).map(e => qrKill(e, bid, d)).filter(q => !qrBusy(bid, q));
  const C = sh(T.c).filter(e => qrSeasonOk(e[0])).map(e => qrCol(e, bid, d)).filter(q => !qrBusy(bid, q));
  const w = sh(T.d), D = sh(qrTo(bid).map(([to, h], i) => qrDlv(to, h, w[i % w.length], d))).filter(q => !qrBusy(bid, q));
  const L = [K[0], C[0], D[0], K[1], C[1], C[2]].filter(Boolean);
  if (L.length > 2 && L[0].risk && L[1].risk) { const i = L.findIndex(q => !q.risk); if (i > 1) L.splice(1, 0, L.splice(i, 1)[0]); }
  return L;
}
qbGenAdd(qrGen);

/* ---------- 指路：討伐指那張圖上的窩；收購在那張圖上指最近的採集點（沒有就指掉這樣東西的獸窩） ---------- */
{ const G0 = gdQuestGo; gdQuestGo = function (q) {
  if (!q || !q.gm || !MAPS[q.gm]) return G0(q);
  const m = q.gm, near = (L) => L.sort((a, b) => mdist(a, P) - mdist(b, P))[0];
  if (q.kind === 'kill') { const l = near(qrLairs(m, q.enemy)); return l ? { m, x: l.x, y: l.y, n: q.where } : null; }
  if (mapId() === m) for (const k in NODE_AT) if (GN[NODE_AT[k].o] && GN[NODE_AT[k].o].item === q.item && canGather(+k)) {
    const ns = Object.keys(NODE_AT).filter(j => GN[NODE_AT[j].o] && GN[NODE_AT[j].o].item === q.item && canGather(+j)).map(j => ({ x: j % MW, y: (j / MW) | 0 }));
    const c = near(ns); return { m, x: c.x, y: c.y, n: ITEMS[q.item].n };
  }
  const f = qrFoeOf(m, q.item), l = f && near(qrLairs(m, f));
  return l ? { m, x: l.x, y: l.y, n: q.where } : mapId() === m ? null : { m, x: MW >> 1, y: MH >> 1, n: q.where };
}; }
// 討伐那一列的對象圖示：外區的獸多半沒有舊版圖示（qIcon 會退成對話泡泡），畫牠在地圖上的樣子（不存進存檔）
{ const R0 = qbQRow; qbQRow = function (q) { const r = R0.apply(this, arguments); if (q.town === 'qb' && q.kind === 'kill' && !q.ic && FOE[q.enemy]) r.ic = bustURL(foeLook(q.enemy)); return r; }; }
