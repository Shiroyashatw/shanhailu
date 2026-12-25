'use strict';
/* V2-HC 引導與門路的資料（照舊版 js/guide_data.js、guide_data2.js 的條目改寫成第二版真的有的玩法；第二版沒有的不列）
 * 去哪（go）：{ b: 建築代號 } 或 { a: 地點名（任一張戶外圖的 areas） } 或 { m: 圖, x, y, n: 名字 }。
 * 一條（GDATA.WAYS；V2-RF 起分兩類：kind 'mech' 機制＝由人教（teach.js），其餘是消息＝去處與機會）：
 *   life 活法（GDATA.LIFE 的鍵）、t 短名（消息頁）、text 一句話（滑鼠停留、眼下；消息寫誰說的、在哪、去了能幹嘛，機制寫怎麼操作）、go、dark 暗路（沒聽說時消息頁整組不顯示、眼下不拿來建議）
 *   need() 什麼時候才會聽說；done() 做到了沒（每次結算輪詢）；next [做到後接著聽說的]
 *   消息的來源：see { b | a, m | fn } 自己看見；talk { npc, line } 跟那人交談時帶一句；rumor [傳聞的句子]；visit { who, line } 那人走過來跟你說
 * 別的玩法登記新的一條：Object.assign(GDATA.WAYS, { 代號: {...} })，載入順序在 guide_data.js 之後就行。 */
const gdProf = (id) => !!(P.prof[id] && (P.prof[id].lv > 0 || P.prof[id].xp > 0));
const gdEv = (k) => !!(S.guide && S.guide.ev && S.guide.ev[k]);
const gdRank = (f) => (typeof guildRank === 'function' ? guildRank(f) : -1);
const gdMil = () => (typeof milRank !== 'function' ? -1 : milOut(milF()) ? S.mil.rank : milRank());   // 外區三軍的階不算「入了破曉的名冊」（V2-9T）
const gdBlk = () => (S.black && S.black.deals) || 0;
const gdGrave = () => !!((S.grave && (S.grave.yard || []).some(y => y.dug)) || (S.npc && (S.npc.graves || []).some(g => g && g.dug)));
const gdIn = (b) => { const z = ZN[K(P.x, P.y)]; return z === BIDX[b] && bldOn(BLD[z]); };
const gdWarm = () => P.inv.some(it => { const B = SHL_DATA.BASES[it.id]; return B && B.warm > 0; }) || warmPts() > 0;

const GDATA = {
  LIFE: { live: ['過日子', 'bread'], roam: ['闖蕩', 'ui_quest'], yi: ['行醫', 'herb_zx'], jiang: ['匠作', 'ore_fe'], lie: ['山獵', 'hide'], jun: ['從軍', 'dogtag'], shang: ['跑商', 'salt'], an: ['暗路', 'o_dagger'] },
  OPT: ['全開', '安靜', '只留頁'],
  OPT_NOTE: ['醒來面板、眼下（打勾的才指路）、有人上門、鎮上的人主動教、傳聞帶消息都開', '不出醒來面板與眼下；上門、主動教、傳聞照舊', '只留說明裡的消息頁：沒人上門、不主動教（請教照舊）、傳聞不帶消息'],
  // 上門的節流（舊版 VISIT）：一天一次（頭三天兩次）、兩次至少隔八小時、22–5 點不來
  VISIT: { perDay: 1, perDayEarly: 2, earlyDays: 3, gapMin: 480, quiet: [22, 5], range: 14 },
  // 傳聞帶路：跟別的題材一起擲時的權重（舊版 early 70、late 35，題材合計約 100）
  RUMOR: { early: 0.41, late: 0.26, earlyDays: 10, darkFrom: 7 },
  // 醒來面板：三件事、六條活法的第一步（不放暗路）
  WAKE: {
    worry: [
      { k: '吃', ic: 'bread', text: '乾餅撐不了幾天。老窯客棧一碗熱湯 3 兩，天星分號有乾糧。', go: { b: 'hy_inn' } },
      { k: '住', ic: 'bedroll', text: '天黑以前找地方睡。客棧住一晚 8 兩；鎮外要先撿柴，生火的火折子到天星分號買。', go: { b: 'hy_inn' } },
      { k: '錢', ic: 'ui_coin', text: '六十兩花得很快。鎮衙門口的委託榜天天補到三張。', go: { b: 'hy_board' } }
    ],
    lives: [
      { way: 'yi_cai', life: 'yi', plan: '去藥林採藥', ic: 'herb_zx', text: '進青霧藥林採止血草，賣給回春藥鋪；交六株就能入懸壺社。', go: { a: '青霧藥林' } },
      { way: 'jiang_ore', life: 'jiang', plan: '去廢礦挖鐵', ic: 'ore_fe', text: '去赤石廢礦挖鐵礦，賣給石記鐵鋪；老礦工的窯幫在收人。', go: { a: '赤石廢礦' } },
      { way: 'lie_hunt', life: 'lie', plan: '去獸徑打獵', ic: 'hide', text: '在枯骨獸徑追獸跡打獵，自己剝皮，皮子拿去皮匠鋪。', go: { a: '枯骨獸徑' } },
      { way: 'roam_board', life: 'roam', plan: '揭鎮衙的委託', ic: 'ui_quest', text: '揭鎮衙門口委託榜上的差事：採集、討伐、送貨。', go: { b: 'hy_board' } },
      { way: 'jun_dawn', life: 'jun', plan: '去渡陰關從軍', ic: 'dogtag', text: '往西走官道到渡陰關，破曉募兵處收人，管飯。', go: { b: 'dy_board' } },
      { way: 'shang_run', life: 'shang', plan: '跑兩鎮的買賣', ic: 'salt', text: '把灰窯的鹽和生鐵背到渡陰關的天星關市賣，那邊缺。', go: { b: 'dy_market' } }
    ]
  },
  // 「眼下」四個小目標（做到時日誌一行）、四種紅字提醒（每種每天最多一次）
  GOALS: [
    { text: '天黑前找個地方睡。', tip: '跟客棧掌櫃說「住一晚」；鎮外要撿柴生火露宿', done: '天亮了。昨晚總算睡了個安穩覺。', doneDay: '睡飽了。總算有個落腳的地方。', near: 'inn' },
    { text: '揭一張委託賺錢。', tip: '鎮衙門口的委託榜，撞上去揭榜；做完回榜前領賞。入行會、從軍也算一條路', done: '總算有一條能吃飯的路了。', near: 'board' },
    { text: '攢點過冬的底子。', tip: '乾糧十份、柴五根、一件厚衣', done: '過冬的底子攢下了。', near: 'market' },
    { text: '活過第一個冬天。', done: '第一個冬天過去了。' }
  ],
  WARN: {
    food: { text: '肚子空了，身上沒吃的。', near: 'eat' },
    cold: { text: '冷得發抖，得生火或進屋。', near: 'inn' },
    bed: { text: '天快黑了，今晚睡哪？', near: 'inn' },
    money: { text: '錢快見底了。', near: 'board' }
  },
  NEAR: { huiyao: { inn: 'hy_inn', eat: 'hy_inn', board: 'hy_board', market: 'hy_market' }, duyin: { inn: 'dy_inn', eat: 'dy_inn', board: 'dy_board', market: 'dy_market' },
    zhenxi: { inn: 'zx_inn', eat: 'zx_inn', board: 'zx_fu', market: 'zx_market' },
    // 第 37 批 7M：外區過夜。這張圖有客棧的房子先指那間（guide.js gdNearB）；沒有的指這裡列的借宿人家（挑最近的）；列 [] 的沒有人家，要搭營
    sleep: { fuzhao: ['fz_daughter'], nanhuang: ['np_bone'], xibei: ['xb_wife', 'xb_saltold'], zhangze: ['zz_chief'], kunlun: ['kl_cook'], miaoqun: ['ds_tea'], heishui: ['hs2_inn'],
      fusang: ['fsg_guest'], ganyuan: ['gy2_inn'], zhaoyao: ['zy_inn'], sanshen: ['ss3_inn'], sanwei: ['sw3_honey'], front: [], xishan: [] },
    camp: '這一帶沒有人家：撿柴生火，搭營過夜。',
    eat: '這一帶買不到熱食：吃背包裡的，或生火烤點東西。' },   // 外區沒有客棧的圖，餓了指不到地方買
  // 里程碑：達成時日誌一行、出橫幅；門路頁每組寫走到哪
  MILE: {
    live_1: { n: '活過第一夜', ok: () => day() >= 2 },
    live_2: { n: '第一次露宿', ok: () => gdEv('camp') },
    live_3: { n: '活過第一個冬天', ok: () => day() >= 121 },
    live_5: { n: '活過三年', ok: () => day() >= 361 },
    roam_1: { n: '交出第一張委託', ok: () => (S.stats.bounties || 0) >= 1 },
    roam_2: { n: '下過亂葬古窯', ok: () => gdEv('map_guyao1') },
    roam_4: { n: '破曉軍團認得你了', ok: () => repOf('dawn') >= 20 },
    yi_1: { n: '煉出第一爐藥', ok: () => gdProf('yao') },
    yi_2: { n: '採藥人', ok: () => gdRank('xuanhu') >= 0 },
    yi_4: { n: '社徒', ok: () => gdRank('xuanhu') >= 1 },
    yi_5: { n: '藥師', ok: () => gdRank('xuanhu') >= 2 },
    jiang_1: { n: '挖出第一塊礦', ok: () => gdProf('kuang') },
    jiang_2: { n: '窯工・爐丁', ok: () => Math.max(gdRank('yaobang'), gdRank('honglu')) >= 0 },
    jiang_4: { n: '把頭・匠徒', ok: () => Math.max(gdRank('yaobang'), gdRank('honglu')) >= 1 },
    jiang_5: { n: '窯頭・爐匠', ok: () => Math.max(gdRank('yaobang'), gdRank('honglu')) >= 2 },
    lie_1: { n: '剝下第一張皮', ok: () => gdProf('bo') },
    lie_2: { n: '跟獵・學徒', ok: () => Math.max(gdRank('shanlie'), gdRank('pijiang')) >= 0 },
    lie_4: { n: '獵手・皮匠', ok: () => Math.max(gdRank('shanlie'), gdRank('pijiang')) >= 1 },
    lie_5: { n: '老獵・老師傅', ok: () => Math.max(gdRank('shanlie'), gdRank('pijiang')) >= 2 },
    jun_1: { n: '入了破曉的名冊', ok: () => gdMil() >= 0 },
    jun_3: { n: '兵卒', ok: () => gdMil() >= 1 },
    jun_4: { n: '伍長', ok: () => gdMil() >= 2 },
    shang_2: { n: '天星商會認得你了', ok: () => repOf('star') >= 10 },
    shang_3: { n: '手上有過三百兩', ok: () => (S.guide.mx || 0) >= 300 },
    shang_5: { n: '手上有過一千兩', ok: () => (S.guide.mx || 0) >= 1000 },
    an_1: { n: '第一次得手', ok: () => (S.stats.stolen || 0) >= 1 },
    an_2: { n: '鬼市開門', ok: () => gdBlk() >= 2 },
    an_4: { n: '挖開第一座墳', ok: () => gdGrave() }
  },
  WAYS: {
    // kind: 'mech' 機制（教你怎麼操作一種玩法）：不經聽說，由 teach.js 的人教（TEACH 表）；說明面板「消息」頁的「學過的事」查得到。
    // 其餘是去處與機會：傳聞、閒談、看見、上門帶來的消息，字裡寫誰說的、在哪、去了能幹嘛，不夾操作說明。
    // ---- 過日子 ----
    live_bed: { life: 'live', kind: 'mech', t: '住店過夜', text: '老窯客棧住一晚 8 兩：跟柳三娘點「住一晚」，再撞客房的床睡到天亮，生命回滿。', go: { b: 'hy_inn' }, done: () => gdEv('bed') },
    live_camp: { life: 'live', kind: 'mech', t: '野外露宿', text: '鎮外按 R：先撞樹撿柴，帶著火折子就能生火，再睡到天亮；沒有火會凍醒。', go: { b: 'hy_market' }, done: () => gdEv('camp') },
    live_cook: { life: 'live', kind: 'mech', t: '烤熟再吃', text: '生肉撞客棧的灶或營火就能烹食；生吃容易鬧肚子。', go: { b: 'hy_inn' }, need: () => countItem('meat') > 0, done: () => gdProf('peng') },
    live_sick: { life: 'live', kind: 'mech', t: '病了看診', text: '病了找白朮點「看診」：照症狀下藥，好得快。', go: { b: 'hy_apoth' }, need: () => sickList().length > 0, done: () => gdEv('diag') },
    live_winter: { life: 'live', t: '入冬前囤貨', text: '天一冷野外的柴就難撿，天星分號的乾糧、柴、厚衣入冬前最好備齊。', go: { b: 'hy_market' }, need: () => day() >= 70,
      rumor: ['聽錢四海說：入冬以後野外冷得快，柴和乾糧要先在天星分號囤夠。'], visit: { who: 'np_qian', line: '入冬前多備些乾糧和柴，冬天的路不好走。' },
      done: () => feelFoodSum() >= 100 && countItem('wood') >= 5 },
    live_friend: { life: 'live', kind: 'mech', t: '跟鎮民熟起來', text: '常跟人交談、送禮（點「送禮」挑一樣），好感上去了店家算你便宜。', need: () => day() >= 2, done: () => S.ents.some(e => e.k === 'npc' && e.aff >= 40) },
    m_trade: { life: 'live', kind: 'mech', t: '買賣', text: '撞店家點「買賣」：左邊是你的背包、右邊是店的貨，點一格再按買、賣；雙擊直接買賣一個。', go: { b: 'hy_market' }, done: () => gdEv('sell') },
    // ---- 闖蕩 ----
    roam_board: { life: 'roam', kind: 'mech', t: '委託榜', text: '撞鎮衙門口的告示牌看委託：揭一張、做完回來交，賞銀現給。', go: { b: 'hy_board' }, done: () => (S.stats.bounties || 0) >= 1 },
    roam_rumor: { life: 'roam', kind: 'mech', t: '客棧打聽', text: '跟柳三娘點「打聽傳聞」，請一輪酒聽一則；每天第一則免費。', go: { b: 'hy_inn' }, done: () => !!(S.npc && S.npc.heard && S.npc.heard.length) },
    roam_dun: { life: 'roam', t: '亂葬古窯', text: '鎮子西邊的亂葬古窯，窯口底下是地城，聽說有人摸到過好東西；裡頭漆黑，得帶燈。', go: { a: '亂葬古窯' },
      rumor: ['聽老礦工說：古窯那邊夜裡有光，有人在裡頭摸到過好東西。窯口在鎮子西邊，帶盞燈再去。'], done: () => gdEv('map_guyao1') },
    roam_crow: { life: 'roam', t: '鴉巢', text: '野徑岔口北邊塌了的烽燧，黃昏到清晨有鴉衛的線人在，收各地的見聞。', go: { a: '野徑岔口' },
      see: { fn: () => !!(S.facx && S.facx.nest) }, done: () => repOf('crow') > 0 },
    roam_mist: { life: 'roam', t: '紅霧過後', text: '紅霧潮過後，枯骨獸徑長出血苔，懸壺社收得急。', go: { a: '枯骨獸徑' },
      rumor: ['聽白朮說：紅霧散了以後，獸徑那邊長出紅色的苔，藥鋪搶著收。'], done: () => countItem('blood_moss') > 0 },
    roam_road: { life: 'roam', t: '官道西段', text: '灰窯原往西的官道走一天到渡陰關；南門外有驛站，乘黃車四站互通，連鎮西城。', need: () => day() >= 2,
      rumor: ['聽驛站的車把式說：官道往西走一天就到渡陰關，南門外的驛站有車，四站互通。'], done: () => gdEv('map_guandao') },
    // ---- 行醫 ----
    yi_cai: { life: 'yi', kind: 'mech', t: '採藥', text: '青霧藥林的藥叢撞兩下就採（半小時）；止血草、清心葉回春藥鋪收。', go: { a: '青霧藥林' }, done: () => gdProf('cai') },
    yi_lu: { life: 'yi', kind: 'mech', t: '借桌煉藥', text: '回春藥鋪開門時撞藥桌煉藥：放兩株止血草，熬一瓶金創藥水。', go: { b: 'hy_apoth' }, need: () => countItem('herb_zx') >= 2, done: () => gdProf('yao'), next: ['yi_she'] },
    yi_she: { life: 'yi', t: '懸壺社收人', text: '懸壺社缺採藥的：六株止血草當見面禮就記名，藥鋪收藥材給好價。', go: { b: 'hy_apoth' }, need: () => gdProf('cai'),
      visit: { who: 'np_baizhu', line: '手還算穩。社裡缺採藥的，六株止血草當見面禮，我替你記名。' }, done: () => gdRank('xuanhu') >= 0, next: ['yi_jiu'] },
    yi_jiu: { life: 'yi', t: '藥鋪缺人看病', text: '回春藥鋪門口天天排人，懸壺社的社徒可以替病人看症狀、餵藥，收診金。', go: { b: 'hy_apoth' },
      rumor: ['聽柳三娘說：回春藥鋪門口排了一早上的人，白大夫一個人看不過來。'], done: () => gdRank('xuanhu') >= 1 },
    // ---- 匠作 ----
    jiang_ore: { life: 'jiang', kind: 'mech', t: '挖礦', text: '赤石廢礦的礦脈撞兩下就挖（2 小時），挖出的粗鐵石記鐵鋪收。', go: { a: '赤石廢礦' }, done: () => gdProf('kuang'), next: ['jiang_yao'] },
    jiang_yao: { life: 'jiang', t: '窯幫收人', text: '窯幫在收人：交六塊鐵礦記名，鐵鋪收礦料給好價。', go: { b: 'hy_smith' }, need: () => gdProf('kuang'),
      visit: { who: 'np_miner', line: '你挖的礦還行。湊六塊來，窯幫給你記個名字。' }, done: () => gdRank('yaobang') >= 0 },
    jiang_forge: { life: 'jiang', kind: 'mech', t: '借爐打造', text: '石記鐵鋪開門時撞鐵砧打造：料自己帶（粗鐵、生鐵），照圖譜放進去就打。', go: { b: 'hy_smith' }, done: () => gdProf('duan') || gdRank('honglu') >= 0, next: ['jiang_hong'] },
    jiang_hong: { life: 'jiang', t: '洪爐會收爐丁', text: '石記鐵鋪的洪爐會收爐丁，手藝好的升匠徒，打的東西有人收。', go: { b: 'hy_smith' }, need: () => gdProf('duan'),
      visit: { who: 'np_shigan', line: '手還行。洪爐會缺爐丁，想入就來找我。' }, done: () => gdRank('honglu') >= 0 },
    // ---- 山獵 ----
    lie_hunt: { life: 'lie', kind: 'mech', t: '追獸跡', text: '枯骨獸徑地上的獸跡撞上去追蹤（1 小時），看得出野獸往哪去。', go: { a: '枯骨獸徑' }, done: () => gdProf('zong'), next: ['lie_meng'] },
    m_skin: { life: 'lie', kind: 'mech', t: '剝皮取肉', text: '野獸打死了屍體留在原地，撞兩下（或按 F）剝皮取肉；帶把獵刀快得多，越新鮮肉越多。', done: () => gdProf('bo') },
    lie_meng: { life: 'lie', t: '山獵盟收人', text: '山獵盟在收人：四張獸皮就記名，管事是市集肉攤的屠戶。', go: { m: 'wild', x: 88, y: 21, n: '市集肉攤' },
      rumor: ['聽屠戶說：山獵盟在收人，四張皮就行，來肉攤找我。'], done: () => gdRank('shanlie') >= 0 },
    lie_pi: { life: 'lie', t: '皮匠行', text: '皮匠鋪收生皮、硝皮；皮匠行收學徒。', go: { b: 'hy_leather' },
      see: { b: 'hy_leather' }, talk: { npc: 'np_pijiang', line: '生皮我收，剝得完整的給好價。皮匠行缺學徒，有心就來。' }, done: () => gdRank('pijiang') >= 0 },
    // ---- 從軍 ----
    jun_dawn: { life: 'jun', t: '破曉募兵', text: '渡陰關的破曉募兵處在收人，管吃管住；往西走官道一天到。', go: { b: 'dy_board' },
      see: { b: 'dy_board' }, rumor: ['聽周里正說：渡陰關的破曉募兵處在收人，管吃管住。往西走官道一天就到。'], done: () => gdMil() >= 0, next: ['jun_ord'] },
    jun_ord: { life: 'jun', t: '破曉營的軍令', text: '入了破曉，破曉營的軍令牌掛著差事，做得好升階、領餉。', go: { a: '破曉營' }, done: () => gdMil() >= 1 },
    // ---- 跑商 ----
    shang_run: { life: 'shang', t: '兩鎮的價差', text: '灰窯的鹽、生鐵在渡陰關賣得貴，天星關市收。', go: { b: 'dy_market' },
      see: { b: 'hy_market' }, visit: { who: 'np_qian', line: '渡陰關那邊鹽鐵缺得緊，背一擔過去，價錢翻著算。' }, done: () => gdIn('dy_market') },
    shang_star: { life: 'shang', t: '天星商會', text: '天星的店記帳記得細：在他們那裡買賣、替他們送貨，常客打折。', go: { b: 'hy_market' },
      need: () => day() >= 3, rumor: ['聽柳三娘說：天星的掌櫃記帳記得細，常客買東西有折扣。'], done: () => repOf('star') >= 10 },
    // ---- 暗路 ----
    an_steal: { life: 'an', dark: 1, kind: 'mech', t: '下手', text: '撞人點最後一顆「下手…」：扒竊、威嚇、下藥。被看見就是案子。', need: () => day() >= 3, done: () => (S.stats.stolen || 0) > 0, next: ['an_fence'] },
    an_fence: { life: 'an', dark: 1, t: '黑攤銷贓', text: '野徑岔口的黑攤什麼都收，不問來路，也能洗貨。', go: { a: '野徑岔口' }, need: () => day() >= 7,
      rumor: ['聽窯工棚戶的人說：岔口那個攤子什麼都收，不問來路。'], done: () => gdBlk() > 0, next: ['an_ghost'] },
    an_ghost: { life: 'an', dark: 1, t: '鬼市', text: '渡陰關夜裡後巷掛起紅燈籠，鬼市的黑水牙郎收贓；黑攤熟了的人才聽得到。', go: { m: 'guandao', x: 24, y: 58, n: '渡陰關後巷' },
      need: () => gdBlk() >= 2, done: () => gdEv('alley') },
    an_grave: { life: 'an', dark: 1, t: '義莊舊墳', text: '義莊那邊的舊墳夜裡沒人看著，聽說埋了東西；被看見就是案子。', go: { m: 'wild', x: 49, y: 31, n: '義莊墳地' }, need: () => day() >= 7,
      rumor: ['聽義莊守墓人嘀咕：那邊的舊墳，夜裡有人去挖過。'], done: () => gdGrave() },
    // ---- 機制（只由人教，不在上面活法的消息裡出現）----
    m_fish: { life: 'live', kind: 'mech', t: '釣魚', text: '帶釣竿（天星分號 8 兩）站在岸邊，對著水面的魚影撞上去或按 F 下竿；咬鉤了拉竿。', go: { b: 'hy_market' }, done: () => gdProf('diao') },
    m_farm: { life: 'live', kind: 'mech', t: '種田', text: '租一畦田（老藥農、里正），帶鋤頭撞田翻土、下種、每天澆水，熟了收成。', go: { a: '青霧藥林' }, done: () => gdProf('nong') },
    m_coach: { life: 'roam', kind: 'mech', t: '搭車與買馬', text: '南門外驛站找驛丞點「乘車」，四站互通，上車就睡；點「馬」買一匹自己騎。', done: () => gdEv('coach') || !!(S.mount && S.mount.own) }
  }
};
